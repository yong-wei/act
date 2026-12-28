## MODIFIED Requirements

### Requirement: New Odyssey rewards require server-verified completion
系统 SHALL 依据有界的运行输入记录（支持 `version: 1` 历史兼容与 `version: 2` 恒定 `difficultyScale`、`seedVersion: 2` 及校正/2-DOF/硬件规格）在服务端单次批重放复核新运行，并使用复核指标计算既有评分公式；客户端分数、指标、完成标记或运行中篡改 `difficultyScale` MUST NOT 单独触发积分、关卡进度或学习完成证据。

#### Scenario: Forged or incomplete result
- **WHEN** 登录用户提交虚构分数、缺失运行记录、非法参数、未完成的运行或运行中途变更 `difficultyScale` 的记录
- **THEN** 系统 MUST 拒绝未验证的奖励与进度更新，并返回可理解的失败结果。

#### Scenario: Manual and adjusted automatic runs
- **WHEN** 用户完成含手动输入或运行中参数调整（含 Lead/Lag/Lead-Lag、2-DOF、`K_vfb`、`T_f`）的合法运行
- **THEN** 服务端 MUST 通过 `replay_odyssey_run_json` 重放实际输入并计算游戏成绩，而非用最后一组参数代替整次运行。

#### Scenario: Duplicate verified run
- **WHEN** 同一用户重试已验证的同一运行
- **THEN** 系统 MUST 使用最初持久化的验证记录，并至多发放一次普通奖励；普通运行完成时间 `completedAt` 与 Arena 桥接状态 `arenaBridgeStatus` MUST 独立演进，永久性 Arena 拒绝不得阻塞或覆盖已完成普通状态。

#### Scenario: Legacy record and full hardware refund migration
- **WHEN** 老玩家账户从旧版 `StudentProfile.control*` 与 `SimulationLog.odyssey*` 收敛迁移至 `ControlOdysseyProfile`、`SimulationRun`/`SimulationTrace` 与 `ControlOdysseyRun`
- **THEN** 既有历史成绩与已解锁关卡进度及控制器/模块 MUST 100% 保留可读，按旧公式 `basePrice × 2^(L-1)` 退还的全部历史升级积分（含无效 `PID`）MUST 守恒计入 `credits` 并展示一次性中文返还公告，且系统 MUST NOT 基于未经验证的旧载荷补发新奖励。

### Requirement: Odyssey account mutations preserve concurrent updates
系统 SHALL 在 `ControlOdysseyProfile` 账户锁事务内原子核验并修改积分、已解锁结构、三大虚拟硬件等级（`actuator`、`sensor`、`avionics`，Lv1–5）和关卡进度；AI 调参建议 MUST 通过 `POST /api/control-odyssey/ai-advice` 原子预扣 20 积分并在调用或解析失败时立即原子退款；不同运行与账户操作 MUST NOT 使用旧快照覆盖其他成功操作。

#### Scenario: Concurrent purchases, hardware upgrades, or AI credit charges
- **WHEN** 同一账户并发购买控制结构、升级虚拟硬件或请求 AI 调参建议
- **THEN** 成功扣款总额 MUST 不超过可用余额，且每次实际扣款对应的解锁、硬件升级或已持久化 AI 建议（`<= 16KB`）MUST 保留；AI 建议异常失败时预扣积分 MUST 原子退还。

#### Scenario: Completion races with upgrade
- **WHEN** 通关奖励与硬件升级并发发生
- **THEN** 奖励 MUST 不回退硬件等级或丢失其他关卡进度。

### Requirement: Browser and server agree on run outcomes
相同合法输入、关卡（含 `seedVersion: 2` 混入 `levelId` 种子且强制 `|amplitude| >= 25`）、配置与步长 SHALL 在浏览器逐步仿真与服务端 `replay_odyssey_run_json` 批重放之间产生一致的终局（`±8px` 碰撞核）和指标（偏差 `<= 1e-12`）；现有无延迟 `level-1` 青铜 `Kp=1.6` 的调节时间 MUST 精确保持为 `2.8` 秒，航程保持 `3000` 米。

#### Scenario: Finish and collision coincide
- **WHEN** 某步同时到达终点并触及走廊边界（`y - 8 < topY || y + 8 > bottomY`）
- **THEN** 两端 MUST 使用相同判定顺序并给出相同终局。

#### Scenario: Rendering cadence changes or batch replay runs
- **WHEN** 相同输入以不同画面刷新节奏执行，或服务端调用 `replay_odyssey_run_json` 执行批重放
- **THEN** 固定步长遥测与最终指标 MUST 不依赖 React 渲染次数，且批重放结果与逐步仿真完全一致。

### Requirement: Odyssey queries rank each learner's best result
排行榜 SHALL 仅基于 `ControlOdysseyRun` 中 `arenaAssigned = false` 的记录按关卡先得到每名学习者的最佳有效游戏成绩，再排序返回最多五十名；公开榜单投影 MUST NOT 查询或返回 `email` 字段（缺昵称回退 `'匿名舰长'`）；个人最佳与最佳配置 SHALL 保持各关卡和等级的既有显示语义。

#### Scenario: Many attempts by one learner or anonymous leaderboard view
- **WHEN** 某学习者拥有超过两百次高分记录且其他学习者也有成绩，或匿名/已登录用户查询排行榜
- **THEN** 重复尝试与 `arenaAssigned = true` 官方运行 MUST 不挤占普通排行榜名额，且响应载荷 MUST NOT 包含用户邮箱。

## ADDED Requirements

### Requirement: Control kernel supports compensator, 2-DOF, actuator, and deterministic sensor physics
数值内核 `rust/control-engine/src/control_odyssey_runtime.rs` SHALL 支持 Lead/Lag/Lead-Lag Tustin 双线性离散化、2-DOF 给定前置滤波、VFB 测速反馈可调增益 `K_vfb`、抗积分饱和与可调微分滤波时间常数 `T_f` 的实用 PID、基于 `(seed, step_index)` 的确定性传感器噪声与量化（青铜新手档及 `level-1` 青铜强制零噪声零量化），以及执行器总幅值与速率限幅；矩阵求逆 `invert()` MUST 校验全元素有限性并消除 panic 路径。

#### Scenario: v2 run applies actuator saturation and compensator dynamics cleanly
- **WHEN** 请求携带 `actuator` 物理规格并启用 Lead/Lag/Lead-Lag、2-DOF 或 VFB `K_vfb`
- **THEN** 内核 MUST 跳过旧 `ControllerLimits` 分项零值截断，由总推力与速率限幅统一约束，并在青铜标定工况下保持 `level-1` `Kp=1.6` 调节时间为 `2.8` 秒。

#### Scenario: Non-finite matrix or invalid compensator parameters
- **WHEN** 传入非有限数值矩阵或非正/非有限的校正器时间/频率参数
- **THEN** 内核 MUST 返回结构化 `Err` 错误信息而非发生 panic。
