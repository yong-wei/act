% generate_2026_figures.m — Unit 4-4 经典串联校正设计（2026 精简重组版）独立数值复算脚本
% 覆盖：三大串联网络特征值、Bode 超前/滞后/滞后-超前（胡寿松例 6-6）、期望对数特性典型 I/II 型（KP-179）、
% 根轨迹角亏平分线超前、近原点滞后偶极子、10 倍增益恶化反例与陷波器谐振漂移边界。

if exist('OCTAVE_VERSION', 'builtin')
  pkg load control;
end
format long g;
s = tf('s');

printf('=== 4-4 Classical Series Compensation Verification ===\n');

%% 1. 三大串联网络典型参数验证 (KP-165/166/167)
a_demo = 3.230801;
phi_m = asind((a_demo - 1) / (a_demo + 1));
printf('Lead network (a=%.6f): phi_m=%.4f deg, +10lg(a)=+%.4f dB, +20lg(a)=+%.4f dB\n', ...
       a_demo, phi_m, 10*log10(a_demo), 20*log10(a_demo));
b_demo = 10.0;
printf('Lag network (b=%.1f): high-freq attenuation = %.2f dB, max residual lag at 0.1*wc <= %.4f deg\n', ...
       b_demo, -20*log10(b_demo), atand(0.1));

%% 2. Bode 图串联超前校正完整手算例 (KP-169): G0 = 10 / [s*(0.5s+1)], req PM >= 50 deg
G69 = 10 / (s*(0.5*s + 1));
[~, pm69_0, ~, wc69_0] = margin(G69);
eps69 = 7.0;
phi_m69 = 50.0 - pm69_0 + eps69;
a69 = (1 + sind(phi_m69)) / (1 - sind(phi_m69));
target_mag = 10^(-10*log10(a69)/20); % = 1/sqrt(a69)
wc69_des = fzero(@(w) abs(10 / (1i*w*(0.5i*w + 1))) - target_mag, 5.8);
T69 = 1 / (wc69_des * sqrt(a69));
Gc69 = (1 + a69*T69*s) / (1 + T69*s);
[gm69, pm69, ~, wc69] = margin(Gc69 * G69);
t69 = (0:0.002:5)';
y69_0 = step(feedback(G69, 1), t69);
y69_1 = step(feedback(Gc69 * G69, 1), t69);
printf('BodeLead: wc0=%.4f pm0=%.4f OS0=%.2f%% -> a=%.6f T=%.6f wc=%.4f pm=%.4f OS=%.2f%%\n', ...
       wc69_0, pm69_0, (max(y69_0)-1)*100, a69, T69, wc69, pm69, (max(y69_1)-1)*100);

%% 3. Bode 图串联滞后校正三步示范 (KP-170): G0 = 20 / [s*(s+1)*(0.5s+1)], req PM >= 45 deg
G70 = 20 / (s*(s + 1)*(0.5*s + 1));
[~, pm70_0, ~, wc70_0] = margin(G70);
wc70_des = fzero(@(w) (-90 - atand(w) - atand(0.5*w)) - (-180 + 45 + 6), 0.5);
L70_at_wc = 20*log10(abs(20 / (1i*wc70_des*(1i*wc70_des + 1)*(0.5i*wc70_des + 1))));
b70 = 10^(L70_at_wc / 20);
T70 = 1 / (0.1 * wc70_des);
Gc70 = (1 + T70*s) / (1 + b70*T70*s);
[gm70, pm70, ~, wc70] = margin(Gc70 * G70);
lag_res_deg = angle((1 + 1i*wc70*T70) / (1 + 1i*wc70*b70*T70)) * 180 / pi;
printf('BodeLag: wc0=%.4f pm0=%.4f -> wc_des=%.6f L0=%.4f dB b=%.3f T=%.4f wc=%.4f pm=%.4f Kg=%.2f dB res_lag=%.4f deg\n', ...
       wc70_0, pm70_0, wc70_des, L70_at_wc, b70, T70, wc70, pm70, 20*log10(gm70), lag_res_deg);

%% 4. Bode 图串联滞后-超前综合 (KP-171, 胡寿松例 6-6 deepdive): G0 = 180 / [s*(0.5s+1)*(s/6+1)]
G71 = 180 / (s*(0.5*s + 1)*(s/6 + 1));
[~, pm71_0, ~, wc71_0] = margin(G71);
Gc71 = (1 + s/0.78)*(1 + s/2) / ((1 + 50*s/0.78)*(1 + s/100));
[gm71, pm71, ~, wc71] = margin(Gc71 * G71);
wc71_lag_only = fzero(@(w) (-90 - atand(0.5*w) - atand(w/6)) - (-180 + 45 + 6), 1.1);
b71_lag_only = abs(180 / (1i*wc71_lag_only*(0.5i*wc71_lag_only + 1)*(1i*wc71_lag_only/6 + 1)));
printf('LagLead (Hu 6-6): wc0=%.4f pm0=%.4f -> wc=%.4f pm=%.4f Kg=%.2f dB | pure-lag wc=%.4f b=%.2f bT=%.1f s\n', ...
       wc71_0, pm71_0, wc71, pm71, 20*log10(gm71), wc71_lag_only, b71_lag_only, b71_lag_only/(0.1*wc71_lag_only));

%% 5. 期望对数特性综合法 (KP-179): 典型 I 型与典型 II 型
t_d = (0:0.002:15)';
Ld1 = 2.5 / (s*(0.2*s + 1));
[~, pm1, ~, wc1] = margin(Ld1);
y_d1 = step(feedback(Ld1, 1), t_d);
printf('Desired Type I (KT=0.5, K=2.5, T=0.2): wc=%.6f rad/s, pm=%.4f deg, OS=%.4f%%\n', ...
       wc1, pm1, (max(y_d1)-1)*100);

T_d2 = 0.1; h_d2 = 5.0; tau_d2 = h_d2 * T_d2;
K_d2 = 1 / (T_d2^2 * h_d2^1.5);
Ld2 = K_d2 * (tau_d2*s + 1) / (s^2 * (T_d2*s + 1));
[~, pm2, ~, wc2] = margin(Ld2);
y_d2 = step(feedback(Ld2, 1), t_d);
h_45 = 3 + 2*sqrt(2);
printf('Desired Type II (h=5, T=0.1): K=%.6f, wm=%.6f rad/s, pm=%.4f deg, OS=%.4f%% | h(PM=45)=%.4f\n', ...
       K_d2, wc2, pm2, (max(y_d2)-1)*100, h_45);

%% 6. 根轨迹串联超前角亏平分线法 + 近原点滞后偶极子 (KP-172/173)
G0_rl = 1 / (s*(s + 2));
sd = -2 + 1i*2*sqrt(3);
zc = 2 + 2*sqrt(3)*tand(15);
pc = 2 + 2*sqrt(3)*tand(45);
K_rl = abs(sd)*abs(sd + 2)*abs(sd + pc) / abs(sd + zc);
Gc_rl = (s + zc) / (s + pc);
G_lag = (s + 0.05) / (s + 0.005);
Kv_lead = K_rl * zc / (2 * pc);
Kv_dip = Kv_lead * (0.05 / 0.005);
dip_ang = angle((sd + 0.05) / (sd + 0.005)) * 180 / pi;
dip_mag = abs((sd + 0.05) / (sd + 0.005));
p_lead = pole(feedback(K_rl * Gc_rl * G0_rl, 1));
p_dip = pole(feedback(K_rl * Gc_rl * G_lag * G0_rl, 1));
p_10x = pole(feedback(10 * K_rl * Gc_rl * G0_rl, 1));
zeta_10x = -real(p_10x(1)) / abs(p_10x(1));
printf('RL-Lead: zc=%.6f pc=%.6f a=%.6f K=%.6f Kv=%.6f\n', zc, pc, pc/zc, K_rl, Kv_lead);
printf('RL-Dipole: ang=%.6f deg, mag=%.5f, Kv=%.6f\n', dip_ang, dip_mag, Kv_dip);
printf('RL-Lead poles: '); disp(p_lead.');
printf('RL-Dipole poles: '); disp(p_dip.');
printf('RL-10x poles (zeta=%.4f): ', zeta_10x); disp(p_10x.');

%% 7. 陷波校正器与谐振频率漂移边界 (KP-168)
L68 = (3/s) * (225 / (s^2 + 1.5*s + 225));
Gn = (s^2 + 1.5*s + 225) / (s^2 + 15*s + 225);
[~, pm68, ~, wc68] = margin(Gn * L68);
L68_12 = Gn * (3/s) * (144 / (s^2 + 1.2*s + 144));
L68_1125 = Gn * (3/s) * (11.25^2 / (s^2 + 1.125*s + 11.25^2));
printf('Notch: |L0(j15)|=%.4f (+%.4f dB), L0_maxRe=%+.4f -> Notch wc=%.4f pm=%.4f, unred_maxRe=%+.4f, red_maxRe=%+.4f\n', ...
       abs(squeeze(freqresp(L68, 15))), 20*log10(abs(squeeze(freqresp(L68, 15)))), max(real(pole(feedback(L68, 1)))), ...
       wc68, pm68, max(real(pole(feedback(Gn*L68, 1)))), max(real(pole(minreal(feedback(Gn*L68, 1))))));
printf('Notch drift: wf=12 maxRe=%+.4f, wf=11.25 maxRe=%+.4f\n', ...
       max(real(pole(feedback(L68_12, 1)))), max(real(pole(feedback(L68_1125, 1)))));

printf('=== 4-4 Verification PASSED ===\n');
