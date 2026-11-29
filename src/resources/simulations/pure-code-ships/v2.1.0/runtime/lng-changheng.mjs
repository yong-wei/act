import * as v from "three";
import { b as Pt, k as Ut, m as Lt, q as It, o as Jt, l as Kt, T as K, p as Zt, g as Yt, s as Xt, u as pt, a as Dt, f as kt, v as Wt, w as zt, h as Qt, S as te, P as ee, i as oe, e as se, j as ne } from "./chunks/exporter-_lmffOkI.mjs";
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
  for (const [l, e] of Object.entries(He)) {
    const f = Lt({
      name: l,
      linearRgb: e.color,
      metalness: e.metallic,
      roughness: e.roughness,
      backfaceCull: !1
    }), b = Rt.materials[l];
    b && It(f, b, e.color, e.metallic, e.roughness, Rt.normal_scale, h), n[l] = f;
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
  constructor(n, l = 256) {
    this.mats = Ee(l), this.root = new v.Group(), this.root.name = "LNG_CHANGHENG_ROOT", n.add(this.root);
  }
  group(n) {
    let l = this.componentGroups.get(n);
    return l || (l = new v.Group(), l.name = `Component.${n}`, this.root.add(l), this.componentGroups.set(n, l)), l;
  }
  empty(n, l, e = [0, 0, 0], f) {
    const b = new v.Group();
    return b.name = n, b.position.set(e[0], e[1], e[2]), (f ?? this.group(l)).add(b), b;
  }
  meshObject(n, l, e, f, b, d = !1, c, m) {
    const i = Array.isArray(f) ? f : f ? [f] : ["steel"], g = Pt(l, e, {
      smooth: d,
      matIndices: c,
      surfaceTileM: (z) => Mt(i[z] ?? "steel")
    }), p = i.map((z) => this.mats[z] ?? this.mats.steel), y = new v.Mesh(g, p.length === 1 ? p[0] : p);
    return y.name = n, y.castShadow = !0, y.receiveShadow = !0, (m ?? this.group(b)).add(y), y;
  }
  box(n, l, e, f, b = "equipment", d = 0, c) {
    const m = new T(this, n, f, b, c);
    if (d > 0) {
      const i = Ut(l, e, d);
      m.add(i.verts, i.faces, !1);
    } else
      m.box(l, e);
    return m.finish();
  }
}
class T {
  constructor(n, l, e, f, b) {
    this.kit = n, this.name = l, this.mat = e, this.component = f, this.parent = b;
  }
  v = [];
  f = [];
  smoothFlags = [];
  add(n, l, e = !1, f = !1) {
    const b = f ? l : Jt(n, l), d = this.v.length;
    for (const c of n) this.v.push([c[0], c[1], c[2]]);
    for (const c of b)
      this.f.push(c.map((m) => d + m)), this.smoothFlags.push(e);
  }
  box(n, l) {
    const [e, f, b] = n, d = l[0] / 2, c = l[1] / 2, m = l[2] / 2, i = [
      [e - d, f - c, b - m],
      [e + d, f - c, b - m],
      [e + d, f + c, b - m],
      [e - d, f + c, b - m],
      [e - d, f - c, b + m],
      [e + d, f - c, b + m],
      [e + d, f + c, b + m],
      [e - d, f + c, b + m]
    ];
    this.add(i, [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]], !1, !0);
  }
  beam(n, l, e, f = 6, b = !1) {
    const { verts: d, faces: c } = Kt(n, l, e, e, f);
    d.length && this.add(d, c, b);
  }
  sphere(n, l, e = 20, f = 12) {
    const b = [[n[0], n[1], n[2] + l[2]]];
    for (let i = 1; i < f; i++) {
      const u = Math.PI * i / f;
      for (let g = 0; g < e; g++) {
        const p = K * g / e;
        b.push([
          n[0] + l[0] * Math.sin(u) * Math.cos(p),
          n[1] + l[1] * Math.sin(u) * Math.sin(p),
          n[2] + l[2] * Math.cos(u)
        ]);
      }
    }
    const d = b.length;
    b.push([n[0], n[1], n[2] - l[2]]);
    const c = [];
    for (let i = 0; i < e; i++)
      c.push([0, 1 + i, 1 + (i + 1) % e]);
    for (let i = 0; i < f - 2; i++) {
      const u = 1 + i * e, g = 1 + (i + 1) * e;
      for (let p = 0; p < e; p++)
        c.push([u + p, g + p, g + (p + 1) % e, u + (p + 1) % e]);
    }
    const m = 1 + (f - 2) * e;
    for (let i = 0; i < e; i++)
      c.push([m + i, d, m + (i + 1) % e]);
    this.add(b, c, !0);
  }
  rail(n, l = 1.05, e = 2.5, f = 0.035) {
    for (let b = 0; b < n.length - 1; b++) {
      const d = new v.Vector3(...n[b]), c = new v.Vector3(...n[b + 1]), m = Math.max(1, Math.ceil(c.distanceTo(d) / e));
      for (let i = 0; i <= m; i++) {
        const u = d.clone().lerp(c, i / m);
        this.beam([u.x, u.y, u.z], [u.x, u.y, u.z + l], f);
      }
      for (const i of [l * 0.5, l])
        this.beam([d.x, d.y, d.z + i], [c.x, c.y, c.z + i], f);
    }
  }
  finish(n = !1) {
    if (!this.v.length) return null;
    const l = n ? !0 : this.smoothFlags;
    return this.kit.meshObject(this.name, this.v, this.f, this.mat, this.component, l, void 0, this.parent);
  }
}
function mt(h, n, l, e = 12, f = 0.7) {
  const b = n.map((i) => new v.Vector3(...i)), d = [b[0]];
  for (let i = 0; i < b.length - 2; i++) {
    const u = b[i], g = b[i + 1], p = b[i + 2], y = Math.min(f, u.distanceTo(g) * 0.35, p.distanceTo(g) * 0.35), z = g.clone().addScaledVector(u.clone().sub(g).normalize(), y), A = g.clone().addScaledVector(p.clone().sub(g).normalize(), y);
    d.push(z);
    for (let N = 1; N <= 6; N++) {
      const o = N / 6;
      d.push(
        z.clone().multiplyScalar((1 - o) ** 2).addScaledVector(g, 2 * o * (1 - o)).addScaledVector(A, o * o)
      );
    }
  }
  d.push(b[b.length - 1]);
  const c = [];
  for (let i = 0; i < d.length; i++) {
    const u = d[i], g = d[Math.min(i + 1, d.length - 1)].clone().sub(d[Math.max(0, i - 1)]).normalize(), p = Math.abs(g.z) < 0.85 ? new v.Vector3(0, 0, 1) : new v.Vector3(1, 0, 0), y = new v.Vector3().crossVectors(g, p).normalize(), z = new v.Vector3().crossVectors(g, y).normalize();
    for (let A = 0; A < e; A++) {
      const N = K * A / e, o = u.clone().addScaledVector(y, l * Math.cos(N)).addScaledVector(z, l * Math.sin(N));
      c.push([o.x, o.y, o.z]);
    }
  }
  const m = [
    Array.from({ length: e }, (i, u) => e - 1 - u),
    Array.from({ length: e }, (i, u) => (d.length - 1) * e + u)
  ];
  for (let i = 0; i < d.length - 1; i++)
    for (let u = 0; u < e; u++)
      m.push([i * e + u, i * e + (u + 1) % e, (i + 1) * e + (u + 1) % e, (i + 1) * e + u]);
  h.add(c, m, !0);
}
function Q(h, n, l, e, f = [0, 0, 1], b = 24) {
  const d = new v.Vector3(...f).normalize(), c = Math.abs(d.x) < 0.8 ? new v.Vector3(1, 0, 0) : new v.Vector3(0, 1, 0), m = new v.Vector3().crossVectors(d, c).normalize(), i = new v.Vector3().crossVectors(d, m).normalize(), u = new v.Vector3(...n), g = Array.from({ length: b + 1 }, (p, y) => {
    const z = K * y / b, A = u.clone().addScaledVector(m, l * Math.cos(z)).addScaledVector(i, l * Math.sin(z));
    return [A.x, A.y, A.z];
  });
  for (let p = 0; p < g.length - 1; p++) h.beam(g[p], g[p + 1], e, 6);
}
function yt(h, n, l, e) {
  const f = new v.Vector3(...n), b = new v.Vector3(...l).normalize(), d = f.clone().addScaledVector(b, -0.085), c = f.clone().addScaledVector(b, 0.085);
  h.beam([d.x, d.y, d.z], [c.x, c.y, c.z], e, 24);
  const m = Math.abs(b.z) < 0.8 ? new v.Vector3(0, 0, 1) : new v.Vector3(1, 0, 0), i = new v.Vector3().crossVectors(b, m).normalize(), u = new v.Vector3().crossVectors(b, i).normalize();
  for (let g = 0; g < 8; g++) {
    const p = K * g / 8, y = f.clone().addScaledVector(i, e * 0.81 * Math.cos(p)).addScaledVector(u, e * 0.81 * Math.sin(p)), z = y.clone().addScaledVector(b, -0.12), A = y.clone().addScaledVector(b, 0.12);
    h.beam([z.x, z.y, z.z], [A.x, A.y, A.z], 0.045, 6);
  }
}
function Ct(h, n, l, e, f, b, d = 0.55, c = !0) {
  for (const i of [e - d / 2, e + d / 2]) h.beam([l, i, f], [l, i, b], 0.04, 6);
  const m = Math.floor((b - f) / 0.3);
  for (let i = 0; i <= m; i++) h.beam([l, e - d / 2, f + i * 0.3], [l, e + d / 2, f + i * 0.3], 0.025, 6);
  if (c) {
    const i = Math.max(0, Math.floor((b - f - 2.4) / 1.35));
    for (let u = 0; u < i; u++) Q(n, [l + 0.22, e, f + 2.4 + u * 1.35], 0.42, 0.024, [0, 0, 1], 16);
    for (const u of [-Math.PI / 2, 0, Math.PI / 2])
      n.beam([l + 0.22 + 0.42 * Math.cos(u), e + 0.42 * Math.sin(u), f + 2.4], [l + 0.22 + 0.42 * Math.cos(u), e + 0.42 * Math.sin(u), b], 0.021);
  }
}
function Ot(h, n, l, e, f = 1.1) {
  const b = new v.Vector3(...l), d = new v.Vector3(...e), c = new v.Vector3(d.x - b.x, d.y - b.y, 0).normalize(), m = new v.Vector3(-c.y, c.x, 0), i = Math.max(2, Math.ceil(Math.abs(d.z - b.z) / 0.22));
  for (const u of [-1, 1]) {
    const g = b.clone().addScaledVector(m, f / 2 * u), p = d.clone().addScaledVector(m, f / 2 * u);
    h.beam([g.x, g.y, g.z], [p.x, p.y, p.z], 0.08, 4), n.rail([[g.x, g.y, g.z], [p.x, p.y, p.z]], 1.02, 1.7, 0.028);
  }
  for (let u = 0; u <= i; u++) {
    const g = b.clone().lerp(d, u / i), p = [];
    for (const y of [0, 0.04])
      for (const [z, A] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const N = g.clone().addScaledVector(m, f / 2 * z).addScaledVector(c, 0.14 * A);
        p.push([N.x, N.y, N.z + y]);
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
function I(h, n, l = 1) {
  let e = -ot / 2 + ot * h;
  const f = lt[0](e), b = lt[1](e), d = lt[2](e), c = lt[3](e), m = lt[4](e), i = f + Math.min(nt.bilge_radius_z, m - f - 1);
  let u = 0, g = 0;
  if (n <= 0.23)
    u = b * n / 0.23, g = f;
  else if (n <= 0.5) {
    const A = (n - 0.23) / 0.27 * Math.PI / 2;
    u = b + (d - b) * Math.sin(A), g = f + Math.min(nt.bilge_radius_z, m - f - 1) * (1 - Math.cos(A));
  } else if (n <= 0.7) {
    const A = (n - 0.5) / 0.2;
    u = d, g = i + (Math.max(0, i) - i) * A;
  } else {
    const A = (n - 0.7) / 0.3;
    u = d + (c - d) * pt(A), g = Math.max(0, i) + (m - Math.max(0, i)) * A;
  }
  const p = nt.twin_skeg, y = pt((p.start_x - e) / (p.start_x - p.peak_x)) * pt((e - p.end_x) / (p.peak_x - p.end_x));
  if (n < 0.5) {
    const A = Math.exp(-(((u - p.y) / p.width) ** 2)) + Math.exp(-(((u + p.y) / p.width) ** 2));
    g -= p.depth * y * A * (1 - pt((n - 0.23) / 0.27));
  }
  const z = nt.stem;
  if (e > z.transition_start_x) {
    const A = g < 0 ? z.keel_x + (z.dwl_x - z.keel_x) * pt((g + St.draft) / St.draft) : z.dwl_x + (z.deck_x - z.dwl_x) * Math.min(1, g / wt[wt.length - 1][5]);
    e -= (ot / 2 - A) * pt((e - z.transition_start_x) / (ot / 2 - z.transition_start_x));
  }
  return [e, l * u, g];
}
function bt(h, n, l) {
  let e = (h + ot / 2) / ot, f = [h, 0, n];
  for (let b = 0; b < 5; b++) {
    let d = I(e, 0.5)[2] > n ? 0 : 0.5, c = 1;
    for (let m = 0; m < 26; m++) {
      const i = (d + c) * 0.5;
      I(e, i)[2] < n ? d = i : c = i;
    }
    f = I(e, (d + c) * 0.5), e = Math.max(0, Math.min(1, e + (h - f[0]) / ot));
  }
  return [h, l * (f[1] + 0.026), n];
}
function Ie(h, n) {
  let e = [...h], f = [...n];
  const b = (c, m) => Math.hypot(c[0] - m[0], c[1] - m[1], c[2] - m[2]), d = (c, m, i) => [c[0] + (m[0] - c[0]) * i, c[1] + (m[1] - c[1]) * i, c[2] + (m[2] - c[2]) * i];
  for (let c = 0; c < 4; c++) {
    const m = /* @__PURE__ */ new Set(), i = /* @__PURE__ */ new Set(), u = [.../* @__PURE__ */ new Set([...f, ...f.slice(0, -1).map((p, y) => (p + f[y + 1]) / 2)])].sort((p, y) => p - y), g = [.../* @__PURE__ */ new Set([...e, ...e.slice(0, -1).map((p, y) => (p + e[y + 1]) / 2)])].sort((p, y) => p - y);
    for (let p = 0; p < e.length - 1; p++) {
      const y = e[p], z = e[p + 1];
      for (const A of u) {
        const N = I(y, A), o = I(z, A);
        let a = !1;
        for (const r of [0.25, 0.5, 0.75])
          if (b(I(y + (z - y) * r, A), d(N, o, r)) > 0.022) {
            m.add((y + z) / 2), a = !0;
            break;
          }
        if (a) break;
      }
    }
    for (let p = 0; p < f.length - 1; p++) {
      const y = f[p], z = f[p + 1];
      for (const A of g) {
        const N = I(A, y), o = I(A, z);
        let a = !1;
        for (const r of [0.25, 0.5, 0.75])
          if (b(I(A, y + (z - y) * r), d(N, o, r)) > 0.022) {
            i.add((y + z) / 2), a = !0;
            break;
          }
        if (a) break;
      }
    }
    if (!m.size && !i.size) break;
    e = [.../* @__PURE__ */ new Set([...e, ...m])].sort((p, y) => p - y), f = [.../* @__PURE__ */ new Set([...f, ...i])].sort((p, y) => p - y);
  }
  return { us: e, vs: f };
}
function Je(h) {
  const [n, l] = nt.sampling.lod0, e = [.../* @__PURE__ */ new Set([...Array.from({ length: n + 1 }, (D, F) => F / n), ...wt.map((D) => (D[0] + ot / 2) / ot)])].sort((D, F) => D - F), f = [.../* @__PURE__ */ new Set([...Array.from({ length: l + 1 }, (D, F) => F / l), 0.23, 0.5, 0.7])].sort((D, F) => D - F), { us: b, vs: d } = Ie(e, f), c = d.length, m = 2 * c - 1, i = [], u = [];
  for (const D of b) {
    for (const F of d) i.push(I(D, F, 1));
    for (let F = d.length - 1; F >= 1; F--) i.push(I(D, d[F], -1));
  }
  for (let D = 0; D < b.length - 1; D++)
    for (let F = 0; F < m; F++) {
      const et = D * m + F, st = D * m + (F + 1) % m, ft = (D + 1) * m + (F + 1) % m, dt = (D + 1) * m + F;
      F === c - 1 ? u.push([et, st, ft, dt]) : F < c - 1 ? u.push([et, st, ft], [et, ft, dt]) : u.push([et, st, dt], [st, ft, dt]);
    }
  u.push(Array.from({ length: m }, (D, F) => m - 1 - F)), u.push(Array.from({ length: m }, (D, F) => (b.length - 1) * m + F));
  const g = Pt(i, u, { smooth: !0 }), p = new T(h, "bulb-tmp", "antifouling", "hull");
  p.sphere(nt.bulb.center, nt.bulb.radii, 48, 24);
  const y = Pt(p.v, p.f, { smooth: !0 }), z = Yt(g, y, "union");
  g.dispose(), y.dispose();
  const A = Xt(z, 0);
  z.dispose();
  const N = A.getAttribute("position"), o = N.count / 3, a = [], r = [], t = [], s = [], w = [], M = [], _ = new v.Vector3(), R = new v.Vector3(), V = new v.Vector3(), P = new v.Vector3(), C = new v.Vector3(), H = new v.Vector3(), G = [[1, 2], [0, 2], [0, 1]], E = Mt("hull"), j = Mt("antifouling"), U = Mt("deck");
  for (let D = 0; D < o; D++) {
    _.fromBufferAttribute(N, D * 3), R.fromBufferAttribute(N, D * 3 + 1), V.fromBufferAttribute(N, D * 3 + 2), C.subVectors(R, _), H.subVectors(V, _), P.crossVectors(C, H).normalize();
    const F = (_.z + R.z + V.z) / 3, et = P.z > 0.85 && F > 13.5, st = !et && F < -1e-5, ft = et ? t : st ? r : a, dt = et ? M : st ? w : s, Gt = et ? U : st ? j : E, ut = [Math.abs(P.x), Math.abs(P.y), Math.abs(P.z)], Bt = ut[0] >= ut[1] && ut[0] >= ut[2] ? 0 : ut[1] >= ut[2] ? 1 : 2, [$t, qt] = G[Bt];
    for (const ht of [_, R, V]) {
      ft.push(ht.x, ht.y, ht.z);
      const Ft = [ht.x, ht.y, ht.z];
      dt.push(Ft[$t] / Gt[0], Ft[qt] / Gt[1]);
    }
  }
  A.dispose();
  const $ = new Float32Array(a.length + r.length);
  $.set(a, 0), $.set(r, a.length);
  const tt = new Float32Array(s.length + w.length);
  tt.set(s, 0), tt.set(w, s.length);
  const Y = new v.BufferGeometry();
  Y.setAttribute("position", new v.BufferAttribute($, 3)), Y.setAttribute("uv", new v.BufferAttribute(tt, 2));
  const x = re(Y, Math.PI * 0.99);
  Y.dispose();
  const S = new v.BufferGeometry();
  S.setAttribute("position", new v.Float32BufferAttribute(t, 3)), S.setAttribute("uv", new v.Float32BufferAttribute(M, 2)), S.computeVertexNormals();
  const k = x.getAttribute("position"), q = x.getAttribute("normal"), Z = x.getAttribute("uv"), J = S.getAttribute("position"), W = S.getAttribute("normal"), rt = S.getAttribute("uv"), X = new v.BufferGeometry(), at = new Float32Array((k.count + J.count) * 3), it = new Float32Array((k.count + J.count) * 3), ct = new Float32Array((k.count + J.count) * 2);
  at.set(k.array, 0), at.set(J.array, k.count * 3), it.set(q.array, 0), it.set(W.array, q.count * 3), ct.set(Z.array, 0), ct.set(rt.array, Z.count * 2), X.setAttribute("position", new v.BufferAttribute(at, 3)), X.setAttribute("normal", new v.BufferAttribute(it, 3)), X.setAttribute("uv", new v.BufferAttribute(ct, 2));
  const At = a.length / 3, Nt = r.length / 3, jt = J.count;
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
function Et(h, n, l, e) {
  const f = O(h);
  return [
    [h, -n, f + 0.08],
    [h, n, f + 0.08],
    [h, n, f + B.side_sill_height],
    [h, l, f + e],
    [h, 0, f + e + B.roof_camber],
    [h, -l, f + e],
    [h, -n, f + B.side_sill_height]
  ];
}
function ao(h) {
  const n = new T(h, "Cargo.roof-rails", "rail", "cargo"), l = new T(h, "Cargo.plate-seams", "seam", "cargo"), e = new T(h, "Cargo.end-stiffeners", "white", "cargo"), f = new T(h, "Cargo.access-stairs", "steel", "cargo"), b = [], d = new v.BoxGeometry(10.5, 4.6, 0.38);
  B.trunks.forEach((o, a) => {
    const r = o.start_x, t = o.end_x, s = o.base_halfwidth, w = o.roof_halfwidth, M = o.rise, _ = [...Et(r, s, w, M), ...Et(t, s, w, M)], R = 7, V = [Array.from({ length: R }, (x, S) => R - 1 - S), Array.from({ length: R }, (x, S) => R + S)];
    for (let x = 0; x < R; x++) V.push([x, (x + 1) % R, (x + 1) % R + R, x + R]);
    const P = V.map((x, S) => S === 5 || S === 6 ? 1 : 0);
    h.meshObject(`Cargo.${o.id}.trunk`, _, V, ["white", "deck"], "cargo", !1, P);
    for (const x of [-1, 1])
      n.rail([[r + 0.25, x * (w - 0.18), O(r + 0.25) + M + 0.06], [t - 0.25, x * (w - 0.18), O(t - 0.25) + M + 0.06]], 1.04, 2.3, 0.03);
    const C = B.plate_pitch_m, H = Math.floor((t - r) / C);
    for (let x = 1; x < H; x++) {
      const S = r + x * C;
      for (const k of [-1, 1]) l.beam([S, k * (s + 0.012), O(S) + 0.7], [S, k * (w + 9e-3), O(S) + M + 0.012], 0.013, 4);
    }
    for (const x of [-1, 1])
      for (const S of [0.38, 0.71]) {
        const k = x * (s + (w - s) * S), q = B.side_sill_height + (M - B.side_sill_height) * S;
        l.beam([r, k + x * 0.015, O(r) + q], [t, k + x * 0.015, O(t) + q], 0.012, 4);
      }
    if (a === 0 || a === 3) {
      const x = a === 0 ? t + 0.04 : r - 0.04;
      for (let S = -10; S <= 10; S += 2) e.beam([x, S, O(x) + 0.3], [x, S, O(x) + M - 0.18], 0.07, 4);
      Ot(f, n, [x + 0.25, 12.4, O(x) + 0.25], [x + 0.25, -3.2, O(x) + M + 0.1], 1.2);
    }
    const G = r + (t - r) * B.dome_x_offsets[a], E = L(G), j = new T(h, `Cargo.${o.id}.dome`, "white", "cargo");
    j.beam([G, 0, E], [G, 0, E + 1.4], 2.25, 40, !0), j.sphere([G, 0, E + 1.4], [2.25, 2.25, 0.38], 32, 10), j.finish(), Q(e, [G, 0, E + 1.48], 2.3, 0.035, [0, 0, 1], 40);
    const U = r + (t - r) * 0.28, $ = h.empty(`CARGO_TANK_${a + 1}_SLOSH_IND`, "cargo", [U, 0, E + 0.55]), tt = new v.MeshStandardMaterial({
      name: `lng.cargo_tank_${a + 1}_slosh`,
      color: 3718648,
      emissive: 165063,
      emissiveIntensity: 0.45,
      metalness: 0.15,
      roughness: 0.35
    }), Y = new v.Mesh(d, tt);
    Y.name = `CARGO_TANK_${a + 1}_SLOSH_BAR`, $.add(Y), b.push({ tankIndex: a, pivot: $, fillBar: Y, sloshMat: tt });
  });
  const c = new T(h, "Cargo.vent-masts", "white", "cargo"), m = new T(h, "Cargo.vent-cages", "rail", "cargo"), i = new T(h, "Cargo.vent-terminal-cowls", "steel", "cargo");
  B.vent_mast_x.forEach((o, a) => {
    const r = B.vent_mast_y[a], t = L(o), s = B.vent_mast_top_z[a] - t - 0.7;
    c.beam([o, r, t], [o, r, t + s], 0.34, 24);
    for (const w of [-0.6, 0.6]) c.beam([o - 0.7, r + w, t], [o, r, t + 4], 0.1, 8);
    c.box([o, r, t + s - 0.8], [2.1, 2.1, 0.15]), m.rail([[o - 1, r - 1, t + s - 0.7], [o + 1, r - 1, t + s - 0.7], [o + 1, r + 1, t + s - 0.7], [o - 1, r + 1, t + s - 0.7], [o - 1, r - 1, t + s - 0.7]], 1, 1.5, 0.03), Ct(c, m, o + 0.48, r, t + 0.1, t + s - 0.65, 0.55, !0);
    for (const w of [-0.55, 0, 0.55]) i.beam([o, r + w, t + s - 0.7], [o, r + w, t + s + 0.7], 0.17, 12);
  }), c.finish(), m.finish(), i.finish();
  const u = B.compressor_house, g = u.x, p = L(g), y = u.width, z = u.length, A = u.height;
  h.box("Cargo.compressor-room", [g, 0, p + A / 2], [z, y, A], "white", "cargo", 0.06), h.box("Cargo.compressor-roof", [g, 0, p + A + 0.1], [z + 0.6, y + 0.6, 0.2], "deck", "cargo"), n.rail([[g - z / 2, -y / 2, p + A + 0.22], [g + z / 2, -y / 2, p + A + 0.22], [g + z / 2, y / 2, p + A + 0.22], [g - z / 2, y / 2, p + A + 0.22]], 1.05, 2.1, 0.03);
  const N = new T(h, "Cargo.compressor-louvers", "dark", "cargo");
  for (const o of [-1, 1])
    for (const a of [g - 5, g, g + 5]) {
      N.box([a, o * (y / 2 + 0.025), p + 2.6], [2.9, 0.05, 1.6]);
      for (let r = 0; r < 7; r++) e.box([a, o * (y / 2 + 0.07), p + 1.9 + r * 0.22], [2.9, 0.12, 0.055]);
    }
  return N.finish(), n.finish(), l.finish(), e.finish(), f.finish(), b;
}
function vt(h) {
  const n = B.pipe_spine.mast_bypass, l = n.half_length_m, e = n.plateau_half_length_m;
  let f = 0;
  for (const b of xt) {
    const d = Math.max(0, Math.min(1, (l - Math.abs(h - b)) / (l - e))), c = d * d * (3 - 2 * d);
    c > f && (f = c);
  }
  return n.lateral_offset_m * f;
}
function io(h) {
  const n = new T(h, "Piping.insulated-main-lines", "pipe", "piping"), l = new T(h, "Piping.flanges-and-bolts", "steel", "piping"), e = new T(h, "Piping.support-shoes", "white", "piping"), f = new T(h, "Piping.valve-handwheels", "red", "piping"), b = new T(h, "Piping.service-rails", "rail", "piping"), d = new T(h, "Piping.grating-supports", "steel", "piping"), c = new T(h, "Piping.valve-bodies", "machine", "piping"), m = 16, i = B.pipe_spine, u = i.start_x, g = i.end_x, p = Math.ceil((g - u) / i.support_pitch), y = i.mast_bypass;
  for (let a = 0; a < i.y.length; a++) {
    const r = i.y[a], t = i.rise_above_roof[a], s = i.radii[a], w = /* @__PURE__ */ new Set([u, g]);
    for (const _ of xt)
      for (const R of [-8, -4, 0, y.plateau_half_length_m, y.half_length_m])
        u < _ + R && _ + R < g && w.add(_ + R);
    const M = [...w].sort((_, R) => _ - R).map((_) => [_, r + vt(_), L(_) + t + a * 0.02]);
    mt(n, M, s, m, 0.85);
    for (let _ = Math.ceil(u + 3); _ < Math.floor(g - 1); _ += 12)
      xt.some((R) => y.plateau_half_length_m - 0.8 < Math.abs(_ - R) && Math.abs(_ - R) < y.half_length_m + 0.8) || yt(l, [_, r + vt(_), L(_) + t + a * 0.02], [1, 0, 0], s * 1.5);
  }
  for (let a = 0; a <= p; a++) {
    const r = u + (g - u) * a / p, t = L(r), s = vt(r);
    e.box([r, s, t + 0.17], [0.18, 8.4, 0.3]);
    for (const w of [-3.8, 3.8]) e.box([r, w + s, t + 0.05], [0.55, 0.55, 0.1]);
    for (const w of i.y) e.box([r, w + s, t + 0.42], [0.28, 0.25, 0.4]);
  }
  for (let a = 0; a < p; a++) {
    const r = u + (g - u) * (a + 0.5) / p, t = L(r) + 0.26;
    d.box([r, -6.6, t], [(g - u) / p, 1.25, 0.1]);
    for (let s = 0; s < 12; s++) e.box([r - (g - u) / p / 2 + s * (g - u) / p / 12, -6.6, t + 0.075], [0.035, 1.24, 0.05]);
  }
  b.rail([u, -45, 10, 60, g].map((a) => [a, -7.25, L(a) + 0.32]), 1.05, 2.3, 0.029);
  const z = B.manifold, A = z.x, N = L(A), o = O(A);
  for (const [a, r] of [[1, "port"], [-1, "starboard"]]) {
    const t = a * 21;
    d.box([A, t, o + 0.34], [17.5, 3.15, 0.25]), e.box([A, t, o + 0.1], [18, 3.4, 0.15]), b.rail([[A - 8.6, t - a * 1.5, o + 0.5], [A - 8.6, t + a * 1.5, o + 0.5], [A + 8.6, t + a * 1.5, o + 0.5], [A + 8.6, t - a * 1.5, o + 0.5]], 1.05, 2, 0.035), z.branch_x.forEach((s, w) => {
      const M = A + s, _ = w !== 2 ? z.pipe_radius : 0.28, R = [[M, i.y[w], N + 0.65], [M, i.y[w], N + 2.1], [M, a * 11.8, N + 2.1], [M, a * 20.7, o + 2.25], [M, a * 21.8, o + 2.25]];
      mt(n, R, _, m, 1), yt(l, R[R.length - 1], [0, a, 0], _ * 1.6), yt(l, [M, a * 11, N + 2.1], [0, a, 0], _ * 1.42), c.sphere([M, t, o + 2.25], [0.55, 0.48, 0.48], 20, 10), c.beam([M, t, o + 2.25], [M, t, o + 3.12], 0.11, m), Q(f, [M, t, o + 3.22], 0.38, 0.04, [0, 0, 1], 24);
      for (const V of [0, Math.PI / 2])
        f.beam([M - 0.36 * Math.cos(V), t - 0.36 * Math.sin(V), o + 3.22], [M + 0.36 * Math.cos(V), t + 0.36 * Math.sin(V), o + 3.22], 0.025, 6);
      e.box([M, a * 17, o + 0.6], [0.6, 0.6, 1.2]), e.beam([M, a * 17, o + 0.6], [M, a * 17, o + 6], 0.09, 8);
    }), h.box(`Piping.ESD.${r}`, [A + 9.4, a * 20.9, o + 1.2], [0.6, 0.8, 1.8], "yellow", "piping");
    for (const s of [A - 8, A + 8]) e.beam([s, t, o + 0.5], [s, t, o + 1.3], 0.14, 8);
  }
  B.trunks.forEach((a, r) => {
    const t = a.start_x + (a.end_x - a.start_x) * B.dome_x_offsets[r], s = L(t);
    let w = xt[0];
    for (const _ of xt) Math.abs(_ - t) < Math.abs(w - t) && (w = _);
    const M = 0 < w - t && w - t < 4.5 ? -1 : 1;
    for (const _ of [-1.2, 0, 1.2])
      mt(n, [[t + M * 0.3, _, s + 1.55], [t + M * 3.1, _, s + 1.55], [t + M * 3.1, _, s + 0.7]], 0.18, m, 0.5), yt(l, [t + M * 2.5, _, s + 1.55], [M, 0, 0], 0.29), c.beam([t + M * 2.3, _, s + 1.55], [t + M * 2.3, _, s + 2.05], 0.08, 8), Q(f, [t + M * 2.3, _, s + 2.1], 0.23, 0.026, [0, 0, 1], 16);
    e.box([t - 3.3, 3, s + 1.1], [1.3, 0.7, 2.2]);
  });
  for (const a of [-1, 1]) {
    const r = a * 9.4;
    mt(n, [-92, -45, 0, 55, 102].map((t) => [t, r, L(t) + 0.24]), 0.07, 8, 0.3);
    for (let t = -89; t < 103; t += 7)
      e.box([t, r, L(t) + 0.09], [0.23, 0.32, 0.18]), mt(n, [[t, r, L(t) + 0.24], [t, r, L(t) + 0.65], [t, r + a * 0.3, L(t) + 0.65]], 0.034, 6, 0.12);
  }
  for (let a = -88; a < 98; a += 11) {
    const r = L(a);
    c.box([a, 6.6, r + 0.4], [0.4, 0.28, 0.65]), mt(n, [[a, 6.6, r + 0.4], [a, 5.5, r + 0.4], [a, 5.5, r + 0.12]], 0.035, 6, 0.18);
  }
  n.finish(!0), [l, e, f, b, d, c].forEach((a) => a.finish());
}
function co(h, n, l, e, f) {
  const b = Dt(1024, 160, (i, u, g) => {
    i.clearRect(0, 0, u, g), i.fillStyle = "#05080a", i.textAlign = "center", i.textBaseline = "middle", i.font = '700 84px "Arial","Helvetica Neue",sans-serif', i.fillText(l, u / 2, g / 2);
  }), d = new v.MeshStandardMaterial({
    name: `${n}.mat`,
    color: 16777215,
    transparent: !0,
    alphaTest: 0.2,
    roughness: 0.5,
    polygonOffset: !0,
    polygonOffsetFactor: -2,
    side: v.DoubleSide,
    ...b ? { map: b } : { opacity: 0 }
  }), c = new v.PlaneGeometry(l.length * f * 0.68, f * 1.45), m = new v.Mesh(c, d);
  m.name = n, m.position.set(e[0], e[1], e[2]), m.quaternion.setFromRotationMatrix(new v.Matrix4().set(0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1)), h.group("superstructure").add(m);
}
function lo(h) {
  const n = St, l = n.house_x, e = n.house_length, f = n.house_width, b = O(l), d = n.deck_height, c = n.house_floors, m = b + c * d, i = new T(h, "House.structure", "white", "superstructure"), u = new T(h, "House.deck-overhangs", "white", "superstructure"), g = new T(h, "House.external-decks", "deck", "superstructure"), p = new T(h, "House.windows", "glass", "superstructure"), y = new T(h, "House.window-frames", "white", "superstructure"), z = new T(h, "House.rails", "rail", "superstructure"), A = new T(h, "House.doors-and-louvers", "dark", "superstructure"), N = new T(h, "House.open-stairs", "steel", "superstructure");
  for (let x = 0; x < c; x++) {
    const S = b + x * d, k = f - (x >= 3 ? 1 : 0), q = e - (x >= 3 ? 1 : 0);
    x === 0 ? i.box([l, 0, S + d / 2 - 0.15], [q, k, d + 0.3]) : (i.box([l, 0, S + d / 2], [q, k, d]), u.box([l, 0, S + 0.08], [q + 2.6, k + 2.4, 0.2]), g.box([l, 0, S + 0.23], [q + 2.5, k + 2.3, 0.1]));
    for (const Z of [-1, 1]) {
      const J = Z * (k / 2 + 0.055);
      for (let it = 0; it < 9; it++) {
        const ct = l - q / 2 + 2 + it * (q - 4) / 8;
        y.box([ct, J, S + 2], [1.17, 0.1, 1.12]), p.box([ct, J + Z * 0.06, S + 2], [1, 0.04, 0.94]), y.box([ct, J + Z * 0.09, S + 2], [0.045, 0.06, 0.94]);
      }
      z.rail([[l - q / 2 - 1, Z * (k / 2 + 1), S + 0.26], [l + q / 2 + 1, Z * (k / 2 + 1), S + 0.26]], 1.05, 2, 0.029), A.box([l + q / 2 - 2, J, S + 1.17], [0.9, 0.06, 2.1]), y.box([l + q / 2 - 2.32, J + Z * 0.1, S + 1.2], [0.035, 0.06, 0.3]);
      const W = l - q / 2 - 0.7, rt = Z * (k / 2 + 2.05);
      let X = [W, rt, S + 0.28], at = [W + 5.2, rt, S + d + 0.28];
      x % 2 === 1 && (X = [W + 5.2, rt, S + 0.28], at = [W, rt, S + d + 0.28]), Ot(N, z, X, at, 1.15), u.box([at[0], rt, S + d + 0.1], [1.8, 1.7, 0.2]);
    }
    for (const Z of [-1, 1]) {
      const J = l + Z * (q / 2 + 0.03);
      for (let W = -10; W <= 10; W += 3) p.box([J, W, S + 2], [0.05, 1.12, 1]);
    }
  }
  const o = n.bridge_width, a = e - 1, r = n.bridge_height, t = l + a / 2, s = l - a / 2, w = [[s, -o / 2], [t - 2, -o / 2], [t, -o / 2 + 3], [t, o / 2 - 3], [t - 2, o / 2], [s, o / 2]], M = [...w.map(([x, S]) => [x, S, m]), ...w.map(([x, S]) => [x, S, m + r])], _ = w.length, R = [Array.from({ length: _ }, (x, S) => _ - 1 - S), Array.from({ length: _ }, (x, S) => _ + S)];
  for (let x = 0; x < _; x++) R.push([x, (x + 1) % _, (x + 1) % _ + _, x + _]);
  h.meshObject("House.bridge-envelope", M, R, "white", "superstructure", !1), u.box([l, 0, m + 0.09], [a + 1, n.bridge_wingspan, 0.26]), g.box([l, 0, m + 0.29], [a + 0.8, n.bridge_wingspan - 0.3, 0.14]);
  for (let x = 0; x < 14; x++) {
    const S = -10 + x * 1.6;
    p.box([t + 0.035, S, m + 2.2], [0.06, 1.4, 1.38]), y.box([t + 0.13, S, m + 1.45], [0.2, 1.6, 0.1]);
  }
  for (const x of [-1, 1]) {
    for (let k = 0; k < 11; k++) p.box([s + 1.6 + k * 1.85, x * (o / 2 + 0.04), m + 2.15], [1.55, 0.06, 1.35]);
    const S = x * (n.bridge_wingspan / 2 - 2);
    i.box([t - 4.5, S, m + 1.3], [7.3, 3.7, 2.4]), p.box([t - 0.81, S, m + 1.7], [0.05, 3, 1.2]), p.box([t - 4.5, x * (n.bridge_wingspan / 2 - 0.12), m + 1.7], [6.4, 0.05, 1.2]), u.box([t - 4.5, S, m + 2.55], [7.8, 4.2, 0.23]), z.rail([[s - 0.2, x * (n.bridge_wingspan / 2 - 0.12), m + 0.4], [t - 8.4, x * (n.bridge_wingspan / 2 - 0.12), m + 0.4]], 1.05, 2, 0.03), i.beam([l, x * (f / 2 - 1), m - 4.5], [l + 2, x * (n.bridge_wingspan / 2 - 1), m - 0.05], 0.22, 6);
  }
  const V = m + r;
  u.box([l, 0, V + 0.12], [a + 1.2, o + 1.2, 0.24]), g.box([l, 0, V + 0.3], [a + 1, o + 1, 0.12]), z.rail([[s, -o / 2, V + 0.4], [t, -o / 2, V + 0.4], [t, o / 2, V + 0.4], [s, o / 2, V + 0.4], [s, -o / 2, V + 0.4]], 1.05, 2.2, 0.028);
  const P = n.funnel_x, C = n.funnel_base_z, H = n.funnel_height, G = O(P);
  h.box("Funnel.engine-casing", [P, 0, (G + C) / 2], [8.4, 9.4, C - G], "white", "superstructure", 0.05), h.box("Funnel.housing", [P, 0, C + (H - 0.5) / 2], [8.4, 9.4, H - 0.5], "white", "superstructure", 0.18), h.box("Funnel.red-cap", [P, 0, C + H - 0.9], [8.5, 9.5, 1.9], "red", "superstructure", 0.15);
  const E = new T(h, "Funnel.exhausts", "dark", "superstructure");
  for (const [x, S] of [[P - 2, -2], [P - 2, 2], [P + 1.6, -2], [P + 1.6, 2]]) E.beam([x, S, C + H], [x, S, C + H + 2], 0.55, 20);
  for (const x of [-1, 1]) {
    A.box([P, x * 4.75, C + 5.4], [6.4, 0.08, 4.1]);
    for (let S = 0; S < 16; S++) y.box([P, x * 4.84, C + 3.5 + S * 0.25], [6.4, 0.15, 0.075]);
    z.rail([[P - 4.5, x * 5.1, C + 2.2], [P + 4.5, x * 5.1, C + 2.2]], 1, 2, 0.03), u.box([P, x * 5.15, C + 2.1], [9.4, 1.4, 0.18]);
  }
  const j = new T(h, "Navigation.main-mast", "white", "superstructure"), U = new T(h, "Navigation.aerials", "dark", "superstructure"), $ = l + 3, tt = V + 12.3;
  j.beam([$, 0, V], [$, 0, tt], 0.23, 16);
  for (const x of [-2.2, 2.2]) j.beam([$ - 2, x, V], [$, 0, V + 5], 0.12, 10);
  for (const [x, S] of [[7.3, 8.2], [10.4, 5.4]]) j.beam([$, -S / 2, V + x], [$, S / 2, V + x], 0.1, 12);
  const Y = new T(h, "Navigation.satellite-domes", "white", "superstructure");
  for (const x of [-5.5, 5.5])
    j.beam([l - 4, x, V], [l - 4, x, V + 2], 0.18, 12), Y.sphere([l - 4, x, V + 2.55], [1.05, 1.05, 1.2], 40, 24);
  Y.finish(!0);
  for (let x = 0; x < 7; x++) {
    const S = -9.2 + x * 3.2;
    U.beam([t + 0.11, S, m + 1.56], [t + 0.11, S + 0.42, m + 2.6], 0.018, 6);
  }
  for (const x of [-1, 1]) {
    const S = x * (n.bridge_wingspan / 2 - 2);
    A.box([t - 3.3, S, m + 1], [1.2, 0.8, 0.85]), p.box([t - 3.1, S, m + 1.5], [0.8, 0.55, 0.08]);
  }
  for (const [x, S] of [[l + 6, -8], [l + 6, 8], [l - 5, 0]]) U.beam([x, S, V], [x, S, V + 4.5], 0.035, 8);
  Ct(j, z, $ + 0.33, 0, V, tt, 0.45, !1);
  for (const [x, S, k] of [[l + 1, -4, V + 3.4], [l + 1, 4, V + 4.6]])
    j.beam([x, S, V], [x, S, k], 0.13, 12), j.box([x, S, k], [3.4, 0.32, 0.18]);
  co(h, "House.front-name", "GREENERGY OCEAN", [t + 0.12, 0, m + 0.72], 0.6), [i, u, g, p, y, z, A, N, E, j, U].forEach((x) => x.finish());
}
const gt = Tt;
function fo(h) {
  const n = '"STHeiti Light","STHeiti","PingFang SC","Arial Unicode MS",sans-serif', l = '"Arial","Helvetica Neue",sans-serif', e = h.group("equipment");
  for (const c of [-1, 1]) {
    e.add(
      zt(
        `Hull.identity.${c}`,
        c,
        111.5,
        12.7,
        28,
        5.2,
        [
          { text: "绿能瀛", yFrac: 0.25, sizePx: 1.8, font: n, color: "#e6ebe0" },
          { text: "GREENERGY OCEAN", yFrac: 0.75, sizePx: 1.45, font: l, weight: "700", color: "#e6ebe0" }
        ],
        (u, g) => bt(u, g, c)[1] * c - 0.015,
        0.03,
        28,
        8
      )
    );
    for (const u of [-65, 25, 99]) {
      e.add(
        zt(
          `Hull.tug.${c}.${u}`,
          c,
          u,
          3.1,
          2.2,
          1,
          [{ text: "TUG", yFrac: 0.5, sizePx: 0.55, font: l, weight: "700", color: "#e6ebe0" }],
          (p, y) => bt(p, y, c)[1] * c,
          0.025,
          6,
          3
        )
      );
      const g = new T(h, `Hull.tug-brackets.${c}.${u}`, "marking", "equipment");
      for (const p of [u - 0.95, u + 0.95]) {
        const y = bt(p, 3.1, c);
        g.beam([y[0], y[1], 2.7], [y[0], y[1], 3.5], 0.023, 4);
      }
      g.finish();
    }
    for (const u of [140, -120])
      e.add(
        zt(
          `Hull.draft.${c}.${u}`,
          c,
          u,
          -0.5,
          1.2,
          2.5,
          [0, 1, 2, 3, 4, 5].map((g) => ({
            text: String(15 - g),
            yFrac: 0.1 + g * 0.16,
            sizePx: 0.28,
            font: l,
            weight: "700",
            color: "#e6ebe0"
          })),
          (g, p) => bt(g, p, c)[1] * c - 0.026,
          0.028,
          6,
          12
        )
      );
    const m = bt(0, 1, c), i = new T(h, `Hull.loadline.${c}`, "marking", "equipment");
    Q(i, m, 0.34, 0.035, [0, c, 0], 24), i.beam([-1.1, m[1], 1], [1.1, m[1], 1], 0.035, 4), i.finish();
  }
  const f = Dt(1024, 280, (c, m, i) => {
    c.clearRect(0, 0, m, i), c.fillStyle = "#e6ebe0", c.textAlign = "center", c.textBaseline = "middle", c.font = `700 82px ${l}`, c.fillText("GREENERGY OCEAN", m / 2, 82), c.font = `600 50px ${l}`, c.fillText("SINGAPORE", m / 2, 200);
  }), b = new v.MeshStandardMaterial({
    name: "Hull.transom-name.mat",
    color: 16777215,
    transparent: !0,
    alphaTest: 0.2,
    roughness: 0.5,
    polygonOffset: !0,
    polygonOffsetFactor: -2,
    side: v.DoubleSide,
    ...f ? { map: f } : { opacity: 0 }
  }), d = new v.Mesh(new v.PlaneGeometry(17.5, 4.8), b);
  d.name = "Hull.transom-name", d.position.set(-149.55, 0, 11.85), d.quaternion.setFromRotationMatrix(new v.Matrix4().set(0, 0, -1, 0, -1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1)), e.add(d);
}
function uo(h) {
  const n = new T(h, "Deck.perimeter-rails", "rail", "equipment"), l = new T(h, "Deck.safety-stripes", "yellow", "equipment"), e = new T(h, "Deck.steel-equipment", "steel", "equipment"), f = new T(h, "Deck.mooring-machines", "machine", "equipment"), b = new T(h, "Deck.ropes-and-recesses", "dark", "equipment"), d = new T(h, "Deck.white-equipment", "white", "equipment"), c = new T(h, "Deck.mooring-cable", "rope", "equipment"), m = new T(h, "Deck.fire-stations", "red", "equipment");
  for (const o of [-1, 1]) {
    const a = [];
    for (let t = 2; t < 176; t += 2) {
      const s = I(t / 180, 1, o);
      s[0] < 138 && a.push([s[0], s[1] - o * 0.18, s[2] + 0.09]);
    }
    const r = I(175 / 180, 1, o);
    r[0] < 138 && a.push([r[0], r[1] - o * 0.18, r[2] + 0.09]), n.rail(a, 1.05, 3.6, 0.03);
    for (let t = 0; t < a.length - 1; t++) {
      const s = a[t], w = a[t + 1];
      l.beam([s[0], s[1] - o * 0.45, s[2]], [w[0], w[1] - o * 0.45, w[2]], 0.028, 4);
    }
  }
  for (const [o, a] of gt.mooring.winches) {
    const r = O(o);
    e.box([o, a, r + 0.22], [4.6, 3.8, 0.4]);
    for (const t of [o - 1.3, o + 1.3])
      f.box([t, a, r + 0.85], [0.35, 2.2, 1.5]), f.beam([t - 0.13, a, r + 1.55], [t + 0.13, a, r + 1.55], 1.03, 24);
    b.beam([o - 1.14, a, r + 1.55], [o + 1.14, a, r + 1.55], 0.75, 24), f.box([o + 2.2, a, r + 0.95], [1.25, 1.65, 1.3]), f.beam([o + 2.2, a - 0.6, r + 1.2], [o + 2.2, a + 0.6, r + 1.2], 0.55, 16);
    for (let t = 0; t < 10; t++) Q(c, [o - 1.1 + t * 0.24, a, r + 1.55], 0.77, 0.039, [1, 0, 0], 10);
    for (let t = 0; t < 6; t++) f.box([o + 2.2, a - 0.64 + t * 0.25, r + 1.08], [1.31, 0.07, 0.88]);
    e.beam([o + 1.45, a, r + 1.5], [o + 2.2, a, r + 1.5], 0.19, 16), f.box([o - 2, a - 1.6, r + 0.6], [0.55, 0.65, 0.75]), e.beam([o - 2, a - 1.6, r + 0.9], [o - 2, a - 1.6, r + 1.7], 0.055, 8), Q(e, [o - 2, a - 1.6, r + 1.8], 0.23, 0.035, [0, 1, 0], 20);
    for (const t of [-1.4, 1.4]) f.beam([o - 1.8, a + t, r + 0.3], [o - 1.8, a + t, r + 1.6], 0.12, 10);
  }
  for (const o of gt.mooring.bollards_x)
    for (const a of [-1, 1]) {
      const r = a * (Ht(o) - 1), t = O(o);
      f.box([o, r, t + 0.16], [2.6, 1, 0.3]);
      for (const s of [o - 0.75, o + 0.75])
        f.beam([s, r, t + 0.3], [s, r, t + 1.1], 0.23, 16), f.box([s, r, t + 1.15], [0.7, 0.6, 0.13]);
      Q(e, [o + 1.9, r, t + 0.6], 0.41, 0.12, [0, a, 0], 24);
    }
  for (const o of [-1, 1]) {
    const [a, r, t] = bt(132, 10, o);
    b.box([a, r, t], [0.9, 0.14, 1.9]), e.beam([a, r + o * 0.17, t + 0.7], [a + 0.25, r + o * 0.38, t - 1.15], 0.24, 12), e.box([a + 0.2, r + o * 0.4, t - 1.2], [1, 0.75, 0.62]);
    for (const w of [-1, 1]) {
      const M = a + w * 0.25, _ = a + w * 1.38;
      e.beam([M, r + o * 0.4, t - 1.25], [_, r + o * 0.65, t - 1.55], 0.27, 10);
      const R = [
        [-0.4, 0.3, -1.7],
        [0.65, 0.3, -1.7],
        [0.24, 0.04, -0.3],
        [-0.3, 0.04, -0.55],
        [-0.4, 0.62, -1.7],
        [0.65, 0.62, -1.7],
        [0.24, 0.29, -0.3],
        [-0.3, 0.29, -0.55]
      ].map(([V, P, C]) => [_ + w * V, r + o * P, t + C]);
      e.add(R, [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]);
    }
    const s = Array.from({ length: 25 }, (w, M) => I((138 + 11.5 * M / 24 + 149.5) / 299, 1, o));
    for (let w = 0; w < s.length - 1; w++) {
      const M = s[w], _ = s[w + 1], R = w === 3 || w === 4 || w === 10 || w === 11 ? [[0, 0.28], [0.85, 1.13]] : [[0, 1.13]];
      for (const [V, P] of R) {
        const C = [];
        for (const H of [0.05, 0.19])
          for (const [G, E] of [[M, V], [_, V], [_, P], [M, P]])
            C.push([G[0], G[1] - o * H, G[2] + E]);
        f.add(C, [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]);
      }
      f.beam([M[0], M[1] - o * 0.1, M[2] + 1.13], [_[0], _[1] - o * 0.1, _[2] + 1.13], 0.07, 6), w % 3 === 0 && f.beam([M[0], M[1] - o * 0.5, M[2] + 0.08], [M[0], M[1] - o * 0.2, M[2] + 0.99], 0.07, 4);
    }
    for (let w = 0; w < 44; w++) {
      const M = w / 43, _ = 130 + 7 * M, R = o * (6 + 4 * M), V = O(_) + 0.09 + 0.12 * (1 - M);
      Q(b, [_, R, V], 0.14, 0.041, w % 2 ? [0, 0, 1] : [0, 1, 0], 12);
    }
    b.beam([137, o * 10, O(137) + 0.02], [137, o * 10, O(137) + 0.12], 0.45, 20);
  }
  const i = gt.foremast, u = i.x, g = L(u), p = i.top_z - g;
  d.beam([u, 0, g], [u, 0, g + p], 0.3, 20);
  for (const o of [-2, 2]) d.beam([u + 1, o, g], [u, 0, g + 7], 0.16, 10);
  d.box([u, 0, g + p - 1.5], [3.3, 4, 0.18]), n.rail([[u - 1.6, -2, g + p - 1.4], [u + 1.6, -2, g + p - 1.4], [u + 1.6, 2, g + p - 1.4], [u - 1.6, 2, g + p - 1.4], [u - 1.6, -2, g + p - 1.4]], 1, 1.7, 0.032), Ct(d, n, u + 0.5, 0, g, g + p - 1.4, 0.55, !0);
  for (const o of [-1.1, 0, 1.1]) b.box([u, o, g + p], [0.42, 0.42, 0.5]);
  const y = gt.lifeboats, z = new T(h, "Lifesaving.enclosed-boats", "orange", "equipment"), A = new T(h, "Lifesaving.windows", "glass", "equipment"), N = [[-0.5, 0.08], [-0.42, 0.7], [-0.28, 1], [0.23, 1], [0.4, 0.72], [0.5, 0.05]];
  for (const o of [-1, 1]) {
    const a = y.x, r = o * y.y, t = y.z, s = y.length, w = y.beam / 2, M = y.height / 2, _ = 24, R = [];
    for (const [P, C] of N)
      for (let H = 0; H < _; H++) {
        const G = K * H / _;
        R.push([a + P * s, r + w * C * Math.cos(G), t + M * C * Math.sin(G)]);
      }
    const V = [Array.from({ length: _ }, (P, C) => _ - 1 - C), Array.from({ length: _ }, (P, C) => (N.length - 1) * _ + C)];
    for (let P = 0; P < N.length - 1; P++)
      for (let C = 0; C < _; C++) V.push([P * _ + C, P * _ + (C + 1) % _, (P + 1) * _ + (C + 1) % _, (P + 1) * _ + C]);
    z.add(R, V, !0), z.sphere([a + 0.4, r, t + 0.6], [2.8, 1.3, 1.1], 24, 12);
    for (const P of [a - 1.5, a - 0.35, a + 0.8, a + 1.95]) A.box([P, r + o * 1.14, t + 1], [0.83, 0.07, 0.6]);
    d.box([a, r, t - 2.25], [11.5, 4.7, 0.24]);
    for (const P of [a - 3, a + 3])
      d.beam([P, r - o * 2, t - 2.2], [P, r - o * 2, t + 3], 0.19, 12), d.beam([P, r - o * 2, t + 3], [P, r, t + 3.7], 0.19, 12), c.beam([P, r, t + 3.7], [P, r, t + 1], 0.022, 6);
    n.rail([[a - 5.6, r + o * 2.2, t - 2.1], [a + 5.6, r + o * 2.2, t - 2.1]], 1.05, 2.2, 0.03);
  }
  for (const o of [-1, 1]) {
    const a = gt.cranes, r = a.manifold_x, t = o * 18.4, s = O(r), w = a.boom_length;
    d.beam([r, t, s], [r, t, s + 4], 0.55, 24), d.box([r, t, s + 4.3], [1.9, 1.8, 1.8]);
    for (const M of [-0.45, 0.45]) d.beam([r, t + M, s + 4.8], [r - w, t + M, s + 6.4], 0.2, 10);
    b.beam([r - 0.8, t, s + 3.8], [r - w * 0.65, t, s + 5.8], 0.14, 12), c.beam([r, t, s + 5.5], [r - w, t, s + 6.9], 0.026, 6), c.beam([r - w, t, s + 6.9], [r - w, t, s + 2.5], 0.026, 6), Q(e, [r - w, t, s + 2.3], 0.17, 0.06, [0, 1, 0], 16);
  }
  for (const o of [-95, -50, 0, 50, 96, 123])
    for (const a of [-1, 1]) {
      const r = a * (Ht(o) - 1.4), t = O(o);
      m.box([o, r, t + 0.75], [0.5, 0.55, 1.4]), d.box([o + 1, r, t + 0.8], [0.55, 0.55, 1.5]), d.beam([o + 2, r, t], [o + 2, r, t + 1.4], 0.16, 12), d.sphere([o + 2, r, t + 1.45], [0.34, 0.28, 0.17], 16, 8);
    }
  [n, l, e, f, b, d, c, m, A].forEach((o) => o.finish()), z.finish(!0), fo(h);
}
function ho(h) {
  const n = gt.propulsion, l = [], e = [];
  for (const [f, b] of Object.entries(n.sides)) {
    const d = b * n.shaft_y, c = n.shaft_z, m = n.propeller_x, i = n.radius, u = new T(h, `Propulsion.shaft.${f}`, "steel", "propulsion");
    u.beam([n.shaft_front_x, d, c], [m + 0.35, d, c], 0.4, 20), u.finish();
    const g = kt(`ACT.Propeller.${f}`, h.group("propulsion"), [m, d, c]), p = new T(h, `Propulsion.hub.${f}`, "bronze", "propulsion", g.content);
    p.sphere([0, 0, 0], [0.85, 0.62, 0.62], 24, 14), p.finish(!0);
    const y = 18, z = 10, A = [], N = [];
    for (let _ = 0; _ < n.blades; _++) {
      const R = A.length;
      for (let V = 0; V <= y; V++) {
        const P = V / y, C = 0.48 + (i - 0.48) * P, H = _ * K / n.blades + b * 0.55 * P, G = 0.24 + 1.5 * Math.sin(Math.PI * P) ** 0.65;
        for (let E = 0; E <= z; E++) {
          const j = E / z - 0.5, U = H + j * G / C, $ = b * (j * (1.15 - 0.65 * P) + 0.15 * Math.sin(Math.PI * (j + 0.5)));
          A.push([$, C * Math.cos(U), C * Math.sin(U)]);
        }
      }
      for (let V = 0; V < y; V++)
        for (let P = 0; P < z; P++)
          N.push([R + V * (z + 1) + P, R + (V + 1) * (z + 1) + P, R + (V + 1) * (z + 1) + P + 1, R + V * (z + 1) + P + 1]);
    }
    const o = Wt(A, N, 0.07);
    h.meshObject(`Propulsion.screw.${f}`, o.verts, o.faces, "bronze", "propulsion", !0, void 0, g.content), l.push({ label: f, side: b, node: g.joint });
    const a = kt(`ACT.Rudder.${f}`, h.group("propulsion"), [n.rudder_x, d, n.rudder_z]), r = [], t = 40, s = n.rudder_chord;
    for (const [_, R] of [[-4.35, 0.76], [n.rudder_halfheight, 1]])
      for (let V = 0; V < t; V++) {
        const P = V * K / t;
        r.push([s / 2 * Math.cos(P) * R, 0.36 * Math.sin(P) * (1 + 0.28 * Math.cos(P)), _]);
      }
    const w = [Array.from({ length: t }, (_, R) => t - 1 - R), Array.from({ length: t }, (_, R) => t + R)];
    for (let _ = 0; _ < t; _++) w.push([_, (_ + 1) % t, (_ + 1) % t + t, _ + t]);
    h.meshObject(`Propulsion.rudder.${f}`, r, w, "antifouling", "propulsion", !0, void 0, a.content);
    const M = new T(h, `Propulsion.rudder-stock.${f}`, "steel", "propulsion");
    M.beam([n.rudder_x, d, n.rudder_z + n.rudder_halfheight - 0.15], [n.rudder_x, d, 4], 0.24, 16), M.finish(), e.push({ label: f, side: b, node: a.joint });
  }
  return { props: l, rudders: e };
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
  const l = Qt("LNG_CHANGHENG_CONTRACT_FRAME");
  n.add(l);
  const e = new De(l, h?.coatingResolution ?? 256);
  Je(e);
  const f = ao(e);
  io(e), lo(e), uo(e);
  const { props: b, rudders: d } = ho(e);
  n.updateMatrixWorld(!0);
  const c = new te();
  for (const s of po) {
    const w = e.componentGroups.get(s.id);
    w && c.register(s.id, s.label, s.category, w, s.explode);
  }
  const m = [
    { id: "rudderPortDeg", label: "左舷舵角", min: -35, max: 35, step: 1, defaultValue: 0, unit: "°" },
    { id: "rudderStarboardDeg", label: "右舷舵角", min: -35, max: 35, step: 1, defaultValue: 0, unit: "°" },
    { id: "propRpmScale", label: "推进转速倍率", min: 0, max: 2, step: 0.1, defaultValue: 1, unit: "x" }
  ], i = {
    rudderPortDeg: 0,
    rudderStarboardDeg: 0,
    propRpmScale: 1
  }, u = () => {
    for (const s of d) {
      const w = s.label === "port" ? i.rudderPortDeg : i.rudderStarboardDeg;
      s.node.rotation.y = v.MathUtils.degToRad(w);
    }
  }, g = () => {
    for (const s of b) s.node.rotation.set(0, 0, 0);
    for (const s of d) s.node.rotation.set(0, 0, 0);
    u();
  }, p = new ee(i, g), y = [];
  for (const s of b)
    y.push({
      id: `ACT.Propeller.${s.label}`,
      label: s.label === "port" ? "左舷螺旋桨旋转" : "右舷螺旋桨旋转",
      duration: 4,
      loop: !0,
      apply: (w, M) => {
        const _ = M.propRpmScale ?? 1;
        s.node.rotation.z = s.side * (w / 4) * K * _;
      }
    });
  for (const s of d)
    y.push({
      id: `ACT.Rudder.${s.label}`,
      label: s.label === "port" ? "左舷舵偏转演示" : "右舷舵偏转演示",
      duration: 6,
      loop: !0,
      apply: (w) => {
        const M = 28 * Math.sin(w / 6 * K);
        s.node.rotation.y = v.MathUtils.degToRad(M);
      }
    });
  y.push({
    id: "all_propulsion",
    label: "全船双桨双舵联合演示",
    duration: 6,
    loop: !0,
    apply: (s, w) => {
      const M = w.propRpmScale ?? 1;
      for (const R of b) R.node.rotation.z = R.side * (s / 2) * K * M;
      const _ = 25 * Math.sin(s / 6 * K);
      for (const R of d) R.node.rotation.y = v.MathUtils.degToRad(_);
    }
  }), y.push({
    id: "explode_demo",
    label: "全组件拆解演示",
    duration: 8,
    loop: !0,
    apply: (s) => c.setExplode(0.5 - 0.5 * Math.cos(s / 8 * K))
  });
  for (const s of y) p.register(s);
  const z = (s, w) => {
    i[s] = w, u();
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
    registry: c,
    propulsionAnchors: N,
    channels: ["rudderDeg", "rudderPortDeg", "rudderStarboardDeg", "propPortRpm", "propStarboardRpm", "propRpmScale"],
    onChannel: (s, w) => {
      if (s === "rudderDeg") {
        for (const M of d) M.node.rotation.y = v.MathUtils.degToRad(w);
        return !0;
      }
      if (s === "rudderPortDeg" || s === "rudderStarboardDeg")
        return z(s, w), !0;
      if (s === "propPortRpm") {
        const M = b.find((_) => _.label === "port");
        return M && (M.node.rotation.z = w), !0;
      }
      if (s === "propStarboardRpm") {
        const M = b.find((_) => _.label === "starboard");
        return M && (M.node.rotation.z = -w), !0;
      }
      return s === "propRpmScale" ? (z(s, w), !0) : !1;
    },
    onTelemetry: (s) => {
      const w = typeof s.dtSec == "number" && Number.isFinite(s.dtSec) ? Math.max(0, s.dtSec) : 0, M = s.advancing !== !1, _ = s.rudderPortDeg ?? s.rudderDeg, R = s.rudderStarboardDeg ?? s.rudderDeg;
      for (const H of d) {
        const G = H.label === "port" ? _ : R;
        typeof G == "number" && Number.isFinite(G) && (H.node.rotation.y = v.MathUtils.degToRad(G));
      }
      if (M && w > 0) {
        const H = typeof s.speedMps == "number" ? s.speedMps / 9.8 * 90 : 0;
        for (const G of b) {
          const E = G.label === "port" ? s.propPortRpm ?? s.propRpm ?? H : s.propStarboardRpm ?? s.propRpm ?? H;
          G.node.rotation.z += G.side * E * (K / 60) * w;
        }
      }
      const V = typeof s.tankFillRatio == "number" && Number.isFinite(s.tankFillRatio), P = typeof s.sloshHeightM == "number" && Number.isFinite(s.sloshHeightM), C = typeof s.tankSloshTiltRad == "number" && Number.isFinite(s.tankSloshTiltRad);
      if (V || P || C) {
        const H = v.MathUtils.clamp(s.tankFillRatio ?? 0.7, 0.08, 1), G = Math.max(0, s.sloshHeightM ?? 0), E = v.MathUtils.clamp(G / 1.8, 0, 1), j = C ? s.tankSloshTiltRad : Math.sin((s.elapsedSec ?? 0) * 1.45) * 0.24 * E;
        for (const U of f) {
          const $ = 1 - U.tankIndex * 0.12;
          U.fillBar.scale.x = 0.2 + 0.8 * H, U.fillBar.rotation.x = v.MathUtils.clamp(j * $, -0.45, 0.45), U.sloshMat.color.setHex(E > 0.65 ? 16347926 : E > 0.3 ? 16498468 : 3718648), U.sloshMat.emissive.setHex(E > 0.65 ? 15357964 : E > 0.3 ? 14251782 : 165063), U.sloshMat.emissiveIntensity = 0.35 + E * 0.75;
        }
      }
    }
  });
  h?.qualityTier && a.setQualityTier(h.qualityTier);
  const r = () => {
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
    registry: c,
    animator: p,
    rig: a,
    propulsionAnchors: N,
    controls: m,
    controlValues: i,
    setControl: z,
    setExplode: (s) => c.setExplode(s),
    exportGLB: () => se(t),
    dispose: r
  };
  return t;
}
export {
  _o as createPureLngShip
};
