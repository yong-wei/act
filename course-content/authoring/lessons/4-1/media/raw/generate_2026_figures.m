% 2026 版 4-1：工程设计任务与约束表达（MATLAB / GNU Octave 双兼容复算与核验数据导出）
if exist('OCTAVE_VERSION', 'builtin'); pkg load control; end
s = tf('s');
out_dir = fileparts(mfilename('fullpath'));
data_dir = fullfile(out_dir, 'generated-data');
if ~exist(data_dir, 'dir'); mkdir(data_dir); end

% 1. Dorf P(s) = 1/(s+1)^2, wn = 10: No-Gp vs ITAE+Gp vs Deadbeat+Gp
t = (0:0.0005:10)';
T_Ino = (15.5*s^2 + 214*s + 1000) / (s^3 + 17.5*s^2 + 215*s + 1000);
T_I = 1000 / (s^3 + 17.5*s^2 + 215*s + 1000);
T_D = 1000 / (s^3 + 19.0*s^2 + 220*s + 1000);
U_I = 1000*(s + 1)^2 / (s^3 + 17.5*s^2 + 215*s + 1000);
U_D = 1000*(s + 1)^2 / (s^3 + 19.0*s^2 + 220*s + 1000);

yIno = step(T_Ino, t); yI = step(T_I, t); yD = step(T_D, t);
uI = step(U_I, t); uD = step(U_D, t);
ts_fn = @(y, b) t(find(abs(y - 1) > b, 1, 'last'));

fprintf('=== BENCHMARK P=1/(s+1)^2, wn=10 ===\n');
fprintf('No-Gp OS=%.4f%%\n', (max(yIno) - 1)*100);
fprintf('ITAE+Gp: OS=%.3f%% min_after=%.3f%% ts2=%.3fs ts5=%.3fs max|u|=%.3f min_u=%.2f ITAE=%.5f Jdu=%.2f\n', ...
  (max(yI)-1)*100, (min(yI(t>0.5))-1)*100, ts_fn(yI,0.02), ts_fn(yI,0.05), ...
  max(abs(uI)), min(uI), trapz(t, t.*abs(1-yI)), trapz(t, (uI-1).^2));
fprintf('Dead+Gp: OS=%.3f%% min_after=%.3f%% ts2=%.3fs ts5=%.3fs max|u|=%.3f min_u=%.2f ITAE=%.5f Jdu=%.2f\n', ...
  (max(yD)-1)*100, (min(yD(t>0.5))-1)*100, ts_fn(yD,0.02), ts_fn(yD,0.05), ...
  max(abs(uD)), min(uD), trapz(t, t.*abs(1-yD)), trapz(t, (uD-1).^2));
fprintf('Jdu saving=%.2f%%\n', (1 - trapz(t, (uD-1).^2)/trapz(t, (uI-1).^2))*100);
fprintf('C_I zero roots:\n'); disp(roots([15.5, 214, 1000]));

% 2. Double-integrator cap P=1/s^2, C_Omega
fprintf('=== DOUBLE INTEGRATOR CAP ===\n');
t_b = (0:0.0005:2)';
cap_rows = zeros(4, 2);
wcs = [2, 4, 5, 6];
for k = 1:length(wcs)
  wc = wcs(k);
  U_b = wc^2 * s^2 * (3*s + wc) / (s + wc)^3;
  u_b = step(U_b, t_b);
  cap_rows(k, :) = [wc, max(abs(u_b))];
  fprintf('wc=%d -> max|u|=%.4f\n', wc, max(abs(u_b)));
end

% 3. Posttest Q3 new plant: P_new(s)=1/(s+2)^2, wn=8 rad/s
wn2 = 8;
T_I2 = wn2^3 / (s^3 + 1.75*wn2*s^2 + 2.15*wn2^2*s + wn2^3);
T_D2 = wn2^3 / (s^3 + 1.90*wn2*s^2 + 2.20*wn2^2*s + wn2^3);
U_I2 = wn2^3*(s + 2)^2 / (s^3 + 1.75*wn2*s^2 + 2.15*wn2^2*s + wn2^3);
U_D2 = wn2^3*(s + 2)^2 / (s^3 + 1.90*wn2*s^2 + 2.20*wn2^2*s + wn2^3);
yI2 = step(T_I2, t); yD2 = step(T_D2, t);
uI2 = step(U_I2, t); uD2 = step(U_D2, t);
fprintf('=== POSTTEST NEW P=1/(s+2)^2, wn=8 ===\n');
fprintf('ITAE+Gp: OS=%.3f%% min_after=%.3f%% ts2=%.3fs ts5=%.3fs max|u|=%.3f ITAE=%.5f Jdu=%.2f\n', ...
  (max(yI2)-1)*100, (min(yI2(t>0.6))-1)*100, ts_fn(yI2,0.02), ts_fn(yI2,0.05), ...
  max(abs(uI2)), trapz(t, t.*abs(1-yI2)), trapz(t, (uI2-4).^2));
fprintf('Dead+Gp: OS=%.3f%% min_after=%.3f%% ts2=%.3fs ts5=%.3fs max|u|=%.3f ITAE=%.5f Jdu=%.2f\n', ...
  (max(yD2)-1)*100, (min(yD2(t>0.6))-1)*100, ts_fn(yD2,0.02), ts_fn(yD2,0.05), ...
  max(abs(uD2)), trapz(t, t.*abs(1-yD2)), trapz(t, (uD2-4).^2));

% 4. Dorf Table 12.3 G(s)=1/[s(s+1)] with 3rd-order ITAE + prefilter
fprintf('=== DORF TABLE 12.3 CHECK ===\n');
for wn_d = [10, 20, 40]
  T_d = wn_d^3 / (s^3 + 1.75*wn_d*s^2 + 2.15*wn_d^2*s + wn_d^3);
  U_d = wn_d^3 * s * (s + 1) / (s^3 + 1.75*wn_d*s^2 + 2.15*wn_d^2*s + wn_d^3);
  y_d = step(T_d, t); u_d = step(U_d, t);
  fprintf('wn=%d -> ts2=%.3fs max|u|=%.3f\n', wn_d, ts_fn(y_d, 0.02), max(abs(u_d)));
end

% Export compact verification CSVs
idx = 1:20:2401; % 0..1.2s at dt=0.01s
fid1 = fopen(fullfile(data_dir, 'verify_4_1_thermal.csv'), 'w');
fprintf(fid1, 't,y_nogp,y_itae,y_deadbeat,u_itae,u_deadbeat\n');
for ii = idx
  fprintf(fid1, '%.4f,%.6f,%.6f,%.6f,%.6f,%.6f\n', t(ii), yIno(ii), yI(ii), yD(ii), uI(ii), uD(ii));
end
fclose(fid1);

fid2 = fopen(fullfile(data_dir, 'verify_4_1_cap.csv'), 'w');
fprintf(fid2, 'wc,u_max\n');
for k = 1:size(cap_rows, 1)
  fprintf(fid2, '%.1f,%.4f\n', cap_rows(k,1), cap_rows(k,2));
end
fclose(fid2);
