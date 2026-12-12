import { Router } from 'express';
import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import { randomUUID } from 'node:crypto';
import {
  assignJudge, correctEvidence, downloadPitchDeck, getEventSubmissions, getFinalReport, getJudgeAssignments,
  getMyAllSubmissions, getMySubmissionForEvent, getReviewWorkspace, getSubmissionVersions,
  humanReviewSubmission, publishHackathonResults, recordAppeal, recordLiveDemoDecision, rejudgeSubmission,
  saveIndependentReview, setEventRounds, setEventRubric, submitHackathonProject, uploadPptFile,
} from '../controllers/submissionController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { deckDirectory, signatures } from '../services/projectArtifacts.js';

fs.mkdirSync(deckDirectory, { recursive: true });
const uploadDeck = multer({
  storage: multer.diskStorage({
    destination: deckDirectory,
    filename: (_req, file, callback) => callback(null, randomUUID() + path.extname(file.originalname).toLowerCase()),
  }),
  limits: { fileSize: 20 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, callback) => {
    if (Object.hasOwn(signatures, path.extname(file.originalname).toLowerCase())) callback(null, true);
    else callback(Object.assign(new Error('Choose a PPT, PPTX or PDF pitch deck.'), { status: 400 }));
  },
});
const router = Router();
router.use((_req, res, next) => { res.set('Cache-Control', 'private, no-store'); next(); });
const managers = authorize('organizer', 'admin');
router.use(authenticate);
router.post('/upload-ppt', uploadDeck.single('ppt'), uploadPptFile);
router.get('/decks/:id', downloadPitchDeck);
router.post('/', submitHackathonProject);
router.get('/my', getMyAllSubmissions);
router.get('/my/:eventId', getMySubmissionForEvent);
router.get('/judge-assignments', getJudgeAssignments);
router.get('/event/:eventId', managers, getEventSubmissions);
router.put('/event/:eventId/rounds', managers, setEventRounds);
router.put('/event/:eventId/rubric', managers, setEventRubric);
router.post('/event/:eventId/publish-results', managers, publishHackathonResults);
router.get('/:id/versions', getSubmissionVersions);
router.get('/:id/review', getReviewWorkspace);
router.post('/:id/live-review', recordLiveDemoDecision);
router.post('/:id/independent-review', saveIndependentReview);
router.post('/:id/rejudge', managers, rejudgeSubmission);
router.post('/:id/human-review', managers, humanReviewSubmission);
router.post('/:id/assign-judge', managers, assignJudge);
router.post('/:id/evidence-corrections', managers, correctEvidence);
router.get('/:id/report', getFinalReport);
router.post('/:id/appeal', recordAppeal);
router.put('/:id/appeal', managers, recordAppeal);
export default router;
