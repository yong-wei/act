# Tasks

- [x] 1. 创建并严格校验 OpenSpec 变更工件
- [x] 2. 编写并运行幂等媒体入库脚本，将 38 讲 Notebook 资源（不含 `.pptx` / `cover-comic.pdf`，图片转为 WebP）导入 `authoring/lessons/*/media/processed/` 并更新 `*-media.md`
- [x] 3. 强化 `export_runtime.py`（导出 `.srt`/`.vtt`）与 `media_transcripts.py`（`sourceSha256` 防错绑），导出 32 讲主线课媒体至 runtime
- [x] 4. 升级 `src/app/course-runtime/[...assetPath]/route.ts`（HTTP Range + `.srt`/`.vtt`）、新增 WebVTT 字幕路由、并在本地未挂载 manifest 开发态下支持 `projectRuntimeMediaResources` 实文件投影
- [x] 5. 完成 6 讲 `ext-*`（`ext-2-1`, `ext-2-4`, `ext-3-6`, `ext-4-6`, `ext-5-3`, `ext-6-1`）作者态互动讲义深化及本地机器预检（`kg_prereq_guard.py --strict`、解析/KaTeX/纯净度/Octave 校验）
- [x] 6. 执行三方评审循环（主作者 + Codex + Kimi，最多 3 轮，直至 0 P0），并将裁决摘要落盘至 `ext-handout-triparty-review.md`
- [x] 7. 三方评审 0 P0 通过后，导出 6 讲 `ext-*` 至 runtime、编译全 38 讲 `interactive-handout.json`、重建 6 份 XeLaTeX PDF，并通过 `npm run handout:validate`（6 讲 `ext-*` 零错误；5 讲未改动主线课存在既有文案旧债，已在报告说明）
- [x] 8. 新增 `lesson-multimodal-catalog.ts`，升级 `UnifiedCourseEntry`、`HandoutBookHub` 与 `InteractiveHandoutReader`
- [x] 9. 补充单元测试并通过 `verify:image-formats`、`typecheck`、`eslint`、Vitest 回归与真实页面/HTTP 端到端冒烟核验
