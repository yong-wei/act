## MODIFIED Requirements

### Requirement: Foam detail preserves established wave glitter
Micro-scale foam texture break-up in the shared ocean surface material SHALL be synthesized purely procedurally inside the TSL node shader (multi-octave domain-warped FBM / cellular filigree), eliminating all runtime dependencies on `/assets/simulation-scene/textures/ocean-foam-noise-alpha.webp` or other external raster foam bitmaps. Foam detail SHALL avoid conspicuous repeating large stamps, share scene lighting and fog, preserve persistent GPU foam advection and decay, enhance wave-crest subsurface translucency and hull waterline contact foam, blend seamlessly toward the 60 km atmospheric horizon, and preserve established directional water glitter across both WebGPU and WebGL2 backends.

#### Scenario: A fixed-camera comparison is reviewed
- **WHEN** natural and vessel foam are enabled separately and together for a moving sequence
- **THEN** the sequence SHALL show distinct procedural foam sources and evolving lacy shapes without a rigid periodic raster stamp sliding across the sea
- **AND** unaffected water SHALL retain the accepted directional sun-glitter appearance

#### Scenario: Ocean surface renders without external foam raster textures
- **WHEN** any simulation scene or ocean comparison page initializes the shared ocean pipeline
- **THEN** water foam filigree, crest whitecaps, and wake plumes SHALL render solely via GPU simulation targets and procedural TSL noise nodes with zero requests to `/assets/simulation-scene/textures/*.webp`
