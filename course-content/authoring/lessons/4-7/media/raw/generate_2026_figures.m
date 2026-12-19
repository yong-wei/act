% generate_2026_figures.m
% 4-7 一体化实践：邮轮航向与 Car Lab 平衡内环无工具手写初设与考核 5（2026 版）独立数值核验脚本
% 仅导出 CSV 核验数据至 generated-data/，绝不覆写已批准成品 PNG/PDF。

if exist('OCTAVE_VERSION', 'builtin')
    pkg load control;
end

out_dir = fullfile(fileparts(mfilename('fullpath')), 'generated-data');
if ~exist(out_dir, 'dir')
    mkdir(out_dir);
end

s = tf('s');

%% 1. 分支 A：大型邮轮航向模型与纯比例 / 超前校正对照
G_cruise = 0.4 / (s * (4*s + 1));
t_a = (0:0.002:40)';
fid = fopen(fullfile(out_dir, 'verify_4_7_cruise.csv'), 'w');
fprintf(fid, 'case,K_or_gain,wc_rad_s,pm_deg,zeta,os_pct,max_real_pole\n');

for k = [1.0, 2.0, 1/abs(squeeze(freqresp(G_cruise, 0.5))), 4.0]
    L = k * G_cruise;
    [~, pm, ~, wc] = margin(L);
    cl = feedback(L, 1);
    y = step(cl, t_a);
    os = (max(y) - 1) * 100;
    p = pole(cl);
    wn = sqrt(k * 0.4 / 4);
    zeta = (1 / 4) / (2 * wn);
    cname = sprintf('Prop_K%.3f', k);
    if abs(k - 1.0) < 1e-6, cname = 'Cruise_K1'; end
    if abs(k - 2.795085) < 1e-4, cname = 'Prop_wc0.5'; end
    fprintf(fid, '%s,%.6f,%.6f,%.4f,%.6f,%.4f,%.6f\n', cname, k, wc, pm, zeta, os, max(real(p)));
end

C_A = (5*sqrt(5)/8) * (4*s + 1) / (s + 1);
L_A = minreal(C_A * G_cruise);
[~, pm_A, ~, wc_A] = margin(L_A);
cl_A = feedback(L_A, 1);
y_A = step(cl_A, t_a);
wn_A = (5/16)^(0.25);
zeta_A = 1 / (2 * wn_A);
fprintf(fid, 'Lead_CA,%.6f,%.6f,%.4f,%.6f,%.4f,%.6f\n', 5*sqrt(5)/8, wc_A, pm_A, zeta_A, (max(y_A)-1)*100, max(real(pole(cl_A))));
fclose(fid);

%% 2. 分支 B：Car Lab 平衡内环 PD 基准、低带宽反例 (2,1) 与微调候选 (14,5.8)
P_car = 1 / (s^2 - 1);
t_b = (0:0.0005:5)';
fid = fopen(fullfile(out_dir, 'verify_4_7_carlab.csv'), 'w');
fprintf(fid, 'case,Kp,Kd,wc_rad_s,pm_deg,Tr_dc,Tr_os_pct,ic5_undershoot_pct,cl_zero,max_real_pole\n');
cases = {
    'Baseline_10_3sqrt2', 10.0, 3*sqrt(2);
    'Counterex_2_1',       2.0, 1.0;
    'Tuned_14_5.8',       14.0, 5.8;
};
for i = 1:size(cases, 1)
    nm = cases{i,1}; Kp = cases{i,2}; Kd = cases{i,3};
    C = Kp + Kd*s;
    L = C * P_car;
    CL = feedback(L, 1);
    [~, pm, ~, wc] = margin(L);
    y_ref = step(CL, t_b);
    dc = dcgain(CL);
    os_ref = (max(y_ref) / dc - 1) * 100;
    y_ic = 5 * impulse(tf([1 Kd], [1 Kd Kp-1]), t_b);
    ic_under = -min(y_ic) / 5 * 100;
    z_cl = -Kp / Kd;
    mr = max(real(pole(CL)));
    fprintf(fid, '%s,%.4f,%.6f,%.6f,%.4f,%.6f,%.4f,%.4f,%.6f,%.6f\n', nm, Kp, Kd, wc, pm, dc, os_ref, ic_under, z_cl, mr);
end
fclose(fid);

fprintf('4-7 verification CSVs written to %s\n', out_dir);
