## 1. 缺陷修复、7 船题项标准答案、确定性洗牌与个性化工况

- [x] 1.1 修复 `course-report-review-contract.ts`（补齐 `icebreaker`/`dredger` 步级上限）与 `learning-path-v2/signal-bus.ts`（`below_target` 计 0.75 权重且不阻断完成）
- [x] 1.2 扩展 `vessel-experiment.ts` 题项判分元数据字段，并为全部 7 船 14 份 `*-step-specs-*.ts` 补齐显式标准答案（含 `drilling` S1 `planar_three`、`container` S2 轻→中→重、`cruise` S19 策略一致性与关键分析步标记）
- [x] 1.3 升级 `vessel-step-structured-fields.tsx` 实现 `choice`/`ranking`/`channel_match` 的确定性洗牌，并透传轮次种子
- [x] 1.4 实现步骤 16–19 轮次级个性化未见工况（`personalized-scenarios.ts`），收敛步骤 16–17 一键套用建议初值，并在对比步骤增加实质参数/指标差异校验（兼容历史静态 `seed=17/29`）

## 2. 服务端物理指标补全、WASM 校准与 v2 四维评分引擎

- [x] 2.1 在 `course-evidence-compute.ts` 收口落盘 LNG `berthTermination` 与邮轮 `momentSaturationPercent`、`msiPercent`、`postFaultRollPeakDeg`
- [x] 2.2 运行 7 船服务端 WASM 基线校准脚本，实测各船默认手册参数输出以精确标定 70%/85%/100% 性能阈值与硬约束门槛
- [x] 2.3 实现 `src/features/ilab/course-v2-scoring.ts`（四维客观评分、反抄袭与实测数值核验、安全封顶与 `below_target` 判定）
- [x] 2.4 实现 `src/features/ilab/course-ai-rubric-scorer.ts`（关键分析步与第 20 步 40% 结构化 AI 量规初评及超时/高负载回退）
- [x] 2.5 更新 `course-provisional-score.ts` 优先汇总 `scoreResult.v2Score` 并向后兼容历史 `legacy-v1` 尝试

## 3. 独立 AI 学情子表、报告置顶三图与生成式评语

- [x] 3.1 在 `prisma/schema.prisma` 新增 1:1 `VirtualSimulationReportAiAnalysis` 模型并创建增量迁移文件
- [x] 3.2 实现 `src/features/simulations/report-learning-charts.ts`（五维能力雷达图、20 步轨迹图、7 船专属权衡图纯矢量内联 `<svg>`）
- [x] 3.3 实现 `src/features/ilab/course-report-ai-analysis.ts`（脱敏全过程摘要构建、8s 有界结构化 LLM 评语、脱敏净化、确定性模板回退与 `EvidenceOutbox` 异步补算）并在 `scripts/workers/data-governance-worker.ts` 挂载后台补算循环
- [x] 3.4 升级 `src/features/simulations/course-report.ts` 在报告顶部注入 Section `00` 并在 `finalizeVesselReportHtml` 中同步重绘 Section `00` 与 Section `10`

## 4. 交卷流水线、教师复核台与 7 船指导手册同步

- [x] 4.1 升级 `course-artifact-service.ts` 与 `src/app/api/ilab/experiment-reports/route.ts`：步内落盘 `v2Score`、第 20 步强制 1–19 步均含已接受尝试、事务外 `status=2` 期间执行 8s AI 学情评语并记入 `aiLedger`、写子表并单次上传 iLab
- [x] 4.2 升级 `course-report-review.ts`（退回修改清理 `selectedFinalAt`、返回受时间窗保护的 `aiAnalysis`）与 `course-report-review-panel.tsx`（置顶学情摘要、完整报告预览、v2 四维预填与异常高亮）
- [x] 4.3 更新 `scripts/simulations/generate-teaching-guides.mts` 反映三档分层评价与个性化未见工况，运行 `--pdf` 刷新 7 册指导书、YAML、9 份 PDF 与 `public/supporting/teaching-guides.json`

## 5. 验证、双审与双镜像发布

- [x] 5.1 编写覆盖全部新能力的单测与集成测试，生成 055 真实数据 HTML 报告原型并截图目视验收
- [x] 5.2 运行 Vitest、TypeScript 类型检查、ESLint、迁移演练与教学手册哈希测试
- [x] 5.3 执行 Astra 6.3 + Kimi 3.1 Pro 独立双审（最多 3 轮）并闭环修复全部已接受发现
- [x] 5.4 提交推送（`integration`、`main`、`v1.6.0`）、本机 Docker 构建、双镜像安全迁移发布与线上验收
