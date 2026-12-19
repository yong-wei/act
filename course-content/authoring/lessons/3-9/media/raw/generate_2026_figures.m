% 2026 版 3-9 实验：四版本对比、RHP 零点对照与 Car Lab 平衡内环挑战（MATLAB / GNU Octave 双兼容）
if exist('OCTAVE_VERSION', 'builtin')
  pkg load control;
end

script_dir = fileparts(mfilename('fullpath'));
out_dir = fullfile(script_dir, 'generated-data');
if ~exist(out_dir, 'dir')
  mkdir(out_dir);
end

s = tf('s');
P = 1 / (s * (s + 1));

% 1. Four-version P(s)=1/[s(s+1)] step & smooth reference r(t)=1-exp(-t) control signals
sys_P    = feedback(0.5 * P, 1);
sys_PD   = tf([1, 2], [1, 2, 2]);
sys_Tach = tf(2, [1, 2, 2]);
sys_Lead = feedback(((11*s + 20)/(s + 11)) * P, 1);
t1 = linspace(0, 8, 1601)';
y_P = step(sys_P, t1);
y_PD = step(sys_PD, t1);
y_Tach = step(sys_Tach, t1);
y_Lead = step(sys_Lead, t1);
u_P = impulse(tf(0.5, [1, 1, 0.5]), t1);
u_PD = impulse(sys_PD, t1);
u_Tach = impulse(sys_Tach, t1);
u_Lead = impulse(tf([11, 20], [1, 12, 22, 20]), t1);
fid1 = fopen(fullfile(out_dir, '2026-four-versions.csv'), 'w');
fprintf(fid1, 't,y_P,y_PD,y_Tach,y_Lead,u_P,u_PD,u_Tach,u_Lead\n');
for i = 1:length(t1)
  fprintf(fid1, '%.4f,%.6f,%.6f,%.6f,%.6f,%.6f,%.6f,%.6f,%.6f\n', ...
    t1(i), y_P(i), y_PD(i), y_Tach(i), y_Lead(i), u_P(i), u_PD(i), u_Tach(i), u_Lead(i));
end
fclose(fid1);

% 2. RHP non-minimum phase fixed-pole comparison & Car Lab disturbance recovery
yR4 = step(tf([-0.5, 2], [1, 2, 2]), t1);
yR2 = step(tf([-1.0, 2], [1, 2, 2]), t1);
yR1 = step(tf([-2.0, 2], [1, 2, 2]), t1);
yL2 = step(tf([ 1.0, 2], [1, 2, 2]), t1);
Kp = 3; Kd = 2;
G_dist = tf(0.1, [1, Kd, Kp - 1]);
theta = impulse(G_dist, t1);
theta_dot = impulse(s * G_dist, t1);
u_car = -Kp * theta - Kd * theta_dot;
fid2 = fopen(fullfile(out_dir, '2026-rhp-and-car.csv'), 'w');
fprintf(fid2, 't,yL2,yR4,yR2,yR1,theta,u_car\n');
for i = 1:length(t1)
  fprintf(fid2, '%.4f,%.6f,%.6f,%.6f,%.6f,%.6f,%.6f\n', ...
    t1(i), yL2(i), yR4(i), yR2(i), yR1(i), theta(i), u_car(i));
end
fclose(fid2);

% 3. Car Lab Nyquist L_car(s)=(3+2s)/(s^2-1)
w_c = logspace(-2, 2, 600)';
s_c = 1j * w_c;
L_car = (3 + 2 * s_c) ./ (s_c.^2 - 1);
fid3 = fopen(fullfile(out_dir, '2026-car-nyquist.csv'), 'w');
fprintf(fid3, 'w,re,im\n');
for i = 1:length(w_c)
  fprintf(fid3, '%.6f,%.6f,%.6f\n', w_c(i), real(L_car(i)), imag(L_car(i)));
end
fclose(fid3);

fprintf('3-9 CSV exported: PD_u=%.4f, Tach_u=%.4f, RHP1_min=%.4f, Car_max_th=%.5f, Car_max_u=%.4f\n', ...
  max(abs(u_PD)), max(abs(u_Tach)), min(yR1), max(abs(theta)), max(abs(u_car)));
