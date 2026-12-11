import crypto from 'crypto';
import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.js';
import { Event } from '../models/Event.js';
import { CertificateTemplate } from '../models/CertificateTemplate.js';
import { Certificate } from '../models/Certificate.js';
import { Attendance } from '../models/Attendance.js';
import { AgentDecision } from '../models/AgentDecision.js';
import { AuditLog } from '../models/AuditLog.js';
import { User } from '../models/User.js';
import { Notification } from '../models/Notification.js';
import { runCertificateDesignAgent, runEventReadinessAgent } from '../services/certificateAgentService.js';
import { generateCertificatePdf } from '../services/certificatePdfService.js';
import { config } from '../config/env.js';

export const proposeCertificateDesign = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { eventId, sponsors, customPrompt } = req.body;
    if (!eventId) {
      res.status(400).json({ success: false, message: 'eventId is required' });
      return;
    }

    const event = await Event.findById(eventId);
    if (!event) {
      res.status(404).json({ success: false, message: 'Event or Hackathon not found' });
      return;
    }

    if (String(event.organizerId) !== String(req.user?._id) && req.user?.role !== 'admin') {
      res.status(403).json({ success: false, message: 'Not authorized' });
      return;
    }

    const proposal = await runCertificateDesignAgent({
      event,
      sponsorsOverride: Array.isArray(sponsors) ? sponsors : undefined,
      organizerName: req.user?.name || 'Program Director',
      customPrompt,
    });

    const decision = await AgentDecision.create({
      agentName: 'CertificateDesignAgent',
      decisionType: 'certificate_design',
      organizerId: req.user!._id,
      eventId: event._id,
      status: 'pending_approval',
      title: `Certificate Design Proposal: ${event.title}`,
      summary: `Proposed "${proposal.themeName}" theme using unified "${proposal.fontFamily}" typography, ${proposal.sponsors.length} sponsor logo(s), and bottom verification QR code.`,
      reasoning: proposal.reasoning,
      confidenceScore: proposal.confidenceScore,
      usedLlm: proposal.usedLlm,
      proposedPayload: proposal,
    });

    res.status(201).json({
      success: true,
      message: 'Certificate Design Agent generated a proposal awaiting your approval.',
      decision,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const proposeEventReadiness = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { eventId } = req.body;
    if (!eventId) {
      res.status(400).json({ success: false, message: 'eventId is required' });
      return;
    }

    const event = await Event.findById(eventId);
    if (!event) {
      res.status(404).json({ success: false, message: 'Event or Hackathon not found' });
      return;
    }

    if (String(event.organizerId) !== String(req.user?._id) && req.user?.role !== 'admin') {
      res.status(403).json({ success: false, message: 'Not authorized' });
      return;
    }

    const proposal = await runEventReadinessAgent(event);

    const decision = await AgentDecision.create({
      agentName: 'EventReadinessAgent',
      decisionType: 'event_launch_review',
      organizerId: req.user!._id,
      eventId: event._id,
      status: 'pending_approval',
      title: `Readiness Audit (${proposal.readinessScore}/100): ${event.title}`,
      summary: `Analyzed ${proposal.eventType} configuration with ${proposal.recommendedActions.length} explicit recommendation(s) requiring organizer sign-off.`,
      reasoning: proposal.reasoning,
      confidenceScore: proposal.confidenceScore,
      usedLlm: proposal.usedLlm,
      proposedPayload: proposal,
    });

    res.status(201).json({
      success: true,
      message: 'Readiness Agent created an explicit HITL review decision.',
      decision,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const proposeBatchCertificateIssuance = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { eventId } = req.body;
    const event = await Event.findById(eventId);
    if (!event) {
      res.status(404).json({ success: false, message: 'Event or Hackathon not found' });
      return;
    }

    if (String(event.organizerId) !== String(req.user?._id) && req.user?.role !== 'admin') {
      res.status(403).json({ success: false, message: 'Not authorized' });
      return;
    }

    const attendanceCount = await Attendance.countDocuments({ eventId: event._id });
    const existingCertCount = await Certificate.countDocuments({ eventId: event._id });
    const template = await CertificateTemplate.findOne({
      $or: [{ eventId: event._id }, { organizerId: event.organizerId, isDefault: true }],
    });

    const decision = await AgentDecision.create({
      agentName: 'BatchIssuanceAgent',
      decisionType: 'batch_certificate_issuance',
      organizerId: req.user!._id,
      eventId: event._id,
      status: 'pending_approval',
      title: `Batch Issue / Refresh Certificates: ${event.title}`,
      summary: `Ready to generate QR-verified PDF certificates for ${attendanceCount} verified attendee(s) (${existingCertCount} already issued) using "${template?.themeName || 'Standard Theme'}".`,
      reasoning: [
        `Verified ${attendanceCount} checked-in participant(s) in Attendance registry.`,
        `Matched template "${template?.name || 'Default'}" with font "${template?.fontFamily || 'Helvetica'}" and ${(template?.sponsors?.length || event.sponsors?.length || 0)} sponsor logo(s).`,
        `Explicit human-in-the-loop confirmation required before bulk cryptographic PDF generation.`,
      ],
      confidenceScore: 98,
      usedLlm: false,
      proposedPayload: {
        eventId: event._id,
        attendanceCount,
        existingCertCount,
        templateId: template?._id,
        themeName: template?.themeName || 'Elevate Standard',
        fontFamily: template?.fontFamily || 'Helvetica',
        sponsorsCount: template?.sponsors?.length || event.sponsors?.length || 0,
      },
    });

    res.status(201).json({
      success: true,
      message: 'Batch certificate issuance queued for explicit human approval.',
      decision,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const getAgentDecisions = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { status, eventId } = req.query;
    const filter: any = { organizerId: req.user?._id };
    if (status && status !== 'all') filter.status = status;
    if (eventId) filter.eventId = eventId;

    const decisions = await AgentDecision.find(filter)
      .populate('eventId', 'title slug eventType domain sponsors startDate')
      .sort({ createdAt: -1 })
      .limit(50);

    res.json({ success: true, count: decisions.length, decisions });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const resolveAgentDecision = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { action, humanEdits, humanFeedback } = req.body as {
      action: 'approve' | 'modify_approve' | 'reject';
      humanEdits?: Record<string, any>;
      humanFeedback?: string;
    };

    const decision = await AgentDecision.findById(id);
    if (!decision) {
      res.status(404).json({ success: false, message: 'Agent decision not found' });
      return;
    }

    if (String(decision.organizerId) !== String(req.user?._id) && req.user?.role !== 'admin') {
      res.status(403).json({ success: false, message: 'Not authorized' });
      return;
    }

    if (action === 'reject') {
      decision.status = 'rejected';
      decision.humanFeedback = humanFeedback || 'Rejected by organizer';
      decision.decidedBy = req.user!._id;
      decision.decidedAt = new Date();
      await decision.save();

      res.json({ success: true, message: 'Agent proposal rejected.', decision });
      return;
    }

    const finalPayload = {
      ...decision.proposedPayload,
      ...(humanEdits || {}),
    };

    let appliedResourceId = '';
    const event = await Event.findById(decision.eventId);

    if (decision.decisionType === 'certificate_design' && event) {
      // Persist approved CertificateTemplate and attach to Event
      const template = await CertificateTemplate.create({
        organizerId: req.user!._id,
        eventId: event._id,
        name: finalPayload.name || `${event.title} — Approved Template`,
        title: finalPayload.title,
        subtitle: finalPayload.subtitle,
        bodyText: finalPayload.bodyText,
        signatureName: finalPayload.signatureName,
        signatureTitle: finalPayload.signatureTitle,
        primaryColor: finalPayload.primaryColor,
        accentColor: finalPayload.accentColor,
        backgroundColor: finalPayload.backgroundColor || '#fafafa',
        textColor: finalPayload.textColor || '#0f172a',
        fontFamily: finalPayload.fontFamily || 'Helvetica',
        themeName: finalPayload.themeName || 'AI Agent Theme',
        borderStyle: finalPayload.borderStyle || 'golden',
        showQr: finalPayload.showQr !== false,
        sponsors: Array.isArray(finalPayload.sponsors) ? finalPayload.sponsors : [],
        generatedByAgent: true,
        agentReasoning: (decision.reasoning || []).join(' '),
        approvedByHuman: true,
        approvedAt: new Date(),
        isDefault: Boolean(finalPayload.isDefault),
      });

      event.certificateTemplateId = template._id;
      if (Array.isArray(finalPayload.sponsors) && finalPayload.sponsors.length > 0) {
        event.sponsors = finalPayload.sponsors;
      }
      await event.save();
      appliedResourceId = String(template._id);
    } else if (decision.decisionType === 'event_launch_review' && event) {
      if (event.eventType === 'hackathon') {
        event.hackathonDetails = {
          teamSizeMin: event.hackathonDetails?.teamSizeMin || 1,
          teamSizeMax: event.hackathonDetails?.teamSizeMax || 4,
          prizePool: event.hackathonDetails?.prizePool || '',
          tracks:
            event.hackathonDetails?.tracks && event.hackathonDetails.tracks.length > 0
              ? event.hackathonDetails.tracks
              : finalPayload.suggestedTracks || [],
          judgingCriteria:
            event.hackathonDetails?.judgingCriteria && event.hackathonDetails.judgingCriteria.length > 0
              ? event.hackathonDetails.judgingCriteria
              : finalPayload.suggestedJudgingCriteria || [],
          submissionDeadline: event.hackathonDetails?.submissionDeadline,
        };
        await event.save();
      }
      appliedResourceId = String(event._id);
    } else if (decision.decisionType === 'batch_certificate_issuance' && event) {
      const attendances = await Attendance.find({ eventId: event._id });
      const template = await CertificateTemplate.findOne({
        $or: [{ eventId: event._id }, { organizerId: event.organizerId, isDefault: true }],
      });

      let issuedCount = 0;
      for (const att of attendances) {
        const participant = await User.findById(att.userId);
        if (!participant) continue;

        const existing = await Certificate.findOne({ attendanceId: att._id });
        const certSerial =
          existing?.certificateId ||
          `CERT-${new Date().getFullYear()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
        const verificationUrl = `${config.frontendUrl}/certificates/verify/${certSerial}`;
        const verificationHash = crypto
          .createHmac('sha256', config.jwtSecret)
          .update(`${certSerial}:${event._id}:${participant._id}`)
          .digest('hex')
          .slice(0, 16)
          .toUpperCase();

        const sponsorsForCert =
          template?.sponsors && template.sponsors.length > 0
            ? template.sponsors
            : event.sponsors || [];

        const pdfPath = await generateCertificatePdf({
          certificateId: certSerial,
          participantName: participant.name,
          eventTitle: event.title,
          eventType: event.eventType || 'event',
          eventDate: event.startDate.toLocaleDateString('en-US', { dateStyle: 'long' }),
          organizerName: template?.signatureName || req.user?.name || 'Elevate Committee',
          organizerRole: template?.signatureTitle || 'Lead Organizer',
          verificationUrl,
          template: template
            ? {
                title: template.title,
                subtitle: template.subtitle,
                bodyText: template.bodyText,
                primaryColor: template.primaryColor,
                accentColor: template.accentColor,
                backgroundColor: template.backgroundColor,
                textColor: template.textColor,
                fontFamily: template.fontFamily,
                themeName: template.themeName,
                borderStyle: template.borderStyle,
                showQr: template.showQr,
                sponsors: sponsorsForCert,
              }
            : { sponsors: sponsorsForCert, showQr: true },
        });

        if (existing) {
          existing.pdfPath = pdfPath;
          existing.themeName = template?.themeName || 'Elevate Standard';
          existing.fontFamily = template?.fontFamily || 'Helvetica';
          existing.sponsors = sponsorsForCert;
          existing.verificationHash = verificationHash;
          await existing.save();
        } else {
          await Certificate.create({
            certificateId: certSerial,
            eventId: event._id,
            userId: participant._id,
            attendanceId: att._id,
            participantName: participant.name,
            eventTitle: event.title,
            eventType: event.eventType || 'event',
            eventDate: event.startDate,
            pdfPath,
            verificationUrl,
            verificationHash,
            themeName: template?.themeName || 'Elevate Standard',
            fontFamily: template?.fontFamily || 'Helvetica',
            sponsors: sponsorsForCert,
            status: 'issued',
            issuedAt: new Date(),
          });

          await Notification.create({
            userId: participant._id,
            title: '🎓 Certificate Issued!',
            message: `Your custom QR-verified certificate for "${event.title}" is ready.`,
            type: 'certificate',
            link: '/participant/certificates',
          });
        }
        issuedCount++;
      }
      appliedResourceId = `${issuedCount} certificate(s)`;
    }

    decision.status = action === 'modify_approve' ? 'modified_and_approved' : 'approved';
    decision.humanEdits = humanEdits;
    decision.humanFeedback = humanFeedback || '';
    decision.decidedBy = req.user!._id;
    decision.decidedAt = new Date();
    decision.appliedResourceId = appliedResourceId;
    await decision.save();

    await AuditLog.create({
      actorId: req.user!._id,
      actorEmail: req.user!.email,
      action: 'HITL_AGENT_DECISION_APPROVED',
      targetType: 'AgentDecision',
      targetId: String(decision._id),
      details: { agentName: decision.agentName, decisionType: decision.decisionType, appliedResourceId },
      ip: req.ip,
      userAgent: req.get('User-Agent') || '',
    });

    res.json({
      success: true,
      message: 'Human-in-the-loop approval recorded and applied!',
      decision,
      appliedResourceId,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const generateSampleCertificatePreview = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const {
      participantName = 'Aarav Sharma',
      eventTitle = 'Elevate AI & Cloud Hackathon 2026',
      eventType = 'hackathon',
      template,
    } = req.body;

    const sampleSerial = `PREVIEW-${Date.now().toString(36).toUpperCase()}`;
    const verificationUrl = `${config.frontendUrl}/certificates/verify/${sampleSerial}`;

    const pdfPath = await generateCertificatePdf({
      certificateId: sampleSerial,
      participantName,
      eventTitle,
      eventType,
      eventDate: new Date().toLocaleDateString('en-US', { dateStyle: 'long' }),
      organizerName: template?.signatureName || req.user?.name || 'Program Director',
      organizerRole: template?.signatureTitle || 'Lead Organizer, Elevate',
      verificationUrl,
      template,
    });

    res.json({ success: true, pdfPath, sampleSerial });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
};
