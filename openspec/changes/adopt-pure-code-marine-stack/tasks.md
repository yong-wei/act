## 1. Phase 0 — OpenSpec 立项与规范审核

- [x] 1.1 生成 `proposal.md`、`design.md`、`specs/*/spec.md`（6 个能力增量）与 `tasks.md`，并按 `carbon-reviewer` 反馈收口 4 附属页差异化契约、完整场景空间 `propulsionAnchors` 字段与构建/运行时 `SHA256SUMS` 校验边界，验证：`rtk proxy npx --yes --package @fission-ai/openspec@1.13.0 openspec status --change "adopt-pure-code-marine-stack"` 显示全部工件 `done`。
- [x] 1.2 执行严格校验并通过 Phase 0 Carbon 独立只读审核门禁，验证：`rtk proxy npx --yes --package @fission-ai/openspec@1.13.0 openspec validate adopt-pure-code-marine-stack --type change --strict` 退出码 0 且 `carbon-reviewer` 返回零 P0/P1。

## 2. Phase 1 — 纯代码七船统一规范修订（3DModels ↔ act-dev1）与默认接入

- [x] 2.1 在 `3DModels/shared/pure-code-ship/` 升级 `types.ts`、`blenderPort.ts`、`animator.ts` 与 `components.ts`：实现零几何漂移正交共轭关节包装器（统一场景轴向 `+Z` 艏、`+X` 左舷、`+Y` 上、`Y=0` DWL）、并发多通道 `rig`（`applyTelemetry` / `setChannel` / `setCargoLoadRatio` / `setQualityTier`）、完整场景空间 `propulsionAnchors` 接口（含 `positionSceneM`、`shaftAxisScene`、`diameterM`、`immersionM` 与可选 `azimuthPivotSceneM` / `azimuthAxisScene` / `designRpm` / `azipodSlot` / `thrusterId`），并优化 `applyFourierCoating` 构建性能。验证：`npm run typecheck:pure-ships` 通过。
- [x] 2.2 在 `3DModels/models/pure-code-ships/` 按统一规范修订全部 7 船与构建脚本：统一全部关节场景轴向、修正 `tianjing/motion.ts` `ship_step` 至场景 `+Z` 轴并保持 `CONTRACT_FRAME` 爆炸/坐标共轭、为 `type055` 显式命名 `PROP_PORT`/`PROP_STARBOARD`/`RUDDER_PORT`/`RUDDER_STARBOARD`、为 `adora-magic-city` 补建水下可动减摇鳍 `FIN_PORT`/`FIN_STARBOARD`、修正 `build-release.mjs` `Cargo.marks.` 统计、接入 `msc-tessa`/`adora-magic-city` 阴影/细节分级，并扩展 `pure-code-ship.test.mjs`。验证：`npm run typecheck:pure-ships` 与 `npm run test:pure-ships` 全通过。
- [x] 2.3 在 `3DModels` 构建并严格校验 `pure-code-ships` `v2.0.0` 发布包，将 `exports/v2.0.0/` 原样同步至 `act-dev1/src/resources/simulations/pure-code-ships/v2.0.0/`，并在 `act-dev1` 新增 `scripts/assets/validate-pure-code-ships.mjs` 将 `package.json` 的 `models:validate` 从 GLB 校验切换为纯代码包 `release.json` + `SHA256SUMS` 原子校验。验证：`release:verify` 与 `rtk npm run models:validate` 全通过。
- [x] 2.4 在 `act-dev1` 实现基于**静态字面量键控动态 `import()` 映射表**的共享纯代码船模加载器，替换 `VersionedFleetShip`、`DestroyerModel`、`MarinePropulsorsRig`（完整对接场景空间 `propulsionAnchors`、保留 `cruise` 变吃水与 `destroyer` CG 锚定）与 `SemanticBindingsRig`，彻底移除默认路径 `.glb` 请求并迁移相关船模/构建门禁单测（如 `model-package-*.test.ts`、`simulation-scene-drive-chain.test.ts`、`simulation-scene-wake.test.ts`）。验证：`rtk npm run typecheck` 零错误且受影响 `vitest` 用例全通过。
- [x] 2.5 完成 Phase 1 Carbon 独立只读审核门禁，验证：`carbon-reviewer` 审查 `3DModels` + `act-dev1` Phase 1 变更并返回零 P0/P1。

## 3. Phase 2 — 海面、天空、云层与远近布景全纯代码化与拟真升级

- [x] 3.1 重构 `EnvironmentScene` 与 `environment-radiance.ts`：用 TSL 物理大气散射（Rayleigh + Mie + 太阳盘/光晕）+ 多层程序化 FBM 体积感云穹顶（5 预设全覆盖、天顶零空洞、相机相对无近景视差）替换 `sky-*.webp` 与 `cloud-*.webp`，切换至 `three/webgpu` `PMREMGenerator` + 等距柱状程序化天空辐射度缓存（消除原 WebGPURenderer 跳过旁路）并完整释放资源。验证：TSL 在 WebGPU 与 WebGL2 下无编译错误。
- [x] 3.2 重构 `comparison-water-material.ts` 与 `shared-ocean-surface.tsx`：移除 `ocean-foam-noise-alpha.webp` 与 `useTexture(skyTexture)` 静态加载，在 TSL 中实现多尺度程序化丝状泡沫、浪峰透射与近船体波痕增强，保持 FFT 谱分布、持久泡沫历史、`simulation-water-hugging-lines` 与 60 km 地平线雾融。验证：无外部 `.webp` 水体贴图请求且 FFT 基准测试通过。
- [x] 3.3 重构 `scene-layout-objects.tsx` 与 `ice-contact-field.tsx`：用纯代码 3D 分形海岸山脉/岛链替换全部 `env-*-alpha.webp`，将 5 套海洋场景布局升级为多材质细节结构（航标灯、涂装龙门吊/堆场、灯塔、岸线暖光、挖泥船浮管与动态泥沙羽流、海油守护船与火炬发光、平顶冰山），将 `IceContactField` 升级为雪顶蓝缘多面体碎裂海冰并保持实例化/距离 LOD 与零物理力副作用。验证：布局与海冰单测及 LOD 断言通过。
- [x] 3.4 退役 `next.config.js` / `scripts/assets/` / `public/assets/simulation-scene/manifest.json` 中失效的静态场景 `.webp` 门禁或更新其测试断言（含 `simulation-scene-pipeline.test.ts`、`simulation-scene-environment.test.ts` 等）。验证：`rtk npm run typecheck` 零错误、受影响 `vitest` 全通过且默认场景无 `/assets/simulation-scene/*.webp` 请求。
- [x] 3.5 完成 Phase 2 Carbon 独立只读审核门禁，验证：`carbon-reviewer` 审查 Phase 2 渲染/光学/环境变更并返回零 P0/P1。

## 4. Phase 3 — 7×20 教学步骤联动、附属页迁移、性能实测与双仓发布

- [x] 4.1 在不修改任何 DOM UI、不修改 Rust/WASM 物理引擎、不新增文本标识标签的前提下，实现只读 `StepVisualLinkageSnapshot` 及 7×20 全教学步骤画面联动（覆盖 `msc-tessa` 载况堆叠、`tianjing` 51 组件机械/断缆保护/泥沙羽流、`lng-changheng` 倒车/靠泊光环靶标/4 舱晃荡液面指示、`adora-magic-city` 双吊舱/减摇鳍/step-19 左鳍故障、`hysy981-blender` 8 推力器/顶驱/吊机/T2 失效与 EDS、`xue-long-2` 双吊舱/直升机工况与破冰、`type055` 双桨舵/天线/旗帜/排风扇与内置 L1/L2 武器演示）。验证：教学联动单元测试与仿真驱动链零变更检查通过。
- [x] 4.2 按实际职责迁移全部 4 个附属页面：`src/app/page.tsx`（保留弱网静态海报策略并将 `ShipModelPreview` 动态转台切至纯代码 7 船，去除 GLB 旋转补偿）、`/simulations/fft-ocean-comparison`（统一纯代码船与环境并保留 `wave-only` 与无 `.glb` `failAsset` 模式）、`/simulations/type055-model-candidate`（`window.__type055Qa` 映射到纯代码质量档与内置演示/兼容 payload）、`/simulations/network-check`（保持非 3D 诊断页结构，去除 `.glb` Range 探测）。验证：`rtk npm run typecheck`、`rtk npm run lint`、全量受影响 `vitest` 与 `rtk npm run build`（含 `models:validate` 与 trace 检查）均通过。
- [x] 4.3 执行 Playwright 真浏览器双后端（WebGPU 与 WebGL2 fallback）视觉验收及学生笔记本首屏动态加载实测（冷缓存 + CPU 4× 节流，覆盖首页动态预览、海面对比页与 7 船仿真路线，校验零 `.glb` / 场景 `.webp` 网络请求、完整构图与交互联动、记录加载耗时与 FPS/帧间隔），验证：测试全部通过并保存实测数据。
- [x] 4.4 将经过全面联调的纯代码七船模型与 `shared/pure-code-ship/` 修订严格同步回 `/Users/YW/Documents/Project/3DModels`（仅限本任务路径，绝不触碰 `models/oc-avatar/`），重跑 `release:verify` 并在 `3DModels` 完成版本提交与发布（含 tag/release 状态检查），确认双仓运行时与清单完全一致。
- [x] 4.5 完成 Phase 3 终审与完整集成 Carbon 审核门禁（零 P0/P1），验证：全量验证命令均在最终编辑后运行通过且 `carbon-reviewer` 输出 `PASS`。
