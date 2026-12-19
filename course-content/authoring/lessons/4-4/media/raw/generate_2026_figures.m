% generate_2026_figures.m
% 4-4 经典控制器设计与整定（2026 版）独立数值核验脚本（MATLAB / GNU Octave 双兼容）
% 仅导出 CSV 核验数据至 generated-data/，绝不覆写已批准成品 PNG/PDF。

if exist('OCTAVE_VERSION', 'builtin')
    pkg load control;
end

out_dir = fullfile(fileparts(mfilename('fullpath')), 'generated-data');
if ~exist(out_dir, 'dir')
    mkdir(out_dir);
end

s = tf('s');

%% 1. 根轨迹串联超前（KP-172）、近原点滞后偶极子与 10x 增益反例（KP-173）
G0_rl = 1 / (s * (s + 2));
sd = -2 + 1i * 2 * sqrt(3);
zc = 2 + 2 * sqrt(3) * tand(15);
pc = 2 + 2 * sqrt(3) * tand(45);
K_rl = abs(sd) * abs(sd + 2) * abs(sd + pc) / abs(sd + zc);
Gc_rl = (s + zc) / (s + pc);
G_lag = (s + 0.05) / (s + 0.005);
Kv_lead = K_rl * zc / (2 * pc);
Kv_comp = Kv_lead * (0.05 / 0.005);
dip_ang = angle((sd + 0.05) / (sd + 0.005)) * 180 / pi;
p_comp = pole(feedback(K_rl * Gc_rl * G_lag * G0_rl, 1));
p_10x = pole(feedback(10 * K_rl * Gc_rl * G0_rl, 1));
[~, idx_c] = max(abs(imag(p_comp)));
[~, idx_10] = max(abs(imag(p_10x)));

fid = fopen(fullfile(out_dir, 'verify_4_4_root_locus.csv'), 'w');
fprintf(fid, 'case,zc,pc,K,Kv,dipole_angle_deg,dom_re,dom_im,dom_zeta\n');
fprintf(fid, 'lead_only,%.6f,%.6f,%.6f,%.6f,0.000000,%.6f,%.6f,%.6f\n', ...
    zc, pc, K_rl, Kv_lead, real(sd), imag(sd), -real(sd)/abs(sd));
fprintf(fid, 'lead_plus_dipole,%.6f,%.6f,%.6f,%.6f,%.6f,%.6f,%.6f,%.6f\n', ...
    zc, pc, K_rl, Kv_comp, dip_ang, real(p_comp(idx_c)), abs(imag(p_comp(idx_c))), -real(p_comp(idx_c))/abs(p_comp(idx_c)));
fprintf(fid, 'ten_x_gain_only,%.6f,%.6f,%.6f,%.6f,0.000000,%.6f,%.6f,%.6f\n', ...
    zc, pc, 10*K_rl, 10*Kv_lead, real(p_10x(idx_10)), abs(imag(p_10x(idx_10))), -real(p_10x(idx_10))/abs(p_10x(idx_10)));
fclose(fid);

%% 2. Z-N 第一/第二公式（KP-161/162）、频域解析 PID（KP-163）、微分先行（KP-160）与根轨迹 PID（KP-164）
P1 = 1 / ((2*s + 1) * (s + 1) * (0.5*s + 1));
t_fine = (0:0.0001:8)';
y1_f = step(P1, t_fine);
dy1_f = diff(y1_f) ./ diff(t_fine);
[smax, idx_inf] = max(dy1_f);
tau_zn = t_fine(idx_inf) - y1_f(idx_inf) / smax;
T_zn = 1 / smax;
Kp1 = 1.2 * T_zn / tau_zn; Ti1 = 2 * tau_zn; Td1 = 0.5 * tau_zn;
C_zn1 = Kp1 * (1 + 1 / (Ti1*s) + (Td1*s) / (1 + Td1*s/10));
t_s = (0:0.0005:25)';
os_zn1 = (max(step(feedback(C_zn1 * P1, 1), t_s)) - 1) * 100;

P2 = 1 / (s + 1)^3;
Ku2 = 8; Tu2 = 2 * pi / sqrt(3);
Kp2 = 0.6 * Ku2; Ti2 = 0.5 * Tu2; Td2 = 0.125 * Tu2;
C_zn2 = Kp2 * (1 + 1 / (Ti2*s) + (Td2*s) / (1 + Td2*s/10));
os_zn2 = (max(step(feedback(C_zn2 * P2, 1), t_s)) - 1) * 100;

P3 = 1 / (s * (s + 1) * (0.5*s + 1));
P3_j2 = 1 / (2i * (1 + 2i) * (1 + 1i));
C_j2 = exp(-1i * 130 * pi / 180) / P3_j2;
Kp3 = real(C_j2); im3 = imag(C_j2);
Kd3 = (im3/2 + sqrt((im3/2)^2 + Kp3^2/4)) / 2;
Ki3 = Kp3^2 / (4 * Kd3);
[~, pm3, ~, wc3] = margin((Kp3 + Ki3/s + Kd3*s) * P3);
C3_err = Kp3 + Ki3/s + (Kd3*s) / (1 + (Kd3/(Kp3*10))*s);
t_u = (0:0.002:1.8)';
u_err = step(feedback(C3_err, P3), t_u);
C3_pi = Kp3 + Ki3/s;
H3_dy = C3_pi + (Kd3*s) / (1 + (Kd3/(Kp3*10))*s);
u_dy = step(C3_pi / (1 + H3_dy * P3), t_u);

P4 = 1 / (s^2 + 7*s + 7);
C4 = (s + 3) * (s + 4) / s;
y4 = step(feedback(C4 * P4, 1), t_s);
os_rl4 = (max(y4) - 1) * 100;
ts_rl4 = t_s(find(abs(y4 - 1) > 0.02, 1, 'last'));

y3_id = step(feedback((Kp3 + Ki3/s + Kd3*s) * P3, 1), t_s);
os_fp3 = (max(y3_id) - 1) * 100;

fid = fopen(fullfile(out_dir, 'verify_4_4_pid.csv'), 'w');
fprintf(fid, 'case,Kp,Ti_or_Ki,Td_or_Kd,os_pct,ts_sec,aux_1,aux_2\n');
fprintf(fid, 'zn1_pid,%.4f,%.4f,%.4f,%.4f,NaN,%.6f,%.6f\n', Kp1, Ti1, Td1, os_zn1, tau_zn, T_zn);
fprintf(fid, 'zn2_pid,%.4f,%.4f,%.4f,%.4f,NaN,%.4f,%.4f\n', Kp2, Ti2, Td2, os_zn2, Ku2, Tu2);
fprintf(fid, 'freq_pid_ideal,%.4f,%.4f,%.4f,%.4f,NaN,%.4f,%.4f\n', Kp3, Ki3, Kd3, os_fp3, wc3, pm3);
fprintf(fid, 'freq_pid_n10_err_vs_dy,%.4f,%.4f,%.4f,NaN,NaN,%.4f,%.4f\n', Kp3, Ki3, Kd3, u_err(1), max(u_dy));
fprintf(fid, 'rl_pid,7.0000,0.5833,0.1429,%.4f,%.4f,NaN,NaN\n', os_rl4, ts_rl4);
fclose(fid);

%% 3. Bode 超前/滞后/陷波失配/滞后-超前综合（KP-169/170/168/171）
G69 = 10 / (s * (0.5*s + 1));
[~, pm69_0, ~, wc69_0] = margin(G69);
[~, pm69, ~, wc69] = margin(G69 * (1 + 3.230801*0.095406*s) / (1 + 0.095406*s));

G70 = 20 / (s * (s + 1) * (0.5*s + 1));
[~, pm70_0, ~, wc70_0] = margin(G70);
T70 = 1 / (0.1 * 0.478145);
[gm70, pm70, ~, wc70] = margin(G70 * (1 + T70*s) / (1 + 36.705*T70*s));

L68 = (3 / s) * (225 / (s^2 + 1.5*s + 225));
Gn = (s^2 + 1.5*s + 225) / (s^2 + 15*s + 225);
[gm68, pm68, ~, wc68] = margin(Gn * L68);
L68_12 = Gn * (3 / s) * (144 / (s^2 + 1.2*s + 144));
L68_1125 = Gn * (3 / s) * (11.25^2 / (s^2 + 1.125*s + 11.25^2));

G71 = 180 / (s * (0.5*s + 1) * (s/6 + 1));
[~, pm71_0, ~, wc71_0] = margin(G71);
Gc71 = (1 + s/0.78) * (1 + s/2) / ((1 + 50*s/0.78) * (1 + s/100));
[gm71, pm71, ~, wc71] = margin(Gc71 * G71);

fid = fopen(fullfile(out_dir, 'verify_4_4_bode.csv'), 'w');
fprintf(fid, 'case,wc0,pm0,wc,pm,gm_db,max_real_pole\n');
fprintf(fid, 'kp169_lead,%.4f,%.4f,%.4f,%.4f,Inf,%.4f\n', wc69_0, pm69_0, wc69, pm69, max(real(pole(feedback(G69*(1+3.230801*0.095406*s)/(1+0.095406*s), 1)))));
fprintf(fid, 'kp170_lag,%.4f,%.4f,%.4f,%.4f,%.4f,%.4f\n', wc70_0, pm70_0, wc70, pm70, 20*log10(gm70), max(real(pole(feedback(G70*(1+T70*s)/(1+36.705*T70*s), 1)))));
fprintf(fid, 'kp168_notch_nominal,NaN,NaN,%.4f,%.4f,%.4f,%.4f\n', wc68, pm68, 20*log10(gm68), max(real(pole(feedback(Gn*L68, 1)))));
fprintf(fid, 'kp168_notch_wf12,NaN,NaN,NaN,NaN,NaN,%.4f\n', max(real(pole(feedback(L68_12, 1)))));
fprintf(fid, 'kp168_notch_wf1125,NaN,NaN,NaN,NaN,NaN,%.4f\n', max(real(pole(feedback(L68_1125, 1)))));
fprintf(fid, 'kp171_lag_lead,%.4f,%.4f,%.4f,%.4f,%.2f,%.4f\n', wc71_0, pm71_0, wc71, pm71, 20*log10(gm71), max(real(pole(feedback(Gc71*G71, 1)))));
fclose(fid);

fprintf('4-4 verification CSVs written to %s\n', out_dir);
