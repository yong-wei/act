# vol4-interactive-runtime-and-media-alignment Specification

## Purpose

定义第四单元重组后，受影响课次的互动课堂契约、前端课程目录、自适应学习路径技能单元、旧多模态媒体隔离及运行态编译与自动化测试的同步验收标准。

## Requirements

### Requirement: 保持既有课次身份与共享课堂壳层不变的同时同步互动契约
重组 `4-2`、`4-4`、`4-5`、`4-6`、`6-1` 的课堂内容时，系统 MUST 保留既有 `lessonId`、`routeSegment` 与 `presetKey`（不破坏历史学生提交记录、路由与共享 Classroom 壳层契约），并同步更新各讲 `design/*-interactive-contract.yaml`、`design/*-interactive-page.md`、`manifest.json`、`graph/{nodes,relations}.jsonl`、`src/lib/unit-4-{2,4,5,6}-course.ts`、`src/lib/unit-4-{2,4,5,6}-ai-contexts.ts` 及 `src/lib/interactive-handout/volumes.ts`，确保学生可见标题、知识点绑定、AI 幕次上下文与测验题目完全对齐重组后讲义。

#### Scenario: 新版 `4-4` 与 `4-5` 互动课堂加载与门禁校验
- **WHEN** 教师或学生访问 `4-4`（串联校正）与 `4-5`（实用 PID 与失配边界）的互动课与讲义阅读页
- **THEN** 路由保持原有 `routeSegment` 不变，页面标题、步骤内容、实时实验台参数、测验题与 AI 隐藏上下文均与重组后的 `4-4`/`4-5` 讲义逐幕一致，不残留卡里托诺夫/IMC/QFT 内容

### Requirement: 隔离内容已过期的旧多模态音视频与课件资源
凡因本次重组导致核心教学主题发生实质改变的课次（尤其是 `4-4`、`4-5`，以及移除 LQR/LQG 的 `4-2`、移除典型 I/II 型的 `4-6`），其基于旧讲义生成的 Notebook 音视频/课件/信息图（如原 `4-5-audio.m4a`、`4-5-course.mp4`、`4-5-slides.pdf`、`4-5-info.webp` 与对应 `notebook-transcripts.md`）MUST 在 `*-media.md` 与运行态投影中被显式隔离或标记待重制，严禁在新版 PID 讲次页面继续向学生播放旧版卡里托诺夫/QFT 音频、视频或课件。

#### Scenario: 访问重组后 `4-5` 课程入口与讲义伴学栏
- **WHEN** 学生打开新版 `4-5` 课程入口页或讲义多模态伴学栏
- **THEN** 页面不再展示指向旧版卡里托诺夫/QFT 内容的音频、视频、课件或台词检索命中；已验证兼容或重制后的新版数值图与封面资源正常呈现

### Requirement: 学习路径、运行态编译与受影响测试全量收口
系统 SHALL 同步更新 `scripts/learning-path/pbg-skill-definitions.ts`（及派生的学习路径图谱 JSON）中关于 `4-4`、`4-5`、`4-6` 的技能单元与前置映射，完成作者态到运行态导出（`review_lesson_content.py`、`handout:compile`、`handout:validate`），并更新且全量通过受影响的单元测试（含 `unit-4-{1,2,4,5,6}-course.test.ts`、`unit-6-1-course.test.ts`、`interactive-manifest-runtime.test.tsx`）与 `npm run typecheck`。

#### Scenario: 阶段 3 全量工程门禁验证
- **WHEN** 执行内容审核、讲义编译校验、TypeScript 类型检查与受影响 Vitest 测试套件
- **THEN** 所有校验与测试均零错误通过，且 `course-content/runtime/handout-book-index.json` 与全部受影响 `interactive-manifest.json`/`interactive-handout.json` 反映最新 `284` 图谱与重组后卷四结构
