## MODIFIED Requirements

### Requirement: All marine consumers use one scene architecture
All seven marine simulation routes, their active embedded consumers, AND active auxiliary routes (`src/app/page.tsx`, `/simulations/fft-ocean-comparison`, `/simulations/type055-model-candidate`, and `/simulations/network-check`) SHALL integrate the standardized pure-code marine architecture according to each route's functional contract, dispatching zero `.glb` requests and zero `/assets/simulation-scene/*.webp` requests in default execution:
- All seven formal simulation routes SHALL use the unified pure-code seven-vessel runtime and pure-code procedural sky, clouds, water, and layout stack;
- `src/app/page.tsx` SHALL preserve its weak-network/static card-poster policy (`resolveHomeModelRenderMode`) and render its dynamic `ShipModelPreview` turntable directly via pure-code seven-vessel factories without legacy GLB axis overrides;
- `/simulations/fft-ocean-comparison` SHALL mount pure-code vessels and procedural sky/clouds/foam/3D horizon while preserving its `wave-only` optical isolation mode (disabling environment sky/clouds/foam/shallow optics cleanly) and pure-code `failAsset` graceful failure testing without `.glb` fetches;
- `/simulations/type055-model-candidate` SHALL render the pure-code `type055` assembly and map `window.__type055Qa` (`lod` quality tiering, node sampling, decal materials, native `demo` activation, and zero-GLB compatibility `payload` contract) onto pure-code semantics without fetching external GLBs;
- `/simulations/network-check` SHALL preserve its non-3D diagnostic page structure without adding a 3D canvas and replace legacy `.glb` Range bandwidth sampling with same-origin non-GLB simulation asset/endpoint probing.

#### Scenario: The dredger route is integrated
- **WHEN** the seventh marine route (dredger) mounts its scene
- **THEN** it SHALL reuse the shared pure-code ship, ocean, sky, cloud, and layout modules with profile-level parameters and step linkages without adding experiment-specific rendering logic into shared pipeline modules

#### Scenario: Auxiliary marine pages render with pure-code stack
- **WHEN** the homepage showcase (in dynamic mode), ocean comparison lab (both unified and `wave-only`/`failAsset` modes), Type 055 QA inspector, or network check route is opened
- **THEN** each route SHALL fulfill its declared 3D or diagnostic behavior with zero `.glb` or `/assets/simulation-scene/*.webp` network fetches

## ADDED Requirements

### Requirement: First-screen dynamic loading meets student-laptop budget
First-screen dynamic loading and initialization of the pure-code marine stack SHALL be benchmarked under documented emulated student-laptop conditions (cold browser cache and CPU 4× throttling) across the dynamic homepage preview, ocean comparison lab, and all seven vessel simulation routes. Each route SHALL record first-frame sky/ocean paint timing, dynamic per-ship module download and assembly instantiation timing, steady-state rendering frame times, and zero blocking console/network errors, keeping `lng-changheng` and high-instance vessels responsive on integrated-GPU profiles.

#### Scenario: Student-laptop cold-cache benchmark executes across routes
- **WHEN** the Playwright student-laptop cold-cache CPU-throttled benchmark runs on homepage dynamic preview, comparison lab, and simulation routes
- **THEN** per-ship dynamic module load + pure-code assembly build timings SHALL be measured and reported honestly with explicit emulation context, completing without timeouts or asset errors
