## ADDED Requirements

### Requirement: 六讲纯线上扩展讲义深度与三方评审准入
全部 6 讲纯线上扩展讲义（`ext-2-1`、`ext-2-4`、`ext-3-6`、`ext-4-6`、`ext-5-3`、`ext-6-1`）SHALL 补齐 `:::symbols`、`:::derivation`、`{{tip}}`、`:::lab`、`:::quickcheck` 与 `:::deepdive` 交互结构，且 MUST 先通过 `kg_prereq_guard.py audit --strict` 与「主作者 + Codex + Kimi」三方独立评审（最多 3 轮，直至 0 P0 阻断项）后才可导出接入 `course-content/runtime/` 与重建 XeLaTeX PDF。

#### Scenario: 三方评审清零后接入运行态
- **WHEN** 6 讲 `ext-*` 扩展讲义完成三方评审并记录 0 个未解决 P0 阻断项
- **THEN** 执行导出、编译与 PDF 重建后，`npm run handout:validate` 对全部 38 讲返回零错误通过

### Requirement: 讲义中心与阅读器多模态伴学融合及防剧透隔离
`HandoutBookHub` SHALL 展示正确的「六卷三十八讲」结构，不在学生可见文案暴露内部技术实现词（如 `Rust/WASM`），并消除 6 讲 `ext-*` 指向不存在互动课堂路由的 404 链接；`InteractiveHandoutReader` SHALL 提供可折叠多模态伴学栏，并在课堂测验锁定（`antiSpoiler` / `deepDiveLocked`）时隐藏存在剧透风险的课件、信息图与板书视频资源。

#### Scenario: 纯线上扩展讲义卡片与阅读器
- **WHEN** 用户在讲义中心或阅读器访问 `ext-2-1`、`ext-2-4`、`ext-3-6`、`ext-4-6`、`ext-5-3`、`ext-6-1`
- **THEN** 卡片按钮导航至本讲线上微课伴学入口而非 404 课堂，阅读器顶栏提供关联主线课堂入口且正文上方默认凸显线上主讲微课与播客伴听
