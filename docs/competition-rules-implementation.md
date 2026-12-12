# NexusGate competition rules implementation

The original repository baseline is `21cbf00b9d7f5e877ddd1a32a22d86f1597fbbef`. The [master development rules](../PROJECT_RULES.md) and [frontend design rules](frontend-design-rules.md) are preserved as supplied. The [repository audit](nexusgate-2-audit.md) records the existing event platform and earlier pilot work.

## Current workflow

1. An organizer opens **Round Builder** from a hackathon and configures up to 30 ordered rounds. The three-round template includes a pitch deck, a live demo, and a grand finale. The four-round template adds a technical review before the finale. Organizers can also add idea screening, prototype, demo video, viva, business pitch, or custom rounds.
2. Each round defines its requirements, optional artifacts, instructions, schedule, rubric, analysis modules, minimum human reviews, replacement policy, and qualification policy. The organizer can reorder or duplicate rounds before the competition opens. The visual canvas has a keyboard-operable ordered list alongside it.
3. A registered participant enters the first open round. Later rounds require a place on the previous published shortlist. Submissions belong to a specific round and use independent version histories. Offline drafts are keyed by participant, event URL, and round.
4. After submissions close, authorized judges independently score the frozen version. The participant's current consent and the version's configured modules control whether automated review runs. A pitch-only round can accept presentation materials without a repository. Repository analysis uses a submitted public GitHub commit.
5. The organizer resolves disagreements and approves each decision. The application calculates a provisional ranking using all approved projects, a top count, a top percentage, or a score threshold. It breaks ties by current round score, then by submission identifier. Organizers can change a reviewed project's qualification before publication. The system records the reason, organizer, and timestamp. Publishing the shortlist opens eligibility for the next round. Final scoring uses the last round or the configured cumulative weights.
6. Participants see their own outcome and approved feedback after publication. The final participant report includes the competition score and rank. Reviewers see version-specific references and the history of human corrections.

Legacy single-assessment and review-stage formats continue to use the original submission collection. Native competition submissions use a separate indexed collection so their event, participant, and round uniqueness can be enforced without changing existing records. Ordinary events continue through registration, QR check-in, certificates, and rewards.

## Design and verification

The public experience uses ivory and carbon surfaces, lime for primary actions, and forest green for links. The homepage uses an interactive diagram to explain NexusGate and lists upcoming dates from the live catalog. Discovery puts filters beside results on desktop and behind a labeled control on mobile. The organizer workspace combines a compact metrics band, a visual Round Builder, and round-specific operations. The participant views show deadlines, qualification status, and QR passes. The Review Studio uses a three-panel layout with PDF preview for privately uploaded decks, submission links, searchable findings, and a scoring panel.

Local integration tests exercise custom round configuration, pitch-only submissions, idempotent retries, independent reviews, blocked early publication, shortlist approval, audited qualification changes, and cumulative scoring. They also retain the checks for prior judging formats, registration, signed QR tickets, duplicate check-in prevention, and certificate verification.

Chromium was tested against the production build and a disposable local backend. The browser checks covered both templates, page width at mobile, tablet, and desktop sizes, offline recovery of an attached PDF, online submission, private PDF preview, independent scoring, shortlist publication, and participant feedback.

## Demonstration failure paths

| Scenario | Expected recovery |
| --- | --- |
| A student disconnects during a pitch draft | IndexedDB retains the fields and attached file. Reloading restores the draft. Submission requires a server receipt. |
| Someone attempts to enter a later round before the shortlist is published or without qualifying | Server eligibility validation rejects the submission. The participant timeline displays the locked round. |
| A reviewer tries to publish incomplete assessments | Publication stays blocked until human decisions are recorded. A repeated publication request leaves the approved shortlist unchanged. |
| Analysis consent is withdrawn or an analysis module fails | Automated evidence is withheld after withdrawal. Authorized human scoring and feedback remain available. |

## Remaining specification work

The rule documents describe a broader release. Items still to build include full team-based progression, GitLab and source archives, evidence graph and source tree, video analysis and isolated prototype testing, technical viva tools, scoring calibration, additional regional languages, full interface accessibility audit, and production institutional integrations. Legacy screens outside the updated public, student, organizer and judging paths still need a dedicated design pass. The prototype uses local or synthetic data for verification.
