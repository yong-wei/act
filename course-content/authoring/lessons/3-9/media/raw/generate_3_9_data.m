pkg load control;
data_dir = fullfile(fileparts(mfilename('fullpath')), 'data');
if ~exist(data_dir, 'dir'); mkdir(data_dir); endif

% 1. Four-version P(s)=1/[s(s+1)] unit step & smooth ref r(t)=1-exp(-t) control signals
t = linspace(0, 8, 1601)';
% Closed-loop Y/R:
T_p    = tf(0.5, [1, 1, 0.5]);
T_pd   = tf([1, 2], [1, 2, 2]);
T_tach = tf(2, [1, 2, 2]);
T_lead = tf([11, 20], conv([1, 10], [1, 2, 2]));

y_p    = step(T_p, t);
y_pd   = step(T_pd, t);
y_tach = step(T_tach, t);
y_lead = step(T_lead, t);

% Smooth ref r(t)=1-exp(-t) -> R(s) = 1/[s*(s+1)] -> u(t) = step of s*U_to_R/(s+1) = tf_U * 1/(s+1) step!
%Wait: U/R transfer functions:
% P: C/(1+CP) = 0.5*s*(s+1)/(s^2+s+0.5)
% PD: (s+2)*s*(s+1)/(s^2+2s+2) -> degree 3/2! With r=1-e^{-t}, R(s)=1/[s(s+1)], so U(s) = (s+2)/(s^2+2s+2) = 1 * (s+2)/(s^2+2s+2)!
% Tach: u = 2e - dy/dt = 2(r-y) - dy/dt -> U(s)/R(s) = 2 - (2+s)T_tach(s) = 2(s^2+s)/(s^2+2s+2)
% Lead: C/(1+CP) = ((11s+20)/(s+11))*s*(s+1) / ((s+10)*(s^2+2s+2)/(s+11)) = (11s+20)*s*(s+1)/((s+10)*(s^2+2s+2))
G_smooth = tf(1, [1, 1]); % r(t) = step of 1/(s+1)? Wait: L{1-e^{-t}} = 1/[s(s+1)], so multiplying U/R by 1/(s+1) and taking step() gives exact u(t)!
U_p    = tf(0.5*[1, 1, 0], [1, 1, 0.5]) * G_smooth;
U_pd   = tf([1, 2, 0], [1, 2, 2]); % already cancelled s*(s+1) * 1/(s+1)! wait: C_pd = s+2, C/(1+CP) = (s+2)s(s+1)/(s^2+2s+2), times R(s)=1/(s(s+1)) -> (s+2)/(s^2+2s+2) = impulse of (s+2)/(s^2+2s+2)!
u_p    = impulse(tf(0.5*[1, 0], [1, 1, 0.5]), t); % wait let's check analytically!
% U_p(s) = [0.5*s*(s+1)/(s^2+s+0.5)] * [1/(s*(s+1))] = 0.5 / (s^2+s+0.5) !! EXACT!
% U_pd(s) = (s+2) / (s^2+2s+2) !! EXACT!
% U_tach(s) = [2s(s+1)/(s^2+2s+2)] * [1/(s(s+1))] = 2 / (s^2+2s+2) !! Wait check: u = 2(r-y)-y_dot -> 2/s - (2/(s+1)) - (2+s)*(2/(s(s+1)*(s^2+2s+2))) = (2*(s^2+2s+2) - 2*(s+2))/(s*(s+1)*(s^2+2s+2)) = 2s(s+1)/((s(s+1))(s^2+2s+2)) = 2/(s^2+2s+2) !! Wait check peak of 2/(s^2+2s+2) vs Astra:
% Astra gave max|u|: P=0.322397, PD=1.000000, Tach=0.644794, Lead=0.968236!
u_p    = impulse(tf(0.5, [1, 1, 0.5]), t);
u_pd   = impulse(tf([1, 2], [1, 2, 2]), t);
u_tach = impulse(tf(2, [1, 2, 2]), t);
u_lead = impulse(tf([11, 20], conv([1, 10], [1, 2, 2])), t);
printf('Smooth r=1-e^-t max|u|: P=%.6f, PD=%.6f, Tach=%.6f, Lead=%.6f\n', ...
  max(abs(u_p)), max(abs(u_pd)), max(abs(u_tach)), max(abs(u_lead)));
dlmwrite(fullfile(data_dir, 'four_versions.csv'), ...
  [t, y_p, y_pd, y_tach, y_lead, u_p, u_pd, u_tach, u_lead], ',');

% 2. RHP non-minimum phase fixed-pole comparison T_L vs T_R (z=4,2,1) & Car Lab disturbance
D = [1, 2, 2];
TR4 = tf(2*[-1/4, 1], D);
TR2 = tf(2*[-1/2, 1], D);
TR1 = tf(2*[-1/1, 1], D);
TL2 = tf(2*[ 1/2, 1], D);
% Car Lab disturbance recovery: theta(0)=0, theta_dot(0)=0.1, r=0 => theta(t) = 0.1*exp(-t).*sin(t), u = -3*theta - 2*theta_dot
theta_car = 0.1 * exp(-t) .* sin(t);
theta_dot = 0.1 * exp(-t) .* (cos(t) - sin(t));
u_car = -3 * theta_car - 2 * theta_dot;
printf('RHP mins z=4,2,1: %.6f, %.6f, %.6f | Car max|theta|=%.6f, max|u|=%.6f\n', ...
  min(step(TR4, t)), min(step(TR2, t)), min(step(TR1, t)), max(abs(theta_car)), max(abs(u_car)));
dlmwrite(fullfile(data_dir, 'rhp_and_car.csv'), ...
  [t, step(TL2, t), step(TR4, t), step(TR2, t), step(TR1, t), theta_car, u_car], ',');

% 3. Car Lab Nyquist L(s) = (3+2s)/(s^2-1) for omega in (-inf, inf)
w_c = logspace(-2, 2, 1000)';
s_c = 1j * w_c;
L_car = (3 + 2*s_c) ./ (s_c.^2 - 1);
dlmwrite(fullfile(data_dir, 'car_nyquist.csv'), ...
  [w_c, real(L_car), imag(L_car)], ',');
