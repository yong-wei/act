% generate_2026_figures.m — 4-2 灵敏度守恒极限、水床效应与频域回路成形 数值复算与校验脚本
% 兼容 MATLAB 与 GNU Octave（Octave 下自动加载 control 包）
if exist('OCTAVE_VERSION', 'builtin')
  pkg load control;
end

script_dir = fileparts(mfilename('fullpath'));
out_dir = fullfile(script_dir, 'generated-data');
if ~exist(out_dir, 'dir')
  mkdir(out_dir);
end

s = tf('s');

%% 1. Bode 灵敏度积分水床效应: 分拆 [0, 1] 与 [1, inf) (u = 1/w) 高精度积分
% 模型 A: LA = 8 / ((s+1)(s+3)), SA = (s^2 + 4s + 3) / (s^2 + 4s + 11)
% 模型 B: LB = 8 / ((s-1)(s+3)), SB = (s^2 + 2s - 3) / (s^2 + 2s + 5)
lnSA_w = @(w) 0.5 .* log((w.^4 + 10*w.^2 + 9) ./ (w.^4 - 6*w.^2 + 121));
lnSA_u = @(u) 0.5 .* log1p((16*u.^2 - 112*u.^4) ./ (1 - 6*u.^2 + 121*u.^4)) ./ (u.^2 + (u == 0));
lnSB_w = @(w) 0.5 .* log((w.^4 + 10*w.^2 + 9) ./ (w.^4 - 6*w.^2 + 25));
lnSB_u = @(u) 0.5 .* log1p((16*u.^2 - 16*u.^4) ./ (1 - 6*u.^2 + 25*u.^4)) ./ (u.^2 + (u == 0));

% |S|=1 交点解析值: A -> w=sqrt(7), B -> w=1
w_cross_A = sqrt(7);
w_cross_B = 1.0;

neg_A = integral(lnSA_w, 0, 1, 'AbsTol', 1e-14) + integral(lnSA_w, 1, w_cross_A, 'AbsTol', 1e-14);
pos_A = integral(lnSA_u, 1e-12, 1/w_cross_A, 'AbsTol', 1e-14) + 8e-12;
tot_A = neg_A + pos_A;

neg_B = integral(lnSB_w, 0, 1, 'AbsTol', 1e-14);
pos_B = integral(lnSB_u, 1e-12, 1.0, 'AbsTol', 1e-14) + 8e-12;
tot_B = neg_B + pos_B;

% 峰值与极点
p_cl_A = pole(feedback(8 / ((s + 1) * (s + 3)), 1));
p_cl_B = pole(feedback(8 / ((s - 1) * (s + 3)), 1));

fprintf('[1] Waterbed A: cross=%.6f, neg=%.6f, pos=%.6f, net=%.12f (expected 0)\n', ...
  w_cross_A, neg_A, pos_A, tot_A);
fprintf('[1] Waterbed B: cross=%.6f, neg=%.6f, pos=%.6f, net=%.12f (expected pi=%.12f)\n', ...
  w_cross_B, neg_B, pos_B, tot_B, pi);

% 导出水床线性频率曲线 CSV
w_vec = linspace(0, 10, 501).';
lnSA_vec = lnSA_w(w_vec);
lnSB_vec = lnSB_w(w_vec);
fid = fopen(fullfile(out_dir, 'verify_4_2_waterbed.csv'), 'w');
fprintf(fid, 'omega,ln_abs_SA,ln_abs_SB\n');
for i = 1:length(w_vec)
  fprintf(fid, '%.4f,%.8f,%.8f\n', w_vec(i), lnSA_vec(i), lnSB_vec(i));
end
fclose(fid);

%% 2. 不稳定极点与 RHP 零点夹逼 & Ms 双裕度保底界
p_pend = 2.68;
z_pend = 2.09;
Ms_lb_pend = (p_pend + z_pend) / abs(p_pend - z_pend);
fprintf('[2] Pendulum p=%.2f, z=%.2f: 2p=%.3f, z/2=%.3f, Ms_lb=%.6f\n', ...
  p_pend, z_pend, 2*p_pend, z_pend/2, Ms_lb_pend);

for Ms_val = [1.4, 1.5, 1.6, 2.0]
  pm_lb = 2 * asind(1 / (2 * Ms_val));
  gm_lb = Ms_val / (Ms_val - 1);
  fprintf('[2] Ms=%.2f -> r=1/Ms=%.4f, gamma>=%.4f deg, h_up>=%.4f\n', ...
    Ms_val, 1/Ms_val, pm_lb, gm_lb);
end

%% 3. Loop Shaping 三阶航向标杆 P=1/[s(1+0.5s)(1+s/6)], C=1.21875
P_ls = 1 / (s * (1 + 0.5*s) * (1 + s/6));
C_ls = 1.21875;
L_ls = P_ls * C_ls;
[gm_ls, pm_ls, wg_ls, wc_ls] = margin(L_ls);

% 高密度频率扫掠求 Ms 与局部斜率
w_grid = logspace(-2, 2, 20001);
mag_L_grid = abs(arrayfun(@(w) 14.625 / (1j*w * (1j*w + 2) * (1j*w + 6)), w_grid));
S_grid = arrayfun(@(w) 1 / (1 + 14.625 / (1j*w * (1j*w + 2) * (1j*w + 6))), w_grid);
[Ms_ls, idx_ms] = max(abs(S_grid));
w_ms = w_grid(idx_ms);

% 穿越处局部斜率 d(20*log10|L|)/d(log10 w)
dw = 1e-4;
L_hi = abs(14.625 / (1j*(wc_ls*(1+dw)) * (1j*(wc_ls*(1+dw))+2) * (1j*(wc_ls*(1+dw))+6)));
L_lo = abs(14.625 / (1j*(wc_ls*(1-dw)) * (1j*(wc_ls*(1-dw))+2) * (1j*(wc_ls*(1-dw))+6)));
slope_wc = (20*log10(L_hi) - 20*log10(L_lo)) / (log10(1+dw) - log10(1-dw));

fprintf('[3] Loop Shaping: wc=%.6f, slope=%.4f dB/dec, pm=%.4f deg, gm=%.4f, wg=%.4f, Ms=%.6f @ w=%.6f (d_min=%.6f)\n', ...
  wc_ls, slope_wc, pm_ls, gm_ls, wg_ls, Ms_ls, w_ms, 1/Ms_ls);

w_chk = [0.1, wc_ls, w_ms, 10.0];
fid = fopen(fullfile(out_dir, 'verify_4_2_loop_shaping.csv'), 'w');
fprintf(fid, 'omega,abs_L,dB_L,abs_S,abs_T,abs_PS,abs_CS\n');
for k = 1:length(w_chk)
  wk = w_chk(k);
  Pv = 1 / (1j*wk * (1 + 0.5j*wk) * (1 + 1j*wk/6));
  Lv = Pv * C_ls;
  Sv = 1 / (1 + Lv);
  Tv = Lv * Sv;
  PSv = Pv * Sv;
  CSv = C_ls * Sv;
  fprintf('[3]   w=%.6f: |L|=%.6f (%.2f dB), |S|=%.6f, |T|=%.6f, |PS|=%.6f, |CS|=%.6f\n', ...
    wk, abs(Lv), 20*log10(abs(Lv)), abs(Sv), abs(Tv), abs(PSv), abs(CSv));
  fprintf(fid, '%.6f,%.6f,%.4f,%.6f,%.6f,%.6f,%.6f\n', ...
    wk, abs(Lv), 20*log10(abs(Lv)), abs(Sv), abs(Tv), abs(PSv), abs(CSv));
end
fclose(fid);

%% 4. 标量 LQR vs LQG (H=3) vs LTR (H=30) 及后测 H=6
L_lqr = 3 / (s - 1);
cases_H = [3, 6, 30];
[~, pm_lqr, ~, ~] = margin(L_lqr);
fprintf('[4] LQR: L=3/(s-1), pm=%.4f deg, k_min=1/3, k=0.52 maxRe=%.6f\n', ...
  pm_lqr, max(real(pole(feedback(0.52 * L_lqr, 1)))));

fid = fopen(fullfile(out_dir, 'verify_4_2_lqg_ltr.csv'), 'w');
fprintf(fid, 'H,num_gain,controller_den_a,obs_err_pole,Ms,w_Ms,pm_deg,k_min,maxRe_k040,maxRe_k052,CS_w100\n');
for H = cases_H
  g = 3 * H;
  a = H + 2;
  LH = g / ((s - 1) * (s + a));
  w_scan = [0, logspace(-4, 3, 40001)];
  Sv = arrayfun(@(w) 1 / (1 + g / ((1j*w - 1) * (1j*w + a))), w_scan);
  [Ms_h, idx_h] = max(abs(Sv));
  w_ms_h = w_scan(idx_h);
  [~, pm_h, ~, ~] = margin(LH);
  % 稳定条件: s^2 + (a-1)s + (k*g - a) = 0 -> k*g > a -> k > a/g
  k_min_h = a / g;
  r040 = max(real(pole(feedback(0.40 * LH, 1))));
  r052 = max(real(pole(feedback(0.52 * LH, 1))));
  % |CS(j100)| where C(s)=g/(s+a), P(s)=1/(s-1) -> CS = g(s-1)/((s-1)(s+a)+g)
  s100 = 100j;
  CS100 = abs((g * (s100 - 1)) / ((s100 - 1) * (s100 + a) + g));
  fprintf('[4] LQG H=%d: L=%d/[(s-1)(s+%d)], obs_err_pole=%d, Ms=%.6f @ w=%.4f, pm=%.4f deg, k>%.6f, maxRe(0.40)=%.6f, maxRe(0.52)=%.6f, |CS(100)|=%.6f\n', ...
    H, g, a, 1-H, Ms_h, w_ms_h, pm_h, k_min_h, r040, r052, CS100);
  fprintf(fid, '%d,%d,%d,%d,%.6f,%.4f,%.4f,%.6f,%.6f,%.6f,%.6f\n', ...
    H, g, a, 1-H, Ms_h, w_ms_h, pm_h, k_min_h, r040, r052, CS100);
end

% 5 拍交互滑块 k 扫描 (H=3, L=9/[(s-1)(s+5)])，含直流 w=0
fprintf('[4] H=3 gain sweep:\n');
L_h3 = 9 / ((s - 1) * (s + 5));
for k_val = [0.52, 0.60, 0.80, 1.00, 1.30]
  p_cl = pole(feedback(k_val * L_h3, 1));
  max_re = max(real(p_cl));
  if max_re < 0
    [gm_k, pm_k, ~, wc_k] = margin(k_val * L_h3);
    w_s = [0, logspace(-4, 2, 20001)];
    Sv = arrayfun(@(w) 1 / (1 + k_val * 9 / ((1j*w - 1) * (1j*w + 5))), w_s);
    Ms_k = max(abs(Sv));
    fprintf('[4]   k=%.2f: STABLE, maxRe=%.6f, wc=%.4f, pm=%.4f deg, Ms=%.6f\n', k_val, max_re, wc_k, pm_k, Ms_k);
  else
    fprintf('[4]   k=%.2f: UNSTABLE, maxRe=+%.6f\n', k_val, max_re);
  end
end
fclose(fid);

%% 5. 后测 Q1: p=2, z=3 -> Ms >= (p+z)/|p-z| = 5.0
p_q1 = 2; z_q1 = 3;
fprintf('[5] Posttest Q1 (p=%d, z=%d): 2p=%.2f, z/2=%.2f, Ms_lb=%.4f\n', ...
  p_q1, z_q1, 2*p_q1, z_q1/2, (p_q1 + z_q1) / abs(p_q1 - z_q1));
