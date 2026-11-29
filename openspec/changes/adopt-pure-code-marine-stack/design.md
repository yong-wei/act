## Context

本设计实现 `adopt-pure-code-marine-stack` 提案（动机与非目标见 [proposal.md](./proposal.md)，行为契约见 `specs/*/spec.md`）。核心约束为：**不改动任何仿真 DOM UI**、**不改动 Rust/WASM 数值仿真与评分真值**、**纯代码七船模型在 `3DModels` 与 `act-dev1` 之间保持双仓严格一致**、并在每个阶段结束后通过独立只读 `carbon-reviewer` 审核门禁。

## Goals / Non-Goals

**Goals:**
- 以统一规范的纯代码七船 ESM 包（`pure-code-ships` `v2.0.0`）直接替代全部默认渲染路径中的 `.glb` 模型，通过静态字面量分船动态 `import()` 与构建期 `SHA256SUMS` 校验消除运行时外部二进制与场景贴图拉取。
- 将全 7 船内部关节子帧统一到标准场景局部坐标轴向（`+Z` 艏、`+X` 左舷、`+Y` 上、`Y=0` DWL），暴露并发多通道 `rig` 与完整场景空间 `propulsionAnchors`，补全 `type055` 命名桨舵与 `adora-magic-city` 水下减摇鳍，并将学生笔记本上的单船实例化耗时压低。
- 使用 Three.js TSL 节点材质（同时兼容 WebGPU 与 WebGL2 fallback）全面替代所有静态 sky/cloud/horizon/foam `.webp` 资源，并将 5 套近中景海洋布局与 `IceContactField` 升级为多材质细节纯代码建筑/航道/作业物/碎裂海冰。
- 将全 7×20 教学步骤通过只读遥测与步骤上下文映射至船模运动关节、液货/集装箱载况、机械故障状态与环境海况表现；按实际职责迁移 4 个附属页面，退役旧 `models:validate` GLB 检查与冗余测试断言，并完成学生笔记本冷缓存+CPU 4× 节流实测及回传 `3DModels` 发布。

**Non-Goals:**
- 不修改顶栏、左右停靠栏、视角切换、环境预设切换器、HUD、评价/控制面板和 `SceneShell` 布局（`network-check` 保持非 3D 诊断页）。
- 不修改 `rust/control-engine` 物理步进、固定 `SimulationClock`、水动力/推进器方程或 Arena 评分；不引入新的 TypeScript 物理积分器。
- 不在学生可见文案暴露底层渲染器、着色器或内部节点名；不触碰 `3DModels/models/oc-avatar/`；不执行生产容器部署或 Runtime 激活。

## Decisions

### Decision 1: 零几何漂移的关节局部坐标系标准化与 `tianjing` 步进修正
- **方案**：`type055` 原生构建于场景坐标系；其余 6 船在 Blender FPU 合约框（`CONTRACT_FRAME`，`+X` 艏、`+Y` 左舷、`+Z` 上）内构建几何。在 `shared/pure-code-ship/blenderPort.ts` 提供正交共轭关节包装器（`createCanonicalJoint`）：外部关节与控制轴统一为标准场景轴（yaw/rudder/azimuth/slew=`rotation.y`，prop/cutter/barrel spin=`rotation.z`，pitch/luff/fin=`rotation.x`，spud/hoist/topDrive=`position.y`，carriage=`position.z`），内部通过正交共轭局部枢轴驱动原几何，使静止世界包围盒误差 `<= 1e-3 m`。
- **同步修正细节**：
  - `tianjing/motion.ts` 保留 `inHull`/`setExplode` 与 `CONTRACT_FRAME` 矩阵共轭一致，并将 `ship_step` 纵移轴从错误场景 X 修正到场景艏向 `+Z`；
  - `msc-tessa/scripts/build-release.mjs` 修正贴花计数前缀匹配为 `Cargo.marks.`（与 `cargo.ts` L169 生成名一致）。

### Decision 2: 并发多通道 `PureCodeShipRig` 与完整场景空间 `propulsionAnchors`
- **多通道并发控制**：在 `PureCodeShipAssembly` 暴露 `rig`：
  - `setChannel(channelId, value)` / `applyTelemetry(patch)`：独立写入推进器、舵角、全回转吊舱方位、8 推力器阵列、减摇鳍、绞刀/桥架/钢桩/台车/绞车、旋翼、顶驱、天线后倾、旗帜相位与故障高亮通道，互不重置活跃关节；
  - `setCargoLoadRatio(ratio)`：基于预存原始矩阵切换/缩放 `msc-tessa` 3,525 个 `Cargo.instances.*` 与外排 `Cargo.marks.*`；
  - `setQualityTier(tier)`：按 `high`/`medium`/`low` 控制细分阴影投射与高密度细节开关；
  - 完整保留 `animator`、`controls`、`registry` 与 `exportGLB()`。
- **完整场景空间 `propulsionAnchors` 字段**（直接对齐 `marine-propulsors.ts` `createPublishedPropulsors` 消费接口）：
  - 每条锚点声明 `{ id, label, side, kind: 'propeller' | 'azipod' | 'thruster', nodeName, positionSceneM: V3, shaftAxisScene: V3, diameterM: number, immersionM: number, azimuthPivotSceneM?: V3, azimuthAxisScene?: V3, designRpm?: number, azipodSlot?: 'port' | 'starboard', thrusterId?: number }`；
  - 覆盖单桨 `msc-tessa`（1）、双桨 `type055`/`lng-changheng`/`tianjing`（各 2）、双吊舱 `adora-magic-city`/`xue-long-2`（各 2，含 `azimuthPivotSceneM` / `azimuthAxisScene`）及 `hysy981-blender`（8 台独立推力器）；
  - 保留 `cruise-simulation.tsx` `8.26 - props.draftM` 变吃水包装与 `destroyer-simulation.tsx` `cgAboveWaterlineM` 重心旋转锚定，与 `dwlOffsetM: 0` 和 `MARINE_WATER_BASE_Y` 对齐。

### Decision 3: 同步/构建期 `SHA256SUMS` 校验与静态字面量动态 `import()` + 性能优化
- **包分发与校验边界**：
  - `3DModels` 构建 `v2.0.0` 并通过 `release:verify` 后，将产物同步至 `act-dev1/src/resources/simulations/pure-code-ships/v2.0.0/`；
  - `scripts/assets/validate-pure-code-ships.mjs`（替换 `package.json` 中的 `models:validate` GLB 校验）在同步、单测与 `npm run build` 期对磁盘 `release.json` + `SHA256SUMS` 执行严格逐字节 SHA-256 校验，任一文件漂移即 fail closed；
  - 浏览器运行时通过**静态字面量键控动态 `import()` 映射表**（7 个显式 `switch/case import('./v2.0.0/runtime/<shipId>.mjs')`）按船拆包加载，确保 Turbopack/Webpack 与 Next `build-next-with-trace-check.mjs` 及单一 `three` 兼容别名完全兼容。
- **性能与门禁清理**：
  - `applyFourierCoating` 预建 4096 项 sRGB LUT 与缓存三角函数表，默认分级边长降至 256×256；`msc-tessa`/`adora-magic-city` 细小附件按质量档分级关闭阴影，将 `lng-changheng` 涂装合成压低至 <100 ms、完整冷启动（含船体 CSG 并集）控制在 <800 ms；
  - 同步清理或更新依赖静态场景清单/GLB 的旧断言（`next.config.js` 涉及场景/旧船 Redirect 检查、`simulation-scene-pipeline.test.ts`、`simulation-scene-environment.test.ts`、`simulation-scene-drive-chain.test.ts`、`simulation-scene-wake.test.ts` 等）。

### Decision 4: 全纯代码大气、云层、水体与远近布景（TSL 优先，兼容 WebGPU & WebGL2）
- **后端约束**：`MarineCanvas` 对 WebGPU 与 WebGL2 fallback 均实例化 `WebGPURenderer`；严禁使用原始 GLSL `ShaderMaterial`。
- **大气、云层与 PMREM 缓存 (`EnvironmentScene` / `environment-radiance.ts`)**：
  - 相机相对全天穹顶，TSL 计算 Rayleigh + Mie + 太阳盘/日冕与双层平投+天顶衰减 FBM 云（无天顶空洞），覆盖全部 5 个预设；
  - 将 `environment-scene.tsx` 与 `environment-radiance.ts` 从仅支持 WebGLRenderer 的 `'three'` `PMREMGenerator`（及其 `'isWebGPURenderer' in gl` 跳过逻辑）迁移到 `three/webgpu` `PMREMGenerator` / 程序化等距柱状辐射度 `DataTexture`，按 `(renderer, presetId)` 缓存并在切换/销毁时释放。
- **水体泡沫与光学 (`comparison-water-material.ts` / `shared-ocean-surface.tsx`)**：彻底移除 `useTexture(skyTexture)` 与 `ocean-foam-noise-alpha.webp`，TSL 内置多尺度域扭曲 FBM/Voronoi 丝状泡沫、浪峰透射与 60 km 雾融，保留 FFT 与 `comparison-surface-history`。
- **3D 远景海岸与 5 套布局 (`scene-layout-objects.tsx` / `ice-contact-field.tsx`)**：移除 `env-*-alpha.webp`，改建 3D 分形海岸山脉/岛链、5 套多材质细节海洋构筑物及多面体碎裂积雪蓝缘浮冰，保持世界坐标锚定、距离 LOD、`InstancedMesh` 批处理与零物理副作用。

### Decision 5: 7×20 教学步骤联动与 4 附属页面差异化迁移
- **教学联动**：只读 `StepVisualLinkageSnapshot` 在 `Canvas` 内驱动关节、4 舱半透明液面指示、断缆安全状态、泥沙羽流与声光故障警示，严格遵守 `Minimal default teaching annotations`（零 DOM UI 改动、零内部节点文本标签）。
- **4 附属页面迁移**：
  - `src/app/page.tsx`（`ShipModelPreview`）：保留 `resolveHomeModelRenderMode` 弱网/卡片海报开关；动态 3D 转台替换为纯代码 7 船工厂并移除 `.glb` `MODEL_FORWARD`/`MODEL_YAW_ROTATION` 补偿。
  - `/simulations/fft-ocean-comparison`：统一使用纯代码船+大气/海面，保留 `wave-only`（隔离天空/云/泡沫/浅水特效）与无 `.glb` 的 `failAsset` 失败演练路径。
  - `/simulations/type055-model-candidate`：加载纯代码 `type055`，将 `window.__type055Qa`（`?lod=0|1|2`、`playAnimation`、`demo` 原生按需触发、`payload` 无外部 GLB 兼容契约）精准映射到纯代码接口。
  - `/simulations/network-check`：保持无 3D 画布运维页形态，将原 `.glb` Range 测速端点替换为同源非 GLB 样本/纯代码资产测速探测。

## Risks / Trade-offs

- **风险 1：`verify-release.mjs` 与旧单测硬编码节点名/旧贴图清单** → **缓解**：在 `3DModels` 同步升级 `pure-code-ship.test.mjs` 与 `verify-release.mjs`（校验统一场景轴、完整 `propulsionAnchors` 与包围盒 `<= 1e-3 m`）；在 `act-dev1` 明确列出并迁移受影响单测及 `models:validate`。
- **风险 2：`three/webgpu` `PMREMGenerator` 与 TSL 在双后端下的节点行为差异** → **缓解**：仅使用跨后端验证的 TSL 原语，并在 Phase 2 完成后使用真浏览器 Playwright 同时跑通 WebGPU 与 WebGL2（`forceWebGL`）截图与零控制台报错校验。
- **风险 3：Next.js Turbopack `three` 别名与 `3DModels` 仓库内无关脏目录** → **缓解**：静态字面量分船 `import()` Registry + `build-next-with-trace-check.mjs`；在 `3DModels` 提交/发布时严控路径为 `shared/pure-code-ship/` 和 `models/pure-code-ships/`，绝不触碰 `models/oc-avatar/`。
