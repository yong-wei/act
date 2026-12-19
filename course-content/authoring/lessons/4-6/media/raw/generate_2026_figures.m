% generate_2026_figures.m
% 4-6 约束多目标权衡、期望特性综合、数值寻优热启动与 AI 合规复核（2026 版）独立数值核验脚本
% 仅导出 CSV 核验数据至 generated-data/，绝不覆写已批准成品 PNG/PDF。

if exist('OCTAVE_VERSION', 'builtin')
    pkg load control;
end

out_dir = fullfile(fileparts(mfilename('fullpath')), 'generated-data');
if ~exist(out_dir, 'dir')
    mkdir(out_dir);
end

s = tf('s');

%% 1. Pareto 候选集 (P1..P4)、淘汰反例 E_viol 与 Z-N / 坏初值核验
P = 1 / (s * (s + 1) * (0.2*s + 1));
t = (0:0.002:30)';
r = 1 - exp(-2*t);
pts = [
    0.70   0.05   0.25;
    1.00   0.10   0.50;
    1.12   0.14   0.56;
    1.2149 0.1977 0.6380;
    1.2159 0.1993 0.6379;
    2.25   0.42   1.50;
    3.60   2.56235 1.26447
];
names = {'P1', 'P2', 'P3', 'P4', 'SLSQP_opt', 'E_viol', 'ZN_init'};
w_ms = logspace(-2, 2.5, 4000);

fid = fopen(fullfile(out_dir, 'verify_4_6_pareto.csv'), 'w');
fprintf(fid, 'case,Kp,Ki,Kd,pm_deg,gm_db,Ms,os_pct,ts_s,u_peak,ud0,max_udot,ITAE,Ju,J,max_real_pole\n');
for k = 1:length(names)
    Kp = pts(k,1); Ki = pts(k,2); Kd = pts(k,3);
    C = Kp + Ki/s + Kd*s/(0.05*s + 1);
    L = P * C;
    [gm, pm] = margin(L);
    S = 1 / (1 + L);
    Ms = max(abs(squeeze(freqresp(S, w_ms))));
    CL_smooth = feedback(L, 1) * (2 / (s + 2));
    U_smooth  = feedback(C, P) * (2 / (s + 2));
    y = step(CL_smooth, t);
    u = step(U_smooth, t);
    udot = diff(u) / 0.002;
    max_udot = max(max(abs(udot)), abs(2*(Kp+20*Kd)));
    itae = trapz(t, t .* abs(r - y));
    ju = trapz(t, u .^ 2);
    J = 0.6*(itae/5.0) + 0.4*(ju/3.0);
    ts_idx = find(abs(1 - y) > 0.02, 1, 'last');
    ts_val = t(min(ts_idx + 1, length(t)));
    mr = max(real(pole(feedback(L, 1))));
    fprintf(fid, '%s,%.4f,%.4f,%.4f,%.4f,%.4f,%.4f,%.4f,%.4f,%.4f,%.4f,%.4f,%.4f,%.4f,%.5f,%.6f\n', ...
        names{k}, Kp, Ki, Kd, pm, 20*log10(gm), Ms, (max(y)-1)*100, ts_val, max(abs(u)), 2*(Kp+20*Kd), max_udot, itae, ju, J, mr);
end
for ki_b = [0.7999, 0.8000, 0.8001]
    C_bs = 0.25 + ki_b/s + 0.06*s/(0.05*s + 1);
    mr_b = max(real(pole(feedback(P * C_bs, 1))));
    y_b = step(feedback(P * C_bs, 1) * (2 / (s + 2)), t);
    u_b = step(feedback(C_bs, P) * (2 / (s + 2)), t);
    it_b = trapz(t, t .* abs(r - y_b));
    ju_b = trapz(t, u_b .^ 2);
    J_b = 0.6*(it_b/5.0) + 0.4*(ju_b/3.0);
    cname = sprintf('BadSeed_Ki%.4f', ki_b);
    if ki_b == 0.8000, cname = 'BadSeed'; end
    fprintf(fid, '%s,0.2500,%.4f,0.0600,NaN,NaN,NaN,NaN,NaN,NaN,%.4f,NaN,%.4f,%.4f,%.5f,%.6f\n', cname, ki_b, 2*(0.25+20*0.06), it_b, ju_b, J_b, mr_b);
end
fclose(fid);

%% 2. 典型 I 型与典型 II 型期望对数特性 + Z-N 正比例缩放极限
fid = fopen(fullfile(out_dir, 'verify_4_6_desired_bode.csv'), 'w');
fprintf(fid, 'case,wc_rad_s,pm_deg,os_pct,K,T,h_or_KT\n');
Ld1 = 2.5 / (s * (0.2*s + 1));
[~, pm1, ~, wc1] = margin(Ld1);
os1 = (max(step(feedback(Ld1, 1), t)) - 1) * 100;
fprintf(fid, 'TypeI_opt,%.6f,%.4f,%.4f,2.500000,0.2000,0.5000\n', wc1, pm1, os1);

Ld2 = 8.944272 * (0.5*s + 1) / (s^2 * (0.1*s + 1));
[~, pm2, ~, wc2] = margin(Ld2);
os2 = (max(step(feedback(Ld2, 1), t)) - 1) * 100;
fprintf(fid, 'TypeII_h5,%.6f,%.4f,%.4f,8.944272,0.1000,5.0000\n', wc2, pm2, os2);

K16 = 1 / (0.1^2 * 16^1.5);
Ld2_16 = K16 * (1.6*s + 1) / (s^2 * (0.1*s + 1));
[~, pm16, ~, wc16] = margin(Ld2_16);
os16 = (max(step(feedback(Ld2_16, 1), t)) - 1) * 100;
fprintf(fid, 'TypeII_h16,%.6f,%.4f,%.4f,%.6f,0.1000,16.0000\n', wc16, pm16, os16, K16);

h_45 = (1 + sin(45*pi/180)) / (1 - sin(45*pi/180));
fprintf(fid, 'TypeII_pm45_bound,NaN,45.0000,NaN,NaN,NaN,%.4f\n', h_45);

C_zn = 3.60 + 2.56235/s + 1.26447*s/(0.05*s + 1);
w_zn = logspace(-2, 2, 20000);
zn_max_pm = max(180 + unwrap(angle(squeeze(freqresp(P*C_zn, w_zn))))*180/pi);
fprintf(fid, 'ZN_scaling_maxPM,NaN,%.4f,NaN,NaN,NaN,NaN\n', zn_max_pm);
fclose(fid);

%% 3. AI 合规复核两项反例定量复算
fid = fopen(fullfile(out_dir, 'verify_4_6_ai_audit.csv'), 'w');
fprintf(fid, 'case,cs_j10,cs_j100,cs_band_max,cs_inf_limit,ps_unstable_pole,ps_residue\n');
C4 = 1.2149 + 0.1977/s + 0.6380*s/(0.05*s + 1);
CS_ok = feedback(C4, P);
w_band = logspace(1, 2, 1000);
cs_band_max = max(abs(squeeze(freqresp(CS_ok, w_band))));
cs_ok_10 = abs(squeeze(freqresp(CS_ok, 10)));
cs_ok_100 = abs(squeeze(freqresp(CS_ok, 100)));
fprintf(fid, 'Proper_P4,%.4f,%.4f,%.4f,%.4f,NaN,NaN\n', cs_ok_10, cs_ok_100, cs_band_max, 1.2149+20*0.6380);

Pw10 = 1 / (10i*(10i+1)*(2i+1));
Cw10 = 2.5*(10i+1);
Pw100 = 1 / (100i*(100i+1)*(20i+1));
Cw100 = 2.5*(100i+1);
fprintf(fid, 'Improper_Cbad1,%.4f,%.4f,NaN,NaN,NaN,NaN\n', abs(Cw10/(1+Pw10*Cw10)), abs(Cw100/(1+Pw100*Cw100)));

D = [1 13 40 40];
[res_ps, poles_ps] = residue([1 10 0], conv([1 -1], D));
idx_u = find(abs(poles_ps - 1) < 1e-8);
fprintf(fid, 'RHP_cancel_PS,NaN,NaN,NaN,NaN,1.0000,%.6f\n', res_ps(idx_u));
fclose(fid);

fprintf('4-6 verification CSVs written to %s\n', out_dir);
