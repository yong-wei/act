import * as W from "three";
import { m as Ot, c as m0, o as jo, T as pt, b as Ko, M as E0, p as wo, f as s0, a as Yo, S as Po, d as Io, g as fo, h as L0, i as C0, s as v0, j as S0, k as P0, P as I0, l as G0, e as D0, n as N0 } from "./chunks/teachingInternalsKit-DTzMJLD0.mjs";
import "three/examples/jsm/utils/BufferGeometryUtils.js";
function Dt(t, c, o) {
  const f = Math.max(0, Math.min(1, (o - t) / (c - t)));
  return f * f * (3 - 2 * f);
}
function Qt(t) {
  return wo(t.map((c) => c[0]), t.map((c) => c[1]));
}
function Zt(t, c, o = 0.3, f = 6) {
  const l = [];
  for (const [s, d, A] of [
    [t / 2 - o, c / 2 - o, 0],
    [-t / 2 + o, c / 2 - o, 90],
    [-t / 2 + o, -c / 2 + o, 180],
    [t / 2 - o, -c / 2 + o, 270]
  ])
    for (let i = 0; i <= f; i++) {
      const _ = W.MathUtils.degToRad(A + 90 * i / f);
      l.push([s + o * Math.cos(_), d + o * Math.sin(_)]);
    }
  return l;
}
function Ft(t, c, o) {
  const f = [];
  for (let s = 0; s < t.length; s++) {
    const d = t[s], A = t[(s + 1) % t.length], i = o ? d[0] >= c : d[0] <= c, _ = o ? A[0] >= c : A[0] <= c;
    if (i && f.push(d), i !== _) {
      const m = (c - d[0]) / (A[0] - d[0]);
      f.push([c, d[1] + m * (A[1] - d[1])]);
    }
  }
  const l = [];
  for (const s of f)
    (!l.length || Math.hypot(s[0] - l[l.length - 1][0], s[1] - l[l.length - 1][1]) > 1e-7) && l.push(s);
  return l.length > 1 && Math.hypot(l[0][0] - l[l.length - 1][0], l[0][1] - l[l.length - 1][1]) < 1e-7 && l.pop(), l;
}
function M0(t) {
  const c = t.geometry, o = new E0(c), f = new W.Ray();
  return { bvh: o, raycast: (s, d, A) => {
    f.origin.copy(s), f.direction.copy(d).normalize();
    const i = o.raycastFirst(f, W.DoubleSide);
    return !i || i.distance > A ? null : i.point.clone();
  } };
}
class G {
  v = [];
  f = [];
  mi = [];
  smooth = [];
  add(c, o, f = 0, l = !1, s = !1) {
    const d = s ? o : jo(c, o), A = this.v.length;
    for (const i of c) this.v.push([i[0], i[1], i[2]]);
    for (const i of d)
      this.f.push(i.map((_) => A + _)), this.mi.push(f), this.smooth.push(l);
  }
  loft(c, o = 0, f = !0, l = !0, s = !1) {
    if (c.length < 2) return;
    const d = c[0].length, A = c.flat(), i = [];
    for (let _ = 0; _ < c.length - 1; _++)
      for (let m = 0; m < d; m++) i.push([_ * d + m, _ * d + (m + 1) % d, (_ + 1) * d + (m + 1) % d, (_ + 1) * d + m]);
    f && (i.push(Array.from({ length: d }, (_, m) => d - 1 - m)), i.push(Array.from({ length: d }, (_, m) => (c.length - 1) * d + m))), this.add(A, i, o, l, s);
  }
  rod(c, o, f, l = 0, s, d = 10) {
    const A = new W.Vector3(...c), i = new W.Vector3(...o);
    if (A.distanceToSquared(i) < 1e-12) return;
    const _ = i.clone().sub(A).normalize(), m = Math.abs(_.z) < 0.9 ? new W.Vector3(0, 0, 1) : new W.Vector3(1, 0, 0), h = new W.Vector3().crossVectors(_, m).normalize(), b = new W.Vector3().crossVectors(_, h), C = s ?? f, U = (S, q) => Array.from({ length: d }, (Z, H) => {
      const I = H * pt / d, y = S.clone().addScaledVector(h, q * Math.cos(I)).addScaledVector(b, q * Math.sin(I));
      return [y.x, y.y, y.z];
    }), x = Math.max(f, C);
    d = Math.min(d, x < 0.04 ? 4 : x < 0.09 ? 6 : x < 0.32 ? 10 : x < 0.65 ? 16 : 32), this.loft([U(A, f), U(i, C)], l, x > 0.055, !0, !0);
  }
  box(c, o, f = 0) {
    const [l, s, d] = c, A = o[0] / 2, i = o[1] / 2, _ = o[2] / 2, m = [];
    for (const h of [-1, 1])
      for (const [b, C] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) m.push([l + b * A, s + C * i, d + h * _]);
    this.add(m, [[3, 2, 1, 0], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]], f, !1, !0);
  }
  ring(c, o, f, l, s, d, A = 1, i = 48) {
    const [_, m] = c, b = [
      [o, f, l],
      [o, f, s],
      [o - d, f - d, s],
      [o - d, f - d, l]
    ].map(
      ([U, x, S]) => Array.from({ length: i }, (q, Z) => [_ + U * Math.cos(Z * pt / i), m + x * Math.sin(Z * pt / i), S])
    ), C = this.v.length;
    this.loft(b, A, !1, !0);
    for (let U = 0; U < i; U++)
      this.f.push([C + 3 * i + U, C + 3 * i + (U + 1) % i, C + (U + 1) % i, C + U]), this.mi.push(A), this.smooth.push(!1);
  }
  prism(c, o, f, l = 0) {
    this.loft([c.map(([s, d]) => [s, d, o]), c.map(([s, d]) => [s, d, f])], l, !0, !1);
  }
  roundedBox(c, o, f, l = 0) {
    const [s, d, A] = c, [i, _, m] = o;
    this.prism(
      Zt(i, _, f, f < 0.1 ? 2 : 4).map(([h, b]) => [s + h, d + b]),
      A - m / 2,
      A + m / 2,
      l
    );
  }
  polyRing(c, o, f, l, s = 0) {
    const d = c.length, A = [
      c.map(([_, m]) => [_, m, f]),
      c.map(([_, m]) => [_, m, l]),
      o.map(([_, m]) => [_, m, l]),
      o.map(([_, m]) => [_, m, f])
    ], i = this.v.length;
    this.loft(A, s, !1, !1);
    for (let _ = 0; _ < d; _++)
      this.f.push([i + 3 * d + _, i + 3 * d + (_ + 1) % d, i + (_ + 1) % d, i + _]), this.mi.push(s), this.smooth.push(!1);
  }
  buildGeometry() {
    const c = this.smooth.map((o, f) => o && this.f[f].length === 4);
    return Ko(this.v, this.f, {
      smooth: c,
      matIndices: this.mi,
      surfaceTileM: [10, 10]
    });
  }
}
class z0 {
  constructor(c, o = "high") {
    this.tier = o, this.root = new W.Group(), this.root.name = "ADORA_MAGIC_CITY_ROOT", c.add(this.root);
    const f = Ot({ name: "G03_WHITE", linearRgb: [0.83, 0.86, 0.88], roughness: 0.4, metalness: 0, clearcoat: 0.2, backfaceCull: !1 }), l = Ot({ name: "G03_GLAZING", linearRgb: [0.039, 0.117, 0.17], roughness: 0.165, metalness: 0.36, clearcoat: 0.6, backfaceCull: !1 }), s = Ot({ name: "G03_DECK", linearRgb: [0.43, 0.39, 0.3], roughness: 0.58, metalness: 0, backfaceCull: !1 }), d = Ot({ name: "G03_DARK", linearRgb: [0.028, 0.033, 0.04], roughness: 0.58, metalness: 0, backfaceCull: !1 });
    this.g03Mats.push(f, l, s, d), this.mats.G03_WHITE = f, this.mats.G03_GLAZING = l, this.mats.G03_DECK = s, this.mats.G03_DARK = d;
    const A = {
      WHITE: [0.88, 0.89, 0.85],
      ORANGE: [1, 0.31, 0.018],
      DOOR: [0.123, 0.2, 0.23],
      GLASS: [0.028, 0.1, 0.14],
      RUBBER: [0.07, 0.075, 0.065],
      METAL: [0.3, 0.33, 0.32]
    };
    for (const [m, h] of Object.entries(A)) {
      const b = Ot({
        name: `G04_${m}`,
        linearRgb: h,
        roughness: m === "GLASS" ? 0.2 : 0.4,
        metalness: m === "GLASS" ? 0.25 : 0,
        clearcoat: m === "WHITE" ? 0.2 : m === "GLASS" ? 0.6 : 0,
        backfaceCull: !1
      });
      this.boatMats[m] = b, this.mats[`G04_${m}`] = b;
    }
    this.topMats.push(
      Ot({ name: "G04_TOP_WHITE", linearRgb: [0.84, 0.87, 0.89], roughness: 0.4, clearcoat: 0.2, backfaceCull: !1 }),
      Ot({ name: "G04_TOP_SOOT", linearRgb: [0.022, 0.019, 0.017], roughness: 0.4, backfaceCull: !1 }),
      Ot({ name: "G04_TOP_EXHAUST", linearRgb: [0.25, 0.23, 0.2], roughness: 0.4, metalness: 0.65, backfaceCull: !1 }),
      Ot({ name: "G04_TOP_SEAM", linearRgb: [0.58, 0.62, 0.65], roughness: 0.4, backfaceCull: !1 })
    ), this.topMats.forEach((m) => this.mats[m.name] = m), [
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
    ].forEach((m, h) => {
      const b = Ot({
        name: `G04_AM_${h}`,
        linearRgb: m,
        metalness: h === 3 ? 0.65 : 0,
        roughness: h === 3 || h === 6 || h === 7 ? 0.2 : 0.6,
        clearcoat: h === 6 ? 0.65 : h === 0 ? 0.2 : 0,
        emissiveIntensity: h === 11 ? 3 : 0,
        emissiveRgb: h === 11 ? [1, 0.55, 0.19] : void 0,
        backfaceCull: !1
      });
      this.amMats.push(b), this.mats[b.name] = b;
    }), this.wpMats.push(...this.amMats);
    for (const [m, h] of [
      ["WP_DEEP_BLUE", [0.012, 0.085, 0.28]],
      ["WP_SKY_BLUE", [0.075, 0.48, 0.72]],
      ["WP_JOINT", [0.3, 0.52, 0.62]]
    ]) {
      const b = Ot({ name: m, linearRgb: h, roughness: 0.23, metalness: 0.1, clearcoat: 0.4, backfaceCull: !1 });
      this.wpMats.push(b), this.mats[m] = b;
    }
    for (const [m, h, b] of [
      ["OUT_WHITE", [0.84, 0.87, 0.89], 0],
      ["OUT_DARK", [0.022, 0.028, 0.033], 0.45],
      ["OUT_STEEL", [0.28, 0.32, 0.35], 0.75],
      ["OUT_BRONZE", [0.55, 0.31, 0.09], 0.8],
      ["OUT_RED", [0.19, 0.026, 0.018], 0.15],
      ["OUT_ROPE", [0.34, 0.23, 0.12], 0],
      ["OUT_DECK", [0.12, 0.2, 0.2], 0]
    ]) {
      const C = Ot({ name: m, linearRgb: h, roughness: 0.4, metalness: b, backfaceCull: !1 });
      this.outMats.push(C), this.mats[m] = C;
    }
    for (const [m, h] of [
      ["OUT_NAV_RED", [0.75, 0.012, 8e-3]],
      ["OUT_NAV_GREEN", [0.02, 0.55, 0.08]]
    ]) {
      const b = Ot({ name: m, linearRgb: h, roughness: 0.4, emissiveIntensity: 1.2, emissiveRgb: h, backfaceCull: !1 });
      this.outMats.push(b), this.mats[m] = b;
    }
    const _ = Ot({ name: "OUT_FLAG_RED", linearRgb: [0.75, 0.012, 8e-3], roughness: 0.45, backfaceCull: !1 });
    this.outMats.push(_), this.mats.OUT_FLAG_RED = _;
  }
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
  group(c) {
    let o = this.componentGroups.get(c);
    return o || (o = new W.Group(), o.name = `Component.${c}`, this.root.add(o), this.componentGroups.set(c, o)), o;
  }
  empty(c, o = [0, 0, 0], f = "outfitting", l) {
    const s = new W.Group();
    return s.name = c, s.position.set(o[0], o[1], o[2]), (l ?? this.group(f)).add(s), s;
  }
  emit(c, o, f, l, s = [0, 0, 0], d = 0, A) {
    const i = c.buildGeometry(), _ = c.mi[0] ?? 0, { geometry: m, material: h } = f.length === 1 ? { geometry: i, material: f[0] } : i.groups.length === 0 ? { geometry: i, material: f[_] ?? f[0] } : m0(i, f), b = new W.Mesh(m, h);
    return b.name = o, b.position.set(s[0], s[1], s[2]), d !== 0 && (b.rotation.z = d), b.castShadow = !0, b.receiveShadow = !0, (A ?? this.group(l)).add(b), b;
  }
}
const B0 = { stem_root_x: 143, bulb_tip_x: 157, bulb_tip_z: -3.9, bulb_cap_start_x: 150, waterline_half_width: [[-161.8, 14.6], [-157.8, 18.6], [60, 18.6], [85, 17.8], [105, 14], [120, 9], [132, 4.5], [140, 1.2], [143, 0], [161.8, 0]], deck_height: [[-161.8, 13.5], [70, 13.5], [82, 13.5], [90, 23.6], [140.5, 23.6], [161.8, 21.22]], stem_profile: [[143, 0], [143.35, 3], [145, 7], [149, 12], [155, 17], [161.8, 21.22]], crown: [[-161.8, 0], [143, 0], [145, -0.1], [150, -0.65], [157, -3.9]], equator: [[-161.8, -0.3], [-150, -1.2], [-130, -2.8], [-110, -4.16], [110, -4.16], [132, -3.7], [143, -3.4], [150, -3.5], [157, -3.9]], keel: [[-161.8, -0.8], [-153, -1.7], [-140, -3.8], [-120, -6.8], [-100, -8.26], [100, -8.26], [125, -8], [138, -7.8], [150, -7.5], [157, -3.9]], belly_half_width: [[-161.8, 14.6], [-157.8, 18.6], [60, 18.6], [85, 17.8], [105, 14], [120, 9], [132, 5], [140, 3.8], [143, 3.4], [150, 3.3], [157, 0]], floor_half_width: [[-161.8, 0], [-150, 3], [-130, 10], [-110, 14.5], [70, 14.5], [100, 10], [120, 3], [132, 0], [157, 0]], status: "DESIGN_APPROXIMATION_PENDING_VISUAL_REVIEW", source_refs: ["sws-livery-01.jpg", "sws-livery-02.jpg", "sws-livery-03.jpg", "sws-livery-04.jpg", "commons-kochi.jpg"], method: "shared-rail upper side, forefoot, asymmetric bulb, bilge, keel and transom patches" }, F0 = {
  photoHull: B0
}, U0 = [{ id: "BOAT", z: 13.5, aft: -156, front: 83, half_width: 18.3, front_depth: 5, corner: 4 }, { id: "L1", z: 20.4, aft: -157.8, front: 84, half_width: 22.1, front_depth: 6, corner: 6 }, { id: "L2", z: 24.8, aft: -150.5, front: 140.5, half_width: 20, front_depth: 22, corner: 7 }, { id: "L3", z: 28.5, aft: -148.9, front: 136.1, half_width: 19.9, front_depth: 21, corner: 7 }, { id: "L4", z: 32.2, aft: -147.3, front: 131.7, half_width: 19.8, front_depth: 20, corner: 7 }, { id: "L5", z: 35.9, aft: -145.7, front: 127.3, half_width: 19.7, front_depth: 19, corner: 7 }, { id: "L6", z: 39.6, aft: -144, front: 122.9, half_width: 19.6, front_depth: 18, corner: 7 }, { id: "L7", z: 43.2, aft: -143.6, front: 118.5, half_width: 19.5, front_depth: 17, corner: 4 }, { id: "L8", z: 47, aft: 32, front: 114.1, half_width: 18.8, front_depth: 16, corner: 5 }, { id: "L9", z: 50.8, aft: 40, front: 109.7, half_width: 18, front_depth: 15, corner: 5 }, { id: "ROOF", z: 54.6, aft: 46, front: 105.3, half_width: 17.2, front_depth: 14, corner: 5 }], V0 = 0.28, $0 = 2.1, H0 = [["AFT", -200, -92], ["MID", -92, 75], ["FORE", 75, 200]], W0 = { floor: "L4", aft: 102, front: 133.5, half_width: 23.1, front_depth: 9, corner: 3, roof_fraction: 0.5 }, j0 = { x: -61, base: 55.2, shoulder: 67.5, half_length: 10.4, half_width: 6 }, K0 = { black_stop_x: 23, L7_black_start_x: 4.3, L6_outstand: 1.15, L6_outstand_range: [-126, -40], aft_house_start: -116, aft_house_front: -24, funnel_platform: { aft: -84, front: -40, half_width: 11.6, front_depth: 4, corner: 4 }, railing_height: 1.1, railing_post_spacing: 2, bare_end_length: 9.3, fore_join_x: [78, 90] }, Ut = {
  decks: U0,
  slab_thickness: V0,
  balcony_depth: $0,
  regions: H0,
  bridge: W0,
  funnel: j0,
  special: K0
}, q0 = { x_at_dwl: -161.5, dx_dz: 0.29, full_until_x: -150, fade_end_x: -140 }, Y0 = { full_width_until_x: 84, vertical_blend: [0, 10] }, X0 = { x_at_z: 140.5, z: 24.8, dx_dz: -1.1812080536912752, wall_setback: 2.1 }, Z0 = { pitch: 3.1, window_width: 0.72, window_height: 1.1, window_sill: 0.82, door_width: 0.86, door_height: 2.25, door_sill: 0.1 }, J0 = { top_z: 43.2, bottom_aft: -147.2, top_aft: -143.6, front: 23, corner: 4 }, eo = {
  aft_plane: q0,
  fore_hull: Y0,
  front_facade: X0,
  cabins: Z0,
  L6_closed: J0
}, Q0 = { x_start: -108, x_full_start: -100, x_full_end: 70, x_end: 78, bottom_z: 6.8, top_z: 20.4, top_inset: 4.1 }, k0 = [{ id: "N4_SMALL", z: 4.75, range: [-151, 132], pitch: 3.4, width: 0.78, height: 1.1, radius: 0.28 }, { id: "N3_BOAT", z: 8.9, range: [-99, 73], pitch: 3.5, width: 1.5, height: 1.75, radius: 0.48 }, { id: "N3_AFT", z: 8.9, range: [-148, -112], pitch: 3.5, width: 0.9, height: 1.35, radius: 0.3 }, { id: "N3_FORE", z: 8.9, range: [83, 134], pitch: 3.5, width: 0.85, height: 1.2, radius: 0.28 }, { id: "N1_FORE", z: 17.6, centers: [96, 99, 102, 105, 108], width: 1.65, height: 2.25, radius: 0.3 }, { id: "N2_FORE", z: 12, centers: [85.5, 89, 92.5, 96, 99.5, 103], width: 0.68, height: 1.65, radius: 0.31 }, { id: "N1_AFT", z: 16.9, centers: [-135, -131, -127, -123], width: 0.72, height: 2.85, radius: 0.34 }, { id: "N2_AFT", z: 12, centers: [-136, -132.8, -129.6, -126.4, -123.2, -120], width: 0.86, height: 2.2, radius: 0.4 }, { id: "N1_AFT_GALLERY", z: 17.1, centers: [-146], width: 10, height: 2.55, radius: 0.16 }, { id: "N2_AFT_GALLERY", z: 12, centers: [-148], width: 12, height: 2.5, radius: 0.16 }], te = { z_levels: [12.1, 16.8], pitch: 7, width: 1.6, height: 1.8, bar_pitch: 0.22, range: [-98, 69] }, oe = { corner_segments: 4 }, Go = {
  slope: Q0,
  window_rows: k0,
  vents: te,
  geometry: oe
}, ee = [{ id: "BOAT", z: 13.5, aft: -156, front: 83, half_width: 18.3, front_depth: 5, corner: 4 }, { id: "L1", z: 20.4, aft: -157.8, front: 84, half_width: 22.1, front_depth: 6, corner: 6 }, { id: "L2", z: 24.8, aft: -153.3, front: 140.5, half_width: 20, front_depth: 22, corner: 7 }, { id: "L3", z: 28.5, aft: -149.6, front: 136.1, half_width: 19.9, front_depth: 21, corner: 7 }, { id: "L4", z: 32.2, aft: -145.9, front: 131.7, half_width: 19.8, front_depth: 20, corner: 7 }, { id: "L5", z: 35.9, aft: -142.2, front: 127.3, half_width: 19.7, front_depth: 19, corner: 7 }, { id: "L6", z: 39.6, aft: -144, front: 122.9, half_width: 19.6, front_depth: 18, corner: 7 }, { id: "L7", z: 43.2, aft: -139, front: 118.5, half_width: 19.5, front_depth: 17, corner: 7 }, { id: "L8", z: 47, aft: 32, front: 114.1, half_width: 18.8, front_depth: 16, corner: 5 }, { id: "L9", z: 50.8, aft: 40, front: 109.7, half_width: 18, front_depth: 15, corner: 5 }, { id: "ROOF", z: 54.6, aft: 46, front: 105.3, half_width: 17.2, front_depth: 14, corner: 5 }], se = {
  decks: ee
}, ne = [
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
], re = [
  [-112, 6],
  [-53, 8],
  [-16, 12],
  [67, 11],
  [137, 9]
], ae = [
  { d: "M250 32 L462 208 Q309 132 95 474 L168 247 Z", fill: "#138bc6" },
  { d: "M95 474 Q280 124 444 215 Q305 160 95 474", fill: "#1671ad" },
  { d: "M95 474 Q283 199 447 264 Q288 217 95 474", fill: "#58aa4f" },
  { d: "M95 474 Q295 258 456 322 Q299 272 95 474", fill: "#efc23f" },
  { d: "M95 474 Q307 317 460 398 Q326 320 95 474", fill: "#ce3b42" }
];
function n0(t, c) {
  const o = c / 8, f = c / 323.6, l = o / 24;
  return Yo(
    c,
    o,
    (s) => {
      if (s.fillStyle = "#f2f5f7", s.fillRect(0, 0, c, o), s.save(), s.translate(c / 2, o), s.scale(f, -l), typeof Path2D < "u") {
        for (const _ of ne)
          s.fillStyle = _.fill, s.fill(new Path2D(_.d));
        const i = new Path2D("M1 1 C4 2 2 3 .7 2.3");
        for (const [_, m] of re) {
          s.save(), s.translate(_, m), s.strokeStyle = "#c43c43", s.lineWidth = 0.16, s.beginPath(), s.ellipse(0, 0, 1.4, 0.8, 0, 0, Math.PI * 2), s.stroke(), s.lineWidth = 0.18;
          for (const h of [0, 120, 240])
            s.save(), s.rotate(h * Math.PI / 180), s.stroke(i), s.restore();
          s.restore();
        }
      }
      const d = '"PingFang SC","STHeiti","Arial Unicode MS",sans-serif', A = (i, _, m, h) => {
        s.save(), s.translate(_, m), s.scale(t === "PORT" ? -1 : 1, -1), s.fillStyle = "#233f54", s.textAlign = "center", s.textBaseline = "alphabetic", s.font = `600 ${h}px ${d}`, s.fillText(i, 0, 0), s.restore();
      };
      A("爱达·魔都号", 124, 21, 1.6), A("ADORA MAGIC CITY", 124, 19.15, 0.78), A("ADORA MAGIC CITY", -123, 10, 0.9), s.restore();
    },
    { clamp: !0 }
  );
}
function ie() {
  return Yo(
    1024,
    1024,
    (t) => {
      if (t.fillStyle = "#f2f5f7", t.fillRect(0, 0, 1024, 1024), t.save(), t.scale(2, 2), typeof Path2D < "u")
        for (const c of ae)
          t.fillStyle = c.fill, t.fill(new Path2D(c.d));
      t.restore();
    },
    { clamp: !0 }
  );
}
function ce(t) {
  const c = t.tier === "high" ? 4096 : t.tier === "medium" ? 3072 : 1536, o = n0("STARBOARD", c), f = n0("PORT", c), l = ie();
  o && t.extraTextures.push(o), f && t.extraTextures.push(f), l && t.extraTextures.push(l);
  const s = Ot({ name: "AMC_HULL_STARBOARD", linearRgb: [1, 1, 1], roughness: 0.38, metalness: 0, clearcoat: 0.2, backfaceCull: !1 });
  o && (s.map = o);
  const d = Ot({ name: "AMC_HULL_PORT", linearRgb: [1, 1, 1], roughness: 0.38, metalness: 0, clearcoat: 0.2, backfaceCull: !1 });
  f && (d.map = f);
  const A = c / 2, i = c / 16, _ = new Uint8Array(A * i * 4), m = new Uint8Array(A * i * 4);
  for (let S = 0; S < i; S++) {
    const q = (S + 0.5) * 24 / i, Z = Math.floor(q / 2.4), H = q / 2.4 - Math.round(q / 2.4), I = Math.exp(-((H / 0.068) ** 2)), y = Math.exp(-((q / 0.52) ** 2));
    for (let e = 0; e < A; e++) {
      const a = (e + 0.5) * 323.6 / A, u = a / 11.5 + Z % 2 * 0.5, r = u - Math.round(u), M = Math.exp(-((r / 0.024) ** 2)), n = (e * 71 + S * 31 + e * S % 251) % 701 / 701 - 0.5, p = (S * A + e) * 4;
      _[p] = Math.round(127.5 + r * 425 * M + n * 3), _[p + 1] = Math.round(127.5 + H * 165 * I + n * 3), _[p + 2] = _[p + 3] = 255, m[p] = m[p + 1] = m[p + 2] = Math.round(195 + 17 * M + 13 * I + 16 * n + 11 * Math.cos(a * 0.41) - 43 * y), m[p + 3] = 255;
    }
  }
  const h = s0(new W.DataTexture(_, A, i), !1), b = s0(new W.DataTexture(m, A, i), !1);
  for (const S of [s, d])
    S.normalMap = h, S.normalScale.set(0.88, 0.88), S.roughnessMap = b, S.roughness = 0.52;
  const C = Ot({ name: "MAT_HULL_RED_G02", linearRgb: [0.24, 0.025, 0.018], roughness: 0.62, metalness: 0, backfaceCull: !1 }), U = Ot({ name: "AMC_NONSLIP_DECK", linearRgb: [0.26, 0.34, 0.35], roughness: 0.45, metalness: 0, backfaceCull: !1 }), x = Ot({ name: "AMC_FUNNEL_LOGO", linearRgb: [1, 1, 1], roughness: 0.38, metalness: 0, clearcoat: 0.2, backfaceCull: !1 });
  return l && (x.map = l), t.mats.AMC_HULL_STARBOARD = s, t.mats.AMC_HULL_PORT = d, t.mats.MAT_HULL_RED_G02 = C, t.mats.AMC_NONSLIP_DECK = U, t.mats.AMC_FUNNEL_LOGO = x, { starMat: s, portMat: d, redMat: C, deckMat: U, funnelLogoMat: x };
}
class fe {
  p = F0.photoHull;
  root = this.p.stem_root_x;
  nose = this.p.bulb_tip_x;
  cap = this.p.bulb_cap_start_x;
  wl = Qt(this.p.waterline_half_width);
  dk = Qt(this.p.deck_height);
  st = Qt(this.p.stem_profile);
  eq = Qt(this.p.equator);
  cr = Qt(this.p.crown);
  kl = Qt(this.p.keel);
  bw = Qt(this.p.belly_half_width);
  fw = Qt(this.p.floor_half_width);
  breadth(c) {
    return c < -157.8 ? 14.6 + 4 * Math.sqrt(Math.max(0, 1 - ((c + 157.8) / 4) ** 2)) : this.wl(c);
  }
  deck(c) {
    return this.dk(c);
  }
  stemZ(c) {
    return this.st(c);
  }
  aftPosition(c, o) {
    const f = 2 * Dt(2, 13.5, o) + 0.3 * (1 - Dt(-0.8, 2, o));
    return c + f * (1 - Dt(-161.8, -150, c));
  }
  upper(c, o) {
    const f = c > this.root ? this.st(c) : 0, l = this.deck(c), s = f + (l - f) * o;
    let d;
    if (c <= 75)
      d = this.breadth(c);
    else {
      let A = this.root, i = this.p.stem_profile[this.p.stem_profile.length - 1][0];
      for (let U = 0; U < 32; U++) {
        const x = (A + i) * 0.5;
        this.st(x) < s ? A = x : i = x;
      }
      const _ = (A + i) * 0.5, m = Math.max(0, Math.min(1, (_ - c) / Math.max(1e-6, _ - 75))), h = this.root - (this.root - 75) * m, b = Math.max(0, this.breadth(h) / 18.6), C = 1 - 0.45 * Dt(0, 18, s);
      d = 18.6 * b ** C;
    }
    return [this.aftPosition(c, s), d, s];
  }
  section(c) {
    let o = this.eq(c), f, l, s, d;
    if (c >= this.cap) {
      const i = (c - this.cap) / (this.nose - this.cap), _ = Math.sqrt(Math.max(0, 1 - i * i)), m = this.eq(this.cap);
      o = m + (this.p.bulb_tip_z - m) * i, f = o + (this.cr(this.cap) - m) * _, l = o + (this.kl(this.cap) - m) * _, s = this.bw(this.cap) * _, d = 0;
    } else
      f = this.cr(c), l = this.kl(c), s = c < -157.8 ? this.breadth(c) : this.bw(c), d = Math.min(s, this.fw(c));
    const A = c <= this.root ? this.breadth(c) : 0;
    return [f, o, l, A, s, d];
  }
  lower(c, o) {
    const [f, l, s, d, A, i] = this.section(c);
    let _, m;
    if (o <= 1) {
      const h = o * (Math.PI / 2), b = Dt(125, this.root, c), C = d + (A - d) * Dt(0, 1, o), U = f + (l - f) * o, x = d + (A - d) * Math.sin(h), S = f + (l - f) * (1 - Math.cos(h));
      _ = C * (1 - b) + x * b, m = U * (1 - b) + S * b;
    } else if (o <= 2) {
      const h = (o - 1) * (Math.PI / 2);
      _ = i + (A - i) * Math.cos(h), m = l + (s - l) * Math.sin(h);
    } else
      _ = i * (3 - o), m = s;
    return [this.aftPosition(c, m), _, m];
  }
}
const At = new fe(), zt = Go.slope;
function le(t) {
  return Dt(zt.x_start, zt.x_full_start, t) * (1 - Dt(zt.x_full_end, zt.x_end, t));
}
function g0(t, c) {
  return zt.top_inset * le(t) * Math.max(0, Math.min(1, (c - zt.bottom_z) / (zt.top_z - zt.bottom_z)));
}
function bo(t, c) {
  const o = Math.max(1e-4, At.deck(t));
  return At.upper(t, Math.min(1, c / o))[1] - g0(t, c);
}
function io(t) {
  return eo.aft_plane.x_at_dwl + eo.aft_plane.dx_dz * t;
}
function de(t, c) {
  if (c <= 0) return t;
  const o = At.aftPosition(-161.8, c), f = eo.aft_plane;
  return t + (io(c) - o) * (1 - Dt(f.full_until_x, f.fade_end_x, t));
}
function A0(t, c) {
  const o = eo.fore_hull, f = o.full_width_until_x;
  if (t <= 60 || c <= 0) return 0;
  const l = t > At.root ? At.stemZ(t) : 0, s = At.deck(t) - l, d = s > 1e-7 ? At.upper(t, (c - l) / s)[1] : 0;
  let A;
  if (t <= f)
    A = 18.6;
  else {
    let i = At.root, _ = At.p.stem_profile[At.p.stem_profile.length - 1][0];
    for (let C = 0; C < 25; C++) {
      const U = (i + _) * 0.5;
      At.stemZ(U) < c ? i = U : _ = U;
    }
    const m = (i + _) * 0.5, h = Math.max(0, Math.min(1, (m - t) / (m - f))), b = At.root - (At.root - 60) * h;
    A = 18.6 * Math.max(0, At.breadth(b) / 18.6) ** (1 - 0.45 * Dt(0, 18, c));
  }
  return (A - d) * Dt(o.vertical_blend[0], o.vertical_blend[1], c);
}
function r0(t, c, o) {
  const f = de(t, o);
  let l = c;
  return Math.abs(l) > 0.01 && (l += Math.sign(l) * A0(f, o)), [f, l, o];
}
function gt(t, c = 0) {
  const o = t.aft + c, f = t.front - c, l = t.half_width - c, s = Math.max(0.8, t.corner - c), d = Math.max(2, t.front_depth - c), A = [];
  for (let i = 0; i < 9; i++) {
    const _ = Math.PI + i * Math.PI / 16;
    A.push([o + s + s * Math.cos(_), -l + s + s * Math.sin(_)]);
  }
  for (let i = 1; i <= 40; i++) A.push([o + s + (f - d - o - s) * i / 40, -l]);
  for (let i = 1; i <= 40; i++) {
    const _ = -Math.PI / 2 + Math.PI * i / 40;
    A.push([f - d + d * Math.cos(_), l * Math.sin(_)]);
  }
  for (let i = 1; i <= 40; i++) A.push([f - d + (o + s - f + d) * i / 40, l]);
  for (let i = 1; i < 9; i++) {
    const _ = Math.PI / 2 + i * Math.PI / 16;
    A.push([o + s + s * Math.cos(_), l - s + s * Math.sin(_)]);
  }
  if (t.id === "L6") {
    const [i, _] = Ut.special.L6_outstand_range, m = Ut.special.L6_outstand;
    return A.map(([h, b]) => [h, b + Math.sign(b) * m * Dt(0, 1, (h - i) / 6) * Dt(0, 1, (_ - h) / 6)]);
  }
  return A;
}
function zo(t, c, o) {
  const f = [];
  for (let l = 0; l < t.length; l++) {
    const s = t[l], d = t[(l + 1) % t.length], A = d[0] - s[0];
    let i = 0, _ = 1;
    if (Math.abs(A) < 1e-8) {
      if (s[0] < c || s[0] > o) continue;
    } else {
      const m = (c - s[0]) / A, h = (o - s[0]) / A;
      i = Math.max(0, Math.min(m, h)), _ = Math.min(1, Math.max(m, h));
    }
    _ <= i || f.push([[s[0] + i * (d[0] - s[0]), s[1] + i * (d[1] - s[1])], [s[0] + _ * (d[0] - s[0]), s[1] + _ * (d[1] - s[1])]]);
  }
  return f;
}
function he(t, c, o) {
  const f = c.geometry;
  f.computeBoundingBox();
  const { min: l, max: s } = f.boundingBox, d = f.getAttribute("position"), A = new Uint8Array(d.count * 4), i = o.endsWith("_WHITE_CORE"), _ = o.includes("BALUSTRADE");
  for (let h = 0; h < d.count; h++) {
    const b = (d.getZ(h) - l.z) / Math.max(0.1, s.z - l.z), C = Math.floor((d.getX(h) + 0.04) / 3.1), U = 0.5 + 0.5 * Math.cos(C * 4.68 + l.z * 12.8), x = i ? 0.67 - 0.34 * b : _ ? 0.66 + 0.2 * b + 0.13 * U : 0.31 + 0.33 * b + 0.34 * U;
    A[4 * h] = Math.round(x * (i ? 249 : 222)), A[4 * h + 1] = Math.round(x * 249), A[4 * h + 2] = Math.round(x * 255), A[4 * h + 3] = 255;
  }
  f.setAttribute("color", new W.BufferAttribute(A, 4, !0));
  const m = (h) => {
    const b = "AMC_FACET_" + h.name;
    if (!t.mats[b]) {
      const C = h.clone();
      C.name = b, C.vertexColors = !0, t.mats[b] = C;
    }
    return t.mats[b];
  };
  c.material = Array.isArray(c.material) ? c.material.map(m) : m(c.material);
}
function _e(t) {
  const { starMat: c, portMat: o, redMat: f, deckMat: l, funnelLogoMat: s } = ce(t), d = /* @__PURE__ */ new Map(), A = /* @__PURE__ */ new Set([-161.8, At.root, At.cap, At.nose, 161.8]), [i, _, m, h, b, C] = t.tier === "high" ? [2.6, 0.7, 22, 13, 16, 6] : t.tier === "medium" ? [3.6, 1, 16, 10, 12, 5] : [5, 1.6, 10, 7, 8, 4];
  for (let g = -161.8; g < 100; g += i) A.add(Number(g.toFixed(6)));
  for (let g = 100; g <= 161.8; g += _) A.add(Number(g.toFixed(6)));
  for (const g of Object.values(At.p))
    if (Array.isArray(g) && g.length && Array.isArray(g[0]))
      for (const w of g) A.add(w[0]);
  const U = [...A].filter((g) => g >= -161.8 && g <= 161.8).sort((g, w) => g - w), x = U.filter((g) => g <= At.nose), S = (g, w = 0) => Array.from({ length: g + 1 }, (O, L) => w + L / g), q = [.../* @__PURE__ */ new Set([...S(m), 2 / 13.5])].sort((g, w) => g - w), Z = [...S(h), ...S(b, 1).slice(1), ...S(C, 2).slice(1)], H = [], I = [], y = [], e = /* @__PURE__ */ new Map(), a = (g) => {
    let [w, O, L] = g;
    if (L > zt.bottom_z && w > zt.x_start && w < zt.x_end) {
      const Q = At.breadth(w);
      Math.abs(Q) > 1e-6 && (O = O * (Q - g0(w, L)) / Q);
    }
    const [$, j, N] = r0(w, O, L), V = `${Math.round($ * 1e6)},${Math.round(j * 1e6)},${Math.round(N * 1e6)}`;
    let D = e.get(V);
    return D === void 0 && (D = H.length, H.push([$, j, N]), e.set(V, D)), D;
  }, u = (g, w) => {
    const O = [];
    for (const L of g) O.includes(L) || O.push(L);
    O.length >= 3 && (I.push(O), y.push(w));
  }, r = (g, w, O, L, $, j = !1) => {
    const N = [];
    for (const V of g) {
      const D = [];
      for (const Q of w) {
        const [K, X, et] = O(V, Q);
        D.push(a([K, $ * X, et]));
      }
      N.push(D);
    }
    for (let V = 0; V < N.length - 1; V++)
      for (let D = 0; D < w.length - 1; D++) {
        const Q = [N[V][D], N[V + 1][D], N[V + 1][D + 1], N[V][D + 1]];
        u(j ? Q.reverse() : Q, L);
      }
    return N;
  }, M = {
    "-1": r(U, q, (g, w) => At.upper(g, w), 0, -1, !1),
    1: r(U, q, (g, w) => At.upper(g, w), 0, 1, !0)
  }, n = {
    "-1": r(x, Z, (g, w) => At.lower(g, w), 1, -1, !0),
    1: r(x, Z, (g, w) => At.lower(g, w), 1, 1, !1)
  };
  for (let g = 0; g < U.length - 1; g++)
    u([M[-1][g][q.length - 1], M[-1][g + 1][q.length - 1], M[1][g + 1][q.length - 1], M[1][g][q.length - 1]], 2), U[g] >= At.root && u([M[-1][g][0], M[1][g][0], M[1][g + 1][0], M[-1][g + 1][0]], 0);
  for (let g = 0; g < x.length - 1; g++)
    x[g] >= At.root && u([n[-1][g][0], n[-1][g + 1][0], n[1][g + 1][0], n[1][g][0]], 1);
  for (const [g, w] of [[M, 0], [n, 1]])
    for (let O = 0; O < g[-1][0].length - 1; O++) {
      const L = w === 0 ? [g[-1][0][O], g[-1][0][O + 1], g[1][0][O + 1], g[1][0][O]] : [g[-1][0][O], g[1][0][O], g[1][0][O + 1], g[-1][0][O + 1]];
      u(L, w);
    }
  const p = jo(H, I), R = [], T = [], v = [], z = [c, o, f, l];
  for (let g = 0; g < p.length; g++) {
    const w = p[g];
    let O = 0, L = 0;
    for (const ut of w)
      O += H[ut][2], L += H[ut][1];
    O /= w.length, L /= w.length;
    const $ = H[w[0]], j = H[w[1]], N = H[w[2]], V = j[0] - $[0], D = j[1] - $[1], Q = j[2] - $[2], K = N[0] - $[0], X = N[1] - $[1], et = N[2] - $[2], ct = D * et - Q * X, it = Q * K - V * et, ft = V * X - D * K, wt = Math.hypot(ct, it, ft) || 1, xt = ft / wt > 0.8 && O > 12;
    R.push(O < -1e-3 ? 2 : xt ? 3 : L < 0 ? 0 : 1), T.push(!xt && y[g] !== 2), v.push(w.map((ut) => [(H[ut][0] + 161.8) / 323.6, H[ut][2] / 24]));
  }
  const E = Ko(H, p, {
    smooth: T,
    matIndices: R,
    uvs: v
  }), B = new W.Mesh(E, z);
  B.name = "AboveWaterHull", B.castShadow = !0, B.receiveShadow = !0, t.group("hull").add(B);
  const P = Ut.decks, J = Object.fromEntries(P.map((g) => [g.id, g])), F = Ut.slab_thickness, Y = Ut.special, k = Ut.bridge, dt = J.L5.z + (J.L6.z - J.L5.z) * k.roof_fraction, st = eo.front_facade, rt = (g, w, O, L) => {
    const $ = J[w];
    if (!$ || w === "BOAT" || w === "L1" || g[0] <= 75) return g;
    const j = $.front - O;
    let N = st.x_at_z + st.dx_dz * (g[2] - st.z) - (L ? st.wall_setback : O);
    return L && (N -= st.dx_dz * 0.28), [g[0] + (N - j) * Dt(75, 105, g[0]), g[1], g[2]];
  }, nt = (g, w, O, L = 0, $ = !1, j = !0, N = !1) => {
    N ? w.v = w.v.map((D) => r0(D[0], D[1], D[2])) : j && (w.v = w.v.map((D) => rt(D, O, L, $)));
    const V = t.emit(w, `AMC_G03_${g}`, t.g03Mats, "superstructure");
    return /BALUSTRADE|_GLAZING|_WINDOWS$|_DOORS$|_WHITE_CORE$/.test(g) && he(t, V, g), d.set(V.name, V), V;
  }, at = (g, w, O, L, $, j, N, V = 0, D = !1, Q = !0, K = !1) => {
    const X = new G();
    return X.prism(w, O, L, $), N !== void 0 && X.mi.length > 1 && (X.mi[X.mi.length - 1] = N), nt(g, X, j, V, D, Q, K);
  }, yt = (g, w, O, L, $, j, N) => {
    for (const [V, D, Q] of Ut.regions) {
      const K = Ft(Ft(w, D, !0), Q, !1);
      if (K.length > 2) {
        const X = new G();
        X.prism(K, O, L, $);
        const et = g.split("_")[0];
        if (g.includes("WINDOW") && !g.includes("DARK_WINDOW") && V === "FORE")
          for (let ct = 0; ct < X.f.length; ct++) {
            const it = X.f[ct], ft = it.reduce((xt, ut) => xt + X.v[ut][0], 0) / it.length;
            rt([ft, 0, O], et, j, N)[0] > 82 && ct % 3 !== 0 && (X.mi[ct] = 0);
          }
        nt(`${g}_${V}`, X, et, j, N, !0);
      }
    }
  }, bt = (g, w, O, L, $ = !1, j = 2.1) => {
    const N = g.split("_")[0];
    if (["L2", "L3", "L4", "L5", "L5_FORE", "L6_FORWARD", "L7_FORWARD"].includes(g)) {
      at(`FORM_${g}_WHITE_CORE`, w, O, L, 0, N, void 0, j, !0, !0);
      const Q = w.map((ut, lt) => Math.hypot(w[(lt + 1) % w.length][0] - ut[0], w[(lt + 1) % w.length][1] - ut[1])), K = [0];
      for (const ut of Q) K.push(K[K.length - 1] + ut);
      const X = K[K.length - 1], et = (ut, lt) => {
        const _t = (ut % X + X) % X;
        let Mt = K.findIndex((t0, Lo) => Lo < w.length && K[Lo + 1] > _t);
        Mt < 0 && (Mt = w.length - 1);
        const Rt = w[Mt], Nt = w[(Mt + 1) % w.length], Yt = Q[Mt], Eo = (_t - K[Mt]) / Math.max(1e-6, Yt);
        return [Rt[0] + (Nt[0] - Rt[0]) * Eo + (Nt[1] - Rt[1]) / Yt * lt, Rt[1] + (Nt[1] - Rt[1]) * Eo - (Nt[0] - Rt[0]) / Yt * lt];
      }, ct = eo.cabins, it = Math.max(1, Math.floor(X / ct.pitch)), ft = X / it, wt = J[N], xt = wt.half_width - 2.1;
      for (const [ut, lt, _t, Mt, Rt] of [
        ["WINDOW", 0.32, ct.window_width, ct.window_height, ct.window_sill],
        ["DOOR", 1.75, ct.door_width, ct.door_height, ct.door_sill]
      ]) {
        const Nt = new G();
        let Yt = wt.aft + wt.corner + Y.bare_end_length;
        (N === "L6" || N === "L7") && (Yt = Math.max(Yt, Y.black_stop_x));
        const Eo = Math.min(...w.map((Bt) => Bt[0])), t0 = Math.max(...w.map((Bt) => Bt[0]));
        Yt = Math.max(Yt, Eo);
        const Lo = Math.min(85, t0);
        for (let Bt = Yt; Bt + 2.7 <= Lo; Bt += 3.1) {
          const ro = Bt + (ut === "WINDOW" ? 0.28 : 1.72);
          for (const Xt of [-1, 1]) {
            const o0 = Math.min(Xt * (xt + 0.045), Xt * (xt + 0.095)), e0 = Math.max(Xt * (xt + 0.045), Xt * (xt + 0.095));
            Nt.prism([[ro, o0], [ro + _t, o0], [ro + _t, e0], [ro, e0]], O + Rt, Math.min(O + Rt + Mt, L - 0.18), 1);
          }
        }
        for (let Bt = 0; Bt < it; Bt++) {
          const ro = et(Bt * ft + 1.5, 0);
          if (ro[0] >= wt.aft + wt.corner && ro[0] <= 85) continue;
          const Xt = Bt * ft + lt;
          Nt.prism([et(Xt, 0.045), et(Xt + _t, 0.045), et(Xt + _t, 0.095), et(Xt, 0.095)], O + Rt, Math.min(O + Rt + Mt, L - 0.18), 1);
        }
        nt(`FORM_${g}_${ut}S`, Nt, N, j, !0, !0);
      }
      return;
    }
    const V = Math.min(0.6, (L - O) * 0.22), D = Math.min(0.4, (L - O) * 0.18);
    yt(`${g}_SILL`, w, O, O + V, 0, j, !0), yt(`${g}${$ ? "_DARK_WINDOW" : "_WINDOW"}`, w, O + V, L - D, $ ? 3 : 1, j, !0), yt(`${g}_HEADER`, w, L - D, L, 0, j, !0);
  }, Et = (g, w, O, L, $, j = 0.08, N = -1e9, V = 1e9) => {
    const D = gt(w, j), Q = gt(w, j + 0.11), K = D.length, X = new G(), et = D.map((lt, _t) => {
      const Mt = (lt[0] + D[(_t + 1) % K][0]) * 0.5;
      return Mt >= N && Mt <= V;
    }), ct = [];
    for (const lt of [O, L])
      for (const _t of [D, Q]) for (const [Mt, Rt] of _t) ct.push([Mt, Rt, lt]);
    const it = [], ft = [];
    for (let lt = 0; lt < K; lt++) {
      if (!et[lt]) continue;
      const _t = (lt + 1) % K, Mt = D[lt][0] > 95 && g.includes("BALUSTRADE") ? 0 : $, Rt = [
        [lt, _t, 2 * K + _t, 2 * K + lt],
        [K + _t, K + lt, 3 * K + lt, 3 * K + _t],
        [2 * K + lt, 2 * K + _t, 3 * K + _t, 3 * K + lt],
        [_t, lt, K + lt, K + _t]
      ];
      et[(lt - 1 + K) % K] || Rt.push([lt, 2 * K + lt, 3 * K + lt, K + lt]), et[_t] || Rt.push([_t, K + _t, 3 * K + _t, 2 * K + _t]);
      for (const Nt of Rt)
        it.push(Nt), ft.push(Mt);
    }
    const wt = /* @__PURE__ */ new Map(), xt = [], ut = it.map(
      (lt) => lt.map((_t) => {
        let Mt = wt.get(_t);
        return Mt === void 0 && (Mt = xt.length, xt.push(ct[_t]), wt.set(_t, Mt)), Mt;
      })
    );
    X.v = xt, X.f = ut, X.mi = ft, X.smooth = ut.map(() => !1), nt(g, X, w.id, j, !1, !0);
  }, vt = (g, w, O, L, $ = 0) => {
    const j = new W.Vector3(...w), N = new W.Vector3(...O), V = N.clone().sub(j);
    if (V.lengthSq() < 1e-12) return;
    V.normalize();
    const D = new W.Vector3().crossVectors(V, Math.abs(V.z) < 0.9 ? new W.Vector3(0, 0, 1) : new W.Vector3(1, 0, 0)).normalize().multiplyScalar(L), Q = new W.Vector3().crossVectors(V, D).normalize().multiplyScalar(L), K = g.v.length;
    for (const X of [j, N])
      for (const et of [X.clone().add(D).add(Q), X.clone().sub(D).add(Q), X.clone().sub(D).sub(Q), X.clone().add(D).sub(Q)])
        g.v.push([et.x, et.y, et.z]);
    for (const X of [[3, 2, 1, 0], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]])
      g.f.push(X.map((et) => K + et)), g.mi.push($), g.smooth.push(!1);
  }, ot = (g, w, O, L = -1e9, $ = 1e9, j) => {
    const N = new G(), V = Y.railing_height;
    for (const [D, Q] of zo(gt(w, 0.15), L, $)) {
      let K = [[D, Q]];
      if (j && D[1] < -13.8 && Q[1] < -13.8) {
        const [X, et] = j, ct = Math.min(D[0], Q[0]), it = Math.max(D[0], Q[0]);
        if (ct < et && it > X) {
          K = [];
          const ft = Q[0] - D[0] || 1;
          ct < X && K.push([D, [X, D[1] + (X - D[0]) / ft * (Q[1] - D[1])]]), it > et && K.push([[et, D[1] + (et - D[0]) / ft * (Q[1] - D[1])], Q]);
        }
      }
      for (const [X, et] of K) {
        for (const it of [0.38, 0.73, V]) vt(N, [X[0], X[1], O + it], [et[0], et[1], O + it], 0.035);
        const ct = Math.max(1, Math.ceil(Math.hypot(et[0] - X[0], et[1] - X[1]) / Y.railing_post_spacing));
        for (let it = 0; it < ct; it++) {
          const ft = X[0] + it / ct * (et[0] - X[0]), wt = X[1] + it / ct * (et[1] - X[1]);
          vt(N, [ft, wt, O], [ft, wt, O + V], 0.045);
        }
      }
    }
    N.v.length && nt(g, N, w.id, 0.15, !1, !0);
  }, ht = (g, w, O, L) => {
    const $ = new G();
    for (const [j, N] of zo(gt(w, 0.2), -1e9, 1e9)) {
      const V = Math.max(1, Math.ceil(Math.hypot(N[0] - j[0], N[1] - j[1]) / 1.7));
      for (let D = 0; D < V; D++)
        vt($, [j[0] + D / V * (N[0] - j[0]), j[1] + D / V * (N[1] - j[1]), O], [j[0] + D / V * (N[0] - j[0]), j[1] + D / V * (N[1] - j[1]), L], 0.045);
    }
    nt(`${g}_PROMENADE_MULLIONS`, $, g, 0.2, !1, !1);
  }, Lt = new Po(), Tt = new Po(), Ct = (g, w, O, L, $ = -1e9) => {
    const j = new G(), N = w.half_width, V = Ut.balcony_depth;
    let D = Math.max(w.aft + w.corner + Y.bare_end_length, $);
    const Q = Math.min(85, w.front - w.front_depth - Y.bare_end_length), K = Math.min(75, Q);
    for (const X of [-1, 1]) {
      const et = X * (N - 0.127);
      Lt.box([(K + D) / 2, et, O + 1.16], [K - D, 0.142, 0.085], 10450513), Lt.box([(K + D) / 2, et, O + 0.074], [K - D, 0.16, 0.13], 5465976), Lt.box([(K + D) / 2, X * (N - 0.32), L - 0.06], [K - D, 0.45, 0.18], 8554885);
    }
    for (; D < Q; ) {
      for (const X of [-1, 1]) {
        if (D < K) {
          const it = X * (N - 0.071), ft = D + 0.024, wt = D + 0.103, xt = O + 1.14;
          if (Tt.panel([ft, it, O], [ft, it, xt], [wt, it, xt], [wt, it, O], 9020582), Tt.panel([wt, it, O], [wt, it, xt], [ft, it, xt], [ft, it, O], 9020582), Math.sin(D * 7 + w.z * 1.1) > 0.47 && D + 2.7 < K) {
            const ut = X * (N - 1.995), lt = D + 1.77, _t = D + 2.06 + 0.15 * Math.sin(D), Mt = [
              [lt, ut, O + 0.29],
              [lt, ut, L - 0.55],
              [_t, ut, L - 0.55],
              [_t, ut, O + 0.29]
            ];
            X < 0 && Mt.reverse(), Tt.panel(Mt[0], Mt[1], Mt[2], Mt[3], 9805210);
          }
        }
        const et = Math.min(X * (N - V), X * (N - 0.22)), ct = Math.max(X * (N - V), X * (N - 0.22));
        j.prism([[D, et], [D + 0.1, et], [D + 0.1, ct], [D, ct]], O, L, 0);
      }
      D += 3.1;
    }
    j.v.length && nt(`${g}_BALCONY_DIVIDERS`, j, g, 2.1, !1, !0);
  }, $t = [];
  for (const [g, w, O] of [["AFT", -130, -92], ["MID", -92, 75], ["FORE", 75, 81]]) {
    const L = Array.from({ length: 65 }, (N, V) => w + (O - w) * V / 64), $ = new G();
    for (const N of L)
      for (const [V, D] of [[13.5, -1], [13.5, 1], [20.4, 1], [20.4, -1]])
        $.v.push([N, D * bo(N, V), V]);
    for (let N = 0; N < L.length - 1; N++)
      for (let V = 0; V < 4; V++)
        $.f.push([N * 4 + V, N * 4 + (V + 1) % 4, (N + 1) * 4 + (V + 1) % 4, (N + 1) * 4 + V]), $.mi.push(0), $.smooth.push(!1);
    $.f.push([3, 2, 1, 0], Array.from({ length: 4 }, (N, V) => (L.length - 1) * 4 + V)), $.mi.push(0, 0), $.smooth.push(!1, !1);
    const j = nt(`BOAT_${g}`, $, "BOAT", 0, !1, !1, !0);
    $t.push({ name: j.name, mesh: j, minX: w, maxX: O });
  }
  {
    const g = M[-1].filter((L, $) => U[$] <= -130).map((L, $) => At.upper(U[$], 1)).map(([L, $, j]) => [L, $]), w = new G();
    for (const [L, $] of g) w.v.push([L, -$, 13.5], [L, $, 13.5], [L, $, 20.4], [L, -$, 20.4]);
    for (let L = 0; L < g.length - 1; L++)
      for (let $ = 0; $ < 4; $++)
        w.f.push([L * 4 + $, L * 4 + ($ + 1) % 4, (L + 1) * 4 + ($ + 1) % 4, (L + 1) * 4 + $]), w.mi.push(0), w.smooth.push(!1);
    g.length > 0 && (w.f.push([3, 2, 1, 0], [0, 1, 2, 3].map((L) => (g.length - 1) * 4 + L)), w.mi.push(0, 0), w.smooth.push(!1, !1));
    const O = nt("BOAT_AFT_ROOMS", w, "BOAT", 0, !1, !1, !0);
    $t.push({ name: O.name, mesh: O, minX: -162, maxX: -129.5 });
  }
  {
    const g = se.decks.find((O) => O.id === "BOAT"), w = new G();
    w.prism(gt(g), 13.5, 13.78, 0), w.mi.length > 1 && (w.mi[w.mi.length - 1] = 2), w.v = w.v.map(([O, L, $]) => [O, O > zt.x_start && O < zt.x_end ? L * (bo(O, $) - 0.12) / 18.3 : L, $]), nt("BOAT_DECK", w, "BOAT", 0, !1, !1, !0);
  }
  const St = eo.L6_closed, Wt = { ...J.L6, aft: St.bottom_aft, corner: St.corner }, lo = { ...J.L7, aft: St.top_aft, corner: St.corner };
  for (let g = 0; g < P.length; g++) {
    const w = P[g], O = w.z, L = w.id, $ = g + 1 < P.length ? P[g + 1].z : O;
    if (L !== "BOAT") {
      if (L === "L6")
        at("L6_DECK", gt(Wt), O, O + F, 0, "L6", 2, 0, !1, !0);
      else if (L === "L7")
        at("L7_DECK", gt(lo), O, O + F, 0, "L7", 2, 0, !1, !0);
      else {
        let j = gt(w);
        L === "L5" && (j = Ft(j, k.aft, !1)), at(`${L}_DECK`, j, O, O + F, 0, L, 2, 0, !1, !0);
      }
      if (L === "L1")
        Et(`${L}_SILL`, w, O + F, O + 0.7, 0, 0.25), Et(`${L}_ENCLOSED_GLAZING`, w, O + 0.7, $ - 0.55, 1, 0.25), Et(`${L}_HEADER`, w, $ - 0.55, $ - F, 0, 0.25), at(`${L}_OVERHANG_ROOF`, gt(w), $ - F, $, 0, L, void 0, 0, !1, !1), ht(L, w, O + 0.7, $ - 0.55);
      else if (L === "ROOF")
        ot(`${L}_WHITE_RAIL`, w, O + F);
      else if (L === "L2" || L === "L3" || L === "L4" || L === "L5")
        L === "L2" && at("L2_FORECASTLE_CONNECTOR", Ft(gt(w), 90, !0), 23.6, O, 0, L, void 0, 0, !1, !1), L === "L4" || L === "L5" ? (bt(L, Ft(gt(w, 2.1), k.aft, !1), O + F, $, !1, 2.1), Et(`${L}_BALUSTRADE`, w, O + F, O + F + 1.12, 1, 0.08, -1e9, k.aft), L === "L5" && (bt(`${L}_FORE`, Ft(gt(w, 2.1), k.aft, !0), dt, $, !1, 2.1), Et(`${L}_FORE_BALUSTRADE`, w, dt, dt + 1.12, 0, 0.08, k.aft, 1e9))) : (bt(L, gt(w, 2.1), O + F, $, !1, 2.1), Et(`${L}_BALUSTRADE`, w, O + F, O + F + 1.12, 1, 0.08)), Ct(L, w, O + F, $ - 0.1);
      else if (L === "L6") {
        const j = Y.black_stop_x;
        bt("L6_FORWARD", Ft(gt(w, 2.1), j, !0), O + F, $, !1, 2.1), Et(`${L}_FORWARD_BALUSTRADE`, w, O + F, O + F + 1.12, 1, 0.08, j), Ct(L, w, O + F, $ - 0.1, j);
      } else if (L === "L7") {
        const j = Y.L7_black_start_x, N = Y.black_stop_x;
        bt("L7_CLOSED", Ft(Ft(gt(w, 0.5), j, !0), N, !1), O + F, $, !0, 0.5), bt("L7_FORWARD", Ft(gt(w, 2.1), N, !0), O + F, $, !1, 2.1), Et(`${L}_FORWARD_BALUSTRADE`, w, O + F, O + F + 1.12, 1, 0.08, N), Ct(L, w, O + F, $ - 0.1, N);
      } else L === "L8" ? bt(L, gt(w, 0.65), O + F, $, !0, 0.65) : L === "L9" && (bt(L, gt(w, 1.5), O + F, $, !1, 1.5), ot(`${L}_WHITE_RAIL`, w, O + F));
    }
  }
  Lt.finish(t.group("superstructure"), "AMC_BALCONY_FASCIAS", 0, 0.49, 0.08), Tt.finish(t.group("superstructure"), "AMC_BALCONY_STANCHIONS", 1);
  {
    const [g, w] = Y.fore_join_x, O = J.L2.z - 0.05, L = J.L2.half_width, $ = Array.from({ length: 49 }, (N, V) => g + (w - g) * V / 48), j = new G();
    for (const N of $) {
      const [, V, D] = At.upper(N, 1), Q = D < 24.79 ? A0(N, D) : 0;
      j.v.push([N, -(V + Q), D], [N, V + Q, D], [N, L, O], [N, -L, O]);
    }
    for (let N = 0; N < $.length - 1; N++)
      for (let V = 0; V < 4; V++)
        j.f.push([4 * N + V, 4 * N + (V + 1) % 4, 4 * (N + 1) + (V + 1) % 4, 4 * (N + 1) + V]), j.mi.push(0), j.smooth.push(!1);
    j.f.push([3, 2, 1, 0], [0, 1, 2, 3].map((N) => 4 * ($.length - 1) + N)), j.mi.push(0, 0), j.smooth.push(!1, !1), nt("L1_FORE_JOIN", j, "L1", 0, !1, !1);
  }
  {
    const g = Ft(gt(Wt), St.front, !1), w = Ft(gt(lo), St.front, !1), O = (V, D = 160) => {
      const Q = V.map((et, ct) => Math.hypot(V[(ct + 1) % V.length][0] - et[0], V[(ct + 1) % V.length][1] - et[1])), K = [0];
      for (const et of Q) K.push(K[K.length - 1] + et);
      const X = K[K.length - 1];
      return Array.from({ length: D }, (et, ct) => {
        const it = X * ct / D;
        let ft = K.findIndex((lt, _t) => _t < V.length && K[_t + 1] > it);
        ft < 0 && (ft = V.length - 1);
        const wt = (it - K[ft]) / Math.max(1e-6, Q[ft]), xt = V[ft], ut = V[(ft + 1) % V.length];
        return [xt[0] + wt * (ut[0] - xt[0]), xt[1] + wt * (ut[1] - xt[1])];
      });
    }, L = O(g), $ = O(w), j = (V) => {
      const D = Math.max(0, (V - 39.88) / (St.top_z - 39.88));
      return L.map((Q, K) => [Q[0] + ($[K][0] - Q[0]) * D, Q[1] + ($[K][1] - Q[1]) * D]);
    };
    for (const [V, D, Q, K] of [["FORM_L6_GLASS", 39.88, 42.98, 3], ["FORM_L6_HEADER", 42.98, 43.2, 0]]) {
      const X = new G();
      X.loft([j(D).map(([et, ct]) => [et, ct, D]), j(Q).map(([et, ct]) => [et, ct, Q])], K, !0, !1), nt(V, X, "L6", 0, !1, !1);
    }
    const N = new G();
    for (const [V, D] of zo(gt(lo), -1e9, 4.3)) {
      for (const K of [0.38, 0.73, 1.1]) vt(N, [V[0], V[1], 43.48 + K], [D[0], D[1], 43.48 + K], 0.035);
      const Q = Math.max(1, Math.ceil(Math.hypot(D[0] - V[0], D[1] - V[1]) / 2));
      for (let K = 0; K < Q; K++) {
        const X = V[0] + K / Q * (D[0] - V[0]), et = V[1] + K / Q * (D[1] - V[1]);
        vt(N, [X, et, 43.48], [X, et, 43.48 + 1.1], 0.045);
      }
    }
    nt("FORM_L7_EDGE_RAIL", N, "L7", 0, !1, !1);
  }
  for (const [g, w, O] of [["N1", 14.7, 18.5], ["N2", 10.5, 12.7]]) {
    const L = new G();
    for (const j of [-0.035, 0.035])
      for (const [N, V] of [[w, -13], [w, 13], [O, 13], [O, -13]]) L.v.push([io(N) + j, V, N]);
    L.f.push([3, 2, 1, 0], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]), L.mi.push(3, 3, 3, 3, 3, 3), L.smooth.push(!1, !1, !1, !1, !1, !1), nt(`FORM_${g}_STERN_GLAZING`, L, g, 0, !1, !1);
    const $ = new G();
    for (let j = 0; j < 11; j++) {
      const N = -13 + j * 2.6;
      vt($, [io(w) - 0.07, N, w], [io(O) - 0.07, N, O], 0.04);
    }
    for (const j of [w, O]) vt($, [io(j) - 0.07, -13, j], [io(j) - 0.07, 13, j], 0.05);
    nt(`FORM_${g}_STERN_FRAMES`, $, g, 0, !1, !1);
  }
  const It = { id: "L7", z: J.L7.z, aft: Y.aft_house_start, front: Y.aft_house_front, half_width: 14.4, front_depth: 5, corner: 5 }, no = J.L7.z, Kt = J.L8.z, qt = J.L9.z;
  bt("AFT_HOUSE_L7", gt(It), no + F, Kt - F, !1, 0);
  const Xo = { ...It, aft: It.aft - 6, half_width: 15.8, front: It.front + 2 };
  at("AFT_HOUSE_L7_EAVE", gt(Xo), Kt - F, Kt, 0, "L7", void 0, 0, !1, !1);
  {
    const g = new G();
    for (const w of [It.aft - 4, It.aft + 9])
      for (const O of [-12.8, 12.8]) vt(g, [w, O, no + F], [w, O, Kt - F], 0.16);
    nt("AFT_CANOPY_COLUMNS", g, "L7", 0, !1, !1);
  }
  const No = { ...It, aft: It.aft + 5, front: It.front - 5, half_width: 13.6 };
  bt("AFT_HOUSE_L8", gt(No), Kt, qt - F, !1, 0), at("AFT_HOUSE_L8_ROOF", gt({ ...No, half_width: 14.4 }), qt - F, qt, 0, "L8", void 0, 0, !1, !1), ot("AFT_L8_WHITE_RAIL", Xo, Kt), ot("AFT_L9_WHITE_RAIL", { ...No, half_width: 14.4 }, qt, -1e9, 1e9, [-44, -42]);
  const _o = Y.funnel_platform, po = { id: "LOCAL_L9", z: qt, aft: _o.aft, front: _o.front, half_width: _o.half_width, front_depth: _o.front_depth, corner: _o.corner }, Ht = Ut.funnel;
  bt("FUNNEL_PLATFORM_HOUSE", gt(po), qt, Ht.base - F, !1, 0);
  const Zo = { ...po, half_width: po.half_width + 0.8, aft: po.aft - 0.8, front: po.front + 0.8 };
  at("FUNNEL_PLATFORM_ROOF", gt(Zo), Ht.base - F, Ht.base, 0, "LOCAL_L9", void 0, 0, !1, !1), ot("FUNNEL_PLATFORM_WHITE_RAIL", Zo, Ht.base);
  const jt = J[k.floor].z, Ro = { id: "BRIDGE", z: jt, aft: k.aft, front: k.front, half_width: k.half_width, front_depth: k.front_depth, corner: k.corner };
  at("BRIDGE_WING_FLOOR", gt(Ro), jt, jt + 0.36, 0, "L4", void 0, 0, !1, !1);
  {
    const g = gt(Ro, 0.65), w = gt(Ro), O = g.length, L = new G();
    L.loft([g.map(([j, N]) => [j, N, jt + 0.36]), w.map(([j, N]) => [j, N, dt - 0.45])], 1, !0, !1), nt("BRIDGE_GLAZING", L, "L4", 0, !1, !1), at("BRIDGE_EAVE", gt({ ...Ro, front: k.front + 0.55, half_width: k.half_width + 0.45 }), dt - 0.45, dt, 0, "L4", void 0, 0, !1, !1);
    const $ = new G();
    for (let j = 0; j < O; j++) {
      const N = (j + 1) % O, V = Math.hypot(g[N][0] - g[j][0], g[N][1] - g[j][1]);
      if (V < 0.2) continue;
      const D = Math.min(0.12 / V, 0.4), Q = g[j], K = [Q[0] + D * (g[N][0] - Q[0]), Q[1] + D * (g[N][1] - Q[1])], X = w[j], et = [X[0] + D * (w[N][0] - X[0]), X[1] + D * (w[N][1] - X[1])], ct = $.v.length;
      for (const [it, ft] of [[jt + 0.36, [Q, K]], [dt - 0.45, [X, et]]]) {
        const wt = ft[1][0] - ft[0][0], xt = ft[1][1] - ft[0][1], ut = Math.hypot(wt, xt) || 1;
        for (const lt of [0.025, 0.14])
          for (const [_t, Mt] of ft) $.v.push([_t + xt / ut * lt, Mt - wt / ut * lt, it]);
      }
      for (const it of [[0, 1, 5, 4], [2, 6, 7, 3], [0, 4, 6, 2], [1, 3, 7, 5], [0, 2, 3, 1], [4, 5, 7, 6]])
        $.f.push(it.map((ft) => ct + ft)), $.mi.push(0), $.smooth.push(!1);
    }
    nt("BRIDGE_MULLIONS", $, "L4", 0, !1, !1);
  }
  const uo = new Po();
  for (const g of [-1, 1]) {
    for (const w of [106, 111.6, 117.2, 122.8])
      uo.pipe([w, g * 19.68, jt - 2.02], [w, g * 22.87, jt - 0.03], 0.14, 14278363), uo.box([w, g * 21.3, jt - 0.12], [0.3, 3.18, 0.24], 11188409);
    uo.box([114.4, g * 22.77, jt - 0.21], [18.9, 0.18, 0.3], 15198437), uo.box([122.37, g * 23.09, jt + 0.46], [0.64, 0.24, 0.28], g > 0 ? 13120816 : 1472858);
  }
  uo.finish(t.group("superstructure"), "AMC_WING_BRACKETS");
  {
    const g = Array.from({ length: 64 }, (Q, K) => [
      Ht.x + Ht.half_length * Math.cos(K * pt / 64),
      Ht.half_width * Math.sin(K * pt / 64)
    ]), w = g.map(([Q, K]) => [Ht.x + (Q - Ht.x) * 0.9, K * 0.87]), O = new G();
    O.loft([g.map(([Q, K]) => [Q, K, Ht.base]), w.map(([Q, K]) => [Q, K, Ht.shoulder])], 0, !0, !0);
    const L = jo(O.v, O.f), $ = [], j = [], N = [];
    for (const Q of L) {
      let K = 0;
      for (const Rt of Q) K += O.v[Rt][1];
      K /= Q.length;
      const X = O.v[Q[0]], et = O.v[Q[1]], ct = O.v[Q[2]], it = [et[0] - X[0], et[1] - X[1], et[2] - X[2]], ft = [ct[0] - X[0], ct[1] - X[1], ct[2] - X[2]], wt = it[1] * ft[2] - it[2] * ft[1], xt = it[2] * ft[0] - it[0] * ft[2], ut = it[0] * ft[1] - it[1] * ft[0], lt = Math.hypot(wt, xt, ut) || 1, _t = Math.abs(xt / lt), Mt = Math.abs(ut / lt);
      $.push(_t > 0.4 ? 1 : 0), N.push(Mt < 0.2), j.push(
        Q.map((Rt) => {
          const Nt = (O.v[Rt][0] + 67) / 12;
          return [K > 0 ? 1 - Nt : Nt, (O.v[Rt][2] - 55.3) / 12.3];
        })
      );
    }
    const V = Ko(O.v, L, { smooth: N, matIndices: $, uvs: j }), D = new W.Mesh(V, [t.mats.G03_WHITE, s]);
    D.name = "AMC_G03_FUNNEL_CASING", D.castShadow = !0, D.receiveShadow = !0, t.group("superstructure").add(D);
  }
  const To = Yo(1024, 384, (g, w, O) => {
    g.clearRect(0, 0, w, O), g.fillStyle = "#182026", g.textAlign = "center", g.textBaseline = "middle", g.font = '700 84px "PingFang SC","STHeiti","Arial Unicode MS",sans-serif', g.fillText("爱达·魔都号", w / 2, 76), g.font = '600 52px "Arial","Helvetica Neue",sans-serif', g.fillText("ADORA MAGIC CITY", w / 2, 195), g.font = '600 40px "Arial","Helvetica Neue",sans-serif', g.fillText("SHANGHAI", w / 2, 300);
  });
  To && t.extraTextures.push(To);
  const R0 = new W.MeshStandardMaterial({
    name: "AMC_STERN_LABEL.mat",
    color: 16777215,
    transparent: !0,
    alphaTest: 0.2,
    roughness: 0.5,
    polygonOffset: !0,
    polygonOffsetFactor: -2,
    side: W.DoubleSide,
    ...To ? { map: To } : { opacity: 0 }
  }), Oo = new W.Mesh(new W.PlaneGeometry(11.5, 4.4), R0);
  Oo.name = "AMC_LABEL_STERN_GROUP";
  const Jo = 9.55, T0 = io(Jo) - 0.06;
  Oo.position.set(T0, 0, Jo);
  const Qo = new W.Vector3(-1, 0, eo.aft_plane.dx_dz).normalize(), ko = new W.Vector3(0, -1, 0), O0 = new W.Vector3().crossVectors(Qo, ko).normalize();
  return Oo.quaternion.setFromRotationMatrix(new W.Matrix4().makeBasis(ko, O0, Qo)), t.group("hull").add(Oo), { hullMesh: B, boatWalls: $t, surfaceMeshes: d };
}
const pe = { length: 13.35, beam: 6.4, height: 7.2, keel_z: 11.7, stations: [[-6.675, 0.58, 0.55, 1.65, 3.32], [-6.1, 0.82, 0.22, 1.68, 3.88], [-4.9, 0.97, 0.06, 1.7, 4.02], [-3, 1, 0, 1.7, 4.05], [0, 1, 0, 1.7, 4.05], [2.6, 0.97, 0.08, 1.72, 4.02], [4.4, 0.82, 0.3, 1.82, 3.78], [5.7, 0.49, 0.65, 1.97, 3.13], [6.5, 0.16, 1.17, 2.12, 2.42], [6.675, 0.025, 1.83, 2.17, 2.21]], door_centers_x: [-3, 1.2], door_width: 1.65, lifting_x: [-4.5, 4.3], station_reference_height: 4.05, minimum_side_clearance: 0.25, support_inboard_fraction: 0.42 }, ue = { root_y: 17.7, cable_radius: 0.027 }, me = [{ id: "B01", x: 65, variant: "FORE", heading: "+X", host: "AMC-G03-BOAT_DECK", roof: "AMC-G03-L1_DECK" }, { id: "B02", x: 49, variant: "STANDARD", heading: "+X", host: "AMC-G03-BOAT_DECK", roof: "AMC-G03-L1_DECK" }, { id: "B03", x: 33, variant: "STANDARD", heading: "+X", host: "AMC-G03-BOAT_DECK", roof: "AMC-G03-L1_DECK" }, { id: "B04", x: 3, variant: "STANDARD", heading: "+X", host: "AMC-G03-BOAT_DECK", roof: "AMC-G03-L1_DECK" }, { id: "B05", x: -13, variant: "STANDARD", heading: "+X", host: "AMC-G03-BOAT_DECK", roof: "AMC-G03-L1_DECK" }, { id: "B06", x: -29, variant: "STANDARD", heading: "+X", host: "AMC-G03-BOAT_DECK", roof: "AMC-G03-L1_DECK" }, { id: "B07", x: -45, variant: "STANDARD", heading: "+X", host: "AMC-G03-BOAT_DECK", roof: "AMC-G03-L1_DECK" }, { id: "B08", x: -61, variant: "STANDARD", heading: "+X", host: "AMC-G03-BOAT_DECK", roof: "AMC-G03-L1_DECK" }, { id: "B09", x: -77, variant: "STANDARD", heading: "+X", host: "AMC-G03-BOAT_DECK", roof: "AMC-G03-L1_DECK" }, { id: "B10", x: -93, variant: "AFT", heading: "+X", host: "AMC-G03-BOAT_DECK", roof: "AMC-G03-L1_DECK" }], Me = { x: 17, length: 6.2, beam: 2.4, keel_z: 15.3 }, Ao = {
  boat: pe,
  davit: ue,
  slots: me,
  rescue: Me
};
function Co(t, c, o, f, l, s = Go.geometry.corner_segments) {
  const d = [];
  for (const [A, i, _] of [
    [t + o / 2 - l, c + f / 2 - l, 0],
    [t - o / 2 + l, c + f / 2 - l, 90],
    [t - o / 2 + l, c - f / 2 + l, 180],
    [t + o / 2 - l, c - f / 2 + l, 270]
  ])
    for (let m = 0; m <= s; m++) {
      const h = W.MathUtils.degToRad(_ + m * 90 / s);
      d.push([A + l * Math.cos(h), i + l * Math.sin(h)]);
    }
  return d;
}
function Bo(t, c, o, f) {
  const l = o.length, s = t.length;
  t.push(...o, ...f), c.push(Array.from({ length: l }, (d, A) => s + l - 1 - A)), c.push(Array.from({ length: l }, (d, A) => s + l + A));
  for (let d = 0; d < l; d++) c.push([s + d, s + (d + 1) % l, s + l + (d + 1) % l, s + l + d]);
}
function ge(t, c) {
  const o = [c.hullMesh, ...c.boatWalls.map((x) => x.mesh)], f = new Map(o.map((x) => [x.name, M0(x)])), l = /* @__PURE__ */ new Map();
  for (const x of o) {
    x.geometry.computeBoundingBox();
    const S = x.geometry.boundingBox;
    l.set(x.name, [S.min.x, S.max.x]);
  }
  const s = [];
  for (const x of Go.window_rows) {
    const S = [];
    if ("centers" in x && x.centers) S.push(...x.centers);
    else if ("range" in x && x.range && x.pitch)
      for (let q = x.range[0]; q <= x.range[1] + 1e-6; q += x.pitch) S.push(q);
    for (const q of S) s.push([x.id, q, x.z, x.width, x.height, x.radius, !1]);
  }
  const d = [
    ...Ao.slots.flatMap((x) => Ao.boat.lifting_x.map((S) => x.x + S)),
    Ao.rescue.x - 2,
    Ao.rescue.x + 2
  ], A = Go.vents;
  for (let x = A.range[0]; x <= A.range[1] + 1e-6; x += A.pitch)
    for (const S of A.z_levels)
      S < 13.5 && d.some((q) => Math.abs(x - q) < A.width / 2 + 0.35) || s.push(["GRILLE", x, S, A.width, A.height, 0.13, !0]);
  const i = /* @__PURE__ */ new Map(), _ = /* @__PURE__ */ new Map(), m = /* @__PURE__ */ new Map([
    [-1, new G()],
    [1, new G()]
  ]), h = (x, S) => {
    let q = x.get(S);
    return q || (q = new G(), x.set(S, q)), q;
  };
  for (const x of [-1, 1]) {
    const S = new W.Vector3(0, -x, 0);
    for (const [q, Z, H, I, y, e, a] of s) {
      let u;
      if (H + y / 2 < 13.5 || Z > 81 ? u = c.hullMesh : u = c.boatWalls.find((rt) => {
        const [nt, at] = l.get(rt.name);
        return Z >= nt && Z <= at;
      })?.mesh, !u) continue;
      const r = f.get(u.name), M = (st, rt) => r.raycast(new W.Vector3(st, x * 40, rt), S, 40);
      if (!M(Z, H)) continue;
      const n = t.tier === "high" ? 3 : t.tier === "medium" ? 2 : 1, p = Co(Z, H, I, y, e, n), R = Co(Z, H, I + 0.14, y + 0.14, e + 0.07, n), T = p.map(([st, rt]) => M(st, rt)), v = R.map(([st, rt]) => M(st, rt));
      if (T.some((st) => !st) || v.some((st) => !st)) continue;
      const z = T, E = v, B = (st, rt) => [st.x, st.y + x * rt, st.z], P = h(i, `${q}_${x}`), J = P.v.length;
      P.v.push(...z.map((st) => B(st, 0.016)));
      const F = z.map((st, rt) => J + rt);
      for (P.f.push(x === 1 ? F.reverse() : F); P.mi.length < P.f.length; )
        P.mi.push(0), P.smooth.push(!1);
      const Y = h(_, `${q}_${x}`), k = p.length, dt = Y.v.length;
      for (const [st, rt] of [
        [E, 0.05],
        [z, 0.016],
        [E, -0.013]
      ])
        for (const nt of st) Y.v.push(B(nt, rt));
      for (let st = 0; st < k; st++) {
        const rt = (st + 1) % k;
        for (const nt of [
          [st, rt, k + rt, k + st],
          [st, 2 * k + st, 2 * k + rt, rt]
        ])
          Y.f.push((x === 1 ? nt.reverse() : nt).map((at) => dt + at)), Y.mi.push(0), Y.smooth.push(!1);
      }
      if (a) {
        const st = m.get(x);
        for (let rt = Z - I / 2 + 0.16; rt < Z + I / 2 - 0.1; rt += A.bar_pitch) {
          const nt = [M(rt - 0.035, H - y / 2 + 0.12), M(rt + 0.035, H - y / 2 + 0.12), M(rt + 0.035, H + y / 2 - 0.12), M(rt - 0.035, H + y / 2 - 0.12)];
          if (nt.every(Boolean)) {
            const at = nt;
            for (Bo(st.v, st.f, at.map((yt) => B(yt, 0.035)), at.map((yt) => B(yt, -0.01))); st.mi.length < st.f.length; )
              st.mi.push(0), st.smooth.push(!1);
          }
        }
      }
      if (q.includes("GALLERY")) {
        const st = m.get(x), rt = H - y / 2, nt = [];
        for (const at of [0.4, 0.78, 1.1]) nt.push([Z - I / 2 + 0.08, rt + at, I - 0.16, 0.055]);
        for (let at = 0; at < 8; at++) nt.push([Z - I / 2 + 0.12 + at * (I - 0.24) / 7, rt + 0.12, 0.055, 1.02]);
        for (const [at, yt, bt, Et] of nt) {
          const vt = [M(at, yt), M(at + bt, yt), M(at + bt, yt + Et), M(at, yt + Et)];
          if (vt.every(Boolean)) {
            const ot = vt;
            for (Bo(st.v, st.f, ot.map((ht) => B(ht, 0.03)), ot.map((ht) => B(ht, -0.01))); st.mi.length < st.f.length; )
              st.mi.push(0), st.smooth.push(!1);
          }
        }
      }
    }
  }
  const b = f.get(c.hullMesh.name), C = h(i, "TRANSOM_0"), U = h(_, "TRANSOM_0");
  for (const x of [5, 9])
    for (const S of [-11, -7, -3, 3, 7, 11]) {
      const q = (n, p) => b.raycast(new W.Vector3(-180, n, p), new W.Vector3(1, 0, 0), 40), Z = Co(S, x, 2, 1.1, 0.22), H = Co(S, x, 2.14, 1.24, 0.29), I = Z.map(([n, p]) => q(n, p)), y = H.map(([n, p]) => q(n, p));
      if (I.some((n) => !n) || y.some((n) => !n)) continue;
      const e = I, a = y, u = (n, p) => [n.x - p, n.y, n.z];
      for (Bo(C.v, C.f, e.map((n) => u(n, 0.012)), e.map((n) => u(n, -0.02))); C.mi.length < C.f.length; )
        C.mi.push(0), C.smooth.push(!1);
      const r = Z.length, M = U.v.length;
      for (const [n, p] of [[a, 0.04], [e, 0.04], [a, -0.02], [e, -0.02]])
        for (const R of n) U.v.push(u(R, p));
      for (let n = 0; n < r; n++) {
        const p = (n + 1) % r;
        for (const R of [[n, p, r + p, r + n], [2 * r + n, 3 * r + n, 3 * r + p, 2 * r + p], [n, 2 * r + n, 2 * r + p, p], [r + n, r + p, 3 * r + p, 3 * r + n]])
          U.f.push(R.map((T) => M + T)), U.mi.push(0), U.smooth.push(!1);
      }
    }
  for (const [x, S] of i.entries())
    S.v.length && t.emit(S, `AMC_G04_${x}_GLAZING`, [t.boatMats.GLASS], "hull");
  for (const [x, S] of _.entries())
    S.v.length && t.emit(S, `AMC_G04_${x}_FRAMES`, [t.mats.G03_WHITE], "hull");
  for (const [x, S] of m.entries())
    S.v.length && t.emit(S, `AMC_G04_VERTICAL_GRILLES_${x}`, [t.mats.G03_WHITE], "hull");
  return f.get(c.hullMesh.name);
}
const so = Ao, yo = so.boat.stations, Do = yo.map((t) => t[0]), Ae = wo(Do, yo.map((t) => t[1])), be = wo(Do, yo.map((t) => t[2])), xe = wo(Do, yo.map((t) => t[3])), we = wo(Do, yo.map((t) => t[4]));
function to(t) {
  return [Ae(t), be(t), xe(t), we(t)];
}
function b0(t, c) {
  const [o, , f, l] = to(t), s = Math.max(1e-4, l - f);
  return so.boat.beam / 2 * o * 0.97 * Math.sqrt(Math.max(0, 1 - Math.abs((c - f) / s) ** 5));
}
function a0(t, c, o) {
  const f = (I, y, e, a) => {
    const u = [];
    for (let r = 0; r < I.length; r++) {
      const M = I[r], n = I[(r + 1) % I.length], p = a ? M[y] >= e : M[y] <= e, R = a ? n[y] >= e : n[y] <= e;
      if (p && u.push(M), p !== R) {
        const T = (e - M[y]) / (n[y] - M[y]);
        u.push([M[0] + T * (n[0] - M[0]), M[1] + T * (n[1] - M[1])]);
      }
    }
    return u;
  }, l = [], s = [], d = /* @__PURE__ */ new Map(), A = /* @__PURE__ */ new Map(), i = (I) => {
    const y = `${Math.round(I[0] * 1e6)},${Math.round(I[1] * 1e6)}`;
    let e = d.get(y);
    return e === void 0 && (e = l.length, l.push(I), d.set(y, e)), e;
  }, _ = Math.min(...t.map((I) => I[0])), m = Math.max(...t.map((I) => I[0])), h = Math.min(...t.map((I) => I[1])), b = Math.max(...t.map((I) => I[1])), C = Math.max(1, Math.ceil((m - _) / o)), U = Math.max(1, Math.ceil((b - h) / o));
  for (let I = 0; I < C; I++)
    for (let y = 0; y < U; y++) {
      let e = t.slice();
      for (const [r, M, n] of [
        [0, _ + (m - _) * I / C, !0],
        [0, _ + (m - _) * (I + 1) / C, !1],
        [1, h + (b - h) * y / U, !0],
        [1, h + (b - h) * (y + 1) / U, !1]
      ])
        e.length && (e = f(e, r, M, n));
      const a = [];
      for (const r of e) {
        const M = i(r);
        (!a.length || M !== a[a.length - 1]) && a.push(M);
      }
      if (a.length > 1 && a[0] === a[a.length - 1] && a.pop(), a.length < 3) continue;
      let u = 0;
      for (let r = 0; r < a.length; r++) {
        const M = l[a[r]], n = l[a[(r + 1) % a.length]];
        u += M[0] * n[1] - n[0] * M[1];
      }
      if (!(Math.abs(u) < 1e-8)) {
        s.push(a);
        for (let r = 0; r < a.length; r++) {
          const M = a[r], n = a[(r + 1) % a.length], p = M < n ? `${M}|${n}` : `${n}|${M}`;
          A.set(p, (A.get(p) ?? 0) + 1);
        }
      }
    }
  const x = [...new Set(s.flat())].sort((I, y) => I - y), S = new Map(x.map((I, y) => [I, y])), q = x.length, Z = so.boat.height / so.boat.station_reference_height, H = new G();
  for (const I of [0.035, 0.07])
    for (const y of x) {
      const [e, a] = l[y];
      H.v.push([e, c * (b0(e, a) + I), a * Z]);
    }
  for (const I of s)
    H.f.push(I.map((y) => S.get(y)).reverse()), H.f.push(I.map((y) => q + S.get(y))), H.mi.push(0, 0), H.smooth.push(!0, !0);
  for (const [I, y] of A.entries()) {
    if (y !== 1) continue;
    const [e, a] = I.split("|").map(Number);
    H.f.push([S.get(e), S.get(a), q + S.get(a), q + S.get(e)]), H.mi.push(0), H.smooth.push(!0);
  }
  return H.buildGeometry();
}
function ye(t) {
  const [c, o, f, l] = t.tier === "high" ? [28, 13, 0.32, 3] : t.tier === "medium" ? [22, 10, 0.42, 2] : [16, 7, 0.54, 2], s = so.boat, d = s.length, A = s.beam / 2, i = s.height / s.station_reference_height, _ = Array.from({ length: c }, (E, B) => -d / 2 + d * B / (c - 1)), m = new G(), h = new G(), b = [], C = [];
  for (const E of _) {
    const [B, P, J, F] = to(E);
    b.push(
      Array.from({ length: o + 1 }, (Y, k) => [
        E,
        A * B * Math.cos(Math.PI * k / o),
        (J - (J - P) * Math.max(0, Math.sin(Math.PI * k / o)) ** 0.7) * i
      ])
    ), C.push(
      Array.from({ length: o + 1 }, (Y, k) => [
        E,
        A * B * 0.97 * Math.cos(Math.PI * k / o),
        (J + (F - J) * Math.max(0, Math.sin(Math.PI * k / o)) ** 0.4) * i
      ])
    );
  }
  m.loft(b, 0, !0, !0), h.loft(C, 0, !0, !0);
  const U = new G();
  for (const E of [-1, 1]) {
    const B = _.map((P) => {
      const [J, , F] = to(P);
      return Array.from({ length: 6 }, (Y, k) => [P, E * A * J + 0.065 * Math.cos(k * Math.PI / 3), (F + 0.065 * Math.sin(k * Math.PI / 3)) * i]);
    });
    U.loft(B, 0, !0, !0);
  }
  const x = new G();
  x.box([(-d / 2 - 0.055 + -d / 2 - 0.012) / 2, 0, 0.94 * i], [0.043, 2.44, 0.2 * i], 0);
  const S = new G();
  for (const E of [-1, 1]) {
    for (const P of s.door_centers_x) {
      const J = E * (b0(P + 0.55, 2.7) + 0.1);
      S.rod([P + 0.55, J, 2.6 * i], [P + 0.55, J, 2.85 * i], 0.045, 0, void 0, 6);
    }
    const B = t.tier === "high" ? 15 : 0;
    for (let P = 0; P < B; P++) {
      const J = -5.7 + P * 0.73, F = Array.from({ length: l + 1 }, (Y, k) => {
        const dt = J + k * 0.68 / l, [st, , rt] = to(dt);
        return [dt, E * (A * st + 0.035), (rt - 0.07 - 0.23 * Math.sin(Math.PI * k / l)) * i];
      });
      for (let Y = 0; Y < F.length - 1; Y++) S.rod(F[Y], F[Y + 1], 0.022, 0, void 0, 5);
    }
  }
  for (const E of s.lifting_x) {
    const [, , , B] = to(E);
    S.box([E, 0, (B + 0.015) * i], [0.32, 0.36, 0.21 * i], 0);
  }
  const q = [
    { name: "HULL", geo: m.buildGeometry(), mat: t.boatMats.WHITE },
    { name: "CANOPY", geo: h.buildGeometry(), mat: t.boatMats.ORANGE },
    { name: "RUB_RAIL", geo: U.buildGeometry(), mat: t.boatMats.RUBBER },
    { name: "FWD_WIN", geo: x.buildGeometry(), mat: t.boatMats.GLASS },
    { name: "METAL", geo: S.buildGeometry(), mat: t.boatMats.METAL }
  ];
  for (const E of [-1, 1]) {
    const B = E > 0 ? "P" : "S", P = s.door_width / 2;
    for (let F = 0; F < s.door_centers_x.length; F++) {
      const Y = s.door_centers_x[F], k = [[Y - P, 1.91], [Y + P, 1.91], [Y + P, 3.65], [Y + P - 0.13, 3.79], [Y - P + 0.13, 3.79], [Y - P, 3.65]];
      q.push({ name: `${B}_DOOR_${F}`, geo: a0(k, E, f), mat: t.boatMats.DOOR });
    }
    const J = [[3.35, 3.28], [3.45, 3.69], [3.8, 3.79], [4.28, 3.67], [4.78, 3.38], [5.22, 2.97], [5, 2.87], [4.32, 2.97], [3.65, 3.13]];
    q.push({ name: `${B}_WINDSCREEN`, geo: a0(J, E, f), mat: t.boatMats.GLASS });
  }
  const Z = m.v.filter((E) => E[1] <= 0), H = [], I = new G(), y = new G(), e = t.group("boats"), a = new Po();
  for (const E of so.slots) {
    let B = 18.6;
    for (const [P, J, F] of Z) {
      const Y = bo(E.x + P, s.keel_z + F) - J;
      Y > B && (B = Y);
    }
    B += s.minimum_side_clearance;
    for (const P of [-1, 1]) {
      H.push(new W.Matrix4().makeTranslation(E.x, P * B, s.keel_z));
      const J = so.davit, F = J.root_y, Y = B - F;
      for (const k of s.lifting_x) {
        const dt = E.x + k;
        I.box([dt, P * (F + Y / 2 - 0.74), 20.1], [0.6, Math.abs(Y + 1.92), 0.6], 0), a.box([dt, P * (F - 0.9), 19.42], [0.69, 0.87, 1.38], 11779517), a.pipe([dt, P * (F - 1.05), 18.68], [dt, P * (B - 0.21), 19.53], 0.11, 12898768), a.pipe([dt - 0.26, P * B, 19.43], [dt + 0.26, P * B, 19.43], 0.205, 6845818, 10), a.box([dt, P * B, 19.12], [0.33, 0.25, 0.35], 4544864), I.rod([dt, P * (F - 1.5), 19.6], [dt, P * (F + Y), 19.4], 0.2, 0, void 0, 4), I.box([dt, P * (F + Y + 0.03), 19.55], [0.44, 0.37, 0.5], 0);
        const [, , , st] = to(k), rt = s.keel_z + (st + 0.12) * i;
        for (const ht of [-0.075, 0.075]) y.rod([dt + ht, P * (F + Y), 19.5], [dt + ht, P * (F + Y), rt], J.cable_radius, 0, void 0, 6);
        const [, nt, at] = to(k), yt = -3.2 * s.support_inboard_fraction, bt = B + yt, [Et] = to(k), vt = at - (at - nt) * Math.max(0, 1 - (yt / (A * Et)) ** 2) ** 0.35, ot = s.keel_z + vt * i - 0.07;
        for (const ht of [10.2, 12.55]) {
          const Lt = bo(dt, ht);
          I.rod([dt, P * (Lt - 0.06), ht], [dt, P * bt, ot], ht === 10.2 ? 0.2 : 0.13, 0, void 0, 4);
        }
        I.box([dt, P * bt, ot + 0.065], [0.68, 0.6, 0.13], 0);
      }
    }
  }
  a.finish(e, "AMC_LAUNCH_CRADLES", 1);
  for (const E of q) {
    const B = Io(`AMC_G04_BOATS_${E.name}`, E.geo, E.mat, H);
    e.add(B);
  }
  t.emit(I, "AMC_G04_DAVITS_AND_SUPPORTS", [t.boatMats.WHITE], "boats"), t.emit(y, "AMC_G04_DAVIT_CABLES", [t.boatMats.METAL], "boats");
  const u = so.rescue, r = u.length / 2, M = u.beam / 2, n = 48, p = Array.from({ length: n }, (E, B) => [r * Math.cos(B * pt / n), M * Math.sin(B * pt / n)]), R = new G();
  R.loft(
    [
      [0.76, 0],
      [1, 0.8],
      [0.84, 0.8],
      [0.65, 0.28]
    ].map(([E, B]) => p.map(([P, J]) => [P * E, J * E, B])),
    0,
    !0,
    !0
  );
  const T = new G();
  for (const E of [-1.4, 0, 1.4]) T.box([E, 0, 0.62], [0.5, 1.66, 0.18], 0);
  T.box([0, -0.1, 1.03], [0.7, 0.8, 0.64], 0);
  for (const E of [-0.6, 0.6]) T.rod([-1, E, 0.65], [-1, E, 2.35], 0.06);
  T.rod([-1, -0.6, 2.35], [-1, 0.6, 2.35], 0.06), T.mi = T.mi.map(() => 0);
  const v = [
    new W.Matrix4().makeTranslation(u.x, 21, u.keel_z),
    new W.Matrix4().makeTranslation(u.x, -21, u.keel_z)
  ];
  e.add(Io("AMC_G04_RESCUE_HULL", R.buildGeometry(), t.boatMats.ORANGE, v)), e.add(Io("AMC_G04_RESCUE_SEATS", T.buildGeometry(), t.boatMats.WHITE, v));
  const z = new G();
  for (const E of [-1, 1]) {
    const B = E * 21, P = u.keel_z;
    for (const J of [-2, 2]) {
      const F = Math.min(E * -5, E * 0.22), Y = Math.max(E * -5, E * 0.22);
      z.box([u.x + J, B + (F + Y) / 2, P + 4.9], [0.44, Y - F, 0.4], 0), z.rod([u.x + J, B, P + 4.7], [u.x + J, B, P + 1.25], 0.025, 0, void 0, 6);
      for (const k of [-0.9, 0.9]) z.rod([u.x + J, B, P + 1.25], [u.x + J, B + k, P + 0.8], 0.025, 0, void 0, 6);
      for (const k of [10.2, 12.5]) {
        const dt = E * (bo(u.x + J, k) - 21 - 0.06);
        z.rod([u.x + J, B + dt, k], [u.x + J, B, P - 0.04], 0.14, 0, void 0, 4);
      }
    }
  }
  t.emit(z, "AMC_G04_RESCUE_DAVIT", [t.boatMats.WHITE], "boats");
}
const Re = { center_x: -61, bottom: 67.5, top: 77, rx: 9.36, ry: 5.22, rings: 18, posts: 28, band_height: 0.16, band_depth: 0.16, post_radius: 0.07, pipes: [[-65, -2.15, 1.28, 76.5], [-60.8, -2, 1.45, 76.8], [-56.4, -1.5, 1.2, 76.25], [-64, 2.05, 1.1, 76.15], [-59.1, 2.1, 1.25, 76.6]] }, Te = { base: [77, 0, 54.88], lower_half_length: 3.2, lower_half_width: 2.5, rake: -0.21, frame_height: 18, whip_height: 29.3, platforms: [[7, 4.6, 3.2], [12, 4, 3], [18, 3, 5.2], [23.4, 1.7, 2.2]], radars: [[8, 5.5, 5.3], [14, 5.2, 7], [19, 2.2, 8.5]] }, Oe = [{ id: "AFT_S", anchor: [-105, -11.2, 50.8], radius: 2.65, stem: 2.2, host: "AMC_G03_AFT_HOUSE_L8_ROOF", placement: "PHOTO_LED" }, { id: "AFT_P", anchor: [-91, 10.8, 50.8], radius: 2.65, stem: 2.2, host: "AMC_G03_AFT_HOUSE_L8_ROOF", placement: "BACKSIDE_APPROXIMATION" }, { id: "MID_S", anchor: [11, -14.5, 47], radius: 2.8, stem: 4.3, host: "AMC_G03_L7_CLOSED_HEADER_MID", placement: "PHOTO_LED" }, { id: "MID_P", anchor: [14, 14.5, 47], radius: 2.8, stem: 4.3, host: "AMC_G03_L7_CLOSED_HEADER_MID", placement: "BACKSIDE_APPROXIMATION" }, { id: "FORE_S", anchor: [51.5, -9.6, 54.88], radius: 3.2, stem: 1.8, host: "AMC_G03_ROOF_DECK", placement: "PHOTO_LED" }, { id: "FORE_P", anchor: [60, 9.6, 54.88], radius: 2.65, stem: 1.8, host: "AMC_G03_ROOF_DECK", placement: "PHOTO_LED" }], Ee = [[95, -10, 54.88, 5.3], [95, 10, 54.88, 5.3], [59, 0, 54.88, 8.3]], Le = { center: [64, 0, 54.88], size: [12, 9, 2.2] }, x0 = {
  funnel: Re,
  mast: Te,
  radomes: Oe,
  auxiliary_masts: Ee,
  equipment_house: Le
}, mo = x0;
function Ce(t, c, o, f, l, s) {
  const d = [[c - l, o - s], [c + l, o - s], [c + l, o + s], [c - l, o + s]];
  for (let A = 0; A < 4; A++) {
    const i = d[A], _ = d[(A + 1) % 4];
    for (const h of [0.4, 0.78, 1.1]) t.rod([i[0], i[1], f + h], [_[0], _[1], f + h], 0.035, 0, void 0, 6);
    const m = Math.max(1, Math.ceil(Math.hypot(_[0] - i[0], _[1] - i[1]) / 1.5));
    for (let h = 0; h < m; h++) {
      const b = h / m, C = i[0] + b * (_[0] - i[0]), U = i[1] + b * (_[1] - i[1]);
      t.rod([C, U, f], [C, U, f + 1.1], 0.045, 0, void 0, 8);
    }
  }
}
function ve(t) {
  const c = [], o = mo.funnel, f = o.center_x, l = o.bottom, s = o.top, d = o.rx, A = o.ry, i = new G();
  for (let p = 0; p < o.rings; p++) {
    const R = l + (s - l - o.band_height) * p / (o.rings - 1);
    i.ring([f, 0], d, A, R, R + o.band_height, o.band_depth, 1, 64);
  }
  t.emit(i, "AMC_G04_TOP_FUNNEL_HORIZONTAL_GRILLE", t.topMats, "top_equipment");
  const _ = new G();
  for (let p = 0; p < o.posts; p++) {
    const R = p * pt / o.posts, T = f + (d - 0.12) * Math.cos(R), v = (A - 0.12) * Math.sin(R);
    _.rod([T, v, l], [T, v, s], o.post_radius, 1, void 0, 8);
  }
  for (const p of [l + 0.15, s - 0.25])
    for (const R of [f - 4, f, f + 4]) {
      const T = (A - 0.3) * Math.sqrt(Math.max(0, 1 - ((R - f) / d) ** 2));
      _.rod([R, -T, p], [R, T, p], 0.085, 1);
    }
  t.emit(_, "AMC_G04_TOP_FUNNEL_VERTICAL_FRAME", t.topMats, "top_equipment"), o.pipes.forEach(([p, R, T, v], z) => {
    const E = new G();
    E.ring([p, R], T, T, l - 0.15, v - 0.22, 0.14, 2, 40), E.ring([p, R], T + 0.07, T + 0.07, v - 0.22, v, 0.21, 2, 40), E.rod([p, R, v - 1.1], [p, R, v - 1.06], T - 0.15, 1, void 0, 40), t.emit(E, `AMC_G04_TOP_EXHAUST_${String(z + 1).padStart(2, "0")}`, t.topMats, "top_equipment");
  });
  const m = new G();
  m.ring([f, 0], d + 0.015, A + 0.015, l - 0.18, l, 0.14, 0, 64), t.emit(m, "AMC_G04_TOP_FUNNEL_SHOULDER_COLLAR", t.topMats, "top_equipment");
  for (const p of mo.radomes) {
    const [R, T, v] = p.anchor, z = p.radius, E = p.stem, B = t.empty(`AMC_G04_TOP_RADOME_${p.id}`, [R, T, v], "top_equipment"), P = new G();
    P.rod([0, 0, 0], [0, 0, 0.18], 0.85, 0, void 0, 24), P.rod([0, 0, 0.18], [0, 0, E - 0.45], 0.34, 0, 0.26, 20), P.ring([0, 0], z * 0.6, z * 0.6, E - 0.4, E - 0.27, 0.13, 0, 40), P.ring([0, 0], z * 0.6, z * 0.6, E, E + 0.12, 0.13, 0, 40);
    for (let nt = 0; nt < 6; nt++) {
      const at = nt * Math.PI / 3, yt = z * 0.55 * Math.cos(at), bt = z * 0.55 * Math.sin(at);
      P.rod([0, 0, Math.max(0.18, E - 1.2)], [yt, bt, E - 0.3], 0.075, 0), P.rod([yt, bt, E - 0.3], [yt, bt, E + 0.12], 0.055, 0);
    }
    t.emit(P, `AMC_G04_TOP_RADOME_${p.id}_SUPPORT`, t.topMats, "top_equipment", [0, 0, 0], 0, B);
    const J = new G(), F = 48, Y = E + z * 0.76, k = [[E, z * 0.57], [E + 0.14, z * 0.61]];
    for (let nt = 0; nt < 25; nt++) {
      const at = Math.acos(-0.68) * (1 - nt / 25);
      k.push([Y + z * Math.cos(at), z * Math.sin(at)]);
    }
    J.loft(
      k.map(([nt, at]) => Array.from({ length: F }, (yt, bt) => [at * Math.cos(bt * pt / F), at * Math.sin(bt * pt / F), nt])),
      0,
      !1,
      !0
    ), J.f.push(Array.from({ length: F }, (nt, at) => F - 1 - at)), J.mi.push(0), J.smooth.push(!1);
    const dt = J.v.length;
    J.v.push([0, 0, Y + z]);
    const st = (k.length - 1) * F;
    for (let nt = 0; nt < F; nt++)
      J.f.push([st + nt, st + (nt + 1) % F, dt]), J.mi.push(0), J.smooth.push(!0);
    t.emit(J, `AMC_G04_TOP_RADOME_${p.id}_SHELL`, t.topMats, "top_equipment", [0, 0, 0], 0, B);
    const rt = new G();
    rt.ring([0, 0], z + 0.012, z + 0.012, Y - 0.012, Y + 0.012, 0.023, 3, 64), t.emit(rt, `AMC_G04_TOP_RADOME_${p.id}_EQUATOR`, t.topMats, "top_equipment", [0, 0, 0], 0, B);
  }
  const h = mo.mast, b = t.empty("AMC_G04_TOP_MAST", h.base, "top_equipment"), C = (p, R, T) => {
    const v = Math.min(p / h.frame_height, 1);
    return [h.rake * p + R * (h.lower_half_length * (1 - v) + 0.75 * v), T * (h.lower_half_width * (1 - v) + 0.6 * v), p];
  }, U = new G();
  for (const p of [-1, 1])
    for (const R of [-1, 1]) {
      const T = C(0, p, R);
      U.box([T[0], T[1], 0.1], [1, 1, 0.2], 0), U.rod(T, C(18, p, R), 0.24, 0, 0.14);
    }
  for (const [p, R] of [[0, 3.5], [3.5, 7], [7, 10.5], [10.5, 14], [14, 18]]) {
    for (const T of [-1, 1])
      U.rod(C(p, -1, T), C(R, 1, T), 0.105, 0), U.rod(C(R, -1, T), C(R, 1, T), 0.1, 0);
    for (const T of [-1, 1]) U.rod(C(p, T, -1), C(R, T, 1), 0.1, 0);
  }
  U.rod([h.rake * 18, 0, 18], [h.rake * 23.4, 0, 23.4], 0.22, 0, 0.12), t.emit(U, "AMC_G04_TOP_MAST_FRAME", t.topMats, "top_equipment", [0, 0, 0], 0, b);
  const x = new G(), S = new G();
  for (const [p, R, T] of h.platforms) {
    const v = h.rake * p;
    if (x.box([v, 0, p], [R * 2, T * 2, 0.16], 0), Ce(S, v, 0, p + 0.08, R, T), p < 20)
      for (const z of [-1, 1]) x.rod([v, z * 0.5, p - 1.6], [v, z * T, p - 0.08], 0.085, 0);
  }
  t.emit(x, "AMC_G04_TOP_MAST_PLATFORMS", t.topMats, "top_equipment", [0, 0, 0], 0, b), t.emit(S, "AMC_G04_TOP_MAST_RAILS", t.topMats, "top_equipment", [0, 0, 0], 0, b);
  const q = new G();
  for (const p of [-0.36, 0.36]) q.rod([3.5, p, 0.4], [h.rake * 23.4 + 0.9, p, 23.4], 0.045, 0, void 0, 8);
  for (let p = 1; p < 76; p++) {
    const R = p * 0.3, T = 3.5 + (h.rake * 23.4 + 0.9 - 3.5) * (R - 0.4) / 23;
    q.rod([T, -0.36, R], [T, 0.36, R], 0.032, 0, void 0, 8);
  }
  t.emit(q, "AMC_G04_TOP_MAST_LADDER", t.topMats, "top_equipment", [0, 0, 0], 0, b), h.radars.forEach(([p, R, T], v) => {
    const z = h.rake * p + R, E = new G();
    E.box([(h.rake * p + z) / 2, 0, p], [R + 0.6, 0.5, 0.35], 0), E.rod([h.rake * p, 0, p - 1.5], [z, 0, p - 0.18], 0.1, 0), E.rod([z, 0, p], [z, 0, p + 0.58], 0.22, 0, void 0, 20), t.emit(E, `AMC_G04_TOP_RADAR_${v}_BASE`, t.topMats, "top_equipment", [0, 0, 0], 0, b);
    const B = fo(`AMC_G04_TOP_RADAR_${v}_PIVOT`, b, [z, 0, p + 0.58]), P = new G();
    P.box([0, 0, 0.17], [0.32, T, 0.34], 0), P.box([0, 0, 0.08], [0.65, 0.85, 0.18], 0), t.emit(P, `AMC_G04_TOP_RADAR_${v}_SCANNER`, t.topMats, "top_equipment", [0, 0, 0], 0, B.content), c.push(B.joint);
  });
  const Z = new G(), H = h.rake * 23.4;
  for (const [p, R] of [[-1.6, h.whip_height], [1.6, 27.2], [0, 25.4]])
    Z.rod([H, p, 23.48], [H, p, R], 0.055, 0, 0.026, 8), p !== 0 && (Z.rod([H - 1, p, 23.48], [H, p, 25], 0.035, 0, void 0, 6), Z.rod([H + 1, p, 23.48], [H, p, 25], 0.035, 0, void 0, 6));
  t.emit(Z, "AMC_G04_TOP_MAST_ANTENNAS", t.topMats, "top_equipment", [0, 0, 0], 0, b);
  const I = mo.equipment_house, [y, e, a] = I.center, [u, r, M] = I.size, n = new G();
  n.box([y, e, a + M / 2], [u, r, M], 0), n.box([y, e, a + M + 0.1], [u + 0.5, r + 0.5, 0.2], 0);
  for (const p of [-1, 1])
    for (const R of [y - 4, y, y + 4]) {
      n.box([R, p * (r / 2 + 0.018), a + 1.2], [1.7, 0.08, 1.15], 1);
      for (let T = 0; T < 8; T++) n.box([R, p * (r / 2 + 0.07), a + 0.7 + T * 0.14], [1.65, 0.1, 0.035], 0);
    }
  return t.emit(n, "AMC_G04_TOP_ROOF_EQUIPMENT_HOUSE", t.topMats, "top_equipment"), mo.auxiliary_masts.forEach(([p, R, T, v], z) => {
    const E = new G();
    E.rod([p, R, T], [p, R, T + v], 0.11, 0, 0.035), E.box([p, R, T + 0.1], [0.75, 0.75, 0.2], 0);
    for (const B of [-0.9, 0.9]) E.rod([p, R + B, T], [p, R, T + v * 0.62], 0.05, 0, void 0, 8);
    E.rod([p, R - 0.75, T + v - 0.7], [p, R + 0.75, T + v - 0.7], 0.045, 0, void 0, 8), t.emit(E, `AMC_G04_TOP_AUX_MAST_${String(z).padStart(2, "0")}`, t.topMats, "top_equipment");
  }), c;
}
const Se = [{ id: "AFT", center: [-132, 0, 43.48], size: [12, 7], host: "AMC_G03_L7_DECK" }, { id: "LIDO", center: [-9, 0, 43.48], size: [15, 7.5], host: "AMC_G03_L7_DECK" }], Pe = [{ id: "AFT_RESORT", x: [-140, -123], y: [-16.8, 16.8], z: 43.48, host: "AMC_G03_L7_DECK" }, { id: "LIDO", x: [-21, 2], y: [-17, 17], z: 43.48, host: "AMC_G03_L7_DECK" }, { id: "SKY_SPORT", x: [6, 22], y: [-16, 16], z: 47, host: "AMC_G03_L7_CLOSED_HEADER_MID" }, { id: "AQUAPARK", x: [-109, -86], y: [-12.5, 12.5], z: 50.8, host: "AMC_G03_AFT_HOUSE_L8_ROOF" }, { id: "OBSERVATION", x: [83, 98], y: [-10, 10], z: 54.88, host: "AMC_G03_ROOF_DECK" }], i0 = {
  pools: Se,
  deck_zones: Pe
}, Ie = { AMC_G04_AM_SPORT_COURT: [-98, 0, 50.84] }, Ge = { x: [2.5, 40], y: [-11.5, 12], z: 51.35 }, De = { center: [24, 5], profile: [[0.9, 55.8], [1.15, 56.05], [2.5, 57], [4, 57.8], [5.3, 58.5], [5.7, 59.6]], segments: 96 }, Ne = { BLUE: { radius: 0.92, points: [[36, -5.5, 63.06], [33, -9, 62.5], [25, -9, 61.2], [18, -5, 58.4], [22, -2.8, 56.6], [30, -5, 55.6], [30, -9, 54.9], [23, -10, 54.2], [16, -6.2, 53.1], [10, -6, 52.65]], open_end: 8 }, BOWL_FEED: { radius: 0.85, points: [[36, 3.5, 63], [35, 7, 62.5], [30, 10, 61.6], [23, 10, 60.8], [18, 6, 60], [19, 1, 59.55], [24, -0.2, 59.2]], open_end: 0 }, BOWL_EXIT: { radius: 0.9, points: [[24, 5, 55.8], [24, 5, 54.8], [22, 5, 53.6], [18, 5, 52.65], [14, 5, 52.65], [10, 5, 52.65]], open_end: 8 } }, ao = {
  move: Ie,
  deck: Ge,
  bowl: De,
  routes: Ne
}, tt = 0, oo = 1, Vt = 2, mt = 3, Jt = 4, co = 5, Fo = 6, vo = 7, xo = 8, c0 = 9, w0 = 10, y0 = 11, f0 = 12, Uo = 13, Vo = 14, Mo = 15, l0 = 16;
function kt(t, c, o, f = 1.1, l = tt) {
  for (let s = 0; s < c.length - 1; s++) {
    const d = c[s], A = c[s + 1];
    for (const _ of [0.38, 0.74, f]) t.rod([d[0], d[1], o + _], [A[0], A[1], o + _], 0.035, l, void 0, 6);
    const i = Math.max(1, Math.ceil(Math.hypot(A[0] - d[0], A[1] - d[1]) / 1.5));
    for (let _ = 0; _ < i; _++) {
      const m = _ / i, h = d[0] + m * (A[0] - d[0]), b = d[1] + m * (A[1] - d[1]);
      t.rod([h, b, o], [h, b, o + f], 0.045, l, void 0, 8);
    }
  }
}
function ze(t) {
  const c = {};
  {
    const o = new G();
    for (const d of [-0.31, 0.31]) {
      o.rod([-0.84, d, 0.12], [0.82, d, 0.12], 0.035, mt, void 0, 8);
      for (const A of [-0.68, 0.62]) o.rod([A, d, 0], [A, d, 0.4], 0.035, mt, void 0, 8);
      o.rod([-0.86, d, 0.38], [0.34, d, 0.38], 0.035, mt, void 0, 8), o.rod([0.34, d, 0.38], [0.93, d, 0.91], 0.035, mt, void 0, 8);
    }
    for (let d = 0; d < 13; d++) o.box([-0.78 + d * 0.09, 0, 0.41], [0.055, 0.59, 0.025], oo);
    o.roundedBox([-0.24, 0, 0.46], [1.2, 0.6, 0.095], 0.07, Jt);
    const f = new G();
    f.roundedBox([0, 0, 0], [0.8, 0.6, 0.09], 0.06, Jt);
    const l = new W.Matrix4().makeRotationY(-0.65), s = new W.Vector3();
    f.v = f.v.map((d) => (s.set(d[0], d[1], d[2]).applyMatrix4(l), [s.x + 0.65, s.y, s.z + 0.69])), o.add(f.v, f.f, Jt), o.rod([-0.66, -0.24, 0.55], [-0.66, 0.24, 0.55], 0.085, tt, void 0, 12), c.LOUNGER = o.buildGeometry();
  }
  {
    const o = new G();
    o.roundedBox([0, 0, 0.44], [0.58, 0.58, 0.13], 0.08, Jt);
    for (const f of [-0.22, 0.22]) for (const l of [-0.22, 0.22]) o.rod([f, l, 0], [f, l, 0.43], 0.025, mt, void 0, 8);
    o.roundedBox([0.24, 0, 0.77], [0.1, 0.59, 0.52], 0.035, Vt);
    for (const f of [-0.29, 0.29])
      o.rod([-0.23, f, 0.7], [0.25, f, 0.7], 0.023, mt, void 0, 8), o.rod([-0.23, f, 0.43], [-0.23, f, 0.7], 0.023, mt, void 0, 8);
    c.CHAIR = o.buildGeometry();
  }
  {
    const o = new G();
    o.rod([0, 0, 0], [0, 0, 0.06], 0.28, mt, void 0, 20), o.rod([0, 0, 0.06], [0, 0, 0.73], 0.045, mt, void 0, 10), o.rod([0, 0, 0.73], [0, 0, 0.78], 0.54, tt, void 0, 32), o.rod([0.14, 0.08, 0.78], [0.14, 0.08, 0.91], 0.037, xo, void 0, 8), o.rod([-0.17, -0.12, 0.78], [-0.17, -0.12, 0.89], 0.035, mt, void 0, 8), c.TABLE = o.buildGeometry();
  }
  {
    const o = new G();
    o.roundedBox([0, 0, 0.32], [2.4, 0.8, 0.3], 0.1, oo), o.roundedBox([0, 0, 0.53], [2.24, 0.73, 0.17], 0.1, Jt);
    for (const f of [-0.95, 0.95]) for (const l of [-0.27, 0.27]) o.rod([f, l, 0], [f, l, 0.2], 0.035, mt, void 0, 8);
    o.roundedBox([0, 0.32, 0.84], [2.4, 0.14, 0.54], 0.04, Vt);
    for (const f of [-1.12, 1.12]) o.roundedBox([f, 0, 0.7], [0.16, 0.81, 0.34], 0.05, Vt);
    for (const f of [-0.78, 0, 0.78]) o.roundedBox([f, 0.12, 0.75], [0.48, 0.28, 0.34], 0.08, tt);
    c.SOFA = o.buildGeometry();
  }
  {
    const o = new G();
    o.rod([0, 0, 0], [0, 0, 0.07], 0.44, mt, void 0, 20), o.rod([0, 0, 0.07], [0, 0, 2.6], 0.045, mt, void 0, 10);
    for (let f = 0; f < 8; f++) {
      const l = f * Math.PI / 4, s = (f + 1) * Math.PI / 4, d = [[0, 0, 2.78], [1.55 * Math.cos(l), 1.55 * Math.sin(l), 2.35], [1.55 * Math.cos(s), 1.55 * Math.sin(s), 2.35]];
      o.add([...d, ...d.map(([A, i, _]) => [A, i, _ - 0.025])], [[0, 1, 2], [5, 4, 3], [0, 3, 4, 1], [1, 4, 5, 2], [2, 5, 3, 0]], Jt), o.rod([0, 0, 2.72], d[1], 0.018, mt, void 0, 6);
    }
    c.PARASOL = o.buildGeometry();
  }
  {
    const o = new G();
    o.roundedBox([0, 0, 0.35], [1.3, 0.65, 0.7], 0.09, tt), o.roundedBox([0, 0, 0.7], [1.16, 0.52, 0.06], 0.05, co);
    for (let f = 0; f < 9; f++) {
      const l = -0.5 + f % 3 * 0.5, s = -0.16 + Math.floor(f / 3) * 0.16, d = 0.9 + f % 4 * 0.15;
      o.rod([l, s, 0.7], [l, s, d], 0.014, xo, void 0, 5);
      for (let A = 0; A < 4; A++) {
        const i = A * Math.PI / 2 + f;
        o.rod([l, s, d - 0.08], [l + 0.22 * Math.cos(i), s + 0.22 * Math.sin(i), d + 0.12], 0.055, xo, 5e-3, 5);
      }
    }
    c.PLANTER = o.buildGeometry();
  }
  {
    const o = new G();
    o.rod([0, 0, 0], [0, 0, 0.08], 0.15, mt, void 0, 16), o.rod([0, 0, 0.08], [0, 0, 0.88], 0.055, mt, void 0, 10), o.rod([0, 0, 0.88], [0, 0, 1.09], 0.11, y0, void 0, 16), o.rod([0, 0, 1.09], [0, 0, 1.15], 0.16, mt, void 0, 16), c.LAMP = o.buildGeometry();
  }
  {
    const o = new G();
    o.rod([0, 0, 0], [0, 0, 0.68], 0.23, oo, void 0, 16), o.ring([0, 0], 0.25, 0.25, 0.68, 0.75, 0.09, mt, 16), o.rod([0, 0, 0.54], [0, 0, 0.57], 0.15, co, void 0, 16), c.BIN = o.buildGeometry();
  }
  {
    const o = new G();
    o.rod([0, -0.6, 0.57], [0, 0.6, 0.57], 0.31, tt, void 0, 20);
    for (const f of [-1, 1])
      o.rod([0, f * 0.6, 0.57], [0, f * 0.73, 0.57], 0.31, tt, 0.22, 20), o.rod([0, f * 0.36, 0.57], [0, f * 0.43, 0.57], 0.325, Vt, void 0, 20), o.box([0, f * 0.38, 0.14], [0.78, 0.13, 0.28], tt);
    o.box([0.315, 0, 0.59], [0.02, 0.32, 0.13], Vt), c.RAFT = o.buildGeometry();
  }
  {
    const o = new G();
    o.ring([0, 0], 0.38, 0.38, -0.06, 0.06, 0.105, w0, 32);
    const f = new W.Matrix4().makeRotationX(Math.PI / 2), l = new W.Vector3();
    o.v = o.v.map((s) => (l.set(s[0], s[1], s[2]).applyMatrix4(f), [l.x, l.y, l.z + 0.9]));
    for (const s of [-0.28, 0.28]) o.rod([s, 0.06, 0], [s, 0.06, 0.9], 0.028, tt, void 0, 6);
    c.LIFERING = o.buildGeometry();
  }
  {
    const o = new G();
    o.box([0, 0, 0.45], [0.54, 0.54, 0.1], Jt), o.box([0.24, 0, 0.73], [0.07, 0.54, 0.48], Vt), o.box([0, 0, 0.2], [0.46, 0.46, 0.4], mt), c.BALCONY_CHAIR = o.buildGeometry();
  }
  {
    const o = new G();
    o.rod([0, 0, 0], [0, 0, 0.04], 0.18, mt, void 0, 6), o.rod([0, 0, 0.04], [0, 0, 0.58], 0.03, mt, void 0, 6), o.rod([0, 0, 0.58], [0, 0, 0.62], 0.3, tt, void 0, 8), c.BALCONY_TABLE = o.buildGeometry();
  }
  return c;
}
function d0(t, c = 0.35) {
  const o = t.map((l) => new W.Vector3(l[0], l[1], l[2])), f = [];
  for (let l = 0; l < o.length - 1; l++) {
    const s = o[Math.max(l - 1, 0)], d = o[l], A = o[l + 1], i = o[Math.min(l + 2, o.length - 1)], _ = Math.max(6, Math.ceil(A.distanceTo(d) / c));
    for (let m = 0; m < _; m++) {
      const h = m / _, b = new W.Vector3(
        0.5 * (2 * d.x + (-s.x + A.x) * h + (2 * s.x - 5 * d.x + 4 * A.x - i.x) * h * h + (-s.x + 3 * d.x - 3 * A.x + i.x) * h * h * h),
        0.5 * (2 * d.y + (-s.y + A.y) * h + (2 * s.y - 5 * d.y + 4 * A.y - i.y) * h * h + (-s.y + 3 * d.y - 3 * A.y + i.y) * h * h * h),
        d.z + (A.z - d.z) * (h * h * (3 - 2 * h))
      );
      f.push(b);
    }
  }
  return f.push(o[o.length - 1]), f;
}
function qo(t) {
  let c = new W.Vector3(0, 1, 0);
  for (let f = 0; f < t.length - 1; f++) {
    const l = t[f + 1].clone().sub(t[f]);
    if (Math.abs(l.x) + Math.abs(l.y) > 1e-3) {
      c = new W.Vector3(0, 0, 1).cross(l).normalize();
      break;
    }
  }
  const o = [];
  for (let f = 0; f < t.length; f++) {
    const l = t[Math.min(f + 1, t.length - 1)].clone().sub(t[Math.max(0, f - 1)]).normalize();
    let s = new W.Vector3(0, 0, 1).cross(l);
    s.length() < 0.01 && (s = c.clone().addScaledVector(l, -c.dot(l))), s.normalize(), s.dot(c) < 0 && s.negate();
    const d = new W.Vector3().crossVectors(l, s).normalize();
    o.push([s, d, l]), c = s;
  }
  return o;
}
function h0(t, c, o, f = !0, l = 0.065, s = 32) {
  const d = new G(), A = qo(t), i = [];
  if (t.forEach((b, C) => {
    const [U, x] = A[C];
    if (f)
      i.push(
        Array.from({ length: s }, (S, q) => {
          const Z = q * pt / s, H = b.clone().addScaledVector(U, Math.cos(Z) * (c + l)).addScaledVector(x, Math.sin(Z) * (c + l));
          return [H.x, H.y, H.z];
        })
      );
    else {
      const S = [];
      for (const [q, Z] of [[c + l, !0], [c, !1]])
        for (let H = 0; H <= s; H++) {
          const y = (Z ? H : s - H) * Math.PI / s, e = b.clone().addScaledVector(U, q * Math.cos(y)).addScaledVector(x, -q * Math.sin(y));
          S.push([e.x, e.y, e.z]);
        }
      i.push(S);
    }
  }), !f)
    return d.loft(i, o), d;
  const _ = t.map((b, C) => {
    const [U, x] = A[C];
    return Array.from({ length: s }, (S, q) => {
      const Z = q * pt / s, H = b.clone().addScaledVector(U, Math.cos(Z) * c).addScaledVector(x, Math.sin(Z) * c);
      return [H.x, H.y, H.z];
    });
  }), m = [...i, ..._.reverse()];
  d.loft(m, o, !1);
  const h = (m.length - 1) * s;
  for (let b = 0; b < s; b++)
    d.f.push([h + b, h + (b + 1) % s, (b + 1) % s, b]), d.mi.push(o), d.smooth.push(!1);
  return d;
}
function Be(t, c) {
  const o = t.group("amenities"), f = ze(), l = /* @__PURE__ */ new Map(), s = (e, a, u = 0) => {
    let r = l.get(e);
    r || (r = [], l.set(e, r));
    const M = new W.Matrix4().makeRotationZ(u).setPosition(a[0], a[1], a[2]);
    r.push(M);
  };
  for (const e of i0.deck_zones) {
    const [a, u] = e.x, [r, M] = e.y, n = e.z, p = new G();
    let R = 0;
    for (let T = r; T < M - 0.01; T += 0.24, R++) {
      let v = a, z = R % 3 * 1.2;
      for (; v < u - 0.01; ) {
        const E = Math.min(u, v + (v === a ? 4 - z : 4));
        z = 0;
        const B = [oo, f0, Uo][((R + Math.floor(v)) % 3 + 3) % 3];
        p.box([(v + E) / 2, T + 0.12, n + 0.025], [E - v - 0.012, Math.min(0.234, M - T), 0.035], B), v = E;
      }
    }
    t.emit(p, `AMC_G04_AM_DECK_${e.id}`, t.amMats, "amenities");
  }
  const d = 43.52;
  for (const e of i0.pools) {
    const [a, u] = e.size, [r, M, n] = e.center, p = n + 0.04, R = new G(), T = Zt(a, u, 1), v = Zt(a - 0.6, u - 0.6, 0.7);
    R.prism(T, 0, 0.12, vo), R.polyRing(T, v, 0.1, 0.95, vo), R.polyRing(Zt(a + 0.16, u + 0.16, 1.08), v, 0.85, 0.98, tt);
    const z = new G();
    z.prism(Zt(a - 0.64, u - 0.64, 0.68), 0.7, 0.73, Fo), t.emit(z, `AMC_G04_AM_WATER_${e.id}`, t.amMats, "amenities", [r, M, p]);
    for (const E of [0.25, 0.45, 0.65]) R.polyRing(Zt(a - 0.57, u - 0.57, 0.715), v, E, E + 0.018, c0);
    for (const E of [-1, 1]) {
      for (let P = 0; P < 3; P++) R.box([E * (a / 2 + 0.23 + P * 0.3), 0, 0.15 * (3 - P)], [0.31, 2.8, 0.3 * (3 - P)], tt);
      const B = E * (a / 2 - 0.4);
      for (const P of [-0.32, 0.32]) {
        const J = [[B - E * 0.18, P, 0.27], [B - E * 0.18, P, 1.42], [B + E * 0.3, P, 1.42], [B + E * 0.3, P, 0.97]];
        for (let F = 0; F < J.length - 1; F++) R.rod(J[F], J[F + 1], 0.035, mt, void 0, 10);
      }
      for (const P of [0.3, 0.53, 0.76]) R.rod([B - E * 0.18, -0.32, P], [B - E * 0.18, 0.32, P], 0.033, tt, void 0, 8);
    }
    for (const E of [-1, 1]) {
      R.box([0, E * (u / 2 + 0.32), 0.045], [a, 0.2, 0.055], co);
      for (let B = 0; B < Math.floor(a / 0.18); B++) R.box([-a / 2 + 0.1 + B * 0.18, E * (u / 2 + 0.32), 0.079], [0.045, 0.2, 0.018], mt);
    }
    t.emit(R, `AMC_G04_AM_POOL_${e.id}`, t.amMats, "amenities", [r, M, p]);
  }
  for (const [e, a] of [["AFT", -132], ["LIDO", -18]])
    for (const u of [-1, 1]) {
      const r = new G();
      r.rod([0, 0, 0], [0, 0, 0.12], 1.45, tt, void 0, 40), r.ring([0, 0], 1.45, 1.45, 0.12, 0.8, 0.22, vo, 40), r.ring([0, 0], 1.53, 1.53, 0.78, 0.9, 0.3, tt, 40), r.rod([0, 0, 0.65], [0, 0, 0.68], 1.2, Fo, void 0, 40);
      for (let M = 0; M < 8; M++) {
        const n = M * Math.PI / 4;
        r.rod([0.91 * Math.cos(n), 0.91 * Math.sin(n), 0.25], [0.91 * Math.cos(n), 0.91 * Math.sin(n), 0.38], 0.2, tt, void 0, 10);
      }
      r.box([1.64, 0, 0.16], [0.45, 1.1, 0.32], tt), t.emit(r, `AMC_G04_AM_SPA_${e}${u}`, t.amMats, "amenities", [a, u * 7, d]);
    }
  const A = (e, a, u, r, M = 8, n = 3) => {
    const p = new G();
    for (const R of [-M / 2 + 0.12, M / 2 - 0.12])
      for (const T of [-n / 2 + 0.12, n / 2 - 0.12]) p.box([R, T, 1.35], [0.13, 0.13, 2.7], tt);
    for (const R of [-n / 2, n / 2]) p.box([0, R, 2.7], [M + 0.15, 0.16, 0.22], tt);
    for (let R = 0; R <= Math.floor(M / 0.3); R++) p.box([-M / 2 + R * 0.3, 0, 2.84], [0.09, n + 0.25, 0.12], oo);
    for (const R of [-M / 2 + 0.15, M / 2 - 0.15])
      for (const T of [-n / 2 + 0.17, n / 2 - 0.17])
        for (let v = 0; v < 5; v++) p.box([R + (v - 2) * 0.055, T, 1.43], [0.04, 0.22, 2.46], Jt);
    t.emit(p, `AMC_G04_AM_PERGOLA_${e}`, t.amMats, "amenities", [a, u, r]);
  };
  for (const e of [-1, 1]) {
    for (const [a, u] of [[[-138, -135.4, -132.8, -130.2, -127.6], 11], [[-12, -9.4, -6.8, -4.2, -1.6], 9.2]])
      for (const r of a) s("LOUNGER", [r, e * u, d], e < 0 ? Math.PI / 2 : -Math.PI / 2);
    A(`AFT${e}`, -131.5, e * 15, d, 11, 2.9);
    for (const a of [-134, -130, -127]) s("SOFA", [a, e * 15, d], e > 0 ? 0 : Math.PI);
    A(`LIDO${e}`, -9.5, e * 14.5, d, 19, 3.4);
    for (const a of [-17, -11, -5, 0]) {
      s("TABLE", [a, e * 14.4, d]);
      for (const u of [-0.92, 0.92]) s("CHAIR", [a + u, e * 14.4, d], u < 0 ? Math.PI : 0);
    }
    for (const a of [-138, -124, -20, 2]) s("PLANTER", [a, e * 16.7, d], Math.PI / 2);
    for (const a of [-137, -125, -16, -5]) s("PARASOL", [a, e * 10.7, d]);
  }
  {
    const e = new G();
    e.roundedBox([0, 0, 0.51], [1.2, 8, 1.02], 0.22, oo), e.roundedBox([0, 0, 1.1], [1.45, 8.3, 0.16], 0.25, tt);
    for (let a = 0; a < 40; a++) e.box([-0.615, -3.9 + a * 0.2, 0.52], [0.035, 0.08, 0.95], Uo);
    e.rod([-0.85, -3.8, 0.22], [-0.85, 3.8, 0.22], 0.035, mt, void 0, 8);
    for (const a of [-3, -2, -1, 0, 1, 2, 3])
      e.rod([-1.35, a, 0], [-1.35, a, 0.76], 0.045, mt, void 0, 10), e.rod([-1.35, a, 0.76], [-1.35, a, 0.88], 0.22, Vt, void 0, 16);
    t.emit(e, "AMC_G04_AM_BAR_AFT", t.amMats, "amenities", [-119.2, 0, d]);
  }
  for (const e of [-122.8, -22.5]) for (const a of [-1, 1]) s("LIFERING", [e, a * 12, d]);
  {
    const e = new G();
    e.roundedBox([0, 0, 0.035], [13, 14, 0.07], 0.5, c0), e.box([0, 0, 0.088], [10, 11, 0.032], xo);
    for (const r of [-5, 0, 5]) e.box([r, 0, 0.112], [0.055, 11, 0.016], tt);
    for (const r of [-5.5, 5.5]) e.box([0, r, 0.112], [10, 0.055, 0.016], tt);
    e.ring([0, 0], 1.25, 1.25, 0.104, 0.121, 0.055, tt, 40);
    for (const r of [-5.7, 5.7]) e.rod([0, r, 0.08], [0, r, 1.25], 0.045, tt, void 0, 8);
    for (const r of [0.55, 0.75, 0.95, 1.15]) e.rod([0, -5.7, r], [0, 5.7, r], 0.012, Vt, void 0, 4);
    for (let r = 0; r < 57; r++) e.rod([0, -5.6 + r * 0.2, 0.55], [0, -5.6 + r * 0.2, 1.15], 0.01, Vt, void 0, 4);
    for (const r of [-7.2, 7.2]) {
      for (const M of [-6.5, -3.25, 0, 3.25, 6.5]) e.rod([M, r, 0.04], [M, r, 3], 0.05, tt, void 0, 8);
      for (const M of [0.3, 0.6, 0.9, 1.2, 1.5, 1.8, 2.1, 2.4, 2.7, 3]) e.rod([-6.5, r, M], [6.5, r, M], 0.012, Vt, void 0, 4);
      for (let M = 0; M < 45; M++) e.rod([-6.5 + M * 13 / 44, r, 0.1], [-6.5 + M * 13 / 44, r, 3], 0.01, Vt, void 0, 4);
    }
    const a = ao.move.AMC_G04_AM_SPORT_COURT, u = [a[0], a[1], a[2] + 0.01];
    t.emit(e, "AMC_G04_AM_SPORT_COURT", t.amMats, "amenities", u);
  }
  {
    const e = new G();
    e.prism(Zt(10, 6, 2.7), 0, 0.07, xo);
    for (const [a, u] of [[-2, -1], [2, 1]])
      e.rod([a, u, 0.07], [a, u, 0.08], 0.1, co, void 0, 16), e.rod([a, u, 0.08], [a, u, 1], 0.015, mt, void 0, 6), e.box([a + 0.14, u, 0.9], [0.28, 0.02, 0.18], w0);
    t.emit(e, "AMC_G04_AM_PUTTING_GREEN", t.amMats, "amenities", [92, 0, 54.92]);
    for (const a of [-1, 1]) {
      for (const u of [86, 90])
        s("SOFA", [u, a * 7, 54.92], a > 0 ? 0 : Math.PI), s("PLANTER", [u, a * 9, 54.92]);
      s("PARASOL", [88, a * 8, 54.92]);
    }
  }
  for (const e of [-1, 1]) {
    let a = 0;
    for (let u = -115; u < -25; u += 8, a++)
      if (s("LAMP", [u, e * 18.65, 43.51]), a % 3 === 0) s("PLANTER", [u, e * 17.8, 43.51]);
      else if (a % 3 === 1) for (const r of [-0.48, 0.48]) s("RAFT", [u + r, e * 17.5, 43.51]);
      else s("SOFA", [u, e * 18, 43.51], e > 0 ? 0 : Math.PI);
    for (const u of [-140, -123, -20, 2])
      s("LAMP", [u, e * 18, 43.51]), s("BIN", [u + 0.7, e * 18, 43.51]);
  }
  [[-78, -8], [-78, 8], [-44, -7], [-44, 7]].forEach(([e, a], u) => {
    const r = new G();
    r.roundedBox([0, 0, 0.6], [2.8, 1.8, 1.2], 0.08, tt);
    for (const M of [-0.7, 0.7]) {
      r.rod([M, 0, 1.2], [M, 0, 1.26], 0.5, co, void 0, 24);
      for (let n = 0; n < 8; n++) {
        const p = n * Math.PI / 4;
        r.rod([M, 0, 1.29], [M + 0.44 * Math.cos(p), 0.44 * Math.sin(p), 1.29], 0.018, mt, void 0, 5);
      }
    }
    for (let M = 0; M < 12; M++) r.box([0, -0.916, 0.16 + M * 0.075], [2.45, 0.04, 0.025], co);
    t.emit(r, `AMC_G04_AM_HVAC_${u}`, t.amMats, "amenities", [e, a, 55.2]);
  }), [[-87, 0, 50.84], [55, 0, 54.92]].forEach(([e, a, u], r) => {
    const M = new G();
    M.roundedBox([0, 0, 0.09], [1.5, 1.3, 0.18], 0.12, tt);
    for (const n of [-0.48, 0.48]) M.rod([-0.25, n, 0.18], [0.25, n, 0.18], 0.035, mt, void 0, 8);
    t.emit(M, `AMC_G04_AM_ACCESS_HATCH_${r}`, t.amMats, "amenities", [e, a, u]);
  });
  for (const e of Ut.decks) {
    if (!["L2", "L3", "L4", "L5", "L6", "L7"].includes(e.id)) continue;
    let a = e.aft + e.corner + Ut.special.bare_end_length;
    (e.id === "L6" || e.id === "L7") && (a = Math.max(a, 23));
    const u = Math.min(85, e.front - e.front_depth - Ut.special.bare_end_length);
    for (; a + 3.1 < u; a += 3.1)
      for (const r of [-1, 1]) {
        const M = r * (e.half_width - 1.02), n = e.z + 0.28;
        s("BALCONY_TABLE", [a + 1.55, M, n]);
        for (let p = 0; p < 2; p++) s("BALCONY_CHAIR", [a + (p === 0 ? 0.75 : 2.35), M, n], p === 0 ? Math.PI : 0);
      }
  }
  [[-122, -10, 43.52], [-22, 10, 43.52], [6, -9, 47.04]].forEach(([e, a, u], r) => {
    const M = new G();
    M.roundedBox([0, 0, 0.85], [1.2, 0.55, 1.7], 0.08, tt);
    for (const n of [0.35, 0.85, 1.35]) {
      M.box([-0.615, 0, n], [0.025, 0.45, 0.37], oo);
      for (let p = 0; p < 3; p++) M.rod([-0.66, -0.14 + p * 0.14, n + 0.03], [-0.83, -0.14 + p * 0.14, n + 0.03], 0.055, Jt, void 0, 10);
    }
    t.emit(M, `AMC_G04_AM_TOWEL_STATION_${r}`, t.amMats, "amenities", [e, a, u]);
  });
  for (const e of [-1, 1]) {
    const a = new G();
    a.rod([0, 0, 0], [0, 0, 0.08], 0.3, mt, void 0, 20), a.rod([0, 0, 0.08], [0, 0, 1.2], 0.07, mt, void 0, 12);
    for (const u of [-0.12, 0.12])
      a.rod([-0.18, u, 1.3], [0.4, u, 1.44], 0.085, mt, void 0, 12), a.rod([0.39, u, 1.437], [0.42, u, 1.445], 0.075, co, void 0, 12);
    t.emit(a, `AMC_G04_AM_BINOCULAR_${e}`, t.amMats, "amenities", [98, e * 6, 54.92], e * 0.45);
  }
  const i = (e, a, u, r, M, n, p = 1.3) => {
    const R = Math.ceil((n - M) / 0.17);
    for (let T = 0; T < R; T++) {
      const v = (T + 0.5) / R, z = M + (n - M) * (T + 1) / R;
      e.box([a + (u - a) * v, r, z - 0.06], [Math.abs(u - a) / R + 0.015, p, 0.12], tt);
    }
    for (const T of [r - p / 2, r + p / 2]) {
      e.rod([a, T, M - 0.1], [u, T, n - 0.1], 0.09, tt, void 0, 8);
      for (const v of [0.5, 1]) e.rod([a, T, M + v], [u, T, n + v], 0.033, mt, void 0, 8);
      for (let v = 0; v <= R; v += 3) {
        const z = v / R, E = a + (u - a) * z, B = M + (n - M) * z;
        e.rod([E, T, B], [E, T, B + 1], 0.028, tt, void 0, 6);
      }
    }
  };
  for (const e of [-1, 1]) {
    const a = new G();
    i(a, -2.7, 4.3, e * 11.5, 43.52, 47.04), a.box([4.8, e * 11.5, 47], [1, 1.4, 0.08], tt), t.emit(a, `AMC_G04_AM_LIDO_SKY_STAIR_${e}`, t.amMats, "amenities"), A(`SKY_LOUNGE${e}`, 65, e * 14, 54.92, 14, 2.5);
    for (const u of [60, 65, 70]) s("SOFA", [u, e * 14, 54.92], e > 0 ? 0 : Math.PI);
  }
  {
    const e = new G();
    i(e, -43, -35, -17.2, 43.48, 47), i(e, -35, -43, -17.2, 47, 50.8);
    for (const [a, u] of [[-35, 47], [-43, 50.8]]) {
      e.box([a, -17.2, u - 0.09], [1.6, 1.5, 0.18], tt);
      for (const r of [-17.8, -16.6]) e.rod([a, r, 43.48], [a, r, u - 0.18], 0.1, tt, void 0, 10);
    }
    e.box([-43, -15.5, 50.71], [1.5, 3.4, 0.18], tt), kt(e, [[-43.75, -17.2], [-43.75, -14]], 50.8), kt(e, [[-42.25, -17.2], [-42.25, -14]], 50.8), t.emit(e, "AMC_G04_AM_AFT_PUBLIC_STAIR", t.amMats, "amenities");
  }
  const _ = t.group("waterpark"), m = ao.deck, [h, b] = m.x, [C, U] = m.y, x = m.z;
  {
    const e = new G();
    for (const [T, v, z, E] of [[h, 4.7, C, U], [13.5, b, C, U], [4.7, 13.5, C, -10], [4.7, 13.5, -8, U]])
      e.box([(T + v) / 2, (z + E) / 2, x - 0.15], [v - T, E - z, 0.3], tt);
    t.emit(e, "AMC_G04_WP_DECK", t.wpMats, "waterpark");
    const a = new G(), u = Math.ceil((U - C) / 0.26), r = Math.ceil((b - h) / 3);
    for (let T = 0; T < u; T++) {
      const v = C + T * 0.26 + 0.13;
      for (let z = 0; z < r; z++) {
        const E = h + z * 3, B = Math.min(b, E + 3);
        v > -10 && v < -8 && E < 13.5 && B > 4.7 || a.box([(E + B) / 2, v, x + 0.035], [B - E - 0.014, 0.248, 0.05], [oo, f0, Uo][(T + z) % 3]);
      }
    }
    t.emit(a, "AMC_G04_WP_PAVING", t.wpMats, "waterpark");
    const M = [...c.surfaceMeshes.entries()].filter(([T]) => T.includes("DECK") || T.includes("HEADER") || T.includes("ROOF")).map(([, T]) => M0(T)), n = new G(), p = new W.Vector3(0, 0, -1);
    for (const T of [3.5, 16, 28, 39])
      for (const v of [-10.8, 11.3]) {
        let z = 47;
        const E = new W.Vector3(T, v, 51.1);
        for (const B of M) {
          const P = B.raycast(E, p, 10);
          P && P.z > z && (z = P.z);
        }
        n.box([T, v, z + 0.06], [0.8, 0.8, 0.12], tt), n.rod([T, v, z + 0.12], [T, v, x - 0.31], 0.17, tt, void 0, 12);
      }
    t.emit(n, "AMC_G04_WP_DECK_COLUMNS", t.wpMats, "waterpark");
    const R = new G();
    kt(R, [[h, C], [b, C], [b, U], [h, U], [h, C]], x + 0.05), kt(R, [[4.7, -8], [4.7, -10], [13.5, -10]], x + 0.05), kt(R, [[4.7, -8], [13.5, -8]], x + 0.05), t.emit(R, "AMC_G04_WP_DECK_RAIL", t.wpMats, "waterpark");
  }
  const S = (e, a, u, r, M, n = 1.4) => {
    const p = new W.Vector3(a[0], a[1], r), R = new W.Vector3(u[0], u[1], M), T = R.clone().sub(p), v = new W.Vector3(-T.y, T.x, 0).normalize(), z = Math.ceil((M - r) / 0.19), E = Math.hypot(T.x, T.y) / z;
    for (let B = 0; B < z; B++) {
      const P = p.clone().lerp(R, (B + 0.5) / z);
      P.z = r + (M - r) * (B + 1) / z - 0.07, e.box([P.x, P.y, P.z], [E + 0.035, n, 0.14], tt);
    }
    for (const B of [-1, 1]) {
      const P = p.clone().addScaledVector(v, B * n / 2), J = R.clone().addScaledVector(v, B * n / 2);
      e.rod([P.x, P.y, P.z - 0.17], [J.x, J.y, J.z - 0.17], 0.085, tt, void 0, 8);
      for (const F of [0.48, 1.05]) e.rod([P.x, P.y, P.z + F], [J.x, J.y, J.z + F], 0.032, tt, void 0, 8);
      for (let F = 0; F <= z; F += 3) {
        const Y = P.clone().lerp(J, F / z);
        e.rod([Y.x, Y.y, Y.z], [Y.x, Y.y, Y.z + 1.05], 0.032, tt, void 0, 8);
      }
    }
  };
  {
    const e = new G(), a = 62.02;
    e.box([36, -1, a - 0.14], [4.6, 9, 0.28], tt);
    for (const r of [33.9, 38.1])
      for (const M of [-5.3, 3.3]) {
        e.box([r, M, x + 0.06], [0.8, 0.8, 0.12], tt), e.rod([r, M, x + 0.12], [r, M, a - 0.28], 0.15, tt, void 0, 12);
        for (const n of [x + 1, x + 4.5, x + 8]) e.rod([r, M, n], [r < 36 ? 38.1 : 33.9, M, n + 2.5], 0.055, tt, void 0, 8);
      }
    for (const r of [33.7, 38.3]) kt(e, [[r, -5.5], [r, 3.5]], a);
    for (const r of [-5.5, 3.5]) {
      kt(e, [[33.7, r], [34.3, r]], a), kt(e, [[37.7, r], [38.3, r]], a);
      for (const M of [34.3, 37.7]) e.rod([M, r, a], [M, r, a + 2.3], 0.045, tt, void 0, 8);
      e.rod([34.3, r, a + 2.3], [37.7, r, a + 2.3], 0.045, tt, void 0, 8);
    }
    for (let r = 0; r < 6; r++) {
      const M = x + (a - x) * r / 6, n = x + (a - x) * (r + 1) / 6, [p, R] = r % 2 === 0 ? [[33.9, -2], [38.1, -2]] : [[38.1, 0.1], [33.9, 0.1]];
      S(e, p, R, M, n, 1.35), e.box([R[0], -0.95, n - 0.09], [1.45, 3.45, 0.18], tt);
    }
    for (const r of [33.9, 38.1]) for (const M of [-5.3, 3.3]) e.rod([r, M, a], [r, M, 65.3], 0.085, tt, void 0, 10);
    e.box([36, -1, 65.38], [5.1, 9.6, 0.18], tt), t.emit(e, "AMC_G04_WP_START_TOWER", t.wpMats, "waterpark");
    const u = new G();
    S(u, [5.15, -9], [13.15, -9], 47.04, x, 1.35), u.box([13.65, -9, x - 0.07], [1, 1.45, 0.14], tt), u.box([5.15, -10.3, 47], [1.4, 2.6, 0.08], tt), t.emit(u, "AMC_G04_WP_PUBLIC_ACCESS_STAIR", t.wpMats, "waterpark");
  }
  const q = {}, Z = Object.values(ao.routes).map((e) => ({
    radius: e.radius,
    points: d0(e.points, 0.6)
  })), H = t.tier === "high" ? 24 : t.tier === "medium" ? 16 : 10, I = new G(), y = new G();
  for (const [e, a] of Object.entries(ao.routes)) {
    const u = d0(a.points);
    q[e] = u;
    const r = a.radius, M = e === "BLUE" ? Vo : Mo;
    let n = u.length - 1;
    if (a.open_end) {
      let v = 0;
      for (; n > 1 && v < a.open_end; )
        v += u[n].distanceTo(u[n - 1]), n--;
    }
    t.emit(
      h0(u.slice(0, n + 1), r, M, !0, 0.065, H),
      `AMC_G04_WP_TUBE_${e}`,
      t.wpMats,
      "waterpark"
    ), n < u.length - 1 && t.emit(h0(u.slice(n), r, M, !1, 0.065, H / 2), `AMC_G04_WP_FLUME_${e}`, t.wpMats, "waterpark");
    const p = qo(u);
    let R = 0, T = -100;
    for (let v = 0; v < u.length; v++) {
      const z = u[v], [E, B, P] = p[v];
      if (v > 0 && (R += z.distanceTo(u[v - 1])), R - T > 2.6 && v > 1 && v < n - 1) {
        const J = [
          [r + 0.1, -0.04],
          [r + 0.1, 0.04],
          [r + 0.065, 0.04],
          [r + 0.065, -0.04]
        ].map(
          ([Y, k]) => Array.from({ length: 32 }, (dt, st) => {
            const rt = st * pt / 32, nt = z.clone().addScaledVector(P, k).addScaledVector(E, Math.cos(rt) * Y).addScaledVector(B, Math.sin(rt) * Y);
            return [nt.x, nt.y, nt.z];
          })
        ), F = I.v.length;
        I.loft(J, l0, !1);
        for (let Y = 0; Y < 32; Y++)
          I.f.push([F + 96 + Y, F + 96 + (Y + 1) % 32, F + (Y + 1) % 32, F + Y]), I.mi.push(l0), I.smooth.push(!0);
        T = R;
      }
    }
    for (let v = 12; v < n; v += 22) {
      const z = u[v], E = z.z - r - 0.4;
      if (e === "BOWL_EXIT" || E < 52) continue;
      const [B] = p[v];
      let P = null;
      for (const J of [-1, 1]) {
        const F = z.clone().addScaledVector(B, J * (r + 1.15));
        if (!(F.x > 3 && F.x < 39 && F.y > -11 && F.y < 11.5)) continue;
        let Y = Math.hypot(F.x - 24, F.y - 5) < 6;
        if (!Y)
          for (const k of Z) {
            for (const dt of k.points)
              if (dt.z > 51.3 && dt.z < E + k.radius && Math.hypot(F.x - dt.x, F.y - dt.y) < k.radius + 0.32) {
                Y = !0;
                break;
              }
            if (Y) break;
          }
        if (!Y) {
          P = F;
          break;
        }
      }
      P && (y.box([P.x, P.y, 51.44], [0.65, 0.65, 0.12], tt), y.rod([P.x, P.y, 51.5], [P.x, P.y, E - 0.13], 0.115, tt, void 0, 10), y.rod([P.x, P.y, E - 0.13], [z.x, z.y, E - 0.13], 0.1, tt, void 0, 10));
    }
  }
  t.emit(I, "AMC_G04_WP_PIPE_FLANGES", t.wpMats, "waterpark"), t.emit(y, "AMC_G04_WP_PIPE_SUPPORTS", t.wpMats, "waterpark");
  {
    const [e, a] = ao.bowl.center, u = ao.bowl.profile, r = ao.bowl.segments, M = [...u, ...[...u].reverse().map(([ot, ht]) => [ot + 0.09, ht - 0.09])], n = new G(), p = M.map(
      ([ot, ht]) => Array.from({ length: r }, (Lt, Tt) => [e + ot * Math.cos(Tt * pt / r), a + ot * Math.sin(Tt * pt / r), ht])
    ), R = n.v.length;
    n.loft(p, Mo, !1);
    const T = (M.length - 1) * r;
    for (let ot = 0; ot < r; ot++)
      n.f.push([R + T + ot, R + T + (ot + 1) % r, R + (ot + 1) % r, R + ot]), n.mi.push(Mo), n.smooth.push(!0);
    for (let ot = u.length; ot < M.length - 1; ot++)
      for (let ht = 0; ht < r; ht++) n.mi[ot * r + ht] = Math.floor(ht / 8) % 4 === 0 ? Mo : Vo;
    const v = n.buildGeometry(), z = q.BOWL_FEED, E = [...z.slice(-16), z[z.length - 1].clone().addScaledVector(z[z.length - 1].clone().sub(z[z.length - 2]).normalize(), 0.025)], B = qo(E), P = new G();
    P.loft(
      E.map((ot, ht) => {
        const [Lt, Tt] = B[ht];
        return Array.from({ length: 32 }, (Ct, $t) => {
          const St = $t * pt / 32, Wt = ot.clone().addScaledVector(Lt, Math.cos(St) * 0.935).addScaledVector(Tt, Math.sin(St) * 0.935);
          return [Wt.x, Wt.y, Wt.z];
        });
      }),
      0
    );
    const J = P.buildGeometry(), F = L0(v, J, "subtract");
    v.dispose(), J.dispose();
    const Y = F.index ? F.toNonIndexed() : F;
    Y !== F && F.dispose();
    const k = Y.getAttribute("position"), dt = [...u].reverse().map(([ot, ht]) => [ot + 0.09, ht - 0.09]), st = (ot, ht, Lt) => {
      let Tt = 1 / 0;
      for (let Ct = 0; Ct < Lt.length - 1; Ct++) {
        const [$t, St] = Lt[Ct], [Wt, lo] = Lt[Ct + 1], It = Wt - $t, no = lo - St, Kt = Math.max(0, Math.min(1, ((ot - $t) * It + (ht - St) * no) / (It * It + no * no || 1))), qt = Math.hypot(ot - ($t + Kt * It), ht - (St + Kt * no));
        qt < Tt && (Tt = qt);
      }
      return Tt;
    }, rt = [], nt = [];
    for (let ot = 0; ot + 2 < k.count; ot += 3) {
      const ht = (k.getX(ot) + k.getX(ot + 1) + k.getX(ot + 2)) / 3 - e, Lt = (k.getY(ot) + k.getY(ot + 1) + k.getY(ot + 2)) / 3 - a, Tt = (k.getZ(ot) + k.getZ(ot + 1) + k.getZ(ot + 2)) / 3, Ct = Math.hypot(ht, Lt), $t = st(Ct, Tt, dt) + 1e-4 < st(Ct, Tt, u), St = (Math.atan2(Lt, ht) % pt + pt) % pt, Wt = Math.floor(St / pt * r);
      (!$t || Math.floor(Wt / 8) % 4 === 0 ? rt : nt).push(ot, ot + 1, ot + 2);
    }
    const at = new Uint32Array([...rt, ...nt]);
    Y.setIndex(new W.BufferAttribute(at, 1)), Y.clearGroups(), rt.length && Y.addGroup(0, rt.length, 0), nt.length && Y.addGroup(rt.length, nt.length, 1);
    const yt = new W.Mesh(Y, [t.wpMats[Mo], t.wpMats[Vo]]);
    yt.name = "AMC_G04_WP_VORTEX_BOWL", yt.castShadow = !0, yt.receiveShadow = !0, _.add(yt);
    const bt = new G();
    for (let ot = 0; ot < 12; ot++) {
      if (ot === 6 || ot === 8 || ot === 9) continue;
      const ht = ot * pt / 12, Lt = 5.55, Tt = e + Lt * Math.cos(ht), Ct = a + Lt * Math.sin(ht);
      bt.rod([Tt, Ct, 51.4], [Tt, Ct, 58.75], 0.105, tt, void 0, 10), bt.box([Tt, Ct, 51.44], [0.6, 0.6, 0.12], tt), bt.rod([Tt, Ct, 54], [e + 3.3 * Math.cos(ht), a + 3.3 * Math.sin(ht), 57.3], 0.075, tt, void 0, 8);
    }
    t.emit(bt, "AMC_G04_WP_BOWL_FRAME", t.wpMats, "waterpark");
    const Et = new G();
    Et.prism(Zt(9, 2.4, 0.14), 0, 0.12, vo);
    for (const ot of [-1.09, 1.09]) Et.roundedBox([0, ot, 0.55], [9, 0.22, 0.9], 0.08, tt);
    Et.roundedBox([-4.39, 0, 0.55], [0.22, 2.4, 0.9], 0.08, tt), Et.prism(Zt(8.6, 1.94, 0.14), 0.7, 0.73, Fo);
    for (const [ot, ht] of [["BLUE", -6], ["BOWL", 5]])
      t.emit(Et, `AMC_G04_WP_RUNOUT_${ot}`, t.wpMats, "waterpark", [7, ht, 51.35]);
    const vt = new G();
    for (const ot of [-6, 5]) for (const ht of [4, 5, 6, 7, 8, 9, 10]) vt.box([ht, ot + 1.5, 51.405], [0.045, 0.25, 0.025], mt);
    t.emit(vt, "AMC_G04_WP_RUNOUT_DRAINS", t.wpMats, "waterpark");
  }
  {
    const e = new G();
    for (const [u, r] of [[4, 0], [30, 11], [15, 11]]) {
      e.box([u, r, 52.05], [1, 0.38, 1.3], tt);
      for (let M = 0; M < 6; M++) e.box([u, r - 0.2, 51.64 + M * 0.16], [0.86, 0.028, 0.055], Vt);
    }
    t.emit(e, "AMC_G04_WP_SERVICE_LOCKERS", t.wpMats, "waterpark");
    const a = new G();
    for (const [u, r] of [[4, -10.8], [4, 11.4], [38, -10.8], [38, 11.4]])
      a.rod([u, r, 51.4], [u, r, 54.1], 0.055, tt, void 0, 10), a.box([u, r, 54.15], [0.4, 0.4, 0.12], y0);
    t.emit(a, "AMC_G04_WP_DECK_LIGHTS", t.wpMats, "waterpark");
    for (const u of [-1, 1])
      for (const r of [-106, -102, -98, -94, -90]) s("LOUNGER", [r, u * 9, 50.84], u > 0 ? 0 : Math.PI);
  }
  for (const [e, a] of l.entries()) {
    const u = f[e];
    if (!u || !a.length) continue;
    const r = m0(u, t.amMats), M = Io(`AMC_G04_AM_INST_${e}`, r.geometry, r.material, a);
    (e === "BALCONY_CHAIR" || e === "BALCONY_TABLE" || e === "BIN" || e === "LIFERING") && (M.castShadow = !1), o.add(M);
  }
}
const Fe = { windlasses: [[147, -3], [147, 3]], bollards: [[140, -7], [140, 7], [150, -5], [150, 5], [156, -2.5], [156, 2.5]], aft_stations: [[-149, -13], [-149, 13], [-154, -8], [-154, 8]], anchors: [[138, -1, 10], [138, 1, 10]], pods: [[-136, -7], [-136, 7]] }, Ue = {
  equipment: Fe
}, go = Ue, Pt = 0, Gt = 1, ho = 2, $o = 3, So = 4, Ve = 5, Ho = 6, $e = 7, He = 8, Wo = 9;
function _0(t, c, o, f = 0.12) {
  const l = new W.Vector3(...c), s = new W.Vector3(...o), d = s.clone().sub(l).normalize(), A = new W.Vector3().crossVectors(d, new W.Vector3(0, 0, 1)).normalize(), i = Math.max(2, Math.floor(s.distanceTo(l) / 0.23));
  for (let _ = 0; _ < i; _++) {
    const m = l.clone().lerp(s, _ / (i - 1)), h = _ % 2 ? A : new W.Vector3(0, 0, 1), b = Array.from({ length: 12 }, (C, U) => {
      const x = U * pt / 12, S = m.clone().addScaledVector(d, 0.17 * Math.cos(x)).addScaledVector(h, f * Math.sin(x));
      return [S.x, S.y, S.z];
    });
    for (let C = 0; C < 12; C++) t.rod(b[C], b[(C + 1) % 12], 0.032, Gt, void 0, 6);
  }
}
function We(t, c) {
  const o = c.bvh, f = (i, _, m) => {
    const h = new W.Ray(i, _.clone().normalize()), b = o.raycastFirst(h, W.DoubleSide);
    if (!b || b.distance > m) return null;
    const C = b.face ? b.face.normal.clone() : new W.Vector3(0, 0, 1);
    return C.dot(h.direction) > 0 && C.negate(), { point: b.point.clone(), normal: C.normalize() };
  }, l = (i, _, m, h, b = "outfitting") => {
    const C = f(new W.Vector3(m, h, 30), new W.Vector3(0, 0, -1), 40), U = C ? C.point : new W.Vector3(m, h, 23.6), x = C ? C.normal : new W.Vector3(0, 0, 1);
    t.emit(i, _, t.outMats, b, [U.x, U.y, U.z]).quaternion.setFromUnitVectors(new W.Vector3(0, 0, 1), x);
  };
  go.equipment.windlasses.forEach(([i, _], m) => {
    const h = new G();
    h.box([0, 0, 0.14], [3.4, 2, 0.28], Ho);
    for (const b of [-0.7, 0.7]) {
      h.box([0, b, 0.6], [0.4, 0.25, 0.9], Pt), h.rod([0, b - 0.28, 1.08], [0, b + 0.28, 1.08], 0.63, ho, void 0, 24), h.rod([0, b - 0.3, 1.08], [0, b + 0.3, 1.08], 0.26, Gt, void 0, 20);
      for (let C = 0; C < 18; C++) {
        const U = C * Math.PI / 9;
        h.box([0.61 * Math.cos(U), b, 1.08 + 0.61 * Math.sin(U)], [0.13, 0.34, 0.13], Gt);
      }
    }
    h.rod([0, -1.15, 1.08], [0, 1.15, 1.08], 0.12, ho, void 0, 12), h.box([-1, 0, 0.7], [1, 0.9, 0.8], Pt);
    for (let b = 0; b < 7; b++) h.box([-1.52, 0, 0.4 + b * 0.1], [0.04, 0.75, 0.03], Gt);
    _0(h, [0.65, 0.7, 0.4], [4, 0.7, 0.15]), _0(h, [0.65, -0.7, 0.4], [4, -0.7, 0.15]), l(h, `AMC_OUT_WINDLASS_${m}`, i, _);
  }), [...go.equipment.bollards, ...go.equipment.aft_stations].forEach(([i, _], m) => {
    const h = new G();
    h.box([0, 0, 0.08], [1.7, 0.85, 0.16], Pt);
    for (const b of [-0.48, 0.48])
      h.rod([b, 0, 0.16], [b, 0, 1], 0.22, Gt, void 0, 16), h.rod([b, 0, 0.94], [b, 0, 1.06], 0.3, Gt, void 0, 16);
    l(h, `AMC_OUT_BOLLARD_${m}`, i, _);
  }), [[142, -4], [142, 4], [-146, -12], [-146, 12]].forEach(([i, _], m) => {
    const h = new G();
    h.box([0, 0, 0.1], [2.4, 1.5, 0.2], Ho);
    for (const b of [-0.52, 0.52])
      h.box([0, b, 0.55], [0.32, 0.24, 0.85], Pt), h.rod([0, b - 0.12, 0.95], [0, b + 0.12, 0.95], 0.59, ho, void 0, 20);
    h.rod([0, -0.58, 0.95], [0, 0.58, 0.95], 0.34, Gt, void 0, 24);
    for (let b = 0; b < 11; b++) {
      const C = b * 0.08 - 0.4;
      h.rod([0, C, 0.95], [0, C + 0.03, 0.95], 0.36, Ve, void 0, 20);
    }
    l(h, `AMC_OUT_MOORING_WINCH_${m}`, i, _);
  }), [[154, -3], [154, 3], [144, -8], [144, 8], [-154, -11], [-154, 11]].forEach(([i, _], m) => {
    const h = new G();
    h.box([0, 0, 0.07], [1.55, 0.7, 0.14], Pt);
    for (const b of [-0.5, 0.5]) h.rod([b, 0, 0.14], [b, 0, 0.74], 0.17, Gt, void 0, 16);
    h.rod([-0.5, 0, 0.75], [0.5, 0, 0.75], 0.12, ho, void 0, 12), l(h, `AMC_OUT_FAIRLEAD_${m}`, i, _);
  }), [[140, 0], [151, 0], [-149, 0], [-146, -5], [-146, 5]].forEach(([i, _], m) => {
    const h = new G();
    h.box([0, 0, 0.13], [1.8, 1.35, 0.26], Pt), h.box([0, 0, 0.285], [1.68, 1.23, 0.05], Ho);
    for (const b of [-0.47, 0.47]) h.rod([-0.2, b, 0.34], [0.2, b, 0.34], 0.028, ho, void 0, 8);
    l(h, `AMC_OUT_HATCH_${m}`, i, _);
  }), [[139, -5], [139, 5], [-145, -7], [-145, 7]].forEach(([i, _], m) => {
    const h = new G();
    h.rod([0, 0, 0], [0, 0, 1.3], 0.2, Pt, void 0, 20), h.rod([0, 0, 1.26], [0, 0, 1.48], 0.47, Pt, void 0, 24);
    for (let b = 0; b < 12; b++) {
      const C = b * Math.PI / 6;
      h.rod([0.35 * Math.cos(C), 0.35 * Math.sin(C), 1.05], [0.35 * Math.cos(C), 0.35 * Math.sin(C), 1.25], 0.018, Gt, void 0, 6);
    }
    l(h, `AMC_OUT_VENT_${m}`, i, _);
  });
  {
    const i = new G();
    for (const b of [-1, 1]) {
      const C = [];
      for (let U = 138; U <= 158; U++) {
        const x = f(new W.Vector3(U, b * 35, 22), new W.Vector3(0, -b, 0), 35);
        if (!x) continue;
        const S = x.point.y * 0.94, q = f(new W.Vector3(U, S, 30), new W.Vector3(0, 0, -1), 40);
        q && C.push(q.point);
      }
      for (let U = 0; U < C.length - 1; U++) {
        const x = C[U], S = C[U + 1];
        for (const q of [0.4, 0.75, 1.1]) i.rod([x.x, x.y, x.z + q], [S.x, S.y, S.z + q], 0.028, Pt, void 0, 6);
        i.rod([x.x, x.y, x.z], [x.x, x.y, x.z + 1.1], 0.035, Pt, void 0, 8);
      }
    }
    t.emit(i, "AMC_OUT_FORE_RAIL", t.outMats, "outfitting");
    const _ = f(new W.Vector3(157, 0, 30), new W.Vector3(0, 0, -1), 40), m = _ ? _.point : new W.Vector3(157, 0, 21.8), h = new G();
    h.rod([0, 0, 0], [0, 0, 5.1], 0.085, Pt, 0.025, 12), h.rod([0, -1.1, 3.5], [0, 1.1, 3.5], 0.03, Pt, void 0, 8), t.emit(h, "AMC_OUT_JACKSTAFF", t.outMats, "outfitting", [m.x, m.y, m.z]);
  }
  for (const [i, _, m] of go.equipment.anchors) {
    const h = f(new W.Vector3(i, _ * 40, m), new W.Vector3(0, -_, 0), 45);
    if (!h) continue;
    const { point: b, normal: C } = h, U = new W.Vector3(0, 0, 1), x = U.clone().addScaledVector(C, -U.dot(C)).normalize(), S = new W.Vector3().crossVectors(C, x).normalize(), q = new W.Matrix4().makeBasis(S, C, x), Z = new G();
    Z.rod([0, -0.02, 0.1], [0, 0.06, 0.1], 0.66, Gt, void 0, 32);
    for (let y = 0; y < 32; y++) {
      const e = y * pt / 32, a = (y + 1) * pt / 32;
      Z.rod([0.86 * Math.cos(e), 0.12, 0.1 + 0.86 * Math.sin(e)], [0.86 * Math.cos(a), 0.12, 0.1 + 0.86 * Math.sin(a)], 0.075, Pt, void 0, 8);
    }
    Z.box([0, 0.31, -0.45], [0.23, 0.24, 2.05], Gt), Z.rod([-0.75, 0.3, -1.25], [0.75, 0.3, -1.25], 0.18, Gt, void 0, 16);
    for (const y of [-1, 1])
      Z.loft(
        [
          [[y * 0.25, 0.1, -1.35], [y * 0.85, 0.1, -1.3], [y * 0.9, 0.6, -0.4], [y * 0.5, 0.6, -0.3]],
          [[y * 0.25, 0.24, -1.45], [y * 0.85, 0.24, -1.4], [y * 0.9, 0.74, -0.5], [y * 0.5, 0.74, -0.4]]
        ],
        Gt,
        !0,
        !1
      );
    const H = b.clone().addScaledVector(C, 0.035);
    t.emit(Z, `AMC_OUT_ANCHOR_${_ > 0 ? "P" : "S"}`, t.outMats, "outfitting", [H.x, H.y, H.z]).quaternion.setFromRotationMatrix(q);
  }
  const s = [];
  for (const [i, _] of go.equipment.pods) {
    const m = _ > 0 ? "P" : "S", h = _ > 0 ? "p" : "s", [, b, C, , U, x] = At.section(i), S = W.MathUtils.clamp((Math.abs(_) - x) / Math.max(1e-6, U - x), 0, 1), q = b + (C - b) * Math.sqrt(1 - S * S) - 0.1, Z = fo(`AMC_OUT_POD_${m}`, t.group("propulsion"), [i, _, q]), H = new G();
    H.rod([0, 0, -0.04], [0, 0, 0.15], 0.85, So, void 0, 32), H.loft(
      [-0.05, -1.55].map((e) => [[-1, -0.32, e], [1, -0.32, e], [1, 0.32, e], [-1, 0.32, e]]),
      So,
      !0,
      !1
    ), H.loft(
      [
        [-2.3, 0.12],
        [-1.8, 0.65],
        [-0.5, 0.86],
        [1, 0.8],
        [1.65, 0.46]
      ].map(
        ([e, a]) => Array.from({ length: 32 }, (u, r) => [e, a * Math.cos(r * pt / 32), -2 + a * Math.sin(r * pt / 32)])
      ),
      So
    ), t.emit(H, `AMC_OUT_POD_${m}_HOUSING`, t.outMats, "propulsion", [0, 0, 0], 0, Z.content);
    const I = fo(`AMC_OUT_PROP_${m}`, Z.content, [1.85, 0, -2]), y = new G();
    y.rod([-0.12, 0, 0], [0.72, 0, 0], 0.4, $o, 0.1, 32);
    for (let e = 0; e < 5; e++) {
      const a = e * pt / 5;
      y.loft(
        [
          [0.3, 0.2, 0, 0.7],
          [0.65, 0.48, 0.12, 0.5],
          [1.15, 0.64, 0.3, 0.3],
          [1.48, 0.44, 0.5, 0.15],
          [1.55, 0.16, 0.58, 0.1]
        ].map(
          ([u, r, M, n]) => Array.from({ length: 12 }, (p, R) => {
            const T = R * pt / 12, v = r * Math.cos(T), z = 0.055 * Math.sin(T), E = v * Math.sin(n) + z * Math.cos(n), B = v * Math.cos(n) - z * Math.sin(n) + M;
            return [E, u * Math.cos(a) - B * Math.sin(a), u * Math.sin(a) + B * Math.cos(a)];
          })
        ),
        $o
      );
    }
    t.emit(y, `AMC_OUT_PROP_${m}_BLADES`, t.outMats, "propulsion", [0, 0, 0], 0, I.content), s.push({
      side: h,
      podPivot: Z.joint,
      propPivot: I.joint,
      pivotSceneM: [_, q, i],
      propSceneM: [_, q - 2, i + 1.85]
    });
  }
  const d = [], A = t.group("stabilizers");
  for (const i of [1, -1]) {
    const _ = i > 0 ? "PORT" : "STARBOARD", m = -15.25, h = -5.6, [, b, C, , U, x] = At.section(m), S = W.MathUtils.clamp((h - b) / (C - b), 0, 1), q = x + (U - x) * Math.sqrt(1 - S * S), Z = new G();
    Z.box([m, i * (q - 0.15), h], [4.2, 0.45, 0.95], Gt), t.emit(Z, `AMC_STABILIZER_BOX_${_}`, t.outMats, "stabilizers", [0, 0, 0], 0, A);
    const H = fo(`FIN_${_}`, A, [m, i * (q - 0.12), h]), I = new G();
    I.rod([0, -i * 0.25, 0], [0, i * 0.35, 0], 0.28, ho, void 0, 20);
    const y = 24, e = [
      [0.05, 1.75, 0.26],
      [1.4, 1.55, 0.21],
      [3, 1.32, 0.15],
      [4.2, 1.05, 0.09]
    ];
    I.loft(
      e.map(
        ([u, r, M]) => Array.from({ length: y }, (n, p) => {
          const R = p * pt / y, T = r * Math.cos(R), v = M * Math.sin(R) * (1 - 0.25 * Math.cos(R));
          return [T, i * u, v];
        })
      ),
      So,
      !0,
      !0
    );
    const a = t.emit(I, `FIN_${_}_FOIL`, t.outMats, "stabilizers", [0, 0, 0], 0, H.content);
    a && (a.material = Array.isArray(a.material) ? a.material.map((u) => u.clone()) : a.material.clone()), d.push({ side: i > 0 ? "p" : "s", finPivot: H.joint });
  }
  for (const i of [-1, 1]) {
    const _ = new G();
    _.box([0, 0, 0], [0.6, 0.45, 0.16], Pt), _.rod([0, 0, 0.08], [0, 0, 0.32], 0.14, i > 0 ? $e : He, void 0, 20), t.emit(_, `AMC_OUT_NAV_${i > 0 ? "PORT_RED" : "STARBOARD_GREEN"}`, t.outMats, "outfitting", [114, i * 23.18, 33.1]);
  }
  {
    const i = new G();
    i.rod([0, 0, 0], [0, 0, 4.7], 0.055, Pt, 0.025, 12), t.emit(i, "AMC_OUT_ENSIGN_STAFF", t.outMats, "outfitting", [-141.5, 0, 43.48]);
    const _ = new G(), m = 16, h = 8;
    for (const x of [-1, 1])
      for (let S = 0; S <= h; S++)
        for (let q = 0; q <= m; q++) {
          const Z = q / m, H = S / h;
          _.v.push([-2.4 * Z, 0.19 * Math.sin(Z * 7 + H * 0.5) * Z + x * 6e-3, 1.5 * H - 0.12 * Z]);
        }
    const b = (m + 1) * (h + 1);
    for (let x = 0; x < h; x++)
      for (let S = 0; S < m; S++) {
        const q = x * (m + 1) + S, Z = [q, q + 1, q + m + 2, q + m + 1];
        _.f.push(Z, [...Z].reverse().map((H) => b + H)), _.mi.push(Wo, Wo), _.smooth.push(!0, !0);
      }
    const C = [
      ...Array.from({ length: m + 1 }, (x, S) => S),
      ...Array.from({ length: h }, (x, S) => (S + 1) * (m + 1) + m),
      ...Array.from({ length: m }, (x, S) => h * (m + 1) + (m - 1 - S)),
      ...Array.from({ length: h - 1 }, (x, S) => (h - 1 - S) * (m + 1))
    ];
    for (let x = 0; x < C.length; x++) {
      const S = C[x], q = C[(x + 1) % C.length];
      _.f.push([S, q, q + b, S + b]), _.mi.push(Wo), _.smooth.push(!1);
    }
    t.emit(_, "AMC_OUT_ENSIGN_CLOTH", t.outMats, "outfitting", [-141.5, 0, 46.55]);
    const U = new G();
    for (const [x, S, q] of [[-0.42, 1.13, 0.22], [-0.82, 1.38, 0.075], [-1, 1.18, 0.075], [-1, 0.94, 0.075], [-0.82, 0.75, 0.075]])
      for (const Z of [-1, 1]) {
        const H = 0.19 * Math.sin(-x / 2.4 * 7 + S / 1.5 * 0.5) * (-x / 2.4) + Z * 0.014, I = Array.from({ length: 10 }, (y, e) => {
          const a = e % 2 === 0 ? q : q * 0.4;
          return [x + a * Math.sin(e * Math.PI / 5), S + a * Math.cos(e * Math.PI / 5)];
        });
        U.loft([-4e-3, 4e-3].map((y) => I.map(([e, a]) => [e, H + y, a])), $o, !0, !1);
      }
    t.emit(U, "AMC_OUT_ENSIGN_STARS", t.outMats, "outfitting", [-141.5, 0, 46.55]);
  }
  return { pods: s, fins: d };
}
const je = [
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
function Ke(t) {
  return [
    { name: "INT_ENGINE_STEEL", rgb: [0.22, 0.27, 0.33], metal: 0.72, rough: 0.34 },
    { name: "INT_COPPER_COIL", rgb: [0.84, 0.42, 0.14], metal: 0.78, rough: 0.26, emissive: [0.18, 0.08, 0.02], emissiveIntensity: 0.25 },
    { name: "INT_HYDRAULIC_GOLD", rgb: [0.92, 0.62, 0.08], metal: 0.55, rough: 0.28, emissive: [0.25, 0.14, 0.02], emissiveIntensity: 0.35 },
    { name: "INT_SENSOR_TEAL", rgb: [0.06, 0.76, 0.88], metal: 0.25, rough: 0.26, emissive: [0.05, 0.52, 0.68], emissiveIntensity: 0.65 },
    { name: "INT_CTRL_RED", rgb: [0.85, 0.16, 0.14], metal: 0.2, rough: 0.35, emissive: [0.35, 0.04, 0.03], emissiveIntensity: 0.35 },
    { name: "INT_POWER_AMBER", rgb: [0.96, 0.58, 0.08], metal: 0.15, rough: 0.38, emissive: [0.42, 0.22, 0.02], emissiveIntensity: 0.38 }
  ].map((o) => {
    const f = Ot({
      name: o.name,
      linearRgb: o.rgb,
      metalness: o.metal ?? 0.3,
      roughness: o.rough ?? 0.35,
      emissiveRgb: o.emissive,
      emissiveIntensity: o.emissiveIntensity ?? 0,
      backfaceCull: !1
    });
    return t.mats[o.name] = f, f;
  });
}
function p0(t, c) {
  c.updateMatrixWorld(!0), t.updateMatrixWorld(!0);
  const o = new W.Vector3();
  return t.getWorldPosition(o), c.worldToLocal(o);
}
function u0(t, c, o, f, l, s, d, A) {
  const i = l * 1.45, _ = c + 1.6;
  t.box([c, o, f - 1.5], [i + 5.6, 4.2, 0.6], s), t.box([_, o, f + 0.1], [i, 2.8, 2.5], s);
  for (let b = 0; b < l; b++) {
    const C = _ - i * 0.42 + b * (i * 0.84 / Math.max(1, l - 1));
    t.rod([C, o - 0.55, f + 1.15], [C, o - 1.15, f + 2.35], 0.34, d, void 0, 10), t.rod([C, o + 0.55, f + 1.15], [C, o + 1.15, f + 2.35], 0.34, d, void 0, 10);
  }
  const m = _ - i * 0.5 - 3.6, h = _ - i * 0.5 - 0.3;
  t.rod([m, o, f + 0.2], [h, o, f + 0.2], 1.55, d, void 0, 18), t.box([(m + h) * 0.5, o, f + 1.95], [2.4, 1.8, 0.55], A);
}
function qe(t, c, o, f) {
  const l = Ke(t), [s, d, A, i, _, m] = [0, 1, 2, 3, 4, 5], h = [], b = [], C = [], U = o.map((I) => ({ side: I.side, pos: p0(I.podPivot, t.root) })), x = f.map((I) => ({ side: I.side, pos: p0(I.finPivot, t.root) })), S = U.length > 0 ? U : [
    { side: "p", pos: new W.Vector3(-136, 7, -4.5) },
    { side: "s", pos: new W.Vector3(-136, -7, -4.5) }
  ];
  {
    const I = "internal_propulsion_plant", y = new G();
    for (const e of [-6.2, 6.2])
      u0(y, -58, e, 0.2, 7, s, d, A);
    for (const e of [-7, 0, 7])
      u0(y, -77, e, 0.2, 6, s, d, A);
    y.box([-90, 0, 1.4], [4.6, 8.8, 3.8], s), y.box([-90, 0, 3.55], [4, 8, 0.55], m), y.box([-87.6, 0, 2], [0.25, 6.8, 0.65], i);
    for (const e of S) {
      const a = e.pos.y;
      y.box([-102.5, a, 1.4], [5.4, 3.8, 3.6], s), y.box([-102.5, a, 3.45], [4.6, 3, 0.5], i), y.box([-108.2, a, 0.9], [3.6, 3.4, 2.8], d);
      for (const M of [-0.5, 0, 0.5])
        y.rod([-92.3, a * 0.45 + M, 2.2], [-99.8, a + M, 2.2], 0.16, m, void 0, 8);
      const u = e.pos.z + 5.05, r = e.pos.x + 2.35;
      for (const [M, n] of [-0.55, 0, 0.55].entries()) {
        const p = M === 1 ? m : d;
        y.rod([-110, a + n, 1.2], [r, a + n, u], 0.18, p, void 0, 10);
      }
      for (const M of [-118, -126]) {
        const n = (M + 110) / (r + 110), p = 1.2 + (u - 1.2) * n;
        y.box([M, a, p - 0.3], [0.9, 1.8, 0.9], s);
      }
    }
    t.emit(y, "AMC_INT_PROPULSION_PLANT_BODY", l, I);
  }
  {
    const I = "internal_steering_drive";
    for (const y of S) {
      const { x: e, y: a, z: u } = y.pos, r = u + 3.4, M = -2 - (r - u), n = new G();
      n.ring([e, a], 2.65, 2.65, r - 0.35, r + 0.45, 0.45, s, 32), n.rod([e, a, u + 0.08], [e, a, r - 0.35], 1.02, s, 1.12, 24);
      for (let z = 0; z < 4; z++) {
        const E = z * Math.PI / 2, B = e + 2.65 * Math.cos(E), P = a + 2.65 * Math.sin(E);
        n.rod([B, P, r + 0.3], [B, P, r + 1.95], 0.52, A, void 0, 14);
      }
      n.ring([e, a], 1.25, 1.25, r + 0.75, r + 2.35, 0.22, s, 28), n.box([e + 2.05, a, r + 1.65], [1.4, 1.5, 1.3], m), t.emit(n, `AMC_INT_STEER_STATOR_${y.side}`, l, I);
      const p = fo(`AMC_INT_STEER_YOKE_${y.side}_PIVOT`, t.group(I), [e, a, r]), R = new G();
      R.box([0, 0, 0.25], [4.3, 1.1, 0.5], A), R.box([1.9, 0, 0.55], [0.75, 1.4, 0.6], i);
      for (const z of [0.95, 1.42, 1.88])
        R.rod([0, 0, z], [0, 0, z + 0.28], 0.88, d, void 0, 24);
      R.rod([0, 0, 0.4], [0, 0, 2.25], 0.52, s, void 0, 18), R.rod([0, 0, M + 0.3], [0, 0, 0.45], 0.36, m, void 0, 16), R.rod([-1.25, 0, M], [1.05, 0, M], 0.56, d, void 0, 24), R.rod([-1.45, 0, M], [-1.25, 0, M], 0.42, s, 0.56, 20), R.rod([1.05, 0, M], [1.25, 0, M], 0.56, s, 0.42, 20), t.emit(R, `AMC_INT_STEER_YOKE_${y.side}_BODY`, l, I, [0, 0, 0], 0, p.content), b.push({ side: y.side, joint: p.joint });
      const T = fo(
        `AMC_INT_POD_MOTOR_${y.side}_PIVOT`,
        p.content,
        [0, 0, M]
      ), v = new G();
      v.rod([-1.05, 0, 0], [0.95, 0, 0], 0.34, A, void 0, 16), v.box([0, 0, 0], [1.65, 0.78, 0.22], i), v.rod([0.95, 0, 0], [1.78, 0, 0], 0.22, s, void 0, 16), t.emit(v, `AMC_INT_POD_MOTOR_${y.side}_ROTOR`, l, I, [0, 0, 0], 0, T.content), h.push({ side: y.side, joint: T.joint });
    }
  }
  {
    const I = "internal_stabilizer_drive", y = x.length > 0 ? x : [
      { side: "p", pos: new W.Vector3(-15.25, 17.6, -5.6) },
      { side: "s", pos: new W.Vector3(-15.25, -17.6, -5.6) }
    ], e = y.reduce((r, M) => r + M.pos.x, 0) / y.length, a = y.reduce((r, M) => r + M.pos.z, 0) / y.length + 1.2, u = new G();
    u.box([e, 0, a], [5.8, 7.6, 2.8], s), u.box([e, 0, a + 1.65], [4.8, 6.2, 0.5], A);
    for (const r of y) {
      const M = r.pos.y >= 0 ? 1 : -1, n = r.pos.y - M * 3.8;
      u.rod([e, M * 3.8, a], [r.pos.x, n, r.pos.z + 0.6], 0.24, A, void 0, 10), u.box([r.pos.x, n, r.pos.z + 0.5], [3.6, 3.2, 2.4], s), u.rod([r.pos.x + 1.1, n, r.pos.z + 1.9], [r.pos.x, n, r.pos.z], 0.34, A, void 0, 12), u.rod([r.pos.x - 1.1, n, r.pos.z + 1.9], [r.pos.x, n, r.pos.z], 0.34, A, void 0, 12);
    }
    t.emit(u, "AMC_INT_STAB_HPU", l, I);
    for (const r of y) {
      const M = r.pos.y >= 0 ? 1 : -1, n = r.pos.y - M * 3.2, p = fo(`AMC_INT_STAB_ROCKER_${r.side}_PIVOT`, t.group(I), [r.pos.x, n, r.pos.z]), R = new G();
      R.rod([0, -M * 1.4, 0], [0, M * 2.8, 0], 0.44, d, void 0, 16), R.box([0, 0, 0], [2.4, 0.9, 0.7], A), t.emit(R, `AMC_INT_STAB_ROCKER_${r.side}_ARM`, l, I, [0, 0, 0], 0, p.content), C.push({ side: r.side, joint: p.joint });
    }
  }
  const q = x0.mast.base, Z = [q[0] - 4, 0, Math.max(24, q[2] - 5.5)], H = [0, 0, 6.2];
  {
    const I = "internal_sensors_controller", y = new G();
    y.box(Z, [4.2, 6.4, 2.8], s), y.box([Z[0], 0, Z[2] + 1.65], [3.6, 5.6, 0.5], _), y.box([Z[0] + 2.2, 0, Z[2] + 0.5], [0.3, 4.8, 0.65], i), y.box(H, [4.6, 4.6, 2.2], s), y.ring([H[0], H[1]], 1.9, 1.9, H[2] + 1.1, H[2] + 2.2, 0.35, i, 32), y.rod([H[0], H[1], H[2] + 1.1], [H[0], H[1], H[2] + 2.9], 0.58, _, void 0, 16);
    for (const e of S)
      y.box([e.pos.x + 2.8, e.pos.y, e.pos.z + 5.8], [1.4, 1.6, 1.2], i);
    for (const e of x) {
      const a = e.pos.y >= 0 ? 1 : -1;
      y.box([e.pos.x, e.pos.y - a * 3.8, e.pos.z + 2.2], [1.3, 1.4, 0.9], i);
    }
    t.emit(y, "AMC_INT_SENSORS_AND_CONTROLLERS", l, I);
  }
  {
    const I = "internal_control_wiring", y = new G(), e = 4.6, a = Z[0];
    y.rod([a, 1.4, Z[2]], [a, 1.4, e], 0.24, i, void 0, 10), y.rod([a, -1.4, Z[2]], [a, -1.4, e], 0.24, m, void 0, 10), y.rod([a, 1.4, e], [-102.5, 1.4, e], 0.26, i, void 0, 10), y.rod([a, -1.4, e], [-90, -1.4, e], 0.26, m, void 0, 10), y.rod([H[0], 1.4, e], [H[0], 0, H[2] + 1.1], 0.22, i, void 0, 10);
    for (const u of x) {
      const r = u.pos.y >= 0 ? 1 : -1, M = u.pos.y - r * 3.8;
      y.rod([u.pos.x, 1.4, e], [u.pos.x, M, e], 0.2, i, void 0, 8), y.rod([u.pos.x, M, e], [u.pos.x, M, u.pos.z + 2.2], 0.2, i, void 0, 8), y.rod([u.pos.x + 0.6, -1.4, e], [u.pos.x + 0.6, M, u.pos.z + 1.5], 0.2, m, void 0, 8);
    }
    y.rod([-90, -1.4, e], [-90, 0, 3.6], 0.24, m, void 0, 10);
    for (const u of S)
      y.rod([-102.5, 1.4, e], [-102.5, u.pos.y, 3.5], 0.2, i, void 0, 8), y.rod([-102.5, u.pos.y, 3.5], [u.pos.x + 2.8, u.pos.y, u.pos.z + 5.8], 0.22, i, void 0, 8);
    t.emit(y, "AMC_INT_CONTROL_POWER_WIRING", l, I);
  }
  for (const I of je) {
    const y = t.componentGroups.get(I.id);
    y && c.register(I.id, I.label, I.category, y, I.explode, void 0, "teaching-internal");
  }
  return {
    syncFromExternal({ podPortDeg: I, podStarboardDeg: y, finPortDeg: e, finStarboardDeg: a, shaftSpinRad: u }) {
      for (const r of b) {
        const M = r.side === "p" ? I : y;
        M !== void 0 && (r.joint.rotation.y = W.MathUtils.degToRad(M));
      }
      for (const r of C) {
        const M = r.side === "p" ? e : a;
        M !== void 0 && (r.joint.rotation.x = -W.MathUtils.degToRad(M));
      }
      if (u !== void 0)
        for (const r of h) r.joint.rotation.z = u;
    },
    syncFromPivots() {
      for (const I of b) {
        const y = o.find((e) => e.side === I.side);
        y && (I.joint.rotation.y = y.podPivot.rotation.y);
      }
      for (const I of h) {
        const y = o.find((e) => e.side === I.side);
        y && (I.joint.rotation.z = y.propPivot.rotation.z);
      }
      for (const I of C) {
        const y = f.find((e) => e.side === I.side);
        y && (I.joint.rotation.x = y.finPivot.rotation.x);
      }
    }
  };
}
const Ye = [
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
function Je(t) {
  const c = new W.Group();
  c.name = "ADORA_MAGIC_CITY_PURE_CODE";
  const o = C0("ADORA_MAGIC_CITY_CONTRACT_FRAME");
  c.add(o);
  const f = new z0(o, t?.geometryTier), l = _e(f), s = ge(f, l);
  ye(f);
  const d = ve(f);
  Be(f, l);
  const { pods: A, fins: i } = We(f, s);
  v0(l.hullMesh, [0, 1, 2], {
    keel: -8.26,
    top: 22,
    soil: 0.42,
    drains: [
      [142, 8.4],
      [-137, 12],
      [-61, 10],
      [33, 12.4]
    ]
  }), S0(
    c,
    /_INST_(BALCONY_|CHAIR|TABLE|SOFA|LAMP|BIN|LOUNGER|PLANTER)|_BOATS_METAL|_WP_PIPE_FLANGES|_GALLERY_BARS|_VENT_SLATS/,
    /_WHITE_RAIL|_PROMENADE_MULLIONS|_FRAMES$|_EDGE_RAIL|_DAVIT_CABLES|_VERTICAL_GRILLES|_BALCONY_DIVIDERS|_RAILINGS|_AM_HVAC|_INST_LIFERING/
  ), c.updateMatrixWorld(!0);
  const _ = new P0();
  for (const n of Ye) {
    const p = f.componentGroups.get(n.id);
    p && _.register(n.id, n.label, n.category, p, n.explode);
  }
  const m = t?.includeTeachingInternals ? qe(f, _, A, i) : null;
  m && c.updateMatrixWorld(!0);
  const h = [
    { id: "podPortDeg", label: "左舷吊舱舵角", min: -180, max: 180, step: 5, defaultValue: 0, unit: "°" },
    { id: "podStarboardDeg", label: "右舷吊舱舵角", min: -180, max: 180, step: 5, defaultValue: 0, unit: "°" },
    { id: "finPortDeg", label: "左舷减摇鳍倾角", min: -25, max: 25, step: 1, defaultValue: 0, unit: "°" },
    { id: "finStarboardDeg", label: "右舷减摇鳍倾角", min: -25, max: 25, step: 1, defaultValue: 0, unit: "°" },
    { id: "rpmScale", label: "雷达/螺旋桨转速倍率", min: 0, max: 2, step: 0.1, defaultValue: 1, unit: "x" }
  ], b = {
    podPortDeg: 0,
    podStarboardDeg: 0,
    finPortDeg: 0,
    finStarboardDeg: 0,
    rpmScale: 1
  }, C = () => {
    for (const n of A) {
      const p = n.side === "p" ? b.podPortDeg : b.podStarboardDeg;
      n.podPivot.rotation.y = W.MathUtils.degToRad(p);
    }
    for (const n of i) {
      const p = n.side === "p" ? b.finPortDeg : b.finStarboardDeg;
      n.finPivot.rotation.x = -W.MathUtils.degToRad(p);
    }
    m?.syncFromPivots();
  }, U = () => {
    for (const n of d) n.rotation.set(0, 0, 0);
    for (const n of A)
      n.podPivot.rotation.set(0, 0, 0), n.propPivot.rotation.set(0, 0, 0);
    for (const n of i) n.finPivot.rotation.set(0, 0, 0);
    C(), m?.syncFromPivots();
  }, x = new I0(b, U);
  d.forEach((n, p) => {
    x.register({
      id: `radar_${p}_spin`,
      label: `主桅第 ${p + 1} 部导航雷达旋转`,
      duration: 6,
      loop: !0,
      apply: (R, T) => {
        n.rotation.y = R / 6 * pt * (T.rpmScale ?? 1);
      }
    });
  });
  for (const n of A)
    x.register({
      id: `prop_${n.side}_spin`,
      label: n.side === "p" ? "左舷吊舱螺旋桨旋转" : "右舷吊舱螺旋桨旋转",
      duration: 6,
      loop: !0,
      apply: (p, R) => {
        n.propPivot.rotation.z = p / 6 * pt * 2 * (R.rpmScale ?? 1), m?.syncFromPivots();
      }
    }), x.register({
      id: `pod_${n.side}_azimuth`,
      label: n.side === "p" ? "左舷吊舱全回转转向" : "右舷吊舱全回转转向",
      duration: 6,
      loop: !0,
      apply: (p) => {
        const R = (p % 6 + 6) % 6;
        let T = 0;
        R < 2 ? T = 30 * (R / 2) : R < 4 ? T = 30 - 60 * ((R - 2) / 2) : T = -30 + 30 * ((R - 4) / 2), n.podPivot.rotation.y = W.MathUtils.degToRad(T), m?.syncFromPivots();
      }
    });
  x.register({
    id: "all_systems",
    label: "全船雷达、双吊舱推进与减摇鳍联合演示",
    duration: 6,
    loop: !0,
    apply: (n, p) => {
      const R = p.rpmScale ?? 1;
      for (const T of d) T.rotation.y = n / 6 * pt * 2 * R;
      for (const T of A)
        T.propPivot.rotation.z = n / 6 * pt * 4 * R, T.podPivot.rotation.y = W.MathUtils.degToRad(30 * Math.sin(n / 6 * pt));
      for (const T of i)
        T.finPivot.rotation.x = -W.MathUtils.degToRad(18 * Math.sin(n / 6 * pt));
      m?.syncFromPivots();
    }
  }), x.register({
    id: "explode_demo",
    label: "全组件拆解演示",
    duration: 8,
    loop: !0,
    apply: (n) => _.setExplode(0.5 - 0.5 * Math.cos(n / 8 * pt))
  });
  const S = (n, p) => {
    b[n] = p, C();
  }, q = A.map((n) => ({
    id: n.side === "p" ? "AMC_OUT_PROP_P" : "AMC_OUT_PROP_S",
    label: n.side === "p" ? "左舷全回转吊舱桨" : "右舷全回转吊舱桨",
    side: n.side === "p" ? "port" : "starboard",
    kind: "azipod",
    nodeName: n.side === "p" ? "AMC_OUT_PROP_P" : "AMC_OUT_PROP_S",
    positionSceneM: n.propSceneM,
    shaftAxisScene: [0, 0, 1],
    diameterM: 3.1,
    immersionM: Math.max(0.5, -n.propSceneM[1]),
    azimuthPivotSceneM: n.pivotSceneM,
    azimuthAxisScene: [0, 1, 0],
    designRpm: 130,
    azipodSlot: n.side === "p" ? "port" : "starboard"
  }));
  let Z = 0;
  const H = /* @__PURE__ */ new Map();
  let I = !1, y = !1;
  const e = (n, p) => {
    n.traverse((R) => {
      const T = R;
      if (!T.isMesh) return;
      const v = Array.isArray(T.material) ? T.material : [T.material];
      for (const z of v) {
        if (!z || !("emissive" in z)) continue;
        const E = z;
        if (H.has(E) || H.set(E, { color: E.emissive.getHex(), intensity: E.emissiveIntensity }), p)
          E.emissive.setHex(16731418), E.emissiveIntensity = 0.85;
        else {
          const B = H.get(E);
          E.emissive.setHex(B.color), E.emissiveIntensity = B.intensity;
        }
      }
    });
  }, u = G0({
    root: c,
    registry: _,
    propulsionAnchors: q,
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
    onChannel: (n, p) => {
      if (n === "rudderDeg") {
        for (const R of A) R.podPivot.rotation.y = W.MathUtils.degToRad(p);
        return m?.syncFromPivots(), !0;
      }
      if (n === "podPortDeg" || n === "podStarboardDeg" || n === "finPortDeg" || n === "finStarboardDeg" || n === "rpmScale")
        return S(n, p), !0;
      if (n === "podPortRpm" || n === "podStarboardRpm") {
        const R = A.find((T) => T.side === (n === "podPortRpm" ? "p" : "s"));
        return R && (R.propPivot.rotation.z = p), m?.syncFromPivots(), !0;
      }
      return !1;
    },
    onTelemetry: (n) => {
      const p = typeof n.dtSec == "number" && Number.isFinite(n.dtSec) ? Math.max(0, n.dtSec) : 0, R = typeof n.elapsedSec == "number" && Number.isFinite(n.elapsedSec) ? n.elapsedSec : Z += p, T = n.advancing !== !1;
      for (const v of A) {
        const z = v.side === "p" ? n.podPortDeg ?? n.rudderDeg : n.podStarboardDeg ?? n.rudderDeg;
        if (typeof z == "number" && Number.isFinite(z) && (v.podPivot.rotation.y = W.MathUtils.degToRad(z)), T && p > 0) {
          const E = typeof n.speedMps == "number" ? n.speedMps / 9.3 * 130 : 0, B = v.side === "p" ? n.podPortRpm ?? n.propPortRpm ?? n.propRpm ?? E : n.podStarboardRpm ?? n.propStarboardRpm ?? n.propRpm ?? E;
          v.propPivot.rotation.z += B * (pt / 60) * p;
        }
      }
      for (const v of i) {
        const z = v.side === "p" ? n.finPortDeg : n.finStarboardDeg;
        typeof z == "number" && Number.isFinite(z) && (v.finPivot.rotation.x = -W.MathUtils.degToRad(z));
        const E = v.side === "p" ? !!n.finPortFault : !!n.finStarboardFault;
        v.side === "p" && E !== I ? (I = E, e(v.finPivot, E)) : v.side === "s" && E !== y && (y = E, e(v.finPivot, E));
      }
      n.ambientActive !== !1 && d.forEach((v, z) => {
        v.rotation.y = R / 6 * pt * (1.2 + z * 0.25);
      }), m?.syncFromPivots();
    }
  });
  t?.qualityTier && u.setQualityTier(t.qualityTier);
  const M = {
    metadata: {
      shipId: "adora-magic-city",
      title: "爱达·魔都号 Adora Magic City",
      loaM: 323.6,
      beamM: 37.2,
      dwlOffsetM: 0,
      originNote: "+Z Bow, +X Port, +Y Up, DWL Y=0"
    },
    root: c,
    registry: _,
    animator: x,
    rig: u,
    propulsionAnchors: q,
    controls: h,
    controlValues: b,
    setControl: S,
    setExplode: (n) => _.setExplode(n),
    exportGLB: () => D0(M),
    dispose: () => {
      N0(c, [f.mats], [f.extraTextures]);
    }
  };
  return M;
}
export {
  Je as createPureAdoraShip
};
