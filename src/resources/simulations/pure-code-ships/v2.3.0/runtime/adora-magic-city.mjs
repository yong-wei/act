import * as H from "three";
import { m as Tt, c as r0, o as No, T as it, b as zo, M as u0, p as uo, a as Fo, d as To, f as ro, g as m0, h as M0, S as g0, P as A0, i as b0, e as x0, j as w0 } from "./chunks/teachingInternalsKit-CEq6WikI.mjs";
import "three/examples/jsm/utils/BufferGeometryUtils.js";
import "three/examples/jsm/exporters/GLTFExporter.js";
function Gt(t, i, e) {
  const c = Math.max(0, Math.min(1, (e - t) / (i - t)));
  return c * c * (3 - 2 * c);
}
function Xt(t) {
  return uo(t.map((i) => i[0]), t.map((i) => i[1]));
}
function jt(t, i, e = 0.3, c = 6) {
  const r = [];
  for (const [n, l, T] of [
    [t / 2 - e, i / 2 - e, 0],
    [-t / 2 + e, i / 2 - e, 90],
    [-t / 2 + e, -i / 2 + e, 180],
    [t / 2 - e, -i / 2 + e, 270]
  ])
    for (let h = 0; h <= c; h++) {
      const f = H.MathUtils.degToRad(T + 90 * h / c);
      r.push([n + e * Math.cos(f), l + e * Math.sin(f)]);
    }
  return r;
}
function zt(t, i, e) {
  const c = [];
  for (let n = 0; n < t.length; n++) {
    const l = t[n], T = t[(n + 1) % t.length], h = e ? l[0] >= i : l[0] <= i, f = e ? T[0] >= i : T[0] <= i;
    if (h && c.push(l), h !== f) {
      const A = (i - l[0]) / (T[0] - l[0]);
      c.push([i, l[1] + A * (T[1] - l[1])]);
    }
  }
  const r = [];
  for (const n of c)
    (!r.length || Math.hypot(n[0] - r[r.length - 1][0], n[1] - r[r.length - 1][1]) > 1e-7) && r.push(n);
  return r.length > 1 && Math.hypot(r[0][0] - r[r.length - 1][0], r[0][1] - r[r.length - 1][1]) < 1e-7 && r.pop(), r;
}
function Uo(t) {
  const i = t.geometry, e = new u0(i), c = new H.Ray();
  return { bvh: e, raycast: (n, l, T) => {
    c.origin.copy(n), c.direction.copy(l).normalize();
    const h = e.raycastFirst(c, H.DoubleSide);
    return !h || h.distance > T ? null : h.point.clone();
  } };
}
class D {
  v = [];
  f = [];
  mi = [];
  smooth = [];
  add(i, e, c = 0, r = !1, n = !1) {
    const l = n ? e : No(i, e), T = this.v.length;
    for (const h of i) this.v.push([h[0], h[1], h[2]]);
    for (const h of l)
      this.f.push(h.map((f) => T + f)), this.mi.push(c), this.smooth.push(r);
  }
  loft(i, e = 0, c = !0, r = !0) {
    if (i.length < 2) return;
    const n = i[0].length, l = i.flat(), T = [];
    for (let h = 0; h < i.length - 1; h++)
      for (let f = 0; f < n; f++) T.push([h * n + f, h * n + (f + 1) % n, (h + 1) * n + (f + 1) % n, (h + 1) * n + f]);
    c && (T.push(Array.from({ length: n }, (h, f) => n - 1 - f)), T.push(Array.from({ length: n }, (h, f) => (i.length - 1) * n + f))), this.add(l, T, e, r);
  }
  rod(i, e, c, r = 0, n, l = 10) {
    const T = new H.Vector3(...i), h = new H.Vector3(...e);
    if (T.distanceToSquared(h) < 1e-12) return;
    const f = h.clone().sub(T).normalize(), A = Math.abs(f.z) < 0.9 ? new H.Vector3(0, 0, 1) : new H.Vector3(1, 0, 0), g = new H.Vector3().crossVectors(f, A).normalize(), y = new H.Vector3().crossVectors(f, g), S = n ?? c, I = (C, N) => Array.from({ length: l }, (K, B) => {
      const L = B * it / l, o = C.clone().addScaledVector(g, N * Math.cos(L)).addScaledVector(y, N * Math.sin(L));
      return [o.x, o.y, o.z];
    });
    this.loft([I(T, c), I(h, S)], r);
  }
  box(i, e, c = 0) {
    const [r, n, l] = i, T = e[0] / 2, h = e[1] / 2, f = e[2] / 2, A = [];
    for (const g of [-1, 1])
      for (const [y, S] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) A.push([r + y * T, n + S * h, l + g * f]);
    this.add(A, [[3, 2, 1, 0], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]], c, !1, !0);
  }
  ring(i, e, c, r, n, l, T = 1, h = 48) {
    const [f, A] = i, y = [
      [e, c, r],
      [e, c, n],
      [e - l, c - l, n],
      [e - l, c - l, r]
    ].map(
      ([I, C, N]) => Array.from({ length: h }, (K, B) => [f + I * Math.cos(B * it / h), A + C * Math.sin(B * it / h), N])
    ), S = this.v.length;
    this.loft(y, T, !1, !0);
    for (let I = 0; I < h; I++)
      this.f.push([S + 3 * h + I, S + 3 * h + (I + 1) % h, S + (I + 1) % h, S + I]), this.mi.push(T), this.smooth.push(!1);
  }
  prism(i, e, c, r = 0) {
    this.loft([i.map(([n, l]) => [n, l, e]), i.map(([n, l]) => [n, l, c])], r, !0, !1);
  }
  roundedBox(i, e, c, r = 0) {
    const [n, l, T] = i, [h, f, A] = e;
    this.prism(jt(h, f, c).map(([g, y]) => [n + g, l + y]), T - A / 2, T + A / 2, r);
  }
  polyRing(i, e, c, r, n = 0) {
    const l = i.length, T = [
      i.map(([f, A]) => [f, A, c]),
      i.map(([f, A]) => [f, A, r]),
      e.map(([f, A]) => [f, A, r]),
      e.map(([f, A]) => [f, A, c])
    ], h = this.v.length;
    this.loft(T, n, !1, !1);
    for (let f = 0; f < l; f++)
      this.f.push([h + 3 * l + f, h + 3 * l + (f + 1) % l, h + (f + 1) % l, h + f]), this.mi.push(n), this.smooth.push(!1);
  }
  buildGeometry() {
    const i = this.smooth.map((e, c) => e && this.f[c].length === 4);
    return zo(this.v, this.f, {
      smooth: i,
      matIndices: this.mi,
      surfaceTileM: [10, 10]
    });
  }
}
class y0 {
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
  constructor(i) {
    this.root = new H.Group(), this.root.name = "ADORA_MAGIC_CITY_ROOT", i.add(this.root);
    const e = Tt({ name: "G03_WHITE", linearRgb: [0.83, 0.86, 0.88], roughness: 0.4, metalness: 0, clearcoat: 0.2, backfaceCull: !1 }), c = Tt({ name: "G03_GLAZING", linearRgb: [0.028, 0.1, 0.14], roughness: 0.2, metalness: 0.25, clearcoat: 0.6, backfaceCull: !1 }), r = Tt({ name: "G03_DECK", linearRgb: [0.43, 0.39, 0.3], roughness: 0.58, metalness: 0, backfaceCull: !1 }), n = Tt({ name: "G03_DARK", linearRgb: [0.028, 0.033, 0.04], roughness: 0.58, metalness: 0, backfaceCull: !1 });
    this.g03Mats.push(e, c, r, n), this.mats.G03_WHITE = e, this.mats.G03_GLAZING = c, this.mats.G03_DECK = r, this.mats.G03_DARK = n;
    const l = {
      WHITE: [0.88, 0.89, 0.85],
      ORANGE: [1, 0.31, 0.018],
      DOOR: [0.028, 0.1, 0.14],
      GLASS: [0.028, 0.1, 0.14],
      RUBBER: [0.07, 0.075, 0.065],
      METAL: [0.3, 0.33, 0.32]
    };
    for (const [f, A] of Object.entries(l)) {
      const g = Tt({
        name: `G04_${f}`,
        linearRgb: A,
        roughness: f === "GLASS" ? 0.2 : 0.4,
        metalness: f === "GLASS" ? 0.25 : 0,
        clearcoat: f === "WHITE" ? 0.2 : f === "GLASS" ? 0.6 : 0,
        backfaceCull: !1
      });
      this.boatMats[f] = g, this.mats[`G04_${f}`] = g;
    }
    this.topMats.push(
      Tt({ name: "G04_TOP_WHITE", linearRgb: [0.84, 0.87, 0.89], roughness: 0.4, clearcoat: 0.2, backfaceCull: !1 }),
      Tt({ name: "G04_TOP_SOOT", linearRgb: [0.022, 0.019, 0.017], roughness: 0.4, backfaceCull: !1 }),
      Tt({ name: "G04_TOP_EXHAUST", linearRgb: [0.25, 0.23, 0.2], roughness: 0.4, metalness: 0.65, backfaceCull: !1 }),
      Tt({ name: "G04_TOP_SEAM", linearRgb: [0.58, 0.62, 0.65], roughness: 0.4, backfaceCull: !1 })
    ), this.topMats.forEach((f) => this.mats[f.name] = f), [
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
    ].forEach((f, A) => {
      const g = Tt({
        name: `G04_AM_${A}`,
        linearRgb: f,
        metalness: A === 3 ? 0.65 : 0,
        roughness: A === 3 || A === 6 || A === 7 ? 0.2 : 0.6,
        clearcoat: A === 6 ? 0.65 : A === 0 ? 0.2 : 0,
        emissiveIntensity: A === 11 ? 3 : 0,
        emissiveRgb: A === 11 ? [1, 0.55, 0.19] : void 0,
        backfaceCull: !1
      });
      this.amMats.push(g), this.mats[g.name] = g;
    }), this.wpMats.push(...this.amMats);
    for (const [f, A] of [
      ["WP_DEEP_BLUE", [0.012, 0.085, 0.28]],
      ["WP_SKY_BLUE", [0.075, 0.48, 0.72]],
      ["WP_JOINT", [0.3, 0.52, 0.62]]
    ]) {
      const g = Tt({ name: f, linearRgb: A, roughness: 0.23, metalness: 0.1, clearcoat: 0.4, backfaceCull: !1 });
      this.wpMats.push(g), this.mats[f] = g;
    }
    for (const [f, A, g] of [
      ["OUT_WHITE", [0.84, 0.87, 0.89], 0],
      ["OUT_DARK", [0.022, 0.028, 0.033], 0.45],
      ["OUT_STEEL", [0.28, 0.32, 0.35], 0.75],
      ["OUT_BRONZE", [0.55, 0.31, 0.09], 0.8],
      ["OUT_RED", [0.19, 0.026, 0.018], 0.15],
      ["OUT_ROPE", [0.34, 0.23, 0.12], 0],
      ["OUT_DECK", [0.12, 0.2, 0.2], 0]
    ]) {
      const y = Tt({ name: f, linearRgb: A, roughness: 0.4, metalness: g, backfaceCull: !1 });
      this.outMats.push(y), this.mats[f] = y;
    }
    for (const [f, A] of [
      ["OUT_NAV_RED", [0.75, 0.012, 8e-3]],
      ["OUT_NAV_GREEN", [0.02, 0.55, 0.08]]
    ]) {
      const g = Tt({ name: f, linearRgb: A, roughness: 0.4, emissiveIntensity: 1.2, emissiveRgb: A, backfaceCull: !1 });
      this.outMats.push(g), this.mats[f] = g;
    }
    const h = Tt({ name: "OUT_FLAG_RED", linearRgb: [0.75, 0.012, 8e-3], roughness: 0.45, backfaceCull: !1 });
    this.outMats.push(h), this.mats.OUT_FLAG_RED = h;
  }
  group(i) {
    let e = this.componentGroups.get(i);
    return e || (e = new H.Group(), e.name = `Component.${i}`, this.root.add(e), this.componentGroups.set(i, e)), e;
  }
  empty(i, e = [0, 0, 0], c = "outfitting", r) {
    const n = new H.Group();
    return n.name = i, n.position.set(e[0], e[1], e[2]), (r ?? this.group(c)).add(n), n;
  }
  emit(i, e, c, r, n = [0, 0, 0], l = 0, T) {
    const h = i.buildGeometry(), f = i.mi[0] ?? 0, { geometry: A, material: g } = c.length === 1 ? { geometry: h, material: c[0] } : h.groups.length === 0 ? { geometry: h, material: c[f] ?? c[0] } : r0(h, c), y = new H.Mesh(A, g);
    return y.name = e, y.position.set(n[0], n[1], n[2]), l !== 0 && (y.rotation.z = l), y.castShadow = !0, y.receiveShadow = !0, (T ?? this.group(r)).add(y), y;
  }
}
const R0 = { stem_root_x: 143, bulb_tip_x: 157, bulb_tip_z: -3.9, bulb_cap_start_x: 150, waterline_half_width: [[-161.8, 14.6], [-157.8, 18.6], [60, 18.6], [85, 17.8], [105, 14], [120, 9], [132, 4.5], [140, 1.2], [143, 0], [161.8, 0]], deck_height: [[-161.8, 13.5], [70, 13.5], [82, 13.5], [90, 23.6], [140.5, 23.6], [161.8, 21.22]], stem_profile: [[143, 0], [143.35, 3], [145, 7], [149, 12], [155, 17], [161.8, 21.22]], crown: [[-161.8, 0], [143, 0], [145, -0.1], [150, -0.65], [157, -3.9]], equator: [[-161.8, -0.3], [-150, -1.2], [-130, -2.8], [-110, -4.16], [110, -4.16], [132, -3.7], [143, -3.4], [150, -3.5], [157, -3.9]], keel: [[-161.8, -0.8], [-153, -1.7], [-140, -3.8], [-120, -6.8], [-100, -8.26], [100, -8.26], [125, -8], [138, -7.8], [150, -7.5], [157, -3.9]], belly_half_width: [[-161.8, 14.6], [-157.8, 18.6], [60, 18.6], [85, 17.8], [105, 14], [120, 9], [132, 5], [140, 3.8], [143, 3.4], [150, 3.3], [157, 0]], floor_half_width: [[-161.8, 0], [-150, 3], [-130, 10], [-110, 14.5], [70, 14.5], [100, 10], [120, 3], [132, 0], [157, 0]], status: "DESIGN_APPROXIMATION_PENDING_VISUAL_REVIEW", source_refs: ["sws-livery-01.jpg", "sws-livery-02.jpg", "sws-livery-03.jpg", "sws-livery-04.jpg", "commons-kochi.jpg"], method: "shared-rail upper side, forefoot, asymmetric bulb, bilge, keel and transom patches" }, O0 = {
  photoHull: R0
}, T0 = [{ id: "BOAT", z: 13.5, aft: -156, front: 83, half_width: 18.3, front_depth: 5, corner: 4 }, { id: "L1", z: 20.4, aft: -157.8, front: 84, half_width: 22.1, front_depth: 6, corner: 6 }, { id: "L2", z: 24.8, aft: -150.5, front: 140.5, half_width: 20, front_depth: 22, corner: 7 }, { id: "L3", z: 28.5, aft: -148.9, front: 136.1, half_width: 19.9, front_depth: 21, corner: 7 }, { id: "L4", z: 32.2, aft: -147.3, front: 131.7, half_width: 19.8, front_depth: 20, corner: 7 }, { id: "L5", z: 35.9, aft: -145.7, front: 127.3, half_width: 19.7, front_depth: 19, corner: 7 }, { id: "L6", z: 39.6, aft: -144, front: 122.9, half_width: 19.6, front_depth: 18, corner: 7 }, { id: "L7", z: 43.2, aft: -143.6, front: 118.5, half_width: 19.5, front_depth: 17, corner: 4 }, { id: "L8", z: 47, aft: 32, front: 114.1, half_width: 18.8, front_depth: 16, corner: 5 }, { id: "L9", z: 50.8, aft: 40, front: 109.7, half_width: 18, front_depth: 15, corner: 5 }, { id: "ROOF", z: 54.6, aft: 46, front: 105.3, half_width: 17.2, front_depth: 14, corner: 5 }], E0 = 0.28, C0 = 2.1, v0 = [["AFT", -200, -92], ["MID", -92, 75], ["FORE", 75, 200]], L0 = { floor: "L4", aft: 102, front: 133.5, half_width: 23.1, front_depth: 9, corner: 3, roof_fraction: 0.5 }, S0 = { x: -61, base: 55.2, shoulder: 67.5, half_length: 10.4, half_width: 6 }, P0 = { black_stop_x: 23, L7_black_start_x: 4.3, L6_outstand: 1.15, L6_outstand_range: [-126, -40], aft_house_start: -116, aft_house_front: -24, funnel_platform: { aft: -84, front: -40, half_width: 11.6, front_depth: 4, corner: 4 }, railing_height: 1.1, railing_post_spacing: 2, bare_end_length: 9.3, fore_join_x: [78, 90] }, Bt = {
  decks: T0,
  slab_thickness: E0,
  balcony_depth: C0,
  regions: v0,
  bridge: L0,
  funnel: S0,
  special: P0
}, G0 = { x_at_dwl: -161.5, dx_dz: 0.29, full_until_x: -150, fade_end_x: -140 }, I0 = { full_width_until_x: 84, vertical_blend: [0, 10] }, D0 = { x_at_z: 140.5, z: 24.8, dx_dz: -1.1812080536912752, wall_setback: 2.1 }, N0 = { pitch: 3.1, window_width: 0.72, window_height: 1.1, window_sill: 0.82, door_width: 0.86, door_height: 2.25, door_sill: 0.1 }, z0 = { top_z: 43.2, bottom_aft: -147.2, top_aft: -143.6, front: 23, corner: 4 }, kt = {
  aft_plane: G0,
  fore_hull: I0,
  front_facade: D0,
  cabins: N0,
  L6_closed: z0
}, B0 = { x_start: -108, x_full_start: -100, x_full_end: 70, x_end: 78, bottom_z: 6.8, top_z: 20.4, top_inset: 4.1 }, F0 = [{ id: "N4_SMALL", z: 4.75, range: [-151, 132], pitch: 3.4, width: 0.78, height: 1.1, radius: 0.28 }, { id: "N3_BOAT", z: 8.9, range: [-99, 73], pitch: 3.5, width: 1.5, height: 1.75, radius: 0.48 }, { id: "N3_AFT", z: 8.9, range: [-148, -112], pitch: 3.5, width: 0.9, height: 1.35, radius: 0.3 }, { id: "N3_FORE", z: 8.9, range: [83, 134], pitch: 3.5, width: 0.85, height: 1.2, radius: 0.28 }, { id: "N1_FORE", z: 17.6, centers: [96, 99, 102, 105, 108], width: 1.65, height: 2.25, radius: 0.3 }, { id: "N2_FORE", z: 12, centers: [85.5, 89, 92.5, 96, 99.5, 103], width: 0.68, height: 1.65, radius: 0.31 }, { id: "N1_AFT", z: 16.9, centers: [-135, -131, -127, -123], width: 0.72, height: 2.85, radius: 0.34 }, { id: "N2_AFT", z: 12, centers: [-136, -132.8, -129.6, -126.4, -123.2, -120], width: 0.86, height: 2.2, radius: 0.4 }, { id: "N1_AFT_GALLERY", z: 17.1, centers: [-146], width: 10, height: 2.55, radius: 0.16 }, { id: "N2_AFT_GALLERY", z: 12, centers: [-148], width: 12, height: 2.5, radius: 0.16 }], U0 = { z_levels: [12.1, 16.8], pitch: 7, width: 1.6, height: 1.8, bar_pitch: 0.22, range: [-98, 69] }, V0 = { corner_segments: 4 }, Eo = {
  slope: B0,
  window_rows: F0,
  vents: U0,
  geometry: V0
}, $0 = [{ id: "BOAT", z: 13.5, aft: -156, front: 83, half_width: 18.3, front_depth: 5, corner: 4 }, { id: "L1", z: 20.4, aft: -157.8, front: 84, half_width: 22.1, front_depth: 6, corner: 6 }, { id: "L2", z: 24.8, aft: -153.3, front: 140.5, half_width: 20, front_depth: 22, corner: 7 }, { id: "L3", z: 28.5, aft: -149.6, front: 136.1, half_width: 19.9, front_depth: 21, corner: 7 }, { id: "L4", z: 32.2, aft: -145.9, front: 131.7, half_width: 19.8, front_depth: 20, corner: 7 }, { id: "L5", z: 35.9, aft: -142.2, front: 127.3, half_width: 19.7, front_depth: 19, corner: 7 }, { id: "L6", z: 39.6, aft: -144, front: 122.9, half_width: 19.6, front_depth: 18, corner: 7 }, { id: "L7", z: 43.2, aft: -139, front: 118.5, half_width: 19.5, front_depth: 17, corner: 7 }, { id: "L8", z: 47, aft: 32, front: 114.1, half_width: 18.8, front_depth: 16, corner: 5 }, { id: "L9", z: 50.8, aft: 40, front: 109.7, half_width: 18, front_depth: 15, corner: 5 }, { id: "ROOF", z: 54.6, aft: 46, front: 105.3, half_width: 17.2, front_depth: 14, corner: 5 }], H0 = {
  decks: $0
}, W0 = [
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
], j0 = [
  [-112, 6],
  [-53, 8],
  [-16, 12],
  [67, 11],
  [137, 9]
], K0 = [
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
    (r) => {
      if (r.fillStyle = "#f2f5f7", r.fillRect(0, 0, 4096, 512), r.save(), r.translate(4096 / 2, 512), r.scale(c, -21.333333333333332), typeof Path2D < "u") {
        for (const h of W0)
          r.fillStyle = h.fill, r.fill(new Path2D(h.d));
        const T = new Path2D("M1 1 C4 2 2 3 .7 2.3");
        for (const [h, f] of j0) {
          r.save(), r.translate(h, f), r.strokeStyle = "#c43c43", r.lineWidth = 0.16, r.beginPath(), r.ellipse(0, 0, 1.4, 0.8, 0, 0, Math.PI * 2), r.stroke(), r.lineWidth = 0.18;
          for (const A of [0, 120, 240])
            r.save(), r.rotate(A * Math.PI / 180), r.stroke(T), r.restore();
          r.restore();
        }
      }
      const n = '"PingFang SC","STHeiti","Arial Unicode MS",sans-serif', l = (T, h, f, A) => {
        r.save(), r.translate(h, f), r.scale(t === "PORT" ? -1 : 1, -1), r.fillStyle = "#233f54", r.textAlign = "center", r.textBaseline = "alphabetic", r.font = `600 ${A}px ${n}`, r.fillText(T, 0, 0), r.restore();
      };
      l("爱达·魔都号", 124, 21, 1.6), l("ADORA MAGIC CITY", 124, 19.15, 0.78), l("ADORA MAGIC CITY", -123, 10, 0.9), r.restore();
    },
    { clamp: !0 }
  );
}
function q0() {
  return Fo(
    1024,
    1024,
    (t) => {
      if (t.fillStyle = "#f2f5f7", t.fillRect(0, 0, 1024, 1024), t.save(), t.scale(2, 2), typeof Path2D < "u")
        for (const i of K0)
          t.fillStyle = i.fill, t.fill(new Path2D(i.d));
      t.restore();
    },
    { clamp: !0 }
  );
}
function Y0(t) {
  const i = qo("STARBOARD"), e = qo("PORT"), c = q0();
  i && t.extraTextures.push(i), e && t.extraTextures.push(e), c && t.extraTextures.push(c);
  const r = Tt({ name: "AMC_HULL_STARBOARD", linearRgb: [1, 1, 1], roughness: 0.38, metalness: 0, clearcoat: 0.2, backfaceCull: !1 });
  i && (r.map = i);
  const n = Tt({ name: "AMC_HULL_PORT", linearRgb: [1, 1, 1], roughness: 0.38, metalness: 0, clearcoat: 0.2, backfaceCull: !1 });
  e && (n.map = e);
  const l = Tt({ name: "MAT_HULL_RED_G02", linearRgb: [0.24, 0.025, 0.018], roughness: 0.62, metalness: 0, backfaceCull: !1 }), T = Tt({ name: "AMC_NONSLIP_DECK", linearRgb: [0.26, 0.34, 0.35], roughness: 0.45, metalness: 0, backfaceCull: !1 }), h = Tt({ name: "AMC_FUNNEL_LOGO", linearRgb: [1, 1, 1], roughness: 0.38, metalness: 0, clearcoat: 0.2, backfaceCull: !1 });
  return c && (h.map = c), t.mats.AMC_HULL_STARBOARD = r, t.mats.AMC_HULL_PORT = n, t.mats.MAT_HULL_RED_G02 = l, t.mats.AMC_NONSLIP_DECK = T, t.mats.AMC_FUNNEL_LOGO = h, { starMat: r, portMat: n, redMat: l, deckMat: T, funnelLogoMat: h };
}
class X0 {
  p = O0.photoHull;
  root = this.p.stem_root_x;
  nose = this.p.bulb_tip_x;
  cap = this.p.bulb_cap_start_x;
  wl = Xt(this.p.waterline_half_width);
  dk = Xt(this.p.deck_height);
  st = Xt(this.p.stem_profile);
  eq = Xt(this.p.equator);
  cr = Xt(this.p.crown);
  kl = Xt(this.p.keel);
  bw = Xt(this.p.belly_half_width);
  fw = Xt(this.p.floor_half_width);
  breadth(i) {
    return i < -157.8 ? 14.6 + 4 * Math.sqrt(Math.max(0, 1 - ((i + 157.8) / 4) ** 2)) : this.wl(i);
  }
  deck(i) {
    return this.dk(i);
  }
  stemZ(i) {
    return this.st(i);
  }
  aftPosition(i, e) {
    const c = 2 * Gt(2, 13.5, e) + 0.3 * (1 - Gt(-0.8, 2, e));
    return i + c * (1 - Gt(-161.8, -150, i));
  }
  upper(i, e) {
    const c = i > this.root ? this.st(i) : 0, r = this.deck(i), n = c + (r - c) * e;
    let l;
    if (i <= 75)
      l = this.breadth(i);
    else {
      let T = this.root, h = this.p.stem_profile[this.p.stem_profile.length - 1][0];
      for (let I = 0; I < 32; I++) {
        const C = (T + h) * 0.5;
        this.st(C) < n ? T = C : h = C;
      }
      const f = (T + h) * 0.5, A = Math.max(0, Math.min(1, (f - i) / Math.max(1e-6, f - 75))), g = this.root - (this.root - 75) * A, y = Math.max(0, this.breadth(g) / 18.6), S = 1 - 0.45 * Gt(0, 18, n);
      l = 18.6 * y ** S;
    }
    return [this.aftPosition(i, n), l, n];
  }
  section(i) {
    let e = this.eq(i), c, r, n, l;
    if (i >= this.cap) {
      const h = (i - this.cap) / (this.nose - this.cap), f = Math.sqrt(Math.max(0, 1 - h * h)), A = this.eq(this.cap);
      e = A + (this.p.bulb_tip_z - A) * h, c = e + (this.cr(this.cap) - A) * f, r = e + (this.kl(this.cap) - A) * f, n = this.bw(this.cap) * f, l = 0;
    } else
      c = this.cr(i), r = this.kl(i), n = i < -157.8 ? this.breadth(i) : this.bw(i), l = Math.min(n, this.fw(i));
    const T = i <= this.root ? this.breadth(i) : 0;
    return [c, e, r, T, n, l];
  }
  lower(i, e) {
    const [c, r, n, l, T, h] = this.section(i);
    let f, A;
    if (e <= 1) {
      const g = e * (Math.PI / 2), y = Gt(125, this.root, i), S = l + (T - l) * Gt(0, 1, e), I = c + (r - c) * e, C = l + (T - l) * Math.sin(g), N = c + (r - c) * (1 - Math.cos(g));
      f = S * (1 - y) + C * y, A = I * (1 - y) + N * y;
    } else if (e <= 2) {
      const g = (e - 1) * (Math.PI / 2);
      f = h + (T - h) * Math.cos(g), A = r + (n - r) * Math.sin(g);
    } else
      f = h * (3 - e), A = n;
    return [this.aftPosition(i, A), f, A];
  }
}
const mt = new X0(), Dt = Eo.slope;
function Z0(t) {
  return Gt(Dt.x_start, Dt.x_full_start, t) * (1 - Gt(Dt.x_full_end, Dt.x_end, t));
}
function a0(t, i) {
  return Dt.top_inset * Z0(t) * Math.max(0, Math.min(1, (i - Dt.bottom_z) / (Dt.top_z - Dt.bottom_z)));
}
function _o(t, i) {
  const e = Math.max(1e-4, mt.deck(t));
  return mt.upper(t, Math.min(1, i / e))[1] - a0(t, i);
}
function so(t) {
  return kt.aft_plane.x_at_dwl + kt.aft_plane.dx_dz * t;
}
function J0(t, i) {
  if (i <= 0) return t;
  const e = mt.aftPosition(-161.8, i), c = kt.aft_plane;
  return t + (so(i) - e) * (1 - Gt(c.full_until_x, c.fade_end_x, t));
}
function i0(t, i) {
  const e = kt.fore_hull, c = e.full_width_until_x;
  if (t <= 60 || i <= 0) return 0;
  const r = t > mt.root ? mt.stemZ(t) : 0, n = mt.deck(t) - r, l = n > 1e-7 ? mt.upper(t, (i - r) / n)[1] : 0;
  let T;
  if (t <= c)
    T = 18.6;
  else {
    let h = mt.root, f = mt.p.stem_profile[mt.p.stem_profile.length - 1][0];
    for (let S = 0; S < 25; S++) {
      const I = (h + f) * 0.5;
      mt.stemZ(I) < i ? h = I : f = I;
    }
    const A = (h + f) * 0.5, g = Math.max(0, Math.min(1, (A - t) / (A - c))), y = mt.root - (mt.root - 60) * g;
    T = 18.6 * Math.max(0, mt.breadth(y) / 18.6) ** (1 - 0.45 * Gt(0, 18, i));
  }
  return (T - l) * Gt(e.vertical_blend[0], e.vertical_blend[1], i);
}
function Yo(t, i, e) {
  const c = J0(t, e);
  let r = i;
  return Math.abs(r) > 0.01 && (r += Math.sign(r) * i0(c, e)), [c, r, e];
}
function _t(t, i = 0) {
  const e = t.aft + i, c = t.front - i, r = t.half_width - i, n = Math.max(0.8, t.corner - i), l = Math.max(2, t.front_depth - i), T = [];
  for (let h = 0; h < 9; h++) {
    const f = Math.PI + h * Math.PI / 16;
    T.push([e + n + n * Math.cos(f), -r + n + n * Math.sin(f)]);
  }
  for (let h = 1; h <= 40; h++) T.push([e + n + (c - l - e - n) * h / 40, -r]);
  for (let h = 1; h <= 40; h++) {
    const f = -Math.PI / 2 + Math.PI * h / 40;
    T.push([c - l + l * Math.cos(f), r * Math.sin(f)]);
  }
  for (let h = 1; h <= 40; h++) T.push([c - l + (e + n - c + l) * h / 40, r]);
  for (let h = 1; h < 9; h++) {
    const f = Math.PI / 2 + h * Math.PI / 16;
    T.push([e + n + n * Math.cos(f), r - n + n * Math.sin(f)]);
  }
  if (t.id === "L6") {
    const [h, f] = Bt.special.L6_outstand_range, A = Bt.special.L6_outstand;
    return T.map(([g, y]) => [g, y + Math.sign(y) * A * Gt(0, 1, (g - h) / 6) * Gt(0, 1, (f - g) / 6)]);
  }
  return T;
}
function vo(t, i, e) {
  const c = [];
  for (let r = 0; r < t.length; r++) {
    const n = t[r], l = t[(r + 1) % t.length], T = l[0] - n[0];
    let h = 0, f = 1;
    if (Math.abs(T) < 1e-8) {
      if (n[0] < i || n[0] > e) continue;
    } else {
      const A = (i - n[0]) / T, g = (e - n[0]) / T;
      h = Math.max(0, Math.min(A, g)), f = Math.min(1, Math.max(A, g));
    }
    f <= h || c.push([[n[0] + h * (l[0] - n[0]), n[1] + h * (l[1] - n[1])], [n[0] + f * (l[0] - n[0]), n[1] + f * (l[1] - n[1])]]);
  }
  return c;
}
function Q0(t) {
  const { starMat: i, portMat: e, redMat: c, deckMat: r, funnelLogoMat: n } = Y0(t), l = /* @__PURE__ */ new Map(), T = /* @__PURE__ */ new Set([-161.8, mt.root, mt.cap, mt.nose, 161.8]);
  for (let x = -161.8; x < 100; x += 2) T.add(Number(x.toFixed(6)));
  for (let x = 100; x <= 161.8; x += 0.45) T.add(Number(x.toFixed(6)));
  for (const x of Object.values(mt.p))
    if (Array.isArray(x) && x.length && Array.isArray(x[0]))
      for (const R of x) T.add(R[0]);
  const h = [...T].filter((x) => x >= -161.8 && x <= 161.8).sort((x, R) => x - R), f = h.filter((x) => x <= mt.nose), A = [.../* @__PURE__ */ new Set([...Array.from({ length: 25 }, (x, R) => R / 24), 2 / 13.5])].sort((x, R) => x - R), g = [
    ...Array.from({ length: 17 }, (x, R) => R / 16),
    ...Array.from({ length: 21 }, (x, R) => 1 + R / 20).slice(1),
    ...Array.from({ length: 9 }, (x, R) => 2 + R / 8).slice(1)
  ], y = [], S = [], I = [], C = /* @__PURE__ */ new Map(), N = (x) => {
    let [R, v, G] = x;
    if (G > Dt.bottom_z && R > Dt.x_start && R < Dt.x_end) {
      const Y = mt.breadth(R);
      Math.abs(Y) > 1e-6 && (v = v * (Y - a0(R, G)) / Y);
    }
    const [F, $, z] = Yo(R, v, G), U = `${Math.round(F * 1e6)},${Math.round($ * 1e6)},${Math.round(z * 1e6)}`;
    let V = C.get(U);
    return V === void 0 && (V = y.length, y.push([F, $, z]), C.set(U, V)), V;
  }, K = (x, R) => {
    const v = [];
    for (const G of x) v.includes(G) || v.push(G);
    v.length >= 3 && (S.push(v), I.push(R));
  }, B = (x, R, v, G, F, $ = !1) => {
    const z = [];
    for (const U of x) {
      const V = [];
      for (const Y of R) {
        const [j, X, tt] = v(U, Y);
        V.push(N([j, F * X, tt]));
      }
      z.push(V);
    }
    for (let U = 0; U < z.length - 1; U++)
      for (let V = 0; V < R.length - 1; V++) {
        const Y = [z[U][V], z[U + 1][V], z[U + 1][V + 1], z[U][V + 1]];
        K($ ? Y.reverse() : Y, G);
      }
    return z;
  }, L = {
    "-1": B(h, A, (x, R) => mt.upper(x, R), 0, -1, !1),
    1: B(h, A, (x, R) => mt.upper(x, R), 0, 1, !0)
  }, o = {
    "-1": B(f, g, (x, R) => mt.lower(x, R), 1, -1, !0),
    1: B(f, g, (x, R) => mt.lower(x, R), 1, 1, !1)
  };
  for (let x = 0; x < h.length - 1; x++)
    K([L[-1][x][A.length - 1], L[-1][x + 1][A.length - 1], L[1][x + 1][A.length - 1], L[1][x][A.length - 1]], 2), h[x] >= mt.root && K([L[-1][x][0], L[1][x][0], L[1][x + 1][0], L[-1][x + 1][0]], 0);
  for (let x = 0; x < f.length - 1; x++)
    f[x] >= mt.root && K([o[-1][x][0], o[-1][x + 1][0], o[1][x + 1][0], o[1][x][0]], 1);
  for (const [x, R] of [[L, 0], [o, 1]])
    for (let v = 0; v < x[-1][0].length - 1; v++) {
      const G = R === 0 ? [x[-1][0][v], x[-1][0][v + 1], x[1][0][v + 1], x[1][0][v]] : [x[-1][0][v], x[1][0][v], x[1][0][v + 1], x[-1][0][v + 1]];
      K(G, R);
    }
  const s = No(y, S), a = [], p = [], m = [], b = [i, e, c, r];
  for (let x = 0; x < s.length; x++) {
    const R = s[x];
    let v = 0, G = 0;
    for (const pt of R)
      v += y[pt][2], G += y[pt][1];
    v /= R.length, G /= R.length;
    const F = y[R[0]], $ = y[R[1]], z = y[R[2]], U = $[0] - F[0], V = $[1] - F[1], Y = $[2] - F[2], j = z[0] - F[0], X = z[1] - F[1], tt = z[2] - F[2], nt = V * tt - Y * X, ft = Y * j - U * tt, at = U * X - V * j, yt = Math.hypot(nt, ft, at) || 1, At = at / yt > 0.8 && v > 12;
    a.push(v < -1e-3 ? 2 : At ? 3 : G < 0 ? 0 : 1), p.push(!At && I[x] !== 2), m.push(R.map((pt) => [(y[pt][0] + 161.8) / 323.6, y[pt][2] / 24]));
  }
  const d = zo(y, s, {
    smooth: p,
    matIndices: a,
    uvs: m
  }), w = new H.Mesh(d, b);
  w.name = "AboveWaterHull", w.castShadow = !0, w.receiveShadow = !0, t.group("hull").add(w);
  const u = Bt.decks, M = Object.fromEntries(u.map((x) => [x.id, x])), _ = Bt.slab_thickness, O = Bt.special, E = Bt.bridge, P = M.L5.z + (M.L6.z - M.L5.z) * E.roof_fraction, Z = kt.front_facade, q = (x, R, v, G) => {
    const F = M[R];
    if (!F || R === "BOAT" || R === "L1" || x[0] <= 75) return x;
    const $ = F.front - v;
    let z = Z.x_at_z + Z.dx_dz * (x[2] - Z.z) - (G ? Z.wall_setback : v);
    return G && (z -= Z.dx_dz * 0.28), [x[0] + (z - $) * Gt(75, 105, x[0]), x[1], x[2]];
  }, W = (x, R, v, G = 0, F = !1, $ = !0, z = !1) => {
    z ? R.v = R.v.map((V) => Yo(V[0], V[1], V[2])) : $ && (R.v = R.v.map((V) => q(V, v, G, F)));
    const U = t.emit(R, `AMC_G03_${x}`, t.g03Mats, "superstructure");
    return l.set(U.name, U), U;
  }, ot = (x, R, v, G, F, $, z, U = 0, V = !1, Y = !0, j = !1) => {
    const X = new D();
    return X.prism(R, v, G, F), z !== void 0 && X.mi.length > 1 && (X.mi[X.mi.length - 1] = z), W(x, X, $, U, V, Y, j);
  }, J = (x, R, v, G, F, $, z) => {
    for (const [U, V, Y] of Bt.regions) {
      const j = zt(zt(R, V, !0), Y, !1);
      if (j.length > 2) {
        const X = new D();
        X.prism(j, v, G, F);
        const tt = x.split("_")[0];
        if (x.includes("WINDOW") && !x.includes("DARK_WINDOW") && U === "FORE")
          for (let nt = 0; nt < X.f.length; nt++) {
            const ft = X.f[nt], at = ft.reduce((At, pt) => At + X.v[pt][0], 0) / ft.length;
            q([at, 0, v], tt, $, z)[0] > 82 && nt % 3 !== 0 && (X.mi[nt] = 0);
          }
        W(`${x}_${U}`, X, tt, $, z, !0);
      }
    }
  }, et = (x, R, v, G, F = !1, $ = 2.1) => {
    const z = x.split("_")[0];
    if (["L2", "L3", "L4", "L5", "L5_FORE", "L6_FORWARD", "L7_FORWARD"].includes(x)) {
      ot(`FORM_${x}_WHITE_CORE`, R, v, G, 0, z, void 0, $, !0, !0);
      const Y = R.map((pt, rt) => Math.hypot(R[(rt + 1) % R.length][0] - pt[0], R[(rt + 1) % R.length][1] - pt[1])), j = [0];
      for (const pt of Y) j.push(j[j.length - 1] + pt);
      const X = j[j.length - 1], tt = (pt, rt) => {
        const ct = (pt % X + X) % X;
        let Mt = j.findIndex((Wo, xo) => xo < R.length && j[xo + 1] > ct);
        Mt < 0 && (Mt = R.length - 1);
        const Rt = R[Mt], It = R[(Mt + 1) % R.length], Ht = Y[Mt], bo = (ct - j[Mt]) / Math.max(1e-6, Ht);
        return [Rt[0] + (It[0] - Rt[0]) * bo + (It[1] - Rt[1]) / Ht * rt, Rt[1] + (It[1] - Rt[1]) * bo - (It[0] - Rt[0]) / Ht * rt];
      }, nt = kt.cabins, ft = Math.max(1, Math.floor(X / nt.pitch)), at = X / ft, yt = M[z], At = yt.half_width - 2.1;
      for (const [pt, rt, ct, Mt, Rt] of [
        ["WINDOW", 0.32, nt.window_width, nt.window_height, nt.window_sill],
        ["DOOR", 1.75, nt.door_width, nt.door_height, nt.door_sill]
      ]) {
        const It = new D();
        let Ht = yt.aft + yt.corner + O.bare_end_length;
        (z === "L6" || z === "L7") && (Ht = Math.max(Ht, O.black_stop_x));
        const bo = Math.min(...R.map((Nt) => Nt[0])), Wo = Math.max(...R.map((Nt) => Nt[0]));
        Ht = Math.max(Ht, bo);
        const xo = Math.min(85, Wo);
        for (let Nt = Ht; Nt + 2.7 <= xo; Nt += 3.1) {
          const oo = Nt + (pt === "WINDOW" ? 0.28 : 1.72);
          for (const Wt of [-1, 1]) {
            const jo = Math.min(Wt * (At + 0.045), Wt * (At + 0.095)), Ko = Math.max(Wt * (At + 0.045), Wt * (At + 0.095));
            It.prism([[oo, jo], [oo + ct, jo], [oo + ct, Ko], [oo, Ko]], v + Rt, Math.min(v + Rt + Mt, G - 0.18), 1);
          }
        }
        for (let Nt = 0; Nt < ft; Nt++) {
          const oo = tt(Nt * at + 1.5, 0);
          if (oo[0] >= yt.aft + yt.corner && oo[0] <= 85) continue;
          const Wt = Nt * at + rt;
          It.prism([tt(Wt, 0.045), tt(Wt + ct, 0.045), tt(Wt + ct, 0.095), tt(Wt, 0.095)], v + Rt, Math.min(v + Rt + Mt, G - 0.18), 1);
        }
        W(`FORM_${x}_${pt}S`, It, z, $, !0, !0);
      }
      return;
    }
    const U = Math.min(0.6, (G - v) * 0.22), V = Math.min(0.4, (G - v) * 0.18);
    J(`${x}_SILL`, R, v, v + U, 0, $, !0), J(`${x}${F ? "_DARK_WINDOW" : "_WINDOW"}`, R, v + U, G - V, F ? 3 : 1, $, !0), J(`${x}_HEADER`, R, G - V, G, 0, $, !0);
  }, lt = (x, R, v, G, F, $ = 0.08, z = -1e9, U = 1e9) => {
    const V = _t(R, $), Y = _t(R, $ + 0.11), j = V.length, X = new D(), tt = V.map((rt, ct) => {
      const Mt = (rt[0] + V[(ct + 1) % j][0]) * 0.5;
      return Mt >= z && Mt <= U;
    }), nt = [];
    for (const rt of [v, G])
      for (const ct of [V, Y]) for (const [Mt, Rt] of ct) nt.push([Mt, Rt, rt]);
    const ft = [], at = [];
    for (let rt = 0; rt < j; rt++) {
      if (!tt[rt]) continue;
      const ct = (rt + 1) % j, Mt = V[rt][0] > 95 && x.includes("BALUSTRADE") ? 0 : F, Rt = [
        [rt, ct, 2 * j + ct, 2 * j + rt],
        [j + ct, j + rt, 3 * j + rt, 3 * j + ct],
        [2 * j + rt, 2 * j + ct, 3 * j + ct, 3 * j + rt],
        [ct, rt, j + rt, j + ct]
      ];
      tt[(rt - 1 + j) % j] || Rt.push([rt, 2 * j + rt, 3 * j + rt, j + rt]), tt[ct] || Rt.push([ct, j + ct, 3 * j + ct, 2 * j + ct]);
      for (const It of Rt)
        ft.push(It), at.push(Mt);
    }
    const yt = /* @__PURE__ */ new Map(), At = [], pt = ft.map(
      (rt) => rt.map((ct) => {
        let Mt = yt.get(ct);
        return Mt === void 0 && (Mt = At.length, At.push(nt[ct]), yt.set(ct, Mt)), Mt;
      })
    );
    X.v = At, X.f = pt, X.mi = at, X.smooth = pt.map(() => !1), W(x, X, R.id, $, !1, !0);
  }, st = (x, R, v, G, F = 0) => {
    const $ = new H.Vector3(...R), z = new H.Vector3(...v), U = z.clone().sub($);
    if (U.lengthSq() < 1e-12) return;
    U.normalize();
    const V = new H.Vector3().crossVectors(U, Math.abs(U.z) < 0.9 ? new H.Vector3(0, 0, 1) : new H.Vector3(1, 0, 0)).normalize().multiplyScalar(G), Y = new H.Vector3().crossVectors(U, V).normalize().multiplyScalar(G), j = x.v.length;
    for (const X of [$, z])
      for (const tt of [X.clone().add(V).add(Y), X.clone().sub(V).add(Y), X.clone().sub(V).sub(Y), X.clone().add(V).sub(Y)])
        x.v.push([tt.x, tt.y, tt.z]);
    for (const X of [[3, 2, 1, 0], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]])
      x.f.push(X.map((tt) => j + tt)), x.mi.push(F), x.smooth.push(!1);
  }, xt = (x, R, v, G = -1e9, F = 1e9, $) => {
    const z = new D(), U = O.railing_height;
    for (const [V, Y] of vo(_t(R, 0.15), G, F)) {
      let j = [[V, Y]];
      if ($ && V[1] < -13.8 && Y[1] < -13.8) {
        const [X, tt] = $, nt = Math.min(V[0], Y[0]), ft = Math.max(V[0], Y[0]);
        if (nt < tt && ft > X) {
          j = [];
          const at = Y[0] - V[0] || 1;
          nt < X && j.push([V, [X, V[1] + (X - V[0]) / at * (Y[1] - V[1])]]), ft > tt && j.push([[tt, V[1] + (tt - V[0]) / at * (Y[1] - V[1])], Y]);
        }
      }
      for (const [X, tt] of j) {
        for (const ft of [0.38, 0.73, U]) st(z, [X[0], X[1], v + ft], [tt[0], tt[1], v + ft], 0.035);
        const nt = Math.max(1, Math.ceil(Math.hypot(tt[0] - X[0], tt[1] - X[1]) / O.railing_post_spacing));
        for (let ft = 0; ft < nt; ft++) {
          const at = X[0] + ft / nt * (tt[0] - X[0]), yt = X[1] + ft / nt * (tt[1] - X[1]);
          st(z, [at, yt, v], [at, yt, v + U], 0.045);
        }
      }
    }
    z.v.length && W(x, z, R.id, 0.15, !1, !0);
  }, ut = (x, R, v, G) => {
    const F = new D();
    for (const [$, z] of vo(_t(R, 0.2), -1e9, 1e9)) {
      const U = Math.max(1, Math.ceil(Math.hypot(z[0] - $[0], z[1] - $[1]) / 1.7));
      for (let V = 0; V < U; V++)
        st(F, [$[0] + V / U * (z[0] - $[0]), $[1] + V / U * (z[1] - $[1]), v], [$[0] + V / U * (z[0] - $[0]), $[1] + V / U * (z[1] - $[1]), G], 0.045);
    }
    W(`${x}_PROMENADE_MULLIONS`, F, x, 0.2, !1, !1);
  }, gt = (x, R, v, G, F = -1e9) => {
    const $ = new D(), z = R.half_width, U = Bt.balcony_depth;
    let V = Math.max(R.aft + R.corner + O.bare_end_length, F);
    const Y = Math.min(85, R.front - R.front_depth - O.bare_end_length);
    for (; V < Y; ) {
      for (const j of [-1, 1]) {
        const X = Math.min(j * (z - U), j * (z - 0.22)), tt = Math.max(j * (z - U), j * (z - 0.22));
        $.prism([[V, X], [V + 0.1, X], [V + 0.1, tt], [V, tt]], v, G, 0);
      }
      V += 3.1;
    }
    $.v.length && W(`${x}_BALCONY_DIVIDERS`, $, x, 2.1, !1, !0);
  }, Et = [];
  for (const [x, R, v] of [["AFT", -130, -92], ["MID", -92, 75], ["FORE", 75, 81]]) {
    const G = Array.from({ length: 65 }, (z, U) => R + (v - R) * U / 64), F = new D();
    for (const z of G)
      for (const [U, V] of [[13.5, -1], [13.5, 1], [20.4, 1], [20.4, -1]])
        F.v.push([z, V * _o(z, U), U]);
    for (let z = 0; z < G.length - 1; z++)
      for (let U = 0; U < 4; U++)
        F.f.push([z * 4 + U, z * 4 + (U + 1) % 4, (z + 1) * 4 + (U + 1) % 4, (z + 1) * 4 + U]), F.mi.push(0), F.smooth.push(!1);
    F.f.push([3, 2, 1, 0], Array.from({ length: 4 }, (z, U) => (G.length - 1) * 4 + U)), F.mi.push(0, 0), F.smooth.push(!1, !1);
    const $ = W(`BOAT_${x}`, F, "BOAT", 0, !1, !1, !0);
    Et.push({ name: $.name, mesh: $, minX: R, maxX: v });
  }
  {
    const x = L[-1].filter((G, F) => h[F] <= -130).map((G, F) => mt.upper(h[F], 1)).map(([G, F, $]) => [G, F]), R = new D();
    for (const [G, F] of x) R.v.push([G, -F, 13.5], [G, F, 13.5], [G, F, 20.4], [G, -F, 20.4]);
    for (let G = 0; G < x.length - 1; G++)
      for (let F = 0; F < 4; F++)
        R.f.push([G * 4 + F, G * 4 + (F + 1) % 4, (G + 1) * 4 + (F + 1) % 4, (G + 1) * 4 + F]), R.mi.push(0), R.smooth.push(!1);
    x.length > 0 && (R.f.push([3, 2, 1, 0], [0, 1, 2, 3].map((G) => (x.length - 1) * 4 + G)), R.mi.push(0, 0), R.smooth.push(!1, !1));
    const v = W("BOAT_AFT_ROOMS", R, "BOAT", 0, !1, !1, !0);
    Et.push({ name: v.name, mesh: v, minX: -162, maxX: -129.5 });
  }
  {
    const x = H0.decks.find((v) => v.id === "BOAT"), R = new D();
    R.prism(_t(x), 13.5, 13.78, 0), R.mi.length > 1 && (R.mi[R.mi.length - 1] = 2), R.v = R.v.map(([v, G, F]) => [v, v > Dt.x_start && v < Dt.x_end ? G * (_o(v, F) - 0.12) / 18.3 : G, F]), W("BOAT_DECK", R, "BOAT", 0, !1, !1, !0);
  }
  const bt = kt.L6_closed, Q = { ...M.L6, aft: bt.bottom_aft, corner: bt.corner }, dt = { ...M.L7, aft: bt.top_aft, corner: bt.corner };
  for (let x = 0; x < u.length; x++) {
    const R = u[x], v = R.z, G = R.id, F = x + 1 < u.length ? u[x + 1].z : v;
    if (G !== "BOAT") {
      if (G === "L6")
        ot("L6_DECK", _t(Q), v, v + _, 0, "L6", 2, 0, !1, !0);
      else if (G === "L7")
        ot("L7_DECK", _t(dt), v, v + _, 0, "L7", 2, 0, !1, !0);
      else {
        let $ = _t(R);
        G === "L5" && ($ = zt($, E.aft, !1)), ot(`${G}_DECK`, $, v, v + _, 0, G, 2, 0, !1, !0);
      }
      if (G === "L1")
        lt(`${G}_SILL`, R, v + _, v + 0.7, 0, 0.25), lt(`${G}_ENCLOSED_GLAZING`, R, v + 0.7, F - 0.55, 1, 0.25), lt(`${G}_HEADER`, R, F - 0.55, F - _, 0, 0.25), ot(`${G}_OVERHANG_ROOF`, _t(R), F - _, F, 0, G, void 0, 0, !1, !1), ut(G, R, v + 0.7, F - 0.55);
      else if (G === "ROOF")
        xt(`${G}_WHITE_RAIL`, R, v + _);
      else if (G === "L2" || G === "L3" || G === "L4" || G === "L5")
        G === "L2" && ot("L2_FORECASTLE_CONNECTOR", zt(_t(R), 90, !0), 23.6, v, 0, G, void 0, 0, !1, !1), G === "L4" || G === "L5" ? (et(G, zt(_t(R, 2.1), E.aft, !1), v + _, F, !1, 2.1), lt(`${G}_BALUSTRADE`, R, v + _, v + _ + 1.12, 1, 0.08, -1e9, E.aft), G === "L5" && (et(`${G}_FORE`, zt(_t(R, 2.1), E.aft, !0), P, F, !1, 2.1), lt(`${G}_FORE_BALUSTRADE`, R, P, P + 1.12, 0, 0.08, E.aft, 1e9))) : (et(G, _t(R, 2.1), v + _, F, !1, 2.1), lt(`${G}_BALUSTRADE`, R, v + _, v + _ + 1.12, 1, 0.08)), gt(G, R, v + _, F - 0.1);
      else if (G === "L6") {
        const $ = O.black_stop_x;
        et("L6_FORWARD", zt(_t(R, 2.1), $, !0), v + _, F, !1, 2.1), lt(`${G}_FORWARD_BALUSTRADE`, R, v + _, v + _ + 1.12, 1, 0.08, $), gt(G, R, v + _, F - 0.1, $);
      } else if (G === "L7") {
        const $ = O.L7_black_start_x, z = O.black_stop_x;
        et("L7_CLOSED", zt(zt(_t(R, 0.5), $, !0), z, !1), v + _, F, !0, 0.5), et("L7_FORWARD", zt(_t(R, 2.1), z, !0), v + _, F, !1, 2.1), lt(`${G}_FORWARD_BALUSTRADE`, R, v + _, v + _ + 1.12, 1, 0.08, z), gt(G, R, v + _, F - 0.1, z);
      } else G === "L8" ? et(G, _t(R, 0.65), v + _, F, !0, 0.65) : G === "L9" && (et(G, _t(R, 1.5), v + _, F, !1, 1.5), xt(`${G}_WHITE_RAIL`, R, v + _));
    }
  }
  {
    const [x, R] = O.fore_join_x, v = M.L2.z - 0.05, G = M.L2.half_width, F = Array.from({ length: 49 }, (z, U) => x + (R - x) * U / 48), $ = new D();
    for (const z of F) {
      const [, U, V] = mt.upper(z, 1), Y = V < 24.79 ? i0(z, V) : 0;
      $.v.push([z, -(U + Y), V], [z, U + Y, V], [z, G, v], [z, -G, v]);
    }
    for (let z = 0; z < F.length - 1; z++)
      for (let U = 0; U < 4; U++)
        $.f.push([4 * z + U, 4 * z + (U + 1) % 4, 4 * (z + 1) + (U + 1) % 4, 4 * (z + 1) + U]), $.mi.push(0), $.smooth.push(!1);
    $.f.push([3, 2, 1, 0], [0, 1, 2, 3].map((z) => 4 * (F.length - 1) + z)), $.mi.push(0, 0), $.smooth.push(!1, !1), W("L1_FORE_JOIN", $, "L1", 0, !1, !1);
  }
  {
    const x = zt(_t(Q), bt.front, !1), R = zt(_t(dt), bt.front, !1), v = (U, V = 160) => {
      const Y = U.map((tt, nt) => Math.hypot(U[(nt + 1) % U.length][0] - tt[0], U[(nt + 1) % U.length][1] - tt[1])), j = [0];
      for (const tt of Y) j.push(j[j.length - 1] + tt);
      const X = j[j.length - 1];
      return Array.from({ length: V }, (tt, nt) => {
        const ft = X * nt / V;
        let at = j.findIndex((rt, ct) => ct < U.length && j[ct + 1] > ft);
        at < 0 && (at = U.length - 1);
        const yt = (ft - j[at]) / Math.max(1e-6, Y[at]), At = U[at], pt = U[(at + 1) % U.length];
        return [At[0] + yt * (pt[0] - At[0]), At[1] + yt * (pt[1] - At[1])];
      });
    }, G = v(x), F = v(R), $ = (U) => {
      const V = Math.max(0, (U - 39.88) / (bt.top_z - 39.88));
      return G.map((Y, j) => [Y[0] + (F[j][0] - Y[0]) * V, Y[1] + (F[j][1] - Y[1]) * V]);
    };
    for (const [U, V, Y, j] of [["FORM_L6_GLASS", 39.88, 42.98, 3], ["FORM_L6_HEADER", 42.98, 43.2, 0]]) {
      const X = new D();
      X.loft([$(V).map(([tt, nt]) => [tt, nt, V]), $(Y).map(([tt, nt]) => [tt, nt, Y])], j, !0, !1), W(U, X, "L6", 0, !1, !1);
    }
    const z = new D();
    for (const [U, V] of vo(_t(dt), -1e9, 4.3)) {
      for (const j of [0.38, 0.73, 1.1]) st(z, [U[0], U[1], 43.48 + j], [V[0], V[1], 43.48 + j], 0.035);
      const Y = Math.max(1, Math.ceil(Math.hypot(V[0] - U[0], V[1] - U[1]) / 2));
      for (let j = 0; j < Y; j++) {
        const X = U[0] + j / Y * (V[0] - U[0]), tt = U[1] + j / Y * (V[1] - U[1]);
        st(z, [X, tt, 43.48], [X, tt, 43.48 + 1.1], 0.045);
      }
    }
    W("FORM_L7_EDGE_RAIL", z, "L7", 0, !1, !1);
  }
  for (const [x, R, v] of [["N1", 14.7, 18.5], ["N2", 10.5, 12.7]]) {
    const G = new D();
    for (const $ of [-0.035, 0.035])
      for (const [z, U] of [[R, -13], [R, 13], [v, 13], [v, -13]]) G.v.push([so(z) + $, U, z]);
    G.f.push([3, 2, 1, 0], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]), G.mi.push(3, 3, 3, 3, 3, 3), G.smooth.push(!1, !1, !1, !1, !1, !1), W(`FORM_${x}_STERN_GLAZING`, G, x, 0, !1, !1);
    const F = new D();
    for (let $ = 0; $ < 11; $++) {
      const z = -13 + $ * 2.6;
      st(F, [so(R) - 0.07, z, R], [so(v) - 0.07, z, v], 0.04);
    }
    for (const $ of [R, v]) st(F, [so($) - 0.07, -13, $], [so($) - 0.07, 13, $], 0.05);
    W(`FORM_${x}_STERN_FRAMES`, F, x, 0, !1, !1);
  }
  const wt = { id: "L7", z: M.L7.z, aft: O.aft_house_start, front: O.aft_house_front, half_width: 14.4, front_depth: 5, corner: 5 }, Ct = M.L7.z, Ot = M.L8.z, St = M.L9.z;
  et("AFT_HOUSE_L7", _t(wt), Ct + _, Ot - _, !1, 0);
  const Ut = { ...wt, aft: wt.aft - 6, half_width: 15.8, front: wt.front + 2 };
  ot("AFT_HOUSE_L7_EAVE", _t(Ut), Ot - _, Ot, 0, "L7", void 0, 0, !1, !1);
  {
    const x = new D();
    for (const R of [wt.aft - 4, wt.aft + 9])
      for (const v of [-12.8, 12.8]) st(x, [R, v, Ct + _], [R, v, Ot - _], 0.16);
    W("AFT_CANOPY_COLUMNS", x, "L7", 0, !1, !1);
  }
  const Vt = { ...wt, aft: wt.aft + 5, front: wt.front - 5, half_width: 13.6 };
  et("AFT_HOUSE_L8", _t(Vt), Ot, St - _, !1, 0), ot("AFT_HOUSE_L8_ROOF", _t({ ...Vt, half_width: 14.4 }), St - _, St, 0, "L8", void 0, 0, !1, !1), xt("AFT_L8_WHITE_RAIL", Ut, Ot), xt("AFT_L9_WHITE_RAIL", { ...Vt, half_width: 14.4 }, St, -1e9, 1e9, [-44, -42]);
  const qt = O.funnel_platform, $t = { id: "LOCAL_L9", z: St, aft: qt.aft, front: qt.front, half_width: qt.half_width, front_depth: qt.front_depth, corner: qt.corner }, vt = Bt.funnel;
  et("FUNNEL_PLATFORM_HOUSE", _t($t), St, vt.base - _, !1, 0);
  const io = { ...$t, half_width: $t.half_width + 0.8, aft: $t.aft - 0.8, front: $t.front + 0.8 };
  ot("FUNNEL_PLATFORM_ROOF", _t(io), vt.base - _, vt.base, 0, "LOCAL_L9", void 0, 0, !1, !1), xt("FUNNEL_PLATFORM_WHITE_RAIL", io, vt.base);
  const Yt = M[E.floor].z, Mo = { id: "BRIDGE", z: Yt, aft: E.aft, front: E.front, half_width: E.half_width, front_depth: E.front_depth, corner: E.corner };
  ot("BRIDGE_WING_FLOOR", _t(Mo), Yt, Yt + 0.36, 0, "L4", void 0, 0, !1, !1);
  {
    const x = _t(Mo, 0.65), R = _t(Mo), v = x.length, G = new D();
    G.loft([x.map(([$, z]) => [$, z, Yt + 0.36]), R.map(([$, z]) => [$, z, P - 0.45])], 1, !0, !1), W("BRIDGE_GLAZING", G, "L4", 0, !1, !1), ot("BRIDGE_EAVE", _t({ ...Mo, front: E.front + 0.55, half_width: E.half_width + 0.45 }), P - 0.45, P, 0, "L4", void 0, 0, !1, !1);
    const F = new D();
    for (let $ = 0; $ < v; $++) {
      const z = ($ + 1) % v, U = Math.hypot(x[z][0] - x[$][0], x[z][1] - x[$][1]);
      if (U < 0.2) continue;
      const V = Math.min(0.12 / U, 0.4), Y = x[$], j = [Y[0] + V * (x[z][0] - Y[0]), Y[1] + V * (x[z][1] - Y[1])], X = R[$], tt = [X[0] + V * (R[z][0] - X[0]), X[1] + V * (R[z][1] - X[1])], nt = F.v.length;
      for (const [ft, at] of [[Yt + 0.36, [Y, j]], [P - 0.45, [X, tt]]]) {
        const yt = at[1][0] - at[0][0], At = at[1][1] - at[0][1], pt = Math.hypot(yt, At) || 1;
        for (const rt of [0.025, 0.14])
          for (const [ct, Mt] of at) F.v.push([ct + At / pt * rt, Mt - yt / pt * rt, ft]);
      }
      for (const ft of [[0, 1, 5, 4], [2, 6, 7, 3], [0, 4, 6, 2], [1, 3, 7, 5], [0, 2, 3, 1], [4, 5, 7, 6]])
        F.f.push(ft.map((at) => nt + at)), F.mi.push(0), F.smooth.push(!1);
    }
    W("BRIDGE_MULLIONS", F, "L4", 0, !1, !1);
  }
  {
    const x = Array.from({ length: 64 }, (Y, j) => [
      vt.x + vt.half_length * Math.cos(j * it / 64),
      vt.half_width * Math.sin(j * it / 64)
    ]), R = x.map(([Y, j]) => [vt.x + (Y - vt.x) * 0.9, j * 0.87]), v = new D();
    v.loft([x.map(([Y, j]) => [Y, j, vt.base]), R.map(([Y, j]) => [Y, j, vt.shoulder])], 0, !0, !0);
    const G = No(v.v, v.f), F = [], $ = [], z = [];
    for (const Y of G) {
      let j = 0;
      for (const Rt of Y) j += v.v[Rt][1];
      j /= Y.length;
      const X = v.v[Y[0]], tt = v.v[Y[1]], nt = v.v[Y[2]], ft = [tt[0] - X[0], tt[1] - X[1], tt[2] - X[2]], at = [nt[0] - X[0], nt[1] - X[1], nt[2] - X[2]], yt = ft[1] * at[2] - ft[2] * at[1], At = ft[2] * at[0] - ft[0] * at[2], pt = ft[0] * at[1] - ft[1] * at[0], rt = Math.hypot(yt, At, pt) || 1, ct = Math.abs(At / rt), Mt = Math.abs(pt / rt);
      F.push(ct > 0.4 ? 1 : 0), z.push(Mt < 0.2), $.push(
        Y.map((Rt) => {
          const It = (v.v[Rt][0] + 67) / 12;
          return [j > 0 ? 1 - It : It, (v.v[Rt][2] - 55.3) / 12.3];
        })
      );
    }
    const U = zo(v.v, G, { smooth: z, matIndices: F, uvs: $ }), V = new H.Mesh(U, [t.mats.G03_WHITE, n]);
    V.name = "AMC_G03_FUNNEL_CASING", V.castShadow = !0, V.receiveShadow = !0, t.group("superstructure").add(V);
  }
  const go = Fo(1024, 384, (x, R, v) => {
    x.clearRect(0, 0, R, v), x.fillStyle = "#182026", x.textAlign = "center", x.textBaseline = "middle", x.font = '700 84px "PingFang SC","STHeiti","Arial Unicode MS",sans-serif', x.fillText("爱达·魔都号", R / 2, 76), x.font = '600 52px "Arial","Helvetica Neue",sans-serif', x.fillText("ADORA MAGIC CITY", R / 2, 195), x.font = '600 40px "Arial","Helvetica Neue",sans-serif', x.fillText("SHANGHAI", R / 2, 300);
  });
  go && t.extraTextures.push(go);
  const h0 = new H.MeshStandardMaterial({
    name: "AMC_STERN_LABEL.mat",
    color: 16777215,
    transparent: !0,
    alphaTest: 0.2,
    roughness: 0.5,
    polygonOffset: !0,
    polygonOffsetFactor: -2,
    side: H.DoubleSide,
    ...go ? { map: go } : { opacity: 0 }
  }), Ao = new H.Mesh(new H.PlaneGeometry(11.5, 4.4), h0);
  Ao.name = "AMC_LABEL_STERN_GROUP";
  const Vo = 9.55, _0 = so(Vo) - 0.06;
  Ao.position.set(_0, 0, Vo);
  const $o = new H.Vector3(-1, 0, kt.aft_plane.dx_dz).normalize(), Ho = new H.Vector3(0, -1, 0), p0 = new H.Vector3().crossVectors($o, Ho).normalize();
  return Ao.quaternion.setFromRotationMatrix(new H.Matrix4().makeBasis(Ho, p0, $o)), t.group("hull").add(Ao), { hullMesh: w, boatWalls: Et, surfaceMeshes: l };
}
const k0 = { length: 13.35, beam: 6.4, height: 7.2, keel_z: 11.7, stations: [[-6.675, 0.58, 0.55, 1.65, 3.32], [-6.1, 0.82, 0.22, 1.68, 3.88], [-4.9, 0.97, 0.06, 1.7, 4.02], [-3, 1, 0, 1.7, 4.05], [0, 1, 0, 1.7, 4.05], [2.6, 0.97, 0.08, 1.72, 4.02], [4.4, 0.82, 0.3, 1.82, 3.78], [5.7, 0.49, 0.65, 1.97, 3.13], [6.5, 0.16, 1.17, 2.12, 2.42], [6.675, 0.025, 1.83, 2.17, 2.21]], door_centers_x: [-3, 1.2], door_width: 1.65, lifting_x: [-4.5, 4.3], station_reference_height: 4.05, minimum_side_clearance: 0.25, support_inboard_fraction: 0.42 }, te = { root_y: 17.7, cable_radius: 0.027 }, oe = [{ id: "B01", x: 65, variant: "FORE", heading: "+X", host: "AMC-G03-BOAT_DECK", roof: "AMC-G03-L1_DECK" }, { id: "B02", x: 49, variant: "STANDARD", heading: "+X", host: "AMC-G03-BOAT_DECK", roof: "AMC-G03-L1_DECK" }, { id: "B03", x: 33, variant: "STANDARD", heading: "+X", host: "AMC-G03-BOAT_DECK", roof: "AMC-G03-L1_DECK" }, { id: "B04", x: 3, variant: "STANDARD", heading: "+X", host: "AMC-G03-BOAT_DECK", roof: "AMC-G03-L1_DECK" }, { id: "B05", x: -13, variant: "STANDARD", heading: "+X", host: "AMC-G03-BOAT_DECK", roof: "AMC-G03-L1_DECK" }, { id: "B06", x: -29, variant: "STANDARD", heading: "+X", host: "AMC-G03-BOAT_DECK", roof: "AMC-G03-L1_DECK" }, { id: "B07", x: -45, variant: "STANDARD", heading: "+X", host: "AMC-G03-BOAT_DECK", roof: "AMC-G03-L1_DECK" }, { id: "B08", x: -61, variant: "STANDARD", heading: "+X", host: "AMC-G03-BOAT_DECK", roof: "AMC-G03-L1_DECK" }, { id: "B09", x: -77, variant: "STANDARD", heading: "+X", host: "AMC-G03-BOAT_DECK", roof: "AMC-G03-L1_DECK" }, { id: "B10", x: -93, variant: "AFT", heading: "+X", host: "AMC-G03-BOAT_DECK", roof: "AMC-G03-L1_DECK" }], ee = { x: 17, length: 6.2, beam: 2.4, keel_z: 15.3 }, ho = {
  boat: k0,
  davit: te,
  slots: oe,
  rescue: ee
};
function wo(t, i, e, c, r) {
  const n = [], l = Eo.geometry.corner_segments;
  for (const [T, h, f] of [
    [t + e / 2 - r, i + c / 2 - r, 0],
    [t - e / 2 + r, i + c / 2 - r, 90],
    [t - e / 2 + r, i - c / 2 + r, 180],
    [t + e / 2 - r, i - c / 2 + r, 270]
  ])
    for (let A = 0; A <= l; A++) {
      const g = H.MathUtils.degToRad(f + A * 90 / l);
      n.push([T + r * Math.cos(g), h + r * Math.sin(g)]);
    }
  return n;
}
function yo(t, i, e, c) {
  const r = e.length, n = t.length;
  t.push(...e, ...c), i.push(Array.from({ length: r }, (l, T) => n + r - 1 - T)), i.push(Array.from({ length: r }, (l, T) => n + r + T));
  for (let l = 0; l < r; l++) i.push([n + l, n + (l + 1) % r, n + r + (l + 1) % r, n + r + l]);
}
function se(t, i) {
  const e = [i.hullMesh, ...i.boatWalls.map((C) => C.mesh)], c = new Map(e.map((C) => [C.name, Uo(C)])), r = /* @__PURE__ */ new Map();
  for (const C of e) {
    C.geometry.computeBoundingBox();
    const N = C.geometry.boundingBox;
    r.set(C.name, [N.min.x, N.max.x]);
  }
  const n = [];
  for (const C of Eo.window_rows) {
    const N = [];
    if ("centers" in C && C.centers) N.push(...C.centers);
    else if ("range" in C && C.range && C.pitch)
      for (let K = C.range[0]; K <= C.range[1] + 1e-6; K += C.pitch) N.push(K);
    for (const K of N) n.push([C.id, K, C.z, C.width, C.height, C.radius, !1]);
  }
  const l = [
    ...ho.slots.flatMap((C) => ho.boat.lifting_x.map((N) => C.x + N)),
    ho.rescue.x - 2,
    ho.rescue.x + 2
  ], T = Eo.vents;
  for (let C = T.range[0]; C <= T.range[1] + 1e-6; C += T.pitch)
    for (const N of T.z_levels)
      N < 13.5 && l.some((K) => Math.abs(C - K) < T.width / 2 + 0.35) || n.push(["GRILLE", C, N, T.width, T.height, 0.13, !0]);
  const h = /* @__PURE__ */ new Map(), f = /* @__PURE__ */ new Map(), A = /* @__PURE__ */ new Map([
    [-1, new D()],
    [1, new D()]
  ]), g = (C, N) => {
    let K = C.get(N);
    return K || (K = new D(), C.set(N, K)), K;
  };
  for (const C of [-1, 1]) {
    const N = new H.Vector3(0, -C, 0);
    for (const [K, B, L, o, s, a, p] of n) {
      let m;
      if (L + s / 2 < 13.5 || B > 81 ? m = i.hullMesh : m = i.boatWalls.find((et) => {
        const [lt, st] = r.get(et.name);
        return B >= lt && B <= st;
      })?.mesh, !m) continue;
      const b = c.get(m.name), d = (J, et) => b.raycast(new H.Vector3(J, C * 40, et), N, 40);
      if (!d(B, L)) continue;
      const w = wo(B, L, o, s, a), u = wo(B, L, o + 0.14, s + 0.14, a + 0.07), M = w.map(([J, et]) => d(J, et)), _ = u.map(([J, et]) => d(J, et));
      if (M.some((J) => !J) || _.some((J) => !J)) continue;
      const O = M, E = _, P = (J, et) => [J.x, J.y + C * et, J.z], Z = g(h, `${K}_${C}`);
      for (yo(Z.v, Z.f, O.map((J) => P(J, 0.012)), O.map((J) => P(J, -0.02))); Z.mi.length < Z.f.length; )
        Z.mi.push(0), Z.smooth.push(!1);
      const q = g(f, `${K}_${C}`), W = w.length, ot = q.v.length;
      for (const [J, et] of [[E, 0.045], [O, 0.045], [E, -0.02], [O, -0.02]])
        for (const lt of J) q.v.push(P(lt, et));
      for (let J = 0; J < W; J++) {
        const et = (J + 1) % W;
        for (const lt of [[J, et, W + et, W + J], [2 * W + J, 3 * W + J, 3 * W + et, 2 * W + et], [J, 2 * W + J, 2 * W + et, et], [W + J, W + et, 3 * W + et, 3 * W + J]])
          q.f.push(lt.map((st) => ot + st)), q.mi.push(0), q.smooth.push(!1);
      }
      if (p) {
        const J = A.get(C);
        for (let et = B - o / 2 + 0.16; et < B + o / 2 - 0.1; et += T.bar_pitch) {
          const lt = [d(et - 0.035, L - s / 2 + 0.12), d(et + 0.035, L - s / 2 + 0.12), d(et + 0.035, L + s / 2 - 0.12), d(et - 0.035, L + s / 2 - 0.12)];
          if (lt.every(Boolean)) {
            const st = lt;
            for (yo(J.v, J.f, st.map((xt) => P(xt, 0.035)), st.map((xt) => P(xt, -0.01))); J.mi.length < J.f.length; )
              J.mi.push(0), J.smooth.push(!1);
          }
        }
      }
      if (K.includes("GALLERY")) {
        const J = A.get(C), et = L - s / 2, lt = [];
        for (const st of [0.4, 0.78, 1.1]) lt.push([B - o / 2 + 0.08, et + st, o - 0.16, 0.055]);
        for (let st = 0; st < 8; st++) lt.push([B - o / 2 + 0.12 + st * (o - 0.24) / 7, et + 0.12, 0.055, 1.02]);
        for (const [st, xt, ut, gt] of lt) {
          const Et = [d(st, xt), d(st + ut, xt), d(st + ut, xt + gt), d(st, xt + gt)];
          if (Et.every(Boolean)) {
            const bt = Et;
            for (yo(J.v, J.f, bt.map((Q) => P(Q, 0.03)), bt.map((Q) => P(Q, -0.01))); J.mi.length < J.f.length; )
              J.mi.push(0), J.smooth.push(!1);
          }
        }
      }
    }
  }
  const y = c.get(i.hullMesh.name), S = g(h, "TRANSOM_0"), I = g(f, "TRANSOM_0");
  for (const C of [5, 9])
    for (const N of [-11, -7, -3, 3, 7, 11]) {
      const K = (w, u) => y.raycast(new H.Vector3(-180, w, u), new H.Vector3(1, 0, 0), 40), B = wo(N, C, 2, 1.1, 0.22), L = wo(N, C, 2.14, 1.24, 0.29), o = B.map(([w, u]) => K(w, u)), s = L.map(([w, u]) => K(w, u));
      if (o.some((w) => !w) || s.some((w) => !w)) continue;
      const a = o, p = s, m = (w, u) => [w.x - u, w.y, w.z];
      for (yo(S.v, S.f, a.map((w) => m(w, 0.012)), a.map((w) => m(w, -0.02))); S.mi.length < S.f.length; )
        S.mi.push(0), S.smooth.push(!1);
      const b = B.length, d = I.v.length;
      for (const [w, u] of [[p, 0.04], [a, 0.04], [p, -0.02], [a, -0.02]])
        for (const M of w) I.v.push(m(M, u));
      for (let w = 0; w < b; w++) {
        const u = (w + 1) % b;
        for (const M of [[w, u, b + u, b + w], [2 * b + w, 3 * b + w, 3 * b + u, 2 * b + u], [w, 2 * b + w, 2 * b + u, u], [b + w, b + u, 3 * b + u, 3 * b + w]])
          I.f.push(M.map((_) => d + _)), I.mi.push(0), I.smooth.push(!1);
      }
    }
  for (const [C, N] of h.entries())
    N.v.length && t.emit(N, `AMC_G04_${C}_GLAZING`, [t.boatMats.GLASS], "hull");
  for (const [C, N] of f.entries())
    N.v.length && t.emit(N, `AMC_G04_${C}_FRAMES`, [t.mats.G03_WHITE], "hull");
  for (const [C, N] of A.entries())
    N.v.length && t.emit(N, `AMC_G04_VERTICAL_GRILLES_${C}`, [t.mats.G03_WHITE], "hull");
}
const to = ho, mo = to.boat.stations, Co = mo.map((t) => t[0]), ne = uo(Co, mo.map((t) => t[1])), re = uo(Co, mo.map((t) => t[2])), ae = uo(Co, mo.map((t) => t[3])), ie = uo(Co, mo.map((t) => t[4]));
function Jt(t) {
  return [ne(t), re(t), ae(t), ie(t)];
}
function c0(t, i) {
  const [e, , c, r] = Jt(t), n = Math.max(1e-4, r - c);
  return to.boat.beam / 2 * e * 0.97 * Math.sqrt(Math.max(0, 1 - Math.abs((i - c) / n) ** 5));
}
function Xo(t, i) {
  const e = (L, o, s, a) => {
    const p = [];
    for (let m = 0; m < L.length; m++) {
      const b = L[m], d = L[(m + 1) % L.length], w = a ? b[o] >= s : b[o] <= s, u = a ? d[o] >= s : d[o] <= s;
      if (w && p.push(b), w !== u) {
        const M = (s - b[o]) / (d[o] - b[o]);
        p.push([b[0] + M * (d[0] - b[0]), b[1] + M * (d[1] - b[1])]);
      }
    }
    return p;
  }, c = [], r = [], n = /* @__PURE__ */ new Map(), l = /* @__PURE__ */ new Map(), T = (L) => {
    const o = `${Math.round(L[0] * 1e6)},${Math.round(L[1] * 1e6)}`;
    let s = n.get(o);
    return s === void 0 && (s = c.length, c.push(L), n.set(o, s)), s;
  }, h = Math.min(...t.map((L) => L[0])), f = Math.max(...t.map((L) => L[0])), A = Math.min(...t.map((L) => L[1])), g = Math.max(...t.map((L) => L[1])), y = Math.max(1, Math.ceil((f - h) / 0.18)), S = Math.max(1, Math.ceil((g - A) / 0.18));
  for (let L = 0; L < y; L++)
    for (let o = 0; o < S; o++) {
      let s = t.slice();
      for (const [m, b, d] of [
        [0, h + (f - h) * L / y, !0],
        [0, h + (f - h) * (L + 1) / y, !1],
        [1, A + (g - A) * o / S, !0],
        [1, A + (g - A) * (o + 1) / S, !1]
      ])
        s.length && (s = e(s, m, b, d));
      const a = [];
      for (const m of s) {
        const b = T(m);
        (!a.length || b !== a[a.length - 1]) && a.push(b);
      }
      if (a.length > 1 && a[0] === a[a.length - 1] && a.pop(), a.length < 3) continue;
      let p = 0;
      for (let m = 0; m < a.length; m++) {
        const b = c[a[m]], d = c[a[(m + 1) % a.length]];
        p += b[0] * d[1] - d[0] * b[1];
      }
      if (!(Math.abs(p) < 1e-8)) {
        r.push(a);
        for (let m = 0; m < a.length; m++) {
          const b = a[m], d = a[(m + 1) % a.length], w = b < d ? `${b}|${d}` : `${d}|${b}`;
          l.set(w, (l.get(w) ?? 0) + 1);
        }
      }
    }
  const I = [...new Set(r.flat())].sort((L, o) => L - o), C = new Map(I.map((L, o) => [L, o])), N = I.length, K = to.boat.height / to.boat.station_reference_height, B = new D();
  for (const L of [0.035, 0.07])
    for (const o of I) {
      const [s, a] = c[o];
      B.v.push([s, i * (c0(s, a) + L), a * K]);
    }
  for (const L of r)
    B.f.push(L.map((o) => C.get(o)).reverse()), B.f.push(L.map((o) => N + C.get(o))), B.mi.push(0, 0), B.smooth.push(!0, !0);
  for (const [L, o] of l.entries()) {
    if (o !== 1) continue;
    const [s, a] = L.split("|").map(Number);
    B.f.push([C.get(s), C.get(a), N + C.get(a), N + C.get(s)]), B.mi.push(0), B.smooth.push(!0);
  }
  return B.buildGeometry();
}
function ce(t) {
  const i = to.boat, e = 36, c = 16, r = i.length, n = i.beam / 2, l = i.height / i.station_reference_height, T = Array.from({ length: e }, (_, O) => -r / 2 + r * O / (e - 1)), h = new D(), f = new D(), A = [], g = [];
  for (const _ of T) {
    const [O, E, P, Z] = Jt(_);
    A.push(Array.from({ length: c + 1 }, (q, W) => [_, n * O * Math.cos(Math.PI * W / c), (P - (P - E) * Math.sin(Math.PI * W / c) ** 0.7) * l])), g.push(Array.from({ length: c + 1 }, (q, W) => [_, n * O * 0.97 * Math.cos(Math.PI * W / c), (P + (Z - P) * Math.sin(Math.PI * W / c) ** 0.4) * l]));
  }
  h.loft(A, 0, !0, !0), f.loft(g, 0, !0, !0);
  const y = new D();
  for (const _ of [-1, 1]) {
    const O = T.map((E) => {
      const [P, , Z] = Jt(E);
      return Array.from({ length: 6 }, (q, W) => [E, _ * n * P + 0.065 * Math.cos(W * Math.PI / 3), (Z + 0.065 * Math.sin(W * Math.PI / 3)) * l]);
    });
    y.loft(O, 0, !0, !0);
  }
  const S = new D();
  S.box([(-r / 2 - 0.055 + -r / 2 - 0.012) / 2, 0, 0.94 * l], [0.043, 2.44, 0.2 * l], 0);
  const I = new D();
  for (const _ of [-1, 1]) {
    for (const O of i.door_centers_x) {
      const E = _ * (c0(O + 0.55, 2.7) + 0.1);
      I.rod([O + 0.55, E, 2.6 * l], [O + 0.55, E, 2.85 * l], 0.045, 0, void 0, 6);
    }
    for (let O = 0; O < 15; O++) {
      const E = -5.7 + O * 0.73, P = Array.from({ length: 7 }, (Z, q) => {
        const W = E + q * 0.68 / 6, [ot, , J] = Jt(W);
        return [W, _ * (n * ot + 0.035), (J - 0.07 - 0.23 * Math.sin(Math.PI * q / 6)) * l];
      });
      for (let Z = 0; Z < P.length - 1; Z++) I.rod(P[Z], P[Z + 1], 0.022, 0, void 0, 5);
    }
  }
  for (const _ of i.lifting_x) {
    const [, , , O] = Jt(_);
    I.box([_, 0, (O + 0.015) * l], [0.32, 0.36, 0.21 * l], 0);
  }
  const C = [
    { name: "HULL", geo: h.buildGeometry(), mat: t.boatMats.WHITE },
    { name: "CANOPY", geo: f.buildGeometry(), mat: t.boatMats.ORANGE },
    { name: "RUB_RAIL", geo: y.buildGeometry(), mat: t.boatMats.RUBBER },
    { name: "FWD_WIN", geo: S.buildGeometry(), mat: t.boatMats.GLASS },
    { name: "METAL", geo: I.buildGeometry(), mat: t.boatMats.METAL }
  ];
  for (const _ of [-1, 1]) {
    const O = _ > 0 ? "P" : "S", E = i.door_width / 2;
    for (let Z = 0; Z < i.door_centers_x.length; Z++) {
      const q = i.door_centers_x[Z], W = [[q - E, 1.91], [q + E, 1.91], [q + E, 3.65], [q + E - 0.13, 3.79], [q - E + 0.13, 3.79], [q - E, 3.65]];
      C.push({ name: `${O}_DOOR_${Z}`, geo: Xo(W, _), mat: t.boatMats.DOOR });
    }
    const P = [[3.35, 3.28], [3.45, 3.69], [3.8, 3.79], [4.28, 3.67], [4.78, 3.38], [5.22, 2.97], [5, 2.87], [4.32, 2.97], [3.65, 3.13]];
    C.push({ name: `${O}_WINDSCREEN`, geo: Xo(P, _), mat: t.boatMats.GLASS });
  }
  const N = h.v.filter((_) => _[1] <= 0), K = [], B = new D(), L = new D(), o = t.group("boats");
  for (const _ of to.slots) {
    let O = 18.6;
    for (const [E, P, Z] of N) {
      const q = _o(_.x + E, i.keel_z + Z) - P;
      q > O && (O = q);
    }
    O += i.minimum_side_clearance;
    for (const E of [-1, 1]) {
      K.push(new H.Matrix4().makeTranslation(_.x, E * O, i.keel_z));
      const P = to.davit, Z = P.root_y, q = O - Z;
      for (const W of i.lifting_x) {
        const ot = _.x + W;
        B.box([ot, E * (q / 2 - 0.74), 20.1], [0.6, Math.abs(q + 1.92), 0.6], 0), B.rod([ot, E * (Z - 1.5), 19.6], [ot, E * (Z + q), 19.4], 0.2, 0, void 0, 4), B.box([ot, E * (Z + q + 0.03), 19.55], [0.44, 0.37, 0.5], 0);
        const [, , , J] = Jt(W), et = i.keel_z + (J + 0.12) * l;
        for (const Q of [-0.075, 0.075]) L.rod([ot + Q, E * (Z + q), 19.5], [ot + Q, E * (Z + q), et], P.cable_radius, 0, void 0, 6);
        const [, lt, st] = Jt(W), xt = -3.2 * i.support_inboard_fraction, ut = O + xt, [gt] = Jt(W), Et = st - (st - lt) * Math.max(0, 1 - (xt / (n * gt)) ** 2) ** 0.35, bt = i.keel_z + Et * l - 0.07;
        for (const Q of [10.2, 12.55]) {
          const dt = _o(ot, Q);
          B.rod([ot, E * (dt - 0.06), Q], [ot, E * ut, bt], Q === 10.2 ? 0.2 : 0.13, 0, void 0, 4);
        }
        B.box([ot, E * ut, bt + 0.065], [0.68, 0.6, 0.13], 0);
      }
    }
  }
  for (const _ of C) {
    const O = To(`AMC_G04_BOATS_${_.name}`, _.geo, _.mat, K);
    o.add(O);
  }
  t.emit(B, "AMC_G04_DAVITS_AND_SUPPORTS", [t.boatMats.WHITE], "boats"), t.emit(L, "AMC_G04_DAVIT_CABLES", [t.boatMats.METAL], "boats");
  const s = to.rescue, a = s.length / 2, p = s.beam / 2, m = 48, b = Array.from({ length: m }, (_, O) => [a * Math.cos(O * it / m), p * Math.sin(O * it / m)]), d = new D();
  d.loft(
    [
      [0.76, 0],
      [1, 0.8],
      [0.84, 0.8],
      [0.65, 0.28]
    ].map(([_, O]) => b.map(([E, P]) => [E * _, P * _, O])),
    0,
    !0,
    !0
  );
  const w = new D();
  for (const _ of [-1.4, 0, 1.4]) w.box([_, 0, 0.62], [0.5, 1.66, 0.18], 0);
  w.box([0, -0.1, 1.03], [0.7, 0.8, 0.64], 0);
  for (const _ of [-0.6, 0.6]) w.rod([-1, _, 0.65], [-1, _, 2.35], 0.06);
  w.rod([-1, -0.6, 2.35], [-1, 0.6, 2.35], 0.06), w.mi = w.mi.map(() => 0);
  const u = [
    new H.Matrix4().makeTranslation(s.x, 21, s.keel_z),
    new H.Matrix4().makeTranslation(s.x, -21, s.keel_z)
  ];
  o.add(To("AMC_G04_RESCUE_HULL", d.buildGeometry(), t.boatMats.ORANGE, u)), o.add(To("AMC_G04_RESCUE_SEATS", w.buildGeometry(), t.boatMats.WHITE, u));
  const M = new D();
  for (const _ of [-1, 1]) {
    const O = _ * 21, E = s.keel_z;
    for (const P of [-2, 2]) {
      const Z = Math.min(_ * -5, _ * 0.22), q = Math.max(_ * -5, _ * 0.22);
      M.box([s.x + P, O + (Z + q) / 2, E + 4.9], [0.44, q - Z, 0.4], 0), M.rod([s.x + P, O, E + 4.7], [s.x + P, O, E + 1.25], 0.025, 0, void 0, 6);
      for (const W of [-0.9, 0.9]) M.rod([s.x + P, O, E + 1.25], [s.x + P, O + W, E + 0.8], 0.025, 0, void 0, 6);
      for (const W of [10.2, 12.5]) {
        const ot = _ * (_o(s.x + P, W) - 21 - 0.06);
        M.rod([s.x + P, O + ot, W], [s.x + P, O, E - 0.04], 0.14, 0, void 0, 4);
      }
    }
  }
  t.emit(M, "AMC_G04_RESCUE_DAVIT", [t.boatMats.WHITE], "boats");
}
const fe = { center_x: -61, bottom: 67.5, top: 77, rx: 9.36, ry: 5.22, rings: 18, posts: 28, band_height: 0.16, band_depth: 0.16, post_radius: 0.07, pipes: [[-65, -2.15, 1.28, 76.5], [-60.8, -2, 1.45, 76.8], [-56.4, -1.5, 1.2, 76.25], [-64, 2.05, 1.1, 76.15], [-59.1, 2.1, 1.25, 76.6]] }, le = { base: [77, 0, 54.88], lower_half_length: 3.2, lower_half_width: 2.5, rake: -0.21, frame_height: 18, whip_height: 29.3, platforms: [[7, 4.6, 3.2], [12, 4, 3], [18, 3, 5.2], [23.4, 1.7, 2.2]], radars: [[8, 5.5, 5.3], [14, 5.2, 7], [19, 2.2, 8.5]] }, de = [{ id: "AFT_S", anchor: [-105, -11.2, 50.8], radius: 2.65, stem: 2.2, host: "AMC_G03_AFT_HOUSE_L8_ROOF", placement: "PHOTO_LED" }, { id: "AFT_P", anchor: [-91, 10.8, 50.8], radius: 2.65, stem: 2.2, host: "AMC_G03_AFT_HOUSE_L8_ROOF", placement: "BACKSIDE_APPROXIMATION" }, { id: "MID_S", anchor: [11, -14.5, 47], radius: 2.8, stem: 4.3, host: "AMC_G03_L7_CLOSED_HEADER_MID", placement: "PHOTO_LED" }, { id: "MID_P", anchor: [14, 14.5, 47], radius: 2.8, stem: 4.3, host: "AMC_G03_L7_CLOSED_HEADER_MID", placement: "BACKSIDE_APPROXIMATION" }, { id: "FORE_S", anchor: [51.5, -9.6, 54.88], radius: 3.2, stem: 1.8, host: "AMC_G03_ROOF_DECK", placement: "PHOTO_LED" }, { id: "FORE_P", anchor: [60, 9.6, 54.88], radius: 2.65, stem: 1.8, host: "AMC_G03_ROOF_DECK", placement: "PHOTO_LED" }], he = [[95, -10, 54.88, 5.3], [95, 10, 54.88, 5.3], [59, 0, 54.88, 8.3]], _e = { center: [64, 0, 54.88], size: [12, 9, 2.2] }, f0 = {
  funnel: fe,
  mast: le,
  radomes: de,
  auxiliary_masts: he,
  equipment_house: _e
}, co = f0;
function pe(t, i, e, c, r, n) {
  const l = [[i - r, e - n], [i + r, e - n], [i + r, e + n], [i - r, e + n]];
  for (let T = 0; T < 4; T++) {
    const h = l[T], f = l[(T + 1) % 4];
    for (const g of [0.4, 0.78, 1.1]) t.rod([h[0], h[1], c + g], [f[0], f[1], c + g], 0.035, 0, void 0, 6);
    const A = Math.max(1, Math.ceil(Math.hypot(f[0] - h[0], f[1] - h[1]) / 1.5));
    for (let g = 0; g < A; g++) {
      const y = g / A, S = h[0] + y * (f[0] - h[0]), I = h[1] + y * (f[1] - h[1]);
      t.rod([S, I, c], [S, I, c + 1.1], 0.045, 0, void 0, 8);
    }
  }
}
function ue(t) {
  const i = [], e = co.funnel, c = e.center_x, r = e.bottom, n = e.top, l = e.rx, T = e.ry, h = new D();
  for (let u = 0; u < e.rings; u++) {
    const M = r + (n - r - e.band_height) * u / (e.rings - 1);
    h.ring([c, 0], l, T, M, M + e.band_height, e.band_depth, 1, 64);
  }
  t.emit(h, "AMC_G04_TOP_FUNNEL_HORIZONTAL_GRILLE", t.topMats, "top_equipment");
  const f = new D();
  for (let u = 0; u < e.posts; u++) {
    const M = u * it / e.posts, _ = c + (l - 0.12) * Math.cos(M), O = (T - 0.12) * Math.sin(M);
    f.rod([_, O, r], [_, O, n], e.post_radius, 1, void 0, 8);
  }
  for (const u of [r + 0.15, n - 0.25])
    for (const M of [c - 4, c, c + 4]) {
      const _ = (T - 0.3) * Math.sqrt(Math.max(0, 1 - ((M - c) / l) ** 2));
      f.rod([M, -_, u], [M, _, u], 0.085, 1);
    }
  t.emit(f, "AMC_G04_TOP_FUNNEL_VERTICAL_FRAME", t.topMats, "top_equipment"), e.pipes.forEach(([u, M, _, O], E) => {
    const P = new D();
    P.ring([u, M], _, _, r - 0.15, O - 0.22, 0.14, 2, 40), P.ring([u, M], _ + 0.07, _ + 0.07, O - 0.22, O, 0.21, 2, 40), P.rod([u, M, O - 1.1], [u, M, O - 1.06], _ - 0.15, 1, void 0, 40), t.emit(P, `AMC_G04_TOP_EXHAUST_${String(E + 1).padStart(2, "0")}`, t.topMats, "top_equipment");
  });
  const A = new D();
  A.ring([c, 0], l + 0.015, T + 0.015, r - 0.18, r, 0.14, 0, 64), t.emit(A, "AMC_G04_TOP_FUNNEL_SHOULDER_COLLAR", t.topMats, "top_equipment");
  for (const u of co.radomes) {
    const [M, _, O] = u.anchor, E = u.radius, P = u.stem, Z = t.empty(`AMC_G04_TOP_RADOME_${u.id}`, [M, _, O], "top_equipment"), q = new D();
    q.rod([0, 0, 0], [0, 0, 0.18], 0.85, 0, void 0, 24), q.rod([0, 0, 0.18], [0, 0, P - 0.45], 0.34, 0, 0.26, 20), q.ring([0, 0], E * 0.6, E * 0.6, P - 0.4, P - 0.27, 0.13, 0, 40), q.ring([0, 0], E * 0.6, E * 0.6, P, P + 0.12, 0.13, 0, 40);
    for (let ut = 0; ut < 6; ut++) {
      const gt = ut * Math.PI / 3, Et = E * 0.55 * Math.cos(gt), bt = E * 0.55 * Math.sin(gt);
      q.rod([0, 0, Math.max(0.18, P - 1.2)], [Et, bt, P - 0.3], 0.075, 0), q.rod([Et, bt, P - 0.3], [Et, bt, P + 0.12], 0.055, 0);
    }
    t.emit(q, `AMC_G04_TOP_RADOME_${u.id}_SUPPORT`, t.topMats, "top_equipment", [0, 0, 0], 0, Z);
    const W = new D(), ot = 48, J = P + E * 0.76, et = [[P, E * 0.57], [P + 0.14, E * 0.61]];
    for (let ut = 0; ut < 25; ut++) {
      const gt = Math.acos(-0.68) * (1 - ut / 25);
      et.push([J + E * Math.cos(gt), E * Math.sin(gt)]);
    }
    W.loft(
      et.map(([ut, gt]) => Array.from({ length: ot }, (Et, bt) => [gt * Math.cos(bt * it / ot), gt * Math.sin(bt * it / ot), ut])),
      0,
      !1,
      !0
    ), W.f.push(Array.from({ length: ot }, (ut, gt) => ot - 1 - gt)), W.mi.push(0), W.smooth.push(!1);
    const lt = W.v.length;
    W.v.push([0, 0, J + E]);
    const st = (et.length - 1) * ot;
    for (let ut = 0; ut < ot; ut++)
      W.f.push([st + ut, st + (ut + 1) % ot, lt]), W.mi.push(0), W.smooth.push(!0);
    t.emit(W, `AMC_G04_TOP_RADOME_${u.id}_SHELL`, t.topMats, "top_equipment", [0, 0, 0], 0, Z);
    const xt = new D();
    xt.ring([0, 0], E + 0.012, E + 0.012, J - 0.012, J + 0.012, 0.023, 3, 64), t.emit(xt, `AMC_G04_TOP_RADOME_${u.id}_EQUATOR`, t.topMats, "top_equipment", [0, 0, 0], 0, Z);
  }
  const g = co.mast, y = t.empty("AMC_G04_TOP_MAST", g.base, "top_equipment"), S = (u, M, _) => {
    const O = Math.min(u / g.frame_height, 1);
    return [g.rake * u + M * (g.lower_half_length * (1 - O) + 0.75 * O), _ * (g.lower_half_width * (1 - O) + 0.6 * O), u];
  }, I = new D();
  for (const u of [-1, 1])
    for (const M of [-1, 1]) {
      const _ = S(0, u, M);
      I.box([_[0], _[1], 0.1], [1, 1, 0.2], 0), I.rod(_, S(18, u, M), 0.24, 0, 0.14);
    }
  for (const [u, M] of [[0, 3.5], [3.5, 7], [7, 10.5], [10.5, 14], [14, 18]]) {
    for (const _ of [-1, 1])
      I.rod(S(u, -1, _), S(M, 1, _), 0.105, 0), I.rod(S(M, -1, _), S(M, 1, _), 0.1, 0);
    for (const _ of [-1, 1]) I.rod(S(u, _, -1), S(M, _, 1), 0.1, 0);
  }
  I.rod([g.rake * 18, 0, 18], [g.rake * 23.4, 0, 23.4], 0.22, 0, 0.12), t.emit(I, "AMC_G04_TOP_MAST_FRAME", t.topMats, "top_equipment", [0, 0, 0], 0, y);
  const C = new D(), N = new D();
  for (const [u, M, _] of g.platforms) {
    const O = g.rake * u;
    if (C.box([O, 0, u], [M * 2, _ * 2, 0.16], 0), pe(N, O, 0, u + 0.08, M, _), u < 20)
      for (const E of [-1, 1]) C.rod([O, E * 0.5, u - 1.6], [O, E * _, u - 0.08], 0.085, 0);
  }
  t.emit(C, "AMC_G04_TOP_MAST_PLATFORMS", t.topMats, "top_equipment", [0, 0, 0], 0, y), t.emit(N, "AMC_G04_TOP_MAST_RAILS", t.topMats, "top_equipment", [0, 0, 0], 0, y);
  const K = new D();
  for (const u of [-0.36, 0.36]) K.rod([3.5, u, 0.4], [g.rake * 23.4 + 0.9, u, 23.4], 0.045, 0, void 0, 8);
  for (let u = 1; u < 76; u++) {
    const M = u * 0.3, _ = 3.5 + (g.rake * 23.4 + 0.9 - 3.5) * (M - 0.4) / 23;
    K.rod([_, -0.36, M], [_, 0.36, M], 0.032, 0, void 0, 8);
  }
  t.emit(K, "AMC_G04_TOP_MAST_LADDER", t.topMats, "top_equipment", [0, 0, 0], 0, y), g.radars.forEach(([u, M, _], O) => {
    const E = g.rake * u + M, P = new D();
    P.box([(g.rake * u + E) / 2, 0, u], [M + 0.6, 0.5, 0.35], 0), P.rod([g.rake * u, 0, u - 1.5], [E, 0, u - 0.18], 0.1, 0), P.rod([E, 0, u], [E, 0, u + 0.58], 0.22, 0, void 0, 20), t.emit(P, `AMC_G04_TOP_RADAR_${O}_BASE`, t.topMats, "top_equipment", [0, 0, 0], 0, y);
    const Z = ro(`AMC_G04_TOP_RADAR_${O}_PIVOT`, y, [E, 0, u + 0.58]), q = new D();
    q.box([0, 0, 0.17], [0.32, _, 0.34], 0), q.box([0, 0, 0.08], [0.65, 0.85, 0.18], 0), t.emit(q, `AMC_G04_TOP_RADAR_${O}_SCANNER`, t.topMats, "top_equipment", [0, 0, 0], 0, Z.content), i.push(Z.joint);
  });
  const B = new D(), L = g.rake * 23.4;
  for (const [u, M] of [[-1.6, g.whip_height], [1.6, 27.2], [0, 25.4]])
    B.rod([L, u, 23.48], [L, u, M], 0.055, 0, 0.026, 8), u !== 0 && (B.rod([L - 1, u, 23.48], [L, u, 25], 0.035, 0, void 0, 6), B.rod([L + 1, u, 23.48], [L, u, 25], 0.035, 0, void 0, 6));
  t.emit(B, "AMC_G04_TOP_MAST_ANTENNAS", t.topMats, "top_equipment", [0, 0, 0], 0, y);
  const o = co.equipment_house, [s, a, p] = o.center, [m, b, d] = o.size, w = new D();
  w.box([s, a, p + d / 2], [m, b, d], 0), w.box([s, a, p + d + 0.1], [m + 0.5, b + 0.5, 0.2], 0);
  for (const u of [-1, 1])
    for (const M of [s - 4, s, s + 4]) {
      w.box([M, u * (b / 2 + 0.018), p + 1.2], [1.7, 0.08, 1.15], 1);
      for (let _ = 0; _ < 8; _++) w.box([M, u * (b / 2 + 0.07), p + 0.7 + _ * 0.14], [1.65, 0.1, 0.035], 0);
    }
  return t.emit(w, "AMC_G04_TOP_ROOF_EQUIPMENT_HOUSE", t.topMats, "top_equipment"), co.auxiliary_masts.forEach(([u, M, _, O], E) => {
    const P = new D();
    P.rod([u, M, _], [u, M, _ + O], 0.11, 0, 0.035), P.box([u, M, _ + 0.1], [0.75, 0.75, 0.2], 0);
    for (const Z of [-0.9, 0.9]) P.rod([u, M + Z, _], [u, M, _ + O * 0.62], 0.05, 0, void 0, 8);
    P.rod([u, M - 0.75, _ + O - 0.7], [u, M + 0.75, _ + O - 0.7], 0.045, 0, void 0, 8), t.emit(P, `AMC_G04_TOP_AUX_MAST_${String(E).padStart(2, "0")}`, t.topMats, "top_equipment");
  }), i;
}
const me = [{ id: "AFT", center: [-132, 0, 43.48], size: [12, 7], host: "AMC_G03_L7_DECK" }, { id: "LIDO", center: [-9, 0, 43.48], size: [15, 7.5], host: "AMC_G03_L7_DECK" }], Me = [{ id: "AFT_RESORT", x: [-140, -123], y: [-16.8, 16.8], z: 43.48, host: "AMC_G03_L7_DECK" }, { id: "LIDO", x: [-21, 2], y: [-17, 17], z: 43.48, host: "AMC_G03_L7_DECK" }, { id: "SKY_SPORT", x: [6, 22], y: [-16, 16], z: 47, host: "AMC_G03_L7_CLOSED_HEADER_MID" }, { id: "AQUAPARK", x: [-109, -86], y: [-12.5, 12.5], z: 50.8, host: "AMC_G03_AFT_HOUSE_L8_ROOF" }, { id: "OBSERVATION", x: [83, 98], y: [-10, 10], z: 54.88, host: "AMC_G03_ROOF_DECK" }], Zo = {
  pools: me,
  deck_zones: Me
}, ge = { AMC_G04_AM_SPORT_COURT: [-98, 0, 50.84] }, Ae = { x: [2.5, 40], y: [-11.5, 12], z: 51.35 }, be = { center: [24, 5], profile: [[0.9, 55.8], [1.15, 56.05], [2.5, 57], [4, 57.8], [5.3, 58.5], [5.7, 59.6]], segments: 96 }, xe = { BLUE: { radius: 0.92, points: [[36, -5.5, 63.06], [33, -9, 62.5], [25, -9, 61.2], [18, -5, 58.4], [22, -2.8, 56.6], [30, -5, 55.6], [30, -9, 54.9], [23, -10, 54.2], [16, -6.2, 53.1], [10, -6, 52.65]], open_end: 8 }, BOWL_FEED: { radius: 0.85, points: [[36, 3.5, 63], [35, 7, 62.5], [30, 10, 61.6], [23, 10, 60.8], [18, 6, 60], [19, 1, 59.55], [24, -0.2, 59.2]], open_end: 0 }, BOWL_EXIT: { radius: 0.9, points: [[24, 5, 55.8], [24, 5, 54.8], [22, 5, 53.6], [18, 5, 52.65], [14, 5, 52.65], [10, 5, 52.65]], open_end: 8 } }, eo = {
  move: ge,
  deck: Ae,
  bowl: be,
  routes: xe
}, k = 0, Qt = 1, Ft = 2, ht = 3, Kt = 4, no = 5, Lo = 6, Ro = 7, po = 8, Jo = 9, l0 = 10, d0 = 11, Qo = 12, So = 13, Po = 14, fo = 15, ko = 16;
function Zt(t, i, e, c = 1.1, r = k) {
  for (let n = 0; n < i.length - 1; n++) {
    const l = i[n], T = i[n + 1];
    for (const f of [0.38, 0.74, c]) t.rod([l[0], l[1], e + f], [T[0], T[1], e + f], 0.035, r, void 0, 6);
    const h = Math.max(1, Math.ceil(Math.hypot(T[0] - l[0], T[1] - l[1]) / 1.5));
    for (let f = 0; f < h; f++) {
      const A = f / h, g = l[0] + A * (T[0] - l[0]), y = l[1] + A * (T[1] - l[1]);
      t.rod([g, y, e], [g, y, e + c], 0.045, r, void 0, 8);
    }
  }
}
function we(t) {
  const i = {};
  {
    const e = new D();
    for (const l of [-0.31, 0.31]) {
      e.rod([-0.84, l, 0.12], [0.82, l, 0.12], 0.035, ht, void 0, 8);
      for (const T of [-0.68, 0.62]) e.rod([T, l, 0], [T, l, 0.4], 0.035, ht, void 0, 8);
      e.rod([-0.86, l, 0.38], [0.34, l, 0.38], 0.035, ht, void 0, 8), e.rod([0.34, l, 0.38], [0.93, l, 0.91], 0.035, ht, void 0, 8);
    }
    for (let l = 0; l < 13; l++) e.box([-0.78 + l * 0.09, 0, 0.41], [0.055, 0.59, 0.025], Qt);
    e.roundedBox([-0.24, 0, 0.46], [1.2, 0.6, 0.095], 0.07, Kt);
    const c = new D();
    c.roundedBox([0, 0, 0], [0.8, 0.6, 0.09], 0.06, Kt);
    const r = new H.Matrix4().makeRotationY(-0.65), n = new H.Vector3();
    c.v = c.v.map((l) => (n.set(l[0], l[1], l[2]).applyMatrix4(r), [n.x + 0.65, n.y, n.z + 0.69])), e.add(c.v, c.f, Kt), e.rod([-0.66, -0.24, 0.55], [-0.66, 0.24, 0.55], 0.085, k, void 0, 12), i.LOUNGER = e.buildGeometry();
  }
  {
    const e = new D();
    e.roundedBox([0, 0, 0.44], [0.58, 0.58, 0.13], 0.08, Kt);
    for (const c of [-0.22, 0.22]) for (const r of [-0.22, 0.22]) e.rod([c, r, 0], [c, r, 0.43], 0.025, ht, void 0, 8);
    e.roundedBox([0.24, 0, 0.77], [0.1, 0.59, 0.52], 0.035, Ft);
    for (const c of [-0.29, 0.29])
      e.rod([-0.23, c, 0.7], [0.25, c, 0.7], 0.023, ht, void 0, 8), e.rod([-0.23, c, 0.43], [-0.23, c, 0.7], 0.023, ht, void 0, 8);
    i.CHAIR = e.buildGeometry();
  }
  {
    const e = new D();
    e.rod([0, 0, 0], [0, 0, 0.06], 0.28, ht, void 0, 20), e.rod([0, 0, 0.06], [0, 0, 0.73], 0.045, ht, void 0, 10), e.rod([0, 0, 0.73], [0, 0, 0.78], 0.54, k, void 0, 32), e.rod([0.14, 0.08, 0.78], [0.14, 0.08, 0.91], 0.037, po, void 0, 8), e.rod([-0.17, -0.12, 0.78], [-0.17, -0.12, 0.89], 0.035, ht, void 0, 8), i.TABLE = e.buildGeometry();
  }
  {
    const e = new D();
    e.roundedBox([0, 0, 0.32], [2.4, 0.8, 0.3], 0.1, Qt), e.roundedBox([0, 0, 0.53], [2.24, 0.73, 0.17], 0.1, Kt);
    for (const c of [-0.95, 0.95]) for (const r of [-0.27, 0.27]) e.rod([c, r, 0], [c, r, 0.2], 0.035, ht, void 0, 8);
    e.roundedBox([0, 0.32, 0.84], [2.4, 0.14, 0.54], 0.04, Ft);
    for (const c of [-1.12, 1.12]) e.roundedBox([c, 0, 0.7], [0.16, 0.81, 0.34], 0.05, Ft);
    for (const c of [-0.78, 0, 0.78]) e.roundedBox([c, 0.12, 0.75], [0.48, 0.28, 0.34], 0.08, k);
    i.SOFA = e.buildGeometry();
  }
  {
    const e = new D();
    e.rod([0, 0, 0], [0, 0, 0.07], 0.44, ht, void 0, 20), e.rod([0, 0, 0.07], [0, 0, 2.6], 0.045, ht, void 0, 10);
    for (let c = 0; c < 8; c++) {
      const r = c * Math.PI / 4, n = (c + 1) * Math.PI / 4, l = [[0, 0, 2.78], [1.55 * Math.cos(r), 1.55 * Math.sin(r), 2.35], [1.55 * Math.cos(n), 1.55 * Math.sin(n), 2.35]];
      e.add([...l, ...l.map(([T, h, f]) => [T, h, f - 0.025])], [[0, 1, 2], [5, 4, 3], [0, 3, 4, 1], [1, 4, 5, 2], [2, 5, 3, 0]], Kt), e.rod([0, 0, 2.72], l[1], 0.018, ht, void 0, 6);
    }
    i.PARASOL = e.buildGeometry();
  }
  {
    const e = new D();
    e.roundedBox([0, 0, 0.35], [1.3, 0.65, 0.7], 0.09, k), e.roundedBox([0, 0, 0.7], [1.16, 0.52, 0.06], 0.05, no);
    for (let c = 0; c < 9; c++) {
      const r = -0.5 + c % 3 * 0.5, n = -0.16 + Math.floor(c / 3) * 0.16, l = 0.9 + c % 4 * 0.15;
      e.rod([r, n, 0.7], [r, n, l], 0.014, po, void 0, 5);
      for (let T = 0; T < 4; T++) {
        const h = T * Math.PI / 2 + c;
        e.rod([r, n, l - 0.08], [r + 0.22 * Math.cos(h), n + 0.22 * Math.sin(h), l + 0.12], 0.055, po, 5e-3, 5);
      }
    }
    i.PLANTER = e.buildGeometry();
  }
  {
    const e = new D();
    e.rod([0, 0, 0], [0, 0, 0.08], 0.15, ht, void 0, 16), e.rod([0, 0, 0.08], [0, 0, 0.88], 0.055, ht, void 0, 10), e.rod([0, 0, 0.88], [0, 0, 1.09], 0.11, d0, void 0, 16), e.rod([0, 0, 1.09], [0, 0, 1.15], 0.16, ht, void 0, 16), i.LAMP = e.buildGeometry();
  }
  {
    const e = new D();
    e.rod([0, 0, 0], [0, 0, 0.68], 0.23, Qt, void 0, 16), e.ring([0, 0], 0.25, 0.25, 0.68, 0.75, 0.09, ht, 16), e.rod([0, 0, 0.54], [0, 0, 0.57], 0.15, no, void 0, 16), i.BIN = e.buildGeometry();
  }
  {
    const e = new D();
    e.rod([0, -0.6, 0.57], [0, 0.6, 0.57], 0.31, k, void 0, 20);
    for (const c of [-1, 1])
      e.rod([0, c * 0.6, 0.57], [0, c * 0.73, 0.57], 0.31, k, 0.22, 20), e.rod([0, c * 0.36, 0.57], [0, c * 0.43, 0.57], 0.325, Ft, void 0, 20), e.box([0, c * 0.38, 0.14], [0.78, 0.13, 0.28], k);
    e.box([0.315, 0, 0.59], [0.02, 0.32, 0.13], Ft), i.RAFT = e.buildGeometry();
  }
  {
    const e = new D();
    e.ring([0, 0], 0.38, 0.38, -0.06, 0.06, 0.105, l0, 32);
    const c = new H.Matrix4().makeRotationX(Math.PI / 2), r = new H.Vector3();
    e.v = e.v.map((n) => (r.set(n[0], n[1], n[2]).applyMatrix4(c), [r.x, r.y, r.z + 0.9]));
    for (const n of [-0.28, 0.28]) e.rod([n, 0.06, 0], [n, 0.06, 0.9], 0.028, k, void 0, 6);
    i.LIFERING = e.buildGeometry();
  }
  {
    const e = new D();
    e.box([0, 0, 0.45], [0.54, 0.54, 0.1], Kt), e.box([0.24, 0, 0.73], [0.07, 0.54, 0.48], Ft), e.box([0, 0, 0.2], [0.46, 0.46, 0.4], ht), i.BALCONY_CHAIR = e.buildGeometry();
  }
  {
    const e = new D();
    e.rod([0, 0, 0], [0, 0, 0.04], 0.18, ht, void 0, 6), e.rod([0, 0, 0.04], [0, 0, 0.58], 0.03, ht, void 0, 6), e.rod([0, 0, 0.58], [0, 0, 0.62], 0.3, k, void 0, 8), i.BALCONY_TABLE = e.buildGeometry();
  }
  return i;
}
function t0(t, i = 0.35) {
  const e = t.map((r) => new H.Vector3(r[0], r[1], r[2])), c = [];
  for (let r = 0; r < e.length - 1; r++) {
    const n = e[Math.max(r - 1, 0)], l = e[r], T = e[r + 1], h = e[Math.min(r + 2, e.length - 1)], f = Math.max(6, Math.ceil(T.distanceTo(l) / i));
    for (let A = 0; A < f; A++) {
      const g = A / f, y = new H.Vector3(
        0.5 * (2 * l.x + (-n.x + T.x) * g + (2 * n.x - 5 * l.x + 4 * T.x - h.x) * g * g + (-n.x + 3 * l.x - 3 * T.x + h.x) * g * g * g),
        0.5 * (2 * l.y + (-n.y + T.y) * g + (2 * n.y - 5 * l.y + 4 * T.y - h.y) * g * g + (-n.y + 3 * l.y - 3 * T.y + h.y) * g * g * g),
        l.z + (T.z - l.z) * (g * g * (3 - 2 * g))
      );
      c.push(y);
    }
  }
  return c.push(e[e.length - 1]), c;
}
function Bo(t) {
  let i = new H.Vector3(0, 1, 0);
  for (let c = 0; c < t.length - 1; c++) {
    const r = t[c + 1].clone().sub(t[c]);
    if (Math.abs(r.x) + Math.abs(r.y) > 1e-3) {
      i = new H.Vector3(0, 0, 1).cross(r).normalize();
      break;
    }
  }
  const e = [];
  for (let c = 0; c < t.length; c++) {
    const r = t[Math.min(c + 1, t.length - 1)].clone().sub(t[Math.max(0, c - 1)]).normalize();
    let n = new H.Vector3(0, 0, 1).cross(r);
    n.length() < 0.01 && (n = i.clone().addScaledVector(r, -i.dot(r))), n.normalize(), n.dot(i) < 0 && n.negate();
    const l = new H.Vector3().crossVectors(r, n).normalize();
    e.push([n, l, r]), i = n;
  }
  return e;
}
function o0(t, i, e, c = !0, r = 0.065, n = 32) {
  const l = new D(), T = Bo(t), h = [];
  if (t.forEach((y, S) => {
    const [I, C] = T[S];
    if (c)
      h.push(
        Array.from({ length: n }, (N, K) => {
          const B = K * it / n, L = y.clone().addScaledVector(I, Math.cos(B) * (i + r)).addScaledVector(C, Math.sin(B) * (i + r));
          return [L.x, L.y, L.z];
        })
      );
    else {
      const N = [];
      for (const [K, B] of [[i + r, !0], [i, !1]])
        for (let L = 0; L <= n; L++) {
          const s = (B ? L : n - L) * Math.PI / n, a = y.clone().addScaledVector(I, K * Math.cos(s)).addScaledVector(C, -K * Math.sin(s));
          N.push([a.x, a.y, a.z]);
        }
      h.push(N);
    }
  }), !c)
    return l.loft(h, e), l;
  const f = t.map((y, S) => {
    const [I, C] = T[S];
    return Array.from({ length: n }, (N, K) => {
      const B = K * it / n, L = y.clone().addScaledVector(I, Math.cos(B) * i).addScaledVector(C, Math.sin(B) * i);
      return [L.x, L.y, L.z];
    });
  }), A = [...h, ...f.reverse()];
  l.loft(A, e, !1);
  const g = (A.length - 1) * n;
  for (let y = 0; y < n; y++)
    l.f.push([g + y, g + (y + 1) % n, (y + 1) % n, y]), l.mi.push(e), l.smooth.push(!1);
  return l;
}
function ye(t, i) {
  const e = t.group("amenities"), c = we(), r = /* @__PURE__ */ new Map(), n = (o, s, a = 0) => {
    let p = r.get(o);
    p || (p = [], r.set(o, p));
    const m = new H.Matrix4().makeRotationZ(a).setPosition(s[0], s[1], s[2]);
    p.push(m);
  };
  for (const o of Zo.deck_zones) {
    const [s, a] = o.x, [p, m] = o.y, b = o.z, d = new D();
    let w = 0;
    for (let u = p; u < m - 0.01; u += 0.24, w++) {
      let M = s, _ = w % 3 * 1.2;
      for (; M < a - 0.01; ) {
        const O = Math.min(a, M + (M === s ? 4 - _ : 4));
        _ = 0;
        const E = [Qt, Qo, So][((w + Math.floor(M)) % 3 + 3) % 3];
        d.box([(M + O) / 2, u + 0.12, b + 0.025], [O - M - 0.012, Math.min(0.234, m - u), 0.035], E), M = O;
      }
    }
    t.emit(d, `AMC_G04_AM_DECK_${o.id}`, t.amMats, "amenities");
  }
  const l = 43.52;
  for (const o of Zo.pools) {
    const [s, a] = o.size, [p, m, b] = o.center, d = b + 0.04, w = new D(), u = jt(s, a, 1), M = jt(s - 0.6, a - 0.6, 0.7);
    w.prism(u, 0, 0.12, Ro), w.polyRing(u, M, 0.1, 0.95, Ro), w.polyRing(jt(s + 0.16, a + 0.16, 1.08), M, 0.85, 0.98, k);
    const _ = new D();
    _.prism(jt(s - 0.64, a - 0.64, 0.68), 0.7, 0.73, Lo), t.emit(_, `AMC_G04_AM_WATER_${o.id}`, t.amMats, "amenities", [p, m, d]);
    for (const O of [0.25, 0.45, 0.65]) w.polyRing(jt(s - 0.57, a - 0.57, 0.715), M, O, O + 0.018, Jo);
    for (const O of [-1, 1]) {
      for (let P = 0; P < 3; P++) w.box([O * (s / 2 + 0.23 + P * 0.3), 0, 0.15 * (3 - P)], [0.31, 2.8, 0.3 * (3 - P)], k);
      const E = O * (s / 2 - 0.4);
      for (const P of [-0.32, 0.32]) {
        const Z = [[E - O * 0.18, P, 0.27], [E - O * 0.18, P, 1.42], [E + O * 0.3, P, 1.42], [E + O * 0.3, P, 0.97]];
        for (let q = 0; q < Z.length - 1; q++) w.rod(Z[q], Z[q + 1], 0.035, ht, void 0, 10);
      }
      for (const P of [0.3, 0.53, 0.76]) w.rod([E - O * 0.18, -0.32, P], [E - O * 0.18, 0.32, P], 0.033, k, void 0, 8);
    }
    for (const O of [-1, 1]) {
      w.box([0, O * (a / 2 + 0.32), 0.045], [s, 0.2, 0.055], no);
      for (let E = 0; E < Math.floor(s / 0.18); E++) w.box([-s / 2 + 0.1 + E * 0.18, O * (a / 2 + 0.32), 0.079], [0.045, 0.2, 0.018], ht);
    }
    t.emit(w, `AMC_G04_AM_POOL_${o.id}`, t.amMats, "amenities", [p, m, d]);
  }
  for (const [o, s] of [["AFT", -132], ["LIDO", -18]])
    for (const a of [-1, 1]) {
      const p = new D();
      p.rod([0, 0, 0], [0, 0, 0.12], 1.45, k, void 0, 40), p.ring([0, 0], 1.45, 1.45, 0.12, 0.8, 0.22, Ro, 40), p.ring([0, 0], 1.53, 1.53, 0.78, 0.9, 0.3, k, 40), p.rod([0, 0, 0.65], [0, 0, 0.68], 1.2, Lo, void 0, 40);
      for (let m = 0; m < 8; m++) {
        const b = m * Math.PI / 4;
        p.rod([0.91 * Math.cos(b), 0.91 * Math.sin(b), 0.25], [0.91 * Math.cos(b), 0.91 * Math.sin(b), 0.38], 0.2, k, void 0, 10);
      }
      p.box([1.64, 0, 0.16], [0.45, 1.1, 0.32], k), t.emit(p, `AMC_G04_AM_SPA_${o}${a}`, t.amMats, "amenities", [s, a * 7, l]);
    }
  const T = (o, s, a, p, m = 8, b = 3) => {
    const d = new D();
    for (const w of [-m / 2 + 0.12, m / 2 - 0.12])
      for (const u of [-b / 2 + 0.12, b / 2 - 0.12]) d.box([w, u, 1.35], [0.13, 0.13, 2.7], k);
    for (const w of [-b / 2, b / 2]) d.box([0, w, 2.7], [m + 0.15, 0.16, 0.22], k);
    for (let w = 0; w <= Math.floor(m / 0.3); w++) d.box([-m / 2 + w * 0.3, 0, 2.84], [0.09, b + 0.25, 0.12], Qt);
    for (const w of [-m / 2 + 0.15, m / 2 - 0.15])
      for (const u of [-b / 2 + 0.17, b / 2 - 0.17])
        for (let M = 0; M < 5; M++) d.box([w + (M - 2) * 0.055, u, 1.43], [0.04, 0.22, 2.46], Kt);
    t.emit(d, `AMC_G04_AM_PERGOLA_${o}`, t.amMats, "amenities", [s, a, p]);
  };
  for (const o of [-1, 1]) {
    for (const [s, a] of [[[-138, -135.4, -132.8, -130.2, -127.6], 11], [[-12, -9.4, -6.8, -4.2, -1.6], 9.2]])
      for (const p of s) n("LOUNGER", [p, o * a, l], o < 0 ? Math.PI / 2 : -Math.PI / 2);
    T(`AFT${o}`, -131.5, o * 15, l, 11, 2.9);
    for (const s of [-134, -130, -127]) n("SOFA", [s, o * 15, l], o > 0 ? 0 : Math.PI);
    T(`LIDO${o}`, -9.5, o * 14.5, l, 19, 3.4);
    for (const s of [-17, -11, -5, 0]) {
      n("TABLE", [s, o * 14.4, l]);
      for (const a of [-0.92, 0.92]) n("CHAIR", [s + a, o * 14.4, l], a < 0 ? Math.PI : 0);
    }
    for (const s of [-138, -124, -20, 2]) n("PLANTER", [s, o * 16.7, l], Math.PI / 2);
    for (const s of [-137, -125, -16, -5]) n("PARASOL", [s, o * 10.7, l]);
  }
  {
    const o = new D();
    o.roundedBox([0, 0, 0.51], [1.2, 8, 1.02], 0.22, Qt), o.roundedBox([0, 0, 1.1], [1.45, 8.3, 0.16], 0.25, k);
    for (let s = 0; s < 40; s++) o.box([-0.615, -3.9 + s * 0.2, 0.52], [0.035, 0.08, 0.95], So);
    o.rod([-0.85, -3.8, 0.22], [-0.85, 3.8, 0.22], 0.035, ht, void 0, 8);
    for (const s of [-3, -2, -1, 0, 1, 2, 3])
      o.rod([-1.35, s, 0], [-1.35, s, 0.76], 0.045, ht, void 0, 10), o.rod([-1.35, s, 0.76], [-1.35, s, 0.88], 0.22, Ft, void 0, 16);
    t.emit(o, "AMC_G04_AM_BAR_AFT", t.amMats, "amenities", [-119.2, 0, l]);
  }
  for (const o of [-122.8, -22.5]) for (const s of [-1, 1]) n("LIFERING", [o, s * 12, l]);
  {
    const o = new D();
    o.roundedBox([0, 0, 0.035], [13, 14, 0.07], 0.5, Jo), o.box([0, 0, 0.088], [10, 11, 0.032], po);
    for (const p of [-5, 0, 5]) o.box([p, 0, 0.112], [0.055, 11, 0.016], k);
    for (const p of [-5.5, 5.5]) o.box([0, p, 0.112], [10, 0.055, 0.016], k);
    o.ring([0, 0], 1.25, 1.25, 0.104, 0.121, 0.055, k, 40);
    for (const p of [-5.7, 5.7]) o.rod([0, p, 0.08], [0, p, 1.25], 0.045, k, void 0, 8);
    for (const p of [0.55, 0.75, 0.95, 1.15]) o.rod([0, -5.7, p], [0, 5.7, p], 0.012, Ft, void 0, 4);
    for (let p = 0; p < 57; p++) o.rod([0, -5.6 + p * 0.2, 0.55], [0, -5.6 + p * 0.2, 1.15], 0.01, Ft, void 0, 4);
    for (const p of [-7.2, 7.2]) {
      for (const m of [-6.5, -3.25, 0, 3.25, 6.5]) o.rod([m, p, 0.04], [m, p, 3], 0.05, k, void 0, 8);
      for (const m of [0.3, 0.6, 0.9, 1.2, 1.5, 1.8, 2.1, 2.4, 2.7, 3]) o.rod([-6.5, p, m], [6.5, p, m], 0.012, Ft, void 0, 4);
      for (let m = 0; m < 45; m++) o.rod([-6.5 + m * 13 / 44, p, 0.1], [-6.5 + m * 13 / 44, p, 3], 0.01, Ft, void 0, 4);
    }
    const s = eo.move.AMC_G04_AM_SPORT_COURT, a = [s[0], s[1], s[2] + 0.01];
    t.emit(o, "AMC_G04_AM_SPORT_COURT", t.amMats, "amenities", a);
  }
  {
    const o = new D();
    o.prism(jt(10, 6, 2.7), 0, 0.07, po);
    for (const [s, a] of [[-2, -1], [2, 1]])
      o.rod([s, a, 0.07], [s, a, 0.08], 0.1, no, void 0, 16), o.rod([s, a, 0.08], [s, a, 1], 0.015, ht, void 0, 6), o.box([s + 0.14, a, 0.9], [0.28, 0.02, 0.18], l0);
    t.emit(o, "AMC_G04_AM_PUTTING_GREEN", t.amMats, "amenities", [92, 0, 54.92]);
    for (const s of [-1, 1]) {
      for (const a of [86, 90])
        n("SOFA", [a, s * 7, 54.92], s > 0 ? 0 : Math.PI), n("PLANTER", [a, s * 9, 54.92]);
      n("PARASOL", [88, s * 8, 54.92]);
    }
  }
  for (const o of [-1, 1]) {
    let s = 0;
    for (let a = -115; a < -25; a += 8, s++)
      if (n("LAMP", [a, o * 18.65, 43.51]), s % 3 === 0) n("PLANTER", [a, o * 17.8, 43.51]);
      else if (s % 3 === 1) for (const p of [-0.48, 0.48]) n("RAFT", [a + p, o * 17.5, 43.51]);
      else n("SOFA", [a, o * 18, 43.51], o > 0 ? 0 : Math.PI);
    for (const a of [-140, -123, -20, 2])
      n("LAMP", [a, o * 18, 43.51]), n("BIN", [a + 0.7, o * 18, 43.51]);
  }
  [[-78, -8], [-78, 8], [-44, -7], [-44, 7]].forEach(([o, s], a) => {
    const p = new D();
    p.roundedBox([0, 0, 0.6], [2.8, 1.8, 1.2], 0.08, k);
    for (const m of [-0.7, 0.7]) {
      p.rod([m, 0, 1.2], [m, 0, 1.26], 0.5, no, void 0, 24);
      for (let b = 0; b < 8; b++) {
        const d = b * Math.PI / 4;
        p.rod([m, 0, 1.29], [m + 0.44 * Math.cos(d), 0.44 * Math.sin(d), 1.29], 0.018, ht, void 0, 5);
      }
    }
    for (let m = 0; m < 12; m++) p.box([0, -0.916, 0.16 + m * 0.075], [2.45, 0.04, 0.025], no);
    t.emit(p, `AMC_G04_AM_HVAC_${a}`, t.amMats, "amenities", [o, s, 55.2]);
  }), [[-87, 0, 50.84], [55, 0, 54.92]].forEach(([o, s, a], p) => {
    const m = new D();
    m.roundedBox([0, 0, 0.09], [1.5, 1.3, 0.18], 0.12, k);
    for (const b of [-0.48, 0.48]) m.rod([-0.25, b, 0.18], [0.25, b, 0.18], 0.035, ht, void 0, 8);
    t.emit(m, `AMC_G04_AM_ACCESS_HATCH_${p}`, t.amMats, "amenities", [o, s, a]);
  });
  for (const o of Bt.decks) {
    if (!["L2", "L3", "L4", "L5", "L6", "L7"].includes(o.id)) continue;
    let s = o.aft + o.corner + Bt.special.bare_end_length;
    (o.id === "L6" || o.id === "L7") && (s = Math.max(s, 23));
    const a = Math.min(85, o.front - o.front_depth - Bt.special.bare_end_length);
    for (; s + 3.1 < a; s += 3.1)
      for (const p of [-1, 1]) {
        const m = p * (o.half_width - 1.02), b = o.z + 0.28;
        n("BALCONY_TABLE", [s + 1.55, m, b]);
        for (let d = 0; d < 2; d++) n("BALCONY_CHAIR", [s + (d === 0 ? 0.75 : 2.35), m, b], d === 0 ? Math.PI : 0);
      }
  }
  [[-122, -10, 43.52], [-22, 10, 43.52], [6, -9, 47.04]].forEach(([o, s, a], p) => {
    const m = new D();
    m.roundedBox([0, 0, 0.85], [1.2, 0.55, 1.7], 0.08, k);
    for (const b of [0.35, 0.85, 1.35]) {
      m.box([-0.615, 0, b], [0.025, 0.45, 0.37], Qt);
      for (let d = 0; d < 3; d++) m.rod([-0.66, -0.14 + d * 0.14, b + 0.03], [-0.83, -0.14 + d * 0.14, b + 0.03], 0.055, Kt, void 0, 10);
    }
    t.emit(m, `AMC_G04_AM_TOWEL_STATION_${p}`, t.amMats, "amenities", [o, s, a]);
  });
  for (const o of [-1, 1]) {
    const s = new D();
    s.rod([0, 0, 0], [0, 0, 0.08], 0.3, ht, void 0, 20), s.rod([0, 0, 0.08], [0, 0, 1.2], 0.07, ht, void 0, 12);
    for (const a of [-0.12, 0.12])
      s.rod([-0.18, a, 1.3], [0.4, a, 1.44], 0.085, ht, void 0, 12), s.rod([0.39, a, 1.437], [0.42, a, 1.445], 0.075, no, void 0, 12);
    t.emit(s, `AMC_G04_AM_BINOCULAR_${o}`, t.amMats, "amenities", [98, o * 6, 54.92], o * 0.45);
  }
  const h = (o, s, a, p, m, b, d = 1.3) => {
    const w = Math.ceil((b - m) / 0.17);
    for (let u = 0; u < w; u++) {
      const M = (u + 0.5) / w, _ = m + (b - m) * (u + 1) / w;
      o.box([s + (a - s) * M, p, _ - 0.06], [Math.abs(a - s) / w + 0.015, d, 0.12], k);
    }
    for (const u of [p - d / 2, p + d / 2]) {
      o.rod([s, u, m - 0.1], [a, u, b - 0.1], 0.09, k, void 0, 8);
      for (const M of [0.5, 1]) o.rod([s, u, m + M], [a, u, b + M], 0.033, ht, void 0, 8);
      for (let M = 0; M <= w; M += 3) {
        const _ = M / w, O = s + (a - s) * _, E = m + (b - m) * _;
        o.rod([O, u, E], [O, u, E + 1], 0.028, k, void 0, 6);
      }
    }
  };
  for (const o of [-1, 1]) {
    const s = new D();
    h(s, -2.7, 4.3, o * 11.5, 43.52, 47.04), s.box([4.8, o * 11.5, 47], [1, 1.4, 0.08], k), t.emit(s, `AMC_G04_AM_LIDO_SKY_STAIR_${o}`, t.amMats, "amenities"), T(`SKY_LOUNGE${o}`, 65, o * 14, 54.92, 14, 2.5);
    for (const a of [60, 65, 70]) n("SOFA", [a, o * 14, 54.92], o > 0 ? 0 : Math.PI);
  }
  {
    const o = new D();
    h(o, -43, -35, -17.2, 43.48, 47), h(o, -35, -43, -17.2, 47, 50.8);
    for (const [s, a] of [[-35, 47], [-43, 50.8]]) {
      o.box([s, -17.2, a - 0.09], [1.6, 1.5, 0.18], k);
      for (const p of [-17.8, -16.6]) o.rod([s, p, 43.48], [s, p, a - 0.18], 0.1, k, void 0, 10);
    }
    o.box([-43, -15.5, 50.71], [1.5, 3.4, 0.18], k), Zt(o, [[-43.75, -17.2], [-43.75, -14]], 50.8), Zt(o, [[-42.25, -17.2], [-42.25, -14]], 50.8), t.emit(o, "AMC_G04_AM_AFT_PUBLIC_STAIR", t.amMats, "amenities");
  }
  const f = t.group("waterpark"), A = eo.deck, [g, y] = A.x, [S, I] = A.y, C = A.z;
  {
    const o = new D();
    for (const [u, M, _, O] of [[g, 4.7, S, I], [13.5, y, S, I], [4.7, 13.5, S, -10], [4.7, 13.5, -8, I]])
      o.box([(u + M) / 2, (_ + O) / 2, C - 0.15], [M - u, O - _, 0.3], k);
    t.emit(o, "AMC_G04_WP_DECK", t.wpMats, "waterpark");
    const s = new D(), a = Math.ceil((I - S) / 0.26), p = Math.ceil((y - g) / 3);
    for (let u = 0; u < a; u++) {
      const M = S + u * 0.26 + 0.13;
      for (let _ = 0; _ < p; _++) {
        const O = g + _ * 3, E = Math.min(y, O + 3);
        M > -10 && M < -8 && O < 13.5 && E > 4.7 || s.box([(O + E) / 2, M, C + 0.035], [E - O - 0.014, 0.248, 0.05], [Qt, Qo, So][(u + _) % 3]);
      }
    }
    t.emit(s, "AMC_G04_WP_PAVING", t.wpMats, "waterpark");
    const m = [...i.surfaceMeshes.entries()].filter(([u]) => u.includes("DECK") || u.includes("HEADER") || u.includes("ROOF")).map(([, u]) => Uo(u)), b = new D(), d = new H.Vector3(0, 0, -1);
    for (const u of [3.5, 16, 28, 39])
      for (const M of [-10.8, 11.3]) {
        let _ = 47;
        const O = new H.Vector3(u, M, 51.1);
        for (const E of m) {
          const P = E.raycast(O, d, 10);
          P && P.z > _ && (_ = P.z);
        }
        b.box([u, M, _ + 0.06], [0.8, 0.8, 0.12], k), b.rod([u, M, _ + 0.12], [u, M, C - 0.31], 0.17, k, void 0, 12);
      }
    t.emit(b, "AMC_G04_WP_DECK_COLUMNS", t.wpMats, "waterpark");
    const w = new D();
    Zt(w, [[g, S], [y, S], [y, I], [g, I], [g, S]], C + 0.05), Zt(w, [[4.7, -8], [4.7, -10], [13.5, -10]], C + 0.05), Zt(w, [[4.7, -8], [13.5, -8]], C + 0.05), t.emit(w, "AMC_G04_WP_DECK_RAIL", t.wpMats, "waterpark");
  }
  const N = (o, s, a, p, m, b = 1.4) => {
    const d = new H.Vector3(s[0], s[1], p), w = new H.Vector3(a[0], a[1], m), u = w.clone().sub(d), M = new H.Vector3(-u.y, u.x, 0).normalize(), _ = Math.ceil((m - p) / 0.19), O = Math.hypot(u.x, u.y) / _;
    for (let E = 0; E < _; E++) {
      const P = d.clone().lerp(w, (E + 0.5) / _);
      P.z = p + (m - p) * (E + 1) / _ - 0.07, o.box([P.x, P.y, P.z], [O + 0.035, b, 0.14], k);
    }
    for (const E of [-1, 1]) {
      const P = d.clone().addScaledVector(M, E * b / 2), Z = w.clone().addScaledVector(M, E * b / 2);
      o.rod([P.x, P.y, P.z - 0.17], [Z.x, Z.y, Z.z - 0.17], 0.085, k, void 0, 8);
      for (const q of [0.48, 1.05]) o.rod([P.x, P.y, P.z + q], [Z.x, Z.y, Z.z + q], 0.032, k, void 0, 8);
      for (let q = 0; q <= _; q += 3) {
        const W = P.clone().lerp(Z, q / _);
        o.rod([W.x, W.y, W.z], [W.x, W.y, W.z + 1.05], 0.032, k, void 0, 8);
      }
    }
  };
  {
    const o = new D(), s = 62.02;
    o.box([36, -1, s - 0.14], [4.6, 9, 0.28], k);
    for (const p of [33.9, 38.1])
      for (const m of [-5.3, 3.3]) {
        o.box([p, m, C + 0.06], [0.8, 0.8, 0.12], k), o.rod([p, m, C + 0.12], [p, m, s - 0.28], 0.15, k, void 0, 12);
        for (const b of [C + 1, C + 4.5, C + 8]) o.rod([p, m, b], [p < 36 ? 38.1 : 33.9, m, b + 2.5], 0.055, k, void 0, 8);
      }
    for (const p of [33.7, 38.3]) Zt(o, [[p, -5.5], [p, 3.5]], s);
    for (const p of [-5.5, 3.5]) {
      Zt(o, [[33.7, p], [34.3, p]], s), Zt(o, [[37.7, p], [38.3, p]], s);
      for (const m of [34.3, 37.7]) o.rod([m, p, s], [m, p, s + 2.3], 0.045, k, void 0, 8);
      o.rod([34.3, p, s + 2.3], [37.7, p, s + 2.3], 0.045, k, void 0, 8);
    }
    for (let p = 0; p < 6; p++) {
      const m = C + (s - C) * p / 6, b = C + (s - C) * (p + 1) / 6, [d, w] = p % 2 === 0 ? [[33.9, -2], [38.1, -2]] : [[38.1, 0.1], [33.9, 0.1]];
      N(o, d, w, m, b, 1.35), o.box([w[0], -0.95, b - 0.09], [1.45, 3.45, 0.18], k);
    }
    for (const p of [33.9, 38.1]) for (const m of [-5.3, 3.3]) o.rod([p, m, s], [p, m, 65.3], 0.085, k, void 0, 10);
    o.box([36, -1, 65.38], [5.1, 9.6, 0.18], k), t.emit(o, "AMC_G04_WP_START_TOWER", t.wpMats, "waterpark");
    const a = new D();
    N(a, [5.15, -9], [13.15, -9], 47.04, C, 1.35), a.box([13.65, -9, C - 0.07], [1, 1.45, 0.14], k), a.box([5.15, -10.3, 47], [1.4, 2.6, 0.08], k), t.emit(a, "AMC_G04_WP_PUBLIC_ACCESS_STAIR", t.wpMats, "waterpark");
  }
  const K = {}, B = new D(), L = new D();
  for (const [o, s] of Object.entries(eo.routes)) {
    const a = t0(s.points);
    K[o] = a;
    const p = s.radius, m = o === "BLUE" ? Po : fo;
    let b = a.length - 1;
    if (s.open_end) {
      let M = 0;
      for (; b > 1 && M < s.open_end; )
        M += a[b].distanceTo(a[b - 1]), b--;
    }
    t.emit(o0(a.slice(0, b + 1), p, m, !0), `AMC_G04_WP_TUBE_${o}`, t.wpMats, "waterpark"), b < a.length - 1 && t.emit(o0(a.slice(b), p, m, !1, 0.065, 16), `AMC_G04_WP_FLUME_${o}`, t.wpMats, "waterpark");
    const d = Bo(a);
    let w = 0, u = -100;
    for (let M = 0; M < a.length; M++) {
      const _ = a[M], [O, E, P] = d[M];
      if (M > 0 && (w += _.distanceTo(a[M - 1])), w - u > 2.6 && M > 1 && M < b - 1) {
        const Z = [
          [p + 0.1, -0.04],
          [p + 0.1, 0.04],
          [p + 0.065, 0.04],
          [p + 0.065, -0.04]
        ].map(
          ([W, ot]) => Array.from({ length: 32 }, (J, et) => {
            const lt = et * it / 32, st = _.clone().addScaledVector(P, ot).addScaledVector(O, Math.cos(lt) * W).addScaledVector(E, Math.sin(lt) * W);
            return [st.x, st.y, st.z];
          })
        ), q = B.v.length;
        B.loft(Z, ko, !1);
        for (let W = 0; W < 32; W++)
          B.f.push([q + 96 + W, q + 96 + (W + 1) % 32, q + (W + 1) % 32, q + W]), B.mi.push(ko), B.smooth.push(!0);
        u = w;
      }
    }
    for (let M = 12; M < b; M += 22) {
      const _ = a[M], O = _.z - p - 0.4;
      if (o === "BOWL_EXIT" || O < 52) continue;
      const [E] = d[M];
      let P = null;
      for (const Z of [-1, 1]) {
        const q = _.clone().addScaledVector(E, Z * (p + 1.15));
        if (!(q.x > 3 && q.x < 39 && q.y > -11 && q.y < 11.5)) continue;
        let W = Math.hypot(q.x - 24, q.y - 5) < 6;
        if (!W)
          for (const ot of Object.values(eo.routes)) {
            for (const J of t0(ot.points, 0.6))
              if (J.z > 51.3 && J.z < O + ot.radius && Math.hypot(q.x - J.x, q.y - J.y) < ot.radius + 0.32) {
                W = !0;
                break;
              }
            if (W) break;
          }
        if (!W) {
          P = q;
          break;
        }
      }
      P && (L.box([P.x, P.y, 51.44], [0.65, 0.65, 0.12], k), L.rod([P.x, P.y, 51.5], [P.x, P.y, O - 0.13], 0.115, k, void 0, 10), L.rod([P.x, P.y, O - 0.13], [_.x, _.y, O - 0.13], 0.1, k, void 0, 10));
    }
  }
  t.emit(B, "AMC_G04_WP_PIPE_FLANGES", t.wpMats, "waterpark"), t.emit(L, "AMC_G04_WP_PIPE_SUPPORTS", t.wpMats, "waterpark");
  {
    const [o, s] = eo.bowl.center, a = eo.bowl.profile, p = eo.bowl.segments, m = [...a, ...[...a].reverse().map(([Q, dt]) => [Q + 0.09, dt - 0.09])], b = new D(), d = m.map(
      ([Q, dt]) => Array.from({ length: p }, (wt, Ct) => [o + Q * Math.cos(Ct * it / p), s + Q * Math.sin(Ct * it / p), dt])
    ), w = b.v.length;
    b.loft(d, fo, !1);
    const u = (m.length - 1) * p;
    for (let Q = 0; Q < p; Q++)
      b.f.push([w + u + Q, w + u + (Q + 1) % p, w + (Q + 1) % p, w + Q]), b.mi.push(fo), b.smooth.push(!0);
    for (let Q = a.length; Q < m.length - 1; Q++)
      for (let dt = 0; dt < p; dt++) b.mi[Q * p + dt] = Math.floor(dt / 8) % 4 === 0 ? fo : Po;
    const M = b.buildGeometry(), _ = K.BOWL_FEED, O = [..._.slice(-16), _[_.length - 1].clone().addScaledVector(_[_.length - 1].clone().sub(_[_.length - 2]).normalize(), 0.025)], E = Bo(O), P = new D();
    P.loft(
      O.map((Q, dt) => {
        const [wt, Ct] = E[dt];
        return Array.from({ length: 32 }, (Ot, St) => {
          const Ut = St * it / 32, Vt = Q.clone().addScaledVector(wt, Math.cos(Ut) * 0.935).addScaledVector(Ct, Math.sin(Ut) * 0.935);
          return [Vt.x, Vt.y, Vt.z];
        });
      }),
      0
    );
    const Z = P.buildGeometry(), q = m0(M, Z, "subtract");
    M.dispose(), Z.dispose();
    const W = q.index ? q.toNonIndexed() : q;
    W !== q && q.dispose();
    const ot = W.getAttribute("position"), J = [...a].reverse().map(([Q, dt]) => [Q + 0.09, dt - 0.09]), et = (Q, dt, wt) => {
      let Ct = 1 / 0;
      for (let Ot = 0; Ot < wt.length - 1; Ot++) {
        const [St, Ut] = wt[Ot], [Vt, qt] = wt[Ot + 1], $t = Vt - St, vt = qt - Ut, io = Math.max(0, Math.min(1, ((Q - St) * $t + (dt - Ut) * vt) / ($t * $t + vt * vt || 1))), Yt = Math.hypot(Q - (St + io * $t), dt - (Ut + io * vt));
        Yt < Ct && (Ct = Yt);
      }
      return Ct;
    }, lt = [], st = [];
    for (let Q = 0; Q + 2 < ot.count; Q += 3) {
      const dt = (ot.getX(Q) + ot.getX(Q + 1) + ot.getX(Q + 2)) / 3 - o, wt = (ot.getY(Q) + ot.getY(Q + 1) + ot.getY(Q + 2)) / 3 - s, Ct = (ot.getZ(Q) + ot.getZ(Q + 1) + ot.getZ(Q + 2)) / 3, Ot = Math.hypot(dt, wt), St = et(Ot, Ct, J) + 1e-4 < et(Ot, Ct, a), Ut = (Math.atan2(wt, dt) % it + it) % it, Vt = Math.floor(Ut / it * p);
      (!St || Math.floor(Vt / 8) % 4 === 0 ? lt : st).push(Q, Q + 1, Q + 2);
    }
    const xt = new Uint32Array([...lt, ...st]);
    W.setIndex(new H.BufferAttribute(xt, 1)), W.clearGroups(), lt.length && W.addGroup(0, lt.length, 0), st.length && W.addGroup(lt.length, st.length, 1);
    const ut = new H.Mesh(W, [t.wpMats[fo], t.wpMats[Po]]);
    ut.name = "AMC_G04_WP_VORTEX_BOWL", ut.castShadow = !0, ut.receiveShadow = !0, f.add(ut);
    const gt = new D();
    for (let Q = 0; Q < 12; Q++) {
      if (Q === 6 || Q === 8 || Q === 9) continue;
      const dt = Q * it / 12, wt = 5.55, Ct = o + wt * Math.cos(dt), Ot = s + wt * Math.sin(dt);
      gt.rod([Ct, Ot, 51.4], [Ct, Ot, 58.75], 0.105, k, void 0, 10), gt.box([Ct, Ot, 51.44], [0.6, 0.6, 0.12], k), gt.rod([Ct, Ot, 54], [o + 3.3 * Math.cos(dt), s + 3.3 * Math.sin(dt), 57.3], 0.075, k, void 0, 8);
    }
    t.emit(gt, "AMC_G04_WP_BOWL_FRAME", t.wpMats, "waterpark");
    const Et = new D();
    Et.prism(jt(9, 2.4, 0.14), 0, 0.12, Ro);
    for (const Q of [-1.09, 1.09]) Et.roundedBox([0, Q, 0.55], [9, 0.22, 0.9], 0.08, k);
    Et.roundedBox([-4.39, 0, 0.55], [0.22, 2.4, 0.9], 0.08, k), Et.prism(jt(8.6, 1.94, 0.14), 0.7, 0.73, Lo);
    for (const [Q, dt] of [["BLUE", -6], ["BOWL", 5]])
      t.emit(Et, `AMC_G04_WP_RUNOUT_${Q}`, t.wpMats, "waterpark", [7, dt, 51.35]);
    const bt = new D();
    for (const Q of [-6, 5]) for (const dt of [4, 5, 6, 7, 8, 9, 10]) bt.box([dt, Q + 1.5, 51.405], [0.045, 0.25, 0.025], ht);
    t.emit(bt, "AMC_G04_WP_RUNOUT_DRAINS", t.wpMats, "waterpark");
  }
  {
    const o = new D();
    for (const [a, p] of [[4, 0], [30, 11], [15, 11]]) {
      o.box([a, p, 52.05], [1, 0.38, 1.3], k);
      for (let m = 0; m < 6; m++) o.box([a, p - 0.2, 51.64 + m * 0.16], [0.86, 0.028, 0.055], Ft);
    }
    t.emit(o, "AMC_G04_WP_SERVICE_LOCKERS", t.wpMats, "waterpark");
    const s = new D();
    for (const [a, p] of [[4, -10.8], [4, 11.4], [38, -10.8], [38, 11.4]])
      s.rod([a, p, 51.4], [a, p, 54.1], 0.055, k, void 0, 10), s.box([a, p, 54.15], [0.4, 0.4, 0.12], d0);
    t.emit(s, "AMC_G04_WP_DECK_LIGHTS", t.wpMats, "waterpark");
    for (const a of [-1, 1])
      for (const p of [-106, -102, -98, -94, -90]) n("LOUNGER", [p, a * 9, 50.84], a > 0 ? 0 : Math.PI);
  }
  for (const [o, s] of r.entries()) {
    const a = c[o];
    if (!a || !s.length) continue;
    const p = r0(a, t.amMats), m = To(`AMC_G04_AM_INST_${o}`, p.geometry, p.material, s);
    (o === "BALCONY_CHAIR" || o === "BALCONY_TABLE" || o === "BIN" || o === "LIFERING") && (m.castShadow = !1), e.add(m);
  }
}
const Re = { windlasses: [[147, -3], [147, 3]], bollards: [[140, -7], [140, 7], [150, -5], [150, 5], [156, -2.5], [156, 2.5]], aft_stations: [[-149, -13], [-149, 13], [-154, -8], [-154, 8]], anchors: [[138, -1, 10], [138, 1, 10]], pods: [[-136, -7], [-136, 7]] }, Oe = {
  equipment: Re
}, lo = Oe, Lt = 0, Pt = 1, ao = 2, Go = 3, Oo = 4, Te = 5, Io = 6, Ee = 7, Ce = 8, Do = 9;
function e0(t, i, e, c = 0.12) {
  const r = new H.Vector3(...i), n = new H.Vector3(...e), l = n.clone().sub(r).normalize(), T = new H.Vector3().crossVectors(l, new H.Vector3(0, 0, 1)).normalize(), h = Math.max(2, Math.floor(n.distanceTo(r) / 0.23));
  for (let f = 0; f < h; f++) {
    const A = r.clone().lerp(n, f / (h - 1)), g = f % 2 ? T : new H.Vector3(0, 0, 1), y = Array.from({ length: 12 }, (S, I) => {
      const C = I * it / 12, N = A.clone().addScaledVector(l, 0.17 * Math.cos(C)).addScaledVector(g, c * Math.sin(C));
      return [N.x, N.y, N.z];
    });
    for (let S = 0; S < 12; S++) t.rod(y[S], y[(S + 1) % 12], 0.032, Pt, void 0, 6);
  }
}
function ve(t, i) {
  const c = Uo(i.hullMesh).bvh, r = (f, A, g) => {
    const y = new H.Ray(f, A.clone().normalize()), S = c.raycastFirst(y, H.DoubleSide);
    if (!S || S.distance > g) return null;
    const I = S.face ? S.face.normal.clone() : new H.Vector3(0, 0, 1);
    return I.dot(y.direction) > 0 && I.negate(), { point: S.point.clone(), normal: I.normalize() };
  }, n = (f, A, g, y, S = "outfitting") => {
    const I = r(new H.Vector3(g, y, 30), new H.Vector3(0, 0, -1), 40), C = I ? I.point : new H.Vector3(g, y, 23.6), N = I ? I.normal : new H.Vector3(0, 0, 1);
    t.emit(f, A, t.outMats, S, [C.x, C.y, C.z]).quaternion.setFromUnitVectors(new H.Vector3(0, 0, 1), N);
  };
  lo.equipment.windlasses.forEach(([f, A], g) => {
    const y = new D();
    y.box([0, 0, 0.14], [3.4, 2, 0.28], Io);
    for (const S of [-0.7, 0.7]) {
      y.box([0, S, 0.6], [0.4, 0.25, 0.9], Lt), y.rod([0, S - 0.28, 1.08], [0, S + 0.28, 1.08], 0.63, ao, void 0, 24), y.rod([0, S - 0.3, 1.08], [0, S + 0.3, 1.08], 0.26, Pt, void 0, 20);
      for (let I = 0; I < 18; I++) {
        const C = I * Math.PI / 9;
        y.box([0.61 * Math.cos(C), S, 1.08 + 0.61 * Math.sin(C)], [0.13, 0.34, 0.13], Pt);
      }
    }
    y.rod([0, -1.15, 1.08], [0, 1.15, 1.08], 0.12, ao, void 0, 12), y.box([-1, 0, 0.7], [1, 0.9, 0.8], Lt);
    for (let S = 0; S < 7; S++) y.box([-1.52, 0, 0.4 + S * 0.1], [0.04, 0.75, 0.03], Pt);
    e0(y, [0.65, 0.7, 0.4], [4, 0.7, 0.15]), e0(y, [0.65, -0.7, 0.4], [4, -0.7, 0.15]), n(y, `AMC_OUT_WINDLASS_${g}`, f, A);
  }), [...lo.equipment.bollards, ...lo.equipment.aft_stations].forEach(([f, A], g) => {
    const y = new D();
    y.box([0, 0, 0.08], [1.7, 0.85, 0.16], Lt);
    for (const S of [-0.48, 0.48])
      y.rod([S, 0, 0.16], [S, 0, 1], 0.22, Pt, void 0, 16), y.rod([S, 0, 0.94], [S, 0, 1.06], 0.3, Pt, void 0, 16);
    n(y, `AMC_OUT_BOLLARD_${g}`, f, A);
  }), [[142, -4], [142, 4], [-146, -12], [-146, 12]].forEach(([f, A], g) => {
    const y = new D();
    y.box([0, 0, 0.1], [2.4, 1.5, 0.2], Io);
    for (const S of [-0.52, 0.52])
      y.box([0, S, 0.55], [0.32, 0.24, 0.85], Lt), y.rod([0, S - 0.12, 0.95], [0, S + 0.12, 0.95], 0.59, ao, void 0, 20);
    y.rod([0, -0.58, 0.95], [0, 0.58, 0.95], 0.34, Pt, void 0, 24);
    for (let S = 0; S < 11; S++) {
      const I = S * 0.08 - 0.4;
      y.rod([0, I, 0.95], [0, I + 0.03, 0.95], 0.36, Te, void 0, 20);
    }
    n(y, `AMC_OUT_MOORING_WINCH_${g}`, f, A);
  }), [[154, -3], [154, 3], [144, -8], [144, 8], [-154, -11], [-154, 11]].forEach(([f, A], g) => {
    const y = new D();
    y.box([0, 0, 0.07], [1.55, 0.7, 0.14], Lt);
    for (const S of [-0.5, 0.5]) y.rod([S, 0, 0.14], [S, 0, 0.74], 0.17, Pt, void 0, 16);
    y.rod([-0.5, 0, 0.75], [0.5, 0, 0.75], 0.12, ao, void 0, 12), n(y, `AMC_OUT_FAIRLEAD_${g}`, f, A);
  }), [[140, 0], [151, 0], [-149, 0], [-146, -5], [-146, 5]].forEach(([f, A], g) => {
    const y = new D();
    y.box([0, 0, 0.13], [1.8, 1.35, 0.26], Lt), y.box([0, 0, 0.285], [1.68, 1.23, 0.05], Io);
    for (const S of [-0.47, 0.47]) y.rod([-0.2, S, 0.34], [0.2, S, 0.34], 0.028, ao, void 0, 8);
    n(y, `AMC_OUT_HATCH_${g}`, f, A);
  }), [[139, -5], [139, 5], [-145, -7], [-145, 7]].forEach(([f, A], g) => {
    const y = new D();
    y.rod([0, 0, 0], [0, 0, 1.3], 0.2, Lt, void 0, 20), y.rod([0, 0, 1.26], [0, 0, 1.48], 0.47, Lt, void 0, 24);
    for (let S = 0; S < 12; S++) {
      const I = S * Math.PI / 6;
      y.rod([0.35 * Math.cos(I), 0.35 * Math.sin(I), 1.05], [0.35 * Math.cos(I), 0.35 * Math.sin(I), 1.25], 0.018, Pt, void 0, 6);
    }
    n(y, `AMC_OUT_VENT_${g}`, f, A);
  });
  {
    const f = new D();
    for (const S of [-1, 1]) {
      const I = [];
      for (let C = 138; C <= 158; C++) {
        const N = r(new H.Vector3(C, S * 35, 22), new H.Vector3(0, -S, 0), 35);
        if (!N) continue;
        const K = N.point.y * 0.94, B = r(new H.Vector3(C, K, 30), new H.Vector3(0, 0, -1), 40);
        B && I.push(B.point);
      }
      for (let C = 0; C < I.length - 1; C++) {
        const N = I[C], K = I[C + 1];
        for (const B of [0.4, 0.75, 1.1]) f.rod([N.x, N.y, N.z + B], [K.x, K.y, K.z + B], 0.028, Lt, void 0, 6);
        f.rod([N.x, N.y, N.z], [N.x, N.y, N.z + 1.1], 0.035, Lt, void 0, 8);
      }
    }
    t.emit(f, "AMC_OUT_FORE_RAIL", t.outMats, "outfitting");
    const A = r(new H.Vector3(157, 0, 30), new H.Vector3(0, 0, -1), 40), g = A ? A.point : new H.Vector3(157, 0, 21.8), y = new D();
    y.rod([0, 0, 0], [0, 0, 5.1], 0.085, Lt, 0.025, 12), y.rod([0, -1.1, 3.5], [0, 1.1, 3.5], 0.03, Lt, void 0, 8), t.emit(y, "AMC_OUT_JACKSTAFF", t.outMats, "outfitting", [g.x, g.y, g.z]);
  }
  for (const [f, A, g] of lo.equipment.anchors) {
    const y = r(new H.Vector3(f, A * 40, g), new H.Vector3(0, -A, 0), 45);
    if (!y) continue;
    const { point: S, normal: I } = y, C = new H.Vector3(0, 0, 1), N = C.clone().addScaledVector(I, -C.dot(I)).normalize(), K = new H.Vector3().crossVectors(I, N).normalize(), B = new H.Matrix4().makeBasis(K, I, N), L = new D();
    L.rod([0, -0.02, 0.1], [0, 0.06, 0.1], 0.66, Pt, void 0, 32);
    for (let a = 0; a < 32; a++) {
      const p = a * it / 32, m = (a + 1) * it / 32;
      L.rod([0.86 * Math.cos(p), 0.12, 0.1 + 0.86 * Math.sin(p)], [0.86 * Math.cos(m), 0.12, 0.1 + 0.86 * Math.sin(m)], 0.075, Lt, void 0, 8);
    }
    L.box([0, 0.31, -0.45], [0.23, 0.24, 2.05], Pt), L.rod([-0.75, 0.3, -1.25], [0.75, 0.3, -1.25], 0.18, Pt, void 0, 16);
    for (const a of [-1, 1])
      L.loft(
        [
          [[a * 0.25, 0.1, -1.35], [a * 0.85, 0.1, -1.3], [a * 0.9, 0.6, -0.4], [a * 0.5, 0.6, -0.3]],
          [[a * 0.25, 0.24, -1.45], [a * 0.85, 0.24, -1.4], [a * 0.9, 0.74, -0.5], [a * 0.5, 0.74, -0.4]]
        ],
        Pt,
        !0,
        !1
      );
    const o = S.clone().addScaledVector(I, 0.035);
    t.emit(L, `AMC_OUT_ANCHOR_${A > 0 ? "P" : "S"}`, t.outMats, "outfitting", [o.x, o.y, o.z]).quaternion.setFromRotationMatrix(B);
  }
  const l = [];
  for (const [f, A] of lo.equipment.pods) {
    const g = A > 0 ? "P" : "S", y = A > 0 ? "p" : "s", S = r(new H.Vector3(f, A, -15), new H.Vector3(0, 0, 1), 20), I = S ? S.point.z - 0.1 : -4.8, C = ro(`AMC_OUT_POD_${g}`, t.group("propulsion"), [f, A, I]), N = new D();
    N.rod([0, 0, -0.04], [0, 0, 0.15], 0.85, Oo, void 0, 32), N.loft(
      [-0.05, -1.55].map((L) => [[-1, -0.32, L], [1, -0.32, L], [1, 0.32, L], [-1, 0.32, L]]),
      Oo,
      !0,
      !1
    ), N.loft(
      [
        [-2.3, 0.12],
        [-1.8, 0.65],
        [-0.5, 0.86],
        [1, 0.8],
        [1.65, 0.46]
      ].map(
        ([L, o]) => Array.from({ length: 32 }, (s, a) => [L, o * Math.cos(a * it / 32), -2 + o * Math.sin(a * it / 32)])
      ),
      Oo
    ), t.emit(N, `AMC_OUT_POD_${g}_HOUSING`, t.outMats, "propulsion", [0, 0, 0], 0, C.content);
    const K = ro(`AMC_OUT_PROP_${g}`, C.content, [1.85, 0, -2]), B = new D();
    B.rod([-0.12, 0, 0], [0.72, 0, 0], 0.4, Go, 0.1, 32);
    for (let L = 0; L < 5; L++) {
      const o = L * it / 5;
      B.loft(
        [
          [0.3, 0.2, 0, 0.7],
          [0.65, 0.48, 0.12, 0.5],
          [1.15, 0.64, 0.3, 0.3],
          [1.48, 0.44, 0.5, 0.15],
          [1.55, 0.16, 0.58, 0.1]
        ].map(
          ([s, a, p, m]) => Array.from({ length: 12 }, (b, d) => {
            const w = d * it / 12, u = a * Math.cos(w), M = 0.055 * Math.sin(w), _ = u * Math.sin(m) + M * Math.cos(m), O = u * Math.cos(m) - M * Math.sin(m) + p;
            return [_, s * Math.cos(o) - O * Math.sin(o), s * Math.sin(o) + O * Math.cos(o)];
          })
        ),
        Go
      );
    }
    t.emit(B, `AMC_OUT_PROP_${g}_BLADES`, t.outMats, "propulsion", [0, 0, 0], 0, K.content), l.push({
      side: y,
      podPivot: C.joint,
      propPivot: K.joint,
      pivotSceneM: [A, I, f],
      propSceneM: [A, I - 2, f + 1.85]
    });
  }
  const T = [], h = t.group("stabilizers");
  for (const f of [1, -1]) {
    const A = f > 0 ? "PORT" : "STARBOARD", g = -15.25, y = -5.6, S = r(new H.Vector3(g, f * 30, y), new H.Vector3(0, -f, 0), 30), I = S ? Math.abs(S.point.y) : 17.6, C = new D();
    C.box([g, f * (I - 0.15), y], [4.2, 0.45, 0.95], Pt), t.emit(C, `AMC_STABILIZER_BOX_${A}`, t.outMats, "stabilizers", [0, 0, 0], 0, h);
    const N = ro(`FIN_${A}`, h, [g, f * (I - 0.12), y]), K = new D();
    K.rod([0, -f * 0.25, 0], [0, f * 0.35, 0], 0.28, ao, void 0, 20);
    const B = 24, L = [
      [0.05, 1.75, 0.26],
      [1.4, 1.55, 0.21],
      [3, 1.32, 0.15],
      [4.2, 1.05, 0.09]
    ];
    K.loft(
      L.map(
        ([s, a, p]) => Array.from({ length: B }, (m, b) => {
          const d = b * it / B, w = a * Math.cos(d), u = p * Math.sin(d) * (1 - 0.25 * Math.cos(d));
          return [w, f * s, u];
        })
      ),
      Oo,
      !0,
      !0
    );
    const o = t.emit(K, `FIN_${A}_FOIL`, t.outMats, "stabilizers", [0, 0, 0], 0, N.content);
    o && (o.material = Array.isArray(o.material) ? o.material.map((s) => s.clone()) : o.material.clone()), T.push({ side: f > 0 ? "p" : "s", finPivot: N.joint });
  }
  for (const f of [-1, 1]) {
    const A = new D();
    A.box([0, 0, 0], [0.6, 0.45, 0.16], Lt), A.rod([0, 0, 0.08], [0, 0, 0.32], 0.14, f > 0 ? Ee : Ce, void 0, 20), t.emit(A, `AMC_OUT_NAV_${f > 0 ? "PORT_RED" : "STARBOARD_GREEN"}`, t.outMats, "outfitting", [114, f * 23.18, 33.1]);
  }
  {
    const f = new D();
    f.rod([0, 0, 0], [0, 0, 4.7], 0.055, Lt, 0.025, 12), t.emit(f, "AMC_OUT_ENSIGN_STAFF", t.outMats, "outfitting", [-141.5, 0, 43.48]);
    const A = new D(), g = 16, y = 8;
    for (const N of [-1, 1])
      for (let K = 0; K <= y; K++)
        for (let B = 0; B <= g; B++) {
          const L = B / g, o = K / y;
          A.v.push([-2.4 * L, 0.19 * Math.sin(L * 7 + o * 0.5) * L + N * 6e-3, 1.5 * o - 0.12 * L]);
        }
    const S = (g + 1) * (y + 1);
    for (let N = 0; N < y; N++)
      for (let K = 0; K < g; K++) {
        const B = N * (g + 1) + K, L = [B, B + 1, B + g + 2, B + g + 1];
        A.f.push(L, [...L].reverse().map((o) => S + o)), A.mi.push(Do, Do), A.smooth.push(!0, !0);
      }
    const I = [
      ...Array.from({ length: g + 1 }, (N, K) => K),
      ...Array.from({ length: y }, (N, K) => (K + 1) * (g + 1) + g),
      ...Array.from({ length: g }, (N, K) => y * (g + 1) + (g - 1 - K)),
      ...Array.from({ length: y - 1 }, (N, K) => (y - 1 - K) * (g + 1))
    ];
    for (let N = 0; N < I.length; N++) {
      const K = I[N], B = I[(N + 1) % I.length];
      A.f.push([K, B, B + S, K + S]), A.mi.push(Do), A.smooth.push(!1);
    }
    t.emit(A, "AMC_OUT_ENSIGN_CLOTH", t.outMats, "outfitting", [-141.5, 0, 46.55]);
    const C = new D();
    for (const [N, K, B] of [[-0.42, 1.13, 0.22], [-0.82, 1.38, 0.075], [-1, 1.18, 0.075], [-1, 0.94, 0.075], [-0.82, 0.75, 0.075]])
      for (const L of [-1, 1]) {
        const o = 0.19 * Math.sin(-N / 2.4 * 7 + K / 1.5 * 0.5) * (-N / 2.4) + L * 0.014, s = Array.from({ length: 10 }, (a, p) => {
          const m = p % 2 === 0 ? B : B * 0.4;
          return [N + m * Math.sin(p * Math.PI / 5), K + m * Math.cos(p * Math.PI / 5)];
        });
        C.loft([-4e-3, 4e-3].map((a) => s.map(([p, m]) => [p, o + a, m])), Go, !0, !1);
      }
    t.emit(C, "AMC_OUT_ENSIGN_STARS", t.outMats, "outfitting", [-141.5, 0, 46.55]);
  }
  return { pods: l, fins: T };
}
const Le = [
  {
    id: "internal_propulsion_plant",
    label: "柴电电站与变频配电系统",
    category: "propulsion",
    explode: [0, 6, -10]
  },
  {
    id: "internal_steering_drive",
    label: "吊舱回转舵机、滑环与舱内电机",
    category: "propulsion",
    explode: [8, 0, -12]
  },
  {
    id: "internal_stabilizer_drive",
    label: "减摇鳍液压作动机构",
    category: "propulsion",
    explode: [0, -6, 0]
  },
  {
    id: "internal_sensors_controller",
    label: "惯导/陀螺仪与航向控制器",
    category: "sensor",
    explode: [0, 14, 14]
  },
  {
    id: "internal_control_wiring",
    label: "控制与供电总线束",
    category: "detail",
    explode: [0, 10, 0]
  }
];
function Se(t) {
  return [
    { name: "INT_ENGINE_STEEL", rgb: [0.22, 0.27, 0.33], metal: 0.72, rough: 0.34 },
    { name: "INT_COPPER_COIL", rgb: [0.84, 0.42, 0.14], metal: 0.78, rough: 0.26, emissive: [0.18, 0.08, 0.02], emissiveIntensity: 0.25 },
    { name: "INT_HYDRAULIC_GOLD", rgb: [0.92, 0.62, 0.08], metal: 0.55, rough: 0.28, emissive: [0.25, 0.14, 0.02], emissiveIntensity: 0.35 },
    { name: "INT_SENSOR_TEAL", rgb: [0.06, 0.76, 0.88], metal: 0.25, rough: 0.26, emissive: [0.05, 0.52, 0.68], emissiveIntensity: 0.65 },
    { name: "INT_CTRL_RED", rgb: [0.85, 0.16, 0.14], metal: 0.2, rough: 0.35, emissive: [0.35, 0.04, 0.03], emissiveIntensity: 0.35 },
    { name: "INT_POWER_AMBER", rgb: [0.96, 0.58, 0.08], metal: 0.15, rough: 0.38, emissive: [0.42, 0.22, 0.02], emissiveIntensity: 0.38 }
  ].map((e) => {
    const c = Tt({
      name: e.name,
      linearRgb: e.rgb,
      metalness: e.metal ?? 0.3,
      roughness: e.rough ?? 0.35,
      emissiveRgb: e.emissive,
      emissiveIntensity: e.emissiveIntensity ?? 0,
      backfaceCull: !1
    });
    return t.mats[e.name] = c, c;
  });
}
function s0(t, i) {
  i.updateMatrixWorld(!0), t.updateMatrixWorld(!0);
  const e = new H.Vector3();
  return t.getWorldPosition(e), i.worldToLocal(e);
}
function n0(t, i, e, c, r, n, l, T) {
  const h = r * 1.45, f = i + 1.6;
  t.box([i, e, c - 1.5], [h + 5.6, 4.2, 0.6], n), t.box([f, e, c + 0.1], [h, 2.8, 2.5], n);
  for (let y = 0; y < r; y++) {
    const S = f - h * 0.42 + y * (h * 0.84 / Math.max(1, r - 1));
    t.rod([S, e - 0.55, c + 1.15], [S, e - 1.15, c + 2.35], 0.34, l, void 0, 10), t.rod([S, e + 0.55, c + 1.15], [S, e + 1.15, c + 2.35], 0.34, l, void 0, 10);
  }
  const A = f - h * 0.5 - 3.6, g = f - h * 0.5 - 0.3;
  t.rod([A, e, c + 0.2], [g, e, c + 0.2], 1.55, l, void 0, 18), t.box([(A + g) * 0.5, e, c + 1.95], [2.4, 1.8, 0.55], T);
}
function Pe(t, i, e, c) {
  const r = Se(t), [n, l, T, h, f, A] = [0, 1, 2, 3, 4, 5], g = [], y = [], S = [], I = e.map((o) => ({ side: o.side, pos: s0(o.podPivot, t.root) })), C = c.map((o) => ({ side: o.side, pos: s0(o.finPivot, t.root) })), N = I.length > 0 ? I : [
    { side: "p", pos: new H.Vector3(-136, 7, -4.5) },
    { side: "s", pos: new H.Vector3(-136, -7, -4.5) }
  ];
  {
    const o = "internal_propulsion_plant", s = new D();
    for (const a of [-6.2, 6.2])
      n0(s, -58, a, 0.2, 7, n, l, T);
    for (const a of [-7, 0, 7])
      n0(s, -77, a, 0.2, 6, n, l, T);
    s.box([-90, 0, 1.4], [4.6, 8.8, 3.8], n), s.box([-90, 0, 3.55], [4, 8, 0.55], A), s.box([-87.6, 0, 2], [0.25, 6.8, 0.65], h);
    for (const a of N) {
      const p = a.pos.y;
      s.box([-102.5, p, 1.4], [5.4, 3.8, 3.6], n), s.box([-102.5, p, 3.45], [4.6, 3, 0.5], h), s.box([-108.2, p, 0.9], [3.6, 3.4, 2.8], l);
      for (const d of [-0.5, 0, 0.5])
        s.rod([-92.3, p * 0.45 + d, 2.2], [-99.8, p + d, 2.2], 0.16, A, void 0, 8);
      const m = a.pos.z + 5.05, b = a.pos.x + 2.35;
      for (const [d, w] of [-0.55, 0, 0.55].entries()) {
        const u = d === 1 ? A : l;
        s.rod([-110, p + w, 1.2], [b, p + w, m], 0.18, u, void 0, 10);
      }
      for (const d of [-118, -126]) {
        const w = (d + 110) / (b + 110), u = 1.2 + (m - 1.2) * w;
        s.box([d, p, u - 0.3], [0.9, 1.8, 0.9], n);
      }
    }
    t.emit(s, "AMC_INT_PROPULSION_PLANT_BODY", r, o);
  }
  {
    const o = "internal_steering_drive";
    for (const s of N) {
      const { x: a, y: p, z: m } = s.pos, b = m + 3.4, d = -2 - (b - m), w = new D();
      w.ring([a, p], 2.65, 2.65, b - 0.35, b + 0.45, 0.45, n, 32), w.rod([a, p, m + 0.08], [a, p, b - 0.35], 1.02, n, 1.12, 24);
      for (let E = 0; E < 4; E++) {
        const P = E * Math.PI / 2, Z = a + 2.65 * Math.cos(P), q = p + 2.65 * Math.sin(P);
        w.rod([Z, q, b + 0.3], [Z, q, b + 1.95], 0.52, T, void 0, 14);
      }
      w.ring([a, p], 1.25, 1.25, b + 0.75, b + 2.35, 0.22, n, 28), w.box([a + 2.05, p, b + 1.65], [1.4, 1.5, 1.3], A), t.emit(w, `AMC_INT_STEER_STATOR_${s.side}`, r, o);
      const u = ro(`AMC_INT_STEER_YOKE_${s.side}_PIVOT`, t.group(o), [a, p, b]), M = new D();
      M.box([0, 0, 0.25], [4.3, 1.1, 0.5], T), M.box([1.9, 0, 0.55], [0.75, 1.4, 0.6], h);
      for (const E of [0.95, 1.42, 1.88])
        M.rod([0, 0, E], [0, 0, E + 0.28], 0.88, l, void 0, 24);
      M.rod([0, 0, 0.4], [0, 0, 2.25], 0.52, n, void 0, 18), M.rod([0, 0, d + 0.3], [0, 0, 0.45], 0.36, A, void 0, 16), M.rod([-1.25, 0, d], [1.05, 0, d], 0.56, l, void 0, 24), M.rod([-1.45, 0, d], [-1.25, 0, d], 0.42, n, 0.56, 20), M.rod([1.05, 0, d], [1.25, 0, d], 0.56, n, 0.42, 20), t.emit(M, `AMC_INT_STEER_YOKE_${s.side}_BODY`, r, o, [0, 0, 0], 0, u.content), y.push({ side: s.side, joint: u.joint });
      const _ = ro(
        `AMC_INT_POD_MOTOR_${s.side}_PIVOT`,
        u.content,
        [0, 0, d]
      ), O = new D();
      O.rod([-1.05, 0, 0], [0.95, 0, 0], 0.34, T, void 0, 16), O.box([0, 0, 0], [1.65, 0.78, 0.22], h), O.rod([0.95, 0, 0], [1.78, 0, 0], 0.22, n, void 0, 16), t.emit(O, `AMC_INT_POD_MOTOR_${s.side}_ROTOR`, r, o, [0, 0, 0], 0, _.content), g.push({ side: s.side, joint: _.joint });
    }
  }
  {
    const o = "internal_stabilizer_drive", s = C.length > 0 ? C : [
      { side: "p", pos: new H.Vector3(-15.25, 17.6, -5.6) },
      { side: "s", pos: new H.Vector3(-15.25, -17.6, -5.6) }
    ], a = s.reduce((b, d) => b + d.pos.x, 0) / s.length, p = s.reduce((b, d) => b + d.pos.z, 0) / s.length + 1.2, m = new D();
    m.box([a, 0, p], [5.8, 7.6, 2.8], n), m.box([a, 0, p + 1.65], [4.8, 6.2, 0.5], T);
    for (const b of s) {
      const d = b.pos.y >= 0 ? 1 : -1, w = b.pos.y - d * 3.8;
      m.rod([a, d * 3.8, p], [b.pos.x, w, b.pos.z + 0.6], 0.24, T, void 0, 10), m.box([b.pos.x, w, b.pos.z + 0.5], [3.6, 3.2, 2.4], n), m.rod([b.pos.x + 1.1, w, b.pos.z + 1.9], [b.pos.x, w, b.pos.z], 0.34, T, void 0, 12), m.rod([b.pos.x - 1.1, w, b.pos.z + 1.9], [b.pos.x, w, b.pos.z], 0.34, T, void 0, 12);
    }
    t.emit(m, "AMC_INT_STAB_HPU", r, o);
    for (const b of s) {
      const d = b.pos.y >= 0 ? 1 : -1, w = b.pos.y - d * 3.2, u = ro(`AMC_INT_STAB_ROCKER_${b.side}_PIVOT`, t.group(o), [b.pos.x, w, b.pos.z]), M = new D();
      M.rod([0, -d * 1.4, 0], [0, d * 2.8, 0], 0.44, l, void 0, 16), M.box([0, 0, 0], [2.4, 0.9, 0.7], T), t.emit(M, `AMC_INT_STAB_ROCKER_${b.side}_ARM`, r, o, [0, 0, 0], 0, u.content), S.push({ side: b.side, joint: u.joint });
    }
  }
  const K = f0.mast.base, B = [K[0] - 4, 0, Math.max(24, K[2] - 5.5)], L = [0, 0, 6.2];
  {
    const o = "internal_sensors_controller", s = new D();
    s.box(B, [4.2, 6.4, 2.8], n), s.box([B[0], 0, B[2] + 1.65], [3.6, 5.6, 0.5], f), s.box([B[0] + 2.2, 0, B[2] + 0.5], [0.3, 4.8, 0.65], h), s.box(L, [4.6, 4.6, 2.2], n), s.ring([L[0], L[1]], 1.9, 1.9, L[2] + 1.1, L[2] + 2.2, 0.35, h, 32), s.rod([L[0], L[1], L[2] + 1.1], [L[0], L[1], L[2] + 2.9], 0.58, f, void 0, 16);
    for (const a of N)
      s.box([a.pos.x + 2.8, a.pos.y, a.pos.z + 5.8], [1.4, 1.6, 1.2], h);
    for (const a of C) {
      const p = a.pos.y >= 0 ? 1 : -1;
      s.box([a.pos.x, a.pos.y - p * 3.8, a.pos.z + 2.2], [1.3, 1.4, 0.9], h);
    }
    t.emit(s, "AMC_INT_SENSORS_AND_CONTROLLERS", r, o);
  }
  {
    const o = "internal_control_wiring", s = new D(), a = 4.6, p = B[0];
    s.rod([p, 1.4, B[2]], [p, 1.4, a], 0.24, h, void 0, 10), s.rod([p, -1.4, B[2]], [p, -1.4, a], 0.24, A, void 0, 10), s.rod([p, 1.4, a], [-102.5, 1.4, a], 0.26, h, void 0, 10), s.rod([p, -1.4, a], [-90, -1.4, a], 0.26, A, void 0, 10), s.rod([L[0], 1.4, a], [L[0], 0, L[2] + 1.1], 0.22, h, void 0, 10);
    for (const m of C) {
      const b = m.pos.y >= 0 ? 1 : -1, d = m.pos.y - b * 3.8;
      s.rod([m.pos.x, 1.4, a], [m.pos.x, d, a], 0.2, h, void 0, 8), s.rod([m.pos.x, d, a], [m.pos.x, d, m.pos.z + 2.2], 0.2, h, void 0, 8), s.rod([m.pos.x + 0.6, -1.4, a], [m.pos.x + 0.6, d, m.pos.z + 1.5], 0.2, A, void 0, 8);
    }
    s.rod([-90, -1.4, a], [-90, 0, 3.6], 0.24, A, void 0, 10);
    for (const m of N)
      s.rod([-102.5, 1.4, a], [-102.5, m.pos.y, 3.5], 0.2, h, void 0, 8), s.rod([-102.5, m.pos.y, 3.5], [m.pos.x + 2.8, m.pos.y, m.pos.z + 5.8], 0.22, h, void 0, 8);
    t.emit(s, "AMC_INT_CONTROL_POWER_WIRING", r, o);
  }
  for (const o of Le) {
    const s = t.componentGroups.get(o.id);
    s && i.register(o.id, o.label, o.category, s, o.explode, void 0, "teaching-internal");
  }
  return {
    syncFromExternal({ podPortDeg: o, podStarboardDeg: s, finPortDeg: a, finStarboardDeg: p, shaftSpinRad: m }) {
      for (const b of y) {
        const d = b.side === "p" ? o : s;
        d !== void 0 && (b.joint.rotation.y = H.MathUtils.degToRad(d));
      }
      for (const b of S) {
        const d = b.side === "p" ? a : p;
        d !== void 0 && (b.joint.rotation.x = -H.MathUtils.degToRad(d));
      }
      if (m !== void 0)
        for (const b of g) b.joint.rotation.z = m;
    },
    syncFromPivots() {
      for (const o of y) {
        const s = e.find((a) => a.side === o.side);
        s && (o.joint.rotation.y = s.podPivot.rotation.y);
      }
      for (const o of g) {
        const s = e.find((a) => a.side === o.side);
        s && (o.joint.rotation.z = s.propPivot.rotation.z);
      }
      for (const o of S) {
        const s = c.find((a) => a.side === o.side);
        s && (o.joint.rotation.x = s.finPivot.rotation.x);
      }
    }
  };
}
const Ge = [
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
function ze(t) {
  const i = new H.Group();
  i.name = "ADORA_MAGIC_CITY_PURE_CODE";
  const e = M0("ADORA_MAGIC_CITY_CONTRACT_FRAME");
  i.add(e);
  const c = new y0(e), r = Q0(c);
  se(c, r), ce(c);
  const n = ue(c);
  ye(c, r);
  const { pods: l, fins: T } = ve(c, r);
  i.updateMatrixWorld(!0);
  const h = new g0();
  for (const d of Ge) {
    const w = c.componentGroups.get(d.id);
    w && h.register(d.id, d.label, d.category, w, d.explode);
  }
  const f = t?.includeTeachingInternals ? Pe(c, h, l, T) : null;
  f && i.updateMatrixWorld(!0);
  const A = [
    { id: "podPortDeg", label: "左舷吊舱舵角", min: -180, max: 180, step: 5, defaultValue: 0, unit: "°" },
    { id: "podStarboardDeg", label: "右舷吊舱舵角", min: -180, max: 180, step: 5, defaultValue: 0, unit: "°" },
    { id: "finPortDeg", label: "左舷减摇鳍倾角", min: -25, max: 25, step: 1, defaultValue: 0, unit: "°" },
    { id: "finStarboardDeg", label: "右舷减摇鳍倾角", min: -25, max: 25, step: 1, defaultValue: 0, unit: "°" },
    { id: "rpmScale", label: "雷达/螺旋桨转速倍率", min: 0, max: 2, step: 0.1, defaultValue: 1, unit: "x" }
  ], g = {
    podPortDeg: 0,
    podStarboardDeg: 0,
    finPortDeg: 0,
    finStarboardDeg: 0,
    rpmScale: 1
  }, y = () => {
    for (const d of l) {
      const w = d.side === "p" ? g.podPortDeg : g.podStarboardDeg;
      d.podPivot.rotation.y = H.MathUtils.degToRad(w);
    }
    for (const d of T) {
      const w = d.side === "p" ? g.finPortDeg : g.finStarboardDeg;
      d.finPivot.rotation.x = -H.MathUtils.degToRad(w);
    }
    f?.syncFromPivots();
  }, S = () => {
    for (const d of n) d.rotation.set(0, 0, 0);
    for (const d of l)
      d.podPivot.rotation.set(0, 0, 0), d.propPivot.rotation.set(0, 0, 0);
    for (const d of T) d.finPivot.rotation.set(0, 0, 0);
    y(), f?.syncFromPivots();
  }, I = new A0(g, S);
  n.forEach((d, w) => {
    I.register({
      id: `radar_${w}_spin`,
      label: `主桅第 ${w + 1} 部导航雷达旋转`,
      duration: 6,
      loop: !0,
      apply: (u, M) => {
        d.rotation.y = u / 6 * it * (M.rpmScale ?? 1);
      }
    });
  });
  for (const d of l)
    I.register({
      id: `prop_${d.side}_spin`,
      label: d.side === "p" ? "左舷吊舱螺旋桨旋转" : "右舷吊舱螺旋桨旋转",
      duration: 6,
      loop: !0,
      apply: (w, u) => {
        d.propPivot.rotation.z = w / 6 * it * 2 * (u.rpmScale ?? 1), f?.syncFromPivots();
      }
    }), I.register({
      id: `pod_${d.side}_azimuth`,
      label: d.side === "p" ? "左舷吊舱全回转转向" : "右舷吊舱全回转转向",
      duration: 6,
      loop: !0,
      apply: (w) => {
        const u = (w % 6 + 6) % 6;
        let M = 0;
        u < 2 ? M = 30 * (u / 2) : u < 4 ? M = 30 - 60 * ((u - 2) / 2) : M = -30 + 30 * ((u - 4) / 2), d.podPivot.rotation.y = H.MathUtils.degToRad(M), f?.syncFromPivots();
      }
    });
  I.register({
    id: "all_systems",
    label: "全船雷达、双吊舱推进与减摇鳍联合演示",
    duration: 6,
    loop: !0,
    apply: (d, w) => {
      const u = w.rpmScale ?? 1;
      for (const M of n) M.rotation.y = d / 6 * it * 2 * u;
      for (const M of l)
        M.propPivot.rotation.z = d / 6 * it * 4 * u, M.podPivot.rotation.y = H.MathUtils.degToRad(30 * Math.sin(d / 6 * it));
      for (const M of T)
        M.finPivot.rotation.x = -H.MathUtils.degToRad(18 * Math.sin(d / 6 * it));
      f?.syncFromPivots();
    }
  }), I.register({
    id: "explode_demo",
    label: "全组件拆解演示",
    duration: 8,
    loop: !0,
    apply: (d) => h.setExplode(0.5 - 0.5 * Math.cos(d / 8 * it))
  });
  const C = (d, w) => {
    g[d] = w, y();
  }, N = l.map((d) => ({
    id: d.side === "p" ? "AMC_OUT_PROP_P" : "AMC_OUT_PROP_S",
    label: d.side === "p" ? "左舷全回转吊舱桨" : "右舷全回转吊舱桨",
    side: d.side === "p" ? "port" : "starboard",
    kind: "azipod",
    nodeName: d.side === "p" ? "AMC_OUT_PROP_P" : "AMC_OUT_PROP_S",
    positionSceneM: d.propSceneM,
    shaftAxisScene: [0, 0, 1],
    diameterM: 3.1,
    immersionM: Math.max(0.5, -d.propSceneM[1]),
    azimuthPivotSceneM: d.pivotSceneM,
    azimuthAxisScene: [0, 1, 0],
    designRpm: 130,
    azipodSlot: d.side === "p" ? "port" : "starboard"
  }));
  let K = 0;
  const B = /* @__PURE__ */ new Map();
  let L = !1, o = !1;
  const s = (d, w) => {
    d.traverse((u) => {
      const M = u;
      if (!M.isMesh) return;
      const _ = Array.isArray(M.material) ? M.material : [M.material];
      for (const O of _) {
        if (!O || !("emissive" in O)) continue;
        const E = O;
        if (B.has(E) || B.set(E, { color: E.emissive.getHex(), intensity: E.emissiveIntensity }), w)
          E.emissive.setHex(16731418), E.emissiveIntensity = 0.85;
        else {
          const P = B.get(E);
          E.emissive.setHex(P.color), E.emissiveIntensity = P.intensity;
        }
      }
    });
  }, p = b0({
    root: i,
    registry: h,
    propulsionAnchors: N,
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
    onChannel: (d, w) => {
      if (d === "rudderDeg") {
        for (const u of l) u.podPivot.rotation.y = H.MathUtils.degToRad(w);
        return f?.syncFromPivots(), !0;
      }
      if (d === "podPortDeg" || d === "podStarboardDeg" || d === "finPortDeg" || d === "finStarboardDeg" || d === "rpmScale")
        return C(d, w), !0;
      if (d === "podPortRpm" || d === "podStarboardRpm") {
        const u = l.find((M) => M.side === (d === "podPortRpm" ? "p" : "s"));
        return u && (u.propPivot.rotation.z = w), f?.syncFromPivots(), !0;
      }
      return !1;
    },
    onTelemetry: (d) => {
      const w = typeof d.dtSec == "number" && Number.isFinite(d.dtSec) ? Math.max(0, d.dtSec) : 0, u = typeof d.elapsedSec == "number" && Number.isFinite(d.elapsedSec) ? d.elapsedSec : K += w, M = d.advancing !== !1;
      for (const _ of l) {
        const O = _.side === "p" ? d.podPortDeg ?? d.rudderDeg : d.podStarboardDeg ?? d.rudderDeg;
        if (typeof O == "number" && Number.isFinite(O) && (_.podPivot.rotation.y = H.MathUtils.degToRad(O)), M && w > 0) {
          const E = typeof d.speedMps == "number" ? d.speedMps / 9.3 * 130 : 0, P = _.side === "p" ? d.podPortRpm ?? d.propPortRpm ?? d.propRpm ?? E : d.podStarboardRpm ?? d.propStarboardRpm ?? d.propRpm ?? E;
          _.propPivot.rotation.z += P * (it / 60) * w;
        }
      }
      for (const _ of T) {
        const O = _.side === "p" ? d.finPortDeg : d.finStarboardDeg;
        typeof O == "number" && Number.isFinite(O) && (_.finPivot.rotation.x = -H.MathUtils.degToRad(O));
        const E = _.side === "p" ? !!d.finPortFault : !!d.finStarboardFault;
        _.side === "p" && E !== L ? (L = E, s(_.finPivot, E)) : _.side === "s" && E !== o && (o = E, s(_.finPivot, E));
      }
      d.ambientActive !== !1 && n.forEach((_, O) => {
        _.rotation.y = u / 6 * it * (1.2 + O * 0.25);
      }), f?.syncFromPivots();
    }
  });
  t?.qualityTier && p.setQualityTier(t.qualityTier);
  const b = {
    metadata: {
      shipId: "adora-magic-city",
      title: "爱达·魔都号 Adora Magic City",
      loaM: 323.6,
      beamM: 37.2,
      dwlOffsetM: 0,
      originNote: "+Z Bow, +X Port, +Y Up, DWL Y=0"
    },
    root: i,
    registry: h,
    animator: I,
    rig: p,
    propulsionAnchors: N,
    controls: A,
    controlValues: g,
    setControl: C,
    setExplode: (d) => h.setExplode(d),
    exportGLB: () => x0(b),
    dispose: () => {
      w0(i, [c.mats], [c.extraTextures]);
    }
  };
  return b;
}
export {
  ze as createPureAdoraShip
};
