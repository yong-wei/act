## Why

旧版船舶 GLB 模型与静态 WebP 天空/云/远景/泡沫贴图带来跨仓二进制同步繁琐、学生笔记本首屏外部资源加载链路长、远近布景与海冰占位感明显、以及受限于有限 GLB 预设动画难以精细联动 7×20 教学步骤的问题。上游 `3DModels` 已发布纯 TypeScript/Three.js 七船程序化资产（`pure-code-ships`），可实现零外部二进制贴图依赖、全关节统一轴向并发控制与面向教学步骤的丰富视觉联动，同时配合全纯代码 TSL/PBR 海洋大气与远近布景升级仿真拟真度。

## What Changes

- **唯一默认渲染资产切换（BREAKING）**：直接以统一规范后的纯代码七船 ESM 运行时替换默认渲染路径中的 `.glb` 船模，并以全纯代码 TSL/PBR 渲染替换所有 `/assets/simulation-scene/` 静态 WebP 天空、云层、远景剪影与泡沫噪点贴图；同步修订对应 OpenSpec 规范、构建校验门禁（`models:validate`）与测试断言，不再在默认路径保留旧 `.glb` / 场景 `.webp` 运行时回退。
- **双仓统一纯代码七船规范修订与回传发布**：在 `3DModels`（`shared/pure-code-ship/` 与 `models/pure-code-ships/`）按统一规范修订 7 船，构建发布新版本（`v2.0.0`）并原样同步至 ACT，最终将完整修订回传 `3DModels` 发布保持双仓统一：
  - 将全部 7 船可动关节子帧局部轴向统一到标准场景坐标系（`+Z` 艏、`+X` 左舷、`+Y` 上，`Y = 0` DWL），保持几何与包围盒误差 `<= 1e-3 m`，并修正 `tianjing` 步进位移轴与 `msc-tessa` `Cargo.marks.` 构建统计；
  - 升级统一并发多通道装配体接口（`rig` / `applyTelemetry` / `setCargoLoadRatio` / `setQualityTier`），兼容保留既有 `animator` / `controls` / `registry` / `exportGLB`；
  - 为 `type055` 补齐命名桨舵节点（`PROP_PORT`/`PROP_STARBOARD`/`RUDDER_PORT`/`RUDDER_STARBOARD`），在 7 船清单与装配体统一导出含推力矢量、桨径、浸深与吊舱枢轴在内的完整场景空间 `propulsionAnchors`；
  - 为 `adora-magic-city` 补建水下可动减摇鳍（`FIN_PORT`/`FIN_STARBOARD`）；
  - 优化 `applyFourierCoating` 构建性能与 `msc-tessa`/`adora-magic-city` 实例阴影及细节分级预算，适配普通学生笔记本。
- **海面、天空、云层与远近布景全纯代码拟真化**：
  - 以 TSL 物理大气散射穹顶（Rayleigh + Mie + 太阳盘/光晕）与多层程序化 FBM 体积感云穹顶替代全部 `sky-*.webp` 与 `cloud-*.webp`，覆盖 5 个既有环境预设，并基于 `three/webgpu` `PMREMGenerator` 与等距柱状程序化辐射度按渲染器×预设缓存；
  - `comparison-water-material.ts` / `SharedOceanSurface` 移除 `ocean-foam-noise-alpha.webp` 与 `skyTexture` 静态加载，改用 TSL 多尺度程序化泡沫纹理；
  - 以纯代码 3D 分形海岸山脉/岛链替代全部 `env-*-alpha.webp`；将 5 套海洋场景布局与 `IceContactField` 升级为多材质细节程序化资产与多面体碎裂积雪海冰。
- **7×20 教学步骤画面联动**：在不改动任何 DOM UI 与 Rust/WASM 物理内核的前提下，建立只读遥测与教学步骤驱动的纯代码画面联动。
- **附属页面按实际职能完成纯代码迁移与学生笔记本性能验收**：
  - 首页 `ShipModelPreview`（保留现有静态卡片封面降级策略，动态 3D 转台切换为纯代码 7 船）、`/simulations/fft-ocean-comparison`（保留 `wave-only` 与 `failAsset` 测试模式，切换纯代码船+海空环境）、`/simulations/type055-model-candidate`（`window.__type055Qa` 映射到纯代码质量档与内置武器演示）及 `/simulations/network-check`（保留现有诊断 UI，不含 3D 画布，测速链路去除 `.glb` Range 依赖）；
  - 执行冷缓存 + CPU 4× 节流的学生笔记本首屏动态加载实测与 WebGPU/WebGL2 双后端视觉验收。

## Capabilities

### New Capabilities
- 无（全部变更直接演化既有海洋与仿真规范能力）。

### Modified Capabilities
- `versioned-simulation-model-package-integration`: 将同步/构建期 `SHA256SUMS` 原子校验、按船静态字面量动态 `import()`、统一场景轴向、完整场景空间 `propulsionAnchors`（含桨径/浸深/推力方向/吊舱枢轴）与 QA 映射确立为纯代码七船唯一默认规范，并移除已废弃的 meshopt/独立互动 GLB 需求。
- `simulation-scene-visual-pipeline`: 调整渐进式加载为纯代码海空环境优先+单船 ESM 按需动态导入，去除 GLB 重试链，扩展声明式分层动画与 7×20 教学步骤只读视觉联动。
- `marine-sky-lighting`: 天空穹顶、多层云层、船体材质与海面共用 TSL 物理大气散射与程序化天空辐射度缓存（适配 `WebGPURenderer` 双后端），彻底消除静态天空/云位图并保证天顶闭合。
- `marine-scene-environments`: 远景地平线改用纯代码 3D 分形海岸山脉/岛链，5 套近中景海洋布局与 `IceContactField` 升级为多材质精细程序化结构与多面体海冰，保持世界锚定、LOD 与零物理副作用。
- `marine-water-optics`: 海面微尺度泡沫改用 TSL 多尺度程序化噪声（消除 `ocean-foam-noise-alpha.webp` 与 `skyTexture` 静态加载），保持持久泡沫历史、压缩驱动白帽、波光闪烁与双后端一致性。
- `marine-fleet-rollout`: 按实际职责将首页动态预览、海面对比页（含 `wave-only`/`failAsset`）、055 候选 QA 页与非 3D 网络测速页纳入无 `.glb` / 无场景 `.webp` 统一架构，并补充学生笔记本冷缓存+CPU 4× 节流首屏动态加载基准要求。

## Impact

- **受影响代码与资产**：`3DModels/shared/pure-code-ship/`、`3DModels/models/pure-code-ships/`、`act-dev1` 内 `src/resources/simulations/`、`src/features/simulations/`、4 个附属路由（`src/app/page.tsx`、`/simulations/fft-ocean-comparison`、`/simulations/type055-model-candidate`、`/simulations/network-check`）、`package.json`（`models:validate`）及 `scripts/assets/`、`next.config.js` 重定向清单、OpenSpec 规范与 Vitest/Playwright 测试套件。
- **明确非目标（Non-goals）**：不修改任何仿真 DOM UI 与布局（包括 `network-check` 不强加 3D 画布）；不修改 `rust/control-engine` 数值模型、`SimulationClock`、控制器、扰动真值或 Arena 评分；不触碰 `3DModels/models/oc-avatar/`；不执行生产部署或 Runtime 激活。
- **分阶段与审核机制**：严格按 Phase 0 -> Phase 1 -> Phase 2 -> Phase 3 推进，每阶段完成后由 `carbon-reviewer` 审核清零 P0/P1 后方可进入下一阶段。
