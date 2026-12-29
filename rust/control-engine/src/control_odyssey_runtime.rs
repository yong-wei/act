use serde::{Deserialize, Serialize};
use std::cell::RefCell;
use std::collections::{HashMap, VecDeque};

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SimulationStepRequest {
    model: SimulationModel,
    controller: SimulationController,
    state: SimulationState,
    input: SimulationInput,
}

#[derive(Debug, Deserialize, Clone)]
#[serde(rename_all = "camelCase")]
struct SimulationModel {
    #[serde(rename = "type")]
    model_type: String,
    numerator: Vec<f64>,
    denominator: Vec<f64>,
    #[serde(default = "default_coefficient_order")]
    coefficient_order: String,
    #[serde(default)]
    delay: f64,
}

#[derive(Debug, Deserialize, Clone)]
#[serde(rename_all = "camelCase")]
struct SimulationController {
    mode: String,
    pid: PidConfig,
    speed_feedback: Option<SpeedFeedbackConfig>,
    feedforward: Option<FeedforwardConfig>,
    smith_predictor: Option<SmithPredictorConfig>,
    compensator: Option<CompensatorConfig>,
    two_dof: Option<TwoDofConfig>,
    actuator: Option<ActuatorConfig>,
    sensor: Option<SensorConfig>,
    limits: Option<ControllerLimits>,
    control_rate: Option<f64>,
    setpoint_rate: Option<f64>,
}

#[derive(Debug, Deserialize, Clone)]
#[serde(rename_all = "camelCase")]
struct PidConfig {
    kp: f64,
    ki: f64,
    kd: f64,
    derivative_tau: Option<f64>,
    anti_windup: Option<bool>,
}

#[derive(Debug, Deserialize, Clone)]
#[serde(rename_all = "camelCase")]
struct SpeedFeedbackConfig {
    enabled: bool,
    tau: f64,
    gain: Option<f64>,
}

#[derive(Debug, Deserialize, Clone)]
#[serde(rename_all = "camelCase")]
struct FeedforwardConfig {
    enabled: bool,
    gain: f64,
    base: Option<f64>,
}

#[derive(Debug, Deserialize, Clone)]
#[serde(rename_all = "camelCase")]
struct SmithPredictorConfig {
    enabled: bool,
    delay: f64,
}

#[derive(Debug, Deserialize, Clone)]
#[serde(rename_all = "camelCase")]
struct CompensatorConfig {
    kind: String,
    gain: f64,
    zero_freq: f64,
    pole_freq: f64,
    zero_freq2: Option<f64>,
    pole_freq2: Option<f64>,
}

#[derive(Debug, Deserialize, Clone)]
#[serde(rename_all = "camelCase")]
struct TwoDofConfig {
    enabled: bool,
    tau_r: f64,
}

#[derive(Debug, Deserialize, Clone)]
#[serde(rename_all = "camelCase")]
struct ActuatorConfig {
    max_output: f64,
    max_rate: f64,
}

#[derive(Debug, Deserialize, Clone)]
#[serde(rename_all = "camelCase")]
struct SensorConfig {
    noise_sigma: f64,
    quantization_step: f64,
    seed: u64,
}

#[derive(Debug, Deserialize, Serialize, Clone, Default)]
#[serde(rename_all = "camelCase")]
pub struct ControllerLimits {
    manual: Option<f64>,
    p: Option<f64>,
    i: Option<f64>,
    d: Option<f64>,
    vfb: Option<f64>,
    ff: Option<f64>,
}

#[derive(Debug, Deserialize, Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct SimulationState {
    time: f64,
    base_offset: f64,
    base_y: f64,
    last_base_y: f64,
    plant_state: Vec<f64>,
    delay_buffer: Vec<f64>,
    integral: f64,
    prev_error: f64,
    speed_feedback_state: f64,
    predictor_no_delay_state: Vec<f64>,
    predictor_delay_state: Vec<f64>,
    predictor_delay_buffer: Vec<f64>,
    predictor_no_delay_y: f64,
    predictor_delay_y: f64,
    #[serde(default)]
    prev_feedback_y: Option<f64>,
    #[serde(default)]
    derivative_state: f64,
    last_mode: Option<String>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    compensator_state: Vec<f64>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    last_compensator_kind: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    setpoint_filter_state: Option<f64>,
    #[serde(default)]
    step_index: u64,
    #[serde(default)]
    saturated: bool,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    last_applied_u: Option<f64>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    measured_y: Option<f64>,
    y: f64,
    v: f64,
    u: f64,
    r: f64,
}

impl SimulationState {
    fn initial(initial_y: f64) -> Self {
        Self {
            time: 0.0,
            base_offset: initial_y,
            base_y: initial_y,
            last_base_y: initial_y,
            plant_state: Vec::new(),
            delay_buffer: Vec::new(),
            integral: 0.0,
            prev_error: 0.0,
            speed_feedback_state: 0.0,
            predictor_no_delay_state: Vec::new(),
            predictor_delay_state: Vec::new(),
            predictor_delay_buffer: Vec::new(),
            predictor_no_delay_y: initial_y,
            predictor_delay_y: initial_y,
            prev_feedback_y: Some(initial_y),
            derivative_state: 0.0,
            last_mode: Some("manual".to_string()),
            compensator_state: Vec::new(),
            last_compensator_kind: None,
            setpoint_filter_state: None,
            step_index: 0,
            saturated: false,
            last_applied_u: None,
            measured_y: None,
            y: initial_y,
            v: 0.0,
            u: 0.0,
            r: initial_y,
        }
    }
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct SimulationInput {
    dt: f64,
    input_command: f64,
    #[serde(default)]
    disturbance: f64,
    #[serde(default)]
    step_index: Option<u64>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct SimulationStepResult {
    state: SimulationState,
    sample: SimulationSample,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct SimulationSample {
    time: f64,
    reference: f64,
    output: f64,
    plant_output: f64,
    control: f64,
    error: f64,
    controller_terms: ControllerTerms,
    smith: SmithSample,
    actuator_saturated: bool,
    raw_output: f64,
    filtered_reference: f64,
}

#[derive(Debug, Serialize, Default)]
#[serde(rename_all = "camelCase")]
struct ControllerTerms {
    p: f64,
    i: f64,
    d: f64,
    vfb: f64,
    ff: f64,
    compensator: f64,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct SmithSample {
    enabled: bool,
    feedback_output: f64,
    no_delay_output: f64,
    delay_output: f64,
}

#[derive(Clone)]
struct DiscretePlant {
    a: Vec<Vec<f64>>,
    b: Vec<f64>,
    c: Vec<f64>,
    d: f64,
}

#[derive(Clone, Copy)]
struct TustinFirstOrder {
    b0: f64,
    b1: f64,
    a1: f64,
}

impl TustinFirstOrder {
    fn try_from_freqs(gain: f64, zero_freq: f64, pole_freq: f64, dt: f64) -> Result<Self, String> {
        if !gain.is_finite() || gain < 0.0 {
            return Err("compensator gain must be finite and non-negative".to_string());
        }
        if !zero_freq.is_finite() || zero_freq < 1e-6 {
            return Err("compensator zeroFreq must be finite and at least 1e-6".to_string());
        }
        if !pole_freq.is_finite() || pole_freq < 1e-6 {
            return Err("compensator poleFreq must be finite and at least 1e-6".to_string());
        }
        let tau_z = 1.0 / zero_freq;
        let tau_p = 1.0 / pole_freq;
        if !tau_z.is_finite() || tau_z <= 0.0 || !tau_p.is_finite() || tau_p <= 0.0 {
            return Err("compensator time constants must be positive and finite".to_string());
        }
        let d0 = 2.0 * tau_p + dt;
        if !d0.is_finite() || d0 <= 0.0 {
            return Err("compensator denominator must be positive and finite".to_string());
        }
        let b0 = gain * (2.0 * tau_z + dt) / d0;
        let b1 = gain * (-2.0 * tau_z + dt) / d0;
        let a1 = (-2.0 * tau_p + dt) / d0;
        if !b0.is_finite() || !b1.is_finite() || !a1.is_finite() {
            return Err("compensator coefficients overflowed to non-finite".to_string());
        }
        Ok(Self { b0, b1, a1 })
    }

    fn eval_only(&self, x: f64, x_prev: f64, y_prev: f64) -> f64 {
        self.b0 * x + self.b1 * x_prev - self.a1 * y_prev
    }
}

enum PreparedCompensator {
    None,
    Single(TustinFirstOrder),
    Double(TustinFirstOrder, TustinFirstOrder),
}

impl PreparedCompensator {
    fn from_config(config: Option<&CompensatorConfig>, dt: f64) -> Result<(Self, &'static str), String> {
        let Some(cfg) = config else {
            return Ok((Self::None, "none"));
        };
        let kind = cfg.kind.as_str();
        match kind {
            "none" => Ok((Self::None, "none")),
            "lead" | "lag" | "lead_lag" => {
                const MAX_FREQ_RATIO: f64 = 10.0 + 1e-9;
                if !cfg.gain.is_finite() || cfg.gain < 0.2 || cfg.gain > 2.5 {
                    return Err("compensator gain must be finite and within [0.2, 2.5]".to_string());
                }
                if !cfg.zero_freq.is_finite()
                    || !cfg.pole_freq.is_finite()
                    || cfg.zero_freq <= 0.0
                    || cfg.pole_freq <= 0.0
                {
                    return Err("compensator frequencies must be positive and finite".to_string());
                }
                if kind == "lead"
                    && (!(cfg.zero_freq < cfg.pole_freq)
                        || cfg.pole_freq / cfg.zero_freq > MAX_FREQ_RATIO)
                {
                    return Err(
                        "lead compensator requires zeroFreq < poleFreq and poleFreq/zeroFreq <= 10"
                            .to_string(),
                    );
                }
                if kind == "lag"
                    && (!(cfg.zero_freq > cfg.pole_freq)
                        || cfg.zero_freq / cfg.pole_freq > MAX_FREQ_RATIO)
                {
                    return Err(
                        "lag compensator requires zeroFreq > poleFreq and zeroFreq/poleFreq <= 10"
                            .to_string(),
                    );
                }
                if kind == "lead_lag" {
                    if !(cfg.zero_freq < cfg.pole_freq)
                        || cfg.pole_freq / cfg.zero_freq > MAX_FREQ_RATIO
                    {
                        return Err(
                            "lead_lag compensator lead stage requires zeroFreq < poleFreq and poleFreq/zeroFreq <= 10"
                                .to_string(),
                        );
                    }
                    let z2 = cfg
                        .zero_freq2
                        .ok_or_else(|| "lead_lag compensator requires zeroFreq2".to_string())?;
                    let p2 = cfg
                        .pole_freq2
                        .ok_or_else(|| "lead_lag compensator requires poleFreq2".to_string())?;
                    if !z2.is_finite() || !p2.is_finite() || z2 <= 0.0 || p2 <= 0.0 {
                        return Err(
                            "lead_lag compensator stage 2 frequencies must be positive and finite"
                                .to_string(),
                        );
                    }
                    if !(z2 > p2) || z2 / p2 > MAX_FREQ_RATIO {
                        return Err(
                            "lead_lag compensator lag stage requires zeroFreq2 > poleFreq2 and zeroFreq2/poleFreq2 <= 10"
                                .to_string(),
                        );
                    }
                    let stage1 =
                        TustinFirstOrder::try_from_freqs(cfg.gain, cfg.zero_freq, cfg.pole_freq, dt)?;
                    let stage2 = TustinFirstOrder::try_from_freqs(1.0, z2, p2, dt)?;
                    return Ok((Self::Double(stage1, stage2), "lead_lag"));
                }
                let stage1 =
                    TustinFirstOrder::try_from_freqs(cfg.gain, cfg.zero_freq, cfg.pole_freq, dt)?;
                if kind == "lead" {
                    Ok((Self::Single(stage1), "lead"))
                } else {
                    Ok((Self::Single(stage1), "lag"))
                }
            }
            _ => Err(format!("unsupported compensator kind: {}", cfg.kind)),
        }
    }

    fn preview(&self, state: &[f64], input: f64) -> f64 {
        match self {
            Self::None => input,
            Self::Single(s1) => {
                let x1 = state.first().copied().unwrap_or(0.0);
                let y1 = state.get(1).copied().unwrap_or(0.0);
                s1.eval_only(input, x1, y1)
            }
            Self::Double(s1, s2) => {
                let x1 = state.first().copied().unwrap_or(0.0);
                let y1 = state.get(1).copied().unwrap_or(0.0);
                let mid = s1.eval_only(input, x1, y1);
                let x2 = state.get(2).copied().unwrap_or(0.0);
                let y2 = state.get(3).copied().unwrap_or(0.0);
                s2.eval_only(mid, x2, y2)
            }
        }
    }

    fn apply(&self, state: &mut Vec<f64>, input: f64) -> f64 {
        match self {
            Self::None => {
                state.clear();
                input
            }
            Self::Single(s1) => {
                resize_state(state, 2);
                let y1 = s1.eval_only(input, state[0], state[1]);
                state[0] = input;
                state[1] = y1;
                y1
            }
            Self::Double(s1, s2) => {
                resize_state(state, 4);
                let y1 = s1.eval_only(input, state[0], state[1]);
                state[0] = input;
                state[1] = y1;
                let y2 = s2.eval_only(y1, state[2], state[3]);
                state[2] = y1;
                state[3] = y2;
                y2
            }
        }
    }
}

fn default_coefficient_order() -> String {
    "ascending".to_string()
}

fn splitmix64(mut x: u64) -> u64 {
    x = x.wrapping_add(0x9e37_79b9_7f4a_7c15);
    let mut z = x;
    z = (z ^ (z >> 30)).wrapping_mul(0xbf58_476d_1ce4_e5b9);
    z = (z ^ (z >> 27)).wrapping_mul(0x94d0_49bb_1331_11eb);
    z ^ (z >> 31)
}

fn deterministic_normal_sample(seed: u64, step_index: u64) -> f64 {
    let mut state = seed ^ (step_index.wrapping_add(1).wrapping_mul(0x9e37_79b9_7f4a_7c15));
    let mut sum = 0.0;
    let inv_2p53 = 1.0 / ((1u64 << 53) as f64);
    for _ in 0..6 {
        state = state.wrapping_add(0x9e37_79b9_7f4a_7c15);
        let z = splitmix64(state);
        let u = ((z >> 11) as f64) * inv_2p53;
        sum += u;
    }
    // Irwin-Hall(6): mean = 3.0, variance = 0.5 => std = sqrt(0.5), multiply by sqrt(2) for N(0, 1)
    (sum - 3.0) * std::f64::consts::SQRT_2
}

fn apply_actuator_limits(
    u_pre: f64,
    prev_u: f64,
    actuator: &ActuatorConfig,
    dt: f64,
) -> f64 {
    let max_delta = actuator.max_rate * dt;
    let rate_limited = clamp(u_pre, prev_u - max_delta, prev_u + max_delta);
    clamp(rate_limited, -actuator.max_output, actuator.max_output)
}

pub fn compute_simulation_step_json(request_json: &str) -> Result<String, String> {
    let request: SimulationStepRequest =
        serde_json::from_str(request_json).map_err(|error| error.to_string())?;
    let result = compute_simulation_step_inner(request)?;
    serde_json::to_string(&result).map_err(|error| error.to_string())
}

fn compute_simulation_step_inner(
    request: SimulationStepRequest,
) -> Result<SimulationStepResult, String> {
    if request.model.model_type != "transferFunction" {
        return Err("control odyssey runtime only supports transferFunction models".to_string());
    }
    let dt = request.input.dt;
    if !dt.is_finite() || dt <= 0.0 {
        return Err("dt must be positive and finite".to_string());
    }
    if !request.model.delay.is_finite() || request.model.delay < 0.0 {
        return Err("model delay must be non-negative and finite".to_string());
    }
    if !request.input.input_command.is_finite() || !request.input.disturbance.is_finite() {
        return Err("input command and disturbance must be finite".to_string());
    }

    if let Some(act) = request.controller.actuator.as_ref() {
        if !act.max_output.is_finite() || act.max_output <= 0.0 {
            return Err("actuator maxOutput must be positive and finite".to_string());
        }
        if !act.max_rate.is_finite() || act.max_rate <= 0.0 {
            return Err("actuator maxRate must be positive and finite".to_string());
        }
    }
    if let Some(sens) = request.controller.sensor.as_ref() {
        if !sens.noise_sigma.is_finite() || sens.noise_sigma < 0.0 {
            return Err("sensor noiseSigma must be non-negative and finite".to_string());
        }
        if !sens.quantization_step.is_finite() || sens.quantization_step < 0.0 {
            return Err("sensor quantizationStep must be non-negative and finite".to_string());
        }
    }
    if let Some(vfb) = request.controller.speed_feedback.as_ref() {
        if !vfb.tau.is_finite() || vfb.tau < 0.0 {
            return Err("speedFeedback tau must be non-negative and finite".to_string());
        }
        if let Some(gain) = vfb.gain {
            if !gain.is_finite() || gain < 0.0 {
                return Err("speedFeedback gain must be non-negative and finite".to_string());
            }
        }
    }
    if let Some(two_dof) = request.controller.two_dof.as_ref() {
        if two_dof.enabled && (!two_dof.tau_r.is_finite() || two_dof.tau_r <= 0.0) {
            return Err("twoDof tauR must be positive and finite".to_string());
        }
    }
    let derivative_tau = match request.controller.pid.derivative_tau {
        Some(tau) => {
            if !tau.is_finite() || tau <= 0.0 {
                return Err("pid derivativeTau must be positive and finite".to_string());
            }
            tau.clamp(0.001, 5.0)
        }
        None => 0.05_f64,
    };
    let anti_windup = request.controller.pid.anti_windup.unwrap_or(true);
    let (compensator, comp_kind) =
        PreparedCompensator::from_config(request.controller.compensator.as_ref(), dt)?;

    let plant = discretize_transfer_function(&request.model, dt)?;
    let mut state = request.state;
    resize_state(&mut state.plant_state, plant.a.len());

    let mode = request.controller.mode.to_ascii_lowercase();
    let mode_changed = state.last_mode.as_deref() != Some(mode.as_str());
    if mode_changed {
        state.integral = 0.0;
        state.prev_error = 0.0;
        state.prev_feedback_y = None;
        state.derivative_state = 0.0;
        state.compensator_state.clear();
        state.setpoint_filter_state = None;
        if mode == "auto" {
            state.r = state.y;
        }
        state.last_mode = Some(mode.clone());
    }
    if state.last_compensator_kind.as_deref() != Some(comp_kind) {
        state.compensator_state.clear();
        state.last_compensator_kind = Some(comp_kind.to_string());
    }

    let limits = request.controller.limits.unwrap_or_default();
    let mut terms = ControllerTerms::default();
    let smith_enabled = mode == "auto"
        && request
            .controller
            .smith_predictor
            .as_ref()
            .map(|config| config.enabled)
            .unwrap_or(false);

    if request.controller.actuator.is_some() {
        if let Some(vfb) = request.controller.speed_feedback.as_ref().filter(|cfg| cfg.enabled) {
            if !vfb.tau.is_finite() || vfb.tau < 0.02 || vfb.tau > 1.5 {
                return Err("v2 speed feedback tau must be within [0.02, 1.5]".to_string());
            }
        }
    }

    let feedback_tau = request
        .controller
        .speed_feedback
        .as_ref()
        .map(|config| config.tau)
        .unwrap_or(0.6);
    let feedback_alpha = if feedback_tau > 0.0 {
        (dt / (feedback_tau + dt)).min(1.0)
    } else {
        1.0
    };
    state.speed_feedback_state += (state.v - state.speed_feedback_state) * feedback_alpha;

    let observed_y = state.measured_y.unwrap_or(state.y);
    let feedback_y = if smith_enabled {
        state.predictor_no_delay_y + (observed_y - state.predictor_delay_y)
    } else {
        observed_y
    };
    let mut smith = SmithSample {
        enabled: smith_enabled,
        feedback_output: feedback_y,
        no_delay_output: state.predictor_no_delay_y,
        delay_output: state.predictor_delay_y,
    };

    let mut actuator_saturated = false;
    let filtered_reference;

    if mode == "manual" {
        state.setpoint_filter_state = None;
        state.compensator_state.clear();
        let rate = request.controller.control_rate.unwrap_or(1.5);
        if let Some(act) = request.controller.actuator.as_ref() {
            let prev_u = state.last_applied_u.unwrap_or(state.u);
            let target_u = state.u + request.input.input_command * rate * dt;
            let u_sat = apply_actuator_limits(target_u, prev_u, act, dt);
            actuator_saturated = (u_sat - target_u).abs() > 1e-9;
            state.u = u_sat;
            state.last_applied_u = Some(u_sat);
            state.saturated = actuator_saturated;
        } else {
            let manual_limit = limits.manual.unwrap_or(1.0);
            state.u = clamp(
                state.u + request.input.input_command * rate * dt,
                -manual_limit,
                manual_limit,
            );
            state.saturated = false;
        }
        filtered_reference = state.r;
    } else {
        let setpoint_rate = request.controller.setpoint_rate.unwrap_or(120.0);
        state.r = clamp(
            state.r + request.input.input_command * setpoint_rate * dt,
            0.0,
            400.0,
        );
        if let Some(two_dof) = request.controller.two_dof.as_ref().filter(|cfg| cfg.enabled) {
            let tau_r = two_dof.tau_r.clamp(0.01, 5.0);
            let alpha_r = (dt / (tau_r + dt)).min(1.0);
            let prev_r_filt = state.setpoint_filter_state.unwrap_or(state.r);
            let r_filt = prev_r_filt + (state.r - prev_r_filt) * alpha_r;
            state.setpoint_filter_state = Some(r_filt);
            filtered_reference = r_filt;
        } else {
            state.setpoint_filter_state = None;
            filtered_reference = state.r;
        }

        let error = (filtered_reference - feedback_y) / 200.0;
        let previous_feedback_y = state.prev_feedback_y.unwrap_or(feedback_y);
        let raw_derivative = -((feedback_y - previous_feedback_y) / 200.0) / dt;
        let derivative_alpha = (dt / (derivative_tau + dt)).min(1.0);
        state.derivative_state += (raw_derivative - state.derivative_state) * derivative_alpha;
        state.prev_feedback_y = Some(feedback_y);
        state.prev_error = error;

        let speed_feedback = request
            .controller
            .speed_feedback
            .as_ref()
            .filter(|config| config.enabled)
            .map(|config| {
                let kvfb = config.gain.unwrap_or(1.0);
                -kvfb * state.speed_feedback_state / 200.0
            })
            .unwrap_or(0.0);
        let feedforward = request
            .controller
            .feedforward
            .as_ref()
            .filter(|config| config.enabled)
            .map(|config| {
                let base = config.base.unwrap_or(200.0);
                (config.gain * (state.r - base)) / 200.0
            })
            .unwrap_or(0.0);

        if let Some(act) = request.controller.actuator.as_ref() {
            terms.p = request.controller.pid.kp * error;
            terms.d = request.controller.pid.kd * state.derivative_state;
            terms.vfb = speed_feedback;
            terms.ff = feedforward;

            let prev_u = state.last_applied_u.unwrap_or(state.u);
            let tentative_integral = state.integral + error * dt;
            let tentative_i_term = request.controller.pid.ki * tentative_integral;
            let tentative_pid_out = terms.p + tentative_i_term + terms.d;
            let tentative_comp_out = compensator.preview(&state.compensator_state, tentative_pid_out);
            let tentative_u_pre = tentative_comp_out + terms.vfb + terms.ff;
            let tentative_u_sat = apply_actuator_limits(tentative_u_pre, prev_u, act, dt);
            let tentative_sat = (tentative_u_sat - tentative_u_pre).abs() > 1e-9;

            let windup_same_sign = (tentative_u_pre > tentative_u_sat && error > 0.0)
                || (tentative_u_pre < tentative_u_sat && error < 0.0);
            if !(anti_windup && tentative_sat && request.controller.pid.ki > 0.0 && windup_same_sign)
            {
                state.integral = tentative_integral;
            }

            terms.i = request.controller.pid.ki * state.integral;
            let pid_out = terms.p + terms.i + terms.d;
            let comp_out = compensator.apply(&mut state.compensator_state, pid_out);
            terms.compensator = comp_out - pid_out;
            let u_pre_act = comp_out + terms.vfb + terms.ff;
            let u_sat = apply_actuator_limits(u_pre_act, prev_u, act, dt);
            actuator_saturated = (u_sat - u_pre_act).abs() > 1e-9;
            state.u = u_sat;
            state.last_applied_u = Some(u_sat);
            state.saturated = actuator_saturated;
        } else {
            let i_limit = limits.i.unwrap_or(0.0);
            let i_state_limit = if i_limit > 0.0 && request.controller.pid.ki.abs() > 0.0 {
                i_limit / request.controller.pid.ki.abs().max(0.0001)
            } else {
                0.0
            };
            state.integral = if i_state_limit > 0.0 {
                clamp(state.integral + error * dt, -i_state_limit, i_state_limit)
            } else {
                0.0
            };

            terms.p = limit_value(request.controller.pid.kp * error, limits.p);
            terms.i = limit_value(request.controller.pid.ki * state.integral, limits.i);
            terms.d = limit_value(request.controller.pid.kd * state.derivative_state, limits.d);
            terms.vfb = limit_value(speed_feedback, limits.vfb);
            terms.ff = limit_value(feedforward, limits.ff);
            let pid_out = terms.p + terms.i + terms.d;
            let comp_out = compensator.apply(&mut state.compensator_state, pid_out);
            terms.compensator = comp_out - pid_out;
            state.u = comp_out + terms.vfb + terms.ff;
            state.saturated = false;
        }
    }

    state.time += dt;
    let applied_u = push_delay(&mut state.delay_buffer, request.model.delay, dt, state.u);
    let plant_output = step_plant(&plant, &mut state.plant_state, applied_u);
    state.base_y = state.base_offset + plant_output;
    state.v = (state.base_y - state.last_base_y) / dt;
    state.last_base_y = state.base_y;
    state.y = state.base_y + request.input.disturbance;
    let raw_output = state.y;

    let current_step_index = request.input.step_index.unwrap_or(state.step_index);
    let measured_output = if let Some(sensor) = request.controller.sensor.as_ref() {
        if sensor.noise_sigma > 0.0 || sensor.quantization_step > 0.0 {
            let noise = if sensor.noise_sigma > 0.0 {
                deterministic_normal_sample(sensor.seed, current_step_index) * sensor.noise_sigma
            } else {
                0.0
            };
            let noisy = raw_output + noise;
            let quantized = if sensor.quantization_step > 0.0 {
                (noisy / sensor.quantization_step).round() * sensor.quantization_step
            } else {
                noisy
            };
            state.measured_y = Some(quantized);
            quantized
        } else {
            state.measured_y = None;
            raw_output
        }
    } else {
        state.measured_y = None;
        raw_output
    };
    state.step_index = current_step_index + 1;

    if smith_enabled {
        let no_delay_model = SimulationModel {
            delay: 0.0,
            ..request.model.clone()
        };
        let predictor_delay = request
            .controller
            .smith_predictor
            .as_ref()
            .map(|config| config.delay.max(0.0))
            .unwrap_or(0.0);
        let delay_model = SimulationModel {
            delay: predictor_delay,
            ..request.model.clone()
        };
        let no_delay_plant = discretize_transfer_function(&no_delay_model, dt)?;
        let delay_plant = discretize_transfer_function(&delay_model, dt)?;
        if state.predictor_no_delay_state.len() != no_delay_plant.a.len() {
            state.predictor_no_delay_state = state.plant_state.clone();
            state.predictor_no_delay_y = state.base_y;
        }
        if state.predictor_delay_state.len() != delay_plant.a.len() {
            state.predictor_delay_state = state.plant_state.clone();
            state.predictor_delay_y = state.base_y;
            state.predictor_delay_buffer.clear();
        }
        let no_delay_output = step_plant(
            &no_delay_plant,
            &mut state.predictor_no_delay_state,
            state.u,
        );
        let delayed_u = push_delay(
            &mut state.predictor_delay_buffer,
            predictor_delay,
            dt,
            state.u,
        );
        let delay_output = step_plant(&delay_plant, &mut state.predictor_delay_state, delayed_u);
        state.predictor_no_delay_y = state.base_offset + no_delay_output;
        state.predictor_delay_y = state.base_offset + delay_output;
        smith.no_delay_output = state.predictor_no_delay_y;
        smith.delay_output = state.predictor_delay_y;
    } else {
        state.predictor_no_delay_state = state.plant_state.clone();
        state.predictor_delay_state = state.plant_state.clone();
        state.predictor_delay_buffer.clear();
        state.predictor_no_delay_y = state.base_y;
        state.predictor_delay_y = state.base_y;
        smith.no_delay_output = state.base_y;
        smith.delay_output = state.base_y;
        smith.feedback_output = measured_output;
    }

    let sample = SimulationSample {
        time: state.time,
        reference: state.r,
        output: measured_output,
        plant_output: state.base_y,
        control: state.u,
        error: state.r - feedback_y,
        controller_terms: terms,
        smith,
        actuator_saturated,
        raw_output,
        filtered_reference,
    };
    Ok(SimulationStepResult { state, sample })
}

// ─── Batch Replay ────────────────────────────────────────────────────────────

const VIEWPORT_HEIGHT: f64 = 400.0;
const VIEWPORT_WIDTH: f64 = 800.0;
const SHIP_X_OFFSET: f64 = 100.0;
const SEGMENT_WIDTH: f64 = 20.0;
const WALL_BUFFER: f64 = 200.0;
const SETTLING_DWELL_SECONDS: f64 = 0.5;

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct BatchReplayRequest {
    model: SimulationModel,
    disturbance_tau: f64,
    tier_config: BatchTierConfig,
    difficulty_scale: f64,
    hardware_specs: Option<BatchHardwareSpecs>,
    sensor: Option<SensorConfig>,
    actuator: Option<ActuatorConfig>,
    dt: f64,
    trace: BatchTrace,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct BatchHardwareSpecs {
    actuator: Option<ActuatorConfig>,
    sensor: Option<SensorConfig>,
    #[allow(dead_code)]
    avionics_slots: Option<u32>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct BatchTierConfig {
    tier: String,
    distance: f64,
    reference: ReferenceSignalConfig,
    disturbance: DisturbanceConfig,
    envelope: EnvelopeConfig,
    #[allow(dead_code)]
    seed_version: Option<u8>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct SignalEvent {
    at: f64,
    amplitude: f64,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct ReferenceSignalConfig {
    #[serde(rename = "type")]
    signal_type: String,
    base: Option<f64>,
    #[serde(default)]
    events: Vec<SignalEvent>,
    ramp_rate: Option<f64>,
    accel_rate: Option<f64>,
    start_safe_distance: Option<f64>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct DisturbanceEvent {
    at: f64,
    amplitude: f64,
    duration: Option<f64>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct DisturbanceConfig {
    #[serde(rename = "type")]
    disturbance_type: String,
    #[serde(default)]
    events: Vec<DisturbanceEvent>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
struct EnvelopeConfig {
    margin: f64,
    #[serde(default)]
    step_hold_px: Option<f64>,
    #[serde(default)]
    step_ramp_px: Option<f64>,
    #[serde(default)]
    undershoot_pocket_px: Option<f64>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct BatchTrace {
    version: u8,
    total_steps: usize,
    initial_input: Option<OdysseyRunConfig>,
    changes: Vec<OdysseyInputChange>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct OdysseyInputChange {
    step: usize,
    command: i32,
    config: OdysseyRunConfig,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct OdysseyRunConfig {
    control_mode: String,
    controller_id: String,
    pid_params: OdysseyPidParams,
    extra_params: OdysseyExtraParams,
    enable_speed_feedback: bool,
    enable_feedforward: bool,
    enable_smith_predictor: bool,
    difficulty_scale: f64,
    output_levels: Option<HashMap<String, f64>>,
    compensator: Option<CompensatorConfig>,
    two_dof: Option<TwoDofConfig>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct OdysseyPidParams {
    kp: f64,
    ki: f64,
    kd: f64,
    derivative_tau: Option<f64>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct OdysseyExtraParams {
    speed_feedback_tau: f64,
    speed_feedback_gain: Option<f64>,
    feedforward_gain: f64,
    smith_delay: f64,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct BatchReplayResult {
    terminal: &'static str,
    total_steps: usize,
    metrics: OdysseyMetrics,
    telemetry_sample_count: usize,
    final_state: SimulationState,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct OdysseyMetrics {
    max_overshoot: f64,
    avg_relative_error: f64,
    steady_error: f64,
    settling_time: f64,
    control_energy: f64,
    control_smoothness: f64,
}

struct LevelSegment {
    x: f64,
    top_y: f64,
    bottom_y: f64,
}

struct LevelGeneratorState {
    last_x: f64,
    last_gap_center: f64,
}

fn has_causal_ramp_config(envelope: &EnvelopeConfig) -> bool {
    envelope.step_hold_px.is_some()
        || envelope.step_ramp_px.is_some()
        || envelope.undershoot_pocket_px.is_some()
}

fn compute_causal_ramp_bounds(
    x: f64,
    max_distance: f64,
    reference_config: &ReferenceSignalConfig,
    envelope_config: &EnvelopeConfig,
) -> (f64, f64, f64) {
    if x >= max_distance {
        return (0.0, VIEWPORT_HEIGHT, VIEWPORT_HEIGHT / 2.0);
    }

    let m = envelope_config.margin.max(20.0);
    let hold_px = envelope_config.step_hold_px.unwrap_or(0.0).max(0.0);
    let ramp_px = envelope_config.step_ramp_px.unwrap_or(1.0).max(1.0);
    let pocket_px = envelope_config.undershoot_pocket_px.unwrap_or(0.0).max(0.0);
    let base = reference_config.base.unwrap_or(VIEWPORT_HEIGHT / 2.0);
    let safe_distance = reference_config.start_safe_distance.unwrap_or(500.0);
    let reference_y = compute_reference_y(reference_config, x);

    let mut top_y = clamp(reference_y - m, 0.0, VIEWPORT_HEIGHT);
    let mut bottom_y = clamp(reference_y + m, 0.0, VIEWPORT_HEIGHT);

    let is_step_signal = matches!(
        reference_config.signal_type.as_str(),
        "step" | "sequence" | "custom"
    );

    if is_step_signal && x >= safe_distance && !reference_config.events.is_empty() {
        let mut sorted: Vec<(f64, f64)> = reference_config
            .events
            .iter()
            .map(|e| (e.at, e.amplitude))
            .collect();
        sorted.sort_by(|a, b| a.0.partial_cmp(&b.0).unwrap_or(std::cmp::Ordering::Equal));

        let mut cumulative = base;
        let mut index = 0usize;
        while index < sorted.len() {
            let at = sorted[index].0;
            let y_old = cumulative;
            let mut delta = 0.0;
            while index < sorted.len() && sorted[index].0 == at {
                delta += sorted[index].1;
                index += 1;
            }
            let y_new = y_old + delta;
            cumulative = y_new;

            if x >= at && delta != 0.0 {
                let dx = x - at;
                if dx < hold_px + ramp_px {
                    let alpha = clamp((dx - hold_px) / ramp_px, 0.0, 1.0);
                    let y_lag = y_old + alpha * delta;
                    let pocket = pocket_px * (1.0 - alpha);
                    if delta > 0.0 {
                        top_y = top_y.min(clamp((y_new - m).min(y_lag - m - pocket), 0.0, VIEWPORT_HEIGHT));
                        bottom_y = bottom_y.max(clamp(y_new + m, 0.0, VIEWPORT_HEIGHT));
                    } else {
                        top_y = top_y.min(clamp(y_new - m, 0.0, VIEWPORT_HEIGHT));
                        bottom_y = bottom_y.max(clamp((y_new + m).max(y_lag + m + pocket), 0.0, VIEWPORT_HEIGHT));
                    }
                }
            }
        }
    }

    let gap_center = (top_y + bottom_y) / 2.0;
    (top_y, bottom_y, gap_center)
}

impl LevelGeneratorState {
    fn new() -> Self {
        Self {
            last_x: 0.0,
            last_gap_center: VIEWPORT_HEIGHT / 2.0,
        }
    }

    fn generate_segments(
        &mut self,
        target_x: f64,
        max_distance: f64,
        reference_config: &ReferenceSignalConfig,
        envelope_config: &EnvelopeConfig,
        disturbance_config: &DisturbanceConfig,
    ) -> Vec<LevelSegment> {
        let mut segments = Vec::new();
        let finish_buffer = 800.0;

        if has_causal_ramp_config(envelope_config) {
            while self.last_x < target_x + WALL_BUFFER {
                if self.last_x > max_distance + finish_buffer {
                    break;
                }
                let (top_y, bottom_y, gap_center) = compute_causal_ramp_bounds(
                    self.last_x,
                    max_distance,
                    reference_config,
                    envelope_config,
                );
                segments.push(LevelSegment {
                    x: self.last_x,
                    top_y,
                    bottom_y,
                });
                self.last_x += SEGMENT_WIDTH;
                self.last_gap_center = gap_center;
            }
            return segments;
        }

        let envelope_margin = envelope_config.margin.max(20.0);
        let boost_margin = (envelope_margin * 0.6).round().max(20.0);
        let step_buffer = 100.0;
        let is_step_signal = matches!(
            reference_config.signal_type.as_str(),
            "step" | "sequence" | "custom"
        );

        while self.last_x < target_x + WALL_BUFFER {
            let is_finish_zone = self.last_x >= max_distance;
            let is_disturbance_zone = if disturbance_config.disturbance_type == "output-step" {
                disturbance_config.events.iter().any(|event| {
                    let duration = event.duration.unwrap_or(160.0);
                    let buffer = 120.0;
                    self.last_x >= event.at - buffer && self.last_x <= event.at + duration + buffer
                })
            } else {
                false
            };

            let mut step_margin = 0.0;
            if !is_finish_zone && is_step_signal {
                let is_step_zone = reference_config
                    .events
                    .iter()
                    .any(|event| (self.last_x - event.at).abs() <= step_buffer);
                if is_step_zone {
                    let reference_y = compute_reference_y(reference_config, self.last_x);
                    let delta = (reference_y - self.last_gap_center).abs();
                    let base_boost = (envelope_margin * 0.35).round().max(20.0);
                    let delta_boost = (delta * 0.6).round().min(envelope_margin);
                    step_margin = base_boost + delta_boost;
                }
            }

            let margin = if is_disturbance_zone {
                envelope_margin + boost_margin + step_margin
            } else {
                envelope_margin + step_margin
            };
            let gap_height = if is_finish_zone {
                VIEWPORT_HEIGHT
            } else {
                (margin * 2.0).min(VIEWPORT_HEIGHT)
            };

            let next_gap_center = if is_finish_zone {
                if self.last_x > max_distance + finish_buffer {
                    break;
                }
                self.last_gap_center
            } else {
                let reference_y = compute_reference_y(reference_config, self.last_x);
                let half_gap = gap_height / 2.0;
                clamp(reference_y, half_gap, VIEWPORT_HEIGHT - half_gap)
            };

            segments.push(LevelSegment {
                x: self.last_x,
                top_y: next_gap_center - gap_height / 2.0,
                bottom_y: next_gap_center + gap_height / 2.0,
            });
            self.last_x += SEGMENT_WIDTH;
            self.last_gap_center = next_gap_center;
        }
        segments
    }
}

fn compute_reference_y(reference: &ReferenceSignalConfig, x: f64) -> f64 {
    let base = reference.base.unwrap_or(VIEWPORT_HEIGHT / 2.0);
    let safe_distance = reference.start_safe_distance.unwrap_or(500.0);
    if x < safe_distance {
        return base;
    }
    match reference.signal_type.as_str() {
        "step" | "sequence" | "custom" => {
            base + reference
                .events
                .iter()
                .filter(|event| x >= event.at)
                .map(|event| event.amplitude)
                .sum::<f64>()
        }
        "ramp" => {
            let start_at = reference.events.first().map(|e| e.at).unwrap_or(safe_distance);
            let ramp_rate = reference.ramp_rate.unwrap_or(0.0);
            base + (x - start_at).max(0.0) * ramp_rate
        }
        "accel" => {
            let start_at = reference.events.first().map(|e| e.at).unwrap_or(safe_distance);
            let accel_rate = reference.accel_rate.unwrap_or(0.0);
            let dx = (x - start_at).max(0.0);
            base + 0.5 * accel_rate * dx * dx
        }
        _ => base,
    }
}

struct StepInfo {
    at: f64,
    amplitude: f64,
    target: f64,
}

struct StepTracker {
    base: f64,
    steps: Vec<StepInfo>,
    current_index: isize,
    current_amplitude: f64,
    current_target: f64,
    current_start_time: Option<f64>,
    direction: f64,
    peak: Option<f64>,
}

impl StepTracker {
    fn from_reference(reference: &ReferenceSignalConfig) -> Self {
        let base = reference.base.unwrap_or(VIEWPORT_HEIGHT / 2.0);
        let steps = if matches!(
            reference.signal_type.as_str(),
            "step" | "sequence" | "custom"
        ) {
            let mut sorted: Vec<(f64, f64)> = reference
                .events
                .iter()
                .map(|e| (e.at, e.amplitude))
                .collect();
            sorted.sort_by(|a, b| a.0.partial_cmp(&b.0).unwrap_or(std::cmp::Ordering::Equal));
            let mut cumulative = 0.0;
            sorted
                .into_iter()
                .map(|(at, amplitude)| {
                    cumulative += amplitude;
                    StepInfo {
                        at,
                        amplitude,
                        target: base + cumulative,
                    }
                })
                .collect()
        } else {
            Vec::new()
        };
        Self {
            base,
            steps,
            current_index: -1,
            current_amplitude: 0.0,
            current_target: base,
            current_start_time: None,
            direction: 0.0,
            peak: None,
        }
    }
}

#[derive(Default)]
struct MetricsAccumulator {
    max_overshoot: f64,
    avg_relative_error_sum: f64,
    avg_relative_error_time: f64,
    steady_sum_y: f64,
    steady_sum_r: f64,
    steady_time: f64,
    elapsed_time: f64,
    control_energy_sum: f64,
    control_variation_sum: f64,
    previous_control_u: f64,
    settling_candidate_at: Option<f64>,
    settling_time: Option<f64>,
}

fn finalize_step_overshoot(metrics: &mut MetricsAccumulator, step: &StepTracker) {
    let amplitude = step.current_amplitude.abs();
    if amplitude == 0.0 {
        return;
    }
    let Some(peak) = step.peak else {
        return;
    };
    let overshoot_ratio = if step.direction > 0.0 {
        (peak - step.current_target) / amplitude
    } else if step.direction < 0.0 {
        (step.current_target - peak) / amplitude
    } else {
        0.0
    };
    if overshoot_ratio > 0.0 {
        metrics.max_overshoot = metrics.max_overshoot.max(overshoot_ratio * 100.0);
    }
}

fn update_settling(metrics: &mut MetricsAccumulator, step: &StepTracker, error: f64) {
    let amplitude = step.current_amplitude.abs();
    let Some(start_time) = step.current_start_time else {
        return;
    };
    if amplitude == 0.0 {
        return;
    }
    let tolerance = (amplitude * 0.05).max(4.0);
    if error <= tolerance {
        let candidate = *metrics
            .settling_candidate_at
            .get_or_insert(metrics.elapsed_time);
        if metrics.elapsed_time - candidate >= SETTLING_DWELL_SECONDS {
            metrics.settling_time = Some((candidate - start_time).max(0.0));
        }
    } else {
        metrics.settling_candidate_at = None;
        metrics.settling_time = None;
    }
}

fn read_settling_time(metrics: &MetricsAccumulator, step: &StepTracker) -> f64 {
    if let Some(settling_time) = metrics.settling_time {
        return settling_time;
    }
    if let Some(start_time) = step.current_start_time {
        return (metrics.elapsed_time - start_time).max(0.0);
    }
    metrics.elapsed_time
}

pub fn replay_odyssey_run_json(request_json: &str) -> Result<String, String> {
    let request: BatchReplayRequest =
        serde_json::from_str(request_json).map_err(|error| error.to_string())?;
    let result = replay_odyssey_run_inner(request)?;
    serde_json::to_string(&result).map_err(|error| error.to_string())
}

fn replay_odyssey_run_inner(request: BatchReplayRequest) -> Result<BatchReplayResult, String> {
    let dt = request.dt;
    if !dt.is_finite() || dt <= 0.0 {
        return Err("dt must be positive and finite".to_string());
    }
    if !request.difficulty_scale.is_finite()
        || request.difficulty_scale < 0.7
        || request.difficulty_scale > 1.3
    {
        return Err("difficultyScale must be within [0.7, 1.3]".to_string());
    }
    if !request.tier_config.distance.is_finite() || request.tier_config.distance <= 100.0 {
        return Err("tierConfig.distance must be finite and greater than 100".to_string());
    }
    if request.trace.version != 1 && request.trace.version != 2 {
        return Err("unsupported trace version".to_string());
    }
    let max_steps = (((request.tier_config.distance - 100.0) / (150.0 * dt)).ceil() as usize).max(1);
    if request.trace.total_steps == 0 || request.trace.total_steps > max_steps {
        return Err("trace.totalSteps is out of bounds".to_string());
    }
    if request.trace.changes.is_empty() && request.trace.initial_input.is_none() {
        return Err("trace must include at least one input change".to_string());
    }

    let effective_actuator = request
        .actuator
        .clone()
        .or_else(|| request.hardware_specs.as_ref().and_then(|h| h.actuator.clone()));
    let mut effective_sensor = request
        .sensor
        .clone()
        .or_else(|| request.hardware_specs.as_ref().and_then(|h| h.sensor.clone()));
    if request.tier_config.tier == "bronze" {
        if let Some(sensor) = effective_sensor.as_mut() {
            sensor.noise_sigma = 0.0;
            sensor.quantization_step = 0.0;
        }
    }

    let mut state = SimulationState::initial(VIEWPORT_HEIGHT / 2.0);
    let mut scroll_x = 0.0_f64;
    let mut auto_offset = 0.0_f64;
    let mut disturbance = 0.0_f64;
    let mut last_control_mode: Option<String> = None;
    let mut generator = LevelGeneratorState::new();
    let mut segments: Vec<LevelSegment> = Vec::new();
    let mut step_tracker = StepTracker::from_reference(&request.tier_config.reference);
    let mut metrics = MetricsAccumulator::default();
    let mut terminal: Option<&'static str> = None;
    let mut executed_steps: usize = 0;

    let mut change_index: usize = 0;
    let scaled_envelope = EnvelopeConfig {
        margin: (request.tier_config.envelope.margin * request.difficulty_scale).max(20.0),
        step_hold_px: request.tier_config.envelope.step_hold_px,
        step_ramp_px: request.tier_config.envelope.step_ramp_px,
        undershoot_pocket_px: request.tier_config.envelope.undershoot_pocket_px,
    };
    let disturbance_tau = request.disturbance_tau.max(0.2);

    for step_idx in 0..request.trace.total_steps {
        while change_index + 1 < request.trace.changes.len()
            && request.trace.changes[change_index + 1].step <= step_idx
        {
            change_index += 1;
        }

        let (command, cfg) = if let Some(change) = request.trace.changes.get(change_index) {
            if change.step <= step_idx {
                (change.command, &change.config)
            } else if let Some(initial) = request.trace.initial_input.as_ref() {
                (0, initial)
            } else {
                (change.command, &change.config)
            }
        } else if let Some(initial) = request.trace.initial_input.as_ref() {
            (0, initial)
        } else {
            return Err("missing input configuration at step".to_string());
        };

        if (cfg.difficulty_scale - request.difficulty_scale).abs() > 1e-9 {
            return Err("difficultyScale must remain constant throughout the run".to_string());
        }

        if last_control_mode.as_deref() != Some(cfg.control_mode.as_str()) {
            auto_offset = 0.0;
            last_control_mode = Some(cfg.control_mode.clone());
        }

        scroll_x += 150.0 * dt;
        let world_x = scroll_x + SHIP_X_OFFSET;
        let reference_y = compute_reference_y(&request.tier_config.reference, world_x);
        let raw_disturbance = if request.tier_config.disturbance.disturbance_type == "output-step" {
            request
                .tier_config
                .disturbance
                .events
                .iter()
                .fold(0.0, |sum, event| {
                    let duration = event.duration.unwrap_or(160.0);
                    if world_x >= event.at && world_x <= event.at + duration {
                        sum + event.amplitude
                    } else {
                        sum
                    }
                })
        } else {
            0.0
        };
        disturbance += (raw_disturbance - disturbance) * (dt / (disturbance_tau + dt)).min(1.0);

        let is_auto = cfg.control_mode == "AUTO";
        if is_auto {
            auto_offset = clamp(auto_offset + (command as f64) * 120.0 * dt, -160.0, 160.0);
            state.r = clamp(reference_y + auto_offset, 0.0, VIEWPORT_HEIGHT);
        }

        let has_i = cfg.controller_id == "PI" || cfg.controller_id == "PID";
        let has_d = cfg.controller_id == "PD" || cfg.controller_id == "PID";

        let limits = if effective_actuator.is_none() {
            let output_levels = cfg.output_levels.as_ref();
            let p_lim = output_levels.and_then(|m| m.get("P")).copied().unwrap_or(1.0);
            let i_lim = output_levels.and_then(|m| m.get("PI")).copied().unwrap_or(0.0);
            let d_lim = output_levels.and_then(|m| m.get("PD")).copied().unwrap_or(0.0);
            let vfb_lim = output_levels.and_then(|m| m.get("VFB")).copied().unwrap_or(0.0);
            let ff_lim = output_levels.and_then(|m| m.get("FF")).copied().unwrap_or(0.0);
            Some(ControllerLimits {
                manual: Some(p_lim.max(1.0)),
                p: Some(if is_auto { p_lim.max(1.0) } else { 0.0 }),
                i: Some(if is_auto && has_i { i_lim.max(0.0) } else { 0.0 }),
                d: Some(if is_auto && has_d { d_lim.max(0.0) } else { 0.0 }),
                vfb: Some(if is_auto && cfg.enable_speed_feedback { vfb_lim.max(0.0) } else { 0.0 }),
                ff: Some(if is_auto && cfg.enable_feedforward { ff_lim.max(0.0) } else { 0.0 }),
            })
        } else {
            None
        };

        let step_req = SimulationStepRequest {
            model: request.model.clone(),
            controller: SimulationController {
                mode: if is_auto {
                    "auto".to_string()
                } else {
                    "manual".to_string()
                },
                pid: PidConfig {
                    kp: cfg.pid_params.kp,
                    ki: if has_i { cfg.pid_params.ki } else { 0.0 },
                    kd: if has_d { cfg.pid_params.kd } else { 0.0 },
                    derivative_tau: cfg.pid_params.derivative_tau,
                    anti_windup: Some(true),
                },
                speed_feedback: Some(SpeedFeedbackConfig {
                    enabled: cfg.enable_speed_feedback,
                    tau: cfg.extra_params.speed_feedback_tau,
                    gain: cfg.extra_params.speed_feedback_gain,
                }),
                feedforward: Some(FeedforwardConfig {
                    enabled: cfg.enable_feedforward,
                    gain: cfg.extra_params.feedforward_gain,
                    base: Some(VIEWPORT_HEIGHT / 2.0),
                }),
                smith_predictor: Some(SmithPredictorConfig {
                    enabled: cfg.enable_smith_predictor,
                    delay: cfg.extra_params.smith_delay,
                }),
                compensator: cfg.compensator.clone(),
                two_dof: cfg.two_dof.clone(),
                actuator: effective_actuator.clone(),
                sensor: effective_sensor.clone(),
                limits,
                control_rate: None,
                setpoint_rate: Some(120.0),
            },
            state,
            input: SimulationInput {
                dt,
                input_command: if is_auto { 0.0 } else { command as f64 },
                disturbance,
                step_index: Some(step_idx as u64),
            },
        };

        let step_res = compute_simulation_step_inner(step_req)?;
        state = step_res.state;
        state.y = clamp(state.y, 0.0, VIEWPORT_HEIGHT);
        executed_steps += 1;

        metrics.elapsed_time += dt;
        metrics.control_energy_sum += state.u * state.u * dt;
        metrics.control_variation_sum += (state.u - metrics.previous_control_u).abs();
        metrics.previous_control_u = state.u;

        while (step_tracker.current_index + 1) < step_tracker.steps.len() as isize
            && world_x >= step_tracker.steps[(step_tracker.current_index + 1) as usize].at
        {
            finalize_step_overshoot(&mut metrics, &step_tracker);
            step_tracker.current_index += 1;
            let current = &step_tracker.steps[step_tracker.current_index as usize];
            step_tracker.current_amplitude = current.amplitude;
            step_tracker.current_target = current.target;
            step_tracker.current_start_time = Some(metrics.elapsed_time);
            step_tracker.direction = current.amplitude.signum();
            step_tracker.peak = Some(state.y);
            metrics.settling_candidate_at = None;
            metrics.settling_time = None;
        }
        if step_tracker.current_amplitude != 0.0 {
            if let Some(peak) = step_tracker.peak {
                step_tracker.peak = Some(if step_tracker.direction > 0.0 {
                    peak.max(state.y)
                } else {
                    peak.min(state.y)
                });
            }
        }

        let error = (state.y - reference_y).abs();
        let amplitude = if step_tracker.current_amplitude.abs() > 0.0 {
            step_tracker.current_amplitude.abs()
        } else {
            (reference_y - step_tracker.base).abs()
        };
        if amplitude > 0.001 {
            metrics.avg_relative_error_sum += (error / amplitude) * dt;
            metrics.avg_relative_error_time += dt;
        }
        update_settling(&mut metrics, &step_tracker, error);

        if world_x >= request.tier_config.distance - 500.0 {
            metrics.steady_sum_y += state.y * dt;
            metrics.steady_sum_r += reference_y * dt;
            metrics.steady_time += dt;
        }

        segments.extend(generator.generate_segments(
            scroll_x + VIEWPORT_WIDTH,
            request.tier_config.distance,
            &request.tier_config.reference,
            &scaled_envelope,
            &request.tier_config.disturbance,
        ));
        segments.retain(|seg| seg.x + SEGMENT_WIDTH > scroll_x - 100.0);

        let segment = segments
            .iter()
            .find(|item| item.x <= world_x && item.x + SEGMENT_WIDTH > world_x);
        let collided = match segment {
            Some(seg) => state.y - 8.0 < seg.top_y || state.y + 8.0 > seg.bottom_y,
            None => true,
        };
        if collided {
            terminal = Some("GAME_OVER");
        } else if world_x >= request.tier_config.distance {
            terminal = Some("VICTORY");
        }

        if terminal.is_some() {
            finalize_step_overshoot(&mut metrics, &step_tracker);
            break;
        }
    }

    let final_terminal = terminal.unwrap_or("GAME_OVER");
    let avg_r = if metrics.steady_time > 0.0 {
        metrics.steady_sum_r / metrics.steady_time
    } else {
        0.0
    };
    let avg_y = if metrics.steady_time > 0.0 {
        metrics.steady_sum_y / metrics.steady_time
    } else {
        0.0
    };
    let time = metrics.elapsed_time.max(1.0);

    Ok(BatchReplayResult {
        terminal: final_terminal,
        total_steps: executed_steps,
        metrics: OdysseyMetrics {
            max_overshoot: metrics.max_overshoot,
            avg_relative_error: if metrics.avg_relative_error_time > 0.0 {
                (metrics.avg_relative_error_sum / metrics.avg_relative_error_time) * 100.0
            } else {
                0.0
            },
            steady_error: if metrics.steady_time > 0.0 && avg_r.abs() > 0.001 {
                ((avg_y - avg_r).abs() / avg_r.abs()) * 100.0
            } else {
                0.0
            },
            settling_time: read_settling_time(&metrics, &step_tracker),
            control_energy: metrics.control_energy_sum / time,
            control_smoothness: metrics.control_variation_sum / time,
        },
        telemetry_sample_count: executed_steps,
        final_state: state,
    })
}

const DISCRETE_CACHE_CAPACITY: usize = 32;
#[derive(PartialEq, Eq)]
struct DiscreteKey {
    model_type: String,
    coefficient_order: String,
    numerator: Vec<u64>,
    denominator: Vec<u64>,
    dt: u64,
}

thread_local! {
    static DISCRETE_CACHE: RefCell<VecDeque<(DiscreteKey, DiscretePlant)>> = RefCell::new(VecDeque::new());
}

fn discretize_transfer_function(model: &SimulationModel, dt: f64) -> Result<DiscretePlant, String> {
    // Delay is applied by push_delay and does not participate in discretization.
    let key = DiscreteKey {
        model_type: model.model_type.clone(),
        coefficient_order: model.coefficient_order.clone(),
        numerator: model.numerator.iter().map(|v| v.to_bits()).collect(),
        denominator: model.denominator.iter().map(|v| v.to_bits()).collect(),
        dt: dt.to_bits(),
    };
    DISCRETE_CACHE.with(|cache| {
        if let Some((_, plant)) = cache.borrow().iter().find(|(candidate, _)| *candidate == key) {
            return Ok(plant.clone());
        }
        let plant = discretize_transfer_function_uncached(model, dt)?;
        let mut entries = cache.borrow_mut();
        if entries.len() >= DISCRETE_CACHE_CAPACITY {
            entries.pop_front();
        }
        entries.push_back((key, plant.clone()));
        Ok(plant)
    })
}

fn discretize_transfer_function_uncached(model: &SimulationModel, dt: f64) -> Result<DiscretePlant, String> {
    let mut numerator = model.numerator.clone();
    let mut denominator = model.denominator.clone();
    if numerator.iter().any(|v| !v.is_finite()) || denominator.iter().any(|v| !v.is_finite()) {
        return Err("transfer function coefficients must be finite".to_string());
    }
    if model.coefficient_order == "descending" {
        numerator.reverse();
        denominator.reverse();
    }
    if denominator.is_empty() {
        return Err("denominator cannot be empty".to_string());
    }
    let leading = *denominator.last().unwrap_or(&1.0);
    if leading.abs() < 1e-12 {
        return Err("highest-order denominator coefficient cannot be zero".to_string());
    }
    for value in &mut numerator {
        *value /= leading;
    }
    for value in &mut denominator {
        *value /= leading;
    }
    let order = denominator.len().saturating_sub(1);
    if order == 0 {
        return Ok(DiscretePlant {
            a: vec![vec![0.0]],
            b: vec![1.0],
            c: vec![numerator.first().copied().unwrap_or(0.0)],
            d: 0.0,
        });
    }

    let mut a = vec![vec![0.0; order]; order];
    for i in 0..order.saturating_sub(1) {
        a[i][i + 1] = 1.0;
    }
    for i in 0..order {
        a[order - 1][i] = -denominator.get(i).copied().unwrap_or(0.0);
    }
    let mut b = vec![0.0; order];
    b[order - 1] = 1.0;
    let mut c = vec![0.0; order];
    for (i, value) in numerator.iter().take(order).enumerate() {
        c[i] = *value;
    }
    let d = if numerator.len() > order {
        numerator[order]
    } else {
        0.0
    };

    let identity = identity(order);
    let a_half = mat_scale(&a, dt / 2.0);
    let inv = invert(&mat_sub(&identity, &a_half))?;
    let ad = mat_mul(&inv, &mat_add(&identity, &a_half));
    let bd = mat_vec_mul(&inv, &b)
        .into_iter()
        .map(|value| value * dt)
        .collect::<Vec<_>>();
    let cd = vec_mat_mul(&c, &inv);
    let cd_b = dot(&cd, &b);
    let dd = d + cd_b * dt / 2.0;
    Ok(DiscretePlant {
        a: ad,
        b: bd,
        c: cd,
        d: dd,
    })
}

fn step_plant(plant: &DiscretePlant, state: &mut Vec<f64>, input: f64) -> f64 {
    resize_state(state, plant.a.len());
    let mut next = mat_vec_mul(&plant.a, state);
    for (value, b) in next.iter_mut().zip(plant.b.iter()) {
        *value += b * input;
    }
    *state = next;
    dot(&plant.c, state) + plant.d * input
}

fn push_delay(buffer: &mut Vec<f64>, delay: f64, dt: f64, value: f64) -> f64 {
    let steps = if delay > 0.0 {
        (delay / dt).round().max(1.0) as usize
    } else {
        0
    };
    if steps == 0 {
        buffer.clear();
        return value;
    }
    if buffer.len() != steps {
        *buffer = vec![0.0; steps];
    }
    buffer.push(value);
    buffer.remove(0)
}

fn resize_state(state: &mut Vec<f64>, size: usize) {
    if state.len() < size {
        state.resize(size, 0.0);
    } else if state.len() > size {
        state.truncate(size);
    }
}

fn clamp(value: f64, min: f64, max: f64) -> f64 {
    value.min(max).max(min)
}

fn limit_value(value: f64, limit: Option<f64>) -> f64 {
    match limit {
        Some(bound) if bound > 0.0 => clamp(value, -bound, bound),
        _ => 0.0,
    }
}

fn identity(size: usize) -> Vec<Vec<f64>> {
    let mut matrix = vec![vec![0.0; size]; size];
    for (i, row) in matrix.iter_mut().enumerate() {
        row[i] = 1.0;
    }
    matrix
}

fn mat_add(a: &[Vec<f64>], b: &[Vec<f64>]) -> Vec<Vec<f64>> {
    a.iter()
        .zip(b.iter())
        .map(|(ar, br)| ar.iter().zip(br.iter()).map(|(av, bv)| av + bv).collect())
        .collect()
}

fn mat_sub(a: &[Vec<f64>], b: &[Vec<f64>]) -> Vec<Vec<f64>> {
    a.iter()
        .zip(b.iter())
        .map(|(ar, br)| ar.iter().zip(br.iter()).map(|(av, bv)| av - bv).collect())
        .collect()
}

fn mat_scale(a: &[Vec<f64>], scalar: f64) -> Vec<Vec<f64>> {
    a.iter()
        .map(|row| row.iter().map(|value| value * scalar).collect())
        .collect()
}

fn mat_mul(a: &[Vec<f64>], b: &[Vec<f64>]) -> Vec<Vec<f64>> {
    let rows = a.len();
    let cols = b.first().map(|row| row.len()).unwrap_or(0);
    let inner = b.len();
    let mut output = vec![vec![0.0; cols]; rows];
    for i in 0..rows {
        for j in 0..cols {
            output[i][j] = (0..inner).map(|k| a[i][k] * b[k][j]).sum();
        }
    }
    output
}

fn mat_vec_mul(a: &[Vec<f64>], x: &[f64]) -> Vec<f64> {
    a.iter().map(|row| dot(row, x)).collect()
}

fn vec_mat_mul(x: &[f64], a: &[Vec<f64>]) -> Vec<f64> {
    let cols = a.first().map(|row| row.len()).unwrap_or(0);
    (0..cols)
        .map(|j| x.iter().enumerate().map(|(i, value)| value * a[i][j]).sum())
        .collect()
}

fn dot(a: &[f64], b: &[f64]) -> f64 {
    a.iter().zip(b.iter()).map(|(av, bv)| av * bv).sum()
}

fn invert(matrix: &[Vec<f64>]) -> Result<Vec<Vec<f64>>, String> {
    let n = matrix.len();
    if n == 0 {
        return Err("matrix cannot be empty".to_string());
    }
    for row in matrix {
        if row.len() != n {
            return Err("matrix must be square".to_string());
        }
        if row.iter().any(|value| !value.is_finite()) {
            return Err("matrix contains non-finite value".to_string());
        }
    }
    let mut augmented = vec![vec![0.0; n * 2]; n];
    for i in 0..n {
        for j in 0..n {
            augmented[i][j] = matrix[i][j];
        }
        augmented[i][n + i] = 1.0;
    }
    for col in 0..n {
        let pivot = (col..n)
            .max_by(|&a, &b| {
                augmented[a][col]
                    .abs()
                    .partial_cmp(&augmented[b][col].abs())
                    .unwrap_or(std::cmp::Ordering::Equal)
            })
            .ok_or_else(|| "matrix is empty".to_string())?;
        if !augmented[pivot][col].is_finite() || augmented[pivot][col].abs() < 1e-12 {
            return Err("matrix is singular".to_string());
        }
        augmented.swap(col, pivot);
        let divisor = augmented[col][col];
        for value in augmented[col].iter_mut() {
            *value /= divisor;
            if !value.is_finite() {
                return Err("matrix contains non-finite value".to_string());
            }
        }
        for row in 0..n {
            if row == col {
                continue;
            }
            let factor = augmented[row][col];
            for j in 0..(n * 2) {
                augmented[row][j] -= factor * augmented[col][j];
            }
        }
    }
    Ok(augmented.into_iter().map(|row| row[n..].to_vec()).collect())
}

#[cfg(test)]
mod execution_tests {
    use super::*;

    fn level1_model() -> SimulationModel {
        SimulationModel {
            model_type: "transferFunction".into(),
            numerator: vec![120.0],
            denominator: vec![0.0, 1.0],
            coefficient_order: "ascending".into(),
            delay: 0.0,
        }
    }

    fn base_v2_controller(kp: f64, ki: f64, kd: f64) -> SimulationController {
        SimulationController {
            mode: "auto".into(),
            pid: PidConfig {
                kp,
                ki,
                kd,
                derivative_tau: Some(0.05),
                anti_windup: Some(true),
            },
            speed_feedback: None,
            feedforward: None,
            smith_predictor: None,
            compensator: None,
            two_dof: None,
            actuator: Some(ActuatorConfig {
                max_output: 2.0,
                max_rate: 45.0,
            }),
            sensor: Some(SensorConfig {
                noise_sigma: 0.0,
                quantization_step: 0.0,
                seed: 42,
            }),
            limits: None,
            control_rate: None,
            setpoint_rate: Some(120.0),
        }
    }

    #[test]
    fn pure_delay_has_exact_sample_count() {
        for samples in 0..=2 {
            let mut buffer = Vec::new();
            let actual: Vec<f64> = (1..=6)
                .map(|v| push_delay(&mut buffer, samples as f64 / 60.0, 1.0 / 60.0, v as f64))
                .collect();
            let expected: Vec<f64> = (1..=6)
                .map(|v| if v <= samples { 0.0 } else { (v - samples) as f64 })
                .collect();
            assert_eq!(actual, expected);
        }
    }

    #[test]
    fn cache_preserves_values_and_complete_discretization_key() {
        DISCRETE_CACHE.with(|cache| cache.borrow_mut().clear());
        let model = SimulationModel {
            model_type: "transferFunction".into(),
            numerator: vec![2.0],
            denominator: vec![1.0, 0.5],
            coefficient_order: "ascending".into(),
            delay: 0.0,
        };
        for index in 0..40 {
            let dt = 0.01 + index as f64 * 0.001;
            let cached = discretize_transfer_function(&model, dt).unwrap();
            let direct = discretize_transfer_function_uncached(&model, dt).unwrap();
            assert_eq!(cached.a, direct.a);
            assert_eq!(cached.b, direct.b);
            assert_eq!(cached.c, direct.c);
            assert_eq!(cached.d, direct.d);
        }
        DISCRETE_CACHE.with(|cache| assert_eq!(cache.borrow().len(), DISCRETE_CACHE_CAPACITY));
        let mut reversed = model.clone();
        reversed.coefficient_order = "descending".into();
        reversed.denominator.reverse();
        let a = discretize_transfer_function(&model, 1.0 / 60.0).unwrap();
        let b = discretize_transfer_function(&reversed, 1.0 / 60.0).unwrap();
        assert_eq!(a.a, b.a);
        assert_eq!(a.b, b.b);
        let mut changed = model.clone();
        changed.numerator = vec![3.0];
        assert_ne!(a.c, discretize_transfer_function(&changed, 1.0 / 60.0).unwrap().c);
    }

    #[test]
    fn invert_rejects_non_finite_matrices_without_panic() {
        let err = invert(&[vec![f64::NAN, 0.0], vec![0.0, 1.0]]).unwrap_err();
        assert!(err.contains("non-finite"));
        let err_inf = invert(&[vec![f64::INFINITY, 0.0], vec![0.0, 1.0]]).unwrap_err();
        assert!(err_inf.contains("non-finite"));
    }

    #[test]
    fn tustin_compensator_validates_params_and_resets_state_on_switch() {
        let mut bad_ctrl = base_v2_controller(1.0, 0.0, 0.0);
        bad_ctrl.compensator = Some(CompensatorConfig {
            kind: "lead".into(),
            gain: 1.0,
            zero_freq: -1.0,
            pole_freq: 5.0,
            zero_freq2: None,
            pole_freq2: None,
        });
        let res = compute_simulation_step_inner(SimulationStepRequest {
            model: level1_model(),
            controller: bad_ctrl,
            state: SimulationState::initial(200.0),
            input: SimulationInput {
                dt: 1.0 / 60.0,
                input_command: 0.0,
                disturbance: 0.0,
                step_index: None,
            },
        });
        assert!(res.is_err());

        let mut subnormal_ctrl = base_v2_controller(1.0, 0.0, 0.0);
        subnormal_ctrl.compensator = Some(CompensatorConfig {
            kind: "lead".into(),
            gain: 1.0,
            zero_freq: 1e-310,
            pole_freq: 5.0,
            zero_freq2: None,
            pole_freq2: None,
        });
        let subnormal_res = compute_simulation_step_inner(SimulationStepRequest {
            model: level1_model(),
            controller: subnormal_ctrl,
            state: SimulationState::initial(200.0),
            input: SimulationInput {
                dt: 1.0 / 60.0,
                input_command: 0.0,
                disturbance: 0.0,
                step_index: None,
            },
        });
        assert!(subnormal_res.is_err());

        let mut state = SimulationState::initial(200.0);
        state.last_mode = Some("auto".into());
        state.r = 260.0;
        let mut lead_ctrl = base_v2_controller(1.0, 0.0, 0.0);
        lead_ctrl.compensator = Some(CompensatorConfig {
            kind: "lead".into(),
            gain: 1.5,
            zero_freq: 1.0,
            pole_freq: 8.0,
            zero_freq2: None,
            pole_freq2: None,
        });
        let step1 = compute_simulation_step_inner(SimulationStepRequest {
            model: level1_model(),
            controller: lead_ctrl,
            state,
            input: SimulationInput {
                dt: 1.0 / 60.0,
                input_command: 0.0,
                disturbance: 0.0,
                step_index: None,
            },
        })
        .unwrap();
        assert_eq!(step1.state.compensator_state.len(), 2);
        assert!(step1.sample.control.is_finite() && step1.sample.control.abs() > 0.0);

        let mut lag_ctrl = base_v2_controller(1.0, 0.0, 0.0);
        lag_ctrl.compensator = Some(CompensatorConfig {
            kind: "lead_lag".into(),
            gain: 1.0,
            zero_freq: 2.0,
            pole_freq: 10.0,
            zero_freq2: Some(0.5),
            pole_freq2: Some(0.1),
        });
        let mut fresh_state = step1.state.clone();
        fresh_state.compensator_state.clear();
        let step2 = compute_simulation_step_inner(SimulationStepRequest {
            model: level1_model(),
            controller: lag_ctrl.clone(),
            state: step1.state,
            input: SimulationInput {
                dt: 1.0 / 60.0,
                input_command: 0.0,
                disturbance: 0.0,
                step_index: None,
            },
        })
        .unwrap();
        let step2_fresh = compute_simulation_step_inner(SimulationStepRequest {
            model: level1_model(),
            controller: lag_ctrl,
            state: fresh_state,
            input: SimulationInput {
                dt: 1.0 / 60.0,
                input_command: 0.0,
                disturbance: 0.0,
                step_index: None,
            },
        })
        .unwrap();
        assert_eq!(step2.state.compensator_state.len(), 4);
        assert_eq!(step2.state.last_compensator_kind.as_deref(), Some("lead_lag"));
        assert_eq!(step2.sample.control, step2_fresh.sample.control);
    }

    #[test]
    fn anti_windup_freezes_integral_when_actuator_saturates() {
        let mut state = SimulationState::initial(200.0);
        state.last_mode = Some("auto".into());
        state.r = 350.0;
        let ctrl = base_v2_controller(3.0, 2.0, 0.0);
        let step = compute_simulation_step_inner(SimulationStepRequest {
            model: level1_model(),
            controller: ctrl,
            state,
            input: SimulationInput {
                dt: 1.0 / 60.0,
                input_command: 0.0,
                disturbance: 0.0,
                step_index: None,
            },
        })
        .unwrap();
        assert!(step.sample.actuator_saturated);
        assert_eq!(step.state.integral, 0.0);
        assert!(step.sample.control <= 0.75 + 1e-12);
    }

    #[test]
    fn two_dof_and_vfb_gain_operate_correctly() {
        let mut state = SimulationState::initial(200.0);
        state.last_mode = Some("auto".into());
        state.setpoint_filter_state = Some(200.0);
        state.r = 300.0;
        state.v = 40.0;
        let mut ctrl = base_v2_controller(1.0, 0.0, 0.0);
        ctrl.two_dof = Some(TwoDofConfig {
            enabled: true,
            tau_r: 0.5,
        });
        ctrl.speed_feedback = Some(SpeedFeedbackConfig {
            enabled: true,
            tau: 0.02,
            gain: Some(2.5),
        });
        let dt = 1.0 / 60.0;
        let step = compute_simulation_step_inner(SimulationStepRequest {
            model: level1_model(),
            controller: ctrl,
            state,
            input: SimulationInput {
                dt,
                input_command: 0.0,
                disturbance: 0.0,
                step_index: None,
            },
        })
        .unwrap();
        let expected_v_filt = 40.0 * (dt / (0.02 + dt));
        assert_eq!(step.sample.reference, 300.0);
        assert!(step.sample.filtered_reference > 200.0 && step.sample.filtered_reference < 300.0);
        assert!((step.sample.controller_terms.vfb - (-2.5 * expected_v_filt / 200.0)).abs() < 1e-12);
    }

    #[test]
    fn v2_rejects_out_of_range_vfb_tau_and_inverted_compensator_frequencies() {
        let mut ctrl_bad_tau = base_v2_controller(1.0, 0.0, 0.0);
        ctrl_bad_tau.speed_feedback = Some(SpeedFeedbackConfig {
            enabled: true,
            tau: 0.0,
            gain: Some(1.0),
        });
        assert!(compute_simulation_step_inner(SimulationStepRequest {
            model: level1_model(),
            controller: ctrl_bad_tau,
            state: SimulationState::initial(200.0),
            input: SimulationInput {
                dt: 1.0 / 60.0,
                input_command: 0.0,
                disturbance: 0.0,
                step_index: None,
            },
        })
        .is_err());

        let mut ctrl_bad_lead = base_v2_controller(1.0, 0.0, 0.0);
        ctrl_bad_lead.compensator = Some(CompensatorConfig {
            kind: "lead".into(),
            gain: 1.0,
            zero_freq: 8.0,
            pole_freq: 2.0,
            zero_freq2: None,
            pole_freq2: None,
        });
        assert!(compute_simulation_step_inner(SimulationStepRequest {
            model: level1_model(),
            controller: ctrl_bad_lead,
            state: SimulationState::initial(200.0),
            input: SimulationInput {
                dt: 1.0 / 60.0,
                input_command: 0.0,
                disturbance: 0.0,
                step_index: None,
            },
        })
        .is_err());

        let mut ctrl_bad_lag = base_v2_controller(1.0, 0.0, 0.0);
        ctrl_bad_lag.compensator = Some(CompensatorConfig {
            kind: "lag".into(),
            gain: 1.0,
            zero_freq: 2.0,
            pole_freq: 8.0,
            zero_freq2: None,
            pole_freq2: None,
        });
        assert!(compute_simulation_step_inner(SimulationStepRequest {
            model: level1_model(),
            controller: ctrl_bad_lag,
            state: SimulationState::initial(200.0),
            input: SimulationInput {
                dt: 1.0 / 60.0,
                input_command: 0.0,
                disturbance: 0.0,
                step_index: None,
            },
        })
        .is_err());
    }

    #[test]
    fn deterministic_sensor_noise_and_quantization_match_across_calls() {
        let mut ctrl1 = base_v2_controller(1.0, 0.0, 0.0);
        ctrl1.sensor = Some(SensorConfig {
            noise_sigma: 1.8,
            quantization_step: 0.5,
            seed: 999,
        });
        let mut ctrl2 = base_v2_controller(1.0, 0.0, 0.0);
        ctrl2.sensor = Some(SensorConfig {
            noise_sigma: 1.8,
            quantization_step: 0.5,
            seed: 999,
        });
        let r1 = compute_simulation_step_inner(SimulationStepRequest {
            model: level1_model(),
            controller: ctrl1,
            state: SimulationState::initial(200.0),
            input: SimulationInput {
                dt: 1.0 / 60.0,
                input_command: 0.0,
                disturbance: 0.0,
                step_index: Some(7),
            },
        })
        .unwrap();
        let r2 = compute_simulation_step_inner(SimulationStepRequest {
            model: level1_model(),
            controller: ctrl2,
            state: SimulationState::initial(200.0),
            input: SimulationInput {
                dt: 1.0 / 60.0,
                input_command: 0.0,
                disturbance: 0.0,
                step_index: Some(7),
            },
        })
        .unwrap();
        assert_eq!(r1.sample.output, r2.sample.output);
        assert_eq!((r1.sample.output * 2.0).round(), r1.sample.output * 2.0);
    }

    #[test]
    fn batch_replay_matches_step_by_step_and_preserves_level1_calibration() {
        let dt = 1.0 / 60.0;
        let tier_cfg = BatchTierConfig {
            tier: "bronze".into(),
            distance: 3000.0,
            reference: ReferenceSignalConfig {
                signal_type: "step".into(),
                base: Some(200.0),
                events: vec![SignalEvent {
                    at: 700.0,
                    amplitude: 60.0,
                }],
                ramp_rate: None,
                accel_rate: None,
                start_safe_distance: Some(500.0),
            },
            disturbance: DisturbanceConfig {
                disturbance_type: "none".into(),
                events: vec![],
            },
            envelope: EnvelopeConfig {
                margin: 48.0,
                step_hold_px: Some(70.0),
                step_ramp_px: Some(210.0),
                undershoot_pocket_px: Some(0.0),
            },
            seed_version: Some(2),
        };
        let run_cfg = OdysseyRunConfig {
            control_mode: "AUTO".into(),
            controller_id: "P".into(),
            pid_params: OdysseyPidParams {
                kp: 1.6,
                ki: 0.0,
                kd: 0.0,
                derivative_tau: Some(0.05),
            },
            extra_params: OdysseyExtraParams {
                speed_feedback_tau: 0.05,
                speed_feedback_gain: Some(1.0),
                feedforward_gain: 0.05,
                smith_delay: 0.1,
            },
            enable_speed_feedback: false,
            enable_feedforward: false,
            enable_smith_predictor: false,
            difficulty_scale: 1.0,
            output_levels: None,
            compensator: None,
            two_dof: None,
        };
        let batch = replay_odyssey_run_inner(BatchReplayRequest {
            model: level1_model(),
            disturbance_tau: 0.6,
            tier_config: tier_cfg,
            difficulty_scale: 1.0,
            hardware_specs: Some(BatchHardwareSpecs {
                actuator: Some(ActuatorConfig {
                    max_output: 2.0,
                    max_rate: 45.0,
                }),
                sensor: Some(SensorConfig {
                    noise_sigma: 1.8,
                    quantization_step: 0.5,
                    seed: 1234,
                }),
                avionics_slots: Some(1),
            }),
            sensor: None,
            actuator: None,
            dt,
            trace: BatchTrace {
                version: 2,
                total_steps: 1160,
                initial_input: None,
                changes: vec![OdysseyInputChange {
                    step: 0,
                    command: 0,
                    config: run_cfg,
                }],
            },
        })
        .unwrap();

        assert_eq!(batch.terminal, "VICTORY");
        assert_eq!(batch.total_steps, 1160);
        assert!((batch.metrics.settling_time - 2.8).abs() <= 1e-10);
        assert!((batch.final_state.y - 260.0).abs() < 1.0);

        // Verify step-by-step equivalence with same config
        let mut step_state = SimulationState::initial(200.0);
        let mut scroll_x = 0.0;
        for step_idx in 0..1160 {
            scroll_x += 150.0 * dt;
            let world_x = scroll_x + 100.0;
            let ref_y = if world_x >= 700.0 { 260.0 } else { 200.0 };
            step_state.r = ref_y;
            let res = compute_simulation_step_inner(SimulationStepRequest {
                model: level1_model(),
                controller: base_v2_controller(1.6, 0.0, 0.0),
                state: step_state,
                input: SimulationInput {
                    dt,
                    input_command: 0.0,
                    disturbance: 0.0,
                    step_index: Some(step_idx as u64),
                },
            })
            .unwrap();
            step_state = res.state;
            step_state.y = clamp(step_state.y, 0.0, 400.0);
        }
        assert!((step_state.y - batch.final_state.y).abs() <= 1e-12);
        assert!((step_state.u - batch.final_state.u).abs() <= 1e-12);
    }

    #[test]
    fn causal_ramp_corridor_holds_pocket_and_enforces_compensator_guardrails() {
        let reference = ReferenceSignalConfig {
            signal_type: "step".into(),
            base: Some(200.0),
            events: vec![SignalEvent {
                at: 700.0,
                amplitude: 75.0,
            }],
            ramp_rate: None,
            accel_rate: None,
            start_safe_distance: Some(500.0),
        };
        let env = EnvelopeConfig {
            margin: 35.0,
            step_hold_px: Some(90.0),
            step_ramp_px: Some(135.0),
            undershoot_pocket_px: Some(24.0),
        };
        // During hold phase (x=720, dx=20 <= 90): top holds at 200 - 35 - 24 = 141, bottom opens to 275 + 35 = 310
        let (top_hold, bot_hold, _) = compute_causal_ramp_bounds(720.0, 3000.0, &reference, &env);
        assert!((top_hold - 141.0).abs() < 1e-9);
        assert!((bot_hold - 310.0).abs() < 1e-9);

        // After hold + ramp (x=960, dx=260 >= 225): steady [275 - 35, 275 + 35] = [240, 310]
        let (top_steady, bot_steady, _) = compute_causal_ramp_bounds(960.0, 3000.0, &reference, &env);
        assert!((top_steady - 240.0).abs() < 1e-9);
        assert!((bot_steady - 310.0).abs() < 1e-9);

        // Reject out-of-range compensator gain or frequency ratio > 10
        let mut ctrl_high_gain = base_v2_controller(1.0, 0.0, 0.0);
        ctrl_high_gain.compensator = Some(CompensatorConfig {
            kind: "lead".into(),
            gain: 3.0,
            zero_freq: 1.0,
            pole_freq: 5.0,
            zero_freq2: None,
            pole_freq2: None,
        });
        assert!(compute_simulation_step_inner(SimulationStepRequest {
            model: level1_model(),
            controller: ctrl_high_gain,
            state: SimulationState::initial(200.0),
            input: SimulationInput {
                dt: 1.0 / 60.0,
                input_command: 0.0,
                disturbance: 0.0,
                step_index: None,
            },
        })
        .is_err());

        let mut ctrl_high_ratio = base_v2_controller(1.0, 0.0, 0.0);
        ctrl_high_ratio.compensator = Some(CompensatorConfig {
            kind: "lead".into(),
            gain: 1.0,
            zero_freq: 0.5,
            pole_freq: 6.0,
            zero_freq2: None,
            pole_freq2: None,
        });
        assert!(compute_simulation_step_inner(SimulationStepRequest {
            model: level1_model(),
            controller: ctrl_high_ratio,
            state: SimulationState::initial(200.0),
            input: SimulationInput {
                dt: 1.0 / 60.0,
                input_command: 0.0,
                disturbance: 0.0,
                step_index: None,
            },
        })
        .is_err());
    }
}
