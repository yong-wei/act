# 教材调研、知识图谱准入与三方协同撰稿协议

> 目标：在正式起草学生版讲义前，先对齐经典教材引入路径与知识图谱（`kg-v2026`）先后修秩序，再经两轮三方评审（主作者 + Astra 6.3 + Kimi 3.1 Pro）收敛大纲与正文，杜绝术语早产与直觉断层。

---

## 0. 适用范围与不可变前提

- 适用于所有新版大纲课次的学生版讲义（`handout.md`）新建或结构级重构；局部文字润色不适用本全流程。
- 知识图谱唯一真源：`course-content/authoring/knowledge-graph-v2026/kg-v2026.json` 与 `lesson-kp-bindings.json`（由 `scripts/kg_prereq_guard.py import-xlsx` 从对齐版 Excel 生成）。
- 术语与符号真源：`course-content/authoring/terminology.md`。
- 本流程 **不得** 跳过大纲三方讨论直接写正文，**不得** 在未完成概念首次定义前使用后修术语。

---

## 阶段 0：课前图谱准入与经典教材调研

1. **生成本课图谱前置简报**
   ```bash
   python3 .agents/skills/lesson/scripts/kg_prereq_guard.py brief --lesson <lesson-id>
   ```
   记录本课的：
   - 本课直属知识节点（Owned KPs）与推荐表述；
   - 允许假定已知的已学先修概念（Already Covered Prerequisites）；
   - **严禁早产的未讲授后修术语表**（Blocked Future Terms）。

2. **检索并对照五本大纲推荐教材的导入写法**
   教材目录位于 `course-content/authoring/resources/textbooks/`：
   - 胡寿松《自动控制原理（第8版）》：`hu-shousong-auto-control-8th/`
   - Dorf & Bishop《现代控制系统》：`dorf-modern-control-systems/`（中文对应 `DocProcess` 目录内可查 `dorf-modern-control-systems-zh`）
   - Franklin 等《动态系统的反馈控制》：`feedback-control-of-dynamic-systems/`
   - Åström & Murray《Feedback Systems》：`astrom-murray-feedback-systems/`
   - 刘胜《自动控制原理》：`liu-sheng-auto-control-2015/`

   调研每本教材在对应章节的核心问题：
   - 用什么生活/工程现象切入？
   - 在引入正式数学定义之前，先建立了什么物理直觉？
   - 概念展开的因果阶梯是什么（先现象、后角色、再命名、再定量）？
   - 例题和图示如何承接该直觉？

   产出内部调研笔记（无需单独交付学生），明确可借鉴的讲解阶梯与需规避的术语跳步。

---

## 阶段 1：大纲与概念出场表 → 第一轮三方讨论

1. **撰写讲义大纲（Outline）**
   包含：
   - 章节叙事主线（工程场景 → 核心矛盾 → 控制思想 → 规律提炼 → 边界与预告）；
   - 每小节的 **概念出场表**：`概念名称 | 首次出现位置 | 拟用准确定义（对照 kg-v2026） | 前置支撑是否已讲`。

2. **并行发起第一轮三方评审**
   - **Astra 6.3（`use-codex`，`xhigh`）**：只读审查大纲是否贴合教学大纲/BOPPPS 边界、科学严谨性、是否有隐藏数学/物理预设、是否越界到后续课次。
   - **Kimi 3.1 Pro（`use-kimi`，`kimi-code/k3.1-pro`）**：只读审查大纲是否符合五本教材由浅入深的认知梯度、零基础学生读起来是否“术语轰炸”、比喻与过渡是否自然（Kimi 单次推理耗时较长，调用时应设置充裕超时并限定输入范围，仅传入目标大纲与必要前置列表）。

3. **收敛定稿大纲（最多 3 轮）**
   每阶段三方协同评审最多执行 **3 轮**：3 轮内清零阻塞项即收敛进入下一阶段；若达到 3 轮且已 **0 个 P0 阻塞项**即视为通过，剩余非 P0 建议记入残余风险，不再无限循环。

---

## 阶段 2：零跳步正文起草与机检门禁

1. **严格执行“四项硬规范”起草 `handout.md`**
   - **直觉先于命名**：必须先让读者看到现象和需要解决的问题，再命名专业术语；不得用尚未解释的术语解释新概念。
   - **严守先后修拓扑序**：只使用本课先前小节及 `brief` 中标注的已学先修概念；若需预览未来概念（如开篇情境），必须用日常语言或物理量代替术语。
   - **首次出场即给出准确定义并统一符号**：在概念首次正式出现处给出清晰定义（如“称为**……**”或独立定义段落），表述与 `kg-v2026.json` 对齐或标注拟回写改进。全文统一采用 `terminology.md` 拟定的符号口径，**不在学生正文中铺排多本教材符号对照表**。
   - **工具视角表述准确**：涉及仿真与曲线分析工具时，须明确区分经典工程软件各自独立的标准单视角命令/视图（如 `step`、`rlocus`、`bode`）与本课程教学平台专门开发的多域联动窗口，不得把多域联动包装为通用工程工具的默认内置能力。
   - **零早产词汇**：严禁在未完成前置引入前出现 `kg_prereq_guard.py brief` 列出的阻断术语。

2. **运行本地机检**
   ```bash
   python3 .agents/skills/lesson/scripts/kg_prereq_guard.py audit --lesson <lesson-id> --handout <path/to/handout.md> --strict
   npm run handout:validate
   ```
   若出现数值图或控制曲线结论，使用 Octave/既定科学计算链核验并保留复现脚本。

---

## 阶段 3：正文与技术细节 → 第二轮三方评审

1. **并行发起第二轮三方评审**
   - **Astra 6.3（`use-codex`，`xhigh`）**：审查工程/物理/数学表述精确度、数值口径与大纲一致性、定义准确性及是否越界。
   - **Kimi 3.1 Pro（`use-kimi`，`kimi-code/k3.1-pro`）**：审查零基础可读性、教材直觉衔接度、段落节奏与中文表达流畅度，逐段核查是否仍存在“未解释先抛术语”。

2. **修订并收敛（最多 3 轮）**
   合并两方 finding，主作者完成修改后再次跑通 `kg_prereq_guard.py audit --strict` 与 `handout:validate`。正文阶段三方复核同样最多执行 **3 轮**：3 轮内清零阻塞项或达到 **0 个 P0 阻塞项**即判定通过并收敛，剩余非 P0 建议记入残余风险备忘。

---

## 阶段 4：图谱双向同步与教师确认门禁

1. **双向同步定义与术语**
   若讲义形成了比旧图谱更准确且适合零基础学生的定义，使用以下命令回写知识图谱并同步 `course-content/authoring/terminology.md`：
   ```bash
   python3 .agents/skills/lesson/scripts/kg_prereq_guard.py sync-def --kp "<kp-name-or-id>" --definition "<accurate-definition>"
   ```
   同步更新 `course-content/authoring/knowledge-graph-v2026/` 与 `terminology.md`（需要回写 Excel 时按团队约定导出或记录差异）。

2. **等待教师审阅**
   向教师提交定稿讲义文稿、概念出场同步摘要与三方评审结论；**未获教师明确审阅通过前，不得进入互动课开发或 runtime 导出。**
