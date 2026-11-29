## MODIFIED Requirements

### Requirement: Environment layouts contain recognizable scale-correct assets
All distant horizon landforms and all five active near-to-mid-field marine layout families (`open-sea-distant-islands`, `harbor-entrance-channel`, `shallow-construction-site`, `offshore-operations-area`, `polar-ice-field`) as well as dynamic sea-ice contact fields SHALL be rendered entirely via procedural 3D geometry and procedural/TSL multi-material shading—eliminating all `/assets/simulation-scene/environment/env-*-alpha.webp` billboard strips and flat monochrome box placeholders:
- Distant horizons SHALL use multi-ridge 3D procedural coastal mountain/island rings blending smoothly into preset atmospheric horizon haze;
- Harbor entrance channels SHALL render multi-material piers, red/green lighted channel buoys, painted container gantry cranes, multi-color container stacks, breakwater lighthouse with beacon, and subtle coastal warm lights;
- Shallow construction sites SHALL render shore discharge pipeline pontoons/floats, channel marker buoys, shore staging yard, and dynamic flow-driven procedural sediment plume visualization tied read-only to dredger production rate and soil/mode state;
- Offshore operations areas SHALL render standby/supply vessel silhouettes, lit offshore marker buoys, subsea wellhead surface buoy markers, and elevated flare/navigation light accents;
- Polar ice fields SHALL render layered tabular icebergs and multi-faceted fractured sea-ice floes with snow caps and translucent blue ice edges driven strictly by the Rust `iceScene` snapshot.
All procedural scenery SHALL maintain strict world-space anchoring, distance LOD or `InstancedMesh` batching, and zero alteration to numerical physics, collisions, or scoring.

#### Scenario: A harbor is viewed near its infrastructure
- **WHEN** the camera moves past piers, painted gantry cranes, container stacks, lighted navigation buoys, and distant 3D coastal mountains
- **THEN** their forms, multi-material shading, scale, world-anchored parallax, and water contact SHALL remain credible beside the active pure-code vessel without `.webp` billboard fetches

#### Scenario: Sea ice field renders during an icebreaker run
- **WHEN** the icebreaker simulation advances over intact and crushed ice channels
- **THEN** `IceContactField` SHALL render faceted snow-topped / blue-edged sea-ice geometry synchronized read-only with the Rust ice snapshot without introducing TypeScript ice forces
