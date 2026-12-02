## Context

本平台已完成 `rust/control-engine` 的六自由度物理真值（`sixdof`）和经典控制分析（`analysis`）构建，并且前端存在全量 `control_engine` 与仅分析 `control_analysis`（gzip $\le 512\,\text{KiB}$）两套编译产物。但 Arena 白盒评估仅对 `pid` 与 `serial-compensator` 接入 `ControlAnalysisResult`，其余三种方法回退到 TS 启发式 `estimateMetrics`；黑盒实验、预览与官方评估分别使用随机/TS 欧拉二阶近似与简化 `arena_preview.rs`，与课程/实验空间同一物理真值不一致。同时，Control Workbench 尚无 Prisma 云端持久化模型。

## Goals / Non-Goals

- **Goals**:
  1. 在不使紧凑分析包 `control_analysis` 超出 512 KiB gzip 预算的前提下，在 `rust/control-engine/src/analysis/` 中完整实现 5 种白盒控制方法的闭环分析、稳定判据、舒适带峰值、隐藏扰动工况评估与真实 $\int u^2\,dt$ 控制能耗计算。
  2. 在 `rust/control-engine/src/sixdof/` 中建立通用船舶黑盒适配器接口并接入 `cruise-adora` 六自由度内核，统一驱动黑盒公开实验数据集生成、虚拟仿真预览与隐藏官方多工况评估。
  3. 废弃 TS 侧物理积分器与启发式指标估计，清理 `whitebox-evaluator.ts` 与 `blackbox-official-metrics.ts` 中的 TS 数值旁路，升级至 `analysis-whitebox-v2` 与 `blackbox-official-v2`，维持 v1 历史榜单隔离策略。
  4. 新增 `ControlWorkbenchState` 与 `ControlWorkbenchSnapshot` 数据库模型、SQL 迁移和登录态 CRUD API，完成云端持久化接入。
- **Non-Goals**:
  - 本变更不修改 Control Workbench 与 Control Odyssey 的三栏重构或视觉样式（归属 Change 2）。
  - 本变更不重构 Arena 学生大厅、详情页与教师端发布报告页 UI（归属 Change 3）。
  - 本变更不开放邮轮 `cruise-adora` 以外其余 6 型船舶作为黑盒竞技对象，仅预留多船型适配器契约与注册表。
  - 本变更不开启 `code-controller` 在线代码沙盒。

## Decisions

### 1. 浏览器紧凑 WASM 与服务端权威 WASM 分层
- **Decision**: 工作台实时白盒调参（含全部 5 种方法）调用紧凑浏览器包 `control_analysis`；所有白盒官方提交与全部黑盒实验/预览/官方评估统一走服务端全量 `control_engine` WASM 门面（`src/lib/control-engine/server.ts`）。
- **Rationale**: `sixdof` 含水动力与环境扰动模型，若打包进分析包将显著突破 512 KiB gzip 限制，同时服务端独占黑盒真值参数可以彻底杜绝客户端逆向或泄漏隐藏工况/真实模型参数。

### 2. 白盒进阶控制求解落点（`analysis/arena_advanced.rs`）
- **Decision**: 所有白盒扩展求解放在 `rust/control-engine/src/analysis/arena_advanced.rs`，仅依赖 `analysis/` 自身连续/离散传函、阶跃响应与根轨迹计算模块，零引入 `sixdof/` 依赖：
  - `composite-compensation`: 前馈支路与反馈主控制器联合构建闭环传递函数与等效执行器通路，计算真实时域阶跃/斜坡跟随与抗扰曲线，提取 `controlSignal` 与 $\int u^2\,dt$ `controlEnergy`。
  - `mpc`: 基于受控对象零阶保持离散化状态空间，在预测时域 $N_p$、控制时域 $N_u$ 与权重 $(Q, R)$ 下求解带控制幅值饱和裁剪（projected gradient / active clipping over horizon）的滚动时域控制序列并前向仿真。
  - `optimized-pid`: 在给定目标性能权重与参数搜索边界内执行确定性多尺度网格+Nelder/坐标细化搜索（deterministic bounded search），输出最优增益并运行完整闭环响应。
  - **扰动与舒适带指标**：支持可选 `perturbationScenarios`（标称 + 增益/时间常数/海况扰动包线），在 Rust 中输出 `closedLoopStable`、`comfortBandPeak` 与 `hiddenScenarioWorst`；`task-ship-roll-comfort` 与 `task-ship-roll-robust-disturbance` 通过同一接口获取真值，不再卡死在 `analysis_metrics_available`。

### 3. 六自由度黑盒通用适配器与单船落地（`sixdof/arena_blackbox.rs`）
- **Decision**: 在 `rust/control-engine/src/sixdof/arena_blackbox.rs` 定义通用黑盒船舶适配器契约（如 `BlackBoxVesselProfile` / `ArenaVesselBlackBoxAdapter`），首期注册并实现 `cruise-adora`（对应 `VesselId::CruiseAdora` / `FleetSimulation` 横摇通道与减摇鳍执行器 `fin_deg` 约束），复用 `FleetSimulation` 步进器执行三种权威能力：
  1. `arena_blackbox_experiment`: 按激励类型（PRBS / Chirp / Step）与舵/鳍角限幅驱动 `FleetSimulation`，生成含过程噪声与确定性 `datasetHash` 校验支承的时间序列（`t`, `u`, `y`）。
  2. `arena_cruise_roll_preview`: 替换原有二阶 `arena_preview.rs`，基于用户控制器（PID / Lead-Lag / 线性反馈）闭环驱动 `FleetSimulation` 并返回可展示横摇预览曲线（严格不返回隐藏真值参数或隐匿工况）。
  3. `arena_blackbox_official_eval`: 对提交控制器运行多组服务端隐藏风浪流与海况包线，输出跟踪误差（RMSE/IAE）、最差偏离、`controlEnergy`（$\int u^2\,dt$）、饱和/超限违约次数、平滑度、辨识拟合度与抗扰恢复时间，并仅暴露脱敏汇总与场景版本标识。
- **Rationale**: 既彻底消除前后端仿真真值割裂，也为后续开放其余船型提供单点注册扩展位。

### 4. 协议版本演进与榜单隔离
- **Decision**: 将官方协议常量切换为 `analysis-whitebox-v2` 与 `blackbox-official-v2`，所有新官方评测统一写入 v2；排行榜默认过滤仅命中当前有效官方协议（含 `analysis-whitebox-v2`、`blackbox-official-v2`，并在支持时向后兼容策略下按 `includeLegacyProtocols=true` 暴露 `whitebox-v1` / `analysis-whitebox-v1` / `template-whitebox-v1` / `blackbox-v1` / `blackbox-official-v1`）。
- **Rationale**: v1 含 TS 启发式分数及简化二阶得分，不可与 Rust 6DOF/真值闭环求解结果同榜混排；保留 `includeLegacyProtocols` 可满足教师复盘与历史成绩归档查阅。

### 5. 控制工作台云端持久化模型
- **Decision**: 在 `prisma/schema.prisma` 中新增：
  - `ControlWorkbenchState`: 以 `userId + scopeKey` 唯一索引存储激活预设（classic / composite / predictive / blackbox / odyssey）、当前选中对象/Arena 任务/Odyssey 关卡、三栏折叠或面板配置 JSON、控制器参数草稿 JSON 与最近运行摘要引用，`updatedAt` 时间戳用于乐观同步。
  - `ControlWorkbenchSnapshot`: 归属 `userId`，记录快照名称、工作区分类、参数配置、对比指标摘要、备注与关联 `taskId/sessionId`，支持列表、创建、重命名与删除。
- 所有 `/api/control-workbench/**` 路由强校验登录态并限定 `where: { userId: session.user.id }` 越权隔离。

## Risks / Trade-offs

- **紧凑 WASM 体积风险**: 向 `analysis/` 添加 MPC 与确定性搜索求解可能略微增大 `control_analysis_bg.wasm`。应对：不引入外部大 crate，复用现有 `nalgebra` 或轻量固定维度矩阵函数，并在每次改动后运行 `wasm:build:control-engine` 校验 gzip $\le 512\,\text{KiB}$ 门禁。
- **6DOF 单次仿真耗时风险**: `FleetSimulation` 若步数过多且嵌套多组隐藏工况可能增加服务端延迟。应对：合理固定 `dt`（与 `SimulationClock` 或 `sixdof` 步长对齐，如 `dt = 0.05s` 或 `0.1s` 内积分）并控制隐藏工况序列长度在数十秒级，单次官方黑盒评估耗时控制在毫秒级到百毫秒级并补充 Rust benchmark/test 断言。
- **既有测试基线变更风险**: 已有依赖 `estimateMetrics` 固定数值或 `v1` 协议常量的单测会因真值升级而更新预期。应对：严格区分协议版本测试与行为契约测试，在确认数值真值合理后同步更新相关断言。
