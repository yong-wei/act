import * as A from "three";
import { b as Tt, k as Yt, m as Zt, D as Kt, o as Xt, l as Wt, T as Y, p as Qt, g as to, E as oo, F as bt, a as $t, f as Ht, G as eo, H as Pt, q as so, s as no, x as Dt, I as ro, z as dt, w as q, v as ao, y as io, A as co, B as lo, C as fo, h as uo, S as ho, P as po, i as mo, e as bo, j as go } from "./chunks/teachingInternalsKit-CEq6WikI.mjs";
import { toCreasedNormals as _o } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import "three/examples/jsm/exporters/GLTFExporter.js";
const xo = { sides: { port: 1, starboard: -1 }, propeller_x: -138.6, shaft_y: 8.4, shaft_z: -7.25, shaft_front_x: -123, radius: 3.25, blades: 5, rudder_x: -145, rudder_z: -6.2, rudder_halfheight: 4.35, rudder_chord: 4.2 }, wo = { winches: [[130, -6], [130, 6], [119, -12], [119, 12], [-142, -10], [-142, 10], [-128, -18], [-128, 18]], bollards_x: [-145, -136, -98, -53, 0, 53, 110, 131, 140] }, yo = { x: -118, y: 19.1, z: 20.8, length: 9, beam: 3.2, height: 2.8 }, Mo = { x: 95, top_z: 35.3 }, So = { manifold_x: -7.8, boom_length: 10 }, Gt = {
  propulsion: xo,
  mooring: wo,
  lifeboats: yo,
  foremast: Mo,
  cranes: So
}, vo = { value: 299 }, zo = { value: 46.4 }, Ao = { loa: 299, draft: 11.5, house_x: -116, house_length: 25.5, house_width: 27.6, house_floors: 5, deck_height: 3.25, bridge_height: 3.5, bridge_width: 30.6, bridge_wingspan: 48, funnel_x: -136, funnel_height: 12.5, funnel_base_z: 23 }, Po = {
  length: vo,
  beam: zo,
  design: Ao
}, Vo = { color: [0.018, 0.026, 0.04], metallic: 0.06, roughness: 0.42, weather: !0 }, To = { color: [0.23, 0.063, 0.068], metallic: 0.03, roughness: 0.61, weather: !0 }, Ro = { color: [7e-3, 0.09, 0.032], metallic: 0.03, roughness: 0.6, weather: !0 }, Fo = { color: [0.7, 0.725, 0.69], metallic: 0.03, roughness: 0.45, weather: !0 }, Go = { color: [0.47, 0.51, 0.51], metallic: 0.7, roughness: 0.31, weather: !1 }, Co = { color: [0.33, 0.4, 0.43], metallic: 0.75, roughness: 0.32, weather: !1 }, No = { color: [0.66, 0.7, 0.66], metallic: 0.5, roughness: 0.4, weather: !1 }, ko = { color: [0.035, 0.26, 0.16], metallic: 0.35, roughness: 0.42, weather: !1 }, Eo = { color: [0.02, 0.028, 0.033], metallic: 0.25, roughness: 0.53, weather: !1 }, Ho = { color: [0.025, 0.085, 0.115], metallic: 0.65, roughness: 0.18, weather: !1 }, Do = { color: [0.88, 0.18, 0.035], metallic: 0.15, roughness: 0.4, weather: !1 }, Oo = { color: [0.48, 0.038, 0.03], metallic: 0.28, roughness: 0.46, weather: !1 }, Bo = { color: [0.85, 0.53, 0.08], metallic: 0.22, roughness: 0.47, weather: !1 }, jo = { color: [0.47, 0.29, 0.08], metallic: 0.8, roughness: 0.28, weather: !1 }, $o = { color: [0.9, 0.92, 0.86], metallic: 0, roughness: 0.5, weather: !1 }, Uo = { color: [0.61, 0.64, 0.62], metallic: 0.2, roughness: 0.5, weather: !1 }, qo = { color: [0.23, 0.25, 0.23], metallic: 0, roughness: 0.86, weather: !1 }, Io = {
  hull: Vo,
  antifouling: To,
  deck: Ro,
  white: Fo,
  pipe: Go,
  steel: Co,
  rail: No,
  machine: ko,
  dark: Eo,
  glass: Ho,
  orange: Do,
  red: Oo,
  yellow: Bo,
  bronze: jo,
  marking: $o,
  seam: Uo,
  rope: qo
}, Lo = 0.75, Jo = { hull: { seed: 731, tile_m: [32, 16], panels_per_tile: [3, 6], color_variation: 0.14, fine_color: 0.018, weld_color: -0.02, streak_color: 0.022, rough_variation: 0.09, height_m: 12e-4 }, antifouling: { seed: 828, tile_m: [32, 16], panels_per_tile: [3, 6], color_variation: 0.22, fine_color: 0.018, weld_color: -0.02, streak_color: 0, rough_variation: 0.17, height_m: 2e-3 }, deck: { seed: 925, tile_m: [12, 12], panels_per_tile: [0, 0], color_variation: 0.22, fine_color: 0.018, weld_color: -0.02, streak_color: 0, rough_variation: 0.17, height_m: 7e-4 }, white: { seed: 1022, tile_m: [16, 8], panels_per_tile: [0, 0], color_variation: 0.12, fine_color: 0.018, weld_color: -0.02, streak_color: 0.022, rough_variation: 0.17, height_m: 7e-4 }, pipe: { seed: 1119, tile_m: [2, 2], panels_per_tile: [0, 0], color_variation: 0.22, fine_color: 0.018, weld_color: -0.02, streak_color: 0, rough_variation: 0.17, height_m: 7e-4 } }, Yo = {
  normal_scale: Lo,
  materials: Jo
}, Rt = Po, zt = Rt.design, Ft = Yo, Zo = Io;
function Ko(m = 256) {
  const r = {};
  for (const [u, e] of Object.entries(Zo)) {
    const s = Zt({
      name: u,
      linearRgb: e.color,
      metalness: e.metallic,
      roughness: e.roughness,
      backfaceCull: !1
    }), g = Ft.materials[u];
    g && Kt(s, g, e.color, e.metallic, e.roughness, Ft.normal_scale, m), r[u] = s;
  }
  return r;
}
function vt(m) {
  return Ft.materials[m]?.tile_m ?? [16, 16];
}
class Xo {
  mats;
  root;
  componentGroups = /* @__PURE__ */ new Map();
  constructor(r, u = 256) {
    this.mats = Ko(u), this.root = new A.Group(), this.root.name = "LNG_CHANGHENG_ROOT", r.add(this.root);
  }
  group(r) {
    let u = this.componentGroups.get(r);
    return u || (u = new A.Group(), u.name = `Component.${r}`, this.root.add(u), this.componentGroups.set(r, u)), u;
  }
  empty(r, u, e = [0, 0, 0], s) {
    const g = new A.Group();
    return g.name = r, g.position.set(e[0], e[1], e[2]), (s ?? this.group(u)).add(g), g;
  }
  meshObject(r, u, e, s, g, h = !1, c, p) {
    const i = Array.isArray(s) ? s : s ? [s] : ["steel"], _ = Tt(u, e, {
      smooth: h,
      matIndices: c,
      surfaceTileM: (w) => vt(i[w] ?? "steel")
    }), b = i.map((w) => this.mats[w] ?? this.mats.steel), f = new A.Mesh(_, b.length === 1 ? b[0] : b);
    return f.name = r, f.castShadow = !0, f.receiveShadow = !0, (p ?? this.group(g)).add(f), f;
  }
  box(r, u, e, s, g = "equipment", h = 0, c) {
    const p = new F(this, r, s, g, c);
    if (h > 0) {
      const i = Yt(u, e, h);
      p.add(i.verts, i.faces, !1);
    } else
      p.box(u, e);
    return p.finish();
  }
}
class F {
  constructor(r, u, e, s, g) {
    this.kit = r, this.name = u, this.mat = e, this.component = s, this.parent = g;
  }
  v = [];
  f = [];
  smoothFlags = [];
  add(r, u, e = !1, s = !1) {
    const g = s ? u : Xt(r, u), h = this.v.length;
    for (const c of r) this.v.push([c[0], c[1], c[2]]);
    for (const c of g)
      this.f.push(c.map((p) => h + p)), this.smoothFlags.push(e);
  }
  box(r, u) {
    const [e, s, g] = r, h = u[0] / 2, c = u[1] / 2, p = u[2] / 2, i = [
      [e - h, s - c, g - p],
      [e + h, s - c, g - p],
      [e + h, s + c, g - p],
      [e - h, s + c, g - p],
      [e - h, s - c, g + p],
      [e + h, s - c, g + p],
      [e + h, s + c, g + p],
      [e - h, s + c, g + p]
    ];
    this.add(i, [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]], !1, !0);
  }
  beam(r, u, e, s = 6, g = !1) {
    const { verts: h, faces: c } = Wt(r, u, e, e, s);
    h.length && this.add(h, c, g);
  }
  sphere(r, u, e = 20, s = 12) {
    const g = [[r[0], r[1], r[2] + u[2]]];
    for (let i = 1; i < s; i++) {
      const d = Math.PI * i / s;
      for (let _ = 0; _ < e; _++) {
        const b = Y * _ / e;
        g.push([
          r[0] + u[0] * Math.sin(d) * Math.cos(b),
          r[1] + u[1] * Math.sin(d) * Math.sin(b),
          r[2] + u[2] * Math.cos(d)
        ]);
      }
    }
    const h = g.length;
    g.push([r[0], r[1], r[2] - u[2]]);
    const c = [];
    for (let i = 0; i < e; i++)
      c.push([0, 1 + i, 1 + (i + 1) % e]);
    for (let i = 0; i < s - 2; i++) {
      const d = 1 + i * e, _ = 1 + (i + 1) * e;
      for (let b = 0; b < e; b++)
        c.push([d + b, _ + b, _ + (b + 1) % e, d + (b + 1) % e]);
    }
    const p = 1 + (s - 2) * e;
    for (let i = 0; i < e; i++)
      c.push([p + i, h, p + (i + 1) % e]);
    this.add(g, c, !0);
  }
  rail(r, u = 1.05, e = 2.5, s = 0.035) {
    for (let g = 0; g < r.length - 1; g++) {
      const h = new A.Vector3(...r[g]), c = new A.Vector3(...r[g + 1]), p = Math.max(1, Math.ceil(c.distanceTo(h) / e));
      for (let i = 0; i <= p; i++) {
        const d = h.clone().lerp(c, i / p);
        this.beam([d.x, d.y, d.z], [d.x, d.y, d.z + u], s);
      }
      for (const i of [u * 0.5, u])
        this.beam([h.x, h.y, h.z + i], [c.x, c.y, c.z + i], s);
    }
  }
  finish(r = !1) {
    if (!this.v.length) return null;
    const u = r ? !0 : this.smoothFlags;
    return this.kit.meshObject(this.name, this.v, this.f, this.mat, this.component, u, void 0, this.parent);
  }
}
function gt(m, r, u, e = 12, s = 0.7) {
  const g = r.map((i) => new A.Vector3(...i)), h = [g[0]];
  for (let i = 0; i < g.length - 2; i++) {
    const d = g[i], _ = g[i + 1], b = g[i + 2], f = Math.min(s, d.distanceTo(_) * 0.35, b.distanceTo(_) * 0.35), w = _.clone().addScaledVector(d.clone().sub(_).normalize(), f), M = _.clone().addScaledVector(b.clone().sub(_).normalize(), f);
    h.push(w);
    for (let R = 1; R <= 6; R++) {
      const o = R / 6;
      h.push(
        w.clone().multiplyScalar((1 - o) ** 2).addScaledVector(_, 2 * o * (1 - o)).addScaledVector(M, o * o)
      );
    }
  }
  h.push(g[g.length - 1]);
  const c = [];
  for (let i = 0; i < h.length; i++) {
    const d = h[i], _ = h[Math.min(i + 1, h.length - 1)].clone().sub(h[Math.max(0, i - 1)]).normalize(), b = Math.abs(_.z) < 0.85 ? new A.Vector3(0, 0, 1) : new A.Vector3(1, 0, 0), f = new A.Vector3().crossVectors(_, b).normalize(), w = new A.Vector3().crossVectors(_, f).normalize();
    for (let M = 0; M < e; M++) {
      const R = Y * M / e, o = d.clone().addScaledVector(f, u * Math.cos(R)).addScaledVector(w, u * Math.sin(R));
      c.push([o.x, o.y, o.z]);
    }
  }
  const p = [
    Array.from({ length: e }, (i, d) => e - 1 - d),
    Array.from({ length: e }, (i, d) => (h.length - 1) * e + d)
  ];
  for (let i = 0; i < h.length - 1; i++)
    for (let d = 0; d < e; d++)
      p.push([i * e + d, i * e + (d + 1) % e, (i + 1) * e + (d + 1) % e, (i + 1) * e + d]);
  m.add(c, p, !0);
}
function ot(m, r, u, e, s = [0, 0, 1], g = 24) {
  const h = new A.Vector3(...s).normalize(), c = Math.abs(h.x) < 0.8 ? new A.Vector3(1, 0, 0) : new A.Vector3(0, 1, 0), p = new A.Vector3().crossVectors(h, c).normalize(), i = new A.Vector3().crossVectors(h, p).normalize(), d = new A.Vector3(...r), _ = Array.from({ length: g + 1 }, (b, f) => {
    const w = Y * f / g, M = d.clone().addScaledVector(p, u * Math.cos(w)).addScaledVector(i, u * Math.sin(w));
    return [M.x, M.y, M.z];
  });
  for (let b = 0; b < _.length - 1; b++) m.beam(_[b], _[b + 1], e, 6);
}
function St(m, r, u, e) {
  const s = new A.Vector3(...r), g = new A.Vector3(...u).normalize(), h = s.clone().addScaledVector(g, -0.085), c = s.clone().addScaledVector(g, 0.085);
  m.beam([h.x, h.y, h.z], [c.x, c.y, c.z], e, 24);
  const p = Math.abs(g.z) < 0.8 ? new A.Vector3(0, 0, 1) : new A.Vector3(1, 0, 0), i = new A.Vector3().crossVectors(g, p).normalize(), d = new A.Vector3().crossVectors(g, i).normalize();
  for (let _ = 0; _ < 8; _++) {
    const b = Y * _ / 8, f = s.clone().addScaledVector(i, e * 0.81 * Math.cos(b)).addScaledVector(d, e * 0.81 * Math.sin(b)), w = f.clone().addScaledVector(g, -0.12), M = f.clone().addScaledVector(g, 0.12);
    m.beam([w.x, w.y, w.z], [M.x, M.y, M.z], 0.045, 6);
  }
}
function Ct(m, r, u, e, s, g, h = 0.55, c = !0) {
  for (const i of [e - h / 2, e + h / 2]) m.beam([u, i, s], [u, i, g], 0.04, 6);
  const p = Math.floor((g - s) / 0.3);
  for (let i = 0; i <= p; i++) m.beam([u, e - h / 2, s + i * 0.3], [u, e + h / 2, s + i * 0.3], 0.025, 6);
  if (c) {
    const i = Math.max(0, Math.floor((g - s - 2.4) / 1.35));
    for (let d = 0; d < i; d++) ot(r, [u + 0.22, e, s + 2.4 + d * 1.35], 0.42, 0.024, [0, 0, 1], 16);
    for (const d of [-Math.PI / 2, 0, Math.PI / 2])
      r.beam([u + 0.22 + 0.42 * Math.cos(d), e + 0.42 * Math.sin(d), s + 2.4], [u + 0.22 + 0.42 * Math.cos(d), e + 0.42 * Math.sin(d), g], 0.021);
  }
}
function Ut(m, r, u, e, s = 1.1) {
  const g = new A.Vector3(...u), h = new A.Vector3(...e), c = new A.Vector3(h.x - g.x, h.y - g.y, 0).normalize(), p = new A.Vector3(-c.y, c.x, 0), i = Math.max(2, Math.ceil(Math.abs(h.z - g.z) / 0.22));
  for (const d of [-1, 1]) {
    const _ = g.clone().addScaledVector(p, s / 2 * d), b = h.clone().addScaledVector(p, s / 2 * d);
    m.beam([_.x, _.y, _.z], [b.x, b.y, b.z], 0.08, 4), r.rail([[_.x, _.y, _.z], [b.x, b.y, b.z]], 1.02, 1.7, 0.028);
  }
  for (let d = 0; d <= i; d++) {
    const _ = g.clone().lerp(h, d / i), b = [];
    for (const f of [0, 0.04])
      for (const [w, M] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const R = _.clone().addScaledVector(p, s / 2 * w).addScaledVector(c, 0.14 * M);
        b.push([R.x, R.y, R.z + f]);
      }
    m.add(b, [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]);
  }
}
const Wo = [[-149.5, 3, 5, 14.2, 18.5, 15.4], [-145, 1.4, 6, 15.8, 20.1, 15.35], [-139, -0.6, 8.5, 17.6, 21.4, 15.3], [-133, -3.8, 11, 19.2, 22.3, 15.2], [-125, -7.2, 13.5, 20.8, 22.9, 15.05], [-112, -10.4, 16.2, 22.2, 23.2, 14.85], [-92, -11.5, 18.1, 23.2, 23.2, 14.75], [-62, -11.5, 18.3, 23.2, 23.2, 14.75], [0, -11.5, 18.3, 23.2, 23.2, 14.75], [52, -11.5, 18.1, 23.2, 23.2, 14.75], [78, -11.5, 17.3, 22.6, 23, 14.85], [96, -11.5, 14.2, 20.8, 22.15, 15.2], [112, -11.3, 9.2, 17, 19.8, 15.8], [126, -10.6, 4.4, 11.6, 15.6, 16.4], [137, -9.1, 1.5, 5.8, 10.3, 16.9], [145, -7.8, 0.3, 1.8, 4.5, 17.2], [149.5, -7.3, 0, 0, 0, 17.4]], Qo = 4.5, te = { keel_x: 133.2, dwl_x: 149, deck_x: 149.5, transition_start_x: 125 }, oe = { center: [139, 0, -7.25], radii: [8.8, 2.65, 2.85] }, ee = { y: 8.4, depth: 3.8, width: 2.5, start_x: -112, peak_x: -126, end_x: -138 }, se = { lod0: [300, 40] }, ne = {
  controls: Wo,
  bilge_radius_z: Qo,
  stem: te,
  bulb: oe,
  twin_skeg: ee,
  sampling: se
}, rt = ne, st = zt.loa, Mt = rt.controls, ft = [1, 2, 3, 4, 5].map((m) => Qt(Mt.map((r) => r[0]), Mt.map((r) => r[m]))), Ot = (m) => ft[3](m), B = (m) => ft[4](m);
function L(m, r, u = 1) {
  let e = -st / 2 + st * m;
  const s = ft[0](e), g = ft[1](e), h = ft[2](e), c = ft[3](e), p = ft[4](e), i = s + Math.min(rt.bilge_radius_z, p - s - 1);
  let d = 0, _ = 0;
  if (r <= 0.23)
    d = g * r / 0.23, _ = s;
  else if (r <= 0.5) {
    const M = (r - 0.23) / 0.27 * Math.PI / 2;
    d = g + (h - g) * Math.sin(M), _ = s + Math.min(rt.bilge_radius_z, p - s - 1) * (1 - Math.cos(M));
  } else if (r <= 0.7) {
    const M = (r - 0.5) / 0.2;
    d = h, _ = i + (Math.max(0, i) - i) * M;
  } else {
    const M = (r - 0.7) / 0.3;
    d = h + (c - h) * bt(M), _ = Math.max(0, i) + (p - Math.max(0, i)) * M;
  }
  const b = rt.twin_skeg, f = bt((b.start_x - e) / (b.start_x - b.peak_x)) * bt((e - b.end_x) / (b.peak_x - b.end_x));
  if (r < 0.5) {
    const M = Math.exp(-(((d - b.y) / b.width) ** 2)) + Math.exp(-(((d + b.y) / b.width) ** 2));
    _ -= b.depth * f * M * (1 - bt((r - 0.23) / 0.27));
  }
  const w = rt.stem;
  if (e > w.transition_start_x) {
    const M = _ < 0 ? w.keel_x + (w.dwl_x - w.keel_x) * bt((_ + zt.draft) / zt.draft) : w.dwl_x + (w.deck_x - w.dwl_x) * Math.min(1, _ / Mt[Mt.length - 1][5]);
    e -= (st / 2 - M) * bt((e - w.transition_start_x) / (st / 2 - w.transition_start_x));
  }
  return [e, u * d, _];
}
function _t(m, r, u) {
  let e = (m + st / 2) / st, s = [m, 0, r];
  for (let g = 0; g < 5; g++) {
    let h = L(e, 0.5)[2] > r ? 0 : 0.5, c = 1;
    for (let p = 0; p < 26; p++) {
      const i = (h + c) * 0.5;
      L(e, i)[2] < r ? h = i : c = i;
    }
    s = L(e, (h + c) * 0.5), e = Math.max(0, Math.min(1, e + (m - s[0]) / st));
  }
  return [m, u * (s[1] + 0.026), r];
}
function re(m, r) {
  let e = [...m], s = [...r];
  const g = (c, p) => Math.hypot(c[0] - p[0], c[1] - p[1], c[2] - p[2]), h = (c, p, i) => [c[0] + (p[0] - c[0]) * i, c[1] + (p[1] - c[1]) * i, c[2] + (p[2] - c[2]) * i];
  for (let c = 0; c < 4; c++) {
    const p = /* @__PURE__ */ new Set(), i = /* @__PURE__ */ new Set(), d = [.../* @__PURE__ */ new Set([...s, ...s.slice(0, -1).map((b, f) => (b + s[f + 1]) / 2)])].sort((b, f) => b - f), _ = [.../* @__PURE__ */ new Set([...e, ...e.slice(0, -1).map((b, f) => (b + e[f + 1]) / 2)])].sort((b, f) => b - f);
    for (let b = 0; b < e.length - 1; b++) {
      const f = e[b], w = e[b + 1];
      for (const M of d) {
        const R = L(f, M), o = L(w, M);
        let a = !1;
        for (const n of [0.25, 0.5, 0.75])
          if (g(L(f + (w - f) * n, M), h(R, o, n)) > 0.022) {
            p.add((f + w) / 2), a = !0;
            break;
          }
        if (a) break;
      }
    }
    for (let b = 0; b < s.length - 1; b++) {
      const f = s[b], w = s[b + 1];
      for (const M of _) {
        const R = L(M, f), o = L(M, w);
        let a = !1;
        for (const n of [0.25, 0.5, 0.75])
          if (g(L(M, f + (w - f) * n), h(R, o, n)) > 0.022) {
            i.add((f + w) / 2), a = !0;
            break;
          }
        if (a) break;
      }
    }
    if (!p.size && !i.size) break;
    e = [.../* @__PURE__ */ new Set([...e, ...p])].sort((b, f) => b - f), s = [.../* @__PURE__ */ new Set([...s, ...i])].sort((b, f) => b - f);
  }
  return { us: e, vs: s };
}
function ae(m) {
  const [r, u] = rt.sampling.lod0, e = [.../* @__PURE__ */ new Set([...Array.from({ length: r + 1 }, (D, C) => C / r), ...Mt.map((D) => (D[0] + st / 2) / st)])].sort((D, C) => D - C), s = [.../* @__PURE__ */ new Set([...Array.from({ length: u + 1 }, (D, C) => C / u), 0.23, 0.5, 0.7])].sort((D, C) => D - C), { us: g, vs: h } = re(e, s), c = h.length, p = 2 * c - 1, i = [], d = [];
  for (const D of g) {
    for (const C of h) i.push(L(D, C, 1));
    for (let C = h.length - 1; C >= 1; C--) i.push(L(D, h[C], -1));
  }
  for (let D = 0; D < g.length - 1; D++)
    for (let C = 0; C < p; C++) {
      const et = D * p + C, nt = D * p + (C + 1) % p, ut = (D + 1) * p + (C + 1) % p, ht = (D + 1) * p + C;
      C === c - 1 ? d.push([et, nt, ut, ht]) : C < c - 1 ? d.push([et, nt, ut], [et, ut, ht]) : d.push([et, nt, ht], [nt, ut, ht]);
    }
  d.push(Array.from({ length: p }, (D, C) => p - 1 - C)), d.push(Array.from({ length: p }, (D, C) => (g.length - 1) * p + C));
  const _ = Tt(i, d, { smooth: !0 }), b = new F(m, "bulb-tmp", "antifouling", "hull");
  b.sphere(rt.bulb.center, rt.bulb.radii, 48, 24);
  const f = Tt(b.v, b.f, { smooth: !0 }), w = to(_, f, "union");
  _.dispose(), f.dispose();
  const M = oo(w, 0);
  w.dispose();
  const R = M.getAttribute("position"), o = R.count / 3, a = [], n = [], t = [], S = [], l = [], v = [], x = new A.Vector3(), T = new A.Vector3(), P = new A.Vector3(), V = new A.Vector3(), G = new A.Vector3(), j = new A.Vector3(), N = [[1, 2], [0, 2], [0, 1]], H = vt("hull"), k = vt("antifouling"), Z = vt("deck");
  for (let D = 0; D < o; D++) {
    x.fromBufferAttribute(R, D * 3), T.fromBufferAttribute(R, D * 3 + 1), P.fromBufferAttribute(R, D * 3 + 2), G.subVectors(T, x), j.subVectors(P, x), V.crossVectors(G, j).normalize();
    const C = (x.z + T.z + P.z) / 3, et = V.z > 0.85 && C > 13.5, nt = !et && C < -1e-5, ut = et ? t : nt ? n : a, ht = et ? v : nt ? l : S, kt = et ? Z : nt ? k : H, pt = [Math.abs(V.x), Math.abs(V.y), Math.abs(V.z)], It = pt[0] >= pt[1] && pt[0] >= pt[2] ? 0 : pt[1] >= pt[2] ? 1 : 2, [Lt, Jt] = N[It];
    for (const mt of [x, T, P]) {
      ut.push(mt.x, mt.y, mt.z);
      const Et = [mt.x, mt.y, mt.z];
      ht.push(Et[Lt] / kt[0], Et[Jt] / kt[1]);
    }
  }
  M.dispose();
  const O = new Float32Array(a.length + n.length);
  O.set(a, 0), O.set(n, a.length);
  const X = new Float32Array(S.length + l.length);
  X.set(S, 0), X.set(l, S.length);
  const W = new A.BufferGeometry();
  W.setAttribute("position", new A.BufferAttribute(O, 3)), W.setAttribute("uv", new A.BufferAttribute(X, 2));
  const y = _o(W, Math.PI * 0.99);
  W.dispose();
  const z = new A.BufferGeometry();
  z.setAttribute("position", new A.Float32BufferAttribute(t, 3)), z.setAttribute("uv", new A.Float32BufferAttribute(v, 2)), z.computeVertexNormals();
  const E = y.getAttribute("position"), U = y.getAttribute("normal"), K = y.getAttribute("uv"), J = z.getAttribute("position"), tt = z.getAttribute("normal"), at = z.getAttribute("uv"), Q = new A.BufferGeometry(), it = new Float32Array((E.count + J.count) * 3), ct = new Float32Array((E.count + J.count) * 3), lt = new Float32Array((E.count + J.count) * 2);
  it.set(E.array, 0), it.set(J.array, E.count * 3), ct.set(U.array, 0), ct.set(tt.array, U.count * 3), lt.set(K.array, 0), lt.set(at.array, K.count * 2), Q.setAttribute("position", new A.BufferAttribute(it, 3)), Q.setAttribute("normal", new A.BufferAttribute(ct, 3)), Q.setAttribute("uv", new A.BufferAttribute(lt, 2));
  const At = a.length / 3, Nt = n.length / 3, qt = J.count;
  Q.addGroup(0, At, 0), Q.addGroup(At, Nt, 1), Q.addGroup(At + Nt, qt, 2), y.dispose(), z.dispose(), Q.computeBoundingSphere();
  const wt = new A.Mesh(Q, [m.mats.hull, m.mats.antifouling, m.mats.deck]);
  return wt.name = "Hull.shell", wt.castShadow = !0, wt.receiveShadow = !0, m.group("hull").add(wt), wt;
}
const ie = [{ id: "Tank1", start_x: 60.59, end_x: 106, base_halfwidth: 19.1, roof_halfwidth: 11.4, rise: 9.4 }, { id: "Tank2", start_x: 9.09, end_x: 60.41, base_halfwidth: 20, roof_halfwidth: 12.4, rise: 9.4 }, { id: "Tank3", start_x: -42.41, end_x: 8.91, base_halfwidth: 20, roof_halfwidth: 12.4, rise: 9.4 }, { id: "Tank4", start_x: -93.5, end_x: -42.59, base_halfwidth: 20, roof_halfwidth: 12.4, rise: 9.4 }], ce = 0.7, le = 0.16, de = 2.8, fe = [0.2, 0.26, 0.22, 0.82], ue = [70.5, 42.4, -37.1], he = { y: [-2.8, -1.5, -0.3, 1, 2.1], radii: [0.36, 0.28, 0.23, 0.22, 0.18], start_x: -73, end_x: 102, rise_above_roof: [0.65, 0.65, 0.65, 0.65, 0.65], support_pitch: 5.8, mast_bypass: { lateral_offset_m: 7, half_length_m: 8, plateau_half_length_m: 4 } }, pe = { x: 0, branch_x: [-5.4, -2.7, 0, 2.7, 5.4], pipe_radius: 0.34 }, me = { x: -83, width: 13.4, length: 17, height: 4.4 }, be = [1.6, 1.1, -1], ge = [43.8, 43.3, 43.4], _e = {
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
}, $ = _e, yt = [...$.vent_mast_x, Gt.foremast.x];
function I(m) {
  return B(m) + $.trunks[0].rise;
}
function Bt(m, r, u, e) {
  const s = B(m);
  return [
    [m, -r, s + 0.08],
    [m, r, s + 0.08],
    [m, r, s + $.side_sill_height],
    [m, u, s + e],
    [m, 0, s + e + $.roof_camber],
    [m, -u, s + e],
    [m, -r, s + $.side_sill_height]
  ];
}
function xe(m) {
  const r = new F(m, "Cargo.roof-rails", "rail", "cargo"), u = new F(m, "Cargo.plate-seams", "seam", "cargo"), e = new F(m, "Cargo.end-stiffeners", "white", "cargo"), s = new F(m, "Cargo.access-stairs", "steel", "cargo"), g = [], h = new A.BoxGeometry(10.5, 4.6, 0.38);
  $.trunks.forEach((o, a) => {
    const n = o.start_x, t = o.end_x, S = o.base_halfwidth, l = o.roof_halfwidth, v = o.rise, x = [...Bt(n, S, l, v), ...Bt(t, S, l, v)], T = 7, P = [Array.from({ length: T }, (y, z) => T - 1 - z), Array.from({ length: T }, (y, z) => T + z)];
    for (let y = 0; y < T; y++) P.push([y, (y + 1) % T, (y + 1) % T + T, y + T]);
    const V = P.map((y, z) => z === 5 || z === 6 ? 1 : 0);
    m.meshObject(`Cargo.${o.id}.trunk`, x, P, ["white", "deck"], "cargo", !1, V);
    for (const y of [-1, 1])
      r.rail([[n + 0.25, y * (l - 0.18), B(n + 0.25) + v + 0.06], [t - 0.25, y * (l - 0.18), B(t - 0.25) + v + 0.06]], 1.04, 2.3, 0.03);
    const G = $.plate_pitch_m, j = Math.floor((t - n) / G);
    for (let y = 1; y < j; y++) {
      const z = n + y * G;
      for (const E of [-1, 1]) u.beam([z, E * (S + 0.012), B(z) + 0.7], [z, E * (l + 9e-3), B(z) + v + 0.012], 0.013, 4);
    }
    for (const y of [-1, 1])
      for (const z of [0.38, 0.71]) {
        const E = y * (S + (l - S) * z), U = $.side_sill_height + (v - $.side_sill_height) * z;
        u.beam([n, E + y * 0.015, B(n) + U], [t, E + y * 0.015, B(t) + U], 0.012, 4);
      }
    if (a === 0 || a === 3) {
      const y = a === 0 ? t + 0.04 : n - 0.04;
      for (let z = -10; z <= 10; z += 2) e.beam([y, z, B(y) + 0.3], [y, z, B(y) + v - 0.18], 0.07, 4);
      Ut(s, r, [y + 0.25, 12.4, B(y) + 0.25], [y + 0.25, -3.2, B(y) + v + 0.1], 1.2);
    }
    const N = n + (t - n) * $.dome_x_offsets[a], H = I(N), k = new F(m, `Cargo.${o.id}.dome`, "white", "cargo");
    k.beam([N, 0, H], [N, 0, H + 1.4], 2.25, 40, !0), k.sphere([N, 0, H + 1.4], [2.25, 2.25, 0.38], 32, 10), k.finish(), ot(e, [N, 0, H + 1.48], 2.3, 0.035, [0, 0, 1], 40);
    const Z = n + (t - n) * 0.28, O = m.empty(`CARGO_TANK_${a + 1}_SLOSH_IND`, "cargo", [Z, 0, H + 0.55]), X = new A.MeshStandardMaterial({
      name: `lng.cargo_tank_${a + 1}_slosh`,
      color: 3718648,
      emissive: 165063,
      emissiveIntensity: 0.45,
      metalness: 0.15,
      roughness: 0.35
    }), W = new A.Mesh(h, X);
    W.name = `CARGO_TANK_${a + 1}_SLOSH_BAR`, O.add(W), g.push({ tankIndex: a, pivot: O, fillBar: W, sloshMat: X });
  });
  const c = new F(m, "Cargo.vent-masts", "white", "cargo"), p = new F(m, "Cargo.vent-cages", "rail", "cargo"), i = new F(m, "Cargo.vent-terminal-cowls", "steel", "cargo");
  $.vent_mast_x.forEach((o, a) => {
    const n = $.vent_mast_y[a], t = I(o), S = $.vent_mast_top_z[a] - t - 0.7;
    c.beam([o, n, t], [o, n, t + S], 0.34, 24);
    for (const l of [-0.6, 0.6]) c.beam([o - 0.7, n + l, t], [o, n, t + 4], 0.1, 8);
    c.box([o, n, t + S - 0.8], [2.1, 2.1, 0.15]), p.rail([[o - 1, n - 1, t + S - 0.7], [o + 1, n - 1, t + S - 0.7], [o + 1, n + 1, t + S - 0.7], [o - 1, n + 1, t + S - 0.7], [o - 1, n - 1, t + S - 0.7]], 1, 1.5, 0.03), Ct(c, p, o + 0.48, n, t + 0.1, t + S - 0.65, 0.55, !0);
    for (const l of [-0.55, 0, 0.55]) i.beam([o, n + l, t + S - 0.7], [o, n + l, t + S + 0.7], 0.17, 12);
  }), c.finish(), p.finish(), i.finish();
  const d = $.compressor_house, _ = d.x, b = I(_), f = d.width, w = d.length, M = d.height;
  m.box("Cargo.compressor-room", [_, 0, b + M / 2], [w, f, M], "white", "cargo", 0.06), m.box("Cargo.compressor-roof", [_, 0, b + M + 0.1], [w + 0.6, f + 0.6, 0.2], "deck", "cargo"), r.rail([[_ - w / 2, -f / 2, b + M + 0.22], [_ + w / 2, -f / 2, b + M + 0.22], [_ + w / 2, f / 2, b + M + 0.22], [_ - w / 2, f / 2, b + M + 0.22]], 1.05, 2.1, 0.03);
  const R = new F(m, "Cargo.compressor-louvers", "dark", "cargo");
  for (const o of [-1, 1])
    for (const a of [_ - 5, _, _ + 5]) {
      R.box([a, o * (f / 2 + 0.025), b + 2.6], [2.9, 0.05, 1.6]);
      for (let n = 0; n < 7; n++) e.box([a, o * (f / 2 + 0.07), b + 1.9 + n * 0.22], [2.9, 0.12, 0.055]);
    }
  return R.finish(), r.finish(), u.finish(), e.finish(), s.finish(), g;
}
function Vt(m) {
  const r = $.pipe_spine.mast_bypass, u = r.half_length_m, e = r.plateau_half_length_m;
  let s = 0;
  for (const g of yt) {
    const h = Math.max(0, Math.min(1, (u - Math.abs(m - g)) / (u - e))), c = h * h * (3 - 2 * h);
    c > s && (s = c);
  }
  return r.lateral_offset_m * s;
}
function we(m) {
  const r = new F(m, "Piping.insulated-main-lines", "pipe", "piping"), u = new F(m, "Piping.flanges-and-bolts", "steel", "piping"), e = new F(m, "Piping.support-shoes", "white", "piping"), s = new F(m, "Piping.valve-handwheels", "red", "piping"), g = new F(m, "Piping.service-rails", "rail", "piping"), h = new F(m, "Piping.grating-supports", "steel", "piping"), c = new F(m, "Piping.valve-bodies", "machine", "piping"), p = 16, i = $.pipe_spine, d = i.start_x, _ = i.end_x, b = Math.ceil((_ - d) / i.support_pitch), f = i.mast_bypass;
  for (let a = 0; a < i.y.length; a++) {
    const n = i.y[a], t = i.rise_above_roof[a], S = i.radii[a], l = /* @__PURE__ */ new Set([d, _]);
    for (const x of yt)
      for (const T of [-8, -4, 0, f.plateau_half_length_m, f.half_length_m])
        d < x + T && x + T < _ && l.add(x + T);
    const v = [...l].sort((x, T) => x - T).map((x) => [x, n + Vt(x), I(x) + t + a * 0.02]);
    gt(r, v, S, p, 0.85);
    for (let x = Math.ceil(d + 3); x < Math.floor(_ - 1); x += 12)
      yt.some((T) => f.plateau_half_length_m - 0.8 < Math.abs(x - T) && Math.abs(x - T) < f.half_length_m + 0.8) || St(u, [x, n + Vt(x), I(x) + t + a * 0.02], [1, 0, 0], S * 1.5);
  }
  for (let a = 0; a <= b; a++) {
    const n = d + (_ - d) * a / b, t = I(n), S = Vt(n);
    e.box([n, S, t + 0.17], [0.18, 8.4, 0.3]);
    for (const l of [-3.8, 3.8]) e.box([n, l + S, t + 0.05], [0.55, 0.55, 0.1]);
    for (const l of i.y) e.box([n, l + S, t + 0.42], [0.28, 0.25, 0.4]);
  }
  for (let a = 0; a < b; a++) {
    const n = d + (_ - d) * (a + 0.5) / b, t = I(n) + 0.26;
    h.box([n, -6.6, t], [(_ - d) / b, 1.25, 0.1]);
    for (let S = 0; S < 12; S++) e.box([n - (_ - d) / b / 2 + S * (_ - d) / b / 12, -6.6, t + 0.075], [0.035, 1.24, 0.05]);
  }
  g.rail([d, -45, 10, 60, _].map((a) => [a, -7.25, I(a) + 0.32]), 1.05, 2.3, 0.029);
  const w = $.manifold, M = w.x, R = I(M), o = B(M);
  for (const [a, n] of [[1, "port"], [-1, "starboard"]]) {
    const t = a * 21;
    h.box([M, t, o + 0.34], [17.5, 3.15, 0.25]), e.box([M, t, o + 0.1], [18, 3.4, 0.15]), g.rail([[M - 8.6, t - a * 1.5, o + 0.5], [M - 8.6, t + a * 1.5, o + 0.5], [M + 8.6, t + a * 1.5, o + 0.5], [M + 8.6, t - a * 1.5, o + 0.5]], 1.05, 2, 0.035), w.branch_x.forEach((S, l) => {
      const v = M + S, x = l !== 2 ? w.pipe_radius : 0.28, T = [[v, i.y[l], R + 0.65], [v, i.y[l], R + 2.1], [v, a * 11.8, R + 2.1], [v, a * 20.7, o + 2.25], [v, a * 21.8, o + 2.25]];
      gt(r, T, x, p, 1), St(u, T[T.length - 1], [0, a, 0], x * 1.6), St(u, [v, a * 11, R + 2.1], [0, a, 0], x * 1.42), c.sphere([v, t, o + 2.25], [0.55, 0.48, 0.48], 20, 10), c.beam([v, t, o + 2.25], [v, t, o + 3.12], 0.11, p), ot(s, [v, t, o + 3.22], 0.38, 0.04, [0, 0, 1], 24);
      for (const P of [0, Math.PI / 2])
        s.beam([v - 0.36 * Math.cos(P), t - 0.36 * Math.sin(P), o + 3.22], [v + 0.36 * Math.cos(P), t + 0.36 * Math.sin(P), o + 3.22], 0.025, 6);
      e.box([v, a * 17, o + 0.6], [0.6, 0.6, 1.2]), e.beam([v, a * 17, o + 0.6], [v, a * 17, o + 6], 0.09, 8);
    }), m.box(`Piping.ESD.${n}`, [M + 9.4, a * 20.9, o + 1.2], [0.6, 0.8, 1.8], "yellow", "piping");
    for (const S of [M - 8, M + 8]) e.beam([S, t, o + 0.5], [S, t, o + 1.3], 0.14, 8);
  }
  $.trunks.forEach((a, n) => {
    const t = a.start_x + (a.end_x - a.start_x) * $.dome_x_offsets[n], S = I(t);
    let l = yt[0];
    for (const x of yt) Math.abs(x - t) < Math.abs(l - t) && (l = x);
    const v = 0 < l - t && l - t < 4.5 ? -1 : 1;
    for (const x of [-1.2, 0, 1.2])
      gt(r, [[t + v * 0.3, x, S + 1.55], [t + v * 3.1, x, S + 1.55], [t + v * 3.1, x, S + 0.7]], 0.18, p, 0.5), St(u, [t + v * 2.5, x, S + 1.55], [v, 0, 0], 0.29), c.beam([t + v * 2.3, x, S + 1.55], [t + v * 2.3, x, S + 2.05], 0.08, 8), ot(s, [t + v * 2.3, x, S + 2.1], 0.23, 0.026, [0, 0, 1], 16);
    e.box([t - 3.3, 3, S + 1.1], [1.3, 0.7, 2.2]);
  });
  for (const a of [-1, 1]) {
    const n = a * 9.4;
    gt(r, [-92, -45, 0, 55, 102].map((t) => [t, n, I(t) + 0.24]), 0.07, 8, 0.3);
    for (let t = -89; t < 103; t += 7)
      e.box([t, n, I(t) + 0.09], [0.23, 0.32, 0.18]), gt(r, [[t, n, I(t) + 0.24], [t, n, I(t) + 0.65], [t, n + a * 0.3, I(t) + 0.65]], 0.034, 6, 0.12);
  }
  for (let a = -88; a < 98; a += 11) {
    const n = I(a);
    c.box([a, 6.6, n + 0.4], [0.4, 0.28, 0.65]), gt(r, [[a, 6.6, n + 0.4], [a, 5.5, n + 0.4], [a, 5.5, n + 0.12]], 0.035, 6, 0.18);
  }
  r.finish(!0), [u, e, s, g, h, c].forEach((a) => a.finish());
}
function ye(m, r, u, e, s) {
  const g = $t(1024, 160, (i, d, _) => {
    i.clearRect(0, 0, d, _), i.fillStyle = "#05080a", i.textAlign = "center", i.textBaseline = "middle", i.font = '700 84px "Arial","Helvetica Neue",sans-serif', i.fillText(u, d / 2, _ / 2);
  }), h = new A.MeshStandardMaterial({
    name: `${r}.mat`,
    color: 16777215,
    transparent: !0,
    alphaTest: 0.2,
    roughness: 0.5,
    polygonOffset: !0,
    polygonOffsetFactor: -2,
    side: A.DoubleSide,
    ...g ? { map: g } : { opacity: 0 }
  }), c = new A.PlaneGeometry(u.length * s * 0.68, s * 1.45), p = new A.Mesh(c, h);
  p.name = r, p.position.set(e[0], e[1], e[2]), p.quaternion.setFromRotationMatrix(new A.Matrix4().set(0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1)), m.group("superstructure").add(p);
}
function Me(m) {
  const r = zt, u = r.house_x, e = r.house_length, s = r.house_width, g = B(u), h = r.deck_height, c = r.house_floors, p = g + c * h, i = new F(m, "House.structure", "white", "superstructure"), d = new F(m, "House.deck-overhangs", "white", "superstructure"), _ = new F(m, "House.external-decks", "deck", "superstructure"), b = new F(m, "House.windows", "glass", "superstructure"), f = new F(m, "House.window-frames", "white", "superstructure"), w = new F(m, "House.rails", "rail", "superstructure"), M = new F(m, "House.doors-and-louvers", "dark", "superstructure"), R = new F(m, "House.open-stairs", "steel", "superstructure");
  for (let y = 0; y < c; y++) {
    const z = g + y * h, E = s - (y >= 3 ? 1 : 0), U = e - (y >= 3 ? 1 : 0);
    y === 0 ? i.box([u, 0, z + h / 2 - 0.15], [U, E, h + 0.3]) : (i.box([u, 0, z + h / 2], [U, E, h]), d.box([u, 0, z + 0.08], [U + 2.6, E + 2.4, 0.2]), _.box([u, 0, z + 0.23], [U + 2.5, E + 2.3, 0.1]));
    for (const K of [-1, 1]) {
      const J = K * (E / 2 + 0.055);
      for (let ct = 0; ct < 9; ct++) {
        const lt = u - U / 2 + 2 + ct * (U - 4) / 8;
        f.box([lt, J, z + 2], [1.17, 0.1, 1.12]), b.box([lt, J + K * 0.06, z + 2], [1, 0.04, 0.94]), f.box([lt, J + K * 0.09, z + 2], [0.045, 0.06, 0.94]);
      }
      w.rail([[u - U / 2 - 1, K * (E / 2 + 1), z + 0.26], [u + U / 2 + 1, K * (E / 2 + 1), z + 0.26]], 1.05, 2, 0.029), M.box([u + U / 2 - 2, J, z + 1.17], [0.9, 0.06, 2.1]), f.box([u + U / 2 - 2.32, J + K * 0.1, z + 1.2], [0.035, 0.06, 0.3]);
      const tt = u - U / 2 - 0.7, at = K * (E / 2 + 2.05);
      let Q = [tt, at, z + 0.28], it = [tt + 5.2, at, z + h + 0.28];
      y % 2 === 1 && (Q = [tt + 5.2, at, z + 0.28], it = [tt, at, z + h + 0.28]), Ut(R, w, Q, it, 1.15), d.box([it[0], at, z + h + 0.1], [1.8, 1.7, 0.2]);
    }
    for (const K of [-1, 1]) {
      const J = u + K * (U / 2 + 0.03);
      for (let tt = -10; tt <= 10; tt += 3) b.box([J, tt, z + 2], [0.05, 1.12, 1]);
    }
  }
  const o = r.bridge_width, a = e - 1, n = r.bridge_height, t = u + a / 2, S = u - a / 2, l = [[S, -o / 2], [t - 2, -o / 2], [t, -o / 2 + 3], [t, o / 2 - 3], [t - 2, o / 2], [S, o / 2]], v = [...l.map(([y, z]) => [y, z, p]), ...l.map(([y, z]) => [y, z, p + n])], x = l.length, T = [Array.from({ length: x }, (y, z) => x - 1 - z), Array.from({ length: x }, (y, z) => x + z)];
  for (let y = 0; y < x; y++) T.push([y, (y + 1) % x, (y + 1) % x + x, y + x]);
  m.meshObject("House.bridge-envelope", v, T, "white", "superstructure", !1), d.box([u, 0, p + 0.09], [a + 1, r.bridge_wingspan, 0.26]), _.box([u, 0, p + 0.29], [a + 0.8, r.bridge_wingspan - 0.3, 0.14]);
  for (let y = 0; y < 14; y++) {
    const z = -10 + y * 1.6;
    b.box([t + 0.035, z, p + 2.2], [0.06, 1.4, 1.38]), f.box([t + 0.13, z, p + 1.45], [0.2, 1.6, 0.1]);
  }
  for (const y of [-1, 1]) {
    for (let E = 0; E < 11; E++) b.box([S + 1.6 + E * 1.85, y * (o / 2 + 0.04), p + 2.15], [1.55, 0.06, 1.35]);
    const z = y * (r.bridge_wingspan / 2 - 2);
    i.box([t - 4.5, z, p + 1.3], [7.3, 3.7, 2.4]), b.box([t - 0.81, z, p + 1.7], [0.05, 3, 1.2]), b.box([t - 4.5, y * (r.bridge_wingspan / 2 - 0.12), p + 1.7], [6.4, 0.05, 1.2]), d.box([t - 4.5, z, p + 2.55], [7.8, 4.2, 0.23]), w.rail([[S - 0.2, y * (r.bridge_wingspan / 2 - 0.12), p + 0.4], [t - 8.4, y * (r.bridge_wingspan / 2 - 0.12), p + 0.4]], 1.05, 2, 0.03), i.beam([u, y * (s / 2 - 1), p - 4.5], [u + 2, y * (r.bridge_wingspan / 2 - 1), p - 0.05], 0.22, 6);
  }
  const P = p + n;
  d.box([u, 0, P + 0.12], [a + 1.2, o + 1.2, 0.24]), _.box([u, 0, P + 0.3], [a + 1, o + 1, 0.12]), w.rail([[S, -o / 2, P + 0.4], [t, -o / 2, P + 0.4], [t, o / 2, P + 0.4], [S, o / 2, P + 0.4], [S, -o / 2, P + 0.4]], 1.05, 2.2, 0.028);
  const V = r.funnel_x, G = r.funnel_base_z, j = r.funnel_height, N = B(V);
  m.box("Funnel.engine-casing", [V, 0, (N + G) / 2], [8.4, 9.4, G - N], "white", "superstructure", 0.05), m.box("Funnel.housing", [V, 0, G + (j - 0.5) / 2], [8.4, 9.4, j - 0.5], "white", "superstructure", 0.18), m.box("Funnel.red-cap", [V, 0, G + j - 0.9], [8.5, 9.5, 1.9], "red", "superstructure", 0.15);
  const H = new F(m, "Funnel.exhausts", "dark", "superstructure");
  for (const [y, z] of [[V - 2, -2], [V - 2, 2], [V + 1.6, -2], [V + 1.6, 2]]) H.beam([y, z, G + j], [y, z, G + j + 2], 0.55, 20);
  for (const y of [-1, 1]) {
    M.box([V, y * 4.75, G + 5.4], [6.4, 0.08, 4.1]);
    for (let z = 0; z < 16; z++) f.box([V, y * 4.84, G + 3.5 + z * 0.25], [6.4, 0.15, 0.075]);
    w.rail([[V - 4.5, y * 5.1, G + 2.2], [V + 4.5, y * 5.1, G + 2.2]], 1, 2, 0.03), d.box([V, y * 5.15, G + 2.1], [9.4, 1.4, 0.18]);
  }
  const k = new F(m, "Navigation.main-mast", "white", "superstructure"), Z = new F(m, "Navigation.aerials", "dark", "superstructure"), O = u + 3, X = P + 12.3;
  k.beam([O, 0, P], [O, 0, X], 0.23, 16);
  for (const y of [-2.2, 2.2]) k.beam([O - 2, y, P], [O, 0, P + 5], 0.12, 10);
  for (const [y, z] of [[7.3, 8.2], [10.4, 5.4]]) k.beam([O, -z / 2, P + y], [O, z / 2, P + y], 0.1, 12);
  const W = new F(m, "Navigation.satellite-domes", "white", "superstructure");
  for (const y of [-5.5, 5.5])
    k.beam([u - 4, y, P], [u - 4, y, P + 2], 0.18, 12), W.sphere([u - 4, y, P + 2.55], [1.05, 1.05, 1.2], 40, 24);
  W.finish(!0);
  for (let y = 0; y < 7; y++) {
    const z = -9.2 + y * 3.2;
    Z.beam([t + 0.11, z, p + 1.56], [t + 0.11, z + 0.42, p + 2.6], 0.018, 6);
  }
  for (const y of [-1, 1]) {
    const z = y * (r.bridge_wingspan / 2 - 2);
    M.box([t - 3.3, z, p + 1], [1.2, 0.8, 0.85]), b.box([t - 3.1, z, p + 1.5], [0.8, 0.55, 0.08]);
  }
  for (const [y, z] of [[u + 6, -8], [u + 6, 8], [u - 5, 0]]) Z.beam([y, z, P], [y, z, P + 4.5], 0.035, 8);
  Ct(k, w, O + 0.33, 0, P, X, 0.45, !1);
  for (const [y, z, E] of [[u + 1, -4, P + 3.4], [u + 1, 4, P + 4.6]])
    k.beam([y, z, P], [y, z, E], 0.13, 12), k.box([y, z, E], [3.4, 0.32, 0.18]);
  ye(m, "House.front-name", "GREENERGY OCEAN", [t + 0.12, 0, p + 0.72], 0.6), [i, d, _, b, f, w, M, R, H, k, Z].forEach((y) => y.finish());
}
const xt = Gt;
function Se(m) {
  const r = '"STHeiti Light","STHeiti","PingFang SC","Arial Unicode MS",sans-serif', u = '"Arial","Helvetica Neue",sans-serif', e = m.group("equipment");
  for (const c of [-1, 1]) {
    e.add(
      Pt(
        `Hull.identity.${c}`,
        c,
        111.5,
        12.7,
        28,
        5.2,
        [
          { text: "绿能瀛", yFrac: 0.25, sizePx: 1.8, font: r, color: "#e6ebe0" },
          { text: "GREENERGY OCEAN", yFrac: 0.75, sizePx: 1.45, font: u, weight: "700", color: "#e6ebe0" }
        ],
        (d, _) => _t(d, _, c)[1] * c - 0.015,
        0.03,
        28,
        8
      )
    );
    for (const d of [-65, 25, 99]) {
      e.add(
        Pt(
          `Hull.tug.${c}.${d}`,
          c,
          d,
          3.1,
          2.2,
          1,
          [{ text: "TUG", yFrac: 0.5, sizePx: 0.55, font: u, weight: "700", color: "#e6ebe0" }],
          (b, f) => _t(b, f, c)[1] * c,
          0.025,
          6,
          3
        )
      );
      const _ = new F(m, `Hull.tug-brackets.${c}.${d}`, "marking", "equipment");
      for (const b of [d - 0.95, d + 0.95]) {
        const f = _t(b, 3.1, c);
        _.beam([f[0], f[1], 2.7], [f[0], f[1], 3.5], 0.023, 4);
      }
      _.finish();
    }
    for (const d of [140, -120])
      e.add(
        Pt(
          `Hull.draft.${c}.${d}`,
          c,
          d,
          -0.5,
          1.2,
          2.5,
          [0, 1, 2, 3, 4, 5].map((_) => ({
            text: String(15 - _),
            yFrac: 0.1 + _ * 0.16,
            sizePx: 0.28,
            font: u,
            weight: "700",
            color: "#e6ebe0"
          })),
          (_, b) => _t(_, b, c)[1] * c - 0.026,
          0.028,
          6,
          12
        )
      );
    const p = _t(0, 1, c), i = new F(m, `Hull.loadline.${c}`, "marking", "equipment");
    ot(i, p, 0.34, 0.035, [0, c, 0], 24), i.beam([-1.1, p[1], 1], [1.1, p[1], 1], 0.035, 4), i.finish();
  }
  const s = $t(1024, 280, (c, p, i) => {
    c.clearRect(0, 0, p, i), c.fillStyle = "#e6ebe0", c.textAlign = "center", c.textBaseline = "middle", c.font = `700 82px ${u}`, c.fillText("GREENERGY OCEAN", p / 2, 82), c.font = `600 50px ${u}`, c.fillText("SINGAPORE", p / 2, 200);
  }), g = new A.MeshStandardMaterial({
    name: "Hull.transom-name.mat",
    color: 16777215,
    transparent: !0,
    alphaTest: 0.2,
    roughness: 0.5,
    polygonOffset: !0,
    polygonOffsetFactor: -2,
    side: A.DoubleSide,
    ...s ? { map: s } : { opacity: 0 }
  }), h = new A.Mesh(new A.PlaneGeometry(17.5, 4.8), g);
  h.name = "Hull.transom-name", h.position.set(-149.55, 0, 11.85), h.quaternion.setFromRotationMatrix(new A.Matrix4().set(0, 0, -1, 0, -1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1)), e.add(h);
}
function ve(m) {
  const r = new F(m, "Deck.perimeter-rails", "rail", "equipment"), u = new F(m, "Deck.safety-stripes", "yellow", "equipment"), e = new F(m, "Deck.steel-equipment", "steel", "equipment"), s = new F(m, "Deck.mooring-machines", "machine", "equipment"), g = new F(m, "Deck.ropes-and-recesses", "dark", "equipment"), h = new F(m, "Deck.white-equipment", "white", "equipment"), c = new F(m, "Deck.mooring-cable", "rope", "equipment"), p = new F(m, "Deck.fire-stations", "red", "equipment");
  for (const o of [-1, 1]) {
    const a = [];
    for (let t = 2; t < 176; t += 2) {
      const S = L(t / 180, 1, o);
      S[0] < 138 && a.push([S[0], S[1] - o * 0.18, S[2] + 0.09]);
    }
    const n = L(175 / 180, 1, o);
    n[0] < 138 && a.push([n[0], n[1] - o * 0.18, n[2] + 0.09]), r.rail(a, 1.05, 3.6, 0.03);
    for (let t = 0; t < a.length - 1; t++) {
      const S = a[t], l = a[t + 1];
      u.beam([S[0], S[1] - o * 0.45, S[2]], [l[0], l[1] - o * 0.45, l[2]], 0.028, 4);
    }
  }
  for (const [o, a] of xt.mooring.winches) {
    const n = B(o);
    e.box([o, a, n + 0.22], [4.6, 3.8, 0.4]);
    for (const t of [o - 1.3, o + 1.3])
      s.box([t, a, n + 0.85], [0.35, 2.2, 1.5]), s.beam([t - 0.13, a, n + 1.55], [t + 0.13, a, n + 1.55], 1.03, 24);
    g.beam([o - 1.14, a, n + 1.55], [o + 1.14, a, n + 1.55], 0.75, 24), s.box([o + 2.2, a, n + 0.95], [1.25, 1.65, 1.3]), s.beam([o + 2.2, a - 0.6, n + 1.2], [o + 2.2, a + 0.6, n + 1.2], 0.55, 16);
    for (let t = 0; t < 10; t++) ot(c, [o - 1.1 + t * 0.24, a, n + 1.55], 0.77, 0.039, [1, 0, 0], 10);
    for (let t = 0; t < 6; t++) s.box([o + 2.2, a - 0.64 + t * 0.25, n + 1.08], [1.31, 0.07, 0.88]);
    e.beam([o + 1.45, a, n + 1.5], [o + 2.2, a, n + 1.5], 0.19, 16), s.box([o - 2, a - 1.6, n + 0.6], [0.55, 0.65, 0.75]), e.beam([o - 2, a - 1.6, n + 0.9], [o - 2, a - 1.6, n + 1.7], 0.055, 8), ot(e, [o - 2, a - 1.6, n + 1.8], 0.23, 0.035, [0, 1, 0], 20);
    for (const t of [-1.4, 1.4]) s.beam([o - 1.8, a + t, n + 0.3], [o - 1.8, a + t, n + 1.6], 0.12, 10);
  }
  for (const o of xt.mooring.bollards_x)
    for (const a of [-1, 1]) {
      const n = a * (Ot(o) - 1), t = B(o);
      s.box([o, n, t + 0.16], [2.6, 1, 0.3]);
      for (const S of [o - 0.75, o + 0.75])
        s.beam([S, n, t + 0.3], [S, n, t + 1.1], 0.23, 16), s.box([S, n, t + 1.15], [0.7, 0.6, 0.13]);
      ot(e, [o + 1.9, n, t + 0.6], 0.41, 0.12, [0, a, 0], 24);
    }
  for (const o of [-1, 1]) {
    const [a, n, t] = _t(132, 10, o);
    g.box([a, n, t], [0.9, 0.14, 1.9]), e.beam([a, n + o * 0.17, t + 0.7], [a + 0.25, n + o * 0.38, t - 1.15], 0.24, 12), e.box([a + 0.2, n + o * 0.4, t - 1.2], [1, 0.75, 0.62]);
    for (const l of [-1, 1]) {
      const v = a + l * 0.25, x = a + l * 1.38;
      e.beam([v, n + o * 0.4, t - 1.25], [x, n + o * 0.65, t - 1.55], 0.27, 10);
      const T = [
        [-0.4, 0.3, -1.7],
        [0.65, 0.3, -1.7],
        [0.24, 0.04, -0.3],
        [-0.3, 0.04, -0.55],
        [-0.4, 0.62, -1.7],
        [0.65, 0.62, -1.7],
        [0.24, 0.29, -0.3],
        [-0.3, 0.29, -0.55]
      ].map(([P, V, G]) => [x + l * P, n + o * V, t + G]);
      e.add(T, [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]);
    }
    const S = Array.from({ length: 25 }, (l, v) => L((138 + 11.5 * v / 24 + 149.5) / 299, 1, o));
    for (let l = 0; l < S.length - 1; l++) {
      const v = S[l], x = S[l + 1], T = l === 3 || l === 4 || l === 10 || l === 11 ? [[0, 0.28], [0.85, 1.13]] : [[0, 1.13]];
      for (const [P, V] of T) {
        const G = [];
        for (const j of [0.05, 0.19])
          for (const [N, H] of [[v, P], [x, P], [x, V], [v, V]])
            G.push([N[0], N[1] - o * j, N[2] + H]);
        s.add(G, [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]);
      }
      s.beam([v[0], v[1] - o * 0.1, v[2] + 1.13], [x[0], x[1] - o * 0.1, x[2] + 1.13], 0.07, 6), l % 3 === 0 && s.beam([v[0], v[1] - o * 0.5, v[2] + 0.08], [v[0], v[1] - o * 0.2, v[2] + 0.99], 0.07, 4);
    }
    for (let l = 0; l < 44; l++) {
      const v = l / 43, x = 130 + 7 * v, T = o * (6 + 4 * v), P = B(x) + 0.09 + 0.12 * (1 - v);
      ot(g, [x, T, P], 0.14, 0.041, l % 2 ? [0, 0, 1] : [0, 1, 0], 12);
    }
    g.beam([137, o * 10, B(137) + 0.02], [137, o * 10, B(137) + 0.12], 0.45, 20);
  }
  const i = xt.foremast, d = i.x, _ = I(d), b = i.top_z - _;
  h.beam([d, 0, _], [d, 0, _ + b], 0.3, 20);
  for (const o of [-2, 2]) h.beam([d + 1, o, _], [d, 0, _ + 7], 0.16, 10);
  h.box([d, 0, _ + b - 1.5], [3.3, 4, 0.18]), r.rail([[d - 1.6, -2, _ + b - 1.4], [d + 1.6, -2, _ + b - 1.4], [d + 1.6, 2, _ + b - 1.4], [d - 1.6, 2, _ + b - 1.4], [d - 1.6, -2, _ + b - 1.4]], 1, 1.7, 0.032), Ct(h, r, d + 0.5, 0, _, _ + b - 1.4, 0.55, !0);
  for (const o of [-1.1, 0, 1.1]) g.box([d, o, _ + b], [0.42, 0.42, 0.5]);
  const f = xt.lifeboats, w = new F(m, "Lifesaving.enclosed-boats", "orange", "equipment"), M = new F(m, "Lifesaving.windows", "glass", "equipment"), R = [[-0.5, 0.08], [-0.42, 0.7], [-0.28, 1], [0.23, 1], [0.4, 0.72], [0.5, 0.05]];
  for (const o of [-1, 1]) {
    const a = f.x, n = o * f.y, t = f.z, S = f.length, l = f.beam / 2, v = f.height / 2, x = 24, T = [];
    for (const [V, G] of R)
      for (let j = 0; j < x; j++) {
        const N = Y * j / x;
        T.push([a + V * S, n + l * G * Math.cos(N), t + v * G * Math.sin(N)]);
      }
    const P = [Array.from({ length: x }, (V, G) => x - 1 - G), Array.from({ length: x }, (V, G) => (R.length - 1) * x + G)];
    for (let V = 0; V < R.length - 1; V++)
      for (let G = 0; G < x; G++) P.push([V * x + G, V * x + (G + 1) % x, (V + 1) * x + (G + 1) % x, (V + 1) * x + G]);
    w.add(T, P, !0), w.sphere([a + 0.4, n, t + 0.6], [2.8, 1.3, 1.1], 24, 12);
    for (const V of [a - 1.5, a - 0.35, a + 0.8, a + 1.95]) M.box([V, n + o * 1.14, t + 1], [0.83, 0.07, 0.6]);
    h.box([a, n, t - 2.25], [11.5, 4.7, 0.24]);
    for (const V of [a - 3, a + 3])
      h.beam([V, n - o * 2, t - 2.2], [V, n - o * 2, t + 3], 0.19, 12), h.beam([V, n - o * 2, t + 3], [V, n, t + 3.7], 0.19, 12), c.beam([V, n, t + 3.7], [V, n, t + 1], 0.022, 6);
    r.rail([[a - 5.6, n + o * 2.2, t - 2.1], [a + 5.6, n + o * 2.2, t - 2.1]], 1.05, 2.2, 0.03);
  }
  for (const o of [-1, 1]) {
    const a = xt.cranes, n = a.manifold_x, t = o * 18.4, S = B(n), l = a.boom_length;
    h.beam([n, t, S], [n, t, S + 4], 0.55, 24), h.box([n, t, S + 4.3], [1.9, 1.8, 1.8]);
    for (const v of [-0.45, 0.45]) h.beam([n, t + v, S + 4.8], [n - l, t + v, S + 6.4], 0.2, 10);
    g.beam([n - 0.8, t, S + 3.8], [n - l * 0.65, t, S + 5.8], 0.14, 12), c.beam([n, t, S + 5.5], [n - l, t, S + 6.9], 0.026, 6), c.beam([n - l, t, S + 6.9], [n - l, t, S + 2.5], 0.026, 6), ot(e, [n - l, t, S + 2.3], 0.17, 0.06, [0, 1, 0], 16);
  }
  for (const o of [-95, -50, 0, 50, 96, 123])
    for (const a of [-1, 1]) {
      const n = a * (Ot(o) - 1.4), t = B(o);
      p.box([o, n, t + 0.75], [0.5, 0.55, 1.4]), h.box([o + 1, n, t + 0.8], [0.55, 0.55, 1.5]), h.beam([o + 2, n, t], [o + 2, n, t + 1.4], 0.16, 12), h.sphere([o + 2, n, t + 1.45], [0.34, 0.28, 0.17], 16, 8);
    }
  [r, u, e, s, g, h, c, p, M].forEach((o) => o.finish()), w.finish(!0), Se(m);
}
function ze(m) {
  const r = xt.propulsion, u = [], e = [];
  for (const [s, g] of Object.entries(r.sides)) {
    const h = g * r.shaft_y, c = r.shaft_z, p = r.propeller_x, i = r.radius, d = new F(m, `Propulsion.shaft.${s}`, "steel", "propulsion");
    d.beam([r.shaft_front_x, h, c], [p + 0.35, h, c], 0.4, 20), d.finish();
    const _ = Ht(`ACT.Propeller.${s}`, m.group("propulsion"), [p, h, c]), b = new F(m, `Propulsion.hub.${s}`, "bronze", "propulsion", _.content);
    b.sphere([0, 0, 0], [0.85, 0.62, 0.62], 24, 14), b.finish(!0);
    const f = 18, w = 10, M = [], R = [];
    for (let x = 0; x < r.blades; x++) {
      const T = M.length;
      for (let P = 0; P <= f; P++) {
        const V = P / f, G = 0.48 + (i - 0.48) * V, j = x * Y / r.blades + g * 0.55 * V, N = 0.24 + 1.5 * Math.sin(Math.PI * V) ** 0.65;
        for (let H = 0; H <= w; H++) {
          const k = H / w - 0.5, Z = j + k * N / G, O = g * (k * (1.15 - 0.65 * V) + 0.15 * Math.sin(Math.PI * (k + 0.5)));
          M.push([O, G * Math.cos(Z), G * Math.sin(Z)]);
        }
      }
      for (let P = 0; P < f; P++)
        for (let V = 0; V < w; V++)
          R.push([T + P * (w + 1) + V, T + (P + 1) * (w + 1) + V, T + (P + 1) * (w + 1) + V + 1, T + P * (w + 1) + V + 1]);
    }
    const o = eo(M, R, 0.07);
    m.meshObject(`Propulsion.screw.${s}`, o.verts, o.faces, "bronze", "propulsion", !0, void 0, _.content), u.push({ label: s, side: g, node: _.joint });
    const a = Ht(`ACT.Rudder.${s}`, m.group("propulsion"), [r.rudder_x, h, r.rudder_z]), n = [], t = 40, S = r.rudder_chord;
    for (const [x, T] of [[-4.35, 0.76], [r.rudder_halfheight, 1]])
      for (let P = 0; P < t; P++) {
        const V = P * Y / t;
        n.push([S / 2 * Math.cos(V) * T, 0.36 * Math.sin(V) * (1 + 0.28 * Math.cos(V)), x]);
      }
    const l = [Array.from({ length: t }, (x, T) => t - 1 - T), Array.from({ length: t }, (x, T) => t + T)];
    for (let x = 0; x < t; x++) l.push([x, (x + 1) % t, (x + 1) % t + t, x + t]);
    m.meshObject(`Propulsion.rudder.${s}`, n, l, "antifouling", "propulsion", !0, void 0, a.content);
    const v = new F(m, `Propulsion.rudder-stock.${s}`, "steel", "propulsion");
    v.beam([r.rudder_x, h, r.rudder_z + r.rudder_halfheight - 0.15], [r.rudder_x, h, 4], 0.24, 16), v.finish(), e.push({ label: s, side: g, node: a.joint });
  }
  return { props: u, rudders: e };
}
const jt = [
  { id: "internal_propulsion_plant", label: "双机 WinGD X-DF 双燃料主机与双轴系", category: "propulsion", explode: [0, 6, -10] },
  { id: "internal_steering_drive", label: "双舵电液转舵机", category: "propulsion", explode: [8, 0, -12] },
  { id: "internal_cargo_cryo_control", label: "液货舱晃荡与 BOG 压力监测", category: "sensor", explode: [0, 12, 0] },
  { id: "internal_sensors_controller", label: "驾驶台自驾仪与惯导陀螺", category: "sensor", explode: [0, 14, 12] },
  { id: "internal_control_wiring", label: "全船控制与燃气安全总线", category: "detail", explode: [0, 10, 0] }
];
function Ae(m, r, u, e) {
  const s = so(), g = no(m, r, jt), h = u.map((f) => ({
    label: f.label,
    src: f.node,
    pos: Dt(f.node, m) ?? new A.Vector3(f.label === "port" ? 8.4 : -8.4, -7.3, -138.6)
  })), c = e.map((f) => ({
    label: f.label,
    src: f.node,
    pos: Dt(f.node, m) ?? new A.Vector3(f.label === "port" ? 8.4 : -8.4, -6.2, -145)
  })), p = [], i = [];
  {
    const f = g.get("internal_propulsion_plant");
    for (const w of h) {
      const M = w.pos.x;
      ro(f, [M, -3.2, -110], 5, [4.8, 8.2, 12.5], s), dt(f, [M, w.pos.y, -118.2], [2.4, 2.2, 2], s.steel);
      const R = -117, o = -123.2, a = (R + o) * 0.5, n = Math.abs(R - o), t = new A.Group();
      t.name = `LNG_INT_SHAFT_${w.label === "port" ? "p" : "s"}_PIVOT`, t.position.set(M, w.pos.y, a), f.add(t), q(t, [0, 0, -n * 0.5], [0, 0, n * 0.5], 0.42, s.steel, void 0, 16), dt(t, [0, 0, 0], [1.25, 0.34, 0.9], s.gold), p.push({ src: w.src, target: t });
    }
    ao(f, [0, 4.8, -97], [5.8, 3.2, 4.4], s, s.cryo), q(f, [0, 4.8, -99.2], [8.4, 1, -108], 0.28, s.cryo, void 0, 12), q(f, [0, 4.8, -99.2], [-8.4, 1, -108], 0.28, s.cryo, void 0, 12);
  }
  {
    const f = g.get("internal_steering_drive");
    dt(f, [0, 5.2, -142], [4.4, 1.8, 2.8], s.steel);
    for (const w of c) {
      const M = w.pos.x, R = w.pos.z, o = 5.4;
      io(f, [M, o, R], 2.1, 1.5, 0.85, s.steel, 24), q(f, [M, 3.7, R], [M, o - 0.3, R], 0.65, s.steel, 0.72, 18);
      for (const n of [-1, 1])
        q(f, [M + n * 2.1, o + 0.1, R - 1.5], [M + n * 2.1, o + 0.1, R + 1.5], 0.36, s.gold, void 0, 12);
      q(f, [0, 5.2, -142], [M, o, R], 0.2, s.gold, void 0, 8);
      const a = new A.Group();
      a.name = `LNG_INT_RUDDER_${w.label === "port" ? "p" : "s"}_PIVOT`, a.position.set(M, o + 0.55, R), f.add(a), dt(a, [0, 0.25, 0], [3.6, 0.5, 1], s.gold), dt(a, [0, 0.55, 1.5], [0.8, 0.55, 0.7], s.teal), q(a, [0, -1.8, 0], [0, 0.4, 0], 0.48, s.copper, void 0, 16), i.push({ src: w.src, target: a });
    }
  }
  const d = [83.3, 34.8, -16.8, -68.1];
  {
    const f = g.get("internal_cargo_cryo_control");
    q(f, [0, 17.5, d[0]], [0, 17.5, -97], 0.35, s.cryo, void 0, 12), q(f, [0, 17.5, -97], [0, 6.4, -97], 0.35, s.cryo, void 0, 12);
    for (const w of d)
      q(f, [0, 6, w], [0, 17.5, w], 0.55, s.cryo, void 0, 14), dt(f, [0, 15.2, w], [2.4, 1.6, 2.4], s.teal);
  }
  const _ = [0, 35.5, -116], b = [0, 11.5, 0];
  {
    const f = g.get("internal_sensors_controller");
    co(f, _, [6.2, 2.4, 3.6], s), lo(f, b, 1.15, s);
    for (const w of c)
      dt(f, [w.pos.x, 7.2, w.pos.z + 2.2], [1.4, 1.1, 1.4], s.teal);
  }
  {
    const f = g.get("internal_control_wiring"), w = 12.8;
    q(f, [1.4, _[1], _[2]], [1.4, w, _[2]], 0.24, s.teal, void 0, 8), q(f, [-1.4, _[1], _[2]], [-1.4, w, _[2]], 0.24, s.amber, void 0, 8), q(f, [1.4, w, d[0]], [1.4, w, -142], 0.26, s.teal, void 0, 8), q(f, [-1.4, w, -97], [-1.4, w, -142], 0.26, s.amber, void 0, 8), q(f, [1.4, w, b[2]], [0, b[1] + 1.4, b[2]], 0.22, s.teal, void 0, 8);
    for (const M of d)
      q(f, [1.4, w, M], [0, 15.2, M], 0.18, s.teal, void 0, 8);
    for (const M of c)
      q(f, [1.4, w, -142], [M.pos.x, 7.2, M.pos.z + 2.2], 0.22, s.teal, void 0, 8), q(f, [-1.4, w, -142], [0, 5.2, -142], 0.22, s.amber, void 0, 8);
  }
  return fo(r, jt, g), {
    syncFromPivots() {
      for (const f of p) f.target.rotation.z = f.src.rotation.z;
      for (const f of i) f.target.rotation.y = f.src.rotation.y;
    }
  };
}
const Pe = [
  { id: "hull", label: "双尾鳍船体与球鼻艏", category: "hull", explode: [0, 0, -4] },
  { id: "cargo", label: "4 座薄膜型液货舱围护", category: "detail", explode: [0, 0, 7] },
  { id: "piping", label: "液货管廊与集管平台", category: "detail", explode: [0, 0, 12] },
  { id: "superstructure", label: "艉部六层甲板室与双烟囱", category: "superstructure", explode: [-8, 0, 10] },
  { id: "equipment", label: "前桅、吊机、系泊与全封闭救生艇", category: "detail", explode: [0, 10, 6] },
  { id: "propulsion", label: "双桨双舵推进系统", category: "propulsion", explode: [-8, 0, -4] }
];
function Fe(m) {
  const r = new A.Group();
  r.name = "LNG_CHANGHENG_PURE_CODE";
  const u = uo("LNG_CHANGHENG_CONTRACT_FRAME");
  r.add(u);
  const e = new Xo(u, m?.coatingResolution ?? 256);
  ae(e);
  const s = xe(e);
  we(e), Me(e), ve(e);
  const { props: g, rudders: h } = ze(e);
  r.updateMatrixWorld(!0);
  const c = new ho();
  for (const l of Pe) {
    const v = e.componentGroups.get(l.id);
    v && c.register(l.id, l.label, l.category, v, l.explode);
  }
  const p = m?.includeTeachingInternals ? Ae(r, c, g, h) : null, i = [
    { id: "rudderPortDeg", label: "左舷舵角", min: -35, max: 35, step: 1, defaultValue: 0, unit: "°" },
    { id: "rudderStarboardDeg", label: "右舷舵角", min: -35, max: 35, step: 1, defaultValue: 0, unit: "°" },
    { id: "propRpmScale", label: "推进转速倍率", min: 0, max: 2, step: 0.1, defaultValue: 1, unit: "x" }
  ], d = {
    rudderPortDeg: 0,
    rudderStarboardDeg: 0,
    propRpmScale: 1
  }, _ = () => {
    for (const l of h) {
      const v = l.label === "port" ? d.rudderPortDeg : d.rudderStarboardDeg;
      l.node.rotation.y = A.MathUtils.degToRad(v);
    }
    p?.syncFromPivots();
  }, b = () => {
    for (const l of g) l.node.rotation.set(0, 0, 0);
    for (const l of h) l.node.rotation.set(0, 0, 0);
    _();
  }, f = new po(d, b), w = [];
  for (const l of g)
    w.push({
      id: `ACT.Propeller.${l.label}`,
      label: l.label === "port" ? "左舷螺旋桨旋转" : "右舷螺旋桨旋转",
      duration: 4,
      loop: !0,
      apply: (v, x) => {
        const T = x.propRpmScale ?? 1;
        l.node.rotation.z = l.side * (v / 4) * Y * T, p?.syncFromPivots();
      }
    });
  for (const l of h)
    w.push({
      id: `ACT.Rudder.${l.label}`,
      label: l.label === "port" ? "左舷舵偏转演示" : "右舷舵偏转演示",
      duration: 6,
      loop: !0,
      apply: (v) => {
        const x = 28 * Math.sin(v / 6 * Y);
        l.node.rotation.y = A.MathUtils.degToRad(x), p?.syncFromPivots();
      }
    });
  w.push({
    id: "all_propulsion",
    label: "全船双桨双舵联合演示",
    duration: 6,
    loop: !0,
    apply: (l, v) => {
      const x = v.propRpmScale ?? 1;
      for (const P of g) P.node.rotation.z = P.side * (l / 2) * Y * x;
      const T = 25 * Math.sin(l / 6 * Y);
      for (const P of h) P.node.rotation.y = A.MathUtils.degToRad(T);
      p?.syncFromPivots();
    }
  }), w.push({
    id: "explode_demo",
    label: "全组件拆解演示",
    duration: 8,
    loop: !0,
    apply: (l) => c.setExplode(0.5 - 0.5 * Math.cos(l / 8 * Y))
  });
  for (const l of w) f.register(l);
  const M = (l, v) => {
    d[l] = v, _();
  }, R = Gt.propulsion, o = [
    {
      id: "ACT.Propeller.port",
      label: "左舷定距桨",
      side: "port",
      kind: "propeller",
      nodeName: "ACT.Propeller.port",
      positionSceneM: [R.sides.port * R.shaft_y, R.shaft_z, R.propeller_x],
      shaftAxisScene: [0, 0, 1],
      diameterM: R.radius * 2,
      immersionM: Math.max(0.5, 7.25),
      designRpm: 90
    },
    {
      id: "ACT.Propeller.starboard",
      label: "右舷定距桨",
      side: "starboard",
      kind: "propeller",
      nodeName: "ACT.Propeller.starboard",
      positionSceneM: [R.sides.starboard * R.shaft_y, R.shaft_z, R.propeller_x],
      shaftAxisScene: [0, 0, 1],
      diameterM: R.radius * 2,
      immersionM: Math.max(0.5, 7.25),
      designRpm: 90
    }
  ], n = mo({
    root: r,
    registry: c,
    propulsionAnchors: o,
    channels: ["rudderDeg", "rudderPortDeg", "rudderStarboardDeg", "propPortRpm", "propStarboardRpm", "propRpmScale"],
    onChannel: (l, v) => {
      if (l === "rudderDeg") {
        for (const x of h) x.node.rotation.y = A.MathUtils.degToRad(v);
        return p?.syncFromPivots(), !0;
      }
      if (l === "rudderPortDeg" || l === "rudderStarboardDeg")
        return M(l, v), !0;
      if (l === "propPortRpm") {
        const x = g.find((T) => T.label === "port");
        return x && (x.node.rotation.z = v), p?.syncFromPivots(), !0;
      }
      if (l === "propStarboardRpm") {
        const x = g.find((T) => T.label === "starboard");
        return x && (x.node.rotation.z = -v), p?.syncFromPivots(), !0;
      }
      return l === "propRpmScale" ? (M(l, v), !0) : !1;
    },
    onTelemetry: (l) => {
      const v = typeof l.dtSec == "number" && Number.isFinite(l.dtSec) ? Math.max(0, l.dtSec) : 0, x = l.advancing !== !1, T = l.rudderPortDeg ?? l.rudderDeg, P = l.rudderStarboardDeg ?? l.rudderDeg;
      for (const N of h) {
        const H = N.label === "port" ? T : P;
        typeof H == "number" && Number.isFinite(H) && (N.node.rotation.y = A.MathUtils.degToRad(H));
      }
      if (x && v > 0) {
        const N = typeof l.speedMps == "number" ? l.speedMps / 9.8 * 90 : 0;
        for (const H of g) {
          const k = H.label === "port" ? l.propPortRpm ?? l.propRpm ?? N : l.propStarboardRpm ?? l.propRpm ?? N;
          H.node.rotation.z += H.side * k * (Y / 60) * v;
        }
      }
      const V = typeof l.tankFillRatio == "number" && Number.isFinite(l.tankFillRatio), G = typeof l.sloshHeightM == "number" && Number.isFinite(l.sloshHeightM), j = typeof l.tankSloshTiltRad == "number" && Number.isFinite(l.tankSloshTiltRad);
      if (V || G || j) {
        const N = A.MathUtils.clamp(l.tankFillRatio ?? 0.7, 0.08, 1), H = Math.max(0, l.sloshHeightM ?? 0), k = A.MathUtils.clamp(H / 1.8, 0, 1), Z = j ? l.tankSloshTiltRad : Math.sin((l.elapsedSec ?? 0) * 1.45) * 0.24 * k;
        for (const O of s) {
          const X = 1 - O.tankIndex * 0.12;
          O.fillBar.scale.x = 0.2 + 0.8 * N, O.fillBar.rotation.x = A.MathUtils.clamp(Z * X, -0.45, 0.45), O.sloshMat.color.setHex(k > 0.65 ? 16347926 : k > 0.3 ? 16498468 : 3718648), O.sloshMat.emissive.setHex(k > 0.65 ? 15357964 : k > 0.3 ? 14251782 : 165063), O.sloshMat.emissiveIntensity = 0.35 + k * 0.75;
        }
      }
      p?.syncFromPivots();
    }
  });
  m?.qualityTier && n.setQualityTier(m.qualityTier);
  const t = () => {
    go(r, [e.mats]);
  }, S = {
    metadata: {
      shipId: "lng-changheng",
      title: "长恒号 174,000 m³ LNG 船",
      loaM: Rt.length.value,
      beamM: Rt.beam.value,
      dwlOffsetM: 0,
      originNote: "+Z Bow, +X Port, +Y Up, DWL Y=0"
    },
    root: r,
    registry: c,
    animator: f,
    rig: n,
    propulsionAnchors: o,
    controls: i,
    controlValues: d,
    setControl: M,
    setExplode: (l) => c.setExplode(l),
    exportGLB: () => bo(S),
    dispose: t
  };
  return S;
}
export {
  Fe as createPureLngShip
};
