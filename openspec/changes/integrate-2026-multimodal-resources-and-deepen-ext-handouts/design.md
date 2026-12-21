# Design: 多模态资源挂载、双视频定位与扩展讲义深化

## 1. 媒体资产入库与格式规范

数据源：`/Users/YW/Downloads/自动控制原理2026-Notebook全套教学资源/`（6 单元 / 8 模块 / 38 讲）。

| 资源文件名 | 是否入库 | 目标路径规则 | 格式与处理说明 |
| :--- | :---: | :--- | :--- |
| `<id>-audio.m4a` | 是 | `media/processed/<id>-audio.m4a` | 原样复制，保持 MPEG-4 音频封装 |
| `<id>-course.mp4` | 是 | `media/processed/<id>-course.mp4` | 原样复制，图解板书串讲微课 |
| `<id>-slides.pdf` | 是 | `media/processed/<id>-slides.pdf` | 原样复制，唯一课件交付格式 |
| `<id>-slides.pptx` | **否** | — | 实测单张截图无文本节点，按用户要求剔除 |
| `<id>-info.png` | 转换后入库 | `media/processed/<id>-info.webp` | 使用 `sharp` 转高保真 WebP（`quality: 92, alphaQuality: 100, smartSubsample: true, effort: 5`） |
| `<id>-cover-comic.png` | 转换后入库 | `media/processed/<id>-cover-comic.webp` | 同上，严禁残留 `.png` 触发 `verify:image-formats` 阻断 |
| `<id>-cover-comic.pdf` | **否** | — | 交付场景统一采用高清 WebP |
| `<id>-intro-video.srt` | 是（既有） | `media/processed/` → `runtime/.../media/` | 在 `export_runtime.py` 增加 `.srt`/`.vtt` 静态复制后缀 |

### 防旧 ASR 转写错绑
`course-content/scripts/media_transcripts.py` 中 `build_from_asr_batch` 在返回 payload 前校验 `transcript.get('sourceSha256')` 与目标媒体实际 `sha256` 是否一致；不一致则返回 `None`，并由 `export_media_transcripts` 删除过期的旧 `.transcript.json`，杜绝 2026-08/09 旧台词绑定到 2026-12 新音视频。

## 2. 服务端流式读取与字幕轨接口

1. **`src/app/course-runtime/[...assetPath]/route.ts`**：
   - 增加 `.srt` 与 `.vtt` MIME 类型。
   - 复用 `resolveBoundMediaByteRange` 支持 HTTP `Range`（`206 Partial Content`、`Accept-Ranges: bytes`、node `createReadStream`），确保 100–287 MB 的 1080p 视频可拖动且不整文件读入内存。
2. **`src/app/api/course-runtime/captions/[lessonId]/[mediaKind]/route.ts`**：
   - 仅允许受控 `lessonId`（防路径穿越）与 `mediaKind === 'intro-video' | 'course' | 'audio'`。
   - 优先读取 `course-content/runtime/lessons/<lessonId>/media/<lessonId>-<mediaKind>.srt` 转为 `WEBVTT`；若无 `.srt` 则回退读取对应 `.transcript.json` 中非空 `cues` 数组并校验 `sha256`（仅用于 `1-1..1-3` 等脚本字幕源），转为 `WEBVTT` 返回；均无则返回 `404`。
3. **`projectRuntimeMediaResources` (`src/lib/course-bundle/runtime-reads.ts`)**：
   - 保留已挂载 `activeRelease` 时的严格 fail-closed 契约（对象不在清单中返回 `{ url: null, status: 'pending' }`）。
   - 仅在 `activeRelease === null && !binding`（未挂载 manifest 的本地开发态）时，探测本地 `course-content/runtime/${runtimePath}` 是否真实存在；存在则返回 `/api/course-runtime/assets/${runtimePath}` 且 `status: 'ready'`，不存在仍返回 `pending`。

## 3. 前端共享多模态目录与组件契约

新增 `src/features/interactive/shared/lesson-multimodal-catalog.ts`：
- 区分三类课程形态：
  - `digital-human-film`：`1-1..1-3`、`2-1..2-5`（8 讲重制数字人叙事主片）
  - `scenario-intro`：其余存在 `<id>-intro-video.mp4` 的课次
  - `comic-and-course`：无 `<id>-intro-video.mp4` 的主线课（`3-10`、`4-8`、`4-9`、`6-1`）与 6 讲 `ext-*` 纯线上扩展专题
- 维护 6 讲 `ext-*` 到主线父课路由映射：
  - `ext-2-1` → `unit-2-1-time-domain-modeling`
  - `ext-2-4` → `unit-2-4-time-frequency-bridge`
  - `ext-3-6` → `unit-3-6-nyquist-criterion-margins`
  - `ext-4-6` → `unit-4-6-frequency-domain-design`
  - `ext-5-3` → `unit-5-3-mpc-case-study`
  - `ext-6-1` → `unit-6-1-course-synthesis`
- 所有学生可见文案禁止暴露 `Rust`、`WASM`、`NotebookLM`、`canonicalId`、`sha256`、`manifest` 等内部实现词。

### `UnifiedCourseEntry`
- 自动从 `lessonRuntime.mediaResources` 解析 `intro-video.mp4`（不局限于为 `null` 的 `manifest.steps[0]?.mediaBridge?.introVideoFilename`）。
- Tab 1 按 `introTier` 动态显示「数字人叙事导学」/「课前情景导学」/「情景漫画与导学」，挂载海报 `<id>-cover-comic.webp` 与中文字幕 `<track>`。
- Tab 3 升级为「播客·板书微课与图解资料」，复用 `NativeMediaCoordinator`、`TrackedMediaElement` 与 `parseLessonMediaDeepLink`，展示《闲聊自控》播客、图解板书串讲微课、课件提纲 PDF、情景漫画与一页知识总结信息图（移除 `1-1` 特判禁用）。

### `HandoutBookHub` & `InteractiveHandoutReader`
- 目录页标题与筛选文案更新为「六卷三十八讲」，`Rust/WASM 实验台` 改为 `实时仿真实验台`。
- `vol-ext` 卡片右侧 CTA 改为「视频与播客伴学」（跳转 `/interactive-learning/handouts/${lessonId}?companion=video`），消除 404。
- 阅读器顶栏对 `ext-*` 显示关联主线课堂入口；正文上方新增 `print:hidden` 的「多模态伴学栏」（当 `antiSpoiler || deepDiveLocked` 时隐藏剧透风险资源 `slides.pdf`/`info.webp`/`course.mp4`），支持悬浮/展开播客迷你条（边听边读、倍速切换）、视频切换播放（`ext-*` 突出板书串讲主讲视频，`1-1..2-5` 支持数字人主片与板书微课双源切换）、课件 PDF 打开、漫画/信息图灯箱查看。

## 4. 六讲扩展讲义深化与三方评审矩阵

| 课次 | 符号卡 `:::symbols` | 分步推导 `:::derivation` | 交互实验 `:::lab` | 快检 `:::quickcheck` | 折叠深潜 `:::deepdive` | 行内微浮窗 `{{tip}}` |
| :--- | :---: | :---: | :--- | :---: | :---: | :---: |
| `ext-2-1` | 1 | 1 | `first_order_anchor` | 3 | 1+ | 6+ |
| `ext-2-4` | 1 | 1 | `second_order_spectrum` | 3 | 1+ | 6+ |
| `ext-3-6` | 1 | 1 | `bode_nyquist_lab` | 3 | 2+ | 6+ |
| `ext-4-6` | 1 | 1 | `compensator_design_lab` | 3 | 1+ | 8+ |
| `ext-5-3` | 1 | 1 | `bode_nyquist_lab` | 3 | 1+ | 8+ |
| `ext-6-1` | 1 | 1 | `root_locus_lab` | 3 | 1+ | 8+ |

所有 `:::lab` / `{{param}}` 与其配套交互说明不包裹独立编号 `$$...$$` 公式，确保 HTML 与 XeLaTeX PDF 公式编号一致。
三方评审：Party 1（主作者 + 机器门禁 + Octave）、Party 2（Codex `gpt-6.1-sol` `high` 只读科学性与契约审）、Party 3（Kimi `kimi-code/k3.1-pro` `high` 只读教学法与可读性审），最多 3 轮，0 P0 方可导出接入 runtime。
