use serde::{Deserialize, Serialize};

#[derive(Debug, Deserialize, Serialize, Clone, Copy, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub(crate) enum StaticShipCruiseMode {
    OpenLoopFixed,
    PropNegative,
    FfDisturbance,
    TargetFfPlusFb,
    DistFfPlusFb,
}

impl Default for StaticShipCruiseMode {
    fn default() -> Self {
        Self::PropNegative
    }
}

fn default_target_speed() -> f64 {
    10.0
}

fn default_coeff_a() -> f64 {
    2.0
}

fn default_feedback_gain() -> f64 {
    9.5
}

fn default_wind_drop_limit() -> f64 {
    0.1
}

fn default_noise_du_limit() -> f64 {
    1.2
}

#[derive(Debug, Deserialize, Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub(crate) struct StaticShipCruiseRequest {
    #[serde(default)]
    pub mode: StaticShipCruiseMode,
    #[serde(default = "default_target_speed")]
    pub target_speed_knots: f64,
    #[serde(default = "default_coeff_a")]
    pub nominal_coeff_a: f64,
    #[serde(default = "default_coeff_a")]
    pub actual_coeff_a: f64,
    #[serde(default)]
    pub wind_disturbance_d: f64,
    #[serde(default)]
    pub measured_disturbance_d_hat: Option<f64>,
    #[serde(default = "default_feedback_gain")]
    pub feedback_gain_k: f64,
    #[serde(default)]
    pub noise_step_dn: f64,
    #[serde(default)]
    pub constant_bias_n: f64,
    #[serde(default = "default_wind_drop_limit")]
    pub wind_drop_limit: f64,
    #[serde(default = "default_noise_du_limit")]
    pub noise_du_limit: f64,
}

#[derive(Debug, Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub(crate) struct StaticShipComparisonEntry {
    pub mode: StaticShipCruiseMode,
    pub calm_steady_speed: f64,
    pub wind_steady_speed: f64,
    pub actual_steady_speed: f64,
    pub wind_extra_drop: f64,
    pub noise_abs_delta_u: f64,
}

#[derive(Debug, Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub(crate) struct StaticShipCruiseResult {
    pub mode: StaticShipCruiseMode,
    pub base_feedforward_u0: f64,
    pub calm_steady_speed: f64,
    pub wind_steady_speed: f64,
    pub actual_steady_speed: f64,
    pub steady_control_u: f64,
    pub wind_extra_drop: f64,
    pub total_target_error: f64,
    pub noise_instant_delta_u: f64,
    pub noise_abs_delta_u: f64,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub bias_steady_speed: Option<f64>,
    pub wind_constraint_met: bool,
    pub noise_constraint_met: bool,
    pub both_constraints_met: bool,
    pub single_k_conflict_exists: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub min_k_for_wind: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub max_k_for_noise: Option<f64>,
    pub comparison_bars: Vec<StaticShipComparisonEntry>,
}

fn sanitize(value: f64, fallback: f64) -> f64 {
    if value.is_finite() {
        value
    } else {
        fallback
    }
}

fn solve_steady_state(
    mode: StaticShipCruiseMode,
    r: f64,
    u0: f64,
    a: f64,
    d: f64,
    d_hat: f64,
    k: f64,
    bias_n: f64,
) -> (f64, f64) {
    match mode {
        StaticShipCruiseMode::OpenLoopFixed => {
            let u = u0;
            let y = a * (u + d);
            (y, u)
        }
        StaticShipCruiseMode::PropNegative => {
            // Explicit K = 0 boundary: u = 0, not u0.
            let y = (a * (k * (r - bias_n) + d)) / (1.0 + a * k);
            let u = k * (r - (y + bias_n));
            (y, u)
        }
        StaticShipCruiseMode::FfDisturbance => {
            let u = u0 - d_hat;
            let y = a * (u + d);
            (y, u)
        }
        StaticShipCruiseMode::TargetFfPlusFb => {
            let y = (a * (u0 + k * (r - bias_n) + d)) / (1.0 + a * k);
            let u = u0 + k * (r - (y + bias_n));
            (y, u)
        }
        StaticShipCruiseMode::DistFfPlusFb => {
            let y = (a * (u0 - d_hat + k * (r - bias_n) + d)) / (1.0 + a * k);
            let u = u0 - d_hat + k * (r - (y + bias_n));
            (y, u)
        }
    }
}

fn instant_noise_delta_u(mode: StaticShipCruiseMode, k: f64, dn: f64) -> f64 {
    match mode {
        StaticShipCruiseMode::OpenLoopFixed | StaticShipCruiseMode::FfDisturbance => 0.0,
        StaticShipCruiseMode::PropNegative
        | StaticShipCruiseMode::TargetFfPlusFb
        | StaticShipCruiseMode::DistFfPlusFb => -k * dn,
    }
}

pub(crate) fn evaluate_static_ship_cruise(
    request: &StaticShipCruiseRequest,
) -> StaticShipCruiseResult {
    let r = sanitize(request.target_speed_knots, 10.0);
    let a_nom = sanitize(request.nominal_coeff_a, 2.0).clamp(0.1, 20.0);
    let a_act = sanitize(request.actual_coeff_a, a_nom).clamp(0.1, 20.0);
    let d = sanitize(request.wind_disturbance_d, 0.0).clamp(-10.0, 10.0);
    let d_hat = sanitize(request.measured_disturbance_d_hat.unwrap_or(d), d).clamp(-10.0, 10.0);
    let k = sanitize(request.feedback_gain_k, 9.5).clamp(0.0, 20.0);
    let dn = sanitize(request.noise_step_dn, 0.0).clamp(-5.0, 5.0);
    let bias_n = sanitize(request.constant_bias_n, 0.0).clamp(-5.0, 5.0);
    let wind_drop_limit = sanitize(request.wind_drop_limit, 0.1).max(1e-6);
    let noise_du_limit = sanitize(request.noise_du_limit, 1.2).max(1e-6);

    let u0 = r / a_nom;
    let d_wind_ref = if d.abs() > 1e-12 { d } else { -1.0 };
    let d_hat_wind_ref = if d.abs() > 1e-12 { d_hat } else { d_wind_ref };

    let (calm_steady_speed, _) =
        solve_steady_state(request.mode, r, u0, a_nom, 0.0, 0.0, k, 0.0);
    let (wind_steady_speed, _) = solve_steady_state(
        request.mode,
        r,
        u0,
        a_nom,
        d_wind_ref,
        d_hat_wind_ref,
        k,
        0.0,
    );
    let (actual_steady_speed, steady_control_u) =
        solve_steady_state(request.mode, r, u0, a_act, d, d_hat, k, 0.0);

    let wind_extra_drop = (calm_steady_speed - wind_steady_speed).max(0.0);
    let total_target_error = r - actual_steady_speed;
    let noise_instant_delta_u = instant_noise_delta_u(request.mode, k, dn);
    let noise_abs_delta_u = noise_instant_delta_u.abs();

    let bias_steady_speed = if bias_n.abs() > 1e-12 {
        Some(solve_steady_state(request.mode, r, u0, a_act, d, d_hat, k, bias_n).0)
    } else {
        None
    };

    let wind_constraint_met = wind_extra_drop <= wind_drop_limit + 1e-9;
    let noise_constraint_met = noise_abs_delta_u <= noise_du_limit + 1e-9;
    let both_constraints_met = wind_constraint_met && noise_constraint_met;

    let min_k_for_wind = if d_wind_ref.abs() > 1e-12 {
        let req = (a_nom * d_wind_ref.abs()) / wind_drop_limit;
        Some(((req - 1.0) / a_nom).max(0.0))
    } else {
        None
    };
    let dn_ref = if dn.abs() > 1e-12 { dn.abs() } else { 0.2 };
    let max_k_for_noise = Some((noise_du_limit / dn_ref).max(0.0));
    let single_k_conflict_exists = matches!(
        (min_k_for_wind, max_k_for_noise),
        (Some(kw), Some(kn)) if kw > kn + 1e-9
    );

    let all_modes = [
        StaticShipCruiseMode::OpenLoopFixed,
        StaticShipCruiseMode::PropNegative,
        StaticShipCruiseMode::FfDisturbance,
        StaticShipCruiseMode::TargetFfPlusFb,
        StaticShipCruiseMode::DistFfPlusFb,
    ];
    let comparison_bars = all_modes
        .iter()
        .map(|&m| {
            let (calm_y, _) = solve_steady_state(m, r, u0, a_nom, 0.0, 0.0, k, 0.0);
            let (wind_y, _) =
                solve_steady_state(m, r, u0, a_nom, d_wind_ref, d_hat_wind_ref, k, 0.0);
            let (act_y, _) = solve_steady_state(m, r, u0, a_act, d, d_hat, k, 0.0);
            StaticShipComparisonEntry {
                mode: m,
                calm_steady_speed: calm_y,
                wind_steady_speed: wind_y,
                actual_steady_speed: act_y,
                wind_extra_drop: (calm_y - wind_y).max(0.0),
                noise_abs_delta_u: instant_noise_delta_u(m, k, dn).abs(),
            }
        })
        .collect();

    StaticShipCruiseResult {
        mode: request.mode,
        base_feedforward_u0: u0,
        calm_steady_speed,
        wind_steady_speed,
        actual_steady_speed,
        steady_control_u,
        wind_extra_drop,
        total_target_error,
        noise_instant_delta_u,
        noise_abs_delta_u,
        bias_steady_speed,
        wind_constraint_met,
        noise_constraint_met,
        both_constraints_met,
        single_k_conflict_exists,
        min_k_for_wind,
        max_k_for_noise,
        comparison_bars,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn req(mode: StaticShipCruiseMode, k: f64) -> StaticShipCruiseRequest {
        StaticShipCruiseRequest {
            mode,
            target_speed_knots: 10.0,
            nominal_coeff_a: 2.0,
            actual_coeff_a: 2.0,
            wind_disturbance_d: -1.0,
            measured_disturbance_d_hat: None,
            feedback_gain_k: k,
            noise_step_dn: 0.2,
            constant_bias_n: 0.0,
            wind_drop_limit: 0.1,
            noise_du_limit: 1.2,
        }
    }

    #[test]
    fn verifies_all_21_lesson_1_1_static_cruise_assertions() {
        let tol = 1e-9;

        // Open-loop fixed u = 5
        let ol = evaluate_static_ship_cruise(&req(StaticShipCruiseMode::OpenLoopFixed, 9.5));
        assert!((ol.calm_steady_speed - 10.0).abs() < tol);
        assert!((ol.wind_steady_speed - 8.0).abs() < tol);
        assert!((ol.wind_extra_drop - 2.0).abs() < tol);
        assert!(ol.noise_abs_delta_u.abs() < tol);

        let mut ol_load = req(StaticShipCruiseMode::OpenLoopFixed, 9.5);
        ol_load.wind_disturbance_d = 0.0;
        ol_load.actual_coeff_a = 1.8;
        assert!((evaluate_static_ship_cruise(&ol_load).actual_steady_speed - 9.0).abs() < tol);

        // Pure proportional K = 4.5
        let p1 = evaluate_static_ship_cruise(&req(StaticShipCruiseMode::PropNegative, 4.5));
        assert!((p1.calm_steady_speed - 9.0).abs() < tol);
        assert!((p1.wind_steady_speed - 8.8).abs() < tol);
        assert!((p1.wind_extra_drop - 0.2).abs() < tol);
        assert!((p1.noise_abs_delta_u - 0.9).abs() < tol);

        // Pure proportional K = 9.5 + constant bias 0.2 -> 9.31
        let mut p2_req = req(StaticShipCruiseMode::PropNegative, 9.5);
        p2_req.wind_disturbance_d = 0.0;
        p2_req.constant_bias_n = 0.2;
        let p2 = evaluate_static_ship_cruise(&p2_req);
        assert!((p2.calm_steady_speed - 9.5).abs() < tol);
        assert!((p2.wind_steady_speed - 9.4).abs() < tol);
        assert!((p2.wind_extra_drop - 0.1).abs() < tol);
        assert!((p2.noise_abs_delta_u - 1.9).abs() < tol);
        assert!((p2.bias_steady_speed.unwrap() - 9.31).abs() < tol);
        assert!(p2.wind_constraint_met);
        assert!(!p2.noise_constraint_met);
        assert!(p2.single_k_conflict_exists);
        assert!((p2.min_k_for_wind.unwrap() - 9.5).abs() < tol);
        assert!((p2.max_k_for_noise.unwrap() - 6.0).abs() < tol);

        // Disturbance feedforward accurate vs stale wind-stopped overshoot (12.0 & 10.8)
        let ff = evaluate_static_ship_cruise(&req(StaticShipCruiseMode::FfDisturbance, 0.0));
        assert!((ff.wind_steady_speed - 10.0).abs() < tol);
        assert!(ff.noise_abs_delta_u.abs() < tol);

        let mut ff_stale = req(StaticShipCruiseMode::FfDisturbance, 0.0);
        ff_stale.wind_disturbance_d = 0.0;
        ff_stale.measured_disturbance_d_hat = Some(-1.0);
        assert!((evaluate_static_ship_cruise(&ff_stale).actual_steady_speed - 12.0).abs() < tol);
        ff_stale.actual_coeff_a = 1.8;
        assert!((evaluate_static_ship_cruise(&ff_stale).actual_steady_speed - 10.8).abs() < tol);

        // Target feedforward + negative feedback (K = 9.5)
        let comp = evaluate_static_ship_cruise(&req(StaticShipCruiseMode::TargetFfPlusFb, 9.5));
        assert!((comp.calm_steady_speed - 10.0).abs() < tol);
        assert!((comp.wind_steady_speed - 9.9).abs() < tol);
        assert!((comp.wind_extra_drop - 0.1).abs() < tol);
        assert!((comp.noise_abs_delta_u - 1.9).abs() < tol);
        assert!(!comp.both_constraints_met);

        let mut comp_load = req(StaticShipCruiseMode::TargetFfPlusFb, 9.5);
        comp_load.wind_disturbance_d = 0.0;
        comp_load.actual_coeff_a = 1.8;
        assert!(
            (evaluate_static_ship_cruise(&comp_load).actual_steady_speed - (180.0 / 18.1)).abs()
                < tol
        );

        // Disturbance feedforward + mild negative feedback (K = 5.0 <= 6.0) meets BOTH constraints
        let dist_comp = evaluate_static_ship_cruise(&req(StaticShipCruiseMode::DistFfPlusFb, 5.0));
        assert!(dist_comp.wind_extra_drop.abs() < tol);
        assert!((dist_comp.noise_abs_delta_u - 1.0).abs() < tol);
        assert!(dist_comp.both_constraints_met);

        // Boundary K = 6.0 satisfies noise limit <= 1.2
        let k6 = evaluate_static_ship_cruise(&req(StaticShipCruiseMode::PropNegative, 6.0));
        assert!(k6.noise_constraint_met);

        // Boundary K = 0 in PropNegative gives u = 0, y = a*d = -2.0 (never equals u0 = 5)
        let k0 = evaluate_static_ship_cruise(&req(StaticShipCruiseMode::PropNegative, 0.0));
        assert!(k0.calm_steady_speed.abs() < tol);
        assert!((k0.actual_steady_speed - (-2.0)).abs() < tol);
        assert!(k0.steady_control_u.abs() < tol);
    }
}
