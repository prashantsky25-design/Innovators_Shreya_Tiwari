# NexusGate 2.0 project handoff

Working-tree snapshot for 12 December 2026. NexusGate is a campus event and hackathon platform. It supports opportunity discovery, registration, QR attendance, certificates, and multi-round project evaluation with optional AI scoring and organizer approval.

- The repository directory is `Innovators_Shreya_Tiwari`. Some package names, notifications, seed accounts, and compatibility routes still use Elevate or EventSphere.
- The recorded baseline is `21cbf00b9d7f5e877ddd1a32a22d86f1597fbbef`. The current workspace contains significant modified and new source. A clone at that baseline or the existing hosted app may contain older behavior.
- The original supplied specifications are in [PROJECT_RULES.md](../PROJECT_RULES.md) and [frontend-design-rules.md](frontend-design-rules.md). The [implementation guide](competition-rules-implementation.md), [pilot guide](nexusgate-2-pilot.md), and [initial audit](nexusgate-2-audit.md) cover earlier versions. Use the current code and this handoff for the newer batch judging, gallery, and organizer interface.
- The supplied product rules identify underserved Indian students and education access as the competition use case. External submission requirements recorded there are historical project context.

## Prompt to give the next AI

> You are continuing NexusGate 2.0 in the provided React, Express, and MongoDB repository. Read this handoff and inspect the current workspace, local development rules, and the feature’s real entry points before editing. Preserve the campus events, QR attendance, legacy assessment data, and per-round competition data. Keep AI scores provisional until the organizer publishes. Keep private decks, provider credentials, permissions, and consent checks on the backend. Use synthetic fixtures and a disposable database for tests. Follow the current light and dark themes, concise interface copy, and responsive layouts. Distinguish implemented behavior, fixture-tested behavior, and live verification in your results.

## Who uses it

| Role | Responsibilities |
|---|---|
| Participant | Find events, register, use QR passes, view attendance and certificates, redeem rewards, submit projects, manage consent, read published feedback, and appeal. |
| Organizer | Publish events, manage registration and check-in, publish galleries, configure competition rounds and tracks, assign judges, run AI scoring, adjust shortlists, publish results, and resolve appeals. |
| Assigned judge | Open assigned projects, inspect submitted materials, score against the rubric independently, and read available evidence after scoring. A judge assignment grants access to an existing account. |
| Admin | Manage platform users, roles, moderation, metrics, and audit information. |

## Event and organizer features

1. **Event editor.** Community events and hackathons share a four-step form covering **Details**, **Schedule**, **Location**, and **Registration**. The form includes participation format, audience, accessibility, languages, venue pin, entry fee, capacity, cover image, and sponsorship. Hackathons also collect team size, prize pool, tracks, and judging criteria.
2. **Discovery.** Separate public Events and Hackathons catalogs with list, grid, calendar, and map views. Filters include eligibility, fees, location, format, languages, and accessibility. Opportunities can be saved locally. Discovery can show a cached catalog offline. Leaflet uses OpenStreetMap for maps.
3. **Registration and gate access.** Registration creates a signed HMAC-SHA256 ticket. Organizers can scan it with the camera or enter the code manually. Server verification checks the event and ticket, blocks duplicate scans, records attendance, and credits EventCoins. Participants can access ticket, attendance, certificate, reward, profile, and notification pages.
4. **Certificates and engagement.** Eligible attendees receive a generated PDF with a QR verification link. Organizers can design certificates and include sponsor branding. EventCoins, badges, and an opt-in leaderboard support engagement.
5. **Photo galleries.** An organizer can upload up to five JPG, PNG, or WebP images per batch at up to 10 MB per image, use direct image URLs, or save a Google Drive folder or file link. Mixed and Drive-only galleries can be published. Verified attendees receive the existing publication notification. The gallery lightbox shows uploaded and linked images, and Drive uses its own sharing permissions. Draft album contents are omitted from the visitor-facing response. Ordinary image files use static backend storage.
6. **Organizer AI Studio.** `CertificateDesignAgent` proposes certificate styling, `EventReadinessAgent` proposes event preparation actions, and `BatchIssuanceAgent` proposes issuing certificates to eligible attendees. `AgentDecision` stores proposals awaiting an organizer decision. These three agents are separate from batch hackathon judging.
7. **University demo.** An organizer can import a synthetic roster. Repeated imports reuse records scoped to that organizer.

## Hackathon judging

### Configuration, tracks, and submissions

- Open **Organizer Dashboard → Hackathons → Rounds**. The Judging workspace shows the round, stage, submissions, score progress, and rankings. **Round setup** opens the visual Round Builder, with a keyboard-operable rounds list and configurable rules.
- Native competitions support up to 30 rounds. The three-round template is **Pitch deck → Live demonstration → Grand finale**. The four-round template adds **Technical review**. Each round can specify schedules, artifact requirements, rubric weights, evidence modules, required human reviews, and qualification policy.
- The templates suggest the **Top 5** for intermediate rounds and **Top 3** for the finale. Other saved configurations keep their policies. The organizer can use all approved submissions, a top count, a top percentage, or a minimum score.
- The organizer sets tracks when creating or editing the hackathon. The server enforces the same list on submissions in each round. **Open Innovation** is the catch-all when offered. A hackathon with an empty configured track list is unrestricted. Track changes lock once competition rounds start or legacy submissions exist.
- Registered participants submit materials such as a pitch deck, a public GitHub repository and full commit SHA, a prototype URL, a demo video URL, documentation links, or feature claims. Each round determines which artifacts are required. A later round requires qualification from the previous published round and an organizer opening the new round.
- The participant form saves fields and attached decks to IndexedDB. The production service worker supports offline reloads. Submission requires a connection and server receipt. Each submitted version is immutable, with request IDs and base-version checks for safe retries and updates. Closing submissions freezes the versions used for judging.
- A team name is stored with the project. Registration, version ownership, and qualification use the participant account. Full team membership and invitation management are broader roadmap items.

### Evidence analysis and AI scoring

**Evidence analysis and AI scoring have separate consent controls.** Evidence can be ready before any score exists.

| Capability | Current behavior |
|---|---|
| Evidence analysis | Extracts available text from PDF and PPTX decks and gathers bounded references from a submitted public GitHub commit. Binary PPT decks normally require manual reading. Optional model guidance uses evidence metadata to suggest review actions. |
| Batch AI scoring | Uses the locked version, the round rubric, track, consented project description, extracted pitch text, and available evidence. The local Ollama model (`OLLAMA_MODEL`, defaults to `qwen2.5:1.5b`) proposes a score from 0 to 100 and a reason for every configured criterion, plus feedback and a track-fit recommendation. The server validates the output and calculates the weighted total. |
| Manual scoring | Judges score a submission independently before seeing available evidence findings. Blank rubric fields count as zero on explicit save. Assessment notes and approval feedback are optional. A rejection needs a reason, and significant score disagreements require a resolution. |
| Track assessment | Manual approval requires confirmation for a named track. AI may recommend fit or mismatch. Uncertain classifications, missing consent, unreadable required pitches, failed scoring, assigned judges, and rounds requiring multiple human reviews use manual review. |

The organizer clicks **Close submissions and start AI judging** on an open round, or **Start AI judging** on a closed round. The backend queues eligible projects and stores proposals linked to the frozen version. The Submissions table distinguishes **Manual review**, **AI · proposed**, **AI · approved**, and unscored entries. The UI shows progress and a breakdown of the model’s reasons.

Once all submissions have usable scores or completed manual reviews, the organizer uses **Rankings** to review the recommended selection. Changes to the shortlist require a reason. **Approve AI scores and publish** approves the overall batch once per round. An approval fingerprint binds the action to the proposals shown to the organizer. Changed scores or withdrawn consent can invalidate the earlier approval. Participants see the official results, criterion scores, qualification, and feedback after publication, and can request review through an appeal.

The round total is the rounded sum of each criterion score multiplied by its weight. Weights must sum to 100%. Rankings are global within each round, and the track filter changes the visible list. Ties sort by the current round score and then submission identifier. Final ranking can use the finale score or weighted cumulative results. Demo or prototype URLs show that links were submitted. The score uses available text and evidence, and live performance can be assessed manually.

**Compatibility matters.** The older single-assessment and fixed three/four-review-stage features store submissions in `HackathonSubmission`. Native competition rounds use `RoundSubmission`, keyed separately by event, participant, and round. The older [hackathon Judge Agent service](../backend/src/services/hackathonJudgeAgentService.ts) is distinct from the current [batch scoring worker](../backend/src/services/aiJudging.ts).

### Practice hackathon on the original development machine

The sample **Judging Practice Lab — Campus Sustainability** was added to that local database. It contains seven synthetic teams and seven PDF pitch decks. The pitch, demo, and finale policies are Top 5, Top 5, and Top 3. Last observed state was two manual pitch scores, five unscored entries with AI scoring consent prepared, before the switch to Ollama.

- Organizer path on the original machine is `/organizer/events/6b1cdb99648b1157da67a960/competition?round=pitch#round-management`.
- Participant path is `/hackathons/judging-practice-lab-campus-sustainability-mxjz5pnb`.
- Pitch criteria are problem fit, innovation, feasibility, and presentation with 25% each. Demo weights are functionality 40%, user experience 30%, and demo clarity 30%. Finale weights are implementation 40%, impact 30%, and presentation 30%.
- A fresh database gets the baseline demo accounts and catalog. To recreate this fixture, publish a synthetic hackathon, load the three-round template, register test participants, and upload distinct text PDFs. Use at least six eligible pitches for the first cutoff and four eligible finalists for the final cutoff. Keep testing accounts and project content synthetic.

## Stack and data

| Layer | Implementation |
|---|---|
| Frontend | React 19, Vite 6, TypeScript 5, React Router 7, Tailwind 3, Lucide, React Flow, Leaflet, and html5-qrcode. |
| Backend | Node.js 22.13 or later, Express 4, TypeScript, Mongoose, bcrypt, JWT, Multer, PDFKit, PDF.js, and Nodemailer. |
| Data | MongoDB for application records, consent, and persistent evaluation jobs. GridFS for private pitch decks. Backend file storage for ordinary uploads and generated certificates. IndexedDB for browser drafts. |
| Auth | Email/password, password reset, and Firebase Google sign-in. The backend verifies the Firebase ID token and issues an application JWT. Authorization is checked per role, event, submission, or judge assignment. |
| Jobs | Separate persistent MongoDB workers process evidence and AI score proposals. Operational email tasks use BullMQ and Redis when configured, with an in-memory fallback. |
| Deployment | The documented split setup uses Vercel for the frontend and Render for the backend with persistent MongoDB. Express can serve a built frontend from the same service. [Deployment notes](../RENDER_DEPLOYMENT.md) |

## Source map

| Concern | Entry points |
|---|---|
| App startup and routes | [server.ts](../backend/src/server.ts), [App.tsx](../frontend/src/App.tsx), [api.ts](../frontend/src/services/api.ts) |
| Runtime config | [env.ts](../backend/src/config/env.ts), [db.ts](../backend/src/config/db.ts), [queue.ts](../backend/src/config/queue.ts), [vite.config.ts](../frontend/vite.config.ts) |
| Event creation and photos | [eventController.ts](../backend/src/controllers/eventController.ts), [CreateEditEventPage.tsx](../frontend/src/pages/organizer/CreateEditEventPage.tsx), [galleryController.ts](../backend/src/controllers/galleryController.ts), [GalleryManagerPage.tsx](../frontend/src/pages/organizer/GalleryManagerPage.tsx) |
| Tickets and certificates | [ticketService.ts](../backend/src/services/ticketService.ts), [attendanceController.ts](../backend/src/controllers/attendanceController.ts), [certificatePdfService.ts](../backend/src/services/certificatePdfService.ts) |
| Competition backend | [competitionController.ts](../backend/src/controllers/competitionController.ts), [submissionController.ts](../backend/src/controllers/submissionController.ts), [competitionPlan.ts](../backend/src/services/competitionPlan.ts), [competitionStandings.ts](../backend/src/services/competitionStandings.ts), [evaluationPolicy.ts](../backend/src/services/evaluationPolicy.ts), [hackathonTracks.ts](../backend/src/services/hackathonTracks.ts) |
| Judge and organizer UI | [CompetitionOrganizer.tsx](../frontend/src/pages/evaluation/CompetitionOrganizer.tsx), [CompetitionFlow.tsx](../frontend/src/pages/evaluation/CompetitionFlow.tsx), [JudgeWorkspace.tsx](../frontend/src/pages/evaluation/JudgeWorkspace.tsx), [AssessmentPage.tsx](../frontend/src/pages/evaluation/AssessmentPage.tsx) |
| Participant submissions | [HackathonSubmissionPanel.tsx](../frontend/src/components/HackathonSubmissionPanel.tsx), [CompetitionTrack.tsx](../frontend/src/components/CompetitionTrack.tsx), [projectDrafts.ts](../frontend/src/services/projectDrafts.ts), [service worker](../frontend/public/project-drafts-worker.js) |
| Evidence and scoring | [evidenceEvaluation.ts](../backend/src/services/evidenceEvaluation.ts), [aiJudging.ts](../backend/src/services/aiJudging.ts), [projectArtifacts.ts](../backend/src/services/projectArtifacts.ts), [pitchTextWorker.ts](../backend/src/services/pitchTextWorker.ts), [EvaluationArtifacts.ts](../backend/src/models/EvaluationArtifacts.ts) |
| Consent and university | [Consent.ts](../backend/src/models/Consent.ts), [consentRoutes.ts](../backend/src/routes/consentRoutes.ts), [AnalysisConsent.tsx](../frontend/src/components/AnalysisConsent.tsx), [universityRoutes.ts](../backend/src/routes/universityRoutes.ts) |
| Theme and layout | [index.css](../frontend/src/index.css), [Navbar.tsx](../frontend/src/components/Navbar.tsx), [LandingPage.tsx](../frontend/src/pages/public/LandingPage.tsx), [competition-organizer.css](../frontend/src/pages/evaluation/competition-organizer.css), [event-editor.css](../frontend/src/pages/organizer/event-editor.css) |

Main collections are `User`, `Event`, `Registration`, `Ticket`, `Attendance`, `Certificate`, `CertificateTemplate`, `CoinTransaction`, `Notification`, `PhotoAlbum`, `HackathonSubmission`, `RoundSubmission`, `PitchArtifact`, `EvaluationRun`, `ProposedScore`, `Consent`, `ScoringConsent`, `AgentDecision`, `AuditLog`, and the organizer-scoped `UniversityImport`.

## Route map

| Surface | Routes |
|---|---|
| Public | `/`, `/events`, `/hackathons`, `/events/:identifier`, `/hackathons/:identifier`, `/events/:slug/gallery`, `/leaderboard`, `/certificates/verify/:certificateId`, `/login`, `/signup`, `/reset-password` |
| Participant | `/participants/:username` with `tickets`, `history`, `certificates`, `rewards`, `notifications`, and `profile` subroutes. Additional pages include `/privacy` and `/assessments/:id`. |
| Judge | `/judging`, `/judging/:id` |
| Organizer | `/organizer/dashboard`, `/organizer/events/new`, `/organizer/events/:id/edit`, `/organizer/events/:eventId/registrations`, `/organizer/events/:eventId/competition`, `/organizer/events/:eventId/submissions`, `/organizer/events/:eventId/gallery`, `/organizer/scanner`, `/organizer/certificates`, `/organizer/ai-studio`, `/organizer/integrations/university` |
| Admin | `/admin/dashboard` and `/admin/:username` |

### API entry points

The backend mounts routes under `/api`.

- `GET /health` checks reachability. `GET /events` provides the public catalog.
- `GET /events/:eventId/competition` gives participant-facing rounds. `GET /events/:eventId/competition/manage?roundId=...` gives organizer-only status, submissions, proposals, and rankings.
- `PUT /events/:eventId/competition` saves the configuration before it locks. `POST /events/:eventId/competition/rounds/:roundId/:action` accepts `open`, `close`, `judge`, or `publish`. Publication takes shortlist overrides and an AI approval token when applicable.
- `POST /submissions/upload-ppt` uploads a pitch. `GET /submissions/decks/:id` serves private decks with access checks. `POST /submissions` records a version. `GET /submissions/my/:eventId?roundId=...` returns the participant’s submission.
- Submission-scoped endpoints include `/submissions/:id/review`, followed by separate actions for independent scoring, organizer decision, judge assignment, evidence correction, official report, and appeal. [Submission routes](../backend/src/routes/submissionRoutes.ts)
- Evidence consent uses `GET /consents/me` and `PUT /consents/project-analysis`. Ollama scoring consent uses `GET` and `PUT /consents/ai-scoring`. Read the current policy from the API.
- `POST /attendance/scan` verifies access, and `GET /certificates/verify/:certificateId` verifies certificates. `/gallery/event/:eventId` has organizer actions for photos, Drive links, and publication.

## Run locally

Use Node.js 22.13 or later. Install from the repository root.

```bash
npm ci --prefix backend
npm ci --prefix frontend
```

Start these in separate terminals.

```bash
npm run dev:backend
```

```bash
VITE_API_URL= npm run dev:frontend
```

Open `http://localhost:5173`. Vite proxies `/api` and `/uploads` to the backend on port `5000`. An empty `VITE_API_URL` uses that proxy. The original development machine uses an ignored `frontend/.env.development.local` override for the same purpose. A blank `MONGODB_URI` in development starts a local MongoDB instance with a persistent local data directory when available. Use the documented seed accounts for local testing. Production skips demo seeding unless explicitly enabled.

| Environment setting | Purpose |
|---|---|
| `NODE_ENV`, `PORT`, `FRONTEND_URL` | Runtime mode, backend listener, and frontend origin for app links. |
| `MONGODB_URI` | External MongoDB connection. Development can use the local fallback. |
| `JWT_SECRET`, `JWT_EXPIRES_IN` | App authentication. Production requires a JWT secret at least 32 characters long. |
| `VITE_API_URL` | Browser API origin without the trailing `/api`. Set to the public backend origin for a split deployment. |
| `VITE_FIREBASE_*`, `FIREBASE_PROJECT_ID` | Firebase web app settings and the expected backend project. |
| `OLLAMA_BASE_URL`, `OLLAMA_MODEL` | Local Ollama settings for batch scores, evidence suggestions, and certificate design. Start Ollama on the backend host and pull the model once before scoring. |
| `REDIS_URL`, `SMTP_*` | Optional operational job queue and real email delivery. |
| `SEED_DEMO_DATA` | Explicit opt-in for seeding an isolated production demo. |

Use the [backend example](../backend/.env.example) and [frontend example](../frontend/.env.example) when preparing a new environment. Check `http://localhost:5000/api/health` and `http://localhost:5173/api/events` if events fail to load. A configured Render endpoint timed out during a previous local check. If evidence is ready and scores are absent, check whether Ollama is running and has the model installed, the queue, participant consent, and any manual reviews already recorded. To check offline reloads, run `npm run build` and `npm start`, then use the built app on port 5000.

## Verification and known limits

- Backend and frontend builds passed during development. Local integration runs verified registration, QR check-in, duplicate prevention, attendance, EventCoins, certificate verification, consent, immutable project versions, evidence access, legacy and native judging, qualification, publication, and appeals.
- Firefox tests covered event creation and editing, round navigation and search, manual judging defaults, shortlist publication, and mixed and Drive-only photo galleries. Batch AI scoring requires a running Ollama server with the specified local model installed. Fixture tests cover the provider guard (the judge action is refused when scoring is unavailable or a round requires multiple judges) and the separate `ai-scoring` consent endpoints that gate queue eligibility.
- Real email delivery, Redis-backed jobs, and a Google account login require appropriate services or interactive credentials. Firebase project and authorized-domain configuration were checked locally.
- The current source pipeline handles bounded evidence from a public GitHub commit. The broader specs describe GitLab and source archives, evidence graphs, full team progression, video analysis, isolated prototype execution, judge calibration, fuller localization, and live institutional integration. Treat those as roadmap work unless verified in the code.
- Production needs persistent storage planning for event photos and generated PDFs. MongoDB stores project decks in GridFS. The synthetic university roster demonstrates an import workflow.
- The existing demo MP4 and MP3 describe earlier product flows. The video predates the latest judging layout and batch AI workflow.

Run regression scripts only against a disposable local backend and database, since they create records.

```bash
npm run build
node backend/dist/utils/testWorkflow.js
node backend/dist/utils/testEvaluation.js
```

Use [testWorkflow.ts](../backend/src/utils/testWorkflow.ts) and [testEvaluation.ts](../backend/src/utils/testEvaluation.ts) to see fixture expectations and ports.

## How to share this

Send this file and the **current source tree** if the next AI will edit code. Include new source files from the working tree. Share the example environments. Exclude real environment files, provider keys, database copies, private decks, uploads, and dependency or build directories. The optional demo MP4 and MP3 are local artifacts under `demo-media/`.
