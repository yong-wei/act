% verify_1_2_three_domain_v2026.m
% 单元 1-2 船舶航向三阶闭环调节系统实算与三域数据导出脚本
% 同源模型: 开环 L(s) = K / (s^3 + 7*s^2 + 6*s), 单位负反馈闭环
% 不依赖 control 工具箱，仅使用 GNU Octave 核心线性代数与指数积分（machine precision）

clear; clc;

K_list = [3, 12, 24, 36, 42, 46];
dt = 0.005;
t_long = (0:dt:80.0)';      % 足够长以捕捉 K=36 的 52.44s 落稳
t_short = (0:dt:24.0)';

% 连续时间阶跃响应精确求法: 增广状态矩阵 [A, B; 0, 0] 的 expm
function [y] = exact_closed_step(K, t_vec)
  dt_step = t_vec(2) - t_vec(1);
  A = [0, 1, 0;
       0, 0, 1;
      -K, -6, -7];
  B = [0; 0; K];
  M = [A, B; zeros(1, 4)];
  E = expm(M * dt_step);
  Ad = E(1:3, 1:3);
  Bd = E(1:3, 4);
  n = length(t_vec);
  y = zeros(n, 1);
  x = [0; 0; 0];
  for k = 2:n
    x = Ad * x + Bd;
    y(k) = x(1);
  end
endfunction

% 线性插值求 10%-90% 上升时间与最终进入 +-5% 容许带时间
function [tr, overshoot_pct, peak_t, ts5, is_stable] = step_metrics(t, y, poles)
  is_stable = all(real(poles) < -1e-9);
  % 首次穿越 0.1 和 0.9
  i10 = find(y >= 0.1, 1, 'first');
  i90 = find(y >= 0.9, 1, 'first');
  t10 = t(i10 - 1) + (0.1 - y(i10 - 1)) / (y(i10) - y(i10 - 1)) * (t(i10) - t(i10 - 1));
  t90 = t(i90 - 1) + (0.9 - y(i90 - 1)) / (y(i90) - y(i90 - 1)) * (t(i90) - t(i90 - 1));
  tr = t90 - t10;

  if is_stable
    [ymax, imax] = max(y);
    overshoot_pct = max(0, (ymax - 1.0) * 100.0);
    peak_t = t(imax);
    out_idx = find(abs(y - 1.0) > 0.05, 1, 'last');
    if isempty(out_idx)
      ts5 = 0;
    elseif out_idx >= length(t)
      ts5 = NaN;
    else
      % 精确插值离开边界的最后一个时刻
      ts5 = t(out_idx);
      y1 = abs(y(out_idx) - 1.0);
      y2 = abs(y(out_idx + 1) - 1.0);
      if y1 != y2
        ts5 = t(out_idx) + (y1 - 0.05) / (y1 - y2) * (t(out_idx + 1) - t(out_idx));
      end
    end
  else
    overshoot_pct = NaN;
    peak_t = NaN;
    ts5 = NaN;
  end
endfunction

% 回路开环正弦扫频 L(jw) = K / (jw * (jw+1) * (jw+6))
w_grid = logspace(-1.3, 1.3, 800)';  % ~0.05 到 ~20 rad/s
L_base = 1 ./ (polyval([1, 7, 6, 0], 1i * w_grid));

printf("=== 1-2 三阶船舶航向闭环系统 Octave 精确复算汇总 ===\n");
printf("%-4s | %-28s | %-8s | %-8s | %-8s | %-8s | %-9s\n", ...
       "K", "闭环极点", "tr(10-90)", "冲过头%", "ts(+-5%)", "wc(rad/s)", "余量(deg)");
printf("%s\n", repmat("-", 1, 90));

results = struct();
results.K_list = K_list;
results.cases = {};
results.w_grid = w_grid;

for idx = 1:length(K_list)
  K = K_list(idx);
  poles = roots([1, 7, 6, K]);
  % 按实部从大到小排序（突出最靠右/主导对）
  [~, ord] = sort(real(poles), 'descend');
  poles = poles(ord);

  y_long = exact_closed_step(K, t_long);
  [tr, os, pt, ts5, is_stab] = step_metrics(t_long, y_long, poles);

  % 求解回路 |L(jw)| = 1: w^2 * (w^2 + 1) * (w^2 + 36) = K^2
  % 令 u = w^2: u^3 + 37*u^2 + 36*u - K^2 = 0
  u_roots = roots([1, 37, 36, -K^2]);
  u_pos = real(u_roots(abs(imag(u_roots)) < 1e-10 & real(u_roots) > 0));
  wc = sqrt(u_pos(1));
  L_wc = K / polyval([1, 7, 6, 0], 1i * wc);
  % 滞后角 (度, 正数表示滞后多少度; L_wc = K / (j*wc*(j*wc+1)*(j*wc+6)))
  lag_wc = 90 + rad2deg(atan(wc)) + rad2deg(atan(wc / 6));
  margin_deg = 180 - lag_wc;

  % 格式化极点
  p1 = poles(1);
  if abs(imag(p1)) > 1e-6
    p_str = sprintf("%+.3f+-j%.3f; %.3f", real(p1), abs(imag(p1)), real(poles(3)));
  else
    p_str = sprintf("%.3f, %.3f, %.3f", real(poles(1)), real(poles(2)), real(poles(3)));
  end

  os_str = ifelse(isnan(os), "--", sprintf("%.2f%%", os));
  ts_str = ifelse(isnan(ts5), "--", sprintf("%.2fs", ts5));
  printf("%-4d | %-28s | %-8.3fs | %-8s | %-8s | %-9.3f | %+8.2f\n", ...
         K, p_str, tr, os_str, ts_str, wc, margin_deg);

  % 采样保存供画图
  sub_idx = 1:20:length(t_long); % 0.1s 间隔
  L_k = K * L_base;
  mag_k = abs(L_k);
  lag_k = 90 + rad2deg(atan(w_grid)) + rad2deg(atan(w_grid / 6));

  c = struct();
  c.K = K;
  c.poles_real = real(poles);
  c.poles_imag = imag(poles);
  c.tr = tr;
  c.overshoot_pct = os;
  c.peak_t = pt;
  c.ts5 = ts5;
  c.is_stable = is_stab;
  c.wc = wc;
  c.margin_deg = margin_deg;
  c.t = t_long(sub_idx);
  c.y = y_long(sub_idx);
  c.mag = mag_k;
  c.lag_deg = lag_k;
  results.cases{idx} = c;
endfor

% 计算连续增益轨迹 K = 0.05..48 用于画复平面迁移路径
K_sweep = [linspace(0.05, 3, 40), linspace(3.5, 48, 120)];
locus_real = zeros(length(K_sweep), 3);
locus_imag = zeros(length(K_sweep), 3);
for i = 1:length(K_sweep)
  r = roots([1, 7, 6, K_sweep(i)]);
  [~, ord] = sort(real(r), 'descend');
  r = r(ord);
  locus_real(i, :) = real(r).';
  locus_imag(i, :) = imag(r).';
endfor
results.K_sweep = K_sweep;
results.locus_real = locus_real;
results.locus_imag = locus_imag;

% 核验 K=42 临界稳态等幅摆动特性（从 t=0 连续积分至 40 s，截取后半段 t>=20 s 稳态区）
printf("\nK=42 临界摆动频率 sqrt(6) = %.4f rad/s, 周期 = %.3f s\n", sqrt(6), 2*pi/sqrt(6));
t42_full = (0:0.01:40)';
y42_full = exact_closed_step(42, t42_full);
y42_tail = y42_full(t42_full >= 20.0);
printf("K=42 稳态等幅摆动区间 (t>=20s): [%.4f, %.4f]\n", min(y42_tail), max(y42_tail));

% 写出 JSON 到同目录供绘图脚本读取
out_json = "course-content/authoring/lessons/1-2/media/raw/1-2-three-domain-data.json";
fid = fopen(out_json, "w");
fputs(fid, jsonencode(results));
fclose(fid);
printf("Saved JSON to %s\n", out_json);
