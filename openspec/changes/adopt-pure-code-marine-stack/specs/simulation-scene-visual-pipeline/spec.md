## MODIFIED Requirements

### Requirement: Progressive scene loading with compressed models
Simulation scenes SHALL render the pure-code ocean, atmospheric sky, clouds, and world scenery immediately on mount and SHALL dynamically import only the active ship's pure-code runtime ESM module on the client with quality-tier detail and shadow scaling (`high`, `medium`, `low`). Scene loading MUST NOT fetch `.glb`, Draco/meshopt decoders, external texture bitmaps, or separate demo bundles, while preserving visible loading status and the immutable numerical simulation drive chain.

#### Scenario: Student opens a simulation route on a slow network
- **WHEN** a simulation detail route loads
- **THEN** the pure-code water, atmospheric sky, clouds, and scenery SHALL render before the active ship module completes asynchronous import
- **AND** model loading SHALL expose visible progress instead of a silent blank canvas and zero `.glb` or `.webp` bitmaps SHALL be fetched

#### Scenario: Quality tier selects a versioned ship LOD
- **WHEN** the active pure-code ship package mounts at `high`, `medium`, or `low` quality tier
- **THEN** the shared scene pipeline SHALL apply the corresponding coating resolution, shadow-casting mask, and detail budget to the active ship
- **AND** the loader SHALL NOT eagerly import unrelated vessels or separate demo bundles

#### Scenario: Automatic quality degradation changes LOD
- **WHEN** sustained frame time causes the scene to degrade to a lower quality tier
- **THEN** the pure-code assembly SHALL dynamically scale down shadow/detail/post-processing budgets in place without network re-fetching
- **AND** simulation state, ship world transform, camera state, and learner progress SHALL remain unchanged

### Requirement: Versioned model fallback is handled by the shared loader
A single shared pure-code ship loader SHALL handle per-ship dynamic module import, assembly construction, quality-tier configuration, isolated error reporting, and full GPU resource disposal. Experiment-specific scene code MUST NOT implement a second independent GLB retry or candidate fallback state machine.

#### Scenario: Selected LOD fails after a working model is visible
- **WHEN** a quality-tier reconfiguration or pure-code reload encounters an error while a ship assembly is already mounted
- **THEN** the currently visible assembly SHALL remain undisturbed and the shared loader SHALL isolate and report the error cleanly without breaking the simulation

### Requirement: Model scene cloning preserves skinned bindings
Pure-code vessel consumers SHALL instantiate isolated `PureCodeShipAssembly` instances directly from the per-ship factory rather than shallow-cloning `Object3D` subtrees with shared mutable state, and SHALL dispose owned geometries, materials, and procedural textures cleanly on unmount.

#### Scenario: Ship model with rigged parts is cloned for mounting
- **WHEN** concurrently mounted or sequentially navigated marine views create instances of the pure-code ship assembly (including articulated doors, ensign flag mesh, weapons, or machinery)
- **THEN** each view SHALL receive an independent `PureCodeShipAssembly` with isolated vertex/joint state and intact articulation

### Requirement: Model animation bindings are declarative and layered
Simulation-linked vessel animation SHALL operate through declarative, strictly read-only layers on top of the pure-code rig: L0 always-on bindings (propellers, rudders/azipods/thrusters, stabilizer fins, antenna lean, cargo load ratio, dredging cutter/ladder/spuds/carriage/winches) plus continuous ambient mechanisms (navigation radars, flag wave, vent fans, deck cranes, top drive, open-water helicopter rotor); L1 attainment-triggered loops; L2 attainment-triggered native pure-code demonstrations without external demo `.glb` fetches; and 7×20 teaching-step visual linkages (berth markers, 4-tank LNG sloshing indicator, fault highlights, dredging cable-snap protection, sediment plume). Animation wiring MUST NEVER alter simulation state, scoring, telemetry, DOM UI layout, or the drive chain.

#### Scenario: L0 bindings are active from model mount
- **WHEN** a simulation scene mounts its pure-code ship assembly
- **THEN** propeller, rudder/azipod/thruster, stabilizer fin, flag, radar, and antenna bindings SHALL be live immediately using read-only telemetry views

#### Scenario: Attainment triggers the easter egg layers
- **WHEN** the running task's declared success criteria are met on the destroyer simulation
- **THEN** the L1 weapon patrol loop and L2 pure-code demonstration (main gun, CIWS, VLS, HQ-10, hangar doors/lights) SHALL play directly on the mounted pure-code assembly with zero external demo `.glb` requests

#### Scenario: First screen does not load the demo role
- **WHEN** a student opens the destroyer simulation without having attained the success criteria
- **THEN** no weapon demonstration sequence SHALL run and zero `.glb` requests SHALL appear in the network ledger

#### Scenario: Teaching step changes during an active run
- **WHEN** a learner switches between any of the 7×20 teaching steps
- **THEN** step-linked pure-code joints, container stack ratios, tank sloshing indicators, fault highlights, and scene environment cues SHALL update read-only from step and telemetry state without UI or physics changes
