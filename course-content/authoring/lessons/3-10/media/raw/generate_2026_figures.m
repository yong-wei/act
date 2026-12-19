% 2026 版 3-10 综合实验：闭环频域指标、S/T 水床、五阶弹性模态与 CO2 摄动（MATLAB / GNU Octave 双兼容）
if exist('OCTAVE_VERSION', 'builtin')
  pkg load control;
end

script_dir = fileparts(mfilename('fullpath'));
out_dir = fullfile(script_dir, 'generated-data');
if ~exist(out_dir, 'dir')
  mkdir(out_dir);
end

s = tf('s');
L0 = 14.625 / (s * (s + 2) * (s + 6));
w = logspace(-1.3, 1.5, 400)';
jw = 1j * w;
L0_jw = 14.625 ./ (jw .* (jw + 2) .* (jw + 6));
S0_jw = 1 ./ (1 + L0_jw);
T0_jw = L0_jw ./ (1 + L0_jw);
fid1 = fopen(fullfile(out_dir, '2026-closed-loop-st.csv'), 'w');
fprintf(fid1, 'w,magL_dB,magT_dB,absS,absT,absSum\n');
for i = 1:length(w)
  fprintf(fid1, '%.6f,%.6f,%.6f,%.6f,%.6f,%.6f\n', ...
    w(i), 20*log10(abs(L0_jw(i))), 20*log10(abs(T0_jw(i))), ...
    abs(S0_jw(i)), abs(T0_jw(i)), abs(S0_jw(i)) + abs(T0_jw(i)));
end
fclose(fid1);

% Five-order flex mode (wf=4, zetaf=0.1) step & bode comparison: K*=14.625 vs 36
Gf = 16 / (s^2 + 0.8*s + 16);
t = linspace(0, 7, 701)';
y_nom = step(feedback(L0 * Gf, 1), t);
y_hi  = step(feedback((36 / 14.625) * L0 * Gf, 1), t);
y_no  = step(feedback((36 / 14.625) * L0, 1), t);
fid2 = fopen(fullfile(out_dir, '2026-flex-step.csv'), 'w');
fprintf(fid2, 't,y_nom_flex,y_36_flex,y_36_noflex\n');
for i = 1:length(t)
  fprintf(fid2, '%.4f,%.6f,%.6f,%.6f\n', t(i), y_nom(i), y_hi(i), y_no(i));
end
fclose(fid2);

% CO2 corners (g, q) in {0.8, 1.2} plus nominal (1, 1)
corners = [1.0 1.0; 0.8 0.8; 0.8 1.2; 1.2 0.8; 1.2 1.2];
Y = zeros(length(t), 5);
for c = 1:5
  g = corners(c, 1); q = corners(c, 2);
  Lc = (14.625 * g / q) / (s * (s + 2 / q) * (s + 6));
  Y(:, c) = step(feedback(Lc, 1), t);
end
fid3 = fopen(fullfile(out_dir, '2026-co2-corners.csv'), 'w');
fprintf(fid3, 't,y_nom,y_08_08,y_08_12,y_12_08,y_12_12\n');
for i = 1:length(t)
  fprintf(fid3, '%.4f,%.6f,%.6f,%.6f,%.6f,%.6f\n', t(i), Y(i,1), Y(i,2), Y(i,3), Y(i,4), Y(i,5));
end
fclose(fid3);

[~, pm0, ~, wc0] = margin(L0);
[gmf, ~, wcgf, ~] = margin(L0 * Gf);
fprintf('3-10 CSV exported: wc0=%.4f, PM0=%.2f, Flex4_Kcrit=%.4f (wcg=%.4f), y36_max=%.3f\n', ...
  wc0, pm0, 14.625*gmf, wcgf, max(abs(y_hi)));
