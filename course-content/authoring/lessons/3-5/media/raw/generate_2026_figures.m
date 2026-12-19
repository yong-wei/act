% 2026 版 3-5 讲义配图数值复核与 4 子图完整数据导出脚本
% 导出文件（均位于 generated-data/）：
%   - 2026-bode-st.csv          (图 3-5-1(a) 标杆 P=1/(s+1), C=9 的 |S|, |T|, |CS|)
%   - 2026-cruise-step.csv      (图 3-5-1(b) 负载 -0.2 与对象 -20% 有限摄动开闭环响应)
%   - 2026-disturbance-int.csv  (图 3-5-2(a) 同极点 s^2+s+9=0 下上游/下游积分扰动误差)
%   - 2026-cascade-step.csv     (图 3-5-2(b) 单回路 vs 串级快速比例副环二次扰动抑制)
% 可由同目录 render_2026_figures.py 消费以上 CSV 完整重建 4 幅验证子图。

if exist('OCTAVE_VERSION', 'builtin')
  pkg load control;
end

out_dir = fullfile(fileparts(mfilename('fullpath')), 'generated-data');
if ~exist(out_dir, 'dir')
  mkdir(out_dir);
end

s = tf('s');

% Fig 3-5-1(a): P=1/(s+1), C=9 -> S, T, CS
w = logspace(-2, 3, 400);
S_jw  = (1i * w + 1) ./ (1i * w + 10);
T_jw  = 9 ./ (1i * w + 10);
CS_jw = 9 * (1i * w + 1) ./ (1i * w + 10);
fid1 = fopen(fullfile(out_dir, '2026-bode-st.csv'), 'w');
fprintf(fid1, 'omega,mag_S,mag_T,mag_CS\n');
for idx = 1:length(w)
  fprintf(fid1, '%.6e,%.6f,%.6f,%.6f\n', w(idx), abs(S_jw(idx)), abs(T_jw(idx)), abs(CS_jw(idx)));
end
fclose(fid1);

% Fig 3-5-1(b): di=-0.2 drop & g=0.8 (-20% perturbation)
t_b = linspace(0, 5.5, 276)';
y_ol_d = step(tf(-0.2, [1, 1]), t_b);
y_cl_d = step(tf(-0.2, [1, 10]), t_b);
y_ol_nom = step(tf(1.0, [1, 1]), t_b);
y_ol_prt = step(tf(0.8, [1, 1]), t_b);
y_cl_nom = step(tf(9.0, [1, 10]), t_b);
y_cl_prt = step(tf(7.2, [1, 8.2]), t_b);
fid2 = fopen(fullfile(out_dir, '2026-cruise-step.csv'), 'w');
fprintf(fid2, 't,y_ol_d,y_cl_d,y_ol_nom,y_ol_prt,y_cl_nom,y_cl_prt\n');
for idx = 1:length(t_b)
  fprintf(fid2, '%.4f,%.6f,%.6f,%.6f,%.6f,%.6f,%.6f\n', ...
          t_b(idx), y_ol_d(idx), y_cl_d(idx), y_ol_nom(idx), y_ol_prt(idx), y_cl_nom(idx), y_cl_prt(idx));
end
fclose(fid2);
fprintf('Fig1(b) CL nom=%.5f, pert=%.5f, rel=%.4f%%\n', ...
        dcgain(tf(9.0, [1, 10])), dcgain(tf(7.2, [1, 8.2])), ...
        (dcgain(tf(7.2, [1, 8.2])) / dcgain(tf(9.0, [1, 10])) - 1) * 100);

% Fig 3-5-2(a): Same char poly s^2+s+9=0, integrator upstream vs downstream
t_d = linspace(0, 10, 501)';
e_up   = step(tf([-1, 0], [1, 1, 9]), t_d);
e_down = step(tf(-1, [1, 1, 9]), t_d);
fid3 = fopen(fullfile(out_dir, '2026-disturbance-int.csv'), 'w');
fprintf(fid3, 't,e_up,e_down\n');
for idx = 1:length(t_d)
  fprintf(fid3, '%.4f,%.6f,%.6f\n', t_d(idx), e_up(idx), e_down(idx));
end
fclose(fid3);
fprintf('Fig2(a) up_end=%.6f, down_end=%.6f\n', e_up(end), e_down(end));

% Fig 3-5-2(b): Single loop vs cascade (Ki=9, prescale 10/9 -> Ti=1/(0.01s+1))
Pi = 1/(0.1*s+1); Po = 1/(s+1); Co = 5/s;
PiSi = 1/(0.1*s+10); Ti = 1/(0.01*s+1);
G_single = minreal((Pi*Po)/(1 + Co*Pi*Po));
G_casc   = minreal((PiSi*Po)/(1 + Co*Ti*Po));
t_c = linspace(0, 8, 401)';
y_single = step(G_single, t_c);
y_casc   = step(G_casc, t_c);
fid4 = fopen(fullfile(out_dir, '2026-cascade-step.csv'), 'w');
fprintf(fid4, 't,y_single,y_casc\n');
for idx = 1:length(t_c)
  fprintf(fid4, '%.4f,%.6f,%.6f\n', t_c(idx), y_single(idx), y_casc(idx));
end
fclose(fid4);
fprintf('Fig2(b) single_peak=%.4f, casc_peak=%.4f\n', max(abs(y_single)), max(abs(y_casc)));
