# Car Lab 平衡内环统一实测数据集数据字典（v1）

- **数据集标识**：`carlab-balance-telemetry-v1`
- **原始日志来源**：`car-lab/data/raw/ble-41a1450d-2b22-467d-a4a4-d9c0ce2743ee-1.jsonl`（记录索引 `2547..2696`，共 `150` 帧连续运行采样）
- **采集时间窗（UTC）**：`2026-12-04T04:29:50.455Z` 至 `2026-12-04T04:30:21.850Z`（主机接收时间窗跨度 `31.395 s`；按设备毫秒时标计算的有效采样时长为 `31.372 s`，基准仿真按 `5 ms` 步长实际运行 `31.370 s`）
- **采样时序统计**：总时长 `31.372 s`，BLE 报告步长中位数 `0.211 s`（固件内部角度 PID 周期 `0.01 s`，速度/转向 PID 周期 `0.05 s`）
- **配套文件**：
  - [carlab-balance-telemetry-v1.csv](./carlab-balance-telemetry-v1.csv)（标准二维表，供学生或脚本直接加载）
  - [carlab-balance-telemetry-v1.json](./carlab-balance-telemetry-v1.json)（含完整元数据与采样序列）
  - [reproduce_baseline_residual.mjs](./reproduce_baseline_residual.mjs)（零外部依赖可复现基准对比脚本）
  - [baseline-pd-comparison.json](./baseline-pd-comparison.json)（基准运行实测对照输出）

---

## 一、坐标系与符号约定

依据平行项目 `car-lab/packages/sim-core/balance-dynamics.mjs`（`planar-diff-wheel-torque-v0.1`）：
- **车体坐标系**：`+X` 朝正前方，`+Y` 朝左侧，`+Z` 朝上方。
- **俯仰倾角 $\theta$**：绕 `+Y` 轴旋转；$\theta > 0$ 表示车体**前倾**。
- **前向位移与速度**：`p`（单位 `m`）与 `v`（单位 `m/s`）以向前为正；车轮角速度与线速度满足 $v = r\cdot \omega_w$（其中 `wheelRadiusM = 0.034 m`）。
- **控制指令极性**：对齐 `car-lab/packages/control-core/balance-firmware.mjs`（`fw-control-lab`）的 `balanceOutput = -angleOutput`；**在速度/转向外环、积分状态及姿态滤波偏置给定的条件下（且角度比例作用占主导时）**，车体前倾（$\theta > 0$）倾向于输出正 `PWM` 驱动车轮向前拉回重心。实际完整固件还叠加速度外环目标偏置、积分累积、角速度微分项与左右差速转向指令，因此单帧倾角符号不能单独决定总 `PWM` 的正负号（例如本切片中有 11 帧在倾角为正时仍呈现负平均 PWM，上述多环叠加与滤波器/采样异步属于主要候选解释）。

---

## 二、CSV/JSON 数据列定义（全量采用 SI 单位或明确工程百分比）

| 列名 | 类型 | 单位 | 物理含义 |
| --- | --- | :---: | --- |
| `sample_idx` | integer | `1` | 切片内顺序编号（`0`～`149`） |
| `device_sequence` | integer | `1` | 下位机 BLE 硬件帧序号 |
| `device_tick_ms` | integer | `ms` | 下位机系统毫秒时标 |
| `time_s` | number | `s` | 相对本切片首帧的统一物理时间 $(t - t_0)/1000$ |
| `dt_s` | number | `s` | 与上一帧的时间间隔（首帧为 `0`） |
| `angle_deg` | number | `deg` | 板载互补滤波输出俯仰倾角 |
| `angle_rad` | number | `rad` | 换算为弧度的俯仰倾角 |
| `left_rps` / `right_rps` | number | `rev/s` | 左、右轮编码器实测转速（每转 `408` 脉冲） |
| `left_wheel_rad_s` / `right_wheel_rad_s` | number | `rad/s` | 左、右轮角速度（SI 单位：$2\pi\times\text{rps}$） |
| `mean_wheel_rad_s` | number | `rad/s` | 左右轮平均角速度 |
| `pwm_left_pct` / `pwm_right_pct` | number | `%` | 左、右电机驱动 PWM 占空比指令（范围 `[-100, 100]`） |
| `mean_pwm_pct` | number | `%` | 左右轮平均 PWM 指令百分比 |
| `run_flag` | integer | `1` | 平衡控制启用标志（本数据集全部为 `1`） |
| `speed_level` | integer | `1` | 固件遥控速度挡位 |
| `attitude_valid` | boolean | `bool` | IMU 姿态解算有效标志（全部为 `true`） |

---

## 三、关联模型版本与标定物理参数（`planar-diff-wheel-torque-v0.1`）

- **参数溯源标签**：`PARAMETER_PROVENANCE = "calibrated_motion_20261203"`
- **核心已知量与标定证据等级**：
  - `wheelRadiusM = 0.034 m`、`trackWidthM = 0.174 m`（实测几何尺寸）
  - `encoderCountsPerRev = 408 count/rev`（5 圈手转实测标定）
  - `deadzonePwm = 3.18 %`（OLED 手动回读实测均值：左 `3.33%`，右 `3.04%`）
  - `uprightBalanceBiasDeg = -2.012 deg`（实车机械重心直立静态零偏）
  - `bodyMassKg = 0.65 kg`、`wheelMassKg = 0.045 kg`、`batteryVoltageV = 8.0 V`（名义质量/供电基准）
  - `comHeightM = 0.055 m`、`bodyPitchInertiaKgM2 = 0.001825 kg·m²`、`pitchDampingNmsRad = 0.01487 N·m·s/rad`、`motorKtNmA = 0.01856 N·m/A`、`motorKeVsRad = 0.003207 V·s/rad`（2026-12-03 闭环运动系统辨识）
- **固件基准控制参数与硬件边界（`fw-control-lab`）**：
  - 10 ms 角度环 PID：`kp = 3.0, ki = 0.1, kd = 3.0, outputMin = -100, outputMax = 100, deadZone = 3.0`
  - 50 ms 速度环 PID：`kp = 2.0, ki = 0.05, kd = 0.0, outputMin = -10, outputMax = 10`
  - 安全硬边界：`±50°` 倾倒强制停机、`0.6 s` 通信失联软停车保护。

---

## 四、可复现基准对比执行方式

在 ACT 仓库根目录运行以下命令（不依赖蓝牙硬件，也不依赖外部目录）：

```bash
rtk node course-content/authoring/resources/car-lab/reproduce_baseline_residual.mjs
```

运行后将重新计算 `baseline-pd-comparison.json`：本切片绝对实测倾角均值为 `-1.5108°`，相对于标称机械零偏（`-2.012°`）的均值偏移为 `+0.5012°`、相对零偏 RMS 为 `2.9161°`；无外扰标定数字孪生基准闭环仿真的倾角均方根为 `0.2176°`、可在 `0.03 s` 内进入并持续保持在 `±1°` 误差带内（非严格零稳态偏置证明）；简化无积分静态 PD 模型对照 BLE 降采样帧的瞬时指令 RMS 残差为 `9.5658%`（候选成因包括内部 `10 ms` 积分器状态差异、差速转向、滤波校正、机械零偏漂移与真实外扰，单切片数据不独立分离各成因占比）。
