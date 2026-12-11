import { Router } from 'express';
import { getRewardsDashboard, getLeaderboard, claimGoodie } from '../controllers/rewardController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.get('/dashboard', authenticate, getRewardsDashboard);
router.get('/leaderboard', getLeaderboard);
router.post('/claim-goodie', authenticate, claimGoodie);

export default router;
