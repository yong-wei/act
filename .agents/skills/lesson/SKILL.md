---
name: lesson
description: 创作或修订自动控制原理讲义、教案、知识节点及课程媒体。
---

# lesson

术语与符号以 `course-content/authoring/terminology.md` 与 `course-content/authoring/knowledge-graph-v2026/kg-v2026.json` 为双真源。教学内容在作者态维护，runtime 由导出产生；保留节点身份、课次所有权和未导出人工内容。数值结论和控制图用既有 Octave/科学计算链验证；不编造曲线或把参考图当数值证明。

## 按任务读取

- 局部文字修订：目标文件与相关术语，按 `refine` 的表达原则校对；不自动导出或同步图谱。
- 新建/重构课次：读取 [课程结构与作者态约束](references/authoring-workflow.md#课程框架速查) 及其中与本课相关的规范。
- 学生/教师讲义：先读取 [教材调研与三方协同协议](references/textbook-survey-and-triparty.md)，再读取 [讲义制作](references/step3-handout.md)；先跑 `scripts/kg_prereq_guard.py brief` 与教材对比，经大纲三方讨论后起草正文。标记为 `interactive` 精装版的讲义须按一源双投影规范包裹 Web 交互块并满足量化互动门禁（`npm run handout:validate`）。
- 知识节点：读取 [图谱制作](references/step4-knowledge-graph.md)，涉及同步时读取 [前置检查](references/authoring-workflow.md#制作前前置步骤)，并使用 `scripts/kg_prereq_guard.py` 维护先后修约束与定义双向同步。
- BOPPPS：读取 [教案](references/step5-boppps.md)。
- 媒体：读取 [多媒体入口](references/step7-multimedia.md)，仅选择代码出图或生成图像对应分支。
- 整课交付：核对 [完整作者流程](references/authoring-workflow.md)，只执行本次交付要求的产物与验证。

已有未变化的证据可复用。只为会改变目标、授权或重要教学含义的缺失信息提问；普通可逆实现与表达选择自主完成。当前用户明确指令优先于技能建议，项目安全和数据约束继续有效。
