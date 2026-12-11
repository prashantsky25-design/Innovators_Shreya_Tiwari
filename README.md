# NexusGate — Events, Hackathons & Verified Access

<div align="center">
  <img src="frontend/public/logo.png" alt="NexusGate Logo" width="460" />
  <p><strong>A Student-First Platform for Hyperlocal Events, Hackathons, Gate QR Passes, and AI-Assisted Sponsor Certificates</strong></p>

  [![Live Demo](https://img.shields.io/badge/🌐_Live_Demo-innovators--gamma.vercel.app-11468C?style=for-the-badge&logo=vercel&logoColor=white)](https://innovators-gamma.vercel.app/)

  <br />

  [![Vite](https://img.shields.io/badge/Frontend-React_19_+_Vite-0798F2?logo=vite&logoColor=white)](https://vitejs.dev/)
  [![Tailwind CSS](https://img.shields.io/badge/Styles-Tailwind_CSS_v3-0F528C?logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
  [![Node.js](https://img.shields.io/badge/Backend-Node.js_+_Express-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
  [![TypeScript](https://img.shields.io/badge/Language-TypeScript_5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
  [![MongoDB](https://img.shields.io/badge/Database-MongoDB_+_Mongoose-47A248?logo=mongodb&logoColor=white)](https://www.mongodb.com/)
  [![Firebase](https://img.shields.io/badge/Auth-Firebase_+_Google_OAuth-F2BC79?logo=firebase&logoColor=black)](https://firebase.google.com/)
  [![Render](https://img.shields.io/badge/Deployment-Render_+_Vercel-46E3B7?logo=render&logoColor=white)](https://render.com/)

  <br />
  <p>🔗 <strong>Live Production URL:</strong> <a href="https://innovators-gamma.vercel.app/">https://innovators-gamma.vercel.app/</a></p>
</div>

---

## 👋 What Is NexusGate? (Plain-English Overview)

**NexusGate** is a full-stack web platform built for **students, campus communities, and event organizers** to run **Events** (meetups, workshops, summits) and **Hackathons** end-to-end in one place.

If you are new to this project, here is the core idea in 4 simple steps:

1. **Organizers create Events or Hackathons** (with venue map pins, prize pools, tracks, sponsors, and custom cover images).
2. **Students discover & register** on `/events` or `/hackathons` and are immediately taken to their **Digital Gate QR Pass**.
3. **At the venue gate**, Organizers open the **Gate QR Scanner** to scan the student's QR pass—recording verified attendance, preventing duplicate scans, awarding **+10 EventCoins**, and issuing a **custom sponsor-branded PDF Certificate**.
4. **For Hackathons**, registered participants submit their **GitHub repo, live prototype URL, and PPT/PDF pitch deck**—an **AI Judge Agent** reads their `README.md` & PPT to write a **70–80 word executive summary** for the organizer, and official results are published only after the organizer reviews all submissions.

---

## 🎯 Role-Based Experience

The navbar and screens automatically adapt depending on who is signed in:

| Role | What They See & Can Do | Personalized URL Pattern |
|---|---|---|
| **Student / Participant** | Browse **Events** & **Hackathons**, register to get a **Gate QR Pass**, submit hackathon projects (after registering), view **Certificates**, and earn **EventCoins** & badges. | `/participants/<name>` (e.g. `/participants/jagriti`) |
| **Organizer** | **Dashboard**, **Add Event / Hackathon**, **Gate QR Scanner**, **AI & HITL Decision Center**, **Custom Certificate Studio**, and **Hackathon Judge Standings**. | `/organizer/<name>` (e.g. `/organizer/marcus`) |
| **Admin (Developer Only)** | Platform metrics, user role management, event moderation, and audit logs. Hidden from public/student UI and accessible directly by URL. | `/admin/<name>` (e.g. `/admin/prashant`) |

---

## 🌟 Key Features

### 1. Divided Into Events & Hackathons
- **Separate Discovery Tabs & Routes**: Browse community meetups and workshops on `/events`, or 24–48 hour build sprints on `/hackathons`.
- **Hackathon-Specific Details**: Team size (`min–max`), prize pool, problem tracks, judging criteria, and official sponsors.
- **Curated Catalog Importer**: Pre-loaded with curated hackathons & meetups (plus a one-click **"Sync Hackathons & Meetups"** importer in the Organizer Dashboard).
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

### 5. Hackathon Submissions & AI Summary + Publish Gate
- **Registration Required First**: Only registered hackathon participants can unlock the project submission form.
- **Participant Access**: Participants can submit and update their **Project Title, Team Name, Track, Tech Stack, GitHub URL, Live Prototype URL, and PPT/PDF pitch deck**—without seeing raw judging scores beforehand.
- **70–80 Word AI Summary for Organizers**: The Judge Agent fetches the GitHub `README.md`, inspects the prototype/PPT/deadline/track rules, and writes a **70–80 word executive summary** for the organizer.
- **Publish After All Reviews**: Organizers review each entry on `/organizer/events/:eventId/submissions` and click **Publish Official Results**—which unlocks only after every submission has been reviewed.

### 6. EventCoins, Leaderboards, Galleries & Auth
- **Gamification**: +10 EventCoins per verified gate check-in, milestone badges, and opt-in leaderboard.
- **Web Photo Galleries**: Organizers upload event albums; attendees view them in a full-screen lightbox without heavy email attachments.
- **Authentication**: Email/password, self-service password reset, and **"Continue with Google"** via Firebase Auth.

---

## 🏛️ System Architecture

```mermaid
flowchart TD
    subgraph Client["Frontend (React 19 + TypeScript + Vite)"]
        UI["Student, Organizer & Admin Views"]
        Map["Leaflet + OpenStreetMap"]
        Scanner["html5-qrcode Gate Scanner"]
        FB["Firebase Google Sign-In"]
    end

    subgraph Server["Backend (Node.js + Express + TypeScript)"]
        API["Express REST API"]
        Auth["JWT + Role Middleware"]
        CertAgent["Independent Certificate Agent + PDFKit"]
        JudgeAgent["Hackathon Judge & README/PPT Summarizer"]
        HITL["Human-in-the-Loop Decision Queue"]
    end

    subgraph Data["Storage & External Services"]
        DB[("MongoDB Atlas / In-Memory MongoDB")]
        Uploads["Local Uploads (Certificates & PPT Decks)"]
        Gemini["Optional Gemini API (Deterministic Fallback Built-In)"]
    end

    UI -->|REST JSON| API
    FB -->|Google ID Token| API
    API --> Auth
    Auth --> CertAgent
    Auth --> JudgeAgent
    Auth --> HITL
    CertAgent --> Gemini
    JudgeAgent --> Gemini
    CertAgent --> Uploads
    JudgeAgent --> Uploads
    API --> DB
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
| **HackathonSubmission** | Team GitHub/prototype/PPT submissions, rule checks, 70–80 word AI summary, & organizer review |
| **AgentDecision** | Persistent Human-in-the-Loop queue (`pending_approval`, `approved`, `rejected`) |
| **PhotoAlbum / CoinTransaction / Notification / AuditLog** | Event galleries, coin ledger, notifications, and security audit trail |

---

## 🚀 Running Locally (PC & Mobile on Same Wi-Fi)

### 1. Prerequisites
- **Node.js** v18+
- **npm** and **Git**

### 2. Install Dependencies
```bash
git clone https://github.com/prashantsky25-design/Innovators_Shreya_Tiwari.git
cd Innovators_Shreya_Tiwari

# Install backend & frontend packages
cd backend && npm install
cd ../frontend && npm install
```

### 3. Environment Variables (Optional for Local Dev)
Create `backend/.env` if you want persistent MongoDB Atlas or Gemini AI (leave `MONGODB_URI` blank to auto-start an embedded in-memory MongoDB with pre-seeded demo data):
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=
JWT_SECRET=elevate_super_secure_jwt_dev_secret_2026
FRONTEND_URL=http://localhost:5173
GEMINI_API_KEY=
```

### 4. Start Both Servers
```bash
# Terminal 1: Backend API (http://localhost:5000)
cd backend
npm run dev

# Terminal 2: Frontend App (http://localhost:5173 & LAN IP)
cd frontend
npm run dev
```

- **PC Browser**: `http://localhost:5173/`
- **Mobile Phone (same Wi-Fi)**: Open the `Network: http://<YOUR_PC_IP>:5173/` URL printed by Vite (Vite automatically proxies `/api` and `/uploads` to your local backend on port `5000`).

---

## 🔑 Demo Accounts (Local / Seeded DB)

| Role | Email | Password |
|---|---|---|
| **Student / Participant** | `participant@eventsphere.io` | `Password123!` |
| **Organizer** | `organizer@eventsphere.io` | `Password123!` |

*(You can also sign in with Google via Firebase, or create a new account on `/signup`.)*

---

## ☁️ Production Deployment

- **Frontend (Vercel)**: [https://innovators-gamma.vercel.app/](https://innovators-gamma.vercel.app/)
  - Root directory: `frontend`
  - Env var: `VITE_API_URL=https://your-backend.onrender.com`
- **Backend (Render)**:
  - Root directory: `backend`
  - Build command: `npm install && npm run build`
  - Start command: `npm start`
  - Env vars: `NODE_ENV=production`, `PORT=10000`, `MONGODB_URI`, `JWT_SECRET`, `FRONTEND_URL=https://innovators-gamma.vercel.app`, and optional `GEMINI_API_KEY`.
  - See [`RENDER_DEPLOYMENT.md`](./RENDER_DEPLOYMENT.md) for full details.

---

## 📄 License

Licensed under the **ISC License**. Built for students, campus builders, and community organizers.
