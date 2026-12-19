# 3-1 互动课程实现说明（2026 Classroom 2.0）

- **课次与标识**：`3-1`（`routeSegment`: `unit-3-1-pure-pole-stability-and-dynamics`；`presetKey`: `unit-3-1-pure-pole-stability-and-dynamics-v1`）
- **课程题目**：`3-1：有限阶劳斯—赫尔维茨稳定判据与参数稳定域`
- **契约与运行态**：`contract_version: 2`，13 幕共 `5400s`（90 分钟），覆盖 `KP-082..KP-089`。
- **核心互动与仿真能力**：
  - `step-01` / `step-02` / `step-13`：原生 `pipeline`、`roadmap`、`infograph` 矢量图与多拍高亮。
  - `step-04`：三行 `formulaLines`（`eq-1..eq-3`）公式剧场三拍逐行激活。
  - `step-08`：复用并扩展 `control-stage-lab.tsx` 的 `routh_stability_lab`（新增 `plantTemplate: "routh_param_t_lead"` 驱动 $G(s)=K(s+1)/[s(Ts+1)(2s+1)]$ 实算复平面极点与阶跃时域，启用 `hideMargins: true` 与 `gain`/`T` 遥测）。
  - `step-03` / `step-06` / `step-12`：6 道测验题卡开启 `anti_spoiler`、节拍切题与逐题自检揭晓锁定，严禁未揭晓前露出答案正文或后修术语。
