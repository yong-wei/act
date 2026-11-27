## Purpose

Defines the heterogeneous multi-device student classroom experience, teacher-paced anti-spoiler activity workflow, backward review synchronization, and automatic transition from finished live sessions into a read-only post-class replay and AI follow-up workspace.

## ADDED Requirements

### Requirement: Student classroom adapts layout by device viewport class
The student live classroom SHALL adapt presentation between wide desktop/tablet viewports and portrait mobile screens while staying synchronized to the teacher's active step and beat.

#### Scenario: Student joins on desktop or landscape tablet
- **WHEN** a student opens an active Classroom 2.0 session on a wide viewport (desktop or landscape tablet)
- **THEN** the workspace SHALL display the synchronized 16:9 stage alongside a collapsible companion rail offering tabs for the active task, deep-dive handout drawer, and contextual AI assistant/notes
- **AND** the workspace SHALL omit redundant platform headers and raw session identifier banners.

#### Scenario: Student joins on portrait mobile phone
- **WHEN** a student opens an active Classroom 2.0 session on a portrait mobile viewport
- **THEN** the workspace SHALL present a readable current-beat focus card tailored to portrait widths (with an option to view full 16:9 in landscape) and a one-tap understanding/confusion pulse control
- **AND** when the teacher releases an activity on the current step, an action sheet SHALL automatically surface with synchronized countdown and touch-friendly controls.

### Requirement: Live classroom activities follow teacher-paced anti-spoiler reveal
In an active teacher-led session, student activity submission SHALL preserve discussion integrity by withholding reference answers until teacher reveal while supporting immediate self-check in guest demo and post-class replay modes.

#### Scenario: Student submits an answer during an active live session
- **WHEN** a student submits a visual micro-interaction or objective response while the teacher has not yet revealed the reference answer
- **THEN** the system SHALL durably record the attempt under the canonical submission evidence contract and display a clear submitted/editable confirmation without revealing the reference answer
- **AND** once the teacher triggers answer reveal, the student view SHALL synchronize and highlight the student's submitted answer alongside the reference explanation.

#### Scenario: Guest or replay viewer completes an activity
- **WHEN** a user interacts in guest demo mode or post-class replay mode
- **THEN** the interface SHALL allow stepping through beats and checking reference explanations without creating active live-session submissions or altering closed session reports.

### Requirement: Students can review earlier taught steps without peeking ahead
Students in an active classroom SHALL remain synchronized to teacher progression by default while retaining safe backward review of already-taught steps.

#### Scenario: Student flips back to an earlier step during lecture
- **WHEN** a student navigates to a step earlier than the teacher's current step while open-browse is not enabled
- **THEN** the runtime SHALL allow viewing that earlier step and display a compact non-intrusive return control to jump immediately back to the teacher's live step and beat
- **AND** the runtime SHALL block navigating ahead of the teacher's current step unless the teacher explicitly enables open browsing.

### Requirement: Finished classrooms transition automatically into read-only replay mode
Ending a classroom session SHALL transition enrolled students seamlessly into a post-class replay and review workspace rather than locking them out with an invalid-session screen.

#### Scenario: Teacher ends the active classroom session
- **WHEN** a session reaches `FINISHED` status and an enrolled student remains on or revisits the classroom URL
- **THEN** the student view SHALL switch automatically into read-only replay mode providing access to all course steps, beat animations, the deep-dive handout drawer, the student's own durable submitted responses compared against reference explanations, personal confusion bookmarks, and contextual follow-up with the global AI assistant
- **AND** replay interactions SHALL NOT submit new active-session attempts or mutate the closed session's accepted submission watermark.
