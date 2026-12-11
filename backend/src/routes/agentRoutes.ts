import { Router } from 'express';
import {
  proposeCertificateDesign,
  proposeEventReadiness,
  proposeBatchCertificateIssuance,
  getAgentDecisions,
  resolveAgentDecision,
  generateSampleCertificatePreview,
} from '../controllers/agentController.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();

router.use(authenticate, authorize('organizer', 'admin'));

router.get('/decisions', getAgentDecisions);
router.post('/decisions/:id/resolve', resolveAgentDecision);
router.post('/certificate-design', proposeCertificateDesign);
router.post('/event-readiness', proposeEventReadiness);
router.post('/batch-certificates', proposeBatchCertificateIssuance);
router.post('/preview-certificate', generateSampleCertificatePreview);

export default router;
