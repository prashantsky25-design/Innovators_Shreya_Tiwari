import { IEvent, ISponsor } from '../models/Event.js';

export interface CertificateDesignProposal {
  name: string;
  themeName: string;
  title: string;
  subtitle: string;
  bodyText: string;
  signatureName: string;
  signatureTitle: string;
  primaryColor: string;
  accentColor: string;
  backgroundColor: string;
  textColor: string;
  fontFamily: 'Helvetica' | 'Times-Roman' | 'Courier';
  borderStyle: 'classic' | 'modern' | 'minimal' | 'golden' | 'cyber';
  showQr: boolean;
  sponsors: ISponsor[];
  reasoning: string[];
  confidenceScore: number;
  usedLlm: boolean;
}

export interface EventReadinessProposal {
  readinessScore: number;
  eventType: 'event' | 'hackathon';
  recommendedActions: Array<{
    key: string;
    label: string;
    priority: 'high' | 'medium' | 'low';
    autoApplicable: boolean;
  }>;
  suggestedTracks?: string[];
  suggestedJudgingCriteria?: string[];
  reasoning: string[];
  confidenceScore: number;
  usedLlm: boolean;
}

const buildDeterministicCertificateDesign = (
  event: Partial<IEvent>,
  sponsors: ISponsor[],
  organizerName: string,
  customPrompt?: string
): CertificateDesignProposal => {
  const isHackathon = event.eventType === 'hackathon' || event.domain === 'Hackathons';
  const domain = (event.domain || '').toLowerCase();
  const promptLower = (customPrompt || '').toLowerCase();

  let themeName = 'Royal Indigo & Gold';
  let primaryColor = '#3730a3';
  let accentColor = '#d97706';
  let backgroundColor = '#fafafa';
  let textColor = '#0f172a';
  let fontFamily: 'Helvetica' | 'Times-Roman' | 'Courier' = 'Helvetica';
  let borderStyle: 'classic' | 'modern' | 'minimal' | 'golden' | 'cyber' = 'golden';

  if (promptLower.includes('dark') || promptLower.includes('cyber') || promptLower.includes('neon') || isHackathon || domain.includes('cyber')) {
    themeName = isHackathon ? 'Midnight Cyber Hackathon' : 'Obsidian Tech Matrix';
    primaryColor = '#4f46e5';
    accentColor = '#06b6d4';
    backgroundColor = '#0f172a';
    textColor = '#f8fafc';
    fontFamily = promptLower.includes('mono') || promptLower.includes('code') ? 'Courier' : 'Helvetica';
    borderStyle = 'cyber';
  } else if (promptLower.includes('classic') || promptLower.includes('academic') || promptLower.includes('serif') || domain.includes('workshop') || domain.includes('seminar')) {
    themeName = 'Ivory Academic Heritage';
    primaryColor = '#1e3a8a';
    accentColor = '#b45309';
    backgroundColor = '#fffdf7';
    textColor = '#1e293b';
    fontFamily = 'Times-Roman';
    borderStyle = 'classic';
  } else if (domain.includes('startup') || domain.includes('ai')) {
    themeName = 'Emerald Horizon Modern';
    primaryColor = '#047857';
    accentColor = '#10b981';
    backgroundColor = '#f8fafc';
    textColor = '#0f172a';
    fontFamily = 'Helvetica';
    borderStyle = 'modern';
  } else if (domain.includes('cultural') || domain.includes('art')) {
    themeName = 'Crimson & Champagne Gala';
    primaryColor = '#9f1239';
    accentColor = '#f59e0b';
    backgroundColor = '#fffbeb';
    textColor = '#1c1917';
    fontFamily = 'Times-Roman';
    borderStyle = 'golden';
  }

  const title = isHackathon
    ? 'CERTIFICATE OF HACKATHON EXCELLENCE'
    : 'CERTIFICATE OF PARTICIPATION';

  const subtitle = 'THIS IS PROUDLY PRESENTED TO';
  const bodyText = isHackathon
    ? `for outstanding innovation, rapid prototyping, and verified participation during the hackathon`
    : `for active engagement, skill building, and verified attendance at`;

  const sponsorNames = sponsors.map((s) => s.name).join(', ');
  const reasoning = [
    `Analyzed ${isHackathon ? 'Hackathon' : 'Event'} "${event.title}" in domain "${event.domain || 'General'}".`,
    `Selected "${themeName}" palette (${primaryColor} primary, ${accentColor} accent) with high-contrast background (${backgroundColor}).`,
    `Unified typography across the entire certificate using "${fontFamily}" so headers, recipient name, body, and signatures stay visually cohesive.`,
    sponsors.length > 0
      ? `Integrated ${sponsors.length} sponsor brand slot(s) (${sponsorNames}) in the official sponsor strip with tier badges.`
      : `Reserved clean header spacing; add sponsor logos anytime before approving.`,
    `Enabled bottom-end cryptographic QR verification seal linked to /certificates/verify/:id for instant authenticity checks.`,
  ];

  if (customPrompt?.trim()) {
    reasoning.push(`Applied organizer styling instruction: "${customPrompt.trim()}".`);
  }

  return {
    name: `${event.title} — AI Agent Theme`,
    themeName,
    title,
    subtitle,
    bodyText,
    signatureName: organizerName || 'Program Director',
    signatureTitle: isHackathon ? 'Lead Hackathon Convener, Elevate' : 'Lead Organizer, Elevate',
    primaryColor,
    accentColor,
    backgroundColor,
    textColor,
    fontFamily,
    borderStyle,
    showQr: true,
    sponsors,
    reasoning,
    confidenceScore: 94,
    usedLlm: false,
  };
};

export const runCertificateDesignAgent = async (params: {
  event: Partial<IEvent>;
  sponsorsOverride?: ISponsor[];
  organizerName: string;
  customPrompt?: string;
}): Promise<CertificateDesignProposal> => {
  const { event, sponsorsOverride, organizerName, customPrompt } = params;
  const sponsors: ISponsor[] =
    Array.isArray(sponsorsOverride) && sponsorsOverride.length > 0
      ? sponsorsOverride
      : Array.isArray(event.sponsors)
      ? event.sponsors
      : [];

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return buildDeterministicCertificateDesign(event, sponsors, organizerName, customPrompt);
  }

  try {
    const prompt = `You are an independent Certificate Design AI Agent for Elevate.
Design a cohesive, print-ready certificate for this ${event.eventType || 'event'}:
- Title: ${event.title}
- Domain: ${event.domain}
- Description: ${(event.description || '').slice(0, 400)}
- Sponsors: ${sponsors.map((s) => `${s.name} (${s.tier || 'Partner'})`).join(', ') || 'None'}
- Organizer preference: ${customPrompt || 'Match the event theme and sponsor branding cleanly.'}

Return ONLY valid JSON with these exact keys:
{
  "themeName": "string (2-4 words)",
  "title": "string (uppercase certificate heading)",
  "subtitle": "string (uppercase short lead-in)",
  "bodyText": "string (1 concise sentence)",
  "primaryColor": "#hex",
  "accentColor": "#hex",
  "backgroundColor": "#hex (either #fafafa/#fffdf7 for light or #0f172a for dark)",
  "textColor": "#hex (high contrast against backgroundColor)",
  "fontFamily": "Helvetica" | "Times-Roman" | "Courier",
  "borderStyle": "classic" | "modern" | "minimal" | "golden" | "cyber",
  "reasoning": ["step 1", "step 2", "step 3", "step 4"]
}`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json', temperature: 0.4 },
        }),
      }
    );

    if (!response.ok) {
      throw new Error(`Gemini API HTTP ${response.status}`);
    }

    const data: any = await response.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) throw new Error('Empty Gemini response');

    const parsed = JSON.parse(rawText);
    const validFonts = ['Helvetica', 'Times-Roman', 'Courier'];
    const validBorders = ['classic', 'modern', 'minimal', 'golden', 'cyber'];

    return {
      name: `${event.title} — AI Agent Theme`,
      themeName: parsed.themeName || 'AI Curated Theme',
      title: parsed.title || 'CERTIFICATE OF EXCELLENCE',
      subtitle: parsed.subtitle || 'THIS IS PROUDLY PRESENTED TO',
      bodyText: parsed.bodyText || 'for active participation and verified attendance at',
      signatureName: organizerName || 'Program Director',
      signatureTitle: event.eventType === 'hackathon' ? 'Lead Hackathon Convener, Elevate' : 'Lead Organizer, Elevate',
      primaryColor: /^#[0-9a-fA-F]{6}$/.test(parsed.primaryColor) ? parsed.primaryColor : '#4338ca',
      accentColor: /^#[0-9a-fA-F]{6}$/.test(parsed.accentColor) ? parsed.accentColor : '#d97706',
      backgroundColor: /^#[0-9a-fA-F]{6}$/.test(parsed.backgroundColor) ? parsed.backgroundColor : '#fafafa',
      textColor: /^#[0-9a-fA-F]{6}$/.test(parsed.textColor) ? parsed.textColor : '#0f172a',
      fontFamily: validFonts.includes(parsed.fontFamily) ? parsed.fontFamily : 'Helvetica',
      borderStyle: validBorders.includes(parsed.borderStyle) ? parsed.borderStyle : 'modern',
      showQr: true,
      sponsors,
      reasoning: Array.isArray(parsed.reasoning)
        ? parsed.reasoning
        : ['Synthesized cohesive theme, font family, sponsor strip, and verification QR via Gemini AI Agent.'],
      confidenceScore: 96,
      usedLlm: true,
    };
  } catch (err) {
    console.warn('[CertificateDesignAgent] Falling back to deterministic engine:', (err as Error).message);
    return buildDeterministicCertificateDesign(event, sponsors, organizerName, customPrompt);
  }
};

export const runEventReadinessAgent = async (event: Partial<IEvent>): Promise<EventReadinessProposal> => {
  const isHackathon = event.eventType === 'hackathon' || event.domain === 'Hackathons';
  const recommendedActions: EventReadinessProposal['recommendedActions'] = [];
  const reasoning: string[] = [];
  let score = 100;

  if (!event.sponsors || event.sponsors.length === 0) {
    score -= 10;
    recommendedActions.push({
      key: 'add_sponsors',
      label: 'Add at least 1 sponsor or community partner logo for custom certificate co-branding',
      priority: 'medium',
      autoApplicable: false,
    });
    reasoning.push('No sponsor logos attached yet; co-branded certificates increase sponsor ROI.');
  }

  if (isHackathon) {
    if (!event.hackathonDetails?.prizePool) {
      score -= 15;
      recommendedActions.push({
        key: 'set_prize_pool',
        label: 'Specify a clear Prize Pool (e.g. ₹1,00,000 + Cloud Credits) to boost team signups',
        priority: 'high',
        autoApplicable: false,
      });
    }
    if (!event.hackathonDetails?.tracks || event.hackathonDetails.tracks.length === 0) {
      score -= 15;
      recommendedActions.push({
        key: 'add_tracks',
        label: 'Auto-populate 4 balanced Hackathon Tracks (AI Agents, Web3/FinTech, Sustainability, Open Innovation)',
        priority: 'high',
        autoApplicable: true,
      });
      reasoning.push('Hackathon lacks defined tracks; clear problem tracks improve submission quality.');
    }
    if (!event.hackathonDetails?.judgingCriteria || event.hackathonDetails.judgingCriteria.length === 0) {
      score -= 10;
      recommendedActions.push({
        key: 'add_judging',
        label: 'Auto-populate standard Hackathon Judging Rubric (Innovation, Execution, Impact, Presentation)',
        priority: 'medium',
        autoApplicable: true,
      });
    }
  }

  if (!event.certificateTemplateId && event.certificateEnabled !== false) {
    score -= 10;
    recommendedActions.push({
      key: 'generate_cert_template',
      label: 'Run Certificate Design Agent to generate a theme-matched, QR-verified certificate template',
      priority: 'high',
      autoApplicable: true,
    });
    reasoning.push('Event has certificates enabled but no custom event-specific template linked yet.');
  }

  if (recommendedActions.length === 0) {
    reasoning.push('All core metadata, capacity, and verification safeguards are configured cleanly.');
  }

  return {
    readinessScore: Math.max(40, score),
    eventType: isHackathon ? 'hackathon' : 'event',
    recommendedActions,
    suggestedTracks: isHackathon
      ? ['Autonomous AI Agents', 'FinTech & Digital Trust', 'Climate & Sustainability', 'Open Innovation']
      : undefined,
    suggestedJudgingCriteria: isHackathon
      ? ['Technical Complexity & Architecture (30%)', 'Innovation & Originality (25%)', 'Real-World Impact (25%)', 'Live Demo & UX (20%)']
      : undefined,
    reasoning,
    confidenceScore: 93,
    usedLlm: false,
  };
};
