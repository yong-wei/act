pkg load control;
graphics_toolkit("qt");

font_name = "Noto Sans CJK SC";
set(0, "defaultaxesfontname", font_name);
set(0, "defaulttextfontname", font_name);
set(0, "defaultaxesfontweight", "normal");
set(0, "defaulttextfontweight", "normal");
set(0, "defaultlinelinewidth", 2.0);
set(0, "defaulttextinterpreter", "tex");
set(0, "defaultaxesTickLabelInterpreter", "tex");

processed_dir = fullfile(pwd(), "course-content/authoring/lessons/1-1/media/processed");
runtime_media_dir = fullfile(pwd(), "course-content/runtime/lessons/1-1/media");
data_dir = fullfile(pwd(), "course-content/authoring/lessons/1-1/media/raw/generated-data");
if (!exist(processed_dir, "dir")) mkdir(processed_dir); endif
if (!exist(runtime_media_dir, "dir")) mkdir(runtime_media_dir); endif
if (!exist(data_dir, "dir")) mkdir(data_dir); endif

% 对象：G(s) = 1 / (2s + 1), 即 K_nom = 1.0, tau = 2.0 s
G_nom = tf(1, [2 1]);
G_mis = tf(1.25, [2 1]); % +25% 满载模型增益偏移

t = linspace(0, 12, 1201)';
r = ones(size(t));
d = zeros(size(t));
d(t >= 6.0) = -0.25; % t = 6 s 时施加恒定逆风等效输入扰动

% 1. 面板一：标称无模型误差，t = 6 s 突加逆风扰动 d = -0.25
% 标称前馈开环：u = 1
y_ol_dist = lsim(G_nom, r + d, t);
% 前馈+比例闭环（u = r + Kp*(r - y) -> 闭环对 r 传函 Phi_r = (1+Kp)*G / (1 + Kp*G), 对 d 传函 G_d = G / (1 + Kp*G)）
Phi_r3 = tf((1 + 3) * [1], [2, 1 + 3]);
Phi_d3 = tf([1], [2, 1 + 3]);
y_cl3_dist = lsim(Phi_r3, r, t) + lsim(Phi_d3, d, t);

Phi_r9 = tf((1 + 9) * [1], [2, 1 + 9]);
Phi_d9 = tf([1], [2, 1 + 9]);
y_cl9_dist = lsim(Phi_r9, r, t) + lsim(Phi_d9, d, t);

% 2. 面板二：模型增益漂移 +25%（K_act = 1.25），无风流扰动
y_ol_mis = step(G_mis, t);
Phi_m3 = tf((1 + 3) * 1.25, [2, 1 + 3 * 1.25]);
Phi_m9 = tf((1 + 9) * 1.25, [2, 1 + 9 * 1.25]);
y_cl3_mis = step(Phi_m3, t);
y_cl9_mis = step(Phi_m9, t);

% 3. 面板三：高频测量噪声 n(t) = 0.05 * sin(25t)（自 t = 2 s 起注入传感器抖动）对控制量 u(t) 的放大
t_n = linspace(0, 6, 1201)';
n_sig = 0.05 * sin(25 * t_n) .* (t_n >= 2.0);
r_n = ones(size(t_n));
% 闭环下噪声至控制量传函：U_n(s)/N(s) = -Kp / (1 + Kp*G(s))，含初始前馈稳态 u_ss + u_n
S_ctrl3 = feedback(tf(3, 1), G_nom);
S_ctrl9 = feedback(tf(9, 1), G_nom);
u_ol_steady = ones(size(t_n));
u_cl3_steady = ones(size(t_n)) - lsim(S_ctrl3, n_sig, t_n);
u_cl9_steady = ones(size(t_n)) - lsim(S_ctrl9, n_sig, t_n);

% 写出数值核验日志
fid = fopen(fullfile(data_dir, "1-1-feedback-tradeoff.txt"), "w");
fprintf(fid, "y_ol_dist(end)=%.4f, y_cl3_dist(end)=%.4f, y_cl9_dist(end)=%.4f\n", y_ol_dist(end), y_cl3_dist(end), y_cl9_dist(end));
fprintf(fid, "y_ol_mis(end)=%.4f, y_cl3_mis(end)=%.4f, y_cl9_mis(end)=%.4f\n", y_ol_mis(end), y_cl3_mis(end), y_cl9_mis(end));
fprintf(fid, "u_cl3_noise_pp=%.4f, u_cl9_noise_pp=%.4f\n", max(u_cl3_steady(t_n>=2.5)) - min(u_cl3_steady(t_n>=2.5)), max(u_cl9_steady(t_n>=2.5)) - min(u_cl9_steady(t_n>=2.5)));
fclose(fid);

% 绘制 1x3 三联对比图
fig = figure("visible", "off");
set(fig, "color", "w");
set(fig, "units", "inches", "position", [0, 0, 12.6, 4.0]);
set(fig, "paperunits", "inches", "papersize", [12.6, 4.0], "paperposition", [0, 0, 12.6, 4.0]);

c_ol = [0.42, 0.46, 0.52];
c_3 = [0.05, 0.43, 0.72];
c_9 = [0.82, 0.31, 0.14];
c_ref = [0.20, 0.60, 0.36];

% Panel 1: 抗风流扰动
ax1 = axes("position", [0.06, 0.18, 0.255, 0.72]);
hold on;
plot(t, r, "--", "color", c_ref, "linewidth", 1.3);
h1 = plot(t, y_ol_dist, "-.", "color", c_ol, "linewidth", 2.0);
h2 = plot(t, y_cl3_dist, "-", "color", c_3, "linewidth", 2.2);
h3 = plot(t, y_cl9_dist, "-", "color", c_9, "linewidth", 2.2);
plot([6, 6], [0, 1.15], ":", "color", [0.55 0.55 0.55], "linewidth", 1.2);
text(5.8, 0.38, "t=6 s 突加逆风", "fontsize", 9.5, "color", [0.35 0.35 0.35], "horizontalalignment", "right");
xlim([0, 12]); ylim([0, 1.18]);
xlabel("时间 / s"); ylabel("归一化航速增量 y(t)");
legend([h1, h2, h3], {"开环前馈", "闭环 K_p=3", "闭环 K_p=9"}, "location", "southeast", "fontsize", 9);
grid on; box off; set(ax1, "fontname", font_name, "fontsize", 10.5);

% Panel 2: 模型增益偏移 +25%
ax2 = axes("position", [0.385, 0.18, 0.255, 0.72]);
hold on;
plot(t, r, "--", "color", c_ref, "linewidth", 1.3);
h1b = plot(t, y_ol_mis, "-.", "color", c_ol, "linewidth", 2.0);
h2b = plot(t, y_cl3_mis, "-", "color", c_3, "linewidth", 2.2);
h3b = plot(t, y_cl9_mis, "-", "color", c_9, "linewidth", 2.2);
text(6.2, 1.29, "+25% 漂移", "fontsize", 9.5, "color", c_ol);
xlim([0, 12]); ylim([0, 1.38]);
xlabel("时间 / s"); ylabel("归一化航速增量 y(t)");
legend([h1b, h2b, h3b], {"开环前馈", "闭环 K_p=3", "闭环 K_p=9"}, "location", "southeast", "fontsize", 9);
grid on; box off; set(ax2, "fontname", font_name, "fontsize", 10.5);

% Panel 3: 测量噪声对控制量 u(t) 的放大
ax3 = axes("position", [0.71, 0.18, 0.265, 0.72]);
hold on;
h3c = plot(t_n, u_cl9_steady, "-", "color", c_9, "linewidth", 1.8);
h2c = plot(t_n, u_cl3_steady, "-", "color", c_3, "linewidth", 2.0);
h1c = plot(t_n, u_ol_steady, "-.", "color", c_ol, "linewidth", 2.2);
text(2.05, 1.56, "t=2 s 注入测量噪声", "fontsize", 9.5, "color", [0.35 0.35 0.35]);
xlim([0, 6]); ylim([0.45, 1.66]);
xlabel("时间 / s"); ylabel("归一化推力指令 u(t)");
legend([h1c, h2c, h3c], {"开环前馈", "闭环 K_p=3", "闭环 K_p=9"}, "location", "southwest", "fontsize", 9);
grid on; box off; set(ax3, "fontname", font_name, "fontsize", 10.5);

png_path = fullfile(processed_dir, "1-1-feedback-tradeoff.png");
pdf_path = fullfile(processed_dir, "1-1-feedback-tradeoff.pdf");
rt_png_path = fullfile(runtime_media_dir, "1-1-feedback-tradeoff.png");
print(fig, png_path, "-dpng", "-r240");
print(fig, pdf_path, "-dpdf");
copyfile(png_path, rt_png_path);
close(fig);
printf("Saved %s and %s\n", png_path, pdf_path);
