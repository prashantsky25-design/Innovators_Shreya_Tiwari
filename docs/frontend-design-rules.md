Copy the following prompt into your AI coding agent. This specifically instructs it to build NexusGate with a distinctive, professionally designed interface rather than a generic AI-generated dashboard.

# NEXUSGATE 2.0 — FRONTEND DESIGN MASTER PROMPT

## 1. Primary objective

Redesign the entire existing NexusGate frontend into a premium, professionally engineered event and hackathon management platform.

The website must NOT look like a generic AI-generated application, an ordinary shadcn dashboard, or a collection of randomly assembled UI components.

Create a recognizable product identity with intentional typography, carefully composed layouts, meaningful interactions and role-specific user experiences.

The design should feel like it was created by an experienced product designer and frontend engineering team.

Preserve all existing functionality and integrate the proposed multi-round judging engine.

---

## 2. Design direction

### Primary theme: Neo-Brutalist Intelligence

Combine the following design philosophies:

- Editorial Neo-Brutalism.
- Swiss International Design.
- Contemporary Developer Platform Design.
- Industrial Minimalism.
- Modern Event Marketplace Design.
- Accessible Civic User Experience.

Use expressive editorial design on public-facing pages, accessible simplicity for students and precision-oriented technical interfaces for organizers and judges.

Do not apply heavy brutalism to every component. Use bold branding selectively while maintaining comfortable readability throughout the application.

### Design references

Study the design principles and interaction patterns of:

- https://linear.app/ — Navigation, typography and application structure.
- https://lu.ma/ — Event discovery and participation.
- https://railway.com/ — Visual workflows and infrastructure graphs.
- https://resend.com/ — Developer-focused branding.
- https://vercel.com/ — Technical interfaces.
- https://github.com/ — Source-code and evidence review.
- https://n8n.io/ — Interactive workflow builders.
- https://www.figma.com/ — Multi-panel creative workspaces.
- https://godly.website/ — Contemporary website design.
- https://www.awwwards.com/ — Editorial layouts and creative interactions.
- https://mobbin.com/ — Real-world product UX patterns.
- https://brutalistwebsites.com/ — Experimental typography and layouts.

Do not copy any single website. Extract useful design principles and create an original NexusGate visual identity.

---

## 3. Brand identity

Product name: NEXUSGATE

Brand positioning:

The infrastructure for the next generation of innovators.

Secondary messaging:

Discover. Participate. Build. Get recognized.

Technical platform messaging:

Evidence, not claims. Human-approved decisions.

The brand should communicate innovation, fairness, engineering intelligence, trust and accessibility.

---

## 4. Color system

Use a restrained monochromatic palette with electric lime as the primary brand accent.

### Light theme

| Token | Color |
|---|---|
| Primary background | #F4F3ED |
| Primary text | #141414 |
| Primary accent | #D4F54A |
| Surface | #FFFFFF |
| Secondary surface | #E5E5DF |
| Border | #D5D5CF |
| Secondary text | #666666 |
| Attention | #F25C38 |
| Success | #216E45 |
| Error | #B42318 |

### Dark theme

| Token | Color |
|---|---|
| Primary background | #101010 |
| Primary surface | #181818 |
| Secondary surface | #202020 |
| Primary text | #F4F3ED |
| Secondary text | #A3A3A3 |
| Border | #333333 |
| Primary accent | #D4F54A |
| Attention | #FF805C |
| Success | #82D9A0 |
| Error | #FF7474 |

### Color usage rules

- Use approximately 70% neutral colors.
- Use approximately 20% contrasting surfaces.
- Use approximately 10% accent colors.
- Reserve electric lime for primary actions, selected elements and important branding.
- Use black text on lime backgrounds.
- Do not make every component lime.
- Do not use unnecessary gradients.
- Ensure accessible contrast for every text and control.
- Never communicate important statuses using color alone.

Implement colors using centralized CSS design tokens.

---

## 5. Typography

Typography must be a major part of the visual identity.

| Font | Purpose |
|---|---|
| Space Grotesk | Editorial headings and brand typography |
| Manrope | Interface text, navigation and forms |
| IBM Plex Mono | Code, metrics, scores and technical identifiers |
| Noto Sans script-specific fonts | Hindi, Marathi and Odia |

### Typography scale

| Element | Desktop size |
|---|---|
| Landing hero | 80–112px |
| Major editorial headings | 48–64px |
| Page titles | 32–40px |
| Section titles | 24–28px |
| Component headings | 18–20px |
| Body | 15–16px |
| Technical labels | 12–13px |
| Large analytical metrics | 36–48px |

Use responsive typography with CSS clamp().

Reduce sizes appropriately on mobile.

Avoid excessive uppercase text. Reserve uppercase typography for short labels, technical identifiers and editorial section markers.

Maintain strong visual hierarchy through font size, weight, spacing and alignment rather than decorative backgrounds.

---

## 6. Layout system

Use an intentional Swiss-inspired grid.

- Desktop: 12-column grid.
- Tablet: 8-column grid.
- Mobile: 4-column grid.
- Public page content width: approximately 1440px.
- Technical workspaces: full available width.
- Desktop outer margins: 32–64px.
- Mobile outer margins: 16–20px.
- Use a consistent 4px or 8px spacing system.

### Borders and corners

- Primary buttons: 2–4px radius.
- Inputs: 4px radius.
- Technical panels: 2–4px radius.
- Cards: 0–6px radius.
- Public editorial sections: sharp rectangular boundaries.
- Standard borders: 1px.
- Selected editorial components may use stronger borders.

Use solid surfaces and divider lines instead of placing every section inside a separate rounded card.

Use shadows sparingly.

---

## 7. Strict anti-AI-generated design rules

Do not use:

- Generic purple and blue gradients.
- Glassmorphism throughout the application.
- Neon glowing borders.
- Oversized rounded cards.
- Floating AI robot illustrations.
- Random abstract 3D objects.
- Generic AI sparkle icons.
- Excessive pill-shaped components.
- Decorative bento grids everywhere.
- Repetitive three-card feature sections.
- Every metric inside a separate rounded card.
- Excessive badges and tags.
- Fake charts.
- Random decorative icons.
- Huge empty hero sections.
- Repeated centered headings across every page.
- Unnecessary floating elements.
- Generic stock illustrations.
- Excessive shadows.
- Continuous decorative animations.
- Default shadcn/ui dashboard layouts.
- Placeholder text in production interfaces.
- Excessive use of the same layout across different pages.

Do not make the application look like a template with a changed color palette.

Instead:

- Use asymmetric editorial layouts where appropriate.
- Establish strong alignment and visual rhythm.
- Use typography as a design element.
- Create meaningful visualizations from actual application data.
- Design page layouts around user tasks.
- Use authentic event photography and organizer-provided posters.
- Develop custom components for NexusGate's unique workflows.
- Give every page a clear visual focal point.
- Ensure there is a reason for every visual element.

---

# PAGE-SPECIFIC DESIGN REQUIREMENTS

## 8. Public landing page

Design style: Editorial Neo-Brutalism.

Create a visually distinctive landing page with a strong first impression.

### Navigation

Include:

- NexusGate wordmark.
- Explore.
- Events.
- Hackathons.
- Institutions.
- Host an event.
- Language selector.
- Sign in.

Use a clean horizontal navigation bar with strong typography and a thin bottom divider.

### Hero section

Use an asymmetric two-column composition.

Left side:

A large editorial headline:

THE INFRASTRUCTURE FOR THE NEXT GENERATION OF INNOVATORS.

Supporting description:

Discover opportunities, participate in events, build meaningful projects and receive transparent evaluations.

Primary action:

Explore opportunities.

Secondary action:

Host an event.

Right side:

Create a custom interactive innovation network visualization connecting:

- Students.
- Institutions.
- Events.
- Hackathons.
- AI evaluation.
- Human judges.
- Verified credentials.

Do not use a generic AI-generated illustration.

The visualization should help explain the product.

### Additional sections

- Featured opportunities.
- Upcoming events and hackathons.
- Event-management capabilities.
- Intelligent judging capabilities.
- How NexusGate works.
- Inclusive participation.
- Verified access and certificates.
- Institution and organizer benefits.
- Final call to action.
- Editorial footer.

Use varying section compositions rather than repeating identical card layouts.

---

## 9. Event and hackathon discovery

Design style: Premium editorial event marketplace.

Take inspiration from Luma.

Include:

- Prominent event posters.
- Large calendar dates.
- Featured opportunities.
- Chronological event listings.
- Horizontal filter toolbar.
- Search.
- Event type filters.
- Online and offline filters.
- Location filters.
- Registration fee filters.
- Accessibility indicators.
- Eligibility information.

Provide four discovery modes:

1. Visual poster-based discovery.
2. Lightweight list.
3. Calendar.
4. Map.

The lightweight view must work effectively on slow internet connections.

Event cards should prioritize real event imagery, event title, date, organizer and registration status.

Avoid displaying every detail as a colored badge.

---

## 10. Event details page

Create an editorial event presentation.

Include:

- Event cover.
- Event name.
- Organizer.
- Date and time.
- Venue.
- Event description.
- Schedule.
- Speakers.
- Registration requirements.
- Accessibility details.
- Registration button.
- Certificate eligibility.
- Event gallery.

Use a sticky registration panel on desktop.

Mobile should use a persistent bottom registration action when appropriate.

Ordinary events must not display hackathon judging interfaces.

---

## 11. Hackathon details page

Create a dedicated competition presentation.

Include:

- Hackathon branding.
- Organizer.
- Prize pool.
- Eligibility.
- Team size.
- Registration deadline.
- Tracks.
- Problem statements.
- Competition rounds.
- Evaluation criteria.
- Submission requirements.
- Rules.
- FAQs.
- Registration and team actions.

The competition timeline should support any number of rounds.

Use a visually recognizable progression system with numbered stages and connected lines.

Do not hardcode three or four rounds.

---

## 12. Student dashboard

Design style: Accessible contemporary minimalism.

The student dashboard should feel simple and welcoming.

Avoid overwhelming students with administrative metrics.

Prioritize:

- Active opportunities.
- Upcoming deadlines.
- Current competition round.
- Next required action.
- Saved drafts.
- Registered events.
- Digital tickets.
- Certificates.
- Feedback.
- Rewards.

The primary dashboard question should be:

What should I do next?

Include persistent access to:

- Language preferences.
- Accessibility settings.
- Faculty assistance.
- Offline synchronization status.
- Privacy controls.

Use plain language rather than unnecessary technical terminology.

---

## 13. Hackathon participant workspace

Design style: Competition Command Center.

Each hackathon should have its own dedicated workspace.

At the top, show:

- Competition identity.
- Project name.
- Team information.
- Current round.
- Qualification status.
- Upcoming deadline.

### Signature component: Competition Track

Create a horizontal interactive progression timeline.

Example:

01 — PPT Screening — Qualified.

02 — Prototype — Active.

03 — Technical Review — Locked.

04 — Grand Finale — Locked.

Each stage must display:

- Round name.
- Status.
- Submission requirements.
- Deadline.
- Evaluation outcome.
- Available actions.

Selecting an accessible round opens its dedicated workspace.

### Current round workspace

Use a main content area and contextual checklist panel.

Include:

- Round instructions.
- Round-specific submission fields.
- Required artifacts.
- Upload progress.
- Draft status.
- Deadline.
- Rubric.
- Team activity.
- Clarification requests.

Dynamically change the interface according to the organizer's round configuration.

---

## 14. Project submission experience

Use a guided, progressive submission wizard.

Do not create one excessively long form.

Suggested structure:

1. Project information.
2. Problem and solution.
3. Supporting artifacts.
4. Privacy and consent.
5. Review and submit.

Support:

- Local draft saving.
- Voice input.
- Regional-language text.
- Translation confirmation.
- File upload progress.
- Resumable uploads where supported.
- Validation.
- Submission confirmation.
- Offline recovery.

Clearly distinguish:

- Saved locally.
- Waiting to synchronize.
- Uploading.
- Submitted successfully.
- Requires attention.

Never show successful submission before server acknowledgment.

---

## 15. Organizer dashboard

Design style: Industrial Operational Control Room.

Use a structured, data-first layout.

The organizer dashboard should include:

- Event switcher.
- Event overview.
- Registration statistics.
- Attendance.
- Active competitions.
- Competition rounds.
- Evaluation progress.
- Pending human reviews.
- Operational failures.
- Certificates.
- AI Decision Center.
- Recent activity.

Display primary metrics in a single horizontal analytical band rather than four unrelated cards.

Use tables, lists, timelines and progress diagrams.

Prioritize actionable information.

Every displayed metric must come from actual backend data.

---

## 16. Visual Hackathon Round Builder

Design style: Railway × n8n-inspired workflow canvas.

Build a visual competition configuration workspace using React Flow.

### Layout

Left panel:

Available round templates and artifact types.

Center:

Interactive competition workflow.

Right panel:

Configuration inspector.

### Round nodes

Support:

- Idea screening.
- PPT evaluation.
- Prototype evaluation.
- Demo video.
- Technical review.
- Live demonstration.
- Viva.
- Grand finale.
- Custom rounds.

Each node should display:

- Round number.
- Name.
- Submission type.
- Human judge requirement.
- Enabled AI modules.
- Qualification method.
- Current configuration status.

Clicking a node opens configuration options.

### Configuration inspector

Include:

- General settings.
- Dates.
- Submission requirements.
- AI analysis modules.
- Evaluation rubric.
- Judge assignments.
- Qualification policy.
- Result publication settings.

Support adding, editing, duplicating and reordering rounds before configuration is locked.

Customize React Flow nodes, edges, controls and canvas styling.

Do not use the default React Flow appearance unchanged.

Provide an accessible list-based alternative to the visual workflow canvas.

---

## 17. Rubric editor

Create a precise spreadsheet-like editing experience.

Include:

- Evaluation criteria.
- Criterion descriptions.
- Weight.
- Maximum marks.
- Scoring anchors.
- AI recommendation configuration.
- Human evaluation requirements.

Show the total weight clearly.

Prevent invalid configurations.

Support rubric locking and version history.

Use inline editing and a clear save or publish workflow.

Official AI contribution must remain advisory by default.

---

## 18. AI Evaluation Intelligence Lab

Design style: Premium dark developer workspace.

This should be one of NexusGate's most recognizable interfaces.

Use:

- Carbon-black background.
- Thin neutral borders.
- Restrained electric-lime indicators.
- Technical monospace typography.
- Structured execution logs.
- Interactive pipeline visualization.

### Main sections

Top:

Event, round, submission and evaluation-run selectors.

Summary:

Queued, running, completed, failed and pending-review counts.

Center:

Actual evaluation workflow.

Bottom:

Execution logs, findings and job status.

### Dynamic evaluation graph

PPT round:

Submission validation → Presentation analysis → Claim extraction → Feasibility analysis → Human review.

Prototype round:

Repository analysis + Demo video analysis + Browser inspection → Feature verification → Evidence report → Human review.

Technical round:

AST analysis + Architecture analysis + Security analysis + Originality analysis → Technical findings → Viva → Human review.

Final round:

Complete project analysis → Previous-round comparison → Evidence report → Human evaluation → Approval.

Do not show all analysis agents for every round.

The graph must reflect the actual configured execution pipeline.

Use real backend job events.

Do not simulate processing with fake timers or fabricated logs.

---

## 19. Evidence Graph

Create a signature interactive feature for NexusGate.

The Evidence Graph visually connects:

Project claims → Supporting artifacts → Technical findings → Human confirmation.

Example:

Claim: Offline synchronization.

Supporting evidence:

- Source-code function.
- Relevant test.
- Demo video timestamp.
- Browser test result.
- Human demonstration observation.

Final status:

Verified, partially verified, unverified or manual review required.

Users should be able to inspect individual nodes.

Clicking an evidence node should open:

- Source-code reference.
- Document section.
- Relevant video timestamp.
- Screenshot.
- Test output.
- Verification explanation.
- Confidence.
- Human review history.

Use meaningful graph layouts.

Provide a searchable evidence table as an accessible alternative.

---

## 20. Human judging Review Studio

Design style: GitHub × VS Code × Figma.

Build a professional three-panel review workspace.

### Left panel

- Assigned submissions.
- Artifact navigation.
- Repository tree.
- Project claims.
- Evidence categories.
- Round history.

### Center panel

Dynamically display:

- PPT/PDF viewer.
- Source-code viewer.
- Video player.
- Prototype screenshots.
- Architecture diagram.
- Evidence graph.
- Technical findings.

### Right panel

- Round-specific rubric.
- Criterion scores.
- Judge notes.
- Clarification requests.
- Human corrections.
- Viva questions.
- Review actions.

Panels should be resizable and collapsible.

Support focused full-screen artifact inspection.

### Independent judging requirement

Initially hide AI scores and interpretive recommendations.

Allow the judge to complete an independent assessment.

After the initial assessment is recorded, reveal AI findings.

Allow human correction and evidence attachment.

Clearly distinguish:

- AI recommendation.
- Independent human score.
- Revised human score.
- Official approved score.

Never visually present an AI recommendation as an official result.

---

## 21. PPT judging workspace

Create a specialized presentation review interface.

Left:

Slide thumbnails.

Center:

Large presentation viewer.

Right:

Round-specific idea and feasibility rubric.

After independent scoring, display:

- Slide-level AI observations.
- Problem-solution analysis.
- Feasibility concerns.
- Proposed feature claims.
- Supporting slide references.
- Recommended questions.

Do not display repository or browser analysis sections unless configured for the round.

---

## 22. Demo and prototype judging workspace

Create a video-oriented evaluation interface.

Include:

- Video player.
- Transcript.
- Timestamp-based observations.
- Detected demonstration moments.
- Feature verification.
- Repository evidence.
- Prototype inspection screenshots.
- Human review controls.

Clicking an observation should navigate to the relevant video timestamp.

Distinguish recorded demonstration evidence from independently executed runtime tests.

---

## 23. Technical judging workspace

Create a developer-oriented investigation interface.

Include:

- Repository file tree.
- Syntax-highlighted source code.
- Exact line references.
- Architecture dependency graph.
- API endpoint inventory.
- Database model findings.
- Code complexity metrics.
- Security findings.
- Similarity observations.
- Automated test results.
- Viva questions.

Use Monaco Editor or an appropriate lightweight code viewer.

Do not infer technical quality solely from repository size or code quantity.

---

## 24. Grand finale workspace

Combine the applicable evaluation tools.

Include:

- Final presentation.
- Complete implementation.
- Live demonstration notes.
- Technical analysis.
- Previous-round findings.
- Project evolution.
- Human scoring.
- Judge disagreements.
- Final approval.

The workspace should prioritize a holistic human-reviewed assessment.

---

## 25. Project Evolution

Create an interactive timeline showing project progress across rounds.

Example:

PPT round: Eight features proposed.

Prototype round: Five features verified.

Technical round: Seven features verified.

Finale: Human-approved implementation.

Include:

- Feature-by-feature changes.
- Repository versions.
- Improvements.
- Resolved findings.
- Judge feedback.
- Updated architecture.
- Clarification history.

Use a timeline combined with a comparison table.

Do not treat legitimate project pivots as automatic failures.

---

## 26. Human-AI reconciliation

Create a dedicated comparison workspace.

Display:

- Original AI findings.
- Supporting evidence.
- Individual judge scores.
- Score differences.
- Human corrections.
- Clarification responses.
- Dispute status.

Allow authorized reviewers to:

- Confirm findings.
- Correct findings.
- Attach new evidence.
- Request clarification.
- Escalate disagreements.
- Approve decisions.

Preserve the complete history.

---

## 27. Qualification and results

Use a professional competition ranking interface.

Include:

- Round-specific scores.
- Track filtering.
- Provisional rankings.
- Qualification cutoff.
- Waitlisted teams.
- Pending disputes.
- Approval status.

Visually distinguish provisional and published results.

Require authorized human approval before publication.

Participants must not see unpublished rankings.

---

## 28. General event operations

Maintain a separate interface for ordinary events.

Include:

- Event readiness.
- Registration management.
- Verified QR tickets.
- Attendance monitoring.
- Entry verification.
- Duplicate check-in alerts.
- AI Decision Center.
- Certificate approvals.
- Sponsor branding.
- EventCoins and rewards.
- Event gallery.
- Operational reports.

Do not force general event organizers to navigate through hackathon judging features.

---

## 29. Digital ticket design

Create a distinctive institutional event pass.

Use:

- Bold event typography.
- Organizer-provided branding.
- Participant information.
- Signed QR credential.
- Ticket identifier.
- Event date.
- Venue.
- Entry status.

The mobile ticket should be immediately accessible.

The QR scanner interface must provide prominent feedback for:

- Valid ticket.
- Duplicate entry.
- Invalid ticket.
- Expired ticket.
- Verification unavailable.

Always include understandable text alongside status colors.

---

## 30. Certificate Studio

Design a simplified creative editor inspired by Figma and Canva.

Left panel:

Certificate templates.

Center:

Live certificate canvas.

Right panel:

Customization controls.

Support:

- Institution branding.
- Sponsor logos.
- Typography.
- Colors.
- Participant placeholders.
- Event information.
- Signatures.
- Verification QR.
- AI design assistance.
- Preview.
- Approval.
- Batch issuance.

Clearly distinguish drafts from approved certificate designs.

Do not issue certificates without the required authorization.

---

## 31. Final educational reports

Design style: Swiss Editorial.

Reports should look like professionally designed assessment documents.

Include:

- Project identity.
- Human-approved score.
- Qualification result.
- Criterion breakdown.
- Verified strengths.
- Technical gaps.
- Previous-round progress.
- Approved feedback.
- Recommended improvements.
- Review options.

Support downloadable PDFs and regional-language feedback.

Avoid displaying confidential judge notes.

---

## 32. Privacy and consent interface

Design style: Accessible Civic UI.

Use plain language.

Clearly explain:

- What information is collected.
- Why it is needed.
- Who can access it.
- Which AI processing is optional.
- How consent can be withdrawn.
- How faculty assistance is authorized.

Include:

- Consent controls.
- Permission history.
- Access history.
- Privacy requests.
- Data retention information.

Consent controls must affect backend authorization and processing.

---

# INTERACTION AND MOTION DESIGN

## 33. Animation principles

Use animations to explain state changes and guide attention.

Recommended duration: 120–250ms for ordinary interactions.

Use longer transitions only for meaningful editorial experiences.

### Appropriate animations

- Page transitions.
- Sidebar expansion.
- Round progression.
- Workflow node execution states.
- Evidence selection.
- Actual upload progress.
- Synchronization confirmation.
- Modal transitions.
- QR verification.
- Interactive graph navigation.

### Avoid

- Continuous background movement.
- Excessive scroll-triggered effects.
- Every element animating on page load.
- Floating cards.
- Cursor trails.
- Decorative particles.
- Fake progress animations.
- Slow transitions that block user actions.

Support prefers-reduced-motion.

---

## 34. Accessibility requirements

Target WCAG 2.2 AA accessibility practices.

Implement:

- Semantic HTML.
- Keyboard navigation.
- Accessible dialogs.
- Clear focus indicators.
- Screen-reader labels.
- Appropriate contrast.
- Accessible form validation.
- Touch-friendly controls.
- Reduced-motion settings.
- Regional-language font support.
- Text alternatives for meaningful illustrations.
- Accessible alternatives for graphs and workflow canvases.

Do not sacrifice accessibility for visual aesthetics.

---

## 35. Responsive behavior

Design mobile layouts independently.

Mobile student experience should prioritize:

- Opportunity discovery.
- Registration.
- Submission.
- Deadlines.
- QR tickets.
- Qualification status.
- Feedback.
- Privacy.

Use bottom navigation where appropriate.

Technical workspaces should adapt using collapsible panels, tabs and full-screen viewers.

Do not simply shrink a desktop dashboard.

Prevent horizontal page overflow.

---

## 36. Performance requirements

The platform targets users with limited connectivity.

Implement:

- Route-level code splitting.
- Lazy-loaded technical editors.
- Lazy-loaded graphs.
- Optimized event images.
- Responsive image sizes.
- Compressed assets.
- Font subsetting where practical.
- Cached public listings.
- Offline drafts.
- Lightweight list views.
- Efficient API requests.

Do not load Monaco Editor, React Flow or heavy visualization libraries on basic student pages unless required.

The initial experience must remain usable on low-end mobile devices.

---

# FRONTEND ENGINEERING

## 37. Recommended technology stack

Retain the existing React, Vite and TypeScript architecture.

Use where appropriate:

- Tailwind CSS.
- Radix UI.
- Customized shadcn/ui.
- TanStack Query.
- TanStack Table.
- React Hook Form.
- Zod.
- React Flow.
- Monaco Editor.
- PDF.js.
- Recharts or Apache ECharts.
- Motion.
- Lucide.
- i18next.
- Dexie.js.
- Workbox.
- Storybook.
- axe-core.

Inspect existing dependencies before adding packages.

Do not install every library unnecessarily.

---

## 38. Design system architecture

Create reusable, centralized design foundations.

Suggested organization:

design-system/
    tokens.css
    typography.css
    themes.css
    layout.css
    motion.css

components/
    ui/
    forms/
    navigation/
    tables/
    workflows/
    evidence/
    tickets/
    reports/
    feedback/

layouts/
    PublicLayout
    StudentLayout
    OrganizerLayout
    JudgeLayout
    FacultyLayout
    AdminLayout

Build custom NexusGate components:

- CompetitionTrack.
- RoundNode.
- EvaluationPipeline.
- EvidenceGraph.
- EvidenceInspector.
- JudgeReviewPanel.
- ProjectEvolutionTimeline.
- DigitalEventPass.
- CertificateCanvas.
- OfflineSyncDock.
- ConsentLedger.
- QualificationTable.
- HumanApprovalQueue.

Do not recreate the same component independently across multiple pages.

---

## 39. Required interface states

Every page and component must handle:

- Loading.
- Empty.
- Success.
- Error.
- Offline.
- Unauthorized.
- Permission restricted.
- Partial data.
- Pending approval.
- Retry available.
- Disabled.
- Completed.

Use meaningful messages and recovery actions.

Avoid blank pages and generic error messages.

---

## 40. Development process

Before implementation:

1. Audit all existing frontend routes and components.
2. Identify working features that must be preserved.
3. Establish centralized design tokens.
4. Build foundational components.
5. Establish role-specific layouts.
6. Implement the public-facing redesign.
7. Redesign the student experience.
8. Build the organizer workspace.
9. Implement the multi-round competition interfaces.
10. Build the AI Intelligence Lab.
11. Implement the Human Review Studio.
12. Integrate event operations and certificates.
13. Test responsiveness.
14. Test accessibility.
15. Verify existing functionality.
16. Review visual consistency.

Do not redesign the entire application blindly without understanding the existing backend.

---

## 41. Visual quality verification

After implementing each major page:

- Open the actual page in a browser.
- Inspect at desktop, tablet and mobile widths.
- Check typography hierarchy.
- Check alignment and spacing.
- Check contrast.
- Inspect empty and error states.
- Inspect overflowing content.
- Verify interactions.
- Verify actual backend integration.
- Capture screenshots.
- Compare the result with the chosen design principles.

Ask these questions:

Does the page have a clear purpose?

Is there an obvious primary action?

Is the layout intentionally designed?

Does it look different from a generic AI-generated dashboard?

Is the information hierarchy understandable?

Are the visual elements meaningful?

Does the interface remain usable with real data?

If the answer is no, revise the design before proceeding.

---

## 42. Final non-negotiable requirements

The finished NexusGate application must:

- Preserve the complete event management platform.
- Preserve verified QR access and attendance.
- Preserve certificates and participant rewards.
- Support configurable multi-round hackathons.
- Support PPT, demo, technical and final judging.
- Include an evidence-backed AI evaluation engine.
- Maintain mandatory human oversight.
- Address all six AI for Bharat design pillars.
- Support accessible and low-bandwidth participation.
- Maintain real backend integration.
- Use original, coherent product design.
- Avoid fake analytics and fabricated functionality.
- Remain visually distinctive and professionally engineered.

Do not treat the redesign as simply changing colors and replacing buttons.

Redesign the complete user experience around the actual purpose of every page.

The final product should feel like a premium event platform combined with an advanced developer intelligence system.

Public experience: expressive and memorable.

Student experience: accessible and welcoming.

Organizer experience: efficient and operational.

Judge experience: technical, precise and evidence-driven.

One product. One coherent visual identity. Multiple purpose-built experiences.

## Recommended design combination

| Area | Inspiration |
|---|---|
| Landing page | Resend + Editorial Neo-Brutalism |
| Event discovery | Luma |
| Student participation | Accessible minimalism |
| Organizer dashboard | Linear |
| Round Builder | Railway + n8n |
| AI Intelligence Lab | Developer infrastructure platforms |
| Evidence explorer | GitHub + interactive knowledge graphs |
| Human judging | VS Code + Figma |
| Certificate Studio | Canva |
| Reports | Swiss Editorial Design |

**One important instruction:** Tell your coding AI to inspect actual browser screenshots after implementing every major page. Giving an AI a color palette and design description alone will not guarantee good design. Iterative visual inspection, real data and custom layouts are what will make NexusGate feel professionally designed.