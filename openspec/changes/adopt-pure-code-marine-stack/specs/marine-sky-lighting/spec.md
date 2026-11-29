## MODIFIED Requirements

### Requirement: Sky water and ship use coherent illumination
Sky, multi-layer clouds, ship PBR materials, ocean reflections, and atmospheric depth fog SHALL share one procedural TSL physical atmospheric scattering source (Rayleigh and Mie scattering, solar disk and corona, directional sun light, exposure, and fog density/color) across all five presets (`open-sea`, `dawn-haze`, `sunset-warm`, `overcast`, `storm-blue`).

#### Scenario: Student switches among the five environment presets
- **WHEN** any preset (`open-sea`, `dawn-haze`, `sunset-warm`, `overcast`, `storm-blue`) is selected
- **THEN** procedural atmospheric sky gradients, sun disk/glow, volumetric cloud illumination, water surface reflections, and distance fog SHALL transition coherently without external bitmap fetches

#### Scenario: Only the camera rotates
- **WHEN** the camera orbits while world sun and preset remain constant
- **THEN** reflections on both the vessel hull and shared ocean surface SHALL vary physically with view direction and remain azimuthally aligned with the solar vector

### Requirement: Environment filtering is cached and correctly sampled
Procedural sky radiance maps (equirectangular sky radiance for ocean shader reflection and PMREM environment map for PBR ship and scenery materials) SHALL be synthesized procedurally by rendering or evaluating the procedural sky model and SHALL be cached per `(renderer, presetId)` pair, avoiding per-frame regeneration during normal rendering while disposing cleanly when presets change or renderers teardown.

#### Scenario: An unchanged preset renders repeatedly
- **WHEN** frames advance without changing the active environment preset or renderer instance
- **THEN** both `scene.environment` PMREM and ocean radiance texture SHALL reuse the cached procedural targets with zero per-frame regeneration

## ADDED Requirements

### Requirement: Sky and clouds render purely procedurally without static bitmaps
The atmospheric sky dome and multi-layer dome cloud decks SHALL be rendered exclusively with Three.js TSL node materials on both WebGPU and WebGL2 backends. The system SHALL NOT request `/assets/simulation-scene/environment/sky-*.webp` or `cloud-*.webp` textures, SHALL smoothly cover the full upper hemisphere including zenith with zero polar hole, and SHALL translate centered on the active camera to eliminate near-field sky parallax.

#### Scenario: Sky and zenith are inspected during full orbit
- **WHEN** the camera tilts straight up to the zenith (`90°`) and pans horizontally in any preset
- **THEN** procedural clouds and atmospheric scattering SHALL remain continuous without zenith pinching, holes, camera-translation parallax, or HTTP requests to `.webp` sky/cloud files
