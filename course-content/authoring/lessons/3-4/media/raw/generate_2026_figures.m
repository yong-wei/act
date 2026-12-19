% 2026 版 3-4 讲义配图数值复核与 6 子图完整数据导出脚本
% 导出文件（均位于 generated-data/）：
%   - 2026-step-compare.csv      (图 3-4-1(a) 与 3-4-2(c) 阶跃响应曲线)
%   - 2026-rlocus-branches.csv   (图 3-4-1(b)(c) 与 3-4-2(a)(c) 全部复平面根轨迹分支坐标)
%   - 2026-dipole-short.csv      (图 3-4-2(b) 0-5s 短时阶跃对比)
%   - 2026-dipole-long.csv       (图 3-4-2(b) 0-400s 长时慢尾对比)
% 可由同目录 render_2026_figures.py 消费以上 CSV 完整重建 6 幅验证子图。

if exist('OCTAVE_VERSION', 'builtin')
  pkg load control;
end

out_dir = fullfile(fileparts(mfilename('fullpath')), 'generated-data');
if ~exist(out_dir, 'dir')
  mkdir(out_dir);
end

% Fig 3-4-1(a) & 3-4-2(c): step comparisons
t_a = linspace(0, 6, 601)';
y_pd   = step(tf([1, 2], [1, 2, 2]), t_a);
y_tach = step(tf(2, [1, 2, 2]), t_a);
y_3rd  = step(tf(10, [1, 7, 12, 10]), t_a);

G_ship = tf([1/14, 1], [1, 7, 12, 0]);
K_ship = 11.32754;
y_ship = step(feedback(K_ship * G_ship, 1), t_a);
p_ship = pole(feedback(K_ship * G_ship, 1));
fprintf('Fig2(c) ship Mp=%.4f%%, poles_real=[%.5f, %.5f, %.5f]\n', ...
        (max(y_ship) - 1) * 100, p_ship(1), real(p_ship(2)), real(p_ship(3)));

fid = fopen(fullfile(out_dir, '2026-step-compare.csv'), 'w');
fprintf(fid, 't,y_pd,y_tach,y_3rd,y_ship\n');
for idx = 1:length(t_a)
  fprintf(fid, '%.4f,%.6f,%.6f,%.6f,%.6f\n', ...
          t_a(idx), y_pd(idx), y_tach(idx), y_3rd(idx), y_ship(idx));
end
fclose(fid);

% Full complex root-locus branch coordinates for Fig 1(b), 1(c), 2(a), 2(c)
fid_br = fopen(fullfile(out_dir, '2026-rlocus-branches.csv'), 'w');
fprintf(fid_br, 'system,gain,branch_idx,re,im\n');

function dump_rlocus(fid, sys_name, num_p, den_p, gains)
  nd = length(den_p);
  nn = length(num_p);
  num_pad = [zeros(1, nd - nn), num_p];
  prev_r = [];
  for k = gains
    r = roots(den_p + k * num_pad);
    if isempty(prev_r)
      [~, order] = sort(real(r), 'descend');
      r_ord = r(order);
    else
      % Greedy nearest-neighbor match for smooth branch continuity
      used = false(length(r), 1);
      r_ord = zeros(size(r));
      for bi = 1:length(prev_r)
        best_j = 0; best_d = Inf;
        for j = 1:length(r)
          if ~used(j)
            d = abs(r(j) - prev_r(bi));
            if d < best_d
              best_d = d; best_j = j;
            end
          end
        end
        used(best_j) = true;
        r_ord(bi) = r(best_j);
      end
    end
    prev_r = r_ord;
    for bi = 1:length(r_ord)
      fprintf(fid, '%s,%.6f,%d,%.6f,%.6f\n', sys_name, k, bi, real(r_ord(bi)), imag(r_ord(bi)));
    end
  end
end

gains_std  = unique(sort([0, logspace(-2, 2.4, 300), 1.0, 2.0, 3.0]));
gains_cond = unique(sort([0, linspace(0.01, 10.0, 400), 1.0, 2.0, 3.0]));
gains_ship = unique(sort([0, logspace(-1, 2.4, 300), 11.32754]));

dump_rlocus(fid_br, 'L0',       [1],       [1, 7, 12, 0],     gains_std);
dump_rlocus(fid_br, 'L_zero',   [1, 1],    [1, 7, 12, 0],     gains_std);
dump_rlocus(fid_br, 'L_pole',   [1],       [1, 8, 19, 12, 0], gains_std);
dump_rlocus(fid_br, 'car_p',    [1],       [1, 0, -1],        gains_std);
dump_rlocus(fid_br, 'car_tach', [1],       [1, 2, -1],        gains_std);
dump_rlocus(fid_br, 'cond_stab',[1, 1],    [1, 2, 5, 1, 3],   gains_cond);
dump_rlocus(fid_br, 'ship_lead',[1/14, 1], [1, 7, 12, 0],     gains_ship);
fclose(fid_br);

for K = [0.8, 1.0, 2.0, 3.0, 3.5]
  r_cond = roots([1, 2, 5, 1 + K, 3 + K]);
  fprintf('Fig2(a) K=%.1f max_real=%+.6f\n', K, max(real(r_cond)));
end

% Fig 3-4-2(b): short (0-5s) and long (0-400s) dipole step responses
G_base = feedback(tf(1, [1, 1]), 1);
G_dip  = feedback(tf([1, 0.02], conv([1, 0.002], [1, 1])), 1);

t_short = linspace(0, 5, 251)';
y_base_s = step(G_base, t_short);
y_dip_s  = step(G_dip, t_short);
fid_s = fopen(fullfile(out_dir, '2026-dipole-short.csv'), 'w');
fprintf(fid_s, 't,y_base,y_dipole\n');
for idx = 1:length(t_short)
  fprintf(fid_s, '%.4f,%.6f,%.6f\n', t_short(idx), y_base_s(idx), y_dip_s(idx));
end
fclose(fid_s);

t_long = linspace(0, 400, 801)';
y_base_l = step(G_base, t_long);
y_dip_l  = step(G_dip, t_long);
fid_l = fopen(fullfile(out_dir, '2026-dipole-long.csv'), 'w');
fprintf(fid_l, 't,y_base,y_dipole\n');
for idx = 1:length(t_long)
  fprintf(fid_l, '%.2f,%.6f,%.6f\n', t_long(idx), y_base_l(idx), y_dip_l(idx));
end
fclose(fid_l);

fprintf('Fig2(b) dipole poles=[%.5f, %.5f], dcgain=%.5f\n', ...
        min(real(pole(G_dip))), max(real(pole(G_dip))), dcgain(G_dip));
