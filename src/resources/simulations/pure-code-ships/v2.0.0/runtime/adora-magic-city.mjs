import * as W from "three";
import { m as Tt, o as No, T as it, b as zo, M as h0, p as po, a as Fo, c as Oo, d as Co, f as d0, g as _0, S as p0, P as u0, h as m0, e as M0, i as g0 } from "./chunks/exporter-QiBPEHdg.mjs";
import "three/examples/jsm/utils/BufferGeometryUtils.js";
import "three/examples/jsm/exporters/GLTFExporter.js";
function Gt(t, r, o) {
  const a = Math.max(0, Math.min(1, (o - t) / (r - t)));
  return a * a * (3 - 2 * a);
}
function Zt(t) {
  return po(t.map((r) => r[0]), t.map((r) => r[1]));
}
function Kt(t, r, o = 0.3, a = 6) {
  const s = [];
  for (const [n, f, y] of [
    [t / 2 - o, r / 2 - o, 0],
    [-t / 2 + o, r / 2 - o, 90],
    [-t / 2 + o, -r / 2 + o, 180],
    [t / 2 - o, -r / 2 + o, 270]
  ])
    for (let p = 0; p <= a; p++) {
      const l = W.MathUtils.degToRad(y + 90 * p / a);
      s.push([n + o * Math.cos(l), f + o * Math.sin(l)]);
    }
  return s;
}
function zt(t, r, o) {
  const a = [];
  for (let n = 0; n < t.length; n++) {
    const f = t[n], y = t[(n + 1) % t.length], p = o ? f[0] >= r : f[0] <= r, l = o ? y[0] >= r : y[0] <= r;
    if (p && a.push(f), p !== l) {
      const M = (r - f[0]) / (y[0] - f[0]);
      a.push([r, f[1] + M * (y[1] - f[1])]);
    }
  }
  const s = [];
  for (const n of a)
    (!s.length || Math.hypot(n[0] - s[s.length - 1][0], n[1] - s[s.length - 1][1]) > 1e-7) && s.push(n);
  return s.length > 1 && Math.hypot(s[0][0] - s[s.length - 1][0], s[0][1] - s[s.length - 1][1]) < 1e-7 && s.pop(), s;
}
function Uo(t) {
  const r = t.geometry, o = new h0(r), a = new W.Ray();
  return { bvh: o, raycast: (n, f, y) => {
    a.origin.copy(n), a.direction.copy(f).normalize();
    const p = o.raycastFirst(a, W.DoubleSide);
    return !p || p.distance > y ? null : p.point.clone();
  } };
}
class N {
  v = [];
  f = [];
  mi = [];
  smooth = [];
  add(r, o, a = 0, s = !1) {
    const n = No(r, o), f = this.v.length;
    for (const y of r) this.v.push([y[0], y[1], y[2]]);
    for (const y of n)
      this.f.push(y.map((p) => f + p)), this.mi.push(a), this.smooth.push(s);
  }
  loft(r, o = 0, a = !0, s = !0) {
    if (r.length < 2) return;
    const n = r[0].length, f = r.flat(), y = [];
    for (let p = 0; p < r.length - 1; p++)
      for (let l = 0; l < n; l++) y.push([p * n + l, p * n + (l + 1) % n, (p + 1) * n + (l + 1) % n, (p + 1) * n + l]);
    a && (y.push(Array.from({ length: n }, (p, l) => n - 1 - l)), y.push(Array.from({ length: n }, (p, l) => (r.length - 1) * n + l))), this.add(f, y, o, s);
  }
  rod(r, o, a, s = 0, n, f = 10) {
    const y = new W.Vector3(...r), p = new W.Vector3(...o);
    if (y.distanceToSquared(p) < 1e-12) return;
    const l = p.clone().sub(y).normalize(), M = Math.abs(l.z) < 0.9 ? new W.Vector3(0, 0, 1) : new W.Vector3(1, 0, 0), m = new W.Vector3().crossVectors(l, M).normalize(), w = new W.Vector3().crossVectors(l, m), E = n ?? a, I = (C, z) => Array.from({ length: f }, (q, H) => {
      const P = H * it / f, e = C.clone().addScaledVector(m, z * Math.cos(P)).addScaledVector(w, z * Math.sin(P));
      return [e.x, e.y, e.z];
    });
    this.loft([I(y, a), I(p, E)], s);
  }
  box(r, o, a = 0) {
    const [s, n, f] = r, y = o[0] / 2, p = o[1] / 2, l = o[2] / 2, M = [];
    for (const m of [-1, 1])
      for (const [w, E] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) M.push([s + w * y, n + E * p, f + m * l]);
    this.add(M, [[3, 2, 1, 0], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]], a, !1);
  }
  ring(r, o, a, s, n, f, y = 1, p = 48) {
    const [l, M] = r, w = [
      [o, a, s],
      [o, a, n],
      [o - f, a - f, n],
      [o - f, a - f, s]
    ].map(
      ([I, C, z]) => Array.from({ length: p }, (q, H) => [l + I * Math.cos(H * it / p), M + C * Math.sin(H * it / p), z])
    ), E = this.v.length;
    this.loft(w, y, !1, !0);
    for (let I = 0; I < p; I++)
      this.f.push([E + 3 * p + I, E + 3 * p + (I + 1) % p, E + (I + 1) % p, E + I]), this.mi.push(y), this.smooth.push(!1);
  }
  prism(r, o, a, s = 0) {
    this.loft([r.map(([n, f]) => [n, f, o]), r.map(([n, f]) => [n, f, a])], s, !0, !1);
  }
  roundedBox(r, o, a, s = 0) {
    const [n, f, y] = r, [p, l, M] = o;
    this.prism(Kt(p, l, a).map(([m, w]) => [n + m, f + w]), y - M / 2, y + M / 2, s);
  }
  polyRing(r, o, a, s, n = 0) {
    const f = r.length, y = [
      r.map(([l, M]) => [l, M, a]),
      r.map(([l, M]) => [l, M, s]),
      o.map(([l, M]) => [l, M, s]),
      o.map(([l, M]) => [l, M, a])
    ], p = this.v.length;
    this.loft(y, n, !1, !1);
    for (let l = 0; l < f; l++)
      this.f.push([p + 3 * f + l, p + 3 * f + (l + 1) % f, p + (l + 1) % f, p + l]), this.mi.push(n), this.smooth.push(!1);
  }
  buildGeometry() {
    const r = this.smooth.map((o, a) => o && this.f[a].length === 4);
    return zo(this.v, this.f, {
      smooth: r,
      matIndices: this.mi,
      surfaceTileM: [10, 10]
    });
  }
}
class A0 {
  mats = {};
  root;
  componentGroups = /* @__PURE__ */ new Map();
  extraTextures = [];
  amMats = [];
  wpMats = [];
  outMats = [];
  boatMats = {};
  topMats = [];
  g03Mats = [];
  constructor(r) {
    this.root = new W.Group(), this.root.name = "ADORA_MAGIC_CITY_ROOT", r.add(this.root);
    const o = Tt({ name: "G03_WHITE", linearRgb: [0.83, 0.86, 0.88], roughness: 0.4, metalness: 0, clearcoat: 0.2, backfaceCull: !1 }), a = Tt({ name: "G03_GLAZING", linearRgb: [0.028, 0.1, 0.14], roughness: 0.2, metalness: 0.25, clearcoat: 0.6, backfaceCull: !1 }), s = Tt({ name: "G03_DECK", linearRgb: [0.43, 0.39, 0.3], roughness: 0.58, metalness: 0, backfaceCull: !1 }), n = Tt({ name: "G03_DARK", linearRgb: [0.028, 0.033, 0.04], roughness: 0.58, metalness: 0, backfaceCull: !1 });
    this.g03Mats.push(o, a, s, n), this.mats.G03_WHITE = o, this.mats.G03_GLAZING = a, this.mats.G03_DECK = s, this.mats.G03_DARK = n;
    const f = {
      WHITE: [0.88, 0.89, 0.85],
      ORANGE: [1, 0.31, 0.018],
      DOOR: [0.028, 0.1, 0.14],
      GLASS: [0.028, 0.1, 0.14],
      RUBBER: [0.07, 0.075, 0.065],
      METAL: [0.3, 0.33, 0.32]
    };
    for (const [l, M] of Object.entries(f)) {
      const m = Tt({
        name: `G04_${l}`,
        linearRgb: M,
        roughness: l === "GLASS" ? 0.2 : 0.4,
        metalness: l === "GLASS" ? 0.25 : 0,
        clearcoat: l === "WHITE" ? 0.2 : l === "GLASS" ? 0.6 : 0,
        backfaceCull: !1
      });
      this.boatMats[l] = m, this.mats[`G04_${l}`] = m;
    }
    this.topMats.push(
      Tt({ name: "G04_TOP_WHITE", linearRgb: [0.84, 0.87, 0.89], roughness: 0.4, clearcoat: 0.2, backfaceCull: !1 }),
      Tt({ name: "G04_TOP_SOOT", linearRgb: [0.022, 0.019, 0.017], roughness: 0.4, backfaceCull: !1 }),
      Tt({ name: "G04_TOP_EXHAUST", linearRgb: [0.25, 0.23, 0.2], roughness: 0.4, metalness: 0.65, backfaceCull: !1 }),
      Tt({ name: "G04_TOP_SEAM", linearRgb: [0.58, 0.62, 0.65], roughness: 0.4, backfaceCull: !1 })
    ), this.topMats.forEach((l) => this.mats[l.name] = l), [
      [0.84, 0.87, 0.87],
      // 0 WHITE
      [0.39, 0.21, 0.09],
      // 1 TEAK
      [0.018, 0.055, 0.1],
      // 2 NAVY
      [0.48, 0.33, 0.13],
      // 3 BRASS
      [0.85, 0.8, 0.67],
      // 4 CUSHION
      [0.015, 0.025, 0.03],
      // 5 DARK
      [0.018, 0.38, 0.48],
      // 6 WATER
      [0.055, 0.32, 0.42],
      // 7 TILE
      [0.08, 0.25, 0.11],
      // 8 GREEN
      [0.018, 0.27, 0.56],
      // 9 BLUE
      [0.94, 0.56, 0.045],
      // 10 YELLOW
      [1, 0.65, 0.25],
      // 11 LIGHT
      [0.44, 0.26, 0.12],
      // 12 WOOD2
      [0.34, 0.18, 0.07]
      // 13 WOOD3
    ].forEach((l, M) => {
      const m = Tt({
        name: `G04_AM_${M}`,
        linearRgb: l,
        metalness: M === 3 ? 0.65 : 0,
        roughness: M === 3 || M === 6 || M === 7 ? 0.2 : 0.6,
        clearcoat: M === 6 ? 0.65 : M === 0 ? 0.2 : 0,
        emissiveIntensity: M === 11 ? 3 : 0,
        emissiveRgb: M === 11 ? [1, 0.55, 0.19] : void 0,
        backfaceCull: !1
      });
      this.amMats.push(m), this.mats[m.name] = m;
    }), this.wpMats.push(...this.amMats);
    for (const [l, M] of [
      ["WP_DEEP_BLUE", [0.012, 0.085, 0.28]],
      ["WP_SKY_BLUE", [0.075, 0.48, 0.72]],
      ["WP_JOINT", [0.3, 0.52, 0.62]]
    ]) {
      const m = Tt({ name: l, linearRgb: M, roughness: 0.23, metalness: 0.1, clearcoat: 0.4, backfaceCull: !1 });
      this.wpMats.push(m), this.mats[l] = m;
    }
    for (const [l, M, m] of [
      ["OUT_WHITE", [0.84, 0.87, 0.89], 0],
      ["OUT_DARK", [0.022, 0.028, 0.033], 0.45],
      ["OUT_STEEL", [0.28, 0.32, 0.35], 0.75],
      ["OUT_BRONZE", [0.55, 0.31, 0.09], 0.8],
      ["OUT_RED", [0.19, 0.026, 0.018], 0.15],
      ["OUT_ROPE", [0.34, 0.23, 0.12], 0],
      ["OUT_DECK", [0.12, 0.2, 0.2], 0]
    ]) {
      const w = Tt({ name: l, linearRgb: M, roughness: 0.4, metalness: m, backfaceCull: !1 });
      this.outMats.push(w), this.mats[l] = w;
    }
    for (const [l, M] of [
      ["OUT_NAV_RED", [0.75, 0.012, 8e-3]],
      ["OUT_NAV_GREEN", [0.02, 0.55, 0.08]]
    ]) {
      const m = Tt({ name: l, linearRgb: M, roughness: 0.4, emissiveIntensity: 1.2, emissiveRgb: M, backfaceCull: !1 });
      this.outMats.push(m), this.mats[l] = m;
    }
    const p = Tt({ name: "OUT_FLAG_RED", linearRgb: [0.75, 0.012, 8e-3], roughness: 0.45, backfaceCull: !1 });
    this.outMats.push(p), this.mats.OUT_FLAG_RED = p;
  }
  group(r) {
    let o = this.componentGroups.get(r);
    return o || (o = new W.Group(), o.name = `Component.${r}`, this.root.add(o), this.componentGroups.set(r, o)), o;
  }
  empty(r, o = [0, 0, 0], a = "outfitting", s) {
    const n = new W.Group();
    return n.name = r, n.position.set(o[0], o[1], o[2]), (s ?? this.group(a)).add(n), n;
  }
  emit(r, o, a, s, n = [0, 0, 0], f = 0, y) {
    const p = r.buildGeometry(), l = r.mi[0] ?? 0, M = a.length === 1 ? a[0] : p.groups.length === 0 ? a[l] ?? a[0] : a, m = new W.Mesh(p, M);
    return m.name = o, m.position.set(n[0], n[1], n[2]), f !== 0 && (m.rotation.z = f), m.castShadow = !0, m.receiveShadow = !0, (y ?? this.group(s)).add(m), m;
  }
}
const b0 = { stem_root_x: 143, bulb_tip_x: 157, bulb_tip_z: -3.9, bulb_cap_start_x: 150, waterline_half_width: [[-161.8, 14.6], [-157.8, 18.6], [60, 18.6], [85, 17.8], [105, 14], [120, 9], [132, 4.5], [140, 1.2], [143, 0], [161.8, 0]], deck_height: [[-161.8, 13.5], [70, 13.5], [82, 13.5], [90, 23.6], [140.5, 23.6], [161.8, 21.22]], stem_profile: [[143, 0], [143.35, 3], [145, 7], [149, 12], [155, 17], [161.8, 21.22]], crown: [[-161.8, 0], [143, 0], [145, -0.1], [150, -0.65], [157, -3.9]], equator: [[-161.8, -0.3], [-150, -1.2], [-130, -2.8], [-110, -4.16], [110, -4.16], [132, -3.7], [143, -3.4], [150, -3.5], [157, -3.9]], keel: [[-161.8, -0.8], [-153, -1.7], [-140, -3.8], [-120, -6.8], [-100, -8.26], [100, -8.26], [125, -8], [138, -7.8], [150, -7.5], [157, -3.9]], belly_half_width: [[-161.8, 14.6], [-157.8, 18.6], [60, 18.6], [85, 17.8], [105, 14], [120, 9], [132, 5], [140, 3.8], [143, 3.4], [150, 3.3], [157, 0]], floor_half_width: [[-161.8, 0], [-150, 3], [-130, 10], [-110, 14.5], [70, 14.5], [100, 10], [120, 3], [132, 0], [157, 0]], status: "DESIGN_APPROXIMATION_PENDING_VISUAL_REVIEW", source_refs: ["sws-livery-01.jpg", "sws-livery-02.jpg", "sws-livery-03.jpg", "sws-livery-04.jpg", "commons-kochi.jpg"], method: "shared-rail upper side, forefoot, asymmetric bulb, bilge, keel and transom patches" }, x0 = {
  photoHull: b0
}, w0 = [{ id: "BOAT", z: 13.5, aft: -156, front: 83, half_width: 18.3, front_depth: 5, corner: 4 }, { id: "L1", z: 20.4, aft: -157.8, front: 84, half_width: 22.1, front_depth: 6, corner: 6 }, { id: "L2", z: 24.8, aft: -150.5, front: 140.5, half_width: 20, front_depth: 22, corner: 7 }, { id: "L3", z: 28.5, aft: -148.9, front: 136.1, half_width: 19.9, front_depth: 21, corner: 7 }, { id: "L4", z: 32.2, aft: -147.3, front: 131.7, half_width: 19.8, front_depth: 20, corner: 7 }, { id: "L5", z: 35.9, aft: -145.7, front: 127.3, half_width: 19.7, front_depth: 19, corner: 7 }, { id: "L6", z: 39.6, aft: -144, front: 122.9, half_width: 19.6, front_depth: 18, corner: 7 }, { id: "L7", z: 43.2, aft: -143.6, front: 118.5, half_width: 19.5, front_depth: 17, corner: 4 }, { id: "L8", z: 47, aft: 32, front: 114.1, half_width: 18.8, front_depth: 16, corner: 5 }, { id: "L9", z: 50.8, aft: 40, front: 109.7, half_width: 18, front_depth: 15, corner: 5 }, { id: "ROOF", z: 54.6, aft: 46, front: 105.3, half_width: 17.2, front_depth: 14, corner: 5 }], y0 = 0.28, R0 = 2.1, O0 = [["AFT", -200, -92], ["MID", -92, 75], ["FORE", 75, 200]], C0 = { floor: "L4", aft: 102, front: 133.5, half_width: 23.1, front_depth: 9, corner: 3, roof_fraction: 0.5 }, L0 = { x: -61, base: 55.2, shoulder: 67.5, half_length: 10.4, half_width: 6 }, T0 = { black_stop_x: 23, L7_black_start_x: 4.3, L6_outstand: 1.15, L6_outstand_range: [-126, -40], aft_house_start: -116, aft_house_front: -24, funnel_platform: { aft: -84, front: -40, half_width: 11.6, front_depth: 4, corner: 4 }, railing_height: 1.1, railing_post_spacing: 2, bare_end_length: 9.3, fore_join_x: [78, 90] }, Bt = {
  decks: w0,
  slab_thickness: y0,
  balcony_depth: R0,
  regions: O0,
  bridge: C0,
  funnel: L0,
  special: T0
}, E0 = { x_at_dwl: -161.5, dx_dz: 0.29, full_until_x: -150, fade_end_x: -140 }, S0 = { full_width_until_x: 84, vertical_blend: [0, 10] }, v0 = { x_at_z: 140.5, z: 24.8, dx_dz: -1.1812080536912752, wall_setback: 2.1 }, P0 = { pitch: 3.1, window_width: 0.72, window_height: 1.1, window_sill: 0.82, door_width: 0.86, door_height: 2.25, door_sill: 0.1 }, G0 = { top_z: 43.2, bottom_aft: -147.2, top_aft: -143.6, front: 23, corner: 4 }, kt = {
  aft_plane: E0,
  fore_hull: S0,
  front_facade: v0,
  cabins: P0,
  L6_closed: G0
}, D0 = { x_start: -108, x_full_start: -100, x_full_end: 70, x_end: 78, bottom_z: 6.8, top_z: 20.4, top_inset: 4.1 }, I0 = [{ id: "N4_SMALL", z: 4.75, range: [-151, 132], pitch: 3.4, width: 0.78, height: 1.1, radius: 0.28 }, { id: "N3_BOAT", z: 8.9, range: [-99, 73], pitch: 3.5, width: 1.5, height: 1.75, radius: 0.48 }, { id: "N3_AFT", z: 8.9, range: [-148, -112], pitch: 3.5, width: 0.9, height: 1.35, radius: 0.3 }, { id: "N3_FORE", z: 8.9, range: [83, 134], pitch: 3.5, width: 0.85, height: 1.2, radius: 0.28 }, { id: "N1_FORE", z: 17.6, centers: [96, 99, 102, 105, 108], width: 1.65, height: 2.25, radius: 0.3 }, { id: "N2_FORE", z: 12, centers: [85.5, 89, 92.5, 96, 99.5, 103], width: 0.68, height: 1.65, radius: 0.31 }, { id: "N1_AFT", z: 16.9, centers: [-135, -131, -127, -123], width: 0.72, height: 2.85, radius: 0.34 }, { id: "N2_AFT", z: 12, centers: [-136, -132.8, -129.6, -126.4, -123.2, -120], width: 0.86, height: 2.2, radius: 0.4 }, { id: "N1_AFT_GALLERY", z: 17.1, centers: [-146], width: 10, height: 2.55, radius: 0.16 }, { id: "N2_AFT_GALLERY", z: 12, centers: [-148], width: 12, height: 2.5, radius: 0.16 }], N0 = { z_levels: [12.1, 16.8], pitch: 7, width: 1.6, height: 1.8, bar_pitch: 0.22, range: [-98, 69] }, z0 = { corner_segments: 4 }, Lo = {
  slope: D0,
  window_rows: I0,
  vents: N0,
  geometry: z0
}, B0 = [{ id: "BOAT", z: 13.5, aft: -156, front: 83, half_width: 18.3, front_depth: 5, corner: 4 }, { id: "L1", z: 20.4, aft: -157.8, front: 84, half_width: 22.1, front_depth: 6, corner: 6 }, { id: "L2", z: 24.8, aft: -153.3, front: 140.5, half_width: 20, front_depth: 22, corner: 7 }, { id: "L3", z: 28.5, aft: -149.6, front: 136.1, half_width: 19.9, front_depth: 21, corner: 7 }, { id: "L4", z: 32.2, aft: -145.9, front: 131.7, half_width: 19.8, front_depth: 20, corner: 7 }, { id: "L5", z: 35.9, aft: -142.2, front: 127.3, half_width: 19.7, front_depth: 19, corner: 7 }, { id: "L6", z: 39.6, aft: -144, front: 122.9, half_width: 19.6, front_depth: 18, corner: 7 }, { id: "L7", z: 43.2, aft: -139, front: 118.5, half_width: 19.5, front_depth: 17, corner: 7 }, { id: "L8", z: 47, aft: 32, front: 114.1, half_width: 18.8, front_depth: 16, corner: 5 }, { id: "L9", z: 50.8, aft: 40, front: 109.7, half_width: 18, front_depth: 15, corner: 5 }, { id: "ROOF", z: 54.6, aft: 46, front: 105.3, half_width: 17.2, front_depth: 14, corner: 5 }], F0 = {
  decks: B0
}, U0 = [
  { d: "M161.4 23 C150 17 139 13.5 125 17 C119 18.5 116 19.8 114 18 C116 18.4 119 17.5 123 16 C136 11.6 153 14 161.4 21 Z", fill: "#075699" },
  { d: "M158 18.7 C144 10.7 132 12.4 120 16.7 C132 10.2 144 10.5 158 18.7 Z", fill: "#159e91" },
  { d: "M117 17.5 C132 16 137 10 110 6 C131 11.2 123 15.8 117 17.5 Z", fill: "#c52c35" },
  { d: "M119 16.8 C130 14.5 126 10.3 112 7.5 C123 11.3 125 13.9 119 16.8 Z", fill: "#853644" },
  { d: "M159 10 C146 12 130 9 135 4 C143 -1 155 1 161 3 C151 -1 125 -.1 121 3.5 C115 9.4 145 13.3 159 10 Z", fill: "#35a6ce" },
  { d: "M150 5 C130 -1 110 0 85 5 C67 9 49 8 38 4 C59 11 76 7 94 4 C118 -.2 134 1.5 150 5 Z", fill: "#11659f" },
  { d: "M111 8 C95 10 80 7 90 3 C99 0 103 2 108 3 C101 -1 79 -.5 73 3 C66 8 93 10 111 8 Z", fill: "#bb283a" },
  { d: "M108 7.5 C94 7 84 5 90 3.5 C93 2.3 100 2.2 104 3 C98 0.8 83 1.9 82 4 C81 6 93 8 108 7.5 Z", fill: "#edb73c" },
  { d: "M104 7 C94 6 88 4.8 93 3.7 C89 2.8 84 4 87 5.2 C91 6.8 99 7.4 104 7 Z", fill: "#963446" },
  { d: "M63 6 C41 15 20 11 29 5 C40 -1 63 2 70 5 C51 1 38 3 36 6 C34 12 50 10 63 6 Z", fill: "#279eca" },
  { d: "M60 7 C42 11 33 9 39 6 C43 4 51 4 55 5 C44 1.7 30 5 34 8 C39 12 54 10 60 7 Z", fill: "#136b9c" },
  { d: "M28 8 C15 14 -4 10 8 5 C16 1 23 3 24 4 C9 -.3 -8 5 -5 8 C0 13 22 12 28 8 Z", fill: "#c5353e" },
  { d: "M21 8 C10 10 5 8 9 6 C14 4 17 5 18 5 C6 2 0 8 7 9 C12 10 18 9 21 8 Z", fill: "#d6a430" },
  { d: "M-9 7 C-31 13 -42 8 -32 4 C-20 0 -13 4 -9 5 C-23 -1 -43 2 -45 7 C-46 12 -24 13 -9 7 Z", fill: "#238cba" },
  { d: "M-64 6 C-76 9 -88 8 -85 4 C-80 0 -69 2 -66 4 C-80 -1 -98 2 -96 6 C-94 11 -74 9 -64 6 Z", fill: "#1c7baa" }
], V0 = [
  [-112, 6],
  [-53, 8],
  [-16, 12],
  [67, 11],
  [137, 9]
], $0 = [
  { d: "M250 32 L462 208 Q309 132 95 474 L168 247 Z", fill: "#138bc6" },
  { d: "M95 474 Q280 124 444 215 Q305 160 95 474", fill: "#1671ad" },
  { d: "M95 474 Q283 199 447 264 Q288 217 95 474", fill: "#58aa4f" },
  { d: "M95 474 Q295 258 456 322 Q299 272 95 474", fill: "#efc23f" },
  { d: "M95 474 Q307 317 460 398 Q326 320 95 474", fill: "#ce3b42" }
];
function jo(t) {
  const a = 12.657601977750309;
  return Fo(
    4096,
    512,
    (s) => {
      if (s.fillStyle = "#f2f5f7", s.fillRect(0, 0, 4096, 512), s.save(), s.translate(4096 / 2, 512), s.scale(a, -21.333333333333332), typeof Path2D < "u") {
        for (const p of U0)
          s.fillStyle = p.fill, s.fill(new Path2D(p.d));
        const y = new Path2D("M1 1 C4 2 2 3 .7 2.3");
        for (const [p, l] of V0) {
          s.save(), s.translate(p, l), s.strokeStyle = "#c43c43", s.lineWidth = 0.16, s.beginPath(), s.ellipse(0, 0, 1.4, 0.8, 0, 0, Math.PI * 2), s.stroke(), s.lineWidth = 0.18;
          for (const M of [0, 120, 240])
            s.save(), s.rotate(M * Math.PI / 180), s.stroke(y), s.restore();
          s.restore();
        }
      }
      const n = '"PingFang SC","STHeiti","Arial Unicode MS",sans-serif', f = (y, p, l, M) => {
        s.save(), s.translate(p, l), s.scale(t === "PORT" ? -1 : 1, -1), s.fillStyle = "#233f54", s.textAlign = "center", s.textBaseline = "alphabetic", s.font = `600 ${M}px ${n}`, s.fillText(y, 0, 0), s.restore();
      };
      f("爱达·魔都号", 124, 21, 1.6), f("ADORA MAGIC CITY", 124, 19.15, 0.78), f("ADORA MAGIC CITY", -123, 10, 0.9), s.restore();
    },
    { clamp: !0 }
  );
}
function H0() {
  return Fo(
    1024,
    1024,
    (t) => {
      if (t.fillStyle = "#f2f5f7", t.fillRect(0, 0, 1024, 1024), t.save(), t.scale(2, 2), typeof Path2D < "u")
        for (const r of $0)
          t.fillStyle = r.fill, t.fill(new Path2D(r.d));
      t.restore();
    },
    { clamp: !0 }
  );
}
function W0(t) {
  const r = jo("STARBOARD"), o = jo("PORT"), a = H0();
  r && t.extraTextures.push(r), o && t.extraTextures.push(o), a && t.extraTextures.push(a);
  const s = Tt({ name: "AMC_HULL_STARBOARD", linearRgb: [1, 1, 1], roughness: 0.38, metalness: 0, clearcoat: 0.2, backfaceCull: !1 });
  r && (s.map = r);
  const n = Tt({ name: "AMC_HULL_PORT", linearRgb: [1, 1, 1], roughness: 0.38, metalness: 0, clearcoat: 0.2, backfaceCull: !1 });
  o && (n.map = o);
  const f = Tt({ name: "MAT_HULL_RED_G02", linearRgb: [0.24, 0.025, 0.018], roughness: 0.62, metalness: 0, backfaceCull: !1 }), y = Tt({ name: "AMC_NONSLIP_DECK", linearRgb: [0.26, 0.34, 0.35], roughness: 0.45, metalness: 0, backfaceCull: !1 }), p = Tt({ name: "AMC_FUNNEL_LOGO", linearRgb: [1, 1, 1], roughness: 0.38, metalness: 0, clearcoat: 0.2, backfaceCull: !1 });
  return a && (p.map = a), t.mats.AMC_HULL_STARBOARD = s, t.mats.AMC_HULL_PORT = n, t.mats.MAT_HULL_RED_G02 = f, t.mats.AMC_NONSLIP_DECK = y, t.mats.AMC_FUNNEL_LOGO = p, { starMat: s, portMat: n, redMat: f, deckMat: y, funnelLogoMat: p };
}
class K0 {
  p = x0.photoHull;
  root = this.p.stem_root_x;
  nose = this.p.bulb_tip_x;
  cap = this.p.bulb_cap_start_x;
  wl = Zt(this.p.waterline_half_width);
  dk = Zt(this.p.deck_height);
  st = Zt(this.p.stem_profile);
  eq = Zt(this.p.equator);
  cr = Zt(this.p.crown);
  kl = Zt(this.p.keel);
  bw = Zt(this.p.belly_half_width);
  fw = Zt(this.p.floor_half_width);
  breadth(r) {
    return r < -157.8 ? 14.6 + 4 * Math.sqrt(Math.max(0, 1 - ((r + 157.8) / 4) ** 2)) : this.wl(r);
  }
  deck(r) {
    return this.dk(r);
  }
  stemZ(r) {
    return this.st(r);
  }
  aftPosition(r, o) {
    const a = 2 * Gt(2, 13.5, o) + 0.3 * (1 - Gt(-0.8, 2, o));
    return r + a * (1 - Gt(-161.8, -150, r));
  }
  upper(r, o) {
    const a = r > this.root ? this.st(r) : 0, s = this.deck(r), n = a + (s - a) * o;
    let f;
    if (r <= 75)
      f = this.breadth(r);
    else {
      let y = this.root, p = this.p.stem_profile[this.p.stem_profile.length - 1][0];
      for (let I = 0; I < 32; I++) {
        const C = (y + p) * 0.5;
        this.st(C) < n ? y = C : p = C;
      }
      const l = (y + p) * 0.5, M = Math.max(0, Math.min(1, (l - r) / Math.max(1e-6, l - 75))), m = this.root - (this.root - 75) * M, w = Math.max(0, this.breadth(m) / 18.6), E = 1 - 0.45 * Gt(0, 18, n);
      f = 18.6 * w ** E;
    }
    return [this.aftPosition(r, n), f, n];
  }
  section(r) {
    let o = this.eq(r), a, s, n, f;
    if (r >= this.cap) {
      const p = (r - this.cap) / (this.nose - this.cap), l = Math.sqrt(Math.max(0, 1 - p * p)), M = this.eq(this.cap);
      o = M + (this.p.bulb_tip_z - M) * p, a = o + (this.cr(this.cap) - M) * l, s = o + (this.kl(this.cap) - M) * l, n = this.bw(this.cap) * l, f = 0;
    } else
      a = this.cr(r), s = this.kl(r), n = r < -157.8 ? this.breadth(r) : this.bw(r), f = Math.min(n, this.fw(r));
    const y = r <= this.root ? this.breadth(r) : 0;
    return [a, o, s, y, n, f];
  }
  lower(r, o) {
    const [a, s, n, f, y, p] = this.section(r);
    let l, M;
    if (o <= 1) {
      const m = o * (Math.PI / 2), w = Gt(125, this.root, r), E = f + (y - f) * Gt(0, 1, o), I = a + (s - a) * o, C = f + (y - f) * Math.sin(m), z = a + (s - a) * (1 - Math.cos(m));
      l = E * (1 - w) + C * w, M = I * (1 - w) + z * w;
    } else if (o <= 2) {
      const m = (o - 1) * (Math.PI / 2);
      l = p + (y - p) * Math.cos(m), M = s + (n - s) * Math.sin(m);
    } else
      l = p * (3 - o), M = n;
    return [this.aftPosition(r, M), l, M];
  }
}
const mt = new K0(), It = Lo.slope;
function q0(t) {
  return Gt(It.x_start, It.x_full_start, t) * (1 - Gt(It.x_full_end, It.x_end, t));
}
function s0(t, r) {
  return It.top_inset * q0(t) * Math.max(0, Math.min(1, (r - It.bottom_z) / (It.top_z - It.bottom_z)));
}
function ho(t, r) {
  const o = Math.max(1e-4, mt.deck(t));
  return mt.upper(t, Math.min(1, r / o))[1] - s0(t, r);
}
function so(t) {
  return kt.aft_plane.x_at_dwl + kt.aft_plane.dx_dz * t;
}
function j0(t, r) {
  if (r <= 0) return t;
  const o = mt.aftPosition(-161.8, r), a = kt.aft_plane;
  return t + (so(r) - o) * (1 - Gt(a.full_until_x, a.fade_end_x, t));
}
function n0(t, r) {
  const o = kt.fore_hull, a = o.full_width_until_x;
  if (t <= 60 || r <= 0) return 0;
  const s = t > mt.root ? mt.stemZ(t) : 0, n = mt.deck(t) - s, f = n > 1e-7 ? mt.upper(t, (r - s) / n)[1] : 0;
  let y;
  if (t <= a)
    y = 18.6;
  else {
    let p = mt.root, l = mt.p.stem_profile[mt.p.stem_profile.length - 1][0];
    for (let E = 0; E < 25; E++) {
      const I = (p + l) * 0.5;
      mt.stemZ(I) < r ? p = I : l = I;
    }
    const M = (p + l) * 0.5, m = Math.max(0, Math.min(1, (M - t) / (M - a))), w = mt.root - (mt.root - 60) * m;
    y = 18.6 * Math.max(0, mt.breadth(w) / 18.6) ** (1 - 0.45 * Gt(0, 18, r));
  }
  return (y - f) * Gt(o.vertical_blend[0], o.vertical_blend[1], r);
}
function Xo(t, r, o) {
  const a = j0(t, o);
  let s = r;
  return Math.abs(s) > 0.01 && (s += Math.sign(s) * n0(a, o)), [a, s, o];
}
function _t(t, r = 0) {
  const o = t.aft + r, a = t.front - r, s = t.half_width - r, n = Math.max(0.8, t.corner - r), f = Math.max(2, t.front_depth - r), y = [];
  for (let p = 0; p < 9; p++) {
    const l = Math.PI + p * Math.PI / 16;
    y.push([o + n + n * Math.cos(l), -s + n + n * Math.sin(l)]);
  }
  for (let p = 1; p <= 40; p++) y.push([o + n + (a - f - o - n) * p / 40, -s]);
  for (let p = 1; p <= 40; p++) {
    const l = -Math.PI / 2 + Math.PI * p / 40;
    y.push([a - f + f * Math.cos(l), s * Math.sin(l)]);
  }
  for (let p = 1; p <= 40; p++) y.push([a - f + (o + n - a + f) * p / 40, s]);
  for (let p = 1; p < 9; p++) {
    const l = Math.PI / 2 + p * Math.PI / 16;
    y.push([o + n + n * Math.cos(l), s - n + n * Math.sin(l)]);
  }
  if (t.id === "L6") {
    const [p, l] = Bt.special.L6_outstand_range, M = Bt.special.L6_outstand;
    return y.map(([m, w]) => [m, w + Math.sign(w) * M * Gt(0, 1, (m - p) / 6) * Gt(0, 1, (l - m) / 6)]);
  }
  return y;
}
function Eo(t, r, o) {
  const a = [];
  for (let s = 0; s < t.length; s++) {
    const n = t[s], f = t[(s + 1) % t.length], y = f[0] - n[0];
    let p = 0, l = 1;
    if (Math.abs(y) < 1e-8) {
      if (n[0] < r || n[0] > o) continue;
    } else {
      const M = (r - n[0]) / y, m = (o - n[0]) / y;
      p = Math.max(0, Math.min(M, m)), l = Math.min(1, Math.max(M, m));
    }
    l <= p || a.push([[n[0] + p * (f[0] - n[0]), n[1] + p * (f[1] - n[1])], [n[0] + l * (f[0] - n[0]), n[1] + l * (f[1] - n[1])]]);
  }
  return a;
}
function X0(t) {
  const { starMat: r, portMat: o, redMat: a, deckMat: s, funnelLogoMat: n } = W0(t), f = /* @__PURE__ */ new Map(), y = /* @__PURE__ */ new Set([-161.8, mt.root, mt.cap, mt.nose, 161.8]);
  for (let u = -161.8; u < 100; u += 2) y.add(Number(u.toFixed(6)));
  for (let u = 100; u <= 161.8; u += 0.45) y.add(Number(u.toFixed(6)));
  for (const u of Object.values(mt.p))
    if (Array.isArray(u) && u.length && Array.isArray(u[0]))
      for (const A of u) y.add(A[0]);
  const p = [...y].filter((u) => u >= -161.8 && u <= 161.8).sort((u, A) => u - A), l = p.filter((u) => u <= mt.nose), M = [.../* @__PURE__ */ new Set([...Array.from({ length: 25 }, (u, A) => A / 24), 2 / 13.5])].sort((u, A) => u - A), m = [
    ...Array.from({ length: 17 }, (u, A) => A / 16),
    ...Array.from({ length: 21 }, (u, A) => 1 + A / 20).slice(1),
    ...Array.from({ length: 9 }, (u, A) => 2 + A / 8).slice(1)
  ], w = [], E = [], I = [], C = /* @__PURE__ */ new Map(), z = (u) => {
    let [A, L, T] = u;
    if (T > It.bottom_z && A > It.x_start && A < It.x_end) {
      const X = mt.breadth(A);
      Math.abs(X) > 1e-6 && (L = L * (X - s0(A, T)) / X);
    }
    const [B, V, D] = Xo(A, L, T), F = `${Math.round(B * 1e6)},${Math.round(V * 1e6)},${Math.round(D * 1e6)}`;
    let U = C.get(F);
    return U === void 0 && (U = w.length, w.push([B, V, D]), C.set(F, U)), U;
  }, q = (u, A) => {
    const L = [];
    for (const T of u) L.includes(T) || L.push(T);
    L.length >= 3 && (E.push(L), I.push(A));
  }, H = (u, A, L, T, B, V = !1) => {
    const D = [];
    for (const F of u) {
      const U = [];
      for (const X of A) {
        const [K, Z, tt] = L(F, X);
        U.push(z([K, B * Z, tt]));
      }
      D.push(U);
    }
    for (let F = 0; F < D.length - 1; F++)
      for (let U = 0; U < A.length - 1; U++) {
        const X = [D[F][U], D[F + 1][U], D[F + 1][U + 1], D[F][U + 1]];
        q(V ? X.reverse() : X, T);
      }
    return D;
  }, P = {
    "-1": H(p, M, (u, A) => mt.upper(u, A), 0, -1, !1),
    1: H(p, M, (u, A) => mt.upper(u, A), 0, 1, !0)
  }, e = {
    "-1": H(l, m, (u, A) => mt.lower(u, A), 1, -1, !0),
    1: H(l, m, (u, A) => mt.lower(u, A), 1, 1, !1)
  };
  for (let u = 0; u < p.length - 1; u++)
    q([P[-1][u][M.length - 1], P[-1][u + 1][M.length - 1], P[1][u + 1][M.length - 1], P[1][u][M.length - 1]], 2), p[u] >= mt.root && q([P[-1][u][0], P[1][u][0], P[1][u + 1][0], P[-1][u + 1][0]], 0);
  for (let u = 0; u < l.length - 1; u++)
    l[u] >= mt.root && q([e[-1][u][0], e[-1][u + 1][0], e[1][u + 1][0], e[1][u][0]], 1);
  for (const [u, A] of [[P, 0], [e, 1]])
    for (let L = 0; L < u[-1][0].length - 1; L++) {
      const T = A === 0 ? [u[-1][0][L], u[-1][0][L + 1], u[1][0][L + 1], u[1][0][L]] : [u[-1][0][L], u[1][0][L], u[1][0][L + 1], u[-1][0][L + 1]];
      q(T, A);
    }
  const i = No(w, E), _ = [], g = [], R = [], c = [r, o, a, s];
  for (let u = 0; u < i.length; u++) {
    const A = i[u];
    let L = 0, T = 0;
    for (const pt of A)
      L += w[pt][2], T += w[pt][1];
    L /= A.length, T /= A.length;
    const B = w[A[0]], V = w[A[1]], D = w[A[2]], F = V[0] - B[0], U = V[1] - B[1], X = V[2] - B[2], K = D[0] - B[0], Z = D[1] - B[1], tt = D[2] - B[2], nt = U * tt - X * Z, ft = X * K - F * tt, at = F * Z - U * K, yt = Math.hypot(nt, ft, at) || 1, At = at / yt > 0.8 && L > 12;
    _.push(L < -1e-3 ? 2 : At ? 3 : T < 0 ? 0 : 1), g.push(!At && I[u] !== 2), R.push(A.map((pt) => [(w[pt][0] + 161.8) / 323.6, w[pt][2] / 24]));
  }
  const G = zo(w, i, {
    smooth: g,
    matIndices: _,
    uvs: R
  }), O = new W.Mesh(G, c);
  O.name = "AboveWaterHull", O.castShadow = !0, O.receiveShadow = !0, t.group("hull").add(O);
  const d = Bt.decks, b = Object.fromEntries(d.map((u) => [u.id, u])), h = Bt.slab_thickness, x = Bt.special, S = Bt.bridge, v = b.L5.z + (b.L6.z - b.L5.z) * S.roof_fraction, Y = kt.front_facade, j = (u, A, L, T) => {
    const B = b[A];
    if (!B || A === "BOAT" || A === "L1" || u[0] <= 75) return u;
    const V = B.front - L;
    let D = Y.x_at_z + Y.dx_dz * (u[2] - Y.z) - (T ? Y.wall_setback : L);
    return T && (D -= Y.dx_dz * 0.28), [u[0] + (D - V) * Gt(75, 105, u[0]), u[1], u[2]];
  }, $ = (u, A, L, T = 0, B = !1, V = !0, D = !1) => {
    D ? A.v = A.v.map((U) => Xo(U[0], U[1], U[2])) : V && (A.v = A.v.map((U) => j(U, L, T, B)));
    const F = t.emit(A, `AMC_G03_${u}`, t.g03Mats, "superstructure");
    return f.set(F.name, F), F;
  }, ot = (u, A, L, T, B, V, D, F = 0, U = !1, X = !0, K = !1) => {
    const Z = new N();
    return Z.prism(A, L, T, B), D !== void 0 && Z.mi.length > 1 && (Z.mi[Z.mi.length - 1] = D), $(u, Z, V, F, U, X, K);
  }, J = (u, A, L, T, B, V, D) => {
    for (const [F, U, X] of Bt.regions) {
      const K = zt(zt(A, U, !0), X, !1);
      if (K.length > 2) {
        const Z = new N();
        Z.prism(K, L, T, B);
        const tt = u.split("_")[0];
        if (u.includes("WINDOW") && !u.includes("DARK_WINDOW") && F === "FORE")
          for (let nt = 0; nt < Z.f.length; nt++) {
            const ft = Z.f[nt], at = ft.reduce((At, pt) => At + Z.v[pt][0], 0) / ft.length;
            j([at, 0, L], tt, V, D)[0] > 82 && nt % 3 !== 0 && (Z.mi[nt] = 0);
          }
        $(`${u}_${F}`, Z, tt, V, D, !0);
      }
    }
  }, et = (u, A, L, T, B = !1, V = 2.1) => {
    const D = u.split("_")[0];
    if (["L2", "L3", "L4", "L5", "L5_FORE", "L6_FORWARD", "L7_FORWARD"].includes(u)) {
      ot(`FORM_${u}_WHITE_CORE`, A, L, T, 0, D, void 0, V, !0, !0);
      const X = A.map((pt, rt) => Math.hypot(A[(rt + 1) % A.length][0] - pt[0], A[(rt + 1) % A.length][1] - pt[1])), K = [0];
      for (const pt of X) K.push(K[K.length - 1] + pt);
      const Z = K[K.length - 1], tt = (pt, rt) => {
        const ct = (pt % Z + Z) % Z;
        let Mt = K.findIndex((Wo, bo) => bo < A.length && K[bo + 1] > ct);
        Mt < 0 && (Mt = A.length - 1);
        const Rt = A[Mt], Dt = A[(Mt + 1) % A.length], Ht = X[Mt], Ao = (ct - K[Mt]) / Math.max(1e-6, Ht);
        return [Rt[0] + (Dt[0] - Rt[0]) * Ao + (Dt[1] - Rt[1]) / Ht * rt, Rt[1] + (Dt[1] - Rt[1]) * Ao - (Dt[0] - Rt[0]) / Ht * rt];
      }, nt = kt.cabins, ft = Math.max(1, Math.floor(Z / nt.pitch)), at = Z / ft, yt = b[D], At = yt.half_width - 2.1;
      for (const [pt, rt, ct, Mt, Rt] of [
        ["WINDOW", 0.32, nt.window_width, nt.window_height, nt.window_sill],
        ["DOOR", 1.75, nt.door_width, nt.door_height, nt.door_sill]
      ]) {
        const Dt = new N();
        let Ht = yt.aft + yt.corner + x.bare_end_length;
        (D === "L6" || D === "L7") && (Ht = Math.max(Ht, x.black_stop_x));
        const Ao = Math.min(...A.map((Nt) => Nt[0])), Wo = Math.max(...A.map((Nt) => Nt[0]));
        Ht = Math.max(Ht, Ao);
        const bo = Math.min(85, Wo);
        for (let Nt = Ht; Nt + 2.7 <= bo; Nt += 3.1) {
          const oo = Nt + (pt === "WINDOW" ? 0.28 : 1.72);
          for (const Wt of [-1, 1]) {
            const Ko = Math.min(Wt * (At + 0.045), Wt * (At + 0.095)), qo = Math.max(Wt * (At + 0.045), Wt * (At + 0.095));
            Dt.prism([[oo, Ko], [oo + ct, Ko], [oo + ct, qo], [oo, qo]], L + Rt, Math.min(L + Rt + Mt, T - 0.18), 1);
          }
        }
        for (let Nt = 0; Nt < ft; Nt++) {
          const oo = tt(Nt * at + 1.5, 0);
          if (oo[0] >= yt.aft + yt.corner && oo[0] <= 85) continue;
          const Wt = Nt * at + rt;
          Dt.prism([tt(Wt, 0.045), tt(Wt + ct, 0.045), tt(Wt + ct, 0.095), tt(Wt, 0.095)], L + Rt, Math.min(L + Rt + Mt, T - 0.18), 1);
        }
        $(`FORM_${u}_${pt}S`, Dt, D, V, !0, !0);
      }
      return;
    }
    const F = Math.min(0.6, (T - L) * 0.22), U = Math.min(0.4, (T - L) * 0.18);
    J(`${u}_SILL`, A, L, L + F, 0, V, !0), J(`${u}${B ? "_DARK_WINDOW" : "_WINDOW"}`, A, L + F, T - U, B ? 3 : 1, V, !0), J(`${u}_HEADER`, A, T - U, T, 0, V, !0);
  }, lt = (u, A, L, T, B, V = 0.08, D = -1e9, F = 1e9) => {
    const U = _t(A, V), X = _t(A, V + 0.11), K = U.length, Z = new N(), tt = U.map((rt, ct) => {
      const Mt = (rt[0] + U[(ct + 1) % K][0]) * 0.5;
      return Mt >= D && Mt <= F;
    }), nt = [];
    for (const rt of [L, T])
      for (const ct of [U, X]) for (const [Mt, Rt] of ct) nt.push([Mt, Rt, rt]);
    const ft = [], at = [];
    for (let rt = 0; rt < K; rt++) {
      if (!tt[rt]) continue;
      const ct = (rt + 1) % K, Mt = U[rt][0] > 95 && u.includes("BALUSTRADE") ? 0 : B, Rt = [
        [rt, ct, 2 * K + ct, 2 * K + rt],
        [K + ct, K + rt, 3 * K + rt, 3 * K + ct],
        [2 * K + rt, 2 * K + ct, 3 * K + ct, 3 * K + rt],
        [ct, rt, K + rt, K + ct]
      ];
      tt[(rt - 1 + K) % K] || Rt.push([rt, 2 * K + rt, 3 * K + rt, K + rt]), tt[ct] || Rt.push([ct, K + ct, 3 * K + ct, 2 * K + ct]);
      for (const Dt of Rt)
        ft.push(Dt), at.push(Mt);
    }
    const yt = /* @__PURE__ */ new Map(), At = [], pt = ft.map(
      (rt) => rt.map((ct) => {
        let Mt = yt.get(ct);
        return Mt === void 0 && (Mt = At.length, At.push(nt[ct]), yt.set(ct, Mt)), Mt;
      })
    );
    Z.v = At, Z.f = pt, Z.mi = at, Z.smooth = pt.map(() => !1), $(u, Z, A.id, V, !1, !0);
  }, st = (u, A, L, T, B = 0) => {
    const V = new W.Vector3(...A), D = new W.Vector3(...L), F = D.clone().sub(V);
    if (F.lengthSq() < 1e-12) return;
    F.normalize();
    const U = new W.Vector3().crossVectors(F, Math.abs(F.z) < 0.9 ? new W.Vector3(0, 0, 1) : new W.Vector3(1, 0, 0)).normalize().multiplyScalar(T), X = new W.Vector3().crossVectors(F, U).normalize().multiplyScalar(T), K = u.v.length;
    for (const Z of [V, D])
      for (const tt of [Z.clone().add(U).add(X), Z.clone().sub(U).add(X), Z.clone().sub(U).sub(X), Z.clone().add(U).sub(X)])
        u.v.push([tt.x, tt.y, tt.z]);
    for (const Z of [[3, 2, 1, 0], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]])
      u.f.push(Z.map((tt) => K + tt)), u.mi.push(B), u.smooth.push(!1);
  }, xt = (u, A, L, T = -1e9, B = 1e9, V) => {
    const D = new N(), F = x.railing_height;
    for (const [U, X] of Eo(_t(A, 0.15), T, B)) {
      let K = [[U, X]];
      if (V && U[1] < -13.8 && X[1] < -13.8) {
        const [Z, tt] = V, nt = Math.min(U[0], X[0]), ft = Math.max(U[0], X[0]);
        if (nt < tt && ft > Z) {
          K = [];
          const at = X[0] - U[0] || 1;
          nt < Z && K.push([U, [Z, U[1] + (Z - U[0]) / at * (X[1] - U[1])]]), ft > tt && K.push([[tt, U[1] + (tt - U[0]) / at * (X[1] - U[1])], X]);
        }
      }
      for (const [Z, tt] of K) {
        for (const ft of [0.38, 0.73, F]) st(D, [Z[0], Z[1], L + ft], [tt[0], tt[1], L + ft], 0.035);
        const nt = Math.max(1, Math.ceil(Math.hypot(tt[0] - Z[0], tt[1] - Z[1]) / x.railing_post_spacing));
        for (let ft = 0; ft < nt; ft++) {
          const at = Z[0] + ft / nt * (tt[0] - Z[0]), yt = Z[1] + ft / nt * (tt[1] - Z[1]);
          st(D, [at, yt, L], [at, yt, L + F], 0.045);
        }
      }
    }
    D.v.length && $(u, D, A.id, 0.15, !1, !0);
  }, ut = (u, A, L, T) => {
    const B = new N();
    for (const [V, D] of Eo(_t(A, 0.2), -1e9, 1e9)) {
      const F = Math.max(1, Math.ceil(Math.hypot(D[0] - V[0], D[1] - V[1]) / 1.7));
      for (let U = 0; U < F; U++)
        st(B, [V[0] + U / F * (D[0] - V[0]), V[1] + U / F * (D[1] - V[1]), L], [V[0] + U / F * (D[0] - V[0]), V[1] + U / F * (D[1] - V[1]), T], 0.045);
    }
    $(`${u}_PROMENADE_MULLIONS`, B, u, 0.2, !1, !1);
  }, gt = (u, A, L, T, B = -1e9) => {
    const V = new N(), D = A.half_width, F = Bt.balcony_depth;
    let U = Math.max(A.aft + A.corner + x.bare_end_length, B);
    const X = Math.min(85, A.front - A.front_depth - x.bare_end_length);
    for (; U < X; ) {
      for (const K of [-1, 1]) {
        const Z = Math.min(K * (D - F), K * (D - 0.22)), tt = Math.max(K * (D - F), K * (D - 0.22));
        V.prism([[U, Z], [U + 0.1, Z], [U + 0.1, tt], [U, tt]], L, T, 0);
      }
      U += 3.1;
    }
    V.v.length && $(`${u}_BALCONY_DIVIDERS`, V, u, 2.1, !1, !0);
  }, Ct = [];
  for (const [u, A, L] of [["AFT", -130, -92], ["MID", -92, 75], ["FORE", 75, 81]]) {
    const T = Array.from({ length: 65 }, (D, F) => A + (L - A) * F / 64), B = new N();
    for (const D of T)
      for (const [F, U] of [[13.5, -1], [13.5, 1], [20.4, 1], [20.4, -1]])
        B.v.push([D, U * ho(D, F), F]);
    for (let D = 0; D < T.length - 1; D++)
      for (let F = 0; F < 4; F++)
        B.f.push([D * 4 + F, D * 4 + (F + 1) % 4, (D + 1) * 4 + (F + 1) % 4, (D + 1) * 4 + F]), B.mi.push(0), B.smooth.push(!1);
    B.f.push([3, 2, 1, 0], Array.from({ length: 4 }, (D, F) => (T.length - 1) * 4 + F)), B.mi.push(0, 0), B.smooth.push(!1, !1);
    const V = $(`BOAT_${u}`, B, "BOAT", 0, !1, !1, !0);
    Ct.push({ name: V.name, mesh: V, minX: A, maxX: L });
  }
  {
    const u = P[-1].filter((T, B) => p[B] <= -130).map((T, B) => mt.upper(p[B], 1)).map(([T, B, V]) => [T, B]), A = new N();
    for (const [T, B] of u) A.v.push([T, -B, 13.5], [T, B, 13.5], [T, B, 20.4], [T, -B, 20.4]);
    for (let T = 0; T < u.length - 1; T++)
      for (let B = 0; B < 4; B++)
        A.f.push([T * 4 + B, T * 4 + (B + 1) % 4, (T + 1) * 4 + (B + 1) % 4, (T + 1) * 4 + B]), A.mi.push(0), A.smooth.push(!1);
    u.length > 0 && (A.f.push([3, 2, 1, 0], [0, 1, 2, 3].map((T) => (u.length - 1) * 4 + T)), A.mi.push(0, 0), A.smooth.push(!1, !1));
    const L = $("BOAT_AFT_ROOMS", A, "BOAT", 0, !1, !1, !0);
    Ct.push({ name: L.name, mesh: L, minX: -162, maxX: -129.5 });
  }
  {
    const u = F0.decks.find((L) => L.id === "BOAT"), A = new N();
    A.prism(_t(u), 13.5, 13.78, 0), A.mi.length > 1 && (A.mi[A.mi.length - 1] = 2), A.v = A.v.map(([L, T, B]) => [L, L > It.x_start && L < It.x_end ? T * (ho(L, B) - 0.12) / 18.3 : T, B]), $("BOAT_DECK", A, "BOAT", 0, !1, !1, !0);
  }
  const bt = kt.L6_closed, Q = { ...b.L6, aft: bt.bottom_aft, corner: bt.corner }, dt = { ...b.L7, aft: bt.top_aft, corner: bt.corner };
  for (let u = 0; u < d.length; u++) {
    const A = d[u], L = A.z, T = A.id, B = u + 1 < d.length ? d[u + 1].z : L;
    if (T !== "BOAT") {
      if (T === "L6")
        ot("L6_DECK", _t(Q), L, L + h, 0, "L6", 2, 0, !1, !0);
      else if (T === "L7")
        ot("L7_DECK", _t(dt), L, L + h, 0, "L7", 2, 0, !1, !0);
      else {
        let V = _t(A);
        T === "L5" && (V = zt(V, S.aft, !1)), ot(`${T}_DECK`, V, L, L + h, 0, T, 2, 0, !1, !0);
      }
      if (T === "L1")
        lt(`${T}_SILL`, A, L + h, L + 0.7, 0, 0.25), lt(`${T}_ENCLOSED_GLAZING`, A, L + 0.7, B - 0.55, 1, 0.25), lt(`${T}_HEADER`, A, B - 0.55, B - h, 0, 0.25), ot(`${T}_OVERHANG_ROOF`, _t(A), B - h, B, 0, T, void 0, 0, !1, !1), ut(T, A, L + 0.7, B - 0.55);
      else if (T === "ROOF")
        xt(`${T}_WHITE_RAIL`, A, L + h);
      else if (T === "L2" || T === "L3" || T === "L4" || T === "L5")
        T === "L2" && ot("L2_FORECASTLE_CONNECTOR", zt(_t(A), 90, !0), 23.6, L, 0, T, void 0, 0, !1, !1), T === "L4" || T === "L5" ? (et(T, zt(_t(A, 2.1), S.aft, !1), L + h, B, !1, 2.1), lt(`${T}_BALUSTRADE`, A, L + h, L + h + 1.12, 1, 0.08, -1e9, S.aft), T === "L5" && (et(`${T}_FORE`, zt(_t(A, 2.1), S.aft, !0), v, B, !1, 2.1), lt(`${T}_FORE_BALUSTRADE`, A, v, v + 1.12, 0, 0.08, S.aft, 1e9))) : (et(T, _t(A, 2.1), L + h, B, !1, 2.1), lt(`${T}_BALUSTRADE`, A, L + h, L + h + 1.12, 1, 0.08)), gt(T, A, L + h, B - 0.1);
      else if (T === "L6") {
        const V = x.black_stop_x;
        et("L6_FORWARD", zt(_t(A, 2.1), V, !0), L + h, B, !1, 2.1), lt(`${T}_FORWARD_BALUSTRADE`, A, L + h, L + h + 1.12, 1, 0.08, V), gt(T, A, L + h, B - 0.1, V);
      } else if (T === "L7") {
        const V = x.L7_black_start_x, D = x.black_stop_x;
        et("L7_CLOSED", zt(zt(_t(A, 0.5), V, !0), D, !1), L + h, B, !0, 0.5), et("L7_FORWARD", zt(_t(A, 2.1), D, !0), L + h, B, !1, 2.1), lt(`${T}_FORWARD_BALUSTRADE`, A, L + h, L + h + 1.12, 1, 0.08, D), gt(T, A, L + h, B - 0.1, D);
      } else T === "L8" ? et(T, _t(A, 0.65), L + h, B, !0, 0.65) : T === "L9" && (et(T, _t(A, 1.5), L + h, B, !1, 1.5), xt(`${T}_WHITE_RAIL`, A, L + h));
    }
  }
  {
    const [u, A] = x.fore_join_x, L = b.L2.z - 0.05, T = b.L2.half_width, B = Array.from({ length: 49 }, (D, F) => u + (A - u) * F / 48), V = new N();
    for (const D of B) {
      const [, F, U] = mt.upper(D, 1), X = U < 24.79 ? n0(D, U) : 0;
      V.v.push([D, -(F + X), U], [D, F + X, U], [D, T, L], [D, -T, L]);
    }
    for (let D = 0; D < B.length - 1; D++)
      for (let F = 0; F < 4; F++)
        V.f.push([4 * D + F, 4 * D + (F + 1) % 4, 4 * (D + 1) + (F + 1) % 4, 4 * (D + 1) + F]), V.mi.push(0), V.smooth.push(!1);
    V.f.push([3, 2, 1, 0], [0, 1, 2, 3].map((D) => 4 * (B.length - 1) + D)), V.mi.push(0, 0), V.smooth.push(!1, !1), $("L1_FORE_JOIN", V, "L1", 0, !1, !1);
  }
  {
    const u = zt(_t(Q), bt.front, !1), A = zt(_t(dt), bt.front, !1), L = (F, U = 160) => {
      const X = F.map((tt, nt) => Math.hypot(F[(nt + 1) % F.length][0] - tt[0], F[(nt + 1) % F.length][1] - tt[1])), K = [0];
      for (const tt of X) K.push(K[K.length - 1] + tt);
      const Z = K[K.length - 1];
      return Array.from({ length: U }, (tt, nt) => {
        const ft = Z * nt / U;
        let at = K.findIndex((rt, ct) => ct < F.length && K[ct + 1] > ft);
        at < 0 && (at = F.length - 1);
        const yt = (ft - K[at]) / Math.max(1e-6, X[at]), At = F[at], pt = F[(at + 1) % F.length];
        return [At[0] + yt * (pt[0] - At[0]), At[1] + yt * (pt[1] - At[1])];
      });
    }, T = L(u), B = L(A), V = (F) => {
      const U = Math.max(0, (F - 39.88) / (bt.top_z - 39.88));
      return T.map((X, K) => [X[0] + (B[K][0] - X[0]) * U, X[1] + (B[K][1] - X[1]) * U]);
    };
    for (const [F, U, X, K] of [["FORM_L6_GLASS", 39.88, 42.98, 3], ["FORM_L6_HEADER", 42.98, 43.2, 0]]) {
      const Z = new N();
      Z.loft([V(U).map(([tt, nt]) => [tt, nt, U]), V(X).map(([tt, nt]) => [tt, nt, X])], K, !0, !1), $(F, Z, "L6", 0, !1, !1);
    }
    const D = new N();
    for (const [F, U] of Eo(_t(dt), -1e9, 4.3)) {
      for (const K of [0.38, 0.73, 1.1]) st(D, [F[0], F[1], 43.48 + K], [U[0], U[1], 43.48 + K], 0.035);
      const X = Math.max(1, Math.ceil(Math.hypot(U[0] - F[0], U[1] - F[1]) / 2));
      for (let K = 0; K < X; K++) {
        const Z = F[0] + K / X * (U[0] - F[0]), tt = F[1] + K / X * (U[1] - F[1]);
        st(D, [Z, tt, 43.48], [Z, tt, 43.48 + 1.1], 0.045);
      }
    }
    $("FORM_L7_EDGE_RAIL", D, "L7", 0, !1, !1);
  }
  for (const [u, A, L] of [["N1", 14.7, 18.5], ["N2", 10.5, 12.7]]) {
    const T = new N();
    for (const V of [-0.035, 0.035])
      for (const [D, F] of [[A, -13], [A, 13], [L, 13], [L, -13]]) T.v.push([so(D) + V, F, D]);
    T.f.push([3, 2, 1, 0], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]), T.mi.push(3, 3, 3, 3, 3, 3), T.smooth.push(!1, !1, !1, !1, !1, !1), $(`FORM_${u}_STERN_GLAZING`, T, u, 0, !1, !1);
    const B = new N();
    for (let V = 0; V < 11; V++) {
      const D = -13 + V * 2.6;
      st(B, [so(A) - 0.07, D, A], [so(L) - 0.07, D, L], 0.04);
    }
    for (const V of [A, L]) st(B, [so(V) - 0.07, -13, V], [so(V) - 0.07, 13, V], 0.05);
    $(`FORM_${u}_STERN_FRAMES`, B, u, 0, !1, !1);
  }
  const wt = { id: "L7", z: b.L7.z, aft: x.aft_house_start, front: x.aft_house_front, half_width: 14.4, front_depth: 5, corner: 5 }, Lt = b.L7.z, Ot = b.L8.z, vt = b.L9.z;
  et("AFT_HOUSE_L7", _t(wt), Lt + h, Ot - h, !1, 0);
  const Ut = { ...wt, aft: wt.aft - 6, half_width: 15.8, front: wt.front + 2 };
  ot("AFT_HOUSE_L7_EAVE", _t(Ut), Ot - h, Ot, 0, "L7", void 0, 0, !1, !1);
  {
    const u = new N();
    for (const A of [wt.aft - 4, wt.aft + 9])
      for (const L of [-12.8, 12.8]) st(u, [A, L, Lt + h], [A, L, Ot - h], 0.16);
    $("AFT_CANOPY_COLUMNS", u, "L7", 0, !1, !1);
  }
  const Vt = { ...wt, aft: wt.aft + 5, front: wt.front - 5, half_width: 13.6 };
  et("AFT_HOUSE_L8", _t(Vt), Ot, vt - h, !1, 0), ot("AFT_HOUSE_L8_ROOF", _t({ ...Vt, half_width: 14.4 }), vt - h, vt, 0, "L8", void 0, 0, !1, !1), xt("AFT_L8_WHITE_RAIL", Ut, Ot), xt("AFT_L9_WHITE_RAIL", { ...Vt, half_width: 14.4 }, vt, -1e9, 1e9, [-44, -42]);
  const jt = x.funnel_platform, $t = { id: "LOCAL_L9", z: vt, aft: jt.aft, front: jt.front, half_width: jt.half_width, front_depth: jt.front_depth, corner: jt.corner }, Et = Bt.funnel;
  et("FUNNEL_PLATFORM_HOUSE", _t($t), vt, Et.base - h, !1, 0);
  const ao = { ...$t, half_width: $t.half_width + 0.8, aft: $t.aft - 0.8, front: $t.front + 0.8 };
  ot("FUNNEL_PLATFORM_ROOF", _t(ao), Et.base - h, Et.base, 0, "LOCAL_L9", void 0, 0, !1, !1), xt("FUNNEL_PLATFORM_WHITE_RAIL", ao, Et.base);
  const Xt = b[S.floor].z, mo = { id: "BRIDGE", z: Xt, aft: S.aft, front: S.front, half_width: S.half_width, front_depth: S.front_depth, corner: S.corner };
  ot("BRIDGE_WING_FLOOR", _t(mo), Xt, Xt + 0.36, 0, "L4", void 0, 0, !1, !1);
  {
    const u = _t(mo, 0.65), A = _t(mo), L = u.length, T = new N();
    T.loft([u.map(([V, D]) => [V, D, Xt + 0.36]), A.map(([V, D]) => [V, D, v - 0.45])], 1, !0, !1), $("BRIDGE_GLAZING", T, "L4", 0, !1, !1), ot("BRIDGE_EAVE", _t({ ...mo, front: S.front + 0.55, half_width: S.half_width + 0.45 }), v - 0.45, v, 0, "L4", void 0, 0, !1, !1);
    const B = new N();
    for (let V = 0; V < L; V++) {
      const D = (V + 1) % L, F = Math.hypot(u[D][0] - u[V][0], u[D][1] - u[V][1]);
      if (F < 0.2) continue;
      const U = Math.min(0.12 / F, 0.4), X = u[V], K = [X[0] + U * (u[D][0] - X[0]), X[1] + U * (u[D][1] - X[1])], Z = A[V], tt = [Z[0] + U * (A[D][0] - Z[0]), Z[1] + U * (A[D][1] - Z[1])], nt = B.v.length;
      for (const [ft, at] of [[Xt + 0.36, [X, K]], [v - 0.45, [Z, tt]]]) {
        const yt = at[1][0] - at[0][0], At = at[1][1] - at[0][1], pt = Math.hypot(yt, At) || 1;
        for (const rt of [0.025, 0.14])
          for (const [ct, Mt] of at) B.v.push([ct + At / pt * rt, Mt - yt / pt * rt, ft]);
      }
      for (const ft of [[0, 1, 5, 4], [2, 6, 7, 3], [0, 4, 6, 2], [1, 3, 7, 5], [0, 2, 3, 1], [4, 5, 7, 6]])
        B.f.push(ft.map((at) => nt + at)), B.mi.push(0), B.smooth.push(!1);
    }
    $("BRIDGE_MULLIONS", B, "L4", 0, !1, !1);
  }
  {
    const u = Array.from({ length: 64 }, (X, K) => [
      Et.x + Et.half_length * Math.cos(K * it / 64),
      Et.half_width * Math.sin(K * it / 64)
    ]), A = u.map(([X, K]) => [Et.x + (X - Et.x) * 0.9, K * 0.87]), L = new N();
    L.loft([u.map(([X, K]) => [X, K, Et.base]), A.map(([X, K]) => [X, K, Et.shoulder])], 0, !0, !0);
    const T = No(L.v, L.f), B = [], V = [], D = [];
    for (const X of T) {
      let K = 0;
      for (const Rt of X) K += L.v[Rt][1];
      K /= X.length;
      const Z = L.v[X[0]], tt = L.v[X[1]], nt = L.v[X[2]], ft = [tt[0] - Z[0], tt[1] - Z[1], tt[2] - Z[2]], at = [nt[0] - Z[0], nt[1] - Z[1], nt[2] - Z[2]], yt = ft[1] * at[2] - ft[2] * at[1], At = ft[2] * at[0] - ft[0] * at[2], pt = ft[0] * at[1] - ft[1] * at[0], rt = Math.hypot(yt, At, pt) || 1, ct = Math.abs(At / rt), Mt = Math.abs(pt / rt);
      B.push(ct > 0.4 ? 1 : 0), D.push(Mt < 0.2), V.push(
        X.map((Rt) => {
          const Dt = (L.v[Rt][0] + 67) / 12;
          return [K > 0 ? 1 - Dt : Dt, (L.v[Rt][2] - 55.3) / 12.3];
        })
      );
    }
    const F = zo(L.v, T, { smooth: D, matIndices: B, uvs: V }), U = new W.Mesh(F, [t.mats.G03_WHITE, n]);
    U.name = "AMC_G03_FUNNEL_CASING", U.castShadow = !0, U.receiveShadow = !0, t.group("superstructure").add(U);
  }
  const Mo = Fo(1024, 384, (u, A, L) => {
    u.clearRect(0, 0, A, L), u.fillStyle = "#182026", u.textAlign = "center", u.textBaseline = "middle", u.font = '700 84px "PingFang SC","STHeiti","Arial Unicode MS",sans-serif', u.fillText("爱达·魔都号", A / 2, 76), u.font = '600 52px "Arial","Helvetica Neue",sans-serif', u.fillText("ADORA MAGIC CITY", A / 2, 195), u.font = '600 40px "Arial","Helvetica Neue",sans-serif', u.fillText("SHANGHAI", A / 2, 300);
  });
  Mo && t.extraTextures.push(Mo);
  const c0 = new W.MeshStandardMaterial({
    name: "AMC_STERN_LABEL.mat",
    color: 16777215,
    transparent: !0,
    alphaTest: 0.2,
    roughness: 0.5,
    polygonOffset: !0,
    polygonOffsetFactor: -2,
    side: W.DoubleSide,
    ...Mo ? { map: Mo } : { opacity: 0 }
  }), go = new W.Mesh(new W.PlaneGeometry(11.5, 4.4), c0);
  go.name = "AMC_LABEL_STERN_GROUP";
  const Vo = 9.55, f0 = so(Vo) - 0.06;
  go.position.set(f0, 0, Vo);
  const $o = new W.Vector3(-1, 0, kt.aft_plane.dx_dz).normalize(), Ho = new W.Vector3(0, -1, 0), l0 = new W.Vector3().crossVectors($o, Ho).normalize();
  return go.quaternion.setFromRotationMatrix(new W.Matrix4().makeBasis(Ho, l0, $o)), t.group("hull").add(go), { hullMesh: O, boatWalls: Ct, surfaceMeshes: f };
}
const Z0 = { length: 13.35, beam: 6.4, height: 7.2, keel_z: 11.7, stations: [[-6.675, 0.58, 0.55, 1.65, 3.32], [-6.1, 0.82, 0.22, 1.68, 3.88], [-4.9, 0.97, 0.06, 1.7, 4.02], [-3, 1, 0, 1.7, 4.05], [0, 1, 0, 1.7, 4.05], [2.6, 0.97, 0.08, 1.72, 4.02], [4.4, 0.82, 0.3, 1.82, 3.78], [5.7, 0.49, 0.65, 1.97, 3.13], [6.5, 0.16, 1.17, 2.12, 2.42], [6.675, 0.025, 1.83, 2.17, 2.21]], door_centers_x: [-3, 1.2], door_width: 1.65, lifting_x: [-4.5, 4.3], station_reference_height: 4.05, minimum_side_clearance: 0.25, support_inboard_fraction: 0.42 }, Y0 = { root_y: 17.7, cable_radius: 0.027 }, J0 = [{ id: "B01", x: 65, variant: "FORE", heading: "+X", host: "AMC-G03-BOAT_DECK", roof: "AMC-G03-L1_DECK" }, { id: "B02", x: 49, variant: "STANDARD", heading: "+X", host: "AMC-G03-BOAT_DECK", roof: "AMC-G03-L1_DECK" }, { id: "B03", x: 33, variant: "STANDARD", heading: "+X", host: "AMC-G03-BOAT_DECK", roof: "AMC-G03-L1_DECK" }, { id: "B04", x: 3, variant: "STANDARD", heading: "+X", host: "AMC-G03-BOAT_DECK", roof: "AMC-G03-L1_DECK" }, { id: "B05", x: -13, variant: "STANDARD", heading: "+X", host: "AMC-G03-BOAT_DECK", roof: "AMC-G03-L1_DECK" }, { id: "B06", x: -29, variant: "STANDARD", heading: "+X", host: "AMC-G03-BOAT_DECK", roof: "AMC-G03-L1_DECK" }, { id: "B07", x: -45, variant: "STANDARD", heading: "+X", host: "AMC-G03-BOAT_DECK", roof: "AMC-G03-L1_DECK" }, { id: "B08", x: -61, variant: "STANDARD", heading: "+X", host: "AMC-G03-BOAT_DECK", roof: "AMC-G03-L1_DECK" }, { id: "B09", x: -77, variant: "STANDARD", heading: "+X", host: "AMC-G03-BOAT_DECK", roof: "AMC-G03-L1_DECK" }, { id: "B10", x: -93, variant: "AFT", heading: "+X", host: "AMC-G03-BOAT_DECK", roof: "AMC-G03-L1_DECK" }], Q0 = { x: 17, length: 6.2, beam: 2.4, keel_z: 15.3 }, lo = {
  boat: Z0,
  davit: Y0,
  slots: J0,
  rescue: Q0
};
function xo(t, r, o, a, s) {
  const n = [], f = Lo.geometry.corner_segments;
  for (const [y, p, l] of [
    [t + o / 2 - s, r + a / 2 - s, 0],
    [t - o / 2 + s, r + a / 2 - s, 90],
    [t - o / 2 + s, r - a / 2 + s, 180],
    [t + o / 2 - s, r - a / 2 + s, 270]
  ])
    for (let M = 0; M <= f; M++) {
      const m = W.MathUtils.degToRad(l + M * 90 / f);
      n.push([y + s * Math.cos(m), p + s * Math.sin(m)]);
    }
  return n;
}
function wo(t, r, o, a) {
  const s = o.length, n = t.length;
  t.push(...o, ...a), r.push(Array.from({ length: s }, (f, y) => n + s - 1 - y)), r.push(Array.from({ length: s }, (f, y) => n + s + y));
  for (let f = 0; f < s; f++) r.push([n + f, n + (f + 1) % s, n + s + (f + 1) % s, n + s + f]);
}
function k0(t, r) {
  const o = [r.hullMesh, ...r.boatWalls.map((C) => C.mesh)], a = new Map(o.map((C) => [C.name, Uo(C)])), s = /* @__PURE__ */ new Map();
  for (const C of o) {
    C.geometry.computeBoundingBox();
    const z = C.geometry.boundingBox;
    s.set(C.name, [z.min.x, z.max.x]);
  }
  const n = [];
  for (const C of Lo.window_rows) {
    const z = [];
    if ("centers" in C && C.centers) z.push(...C.centers);
    else if ("range" in C && C.range && C.pitch)
      for (let q = C.range[0]; q <= C.range[1] + 1e-6; q += C.pitch) z.push(q);
    for (const q of z) n.push([C.id, q, C.z, C.width, C.height, C.radius, !1]);
  }
  const f = [
    ...lo.slots.flatMap((C) => lo.boat.lifting_x.map((z) => C.x + z)),
    lo.rescue.x - 2,
    lo.rescue.x + 2
  ], y = Lo.vents;
  for (let C = y.range[0]; C <= y.range[1] + 1e-6; C += y.pitch)
    for (const z of y.z_levels)
      z < 13.5 && f.some((q) => Math.abs(C - q) < y.width / 2 + 0.35) || n.push(["GRILLE", C, z, y.width, y.height, 0.13, !0]);
  const p = /* @__PURE__ */ new Map(), l = /* @__PURE__ */ new Map(), M = /* @__PURE__ */ new Map([
    [-1, new N()],
    [1, new N()]
  ]), m = (C, z) => {
    let q = C.get(z);
    return q || (q = new N(), C.set(z, q)), q;
  };
  for (const C of [-1, 1]) {
    const z = new W.Vector3(0, -C, 0);
    for (const [q, H, P, e, i, _, g] of n) {
      let R;
      if (P + i / 2 < 13.5 || H > 81 ? R = r.hullMesh : R = r.boatWalls.find((et) => {
        const [lt, st] = s.get(et.name);
        return H >= lt && H <= st;
      })?.mesh, !R) continue;
      const c = a.get(R.name), G = (J, et) => c.raycast(new W.Vector3(J, C * 40, et), z, 40);
      if (!G(H, P)) continue;
      const O = xo(H, P, e, i, _), d = xo(H, P, e + 0.14, i + 0.14, _ + 0.07), b = O.map(([J, et]) => G(J, et)), h = d.map(([J, et]) => G(J, et));
      if (b.some((J) => !J) || h.some((J) => !J)) continue;
      const x = b, S = h, v = (J, et) => [J.x, J.y + C * et, J.z], Y = m(p, `${q}_${C}`);
      for (wo(Y.v, Y.f, x.map((J) => v(J, 0.012)), x.map((J) => v(J, -0.02))); Y.mi.length < Y.f.length; )
        Y.mi.push(0), Y.smooth.push(!1);
      const j = m(l, `${q}_${C}`), $ = O.length, ot = j.v.length;
      for (const [J, et] of [[S, 0.045], [x, 0.045], [S, -0.02], [x, -0.02]])
        for (const lt of J) j.v.push(v(lt, et));
      for (let J = 0; J < $; J++) {
        const et = (J + 1) % $;
        for (const lt of [[J, et, $ + et, $ + J], [2 * $ + J, 3 * $ + J, 3 * $ + et, 2 * $ + et], [J, 2 * $ + J, 2 * $ + et, et], [$ + J, $ + et, 3 * $ + et, 3 * $ + J]])
          j.f.push(lt.map((st) => ot + st)), j.mi.push(0), j.smooth.push(!1);
      }
      if (g) {
        const J = M.get(C);
        for (let et = H - e / 2 + 0.16; et < H + e / 2 - 0.1; et += y.bar_pitch) {
          const lt = [G(et - 0.035, P - i / 2 + 0.12), G(et + 0.035, P - i / 2 + 0.12), G(et + 0.035, P + i / 2 - 0.12), G(et - 0.035, P + i / 2 - 0.12)];
          if (lt.every(Boolean)) {
            const st = lt;
            for (wo(J.v, J.f, st.map((xt) => v(xt, 0.035)), st.map((xt) => v(xt, -0.01))); J.mi.length < J.f.length; )
              J.mi.push(0), J.smooth.push(!1);
          }
        }
      }
      if (q.includes("GALLERY")) {
        const J = M.get(C), et = P - i / 2, lt = [];
        for (const st of [0.4, 0.78, 1.1]) lt.push([H - e / 2 + 0.08, et + st, e - 0.16, 0.055]);
        for (let st = 0; st < 8; st++) lt.push([H - e / 2 + 0.12 + st * (e - 0.24) / 7, et + 0.12, 0.055, 1.02]);
        for (const [st, xt, ut, gt] of lt) {
          const Ct = [G(st, xt), G(st + ut, xt), G(st + ut, xt + gt), G(st, xt + gt)];
          if (Ct.every(Boolean)) {
            const bt = Ct;
            for (wo(J.v, J.f, bt.map((Q) => v(Q, 0.03)), bt.map((Q) => v(Q, -0.01))); J.mi.length < J.f.length; )
              J.mi.push(0), J.smooth.push(!1);
          }
        }
      }
    }
  }
  const w = a.get(r.hullMesh.name), E = m(p, "TRANSOM_0"), I = m(l, "TRANSOM_0");
  for (const C of [5, 9])
    for (const z of [-11, -7, -3, 3, 7, 11]) {
      const q = (O, d) => w.raycast(new W.Vector3(-180, O, d), new W.Vector3(1, 0, 0), 40), H = xo(z, C, 2, 1.1, 0.22), P = xo(z, C, 2.14, 1.24, 0.29), e = H.map(([O, d]) => q(O, d)), i = P.map(([O, d]) => q(O, d));
      if (e.some((O) => !O) || i.some((O) => !O)) continue;
      const _ = e, g = i, R = (O, d) => [O.x - d, O.y, O.z];
      for (wo(E.v, E.f, _.map((O) => R(O, 0.012)), _.map((O) => R(O, -0.02))); E.mi.length < E.f.length; )
        E.mi.push(0), E.smooth.push(!1);
      const c = H.length, G = I.v.length;
      for (const [O, d] of [[g, 0.04], [_, 0.04], [g, -0.02], [_, -0.02]])
        for (const b of O) I.v.push(R(b, d));
      for (let O = 0; O < c; O++) {
        const d = (O + 1) % c;
        for (const b of [[O, d, c + d, c + O], [2 * c + O, 3 * c + O, 3 * c + d, 2 * c + d], [O, 2 * c + O, 2 * c + d, d], [c + O, c + d, 3 * c + d, 3 * c + O]])
          I.f.push(b.map((h) => G + h)), I.mi.push(0), I.smooth.push(!1);
      }
    }
  for (const [C, z] of p.entries())
    z.v.length && t.emit(z, `AMC_G04_${C}_GLAZING`, [t.boatMats.GLASS], "hull");
  for (const [C, z] of l.entries())
    z.v.length && t.emit(z, `AMC_G04_${C}_FRAMES`, [t.mats.G03_WHITE], "hull");
  for (const [C, z] of M.entries())
    z.v.length && t.emit(z, `AMC_G04_VERTICAL_GRILLES_${C}`, [t.mats.G03_WHITE], "hull");
}
const to = lo, uo = to.boat.stations, To = uo.map((t) => t[0]), te = po(To, uo.map((t) => t[1])), oe = po(To, uo.map((t) => t[2])), ee = po(To, uo.map((t) => t[3])), se = po(To, uo.map((t) => t[4]));
function Jt(t) {
  return [te(t), oe(t), ee(t), se(t)];
}
function r0(t, r) {
  const [o, , a, s] = Jt(t), n = Math.max(1e-4, s - a);
  return to.boat.beam / 2 * o * 0.97 * Math.sqrt(Math.max(0, 1 - Math.abs((r - a) / n) ** 5));
}
function Zo(t, r) {
  const o = (P, e, i, _) => {
    const g = [];
    for (let R = 0; R < P.length; R++) {
      const c = P[R], G = P[(R + 1) % P.length], O = _ ? c[e] >= i : c[e] <= i, d = _ ? G[e] >= i : G[e] <= i;
      if (O && g.push(c), O !== d) {
        const b = (i - c[e]) / (G[e] - c[e]);
        g.push([c[0] + b * (G[0] - c[0]), c[1] + b * (G[1] - c[1])]);
      }
    }
    return g;
  }, a = [], s = [], n = /* @__PURE__ */ new Map(), f = /* @__PURE__ */ new Map(), y = (P) => {
    const e = `${Math.round(P[0] * 1e6)},${Math.round(P[1] * 1e6)}`;
    let i = n.get(e);
    return i === void 0 && (i = a.length, a.push(P), n.set(e, i)), i;
  }, p = Math.min(...t.map((P) => P[0])), l = Math.max(...t.map((P) => P[0])), M = Math.min(...t.map((P) => P[1])), m = Math.max(...t.map((P) => P[1])), w = Math.max(1, Math.ceil((l - p) / 0.18)), E = Math.max(1, Math.ceil((m - M) / 0.18));
  for (let P = 0; P < w; P++)
    for (let e = 0; e < E; e++) {
      let i = t.slice();
      for (const [R, c, G] of [
        [0, p + (l - p) * P / w, !0],
        [0, p + (l - p) * (P + 1) / w, !1],
        [1, M + (m - M) * e / E, !0],
        [1, M + (m - M) * (e + 1) / E, !1]
      ])
        i.length && (i = o(i, R, c, G));
      const _ = [];
      for (const R of i) {
        const c = y(R);
        (!_.length || c !== _[_.length - 1]) && _.push(c);
      }
      if (_.length > 1 && _[0] === _[_.length - 1] && _.pop(), _.length < 3) continue;
      let g = 0;
      for (let R = 0; R < _.length; R++) {
        const c = a[_[R]], G = a[_[(R + 1) % _.length]];
        g += c[0] * G[1] - G[0] * c[1];
      }
      if (!(Math.abs(g) < 1e-8)) {
        s.push(_);
        for (let R = 0; R < _.length; R++) {
          const c = _[R], G = _[(R + 1) % _.length], O = c < G ? `${c}|${G}` : `${G}|${c}`;
          f.set(O, (f.get(O) ?? 0) + 1);
        }
      }
    }
  const I = [...new Set(s.flat())].sort((P, e) => P - e), C = new Map(I.map((P, e) => [P, e])), z = I.length, q = to.boat.height / to.boat.station_reference_height, H = new N();
  for (const P of [0.035, 0.07])
    for (const e of I) {
      const [i, _] = a[e];
      H.v.push([i, r * (r0(i, _) + P), _ * q]);
    }
  for (const P of s)
    H.f.push(P.map((e) => C.get(e)).reverse()), H.f.push(P.map((e) => z + C.get(e))), H.mi.push(0, 0), H.smooth.push(!0, !0);
  for (const [P, e] of f.entries()) {
    if (e !== 1) continue;
    const [i, _] = P.split("|").map(Number);
    H.f.push([C.get(i), C.get(_), z + C.get(_), z + C.get(i)]), H.mi.push(0), H.smooth.push(!0);
  }
  return H.buildGeometry();
}
function ne(t) {
  const r = to.boat, o = 36, a = 16, s = r.length, n = r.beam / 2, f = r.height / r.station_reference_height, y = Array.from({ length: o }, (h, x) => -s / 2 + s * x / (o - 1)), p = new N(), l = new N(), M = [], m = [];
  for (const h of y) {
    const [x, S, v, Y] = Jt(h);
    M.push(Array.from({ length: a + 1 }, (j, $) => [h, n * x * Math.cos(Math.PI * $ / a), (v - (v - S) * Math.sin(Math.PI * $ / a) ** 0.7) * f])), m.push(Array.from({ length: a + 1 }, (j, $) => [h, n * x * 0.97 * Math.cos(Math.PI * $ / a), (v + (Y - v) * Math.sin(Math.PI * $ / a) ** 0.4) * f]));
  }
  p.loft(M, 0, !0, !0), l.loft(m, 0, !0, !0);
  const w = new N();
  for (const h of [-1, 1]) {
    const x = y.map((S) => {
      const [v, , Y] = Jt(S);
      return Array.from({ length: 6 }, (j, $) => [S, h * n * v + 0.065 * Math.cos($ * Math.PI / 3), (Y + 0.065 * Math.sin($ * Math.PI / 3)) * f]);
    });
    w.loft(x, 0, !0, !0);
  }
  const E = new N();
  E.box([(-s / 2 - 0.055 + -s / 2 - 0.012) / 2, 0, 0.94 * f], [0.043, 2.44, 0.2 * f], 0);
  const I = new N();
  for (const h of [-1, 1]) {
    for (const x of r.door_centers_x) {
      const S = h * (r0(x + 0.55, 2.7) + 0.1);
      I.rod([x + 0.55, S, 2.6 * f], [x + 0.55, S, 2.85 * f], 0.045, 0, void 0, 6);
    }
    for (let x = 0; x < 15; x++) {
      const S = -5.7 + x * 0.73, v = Array.from({ length: 7 }, (Y, j) => {
        const $ = S + j * 0.68 / 6, [ot, , J] = Jt($);
        return [$, h * (n * ot + 0.035), (J - 0.07 - 0.23 * Math.sin(Math.PI * j / 6)) * f];
      });
      for (let Y = 0; Y < v.length - 1; Y++) I.rod(v[Y], v[Y + 1], 0.022, 0, void 0, 5);
    }
  }
  for (const h of r.lifting_x) {
    const [, , , x] = Jt(h);
    I.box([h, 0, (x + 0.015) * f], [0.32, 0.36, 0.21 * f], 0);
  }
  const C = [
    { name: "HULL", geo: p.buildGeometry(), mat: t.boatMats.WHITE },
    { name: "CANOPY", geo: l.buildGeometry(), mat: t.boatMats.ORANGE },
    { name: "RUB_RAIL", geo: w.buildGeometry(), mat: t.boatMats.RUBBER },
    { name: "FWD_WIN", geo: E.buildGeometry(), mat: t.boatMats.GLASS },
    { name: "METAL", geo: I.buildGeometry(), mat: t.boatMats.METAL }
  ];
  for (const h of [-1, 1]) {
    const x = h > 0 ? "P" : "S", S = r.door_width / 2;
    for (let Y = 0; Y < r.door_centers_x.length; Y++) {
      const j = r.door_centers_x[Y], $ = [[j - S, 1.91], [j + S, 1.91], [j + S, 3.65], [j + S - 0.13, 3.79], [j - S + 0.13, 3.79], [j - S, 3.65]];
      C.push({ name: `${x}_DOOR_${Y}`, geo: Zo($, h), mat: t.boatMats.DOOR });
    }
    const v = [[3.35, 3.28], [3.45, 3.69], [3.8, 3.79], [4.28, 3.67], [4.78, 3.38], [5.22, 2.97], [5, 2.87], [4.32, 2.97], [3.65, 3.13]];
    C.push({ name: `${x}_WINDSCREEN`, geo: Zo(v, h), mat: t.boatMats.GLASS });
  }
  const z = p.v.filter((h) => h[1] <= 0), q = [], H = new N(), P = new N(), e = t.group("boats");
  for (const h of to.slots) {
    let x = 18.6;
    for (const [S, v, Y] of z) {
      const j = ho(h.x + S, r.keel_z + Y) - v;
      j > x && (x = j);
    }
    x += r.minimum_side_clearance;
    for (const S of [-1, 1]) {
      q.push(new W.Matrix4().makeTranslation(h.x, S * x, r.keel_z));
      const v = to.davit, Y = v.root_y, j = x - Y;
      for (const $ of r.lifting_x) {
        const ot = h.x + $;
        H.box([ot, S * (j / 2 - 0.74), 20.1], [0.6, Math.abs(j + 1.92), 0.6], 0), H.rod([ot, S * (Y - 1.5), 19.6], [ot, S * (Y + j), 19.4], 0.2, 0, void 0, 4), H.box([ot, S * (Y + j + 0.03), 19.55], [0.44, 0.37, 0.5], 0);
        const [, , , J] = Jt($), et = r.keel_z + (J + 0.12) * f;
        for (const Q of [-0.075, 0.075]) P.rod([ot + Q, S * (Y + j), 19.5], [ot + Q, S * (Y + j), et], v.cable_radius, 0, void 0, 6);
        const [, lt, st] = Jt($), xt = -3.2 * r.support_inboard_fraction, ut = x + xt, [gt] = Jt($), Ct = st - (st - lt) * Math.max(0, 1 - (xt / (n * gt)) ** 2) ** 0.35, bt = r.keel_z + Ct * f - 0.07;
        for (const Q of [10.2, 12.55]) {
          const dt = ho(ot, Q);
          H.rod([ot, S * (dt - 0.06), Q], [ot, S * ut, bt], Q === 10.2 ? 0.2 : 0.13, 0, void 0, 4);
        }
        H.box([ot, S * ut, bt + 0.065], [0.68, 0.6, 0.13], 0);
      }
    }
  }
  for (const h of C) {
    const x = Oo(`AMC_G04_BOATS_${h.name}`, h.geo, h.mat, q);
    e.add(x);
  }
  t.emit(H, "AMC_G04_DAVITS_AND_SUPPORTS", [t.boatMats.WHITE], "boats"), t.emit(P, "AMC_G04_DAVIT_CABLES", [t.boatMats.METAL], "boats");
  const i = to.rescue, _ = i.length / 2, g = i.beam / 2, R = 48, c = Array.from({ length: R }, (h, x) => [_ * Math.cos(x * it / R), g * Math.sin(x * it / R)]), G = new N();
  G.loft(
    [
      [0.76, 0],
      [1, 0.8],
      [0.84, 0.8],
      [0.65, 0.28]
    ].map(([h, x]) => c.map(([S, v]) => [S * h, v * h, x])),
    0,
    !0,
    !0
  );
  const O = new N();
  for (const h of [-1.4, 0, 1.4]) O.box([h, 0, 0.62], [0.5, 1.66, 0.18], 0);
  O.box([0, -0.1, 1.03], [0.7, 0.8, 0.64], 0);
  for (const h of [-0.6, 0.6]) O.rod([-1, h, 0.65], [-1, h, 2.35], 0.06);
  O.rod([-1, -0.6, 2.35], [-1, 0.6, 2.35], 0.06), O.mi = O.mi.map(() => 0);
  const d = [
    new W.Matrix4().makeTranslation(i.x, 21, i.keel_z),
    new W.Matrix4().makeTranslation(i.x, -21, i.keel_z)
  ];
  e.add(Oo("AMC_G04_RESCUE_HULL", G.buildGeometry(), t.boatMats.ORANGE, d)), e.add(Oo("AMC_G04_RESCUE_SEATS", O.buildGeometry(), t.boatMats.WHITE, d));
  const b = new N();
  for (const h of [-1, 1]) {
    const x = h * 21, S = i.keel_z;
    for (const v of [-2, 2]) {
      const Y = Math.min(h * -5, h * 0.22), j = Math.max(h * -5, h * 0.22);
      b.box([i.x + v, x + (Y + j) / 2, S + 4.9], [0.44, j - Y, 0.4], 0), b.rod([i.x + v, x, S + 4.7], [i.x + v, x, S + 1.25], 0.025, 0, void 0, 6);
      for (const $ of [-0.9, 0.9]) b.rod([i.x + v, x, S + 1.25], [i.x + v, x + $, S + 0.8], 0.025, 0, void 0, 6);
      for (const $ of [10.2, 12.5]) {
        const ot = h * (ho(i.x + v, $) - 21 - 0.06);
        b.rod([i.x + v, x + ot, $], [i.x + v, x, S - 0.04], 0.14, 0, void 0, 4);
      }
    }
  }
  t.emit(b, "AMC_G04_RESCUE_DAVIT", [t.boatMats.WHITE], "boats");
}
const re = { center_x: -61, bottom: 67.5, top: 77, rx: 9.36, ry: 5.22, rings: 18, posts: 28, band_height: 0.16, band_depth: 0.16, post_radius: 0.07, pipes: [[-65, -2.15, 1.28, 76.5], [-60.8, -2, 1.45, 76.8], [-56.4, -1.5, 1.2, 76.25], [-64, 2.05, 1.1, 76.15], [-59.1, 2.1, 1.25, 76.6]] }, ae = { base: [77, 0, 54.88], lower_half_length: 3.2, lower_half_width: 2.5, rake: -0.21, frame_height: 18, whip_height: 29.3, platforms: [[7, 4.6, 3.2], [12, 4, 3], [18, 3, 5.2], [23.4, 1.7, 2.2]], radars: [[8, 5.5, 5.3], [14, 5.2, 7], [19, 2.2, 8.5]] }, ie = [{ id: "AFT_S", anchor: [-105, -11.2, 50.8], radius: 2.65, stem: 2.2, host: "AMC_G03_AFT_HOUSE_L8_ROOF", placement: "PHOTO_LED" }, { id: "AFT_P", anchor: [-91, 10.8, 50.8], radius: 2.65, stem: 2.2, host: "AMC_G03_AFT_HOUSE_L8_ROOF", placement: "BACKSIDE_APPROXIMATION" }, { id: "MID_S", anchor: [11, -14.5, 47], radius: 2.8, stem: 4.3, host: "AMC_G03_L7_CLOSED_HEADER_MID", placement: "PHOTO_LED" }, { id: "MID_P", anchor: [14, 14.5, 47], radius: 2.8, stem: 4.3, host: "AMC_G03_L7_CLOSED_HEADER_MID", placement: "BACKSIDE_APPROXIMATION" }, { id: "FORE_S", anchor: [51.5, -9.6, 54.88], radius: 3.2, stem: 1.8, host: "AMC_G03_ROOF_DECK", placement: "PHOTO_LED" }, { id: "FORE_P", anchor: [60, 9.6, 54.88], radius: 2.65, stem: 1.8, host: "AMC_G03_ROOF_DECK", placement: "PHOTO_LED" }], ce = [[95, -10, 54.88, 5.3], [95, 10, 54.88, 5.3], [59, 0, 54.88, 8.3]], fe = { center: [64, 0, 54.88], size: [12, 9, 2.2] }, le = {
  funnel: re,
  mast: ae,
  radomes: ie,
  auxiliary_masts: ce,
  equipment_house: fe
}, io = le;
function he(t, r, o, a, s, n) {
  const f = [[r - s, o - n], [r + s, o - n], [r + s, o + n], [r - s, o + n]];
  for (let y = 0; y < 4; y++) {
    const p = f[y], l = f[(y + 1) % 4];
    for (const m of [0.4, 0.78, 1.1]) t.rod([p[0], p[1], a + m], [l[0], l[1], a + m], 0.035, 0, void 0, 6);
    const M = Math.max(1, Math.ceil(Math.hypot(l[0] - p[0], l[1] - p[1]) / 1.5));
    for (let m = 0; m < M; m++) {
      const w = m / M, E = p[0] + w * (l[0] - p[0]), I = p[1] + w * (l[1] - p[1]);
      t.rod([E, I, a], [E, I, a + 1.1], 0.045, 0, void 0, 8);
    }
  }
}
function de(t) {
  const r = [], o = io.funnel, a = o.center_x, s = o.bottom, n = o.top, f = o.rx, y = o.ry, p = new N();
  for (let d = 0; d < o.rings; d++) {
    const b = s + (n - s - o.band_height) * d / (o.rings - 1);
    p.ring([a, 0], f, y, b, b + o.band_height, o.band_depth, 1, 64);
  }
  t.emit(p, "AMC_G04_TOP_FUNNEL_HORIZONTAL_GRILLE", t.topMats, "top_equipment");
  const l = new N();
  for (let d = 0; d < o.posts; d++) {
    const b = d * it / o.posts, h = a + (f - 0.12) * Math.cos(b), x = (y - 0.12) * Math.sin(b);
    l.rod([h, x, s], [h, x, n], o.post_radius, 1, void 0, 8);
  }
  for (const d of [s + 0.15, n - 0.25])
    for (const b of [a - 4, a, a + 4]) {
      const h = (y - 0.3) * Math.sqrt(Math.max(0, 1 - ((b - a) / f) ** 2));
      l.rod([b, -h, d], [b, h, d], 0.085, 1);
    }
  t.emit(l, "AMC_G04_TOP_FUNNEL_VERTICAL_FRAME", t.topMats, "top_equipment"), o.pipes.forEach(([d, b, h, x], S) => {
    const v = new N();
    v.ring([d, b], h, h, s - 0.15, x - 0.22, 0.14, 2, 40), v.ring([d, b], h + 0.07, h + 0.07, x - 0.22, x, 0.21, 2, 40), v.rod([d, b, x - 1.1], [d, b, x - 1.06], h - 0.15, 1, void 0, 40), t.emit(v, `AMC_G04_TOP_EXHAUST_${String(S + 1).padStart(2, "0")}`, t.topMats, "top_equipment");
  });
  const M = new N();
  M.ring([a, 0], f + 0.015, y + 0.015, s - 0.18, s, 0.14, 0, 64), t.emit(M, "AMC_G04_TOP_FUNNEL_SHOULDER_COLLAR", t.topMats, "top_equipment");
  for (const d of io.radomes) {
    const [b, h, x] = d.anchor, S = d.radius, v = d.stem, Y = t.empty(`AMC_G04_TOP_RADOME_${d.id}`, [b, h, x], "top_equipment"), j = new N();
    j.rod([0, 0, 0], [0, 0, 0.18], 0.85, 0, void 0, 24), j.rod([0, 0, 0.18], [0, 0, v - 0.45], 0.34, 0, 0.26, 20), j.ring([0, 0], S * 0.6, S * 0.6, v - 0.4, v - 0.27, 0.13, 0, 40), j.ring([0, 0], S * 0.6, S * 0.6, v, v + 0.12, 0.13, 0, 40);
    for (let ut = 0; ut < 6; ut++) {
      const gt = ut * Math.PI / 3, Ct = S * 0.55 * Math.cos(gt), bt = S * 0.55 * Math.sin(gt);
      j.rod([0, 0, Math.max(0.18, v - 1.2)], [Ct, bt, v - 0.3], 0.075, 0), j.rod([Ct, bt, v - 0.3], [Ct, bt, v + 0.12], 0.055, 0);
    }
    t.emit(j, `AMC_G04_TOP_RADOME_${d.id}_SUPPORT`, t.topMats, "top_equipment", [0, 0, 0], 0, Y);
    const $ = new N(), ot = 48, J = v + S * 0.76, et = [[v, S * 0.57], [v + 0.14, S * 0.61]];
    for (let ut = 0; ut < 25; ut++) {
      const gt = Math.acos(-0.68) * (1 - ut / 25);
      et.push([J + S * Math.cos(gt), S * Math.sin(gt)]);
    }
    $.loft(
      et.map(([ut, gt]) => Array.from({ length: ot }, (Ct, bt) => [gt * Math.cos(bt * it / ot), gt * Math.sin(bt * it / ot), ut])),
      0,
      !1,
      !0
    ), $.f.push(Array.from({ length: ot }, (ut, gt) => ot - 1 - gt)), $.mi.push(0), $.smooth.push(!1);
    const lt = $.v.length;
    $.v.push([0, 0, J + S]);
    const st = (et.length - 1) * ot;
    for (let ut = 0; ut < ot; ut++)
      $.f.push([st + ut, st + (ut + 1) % ot, lt]), $.mi.push(0), $.smooth.push(!0);
    t.emit($, `AMC_G04_TOP_RADOME_${d.id}_SHELL`, t.topMats, "top_equipment", [0, 0, 0], 0, Y);
    const xt = new N();
    xt.ring([0, 0], S + 0.012, S + 0.012, J - 0.012, J + 0.012, 0.023, 3, 64), t.emit(xt, `AMC_G04_TOP_RADOME_${d.id}_EQUATOR`, t.topMats, "top_equipment", [0, 0, 0], 0, Y);
  }
  const m = io.mast, w = t.empty("AMC_G04_TOP_MAST", m.base, "top_equipment"), E = (d, b, h) => {
    const x = Math.min(d / m.frame_height, 1);
    return [m.rake * d + b * (m.lower_half_length * (1 - x) + 0.75 * x), h * (m.lower_half_width * (1 - x) + 0.6 * x), d];
  }, I = new N();
  for (const d of [-1, 1])
    for (const b of [-1, 1]) {
      const h = E(0, d, b);
      I.box([h[0], h[1], 0.1], [1, 1, 0.2], 0), I.rod(h, E(18, d, b), 0.24, 0, 0.14);
    }
  for (const [d, b] of [[0, 3.5], [3.5, 7], [7, 10.5], [10.5, 14], [14, 18]]) {
    for (const h of [-1, 1])
      I.rod(E(d, -1, h), E(b, 1, h), 0.105, 0), I.rod(E(b, -1, h), E(b, 1, h), 0.1, 0);
    for (const h of [-1, 1]) I.rod(E(d, h, -1), E(b, h, 1), 0.1, 0);
  }
  I.rod([m.rake * 18, 0, 18], [m.rake * 23.4, 0, 23.4], 0.22, 0, 0.12), t.emit(I, "AMC_G04_TOP_MAST_FRAME", t.topMats, "top_equipment", [0, 0, 0], 0, w);
  const C = new N(), z = new N();
  for (const [d, b, h] of m.platforms) {
    const x = m.rake * d;
    if (C.box([x, 0, d], [b * 2, h * 2, 0.16], 0), he(z, x, 0, d + 0.08, b, h), d < 20)
      for (const S of [-1, 1]) C.rod([x, S * 0.5, d - 1.6], [x, S * h, d - 0.08], 0.085, 0);
  }
  t.emit(C, "AMC_G04_TOP_MAST_PLATFORMS", t.topMats, "top_equipment", [0, 0, 0], 0, w), t.emit(z, "AMC_G04_TOP_MAST_RAILS", t.topMats, "top_equipment", [0, 0, 0], 0, w);
  const q = new N();
  for (const d of [-0.36, 0.36]) q.rod([3.5, d, 0.4], [m.rake * 23.4 + 0.9, d, 23.4], 0.045, 0, void 0, 8);
  for (let d = 1; d < 76; d++) {
    const b = d * 0.3, h = 3.5 + (m.rake * 23.4 + 0.9 - 3.5) * (b - 0.4) / 23;
    q.rod([h, -0.36, b], [h, 0.36, b], 0.032, 0, void 0, 8);
  }
  t.emit(q, "AMC_G04_TOP_MAST_LADDER", t.topMats, "top_equipment", [0, 0, 0], 0, w), m.radars.forEach(([d, b, h], x) => {
    const S = m.rake * d + b, v = new N();
    v.box([(m.rake * d + S) / 2, 0, d], [b + 0.6, 0.5, 0.35], 0), v.rod([m.rake * d, 0, d - 1.5], [S, 0, d - 0.18], 0.1, 0), v.rod([S, 0, d], [S, 0, d + 0.58], 0.22, 0, void 0, 20), t.emit(v, `AMC_G04_TOP_RADAR_${x}_BASE`, t.topMats, "top_equipment", [0, 0, 0], 0, w);
    const Y = Co(`AMC_G04_TOP_RADAR_${x}_PIVOT`, w, [S, 0, d + 0.58]), j = new N();
    j.box([0, 0, 0.17], [0.32, h, 0.34], 0), j.box([0, 0, 0.08], [0.65, 0.85, 0.18], 0), t.emit(j, `AMC_G04_TOP_RADAR_${x}_SCANNER`, t.topMats, "top_equipment", [0, 0, 0], 0, Y.content), r.push(Y.joint);
  });
  const H = new N(), P = m.rake * 23.4;
  for (const [d, b] of [[-1.6, m.whip_height], [1.6, 27.2], [0, 25.4]])
    H.rod([P, d, 23.48], [P, d, b], 0.055, 0, 0.026, 8), d !== 0 && (H.rod([P - 1, d, 23.48], [P, d, 25], 0.035, 0, void 0, 6), H.rod([P + 1, d, 23.48], [P, d, 25], 0.035, 0, void 0, 6));
  t.emit(H, "AMC_G04_TOP_MAST_ANTENNAS", t.topMats, "top_equipment", [0, 0, 0], 0, w);
  const e = io.equipment_house, [i, _, g] = e.center, [R, c, G] = e.size, O = new N();
  O.box([i, _, g + G / 2], [R, c, G], 0), O.box([i, _, g + G + 0.1], [R + 0.5, c + 0.5, 0.2], 0);
  for (const d of [-1, 1])
    for (const b of [i - 4, i, i + 4]) {
      O.box([b, d * (c / 2 + 0.018), g + 1.2], [1.7, 0.08, 1.15], 1);
      for (let h = 0; h < 8; h++) O.box([b, d * (c / 2 + 0.07), g + 0.7 + h * 0.14], [1.65, 0.1, 0.035], 0);
    }
  return t.emit(O, "AMC_G04_TOP_ROOF_EQUIPMENT_HOUSE", t.topMats, "top_equipment"), io.auxiliary_masts.forEach(([d, b, h, x], S) => {
    const v = new N();
    v.rod([d, b, h], [d, b, h + x], 0.11, 0, 0.035), v.box([d, b, h + 0.1], [0.75, 0.75, 0.2], 0);
    for (const Y of [-0.9, 0.9]) v.rod([d, b + Y, h], [d, b, h + x * 0.62], 0.05, 0, void 0, 8);
    v.rod([d, b - 0.75, h + x - 0.7], [d, b + 0.75, h + x - 0.7], 0.045, 0, void 0, 8), t.emit(v, `AMC_G04_TOP_AUX_MAST_${String(S).padStart(2, "0")}`, t.topMats, "top_equipment");
  }), r;
}
const _e = [{ id: "AFT", center: [-132, 0, 43.48], size: [12, 7], host: "AMC_G03_L7_DECK" }, { id: "LIDO", center: [-9, 0, 43.48], size: [15, 7.5], host: "AMC_G03_L7_DECK" }], pe = [{ id: "AFT_RESORT", x: [-140, -123], y: [-16.8, 16.8], z: 43.48, host: "AMC_G03_L7_DECK" }, { id: "LIDO", x: [-21, 2], y: [-17, 17], z: 43.48, host: "AMC_G03_L7_DECK" }, { id: "SKY_SPORT", x: [6, 22], y: [-16, 16], z: 47, host: "AMC_G03_L7_CLOSED_HEADER_MID" }, { id: "AQUAPARK", x: [-109, -86], y: [-12.5, 12.5], z: 50.8, host: "AMC_G03_AFT_HOUSE_L8_ROOF" }, { id: "OBSERVATION", x: [83, 98], y: [-10, 10], z: 54.88, host: "AMC_G03_ROOF_DECK" }], Yo = {
  pools: _e,
  deck_zones: pe
}, ue = { AMC_G04_AM_SPORT_COURT: [-98, 0, 50.84] }, me = { x: [2.5, 40], y: [-11.5, 12], z: 51.35 }, Me = { center: [24, 5], profile: [[0.9, 55.8], [1.15, 56.05], [2.5, 57], [4, 57.8], [5.3, 58.5], [5.7, 59.6]], segments: 96 }, ge = { BLUE: { radius: 0.92, points: [[36, -5.5, 63.06], [33, -9, 62.5], [25, -9, 61.2], [18, -5, 58.4], [22, -2.8, 56.6], [30, -5, 55.6], [30, -9, 54.9], [23, -10, 54.2], [16, -6.2, 53.1], [10, -6, 52.65]], open_end: 8 }, BOWL_FEED: { radius: 0.85, points: [[36, 3.5, 63], [35, 7, 62.5], [30, 10, 61.6], [23, 10, 60.8], [18, 6, 60], [19, 1, 59.55], [24, -0.2, 59.2]], open_end: 0 }, BOWL_EXIT: { radius: 0.9, points: [[24, 5, 55.8], [24, 5, 54.8], [22, 5, 53.6], [18, 5, 52.65], [14, 5, 52.65], [10, 5, 52.65]], open_end: 8 } }, eo = {
  move: ue,
  deck: me,
  bowl: Me,
  routes: ge
}, k = 0, Qt = 1, Ft = 2, ht = 3, qt = 4, no = 5, So = 6, yo = 7, _o = 8, Jo = 9, a0 = 10, i0 = 11, Qo = 12, vo = 13, Po = 14, co = 15, ko = 16;
function Yt(t, r, o, a = 1.1, s = k) {
  for (let n = 0; n < r.length - 1; n++) {
    const f = r[n], y = r[n + 1];
    for (const l of [0.38, 0.74, a]) t.rod([f[0], f[1], o + l], [y[0], y[1], o + l], 0.035, s, void 0, 6);
    const p = Math.max(1, Math.ceil(Math.hypot(y[0] - f[0], y[1] - f[1]) / 1.5));
    for (let l = 0; l < p; l++) {
      const M = l / p, m = f[0] + M * (y[0] - f[0]), w = f[1] + M * (y[1] - f[1]);
      t.rod([m, w, o], [m, w, o + a], 0.045, s, void 0, 8);
    }
  }
}
function Ae(t) {
  const r = {};
  {
    const o = new N();
    for (const f of [-0.31, 0.31]) {
      o.rod([-0.84, f, 0.12], [0.82, f, 0.12], 0.035, ht, void 0, 8);
      for (const y of [-0.68, 0.62]) o.rod([y, f, 0], [y, f, 0.4], 0.035, ht, void 0, 8);
      o.rod([-0.86, f, 0.38], [0.34, f, 0.38], 0.035, ht, void 0, 8), o.rod([0.34, f, 0.38], [0.93, f, 0.91], 0.035, ht, void 0, 8);
    }
    for (let f = 0; f < 13; f++) o.box([-0.78 + f * 0.09, 0, 0.41], [0.055, 0.59, 0.025], Qt);
    o.roundedBox([-0.24, 0, 0.46], [1.2, 0.6, 0.095], 0.07, qt);
    const a = new N();
    a.roundedBox([0, 0, 0], [0.8, 0.6, 0.09], 0.06, qt);
    const s = new W.Matrix4().makeRotationY(-0.65), n = new W.Vector3();
    a.v = a.v.map((f) => (n.set(f[0], f[1], f[2]).applyMatrix4(s), [n.x + 0.65, n.y, n.z + 0.69])), o.add(a.v, a.f, qt), o.rod([-0.66, -0.24, 0.55], [-0.66, 0.24, 0.55], 0.085, k, void 0, 12), r.LOUNGER = o.buildGeometry();
  }
  {
    const o = new N();
    o.roundedBox([0, 0, 0.44], [0.58, 0.58, 0.13], 0.08, qt);
    for (const a of [-0.22, 0.22]) for (const s of [-0.22, 0.22]) o.rod([a, s, 0], [a, s, 0.43], 0.025, ht, void 0, 8);
    o.roundedBox([0.24, 0, 0.77], [0.1, 0.59, 0.52], 0.035, Ft);
    for (const a of [-0.29, 0.29])
      o.rod([-0.23, a, 0.7], [0.25, a, 0.7], 0.023, ht, void 0, 8), o.rod([-0.23, a, 0.43], [-0.23, a, 0.7], 0.023, ht, void 0, 8);
    r.CHAIR = o.buildGeometry();
  }
  {
    const o = new N();
    o.rod([0, 0, 0], [0, 0, 0.06], 0.28, ht, void 0, 20), o.rod([0, 0, 0.06], [0, 0, 0.73], 0.045, ht, void 0, 10), o.rod([0, 0, 0.73], [0, 0, 0.78], 0.54, k, void 0, 32), o.rod([0.14, 0.08, 0.78], [0.14, 0.08, 0.91], 0.037, _o, void 0, 8), o.rod([-0.17, -0.12, 0.78], [-0.17, -0.12, 0.89], 0.035, ht, void 0, 8), r.TABLE = o.buildGeometry();
  }
  {
    const o = new N();
    o.roundedBox([0, 0, 0.32], [2.4, 0.8, 0.3], 0.1, Qt), o.roundedBox([0, 0, 0.53], [2.24, 0.73, 0.17], 0.1, qt);
    for (const a of [-0.95, 0.95]) for (const s of [-0.27, 0.27]) o.rod([a, s, 0], [a, s, 0.2], 0.035, ht, void 0, 8);
    o.roundedBox([0, 0.32, 0.84], [2.4, 0.14, 0.54], 0.04, Ft);
    for (const a of [-1.12, 1.12]) o.roundedBox([a, 0, 0.7], [0.16, 0.81, 0.34], 0.05, Ft);
    for (const a of [-0.78, 0, 0.78]) o.roundedBox([a, 0.12, 0.75], [0.48, 0.28, 0.34], 0.08, k);
    r.SOFA = o.buildGeometry();
  }
  {
    const o = new N();
    o.rod([0, 0, 0], [0, 0, 0.07], 0.44, ht, void 0, 20), o.rod([0, 0, 0.07], [0, 0, 2.6], 0.045, ht, void 0, 10);
    for (let a = 0; a < 8; a++) {
      const s = a * Math.PI / 4, n = (a + 1) * Math.PI / 4, f = [[0, 0, 2.78], [1.55 * Math.cos(s), 1.55 * Math.sin(s), 2.35], [1.55 * Math.cos(n), 1.55 * Math.sin(n), 2.35]];
      o.add([...f, ...f.map(([y, p, l]) => [y, p, l - 0.025])], [[0, 1, 2], [5, 4, 3], [0, 3, 4, 1], [1, 4, 5, 2], [2, 5, 3, 0]], qt), o.rod([0, 0, 2.72], f[1], 0.018, ht, void 0, 6);
    }
    r.PARASOL = o.buildGeometry();
  }
  {
    const o = new N();
    o.roundedBox([0, 0, 0.35], [1.3, 0.65, 0.7], 0.09, k), o.roundedBox([0, 0, 0.7], [1.16, 0.52, 0.06], 0.05, no);
    for (let a = 0; a < 9; a++) {
      const s = -0.5 + a % 3 * 0.5, n = -0.16 + Math.floor(a / 3) * 0.16, f = 0.9 + a % 4 * 0.15;
      o.rod([s, n, 0.7], [s, n, f], 0.014, _o, void 0, 5);
      for (let y = 0; y < 4; y++) {
        const p = y * Math.PI / 2 + a;
        o.rod([s, n, f - 0.08], [s + 0.22 * Math.cos(p), n + 0.22 * Math.sin(p), f + 0.12], 0.055, _o, 5e-3, 5);
      }
    }
    r.PLANTER = o.buildGeometry();
  }
  {
    const o = new N();
    o.rod([0, 0, 0], [0, 0, 0.08], 0.15, ht, void 0, 16), o.rod([0, 0, 0.08], [0, 0, 0.88], 0.055, ht, void 0, 10), o.rod([0, 0, 0.88], [0, 0, 1.09], 0.11, i0, void 0, 16), o.rod([0, 0, 1.09], [0, 0, 1.15], 0.16, ht, void 0, 16), r.LAMP = o.buildGeometry();
  }
  {
    const o = new N();
    o.rod([0, 0, 0], [0, 0, 0.68], 0.23, Qt, void 0, 16), o.ring([0, 0], 0.25, 0.25, 0.68, 0.75, 0.09, ht, 16), o.rod([0, 0, 0.54], [0, 0, 0.57], 0.15, no, void 0, 16), r.BIN = o.buildGeometry();
  }
  {
    const o = new N();
    o.rod([0, -0.6, 0.57], [0, 0.6, 0.57], 0.31, k, void 0, 20);
    for (const a of [-1, 1])
      o.rod([0, a * 0.6, 0.57], [0, a * 0.73, 0.57], 0.31, k, 0.22, 20), o.rod([0, a * 0.36, 0.57], [0, a * 0.43, 0.57], 0.325, Ft, void 0, 20), o.box([0, a * 0.38, 0.14], [0.78, 0.13, 0.28], k);
    o.box([0.315, 0, 0.59], [0.02, 0.32, 0.13], Ft), r.RAFT = o.buildGeometry();
  }
  {
    const o = new N();
    o.ring([0, 0], 0.38, 0.38, -0.06, 0.06, 0.105, a0, 32);
    const a = new W.Matrix4().makeRotationX(Math.PI / 2), s = new W.Vector3();
    o.v = o.v.map((n) => (s.set(n[0], n[1], n[2]).applyMatrix4(a), [s.x, s.y, s.z + 0.9]));
    for (const n of [-0.28, 0.28]) o.rod([n, 0.06, 0], [n, 0.06, 0.9], 0.028, k, void 0, 6);
    r.LIFERING = o.buildGeometry();
  }
  {
    const o = new N();
    o.box([0, 0, 0.45], [0.54, 0.54, 0.1], qt), o.box([0.24, 0, 0.73], [0.07, 0.54, 0.48], Ft);
    for (const a of [-0.21, 0.21]) for (const s of [-0.21, 0.21]) o.box([a, s, 0.21], [0.04, 0.04, 0.42], ht);
    for (const a of [-0.27, 0.27]) o.box([0, a, 0.67], [0.5, 0.035, 0.035], ht);
    r.BALCONY_CHAIR = o.buildGeometry();
  }
  {
    const o = new N();
    o.rod([0, 0, 0], [0, 0, 0.04], 0.18, ht, void 0, 10), o.rod([0, 0, 0.04], [0, 0, 0.58], 0.03, ht, void 0, 8), o.rod([0, 0, 0.58], [0, 0, 0.62], 0.3, k, void 0, 16), r.BALCONY_TABLE = o.buildGeometry();
  }
  return r;
}
function t0(t, r = 0.35) {
  const o = t.map((s) => new W.Vector3(s[0], s[1], s[2])), a = [];
  for (let s = 0; s < o.length - 1; s++) {
    const n = o[Math.max(s - 1, 0)], f = o[s], y = o[s + 1], p = o[Math.min(s + 2, o.length - 1)], l = Math.max(6, Math.ceil(y.distanceTo(f) / r));
    for (let M = 0; M < l; M++) {
      const m = M / l, w = new W.Vector3(
        0.5 * (2 * f.x + (-n.x + y.x) * m + (2 * n.x - 5 * f.x + 4 * y.x - p.x) * m * m + (-n.x + 3 * f.x - 3 * y.x + p.x) * m * m * m),
        0.5 * (2 * f.y + (-n.y + y.y) * m + (2 * n.y - 5 * f.y + 4 * y.y - p.y) * m * m + (-n.y + 3 * f.y - 3 * y.y + p.y) * m * m * m),
        f.z + (y.z - f.z) * (m * m * (3 - 2 * m))
      );
      a.push(w);
    }
  }
  return a.push(o[o.length - 1]), a;
}
function Bo(t) {
  let r = new W.Vector3(0, 1, 0);
  for (let a = 0; a < t.length - 1; a++) {
    const s = t[a + 1].clone().sub(t[a]);
    if (Math.abs(s.x) + Math.abs(s.y) > 1e-3) {
      r = new W.Vector3(0, 0, 1).cross(s).normalize();
      break;
    }
  }
  const o = [];
  for (let a = 0; a < t.length; a++) {
    const s = t[Math.min(a + 1, t.length - 1)].clone().sub(t[Math.max(0, a - 1)]).normalize();
    let n = new W.Vector3(0, 0, 1).cross(s);
    n.length() < 0.01 && (n = r.clone().addScaledVector(s, -r.dot(s))), n.normalize(), n.dot(r) < 0 && n.negate();
    const f = new W.Vector3().crossVectors(s, n).normalize();
    o.push([n, f, s]), r = n;
  }
  return o;
}
function o0(t, r, o, a = !0, s = 0.065, n = 32) {
  const f = new N(), y = Bo(t), p = [];
  if (t.forEach((w, E) => {
    const [I, C] = y[E];
    if (a)
      p.push(
        Array.from({ length: n }, (z, q) => {
          const H = q * it / n, P = w.clone().addScaledVector(I, Math.cos(H) * (r + s)).addScaledVector(C, Math.sin(H) * (r + s));
          return [P.x, P.y, P.z];
        })
      );
    else {
      const z = [];
      for (const [q, H] of [[r + s, !0], [r, !1]])
        for (let P = 0; P <= n; P++) {
          const i = (H ? P : n - P) * Math.PI / n, _ = w.clone().addScaledVector(I, q * Math.cos(i)).addScaledVector(C, -q * Math.sin(i));
          z.push([_.x, _.y, _.z]);
        }
      p.push(z);
    }
  }), !a)
    return f.loft(p, o), f;
  const l = t.map((w, E) => {
    const [I, C] = y[E];
    return Array.from({ length: n }, (z, q) => {
      const H = q * it / n, P = w.clone().addScaledVector(I, Math.cos(H) * r).addScaledVector(C, Math.sin(H) * r);
      return [P.x, P.y, P.z];
    });
  }), M = [...p, ...l.reverse()];
  f.loft(M, o, !1);
  const m = (M.length - 1) * n;
  for (let w = 0; w < n; w++)
    f.f.push([m + w, m + (w + 1) % n, (w + 1) % n, w]), f.mi.push(o), f.smooth.push(!1);
  return f;
}
function be(t, r) {
  const o = t.group("amenities"), a = Ae(), s = /* @__PURE__ */ new Map(), n = (e, i, _ = 0) => {
    let g = s.get(e);
    g || (g = [], s.set(e, g));
    const R = new W.Matrix4().makeRotationZ(_).setPosition(i[0], i[1], i[2]);
    g.push(R);
  };
  for (const e of Yo.deck_zones) {
    const [i, _] = e.x, [g, R] = e.y, c = e.z, G = new N();
    let O = 0;
    for (let d = g; d < R - 0.01; d += 0.24, O++) {
      let b = i, h = O % 3 * 1.2;
      for (; b < _ - 0.01; ) {
        const x = Math.min(_, b + (b === i ? 4 - h : 4));
        h = 0;
        const S = [Qt, Qo, vo][((O + Math.floor(b)) % 3 + 3) % 3];
        G.box([(b + x) / 2, d + 0.12, c + 0.025], [x - b - 0.012, Math.min(0.234, R - d), 0.035], S), b = x;
      }
    }
    t.emit(G, `AMC_G04_AM_DECK_${e.id}`, t.amMats, "amenities");
  }
  const f = 43.52;
  for (const e of Yo.pools) {
    const [i, _] = e.size, [g, R, c] = e.center, G = c + 0.04, O = new N(), d = Kt(i, _, 1), b = Kt(i - 0.6, _ - 0.6, 0.7);
    O.prism(d, 0, 0.12, yo), O.polyRing(d, b, 0.1, 0.95, yo), O.polyRing(Kt(i + 0.16, _ + 0.16, 1.08), b, 0.85, 0.98, k);
    const h = new N();
    h.prism(Kt(i - 0.64, _ - 0.64, 0.68), 0.7, 0.73, So), t.emit(h, `AMC_G04_AM_WATER_${e.id}`, t.amMats, "amenities", [g, R, G]);
    for (const x of [0.25, 0.45, 0.65]) O.polyRing(Kt(i - 0.57, _ - 0.57, 0.715), b, x, x + 0.018, Jo);
    for (const x of [-1, 1]) {
      for (let v = 0; v < 3; v++) O.box([x * (i / 2 + 0.23 + v * 0.3), 0, 0.15 * (3 - v)], [0.31, 2.8, 0.3 * (3 - v)], k);
      const S = x * (i / 2 - 0.4);
      for (const v of [-0.32, 0.32]) {
        const Y = [[S - x * 0.18, v, 0.27], [S - x * 0.18, v, 1.42], [S + x * 0.3, v, 1.42], [S + x * 0.3, v, 0.97]];
        for (let j = 0; j < Y.length - 1; j++) O.rod(Y[j], Y[j + 1], 0.035, ht, void 0, 10);
      }
      for (const v of [0.3, 0.53, 0.76]) O.rod([S - x * 0.18, -0.32, v], [S - x * 0.18, 0.32, v], 0.033, k, void 0, 8);
    }
    for (const x of [-1, 1]) {
      O.box([0, x * (_ / 2 + 0.32), 0.045], [i, 0.2, 0.055], no);
      for (let S = 0; S < Math.floor(i / 0.18); S++) O.box([-i / 2 + 0.1 + S * 0.18, x * (_ / 2 + 0.32), 0.079], [0.045, 0.2, 0.018], ht);
    }
    t.emit(O, `AMC_G04_AM_POOL_${e.id}`, t.amMats, "amenities", [g, R, G]);
  }
  for (const [e, i] of [["AFT", -132], ["LIDO", -18]])
    for (const _ of [-1, 1]) {
      const g = new N();
      g.rod([0, 0, 0], [0, 0, 0.12], 1.45, k, void 0, 40), g.ring([0, 0], 1.45, 1.45, 0.12, 0.8, 0.22, yo, 40), g.ring([0, 0], 1.53, 1.53, 0.78, 0.9, 0.3, k, 40), g.rod([0, 0, 0.65], [0, 0, 0.68], 1.2, So, void 0, 40);
      for (let R = 0; R < 8; R++) {
        const c = R * Math.PI / 4;
        g.rod([0.91 * Math.cos(c), 0.91 * Math.sin(c), 0.25], [0.91 * Math.cos(c), 0.91 * Math.sin(c), 0.38], 0.2, k, void 0, 10);
      }
      g.box([1.64, 0, 0.16], [0.45, 1.1, 0.32], k), t.emit(g, `AMC_G04_AM_SPA_${e}${_}`, t.amMats, "amenities", [i, _ * 7, f]);
    }
  const y = (e, i, _, g, R = 8, c = 3) => {
    const G = new N();
    for (const O of [-R / 2 + 0.12, R / 2 - 0.12])
      for (const d of [-c / 2 + 0.12, c / 2 - 0.12]) G.box([O, d, 1.35], [0.13, 0.13, 2.7], k);
    for (const O of [-c / 2, c / 2]) G.box([0, O, 2.7], [R + 0.15, 0.16, 0.22], k);
    for (let O = 0; O <= Math.floor(R / 0.3); O++) G.box([-R / 2 + O * 0.3, 0, 2.84], [0.09, c + 0.25, 0.12], Qt);
    for (const O of [-R / 2 + 0.15, R / 2 - 0.15])
      for (const d of [-c / 2 + 0.17, c / 2 - 0.17])
        for (let b = 0; b < 5; b++) G.box([O + (b - 2) * 0.055, d, 1.43], [0.04, 0.22, 2.46], qt);
    t.emit(G, `AMC_G04_AM_PERGOLA_${e}`, t.amMats, "amenities", [i, _, g]);
  };
  for (const e of [-1, 1]) {
    for (const [i, _] of [[[-138, -135.4, -132.8, -130.2, -127.6], 11], [[-12, -9.4, -6.8, -4.2, -1.6], 9.2]])
      for (const g of i) n("LOUNGER", [g, e * _, f], e < 0 ? Math.PI / 2 : -Math.PI / 2);
    y(`AFT${e}`, -131.5, e * 15, f, 11, 2.9);
    for (const i of [-134, -130, -127]) n("SOFA", [i, e * 15, f], e > 0 ? 0 : Math.PI);
    y(`LIDO${e}`, -9.5, e * 14.5, f, 19, 3.4);
    for (const i of [-17, -11, -5, 0]) {
      n("TABLE", [i, e * 14.4, f]);
      for (const _ of [-0.92, 0.92]) n("CHAIR", [i + _, e * 14.4, f], _ < 0 ? Math.PI : 0);
    }
    for (const i of [-138, -124, -20, 2]) n("PLANTER", [i, e * 16.7, f], Math.PI / 2);
    for (const i of [-137, -125, -16, -5]) n("PARASOL", [i, e * 10.7, f]);
  }
  {
    const e = new N();
    e.roundedBox([0, 0, 0.51], [1.2, 8, 1.02], 0.22, Qt), e.roundedBox([0, 0, 1.1], [1.45, 8.3, 0.16], 0.25, k);
    for (let i = 0; i < 40; i++) e.box([-0.615, -3.9 + i * 0.2, 0.52], [0.035, 0.08, 0.95], vo);
    e.rod([-0.85, -3.8, 0.22], [-0.85, 3.8, 0.22], 0.035, ht, void 0, 8);
    for (const i of [-3, -2, -1, 0, 1, 2, 3])
      e.rod([-1.35, i, 0], [-1.35, i, 0.76], 0.045, ht, void 0, 10), e.rod([-1.35, i, 0.76], [-1.35, i, 0.88], 0.22, Ft, void 0, 16);
    t.emit(e, "AMC_G04_AM_BAR_AFT", t.amMats, "amenities", [-119.2, 0, f]);
  }
  for (const e of [-122.8, -22.5]) for (const i of [-1, 1]) n("LIFERING", [e, i * 12, f]);
  {
    const e = new N();
    e.roundedBox([0, 0, 0.035], [13, 14, 0.07], 0.5, Jo), e.box([0, 0, 0.088], [10, 11, 0.032], _o);
    for (const g of [-5, 0, 5]) e.box([g, 0, 0.112], [0.055, 11, 0.016], k);
    for (const g of [-5.5, 5.5]) e.box([0, g, 0.112], [10, 0.055, 0.016], k);
    e.ring([0, 0], 1.25, 1.25, 0.104, 0.121, 0.055, k, 40);
    for (const g of [-5.7, 5.7]) e.rod([0, g, 0.08], [0, g, 1.25], 0.045, k, void 0, 8);
    for (const g of [0.55, 0.75, 0.95, 1.15]) e.rod([0, -5.7, g], [0, 5.7, g], 0.012, Ft, void 0, 4);
    for (let g = 0; g < 57; g++) e.rod([0, -5.6 + g * 0.2, 0.55], [0, -5.6 + g * 0.2, 1.15], 0.01, Ft, void 0, 4);
    for (const g of [-7.2, 7.2]) {
      for (const R of [-6.5, -3.25, 0, 3.25, 6.5]) e.rod([R, g, 0.04], [R, g, 3], 0.05, k, void 0, 8);
      for (const R of [0.3, 0.6, 0.9, 1.2, 1.5, 1.8, 2.1, 2.4, 2.7, 3]) e.rod([-6.5, g, R], [6.5, g, R], 0.012, Ft, void 0, 4);
      for (let R = 0; R < 45; R++) e.rod([-6.5 + R * 13 / 44, g, 0.1], [-6.5 + R * 13 / 44, g, 3], 0.01, Ft, void 0, 4);
    }
    const i = eo.move.AMC_G04_AM_SPORT_COURT, _ = [i[0], i[1], i[2] + 0.01];
    t.emit(e, "AMC_G04_AM_SPORT_COURT", t.amMats, "amenities", _);
  }
  {
    const e = new N();
    e.prism(Kt(10, 6, 2.7), 0, 0.07, _o);
    for (const [i, _] of [[-2, -1], [2, 1]])
      e.rod([i, _, 0.07], [i, _, 0.08], 0.1, no, void 0, 16), e.rod([i, _, 0.08], [i, _, 1], 0.015, ht, void 0, 6), e.box([i + 0.14, _, 0.9], [0.28, 0.02, 0.18], a0);
    t.emit(e, "AMC_G04_AM_PUTTING_GREEN", t.amMats, "amenities", [92, 0, 54.92]);
    for (const i of [-1, 1]) {
      for (const _ of [86, 90])
        n("SOFA", [_, i * 7, 54.92], i > 0 ? 0 : Math.PI), n("PLANTER", [_, i * 9, 54.92]);
      n("PARASOL", [88, i * 8, 54.92]);
    }
  }
  for (const e of [-1, 1]) {
    let i = 0;
    for (let _ = -115; _ < -25; _ += 8, i++)
      if (n("LAMP", [_, e * 18.65, 43.51]), i % 3 === 0) n("PLANTER", [_, e * 17.8, 43.51]);
      else if (i % 3 === 1) for (const g of [-0.48, 0.48]) n("RAFT", [_ + g, e * 17.5, 43.51]);
      else n("SOFA", [_, e * 18, 43.51], e > 0 ? 0 : Math.PI);
    for (const _ of [-140, -123, -20, 2])
      n("LAMP", [_, e * 18, 43.51]), n("BIN", [_ + 0.7, e * 18, 43.51]);
  }
  [[-78, -8], [-78, 8], [-44, -7], [-44, 7]].forEach(([e, i], _) => {
    const g = new N();
    g.roundedBox([0, 0, 0.6], [2.8, 1.8, 1.2], 0.08, k);
    for (const R of [-0.7, 0.7]) {
      g.rod([R, 0, 1.2], [R, 0, 1.26], 0.5, no, void 0, 24);
      for (let c = 0; c < 8; c++) {
        const G = c * Math.PI / 4;
        g.rod([R, 0, 1.29], [R + 0.44 * Math.cos(G), 0.44 * Math.sin(G), 1.29], 0.018, ht, void 0, 5);
      }
    }
    for (let R = 0; R < 12; R++) g.box([0, -0.916, 0.16 + R * 0.075], [2.45, 0.04, 0.025], no);
    t.emit(g, `AMC_G04_AM_HVAC_${_}`, t.amMats, "amenities", [e, i, 55.2]);
  }), [[-87, 0, 50.84], [55, 0, 54.92]].forEach(([e, i, _], g) => {
    const R = new N();
    R.roundedBox([0, 0, 0.09], [1.5, 1.3, 0.18], 0.12, k);
    for (const c of [-0.48, 0.48]) R.rod([-0.25, c, 0.18], [0.25, c, 0.18], 0.035, ht, void 0, 8);
    t.emit(R, `AMC_G04_AM_ACCESS_HATCH_${g}`, t.amMats, "amenities", [e, i, _]);
  });
  for (const e of Bt.decks) {
    if (!["L2", "L3", "L4", "L5", "L6", "L7"].includes(e.id)) continue;
    let i = e.aft + e.corner + Bt.special.bare_end_length;
    (e.id === "L6" || e.id === "L7") && (i = Math.max(i, 23));
    const _ = Math.min(85, e.front - e.front_depth - Bt.special.bare_end_length);
    for (; i + 3.1 < _; i += 3.1)
      for (const g of [-1, 1]) {
        const R = g * (e.half_width - 1.02), c = e.z + 0.28;
        n("BALCONY_TABLE", [i + 1.55, R, c]);
        for (let G = 0; G < 2; G++) n("BALCONY_CHAIR", [i + (G === 0 ? 0.75 : 2.35), R, c], G === 0 ? Math.PI : 0);
      }
  }
  [[-122, -10, 43.52], [-22, 10, 43.52], [6, -9, 47.04]].forEach(([e, i, _], g) => {
    const R = new N();
    R.roundedBox([0, 0, 0.85], [1.2, 0.55, 1.7], 0.08, k);
    for (const c of [0.35, 0.85, 1.35]) {
      R.box([-0.615, 0, c], [0.025, 0.45, 0.37], Qt);
      for (let G = 0; G < 3; G++) R.rod([-0.66, -0.14 + G * 0.14, c + 0.03], [-0.83, -0.14 + G * 0.14, c + 0.03], 0.055, qt, void 0, 10);
    }
    t.emit(R, `AMC_G04_AM_TOWEL_STATION_${g}`, t.amMats, "amenities", [e, i, _]);
  });
  for (const e of [-1, 1]) {
    const i = new N();
    i.rod([0, 0, 0], [0, 0, 0.08], 0.3, ht, void 0, 20), i.rod([0, 0, 0.08], [0, 0, 1.2], 0.07, ht, void 0, 12);
    for (const _ of [-0.12, 0.12])
      i.rod([-0.18, _, 1.3], [0.4, _, 1.44], 0.085, ht, void 0, 12), i.rod([0.39, _, 1.437], [0.42, _, 1.445], 0.075, no, void 0, 12);
    t.emit(i, `AMC_G04_AM_BINOCULAR_${e}`, t.amMats, "amenities", [98, e * 6, 54.92], e * 0.45);
  }
  const p = (e, i, _, g, R, c, G = 1.3) => {
    const O = Math.ceil((c - R) / 0.17);
    for (let d = 0; d < O; d++) {
      const b = (d + 0.5) / O, h = R + (c - R) * (d + 1) / O;
      e.box([i + (_ - i) * b, g, h - 0.06], [Math.abs(_ - i) / O + 0.015, G, 0.12], k);
    }
    for (const d of [g - G / 2, g + G / 2]) {
      e.rod([i, d, R - 0.1], [_, d, c - 0.1], 0.09, k, void 0, 8);
      for (const b of [0.5, 1]) e.rod([i, d, R + b], [_, d, c + b], 0.033, ht, void 0, 8);
      for (let b = 0; b <= O; b += 3) {
        const h = b / O, x = i + (_ - i) * h, S = R + (c - R) * h;
        e.rod([x, d, S], [x, d, S + 1], 0.028, k, void 0, 6);
      }
    }
  };
  for (const e of [-1, 1]) {
    const i = new N();
    p(i, -2.7, 4.3, e * 11.5, 43.52, 47.04), i.box([4.8, e * 11.5, 47], [1, 1.4, 0.08], k), t.emit(i, `AMC_G04_AM_LIDO_SKY_STAIR_${e}`, t.amMats, "amenities"), y(`SKY_LOUNGE${e}`, 65, e * 14, 54.92, 14, 2.5);
    for (const _ of [60, 65, 70]) n("SOFA", [_, e * 14, 54.92], e > 0 ? 0 : Math.PI);
  }
  {
    const e = new N();
    p(e, -43, -35, -17.2, 43.48, 47), p(e, -35, -43, -17.2, 47, 50.8);
    for (const [i, _] of [[-35, 47], [-43, 50.8]]) {
      e.box([i, -17.2, _ - 0.09], [1.6, 1.5, 0.18], k);
      for (const g of [-17.8, -16.6]) e.rod([i, g, 43.48], [i, g, _ - 0.18], 0.1, k, void 0, 10);
    }
    e.box([-43, -15.5, 50.71], [1.5, 3.4, 0.18], k), Yt(e, [[-43.75, -17.2], [-43.75, -14]], 50.8), Yt(e, [[-42.25, -17.2], [-42.25, -14]], 50.8), t.emit(e, "AMC_G04_AM_AFT_PUBLIC_STAIR", t.amMats, "amenities");
  }
  const l = t.group("waterpark"), M = eo.deck, [m, w] = M.x, [E, I] = M.y, C = M.z;
  {
    const e = new N();
    for (const [d, b, h, x] of [[m, 4.7, E, I], [13.5, w, E, I], [4.7, 13.5, E, -10], [4.7, 13.5, -8, I]])
      e.box([(d + b) / 2, (h + x) / 2, C - 0.15], [b - d, x - h, 0.3], k);
    t.emit(e, "AMC_G04_WP_DECK", t.wpMats, "waterpark");
    const i = new N(), _ = Math.ceil((I - E) / 0.26), g = Math.ceil((w - m) / 3);
    for (let d = 0; d < _; d++) {
      const b = E + d * 0.26 + 0.13;
      for (let h = 0; h < g; h++) {
        const x = m + h * 3, S = Math.min(w, x + 3);
        b > -10 && b < -8 && x < 13.5 && S > 4.7 || i.box([(x + S) / 2, b, C + 0.035], [S - x - 0.014, 0.248, 0.05], [Qt, Qo, vo][(d + h) % 3]);
      }
    }
    t.emit(i, "AMC_G04_WP_PAVING", t.wpMats, "waterpark");
    const R = [...r.surfaceMeshes.entries()].filter(([d]) => d.includes("DECK") || d.includes("HEADER") || d.includes("ROOF")).map(([, d]) => Uo(d)), c = new N(), G = new W.Vector3(0, 0, -1);
    for (const d of [3.5, 16, 28, 39])
      for (const b of [-10.8, 11.3]) {
        let h = 47;
        const x = new W.Vector3(d, b, 51.1);
        for (const S of R) {
          const v = S.raycast(x, G, 10);
          v && v.z > h && (h = v.z);
        }
        c.box([d, b, h + 0.06], [0.8, 0.8, 0.12], k), c.rod([d, b, h + 0.12], [d, b, C - 0.31], 0.17, k, void 0, 12);
      }
    t.emit(c, "AMC_G04_WP_DECK_COLUMNS", t.wpMats, "waterpark");
    const O = new N();
    Yt(O, [[m, E], [w, E], [w, I], [m, I], [m, E]], C + 0.05), Yt(O, [[4.7, -8], [4.7, -10], [13.5, -10]], C + 0.05), Yt(O, [[4.7, -8], [13.5, -8]], C + 0.05), t.emit(O, "AMC_G04_WP_DECK_RAIL", t.wpMats, "waterpark");
  }
  const z = (e, i, _, g, R, c = 1.4) => {
    const G = new W.Vector3(i[0], i[1], g), O = new W.Vector3(_[0], _[1], R), d = O.clone().sub(G), b = new W.Vector3(-d.y, d.x, 0).normalize(), h = Math.ceil((R - g) / 0.19), x = Math.hypot(d.x, d.y) / h;
    for (let S = 0; S < h; S++) {
      const v = G.clone().lerp(O, (S + 0.5) / h);
      v.z = g + (R - g) * (S + 1) / h - 0.07, e.box([v.x, v.y, v.z], [x + 0.035, c, 0.14], k);
    }
    for (const S of [-1, 1]) {
      const v = G.clone().addScaledVector(b, S * c / 2), Y = O.clone().addScaledVector(b, S * c / 2);
      e.rod([v.x, v.y, v.z - 0.17], [Y.x, Y.y, Y.z - 0.17], 0.085, k, void 0, 8);
      for (const j of [0.48, 1.05]) e.rod([v.x, v.y, v.z + j], [Y.x, Y.y, Y.z + j], 0.032, k, void 0, 8);
      for (let j = 0; j <= h; j += 3) {
        const $ = v.clone().lerp(Y, j / h);
        e.rod([$.x, $.y, $.z], [$.x, $.y, $.z + 1.05], 0.032, k, void 0, 8);
      }
    }
  };
  {
    const e = new N(), i = 62.02;
    e.box([36, -1, i - 0.14], [4.6, 9, 0.28], k);
    for (const g of [33.9, 38.1])
      for (const R of [-5.3, 3.3]) {
        e.box([g, R, C + 0.06], [0.8, 0.8, 0.12], k), e.rod([g, R, C + 0.12], [g, R, i - 0.28], 0.15, k, void 0, 12);
        for (const c of [C + 1, C + 4.5, C + 8]) e.rod([g, R, c], [g < 36 ? 38.1 : 33.9, R, c + 2.5], 0.055, k, void 0, 8);
      }
    for (const g of [33.7, 38.3]) Yt(e, [[g, -5.5], [g, 3.5]], i);
    for (const g of [-5.5, 3.5]) {
      Yt(e, [[33.7, g], [34.3, g]], i), Yt(e, [[37.7, g], [38.3, g]], i);
      for (const R of [34.3, 37.7]) e.rod([R, g, i], [R, g, i + 2.3], 0.045, k, void 0, 8);
      e.rod([34.3, g, i + 2.3], [37.7, g, i + 2.3], 0.045, k, void 0, 8);
    }
    for (let g = 0; g < 6; g++) {
      const R = C + (i - C) * g / 6, c = C + (i - C) * (g + 1) / 6, [G, O] = g % 2 === 0 ? [[33.9, -2], [38.1, -2]] : [[38.1, 0.1], [33.9, 0.1]];
      z(e, G, O, R, c, 1.35), e.box([O[0], -0.95, c - 0.09], [1.45, 3.45, 0.18], k);
    }
    for (const g of [33.9, 38.1]) for (const R of [-5.3, 3.3]) e.rod([g, R, i], [g, R, 65.3], 0.085, k, void 0, 10);
    e.box([36, -1, 65.38], [5.1, 9.6, 0.18], k), t.emit(e, "AMC_G04_WP_START_TOWER", t.wpMats, "waterpark");
    const _ = new N();
    z(_, [5.15, -9], [13.15, -9], 47.04, C, 1.35), _.box([13.65, -9, C - 0.07], [1, 1.45, 0.14], k), _.box([5.15, -10.3, 47], [1.4, 2.6, 0.08], k), t.emit(_, "AMC_G04_WP_PUBLIC_ACCESS_STAIR", t.wpMats, "waterpark");
  }
  const q = {}, H = new N(), P = new N();
  for (const [e, i] of Object.entries(eo.routes)) {
    const _ = t0(i.points);
    q[e] = _;
    const g = i.radius, R = e === "BLUE" ? Po : co;
    let c = _.length - 1;
    if (i.open_end) {
      let b = 0;
      for (; c > 1 && b < i.open_end; )
        b += _[c].distanceTo(_[c - 1]), c--;
    }
    t.emit(o0(_.slice(0, c + 1), g, R, !0), `AMC_G04_WP_TUBE_${e}`, t.wpMats, "waterpark"), c < _.length - 1 && t.emit(o0(_.slice(c), g, R, !1, 0.065, 16), `AMC_G04_WP_FLUME_${e}`, t.wpMats, "waterpark");
    const G = Bo(_);
    let O = 0, d = -100;
    for (let b = 0; b < _.length; b++) {
      const h = _[b], [x, S, v] = G[b];
      if (b > 0 && (O += h.distanceTo(_[b - 1])), O - d > 2.6 && b > 1 && b < c - 1) {
        const Y = [
          [g + 0.1, -0.04],
          [g + 0.1, 0.04],
          [g + 0.065, 0.04],
          [g + 0.065, -0.04]
        ].map(
          ([$, ot]) => Array.from({ length: 32 }, (J, et) => {
            const lt = et * it / 32, st = h.clone().addScaledVector(v, ot).addScaledVector(x, Math.cos(lt) * $).addScaledVector(S, Math.sin(lt) * $);
            return [st.x, st.y, st.z];
          })
        ), j = H.v.length;
        H.loft(Y, ko, !1);
        for (let $ = 0; $ < 32; $++)
          H.f.push([j + 96 + $, j + 96 + ($ + 1) % 32, j + ($ + 1) % 32, j + $]), H.mi.push(ko), H.smooth.push(!0);
        d = O;
      }
    }
    for (let b = 12; b < c; b += 22) {
      const h = _[b], x = h.z - g - 0.4;
      if (e === "BOWL_EXIT" || x < 52) continue;
      const [S] = G[b];
      let v = null;
      for (const Y of [-1, 1]) {
        const j = h.clone().addScaledVector(S, Y * (g + 1.15));
        if (!(j.x > 3 && j.x < 39 && j.y > -11 && j.y < 11.5)) continue;
        let $ = Math.hypot(j.x - 24, j.y - 5) < 6;
        if (!$)
          for (const ot of Object.values(eo.routes)) {
            for (const J of t0(ot.points, 0.6))
              if (J.z > 51.3 && J.z < x + ot.radius && Math.hypot(j.x - J.x, j.y - J.y) < ot.radius + 0.32) {
                $ = !0;
                break;
              }
            if ($) break;
          }
        if (!$) {
          v = j;
          break;
        }
      }
      v && (P.box([v.x, v.y, 51.44], [0.65, 0.65, 0.12], k), P.rod([v.x, v.y, 51.5], [v.x, v.y, x - 0.13], 0.115, k, void 0, 10), P.rod([v.x, v.y, x - 0.13], [h.x, h.y, x - 0.13], 0.1, k, void 0, 10));
    }
  }
  t.emit(H, "AMC_G04_WP_PIPE_FLANGES", t.wpMats, "waterpark"), t.emit(P, "AMC_G04_WP_PIPE_SUPPORTS", t.wpMats, "waterpark");
  {
    const [e, i] = eo.bowl.center, _ = eo.bowl.profile, g = eo.bowl.segments, R = [..._, ...[..._].reverse().map(([Q, dt]) => [Q + 0.09, dt - 0.09])], c = new N(), G = R.map(
      ([Q, dt]) => Array.from({ length: g }, (wt, Lt) => [e + Q * Math.cos(Lt * it / g), i + Q * Math.sin(Lt * it / g), dt])
    ), O = c.v.length;
    c.loft(G, co, !1);
    const d = (R.length - 1) * g;
    for (let Q = 0; Q < g; Q++)
      c.f.push([O + d + Q, O + d + (Q + 1) % g, O + (Q + 1) % g, O + Q]), c.mi.push(co), c.smooth.push(!0);
    for (let Q = _.length; Q < R.length - 1; Q++)
      for (let dt = 0; dt < g; dt++) c.mi[Q * g + dt] = Math.floor(dt / 8) % 4 === 0 ? co : Po;
    const b = c.buildGeometry(), h = q.BOWL_FEED, x = [...h.slice(-16), h[h.length - 1].clone().addScaledVector(h[h.length - 1].clone().sub(h[h.length - 2]).normalize(), 0.025)], S = Bo(x), v = new N();
    v.loft(
      x.map((Q, dt) => {
        const [wt, Lt] = S[dt];
        return Array.from({ length: 32 }, (Ot, vt) => {
          const Ut = vt * it / 32, Vt = Q.clone().addScaledVector(wt, Math.cos(Ut) * 0.935).addScaledVector(Lt, Math.sin(Ut) * 0.935);
          return [Vt.x, Vt.y, Vt.z];
        });
      }),
      0
    );
    const Y = v.buildGeometry(), j = d0(b, Y, "subtract");
    b.dispose(), Y.dispose();
    const $ = j.index ? j.toNonIndexed() : j;
    $ !== j && j.dispose();
    const ot = $.getAttribute("position"), J = [..._].reverse().map(([Q, dt]) => [Q + 0.09, dt - 0.09]), et = (Q, dt, wt) => {
      let Lt = 1 / 0;
      for (let Ot = 0; Ot < wt.length - 1; Ot++) {
        const [vt, Ut] = wt[Ot], [Vt, jt] = wt[Ot + 1], $t = Vt - vt, Et = jt - Ut, ao = Math.max(0, Math.min(1, ((Q - vt) * $t + (dt - Ut) * Et) / ($t * $t + Et * Et || 1))), Xt = Math.hypot(Q - (vt + ao * $t), dt - (Ut + ao * Et));
        Xt < Lt && (Lt = Xt);
      }
      return Lt;
    }, lt = [], st = [];
    for (let Q = 0; Q + 2 < ot.count; Q += 3) {
      const dt = (ot.getX(Q) + ot.getX(Q + 1) + ot.getX(Q + 2)) / 3 - e, wt = (ot.getY(Q) + ot.getY(Q + 1) + ot.getY(Q + 2)) / 3 - i, Lt = (ot.getZ(Q) + ot.getZ(Q + 1) + ot.getZ(Q + 2)) / 3, Ot = Math.hypot(dt, wt), vt = et(Ot, Lt, J) + 1e-4 < et(Ot, Lt, _), Ut = (Math.atan2(wt, dt) % it + it) % it, Vt = Math.floor(Ut / it * g);
      (!vt || Math.floor(Vt / 8) % 4 === 0 ? lt : st).push(Q, Q + 1, Q + 2);
    }
    const xt = new Uint32Array([...lt, ...st]);
    $.setIndex(new W.BufferAttribute(xt, 1)), $.clearGroups(), lt.length && $.addGroup(0, lt.length, 0), st.length && $.addGroup(lt.length, st.length, 1);
    const ut = new W.Mesh($, [t.wpMats[co], t.wpMats[Po]]);
    ut.name = "AMC_G04_WP_VORTEX_BOWL", ut.castShadow = !0, ut.receiveShadow = !0, l.add(ut);
    const gt = new N();
    for (let Q = 0; Q < 12; Q++) {
      if (Q === 6 || Q === 8 || Q === 9) continue;
      const dt = Q * it / 12, wt = 5.55, Lt = e + wt * Math.cos(dt), Ot = i + wt * Math.sin(dt);
      gt.rod([Lt, Ot, 51.4], [Lt, Ot, 58.75], 0.105, k, void 0, 10), gt.box([Lt, Ot, 51.44], [0.6, 0.6, 0.12], k), gt.rod([Lt, Ot, 54], [e + 3.3 * Math.cos(dt), i + 3.3 * Math.sin(dt), 57.3], 0.075, k, void 0, 8);
    }
    t.emit(gt, "AMC_G04_WP_BOWL_FRAME", t.wpMats, "waterpark");
    const Ct = new N();
    Ct.prism(Kt(9, 2.4, 0.14), 0, 0.12, yo);
    for (const Q of [-1.09, 1.09]) Ct.roundedBox([0, Q, 0.55], [9, 0.22, 0.9], 0.08, k);
    Ct.roundedBox([-4.39, 0, 0.55], [0.22, 2.4, 0.9], 0.08, k), Ct.prism(Kt(8.6, 1.94, 0.14), 0.7, 0.73, So);
    for (const [Q, dt] of [["BLUE", -6], ["BOWL", 5]])
      t.emit(Ct, `AMC_G04_WP_RUNOUT_${Q}`, t.wpMats, "waterpark", [7, dt, 51.35]);
    const bt = new N();
    for (const Q of [-6, 5]) for (const dt of [4, 5, 6, 7, 8, 9, 10]) bt.box([dt, Q + 1.5, 51.405], [0.045, 0.25, 0.025], ht);
    t.emit(bt, "AMC_G04_WP_RUNOUT_DRAINS", t.wpMats, "waterpark");
  }
  {
    const e = new N();
    for (const [_, g] of [[4, 0], [30, 11], [15, 11]]) {
      e.box([_, g, 52.05], [1, 0.38, 1.3], k);
      for (let R = 0; R < 6; R++) e.box([_, g - 0.2, 51.64 + R * 0.16], [0.86, 0.028, 0.055], Ft);
    }
    t.emit(e, "AMC_G04_WP_SERVICE_LOCKERS", t.wpMats, "waterpark");
    const i = new N();
    for (const [_, g] of [[4, -10.8], [4, 11.4], [38, -10.8], [38, 11.4]])
      i.rod([_, g, 51.4], [_, g, 54.1], 0.055, k, void 0, 10), i.box([_, g, 54.15], [0.4, 0.4, 0.12], i0);
    t.emit(i, "AMC_G04_WP_DECK_LIGHTS", t.wpMats, "waterpark");
    for (const _ of [-1, 1])
      for (const g of [-106, -102, -98, -94, -90]) n("LOUNGER", [g, _ * 9, 50.84], _ > 0 ? 0 : Math.PI);
  }
  for (const [e, i] of s.entries()) {
    const _ = a[e];
    if (!_ || !i.length) continue;
    const g = Oo(`AMC_G04_AM_INST_${e}`, _, t.amMats, i);
    o.add(g);
  }
}
const xe = { windlasses: [[147, -3], [147, 3]], bollards: [[140, -7], [140, 7], [150, -5], [150, 5], [156, -2.5], [156, 2.5]], aft_stations: [[-149, -13], [-149, 13], [-154, -8], [-154, 8]], anchors: [[138, -1, 10], [138, 1, 10]], pods: [[-136, -7], [-136, 7]] }, we = {
  equipment: xe
}, fo = we, St = 0, Pt = 1, ro = 2, Go = 3, Ro = 4, ye = 5, Do = 6, Re = 7, Oe = 8, Io = 9;
function e0(t, r, o, a = 0.12) {
  const s = new W.Vector3(...r), n = new W.Vector3(...o), f = n.clone().sub(s).normalize(), y = new W.Vector3().crossVectors(f, new W.Vector3(0, 0, 1)).normalize(), p = Math.max(2, Math.floor(n.distanceTo(s) / 0.23));
  for (let l = 0; l < p; l++) {
    const M = s.clone().lerp(n, l / (p - 1)), m = l % 2 ? y : new W.Vector3(0, 0, 1), w = Array.from({ length: 12 }, (E, I) => {
      const C = I * it / 12, z = M.clone().addScaledVector(f, 0.17 * Math.cos(C)).addScaledVector(m, a * Math.sin(C));
      return [z.x, z.y, z.z];
    });
    for (let E = 0; E < 12; E++) t.rod(w[E], w[(E + 1) % 12], 0.032, Pt, void 0, 6);
  }
}
function Ce(t, r) {
  const a = Uo(r.hullMesh).bvh, s = (l, M, m) => {
    const w = new W.Ray(l, M.clone().normalize()), E = a.raycastFirst(w, W.DoubleSide);
    if (!E || E.distance > m) return null;
    const I = E.face ? E.face.normal.clone() : new W.Vector3(0, 0, 1);
    return I.dot(w.direction) > 0 && I.negate(), { point: E.point.clone(), normal: I.normalize() };
  }, n = (l, M, m, w, E = "outfitting") => {
    const I = s(new W.Vector3(m, w, 30), new W.Vector3(0, 0, -1), 40), C = I ? I.point : new W.Vector3(m, w, 23.6), z = I ? I.normal : new W.Vector3(0, 0, 1);
    t.emit(l, M, t.outMats, E, [C.x, C.y, C.z]).quaternion.setFromUnitVectors(new W.Vector3(0, 0, 1), z);
  };
  fo.equipment.windlasses.forEach(([l, M], m) => {
    const w = new N();
    w.box([0, 0, 0.14], [3.4, 2, 0.28], Do);
    for (const E of [-0.7, 0.7]) {
      w.box([0, E, 0.6], [0.4, 0.25, 0.9], St), w.rod([0, E - 0.28, 1.08], [0, E + 0.28, 1.08], 0.63, ro, void 0, 24), w.rod([0, E - 0.3, 1.08], [0, E + 0.3, 1.08], 0.26, Pt, void 0, 20);
      for (let I = 0; I < 18; I++) {
        const C = I * Math.PI / 9;
        w.box([0.61 * Math.cos(C), E, 1.08 + 0.61 * Math.sin(C)], [0.13, 0.34, 0.13], Pt);
      }
    }
    w.rod([0, -1.15, 1.08], [0, 1.15, 1.08], 0.12, ro, void 0, 12), w.box([-1, 0, 0.7], [1, 0.9, 0.8], St);
    for (let E = 0; E < 7; E++) w.box([-1.52, 0, 0.4 + E * 0.1], [0.04, 0.75, 0.03], Pt);
    e0(w, [0.65, 0.7, 0.4], [4, 0.7, 0.15]), e0(w, [0.65, -0.7, 0.4], [4, -0.7, 0.15]), n(w, `AMC_OUT_WINDLASS_${m}`, l, M);
  }), [...fo.equipment.bollards, ...fo.equipment.aft_stations].forEach(([l, M], m) => {
    const w = new N();
    w.box([0, 0, 0.08], [1.7, 0.85, 0.16], St);
    for (const E of [-0.48, 0.48])
      w.rod([E, 0, 0.16], [E, 0, 1], 0.22, Pt, void 0, 16), w.rod([E, 0, 0.94], [E, 0, 1.06], 0.3, Pt, void 0, 16);
    n(w, `AMC_OUT_BOLLARD_${m}`, l, M);
  }), [[142, -4], [142, 4], [-146, -12], [-146, 12]].forEach(([l, M], m) => {
    const w = new N();
    w.box([0, 0, 0.1], [2.4, 1.5, 0.2], Do);
    for (const E of [-0.52, 0.52])
      w.box([0, E, 0.55], [0.32, 0.24, 0.85], St), w.rod([0, E - 0.12, 0.95], [0, E + 0.12, 0.95], 0.59, ro, void 0, 20);
    w.rod([0, -0.58, 0.95], [0, 0.58, 0.95], 0.34, Pt, void 0, 24);
    for (let E = 0; E < 11; E++) {
      const I = E * 0.08 - 0.4;
      w.rod([0, I, 0.95], [0, I + 0.03, 0.95], 0.36, ye, void 0, 20);
    }
    n(w, `AMC_OUT_MOORING_WINCH_${m}`, l, M);
  }), [[154, -3], [154, 3], [144, -8], [144, 8], [-154, -11], [-154, 11]].forEach(([l, M], m) => {
    const w = new N();
    w.box([0, 0, 0.07], [1.55, 0.7, 0.14], St);
    for (const E of [-0.5, 0.5]) w.rod([E, 0, 0.14], [E, 0, 0.74], 0.17, Pt, void 0, 16);
    w.rod([-0.5, 0, 0.75], [0.5, 0, 0.75], 0.12, ro, void 0, 12), n(w, `AMC_OUT_FAIRLEAD_${m}`, l, M);
  }), [[140, 0], [151, 0], [-149, 0], [-146, -5], [-146, 5]].forEach(([l, M], m) => {
    const w = new N();
    w.box([0, 0, 0.13], [1.8, 1.35, 0.26], St), w.box([0, 0, 0.285], [1.68, 1.23, 0.05], Do);
    for (const E of [-0.47, 0.47]) w.rod([-0.2, E, 0.34], [0.2, E, 0.34], 0.028, ro, void 0, 8);
    n(w, `AMC_OUT_HATCH_${m}`, l, M);
  }), [[139, -5], [139, 5], [-145, -7], [-145, 7]].forEach(([l, M], m) => {
    const w = new N();
    w.rod([0, 0, 0], [0, 0, 1.3], 0.2, St, void 0, 20), w.rod([0, 0, 1.26], [0, 0, 1.48], 0.47, St, void 0, 24);
    for (let E = 0; E < 12; E++) {
      const I = E * Math.PI / 6;
      w.rod([0.35 * Math.cos(I), 0.35 * Math.sin(I), 1.05], [0.35 * Math.cos(I), 0.35 * Math.sin(I), 1.25], 0.018, Pt, void 0, 6);
    }
    n(w, `AMC_OUT_VENT_${m}`, l, M);
  });
  {
    const l = new N();
    for (const E of [-1, 1]) {
      const I = [];
      for (let C = 138; C <= 158; C++) {
        const z = s(new W.Vector3(C, E * 35, 22), new W.Vector3(0, -E, 0), 35);
        if (!z) continue;
        const q = z.point.y * 0.94, H = s(new W.Vector3(C, q, 30), new W.Vector3(0, 0, -1), 40);
        H && I.push(H.point);
      }
      for (let C = 0; C < I.length - 1; C++) {
        const z = I[C], q = I[C + 1];
        for (const H of [0.4, 0.75, 1.1]) l.rod([z.x, z.y, z.z + H], [q.x, q.y, q.z + H], 0.028, St, void 0, 6);
        l.rod([z.x, z.y, z.z], [z.x, z.y, z.z + 1.1], 0.035, St, void 0, 8);
      }
    }
    t.emit(l, "AMC_OUT_FORE_RAIL", t.outMats, "outfitting");
    const M = s(new W.Vector3(157, 0, 30), new W.Vector3(0, 0, -1), 40), m = M ? M.point : new W.Vector3(157, 0, 21.8), w = new N();
    w.rod([0, 0, 0], [0, 0, 5.1], 0.085, St, 0.025, 12), w.rod([0, -1.1, 3.5], [0, 1.1, 3.5], 0.03, St, void 0, 8), t.emit(w, "AMC_OUT_JACKSTAFF", t.outMats, "outfitting", [m.x, m.y, m.z]);
  }
  for (const [l, M, m] of fo.equipment.anchors) {
    const w = s(new W.Vector3(l, M * 40, m), new W.Vector3(0, -M, 0), 45);
    if (!w) continue;
    const { point: E, normal: I } = w, C = new W.Vector3(0, 0, 1), z = C.clone().addScaledVector(I, -C.dot(I)).normalize(), q = new W.Vector3().crossVectors(I, z).normalize(), H = new W.Matrix4().makeBasis(q, I, z), P = new N();
    P.rod([0, -0.02, 0.1], [0, 0.06, 0.1], 0.66, Pt, void 0, 32);
    for (let _ = 0; _ < 32; _++) {
      const g = _ * it / 32, R = (_ + 1) * it / 32;
      P.rod([0.86 * Math.cos(g), 0.12, 0.1 + 0.86 * Math.sin(g)], [0.86 * Math.cos(R), 0.12, 0.1 + 0.86 * Math.sin(R)], 0.075, St, void 0, 8);
    }
    P.box([0, 0.31, -0.45], [0.23, 0.24, 2.05], Pt), P.rod([-0.75, 0.3, -1.25], [0.75, 0.3, -1.25], 0.18, Pt, void 0, 16);
    for (const _ of [-1, 1])
      P.loft(
        [
          [[_ * 0.25, 0.1, -1.35], [_ * 0.85, 0.1, -1.3], [_ * 0.9, 0.6, -0.4], [_ * 0.5, 0.6, -0.3]],
          [[_ * 0.25, 0.24, -1.45], [_ * 0.85, 0.24, -1.4], [_ * 0.9, 0.74, -0.5], [_ * 0.5, 0.74, -0.4]]
        ],
        Pt,
        !0,
        !1
      );
    const e = E.clone().addScaledVector(I, 0.035);
    t.emit(P, `AMC_OUT_ANCHOR_${M > 0 ? "P" : "S"}`, t.outMats, "outfitting", [e.x, e.y, e.z]).quaternion.setFromRotationMatrix(H);
  }
  const f = [];
  for (const [l, M] of fo.equipment.pods) {
    const m = M > 0 ? "P" : "S", w = M > 0 ? "p" : "s", E = s(new W.Vector3(l, M, -15), new W.Vector3(0, 0, 1), 20), I = E ? E.point.z - 0.1 : -4.8, C = Co(`AMC_OUT_POD_${m}`, t.group("propulsion"), [l, M, I]), z = new N();
    z.rod([0, 0, -0.04], [0, 0, 0.15], 0.85, Ro, void 0, 32), z.loft(
      [-0.05, -1.55].map((P) => [[-1, -0.32, P], [1, -0.32, P], [1, 0.32, P], [-1, 0.32, P]]),
      Ro,
      !0,
      !1
    ), z.loft(
      [
        [-2.3, 0.12],
        [-1.8, 0.65],
        [-0.5, 0.86],
        [1, 0.8],
        [1.65, 0.46]
      ].map(
        ([P, e]) => Array.from({ length: 32 }, (i, _) => [P, e * Math.cos(_ * it / 32), -2 + e * Math.sin(_ * it / 32)])
      ),
      Ro
    ), t.emit(z, `AMC_OUT_POD_${m}_HOUSING`, t.outMats, "propulsion", [0, 0, 0], 0, C.content);
    const q = Co(`AMC_OUT_PROP_${m}`, C.content, [1.85, 0, -2]), H = new N();
    H.rod([-0.12, 0, 0], [0.72, 0, 0], 0.4, Go, 0.1, 32);
    for (let P = 0; P < 5; P++) {
      const e = P * it / 5;
      H.loft(
        [
          [0.3, 0.2, 0, 0.7],
          [0.65, 0.48, 0.12, 0.5],
          [1.15, 0.64, 0.3, 0.3],
          [1.48, 0.44, 0.5, 0.15],
          [1.55, 0.16, 0.58, 0.1]
        ].map(
          ([i, _, g, R]) => Array.from({ length: 12 }, (c, G) => {
            const O = G * it / 12, d = _ * Math.cos(O), b = 0.055 * Math.sin(O), h = d * Math.sin(R) + b * Math.cos(R), x = d * Math.cos(R) - b * Math.sin(R) + g;
            return [h, i * Math.cos(e) - x * Math.sin(e), i * Math.sin(e) + x * Math.cos(e)];
          })
        ),
        Go
      );
    }
    t.emit(H, `AMC_OUT_PROP_${m}_BLADES`, t.outMats, "propulsion", [0, 0, 0], 0, q.content), f.push({
      side: w,
      podPivot: C.joint,
      propPivot: q.joint,
      pivotSceneM: [M, I, l],
      propSceneM: [M, I - 2, l + 1.85]
    });
  }
  const y = [], p = t.group("stabilizers");
  for (const l of [1, -1]) {
    const M = l > 0 ? "PORT" : "STARBOARD", m = -15.25, w = -5.6, E = s(new W.Vector3(m, l * 30, w), new W.Vector3(0, -l, 0), 30), I = E ? Math.abs(E.point.y) : 17.6, C = new N();
    C.box([m, l * (I - 0.15), w], [4.2, 0.45, 0.95], Pt), t.emit(C, `AMC_STABILIZER_BOX_${M}`, t.outMats, "stabilizers", [0, 0, 0], 0, p);
    const z = Co(`FIN_${M}`, p, [m, l * (I - 0.12), w]), q = new N();
    q.rod([0, -l * 0.25, 0], [0, l * 0.35, 0], 0.28, ro, void 0, 20);
    const H = 24, P = [
      [0.05, 1.75, 0.26],
      [1.4, 1.55, 0.21],
      [3, 1.32, 0.15],
      [4.2, 1.05, 0.09]
    ];
    q.loft(
      P.map(
        ([i, _, g]) => Array.from({ length: H }, (R, c) => {
          const G = c * it / H, O = _ * Math.cos(G), d = g * Math.sin(G) * (1 - 0.25 * Math.cos(G));
          return [O, l * i, d];
        })
      ),
      Ro,
      !0,
      !0
    );
    const e = t.emit(q, `FIN_${M}_FOIL`, t.outMats, "stabilizers", [0, 0, 0], 0, z.content);
    e && (e.material = Array.isArray(e.material) ? e.material.map((i) => i.clone()) : e.material.clone()), y.push({ side: l > 0 ? "p" : "s", finPivot: z.joint });
  }
  for (const l of [-1, 1]) {
    const M = new N();
    M.box([0, 0, 0], [0.6, 0.45, 0.16], St), M.rod([0, 0, 0.08], [0, 0, 0.32], 0.14, l > 0 ? Re : Oe, void 0, 20), t.emit(M, `AMC_OUT_NAV_${l > 0 ? "PORT_RED" : "STARBOARD_GREEN"}`, t.outMats, "outfitting", [114, l * 23.18, 33.1]);
  }
  {
    const l = new N();
    l.rod([0, 0, 0], [0, 0, 4.7], 0.055, St, 0.025, 12), t.emit(l, "AMC_OUT_ENSIGN_STAFF", t.outMats, "outfitting", [-141.5, 0, 43.48]);
    const M = new N(), m = 16, w = 8;
    for (const z of [-1, 1])
      for (let q = 0; q <= w; q++)
        for (let H = 0; H <= m; H++) {
          const P = H / m, e = q / w;
          M.v.push([-2.4 * P, 0.19 * Math.sin(P * 7 + e * 0.5) * P + z * 6e-3, 1.5 * e - 0.12 * P]);
        }
    const E = (m + 1) * (w + 1);
    for (let z = 0; z < w; z++)
      for (let q = 0; q < m; q++) {
        const H = z * (m + 1) + q, P = [H, H + 1, H + m + 2, H + m + 1];
        M.f.push(P, [...P].reverse().map((e) => E + e)), M.mi.push(Io, Io), M.smooth.push(!0, !0);
      }
    const I = [
      ...Array.from({ length: m + 1 }, (z, q) => q),
      ...Array.from({ length: w }, (z, q) => (q + 1) * (m + 1) + m),
      ...Array.from({ length: m }, (z, q) => w * (m + 1) + (m - 1 - q)),
      ...Array.from({ length: w - 1 }, (z, q) => (w - 1 - q) * (m + 1))
    ];
    for (let z = 0; z < I.length; z++) {
      const q = I[z], H = I[(z + 1) % I.length];
      M.f.push([q, H, H + E, q + E]), M.mi.push(Io), M.smooth.push(!1);
    }
    t.emit(M, "AMC_OUT_ENSIGN_CLOTH", t.outMats, "outfitting", [-141.5, 0, 46.55]);
    const C = new N();
    for (const [z, q, H] of [[-0.42, 1.13, 0.22], [-0.82, 1.38, 0.075], [-1, 1.18, 0.075], [-1, 0.94, 0.075], [-0.82, 0.75, 0.075]])
      for (const P of [-1, 1]) {
        const e = 0.19 * Math.sin(-z / 2.4 * 7 + q / 1.5 * 0.5) * (-z / 2.4) + P * 0.014, i = Array.from({ length: 10 }, (_, g) => {
          const R = g % 2 === 0 ? H : H * 0.4;
          return [z + R * Math.sin(g * Math.PI / 5), q + R * Math.cos(g * Math.PI / 5)];
        });
        C.loft([-4e-3, 4e-3].map((_) => i.map(([g, R]) => [g, e + _, R])), Go, !0, !1);
      }
    t.emit(C, "AMC_OUT_ENSIGN_STARS", t.outMats, "outfitting", [-141.5, 0, 46.55]);
  }
  return { pods: f, fins: y };
}
const Le = [
  { id: "hull", label: "船壳、敦煌彩带涂装与舷窗格栅", category: "hull", explode: [0, 0, -6] },
  { id: "superstructure", label: "十五层上层建筑、阳台与驾驶室", category: "superstructure", explode: [0, 0, 8] },
  { id: "boats", label: "20 艘主救生艇、2 艘救助艇与吊艇架", category: "detail", explode: [0, 12, 4] },
  { id: "top_equipment", label: "标志性烟囱格栅、主桅雷达与球罩", category: "sensor", explode: [0, 0, 16] },
  { id: "amenities", label: "露天泳池、太阳椅与阳光休闲甲板", category: "deck", explode: [-6, 0, 13] },
  { id: "waterpark", label: "前部水上乐园（大喇叭漩涡碗与滑道）", category: "deck", explode: [8, 0, 15] },
  { id: "outfitting", label: "系泊锚泊甲板机械与导航旗帜", category: "detail", explode: [10, 0, 5] },
  { id: "propulsion", label: "双全回转吊舱推进器", category: "propulsion", explode: [-10, 0, -6] },
  { id: "stabilizers", label: "水下收放式减摇鳍", category: "propulsion", explode: [0, -8, -4] }
];
function ve(t) {
  const r = new W.Group();
  r.name = "ADORA_MAGIC_CITY_PURE_CODE";
  const o = _0("ADORA_MAGIC_CITY_CONTRACT_FRAME");
  r.add(o);
  const a = new A0(o), s = X0(a);
  k0(a, s), ne(a);
  const n = de(a);
  be(a, s);
  const { pods: f, fins: y } = Ce(a, s);
  r.updateMatrixWorld(!0);
  const p = new p0();
  for (const c of Le) {
    const G = a.componentGroups.get(c.id);
    G && p.register(c.id, c.label, c.category, G, c.explode);
  }
  const l = [
    { id: "podPortDeg", label: "左舷吊舱舵角", min: -180, max: 180, step: 5, defaultValue: 0, unit: "°" },
    { id: "podStarboardDeg", label: "右舷吊舱舵角", min: -180, max: 180, step: 5, defaultValue: 0, unit: "°" },
    { id: "finPortDeg", label: "左舷减摇鳍倾角", min: -25, max: 25, step: 1, defaultValue: 0, unit: "°" },
    { id: "finStarboardDeg", label: "右舷减摇鳍倾角", min: -25, max: 25, step: 1, defaultValue: 0, unit: "°" },
    { id: "rpmScale", label: "雷达/螺旋桨转速倍率", min: 0, max: 2, step: 0.1, defaultValue: 1, unit: "x" }
  ], M = {
    podPortDeg: 0,
    podStarboardDeg: 0,
    finPortDeg: 0,
    finStarboardDeg: 0,
    rpmScale: 1
  }, m = () => {
    for (const c of f) {
      const G = c.side === "p" ? M.podPortDeg : M.podStarboardDeg;
      c.podPivot.rotation.y = W.MathUtils.degToRad(G);
    }
    for (const c of y) {
      const G = c.side === "p" ? M.finPortDeg : M.finStarboardDeg;
      c.finPivot.rotation.x = -W.MathUtils.degToRad(G);
    }
  }, w = () => {
    for (const c of n) c.rotation.set(0, 0, 0);
    for (const c of f)
      c.podPivot.rotation.set(0, 0, 0), c.propPivot.rotation.set(0, 0, 0);
    for (const c of y) c.finPivot.rotation.set(0, 0, 0);
    m();
  }, E = new u0(M, w);
  n.forEach((c, G) => {
    E.register({
      id: `radar_${G}_spin`,
      label: `主桅第 ${G + 1} 部导航雷达旋转`,
      duration: 6,
      loop: !0,
      apply: (O, d) => {
        c.rotation.y = O / 6 * it * (d.rpmScale ?? 1);
      }
    });
  });
  for (const c of f)
    E.register({
      id: `prop_${c.side}_spin`,
      label: c.side === "p" ? "左舷吊舱螺旋桨旋转" : "右舷吊舱螺旋桨旋转",
      duration: 6,
      loop: !0,
      apply: (G, O) => {
        c.propPivot.rotation.z = G / 6 * it * 2 * (O.rpmScale ?? 1);
      }
    }), E.register({
      id: `pod_${c.side}_azimuth`,
      label: c.side === "p" ? "左舷吊舱全回转转向" : "右舷吊舱全回转转向",
      duration: 6,
      loop: !0,
      apply: (G) => {
        const O = (G % 6 + 6) % 6;
        let d = 0;
        O < 2 ? d = 30 * (O / 2) : O < 4 ? d = 30 - 60 * ((O - 2) / 2) : d = -30 + 30 * ((O - 4) / 2), c.podPivot.rotation.y = W.MathUtils.degToRad(d);
      }
    });
  E.register({
    id: "all_systems",
    label: "全船雷达、双吊舱推进与减摇鳍联合演示",
    duration: 6,
    loop: !0,
    apply: (c, G) => {
      const O = G.rpmScale ?? 1;
      for (const d of n) d.rotation.y = c / 6 * it * 2 * O;
      for (const d of f)
        d.propPivot.rotation.z = c / 6 * it * 4 * O, d.podPivot.rotation.y = W.MathUtils.degToRad(30 * Math.sin(c / 6 * it));
      for (const d of y)
        d.finPivot.rotation.x = -W.MathUtils.degToRad(18 * Math.sin(c / 6 * it));
    }
  }), E.register({
    id: "explode_demo",
    label: "全组件拆解演示",
    duration: 8,
    loop: !0,
    apply: (c) => p.setExplode(0.5 - 0.5 * Math.cos(c / 8 * it))
  });
  const I = (c, G) => {
    M[c] = G, m();
  }, C = f.map((c) => ({
    id: c.side === "p" ? "AMC_OUT_PROP_P" : "AMC_OUT_PROP_S",
    label: c.side === "p" ? "左舷全回转吊舱桨" : "右舷全回转吊舱桨",
    side: c.side === "p" ? "port" : "starboard",
    kind: "azipod",
    nodeName: c.side === "p" ? "AMC_OUT_PROP_P" : "AMC_OUT_PROP_S",
    positionSceneM: c.propSceneM,
    shaftAxisScene: [0, 0, 1],
    diameterM: 3.1,
    immersionM: Math.max(0.5, -c.propSceneM[1]),
    azimuthPivotSceneM: c.pivotSceneM,
    azimuthAxisScene: [0, 1, 0],
    designRpm: 130,
    azipodSlot: c.side === "p" ? "port" : "starboard"
  }));
  let z = 0;
  const q = /* @__PURE__ */ new Map();
  let H = !1, P = !1;
  const e = (c, G) => {
    c.traverse((O) => {
      const d = O;
      if (!d.isMesh) return;
      const b = Array.isArray(d.material) ? d.material : [d.material];
      for (const h of b) {
        if (!h || !("emissive" in h)) continue;
        const x = h;
        if (q.has(x) || q.set(x, { color: x.emissive.getHex(), intensity: x.emissiveIntensity }), G)
          x.emissive.setHex(16731418), x.emissiveIntensity = 0.85;
        else {
          const S = q.get(x);
          x.emissive.setHex(S.color), x.emissiveIntensity = S.intensity;
        }
      }
    });
  }, _ = m0({
    root: r,
    registry: p,
    propulsionAnchors: C,
    channels: [
      "podPortDeg",
      "podStarboardDeg",
      "podPortRpm",
      "podStarboardRpm",
      "finPortDeg",
      "finStarboardDeg",
      "rudderDeg",
      "rpmScale"
    ],
    onChannel: (c, G) => {
      if (c === "rudderDeg") {
        for (const O of f) O.podPivot.rotation.y = W.MathUtils.degToRad(G);
        return !0;
      }
      if (c === "podPortDeg" || c === "podStarboardDeg" || c === "finPortDeg" || c === "finStarboardDeg" || c === "rpmScale")
        return I(c, G), !0;
      if (c === "podPortRpm" || c === "podStarboardRpm") {
        const O = f.find((d) => d.side === (c === "podPortRpm" ? "p" : "s"));
        return O && (O.propPivot.rotation.z = G), !0;
      }
      return !1;
    },
    onTelemetry: (c) => {
      const G = typeof c.dtSec == "number" && Number.isFinite(c.dtSec) ? Math.max(0, c.dtSec) : 0, O = typeof c.elapsedSec == "number" && Number.isFinite(c.elapsedSec) ? c.elapsedSec : z += G, d = c.advancing !== !1;
      for (const b of f) {
        const h = b.side === "p" ? c.podPortDeg ?? c.rudderDeg : c.podStarboardDeg ?? c.rudderDeg;
        if (typeof h == "number" && Number.isFinite(h) && (b.podPivot.rotation.y = W.MathUtils.degToRad(h)), d && G > 0) {
          const x = typeof c.speedMps == "number" ? c.speedMps / 9.3 * 130 : 0, S = b.side === "p" ? c.podPortRpm ?? c.propPortRpm ?? c.propRpm ?? x : c.podStarboardRpm ?? c.propStarboardRpm ?? c.propRpm ?? x;
          b.propPivot.rotation.z += S * (it / 60) * G;
        }
      }
      for (const b of y) {
        const h = b.side === "p" ? c.finPortDeg : c.finStarboardDeg;
        typeof h == "number" && Number.isFinite(h) && (b.finPivot.rotation.x = -W.MathUtils.degToRad(h));
        const x = b.side === "p" ? !!c.finPortFault : !!c.finStarboardFault;
        b.side === "p" && x !== H ? (H = x, e(b.finPivot, x)) : b.side === "s" && x !== P && (P = x, e(b.finPivot, x));
      }
      c.ambientActive !== !1 && n.forEach((b, h) => {
        b.rotation.y = O / 6 * it * (1.2 + h * 0.25);
      });
    }
  });
  t?.qualityTier && _.setQualityTier(t.qualityTier);
  const R = {
    metadata: {
      shipId: "adora-magic-city",
      title: "爱达·魔都号 Adora Magic City",
      loaM: 323.6,
      beamM: 37.2,
      dwlOffsetM: 0,
      originNote: "+Z Bow, +X Port, +Y Up, DWL Y=0"
    },
    root: r,
    registry: p,
    animator: E,
    rig: _,
    propulsionAnchors: C,
    controls: l,
    controlValues: M,
    setControl: I,
    setExplode: (c) => p.setExplode(c),
    exportGLB: () => M0(R),
    dispose: () => {
      g0(r, [a.mats], [a.extraTextures]);
    }
  };
  return R;
}
export {
  ve as createPureAdoraShip
};
