---
name: interactive-lesson
description: 依据已批准的课程设计实现互动页面或修复指定课次。
---

# interactive-lesson

正式页面读取 runtime；内容变更先修作者态和导出链，不手写第二份 runtime 真源。保留师生身份隔离、作答持久、隐藏式 AI 上下文、标准组件和 Rust/WASM 仿真边界。互动课程新建或整体重构完成后，**必须**通过 `npm run startup` 启动完整本地服务并在**真实浏览器**中执行端到端实机验证，逐幕逐拍核查渲染、布局、交互、入口开课（教师/管理员）、大屏超大二维码与显式结课弹窗、双端同步及控制台/网络零报错（`console.error = 0`、`pageerror = 0`）；不得以单元测试、静态检查或构建通过替代浏览器实机验收。实机视觉基线：多拍页面须首拍完整列出各条目并按拍清晰化强调；同幕多拍禁止内容同构；公式推导色块禁止缩放重叠；SVG 框线须严格包裹全部文本；配图须高分辨率清晰显示。局部修复更新受影响证据，不伪造完整或独立审查。子代理仅在已授权时调用。实现后的独立/三方审核最多进行 3 轮；经过最多 3 轮审核且无 P0 阻塞即视为通过，剩余非 P0 项记入课程笔记或最终汇报，不再继续追加轮次。

## 按任务读取

- 局部修复：读取目标实现、对应设计/契约与直接相关测试，不先做整课全量验收。
- 新建完整课程：读取 [实现工作流](references/authoring-workflow.md#工作流)。
- 媒体与路径：读取 [media-and-path-rules.md](references/media-and-path-rules.md)；代码媒体另读 [runtime-code-generated-media.md](references/runtime-code-generated-media.md)。
- 设计核对与记录：读取 [verification-and-note-update.md](references/verification-and-note-update.md)。
- 完整双角色验收：读取 [closed-loop-browser-validation.md](references/closed-loop-browser-validation.md)，按实际角色加载细则。
- 入口/媒体索引：读取 [runtime-entry-page-pattern.md](references/runtime-entry-page-pattern.md) 或 [runtime-media-index-contract.md](references/runtime-media-index-contract.md)。
- AI 上下文变化：读取 [AI 上下文约束](references/authoring-workflow.md#ai助手上下文配置强制设计原则)。

已有未变化的证据可复用。只为会改变目标、授权或重要教学含义的缺失信息提问；普通可逆实现与表达选择自主完成。当前用户明确指令优先于技能建议，项目安全和数据约束继续有效。
