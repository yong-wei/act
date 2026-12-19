% generate_2026_figures.m — 4-3 前馈复合控制、模型失配边界与局部反馈去敏 独立核验脚本
% 兼容 MATLAB 与 GNU Octave（Octave 下自动加载 control 包）
if exist('OCTAVE_VERSION', 'builtin')
  pkg load control;
end

script_dir = fileparts(mfilename('fullpath'));
out_dir = fullfile(script_dir, 'generated-data');
if ~exist(out_dir, 'dir')
  mkdir(out_dir);
end

s = tf('s');

%% 1. 按扰动与按输入前馈标杆: G1=4/(0.2s+1), G2=1/s, G=4/[s(0.2s+1)]
G1 = 4 / (0.2*s + 1);
G2 = 1 / s;
G = G1 * G2;
p_main = pole(feedback(G, 1));
fprintf('[1] Main closed-loop poles: %.4f +/- j%.4f\n', real(p_main(1)), abs(imag(p_main(1))));

t = (0:0.002:4.0).';
Yn_no = feedback(G2, G1);
Yn_st = minreal(G2 * (1 + G1 * (-0.25)) / (1 + G));
Yn_dyn = minreal(G2 * (1 + G1 * (-(0.2*s + 1) / (4 * (0.02*s + 1)))) / (1 + G));
yn_no = step(Yn_no, t);
yn_st = step(Yn_st, t);
yn_dyn = step(Yn_dyn, t);
fprintf('[1] Dist step: no(final=%.4f, peak=%.4f) | static(final=%.4f, peak=%.4f) | dyn(final=%.6f, peak=%.4f)\n', ...
  dcgain(Yn_no), max(abs(yn_no)), dcgain(Yn_st), max(abs(yn_st)), dcgain(Yn_dyn), max(abs(yn_dyn)));

% 输入斜坡跟踪误差
Gr_id = 0.25*s;
Gr_f = 0.25*s / (0.02*s + 1);
ER_no = minreal(1 / (1 + G));
ER_id = minreal(tf([0.2, 0, 0], [0.2, 1, 4]));
ER_ff = minreal((1 - Gr_f * G) / (1 + G));
e_no = lsim(ER_no, t, t);
e_id = lsim(ER_id, t, t);
e_ff = lsim(ER_ff, t, t);
fprintf('[1] Ramp error: no(t=4:%.4f, peak:%.4f) | ideal(t=4:%.6f, peak:%.4f) | dyn(t=4:%.6f, peak:%.4f)\n', ...
  e_no(end), max(abs(e_no)), e_id(end), max(abs(e_id)), e_ff(end), max(abs(e_ff)));

fid = fopen(fullfile(out_dir, 'verify_4_3_feedforward.csv'), 'w');
fprintf(fid, 't,yn_no,yn_static,yn_dyn,e_ramp_no,e_ramp_ideal,e_ramp_dyn\n');
for i = 1:4:length(t)
  fprintf(fid, '%.3f,%.6f,%.6f,%.6f,%.6f,%.6f,%.6f\n', ...
    t(i), yn_no(i), yn_st(i), yn_dyn(i), e_no(i), e_id(i), e_ff(i));
end
fclose(fid);

%% 2. 模型失配阈值与主回路灵敏度 |S(j4)|
for g = [0.7, 1.0, 1.3, 2.0, 2.1]
  fprintf('[2] Gain mismatch g=%.1f -> 1-g=%+.2f, |1-g|=%.2f\n', g, 1-g, abs(1-g));
end
for th = [30, 60, 90]
  fprintf('[2] Phase lag theta=%d deg -> 2|sin(theta/2)|=%.4f\n', th, 2*abs(sind(th/2)));
end
S_w4 = abs(1 / (1 + 4 / (4j * (0.2*4j + 1))));
fprintf('[2] |S(j4)| = %.4f\n', S_w4);

%% 3. 局部负反馈去敏 (积分外置 Go=1/(8s), Gm=Km/(s^2+s+1))
Go = 1 / (8*s);
fid = fopen(fullfile(out_dir, 'verify_4_3_local_fb.csv'), 'w');
fprintf(fid, 'structure,Km,M0,Kv,ess_ramp,S_dc,S_w1,S_w3,zeta_local,max_re_outer\n');
for Km = [2.4, 4.0, 5.6]
  Gm = Km / (s^2 + s + 1);
  M_list = {
    'none',   Gm,                  0,      1.0,                                    0.5000;
    'hard_2', feedback(Gm, 2),     2,      1/(1+2*Km),                             1/(2*sqrt(1+2*Km));
    'soft',   feedback(Gm, 0.25*s), 0.25j, 1.0,                                    (1+0.25*Km)/2;
  };
  for idx = 1:3
    nm = M_list{idx, 1};
    M = M_list{idx, 2};
    Hval = M_list{idx, 3};
    S_dc = M_list{idx, 4};
    zeta_l = M_list{idx, 5};
    if strcmp(nm, 'none')
      S1 = 1.0; S3 = 1.0;
    elseif strcmp(nm, 'hard_2')
      S1 = abs(1 / (1 + (Km / (-1 + 1j + 1)) * 2));
      S3 = abs(1 / (1 + (Km / (-9 + 3j + 1)) * 2));
    else
      S1 = abs(1 / (1 + (Km / (-1 + 1j + 1)) * (0.25*1j)));
      S3 = abs(1 / (1 + (Km / (-9 + 3j + 1)) * (0.25*3j)));
    end
    M0 = dcgain(M);
    Kv = M0 / 8;
    ess = 1 / Kv;
    max_re = max(real(pole(feedback(Go * M, 1))));
    fprintf('[3] %-6s Km=%.1f: M0=%.4f Kv=%.4f ess=%.2f |S(0)|=%.4f |S(j1)|=%.4f |S(j3)|=%.4f zeta=%.4f maxRe=%.4f\n', ...
      nm, Km, M0, Kv, ess, S_dc, S1, S3, zeta_l, max_re);
    fprintf(fid, '%s,%.1f,%.6f,%.6f,%.4f,%.6f,%.6f,%.6f,%.6f,%.6f\n', ...
      nm, Km, M0, Kv, ess, S_dc, S1, S3, zeta_l, max_re);
  end
end
fclose(fid);

%% 4. 后测全新参数核验
% post-1: G1=5/(0.5s+1), G2=1/s, Gn_st=-0.2, Gn_dyn=-(0.5s+1)/(5(0.05s+1))
G1_p = 5 / (0.5*s + 1); G2_p = 1 / s;
Yn_p_st = minreal(G2_p * (1 + G1_p * (-0.2)) / (1 + G1_p * G2_p));
fprintf('[4] Post1 static dcgain=%.6f, high-pass error check: Gn_hp=-0.2s/(0.05s+1) -> dcgain=%.4f\n', ...
  dcgain(Yn_p_st), dcgain(minreal(G2_p * (1 + G1_p * (-0.2*s/(0.05*s+1))) / (1 + G1_p * G2_p))));
% post-2: g=1.5 vs g=2.2 vs theta=75 deg
fprintf('[4] Post2 g=1.5: 1-g=%.2f | g=2.2: 1-g=%.2f | theta=75: 2sin(37.5)=%.4f\n', ...
  1-1.5, 1-2.2, 2*sind(37.5));
% post-3: Gm=Km/(s^2+2s+4), Km=3, H=2 vs H=0.5s
Km3 = 3;
fprintf('[4] Post3 hard(H=2): M0=%.4f |S(0)|=%.4f zeta=%.4f\n', ...
  Km3/(4+2*Km3), 4/(4+2*Km3), 2/(2*sqrt(4+2*Km3)));
fprintf('[4] Post3 soft(H=0.5s): M0=%.4f |S(0)|=%.4f zeta=%.4f\n', ...
  Km3/4, 1.0, (2+0.5*Km3)/(2*2));
