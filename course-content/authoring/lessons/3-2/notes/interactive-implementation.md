# 3-2 互动课实现说明（2026 Classroom 2.0）

- 路由段：`unit-3-2-routh-stability-boundary`（沿用 `volumes.ts` 真源注册，通过 `isClassroom2MigratedRoute` 路由至 Classroom 2.0 双屏舞台）
- Preset Key：`unit-3-2-routh-stability-boundary-v1`
- 运行时契约：`course-content/authoring/lessons/3-2/design/3-2-interactive-contract.yaml`（`contract_version: 2`，13 幕 `5400s`）
- 交互实验台：`step-08` 挂载 `root_locus_lab`（`plantNumerator: [1, 3]`、`plantDenominator: [1, 6, 13, 20, 0]`、`gainRange: [0.5, 18.0, 0.2]`、`initialParams: { gain: 2.6 }`、`hideMargins: true`），实时驱动 4 支四阶标杆轨迹与时域阶跃演化，屏蔽未学裕度。
- 防剧透与去偏：`step-03/06/12` 全 6 道活动卡及讲义内嵌快检均经四选项、6 项绝对词禁查与双口径长度校验；测验幕讲义仅锁定至唯一中性流程节并隐藏全屏外链。
