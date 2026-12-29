import type { VesselCourseKey } from '@/resources/simulations/experiments/course-catalog';

export interface StepAnswerKey {
  /** 单选题标准选项值（与 StepPredictionSpec.options[].value 一致）。 */
  correctChoice?: string;
  /** 排序题标准顺序（与 StepPredictionSpec.rankItems 文案一致）。 */
  correctOrder?: readonly string[];
  /** 多策略权衡题（如邮轮第 19 步）：按所选策略与实际运行/解释一致性判分，无唯一标准答案。 */
  strategyChoice?: boolean;
  /** 通道角色配对标准答案（pair.id -> 正确 choice 文案）。 */
  correctChannelPairs?: Readonly<Record<string, string>>;
  /** 预期数值靶标核验口径（优先与学生本人实测指标对照，退化时校验物理合理区间）。 */
  numericTarget?: {
    unit: string;
    metricHint:
      | 'rudder_tau'
      | 'yaw_rate_steady'
      | 'heading_overshoot'
      | 'heading_peak'
      | 'water_speed_steady'
      | 'berth_distance'
      | 'bow_clearance'
      | 'voyage_eta'
      | 'voyage_fuel'
      | 'roll_period'
      | 'roll_reduction_pct'
      | 'roll_peak'
      | 'wind_limit'
      | 'dredger_sway'
      | 'dredger_depth';
    plausibleRange: readonly [number, number];
  };
  /** 关键分析步标记：启用「确定性实测数值与反抄袭核验（60%）+ 结构化 AI 量规初评（40%）」。 */
  aiRubricEligible?: boolean;
}

export const COURSE_STEP_ANSWER_KEYS: Readonly<Record<VesselCourseKey, Readonly<Record<number, StepAnswerKey>>>> = {
  destroyer: {
    1: {
      correctChoice: 'command_servo_yaw_heading',
      correctChannelPairs: {
        manual_rudder: '控制输入指令 (°)',
        actual_rudder: '执行器实际位置 (°)',
        yaw_rate: '角速率状态量 (°/s)',
        heading: '航向角度积分输出 (°)',
        speed: '纵向前进速度 (m/s)',
        roll: '转向横倾耦合姿态 (°)',
      },
    },
    2: { numericTarget: { unit: 's', metricHint: 'rudder_tau', plausibleRange: [0.3, 15] } },
    3: { numericTarget: { unit: '°/s', metricHint: 'yaw_rate_steady', plausibleRange: [0.05, 3.0] } },
    4: {},
    5: { correctChoice: 'symmetric_valid_small_signal', aiRubricEligible: true },
    6: { correctChoice: 'linear_overpredicts_yaw_misses_speed_drop', aiRubricEligible: true },
    7: { correctOrder: ['12 m/s 高速工况', '8 m/s 巡航工况', '4 m/s 低速工况'] },
    8: {},
    9: { correctChoice: 'faster_rise_more_overshoot' },
    10: { numericTarget: { unit: '%', metricHint: 'heading_overshoot', plausibleRange: [0, 60] } },
    11: { correctChoice: 'integral_removes_steady_wind_error' },
    12: { correctChoice: 'windup_overshoot_and_slow_recovery' },
    13: { correctChoice: 'heading_not_track' },
    14: { correctChoice: 'wave_freq_roll_yaw_rudder' },
    15: { correctChoice: 'noise_reduction_vs_phase_lag' },
    16: { numericTarget: { unit: '°', metricHint: 'heading_peak', plausibleRange: [9.5, 25] } },
    17: { correctChoice: 'pareto_tradeoff_between_accuracy_and_actuation', aiRubricEligible: true },
    18: { correctChoice: 'slower_narrower_margin' },
    19: { correctChoice: 'high_speed_gain_and_roll_boundary', aiRubricEligible: true },
    20: { aiRubricEligible: true },
  },
  lng: {
    1: {
      correctOrder: [
        '轴速指令（控制器发出的转速参考）',
        '实际轴速（经电机转矩与轴系惯量爬升）',
        '执行器纵向合力（螺旋桨与来流产生的推力）',
        '对水航速（推力克服阻力经船体大惯性积分变化）',
        '北向位置与航程（航速对时间积分形成的位移）',
      ],
      correctChannelPairs: {
        ref_rpm: '瞬时指令给定（第1阶）',
        shaft_rpm: '轴系短滞后跟随（第2阶）',
        thrust_force: '推力随轴速建立（第3阶）',
        water_speed: '船体大惯性慢滞后（第4阶）',
        north_dist: '速度时间积分位移（第5阶）',
      },
    },
    2: { numericTarget: { unit: 'm/s', metricHint: 'water_speed_steady', plausibleRange: [3.8, 4.8] } },
    3: { correctChoice: 'servo_delay_hull_inertia' },
    4: { correctChoice: 'small_asymmetric_residual', aiRubricEligible: true },
    5: { numericTarget: { unit: 'm/s', metricHint: 'water_speed_steady', plausibleRange: [0.1, 3.8] } },
    6: { correctChoice: 'four_quadrant_limited' },
    7: { numericTarget: { unit: 'm', metricHint: 'berth_distance', plausibleRange: [300, 1600] } },
    8: { correctChoice: 'low_speed_extrapolation_gap', aiRubricEligible: true },
    9: { correctChoice: 'safety_vs_time_tradeoff' },
    10: { correctChoice: 'less_overshoot_faster_recovery' },
    11: { correctChoice: 'compensate_with_residual' },
    12: {
      correctOrder: [
        '30% 填充率（液货质量与吃水最小，纵向加速惯性时间常数较短）',
        '70% 填充率（中等液货质量与吃水，惯性与稳性居于中间）',
        '95% 填充率（接近满载，总排水质量与吃水达到最大）',
      ],
    },
    13: { correctChoice: 'turn_lateral_slosh_reaction' },
    14: { correctChoice: 'freq_increases_with_fill' },
    15: { correctChoice: 'smooth_reduces_slosh_costs_time' },
    16: { correctChoice: 'lateral_drift_and_low_speed_rudder_loss', aiRubricEligible: true },
    17: { correctChoice: 'filter_smooth_vs_lag' },
    18: { numericTarget: { unit: 'm', metricHint: 'bow_clearance', plausibleRange: [5, 450] } },
    19: { correctChoice: 'mass_shift_margin_erosion', aiRubricEligible: true },
    20: { aiRubricEligible: true },
  },
  container: {
    1: {
      correctChoice: 'const_power_linear_fuel',
      correctChannelPairs: {
        shaft_rpm: '瞬时量',
        thrust_kn: '瞬时量',
        water_speed: '瞬时量',
        distance: '累计量',
        power_mw: '瞬时量',
        fuel_kg: '累计量',
      },
    },
    2: {
      correctOrder: [
        '0.2 轻载（少箱压载工况）',
        '0.6 中载（常规箱位配载）',
        '0.9 重载（高配载满舱工况）',
      ],
    },
    3: { numericTarget: { unit: 'm/s', metricHint: 'water_speed_steady', plausibleRange: [7.8, 9.2] } },
    4: { correctChoice: 'asymmetric_damping_residual', aiRubricEligible: true },
    5: { correctChoice: 'heavy_longest_nonmonotonic_mid' },
    6: { correctChoice: 'smaller_t_at_10' },
    7: { numericTarget: { unit: '%', metricHint: 'heading_overshoot', plausibleRange: [0, 50] } },
    8: { correctChoice: 'light_overshoot_heavy_sluggish' },
    9: { correctChoice: 'consistent_scheduled' },
    10: { correctChoice: 'prevent_bump' },
    11: { numericTarget: { unit: 's', metricHint: 'voyage_eta', plausibleRange: [650, 950] } },
    12: { correctChoice: 'measured_power' },
    13: { correctChoice: 'ground_locks_eta' },
    14: { correctChoice: 'loading_wind_rudder_fuel' },
    15: { correctChoice: 'real_mean_drag_penalty', aiRubricEligible: true },
    16: { correctChoice: 'tradeoff_noise_vs_lag' },
    17: { numericTarget: { unit: 'kg', metricHint: 'voyage_fuel', plausibleRange: [300, 12000] } },
    18: { correctChoice: 'pareto_tradeoff', aiRubricEligible: true },
    19: { correctChoice: 'interpolation_valid_with_variance', aiRubricEligible: true },
    20: { aiRubricEligible: true },
  },
  cruise: {
    1: {
      correctChoice: 'pod_yaw_fin_roll',
      correctChannelPairs: {
        port_pod: '产生纵横向推力并主导艏摇（耦合横摇/纵摇）',
        starboard_pod: '产生纵横向推力并主导艏摇（耦合横摇/纵摇）',
        port_fin: '靠来流升力主导横摇力矩（耦合升沉/纵摇）',
        starboard_fin: '靠来流升力主导横摇力矩（耦合升沉/纵摇）',
      },
    },
    2: { numericTarget: { unit: 's', metricHint: 'roll_period', plausibleRange: [8, 26] } },
    3: { correctChoice: 'coupled_yaw_sway' },
    4: { correctChoice: 'high_fit', aiRubricEligible: true },
    5: { correctChoice: 'natural_dominant' },
    6: {
      correctOrder: [
        '1.0 倍固有周期（共振区）',
        '1.3 倍固有周期（长周期区）',
        '0.7 倍固有周期（短周期区）',
      ],
    },
    7: {
      correctOrder: [
        '8 m/s 巡航来流',
        '2 m/s 极低速来流',
        '0 m/s 零航速静水',
      ],
    },
    8: { numericTarget: { unit: '%', metricHint: 'roll_reduction_pct', plausibleRange: [15, 95] } },
    9: { correctChoice: 'roll_down_work_up' },
    10: { correctChoice: 'diminishing_saturation' },
    11: { correctChoice: 'turn_roll_coupling' },
    12: { correctChoice: 'slower_more_comfort' },
    13: { correctOrder: ['10 m/s', '8 m/s', '4 m/s'] },
    14: { correctChoice: 'less_lag_more_wear' },
    15: { correctChoice: 'wear_down_tradeoff', aiRubricEligible: true },
    16: { numericTarget: { unit: '°', metricHint: 'roll_peak', plausibleRange: [0.2, 8.0] } },
    17: { correctChoice: 'spatial_gradient', aiRubricEligible: true },
    18: { correctChoice: 'shift_and_load' },
    19: { strategyChoice: true, aiRubricEligible: true },
    20: { aiRubricEligible: true },
  },
  drilling: {
    1: {
      correctChoice: 'planar_three',
      correctChannelPairs: {
        surge: '主动定位控制通道',
        sway: '主动定位控制通道',
        yaw: '主动定位控制通道',
        heave: '静水自回复通道',
        roll: '静水自回复通道',
        pitch: '静水自回复通道',
      },
    },
    2: { correctChoice: 'port_cw_stbd_ccw' },
    3: { correctChoice: 'coupled' },
    4: { correctChoice: 'diag_main_off_cross' },
    5: { correctChoice: 'close_with_residual', aiRubricEligible: true },
    6: {
      correctOrder: [
        '0.04 rad/s（高带宽）',
        '0.025 rad/s（基准带宽）',
        '0.015 rad/s（低带宽）',
      ],
    },
    7: { correctChoice: 'control_precomp' },
    8: { correctChoice: 'zero_offset_relative_flow' },
    9: { correctChoice: 'faster_less_peak' },
    10: { correctChoice: 'avoid_cancel' },
    11: { correctChoice: 'nonzero_drift_mean' },
    12: { correctChoice: 'less_wear_more_lag' },
    13: { correctChoice: 'constrained_respects_limits', aiRubricEligible: true },
    14: { correctChoice: 'smooth_less_saturation' },
    15: { correctChoice: 'reallocate_contains', aiRubricEligible: true },
    16: { correctChoice: 'tradeoff_heading_pos' },
    17: { correctChoice: 'windup_and_jump' },
    18: { numericTarget: { unit: 'm/s', metricHint: 'wind_limit', plausibleRange: [8, 30] } },
    19: { correctChoice: 'combined_load_margin', aiRubricEligible: true },
    20: { aiRubricEligible: true },
  },
  icebreaker: {
    1: {
      correctChoice: 'integrated_azipod',
      correctChannelPairs: {
        port_pod: '偏转矢量同时贡献推力与艏摇力矩',
        stbd_pod: '与左舷协同生成等效转向输入并耦合横纵摇',
        thrust_kn: '力学矢量通道（单位千牛）',
        power_mw: '能量传输速率通道（单位兆瓦）',
        equiv_az: '用于船体转向模型辨识的实际等效输入',
        roll_pitch: '受吊舱垂向偏心力臂耦合影响',
      },
    },
    2: { correctChoice: 'rate_and_lag' },
    3: { numericTarget: { unit: '°/s', metricHint: 'yaw_rate_steady', plausibleRange: [0.05, 3.0] } },
    4: { correctChoice: 'good_fit_small_residual', aiRubricEligible: true },
    5: { correctChoice: 'faster_more_overshoot' },
    6: { correctChoice: 'vector_thrust_works' },
    7: { correctChoice: 'smooth_vs_lag' },
    8: { correctChoice: 'ice_6dof_coupling' },
    9: { correctChoice: 'crushing_bending_slip' },
    10: { correctChoice: 'mismatch_after_ice_entry' },
    11: { correctChoice: 'ice_nonlinear_residual', aiRubricEligible: true },
    12: {
      correctOrder: [
        '0.30 m 薄冰（抗弯破坏门槛较低，可较顺畅破冰保持前进航速）',
        '0.60 m 中等平整冰（阻力与功率显著抬升，航速明显受压）',
        '0.90 m 厚冰（弯曲破坏载荷按厚度的超线性尺度剧增，极易逼近推力上限并发生停滞）',
      ],
    },
    13: { correctChoice: 'strength_raises_fracture_threshold' },
    14: { correctChoice: 'scheduled_adapts_gains' },
    15: { correctChoice: 'ramp_reduces_saturation' },
    16: {
      correctOrder: [
        '1.5 m/s 较高推进速度（冲击冰缘动能大、阻力峰值高，推进功率余量明显收紧）',
        '1.0 m/s 适中推进速度（兼顾通道推进节奏与功率及转向余量均衡）',
        '0.5 m/s 低速推进（瞬时功率峰较低，但暴露时间长且在风流外扰下更易产生横偏漂移）',
      ],
    },
    17: { numericTarget: { unit: 'm/s', metricHint: 'water_speed_steady', plausibleRange: [0.2, 1.8] } },
    18: { correctChoice: 'pareto_balance', aiRubricEligible: true },
    19: { correctChoice: 'honest_boundary_and_stop', aiRubricEligible: true },
    20: { aiRubricEligible: true },
  },
  dredger: {
    1: {
      correctChoice: 'spud_cable_vs_propeller',
      correctChannelPairs: {
        twin_prop_rudder: '自航进场推进与航向操舵',
        spud: '海底有限刚度插桩支承',
        port_winch: '单向受拉横向牵引缆',
        starboard_winch: '单向受拉横向牵引缆',
        ladder: '桥架俯仰升降调节刀深',
        cutter: '旋转切削土体产生切削载荷',
      },
    },
    2: { correctChoice: 'cannot_hold_zero_speed' },
    3: { correctChoice: 'finite_stiffness_build' },
    4: { correctChoice: 'unilateral_tension_and_sway' },
    5: { numericTarget: { unit: 'm/s', metricHint: 'dredger_sway', plausibleRange: [0.005, 0.2] } },
    6: { correctChoice: 'cable_slack_nonlinearity', aiRubricEligible: true },
    7: { numericTarget: { unit: 'm', metricHint: 'dredger_depth', plausibleRange: [19.8, 20.6] } },
    8: { correctChoice: 'zero_production_idle_power' },
    9: { numericTarget: { unit: 'm/s', metricHint: 'dredger_sway', plausibleRange: [0.02, 0.16] } },
    10: { correctChoice: 'faster_track_higher_tension' },
    11: { correctChoice: 'soil_mismatch_not_fatal', aiRubricEligible: true },
    12: { correctChoice: 'capacity_limit_overload' },
    13: { correctChoice: 'smoother_lower_tension' },
    14: { correctChoice: 'bumpless_continuity' },
    15: { correctChoice: 'wind_current_margin_shrink', aiRubricEligible: true },
    16: { correctChoice: 'wave_couples_depth_and_cut' },
    17: { correctChoice: 'chatter_and_false_trip' },
    18: { correctChoice: 'physical_lift_and_stop', aiRubricEligible: true },
    19: { correctChoice: 'soil_and_wave_domain_test', aiRubricEligible: true },
    20: { aiRubricEligible: true },
  },
};

export function getCourseStepAnswerKey(courseKey: string, stepSequence: number): StepAnswerKey | null {
  const vesselKeys = COURSE_STEP_ANSWER_KEYS[courseKey as VesselCourseKey];
  if (!vesselKeys) return null;
  return vesselKeys[stepSequence] ?? null;
}

export function isAiRubricEligibleStep(courseKey: string, stepSequence: number): boolean {
  return Boolean(getCourseStepAnswerKey(courseKey, stepSequence)?.aiRubricEligible);
}
