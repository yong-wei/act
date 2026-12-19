% 2026 版 3-6 奈奎斯特稳定判据、对数频率判据与稳定裕度可复现数据导出脚本（MATLAB / GNU Octave 双兼容）
if exist('OCTAVE_VERSION', 'builtin')
  pkg load control;
end

script_dir = fileparts(mfilename('fullpath'));
out_dir = fullfile(script_dir, 'generated-data');
if ~exist(out_dir, 'dir')
  mkdir(out_dir);
end

s = tf('s');
w = logspace(-1, 2, 1000)';
G4 = 4 / (s * (0.5*s + 1) * (0.2*s + 1));
G7 = 7 / (s * (0.5*s + 1) * (0.2*s + 1));
[Gm4, Pm4, Wg4, Wc4] = margin(G4);
tau_crit = (Pm4 * pi / 180) / Wc4;

[re4, im4] = nyquist(G4, w); re4 = squeeze(re4); im4 = squeeze(im4);
[re7, im7] = nyquist(G7, w); re7 = squeeze(re7); im7 = squeeze(im7);
[mag4, ph4] = bode(G4, w); mag4 = squeeze(mag4); ph4 = squeeze(ph4);
mag4_db = 20 * log10(mag4);

delay_resp = exp(-1i * w * tau_crit) .* (re4 + 1i * im4);
red = real(delay_resp);
imd = imag(delay_resp);

fid = fopen(fullfile(out_dir, '2026-nyquist-bode.csv'), 'w');
fprintf(fid, 'w,re4,im4,re7,im7,red,imd,mag4_db,ph4_deg\n');
for k = 1:length(w)
  fprintf(fid, '%.8g,%.8g,%.8g,%.8g,%.8g,%.8g,%.8g,%.8g,%.8g\n', ...
    w(k), re4(k), im4(k), re7(k), im7(k), red(k), imd(k), mag4_db(k), ph4(k));
end
fclose(fid);

% Export benchmark G = K / [s(0.5s+1)(0.2s+1)] summary metrics
fid2 = fopen(fullfile(out_dir, '2026-summary-metrics.csv'), 'w');
fprintf(fid2, 'case_name,K,Wc,Pm_deg,Wg,Gm,Kg_dB,tau_crit_s,max_re_pole\n');
for K = [2, 4, 7, 9]
  GK = K / (s * (0.5*s + 1) * (0.2*s + 1));
  [GmK, PmK, WgK, WcK] = margin(GK);
  mr = max(real(pole(feedback(GK, 1))));
  fprintf(fid2, 'benchmark,%.4f,%.6f,%.6f,%.6f,%.6f,%.6f,%.6f,%.6f\n', ...
    K, WcK, PmK, WgK, GmK, 20*log10(GmK), (PmK*pi/180)/WcK, mr);
end
fclose(fid2);

fprintf('3-6 CSV exported: Wc=%.4f, Pm=%.3f deg, Wg=%.4f, Gm=%.4f (%.3f dB), tau_crit=%.6f s\n', ...
  Wc4, Pm4, Wg4, Gm4, 20*log10(Gm4), tau_crit);
