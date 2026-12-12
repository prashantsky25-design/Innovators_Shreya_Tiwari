# NexusGate 2.0 — Events, Hackathons & Verified Access

<div align="center">
  <img src="frontend/public/favicon.svg" alt="NexusGate mark" width="64" height="64" />
  <p><strong>A platform for campus events, verified attendance, and evidence-based hackathon evaluation</strong></p>

  [![Hosted Site](https://img.shields.io/badge/🌐_Live_Demo-innovators--gamma.vercel.app-11468C?style=for-the-badge&logo=vercel&logoColor=white)](https://innovators-gamma.vercel.app/)

  <br />

  [![Vite](https://img.shields.io/badge/Frontend-React_19_+_Vite-0798F2?logo=vite&logoColor=white)](https://vitejs.dev/)
  [![Tailwind CSS](https://img.shields.io/badge/Styles-Tailwind_CSS_v3-0F528C?logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
  [![Node.js](https://img.shields.io/badge/Backend-Node.js_+_Express-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
  [![TypeScript](https://img.shields.io/badge/Language-TypeScript_5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
  [![MongoDB](https://img.shields.io/badge/Database-MongoDB_+_Mongoose-47A248?logo=mongodb&logoColor=white)](https://www.mongodb.com/)
  [![Firebase](https://img.shields.io/badge/Auth-Firebase_+_Google_OAuth-F2BC79?logo=firebase&logoColor=black)](https://firebase.google.com/)
  [![Render](https://img.shields.io/badge/Deployment-Render_+_Vercel-46E3B7?logo=render&logoColor=white)](https://render.com/)

  <br />
  <p>🔗 <strong>Hosted site</strong> <a href="https://innovators-gamma.vercel.app/">https://innovators-gamma.vercel.app/</a></p>
</div>

---

## What NexusGate does

NexusGate brings campus events and hackathon evaluation into one platform for students, campus communities, organizers, and judges.

1. Organizers publish events and hackathons with registration details, venue maps, and optional sponsor branding.
2. Students discover opportunities, register, and receive a digital QR pass. Organizers scan the pass to verify attendance and issue certificates for eligible events.
3. Registered hackathon participants complete a guided project submission in English or Marathi. They can save fields and a pitch deck on their device, resume offline, and submit when they reconnect.
4. Judges score submissions independently before seeing available analysis findings. Organizers review the evidence, record a decision, and publish the assessment. Students can read their feedback and request a review.

The [competition implementation guide](docs/competition-rules-implementation.md) covers the native Round Builder, qualification, and the updated interface. The [NexusGate 2.0 pilot guide](docs/nexusgate-2-pilot.md) walks through the full evaluation workflow and documents its current scope.

---

## 🎯 Role-Based Experience

The navbar and screens automatically adapt depending on who is signed in:

| Role | What They See & Can Do | Key routes |
|---|---|---|
| **Student / Participant** | Discover opportunities, register, access QR passes and certificates, submit versioned projects, manage analysis consent, and read or appeal published assessments. | `/participants/:username`, `/privacy`, `/assessments/:id` |
| **Assigned judge** | Open assigned submissions, score against the event rubric, and inspect available findings after saving an independent assessment. | `/judging`, `/judging/:id` |
| **Organizer** | Run events and gate check-in, approve certificate proposals, configure hackathon rounds and rubrics, assign judges, publish results, and respond to appeals. | `/organizer/:username`, `/organizer/events/:eventId/competition` |
| **Admin** | View platform metrics, manage user roles, moderate events, and inspect audit logs. | `/admin/:username` |

---

## 🌟 Key Features

### 1. Divided Into Events & Hackathons
- **Separate Discovery Tabs & Routes**: Browse community meetups and workshops on `/events`, or 24–48 hour build sprints on `/hackathons`.
- **Hackathon-Specific Details**: Team size (`min–max`), prize pool, problem tracks, judging criteria, and official sponsors.
- **Curated Catalog Importer**: Pre-loaded with curated hackathons & meetups (plus a one-click **"Sync Hackathons & Meetups"** importer in the Organizer Dashboard).
- **Discovery filters** support eligibility keywords, entry fees, participation formats, event languages, accessibility information, and registration deadlines. Students can save opportunities and switch between list, grid, calendar, and map views.
- **Interactive Maps**: OpenStreetMap + Leaflet map views with "Near Me" radius filtering (5–50 km).

### 2. Gate QR Passes & Anti-Fraud Gate Scanner
- **Post-Registration Redirect**: Registering for an event or hackathon automatically redirects the participant to their Gate QR Pass page (`/participants/:username/tickets`).
- **Cryptographic QR Tickets**: Unique `ESP-XXXXXX-XXXXXX` passes signed with HMAC-SHA256.
- **Organizer Gate Scanner**: Live camera QR scanner (`html5-qrcode`) + manual ticket code entry, with atomic MongoDB checks that block duplicate scans (*"Already checked in at HH:MM"*).

### 3. Independent AI Certificate Agent (Sponsor Logos, Unified Font & Verification QR)
- **Autonomous Certificate Design Agent**: Analyzes the event/hackathon domain and sponsors to propose a matching color theme, border style, and **one unified font family** (`Helvetica`, `Times-Roman`, or `Courier`) across the entire certificate.
- **Sponsor Logo Co-Branding**: Organizers can upload PNG/JPG sponsor logos (or paste URLs) that render directly inside the certificate's sponsor strip.
- **End-of-Certificate QR Verification**: Every generated A4 PDF certificate includes a scannable QR code at the bottom right linked to `/certificates/verify/:certificateId`.
- **Certificates Strictly for Participants**: Only participants receive and view issued certificates; organizers design and approve templates.

### 4. Human-in-the-Loop (HITL) Decision Center
- Independent AI agents (`CertificateDesignAgent`, `EventReadinessAgent`, `BatchIssuanceAgent`) never apply changes silently—every proposal is queued in `/organizer/ai-studio` as `pending_approval` with the agent's reasoning trace and confidence score until the organizer explicitly clicks **Approve**, **Tweak & Approve**, or **Reject**.

### 5. Hackathon submissions and evaluation

- **Round Builder** supports up to 30 rounds with their own deadlines, artifact requirements, rubrics, judge counts, and qualification policies. Start with Pitch Deck, Live Demo, and Grand Finale, or add a Technical Review for a four-round format. Organizers approve each shortlist before qualified participants can enter the next round.
- **Guided submission** collects the artifacts required by the selected round. Drafts are saved in IndexedDB, including attached decks. Each official submission creates an immutable version, and retrying can reuse the same submission request.
- **Consent-controlled evidence** comes from a submitted public GitHub commit and text extracted from uploaded PDFs or PPTX decks. Students can withdraw analysis permission in the privacy workspace. Judges can complete reviews manually, and uploaded decks use access-controlled MongoDB GridFS.
- **Independent scoring** lets judges record their assessment before seeing automated findings. Organizers can configure final-round or weighted cumulative scoring, assign judges, and record corrections with reasons. Optional local Ollama guidance uses evidence metadata to suggest review actions.
- **Publication and appeals** require an organizer decision for every submission. Students receive the official score, criterion breakdown where available, and feedback. They can request a review, and the organizer can respond in the assessment workspace.

### 6. EventCoins, Leaderboards, Galleries & Auth
- **Gamification**: +10 EventCoins per verified gate check-in, milestone badges, and opt-in leaderboard.
- **Web Photo Galleries**: Organizers upload event albums; attendees view them in a full-screen lightbox without heavy email attachments.
- **Authentication**: Email/password, self-service password reset, and **"Continue with Google"** via Firebase Auth.

### 7. Demo university integration

Organizers can import a synthetic student roster at `/organizer/integrations/university`. Repeat imports reuse existing records for that organizer.

---

## System architecture

```mermaid
flowchart TD
    UI["React and Vite web app"] --> API["Express API and access checks"]
    UI --> Drafts[("IndexedDB project drafts")]
    API --> Events["Registration, QR attendance and certificates"]
    API --> Review["Project versions, judge review and publication"]
    Events --> Mongo[("MongoDB")]
    Review --> Mongo
    Review --> GridFS[("Private pitch deck storage in GridFS")]
    Mongo --> Worker["Persistent evaluation worker"]
    GridFS --> Worker
    Worker --> GitHub["Public GitHub commit"]
    Worker --> Ollama["Optional local Ollama review guidance"]
    Worker --> Mongo
```

---

## 🗄️ Key Database Models (MongoDB Mongoose)

| Model | Purpose |
|---|---|
| **User** | Profiles, roles (`participant`, `organizer`, `admin`), auth provider, EventCoins & badges |
| **Event** | Events & Hackathons (`eventType`), GeoJSON location, capacity, `sponsors`, `hackathonDetails`, `resultsPublished` |
| **Registration** | Participant registrations & custom form answers |
| **Ticket** | HMAC-signed Gate QR passes (`active`, `checked_in`, `cancelled`) |
| **Attendance** | Verified gate check-in timestamps (prevents duplicate scans) |
| **CertificateTemplate** | Custom theme, unified font, sponsor logos, & HITL approval state |
| **Certificate** | Issued participant PDF certificates with verification serial & QR |
| **HackathonSubmission** | Project version history, assigned judges, independent reviews, evidence corrections, official decisions, and appeals |
| **Consent** | Project analysis permission and revision history |
| **PitchArtifact / EvaluationRun** | Private deck metadata and persistent analysis jobs with source references |
| **UniversityImport** | Synthetic roster records scoped to the importing organizer |
| **AgentDecision** | Persistent Human-in-the-Loop queue (`pending_approval`, `approved`, `rejected`) |
| **PhotoAlbum / CoinTransaction / Notification / AuditLog** | Event galleries, coin ledger, notifications, and security audit trail |

---

## 🚀 Running Locally (PC & Mobile on Same Wi-Fi)

### 1. Prerequisites

- **Node.js** 22.13 or newer
- **npm** and **Git**

### 2. Install Dependencies
```bash
git clone https://github.com/prashantsky25-design/Innovators_Shreya_Tiwari.git
cd Innovators_Shreya_Tiwari

# Install backend & frontend packages
npm ci --prefix backend
npm ci --prefix frontend
```

### 3. Environment Variables (Optional for Local Dev)
Create `backend/.env` to set a database URI or override the local Ollama model. Ollama handles batch judging, optional evidence suggestions, and certificate design guidance. When `MONGODB_URI` is blank, development uses a local MongoDB instance. A fresh development database receives sample data.

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=
JWT_SECRET=elevate_super_secure_jwt_dev_secret_2026
FRONTEND_URL=http://localhost:5173
OLLAMA_BASE_URL=http://127.0.0.1:11434
OLLAMA_MODEL=qwen2.5:1.5b
```

### Local AI judging

Install [Ollama for Linux](https://docs.ollama.com/linux). Start the local server with the following command if you run it manually.

```bash
OLLAMA_NO_CLOUD=1 OLLAMA_HOST=127.0.0.1:11434 OLLAMA_NUM_PARALLEL=1 OLLAMA_MAX_LOADED_MODELS=1 ollama serve
```

In another terminal, download the default model once.

```bash
ollama pull qwen2.5:1.5b
```

The backend connects to Ollama on the same machine. Model inference works offline after the download. Fetching optional GitHub evidence still needs internet access. Participants grant local scoring permission in **Privacy**. Organizers choose **Start AI judging** in the competition round, review the resulting scores and shortlist, and approve publication. With AI unavailable, manual judging remains available.

### 4. Start Both Servers
```bash
# Terminal 1: Backend API (http://localhost:5000)
npm run dev:backend

# Terminal 2: Frontend App (http://localhost:5173 & LAN IP)
npm run dev:frontend
```

- **PC Browser**: `http://localhost:5173/`
- **Mobile Phone (same Wi-Fi)**: Open the `Network: http://<YOUR_PC_IP>:5173/` URL printed by Vite (Vite automatically proxies `/api` and `/uploads` to your local backend on port `5000`).

To verify offline reloads, run `npm run build` and `npm start` from the repository root, then open `http://localhost:5000`. The production build registers the service worker.

---

## 🔑 Demo Accounts (Local / Seeded DB)

| Role | Email | Password |
|---|---|---|
| **Student / Participant** | `participant@eventsphere.io` | `Password123!` |
| **Organizer** | `organizer@eventsphere.io` | `Password123!` |

*(You can also sign in with Google via Firebase, or create a new account on `/signup`.)*

---

## ☁️ Production Deployment

These settings describe how to deploy the code in this branch. The hosted URL identifies the existing deployment.

- **Frontend (Vercel)**: [https://innovators-gamma.vercel.app/](https://innovators-gamma.vercel.app/)
  - Root directory: `frontend`
  - Env var: `VITE_API_URL=https://your-backend.onrender.com`
- **Backend (Render)**:
  - Root directory: `backend`
  - Build command: `npm ci && npm run build`
  - Start command: `npm start`
  - Configure `NODE_ENV=production`, `PORT=10000`, `FRONTEND_URL`, a persistent `MONGODB_URI`, and a random `JWT_SECRET` of at least 32 characters.
  - Batch AI scoring requires Ollama running on the backend host with the configured local model installed. Production startup skips demo data by default.
  - See [`RENDER_DEPLOYMENT.md`](./RENDER_DEPLOYMENT.md) for full details.

---

## 📄 License

Licensed under the **ISC License**. Built for students, campus builders, and community organizers.
