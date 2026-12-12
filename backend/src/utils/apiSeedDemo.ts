/**
 * apiSeedDemo.ts  — seeds the demo hackathon via the live HTTP API
 * so it lands in the same DB the dev server is using.
 *
 * Usage:  npx tsx src/utils/apiSeedDemo.ts
 *         PORT=5000 npx tsx src/utils/apiSeedDemo.ts
 */

import { randomUUID } from 'node:crypto';
import PDFDocument from 'pdfkit';

const PORT = process.env.PORT ?? '5000';
const BASE = `http://127.0.0.1:${PORT}/api`;
const SLUG = 'nexusgate-demo-hackathon-2026';

const TEAMS = [
  {
    name: 'Priya Nair',     email: 'priya.demo@nexusgate.test',   team: 'GreenGrid',
    project: 'Smart energy dashboard for college hostels',
    description: `GreenGrid is an IoT-powered dashboard that monitors and reduces electricity consumption in college hostels. Sensors on every floor feed real-time data into a React interface. Students receive weekly personalised tips generated from their usage patterns. Early pilot reduced hostel consumption by 18% over two weeks.\n\nTech stack: React, Node.js, MQTT, InfluxDB, Raspberry Pi. The system is offline-capable through a local edge cache.\n\nClaims: Real-time power monitoring, 18% average reduction, offline edge caching, automated weekly reports.`,
    track: 'Civic Tech & Sustainability',
    claims: ['Real-time power monitoring per room', '18% energy reduction in pilot', 'Offline edge cache for outages', 'Automated weekly sustainability reports'],
  },
  {
    name: 'Rahul Mehta',    email: 'rahul.demo@nexusgate.test',   team: 'CampusAI',
    project: 'AI-powered timetable conflict resolver',
    description: `CampusAI eliminates timetable clashes at universities using a constraint-satisfaction algorithm backed by an LLM for natural-language conflict explanation. Administrators describe constraints in plain English; the system translates them into hard rules and generates a clash-free schedule.\n\nBuilt with Python (OR-Tools), FastAPI, and a React frontend. Processes a 500-course timetable in under 4 seconds.\n\nClaims: Natural-language constraint input, sub-4-second schedule generation, zero clash output, explainable conflict resolution.`,
    track: 'Autonomous AI Agents',
    claims: ['Natural-language constraint input', 'Sub-4-second schedule for 500 courses', 'Zero clash guaranteed output', 'LLM-generated conflict explanation'],
  },
  {
    name: 'Sneha Kulkarni', email: 'sneha.demo@nexusgate.test',   team: 'MediLink',
    project: 'Rural health record platform with offline sync',
    description: `MediLink is a Progressive Web App allowing rural ASHA workers to record patient visits, prescriptions, and referrals even without internet. Records sync automatically when connectivity returns, deduplicating with a last-write-wins CRDT strategy.\n\nBuilt on PouchDB, CouchDB, and Express. QR-based patient identification removes dependency on readable ID documents.\n\nClaims: Offline-first PWA, CRDT-based sync, QR patient ID, automatic deduplication on reconnect.`,
    track: 'Civic Tech & Sustainability',
    claims: ['Fully offline PWA operation', 'CRDT automatic deduplication', 'QR patient identification', 'Zero data loss on reconnect'],
  },
  {
    name: 'Arjun Patel',    email: 'arjun.demo@nexusgate.test',   team: 'SkillBridge',
    project: 'Hyperlocal skill-swap marketplace',
    description: `SkillBridge lets neighbourhood residents exchange skills using a time-based credit system instead of money.\n\nBuilt with Next.js, Supabase, and Mapbox. Skill requests surface on a map so users can find neighbours with matching skills within walking distance.\n\nTech stack: Next.js, Supabase, Mapbox.\n\nClaims: Time-credit barter system, map-based skill discovery, real-time chat, reputation scoring.`,
    track: 'Open Innovation',
    claims: ['Time-credit barter (no money)', 'Map-based local skill discovery', 'Real-time negotiation chat', 'Community reputation scoring'],
  },
  {
    name: 'Divya Singh',    email: 'divya.demo@nexusgate.test',   team: 'SafeRoute',
    project: "Women's safety route planner with live alerts",
    description: `SafeRoute analyses reported incidents, street lighting data, and foot-traffic patterns to recommend the safest walking route between two points in a city. Users can send a live location ping to trusted contacts.\n\nBuilt with React Native, OpenStreetMap, and a Python ML backend trained on anonymised incident reports.\n\nTech stack: React Native, OpenStreetMap, Python, scikit-learn.\n\nClaims: Incident-weighted routing, street-lighting overlay, live-location ping, anonymous crowdsourced data.`,
    track: 'Civic Tech & Sustainability',
    claims: ['Incident-weighted route scoring', 'Street-lighting data overlay', 'One-tap live location ping', 'Anonymous crowdsourced incident data'],
  },
  {
    name: 'Karan Joshi',    email: 'karan.demo@nexusgate.test',   team: 'FoodLoop',
    project: 'Zero-waste campus canteen food surplus system',
    description: `FoodLoop connects college canteens with NGOs and student food banks. Canteen staff log surplus food items 30 minutes before closing; the system matches and notifies nearby NGOs or student recipients.\n\nBuilt with Flutter, Firebase, and Cloud Functions. Integrates with UPI for optional donation micropayments.\n\nTech stack: Flutter, Firebase, Cloud Functions, UPI.\n\nClaims: 30-min surplus alert system, NGO auto-matching, UPI micropayment integration, waste-kg dashboard.`,
    track: 'Civic Tech & Sustainability',
    claims: ['30-minute surplus food alert', 'NGO auto-match by proximity', 'UPI micropayment integration', 'Waste-kg reduction dashboard'],
  },
];

async function req(method: string, path: string, token?: string, body?: unknown, expected = 200) {
  const headers: Record<string, string> = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (body && !(body instanceof FormData)) headers['Content-Type'] = 'application/json';
  const res = await fetch(BASE + path, {
    method, headers,
    body: body instanceof FormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = res.headers.get('content-type')?.includes('json') ? await res.json() : await res.text();
  if (res.status !== expected) throw new Error(`${method} ${path} → ${res.status}: ${JSON.stringify(data)}`);
  return data;
}

async function makePdf(text: string): Promise<Blob> {
  const doc = new PDFDocument({ margin: 60 });
  const chunks: Uint8Array[] = [];
  return new Promise((resolve, reject) => {
    doc.on('data', (c: Buffer) => chunks.push(new Uint8Array(c)));
    doc.on('end', () => resolve(new Blob(chunks as BlobPart[], { type: 'application/pdf' })));
    doc.on('error', reject);
    doc.fontSize(13).text(text, { paragraphGap: 7 });
    doc.end();
  });
}

async function main() {
  // ── health check ──────────────────────────────────────────────────────────
  await req('GET', '/health').catch(() => {
    throw new Error(`Dev server not running on port ${PORT}. Start it first with: npm run dev:backend`);
  });

  // ── idempotency: check slug ───────────────────────────────────────────────
  const { event: existing } = await req('GET', `/${SLUG}`).catch(() => ({ event: null }));
  if (existing?._id) {
    console.log(`\n✅  Demo hackathon already exists in this database.`);
    console.log(`   Judging workspace: http://localhost:5173/organizer/events/${existing._id}/competition?round=pitch#round-management`);
    console.log(`   Public page:       http://localhost:5173/hackathons/${SLUG}\n`);
    return;
  }

  // ── organizer login ───────────────────────────────────────────────────────
  const { token: orgToken } = await req('POST', '/auth/login', undefined,
    { email: 'organizer@eventsphere.io', password: 'Password123!' });

  // ── create hackathon event ────────────────────────────────────────────────
  const now = new Date();
  const { event } = await req('POST', '/events', orgToken, {
    title: 'NexusGate Demo Hackathon 2026',
    description: 'A fully pre-loaded demo hackathon showing the complete 3-round judging pipeline — Pitch Deck → Live Demo → Grand Finale. Six teams are registered and have already submitted pitch decks. Open round 1 to start judging.',
    eventType: 'hackathon',
    domain: 'Hackathons',
    tags: ['Demo', 'AI', 'Sustainability'],
    coverImage: 'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=1200&q=80',
    eligibility: 'Open to all — demo data',
    participationMode: 'hybrid',
    hackathonDetails: {
      teamSizeMin: 1, teamSizeMax: 4,
      prizePool: '₹2,00,000 + Cloud Credits',
      tracks: ['Autonomous AI Agents', 'Civic Tech & Sustainability', 'Open Innovation'],
      submissionDeadline: new Date(now.getTime() + 10 * 86_400_000).toISOString(),
      judgingCriteria: ['Innovation (25%)', 'Technical Execution (25%)', 'Impact (25%)', 'Pitch (25%)'],
    },
    sponsors: [{ name: 'CloudScale AI', tier: 'Title' }, { name: 'DevPulse Labs', tier: 'Gold' }],
    startDate: new Date(now.getTime() + 1 * 86_400_000).toISOString(),
    endDate:   new Date(now.getTime() + 3 * 86_400_000).toISOString(),
    registrationDeadline: new Date(now.getTime() + 1 * 86_400_000).toISOString(),
    venueName: 'Innovation Foundry, IIIT Campus',
    address: 'Okhla Phase III, New Delhi',
    latitude: 28.5447, longitude: 77.2715,
    capacity: 200,
    status: 'published',
  }, 201);

  const eventId: string = event._id;
  console.log(`\n🎯  Created event: ${eventId}`);

  // ── save 3-round competition plan ─────────────────────────────────────────
  await req('PUT', `/events/${eventId}/competition`, orgToken, {
    scoring: 'cumulative',
    rounds: [
      {
        id: 'pitch', type: 'PITCH_DECK', title: 'Pitch Deck',
        instructions: 'Submit a PDF pitch deck covering the problem, solution, tech stack, and expected impact.',
        mode: 'online', requiredArtifacts: ['pitch'], optionalArtifacts: ['claims'],
        modules: ['pitch'],
        criteria: [
          { title: 'Problem clarity and audience',   weight: 30 },
          { title: 'Proposed solution and innovation', weight: 35 },
          { title: 'Technical feasibility',           weight: 20 },
          { title: 'Pitch deck quality',              weight: 15 },
        ],
        requiredJudges: 1, weight: 20,
        qualification: { method: 'top', value: 4 },
        allowResubmission: true,
      },
      {
        id: 'demo', type: 'LIVE_DEMO', title: 'Live Demo',
        instructions: 'Submit a working prototype URL and a demo video. Show the core user journey.',
        mode: 'in-person', requiredArtifacts: ['prototype'], optionalArtifacts: ['demoVideo', 'claims'],
        modules: [],
        criteria: [
          { title: 'Working prototype functionality',          weight: 40 },
          { title: 'Completeness of demonstrated workflow',   weight: 35 },
          { title: 'Usability and polish',                    weight: 25 },
        ],
        requiredJudges: 1, weight: 30,
        qualification: { method: 'top', value: 2 },
        allowResubmission: false,
      },
      {
        id: 'final', type: 'GRAND_FINALE', title: 'Grand Finale',
        instructions: 'Full project review: repository, working prototype, and viva with judges.',
        mode: 'in-person', requiredArtifacts: ['repository', 'commit', 'prototype'],
        optionalArtifacts: ['demoVideo', 'claims', 'documentation'], modules: ['repository'],
        criteria: [
          { title: 'Technical implementation depth', weight: 30 },
          { title: 'Innovation and originality',     weight: 25 },
          { title: 'Real-world impact',              weight: 25 },
          { title: 'Presentation and viva',          weight: 20 },
        ],
        requiredJudges: 1, weight: 50,
        qualification: { method: 'all', value: 0 },
        allowResubmission: false,
      },
    ],
  });

  // ── open round 1 ─────────────────────────────────────────────────────────
  await req('POST', `/events/${eventId}/competition/rounds/pitch/open`, orgToken);
  console.log('   Round 1 (Pitch Deck) opened.');

  // ── create + register + submit for each team ──────────────────────────────
  for (const team of TEAMS) {
    // create or login participant
    let token: string;
    try {
      ({ token } = await req('POST', '/auth/login', undefined, { email: team.email, password: 'Password123!' }));
    } catch {
      const { token: t } = await req('POST', '/auth/register', undefined, {
        name: team.name, email: team.email, password: 'Password123!', role: 'participant',
      }, 201);
      token = t;
    }

    // register
    await req('POST', '/registrations', token, { eventId }, 201);

    // grant analysis consent
    const { policy } = await req('GET', '/consents/me', token);
    await req('PUT', '/consents/project-analysis', token, { granted: true, policy });

    // grant AI scoring consent
    const { policy: sPolicy } = await req('GET', '/consents/ai-scoring', token);
    await req('PUT', '/consents/ai-scoring', token, { granted: true, policy: sPolicy });

    // build PDF pitch
    const pdfText = [
      `Team: ${team.team}`,
      `Project: ${team.project}`,
      `Track: ${team.track}`,
      '',
      team.description,
      '',
      'Key claims:',
      ...team.claims.map((c) => `• ${c}`),
    ].join('\n');
    const pdfBlob = await makePdf(pdfText);
    const form = new FormData();
    form.append('ppt', pdfBlob, `${team.team}-pitch.pdf`);
    const { pptUrl } = await req('POST', '/submissions/upload-ppt', token, form, 201);

    // submit
    await req('POST', '/submissions', token, {
      eventId, roundId: 'pitch',
      projectTitle: team.project,
      description: team.description,
      teamName: team.team,
      track: team.track,
      claims: team.claims,
      pptUrl,
      declaration: true,
      requestId: randomUUID(),
    }, 201);

    console.log(`   ✓  ${team.team.padEnd(14)} (${team.name}) registered + pitch submitted`);
  }

  // ─────────────────────────────────────────────────────────────────────────
  console.log(`
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  NexusGate Demo Hackathon — ready
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  Judging workspace (organizer):
  → http://localhost:5173/organizer/events/${eventId}/competition?round=pitch#round-management

  Public page:
  → http://localhost:5173/hackathons/${SLUG}

  Team accounts  (password: Password123!)
${TEAMS.map((t) => `    ${t.email.padEnd(38)} ${t.team}`).join('\n')}

  How to run the full 3-round pipeline
  ─────────────────────────────────────
  Round 1 — Pitch Deck  (OPEN, 6 submissions ready)
    • Click "Start AI judging" if the local Ollama model is ready, OR
    • Click "Review manually" and score each team.
    • After all 6 are scored → "Review shortlist" → top 4 auto-selected.
    • "Approve and publish results".

  Round 2 — Live Demo  (opens after Round 1 published)
    • Qualified teams log in and submit a prototype URL.
    • Score, top 2 advance.

  Round 3 — Grand Finale  (opens after Round 2 published)
    • Final 2 teams submit repo + prototype + commit.
    • Score and publish final results.

  Evidence analysis runs automatically in the background.
  Check "Findings" in the judge workspace (~10 s per deck).
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
`);
}

main().catch((err: Error) => { console.error('\n❌', err.message); process.exitCode = 1; });
