## Context

「控制奥德赛」在完成 `harden-control-odyssey-execution` 与 `unify-control-workbench-and-odyssey-ui` 后，具备了基本的固定步长输入重放和 `AppShell` 集成，但模块边界跨越 `src/lib` → `src/resources` 反向依赖、数据持久化仍寄生于 `StudentProfile` 与 `SimulationLog` 冗余列、后端 Action 存在权限与租约竞态漏洞，且前端缺少完整控制工程组件（串联校正、2-DOF、执行器/传感器物理约束）与深海 AUV 教学视觉反馈。

本次 `refactor-and-elevate-control-odyssey` 遵循模块化单体规范（`architecture-fitness`），将领域模型、适配器、服务端编排、前端 Hooks 与 UI 统一收敛至 `src/features/control-odyssey/`，并通过 `src/lib/control-engine/odyssey-types.ts` 与 `public-api.ts` 建立清晰的单向依赖边界。

## Goals / Non-Goals

**Goals:**
- 建立 `src/lib/control-engine/odyssey-types.ts` 作为类型与纯常量桥，彻底消除 `src/lib/control-engine` 对 `src/resources/` 的反向引用。
- 在 `rust/control-engine` 内核中完成 Lead/Lag/Lead-Lag（Tustin）、2-DOF、VFB `K_vfb`、Anti-Windup + 可调 `T_f`、确定性噪声/量化、执行器饱和/速率限幅与 `replay_odyssey_run_json` 单次批重放，并保持 `level-1` 青铜 `Kp=1.6 -> 2.8s` 标定和 `±8px` 碰撞核不变。
- 完成 `ControlOdysseyProfile` + `SimulationRun`/`SimulationTrace` + `ControlOdysseyRun` 三表收敛，确保老玩家 100% 保留关卡进度/已解锁结构并获得旧公式全额洗点积分退还。
- 拆分 5 个服务端业务模块，堵住 AI 无扣费写盘、尾帧加速作弊、`completedAt`/`arenaBridgeStatus` 混淆、榜单 `email` 泄露及 `/api/log/frontend` 未鉴权端点。
- 交付 7 层矢量深海 AUV 渲染、海图选关、幽灵航迹、撞壁归因与 `<150ms` 原地重飞、同源方框图与示波器、单点 `JourneyCompanionBar` 与管理员/开发态守卫的 AUV 实验室页面。

**Non-Goals:**
- 不引入第三方游戏引擎或 TypeScript 物理积分器。
- 不连接、迁移或修改远端/生产环境数据库。
- 不改动无关工作区脏文件（`course-content/*`、`next.config.js`、`scripts/build.sh` 等）。

## Decisions

### 1. 公共类型桥与单向依赖边界
将所有跨 Rust 桥接、Domain、Server 与 UI 共享的基础控制契约类型与常量定义在 `src/lib/control-engine/odyssey-types.ts`，禁止其导入 `src/resources/`、`src/features/`、`react`、`next` 或 `prisma`。`src/lib/control-engine/{client,server}.ts` 仅依赖 `./odyssey-types`；`src/features/control-odyssey/domain/` 保持纯 TS；所有外部模块通过 `src/features/control-odyssey/public-api.ts` 访问领域能力；`src/features/control-odyssey/hooks/*.tsx` 统一采用 `.tsx` 扩展名遵守 `architecture-fitness`。

### 2. Rust 数值内核双轨兼容与零偏差批重放
在 `SimulationController` 中以 `actuator: Option<ActuatorConfig>` 区分 v1 与 v2：当 `actuator.is_some()` 时跳过旧 `ControllerLimits` 分项 `limit_value(..., None) => 0.0` 截断，由总推力与速率限幅统一约束；`actuator.is_none()` 时保持历史单测 100% 兼容。新增 `replay_odyssey_run_json` 在单次 WASM 调用内复用同一 `compute_simulation_step_inner`、地形推进与 `±8px` 碰撞核，消除跨边界 JSON 往返开销并保证与逐步仿真偏差 `<= 1e-12`。`invert()` 通过有限性校验与安全比较消除 panic。

### 3. Expand → Backfill/Verify → Contract 两步安全迁移
先在 Migration A 新增 `ControlOdysseyProfile`、`ControlOdysseyRun` 与外键/复合索引；通过可重入脚本 `scripts/db/backfill-control-odyssey-convergence.ts` 支持 `--mode=dry-run|apply|verify` 在本地与隔离测试 PostgreSQL 中完成全量迁移与积分守恒核对（`error === 0`）；随后在 Migration B 清理已迁移 `SimulationLog(controlMode='GAME')` 并物理删除 `StudentProfile.control*` 4 列与 `SimulationLog.odyssey*` 7 列，同步切换全部治理下游与 seed 脚本。

### 4. 双态租约、AI 原子预扣与 Arena 彻底隔离
将运行提交的完成时间戳 `completedAt` 与 Arena 桥接状态 `arenaBridgeStatus` 分离：永久性拒绝立即释放租约并写 `failed_permanent`，瞬态错误写 `failed_retryable` 允许安全重试，并发占位直接返回 `{ status: 'pending', retryAfterMs: 400 }` 而非同步自旋。Arena 指派运行绝不更新普通积分、普通进度或普通排行榜。AI 建议改走 `POST /api/control-odyssey/ai-advice`，在账户锁内先预扣 `20` 积分，LLM 失败或解析失败立即原子退款，成功才写入 `<=16KB` 历史并返回经服务端硬件/能力限幅的 `recommendedParams`。

### 5. 深海 AUV 前端引擎与双主题单点壳层
`GameRenderer.ts` 使用 7 层矢量深海绘景与休眠动画循环，结合 `SimulationClock` 固定步长推进；`AuvAvatar.tsx` 将渐变/滤镜 SVG ID 迁入 JSX 并用 `useId()` 隔离；`index.tsx` 通过 props/安全 wrapper 兼容 `showEducation` 与教案嵌入而无 `useSearchParams` 硬耦合；`useOdysseySync.tsx` 按 `runId` 锁存单次提交消除 `VICTORY` 自动提交卡在 `'pending'`；`OdysseyArenaBridgeShell` 取消重复 `AdaptivePathJourneyControlForArenaTask` 渲染并通过自定义事件实时刷新官方分。

## Risks / Trade-offs

- **v1 历史录像重放与新硬件体系兼容** → 保留 `seedVersion: 1 | 2` 与 `trace.version: 1 | 2` 双版本支持，`actuator.is_none()` 保留旧限幅路径，确保历史记录与原有 `2.8s` 标定不漂移。
- **两步迁移窗口期治理查询兼容性** → 在同一变更批次内同步更新 `profile-simulation-evidence.ts`、`ai-workshop-collections.server.ts`、`sar-refresh.ts`、`evidence-source-catalog.ts` 及全部单测，并通过 `test:migration-rehearsal` 与隔离 PostgreSQL 验证。
- **AI 外部依赖不稳定导致用户扣费损失** → 严格采用账户锁内预扣 + `try/catch` 原子退款事务，保证任何异常路径下积分守恒。

## Migration Plan

仅针对本地开发库与隔离测试 PostgreSQL 执行 Expand → Backfill/Verify → Contract 迁移流程，严禁操作任何远端或生产数据库；`npm run test:migration-rehearsal` 与 `backfill-control-odyssey-convergence.ts --mode=verify` 通过后方可进入后续发布评审。
