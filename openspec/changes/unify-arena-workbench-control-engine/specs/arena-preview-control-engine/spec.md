## MODIFIED Requirements

### Requirement: Arena preview numerics run through supported client control-engine capabilities

Arena white-box real-time preview numerics SHALL execute through the compact browser control-engine facade (`control_analysis`) backed by Rust/WASM for all five supported white-box controller methods, while black-box cruise-roll virtual preview SHALL execute server-side through the Rust `sixdof` vessel adapter without executing a TypeScript Euler loop, simplified 2nd-order proxy, or numerical heuristic fallback.

#### Scenario: Black-box controller preview runs

- **WHEN** a student requests a supported black-box controller preview
- **THEN** the preview SHALL call the Rust `sixdof` vessel adapter through the server control-engine facade
- **AND** the resulting trace and summary SHALL carry the declared 6DOF protocol/runtime/model identity without leaking hidden truth parameters.

#### Scenario: White-box method lacks a Rust capability

- **WHEN** a white-box preview method outside the five supported Rust analysis methods (`pid`, `serial-compensator`, `composite-compensation`, `mpc`, `optimized-pid`) has no registered supported Rust capability
- **THEN** the preview SHALL return a controlled unsupported or unavailable state
- **AND** it SHALL NOT execute a TypeScript or template numerical substitute that implies official support.
