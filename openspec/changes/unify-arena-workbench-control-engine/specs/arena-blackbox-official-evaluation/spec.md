## MODIFIED Requirements

### Requirement: Black-box official evaluation uses hidden scenario sets
Arena black-box official evaluation SHALL replay the submitted controller against a server-side hidden scenario set executed on the Rust `sixdof` vessel simulation kernel (through a generic black-box vessel adapter registry starting with `cruise-adora`) rather than executing a TypeScript Euler loop or simplified 2nd-order proxy.

#### Scenario: Official hidden scenario replay
- **WHEN** a student submits a valid `black-box-control` artifact for a black-box virtual simulation task
- **THEN** official evaluation MUST execute the controller across the configured hidden scenario set on the Rust `sixdof` vessel adapter via the server control-engine facade
- **AND** the official metrics MUST be computed from the Rust 6DOF hidden scenario traces
- **AND** the result MUST NOT reuse the student's public experiment traces or virtual preview traces

#### Scenario: Hidden scenario set records coarse identity
- **WHEN** an official black-box evaluation completes
- **THEN** the persisted evaluation result MUST identify the scenario set version used for scoring
- **AND** student-facing explanations MUST NOT expose hidden scenario parameters, vessel truth internals, or full trace data

### Requirement: Black-box official metrics are scenario-derived
The hidden official evaluator SHALL produce tracking error, worst-case deviation, true integral control energy ($\int u^2\,dt$), constraint violations, smoothness, identification fit, and disturbance recovery from Rust 6DOF scenario execution.

#### Scenario: Aggregate metric computation
- **WHEN** all hidden Rust 6DOF scenarios complete
- **THEN** the evaluator MUST aggregate scenario traces into the metric keys expected by the task metric profile
- **AND** hard constraints MUST be evaluated from those aggregate metrics

#### Scenario: Scenario failure invalidates ranking
- **WHEN** one or more hidden scenarios violate safety or execution constraints
- **THEN** the official result MUST fail the relevant hard constraint
- **AND** the submission MUST NOT enter official leaderboard rankings

### Requirement: Black-box official protocol is versioned separately from legacy estimates
Arena black-box official evaluation SHALL use `blackbox-official-v2` as the default official protocol version for black-box virtual simulation submissions.

#### Scenario: Evaluation cache separation
- **WHEN** an artifact has an existing cached `blackbox-v1` or `blackbox-official-v1` evaluation
- **THEN** a new official black-box submission MUST NOT reuse that legacy evaluation as a `blackbox-official-v2` result

#### Scenario: Protocol version persistence
- **WHEN** a `blackbox-official-v2` evaluation is persisted
- **THEN** the evaluation run MUST store the `blackbox-official-v2` protocol version
- **AND** associated submissions MUST reference that official evaluation run

## ADDED Requirements

### Requirement: Public black-box experiment sampling uses Rust sixdof truth
Production Arena public black-box experiment generation SHALL invoke the server Rust `sixdof` adapter (`FleetSimulation` with `cruise-adora` fin control and disturbance channel) rather than generating synthetic 2nd-order TypeScript data.

#### Scenario: Generating public identification dataset via Rust sixdof
- **WHEN** an authorized student runs a public black-box excitation experiment (PRBS, Chirp, or Step) on a supported vessel object
- **THEN** the backend service MUST execute the excitation signal against the Rust `sixdof` vessel adapter via the server control-engine facade
- **AND** the resulting trajectory MUST be persisted with deterministic `datasetHash` verification and budget enforcement
