## ADDED Requirements

### Requirement: 教学媒体资产入库格式与排除规则
系统 SHALL 为 38 讲课程入库 2026 版多模态教学资源，排除单图栅格化的 `*-slides.pptx` 与 `*-cover-comic.pdf`，仅以 `*-slides.pdf` 作为课件交付物，并将所有交付用位图（知识总结信息图与情景导入漫画）以 WebP 格式存放在 `media/processed/` 与 `runtime/lessons/<id>/media/`。

#### Scenario: 排除 PPTX 并通过 WebP 格式准入
- **WHEN** 检查 38 讲课程的 `authoring/lessons/<id>/media/processed/` 与 `runtime/lessons/<id>/media/`
- **THEN** 不存在任何 `*-slides.pptx` 或 `.png` 位图文件，且 `npm run verify:image-formats` 返回通过

### Requirement: 三层视听资源差异化教学定位与界面呈现
课堂入口页 `UnifiedCourseEntry` SHALL 依据课次实际媒体形态区分三层视听资源，严禁将 1–2 单元共 8 支重制数字人叙事主片（`1-1..1-3`、`2-1..2-5`）标注为“3 分钟微预习”，并 SHALL 提供 HTTP Range 流式播放、同源 WebVTT 字幕轨及完整多元伴学资源台。

#### Scenario: 重制数字人叙事主片课程入口页
- **WHEN** 用户访问 `1-1..1-3` 或 `2-1..2-5` 的互动课堂入口页
- **THEN** Tab 1 显示「数字人叙事导学」与真实形态角标，播放器挂载 `<id>-cover-comic.webp` 海报与中文字幕轨，支持 HTTP `206 Partial Content` 拖动跳转，且 Tab 3 完整提供播客、板书串讲微课、`slides.pdf`、漫画与信息图（含 `1-1-info.webp`）

#### Scenario: 无导学视频的主线课入口页
- **WHEN** 用户访问 `3-10`、`4-8`、`4-9` 或 `6-1` 的互动课堂入口页
- **THEN** Tab 1 显示「情景漫画与导学」，展示情景导入漫画并提供一键切换播放板书串讲微课

### Requirement: 旧转写批次防错绑
`media_transcripts.py` SHALL 校验 ASR 批次记录中的 `sourceSha256` 与当前媒体文件字节摘要一致；若不一致则不得生成错误的 `.transcript.json`，并 SHALL 清理失效旧转写文件。

#### Scenario: 新版音频或视频覆盖旧版文件
- **WHEN** 对新入库的 `<id>-audio.m4a` 或 `<id>-course.mp4` 运行 `export_runtime.py`
- **THEN** 若旧批次 `sourceSha256` 不匹配，不产出绑定旧台词的 `.transcript.json`
