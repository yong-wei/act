## 1. Rust 控制引擎白盒进阶求解与指标扩展

- [x] 1.1 在 `rust/control-engine/src/analysis/` 新增 `arena_advanced.rs` 并接入 `analysis/mod.rs`，支持 `composite-compensation`、有界线性 `mpc`、确定性搜索 `optimized-pid` 闭环求解（仅依赖 `analysis/` 轻量模块）
- [x] 1.2 在 `ControlAnalysisResult` 与请求契约中输出 `closedLoopStable`、`comfortBandPeak`、`hiddenScenarioWorst`、真实控制能耗 `controlEnergy`（$\int u^2\,dt$）及 `controlSignal` 曲线，并支持多工况 `perturbationScenarios` 计算
- [x] 1.3 添加 Rust 单元测试覆盖全部五种白盒方法及稳定性/舒适带/抗扰边界

## 2. Rust 六自由度黑盒通用适配器与单船真值落地

- [x] 2.1 在 `rust/control-engine/src/sixdof/` 新增 `arena_blackbox.rs`，抽象通用黑盒船舶适配器契约并注册实现 `cruise-adora` 六自由度内核接入
- [x] 2.2 在 `virtual_simulation_runtime.rs` 接入 `arena_blackbox_experiment`、`arena_blackbox_official_eval` 及由六自由度真值驱动的 `arena_cruise_roll_preview`（替换 `arena_preview.rs` 简化二阶近似）
- [x] 2.3 添加 Rust 单元测试校验实验采样、预览与隐藏多工况评估结果一致性与脱敏契约
- [x] 2.4 执行 `rtk npm run wasm:build:control-engine` 验证全量包与 `control_analysis` 紧凑包（gzip $\le 512\,\text{KiB}$）构建成功

## 3. TS 控制引擎门面、Arena 评估器与 v2 协议切换

- [x] 3.1 扩展 `src/resources/control-system/analysis/types.ts`、`src/lib/control-engine/types.ts`、`server.ts`、`client.ts` 与 `arena-preview-support.ts`，接入新增白盒求解结果与六自由度黑盒服务端能力
- [x] 3.2 更新 `controller-to-analysis-request.ts`、`metric-extraction.ts`、`whitebox-metric-provider.ts` 与 `whitebox-evaluator.ts`，废弃 TS `estimateMetrics` 与 `isHurwitzStable`，升级至 `analysis-whitebox-v2`，验证 `task-ship-roll-comfort` 与 `task-ship-roll-robust-disturbance` 通过硬约束
- [x] 3.3 切换 `src/features/arena/blackbox/experiment.ts`、`src/features/arena/evaluation/blackbox-official-metrics.ts` 与 `blackbox-scenario-set.ts` 至服务端 Rust 6DOF 调用，升级至 `blackbox-official-v2`
- [x] 3.4 更新 `protocol-versions.ts` 及排行榜/提交过滤逻辑，将 v2 设为默认官方协议且保留 `includeLegacyProtocols` 对 v1 历史数据的显式检索与标识

## 4. 控制工作台云端持久化模型与 API

- [x] 4.1 在 `prisma/schema.prisma` 新增 `ControlWorkbenchState` 与 `ControlWorkbenchSnapshot` 模型（含 `User` 关联与唯一索引）并新增 PostgreSQL 迁移文件
- [x] 4.2 实现 `src/features/control-workbench/persistence/cloud-store.ts` 及 `/api/control-workbench/state`、`/api/control-workbench/snapshots`、`/api/control-workbench/snapshots/[snapshotId]` 登录态越权校验接口
- [x] 4.3 运行 `rtk npx prisma validate` 与 `rtk npx prisma generate`

## 5. 全量验证与独立代理审核

- [x] 5.1 补充并更新 Arena 白盒 v2、黑盒 6DOF v2、榜单隔离、紧凑 WASM 与工作台云端持久化单元测试
- [x] 5.2 通过 `cargo test`、`wasm:build:control-engine`、相关 Vitest 用例、`rtk npm run typecheck`、定向 `eslint` 与 `openspec validate --strict`
- [x] 5.3 调用只读独立子代理按仓库 Code Review Rules 对 Change 1 变更执行审查并修复任何 P0/P1 问题
