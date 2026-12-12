import { Router } from 'express';
import { Schema, model } from 'mongoose';
import { authenticate, authorize, AuthRequest } from '../middleware/auth.js';

const syntheticRoster = [
  { externalId: 'NG-DEMO-001', displayName: 'Ananya Demo', course: 'Computer Engineering', region: 'Maharashtra' },
  { externalId: 'NG-DEMO-002', displayName: 'Samar Demo', course: 'Design', region: 'Odisha' },
  { externalId: 'NG-DEMO-003', displayName: 'Ishita Demo', course: 'Environmental Science', region: 'Maharashtra' },
];

const importSchema = new Schema({
  organizerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  provider: { type: String, required: true },
  externalId: { type: String, required: true },
  displayName: { type: String, required: true },
  course: { type: String, required: true },
  region: { type: String, required: true },
}, { timestamps: true });
importSchema.index({ organizerId: 1, provider: 1, externalId: 1 }, { unique: true });
const UniversityImport = model('UniversityImport', importSchema);

const provider = 'synthetic-university';
const router = Router();
router.use((_req, res, next) => { res.set('Cache-Control', 'private, no-store'); next(); });
router.use(authenticate, authorize('organizer', 'admin'));
router.get('/demo', async (req: AuthRequest, res, next) => {
  try {
    const records = await UniversityImport.find({ organizerId: req.user._id, provider }).sort({ externalId: 1 })
      .select('externalId displayName course region createdAt -_id');
    res.json({ success: true, source: 'NexusGate demo university', synthetic: true, records });
  } catch (error) { next(error); }
});

router.post('/demo/import', async (req: AuthRequest, res, next) => {
  try {
    await UniversityImport.init();
    const result = await UniversityImport.bulkWrite(syntheticRoster.map((student) => ({
      updateOne: {
        filter: { organizerId: req.user._id, provider, externalId: student.externalId },
        update: { $setOnInsert: student }, upsert: true,
      },
    })), { ordered: false }).catch((error) => {
      if (error.code === 11000) return error.result;
      throw error;
    });
    res.json({ success: true, synthetic: true, imported: result.upsertedCount, total: syntheticRoster.length });
  } catch (error) { next(error); }
});
export default router;
