## Why

「控制奥德赛」当前仍存在四类结构性瓶颈：
1. 数值内核缺少串联校正（Lead / Lag / Lead-Lag）、2-DOF 给定前置滤波、抗积分饱和与可调微分滤波时间常数、确定性传感器噪声与执行器饱和/速率限幅，且缺少单次服务端批重放导出与矩阵求逆非有限数防护；旧 `src/lib/control-engine/{client,server}.ts` 反向依赖 `src/resources/...`，序列关卡种子未混入 `levelId` 且可能生成 `0` 幅值幽灵阶跃。
2. 档案与运行数据分散在 `StudentProfile.control*` 与 `SimulationLog.odyssey*` 宽列中，存在类型冗余与索引缺失；老玩家参数等级上限与新版硬件能力模型尚未完成无损收敛。
3. 后端业务逻辑集中于 `src/app/actions/control-odyssey.ts`，存在 `saveControlAiHistory` / `redeemControlAICredits` 无扣费写盘漏洞、尾帧 `difficultyScale` 调整绕过、单字段租约混淆普通完成态与 Arena 桥接状态、匿名榜单泄露 `u.email`、以及对无鉴权 `/api/log/frontend` 的调用。
4. 前端仍沿用简陋赛道与模块级全局状态，缺少深海 AUV 7 层矢量渲染、SVG `useId()` 隔离、海图战役选关、历史最佳幽灵航迹、撞壁智能归因与原地重飞、飞行中 `T` 键实时调参、与 Rust 同源的方框图与工程示波器、单点 `JourneyCompanionBar` 与胜利后 `VICTORY` 同步竞态修复，以及面向 `/interactive-learning/resources/control-odyssey-v1/ship` 的访问守卫。

## What Changes

- **Rust 数值内核、公共类型桥与领域单一真源**：建立 `src/lib/control-engine/odyssey-types.ts` 切断反向依赖；在 `rust/control-engine/src/control_odyssey_runtime.rs` 新增 Lead/Lag/Lead-Lag Tustin 离散化、2-DOF 前置滤波、VFB `K_vfb` + `τ`、实用 PID（Anti-Windup + 可调 `T_f`）、确定性传感器噪声/量化、执行器饱和/速率限幅（v2 跳过旧 `ControllerLimits` 分项零值陷阱）、消除 `invert()` panic、新增 `replay_odyssey_run_json` 批重放并同步 WASM 构建密封；在 `src/features/control-odyssey/domain/` 建立 15 关 5 海域、白银/黄金固定工况剥夺词条、`seedVersion = 2`（混入 `levelId` 且 `|amplitude| >= 25`）、3 大虚拟硬件（Lv1–5）与统一规则真源，同时保持 `level-1` 青铜 `Kp=1.6 -> 2.8s` 标定和 `±8px` 碰撞核不变。
- **三表数据收敛、两步安全迁移与全额洗点退款**：通过 Expand → `scripts/db/backfill-control-odyssey-convergence.ts`（`dry-run|apply|verify`）→ Contract 仅在本地开发库与隔离测试 PostgreSQL 中演进，收敛至 `ControlOdysseyProfile` + 平台标准 `SimulationRun`/`SimulationTrace` + 1:1 `ControlOdysseyRun`，100% 保留老玩家关卡进度与已解锁结构并按旧公式 `basePrice × 2^(L-1)` 全额退还历史投入积分；同步切换治理下游与 seed 脚本。
- **后端服务拆分、安全止血与 Arena 隔离**：在 `src/features/control-odyssey/{adapters,server}/` 拆分 `account-service`、`run-submission-service`、`arena-bridge-orchestrator`、`leaderboard-service`、`ai-advisor-service`，收薄 `src/app/actions/control-odyssey.ts`；强制 `difficultyScale` 全段恒定；拆分 `completedAt` 与 `arenaBridgeStatus` 双态租约并消除自旋等待；彻底隔离 Arena 官方评定与普通进度/普通榜单；匿名榜单移除 `u.email`；新增 `POST /api/control-odyssey/ai-advice` 实现原子预扣 20 积分与失败退款；收敛并加固 `/api/log/frontend`（401/4KB/429）；优化 `prismaArenaSubmissionStore` 定向查重。
- **深海 AUV 前端引擎、7 层渲染与壳层一致性**：将 UI 与 Hooks 收拢至 `src/features/control-odyssey/{ui,hooks}/`，`src/resources/interactive-learning/control-odyssey/index.tsx` 退回为支持教案嵌入（消费 `showEducation`、解除 `useSearchParams` 硬绑定）的薄适配壳；重构 `GameRenderer.ts`（HiDPI 7 层深海 AUV 矢量渲染、休眠循环、`getSimulationDeltaFromMilliseconds`）、`AuvAvatar.tsx`（`useId()` 隔离 SVG ID）、海图选关、幽灵航迹、撞壁诊断与 `<150ms` 重飞、`T` 键实时调参、Web Audio 深海音效、同源方框图与示波器、单点 `JourneyCompanionBar` 与通关即时刷新 Arena 顶栏分、修复 `VICTORY` 自动同步 `useEffect` 竞态，并为 `/interactive-learning/resources/control-odyssey-v1/ship` 增加管理员/开发态守卫。

## Capabilities

### New Capabilities

无。所有能力均落在现有受管规范的演化边界内，继续保留 `control-odyssey-settling-time-semantics` 与 `arena-odyssey-submission-bridge` 既有契约语义不变。

### Modified Capabilities

- `control-odyssey-execution`: 扩展 v2 数值内核（Lead/Lag/Lead-Lag、2-DOF、VFB `K_vfb`、Anti-Windup/可调 `T_f`、传感器噪声/量化、执行器饱和/速率限幅、`replay_odyssey_run_json`）、公共类型桥与领域单一真源、`difficultyScale` 全段恒定、三表数据收敛与全额洗点退款、双态租约与无自旋重入、匿名榜单去 `email`、AI 建议原子预扣/退款闭环。
- `control-odyssey-shell-and-readiness`: 升级 `AppShell` `fillViewport={true}` 一屏舞台、7 层深海 AUV 矢量渲染、SVG `useId()` 隔离、海图选关、实时调参/幽灵航迹/撞壁归因与同源方框图/示波器、教案薄嵌入解耦、`VICTORY` 同步竞态修复与 `/ship` 实验室权限守卫。
- `arena-odyssey-assigned-level-access`: 强化 Arena 官方锁定参数/硬件配置展示与普通进度/普通榜单/硬件升级的彻底隔离，统一单点 `JourneyCompanionBar` 渲染并在通关后即时刷新顶栏官方分。

## Impact

- **公共类型与数值内核**：`src/lib/control-engine/odyssey-types.ts`、`rust/control-engine/src/{lib.rs,control_odyssey_runtime.rs}`、`src/lib/control-engine/{types,client,server,wasm-browser,wasm-server}.ts`、`scripts/wasm/build-control-engine.mjs`、`src/resources/control-system/wasm/**`。
- **领域、服务端与入口动作**：`src/features/control-odyssey/{domain,adapters,server,hooks,ui,public-api.ts}`、`src/app/actions/control-odyssey.ts`、`src/app/api/control-odyssey/ai-advice/route.ts`、`src/app/api/log/frontend/route.ts`、`src/features/arena/{submissions/prisma-store.ts,odyssey/*}`。
- **数据库与治理下游**：`prisma/schema.prisma`、Expand/Contract 两步迁移、`scripts/db/backfill-control-odyssey-convergence.ts`、`src/lib/data-governance/*`、`src/features/ai/ai-workshop-collections.server.ts`、seed 与验证脚本。
- **页面与契约测试**：`src/resources/interactive-learning/control-odyssey/*`、`src/app/interactive-learning/control-odyssey/page.tsx`、`src/app/interactive-learning/resources/control-odyssey-v1/ship/*`、相关 Vitest 与 `tests/control-odyssey.spec.ts`。

## Non-goals

- 不引入第三方游戏引擎或物理框架替代 Rust 内核与 Canvas 2D 渲染管线。
- 不修改 `level-1` 青铜 `Kp=1.6 -> 2.8s` 调节时间标定、`±8px` 碰撞核及 `调节时间` 术语语义。
- 不触碰、连接或迁移任何远端/生产环境数据库，不修改无关工作区脏文件（`course-content/**`、`next.config.js`、`scripts/build.sh` 等）。