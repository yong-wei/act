import { createPureType055Ship as o } from "./type055.mjs";
import { createPureAdoraShip as p } from "./adora-magic-city.mjs";
import { createPureXuelong2Ship as a } from "./xue-long-2.mjs";
import { createPureLngShip as c } from "./lng-changheng.mjs";
import { createPureMscTessaShip as s } from "./msc-tessa.mjs";
import { createPureTianjingShip as n } from "./tianjing.mjs";
import { createPureHysy981Ship as h } from "./hysy981-blender.mjs";
import "three";
import { e as A } from "./chunks/teachingInternalsKit-CEq6WikI.mjs";
import "three/examples/jsm/utils/BufferGeometryUtils.js";
const m = [
  { shipId: "type055", title: "055型南昌舰 (101)", create: o },
  { shipId: "adora-magic-city", title: "爱达·魔都号", create: p },
  { shipId: "xue-long-2", title: "雪龙2号", create: a },
  { shipId: "lng-changheng", title: "长恒系列 LNG 船", create: c },
  { shipId: "msc-tessa", title: "MSC Tessa", create: s },
  { shipId: "tianjing", title: "天鲸号绞吸挖泥船", create: n },
  { shipId: "hysy981-blender", title: "海洋石油981", create: h }
];
function T(e, t) {
  const r = m.find((i) => i.shipId === e);
  if (!r) throw new Error(`Unknown shipId: ${e}`);
  return r.create(t);
}
export {
  m as PURE_SHIP_FACTORIES,
  p as createPureAdoraShip,
  h as createPureHysy981Ship,
  c as createPureLngShip,
  s as createPureMscTessaShip,
  T as createPureShipById,
  n as createPureTianjingShip,
  o as createPureType055Ship,
  a as createPureXuelong2Ship,
  A as exportAssemblyToGLB
};
