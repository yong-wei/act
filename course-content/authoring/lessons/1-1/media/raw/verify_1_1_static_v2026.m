% 1-1 新版讲义（2026版）极简静态船舶调速示例与三类不确定性数值核验及绘图脚本
% 用途：核验讲义中所有静态算术、抗扰比例、模型系数变化与测量噪声瞬时冲击，并生成三联图

clear; clc; close all;
graphics_toolkit("gnuplot");

font_name = "Noto Sans CJK SC";
set(0, "defaultaxesfontname", font_name);
set(0, "defaulttextfontname", font_name);
set(0, "defaultaxesfontweight", "normal");
set(0, "defaulttextfontweight", "normal");
set(0, "defaultlinelinewidth", 2.0);
set(0, "defaulttextinterpreter", "tex");

% --- 1. 标称参数与场景设定 ---
r = 10.0;        % 目标航速（节）
a_nom = 2.0;     % 标称推进系数（节 / 指令单位）
a_load = 1.8;    % 满载后推进系数（节 / 指令单位）
d_wind = -1.0;   % 逆风等效推进损失（指令单位）
n_jump = 0.2;    % 测速仪虚高读数抖动（节）

u_ol = 5.0;      % 固定开环指令
K1 = 4.5;        % 纯比例闭环试探力度
K2 = 9.5;        % 纯比例闭环校正力度
u_ff_base = 5.0; % 复合控制基础指令

% --- 2. 解析求值 ---
% (A) 固定指令开环 u = 5
y_ol_calm = a_nom * u_ol;
y_ol_wind = a_nom * (u_ol + d_wind);
y_ol_load = a_load * u_ol;
du_ol_noise = 0.0;

% (B) 纯比例闭环 u = K * (r - y_m) => y = (a*K*r + a*d - a*K*n) / (1 + a*K)
y_p1_calm = (a_nom * K1 * r) / (1 + a_nom * K1);
y_p1_wind = (a_nom * K1 * r + a_nom * d_wind) / (1 + a_nom * K1);
y_p1_load = (a_load * K1 * r) / (1 + a_load * K1);
du_p1_noise = K1 * n_jump;

y_p2_calm = (a_nom * K2 * r) / (1 + a_nom * K2);
y_p2_wind = (a_nom * K2 * r + a_nom * d_wind) / (1 + a_nom * K2);
y_p2_load = (a_load * K2 * r) / (1 + a_load * K2);
du_p2_noise = K2 * n_jump;

% (C) 确定性条件按已知扰动补偿前馈 u = 5 - d
u_ff_known_wind = u_ff_base - d_wind;
y_ff_calm = a_nom * (u_ff_base - 0.0);
y_ff_wind = a_nom * (u_ff_known_wind + d_wind);
y_ff_load = a_load * (u_ff_base - 0.0);
du_ff_noise = 0.0;
y_ff_stale_load = a_load * 6.0; % 若无风时错误保留了 u=6 并在满载下运行

% (D) 基础指令 + 比例负反馈复合控制 u = 5 + K2 * (r - y_m)
y_comp_calm = a_nom * (u_ff_base + K2 * r) / (1 + a_nom * K2);
y_comp_wind = a_nom * (u_ff_base + K2 * r + d_wind) / (1 + a_nom * K2);
y_comp_load = a_load * (u_ff_base + K2 * r) / (1 + a_load * K2);
du_comp_noise = K2 * n_jump;
y_p2_bias = (a_nom * K2 * (r - n_jump)) / (1 + a_nom * K2); % 仪表长期多读 +0.2 节时的稳态航速

% --- 3. 严格断言校验 ---
tol = 1e-10;
assert(abs(y_ol_calm - 10.0) < tol);
assert(abs(y_ol_wind - 8.0) < tol);
assert(abs((y_ol_calm - y_ol_wind) - 2.0) < tol);
assert(abs(y_ol_load - 9.0) < tol);

assert(abs(y_p1_calm - 9.0) < tol);
assert(abs(y_p1_wind - 8.8) < tol);
assert(abs((y_p1_calm - y_p1_wind) - 0.2) < tol);
assert(abs(du_p1_noise - 0.9) < tol);

assert(abs(y_p2_calm - 9.5) < tol);
assert(abs(y_p2_wind - 9.4) < tol);
assert(abs((y_p2_calm - y_p2_wind) - 0.1) < tol);
assert(abs(du_p2_noise - 1.9) < tol);
assert(abs(y_p2_bias - 9.31) < tol);

assert(abs(y_ff_calm - 10.0) < tol);
assert(abs(y_ff_wind - 10.0) < tol);
assert(abs(y_ff_load - 9.0) < tol);
assert(abs(y_ff_stale_load - 10.8) < tol);
assert(abs(y_comp_calm - 10.0) < tol);
assert(abs(y_comp_wind - 9.9) < tol);
assert(abs((y_comp_calm - y_comp_wind) - 0.1) < tol);
assert(abs(y_comp_load - 180.0 / 18.1) < tol); % 9.944751...

printf("PASS all 1-1 static assertions!\n");
printf("  OL:   calm=%.3f, wind=%.3f (drop=%.3f), load=%.3f, |du_n|=%.2f\n", y_ol_calm, y_ol_wind, y_ol_calm-y_ol_wind, y_ol_load, du_ol_noise);
printf("  P4.5: calm=%.3f, wind=%.3f (drop=%.3f), load=%.3f, |du_n|=%.2f\n", y_p1_calm, y_p1_wind, y_p1_calm-y_p1_wind, y_p1_load, du_p1_noise);
printf("  P9.5: calm=%.3f, wind=%.3f (drop=%.3f), load=%.3f, |du_n|=%.2f\n", y_p2_calm, y_p2_wind, y_p2_calm-y_p2_wind, y_p2_load, du_p2_noise);
printf("  Comp: calm=%.3f, wind=%.3f (drop=%.3f), load=%.3f, |du_n|=%.2f\n", y_comp_calm, y_comp_wind, y_comp_calm-y_comp_wind, y_comp_load, du_comp_noise);

% --- 4. 绘制三联对比图（PNG + PDF 双产物）---
out_dir = fileparts(mfilename("fullpath"));
processed_dir = fullfile(out_dir, "..", "processed");
if (~exist(processed_dir, "dir"))
  mkdir(processed_dir);
endif

fig = figure(1);
set(fig, "visible", "off", "color", "w", "paperunits", "inches", "papersize", [6.3, 5.3], "paperposition", [0, 0, 6.3, 5.3]);

x_labels = {"开环", "K=4.5", "K=9.5", "复合"};
x = 1:4;

% Panel (a): 静水与逆风稳态航速
ax1 = axes("position", [0.10, 0.59, 0.38, 0.32]);
hold(ax1, "on");
y_calm_vec = [y_ol_calm, y_p1_calm, y_p2_calm, y_comp_calm];
y_wind_vec = [y_ol_wind, y_p1_wind, y_p2_wind, y_comp_wind];
b1 = bar(ax1, x, [y_calm_vec', y_wind_vec'], "grouped");
set(b1(1), "facecolor", [0.30, 0.56, 0.85], "edgecolor", [0.30, 0.56, 0.85], "linewidth", 0.5);
set(b1(2), "facecolor", [0.85, 0.40, 0.35], "edgecolor", [0.85, 0.40, 0.35], "linewidth", 0.5);
plot(ax1, [0.4, 4.6], [r, r], "k--", "linewidth", 1.5);
set(ax1, "xtick", x, "xticklabel", x_labels, "ytick", [7, 8, 9, 10, 11], "ylim", [7.0, 12.2], "xlim", [0.4, 4.6], "fontname", font_name, "fontsize", 10);
ylabel(ax1, "稳态航速 / 节", "fontname", font_name, "fontsize", 10);
title(ax1, "(a) 静水与逆风航速", "fontname", font_name, "fontsize", 10.5, "fontweight", "normal");
legend(ax1, [b1(1), b1(2)], {"静水", "逆风"}, "location", "north", "orientation", "horizontal", "box", "off", "fontname", font_name, "fontsize", 10);
grid(ax1, "on"); box(ax1, "off");

% Panel (b): 满载推进系数变化 (a: 2.0 -> 1.8)
ax2 = axes("position", [0.59, 0.59, 0.38, 0.32]);
hold(ax2, "on");
y_load_vec = [y_ol_load, y_p1_load, y_p2_load, y_comp_load];
b2 = bar(ax2, x, y_load_vec, 0.52);
set(b2, "facecolor", [0.35, 0.70, 0.52], "edgecolor", [0.35, 0.70, 0.52], "linewidth", 0.5);
plot(ax2, [0.4, 4.6], [r, r], "k--", "linewidth", 1.5);
for i = 1:4
  text(ax2, x(i), y_load_vec(i) + 0.28, sprintf("%.2f", y_load_vec(i)), "horizontalalignment", "center", "fontname", font_name, "fontsize", 10);
endfor
set(ax2, "xtick", x, "xticklabel", x_labels, "ytick", [7, 8, 9, 10, 11], "ylim", [7.0, 12.2], "xlim", [0.4, 4.6], "fontname", font_name, "fontsize", 10);
ylabel(ax2, "稳态航速 / 节", "fontname", font_name, "fontsize", 10);
title(ax2, "(b) 满载系数变化 (a=1.8)", "fontname", font_name, "fontsize", 10.5, "fontweight", "normal");
grid(ax2, "on"); box(ax2, "off");

% Panel (c): 仪表虚报 +0.2 节时推进指令瞬时波动幅值
ax3 = axes("position", [0.31, 0.08, 0.42, 0.32]);
hold(ax3, "on");
du_vec = [du_ol_noise, du_p1_noise, du_p2_noise, du_comp_noise];
b3 = bar(ax3, x, du_vec, 0.52);
set(b3, "facecolor", [0.90, 0.62, 0.24], "edgecolor", [0.90, 0.62, 0.24], "linewidth", 0.5);
for i = 1:4
  text(ax3, x(i), du_vec(i) + 0.16, sprintf("%.1f", du_vec(i)), "horizontalalignment", "center", "fontname", font_name, "fontsize", 10);
endfor
set(ax3, "xtick", x, "xticklabel", x_labels, "ytick", [0, 0.5, 1, 1.5, 2], "ylim", [0.0, 2.5], "xlim", [0.4, 4.6], "fontname", font_name, "fontsize", 10);
ylabel(ax3, "单步指令反应 |\\Delta u|", "fontname", font_name, "fontsize", 10);
title(ax3, "(c) 测速 +0.2 节指令反应", "fontname", font_name, "fontsize", 10.5, "fontweight", "normal");
grid(ax3, "on"); box(ax3, "off");

out_png = fullfile(processed_dir, "1-1-static-comparison-2026.png");
out_pdf = fullfile(processed_dir, "1-1-static-comparison-2026.pdf");
print(fig, out_pdf, "-dpdfcairo");
print(fig, out_png, "-dpngcairo", "-r300", "-S1890,1590");
close(fig);
printf("Saved %s and %s\n", out_png, out_pdf);
