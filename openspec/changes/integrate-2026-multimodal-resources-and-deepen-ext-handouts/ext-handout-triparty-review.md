# 6 讲纯线上扩展互动讲义三方评审档案

## 评审配置与准入标准

- **范围**：`ext-2-1`、`ext-2-4`、`ext-3-6`、`ext-4-6`、`ext-5-3`、`ext-6-1`（作者态 `course-content/authoring/lessons/<id>/design/<id>-handout.md`）
- **三方角色**：
  - **Party 1（主作者与机器门禁）**：`kg_prereq_guard.py audit --strict` + 内存态 `precheck_ext_handouts.ts` + GNU Octave 数值复核
  - **Party 2（科学性与契约独立审）**：Codex CLI，`model=gpt-6.1-sol`，`effort=high`，`permission=read`，scope=`act:ext-handouts-2026:triparty-review`，sessionId=`01a296fe-7ae1-7ab0-901a-a2a5174d76ea`
  - **Party 3（教学法与阅读体验独立审）**：Kimi CLI，`modelAlias=kimi-code/k3.1-pro`，`thinkingEffort=high`，严格只读前缀，sessionId=`session_d7477405-6e20-4422-9303-ad5ab067c08f`
- **准入硬门槛**：最多 3 轮，达到三方 **`0 P0`** 后方可导出接入 `course-content/runtime/` 与重建 XeLaTeX PDF。

---

## 轮次统计

| 轮次 | Party 2 (Codex) | Party 3 (Kimi) | 结论 |
| :---: | :--- | :--- | :--- |
| 第 1 轮 | `3 P0 / 5 P1 / 0 P2`（`ext-3-6`: 2 P0；`ext-4-6`: 1 P0） | `0 P0 / 13 P1 / 10 P2` | 阻断，进入统一修复与第 2 轮增量复核 |
| 第 2 轮 | **`0 P0 / 1 P1 / 0 P2`**（`ext-2-4` 收敛阶数括号需精准区分包络/绝对尾积分/实际误差） | **`0 P0 / 0 P1 / 0 P2`**（明确同意准入 runtime） | **满足 `0 P0` 准入**；且第 2 轮剩余 1 项 P1 已顺手收口 |

---

## 第 1 轮关键发现裁决与修复摘要

### 已接纳并修复（ACCEPT）
1. **ext-3-6（Codex P0 #1）**：`ext-3-6-nyquist-lab` 预设 `K=2.5` 由“顺时针转 1 圈”修正为“完整像曲线顺时针净绕临界点 2 圈（`R_CCW=-2, Z=2`）”，Octave 核验闭环特征根 `[-2.0929, +0.0465±1.0919j]`。
2. **ext-3-6（Codex P0 #2 / Kimi P1 #4）**：`qc-ext-3-6-outer-arc` 解析修正为“$F(s)=1/(s+1)$ 在全有限复平面无零点，唯一极点为 $s=-1$（位于左半平面，右半围线内部 $Z=P=0$）”。
3. **ext-4-6（Codex P0 #3）**：`ext-4-6-comp-lab` 由默认启用超前网络的 `compensator_design_lab` 切换为纯比例 `bode_nyquist_lab`（`K=1/2/4`），与正文 `PM=65.53°/51.83°/38.67°` 严格一致。
4. **ext-2-4（Codex P1 #4 / Kimi P1 #2）**：`ext-2-4-inv-deriv` 第 4 步改为一般 $O(\omega^{-3})$ / $O(\Omega^{-2})$ 上界，并在第 2 轮复核后精准收口为“当 $a_2\neq 0$ 时，非振荡包络为 $\Theta(\omega^{-3})$，固定 $t>0$ 的绝对尾积分为 $\Theta(\Omega^{-2})$，实际截断误差仍按上述 $O$ 上界估计”。
5. **ext-2-4（Codex P1 #5）**：Gibbs 过冲明确标注“约为 $|D|$ 的 $17.90\%$，等价于奇延拓跳变量 $2|D|$ 的 $8.949\%$”。
6. **ext-4-6 / ext-5-3 / ext-6-1（Codex P1 #6）**：在附录 `deepdive` 结束 `:::` 前补加 `<!-- pdf-exclude-line -->`，消除打印投影孤立结束符（Pandoc 与内存态校验均归零）。
7. **Kimi P1 #5 / #6 / #9 / #11**：`ext-3-6` 拆分 `ext-3-6-delay-root-deriv` 移至延迟模型定义之后；`ext-4-6` 拆分为 `ext-4-6-2dof-deriv` 与 `ext-4-6-robust-deriv`；`ext-5-3` 补齐丢番图方程三条系数方程求解步骤（Octave 残差 `0.000e+00`）；`ext-6-1` 输出反馈补齐 $\mathbf{D}=\mathbf{0}$ 或 $\mathbf{I}+\mathbf{H}\mathbf{D}$ 可逆适定条件。
8. **Kimi P1 #13 & P2**：重排 18 道快检选项位置（核实实际答案分布：`A=6, B=1, C=6, D=5`，彻底消除原 `B=15` 的严重集中偏差，18 题答案与解析经 Codex 逐题复核 100% 一一对应）；统一 6 讲三列 `:::symbols`（符号｜定义｜单位）、文末「本专题要点小结」、以及纯净教材语体（去除 `Car Lab 2S`、`平台三大实体`、`随堂核查`、`彻底封堵/无懈可击/完美吻合` 等）。

### 延期迭代（DEFER，非本轮接入阻断）
- **Kimi P1 #1 / #3 / #7 / #8（新建定制前端仿真 scene）**：当前 `ControlStageLab` 仅支持既有 10 种 Rust/WASM 场景；按仓库规范本轮不新增 TS 仿真 stepper 或扩写新场景，现存 6 个 `:::lab` 均已绑定严格自洽的既有场景作为前置/参照观察台。
- **Kimi P1 #10 / #12（大规模精简 ext-5-3 / ext-6-1 核心定义数量）**：保留全部已归档 289 知识点覆盖完整性（`kg_prereq_guard.py --strict` 零缺失），留作后续教学拆分迭代考虑。

---

## 最终结论

- 第 2 轮复核后：**Codex = `0 P0`，Kimi = `0 P0`（明确同意准入）**；剩余 1 项 `ext-2-4` P1 表述已在作者态精确收口。
- **准入裁决**：允许正式执行 `export_runtime.py`、`handout:compile`、`handout:pdf` 与 `handout:validate`，将 6 讲深化后的扩展讲义接入 `course-content/runtime/`。
