use serde::{Deserialize, Serialize};
use std::collections::HashMap;

use super::frequency::{eval_transfer_function, frequency_response, is_finite_complex, margins};
use super::root_locus::compute_characteristic_roots;
use super::tf::{
    convolve, durand_kerner, normalize_tf, poly_combine, tf_mul, tf_unity_feedback,
};
use super::time::{
    compute_time_metrics, create_canonical_state_space, dot, mat_vec_mul, step_response, vec_add,
    vec_scale,
};
use super::{
    BodeAxisData, ComplexPoint, ControlAnalysisRequest, ControlAnalysisResult, ControlMetrics,
    CurvePoint, FeedbackMode, PhaseCrossoverStatus, RootLocusBranchStructure, RootLocusData,
    RootLocusDiagnostics, RootLocusFiniteZeroCoverage, RootLocusView, RootLocusViews,
    StepResponseData, TransferFunction,
};
use crate::controllers::{StructureSpec, tf_from_structure};

const DERIVATIVE_FILTER_TAU_S: f64 = 0.10;
const COMFORT_OMEGA_MIN: f64 = 0.4;
const COMFORT_OMEGA_MAX: f64 = 2.0;
const COMFORT_OMEGA_SAMPLES: usize = 65;

#[derive(Debug, Deserialize, Clone)]
#[serde(tag = "method", rename_all = "kebab-case")]
pub(crate) enum AdvancedControllerSpec {
    #[serde(rename_all = "camelCase")]
    CompositeCompensation {
        prefilter_gain: f64,
        forward_gain: f64,
        local_feedback_gain: f64,
        disturbance_compensation: f64,
    },
    #[serde(rename_all = "camelCase")]
    Mpc {
        prediction_horizon: usize,
        control_horizon: usize,
        output_weight: f64,
        control_weight: f64,
        terminal_weight: f64,
        input_limit: f64,
        sample_time: f64,
    },
    #[serde(rename_all = "camelCase")]
    OptimizedPid {
        speed_weight: f64,
        energy_weight: f64,
        robustness_weight: f64,
        overshoot_weight: f64,
        search_budget: usize,
    },
}

#[derive(Debug, Deserialize, Clone)]
#[serde(rename_all = "camelCase")]
pub(crate) struct PerturbationScenarioSpec {
    #[serde(default = "default_one")]
    pub(crate) gain_scale: f64,
    #[serde(default = "default_one")]
    pub(crate) pole_scale: f64,
    #[serde(default)]
    pub(crate) disturbance_step: f64,
}

fn default_one() -> f64 {
    1.0
}

#[derive(Debug, Clone)]
pub(crate) struct ControllerChannelBundle {
    pub(crate) loop_tf: TransferFunction,
    pub(crate) closed_loop_tf: TransferFunction,
    pub(crate) control_effort_tf: TransferFunction,
    pub(crate) disturbance_tf: TransferFunction,
    pub(crate) extra_poles: Vec<ComplexPoint>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub(crate) struct SolvedPidGains {
    pub(crate) kp: f64,
    pub(crate) ki: f64,
    pub(crate) kd: f64,
}

fn default_perturbations() -> Vec<PerturbationScenarioSpec> {
    vec![
        PerturbationScenarioSpec {
            gain_scale: 0.85,
            pole_scale: 0.82,
            disturbance_step: 0.25,
        },
        PerturbationScenarioSpec {
            gain_scale: 1.15,
            pole_scale: 0.85,
            disturbance_step: -0.25,
        },
        PerturbationScenarioSpec {
            gain_scale: 0.88,
            pole_scale: 1.18,
            disturbance_step: 0.20,
        },
        PerturbationScenarioSpec {
            gain_scale: 1.12,
            pole_scale: 1.15,
            disturbance_step: -0.20,
        },
    ]
}

fn realizable_structure_tf(spec: &StructureSpec) -> TransferFunction {
    if spec.kind == "pid" && !spec.params.contains_key("tf") {
        let mut with_filter = spec.clone();
        with_filter
            .params
            .insert("tf".to_string(), DERIVATIVE_FILTER_TAU_S);
        return normalize_tf(tf_from_structure(&with_filter));
    }
    if spec.kind == "pd" {
        let k = spec
            .params
            .get("k")
            .or_else(|| spec.params.get("kp"))
            .copied()
            .unwrap_or(1.0);
        let td = spec.params.get("td").copied().unwrap_or(1.0);
        return normalize_tf(TransferFunction {
            numerator: vec![k * (td + DERIVATIVE_FILTER_TAU_S), k],
            denominator: vec![DERIVATIVE_FILTER_TAU_S, 1.0],
        });
    }
    normalize_tf(tf_from_structure(spec))
}

pub(super) fn build_combined_controller_tf(structures: &[StructureSpec]) -> TransferFunction {
    structures
        .iter()
        .filter(|spec| spec.enabled)
        .fold(
            TransferFunction {
                numerator: vec![1.0],
                denominator: vec![1.0],
            },
            |acc, spec| tf_mul(&acc, &realizable_structure_tf(spec)),
        )
}

pub(super) fn is_poly_hurwitz(poly: &[f64]) -> bool {
    let roots = durand_kerner(poly);
    !roots.is_empty() && roots.iter().all(|root| root.re.is_finite() && root.re < -1e-6)
}

pub(super) fn compute_control_signal_and_energy(
    control_effort_tf: &TransferFunction,
    time_range: &super::TimeRangeConfig,
    stable: bool,
) -> (Vec<CurvePoint>, f64, f64, f64) {
    let (points, _) = step_response(control_effort_tf, time_range, super::ResponseType::Step, 0.02);
    if points.len() < 2 {
        return (points, 0.0, 0.0, 0.0);
    }
    let mut raw_integral = 0.0;
    let mut peak = 0.0_f64;
    for idx in 0..points.len() {
        peak = peak.max(points[idx].y.abs());
        if idx > 0 {
            let dt = (points[idx].x - points[idx - 1].x).max(0.0);
            let avg = 0.5 * (points[idx].y + points[idx - 1].y);
            raw_integral += avg * avg * dt;
        }
    }
    let steady_trim = if stable {
        points.last().map(|p| p.y).unwrap_or(0.0)
    } else {
        0.0
    };
    let mut normalized_energy = steady_trim * steady_trim;
    for idx in 1..points.len() {
        let dt = (points[idx].x - points[idx - 1].x).max(0.0);
        let d_left = points[idx - 1].y - steady_trim;
        let d_right = points[idx].y - steady_trim;
        let avg_dev = 0.5 * (d_left + d_right);
        normalized_energy += avg_dev * avg_dev * dt;
    }
    (points, normalized_energy, raw_integral, peak)
}

pub(super) fn compute_comfort_band_peak_from_tf(closed_loop_tf: &TransferFunction) -> Option<f64> {
    let mut peak = 0.0_f64;
    let mut found = false;
    for index in 0..COMFORT_OMEGA_SAMPLES {
        let ratio = index as f64 / (COMFORT_OMEGA_SAMPLES - 1) as f64;
        let omega = COMFORT_OMEGA_MIN * (COMFORT_OMEGA_MAX / COMFORT_OMEGA_MIN).powf(ratio);
        let value = eval_transfer_function(closed_loop_tf, omega);
        if is_finite_complex(value) {
            peak = peak.max(value.norm());
            found = true;
        }
    }
    if found && peak.is_finite() {
        Some(peak)
    } else {
        None
    }
}

fn perturb_plant(plant: &TransferFunction, spec: &PerturbationScenarioSpec) -> TransferFunction {
    let num: Vec<f64> = plant.numerator.iter().map(|v| v * spec.gain_scale).collect();
    let deg = plant.denominator.len().saturating_sub(1);
    let den: Vec<f64> = plant
        .denominator
        .iter()
        .enumerate()
        .map(|(index, coeff)| {
            // Scale lower-order damping/stiffness terms to perturb bandwidth and damping ratio.
            if index == 0 || index == deg {
                *coeff
            } else {
                *coeff * spec.pole_scale
            }
        })
        .collect();
    normalize_tf(TransferFunction {
        numerator: num,
        denominator: den,
    })
}

fn build_composite_bundle(
    plant: &TransferFunction,
    prefilter_gain: f64,
    forward_gain: f64,
    local_feedback_gain: f64,
    disturbance_compensation: f64,
) -> ControllerChannelBundle {
    // Minor inner feedback shapes plant damping: G_inner = (N_p D_h) / (D_p D_h + N_p N_h)
    let local_sensor = TransferFunction {
        numerator: vec![local_feedback_gain, 0.0],
        denominator: vec![0.15, 1.0],
    };
    let dp_dh = convolve(&plant.denominator, &local_sensor.denominator);
    let np_nh = convolve(&plant.numerator, &local_sensor.numerator);
    let g_inner = normalize_tf(TransferFunction {
        numerator: convolve(&plant.numerator, &local_sensor.denominator),
        denominator: poly_combine(&dp_dh, &np_nh, 1.0),
    });

    // Forward compensator: PI + lead disturbance-rejecting stage
    // C_fwd(s) = 0.65 * K_fwd * (0.28s + 1)/(0.08s + 1) * (s + 0.65 + 0.6*K_dist) / s
    let lead_tf = TransferFunction {
        numerator: vec![0.28, 1.0],
        denominator: vec![0.08, 1.0],
    };
    let pi_dist_tf = TransferFunction {
        numerator: vec![1.0, 0.65 + 0.60 * disturbance_compensation],
        denominator: vec![1.0, 0.0],
    };
    let fwd_tf = normalize_tf(TransferFunction {
        numerator: vec_scale(
            &convolve(&lead_tf.numerator, &pi_dist_tf.numerator),
            0.65 * forward_gain,
        ),
        denominator: convolve(&lead_tf.denominator, &pi_dist_tf.denominator),
    });

    let open_loop = tf_mul(&fwd_tf, &g_inner);
    let outer_cl = tf_unity_feedback(&open_loop);

    // Unity-DC dynamic reference prefilter shaping transient overshoot by prefilter_gain
    let prefilter = TransferFunction {
        numerator: vec![0.18 * prefilter_gain, 1.0],
        denominator: vec![0.22, 1.0],
    };
    let closed_loop_tf = tf_mul(&prefilter, &outer_cl);

    // Actuator effort U(s)/R(s) = Prefilter * C_fwd / (1 + C_fwd * G_inner)
    let (base_effort_tf, disturbance_tf) =
        closed_loop_effort_and_disturbance(&fwd_tf, &g_inner, &outer_cl.denominator);
    let control_effort_tf = tf_mul(&prefilter, &base_effort_tf);

    let roots = durand_kerner(&outer_cl.denominator);
    let extra_poles = roots
        .into_iter()
        .map(|c| ComplexPoint { re: c.re, im: c.im })
        .collect();

    ControllerChannelBundle {
        loop_tf: open_loop,
        closed_loop_tf,
        control_effort_tf,
        disturbance_tf,
        extra_poles,
    }
}

pub(super) fn evaluate_linear_hidden_scenario_worst(
    request: &ControlAnalysisRequest,
    bundle_builder: &dyn Fn(&TransferFunction) -> ControllerChannelBundle,
) -> Option<f64> {
    let base_plant = normalize_tf(TransferFunction {
        numerator: request.plant.numerator.clone(),
        denominator: request.plant.denominator.clone(),
    });
    let scenarios = request
        .perturbation_scenarios
        .clone()
        .unwrap_or_else(default_perturbations);
    let mut worst = 0.0_f64;

    for scenario in &scenarios {
        let p_plant = perturb_plant(&base_plant, scenario);
        let bundle = bundle_builder(&p_plant);
        if !is_poly_hurwitz(&bundle.closed_loop_tf.denominator) {
            return Some(9.99);
        }
        let (points, metrics) = step_response(
            &bundle.closed_loop_tf,
            &request.time_range,
            super::ResponseType::Step,
            0.02,
        );
        let (dist_points, _) = step_response(
            &bundle.disturbance_tf,
            &request.time_range,
            super::ResponseType::Step,
            0.02,
        );
        let peak_dist = dist_points
            .iter()
            .map(|p| (p.y * scenario.disturbance_step).abs())
            .fold(0.0_f64, f64::max);
        let tail_err = points
            .last()
            .map(|p| (1.0 - p.y).abs())
            .unwrap_or(1.0);
        let overshoot_ratio = metrics.overshoot_pct.unwrap_or(50.0).max(0.0) / 100.0;
        let ts_term = metrics
            .settling_time_sec
            .unwrap_or(request.time_range.end)
            / request.time_range.end.max(1.0);
        let scenario_score =
            (0.65 * overshoot_ratio + 2.0 * tail_err + 1.0 * peak_dist + 0.30 * ts_term).max(0.0);
        worst = worst.max(scenario_score);
    }

    Some(worst)
}

fn eval_linear_pid_cost(
    plant: &TransferFunction,
    kp: f64,
    ki: f64,
    kd: f64,
    speed_weight: f64,
    energy_weight: f64,
    robustness_weight: f64,
    overshoot_weight: f64,
) -> Option<f64> {
    let mut params = HashMap::new();
    params.insert("kp".to_string(), kp);
    params.insert("ki".to_string(), ki);
    params.insert("kd".to_string(), kd);
    params.insert("tf".to_string(), DERIVATIVE_FILTER_TAU_S);
    let ctrl = tf_from_structure(&StructureSpec {
        kind: "pid".to_string(),
        enabled: true,
        params,
    });
    let loop_tf = tf_mul(&ctrl, plant);
    let cl_tf = tf_unity_feedback(&loop_tf);
    if !is_poly_hurwitz(&cl_tf.denominator) {
        return None;
    }
    let time_range = super::TimeRangeConfig {
        start: 0.0,
        end: 14.0,
        samples: 140,
    };
    let (points, metrics) = step_response(&cl_tf, &time_range, super::ResponseType::Step, 0.02);
    let overshoot = metrics.overshoot_pct.unwrap_or(100.0) / 100.0;
    let ts = metrics.settling_time_sec.unwrap_or(14.0) / 14.0;
    let ss_err = points.last().map(|p| (1.0 - p.y).abs()).unwrap_or(1.0);

    let effort_tf = TransferFunction {
        numerator: convolve(&ctrl.numerator, &plant.denominator),
        denominator: cl_tf.denominator.clone(),
    };
    let (_, energy, _, _) = compute_control_signal_and_energy(&effort_tf, &time_range, true);

    // Mild robustness check under gain scaling
    let mut rob_penalty = 0.0_f64;
    for g_scale in [0.85, 1.15] {
        let scaled_loop = TransferFunction {
            numerator: vec_scale(&loop_tf.numerator, g_scale),
            denominator: loop_tf.denominator.clone(),
        };
        let scaled_cl = tf_unity_feedback(&scaled_loop);
        if !is_poly_hurwitz(&scaled_cl.denominator) {
            return None;
        }
        let (_, m_rob) = step_response(&scaled_cl, &time_range, super::ResponseType::Step, 0.02);
        rob_penalty = rob_penalty.max(m_rob.overshoot_pct.unwrap_or(100.0) / 100.0);
    }

    let energy_excess = (energy - 9.0).max(0.0);
    let cost = speed_weight * (ts + 1.5 * ss_err)
        + overshoot_weight * overshoot
        + energy_weight * (energy / 8.0 + 1.2 * energy_excess)
        + robustness_weight * rob_penalty;
    if cost.is_finite() { Some(cost) } else { None }
}

pub(super) fn solve_optimized_pid(
    plant: &TransferFunction,
    speed_weight: f64,
    energy_weight: f64,
    robustness_weight: f64,
    overshoot_weight: f64,
    search_budget: usize,
) -> SolvedPidGains {
    let dc_den = *plant.denominator.last().unwrap_or(&1.0);
    let dc_num = *plant.numerator.last().unwrap_or(&1.0);
    let inv_dc = if dc_den.abs() > 1e-6 && dc_num.abs() > 1e-6 {
        (dc_den / dc_num).abs().clamp(0.25, 6.0)
    } else {
        1.5
    };

    let budget = search_budget.clamp(12, 300);
    let kp_steps = [0.45, 0.8, 1.2, 1.7, 2.3];
    let ki_steps = [0.2, 0.45, 0.8, 1.2];
    let kd_steps = [0.08, 0.24, 0.44, 0.68];

    let mut best = SolvedPidGains {
        kp: (1.0 * inv_dc).clamp(0.4, 8.0),
        ki: (0.5 * inv_dc).clamp(0.1, 5.0),
        kd: (0.3 * inv_dc).clamp(0.05, 1.4),
    };
    let mut best_cost = f64::INFINITY;
    let mut evals = 0usize;

    'outer: for &kp_m in &kp_steps {
        for &ki_m in &ki_steps {
            for &kd_m in &kd_steps {
                if evals >= budget {
                    break 'outer;
                }
                evals += 1;
                let kp = (kp_m * inv_dc).clamp(0.2, 10.0);
                let ki = (ki_m * inv_dc).clamp(0.05, 6.0);
                let kd = (kd_m * inv_dc).clamp(0.05, 1.4);
                if let Some(cost) = eval_linear_pid_cost(
                    plant,
                    kp,
                    ki,
                    kd,
                    speed_weight,
                    energy_weight,
                    robustness_weight,
                    overshoot_weight,
                ) && cost < best_cost
                {
                    best_cost = cost;
                    best = SolvedPidGains { kp, ki, kd };
                }
            }
        }
    }

    // Deterministic coordinate refinement with remaining budget
    let mut step_frac = 0.25;
    while evals < budget && step_frac > 0.04 {
        let mut improved = false;
        let deltas = [
            (1.0 + step_frac, 1.0, 1.0),
            (1.0 - step_frac, 1.0, 1.0),
            (1.0, 1.0 + step_frac, 1.0),
            (1.0, 1.0 - step_frac, 1.0),
            (1.0, 1.0, 1.0 + step_frac),
            (1.0, 1.0, 1.0 - step_frac),
        ];
        for (dkp, dki, dkd) in deltas {
            if evals >= budget {
                break;
            }
            evals += 1;
            let cand_kp = (best.kp * dkp).clamp(0.2, 10.0);
            let cand_ki = (best.ki * dki).clamp(0.05, 6.0);
            let cand_kd = (best.kd * dkd).clamp(0.05, 1.4);
            if let Some(cost) = eval_linear_pid_cost(
                plant,
                cand_kp,
                cand_ki,
                cand_kd,
                speed_weight,
                energy_weight,
                robustness_weight,
                overshoot_weight,
            ) && cost < best_cost - 1e-6
            {
                best_cost = cost;
                best = SolvedPidGains {
                    kp: cand_kp,
                    ki: cand_ki,
                    kd: cand_kd,
                };
                improved = true;
            }
        }
        if !improved {
            step_frac *= 0.5;
        }
    }

    best
}

struct MpcSimOutcome {
    step_points: Vec<CurvePoint>,
    control_points: Vec<CurvePoint>,
    metrics: ControlMetrics,
    stable: bool,
    control_energy: f64,
    control_energy_integral: f64,
    control_peak: f64,
    comfort_band_peak: Option<f64>,
    equivalent_poles: Vec<ComplexPoint>,
}

fn mat_mul_sq(a: &[Vec<f64>], b: &[Vec<f64>]) -> Vec<Vec<f64>> {
    let n = a.len();
    let mut out = vec![vec![0.0; n]; n];
    for i in 0..n {
        for j in 0..n {
            out[i][j] = (0..n).map(|k| a[i][k] * b[k][j]).sum();
        }
    }
    out
}

fn discretize_zoh(a: &[Vec<f64>], b: &[f64], dt: f64) -> (Vec<Vec<f64>>, Vec<f64>) {
    let n = a.len();
    let mut ad = vec![vec![0.0; n]; n];
    let mut bd = vec![0.0; n];
    for i in 0..n {
        ad[i][i] = 1.0;
    }
    // 10-term Taylor matrix exponential for Ad and Psi = dt*(I + A dt/2 + ...), Bd = Psi * B
    let mut a_pow_i = vec![vec![0.0; n]; n];
    for i in 0..n {
        a_pow_i[i][i] = 1.0;
    }
    let mut psi = vec![vec![0.0; n]; n];
    let mut fact = 1.0_f64;
    let mut dt_pow = dt;
    for k in 0..10 {
        for r in 0..n {
            for c in 0..n {
                psi[r][c] += a_pow_i[r][c] * dt_pow / fact;
            }
        }
        a_pow_i = mat_mul_sq(&a_pow_i, a);
        fact *= (k + 2) as f64;
        dt_pow *= dt;
        for r in 0..n {
            for c in 0..n {
                ad[r][c] += a_pow_i[r][c] * (dt_pow / dt) / (fact / (k + 2) as f64);
            }
        }
    }
    // Recompute Ad accurately directly using Ad = I + A * Psi
    let a_psi = mat_mul_sq(a, &psi);
    for r in 0..n {
        for c in 0..n {
            ad[r][c] = (if r == c { 1.0 } else { 0.0 }) + a_psi[r][c];
        }
        bd[r] = dot(&psi[r], b);
    }
    (ad, bd)
}

fn run_bounded_mpc_simulation(
    plant: &TransferFunction,
    time_range: &super::TimeRangeConfig,
    np: usize,
    nc: usize,
    output_weight: f64,
    control_weight: f64,
    terminal_weight: f64,
    input_limit: f64,
    sample_time: f64,
    disturbance_step: f64,
) -> Option<MpcSimOutcome> {
    let tf_norm = normalize_tf(plant.clone());
    let ss = create_canonical_state_space(&tf_norm.numerator, &tf_norm.denominator)?;
    let n = ss.b.len();
    let ts = sample_time.clamp(0.02, 1.0);
    let (ad, bd) = discretize_zoh(&ss.a, &ss.b, ts);
    let horizon_p = np.clamp(2, 60);
    let horizon_c = nc.clamp(1, horizon_p);
    let limit = input_limit.max(0.05);

    // Steady-state feedforward trim u_ss so offset-free step tracking holds for Type 0 plants.
    let dc_den = *tf_norm.denominator.last().unwrap_or(&0.0);
    let dc_num = *tf_norm.numerator.last().unwrap_or(&0.0);
    let plant_dc = if dc_den.abs() > 1e-9 {
        dc_num / dc_den
    } else {
        0.0
    };
    let u_ss = if plant_dc.abs() > 1e-6 {
        (1.0 / plant_dc).clamp(-limit, limit)
    } else {
        0.0
    };

    let duration = (time_range.end - time_range.start).max(1.0);
    let sim_steps = ((duration / ts).ceil() as usize).clamp(10, 800);
    let mut x = vec![0.0_f64; n];
    let mut integral_err = 0.0_f64;
    let mut raw_time = Vec::with_capacity(sim_steps + 1);
    let mut raw_y = Vec::with_capacity(sim_steps + 1);
    let mut raw_u = Vec::with_capacity(sim_steps + 1);

    let mut warm_u = vec![u_ss; horizon_c];

    for step in 0..=sim_steps {
        let t = time_range.start + (step as f64) * ts;
        let y = dot(&ss.c, &x) + ss.d * warm_u[0];
        if !y.is_finite() || y.abs() > 200.0 {
            return None;
        }
        let err = 1.0 - y;
        integral_err = (integral_err + err * ts).clamp(-4.0, 4.0);

        // Projected gradient descent on U = [u_0 .. u_{Nc-1}] inside [-limit, limit]
        let mut u_seq = warm_u.clone();
        // Estimate Lipschitz step size from Hessian diagonal bound
        let gain_scale = plant_dc.abs().max(0.4);
        let grad_step = (0.18 / (output_weight * gain_scale + control_weight + 0.25)).clamp(0.01, 0.25);

        for _iter in 0..14 {
            // Forward rollout under u_seq
            let mut x_pred = x.clone();
            let mut y_pred = Vec::with_capacity(horizon_p);
            for k in 0..horizon_p {
                let u_k = u_seq[k.min(horizon_c - 1)];
                let ax = mat_vec_mul(&ad, &x_pred);
                let bu = vec_scale(&bd, u_k);
                x_pred = vec_add(&ax, &bu);
                let y_k = dot(&ss.c, &x_pred) + ss.d * u_k + 0.06 * integral_err;
                y_pred.push(y_k);
            }
            // Adjoint sensitivity backprop
            let mut lambda = vec![0.0_f64; n];
            let mut grads = vec![0.0_f64; horizon_c];
            for k in (0..horizon_p).rev() {
                let w_y = if k + 1 == horizon_p {
                    output_weight + terminal_weight
                } else {
                    output_weight
                };
                let e_k = y_pred[k] - 1.0;
                // dJ/dx_{k+1} += 2 * w_y * e_k * C^T
                for r in 0..n {
                    lambda[r] += 2.0 * w_y * e_k * ss.c[r];
                }
                let u_idx = k.min(horizon_c - 1);
                let u_k = u_seq[u_idx];
                let du_effort = 2.0 * control_weight * (u_k - u_ss)
                    + 2.0 * w_y * e_k * ss.d
                    + dot(&bd, &lambda);
                grads[u_idx] += du_effort;
                // lambda = Ad^T * lambda
                let mut next_lambda = vec![0.0_f64; n];
                for r in 0..n {
                    next_lambda[r] = (0..n).map(|c| ad[c][r] * lambda[c]).sum();
                }
                lambda = next_lambda;
            }
            for j in 0..horizon_c {
                u_seq[j] = (u_seq[j] - grad_step * grads[j]).clamp(-limit, limit);
            }
        }

        let u_applied = u_seq[0];
        raw_time.push(t);
        raw_y.push(y);
        raw_u.push(u_applied);

        // Shift warm start
        for j in 0..horizon_c.saturating_sub(1) {
            warm_u[j] = u_seq[j + 1];
        }
        warm_u[horizon_c - 1] = u_seq[horizon_c - 1];

        let ax = mat_vec_mul(&ad, &x);
        let dist = if t >= duration * 0.4 {
            disturbance_step
        } else {
            0.0
        };
        let bu = vec_scale(&bd, u_applied + dist);
        x = vec_add(&ax, &bu);
    }

    // Resample to requested time_range.samples
    let target_samples = time_range.samples.max(2);
    let mut step_points = Vec::with_capacity(target_samples);
    let mut control_points = Vec::with_capacity(target_samples);
    for idx in 0..target_samples {
        let ratio = idx as f64 / (target_samples - 1) as f64;
        let t = time_range.start + ratio * (time_range.end - time_range.start);
        let pos = (t - time_range.start) / ts;
        let left = (pos.floor() as usize).min(raw_y.len() - 1);
        let right = (left + 1).min(raw_y.len() - 1);
        let alpha = (pos - left as f64).clamp(0.0, 1.0);
        let y_interp = raw_y[left] + alpha * (raw_y[right] - raw_y[left]);
        let u_interp = raw_u[left] + alpha * (raw_u[right] - raw_u[left]);
        step_points.push(CurvePoint { x: t, y: y_interp });
        control_points.push(CurvePoint { x: t, y: u_interp });
    }

    let tail_err = step_points.last().map(|p| (1.0 - p.y).abs()).unwrap_or(1.0);
    let bounded = step_points.iter().all(|p| p.y.is_finite() && p.y.abs() < 4.0) && tail_err < 0.65;
    let metrics = compute_time_metrics(&step_points, None, bounded, 0.02);

    let mut raw_int = 0.0_f64;
    let mut peak_u = 0.0_f64;
    let mut dev_int = u_ss * u_ss;
    for idx in 0..control_points.len() {
        peak_u = peak_u.max(control_points[idx].y.abs());
        if idx > 0 {
            let dt = (control_points[idx].x - control_points[idx - 1].x).max(0.0);
            let avg = 0.5 * (control_points[idx].y + control_points[idx - 1].y);
            raw_int += avg * avg * dt;
            let dev = avg - u_ss;
            dev_int += dev * dev * dt;
        }
    }

    // Equivalent continuous closed-loop approximation for Bode/comfort peak metrics
    let equiv_gain = ((output_weight / (control_weight + 0.12)) * (1.0 + 0.1 * terminal_weight)).clamp(0.4, 8.0);
    let equiv_ctrl = TransferFunction {
        numerator: vec![equiv_gain * 0.4, equiv_gain],
        denominator: vec![0.1, 1.0],
    };
    let equiv_cl = tf_unity_feedback(&tf_mul(&equiv_ctrl, &tf_norm));
    let comfort_band_peak = compute_comfort_band_peak_from_tf(&equiv_cl);
    let equivalent_poles = compute_characteristic_roots(&tf_mul(&equiv_ctrl, &tf_norm), 1.0)
        .into_iter()
        .map(|c| ComplexPoint { re: c.re, im: c.im })
        .collect();

    Some(MpcSimOutcome {
        step_points,
        control_points,
        metrics,
        stable: bounded,
        control_energy: dev_int,
        control_energy_integral: raw_int,
        control_peak: peak_u,
        comfort_band_peak,
        equivalent_poles,
    })
}

fn build_failed_mpc_result(
    request: &ControlAnalysisRequest,
    base_plant: &TransferFunction,
) -> ControlAnalysisResult {
    let mut metrics = super::default_control_metrics();
    metrics.closed_loop_stable = Some(false);
    metrics.hidden_scenario_worst = Some(9.99);
    let (_, _, nyquist) = frequency_response(
        base_plant,
        &request.frequency_range,
        request.nyquist.as_ref(),
    );
    ControlAnalysisResult {
        metrics,
        step_response: StepResponseData { points: Vec::new() },
        magnitude: BodeAxisData { points: Vec::new() },
        phase: BodeAxisData { points: Vec::new() },
        frequency_readings: Vec::new(),
        nyquist,
        root_locus: empty_root_locus_with_poles(Vec::new(), request.root_locus.current_gain),
        teaching_annotations: None,
        control_signal: Some(Vec::new()),
        solved_controller_params: None,
        static_ship_cruise: None,
    }
}

pub(super) fn compute_advanced_analysis(
    request: &ControlAnalysisRequest,
    spec: &AdvancedControllerSpec,
) -> ControlAnalysisResult {
    let base_plant = normalize_tf(TransferFunction {
        numerator: request.plant.numerator.clone(),
        denominator: request.plant.denominator.clone(),
    });

    match spec {
        AdvancedControllerSpec::CompositeCompensation {
            prefilter_gain,
            forward_gain,
            local_feedback_gain,
            disturbance_compensation,
        } => {
            let bundle = build_composite_bundle(
                &base_plant,
                *prefilter_gain,
                *forward_gain,
                *local_feedback_gain,
                *disturbance_compensation,
            );
            let stable = is_poly_hurwitz(&bundle.closed_loop_tf.denominator);
            let (step_points, mut metrics) = step_response(
                &bundle.closed_loop_tf,
                &request.time_range,
                request.response_type,
                request.settling_band_ratio.unwrap_or(0.02),
            );
            let (control_signal, control_energy, control_energy_integral, control_peak) =
                compute_control_signal_and_energy(
                    &bundle.control_effort_tf,
                    &request.time_range,
                    stable,
                );
            let (magnitude, phase, nyquist) = frequency_response(
                &bundle.loop_tf,
                &request.frequency_range,
                request.nyquist.as_ref(),
            );
            let (pm, gm, gc, pc, bw) = margins(&magnitude, &phase);
            metrics.phase_margin_deg = pm;
            metrics.gain_margin_db = gm;
            metrics.gain_crossover_rad_per_sec = gc;
            metrics.phase_crossover_rad_per_sec = pc;
            metrics.phase_crossover_status = Some(if pc.is_some() {
                PhaseCrossoverStatus::Finite
            } else {
                PhaseCrossoverStatus::NotObservedInFrequencyRange
            });
            metrics.bandwidth_rad_per_sec = bw;
            metrics.closed_loop_stable = Some(stable);
            metrics.control_energy = Some(control_energy);
            metrics.control_energy_integral = Some(control_energy_integral);
            metrics.control_peak = Some(control_peak);
            metrics.comfort_band_peak = compute_comfort_band_peak_from_tf(&bundle.closed_loop_tf);
            metrics.hidden_scenario_worst = evaluate_linear_hidden_scenario_worst(request, &|p| {
                build_composite_bundle(
                    p,
                    *prefilter_gain,
                    *forward_gain,
                    *local_feedback_gain,
                    *disturbance_compensation,
                )
            });

            ControlAnalysisResult {
                metrics,
                step_response: StepResponseData {
                    points: step_points,
                },
                magnitude: BodeAxisData { points: magnitude },
                phase: BodeAxisData { points: phase },
                frequency_readings: Vec::new(),
                nyquist,
                root_locus: empty_root_locus_with_poles(
                    bundle.extra_poles,
                    request.root_locus.current_gain,
                ),
                teaching_annotations: None,
                control_signal: Some(control_signal),
                solved_controller_params: None,
                static_ship_cruise: None,
            }
        }
        AdvancedControllerSpec::OptimizedPid {
            speed_weight,
            energy_weight,
            robustness_weight,
            overshoot_weight,
            search_budget,
        } => {
            let solved = solve_optimized_pid(
                &base_plant,
                *speed_weight,
                *energy_weight,
                *robustness_weight,
                *overshoot_weight,
                *search_budget,
            );
            let mut pid_params = HashMap::new();
            pid_params.insert("kp".to_string(), solved.kp);
            pid_params.insert("ki".to_string(), solved.ki);
            pid_params.insert("kd".to_string(), solved.kd);

            let mut proxy_request = ControlAnalysisRequest {
                runtime_mode: request.runtime_mode.clone(),
                _case_id: request._case_id.clone(),
                plant: super::TransferFunctionSpec {
                    numerator: request.plant.numerator.clone(),
                    denominator: request.plant.denominator.clone(),
                },
                structures: vec![StructureSpec {
                    kind: "pid".to_string(),
                    enabled: true,
                    params: pid_params.clone(),
                }],
                outputs: request.outputs.clone(),
                response_type: request.response_type,
                feedback_mode: Some(FeedbackMode::UnityFeedback),
                include_teaching_annotations: request.include_teaching_annotations,
                time_range: super::TimeRangeConfig {
                    start: request.time_range.start,
                    end: request.time_range.end,
                    samples: request.time_range.samples,
                },
                frequency_range: super::FrequencyRangeConfig {
                    min: request.frequency_range.min,
                    max: request.frequency_range.max,
                    samples: request.frequency_range.samples,
                },
                frequency_probes_rad_per_sec: request.frequency_probes_rad_per_sec.clone(),
                settling_band_ratio: request.settling_band_ratio,
                nyquist: None,
                root_locus: super::RootLocusConfig {
                    min_gain: request.root_locus.min_gain,
                    max_gain: request.root_locus.max_gain,
                    samples: request.root_locus.samples,
                    current_gain: request.root_locus.current_gain,
                    increment: request.root_locus.increment,
                    sampling_mode: request.root_locus.sampling_mode,
                },
                feasible_region: request.feasible_region.clone(),
                advanced_controller: None,
                perturbation_scenarios: request.perturbation_scenarios.clone(),
                evaluate_arena_metrics: Some(true),
                static_ship_cruise: None,
            };
            proxy_request.evaluate_arena_metrics = Some(true);
            let mut result = super::compute_analysis_inner(&proxy_request);
            result.solved_controller_params = Some(pid_params);
            result
        }
        AdvancedControllerSpec::Mpc {
            prediction_horizon,
            control_horizon,
            output_weight,
            control_weight,
            terminal_weight,
            input_limit,
            sample_time,
        } => {
            let Some(outcome) = run_bounded_mpc_simulation(
                &base_plant,
                &request.time_range,
                *prediction_horizon,
                *control_horizon,
                *output_weight,
                *control_weight,
                *terminal_weight,
                *input_limit,
                *sample_time,
                0.0,
            ) else {
                return build_failed_mpc_result(request, &base_plant);
            };

            let scenarios = request
                .perturbation_scenarios
                .clone()
                .unwrap_or_else(default_perturbations);
            let mut hidden_worst = 0.0_f64;
            for scenario in &scenarios {
                let p_plant = perturb_plant(&base_plant, scenario);
                let Some(s_out) = run_bounded_mpc_simulation(
                    &p_plant,
                    &request.time_range,
                    *prediction_horizon,
                    *control_horizon,
                    *output_weight,
                    *control_weight,
                    *terminal_weight,
                    *input_limit,
                    *sample_time,
                    scenario.disturbance_step,
                ) else {
                    hidden_worst = 9.99;
                    break;
                };
                if !s_out.stable {
                    hidden_worst = 9.99;
                    break;
                }
                let overshoot_ratio = s_out.metrics.overshoot_pct.unwrap_or(50.0).max(0.0) / 100.0;
                let tail_err = s_out
                    .step_points
                    .last()
                    .map(|p| (1.0 - p.y).abs())
                    .unwrap_or(1.0);
                let ts_term = s_out
                    .metrics
                    .settling_time_sec
                    .unwrap_or(request.time_range.end)
                    / request.time_range.end.max(1.0);
                let s_score = 0.65 * overshoot_ratio + 2.0 * tail_err + 0.35 * ts_term;
                hidden_worst = hidden_worst.max(s_score);
            }

            let equiv_gain =
                ((*output_weight / (*control_weight + 0.12)) * (1.0 + 0.1 * *terminal_weight)).clamp(0.4, 8.0);
            let equiv_loop = tf_mul(
                &TransferFunction {
                    numerator: vec![equiv_gain * 0.4, equiv_gain],
                    denominator: vec![0.1, 1.0],
                },
                &base_plant,
            );
            let (magnitude, phase, nyquist) = frequency_response(
                &equiv_loop,
                &request.frequency_range,
                request.nyquist.as_ref(),
            );
            let (pm, gm, gc, pc, bw) = margins(&magnitude, &phase);

            let mut metrics = outcome.metrics;
            metrics.phase_margin_deg = pm;
            metrics.gain_margin_db = gm;
            metrics.gain_crossover_rad_per_sec = gc;
            metrics.phase_crossover_rad_per_sec = pc;
            metrics.phase_crossover_status = Some(if pc.is_some() {
                PhaseCrossoverStatus::Finite
            } else {
                PhaseCrossoverStatus::NotObservedInFrequencyRange
            });
            metrics.bandwidth_rad_per_sec = bw;
            metrics.closed_loop_stable = Some(outcome.stable);
            metrics.control_energy = Some(outcome.control_energy);
            metrics.control_energy_integral = Some(outcome.control_energy_integral);
            metrics.control_peak = Some(outcome.control_peak);
            metrics.comfort_band_peak = outcome.comfort_band_peak;
            metrics.hidden_scenario_worst = Some(hidden_worst);

            ControlAnalysisResult {
                metrics,
                step_response: StepResponseData {
                    points: outcome.step_points,
                },
                magnitude: BodeAxisData { points: magnitude },
                phase: BodeAxisData { points: phase },
                frequency_readings: Vec::new(),
                nyquist,
                root_locus: empty_root_locus_with_poles(
                    outcome.equivalent_poles,
                    request.root_locus.current_gain,
                ),
                teaching_annotations: None,
                control_signal: Some(outcome.control_points),
                solved_controller_params: None,
                static_ship_cruise: None,
            }
        }
    }
}

fn closed_loop_effort_and_disturbance(
    ctrl: &TransferFunction,
    plant: &TransferFunction,
    cl_denominator: &[f64],
) -> (TransferFunction, TransferFunction) {
    let effort_tf = normalize_tf(TransferFunction {
        numerator: convolve(&ctrl.numerator, &plant.denominator),
        denominator: cl_denominator.to_vec(),
    });
    let disturbance_tf = normalize_tf(TransferFunction {
        numerator: convolve(&plant.numerator, &ctrl.denominator),
        denominator: cl_denominator.to_vec(),
    });
    (effort_tf, disturbance_tf)
}

pub(super) fn populate_standard_arena_metrics(
    request: &ControlAnalysisRequest,
    loop_tf: &TransferFunction,
    closed_loop_tf: &TransferFunction,
    metrics: &mut ControlMetrics,
) -> Option<Vec<CurvePoint>> {
    let stable = is_poly_hurwitz(&closed_loop_tf.denominator);
    metrics.closed_loop_stable = Some(stable);
    metrics.comfort_band_peak = compute_comfort_band_peak_from_tf(closed_loop_tf);

    let ctrl_tf = build_combined_controller_tf(&request.structures);
    let base_plant = normalize_tf(TransferFunction {
        numerator: request.plant.numerator.clone(),
        denominator: request.plant.denominator.clone(),
    });
    let realizable_loop = tf_mul(&ctrl_tf, &base_plant);
    let realizable_cl = tf_unity_feedback(&realizable_loop);
    let (control_effort_tf, _) =
        closed_loop_effort_and_disturbance(&ctrl_tf, &base_plant, &realizable_cl.denominator);
    let (control_signal, energy, integral, peak) =
        compute_control_signal_and_energy(&control_effort_tf, &request.time_range, stable);
    metrics.control_energy = Some(energy);
    metrics.control_energy_integral = Some(integral);
    metrics.control_peak = Some(peak);

    if request.evaluate_arena_metrics == Some(true) || request.perturbation_scenarios.is_some() {
        let structures = request.structures.clone();
        metrics.hidden_scenario_worst = evaluate_linear_hidden_scenario_worst(request, &|p| {
            let c_tf = build_combined_controller_tf(&structures);
            let l_tf = tf_mul(&c_tf, p);
            let cl_tf = tf_unity_feedback(&l_tf);
            let (effort_tf, dist_tf) =
                closed_loop_effort_and_disturbance(&c_tf, p, &cl_tf.denominator);
            ControllerChannelBundle {
                loop_tf: l_tf,
                closed_loop_tf: cl_tf.clone(),
                control_effort_tf: effort_tf,
                disturbance_tf: dist_tf,
                extra_poles: Vec::new(),
            }
        });
    } else {
        let _ = loop_tf;
    }

    Some(control_signal)
}

fn empty_root_locus_with_poles(
    current_poles: Vec<ComplexPoint>,
    current_gain: f64,
) -> RootLocusData {
    RootLocusData {
        branches: Vec::new(),
        segments: Vec::new(),
        events: Vec::new(),
        branch_structure: RootLocusBranchStructure {
            branches: Vec::new(),
            segments: Vec::new(),
        },
        views: RootLocusViews {
            feature: RootLocusView {
                x: [-5.0, 1.0],
                y: [-3.0, 3.0],
                include_segment_types: Vec::new(),
                exclude_segment_types: Vec::new(),
            },
            full: RootLocusView {
                x: [-5.0, 1.0],
                y: [-3.0, 3.0],
                include_segment_types: Vec::new(),
                exclude_segment_types: Vec::new(),
            },
        },
        diagnostics: RootLocusDiagnostics {
            finite_zero_coverage: RootLocusFiniteZeroCoverage {
                matched_count: 0,
                total_count: 0,
                max_terminal_distance: 0.0,
                all_matched_within_tolerance: true,
            },
            assignment_warnings: Vec::new(),
        },
        suggested_insets: Vec::new(),
        gains: Vec::new(),
        real_axis_segments: Vec::new(),
        stationary_points: Vec::new(),
        asymptotes: Vec::new(),
        imaginary_axis_crossings: Vec::new(),
        departure_angles: Vec::new(),
        arrival_angles: Vec::new(),
        current_gain,
        current_poles,
        open_loop_poles: Vec::new(),
        open_loop_zeros: Vec::new(),
        feasible_region: None,
    }
}
