# 纯代码七船三维资产发布包 v2.4.2

本发布包包含仓库全部 7 型船舶的**纯 TypeScript/Three.js 独立程序化重建**（零外部贴图、零运行时 JSON 拉取、零 WASM 解码器），已构建为可直接导入的 ES Module 运行时与完整元数据清单。

- **发布版本**：`v2.4.2`
- **唯一运行依赖**：`three@0.184.0`（ESM peer dependency）
- **统一场景坐标**：`+Z` 艏向（Bow）、`+X` 左舷（Port）、`+Y` 向上（Up），`Y = 0` 为设计水线（DWL），右手米制（与本仓已发布 GLB 应用 `modelToSceneMatrix` 后完全对齐）。
- **下游集成状态**：`ACT_APPLICATION: NOT_RUN`（由接入项目自行加载与驱动动画）。

## 7 船交付清单

| shipId | 船名 | 独立入口模块 | 三角面 (独立 / 实例化有效) | 组件数 | 动画数 | 控件数 |
|---|---|---|---|---|---|---|
| `type055` | 055型南昌舰 (101) | `runtime/type055.mjs` (342.3 KB) | 78,946 / 84,858 | 37 | 11 | 6 |
| `adora-magic-city` | 爱达·魔都号 Adora Magic City | `runtime/adora-magic-city.mjs` (143.1 KB) | 412,283 / 616,535 | 9 | 9 | 5 |
| `xue-long-2` | 雪龙 2 号极地科考破冰船 | `runtime/xue-long-2.mjs` (86.4 KB) | 157,871 / 157,871 | 5 | 13 | 4 |
| `lng-changheng` | 长恒号 174,000 m³ LNG 船 | `runtime/lng-changheng.mjs` (67.1 KB) | 184,240 / 184,276 | 6 | 6 | 3 |
| `msc-tessa` | 地中海泰莎轮 MSC Tessa | `runtime/msc-tessa.mjs` (449.4 KB) | 198,023 / 240,629 | 5 | 4 | 3 |
| `tianjing` | 天鲸号绞吸挖泥船 | `runtime/tianjing.mjs` (88.8 KB) | 120,724 / 120,724 | 51 | 19 | 10 |
| `hysy981-blender` | 海洋石油981 | `runtime/hysy981-blender.mjs` (245.1 KB) | 141,788 / 141,788 | 48 | 16 | 8 |

## 快速使用

```js
import * as THREE from 'three';
import { createPureShipById } from './runtime/index.mjs';

const ship = createPureShipById('type055');
scene.add(ship.root);

// 驱动动画或手动关节控制
ship.animator.play('all_systems');
function animate(dt) {
  ship.animator.update(dt);
}

// 爆炸拆装与组件显隐
ship.setExplode(0.5);
ship.registry.isolate('HANGAR_MAIN');
ship.registry.isolate(null);

// 释放显存与几何资源
ship.dispose();
```

若需按船型按需加载，可直接导入 `./runtime/<shipId>.mjs`，仅拉取对应单船逻辑与共享 chunk。完整接入与集装箱装载控制说明见 [INTEGRATION.md](./INTEGRATION.md)。
