## ADDED Requirements

### Requirement: Authenticated users persist workbench state per scope
The platform SHALL persist per-user Control Workbench state keyed by `(userId, scopeKey)` in PostgreSQL using `ControlWorkbenchState`, storing active preset, selected object/task/level identity, panel layout configuration, controller parameter draft, and run summary metadata.

#### Scenario: Save and restore workbench state across devices
- **WHEN** an authenticated user saves workbench state via `PUT /api/control-workbench/state` and later queries `GET /api/control-workbench/state?scopeKey=...`
- **THEN** the API MUST persist and return the user's latest draft, active preset, and layout configuration bound strictly to `session.user.id`

#### Scenario: Unauthenticated workbench state request fails closed
- **WHEN** an unauthenticated caller requests `GET` or `PUT /api/control-workbench/state`
- **THEN** the API MUST return HTTP `401` without reading or mutating any persisted state

### Requirement: Users manage named workbench snapshots securely
Authenticated users SHALL be able to list, create, update, and delete named `ControlWorkbenchSnapshot` records owned by their account via `/api/control-workbench/snapshots` and `/api/control-workbench/snapshots/[snapshotId]`.

#### Scenario: Create and list snapshots
- **WHEN** an authenticated user submits valid snapshot parameters and comparison metrics to `POST /api/control-workbench/snapshots`
- **THEN** the server MUST create the snapshot bound to `session.user.id` and include it in subsequent `GET /api/control-workbench/snapshots` responses

#### Scenario: Cross-user snapshot access is rejected
- **WHEN** user A attempts to update (`PATCH`) or delete (`DELETE`) a `ControlWorkbenchSnapshot` owned by user B
- **THEN** the server MUST reject the operation with HTTP `403` or `404` and MUST NOT modify or reveal user B's snapshot
