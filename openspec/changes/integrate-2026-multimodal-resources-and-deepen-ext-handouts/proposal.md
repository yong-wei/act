# Proposal: 2026 全套多模态教学资源挂载、双视频差异化定位与 6 讲扩展互动讲义深化

## Why

1. **全套新制作多模态教学资源尚未接入运行态与前端页面**：38 讲（32 讲核心互动课 + 6 讲纯线上高阶拓展）的 2026 版 Gemini Notebook 资源（播客音频 `audio.m4a`、板书串讲微课 `course.mp4`、课件 `slides.pdf`、知识总结信息图 `info`、情景导入漫画 `cover-comic`）已完成本地下载质检，但仍未入库 `course-content/authoring/` → `runtime/`，且 `UnifiedCourseEntry` 与 `InteractiveHandoutReader` 未完整渲染。
2. **PPTX 课件格式核验结论**：经解包检查 `1-1-slides.pptx`、`3-2-slides.pptx`、`6-1-slides.pptx`，每页 XML 均含 `0` 个可编辑文本节点和 `1` 张全幅栅格截图。因此**严禁复制或挂载任何 `*-slides.pptx`**，统一仅入库并交付 `<lessonId>-slides.pdf`。
3. **重制数字人故事片与板书微课定位混淆风险**：第一、二单元已重制 8 支 1080p 数字人出镜叙事教学大片（`1-1..1-3`、`2-1..2-5`，时长 `04:19`～`08:04`），具有连续工程故事线、单元视觉风格与配乐。当前入口页 Tab 1 仍写死为“3 分钟微预习”，且未读取真实 `intro-video.mp4`，必须与 Notebook 的 `course.mp4`（7.5～10 分钟幻灯片板书梳理）和 `audio.m4a`（《闲聊自控》双人伴读播客）建立清晰的教学分工与界面区分。
4. **6 讲纯线上扩展互动讲义深度与链接缺陷**：`ext-2-1`、`ext-2-4`、`ext-3-6`、`ext-4-6`、`ext-5-3`、`ext-6-1` 在 `HandoutBookHub` 与 `InteractiveHandoutReader` 中存在指向不存在互动课堂路由的 404 链接，且 `ext-4-6`、`ext-5-3`、`ext-6-1` 的交互组件数量为 `0`（其余三讲缺少 `:::symbols`、`:::derivation`、`{{tip}}` 与 `:::lab`）。同时，按课程准入要求，6 讲扩展讲义必须先通过三方评审（主作者 + Codex + Kimi，最多 3 轮，直至 0 P0 阻断项）后才允许接入 `course-content/runtime/`。

## What Changes

- **三层视听资源差异化定位与全库 38 讲媒体入库**：
  - `1-1..1-3`、`2-1..2-5`（8 支重制数字人主片）：定位为「数字人叙事导学 · 单元故事主片」，展示真实形态标签与中文字幕轨（`.srt` / `transcript.json` cues → WebVTT），封面海报为 `<id>-cover-comic.webp`。
  - `3-1..5-4`（含既有导学短片课次）：定位为「课前情景导学」。
  - `3-10`、`4-8`、`4-9`、`6-1`（无 `intro-video.mp4` 主线课）：首屏展示情景导入漫画，一键切换板书串讲微课。
  - 全 38 讲 Notebook `course.mp4`：定位为「图解板书串讲 · 体系梳理微课」（在 6 讲纯线上扩展课及无 `intro-video` 主线课中担当主讲视频）。
  - 全 38 讲 Notebook `audio.m4a`：定位为「《闲聊自控》双人伴读播客」（洛嘉 × 思稳），同时接入课堂入口 Tab 3 与讲义阅读器顶部“边听边读”迷你播放条。
  - 全 38 讲 `slides.pdf`：唯一课件交付形态，彻底排除 `.pptx`。
  - 全 38 讲 `info.webp` 与 `cover-comic.webp`：以高清晰度 WebP 入库（满足 `verify:image-formats` 硬门禁，严禁向 `media/processed` 与 `runtime/.../media` 写入 `.png`）。
- **媒体流式传输与防错配保护**：
  - 为 `src/app/course-runtime/[...assetPath]/route.ts` 补齐 HTTP `Range`（`206 Partial Content`）流式传输与 `.srt`/`.vtt` MIME 类型。
  - 新增 `/api/course-runtime/captions/[lessonId]/[mediaKind]/route.ts` 同源 WebVTT 字幕轨接口。
  - 在 `course-content/scripts/media_transcripts.py` 中增加 `sourceSha256` 校验，避免将旧 ASR 批次台词错绑到新版音频/视频。
  - 在 `course-content/scripts/export_runtime.py` 中将 `.srt`/`.vtt` 加入静态媒体导出后缀集合。
  - 仅在未挂载 release manifest 的本地开发态下，允许 `projectRuntimeMediaResources` 将真实存在于 `course-content/runtime/` 的媒体文件投影为 `ready`；已挂载 release manifest 的 fail-closed 契约保持不变。
- **6 讲纯线上扩展互动讲义深化与强制三方评审准入**：
  - 深化 `ext-2-1`、`ext-2-4`、`ext-3-6`、`ext-4-6`、`ext-5-3`、`ext-6-1` 作者态讲义（补齐 `:::symbols`、`:::derivation`、`{{tip}}`、`:::lab` + `{{param}}`、`:::quickcheck`、可折叠 `:::deepdive` 及纯净教材语体）。
  - 先通过 `kg_prereq_guard.py audit --strict`、机器门禁、Octave 算例复核，以及主作者 + Codex (`use-codex`) + Kimi 3.1 Pro (`use-kimi`) 最多三轮三方独立评审（0 P0 阻断项），再导出到 `course-content/runtime/`、重新编译 `interactive-handout.json` 并用 XeLaTeX 重建 6 份出版级 PDF。
- **前端融合改造**：
  - 升级 `UnifiedCourseEntry`：动态识别实际 `intro-video.mp4` 与三层标签、挂字幕轨、Tab 3 恢复完整 4 类多模态资源台（含 `NativeMediaCoordinator` 互斥播放、`TrackedMediaElement` 进度埋点、`?media=<id>&t=<sec>` 深链定位，并开放 `1-1-info.webp`）。
  - 升级 `HandoutBookHub` 与 `InteractiveHandoutReader`：将“五卷三十一讲”更新为“六卷三十八讲”，移除学生可见文案中的 `Rust/WASM` 内部实现词，修复 6 讲 `ext-*` 的 404 `互动课堂` 链接，新增可折叠多模态伴学栏并严守 `antiSpoiler` / `deepDiveLocked` 防剧透不变量。

## Non-Goals

- 不执行生产环境 `deploy:app`、`runtime:publish`、`runtime:activate` 或数据库 schema 变更。
- 不执行 `git commit` 或 `git push`。
- 不修改已有 32 讲主线课的课程大纲、互动课堂步骤脚本或已有主线讲义正文。
- 不引入或挂载任何 `*-slides.pptx` 文件。
- 不新增 TypeScript 物理仿真 stepper（全部讲义交互实验继续基于既有 `ControlStageLab` / `useControlEngine`）。
