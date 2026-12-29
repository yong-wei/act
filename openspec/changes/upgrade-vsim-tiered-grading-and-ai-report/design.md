## Context

现有七船 20 步虚拟仿真实验（`seven-vessel-2026.11.14`）的证据采集、CAS 分块存证、服务端 WASM 校验、iLab-X 回传与教师时间窗隔离机制已成熟。但评分链路存在两处系统性短板：
1. `course-provisional-score.ts` 仅按尝试状态粗略乘以比例系数（`submitted = 1.0`），导致按手册默认参数即可获 100 分；同时 `vessel-step-structured-fields.tsx` 未实际洗牌，`course-report-review-contract.ts` 遗漏 `icebreaker`/`dredger`，`learning-path-v2/signal-bus.ts` 将 `below_target` 误当硬失败，`course-report-review.ts` 退回修改未清 `selectedFinalAt`。
2. `course-report.ts` 生成的 HTML 报告直接从原始文字与参数堆叠开始，缺少面向学生和教师的置顶学情总览、矢量图表可视化和结合全过程真实证据的生成式评语。

## Goals / Non-Goals

**Goals:**
- 建立经真实 7 船服务端 WASM 校准的 `v2-tiered-rubric` 四维客观评分引擎，实现 72–82 / 83–91 / 92–100 三档清晰区分。
- 为 7 船全部题项补充显式判分元数据，实现确定性洗牌、步骤 16–19 轮次级个性化未见工况、实质对比校验与步骤 16–17 一键套用建议初值收敛。
- 在关键分析步与第 20 步启用“60% 确定性实测数值与反抄袭核验 + 40% 结构化 AI 量规初评”混合评价，具备超时/高负载平滑回退。
- 在实验报告最前端注入 Section `00`（KPI + 3 张纯内联 `<svg>` 图表 + 结构化脱敏 AI 全过程学情评语），并通过 1:1 子表 `VirtualSimulationReportAiAnalysis` 彻底隔离历史教师时间窗快照的 `updatedAt` 不变量。
- 修复所有已知合同缺陷、升级教师复核台并同步更新 7 册指导手册与 9 份 PDF。

**Non-Goals:**
- 不改动 20 步总分分布 `[3,3,3,3,4,4,4,4,5,5,5,5,6,6,6,6,6,6,6,10]` 与四维权重结构（除补齐 `icebreaker`/`dredger` 缺失分支）。
- 不重算或覆写线上存量已完成历史报告，保持 `legacy-v1` 历史数据兼容。
- 不引入任何外部图表 JS/CDN 依赖，确保 HTML 报告单文件离线可读且远低于 iLab 5 MB 限制。

## Decisions

1. **热路径步内落盘 `scoreResult.v2Score`**：由于预测选项、排序、配对与草图字段存放在 CAS `act.vessel-step-work.v1` 中，在步骤提交事务已持有 `attempt.answers`、已核验 `runs`/`models`/`comparisons` 时同步计算并写入 `StepSubmissionAttempt.scoreResult.v2Score`，并在第 20 步汇总写入 `VirtualSimulationReport.stepScores`，避免交卷和复核阶段重复拉取大量 CAS 分块。
2. **分段线性归一化 + 加权算术均值 + 安全硬约束封顶**：复用 `src/features/arena/evaluation/scoring.ts` 的 `normalizeMetricValue`，不使用 Arena 的几何平均一票否决；各船性能阈值基于真实 WASM 默认运行实测校准，安全硬越限时将该步 `performance` 封顶 ≤ 50% 并置状态为 `below_target`。
3. **服务端补全缺失物理指标**：在 `course-evidence-compute.ts` 收口时落盘 LNG `berthTermination`（来自 `frame.berth?.termination`）以及邮轮 `momentSaturationPercent`、`msiPercent`、`postFaultRollPeakDeg` 到 `SimulationRun.summary`，使服务端评分无需回扫海量原始采样分块。
4. **独立 1:1 子表 `VirtualSimulationReportAiAnalysis` 保护历史时间窗**：`course-report-review.ts` 依赖 `report.updatedAt > accessWindow.end` 判断离班后编辑。将 AI 学情分析存放在独立 1:1 子表（`reportId @unique`），后台 `EvidenceOutbox` 异步补算仅写子表，绝不修改 `VirtualSimulationReport.updatedAt`。
5. **交卷同步 AI 生成放在事务外、`status === 2` 期间、单次 iLab 上传之前**：遵守 `konling-ai-ledger.ts` 仅对 `status === 2` 记账与 iLab 附件上传次数限制（`code=6`）。提交第 20 步先提交 DB 事务落盘报告初稿与确定性三图；随后在 API 路由（事务外）执行 8s 有界 LLM 学情分析并记入 `aiLedger`，更新 `VirtualSimulationReportAiAnalysis` 与 `reportHtml` 后，由前端/链路执行单次 `uploadCourseReportToIlab`。超时或高负载（CPU ≥ 90%）则保留确定性模板并投递 `EvidenceOutbox` 异步补算。
6. **Section `00` 标记区块支持终审重绘**：在 `course-report.ts` 中使用 `<!-- REPORT_OVERVIEW_START -->...<!-- REPORT_OVERVIEW_END -->` 与轻量 JSON 元数据注释包裹 Section `00`，`finalizeVesselReportHtml` 精确替换该区块，使终审总分与顶部雷达图/20 步柱图始终与 Section `10` 一致。

## Risks / Trade-offs

- **AI 超时或密钥波动** → 8s 严格超时、并发信号量与 CPU ≥ 90% 熔断，降级为确定性学情评语且后台低负载补算，保证交卷可用率 100%。
- **现有单测对固定 `seed=17/29` 及指导手册 SHA-256 的断言** → 个性化工况通过可选轮次种子参数注入、默认保留兼容行为，所有 7 船证据校验兼容旧静态与新个性化种子；每次修改课程/题项定义后重新运行 `generate-teaching-guides.mts --pdf` 并通过 `simulation-teaching-guides.test.ts`。
- **脱敏与防注入风险** → 复用并扩展 `sanitizeAiVisibleContent`，过滤 `runRef`/`clientRef`/UUID/Rust/WASM/供应商名，对 LLM 输入使用显式 `<student-evidence-data>` 数据围栏并对输出执行严格 Zod 校验。

## Migration Plan

1. 新增 Prisma 模型 `VirtualSimulationReportAiAnalysis` 并生成纯增量 `CREATE TABLE` 迁移（不修改存量列或历史数据）。
2. 发布前在双镜像（校内 + 阿里云）先备份数据库，再以 `prisma migrate deploy` 安全执行增量迁移并切流。
3. 回滚策略：应用可一键回退至 `1.5.0-18ae4b7fe5`，新增独立子表不影响旧版 Prisma 客户端查询。
