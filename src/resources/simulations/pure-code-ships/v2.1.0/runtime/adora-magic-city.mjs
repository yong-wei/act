import * as W from "three";
import { m as Tt, c as s0, o as No, T as it, b as zo, M as d0, p as po, a as Fo, d as Oo, f as Co, g as _0, h as p0, S as u0, P as m0, i as M0, e as g0, j as A0 } from "./chunks/exporter-_lmffOkI.mjs";
import "three/examples/jsm/utils/BufferGeometryUtils.js";
import "three/examples/jsm/exporters/GLTFExporter.js";
function Gt(t, r, o) {
  const c = Math.max(0, Math.min(1, (o - t) / (r - t)));
  return c * c * (3 - 2 * c);
}
function Yt(t) {
  return po(t.map((r) => r[0]), t.map((r) => r[1]));
}
function Kt(t, r, o = 0.3, c = 6) {
  const s = [];
  for (const [n, f, R] of [
    [t / 2 - o, r / 2 - o, 0],
    [-t / 2 + o, r / 2 - o, 90],
    [-t / 2 + o, -r / 2 + o, 180],
    [t / 2 - o, -r / 2 + o, 270]
  ])
    for (let p = 0; p <= c; p++) {
      const l = W.MathUtils.degToRad(R + 90 * p / c);
      s.push([n + o * Math.cos(l), f + o * Math.sin(l)]);
    }
  return s;
}
function zt(t, r, o) {
  const c = [];
  for (let n = 0; n < t.length; n++) {
    const f = t[n], R = t[(n + 1) % t.length], p = o ? f[0] >= r : f[0] <= r, l = o ? R[0] >= r : R[0] <= r;
    if (p && c.push(f), p !== l) {
      const m = (r - f[0]) / (R[0] - f[0]);
      c.push([r, f[1] + m * (R[1] - f[1])]);
    }
  }
  const s = [];
  for (const n of c)
    (!s.length || Math.hypot(n[0] - s[s.length - 1][0], n[1] - s[s.length - 1][1]) > 1e-7) && s.push(n);
  return s.length > 1 && Math.hypot(s[0][0] - s[s.length - 1][0], s[0][1] - s[s.length - 1][1]) < 1e-7 && s.pop(), s;
}
function Uo(t) {
  const r = t.geometry, o = new d0(r), c = new W.Ray();
  return { bvh: o, raycast: (n, f, R) => {
    c.origin.copy(n), c.direction.copy(f).normalize();
    const p = o.raycastFirst(c, W.DoubleSide);
    return !p || p.distance > R ? null : p.point.clone();
  } };
}
class N {
  v = [];
  f = [];
  mi = [];
  smooth = [];
  add(r, o, c = 0, s = !1, n = !1) {
    const f = n ? o : No(r, o), R = this.v.length;
    for (const p of r) this.v.push([p[0], p[1], p[2]]);
    for (const p of f)
      this.f.push(p.map((l) => R + l)), this.mi.push(c), this.smooth.push(s);
  }
  loft(r, o = 0, c = !0, s = !0) {
    if (r.length < 2) return;
    const n = r[0].length, f = r.flat(), R = [];
    for (let p = 0; p < r.length - 1; p++)
      for (let l = 0; l < n; l++) R.push([p * n + l, p * n + (l + 1) % n, (p + 1) * n + (l + 1) % n, (p + 1) * n + l]);
    c && (R.push(Array.from({ length: n }, (p, l) => n - 1 - l)), R.push(Array.from({ length: n }, (p, l) => (r.length - 1) * n + l))), this.add(f, R, o, s);
  }
  rod(r, o, c, s = 0, n, f = 10) {
    const R = new W.Vector3(...r), p = new W.Vector3(...o);
    if (R.distanceToSquared(p) < 1e-12) return;
    const l = p.clone().sub(R).normalize(), m = Math.abs(l.z) < 0.9 ? new W.Vector3(0, 0, 1) : new W.Vector3(1, 0, 0), g = new W.Vector3().crossVectors(l, m).normalize(), x = new W.Vector3().crossVectors(l, g), E = n ?? c, I = (C, z) => Array.from({ length: f }, (j, H) => {
      const P = H * it / f, e = C.clone().addScaledVector(g, z * Math.cos(P)).addScaledVector(x, z * Math.sin(P));
      return [e.x, e.y, e.z];
    });
    this.loft([I(R, c), I(p, E)], s);
  }
  box(r, o, c = 0) {
    const [s, n, f] = r, R = o[0] / 2, p = o[1] / 2, l = o[2] / 2, m = [];
    for (const g of [-1, 1])
      for (const [x, E] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) m.push([s + x * R, n + E * p, f + g * l]);
    this.add(m, [[3, 2, 1, 0], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]], c, !1, !0);
  }
  ring(r, o, c, s, n, f, R = 1, p = 48) {
    const [l, m] = r, x = [
      [o, c, s],
      [o, c, n],
      [o - f, c - f, n],
      [o - f, c - f, s]
    ].map(
      ([I, C, z]) => Array.from({ length: p }, (j, H) => [l + I * Math.cos(H * it / p), m + C * Math.sin(H * it / p), z])
    ), E = this.v.length;
    this.loft(x, R, !1, !0);
    for (let I = 0; I < p; I++)
      this.f.push([E + 3 * p + I, E + 3 * p + (I + 1) % p, E + (I + 1) % p, E + I]), this.mi.push(R), this.smooth.push(!1);
  }
  prism(r, o, c, s = 0) {
    this.loft([r.map(([n, f]) => [n, f, o]), r.map(([n, f]) => [n, f, c])], s, !0, !1);
  }
  roundedBox(r, o, c, s = 0) {
    const [n, f, R] = r, [p, l, m] = o;
    this.prism(Kt(p, l, c).map(([g, x]) => [n + g, f + x]), R - m / 2, R + m / 2, s);
  }
  polyRing(r, o, c, s, n = 0) {
    const f = r.length, R = [
      r.map(([l, m]) => [l, m, c]),
      r.map(([l, m]) => [l, m, s]),
      o.map(([l, m]) => [l, m, s]),
      o.map(([l, m]) => [l, m, c])
    ], p = this.v.length;
    this.loft(R, n, !1, !1);
    for (let l = 0; l < f; l++)
      this.f.push([p + 3 * f + l, p + 3 * f + (l + 1) % f, p + (l + 1) % f, p + l]), this.mi.push(n), this.smooth.push(!1);
  }
  buildGeometry() {
    const r = this.smooth.map((o, c) => o && this.f[c].length === 4);
    return zo(this.v, this.f, {
      smooth: r,
      matIndices: this.mi,
      surfaceTileM: [10, 10]
    });
  }
}
class b0 {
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
    const o = Tt({ name: "G03_WHITE", linearRgb: [0.83, 0.86, 0.88], roughness: 0.4, metalness: 0, clearcoat: 0.2, backfaceCull: !1 }), c = Tt({ name: "G03_GLAZING", linearRgb: [0.028, 0.1, 0.14], roughness: 0.2, metalness: 0.25, clearcoat: 0.6, backfaceCull: !1 }), s = Tt({ name: "G03_DECK", linearRgb: [0.43, 0.39, 0.3], roughness: 0.58, metalness: 0, backfaceCull: !1 }), n = Tt({ name: "G03_DARK", linearRgb: [0.028, 0.033, 0.04], roughness: 0.58, metalness: 0, backfaceCull: !1 });
    this.g03Mats.push(o, c, s, n), this.mats.G03_WHITE = o, this.mats.G03_GLAZING = c, this.mats.G03_DECK = s, this.mats.G03_DARK = n;
    const f = {
      WHITE: [0.88, 0.89, 0.85],
      ORANGE: [1, 0.31, 0.018],
      DOOR: [0.028, 0.1, 0.14],
      GLASS: [0.028, 0.1, 0.14],
      RUBBER: [0.07, 0.075, 0.065],
      METAL: [0.3, 0.33, 0.32]
    };
    for (const [l, m] of Object.entries(f)) {
      const g = Tt({
        name: `G04_${l}`,
        linearRgb: m,
        roughness: l === "GLASS" ? 0.2 : 0.4,
        metalness: l === "GLASS" ? 0.25 : 0,
        clearcoat: l === "WHITE" ? 0.2 : l === "GLASS" ? 0.6 : 0,
        backfaceCull: !1
      });
      this.boatMats[l] = g, this.mats[`G04_${l}`] = g;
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
    ].forEach((l, m) => {
      const g = Tt({
        name: `G04_AM_${m}`,
        linearRgb: l,
        metalness: m === 3 ? 0.65 : 0,
        roughness: m === 3 || m === 6 || m === 7 ? 0.2 : 0.6,
        clearcoat: m === 6 ? 0.65 : m === 0 ? 0.2 : 0,
        emissiveIntensity: m === 11 ? 3 : 0,
        emissiveRgb: m === 11 ? [1, 0.55, 0.19] : void 0,
        backfaceCull: !1
      });
      this.amMats.push(g), this.mats[g.name] = g;
    }), this.wpMats.push(...this.amMats);
    for (const [l, m] of [
      ["WP_DEEP_BLUE", [0.012, 0.085, 0.28]],
      ["WP_SKY_BLUE", [0.075, 0.48, 0.72]],
      ["WP_JOINT", [0.3, 0.52, 0.62]]
    ]) {
      const g = Tt({ name: l, linearRgb: m, roughness: 0.23, metalness: 0.1, clearcoat: 0.4, backfaceCull: !1 });
      this.wpMats.push(g), this.mats[l] = g;
    }
    for (const [l, m, g] of [
      ["OUT_WHITE", [0.84, 0.87, 0.89], 0],
      ["OUT_DARK", [0.022, 0.028, 0.033], 0.45],
      ["OUT_STEEL", [0.28, 0.32, 0.35], 0.75],
      ["OUT_BRONZE", [0.55, 0.31, 0.09], 0.8],
      ["OUT_RED", [0.19, 0.026, 0.018], 0.15],
      ["OUT_ROPE", [0.34, 0.23, 0.12], 0],
      ["OUT_DECK", [0.12, 0.2, 0.2], 0]
    ]) {
      const x = Tt({ name: l, linearRgb: m, roughness: 0.4, metalness: g, backfaceCull: !1 });
      this.outMats.push(x), this.mats[l] = x;
    }
    for (const [l, m] of [
      ["OUT_NAV_RED", [0.75, 0.012, 8e-3]],
      ["OUT_NAV_GREEN", [0.02, 0.55, 0.08]]
    ]) {
      const g = Tt({ name: l, linearRgb: m, roughness: 0.4, emissiveIntensity: 1.2, emissiveRgb: m, backfaceCull: !1 });
      this.outMats.push(g), this.mats[l] = g;
    }
    const p = Tt({ name: "OUT_FLAG_RED", linearRgb: [0.75, 0.012, 8e-3], roughness: 0.45, backfaceCull: !1 });
    this.outMats.push(p), this.mats.OUT_FLAG_RED = p;
  }
  group(r) {
    let o = this.componentGroups.get(r);
    return o || (o = new W.Group(), o.name = `Component.${r}`, this.root.add(o), this.componentGroups.set(r, o)), o;
  }
  empty(r, o = [0, 0, 0], c = "outfitting", s) {
    const n = new W.Group();
    return n.name = r, n.position.set(o[0], o[1], o[2]), (s ?? this.group(c)).add(n), n;
  }
  emit(r, o, c, s, n = [0, 0, 0], f = 0, R) {
    const p = r.buildGeometry(), l = r.mi[0] ?? 0, { geometry: m, material: g } = c.length === 1 ? { geometry: p, material: c[0] } : p.groups.length === 0 ? { geometry: p, material: c[l] ?? c[0] } : s0(p, c), x = new W.Mesh(m, g);
    return x.name = o, x.position.set(n[0], n[1], n[2]), f !== 0 && (x.rotation.z = f), x.castShadow = !0, x.receiveShadow = !0, (R ?? this.group(s)).add(x), x;
  }
}
const w0 = { stem_root_x: 143, bulb_tip_x: 157, bulb_tip_z: -3.9, bulb_cap_start_x: 150, waterline_half_width: [[-161.8, 14.6], [-157.8, 18.6], [60, 18.6], [85, 17.8], [105, 14], [120, 9], [132, 4.5], [140, 1.2], [143, 0], [161.8, 0]], deck_height: [[-161.8, 13.5], [70, 13.5], [82, 13.5], [90, 23.6], [140.5, 23.6], [161.8, 21.22]], stem_profile: [[143, 0], [143.35, 3], [145, 7], [149, 12], [155, 17], [161.8, 21.22]], crown: [[-161.8, 0], [143, 0], [145, -0.1], [150, -0.65], [157, -3.9]], equator: [[-161.8, -0.3], [-150, -1.2], [-130, -2.8], [-110, -4.16], [110, -4.16], [132, -3.7], [143, -3.4], [150, -3.5], [157, -3.9]], keel: [[-161.8, -0.8], [-153, -1.7], [-140, -3.8], [-120, -6.8], [-100, -8.26], [100, -8.26], [125, -8], [138, -7.8], [150, -7.5], [157, -3.9]], belly_half_width: [[-161.8, 14.6], [-157.8, 18.6], [60, 18.6], [85, 17.8], [105, 14], [120, 9], [132, 5], [140, 3.8], [143, 3.4], [150, 3.3], [157, 0]], floor_half_width: [[-161.8, 0], [-150, 3], [-130, 10], [-110, 14.5], [70, 14.5], [100, 10], [120, 3], [132, 0], [157, 0]], status: "DESIGN_APPROXIMATION_PENDING_VISUAL_REVIEW", source_refs: ["sws-livery-01.jpg", "sws-livery-02.jpg", "sws-livery-03.jpg", "sws-livery-04.jpg", "commons-kochi.jpg"], method: "shared-rail upper side, forefoot, asymmetric bulb, bilge, keel and transom patches" }, x0 = {
  photoHull: w0
}, y0 = [{ id: "BOAT", z: 13.5, aft: -156, front: 83, half_width: 18.3, front_depth: 5, corner: 4 }, { id: "L1", z: 20.4, aft: -157.8, front: 84, half_width: 22.1, front_depth: 6, corner: 6 }, { id: "L2", z: 24.8, aft: -150.5, front: 140.5, half_width: 20, front_depth: 22, corner: 7 }, { id: "L3", z: 28.5, aft: -148.9, front: 136.1, half_width: 19.9, front_depth: 21, corner: 7 }, { id: "L4", z: 32.2, aft: -147.3, front: 131.7, half_width: 19.8, front_depth: 20, corner: 7 }, { id: "L5", z: 35.9, aft: -145.7, front: 127.3, half_width: 19.7, front_depth: 19, corner: 7 }, { id: "L6", z: 39.6, aft: -144, front: 122.9, half_width: 19.6, front_depth: 18, corner: 7 }, { id: "L7", z: 43.2, aft: -143.6, front: 118.5, half_width: 19.5, front_depth: 17, corner: 4 }, { id: "L8", z: 47, aft: 32, front: 114.1, half_width: 18.8, front_depth: 16, corner: 5 }, { id: "L9", z: 50.8, aft: 40, front: 109.7, half_width: 18, front_depth: 15, corner: 5 }, { id: "ROOF", z: 54.6, aft: 46, front: 105.3, half_width: 17.2, front_depth: 14, corner: 5 }], R0 = 0.28, O0 = 2.1, C0 = [["AFT", -200, -92], ["MID", -92, 75], ["FORE", 75, 200]], L0 = { floor: "L4", aft: 102, front: 133.5, half_width: 23.1, front_depth: 9, corner: 3, roof_fraction: 0.5 }, T0 = { x: -61, base: 55.2, shoulder: 67.5, half_length: 10.4, half_width: 6 }, E0 = { black_stop_x: 23, L7_black_start_x: 4.3, L6_outstand: 1.15, L6_outstand_range: [-126, -40], aft_house_start: -116, aft_house_front: -24, funnel_platform: { aft: -84, front: -40, half_width: 11.6, front_depth: 4, corner: 4 }, railing_height: 1.1, railing_post_spacing: 2, bare_end_length: 9.3, fore_join_x: [78, 90] }, Bt = {
  decks: y0,
  slab_thickness: R0,
  balcony_depth: O0,
  regions: C0,
  bridge: L0,
  funnel: T0,
  special: E0
}, S0 = { x_at_dwl: -161.5, dx_dz: 0.29, full_until_x: -150, fade_end_x: -140 }, v0 = { full_width_until_x: 84, vertical_blend: [0, 10] }, P0 = { x_at_z: 140.5, z: 24.8, dx_dz: -1.1812080536912752, wall_setback: 2.1 }, G0 = { pitch: 3.1, window_width: 0.72, window_height: 1.1, window_sill: 0.82, door_width: 0.86, door_height: 2.25, door_sill: 0.1 }, D0 = { top_z: 43.2, bottom_aft: -147.2, top_aft: -143.6, front: 23, corner: 4 }, kt = {
  aft_plane: S0,
  fore_hull: v0,
  front_facade: P0,
  cabins: G0,
  L6_closed: D0
}, I0 = { x_start: -108, x_full_start: -100, x_full_end: 70, x_end: 78, bottom_z: 6.8, top_z: 20.4, top_inset: 4.1 }, N0 = [{ id: "N4_SMALL", z: 4.75, range: [-151, 132], pitch: 3.4, width: 0.78, height: 1.1, radius: 0.28 }, { id: "N3_BOAT", z: 8.9, range: [-99, 73], pitch: 3.5, width: 1.5, height: 1.75, radius: 0.48 }, { id: "N3_AFT", z: 8.9, range: [-148, -112], pitch: 3.5, width: 0.9, height: 1.35, radius: 0.3 }, { id: "N3_FORE", z: 8.9, range: [83, 134], pitch: 3.5, width: 0.85, height: 1.2, radius: 0.28 }, { id: "N1_FORE", z: 17.6, centers: [96, 99, 102, 105, 108], width: 1.65, height: 2.25, radius: 0.3 }, { id: "N2_FORE", z: 12, centers: [85.5, 89, 92.5, 96, 99.5, 103], width: 0.68, height: 1.65, radius: 0.31 }, { id: "N1_AFT", z: 16.9, centers: [-135, -131, -127, -123], width: 0.72, height: 2.85, radius: 0.34 }, { id: "N2_AFT", z: 12, centers: [-136, -132.8, -129.6, -126.4, -123.2, -120], width: 0.86, height: 2.2, radius: 0.4 }, { id: "N1_AFT_GALLERY", z: 17.1, centers: [-146], width: 10, height: 2.55, radius: 0.16 }, { id: "N2_AFT_GALLERY", z: 12, centers: [-148], width: 12, height: 2.5, radius: 0.16 }], z0 = { z_levels: [12.1, 16.8], pitch: 7, width: 1.6, height: 1.8, bar_pitch: 0.22, range: [-98, 69] }, B0 = { corner_segments: 4 }, Lo = {
  slope: I0,
  window_rows: N0,
  vents: z0,
  geometry: B0
}, F0 = [{ id: "BOAT", z: 13.5, aft: -156, front: 83, half_width: 18.3, front_depth: 5, corner: 4 }, { id: "L1", z: 20.4, aft: -157.8, front: 84, half_width: 22.1, front_depth: 6, corner: 6 }, { id: "L2", z: 24.8, aft: -153.3, front: 140.5, half_width: 20, front_depth: 22, corner: 7 }, { id: "L3", z: 28.5, aft: -149.6, front: 136.1, half_width: 19.9, front_depth: 21, corner: 7 }, { id: "L4", z: 32.2, aft: -145.9, front: 131.7, half_width: 19.8, front_depth: 20, corner: 7 }, { id: "L5", z: 35.9, aft: -142.2, front: 127.3, half_width: 19.7, front_depth: 19, corner: 7 }, { id: "L6", z: 39.6, aft: -144, front: 122.9, half_width: 19.6, front_depth: 18, corner: 7 }, { id: "L7", z: 43.2, aft: -139, front: 118.5, half_width: 19.5, front_depth: 17, corner: 7 }, { id: "L8", z: 47, aft: 32, front: 114.1, half_width: 18.8, front_depth: 16, corner: 5 }, { id: "L9", z: 50.8, aft: 40, front: 109.7, half_width: 18, front_depth: 15, corner: 5 }, { id: "ROOF", z: 54.6, aft: 46, front: 105.3, half_width: 17.2, front_depth: 14, corner: 5 }], U0 = {
  decks: F0
}, V0 = [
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
], $0 = [
  [-112, 6],
  [-53, 8],
  [-16, 12],
  [67, 11],
  [137, 9]
], H0 = [
  { d: "M250 32 L462 208 Q309 132 95 474 L168 247 Z", fill: "#138bc6" },
  { d: "M95 474 Q280 124 444 215 Q305 160 95 474", fill: "#1671ad" },
  { d: "M95 474 Q283 199 447 264 Q288 217 95 474", fill: "#58aa4f" },
  { d: "M95 474 Q295 258 456 322 Q299 272 95 474", fill: "#efc23f" },
  { d: "M95 474 Q307 317 460 398 Q326 320 95 474", fill: "#ce3b42" }
];
function qo(t) {
  const c = 12.657601977750309;
  return Fo(
    4096,
    512,
    (s) => {
      if (s.fillStyle = "#f2f5f7", s.fillRect(0, 0, 4096, 512), s.save(), s.translate(4096 / 2, 512), s.scale(c, -21.333333333333332), typeof Path2D < "u") {
        for (const p of V0)
          s.fillStyle = p.fill, s.fill(new Path2D(p.d));
        const R = new Path2D("M1 1 C4 2 2 3 .7 2.3");
        for (const [p, l] of $0) {
          s.save(), s.translate(p, l), s.strokeStyle = "#c43c43", s.lineWidth = 0.16, s.beginPath(), s.ellipse(0, 0, 1.4, 0.8, 0, 0, Math.PI * 2), s.stroke(), s.lineWidth = 0.18;
          for (const m of [0, 120, 240])
            s.save(), s.rotate(m * Math.PI / 180), s.stroke(R), s.restore();
          s.restore();
        }
      }
      const n = '"PingFang SC","STHeiti","Arial Unicode MS",sans-serif', f = (R, p, l, m) => {
        s.save(), s.translate(p, l), s.scale(t === "PORT" ? -1 : 1, -1), s.fillStyle = "#233f54", s.textAlign = "center", s.textBaseline = "alphabetic", s.font = `600 ${m}px ${n}`, s.fillText(R, 0, 0), s.restore();
      };
      f("爱达·魔都号", 124, 21, 1.6), f("ADORA MAGIC CITY", 124, 19.15, 0.78), f("ADORA MAGIC CITY", -123, 10, 0.9), s.restore();
    },
    { clamp: !0 }
  );
}
function W0() {
  return Fo(
    1024,
    1024,
    (t) => {
      if (t.fillStyle = "#f2f5f7", t.fillRect(0, 0, 1024, 1024), t.save(), t.scale(2, 2), typeof Path2D < "u")
        for (const r of H0)
          t.fillStyle = r.fill, t.fill(new Path2D(r.d));
      t.restore();
    },
    { clamp: !0 }
  );
}
function K0(t) {
  const r = qo("STARBOARD"), o = qo("PORT"), c = W0();
  r && t.extraTextures.push(r), o && t.extraTextures.push(o), c && t.extraTextures.push(c);
  const s = Tt({ name: "AMC_HULL_STARBOARD", linearRgb: [1, 1, 1], roughness: 0.38, metalness: 0, clearcoat: 0.2, backfaceCull: !1 });
  r && (s.map = r);
  const n = Tt({ name: "AMC_HULL_PORT", linearRgb: [1, 1, 1], roughness: 0.38, metalness: 0, clearcoat: 0.2, backfaceCull: !1 });
  o && (n.map = o);
  const f = Tt({ name: "MAT_HULL_RED_G02", linearRgb: [0.24, 0.025, 0.018], roughness: 0.62, metalness: 0, backfaceCull: !1 }), R = Tt({ name: "AMC_NONSLIP_DECK", linearRgb: [0.26, 0.34, 0.35], roughness: 0.45, metalness: 0, backfaceCull: !1 }), p = Tt({ name: "AMC_FUNNEL_LOGO", linearRgb: [1, 1, 1], roughness: 0.38, metalness: 0, clearcoat: 0.2, backfaceCull: !1 });
  return c && (p.map = c), t.mats.AMC_HULL_STARBOARD = s, t.mats.AMC_HULL_PORT = n, t.mats.MAT_HULL_RED_G02 = f, t.mats.AMC_NONSLIP_DECK = R, t.mats.AMC_FUNNEL_LOGO = p, { starMat: s, portMat: n, redMat: f, deckMat: R, funnelLogoMat: p };
}
class j0 {
  p = x0.photoHull;
  root = this.p.stem_root_x;
  nose = this.p.bulb_tip_x;
  cap = this.p.bulb_cap_start_x;
  wl = Yt(this.p.waterline_half_width);
  dk = Yt(this.p.deck_height);
  st = Yt(this.p.stem_profile);
  eq = Yt(this.p.equator);
  cr = Yt(this.p.crown);
  kl = Yt(this.p.keel);
  bw = Yt(this.p.belly_half_width);
  fw = Yt(this.p.floor_half_width);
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
    const c = 2 * Gt(2, 13.5, o) + 0.3 * (1 - Gt(-0.8, 2, o));
    return r + c * (1 - Gt(-161.8, -150, r));
  }
  upper(r, o) {
    const c = r > this.root ? this.st(r) : 0, s = this.deck(r), n = c + (s - c) * o;
    let f;
    if (r <= 75)
      f = this.breadth(r);
    else {
      let R = this.root, p = this.p.stem_profile[this.p.stem_profile.length - 1][0];
      for (let I = 0; I < 32; I++) {
        const C = (R + p) * 0.5;
        this.st(C) < n ? R = C : p = C;
      }
      const l = (R + p) * 0.5, m = Math.max(0, Math.min(1, (l - r) / Math.max(1e-6, l - 75))), g = this.root - (this.root - 75) * m, x = Math.max(0, this.breadth(g) / 18.6), E = 1 - 0.45 * Gt(0, 18, n);
      f = 18.6 * x ** E;
    }
    return [this.aftPosition(r, n), f, n];
  }
  section(r) {
    let o = this.eq(r), c, s, n, f;
    if (r >= this.cap) {
      const p = (r - this.cap) / (this.nose - this.cap), l = Math.sqrt(Math.max(0, 1 - p * p)), m = this.eq(this.cap);
      o = m + (this.p.bulb_tip_z - m) * p, c = o + (this.cr(this.cap) - m) * l, s = o + (this.kl(this.cap) - m) * l, n = this.bw(this.cap) * l, f = 0;
    } else
      c = this.cr(r), s = this.kl(r), n = r < -157.8 ? this.breadth(r) : this.bw(r), f = Math.min(n, this.fw(r));
    const R = r <= this.root ? this.breadth(r) : 0;
    return [c, o, s, R, n, f];
  }
  lower(r, o) {
    const [c, s, n, f, R, p] = this.section(r);
    let l, m;
    if (o <= 1) {
      const g = o * (Math.PI / 2), x = Gt(125, this.root, r), E = f + (R - f) * Gt(0, 1, o), I = c + (s - c) * o, C = f + (R - f) * Math.sin(g), z = c + (s - c) * (1 - Math.cos(g));
      l = E * (1 - x) + C * x, m = I * (1 - x) + z * x;
    } else if (o <= 2) {
      const g = (o - 1) * (Math.PI / 2);
      l = p + (R - p) * Math.cos(g), m = s + (n - s) * Math.sin(g);
    } else
      l = p * (3 - o), m = n;
    return [this.aftPosition(r, m), l, m];
  }
}
const mt = new j0(), It = Lo.slope;
function q0(t) {
  return Gt(It.x_start, It.x_full_start, t) * (1 - Gt(It.x_full_end, It.x_end, t));
}
function n0(t, r) {
  return It.top_inset * q0(t) * Math.max(0, Math.min(1, (r - It.bottom_z) / (It.top_z - It.bottom_z)));
}
function ho(t, r) {
  const o = Math.max(1e-4, mt.deck(t));
  return mt.upper(t, Math.min(1, r / o))[1] - n0(t, r);
}
function so(t) {
  return kt.aft_plane.x_at_dwl + kt.aft_plane.dx_dz * t;
}
function X0(t, r) {
  if (r <= 0) return t;
  const o = mt.aftPosition(-161.8, r), c = kt.aft_plane;
  return t + (so(r) - o) * (1 - Gt(c.full_until_x, c.fade_end_x, t));
}
function r0(t, r) {
  const o = kt.fore_hull, c = o.full_width_until_x;
  if (t <= 60 || r <= 0) return 0;
  const s = t > mt.root ? mt.stemZ(t) : 0, n = mt.deck(t) - s, f = n > 1e-7 ? mt.upper(t, (r - s) / n)[1] : 0;
  let R;
  if (t <= c)
    R = 18.6;
  else {
    let p = mt.root, l = mt.p.stem_profile[mt.p.stem_profile.length - 1][0];
    for (let E = 0; E < 25; E++) {
      const I = (p + l) * 0.5;
      mt.stemZ(I) < r ? p = I : l = I;
    }
    const m = (p + l) * 0.5, g = Math.max(0, Math.min(1, (m - t) / (m - c))), x = mt.root - (mt.root - 60) * g;
    R = 18.6 * Math.max(0, mt.breadth(x) / 18.6) ** (1 - 0.45 * Gt(0, 18, r));
  }
  return (R - f) * Gt(o.vertical_blend[0], o.vertical_blend[1], r);
}
function Xo(t, r, o) {
  const c = X0(t, o);
  let s = r;
  return Math.abs(s) > 0.01 && (s += Math.sign(s) * r0(c, o)), [c, s, o];
}
function _t(t, r = 0) {
  const o = t.aft + r, c = t.front - r, s = t.half_width - r, n = Math.max(0.8, t.corner - r), f = Math.max(2, t.front_depth - r), R = [];
  for (let p = 0; p < 9; p++) {
    const l = Math.PI + p * Math.PI / 16;
    R.push([o + n + n * Math.cos(l), -s + n + n * Math.sin(l)]);
  }
  for (let p = 1; p <= 40; p++) R.push([o + n + (c - f - o - n) * p / 40, -s]);
  for (let p = 1; p <= 40; p++) {
    const l = -Math.PI / 2 + Math.PI * p / 40;
    R.push([c - f + f * Math.cos(l), s * Math.sin(l)]);
  }
  for (let p = 1; p <= 40; p++) R.push([c - f + (o + n - c + f) * p / 40, s]);
  for (let p = 1; p < 9; p++) {
    const l = Math.PI / 2 + p * Math.PI / 16;
    R.push([o + n + n * Math.cos(l), s - n + n * Math.sin(l)]);
  }
  if (t.id === "L6") {
    const [p, l] = Bt.special.L6_outstand_range, m = Bt.special.L6_outstand;
    return R.map(([g, x]) => [g, x + Math.sign(x) * m * Gt(0, 1, (g - p) / 6) * Gt(0, 1, (l - g) / 6)]);
  }
  return R;
}
function Eo(t, r, o) {
  const c = [];
  for (let s = 0; s < t.length; s++) {
    const n = t[s], f = t[(s + 1) % t.length], R = f[0] - n[0];
    let p = 0, l = 1;
    if (Math.abs(R) < 1e-8) {
      if (n[0] < r || n[0] > o) continue;
    } else {
      const m = (r - n[0]) / R, g = (o - n[0]) / R;
      p = Math.max(0, Math.min(m, g)), l = Math.min(1, Math.max(m, g));
    }
    l <= p || c.push([[n[0] + p * (f[0] - n[0]), n[1] + p * (f[1] - n[1])], [n[0] + l * (f[0] - n[0]), n[1] + l * (f[1] - n[1])]]);
  }
  return c;
}
function Y0(t) {
  const { starMat: r, portMat: o, redMat: c, deckMat: s, funnelLogoMat: n } = K0(t), f = /* @__PURE__ */ new Map(), R = /* @__PURE__ */ new Set([-161.8, mt.root, mt.cap, mt.nose, 161.8]);
  for (let u = -161.8; u < 100; u += 2) R.add(Number(u.toFixed(6)));
  for (let u = 100; u <= 161.8; u += 0.45) R.add(Number(u.toFixed(6)));
  for (const u of Object.values(mt.p))
    if (Array.isArray(u) && u.length && Array.isArray(u[0]))
      for (const A of u) R.add(A[0]);
  const p = [...R].filter((u) => u >= -161.8 && u <= 161.8).sort((u, A) => u - A), l = p.filter((u) => u <= mt.nose), m = [.../* @__PURE__ */ new Set([...Array.from({ length: 25 }, (u, A) => A / 24), 2 / 13.5])].sort((u, A) => u - A), g = [
    ...Array.from({ length: 17 }, (u, A) => A / 16),
    ...Array.from({ length: 21 }, (u, A) => 1 + A / 20).slice(1),
    ...Array.from({ length: 9 }, (u, A) => 2 + A / 8).slice(1)
  ], x = [], E = [], I = [], C = /* @__PURE__ */ new Map(), z = (u) => {
    let [A, L, T] = u;
    if (T > It.bottom_z && A > It.x_start && A < It.x_end) {
      const X = mt.breadth(A);
      Math.abs(X) > 1e-6 && (L = L * (X - n0(A, T)) / X);
    }
    const [B, V, D] = Xo(A, L, T), F = `${Math.round(B * 1e6)},${Math.round(V * 1e6)},${Math.round(D * 1e6)}`;
    let U = C.get(F);
    return U === void 0 && (U = x.length, x.push([B, V, D]), C.set(F, U)), U;
  }, j = (u, A) => {
    const L = [];
    for (const T of u) L.includes(T) || L.push(T);
    L.length >= 3 && (E.push(L), I.push(A));
  }, H = (u, A, L, T, B, V = !1) => {
    const D = [];
    for (const F of u) {
      const U = [];
      for (const X of A) {
        const [K, Y, tt] = L(F, X);
        U.push(z([K, B * Y, tt]));
      }
      D.push(U);
    }
    for (let F = 0; F < D.length - 1; F++)
      for (let U = 0; U < A.length - 1; U++) {
        const X = [D[F][U], D[F + 1][U], D[F + 1][U + 1], D[F][U + 1]];
        j(V ? X.reverse() : X, T);
      }
    return D;
  }, P = {
    "-1": H(p, m, (u, A) => mt.upper(u, A), 0, -1, !1),
    1: H(p, m, (u, A) => mt.upper(u, A), 0, 1, !0)
  }, e = {
    "-1": H(l, g, (u, A) => mt.lower(u, A), 1, -1, !0),
    1: H(l, g, (u, A) => mt.lower(u, A), 1, 1, !1)
  };
  for (let u = 0; u < p.length - 1; u++)
    j([P[-1][u][m.length - 1], P[-1][u + 1][m.length - 1], P[1][u + 1][m.length - 1], P[1][u][m.length - 1]], 2), p[u] >= mt.root && j([P[-1][u][0], P[1][u][0], P[1][u + 1][0], P[-1][u + 1][0]], 0);
  for (let u = 0; u < l.length - 1; u++)
    l[u] >= mt.root && j([e[-1][u][0], e[-1][u + 1][0], e[1][u + 1][0], e[1][u][0]], 1);
  for (const [u, A] of [[P, 0], [e, 1]])
    for (let L = 0; L < u[-1][0].length - 1; L++) {
      const T = A === 0 ? [u[-1][0][L], u[-1][0][L + 1], u[1][0][L + 1], u[1][0][L]] : [u[-1][0][L], u[1][0][L], u[1][0][L + 1], u[-1][0][L + 1]];
      j(T, A);
    }
  const a = No(x, E), _ = [], M = [], y = [], i = [r, o, c, s];
  for (let u = 0; u < a.length; u++) {
    const A = a[u];
    let L = 0, T = 0;
    for (const pt of A)
      L += x[pt][2], T += x[pt][1];
    L /= A.length, T /= A.length;
    const B = x[A[0]], V = x[A[1]], D = x[A[2]], F = V[0] - B[0], U = V[1] - B[1], X = V[2] - B[2], K = D[0] - B[0], Y = D[1] - B[1], tt = D[2] - B[2], nt = U * tt - X * Y, ft = X * K - F * tt, at = F * Y - U * K, yt = Math.hypot(nt, ft, at) || 1, At = at / yt > 0.8 && L > 12;
    _.push(L < -1e-3 ? 2 : At ? 3 : T < 0 ? 0 : 1), M.push(!At && I[u] !== 2), y.push(A.map((pt) => [(x[pt][0] + 161.8) / 323.6, x[pt][2] / 24]));
  }
  const G = zo(x, a, {
    smooth: M,
    matIndices: _,
    uvs: y
  }), O = new W.Mesh(G, i);
  O.name = "AboveWaterHull", O.castShadow = !0, O.receiveShadow = !0, t.group("hull").add(O);
  const d = Bt.decks, b = Object.fromEntries(d.map((u) => [u.id, u])), h = Bt.slab_thickness, w = Bt.special, S = Bt.bridge, v = b.L5.z + (b.L6.z - b.L5.z) * S.roof_fraction, Z = kt.front_facade, q = (u, A, L, T) => {
    const B = b[A];
    if (!B || A === "BOAT" || A === "L1" || u[0] <= 75) return u;
    const V = B.front - L;
    let D = Z.x_at_z + Z.dx_dz * (u[2] - Z.z) - (T ? Z.wall_setback : L);
    return T && (D -= Z.dx_dz * 0.28), [u[0] + (D - V) * Gt(75, 105, u[0]), u[1], u[2]];
  }, $ = (u, A, L, T = 0, B = !1, V = !0, D = !1) => {
    D ? A.v = A.v.map((U) => Xo(U[0], U[1], U[2])) : V && (A.v = A.v.map((U) => q(U, L, T, B)));
    const F = t.emit(A, `AMC_G03_${u}`, t.g03Mats, "superstructure");
    return f.set(F.name, F), F;
  }, ot = (u, A, L, T, B, V, D, F = 0, U = !1, X = !0, K = !1) => {
    const Y = new N();
    return Y.prism(A, L, T, B), D !== void 0 && Y.mi.length > 1 && (Y.mi[Y.mi.length - 1] = D), $(u, Y, V, F, U, X, K);
  }, J = (u, A, L, T, B, V, D) => {
    for (const [F, U, X] of Bt.regions) {
      const K = zt(zt(A, U, !0), X, !1);
      if (K.length > 2) {
        const Y = new N();
        Y.prism(K, L, T, B);
        const tt = u.split("_")[0];
        if (u.includes("WINDOW") && !u.includes("DARK_WINDOW") && F === "FORE")
          for (let nt = 0; nt < Y.f.length; nt++) {
            const ft = Y.f[nt], at = ft.reduce((At, pt) => At + Y.v[pt][0], 0) / ft.length;
            q([at, 0, L], tt, V, D)[0] > 82 && nt % 3 !== 0 && (Y.mi[nt] = 0);
          }
        $(`${u}_${F}`, Y, tt, V, D, !0);
      }
    }
  }, et = (u, A, L, T, B = !1, V = 2.1) => {
    const D = u.split("_")[0];
    if (["L2", "L3", "L4", "L5", "L5_FORE", "L6_FORWARD", "L7_FORWARD"].includes(u)) {
      ot(`FORM_${u}_WHITE_CORE`, A, L, T, 0, D, void 0, V, !0, !0);
      const X = A.map((pt, rt) => Math.hypot(A[(rt + 1) % A.length][0] - pt[0], A[(rt + 1) % A.length][1] - pt[1])), K = [0];
      for (const pt of X) K.push(K[K.length - 1] + pt);
      const Y = K[K.length - 1], tt = (pt, rt) => {
        const ct = (pt % Y + Y) % Y;
        let Mt = K.findIndex((Wo, bo) => bo < A.length && K[bo + 1] > ct);
        Mt < 0 && (Mt = A.length - 1);
        const Rt = A[Mt], Dt = A[(Mt + 1) % A.length], Ht = X[Mt], Ao = (ct - K[Mt]) / Math.max(1e-6, Ht);
        return [Rt[0] + (Dt[0] - Rt[0]) * Ao + (Dt[1] - Rt[1]) / Ht * rt, Rt[1] + (Dt[1] - Rt[1]) * Ao - (Dt[0] - Rt[0]) / Ht * rt];
      }, nt = kt.cabins, ft = Math.max(1, Math.floor(Y / nt.pitch)), at = Y / ft, yt = b[D], At = yt.half_width - 2.1;
      for (const [pt, rt, ct, Mt, Rt] of [
        ["WINDOW", 0.32, nt.window_width, nt.window_height, nt.window_sill],
        ["DOOR", 1.75, nt.door_width, nt.door_height, nt.door_sill]
      ]) {
        const Dt = new N();
        let Ht = yt.aft + yt.corner + w.bare_end_length;
        (D === "L6" || D === "L7") && (Ht = Math.max(Ht, w.black_stop_x));
        const Ao = Math.min(...A.map((Nt) => Nt[0])), Wo = Math.max(...A.map((Nt) => Nt[0]));
        Ht = Math.max(Ht, Ao);
        const bo = Math.min(85, Wo);
        for (let Nt = Ht; Nt + 2.7 <= bo; Nt += 3.1) {
          const oo = Nt + (pt === "WINDOW" ? 0.28 : 1.72);
          for (const Wt of [-1, 1]) {
            const Ko = Math.min(Wt * (At + 0.045), Wt * (At + 0.095)), jo = Math.max(Wt * (At + 0.045), Wt * (At + 0.095));
            Dt.prism([[oo, Ko], [oo + ct, Ko], [oo + ct, jo], [oo, jo]], L + Rt, Math.min(L + Rt + Mt, T - 0.18), 1);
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
    const U = _t(A, V), X = _t(A, V + 0.11), K = U.length, Y = new N(), tt = U.map((rt, ct) => {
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
    Y.v = At, Y.f = pt, Y.mi = at, Y.smooth = pt.map(() => !1), $(u, Y, A.id, V, !1, !0);
  }, st = (u, A, L, T, B = 0) => {
    const V = new W.Vector3(...A), D = new W.Vector3(...L), F = D.clone().sub(V);
    if (F.lengthSq() < 1e-12) return;
    F.normalize();
    const U = new W.Vector3().crossVectors(F, Math.abs(F.z) < 0.9 ? new W.Vector3(0, 0, 1) : new W.Vector3(1, 0, 0)).normalize().multiplyScalar(T), X = new W.Vector3().crossVectors(F, U).normalize().multiplyScalar(T), K = u.v.length;
    for (const Y of [V, D])
      for (const tt of [Y.clone().add(U).add(X), Y.clone().sub(U).add(X), Y.clone().sub(U).sub(X), Y.clone().add(U).sub(X)])
        u.v.push([tt.x, tt.y, tt.z]);
    for (const Y of [[3, 2, 1, 0], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]])
      u.f.push(Y.map((tt) => K + tt)), u.mi.push(B), u.smooth.push(!1);
  }, wt = (u, A, L, T = -1e9, B = 1e9, V) => {
    const D = new N(), F = w.railing_height;
    for (const [U, X] of Eo(_t(A, 0.15), T, B)) {
      let K = [[U, X]];
      if (V && U[1] < -13.8 && X[1] < -13.8) {
        const [Y, tt] = V, nt = Math.min(U[0], X[0]), ft = Math.max(U[0], X[0]);
        if (nt < tt && ft > Y) {
          K = [];
          const at = X[0] - U[0] || 1;
          nt < Y && K.push([U, [Y, U[1] + (Y - U[0]) / at * (X[1] - U[1])]]), ft > tt && K.push([[tt, U[1] + (tt - U[0]) / at * (X[1] - U[1])], X]);
        }
      }
      for (const [Y, tt] of K) {
        for (const ft of [0.38, 0.73, F]) st(D, [Y[0], Y[1], L + ft], [tt[0], tt[1], L + ft], 0.035);
        const nt = Math.max(1, Math.ceil(Math.hypot(tt[0] - Y[0], tt[1] - Y[1]) / w.railing_post_spacing));
        for (let ft = 0; ft < nt; ft++) {
          const at = Y[0] + ft / nt * (tt[0] - Y[0]), yt = Y[1] + ft / nt * (tt[1] - Y[1]);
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
    let U = Math.max(A.aft + A.corner + w.bare_end_length, B);
    const X = Math.min(85, A.front - A.front_depth - w.bare_end_length);
    for (; U < X; ) {
      for (const K of [-1, 1]) {
        const Y = Math.min(K * (D - F), K * (D - 0.22)), tt = Math.max(K * (D - F), K * (D - 0.22));
        V.prism([[U, Y], [U + 0.1, Y], [U + 0.1, tt], [U, tt]], L, T, 0);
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
    const u = U0.decks.find((L) => L.id === "BOAT"), A = new N();
    A.prism(_t(u), 13.5, 13.78, 0), A.mi.length > 1 && (A.mi[A.mi.length - 1] = 2), A.v = A.v.map(([L, T, B]) => [L, L > It.x_start && L < It.x_end ? T * (ho(L, B) - 0.12) / 18.3 : T, B]), $("BOAT_DECK", A, "BOAT", 0, !1, !1, !0);
  }
  const bt = kt.L6_closed, Q = { ...b.L6, aft: bt.bottom_aft, corner: bt.corner }, ht = { ...b.L7, aft: bt.top_aft, corner: bt.corner };
  for (let u = 0; u < d.length; u++) {
    const A = d[u], L = A.z, T = A.id, B = u + 1 < d.length ? d[u + 1].z : L;
    if (T !== "BOAT") {
      if (T === "L6")
        ot("L6_DECK", _t(Q), L, L + h, 0, "L6", 2, 0, !1, !0);
      else if (T === "L7")
        ot("L7_DECK", _t(ht), L, L + h, 0, "L7", 2, 0, !1, !0);
      else {
        let V = _t(A);
        T === "L5" && (V = zt(V, S.aft, !1)), ot(`${T}_DECK`, V, L, L + h, 0, T, 2, 0, !1, !0);
      }
      if (T === "L1")
        lt(`${T}_SILL`, A, L + h, L + 0.7, 0, 0.25), lt(`${T}_ENCLOSED_GLAZING`, A, L + 0.7, B - 0.55, 1, 0.25), lt(`${T}_HEADER`, A, B - 0.55, B - h, 0, 0.25), ot(`${T}_OVERHANG_ROOF`, _t(A), B - h, B, 0, T, void 0, 0, !1, !1), ut(T, A, L + 0.7, B - 0.55);
      else if (T === "ROOF")
        wt(`${T}_WHITE_RAIL`, A, L + h);
      else if (T === "L2" || T === "L3" || T === "L4" || T === "L5")
        T === "L2" && ot("L2_FORECASTLE_CONNECTOR", zt(_t(A), 90, !0), 23.6, L, 0, T, void 0, 0, !1, !1), T === "L4" || T === "L5" ? (et(T, zt(_t(A, 2.1), S.aft, !1), L + h, B, !1, 2.1), lt(`${T}_BALUSTRADE`, A, L + h, L + h + 1.12, 1, 0.08, -1e9, S.aft), T === "L5" && (et(`${T}_FORE`, zt(_t(A, 2.1), S.aft, !0), v, B, !1, 2.1), lt(`${T}_FORE_BALUSTRADE`, A, v, v + 1.12, 0, 0.08, S.aft, 1e9))) : (et(T, _t(A, 2.1), L + h, B, !1, 2.1), lt(`${T}_BALUSTRADE`, A, L + h, L + h + 1.12, 1, 0.08)), gt(T, A, L + h, B - 0.1);
      else if (T === "L6") {
        const V = w.black_stop_x;
        et("L6_FORWARD", zt(_t(A, 2.1), V, !0), L + h, B, !1, 2.1), lt(`${T}_FORWARD_BALUSTRADE`, A, L + h, L + h + 1.12, 1, 0.08, V), gt(T, A, L + h, B - 0.1, V);
      } else if (T === "L7") {
        const V = w.L7_black_start_x, D = w.black_stop_x;
        et("L7_CLOSED", zt(zt(_t(A, 0.5), V, !0), D, !1), L + h, B, !0, 0.5), et("L7_FORWARD", zt(_t(A, 2.1), D, !0), L + h, B, !1, 2.1), lt(`${T}_FORWARD_BALUSTRADE`, A, L + h, L + h + 1.12, 1, 0.08, D), gt(T, A, L + h, B - 0.1, D);
      } else T === "L8" ? et(T, _t(A, 0.65), L + h, B, !0, 0.65) : T === "L9" && (et(T, _t(A, 1.5), L + h, B, !1, 1.5), wt(`${T}_WHITE_RAIL`, A, L + h));
    }
  }
  {
    const [u, A] = w.fore_join_x, L = b.L2.z - 0.05, T = b.L2.half_width, B = Array.from({ length: 49 }, (D, F) => u + (A - u) * F / 48), V = new N();
    for (const D of B) {
      const [, F, U] = mt.upper(D, 1), X = U < 24.79 ? r0(D, U) : 0;
      V.v.push([D, -(F + X), U], [D, F + X, U], [D, T, L], [D, -T, L]);
    }
    for (let D = 0; D < B.length - 1; D++)
      for (let F = 0; F < 4; F++)
        V.f.push([4 * D + F, 4 * D + (F + 1) % 4, 4 * (D + 1) + (F + 1) % 4, 4 * (D + 1) + F]), V.mi.push(0), V.smooth.push(!1);
    V.f.push([3, 2, 1, 0], [0, 1, 2, 3].map((D) => 4 * (B.length - 1) + D)), V.mi.push(0, 0), V.smooth.push(!1, !1), $("L1_FORE_JOIN", V, "L1", 0, !1, !1);
  }
  {
    const u = zt(_t(Q), bt.front, !1), A = zt(_t(ht), bt.front, !1), L = (F, U = 160) => {
      const X = F.map((tt, nt) => Math.hypot(F[(nt + 1) % F.length][0] - tt[0], F[(nt + 1) % F.length][1] - tt[1])), K = [0];
      for (const tt of X) K.push(K[K.length - 1] + tt);
      const Y = K[K.length - 1];
      return Array.from({ length: U }, (tt, nt) => {
        const ft = Y * nt / U;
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
      const Y = new N();
      Y.loft([V(U).map(([tt, nt]) => [tt, nt, U]), V(X).map(([tt, nt]) => [tt, nt, X])], K, !0, !1), $(F, Y, "L6", 0, !1, !1);
    }
    const D = new N();
    for (const [F, U] of Eo(_t(ht), -1e9, 4.3)) {
      for (const K of [0.38, 0.73, 1.1]) st(D, [F[0], F[1], 43.48 + K], [U[0], U[1], 43.48 + K], 0.035);
      const X = Math.max(1, Math.ceil(Math.hypot(U[0] - F[0], U[1] - F[1]) / 2));
      for (let K = 0; K < X; K++) {
        const Y = F[0] + K / X * (U[0] - F[0]), tt = F[1] + K / X * (U[1] - F[1]);
        st(D, [Y, tt, 43.48], [Y, tt, 43.48 + 1.1], 0.045);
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
  const xt = { id: "L7", z: b.L7.z, aft: w.aft_house_start, front: w.aft_house_front, half_width: 14.4, front_depth: 5, corner: 5 }, Lt = b.L7.z, Ot = b.L8.z, vt = b.L9.z;
  et("AFT_HOUSE_L7", _t(xt), Lt + h, Ot - h, !1, 0);
  const Ut = { ...xt, aft: xt.aft - 6, half_width: 15.8, front: xt.front + 2 };
  ot("AFT_HOUSE_L7_EAVE", _t(Ut), Ot - h, Ot, 0, "L7", void 0, 0, !1, !1);
  {
    const u = new N();
    for (const A of [xt.aft - 4, xt.aft + 9])
      for (const L of [-12.8, 12.8]) st(u, [A, L, Lt + h], [A, L, Ot - h], 0.16);
    $("AFT_CANOPY_COLUMNS", u, "L7", 0, !1, !1);
  }
  const Vt = { ...xt, aft: xt.aft + 5, front: xt.front - 5, half_width: 13.6 };
  et("AFT_HOUSE_L8", _t(Vt), Ot, vt - h, !1, 0), ot("AFT_HOUSE_L8_ROOF", _t({ ...Vt, half_width: 14.4 }), vt - h, vt, 0, "L8", void 0, 0, !1, !1), wt("AFT_L8_WHITE_RAIL", Ut, Ot), wt("AFT_L9_WHITE_RAIL", { ...Vt, half_width: 14.4 }, vt, -1e9, 1e9, [-44, -42]);
  const qt = w.funnel_platform, $t = { id: "LOCAL_L9", z: vt, aft: qt.aft, front: qt.front, half_width: qt.half_width, front_depth: qt.front_depth, corner: qt.corner }, Et = Bt.funnel;
  et("FUNNEL_PLATFORM_HOUSE", _t($t), vt, Et.base - h, !1, 0);
  const ao = { ...$t, half_width: $t.half_width + 0.8, aft: $t.aft - 0.8, front: $t.front + 0.8 };
  ot("FUNNEL_PLATFORM_ROOF", _t(ao), Et.base - h, Et.base, 0, "LOCAL_L9", void 0, 0, !1, !1), wt("FUNNEL_PLATFORM_WHITE_RAIL", ao, Et.base);
  const Xt = b[S.floor].z, mo = { id: "BRIDGE", z: Xt, aft: S.aft, front: S.front, half_width: S.half_width, front_depth: S.front_depth, corner: S.corner };
  ot("BRIDGE_WING_FLOOR", _t(mo), Xt, Xt + 0.36, 0, "L4", void 0, 0, !1, !1);
  {
    const u = _t(mo, 0.65), A = _t(mo), L = u.length, T = new N();
    T.loft([u.map(([V, D]) => [V, D, Xt + 0.36]), A.map(([V, D]) => [V, D, v - 0.45])], 1, !0, !1), $("BRIDGE_GLAZING", T, "L4", 0, !1, !1), ot("BRIDGE_EAVE", _t({ ...mo, front: S.front + 0.55, half_width: S.half_width + 0.45 }), v - 0.45, v, 0, "L4", void 0, 0, !1, !1);
    const B = new N();
    for (let V = 0; V < L; V++) {
      const D = (V + 1) % L, F = Math.hypot(u[D][0] - u[V][0], u[D][1] - u[V][1]);
      if (F < 0.2) continue;
      const U = Math.min(0.12 / F, 0.4), X = u[V], K = [X[0] + U * (u[D][0] - X[0]), X[1] + U * (u[D][1] - X[1])], Y = A[V], tt = [Y[0] + U * (A[D][0] - Y[0]), Y[1] + U * (A[D][1] - Y[1])], nt = B.v.length;
      for (const [ft, at] of [[Xt + 0.36, [X, K]], [v - 0.45, [Y, tt]]]) {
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
      const Y = L.v[X[0]], tt = L.v[X[1]], nt = L.v[X[2]], ft = [tt[0] - Y[0], tt[1] - Y[1], tt[2] - Y[2]], at = [nt[0] - Y[0], nt[1] - Y[1], nt[2] - Y[2]], yt = ft[1] * at[2] - ft[2] * at[1], At = ft[2] * at[0] - ft[0] * at[2], pt = ft[0] * at[1] - ft[1] * at[0], rt = Math.hypot(yt, At, pt) || 1, ct = Math.abs(At / rt), Mt = Math.abs(pt / rt);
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
  const f0 = new W.MeshStandardMaterial({
    name: "AMC_STERN_LABEL.mat",
    color: 16777215,
    transparent: !0,
    alphaTest: 0.2,
    roughness: 0.5,
    polygonOffset: !0,
    polygonOffsetFactor: -2,
    side: W.DoubleSide,
    ...Mo ? { map: Mo } : { opacity: 0 }
  }), go = new W.Mesh(new W.PlaneGeometry(11.5, 4.4), f0);
  go.name = "AMC_LABEL_STERN_GROUP";
  const Vo = 9.55, l0 = so(Vo) - 0.06;
  go.position.set(l0, 0, Vo);
  const $o = new W.Vector3(-1, 0, kt.aft_plane.dx_dz).normalize(), Ho = new W.Vector3(0, -1, 0), h0 = new W.Vector3().crossVectors($o, Ho).normalize();
  return go.quaternion.setFromRotationMatrix(new W.Matrix4().makeBasis(Ho, h0, $o)), t.group("hull").add(go), { hullMesh: O, boatWalls: Ct, surfaceMeshes: f };
}
const Z0 = { length: 13.35, beam: 6.4, height: 7.2, keel_z: 11.7, stations: [[-6.675, 0.58, 0.55, 1.65, 3.32], [-6.1, 0.82, 0.22, 1.68, 3.88], [-4.9, 0.97, 0.06, 1.7, 4.02], [-3, 1, 0, 1.7, 4.05], [0, 1, 0, 1.7, 4.05], [2.6, 0.97, 0.08, 1.72, 4.02], [4.4, 0.82, 0.3, 1.82, 3.78], [5.7, 0.49, 0.65, 1.97, 3.13], [6.5, 0.16, 1.17, 2.12, 2.42], [6.675, 0.025, 1.83, 2.17, 2.21]], door_centers_x: [-3, 1.2], door_width: 1.65, lifting_x: [-4.5, 4.3], station_reference_height: 4.05, minimum_side_clearance: 0.25, support_inboard_fraction: 0.42 }, J0 = { root_y: 17.7, cable_radius: 0.027 }, Q0 = [{ id: "B01", x: 65, variant: "FORE", heading: "+X", host: "AMC-G03-BOAT_DECK", roof: "AMC-G03-L1_DECK" }, { id: "B02", x: 49, variant: "STANDARD", heading: "+X", host: "AMC-G03-BOAT_DECK", roof: "AMC-G03-L1_DECK" }, { id: "B03", x: 33, variant: "STANDARD", heading: "+X", host: "AMC-G03-BOAT_DECK", roof: "AMC-G03-L1_DECK" }, { id: "B04", x: 3, variant: "STANDARD", heading: "+X", host: "AMC-G03-BOAT_DECK", roof: "AMC-G03-L1_DECK" }, { id: "B05", x: -13, variant: "STANDARD", heading: "+X", host: "AMC-G03-BOAT_DECK", roof: "AMC-G03-L1_DECK" }, { id: "B06", x: -29, variant: "STANDARD", heading: "+X", host: "AMC-G03-BOAT_DECK", roof: "AMC-G03-L1_DECK" }, { id: "B07", x: -45, variant: "STANDARD", heading: "+X", host: "AMC-G03-BOAT_DECK", roof: "AMC-G03-L1_DECK" }, { id: "B08", x: -61, variant: "STANDARD", heading: "+X", host: "AMC-G03-BOAT_DECK", roof: "AMC-G03-L1_DECK" }, { id: "B09", x: -77, variant: "STANDARD", heading: "+X", host: "AMC-G03-BOAT_DECK", roof: "AMC-G03-L1_DECK" }, { id: "B10", x: -93, variant: "AFT", heading: "+X", host: "AMC-G03-BOAT_DECK", roof: "AMC-G03-L1_DECK" }], k0 = { x: 17, length: 6.2, beam: 2.4, keel_z: 15.3 }, lo = {
  boat: Z0,
  davit: J0,
  slots: Q0,
  rescue: k0
};
function wo(t, r, o, c, s) {
  const n = [], f = Lo.geometry.corner_segments;
  for (const [R, p, l] of [
    [t + o / 2 - s, r + c / 2 - s, 0],
    [t - o / 2 + s, r + c / 2 - s, 90],
    [t - o / 2 + s, r - c / 2 + s, 180],
    [t + o / 2 - s, r - c / 2 + s, 270]
  ])
    for (let m = 0; m <= f; m++) {
      const g = W.MathUtils.degToRad(l + m * 90 / f);
      n.push([R + s * Math.cos(g), p + s * Math.sin(g)]);
    }
  return n;
}
function xo(t, r, o, c) {
  const s = o.length, n = t.length;
  t.push(...o, ...c), r.push(Array.from({ length: s }, (f, R) => n + s - 1 - R)), r.push(Array.from({ length: s }, (f, R) => n + s + R));
  for (let f = 0; f < s; f++) r.push([n + f, n + (f + 1) % s, n + s + (f + 1) % s, n + s + f]);
}
function te(t, r) {
  const o = [r.hullMesh, ...r.boatWalls.map((C) => C.mesh)], c = new Map(o.map((C) => [C.name, Uo(C)])), s = /* @__PURE__ */ new Map();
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
      for (let j = C.range[0]; j <= C.range[1] + 1e-6; j += C.pitch) z.push(j);
    for (const j of z) n.push([C.id, j, C.z, C.width, C.height, C.radius, !1]);
  }
  const f = [
    ...lo.slots.flatMap((C) => lo.boat.lifting_x.map((z) => C.x + z)),
    lo.rescue.x - 2,
    lo.rescue.x + 2
  ], R = Lo.vents;
  for (let C = R.range[0]; C <= R.range[1] + 1e-6; C += R.pitch)
    for (const z of R.z_levels)
      z < 13.5 && f.some((j) => Math.abs(C - j) < R.width / 2 + 0.35) || n.push(["GRILLE", C, z, R.width, R.height, 0.13, !0]);
  const p = /* @__PURE__ */ new Map(), l = /* @__PURE__ */ new Map(), m = /* @__PURE__ */ new Map([
    [-1, new N()],
    [1, new N()]
  ]), g = (C, z) => {
    let j = C.get(z);
    return j || (j = new N(), C.set(z, j)), j;
  };
  for (const C of [-1, 1]) {
    const z = new W.Vector3(0, -C, 0);
    for (const [j, H, P, e, a, _, M] of n) {
      let y;
      if (P + a / 2 < 13.5 || H > 81 ? y = r.hullMesh : y = r.boatWalls.find((et) => {
        const [lt, st] = s.get(et.name);
        return H >= lt && H <= st;
      })?.mesh, !y) continue;
      const i = c.get(y.name), G = (J, et) => i.raycast(new W.Vector3(J, C * 40, et), z, 40);
      if (!G(H, P)) continue;
      const O = wo(H, P, e, a, _), d = wo(H, P, e + 0.14, a + 0.14, _ + 0.07), b = O.map(([J, et]) => G(J, et)), h = d.map(([J, et]) => G(J, et));
      if (b.some((J) => !J) || h.some((J) => !J)) continue;
      const w = b, S = h, v = (J, et) => [J.x, J.y + C * et, J.z], Z = g(p, `${j}_${C}`);
      for (xo(Z.v, Z.f, w.map((J) => v(J, 0.012)), w.map((J) => v(J, -0.02))); Z.mi.length < Z.f.length; )
        Z.mi.push(0), Z.smooth.push(!1);
      const q = g(l, `${j}_${C}`), $ = O.length, ot = q.v.length;
      for (const [J, et] of [[S, 0.045], [w, 0.045], [S, -0.02], [w, -0.02]])
        for (const lt of J) q.v.push(v(lt, et));
      for (let J = 0; J < $; J++) {
        const et = (J + 1) % $;
        for (const lt of [[J, et, $ + et, $ + J], [2 * $ + J, 3 * $ + J, 3 * $ + et, 2 * $ + et], [J, 2 * $ + J, 2 * $ + et, et], [$ + J, $ + et, 3 * $ + et, 3 * $ + J]])
          q.f.push(lt.map((st) => ot + st)), q.mi.push(0), q.smooth.push(!1);
      }
      if (M) {
        const J = m.get(C);
        for (let et = H - e / 2 + 0.16; et < H + e / 2 - 0.1; et += R.bar_pitch) {
          const lt = [G(et - 0.035, P - a / 2 + 0.12), G(et + 0.035, P - a / 2 + 0.12), G(et + 0.035, P + a / 2 - 0.12), G(et - 0.035, P + a / 2 - 0.12)];
          if (lt.every(Boolean)) {
            const st = lt;
            for (xo(J.v, J.f, st.map((wt) => v(wt, 0.035)), st.map((wt) => v(wt, -0.01))); J.mi.length < J.f.length; )
              J.mi.push(0), J.smooth.push(!1);
          }
        }
      }
      if (j.includes("GALLERY")) {
        const J = m.get(C), et = P - a / 2, lt = [];
        for (const st of [0.4, 0.78, 1.1]) lt.push([H - e / 2 + 0.08, et + st, e - 0.16, 0.055]);
        for (let st = 0; st < 8; st++) lt.push([H - e / 2 + 0.12 + st * (e - 0.24) / 7, et + 0.12, 0.055, 1.02]);
        for (const [st, wt, ut, gt] of lt) {
          const Ct = [G(st, wt), G(st + ut, wt), G(st + ut, wt + gt), G(st, wt + gt)];
          if (Ct.every(Boolean)) {
            const bt = Ct;
            for (xo(J.v, J.f, bt.map((Q) => v(Q, 0.03)), bt.map((Q) => v(Q, -0.01))); J.mi.length < J.f.length; )
              J.mi.push(0), J.smooth.push(!1);
          }
        }
      }
    }
  }
  const x = c.get(r.hullMesh.name), E = g(p, "TRANSOM_0"), I = g(l, "TRANSOM_0");
  for (const C of [5, 9])
    for (const z of [-11, -7, -3, 3, 7, 11]) {
      const j = (O, d) => x.raycast(new W.Vector3(-180, O, d), new W.Vector3(1, 0, 0), 40), H = wo(z, C, 2, 1.1, 0.22), P = wo(z, C, 2.14, 1.24, 0.29), e = H.map(([O, d]) => j(O, d)), a = P.map(([O, d]) => j(O, d));
      if (e.some((O) => !O) || a.some((O) => !O)) continue;
      const _ = e, M = a, y = (O, d) => [O.x - d, O.y, O.z];
      for (xo(E.v, E.f, _.map((O) => y(O, 0.012)), _.map((O) => y(O, -0.02))); E.mi.length < E.f.length; )
        E.mi.push(0), E.smooth.push(!1);
      const i = H.length, G = I.v.length;
      for (const [O, d] of [[M, 0.04], [_, 0.04], [M, -0.02], [_, -0.02]])
        for (const b of O) I.v.push(y(b, d));
      for (let O = 0; O < i; O++) {
        const d = (O + 1) % i;
        for (const b of [[O, d, i + d, i + O], [2 * i + O, 3 * i + O, 3 * i + d, 2 * i + d], [O, 2 * i + O, 2 * i + d, d], [i + O, i + d, 3 * i + d, 3 * i + O]])
          I.f.push(b.map((h) => G + h)), I.mi.push(0), I.smooth.push(!1);
      }
    }
  for (const [C, z] of p.entries())
    z.v.length && t.emit(z, `AMC_G04_${C}_GLAZING`, [t.boatMats.GLASS], "hull");
  for (const [C, z] of l.entries())
    z.v.length && t.emit(z, `AMC_G04_${C}_FRAMES`, [t.mats.G03_WHITE], "hull");
  for (const [C, z] of m.entries())
    z.v.length && t.emit(z, `AMC_G04_VERTICAL_GRILLES_${C}`, [t.mats.G03_WHITE], "hull");
}
const to = lo, uo = to.boat.stations, To = uo.map((t) => t[0]), oe = po(To, uo.map((t) => t[1])), ee = po(To, uo.map((t) => t[2])), se = po(To, uo.map((t) => t[3])), ne = po(To, uo.map((t) => t[4]));
function Jt(t) {
  return [oe(t), ee(t), se(t), ne(t)];
}
function a0(t, r) {
  const [o, , c, s] = Jt(t), n = Math.max(1e-4, s - c);
  return to.boat.beam / 2 * o * 0.97 * Math.sqrt(Math.max(0, 1 - Math.abs((r - c) / n) ** 5));
}
function Yo(t, r) {
  const o = (P, e, a, _) => {
    const M = [];
    for (let y = 0; y < P.length; y++) {
      const i = P[y], G = P[(y + 1) % P.length], O = _ ? i[e] >= a : i[e] <= a, d = _ ? G[e] >= a : G[e] <= a;
      if (O && M.push(i), O !== d) {
        const b = (a - i[e]) / (G[e] - i[e]);
        M.push([i[0] + b * (G[0] - i[0]), i[1] + b * (G[1] - i[1])]);
      }
    }
    return M;
  }, c = [], s = [], n = /* @__PURE__ */ new Map(), f = /* @__PURE__ */ new Map(), R = (P) => {
    const e = `${Math.round(P[0] * 1e6)},${Math.round(P[1] * 1e6)}`;
    let a = n.get(e);
    return a === void 0 && (a = c.length, c.push(P), n.set(e, a)), a;
  }, p = Math.min(...t.map((P) => P[0])), l = Math.max(...t.map((P) => P[0])), m = Math.min(...t.map((P) => P[1])), g = Math.max(...t.map((P) => P[1])), x = Math.max(1, Math.ceil((l - p) / 0.18)), E = Math.max(1, Math.ceil((g - m) / 0.18));
  for (let P = 0; P < x; P++)
    for (let e = 0; e < E; e++) {
      let a = t.slice();
      for (const [y, i, G] of [
        [0, p + (l - p) * P / x, !0],
        [0, p + (l - p) * (P + 1) / x, !1],
        [1, m + (g - m) * e / E, !0],
        [1, m + (g - m) * (e + 1) / E, !1]
      ])
        a.length && (a = o(a, y, i, G));
      const _ = [];
      for (const y of a) {
        const i = R(y);
        (!_.length || i !== _[_.length - 1]) && _.push(i);
      }
      if (_.length > 1 && _[0] === _[_.length - 1] && _.pop(), _.length < 3) continue;
      let M = 0;
      for (let y = 0; y < _.length; y++) {
        const i = c[_[y]], G = c[_[(y + 1) % _.length]];
        M += i[0] * G[1] - G[0] * i[1];
      }
      if (!(Math.abs(M) < 1e-8)) {
        s.push(_);
        for (let y = 0; y < _.length; y++) {
          const i = _[y], G = _[(y + 1) % _.length], O = i < G ? `${i}|${G}` : `${G}|${i}`;
          f.set(O, (f.get(O) ?? 0) + 1);
        }
      }
    }
  const I = [...new Set(s.flat())].sort((P, e) => P - e), C = new Map(I.map((P, e) => [P, e])), z = I.length, j = to.boat.height / to.boat.station_reference_height, H = new N();
  for (const P of [0.035, 0.07])
    for (const e of I) {
      const [a, _] = c[e];
      H.v.push([a, r * (a0(a, _) + P), _ * j]);
    }
  for (const P of s)
    H.f.push(P.map((e) => C.get(e)).reverse()), H.f.push(P.map((e) => z + C.get(e))), H.mi.push(0, 0), H.smooth.push(!0, !0);
  for (const [P, e] of f.entries()) {
    if (e !== 1) continue;
    const [a, _] = P.split("|").map(Number);
    H.f.push([C.get(a), C.get(_), z + C.get(_), z + C.get(a)]), H.mi.push(0), H.smooth.push(!0);
  }
  return H.buildGeometry();
}
function re(t) {
  const r = to.boat, o = 36, c = 16, s = r.length, n = r.beam / 2, f = r.height / r.station_reference_height, R = Array.from({ length: o }, (h, w) => -s / 2 + s * w / (o - 1)), p = new N(), l = new N(), m = [], g = [];
  for (const h of R) {
    const [w, S, v, Z] = Jt(h);
    m.push(Array.from({ length: c + 1 }, (q, $) => [h, n * w * Math.cos(Math.PI * $ / c), (v - (v - S) * Math.sin(Math.PI * $ / c) ** 0.7) * f])), g.push(Array.from({ length: c + 1 }, (q, $) => [h, n * w * 0.97 * Math.cos(Math.PI * $ / c), (v + (Z - v) * Math.sin(Math.PI * $ / c) ** 0.4) * f]));
  }
  p.loft(m, 0, !0, !0), l.loft(g, 0, !0, !0);
  const x = new N();
  for (const h of [-1, 1]) {
    const w = R.map((S) => {
      const [v, , Z] = Jt(S);
      return Array.from({ length: 6 }, (q, $) => [S, h * n * v + 0.065 * Math.cos($ * Math.PI / 3), (Z + 0.065 * Math.sin($ * Math.PI / 3)) * f]);
    });
    x.loft(w, 0, !0, !0);
  }
  const E = new N();
  E.box([(-s / 2 - 0.055 + -s / 2 - 0.012) / 2, 0, 0.94 * f], [0.043, 2.44, 0.2 * f], 0);
  const I = new N();
  for (const h of [-1, 1]) {
    for (const w of r.door_centers_x) {
      const S = h * (a0(w + 0.55, 2.7) + 0.1);
      I.rod([w + 0.55, S, 2.6 * f], [w + 0.55, S, 2.85 * f], 0.045, 0, void 0, 6);
    }
    for (let w = 0; w < 15; w++) {
      const S = -5.7 + w * 0.73, v = Array.from({ length: 7 }, (Z, q) => {
        const $ = S + q * 0.68 / 6, [ot, , J] = Jt($);
        return [$, h * (n * ot + 0.035), (J - 0.07 - 0.23 * Math.sin(Math.PI * q / 6)) * f];
      });
      for (let Z = 0; Z < v.length - 1; Z++) I.rod(v[Z], v[Z + 1], 0.022, 0, void 0, 5);
    }
  }
  for (const h of r.lifting_x) {
    const [, , , w] = Jt(h);
    I.box([h, 0, (w + 0.015) * f], [0.32, 0.36, 0.21 * f], 0);
  }
  const C = [
    { name: "HULL", geo: p.buildGeometry(), mat: t.boatMats.WHITE },
    { name: "CANOPY", geo: l.buildGeometry(), mat: t.boatMats.ORANGE },
    { name: "RUB_RAIL", geo: x.buildGeometry(), mat: t.boatMats.RUBBER },
    { name: "FWD_WIN", geo: E.buildGeometry(), mat: t.boatMats.GLASS },
    { name: "METAL", geo: I.buildGeometry(), mat: t.boatMats.METAL }
  ];
  for (const h of [-1, 1]) {
    const w = h > 0 ? "P" : "S", S = r.door_width / 2;
    for (let Z = 0; Z < r.door_centers_x.length; Z++) {
      const q = r.door_centers_x[Z], $ = [[q - S, 1.91], [q + S, 1.91], [q + S, 3.65], [q + S - 0.13, 3.79], [q - S + 0.13, 3.79], [q - S, 3.65]];
      C.push({ name: `${w}_DOOR_${Z}`, geo: Yo($, h), mat: t.boatMats.DOOR });
    }
    const v = [[3.35, 3.28], [3.45, 3.69], [3.8, 3.79], [4.28, 3.67], [4.78, 3.38], [5.22, 2.97], [5, 2.87], [4.32, 2.97], [3.65, 3.13]];
    C.push({ name: `${w}_WINDSCREEN`, geo: Yo(v, h), mat: t.boatMats.GLASS });
  }
  const z = p.v.filter((h) => h[1] <= 0), j = [], H = new N(), P = new N(), e = t.group("boats");
  for (const h of to.slots) {
    let w = 18.6;
    for (const [S, v, Z] of z) {
      const q = ho(h.x + S, r.keel_z + Z) - v;
      q > w && (w = q);
    }
    w += r.minimum_side_clearance;
    for (const S of [-1, 1]) {
      j.push(new W.Matrix4().makeTranslation(h.x, S * w, r.keel_z));
      const v = to.davit, Z = v.root_y, q = w - Z;
      for (const $ of r.lifting_x) {
        const ot = h.x + $;
        H.box([ot, S * (q / 2 - 0.74), 20.1], [0.6, Math.abs(q + 1.92), 0.6], 0), H.rod([ot, S * (Z - 1.5), 19.6], [ot, S * (Z + q), 19.4], 0.2, 0, void 0, 4), H.box([ot, S * (Z + q + 0.03), 19.55], [0.44, 0.37, 0.5], 0);
        const [, , , J] = Jt($), et = r.keel_z + (J + 0.12) * f;
        for (const Q of [-0.075, 0.075]) P.rod([ot + Q, S * (Z + q), 19.5], [ot + Q, S * (Z + q), et], v.cable_radius, 0, void 0, 6);
        const [, lt, st] = Jt($), wt = -3.2 * r.support_inboard_fraction, ut = w + wt, [gt] = Jt($), Ct = st - (st - lt) * Math.max(0, 1 - (wt / (n * gt)) ** 2) ** 0.35, bt = r.keel_z + Ct * f - 0.07;
        for (const Q of [10.2, 12.55]) {
          const ht = ho(ot, Q);
          H.rod([ot, S * (ht - 0.06), Q], [ot, S * ut, bt], Q === 10.2 ? 0.2 : 0.13, 0, void 0, 4);
        }
        H.box([ot, S * ut, bt + 0.065], [0.68, 0.6, 0.13], 0);
      }
    }
  }
  for (const h of C) {
    const w = Oo(`AMC_G04_BOATS_${h.name}`, h.geo, h.mat, j);
    e.add(w);
  }
  t.emit(H, "AMC_G04_DAVITS_AND_SUPPORTS", [t.boatMats.WHITE], "boats"), t.emit(P, "AMC_G04_DAVIT_CABLES", [t.boatMats.METAL], "boats");
  const a = to.rescue, _ = a.length / 2, M = a.beam / 2, y = 48, i = Array.from({ length: y }, (h, w) => [_ * Math.cos(w * it / y), M * Math.sin(w * it / y)]), G = new N();
  G.loft(
    [
      [0.76, 0],
      [1, 0.8],
      [0.84, 0.8],
      [0.65, 0.28]
    ].map(([h, w]) => i.map(([S, v]) => [S * h, v * h, w])),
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
    new W.Matrix4().makeTranslation(a.x, 21, a.keel_z),
    new W.Matrix4().makeTranslation(a.x, -21, a.keel_z)
  ];
  e.add(Oo("AMC_G04_RESCUE_HULL", G.buildGeometry(), t.boatMats.ORANGE, d)), e.add(Oo("AMC_G04_RESCUE_SEATS", O.buildGeometry(), t.boatMats.WHITE, d));
  const b = new N();
  for (const h of [-1, 1]) {
    const w = h * 21, S = a.keel_z;
    for (const v of [-2, 2]) {
      const Z = Math.min(h * -5, h * 0.22), q = Math.max(h * -5, h * 0.22);
      b.box([a.x + v, w + (Z + q) / 2, S + 4.9], [0.44, q - Z, 0.4], 0), b.rod([a.x + v, w, S + 4.7], [a.x + v, w, S + 1.25], 0.025, 0, void 0, 6);
      for (const $ of [-0.9, 0.9]) b.rod([a.x + v, w, S + 1.25], [a.x + v, w + $, S + 0.8], 0.025, 0, void 0, 6);
      for (const $ of [10.2, 12.5]) {
        const ot = h * (ho(a.x + v, $) - 21 - 0.06);
        b.rod([a.x + v, w + ot, $], [a.x + v, w, S - 0.04], 0.14, 0, void 0, 4);
      }
    }
  }
  t.emit(b, "AMC_G04_RESCUE_DAVIT", [t.boatMats.WHITE], "boats");
}
const ae = { center_x: -61, bottom: 67.5, top: 77, rx: 9.36, ry: 5.22, rings: 18, posts: 28, band_height: 0.16, band_depth: 0.16, post_radius: 0.07, pipes: [[-65, -2.15, 1.28, 76.5], [-60.8, -2, 1.45, 76.8], [-56.4, -1.5, 1.2, 76.25], [-64, 2.05, 1.1, 76.15], [-59.1, 2.1, 1.25, 76.6]] }, ie = { base: [77, 0, 54.88], lower_half_length: 3.2, lower_half_width: 2.5, rake: -0.21, frame_height: 18, whip_height: 29.3, platforms: [[7, 4.6, 3.2], [12, 4, 3], [18, 3, 5.2], [23.4, 1.7, 2.2]], radars: [[8, 5.5, 5.3], [14, 5.2, 7], [19, 2.2, 8.5]] }, ce = [{ id: "AFT_S", anchor: [-105, -11.2, 50.8], radius: 2.65, stem: 2.2, host: "AMC_G03_AFT_HOUSE_L8_ROOF", placement: "PHOTO_LED" }, { id: "AFT_P", anchor: [-91, 10.8, 50.8], radius: 2.65, stem: 2.2, host: "AMC_G03_AFT_HOUSE_L8_ROOF", placement: "BACKSIDE_APPROXIMATION" }, { id: "MID_S", anchor: [11, -14.5, 47], radius: 2.8, stem: 4.3, host: "AMC_G03_L7_CLOSED_HEADER_MID", placement: "PHOTO_LED" }, { id: "MID_P", anchor: [14, 14.5, 47], radius: 2.8, stem: 4.3, host: "AMC_G03_L7_CLOSED_HEADER_MID", placement: "BACKSIDE_APPROXIMATION" }, { id: "FORE_S", anchor: [51.5, -9.6, 54.88], radius: 3.2, stem: 1.8, host: "AMC_G03_ROOF_DECK", placement: "PHOTO_LED" }, { id: "FORE_P", anchor: [60, 9.6, 54.88], radius: 2.65, stem: 1.8, host: "AMC_G03_ROOF_DECK", placement: "PHOTO_LED" }], fe = [[95, -10, 54.88, 5.3], [95, 10, 54.88, 5.3], [59, 0, 54.88, 8.3]], le = { center: [64, 0, 54.88], size: [12, 9, 2.2] }, he = {
  funnel: ae,
  mast: ie,
  radomes: ce,
  auxiliary_masts: fe,
  equipment_house: le
}, io = he;
function de(t, r, o, c, s, n) {
  const f = [[r - s, o - n], [r + s, o - n], [r + s, o + n], [r - s, o + n]];
  for (let R = 0; R < 4; R++) {
    const p = f[R], l = f[(R + 1) % 4];
    for (const g of [0.4, 0.78, 1.1]) t.rod([p[0], p[1], c + g], [l[0], l[1], c + g], 0.035, 0, void 0, 6);
    const m = Math.max(1, Math.ceil(Math.hypot(l[0] - p[0], l[1] - p[1]) / 1.5));
    for (let g = 0; g < m; g++) {
      const x = g / m, E = p[0] + x * (l[0] - p[0]), I = p[1] + x * (l[1] - p[1]);
      t.rod([E, I, c], [E, I, c + 1.1], 0.045, 0, void 0, 8);
    }
  }
}
function _e(t) {
  const r = [], o = io.funnel, c = o.center_x, s = o.bottom, n = o.top, f = o.rx, R = o.ry, p = new N();
  for (let d = 0; d < o.rings; d++) {
    const b = s + (n - s - o.band_height) * d / (o.rings - 1);
    p.ring([c, 0], f, R, b, b + o.band_height, o.band_depth, 1, 64);
  }
  t.emit(p, "AMC_G04_TOP_FUNNEL_HORIZONTAL_GRILLE", t.topMats, "top_equipment");
  const l = new N();
  for (let d = 0; d < o.posts; d++) {
    const b = d * it / o.posts, h = c + (f - 0.12) * Math.cos(b), w = (R - 0.12) * Math.sin(b);
    l.rod([h, w, s], [h, w, n], o.post_radius, 1, void 0, 8);
  }
  for (const d of [s + 0.15, n - 0.25])
    for (const b of [c - 4, c, c + 4]) {
      const h = (R - 0.3) * Math.sqrt(Math.max(0, 1 - ((b - c) / f) ** 2));
      l.rod([b, -h, d], [b, h, d], 0.085, 1);
    }
  t.emit(l, "AMC_G04_TOP_FUNNEL_VERTICAL_FRAME", t.topMats, "top_equipment"), o.pipes.forEach(([d, b, h, w], S) => {
    const v = new N();
    v.ring([d, b], h, h, s - 0.15, w - 0.22, 0.14, 2, 40), v.ring([d, b], h + 0.07, h + 0.07, w - 0.22, w, 0.21, 2, 40), v.rod([d, b, w - 1.1], [d, b, w - 1.06], h - 0.15, 1, void 0, 40), t.emit(v, `AMC_G04_TOP_EXHAUST_${String(S + 1).padStart(2, "0")}`, t.topMats, "top_equipment");
  });
  const m = new N();
  m.ring([c, 0], f + 0.015, R + 0.015, s - 0.18, s, 0.14, 0, 64), t.emit(m, "AMC_G04_TOP_FUNNEL_SHOULDER_COLLAR", t.topMats, "top_equipment");
  for (const d of io.radomes) {
    const [b, h, w] = d.anchor, S = d.radius, v = d.stem, Z = t.empty(`AMC_G04_TOP_RADOME_${d.id}`, [b, h, w], "top_equipment"), q = new N();
    q.rod([0, 0, 0], [0, 0, 0.18], 0.85, 0, void 0, 24), q.rod([0, 0, 0.18], [0, 0, v - 0.45], 0.34, 0, 0.26, 20), q.ring([0, 0], S * 0.6, S * 0.6, v - 0.4, v - 0.27, 0.13, 0, 40), q.ring([0, 0], S * 0.6, S * 0.6, v, v + 0.12, 0.13, 0, 40);
    for (let ut = 0; ut < 6; ut++) {
      const gt = ut * Math.PI / 3, Ct = S * 0.55 * Math.cos(gt), bt = S * 0.55 * Math.sin(gt);
      q.rod([0, 0, Math.max(0.18, v - 1.2)], [Ct, bt, v - 0.3], 0.075, 0), q.rod([Ct, bt, v - 0.3], [Ct, bt, v + 0.12], 0.055, 0);
    }
    t.emit(q, `AMC_G04_TOP_RADOME_${d.id}_SUPPORT`, t.topMats, "top_equipment", [0, 0, 0], 0, Z);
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
    t.emit($, `AMC_G04_TOP_RADOME_${d.id}_SHELL`, t.topMats, "top_equipment", [0, 0, 0], 0, Z);
    const wt = new N();
    wt.ring([0, 0], S + 0.012, S + 0.012, J - 0.012, J + 0.012, 0.023, 3, 64), t.emit(wt, `AMC_G04_TOP_RADOME_${d.id}_EQUATOR`, t.topMats, "top_equipment", [0, 0, 0], 0, Z);
  }
  const g = io.mast, x = t.empty("AMC_G04_TOP_MAST", g.base, "top_equipment"), E = (d, b, h) => {
    const w = Math.min(d / g.frame_height, 1);
    return [g.rake * d + b * (g.lower_half_length * (1 - w) + 0.75 * w), h * (g.lower_half_width * (1 - w) + 0.6 * w), d];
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
  I.rod([g.rake * 18, 0, 18], [g.rake * 23.4, 0, 23.4], 0.22, 0, 0.12), t.emit(I, "AMC_G04_TOP_MAST_FRAME", t.topMats, "top_equipment", [0, 0, 0], 0, x);
  const C = new N(), z = new N();
  for (const [d, b, h] of g.platforms) {
    const w = g.rake * d;
    if (C.box([w, 0, d], [b * 2, h * 2, 0.16], 0), de(z, w, 0, d + 0.08, b, h), d < 20)
      for (const S of [-1, 1]) C.rod([w, S * 0.5, d - 1.6], [w, S * h, d - 0.08], 0.085, 0);
  }
  t.emit(C, "AMC_G04_TOP_MAST_PLATFORMS", t.topMats, "top_equipment", [0, 0, 0], 0, x), t.emit(z, "AMC_G04_TOP_MAST_RAILS", t.topMats, "top_equipment", [0, 0, 0], 0, x);
  const j = new N();
  for (const d of [-0.36, 0.36]) j.rod([3.5, d, 0.4], [g.rake * 23.4 + 0.9, d, 23.4], 0.045, 0, void 0, 8);
  for (let d = 1; d < 76; d++) {
    const b = d * 0.3, h = 3.5 + (g.rake * 23.4 + 0.9 - 3.5) * (b - 0.4) / 23;
    j.rod([h, -0.36, b], [h, 0.36, b], 0.032, 0, void 0, 8);
  }
  t.emit(j, "AMC_G04_TOP_MAST_LADDER", t.topMats, "top_equipment", [0, 0, 0], 0, x), g.radars.forEach(([d, b, h], w) => {
    const S = g.rake * d + b, v = new N();
    v.box([(g.rake * d + S) / 2, 0, d], [b + 0.6, 0.5, 0.35], 0), v.rod([g.rake * d, 0, d - 1.5], [S, 0, d - 0.18], 0.1, 0), v.rod([S, 0, d], [S, 0, d + 0.58], 0.22, 0, void 0, 20), t.emit(v, `AMC_G04_TOP_RADAR_${w}_BASE`, t.topMats, "top_equipment", [0, 0, 0], 0, x);
    const Z = Co(`AMC_G04_TOP_RADAR_${w}_PIVOT`, x, [S, 0, d + 0.58]), q = new N();
    q.box([0, 0, 0.17], [0.32, h, 0.34], 0), q.box([0, 0, 0.08], [0.65, 0.85, 0.18], 0), t.emit(q, `AMC_G04_TOP_RADAR_${w}_SCANNER`, t.topMats, "top_equipment", [0, 0, 0], 0, Z.content), r.push(Z.joint);
  });
  const H = new N(), P = g.rake * 23.4;
  for (const [d, b] of [[-1.6, g.whip_height], [1.6, 27.2], [0, 25.4]])
    H.rod([P, d, 23.48], [P, d, b], 0.055, 0, 0.026, 8), d !== 0 && (H.rod([P - 1, d, 23.48], [P, d, 25], 0.035, 0, void 0, 6), H.rod([P + 1, d, 23.48], [P, d, 25], 0.035, 0, void 0, 6));
  t.emit(H, "AMC_G04_TOP_MAST_ANTENNAS", t.topMats, "top_equipment", [0, 0, 0], 0, x);
  const e = io.equipment_house, [a, _, M] = e.center, [y, i, G] = e.size, O = new N();
  O.box([a, _, M + G / 2], [y, i, G], 0), O.box([a, _, M + G + 0.1], [y + 0.5, i + 0.5, 0.2], 0);
  for (const d of [-1, 1])
    for (const b of [a - 4, a, a + 4]) {
      O.box([b, d * (i / 2 + 0.018), M + 1.2], [1.7, 0.08, 1.15], 1);
      for (let h = 0; h < 8; h++) O.box([b, d * (i / 2 + 0.07), M + 0.7 + h * 0.14], [1.65, 0.1, 0.035], 0);
    }
  return t.emit(O, "AMC_G04_TOP_ROOF_EQUIPMENT_HOUSE", t.topMats, "top_equipment"), io.auxiliary_masts.forEach(([d, b, h, w], S) => {
    const v = new N();
    v.rod([d, b, h], [d, b, h + w], 0.11, 0, 0.035), v.box([d, b, h + 0.1], [0.75, 0.75, 0.2], 0);
    for (const Z of [-0.9, 0.9]) v.rod([d, b + Z, h], [d, b, h + w * 0.62], 0.05, 0, void 0, 8);
    v.rod([d, b - 0.75, h + w - 0.7], [d, b + 0.75, h + w - 0.7], 0.045, 0, void 0, 8), t.emit(v, `AMC_G04_TOP_AUX_MAST_${String(S).padStart(2, "0")}`, t.topMats, "top_equipment");
  }), r;
}
const pe = [{ id: "AFT", center: [-132, 0, 43.48], size: [12, 7], host: "AMC_G03_L7_DECK" }, { id: "LIDO", center: [-9, 0, 43.48], size: [15, 7.5], host: "AMC_G03_L7_DECK" }], ue = [{ id: "AFT_RESORT", x: [-140, -123], y: [-16.8, 16.8], z: 43.48, host: "AMC_G03_L7_DECK" }, { id: "LIDO", x: [-21, 2], y: [-17, 17], z: 43.48, host: "AMC_G03_L7_DECK" }, { id: "SKY_SPORT", x: [6, 22], y: [-16, 16], z: 47, host: "AMC_G03_L7_CLOSED_HEADER_MID" }, { id: "AQUAPARK", x: [-109, -86], y: [-12.5, 12.5], z: 50.8, host: "AMC_G03_AFT_HOUSE_L8_ROOF" }, { id: "OBSERVATION", x: [83, 98], y: [-10, 10], z: 54.88, host: "AMC_G03_ROOF_DECK" }], Zo = {
  pools: pe,
  deck_zones: ue
}, me = { AMC_G04_AM_SPORT_COURT: [-98, 0, 50.84] }, Me = { x: [2.5, 40], y: [-11.5, 12], z: 51.35 }, ge = { center: [24, 5], profile: [[0.9, 55.8], [1.15, 56.05], [2.5, 57], [4, 57.8], [5.3, 58.5], [5.7, 59.6]], segments: 96 }, Ae = { BLUE: { radius: 0.92, points: [[36, -5.5, 63.06], [33, -9, 62.5], [25, -9, 61.2], [18, -5, 58.4], [22, -2.8, 56.6], [30, -5, 55.6], [30, -9, 54.9], [23, -10, 54.2], [16, -6.2, 53.1], [10, -6, 52.65]], open_end: 8 }, BOWL_FEED: { radius: 0.85, points: [[36, 3.5, 63], [35, 7, 62.5], [30, 10, 61.6], [23, 10, 60.8], [18, 6, 60], [19, 1, 59.55], [24, -0.2, 59.2]], open_end: 0 }, BOWL_EXIT: { radius: 0.9, points: [[24, 5, 55.8], [24, 5, 54.8], [22, 5, 53.6], [18, 5, 52.65], [14, 5, 52.65], [10, 5, 52.65]], open_end: 8 } }, eo = {
  move: me,
  deck: Me,
  bowl: ge,
  routes: Ae
}, k = 0, Qt = 1, Ft = 2, dt = 3, jt = 4, no = 5, So = 6, yo = 7, _o = 8, Jo = 9, i0 = 10, c0 = 11, Qo = 12, vo = 13, Po = 14, co = 15, ko = 16;
function Zt(t, r, o, c = 1.1, s = k) {
  for (let n = 0; n < r.length - 1; n++) {
    const f = r[n], R = r[n + 1];
    for (const l of [0.38, 0.74, c]) t.rod([f[0], f[1], o + l], [R[0], R[1], o + l], 0.035, s, void 0, 6);
    const p = Math.max(1, Math.ceil(Math.hypot(R[0] - f[0], R[1] - f[1]) / 1.5));
    for (let l = 0; l < p; l++) {
      const m = l / p, g = f[0] + m * (R[0] - f[0]), x = f[1] + m * (R[1] - f[1]);
      t.rod([g, x, o], [g, x, o + c], 0.045, s, void 0, 8);
    }
  }
}
function be(t) {
  const r = {};
  {
    const o = new N();
    for (const f of [-0.31, 0.31]) {
      o.rod([-0.84, f, 0.12], [0.82, f, 0.12], 0.035, dt, void 0, 8);
      for (const R of [-0.68, 0.62]) o.rod([R, f, 0], [R, f, 0.4], 0.035, dt, void 0, 8);
      o.rod([-0.86, f, 0.38], [0.34, f, 0.38], 0.035, dt, void 0, 8), o.rod([0.34, f, 0.38], [0.93, f, 0.91], 0.035, dt, void 0, 8);
    }
    for (let f = 0; f < 13; f++) o.box([-0.78 + f * 0.09, 0, 0.41], [0.055, 0.59, 0.025], Qt);
    o.roundedBox([-0.24, 0, 0.46], [1.2, 0.6, 0.095], 0.07, jt);
    const c = new N();
    c.roundedBox([0, 0, 0], [0.8, 0.6, 0.09], 0.06, jt);
    const s = new W.Matrix4().makeRotationY(-0.65), n = new W.Vector3();
    c.v = c.v.map((f) => (n.set(f[0], f[1], f[2]).applyMatrix4(s), [n.x + 0.65, n.y, n.z + 0.69])), o.add(c.v, c.f, jt), o.rod([-0.66, -0.24, 0.55], [-0.66, 0.24, 0.55], 0.085, k, void 0, 12), r.LOUNGER = o.buildGeometry();
  }
  {
    const o = new N();
    o.roundedBox([0, 0, 0.44], [0.58, 0.58, 0.13], 0.08, jt);
    for (const c of [-0.22, 0.22]) for (const s of [-0.22, 0.22]) o.rod([c, s, 0], [c, s, 0.43], 0.025, dt, void 0, 8);
    o.roundedBox([0.24, 0, 0.77], [0.1, 0.59, 0.52], 0.035, Ft);
    for (const c of [-0.29, 0.29])
      o.rod([-0.23, c, 0.7], [0.25, c, 0.7], 0.023, dt, void 0, 8), o.rod([-0.23, c, 0.43], [-0.23, c, 0.7], 0.023, dt, void 0, 8);
    r.CHAIR = o.buildGeometry();
  }
  {
    const o = new N();
    o.rod([0, 0, 0], [0, 0, 0.06], 0.28, dt, void 0, 20), o.rod([0, 0, 0.06], [0, 0, 0.73], 0.045, dt, void 0, 10), o.rod([0, 0, 0.73], [0, 0, 0.78], 0.54, k, void 0, 32), o.rod([0.14, 0.08, 0.78], [0.14, 0.08, 0.91], 0.037, _o, void 0, 8), o.rod([-0.17, -0.12, 0.78], [-0.17, -0.12, 0.89], 0.035, dt, void 0, 8), r.TABLE = o.buildGeometry();
  }
  {
    const o = new N();
    o.roundedBox([0, 0, 0.32], [2.4, 0.8, 0.3], 0.1, Qt), o.roundedBox([0, 0, 0.53], [2.24, 0.73, 0.17], 0.1, jt);
    for (const c of [-0.95, 0.95]) for (const s of [-0.27, 0.27]) o.rod([c, s, 0], [c, s, 0.2], 0.035, dt, void 0, 8);
    o.roundedBox([0, 0.32, 0.84], [2.4, 0.14, 0.54], 0.04, Ft);
    for (const c of [-1.12, 1.12]) o.roundedBox([c, 0, 0.7], [0.16, 0.81, 0.34], 0.05, Ft);
    for (const c of [-0.78, 0, 0.78]) o.roundedBox([c, 0.12, 0.75], [0.48, 0.28, 0.34], 0.08, k);
    r.SOFA = o.buildGeometry();
  }
  {
    const o = new N();
    o.rod([0, 0, 0], [0, 0, 0.07], 0.44, dt, void 0, 20), o.rod([0, 0, 0.07], [0, 0, 2.6], 0.045, dt, void 0, 10);
    for (let c = 0; c < 8; c++) {
      const s = c * Math.PI / 4, n = (c + 1) * Math.PI / 4, f = [[0, 0, 2.78], [1.55 * Math.cos(s), 1.55 * Math.sin(s), 2.35], [1.55 * Math.cos(n), 1.55 * Math.sin(n), 2.35]];
      o.add([...f, ...f.map(([R, p, l]) => [R, p, l - 0.025])], [[0, 1, 2], [5, 4, 3], [0, 3, 4, 1], [1, 4, 5, 2], [2, 5, 3, 0]], jt), o.rod([0, 0, 2.72], f[1], 0.018, dt, void 0, 6);
    }
    r.PARASOL = o.buildGeometry();
  }
  {
    const o = new N();
    o.roundedBox([0, 0, 0.35], [1.3, 0.65, 0.7], 0.09, k), o.roundedBox([0, 0, 0.7], [1.16, 0.52, 0.06], 0.05, no);
    for (let c = 0; c < 9; c++) {
      const s = -0.5 + c % 3 * 0.5, n = -0.16 + Math.floor(c / 3) * 0.16, f = 0.9 + c % 4 * 0.15;
      o.rod([s, n, 0.7], [s, n, f], 0.014, _o, void 0, 5);
      for (let R = 0; R < 4; R++) {
        const p = R * Math.PI / 2 + c;
        o.rod([s, n, f - 0.08], [s + 0.22 * Math.cos(p), n + 0.22 * Math.sin(p), f + 0.12], 0.055, _o, 5e-3, 5);
      }
    }
    r.PLANTER = o.buildGeometry();
  }
  {
    const o = new N();
    o.rod([0, 0, 0], [0, 0, 0.08], 0.15, dt, void 0, 16), o.rod([0, 0, 0.08], [0, 0, 0.88], 0.055, dt, void 0, 10), o.rod([0, 0, 0.88], [0, 0, 1.09], 0.11, c0, void 0, 16), o.rod([0, 0, 1.09], [0, 0, 1.15], 0.16, dt, void 0, 16), r.LAMP = o.buildGeometry();
  }
  {
    const o = new N();
    o.rod([0, 0, 0], [0, 0, 0.68], 0.23, Qt, void 0, 16), o.ring([0, 0], 0.25, 0.25, 0.68, 0.75, 0.09, dt, 16), o.rod([0, 0, 0.54], [0, 0, 0.57], 0.15, no, void 0, 16), r.BIN = o.buildGeometry();
  }
  {
    const o = new N();
    o.rod([0, -0.6, 0.57], [0, 0.6, 0.57], 0.31, k, void 0, 20);
    for (const c of [-1, 1])
      o.rod([0, c * 0.6, 0.57], [0, c * 0.73, 0.57], 0.31, k, 0.22, 20), o.rod([0, c * 0.36, 0.57], [0, c * 0.43, 0.57], 0.325, Ft, void 0, 20), o.box([0, c * 0.38, 0.14], [0.78, 0.13, 0.28], k);
    o.box([0.315, 0, 0.59], [0.02, 0.32, 0.13], Ft), r.RAFT = o.buildGeometry();
  }
  {
    const o = new N();
    o.ring([0, 0], 0.38, 0.38, -0.06, 0.06, 0.105, i0, 32);
    const c = new W.Matrix4().makeRotationX(Math.PI / 2), s = new W.Vector3();
    o.v = o.v.map((n) => (s.set(n[0], n[1], n[2]).applyMatrix4(c), [s.x, s.y, s.z + 0.9]));
    for (const n of [-0.28, 0.28]) o.rod([n, 0.06, 0], [n, 0.06, 0.9], 0.028, k, void 0, 6);
    r.LIFERING = o.buildGeometry();
  }
  {
    const o = new N();
    o.box([0, 0, 0.45], [0.54, 0.54, 0.1], jt), o.box([0.24, 0, 0.73], [0.07, 0.54, 0.48], Ft), o.box([0, 0, 0.2], [0.46, 0.46, 0.4], dt), r.BALCONY_CHAIR = o.buildGeometry();
  }
  {
    const o = new N();
    o.rod([0, 0, 0], [0, 0, 0.04], 0.18, dt, void 0, 6), o.rod([0, 0, 0.04], [0, 0, 0.58], 0.03, dt, void 0, 6), o.rod([0, 0, 0.58], [0, 0, 0.62], 0.3, k, void 0, 8), r.BALCONY_TABLE = o.buildGeometry();
  }
  return r;
}
function t0(t, r = 0.35) {
  const o = t.map((s) => new W.Vector3(s[0], s[1], s[2])), c = [];
  for (let s = 0; s < o.length - 1; s++) {
    const n = o[Math.max(s - 1, 0)], f = o[s], R = o[s + 1], p = o[Math.min(s + 2, o.length - 1)], l = Math.max(6, Math.ceil(R.distanceTo(f) / r));
    for (let m = 0; m < l; m++) {
      const g = m / l, x = new W.Vector3(
        0.5 * (2 * f.x + (-n.x + R.x) * g + (2 * n.x - 5 * f.x + 4 * R.x - p.x) * g * g + (-n.x + 3 * f.x - 3 * R.x + p.x) * g * g * g),
        0.5 * (2 * f.y + (-n.y + R.y) * g + (2 * n.y - 5 * f.y + 4 * R.y - p.y) * g * g + (-n.y + 3 * f.y - 3 * R.y + p.y) * g * g * g),
        f.z + (R.z - f.z) * (g * g * (3 - 2 * g))
      );
      c.push(x);
    }
  }
  return c.push(o[o.length - 1]), c;
}
function Bo(t) {
  let r = new W.Vector3(0, 1, 0);
  for (let c = 0; c < t.length - 1; c++) {
    const s = t[c + 1].clone().sub(t[c]);
    if (Math.abs(s.x) + Math.abs(s.y) > 1e-3) {
      r = new W.Vector3(0, 0, 1).cross(s).normalize();
      break;
    }
  }
  const o = [];
  for (let c = 0; c < t.length; c++) {
    const s = t[Math.min(c + 1, t.length - 1)].clone().sub(t[Math.max(0, c - 1)]).normalize();
    let n = new W.Vector3(0, 0, 1).cross(s);
    n.length() < 0.01 && (n = r.clone().addScaledVector(s, -r.dot(s))), n.normalize(), n.dot(r) < 0 && n.negate();
    const f = new W.Vector3().crossVectors(s, n).normalize();
    o.push([n, f, s]), r = n;
  }
  return o;
}
function o0(t, r, o, c = !0, s = 0.065, n = 32) {
  const f = new N(), R = Bo(t), p = [];
  if (t.forEach((x, E) => {
    const [I, C] = R[E];
    if (c)
      p.push(
        Array.from({ length: n }, (z, j) => {
          const H = j * it / n, P = x.clone().addScaledVector(I, Math.cos(H) * (r + s)).addScaledVector(C, Math.sin(H) * (r + s));
          return [P.x, P.y, P.z];
        })
      );
    else {
      const z = [];
      for (const [j, H] of [[r + s, !0], [r, !1]])
        for (let P = 0; P <= n; P++) {
          const a = (H ? P : n - P) * Math.PI / n, _ = x.clone().addScaledVector(I, j * Math.cos(a)).addScaledVector(C, -j * Math.sin(a));
          z.push([_.x, _.y, _.z]);
        }
      p.push(z);
    }
  }), !c)
    return f.loft(p, o), f;
  const l = t.map((x, E) => {
    const [I, C] = R[E];
    return Array.from({ length: n }, (z, j) => {
      const H = j * it / n, P = x.clone().addScaledVector(I, Math.cos(H) * r).addScaledVector(C, Math.sin(H) * r);
      return [P.x, P.y, P.z];
    });
  }), m = [...p, ...l.reverse()];
  f.loft(m, o, !1);
  const g = (m.length - 1) * n;
  for (let x = 0; x < n; x++)
    f.f.push([g + x, g + (x + 1) % n, (x + 1) % n, x]), f.mi.push(o), f.smooth.push(!1);
  return f;
}
function we(t, r) {
  const o = t.group("amenities"), c = be(), s = /* @__PURE__ */ new Map(), n = (e, a, _ = 0) => {
    let M = s.get(e);
    M || (M = [], s.set(e, M));
    const y = new W.Matrix4().makeRotationZ(_).setPosition(a[0], a[1], a[2]);
    M.push(y);
  };
  for (const e of Zo.deck_zones) {
    const [a, _] = e.x, [M, y] = e.y, i = e.z, G = new N();
    let O = 0;
    for (let d = M; d < y - 0.01; d += 0.24, O++) {
      let b = a, h = O % 3 * 1.2;
      for (; b < _ - 0.01; ) {
        const w = Math.min(_, b + (b === a ? 4 - h : 4));
        h = 0;
        const S = [Qt, Qo, vo][((O + Math.floor(b)) % 3 + 3) % 3];
        G.box([(b + w) / 2, d + 0.12, i + 0.025], [w - b - 0.012, Math.min(0.234, y - d), 0.035], S), b = w;
      }
    }
    t.emit(G, `AMC_G04_AM_DECK_${e.id}`, t.amMats, "amenities");
  }
  const f = 43.52;
  for (const e of Zo.pools) {
    const [a, _] = e.size, [M, y, i] = e.center, G = i + 0.04, O = new N(), d = Kt(a, _, 1), b = Kt(a - 0.6, _ - 0.6, 0.7);
    O.prism(d, 0, 0.12, yo), O.polyRing(d, b, 0.1, 0.95, yo), O.polyRing(Kt(a + 0.16, _ + 0.16, 1.08), b, 0.85, 0.98, k);
    const h = new N();
    h.prism(Kt(a - 0.64, _ - 0.64, 0.68), 0.7, 0.73, So), t.emit(h, `AMC_G04_AM_WATER_${e.id}`, t.amMats, "amenities", [M, y, G]);
    for (const w of [0.25, 0.45, 0.65]) O.polyRing(Kt(a - 0.57, _ - 0.57, 0.715), b, w, w + 0.018, Jo);
    for (const w of [-1, 1]) {
      for (let v = 0; v < 3; v++) O.box([w * (a / 2 + 0.23 + v * 0.3), 0, 0.15 * (3 - v)], [0.31, 2.8, 0.3 * (3 - v)], k);
      const S = w * (a / 2 - 0.4);
      for (const v of [-0.32, 0.32]) {
        const Z = [[S - w * 0.18, v, 0.27], [S - w * 0.18, v, 1.42], [S + w * 0.3, v, 1.42], [S + w * 0.3, v, 0.97]];
        for (let q = 0; q < Z.length - 1; q++) O.rod(Z[q], Z[q + 1], 0.035, dt, void 0, 10);
      }
      for (const v of [0.3, 0.53, 0.76]) O.rod([S - w * 0.18, -0.32, v], [S - w * 0.18, 0.32, v], 0.033, k, void 0, 8);
    }
    for (const w of [-1, 1]) {
      O.box([0, w * (_ / 2 + 0.32), 0.045], [a, 0.2, 0.055], no);
      for (let S = 0; S < Math.floor(a / 0.18); S++) O.box([-a / 2 + 0.1 + S * 0.18, w * (_ / 2 + 0.32), 0.079], [0.045, 0.2, 0.018], dt);
    }
    t.emit(O, `AMC_G04_AM_POOL_${e.id}`, t.amMats, "amenities", [M, y, G]);
  }
  for (const [e, a] of [["AFT", -132], ["LIDO", -18]])
    for (const _ of [-1, 1]) {
      const M = new N();
      M.rod([0, 0, 0], [0, 0, 0.12], 1.45, k, void 0, 40), M.ring([0, 0], 1.45, 1.45, 0.12, 0.8, 0.22, yo, 40), M.ring([0, 0], 1.53, 1.53, 0.78, 0.9, 0.3, k, 40), M.rod([0, 0, 0.65], [0, 0, 0.68], 1.2, So, void 0, 40);
      for (let y = 0; y < 8; y++) {
        const i = y * Math.PI / 4;
        M.rod([0.91 * Math.cos(i), 0.91 * Math.sin(i), 0.25], [0.91 * Math.cos(i), 0.91 * Math.sin(i), 0.38], 0.2, k, void 0, 10);
      }
      M.box([1.64, 0, 0.16], [0.45, 1.1, 0.32], k), t.emit(M, `AMC_G04_AM_SPA_${e}${_}`, t.amMats, "amenities", [a, _ * 7, f]);
    }
  const R = (e, a, _, M, y = 8, i = 3) => {
    const G = new N();
    for (const O of [-y / 2 + 0.12, y / 2 - 0.12])
      for (const d of [-i / 2 + 0.12, i / 2 - 0.12]) G.box([O, d, 1.35], [0.13, 0.13, 2.7], k);
    for (const O of [-i / 2, i / 2]) G.box([0, O, 2.7], [y + 0.15, 0.16, 0.22], k);
    for (let O = 0; O <= Math.floor(y / 0.3); O++) G.box([-y / 2 + O * 0.3, 0, 2.84], [0.09, i + 0.25, 0.12], Qt);
    for (const O of [-y / 2 + 0.15, y / 2 - 0.15])
      for (const d of [-i / 2 + 0.17, i / 2 - 0.17])
        for (let b = 0; b < 5; b++) G.box([O + (b - 2) * 0.055, d, 1.43], [0.04, 0.22, 2.46], jt);
    t.emit(G, `AMC_G04_AM_PERGOLA_${e}`, t.amMats, "amenities", [a, _, M]);
  };
  for (const e of [-1, 1]) {
    for (const [a, _] of [[[-138, -135.4, -132.8, -130.2, -127.6], 11], [[-12, -9.4, -6.8, -4.2, -1.6], 9.2]])
      for (const M of a) n("LOUNGER", [M, e * _, f], e < 0 ? Math.PI / 2 : -Math.PI / 2);
    R(`AFT${e}`, -131.5, e * 15, f, 11, 2.9);
    for (const a of [-134, -130, -127]) n("SOFA", [a, e * 15, f], e > 0 ? 0 : Math.PI);
    R(`LIDO${e}`, -9.5, e * 14.5, f, 19, 3.4);
    for (const a of [-17, -11, -5, 0]) {
      n("TABLE", [a, e * 14.4, f]);
      for (const _ of [-0.92, 0.92]) n("CHAIR", [a + _, e * 14.4, f], _ < 0 ? Math.PI : 0);
    }
    for (const a of [-138, -124, -20, 2]) n("PLANTER", [a, e * 16.7, f], Math.PI / 2);
    for (const a of [-137, -125, -16, -5]) n("PARASOL", [a, e * 10.7, f]);
  }
  {
    const e = new N();
    e.roundedBox([0, 0, 0.51], [1.2, 8, 1.02], 0.22, Qt), e.roundedBox([0, 0, 1.1], [1.45, 8.3, 0.16], 0.25, k);
    for (let a = 0; a < 40; a++) e.box([-0.615, -3.9 + a * 0.2, 0.52], [0.035, 0.08, 0.95], vo);
    e.rod([-0.85, -3.8, 0.22], [-0.85, 3.8, 0.22], 0.035, dt, void 0, 8);
    for (const a of [-3, -2, -1, 0, 1, 2, 3])
      e.rod([-1.35, a, 0], [-1.35, a, 0.76], 0.045, dt, void 0, 10), e.rod([-1.35, a, 0.76], [-1.35, a, 0.88], 0.22, Ft, void 0, 16);
    t.emit(e, "AMC_G04_AM_BAR_AFT", t.amMats, "amenities", [-119.2, 0, f]);
  }
  for (const e of [-122.8, -22.5]) for (const a of [-1, 1]) n("LIFERING", [e, a * 12, f]);
  {
    const e = new N();
    e.roundedBox([0, 0, 0.035], [13, 14, 0.07], 0.5, Jo), e.box([0, 0, 0.088], [10, 11, 0.032], _o);
    for (const M of [-5, 0, 5]) e.box([M, 0, 0.112], [0.055, 11, 0.016], k);
    for (const M of [-5.5, 5.5]) e.box([0, M, 0.112], [10, 0.055, 0.016], k);
    e.ring([0, 0], 1.25, 1.25, 0.104, 0.121, 0.055, k, 40);
    for (const M of [-5.7, 5.7]) e.rod([0, M, 0.08], [0, M, 1.25], 0.045, k, void 0, 8);
    for (const M of [0.55, 0.75, 0.95, 1.15]) e.rod([0, -5.7, M], [0, 5.7, M], 0.012, Ft, void 0, 4);
    for (let M = 0; M < 57; M++) e.rod([0, -5.6 + M * 0.2, 0.55], [0, -5.6 + M * 0.2, 1.15], 0.01, Ft, void 0, 4);
    for (const M of [-7.2, 7.2]) {
      for (const y of [-6.5, -3.25, 0, 3.25, 6.5]) e.rod([y, M, 0.04], [y, M, 3], 0.05, k, void 0, 8);
      for (const y of [0.3, 0.6, 0.9, 1.2, 1.5, 1.8, 2.1, 2.4, 2.7, 3]) e.rod([-6.5, M, y], [6.5, M, y], 0.012, Ft, void 0, 4);
      for (let y = 0; y < 45; y++) e.rod([-6.5 + y * 13 / 44, M, 0.1], [-6.5 + y * 13 / 44, M, 3], 0.01, Ft, void 0, 4);
    }
    const a = eo.move.AMC_G04_AM_SPORT_COURT, _ = [a[0], a[1], a[2] + 0.01];
    t.emit(e, "AMC_G04_AM_SPORT_COURT", t.amMats, "amenities", _);
  }
  {
    const e = new N();
    e.prism(Kt(10, 6, 2.7), 0, 0.07, _o);
    for (const [a, _] of [[-2, -1], [2, 1]])
      e.rod([a, _, 0.07], [a, _, 0.08], 0.1, no, void 0, 16), e.rod([a, _, 0.08], [a, _, 1], 0.015, dt, void 0, 6), e.box([a + 0.14, _, 0.9], [0.28, 0.02, 0.18], i0);
    t.emit(e, "AMC_G04_AM_PUTTING_GREEN", t.amMats, "amenities", [92, 0, 54.92]);
    for (const a of [-1, 1]) {
      for (const _ of [86, 90])
        n("SOFA", [_, a * 7, 54.92], a > 0 ? 0 : Math.PI), n("PLANTER", [_, a * 9, 54.92]);
      n("PARASOL", [88, a * 8, 54.92]);
    }
  }
  for (const e of [-1, 1]) {
    let a = 0;
    for (let _ = -115; _ < -25; _ += 8, a++)
      if (n("LAMP", [_, e * 18.65, 43.51]), a % 3 === 0) n("PLANTER", [_, e * 17.8, 43.51]);
      else if (a % 3 === 1) for (const M of [-0.48, 0.48]) n("RAFT", [_ + M, e * 17.5, 43.51]);
      else n("SOFA", [_, e * 18, 43.51], e > 0 ? 0 : Math.PI);
    for (const _ of [-140, -123, -20, 2])
      n("LAMP", [_, e * 18, 43.51]), n("BIN", [_ + 0.7, e * 18, 43.51]);
  }
  [[-78, -8], [-78, 8], [-44, -7], [-44, 7]].forEach(([e, a], _) => {
    const M = new N();
    M.roundedBox([0, 0, 0.6], [2.8, 1.8, 1.2], 0.08, k);
    for (const y of [-0.7, 0.7]) {
      M.rod([y, 0, 1.2], [y, 0, 1.26], 0.5, no, void 0, 24);
      for (let i = 0; i < 8; i++) {
        const G = i * Math.PI / 4;
        M.rod([y, 0, 1.29], [y + 0.44 * Math.cos(G), 0.44 * Math.sin(G), 1.29], 0.018, dt, void 0, 5);
      }
    }
    for (let y = 0; y < 12; y++) M.box([0, -0.916, 0.16 + y * 0.075], [2.45, 0.04, 0.025], no);
    t.emit(M, `AMC_G04_AM_HVAC_${_}`, t.amMats, "amenities", [e, a, 55.2]);
  }), [[-87, 0, 50.84], [55, 0, 54.92]].forEach(([e, a, _], M) => {
    const y = new N();
    y.roundedBox([0, 0, 0.09], [1.5, 1.3, 0.18], 0.12, k);
    for (const i of [-0.48, 0.48]) y.rod([-0.25, i, 0.18], [0.25, i, 0.18], 0.035, dt, void 0, 8);
    t.emit(y, `AMC_G04_AM_ACCESS_HATCH_${M}`, t.amMats, "amenities", [e, a, _]);
  });
  for (const e of Bt.decks) {
    if (!["L2", "L3", "L4", "L5", "L6", "L7"].includes(e.id)) continue;
    let a = e.aft + e.corner + Bt.special.bare_end_length;
    (e.id === "L6" || e.id === "L7") && (a = Math.max(a, 23));
    const _ = Math.min(85, e.front - e.front_depth - Bt.special.bare_end_length);
    for (; a + 3.1 < _; a += 3.1)
      for (const M of [-1, 1]) {
        const y = M * (e.half_width - 1.02), i = e.z + 0.28;
        n("BALCONY_TABLE", [a + 1.55, y, i]);
        for (let G = 0; G < 2; G++) n("BALCONY_CHAIR", [a + (G === 0 ? 0.75 : 2.35), y, i], G === 0 ? Math.PI : 0);
      }
  }
  [[-122, -10, 43.52], [-22, 10, 43.52], [6, -9, 47.04]].forEach(([e, a, _], M) => {
    const y = new N();
    y.roundedBox([0, 0, 0.85], [1.2, 0.55, 1.7], 0.08, k);
    for (const i of [0.35, 0.85, 1.35]) {
      y.box([-0.615, 0, i], [0.025, 0.45, 0.37], Qt);
      for (let G = 0; G < 3; G++) y.rod([-0.66, -0.14 + G * 0.14, i + 0.03], [-0.83, -0.14 + G * 0.14, i + 0.03], 0.055, jt, void 0, 10);
    }
    t.emit(y, `AMC_G04_AM_TOWEL_STATION_${M}`, t.amMats, "amenities", [e, a, _]);
  });
  for (const e of [-1, 1]) {
    const a = new N();
    a.rod([0, 0, 0], [0, 0, 0.08], 0.3, dt, void 0, 20), a.rod([0, 0, 0.08], [0, 0, 1.2], 0.07, dt, void 0, 12);
    for (const _ of [-0.12, 0.12])
      a.rod([-0.18, _, 1.3], [0.4, _, 1.44], 0.085, dt, void 0, 12), a.rod([0.39, _, 1.437], [0.42, _, 1.445], 0.075, no, void 0, 12);
    t.emit(a, `AMC_G04_AM_BINOCULAR_${e}`, t.amMats, "amenities", [98, e * 6, 54.92], e * 0.45);
  }
  const p = (e, a, _, M, y, i, G = 1.3) => {
    const O = Math.ceil((i - y) / 0.17);
    for (let d = 0; d < O; d++) {
      const b = (d + 0.5) / O, h = y + (i - y) * (d + 1) / O;
      e.box([a + (_ - a) * b, M, h - 0.06], [Math.abs(_ - a) / O + 0.015, G, 0.12], k);
    }
    for (const d of [M - G / 2, M + G / 2]) {
      e.rod([a, d, y - 0.1], [_, d, i - 0.1], 0.09, k, void 0, 8);
      for (const b of [0.5, 1]) e.rod([a, d, y + b], [_, d, i + b], 0.033, dt, void 0, 8);
      for (let b = 0; b <= O; b += 3) {
        const h = b / O, w = a + (_ - a) * h, S = y + (i - y) * h;
        e.rod([w, d, S], [w, d, S + 1], 0.028, k, void 0, 6);
      }
    }
  };
  for (const e of [-1, 1]) {
    const a = new N();
    p(a, -2.7, 4.3, e * 11.5, 43.52, 47.04), a.box([4.8, e * 11.5, 47], [1, 1.4, 0.08], k), t.emit(a, `AMC_G04_AM_LIDO_SKY_STAIR_${e}`, t.amMats, "amenities"), R(`SKY_LOUNGE${e}`, 65, e * 14, 54.92, 14, 2.5);
    for (const _ of [60, 65, 70]) n("SOFA", [_, e * 14, 54.92], e > 0 ? 0 : Math.PI);
  }
  {
    const e = new N();
    p(e, -43, -35, -17.2, 43.48, 47), p(e, -35, -43, -17.2, 47, 50.8);
    for (const [a, _] of [[-35, 47], [-43, 50.8]]) {
      e.box([a, -17.2, _ - 0.09], [1.6, 1.5, 0.18], k);
      for (const M of [-17.8, -16.6]) e.rod([a, M, 43.48], [a, M, _ - 0.18], 0.1, k, void 0, 10);
    }
    e.box([-43, -15.5, 50.71], [1.5, 3.4, 0.18], k), Zt(e, [[-43.75, -17.2], [-43.75, -14]], 50.8), Zt(e, [[-42.25, -17.2], [-42.25, -14]], 50.8), t.emit(e, "AMC_G04_AM_AFT_PUBLIC_STAIR", t.amMats, "amenities");
  }
  const l = t.group("waterpark"), m = eo.deck, [g, x] = m.x, [E, I] = m.y, C = m.z;
  {
    const e = new N();
    for (const [d, b, h, w] of [[g, 4.7, E, I], [13.5, x, E, I], [4.7, 13.5, E, -10], [4.7, 13.5, -8, I]])
      e.box([(d + b) / 2, (h + w) / 2, C - 0.15], [b - d, w - h, 0.3], k);
    t.emit(e, "AMC_G04_WP_DECK", t.wpMats, "waterpark");
    const a = new N(), _ = Math.ceil((I - E) / 0.26), M = Math.ceil((x - g) / 3);
    for (let d = 0; d < _; d++) {
      const b = E + d * 0.26 + 0.13;
      for (let h = 0; h < M; h++) {
        const w = g + h * 3, S = Math.min(x, w + 3);
        b > -10 && b < -8 && w < 13.5 && S > 4.7 || a.box([(w + S) / 2, b, C + 0.035], [S - w - 0.014, 0.248, 0.05], [Qt, Qo, vo][(d + h) % 3]);
      }
    }
    t.emit(a, "AMC_G04_WP_PAVING", t.wpMats, "waterpark");
    const y = [...r.surfaceMeshes.entries()].filter(([d]) => d.includes("DECK") || d.includes("HEADER") || d.includes("ROOF")).map(([, d]) => Uo(d)), i = new N(), G = new W.Vector3(0, 0, -1);
    for (const d of [3.5, 16, 28, 39])
      for (const b of [-10.8, 11.3]) {
        let h = 47;
        const w = new W.Vector3(d, b, 51.1);
        for (const S of y) {
          const v = S.raycast(w, G, 10);
          v && v.z > h && (h = v.z);
        }
        i.box([d, b, h + 0.06], [0.8, 0.8, 0.12], k), i.rod([d, b, h + 0.12], [d, b, C - 0.31], 0.17, k, void 0, 12);
      }
    t.emit(i, "AMC_G04_WP_DECK_COLUMNS", t.wpMats, "waterpark");
    const O = new N();
    Zt(O, [[g, E], [x, E], [x, I], [g, I], [g, E]], C + 0.05), Zt(O, [[4.7, -8], [4.7, -10], [13.5, -10]], C + 0.05), Zt(O, [[4.7, -8], [13.5, -8]], C + 0.05), t.emit(O, "AMC_G04_WP_DECK_RAIL", t.wpMats, "waterpark");
  }
  const z = (e, a, _, M, y, i = 1.4) => {
    const G = new W.Vector3(a[0], a[1], M), O = new W.Vector3(_[0], _[1], y), d = O.clone().sub(G), b = new W.Vector3(-d.y, d.x, 0).normalize(), h = Math.ceil((y - M) / 0.19), w = Math.hypot(d.x, d.y) / h;
    for (let S = 0; S < h; S++) {
      const v = G.clone().lerp(O, (S + 0.5) / h);
      v.z = M + (y - M) * (S + 1) / h - 0.07, e.box([v.x, v.y, v.z], [w + 0.035, i, 0.14], k);
    }
    for (const S of [-1, 1]) {
      const v = G.clone().addScaledVector(b, S * i / 2), Z = O.clone().addScaledVector(b, S * i / 2);
      e.rod([v.x, v.y, v.z - 0.17], [Z.x, Z.y, Z.z - 0.17], 0.085, k, void 0, 8);
      for (const q of [0.48, 1.05]) e.rod([v.x, v.y, v.z + q], [Z.x, Z.y, Z.z + q], 0.032, k, void 0, 8);
      for (let q = 0; q <= h; q += 3) {
        const $ = v.clone().lerp(Z, q / h);
        e.rod([$.x, $.y, $.z], [$.x, $.y, $.z + 1.05], 0.032, k, void 0, 8);
      }
    }
  };
  {
    const e = new N(), a = 62.02;
    e.box([36, -1, a - 0.14], [4.6, 9, 0.28], k);
    for (const M of [33.9, 38.1])
      for (const y of [-5.3, 3.3]) {
        e.box([M, y, C + 0.06], [0.8, 0.8, 0.12], k), e.rod([M, y, C + 0.12], [M, y, a - 0.28], 0.15, k, void 0, 12);
        for (const i of [C + 1, C + 4.5, C + 8]) e.rod([M, y, i], [M < 36 ? 38.1 : 33.9, y, i + 2.5], 0.055, k, void 0, 8);
      }
    for (const M of [33.7, 38.3]) Zt(e, [[M, -5.5], [M, 3.5]], a);
    for (const M of [-5.5, 3.5]) {
      Zt(e, [[33.7, M], [34.3, M]], a), Zt(e, [[37.7, M], [38.3, M]], a);
      for (const y of [34.3, 37.7]) e.rod([y, M, a], [y, M, a + 2.3], 0.045, k, void 0, 8);
      e.rod([34.3, M, a + 2.3], [37.7, M, a + 2.3], 0.045, k, void 0, 8);
    }
    for (let M = 0; M < 6; M++) {
      const y = C + (a - C) * M / 6, i = C + (a - C) * (M + 1) / 6, [G, O] = M % 2 === 0 ? [[33.9, -2], [38.1, -2]] : [[38.1, 0.1], [33.9, 0.1]];
      z(e, G, O, y, i, 1.35), e.box([O[0], -0.95, i - 0.09], [1.45, 3.45, 0.18], k);
    }
    for (const M of [33.9, 38.1]) for (const y of [-5.3, 3.3]) e.rod([M, y, a], [M, y, 65.3], 0.085, k, void 0, 10);
    e.box([36, -1, 65.38], [5.1, 9.6, 0.18], k), t.emit(e, "AMC_G04_WP_START_TOWER", t.wpMats, "waterpark");
    const _ = new N();
    z(_, [5.15, -9], [13.15, -9], 47.04, C, 1.35), _.box([13.65, -9, C - 0.07], [1, 1.45, 0.14], k), _.box([5.15, -10.3, 47], [1.4, 2.6, 0.08], k), t.emit(_, "AMC_G04_WP_PUBLIC_ACCESS_STAIR", t.wpMats, "waterpark");
  }
  const j = {}, H = new N(), P = new N();
  for (const [e, a] of Object.entries(eo.routes)) {
    const _ = t0(a.points);
    j[e] = _;
    const M = a.radius, y = e === "BLUE" ? Po : co;
    let i = _.length - 1;
    if (a.open_end) {
      let b = 0;
      for (; i > 1 && b < a.open_end; )
        b += _[i].distanceTo(_[i - 1]), i--;
    }
    t.emit(o0(_.slice(0, i + 1), M, y, !0), `AMC_G04_WP_TUBE_${e}`, t.wpMats, "waterpark"), i < _.length - 1 && t.emit(o0(_.slice(i), M, y, !1, 0.065, 16), `AMC_G04_WP_FLUME_${e}`, t.wpMats, "waterpark");
    const G = Bo(_);
    let O = 0, d = -100;
    for (let b = 0; b < _.length; b++) {
      const h = _[b], [w, S, v] = G[b];
      if (b > 0 && (O += h.distanceTo(_[b - 1])), O - d > 2.6 && b > 1 && b < i - 1) {
        const Z = [
          [M + 0.1, -0.04],
          [M + 0.1, 0.04],
          [M + 0.065, 0.04],
          [M + 0.065, -0.04]
        ].map(
          ([$, ot]) => Array.from({ length: 32 }, (J, et) => {
            const lt = et * it / 32, st = h.clone().addScaledVector(v, ot).addScaledVector(w, Math.cos(lt) * $).addScaledVector(S, Math.sin(lt) * $);
            return [st.x, st.y, st.z];
          })
        ), q = H.v.length;
        H.loft(Z, ko, !1);
        for (let $ = 0; $ < 32; $++)
          H.f.push([q + 96 + $, q + 96 + ($ + 1) % 32, q + ($ + 1) % 32, q + $]), H.mi.push(ko), H.smooth.push(!0);
        d = O;
      }
    }
    for (let b = 12; b < i; b += 22) {
      const h = _[b], w = h.z - M - 0.4;
      if (e === "BOWL_EXIT" || w < 52) continue;
      const [S] = G[b];
      let v = null;
      for (const Z of [-1, 1]) {
        const q = h.clone().addScaledVector(S, Z * (M + 1.15));
        if (!(q.x > 3 && q.x < 39 && q.y > -11 && q.y < 11.5)) continue;
        let $ = Math.hypot(q.x - 24, q.y - 5) < 6;
        if (!$)
          for (const ot of Object.values(eo.routes)) {
            for (const J of t0(ot.points, 0.6))
              if (J.z > 51.3 && J.z < w + ot.radius && Math.hypot(q.x - J.x, q.y - J.y) < ot.radius + 0.32) {
                $ = !0;
                break;
              }
            if ($) break;
          }
        if (!$) {
          v = q;
          break;
        }
      }
      v && (P.box([v.x, v.y, 51.44], [0.65, 0.65, 0.12], k), P.rod([v.x, v.y, 51.5], [v.x, v.y, w - 0.13], 0.115, k, void 0, 10), P.rod([v.x, v.y, w - 0.13], [h.x, h.y, w - 0.13], 0.1, k, void 0, 10));
    }
  }
  t.emit(H, "AMC_G04_WP_PIPE_FLANGES", t.wpMats, "waterpark"), t.emit(P, "AMC_G04_WP_PIPE_SUPPORTS", t.wpMats, "waterpark");
  {
    const [e, a] = eo.bowl.center, _ = eo.bowl.profile, M = eo.bowl.segments, y = [..._, ...[..._].reverse().map(([Q, ht]) => [Q + 0.09, ht - 0.09])], i = new N(), G = y.map(
      ([Q, ht]) => Array.from({ length: M }, (xt, Lt) => [e + Q * Math.cos(Lt * it / M), a + Q * Math.sin(Lt * it / M), ht])
    ), O = i.v.length;
    i.loft(G, co, !1);
    const d = (y.length - 1) * M;
    for (let Q = 0; Q < M; Q++)
      i.f.push([O + d + Q, O + d + (Q + 1) % M, O + (Q + 1) % M, O + Q]), i.mi.push(co), i.smooth.push(!0);
    for (let Q = _.length; Q < y.length - 1; Q++)
      for (let ht = 0; ht < M; ht++) i.mi[Q * M + ht] = Math.floor(ht / 8) % 4 === 0 ? co : Po;
    const b = i.buildGeometry(), h = j.BOWL_FEED, w = [...h.slice(-16), h[h.length - 1].clone().addScaledVector(h[h.length - 1].clone().sub(h[h.length - 2]).normalize(), 0.025)], S = Bo(w), v = new N();
    v.loft(
      w.map((Q, ht) => {
        const [xt, Lt] = S[ht];
        return Array.from({ length: 32 }, (Ot, vt) => {
          const Ut = vt * it / 32, Vt = Q.clone().addScaledVector(xt, Math.cos(Ut) * 0.935).addScaledVector(Lt, Math.sin(Ut) * 0.935);
          return [Vt.x, Vt.y, Vt.z];
        });
      }),
      0
    );
    const Z = v.buildGeometry(), q = _0(b, Z, "subtract");
    b.dispose(), Z.dispose();
    const $ = q.index ? q.toNonIndexed() : q;
    $ !== q && q.dispose();
    const ot = $.getAttribute("position"), J = [..._].reverse().map(([Q, ht]) => [Q + 0.09, ht - 0.09]), et = (Q, ht, xt) => {
      let Lt = 1 / 0;
      for (let Ot = 0; Ot < xt.length - 1; Ot++) {
        const [vt, Ut] = xt[Ot], [Vt, qt] = xt[Ot + 1], $t = Vt - vt, Et = qt - Ut, ao = Math.max(0, Math.min(1, ((Q - vt) * $t + (ht - Ut) * Et) / ($t * $t + Et * Et || 1))), Xt = Math.hypot(Q - (vt + ao * $t), ht - (Ut + ao * Et));
        Xt < Lt && (Lt = Xt);
      }
      return Lt;
    }, lt = [], st = [];
    for (let Q = 0; Q + 2 < ot.count; Q += 3) {
      const ht = (ot.getX(Q) + ot.getX(Q + 1) + ot.getX(Q + 2)) / 3 - e, xt = (ot.getY(Q) + ot.getY(Q + 1) + ot.getY(Q + 2)) / 3 - a, Lt = (ot.getZ(Q) + ot.getZ(Q + 1) + ot.getZ(Q + 2)) / 3, Ot = Math.hypot(ht, xt), vt = et(Ot, Lt, J) + 1e-4 < et(Ot, Lt, _), Ut = (Math.atan2(xt, ht) % it + it) % it, Vt = Math.floor(Ut / it * M);
      (!vt || Math.floor(Vt / 8) % 4 === 0 ? lt : st).push(Q, Q + 1, Q + 2);
    }
    const wt = new Uint32Array([...lt, ...st]);
    $.setIndex(new W.BufferAttribute(wt, 1)), $.clearGroups(), lt.length && $.addGroup(0, lt.length, 0), st.length && $.addGroup(lt.length, st.length, 1);
    const ut = new W.Mesh($, [t.wpMats[co], t.wpMats[Po]]);
    ut.name = "AMC_G04_WP_VORTEX_BOWL", ut.castShadow = !0, ut.receiveShadow = !0, l.add(ut);
    const gt = new N();
    for (let Q = 0; Q < 12; Q++) {
      if (Q === 6 || Q === 8 || Q === 9) continue;
      const ht = Q * it / 12, xt = 5.55, Lt = e + xt * Math.cos(ht), Ot = a + xt * Math.sin(ht);
      gt.rod([Lt, Ot, 51.4], [Lt, Ot, 58.75], 0.105, k, void 0, 10), gt.box([Lt, Ot, 51.44], [0.6, 0.6, 0.12], k), gt.rod([Lt, Ot, 54], [e + 3.3 * Math.cos(ht), a + 3.3 * Math.sin(ht), 57.3], 0.075, k, void 0, 8);
    }
    t.emit(gt, "AMC_G04_WP_BOWL_FRAME", t.wpMats, "waterpark");
    const Ct = new N();
    Ct.prism(Kt(9, 2.4, 0.14), 0, 0.12, yo);
    for (const Q of [-1.09, 1.09]) Ct.roundedBox([0, Q, 0.55], [9, 0.22, 0.9], 0.08, k);
    Ct.roundedBox([-4.39, 0, 0.55], [0.22, 2.4, 0.9], 0.08, k), Ct.prism(Kt(8.6, 1.94, 0.14), 0.7, 0.73, So);
    for (const [Q, ht] of [["BLUE", -6], ["BOWL", 5]])
      t.emit(Ct, `AMC_G04_WP_RUNOUT_${Q}`, t.wpMats, "waterpark", [7, ht, 51.35]);
    const bt = new N();
    for (const Q of [-6, 5]) for (const ht of [4, 5, 6, 7, 8, 9, 10]) bt.box([ht, Q + 1.5, 51.405], [0.045, 0.25, 0.025], dt);
    t.emit(bt, "AMC_G04_WP_RUNOUT_DRAINS", t.wpMats, "waterpark");
  }
  {
    const e = new N();
    for (const [_, M] of [[4, 0], [30, 11], [15, 11]]) {
      e.box([_, M, 52.05], [1, 0.38, 1.3], k);
      for (let y = 0; y < 6; y++) e.box([_, M - 0.2, 51.64 + y * 0.16], [0.86, 0.028, 0.055], Ft);
    }
    t.emit(e, "AMC_G04_WP_SERVICE_LOCKERS", t.wpMats, "waterpark");
    const a = new N();
    for (const [_, M] of [[4, -10.8], [4, 11.4], [38, -10.8], [38, 11.4]])
      a.rod([_, M, 51.4], [_, M, 54.1], 0.055, k, void 0, 10), a.box([_, M, 54.15], [0.4, 0.4, 0.12], c0);
    t.emit(a, "AMC_G04_WP_DECK_LIGHTS", t.wpMats, "waterpark");
    for (const _ of [-1, 1])
      for (const M of [-106, -102, -98, -94, -90]) n("LOUNGER", [M, _ * 9, 50.84], _ > 0 ? 0 : Math.PI);
  }
  for (const [e, a] of s.entries()) {
    const _ = c[e];
    if (!_ || !a.length) continue;
    const M = s0(_, t.amMats), y = Oo(`AMC_G04_AM_INST_${e}`, M.geometry, M.material, a);
    (e === "BALCONY_CHAIR" || e === "BALCONY_TABLE" || e === "BIN" || e === "LIFERING") && (y.castShadow = !1), o.add(y);
  }
}
const xe = { windlasses: [[147, -3], [147, 3]], bollards: [[140, -7], [140, 7], [150, -5], [150, 5], [156, -2.5], [156, 2.5]], aft_stations: [[-149, -13], [-149, 13], [-154, -8], [-154, 8]], anchors: [[138, -1, 10], [138, 1, 10]], pods: [[-136, -7], [-136, 7]] }, ye = {
  equipment: xe
}, fo = ye, St = 0, Pt = 1, ro = 2, Go = 3, Ro = 4, Re = 5, Do = 6, Oe = 7, Ce = 8, Io = 9;
function e0(t, r, o, c = 0.12) {
  const s = new W.Vector3(...r), n = new W.Vector3(...o), f = n.clone().sub(s).normalize(), R = new W.Vector3().crossVectors(f, new W.Vector3(0, 0, 1)).normalize(), p = Math.max(2, Math.floor(n.distanceTo(s) / 0.23));
  for (let l = 0; l < p; l++) {
    const m = s.clone().lerp(n, l / (p - 1)), g = l % 2 ? R : new W.Vector3(0, 0, 1), x = Array.from({ length: 12 }, (E, I) => {
      const C = I * it / 12, z = m.clone().addScaledVector(f, 0.17 * Math.cos(C)).addScaledVector(g, c * Math.sin(C));
      return [z.x, z.y, z.z];
    });
    for (let E = 0; E < 12; E++) t.rod(x[E], x[(E + 1) % 12], 0.032, Pt, void 0, 6);
  }
}
function Le(t, r) {
  const c = Uo(r.hullMesh).bvh, s = (l, m, g) => {
    const x = new W.Ray(l, m.clone().normalize()), E = c.raycastFirst(x, W.DoubleSide);
    if (!E || E.distance > g) return null;
    const I = E.face ? E.face.normal.clone() : new W.Vector3(0, 0, 1);
    return I.dot(x.direction) > 0 && I.negate(), { point: E.point.clone(), normal: I.normalize() };
  }, n = (l, m, g, x, E = "outfitting") => {
    const I = s(new W.Vector3(g, x, 30), new W.Vector3(0, 0, -1), 40), C = I ? I.point : new W.Vector3(g, x, 23.6), z = I ? I.normal : new W.Vector3(0, 0, 1);
    t.emit(l, m, t.outMats, E, [C.x, C.y, C.z]).quaternion.setFromUnitVectors(new W.Vector3(0, 0, 1), z);
  };
  fo.equipment.windlasses.forEach(([l, m], g) => {
    const x = new N();
    x.box([0, 0, 0.14], [3.4, 2, 0.28], Do);
    for (const E of [-0.7, 0.7]) {
      x.box([0, E, 0.6], [0.4, 0.25, 0.9], St), x.rod([0, E - 0.28, 1.08], [0, E + 0.28, 1.08], 0.63, ro, void 0, 24), x.rod([0, E - 0.3, 1.08], [0, E + 0.3, 1.08], 0.26, Pt, void 0, 20);
      for (let I = 0; I < 18; I++) {
        const C = I * Math.PI / 9;
        x.box([0.61 * Math.cos(C), E, 1.08 + 0.61 * Math.sin(C)], [0.13, 0.34, 0.13], Pt);
      }
    }
    x.rod([0, -1.15, 1.08], [0, 1.15, 1.08], 0.12, ro, void 0, 12), x.box([-1, 0, 0.7], [1, 0.9, 0.8], St);
    for (let E = 0; E < 7; E++) x.box([-1.52, 0, 0.4 + E * 0.1], [0.04, 0.75, 0.03], Pt);
    e0(x, [0.65, 0.7, 0.4], [4, 0.7, 0.15]), e0(x, [0.65, -0.7, 0.4], [4, -0.7, 0.15]), n(x, `AMC_OUT_WINDLASS_${g}`, l, m);
  }), [...fo.equipment.bollards, ...fo.equipment.aft_stations].forEach(([l, m], g) => {
    const x = new N();
    x.box([0, 0, 0.08], [1.7, 0.85, 0.16], St);
    for (const E of [-0.48, 0.48])
      x.rod([E, 0, 0.16], [E, 0, 1], 0.22, Pt, void 0, 16), x.rod([E, 0, 0.94], [E, 0, 1.06], 0.3, Pt, void 0, 16);
    n(x, `AMC_OUT_BOLLARD_${g}`, l, m);
  }), [[142, -4], [142, 4], [-146, -12], [-146, 12]].forEach(([l, m], g) => {
    const x = new N();
    x.box([0, 0, 0.1], [2.4, 1.5, 0.2], Do);
    for (const E of [-0.52, 0.52])
      x.box([0, E, 0.55], [0.32, 0.24, 0.85], St), x.rod([0, E - 0.12, 0.95], [0, E + 0.12, 0.95], 0.59, ro, void 0, 20);
    x.rod([0, -0.58, 0.95], [0, 0.58, 0.95], 0.34, Pt, void 0, 24);
    for (let E = 0; E < 11; E++) {
      const I = E * 0.08 - 0.4;
      x.rod([0, I, 0.95], [0, I + 0.03, 0.95], 0.36, Re, void 0, 20);
    }
    n(x, `AMC_OUT_MOORING_WINCH_${g}`, l, m);
  }), [[154, -3], [154, 3], [144, -8], [144, 8], [-154, -11], [-154, 11]].forEach(([l, m], g) => {
    const x = new N();
    x.box([0, 0, 0.07], [1.55, 0.7, 0.14], St);
    for (const E of [-0.5, 0.5]) x.rod([E, 0, 0.14], [E, 0, 0.74], 0.17, Pt, void 0, 16);
    x.rod([-0.5, 0, 0.75], [0.5, 0, 0.75], 0.12, ro, void 0, 12), n(x, `AMC_OUT_FAIRLEAD_${g}`, l, m);
  }), [[140, 0], [151, 0], [-149, 0], [-146, -5], [-146, 5]].forEach(([l, m], g) => {
    const x = new N();
    x.box([0, 0, 0.13], [1.8, 1.35, 0.26], St), x.box([0, 0, 0.285], [1.68, 1.23, 0.05], Do);
    for (const E of [-0.47, 0.47]) x.rod([-0.2, E, 0.34], [0.2, E, 0.34], 0.028, ro, void 0, 8);
    n(x, `AMC_OUT_HATCH_${g}`, l, m);
  }), [[139, -5], [139, 5], [-145, -7], [-145, 7]].forEach(([l, m], g) => {
    const x = new N();
    x.rod([0, 0, 0], [0, 0, 1.3], 0.2, St, void 0, 20), x.rod([0, 0, 1.26], [0, 0, 1.48], 0.47, St, void 0, 24);
    for (let E = 0; E < 12; E++) {
      const I = E * Math.PI / 6;
      x.rod([0.35 * Math.cos(I), 0.35 * Math.sin(I), 1.05], [0.35 * Math.cos(I), 0.35 * Math.sin(I), 1.25], 0.018, Pt, void 0, 6);
    }
    n(x, `AMC_OUT_VENT_${g}`, l, m);
  });
  {
    const l = new N();
    for (const E of [-1, 1]) {
      const I = [];
      for (let C = 138; C <= 158; C++) {
        const z = s(new W.Vector3(C, E * 35, 22), new W.Vector3(0, -E, 0), 35);
        if (!z) continue;
        const j = z.point.y * 0.94, H = s(new W.Vector3(C, j, 30), new W.Vector3(0, 0, -1), 40);
        H && I.push(H.point);
      }
      for (let C = 0; C < I.length - 1; C++) {
        const z = I[C], j = I[C + 1];
        for (const H of [0.4, 0.75, 1.1]) l.rod([z.x, z.y, z.z + H], [j.x, j.y, j.z + H], 0.028, St, void 0, 6);
        l.rod([z.x, z.y, z.z], [z.x, z.y, z.z + 1.1], 0.035, St, void 0, 8);
      }
    }
    t.emit(l, "AMC_OUT_FORE_RAIL", t.outMats, "outfitting");
    const m = s(new W.Vector3(157, 0, 30), new W.Vector3(0, 0, -1), 40), g = m ? m.point : new W.Vector3(157, 0, 21.8), x = new N();
    x.rod([0, 0, 0], [0, 0, 5.1], 0.085, St, 0.025, 12), x.rod([0, -1.1, 3.5], [0, 1.1, 3.5], 0.03, St, void 0, 8), t.emit(x, "AMC_OUT_JACKSTAFF", t.outMats, "outfitting", [g.x, g.y, g.z]);
  }
  for (const [l, m, g] of fo.equipment.anchors) {
    const x = s(new W.Vector3(l, m * 40, g), new W.Vector3(0, -m, 0), 45);
    if (!x) continue;
    const { point: E, normal: I } = x, C = new W.Vector3(0, 0, 1), z = C.clone().addScaledVector(I, -C.dot(I)).normalize(), j = new W.Vector3().crossVectors(I, z).normalize(), H = new W.Matrix4().makeBasis(j, I, z), P = new N();
    P.rod([0, -0.02, 0.1], [0, 0.06, 0.1], 0.66, Pt, void 0, 32);
    for (let _ = 0; _ < 32; _++) {
      const M = _ * it / 32, y = (_ + 1) * it / 32;
      P.rod([0.86 * Math.cos(M), 0.12, 0.1 + 0.86 * Math.sin(M)], [0.86 * Math.cos(y), 0.12, 0.1 + 0.86 * Math.sin(y)], 0.075, St, void 0, 8);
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
    t.emit(P, `AMC_OUT_ANCHOR_${m > 0 ? "P" : "S"}`, t.outMats, "outfitting", [e.x, e.y, e.z]).quaternion.setFromRotationMatrix(H);
  }
  const f = [];
  for (const [l, m] of fo.equipment.pods) {
    const g = m > 0 ? "P" : "S", x = m > 0 ? "p" : "s", E = s(new W.Vector3(l, m, -15), new W.Vector3(0, 0, 1), 20), I = E ? E.point.z - 0.1 : -4.8, C = Co(`AMC_OUT_POD_${g}`, t.group("propulsion"), [l, m, I]), z = new N();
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
        ([P, e]) => Array.from({ length: 32 }, (a, _) => [P, e * Math.cos(_ * it / 32), -2 + e * Math.sin(_ * it / 32)])
      ),
      Ro
    ), t.emit(z, `AMC_OUT_POD_${g}_HOUSING`, t.outMats, "propulsion", [0, 0, 0], 0, C.content);
    const j = Co(`AMC_OUT_PROP_${g}`, C.content, [1.85, 0, -2]), H = new N();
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
          ([a, _, M, y]) => Array.from({ length: 12 }, (i, G) => {
            const O = G * it / 12, d = _ * Math.cos(O), b = 0.055 * Math.sin(O), h = d * Math.sin(y) + b * Math.cos(y), w = d * Math.cos(y) - b * Math.sin(y) + M;
            return [h, a * Math.cos(e) - w * Math.sin(e), a * Math.sin(e) + w * Math.cos(e)];
          })
        ),
        Go
      );
    }
    t.emit(H, `AMC_OUT_PROP_${g}_BLADES`, t.outMats, "propulsion", [0, 0, 0], 0, j.content), f.push({
      side: x,
      podPivot: C.joint,
      propPivot: j.joint,
      pivotSceneM: [m, I, l],
      propSceneM: [m, I - 2, l + 1.85]
    });
  }
  const R = [], p = t.group("stabilizers");
  for (const l of [1, -1]) {
    const m = l > 0 ? "PORT" : "STARBOARD", g = -15.25, x = -5.6, E = s(new W.Vector3(g, l * 30, x), new W.Vector3(0, -l, 0), 30), I = E ? Math.abs(E.point.y) : 17.6, C = new N();
    C.box([g, l * (I - 0.15), x], [4.2, 0.45, 0.95], Pt), t.emit(C, `AMC_STABILIZER_BOX_${m}`, t.outMats, "stabilizers", [0, 0, 0], 0, p);
    const z = Co(`FIN_${m}`, p, [g, l * (I - 0.12), x]), j = new N();
    j.rod([0, -l * 0.25, 0], [0, l * 0.35, 0], 0.28, ro, void 0, 20);
    const H = 24, P = [
      [0.05, 1.75, 0.26],
      [1.4, 1.55, 0.21],
      [3, 1.32, 0.15],
      [4.2, 1.05, 0.09]
    ];
    j.loft(
      P.map(
        ([a, _, M]) => Array.from({ length: H }, (y, i) => {
          const G = i * it / H, O = _ * Math.cos(G), d = M * Math.sin(G) * (1 - 0.25 * Math.cos(G));
          return [O, l * a, d];
        })
      ),
      Ro,
      !0,
      !0
    );
    const e = t.emit(j, `FIN_${m}_FOIL`, t.outMats, "stabilizers", [0, 0, 0], 0, z.content);
    e && (e.material = Array.isArray(e.material) ? e.material.map((a) => a.clone()) : e.material.clone()), R.push({ side: l > 0 ? "p" : "s", finPivot: z.joint });
  }
  for (const l of [-1, 1]) {
    const m = new N();
    m.box([0, 0, 0], [0.6, 0.45, 0.16], St), m.rod([0, 0, 0.08], [0, 0, 0.32], 0.14, l > 0 ? Oe : Ce, void 0, 20), t.emit(m, `AMC_OUT_NAV_${l > 0 ? "PORT_RED" : "STARBOARD_GREEN"}`, t.outMats, "outfitting", [114, l * 23.18, 33.1]);
  }
  {
    const l = new N();
    l.rod([0, 0, 0], [0, 0, 4.7], 0.055, St, 0.025, 12), t.emit(l, "AMC_OUT_ENSIGN_STAFF", t.outMats, "outfitting", [-141.5, 0, 43.48]);
    const m = new N(), g = 16, x = 8;
    for (const z of [-1, 1])
      for (let j = 0; j <= x; j++)
        for (let H = 0; H <= g; H++) {
          const P = H / g, e = j / x;
          m.v.push([-2.4 * P, 0.19 * Math.sin(P * 7 + e * 0.5) * P + z * 6e-3, 1.5 * e - 0.12 * P]);
        }
    const E = (g + 1) * (x + 1);
    for (let z = 0; z < x; z++)
      for (let j = 0; j < g; j++) {
        const H = z * (g + 1) + j, P = [H, H + 1, H + g + 2, H + g + 1];
        m.f.push(P, [...P].reverse().map((e) => E + e)), m.mi.push(Io, Io), m.smooth.push(!0, !0);
      }
    const I = [
      ...Array.from({ length: g + 1 }, (z, j) => j),
      ...Array.from({ length: x }, (z, j) => (j + 1) * (g + 1) + g),
      ...Array.from({ length: g }, (z, j) => x * (g + 1) + (g - 1 - j)),
      ...Array.from({ length: x - 1 }, (z, j) => (x - 1 - j) * (g + 1))
    ];
    for (let z = 0; z < I.length; z++) {
      const j = I[z], H = I[(z + 1) % I.length];
      m.f.push([j, H, H + E, j + E]), m.mi.push(Io), m.smooth.push(!1);
    }
    t.emit(m, "AMC_OUT_ENSIGN_CLOTH", t.outMats, "outfitting", [-141.5, 0, 46.55]);
    const C = new N();
    for (const [z, j, H] of [[-0.42, 1.13, 0.22], [-0.82, 1.38, 0.075], [-1, 1.18, 0.075], [-1, 0.94, 0.075], [-0.82, 0.75, 0.075]])
      for (const P of [-1, 1]) {
        const e = 0.19 * Math.sin(-z / 2.4 * 7 + j / 1.5 * 0.5) * (-z / 2.4) + P * 0.014, a = Array.from({ length: 10 }, (_, M) => {
          const y = M % 2 === 0 ? H : H * 0.4;
          return [z + y * Math.sin(M * Math.PI / 5), j + y * Math.cos(M * Math.PI / 5)];
        });
        C.loft([-4e-3, 4e-3].map((_) => a.map(([M, y]) => [M, e + _, y])), Go, !0, !1);
      }
    t.emit(C, "AMC_OUT_ENSIGN_STARS", t.outMats, "outfitting", [-141.5, 0, 46.55]);
  }
  return { pods: f, fins: R };
}
const Te = [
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
function Pe(t) {
  const r = new W.Group();
  r.name = "ADORA_MAGIC_CITY_PURE_CODE";
  const o = p0("ADORA_MAGIC_CITY_CONTRACT_FRAME");
  r.add(o);
  const c = new b0(o), s = Y0(c);
  te(c, s), re(c);
  const n = _e(c);
  we(c, s);
  const { pods: f, fins: R } = Le(c, s);
  r.updateMatrixWorld(!0);
  const p = new u0();
  for (const i of Te) {
    const G = c.componentGroups.get(i.id);
    G && p.register(i.id, i.label, i.category, G, i.explode);
  }
  const l = [
    { id: "podPortDeg", label: "左舷吊舱舵角", min: -180, max: 180, step: 5, defaultValue: 0, unit: "°" },
    { id: "podStarboardDeg", label: "右舷吊舱舵角", min: -180, max: 180, step: 5, defaultValue: 0, unit: "°" },
    { id: "finPortDeg", label: "左舷减摇鳍倾角", min: -25, max: 25, step: 1, defaultValue: 0, unit: "°" },
    { id: "finStarboardDeg", label: "右舷减摇鳍倾角", min: -25, max: 25, step: 1, defaultValue: 0, unit: "°" },
    { id: "rpmScale", label: "雷达/螺旋桨转速倍率", min: 0, max: 2, step: 0.1, defaultValue: 1, unit: "x" }
  ], m = {
    podPortDeg: 0,
    podStarboardDeg: 0,
    finPortDeg: 0,
    finStarboardDeg: 0,
    rpmScale: 1
  }, g = () => {
    for (const i of f) {
      const G = i.side === "p" ? m.podPortDeg : m.podStarboardDeg;
      i.podPivot.rotation.y = W.MathUtils.degToRad(G);
    }
    for (const i of R) {
      const G = i.side === "p" ? m.finPortDeg : m.finStarboardDeg;
      i.finPivot.rotation.x = -W.MathUtils.degToRad(G);
    }
  }, x = () => {
    for (const i of n) i.rotation.set(0, 0, 0);
    for (const i of f)
      i.podPivot.rotation.set(0, 0, 0), i.propPivot.rotation.set(0, 0, 0);
    for (const i of R) i.finPivot.rotation.set(0, 0, 0);
    g();
  }, E = new m0(m, x);
  n.forEach((i, G) => {
    E.register({
      id: `radar_${G}_spin`,
      label: `主桅第 ${G + 1} 部导航雷达旋转`,
      duration: 6,
      loop: !0,
      apply: (O, d) => {
        i.rotation.y = O / 6 * it * (d.rpmScale ?? 1);
      }
    });
  });
  for (const i of f)
    E.register({
      id: `prop_${i.side}_spin`,
      label: i.side === "p" ? "左舷吊舱螺旋桨旋转" : "右舷吊舱螺旋桨旋转",
      duration: 6,
      loop: !0,
      apply: (G, O) => {
        i.propPivot.rotation.z = G / 6 * it * 2 * (O.rpmScale ?? 1);
      }
    }), E.register({
      id: `pod_${i.side}_azimuth`,
      label: i.side === "p" ? "左舷吊舱全回转转向" : "右舷吊舱全回转转向",
      duration: 6,
      loop: !0,
      apply: (G) => {
        const O = (G % 6 + 6) % 6;
        let d = 0;
        O < 2 ? d = 30 * (O / 2) : O < 4 ? d = 30 - 60 * ((O - 2) / 2) : d = -30 + 30 * ((O - 4) / 2), i.podPivot.rotation.y = W.MathUtils.degToRad(d);
      }
    });
  E.register({
    id: "all_systems",
    label: "全船雷达、双吊舱推进与减摇鳍联合演示",
    duration: 6,
    loop: !0,
    apply: (i, G) => {
      const O = G.rpmScale ?? 1;
      for (const d of n) d.rotation.y = i / 6 * it * 2 * O;
      for (const d of f)
        d.propPivot.rotation.z = i / 6 * it * 4 * O, d.podPivot.rotation.y = W.MathUtils.degToRad(30 * Math.sin(i / 6 * it));
      for (const d of R)
        d.finPivot.rotation.x = -W.MathUtils.degToRad(18 * Math.sin(i / 6 * it));
    }
  }), E.register({
    id: "explode_demo",
    label: "全组件拆解演示",
    duration: 8,
    loop: !0,
    apply: (i) => p.setExplode(0.5 - 0.5 * Math.cos(i / 8 * it))
  });
  const I = (i, G) => {
    m[i] = G, g();
  }, C = f.map((i) => ({
    id: i.side === "p" ? "AMC_OUT_PROP_P" : "AMC_OUT_PROP_S",
    label: i.side === "p" ? "左舷全回转吊舱桨" : "右舷全回转吊舱桨",
    side: i.side === "p" ? "port" : "starboard",
    kind: "azipod",
    nodeName: i.side === "p" ? "AMC_OUT_PROP_P" : "AMC_OUT_PROP_S",
    positionSceneM: i.propSceneM,
    shaftAxisScene: [0, 0, 1],
    diameterM: 3.1,
    immersionM: Math.max(0.5, -i.propSceneM[1]),
    azimuthPivotSceneM: i.pivotSceneM,
    azimuthAxisScene: [0, 1, 0],
    designRpm: 130,
    azipodSlot: i.side === "p" ? "port" : "starboard"
  }));
  let z = 0;
  const j = /* @__PURE__ */ new Map();
  let H = !1, P = !1;
  const e = (i, G) => {
    i.traverse((O) => {
      const d = O;
      if (!d.isMesh) return;
      const b = Array.isArray(d.material) ? d.material : [d.material];
      for (const h of b) {
        if (!h || !("emissive" in h)) continue;
        const w = h;
        if (j.has(w) || j.set(w, { color: w.emissive.getHex(), intensity: w.emissiveIntensity }), G)
          w.emissive.setHex(16731418), w.emissiveIntensity = 0.85;
        else {
          const S = j.get(w);
          w.emissive.setHex(S.color), w.emissiveIntensity = S.intensity;
        }
      }
    });
  }, _ = M0({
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
    onChannel: (i, G) => {
      if (i === "rudderDeg") {
        for (const O of f) O.podPivot.rotation.y = W.MathUtils.degToRad(G);
        return !0;
      }
      if (i === "podPortDeg" || i === "podStarboardDeg" || i === "finPortDeg" || i === "finStarboardDeg" || i === "rpmScale")
        return I(i, G), !0;
      if (i === "podPortRpm" || i === "podStarboardRpm") {
        const O = f.find((d) => d.side === (i === "podPortRpm" ? "p" : "s"));
        return O && (O.propPivot.rotation.z = G), !0;
      }
      return !1;
    },
    onTelemetry: (i) => {
      const G = typeof i.dtSec == "number" && Number.isFinite(i.dtSec) ? Math.max(0, i.dtSec) : 0, O = typeof i.elapsedSec == "number" && Number.isFinite(i.elapsedSec) ? i.elapsedSec : z += G, d = i.advancing !== !1;
      for (const b of f) {
        const h = b.side === "p" ? i.podPortDeg ?? i.rudderDeg : i.podStarboardDeg ?? i.rudderDeg;
        if (typeof h == "number" && Number.isFinite(h) && (b.podPivot.rotation.y = W.MathUtils.degToRad(h)), d && G > 0) {
          const w = typeof i.speedMps == "number" ? i.speedMps / 9.3 * 130 : 0, S = b.side === "p" ? i.podPortRpm ?? i.propPortRpm ?? i.propRpm ?? w : i.podStarboardRpm ?? i.propStarboardRpm ?? i.propRpm ?? w;
          b.propPivot.rotation.z += S * (it / 60) * G;
        }
      }
      for (const b of R) {
        const h = b.side === "p" ? i.finPortDeg : i.finStarboardDeg;
        typeof h == "number" && Number.isFinite(h) && (b.finPivot.rotation.x = -W.MathUtils.degToRad(h));
        const w = b.side === "p" ? !!i.finPortFault : !!i.finStarboardFault;
        b.side === "p" && w !== H ? (H = w, e(b.finPivot, w)) : b.side === "s" && w !== P && (P = w, e(b.finPivot, w));
      }
      i.ambientActive !== !1 && n.forEach((b, h) => {
        b.rotation.y = O / 6 * it * (1.2 + h * 0.25);
      });
    }
  });
  t?.qualityTier && _.setQualityTier(t.qualityTier);
  const y = {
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
    controlValues: m,
    setControl: I,
    setExplode: (i) => p.setExplode(i),
    exportGLB: () => g0(y),
    dispose: () => {
      A0(r, [c.mats], [c.extraTextures]);
    }
  };
  return y;
}
export {
  Pe as createPureAdoraShip
};
