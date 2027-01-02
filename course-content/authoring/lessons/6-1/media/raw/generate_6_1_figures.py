import json
import os
import subprocess
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import matplotlib.patches as patches

plt.rcParams['font.sans-serif'] = ['PingFang SC', 'Heiti TC', 'STHeiti', 'Arial Unicode MS', 'DejaVu Sans']
plt.rcParams['axes.unicode_minus'] = False
plt.rcParams['mathtext.fontset'] = 'stix'
plt.rcParams['font.size'] = 9.5

OUT_PUB = 'course-content/authoring/lessons/6-1/media/published'
OUT_PROC = 'course-content/authoring/lessons/6-1/media/processed'
os.makedirs(OUT_PUB, exist_ok=True)
os.makedirs(OUT_PROC, exist_ok=True)


def save_fig(fig, name):
    png_tmp = os.path.join(OUT_PUB, name + '.png')
    fig.savefig(png_tmp, dpi=220, bbox_inches='tight')
    for d in (OUT_PROC, OUT_PUB):
        fig.savefig(os.path.join(d, name + '.pdf'), bbox_inches='tight')
        subprocess.run(['cwebp', '-q', '92', png_tmp, '-o', os.path.join(d, name + '.webp')],
                       check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    if name == '6-1-fig-01-course-kg-architecture':
        for ext in ('webp', 'pdf'):
            with open(os.path.join(OUT_PROC, f'{name}.{ext}'), 'rb') as rf, \
                 open(os.path.join(OUT_PROC, f'6-1-fig-01-textbook.{ext}'), 'wb') as wf:
                wf.write(rf.read())
    plt.close(fig)


with open('course-content/authoring/knowledge-graph-v2026/kg-v2026.json', 'r', encoding='utf-8') as f:
    kg = json.load(f)

nodes = kg['knowledgePoints']
total_kps = len(nodes)
cats = len(kg.get('categories', []))
unit_counts = {}
for n in nodes:
    lid = n['targetLessonId']
    unit_counts[lid] = unit_counts.get(lid, 0) + 1
ext_total = sum(v for k, v in unit_counts.items() if k.startswith('ext-'))
main_total = total_kps - ext_total
print(f'KG truth: total={total_kps}, main={main_total}, ext={ext_total} (ext-4-6={unit_counts.get("ext-4-6",0)}, ext-5-3={unit_counts.get("ext-5-3",0)}, ext-6-1={unit_counts.get("ext-6-1",0)})')

# ==============================================================================
# Fig 1: 289 KP Global Architecture & 5 Hub Gates
# ==============================================================================
fig, axes = plt.subplots(1, 2, figsize=(14.6, 5.2), gridspec_kw={'width_ratios': [1.05, 1.15]})

ax = axes[0]
u_labels = ['单元 1\n引言概念', '单元 2\n数学建模与表征', '单元 3\n稳定性与三域分析', '单元 4\n综合校正', '单元 5\n非线性与前沿', '高阶拓展\n数学与前沿专题']
u_vals = [
    sum(v for k, v in unit_counts.items() if k.startswith('1-')),
    sum(v for k, v in unit_counts.items() if k.startswith('2-')),
    sum(v for k, v in unit_counts.items() if k.startswith('3-')),
    sum(v for k, v in unit_counts.items() if k.startswith('4-')),
    sum(v for k, v in unit_counts.items() if k.startswith('5-')),
    ext_total,
]
u_cols = ['#64748b', '#2563eb', '#0891b2', '#16a34a', '#d97706', '#7c3aed']
bars = ax.bar(u_labels, u_vals, color=u_cols, edgecolor='#1e293b', linewidth=0.9, width=0.58)
for b, val in zip(bars, u_vals):
    ax.text(b.get_x() + b.get_width() / 2, val + 1.8, f'{val} 项', ha='center', va='bottom', fontsize=8.8, fontweight='bold')
ax.set_ylim(0, max(u_vals) + 36)
ax.set_ylabel('知识点数量（项）')
ax.set_title(f'(a) 新版知识图谱全景统计（共 {total_kps} 项：主干 {main_total} + 拓展 {ext_total}）')
ax.text(0.03, 0.92, f'拓扑无环约束：{kg.get("stats", {}).get("directedCycles", 0)} 环\n主线收束范围：仅单元 1–5（{main_total} 项）\n数字控制（{unit_counts.get("ext-5-3",0)} 项）与状态空间（{unit_counts.get("ext-6-1",0)} 项）仅作拓展出口',
        transform=ax.transAxes, va='top', fontsize=8.2,
        bbox=dict(boxstyle='round,pad=0.35', fc='#f8fafc', ec='#475569', lw=0.9))
ax.grid(axis='y', alpha=0.25)

ax = axes[1]
ax.set_xlim(0, 10)
ax.set_ylim(0, 10)
ax.axis('off')
gates = [
    (0.4, 8.15, 9.2, 1.45, '#eff6ff', '#2563eb', '门一  LTI 等价基石：脉冲卷积等价传函乘积；闭环渐近稳定下 s=jw 等价正弦稳态'),
    (0.4, 6.25, 9.2, 1.45, '#ecfeff', '#0891b2', '门二  零极点底线：劳斯/根轨迹管极点收敛底线；有限零点掰折相角并改瞬态权重'),
    (0.4, 4.35, 9.2, 1.45, '#f0fdf4', '#16a34a', '门三  频域双重守恒：区分同频 S(jw)+T(jw)=1 与跨频段 Bode 灵敏度积分水床限制'),
    (0.4, 2.45, 9.2, 1.45, '#fffbeb', '#d97706', '门四  三层结构与可行域：前馈/2DOF/串级/PID 选型 + 五约束 Pareto 热启动四闸门'),
    (0.4, 0.55, 9.2, 1.45, '#f5f3ff', '#7c3aed', '门五  线性边界与安全兜底：饱和降增益/Windup、相平面/描述函数与路线安全迁移'),
]
for x, y, w, h, fc, ec, txt in gates:
    ax.add_patch(patches.FancyBboxPatch((x, y), w, h, boxstyle='round,pad=0.08', fc=fc, ec=ec, lw=1.5))
    ax.text(x + w / 2, y + h / 2, txt, ha='center', va='center', fontsize=8.1, color='#111827', fontweight='bold')
for y0, y1 in [(8.15, 7.70), (6.25, 5.80), (4.35, 3.90), (2.45, 2.00)]:
    ax.annotate('', xy=(5.0, y1), xytext=(5.0, y0), arrowprops=dict(arrowstyle='->', color='#334155', lw=1.6))
ax.set_title('(b) 经典控制“五扇枢纽门”全局贯通链')

fig.tight_layout()
save_fig(fig, '6-1-fig-01-course-kg-architecture')

# ==============================================================================
# Fig 2: Final Exam 35/35/30 Capability Matrix & 10-Point Self-Check Tree
# ==============================================================================
fig, axes = plt.subplots(1, 2, figsize=(14.6, 5.2), gridspec_kw={'width_ratios': [1.0, 1.2]})

ax = axes[0]
ax.set_xlim(0, 10)
ax.set_ylim(0, 10)
ax.axis('off')
caps = [
    (0.4, 6.7, 9.2, 2.6, '#eff6ff', '#2563eb',
     '1. 基础计算能力（35%，CO1 20 + CO2 15，占总评 21%）\n• 传函列写 / 梅森化简 / 等效开环化简\n• 一二阶指标、劳斯稳定域、根轨迹特征点与静态误差\n• 典型 Bode 渐近线与幅相裕度精确手算'),
    (0.4, 3.55, 9.2, 2.6, '#fffbeb', '#d97706',
     '2. 跨域机理与失效边界判断（35%，CO2 30 + CO3 5，占总评 21%）\n• 零极点不稳对消、一阶 Pade 滞后失真临界识别\n• 主导极点近零点/慢偶极子失效三步核查\n• 闭环内部稳定下 Bode 水床积分与饱和/死区/Windup 辨识'),
    (0.4, 0.4, 9.2, 2.6, '#f0fdf4', '#16a34a',
     '3. 约束校正设计与安全裁决（30%，CO3 30，占总评 18%）\n• 三频段需求驱动的超前/滞后/PD/PID 选型与热启动\n• 前馈与二自由度解耦、纯 PI 抗饱和 (Tt>0) 配置\n• 期末 60% 合成：CO1 12.00 + CO2 27.00 + CO3 21.00 分'),
]
for x, y, w, h, fc, ec, txt in caps:
    ax.add_patch(patches.FancyBboxPatch((x, y), w, h, boxstyle='round,pad=0.16', fc=fc, ec=ec, lw=1.6))
    ax.text(x + 0.35, y + h / 2, txt, ha='left', va='center', fontsize=8.3, color='#111827', linespacing=1.45)
ax.set_title('(a) 期末闭卷“35% + 35% + 30%”三大能力及 CO 交叉分解')

ax = axes[1]
ax.set_xlim(0, 10)
ax.set_ylim(0, 10)
ax.axis('off')
steps = [
    (0.4, 7.8, 9.2, 1.65, '#fef2f2', '#dc2626', '第一步：先判稳再取极限（止损自检 #1, #6, #7）\n• 终值定理前必查 sY(s) 极点全在 LHP；对消后必核完整特征多项式；奈氏虚轴极点左避右绕'),
    (0.4, 5.45, 9.2, 1.65, '#eff6ff', '#2563eb', '第二步：核对口径防公式错配（止损自检 #2, #3, #4）\n• 根轨迹首一 K* vs 尾一 K；非单位反馈先化等效开环；大滞后必验真实 e^(-jw*tau) 相移'),
    (0.4, 3.1, 9.2, 1.65, '#fffbeb', '#d97706', '第三步：穿透近似与频域水床（止损自检 #5, #8, #9）\n• 三步检零极距比与慢偶极子；核对正则性及 |CS| 高频噪放；区别 S+T=1 与 Bode 水床积分'),
    (0.4, 0.75, 9.2, 1.65, '#f0fdf4', '#16a34a', '第四步：闭环逻辑与执行边界裁决（止损自检 #10）\n• Clamping 核 e*u>0 符号；纯 PI 禁取 Tt=0；手写边界前提（线性/渐近稳定/饱和阈值）'),
]
for x, y, w, h, fc, ec, txt in steps:
    ax.add_patch(patches.FancyBboxPatch((x, y), w, h, boxstyle='round,pad=0.08', fc=fc, ec=ec, lw=1.5))
    ax.text(x + 0.35, y + h / 2, txt, ha='left', va='center', fontsize=8.0, color='#111827', linespacing=1.42)
for y0, y1 in [(7.8, 7.1), (5.45, 4.75), (3.1, 2.4)]:
    ax.annotate('', xy=(5.0, y1), xytext=(5.0, y0), arrowprops=dict(arrowstyle='->', color='#334155', lw=1.6))
ax.set_title('(b) 闭卷手算无工具“十大自检”四步止损动作树')

fig.tight_layout()
save_fig(fig, '6-1-fig-02-exam-35-35-30-matrix')
print('6-1 figures generated successfully.')
