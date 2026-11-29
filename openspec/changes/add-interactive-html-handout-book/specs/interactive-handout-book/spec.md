## Purpose

定义「课堂即讲义、讲义即课堂」的一源双投影交互式 HTML 讲义系统规范，覆盖整本 5 卷 31 讲统一目录与检索、课堂伴随/全屏电子书/A4 打印三种形态、渐进披露微浮窗、Rust/WASM 文图联动、后端笔记与阅读进度闭环以及文风质量门禁。

## ADDED Requirements

### Requirement: 讲义采用一源双投影与双版兼容编译
系统 SHALL 将 `course-content/authoring/lessons/<lessonId>/design/<lessonId>-handout.md` 作为每讲讲义的唯一编辑真源，在编译期联合对应 `interactive-manifest.json` 产出运行态结构化产物 `interactive-handout.json`、清洗同步后的运行态 `<lessonId>-handout.md` 与全书检索索引 `handout-book-index.json`；全库 31 讲 MUST 同时保持与现有 `handout-heading-anchors.ts` 的 `#h<n>-<slug>` 稳定标题锚点一致。

#### Scenario: 精装讲义编译与文风门禁校验
- **WHEN** 编译或校验标记为 `edition: 'interactive'` 的精装讲义时
- **THEN** 系统 SHALL 验证其不含后台教研模板头（`知识类型：`、`证据单元`、`讲义定位：`）、不含 Pandoc `{width=...}` 残迹、非代码块正文不滥用反引号、所有声明的 `stepId` 与交互组件标识均在对应课程清单与注册表中真实存在
- **AND** 作者态与运行态副本 MUST 保持同步，不得独立漂移。

#### Scenario: 尚未精装化的课程兼容呈现
- **WHEN** 访问尚未升级为精装版的其余课程讲义时
- **THEN** 编译器 SHALL 自动剥离 Pandoc 导出属性与孤立居中 HTML 标签并产出 `edition: 'compat'` 结构化产物
- **AND** 全书目录、正文阅读、KaTeX 渲染与关键词检索 SHALL 对全部 31 讲立即可用。

### Requirement: 渐进披露与交互组件支持无损打印降级
讲义正文 SHALL 支持 `{{tip|...}}` 行内微浮窗、`{{param|...}}` 参数联动词条以及 `:::lab`、`:::compare-loop`、`:::derivation`、`:::deepdive`、`:::quickcheck`、`:::callout`、`:::symbols` 交互块，且所有基于物理模型的动态仿真组件 MUST 通过 `useControlEngine()` 调用 Rust/WASM 内核。

#### Scenario: 正文参数词条联动驱动嵌入式实验
- **WHEN** 读者在交互电子书中点击绑定同一 `widgetId` 的 `{{param|widgetId|...|...}}` 词条时
- **THEN** 相邻嵌入式 `ControlStageLab` 或对比实验组件 SHALL 立即切换至指定参数并在图中实时更新响应与关键指标。

#### Scenario: 打印与 PDF 导出无原始指令泄漏
- **WHEN** 通过 `/interactive-learning/lessons/[lessonId]/handout-print` 或导出 PDF 渲染讲义时
- **THEN** 系统 SHALL 将行内微浮窗转换为序号角标与文末注释表，将交互实验与自测块降级为可读的静态印刷卡或提示块
- **AND** 渲染结果中 MUST NOT 泄漏原始 `{{tip`、`{{param` 或 `:::` 指令文本。

### Requirement: 统一整本讲义入口与三态阅读融合
系统 SHALL 提供 `/interactive-learning/handouts` 作为整本 5 卷 31 讲总目录与检索入口、`/interactive-learning/handouts/[lessonId]` 作为纯净全屏交互电子书入口，并保留既有 `/interactive-learning/lessons/[lessonId]/handout-print` 专供打印与 PDF。同时，课堂伴随栏与抽屉 MUST 复用同一结构化讲义源并按当前 `stepId` 自动跟随定位。

#### Scenario: 多入口收敛与课堂双向穿梭
- **WHEN** 用户从 `/interactive-learning`、单课入口页或自适应学习路径打开某讲讲义时
- **THEN** 均应汇聚至 `/interactive-learning/handouts/[lessonId]`（并保留对应小节锚点或 `?step=` 定位）
- **AND** 从进行中互动课堂点击「全屏电子书精读」时 SHALL 携带当前 `stepId` 与返回地址，支持一键返回原课堂幕次；课堂进行中未揭晓的自测卡在侧栏中 MUST 继续遵守防剧透约束。

#### Scenario: 全书目录与毫秒级关键词检索
- **WHEN** 读者在整本目录页或全屏电子书内打开 `⌘K` 检索并输入关键词（如「虚拟弹簧」「极点」「超调」）时
- **THEN** 系统 SHALL 基于 `handout-book-index.json` 即时返回带摘要高亮的匹配小节列表与模块筛选结果
- **AND** 点击结果 SHALL 精准跳转至对应讲次与 `#h<n>-...` 锚点。

### Requirement: 后端笔记、阅读进度与分层画像埋点互通
系统 SHALL 在保留并扩展 `LearningNote` 与新增 `HandoutReadingProgress` 持久化模型的基础上，打通课堂与全屏电子书的同一锚点笔记共享、断点续读以及分层学习证据采集，同时确保匿名访客演示态不产生未授权 401 请求异常。

#### Scenario: 课堂与讲义双向笔记及隐私边界
- **WHEN** 已登录学生在课堂某幕或全屏讲义对应小节创建、编辑或删除笔记时
- **THEN** 系统 SHALL 通过 `/api/learning-notes` 持久化与 `lessonId`、`sectionAnchor`、`stepId` 及预留划词/快照字段关联的笔记，并在另一端实时可见
- **AND** 向画像行为管线发送 `handout_note_activity` 事件时 MUST 仅上报匿名位置与数量元数据，不得泄露笔记正文。

#### Scenario: 阅读进度持久化与分层证据隔离
- **WHEN** 已登录学生在全屏电子书浏览小节、展开浮窗或提交行内微自测时
- **THEN** 系统 SHALL 通过 `/api/handout-progress` 幂等合并已读小节集合与有效阅读时长
- **AND** 行内自测与仿真校验产生的核心事件 MUST 携带 `sourceSurface` 自读来源标记并与正式随堂交卷统计保持严格隔离。
