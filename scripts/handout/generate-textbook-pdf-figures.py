#!/usr/bin/env python3
"""
Generate textbook-clean PDF figure variants (*-textbook.png and *-textbook.pdf)
without modifying any original authoring media files or generator scripts.

Target lessons:
  - 3-10: 3-10-fig-02-textbook.{png,pdf}
  - 4-6:  4-6-fig-02-textbook.{png,pdf}
  - 4-7:  4-7-fig-01-textbook.{png,pdf}, 4-7-fig-02-textbook.{png,pdf}
  - 4-8:  4-8-fig-01-textbook.{png,pdf}
  - 4-9:  4-9-fig-02-textbook.{png,pdf}
  - 5-4:  5-4-fig-02-textbook.{png,pdf}
  - 6-1:  6-1-fig-01-textbook.{png,pdf}, 6-1-fig-02-textbook.{png,pdf}
"""
from __future__ import annotations

import os
import shutil
import tempfile
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.patches as patches
import matplotlib.pyplot as plt
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
AUTHORING_LESSONS = ROOT / "course-content" / "authoring" / "lessons"
RUNTIME_LESSONS = ROOT / "course-content" / "runtime" / "lessons"

plt.rcParams["font.sans-serif"] = [
    "PingFang SC",
    "Heiti TC",
    "STHeiti",
    "Arial Unicode MS",
    "DejaVu Sans",
]
plt.rcParams["axes.unicode_minus"] = False
plt.rcParams["mathtext.fontset"] = "stix"
plt.rcParams["font.size"] = 9.5


def copy_png_to_runtime(lesson_id: str, stem: str) -> None:
    src = AUTHORING_LESSONS / lesson_id / "media" / "processed" / f"{stem}.png"
    dst_dir = RUNTIME_LESSONS / lesson_id / "media"
    dst_dir.mkdir(parents=True, exist_ok=True)
    shutil.copy2(src, dst_dir / f"{stem}.png")


def exec_patched_script(
    script_path: Path,
    replacements: list[tuple[str, str]],
    extra_globals: dict | None = None,
) -> None:
    source = script_path.read_text(encoding="utf-8")
    for old, new in replacements:
        if old not in source:
            raise RuntimeError(f"Expected snippet not found in {script_path}: {old!r}")
        source = source.replace(old, new, 1)
    ns: dict = {"__file__": str(script_path), "__name__": "__main__"}
    if extra_globals:
        ns.update(extra_globals)
    exec(compile(source, str(script_path), "exec"), ns)


def build_3_10_fig_02(discard_dir: Path) -> None:
    script = AUTHORING_LESSONS / "3-10" / "media" / "raw" / "generate_3_10_figures.py"
    out_base = str(AUTHORING_LESSONS / "3-10" / "media" / "processed" / "3-10-fig-02-textbook")
    tmp1 = str(discard_dir / "3-10-discard-1")
    exec_patched_script(
        script,
        [
            (
                "o1 = os.path.join(OUT, '3-10-fig-01-closed-loop-specs-and-three-bands')",
                f"o1 = {tmp1!r}",
            ),
            (
                "bx2.set_title(r'(b) CO2 参数摄动 $g,q\\in[0.8,1.2]$ 四角点阶跃包络', fontsize=10.8, fontweight='bold', pad=10)",
                "bx2.set_title(r'(b) 双参数摄动 $g,q\\in[0.8,1.2]$ 四角点阶跃包络', fontsize=10.8, fontweight='bold', pad=10)",
            ),
            (
                "bx3.set_title(r'(c) 同向摄动路径指标越界时序对比（CO2 轻量问）', fontsize=10.8, fontweight='bold', pad=10)",
                "bx3.set_title(r'(c) 同向摄动路径四项指标越界时序对比', fontsize=10.8, fontweight='bold', pad=10)",
            ),
            (
                "o2 = os.path.join(OUT, '3-10-fig-02-three-domain-and-co2-perturbation')",
                f"o2 = {out_base!r}",
            ),
        ],
    )
    copy_png_to_runtime("3-10", "3-10-fig-02-textbook")
    print("  ✓ 3-10-fig-02-textbook")


def build_4_6_fig_02(discard_dir: Path) -> None:
    script = AUTHORING_LESSONS / "4-6" / "media" / "raw" / "generate_4_6_figures.py"
    out_dir = str(AUTHORING_LESSONS / "4-6" / "media" / "processed")
    tmp_dir = str(discard_dir / "4-6-tmp")
    os.makedirs(tmp_dir, exist_ok=True)
    exec_patched_script(
        script,
        [
            (
                "fig.savefig(f'{OUT_PUB}/4-6-fig-01-pareto-desired-bode-and-opt.png', dpi=300, bbox_inches='tight')",
                f"fig.savefig({tmp_dir + '/skip1.png'!r}, dpi=72)",
            ),
            (
                "fig.savefig(f'{OUT_PROC}/4-6-fig-01-pareto-desired-bode-and-opt.png', dpi=300, bbox_inches='tight')",
                "pass",
            ),
            (
                "fig.savefig(f'{OUT_PUB}/4-6-fig-01-pareto-desired-bode-and-opt.pdf', bbox_inches='tight')",
                "pass",
            ),
            (
                "fig.savefig(f'{OUT_PROC}/4-6-fig-01-pareto-desired-bode-and-opt.pdf', bbox_inches='tight')",
                "pass",
            ),
            (
                "label='考核噪声频段 $[10, 100]$ rad/s'",
                "label='高频抑噪频段 $[10, 100]$ rad/s'",
            ),
            (
                "fig2.savefig(f'{OUT_PUB}/4-6-fig-02-ai-compliance-and-counterexamples.png', dpi=300, bbox_inches='tight')",
                "pass",
            ),
            (
                "fig2.savefig(f'{OUT_PROC}/4-6-fig-02-ai-compliance-and-counterexamples.png', dpi=300, bbox_inches='tight')",
                f"fig2.savefig({out_dir + '/4-6-fig-02-textbook.png'!r}, dpi=300, bbox_inches='tight')",
            ),
            (
                "fig2.savefig(f'{OUT_PUB}/4-6-fig-02-ai-compliance-and-counterexamples.pdf', bbox_inches='tight')",
                "pass",
            ),
            (
                "fig2.savefig(f'{OUT_PROC}/4-6-fig-02-ai-compliance-and-counterexamples.pdf', bbox_inches='tight')",
                f"fig2.savefig({out_dir + '/4-6-fig-02-textbook.pdf'!r}, bbox_inches='tight')",
            ),
        ],
    )
    copy_png_to_runtime("4-6", "4-6-fig-02-textbook")
    print("  ✓ 4-6-fig-02-textbook")


def build_4_7_fig_01() -> None:
    out_dir = AUTHORING_LESSONS / "4-7" / "media" / "processed"
    out_dir.mkdir(parents=True, exist_ok=True)
    fig, axes = plt.subplots(1, 2, figsize=(13.6, 4.9), dpi=300, gridspec_kw={"width_ratios": [1.08, 1.0]})

    # (a) Intrinsic plant dynamics comparison (same data as original Fig 4-7-1(b))
    ax = axes[0]
    cats = ["开环不稳极点", "大惯性时标", "低超调/舒适性", "高响应带宽需求", "噪声/舵率敏感"]
    y_pos = np.arange(len(cats))
    h = 0.25
    cruise_v = [0.0, 0.90, 0.95, 0.35, 0.85]
    dest_v = [0.0, 0.45, 0.55, 0.85, 0.80]
    car_v = [1.0, 0.15, 0.40, 0.95, 0.70]
    ax.barh(y_pos + h, cruise_v, height=h, color="#2563EB", label="大型邮轮 $0.4/[s(4s+1)]$")
    ax.barh(y_pos, dest_v, height=h, color="#D97706", label="驱逐舰 $1.2/[s(1.5s+1)(0.2s+1)]$")
    ax.barh(y_pos - h, car_v, height=h, color="#DC2626", label="Car Lab 平衡内环 $1/(s^2-1)$")
    ax.set_yticks(y_pos)
    ax.set_yticklabels(cats, fontsize=8.4)
    ax.set_xlim(0, 1.15)
    ax.set_ylim(-1.7, 4.6)
    ax.set_xlabel("工程特征突出度（定性映射）")
    ax.set_title("(a) 三类典型被控对象固有动力学特征对照", pad=8)
    ax.grid(True, axis="x", alpha=0.25)
    ax.legend(loc="lower right", fontsize=7.1, framealpha=0.95)

    # (b) Textbook three-layer constraint & specification decomposition framework
    ax = axes[1]
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 10)
    ax.axis("off")
    layers = [
        (7.9, "#FEF2F2", "#DC2626", "硬约束边界（必须全数达标）", "稳定性与裕度 $\\gamma$、超调 $\\sigma\\%$、执行器幅值与速率限幅"),
        (5.8, "#EFF6FF", "#2563EB", "软目标优化（连续权衡折中）", "调节时间 $t_s$、误差积分 ITAE 与控制能耗 $J_u$ 权衡"),
        (3.7, "#ECFDF5", "#059669", "跨视角核验指标（协同校验）", "高频控制灵敏度 $|CS|$ 抑噪能力与参数漂移鲁棒裕度"),
        (1.6, "#FFFBEB", "#D97706", "不稳定内环双界辨析原则", "区分绝对稳定充要界与工程抗扰参考带宽下界"),
    ]
    for y0, fc, ec, t_txt, s_txt in layers:
        rect = patches.FancyBboxPatch(
            (0.4, y0 - 0.65),
            9.2,
            1.4,
            boxstyle="round,pad=0.16",
            facecolor=fc,
            edgecolor=ec,
            linewidth=1.35,
        )
        ax.add_patch(rect)
        ax.text(5.0, y0 + 0.25, t_txt, ha="center", va="center", fontsize=8.4, fontweight="bold", color="#0F172A")
        ax.text(5.0, y0 - 0.25, s_txt, ha="center", va="center", fontsize=7.4, color="#334155")
    for y_top, y_bot in [(7.25, 6.60), (5.15, 4.50), (3.05, 2.40)]:
        ax.annotate("", xy=(5.0, y_bot), xytext=(5.0, y_top), arrowprops=dict(arrowstyle="->", color="#475569", lw=1.4))
    ax.set_title("(b) 控制系统综合三层约束与指标分解框架", pad=8)

    fig.tight_layout()
    base = out_dir / "4-7-fig-01-textbook"
    fig.savefig(f"{base}.png", dpi=300, bbox_inches="tight")
    fig.savefig(f"{base}.pdf", bbox_inches="tight")
    plt.close(fig)
    copy_png_to_runtime("4-7", "4-7-fig-01-textbook")
    print("  ✓ 4-7-fig-01-textbook")


def build_4_7_fig_02() -> None:
    script = AUTHORING_LESSONS / "4-7" / "media" / "raw" / "generate_4_7_figures.py"
    out_dir = str(AUTHORING_LESSONS / "4-7" / "media" / "processed")
    exec_patched_script(
        script,
        [
            (
                "fig.savefig(f'{OUT_PUB}/4-7-fig-01-assessment5-gate-and-arch.png', dpi=300, bbox_inches='tight')",
                "pass",
            ),
            (
                "fig.savefig(f'{OUT_PROC}/4-7-fig-01-assessment5-gate-and-arch.png', dpi=300, bbox_inches='tight')",
                "pass",
            ),
            (
                "fig.savefig(f'{OUT_PUB}/4-7-fig-01-assessment5-gate-and-arch.pdf', bbox_inches='tight')",
                "pass",
            ),
            (
                "fig.savefig(f'{OUT_PROC}/4-7-fig-01-assessment5-gate-and-arch.pdf', bbox_inches='tight')",
                "pass",
            ),
            (
                "ax.set_title('(b) 分支 B Car Lab 稳定域、$2p$ 参考界与基线')",
                "ax.set_title('(b) 案例 B Car Lab 稳定域、$2p$ 参考界与基线')",
            ),
            (
                "ax.set_title('(a) 分支 A 邮轮手算超前基准 vs 纯比例失格')",
                "ax.set_title('(a) 案例 A 邮轮超前初设基准 vs 纯比例失格')",
            ),
            (
                "label='锁定手算热启动 $(10, 4.243)$ (下冲 $4.32\\\\%$)'",
                "label='解析初设热启动 $(10, 4.243)$ (下冲 $4.32\\\\%$)'",
            ),
            (
                "ax.set_title('(c) 解锁后初角恢复与 AI 微调候选对照')",
                "ax.set_title('(c) 初倾角恢复响应与参数微调候选对照')",
            ),
            (
                "fig2.savefig(f'{OUT_PUB}/4-7-fig-02-handcalc-baseline-and-ai-iter.png', dpi=300, bbox_inches='tight')",
                "pass",
            ),
            (
                "fig2.savefig(f'{OUT_PROC}/4-7-fig-02-handcalc-baseline-and-ai-iter.png', dpi=300, bbox_inches='tight')",
                f"fig2.savefig({out_dir + '/4-7-fig-02-textbook.png'!r}, dpi=300, bbox_inches='tight')",
            ),
            (
                "fig2.savefig(f'{OUT_PUB}/4-7-fig-02-handcalc-baseline-and-ai-iter.pdf', bbox_inches='tight')",
                "pass",
            ),
            (
                "fig2.savefig(f'{OUT_PROC}/4-7-fig-02-handcalc-baseline-and-ai-iter.pdf', bbox_inches='tight')",
                f"fig2.savefig({out_dir + '/4-7-fig-02-textbook.pdf'!r}, bbox_inches='tight')",
            ),
        ],
    )
    copy_png_to_runtime("4-7", "4-7-fig-02-textbook")
    print("  ✓ 4-7-fig-02-textbook")


def build_4_9_fig_02() -> None:
    script = AUTHORING_LESSONS / "4-9" / "media" / "raw" / "generate_4_9_figures.py"
    out_dir = AUTHORING_LESSONS / "4-9" / "media" / "processed"
    exec_patched_script(
        script,
        [
            (
                "save_fig(fig, '4-9-fig-01-constrained-opt-and-pareto')",
                "plt.close(fig)",
            ),
            (
                "    (0.5, 8.0, 9.0, 1.45, '#eff6ff', '#2563eb', '1. 复用已锁定手写初设 (CO3)\\n锁定 $T_z$ 锚点与五硬约束 ($\\\\gamma, M_s, |CS|, |u|, |\\\\dot{u}|$)'),",
                "    (0.5, 8.0, 9.0, 1.45, '#eff6ff', '#2563eb', '1. 解析初设锚点与五硬约束定义\\n锁定 $T_z$ 锚点与 ($\\\\gamma, M_s, |CS|, |u|, |\\\\dot{u}|$) 边界'),",
            ),
            (
                "    (0.5, 5.7, 9.0, 1.45, '#ecfdf5', '#16a34a', '2. 约束多目标寻优与前沿选型 (CO3)\\n计算非支配前沿，权衡 S1/S2/S3 并淘汰越界解'),",
                "    (0.5, 5.7, 9.0, 1.45, '#ecfdf5', '#16a34a', '2. 约束多目标寻优与非支配前沿选型\\n权衡 S1/S2/S3 折中并淘汰越界激进解'),",
            ),
            (
                "    (0.5, 3.4, 9.0, 1.45, '#fef2f2', '#dc2626', '3. AI 候选反例交叉排查 (CO4)\\n拦截反例 A ($|CS|$ 越限) 与反例 B (摄动穿透 $M_s=2.2$)'),",
                "    (0.5, 3.4, 9.0, 1.45, '#fef2f2', '#dc2626', '3. 候选方案高频噪放与摄动反例排查\\n拦截反例 A ($|CS|$ 越限) 与反例 B (摄动穿透 $M_s=2.2$)'),",
            ),
            (
                "    (0.5, 1.0, 9.0, 1.55, '#f5f3ff', '#7c3aed', '4. 教师安全裁决收束 (CO3 3.0 + CO4 4.0)\\n当堂留痕 + 声明残余风险边界，证据复用至阶段二'),",
                "    (0.5, 1.0, 9.0, 1.55, '#f5f3ff', '#7c3aed', '4. 均衡方案定型与线性适用边界声明\\n固化主选参数、淘汰依据与非线性风险边界'),",
            ),
            (
                "ax.set_title('(c) 考核 6 安全裁决闭环与 CO3/CO4 评价链')",
                "ax.set_title('(c) 约束多目标寻优与三步反例核验工程闭环')",
            ),
            (
                "save_fig(fig, '4-9-fig-02-ai-cross-check-and-signoff')",
                f"fig.savefig({str(out_dir / '4-9-fig-02-textbook.png')!r}, dpi=300, bbox_inches='tight'); fig.savefig({str(out_dir / '4-9-fig-02-textbook.pdf')!r}, bbox_inches='tight'); plt.close(fig)",
            ),
        ],
    )
    copy_png_to_runtime("4-9", "4-9-fig-02-textbook")
    print("  ✓ 4-9-fig-02-textbook")


def build_5_4_fig_02() -> None:
    script = AUTHORING_LESSONS / "5-4" / "media" / "raw" / "generate_5_4_figures.py"
    out_dir = AUTHORING_LESSONS / "5-4" / "media" / "processed"
    exec_patched_script(
        script,
        [
            (
                "def save_fig(fig, name):\n    for d in (OUT_PROC, OUT_PUB):\n        fig.savefig(os.path.join(d, name + '.png'), dpi=220, bbox_inches='tight')\n        fig.savefig(os.path.join(d, name + '.pdf'), bbox_inches='tight')\n    plt.close(fig)",
                (
                    "def save_fig(fig, name):\n"
                    "    if name == '5-4-fig-02-route-tradeoff-and-safety-gate':\n"
                    f"        fig.savefig({str(out_dir / '5-4-fig-02-textbook.png')!r}, dpi=240, bbox_inches='tight')\n"
                    f"        fig.savefig({str(out_dir / '5-4-fig-02-textbook.pdf')!r}, bbox_inches='tight')\n"
                    "    plt.close(fig)"
                ),
            ),
            (
                "    (0.4, 7.85, 9.2, 1.55, '#eff6ff', '#2563eb', '1. 学生独立完成同工况多路线实算比较 (CO3)\\n锁死初态/干扰/硬限幅，定量比对余量、障碍距、饱和时长与降级率'),",
                "    (0.4, 7.85, 9.2, 1.55, '#eff6ff', '#2563eb', '1. 统一初态、干扰与硬限幅多路线实算比较\\n定量比对航道余量、避障净距、饱和时长与降级率'),",
            ),
            (
                "    (0.4, 5.55, 9.2, 1.55, '#fffbeb', '#d97706', '2. AI 针对实算对照输出风险漏洞审计提示\\n刻意包含典型缺陷建议（如放开舵速限位、取消 MPC 降级或裸网络直驱）'),",
                "    (0.4, 5.55, 9.2, 1.55, '#fffbeb', '#d97706', '2. 辅助设计方案潜在物理违规与边界识别\\n排查放开舵速限位、取消 MPC 降级或裸网络直驱等风险'),",
            ),
            (
                "    (0.4, 3.25, 9.2, 1.55, '#fef2f2', '#dc2626', '3. 学生逐项核验并驳回不安全 AI 建议 (CO5)\\n列明违反物理红线、定量反例证据、替代保护与残余风险'),",
                "    (0.4, 3.25, 9.2, 1.55, '#fef2f2', '#dc2626', '3. 越界建议定量反例核验与逐项驳回\\n列明违反的物理红线、定量反例证据与替代保护机制'),",
            ),
            (
                "    (0.4, 0.95, 9.2, 1.55, '#f0fdf4', '#16a34a', '4. 签署最终安全裁决与人工接管条件 (CO3 2.0 + CO5 2.0)\\n证据直接复用至范式思辨擂台、阶段三精简报告与元宇宙答辩'),",
                "    (0.4, 0.95, 9.2, 1.55, '#f0fdf4', '#16a34a', '4. 安全优先控制方案与看门狗接管阈值定型\\n固化硬约束护栏、备用内环切换与人工接管条件'),",
            ),
            (
                "ax.set_title('(b) 考核 7 安全优先裁决四步闭环与课外三段复用链路')",
                "ax.set_title('(b) 多约束冲突路线定量比对与安全降级决策闭环')",
            ),
        ],
    )
    copy_png_to_runtime("5-4", "5-4-fig-02-textbook")
    print("  ✓ 5-4-fig-02-textbook")


def build_6_1_figures() -> None:
    out_dir = AUTHORING_LESSONS / "6-1" / "media" / "processed"
    out_dir.mkdir(parents=True, exist_ok=True)

    # Fig 1: Classical control five-chapter architecture + Five Hub Gates (no 289/223/66 stats)
    fig, axes = plt.subplots(1, 2, figsize=(14.6, 5.2), gridspec_kw={"width_ratios": [1.02, 1.18]})

    ax = axes[0]
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 10)
    ax.axis("off")
    chapters = [
        (0.4, 8.35, 9.2, 1.22, "#f1f5f9", "#64748b", "第 1 章  绪论与物理直觉：负反馈、稳快准三域联动与工程伦理"),
        (0.4, 6.80, 9.2, 1.22, "#eff6ff", "#2563eb", "第 2 章  数学模型与三域入口：拉氏变换、时频因果与 Bode 骨架"),
        (0.4, 5.25, 9.2, 1.22, "#ecfeff", "#0891b2", "第 3 章  稳定性与三域分析：劳斯、根轨迹、降阶、S/T 与奈氏判据"),
        (0.4, 3.70, 9.2, 1.22, "#f0fdf4", "#16a34a", "第 4 章  控制系统综合校正：回路成形、前馈/2DOF、PID 与鲁棒优化"),
        (0.4, 2.15, 9.2, 1.22, "#fffbeb", "#d97706", "第 5 章  非线性边界与前沿：饱和/Windup、相平面/描述函数与 MASS"),
        (0.4, 0.55, 9.2, 1.22, "#f5f3ff", "#7c3aed", "延伸专题  数学证明 · 结构边界 · 计算机数字控制 · 状态空间理论"),
    ]
    for x, y, w, h, fc, ec, txt in chapters:
        ax.add_patch(patches.FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0.08", fc=fc, ec=ec, lw=1.45))
        ax.text(x + w / 2, y + h / 2, txt, ha="center", va="center", fontsize=7.95, color="#111827", fontweight="bold")
    for y0, y1 in [(8.35, 8.02), (6.80, 6.47), (5.25, 4.92), (3.70, 3.37), (2.15, 1.77)]:
        ax.annotate("", xy=(5.0, y1), xytext=(5.0, y0), arrowprops=dict(arrowstyle="->", color="#475569", lw=1.4))
    ax.set_title("(a) 经典控制理论五章主线与高阶延伸专题体系", pad=8)

    ax = axes[1]
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 10)
    ax.axis("off")
    gates = [
        (0.4, 8.15, 9.2, 1.45, "#eff6ff", "#2563eb", "门一  LTI 等价基石：脉冲卷积等价传函乘积；闭环渐近稳定下 s=jw 等价正弦稳态"),
        (0.4, 6.25, 9.2, 1.45, "#ecfeff", "#0891b2", "门二  零极点底线：劳斯/根轨迹管极点收敛底线；有限零点掰折相角并改瞬态权重"),
        (0.4, 4.35, 9.2, 1.45, "#f0fdf4", "#16a34a", "门三  频域双重守恒：区分同频 S(jw)+T(jw)=1 与跨频段 Bode 灵敏度积分水床限制"),
        (0.4, 2.45, 9.2, 1.45, "#fffbeb", "#d97706", "门四  三层结构与可行域：前馈/2DOF/串级/PID 选型 + 五约束 Pareto 热启动四闸门"),
        (0.4, 0.55, 9.2, 1.45, "#f5f3ff", "#7c3aed", "门五  线性边界与安全兜底：饱和降增益/Windup、相平面/描述函数与路线安全迁移"),
    ]
    for x, y, w, h, fc, ec, txt in gates:
        ax.add_patch(patches.FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0.08", fc=fc, ec=ec, lw=1.5))
        ax.text(x + w / 2, y + h / 2, txt, ha="center", va="center", fontsize=8.0, color="#111827", fontweight="bold")
    for y0, y1 in [(8.15, 7.70), (6.25, 5.80), (4.35, 3.90), (2.45, 2.00)]:
        ax.annotate("", xy=(5.0, y1), xytext=(5.0, y0), arrowprops=dict(arrowstyle="->", color="#334155", lw=1.6))
    ax.set_title("(b) 经典控制理论“五扇枢纽门”全局贯通链", pad=8)

    fig.tight_layout()
    base1 = out_dir / "6-1-fig-01-textbook"
    fig.savefig(f"{base1}.png", dpi=240, bbox_inches="tight")
    fig.savefig(f"{base1}.pdf", bbox_inches="tight")
    plt.close(fig)
    copy_png_to_runtime("6-1", "6-1-fig-01-textbook")
    print("  ✓ 6-1-fig-01-textbook")

    # Fig 2: Three core engineering capability pillars + 10-point self-check tree (no exam weights/CO)
    fig, axes = plt.subplots(1, 2, figsize=(14.6, 5.2), gridspec_kw={"width_ratios": [1.0, 1.2]})

    ax = axes[0]
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 10)
    ax.axis("off")
    caps = [
        (
            0.4,
            6.7,
            9.2,
            2.6,
            "#eff6ff",
            "#2563eb",
            "1. 基础建模与定量推演\n• 传函列写 / 梅森化简 / 等效开环化简\n• 一二阶指标、劳斯稳定域、根轨迹特征点与静态误差\n• 典型 Bode 渐近线与幅相裕度精确解析计算",
        ),
        (
            0.4,
            3.55,
            9.2,
            2.6,
            "#fffbeb",
            "#d97706",
            "2. 跨域机理与失效边界判断\n• 零极点不稳对消、一阶 Padé 滞后失真临界识别\n• 主导极点近零点/慢偶极子失效三步核查\n• 闭环内部稳定下 Bode 水床积分与饱和/死区/Windup 辨识",
        ),
        (
            0.4,
            0.4,
            9.2,
            2.6,
            "#f0fdf4",
            "#16a34a",
            "3. 约束校正设计与安全决策\n• 三频段需求驱动的超前/滞后/PD/PID 选型与热启动\n• 前馈与二自由度解耦、纯 PI 抗饱和 (Tt>0) 配置\n• 多约束折中选型、反例驳回与线性适用边界声明",
        ),
    ]
    for x, y, w, h, fc, ec, txt in caps:
        ax.add_patch(patches.FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0.16", fc=fc, ec=ec, lw=1.6))
        ax.text(x + 0.35, y + h / 2, txt, ha="left", va="center", fontsize=8.3, color="#111827", linespacing=1.48)
    ax.set_title("(a) 控制系统分析与综合三大核心能力支柱", pad=8)

    ax = axes[1]
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 10)
    ax.axis("off")
    steps = [
        (0.4, 7.8, 9.2, 1.65, "#fef2f2", "#dc2626", "第一步：先判稳再取极限（自检 #1, #6, #7）\n• 终值定理前必查 sY(s) 极点全在 LHP；对消后必核完整特征多项式；奈氏虚轴极点左避右绕"),
        (0.4, 5.45, 9.2, 1.65, "#eff6ff", "#2563eb", "第二步：核对口径防公式错配（自检 #2, #3, #4）\n• 根轨迹首一 K* vs 尾一 K；非单位反馈先化等效开环；大滞后必验真实 e^(-jw*tau) 相移"),
        (0.4, 3.1, 9.2, 1.65, "#fffbeb", "#d97706", "第三步：穿透近似与频域水床（自检 #5, #8, #9）\n• 三步检零极距比与慢偶极子；核对正则性及 |CS| 高频噪放；区别 S+T=1 与 Bode 水床积分"),
        (0.4, 0.75, 9.2, 1.65, "#f0fdf4", "#16a34a", "第四步：闭环逻辑与执行边界核查（自检 #10）\n• 条件停积核 e*u>0 符号；纯 PI 禁取 Tt=0；明确边界前提（线性/渐近稳定/饱和阈值）"),
    ]
    for x, y, w, h, fc, ec, txt in steps:
        ax.add_patch(patches.FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0.08", fc=fc, ec=ec, lw=1.5))
        ax.text(x + 0.35, y + h / 2, txt, ha="left", va="center", fontsize=8.0, color="#111827", linespacing=1.42)
    for y0, y1 in [(7.8, 7.1), (5.45, 4.75), (3.1, 2.4)]:
        ax.annotate("", xy=(5.0, y1), xytext=(5.0, y0), arrowprops=dict(arrowstyle="->", color="#334155", lw=1.6))
    ax.set_title("(b) 理论推演与工程校核“十大自检”四步排查树", pad=8)

    fig.tight_layout()
    base2 = out_dir / "6-1-fig-02-textbook"
    fig.savefig(f"{base2}.png", dpi=240, bbox_inches="tight")
    fig.savefig(f"{base2}.pdf", bbox_inches="tight")
    plt.close(fig)
    copy_png_to_runtime("6-1", "6-1-fig-02-textbook")
    print("  ✓ 6-1-fig-02-textbook")


def build_4_8_fig_01(discard_dir: Path) -> None:
    script = AUTHORING_LESSONS / "4-8" / "media" / "raw" / "generate_4_8_figures.py"
    tmp_dir = str(discard_dir / "4-8-tmp")
    os.makedirs(tmp_dir, exist_ok=True)
    out_base = str(AUTHORING_LESSONS / "4-8" / "media" / "processed" / "4-8-fig-01-textbook")
    exec_patched_script(
        script,
        [
            (
                "OUT_PUB = 'course-content/authoring/lessons/4-8/media/published'",
                f"OUT_PUB = {tmp_dir!r}",
            ),
            (
                "OUT_PROC = 'course-content/authoring/lessons/4-8/media/processed'",
                f"OUT_PROC = {tmp_dir!r}",
            ),
            (
                "label='平台后台直立基准 ($-2.012^\\\\circ$)'",
                "label='标定直立基准 ($-2.012^\\\\circ$)'",
            ),
            (
                "fig.savefig(f'{OUT_PROC}/4-8-fig-01-carlab-sim2real-residuals.png', dpi=300, bbox_inches='tight')",
                f"fig.savefig({out_base + '.png'!r}, dpi=300, bbox_inches='tight')",
            ),
            (
                "fig.savefig(f'{OUT_PROC}/4-8-fig-01-carlab-sim2real-residuals.pdf', bbox_inches='tight')",
                f"fig.savefig({out_base + '.pdf'!r}, bbox_inches='tight')",
            ),
        ],
    )
    copy_png_to_runtime("4-8", "4-8-fig-01-textbook")
    print("  ✓ 4-8-fig-01-textbook")


def main() -> None:
    print("Generating textbook PDF figure variants...")
    with tempfile.TemporaryDirectory() as tmp:
        discard = Path(tmp)
        build_3_10_fig_02(discard)
        build_4_6_fig_02(discard)
        build_4_7_fig_01()
        build_4_7_fig_02()
        build_4_8_fig_01(discard)
        build_4_9_fig_02()
        build_5_4_fig_02()
        build_6_1_figures()
    print("All 9 textbook figure pairs generated cleanly.")


if __name__ == "__main__":
    main()
