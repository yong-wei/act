## MODIFIED Requirements

### Requirement: Supported white-box methods use server-side analysis
Arena official evaluation SHALL use server-side `ControlAnalysisResult` metrics from Rust `control-engine` for all supported white-box controller methods (`pid`, `serial-compensator`, `composite-compensation`, `mpc`, and `optimized-pid`) under protocol `analysis-whitebox-v2`.

#### Scenario: PID analysis evaluation
- **WHEN** a `pid` artifact is submitted to a supported white-box transfer-function task
- **THEN** official evaluation MUST build a `ControlAnalysisRequest`, compute a server-side `ControlAnalysisResult`, derive `closedLoopStable`, `controlEnergy` ($\int u^2\,dt$), comfort-band, and disturbance-envelope metrics from Rust, and store the evaluation under `analysis-whitebox-v2`

#### Scenario: Serial compensator analysis evaluation
- **WHEN** a `serial-compensator` artifact is submitted to a supported white-box transfer-function task
- **THEN** official evaluation MUST use the analysis-backed provider and MUST store the evaluation under `analysis-whitebox-v2`

#### Scenario: Composite, MPC, and optimized PID analysis evaluation
- **WHEN** a `composite-compensation`, `mpc`, or `optimized-pid` artifact is submitted to a white-box task
- **THEN** official evaluation MUST execute the real closed-loop Rust solver in `control-engine` via `ControlAnalysisRequest`
- **AND** it MUST derive official metrics from `ControlAnalysisResult` and store the evaluation under `analysis-whitebox-v2`

#### Scenario: Comfort band and robust disturbance metrics succeed from Rust analysis
- **WHEN** an evaluation targets `task-ship-roll-comfort` or `task-ship-roll-robust-disturbance`
- **THEN** Rust analysis MUST return deterministic `comfortBandPeak`, `hiddenScenarioWorst`, and `closedLoopStable` values
- **AND** the submission MUST NOT fail `analysis_metrics_available` solely due to missing TypeScript extraction

### Requirement: Unsupported white-box methods remain template evaluated
Arena official evaluation SHALL NOT use TypeScript heuristic metric estimation (`estimateMetrics`) or TypeScript Routh-Hurwitz (`isHurwitzStable`) for any supported white-box controller method (`pid`, `serial-compensator`, `composite-compensation`, `mpc`, `optimized-pid`); unmapped methods MUST reject cleanly rather than falling back to heuristic templates.

#### Scenario: MPC template remains isolated
- **WHEN** an `mpc` artifact is submitted to a white-box task
- **THEN** official evaluation MUST route it to the server-side Rust analysis provider under `analysis-whitebox-v2`
- **AND** it MUST NOT reuse any historical `template-whitebox-v1` heuristic estimate

#### Scenario: Composite compensation remains isolated
- **WHEN** a `composite-compensation` artifact is submitted to a white-box task
- **THEN** official evaluation MUST route it to the server-side Rust analysis provider under `analysis-whitebox-v2`
- **AND** it MUST NOT execute TypeScript `estimateMetrics` heuristics

### Requirement: Analysis evaluation is asynchronous and cache-safe
Arena official evaluation SHALL await analysis-backed computation and SHALL keep cached results isolated by artifact hash and protocol version (`analysis-whitebox-v2` isolated from `analysis-whitebox-v1` and `template-whitebox-v1`).

#### Scenario: Repeated analysis submission
- **WHEN** the same supported artifact is submitted twice under `analysis-whitebox-v2`
- **THEN** the second submission MAY reuse the existing `ArenaEvaluationRun` for the same task, artifact hash, and `analysis-whitebox-v2` protocol version
- **AND** any prior `analysis-whitebox-v1` or `template-whitebox-v1` evaluation MUST NOT satisfy a `v2` cache lookup
