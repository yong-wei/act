## 1. M0：OpenSpec 收口与公共类型桥

- [x] 1.1 归档既有已完成变更 `harden-control-odyssey-execution` 与 `unify-control-workbench-and-odyssey-ui` 并核验 `openspec/specs/` 完整性
- [x] 1.2 建立统一变更提案 `openspec/changes/refactor-and-elevate-control-odyssey/` 并通过 `openspec validate --strict`
- [x] 1.3 建立纯类型与常量桥 `src/lib/control-engine/odyssey-types.ts`，完整覆盖 v1 向后兼容及 v2 物理/硬件/校正/批重放契约

## 2. M1：Rust 数值内核与 Domain 单一真源

- [x] 2.1 在 `rust/control-engine/src/control_odyssey_runtime.rs` 实现 Lead/Lag/Lead-Lag Tustin 离散化、实用 PID（Anti-Windup + 可调 `T_f`）、2-DOF 前置滤波、VFB `K_vfb`、确定性传感器噪声/量化、执行器饱和/速率限幅、`invert()` 非有限数加固与 `replay_odyssey_run_json`
- [x] 2.2 在 `rust/control-engine/src/lib.rs`、`src/lib/control-engine/{types,client,server,wasm-browser,wasm-server}.ts` 与 `scripts/wasm/build-control-engine.mjs` 导出并密封 `replay_odyssey_run`，切断向 `src/resources/` 的反向依赖并清除 `client.ts` 中的 `Rust` 字眼，完成 WASM 构建与 `cargo test`
- [x] 2.3 在 `src/features/control-odyssey/domain/` 建设 15 关 5 海域、白银/黄金剥夺词条、`seedVersion = 2`（含 `levelId` 种子与 `|amplitude| >= 25`）、3 大硬件（Lv1–5）与规则/重放/撞壁诊断单一真源；保留旧路径薄重导出并删除 `engine/physics.ts`

## 3. M2：数据库收敛迁移与治理下游适配

- [x] 3.1 在 `prisma/schema.prisma` 新增 `ControlOdysseyProfile` 与 `ControlOdysseyRun` 及双向关联，并在本地/隔离测试 PostgreSQL 执行 Expand 迁移
- [x] 3.2 实现并验证 `scripts/db/backfill-control-odyssey-convergence.ts`（`--mode=dry-run|apply|verify`），完成老玩家进度保留、旧公式全额洗点退还与零误差对账
- [x] 3.3 执行 Contract 迁移清理已迁移 `SimulationLog (controlMode='GAME')` 并物理删除旧列；同步更新治理下游、seed 脚本、对应单测及 `test:migration-rehearsal`

## 4. M3：后端服务拆分、安全止血、AI 计费与 Arena 隔离

- [x] 4.1 拆分 `src/features/control-odyssey/{adapters,server,public-api.ts}` 五大服务，收薄 `src/app/actions/control-odyssey.ts` 并下线不安全 Action
- [x] 4.2 实现双态租约（`completedAt` / `arenaBridgeStatus`）、`difficultyScale` 全段恒定校验、Arena 彻底隔离、匿名榜单去除 `u.email` 与 `prismaArenaSubmissionStore` O(1) 查重
- [x] 4.3 新增 `POST /api/control-odyssey/ai-advice` 实现 20 积分原子预扣/退款与安全限幅推荐参数；收敛并加固 `/api/log/frontend`（401/4KB/429）；修复 `arena-odyssey-bridge-shell.test.ts` 并同步 Action/DB 测试

## 5. M4：深海 AUV 前端引擎、7 层渲染与 UI 升级

- [x] 5.1 在 `src/features/control-odyssey/hooks/*.tsx` 与 `ui/` 实现 7 层矢量深海 AUV 渲染（`GameRenderer.ts`）、`useId()` 隔离的 `AuvAvatar.tsx`、海图选关、幽灵航迹、撞壁智能归因与 `<150ms` 原地重飞、`T` 键实时调参抽屉、Web Audio 深海音效、同源方框图与升级示波器
- [x] 5.2 收敛 `src/resources/interactive-learning/control-odyssey/index.tsx` 为支持 `showEducation` 与教案嵌入的薄壳，配置 `AppShell` `fillViewport={true}`、单点 `JourneyCompanionBar`、通关即时刷新 Arena 官方分、修复 `VICTORY` 同步竞态，并为 `/interactive-learning/resources/control-odyssey-v1/ship` 增加管理员/开发态守卫

## 6. M5：契约测试同步、双端双主题 E2E 与集成验收

- [x] 6.1 同步更新 `control-odyssey-ui-unification.test.ts`、`control-odyssey-rust-runtime.test.ts`、`practice-live-control-engine.test.ts`、`resource-react-doctor-regression.test.ts`、`platform-appshell-contract.test.ts` 等全套 Vitest 与治理检查
- [x] 6.2 扩展并运行 `tests/control-odyssey.spec.ts`（桌面端 + `390×844` 移动端、浅色 + 深色双主题、真实 LLM `/api/control-odyssey/ai-advice` 闭环、Arena 官方提交闭环），通过全量门禁并精准本地提交
