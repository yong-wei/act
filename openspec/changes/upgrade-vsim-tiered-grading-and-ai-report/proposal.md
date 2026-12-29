## Why

当前七船 20 步虚拟仿真实验（`seven-vessel-2026.11.14`）的自动评分依赖提交状态粗粒度折算（`submitted/scored = 1.0`），导致按指导手册默认参数跑通全部步骤的学习者普遍获得 100 分、缺乏区分度，且预测选项未实际洗牌、未计对错。同时，现行实验报告正文首屏直接呈现原始文本与参数列表，缺少面向学习者与教师的全过程学情总览、图形化表达与结合真实操作证据的生成式评语。

## What Changes

- **三档分层四维评分引擎（`v2-tiered-rubric`）**：保持 20 步固定分值分布 `[3,3,3,3,4,4,4,4,5,5,5,5,6,6,6,6,6,6,6,10]` 与四维量规上限（修复 `icebreaker`、`dredger` 缺失分支），将客观初评分细化为可区分的三档区间：按手册默认参数合规完赛约 `72–82` 分，主动辨识调优且因果清晰约 `83–91` 分，在个性化未见工况下实现帕累托优选与零安全越限约 `92–100` 分。
- **全七船题项标准答案与确定性洗牌**：为全部 `choice`、`ranking`、`channel_match`、`numeric_target` 补充显式判分元数据（邮轮第 19 步按策略-实测-解释一致性评分，钻井平台第 1 步精确锚定 `planar_three`）；在 `StepPredictionStage` / `StepObservationStage` 按 `hash(userId, reportClientRef, stepSeq)` 确定性打乱选项与排序初始顺序。
- **防背模板与个性化工况升级**：步骤 16–19 引入轮次级确定性个性化工况扰动（兼容历史静态 `seed=17/29` 存档），综合对比步骤校验实质参数/指标差异并收敛第 16–17 步一键套用建议初值入口。
- **关键分析步与第 20 步混合解释评价**：关键分析步（模型验证、综合对比、故障处置）及第 20 步六部分报告启用“确定性实测数值与反抄袭核验（60%）+ 结构化 AI 量规初评（40%）”，高负载或 AI 不可用时平滑回退确定性规则；同步补全服务端 `berthTermination` 与邮轮舒适性/饱和/故障峰值指标落盘。
- **实验报告置顶学情分析与三图可视化（Section `00`）**：在 `course-report.ts` 标题区后置顶“个人学情分析与全过程表现总览”，内嵌 3 张纯矢量 `<svg>` 图表（五维工程能力雷达图、20 步表现与重试/耗时轨迹图、船型专属核心权衡对比图）及结构化 LLM 全过程学情评语；新增独立 1:1 子表 `VirtualSimulationReportAiAnalysis` 与低负载异步补算，避免污染 `VirtualSimulationReport.updatedAt` 及历史教师带班时间窗快照；教师终审同步重绘 Section `00` 保持首尾一致。
- **已知缺陷修复与生态同步**：修复 `learning-path-v2/signal-bus.ts` 将 `below_target` 误作硬失败、`course-report-review.ts` 退回修改未清理 `selectedFinalAt`、第 20 步交卷未强制 1–19 步均含已接受尝试；升级教师复核台预览与 v2 预填；更新七船教学指导手册并重算全部 9 份 PDF 与哈希清单。

## Capabilities

### New Capabilities
- `vsim-tiered-grading-and-ai-report`: 七船虚拟仿真 v2 分层四维评分、题项判分与确定性洗牌、轮次级个性化未见工况、关键分析步混合 AI 量规初评，以及实验报告置顶三图学情总览与独立 AI 学情分析子表。

### Modified Capabilities
- `vsim-differentiated-teaching-workbench`: 补充预估与通道配对选项确定性洗牌、步骤 16–17 建议初值收敛、步骤 20 报告预览置顶三图学情总览及教师端四维初评预填对齐要求。

## Impact

- **数据模型与迁移**：`prisma/schema.prisma` 新增 `VirtualSimulationReportAiAnalysis`（1:1 外键关联 `VirtualSimulationReport`，含 `digestHash` 幂等键），不破坏存量表结构。
- **服务端评分、证据与 AI 流水线**：`src/features/ilab/`（`course-v2-scoring.ts`、`course-ai-rubric-scorer.ts`、`course-report-ai-analysis.ts`、`course-provisional-score.ts`、`course-report-review-contract.ts`、`course-artifact-service.ts`、`course-evidence-compute.ts`、`course-report-review.ts`）、`src/app/api/ilab/experiment-reports/route.ts`、`scripts/workers/data-governance-worker.ts`。
- **仿真课程定义、交互与报告**：`src/resources/simulations/`（7 船 step specs / course / evidence / controls、`vessel-step-structured-fields.tsx`、`use-vessel-experiment.ts`、`personalized-scenarios.ts`）、`src/features/simulations/`（`course-report.ts`、`report-learning-charts.ts`）、`src/features/learning-path-v2/signal-bus.ts`、`src/features/ilab/course-report-review-panel.tsx`。
- **教学文档与校验门禁**：`scripts/simulations/generate-teaching-guides.mts`、`docs/teaching/virtual-simulations/*`、`public/supporting/*`。
