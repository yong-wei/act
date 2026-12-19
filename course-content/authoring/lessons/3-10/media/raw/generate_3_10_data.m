pkg load control;
D = fullfile(fileparts(mfilename('fullpath')), 'data');
if ~exist(D, 'dir'); mkdir(D); endif
s = tf('s');

% Nominal L0(s) = 14.625 / (s*(s+2)*(s+6))
L0 = 14.625 / (s * (s + 2) * (s + 6));
T0 = feedback(L0, 1);
S0 = feedback(1, L0);
T2 = 2.25 / (s^2 + 1.5*s + 2.25);

w = logspace(-1.5, 1.8, 800)';
[mL0, pL0] = bode(L0, w); mL0 = squeeze(mL0); pL0 = squeeze(pL0);
[mT0, ~]   = bode(T0, w); mT0 = squeeze(mT0);
[mS0, ~]   = bode(S0, w); mS0 = squeeze(mS0);
[mT2, ~]   = bode(T2, w); mT2 = squeeze(mT2);
csvwrite(fullfile(D, 'bode_nominal.csv'), [w, 20*log10(mL0), pL0, mT0, mS0, mT2]);

% Elastic mode Gf = 16 / (s^2 + 0.8*s + 16), K*=14.625 vs K*=36
Gf = 16 / (s^2 + 0.8*s + 16);
Lf_nom = L0 * Gf;
Lf_bad = (36 / 14.625) * L0 * Gf;
L0_bad = (36 / 14.625) * L0;
[mLfn, pLfn] = bode(Lf_nom, w); mLfn = squeeze(mLfn); pLfn = squeeze(pLfn);
[mLfb, pLfb] = bode(Lf_bad, w); mLfb = squeeze(mLfb); pLfb = squeeze(pLfb);
csvwrite(fullfile(D, 'bode_elastic.csv'), [w, 20*log10(mLfn), pLfn, 20*log10(mLfb), pLfb]);

t = (0:0.002:7.0)';
yfn = step(feedback(Lf_nom, 1), t);
y0b = step(feedback(L0_bad, 1), t);
yfb = step(feedback(Lf_bad, 1), t);
csvwrite(fullfile(D, 'step_elastic.csv'), [t(1:5:end), yfn(1:5:end), y0b(1:5:end), yfb(1:5:end)]);

% CO2 Perturbation corners
corners = [1.0 1.0; 0.8 0.8; 0.8 1.2; 1.2 0.8; 1.2 1.2];
t_co = (0:0.001:8.0)';
S_steps = t_co(1:10:end);
M_bodes = w;
for idx = 1:rows(corners)
  g = corners(idx, 1); q = corners(idx, 2);
  Lc = (14.625 * g / q) / (s * (s + 2/q) * (s + 6));
  Tc = feedback(Lc, 1);
  [~, pmc, ~, wcc] = margin(Lc);
  [mc, ~] = bode(Tc, w); mc = squeeze(mc);
  yc = step(Tc, t_co);
  os = (max(yc) - 1) * 100;
  ts = t_co(find(abs(yc - 1) > 0.05, 1, 'last'));
  printf('Corner g=%.1f q=%.1f: wc=%.4f, PM=%.2f, Mr=%.4f, OS=%.2f%%, ts5=%.4f\n', g, q, wcc, pmc, max(mc), os, ts);
  S_steps = [S_steps, yc(1:10:end)];
  M_bodes = [M_bodes, mc];
endfor
csvwrite(fullfile(D, 'co2_corners_step.csv'), S_steps);
csvwrite(fullfile(D, 'co2_corners_freq.csv'), M_bodes);

% Path g = q = 1 + delta
deltas = (0:0.004:0.20)';
path_out = zeros(length(deltas), 5);
for i = 1:length(deltas)
  d = deltas(i); g = 1+d; q = 1+d;
  Lp = (14.625 * g / q) / (s * (s + 2/q) * (s + 6));
  Tp = feedback(Lp, 1);
  [~, pmp, ~, ~] = margin(Lp);
  [mp, ~] = bode(Tp, w); mp = squeeze(mp);
  yp = step(Tp, t_co);
  osp = (max(yp) - 1) * 100;
  tsp = t_co(find(abs(yp - 1) > 0.05, 1, 'last'));
  path_out(i, :) = [d*100, osp, tsp, max(mp), pmp];
endfor
csvwrite(fullfile(D, 'co2_path.csv'), path_out);
printf('3-10 self-contained data OK\n');

% Exact root finding for nominal wr, wb & CO2 threshold crossings along g=q=1+delta
magT = @(w) abs(14.625 ./ (14.625 - 8*w.^2 + 1j*w.*(12 - w.^2)));
wr_ex = fminbnd(@(w) -magT(w), 0.5, 1.5); Mr_ex = magT(wr_ex);
wb_ex = fzero(@(w) magT(w) - 1/sqrt(2), [1.0, 2.5]);
printf('Exact nominal: wr=%.6f, Mr=%.6f, wb=%.6f\n', wr_ex, Mr_ex, wb_ex);
d_os = fzero(@(d) (max(step(feedback((14.625)/(s*(s+2/(1+d))*(s+6)), 1), t_co)) - 1)*100 - 20, [0.05, 0.12]);
d_pm = fzero(@(d) nthargout(2, @margin, (14.625)/(s*(s+2/(1+d))*(s+6))) - 45, [0.12, 0.19]);
printf('Exact path crossings: OS=20%% at +%.4f%%, PM=45deg at +%.4f%%\n', d_os*100, d_pm*100);
