#!/usr/bin/env python3
"""
渲染单元 1-2 高分辨率大字号教学配图（数据全部来自 Octave verify_1_2_three_domain_v2026.m 输出）
输出到 course-content/authoring/lessons/1-2/media/processed/:
  1. 1-2-tradeoff-step-2026.png
  2. 1-2-three-domain-linkage-2026.png
  3. 1-2-engineering-loop-2026.png
"""

import json
from pathlib import Path
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch, FancyArrowPatch

RAW_DIR = Path(__file__).resolve().parent
DATA_JSON = RAW_DIR / "1-2-three-domain-data.json"
OUT_DIR = RAW_DIR.parent / "processed"
OUT_DIR.mkdir(parents=True, exist_ok=True)

plt.rcParams["font.sans-serif"] = ["PingFang SC", "Hiragino Sans GB", "Heiti SC", "Arial Unicode MS"]
plt.rcParams["axes.unicode_minus"] = False
plt.rcParams["axes.edgecolor"] = "#334155"
plt.rcParams["axes.linewidth"] = 1.1

DATA = json.loads(DATA_JSON.read_text(encoding="utf-8"))
CASES = {int(round(c["K"])): c for c in DATA["cases"]}

COLORS = {
    3:  "#0F766E",  # 深青：安全基准
    36: "#2563EB",  # 宝蓝：起步最快但慢衰减
    42: "#D97706",  # 琥珀：临界等幅红线
    46: "#DC2626",  # 猩红：越界发散
}


def render_fig1_step_tradeoff():
    fig, (ax1, ax2) = plt.subplots(
        1, 2, figsize=(15.5, 6.4), dpi=300,
        gridspec_kw={"width_ratios": [1.55, 1.0], "wspace": 0.24}
    )
    fig.patch.set_facecolor("white")

    # 左主图：K = 3, 36, 42（0~28s，突出稳快矛盾）
    t3 = np.array(CASES[3]["t"])
    m = t3 <= 28.0
    ax1.axhspan(0.95, 1.05, color="#10B981", alpha=0.14, label="±5% 落稳容许带")
    ax1.axhline(1.0, color="#475569", linestyle="--", linewidth=1.2, label="目标指令 (1.00)")

    ax1.plot(t3[m], np.array(CASES[3]["y"])[m], color=COLORS[3], linewidth=2.8,
             label="K=3：安全基准（7.38 s 落稳，冲过头 7.05%）")
    ax1.plot(t3[m], np.array(CASES[36]["y"])[m], color=COLORS[36], linewidth=2.4,
             label="K=36：起步最快（0.49 s），却 52.44 s 才落稳")
    ax1.plot(t3[m], np.array(CASES[42]["y"])[m], color=COLORS[42], linewidth=2.0, linestyle="-.",
             label="K=42：临界红线（永不衰减等幅摆动）")

    ax1.annotate(
        "K=36 冲过头达 87.81%\n摆动消退极慢（52.44 s 才落稳）",
        xy=(1.55, 1.878), xytext=(4.8, 2.02),
        fontsize=12.0, fontweight="bold", color=COLORS[36],
        bbox=dict(boxstyle="round,pad=0.32", fc="#EFF6FF", ec=COLORS[36], lw=1.2),
        arrowprops=dict(arrowstyle="->", color=COLORS[36], lw=1.6)
    )
    ax1.annotate(
        "K=3 起步较缓（2.83 s）\n但 7.38 s 即稳入容许带",
        xy=(7.38, 1.04), xytext=(12.2, 0.28),
        fontsize=12.0, fontweight="bold", color=COLORS[3],
        bbox=dict(boxstyle="round,pad=0.32", fc="#F0FDFA", ec=COLORS[3], lw=1.2),
        arrowprops=dict(arrowstyle="->", color=COLORS[3], lw=1.6)
    )

    ax1.set_title("主图：稳态对比档位的“起步快慢”与“落稳耗时”冲突", fontsize=14.5, fontweight="bold", pad=12)
    ax1.set_xlabel("时间 (s)", fontsize=13.5, fontweight="bold")
    ax1.set_ylabel("归一化航向输出", fontsize=13.5, fontweight="bold")
    ax1.set_xlim(0, 28)
    ax1.set_ylim(-0.08, 3.05)
    ax1.tick_params(labelsize=12)
    ax1.grid(True, linestyle=":", alpha=0.5)
    ax1.legend(loc="upper right", fontsize=11.0, frameon=True, facecolor="white", framealpha=0.95)

    # 右附图：K = 42 vs K = 46（独立纵轴展示越界发散）
    m2 = t3 <= 24.0
    ax2.axhline(1.0, color="#475569", linestyle="--", linewidth=1.2)
    ax2.plot(t3[m2], np.array(CASES[42]["y"])[m2], color=COLORS[42], linewidth=2.4,
             label="K=42：等幅摆动边界")
    ax2.plot(t3[m2], np.array(CASES[46]["y"])[m2], color=COLORS[46], linewidth=2.5,
             label="K=46：越界发散失稳")
    ax2.annotate(
        "K=46 越界失稳：\n摆幅一浪高过一浪",
        xy=(19.3, 3.0), xytext=(3.0, 3.35),
        fontsize=12.5, fontweight="bold", color=COLORS[46],
        bbox=dict(boxstyle="round,pad=0.35", fc="#FEF2F2", ec=COLORS[46], lw=1.2),
        arrowprops=dict(arrowstyle="->", color=COLORS[46], lw=1.6)
    )
    ax2.set_title("附图：临界等幅 (K=42) 与越界发散 (K=46)", fontsize=14.5, fontweight="bold", pad=12)
    ax2.set_xlabel("时间 (s)", fontsize=13.5, fontweight="bold")
    ax2.set_ylabel("归一化航向输出", fontsize=13.5, fontweight="bold")
    ax2.set_xlim(0, 24)
    ax2.set_ylim(-1.6, 4.1)
    ax2.tick_params(labelsize=12)
    ax2.grid(True, linestyle=":", alpha=0.5)
    ax2.legend(loc="lower left", fontsize=11.5, frameon=True, facecolor="white", framealpha=0.92)

    fig.suptitle("同一船舶航向闭环调节随比例增益 K 增大的时域过渡过程对比", fontsize=16.5, fontweight="bold", y=0.98)
    fig.subplots_adjust(top=0.84, bottom=0.14, left=0.06, right=0.97)
    out_path = OUT_DIR / "1-2-tradeoff-step-2026.png"
    fig.savefig(out_path, dpi=300)
    plt.close(fig)
    print("Wrote", out_path)


def render_fig2_three_domain():
    fig = plt.figure(figsize=(17.5, 7.6), dpi=300)
    fig.patch.set_facecolor("white")
    gs = fig.add_gridspec(2, 3, width_ratios=[1.05, 1.1, 1.15], height_ratios=[1.0, 1.0], wspace=0.28, hspace=0.28)

    ax_pole = fig.add_subplot(gs[:, 0])
    ax_step = fig.add_subplot(gs[:, 1])
    ax_mag  = fig.add_subplot(gs[0, 2])
    ax_lag  = fig.add_subplot(gs[1, 2], sharex=ax_mag)

    # 1. 左栏：复平面（闭环特征点迁移）
    locus_r = np.array(DATA["locus_real"])
    locus_i = np.array(DATA["locus_imag"])
    ax_pole.axvspan(-1.25, 0.0, color="#ECFDF5", alpha=0.55)
    ax_pole.axvspan(0.0, 0.65, color="#FEF2F2", alpha=0.65)
    ax_pole.axvline(0.0, color="#DC2626", linestyle="--", linewidth=1.8)
    ax_pole.axhline(0.0, color="#64748B", linewidth=1.0)

    # 移动路径（对称两支 + 实轴前段，避免分叉处跳线）
    for col_idx in [0, 1, 2]:
        ax_pole.plot(locus_r[:, col_idx], locus_i[:, col_idx], color="#94A3B8", linewidth=1.8, alpha=0.85)
    # 补充横轴 -1.25 到 0 基准段
    ax_pole.plot([-1.0, 0.0], [0.0, 0.0], color="#94A3B8", linewidth=1.8, alpha=0.85)
    # K 增大移动方向箭头
    ax_pole.annotate("", xy=(-0.06, 2.25), xytext=(-0.38, 1.10),
                     arrowprops=dict(arrowstyle="->", color="#475569", lw=1.8, ls="--"))
    ax_pole.annotate("", xy=(-0.06, -2.25), xytext=(-0.38, -1.10),
                     arrowprops=dict(arrowstyle="->", color="#475569", lw=1.8, ls="--"))
    ax_pole.text(-1.16, 1.32, "随 K 增大\n上下对称右移", fontsize=11.5, color="#334155", fontweight="bold")

    pole_ann = [
        (3,  (-1.18, 0.62), "K=3 (-0.45±j0.54)"),
        (36, (-1.18, 2.38), "K=36 (-0.056±j2.29)"),
        (42, (0.06,  2.32), "K=42 踩上红线"),
        (46, (0.06,  2.78), "K=46 (+0.036)"),
    ]
    for K in [3, 36, 42, 46]:
        pr = CASES[K]["poles_real"][:2]
        pi = CASES[K]["poles_imag"][:2]
        marker = "X" if K == 46 else ("D" if K == 42 else "o")
        ax_pole.scatter(pr, pi, color=COLORS[K], s=90, zorder=5, marker=marker, edgecolors="white", linewidth=1.0)
    for K, (tx, ty), txt in pole_ann:
        px = CASES[K]["poles_real"][0]
        py = abs(CASES[K]["poles_imag"][0])
        ax_pole.annotate(txt, xy=(px, py), xytext=(tx, ty),
                         fontsize=10.8, fontweight="bold", color=COLORS[K],
                         arrowprops=dict(arrowstyle="->", color=COLORS[K], lw=1.2))

    ax_pole.text(-1.18, -2.90, "左半平面：稳定收敛区", fontsize=11.5, fontweight="bold", color="#047857")
    ax_pole.text(0.05, -2.90, "右半平面\n发散区", fontsize=11.2, fontweight="bold", color="#B91C1C")
    ax_pole.set_xlim(-1.25, 0.72)
    ax_pole.set_ylim(-3.20, 3.20)
    ax_pole.set_title("① 复平面特征点迁移 [闭环系统]\n(另一远侧实特征点在 -6.1 ~ -7.1 处)", fontsize=13.5, fontweight="bold", pad=10)
    ax_pole.set_xlabel("横向坐标（决定衰减或发散）", fontsize=12.5, fontweight="bold")
    ax_pole.set_ylabel("纵向坐标（决定摆动急缓）", fontsize=12.5, fontweight="bold")
    ax_pole.tick_params(labelsize=11.5)
    ax_pole.grid(True, linestyle=":", alpha=0.5)

    # 2. 中栏：时域闭环阶跃响应
    t = np.array(CASES[3]["t"])
    m = t <= 18.0
    ax_step.axhspan(0.95, 1.05, color="#10B981", alpha=0.14)
    ax_step.axhline(1.0, color="#475569", linestyle="--", linewidth=1.1)
    for K, lw, ls in [(3, 2.8, "-"), (36, 2.2, "-"), (42, 2.0, "-."), (46, 2.0, ":")]:
        ax_step.plot(t[m], np.array(CASES[K]["y"])[m], color=COLORS[K], linewidth=lw, linestyle=ls, label=f"K={K}")
    ax_step.annotate("K=46 振幅持续放大发散", xy=(11.5, 2.38), xytext=(1.5, 2.48),
                     fontsize=11.5, fontweight="bold", color=COLORS[46],
                     arrowprops=dict(arrowstyle="->", color=COLORS[46], lw=1.4))
    ax_step.set_xlim(0, 18)
    ax_step.set_ylim(-0.15, 2.75)
    ax_step.set_title("② 时域单位阶跃响应 [闭环系统]\n(K=3/36/42/46 同色同步对照)", fontsize=13.5, fontweight="bold", pad=10)
    ax_step.set_xlabel("时间 (s)", fontsize=12.5, fontweight="bold")
    ax_step.set_ylabel("归一化航向输出", fontsize=12.5, fontweight="bold")
    ax_step.tick_params(labelsize=11.5)
    ax_step.grid(True, linestyle=":", alpha=0.5)
    ax_step.legend(loc="lower right", fontsize=11.5, ncol=2, frameon=True, facecolor="white")

    # 3. 右上：回路扫频幅值放大倍数
    w = np.array(DATA["w_grid"])
    ax_mag.axhline(1.0, color="#DC2626", linestyle="--", linewidth=1.5, label="幅值比 = 1")
    for K, lw, ls in [(3, 2.5, "-"), (36, 2.1, "-"), (42, 2.0, "-."), (46, 2.0, ":")]:
        ax_mag.loglog(w, np.array(CASES[K]["mag"]), color=COLORS[K], linewidth=lw, linestyle=ls)
        wc = CASES[K]["wc"]
        ax_mag.scatter([wc], [1.0], color=COLORS[K], s=55, zorder=5)
    ax_mag.set_xlim(0.1, 10.0)
    ax_mag.set_ylim(0.05, 50.0)
    ax_mag.set_title("③ 反馈回路正弦扫频 [绕反馈回路一周]\n(幅值放大倍数与不含比较点的回路滞后角)", fontsize=13.5, fontweight="bold", pad=10)
    ax_mag.set_ylabel("回路幅值放大倍数", fontsize=12.5, fontweight="bold")
    ax_mag.tick_params(labelsize=11.5, labelbottom=False)
    ax_mag.grid(True, which="both", linestyle=":", alpha=0.45)

    # 4. 右下：回路扫频滞后角（同一条系统曲线 + 各 K 的倍数=1落点与余量箭头）
    lag = np.array(CASES[3]["lag_deg"])  # 各 K 通道滞后角曲线相同，K 改变的是倍数=1的频率 wc
    ax_lag.semilogx(w, lag, color="#1E293B", linewidth=2.5, label="回路滞后角曲线")
    ax_lag.axhline(180.0, color="#DC2626", linestyle="--", linewidth=1.6)
    ax_lag.text(0.11, 185.0, "红线：额外滞后 180°", fontsize=11.2, fontweight="bold", color="#DC2626")

    ann_pts = [
        (3,  (0.12, 146), "K=3 余量 +61.3°"),
        (36, (1.30, 212), "K=36 仅剩 +3.1°"),
        (42, (2.75, 148), "K=42 余量 0°"),
    ]
    for K in [3, 36, 42, 46]:
        wc = CASES[K]["wc"]
        lag_wc = 180.0 - CASES[K]["margin_deg"]
        ax_lag.scatter([wc], [lag_wc], color=COLORS[K], s=80, zorder=6, edgecolors="white", lw=1.0)
        if K in [3, 36]:
            ax_lag.plot([wc, wc], [lag_wc, 180.0], color=COLORS[K], linewidth=2.2)

    for K, xy_t, txt in ann_pts:
        wc = CASES[K]["wc"]
        lag_wc = 180.0 - CASES[K]["margin_deg"]
        ax_lag.annotate(txt, xy=(wc, lag_wc), xytext=xy_t,
                        fontsize=11.2, fontweight="bold", color=COLORS[K],
                        arrowprops=dict(arrowstyle="->", color=COLORS[K], lw=1.4))

    ax_lag.set_xlim(0.1, 10.0)
    ax_lag.set_ylim(90.0, 230.0)
    ax_lag.set_yticks([90, 120, 150, 180, 210])
    ax_lag.set_yticklabels(["90°", "120°", "150°", "180°", "210°"])
    ax_lag.set_xlabel("正弦输入角频率 (rad/s，对数刻度)", fontsize=12.5, fontweight="bold")
    ax_lag.set_ylabel("回路滞后角度", fontsize=12.5, fontweight="bold")
    ax_lag.tick_params(labelsize=11.5)
    ax_lag.grid(True, which="both", linestyle=":", alpha=0.45)

    fig.suptitle("同一增益旋钮 K 下的三域联动现象：K=42 时三张窗口同步亮起临界红灯", fontsize=16.5, fontweight="bold", y=0.97)
    fig.subplots_adjust(top=0.83, bottom=0.12, left=0.06, right=0.98)
    out_path = OUT_DIR / "1-2-three-domain-linkage-2026.png"
    fig.savefig(out_path, dpi=300)
    plt.close(fig)
    print("Wrote", out_path)


def draw_box(ax, x, y, w, h, title, sub, fc, ec, title_fs=13.5, sub_fs=11.5):
    box = FancyBboxPatch(
        (x, y), w, h, boxstyle="round,pad=0.008,rounding_size=0.02",
        facecolor=fc, edgecolor=ec, linewidth=2.0
    )
    ax.add_patch(box)
    ax.text(x + w/2, y + h*0.64, title, ha="center", va="center", fontsize=title_fs, fontweight="bold", color="#0F172A")
    if sub:
        ax.text(x + w/2, y + h*0.28, sub, ha="center", va="center", fontsize=sub_fs, color="#334155")


def draw_arrow(ax, x1, y1, x2, y2, color="#334155", rad=0.0, ls="-", lw=2.0):
    arr = FancyArrowPatch(
        (x1, y1), (x2, y2),
        connectionstyle=f"arc3,rad={rad}",
        arrowstyle="-|>,head_length=8,head_width=5",
        color=color, linewidth=lw, linestyle=ls
    )
    ax.add_patch(arr)


def render_fig3_engineering_loop():
    fig, ax = plt.subplots(figsize=(15.5, 7.6), dpi=300)
    fig.patch.set_facecolor("white")
    ax.set_xlim(0, 1)
    ax.set_ylim(0, 1)
    ax.axis("off")

    # 上泳道：工程项目内部迭代流程
    lane1 = FancyBboxPatch((0.02, 0.53), 0.96, 0.42, boxstyle="round,pad=0.008,rounding_size=0.02",
                           facecolor="#F8FAFC", edgecolor="#CBD5E1", linewidth=1.6)
    ax.add_patch(lane1)
    ax.text(0.04, 0.91, "上泳道｜工程项目实践：建模-分析-设计工程迭代流程", fontsize=14.5, fontweight="bold", color="#0F766E")

    steps1 = [
        (0.04,  0.68, 0.146, 0.17, "1. 明确目标要求", "确定稳、快、准指标", "#F0FDFA", "#0F766E"),
        (0.228, 0.68, 0.146, 0.17, "2. 建立简化模型", "抓住惯性与主要动态", "#F0FDFA", "#0F766E"),
        (0.416, 0.68, 0.146, 0.17, "3. 多视角分析", "评估参数影响与边界", "#F0FDFA", "#0F766E"),
        (0.604, 0.68, 0.146, 0.17, "4. 拟定/调控制器", "选择结构与调节参数", "#F0FDFA", "#0F766E"),
        (0.792, 0.68, 0.148, 0.17, "5. 仿真与试验核验", "先数字验证再上实船", "#ECFDF5", "#047857"),
    ]
    for x, y, w, h, t, s, fc, ec in steps1:
        draw_box(ax, x, y, w, h, t, s, fc, ec, title_fs=12.5, sub_fs=10.8)
    for i in range(4):
        x_start = steps1[i][0] + steps1[i][2] + 0.010
        x_end = steps1[i+1][0] - 0.010
        draw_arrow(ax, x_start, 0.765, x_end, 0.765, color="#0F766E", lw=2.2)

    # 反馈回路：5 -> 2 / 4
    ax.plot([0.866, 0.866, 0.301, 0.301], [0.668, 0.575, 0.575, 0.668], color="#B45309", linewidth=2.0, linestyle="--")
    draw_arrow(ax, 0.301, 0.61, 0.301, 0.668, color="#B45309", ls="--", lw=2.0)
    draw_arrow(ax, 0.677, 0.575, 0.677, 0.668, color="#B45309", ls="--", lw=2.0)
    ax.text(0.49, 0.598, "若稳快准或安全余量未达标：回到模型修正边界或调整控制器方案（迭代闭环）",
            ha="center", va="center", fontsize=11.8, fontweight="bold", color="#B45309",
            bbox=dict(boxstyle="round,pad=0.25", fc="#FFFBEB", ec="#F59E0B", lw=1.0))

    # 下泳道：全书课程学习全局主线
    lane2 = FancyBboxPatch((0.02, 0.04), 0.96, 0.43, boxstyle="round,pad=0.01,rounding_size=0.02",
                           facecolor="#F8FAFC", edgecolor="#CBD5E1", linewidth=1.6)
    ax.add_patch(lane2)
    ax.text(0.04, 0.43, "下泳道｜全课知识推进：建模-三域分析-综合全局主线", fontsize=14.5, fontweight="bold", color="#1D4ED8")

    draw_box(ax, 0.05, 0.14, 0.23, 0.23, "第一支柱：系统建模", "把物理规律翻译为数学模型\n（第二单元展开）", "#EFF6FF", "#1D4ED8", title_fs=14.0, sub_fs=11.5)
    draw_box(ax, 0.36, 0.08, 0.29, 0.31, "第二支柱：三域互补分析", "时域曲线 · 复平面图 · 回路扫频\n互相印证稳快准与边界（第二、三单元）", "#EFF6FF", "#1D4ED8", title_fs=14.0, sub_fs=11.5)
    draw_box(ax, 0.73, 0.14, 0.23, 0.23, "第三支柱：综合与校正", "单旋钮撞墙时改造控制器结构\n重塑系统动态（第四单元展开）", "#EEF2FF", "#4338CA", title_fs=14.0, sub_fs=11.5)

    draw_arrow(ax, 0.285, 0.255, 0.355, 0.255, color="#1D4ED8", lw=2.6)
    draw_arrow(ax, 0.655, 0.255, 0.725, 0.255, color="#4338CA", lw=2.6)

    fig.subplots_adjust(top=0.98, bottom=0.02, left=0.02, right=0.98)
    out_path = OUT_DIR / "1-2-engineering-loop-2026.png"
    fig.savefig(out_path, dpi=300)
    plt.close(fig)
    print("Wrote", out_path)


def render_fig4_ex2_compare():
    fig = plt.figure(figsize=(17.0, 6.8), dpi=300)
    fig.patch.set_facecolor("white")
    gs = fig.add_gridspec(1, 3, width_ratios=[1.0, 1.15, 1.05], wspace=0.28)

    ax_pole = fig.add_subplot(gs[0, 0])
    ax_step = fig.add_subplot(gs[0, 1])
    ax_lag  = fig.add_subplot(gs[0, 2])

    c1, c2 = "#0F766E", "#2563EB"  # 参数 I (K=12) vs 参数 II (K=36)

    # 1. 复平面极点对比
    locus_r = np.array(DATA["locus_real"])
    locus_i = np.array(DATA["locus_imag"])
    ax_pole.axvspan(-0.7, 0.0, color="#ECFDF5", alpha=0.55)
    ax_pole.axvspan(0.0, 0.25, color="#FEF2F2", alpha=0.65)
    ax_pole.axvline(0.0, color="#DC2626", linestyle="--", linewidth=1.8)
    ax_pole.axhline(0.0, color="#64748B", linewidth=1.0)
    for col_idx in [0, 1, 2]:
        ax_pole.plot(locus_r[:, col_idx], locus_i[:, col_idx], color="#CBD5E1", linewidth=1.6)

    for k_val, col, name, xy_off in [
        (12, c1, "参数 I (-0.324±j1.34)", (-0.65, 1.62)),
        (36, c2, "参数 II (-0.056±j2.29)", (-0.65, 2.38)),
    ]:
        pr = CASES[k_val]["poles_real"][:2]
        pi = CASES[k_val]["poles_imag"][:2]
        ax_pole.scatter(pr, pi, color=col, s=110, zorder=5, edgecolors="white", lw=1.0)
        ax_pole.annotate(name, xy=(pr[0], abs(pi[0])), xytext=xy_off,
                         fontsize=11.5, fontweight="bold", color=col,
                         arrowprops=dict(arrowstyle="->", color=col, lw=1.4))

    ax_pole.set_xlim(-0.68, 0.22)
    ax_pole.set_ylim(-2.8, 2.8)
    ax_pole.set_title("① 复平面极点分布 [闭环]", fontsize=13.5, fontweight="bold", pad=10)
    ax_pole.set_xlabel("横向坐标（实部）", fontsize=12.5, fontweight="bold")
    ax_pole.set_ylabel("纵向坐标（虚部）", fontsize=12.5, fontweight="bold")
    ax_pole.tick_params(labelsize=11.5)
    ax_pole.grid(True, linestyle=":", alpha=0.5)

    # 2. 时域单位阶跃曲线
    t = np.array(CASES[12]["t"])
    m = t <= 22.0
    ax_step.axhspan(0.95, 1.05, color="#10B981", alpha=0.14, label="±5% 落稳带")
    ax_step.axhline(1.0, color="#475569", linestyle="--", linewidth=1.1)
    ax_step.plot(t[m], np.array(CASES[12]["y"])[m], color=c1, linewidth=2.6,
                 label="参数 I：落稳 8.05 s（过冲 45.59%）")
    ax_step.plot(t[m], np.array(CASES[36]["y"])[m], color=c2, linewidth=2.2,
                 label="参数 II：落稳 52.44 s（过冲 87.81%）")
    ax_step.set_xlim(0, 22)
    ax_step.set_ylim(0, 2.35)
    ax_step.set_title("② 时域单位阶跃响应 [闭环]", fontsize=13.5, fontweight="bold", pad=10)
    ax_step.set_xlabel("时间 (s)", fontsize=12.5, fontweight="bold")
    ax_step.set_ylabel("归一化航向输出", fontsize=12.5, fontweight="bold")
    ax_step.tick_params(labelsize=11.5)
    ax_step.grid(True, linestyle=":", alpha=0.5)
    ax_step.legend(loc="upper right", fontsize=11.0, frameon=True, facecolor="white")

    # 3. 回路扫频滞后角对比
    w = np.array(DATA["w_grid"])
    lag = np.array(CASES[12]["lag_deg"])
    ax_lag.semilogx(w, lag, color="#1E293B", linewidth=2.5)
    ax_lag.axhline(180.0, color="#DC2626", linestyle="--", linewidth=1.6)
    ax_lag.text(0.22, 184.5, "红线：额外滞后 180°", fontsize=11.2, fontweight="bold", color="#DC2626")

    for k_val, col, txt, xy_t in [
        (12, c1, "参数 I：余量 +27.41°", (0.22, 152)),
        (36, c2, "参数 II：仅剩 +3.12°", (1.20, 208)),
    ]:
        wc = CASES[k_val]["wc"]
        lw = 180.0 - CASES[k_val]["margin_deg"]
        ax_lag.scatter([wc], [lw], color=col, s=95, zorder=6, edgecolors="white", lw=1.0)
        ax_lag.plot([wc, wc], [lw, 180.0], color=col, linewidth=2.4)
        ax_lag.annotate(txt, xy=(wc, lw), xytext=xy_t,
                        fontsize=11.5, fontweight="bold", color=col,
                        arrowprops=dict(arrowstyle="->", color=col, lw=1.4))

    ax_lag.set_xlim(0.2, 8.0)
    ax_lag.set_ylim(100, 225)
    ax_lag.set_xticks([0.2, 0.5, 1.0, 2.0, 5.0])
    ax_lag.set_xticklabels(["0.2", "0.5", "1", "2", "5"])
    ax_lag.minorticks_off()
    ax_lag.set_yticks([120, 150, 180, 210])
    ax_lag.set_yticklabels(["120°", "150°", "180°", "210°"])
    ax_lag.set_title("③ 回路正弦扫频滞后安全余量 [回路]", fontsize=13.5, fontweight="bold", pad=10)
    ax_lag.set_xlabel("正弦输入角频率 (rad/s，对数刻度)", fontsize=12.5, fontweight="bold")
    ax_lag.set_ylabel("回路滞后角度", fontsize=12.5, fontweight="bold")
    ax_lag.tick_params(labelsize=11.5)
    ax_lag.grid(True, which="both", linestyle=":", alpha=0.45)

    fig.suptitle("习题 2 对照：参数 I 与参数 II 的三域联动对比", fontsize=16.0, fontweight="bold", y=0.97)
    fig.subplots_adjust(top=0.82, bottom=0.14, left=0.06, right=0.97)
    out_path = OUT_DIR / "1-2-ex2-compare-2026.png"
    fig.savefig(out_path, dpi=300)
    plt.close(fig)
    print("Wrote", out_path)


if __name__ == "__main__":
    render_fig1_step_tradeoff()
    render_fig2_three_domain()
    render_fig3_engineering_loop()
    render_fig4_ex2_compare()
