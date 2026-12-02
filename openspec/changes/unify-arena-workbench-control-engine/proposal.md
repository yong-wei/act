## Why

当前竞技场（Arena）的进阶白盒方法（`composite-compensation`、`mpc`、`optimized-pid`）与黑盒实验/预览/官方评估仍存在 TypeScript 启发式或二阶简化求解旁路，导致 `task-ship-roll-comfort`、`task-ship-roll-robust-disturbance` 等任务长期失效且黑盒评估未锚定平台真值。同时，控制工作台的布局配置、草稿与快照仍仅依赖本机存储，缺少跨设备同步。本次变更以独立可验证的第一阶段工程先行落地统一 Rust 计算内核、v2 评估协议与工作台云端持久化底座，为后续工作台及竞技场 UI 改版提供可靠真值与同步能力。

## What Changes

- **统一白盒控制求解与指标提取（Rust `control-engine/analysis`）**：在轻量级分析内核中新增复合补偿（`composite-compensation`）、有界线性预测控制（`mpc`）与确定性搜索最优 PID（`optimized-pid`）闭环时域/频域求解，新增 `closedLoopStable`、`comfortBandPeak`、`hiddenScenarioWorst`、真实积分控制能耗 `controlEnergy`（$\int u^2\,dt$）与执行器时序 `controlSignal`；移除 TS 侧 `estimateMetrics` 启发式与 `isHurwitzStable` Routh-Hurwitz 旁路；保留紧凑浏览器分析 WASM 包（gzip $\le 512\,\text{KiB}$）用于工作台实时调参，官方提交统一走服务端 Rust WASM 重算。
- **统一黑盒六自由度真值与通用船舶适配器抽象（Rust `control-engine/sixdof`）**：基于平台真值 `FleetSimulation`（首期仅启用 `cruise-adora` 邮轮横摇减摇鳍对象）构建统一黑盒公开实验采样、虚拟仿真预览与隐藏官方多工况回放接口，替代 TS 二阶欧拉循环与简化的 `arena_preview.rs`，并保留对客户端隐藏黑盒参数与完整隐匿工况轨迹的不变量。
- **BREAKING（评估协议升级与榜单隔离）**：白盒官方协议从 `analysis-whitebox-v1` / `template-whitebox-v1` 升级为 `analysis-whitebox-v2`，黑盒官方协议从 `blackbox-official-v1` 升级为 `blackbox-official-v2`；默认排行榜仅展示现行 v2 协议成绩，历史 v1 记录继续通过 `includeLegacyProtocols` 显式只读检索与标识。
- **控制工作台云端持久化**：新增 Prisma 模型 `ControlWorkbenchState` 与 `ControlWorkbenchSnapshot` 及 PostgreSQL 迁移脚本，提供登录态 CRUD API，支持工作台视图布局、控制器草稿、任务绑定、多工况参数与命名快照的跨设备同步。

## Capabilities

### New Capabilities
- `control-workbench-cloud-persistence`: 控制工作台视图配置、草稿状态与命名快照的 PostgreSQL 云端持久化与登录态 API 同步能力。

### Modified Capabilities
- `arena-analysis-whitebox-evaluation`: 扩展白盒分析官方评估范围至全部五种控制器方法，补充真实闭环稳定性、舒适带峰值、隐匿扰动最差值与真实执行器控制能耗提取，停用 TS 启发式模板估算并将官方协议升级至 `analysis-whitebox-v2`。
- `arena-blackbox-official-evaluation`: 将黑盒公开实验生成与隐藏官方多工况评估切换至 Rust `sixdof` 邮轮六自由度仿真内核并建立通用船舶黑盒适配器边界，将官方协议升级至 `blackbox-official-v2`。
- `arena-preview-control-engine`: 将竞技场黑盒控制器虚拟仿真预览统一切换至服务端 Rust `sixdof` 仿真输出，消除简化二阶横摇近似。
- `arena-legacy-leaderboard-policy`: 更新默认排行榜协议基线以兼容并隔离 `analysis-whitebox-v2` 与 `blackbox-official-v2`，将 v1 协议继续按历史协议隔离。

## Impact

- **Rust/WASM**：`rust/control-engine/src/analysis/`、`rust/control-engine/src/sixdof/`、`rust/control-engine/src/virtual_simulation_runtime.rs`、`rust/control-engine/src/arena_preview.rs`、`src/lib/control-engine/` 及生成的 WASM 包（含 `control_analysis` 紧凑包体积门禁）。
- **Arena 评估与榜单**：`src/features/arena/evaluation/`、`src/features/arena/blackbox/`、`src/features/arena/adapters/`、`src/features/arena/leaderboards/`、`src/features/arena/submissions/` 与相关 API 路由。
- **Database & API**：`prisma/schema.prisma`、`prisma/migrations/`、`src/features/control-workbench/persistence/` 及 `/api/control-workbench/**` 路由。
