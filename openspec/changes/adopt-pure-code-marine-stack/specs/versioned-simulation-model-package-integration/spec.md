## MODIFIED Requirements

### Requirement: Versioned model package identity is atomic
The system SHALL register the standardized pure-code seven-vessel package release (`pure-code-ships` `v2.0.0`) as the sole default rendering asset, bound by one atomic package identity containing the release version, `release.json`, `SHA256SUMS`, and each ship ESM entry and manifest SHA-256 and byte size. Sync-time and build/test-time verification (wired through repository asset validation) MUST fail closed when any vendored artifact is missing, mismatched, duplicated, or altered, while browser runtime imports ships through static literal-keyed dynamic module factories bundled cleanly by the application.

#### Scenario: Complete v2.0.0 package is received
- **WHEN** repository asset validation checks the vendored pure-code modules, shared runtime chunks, manifests, `release.json`, and `SHA256SUMS` for `v2.0.0`
- **THEN** the validator SHALL verify exact SHA-256 and byte-size matches across all files and bind one atomic package identity spanning all seven simulation vessels

#### Scenario: Complete v2.1.1 package is received
- **WHEN** historical GLB package records (such as v2.1.1) are superseded by the pure-code default release
- **THEN** active runtime registration and build validation SHALL treat the complete pure-code release package as the sole authoritative default without invoking legacy GLB downloads or GLB meshopt validation

#### Scenario: One artifact drifts
- **WHEN** any vendored ESM module, shared chunk, manifest, hash, or byte size differs from `SHA256SUMS` / `release.json`
- **THEN** sync-time and build-time integrity verification SHALL fail closed without accepting the drifted release

### Requirement: Model roles remain separate
The system SHALL keep the seven vessels separated into independent per-ship runtime ESM modules alongside shared runtime chunks and load them in the browser via a static literal-keyed dynamic `import()` registry rather than bundling unrelated vessels, dynamic expression imports, or external `.glb`/proxy/demo binaries into the initial route payload.

#### Scenario: Standard destroyer simulation loads
- **WHEN** a student opens the ordinary destroyer heading simulation
- **THEN** the loader SHALL dynamically import only the `type055` pure-code entrypoint and its direct shared chunks
- **AND** neither the other six vessels nor any `.glb`, meshopt, or separate demo bundles SHALL be requested

### Requirement: Model interfaces are validated semantically
The system SHALL validate required semantic component IDs, unified scene-axis joint frames, concurrent multi-channel telemetry rig bindings, named propulsion/rudder/fin nodes (`PROP_PORT`, `PROP_STARBOARD`, `RUDDER_PORT`, `RUDDER_STARBOARD` on `type055`; `FIN_PORT`, `FIN_STARBOARD` on `adora-magic-city`), all animation clips, control ranges, accurate container decal counts (`Cargo.marks.*`), and 3,525 `msc-tessa` instanced cargo slots before acceptance.

#### Scenario: Candidate interface validation passes
- **WHEN** the validator instantiates all seven pure-code assemblies and exercises all clips and rig channels
- **THEN** all semantic interfaces SHALL resolve cleanly and produce finite non-NaN bounds and transforms

#### Scenario: An animation name exists with an invalid target
- **WHEN** a declared clip, semantic rig channel, or propulsor anchor fails to resolve or fails to affect its target node cleanly
- **THEN** semantic validation SHALL fail closed before release synchronization

### Requirement: Coordinate adaptation is explicit
The system SHALL standardize the root transform and all movable internal joint sub-frames across all seven pure-code ships onto the canonical right-handed metric scene coordinate frame (`+Z` bow, `+X` port, `+Y` up, DWL `Y = 0`), with yaw/rudder/azimuth/slew on local `Y`, propeller/cutter/rotary spin on local `Z`, pitch/luff/fin/antenna tilt on local `X`, spud/hoist/topDrive vertical travel on local `Y`, and fore-aft carriage/step travel along local `Z`. Scene mounting MUST NOT add per-ship axis-compensation rotations.

#### Scenario: Ship is placed in the destroyer scene
- **WHEN** `type055` (or any other pure-code fleet ship) mounts at neutral pose
- **THEN** bow, port, starboard, waterline (`Y = 0`), articulated joints, and wake anchors SHALL align directly with scene axes
- **AND** changing platform heading SHALL rotate the vessel and wake anchors coherently

### Requirement: Candidate integration preserves rollback
Because standardized pure-code seven-vessel ESM modules are the sole default rendering asset, the active runtime SHALL NOT maintain a parallel legacy `.glb`/OSS fallback chain; version transitions SHALL roll back by switching to a previously verified pure-code release tag, while unexpected runtime instantiation errors isolate visuals without halting numerical simulation.

#### Scenario: Candidate GLB fails to load
- **WHEN** default pure-code rendering is active across the fleet
- **THEN** zero runtime `.glb` fetches SHALL occur and any obsolete GLB candidate route failure path SHALL not block default pure-code mounting

#### Scenario: Activated package fails at runtime
- **WHEN** an active pure-code ship instantiation raises an error at runtime
- **THEN** the error SHALL be isolated cleanly against the current release version while keeping numerical simulation state and user progress intact

#### Scenario: Activation is rolled back
- **WHEN** reverting to a prior verified pure-code release is required
- **THEN** the rollback SHALL restore the prior immutable pure-code release snapshot identically across `3DModels` and ACT without external GLB dependencies

### Requirement: Upstream model bytes are immutable in ACT
Revisions to pure-code ship geometry, joint axes, stabilizer fins, materials, or manifests SHALL be authored, unit-tested, rebuilt, and released in `3DModels` and synchronized verbatim into ACT's vendored release directory so both repositories stay identical; ACT SHALL NOT patch generated release bundles in place without syncing back to `3DModels`.

#### Scenario: Integration exposes an asset defect
- **WHEN** ACT integration reveals a joint-axis, naming, fin, or performance issue in a ship model
- **THEN** the fix SHALL be implemented in `3DModels` sources, verified with `release:verify`, and synchronized consistently across both repositories

### Requirement: Model packages declare the design waterline anchor
All seven standardized pure-code ships SHALL declare `dwlOffsetM: 0` in metadata/manifests with mesh geometry placed directly relative to design waterline `Y = 0`, so the scene anchors vessel `Y = 0` directly to the shared water surface datum while preserving course-specific dynamic draft adjustments (such as cruise draft offset) and CG pivot transforms.

#### Scenario: Versioned package mounts with a declared waterline
- **WHEN** any of the seven pure-code ships mounts in a simulation scene
- **THEN** its declared design waterline (`Y = 0`) SHALL align with the shared water surface datum within `0.05 m`

#### Scenario: Legacy model without a declaration
- **WHEN** any marine consumer mounts a vessel in the default configuration
- **THEN** every supported vessel provides the canonical `dwlOffsetM: 0` pure-code declaration rather than relying on legacy bounding-box draft inference

### Requirement: Model packages declare semantic animation bindings
Each pure-code assembly SHALL expose a concurrent multi-channel rig alongside backward-compatible procedural clips so read-only live telemetry (twin propellers/rudders, azipods, eight DP thrusters, stabilizer fins, cutter/ladder/spuds/carriage/winches, antennas, cargo load ratio) and ambient loops run concurrently without resetting live joints.

#### Scenario: Telemetry drives the declared bindings
- **WHEN** simulation telemetry updates speed, rudder/pod/thruster commands, stabilizer fin angles, cutterhead/winch motion, or cargo load ratio
- **THEN** the corresponding joints and cargo instances SHALL respond concurrently while radar, flag wave, and auxiliary idle animations continue smoothly

#### Scenario: A binding cannot be resolved
- **WHEN** a telemetry or step linkage updates an optional channel absent on a particular vessel
- **THEN** that single channel update SHALL fail closed safely while remaining bindings and the simulation continue unaffected

### Requirement: Model packages declare propulsor wake emitters
Every pure-code vessel manifest and assembly SHALL declare complete scene-space `propulsionAnchors` (`id`, `label`, `side`, `kind`, `nodeName`, `positionSceneM`, `shaftAxisScene`, `diameterM`, `immersionM`, plus optional `azimuthPivotSceneM`, `azimuthAxisScene`, `designRpm`, `azipodSlot`, `thrusterId`) covering single-screw (`msc-tessa`: 1), twin-screw (`type055`, `lng-changheng`, `tianjing`: 2 each), twin-azipod (`adora-magic-city`, `xue-long-2`: 2 each), and eight-thruster DP platform (`hysy981-blender`: 8). The shared wake module SHALL resolve each propulsor's world position, thrust direction vector, diameter, and immersion depth from the live node or fallback scene-space azimuth geometry every frame.

#### Scenario: Twin-screw ship emits twin wakes
- **WHEN** a twin-screw or twin-azipod pure-code ship (`type055`, `lng-changheng`, `tianjing`, `adora-magic-city`, `xue-long-2`), single-screw (`msc-tessa`), or eight-thruster DP platform (`hysy981-blender`) operates under propulsion telemetry
- **THEN** wake and wash emitters matching the declared propulsor count SHALL resolve position, jet axis, diameter, and immersion cleanly each frame and track hull heading/azipod orientation

#### Scenario: Propulsor nodes fail to resolve
- **WHEN** a dynamic propulsor target node is temporarily missing on a partial or degraded instance
- **THEN** the wake system SHALL compute fallback world emitter coordinates and thrust orientation from `positionSceneM`, `shaftAxisScene`, and optional `azimuthPivotSceneM` / `azimuthAxisScene` and record a non-fatal warning without disrupting simulation

### Requirement: Activation acceptance requires visual verification
Visual acceptance across all seven simulation routes and active 3D preview/QA/comparison consumers (`src/app/page.tsx` dynamic `ShipModelPreview`, `/simulations/fft-ocean-comparison`, and `/simulations/type055-model-candidate`, where `window.__type055Qa` maps quality tiers via `?lod=0|1|2`, built-in pure-code animation & weapon demos, and compatibility payload inspection without network fetches) SHALL run in a real browser under WebGPU and WebGL2 fallback where available, confirming complete initial framing, articulated motion, and zero `.glb` or `/assets/simulation-scene/*.webp` requests; the non-3D `/simulations/network-check` route SHALL verify bandwidth/health diagnostics without `.glb` fetches.

#### Scenario: Visual acceptance runs for activation
- **WHEN** the Playwright visual acceptance suite runs across the seven simulation routes and active 3D auxiliary consumers
- **THEN** every 3D route SHALL assert visible bounded ship framing, active articulation, and screenshot evidence with zero `.glb` or `/assets/simulation-scene/*.webp` fetches, while `/simulations/network-check` verifies non-GLB network checks cleanly

#### Scenario: Visual verification fails
- **WHEN** a ship fails to frame cleanly, joints fail to move, or unauthorized `.glb`/`.webp` requests appear
- **THEN** acceptance SHALL fail closed and block progression to the next phase or release tag

## REMOVED Requirements

### Requirement: Meshopt-compressed packages decode through the shared loader
**Reason**: The platform has switched exclusively to standardized pure-code ESM vessel assets, removing `.glb` and meshopt/Draco decoding from active simulation and preview routes.
**Migration**: Load per-ship pure-code ESM runtime modules from `src/resources/simulations/pure-code-ships/v2.0.0/` via the static literal-keyed registry and validate `SHA256SUMS` at sync/build time.

### Requirement: Interactive-systems role has a separate lifecycle
**Reason**: Interactive equipment and weapon demonstrations are built directly into each pure-code ship assembly, eliminating the separate `weapon-demo` / `interactive-systems` GLB download lifecycle.
**Migration**: Invoke native pure-code rig channels and layered animation clips directly on `PureCodeShipAssembly`.
