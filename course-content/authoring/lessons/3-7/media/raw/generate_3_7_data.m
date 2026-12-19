pkg load control;
D = '/Users/YW/.gemini/antigravity/brain/937619f1-af9b-4284-b645-7740e8b9a12/scratch/data_3_7';
s = tf('s');

% 1. Fourth-order parameter-plane step responses at a=0
t1 = (0:0.01:22)';
Ks = [2.0, 2.953125, 4.0, 10.0, 12.0];
M1 = t1;
for k = 1:length(Ks)
  K = Ks(k);
  sys = tf(K, [1 6 11 6 K]);
  M1 = [M1, step(sys, t1)];
endfor
csvwrite([D '/routh_steps.csv'], M1);

% 2. Pure-delay plant L(s) = 2*exp(-tau*s)/(s*(0.5s+1))
L0 = tf(2, [0.5 1 0]);
[gm0, pm0, wg0, wc0] = margin(L0);
tau_max = deg2rad(pm0) / wc0;
taus = [0.8*tau_max, tau_max, 0.60, (sqrt(5)-1)/2];
w = logspace(-1.2, 0.8, 1800)';
vals0 = 2 ./ ((1j*w).*(0.5j*w + 1));
N = [w, real(vals0), imag(vals0)]; % cols 1,2: tau=0 (Python 0-based ny[:,1:3])
for k = 1:3
  tau = taus(k); % cols 3,4 (0.8*tmax), 5,6 (tmax), 7,8 (0.60)
  vals = vals0 .* exp(-1j*w*tau);
  N = [N, real(vals), imag(vals)];
endfor
for k = [2 3]
  tau = taus(k); % cols 9,10 (Pade tmax), 11,12 (Pade 0.60 -> ny[:,11:13])
  [np1, dp1] = pade(tau, 1);
  valp = freqresp(L0 * tf(np1, dp1), w); valp = squeeze(valp);
  N = [N, real(valp), imag(valp)];
endfor
csvwrite([D '/delay_nyq.csv'], N);

% Exact fixed-step RK4 DDE integrator (dt=0.0005s) for pure delay step responses
% d y / d t = v,  0.5 d v / d t + v = 2 * (1 - y(t - tau)), zero initial history y(t<=0)=0
dt = 0.0005;
T_end = 18.0;
N_steps = round(T_end / dt);
downsample = 20; % 0.01s output grid matching 1801 rows
t2 = (0:0.01:T_end)';
M2 = t2;
for k = 1:3
  tau = taus(k);
  d_steps = round(tau / dt);
  y_hist = zeros(N_steps + 1, 1);
  v = 0.0; y = 0.0;
  for n = 1:N_steps
    idx0 = max(1, n - d_steps);
    idx_m = max(1, round(n + 0.5 - d_steps));
    idx1 = max(1, n + 1 - d_steps);
    % Forward-path pure delay: e(t - tau) = r(t - tau) - y(t - tau), where r(u) = 0 for u < 0 and 1 for u >= 0
    if (n - 1) < d_steps; e0 = 0.0; else; e0 = 1.0 - y_hist(idx0); endif
    if (n - 0.5) < d_steps; em = 0.0; else; em = 1.0 - y_hist(idx_m); endif
    if n < d_steps; e1 = 0.0; else; e1 = 1.0 - y_hist(idx1); endif
    ky1 = v;          kv1 = 4.0 * e0 - 2.0 * v;
    ky2 = v + 0.5*dt*kv1; kv2 = 4.0 * em - 2.0 * (v + 0.5*dt*kv1);
    ky3 = v + 0.5*dt*kv2; kv3 = 4.0 * em - 2.0 * (v + 0.5*dt*kv2);
    ky4 = v + dt*kv3;     kv4 = 4.0 * e1 - 2.0 * (v + dt*kv3);
    y = y + (dt/6.0)*(ky1 + 2*ky2 + 2*ky3 + ky4);
    v = v + (dt/6.0)*(kv1 + 2*kv2 + 2*kv3 + kv4);
    y_hist(n + 1) = y;
  endfor
  M2 = [M2, y_hist(1:downsample:end)];
endfor
% 1st-order Pade comparison for tau = 0.60 and tau_max
for k = [2 3]
  tau = taus(k);
  [np1, dp1] = pade(tau, 1);
  M2 = [M2, step(feedback(L0 * tf(np1, dp1), 1), t2)];
endfor
csvwrite([D '/delay_steps.csv'], M2);
printf('DDE delay_steps exact OK! y(0.5s,tau=0.60)=%.6e\n', M2(51, 4));
