import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.js';
import { Event } from '../models/Event.js';
import { Notification } from '../models/Notification.js';
import { Registration } from '../models/Registration.js';
import { HackathonSubmission, IHackathonSubmission } from '../models/HackathonSubmission.js';
import { runCodeforcesHackathonJudge } from '../services/hackathonJudgeAgentService.js';

const sanitizeForParticipant = (sub: IHackathonSubmission, resultsPublished: boolean) => {
  const obj = sub.toObject();
  if (resultsPublished) {
    return { ...obj, resultsPublished: true };
  }
  return {
    _id: obj._id,
    eventId: obj.eventId,
    userId: obj.userId,
    teamName: obj.teamName,
    track: obj.track,
    projectTitle: obj.projectTitle,
    description: obj.description,
    techStack: obj.techStack,
    githubUrl: obj.githubUrl,
    prototypeUrl: obj.prototypeUrl,
    pptUrl: obj.pptUrl,
    pptFileName: obj.pptFileName,
    verdict: 'PENDING',
    score: 0,
    ruleChecks: [],
    judgeSummary: '',
    resultsPublished: false,
    updatedAt: obj.updatedAt,
  };
};

export const uploadPptFile = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.file) {
      res.status(400).json({ success: false, message: 'No PPT/PDF file uploaded' });
      return;
    }
    const fileUrl = `/uploads/submissions/${req.file.filename}`;
    res.json({
      success: true,
      pptUrl: fileUrl,
      pptFileName: req.file.originalname,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const submitHackathonProject = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Not authenticated' });
      return;
    }

    const {
      eventId,
      teamName,
      track,
      projectTitle,
      description,
      techStack,
      githubUrl,
      prototypeUrl,
      pptUrl,
      pptFileName,
    } = req.body;

    if (!eventId || !projectTitle || !description || !githubUrl || !prototypeUrl || !pptUrl) {
      res.status(400).json({
        success: false,
        message: 'Project title, description, GitHub URL, live prototype URL, and PPT deck are required.',
      });
      return;
    }

    const event = await Event.findById(eventId);
    if (!event) {
      res.status(404).json({ success: false, message: 'Hackathon not found' });
      return;
    }

    // Require participant to be registered for this hackathon before submitting
    const registration = await Registration.findOne({
      eventId: event._id,
      userId: req.user._id,
      status: { $ne: 'cancelled' },
    });
    if (!registration) {
      res.status(403).json({
        success: false,
        message: 'You must register for this hackathon first before submitting your project.',
      });
      return;
    }

    const techArr = Array.isArray(techStack)
      ? techStack
      : typeof techStack === 'string'
      ? techStack.split(',').map((t) => t.trim()).filter(Boolean)
      : [];

    const submittedAt = new Date();
    const judgeResult = await runCodeforcesHackathonJudge({
      event,
      projectTitle,
      description,
      track: track || 'Open Innovation',
      techStack: techArr,
      githubUrl,
      prototypeUrl,
      pptUrl,
      submittedAt,
    });

    const submission = await HackathonSubmission.findOneAndUpdate(
      { eventId: event._id, userId: req.user._id },
      {
        $set: {
          teamName: teamName || req.user.name || 'Solo Builder',
          track: track || 'Open Innovation',
          projectTitle,
          description,
          techStack: techArr,
          githubUrl: githubUrl.trim(),
          prototypeUrl: prototypeUrl.trim(),
          pptUrl: pptUrl.trim(),
          pptFileName: pptFileName || '',
          verdict: judgeResult.verdict,
          score: judgeResult.score,
          ruleChecks: judgeResult.ruleChecks,
          judgeSummary: judgeResult.judgeSummary,
          agentBriefSummary: judgeResult.agentBriefSummary,
          readmeExcerpt: judgeResult.readmeExcerpt,
          usedLlm: judgeResult.usedLlm,
          judgedAt: new Date(),
        },
      },
      { new: true, upsert: true }
    );

    const resultsPublished = Boolean(event.hackathonDetails?.resultsPublished);

    res.status(201).json({
      success: true,
      message: resultsPublished
        ? judgeResult.judgeSummary
        : 'Submission saved! Your PPT, prototype, and GitHub link are under AI & Organizer review. Results will appear once published.',
      submission: sanitizeForParticipant(submission, resultsPublished),
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const getMySubmissionForEvent = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { eventId } = req.params;
    const [submission, event, registration] = await Promise.all([
      HackathonSubmission.findOne({ eventId, userId: req.user?._id }),
      Event.findById(eventId).select('hackathonDetails.resultsPublished'),
      Registration.findOne({ eventId, userId: req.user?._id, status: { $ne: 'cancelled' } }).select('_id'),
    ]);

    const isRegistered = Boolean(registration);

    if (!submission) {
      res.json({ success: true, isRegistered, submission: null });
      return;
    }

    const resultsPublished = Boolean(event?.hackathonDetails?.resultsPublished);
    res.json({
      success: true,
      isRegistered,
      submission: sanitizeForParticipant(submission, resultsPublished),
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const getMyAllSubmissions = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const submissions = await HackathonSubmission.find({ userId: req.user?._id })
      .populate('eventId', 'title slug startDate endDate venueName hackathonDetails.resultsPublished')
      .sort({ updatedAt: -1 });

    const sanitized = submissions.map((s) => {
      const ev: any = s.eventId;
      const published = Boolean(ev?.hackathonDetails?.resultsPublished);
      return sanitizeForParticipant(s, published);
    });

    res.json({ success: true, submissions: sanitized });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const getEventSubmissions = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { eventId } = req.params;
    const event = await Event.findById(eventId);
    if (!event) {
      res.status(404).json({ success: false, message: 'Hackathon not found' });
      return;
    }

    // Require participant to be registered for this hackathon before submitting
    const registration = await Registration.findOne({
      eventId: event._id,
      userId: req.user._id,
      status: { $ne: 'cancelled' },
    });
    if (!registration) {
      res.status(403).json({
        success: false,
        message: 'You must register for this hackathon first before submitting your project.',
      });
      return;
    }

    if (String(event.organizerId) !== String(req.user?._id) && req.user?.role !== 'admin') {
      res.status(403).json({ success: false, message: 'Not authorized' });
      return;
    }

    const submissions = await HackathonSubmission.find({ eventId })
      .populate('userId', 'name email avatarUrl organization')
      .sort({ score: -1, updatedAt: -1 });

    const reviewedCount = submissions.filter(
      (s) => s.humanOverride?.status === 'approved' || s.humanOverride?.status === 'rejected'
    ).length;

    res.json({
      success: true,
      count: submissions.length,
      reviewedCount,
      allReviewed: submissions.length > 0 && reviewedCount === submissions.length,
      resultsPublished: Boolean(event.hackathonDetails?.resultsPublished),
      resultsPublishedAt: event.hackathonDetails?.resultsPublishedAt || null,
      submissions,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const rejudgeSubmission = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const submission = await HackathonSubmission.findById(id);
    if (!submission) {
      res.status(404).json({ success: false, message: 'Submission not found' });
      return;
    }

    const event = await Event.findById(submission.eventId);
    if (!event) {
      res.status(404).json({ success: false, message: 'Hackathon not found' });
      return;
    }

    if (String(event.organizerId) !== String(req.user?._id) && req.user?.role !== 'admin') {
      res.status(403).json({ success: false, message: 'Not authorized' });
      return;
    }

    const judgeResult = await runCodeforcesHackathonJudge({
      event,
      projectTitle: submission.projectTitle,
      description: submission.description,
      track: submission.track,
      techStack: submission.techStack,
      githubUrl: submission.githubUrl,
      prototypeUrl: submission.prototypeUrl,
      pptUrl: submission.pptUrl,
      submittedAt: submission.updatedAt || new Date(),
    });

    submission.verdict = judgeResult.verdict;
    submission.score = judgeResult.score;
    submission.ruleChecks = judgeResult.ruleChecks;
    submission.judgeSummary = judgeResult.judgeSummary;
    submission.agentBriefSummary = judgeResult.agentBriefSummary;
    submission.readmeExcerpt = judgeResult.readmeExcerpt;
    submission.usedLlm = judgeResult.usedLlm;
    submission.judgedAt = new Date();
    await submission.save();

    res.json({ success: true, message: 'Re-judged & 70-80 word summary refreshed', submission });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const humanReviewSubmission = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { status, note } = req.body as { status: 'approved' | 'rejected'; note?: string };

    const submission = await HackathonSubmission.findById(id);
    if (!submission) {
      res.status(404).json({ success: false, message: 'Submission not found' });
      return;
    }

    const event = await Event.findById(submission.eventId);
    if (!event || (String(event.organizerId) !== String(req.user?._id) && req.user?.role !== 'admin')) {
      res.status(403).json({ success: false, message: 'Not authorized' });
      return;
    }

    submission.humanOverride = {
      status,
      note: note || '',
      reviewedBy: req.user!._id,
      reviewedAt: new Date(),
    };
    submission.verdict = status === 'approved' ? 'ACCEPTED' : 'DISQUALIFIED';
    await submission.save();

    res.json({
      success: true,
      message: `Submission ${status === 'approved' ? 'accepted' : 'rejected'} via organizer review.`,
      submission,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const publishHackathonResults = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { eventId } = req.params;
    const event = await Event.findById(eventId);
    if (!event) {
      res.status(404).json({ success: false, message: 'Hackathon not found' });
      return;
    }

    // Require participant to be registered for this hackathon before submitting
    const registration = await Registration.findOne({
      eventId: event._id,
      userId: req.user._id,
      status: { $ne: 'cancelled' },
    });
    if (!registration) {
      res.status(403).json({
        success: false,
        message: 'You must register for this hackathon first before submitting your project.',
      });
      return;
    }

    if (String(event.organizerId) !== String(req.user?._id) && req.user?.role !== 'admin') {
      res.status(403).json({ success: false, message: 'Not authorized' });
      return;
    }

    const submissions = await HackathonSubmission.find({ eventId });
    if (submissions.length === 0) {
      res.status(400).json({ success: false, message: 'No submissions available to publish.' });
      return;
    }

    const unreviewed = submissions.filter(
      (s) => s.humanOverride?.status !== 'approved' && s.humanOverride?.status !== 'rejected'
    );

    if (unreviewed.length > 0) {
      res.status(400).json({
        success: false,
        message: `Please review all submissions first (${unreviewed.length} of ${submissions.length} still pending organizer review).`,
      });
      return;
    }

    if (!event.hackathonDetails) {
      event.hackathonDetails = {
        teamSizeMin: 1,
        teamSizeMax: 4,
        prizePool: '',
        tracks: [],
        judgingCriteria: [],
      };
    }
    event.hackathonDetails.resultsPublished = true;
    event.hackathonDetails.resultsPublishedAt = new Date();
    await event.save();

    await Promise.all(
      submissions.map((sub) =>
        Notification.create({
          userId: sub.userId,
          title: '🏆 Hackathon Results Published!',
          message: `Official results for "${event.title}" are now live. Check your project verdict on the hackathon page.`,
          type: 'system',
          link: `/hackathons/${event.slug}`,
        })
      )
    );

    res.json({
      success: true,
      message: `Official results published for ${submissions.length} submission(s)! Participants have been notified.`,
      resultsPublishedAt: event.hackathonDetails.resultsPublishedAt,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
};
