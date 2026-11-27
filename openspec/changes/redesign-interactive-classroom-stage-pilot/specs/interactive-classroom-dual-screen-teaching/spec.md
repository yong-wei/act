## Purpose

Defines the teacher dual-screen teaching workflow separating the clean classroom projection stage from the private presenter console across both same-machine extended displays and cross-device remote controllers, together with clicker navigation and real-time aggregated class telemetry.

## ADDED Requirements

### Requirement: Teacher session separates projection stage from private presenter console
An active Classroom 2.0 teacher session SHALL provide both a clean main projection stage for classroom display and a dedicated presenter console view for private instructor monitoring and control.

#### Scenario: Teacher uses same-machine dual screens
- **WHEN** an authorized teacher opens the presenter console from the projection window on a dual-monitor setup
- **THEN** the main projection window SHALL display only the clean 16:9 stage and teacher-triggered anonymized overlays
- **AND** the presenter console window SHALL synchronize current step and beat immediately and display next-beat/next-step preview, private speaker notes, live submission progress, named student details, and classroom controls.

#### Scenario: Teacher controls projection from a second device
- **WHEN** an authorized teacher opens the presenter console route on an iPad or phone authenticated for the same active session
- **THEN** advancing beats, changing steps, toggling overlays, starting timers, releasing activities, or revealing answers on the remote device SHALL synchronize to the main projection window and all connected student clients.

### Requirement: Private instructor data never leaks to projection defaults or student clients
Speaker notes, unreleased reference answers, and named student submission details SHALL remain restricted to authorized teacher views and SHALL NOT appear on default student payloads or default projection screens.

#### Scenario: Student requests session bundle or live stream
- **WHEN** a student or guest loads a Classroom 2.0 lesson or subscribes to live session updates
- **THEN** the server SHALL strip `speaker_notes`, teacher-only diagnostics, named roster answers, and unreleased reference answers from the response
- **AND** teacher-only console routes SHALL reject unauthorized or student actors.

### Requirement: Single-key clicker and keyboard shortcuts drive live pacing
The teacher projection stage and presenter console SHALL support presenter-clicker and keyboard navigation that advances beats before steps and triggers core classroom controls without scrolling.

#### Scenario: Teacher presses next on a slide clicker
- **WHEN** the teacher presses Right Arrow, PageDown, or Space during lecture
- **THEN** the stage SHALL advance to the next beat within the current step when remaining beats exist
- **AND** SHALL transition to the first beat of the next step when already on the final beat of the current step.

#### Scenario: Teacher invokes live classroom overlay shortcuts
- **WHEN** the teacher activates shortcut keys or console controls for QR join modal, blackout focus, synchronized countdown timer, anonymized statistics projection, step overview grid, fullscreen, or temporary drawing annotation
- **THEN** the main projection stage SHALL display or toggle the corresponding overlay without disrupting current step or beat state
- **AND** temporary stage annotations SHALL clear cleanly when transitioning to another step.

### Requirement: Teacher receives low-latency aggregated classroom telemetry and confusion pulses
The system SHALL stream coalesced classroom submission aggregations and real-time learner confusion pulses to the teacher console and optional anonymized projection overlays without polling delays or database write amplification.

#### Scenario: Students submit choices, hotspots, or tuning parameters during class
- **WHEN** students submit responses to an active step
- **THEN** the teacher console SHALL receive coalesced aggregated updates (option bar counts, hotspot coordinate heatmaps, or feasible-region parameter scatter points) within low-latency server push intervals, with automatic fallback to HTTP polling if streaming disconnects
- **AND** projecting statistics onto the main screen SHALL render anonymized class visualizations without exposing individual student names.

#### Scenario: Multiple students signal confusion on the current step
- **WHEN** students tap the real-time understanding/confusion pulse control during lecture
- **THEN** the system SHALL aggregate pulse counts through lightweight ephemeral session counters rather than creating durable submission records
- **AND** the presenter console SHALL surface a live classroom comprehension indicator alerting the teacher when confusion spikes on the active step.
