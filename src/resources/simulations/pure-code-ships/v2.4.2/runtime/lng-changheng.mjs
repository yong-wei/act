import * as T from "three";
import { K as Qt, L as to, b as kt, t as oo, m as eo, N as so, o as no, u as ro, T as Y, p as ao, h as io, O as co, Q as pt, S as zt, a as Jt, g as Lt, R as lo, U as Ft, z as fo, A as uo, E as $t, V as ho, G as it, D as U, C as po, F as mo, H as bo, I as go, J as _o, i as xo, s as wo, j as yo, k as Mo, P as So, l as vo, e as zo, n as Ao } from "./chunks/teachingInternalsKit-DTzMJLD0.mjs";
import "three/examples/jsm/utils/BufferGeometryUtils.js";
import { s as Po } from "./chunks/surfaceNormals-slrccp14.mjs";
const To = { sides: { port: 1, starboard: -1 }, propeller_x: -138.6, shaft_y: 8.4, shaft_z: -7.25, shaft_front_x: -123, radius: 3.25, blades: 5, rudder_x: -145, rudder_z: -6.2, rudder_halfheight: 4.35, rudder_chord: 4.2 }, Vo = { winches: [[130, -6], [130, 6], [119, -12], [119, 12], [-142, -10], [-142, 10], [-128, -18], [-128, 18]], bollards_x: [-145, -136, -98, -53, 0, 53, 110, 131, 140] }, Ro = { x: -118, y: 19.1, z: 20.8, length: 9, beam: 3.2, height: 2.8 }, Fo = { x: 95, top_z: 35.3 }, Go = { manifold_x: -7.8, boom_length: 10 }, Ht = {
  propulsion: To,
  mooring: Vo,
  lifeboats: Ro,
  foremast: Fo,
  cranes: Go
}, Co = { value: 299 }, ko = { value: 46.4 }, No = { loa: 299, draft: 11.5, house_x: -116, house_length: 25.5, house_width: 27.6, house_floors: 5, deck_height: 3.25, bridge_height: 3.5, bridge_width: 30.6, bridge_wingspan: 48, funnel_x: -136, funnel_height: 12.5, funnel_base_z: 23 }, Eo = {
  length: Co,
  beam: ko,
  design: No
}, Ho = { color: [0.018, 0.026, 0.04], metallic: 0.06, roughness: 0.42, weather: !0 }, Do = { color: [0.23, 0.063, 0.068], metallic: 0.03, roughness: 0.61, weather: !0 }, Oo = { color: [7e-3, 0.09, 0.032], metallic: 0.03, roughness: 0.6, weather: !0 }, Bo = { color: [0.7, 0.725, 0.69], metallic: 0.03, roughness: 0.45, weather: !0 }, jo = { color: [0.47, 0.51, 0.51], metallic: 0.7, roughness: 0.31, weather: !1 }, Lo = { color: [0.33, 0.4, 0.43], metallic: 0.75, roughness: 0.32, weather: !1 }, $o = { color: [0.66, 0.7, 0.66], metallic: 0.5, roughness: 0.4, weather: !1 }, Uo = { color: [0.035, 0.26, 0.16], metallic: 0.35, roughness: 0.42, weather: !1 }, Io = { color: [0.02, 0.028, 0.033], metallic: 0.25, roughness: 0.53, weather: !1 }, qo = { color: [0.025, 0.085, 0.115], metallic: 0.65, roughness: 0.18, weather: !1 }, Jo = { color: [0.88, 0.18, 0.035], metallic: 0.15, roughness: 0.4, weather: !1 }, Yo = { color: [0.48, 0.038, 0.03], metallic: 0.28, roughness: 0.46, weather: !1 }, Zo = { color: [0.85, 0.53, 0.08], metallic: 0.22, roughness: 0.47, weather: !1 }, Ko = { color: [0.47, 0.29, 0.08], metallic: 0.8, roughness: 0.28, weather: !1 }, Xo = { color: [0.9, 0.92, 0.86], metallic: 0, roughness: 0.5, weather: !1 }, Wo = { color: [0.61, 0.64, 0.62], metallic: 0.2, roughness: 0.5, weather: !1 }, Qo = { color: [0.23, 0.25, 0.23], metallic: 0, roughness: 0.86, weather: !1 }, te = {
  hull: Ho,
  antifouling: Do,
  deck: Oo,
  white: Bo,
  pipe: jo,
  steel: Lo,
  rail: $o,
  machine: Uo,
  dark: Io,
  glass: qo,
  orange: Jo,
  red: Yo,
  yellow: Zo,
  bronze: Ko,
  marking: Xo,
  seam: Wo,
  rope: Qo
}, oe = 0.75, ee = { hull: { seed: 731, tile_m: [32, 16], panels_per_tile: [3, 6], color_variation: 0.14, fine_color: 0.018, weld_color: -0.02, streak_color: 0.022, rough_variation: 0.09, height_m: 12e-4 }, antifouling: { seed: 828, tile_m: [32, 16], panels_per_tile: [3, 6], color_variation: 0.22, fine_color: 0.018, weld_color: -0.02, streak_color: 0, rough_variation: 0.17, height_m: 2e-3 }, deck: { seed: 925, tile_m: [12, 12], panels_per_tile: [0, 0], color_variation: 0.22, fine_color: 0.018, weld_color: -0.02, streak_color: 0, rough_variation: 0.17, height_m: 7e-4 }, white: { seed: 1022, tile_m: [16, 8], panels_per_tile: [0, 0], color_variation: 0.12, fine_color: 0.018, weld_color: -0.02, streak_color: 0.022, rough_variation: 0.17, height_m: 7e-4 }, pipe: { seed: 1119, tile_m: [2, 2], panels_per_tile: [0, 0], color_variation: 0.22, fine_color: 0.018, weld_color: -0.02, streak_color: 0, rough_variation: 0.17, height_m: 7e-4 } }, se = {
  normal_scale: oe,
  materials: ee
}, Nt = Eo, At = Nt.design, Et = se, ne = te;
function re(h = 256) {
  const e = {};
  for (const [u, o] of Object.entries(ne)) {
    const s = eo({
      name: u,
      linearRgb: o.color,
      metalness: o.metallic,
      roughness: o.roughness,
      backfaceCull: !1
    }), d = Et.materials[u];
    d && so(s, d, o.color, o.metallic, o.roughness, Et.normal_scale, h), e[u] = s;
  }
  return e;
}
function vt(h) {
  return Et.materials[h]?.tile_m ?? [16, 16];
}
class ae {
  constructor(e, u = 256, o = "high") {
    this.tier = o, this.decals = new Qt(to(o)), this.mats = re(u), this.root = new T.Group(), this.root.name = "LNG_CHANGHENG_ROOT", e.add(this.root);
  }
  mats;
  root;
  componentGroups = /* @__PURE__ */ new Map();
  decals;
  group(e) {
    let u = this.componentGroups.get(e);
    return u || (u = new T.Group(), u.name = `Component.${e}`, this.root.add(u), this.componentGroups.set(e, u)), u;
  }
  empty(e, u, o = [0, 0, 0], s) {
    const d = new T.Group();
    return d.name = e, d.position.set(o[0], o[1], o[2]), (s ?? this.group(u)).add(d), d;
  }
  meshObject(e, u, o, s, d, n = !1, a, m) {
    const _ = Array.isArray(s) ? s : s ? [s] : ["steel"], f = kt(u, o, {
      smooth: n,
      matIndices: a,
      surfaceTileM: (S) => vt(_[S] ?? "steel")
    }), b = _.map((S) => this.mats[S] ?? this.mats.steel), p = new T.Mesh(f, b.length === 1 ? b[0] : b);
    return p.name = e, p.castShadow = !0, p.receiveShadow = !0, (m ?? this.group(d)).add(p), p;
  }
  box(e, u, o, s, d = "equipment", n = 0, a) {
    const m = new G(this, e, s, d, a);
    if (n > 0) {
      const _ = oo(u, o, n);
      m.add(_.verts, _.faces, !1);
    } else
      m.box(u, o);
    return m.finish();
  }
}
class G {
  constructor(e, u, o, s, d) {
    this.kit = e, this.name = u, this.mat = o, this.component = s, this.parent = d;
  }
  v = [];
  f = [];
  smoothFlags = [];
  add(e, u, o = !1, s = !1) {
    const d = s ? u : no(e, u), n = this.v.length;
    for (const a of e) this.v.push([a[0], a[1], a[2]]);
    for (const a of d)
      this.f.push(a.map((m) => n + m)), this.smoothFlags.push(o);
  }
  box(e, u) {
    const [o, s, d] = e, n = u[0] / 2, a = u[1] / 2, m = u[2] / 2, _ = [
      [o - n, s - a, d - m],
      [o + n, s - a, d - m],
      [o + n, s + a, d - m],
      [o - n, s + a, d - m],
      [o - n, s - a, d + m],
      [o + n, s - a, d + m],
      [o + n, s + a, d + m],
      [o - n, s + a, d + m]
    ];
    this.add(_, [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]], !1, !0);
  }
  beam(e, u, o, s = 6, d = !1) {
    const n = this.kit.tier === "low" ? 0.48 : this.kit.tier === "medium" ? 0.72 : 1, a = o <= 0.05 ? 3 : Math.max(4, Math.round(Math.min(s, o < 0.12 ? 5 : o < 0.6 ? 14 : 36) * n)), { verts: m, faces: _ } = ro(e, u, o, o, a);
    m.length && this.add(m, _, d, !0);
  }
  sphere(e, u, o = 20, s = 12) {
    const d = this.kit.tier === "low" ? 0.48 : this.kit.tier === "medium" ? 0.72 : 1;
    o = Math.max(6, Math.round(o * d)), s = Math.max(4, Math.round(s * d));
    const n = [[e[0], e[1], e[2] + u[2]]];
    for (let i = 1; i < s; i++) {
      const f = Math.PI * i / s;
      for (let b = 0; b < o; b++) {
        const p = Y * b / o;
        n.push([
          e[0] + u[0] * Math.sin(f) * Math.cos(p),
          e[1] + u[1] * Math.sin(f) * Math.sin(p),
          e[2] + u[2] * Math.cos(f)
        ]);
      }
    }
    const a = n.length;
    n.push([e[0], e[1], e[2] - u[2]]);
    const m = [];
    for (let i = 0; i < o; i++)
      m.push([0, 1 + i, 1 + (i + 1) % o]);
    for (let i = 0; i < s - 2; i++) {
      const f = 1 + i * o, b = 1 + (i + 1) * o;
      for (let p = 0; p < o; p++)
        m.push([f + p, b + p, b + (p + 1) % o, f + (p + 1) % o]);
    }
    const _ = 1 + (s - 2) * o;
    for (let i = 0; i < o; i++)
      m.push([_ + i, a, _ + (i + 1) % o]);
    this.add(n, m, !0);
  }
  rail(e, u = 1.05, o = 2.5, s = 0.035) {
    for (let d = 0; d < e.length - 1; d++) {
      const n = new T.Vector3(...e[d]), a = new T.Vector3(...e[d + 1]), m = Math.max(1, Math.ceil(a.distanceTo(n) / o));
      for (let _ = 0; _ <= m; _++) {
        const i = n.clone().lerp(a, _ / m);
        this.beam([i.x, i.y, i.z], [i.x, i.y, i.z + u], s);
      }
      for (const _ of [u * 0.5, u])
        this.beam([n.x, n.y, n.z + _], [a.x, a.y, a.z + _], s);
    }
  }
  finish(e = !1) {
    if (!this.v.length) return null;
    const u = e ? !0 : this.smoothFlags;
    return this.kit.meshObject(this.name, this.v, this.f, this.mat, this.component, u, void 0, this.parent);
  }
}
function mt(h, e, u, o = 12, s = 0.7) {
  const d = h.kit.tier === "low" ? 0.48 : h.kit.tier === "medium" ? 0.72 : 1;
  o = Math.max(4, Math.round(Math.min(u < 0.11 ? 6 : 12, o) * d));
  const n = e.map((f) => new T.Vector3(...f)), a = [n[0]];
  for (let f = 0; f < n.length - 2; f++) {
    const b = n[f], p = n[f + 1], S = n[f + 2], w = p.clone().sub(b).normalize().dot(S.clone().sub(p).normalize());
    if (w > 0.999998) continue;
    const z = Math.max(1, Math.ceil(d * (u < 0.11 || w > 0.9 ? 2 : 4))), r = Math.min(s, b.distanceTo(p) * 0.35, S.distanceTo(p) * 0.35), c = p.clone().addScaledVector(b.clone().sub(p).normalize(), r), l = p.clone().addScaledVector(S.clone().sub(p).normalize(), r);
    a.push(c);
    for (let t = 1; t <= z; t++) {
      const x = t / z;
      a.push(
        c.clone().multiplyScalar((1 - x) ** 2).addScaledVector(p, 2 * x * (1 - x)).addScaledVector(l, x * x)
      );
    }
  }
  a.push(n[n.length - 1]);
  const m = [];
  let _;
  for (let f = 0; f < a.length; f++) {
    const b = a[f], p = a[Math.min(f + 1, a.length - 1)].clone().sub(a[Math.max(0, f - 1)]).normalize(), S = Math.abs(p.z) < 0.85 ? new T.Vector3(0, 0, 1) : new T.Vector3(1, 0, 0), w = _ && Math.abs(_.dot(p)) < 0.999 ? _.clone().addScaledVector(p, -_.dot(p)).normalize() : new T.Vector3().crossVectors(p, S).normalize();
    _ = w;
    const z = new T.Vector3().crossVectors(p, w).normalize();
    for (let r = 0; r < o; r++) {
      const c = Y * r / o, l = b.clone().addScaledVector(w, u * Math.cos(c)).addScaledVector(z, u * Math.sin(c));
      m.push([l.x, l.y, l.z]);
    }
  }
  const i = [
    Array.from({ length: o }, (f, b) => o - 1 - b),
    Array.from({ length: o }, (f, b) => (a.length - 1) * o + b)
  ];
  for (let f = 0; f < a.length - 1; f++)
    for (let b = 0; b < o; b++)
      i.push([f * o + b, f * o + (b + 1) % o, (f + 1) * o + (b + 1) % o, (f + 1) * o + b]);
  h.add(m, i, !0, !0);
}
function et(h, e, u, o, s = [0, 0, 1], d = 24) {
  d = Math.max(
    8,
    Math.round(d * (h.kit.tier === "low" ? 0.36 : h.kit.tier === "medium" ? 0.62 : 0.84))
  );
  const n = new T.Vector3(...s).normalize(), a = Math.abs(n.x) < 0.8 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0), m = new T.Vector3().crossVectors(n, a).normalize(), _ = new T.Vector3().crossVectors(n, m).normalize(), i = new T.Vector3(...e), f = Array.from({ length: d + 1 }, (b, p) => {
    const S = Y * p / d, w = i.clone().addScaledVector(m, u * Math.cos(S)).addScaledVector(_, u * Math.sin(S));
    return [w.x, w.y, w.z];
  });
  for (let b = 0; b < f.length - 1; b++) h.beam(f[b], f[b + 1], o, 6);
}
function St(h, e, u, o) {
  const s = new T.Vector3(...e), d = new T.Vector3(...u).normalize(), n = s.clone().addScaledVector(d, -0.085), a = s.clone().addScaledVector(d, 0.085);
  if (h.beam([n.x, n.y, n.z], [a.x, a.y, a.z], o, 24), h.kit.tier !== "high") return;
  const m = Math.abs(d.z) < 0.8 ? new T.Vector3(0, 0, 1) : new T.Vector3(1, 0, 0), _ = new T.Vector3().crossVectors(d, m).normalize(), i = new T.Vector3().crossVectors(d, _).normalize();
  for (let f = 0; f < 8; f++) {
    const b = Y * f / 8, p = s.clone().addScaledVector(_, o * 0.81 * Math.cos(b)).addScaledVector(i, o * 0.81 * Math.sin(b)), S = p.clone().addScaledVector(d, -0.12), w = p.clone().addScaledVector(d, 0.12);
    h.beam([S.x, S.y, S.z], [w.x, w.y, w.z], 0.045, 6);
  }
}
function Dt(h, e, u, o, s, d, n = 0.55, a = !0) {
  for (const _ of [o - n / 2, o + n / 2]) h.beam([u, _, s], [u, _, d], 0.04, 6);
  const m = Math.floor((d - s) / 0.3);
  for (let _ = 0; _ <= m; _++) h.beam([u, o - n / 2, s + _ * 0.3], [u, o + n / 2, s + _ * 0.3], 0.025, 6);
  if (a) {
    const _ = Math.max(0, Math.floor((d - s - 2.4) / 1.35));
    for (let i = 0; i < _; i++) et(e, [u + 0.22, o, s + 2.4 + i * 1.35], 0.42, 0.024, [0, 0, 1], 16);
    for (const i of [-Math.PI / 2, 0, Math.PI / 2])
      e.beam([u + 0.22 + 0.42 * Math.cos(i), o + 0.42 * Math.sin(i), s + 2.4], [u + 0.22 + 0.42 * Math.cos(i), o + 0.42 * Math.sin(i), d], 0.021);
  }
}
function Yt(h, e, u, o, s = 1.1) {
  const d = new T.Vector3(...u), n = new T.Vector3(...o), a = new T.Vector3(n.x - d.x, n.y - d.y, 0).normalize(), m = new T.Vector3(-a.y, a.x, 0), _ = Math.max(2, Math.ceil(Math.abs(n.z - d.z) / 0.22));
  for (const i of [-1, 1]) {
    const f = d.clone().addScaledVector(m, s / 2 * i), b = n.clone().addScaledVector(m, s / 2 * i);
    h.beam([f.x, f.y, f.z], [b.x, b.y, b.z], 0.08, 4), e.rail([[f.x, f.y, f.z], [b.x, b.y, b.z]], 1.02, 1.7, 0.028);
  }
  for (let i = 0; i <= _; i++) {
    const f = d.clone().lerp(n, i / _), b = [];
    for (const p of [0, 0.04])
      for (const [S, w] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const z = f.clone().addScaledVector(m, s / 2 * S).addScaledVector(a, 0.14 * w);
        b.push([z.x, z.y, z.z + p]);
      }
    h.add(b, [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]);
  }
}
const ie = [{ id: "Tank1", start_x: 60.59, end_x: 106, base_halfwidth: 19.1, roof_halfwidth: 11.4, rise: 9.4 }, { id: "Tank2", start_x: 9.09, end_x: 60.41, base_halfwidth: 20, roof_halfwidth: 12.4, rise: 9.4 }, { id: "Tank3", start_x: -42.41, end_x: 8.91, base_halfwidth: 20, roof_halfwidth: 12.4, rise: 9.4 }, { id: "Tank4", start_x: -93.5, end_x: -42.59, base_halfwidth: 20, roof_halfwidth: 12.4, rise: 9.4 }], ce = 0.7, le = 0.16, de = 2.8, fe = [0.2, 0.26, 0.22, 0.82], ue = [70.5, 42.4, -37.1], he = { y: [-2.8, -1.5, -0.3, 1, 2.1], radii: [0.36, 0.28, 0.23, 0.22, 0.18], start_x: -73, end_x: 102, rise_above_roof: [0.65, 0.65, 0.65, 0.65, 0.65], support_pitch: 5.8, mast_bypass: { lateral_offset_m: 7, half_length_m: 8, plateau_half_length_m: 4 } }, pe = { x: 0, branch_x: [-5.4, -2.7, 0, 2.7, 5.4], pipe_radius: 0.34 }, me = { x: -83, width: 13.4, length: 17, height: 4.4 }, be = [1.6, 1.1, -1], ge = [43.8, 43.3, 43.4], wt = {
  trunks: ie,
  side_sill_height: ce,
  roof_camber: le,
  plate_pitch_m: de,
  dome_x_offsets: fe,
  vent_mast_x: ue,
  pipe_spine: he,
  manifold: pe,
  compressor_house: me,
  vent_mast_y: be,
  vent_mast_top_z: ge
}, _e = [[-149.5, 3, 5, 14.2, 18.5, 15.4], [-145, 1.4, 6, 15.8, 20.1, 15.35], [-139, -0.6, 8.5, 17.6, 21.4, 15.3], [-133, -3.8, 11, 19.2, 22.3, 15.2], [-125, -7.2, 13.5, 20.8, 22.9, 15.05], [-112, -10.4, 16.2, 22.2, 23.2, 14.85], [-92, -11.5, 18.1, 23.2, 23.2, 14.75], [-62, -11.5, 18.3, 23.2, 23.2, 14.75], [0, -11.5, 18.3, 23.2, 23.2, 14.75], [52, -11.5, 18.1, 23.2, 23.2, 14.75], [78, -11.5, 17.3, 22.6, 23, 14.85], [96, -11.5, 14.2, 20.8, 22.15, 15.2], [112, -11.3, 9.2, 17, 19.8, 15.8], [126, -10.6, 4.4, 11.6, 15.6, 16.4], [137, -9.1, 1.5, 5.8, 10.3, 16.9], [145, -7.8, 0.3, 1.8, 4.5, 17.2], [149.5, -7.3, 0, 0, 0, 17.4]], xe = 4.5, we = { keel_x: 133.2, dwl_x: 149, deck_x: 149.5, transition_start_x: 125 }, ye = { center: [139, 0, -7.25], radii: [8.8, 2.65, 2.85] }, Me = { y: 8.4, depth: 3.8, width: 2.5, start_x: -112, peak_x: -126, end_x: -138 }, Se = {
  controls: _e,
  bilge_radius_z: xe,
  stem: we,
  bulb: ye,
  twin_skeg: Me
}, rt = Se, st = At.loa, yt = rt.controls, ct = [1, 2, 3, 4, 5].map(
  (h) => ao(
    yt.map((e) => e[0]),
    yt.map((e) => e[h])
  )
), Ut = (h) => ct[3](h), k = (h) => ct[4](h);
function Pt(h) {
  const e = -st / 2 + st * h, u = ct[0](e), o = ct[1](e), s = ct[2](e), d = ct[3](e), n = ct[4](e), a = u + Math.min(rt.bilge_radius_z, n - u - 1), m = rt.twin_skeg, _ = pt((m.start_x - e) / (m.start_x - m.peak_x)) * pt((e - m.end_x) / (m.peak_x - m.end_x));
  return (i, f = 1) => {
    let b = e, p = 0, S = 0;
    if (i <= 0.23)
      p = o * i / 0.23, S = u;
    else if (i <= 0.5) {
      const z = (i - 0.23) / 0.27 * Math.PI / 2;
      p = o + (s - o) * Math.sin(z), S = u + Math.min(rt.bilge_radius_z, n - u - 1) * (1 - Math.cos(z));
    } else if (i <= 0.7) {
      const z = (i - 0.5) / 0.2;
      p = s, S = a + (Math.max(0, a) - a) * z;
    } else {
      const z = (i - 0.7) / 0.3;
      p = s + (d - s) * pt(z), S = Math.max(0, a) + (n - Math.max(0, a)) * z;
    }
    if (i < 0.5 && _ > 0) {
      const z = Math.exp(-(((p - m.y) / m.width) ** 2)) + Math.exp(-(((p + m.y) / m.width) ** 2));
      S -= m.depth * _ * z * (1 - pt((i - 0.23) / 0.27));
    }
    const w = rt.stem;
    if (b > w.transition_start_x) {
      const z = S < 0 ? w.keel_x + (w.dwl_x - w.keel_x) * pt((S + At.draft) / At.draft) : w.dwl_x + (w.deck_x - w.dwl_x) * Math.min(1, S / yt[yt.length - 1][5]);
      b -= (st / 2 - z) * pt((b - w.transition_start_x) / (st / 2 - w.transition_start_x));
    }
    return [b, f * p, S];
  };
}
function Gt(h, e, u = 1) {
  return Pt(h)(e, u);
}
function lt(h, e, u) {
  let o = (h + st / 2) / st, s = [h, 0, e];
  for (let d = 0; d < 5; d++) {
    const n = Pt(o);
    let a = n(0.5)[2] > e ? 0 : 0.5, m = 1;
    for (let _ = 0; _ < 26; _++) {
      const i = (a + m) * 0.5;
      n(i)[2] < e ? a = i : m = i;
    }
    if (s = n((a + m) * 0.5), Math.abs(h - s[0]) < 1e-6) break;
    o = Math.max(0, Math.min(1, o + (h - s[0]) / st));
  }
  return [h, u * (s[1] + 0.026), e];
}
function ve(h, e, u) {
  const o = u * u, s = /* @__PURE__ */ new Map(), d = (i, f) => {
    let b = s.get(i);
    return b || (b = Pt(i), s.set(i, b)), b(f);
  };
  let n = [...h], a = [...e];
  const m = (i, f) => (i[0] - f[0]) ** 2 + (i[1] - f[1]) ** 2 + (i[2] - f[2]) ** 2, _ = (i, f, b) => [
    i[0] + (f[0] - i[0]) * b,
    i[1] + (f[1] - i[1]) * b,
    i[2] + (f[2] - i[2]) * b
  ];
  for (let i = 0; i < 4; i++) {
    const f = /* @__PURE__ */ new Set(), b = /* @__PURE__ */ new Set(), p = [.../* @__PURE__ */ new Set([...a, ...a.slice(0, -1).map((w, z) => (w + a[z + 1]) / 2)])].sort((w, z) => w - z), S = [.../* @__PURE__ */ new Set([...n, ...n.slice(0, -1).map((w, z) => (w + n[z + 1]) / 2)])].sort((w, z) => w - z);
    for (let w = 0; w < n.length - 1; w++) {
      const z = n[w], r = n[w + 1];
      for (const c of p) {
        const l = d(z, c), t = d(r, c);
        let x = !1;
        for (const g of [0.25, 0.5, 0.75])
          if (m(d(z + (r - z) * g, c), _(l, t, g)) > o) {
            f.add((z + r) / 2), x = !0;
            break;
          }
        if (x) break;
      }
    }
    for (let w = 0; w < a.length - 1; w++) {
      const z = a[w], r = a[w + 1];
      for (const c of S) {
        const l = d(c, z), t = d(c, r);
        let x = !1;
        for (const g of [0.25, 0.5, 0.75])
          if (m(d(c, z + (r - z) * g), _(l, t, g)) > o) {
            b.add((z + r) / 2), x = !0;
            break;
          }
        if (x) break;
      }
    }
    if (!f.size && !b.size) break;
    n = [.../* @__PURE__ */ new Set([...n, ...f])].sort((w, z) => w - z), a = [.../* @__PURE__ */ new Set([...a, ...b])].sort((w, z) => w - z);
  }
  return { us: n, vs: a };
}
function ze(h) {
  const [e, u, o] = h.tier === "high" ? [80, 18, 0.022] : h.tier === "medium" ? [56, 14, 0.048] : [34, 10, 0.11], s = [
    .../* @__PURE__ */ new Set([
      ...Array.from({ length: e + 1 }, (O, B) => B / e),
      ...[...yt.map((O) => O[0]), -138, -126, 132, 140, rt.stem.transition_start_x].map((O) => (O + st / 2) / st)
    ])
  ].sort((O, B) => O - B), d = [.../* @__PURE__ */ new Set([...Array.from({ length: u + 1 }, (O, B) => B / u), 0.23, 0.5, 0.7])].sort(
    (O, B) => O - B
  ), { us: n, vs: a } = ve(s, d, o), m = a.length, _ = 2 * m - 1, i = [], f = [];
  for (const O of n) {
    const B = Pt(O);
    for (const J of a) i.push(B(J));
    for (let J = a.length - 1; J >= 1; J--) i.push(B(a[J], -1));
  }
  for (let O = 0; O < n.length - 1; O++)
    for (let B = 0; B < _; B++) {
      const J = O * _ + B, nt = O * _ + (B + 1) % _, dt = (O + 1) * _ + (B + 1) % _, ft = (O + 1) * _ + B;
      B === m - 1 ? f.push([J, nt, dt, ft]) : B < m - 1 ? f.push([J, nt, dt], [J, dt, ft]) : f.push([J, nt, ft], [nt, dt, ft]);
    }
  f.push(Array.from({ length: _ }, (O, B) => _ - 1 - B)), f.push(Array.from({ length: _ }, (O, B) => (n.length - 1) * _ + B));
  const b = kt(i, f, { smooth: !0 }), p = new G(h, "bulb-tmp", "antifouling", "hull");
  p.sphere(rt.bulb.center, rt.bulb.radii, 48, 24);
  const S = kt(p.v, p.f, { smooth: !0 }), w = io(b, S, "union");
  b.dispose(), S.dispose();
  const z = 0.62, r = co(w, z);
  w.dispose();
  const c = r.getAttribute("position"), l = c.count / 3, t = [], x = [], g = [], y = [], M = [], P = [], V = new T.Vector3(), R = new T.Vector3(), F = new T.Vector3(), N = new T.Vector3(), D = new T.Vector3(), H = new T.Vector3(), E = [
    [1, 2],
    [0, 2],
    [0, 1]
  ], Z = vt("hull"), L = vt("antifouling"), X = vt("deck");
  for (let O = 0; O < l; O++) {
    V.fromBufferAttribute(c, O * 3), R.fromBufferAttribute(c, O * 3 + 1), F.fromBufferAttribute(c, O * 3 + 2), D.subVectors(R, V), H.subVectors(F, V), N.crossVectors(D, H).normalize();
    const B = (V.z + R.z + F.z) / 3, J = N.z > 0.85 && B > 13.5, nt = !J && B < z - 1e-5, dt = J ? g : nt ? x : t, ft = J ? P : nt ? M : y, Bt = J ? X : nt ? L : Z, ut = [Math.abs(N.x), Math.abs(N.y), Math.abs(N.z)], Kt = ut[0] >= ut[1] && ut[0] >= ut[2] ? 0 : ut[1] >= ut[2] ? 1 : 2, [Xt, Wt] = E[Kt];
    for (const ht of [V, R, F]) {
      dt.push(ht.x, ht.y, ht.z);
      const jt = [ht.x, ht.y, ht.z];
      ft.push(jt[Xt] / Bt[0], jt[Wt] / Bt[1]);
    }
  }
  r.dispose();
  const tt = new Float32Array(t.length + x.length);
  tt.set(t, 0), tt.set(x, t.length);
  const v = new Float32Array(y.length + M.length);
  v.set(y, 0), v.set(M, y.length);
  const A = new T.BufferGeometry();
  A.setAttribute("position", new T.BufferAttribute(tt, 3)), A.setAttribute("uv", new T.BufferAttribute(v, 2));
  const C = Po(A, Math.PI * 0.99), j = new T.BufferGeometry();
  j.setAttribute("position", new T.Float32BufferAttribute(g, 3)), j.setAttribute("uv", new T.Float32BufferAttribute(P, 2)), j.computeVertexNormals();
  const q = C.getAttribute("position"), ot = C.getAttribute("normal"), W = C.getAttribute("uv"), Q = j.getAttribute("position"), Mt = j.getAttribute("normal"), gt = j.getAttribute("uv"), K = new T.BufferGeometry(), at = new Float32Array((q.count + Q.count) * 3), Tt = new Float32Array((q.count + Q.count) * 3), Vt = new Float32Array((q.count + Q.count) * 2);
  at.set(q.array, 0), at.set(Q.array, q.count * 3), Tt.set(ot.array, 0), Tt.set(Mt.array, ot.count * 3), Vt.set(W.array, 0), Vt.set(gt.array, W.count * 2), K.setAttribute("position", new T.BufferAttribute(at, 3)), K.setAttribute("normal", new T.BufferAttribute(Tt, 3)), K.setAttribute("uv", new T.BufferAttribute(Vt, 2));
  const Rt = t.length / 3, Ot = x.length / 3, Zt = Q.count;
  K.addGroup(0, Rt, 0), K.addGroup(Rt, Ot, 1), K.addGroup(Rt + Ot, Zt, 2), C.dispose(), j.dispose(), K.computeBoundingSphere();
  const _t = new T.Mesh(K, [h.mats.hull, h.mats.antifouling, h.mats.deck]);
  return _t.name = "Hull.shell", _t.castShadow = !0, _t.receiveShadow = !0, h.group("hull").add(_t), _t;
}
function Ae(h) {
  const e = new zt(), u = new zt();
  for (const d of wt.trunks) {
    const { start_x: n, end_x: a, base_halfwidth: m, roof_halfwidth: _, rise: i } = d;
    for (const f of [-1, 1]) {
      e.pipe([n, f * (m + 0.065), k(n) + 0.36], [a, f * (m + 0.065), k(a) + 0.36], 0.116, 6714738), e.pipe([n, f * _, k(n) + i + 0.02], [a, f * _, k(a) + i + 0.02], 0.091, 12502461);
      for (const b of [n + 0.25, a - 0.25]) {
        const p = k(b);
        e.pipe([b, f * (m + 0.02), p + wt.side_sill_height], [b, f * (_ + 0.02), p + i], 0.105, 12962239);
      }
      for (let b = n + 4; b < a - 1; b += 6)
        u.box([b, f * (m + 0.14), k(b) + 0.36], [0.18, 0.14, 0.43], 10001554);
    }
  }
  const o = wt.trunks[0].end_x, s = k(o);
  e.box([o + 0.067, 0, s + 4.8], [0.11, 21.8, 0.62], 8621963), e.box([o + 0.73, 0, s + 5.03], [1.42, 22.5, 0.18], 15528425);
  for (let d = -10.8; d <= 11; d += 1.8)
    e.pipe([o + 0.09, d, s + 3.78], [o + 1.33, d, s + 4.99], 0.093, 11252653, 5), (d < 3.6 || d > 5.6) && u.pipe([o + 1.34, d, s + 5.08], [o + 1.34, d, s + 6.14], 0.042, 15264998);
  for (const d of [5.6, 6.14])
    for (const [n, a] of [
      [-10.8, 3.6],
      [5.4, 10.8]
    ])
      u.pipe([o + 1.34, n, s + d], [o + 1.34, a, s + d], 0.044, 13226954);
  for (const d of [-1, 1]) {
    e.box([o + 0.14, d * 7.2, s + 2.04], [0.2, 1.73, 3.12], 9149337), e.box([o + 0.25, d * 7.2, s + 2], [0.06, 1.54, 2.83], 13949651), e.box([o + 0.13, d * 3.76, s + 6.79], [0.19, 1.95, 1.45], 4938846);
    for (let n = 0; n < 7; n++) u.box([o + 0.24, d * 3.76, s + 6.17 + n * 0.2], [0.15, 1.93, 0.063], 12174015);
    for (const n of [9.28, 9.78])
      u.path(
        [
          [o + 0.27, d * n, s + 0.25],
          [o + 0.27, d * n, s + 8.9],
          [o - 0.72, d * n, s + 9.6]
        ],
        0.135,
        12700103,
        8
      );
  }
  e.box([o + 1, -3.2, s + 9.39], [2.06, 1.4, 0.19], 10135717), e.finish(h.group("cargo"), "Cargo.access-gallery"), u.finish(h.group("cargo"), "Cargo.access-gallery-rails", 1);
}
function Pe(h) {
  const e = new zt(), u = new zt(), o = wt.manifold, s = o.x, d = k(s);
  for (const n of [-1, 1]) {
    e.box([s, n * 22.5, d + 0.38], [17.5, 0.22, 0.48], 6713718);
    for (const a of [-1, 1]) {
      const m = s + a * 6.9;
      e.box([m, n * 21.9, d + 1.81], [0.31, 0.43, 2.64], 14737356), e.box([m, n * 21.89, d + 3.12], [0.84, 0.62, 0.38], 16039236), e.pipe([m, n * 21.7, d + 2.6], [m, n * 20.34, d + 0.47], 0.076, 8623515);
    }
    o.branch_x.forEach((a, m) => {
      const _ = s + a, i = m === 2 ? 0.28 : o.pipe_radius;
      e.pipe([_, n * 21.83, d + 2.25], [_, n * 22.02, d + 2.25], i * 1.34, 5529179, 12), e.pipe(
        [_, n * 22.02, d + 2.25],
        [_, n * 22.06, d + 2.25],
        i * 1.16,
        m === 2 ? 14326584 : 10399155,
        12
      );
      for (let f = 0; f < 8; f++) {
        const b = Y * f / 8, p = _ + i * 1.19 * Math.cos(b), S = d + 2.25 + i * 1.19 * Math.sin(b);
        u.pipe([p, n * 21.94, S], [p, n * 22.1, S], 0.047, 14802640);
      }
      for (const f of [13.3, 15.85, 18.4]) {
        const b = d + 11.5 - (f - 11.8) * 9.25 / 8.9;
        e.pipe([_, n * (f - 0.09), b + 0.094], [_, n * (f + 0.09), b - 0.094], i * 1.18, 8624285, 10), e.pipe([_, n * f, b], [_, n * (f - 1.2), b - 1.19], 0.111, 8555911), e.box([_, n * (f - 0.41), b - 0.36], [0.91, 0.28, 0.21], 7700869);
      }
      e.box([_, n * 20.92, d + 1.18], [0.67, 0.56, 1.55], 11385270);
    });
    for (const a of [13.3, 15.85, 18.4])
      e.box([s, n * (a - 0.41), d + 11.14 - (a - 11.8) * 9.25 / 8.9], [12.5, 0.16, 0.16], 5399911);
  }
  e.finish(h.group("piping"), "Piping.delivery-station"), u.finish(h.group("piping"), "Piping.coupling-studs", 2);
}
function Te(h, e, u) {
  const o = [];
  for (let s = 0; s <= 18; s++) {
    const d = s * Y / 18, n = lt(h + 1.18 * Math.cos(d), e + 0.48 + 1.27 * Math.sin(d), u);
    n[1] += u * 0.075, o.push(n);
  }
  return o;
}
const $ = wt, xt = [...$.vent_mast_x, Ht.foremast.x];
function I(h) {
  return k(h) + $.trunks[0].rise;
}
function It(h, e, u, o) {
  const s = k(h);
  return [
    [h, -e, s + 0.08],
    [h, e, s + 0.08],
    [h, e, s + $.side_sill_height],
    [h, u, s + o],
    [h, 0, s + o + $.roof_camber],
    [h, -u, s + o],
    [h, -e, s + $.side_sill_height]
  ];
}
function Ve(h) {
  const e = new G(h, "Cargo.roof-rails", "rail", "cargo"), u = new G(h, "Cargo.plate-seams", "seam", "cargo"), o = new G(h, "Cargo.end-stiffeners", "white", "cargo"), s = new G(h, "Cargo.access-stairs", "steel", "cargo"), d = [], n = new T.BoxGeometry(10.5, 4.6, 0.38);
  $.trunks.forEach((r, c) => {
    const l = r.start_x, t = r.end_x, x = r.base_halfwidth, g = r.roof_halfwidth, y = r.rise, M = [...It(l, x, g, y), ...It(t, x, g, y)], P = 7, V = [Array.from({ length: P }, (v, A) => P - 1 - A), Array.from({ length: P }, (v, A) => P + A)];
    for (let v = 0; v < P; v++) V.push([v, (v + 1) % P, (v + 1) % P + P, v + P]);
    const R = V.map((v, A) => A === 5 || A === 6 ? 1 : 0);
    h.meshObject(`Cargo.${r.id}.trunk`, M, V, ["white", "deck"], "cargo", !1, R);
    for (const v of [-1, 1])
      e.rail([[l + 0.25, v * (g - 0.18), k(l + 0.25) + y + 0.06], [t - 0.25, v * (g - 0.18), k(t - 0.25) + y + 0.06]], 1.04, 2.3, 0.03);
    const F = $.plate_pitch_m, N = Math.floor((t - l) / F);
    for (let v = 1; v < N; v++) {
      const A = l + v * F;
      for (const C of [-1, 1]) u.beam([A, C * (x + 0.012), k(A) + 0.7], [A, C * (g + 9e-3), k(A) + y + 0.012], 0.013, 4);
    }
    for (const v of [-1, 1])
      for (const A of [0.38, 0.71]) {
        const C = v * (x + (g - x) * A), j = $.side_sill_height + (y - $.side_sill_height) * A;
        u.beam([l, C + v * 0.015, k(l) + j], [t, C + v * 0.015, k(t) + j], 0.012, 4);
      }
    if (c === 0 || c === 3) {
      const v = c === 0 ? t + 0.04 : l - 0.04;
      for (let C = -10; C <= 10; C += 2) o.beam([v, C, k(v) + 0.3], [v, C, k(v) + y - 0.18], 0.07, 4);
      const A = c === 0 ? v + 1.99 : v - 0.58;
      Yt(s, e, [A, 12.4, k(v) + 0.25], [A, -3.2, k(v) + y + 0.1], 1.2);
    }
    const D = l + (t - l) * $.dome_x_offsets[c], H = I(D), E = new G(h, `Cargo.${r.id}.dome`, "white", "cargo");
    E.beam([D, 0, H], [D, 0, H + 1.4], 2.25, 40, !0), E.sphere([D, 0, H + 1.4], [2.25, 2.25, 0.38], 32, 10), E.finish(), et(o, [D, 0, H + 1.48], 2.3, 0.035, [0, 0, 1], 40);
    const Z = l + (t - l) * 0.28, L = h.empty(`CARGO_TANK_${c + 1}_SLOSH_IND`, "cargo", [Z, 0, H + 0.55]), X = new T.MeshStandardMaterial({
      name: `lng.cargo_tank_${c + 1}_slosh`,
      color: 3718648,
      emissive: 165063,
      emissiveIntensity: 0.45,
      metalness: 0.15,
      roughness: 0.35
    }), tt = new T.Mesh(n, X);
    tt.name = `CARGO_TANK_${c + 1}_SLOSH_BAR`, L.add(tt), d.push({ tankIndex: c, pivot: L, fillBar: tt, sloshMat: X });
  });
  const a = new G(h, "Cargo.vent-masts", "white", "cargo"), m = new G(h, "Cargo.vent-cages", "rail", "cargo"), _ = new G(h, "Cargo.vent-terminal-cowls", "steel", "cargo");
  $.vent_mast_x.forEach((r, c) => {
    const l = $.vent_mast_y[c], t = I(r), x = $.vent_mast_top_z[c] - t - 0.7;
    a.beam([r, l, t], [r, l, t + x], 0.34, 24);
    for (const g of [-0.6, 0.6]) a.beam([r - 0.7, l + g, t], [r, l, t + 4], 0.1, 8);
    a.box([r, l, t + x - 0.8], [2.1, 2.1, 0.15]), m.rail([[r - 1, l - 1, t + x - 0.7], [r + 1, l - 1, t + x - 0.7], [r + 1, l + 1, t + x - 0.7], [r - 1, l + 1, t + x - 0.7], [r - 1, l - 1, t + x - 0.7]], 1, 1.5, 0.03), Dt(a, m, r + 0.48, l, t + 0.1, t + x - 0.65, 0.55, !0);
    for (const g of [-0.55, 0, 0.55]) _.beam([r, l + g, t + x - 0.7], [r, l + g, t + x + 0.7], 0.17, 12);
  }), a.finish(), m.finish(), _.finish();
  const i = $.compressor_house, f = i.x, b = I(f), p = i.width, S = i.length, w = i.height;
  h.box("Cargo.compressor-room", [f, 0, b + w / 2], [S, p, w], "white", "cargo", 0.06), h.box("Cargo.compressor-roof", [f, 0, b + w + 0.1], [S + 0.6, p + 0.6, 0.2], "deck", "cargo"), e.rail([[f - S / 2, -p / 2, b + w + 0.22], [f + S / 2, -p / 2, b + w + 0.22], [f + S / 2, p / 2, b + w + 0.22], [f - S / 2, p / 2, b + w + 0.22]], 1.05, 2.1, 0.03);
  const z = new G(h, "Cargo.compressor-louvers", "dark", "cargo");
  for (const r of [-1, 1])
    for (const c of [f - 5, f, f + 5]) {
      z.box([c, r * (p / 2 + 0.025), b + 2.6], [2.9, 0.05, 1.6]);
      for (let l = 0; l < 7; l++) o.box([c, r * (p / 2 + 0.07), b + 1.9 + l * 0.22], [2.9, 0.12, 0.055]);
    }
  return z.finish(), e.finish(), u.finish(), o.finish(), s.finish(), d;
}
function Ct(h) {
  const e = $.pipe_spine.mast_bypass, u = e.half_length_m, o = e.plateau_half_length_m;
  let s = 0;
  for (const d of xt) {
    const n = Math.max(0, Math.min(1, (u - Math.abs(h - d)) / (u - o))), a = n * n * (3 - 2 * n);
    a > s && (s = a);
  }
  return e.lateral_offset_m * s;
}
function Re(h) {
  const e = new G(h, "Piping.insulated-main-lines", "pipe", "piping"), u = new G(h, "Piping.flanges-and-bolts", "steel", "piping"), o = new G(h, "Piping.support-shoes", "white", "piping"), s = new G(h, "Piping.valve-handwheels", "red", "piping"), d = new G(h, "Piping.service-rails", "rail", "piping"), n = new G(h, "Piping.grating-supports", "steel", "piping"), a = new G(h, "Piping.valve-bodies", "machine", "piping"), m = 16, _ = $.pipe_spine, i = _.start_x, f = _.end_x, b = Math.ceil((f - i) / _.support_pitch), p = _.mast_bypass;
  for (let c = 0; c < _.y.length; c++) {
    const l = _.y[c], t = _.rise_above_roof[c], x = _.radii[c], g = /* @__PURE__ */ new Set([i, f]);
    for (const M of xt)
      for (const P of [-8, -4, 0, p.plateau_half_length_m, p.half_length_m])
        i < M + P && M + P < f && g.add(M + P);
    const y = [...g].sort((M, P) => M - P).map((M) => [M, l + Ct(M), I(M) + t + c * 0.02]);
    mt(e, y, x, m, 0.85);
    for (let M = Math.ceil(i + 3); M < Math.floor(f - 1); M += 12)
      xt.some((P) => p.plateau_half_length_m - 0.8 < Math.abs(M - P) && Math.abs(M - P) < p.half_length_m + 0.8) || St(u, [M, l + Ct(M), I(M) + t + c * 0.02], [1, 0, 0], x * 1.5);
  }
  for (let c = 0; c <= b; c++) {
    const l = i + (f - i) * c / b, t = I(l), x = Ct(l);
    o.box([l, x, t + 0.17], [0.18, 8.4, 0.3]);
    for (const g of [-3.8, 3.8]) o.box([l, g + x, t + 0.05], [0.55, 0.55, 0.1]);
    for (const g of _.y) o.box([l, g + x, t + 0.42], [0.28, 0.25, 0.4]);
  }
  for (let c = 0; c < b; c++) {
    const l = i + (f - i) * (c + 0.5) / b, t = I(l) + 0.26;
    n.box([l, -6.6, t], [(f - i) / b, 1.25, 0.1]);
    for (let x = 0; x < 12; x++) o.box([l - (f - i) / b / 2 + x * (f - i) / b / 12, -6.6, t + 0.075], [0.035, 1.24, 0.05]);
  }
  d.rail([i, -45, 10, 60, f].map((c) => [c, -7.25, I(c) + 0.32]), 1.05, 2.3, 0.029);
  const S = $.manifold, w = S.x, z = I(w), r = k(w);
  for (const [c, l] of [[1, "port"], [-1, "starboard"]]) {
    const t = c * 21;
    n.box([w, t, r + 0.34], [17.5, 3.15, 0.25]), o.box([w, t, r + 0.1], [18, 3.4, 0.15]), d.rail([[w - 8.6, t - c * 1.5, r + 0.5], [w - 8.6, t + c * 1.5, r + 0.5], [w + 8.6, t + c * 1.5, r + 0.5], [w + 8.6, t - c * 1.5, r + 0.5]], 1.05, 2, 0.035), S.branch_x.forEach((x, g) => {
      const y = w + x, M = g !== 2 ? S.pipe_radius : 0.28, P = [[y, _.y[g], z + 0.65], [y, _.y[g], z + 2.1], [y, c * 11.8, z + 2.1], [y, c * 20.7, r + 2.25], [y, c * 21.8, r + 2.25]];
      mt(e, P, M, m, 1), St(u, P[P.length - 1], [0, c, 0], M * 1.6), St(u, [y, c * 11, z + 2.1], [0, c, 0], M * 1.42), a.sphere([y, t, r + 2.25], [0.55, 0.48, 0.48], 20, 10), a.beam([y, t, r + 2.25], [y, t, r + 3.12], 0.11, m), et(s, [y, t, r + 3.22], 0.38, 0.04, [0, 0, 1], 24);
      for (const V of [0, Math.PI / 2])
        s.beam([y - 0.36 * Math.cos(V), t - 0.36 * Math.sin(V), r + 3.22], [y + 0.36 * Math.cos(V), t + 0.36 * Math.sin(V), r + 3.22], 0.025, 6);
      o.box([y, c * 17, r + 0.6], [0.6, 0.6, 1.2]), o.beam([y, c * 17, r + 0.6], [y, c * 17, r + 6], 0.09, 8);
    }), h.box(`Piping.ESD.${l}`, [w + 9.4, c * 20.9, r + 1.2], [0.6, 0.8, 1.8], "yellow", "piping");
    for (const x of [w - 8, w + 8]) o.beam([x, t, r + 0.5], [x, t, r + 1.3], 0.14, 8);
  }
  $.trunks.forEach((c, l) => {
    const t = c.start_x + (c.end_x - c.start_x) * $.dome_x_offsets[l], x = I(t);
    let g = xt[0];
    for (const M of xt) Math.abs(M - t) < Math.abs(g - t) && (g = M);
    const y = 0 < g - t && g - t < 4.5 ? -1 : 1;
    for (const M of [-1.2, 0, 1.2])
      mt(e, [[t + y * 0.3, M, x + 1.55], [t + y * 3.1, M, x + 1.55], [t + y * 3.1, M, x + 0.7]], 0.18, m, 0.5), St(u, [t + y * 2.5, M, x + 1.55], [y, 0, 0], 0.29), a.beam([t + y * 2.3, M, x + 1.55], [t + y * 2.3, M, x + 2.05], 0.08, 8), et(s, [t + y * 2.3, M, x + 2.1], 0.23, 0.026, [0, 0, 1], 16);
    o.box([t - 3.3, 3, x + 1.1], [1.3, 0.7, 2.2]);
  });
  for (const c of [-1, 1]) {
    const l = c * 9.4;
    mt(e, [-92, -45, 0, 55, 102].map((t) => [t, l, I(t) + 0.24]), 0.07, 8, 0.3);
    for (let t = -89; t < 103; t += 7)
      o.box([t, l, I(t) + 0.09], [0.23, 0.32, 0.18]), mt(e, [[t, l, I(t) + 0.24], [t, l, I(t) + 0.65], [t, l + c * 0.3, I(t) + 0.65]], 0.034, 6, 0.12);
  }
  for (let c = -88; c < 98; c += 11) {
    const l = I(c);
    a.box([c, 6.6, l + 0.4], [0.4, 0.28, 0.65]), mt(e, [[c, 6.6, l + 0.4], [c, 5.5, l + 0.4], [c, 5.5, l + 0.12]], 0.035, 6, 0.18);
  }
  e.finish(!0), [u, o, s, d, n, a].forEach((c) => c.finish());
}
function Fe(h, e, u, o, s) {
  const d = Jt(1024, 160, (_, i, f) => {
    _.clearRect(0, 0, i, f), _.fillStyle = "#05080a", _.textAlign = "center", _.textBaseline = "middle", _.font = '700 84px "Arial","Helvetica Neue",sans-serif', _.fillText(u, i / 2, f / 2);
  }), n = new T.MeshStandardMaterial({
    name: `${e}.mat`,
    color: 16777215,
    transparent: !0,
    alphaTest: 0.2,
    roughness: 0.5,
    polygonOffset: !0,
    polygonOffsetFactor: -2,
    side: T.DoubleSide,
    ...d ? { map: d } : { opacity: 0 }
  }), a = new T.PlaneGeometry(u.length * s * 0.68, s * 1.45), m = new T.Mesh(a, n);
  m.name = e, m.position.set(o[0], o[1], o[2]), m.quaternion.setFromRotationMatrix(new T.Matrix4().set(0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1)), h.group("superstructure").add(m);
}
function Ge(h) {
  const e = At, u = e.house_x, o = e.house_length, s = e.house_width, d = k(u), n = e.deck_height, a = e.house_floors, m = d + a * n, _ = new G(h, "House.structure", "white", "superstructure"), i = new G(h, "House.deck-overhangs", "white", "superstructure"), f = new G(h, "House.external-decks", "deck", "superstructure"), b = new G(h, "House.windows", "glass", "superstructure"), p = new G(h, "House.window-frames", "white", "superstructure"), S = new G(h, "House.rails", "rail", "superstructure"), w = new G(h, "House.doors-and-louvers", "dark", "superstructure"), z = new G(h, "House.open-stairs", "steel", "superstructure");
  for (let v = 0; v < a; v++) {
    const A = d + v * n, C = s - (v >= 3 ? 1 : 0), j = o - (v >= 3 ? 1 : 0);
    v === 0 ? _.box([u, 0, A + n / 2 - 0.15], [j, C, n + 0.3]) : (_.box([u, 0, A + n / 2], [j, C, n]), i.box([u, 0, A + 0.08], [j + 2.6, C + 2.4, 0.2]), f.box([u, 0, A + 0.23], [j + 2.5, C + 2.3, 0.1]));
    for (const q of [-1, 1]) {
      const ot = q * (C / 2 + 0.055);
      for (let K = 0; K < 9; K++) {
        const at = u - j / 2 + 2 + K * (j - 4) / 8;
        p.box([at, ot, A + 2], [1.17, 0.1, 1.12]), b.box([at, ot + q * 0.06, A + 2], [1, 0.04, 0.94]), p.box([at, ot + q * 0.09, A + 2], [0.045, 0.06, 0.94]);
      }
      S.rail([[u - j / 2 - 1, q * (C / 2 + 1), A + 0.26], [u + j / 2 + 1, q * (C / 2 + 1), A + 0.26]], 1.05, 2, 0.029), w.box([u + j / 2 - 2, ot, A + 1.17], [0.9, 0.06, 2.1]), p.box([u + j / 2 - 2.32, ot + q * 0.1, A + 1.2], [0.035, 0.06, 0.3]);
      const W = u - j / 2 - 0.7, Q = q * (C / 2 + 2.05);
      let Mt = [W, Q, A + 0.28], gt = [W + 5.2, Q, A + n + 0.28];
      v % 2 === 1 && (Mt = [W + 5.2, Q, A + 0.28], gt = [W, Q, A + n + 0.28]), Yt(z, S, Mt, gt, 1.15), i.box([gt[0], Q, A + n + 0.1], [1.8, 1.7, 0.2]);
    }
    for (const q of [-1, 1]) {
      const ot = u + q * (j / 2 + 0.03);
      for (let W = -10; W <= 10; W += 3) b.box([ot, W, A + 2], [0.05, 1.12, 1]);
    }
  }
  const r = e.bridge_width, c = o - 1, l = e.bridge_height, t = u + c / 2, x = u - c / 2, g = [[x, -r / 2], [t - 2, -r / 2], [t, -r / 2 + 3], [t, r / 2 - 3], [t - 2, r / 2], [x, r / 2]], y = [...g.map(([v, A]) => [v, A, m]), ...g.map(([v, A]) => [v, A, m + l])], M = g.length, P = [Array.from({ length: M }, (v, A) => M - 1 - A), Array.from({ length: M }, (v, A) => M + A)];
  for (let v = 0; v < M; v++) P.push([v, (v + 1) % M, (v + 1) % M + M, v + M]);
  h.meshObject("House.bridge-envelope", y, P, "white", "superstructure", !1), i.box([u, 0, m + 0.09], [c + 1, e.bridge_wingspan, 0.26]), f.box([u, 0, m + 0.29], [c + 0.8, e.bridge_wingspan - 0.3, 0.14]);
  for (let v = 0; v < 14; v++) {
    const A = -10 + v * 1.6;
    b.box([t + 0.035, A, m + 2.2], [0.06, 1.4, 1.38]), p.box([t + 0.13, A, m + 1.45], [0.2, 1.6, 0.1]);
  }
  for (const v of [-1, 1]) {
    for (let C = 0; C < 11; C++) b.box([x + 1.6 + C * 1.85, v * (r / 2 + 0.04), m + 2.15], [1.55, 0.06, 1.35]);
    const A = v * (e.bridge_wingspan / 2 - 2);
    _.box([t - 4.5, A, m + 1.3], [7.3, 3.7, 2.4]), b.box([t - 0.81, A, m + 1.7], [0.05, 3, 1.2]), b.box([t - 4.5, v * (e.bridge_wingspan / 2 - 0.12), m + 1.7], [6.4, 0.05, 1.2]), i.box([t - 4.5, A, m + 2.55], [7.8, 4.2, 0.23]), S.rail([[x - 0.2, v * (e.bridge_wingspan / 2 - 0.12), m + 0.4], [t - 8.4, v * (e.bridge_wingspan / 2 - 0.12), m + 0.4]], 1.05, 2, 0.03), _.beam([u, v * (s / 2 - 1), m - 4.5], [u + 2, v * (e.bridge_wingspan / 2 - 1), m - 0.05], 0.22, 6);
  }
  const V = m + l;
  i.box([u, 0, V + 0.12], [c + 1.2, r + 1.2, 0.24]), f.box([u, 0, V + 0.3], [c + 1, r + 1, 0.12]), S.rail([[x, -r / 2, V + 0.4], [t, -r / 2, V + 0.4], [t, r / 2, V + 0.4], [x, r / 2, V + 0.4], [x, -r / 2, V + 0.4]], 1.05, 2.2, 0.028);
  const R = e.funnel_x, F = e.funnel_base_z, N = e.funnel_height, D = k(R);
  h.box("Funnel.engine-casing", [R, 0, (D + F) / 2], [8.4, 9.4, F - D], "white", "superstructure", 0.05), h.box("Funnel.housing", [R, 0, F + (N - 0.5) / 2], [8.4, 9.4, N - 0.5], "white", "superstructure", 0.18), h.box("Funnel.red-cap", [R, 0, F + N - 0.9], [8.5, 9.5, 1.9], "red", "superstructure", 0.15);
  const H = new G(h, "Funnel.exhausts", "dark", "superstructure");
  for (const [v, A] of [[R - 2, -2], [R - 2, 2], [R + 1.6, -2], [R + 1.6, 2]]) H.beam([v, A, F + N], [v, A, F + N + 2], 0.55, 20);
  for (const v of [-1, 1]) {
    w.box([R, v * 4.75, F + 5.4], [6.4, 0.08, 4.1]);
    for (let A = 0; A < 16; A++) p.box([R, v * 4.84, F + 3.5 + A * 0.25], [6.4, 0.15, 0.075]);
    S.rail([[R - 4.5, v * 5.1, F + 2.2], [R + 4.5, v * 5.1, F + 2.2]], 1, 2, 0.03), i.box([R, v * 5.15, F + 2.1], [9.4, 1.4, 0.18]);
  }
  const E = new G(h, "Navigation.main-mast", "white", "superstructure"), Z = new G(h, "Navigation.aerials", "dark", "superstructure"), L = u + 3, X = V + 12.3;
  E.beam([L, 0, V], [L, 0, X], 0.23, 16);
  for (const v of [-2.2, 2.2]) E.beam([L - 2, v, V], [L, 0, V + 5], 0.12, 10);
  for (const [v, A] of [[7.3, 8.2], [10.4, 5.4]]) E.beam([L, -A / 2, V + v], [L, A / 2, V + v], 0.1, 12);
  const tt = new G(h, "Navigation.satellite-domes", "white", "superstructure");
  for (const v of [-5.5, 5.5])
    E.beam([u - 4, v, V], [u - 4, v, V + 2], 0.18, 12), tt.sphere([u - 4, v, V + 2.55], [1.05, 1.05, 1.2], 40, 24);
  tt.finish(!0);
  for (let v = 0; v < 7; v++) {
    const A = -9.2 + v * 3.2;
    Z.beam([t + 0.11, A, m + 1.56], [t + 0.11, A + 0.42, m + 2.6], 0.018, 6);
  }
  for (const v of [-1, 1]) {
    const A = v * (e.bridge_wingspan / 2 - 2);
    w.box([t - 3.3, A, m + 1], [1.2, 0.8, 0.85]), b.box([t - 3.1, A, m + 1.5], [0.8, 0.55, 0.08]);
  }
  for (const [v, A] of [[u + 6, -8], [u + 6, 8], [u - 5, 0]]) Z.beam([v, A, V], [v, A, V + 4.5], 0.035, 8);
  Dt(E, S, L + 0.33, 0, V, X, 0.45, !1);
  for (const [v, A, C] of [[u + 1, -4, V + 3.4], [u + 1, 4, V + 4.6]])
    E.beam([v, A, V], [v, A, C], 0.13, 12), E.box([v, A, C], [3.4, 0.32, 0.18]);
  Fe(h, "House.front-name", "GREENERGY OCEAN", [t + 0.12, 0, m + 0.72], 0.6), [_, i, f, b, p, S, w, z, H, E, Z].forEach((v) => v.finish());
}
const bt = Ht;
function Ce(h) {
  const e = '"STHeiti Light","STHeiti","PingFang SC","Arial Unicode MS",sans-serif', u = '"Arial","Helvetica Neue",sans-serif', o = h.group("equipment");
  for (const a of [-1, 1]) {
    o.add(
      Ft(
        h.decals,
        `Hull.identity.${a}`,
        a,
        111.5,
        12.7,
        28,
        5.2,
        [
          { text: "绿能瀛", yFrac: 0.25, sizePx: 1.8, font: e, color: "#e6ebe0" },
          { text: "GREENERGY OCEAN", yFrac: 0.75, sizePx: 1.45, font: u, weight: "700", color: "#e6ebe0" }
        ],
        (i, f) => lt(i, f, a)[1] * a - 0.015,
        0.03,
        28,
        8
      )
    );
    for (const i of [-65, 25, 99]) {
      o.add(
        Ft(
          h.decals,
          `Hull.tug.${a}.${i}`,
          a,
          i,
          3.1,
          2.2,
          1,
          [{ text: "TUG", yFrac: 0.5, sizePx: 0.55, font: u, weight: "700", color: "#e6ebe0" }],
          (b, p) => lt(b, p, a)[1] * a,
          0.025,
          6,
          3
        )
      );
      const f = new G(h, `Hull.tug-brackets.${a}.${i}`, "marking", "equipment");
      for (const b of [i - 0.95, i + 0.95]) {
        const p = lt(b, 3.1, a);
        f.beam([p[0], p[1], 2.7], [p[0], p[1], 3.5], 0.023, 4);
      }
      f.finish();
    }
    for (const i of [140, -120])
      o.add(
        Ft(
          h.decals,
          `Hull.draft.${a}.${i}`,
          a,
          i,
          -0.5,
          1.2,
          2.5,
          [0, 1, 2, 3, 4, 5].map((f) => ({
            text: String(15 - f),
            yFrac: 0.1 + f * 0.16,
            sizePx: 0.28,
            font: u,
            weight: "700",
            color: "#e6ebe0"
          })),
          (f, b) => lt(f, b, a)[1] * a - 0.026,
          0.028,
          6,
          12
        )
      );
    const m = lt(0, 1, a), _ = new G(h, `Hull.loadline.${a}`, "marking", "equipment");
    et(_, m, 0.34, 0.035, [0, a, 0], 24), _.beam([-1.1, m[1], 1], [1.1, m[1], 1], 0.035, 4), _.finish();
  }
  const s = Jt(1024, 280, (a, m, _) => {
    a.clearRect(0, 0, m, _), a.fillStyle = "#e6ebe0", a.textAlign = "center", a.textBaseline = "middle", a.font = `700 82px ${u}`, a.fillText("GREENERGY OCEAN", m / 2, 82), a.font = `600 50px ${u}`, a.fillText("SINGAPORE", m / 2, 200);
  }), d = new T.MeshStandardMaterial({
    name: "Hull.transom-name.mat",
    color: 16777215,
    transparent: !0,
    alphaTest: 0.2,
    roughness: 0.5,
    polygonOffset: !0,
    polygonOffsetFactor: -2,
    side: T.DoubleSide,
    ...s ? { map: s } : { opacity: 0 }
  }), n = new T.Mesh(new T.PlaneGeometry(17.5, 4.8), d);
  n.name = "Hull.transom-name", n.position.set(-149.55, 0, 11.85), n.quaternion.setFromRotationMatrix(new T.Matrix4().set(0, 0, -1, 0, -1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1)), o.add(n);
}
function ke(h) {
  const e = new G(h, "Deck.perimeter-rails", "rail", "equipment"), u = new G(h, "Deck.safety-stripes", "yellow", "equipment"), o = new G(h, "Deck.steel-equipment", "steel", "equipment"), s = new G(h, "Deck.mooring-machines", "machine", "equipment"), d = new G(h, "Deck.ropes-and-recesses", "dark", "equipment"), n = new G(h, "Deck.white-equipment", "white", "equipment"), a = new G(h, "Deck.mooring-cable", "rope", "equipment"), m = new G(h, "Deck.fire-stations", "red", "equipment");
  for (const r of [-1, 1]) {
    const c = [];
    for (let t = 2; t < 176; t += 2) {
      const x = Gt(t / 180, 1, r);
      x[0] < 138 && c.push([x[0], x[1] - r * 0.18, x[2] + 0.09]);
    }
    const l = Gt(175 / 180, 1, r);
    l[0] < 138 && c.push([l[0], l[1] - r * 0.18, l[2] + 0.09]), e.rail(c, 1.05, 3.6, 0.03);
    for (let t = 0; t < c.length - 1; t++) {
      const x = c[t], g = c[t + 1];
      u.beam([x[0], x[1] - r * 0.45, x[2]], [g[0], g[1] - r * 0.45, g[2]], 0.028, 4);
    }
  }
  for (const [r, c] of bt.mooring.winches) {
    const l = k(r);
    o.box([r, c, l + 0.22], [4.6, 3.8, 0.4]);
    for (const t of [r - 1.3, r + 1.3])
      s.box([t, c, l + 0.85], [0.35, 2.2, 1.5]), s.beam([t - 0.13, c, l + 1.55], [t + 0.13, c, l + 1.55], 1.03, 24);
    d.beam([r - 1.14, c, l + 1.55], [r + 1.14, c, l + 1.55], 0.75, 24), s.box([r + 2.2, c, l + 0.95], [1.25, 1.65, 1.3]), s.beam([r + 2.2, c - 0.6, l + 1.2], [r + 2.2, c + 0.6, l + 1.2], 0.55, 16);
    for (let t = 0; t < 10; t++) et(a, [r - 1.1 + t * 0.24, c, l + 1.55], 0.77, 0.039, [1, 0, 0], 10);
    for (let t = 0; t < 6; t++) s.box([r + 2.2, c - 0.64 + t * 0.25, l + 1.08], [1.31, 0.07, 0.88]);
    o.beam([r + 1.45, c, l + 1.5], [r + 2.2, c, l + 1.5], 0.19, 16), s.box([r - 2, c - 1.6, l + 0.6], [0.55, 0.65, 0.75]), o.beam([r - 2, c - 1.6, l + 0.9], [r - 2, c - 1.6, l + 1.7], 0.055, 8), et(o, [r - 2, c - 1.6, l + 1.8], 0.23, 0.035, [0, 1, 0], 20);
    for (const t of [-1.4, 1.4]) s.beam([r - 1.8, c + t, l + 0.3], [r - 1.8, c + t, l + 1.6], 0.12, 10);
  }
  for (const r of bt.mooring.bollards_x)
    for (const c of [-1, 1]) {
      const l = c * (Ut(r) - 1), t = k(r);
      s.box([r, l, t + 0.16], [2.6, 1, 0.3]);
      for (const x of [r - 0.75, r + 0.75])
        s.beam([x, l, t + 0.3], [x, l, t + 1.1], 0.23, 16), s.box([x, l, t + 1.15], [0.7, 0.6, 0.13]);
      et(o, [r + 1.9, l, t + 0.6], 0.41, 0.12, [0, c, 0], 24);
    }
  for (const r of [-1, 1]) {
    const [c, l, t] = lt(132, 10, r), x = Te(c, t, r);
    for (let y = 0; y < x.length - 1; y++) {
      o.beam(x[y], x[y + 1], 0.105, 6);
      const M = [[c, l + r * 0.12, t + 0.47], x[y], x[y + 1]];
      d.add(M, r === 1 ? [[0, 2, 1]] : [[0, 1, 2]], !1, !0);
    }
    d.box([c, l + r * 0.093, t], [0.9, 0.14, 1.9]), o.beam([c, l + r * 0.17, t + 0.7], [c + 0.25, l + r * 0.38, t - 1.15], 0.24, 12), o.box([c + 0.2, l + r * 0.4, t - 1.2], [1, 0.75, 0.62]);
    for (const y of [-1, 1]) {
      const M = c + y * 0.25, P = c + y * 1.38;
      o.beam([M, l + r * 0.4, t - 1.25], [P, l + r * 0.65, t - 1.55], 0.27, 10);
      const V = [
        [-0.4, 0.3, -1.7],
        [0.65, 0.3, -1.7],
        [0.24, 0.04, -0.3],
        [-0.3, 0.04, -0.55],
        [-0.4, 0.62, -1.7],
        [0.65, 0.62, -1.7],
        [0.24, 0.29, -0.3],
        [-0.3, 0.29, -0.55]
      ].map(([R, F, N]) => [P + y * R, l + r * F, t + N]);
      o.add(V, [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]);
    }
    const g = Array.from({ length: 25 }, (y, M) => Gt((138 + 11.5 * M / 24 + 149.5) / 299, 1, r));
    for (let y = 0; y < g.length - 1; y++) {
      const M = g[y], P = g[y + 1], V = y === 3 || y === 4 || y === 10 || y === 11 ? [[0, 0.28], [0.85, 1.13]] : [[0, 1.13]];
      for (const [R, F] of V) {
        const N = [];
        for (const D of [0.05, 0.19])
          for (const [H, E] of [[M, R], [P, R], [P, F], [M, F]])
            N.push([H[0], H[1] - r * D, H[2] + E]);
        s.add(N, [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]);
      }
      s.beam([M[0], M[1] - r * 0.1, M[2] + 1.13], [P[0], P[1] - r * 0.1, P[2] + 1.13], 0.07, 6), y % 3 === 0 && s.beam([M[0], M[1] - r * 0.5, M[2] + 0.08], [M[0], M[1] - r * 0.2, M[2] + 0.99], 0.07, 4);
    }
    for (let y = 0; y < 44; y++) {
      const M = y / 43, P = 130 + 7 * M, V = r * (6 + 4 * M), R = k(P) + 0.09 + 0.12 * (1 - M);
      et(d, [P, V, R], 0.14, 0.041, y % 2 ? [0, 0, 1] : [0, 1, 0], 12);
    }
    d.beam([137, r * 10, k(137) + 0.02], [137, r * 10, k(137) + 0.12], 0.45, 20);
  }
  const _ = bt.foremast, i = _.x, f = I(i), b = _.top_z - f;
  n.beam([i, 0, f], [i, 0, f + b], 0.3, 20);
  for (const r of [-2, 2]) n.beam([i + 1, r, f], [i, 0, f + 7], 0.16, 10);
  n.box([i, 0, f + b - 1.5], [3.3, 4, 0.18]), e.rail([[i - 1.6, -2, f + b - 1.4], [i + 1.6, -2, f + b - 1.4], [i + 1.6, 2, f + b - 1.4], [i - 1.6, 2, f + b - 1.4], [i - 1.6, -2, f + b - 1.4]], 1, 1.7, 0.032), Dt(n, e, i + 0.5, 0, f, f + b - 1.4, 0.55, !0);
  for (const r of [-1.1, 0, 1.1]) d.box([i, r, f + b], [0.42, 0.42, 0.5]);
  const p = bt.lifeboats, S = new G(h, "Lifesaving.enclosed-boats", "orange", "equipment"), w = new G(h, "Lifesaving.windows", "glass", "equipment"), z = [[-0.5, 0.08], [-0.42, 0.7], [-0.28, 1], [0.23, 1], [0.4, 0.72], [0.5, 0.05]];
  for (const r of [-1, 1]) {
    const c = p.x, l = r * p.y, t = p.z, x = p.length, g = p.beam / 2, y = p.height / 2, M = 24, P = [];
    for (const [R, F] of z)
      for (let N = 0; N < M; N++) {
        const D = Y * N / M;
        P.push([c + R * x, l + g * F * Math.cos(D), t + y * F * Math.sin(D)]);
      }
    const V = [Array.from({ length: M }, (R, F) => M - 1 - F), Array.from({ length: M }, (R, F) => (z.length - 1) * M + F)];
    for (let R = 0; R < z.length - 1; R++)
      for (let F = 0; F < M; F++) V.push([R * M + F, R * M + (F + 1) % M, (R + 1) * M + (F + 1) % M, (R + 1) * M + F]);
    S.add(P, V, !0), S.sphere([c + 0.4, l, t + 0.6], [2.8, 1.3, 1.1], 24, 12);
    for (const R of [c - 1.5, c - 0.35, c + 0.8, c + 1.95]) w.box([R, l + r * 1.14, t + 1], [0.83, 0.07, 0.6]);
    n.box([c, l, t - 2.25], [11.5, 4.7, 0.24]);
    for (const R of [c - 3, c + 3])
      n.beam([R, l - r * 2, t - 2.2], [R, l - r * 2, t + 3], 0.19, 12), n.beam([R, l - r * 2, t + 3], [R, l, t + 3.7], 0.19, 12), a.beam([R, l, t + 3.7], [R, l, t + 1], 0.022, 6);
    e.rail([[c - 5.6, l + r * 2.2, t - 2.1], [c + 5.6, l + r * 2.2, t - 2.1]], 1.05, 2.2, 0.03);
  }
  for (const r of [-1, 1]) {
    const c = bt.cranes, l = c.manifold_x, t = r * 20.83, x = k(l), g = c.boom_length;
    n.beam([l, t, x], [l, t, x + 4], 0.55, 24), o.beam([l, t, x + 3.18], [l, t, x + 3.53], 0.79, 20), w.box([l, t + r * 0.917, x + 4.55], [1.26, 0.067, 0.75]);
    for (let y = 0; y < 6; y++)
      n.beam(
        [l - y * g / 6, t - 0.45, x + 4.8 + y * 1.6 / 6],
        [l - (y + 1) * g / 6, t + 0.45, x + 4.8 + (y + 1) * 1.6 / 6],
        0.069,
        6
      );
    n.box([l, t, x + 4.3], [1.9, 1.8, 1.8]);
    for (const y of [-0.45, 0.45]) n.beam([l, t + y, x + 4.8], [l - g, t + y, x + 6.4], 0.2, 10);
    d.beam([l - 0.8, t, x + 3.8], [l - g * 0.65, t, x + 5.8], 0.14, 12), a.beam([l, t, x + 5.5], [l - g, t, x + 6.9], 0.026, 6), a.beam([l - g, t, x + 6.9], [l - g, t, x + 2.5], 0.026, 6), et(o, [l - g, t, x + 2.3], 0.17, 0.06, [0, 1, 0], 16);
  }
  for (const r of [-95, -50, 0, 50, 96, 123])
    for (const c of [-1, 1]) {
      const l = c * (Ut(r) - 1.4), t = k(r);
      m.box([r, l, t + 0.75], [0.5, 0.55, 1.4]), n.box([r + 1, l, t + 0.8], [0.55, 0.55, 1.5]), n.beam([r + 2, l, t], [r + 2, l, t + 1.4], 0.16, 12), n.sphere([r + 2, l, t + 1.45], [0.34, 0.28, 0.17], 16, 8);
    }
  [e, u, o, s, d, n, a, m, w].forEach((r) => r.finish()), S.finish(!0), Ce(h);
}
function Ne(h) {
  const e = bt.propulsion, u = [], o = [];
  for (const [s, d] of Object.entries(e.sides)) {
    const n = d * e.shaft_y, a = e.shaft_z, m = e.propeller_x, _ = e.radius, i = new G(h, `Propulsion.shaft.${s}`, "steel", "propulsion");
    i.beam([e.shaft_front_x, n, a], [m + 0.35, n, a], 0.4, 20), i.finish();
    const f = Lt(`ACT.Propeller.${s}`, h.group("propulsion"), [m, n, a]), b = new G(h, `Propulsion.hub.${s}`, "bronze", "propulsion", f.content);
    b.sphere([0, 0, 0], [0.85, 0.62, 0.62], 24, 14), b.finish(!0);
    const [p, S] = h.tier === "high" ? [18, 10] : h.tier === "medium" ? [14, 8] : [9, 5], w = [], z = [];
    for (let P = 0; P < e.blades; P++) {
      const V = w.length;
      for (let R = 0; R <= p; R++) {
        const F = R / p, N = 0.48 + (_ - 0.48) * F, D = P * Y / e.blades + d * 0.55 * F, H = 0.24 + 1.5 * Math.sin(Math.PI * F) ** 0.65;
        for (let E = 0; E <= S; E++) {
          const Z = E / S - 0.5, L = D + Z * H / N, X = d * (Z * (1.15 - 0.65 * F) + 0.15 * Math.sin(Math.PI * (Z + 0.5)));
          w.push([X, N * Math.cos(L), N * Math.sin(L)]);
        }
      }
      for (let R = 0; R < p; R++)
        for (let F = 0; F < S; F++)
          z.push([V + R * (S + 1) + F, V + (R + 1) * (S + 1) + F, V + (R + 1) * (S + 1) + F + 1, V + R * (S + 1) + F + 1]);
    }
    const r = lo(w, z, 0.07);
    h.meshObject(`Propulsion.screw.${s}`, r.verts, r.faces, "bronze", "propulsion", !0, void 0, f.content), u.push({ label: s, side: d, node: f.joint });
    const c = Lt(`ACT.Rudder.${s}`, h.group("propulsion"), [e.rudder_x, n, e.rudder_z]), l = [], t = 40, x = e.rudder_chord;
    for (const [P, V] of [[-4.35, 0.76], [e.rudder_halfheight, 1]])
      for (let R = 0; R < t; R++) {
        const F = R * Y / t;
        l.push([x / 2 * Math.cos(F) * V, 0.36 * Math.sin(F) * (1 + 0.28 * Math.cos(F)), P]);
      }
    const g = [Array.from({ length: t }, (P, V) => t - 1 - V), Array.from({ length: t }, (P, V) => t + V)];
    for (let P = 0; P < t; P++) g.push([P, (P + 1) % t, (P + 1) % t + t, P + t]);
    h.meshObject(`Propulsion.rudder.${s}`, l, g, "antifouling", "propulsion", !0, void 0, c.content);
    const y = new G(h, `Propulsion.rudder-stock.${s}`, "steel", "propulsion");
    y.beam([e.rudder_x, n, e.rudder_z + e.rudder_halfheight - 0.15], [e.rudder_x, n, 4], 0.24, 16), y.finish();
    const M = new G(h, `Propulsion.stern-bearings.${s}`, "antifouling", "propulsion");
    M.beam(
      [e.rudder_x, n, e.rudder_z + e.rudder_halfheight + 0.18],
      [e.rudder_x, n, 4.05],
      0.61,
      16,
      !0
    ), M.beam([m + 1.15, n, a], [m + 4.15, n, a], 0.71, 16, !0);
    for (const P of [-1, 1]) M.beam([m + 2.8, n, a], [m + 3.4, n + P * 2.2, 0.18], 0.34, 10, !0);
    M.finish(!0), o.push({ label: s, side: d, node: c.joint });
  }
  return { props: u, rudders: o };
}
const qt = [
  { id: "internal_propulsion_plant", label: "双机 WinGD X-DF 双燃料主机与双轴系", category: "propulsion", explode: [0, 6, -10] },
  { id: "internal_steering_drive", label: "双舵电液转舵机", category: "propulsion", explode: [8, 0, -12] },
  { id: "internal_cargo_cryo_control", label: "液货舱晃荡与 BOG 压力监测", category: "sensor", explode: [0, 12, 0] },
  { id: "internal_sensors_controller", label: "驾驶台自驾仪与惯导陀螺", category: "sensor", explode: [0, 14, 12] },
  { id: "internal_control_wiring", label: "全船控制与燃气安全总线", category: "detail", explode: [0, 10, 0] }
];
function Ee(h, e, u, o) {
  const s = fo(), d = uo(h, e, qt), n = u.map((p) => ({
    label: p.label,
    src: p.node,
    pos: $t(p.node, h) ?? new T.Vector3(p.label === "port" ? 8.4 : -8.4, -7.3, -138.6)
  })), a = o.map((p) => ({
    label: p.label,
    src: p.node,
    pos: $t(p.node, h) ?? new T.Vector3(p.label === "port" ? 8.4 : -8.4, -6.2, -145)
  })), m = [], _ = [];
  {
    const p = d.get("internal_propulsion_plant");
    for (const S of n) {
      const w = S.pos.x;
      ho(p, [w, -3.2, -110], 5, [4.8, 8.2, 12.5], s), it(p, [w, S.pos.y, -118.2], [2.4, 2.2, 2], s.steel);
      const z = -117, r = -123.2, c = (z + r) * 0.5, l = Math.abs(z - r), t = new T.Group();
      t.name = `LNG_INT_SHAFT_${S.label === "port" ? "p" : "s"}_PIVOT`, t.position.set(w, S.pos.y, c), p.add(t), U(t, [0, 0, -l * 0.5], [0, 0, l * 0.5], 0.42, s.steel, void 0, 16), it(t, [0, 0, 0], [1.25, 0.34, 0.9], s.gold), m.push({ src: S.src, target: t });
    }
    po(p, [0, 4.8, -97], [5.8, 3.2, 4.4], s, s.cryo), U(p, [0, 4.8, -99.2], [8.4, 1, -108], 0.28, s.cryo, void 0, 12), U(p, [0, 4.8, -99.2], [-8.4, 1, -108], 0.28, s.cryo, void 0, 12);
  }
  {
    const p = d.get("internal_steering_drive");
    it(p, [0, 5.2, -142], [4.4, 1.8, 2.8], s.steel);
    for (const S of a) {
      const w = S.pos.x, z = S.pos.z, r = 5.4;
      mo(p, [w, r, z], 2.1, 1.5, 0.85, s.steel, 24), U(p, [w, 3.7, z], [w, r - 0.3, z], 0.65, s.steel, 0.72, 18);
      for (const l of [-1, 1])
        U(p, [w + l * 2.1, r + 0.1, z - 1.5], [w + l * 2.1, r + 0.1, z + 1.5], 0.36, s.gold, void 0, 12);
      U(p, [0, 5.2, -142], [w, r, z], 0.2, s.gold, void 0, 8);
      const c = new T.Group();
      c.name = `LNG_INT_RUDDER_${S.label === "port" ? "p" : "s"}_PIVOT`, c.position.set(w, r + 0.55, z), p.add(c), it(c, [0, 0.25, 0], [3.6, 0.5, 1], s.gold), it(c, [0, 0.55, 1.5], [0.8, 0.55, 0.7], s.teal), U(c, [0, -1.8, 0], [0, 0.4, 0], 0.48, s.copper, void 0, 16), _.push({ src: S.src, target: c });
    }
  }
  const i = [83.3, 34.8, -16.8, -68.1];
  {
    const p = d.get("internal_cargo_cryo_control");
    U(p, [0, 17.5, i[0]], [0, 17.5, -97], 0.35, s.cryo, void 0, 12), U(p, [0, 17.5, -97], [0, 6.4, -97], 0.35, s.cryo, void 0, 12);
    for (const S of i)
      U(p, [0, 6, S], [0, 17.5, S], 0.55, s.cryo, void 0, 14), it(p, [0, 15.2, S], [2.4, 1.6, 2.4], s.teal);
  }
  const f = [0, 35.5, -116], b = [0, 11.5, 0];
  {
    const p = d.get("internal_sensors_controller");
    bo(p, f, [6.2, 2.4, 3.6], s), go(p, b, 1.15, s);
    for (const S of a)
      it(p, [S.pos.x, 7.2, S.pos.z + 2.2], [1.4, 1.1, 1.4], s.teal);
  }
  {
    const p = d.get("internal_control_wiring"), S = 12.8;
    U(p, [1.4, f[1], f[2]], [1.4, S, f[2]], 0.24, s.teal, void 0, 8), U(p, [-1.4, f[1], f[2]], [-1.4, S, f[2]], 0.24, s.amber, void 0, 8), U(p, [1.4, S, i[0]], [1.4, S, -142], 0.26, s.teal, void 0, 8), U(p, [-1.4, S, -97], [-1.4, S, -142], 0.26, s.amber, void 0, 8), U(p, [1.4, S, b[2]], [0, b[1] + 1.4, b[2]], 0.22, s.teal, void 0, 8);
    for (const w of i)
      U(p, [1.4, S, w], [0, 15.2, w], 0.18, s.teal, void 0, 8);
    for (const w of a)
      U(p, [1.4, S, -142], [w.pos.x, 7.2, w.pos.z + 2.2], 0.22, s.teal, void 0, 8), U(p, [-1.4, S, -142], [0, 5.2, -142], 0.22, s.amber, void 0, 8);
  }
  return _o(e, qt, d), {
    syncFromPivots() {
      for (const p of m) p.target.rotation.z = p.src.rotation.z;
      for (const p of _) p.target.rotation.y = p.src.rotation.y;
    }
  };
}
const He = [
  { id: "hull", label: "双尾鳍船体与球鼻艏", category: "hull", explode: [0, 0, -4] },
  { id: "cargo", label: "4 座薄膜型液货舱围护", category: "detail", explode: [0, 0, 7] },
  { id: "piping", label: "液货管廊与集管平台", category: "detail", explode: [0, 0, 12] },
  { id: "superstructure", label: "艉部六层甲板室与双烟囱", category: "superstructure", explode: [-8, 0, 10] },
  { id: "equipment", label: "前桅、吊机、系泊与全封闭救生艇", category: "detail", explode: [0, 10, 6] },
  { id: "propulsion", label: "双桨双舵推进系统", category: "propulsion", explode: [-8, 0, -4] }
];
function je(h) {
  const e = new T.Group();
  e.name = "LNG_CHANGHENG_PURE_CODE";
  const u = xo("LNG_CHANGHENG_CONTRACT_FRAME");
  e.add(u);
  const o = new ae(
    u,
    h?.coatingResolution ?? (h?.geometryTier === "low" ? 96 : h?.geometryTier === "medium" ? 160 : 256),
    h?.geometryTier
  );
  wo(ze(o), [0, 1, 2], {
    keel: -11.5,
    top: 15.3,
    soil: 0.8,
    drains: [
      [132, 10.5],
      [-120, 14.6],
      [103, 14.8],
      [0, 14]
    ]
  });
  const s = Ve(o);
  Re(o), Ae(o), Pe(o), Ge(o), ke(o);
  const { props: d, rudders: n } = Ne(o);
  yo(
    e,
    /plate-seams|flanges-and-bolts|valve-handwheels|window-frames|tug-brackets|mooring-cable|vent-cages/,
    /perimeter-rails|service-rails|roof-rails|House\.rails|end-stiffeners|loadline|Hull\.tug|Hull\.draft/
  ), e.updateMatrixWorld(!0);
  const a = new Mo();
  for (const g of He) {
    const y = o.componentGroups.get(g.id);
    y && a.register(g.id, g.label, g.category, y, g.explode);
  }
  const m = h?.includeTeachingInternals ? Ee(e, a, d, n) : null, _ = [
    { id: "rudderPortDeg", label: "左舷舵角", min: -35, max: 35, step: 1, defaultValue: 0, unit: "°" },
    { id: "rudderStarboardDeg", label: "右舷舵角", min: -35, max: 35, step: 1, defaultValue: 0, unit: "°" },
    { id: "propRpmScale", label: "推进转速倍率", min: 0, max: 2, step: 0.1, defaultValue: 1, unit: "x" }
  ], i = {
    rudderPortDeg: 0,
    rudderStarboardDeg: 0,
    propRpmScale: 1
  }, f = () => {
    for (const g of n) {
      const y = g.label === "port" ? i.rudderPortDeg : i.rudderStarboardDeg;
      g.node.rotation.y = T.MathUtils.degToRad(y);
    }
    m?.syncFromPivots();
  }, b = () => {
    for (const g of d) g.node.rotation.set(0, 0, 0);
    for (const g of n) g.node.rotation.set(0, 0, 0);
    f();
  }, p = new So(i, b), S = [];
  for (const g of d)
    S.push({
      id: `ACT.Propeller.${g.label}`,
      label: g.label === "port" ? "左舷螺旋桨旋转" : "右舷螺旋桨旋转",
      duration: 4,
      loop: !0,
      apply: (y, M) => {
        const P = M.propRpmScale ?? 1;
        g.node.rotation.z = g.side * (y / 4) * Y * P, m?.syncFromPivots();
      }
    });
  for (const g of n)
    S.push({
      id: `ACT.Rudder.${g.label}`,
      label: g.label === "port" ? "左舷舵偏转演示" : "右舷舵偏转演示",
      duration: 6,
      loop: !0,
      apply: (y) => {
        const M = 28 * Math.sin(y / 6 * Y);
        g.node.rotation.y = T.MathUtils.degToRad(M), m?.syncFromPivots();
      }
    });
  S.push({
    id: "all_propulsion",
    label: "全船双桨双舵联合演示",
    duration: 6,
    loop: !0,
    apply: (g, y) => {
      const M = y.propRpmScale ?? 1;
      for (const V of d) V.node.rotation.z = V.side * (g / 2) * Y * M;
      const P = 25 * Math.sin(g / 6 * Y);
      for (const V of n) V.node.rotation.y = T.MathUtils.degToRad(P);
      m?.syncFromPivots();
    }
  }), S.push({
    id: "explode_demo",
    label: "全组件拆解演示",
    duration: 8,
    loop: !0,
    apply: (g) => a.setExplode(0.5 - 0.5 * Math.cos(g / 8 * Y))
  });
  for (const g of S) p.register(g);
  const w = (g, y) => {
    i[g] = y, f();
  }, z = Ht.propulsion, r = [
    {
      id: "ACT.Propeller.port",
      label: "左舷定距桨",
      side: "port",
      kind: "propeller",
      nodeName: "ACT.Propeller.port",
      positionSceneM: [z.sides.port * z.shaft_y, z.shaft_z, z.propeller_x],
      shaftAxisScene: [0, 0, 1],
      diameterM: z.radius * 2,
      immersionM: Math.max(0.5, 7.25),
      designRpm: 90
    },
    {
      id: "ACT.Propeller.starboard",
      label: "右舷定距桨",
      side: "starboard",
      kind: "propeller",
      nodeName: "ACT.Propeller.starboard",
      positionSceneM: [z.sides.starboard * z.shaft_y, z.shaft_z, z.propeller_x],
      shaftAxisScene: [0, 0, 1],
      diameterM: z.radius * 2,
      immersionM: Math.max(0.5, 7.25),
      designRpm: 90
    }
  ], l = vo({
    root: e,
    registry: a,
    propulsionAnchors: r,
    channels: ["rudderDeg", "rudderPortDeg", "rudderStarboardDeg", "propPortRpm", "propStarboardRpm", "propRpmScale"],
    onChannel: (g, y) => {
      if (g === "rudderDeg") {
        for (const M of n) M.node.rotation.y = T.MathUtils.degToRad(y);
        return m?.syncFromPivots(), !0;
      }
      if (g === "rudderPortDeg" || g === "rudderStarboardDeg")
        return w(g, y), !0;
      if (g === "propPortRpm") {
        const M = d.find((P) => P.label === "port");
        return M && (M.node.rotation.z = y), m?.syncFromPivots(), !0;
      }
      if (g === "propStarboardRpm") {
        const M = d.find((P) => P.label === "starboard");
        return M && (M.node.rotation.z = -y), m?.syncFromPivots(), !0;
      }
      return g === "propRpmScale" ? (w(g, y), !0) : !1;
    },
    onTelemetry: (g) => {
      const y = typeof g.dtSec == "number" && Number.isFinite(g.dtSec) ? Math.max(0, g.dtSec) : 0, M = g.advancing !== !1, P = g.rudderPortDeg ?? g.rudderDeg, V = g.rudderStarboardDeg ?? g.rudderDeg;
      for (const D of n) {
        const H = D.label === "port" ? P : V;
        typeof H == "number" && Number.isFinite(H) && (D.node.rotation.y = T.MathUtils.degToRad(H));
      }
      if (M && y > 0) {
        const D = typeof g.speedMps == "number" ? g.speedMps / 9.8 * 90 : 0;
        for (const H of d) {
          const E = H.label === "port" ? g.propPortRpm ?? g.propRpm ?? D : g.propStarboardRpm ?? g.propRpm ?? D;
          H.node.rotation.z += H.side * E * (Y / 60) * y;
        }
      }
      const R = typeof g.tankFillRatio == "number" && Number.isFinite(g.tankFillRatio), F = typeof g.sloshHeightM == "number" && Number.isFinite(g.sloshHeightM), N = typeof g.tankSloshTiltRad == "number" && Number.isFinite(g.tankSloshTiltRad);
      if (R || F || N) {
        const D = T.MathUtils.clamp(g.tankFillRatio ?? 0.7, 0.08, 1), H = Math.max(0, g.sloshHeightM ?? 0), E = T.MathUtils.clamp(H / 1.8, 0, 1), Z = N ? g.tankSloshTiltRad : Math.sin((g.elapsedSec ?? 0) * 1.45) * 0.24 * E;
        for (const L of s) {
          const X = 1 - L.tankIndex * 0.12;
          L.fillBar.scale.x = 0.2 + 0.8 * D, L.fillBar.rotation.x = T.MathUtils.clamp(Z * X, -0.45, 0.45), L.sloshMat.color.setHex(E > 0.65 ? 16347926 : E > 0.3 ? 16498468 : 3718648), L.sloshMat.emissive.setHex(E > 0.65 ? 15357964 : E > 0.3 ? 14251782 : 165063), L.sloshMat.emissiveIntensity = 0.35 + E * 0.75;
        }
      }
      m?.syncFromPivots();
    }
  });
  h?.qualityTier && l.setQualityTier(h.qualityTier);
  const t = () => {
    Ao(e, [o.mats]);
  }, x = {
    metadata: {
      shipId: "lng-changheng",
      title: "长恒号 174,000 m³ LNG 船",
      loaM: Nt.length.value,
      beamM: Nt.beam.value,
      dwlOffsetM: 0,
      originNote: "+Z Bow, +X Port, +Y Up, DWL Y=0"
    },
    root: e,
    registry: a,
    animator: p,
    rig: l,
    propulsionAnchors: r,
    controls: _,
    controlValues: i,
    setControl: w,
    setExplode: (g) => a.setExplode(g),
    exportGLB: () => zo(x),
    dispose: t
  };
  return x;
}
export {
  je as createPureLngShip
};
