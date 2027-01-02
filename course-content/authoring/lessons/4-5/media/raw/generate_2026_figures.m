% generate_2026_figures.m — Unit 4-5 实用 PID 控制、经典整定、工程失配边界与选型决策（2026 重构版）
% 覆盖：实用 PID 三道防护（不完全微分/微分先行/幅值受限积分过度累积对比）、Z-N1/Z-N2、频域解析 PID（理想 vs N=10 滤波复核）、
% 根轨迹 PID、同一滤波 PID 在结构化参数漂移 + 一阶寄生惯性 + 纯延时下的裕度与阶跃退化验证。

if exist('OCTAVE_VERSION', 'builtin')
  pkg load control;
end
format long g;
s = tf('s');

printf('=== 4-5 Practical PID, Classical Tuning & Engineering Mismatch Verification ===\n');

%% 1. Z-N 第一公式 (KP-161) 与 第二公式 (KP-162)
P1 = 1 / ((2*s + 1)*(s + 1)*(0.5*s + 1));
t_fine = (0:0.0001:8)';
y1_f = step(P1, t_fine);
dy1_f = diff(y1_f) ./ diff(t_fine);
[Rmax, idx] = max(dy1_f);
t_inf = t_fine(idx); y_inf = y1_f(idx);
tau_zn = t_inf - y_inf / Rmax;
T_zn = 1 / Rmax;
Kp1 = 1.2 * T_zn / tau_zn; Ti1 = 2 * tau_zn; Td1 = 0.5 * tau_zn;
C_zn1 = Kp1 * (1 + 1/(Ti1*s) + (Td1*s)/(1 + Td1*s/10));
t_s = (0:0.001:25)';
y_zn1 = step(feedback(C_zn1 * P1, 1), t_s);
printf('ZN1 (P1): t_inf=%.4f y_inf=%.4f Rmax=%.6f tau=%.6f T=%.6f\n', t_inf, y_inf, Rmax, tau_zn, T_zn);
printf('  P: Kp=%.4f | PI: Kp=%.4f Ti=%.4f | PID: Kp=%.4f Ti=%.4f Td=%.4f OS(N=10)=%.2f%%\n', ...
       T_zn/tau_zn, 0.9*T_zn/tau_zn, tau_zn/0.3, Kp1, Ti1, Td1, (max(y_zn1)-1)*100);

P2 = 1 / (s + 1)^3;
Ku2 = 8.0; Tu2 = 2*pi/sqrt(3);
Kp2 = 0.6 * Ku2; Ti2 = 0.5 * Tu2; Td2 = 0.125 * Tu2;
C_zn2 = Kp2 * (1 + 1/(Ti2*s) + (Td2*s)/(1 + Td2*s/10));
y_zn2 = step(feedback(C_zn2 * P2, 1), t_s);
printf('ZN2 (P2): Ku=%.1f Tu=%.4f | P=%.4f | PI=(%.4f, %.4f) | PID=(%.4f, %.4f, %.4f) OS(N=10)=%.2f%%\n', ...
       Ku2, Tu2, 0.5*Ku2, 0.45*Ku2, Tu2/1.2, Kp2, Ti2, Td2, (max(y_zn2)-1)*100);

%% 2. 频域相角裕度 PID 解析设计 (KP-163) — 理想 vs 实际滤波 N=10 复核 + 微分先行控制量
P3 = 1 / (s*(s + 1)*(0.5*s + 1));
P3_j2 = 1 / (2i*(1 + 2i)*(1 + 1i));
C_j2 = exp(-1i*130*pi/180) / P3_j2;
Kp3 = real(C_j2); im3 = imag(C_j2);
Kd3 = (im3/2 + sqrt((im3/2)^2 + Kp3^2/4)) / 2;
Ki3 = Kp3^2 / (4*Kd3);
Ti3 = Kp3 / Ki3; Td3 = Kd3 / Kp3;
N_f = 10.0; Tf3 = Td3 / N_f;

C3_ideal = Kp3 + Ki3/s + Kd3*s;
C3_filt  = Kp3 + Ki3/s + (Kd3*s)/(Tf3*s + 1);
[gm_id, pm_id, ~, wc_id] = margin(C3_ideal * P3);
[gm_f,  pm_f,  ~, wc_f]  = margin(C3_filt * P3);
w_ms = logspace(-2, 2.5, 4000);
Ms_id = max(abs(squeeze(freqresp(1 / (1 + C3_ideal * P3), w_ms))));
Ms_f  = max(abs(squeeze(freqresp(1 / (1 + C3_filt * P3), w_ms))));

t_u = (0:0.002:10)';
u_err = step(feedback(C3_filt, P3), t_u);
C3_pi = Kp3 + Ki3/s;
H3_dy = C3_pi + (Kd3*s)/(Tf3*s + 1);
u_dy  = step(C3_pi / (1 + H3_dy * P3), t_u);
y_err = step(feedback(C3_filt * P3, 1), t_u);
y_dy  = step((C3_pi * P3) / (1 + H3_dy * P3), t_u);
printf('FreqPID (P3): Kp=%.4f Ki=%.4f Kd=%.4f (Ti=%.4f Td=%.4f Tf=%.5f)\n', Kp3, Ki3, Kd3, Ti3, Td3, Tf3);
printf('  Ideal: wc=%.4f pm=%.2f deg Kg=%.2f dB Ms=%.3f\n', wc_id, pm_id, 20*log10(gm_id), Ms_id);
printf('  Filt(N=10): wc=%.4f pm=%.2f deg Kg=%.2f dB Ms=%.3f | OS_err=%.2f%% OS_dy=%.2f%%\n', ...
       wc_f, pm_f, 20*log10(gm_f), Ms_f, (max(y_err)-1)*100, (max(y_dy)-1)*100);
printf('  u(0+): err_N10=%.4f, dy=%.4f (pk=%.4f)\n', u_err(1), u_dy(1), max(u_dy));

%% 3. 根轨迹主导极点 PID (KP-164 deepdive)
P4 = 1 / (s^2 + 7*s + 7);
C4 = (s + 3)*(s + 4) / s;
y4 = step(feedback(C4 * P4, 1), t_s);
printf('RootLocusPID (P4): OS=%.2f%%, ts(2%%)=%.4f s\n', (max(y4)-1)*100, t_s(find(abs(y4-1)>0.02, 1, 'last')));

%% 4. 贯穿失配案例 (KP-276): 同一滤波 PID (C3_filt) 遭遇参数漂移 + 一阶寄生惯性 + 纯延时
% 工况 1: 参数漂移 K=+30%, T1=+30%
P3_drift = 1.3 / (s*(1.3*s + 1)*(0.5*s + 1));
[gm_d1, pm_d1, ~, wc_d1] = margin(C3_filt * P3_drift);
Ms_d1 = max(abs(squeeze(freqresp(1 / (1 + C3_filt * P3_drift), w_ms))));
y_d1 = step((C3_pi * P3_drift) / (1 + H3_dy * P3_drift), t_u);

% 工况 2: 参数漂移 + 一阶寄生惯性 Ta=0.15 s (附加相角 -atan(w*Ta))
Ta = 0.15;
P3_par = P3_drift / (Ta*s + 1);
[gm_d2, pm_d2, ~, wc_d2] = margin(C3_filt * P3_par);
Ms_d2 = max(abs(squeeze(freqresp(1 / (1 + C3_filt * P3_par), w_ms))));
y_d2 = step((C3_pi * P3_par) / (1 + H3_dy * P3_par), t_u);

% 工况 3: 参数漂移 + 寄生惯性 Ta=0.15 s + 纯延时 tau_d=0.15 s (附加相角 -w*tau_d)
% 纯延时不改变开环幅值，故截止频率严格等于阶段二 wc_d2，连续求根获取精确相角/幅值裕度
tau_d = 0.15;
wc_d3 = wc_d2;
delay_lag_deg = wc_d3 * tau_d * 180 / pi;
pm_d3 = pm_d2 - delay_lag_deg;
L_par_fn = @(w) squeeze(freqresp(C3_filt * P3_par, w));
ph_del_fn = @(w) (unwrap([angle(L_par_fn(0.2)), angle(L_par_fn(w))])(end) * 180 / pi) - w * tau_d * 180 / pi;
% 使用连续多点相位展开后精准 fzero 求相位穿越频率 wg_d3
w_scan = linspace(0.2, 5.0, 2000);
L_scan = squeeze(freqresp(C3_filt * P3_par, w_scan)) .* exp(-1i * w_scan(:) * tau_d);
ph_scan = unwrap(angle(L_scan)) * 180 / pi;
while ph_scan(1) > -45, ph_scan = ph_scan - 360; end
idx_br = find(ph_scan <= -180, 1, 'first');
wg_d3 = fzero(@(w) interp1(w_scan, ph_scan, w, 'pchip') + 180, [w_scan(idx_br-1), w_scan(idx_br)]);
% 精确复频率相位函数二次精修 wg_d3
ph_exact = @(w) (angle( (Kp3 + Ki3/(1i*w) + (Kd3*1i*w)/(Tf3*1i*w + 1)) * (1.3 / (1i*w*(1.3i*w + 1)*(0.5i*w + 1)*(Ta*1i*w + 1))) ) ...
                 - 2*pi*(w > 0.5) - w*tau_d) * 180 / pi;
% 直接用 atan2 无歧义累计求精
ph_unamb = @(w) (angle(Kp3 + Ki3/(1i*w) + (Kd3*1i*w)/(Tf3*1i*w + 1))*180/pi ...
                 - 90 - atand(1.3*w) - atand(0.5*w) - atand(Ta*w) - w*tau_d*180/pi);
wg_d3 = fzero(@(w) ph_unamb(w) + 180, wg_d3);
kg_d3 = -20*log10(abs(L_par_fn(wg_d3)));
printf('Mismatch 1 (Drift +30%% K,T): wc=%.6f pm=%.4f deg Kg=%.2f dB Ms=%.4f OS_dy=%.2f%%\n', ...
       wc_d1, pm_d1, 20*log10(gm_d1), Ms_d1, (max(y_d1)-1)*100);
printf('Mismatch 2 (+Parasitic Ta=0.15s): wc=%.6f pm=%.4f deg Kg=%.2f dB Ms=%.4f OS_dy=%.2f%% (lag at wc=%.4f deg)\n', ...
       wc_d2, pm_d2, 20*log10(gm_d2), Ms_d2, (max(y_d2)-1)*100, atand(wc_d2 * Ta));
printf('Mismatch 3 (+Delay tau=0.15s): wc=%.6f wg=%.6f pm=%.4f deg Kg=%.4f dB (delay lag at wc=%.4f deg)\n', ...
       wc_d3, wg_d3, pm_d3, kg_d3, delay_lag_deg);
% Exact time-domain verification for Mismatch 3 via RK4 with exact 75-step delay buffer (dt=0.002 -> 0.150 s)
dt_m = 0.002; N_m = round(10 / dt_m); d_steps = round(tau_d / dt_m);
[Ap, Bp, Cp, ~] = ssdata(ss(P3_par));
xp = zeros(size(Ap, 1), 1);
u_buf = zeros(d_steps, 1); % 长度严格为 d_steps=75，保证实际延时恰为 75*0.002 = 0.150 s
int_e = 0.0; xf = 0.0;
y_d3_arr = zeros(N_m + 1, 1);
for k = 1:N_m
  y_now = Cp * xp;
  y_d3_arr(k) = y_now;
  e_now = 1.0 - y_now;
  u_now = Kp3 * e_now + Ki3 * int_e - (Kd3 / Tf3) * (y_now - xf);
  u_del = u_buf(end);
  u_buf = [u_now; u_buf(1:end-1)];
  k1 = Ap * xp + Bp * u_del;
  k2 = Ap * (xp + 0.5*dt_m*k1) + Bp * u_del;
  k3 = Ap * (xp + 0.5*dt_m*k2) + Bp * u_del;
  k4 = Ap * (xp + dt_m*k3) + Bp * u_del;
  xp = xp + (dt_m/6)*(k1 + 2*k2 + 2*k3 + k4);
  int_e = int_e + dt_m * e_now;
  xf = xf + dt_m * (y_now - xf) / Tf3;
end
y_d3_arr(end) = Cp * xp;
n_6s = round(6 / dt_m) + 1;
rmse_d2_6s  = sqrt(mean((y_d2(1:n_6s) - y_dy(1:n_6s)).^2));
rmse_d2_10s = sqrt(mean((y_d2 - y_dy).^2));
printf('Mismatch 3 time-domain (0.150s exact): 10s-window OS_dy=%.2f%% | RMSE_d2(6s)=%.4f, RMSE_d2(10s)=%.4f\n', ...
       (max(y_d3_arr)-1)*100, rmse_d2_6s, rmse_d2_10s);

%% 5. 执行器幅值受限下积分过度累积对比（|u| <= 0.8，25 s 充分观察窗防截断假收敛）
[Ap3, Bp3, Cp3, ~] = ssdata(ss(P3));
u_lim = 0.8;
N_aw = round(25 / dt_m);
for mode = 1:2
  xp = zeros(size(Ap3,1), 1); int_e = 0.0; xf = 0.0;
  y_aw = zeros(N_aw + 1, 1);
  for k = 1:N_aw
    y_now = Cp3 * xp; y_aw(k) = y_now;
    e_now = 1.0 - y_now;
    u_raw = Kp3 * e_now + Ki3 * int_e - (Kd3 / Tf3) * (y_now - xf);
    u_act = max(-u_lim, min(u_lim, u_raw));
    k1 = Ap3 * xp + Bp3 * u_act;
    k2 = Ap3 * (xp + 0.5*dt_m*k1) + Bp3 * u_act;
    k3 = Ap3 * (xp + 0.5*dt_m*k2) + Bp3 * u_act;
    k4 = Ap3 * (xp + dt_m*k3) + Bp3 * u_act;
    xp = xp + (dt_m/6)*(k1 + 2*k2 + 2*k3 + k4);
    if mode == 1
      int_e = int_e + dt_m * e_now; % 无停积防护
    else
      if ~(abs(u_raw) > u_lim && (e_now * u_raw > 0))
        int_e = int_e + dt_m * e_now; % 条件遇限停积
      end
    end
    xf = xf + dt_m * (y_now - xf) / Tf3;
  end
  y_aw(end) = Cp3 * xp;
  idx_set = find(abs(y_aw - 1.0) > 0.02, 1, 'last');
  if isempty(idx_set) || idx_set >= length(y_aw)
    ts_val = NaN;
  else
    ts_val = idx_set * dt_m;
  end
  assert(~isnan(ts_val), sprintf('Actuator limit mode=%d did not settle within 25 s!', mode));
  printf('Actuator limit |u|<=%.1f mode=%d: OS=%.2f%%, ts(2%%)=%.3f s\n', u_lim, mode, (max(y_aw)-1)*100, ts_val);
end

printf('=== 4-5 Verification PASSED ===\n');
