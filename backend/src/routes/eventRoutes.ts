import { Router } from 'express';
import {
  getEvents,
  getEventBySlugOrId,
  createEvent,
  updateEvent,
  getOrganizerEvents,
  getDomains,
  importHackathonsAndMeetups,
} from '../controllers/eventController.js';
import { actOnCompetitionRound, getCompetition, getCompetitionManagement, openLiveDemoReview, saveCompetition } from '../controllers/competitionController.js';
import { authenticate, authorize, optionalAuth } from '../middleware/auth.js';

const router = Router();

router.get('/', getEvents);
router.get('/domains', getDomains);
router.get('/organizer/my-events', authenticate, authorize('organizer', 'admin'), getOrganizerEvents);
router.post('/import-catalog', authenticate, authorize('organizer', 'admin'), importHackathonsAndMeetups);
router.get('/:eventId/competition', optionalAuth, getCompetition);
router.get('/:eventId/competition/manage', authenticate, authorize('organizer', 'admin'), getCompetitionManagement);
router.put('/:eventId/competition', authenticate, authorize('organizer', 'admin'), saveCompetition);
router.post('/:eventId/competition/rounds/:roundId/live-review', authenticate, authorize('organizer', 'admin'), openLiveDemoReview);
router.post('/:eventId/competition/rounds/:roundId/:action', authenticate, authorize('organizer', 'admin'), actOnCompetitionRound);
router.get('/:identifier', getEventBySlugOrId);
router.post('/', authenticate, authorize('organizer', 'admin'), createEvent);
router.put('/:id', authenticate, authorize('organizer', 'admin'), updateEvent);

export default router;
