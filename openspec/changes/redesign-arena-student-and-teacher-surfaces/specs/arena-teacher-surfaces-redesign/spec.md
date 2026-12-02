# arena-teacher-surfaces-redesign Specification

## Purpose

Define structured teacher Arena configuration workflows, Chinese display localization replacing bare machine identifiers, publication status summary filtering, and differentiated lifecycle tones on publication reports.

## ADDED Requirements

### Requirement: Teacher Arena Config organizes setup into structured Chinese sections
`TeacherArenaConfig` SHALL organize challenge publication settings into distinct template/task, class/policy, and signal/constraint sections without duplicating `RoleWorkspaceShell` chrome, and SHALL display Chinese labels for task titles, controller methods, visibility scopes, and publication statuses.

#### Scenario: Teacher views allowed methods and published statuses
- **WHEN** `TeacherArenaConfig` renders allowed controller checkboxes and published challenge rows
- **THEN** it SHALL display localized Chinese labels rather than bare internal keys such as `serial-compensator` or `paused`.

### Requirement: Teacher Arena Config provides publication status summaries and filtering
`TeacherArenaConfig` SHALL render status summary counters (`全部发布`, `进行中`, `已暂停`, `已归档`) and filter tabs for managing existing publications alongside report links and lifecycle controls.

#### Scenario: Teacher filters published challenges by lifecycle status
- **WHEN** the teacher selects a status filter tab such as `已暂停`
- **THEN** the published challenges list SHALL show matching publications while preserving report navigation and lifecycle status actions.

### Requirement: Teacher publication report differentiates lifecycle badge tones
`ArenaPublicationReportPage` SHALL style publication lifecycle badges distinctly across `success`, `warning`, `neutral`, and `muted` tones while keeping all delivery actions, recovery boundaries, and permission checks intact.

#### Scenario: Publication report renders active or warning lifecycle state
- **WHEN** `ArenaPublicationReportPage` renders `report.lifecycle.tone`
- **THEN** `success`, `warning`, and `neutral`/`muted` tones SHALL resolve to visually distinct semantic badge classes.
