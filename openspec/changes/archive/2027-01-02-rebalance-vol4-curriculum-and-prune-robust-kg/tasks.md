## 1. 阶段一：知识图谱裁剪、边重接与教学真源对齐

- [x] 1.1 更新 `.agents/skills/lesson/scripts/kg_prereq_guard.py` 中的 `KP_LESSON_OVERRIDES` / `L2_DEFAULT_LESSON` 映射规则（`KP-275 -> ext-6-1`、`KP-179 -> 4-4`、`KP-165..173 -> 4-4`、`KP-158..164 + KP-174 + KP-276 -> 4-5`、`KP-180/181/183 -> 4-6`）并补充超星同步导出子命令 `export-xlsx`，核验 `--help` 与脚本语法通过 `python3 -m py_compile`
- [x] 1.2 执行 `kg-v2026.json` 与 `lesson-kp-bindings.json` 裁剪重接：删除 `KP-277..281`、轻量化改写 `KP-276`、清理空三级分类与过期鲁棒分类描述、重接 `KP-284`/`KP-286`/`KP-289`/`KP-174`/`KP-180`/`KP-183` 先修与双向引用，并验证拓扑校验满足 `284` 节点（主线 `217` + 拓展 `67`）、`0` 悬空边、`0` 有向环、卷四内部 `0` 反向先修边
- [x] 1.3 运行导出命令在仓库内生成 `course-content/authoring/knowledge-graph-v2026/自动控制原理-课程知识点_2026精简鲁棒对齐版.xlsx` 与 `pruning-diff-2026.md`（不触碰仓库外坚果云原文件），并使用 `kg_prereq_guard.py` 反向解析该 `.xlsx` 核对节点、分类与双向边 100% 一致
- [x] 1.4 清理已裁撤的作者态/运行态知识卡片 `KP-277..281.md` 并同步更新 `KP-275.md`（归属 `ext-6-1`）与 `KP-276.md`（工程鲁棒验证边界），更新 `4-2`/`4-4`/`4-5`/`4-6`/`6-1` 的 `manifest.json`、`graph/nodes.jsonl` 与 `graph/relations.jsonl`，通过全仓 `rg` 核验零 `KP-277..281` 活跃引用
- [x] 1.5 同步更新 `course-content/syllabus-refactor/` 内部真源文档（`module-skeletons.md`、`unit-design-details/module4.md`、`handout-interactive-refactor-plan.md`、`homework-framework.md`、`blueprint.md`、`decisions.md`），保持 `syllabus-2026-official.md` 学时与考核权重不变，并完成 Markdown 链接与口径一致性复核

## 2. 阶段二：讲义、教案、配图重构与改进版三方围读

- [x] 2.1 产出 `4-4`（经典串联校正）、`4-5`（实用 PID、选型与工程失配边界）、`4-6`（优化视角、多工况鲁棒约束与 AI 合规）及 `4-2`/`ext-6-1` 修订版大纲与概念出场表，调用 Astra 6.3（`use-codex`, `xhigh`）与 Kimi 3.1 Pro（`use-kimi`, `kimi-code/k3.1-pro`）完成第 1 轮三方大纲围读（强制加入「反超纲、2 学时认知负荷与工程直觉优先」P0 否决条款），收敛至 0 P0 阻塞项并留存围读纪要
- [x] 2.2 拆改 `4-4` 学生版讲义与 `4-4-boppps.md`（串联网络机理 + Bode 超前/滞后/滞后-超前 + 典型 I/II 型期望特性 `KP-179` + 根轨迹角亏平分线法，偶极子精算与陷波漂移入 `:::deepdive`），重写 Octave 复算脚本并重绘 `4-4` 两张工程配图（WebP + PDF），验证脚本 `EXIT 0` 且 `kg_prereq_guard.py audit --lesson 4-4 --strict` 通过
- [x] 2.3 重写 `4-5` 学生版讲义、`4-5-boppps.md` 与失步的 `4-5-teacher-handout.md`（PI/PD/PID 规律 + 不完全微分/微分先行/抗积分饱和 + 经典整定方法与短板 + 经典控制器选型矩阵 + 工程参数漂移/寄生滞后与双实体失配入口），重写 Octave 复算脚本并重绘 `4-5` 两张工程配图（WebP + PDF），验证脚本 `EXIT 0` 且 `kg_prereq_guard.py audit --lesson 4-5 --strict` 通过
- [x] 2.4 精修 `4-6` 学生版讲义、`4-6-boppps.md` 及 `4-6-fig-01`（剥离 `KP-179`，新增“从优化视角补齐经典整定缺失直觉”与“多工况参数漂移硬约束”主干），同步验证 Octave 脚本 `EXIT 0` 与 `kg_prereq_guard.py audit --lesson 4-6 --strict` 通过
- [x] 2.5 轻修 `4-1`（将连续无差拍表与双积分长推导收进 `:::deepdive`）、`4-2`（移除 LQR/LQG 3.2 节并更新 `4-2-fig-02`、水床数值分段积分入 `:::deepdive`）、`ext-6-1`（承接 `KP-275` LQR/LQG/LTR 完整推导与卡尔曼圆盘图）与 `6-1`（更新全课 `284 = 217 + 67` 统计与图 `6-1-1`），并检查 `4-7`/`4-8`/`4-9` 承接措辞，全部通过 `kg_prereq_guard.py audit --strict`
- [x] 2.6 对 `4-4`、`4-5`、`4-6`、`4-2`、`ext-6-1` 定稿正文执行第 2 轮「主作者 + Astra 6.3 + Kimi 3.1 Pro」三方正文与数值口径围读（含反超纲与 2 学时负荷一票否决项，最多 3 轮收敛至 0 P0），跑通 `rtk npm run handout:validate`，导出出版级 XeLaTeX PDF 并抽检版面，提交教师试读确认后进入阶段三

## 3. 阶段三：互动课堂契约、媒体隔离、运行态与测试收口

- [x] 3.1 隔离已与新主题不符的旧 Notebook 多模态资产：更新 `4-2`/`4-4`/`4-5`/`4-6` 的 `media/processed/*-media.md` 将旧版 `audio.m4a`、`course.mp4`、`slides.pdf`、`info.webp` 及 `notebook-transcripts.md` 标为 `superseded_pending_regeneration` 并从活跃运行态投影排除，确保 `4-5` 不再暴露旧版卡里托诺夫/QFT 音视频或检索命中
- [x] 3.2 保持既有 `lessonId`/`routeSegment`/`presetKey` 不变，同步更新 `4-2`/`4-4`/`4-5`/`4-6`/`6-1` 的 `design/*-interactive-contract.yaml`、`design/*-interactive-page.md`、`src/lib/unit-4-{2,4,5,6}-course.ts`、`src/lib/unit-4-{2,4,5,6}-ai-contexts.ts`、`src/lib/interactive-handout/volumes.ts` 与 `src/features/interactive/learning-catalog.ts`，核验 `step-sync` 逐幕对齐且无已裁撤鲁棒术语残留
- [x] 3.3 更新 `scripts/learning-path/pbg-skill-definitions.ts`（并重生成派生学习路径图谱 JSON）以对齐重组后的 `4-4`（串联校正）、`4-5`（PID 与工程失配）与 `4-6`（约束多目标优化与 AI 合规）技能单元映射，校验路径脚本生成零错误
- [x] 3.4 执行作者态审查与运行态导出编译：`review_lesson_content.py`（受影响课次）、`rtk npm run handout:compile`、`rtk npm run handout:validate` 与图像格式门禁检查，确认 `course-content/runtime/handout-book-index.json` 与所有受影响运行态清单/讲义 JSON 同步且零告警
- [x] 3.5 更新并运行受影响测试套件与类型门禁：`unit-4-{1,2,4,5,6}-course.test.ts`、`unit-6-1-course.test.ts`、`interactive-manifest-runtime.test.tsx`、`learning-catalog.test.ts`、`rtk npm run typecheck` 及受影响验收记录 `notes/interactive-implementation-acceptance.json`，核验全部绿灯通过
