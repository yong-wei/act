//! 竞技场黑箱实验、预览与隐藏官方评测统一六自由度适配器（首期落地 cruise-adora）。

use serde::{Deserialize, Serialize};
use serde_json::{Value, json};

use crate::constraints::{reject_non_finite, round3};
use crate::metrics::{max_abs_error, mean_abs_error};
use crate::sixdof::cruise_comfort::CruiseConfiguration;
use crate::sixdof::sensor::NoiseLevel;
use crate::sixdof::session::{
    EnvironmentOverrides, EnvironmentPreset, FleetSimulation, SessionConfiguration,
};
use crate::sixdof::wave::{WaveCondition, split_mix64};

pub const SIXDOF_ARENA_BLACKBOX_MODEL_VERSION: &str = "sixdof-arena-blackbox-v2";

/// 通用黑盒船舶物理适配器契约（按船型注册扩展，首期落地 cruise-adora）。
pub trait ArenaBlackBoxVesselAdapter {
    fn vessel_id(&self) -> &'static str;
    fn default_control_full_scale(&self) -> f64;
    fn build_session(
        &self,
        env: EnvironmentPreset,
        overrides: Option<EnvironmentOverrides>,
        initial_roll_rad: f64,
        seed: u64,
        fin_failure: Option<(f64, usize)>,
    ) -> Result<FleetSimulation, String>;
}

struct CruiseAdoraBlackBoxAdapter;

impl ArenaBlackBoxVesselAdapter for CruiseAdoraBlackBoxAdapter {
    fn vessel_id(&self) -> &'static str {
        "cruise-adora"
    }

    fn default_control_full_scale(&self) -> f64 {
        5.0
    }

    fn build_session(
        &self,
        env: EnvironmentPreset,
        overrides: Option<EnvironmentOverrides>,
        initial_roll_rad: f64,
        seed: u64,
        fin_failure: Option<(f64, usize)>,
    ) -> Result<FleetSimulation, String> {
        let initial_roll_deg = initial_roll_rad.to_degrees().clamp(-10.0, 10.0);
        FleetSimulation::new(SessionConfiguration {
            vessel: "cruise-adora".into(),
            parameter_version: "research-nominal-v3".into(),
            initial_water_speed_mps: Some(8.0),
            initial_roll_deg: Some(initial_roll_deg),
            wave_frequency_bins: Some(16),
            seed,
            noise_level: NoiseLevel::N1,
            environment: env,
            environment_overrides: overrides,
            cruise: Some(CruiseConfiguration {
                statistics_start_s: 0.0,
                statistics_end_s: 240.0,
                fin_failure_time_s: fin_failure.map(|(t, _)| t),
                failed_fin_index: fin_failure.map(|(_, idx)| idx),
            }),
            ..Default::default()
        })
    }
}

pub fn resolve_vessel_adapter(
    vessel_id: Option<&str>,
) -> Result<Box<dyn ArenaBlackBoxVesselAdapter>, String> {
    match vessel_id.unwrap_or("cruise-adora") {
        "cruise-adora" | "cruise-adora-roll" => Ok(Box::new(CruiseAdoraBlackBoxAdapter)),
        other => Err(format!("不支持的黑箱竞技场船舶适配器: {other}")),
    }
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ArenaBlackBoxExperimentRequest {
    #[serde(default)]
    pub vessel_id: Option<String>,
    pub signal_type: String,
    pub amplitude: f64,
    pub duration: f64,
    pub sample_time: f64,
    #[serde(default)]
    pub initial_roll: Option<f64>,
    #[serde(default)]
    pub disturbance_level: Option<f64>,
    #[serde(default = "default_seed")]
    pub seed: u64,
}

fn default_seed() -> u64 {
    20261106
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ExperimentSeriesPoint {
    pub t: f64,
    pub u: f64,
    pub y: f64,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct HiddenScenarioSpec {
    pub id: String,
    pub duration: f64,
    pub sample_time: f64,
    pub initial_roll: f64,
    #[serde(default)]
    pub environment_preset: Option<String>,
    #[serde(default)]
    pub wave_hs_m: Option<f64>,
    #[serde(default)]
    pub wave_tp_s: Option<f64>,
    #[serde(default)]
    pub wind_speed_mps: Option<f64>,
    #[serde(default)]
    pub current_speed_mps: Option<f64>,
    #[serde(default)]
    pub seed: Option<u64>,
    pub roll_limit: f64,
    pub control_limit: f64,
    #[serde(default)]
    pub fin_failure_time_s: Option<f64>,
    #[serde(default)]
    pub failed_fin_index: Option<usize>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct OfficialEvalControllerSpec {
    pub experiment_count: usize,
    pub controller_gain: f64,
    pub damping_compensation: f64,
    pub energy_budget: f64,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ArenaBlackBoxOfficialEvalRequest {
    #[serde(default)]
    pub vessel_id: Option<String>,
    pub scenario_set_id: String,
    pub scenarios: Vec<HiddenScenarioSpec>,
    pub controller: OfficialEvalControllerSpec,
}

fn deterministic_noise(seed_state: &mut u64, scale: f64) -> f64 {
    let u1 = (split_mix64(seed_state) >> 11) as f64 / (1u64 << 53) as f64;
    let u2 = (split_mix64(seed_state) >> 11) as f64 / (1u64 << 53) as f64;
    let centered = (u1 + u2) - 1.0;
    centered * scale
}

fn apply_fin_command(session: &FleetSimulation, u_norm: f64, full_scale_u: f64) -> crate::sixdof::session::SessionInput {
    let mut input = session.input().clone();
    input.cruise_fins = None;
    let geom = session.surface_geometry().unwrap_or_default();
    let ratio = (u_norm / full_scale_u.max(1e-6)).clamp(-1.0, 1.0);
    for (idx, surface) in input.actuators.surfaces.iter_mut().enumerate() {
        let (y_sign, max_rad) = geom.get(idx).copied().unwrap_or((1.0, 25.0_f64.to_radians()));
        surface.enabled = true;
        surface.angle_rad = (-y_sign * ratio * max_rad).clamp(-max_rad, max_rad);
    }
    input
}

fn advance_sample(session: &mut FleetSimulation, dt: f64, input: crate::sixdof::session::SessionInput) -> Result<(), String> {
    let mut remaining = dt;
    let mut first = Some(input);
    while remaining > 1e-9 {
        let chunk = remaining.min(0.5);
        session.advance(chunk, first.take())?;
        remaining -= chunk;
    }
    Ok(())
}

fn parse_env_preset(raw: Option<&str>) -> EnvironmentPreset {
    match raw.unwrap_or("V1") {
        "P0" => EnvironmentPreset::P0,
        "W1" => EnvironmentPreset::W1,
        "W2" => EnvironmentPreset::W2,
        "C1" => EnvironmentPreset::C1,
        "C2" => EnvironmentPreset::C2,
        "V2" => EnvironmentPreset::V2,
        "V3" => EnvironmentPreset::V3,
        "E1" => EnvironmentPreset::E1,
        "E2" => EnvironmentPreset::E2,
        _ => EnvironmentPreset::V1,
    }
}

pub fn compute_arena_blackbox_experiment(request: &Value) -> Result<String, String> {
    let req: ArenaBlackBoxExperimentRequest =
        serde_json::from_value(request.clone()).map_err(|e| format!("黑箱实验请求格式错误: {e}"))?;

    if !matches!(req.signal_type.as_str(), "step" | "impulse" | "prbs" | "sine" | "chirp") {
        return Err("signalType 必须是 step、impulse、prbs、sine 或 chirp。".into());
    }
    reject_non_finite(req.amplitude, "amplitude")?;
    reject_non_finite(req.duration, "duration")?;
    reject_non_finite(req.sample_time, "sampleTime")?;
    if req.amplitude <= 0.0 || req.amplitude > 2.5 {
        return Err("amplitude 必须在 (0, 2.5] 范围内。".into());
    }
    if !(2.0..=60.0).contains(&req.duration) {
        return Err("duration 必须在 2 到 60 秒之间。".into());
    }
    if !(0.05..=1.0).contains(&req.sample_time) {
        return Err("sampleTime 必须在 0.05 到 1.0 秒之间。".into());
    }

    let initial_roll = req.initial_roll.unwrap_or(0.0);
    reject_non_finite(initial_roll, "initialRoll")?;
    let disturbance_level = req.disturbance_level.unwrap_or(0.0);
    reject_non_finite(disturbance_level, "disturbanceLevel")?;
    let (env_preset, overrides) = if disturbance_level > 0.0 {
        (
            EnvironmentPreset::V1,
            Some(EnvironmentOverrides {
                wave: Some(WaveCondition {
                    hs_m: (0.4 + 1.8 * disturbance_level).clamp(0.2, 3.5),
                    tp_s: 8.5,
                    direction_to_deg: 270.0,
                    water_depth_m: 120.0,
                }),
                ..Default::default()
            }),
        )
    } else {
        (EnvironmentPreset::P0, None)
    };

    let adapter = resolve_vessel_adapter(req.vessel_id.as_deref())?;
    let mut session = adapter.build_session(
        env_preset,
        overrides,
        initial_roll,
        req.seed,
        None,
    )?;

    let steps = (req.duration / req.sample_time).floor() as usize;
    let mut series = Vec::with_capacity(steps + 1);
    let mut noise_state = req.seed ^ 0xA5A5_5A5A_1234_5678;

    for idx in 0..=steps {
        let t_raw = idx as f64 * req.sample_time;
        let t = round3(t_raw)?;
        let u = match req.signal_type.as_str() {
            "step" => {
                if t >= req.sample_time {
                    req.amplitude
                } else {
                    0.0
                }
            }
            "impulse" => {
                if idx == 0 {
                    (req.amplitude / req.sample_time).min(2.5)
                } else {
                    0.0
                }
            }
            "prbs" => {
                let bucket = ((t / 1.2).floor() as u64).wrapping_add(req.seed % 17);
                if (bucket * 17 + 3) % 5 >= 2 {
                    req.amplitude
                } else {
                    -req.amplitude
                }
            }
            "sine" => req.amplitude * (2.0 * std::f64::consts::PI * 0.25 * t).sin(),
            _ => {
                let freq = 0.25 + (t / req.duration.max(1.0)) * 1.65;
                req.amplitude * (2.0 * std::f64::consts::PI * freq * t * 0.25).sin()
            }
        };

        let (roll_rad, _) = session.roll_state();
        let noisy_roll = roll_rad + deterministic_noise(&mut noise_state, 0.0012);
        series.push(ExperimentSeriesPoint {
            t,
            u: round3(u)?,
            y: (noisy_roll * 10000.0).round() / 10000.0,
        });

        if idx < steps {
            let input = apply_fin_command(&session, u, 1.5);
            advance_sample(&mut session, req.sample_time, input)?;
        }
    }

    let peak_output = series.iter().map(|p| p.y.abs()).fold(0.0_f64, f64::max);
    let final_output = series.last().map(|p| p.y).unwrap_or(0.0);
    let rms_energy = if series.is_empty() {
        0.0
    } else {
        (series.iter().map(|p| p.u * p.u).sum::<f64>() / series.len() as f64).sqrt()
    };

    serde_json::to_string(&json!({
        "modelVersion": SIXDOF_ARENA_BLACKBOX_MODEL_VERSION,
        "vesselId": adapter.vessel_id(),
        "sampleCount": series.len(),
        "series": series,
        "summary": {
            "peakOutput": (peak_output * 10000.0).round() / 10000.0,
            "finalOutput": (final_output * 10000.0).round() / 10000.0,
            "rmsInput": (rms_energy * 1000.0).round() / 1000.0,
        },
    }))
    .map_err(|e| e.to_string())
}

fn required_str(request: &Value, key: &str) -> Result<String, String> {
    request
        .get(key)
        .and_then(Value::as_str)
        .map(str::trim)
        .filter(|value| !value.is_empty())
        .map(ToOwned::to_owned)
        .ok_or_else(|| format!("{key} is required"))
}

fn required_finite(request: &Value, key: &str) -> Result<f64, String> {
    let value = request
        .get(key)
        .and_then(Value::as_f64)
        .ok_or_else(|| format!("{key} must be a finite number"))?;
    reject_non_finite(value, key)
}

fn authorized_finite(request: &Value, key: &str) -> Result<f64, String> {
    let value = request
        .get("authorizedModelParameters")
        .and_then(Value::as_object)
        .and_then(|map| map.get(key))
        .and_then(Value::as_f64)
        .ok_or_else(|| format!("identified capability requires authorized {key}"))?;
    reject_non_finite(value, key)
}

/// 竞技场邮轮横摇预览（`surrogate` 运行六自由度真值，`identified` 运行授权辨识模型）。
pub fn compute_arena_cruise_roll_preview(request: &Value) -> Result<String, String> {
    let model_relation = request
        .get("modelRelation")
        .and_then(Value::as_str)
        .unwrap_or("surrogate");
    if model_relation != "surrogate" && model_relation != "identified" {
        return Err("unsupported modelRelation".into());
    }

    let task_id = required_str(request, "taskId")?;
    let dataset_hash = required_str(request, "datasetHash")?;
    let identification_model_id = required_str(request, "identificationModelId")?;
    let controller_hash = required_str(request, "controllerHash")?;
    let gain = required_finite(request, "controllerGain")?;
    let damping_comp = required_finite(request, "dampingCompensation")?;
    let energy_budget = required_finite(request, "energyBudget")?;
    let initial_roll = required_finite(request, "initialRoll")?;
    let sample_time = required_finite(request, "sampleTime")?;
    let steps = request
        .get("steps")
        .and_then(Value::as_u64)
        .map(|v| v as usize)
        .ok_or_else(|| "steps is required".to_string())?;
    if !(2..=600).contains(&steps) {
        return Err("steps out of range".into());
    }
    if !(0.05..=1.0).contains(&sample_time) {
        return Err("sampleTime out of range".into());
    }
    if energy_budget <= 0.0 || gain < 0.0 || damping_comp < 0.0 {
        return Err("controller bounds violated".into());
    }

    let (plant_damping, plant_stiffness, plant_input_gain) = if model_relation == "identified" {
        (
            authorized_finite(request, "plantDamping")?,
            authorized_finite(request, "plantStiffness")?,
            authorized_finite(request, "plantInputGain")?,
        )
    } else {
        (0.72, 1.18, 0.68)
    };

    let control_limit = (energy_budget / 2.0).clamp(0.5, 5.0);
    let mut trace = Vec::with_capacity(steps);
    let mut energy = 0.0_f64;
    let mut control_delta = 0.0_f64;
    let mut prev_control = 0.0_f64;
    let mut safety_violations = 0_u64;

    if model_relation == "surrogate" {
        let adapter = resolve_vessel_adapter(Some("cruise-adora"))?;
        let mut session = adapter.build_session(
            EnvironmentPreset::V1,
            Some(EnvironmentOverrides {
                wave: Some(WaveCondition {
                    hs_m: 1.4,
                    tp_s: 9.0,
                    direction_to_deg: 280.0,
                    water_depth_m: 120.0,
                }),
                ..Default::default()
            }),
            initial_roll,
            20261106,
            None,
        )?;
        let full_scale_u = adapter.default_control_full_scale();

        for idx in 0..steps {
            let t = round3(idx as f64 * sample_time)?;
            let (roll_rad, roll_rate) = session.roll_state();
            let raw = -gain * roll_rad - damping_comp * roll_rate;
            let control = raw.clamp(-control_limit, control_limit);
            energy += control * control * sample_time;
            control_delta += (control - prev_control).abs();
            prev_control = control;
            if roll_rad.abs() > 0.75 || raw.abs() > 5.75 {
                safety_violations += 1;
            }
            trace.push(json!({
                "t": t,
                "reference": 0.0,
                "output": round3(roll_rad)?,
                "control": round3(control)?,
            }));
            if idx + 1 < steps {
                let input = apply_fin_command(&session, control, full_scale_u);
                advance_sample(&mut session, sample_time, input)?;
            }
        }
    } else {
        // Authorized identified surrogate model preview
        let mut roll = initial_roll;
        let mut roll_rate = 0.0_f64;
        for idx in 0..steps {
            let t = round3(idx as f64 * sample_time)?;
            let raw = -gain * roll - damping_comp * roll_rate;
            let control = raw.clamp(-control_limit, control_limit);
            let accel = -plant_damping * roll_rate - plant_stiffness * roll + plant_input_gain * control;
            roll_rate += accel * sample_time;
            roll += roll_rate * sample_time;
            energy += control * control * sample_time;
            control_delta += (control - prev_control).abs();
            prev_control = control;
            if roll.abs() > 0.75 || raw.abs() > 5.75 {
                safety_violations += 1;
            }
            trace.push(json!({
                "t": t,
                "reference": 0.0,
                "output": round3(roll)?,
                "control": round3(control)?,
            }));
        }
    }

    let outputs: Vec<f64> = trace
        .iter()
        .filter_map(|p| p["output"].as_f64())
        .collect();
    let refs = vec![0.0_f64; outputs.len()];
    let tracking_error = round3(mean_abs_error(&outputs, &refs)?)?;
    let max_deviation = round3(max_abs_error(&outputs, &refs)?)?;
    let smoothness = round3((1.0 - control_delta / (trace.len() as f64 * 2.0).max(1.0)).clamp(0.0, 1.0))?;

    Ok(json!({
        "modelVersion": if model_relation == "surrogate" {
            SIXDOF_ARENA_BLACKBOX_MODEL_VERSION
        } else {
            "arena_cruise_roll_identified_v2"
        },
        "modelRelation": model_relation,
        "identity": {
            "taskId": task_id,
            "datasetHash": dataset_hash,
            "identificationModelId": identification_model_id,
            "controllerHash": controller_hash,
            "plantDamping": plant_damping,
            "plantStiffness": plant_stiffness,
            "plantInputGain": plant_input_gain,
        },
        "trace": trace,
        "summary": {
            "trackingError": tracking_error,
            "maxDeviation": max_deviation,
            "controlEnergy": round3(energy)?,
            "smoothness": smoothness,
            "safetyViolations": safety_violations,
        },
    })
    .to_string())
}

pub fn compute_arena_blackbox_official_eval(request: &Value) -> Result<String, String> {
    let req: ArenaBlackBoxOfficialEvalRequest = serde_json::from_value(request.clone())
        .map_err(|e| format!("官方黑箱评测请求格式错误: {e}"))?;
    if req.scenarios.is_empty() {
        return Err("隐藏场景集合不能为空。".into());
    }
    reject_non_finite(req.controller.controller_gain, "controllerGain")?;
    reject_non_finite(req.controller.damping_compensation, "dampingCompensation")?;
    reject_non_finite(req.controller.energy_budget, "energyBudget")?;

    let adapter = resolve_vessel_adapter(req.vessel_id.as_deref())?;
    let full_scale_u = adapter.default_control_full_scale();

    let mut tracking_sum = 0.0_f64;
    let mut worst_deviation = 0.0_f64;
    let mut energy_sum = 0.0_f64;
    let mut total_violations = 0_usize;
    let mut smoothness_sum = 0.0_f64;
    let mut recovery_sum = 0.0_f64;

    for scenario in &req.scenarios {
        reject_non_finite(scenario.duration, "scenario.duration")?;
        reject_non_finite(scenario.sample_time, "scenario.sampleTime")?;
        reject_non_finite(scenario.initial_roll, "scenario.initialRoll")?;
        if !(0.05..=1.0).contains(&scenario.sample_time) || scenario.duration <= 0.0 {
            return Err("隐藏场景时间参数无效。".into());
        }

        let overrides = Some(EnvironmentOverrides {
            wind_speed_mps: scenario.wind_speed_mps,
            current_speed_mps: scenario.current_speed_mps,
            wave: scenario.wave_hs_m.map(|hs_m| WaveCondition {
                hs_m,
                tp_s: scenario.wave_tp_s.unwrap_or(9.0),
                direction_to_deg: 270.0,
                water_depth_m: 120.0,
            }),
            ..Default::default()
        });
        let fin_failure = scenario
            .fin_failure_time_s
            .zip(scenario.failed_fin_index);
        let mut session = adapter.build_session(
            parse_env_preset(scenario.environment_preset.as_deref()),
            overrides,
            scenario.initial_roll,
            scenario.seed.unwrap_or(20261106),
            fin_failure,
        )?;

        let steps = (scenario.duration / scenario.sample_time).floor() as usize;
        let control_limit = (req.controller.energy_budget / 2.0)
            .min(scenario.control_limit)
            .max(0.5);
        let mut abs_err_sum = 0.0_f64;
        let mut max_dev = 0.0_f64;
        let mut energy = 0.0_f64;
        let mut ctrl_delta = 0.0_f64;
        let mut prev_ctrl = 0.0_f64;
        let mut violations = 0_usize;
        let mut final_abs = 0.0_f64;

        for idx in 0..=steps {
            let (roll_rad, roll_rate) = session.roll_state();
            let raw = -req.controller.controller_gain * roll_rad
                - req.controller.damping_compensation * roll_rate;
            let control = raw.clamp(-control_limit, control_limit);
            let abs_roll = roll_rad.abs();

            abs_err_sum += abs_roll;
            max_dev = max_dev.max(abs_roll);
            final_abs = abs_roll;
            energy += control * control * scenario.sample_time;
            ctrl_delta += (control - prev_ctrl).abs();
            prev_ctrl = control;

            if abs_roll > scenario.roll_limit || raw.abs() > scenario.control_limit * 1.15 {
                violations += 1;
            }

            if idx < steps {
                let input = apply_fin_command(&session, control, full_scale_u);
                advance_sample(&mut session, scenario.sample_time, input)?;
            }
        }

        let count = (steps + 1) as f64;
        let sc_tracking = abs_err_sum / count;
        let sc_smoothness = (1.0 - ctrl_delta / (count * 2.0).max(1.0)).clamp(0.0, 1.0);
        let sc_recovery = (1.0 - final_abs / max_dev.max(0.1)).clamp(0.0, 1.0);

        tracking_sum += sc_tracking;
        worst_deviation = worst_deviation.max(max_dev);
        energy_sum += energy;
        total_violations += violations;
        smoothness_sum += sc_smoothness;
        recovery_sum += sc_recovery;
    }

    let n = req.scenarios.len() as f64;
    let tracking_error = tracking_sum / n;
    let control_energy = energy_sum / n;
    let smoothness = smoothness_sum / n;
    let disturbance_recovery = recovery_sum / n;
    let experiment_coverage = (req.controller.experiment_count as f64 / 8.0).clamp(0.0, 1.0);
    let scenario_fit = (1.0
        - tracking_error * 0.7
        - worst_deviation * 0.12
        - total_violations as f64 * 0.04)
        .clamp(0.0, 1.0);
    let identification_fit = 0.35 * experiment_coverage + 0.65 * scenario_fit;

    serde_json::to_string(&json!({
        "modelVersion": SIXDOF_ARENA_BLACKBOX_MODEL_VERSION,
        "vesselId": adapter.vessel_id(),
        "scenarioSetId": req.scenario_set_id,
        "scenarioCount": req.scenarios.len(),
        "metrics": {
            "trackingError": round3(tracking_error)?,
            "worstCaseDeviation": round3(worst_deviation)?,
            "controlEnergy": round3(control_energy)?,
            "constraintViolations": total_violations,
            "identificationFit": round3(identification_fit)?,
            "disturbanceRecovery": round3(disturbance_recovery)?,
            "smoothness": round3(smoothness)?,
        }
    }))
    .map_err(|e| e.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn resolves_only_cruise_adora_and_rejects_unregistered_vessels() {
        assert_eq!(
            resolve_vessel_adapter(Some("cruise-adora"))
                .unwrap()
                .vessel_id(),
            "cruise-adora"
        );
        assert!(resolve_vessel_adapter(Some("destroyer-055")).is_err());
    }

    #[test]
    fn sixdof_experiment_and_preview_run_deterministically_and_fin_control_reduces_roll() {
        let exp_req = json!({
            "modelId": "arena_blackbox_experiment",
            "vesselId": "cruise-adora",
            "signalType": "step",
            "amplitude": 0.8,
            "duration": 8.0,
            "sampleTime": 0.2,
            "seed": 42
        });
        let r1: Value = serde_json::from_str(&compute_arena_blackbox_experiment(&exp_req).unwrap()).unwrap();
        let r2: Value = serde_json::from_str(&compute_arena_blackbox_experiment(&exp_req).unwrap()).unwrap();
        assert_eq!(r1, r2);
        assert_eq!(r1["modelVersion"], SIXDOF_ARENA_BLACKBOX_MODEL_VERSION);
        assert!(r1["summary"]["peakOutput"].as_f64().unwrap() > 0.001);

        let uncontrolled: Value = serde_json::from_str(
            &compute_arena_cruise_roll_preview(&json!({
                "modelId": "arena_cruise_roll_preview",
                "taskId": "task-cruise-roll-blackbox-identification",
                "datasetHash": "arena-blackbox-dataset-test",
                "identificationModelId": "model-test",
                "controllerHash": "ctrl-zero",
                "controllerGain": 0.0,
                "dampingCompensation": 0.0,
                "energyBudget": 12.0,
                "initialRoll": 0.16,
                "sampleTime": 0.2,
                "steps": 45,
                "modelRelation": "surrogate"
            }))
            .unwrap(),
        )
        .unwrap();

        let controlled: Value = serde_json::from_str(
            &compute_arena_cruise_roll_preview(&json!({
                "modelId": "arena_cruise_roll_preview",
                "taskId": "task-cruise-roll-blackbox-identification",
                "datasetHash": "arena-blackbox-dataset-test",
                "identificationModelId": "model-test",
                "controllerHash": "ctrl-pd",
                "controllerGain": 3.5,
                "dampingCompensation": 2.2,
                "energyBudget": 12.0,
                "initialRoll": 0.16,
                "sampleTime": 0.2,
                "steps": 45,
                "modelRelation": "surrogate"
            }))
            .unwrap(),
        )
        .unwrap();

        assert!(
            controlled["summary"]["trackingError"].as_f64().unwrap()
                <= uncontrolled["summary"]["trackingError"].as_f64().unwrap(),
            "expected controlled roll trackingError ({}) <= uncontrolled ({})",
            controlled["summary"]["trackingError"],
            uncontrolled["summary"]["trackingError"]
        );
    }

    #[test]
    fn sixdof_official_eval_runs_hidden_scenarios_quickly_and_returns_aggregate_metrics() {
        let eval_req = json!({
            "modelId": "arena_blackbox_official_eval",
            "vesselId": "cruise-adora",
            "scenarioSetId": "cruise-roll-hidden-official-v2",
            "scenarios": [
                {
                    "id": "h1",
                    "duration": 10.0,
                    "sampleTime": 0.2,
                    "initialRoll": 0.12,
                    "environmentPreset": "V1",
                    "waveHsM": 1.6,
                    "waveTpS": 8.5,
                    "seed": 101,
                    "rollLimit": 0.75,
                    "controlLimit": 5.0
                },
                {
                    "id": "h2",
                    "duration": 10.0,
                    "sampleTime": 0.2,
                    "initialRoll": -0.15,
                    "environmentPreset": "E1",
                    "waveHsM": 2.2,
                    "waveTpS": 9.5,
                    "windSpeedMps": 10.0,
                    "currentSpeedMps": 0.4,
                    "seed": 202,
                    "rollLimit": 0.75,
                    "controlLimit": 4.8
                }
            ],
            "controller": {
                "experimentCount": 6,
                "controllerGain": 2.4,
                "dampingCompensation": 1.2,
                "energyBudget": 14.0
            }
        });
        let started = std::time::Instant::now();
        let res: Value =
            serde_json::from_str(&compute_arena_blackbox_official_eval(&eval_req).unwrap()).unwrap();
        let elapsed_ms = started.elapsed().as_millis();
        let max_ms = if cfg!(debug_assertions) { 35_000 } else { 2_000 };
        assert!(elapsed_ms < max_ms, "official eval took {elapsed_ms}ms");
        assert_eq!(res["scenarioSetId"], "cruise-roll-hidden-official-v2");
        assert_eq!(res["metrics"]["constraintViolations"], 0);
        assert!(res["metrics"]["trackingError"].as_f64().unwrap() < 0.25);
        assert!(res["metrics"]["controlEnergy"].as_f64().unwrap() > 0.0);

        let baseline_preview: Value = serde_json::from_str(
            &compute_arena_cruise_roll_preview(&json!({
                "modelId": "arena_cruise_roll_preview",
                "taskId": "task-cruise-roll-blackbox-identification",
                "datasetHash": "arena-blackbox-dataset-preview123456",
                "identificationModelId": "arena-identification-preview12345",
                "controllerHash": "artifact-preview",
                "controllerGain": 1.6,
                "dampingCompensation": 0.72,
                "energyBudget": 12.0,
                "initialRoll": 0.2,
                "sampleTime": 0.2,
                "steps": 61,
                "modelRelation": "surrogate"
            }))
            .unwrap(),
        )
        .unwrap();
        println!("BASELINE_PREVIEW_SUMMARY={}", baseline_preview["summary"]);
        assert_eq!(baseline_preview["trace"].as_array().unwrap().len(), 61);
    }
}
