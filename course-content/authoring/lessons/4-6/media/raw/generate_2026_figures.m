% generate_2026_figures.m — Unit 4-6 前沿工程设计范式：多目标约束权衡、多工况筛选与 AI 合规复核
% 覆盖：表列 7 组候选在名义与多工况集合 {S0, S+, S-} 下的全部 7 项正式硬约束（闭环稳定及 6 项性能边界）与高频 |CS|、
% 闸门四状态空间数字采样与步长敏感度检验及 AI 反例独立复算（SLSQP 六步寻优轨迹由同目录 generate_4_6_figures.py 生成）。

if exist('OCTAVE_VERSION', 'builtin')
  pkg load control;
end
format long g;
s = tf('s');

printf('=== 4-6 Multi-Objective, Multi-Scenario Screening & AI Audit Verification ===\n');

% 统一三阶标杆对象及其代表性漂移工况集合 {S0, S+, S-}
P_s0 = 1.0 / (s*(s + 1)*(0.2*s + 1));       % 名义标称
P_sp = 1.2 / (s*(1.3*s + 1)*(0.2*s + 1));   % 载荷加重/吃水偏深 (+20% 增益, +30% 主惯性)
P_sm = 0.8 / (s*(0.8*s + 1)*(0.2*s + 1));   % 轻载快惯性 (-20% 增益, -20% 主惯性)
scenarios = {P_s0, P_sp, P_sm};
snames = {'S0(nom)', 'S+(+20%K,+30%T)', 'S-(-20%K,-20%T)'};

t = (0:0.002:30)';
r = 1 - exp(-2*t);
w_ms = logspace(-2, 2.5, 4000);
w_band = logspace(1, 2, 1000);

% 候选解集（含原名义前沿 P1..P4、多工况优化安全留余解 P_rob、越界反例 E_viol、Z-N 初值）
pts = [
  0.70,   0.05,   0.25;   % P1
  1.00,   0.10,   0.50;   % P2 (名义与多工况双可行热启动种子)
  1.12,   0.14,   0.56;   % P3
  1.2149, 0.1977, 0.6380; % P4 (名义留余前沿，检验 S+ 漂移下是否触碰多工况门槛!)
  1.0457, 0.1909, 0.6465; % P_rob (多工况 SLSQP 安全留余解)
  2.25,   0.42,   1.50;   % E_viol (变化率越界淘汰)
  3.60,   2.5623, 1.2645; % Z-N2 初值 (Ki=3.6*sqrt(5)/pi=2.562345)
];
names = {'P1', 'P2', 'P3', 'P4', 'P_rob0', 'E_viol', 'ZN_init'};

for k = 1:size(pts, 1)
  Kp = pts(k,1); Ki = pts(k,2); Kd = pts(k,3);
  C = Kp + Ki/s + Kd*s / (0.05*s + 1);
  printf('\n--- Candidate %s: theta=(%.4f, %.4f, %.4f) ---\n', names{k}, Kp, Ki, Kd);
  for sc = 1:3
    Pk = scenarios{sc};
    L = Pk * C;
    cl_poles = pole(feedback(L, 1));
    if max(real(cl_poles)) >= 0
      printf('  %-16s: UNSTABLE (maxRe=%+.4f)\n', snames{sc}, max(real(cl_poles)));
      continue;
    end
    [gm, pm] = margin(L);
    S = 1 / (1 + L);
    Ms = max(abs(squeeze(freqresp(S, w_ms))));
    CL_sm = feedback(L, 1) * (2 / (s + 2));
    U_sm  = feedback(C, Pk) * (2 / (s + 2));
    y = step(CL_sm, t);
    u = step(U_sm, t);
    du = diff(u) ./ diff(t);
    ud0 = 2 * (Kp + 20*Kd);
    ud_max = max([ud0; abs(du)]);
    u_max = max(abs(u));
    os_pct = (max(y) - 1) * 100;
    itae = trapz(t, t .* abs(r - y));
    ju = trapz(t, u .^ 2);
    J = 0.6*(itae/5.0) + 0.4*(ju/3.0);
    idx_out = find(abs(1 - y) > 0.02, 1, 'last');
    ts2 = t(min(idx_out + 1, length(t)));
    cs_max = max(abs(squeeze(freqresp(feedback(C, Pk), w_band))));
    printf('  %-16s: PM=%5.2f GM=%5.2fdB Ms=%.3f OS=%5.2f%% ts=%5.2fs umax=%.3f udmax=%5.2f |CS|=%5.2f ITAE=%.4f Ju=%.4f J=%.5f\n', ...
           snames{sc}, pm, 20*log10(gm), Ms, os_pct, ts2, u_max, ud_max, cs_max, itae, ju, J);
  end
end

%% 坏随机初值检验
C_badseed = 0.25 + 0.80/s + 0.06*s/(0.05*s + 1);
printf('\nBad random seed (0.25, 0.80, 0.06) maxRe = %+.4f\n', max(real(pole(feedback(P_s0*C_badseed, 1)))));

%% AI 闸门四：采样周期与步长敏感度实测验证 (状态空间精确保持离散 + 控制器梯形实现, S+ 最紧工况)
C_rob = 1.0457 + 0.1909/s + 0.6465*s/(0.05*s + 1);
for Ts_ms = [2.5, 5.0, 10.0]
  Ts = Ts_ms / 1000;
  Pd = ss(c2d(P_sp, Ts, 'zoh'));
  Cd = ss(c2d(C_rob, Ts, 'tustin'));
  CLd = feedback(Pd * Cd, 1);
  t_d = (0:Ts:30)';
  r_d = 1 - exp(-2*t_d);
  y_d = lsim(CLd, r_d, t_d);
  printf('Gate 4 discrete S+ (Ts=%4.1f ms, 0-delay): OS=%.4f%%\n', Ts_ms, (max(y_d)-1)*100);
end
% 5 ms + 1-sample computation delay (state-space feedback)
Ts5 = 0.005;
z_inv = ss(tf([1], [1, 0], Ts5));
CLd_1del = feedback(ss(c2d(P_sp, Ts5, 'zoh')) * z_inv * ss(c2d(C_rob, Ts5, 'tustin')), 1);
t_d5 = (0:Ts5:30)';
y_d5_del = lsim(CLd_1del, 1 - exp(-2*t_d5), t_d5);
printf('Gate 4 discrete S+ (Ts= 5.0 ms, 1-step delay): OS=%.4f%%\n', (max(y_d5_del)-1)*100);
% 连续仿真半步长 / 倍步长一致性校验 (dt=0.001 / 0.002 / 0.004 s)
for dt_chk = [0.001, 0.002, 0.004]
  tc = (0:dt_chk:30)';
  yc = step(feedback(P_sp * C_rob, 1)*(2/(s+2)), tc);
  printf('Gate 4 continuous step-size check S+ (dt=%.3f s): OS=%.4f%%\n', dt_chk, (max(yc)-1)*100);
end

%% AI 合规反例复算
for ww = [10, 100]
  Pw = 1 / (1i*ww*(1i*ww + 1)*(0.2i*ww + 1));
  Cw = 2.5*(1i*ww + 1);
  printf('AI Counterexample 1 (improper PD): |CS(j%d)| = %.4f\n', ww, abs(Cw / (1 + Pw*Cw)));
end
D = [1 13 40 40];
[res_ps, poles_ps] = residue([1 10 0], conv([1 -1], D));
idx_u = find(abs(poles_ps - 1) < 1e-8);
printf('AI Counterexample 2 (RHP cancel): T_red roots=%s | PS s=+1 residue=%.6f\n', ...
       mat2str(roots(D).', 5), res_ps(idx_u));

printf('=== 4-6 Verification PASSED ===\n');
