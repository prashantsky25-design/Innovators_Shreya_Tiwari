/**
 * seedDemoHackathon.ts
 *
 * Creates a fresh "NexusGate Demo Hackathon" with:
 *   - 6 participant accounts (each representing a team)
 *   - All 6 registered for the hackathon
 *   - Round 1 (Pitch Deck) OPEN — all 6 teams have submitted
 *   - Round 2 (Live Demo) and Round 3 (Grand Finale) in DRAFT
 *
 * Run:  npx tsx src/utils/seedDemoHackathon.ts
 *       (or: node dist/utils/seedDemoHackathon.js  after a build)
 *
 * The script is idempotent: re-running it skips creation if the hackathon
 * slug already exists and prints the existing event URL.
 */

import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import mongoose, { Types } from 'mongoose';
import PDFDocument from 'pdfkit';
import { connectDB, disconnectDB } from '../config/db.js';
import { User } from '../models/User.js';
import { Event } from '../models/Event.js';
import { Registration } from '../models/Registration.js';
import { Ticket } from '../models/Ticket.js';
import { HackathonSubmission, RoundSubmission } from '../models/HackathonSubmission.js';
import { EvaluationRun, PitchArtifact, ProposedScore } from '../models/EvaluationArtifacts.js';
import { Consent, ScoringConsent, ANALYSIS_POLICY, SCORING_POLICY } from '../models/Consent.js';
import { generateTicketCode, generateTicketToken } from '../services/ticketService.js';
import { digest, writeDeck } from '../services/projectArtifacts.js';
import { config } from '../config/env.js';

// ─── helpers ────────────────────────────────────────────────────────────────

async function makePdf(text: string): Promise<Buffer> {
  const doc = new PDFDocument({ margin: 60 });
  const chunks: Buffer[] = [];
  return new Promise((resolve, reject) => {
    doc.on('data', (c: Buffer) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    doc.fontSize(14).text(text, { paragraphGap: 8 });
    doc.end();
  });
}

async function grantConsent(userId: Types.ObjectId) {
  const rev = randomUUID();
  const change = { granted: true, revision: rev, at: new Date(), policy: ANALYSIS_POLICY };
  await Consent.findOneAndUpdate(
    { userId },
    { $set: { purpose: 'project-analysis', policy: ANALYSIS_POLICY, current: change }, $push: { history: change } },
    { upsert: true },
  );
  const srev = randomUUID();
  const sc = { granted: true, revision: srev, at: new Date(), policy: SCORING_POLICY };
  await ScoringConsent.findOneAndUpdate(
    { userId },
    { $set: { purpose: 'ai-scoring', policy: SCORING_POLICY, current: sc }, $push: { history: sc } },
    { upsert: true },
  );
  return { analysisRevision: rev, scoringRevision: srev };
}

// ─── team data ───────────────────────────────────────────────────────────────

const TEAMS = [
  {
    name: 'Priya Nair',       email: 'priya.demo@nexusgate.test',   team: 'GreenGrid',
    project: 'Smart energy dashboard for college hostels',
    description: `GreenGrid is an IoT-powered dashboard that monitors and reduces electricity consumption in college hostels. Sensors on every floor feed real-time data into a React interface. Students receive weekly personalised tips generated from their usage patterns. Early pilot reduced hostel consumption by 18 % over two weeks.\n\nTech stack: React, Node.js, MQTT, InfluxDB, Raspberry Pi. The system is offline-capable through a local edge cache.\n\nClaims: Real-time power monitoring, 18 % average reduction, offline edge caching, automated weekly reports.`,
    track: 'Civic Tech & Sustainability',
    claims: ['Real-time power monitoring per room', '18 % energy reduction in pilot', 'Offline edge cache for outages', 'Automated weekly sustainability reports'],
  },
  {
    name: 'Rahul Mehta',      email: 'rahul.demo@nexusgate.test',   team: 'CampusAI',
    project: 'AI-powered timetable conflict resolver',
    description: `CampusAI eliminates timetable clashes at universities using a constraint-satisfaction algorithm backed by an LLM for natural-language conflict explanation. Administrators describe constraints in plain English; the system translates them into hard rules and generates a clash-free schedule.\n\nBuilt with Python (OR-Tools), FastAPI, and a React frontend. Processes a 500-course timetable in under 4 seconds.\n\nClaims: Natural-language constraint input, sub-4-second schedule generation, zero clash output, explainable conflict resolution.`,
    track: 'Autonomous AI Agents',
    claims: ['Natural-language constraint input', 'Sub-4-second schedule for 500 courses', 'Zero clash guaranteed output', 'LLM-generated conflict explanation'],
  },
  {
    name: 'Sneha Kulkarni',   email: 'sneha.demo@nexusgate.test',   team: 'MediLink',
    project: 'Rural health record platform with offline sync',
    description: `MediLink is a Progressive Web App allowing rural ASHA workers to record patient visits, prescriptions, and referrals even without internet. Records sync automatically when connectivity returns, deduplicating with a last-write-wins CRDT strategy.\n\nBuilt on PouchDB, CouchDB, and Express. QR-based patient identification removes dependency on readable ID documents.\n\nClaims: Offline-first PWA, CRDT-based sync, QR patient ID, automatic deduplication on reconnect.`,
    track: 'Civic Tech & Sustainability',
    claims: ['Fully offline PWA operation', 'CRDT automatic deduplication', 'QR patient identification', 'Zero data loss on reconnect'],
  },
  {
    name: 'Arjun Patel',      email: 'arjun.demo@nexusgate.test',   team: 'SkillBridge',
    project: 'Hyperlocal skill-swap marketplace',
    description: `SkillBridge lets neighbourhood residents exchange skills — coding lessons for gardening help, language tutoring for home repairs — using a time-based credit system instead of money.\n\nBuilt with Next.js, Supabase, and Mapbox. Skill requests surface on a map so users can find neighbours with matching skills within walking distance.\n\nClaims: Time-credit barter system, map-based skill discovery, real-time chat, reputation scoring.`,
    track: 'Open Innovation',
    claims: ['Time-credit barter (no money)', 'Map-based local skill discovery', 'Real-time negotiation chat', 'Community reputation scoring'],
  },
  {
    name: 'Divya Singh',      email: 'divya.demo@nexusgate.test',   team: 'SafeRoute',
    project: 'Women\'s safety route planner with live alerts',
    description: `SafeRoute analyses reported incidents, street lighting data, and foot-traffic patterns to recommend the safest walking route between two points in a city. Users can send a live location ping to trusted contacts.\n\nBuilt with React Native, OpenStreetMap, and a Python ML backend trained on anonymised incident reports.\n\nClaims: Incident-weighted routing, street-lighting overlay, live-location ping, anonymous crowdsourced data.`,
    track: 'Civic Tech & Sustainability',
    claims: ['Incident-weighted route scoring', 'Street-lighting data overlay', 'One-tap live location ping', 'Anonymous crowdsourced incident data'],
  },
  {
    name: 'Karan Joshi',      email: 'karan.demo@nexusgate.test',   team: 'FoodLoop',
    project: 'Zero-waste campus canteen food surplus system',
    description: `FoodLoop connects college canteens with NGOs and student food banks. Canteen staff log surplus food items 30 minutes before closing; the system matches and notifies nearby NGOs or student recipients.\n\nBuilt with Flutter, Firebase, and Cloud Functions. Integrates with UPI for optional donation micropayments.\n\nClaims: 30-min surplus alert system, NGO auto-matching, UPI micropayment integration, waste-kg dashboard.`,
    track: 'Civic Tech & Sustainability',
    claims: ['30-minute surplus food alert', 'NGO auto-match by proximity', 'UPI micropayment integration', 'Waste-kg reduction dashboard'],
  },
];

const PITCH_ROUND = {
  id: 'pitch', type: 'PITCH_DECK' as const,
  title: 'Pitch Deck', instructions: 'Submit a PDF pitch deck covering the problem, solution, tech stack, and expected impact.',
  mode: 'online' as const, requiredArtifacts: ['pitch'] as const, optionalArtifacts: ['claims'] as const,
  modules: ['pitch'] as const,
  criteria: [
    { key: 'criterion_1', title: 'Problem clarity and audience', weight: 30 },
    { key: 'criterion_2', title: 'Proposed solution and innovation', weight: 35 },
    { key: 'criterion_3', title: 'Technical feasibility', weight: 20 },
    { key: 'criterion_4', title: 'Pitch deck quality', weight: 15 },
  ],
  requiredJudges: 1, weight: 20,
  qualification: { method: 'top' as const, value: 4 },
  allowResubmission: true, status: 'open' as const,
  transitions: [], qualifiedUsers: [],
};

const DEMO_ROUND = {
  id: 'demo', type: 'LIVE_DEMO' as const,
  title: 'Live Demo', instructions: 'Submit a working prototype URL and a demo video. Show the core user journey.',
  mode: 'in-person' as const, requiredArtifacts: ['prototype'] as const,
  optionalArtifacts: ['demoVideo', 'claims'] as const, modules: [] as const,
  criteria: [
    { key: 'criterion_1', title: 'Working prototype functionality', weight: 40 },
    { key: 'criterion_2', title: 'Completeness of demonstrated workflow', weight: 35 },
    { key: 'criterion_3', title: 'Usability and polish', weight: 25 },
  ],
  requiredJudges: 1, weight: 30,
  qualification: { method: 'top' as const, value: 2 },
  allowResubmission: false, status: 'draft' as const,
  transitions: [], qualifiedUsers: [],
};

const FINALE_ROUND = {
  id: 'final', type: 'GRAND_FINALE' as const,
  title: 'Grand Finale', instructions: 'Full project review: repository, working prototype, and viva with judges.',
  mode: 'in-person' as const, requiredArtifacts: ['repository', 'commit', 'prototype'] as const,
  optionalArtifacts: ['demoVideo', 'claims', 'documentation'] as const, modules: ['repository'] as const,
  criteria: [
    { key: 'criterion_1', title: 'Technical implementation depth', weight: 30 },
    { key: 'criterion_2', title: 'Innovation and originality', weight: 25 },
    { key: 'criterion_3', title: 'Real-world impact', weight: 25 },
    { key: 'criterion_4', title: 'Presentation and viva', weight: 20 },
  ],
  requiredJudges: 1, weight: 50,
  qualification: { method: 'all' as const, value: 0 },
  allowResubmission: false, status: 'draft' as const,
  transitions: [], qualifiedUsers: [],
};

// ─── main ────────────────────────────────────────────────────────────────────

async function run() {
  await connectDB();
  await Promise.all([
    HackathonSubmission.init(), RoundSubmission.init(),
    EvaluationRun.init(), ProposedScore.init(),
    Consent.init(), ScoringConsent.init(),
  ]);

  const SLUG = 'nexusgate-demo-hackathon-2026';

  const existing = await Event.findOne({ slug: SLUG }).select('_id slug');
  if (existing) {
    console.log(`\n✅ Demo hackathon already exists.`);
    console.log(`   Organizer view: http://localhost:5173/organizer/events/${existing._id}/competition?round=pitch#round-management`);
    console.log(`   Public page:    http://localhost:5173/hackathons/${SLUG}\n`);
    await disconnectDB();
    return;
  }

  // ── 1. Organizer ──────────────────────────────────────────────────────────
  const orgEmail = 'organizer@eventsphere.io';
  let organizer = await User.findOne({ email: orgEmail });
  if (!organizer) {
    const hash = await bcrypt.hash('Password123!', 10);
    organizer = await User.create({ name: 'Marcus Vance', email: orgEmail, passwordHash: hash, role: 'organizer' });
  }

  // ── 2. Hackathon event ────────────────────────────────────────────────────
  const now = new Date();
  const event = await Event.create({
    title: 'NexusGate Demo Hackathon 2026',
    slug: SLUG,
    description: 'A fully pre-loaded demo hackathon showing the complete 3-round judging pipeline — Pitch Deck → Live Demo → Grand Finale. Six teams are registered and have already submitted pitch decks. Open round 1 to start judging, score teams, publish, then advance to round 2.',
    eventType: 'hackathon',
    organizerId: organizer._id,
    domain: 'Hackathons',
    tags: ['Demo', 'AI', 'Sustainability', 'Innovation'],
    coverImage: 'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=1200&q=80',
    eligibility: 'Open to all — demo data',
    participationMode: 'hybrid',
    hackathonDetails: {
      teamSizeMin: 1, teamSizeMax: 4,
      prizePool: '₹2,00,000 + Cloud Credits',
      tracks: ['Autonomous AI Agents', 'Civic Tech & Sustainability', 'Open Innovation'],
      submissionDeadline: new Date(now.getTime() + 10 * 86_400_000),
      judgingCriteria: ['Innovation (25%)', 'Technical Execution (25%)', 'Impact (25%)', 'Pitch (25%)'],
    },
    sponsors: [
      { name: 'CloudScale AI', tier: 'Title', logoUrl: '' },
      { name: 'DevPulse Labs', tier: 'Gold', logoUrl: '' },
    ],
    startDate: new Date(now.getTime() + 1 * 86_400_000),
    endDate:   new Date(now.getTime() + 3 * 86_400_000),
    registrationDeadline: new Date(now.getTime() + 1 * 86_400_000),
    timezone: 'Asia/Kolkata',
    venueName: 'Innovation Foundry, IIIT Campus',
    address: 'Okhla Phase III, New Delhi',
    location: { type: 'Point', coordinates: [77.2715, 28.5447] },
    capacity: 200,
    registeredCount: 0,
    verifiedAttendanceCount: 0,
    price: 0,
    certificateEnabled: true,
    galleryEnabled: true,
    status: 'published',
    isFeatured: true,
    competition: {
      version: randomUUID(),
      scoring: 'cumulative',
      rounds: [PITCH_ROUND, DEMO_ROUND, FINALE_ROUND],
    },
  });

  console.log(`\n🎯  Created: NexusGate Demo Hackathon 2026  (${event._id})`);

  // ── 3. Create participants + register + submit pitches ───────────────────
  const hash = await bcrypt.hash('Password123!', 10);
  const participantIds: Types.ObjectId[] = [];

  for (const team of TEAMS) {
    // Create or reuse user
    let user = await User.findOne({ email: team.email });
    if (!user) {
      user = await User.create({
        name: team.name, email: team.email, passwordHash: hash,
        role: 'participant', organization: team.team,
        eventCoinsBalance: 0, totalCoinsEarned: 0,
      });
    }
    participantIds.push(user._id as Types.ObjectId);

    // Registration
    const reg = await Registration.create({ eventId: event._id, userId: user._id, status: 'registered', registeredAt: new Date() });

    // QR ticket
    const code = generateTicketCode();
    const token = generateTicketToken(String(event._id), String(user._id), code);
    await Ticket.create({ ticketCode: code, ticketToken: token, eventId: event._id, userId: user._id, registrationId: reg._id, status: 'active' });

    // Consent (analysis + AI scoring)
    const { analysisRevision } = await grantConsent(user._id as Types.ObjectId);

    // Build a simple PDF pitch deck
    const pdfText = [
      `Team: ${team.team}`,
      `Project: ${team.project}`,
      `Track: ${team.track}`,
      ``,
      team.description,
      ``,
      `Key claims:`,
      ...team.claims.map((c) => `• ${c}`),
    ].join('\n');
    const pdfBuf = await makePdf(pdfText);
    const sha = digest(pdfBuf);
    const deckId = new Types.ObjectId();
    const filename = `demo-${team.team.toLowerCase()}-pitch.pdf`;
    await writeDeck(deckId, filename, pdfBuf);

    const artifact = await PitchArtifact.create({
      _id: deckId, userId: user._id, storageKey: filename,
      name: `${team.team} — Pitch Deck.pdf`, sha256: sha, size: pdfBuf.length,
    });

    // Round submission (pitch round)
    const version = {
      _id: new Types.ObjectId(),
      teamName: team.team,
      track: team.track,
      projectTitle: team.project,
      description: team.description,
      techStack: team.description.match(/Tech stack[:\s]+([^\n.]+)/i)?.[1]
        ?.split(/[,/]/).map((s) => s.trim()).filter(Boolean) ?? [],
      githubUrl: '',
      prototypeUrl: '',
      pptUrl: `/api/submissions/decks/${deckId}`,
      pptFileName: artifact.name,
      claims: team.claims,
      deckId: deckId,
      deckSha256: sha,
      declaration: true,
      requestId: randomUUID(),
      digest: digest(JSON.stringify({ track: team.track, project: team.project })),
      consentRevision: analysisRevision,
      modules: ['pitch'] as const,
      submittedAt: new Date(),
    };

    const sub = new RoundSubmission({
      eventId: event._id,
      userId: user._id,
      competitionRoundId: 'pitch',
      teamName: team.team,
      track: team.track,
      projectTitle: team.project,
      description: team.description,
      techStack: version.techStack,
      githubUrl: '',
      prototypeUrl: '',
      pptUrl: version.pptUrl,
      pptFileName: artifact.name,
      versionId: version._id,
      claims: team.claims,
      deckId: deckId,
      deckSha256: sha,
      analysisPending: true,
      verdict: 'PENDING',
      score: 0,
    });
    sub.versions.push(version as any);
    await sub.save();

    console.log(`   ✓  ${team.team.padEnd(14)} (${team.name}) registered + pitch submitted`);
  }

  await Event.findByIdAndUpdate(event._id, { registeredCount: TEAMS.length });

  // ── 4. Print guide ────────────────────────────────────────────────────────
  console.log(`
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  NexusGate Demo Hackathon — ready
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  Organiser judging workspace:
  → http://localhost:5173/organizer/events/${event._id}/competition?round=pitch#round-management

  Public hackathon page:
  → http://localhost:5173/hackathons/${SLUG}

  Team login accounts  (password: Password123!)
${TEAMS.map((t) => `    ${t.email.padEnd(38)} ${t.team}`).join('\n')}

  How to run the full judging pipeline
  ─────────────────────────────────────
  Round 1 — Pitch Deck  (already OPEN, 6 submissions)
    1. Open the judging workspace link above.
    2. Click "Start AI judging" (requires the local Ollama model) — or score manually
       via "Review manually" → score each criterion → "Record official decision".
    3. When all 6 are scored, click "Review shortlist" → top 4 auto-selected.
    4. Click "Approve and publish results".

  Round 2 — Live Demo  (DRAFT → opens after Round 1 published)
    1. Click "Open round" in the sidebar.
    2. Qualified teams (top 4) submit via their participant dashboard.
       Log in as e.g. priya.demo@nexusgate.test to submit.
    3. Score and publish same as Round 1.  Top 2 advance.

  Round 3 — Grand Finale  (DRAFT → opens after Round 2 published)
    1. Open round, qualified teams submit repository + prototype.
    2. Score, approve, publish final results.

  Evidence analysis runs automatically in the background after each
  pitch submission.  Check "Findings" tab in the judge workspace once
  analysis completes (~10 s per submission).
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
`);

  await disconnectDB();
}

run().catch((err) => { console.error(err); process.exitCode = 1; });
