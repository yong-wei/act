#!/usr/bin/env python3
"""2026 课程知识图谱真源导入、写前先修约束、越级审计与双向定义同步工具。"""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import shutil
import xml.etree.ElementTree as ET
import zipfile
from collections import defaultdict, deque
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parents[4]
DEFAULT_XLSX = Path(
    "/Users/YW/JianguoYun/1教学/教学材料-课程/@自动控制原理/未来学习中心/自动控制原理-课程知识点_改进版_20261216对齐版.xlsx"
)
KG_DIR = REPO_ROOT / "course-content" / "authoring" / "knowledge-graph-v2026"
KG_JSON_PATH = KG_DIR / "kg-v2026.json"
BINDINGS_JSON_PATH = KG_DIR / "lesson-kp-bindings.json"
TERMINOLOGY_PATH = REPO_ROOT / "course-content" / "authoring" / "terminology.md"
SYNC_LOG_PATH = KG_DIR / "definition-sync-log.jsonl"

NS_MAIN = "http://schemas.openxmlformats.org/spreadsheetml/2006/main"
NS = {"m": NS_MAIN}

# 2026 版 32 主线讲 + 6 篇高阶拓展顺序（用于先修先后比较）
LESSON_ORDER = [
    "1-1", "1-2", "1-3",
    "2-1", "ext-2-1", "2-2", "2-3", "2-4", "ext-2-4", "2-5",
    "3-1", "3-2", "3-3", "3-4", "3-5", "3-6", "ext-3-6", "3-7", "3-8", "3-9", "3-10",
    "4-1", "4-2", "4-3", "4-4", "4-5", "4-6", "ext-4-6", "4-7", "4-8", "4-9",
    "5-1", "5-2", "5-3", "ext-5-3", "5-4",
    "6-1", "ext-6-1",
]
LESSON_RANK = {lid: idx for idx, lid in enumerate(LESSON_ORDER)}

# 高阶拓展与宿主主线讲次的关联说明（无独立新 KP 的微课以宿主课次先修为准）
EXT_HOST_LESSONS: dict[str, str] = {
    "ext-2-1": "2-1",
    "ext-2-4": "2-4",
    "ext-3-6": "3-6",
    "ext-4-6": "4-6",
    "ext-5-3": "5-3",
    "ext-6-1": "6-1",
}

# 精确定义第一单元 (1-1/1-2/1-3) 逐 KP 归属；其余单元优先按 L2 映射（可随时按单 KP 微调覆盖）
KP_LESSON_OVERRIDES: dict[str, str] = {
    # 1-1: 负反馈机制与极简开闭环单现象
    "自动控制定义与核心特征": "1-1",
    "被控对象与回路标准信号术语": "1-1",
    "人工操作与自动闭环同构映射": "1-1",
    "开环控制方式与扰动敏感性": "1-1",
    "负反馈按偏差调节核心原理": "1-1",
    "正反馈与负反馈极性效应对比": "1-1",
    "前馈-反馈复合控制协同机理": "1-1",
    "反馈控制的增益损失与失稳代价": "1-1",
    # 1-2: 多域联动直觉与控制全景概览
    "稳、快、准三大基本性能要求": "1-2",
    "建模-分析-设计工程迭代流程": "1-2",
    "控制工程仿真与三域联动工具": "1-2",
    "建模-三域分析-综合全局主线": "1-2",
    # 1-3: 系统组成架构、多维分类、演进与工程伦理
    "反馈控制系统五大职能元件": "1-3",
    "传感器精度与非共位安装制约": "1-3",
    "机电一体化控制系统协同架构": "1-3",
    "物理系统功能方框图抽象绘制": "1-3",
    "恒值调节、随动与程序控制分类": "1-3",
    "线性非线性与定常时变系统分类": "1-3",
    "连续离散、单多变量与分布参数": "1-3",
    "早期自动装置与经典控制创立": "1-3",
    "钱学森工程控制论与现代演进": "1-3",
    "绿色可持续控制与安全优先伦理": "1-3",
    # Unit 2 细化边界：典型动态环节归属 2-2，对数坐标/Bode 骨架归属 2-5
    "比例环节与积分环节传递函数": "2-2",
    "理想微分与一阶比例微分环节": "2-2",
    "惯性环节与时间常数物理意义": "2-2",
    "二阶振荡环节与二阶微分环节": "2-2",
    "纯延迟环节与Padé有理分式近似": "2-2",
    "基于实测阶跃响应的低阶模型辨识": "2-3",
    "开环概略奈氏曲线起止象限与交点": "3-6",
    "对数频率特性（Bode图）分贝坐标": "2-5",
    "对数幅相图（Nichols图）与M、N圆": "2-5",
    "比例与积分环节奈氏图与Bode图": "2-5",
    "惯性环节奈氏半圆与Bode渐近线": "2-5",
    "微分环节与互倒环节Bode镜像对称": "2-5",
    "二阶振荡与二阶微分频率特性谐振峰": "2-5",
    # Unit 4 细化边界：4-2 去 LQR/LQG(->ext-6-1)、4-3 架构选型、4-4 串联校正(+期望特性)、4-5 实用PID/选型/工程失配、4-6 优化与AI合规、ext-4-6 结构寻优
    "局部负反馈校正（硬软测速）与去敏": "4-3",
    "按扰动补偿复合控制与全补偿不变性": "4-3",
    "按输入补偿复合控制与物理可实现性": "4-3",
    "前馈模型失配过补偿与闭环兜底边界": "4-3",
    "期望对数特性综合法（典型I与II型）": "4-4",
    "超前、滞后、滞后-超前与PID选型决策": "4-5",
    "参数漂移、未建模动态与工程鲁棒验证边界": "4-5",
    "结构化参数摄动与乘性未建模动态": "4-5",
    "LQR返回差恒等式与LQG鲁棒裕度恢复": "ext-6-1",
    "场景迁移下固定结构边界与结构寻优": "ext-4-6",
    # Unit 5 & 6 高阶拓展衔接边界
    "船舶减摇鳍与稳定平台抗浪数字控制": "ext-5-3",
    "磁盘磁头精密定位多阶段综合设计案例": "ext-5-3",
    "飞行器俯仰与卫星姿态多回路设计案例": "ext-6-1",
}

L2_DEFAULT_LESSON: dict[str, str] = {
    # Unit 2
    "拉普拉斯变换与微分方程求解": "2-1",
    "时域微分方程与多物理域动态建模": "2-1",
    "复域传递函数与典型动态环节": "2-1",
    "结构图化简、信号流图与工程建模实践": "2-2",
    "测试信号、时域指标与一二阶动态响应": "2-3",
    # Unit 3
    "线性系统稳定性与劳斯-赫尔维茨判据": "3-1",
    "根轨迹概念、方程与常规绘制基础法则": "3-2",
    "常规根轨迹进阶法则与广义根轨迹": "3-2",
    "附加零极点效应与高阶系统近似分析": "3-3",
    "根轨迹性能分析与特征根灵敏度": "3-4",
    "反馈灵敏度、稳态误差与串级抗扰": "3-5",
    "频率特性物理定义、图谱与典型环节特性": "2-4",
    "开环频率特性绘制、最小相位与频域辨识": "2-5",
    "奈奎斯特频域稳定判据与相对稳定裕度": "3-6",
    "闭环频域指标、三频段理论与三域映射贯通": "3-10",
    # Unit 4
    "校正指标转化、准则与基本拓扑架构": "4-1",
    "串联超前、滞后、滞后-超前与陷波校正": "4-4",
    "PID控制规律与工程整定设计": "4-5",
    "反馈校正、复合控制与多目标约束优化": "4-6",
    "灵敏度守恒极限与频域回路成形设计": "4-2",
    "工程鲁棒边界与模型失配验证": "4-5",
    "不确定系统鲁棒稳定判据与鲁棒控制器设计": "4-5",
    # Unit 5
    "非线性本质特征、典型环节与抗饱和设计": "5-1",
    "一、二阶非线性系统的相平面分析法": "5-2",
    "描述函数法、绝对稳定性与非线性仿真": "5-2",
    "综合工程控制案例与前沿方法边界迁移": "5-3",
    # 拓展模块（归入高阶附加专题，与主线 2h 讲义解耦）
    "采样控制架构、保持器与z变换数学基础": "ext-5-3",
    "离散数学模型与稳定性、稳态动态性能分析": "ext-5-3",
    "数字控制器离散等效、最少拍与混合仿真": "ext-5-3",
    "状态空间数学描述、相似变换与运动求解": "ext-6-1",
    "能控性、能观性、结构分解与李雅普诺夫稳定": "ext-6-1",
    "状态反馈、解耦控制、观测器与LQR最优控制": "ext-6-1",
}

# 每个 KP 的核心术语锚点（用于在讲义正文中识别“出现位置”及跨讲次“越级裸用”）
KP_TERM_ALIASES: dict[str, list[str]] = {
    "自动控制定义与核心特征": ["自动控制"],
    "被控对象与回路标准信号术语": ["被控对象", "参考输入", "被控输出", "偏差信号"],
    "人工操作与自动闭环同构映射": ["人工控制", "自动闭环"],
    "开环控制方式与扰动敏感性": ["开环控制", "开环"],
    "负反馈按偏差调节核心原理": ["负反馈", "闭环控制", "闭环"],
    "正反馈与负反馈极性效应对比": ["正反馈"],
    "前馈-反馈复合控制协同机理": ["前馈控制", "前馈", "复合控制"],
    "反馈控制的增益损失与失稳代价": ["增益", "失稳", "振荡"],
    "反馈控制系统五大职能元件": ["执行器", "执行机构", "测量元件", "传感器", "比较元件", "放大校正"],
    "线性非线性与定常时变系统分类": ["线性系统", "非线性系统", "定常系统"],
    "物理系统功能方框图抽象绘制": ["方框图"],
    "稳、快、准三大基本性能要求": ["稳定性", "快速性", "准确性"],
    "非线性方程平衡点与小偏差线性化": ["线性化", "线性工作点", "平衡点", "小偏差"],
    "复域传递函数与典型动态环节": ["传递函数"],
    "惯性环节与时间常数物理意义": ["时间常数", "一阶惯性"],
    "非线性本质特征、典型环节与抗饱和设计": ["饱和", "死区", "滞回", "抗积分饱和"],
    # 2-1 核心术语锚点（避免因 KP 全名内含后续单元术语或长短语而误判缺失）
    "复变量有理分式零极点与欧拉公式": ["欧拉公式", "复变量"],
    "拉氏变换0⁻下限定义与傅里叶关系": ["单边拉氏变换", "积分下限", "拉普拉斯变换定义为"],
    "典型时间信号的拉氏变换对": ["变换对"],
    "模型分类及机理与辨识双途径": ["机理建模", "系统辨识", "数学模型"],
    "拉氏变换线性、微分与积分定理": ["微分定理", "积分定理"],
    "拉氏实位移、复位移与相似定理": ["实位移定理", "复位移定理"],
    "初值定理、终值定理及适用条件": ["初值定理", "终值定理"],
    "卷积积分定理与脉冲响应核意义": ["卷积积分", "单位脉冲响应"],
    "系统时域微分方程规范列写法": ["系统时域微分方程", "降幂排列", "列写任何物理系统的动态方程"],
    "无重根分式的部分分式反变换": ["部分分式", "留数"],
    "线性系统的叠加性与固有运动模态": ["固有运动模态", "叠加性"],
    "机械平动质量-弹簧-阻尼建模": ["质量-弹簧-阻尼", "质量—弹簧—阻尼"],
    "RLC无源网络与复阻抗法建模": ["复阻抗", "无源网络"],
    "电位器、自整角机与测速发电机": ["电位器", "测速发电机"],
    "传递函数定义、性质与物理约束": ["核心定义（传递函数）", "物理因果可实现"],
    "含重极点分式的部分分式反变换": ["重极点"],
    "尺度归一化与模型简化适用边界": ["尺度归一化"],
    "热力炉温与单双容滞后液位建模": ["双容", "炉温"],
    "定轴转动与齿轮系惯量折算建模": ["定轴转动", "惯量折算"],
    "机械-电气-流体相似系统与类比": ["相似系统"],
    "理想运算放大器有源电路建模": ["理想运算放大器", "虚短"],
    "开环增益K与根轨迹增益K*换算": ["首一零极点", "尾一", "增益换算"],
    "拉氏变换法求含初值常微分方程": ["含初值", "零输入"],
    "电枢控制直流电机与音圈电机建模": ["直流电机", "直流电动机", "音圈电机"],
    "交流两相伺服电机与铁心线圈线性化": ["两相伺服", "铁心线圈"],
    "复平面零极点图与动态作用机理": ["零极点图"],
    # Unit 4 重组锚点（保证 4-4 / 4-5 / 4-6 / 4-2 审计准确识别）
    "参数漂移、未建模动态与工程鲁棒验证边界": ["参数漂移", "未建模动态", "工程鲁棒", "结构化参数摄动"],
    "超前、滞后、滞后-超前与PID选型决策": ["选型决策", "选型矩阵"],
    "期望对数特性综合法（典型I与II型）": ["期望对数特性", "典型I型", "典型 I 型", "典型II型", "典型 II 型"],
    "不完全微分与微分先行实用PID结构": ["不完全微分", "微分先行"],
    "齐格勒-尼科尔斯阶跃反应曲线整定": ["阶跃反应曲线", "第一公式"],
    "齐格勒-尼科尔斯临界比例度整定法": ["临界比例度", "第二公式"],
    "基于频域相角裕度的PID解析设计": ["频域相角裕度", "解析设计"],
    "基于根轨迹主导极点的PID零点设计": ["根轨迹主导极点", "PID零点", "PID 零点"],
}

# 稳定 KP ID 保留表（名称更名或裁撤节点后不挪动后续 KP-282..289 编号）
STABLE_KP_ID_ALIASES: dict[str, str] = {
    "参数漂移、未建模动态与工程鲁棒验证边界": "KP-276",
    "结构化参数摄动与乘性未建模动态": "KP-276",
}

# 典型跨单元禁区补充词表（对应后续讲次的明确界定概念）
FORBIDDEN_TERMS_BY_TARGET_LESSON: list[tuple[str, str, str]] = [
    ("执行器", "1-3", "五大职能元件之执行器（1-1 若涉及装置请用舵机/阀门/加热器等物理名词）"),
    ("线性工作点", "2-1", "小偏差线性化与工作点"),
    ("线性化", "2-1", "非线性方程平衡点与小偏差线性化"),
    ("拉普拉斯变换", "2-1", "拉氏变换工具"),
    ("传递函数", "2-1", "复域传递函数定义"),
    ("极点", "1-2", "极点概念（1-2 初步建立印象，2-3/3-1 深入）"),
    ("特征方程", "2-1", "特征方程"),
    ("时间常数", "2-2", "一阶惯性环节时间常数 τ（2-2 典型环节首次定义，2-3 展开 3T 响应）"),
    ("一阶惯性", "2-2", "一阶惯性典型环节（2-2 引入定义）"),
    ("阻尼比", "2-2", "二阶振荡环节阻尼比 ζ（2-2 典型环节引入符号，2-3 分类讨论四类阻尼区）"),
    ("超调量", "2-3", "时域动态指标超调量"),
    ("频率特性", "2-4", "频率特性定义"),
    ("Bode", "2-5", "Bode 图"),
    ("劳斯", "3-1", "劳斯判据"),
    ("根轨迹", "3-2", "根轨迹法"),
    ("主导极点", "3-3", "主导极点降阶分析"),
    ("灵敏度函数", "3-5", "灵敏度函数 S/T"),
    ("稳态误差", "3-5", "系统型别与稳态误差"),
    ("相位裕度", "3-6", "相对稳定裕度"),
    ("相角裕度", "3-6", "相对稳定裕度"),
    ("Nyquist", "3-6", "奈奎斯特判据"),
    ("三频段", "3-10", "开环三频段理论"),
    ("饱和", "5-1", "执行器饱和非线性硬边界"),
    ("死区", "5-1", "死区非线性"),
    ("极限环", "5-1", "极限环（5-1 KP-214 定性引入，5-2 KP-225 定量判别）"),
]


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as fh:
        for chunk in iter(lambda: fh.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def split_rels(raw: str) -> list[str]:
    if not raw:
        return []
    out = []
    for part in raw.split(";"):
        p = part.strip()
        if p.startswith("知识点:"):
            p = p[len("知识点:"):].strip()
        if p:
            out.append(p)
    return out


def parse_xlsx_kg(
    xlsx_path: Path,
    existing_id_by_name: dict[str, str] | None = None,
) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    with zipfile.ZipFile(xlsx_path) as zf:
        sst: list[str] = []
        if "xl/sharedStrings.xml" in zf.namelist():
            sst_root = ET.fromstring(zf.read("xl/sharedStrings.xml"))
            for si in sst_root.findall("m:si", NS):
                sst.append("".join(t.text or "" for t in si.findall(".//m:t", NS)))
        sheet_root = ET.fromstring(zf.read("xl/worksheets/sheet1.xml"))

    categories: list[dict[str, Any]] = []
    kps: list[dict[str, Any]] = []
    l_stack: list[str] = ["", "", "", "", "", "", ""]

    used_ids: set[str] = set()
    id_lookup: dict[str, str] = {}
    if existing_id_by_name:
        id_lookup.update(existing_id_by_name)
    id_lookup.update(STABLE_KP_ID_ALIASES)

    next_seq = 1
    if id_lookup:
        nums = [int(m.group(1)) for kid in id_lookup.values() if (m := re.match(r"KP-(\d+)$", kid))]
        if nums:
            next_seq = max(nums) + 1

    for row in sheet_root.findall(".//m:sheetData/m:row", NS):
        rnum = int(row.attrib["r"])
        if rnum <= 2:
            continue
        cells: dict[str, str] = {}
        for c in row.findall("m:c", NS):
            col = "".join(ch for ch in c.attrib["r"] if ch.isalpha())
            t = c.attrib.get("t")
            v = c.find("m:v", NS)
            if t == "s" and v is not None:
                val = sst[int(v.text)]
            elif t == "inlineStr":
                val = "".join(x.text or "" for x in c.findall(".//m:t", NS))
            elif v is not None:
                val = v.text or ""
            else:
                val = ""
            cells[col] = val.strip()

        row_type = cells.get("A", "")
        if not row_type:
            continue

        lvl_idx = -1
        node_name = ""
        for idx, col in enumerate("BCDEFGH"):
            if cells.get(col):
                lvl_idx = idx
                node_name = cells[col]
                break
        if not node_name:
            continue

        if row_type == "分类":
            l_stack[lvl_idx] = node_name
            for k in range(lvl_idx + 1, 7):
                l_stack[k] = ""
            categories.append({
                "rowNum": rnum,
                "level": lvl_idx + 1,
                "name": node_name,
                "path": [x for x in l_stack[: lvl_idx + 1] if x],
                "description": cells.get("N", ""),
            })
        elif row_type == "知识点":
            if existing_id_by_name is not None:
                assigned_id = id_lookup.get(node_name)
                if not assigned_id or assigned_id in used_ids:
                    assigned_id = f"KP-{next_seq:03d}"
                    next_seq += 1
            else:
                assigned_id = f"KP-{len(kps) + 1:03d}"
            used_ids.add(assigned_id)
            kps.append({
                "kpId": assigned_id,
                "rowNum": rnum,
                "name": node_name,
                "l1": l_stack[0],
                "l2": l_stack[1],
                "l3": l_stack[2],
                "categoryPath": [x for x in l_stack if x],
                "prerequisites": split_rels(cells.get("I", "")),
                "postrequisites": split_rels(cells.get("J", "")),
                "related": split_rels(cells.get("K", "")),
                "tags": [t.strip() for t in cells.get("L", "").split(";") if t.strip()],
                "knowledgeClass": cells.get("M", ""),
                "definition": cells.get("N", ""),
            })

    # Validate DAG & symmetry
    kp_by_name = {kp["name"]: kp for kp in kps}
    assert len(kp_by_name) == len(kps), "存在重复知识点名称"

    in_deg: dict[str, int] = {kp["name"]: 0 for kp in kps}
    adj: dict[str, list[str]] = defaultdict(list)
    edge_count = 0

    for kp in kps:
        u = kp["name"]
        for p in kp["prerequisites"]:
            if p not in kp_by_name:
                raise ValueError(f"未解析的前置节点: {u} <- {p}")
            if u not in kp_by_name[p]["postrequisites"]:
                raise ValueError(f"先修边非双向对称: {p} -> {u}")
            adj[p].append(u)
            in_deg[u] += 1
            edge_count += 1
        for nxt in kp["postrequisites"]:
            if nxt not in kp_by_name:
                raise ValueError(f"未解析的后置节点: {u} -> {nxt}")
            if u not in kp_by_name[nxt]["prerequisites"]:
                raise ValueError(f"后置边非双向对称: {u} -> {nxt}")

    q = deque([name for name, d in in_deg.items() if d == 0])
    topo_order: list[str] = []
    topo_level: dict[str, int] = {name: 0 for name in q}
    while q:
        cur = q.popleft()
        topo_order.append(cur)
        for nxt in adj[cur]:
            topo_level[nxt] = max(topo_level.get(nxt, 0), topo_level[cur] + 1)
            in_deg[nxt] -= 1
            if in_deg[nxt] == 0:
                q.append(nxt)

    if len(topo_order) != len(kps):
        raise ValueError(f"图谱存在有向环！排序节点 {len(topo_order)}/{len(kps)}")

    topo_rank_map = {name: idx for idx, name in enumerate(topo_order)}
    for kp in kps:
        kp["topoLevel"] = topo_level[kp["name"]]
        kp["topoRank"] = topo_rank_map[kp["name"]]
        kp["edgeCountOut"] = len(adj[kp["name"]])

    assert edge_count == 531 or edge_count > 0, f"Unexpected edge_count={edge_count}"
    return categories, kps


def resolve_target_lesson(kp: dict[str, Any]) -> str:
    if kp["name"] in KP_LESSON_OVERRIDES:
        return KP_LESSON_OVERRIDES[kp["name"]]
    if kp["l2"] in L2_DEFAULT_LESSON:
        return L2_DEFAULT_LESSON[kp["l2"]]
    return "6-1"


def cmd_import_xlsx(args: argparse.Namespace) -> None:
    xlsx = Path(args.xlsx).resolve()
    if not xlsx.exists():
        raise SystemExit(f"找不到对齐版知识图谱 Excel: {xlsx}")
    existing_id_by_name: dict[str, str] | None = None
    if KG_JSON_PATH.exists() and not getattr(args, "renumber", False):
        prev = json.loads(KG_JSON_PATH.read_text(encoding="utf-8"))
        existing_id_by_name = {kp["name"]: kp["kpId"] for kp in prev.get("knowledgePoints", [])}
    categories, kps = parse_xlsx_kg(xlsx, existing_id_by_name=existing_id_by_name)

    bindings_list: list[dict[str, Any]] = []
    by_lesson: dict[str, list[str]] = defaultdict(list)

    for kp in kps:
        lid = resolve_target_lesson(kp)
        kp["targetLessonId"] = lid
        aliases = KP_TERM_ALIASES.get(kp["name"], [kp["name"]])
        kp["termAliases"] = aliases
        by_lesson[lid].append(kp["name"])
        bindings_list.append({
            "kpId": kp["kpId"],
            "name": kp["name"],
            "targetLessonId": lid,
            "l1": kp["l1"],
            "l2": kp["l2"],
            "topoLevel": kp["topoLevel"],
            "topoRank": kp["topoRank"],
            "termAliases": aliases,
        })

    kg_payload = {
        "schemaVersion": "kg-v2026.1",
        "generatedAt": datetime.now(timezone.utc).replace(microsecond=0).isoformat(),
        "sourceXlsx": str(xlsx),
        "sourceXlsxSha256": sha256_file(xlsx),
        "stats": {
            "categoryCount": len(categories),
            "kpCount": len(kps),
            "edgeCount": sum(len(kp["prerequisites"]) for kp in kps),
            "directedCycles": 0,
        },
        "categories": categories,
        "knowledgePoints": kps,
    }
    bindings_payload = {
        "schemaVersion": "lesson-kp-bindings.v2026.1",
        "generatedAt": kg_payload["generatedAt"],
        "lessonOrder": LESSON_ORDER,
        "lessonKpCounts": {lid: len(by_lesson[lid]) for lid in LESSON_ORDER},
        "bindings": bindings_list,
    }

    KG_DIR.mkdir(parents=True, exist_ok=True)
    KG_JSON_PATH.write_text(json.dumps(kg_payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    BINDINGS_JSON_PATH.write_text(json.dumps(bindings_payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(
        f"Imported KG OK: {len(categories)} categories, {len(kps)} KPs, "
        f"{kg_payload['stats']['edgeCount']} symmetric edges, 0 cycles -> {KG_JSON_PATH}"
    )


def load_kg_and_bindings() -> tuple[dict[str, Any], dict[str, dict[str, Any]]]:
    if not KG_JSON_PATH.exists():
        raise SystemExit(f"请先运行 import-xlsx 生成 {KG_JSON_PATH}")
    kg = json.loads(KG_JSON_PATH.read_text(encoding="utf-8"))
    bdata = json.loads(BINDINGS_JSON_PATH.read_text(encoding="utf-8"))
    bmap = {item["name"]: item for item in bdata["bindings"]}
    for kp in kg["knowledgePoints"]:
        if kp["name"] in bmap:
            kp["targetLessonId"] = bmap[kp["name"]]["targetLessonId"]
            kp["termAliases"] = bmap[kp["name"]].get("termAliases", [kp["name"]])
    return kg, {kp["name"]: kp for kp in kg["knowledgePoints"]}


def cmd_brief(args: argparse.Namespace) -> None:
    lid = args.lesson
    if lid not in LESSON_RANK:
        raise SystemExit(f"未知 2026 课次编号: {lid}")
    target_rank = LESSON_RANK[lid]
    kg, kp_map = load_kg_and_bindings()

    current_kps = sorted(
        [kp for kp in kg["knowledgePoints"] if kp["targetLessonId"] == lid],
        key=lambda x: (x["topoRank"], x["rowNum"]),
    )
    allowed_prior = sorted(
        [kp for kp in kg["knowledgePoints"] if LESSON_RANK.get(kp["targetLessonId"], 999) < target_rank],
        key=lambda x: (LESSON_RANK[x["targetLessonId"]], x["topoRank"]),
    )
    future_forbidden = [
        (term, tlid, note)
        for term, tlid, note in FORBIDDEN_TERMS_BY_TARGET_LESSON
        if LESSON_RANK.get(tlid, 999) > target_rank
    ]

    print(f"# 讲义写前知识图谱约束简报：{lid}\n")
    print(f"- **真源**：`{KG_JSON_PATH.relative_to(REPO_ROOT)}`（{kg['stats']['kpCount']} 知识点，0 环）")
    if lid in EXT_HOST_LESSONS:
        print(f"- **高阶附加定位**：对应宿主讲次 `{EXT_HOST_LESSONS[lid]}` 的深度拓展讲义，合法先修延续至宿主讲次，不得越界提前引入后续主线术语。")
    print()
    print(f"## 1. 本讲计划引入知识点（严格按拓扑先修顺序，共 {len(current_kps)} 项）\n")
    print("| 顺序 | KP ID | 知识点名称 | 本讲前置依赖 | 图谱标准定义（首次出场必须同步落实） |")
    print("| :---: | :---: | --- | --- | --- |")
    for idx, kp in enumerate(current_kps, start=1):
        pres = "、".join(kp["prerequisites"]) if kp["prerequisites"] else "（根节点/无前置）"
        print(f"| {idx} | `{kp['kpId']}` | {kp['name']} | {pres} | {kp['definition']} |")

    print(f"\n## 2. 已学合法先修词汇（来自前置讲次，共 {len(allowed_prior)} 项）\n")
    if not allowed_prior:
        print("- 当前为全课第一讲，尚无前置讲次已定义控制术语；须完全从生活/工程物理经验出发自然引出本讲词汇。")
    else:
        for kp in allowed_prior:
            print(f"- [{kp['targetLessonId']}] {kp['name']}")

    print(f"\n## 3. 后续讲次越级术语禁区（共 {len(future_forbidden)} 项，正文中不得未定义裸用）\n")
    print("| 禁止裸用术语 | 正式归属讲次 | 说明 / 替代写法建议 |")
    print("| --- | :---: | --- |")
    for term, tlid, note in future_forbidden:
        print(f"| {term} | {tlid} | {note} |")


def strip_non_body_blocks(md_text: str) -> list[tuple[int, str]]:
    """保留必修正文行（跳过代码块、HTML 注释、directives 与默认折叠的 :::deepdive 拓展区）。"""
    out: list[tuple[int, str]] = []
    in_code = False
    in_deepdive = False
    in_widget = False
    for lineno, raw in enumerate(md_text.splitlines(), start=1):
        s = raw.strip()
        if s.startswith("```"):
            in_code = not in_code
            continue
        if in_code:
            continue
        if s.startswith(":::deepdive"):
            in_deepdive = True
            continue
        if s.startswith(":::"):
            if in_deepdive and s == ":::":
                in_deepdive = False
            elif s == ":::":
                in_widget = False
            else:
                in_widget = True
            continue
        if in_deepdive or in_widget:
            continue
        if s.startswith("<!--"):
            continue
        # Strip inline/display latex formulas before scanning prose
        cleaned = re.sub(r"\$\$[^$]*\$\$", " ", raw)
        cleaned = re.sub(r"\$[^$\n]+\$", " ", cleaned)
        out.append((lineno, cleaned))
    return out


def cmd_audit(args: argparse.Namespace) -> None:
    lid = args.lesson
    handout_path = Path(args.handout).resolve()
    if not handout_path.exists():
        raise SystemExit(f"找不到讲义文件: {handout_path}")
    if lid not in LESSON_RANK:
        raise SystemExit(f"未知 2026 课次编号: {lid}")
    target_rank = LESSON_RANK[lid]

    kg, _ = load_kg_and_bindings()
    body_lines = strip_non_body_blocks(handout_path.read_text(encoding="utf-8"))

    # 1. Check premature / forbidden future terms in mandatory body
    premature_hits: list[dict[str, Any]] = []
    for term, tlid, note in FORBIDDEN_TERMS_BY_TARGET_LESSON:
        if LESSON_RANK.get(tlid, 999) <= target_rank:
            continue
        for lineno, line in body_lines:
            if term in line:
                premature_hits.append({
                    "term": term,
                    "belongsToLesson": tlid,
                    "line": lineno,
                    "snippet": line.strip()[:90],
                    "note": note,
                })

    # 2. Check current lesson KPs coverage & relative appearance order
    current_kps = sorted(
        [kp for kp in kg["knowledgePoints"] if kp["targetLessonId"] == lid],
        key=lambda x: (x["topoRank"], x["rowNum"]),
    )
    first_seen: dict[str, int] = {}
    missing_kps: list[str] = []
    for kp in current_kps:
        aliases = kp.get("termAliases") or [kp["name"]]
        hit_line = None
        for lineno, line in body_lines:
            if any(a in line for a in aliases):
                hit_line = lineno
                break
        if hit_line is None:
            missing_kps.append(kp["name"])
        else:
            first_seen[kp["name"]] = hit_line

    # 3. Check in-lesson prerequisite order violations
    current_names = {kp["name"] for kp in current_kps}
    order_violations: list[dict[str, Any]] = []
    for kp in current_kps:
        cur_line = first_seen.get(kp["name"])
        if cur_line is None:
            continue
        for pre in kp["prerequisites"]:
            if pre in current_names:
                pre_line = first_seen.get(pre)
                if pre_line is None or pre_line > cur_line:
                    order_violations.append({
                        "kp": kp["name"],
                        "kpFirstLine": cur_line,
                        "prerequisite": pre,
                        "prereqFirstLine": pre_line,
                    })

    print(f"# 讲义先修与术语越级审计报告（{lid}）\n")
    print(f"- **检查文件**：`{handout_path}`")
    print(f"- **越级术语命中数**：`{len(premature_hits)}`")
    print(f"- **本讲应覆盖 KP 缺失数**：`{len(missing_kps)}`")
    print(f"- **本讲先修出场倒置数**：`{len(order_violations)}`\n")

    if premature_hits:
        print("## 1. 后续课次越级术语明细\n")
        print("| 行号 | 越级术语 | 正式归属 | 出现上下文 |")
        print("| :---: | --- | :---: | --- |")
        for h in premature_hits:
            print(f"| L{h['line']} | `{h['term']}` | {h['belongsToLesson']} | {h['snippet']} |")

    if missing_kps:
        print("\n## 2. 本讲图谱节点未在必修正文显式出场\n")
        for m in missing_kps:
            print(f"- {m}")

    if order_violations:
        print("\n## 3. 本讲图谱先修顺序倒置\n")
        for v in order_violations:
            print(
                f"- `{v['kp']}` (L{v['kpFirstLine']}) 早于其前置依赖 "
                f"`{v['prerequisite']}` ({'未出现' if v['prereqFirstLine'] is None else f'L{v['prereqFirstLine']}'})"
            )

    if args.strict and (premature_hits or order_violations):
        raise SystemExit(1)


def update_xlsx_definition(xlsx_path: Path, row_num: int, new_def: str) -> None:
    """Safely update column N at row_num by appending a new sharedString entry."""
    backup = xlsx_path.with_suffix(".xlsx.bak")
    shutil.copy2(xlsx_path, backup)
    try:
        with zipfile.ZipFile(xlsx_path, "r") as zin:
            items = {name: zin.read(name) for name in zin.namelist()}

        ET.register_namespace("", NS_MAIN)
        sst_root = ET.fromstring(items["xl/sharedStrings.xml"])
        si_elems = sst_root.findall("m:si", NS)
        new_idx = len(si_elems)
        new_si = ET.SubElement(sst_root, f"{{{NS_MAIN}}}si")
        new_t = ET.SubElement(new_si, f"{{{NS_MAIN}}}t")
        if new_def.startswith(" ") or new_def.endswith(" "):
            new_t.set("{http://www.w3.org/XML/1998/namespace}space", "preserve")
        new_t.text = new_def
        if "count" in sst_root.attrib:
            sst_root.attrib["count"] = str(int(sst_root.attrib["count"]) + 1)
        if "uniqueCount" in sst_root.attrib:
            sst_root.attrib["uniqueCount"] = str(new_idx + 1)
        items["xl/sharedStrings.xml"] = ET.tostring(sst_root, encoding="utf-8", xml_declaration=True)

        sheet_root = ET.fromstring(items["xl/worksheets/sheet1.xml"])
        target_row = None
        for r in sheet_root.findall(".//m:sheetData/m:row", NS):
            if int(r.attrib["r"]) == row_num:
                target_row = r
                break
        if target_row is None:
            raise ValueError(f"Row {row_num} not found in sheet1.xml")

        cell_ref = f"N{row_num}"
        target_cell = None
        for c in target_row.findall("m:c", NS):
            if c.attrib.get("r") == cell_ref:
                target_cell = c
                break
        if target_cell is None:
            target_cell = ET.SubElement(target_row, f"{{{NS_MAIN}}}c", {"r": cell_ref, "t": "s"})
        else:
            target_cell.attrib["t"] = "s"
            for child in list(target_cell):
                target_cell.remove(child)
        v_el = ET.SubElement(target_cell, f"{{{NS_MAIN}}}v")
        v_el.text = str(new_idx)
        items["xl/worksheets/sheet1.xml"] = ET.tostring(sheet_root, encoding="utf-8", xml_declaration=True)

        with zipfile.ZipFile(xlsx_path, "w", compression=zipfile.ZIP_DEFLATED) as zout:
            for name, data in items.items():
                zout.writestr(name, data)

        # Verify DAG & OOXML readability immediately
        parse_xlsx_kg(xlsx_path)
        backup.unlink()
    except Exception:
        shutil.copy2(backup, xlsx_path)
        backup.unlink()
        raise


def cmd_sync_def(args: argparse.Namespace) -> None:
    kg, _ = load_kg_and_bindings()
    target_kp = None
    for kp in kg["knowledgePoints"]:
        if kp["name"] == args.kp or kp["kpId"] == args.kp:
            target_kp = kp
            break
    if target_kp is None:
        raise SystemExit(f"找不到知识点: {args.kp}")

    old_def = target_kp["definition"]
    target_kp["definition"] = args.definition.strip()
    target_kp["lastSyncedAt"] = datetime.now(timezone.utc).replace(microsecond=0).isoformat()
    target_kp["syncSource"] = args.source

    if args.write_xlsx:
        xlsx = Path(args.xlsx).resolve()
        update_xlsx_definition(xlsx, target_kp["rowNum"], target_kp["definition"])
        kg["sourceXlsxSha256"] = sha256_file(xlsx)

    KG_JSON_PATH.write_text(json.dumps(kg, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    with SYNC_LOG_PATH.open("a", encoding="utf-8") as fh:
        fh.write(
            json.dumps(
                {
                    "timestamp": target_kp["lastSyncedAt"],
                    "kpId": target_kp["kpId"],
                    "name": target_kp["name"],
                    "source": args.source,
                    "writeXlsx": bool(args.write_xlsx),
                    "oldDefinition": old_def,
                    "newDefinition": target_kp["definition"],
                },
                ensure_ascii=False,
            )
            + "\n"
        )
    print(f"Synced definition for {target_kp['kpId']} ({target_kp['name']}) [write_xlsx={args.write_xlsx}]")


def cmd_export_xlsx(args: argparse.Namespace) -> None:
    """将仓库内校验通过的 kg-v2026.json 导出为可导入超星/未来学习中心的同步 .xlsx 文件。"""
    template_path = Path(args.template).resolve()
    kg_path = Path(args.kg).resolve()
    out_path = Path(args.out).resolve()
    if not template_path.exists():
        raise SystemExit(f"找不到模板 Excel: {template_path}")
    if not kg_path.exists():
        raise SystemExit(f"找不到图谱 JSON: {kg_path}")

    kg = json.loads(kg_path.read_text(encoding="utf-8"))
    categories: list[dict[str, Any]] = kg["categories"]
    kps: list[dict[str, Any]] = kg["knowledgePoints"]

    # Validate DAG & bidirectional symmetry before writing Excel
    kp_by_name = {kp["name"]: kp for kp in kps}
    if len(kp_by_name) != len(kps):
        raise ValueError("kg-v2026.json 存在重复知识点名称")
    for kp in kps:
        u = kp["name"]
        for p in kp.get("prerequisites", []):
            if p not in kp_by_name or u not in kp_by_name[p].get("postrequisites", []):
                raise ValueError(f"先修边缺失或不对称: {p} -> {u}")
        for nxt in kp.get("postrequisites", []):
            if nxt not in kp_by_name or u not in kp_by_name[nxt].get("prerequisites", []):
                raise ValueError(f"后置边缺失或不对称: {u} -> {nxt}")
        for rel in kp.get("related", []):
            if rel not in kp_by_name:
                raise ValueError(f"关联节点未解析: {u} <-> {rel}")

    # Organize categories and KPs hierarchically in original order
    cat_by_path: dict[tuple[str, ...], dict[str, Any]] = {tuple(c["path"]): c for c in categories}
    children_cats: dict[tuple[str, ...], list[tuple[str, ...]]] = defaultdict(list)
    for c in categories:
        pth = tuple(c["path"])
        parent = pth[:-1]
        children_cats[parent].append(pth)
    kps_by_cat: dict[tuple[str, ...], list[dict[str, Any]]] = defaultdict(list)
    for kp in kps:
        cp = tuple(kp["categoryPath"])
        if cp not in cat_by_path:
            raise ValueError(f"知识点 {kp['kpId']} ({kp['name']}) 的分类路径不存在: {cp}")
        kps_by_cat[cp].append(kp)

    rows_data: list[tuple[str, dict[str, str], str]] = []

    def emit_cat(path: tuple[str, ...]) -> None:
        cat = cat_by_path[path]
        lvl = len(path)
        col = "BCDEFGH"[lvl - 1]
        ht = "58" if lvl == 1 else "42"
        cells = {"A": "分类", col: cat["name"], "N": cat.get("description", "")}
        rows_data.append(("cat", cells, ht))
        for kp in kps_by_cat.get(path, []):
            kp_col = "BCDEFGH"[min(lvl, 6)]
            kp_cells = {
                "A": "知识点",
                kp_col: kp["name"],
                "I": ";".join(kp.get("prerequisites", [])),
                "J": ";".join(kp.get("postrequisites", [])),
                "K": ";".join(kp.get("related", [])),
                "L": ";".join(kp.get("tags", [])),
                "M": kp.get("knowledgeClass", ""),
                "N": kp.get("definition", ""),
            }
            rows_data.append(("kp", kp_cells, "64"))
        for child_path in children_cats.get(path, []):
            emit_cat(child_path)

    for root_path in children_cats.get((), []):
        emit_cat(root_path)

    # Read template zip and preserve rows 1..2 + styles/theme/workbook
    with zipfile.ZipFile(template_path, "r") as zin:
        items = {name: zin.read(name) for name in zin.namelist()}

    ET.register_namespace("", NS_MAIN)
    orig_sst_root = ET.fromstring(items["xl/sharedStrings.xml"])
    orig_sst = ["".join(t.text or "" for t in si.findall(".//m:t", NS)) for si in orig_sst_root.findall("m:si", NS)]
    sheet_root = ET.fromstring(items["xl/worksheets/sheet1.xml"])
    sheet_data = sheet_root.find("m:sheetData", NS)
    if sheet_data is None:
        raise ValueError("模板 sheet1.xml 缺少 sheetData")

    # Extract header rows 1 and 2 text before rebuilding sharedStrings
    new_sst_list: list[str] = []
    sst_idx: dict[str, int] = {}

    def intern(text: str) -> int:
        if text not in sst_idx:
            sst_idx[text] = len(new_sst_list)
            new_sst_list.append(text)
        return sst_idx[text]

    kept_rows = []
    for r in list(sheet_data.findall("m:row", NS)):
        rn = int(r.attrib["r"])
        if rn <= 2:
            for c in r.findall("m:c", NS):
                if c.attrib.get("t") == "s":
                    v = c.find("m:v", NS)
                    if v is not None and v.text is not None:
                        v.text = str(intern(orig_sst[int(v.text)]))
            kept_rows.append(r)
        sheet_data.remove(r)

    for r in kept_rows:
        sheet_data.append(r)

    all_cols = list("ABCDEFGHIJKLMN")
    cur_rnum = 3
    for kind, cell_map, ht in rows_data:
        row_el = ET.SubElement(
            sheet_data,
            f"{{{NS_MAIN}}}row",
            {"r": str(cur_rnum), "ht": ht, "customHeight": "1"},
        )
        for col in all_cols:
            if kind == "cat":
                style = "3" if col == "A" else "4"
            else:
                style = "5" if col in ("A", "M") else "6"
            val = cell_map.get(col, "")
            attrs = {"r": f"{col}{cur_rnum}", "s": style}
            if val:
                attrs["t"] = "s"
                c_el = ET.SubElement(row_el, f"{{{NS_MAIN}}}c", attrs)
                v_el = ET.SubElement(c_el, f"{{{NS_MAIN}}}v")
                v_el.text = str(intern(val))
            else:
                ET.SubElement(row_el, f"{{{NS_MAIN}}}c", attrs)
        cur_rnum += 1

    last_row = cur_rnum - 1
    dim_el = sheet_root.find("m:dimension", NS)
    if dim_el is not None:
        dim_el.attrib["ref"] = f"A1:N{last_row}"

    sst_out = ET.Element(
        f"{{{NS_MAIN}}}sst",
        {"count": str(len(new_sst_list)), "uniqueCount": str(len(new_sst_list))},
    )
    for text in new_sst_list:
        si = ET.SubElement(sst_out, f"{{{NS_MAIN}}}si")
        t_el = ET.SubElement(si, f"{{{NS_MAIN}}}t")
        if text.startswith(" ") or text.endswith(" ") or "\n" in text:
            t_el.set("{http://www.w3.org/XML/1998/namespace}space", "preserve")
        t_el.text = text

    items["xl/worksheets/sheet1.xml"] = ET.tostring(sheet_root, encoding="utf-8", xml_declaration=True)
    items["xl/sharedStrings.xml"] = ET.tostring(sst_out, encoding="utf-8", xml_declaration=True)

    out_path.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(out_path, "w", compression=zipfile.ZIP_DEFLATED) as zout:
        for name, data in items.items():
            zout.writestr(name, data)

    # Round-trip verification
    existing_map = {kp["name"]: kp["kpId"] for kp in kps}
    v_cats, v_kps = parse_xlsx_kg(out_path, existing_id_by_name=existing_map)
    if len(v_cats) != len(categories) or len(v_kps) != len(kps):
        raise ValueError(
            f"反向回读数量不一致: cats {len(v_cats)}!={len(categories)}, kps {len(v_kps)}!={len(kps)}"
        )
    print(
        f"Exported & verified Chaoxing XLSX OK: {len(v_cats)} categories, {len(v_kps)} KPs, "
        f"{sum(len(k['prerequisites']) for k in v_kps)} symmetric edges, 0 cycles -> {out_path}"
    )


def build_parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(description="2026 KG prerequisite guard and sync tool")
    sub = p.add_subparsers(dest="cmd", required=True)

    p_imp = sub.add_parser("import-xlsx", help="Parse aligned XLSX KG into repo JSON")
    p_imp.add_argument("--xlsx", default=str(DEFAULT_XLSX))
    p_imp.add_argument("--renumber", action="store_true", help="Force sequential KP-001..N renumbering")
    p_imp.set_defaults(func=cmd_import_xlsx)

    p_exp = sub.add_parser("export-xlsx", help="Export repo kg-v2026.json to Chaoxing-compatible XLSX")
    p_exp.add_argument("--template", default=str(DEFAULT_XLSX))
    p_exp.add_argument("--kg", default=str(KG_JSON_PATH))
    p_exp.add_argument("--out", default=str(KG_DIR / "自动控制原理-课程知识点_2026精简鲁棒对齐版.xlsx"))
    p_exp.set_defaults(func=cmd_export_xlsx)

    p_br = sub.add_parser("brief", help="Generate pre-writing prerequisite & definition brief")
    p_br.add_argument("--lesson", required=True)
    p_br.set_defaults(func=cmd_brief)

    p_au = sub.add_parser("audit", help="Audit handout markdown for premature/unintroduced terms")
    p_au.add_argument("--lesson", required=True)
    p_au.add_argument("--handout", required=True)
    p_au.add_argument("--strict", action="store_true")
    p_au.set_defaults(func=cmd_audit)

    p_sy = sub.add_parser("sync-def", help="Synchronize refined definition back to KG truth source")
    p_sy.add_argument("--kp", required=True, help="KP name or kpId")
    p_sy.add_argument("--definition", required=True)
    p_sy.add_argument("--source", default="handout-authoring")
    p_sy.add_argument("--write-xlsx", action="store_true")
    p_sy.add_argument("--xlsx", default=str(DEFAULT_XLSX))
    p_sy.set_defaults(func=cmd_sync_def)
    return p


def main() -> int:
    parser = build_parser()
    args = parser.parse_args()
    args.func(args)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
