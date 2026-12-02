## MODIFIED Requirements

### Requirement: Current leaderboards exclude legacy protocols by default
Arena submission listing SHALL return only submissions whose evaluation protocol matches the current expected v2 official protocol (`analysis-whitebox-v2` for white-box tasks and `blackbox-official-v2` for black-box tasks) unless the caller explicitly opts into legacy protocol inclusion.

#### Scenario: Default listing
- **WHEN** submissions are listed for an Arena task without `includeLegacyProtocols`
- **THEN** rows evaluated under legacy protocols (`whitebox-v1`, `template-whitebox-v1`, `analysis-whitebox-v1`, `blackbox-v1`, `blackbox-official-v1`) MUST be excluded from the returned leaderboard records

#### Scenario: Explicit legacy listing
- **WHEN** submissions are listed with `includeLegacyProtocols: true`
- **THEN** rows evaluated under v1 legacy protocols MAY be returned together with current `v2` protocol rows
