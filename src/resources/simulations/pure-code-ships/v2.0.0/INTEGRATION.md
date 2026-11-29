# 纯代码七船接入指南（v2.0.0）

## 1. 运行环境与坐标系

- **Peer Dependency**：宿主项目需提供 `three@0.184.0`（含 `three/examples/jsm/*`）。`three-bvh-csg`、`three-mesh-bvh` 及各船参数 JSON 已全部内联进 `runtime/` 产物，不产生额外网络请求。
- **坐标系**：右手米制，`+Z` 艏向、`+X` 左舷、`+Y` 向上、`Y = 0` 为设计水线（DWL）。与仓库 Blender 导出 GLB 乘以 `modelToSceneMatrix` 后的场景坐标系一致，接入时无需额外旋转缩放。

## 2. 按需加载与总入口

- 全量入口：`import { PURE_SHIP_FACTORIES, createPureShipById, exportAssemblyToGLB } from './runtime/index.mjs'`
- 单船入口（推荐按需加载）：
  - `import { createPureType055Ship } from './runtime/type055.mjs'`
  - `import { createPureTianjingShip } from './runtime/tianjing.mjs'`
  - `import { createPureHysy981Ship } from './runtime/hysy981-blender.mjs'`
  - `import { createPureLngShip } from './runtime/lng-changheng.mjs'`
  - `import { createPureMscTessaShip } from './runtime/msc-tessa.mjs'`
  - `import { createPureXuelong2Ship } from './runtime/xue-long-2.mjs'`
  - `import { createPureAdoraShip } from './runtime/adora-magic-city.mjs'`
- TypeScript 类型声明位于 `./runtime/index.d.ts`。

## 3. Assembly 运行时接口

每个工厂函数返回统一的 `PureCodeShipAssembly`：

| 成员 | 说明 |
|---|---|
| `root: THREE.Group` | 整船根节点，直接加入 `THREE.Scene` |
| `metadata` | `shipId`、`title`、`loaM`、`beamM`、`dwlOffsetM`、`originNote` |
| `registry` | 组件注册表：`list()`、`get(id)`、`setExplode(0..1)`、`setVisible(id, bool)`、`isolate(id \| null)`、`highlight(id \| null)`、`findComponentId(obj)` |
| `animator` | 程序动画器：`list()`、`play(id)`、`pause()`、`setTime(sec)`、`setSpeed(x)`、`update(dt)`、`reset()` |
| `controls` / `setControl(id, val)` | 参数化关节滑块控制定义与写入方法 |
| `exportGLB()` | 通过 `GLTFExporter` 将当前装配体导出为标准二进制 `.glb` `ArrayBuffer`（已内置 `DataTexture` 兼容转换） |
| `dispose()` | 释放几何体、材质与程序化 `CanvasTexture`/`DataTexture` 资源 |

各船完整组件 ID、动画 ID 与控件列表请读取对应 `manifests/<shipId>.json`。

## 4. MSC Tessa 集装箱实例化与轻/满载控制

`msc-tessa` 的 3,525 个甲板/舱面箱位全部通过 `THREE.InstancedMesh` 构建，按尺寸与涂装分组挂载在 `cargo` 组件节点下：

- 实例网格命名规律：`Cargo.instances.<length_m>|<variant>`（共计 **3525** 个箱位，外排商标贴片同样按品牌分组为 `Container.mark.<brand>` `InstancedMesh`）。
- 接入项目无需重建几何体即可直接实现轻载/半载/满载或逐箱吊装动画：
  - **快速载况切换**：直接调整对应 `InstancedMesh.count`（需注意同一材质桶内实例顺序）或用零缩放矩阵 `matrix.makeScale(0, 0, 0)` 通过 `im.setMatrixAt(i, zeroMatrix)` 隐藏指定箱位并置 `im.instanceMatrix.needsUpdate = true`；
  - **逐箱高度/吊装动画**：读取 `im.getMatrixAt(i, m)` 在原始矩阵与目标位置之间插值即可。

## 5. 校验与发布状态

- 本包提供 `SHA256SUMS` 逐文件校验清单与独立校验脚本；
- 下游业务项目接入（`ACT_APPLICATION`）尚未在本仓执行，仅交付标准 ESM 运行时与元数据清单。
