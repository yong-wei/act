## Why

当前第四单元（卷四）讲义、知识图谱与互动课堂在本科 64 学时定位下存在三处结构性失衡：`4-4` 单次 2 学时硬塞了 17 个经典控制知识点（串联网络 + 根轨迹/Bode 校正 + 实用 PID + 四大整定 + 陷波器 + 选型矩阵）；`4-5` 强行纳入了 5 个研究生级鲁棒控制定理与方法（卡里托诺夫、小增益范数、IMC 结构与 $\lambda$ 整定、QFT 模板），远超 2 学时承载极限且游离于 2026 校级大纲与期末考核之外；`4-2` 末尾的 LQR/LQG/LTR（`KP-275`）甚至反向依赖尚未讲授的 `ext-6-1` 状态空间节点（`KP-269`）。同时，本科《自动控制原理》知识图谱本身不宜包含过多研究生鲁棒理论，课程前沿特色应落脚在**优化思想、多目标约束权衡与 AI 辅助合规设计**等工程方法，而非深奥理论堆砌。

## What Changes

在不改变 2026 校级正式教学大纲总学时（64 课内 + 16 课外）、第四单元学时结构（18h = 12h 讲授 + 6h 一体化）、课次编号（`4-1`～`4-9`）及既有路由/历史身份（`routeSegment` / `presetKey`）的前提下，分三个阶段完成全链路重构：

- **阶段 1（图谱裁剪与教学真源对齐）**：
  - **BREAKING（知识图谱结构调整）**：从 `kg-v2026.json`、`lesson-kp-bindings.json` 及作者/运行态卡片库中裁撤 5 个研究生级鲁棒控制节点（`KP-277` 卡里托诺夫、`KP-278` 小增益判据、`KP-279` IMC 结构、`KP-280` IMC $\lambda$ 整定、`KP-281` QFT 模板），全课图谱由 `289` 节点收束为 **`284` 节点（主线 `217` + 高阶拓展 `67`）**；同步产出可直接导入超星/未来学习中心的精简版 Excel 同步包与变更对照清单。
  - 将 `KP-275`（LQR/LQG/LTR）由 `4-2` 迁移至 `ext-6-1`，消除主线依赖 `ext-6-1` 的先修倒挂；将 `KP-179`（期望对数特性典型 I/II 型）由 `4-6` 调入 `4-4`。
  - 将原 `4-4` 的 17 个经典控制 KP 拆为两讲：`4-4` 专注**串联校正网络与频域/根轨迹成形**（10 KP：`KP-165..173` + `KP-179`）；`4-5` 专注**实用 PID 工程整定、选型决策与工程鲁棒失配边界**（9 KP：`KP-158..164` + `KP-174` + 轻量化改写后的 `KP-276`）；`4-6` 提纯为**前沿工程设计范式（多目标约束优化、热启动与 AI 合规复核）**（3 KP：`KP-180`、`KP-181`、`KP-183`）。
  - 重接所有因裁剪或迁移产生的悬空/倒挂先修边（`KP-284`、`KP-286`、`KP-289`、`KP-183`），保证全图 `0` 悬空边、`0` 环、卷四内部 `0` 反向先修边。
  - 同步更新 `course-content/syllabus-refactor/` 内部蓝图与 `kg_prereq_guard.py` 映射规则。
- **阶段 2（讲义、教案与配套插图重构，启用改进版三方围读）**：
  - 拆改 `4-4` 与重写 `4-5` 学生版讲义、BOPPPS 课案及同步修复失步的 `4-5-teacher-handout.md`（复用既有已验证 Octave 脚本与串联/PID 算例，补齐抗积分饱和与经典整定直觉短板、工程失配前导）。
  - 精修 `4-6`（剥离 `KP-179`，强化“从优化与多目标视角补齐经典整定直觉”及“多工况参数漂移硬约束”工程鲁棒思路）、轻修 `4-2`（移除 LQR/LQG 并归并至 `ext-6-1`）、`4-1`（将连续无差拍表与双积分长推导收进 `:::deepdive`）及 `6-1`（同步更新 `284` 知识点统计）。
  - 讲义大纲与正文阶段启用**主作者 + Astra 6.3（`use-codex`）+ Kimi 3.1 Pro（`use-kimi`）三方围读**，新增**「不得超纲 + 严守 2 学时本科认知负荷 + 优先工程直觉」**一票否决审查条件。
  - 核查并重建受影响讲次的数值配图与出版级 PDF，隔离已与新主题不符的旧多模态音视频/课件（防止旧 `4-5` 鲁棒播客/板书视频错挂到新 PID 讲次）。
- **阶段 3（互动课堂契约、学习路径、运行态编译与测试收口）**：
  - 同步更新 `4-2`、`4-4`、`4-5`、`4-6`、`6-1` 的 `interactive-contract.yaml`、`interactive-page.md`、`manifest.json`、`graph/`、`src/lib/unit-4-*-course.ts`、`unit-4-*-ai-contexts.ts`、`src/lib/interactive-handout/volumes.ts` 与 `scripts/learning-path/pbg-skill-definitions.ts`。
  - 重跑 `kg_prereq_guard.py`、`review_lesson_content.py`、`handout:compile`、`handout:validate`、受影响单元测试与 `typecheck`，完成端到端一致性验收。

## Capabilities

### New Capabilities
- `course-kg-v2026-pruning-and-sync`: 定义 2026 课程知识图谱（`kg-v2026`）裁撤研究生级鲁棒理论、重接无环先修边、重排卷四课次归属及生成超星同步 Excel 的结构与校验契约。
- `vol4-curriculum-rebalance-and-handouts`: 定义第四单元（`4-1`～`4-6` 及 `ext-6-1`/`6-1` 联动）的本科难度边界、经典控制两讲拆分、前沿优化/AI 主线提纯以及带「反超纲与 2 学时负荷门禁」的三方围读准入契约。
- `vol4-interactive-runtime-and-media-alignment`: 定义卷四重组后互动课堂契约、课程目录、学习路径、旧多模态媒体隔离与运行态编译校验的一致性契约。

### Modified Capabilities
<!-- 既有共享 Classroom 壳层、课次身份解析（routeSegment / presetKey）与校级 64+16 学时考核规范均保持不变，无既有 spec 需求变更。 -->

## Impact

- **知识图谱与超星同步**：`course-content/authoring/knowledge-graph-v2026/kg-v2026.json`、`lesson-kp-bindings.json`、新增超星同步导出 `.xlsx` 与脚本、`.agents/skills/lesson/scripts/kg_prereq_guard.py`、`course-content/authoring/knowledge/cards/nodes/KP-275..281.md`（及 runtime 对应卡）。
- **课程真源文档**：`course-content/syllabus-refactor/module-skeletons.md`、`unit-design-details/module4.md`、`handout-interactive-refactor-plan.md`、`homework-framework.md`、`blueprint.md`、`decisions.md`。
- **讲义、教案、媒体与互动契约**：`course-content/authoring/lessons/{4-1,4-2,4-4,4-5,4-6,6-1,ext-6-1}/`（`design/*`、`graph/*`、`manifest.json`、`media/*`、`notes/*`）及对应 `course-content/runtime/lessons/*`、`course-content/runtime/handout-book-index.json`。
- **前端目录、学习路径与测试**：`src/lib/interactive-handout/volumes.ts`、`src/lib/unit-4-{2,4,5,6}-course.ts`、`src/lib/unit-4-{2,4,5,6}-ai-contexts.ts`、`src/features/interactive/learning-catalog.ts`、`scripts/learning-path/pbg-skill-definitions.ts`、`src/features/interactive/__tests__/unit-4-{2,4,5,6}-course.test.ts`、`unit-6-1-course.test.ts`、`interactive-manifest-runtime.test.tsx`。
- **非目标边界**：不修改 2026 校级正式大纲学时与考核权重；不修改历史 `routeSegment`/`presetKey` 身份；不直接覆写仓库外坚果云原始 `.xlsx` 文件；不执行生产 `deploy:app`、`runtime:publish`、`runtime:activate` 或 `git push`。
