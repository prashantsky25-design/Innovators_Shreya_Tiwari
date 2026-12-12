# NexusGate 2.0 — Updated Master Development Rules

The judging engine should not be limited to evaluating completed projects. Real hackathons can have multiple screening and evaluation rounds, each with different submission requirements, judging criteria, deadlines and qualification rules.

The organizer must be able to configure **any number of rounds**, including idea screening, PPT evaluation, prototype demonstration, technical evaluation and grand finale judging.

For example:

| Round | Evaluation type | Submission | Outcome |
|---|---|---|---|
| Round 1 | Idea and PPT screening | Abstract, PPT/PDF | Shortlisted teams |
| Round 2 | Working prototype | GitHub, deployment, demo video | Qualified teams |
| Round 3 | Technical evaluation | Complete implementation, architecture, source code | Finalists |
| Round 4 | Grand finale | Live demonstration, presentation and viva | Winners |

Each round should have its own AI analysis pipeline and human evaluation process.

Give the following complete instructions to your AI coding agent as an `AGENTS.md` or `PROJECT_RULES.md` file.

# NEXUSGATE 2.0 — MASTER DEVELOPMENT RULES

## 1. Understand the existing project

Project repository:
https://github.com/prashantsky25-design/Innovators_Shreya_Tiwari

Existing deployment:
https://innovators-gamma.vercel.app/

NexusGate is a complete AI-powered event and hackathon management platform with verified access, intelligent event operations, participant engagement, certificates and human-in-the-loop evaluation.

Before writing code:

- Inspect the entire existing repository.
- Understand all frontend pages, backend routes, database models and services.
- Identify implemented, incomplete and proposed functionality.
- Understand authentication and authorization.
- Inspect existing AI agents and approval workflows.
- Identify reusable components.
- Document architectural problems before attempting to fix them.
- Establish a baseline commit and regression tests.
- Do not assume that README descriptions guarantee working implementation.
- Do not rewrite working modules without justification.

The objective is to upgrade NexusGate, not replace it with a different project.

---

## 2. Official hackathon requirements

Competition: Code Relay 5.0, IIT Bhubaneswar.

Track: AI for Bharat — CSM Technologies × TrueFoundry.

Selected sub-track: Healthcare, Education & Rural Livelihoods — Education.

Central theme: Build AI for the last user in the line.

The platform must address genuine educational and innovation participation barriers experienced by underserved Indian students.

### Mandatory competition rules

- Select exactly one official sub-track.
- Address a real Indian problem.
- Identify the intended underserved users.
- Implement at least four of the six official design pillars.
- Privacy & Consent is compulsory.
- Document at least three realistic failure scenarios.
- Demonstrate one complete user journey and at least one failure path for the prototype tier.
- Use synthetic, anonymized or open data for the competition prototype.
- Use free-tier services, open-source models or local models for Round 1.
- Never commit credentials or API keys.
- Clearly disclose simulated integrations.
- TrueForge is optional for the AI for Bharat track.
- Do not fabricate statistics, evaluation results or research findings.

Target all six design pillars in the product roadmap.

### Existing project restrictions

NexusGate is a pre-existing project.

- Disclose the existing implementation.
- Maintain a baseline commit.
- Clearly distinguish existing and newly implemented functionality.
- Obtain organizer clarification before reusing the existing application in the finale.
- Follow the requirement to develop original core logic and interfaces during the competition if imposed by organizers.

Disclosure alone must not be treated as permission to reuse the entire project.

---

## 3. Optimize for the official judging criteria

| Evaluation category | Marks |
|---|---:|
| Problem & user fit | 20 |
| Pillar depth | 25 |
| Exception & failure design | 20 |
| Architecture & feasibility | 15 |
| User experience | 15 |
| Clarity | 5 |
| Working prototype bonus | 10 |
| Maximum | 110 |

Exception & Failure Design is the tie-breaker.

Prioritize:

- Complete user journeys.
- Meaningful accessibility.
- Privacy and consent.
- Reliable failure recovery.
- Human oversight.
- Real implementation evidence.
- Measurable outcomes.
- Practical deployment.

Do not introduce unnecessary complexity merely to make the project appear technically advanced.

---

## 4. Preserve existing platform functionality

Inspect and preserve the following features wherever implemented:

- Authentication and authorization.
- User profiles.
- Event creation.
- Event discovery.
- Hackathon creation.
- Hackathon tracks.
- Problem statements.
- Prize pools.
- Participant registration.
- Team management.
- Digital event tickets.
- Cryptographically signed QR passes.
- Entry verification.
- Attendance tracking.
- Duplicate check-in prevention.
- AI Decision Center.
- Event readiness evaluation.
- AI certificate design.
- Sponsor-branded certificates.
- Certificate issuance.
- Human approval of certificate batches.
- Certificate verification.
- EventCoins.
- Badges and rewards.
- Event galleries.
- Hackathon submissions.
- Existing AI Judge Agent.
- Organizer dashboards.
- Result publication.
- Administrative functionality.

Do not remove unrelated working functionality while upgrading the judging engine.

---

## 5. Maintain independent event and hackathon workflows

### General event workflow

Organizer creates event.

AI evaluates event readiness and identifies operational issues.

Organizer reviews recommendations.

Participants discover and register for the event.

Digital passes are generated.

QR verification authorizes entry.

Attendance is recorded.

Duplicate attendance is prevented.

Organizer manages event operations.

AI assists certificate design.

Organizer approves certificate issuance.

Participants receive certificates and eligible rewards.

### Hackathon workflow

Organizer creates hackathon.

Organizer defines tracks, problem statements, rules and rounds.

Participants register and form teams.

Teams enter the first eligible round.

Teams submit round-specific artifacts.

AI analyzes submissions according to the round type.

Human judges independently evaluate submissions.

Judges inspect AI evidence and correct findings.

Round scores are finalized.

Organizer approves the shortlist.

Qualified teams progress to the next round.

The process repeats until the final round.

Authorized officials approve winners.

Results, feedback, certificates and awards are published.

Do not force workshops, seminars or ordinary events through a hackathon judging workflow.

---

# MULTI-ROUND HACKATHON MANAGEMENT

## 6. Configurable hackathon round builder

Implement a dedicated Round Builder inside the organizer dashboard.

Organizers must be able to create one, two, three, four or any reasonable number of rounds.

Do not hardcode a fixed three-round or four-round system.

Support the following round types:

| Round type | Purpose |
|---|---|
| IDEA_SCREENING | Initial idea and abstract screening |
| PITCH_DECK | PPT/PDF presentation evaluation |
| PROTOTYPE | Working prototype evaluation |
| DEMO_VIDEO | Recorded demonstration evaluation |
| TECHNICAL_REVIEW | Detailed source-code and architecture evaluation |
| LIVE_DEMO | Live project demonstration |
| VIVA | Technical interview and question-answer evaluation |
| BUSINESS_PITCH | Business feasibility and commercial evaluation |
| GRAND_FINALE | Comprehensive final project assessment |
| CUSTOM | Organizer-defined evaluation round |

Each round must support:

- Round name.
- Description.
- Instructions.
- Sequence number.
- Submission opening date.
- Submission deadline.
- Evaluation opening date.
- Evaluation deadline.
- Result publication date.
- Online, offline or hybrid mode.
- Eligibility requirements.
- Required submission artifacts.
- Optional submission artifacts.
- Evaluation criteria.
- Criterion weights.
- Evaluation method.
- AI analysis configuration.
- Number of required judges.
- Qualification rules.
- Shortlist capacity.
- Minimum qualification score.
- Tie-breaking rules.
- Participant feedback settings.
- Clarification settings.
- Resubmission permissions.
- Appeal settings.
- Result visibility.
- Round status.

Allow organizers to duplicate round configurations and use predefined templates.

### Suggested round templates

Three-round hackathon:

1. PPT and Idea Screening.
2. Working Prototype and Demo.
3. Grand Finale and Complete Project Evaluation.

Four-round hackathon:

1. Idea Screening.
2. Prototype Evaluation.
3. Technical Review and Viva.
4. Grand Finale.

Organizers may customize or reorder these templates before judging begins.

---

## 7. Round-specific submission requirements

Different rounds require different artifacts.

| Artifact | Supported |
|---|---|
| Project title | Yes |
| Abstract | Yes |
| Problem statement | Yes |
| Proposed solution | Yes |
| Claimed features | Yes |
| PPT/PPTX | Yes |
| PDF | Yes |
| GitHub repository | Yes |
| GitLab repository | Yes |
| Commit SHA | Yes |
| Source-code ZIP | Yes |
| Live deployment URL | Yes |
| Demo video | Yes |
| Architecture diagram | Yes |
| Dataset documentation | Yes |
| Model evaluation results | Yes |
| API documentation | Yes |
| Hardware demonstration | Yes |
| Business plan | Yes |
| Research report | Yes |
| Original contribution declaration | Yes |
| Custom organizer-defined fields | Yes |

Organizers choose which artifacts are required for each round.

Participants should not be penalized for missing artifacts that are optional or irrelevant to the current round.

For example, an idea-screening round must not require a completed GitHub repository unless the organizer explicitly configures that requirement.

---

## 8. Round 1 — PPT and idea evaluation

### Purpose

Evaluate the quality, relevance, originality and feasibility of the proposed solution before requiring a complete implementation.

### Input

- Project abstract.
- Problem statement.
- Proposed solution.
- PPT or PDF.
- Proposed architecture.
- Expected impact.
- Technology stack.
- Implementation plan.
- Optional supporting prototype.

### AI evaluation pipeline

1. Validate submitted documents.
2. Extract presentation text.
3. Extract slide images and diagrams.
4. Identify the selected problem statement.
5. Extract solution claims.
6. Assess problem-solution alignment.
7. Evaluate technical feasibility.
8. Identify potential implementation challenges.
9. Generate innovation research and comparison points.
10. Generate questions for human reviewers.
11. Create an evidence-backed preliminary report.

### Example rubric

| Criterion | Marks |
|---|---:|
| Problem understanding | 20 |
| Proposed solution | 20 |
| Innovation | 20 |
| Technical feasibility | 15 |
| Expected impact | 15 |
| Presentation clarity | 10 |
| Total | 100 |

All weights must be configurable.

### Human involvement

Human judges independently review the presentation, score the proposal, inspect AI findings, correct inaccurate assessments and approve the round evaluation.

### Output

- Slide-wise findings.
- Problem-solution alignment report.
- Technical feasibility assessment.
- Strengths and weaknesses.
- Recommended questions.
- Human-approved score.
- Qualification status.
- Approved feedback.

Do not present estimated feasibility as proof that the solution will work.

---

## 9. Round 2 — Prototype and demo evaluation

### Purpose

Determine whether the proposed solution has been converted into a meaningful working prototype.

### Input

- GitHub or GitLab repository.
- Submitted commit SHA.
- Live prototype URL.
- Demo video.
- Updated presentation.
- Implemented feature list.
- Known limitations.

### AI evaluation pipeline

1. Validate repository accessibility.
2. Lock the submitted source-code version.
3. Extract project structure and dependencies.
4. Analyze the actual implementation.
5. Analyze the submitted demo video.
6. Compare implemented features against earlier claims.
7. Inspect the live prototype using authorized browser tests.
8. Identify incomplete functionality.
9. Collect technical evidence.
10. Generate an implementation progress report.
11. Prepare project-specific questions.

### Example rubric

| Criterion | Marks |
|---|---:|
| Prototype functionality | 25 |
| Feature implementation | 20 |
| Technical depth | 20 |
| Problem-solution alignment | 15 |
| User experience | 10 |
| Reliability | 10 |
| Total | 100 |

### Demo video intelligence

Where supported, analyze:

- Video transcript.
- Presented features.
- Demonstrated user workflows.
- Relevant screenshots and video timestamps.
- Claimed versus observed behavior.
- Missing demonstration evidence.
- Consistency with the submitted repository.

A recorded demonstration is supporting evidence, not definitive proof that every feature works.

### Output

- Repository analysis.
- Feature implementation report.
- Prototype inspection results.
- Demo video observations.
- Round-to-round progress analysis.
- Human-reviewed score.
- Qualification status.

---

## 10. Round 3 — Technical evaluation and viva

### Purpose

Perform a deeper technical investigation of the complete implementation and evaluate the team's understanding of its architecture.

### Input

- Complete source code.
- Frozen commit SHA.
- Architecture documentation.
- API documentation.
- Database schema.
- Test results.
- Deployment configuration.
- Algorithm descriptions.
- Model evaluation metrics.
- Technical presentation.

### AI evaluation pipeline

Perform:

- Abstract Syntax Tree analysis.
- Repository architecture extraction.
- Dependency analysis.
- API and database model identification.
- Algorithm inspection.
- Code complexity analysis.
- Error-handling assessment.
- Static security analysis.
- Feature verification.
- Test inspection.
- Code similarity analysis.
- Scalability assessment.
- Viva question generation.

### Example rubric

| Criterion | Marks |
|---|---:|
| Engineering depth | 25 |
| Architecture | 20 |
| Algorithmic implementation | 20 |
| Code quality and testing | 15 |
| Security and reliability | 10 |
| Technical viva | 10 |
| Total | 100 |

### Viva assistant

Generate questions from actual repository findings.

Each question should include:

- Question text.
- Related claim.
- Related evidence.
- Why the question is relevant.
- Expected technical concepts.
- Follow-up questions.

Judges must record participant responses and assess the answers themselves.

Do not automatically infer authorship or cheating from incorrect viva answers.

---

## 11. Grand finale — Complete project evaluation

### Purpose

Evaluate the finished project holistically, combining technical implementation, live demonstration, innovation, impact and human judgment.

### Input

- Final source-code snapshot.
- Final presentation.
- Live deployment.
- Complete prototype.
- Architecture.
- Demo.
- Business or deployment plan.
- Previous-round findings.
- Human interview observations.

### AI evaluation pipeline

Run the configured comprehensive analysis modules.

Include:

- Submission validation.
- Repository intelligence.
- Pitch evaluation.
- Prototype testing.
- Feature verification.
- Security analysis.
- Originality analysis.
- Architecture evaluation.
- Innovation research.
- Previous-round progress comparison.
- Educational feedback generation.

### Example rubric

| Criterion | Marks |
|---|---:|
| Technical implementation | 25 |
| Innovation | 20 |
| Problem-solution alignment | 15 |
| Working demonstration | 15 |
| Architecture and scalability | 10 |
| User experience | 5 |
| Security and reliability | 5 |
| Presentation and viva | 5 |
| Total | 100 |

### Human evaluation

Human judges must be able to:

- Conduct a live demonstration review.
- Record observations.
- Ask viva questions.
- Inspect repository evidence.
- Correct AI findings.
- Evaluate innovation and impact.
- Score each criterion.
- Resolve disagreements.
- Recommend winners.

AI must not independently determine the winners.

---

## 12. Round progression and shortlisting engine

After each round, support configurable qualification methods.

### Qualification methods

- Top N teams.
- Top percentage of teams.
- Minimum score threshold.
- Track-wise qualification.
- Category-wise qualification.
- Judge-approved selection.
- Wildcard selection.
- Combined eligibility and scoring rules.
- Custom organizer-defined rules.

Example:

500 teams register.

Round 1: Top 150 teams qualify.

Round 2: Top 50 teams qualify.

Round 3: Top 15 teams qualify.

Round 4: Final winners are selected.

The system must generate a provisional shortlist and require authorized human approval before advancing participants.

### Participant states

- REGISTERED
- ELIGIBLE
- SUBMISSION_PENDING
- SUBMITTED
- UNDER_EVALUATION
- CLARIFICATION_REQUIRED
- REVIEW_COMPLETED
- PROVISIONALLY_QUALIFIED
- QUALIFIED
- NOT_QUALIFIED
- WAITLISTED
- WITHDRAWN
- DISQUALIFIED
- FINALIST
- WINNER

Use separate evaluation-job states and participant qualification states.

Do not represent every state using a single boolean field.

### Important rules

- Participants cannot submit to a later round unless eligible.
- Round results must remain private until publication.
- Organizers can review provisional qualification lists.
- Manual qualification changes require reasons.
- Tie-breaking policies must be defined before judging.
- Disqualification requires an authorized human decision.
- Participants should receive their qualification status and approved feedback.

---

## 13. Cross-round project intelligence

Maintain the history of a project's evolution across all rounds.

For example:

Round 1:

- Eight features proposed.
- Architecture planned.
- No implementation required.

Round 2:

- Five features implemented.
- Two partially implemented.
- One unverified.

Round 3:

- Seven features verified.
- Automated tests added.
- Security issues corrected.

Round 4:

- Eight features demonstrated.
- Deployment improvements completed.
- Final human-approved assessment.

### Compare

- Proposed versus implemented features.
- Changes in architecture.
- Repository commit differences.
- Added and removed components.
- Test coverage changes where measurable.
- Resolved security findings.
- Improved reliability.
- Earlier judge recommendations.
- Responses to clarification requests.

Generate a Project Evolution Report.

Do not automatically treat changes to the original proposal as failures. Legitimate pivots and scope changes should be documented and reviewed against the competition rules.

---

## 14. Configurable round scoring policies

Support multiple final scoring strategies.

### Strategy A — Elimination rounds

Earlier rounds determine eligibility only.

The final round determines winners.

### Strategy B — Cumulative scoring

Combine weighted scores from multiple rounds.

Example:

- Round 1: 15%.
- Round 2: 25%.
- Round 3: 25%.
- Round 4: 35%.

Final score:

Final = R1 × 0.15 + R2 × 0.25 + R3 × 0.25 + R4 × 0.35

### Strategy C — Final round only

Preserve earlier evaluation history without including earlier scores in final ranking.

### Strategy D — Organizer-defined scoring

Allow authorized organizers to configure round contribution weights and tie-breaking criteria.

Scoring configuration must be published or disclosed according to event policy and locked before evaluation begins.

Never allow undisclosed changes to scoring rules after reviewing participant performance.

---

# INTELLIGENT EVALUATION ENGINE

## 15. Modular evaluation architecture

Build the following reusable modules:

1. Submission Validation Agent.
2. Pitch Intelligence Agent.
3. Repository Intelligence Agent.
4. Demo Video Intelligence Agent.
5. Prototype Testing Agent.
6. Feature Claim Verification Agent.
7. Architecture Analysis Agent.
8. Security Analysis Agent.
9. Similarity and Originality Agent.
10. Innovation and Impact Assistant.
11. Viva Question Generator.
12. Project Evolution Analyzer.
13. Educational Feedback Agent.

Not every module needs to be a separate LLM.

Use deterministic tools wherever measurable analysis is possible.

The evaluation orchestrator must dynamically select modules according to round configuration.

Example:

PPT round:

Validation → Pitch analysis → Claim extraction → Feasibility → Human review.

Prototype round:

Validation → Repository analysis → Demo analysis → Claim verification → Human review.

Final round:

Comprehensive analysis → Evidence aggregation → Human evaluation → Final approval.

Do not run unnecessary repository, security or runtime analysis during a PPT-only round.

---

## 16. Evidence-backed feature verification

Every significant AI finding must link to real supporting evidence.

Verification statuses:

- VERIFIED
- PARTIALLY_VERIFIED
- UNVERIFIED
- CONTRADICTORY_EVIDENCE
- MANUAL_REVIEW_REQUIRED
- NOT_APPLICABLE

Evidence sources:

- Repository files.
- Source-code line ranges.
- Submitted commit SHA.
- Pitch deck slide numbers.
- Demo video timestamps.
- Prototype screenshots.
- Test execution results.
- API responses.
- Human observations.
- Viva responses.
- Previous-round records.

Every evidence record must contain:

- Evidence ID.
- Event ID.
- Round ID.
- Submission ID.
- Submission version.
- Evaluation run ID.
- Claim ID.
- Source reference.
- Finding.
- Verification method.
- Confidence.
- Limitations.
- Human review status.

Do not fabricate evidence references.

Distinguish between participant claims, static implementation evidence and actual runtime behavior.

---

## 17. Repository intelligence requirements

Analyze actual source code rather than relying only on README files.

Use appropriate tools such as:

- GitHub API.
- Git.
- Tree-sitter.
- Semgrep.
- ESLint.
- Ruff.
- Radon.
- Dependency analyzers.
- Framework-specific parsers.

Analyze:

- Repository structure.
- Frameworks and languages.
- Functions and classes.
- APIs.
- Database models.
- Authentication.
- Authorization.
- Algorithm implementation.
- Dependency relationships.
- Code complexity.
- Test files.
- Documentation.
- Error handling.
- Deployment configuration.
- CI/CD.

Do not score a project more highly merely because it contains more source files or lines of code.

---

## 18. Originality and security analysis

Support:

- SHA-256 hashing.
- Winnowing.
- MinHash.
- Jaccard similarity.
- AST comparison.
- Semantic document similarity.
- Static security analysis.
- Secret detection.
- Dependency risk assessment.

Exclude common libraries, generated files and starter templates when appropriate.

Similarity is not proof of plagiarism.

Require human investigation before taking disciplinary action.

Redact discovered secrets and sensitive information.

Do not execute arbitrary repository code on the production application server.

---

## 19. Human-in-the-loop evaluation

Human evaluation is mandatory for consequential competition decisions.

### Required workflow

AI investigation.

Evidence generation.

Independent human scoring.

AI findings revealed.

Evidence inspection.

Corrections and clarification.

Judge disagreement resolution.

Final human approval.

Result publication.

### Human judge capabilities

- View assigned projects.
- Inspect submissions.
- Review pitch decks.
- Inspect source code.
- View recorded demonstrations.
- Review runtime evidence.
- Conduct viva.
- Assign criterion-wise marks.
- Correct AI findings.
- Add supporting evidence.
- Request clarifications.
- Record private notes.
- Provide public feedback.
- Escalate disputes.
- Finalize assigned evaluations.

Default official AI scoring contribution must be 0%.

AI recommendations remain advisory unless an explicitly configured competition policy provides a hybrid recommendation.

All official results require authorized human approval.

---

## 20. Judge assignment and calibration

Assign judges using:

- Technical expertise.
- Hackathon track.
- Round type.
- Availability.
- Workload.
- Conflict-of-interest declarations.
- Required evaluator count.

Start with deterministic weighted matching.

Add optimization algorithms such as OR-Tools only when necessary.

Support different judges for different rounds.

For example:

- Idea round: Domain experts and innovation mentors.
- Prototype round: Software and product engineers.
- Technical round: Technical specialists.
- Finale: Senior technical and industry judges.

Allow organizers to manually reassign judges with recorded reasons.

Detect significant score disagreements.

Do not automatically discard outlier judges without review.

---

# AI FOR BHARAT DESIGN PILLARS

## 21. Privacy & Consent

Mandatory.

Implement:

- Granular consent.
- Consent history.
- Consent withdrawal.
- Data minimization.
- Event-scoped authorization.
- Restricted repository access.
- Sensitive data redaction.
- Secure artifact storage.
- Blind judging where feasible.
- Privacy requests.
- Data retention policies.
- Access logs.

Consent withdrawal must affect real backend processing.

Check consent when jobs are queued and again before external AI processing.

Prevent new affected processing after confirmed withdrawal.

Provide manual evaluation alternatives where optional AI consent is denied.

Do not send unnecessary personal identifiers to external AI services.

---

## 22. Inclusive Access

Support:

- English.
- Hindi.
- Marathi.
- Odia.
- Regional-language project submissions.
- Voice-assisted submission.
- Text-input alternatives.
- Translation confirmation.
- Faculty-assisted participation.
- Keyboard navigation.
- Screen-reader support.
- Accessible form controls.
- Mobile-first student interfaces.
- Clear error messages.
- Simple-language feedback.

Begin with a functional language subset for the MVP.

Do not claim full multilingual support if only a few labels have been translated.

Do not penalize students for English proficiency.

Support alternative artifacts for software, hardware, research and early-stage projects.

---

## 23. Low-bandwidth & Offline

Implement:

- Progressive Web Application functionality.
- Service workers.
- IndexedDB.
- Offline drafts.
- Cached public event listings.
- Persistent synchronization queues.
- Resumable uploads where supported.
- Idempotency.
- Duplicate prevention.
- Lightweight page layouts.
- Clear network status.
- Explicit submission receipts.

A locally saved draft is not an officially submitted project.

Only the server can confirm successful submission.

If synchronization occurs after the deadline, apply the configured event policy and request organizer review where applicable.

Do not trust editable client timestamps as proof of eligibility.

---

## 24. Interoperability

Implement adapters for:

- GitHub.
- GitLab.
- University portals.
- Institutional CSV imports.
- Notification services.
- Email and SMS.
- REST APIs.
- OpenAPI documentation.
- Webhooks.
- Certificate verification.
- Optional authorized document verification services.

Clearly identify mock integrations.

Do not claim official university or government partnerships without verification.

---

## 25. Auditability & Human Oversight

Implement:

- Versioned submissions.
- Versioned rubrics.
- Evidence-backed recommendations.
- Independent human review.
- Score correction history.
- Clarification requests.
- Conflict-of-interest handling.
- Approval workflows.
- Appeals.
- Tamper-evident audit logs.
- Round-specific decision history.
- Final result approval.
- Human-approved certificate issuance.

Never automatically reject or disqualify students based exclusively on AI findings.

---

## 26. Scale & Operations

Implement:

- Persistent evaluation queues.
- Background workers.
- Per-round evaluation configuration.
- Job priorities.
- Retry policies.
- Resource limits.
- Dead-letter handling.
- Rate limiting.
- Database indexes.
- Object storage.
- Queue monitoring.
- Infrastructure health monitoring.
- Structured logging.
- Deployment documentation.
- Capacity planning.
- Cost measurement.

Explain how the platform can expand from individual colleges to district, university and state-level innovation programs.

---

# FRONTEND AND USER EXPERIENCE

## 27. Mandatory design theme

Use Civic Industrialism.

Combine:

- Swiss International Design.
- Industrial Minimalism.
- Accessible Civic Design.
- Editorial Minimalism.
- GitHub-inspired technical interfaces.
- Mission Control for operational monitoring.

### Color palette

Warm ivory: #F5F4EE

Forest green: #184D3B

Carbon black: #171A18

Signal orange: #C84B16

White: #FFFFFF

Muted stone: #D7D8D1

Success: #237A4B

Warning: #9A560D

Error: #B42318

Information: #2855A6

### Typography

- Space Grotesk for headings.
- IBM Plex Sans for interface text.
- IBM Plex Mono for technical information.
- Appropriate Noto Sans families for Indian languages.

### Design standards

- Desktop 12-column grid.
- Tablet 8-column grid.
- Mobile 4-column grid.
- Border radius between 2px and 6px.
- Thin 1px borders.
- Consistent spacing.
- Minimal shadows.
- Solid surfaces.
- Functional transitions.
- Accessible contrast.
- Visible focus indicators.
- Reduced-motion support.
- Meaningful iconography.

### Avoid

- Generic AI gradients.
- Excessive rounded cards.
- Glassmorphism throughout the interface.
- Neon glowing elements.
- Floating robot illustrations.
- Fake dashboard analytics.
- Excessive animation.
- Oversized empty hero sections.
- Uncustomized component-library styling.
- Identical dashboard designs for different roles.

---

## 28. Student dashboard

Include:

- Opportunity discovery.
- Event registration.
- Hackathon registration.
- Team management.
- Active competitions.
- Round progression tracker.
- Upcoming deadlines.
- Round-specific submission forms.
- Offline drafts.
- Project version history.
- Clarification requests.
- Digital QR passes.
- Attendance.
- Results.
- Educational feedback.
- Certificates.
- Rewards.
- Appeals.
- Privacy settings.
- Language settings.

### Competition timeline

Display each round in chronological order.

Example:

Round 1 — PPT Evaluation: Qualified.

Round 2 — Prototype Submission: Open.

Round 3 — Technical Review: Locked.

Round 4 — Grand Finale: Locked.

Show:

- Round dates.
- Required deliverables.
- Submission status.
- Qualification status.
- Next required action.

Use clear labels instead of relying exclusively on colors.

---

## 29. Organizer dashboard

Include:

- Event management.
- Hackathon management.
- Registration management.
- Round Builder.
- Submission requirements.
- Evaluation rubrics.
- Round deadlines.
- Judge invitations.
- Judge assignments.
- AI evaluation pipeline.
- Submission review.
- Shortlisting.
- Qualification approval.
- Track-wise leaderboards.
- Event attendance.
- QR scanning.
- Certificates.
- Rewards.
- Result publication.
- Reports.
- Integration settings.
- Audit logs.

### Round Builder interface

Use a visual ordered timeline or pipeline.

Each round configuration should contain:

- General settings.
- Submission configuration.
- AI evaluation modules.
- Human judging requirements.
- Rubric editor.
- Qualification policy.
- Dates and deadlines.
- Publication controls.

Support drag-and-drop round ordering before the competition configuration is locked.

---

## 30. Human judge workspace

Use an evidence-first three-panel layout.

Left panel:

- Assigned submissions.
- Round navigation.
- Claim list.
- File tree.
- Evidence categories.

Center panel:

- Source-code viewer.
- PPT/PDF viewer.
- Video viewer.
- Prototype screenshots.
- Architecture diagrams.
- AI findings.
- Evidence history.

Right panel:

- Round-specific rubric.
- Criterion scores.
- Judge comments.
- Viva questions.
- Human corrections.
- Clarification requests.
- Approval controls.

The workspace must dynamically adapt to the round type.

For example:

PPT round: Presentation viewer and idea rubric.

Demo round: Video viewer, feature verification and prototype rubric.

Technical round: Code viewer, architecture analysis and technical rubric.

Final round: Complete evaluation workspace and historical round findings.

Do not display irrelevant analysis sections in every round.

---

## 31. AI evaluation mission control

Display actual evaluation activity.

Include:

- Event and round selectors.
- Evaluation queue.
- Selected analysis modules.
- Agent execution states.
- Job progress.
- Error logs.
- Retry controls.
- Evidence counts.
- Pending human reviews.
- Evaluation failures.
- Processing metrics.

Use Server-Sent Events or WebSockets for live status updates.

Do not simulate real processing using fake timers.

---

# TECHNICAL ARCHITECTURE

## 32. Engineering stack

Retain the existing stack where appropriate.

| Layer | Technology |
|---|---|
| Frontend | React, TypeScript, Vite |
| Styling | Tailwind CSS |
| Components | Customized shadcn/ui and Radix UI |
| Forms | React Hook Form, Zod |
| Server state | TanStack Query |
| Tables | TanStack Table |
| Graph visualization | React Flow |
| Code viewer | Monaco Editor |
| Localization | i18next |
| Offline storage | IndexedDB, Dexie.js |
| PWA | Workbox |
| Backend | Node.js, Express, TypeScript |
| Evaluation service | Python, FastAPI |
| Database | MongoDB |
| Queue | Redis, BullMQ |
| AI reasoning | Gemini |
| AST parsing | Tree-sitter |
| Browser testing | Playwright |
| Document processing | PyMuPDF, python-pptx |
| Video processing | FFmpeg and speech recognition |
| Static analysis | Semgrep, ESLint, Ruff |
| Similarity analysis | MinHash, Winnowing, AST comparison |
| Storage | S3-compatible object storage |
| Live updates | Server-Sent Events |
| Testing | Vitest, pytest, Playwright, Supertest |

Do not install every proposed dependency unnecessarily.

Choose tools according to implemented functionality and the existing codebase.

---

## 33. Database requirements

Preserve existing collections and add the necessary round-based models.

Required proposed models:

- Event
- User
- Team
- Registration
- Ticket
- Attendance
- Certificate
- HackathonSubmission
- EvaluationRound
- RoundSubmission
- SubmissionVersion
- RoundQualification
- EvaluationRubric
- RubricVersion
- EvaluationRun
- AgentResult
- ProjectClaim
- EvaluationEvidence
- JudgeAssignment
- HumanEvaluation
- ScoreOverride
- ClarificationRequest
- EvaluationDispute
- RoundResult
- FinalResult
- ProjectEvolutionReport
- EvaluationReport
- ConsentRecord
- FacultyDelegation
- Appeal
- AuditLog

Every round submission must reference:

- Event ID.
- Round ID.
- Team or participant ID.
- Submission version.
- Submission timestamp.
- Required artifacts.
- Current submission state.

Every evaluation must reference the exact round, submission version, rubric version and evaluator.

Use unique constraints and appropriate compound indexes.

---

## 34. Round state management

Support controlled round lifecycle transitions.

DRAFT

SCHEDULED

SUBMISSION_OPEN

SUBMISSION_CLOSED

EVALUATION_PENDING

EVALUATION_IN_PROGRESS

HUMAN_REVIEW_PENDING

RESULT_APPROVAL_PENDING

RESULTS_PUBLISHED

COMPLETED

CANCELLED

Do not allow unauthorized state transitions.

For example:

- A submission cannot be accepted after the deadline unless an authorized exception applies.
- Results cannot be published while mandatory reviews remain incomplete.
- A participant cannot automatically progress before qualification approval.
- Published results cannot be silently modified.

Preserve transition history and actor information.

---

## 35. API requirements

Proposed endpoints:

POST /api/events/:eventId/rounds

GET /api/events/:eventId/rounds

PATCH /api/rounds/:roundId

POST /api/rounds/:roundId/rubrics

POST /api/rounds/:roundId/open

POST /api/rounds/:roundId/close

POST /api/rounds/:roundId/submissions

GET /api/rounds/:roundId/submissions

POST /api/round-submissions/:id/evaluate

GET /api/round-submissions/:id/evidence

GET /api/evaluation-runs/:id

POST /api/evaluation-runs/:id/retry

POST /api/rounds/:roundId/judges/assign

POST /api/round-submissions/:id/review

POST /api/reviews/:id/override

POST /api/reviews/:id/finalize

POST /api/rounds/:roundId/generate-shortlist

POST /api/rounds/:roundId/approve-shortlist

POST /api/rounds/:roundId/publish-results

GET /api/events/:eventId/project-evolution/:teamId

GET /api/events/:eventId/leaderboard

POST /api/events/:eventId/approve-final-results

POST /api/events/:eventId/publish-final-results

Adapt these endpoints to existing API conventions.

Enforce event-level authorization and ownership server-side.

---

# REPORT GENERATION

## 36. Round-specific reports

Generate different reports according to the evaluation type.

### PPT evaluation report

- Presentation summary.
- Problem understanding.
- Proposed solution.
- Innovation observations.
- Architecture feasibility.
- Potential risks.
- Slide references.
- Suggested questions.
- Human-approved marks.

### Prototype evaluation report

- Repository structure.
- Feature implementation status.
- Demo video observations.
- Browser testing results.
- Runtime limitations.
- Technical evidence.
- Human-approved marks.

### Technical evaluation report

- Architecture assessment.
- Algorithm analysis.
- Code quality.
- Test findings.
- Security findings.
- Similarity observations.
- Viva questions.
- Human evaluation.

### Final project report

- Complete implementation assessment.
- Previous-round performance.
- Project evolution.
- Final criterion scores.
- Verified strengths.
- Technical gaps.
- Live demonstration observations.
- Approved feedback.
- Qualification or winning status.

### Participant educational report

- Round-wise performance.
- Reasons for qualification or non-qualification where permitted.
- Technical skills demonstrated.
- Improvement roadmap.
- Recommended learning areas.
- Approved judge feedback.
- Review options.

Do not expose confidential judge notes or unreviewed misconduct allegations.

---

# SECURITY AND FAILURE MANAGEMENT

## 37. Mandatory security rules

- Never commit API keys.
- Use environment variables and secret management.
- Validate all API inputs.
- Enforce role-based authorization.
- Enforce event-level resource access.
- Verify artifact ownership and authorization.
- Restrict file sizes and supported formats.
- Isolate untrusted document parsing.
- Isolate browser execution.
- Block SSRF access to private infrastructure.
- Treat repository and document contents as untrusted input.
- Prevent prompt injection from overriding evaluation policies.
- Redact credentials.
- Apply rate limiting.
- Prevent duplicate evaluation jobs.
- Version evaluation configurations.
- Preserve decision history.

Do not execute arbitrary participant code without a properly isolated and resource-limited environment.

---

## 38. Mandatory failure handling

| Failure | Expected behavior |
|---|---|
| Internet disconnected | Preserve local draft |
| Upload interrupted | Resume supported uploads |
| Duplicate submission | Return existing receipt |
| Deadline missed | Apply configured policy |
| PPT unreadable | Request replacement or manual review |
| Demo video unavailable | Request clarification |
| Repository inaccessible | Allow authorized alternative evidence |
| Gemini unavailable | Deterministic findings and human fallback |
| AI finding inaccurate | Human correction |
| AI confidence low | Manual review |
| Judge unavailable | Reassign authorized evaluator |
| Judges disagree | Escalate to head judge |
| Suspicious similarity | Human investigation |
| Consent withdrawn | Stop affected processing |
| Evaluation worker crashes | Retry persistent job |
| Database unavailable | Avoid false success |
| Unauthorized access | Block and log |
| Round publication fails | Retry safely without duplicate progression |
| Duplicate shortlist approval | Apply idempotency |
| Invalid round transition | Reject and record |

For the hackathon demonstration, prioritize:

1. Network disconnection and submission recovery.
2. Incorrect AI finding corrected by a human.
3. Consent withdrawal and manual review.
4. Multi-round qualification and progression.

---

# DEVELOPMENT QUALITY

## 39. Coding standards

- Use clear TypeScript and Python types.
- Maintain consistent naming conventions.
- Separate business logic from controllers.
- Avoid duplicated logic.
- Keep modules cohesive.
- Reuse existing components.
- Validate service boundaries.
- Use consistent error responses.
- Maintain readable code.
- Document non-obvious engineering decisions.
- Avoid giant components and monolithic service files.
- Do not add dead code.
- Do not use placeholder functionality as a completed feature.

Implement changes incrementally.

Run existing tests before and after major changes.

---

## 40. Mandatory acceptance tests

A module is not completed merely because its interface exists.

Verify:

- Organizer can create custom three-round and four-round hackathons.
- Each round accepts its configured submission artifacts.
- PPT-only rounds do not require source code.
- Prototype rounds evaluate the submitted repository version.
- Different round types activate different AI modules.
- Judges see round-specific rubrics.
- Judges can independently score before seeing AI recommendations.
- Human corrections preserve original AI findings.
- Round scores calculate correctly.
- Qualification rules produce reproducible provisional shortlists.
- Later rounds remain inaccessible to unqualified participants.
- Shortlists require authorized approval.
- Duplicate approval requests do not advance teams twice.
- Project history persists across rounds.
- Final results require human approval.
- Offline drafts survive reload.
- Consent withdrawal blocks affected processing.
- Failed AI evaluation permits authorized manual judging.
- Unauthorized judges cannot access restricted submissions.
- Existing event registration continues working.
- QR attendance and certificates continue working.

---

## 41. Implementation priority

### P0 — Essential foundation

- Repository audit.
- Existing functionality preservation.
- Civic Industrialism design system.
- Dynamic Round Builder.
- Round-specific submission forms.
- Configurable rubrics.
- PPT analysis.
- Repository analysis.
- Evidence-backed feature verification.
- Independent human evaluation.
- Round qualification.
- Shortlist approval.
- Final result approval.
- Privacy and consent.
- Offline drafts.
- Basic localization.
- Final participant feedback.

### P1 — Advanced functionality

- Demo video intelligence.
- Prototype browser testing.
- Technical viva generation.
- Cross-round project evolution.
- Faculty-assisted participation.
- Advanced multilingual support.
- Judge workload matching.
- Similarity analysis.
- Blind judging.
- Detailed organizer analytics.

### P2 — Production expansion

- Advanced security scanning.
- Isolated runtime execution.
- Optimized judge allocation.
- Large-scale distributed evaluation.
- Advanced judge calibration.
- Comprehensive appeals.
- Production university integrations.
- Additional accessibility channels.
- State-level institutional deployment.

Do not attempt every advanced module before completing the essential workflow.

---

## 42. Implementation process

For every development phase:

1. Inspect existing implementation.
2. Identify relevant files.
3. Explain architectural decisions.
4. Define acceptance criteria.
5. Implement the module.
6. Add or update tests.
7. Verify integration.
8. Document limitations.
9. Confirm existing functionality has not regressed.

Do not silently introduce architectural changes that contradict the existing product.

For competition development, obtain organizer permission before reusing the pre-existing implementation.

---

## 43. Final product objective

NexusGate must remain a complete event and hackathon management platform.

Its flagship innovation is a configurable, multi-round, evidence-backed AI evaluation engine with mandatory human oversight.

It must support the entire competition lifecycle, from initial idea submission and PPT screening to working prototypes, technical evaluation, live demonstrations, final judging, result publication and educational feedback.

It must additionally support ordinary events through verified registrations, QR attendance, AI-assisted operational decisions, certificates and participant rewards.

The platform must address all six AI for Bharat pillars while remaining accessible, reliable, transparent and technically meaningful.

AI investigates.

Evidence supports the findings.

Humans evaluate and approve.

NexusGate manages the complete process.

# How the upgraded judging system will work

```text
              ORGANIZER CREATES HACKATHON
                         │
                  Round Builder
                         │
             Configure 1–N evaluation rounds
                         │
                         ▼
          ┌───────────────────────────────┐
          │ ROUND 1: PPT / IDEA SCREENING │
          │ Pitch AI + Human Evaluation   │
          └──────────────┬────────────────┘
                         │
                Approved Shortlist
                         │
                         ▼
          ┌───────────────────────────────┐
          │ ROUND 2: PROTOTYPE / DEMO     │
          │ Code + Video + Browser Tests  │
          │ Human Evaluation              │
          └──────────────┬────────────────┘
                         │
                Approved Shortlist
                         │
                         ▼
          ┌───────────────────────────────┐
          │ ROUND 3: TECHNICAL REVIEW     │
          │ AST + Security + Architecture │
          │ Human Viva and Evaluation     │
          └──────────────┬────────────────┘
                         │
                Approved Finalists
                         │
                         ▼
          ┌───────────────────────────────┐
          │ ROUND 4: GRAND FINALE         │
          │ Complete Project Evaluation   │
          │ Live Demo + Human Judgment    │
          └──────────────┬────────────────┘
                         │
                 Final Score Engine
                         │
                  Human Approval
                         │
               Results and Leaderboard
                         │
          Feedback + Certificates + Awards
```

## Most important architectural change

Instead of building four separate judging engines, build **one reusable evaluation engine with round-specific configurations**.

| Component | PPT round | Prototype round | Technical round | Finale |
|---|:---:|:---:|:---:|:---:|
| Pitch analysis | ✓ | Optional | Optional | ✓ |
| Repository analysis | Optional | ✓ | ✓ | ✓ |
| Demo video analysis | Optional | ✓ | Optional | ✓ |
| Feature verification | Proposed claims | ✓ | ✓ | ✓ |
| Security analysis | — | Optional | ✓ | ✓ |
| Architecture analysis | Proposed | Basic | Detailed | Detailed |
| Originality analysis | Idea similarity | Optional | Code similarity | ✓ |
| Viva generation | Optional | Optional | ✓ | ✓ |
| Project evolution | Baseline | ✓ | ✓ | ✓ |
| Human evaluation | ✓ | ✓ | ✓ | ✓ |
| Qualification engine | ✓ | ✓ | ✓ | Final ranking |

This architecture allows NexusGate to manage college hackathons, national competitions, startup pitch competitions, research exhibitions and university-level innovation assessments without rewriting the evaluation engine for each competition.

**Note:** The round templates, evaluation rubrics and engineering requirements above are proposed NexusGate product specifications. They are separate from Code Relay's official judging rubric. The existing-project reuse restriction still requires organizer clarification before competition development.