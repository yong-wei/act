% 2026 版 3-7 实验：高阶参数稳定域求解与纯时延稳定边界对比（MATLAB / GNU Octave 双兼容）
if exist('OCTAVE_VERSION', 'builtin')
  pkg load control;
end

script_dir = fileparts(mfilename('fullpath'));
out_dir = fullfile(script_dir, 'generated-data');
if ~exist(out_dir, 'dir')
  mkdir(out_dir);
end

% Task 1: 4th-order system s^4 + 6s^3 + (11+a)s^2 + (6+2a)s + K = 0
a_grid = linspace(-3.5, 4.0, 151)';
fid1 = fopen(fullfile(out_dir, '2026-routh-boundaries.csv'), 'w');
fprintf(fid1, 'a,K_abs_max,K_shift_min,K_shift_max\n');
for i = 1:length(a_grid)
  a = a_grid(i);
  k_abs = (a > -3) * (2/9 * (a + 15) * (a + 3));
  if a > -25/24
    k_smin = 7*a/16 + 231/256;
    k_smax = 21*a^2/100 + 21*a/8 + 189/64;
  else
    k_smin = NaN;
    k_smax = NaN;
  end
  fprintf(fid1, '%.6f,%.6f,%.6f,%.6f\n', a, k_abs, k_smin, k_smax);
end
fclose(fid1);

% Task 1: a=0 step responses for K = [2, 2.953125, 4, 10, 12]
t_step = linspace(0, 22, 441)';
Ks = [2.0, 2.953125, 4.0, 10.0, 12.0];
Y = zeros(length(t_step), length(Ks));
for j = 1:length(Ks)
  Gcl = tf(Ks(j), [1, 6, 11, 6, Ks(j)]);
  Y(:, j) = step(Gcl, t_step);
end
fid2 = fopen(fullfile(out_dir, '2026-routh-steps.csv'), 'w');
fprintf(fid2, 't,y_K2,y_K2953,y_K4,y_K10,y_K12\n');
for i = 1:length(t_step)
  fprintf(fid2, '%.4f,%.6f,%.6f,%.6f,%.6f,%.6f\n', t_step(i), Y(i,1), Y(i,2), Y(i,3), Y(i,4), Y(i,5));
end
fclose(fid2);

% Task 2: Pure delay L(s) = 2 e^(-tau*s) / [s(0.5s+1)] vs 1st-order Pade at tau=0.60
s = tf('s');
L0 = 2 / (s * (0.5*s + 1));
[Gm0, Pm0, Wg0, Wc0] = margin(L0);
tau_max = (Pm0 * pi / 180) / Wc0;
w = logspace(-0.3, 1.0, 400)';
[re0, im0] = nyquist(L0, w); re0 = squeeze(re0); im0 = squeeze(im0);
L0_c = re0 + 1i * im0;
taus = [0.8 * tau_max, tau_max, 0.60];
fid3 = fopen(fullfile(out_dir, '2026-delay-nyquist.csv'), 'w');
fprintf(fid3, 'w,re_t1,im_t1,re_t2,im_t2,re_t3,im_t3,re_p06,im_p06\n');
Lp06 = L0 * tf([-0.3, 1], [0.3, 1]);
[rep, imp] = nyquist(Lp06, w); rep = squeeze(rep); imp = squeeze(imp);
for i = 1:length(w)
  c1 = L0_c(i) * exp(-1i * w(i) * taus(1));
  c2 = L0_c(i) * exp(-1i * w(i) * taus(2));
  c3 = L0_c(i) * exp(-1i * w(i) * taus(3));
  fprintf(fid3, '%.6f,%.6f,%.6f,%.6f,%.6f,%.6f,%.6f,%.6f,%.6f\n', ...
    w(i), real(c1), imag(c1), real(c2), imag(c2), real(c3), imag(c3), rep(i), imp(i));
end
fclose(fid3);

fprintf('3-7 CSV exported: Wc=%.6f, Pm=%.4f deg, tau_max=%.6f s, tau_pade=%.6f s\n', ...
  Wc0, Pm0, tau_max, (sqrt(5)-1)/2);
