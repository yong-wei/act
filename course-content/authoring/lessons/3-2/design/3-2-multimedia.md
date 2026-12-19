# 多模态资源设计 | 单元 3-2：根轨迹相角条件、八大绘制法则与广义拓展

本单元媒体资产服务于 2026 新版大纲《3-2：根轨迹相角条件、八大绘制法则与广义拓展》，所有控制轨迹图与数值校验统一以 GNU Octave `control` 包及系统 Rust 数值内核为真值来源。

## 一、核心图谱与课程媒体清单

| 编号 | 文件名 | 类型 | 引用位置 | 资源作用 |
|:---:|---|---|---|---|
| 1 | `3-2-fig-01-angle-rules-benchmark.webp` | Octave/PDF 双模核心图 | `handout` §2；`interactive-page` `step-05`, `step-07` | 并置展示图 3-2-1(a) 矢量出射角 $135^\circ$ 与圆弧会合轨迹，及图 3-2-1(b) 四阶标杆四支轨迹、渐近线与 $\zeta=0.5$ 不可达反例 |
| 2 | `3-2-fig-02-generalized-delay-multiloop.webp` | Octave/PDF 双模核心图 | `handout` §3；`interactive-page` `step-09`, `step-10` | 对比图 3-2-2(a) 常规 $180^\circ$ vs 零度 $0^\circ$ 分叉、(b) 纯滞后 $e^{-s}/(s+1)$ 原超越方程周期水平条带与 $2\pi/\tau$ 渐近间距、(c) 双回路先内后外接力 |
| 3 | `3-2-info.png` | 讲义信息图 | 讲义收束；总结页辅助卡片 | 汇总本讲核心矢量条件、八大法则、标杆与广义拓展架构 |
| 4 | `3-2-cover-comic.png` | 封面图 | 课程入口预览 | 提供统一课程视觉入口 |
| 5 | `3-2-slides.pdf` / `3-2-intro-video.mp4` / `3-2-course.mp4` / `3-2-audio.m4a` | 课程级归档媒体 | 课程入口及归档回看 | 提供音视频及归档支持（不承担当前新版核心公式替代） |

## 二、真值与复用规范

- `3-2-fig-01-angle-rules-benchmark.webp` 与 `3-2-fig-02-generalized-delay-multiloop.webp` 同步配套 `.pdf` 矢量版本供印刷版 PDF 讲义高质量嵌入。
- 课堂实时交互实验由运行态 `control-stage-lab`（`scene: "root_locus_lab"`，`hideMargins: true`）基于 Rust 内核实时计算并绘制四阶标杆全部 4 条根轨迹分支及单位阶跃响应。
