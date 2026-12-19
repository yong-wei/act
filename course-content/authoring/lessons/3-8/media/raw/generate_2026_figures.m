% 2026 版 3-8 实验：根轨迹读图验证与主导极点失效反例实验（MATLAB / GNU Octave 双兼容）
if exist('OCTAVE_VERSION', 'builtin')
  pkg load control;
end

script_dir = fileparts(mfilename('fullpath'));
out_dir = fullfile(script_dir, 'generated-data');
if ~exist(out_dir, 'dir')
  mkdir(out_dir);
end

% Task 1: Benchmark G(s)=K*/[s(s+2)(s+6)] at zeta=0.5 (K*=14.625)
T3 = tf(14.625, [1, 8, 12, 14.625]);
T2 = tf(2.25, [1, 1.5, 2.25]);
t = linspace(0, 8, 401)';
y3 = step(T3, t);
y2 = step(T2, t);
fid1 = fopen(fullfile(out_dir, '2026-heading-step.csv'), 'w');
fprintf(fid1, 't,y_T3,y_T2\n');
for i = 1:length(t)
  fprintf(fid1, '%.4f,%.6f,%.6f\n', t(i), y3(i), y2(i));
end
fclose(fid1);

% Task 2: Three counterexample switches sharing dominant poles -0.75 +/- j1.2990
yA_lhp = step(T3 * tf([1/0.8, 1], 1), t);
yA_rhp = step(T3 * tf([-1/1.5, 1], 1), t);
yB_09  = step(T3 * tf([1/0.9, 1], [1, 1]), t);
yB_08  = step(T3 * tf([1/0.8, 1], [1, 1]), t);
yC_60  = step(T2 * tf(4.5, [1, 4.5]), t);
yC_50  = step(T2 * tf(3.75, [1, 3.75]), t);
yC_22  = step(T2 * tf(1.65, [1, 1.65]), t);
fid2 = fopen(fullfile(out_dir, '2026-counterexample-switches.csv'), 'w');
fprintf(fid2, 't,y_T3,yA_lhp,yA_rhp,yB_09,yB_08,yC_60,yC_50,yC_22\n');
for i = 1:length(t)
  fprintf(fid2, '%.4f,%.6f,%.6f,%.6f,%.6f,%.6f,%.6f,%.6f,%.6f\n', ...
    t(i), y3(i), yA_lhp(i), yA_rhp(i), yB_09(i), yB_08(i), yC_60(i), yC_50(i), yC_22(i));
end
fclose(fid2);

fprintf('3-8 CSV exported: T3_OS=%.2f%%, A_LHP=%.2f%%, A_RHP_min=%.4f, B08=%.2f%%, C22=%.2f%%\n', ...
  (max(y3)-1)*100, (max(yA_lhp)-1)*100, min(yA_rhp), (max(yB_08)-1)*100, (max(yC_22)-1)*100);
