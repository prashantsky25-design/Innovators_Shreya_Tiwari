# NexusGate 2.0 pilot

The pilot covers opportunity discovery, registered project submission, consent-controlled analysis, independent human review, publication, and appeals. It uses the existing event, registration, QR, certificate, and notification systems.

## Run locally

Use Node.js 22.13 or newer. Install the locked dependencies and build both applications.

```sh
npm ci --prefix backend
npm ci --prefix frontend
npm run build
npm start
```

Open `http://localhost:5000`. Without a configured local MongoDB URI, the backend starts its existing local MongoDB instance. Development startup seeds a sample catalog and the participant and organizer demo accounts documented in the repository. The production build is needed to test offline reloads because it installs the service worker.

For a production environment, configure a persistent `MONGODB_URI` and a random `JWT_SECRET` of at least 32 characters. Set `FIREBASE_PROJECT_ID` to the frontend Firebase project if it differs from the bundled configuration. Production startup skips sample seeding unless `SEED_DEMO_DATA=true` is set for a dedicated demo environment. Use a project-specific `GOOGLE_CLIENT_ID` for Google Identity Services.

## Run the pilot

1. Open a hackathon and register as a participant. Choose Marathi from the site navigation to use the localized discovery, sign-in, registration, and project submission flow.
2. Fill out the guided project form. If you attach a deck, the browser saves it locally with the draft. Submit after reconnecting to receive an official server acknowledgement.
3. To enable analysis, grant permission on the review step before submitting. Enter a full public GitHub commit SHA and attach a PDF or PPTX. Enter a short, specific feature claim per line. A link-only slide deck and legacy PPT files go to manual review.
4. Open the hackathon's submissions page as the organizer. Choose the judging format and configure the Final Project rubric before scoring begins. Optionally assign judges by their NexusGate account email. Each assigned judge can open their workspace from **Assigned assessments** in the site footer.
5. Save independent scores to reveal available evidence. Inspect the specific commit, source line, or pitch page. Organizers can add a correction with a reason. The original finding remains in the record.
6. Wait for assigned reviews. When scores differ by 20 points or more, record how the disagreement was resolved. Record the official decision and feedback, then publish results after every entry has been approved for publication.
7. Open the project as the participant and select **Read your assessment**. Submit one appeal if needed. The organizer can respond from the same project assessment workspace.
8. Open **University integration** while signed in as an organizer and import the synthetic roster. A repeated import leaves one record per external student ID and organizer.

## Judging formats

For configurable rounds with separate submissions and shortlists, use the [Round Builder](competition-rules-implementation.md). The formats below are available in the original event-level assessment workflow.

| Format | Rounds and weights |
| --- | --- |
| Single assessment | Project assessment 100% |
| Three rounds | Pitch Deck 20%, Demo 30%, Final Project 50% |
| Four rounds | Pitch Deck 15%, Demo 25%, Technical Review 20%, Final Project 40% |

Organizers select the format on the hackathon's submissions page. Existing hackathons use a single assessment until a round format is selected. Judges score each project in order against the current round's rubric. The format locks after the first score or organizer decision. Assigned judges and the approving organizer complete every round before final approval. Published reports show each round's score and weight.

## Data and deployment choices

- MongoDB stores immutable project snapshots, human reviews, corrections, and evaluation runs. A bounded MongoDB lease coordinates concurrent operations without requiring a replica set on local development installations. An idempotency key and base version protect submission retries and stale edits.
- New pitch decks are stored in private MongoDB GridFS. The backend checks the file type and SHA-256, and requires authentication and authorization to download. Existing local pitch-deck links remain readable through the legacy path.
- An evaluation worker recovers pending runs from persisted submissions and reclaims jobs after an interrupted lease. It reads GitHub through the fixed GitHub API origin and samples up to eight eligible files from the pinned commit. Source matches identify where a reviewer can inspect a claim. A bounded worker thread extracts text from up to 20 pages or slides. Manual review is available whenever extraction or repository analysis fails.
- Optional evidence guidance uses the installed Ollama model on the backend host. The provider receives only numbered evidence categories and statuses. Suggestions use a fixed set of reviewer actions and reference stored evidence. Human assessment supplies the official score.
- The privacy page lets students grant or withdraw project analysis. The worker checks the grant before processing artifacts and before saving results. Withdrawal also removes automated evidence from the reviewer-facing API. Existing runs are retained for audit.
- The browser caches public opportunity summaries and local drafts. Private API responses use `Cache-Control: private, no-store`. Explicit sign-out clears the account's local drafts.
- Existing submissions gain an archived legacy snapshot when the participant next submits a version. Existing published results remain available. Sample data is intended for local or dedicated demo environments.

## Verification

With a fresh local demo database and the backend running, run the original and evaluation workflow scripts. These scripts create records, so use a disposable database.

```sh
node backend/dist/utils/testWorkflow.js
node backend/dist/utils/testEvaluation.js
```

The evaluation test exercises consent, private deck access and parsing, idempotent retries, immutable versions, judge assignment, independent scoring, evidence corrections, publication, appeals, and the synthetic roster import.

## Work beyond the pilot

The blueprint also specifies a faculty delegation portal, Hindi and Odia participation translations, voice submissions, resumable binary uploads, originality analysis, automated prototype checks, and a separately deployed Python and BullMQ evaluation architecture. The pilot uses predefined judging rounds, manual prototype review, and a MongoDB-backed Node worker. Production integration, institutional onboarding, accessibility review with assistive technology, and load testing require their own environment and validation.
