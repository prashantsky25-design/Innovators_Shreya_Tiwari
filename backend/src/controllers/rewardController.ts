import { Response } from 'express';
import { User } from '../models/User.js';
import { CoinTransaction } from '../models/CoinTransaction.js';
import { Achievement } from '../models/Achievement.js';
import { GoodieClaim } from '../models/GoodieClaim.js';
import { Notification } from '../models/Notification.js';
import { AuthRequest } from '../middleware/auth.js';

export const GOODIES_CATALOG = [
  {
    id: 'nexusgate-hoodie',
    name: 'NexusGate Official Developer Hoodie',
    description: 'Heavyweight navy cotton hoodie with embroidered NexusGate crest.',
    coinsCost: 100,
    requiresSize: true,
    badge: '🧥',
  },
  {
    id: 'builder-swag-pack',
    name: 'Builder Swag Pack (Tee + Stickers + Pin)',
    description: 'Limited-edition hackathon tee, die-cut laptop stickers, and metal pin.',
    coinsCost: 100,
    requiresSize: true,
    badge: '🎁',
  },
  {
    id: 'desk-kit',
    name: 'Developer Desk Kit (Bottle + Notebook)',
    description: 'Insulated steel bottle and dot-grid hardcover engineering notebook.',
    coinsCost: 100,
    requiresSize: false,
    badge: '🎒',
  },
];

export const getRewardsDashboard = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?._id;
    const user = await User.findById(userId);

    if (!user) {
      res.status(404).json({ success: false, message: 'User not found' });
      return;
    }

    // Coin transactions ledger
    const transactions = await CoinTransaction.find({ userId })
      .populate('eventId', 'title slug')
      .sort({ timestamp: -1 })
      .limit(50);

    // Milestones definition & user unlock status
    const allAchievements = await Achievement.find().sort({ threshold: 1 });

    const achievementsProgress = allAchievements.map((ach) => {
      let isUnlocked = user.badges.includes(ach.code);
      let currentMetric = 0;
      if (ach.category === 'attendance') {
        currentMetric = user.eventsAttendedCount;
      } else if (ach.category === 'coins') {
        currentMetric = user.totalCoinsEarned;
      }

      const progressPercent = Math.min(100, Math.round((currentMetric / ach.threshold) * 100));

      return {
        ...ach.toObject(),
        isUnlocked,
        currentMetric,
        progressPercent,
      };
    });

    // Milestone toward 100 coins
    const centurionProgress = Math.min(100, Math.round((user.totalCoinsEarned / 100) * 100));

    // Calculate level based on total coins
    let level = 'Novice Explorer';
    let levelBadge = '🌱';
    if (user.totalCoinsEarned >= 100) {
      level = 'Sphere Legend';
      levelBadge = '👑';
    } else if (user.totalCoinsEarned >= 50) {
      level = 'Master Pioneer';
      levelBadge = '🌟';
    } else if (user.totalCoinsEarned >= 20) {
      level = 'Active Enthusiast';
      levelBadge = '⚡';
    }

    const goodieClaims = await GoodieClaim.find({ userId }).sort({ claimedAt: -1 });

    res.json({
      success: true,
      balance: user.eventCoinsBalance,
      totalEarned: user.totalCoinsEarned,
      eventsAttended: user.eventsAttendedCount,
      level,
      levelBadge,
      centurionProgress,
      canClaimGoodies: user.eventCoinsBalance >= 100,
      goodiesCatalog: GOODIES_CATALOG,
      goodieClaims,
      badges: user.badges,
      achievements: achievementsProgress,
      transactions,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const getLeaderboard = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    // Only users who have opted into the leaderboard are shown
    const leaders = await User.find({
      isLeaderboardOptedIn: true,
      role: 'participant',
      totalCoinsEarned: { $gt: 0 },
    })
      .select('name avatarUrl organization totalCoinsEarned eventsAttendedCount badges')
      .sort({ totalCoinsEarned: -1, eventsAttendedCount: -1 })
      .limit(25);

    const ranked = leaders.map((leader, index) => ({
      rank: index + 1,
      id: leader._id,
      name: leader.name,
      avatarUrl: leader.avatarUrl,
      organization: leader.organization,
      totalCoins: leader.totalCoinsEarned,
      eventsAttended: leader.eventsAttendedCount,
      badgesCount: leader.badges.length,
      isCurrentUser: req.user ? String(leader._id) === String(req.user._id) : false,
    }));

    res.json({ success: true, leaderboard: ranked });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const claimGoodie = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?._id;
    const { goodieId, shippingSize, deliveryNote } = req.body;

    if (!userId) {
      res.status(401).json({ success: false, message: 'Authentication required' });
      return;
    }

    const goodie = GOODIES_CATALOG.find((g) => g.id === goodieId);
    if (!goodie) {
      res.status(404).json({ success: false, message: 'Selected goodie not found' });
      return;
    }

    // Atomic balance deduction preventing double-claims
    const updatedUser = await User.findOneAndUpdate(
      { _id: userId, eventCoinsBalance: { $gte: goodie.coinsCost } },
      { $inc: { eventCoinsBalance: -goodie.coinsCost } },
      { new: true }
    );

    if (!updatedUser) {
      res.status(400).json({
        success: false,
        message: `You need at least ${goodie.coinsCost} available EventCoins to claim this goodie.`,
      });
      return;
    }

    const claimCode = `NXG-GOODIE-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;

    await CoinTransaction.create({
      userId,
      amount: -goodie.coinsCost,
      balanceAfter: updatedUser.eventCoinsBalance,
      type: 'redeem',
      reason: `Redeemed ${goodie.coinsCost} EventCoins for ${goodie.name}`,
      idempotencyKey: `goodie_${claimCode}`,
    });

    const claim = await GoodieClaim.create({
      userId,
      goodieId: goodie.id,
      goodieName: goodie.name,
      coinsCost: goodie.coinsCost,
      claimCode,
      shippingSize: goodie.requiresSize ? shippingSize || 'M' : 'N/A',
      deliveryNote: deliveryNote || '',
      status: 'claimed',
      claimedAt: new Date(),
    });

    await Notification.create({
      userId,
      title: '🎁 Goodie Claimed!',
      message: `You redeemed 100 EventCoins for "${goodie.name}". Claim Code: ${claimCode}`,
      type: 'coins',
      link: '/participant/rewards',
    });

    res.status(201).json({
      success: true,
      message: `Goodie claimed! Your voucher code is ${claimCode}.`,
      claim,
      newBalance: updatedUser.eventCoinsBalance,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
};
