import * as v from "three";
import { b as Pt, j as Ut, m as Lt, n as It, o as Jt, k as Kt, T as J, p as Zt, f as Yt, q as Xt, s as pt, a as Dt, d as kt, u as Wt, v as zt, g as Qt, S as te, P as ee, h as oe, e as se, i as ne } from "./chunks/exporter-QiBPEHdg.mjs";
import { toCreasedNormals as re } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import "three/examples/jsm/exporters/GLTFExporter.js";
const ae = { sides: { port: 1, starboard: -1 }, propeller_x: -138.6, shaft_y: 8.4, shaft_z: -7.25, shaft_front_x: -123, radius: 3.25, blades: 5, rudder_x: -145, rudder_z: -6.2, rudder_halfheight: 4.35, rudder_chord: 4.2 }, ie = { winches: [[130, -6], [130, 6], [119, -12], [119, 12], [-142, -10], [-142, 10], [-128, -18], [-128, 18]], bollards_x: [-145, -136, -98, -53, 0, 53, 110, 131, 140] }, ce = { x: -118, y: 19.1, z: 20.8, length: 9, beam: 3.2, height: 2.8 }, le = { x: 95, top_z: 35.3 }, fe = { manifold_x: -7.8, boom_length: 10 }, Tt = {
  propulsion: ae,
  mooring: ie,
  lifeboats: ce,
  foremast: le,
  cranes: fe
}, de = { value: 299 }, ue = { value: 46.4 }, he = { loa: 299, draft: 11.5, house_x: -116, house_length: 25.5, house_width: 27.6, house_floors: 5, deck_height: 3.25, bridge_height: 3.5, bridge_width: 30.6, bridge_wingspan: 48, funnel_x: -136, funnel_height: 12.5, funnel_base_z: 23 }, pe = {
  length: de,
  beam: ue,
  design: he
}, me = { color: [0.018, 0.026, 0.04], metallic: 0.06, roughness: 0.42, weather: !0 }, be = { color: [0.23, 0.063, 0.068], metallic: 0.03, roughness: 0.61, weather: !0 }, ge = { color: [7e-3, 0.09, 0.032], metallic: 0.03, roughness: 0.6, weather: !0 }, _e = { color: [0.7, 0.725, 0.69], metallic: 0.03, roughness: 0.45, weather: !0 }, xe = { color: [0.47, 0.51, 0.51], metallic: 0.7, roughness: 0.31, weather: !1 }, we = { color: [0.33, 0.4, 0.43], metallic: 0.75, roughness: 0.32, weather: !1 }, ye = { color: [0.66, 0.7, 0.66], metallic: 0.5, roughness: 0.4, weather: !1 }, Me = { color: [0.035, 0.26, 0.16], metallic: 0.35, roughness: 0.42, weather: !1 }, Se = { color: [0.02, 0.028, 0.033], metallic: 0.25, roughness: 0.53, weather: !1 }, Ae = { color: [0.025, 0.085, 0.115], metallic: 0.65, roughness: 0.18, weather: !1 }, ze = { color: [0.88, 0.18, 0.035], metallic: 0.15, roughness: 0.4, weather: !1 }, ve = { color: [0.48, 0.038, 0.03], metallic: 0.28, roughness: 0.46, weather: !1 }, Pe = { color: [0.85, 0.53, 0.08], metallic: 0.22, roughness: 0.47, weather: !1 }, Ve = { color: [0.47, 0.29, 0.08], metallic: 0.8, roughness: 0.28, weather: !1 }, Re = { color: [0.9, 0.92, 0.86], metallic: 0, roughness: 0.5, weather: !1 }, Te = { color: [0.61, 0.64, 0.62], metallic: 0.2, roughness: 0.5, weather: !1 }, Ce = { color: [0.23, 0.25, 0.23], metallic: 0, roughness: 0.86, weather: !1 }, Ne = {
  hull: me,
  antifouling: be,
  deck: ge,
  white: _e,
  pipe: xe,
  steel: we,
  rail: ye,
  machine: Me,
  dark: Se,
  glass: Ae,
  orange: ze,
  red: ve,
  yellow: Pe,
  bronze: Ve,
  marking: Re,
  seam: Te,
  rope: Ce
}, Ge = 0.75, Fe = { hull: { seed: 731, tile_m: [32, 16], panels_per_tile: [3, 6], color_variation: 0.14, fine_color: 0.018, weld_color: -0.02, streak_color: 0.022, rough_variation: 0.09, height_m: 12e-4 }, antifouling: { seed: 828, tile_m: [32, 16], panels_per_tile: [3, 6], color_variation: 0.22, fine_color: 0.018, weld_color: -0.02, streak_color: 0, rough_variation: 0.17, height_m: 2e-3 }, deck: { seed: 925, tile_m: [12, 12], panels_per_tile: [0, 0], color_variation: 0.22, fine_color: 0.018, weld_color: -0.02, streak_color: 0, rough_variation: 0.17, height_m: 7e-4 }, white: { seed: 1022, tile_m: [16, 8], panels_per_tile: [0, 0], color_variation: 0.12, fine_color: 0.018, weld_color: -0.02, streak_color: 0.022, rough_variation: 0.17, height_m: 7e-4 }, pipe: { seed: 1119, tile_m: [2, 2], panels_per_tile: [0, 0], color_variation: 0.22, fine_color: 0.018, weld_color: -0.02, streak_color: 0, rough_variation: 0.17, height_m: 7e-4 } }, ke = {
  normal_scale: Ge,
  materials: Fe
}, Vt = pe, St = Vt.design, Rt = ke, He = Ne;
function Ee(h = 256) {
  const n = {};
  for (const [f, e] of Object.entries(He)) {
    const l = Lt({
      name: f,
      linearRgb: e.color,
      metalness: e.metallic,
      roughness: e.roughness,
      backfaceCull: !1
    }), m = Rt.materials[f];
    m && It(l, m, e.color, e.metallic, e.roughness, Rt.normal_scale, h), n[f] = l;
  }
  return n;
}
function Mt(h) {
  return Rt.materials[h]?.tile_m ?? [16, 16];
}
class De {
  mats;
  root;
  componentGroups = /* @__PURE__ */ new Map();
  constructor(n, f = 256) {
    this.mats = Ee(f), this.root = new v.Group(), this.root.name = "LNG_CHANGHENG_ROOT", n.add(this.root);
  }
  group(n) {
    let f = this.componentGroups.get(n);
    return f || (f = new v.Group(), f.name = `Component.${n}`, this.root.add(f), this.componentGroups.set(n, f)), f;
  }
  empty(n, f, e = [0, 0, 0], l) {
    const m = new v.Group();
    return m.name = n, m.position.set(e[0], e[1], e[2]), (l ?? this.group(f)).add(m), m;
  }
  meshObject(n, f, e, l, m, c = !1, d, b) {
    const i = Array.isArray(l) ? l : l ? [l] : ["steel"], g = Pt(f, e, {
      smooth: c,
      matIndices: d,
      surfaceTileM: (z) => Mt(i[z] ?? "steel")
    }), p = i.map((z) => this.mats[z] ?? this.mats.steel), w = new v.Mesh(g, p.length === 1 ? p[0] : p);
    return w.name = n, w.castShadow = !0, w.receiveShadow = !0, (b ?? this.group(m)).add(w), w;
  }
  box(n, f, e, l, m = "equipment", c = 0, d) {
    const b = new T(this, n, l, m, d);
    if (c > 0) {
      const i = Ut(f, e, c);
      b.add(i.verts, i.faces, !1);
    } else
      b.box(f, e);
    return b.finish();
  }
}
class T {
  constructor(n, f, e, l, m) {
    this.kit = n, this.name = f, this.mat = e, this.component = l, this.parent = m;
  }
  v = [];
  f = [];
  smoothFlags = [];
  add(n, f, e = !1) {
    const l = Jt(n, f), m = this.v.length;
    for (const c of n) this.v.push([c[0], c[1], c[2]]);
    for (const c of l)
      this.f.push(c.map((d) => m + d)), this.smoothFlags.push(e);
  }
  box(n, f) {
    const [e, l, m] = n, c = f[0] / 2, d = f[1] / 2, b = f[2] / 2, i = [
      [e - c, l - d, m - b],
      [e + c, l - d, m - b],
      [e + c, l + d, m - b],
      [e - c, l + d, m - b],
      [e - c, l - d, m + b],
      [e + c, l - d, m + b],
      [e + c, l + d, m + b],
      [e - c, l + d, m + b]
    ];
    this.add(i, [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]);
  }
  beam(n, f, e, l = 6, m = !1) {
    const { verts: c, faces: d } = Kt(n, f, e, e, l);
    c.length && this.add(c, d, m);
  }
  sphere(n, f, e = 20, l = 12) {
    const m = [[n[0], n[1], n[2] + f[2]]];
    for (let i = 1; i < l; i++) {
      const u = Math.PI * i / l;
      for (let g = 0; g < e; g++) {
        const p = J * g / e;
        m.push([
          n[0] + f[0] * Math.sin(u) * Math.cos(p),
          n[1] + f[1] * Math.sin(u) * Math.sin(p),
          n[2] + f[2] * Math.cos(u)
        ]);
      }
    }
    const c = m.length;
    m.push([n[0], n[1], n[2] - f[2]]);
    const d = [];
    for (let i = 0; i < e; i++)
      d.push([0, 1 + i, 1 + (i + 1) % e]);
    for (let i = 0; i < l - 2; i++) {
      const u = 1 + i * e, g = 1 + (i + 1) * e;
      for (let p = 0; p < e; p++)
        d.push([u + p, g + p, g + (p + 1) % e, u + (p + 1) % e]);
    }
    const b = 1 + (l - 2) * e;
    for (let i = 0; i < e; i++)
      d.push([b + i, c, b + (i + 1) % e]);
    this.add(m, d, !0);
  }
  rail(n, f = 1.05, e = 2.5, l = 0.035) {
    for (let m = 0; m < n.length - 1; m++) {
      const c = new v.Vector3(...n[m]), d = new v.Vector3(...n[m + 1]), b = Math.max(1, Math.ceil(d.distanceTo(c) / e));
      for (let i = 0; i <= b; i++) {
        const u = c.clone().lerp(d, i / b);
        this.beam([u.x, u.y, u.z], [u.x, u.y, u.z + f], l);
      }
      for (const i of [f * 0.5, f])
        this.beam([c.x, c.y, c.z + i], [d.x, d.y, d.z + i], l);
    }
  }
  finish(n = !1) {
    if (!this.v.length) return null;
    const f = n ? !0 : this.smoothFlags;
    return this.kit.meshObject(this.name, this.v, this.f, this.mat, this.component, f, void 0, this.parent);
  }
}
function mt(h, n, f, e = 12, l = 0.7) {
  const m = n.map((i) => new v.Vector3(...i)), c = [m[0]];
  for (let i = 0; i < m.length - 2; i++) {
    const u = m[i], g = m[i + 1], p = m[i + 2], w = Math.min(l, u.distanceTo(g) * 0.35, p.distanceTo(g) * 0.35), z = g.clone().addScaledVector(u.clone().sub(g).normalize(), w), A = g.clone().addScaledVector(p.clone().sub(g).normalize(), w);
    c.push(z);
    for (let N = 1; N <= 6; N++) {
      const o = N / 6;
      c.push(
        z.clone().multiplyScalar((1 - o) ** 2).addScaledVector(g, 2 * o * (1 - o)).addScaledVector(A, o * o)
      );
    }
  }
  c.push(m[m.length - 1]);
  const d = [];
  for (let i = 0; i < c.length; i++) {
    const u = c[i], g = c[Math.min(i + 1, c.length - 1)].clone().sub(c[Math.max(0, i - 1)]).normalize(), p = Math.abs(g.z) < 0.85 ? new v.Vector3(0, 0, 1) : new v.Vector3(1, 0, 0), w = new v.Vector3().crossVectors(g, p).normalize(), z = new v.Vector3().crossVectors(g, w).normalize();
    for (let A = 0; A < e; A++) {
      const N = J * A / e, o = u.clone().addScaledVector(w, f * Math.cos(N)).addScaledVector(z, f * Math.sin(N));
      d.push([o.x, o.y, o.z]);
    }
  }
  const b = [
    Array.from({ length: e }, (i, u) => e - 1 - u),
    Array.from({ length: e }, (i, u) => (c.length - 1) * e + u)
  ];
  for (let i = 0; i < c.length - 1; i++)
    for (let u = 0; u < e; u++)
      b.push([i * e + u, i * e + (u + 1) % e, (i + 1) * e + (u + 1) % e, (i + 1) * e + u]);
  h.add(d, b, !0);
}
function Q(h, n, f, e, l = [0, 0, 1], m = 24) {
  const c = new v.Vector3(...l).normalize(), d = Math.abs(c.x) < 0.8 ? new v.Vector3(1, 0, 0) : new v.Vector3(0, 1, 0), b = new v.Vector3().crossVectors(c, d).normalize(), i = new v.Vector3().crossVectors(c, b).normalize(), u = new v.Vector3(...n), g = Array.from({ length: m + 1 }, (p, w) => {
    const z = J * w / m, A = u.clone().addScaledVector(b, f * Math.cos(z)).addScaledVector(i, f * Math.sin(z));
    return [A.x, A.y, A.z];
  });
  for (let p = 0; p < g.length - 1; p++) h.beam(g[p], g[p + 1], e, 6);
}
function yt(h, n, f, e) {
  const l = new v.Vector3(...n), m = new v.Vector3(...f).normalize(), c = l.clone().addScaledVector(m, -0.085), d = l.clone().addScaledVector(m, 0.085);
  h.beam([c.x, c.y, c.z], [d.x, d.y, d.z], e, 24);
  const b = Math.abs(m.z) < 0.8 ? new v.Vector3(0, 0, 1) : new v.Vector3(1, 0, 0), i = new v.Vector3().crossVectors(m, b).normalize(), u = new v.Vector3().crossVectors(m, i).normalize();
  for (let g = 0; g < 8; g++) {
    const p = J * g / 8, w = l.clone().addScaledVector(i, e * 0.81 * Math.cos(p)).addScaledVector(u, e * 0.81 * Math.sin(p)), z = w.clone().addScaledVector(m, -0.12), A = w.clone().addScaledVector(m, 0.12);
    h.beam([z.x, z.y, z.z], [A.x, A.y, A.z], 0.045, 6);
  }
}
function Ct(h, n, f, e, l, m, c = 0.55, d = !0) {
  for (const i of [e - c / 2, e + c / 2]) h.beam([f, i, l], [f, i, m], 0.04, 6);
  const b = Math.floor((m - l) / 0.3);
  for (let i = 0; i <= b; i++) h.beam([f, e - c / 2, l + i * 0.3], [f, e + c / 2, l + i * 0.3], 0.025, 6);
  if (d) {
    const i = Math.max(0, Math.floor((m - l - 2.4) / 1.35));
    for (let u = 0; u < i; u++) Q(n, [f + 0.22, e, l + 2.4 + u * 1.35], 0.42, 0.024, [0, 0, 1], 16);
    for (const u of [-Math.PI / 2, 0, Math.PI / 2])
      n.beam([f + 0.22 + 0.42 * Math.cos(u), e + 0.42 * Math.sin(u), l + 2.4], [f + 0.22 + 0.42 * Math.cos(u), e + 0.42 * Math.sin(u), m], 0.021);
  }
}
function Ot(h, n, f, e, l = 1.1) {
  const m = new v.Vector3(...f), c = new v.Vector3(...e), d = new v.Vector3(c.x - m.x, c.y - m.y, 0).normalize(), b = new v.Vector3(-d.y, d.x, 0), i = Math.max(2, Math.ceil(Math.abs(c.z - m.z) / 0.22));
  for (const u of [-1, 1]) {
    const g = m.clone().addScaledVector(b, l / 2 * u), p = c.clone().addScaledVector(b, l / 2 * u);
    h.beam([g.x, g.y, g.z], [p.x, p.y, p.z], 0.08, 4), n.rail([[g.x, g.y, g.z], [p.x, p.y, p.z]], 1.02, 1.7, 0.028);
  }
  for (let u = 0; u <= i; u++) {
    const g = m.clone().lerp(c, u / i), p = [];
    for (const w of [0, 0.04])
      for (const [z, A] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const N = g.clone().addScaledVector(b, l / 2 * z).addScaledVector(d, 0.14 * A);
        p.push([N.x, N.y, N.z + w]);
      }
    h.add(p, [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]);
  }
}
const Oe = [[-149.5, 3, 5, 14.2, 18.5, 15.4], [-145, 1.4, 6, 15.8, 20.1, 15.35], [-139, -0.6, 8.5, 17.6, 21.4, 15.3], [-133, -3.8, 11, 19.2, 22.3, 15.2], [-125, -7.2, 13.5, 20.8, 22.9, 15.05], [-112, -10.4, 16.2, 22.2, 23.2, 14.85], [-92, -11.5, 18.1, 23.2, 23.2, 14.75], [-62, -11.5, 18.3, 23.2, 23.2, 14.75], [0, -11.5, 18.3, 23.2, 23.2, 14.75], [52, -11.5, 18.1, 23.2, 23.2, 14.75], [78, -11.5, 17.3, 22.6, 23, 14.85], [96, -11.5, 14.2, 20.8, 22.15, 15.2], [112, -11.3, 9.2, 17, 19.8, 15.8], [126, -10.6, 4.4, 11.6, 15.6, 16.4], [137, -9.1, 1.5, 5.8, 10.3, 16.9], [145, -7.8, 0.3, 1.8, 4.5, 17.2], [149.5, -7.3, 0, 0, 0, 17.4]], je = 4.5, Be = { keel_x: 133.2, dwl_x: 149, deck_x: 149.5, transition_start_x: 125 }, $e = { center: [139, 0, -7.25], radii: [8.8, 2.65, 2.85] }, qe = { y: 8.4, depth: 3.8, width: 2.5, start_x: -112, peak_x: -126, end_x: -138 }, Ue = { lod0: [300, 40] }, Le = {
  controls: Oe,
  bilge_radius_z: je,
  stem: Be,
  bulb: $e,
  twin_skeg: qe,
  sampling: Ue
}, nt = Le, ot = St.loa, wt = nt.controls, lt = [1, 2, 3, 4, 5].map((h) => Zt(wt.map((n) => n[0]), wt.map((n) => n[h]))), Ht = (h) => lt[3](h), O = (h) => lt[4](h);
function K(h, n, f = 1) {
  let e = -ot / 2 + ot * h;
  const l = lt[0](e), m = lt[1](e), c = lt[2](e), d = lt[3](e), b = lt[4](e), i = l + Math.min(nt.bilge_radius_z, b - l - 1);
  let u = 0, g = 0;
  if (n <= 0.23)
    u = m * n / 0.23, g = l;
  else if (n <= 0.5) {
    const A = (n - 0.23) / 0.27 * Math.PI / 2;
    u = m + (c - m) * Math.sin(A), g = l + Math.min(nt.bilge_radius_z, b - l - 1) * (1 - Math.cos(A));
  } else if (n <= 0.7) {
    const A = (n - 0.5) / 0.2;
    u = c, g = i + (Math.max(0, i) - i) * A;
  } else {
    const A = (n - 0.7) / 0.3;
    u = c + (d - c) * pt(A), g = Math.max(0, i) + (b - Math.max(0, i)) * A;
  }
  const p = nt.twin_skeg, w = pt((p.start_x - e) / (p.start_x - p.peak_x)) * pt((e - p.end_x) / (p.peak_x - p.end_x));
  if (n < 0.5) {
    const A = Math.exp(-(((u - p.y) / p.width) ** 2)) + Math.exp(-(((u + p.y) / p.width) ** 2));
    g -= p.depth * w * A * (1 - pt((n - 0.23) / 0.27));
  }
  const z = nt.stem;
  if (e > z.transition_start_x) {
    const A = g < 0 ? z.keel_x + (z.dwl_x - z.keel_x) * pt((g + St.draft) / St.draft) : z.dwl_x + (z.deck_x - z.dwl_x) * Math.min(1, g / wt[wt.length - 1][5]);
    e -= (ot / 2 - A) * pt((e - z.transition_start_x) / (ot / 2 - z.transition_start_x));
  }
  return [e, f * u, g];
}
function bt(h, n, f) {
  let e = (h + ot / 2) / ot, l = [h, 0, n];
  for (let m = 0; m < 5; m++) {
    let c = K(e, 0.5)[2] > n ? 0 : 0.5, d = 1;
    for (let b = 0; b < 26; b++) {
      const i = (c + d) * 0.5;
      K(e, i)[2] < n ? c = i : d = i;
    }
    l = K(e, (c + d) * 0.5), e = Math.max(0, Math.min(1, e + (h - l[0]) / ot));
  }
  return [h, f * (l[1] + 0.026), n];
}
function Ie(h, n) {
  let e = [...h], l = [...n];
  const m = (d, b) => Math.hypot(d[0] - b[0], d[1] - b[1], d[2] - b[2]), c = (d, b, i) => [d[0] + (b[0] - d[0]) * i, d[1] + (b[1] - d[1]) * i, d[2] + (b[2] - d[2]) * i];
  for (let d = 0; d < 4; d++) {
    const b = /* @__PURE__ */ new Set(), i = /* @__PURE__ */ new Set(), u = [.../* @__PURE__ */ new Set([...l, ...l.slice(0, -1).map((p, w) => (p + l[w + 1]) / 2)])].sort((p, w) => p - w), g = [.../* @__PURE__ */ new Set([...e, ...e.slice(0, -1).map((p, w) => (p + e[w + 1]) / 2)])].sort((p, w) => p - w);
    for (let p = 0; p < e.length - 1; p++) {
      const w = e[p], z = e[p + 1];
      for (const A of u) {
        const N = K(w, A), o = K(z, A);
        let a = !1;
        for (const s of [0.25, 0.5, 0.75])
          if (m(K(w + (z - w) * s, A), c(N, o, s)) > 0.022) {
            b.add((w + z) / 2), a = !0;
            break;
          }
        if (a) break;
      }
    }
    for (let p = 0; p < l.length - 1; p++) {
      const w = l[p], z = l[p + 1];
      for (const A of g) {
        const N = K(A, w), o = K(A, z);
        let a = !1;
        for (const s of [0.25, 0.5, 0.75])
          if (m(K(A, w + (z - w) * s), c(N, o, s)) > 0.022) {
            i.add((w + z) / 2), a = !0;
            break;
          }
        if (a) break;
      }
    }
    if (!b.size && !i.size) break;
    e = [.../* @__PURE__ */ new Set([...e, ...b])].sort((p, w) => p - w), l = [.../* @__PURE__ */ new Set([...l, ...i])].sort((p, w) => p - w);
  }
  return { us: e, vs: l };
}
function Je(h) {
  const [n, f] = nt.sampling.lod0, e = [.../* @__PURE__ */ new Set([...Array.from({ length: n + 1 }, (D, F) => F / n), ...wt.map((D) => (D[0] + ot / 2) / ot)])].sort((D, F) => D - F), l = [.../* @__PURE__ */ new Set([...Array.from({ length: f + 1 }, (D, F) => F / f), 0.23, 0.5, 0.7])].sort((D, F) => D - F), { us: m, vs: c } = Ie(e, l), d = c.length, b = 2 * d - 1, i = [], u = [];
  for (const D of m) {
    for (const F of c) i.push(K(D, F, 1));
    for (let F = c.length - 1; F >= 1; F--) i.push(K(D, c[F], -1));
  }
  for (let D = 0; D < m.length - 1; D++)
    for (let F = 0; F < b; F++) {
      const et = D * b + F, st = D * b + (F + 1) % b, ft = (D + 1) * b + (F + 1) % b, dt = (D + 1) * b + F;
      F === d - 1 ? u.push([et, st, ft, dt]) : F < d - 1 ? u.push([et, st, ft], [et, ft, dt]) : u.push([et, st, dt], [st, ft, dt]);
    }
  u.push(Array.from({ length: b }, (D, F) => b - 1 - F)), u.push(Array.from({ length: b }, (D, F) => (m.length - 1) * b + F));
  const g = Pt(i, u, { smooth: !0 }), p = new T(h, "bulb-tmp", "antifouling", "hull");
  p.sphere(nt.bulb.center, nt.bulb.radii, 48, 24);
  const w = Pt(p.v, p.f, { smooth: !0 }), z = Yt(g, w, "union");
  g.dispose(), w.dispose();
  const A = Xt(z, 0);
  z.dispose();
  const N = A.getAttribute("position"), o = N.count / 3, a = [], s = [], t = [], r = [], y = [], M = [], _ = new v.Vector3(), R = new v.Vector3(), V = new v.Vector3(), P = new v.Vector3(), C = new v.Vector3(), H = new v.Vector3(), G = [[1, 2], [0, 2], [0, 1]], E = Mt("hull"), j = Mt("antifouling"), U = Mt("deck");
  for (let D = 0; D < o; D++) {
    _.fromBufferAttribute(N, D * 3), R.fromBufferAttribute(N, D * 3 + 1), V.fromBufferAttribute(N, D * 3 + 2), C.subVectors(R, _), H.subVectors(V, _), P.crossVectors(C, H).normalize();
    const F = (_.z + R.z + V.z) / 3, et = P.z > 0.85 && F > 13.5, st = !et && F < -1e-5, ft = et ? t : st ? s : a, dt = et ? M : st ? y : r, Gt = et ? U : st ? j : E, ut = [Math.abs(P.x), Math.abs(P.y), Math.abs(P.z)], Bt = ut[0] >= ut[1] && ut[0] >= ut[2] ? 0 : ut[1] >= ut[2] ? 1 : 2, [$t, qt] = G[Bt];
    for (const ht of [_, R, V]) {
      ft.push(ht.x, ht.y, ht.z);
      const Ft = [ht.x, ht.y, ht.z];
      dt.push(Ft[$t] / Gt[0], Ft[qt] / Gt[1]);
    }
  }
  A.dispose();
  const $ = new Float32Array(a.length + s.length);
  $.set(a, 0), $.set(s, a.length);
  const tt = new Float32Array(r.length + y.length);
  tt.set(r, 0), tt.set(y, r.length);
  const Y = new v.BufferGeometry();
  Y.setAttribute("position", new v.BufferAttribute($, 3)), Y.setAttribute("uv", new v.BufferAttribute(tt, 2));
  const x = re(Y, Math.PI * 0.99);
  Y.dispose();
  const S = new v.BufferGeometry();
  S.setAttribute("position", new v.Float32BufferAttribute(t, 3)), S.setAttribute("uv", new v.Float32BufferAttribute(M, 2)), S.computeVertexNormals();
  const k = x.getAttribute("position"), q = x.getAttribute("normal"), Z = x.getAttribute("uv"), I = S.getAttribute("position"), W = S.getAttribute("normal"), rt = S.getAttribute("uv"), X = new v.BufferGeometry(), at = new Float32Array((k.count + I.count) * 3), it = new Float32Array((k.count + I.count) * 3), ct = new Float32Array((k.count + I.count) * 2);
  at.set(k.array, 0), at.set(I.array, k.count * 3), it.set(q.array, 0), it.set(W.array, q.count * 3), ct.set(Z.array, 0), ct.set(rt.array, Z.count * 2), X.setAttribute("position", new v.BufferAttribute(at, 3)), X.setAttribute("normal", new v.BufferAttribute(it, 3)), X.setAttribute("uv", new v.BufferAttribute(ct, 2));
  const At = a.length / 3, Nt = s.length / 3, jt = I.count;
  X.addGroup(0, At, 0), X.addGroup(At, Nt, 1), X.addGroup(At + Nt, jt, 2), x.dispose(), S.dispose(), X.computeBoundingSphere();
  const _t = new v.Mesh(X, [h.mats.hull, h.mats.antifouling, h.mats.deck]);
  return _t.name = "Hull.shell", _t.castShadow = !0, _t.receiveShadow = !0, h.group("hull").add(_t), _t;
}
const Ke = [{ id: "Tank1", start_x: 60.59, end_x: 106, base_halfwidth: 19.1, roof_halfwidth: 11.4, rise: 9.4 }, { id: "Tank2", start_x: 9.09, end_x: 60.41, base_halfwidth: 20, roof_halfwidth: 12.4, rise: 9.4 }, { id: "Tank3", start_x: -42.41, end_x: 8.91, base_halfwidth: 20, roof_halfwidth: 12.4, rise: 9.4 }, { id: "Tank4", start_x: -93.5, end_x: -42.59, base_halfwidth: 20, roof_halfwidth: 12.4, rise: 9.4 }], Ze = 0.7, Ye = 0.16, Xe = 2.8, We = [0.2, 0.26, 0.22, 0.82], Qe = [70.5, 42.4, -37.1], to = { y: [-2.8, -1.5, -0.3, 1, 2.1], radii: [0.36, 0.28, 0.23, 0.22, 0.18], start_x: -73, end_x: 102, rise_above_roof: [0.65, 0.65, 0.65, 0.65, 0.65], support_pitch: 5.8, mast_bypass: { lateral_offset_m: 7, half_length_m: 8, plateau_half_length_m: 4 } }, eo = { x: 0, branch_x: [-5.4, -2.7, 0, 2.7, 5.4], pipe_radius: 0.34 }, oo = { x: -83, width: 13.4, length: 17, height: 4.4 }, so = [1.6, 1.1, -1], no = [43.8, 43.3, 43.4], ro = {
  trunks: Ke,
  side_sill_height: Ze,
  roof_camber: Ye,
  plate_pitch_m: Xe,
  dome_x_offsets: We,
  vent_mast_x: Qe,
  pipe_spine: to,
  manifold: eo,
  compressor_house: oo,
  vent_mast_y: so,
  vent_mast_top_z: no
}, B = ro, xt = [...B.vent_mast_x, Tt.foremast.x];
function L(h) {
  return O(h) + B.trunks[0].rise;
}
function Et(h, n, f, e) {
  const l = O(h);
  return [
    [h, -n, l + 0.08],
    [h, n, l + 0.08],
    [h, n, l + B.side_sill_height],
    [h, f, l + e],
    [h, 0, l + e + B.roof_camber],
    [h, -f, l + e],
    [h, -n, l + B.side_sill_height]
  ];
}
function ao(h) {
  const n = new T(h, "Cargo.roof-rails", "rail", "cargo"), f = new T(h, "Cargo.plate-seams", "seam", "cargo"), e = new T(h, "Cargo.end-stiffeners", "white", "cargo"), l = new T(h, "Cargo.access-stairs", "steel", "cargo"), m = [], c = new v.BoxGeometry(10.5, 4.6, 0.38);
  B.trunks.forEach((o, a) => {
    const s = o.start_x, t = o.end_x, r = o.base_halfwidth, y = o.roof_halfwidth, M = o.rise, _ = [...Et(s, r, y, M), ...Et(t, r, y, M)], R = 7, V = [Array.from({ length: R }, (x, S) => R - 1 - S), Array.from({ length: R }, (x, S) => R + S)];
    for (let x = 0; x < R; x++) V.push([x, (x + 1) % R, (x + 1) % R + R, x + R]);
    const P = V.map((x, S) => S === 5 || S === 6 ? 1 : 0);
    h.meshObject(`Cargo.${o.id}.trunk`, _, V, ["white", "deck"], "cargo", !1, P);
    for (const x of [-1, 1])
      n.rail([[s + 0.25, x * (y - 0.18), O(s + 0.25) + M + 0.06], [t - 0.25, x * (y - 0.18), O(t - 0.25) + M + 0.06]], 1.04, 2.3, 0.03);
    const C = B.plate_pitch_m, H = Math.floor((t - s) / C);
    for (let x = 1; x < H; x++) {
      const S = s + x * C;
      for (const k of [-1, 1]) f.beam([S, k * (r + 0.012), O(S) + 0.7], [S, k * (y + 9e-3), O(S) + M + 0.012], 0.013, 4);
    }
    for (const x of [-1, 1])
      for (const S of [0.38, 0.71]) {
        const k = x * (r + (y - r) * S), q = B.side_sill_height + (M - B.side_sill_height) * S;
        f.beam([s, k + x * 0.015, O(s) + q], [t, k + x * 0.015, O(t) + q], 0.012, 4);
      }
    if (a === 0 || a === 3) {
      const x = a === 0 ? t + 0.04 : s - 0.04;
      for (let S = -10; S <= 10; S += 2) e.beam([x, S, O(x) + 0.3], [x, S, O(x) + M - 0.18], 0.07, 4);
      Ot(l, n, [x + 0.25, 12.4, O(x) + 0.25], [x + 0.25, -3.2, O(x) + M + 0.1], 1.2);
    }
    const G = s + (t - s) * B.dome_x_offsets[a], E = L(G), j = new T(h, `Cargo.${o.id}.dome`, "white", "cargo");
    j.beam([G, 0, E], [G, 0, E + 1.4], 2.25, 40, !0), j.sphere([G, 0, E + 1.4], [2.25, 2.25, 0.38], 32, 10), j.finish(), Q(e, [G, 0, E + 1.48], 2.3, 0.035, [0, 0, 1], 40);
    const U = s + (t - s) * 0.28, $ = h.empty(`CARGO_TANK_${a + 1}_SLOSH_IND`, "cargo", [U, 0, E + 0.55]), tt = new v.MeshStandardMaterial({
      name: `lng.cargo_tank_${a + 1}_slosh`,
      color: 3718648,
      emissive: 165063,
      emissiveIntensity: 0.45,
      metalness: 0.15,
      roughness: 0.35
    }), Y = new v.Mesh(c, tt);
    Y.name = `CARGO_TANK_${a + 1}_SLOSH_BAR`, $.add(Y), m.push({ tankIndex: a, pivot: $, fillBar: Y, sloshMat: tt });
  });
  const d = new T(h, "Cargo.vent-masts", "white", "cargo"), b = new T(h, "Cargo.vent-cages", "rail", "cargo"), i = new T(h, "Cargo.vent-terminal-cowls", "steel", "cargo");
  B.vent_mast_x.forEach((o, a) => {
    const s = B.vent_mast_y[a], t = L(o), r = B.vent_mast_top_z[a] - t - 0.7;
    d.beam([o, s, t], [o, s, t + r], 0.34, 24);
    for (const y of [-0.6, 0.6]) d.beam([o - 0.7, s + y, t], [o, s, t + 4], 0.1, 8);
    d.box([o, s, t + r - 0.8], [2.1, 2.1, 0.15]), b.rail([[o - 1, s - 1, t + r - 0.7], [o + 1, s - 1, t + r - 0.7], [o + 1, s + 1, t + r - 0.7], [o - 1, s + 1, t + r - 0.7], [o - 1, s - 1, t + r - 0.7]], 1, 1.5, 0.03), Ct(d, b, o + 0.48, s, t + 0.1, t + r - 0.65, 0.55, !0);
    for (const y of [-0.55, 0, 0.55]) i.beam([o, s + y, t + r - 0.7], [o, s + y, t + r + 0.7], 0.17, 12);
  }), d.finish(), b.finish(), i.finish();
  const u = B.compressor_house, g = u.x, p = L(g), w = u.width, z = u.length, A = u.height;
  h.box("Cargo.compressor-room", [g, 0, p + A / 2], [z, w, A], "white", "cargo", 0.06), h.box("Cargo.compressor-roof", [g, 0, p + A + 0.1], [z + 0.6, w + 0.6, 0.2], "deck", "cargo"), n.rail([[g - z / 2, -w / 2, p + A + 0.22], [g + z / 2, -w / 2, p + A + 0.22], [g + z / 2, w / 2, p + A + 0.22], [g - z / 2, w / 2, p + A + 0.22]], 1.05, 2.1, 0.03);
  const N = new T(h, "Cargo.compressor-louvers", "dark", "cargo");
  for (const o of [-1, 1])
    for (const a of [g - 5, g, g + 5]) {
      N.box([a, o * (w / 2 + 0.025), p + 2.6], [2.9, 0.05, 1.6]);
      for (let s = 0; s < 7; s++) e.box([a, o * (w / 2 + 0.07), p + 1.9 + s * 0.22], [2.9, 0.12, 0.055]);
    }
  return N.finish(), n.finish(), f.finish(), e.finish(), l.finish(), m;
}
function vt(h) {
  const n = B.pipe_spine.mast_bypass, f = n.half_length_m, e = n.plateau_half_length_m;
  let l = 0;
  for (const m of xt) {
    const c = Math.max(0, Math.min(1, (f - Math.abs(h - m)) / (f - e))), d = c * c * (3 - 2 * c);
    d > l && (l = d);
  }
  return n.lateral_offset_m * l;
}
function io(h) {
  const n = new T(h, "Piping.insulated-main-lines", "pipe", "piping"), f = new T(h, "Piping.flanges-and-bolts", "steel", "piping"), e = new T(h, "Piping.support-shoes", "white", "piping"), l = new T(h, "Piping.valve-handwheels", "red", "piping"), m = new T(h, "Piping.service-rails", "rail", "piping"), c = new T(h, "Piping.grating-supports", "steel", "piping"), d = new T(h, "Piping.valve-bodies", "machine", "piping"), b = 16, i = B.pipe_spine, u = i.start_x, g = i.end_x, p = Math.ceil((g - u) / i.support_pitch), w = i.mast_bypass;
  for (let a = 0; a < i.y.length; a++) {
    const s = i.y[a], t = i.rise_above_roof[a], r = i.radii[a], y = /* @__PURE__ */ new Set([u, g]);
    for (const _ of xt)
      for (const R of [-8, -4, 0, w.plateau_half_length_m, w.half_length_m])
        u < _ + R && _ + R < g && y.add(_ + R);
    const M = [...y].sort((_, R) => _ - R).map((_) => [_, s + vt(_), L(_) + t + a * 0.02]);
    mt(n, M, r, b, 0.85);
    for (let _ = Math.ceil(u + 3); _ < Math.floor(g - 1); _ += 12)
      xt.some((R) => w.plateau_half_length_m - 0.8 < Math.abs(_ - R) && Math.abs(_ - R) < w.half_length_m + 0.8) || yt(f, [_, s + vt(_), L(_) + t + a * 0.02], [1, 0, 0], r * 1.5);
  }
  for (let a = 0; a <= p; a++) {
    const s = u + (g - u) * a / p, t = L(s), r = vt(s);
    e.box([s, r, t + 0.17], [0.18, 8.4, 0.3]);
    for (const y of [-3.8, 3.8]) e.box([s, y + r, t + 0.05], [0.55, 0.55, 0.1]);
    for (const y of i.y) e.box([s, y + r, t + 0.42], [0.28, 0.25, 0.4]);
  }
  for (let a = 0; a < p; a++) {
    const s = u + (g - u) * (a + 0.5) / p, t = L(s) + 0.26;
    c.box([s, -6.6, t], [(g - u) / p, 1.25, 0.1]);
    for (let r = 0; r < 12; r++) e.box([s - (g - u) / p / 2 + r * (g - u) / p / 12, -6.6, t + 0.075], [0.035, 1.24, 0.05]);
  }
  m.rail([u, -45, 10, 60, g].map((a) => [a, -7.25, L(a) + 0.32]), 1.05, 2.3, 0.029);
  const z = B.manifold, A = z.x, N = L(A), o = O(A);
  for (const [a, s] of [[1, "port"], [-1, "starboard"]]) {
    const t = a * 21;
    c.box([A, t, o + 0.34], [17.5, 3.15, 0.25]), e.box([A, t, o + 0.1], [18, 3.4, 0.15]), m.rail([[A - 8.6, t - a * 1.5, o + 0.5], [A - 8.6, t + a * 1.5, o + 0.5], [A + 8.6, t + a * 1.5, o + 0.5], [A + 8.6, t - a * 1.5, o + 0.5]], 1.05, 2, 0.035), z.branch_x.forEach((r, y) => {
      const M = A + r, _ = y !== 2 ? z.pipe_radius : 0.28, R = [[M, i.y[y], N + 0.65], [M, i.y[y], N + 2.1], [M, a * 11.8, N + 2.1], [M, a * 20.7, o + 2.25], [M, a * 21.8, o + 2.25]];
      mt(n, R, _, b, 1), yt(f, R[R.length - 1], [0, a, 0], _ * 1.6), yt(f, [M, a * 11, N + 2.1], [0, a, 0], _ * 1.42), d.sphere([M, t, o + 2.25], [0.55, 0.48, 0.48], 20, 10), d.beam([M, t, o + 2.25], [M, t, o + 3.12], 0.11, b), Q(l, [M, t, o + 3.22], 0.38, 0.04, [0, 0, 1], 24);
      for (const V of [0, Math.PI / 2])
        l.beam([M - 0.36 * Math.cos(V), t - 0.36 * Math.sin(V), o + 3.22], [M + 0.36 * Math.cos(V), t + 0.36 * Math.sin(V), o + 3.22], 0.025, 6);
      e.box([M, a * 17, o + 0.6], [0.6, 0.6, 1.2]), e.beam([M, a * 17, o + 0.6], [M, a * 17, o + 6], 0.09, 8);
    }), h.box(`Piping.ESD.${s}`, [A + 9.4, a * 20.9, o + 1.2], [0.6, 0.8, 1.8], "yellow", "piping");
    for (const r of [A - 8, A + 8]) e.beam([r, t, o + 0.5], [r, t, o + 1.3], 0.14, 8);
  }
  B.trunks.forEach((a, s) => {
    const t = a.start_x + (a.end_x - a.start_x) * B.dome_x_offsets[s], r = L(t);
    let y = xt[0];
    for (const _ of xt) Math.abs(_ - t) < Math.abs(y - t) && (y = _);
    const M = 0 < y - t && y - t < 4.5 ? -1 : 1;
    for (const _ of [-1.2, 0, 1.2])
      mt(n, [[t + M * 0.3, _, r + 1.55], [t + M * 3.1, _, r + 1.55], [t + M * 3.1, _, r + 0.7]], 0.18, b, 0.5), yt(f, [t + M * 2.5, _, r + 1.55], [M, 0, 0], 0.29), d.beam([t + M * 2.3, _, r + 1.55], [t + M * 2.3, _, r + 2.05], 0.08, 8), Q(l, [t + M * 2.3, _, r + 2.1], 0.23, 0.026, [0, 0, 1], 16);
    e.box([t - 3.3, 3, r + 1.1], [1.3, 0.7, 2.2]);
  });
  for (const a of [-1, 1]) {
    const s = a * 9.4;
    mt(n, [-92, -45, 0, 55, 102].map((t) => [t, s, L(t) + 0.24]), 0.07, 8, 0.3);
    for (let t = -89; t < 103; t += 7)
      e.box([t, s, L(t) + 0.09], [0.23, 0.32, 0.18]), mt(n, [[t, s, L(t) + 0.24], [t, s, L(t) + 0.65], [t, s + a * 0.3, L(t) + 0.65]], 0.034, 6, 0.12);
  }
  for (let a = -88; a < 98; a += 11) {
    const s = L(a);
    d.box([a, 6.6, s + 0.4], [0.4, 0.28, 0.65]), mt(n, [[a, 6.6, s + 0.4], [a, 5.5, s + 0.4], [a, 5.5, s + 0.12]], 0.035, 6, 0.18);
  }
  n.finish(!0), [f, e, l, m, c, d].forEach((a) => a.finish());
}
function co(h, n, f, e, l) {
  const m = Dt(1024, 160, (i, u, g) => {
    i.clearRect(0, 0, u, g), i.fillStyle = "#05080a", i.textAlign = "center", i.textBaseline = "middle", i.font = '700 84px "Arial","Helvetica Neue",sans-serif', i.fillText(f, u / 2, g / 2);
  }), c = new v.MeshStandardMaterial({
    name: `${n}.mat`,
    color: 16777215,
    transparent: !0,
    alphaTest: 0.2,
    roughness: 0.5,
    polygonOffset: !0,
    polygonOffsetFactor: -2,
    side: v.DoubleSide,
    ...m ? { map: m } : { opacity: 0 }
  }), d = new v.PlaneGeometry(f.length * l * 0.68, l * 1.45), b = new v.Mesh(d, c);
  b.name = n, b.position.set(e[0], e[1], e[2]), b.quaternion.setFromRotationMatrix(new v.Matrix4().set(0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1)), h.group("superstructure").add(b);
}
function lo(h) {
  const n = St, f = n.house_x, e = n.house_length, l = n.house_width, m = O(f), c = n.deck_height, d = n.house_floors, b = m + d * c, i = new T(h, "House.structure", "white", "superstructure"), u = new T(h, "House.deck-overhangs", "white", "superstructure"), g = new T(h, "House.external-decks", "deck", "superstructure"), p = new T(h, "House.windows", "glass", "superstructure"), w = new T(h, "House.window-frames", "white", "superstructure"), z = new T(h, "House.rails", "rail", "superstructure"), A = new T(h, "House.doors-and-louvers", "dark", "superstructure"), N = new T(h, "House.open-stairs", "steel", "superstructure");
  for (let x = 0; x < d; x++) {
    const S = m + x * c, k = l - (x >= 3 ? 1 : 0), q = e - (x >= 3 ? 1 : 0);
    x === 0 ? i.box([f, 0, S + c / 2 - 0.15], [q, k, c + 0.3]) : (i.box([f, 0, S + c / 2], [q, k, c]), u.box([f, 0, S + 0.08], [q + 2.6, k + 2.4, 0.2]), g.box([f, 0, S + 0.23], [q + 2.5, k + 2.3, 0.1]));
    for (const Z of [-1, 1]) {
      const I = Z * (k / 2 + 0.055);
      for (let it = 0; it < 9; it++) {
        const ct = f - q / 2 + 2 + it * (q - 4) / 8;
        w.box([ct, I, S + 2], [1.17, 0.1, 1.12]), p.box([ct, I + Z * 0.06, S + 2], [1, 0.04, 0.94]), w.box([ct, I + Z * 0.09, S + 2], [0.045, 0.06, 0.94]);
      }
      z.rail([[f - q / 2 - 1, Z * (k / 2 + 1), S + 0.26], [f + q / 2 + 1, Z * (k / 2 + 1), S + 0.26]], 1.05, 2, 0.029), A.box([f + q / 2 - 2, I, S + 1.17], [0.9, 0.06, 2.1]), w.box([f + q / 2 - 2.32, I + Z * 0.1, S + 1.2], [0.035, 0.06, 0.3]);
      const W = f - q / 2 - 0.7, rt = Z * (k / 2 + 2.05);
      let X = [W, rt, S + 0.28], at = [W + 5.2, rt, S + c + 0.28];
      x % 2 === 1 && (X = [W + 5.2, rt, S + 0.28], at = [W, rt, S + c + 0.28]), Ot(N, z, X, at, 1.15), u.box([at[0], rt, S + c + 0.1], [1.8, 1.7, 0.2]);
    }
    for (const Z of [-1, 1]) {
      const I = f + Z * (q / 2 + 0.03);
      for (let W = -10; W <= 10; W += 3) p.box([I, W, S + 2], [0.05, 1.12, 1]);
    }
  }
  const o = n.bridge_width, a = e - 1, s = n.bridge_height, t = f + a / 2, r = f - a / 2, y = [[r, -o / 2], [t - 2, -o / 2], [t, -o / 2 + 3], [t, o / 2 - 3], [t - 2, o / 2], [r, o / 2]], M = [...y.map(([x, S]) => [x, S, b]), ...y.map(([x, S]) => [x, S, b + s])], _ = y.length, R = [Array.from({ length: _ }, (x, S) => _ - 1 - S), Array.from({ length: _ }, (x, S) => _ + S)];
  for (let x = 0; x < _; x++) R.push([x, (x + 1) % _, (x + 1) % _ + _, x + _]);
  h.meshObject("House.bridge-envelope", M, R, "white", "superstructure", !1), u.box([f, 0, b + 0.09], [a + 1, n.bridge_wingspan, 0.26]), g.box([f, 0, b + 0.29], [a + 0.8, n.bridge_wingspan - 0.3, 0.14]);
  for (let x = 0; x < 14; x++) {
    const S = -10 + x * 1.6;
    p.box([t + 0.035, S, b + 2.2], [0.06, 1.4, 1.38]), w.box([t + 0.13, S, b + 1.45], [0.2, 1.6, 0.1]);
  }
  for (const x of [-1, 1]) {
    for (let k = 0; k < 11; k++) p.box([r + 1.6 + k * 1.85, x * (o / 2 + 0.04), b + 2.15], [1.55, 0.06, 1.35]);
    const S = x * (n.bridge_wingspan / 2 - 2);
    i.box([t - 4.5, S, b + 1.3], [7.3, 3.7, 2.4]), p.box([t - 0.81, S, b + 1.7], [0.05, 3, 1.2]), p.box([t - 4.5, x * (n.bridge_wingspan / 2 - 0.12), b + 1.7], [6.4, 0.05, 1.2]), u.box([t - 4.5, S, b + 2.55], [7.8, 4.2, 0.23]), z.rail([[r - 0.2, x * (n.bridge_wingspan / 2 - 0.12), b + 0.4], [t - 8.4, x * (n.bridge_wingspan / 2 - 0.12), b + 0.4]], 1.05, 2, 0.03), i.beam([f, x * (l / 2 - 1), b - 4.5], [f + 2, x * (n.bridge_wingspan / 2 - 1), b - 0.05], 0.22, 6);
  }
  const V = b + s;
  u.box([f, 0, V + 0.12], [a + 1.2, o + 1.2, 0.24]), g.box([f, 0, V + 0.3], [a + 1, o + 1, 0.12]), z.rail([[r, -o / 2, V + 0.4], [t, -o / 2, V + 0.4], [t, o / 2, V + 0.4], [r, o / 2, V + 0.4], [r, -o / 2, V + 0.4]], 1.05, 2.2, 0.028);
  const P = n.funnel_x, C = n.funnel_base_z, H = n.funnel_height, G = O(P);
  h.box("Funnel.engine-casing", [P, 0, (G + C) / 2], [8.4, 9.4, C - G], "white", "superstructure", 0.05), h.box("Funnel.housing", [P, 0, C + (H - 0.5) / 2], [8.4, 9.4, H - 0.5], "white", "superstructure", 0.18), h.box("Funnel.red-cap", [P, 0, C + H - 0.9], [8.5, 9.5, 1.9], "red", "superstructure", 0.15);
  const E = new T(h, "Funnel.exhausts", "dark", "superstructure");
  for (const [x, S] of [[P - 2, -2], [P - 2, 2], [P + 1.6, -2], [P + 1.6, 2]]) E.beam([x, S, C + H], [x, S, C + H + 2], 0.55, 20);
  for (const x of [-1, 1]) {
    A.box([P, x * 4.75, C + 5.4], [6.4, 0.08, 4.1]);
    for (let S = 0; S < 16; S++) w.box([P, x * 4.84, C + 3.5 + S * 0.25], [6.4, 0.15, 0.075]);
    z.rail([[P - 4.5, x * 5.1, C + 2.2], [P + 4.5, x * 5.1, C + 2.2]], 1, 2, 0.03), u.box([P, x * 5.15, C + 2.1], [9.4, 1.4, 0.18]);
  }
  const j = new T(h, "Navigation.main-mast", "white", "superstructure"), U = new T(h, "Navigation.aerials", "dark", "superstructure"), $ = f + 3, tt = V + 12.3;
  j.beam([$, 0, V], [$, 0, tt], 0.23, 16);
  for (const x of [-2.2, 2.2]) j.beam([$ - 2, x, V], [$, 0, V + 5], 0.12, 10);
  for (const [x, S] of [[7.3, 8.2], [10.4, 5.4]]) j.beam([$, -S / 2, V + x], [$, S / 2, V + x], 0.1, 12);
  const Y = new T(h, "Navigation.satellite-domes", "white", "superstructure");
  for (const x of [-5.5, 5.5])
    j.beam([f - 4, x, V], [f - 4, x, V + 2], 0.18, 12), Y.sphere([f - 4, x, V + 2.55], [1.05, 1.05, 1.2], 40, 24);
  Y.finish(!0);
  for (let x = 0; x < 7; x++) {
    const S = -9.2 + x * 3.2;
    U.beam([t + 0.11, S, b + 1.56], [t + 0.11, S + 0.42, b + 2.6], 0.018, 6);
  }
  for (const x of [-1, 1]) {
    const S = x * (n.bridge_wingspan / 2 - 2);
    A.box([t - 3.3, S, b + 1], [1.2, 0.8, 0.85]), p.box([t - 3.1, S, b + 1.5], [0.8, 0.55, 0.08]);
  }
  for (const [x, S] of [[f + 6, -8], [f + 6, 8], [f - 5, 0]]) U.beam([x, S, V], [x, S, V + 4.5], 0.035, 8);
  Ct(j, z, $ + 0.33, 0, V, tt, 0.45, !1);
  for (const [x, S, k] of [[f + 1, -4, V + 3.4], [f + 1, 4, V + 4.6]])
    j.beam([x, S, V], [x, S, k], 0.13, 12), j.box([x, S, k], [3.4, 0.32, 0.18]);
  co(h, "House.front-name", "GREENERGY OCEAN", [t + 0.12, 0, b + 0.72], 0.6), [i, u, g, p, w, z, A, N, E, j, U].forEach((x) => x.finish());
}
const gt = Tt;
function fo(h) {
  const n = '"STHeiti Light","STHeiti","PingFang SC","Arial Unicode MS",sans-serif', f = '"Arial","Helvetica Neue",sans-serif', e = h.group("equipment");
  for (const d of [-1, 1]) {
    e.add(
      zt(
        `Hull.identity.${d}`,
        d,
        111.5,
        12.7,
        28,
        5.2,
        [
          { text: "绿能瀛", yFrac: 0.25, sizePx: 1.8, font: n, color: "#e6ebe0" },
          { text: "GREENERGY OCEAN", yFrac: 0.75, sizePx: 1.45, font: f, weight: "700", color: "#e6ebe0" }
        ],
        (u, g) => bt(u, g, d)[1] * d - 0.015,
        0.03,
        28,
        8
      )
    );
    for (const u of [-65, 25, 99]) {
      e.add(
        zt(
          `Hull.tug.${d}.${u}`,
          d,
          u,
          3.1,
          2.2,
          1,
          [{ text: "TUG", yFrac: 0.5, sizePx: 0.55, font: f, weight: "700", color: "#e6ebe0" }],
          (p, w) => bt(p, w, d)[1] * d,
          0.025,
          6,
          3
        )
      );
      const g = new T(h, `Hull.tug-brackets.${d}.${u}`, "marking", "equipment");
      for (const p of [u - 0.95, u + 0.95]) {
        const w = bt(p, 3.1, d);
        g.beam([w[0], w[1], 2.7], [w[0], w[1], 3.5], 0.023, 4);
      }
      g.finish();
    }
    for (const u of [140, -120])
      e.add(
        zt(
          `Hull.draft.${d}.${u}`,
          d,
          u,
          -0.5,
          1.2,
          2.5,
          [0, 1, 2, 3, 4, 5].map((g) => ({
            text: String(15 - g),
            yFrac: 0.1 + g * 0.16,
            sizePx: 0.28,
            font: f,
            weight: "700",
            color: "#e6ebe0"
          })),
          (g, p) => bt(g, p, d)[1] * d - 0.026,
          0.028,
          6,
          12
        )
      );
    const b = bt(0, 1, d), i = new T(h, `Hull.loadline.${d}`, "marking", "equipment");
    Q(i, b, 0.34, 0.035, [0, d, 0], 24), i.beam([-1.1, b[1], 1], [1.1, b[1], 1], 0.035, 4), i.finish();
  }
  const l = Dt(1024, 280, (d, b, i) => {
    d.clearRect(0, 0, b, i), d.fillStyle = "#e6ebe0", d.textAlign = "center", d.textBaseline = "middle", d.font = `700 82px ${f}`, d.fillText("GREENERGY OCEAN", b / 2, 82), d.font = `600 50px ${f}`, d.fillText("SINGAPORE", b / 2, 200);
  }), m = new v.MeshStandardMaterial({
    name: "Hull.transom-name.mat",
    color: 16777215,
    transparent: !0,
    alphaTest: 0.2,
    roughness: 0.5,
    polygonOffset: !0,
    polygonOffsetFactor: -2,
    side: v.DoubleSide,
    ...l ? { map: l } : { opacity: 0 }
  }), c = new v.Mesh(new v.PlaneGeometry(17.5, 4.8), m);
  c.name = "Hull.transom-name", c.position.set(-149.55, 0, 11.85), c.quaternion.setFromRotationMatrix(new v.Matrix4().set(0, 0, -1, 0, -1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1)), e.add(c);
}
function uo(h) {
  const n = new T(h, "Deck.perimeter-rails", "rail", "equipment"), f = new T(h, "Deck.safety-stripes", "yellow", "equipment"), e = new T(h, "Deck.steel-equipment", "steel", "equipment"), l = new T(h, "Deck.mooring-machines", "machine", "equipment"), m = new T(h, "Deck.ropes-and-recesses", "dark", "equipment"), c = new T(h, "Deck.white-equipment", "white", "equipment"), d = new T(h, "Deck.mooring-cable", "rope", "equipment"), b = new T(h, "Deck.fire-stations", "red", "equipment");
  for (const o of [-1, 1]) {
    const a = [];
    for (let s = 2; s < 176; s++) {
      const t = K(s / 180, 1, o);
      t[0] < 138 && a.push([t[0], t[1] - o * 0.18, t[2] + 0.09]);
    }
    n.rail(a, 1.05, 2.6, 0.03);
    for (let s = 0; s < a.length - 1; s++) {
      const t = a[s], r = a[s + 1];
      f.beam([t[0], t[1] - o * 0.45, t[2]], [r[0], r[1] - o * 0.45, r[2]], 0.028, 4);
    }
  }
  for (const [o, a] of gt.mooring.winches) {
    const s = O(o);
    e.box([o, a, s + 0.22], [4.6, 3.8, 0.4]);
    for (const t of [o - 1.3, o + 1.3])
      l.box([t, a, s + 0.85], [0.35, 2.2, 1.5]), l.beam([t - 0.13, a, s + 1.55], [t + 0.13, a, s + 1.55], 1.03, 24);
    m.beam([o - 1.14, a, s + 1.55], [o + 1.14, a, s + 1.55], 0.75, 24), l.box([o + 2.2, a, s + 0.95], [1.25, 1.65, 1.3]), l.beam([o + 2.2, a - 0.6, s + 1.2], [o + 2.2, a + 0.6, s + 1.2], 0.55, 16);
    for (let t = 0; t < 19; t++) Q(d, [o - 1.1 + t * 0.12, a, s + 1.55], 0.77, 0.039, [1, 0, 0], 24);
    for (let t = 0; t < 6; t++) l.box([o + 2.2, a - 0.64 + t * 0.25, s + 1.08], [1.31, 0.07, 0.88]);
    e.beam([o + 1.45, a, s + 1.5], [o + 2.2, a, s + 1.5], 0.19, 16), l.box([o - 2, a - 1.6, s + 0.6], [0.55, 0.65, 0.75]), e.beam([o - 2, a - 1.6, s + 0.9], [o - 2, a - 1.6, s + 1.7], 0.055, 8), Q(e, [o - 2, a - 1.6, s + 1.8], 0.23, 0.035, [0, 1, 0], 20);
    for (const t of [-1.4, 1.4]) l.beam([o - 1.8, a + t, s + 0.3], [o - 1.8, a + t, s + 1.6], 0.12, 10);
  }
  for (const o of gt.mooring.bollards_x)
    for (const a of [-1, 1]) {
      const s = a * (Ht(o) - 1), t = O(o);
      l.box([o, s, t + 0.16], [2.6, 1, 0.3]);
      for (const r of [o - 0.75, o + 0.75])
        l.beam([r, s, t + 0.3], [r, s, t + 1.1], 0.23, 16), l.box([r, s, t + 1.15], [0.7, 0.6, 0.13]);
      Q(e, [o + 1.9, s, t + 0.6], 0.41, 0.12, [0, a, 0], 24);
    }
  for (const o of [-1, 1]) {
    const [a, s, t] = bt(132, 10, o);
    m.box([a, s, t], [0.9, 0.14, 1.9]), e.beam([a, s + o * 0.17, t + 0.7], [a + 0.25, s + o * 0.38, t - 1.15], 0.24, 12), e.box([a + 0.2, s + o * 0.4, t - 1.2], [1, 0.75, 0.62]);
    for (const y of [-1, 1]) {
      const M = a + y * 0.25, _ = a + y * 1.38;
      e.beam([M, s + o * 0.4, t - 1.25], [_, s + o * 0.65, t - 1.55], 0.27, 10);
      const R = [
        [-0.4, 0.3, -1.7],
        [0.65, 0.3, -1.7],
        [0.24, 0.04, -0.3],
        [-0.3, 0.04, -0.55],
        [-0.4, 0.62, -1.7],
        [0.65, 0.62, -1.7],
        [0.24, 0.29, -0.3],
        [-0.3, 0.29, -0.55]
      ].map(([V, P, C]) => [_ + y * V, s + o * P, t + C]);
      e.add(R, [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]);
    }
    const r = Array.from({ length: 25 }, (y, M) => K((138 + 11.5 * M / 24 + 149.5) / 299, 1, o));
    for (let y = 0; y < r.length - 1; y++) {
      const M = r[y], _ = r[y + 1], R = y === 3 || y === 4 || y === 10 || y === 11 ? [[0, 0.28], [0.85, 1.13]] : [[0, 1.13]];
      for (const [V, P] of R) {
        const C = [];
        for (const H of [0.05, 0.19])
          for (const [G, E] of [[M, V], [_, V], [_, P], [M, P]])
            C.push([G[0], G[1] - o * H, G[2] + E]);
        l.add(C, [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]);
      }
      l.beam([M[0], M[1] - o * 0.1, M[2] + 1.13], [_[0], _[1] - o * 0.1, _[2] + 1.13], 0.07, 6), y % 3 === 0 && l.beam([M[0], M[1] - o * 0.5, M[2] + 0.08], [M[0], M[1] - o * 0.2, M[2] + 0.99], 0.07, 4);
    }
    for (let y = 0; y < 44; y++) {
      const M = y / 43, _ = 130 + 7 * M, R = o * (6 + 4 * M), V = O(_) + 0.09 + 0.12 * (1 - M);
      Q(m, [_, R, V], 0.14, 0.041, y % 2 ? [0, 0, 1] : [0, 1, 0], 12);
    }
    m.beam([137, o * 10, O(137) + 0.02], [137, o * 10, O(137) + 0.12], 0.45, 20);
  }
  const i = gt.foremast, u = i.x, g = L(u), p = i.top_z - g;
  c.beam([u, 0, g], [u, 0, g + p], 0.3, 20);
  for (const o of [-2, 2]) c.beam([u + 1, o, g], [u, 0, g + 7], 0.16, 10);
  c.box([u, 0, g + p - 1.5], [3.3, 4, 0.18]), n.rail([[u - 1.6, -2, g + p - 1.4], [u + 1.6, -2, g + p - 1.4], [u + 1.6, 2, g + p - 1.4], [u - 1.6, 2, g + p - 1.4], [u - 1.6, -2, g + p - 1.4]], 1, 1.7, 0.032), Ct(c, n, u + 0.5, 0, g, g + p - 1.4, 0.55, !0);
  for (const o of [-1.1, 0, 1.1]) m.box([u, o, g + p], [0.42, 0.42, 0.5]);
  const w = gt.lifeboats, z = new T(h, "Lifesaving.enclosed-boats", "orange", "equipment"), A = new T(h, "Lifesaving.windows", "glass", "equipment"), N = [[-0.5, 0.08], [-0.42, 0.7], [-0.28, 1], [0.23, 1], [0.4, 0.72], [0.5, 0.05]];
  for (const o of [-1, 1]) {
    const a = w.x, s = o * w.y, t = w.z, r = w.length, y = w.beam / 2, M = w.height / 2, _ = 24, R = [];
    for (const [P, C] of N)
      for (let H = 0; H < _; H++) {
        const G = J * H / _;
        R.push([a + P * r, s + y * C * Math.cos(G), t + M * C * Math.sin(G)]);
      }
    const V = [Array.from({ length: _ }, (P, C) => _ - 1 - C), Array.from({ length: _ }, (P, C) => (N.length - 1) * _ + C)];
    for (let P = 0; P < N.length - 1; P++)
      for (let C = 0; C < _; C++) V.push([P * _ + C, P * _ + (C + 1) % _, (P + 1) * _ + (C + 1) % _, (P + 1) * _ + C]);
    z.add(R, V, !0), z.sphere([a + 0.4, s, t + 0.6], [2.8, 1.3, 1.1], 24, 12);
    for (const P of [a - 1.5, a - 0.35, a + 0.8, a + 1.95]) A.box([P, s + o * 1.14, t + 1], [0.83, 0.07, 0.6]);
    c.box([a, s, t - 2.25], [11.5, 4.7, 0.24]);
    for (const P of [a - 3, a + 3])
      c.beam([P, s - o * 2, t - 2.2], [P, s - o * 2, t + 3], 0.19, 12), c.beam([P, s - o * 2, t + 3], [P, s, t + 3.7], 0.19, 12), d.beam([P, s, t + 3.7], [P, s, t + 1], 0.022, 6);
    n.rail([[a - 5.6, s + o * 2.2, t - 2.1], [a + 5.6, s + o * 2.2, t - 2.1]], 1.05, 2.2, 0.03);
  }
  for (const o of [-1, 1]) {
    const a = gt.cranes, s = a.manifold_x, t = o * 18.4, r = O(s), y = a.boom_length;
    c.beam([s, t, r], [s, t, r + 4], 0.55, 24), c.box([s, t, r + 4.3], [1.9, 1.8, 1.8]);
    for (const M of [-0.45, 0.45]) c.beam([s, t + M, r + 4.8], [s - y, t + M, r + 6.4], 0.2, 10);
    m.beam([s - 0.8, t, r + 3.8], [s - y * 0.65, t, r + 5.8], 0.14, 12), d.beam([s, t, r + 5.5], [s - y, t, r + 6.9], 0.026, 6), d.beam([s - y, t, r + 6.9], [s - y, t, r + 2.5], 0.026, 6), Q(e, [s - y, t, r + 2.3], 0.17, 0.06, [0, 1, 0], 16);
  }
  for (const o of [-95, -50, 0, 50, 96, 123])
    for (const a of [-1, 1]) {
      const s = a * (Ht(o) - 1.4), t = O(o);
      b.box([o, s, t + 0.75], [0.5, 0.55, 1.4]), c.box([o + 1, s, t + 0.8], [0.55, 0.55, 1.5]), c.beam([o + 2, s, t], [o + 2, s, t + 1.4], 0.16, 12), c.sphere([o + 2, s, t + 1.45], [0.34, 0.28, 0.17], 16, 8);
    }
  [n, f, e, l, m, c, d, b, A].forEach((o) => o.finish()), z.finish(!0), fo(h);
}
function ho(h) {
  const n = gt.propulsion, f = [], e = [];
  for (const [l, m] of Object.entries(n.sides)) {
    const c = m * n.shaft_y, d = n.shaft_z, b = n.propeller_x, i = n.radius, u = new T(h, `Propulsion.shaft.${l}`, "steel", "propulsion");
    u.beam([n.shaft_front_x, c, d], [b + 0.35, c, d], 0.4, 20), u.finish();
    const g = kt(`ACT.Propeller.${l}`, h.group("propulsion"), [b, c, d]), p = new T(h, `Propulsion.hub.${l}`, "bronze", "propulsion", g.content);
    p.sphere([0, 0, 0], [0.85, 0.62, 0.62], 24, 14), p.finish(!0);
    const w = 18, z = 10, A = [], N = [];
    for (let _ = 0; _ < n.blades; _++) {
      const R = A.length;
      for (let V = 0; V <= w; V++) {
        const P = V / w, C = 0.48 + (i - 0.48) * P, H = _ * J / n.blades + m * 0.55 * P, G = 0.24 + 1.5 * Math.sin(Math.PI * P) ** 0.65;
        for (let E = 0; E <= z; E++) {
          const j = E / z - 0.5, U = H + j * G / C, $ = m * (j * (1.15 - 0.65 * P) + 0.15 * Math.sin(Math.PI * (j + 0.5)));
          A.push([$, C * Math.cos(U), C * Math.sin(U)]);
        }
      }
      for (let V = 0; V < w; V++)
        for (let P = 0; P < z; P++)
          N.push([R + V * (z + 1) + P, R + (V + 1) * (z + 1) + P, R + (V + 1) * (z + 1) + P + 1, R + V * (z + 1) + P + 1]);
    }
    const o = Wt(A, N, 0.07);
    h.meshObject(`Propulsion.screw.${l}`, o.verts, o.faces, "bronze", "propulsion", !0, void 0, g.content), f.push({ label: l, side: m, node: g.joint });
    const a = kt(`ACT.Rudder.${l}`, h.group("propulsion"), [n.rudder_x, c, n.rudder_z]), s = [], t = 40, r = n.rudder_chord;
    for (const [_, R] of [[-4.35, 0.76], [n.rudder_halfheight, 1]])
      for (let V = 0; V < t; V++) {
        const P = V * J / t;
        s.push([r / 2 * Math.cos(P) * R, 0.36 * Math.sin(P) * (1 + 0.28 * Math.cos(P)), _]);
      }
    const y = [Array.from({ length: t }, (_, R) => t - 1 - R), Array.from({ length: t }, (_, R) => t + R)];
    for (let _ = 0; _ < t; _++) y.push([_, (_ + 1) % t, (_ + 1) % t + t, _ + t]);
    h.meshObject(`Propulsion.rudder.${l}`, s, y, "antifouling", "propulsion", !0, void 0, a.content);
    const M = new T(h, `Propulsion.rudder-stock.${l}`, "steel", "propulsion");
    M.beam([n.rudder_x, c, n.rudder_z + n.rudder_halfheight - 0.15], [n.rudder_x, c, 4], 0.24, 16), M.finish(), e.push({ label: l, side: m, node: a.joint });
  }
  return { props: f, rudders: e };
}
const po = [
  { id: "hull", label: "双尾鳍船体与球鼻艏", category: "hull", explode: [0, 0, -4] },
  { id: "cargo", label: "4 座薄膜型液货舱围护", category: "detail", explode: [0, 0, 7] },
  { id: "piping", label: "液货管廊与集管平台", category: "detail", explode: [0, 0, 12] },
  { id: "superstructure", label: "艉部六层甲板室与双烟囱", category: "superstructure", explode: [-8, 0, 10] },
  { id: "equipment", label: "前桅、吊机、系泊与全封闭救生艇", category: "detail", explode: [0, 10, 6] },
  { id: "propulsion", label: "双桨双舵推进系统", category: "propulsion", explode: [-8, 0, -4] }
];
function _o(h) {
  const n = new v.Group();
  n.name = "LNG_CHANGHENG_PURE_CODE";
  const f = Qt("LNG_CHANGHENG_CONTRACT_FRAME");
  n.add(f);
  const e = new De(f, h?.coatingResolution ?? 256);
  Je(e);
  const l = ao(e);
  io(e), lo(e), uo(e);
  const { props: m, rudders: c } = ho(e);
  n.updateMatrixWorld(!0);
  const d = new te();
  for (const r of po) {
    const y = e.componentGroups.get(r.id);
    y && d.register(r.id, r.label, r.category, y, r.explode);
  }
  const b = [
    { id: "rudderPortDeg", label: "左舷舵角", min: -35, max: 35, step: 1, defaultValue: 0, unit: "°" },
    { id: "rudderStarboardDeg", label: "右舷舵角", min: -35, max: 35, step: 1, defaultValue: 0, unit: "°" },
    { id: "propRpmScale", label: "推进转速倍率", min: 0, max: 2, step: 0.1, defaultValue: 1, unit: "x" }
  ], i = {
    rudderPortDeg: 0,
    rudderStarboardDeg: 0,
    propRpmScale: 1
  }, u = () => {
    for (const r of c) {
      const y = r.label === "port" ? i.rudderPortDeg : i.rudderStarboardDeg;
      r.node.rotation.y = v.MathUtils.degToRad(y);
    }
  }, g = () => {
    for (const r of m) r.node.rotation.set(0, 0, 0);
    for (const r of c) r.node.rotation.set(0, 0, 0);
    u();
  }, p = new ee(i, g), w = [];
  for (const r of m)
    w.push({
      id: `ACT.Propeller.${r.label}`,
      label: r.label === "port" ? "左舷螺旋桨旋转" : "右舷螺旋桨旋转",
      duration: 4,
      loop: !0,
      apply: (y, M) => {
        const _ = M.propRpmScale ?? 1;
        r.node.rotation.z = r.side * (y / 4) * J * _;
      }
    });
  for (const r of c)
    w.push({
      id: `ACT.Rudder.${r.label}`,
      label: r.label === "port" ? "左舷舵偏转演示" : "右舷舵偏转演示",
      duration: 6,
      loop: !0,
      apply: (y) => {
        const M = 28 * Math.sin(y / 6 * J);
        r.node.rotation.y = v.MathUtils.degToRad(M);
      }
    });
  w.push({
    id: "all_propulsion",
    label: "全船双桨双舵联合演示",
    duration: 6,
    loop: !0,
    apply: (r, y) => {
      const M = y.propRpmScale ?? 1;
      for (const R of m) R.node.rotation.z = R.side * (r / 2) * J * M;
      const _ = 25 * Math.sin(r / 6 * J);
      for (const R of c) R.node.rotation.y = v.MathUtils.degToRad(_);
    }
  }), w.push({
    id: "explode_demo",
    label: "全组件拆解演示",
    duration: 8,
    loop: !0,
    apply: (r) => d.setExplode(0.5 - 0.5 * Math.cos(r / 8 * J))
  });
  for (const r of w) p.register(r);
  const z = (r, y) => {
    i[r] = y, u();
  }, A = Tt.propulsion, N = [
    {
      id: "ACT.Propeller.port",
      label: "左舷定距桨",
      side: "port",
      kind: "propeller",
      nodeName: "ACT.Propeller.port",
      positionSceneM: [A.sides.port * A.shaft_y, A.shaft_z, A.propeller_x],
      shaftAxisScene: [0, 0, 1],
      diameterM: A.radius * 2,
      immersionM: Math.max(0.5, 7.25),
      designRpm: 90
    },
    {
      id: "ACT.Propeller.starboard",
      label: "右舷定距桨",
      side: "starboard",
      kind: "propeller",
      nodeName: "ACT.Propeller.starboard",
      positionSceneM: [A.sides.starboard * A.shaft_y, A.shaft_z, A.propeller_x],
      shaftAxisScene: [0, 0, 1],
      diameterM: A.radius * 2,
      immersionM: Math.max(0.5, 7.25),
      designRpm: 90
    }
  ], a = oe({
    root: n,
    registry: d,
    propulsionAnchors: N,
    channels: ["rudderDeg", "rudderPortDeg", "rudderStarboardDeg", "propPortRpm", "propStarboardRpm", "propRpmScale"],
    onChannel: (r, y) => {
      if (r === "rudderDeg") {
        for (const M of c) M.node.rotation.y = v.MathUtils.degToRad(y);
        return !0;
      }
      if (r === "rudderPortDeg" || r === "rudderStarboardDeg")
        return z(r, y), !0;
      if (r === "propPortRpm") {
        const M = m.find((_) => _.label === "port");
        return M && (M.node.rotation.z = y), !0;
      }
      if (r === "propStarboardRpm") {
        const M = m.find((_) => _.label === "starboard");
        return M && (M.node.rotation.z = -y), !0;
      }
      return r === "propRpmScale" ? (z(r, y), !0) : !1;
    },
    onTelemetry: (r) => {
      const y = typeof r.dtSec == "number" && Number.isFinite(r.dtSec) ? Math.max(0, r.dtSec) : 0, M = r.advancing !== !1, _ = r.rudderPortDeg ?? r.rudderDeg, R = r.rudderStarboardDeg ?? r.rudderDeg;
      for (const H of c) {
        const G = H.label === "port" ? _ : R;
        typeof G == "number" && Number.isFinite(G) && (H.node.rotation.y = v.MathUtils.degToRad(G));
      }
      if (M && y > 0) {
        const H = typeof r.speedMps == "number" ? r.speedMps / 9.8 * 90 : 0;
        for (const G of m) {
          const E = G.label === "port" ? r.propPortRpm ?? r.propRpm ?? H : r.propStarboardRpm ?? r.propRpm ?? H;
          G.node.rotation.z += G.side * E * (J / 60) * y;
        }
      }
      const V = typeof r.tankFillRatio == "number" && Number.isFinite(r.tankFillRatio), P = typeof r.sloshHeightM == "number" && Number.isFinite(r.sloshHeightM), C = typeof r.tankSloshTiltRad == "number" && Number.isFinite(r.tankSloshTiltRad);
      if (V || P || C) {
        const H = v.MathUtils.clamp(r.tankFillRatio ?? 0.7, 0.08, 1), G = Math.max(0, r.sloshHeightM ?? 0), E = v.MathUtils.clamp(G / 1.8, 0, 1), j = C ? r.tankSloshTiltRad : Math.sin((r.elapsedSec ?? 0) * 1.45) * 0.24 * E;
        for (const U of l) {
          const $ = 1 - U.tankIndex * 0.12;
          U.fillBar.scale.x = 0.2 + 0.8 * H, U.fillBar.rotation.x = v.MathUtils.clamp(j * $, -0.45, 0.45), U.sloshMat.color.setHex(E > 0.65 ? 16347926 : E > 0.3 ? 16498468 : 3718648), U.sloshMat.emissive.setHex(E > 0.65 ? 15357964 : E > 0.3 ? 14251782 : 165063), U.sloshMat.emissiveIntensity = 0.35 + E * 0.75;
        }
      }
    }
  });
  h?.qualityTier && a.setQualityTier(h.qualityTier);
  const s = () => {
    ne(n, [e.mats]);
  }, t = {
    metadata: {
      shipId: "lng-changheng",
      title: "长恒号 174,000 m³ LNG 船",
      loaM: Vt.length.value,
      beamM: Vt.beam.value,
      dwlOffsetM: 0,
      originNote: "+Z Bow, +X Port, +Y Up, DWL Y=0"
    },
    root: n,
    registry: d,
    animator: p,
    rig: a,
    propulsionAnchors: N,
    controls: b,
    controlValues: i,
    setControl: z,
    setExplode: (r) => d.setExplode(r),
    exportGLB: () => se(t),
    dispose: s
  };
  return t;
}
export {
  _o as createPureLngShip
};
