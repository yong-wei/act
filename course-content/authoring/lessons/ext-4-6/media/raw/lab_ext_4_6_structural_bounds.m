% lab_ext_4_6_structural_bounds.m
pkg load control;
format long g;
s = tf('s');

%% 1. 证明一: 1DOF (48.46%) vs 2DOF 预滤波 (0.75%) 与 S/PS 全频不变性
P1 = 1 / (s*(s + 1));
C1 = 4.0 + 2.5/s + 0.8*s/(0.05*s + 1);
L1 = P1 * C1;
T1 = feedback(L1, 1);
Gp = 2.5 / (s^2 + 4.125*s + 2.5);
H1 = Gp * T1;
w1 = logspace(-2, 2.5, 400);
S_1dof = squeeze(freqresp(1 / (1 + L1), w1));
PS_1dof = squeeze(freqresp(P1 / (1 + L1), w1));
% 2DOF 独立闭环联立求解: [1, -P1; C1, 1] * [Y; U] = [N_out; P1*0] 或 [0; D_in]
S_2dof = zeros(size(S_1dof)); PS_2dof = zeros(size(PS_1dof));
for idx_w = 1:length(w1)
  sw = 1i * w1(idx_w);
  P1_jw = 1 / (sw * (sw + 1));
  C1_jw = 4.0 + 2.5/sw + 0.8*sw/(0.05*sw + 1);
  M_2dof = [1, -P1_jw; C1_jw, 1];
  sol_N = M_2dof \ [1; 0];
  sol_D = M_2dof \ [0; 1];
  S_2dof(idx_w) = sol_N(1);
  PS_2dof(idx_w) = sol_D(1);
endfor
Ms1 = max(abs(S_1dof));
t1 = (0:0.002:10)';
os1 = (max(step(T1, t1)) - 1)*100;
os2 = (max(step(H1, t1)) - 1)*100;
printf('Proof 1: Ms=%.5f, 1DOF_OS=%.2f%%, 2DOF_OS=%.2f%%, max|dS|=%.1e, max|dPS|=%.1e\n', ...
       Ms1, os1, os2, max(abs(S_2dof - S_1dof)), max(abs(PS_2dof - PS_1dof)));

%% 2. 证明二: 完整 5040 组共同网格搜索 (无陷波 PID vs 陷波+PID) 与 -15% 模态漂移
w2 = logspace(-1, 2.5, 4000);
s2 = 1i * w2; lw = log10(w2);
P2_w = (2 ./ (s2 .* (s2 + 2))) .* (225 ./ (s2.^2 + 1.2*s2 + 225));
Gnotch_w = (s2.^2 + 1.2*s2 + 225) ./ (s2.^2 + 15*s2 + 225);
Wm_w = 0.25 * (0.5*s2 + 1) ./ (0.05*s2 + 1);
p2_num = 450; p2_den = conv([1 2 0], [1 1.2 225]);
gn_num = [1 1.2 225]; gn_den = [1 15 225];

for scheme = 1:2
  cnt = 0; best_wb = 0; best_wc = 0; best_par = [0 0 0];
  for kp = 0.5:0.1:4.0
    for ki = [0.05 0.2 0.3 0.5]
      for kd = 0:0.05:1.7
        c_num = [0.02*kp + kd, kp + 0.02*ki, ki]; c_den = [0.02 1 0];
        if scheme == 1
          ol_n = p2_num * c_num; ol_d = conv(p2_den, c_den);
        else
          ol_n = p2_num * conv(c_num, gn_num); ol_d = conv(conv(p2_den, c_den), gn_den);
        endif
        ol_np = [zeros(1, length(ol_d) - length(ol_n)), ol_n];
        if max(real(roots(ol_d + ol_np))) >= -1e-4, continue; endif
        cw = kp + ki./s2 + kd*s2./(0.02*s2 + 1);
        Lw = P2_w .* cw; if scheme == 2, Lw = Lw .* Gnotch_w; endif
        Sw = 1 ./ (1 + Lw); Tw = Lw .* Sw;
        if max(abs(Sw)) > 1.50 || max(abs(Wm_w .* Tw)) >= 1.0, continue; endif
        la = log10(abs(Lw));
        if sum(diff(la > 0) ~= 0) ~= 1, continue; endif
        mt = abs(Tw); ib = find(mt <= 1/sqrt(2), 1); ic = find(la <= 0, 1);
        if isempty(ib) || ib == 1 || isempty(ic) || ic == 1, continue; endif
        wb = 10^(lw(ib-1) + (1/sqrt(2) - mt(ib-1))*(lw(ib) - lw(ib-1))/(mt(ib) - mt(ib-1)));
        wc = 10^(lw(ic-1) + (0 - la(ic-1))*(lw(ic) - lw(ic-1))/(la(ic) - la(ic-1)));
        cnt = cnt + 1;
        if wb > best_wb, best_wb = wb; best_wc = wc; best_par = [kp ki kd]; endif
      endfor
    endfor
  endfor
  printf('Grid scheme=%d: feasible=%d/5040, max_wb=%.4f (wc=%.4f) at (%.2f,%.2f,%.2f)\n', ...
         scheme, cnt, best_wb, best_wc, best_par(1), best_par(2), best_par(3));
endfor

% 陷波代表解 (3.50,0.30,1.70) 与 -15% 漂移连续频点精确复算
C_rep = 3.50 + 0.30/s + 1.70*s/(0.02*s + 1);
G_notch_tf = (s^2 + 1.2*s + 225) / (s^2 + 15*s + 225);
P2_nom_tf = (2 / (s*(s + 2))) * (225 / (s^2 + 1.2*s + 225));
P2_drf_tf = (2 / (s*(s + 2))) * (162.5625 / (s^2 + 1.02*s + 162.5625));
Wm_tf = 0.25 * (0.5*s + 1) / (0.05*s + 1);
for idx = 1:2
  if idx == 1
    L_sys = P2_nom_tf * G_notch_tf * C_rep; nm = 'Notch+DF rep (3.50,0.30,1.70)';
  else
    L_sys = P2_drf_tf * G_notch_tf * C_rep; nm = 'Notch+DF (-15% drift)';
  endif
  f_absL = @(w) abs(squeeze(freqresp(L_sys, w))) - 1.0;
  Lw = squeeze(freqresp(L_sys, w2));
  ic_idx = find(diff(abs(Lw) > 1.0) ~= 0);
  wc_ex = fzero(f_absL, [w2(ic_idx(1)), w2(ic_idx(1)+1)]);
  T_sys = feedback(L_sys, 1); S_sys = feedback(1, L_sys); WmT_sys = Wm_tf * T_sys;
  f_absT = @(w) abs(squeeze(freqresp(T_sys, w))) - 1/sqrt(2);
  Tw = squeeze(freqresp(T_sys, w2));
  ib_idx = find(abs(Tw) <= 1/sqrt(2), 1);
  wb_ex = fzero(f_absT, [w2(ib_idx-1), w2(ib_idx)]);
  [~, ims] = max(abs(squeeze(freqresp(S_sys, w2))));
  [w_ms, neg_ms] = fminbnd(@(w) -abs(squeeze(freqresp(S_sys, w))), w2(max(1,ims-5)), w2(min(length(w2),ims+5)));
  [~, iwm] = max(abs(squeeze(freqresp(WmT_sys, w2))));
  [~, neg_wm] = fminbnd(@(w) -abs(squeeze(freqresp(WmT_sys, w))), w2(max(1,iwm-5)), w2(min(length(w2),iwm+5)));
  printf('%-28s: wc=%.4f, wb=%.4f, Ms=%.4f@%.4f, ||WmT||=%.4f, crossings=%d\n', ...
         nm, wc_ex, wb_ex, -neg_ms, w_ms, -neg_wm, length(ic_idx));
endfor

%% 3. 证明三: 纯比例空集、三冻结调度工况与正弦前馈失配残余
P_unit = 1 / (s*(0.5*s + 1)*(0.2*s + 1));
P_j12 = abs(squeeze(freqresp(P_unit, 1.2)));
K_min = 1 / (0.5 * P_j12);
S_peak = @(kv) -nthargout(2, @fminbnd, @(w) -abs(1 ./ (1 + 2.5*kv ./ (1i*w.*(0.5*1i*w + 1).*(0.2*1i*w + 1)))), 0.2, 5.0);
K_cap = fzero(@(kv) S_peak(kv) - 1.65, [0.3, 0.8]);
printf('Proof 3: K_min=%.6f, K_crit=%.4f, K_max(Ms<=1.65)=%.6f\n', K_min, 7.0/2.5, K_cap);

C0 = 1.6 + 0.25/s + 0.8*s/(0.02*s + 1);
for kk = [0.5, 1.0, 2.5]
  Lk = (C0 / kk) * (kk * P_unit);
  [~, pmk, ~, wck] = margin(Lk);
  msk = max(abs(squeeze(freqresp(1 / (1 + Lk), w2))));
  printf('Frozen schedule k=%.1f: wc=%.4f, PM=%.2f, Ms=%.4f\n', kk, wck, pmk, msk);
endfor
SP_1 = abs(squeeze(freqresp(P_unit / (1 + C0 * P_unit), 1.0)));
printf('Sinusoidal w=1 disturbance residual (delta=+-20%%): 0.2*|SP(j1)| = %.6f (vs uncomp %.6f)\n', 0.2*SP_1, SP_1);
