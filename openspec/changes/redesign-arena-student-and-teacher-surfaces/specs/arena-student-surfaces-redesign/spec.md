# arena-student-surfaces-redesign Specification

## Purpose

Define the redesigned Arena Student Hall progressive filtering UX, Challenge Detail engineering hierarchy with desensitized in-situ Konling AI entry, and explicit read-only toggling between active and legacy archived evaluation leaderboards.

## ADDED Requirements

### Requirement: Arena Hall supports progressive quick filtering and capability map toggling
`ArenaHall` SHALL keep all challenge discovery filters accessible while providing training-stage and visibility quick-filter pills, active filter reset, and interactive capability-coverage cards without exposing internal machine identifiers or hidden test metadata.

#### Scenario: Student filters and resets challenges from the Arena Hall
- **WHEN** a student clicks a training-stage pill, visibility pill, or right-rail capability card in `ArenaHall`
- **THEN** the challenge list SHALL filter accordingly and indicate the active filter count with a one-click reset action.

### Requirement: Challenge Detail offers desensitized in-situ Konling AI context
`ChallengeDetail` SHALL mount an optional `ArenaChallengeKonlingButton` synced with public challenge metadata (`task.title`, `task.goal`, public/black-box visibility, allowed methods) and SHALL never disclose hidden black-box plant parameters or hidden official scenarios.

#### Scenario: Challenge Detail renders with or without GlobalAIProvider
- **WHEN** `ChallengeDetail` renders in SSR or unit tests without `GlobalAIProvider`
- **THEN** `ArenaChallengeKonlingButton` SHALL render safely without throwing and keep official submission routes inside Control Workbench only.

### Requirement: Challenge Leaderboard Browser keeps legacy protocol archives opt-in and isolated
`ChallengeLeaderboardBrowser` SHALL display active official protocol rankings by default and, only when visible legacy-protocol records exist, MAY allow an explicit read-only toggle (`data-arena-legacy-leaderboard-toggle="true"`) accompanied by an archival notice banner.

#### Scenario: Student inspects archived legacy protocol submissions
- **WHEN** a student clicks the legacy archive toggle in `ChallengeLeaderboardBrowser`
- **THEN** the view SHALL switch between `browser` and `legacyBrowser` with a non-official archival notice while respecting all publication leaderboard hiding policies.
