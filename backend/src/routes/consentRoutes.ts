import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { authenticate, AuthRequest } from '../middleware/auth.js';
import { ANALYSIS_POLICY, Consent, SCORING_POLICY, ScoringConsent } from '../models/Consent.js';

const router = Router();
router.use((_req, res, next) => { res.set('Cache-Control', 'private, no-store'); next(); });
router.use(authenticate);
function consentRoutes(readPath: string, writePath: string, collection: typeof Consent, policy: string, purpose: string) {
  router.get(readPath, async (req: AuthRequest, res, next) => {
    try {
      const record = await collection.findOne({ userId: req.user._id });
      res.json({
        success: true, policy,
        granted: record?.policy === policy && record.current.granted === true,
        history: record?.history ?? [],
      });
    } catch (error) { next(error); }
  });

  router.put(writePath, async (req: AuthRequest, res, next) => {
    try {
      if (typeof req.body?.granted !== 'boolean' || req.body?.policy !== policy) {
        res.status(400).json({ success: false, message: 'Confirm the current consent policy.' });
        return;
      }
      const change = { granted: req.body.granted, revision: randomUUID(), at: new Date(), policy };
      const userId = req.user._id;
      const record = await collection.findOneAndUpdate({ userId }, [{
        $set: {
          purpose,
          policy,
          current: {
            $cond: [{ $and: [{ $eq: ['$policy', policy] }, { $eq: ['$current.granted', change.granted] }] },
              '$current', change],
          },
        },
      }, {
        $set: {
          history: {
            $cond: [{ $eq: ['$current.revision', change.revision] },
              { $concatArrays: [{ $ifNull: ['$history', []] }, [change]] }, '$history'],
          },
        },
      }], { upsert: true, new: true }).catch((error) => {
        if (error?.code === 11000) return null;
        throw error;
      });
      if (!record) {
        res.status(409).json({ success: false, message: 'Consent changed concurrently. Please retry.' });
        return;
      }
      res.json({ success: true, policy, granted: record.current.granted });
    } catch (error) { next(error); }
  });
}

consentRoutes('/me', '/project-analysis', Consent, ANALYSIS_POLICY, 'project-analysis');
consentRoutes('/ai-scoring', '/ai-scoring', ScoringConsent, SCORING_POLICY, 'ai-scoring');
export default router;
