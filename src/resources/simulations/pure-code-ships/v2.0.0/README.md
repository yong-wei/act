# 纯代码七船三维资产发布包 v2.0.0

本发布包包含仓库全部 7 型船舶的**纯 TypeScript/Three.js 独立程序化重建**（零外部贴图、零运行时 JSON 拉取、零 WASM 解码器），已构建为可直接导入的 ES Module 运行时与完整元数据清单。

- **发布版本**：`v2.0.0`
- **唯一运行依赖**：`three@0.184.0`（ESM peer dependency）
- **统一场景坐标**：`+Z` 艏向（Bow）、`+X` 左舷（Port）、`+Y` 向上（Up），`Y = 0` 为设计水线（DWL），右手米制（与本仓已发布 GLB 应用 `modelToSceneMatrix` 后完全对齐）。
- **下游集成状态**：`ACT_APPLICATION: NOT_RUN`（由接入项目自行加载与驱动动画）。

## 7 船交付清单

| shipId | 船名 | 独立入口模块 | 三角面 (独立 / 实例化有效) | 组件数 | 动画数 | 控件数 |
|---|---|---|---|---|---|---|
| `type055` | 055型南昌舰 (101) | `runtime/type055.mjs` (330.5 KB) | 75,856 / 81,768 | 37 | 11 | 6 |
| `adora-magic-city` | 爱达·魔都号 Adora Magic City | `runtime/adora-magic-city.mjs` (127.4 KB) | 555,109 / 1,014,969 | 9 | 9 | 5 |
| `xue-long-2` | 雪龙 2 号极地科考破冰船 | `runtime/xue-long-2.mjs` (77.6 KB) | 241,699 / 241,699 | 5 | 13 | 4 |
| `lng-changheng` | 长恒号 174,000 m³ LNG 船 | `runtime/lng-changheng.mjs` (55.7 KB) | 404,146 / 404,182 | 6 | 6 | 3 |
| `msc-tessa` | 地中海泰莎轮 MSC Tessa | `runtime/msc-tessa.mjs` (440.8 KB) | 414,723 / 4,777,125 | 5 | 4 | 3 |
| `tianjing` | 天鲸号绞吸挖泥船 | `runtime/tianjing.mjs` (78.6 KB) | 112,176 / 112,176 | 51 | 19 | 10 |
| `hysy981-blender` | 海洋石油981 | `runtime/hysy981-blender.mjs` (235.8 KB) | 168,276 / 168,276 | 48 | 16 | 8 |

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
