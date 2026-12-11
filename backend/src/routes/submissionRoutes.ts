import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import {
  uploadPptFile,
  submitHackathonProject,
  getMySubmissionForEvent,
  getMyAllSubmissions,
  getEventSubmissions,
  rejudgeSubmission,
  humanReviewSubmission,
  publishHackathonResults,
} from '../controllers/submissionController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { config } from '../config/env.js';

const submissionsDir = path.join(config.uploadDir, 'submissions');
if (!fs.existsSync(submissionsDir)) {
  fs.mkdirSync(submissionsDir, { recursive: true });
}

const pptStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, submissionsDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `deck-${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`);
  },
});

const uploadDeck = multer({
  storage: pptStorage,
  limits: { fileSize: 20 * 1024 * 1024 }, // 20 MB
  fileFilter: (req, file, cb) => {
    const allowed = ['.ppt', '.pptx', '.pdf'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Only .ppt, .pptx, or .pdf pitch decks are allowed'));
    }
  },
});

const router = Router();

router.post('/upload-ppt', authenticate, uploadDeck.single('ppt'), uploadPptFile);
router.post('/', authenticate, submitHackathonProject);
router.get('/my', authenticate, getMyAllSubmissions);
router.get('/my/:eventId', authenticate, getMySubmissionForEvent);
router.get('/event/:eventId', authenticate, authorize('organizer', 'admin'), getEventSubmissions);
router.post('/event/:eventId/publish-results', authenticate, authorize('organizer', 'admin'), publishHackathonResults);
router.post('/:id/rejudge', authenticate, authorize('organizer', 'admin'), rejudgeSubmission);
router.post('/:id/human-review', authenticate, authorize('organizer', 'admin'), humanReviewSubmission);

export default router;
