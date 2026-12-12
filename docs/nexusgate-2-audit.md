# NexusGate 2.0 repository audit

Baseline commit `21cbf00b9d7f5e877ddd1a32a22d86f1597fbbef`. The application uses React and Vite on the frontend and Express, TypeScript and MongoDB on the backend. The database and deployment were outside the scope of this local upgrade.

## Reusable flows

| Flow | Existing entry points | Upgrade path |
| --- | --- | --- |
| Discovery and registration | `/events`, `/hackathons`, `GET /api/events`, `POST /api/registrations` | Extend the existing catalog and registration flow with eligibility and access filters. |
| Sign-in and roles | `AuthContext`, `/api/auth`, JWT and backend role middleware | Grant evaluation roles per event and round. Preserve general participant and organizer access. |
| Gate passes and attendance | Participant tickets, organizer scanner and `/api/attendance` | Keep ticket signing and atomic duplicate check-in prevention. |
| Certificates and agent review | `/api/certificates`, public verification, organizer certificate studio and agent decisions | Reuse the certificate workflow independently of hackathon evaluation. |
| Rewards, notifications and galleries | `/api/rewards`, `/api/notifications`, `/api/gallery` | Keep the existing participant and organizer integrations. |
| Project submissions | Event detail form, `/api/submissions`, `HackathonSubmission` | Preserve one project per participant per event. Add immutable submission versions and retriable synchronization. |
| Organizer review | `/organizer/events/:eventId/submissions`, organizer submission APIs | Build independent human scoring, evidence corrections and publication checks against the exact reviewed version. |

## Evaluation baseline

- Submitting a project invokes the existing judge inside the HTTP request. It stores rule checks, an advisory score and an optional Gemini summary on the current submission. GitHub README retrieval does not establish evidence at a submitted commit.
- The model has a unique event and user index. Edits overwrite the submission fields. Review and publication need version-aware authorization and an atomic publication gate before this workflow can support official versioned assessments.
- The baseline organizer list and publication handlers also required participant registration. Those operations now use the existing event-owner and admin checks.
- The judge makes server-side requests to submission-provided links. Review outbound request isolation and artifact access before introducing additional automated analysis.
- BullMQ is present with a local fallback. The source does not establish a durable evaluation job, evidence store, consent ledger or assigned judge workspace.
- There is a manual seed-based workflow script covering registration, QR attendance and certificate verification. Full regression verification requires a local or test MongoDB and seeded accounts.

## First implementation slice

The public landing page, navigation and submission panel introduce the Civic Industrialism tokens. The landing page and project form are available in English and Marathi. The landing page reads upcoming opportunities from the existing catalog.

The hackathon form stores a local draft in IndexedDB, keyed by signed-in user and event URL. Text fields and selected pitch decks survive a production-page reload once the application shell has been cached. Students can discard a draft or reconnect and submit it. The service worker caches the application shell and its static assets. Authentication and submission requests go directly to the API.

The [pilot guide](nexusgate-2-pilot.md) documents the implementation added after this audit, its runtime requirements, and the remaining blueprint work.
