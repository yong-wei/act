## ADDED Requirements

### Requirement: 三档分层四维客观初评引擎（v2-tiered-rubric）

系统 SHALL 在保留七船 20 步固定分值分布 `[3,3,3,3,4,4,4,4,5,5,5,5,6,6,6,6,6,6,6,10]` 与四维量规上限（包含全部 7 艘船含 `icebreaker`、`dredger`）的前提下，在步骤提交与第 20 步交卷时计算可区分的 `v2-tiered-rubric` 四维客观初评分数，并持久化至 `StepSubmissionAttempt.scoreResult.v2Score` 与 `VirtualSimulationReport.stepScores`。

#### Scenario: 按指导手册默认建议参数合规完赛
- **WHEN** 学习者按指导手册建议初值完成全部 20 步、无严重安全约束越限、预测有基础准确度且解释达到基本定量要求
- **THEN** 系统计算的 `v2-tiered-rubric` 客观总初评分 SHALL 落在约 `72–82` 分的“合格/良好基线档”，而非直接满分 100 分
- **AND** `StepSubmissionAttempt.scoreResult.v2Score` SHALL 记录 `prediction`、`operation`、`performance`、`interpretation` 四维得分、分值上限与判分摘要。

#### Scenario: 主动辨识优化与帕累托优选达成高分档
- **WHEN** 学习者预测判断准确、模型独立验证 FIT% 优良、在综合对比步骤完成实质参数优化且在个性化未见工况下保持帕累托优良性能与零安全硬约束越限，并给出带本人实测数据的因果推理
- **THEN** 系统计算的客观总初评分 SHALL 分别进入 `83–91` 分（主动调优档）或 `92–100` 分（帕累托优异档）。

#### Scenario: 严重安全约束越限封顶与 below_target 语义一致
- **WHEN** 学习者在设计步骤触发严重安全硬约束越限（如持续大横摇告警、LNG 越过停止线、981 平台出红圈、天鲸号硬约束超限或雪龙2持续停滞）
- **THEN** 本步 `performance` 维度得分 SHALL 封顶不超过该维度满分的 50%，并将该尝试状态标记为 `below_target`
- **AND** `learning-path-v2/signal-bus.ts` SHALL 将 `below_target` 视为带优化建议的已完成资产（按 0.75 权重计入正向证据），而非硬失败阻断后续路径。

#### Scenario: 兼容历史 legacy-v1 存档
- **WHEN** 系统读取或汇总升级前已提交的旧版 `StepSubmissionAttempt`（不含 `scoreResult.v2Score`）
- **THEN** 系统 SHALL 平滑回退原有状态权重折算逻辑，不改写或破坏历史成绩记录。

### Requirement: 全七船题项显式标准答案与确定性洗牌

系统 SHALL 为七船全部 `choice`、`ranking`、`channel_match` 与 `numeric_target` 题项配置服务端可判分的显式标准答案元数据，并在前端按学生与实验轮次确定性打乱初始显示顺序。

#### Scenario: 单选、排序与通道配对确定性洗牌
- **WHEN** 学生打开包含 `choice`、`ranking` 或 `channel_match` 的步骤工作台
- **THEN** 组件 SHALL 使用 `hash(userId/scope, reportClientRef, stepSeq)` 确定性打乱选项与排序初始顺序，确保同一轮次刷新稳定且不同学生/轮次初始顺序不同
- **AND** `drilling` 第 1 步标准答案 SHALL 精确锚定 `planar_three`，`container` 第 2 步排序标准答案 SHALL 为轻载→中载→重载。

#### Scenario: 邮轮第 19 步故障处置按策略一致性评分
- **WHEN** 学生完成大型邮轮第 19 步单鳍冻结故障处置并在 `long_turn`、`slow`、`keep` 中选择一种工程策略
- **THEN** 评分引擎 SHALL 依据学生所选策略与实际运行 `faultStrategy`、实测横摇/转向结果及因果解释的一致性进行评分，而非硬编码单一标准答案。

### Requirement: 轮次级个性化未见工况与实质方案对比校验

系统 SHALL 为步骤 16–19 引入与 `(userId, reportClientRef, courseKey, stepSeq)` 绑定的有界个性化工况微扰，并防止通过极小参数改动绕过综合方案对比校验。

#### Scenario: 个性化未见工况与历史静态工况兼容
- **WHEN** 新轮次学生进入步骤 16–19 的综合设计与未见工况验证
- **THEN** 系统 SHALL 在物理安全有界范围内为该轮次生成确定性扰动参数与未见验证种子，确保同轮次可复现且跨轮次具有差异性
- **AND** 服务端与前端证据校验 SHALL 同时兼容历史静态 `seed=17/29` 工况与新轮次个性化种子，不破坏既有测试与在途轮次。

#### Scenario: 拦截综合对比步骤的微调刷分
- **WHEN** 学生在综合对比步骤（如驱逐舰第 17 步、集装箱船第 18 步、邮轮第 17 步、雪龙2第 18 步）提交与基线几乎无差异的参数微调
- **THEN** 证据校验或操作维度评分 SHALL 识别实质参数/指标差异不足，拒绝给予满额对比分并给出明确提示。

### Requirement: 关键分析步与第 20 步混合解释评价（60% 确定性 + 40% AI 量规）

系统 SHALL 对各船关键分析步（模型验证、综合方案对比、故障处置）以及第 20 步六部分报告正文实施“确定性实测数值与反抄袭核验（60%）+ 结构化 AI 量规初评（40%）”，并在 AI 不可用或高负载时自动降级为 100% 确定性规则评分。

#### Scenario: AI 可用时输出混合量规初评
- **WHEN** 学生提交关键分析步或第 20 步报告，且平台结构化 LLM 可用、系统 CPU 负载低于 90%
- **THEN** 系统 SHALL 先执行确定性规则（有效篇幅、反清单照抄、引用本人实测数值真实性校验）占 60%，再通过严格 Zod 结构的 LLM 提示词防注入量规评估占 40%
- **AND** 返回评语与输入提示 SHALL 经过脱敏处理，禁止泄露内部 ID、WASM/Rust 实现术语或供应商名称。

#### Scenario: AI 不可用、超时或高负载时降级
- **WHEN** 结构化 LLM 超时、不可用或系统 CPU 达到 90% 限流阈值
- **THEN** 系统 SHALL 平滑回退至 100% 确定性规则完成初评，不阻断步骤或第 20 步报告提交。

### Requirement: 实验报告置顶学情总览、三图可视化与独立 AI 学情子表

系统 SHALL 在 `course-report.ts` 生成的实验报告标题区下方紧邻置顶 `00 个人学情分析与全过程表现总览`，包含核心 KPI、3 张纯内联矢量 `<svg>` 图表及生成式全过程学情评语，并将 AI 学情分析持久化至独立 1:1 子表 `VirtualSimulationReportAiAnalysis`。

#### Scenario: 第 20 步正式提交生成置顶学情分析与单次 iLab 回传
- **WHEN** 学生在第 20 步提交完整 20 步实验报告（且前 19 步均含至少一次已接受尝试）
- **THEN** 系统 SHALL 在事务外、且 `IlabExperimentRun.status === 2` 期间，于 8 秒同步预算内调用结构化 LLM 生成脱敏的全过程学情评语，通过 `recordAiCall` 将真实 token 用量记入 `IlabExperimentRun.aiLedger`
- **AND** 系统 SHALL 将结果写入独立 1:1 子表 `VirtualSimulationReportAiAnalysis`（以 `digestHash` 保证幂等），并将包含 3 张纯内联 `<svg>`（五维工程能力雷达图、20 步表现与重试/耗时轨迹图、船型专属权衡对比图）与评语的 Section `00` 嵌入 `reportHtml` 后仅执行一次 iLab 上传
- **AND** 若 8 秒内超时或高负载，系统 SHALL 先写入确定性模板评语与三图完成交卷，并投递 `EvidenceOutbox` 事件由后台低负载异步补算写入 `VirtualSimulationReportAiAnalysis`，且异步补算不得更新 `VirtualSimulationReport.updatedAt`。

#### Scenario: 教师终审重绘置顶 Section 00 保持首尾一致
- **WHEN** 教师完成 20 步复核并执行终审（`finalize`）
- **THEN** `finalizeVesselReportHtml` SHALL 同步重绘报告顶部的 Section `00`（更新为终审总分、四维雷达与 20 步得分柱图，保留 AI 全过程诊断摘要）并追加 Section `10` 教师最终评价表，确保报告首尾分数完全一致。

#### Scenario: 教师退回修改清理旧终选标记
- **WHEN** 教师对已提交报告执行退回修改（`return`）
- **THEN** 系统 SHALL 清除该实验下既有 `StepSubmissionAttempt.selectedFinalAt`，避免学生重新提交新尝试后旧尝试继续锁定代表成绩。
