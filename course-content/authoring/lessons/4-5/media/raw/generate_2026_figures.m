% generate_2026_figures.m
% 4-5 鲁棒控制基石与工程虚实校核（2026 版）独立数值核验脚本（MATLAB / GNU Octave 双兼容）
% 仅导出 CSV 核验数据至 generated-data/，绝不覆写已批准成品 PNG/PDF。

if exist('OCTAVE_VERSION', 'builtin')
    pkg load control;
end

out_dir = fullfile(fileparts(mfilename('fullpath')), 'generated-data');
if ~exist(out_dir, 'dir')
    mkdir(out_dir);
end

s = tf('s');

%% 1. 乘性摄动权函数 Wm 与卡里托诺夫四顶点极点
Wm = (0.55*s + 0.22) / (0.2*s + 1);
wc_wm = fzero(@(ww) abs((0.55*1i*ww + 0.22)/(0.2*1i*ww + 1)) - 1, 1.9);
w_env = [0, logspace(-4, 4, 20001)];
E_max = sqrt((0.04 + 0.0625*w_env.^2) ./ (1 + 0.0625*w_env.^2));
Wm_mag = abs((0.55*1i*w_env + 0.22) ./ (0.2*1i*w_env + 1));
[sup_ratio, idx_sup] = max(E_max ./ Wm_mag);

polys = {[1 4 5.5 9.5], [1 5 4 6], [1 3 7 13], [1 3 4 13], [1 5 7 6]};
pnames = {'Center', 'K1', 'K2', 'K3', 'K4'};

fid = fopen(fullfile(out_dir, 'verify_4_5_kharitonov.csv'), 'w');
fprintf(fid, 'case,a2,a1,a0,routh_margin,max_real_pole,wm_0db_rad_s,sup_em_wm\n');
for idx = 1:5
    p = polys{idx};
    r = roots(p);
    fprintf(fid, '%s,%.1f,%.1f,%.1f,%.1f,%.6f,%.6f,%.6f\n', ...
        pnames{idx}, p(2), p(3), p(4), p(2)*p(3)-p(4), max(real(r)), wc_wm, sup_ratio);
end
fclose(fid);

%% 2. IMC 单参数 lambda 整定、小增益范数与四角点约简极点
G0 = 2 / ((2*s + 1) * (0.5*s + 1));
w = logspace(-3, 3, 20001);
fid = fopen(fullfile(out_dir, 'verify_4_5_imc_sg.csv'), 'w');
fprintf(fid, 'lambda_s,Kp,Ki_Kd,Tf_s,wt_inf_norm,worst_reduced_max_re,worst_k,worst_tau\n');
for lam = [0.25, 0.50, 1.00]
    Gc = (s^2 + 2.5*s + 1) / (2 * (lam^2*s^2 + 2*lam*s));
    T_nom = minreal(feedback(Gc * G0, 1), 1e-6);
    WT = minreal(Wm * T_nom, 1e-6);
    wt_peak = max(abs(squeeze(freqresp(WT, w))));
    worst_re = -1e9; worst_k = NaN; worst_t = NaN;
    for k = [0.8, 1.2]
        for tau = [0.0, 0.25]
            Gp = k * G0 / (tau*s + 1);
            T_red = minreal(feedback(Gc * Gp, 1), 1e-6);
            mr = max(real(pole(T_red)));
            if mr > worst_re
                worst_re = mr; worst_k = k; worst_t = tau;
            end
        end
    end
    fprintf(fid, '%.2f,%.4f,%.4f,%.4f,%.6f,%.6f,%.1f,%.2f\n', ...
        lam, 2.5/(4*lam), 1/(4*lam), lam/2, wt_peak, worst_re, worst_k, worst_t);
end
fclose(fid);

%% 3. QFT 离散频点与连续全局 Ms + 前置预滤波包络
[KK, TT] = meshgrid(linspace(1, 3, 401), linspace(0.5, 1.5, 401));
fid = fopen(fullfile(out_dir, 'verify_4_5_qft.csv'), 'w');
fprintf(fid, 'case,omega_rad_s,Ms_max,K_worst,T_worst,ft_min,ft_max\n');
for ww = [0.5, 2.0, 5.0]
    L_mat = KK ./ (1i*ww*(TT*1i*ww + 1));
    S_mat = abs(1 ./ (1 + L_mat));
    [pk_d, idx_d] = max(S_mat(:));
    fprintf(fid, 'CA_discrete,%.1f,%.6f,%.3f,%.3f,NaN,NaN\n', ww, pk_d, KK(idx_d), TT(idx_d));
end
% 解析依据：令 g=C*K*T, x=(w*T)^2，|S|^2=x(x+1)/[(g-x)^2+x] 极值 x*=(g+sqrt(g^2+2g))/2>g 随 g 单调增，故本例全局峰值在 (K=3, T=1.5) 取得
for c_val = [1.0, 0.5]
    f_negS = @(ww) -abs(1 / (1 + c_val * 3 / (1i*ww*(1.5*1i*ww + 1))));
    [w_pk, neg_pk] = fminbnd(f_negS, 0.5, 3.0, optimset('TolX', 1e-12));
    if c_val == 0.5
        L_B05 = 0.5 * KK ./ (1i*0.5*(TT*1i*0.5 + 1));
        FT_05 = abs((1/(1+0.5*1i*0.5)) * (L_B05 ./ (1 + L_B05)));
        fprintf(fid, 'CB_global,%.6f,%.6f,3.000,1.500,%.6f,%.6f\n', w_pk, -neg_pk, min(FT_05(:)), max(FT_05(:)));
    else
        fprintf(fid, 'CA_global,%.6f,%.6f,3.000,1.500,NaN,NaN\n', w_pk, -neg_pk);
    end
end
fclose(fid);

fprintf('4-5 verification CSVs written to %s\n', out_dir);
