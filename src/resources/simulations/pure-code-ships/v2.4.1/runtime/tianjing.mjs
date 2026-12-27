import * as S from "three";
import { p as Go, S as ro, W as Fo, X as vo, Y as Uo, g as j, x as Eo, z as Wo, A as Lo, E as uo, B as Ho, G as k, D as U, C as jo, F as Ko, H as qo, I as Qo, J as ko, s as Yo, j as Xo, k as Zo, P as ot, l as tt, n as et, e as nt, T as _o } from "./chunks/teachingInternalsKit-DTzMJLD0.mjs";
import "three/examples/jsm/utils/BufferGeometryUtils.js";
import { b as st } from "./chunks/offsetHull-DKHQ9wYd.mjs";
import { s as rt } from "./chunks/surfaceNormals-slrccp14.mjs";
const at = { hull_length: 120, half_beam: 11.5, keel_z: -5.48, main_deck_z: 3.2, paint_boundary_z: 0.15 }, ct = [-60, -53, -40, -20, 0, 20, 38, 50, 60], it = [10.2, 11, 11.5, 11.5, 11.5, 11.5, 11.3, 10.5, 8.6], lt = [8.4, 10, 10.9, 11.2, 11.2, 11.1, 10, 7.9, 5.2], dt = [6.2, 7.8, 9, 9.4, 9.4, 9.2, 8, 5.8, 3.6], ft = [-3.4, -4.8, -5.48, -5.48, -5.48, -5.48, -5.1, -4.2, -3.2], ht = [3.2, 3.2, 3.2, 3.2, 3.2, 3.2, 5.5, 6.2, 6.2], ut = { x_range: [38.5, 60], half_width: 3 }, _t = { x_range: [16, 35], halfwidth_lower: 8.2, halfwidth_bridge: 10.1, lower_z: 3.2, floor_z: [3.2, 6.2, 9.2, 12.2, 15.2], bridge_top_z: 18.4, roof_z: 18.9 }, pt = { trunnion: [40, 0, 3.8], length: 38, halfwidth: 2.2, beam_depth: 1.8, reference_pitch_deg: 15, teaching_pitch_deg: [-55, 15], cutter_radius: 1.5, cutter_length: 1.8 }, bt = { reference_x: -54, port_y: 9.2, starboard_y: -9.2, radius: 0.9, z_range: [-7.5, 27], teaching_stroke: [0, 2], vertical_demo_translation: [-5, 0], reference_carriage_q: 0 }, mt = { forward_base: [-25, -8.8, 3.2], middle_base: [-36, 8.8, 3.2], boom_length: 15, pedestal_height: 4, boom_luff_demo_deg: [10, 50], note: "A/B relative labels only; 11m proposed stagger is not an as-built fact or minimum separation. User rejected the claim that the top cranes were exactly mirrored." }, gt = { outer_radius: 0.65, main_route: [[39, 0, 3.8], [37.2, 0, 3.8], [37.2, 9.3, 7.2], [13, 9.3, 7.2], [9, 2.5, 5], [-44, 2.5, 5]] }, Tt = { shaft_x: -53.5, shaft_y: 6.1, shaft_z: -3.3, prop_radius: 1.7, rudder_x: -57.5, prop_blades: 4, tunnel_radius: 2.08, tunnel_x_range: [-61, -48] }, xt = {
  global: at,
  longitudinal_controls: ct,
  deck_halfwidth: it,
  dwl_halfwidth: lt,
  bilge_halfwidth: dt,
  keel_z_controls: ft,
  deck_z_controls: ht,
  bow_slot: ut,
  deckhouse: _t,
  ladder: pt,
  spuds: bt,
  cranes: mt,
  pipe: gt,
  propulsion: Tt
}, yt = 0.65, wt = { hull: { seed: 4127, tile_m: [16, 8], panels_per_tile: [3, 5], color_variation: 0.16, fine_color: 0.024, weld_color: -0.025, streak_color: 0.012, rough_variation: 0.14, height_m: 15e-4 }, red: { seed: 4144, tile_m: [16, 8], panels_per_tile: [3, 5], color_variation: 0.24, fine_color: 0.024, weld_color: -0.025, streak_color: 0, rough_variation: 0.14, height_m: 2e-3 }, deck: { seed: 4161, tile_m: [8, 8], panels_per_tile: [0, 0], color_variation: 0.19, fine_color: 0.024, weld_color: -0.025, streak_color: 0, rough_variation: 0.14, height_m: 9e-4 }, white: { seed: 4178, tile_m: [12, 8], panels_per_tile: [0, 0], color_variation: 0.12, fine_color: 0.024, weld_color: -0.025, streak_color: 0.012, rough_variation: 0.14, height_m: 6e-4 }, yellow: { seed: 4195, tile_m: [8, 8], panels_per_tile: [0, 0], color_variation: 0.15, fine_color: 0.024, weld_color: -0.025, streak_color: 0, rough_variation: 0.14, height_m: 8e-4 } }, Mt = {
  normal_scale: yt,
  materials: wt
}, io = Mt, Vo = Object.keys(io.materials), Co = (n) => io.materials[n]?.tile_m ?? [8, 8];
function Jt(n) {
  let a = n >>> 0;
  return () => {
    a = a + 1831565813 >>> 0;
    let e = a;
    return e = Math.imul(e ^ e >>> 15, e | 1), e ^= e + Math.imul(e ^ e >>> 7, e | 61), ((e ^ e >>> 14) >>> 0) / 4294967296;
  };
}
const St = (n) => n <= 31308e-7 ? n * 12.92 : 1.055 * n ** (1 / 2.4) - 0.055;
function yo(n, a, e) {
  const c = new S.DataTexture(n, a, a, S.RGBAFormat, S.UnsignedByteType);
  return c.wrapS = c.wrapT = S.RepeatWrapping, c.magFilter = S.LinearFilter, c.minFilter = S.LinearMipmapLinearFilter, c.generateMipmaps = !0, c.anisotropy = 8, c.colorSpace = e ? S.SRGBColorSpace : S.NoColorSpace, c.needsUpdate = !0, c;
}
function Dt(n, a, e, c, t, i = 256) {
  const r = io.materials[n];
  if (!r) return;
  const l = Jt(r.seed), f = [];
  for (const [M, D] of [[1, 0.5], [2, 0.27], [4, 0.13], [9, 0.07]])
    for (let w = 0; w < 5; w++) {
      const b = 1 + Math.floor(l() * (M + 1)), h = 1 + Math.floor(l() * (M + 1)), J = l() * Math.PI * 2, v = new Float32Array(i), E = new Float32Array(i), A = new Float32Array(i), O = new Float32Array(i);
      for (let I = 0; I < i; I++) {
        const C = 2 * Math.PI * b * (I / i) + J, $ = 2 * Math.PI * h * (I / i);
        v[I] = Math.sin(C), E[I] = Math.cos(C), A[I] = Math.sin($), O[I] = Math.cos($);
      }
      f.push({ amp: D / 5, su: v, cu: E, sv: A, cv: O });
    }
  const [s, o] = r.panels_per_tile, d = new Uint8Array(i * i * 4), m = new Uint8Array(i * i * 4), u = new Uint8Array(i * i * 4), p = new Float32Array(i * i), g = new Float32Array(i * i), _ = new Float32Array(i * i), x = new Float32Array(i * i);
  for (let M = 0; M < i; M++) {
    const D = M / i, w = o ? Math.exp(-((Math.sin(Math.PI * D * o) / 0.025) ** 2)) : 0;
    for (let b = 0; b < i; b++) {
      const h = b / i;
      let J = 0;
      for (const R of f) J += R.amp * (R.su[b] * R.cv[M] + R.cu[b] * R.sv[M]);
      const v = l() - 0.5, E = s ? Math.exp(-((Math.sin(Math.PI * (h * s + 0.1 * Math.floor(D * o))) / 0.025) ** 2)) : 0, A = Math.max(E, w), O = Math.sin(2 * Math.PI * (h * 23 + 0.035 * Math.sin(D * 5))) * Math.sin(Math.PI * D) ** 2, I = M * i + b;
      g[I] = J, _[I] = v, x[I] = A;
      const C = 1 + r.color_variation * J + r.fine_color * v + r.weld_color * A + r.streak_color * O;
      for (let R = 0; R < 3; R++) d[I * 4 + R] = Math.round(255 * St(Math.min(1, Math.max(0, e[R] * C))));
      d[I * 4 + 3] = 255;
      const $ = Math.min(0.95, Math.max(0.05, t + r.rough_variation * J + 0.015 * v + 0.025 * A));
      m[I * 4] = 255, m[I * 4 + 1] = Math.round($ * 255), m[I * 4 + 2] = Math.round(c * 255), m[I * 4 + 3] = 255, p[I] = r.height_m * (0.5 * J + 0.025 * v + 0.4 * A);
    }
  }
  const y = r.tile_m[0] / i, T = r.tile_m[1] / i;
  for (let M = 0; M < i; M++)
    for (let D = 0; D < i; D++) {
      const w = M * i + D, b = (p[M * i + (D + 1) % i] - p[M * i + (D + i - 1) % i]) / 2, h = (p[(M + 1) % i * i + D] - p[(M + i - 1) % i * i + D]) / 2;
      let J = -b / y, v = -h / T, E = 1;
      const A = Math.hypot(J, v, E);
      J /= A, v /= A, E /= A, u[w * 4] = Math.round((J * 0.5 + 0.5) * 255), u[w * 4 + 1] = Math.round((v * 0.5 + 0.5) * 255), u[w * 4 + 2] = Math.round((E * 0.5 + 0.5) * 255), u[w * 4 + 3] = 255;
    }
  a.map = yo(d, i, !0);
  const P = yo(m, i, !1);
  a.roughnessMap = P, a.metalnessMap = P, a.normalMap = yo(u, i, !1), a.normalScale.set(io.normal_scale, io.normal_scale), a.color.setRGB(1, 1, 1), a.roughness = 1, a.metalness = 1, a.userData.surfaceTile = r.tile_m, a.needsUpdate = !0;
}
function Bo(n, a) {
  const e = n.index ? n.toNonIndexed() : n, c = e.attributes.position, t = new Float32Array(c.count * 2), i = new S.Vector3(), r = new S.Vector3(), l = new S.Vector3(), f = [[1, 2], [0, 2], [0, 1]];
  for (let s = 0; s < c.count / 3; s++) {
    i.fromBufferAttribute(c, s * 3), r.fromBufferAttribute(c, s * 3 + 1), l.fromBufferAttribute(c, s * 3 + 2);
    const o = r.clone().sub(i).cross(l.clone().sub(i)), d = [Math.abs(o.x), Math.abs(o.y), Math.abs(o.z)], m = d[0] >= d[1] && d[0] >= d[2] ? 0 : d[1] >= d[2] ? 1 : 2, [u, p] = f[m], g = a(s);
    for (let _ = 0; _ < 3; _++) {
      const x = [c.getX(s * 3 + _), c.getY(s * 3 + _), c.getZ(s * 3 + _)];
      t[(s * 3 + _) * 2] = x[u] / g[0], t[(s * 3 + _) * 2 + 1] = x[p] / g[1];
    }
  }
  return e.setAttribute("uv", new S.BufferAttribute(t, 2)), e !== n && n.dispose(), e;
}
const V = xt, G = Math.PI * 2, q = (n) => n * Math.PI / 180, Pt = {
  hull: [[8e-3, 0.032, 0.13], 0.18, 0.42],
  red: [[0.255, 0.028, 0.017], 0.05, 0.72],
  deck: [[0.016, 0.085, 0.045], 0.05, 0.75],
  white: [[0.73, 0.76, 0.75], 0.05, 0.47],
  yellow: [[0.62, 0.28, 8e-3], 0.12, 0.43],
  steel: [[0.055, 0.066, 0.078], 0.65, 0.4],
  silver: [[0.36, 0.4, 0.43], 0.75, 0.34],
  glass: [[0.014, 0.055, 0.06], 0.28, 0.2],
  orange: [[0.92, 0.13, 0.022], 0.02, 0.4],
  black: [[7e-3, 0.01, 0.014], 0.03, 0.77],
  bronze: [[0.43, 0.25, 0.072], 0.78, 0.32],
  marking: [[0.85, 0.86, 0.82], 0, 0.63],
  warm_light: [[1, 0.61, 0.22], 0, 0.25],
  nav_red: [[0.5, 5e-3, 2e-3], 0, 0.3],
  nav_green: [[2e-3, 0.4, 0.035], 0, 0.3]
};
function Rt(n = 256) {
  const a = {};
  for (const [e, [c, t, i]] of Object.entries(Pt)) {
    const r = new S.Color().setRGB(c[0], c[1], c[2], S.LinearSRGBColorSpace), l = new S.MeshStandardMaterial({ name: `TJ.${e}`, color: r, metalness: t, roughness: i, side: S.DoubleSide });
    l.shadowSide = S.BackSide, (e === "warm_light" || e === "nav_red" || e === "nav_green") && (l.emissive = r.clone(), l.emissiveIntensity = 2), Vo.includes(e) && Dt(e, l, c, t, i, n), a[e] = l;
  }
  return a;
}
function vt(n, a, e, c, t) {
  const i = 2 * t ** 3 - 3 * t * t + 1, r = t ** 3 - 2 * t * t + t, l = -2 * t ** 3 + 3 * t * t, f = t ** 3 - t * t;
  return n.map((s, o) => i * s + r * e[o] + l * a[o] + f * c[o]);
}
const ao = [
  V.deck_halfwidth,
  V.dwl_halfwidth,
  V.bilge_halfwidth,
  V.keel_z_controls,
  V.deck_z_controls
].map((n) => Go(V.longitudinal_controls, n));
function So(n, a = 1) {
  const e = ao[0](n), c = ao[1](n), t = ao[2](n), i = ao[3](n), r = ao[4](n), l = [[n, 0, i], [n, a * t, i + 0.65], [n, a * c, 0], [n, a * e, r]], f = [[0, a * 6, 0], [0, a * 2.8, 1.8], [0, a * Math.max(0.3, 2 * (e - c)), 3], [0, a * 0.1, 3]];
  return { pts: l, tang: f };
}
function oo(n, a, e, c) {
  const i = { bottom: 0, bilge: 1, topsides: 2 }[a], { pts: r, tang: l } = So(e, 1);
  return vt(r[i], r[i + 1], l[i], l[i + 1], c);
}
const W = (n) => So(n, 1).pts[3][2], no = (n) => So(n, 1).pts[3][1];
function Et(n, a) {
  let e = 0, c = 1;
  for (let t = 0; t < 40; t++) {
    const i = (e + c) / 2;
    oo("port", "topsides", n, i)[2] < a ? e = i : c = i;
  }
  return oo("port", "topsides", n, (e + c) / 2)[1];
}
class At {
  constructor(a = 256, e = "high") {
    this.tier = e, this.mats = Rt(a);
  }
  mats;
  nodes = /* @__PURE__ */ new Map();
  /** (componentId, parent) -> group; registered as components in creation order. */
  componentGroups = [];
  groupIndex = /* @__PURE__ */ new Map();
  group(a, e) {
    const c = `${a}|${e.uuid}`;
    let t = this.groupIndex.get(c);
    return t || (t = new S.Group(), t.name = `${a}@${e.name || "root"}`, e.add(t), this.groupIndex.set(c, t), this.componentGroups.push({ cid: a, parent: e, group: t })), t;
  }
  empty(a, e, c = [0, 0, 0]) {
    const t = new S.Group();
    return t.name = a, t.position.set(...c), e.add(t), this.nodes.set(a, t), t;
  }
  node(a) {
    const e = this.nodes.get(a);
    if (!e) throw new Error(`Tianjing node ${a} missing`);
    return e;
  }
  batch(a, e, c, t) {
    return new zt(this, a, e, c, t);
  }
  box(a, e, c, t, i, r) {
    const l = this.batch(a, e, i, r);
    return l.box(c, t), l.finish();
  }
}
const Z = (n) => n instanceof S.Vector3 ? n.clone() : new S.Vector3(...n);
class zt {
  constructor(a, e, c, t, i) {
    this.kit = a, this.cid = e, this.name = c, this.material = t, this.parent = i;
  }
  v = [];
  f = [];
  /** Append geometry; closed shells are re-oriented outward (signed volume), as in tj_common.Batch.add. */
  add(a, e) {
    const c = (s) => s.map((o) => Math.round(o * 1e7)).join(","), t = /* @__PURE__ */ new Map(), i = a.map((s) => {
      const o = c(s);
      return t.has(o) || t.set(o, t.size), t.get(o);
    }), r = /* @__PURE__ */ new Map();
    for (const s of e)
      for (let o = 0; o < s.length; o++) {
        const d = i[s[o]], m = i[s[(o + 1) % s.length]];
        if (d !== m) {
          const u = Math.min(d, m) * t.size + Math.max(d, m);
          r.set(u, (r.get(u) ?? 0) + 1);
        }
      }
    let l = e;
    if (r.size && [...r.values()].every((s) => s === 2)) {
      const s = a[0];
      let o = 0;
      for (const d of e) {
        const m = [a[d[0]][0] - s[0], a[d[0]][1] - s[1], a[d[0]][2] - s[2]];
        for (let u = 1; u < d.length - 1; u++) {
          const p = [a[d[u]][0] - s[0], a[d[u]][1] - s[1], a[d[u]][2] - s[2]], g = [a[d[u + 1]][0] - s[0], a[d[u + 1]][1] - s[1], a[d[u + 1]][2] - s[2]];
          o += (m[0] * (p[1] * g[2] - p[2] * g[1]) + m[1] * (p[2] * g[0] - p[0] * g[2]) + m[2] * (p[0] * g[1] - p[1] * g[0])) / 6;
        }
      }
      o < 0 && (l = e.map((d) => [...d].reverse()));
    }
    const f = this.v.length;
    this.v.push(...a);
    for (const s of l) this.f.push(s.map((o) => o + f));
  }
  box(a, e) {
    const c = [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]];
    this.add(
      c.map((t) => [a[0] + t[0] * e[0] / 2, a[1] + t[1] * e[1] / 2, a[2] + t[2] * e[2] / 2]),
      [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]
    );
  }
  beam(a, e, c, t = 12, i) {
    const r = Z(a), l = Z(e), f = l.clone().sub(r).normalize(), s = Math.abs(f.z) < 0.9 ? new S.Vector3(0, 0, 1) : new S.Vector3(1, 0, 0), o = f.clone().cross(s).normalize(), d = f.clone().cross(o), m = i ?? c, u = [];
    for (const [g, _] of [[r, c], [l, m]])
      for (let x = 0; x < t; x++) {
        const y = x * G / t;
        u.push(g.clone().addScaledVector(o, _ * Math.cos(y)).addScaledVector(d, _ * Math.sin(y)).toArray());
      }
    const p = [[...Array(t).keys()].reverse(), [...Array(t).keys()].map((g) => g + t)];
    for (let g = 0; g < t; g++) p.push([g, (g + 1) % t, (g + 1) % t + t, g + t]);
    this.add(u, p);
  }
  tube(a, e, c, t, i = 32) {
    const r = i, l = Z(a), f = Z(e), s = f.clone().sub(l).normalize(), o = Math.abs(s.z) < 0.9 ? new S.Vector3(0, 0, 1) : new S.Vector3(1, 0, 0), d = s.clone().cross(o).normalize(), m = s.clone().cross(d), u = [];
    for (const [g, _] of [[l, c], [f, c], [l, t], [f, t]])
      for (let x = 0; x < r; x++) {
        const y = x * G / r;
        u.push(g.clone().addScaledVector(d, _ * Math.cos(y)).addScaledVector(m, _ * Math.sin(y)).toArray());
      }
    const p = [];
    for (let g = 0; g < r; g++) {
      const _ = (g + 1) % r;
      p.push([g, _, r + _, r + g], [2 * r + _, 2 * r + g, 3 * r + g, 3 * r + _], [_, g, 2 * r + g, 2 * r + _], [r + g, r + _, 3 * r + _, 3 * r + g]);
    }
    this.add(u, p);
  }
  polygon(a, e, c) {
    const t = a.length, i = [];
    for (const l of [e, c]) for (const [f, s] of a) i.push([f, s, l]);
    const r = [[...Array(t).keys()].reverse(), [...Array(t).keys()].map((l) => l + t)];
    for (let l = 0; l < t; l++) r.push([l, (l + 1) % t, (l + 1) % t + t, l + t]);
    this.add(i, r);
  }
  sphere(a, e, c = 24, t) {
    const i = t ?? Math.max(4, Math.floor(c / 2)), r = [[a[0], a[1], a[2] + e[2]]];
    for (let s = 1; s < i; s++) {
      const o = Math.PI * s / i;
      for (let d = 0; d < c; d++) {
        const m = G * d / c;
        r.push([a[0] + e[0] * Math.sin(o) * Math.cos(m), a[1] + e[1] * Math.sin(o) * Math.sin(m), a[2] + e[2] * Math.cos(o)]);
      }
    }
    const l = r.length;
    r.push([a[0], a[1], a[2] - e[2]]);
    const f = [];
    for (let s = 0; s < c; s++) f.push([0, 1 + s, 1 + (s + 1) % c]);
    for (let s = 0; s < i - 2; s++) for (let o = 0; o < c; o++) f.push([1 + s * c + o, 1 + (s + 1) * c + o, 1 + (s + 1) * c + (o + 1) % c, 1 + s * c + (o + 1) % c]);
    for (let s = 0; s < c; s++) f.push([l, 1 + (i - 2) * c + (s + 1) % c, 1 + (i - 2) * c + s]);
    this.add(r, f);
  }
  rail(a, e = 1.05, c = 2.2, t = 0.035) {
    for (let i = 0; i < a.length - 1; i++) {
      const r = Z(a[i]), l = Z(a[i + 1]), f = Math.max(1, Math.ceil(l.distanceTo(r) / c));
      for (let s = 0; s <= f; s++) {
        const o = r.clone().lerp(l, s / f);
        this.beam(o, o.clone().add(new S.Vector3(0, 0, e)), t, 6);
      }
      for (const s of [e * 0.5, e]) this.beam(r.clone().add(new S.Vector3(0, 0, s)), l.clone().add(new S.Vector3(0, 0, s)), t, 6);
    }
  }
  /** Build the mesh (flat or smooth shading) and attach it to the component group under `parent` (or to `target`). */
  finish(a = !1, e) {
    if (!this.v.length) return null;
    const c = this.f.filter((o) => new Set(o).size >= 3), t = [];
    for (const o of this.v) t.push(o[0], o[1], o[2]);
    const { geometry: i } = st({ v: t, f: c, m: c.map(() => 0) }, (o, d, m) => [o, d, m]), r = a ? It(this.v, c) : i;
    a && i.dispose();
    const l = Vo.includes(this.material) ? Bo(r, () => Co(this.material)) : r;
    l.computeBoundingSphere();
    const f = this.kit.mats[this.material] ?? this.kit.mats.steel, s = new S.Mesh(l, f);
    return s.name = `${this.cid}::${this.name}`, s.castShadow = !0, s.receiveShadow = !0, (e ?? this.kit.group(this.cid, this.parent)).add(s), s;
  }
}
function It(n, a) {
  const e = new Float64Array(n.length * 3), c = [];
  for (const l of a) {
    let f = 0, s = 0, o = 0;
    for (let m = 0; m < l.length; m++) {
      const u = n[l[m]], p = n[l[(m + 1) % l.length]];
      f += (u[1] - p[1]) * (u[2] + p[2]), s += (u[2] - p[2]) * (u[0] + p[0]), o += (u[0] - p[0]) * (u[1] + p[1]);
    }
    const d = Math.hypot(f, s, o);
    if (!(d < 1e-12)) {
      f /= d, s /= d, o /= d;
      for (let m = 0; m < l.length; m++) {
        const u = n[l[m]], p = n[l[(m + l.length - 1) % l.length]], g = n[l[(m + 1) % l.length]], _ = [p[0] - u[0], p[1] - u[1], p[2] - u[2]], x = [g[0] - u[0], g[1] - u[1], g[2] - u[2]], y = Math.hypot(_[0], _[1], _[2]), T = Math.hypot(x[0], x[1], x[2]);
        if (y < 1e-12 || T < 1e-12) continue;
        const P = Math.acos(Math.max(-1, Math.min(1, (_[0] * x[0] + _[1] * x[1] + _[2] * x[2]) / (y * T))));
        e[l[m] * 3] += f * P, e[l[m] * 3 + 1] += s * P, e[l[m] * 3 + 2] += o * P;
      }
      for (let m = 1; m + 1 < l.length; m++) c.push(l[0], l[m], l[m + 1]);
    }
  }
  const t = new Float32Array(n.length * 3), i = new Float32Array(n.length * 3);
  for (let l = 0; l < n.length; l++) {
    t.set(n[l], l * 3);
    const f = Math.hypot(e[l * 3], e[l * 3 + 1], e[l * 3 + 2]) || 1;
    i[l * 3] = e[l * 3] / f, i[l * 3 + 1] = e[l * 3 + 1] / f, i[l * 3 + 2] = e[l * 3 + 2] / f;
  }
  const r = new S.BufferGeometry();
  return r.setAttribute("position", new S.BufferAttribute(t, 3)), r.setAttribute("normal", new S.BufferAttribute(i, 3)), r.setIndex(c), r;
}
function so(n, a = 1.5) {
  const e = n.map((t) => new S.Vector3(...t)), c = [e[0]];
  for (let t = 0; t < e.length - 2; t++) {
    const i = e[t], r = e[t + 1], l = e[t + 2], f = r.clone().sub(i).normalize(), s = l.clone().sub(r).normalize(), o = Math.acos(Math.max(-1, Math.min(1, f.dot(s))));
    if (o < 0.01) {
      c.push(r);
      continue;
    }
    const d = Math.min(a * Math.tan(o / 2), r.distanceTo(i) * 0.42, l.distanceTo(r) * 0.42), m = d / Math.tan(o / 2), u = r.clone().addScaledVector(f, -d), p = f.clone().cross(s).normalize(), g = u.clone().add(p.clone().cross(f).multiplyScalar(m)), _ = u.clone().sub(g), x = Math.max(3, Math.ceil(o / 0.08));
    for (let y = 0; y <= x; y++)
      c.push(g.clone().add(_.clone().applyQuaternion(new S.Quaternion().setFromAxisAngle(p, o * y / x))));
  }
  return c.push(e[e.length - 1]), c;
}
function to(n, a, e, c, t = 24) {
  const i = a.map(Z), r = i.map((g, _) => i[Math.min(_ + 1, i.length - 1)].clone().sub(i[Math.max(0, _ - 1)]).normalize());
  let l = r[0], f = l.clone().cross(Math.abs(l.z) < 0.85 ? new S.Vector3(0, 0, 1) : new S.Vector3(1, 0, 0)).normalize();
  const s = [];
  let o = l;
  for (l of r)
    f = f.clone().applyQuaternion(new S.Quaternion().setFromUnitVectors(o, l)), f = f.sub(l.clone().multiplyScalar(f.dot(l))).normalize(), s.push([f.clone(), l.clone().cross(f)]), o = l;
  const d = c === void 0 ? [e] : [e, e - c], m = [];
  for (const g of d)
    i.forEach((_, x) => {
      const [y, T] = s[x];
      for (let P = 0; P < t; P++) {
        const M = P * G / t;
        m.push(_.clone().addScaledVector(y, g * Math.cos(M)).addScaledVector(T, g * Math.sin(M)).toArray());
      }
    });
  const u = [], p = i.length * t;
  if (d.forEach((g, _) => {
    for (let x = 0; x < i.length - 1; x++)
      for (let y = 0; y < t; y++) {
        const T = [_ * p + x * t + y, _ * p + x * t + (y + 1) % t, _ * p + (x + 1) * t + (y + 1) % t, _ * p + (x + 1) * t + y];
        u.push(_ === 0 ? T : T.reverse());
      }
  }), c === void 0)
    u.push([...Array(t).keys()].reverse(), [...Array(t).keys()].map((g) => (i.length - 1) * t + g));
  else
    for (let g = 0; g < t; g++) {
      const _ = (g + 1) % t, x = p - t;
      u.push([_, g, p + g, p + _], [x + g, x + _, p + x + _, p + x + g]);
    }
  n.add(m, u);
}
function wo(n, a, e, c = 0.78, t = 0.55, i = !0) {
  const r = new S.Vector3(...a), l = new S.Vector3(...e).normalize();
  if (n.tube(r.clone().addScaledVector(l, -0.095), r.clone().addScaledVector(l, 0.095), c, t), i) {
    const f = l.clone().cross(Math.abs(l.z) < 0.85 ? new S.Vector3(0, 0, 1) : new S.Vector3(1, 0, 0)).normalize(), s = l.clone().cross(f);
    for (let o = 0; o < 12; o++) {
      const d = r.clone().addScaledVector(f, c * 0.85 * Math.cos(o * G / 12)).addScaledVector(s, c * 0.85 * Math.sin(o * G / 12));
      n.beam(d.clone().addScaledVector(l, -0.14), d.clone().addScaledVector(l, 0.14), 0.04, 6);
    }
  }
}
function Mo(n, a, e, c, t = 0.95) {
  const i = new S.Vector3(...e), r = new S.Vector3(...c), l = new S.Vector3(r.x - i.x, r.y - i.y, 0), f = new S.Vector3(-l.y, l.x, 0).normalize();
  l.normalize();
  const s = Math.max(2, Math.ceil(Math.abs(r.z - i.z) / 0.23));
  for (const o of [-1, 1]) {
    const d = i.clone().addScaledVector(f, o * t / 2), m = r.clone().addScaledVector(f, o * t / 2);
    n.beam(d, m, 0.07, 4), a.rail([d, m], 1, 1.7, 0.028);
  }
  for (let o = 0; o <= s; o++) {
    const d = i.clone().lerp(r, o / s), m = [];
    for (const u of [0, 0.045])
      for (const [p, g] of [[-1, -1], [1, -1], [1, 1], [-1, 1]])
        m.push(d.clone().addScaledVector(f, p * t / 2).addScaledVector(l, g * 0.13).add(new S.Vector3(0, 0, u)).toArray());
    n.add(m, [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]);
  }
}
function Do(n, a, e, c, t, i = 0.6) {
  for (const r of [-i / 2, i / 2]) n.beam([a, e + r, c], [a, e + r, t], 0.035, 6);
  for (let r = 0; r <= Math.floor((t - c) / 0.3); r++) n.beam([a, e - i / 2, c + r * 0.3], [a, e + i / 2, c + r * 0.3], 0.025, 6);
}
const po = 10266019, Ao = 15357219, co = 14918943, eo = 1391457, bo = 3290422, L = 14474447;
function Ot(n, a) {
  const e = V.global.main_deck_z, c = new ro(), t = new ro(), i = new ro(), r = new ro(), l = new ro();
  for (const o of [-42, -32, -21, -14, -6, 2])
    c.box([o, -0.35, e + 0.12], [0.82, 0.72, 0.24], eo), c.box([o, -0.35, 4.73], [0.28, 0.24, 3.04], po), c.pipe([o, -0.35, 4.9], [o, 1, 6.22], 0.1, po), c.box([o, 1.6, 6.22], [0.31, 4.32, 0.24], L);
  for (const o of [-0.45, 0.49]) {
    c.box([-20, o, 6.35], [45, 0.11, 0.2], co);
    for (let d = 0; d <= 18; d++) {
      const m = -42.35 + d * 2.48;
      t.pipe([m, o, 6.42], [m, o, 7.41], 0.037, L, 4);
    }
    t.pipe([-42.35, o, 7.41], [2.3, o, 7.41], 0.039, L);
  }
  c.box([-20, 0, 6.36], [45, 0.85, 0.11], 5465186);
  for (let o = 0; o < 9; o++)
    c.box([2.7 + o * 0.29, 0, 6.23 - o * 0.35], [0.31, 0.94, 0.12], 7373181);
  for (const o of [-1, 1]) {
    c.pipe([2.43, o * 0.47, 7.35], [5.33, o * 0.47, 4.15], 0.055, L), c.pipe([2.57, o * 0.43, 6.2], [5.13, o * 0.43, e], 0.1, po);
    const d = o * 6.2;
    for (const [p, g] of [
      [-1.25, 12.5],
      [-2.58, 12.05]
    ])
      c.pipe([p, d, 10], [p, d, g], 0.46, eo, 12), c.pipe([p, d, g - 0.23], [p - 0.37, d, g + 0.44], 0.42, bo, 12), c.pipe([p - 0.35, d, g + 0.42], [p - 0.42, d, g + 0.55], 0.46, 2171683, 12);
    c.box([-2.8, d + o * 1.99, 8.08], [4.3, 0.08, 2.42], 795186);
    for (let p = 0; p < 9; p++) t.box([-2.8, d + o * 2.07, 7.05 + p * 0.25], [4.32, 0.12, 0.078], 5666443);
    for (const p of [-5.18, -2.8, -0.42]) t.box([p, d + o * 2.15, 8.1], [0.115, 0.11, 2.55], eo);
    const m = o * 4;
    r.box([44.8, m, 15.17], [5.45, 1.46, 0.21], co), r.pipe([42.5, m, 9.7], [46.2, m, 15.2], 0.27, co, 4), r.box([42.5, m, 12.8], [1.1, 1.03, 0.29], bo);
    for (const p of [42.18, 43.93, 45.68, 47.43])
      l.pipe([p, m + o * 0.64, 15.24], [p, m + o * 0.64, 16.26], 0.042, L, 5);
    for (const p of [15.74, 16.26])
      l.pipe([42.18, m + o * 0.64, p], [47.43, m + o * 0.64, p], 0.038, L);
    for (let p = 0; p < 19; p++)
      l.pipe([42.01, m - 0.31, 6.4 + p * 0.46], [42.01, m + 0.31, 6.4 + p * 0.46], 0.04, bo, 4);
    const u = V.deckhouse.halfwidth_lower;
    for (const p of [12.2, 15.2]) {
      i.box([25, o * (u + 0.52), p], [18.2, 1.08, 0.19], L), i.box([25, o * (u + 0.51), p + 0.113], [18.2, 1.06, 0.049], 2781269);
      for (const g of [16.1, 18.8, 21.5, 24.2, 26.9, 29.6, 32.3, 34.03])
        i.pipe([g, o * u, p - 0.91], [g, o * (u + 0.98), p - 0.08], 0.092, L, 4), l.pipe([g, o * (u + 1), p + 0.13], [g, o * (u + 1), p + 1.05], 0.033, L, 4);
      for (const g of [0.61, 1.05])
        l.pipe([16, o * (u + 1), p + g], [34, o * (u + 1), p + g], 0.033, L, 4);
    }
    for (const p of [16.5, 33.2]) {
      i.pipe([p, o * (u + 0.2), 6.36], [p, o * (u + 0.2), 15.15], 0.086, 9870226);
      for (const g of [9.44, 12.45, 14.81]) l.box([p, o * (u + 0.21), g], [0.24, 0.27, 0.13], 7619883);
    }
    i.box([17.9, o * (u + 0.065), 13.34], [1.13, 0.1, 2.14], 3228752), i.box([17.9, o * (u + 0.14), 13.1], [0.97, 0.08, 1.55], L), i.box([17.9, o * (u + 0.23), 14.84], [1.44, 0.43, 0.16], 6583675);
    for (const [p, g] of [
      [-58, -49],
      [-42, -34],
      [-33, -28],
      [-24, -13],
      [0.6, 3],
      [7, 13]
    ]) {
      const _ = (p + g) / 2, x = o * Math.min(11, Math.abs(p) < 49 ? 11 : 10.1);
      c.box([_, x, W(_) + 0.41], [g - p, 0.18, 0.79], eo), t.box([_, x, W(_) + 0.83], [g - p, 0.24, 0.067], 5073010);
    }
  }
  const f = -10, s = 2.5;
  for (let o = 0; o < 20; o++) {
    const d = o * Math.PI / 10, m = f + 1.04 * Math.cos(d), u = 5 + 1.04 * Math.sin(d);
    l.pipe([m, s + 0.65, u], [m, s + 0.88, u], 0.057, po, 6);
  }
  for (const [o, d] of [
    [-3, 2.5],
    [-23, 2.5],
    [-8, -7.3]
  ]) {
    for (let m = 0; m < 6; m++) {
      const u = m * Math.PI / 3;
      t.pipe([o, d, 6.788], [o + 0.32 * Math.cos(u), d + 0.32 * Math.sin(u), 6.788], 0.031, Ao, 5);
    }
    t.pipe([o, d, 6.73], [o, d, 6.9], 0.107, Ao, 8);
  }
  for (const o of [15, 20, 26, 32])
    c.box([o, 9.3, 4.21], [0.36, 1.42, 1.95], 13817038), t.pipe([o - 0.098, 9.3, 7.2], [o + 0.098, 9.3, 7.2], 0.749, 5333099, 16), t.pipe([o - 0.037, 9.3, 7.2], [o + 0.037, 9.3, 7.2], 0.761, 10522992, 16), c.box([o, 9.3, 3.35], [0.9, 1.7, 0.33], eo);
  for (const [o, d, m] of [
    [-17, -7.3, -1],
    [-44, 7, 1],
    [10, 6.8, 1]
  ]) {
    const u = W(o);
    c.box([o, d, u + 0.18], [3.7, 2.12, 0.33], 2503223), c.box([o, d, u + 0.46], [3.34, 1.83, 0.37], co);
    for (const p of [-1.25, 1.25])
      c.box([o + p, d, u + 1.02], [0.22, 1.6, 1.12], eo), c.pipe([o + p - 0.1, d, u + 1.35], [o + p + 0.1, d, u + 1.35], 0.88, co, 14);
    c.pipe([o - 1.15, d, u + 1.35], [o + 1.15, d, u + 1.35], 0.61, bo, 14);
    for (let p = 0; p < 12; p++)
      l.pipe([o - 1.1 + p * 0.19, d, u + 1.35], [o - 1.03 + p * 0.19, d, u + 1.35], 0.63, 7437177, 12);
    t.path(
      [
        [o + 1.36, d, u + 1.39],
        [o + 1.74, d + 0.4 * m, u + 1.39],
        [o + 1.74, d + 0.4 * m, u + 0.41]
      ],
      0.072,
      10305312
    );
  }
  c.finish(n.group("TJ-UTIL-001", a), "TJ.casing-and-skids"), i.finish(n.group("TJ-SUP-001", a), "TJ.bridge-landings"), r.finish(n.group("TJ-DREDGE-006", a), "TJ.gantry-catwalk"), t.finish(n.group("TJ-PIPE-002", a), "TJ.manifold-trim", 1), l.finish(n.group("TJ-DETAIL-001", a), "TJ.handrails-and-studs", 2);
}
const No = ["bottom", "bilge", "topsides"];
function Vt(n, a) {
  const e = [];
  return No.forEach((t, i) => {
    for (let r = 0; r < a[i]; r++) e.push(oo("port", t, n, r / a[i]));
  }), e.push(oo("port", "topsides", n, 1)), [...e.map((t) => [t[0], -t[1], t[2]]).slice(1).reverse(), ...e];
}
function Ct() {
  const e = [.../* @__PURE__ */ new Set([...V.longitudinal_controls, 38.5, -48])].sort((r, l) => r - l), c = (r, l, f) => {
    const s = r + (l - r) * f;
    let o = 0;
    for (const d of No)
      for (const m of [0, 0.25, 0.5, 0.75, 1]) {
        const u = new S.Vector3(...oo("port", d, s, m)), p = new S.Vector3(...oo("port", d, r, m)), g = new S.Vector3(...oo("port", d, l, m));
        o = Math.max(o, u.distanceTo(p.lerp(g, f)));
      }
    return o;
  }, t = (r, l) => {
    if ((Math.max(c(r, l, 0.25), c(r, l, 0.5), c(r, l, 0.75)) > 0.018 || l - r > 3) && l - r > 0.06) {
      const s = (r + l) / 2;
      return [...t(r, s).slice(0, -1), ...t(s, l)];
    }
    return [r, l];
  }, i = [];
  for (let r = 0; r < e.length - 1; r++) i.push(...t(e[r], e[r + 1]).slice(0, -1));
  return i.push(e[e.length - 1]), i;
}
function Bt(n) {
  const a = n.tier === "high" ? [12, 16, 12] : n.tier === "medium" ? [8, 12, 8] : [5, 8, 6], e = Ct(), c = e.map((s) => Vt(s, a)), t = c[0].length, i = [], r = (s, o, d) => i.push(...s, ...o, ...d);
  for (let s = 0; s < e.length - 1; s++)
    for (let o = 0; o < t; o++) {
      const d = c[s][o], m = c[s][(o + 1) % t], u = c[s + 1][(o + 1) % t], p = c[s + 1][o];
      r(d, m, u), r(d, u, p);
    }
  for (const [s, o] of [[c[0], !0], [c[c.length - 1], !1]]) {
    const d = s.map((u) => new S.Vector2(u[1], u[2])), m = S.ShapeUtils.triangulateShape(d, []);
    for (const [u, p, g] of m) o ? r(s[u], s[g], s[p]) : r(s[u], s[p], s[g]);
  }
  const l = new S.BufferGeometry();
  l.setAttribute("position", new S.Float32BufferAttribute(i, 3));
  let f = 0;
  for (let s = 0; s < i.length; s += 9)
    f += (i[s] * (i[s + 4] * i[s + 8] - i[s + 5] * i[s + 7]) - i[s + 1] * (i[s + 3] * i[s + 8] - i[s + 5] * i[s + 6]) + i[s + 2] * (i[s + 3] * i[s + 7] - i[s + 4] * i[s + 6])) / 6;
  if (f < 0) {
    const s = l.getAttribute("position");
    for (let o = 0; o < s.count; o += 3) {
      const d = s.getX(o + 1), m = s.getY(o + 1), u = s.getZ(o + 1);
      s.setXYZ(o + 1, s.getX(o + 2), s.getY(o + 2), s.getZ(o + 2)), s.setXYZ(o + 2, d, m, u);
    }
  }
  return l.computeVertexNormals(), l;
}
function Jo(n, a, e, c) {
  const t = new S.Vector3(...n), i = new S.Vector3(...a), r = i.clone().sub(t), l = new S.CylinderGeometry(e, e, r.length(), c);
  l.applyQuaternion(new S.Quaternion().setFromUnitVectors(new S.Vector3(0, 1, 0), r.normalize()));
  const f = t.add(i).multiplyScalar(0.5);
  return l.translate(f.x, f.y, f.z), l;
}
function zo(n, a) {
  const e = new S.BoxGeometry(...a);
  return e.translate(...n), e;
}
function Nt(n, a) {
  const e = [], c = [], t = (r, l, f, s) => r.push(...l, ...f, ...s), i = (r, l) => {
    const f = (a - r[2]) / (l[2] - r[2]);
    return [r[0] + (l[0] - r[0]) * f, r[1] + (l[1] - r[1]) * f, a];
  };
  for (let r = 0; r < n.length; r += 9) {
    const l = [0, 1, 2].map((x) => [n[r + 3 * x], n[r + 3 * x + 1], n[r + 3 * x + 2]]), f = l.map((x) => x[2] >= a ? 1 : -1);
    if (f[0] === f[1] && f[1] === f[2]) {
      t(f[0] > 0 ? e : c, l[0], l[1], l[2]);
      continue;
    }
    let s = 0;
    f[1] !== f[0] && f[1] !== f[2] ? s = 1 : f[2] !== f[0] && f[2] !== f[1] && (s = 2);
    const o = l[s], d = l[(s + 1) % 3], m = l[(s + 2) % 3], u = i(o, d), p = i(o, m), g = f[s] > 0 ? e : c, _ = f[s] > 0 ? c : e;
    t(g, o, u, p), t(_, u, d, m), t(_, u, m, p);
  }
  return { above: e, below: c };
}
function $t(n, a) {
  const e = new Fo();
  e.attributes = ["position", "normal"], e.useGroups = !1;
  let c = new vo(Bt(n));
  c.updateMatrixWorld();
  const t = (w) => {
    const b = new vo(w);
    b.updateMatrixWorld(), c = e.evaluate(c, b, Uo);
  }, i = V.bow_slot, r = i.x_range[0];
  t(zo([(r + 65) / 2, 0, 4], [65 - r, 2 * i.half_width, 26]));
  const [l, , f] = V.ladder.trunnion;
  t(Jo([l, -3.55, f], [l, 3.55, f], 0.48, 48));
  const s = V.spuds, o = s.radius + 0.32;
  for (const w of [s.port_y, s.starboard_y]) {
    const b = w > 0 ? s.teaching_stroke[1] : 0, h = s.reference_x;
    t(b ? zo([h + b / 2, w, 0], [b + 2 * o, 2 * o, 30]) : Jo([h, w, -15], [h, w, 15], o, 32));
  }
  const d = V.propulsion;
  for (const w of [-1, 1])
    t(Jo([d.tunnel_x_range[0], w * d.shaft_y, d.shaft_z], [d.tunnel_x_range[1], w * d.shaft_y, d.shaft_z], d.tunnel_radius, 48));
  const m = c.geometry.index ? c.geometry.toNonIndexed() : c.geometry, { above: u, below: p } = Nt(m.getAttribute("position").array, V.global.paint_boundary_z), g = [], _ = [];
  for (let w = 0; w < u.length; w += 9) {
    const b = new S.Vector3(u[w], u[w + 1], u[w + 2]), h = new S.Vector3(u[w + 3], u[w + 4], u[w + 5]), J = new S.Vector3(u[w + 6], u[w + 7], u[w + 8]), v = h.clone().sub(b).cross(J.clone().sub(b)).normalize(), E = (b.z + h.z + J.z) / 3;
    (v.z > 0.8 && E > 2.9 ? _ : g).push(...u.slice(w, w + 9));
  }
  const x = new S.BufferGeometry(), y = new Float32Array(g.length + p.length + _.length);
  y.set(g, 0), y.set(p, g.length), y.set(_, g.length + p.length), x.setAttribute("position", new S.BufferAttribute(y, 3)), x.addGroup(0, g.length / 3, 0), x.addGroup(g.length / 3, p.length / 3, 1), x.addGroup((g.length + p.length) / 3, _.length / 3, 2);
  const T = rt(x, q(32)), P = ["hull", "red", "deck"], M = Bo(T, (w) => {
    const b = w * 3, h = T.groups.find((J) => b >= J.start && b < J.start + J.count);
    return Co(P[h?.materialIndex ?? 0]);
  });
  M.computeBoundingBox(), M.computeBoundingSphere();
  const D = new S.Mesh(M, [n.mats.hull, n.mats.red, n.mats.deck]);
  return D.name = "TJ-HULL-001::shell", D.castShadow = !0, D.receiveShadow = !0, n.group("TJ-HULL-001", a).add(D), D;
}
function K(n, a, e, c = 1.5) {
  return [[n, -e], [a - c, -e], [a, -e + c], [a, e - c], [a - c, e], [n, e]];
}
function Gt(n, a) {
  const e = V.deckhouse, [c, t] = e.x_range, i = e.halfwidth_lower, r = e.floor_z, l = n.batch("TJ-SUP-001", "accommodation", "white", a);
  l.polygon(K(c, t, i), e.lower_z, r[r.length - 1]);
  for (const R of r.slice(1)) l.polygon(K(c - 0.35, t + 0.2, i + 0.3), R - 0.15, R + 0.12);
  l.finish();
  const f = n.batch("TJ-SUP-001", "side_windows", "glass", a), s = n.batch("TJ-SUP-001", "window_frames", "silver", a), o = r.slice(1, -1).map((R, z) => R + (r[z + 2] - R) * 0.47);
  for (const R of [-1, 1])
    for (const z of o)
      for (const B of [18.7, 22, 25.3, 28.6, 31.6])
        s.box([B, R * (i + 0.015), z], [0.87, 0.055, 1.12]), f.box([B, R * (i + 0.051), z], [0.66, 0.035, 0.91]);
  for (const R of o)
    for (const z of [-5.6, -2.8, 0, 2.8, 5.6])
      s.box([t + 0.025, z, R], [0.06, 0.85, 1.08]), f.box([t + 0.062, z, R], [0.03, 0.65, 0.88]);
  f.finish(), s.finish();
  const d = n.batch("TJ-SUP-002", "bridge_body", "white", a), m = e.halfwidth_bridge, u = r[r.length - 1], p = e.bridge_top_z, g = K(c - 0.55, t + 0.2, m - 1, 2.4), _ = K(c - 0.8, t + 1, m, 2.4), x = g.length, y = [...g.map(([R, z]) => [R, z, u]), ..._.map(([R, z]) => [R, z, p])], T = [[...Array(x).keys()].reverse(), [...Array(x).keys()].map((R) => R + x)];
  for (let R = 0; R < x; R++) T.push([R, (R + 1) % x, (R + 1) % x + x, R + x]);
  d.add(y, T), d.polygon(K(c - 1.2, t + 1.8, m + 0.55, 2.7), u - 0.2, u + 0.08), d.finish();
  const P = n.batch("TJ-SUP-002", "bridge_glazing", "glass", a), M = n.batch("TJ-SUP-002", "mullions", "white", a);
  for (let R = 0; R < x; R++) {
    const z = (R + 1) % x, B = new S.Vector3(g[R][0], g[R][1], u), Q = new S.Vector3(g[z][0], g[z][1], u), H = new S.Vector3(_[R][0], _[R][1], p), N = new S.Vector3(_[z][0], _[z][1], p), F = N.clone().sub(H), go = new S.Vector3(F.y, -F.x, 0).normalize().multiplyScalar(0.03), To = Math.max(1, Math.floor(F.length() / 1.35));
    for (let fo = 0; fo < To; fo++) {
      const Po = (fo + 0.08) / To, Ro = (fo + 0.92) / To, ho = [[Po, 0.31], [Ro, 0.31], [Ro, 0.91], [Po, 0.91]].map(([X, xo]) => B.clone().lerp(Q, X).lerp(H.clone().lerp(N, X), xo).add(go));
      if (P.add(ho.map((X) => X.toArray()), [[0, 1, 2, 3]]), R === 1 || R === 2 || R === 3) {
        const X = ho[0].clone().lerp(ho[1], 0.3), xo = X.clone().lerp(ho[3], 0.62);
        M.beam(X.clone().add(go), xo.clone().add(go), 0.017, 5);
      }
    }
  }
  P.finish(), M.finish();
  const D = n.batch("TJ-SUP-002", "orange_fascia", "orange", a);
  D.polygon(K(c - 1, t + 1.35, m + 0.25, 2.4), p, p + 0.5), D.finish();
  const w = n.batch("TJ-SUP-002", "roof_deck", "white", a);
  w.polygon(K(c - 0.8, t + 1.1, m, 2.4), p + 0.5, e.roof_z + 0.14), w.finish();
  const b = n.batch("TJ-DETAIL-001", "bridge_and_service_rails", "white", a);
  for (const R of [6.25, 9.25, 12.25, 15.3]) b.rail([[c - 0.5, -i - 0.25, R], [c - 0.5, i + 0.25, R]], 1.05, 2);
  const h = K(c - 1.2, t + 1.8, m + 0.55, 2.7);
  b.rail([...h.map(([R, z]) => [R, z, u + 0.1]), [c - 1.2, -m - 0.55, u + 0.1]]);
  const J = K(c - 0.7, t + 0.8, m - 0.2, 2.2);
  b.rail([...J.map(([R, z]) => [R, z, e.roof_z + 0.15]), [c - 0.7, -m + 0.2, e.roof_z + 0.15]]), b.finish();
  const v = n.batch("TJ-SUP-002", "wing_supports", "white", a);
  for (const R of [-1, 1]) for (const z of [18, 27, 32]) v.beam([z, R * 7.9, 12.4], [z, R * 10.1, 15.1], 0.22, 4);
  v.finish();
  const E = n.batch("TJ-SUP-003", "mast", "white", a), A = e.roof_z + 0.15, O = 24;
  E.beam([O, 0, A], [O, 0, A + 9.2], 0.28, 24, 0.11);
  for (const R of [2.5, 5, 7.1])
    E.box([O, 0, A + R], [1.45, 1.8, 0.14]), E.rail([[O - 0.6, -0.8, A + R], [O + 0.6, -0.8, A + R], [O + 0.6, 0.8, A + R], [O - 0.6, 0.8, A + R]], 0.65, 1), E.beam([O, -3, A + R + 0.5], [O, 3, A + R + 0.5], 0.075, 8);
  for (const R of [-6, 6])
    E.beam([23, R, A], [23, R, A + 1.4], 0.12, 12), E.sphere([23, R, A + 1.9], [0.58, 0.58, 0.68]);
  E.finish();
  const I = n.batch("TJ-SUP-003", "navigation_fixtures", "steel", a);
  for (const R of [-5, 5]) I.box([29, R, A + 0.8], [2.2, 0.14, 0.18]);
  I.beam([O, 0, A + 9], [O, 0, A + 12], 0.03, 6), I.finish();
  for (const R of [10.4, -10.4])
    n.box("TJ-SUP-003", R > 0 ? "navigation_nav_red" : "navigation_nav_green", [30, R, u + 1.1], [0.25, 0.2, 0.23], R > 0 ? "nav_red" : "nav_green", a);
  const C = n.batch("TJ-UTIL-001", "ventilation_casings", "hull", a);
  for (const R of [-6.2, 6.2]) {
    const z = [[-5.9, -1.95, 3.2], [0.3, -1.95, 3.2], [0.3, 1.95, 3.2], [-5.9, 1.95, 3.2], [-5.9, -1.95, 11], [0.3, -1.95, 10.2], [0.3, 1.95, 10.2], [-5.9, 1.95, 11]].map(([B, Q, H]) => [B, R + Q, H]);
    C.add(z, [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]);
  }
  C.finish();
  const $ = n.batch("TJ-UTIL-001", "vent_louvres", "black", a);
  for (const R of [-6.2, 6.2]) for (let z = 0; z < 8; z++) $.box([0.32, R, 4.4 + z * 0.25], [0.04, 3.1, 0.12]);
  $.finish();
}
function Ft(n, a, e) {
  let c = n.batch("TJ-DREDGE-004", "drive_casing", "hull", a);
  c.beam([e - 3.1, 0, 0.25], [e - 0.2, 0, 0.25], 0.78, 32, 0.65), c.box([e - 2.1, 0, 0.72], [2.6, 1.7, 0.55]), c.finish(), c = n.batch("TJ-DREDGE-004", "drive_hardware", "silver", a), c.tube([e - 0.2, 0, 0], [e + 0.18, 0, 0], 0.78, 0.32);
  for (let r = 0; r < 12; r++) {
    const l = G * r / 12, f = 0.64 * Math.cos(l), s = 0.64 * Math.sin(l);
    c.beam([e - 0.25, f, s], [e + 0.22, f, s], 0.055, 6);
  }
  c.finish();
  const t = n.batch("TJ-DREDGE-004", "open_suction_intake", "steel", a);
  to(t, so([[e - 4, 0, 0], [e - 2, 0, -1.15], [e - 0.5, 0, -1.15]], 0.9), 0.63, 0.07), t.finish(!0);
  const i = n.batch("TJ-DREDGE-004", "drive_fasteners", "silver", a);
  for (const r of [e - 3.05, e - 1.25])
    for (let l = 0; l < 12; l++) {
      const f = G * l / 12, s = 0.72 * Math.cos(f), o = 0.25 + 0.72 * Math.sin(f);
      i.beam([r - 0.055, s, o], [r + 0.055, s, o], 0.046, 6);
    }
  for (const r of [e - 3.25, e - 2.5, e - 1.75, e - 1]) for (const l of [-0.74, 0.74]) i.beam([r, l, 0.98], [r, l, 1.07], 0.035, 6);
  i.finish();
}
function Ut(n, a) {
  const e = V.ladder, c = e.cutter_radius, t = e.cutter_length, i = n.batch("TJ-DREDGE-002", "hub", "steel", a);
  i.beam([-0.12, 0, 0], [0.3, 0, 0], 0.28, 32), i.tube([0.24, 0, 0], [0.48, 0, 0], 0.58, 0.26), i.beam([0.25, 0, 0], [t - 0.1, 0, 0], 0.4, 32, 0.22), i.tube([t - 0.17, 0, 0], [t + 0.05, 0, 0], 0.48, 0.18), i.finish(!0);
  const r = n.batch("TJ-DREDGE-002", "six_helical_arms", "steel", a), l = n.batch("TJ-DREDGE-003", "replaceable_teeth", "silver", a), f = n.batch("TJ-DREDGE-003", "tooth_seats", "orange", a), s = 36, o = 0.22 + 0.065 + Math.hypot(0.13, 0.1);
  for (let d = 0; d < 6; d++) {
    const m = (_) => {
      const x = G * d / 6 + 0.55 * _, y = (0.44 + 0.71 * Math.sin(Math.PI * _)) * c / 1.5;
      return new S.Vector3(o + (t - o) * _, y * Math.cos(x), y * Math.sin(x));
    }, u = (_) => m(Math.min(1, _ + 1e-3)).sub(m(Math.max(0, _ - 1e-3))).normalize(), p = [];
    for (let _ = 0; _ <= s; _++) {
      const x = _ / s, y = m(x), T = G * d / 6 + 0.55 * x;
      let P = new S.Vector3(0, Math.cos(T), Math.sin(T));
      const M = u(x), D = M.clone().cross(P).normalize();
      P = D.clone().cross(M).normalize();
      for (const [w, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) p.push(y.clone().addScaledVector(D, w * 0.13).addScaledVector(P, b * 0.1).toArray());
    }
    const g = [[3, 2, 1, 0], [0, 1, 2, 3].map((_) => s * 4 + _)];
    for (let _ = 0; _ < s; _++) for (let x = 0; x < 4; x++) g.push([_ * 4 + x, _ * 4 + (x + 1) % 4, (_ + 1) * 4 + (x + 1) % 4, (_ + 1) * 4 + x]);
    r.add(p, g), [0.13, 0.28, 0.44, 0.6, 0.76, 0.89].forEach((_, x) => {
      const y = m(_), T = G * d / 6 + 0.55 * _, P = new S.Vector3(0, Math.cos(T), Math.sin(T)), M = u(_), D = M.clone().cross(P).normalize(), w = P.clone().multiplyScalar(0.91).add(M.clone().multiplyScalar(0.4)).normalize(), b = y.clone().addScaledVector(P, 0.1), h = x === 0 || x === 5 ? 0.3 : 0.4, J = [];
      for (const E of [0, 0.13]) for (const [A, O] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) J.push(b.clone().addScaledVector(D, A * 0.14).addScaledVector(M, O * 0.12).addScaledVector(P, E).toArray());
      f.add(J, [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]);
      const v = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([E, A]) => b.clone().addScaledVector(P, 0.1).addScaledVector(D, E * 0.085).addScaledVector(M, A * 0.09).toArray());
      for (const E of [-1, 1]) v.push(b.clone().addScaledVector(w, h).addScaledVector(D, E * 0.035).toArray());
      l.add(v, [[0, 3, 2, 1], [0, 1, 5, 4], [3, 4, 5, 2], [0, 4, 3], [1, 2, 5]]);
    });
  }
  r.finish(), f.finish(), l.finish();
}
function Wt(n, a, e) {
  const c = V.ladder, t = c.length, i = c.halfwidth, r = c.beam_depth / 2, l = n.empty("TJ_DREDGE_MOUNT", a), { joint: f, content: s } = j("TJ_LADDER", l, c.trunnion);
  n.nodes.set("TJ_LADDER", f), f.rotation.x = -q(c.reference_pitch_deg);
  let o = n.batch("TJ-DREDGE-001", "longitudinal_beams", "yellow", s);
  for (const w of [-i, i]) {
    for (const b of [-r, r]) o.box([t / 2, w, b], [t, 0.32, 0.24]);
    for (let b = 0; b < Math.floor(t); b += 4) {
      const h = Math.min(t, b + 4);
      o.beam([b, w, -r], [h, w, r], 0.13, 4), o.beam([b, w, r], [h, w, -r], 0.095, 4), o.box([b, w, 0], [0.25, 0.35, 2 * r]);
    }
  }
  for (let w = 0; w < Math.floor(t); w += 4)
    if (w < t - 4) o.box([w, 0, -r], [0.35, 2 * i, 0.25]);
    else for (const b of [-1, 1]) o.box([w, b * (i + 0.85) / 2, -r], [0.35, i - 0.85, 0.25]);
  for (const w of [-r, r]) o.box([0.2, 0, w], [0.55, 2 * i + 1, 0.25]);
  o.finish(), o = n.batch("TJ-DREDGE-001", "heel_pin", "steel", s);
  for (const w of [-1, 1]) o.beam([0, w * (i - 0.2), 0], [0, w * (i + 0.8), 0], 0.39, 32);
  o.finish(!0), o = n.batch("TJ-DREDGE-005", "trunnion_bearings", "yellow", e);
  const [d, , m] = c.trunnion;
  for (const w of [-1, 1]) {
    const b = w * (i + 0.85);
    o.tube([d, b - 0.26, m], [d, b + 0.26, m], 0.82, 0.43), o.box([d, b, m - 0.65], [2, 0.7, 0.5]), o.box([d, b, m - 1.2], [2.2, 1, 0.3]);
    for (const h of [-0.65, 0.65]) o.beam([d + h, b, m - 1.2], [d + h, b, m - 0.48], 0.1, 6);
  }
  o.finish(), o = n.batch("TJ-PIPE-001", "ladder_suction", "steel", s), o.tube([0.2, 0, 0], [t - 4, 0, 0], 0.63, 0.54, 32);
  for (let w = 2; w < Math.floor(t) - 4; w += 4) o.tube([w - 0.09, 0, 0], [w + 0.09, 0, 0], 0.8, 0.55);
  o.finish(!0);
  const u = n.batch("TJ-PIPE-001", "spherical_union_cover", "silver", s);
  u.sphere([0, 0, 0], [0.76, 0.76, 0.76], 40), u.finish(!0);
  const p = n.batch("TJ-PIPE-002", "fixed_suction_collar", "silver", e), [g, _, x] = c.trunnion;
  p.tube([g - 1, _, x], [g - 0.4, _, x], 0.69, 0.54), p.finish(!0);
  const y = n.batch("TJ-DREDGE-005", "hydraulic_bulkhead_fitting", "silver", e);
  y.beam([40, -3.12, 4.6], [40, -2.6, 4.6], 0.085, 16), y.box([40, -3.1, 4.6], [0.3, 0.12, 0.3]), y.finish(), Ft(n, s, t);
  const { joint: T, content: P } = j("TJ_CUTTER", s, [t, 0, 0]);
  n.nodes.set("TJ_CUTTER", T), Ut(n, P);
  const M = n.batch("TJ-DREDGE-006", "gantry_frames", "yellow", e);
  for (const w of [-1, 1]) {
    const b = w * 4;
    M.box([42.5, b, 10.5], [0.9, 0.85, 9]), M.beam([39.8, b, 5.4], [47, b, 15], 0.36, 4), M.beam([49, b, 6.2], [47, b, 15], 0.34, 4), M.box([44.5, b, 5.8], [10, 1.2, 0.5]);
  }
  M.box([47, 0, 15], [1.05, 8.5, 0.8]), M.finish();
  const D = n.batch("TJ-DREDGE-006", "sheave_wheels", "steel", e);
  for (const w of [-1.8, -1.55, 1.55, 1.8]) D.tube([47, w - 0.085, 15], [47, w + 0.085, 15], 0.7, 0.19);
  return D.finish(!0), { ladder: f, cutter: T };
}
function Lt(n, a) {
  const e = V.spuds, c = e.reference_x, t = V.global.main_deck_z, { joint: i, content: r } = j("TJ_MAIN_CARRIAGE", a, [c, e.port_y, t]);
  n.nodes.set("TJ_MAIN_CARRIAGE", i);
  const l = n.batch("TJ-POS-003", "fixed_rails", "steel", a);
  for (const s of [-1.45, 1.45]) {
    l.box([c + 1, e.port_y + s, t + 0.3], [7.8, 0.24, 0.6]);
    for (const o of [c - 3, c + 5]) l.box([o, e.port_y + s, t + 0.5], [0.35, 0.6, 1]);
  }
  l.finish();
  const f = n.batch("TJ-POS-003", "moving_carriage", "yellow", r);
  for (const s of [-1.4, 1.4]) f.box([0, s, 0.4], [3.6, 0.5, 0.8]);
  for (const s of [-1.55, 1.55]) f.box([s, 0, 0.4], [0.5, 3.2, 0.8]);
  f.finish();
  for (const [s, o] of [["PORT", e.port_y], ["STBD", e.starboard_y]]) {
    const d = `TJ-SPUD-${s}`, m = `TJ-GUIDE-${s}`, u = s === "PORT" ? r : n.empty("TJ_AUX_GUIDE", a, [c, o, t]), { joint: p, content: g } = j(`TJ_SPUD_${s}`, u, [0, 0, -t]);
    n.nodes.set(`TJ_SPUD_${s}`, p);
    const [_, x] = e.z_range, y = e.radius;
    let T = n.batch(d, "steel_pile", "steel", g);
    T.beam([0, 0, _ + 0.7], [0, 0, x], y, 48), T.beam([0, 0, _], [0, 0, _ + 0.7], y * 0.34, 48, y), T.finish(!0);
    const P = n.batch(d, "pile_warning_rings", "orange", g), M = n.batch(d, "pile_reflectors", "white", g);
    for (let b = 0; b < 2; b++) {
      const h = x - 0.35 - b * 1.43;
      P.beam([0, 0, h - 0.96], [0, 0, h], y + 0.019, 24), M.beam([0, 0, h - 1.4], [0, 0, h - 0.96], y + 0.019, 24);
    }
    P.finish(!0), M.finish(!0), T = n.batch(d, "pile_top_cap", "yellow", g), T.tube([0, 0, x - 0.3], [0, 0, x + 0.25], y + 0.18, y - 0.12);
    for (const b of [-0.7, 0.7]) T.box([0, b, x + 0.42], [1.6, 0.24, 0.36]);
    T.finish(), T = n.batch(m, "open_guides", "yellow", u);
    for (const b of [1, 5.1]) T.tube([0, 0, b - 0.24], [0, 0, b + 0.24], y + 0.44, y + 0.12);
    for (const b of [1, 5.1]) for (const h of [-1.22, 1.22]) T.box([0, h, b], [3.05, 0.22, 0.26]);
    for (const b of [-1.35, 1.35])
      for (const h of [-1.3, 1.3])
        T.box([b, h, 2.8], [0.24, 0.24, 5.6]), T.box([b, h, 0.05], [0.65, 0.65, 0.18]);
    for (const b of [-1.3, 1.3])
      T.beam([-1.35, b, 0.4], [1.35, b, 4.8], 0.085, 4), T.beam([1.35, b, 0.4], [-1.35, b, 4.8], 0.085, 4);
    T.finish();
    const D = n.batch(m, "guide_access", "yellow", u);
    Do(D, -1.52, 0, 0.2, 5.65), D.finish();
    const w = n.batch(m, "guide_rollers", "silver", u);
    for (const b of [1, 5.1]) for (const h of [-1, 1]) w.beam([h * (y + 0.2), -0.32, b], [h * (y + 0.2), 0.32, b], 0.15, 16);
    w.finish(!0);
  }
}
function Ht(n, a) {
  const e = V.cranes, c = e.boom_length;
  for (const [t, i] of [["FWD", "forward_base"], ["MID", "middle_base"]]) {
    const r = `TJ-CRANE-${t}`, l = e[i], f = n.empty(`TJ_CRANE_${t}_MOUNT`, a, l);
    let s = n.batch(r, "pedestal", "white", f);
    s.beam([0, 0, 0], [0, 0, 2.6], 1, 32, 0.72), s.tube([0, 0, 2.55], [0, 0, 2.85], 1.08, 0.2), s.finish(!0);
    const o = n.batch(r, "slew_ring_fasteners", "steel", f);
    for (let h = 0; h < 24; h++) {
      const J = G * h / 24, v = 0.94 * Math.cos(J), E = 0.94 * Math.sin(J);
      o.beam([v, E, 2.8], [v, E, 2.98], 0.043, 6);
    }
    o.finish();
    const { joint: d, content: m } = j(`TJ_CRANE_${t}_SLEW`, f);
    n.nodes.set(`TJ_CRANE_${t}_SLEW`, d), s = n.batch(r, "slew_body", "yellow", m), s.beam([0, 0, 2.88], [0, 0, 3.25], 0.85, 32), s.box([-1.3, 0, 3.5], [1.4, 1.6, 1.2]);
    for (const h of [-0.82, 0.82])
      s.box([0, h, 3.48], [0.55, 0.2, 0.52]), s.tube([0, h - 0.1, 4], [0, h + 0.1, 4], 0.32, 0.2);
    s.finish();
    const u = n.batch(r, "cab", "white", m);
    u.box([-1.35, 1.15, 3.5], [1.6, 1.05, 1.7]), u.finish();
    const p = n.batch(r, "cab_glazing", "glass", m);
    p.box([-0.51, 1.15, 3.8], [0.045, 0.9, 0.75]), p.box([-1.35, 1.7, 3.8], [1.3, 0.035, 0.75]), p.finish();
    const { joint: g, content: _ } = j(`TJ_CRANE_${t}_BOOM`, m, [0, 0, e.pedestal_height]);
    n.nodes.set(`TJ_CRANE_${t}_BOOM`, g), g.rotation.x = -q(e.boom_luff_demo_deg[0]), s = n.batch(r, "tapered_box_boom", "yellow", _);
    const x = [];
    for (const [h, J, v] of [[0, 0.55, 0.65], [c, 0.21, 0.25]]) for (const [E, A] of [[-J, -v], [J, -v], [J, v], [-J, v]]) x.push([h, E, A]);
    s.add(x, [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]);
    for (let h = 0; h < Math.floor(c / 2) - 1; h++) s.box([2 + h * 2, 0, 0.48], [0.055, 0.8, 0.06]);
    s.finish();
    const y = n.batch(r, "boom_hinge_and_welds", "silver", _);
    y.beam([0, -1.05, 0], [0, 1.05, 0], 0.17, 24);
    for (const h of [1, 3, 5, 7, 9, 11, 13]) {
      const J = 0.65 - 0.4 * h / c;
      for (const v of [-0.51, 0.51]) y.beam([h, v, -J * 0.75], [h, v, J * 0.75], 0.018, 5);
    }
    y.finish();
    const T = n.batch(r, "boom_inspection", "yellow", _);
    for (const h of [-1, 1])
      for (let J = 0; J < 7; J++) {
        const v = 1.1 + 1.7 * J, E = 0.55 - 0.34 * v / c;
        T.beam([v, h * E, -0.43], [v + 1.21, h * (E - 0.03), 0.34], 0.058, 4);
      }
    T.finish();
    const P = n.batch(r, "boom_end_sheave", "steel", _);
    P.tube([c, -0.28, 0], [c, 0.28, 0], 0.38, 0.1), P.finish(!0);
    const M = n.empty(`TJ_CRANE_${t}_HOOK_ANCHOR`, _, [c, 0, 0]);
    M.rotation.y = q(e.boom_luff_demo_deg[0]);
    const { joint: D, content: w } = j(`TJ_CRANE_${t}_HOOK`, M, [0, 0, -2]);
    n.nodes.set(`TJ_CRANE_${t}_HOOK`, D), s = n.batch(r, "hook_block", "steel", w), s.box([0, 0, 0], [0.6, 0.6, 0.65]), s.finish(), s = n.batch(r, "hook_forging", "silver", w);
    const b = [];
    for (let h = 0; h < 19; h++) {
      const J = q(-210 + h * 270 / 18);
      b.push([0.28 * Math.cos(J), 0, -0.65 + 0.32 * Math.sin(J)]);
    }
    for (let h = 0; h < b.length - 1; h++) s.beam(b[h], b[h + 1], 0.075, 8);
    s.finish(!0);
  }
}
function jt(n, a) {
  const e = V.pipe, c = e.outer_radius;
  let t = n.batch("TJ-PIPE-002", "main_swept_pipe", "silver", a);
  to(t, so(e.main_route, 2), c, 0.07), t.finish(!0);
  const i = n.batch("TJ-PIPE-002", "flanges", "steel", a);
  for (const y of [13, 9, 3, -3, -18, -25, -33, -41]) wo(i, y < 10 ? [y, 2.5, 5] : [y, 9.3, 7.2], [1, 0, 0], c + 0.17, c - 0.08);
  i.finish();
  const r = n.batch("TJ-PIPE-002", "saddles", "white", a);
  for (const y of [5, -2, -18, -25, -33, -41]) {
    const T = W(y);
    r.box([y, 2.5, (T + 4.2) / 2], [0.35, 1.8, 4.2 - T]), r.box([y, 2.5, T + 0.06], [0.85, 2.1, 0.12]);
  }
  for (const y of [15, 20, 26, 32]) r.box([y, 9.3, 5.6], [0.28, 1.6, 2.2]);
  r.finish(), t = n.batch("TJ-PIPE-003", "pump_volute", "hull", a);
  const l = 64, f = -10, s = 2.5, o = 5, d = [];
  for (let y = 0; y < l; y++) {
    const T = G * y / l, P = 1.1 + 0.45 * y / l;
    d.push([f + P * Math.cos(T), o + P * Math.sin(T)]);
  }
  const m = [];
  for (const y of [-0.72, 0.72]) for (const [T, P] of d) m.push([T, s + y, P]);
  const u = [[...Array(l).keys()].reverse(), [...Array(l).keys()].map((y) => y + l)];
  for (let y = 0; y < l; y++) u.push([y, (y + 1) % l, (y + 1) % l + l, y + l]);
  t.add(m, u), t.box([f, s, 3.55], [2.8, 2.2, 0.5]), t.finish(), t = n.batch("TJ-PIPE-003", "pump_cover_and_inlet", "silver", a), t.tube([f, s - 0.76, o], [f, s - 1.45, o], 0.78, 0.57), wo(t, [f, s - 0.79, o], [0, 1, 0], 1.04, 0.56), t.finish(!0);
  const p = n.batch("TJ-PIPE-004", "barge_branch", "silver", a);
  to(p, so([[-10, 1.1, 5], [-10, -4, 5], [-8, -8.9, 5], [-8, -11.1, 5]], 1.5), 0.58, 0.06), p.finish(!0);
  const g = n.batch("TJ-PIPE-004", "outlet_flange", "steel", a);
  wo(g, [-8, -11.1, 5], [0, 1, 0], 0.75, 0.5), g.finish();
  const _ = n.batch("TJ-PIPE-003", "valves", "yellow", a);
  for (const [y, T, P] of [[-3, 2.5, 5], [-23, 2.5, 5], [-8, -7.3, 5]])
    _.tube([y - 0.13, T, P], [y + 0.13, T, P], 0.86, 0.54), _.beam([y, T, P + 0.6], [y, T, P + 1.8], 0.09, 12), _.tube([y, T, P + 1.75], [y, T, P + 1.83], 0.37, 0.3), _.beam([y - 0.35, T, P + 1.79], [y + 0.35, T, P + 1.79], 0.025, 6);
  _.finish();
  const x = n.batch("TJ-PIPE-002", "service_lines", "steel", a);
  for (const y of [3.6, 4]) to(x, so([[-42, y, 3.65], [-2, y, 3.65], [3, y, 4.3], [10, y, 4.3]], 0.6), 0.07);
  x.finish(!0);
}
function Kt(n, a) {
  const e = V.propulsion, c = e.prop_radius;
  for (const [t, i] of [["PORT", 1], ["STBD", -1]]) {
    const r = [e.shaft_x, i * e.shaft_y, e.shaft_z], l = n.batch(`TJ-SHAFT-${t}`, "shaft_and_strut", "steel", a);
    l.beam([r[0] - 1, r[1], r[2]], [r[0] + 7, r[1], r[2]], 0.17, 24);
    for (const P of [2.4, 5]) l.beam([r[0] + P, r[1], r[2]], [r[0] + P + 1, r[1], -0.65], 0.14, 8);
    l.finish(!0);
    const f = `TJ-PROP-${t}`, { joint: s, content: o } = j(`TJ_PROP_${t}`, a, r);
    n.nodes.set(`TJ_PROP_${t}`, s);
    let d = n.batch(f, "hub", "bronze", o);
    d.beam([-0.65, 0, 0], [0.5, 0, 0], 0.3, 32, 0.36), d.sphere([-0.6, 0, 0], [0.35, 0.3, 0.3]), d.finish(!0), d = n.batch(f, "twisted_blades", "bronze", o);
    const m = 18, u = 10;
    for (let P = 0; P < e.prop_blades; P++) {
      const M = [];
      for (const J of [-1, 1])
        for (let v = 0; v <= m; v++) {
          const E = v / m, A = 0.28 + (c - 0.28) * E, O = 0.24 + 0.4 * Math.sin(Math.PI * (E * 0.82 + 0.08)), I = P * G / e.prop_blades + i * 0.25 * E;
          for (let C = 0; C <= u; C++) {
            const $ = C / u - 0.5, R = i * $ * O * Math.sin(0.8 - 0.43 * E) + J * 0.027 * Math.sin(Math.PI * C / u) + 0.11 * E, z = $ * O * Math.cos(0.8 - 0.43 * E);
            M.push([R, A * Math.cos(I) - z * Math.sin(I), A * Math.sin(I) + z * Math.cos(I)]);
          }
        }
      const D = u + 1, w = (m + 1) * D, b = [];
      for (let J = 0; J < 2; J++)
        for (let v = 0; v < m; v++)
          for (let E = 0; E < u; E++) {
            const A = [J * w + v * D + E, J * w + v * D + E + 1, J * w + (v + 1) * D + E + 1, J * w + (v + 1) * D + E];
            b.push(J === 0 ? A : A.reverse());
          }
      const h = [...Array(D).keys()];
      for (let J = 1; J <= m; J++) h.push(J * D + u);
      for (let J = u - 1; J >= 0; J--) h.push(m * D + J);
      for (let J = m - 1; J > 0; J--) h.push(J * D);
      h.forEach((J, v) => {
        const E = h[(v + 1) % h.length];
        b.push([J, w + J, w + E, E]);
      }), d.add(M, b);
    }
    d.finish(!0);
    const p = `TJ-RUDDER-${t}`, { joint: g, content: _ } = j(`TJ_RUDDER_${t}`, a, [e.rudder_x, r[1], r[2]]);
    n.nodes.set(`TJ_RUDDER_${t}`, g), d = n.batch(p, "foil", "red", _);
    const x = 28, y = [];
    for (const P of [-1, 1]) {
      const M = P === -1 ? [...Array(x + 1).keys()].map((D) => D / x) : [...Array(x - 1).keys()].map((D) => (x - 1 - D) / x);
      for (const D of M) {
        const w = 0.24 * Math.sin(Math.PI * D) ** 0.65 + 0.025;
        y.push([1 - 2.4 * D, P * w]);
      }
    }
    d.polygon(y, -1.5, 1.5), d.finish(!0);
    const T = n.batch(p, "stock", "steel", _);
    T.beam([0, 0, 1.1], [0, 0, 2.6], 0.17, 24), T.finish(!0);
  }
}
function qt(n, a) {
  const e = n.batch("TJ-DETAIL-001", "deck_guardrails", "white", a), c = n.batch("TJ-DETAIL-001", "deck_coamings", "hull", a);
  for (const T of [-1, 1]) {
    const P = [-59, -54, -48, -40, -30, -20, -10, 0, 12, 20, 30, 36, 40, 45, 50, 55, 60].map((M) => [M, T * (no(M) - 0.15), W(M) + 0.06]);
    e.rail(P, 1.05, 2.2);
    for (let M = 0; M < P.length - 1; M++) c.beam(P[M], P[M + 1], 0.08, 4);
    e.rail([[39, T * 3.25, W(39)], [50, T * 3.25, 6.25], [60, T * 3.25, 6.25]], 1.05, 2.5), e.rail([[60, T * 3.25, 6.25], [60, T * 8.25, 6.25]], 1.05, 2);
  }
  e.rail([[-59, -10, 3.25], [-59, 10, 3.25]], 1.05, 2), e.finish(), c.finish();
  const t = n.batch("TJ-HULL-002", "fore_bulwark", "hull", a);
  for (const T of [-1, 1])
    for (const [P, M] of [[40, 45], [46, 51], [52, 58.5]]) {
      const D = [...Array(9).keys()].map((w) => P + (M - P) * w / 8);
      for (let w = 0; w < 8; w++) {
        const b = D[w], h = D[w + 1], J = [b, T * (no(b) - 0.1), W(b)], v = [h, T * (no(h) - 0.1), W(h)], E = [];
        for (const [A, O, I] of [J, v]) for (const [C, $] of [[0, 0], [T * 0.12, 0], [T * 0.12, 0.8], [0, 0.8]]) E.push([A, O + C, I + $]);
        t.add(E, [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]);
      }
    }
  t.finish();
  for (const [T, P] of [["PORT", 1], ["STBD", -1]]) {
    const M = `TJ-WINCH-${T}`, D = P * 7.8, w = n.batch(M, "windlass_platform", "white", a);
    w.box([36, D, 6.08], [4.7, 3.6, 0.24]);
    for (const z of [-1.8, 1.8]) for (const B of [-1.3, 1.3]) w.box([36 + z, D + B, 5.55], [0.18, 0.18, 1]);
    w.finish();
    const b = n.batch(M, "windlass_cradle", "silver", a);
    for (const z of [D - 1.3, D + 1.3])
      b.box([36, z, 6.55], [1.25, 0.28, 0.7]), b.tube([36, z - 0.14, 7.25], [36, z + 0.14, 7.25], 0.36, 0.17);
    b.box([34.65, D, 6.6], [0.95, 1.2, 0.7]), b.finish();
    const { joint: h, content: J } = j(`TJ_WINCH_${T}`, a, [36, D, 7.25]);
    n.nodes.set(`TJ_WINCH_${T}`, h);
    const v = n.batch(M, "drum", "steel", J);
    v.beam([0, -0.85, 0], [0, 0.85, 0], 0.6, 32), v.beam([0, -1.55, 0], [0, 1.55, 0], 0.15, 24);
    for (const z of [-0.95, 0.95]) v.tube([0, z - 0.055, 0], [0, z + 0.055, 0], 0.92, 0.2);
    v.finish(!0);
    const E = n.batch(M, "spooled_wire", "silver", J), A = 26, O = [];
    for (let z = 0; z <= A * 18; z++) {
      const B = G * A * z / (A * 18);
      O.push([0.635 * Math.cos(B), -0.78 + 1.56 * B / (G * A), 0.635 * Math.sin(B)]);
    }
    to(E, O, 0.022, void 0, 5), E.finish(!0);
    const I = n.batch(`TJ-SWING-CABLE-${T}`, "fixed_roller_fairleads", "steel", a);
    for (const [z, B, Q] of [[45, P * 9.6, 7.2], [54, P * 7.2, 6.95]]) {
      const H = W(z);
      I.box([z, B, H + 0.07], [0.95, 0.85, 0.14]);
      for (const N of [-0.25, 0.25]) I.beam([z + N, B, H + 0.14], [z + N, B, Q + 0.15], 0.14, 16);
    }
    I.finish(!0);
    const C = `TJ-ANCHOR-${T}`, $ = n.empty(`TJ_ANCHOR_${T}`, a, [55, P * 7.7, 6.9]), R = n.batch(C, "heavy_anchor", "steel", $);
    R.beam([0, 0, 0], [0, 0, 1.8], 0.16, 12), R.tube([0, -0.12, 1.85], [0, 0.12, 1.85], 0.32, 0.19);
    for (const z of [-1, 1]) R.add([[z * 0.15, -0.25, 0.2], [z * 1.25, -0.45, -0.15], [z * 0.8, 0.35, 0.85], [z * 0.15, 0.25, 0.2]], [[0, 2, 1], [0, 1, 3], [1, 2, 3], [2, 0, 3]]);
    R.finish();
  }
  const i = n.batch("TJ-DETAIL-001", "service_gallery", "white", a), r = n.batch("TJ-DETAIL-001", "service_grating", "steel", a), l = n.batch("TJ-DETAIL-001", "service_gallery_rails", "white", a);
  for (const T of [3.9, 5.2]) i.box([-27, T, 6.2], [34, 0.16, 0.24]);
  for (const T of [-43, -36, -29, -22, -15, -10]) {
    for (const P of [3.9, 5.2]) i.box([T, P, 4.65], [0.17, 0.17, 3.1]);
    i.box([T, 4.55, 6.2], [0.18, 1.45, 0.18]);
  }
  const f = [-43, -36, -29, -22, -15], s = [-36, -29, -22, -15, -10];
  f.forEach((T, P) => i.beam([T, 5.2, 3.4], [s[P], 5.2, 6.1], 0.08, 4));
  for (let T = 0; T < 170; T++) r.box([-43 + T * 0.2, 4.55, 6.34], [0.045, 1.3, 0.055]);
  l.rail([[-43, 3.9, 6.4], [-10, 3.9, 6.4]]), l.rail([[-43, 5.2, 6.4], [-10, 5.2, 6.4]]), Mo(i, l, [-48, 4.55, 3.25], [-43.2, 4.55, 6.38]), Mo(i, l, [-10, 4.55, 6.38], [-6.6, 4.55, 3.25]);
  for (const T of [3.25, 6.25, 9.25, 12.25])
    Mo(i, l, [14.7, -5, T], [14.7, 0, T + 3], 0.9), i.box([14.7, 0, T + 3], [1.25, 1.5, 0.15]);
  Do(i, 24.7, 1.2, 19, 28), i.finish(), r.finish(), l.finish();
  const o = n.batch("TJ-UTIL-001", "stern_service_house", "white", a);
  o.box([-37, -2, 4.75], [9.5, 4, 3]), o.box([-37, -2, 6.3], [9.9, 4.4, 0.18]), o.finish();
  const d = n.batch("TJ-UTIL-001", "deck_machinery", "hull", a);
  for (const [T, P, M, D, w] of [[-47, -3, 2.1, 1.4, 1], [-25, -3.1, 3.7, 2.4, 2], [8, -3.1, 3.2, 2.4, 1.6], [-15, -3.1, 2.7, 1.9, 1.2]])
    d.box([T, P, 3.2 + w / 2], [M, D, w]), d.box([T, P, 3.18], [M + 0.35, D + 0.35, 0.18]);
  d.finish();
  const m = n.batch("TJ-UTIL-001", "access_grilles", "black", a);
  for (let T = 0; T < 9; T++) m.box([-41.77, -2, 4 + T * 0.2], [0.035, 2.8, 0.07]);
  m.box([-32.22, -1, 4.55], [0.04, 0.75, 1.9]), m.finish();
  const u = n.batch("TJ-MOOR-001", "bollards_and_fairleads", "steel", a);
  for (const T of [-58, -45, -26, 5, 48, 57])
    for (const P of [-1, 1]) {
      const M = P * (no(T) - 1.1), D = W(T);
      u.box([T, M, D + 0.07], [1.6, 0.9, 0.14]);
      for (const w of [-0.47, 0.47])
        u.beam([T + w, M, D + 0.1], [T + w, M, D + 0.85], 0.2, 16), u.beam([T + w, M - 0.28, D + 0.82], [T + w, M + 0.28, D + 0.82], 0.15, 12);
    }
  u.finish();
  const p = n.batch("TJ-SAFE-001", "rescue_boat", "orange", a);
  p.sphere([25, -9.65, 8.25], [3.5, 1.05, 1.22], 36, 18), p.finish(!0);
  const g = n.batch("TJ-SAFE-001", "boat_windows", "glass", a);
  for (const T of [23, 24.1, 25.2, 26.3]) g.box([T, -10.45, 8.6], [0.65, 0.065, 0.36]);
  g.finish();
  const _ = n.batch("TJ-SAFE-001", "davit_and_cradle", "yellow", a);
  for (const T of [22.2, 27.8])
    _.beam([T, -8.7, 6.2], [T, -8.7, 10.1], 0.14, 12), _.beam([T, -8.7, 10.1], [T, -9.7, 10.7], 0.14, 12), _.beam([T, -9.7, 10.7], [T, -9.7, 9.05], 0.026, 6), _.box([T, -9.65, 7.2], [0.2, 2.4, 0.22]);
  _.finish();
  const x = n.batch("TJ-DETAIL-001", "worklight_posts", "white", a), y = n.batch("TJ-DETAIL-001", "worklight_lenses", "warm_light", a);
  for (const T of [-47, -31, -16, 6, 43, 57])
    for (const P of [-1, 1]) {
      const M = P * (no(T) - 0.65), D = W(T);
      x.beam([T, M, D], [T, M, D + 2.7], 0.045, 8), x.box([T, M - P * 0.18, D + 2.65], [0.36, 0.45, 0.18]), y.box([T, M - P * 0.18, D + 2.55], [0.29, 0.36, 0.035]);
    }
  x.finish(), y.finish();
}
function Qt(n, a) {
  const e = n.batch("TJ-DETAIL-001", "fabrication_hardware", "silver", a), c = n.batch("TJ-UTIL-001", "casing_recesses", "steel", a), t = n.batch("TJ-UTIL-001", "ventilation_hardware", "white", a);
  for (const f of [6.2, -6.2]) {
    for (const s of [f - 1.97, f + 1.97]) {
      for (let o = 0; o < 9; o++) c.box([-2.8, s, 4.1 + o * 0.23], [4.9, 0.025, 0.08]);
      for (const o of [-5.1, -0.5]) c.box([o, s, 8.1], [0.026, 0.02, 3.4]);
      for (const o of [6.5, 9.7]) c.box([-2.8, s, o], [4.65, 0.02, 0.023]);
    }
    Do(t, 0.43, f, 3.3, 10.4), t.rail([[-5.6, f - 1.7, 11.08], [-5.6, f + 1.7, 11.08]], 0.8, 1.4), to(t, so([[-4.6, f, 10.4], [-4.6, f, 12.1], [-5.7, f, 12.55]], 0.55), 0.3, 0.05);
    for (const s of [-4.8, -0.8]) for (const o of [6.7, 9.5]) e.beam([s, f + 2, o], [s, f + 2.06, o], 0.043, 6);
  }
  for (const f of [-40, -37, -34])
    c.box([f, -4.025, 4.6], [1.45, 0.045, 1.75]), t.box([f, -4.06, 4.6], [1.36, 0.05, 1.65]), e.box([f + 0.48, -4.11, 4.65], [0.04, 0.1, 0.25]);
  for (const [f, s] of [[-39, -2], [-35, -2], [20, 5.5], [29, -5.5]]) {
    const o = f < 0 ? 6.42 : V.deckhouse.roof_z + 0.15;
    t.box([f, s, o + 0.35], [1.65, 1.35, 0.7]);
    for (let d = 0; d < 8; d++) c.box([f - 0.65 + d * 0.18, s, o + 0.72], [0.05, 1, 0.018]);
  }
  c.finish(), t.finish();
  const i = n.batch("TJ-PIPE-002", "hydraulic_bundle", "yellow", a);
  for (let f = 0; f < 4; f++) {
    const s = 1.05 + f * 0.25;
    to(i, so([[-44, s, 3.55], [-23, s, 3.55], [-17, s, 4.2], [-12, s, 4.2]], 0.65), 0.05, void 0, 8);
  }
  i.finish(!0);
  for (let f = -42; f < -13; f += 4) {
    e.box([f, 1.5, 3.48], [0.09, 1.55, 0.13]);
    for (const s of [1.05, 1.3, 1.55, 1.8]) e.tube([f - 0.06, s, 3.55], [f + 0.06, s, 3.55], 0.072, 0.052, 12);
  }
  const r = n.batch("TJ-DETAIL-001", "deck_hatches", "white", a), l = n.batch("TJ-DETAIL-001", "safety_equipment", "orange", a);
  for (const [f, s] of [[-46, -6], [-29, 7], [-19, 7], [10, -6], [44, -6], [50, 6]]) {
    const o = W(f);
    r.box([f, s, o + 0.13], [1.55, 1, 0.22]), r.box([f, s, o + 0.26], [1.66, 1.11, 0.07]);
    for (const d of [-0.5, 0.5])
      e.beam([f + d, s - 0.35, o + 0.32], [f + d, s + 0.35, o + 0.32], 0.026, 6), e.box([f + d, s - 0.48, o + 0.33], [0.13, 0.12, 0.04]);
  }
  for (const [f, s] of [[-42, -1], [-21, 1], [8, -1], [39, 1]]) {
    const o = s * (no(f) - 0.7), d = W(f);
    l.box([f, o, d + 0.6], [0.6, 0.3, 1.1]), r.box([f, o - s * 0.18, d + 0.68], [0.42, 0.08, 0.28]), l.tube([f + 1.2, o - 0.1, d + 0.9], [f + 1.2, o + 0.1, d + 0.9], 0.35, 0.21, 24);
  }
  r.finish(), l.finish(), e.finish();
}
function Io(n, a, e, c) {
  if (typeof document > "u") return null;
  const t = document.createElement("canvas");
  t.width = a, t.height = e;
  const i = t.getContext("2d");
  if (!i) return null;
  i.clearRect(0, 0, a, e), i.fillStyle = c, i.textAlign = "center", i.textBaseline = "middle";
  for (const l of n)
    i.font = `${l.size}px ${l.font}`, i.save(), i.translate(a / 2, l.y), i.scale(l.sx ?? 1, 1), i.fillText(l.text, 0, 0), i.restore();
  const r = new S.CanvasTexture(t);
  return r.colorSpace = S.SRGBColorSpace, r.anisotropy = 8, r;
}
function kt(n, a) {
  const e = '"STHeiti","PingFang SC","Heiti SC","Noto Sans CJK SC","Microsoft YaHei",sans-serif', f = n.tier === "low" ? 48 : 96, s = Math.round((56.5 - 39.5) * f), o = Math.round((4.6 - 2) * f), d = (y) => (4.6 - y) * f, m = Io([
    { text: "天鲸号", y: d(3.75), size: Math.round(1.25 * f), font: e, sx: 1.24 },
    { text: "TIAN JING HAO", y: d(2.55), size: Math.round(0.39 * f), font: e, sx: 1.24 }
  ], s, o, "rgb(237,239,227)"), u = new S.MeshStandardMaterial({
    name: "TJ.identity",
    color: 16777215,
    transparent: !0,
    alphaTest: 0.2,
    roughness: 0.6,
    polygonOffset: !0,
    polygonOffsetFactor: -2,
    side: S.DoubleSide,
    ...m ? { map: m } : { opacity: 0 }
  }), p = 40, g = 12;
  for (const y of [1, -1]) {
    const T = [], P = [], M = [];
    for (let b = 0; b <= p; b++) {
      const h = 39.5 + 17 * b / p;
      for (let J = 0; J <= g; J++) {
        const v = 2 + 2.5999999999999996 * J / g, E = y * (Et(h, v) + 0.02);
        T.push(h, E, v), P.push(y > 0 ? (56.5 - h) / (56.5 - 39.5) : (h - 39.5) / (56.5 - 39.5), (v - 2) / (4.6 - 2));
      }
    }
    for (let b = 0; b < p; b++)
      for (let h = 0; h < g; h++) {
        const J = b * (g + 1) + h, v = (b + 1) * (g + 1) + h;
        y > 0 ? M.push(J, v + 1, v, J, J + 1, v + 1) : M.push(J, v, v + 1, J, v + 1, J + 1);
      }
    const D = new S.BufferGeometry();
    D.setAttribute("position", new S.Float32BufferAttribute(T, 3)), D.setAttribute("uv", new S.Float32BufferAttribute(P, 2)), D.setIndex(M), D.computeVertexNormals();
    const w = new S.Mesh(D, u);
    w.name = y > 0 ? "TJ-MARK-001::identity_port" : "TJ-MARK-001::identity_starboard", n.group("TJ-MARK-001", a).add(w);
  }
  n.box("TJ-MARK-001", "bridge_name_plate", [36.52, 0, 18.55], [0.08, 3.1, 0.78], "white", a);
  const _ = Io([{ text: "天鲸号", y: 64, size: 96, font: e }], 400, 128, "rgb(5,8,10)"), x = new S.Mesh(
    new S.PlaneGeometry(3, 0.75),
    new S.MeshStandardMaterial({ name: "TJ.plaque_glyphs", transparent: !0, alphaTest: 0.2, roughness: 0.7, ..._ ? { map: _ } : { opacity: 0 } })
  );
  x.quaternion.setFromRotationMatrix(new S.Matrix4().makeBasis(new S.Vector3(0, 1, 0), new S.Vector3(0, 0, 1), new S.Vector3(1, 0, 0))), x.position.set(36.568, 0, 18.55), x.name = "TJ-MARK-001::bridge_glyphs", n.group("TJ-MARK-001", a).add(x);
}
const lo = {
  ladder_pitch: V.ladder.reference_pitch_deg,
  cutter_spin: 0,
  carriage_travel: V.spuds.reference_carriage_q,
  spud_port: 0,
  spud_starboard: 0,
  winch_port: 0,
  winch_starboard: 0,
  prop_port: 0,
  prop_starboard: 0,
  rudder_port: 0,
  rudder_starboard: 0,
  crane_FWD_slew: 8,
  crane_FWD_luff: 32,
  crane_FWD_hoist: 2.6,
  crane_MID_slew: -5,
  crane_MID_luff: 23,
  crane_MID_hoist: 1.8
}, $o = {
  ladder_pitch: V.ladder.teaching_pitch_deg,
  carriage_travel: V.spuds.teaching_stroke,
  spud_port: V.spuds.vertical_demo_translation,
  spud_starboard: V.spuds.vertical_demo_translation,
  rudder_port: [-25, 25],
  rudder_starboard: [-25, 25],
  crane_FWD_slew: [-25, 25],
  crane_FWD_luff: V.cranes.boom_luff_demo_deg,
  crane_FWD_hoist: [0, 3.5],
  crane_MID_slew: [-25, 25],
  crane_MID_luff: V.cranes.boom_luff_demo_deg,
  crane_MID_hoist: [0, 3.5]
};
function Y(n, a, e, c, t, i) {
  const r = n.empty(`${e}::${a}`, n.group(e, i)), l = n.batch(e, a, c, r);
  return l.beam([0, 0, 0], [0, 0, 1], t, 8), l.finish(!0, r), r;
}
function Yt(n, a, e, c) {
  for (const o of ["PORT", "STBD"]) {
    for (let d = 0; d < 2; d++) Y(n, `lift_${o}_${d}`, "TJ-DREDGE-007", "steel", 0.033, e);
    for (let d = 0; d < 3; d++) Y(n, `swing_${o}_${d}`, `TJ-SWING-CABLE-${o}`, "steel", 0.03, e);
  }
  for (let o = 0; o < 10; o++) Y(n, `hinge_hydraulic_hose_${o}`, "TJ-DREDGE-007", "black", 0.055, e);
  Y(n, "carriage_barrel", "TJ-POS-003", "yellow", 0.17, e), Y(n, "carriage_rod", "TJ-POS-003", "silver", 0.08, e);
  for (const o of ["FWD", "MID"]) {
    const d = `TJ-CRANE-${o}`;
    Y(n, `hoist_wire_${o}`, d, "steel", 0.026, e), Y(n, `hydraulic_barrel_${o}`, d, "yellow", 0.22, e), Y(n, `hydraulic_rod_${o}`, d, "silver", 0.105, e);
  }
  const t = (o) => n.node(o), i = new S.Vector3(0, 0, 1), r = (o, d) => e.worldToLocal(Eo(o).localToWorld(d.clone())), l = (o, d, m) => {
    const u = m.clone().sub(d);
    o.position.copy(d), o.quaternion.setFromUnitVectors(i, u.clone().normalize()), o.scale.set(1, 1, Math.max(1e-4, u.length()));
  }, f = (o, d, m) => new S.Vector3(o, d, m);
  return { apply: (o = {}) => {
    const d = { ...lo };
    for (const [b, h] of Object.entries(o)) typeof h == "number" && (d[b] = h);
    const m = typeof o.ship_step_z == "number" ? o.ship_step_z : typeof o.ship_step_x == "number" ? o.ship_step_x : 0;
    a.position.x = m;
    for (const [b, [h, J]] of Object.entries($o)) d[b] = Math.max(h, Math.min(J, d[b]));
    t("TJ_LADDER").rotation.set(-q(d.ladder_pitch), 0, 0), t("TJ_CUTTER").rotation.set(0, 0, d.cutter_spin), t("TJ_MAIN_CARRIAGE").position.z = d.carriage_travel;
    for (const [b, h] of [["PORT", "port"], ["STBD", "starboard"]])
      t(`TJ_SPUD_${b}`).position.y = d[`spud_${h}`], t(`TJ_WINCH_${b}`).rotation.set(d[`winch_${h}`], 0, 0), t(`TJ_PROP_${b}`).rotation.set(0, 0, d[`prop_${h}`]), t(`TJ_RUDDER_${b}`).rotation.set(0, q(d[`rudder_${h}`]), 0);
    for (const b of ["FWD", "MID"])
      t(`TJ_CRANE_${b}_SLEW`).rotation.set(0, q(d[`crane_${b}_slew`]), 0), t(`TJ_CRANE_${b}_BOOM`).rotation.set(-q(d[`crane_${b}_luff`]), 0, 0), t(`TJ_CRANE_${b}_HOOK`).position.y = -d[`crane_${b}_hoist`];
    c.updateMatrixWorld(!0);
    const u = c.getWorldQuaternion(new S.Quaternion());
    for (const b of ["FWD", "MID"]) {
      const h = Eo(t(`TJ_CRANE_${b}_BOOM`)).getWorldQuaternion(new S.Quaternion()), J = u.clone().invert().multiply(h);
      t(`TJ_CRANE_${b}_HOOK_ANCHOR`).quaternion.copy(J.invert());
    }
    c.updateMatrixWorld(!0);
    const p = t("TJ_LADDER"), g = a.position.x;
    for (const [b, h] of [["PORT", 1], ["STBD", -1]]) {
      for (let N = 0; N < 2; N++) {
        const F = h * (1.5 + N * 0.25);
        l(t(`TJ-DREDGE-007::lift_${b}_${N}`), f(47, F, 15), r(p, f(20, F, 1)));
      }
      const J = h > 0 ? "port" : "starboard", v = Math.max(0, d[`winch_${J}`]), E = f(54, h * 7.2, 6.95), A = (N) => f(55 + 3 * N, h * (7.7 + 57.3 * N), 6.9 - 31.9 * Math.max(0, (N - 0.25) / 0.75)), O = (N) => A(N).add(f(0, 0, 1.85)).distanceTo(E), I = O(0) + v * 0.635;
      let C = 0, $ = 1;
      for (let N = 0; N < 32; N++) {
        const F = (C + $) / 2;
        O(F) < I ? C = F : $ = F;
      }
      const R = v ? (C + $) / 2 : 0, z = t(`TJ_ANCHOR_${b}`);
      z.position.copy(A(R));
      let B = A(R).add(f(0, 0, 1.85));
      o.anchored_world && (B = A(R).add(f(0, 0, 1.85)).add(f(-g, 0, 0)), z.position.copy(B.clone().sub(f(0, 0, 1.85)))), d[`winch_${J}`] = (B.distanceTo(E) - O(0)) / 0.635, t(`TJ_WINCH_${b}`).rotation.set(d[`winch_${J}`], 0, 0);
      const Q = [f(36, h * 7.8, 7.9), f(45, h * 9.6, 7.2), E, B], H = b === "PORT" ? !!o.winchCableBrokenPort : !!o.winchCableBrokenStarboard;
      for (let N = 0; N < 3; N++) {
        const F = t(`TJ-SWING-CABLE-${b}::swing_${b}_${N}`);
        F.visible = !H, H || l(F, Q[N], Q[N + 1]);
      }
    }
    const _ = f(40, -2.6, 4.6), x = f(38.6, -2.4, 6.8), y = r(p, f(3, -1.9, 1.8)), T = r(p, f(2.4, -1.9, 1)), P = [...Array(11).keys()].map((b) => {
      const h = b / 10;
      return _.clone().multiplyScalar((1 - h) ** 3).add(x.clone().multiplyScalar(3 * (1 - h) ** 2 * h)).add(y.clone().multiplyScalar(3 * (1 - h) * h * h)).add(T.clone().multiplyScalar(h ** 3));
    });
    for (let b = 0; b < 10; b++) {
      const h = P[b + 1].clone().sub(P[b]).normalize();
      l(t(`TJ-DREDGE-007::hinge_hydraulic_hose_${b}`), P[b].clone().addScaledVector(h, -9e-3), P[b + 1].clone().addScaledVector(h, 9e-3));
    }
    const M = f(-58, 7.6, 3.8), D = r(t("TJ_MAIN_CARRIAGE"), f(-1.8, -1.6, 0.6)), w = D.clone().sub(M).normalize();
    l(t("TJ-POS-003::carriage_barrel"), M, M.clone().addScaledVector(w, 1.9)), l(t("TJ-POS-003::carriage_rod"), M.clone().addScaledVector(w, 1.6), D);
    for (const b of ["FWD", "MID"]) {
      const h = `TJ-CRANE-${b}`, J = r(t(`TJ_CRANE_${b}_HOOK_ANCHOR`), f(0, 0, 0)), v = r(t(`TJ_CRANE_${b}_HOOK`), f(0, 0, 0));
      l(t(`${h}::hoist_wire_${b}`), J, v);
      const E = r(t(`TJ_CRANE_${b}_SLEW`), f(0.6, 0, 2.9)), A = r(t(`TJ_CRANE_${b}_BOOM`), f(5.2, 0, -0.35)), O = A.clone().sub(E).normalize();
      l(t(`${h}::hydraulic_barrel_${b}`), E, E.clone().addScaledVector(O, 3.1)), l(t(`${h}::hydraulic_rod_${b}`), E.clone().addScaledVector(O, 2.8), A);
    }
    return c.updateMatrixWorld(!0), d;
  } };
}
const mo = (n) => {
  const a = Math.max(0, Math.min(1, n));
  return a * a * (3 - 2 * a);
};
function Xt(n) {
  const a = mo(n / 0.16) * (1 - mo((n - 0.84) / 0.16)), e = mo((n - 0.16) / 0.18) * (1 - mo((n - 0.68) / 0.16)), c = n >= 0.36 && n <= 0.64 ? 2 * Math.sin(Math.PI * Math.max(0, Math.min(1, (n - 0.36) / 0.28))) ** 2 : 0, t = 4 * Math.PI * Math.max(0, Math.min(1, (n - 0.34) / 0.34));
  return {
    winch_port: 80 * a,
    winch_starboard: 80 * a,
    spud_port: -5 * a,
    ladder_pitch: 15 - 40 * e,
    cutter_spin: t,
    carriage_travel: c,
    ship_step_z: -c,
    anchored_world: n >= 0.34 && n <= 0.68,
    crane_FWD_luff: 10 + 20 * e,
    crane_MID_luff: 10 + 15 * e
  };
}
function Zt(n, a) {
  const e = (1 - Math.cos(Math.PI * 2 * a)) / 2;
  let c;
  if (n === "cutter_spin") c = Math.PI * 2 * 2 * a;
  else if (n === "prop_port" || n === "prop_starboard") c = Math.PI * 2 * 4 * a * (n === "prop_port" ? 1 : -1);
  else if (n.startsWith("winch_")) c = 30 * e;
  else if (n.startsWith("rudder_") || n.endsWith("_slew")) c = 25 * Math.sin(Math.PI * 2 * a);
  else {
    const [t, i] = $o[n], r = lo[n];
    c = r + ((r === i ? t : i) - r) * e;
  }
  return { [n]: c, ship_step_z: 0 };
}
const Oo = [
  { id: "internal_propulsion_plant", label: "主推双机轴系、舱内泥泵与绞刀变频电站", category: "propulsion", explode: [0, 6, -8] },
  { id: "internal_steering_drive", label: "双舵液压舵机与钢桩台车油压站", category: "propulsion", explode: [6, 0, -10] },
  { id: "internal_sensors_controller", label: "挖泥 PLC 主控台、浓度流量计与惯导", category: "sensor", explode: [0, 12, 8] },
  { id: "internal_control_wiring", label: "绞吸联动控制与高压供电总线", category: "detail", explode: [0, 8, 0] }
];
function oe(n, a) {
  const e = Wo(), c = Lo(n, a, Oo), t = n.getObjectByName("TJ_PROP_PORT"), i = n.getObjectByName("TJ_PROP_STBD"), r = n.getObjectByName("TJ_RUDDER_PORT"), l = n.getObjectByName("TJ_RUDDER_STBD"), f = uo(t, n) ?? new S.Vector3(6.1, -3.3, -53.5), s = uo(i, n) ?? new S.Vector3(-6.1, -3.3, -53.5), o = uo(r, n) ?? new S.Vector3(6.1, -3.3, -57.5), d = uo(l, n) ?? new S.Vector3(-6.1, -3.3, -57.5), m = [], u = [];
  {
    const _ = c.get("internal_propulsion_plant"), x = [
      { side: "p", pos: f, node: t ?? void 0 },
      { side: "s", pos: s, node: i ?? void 0 }
    ];
    for (const y of x) {
      const T = y.pos.x;
      Ho(_, [T, -1.2, -31.5], 5, 0.72, e), k(_, [T, -2, -37.2], [2.4, 2, 2.6], e.steel);
      const P = -38.5, M = -46.8, D = Math.abs(P - M), w = new S.Group();
      w.name = `TJ_INT_SHAFT_${y.side}_PIVOT`, w.position.set(T, -2, (P + M) * 0.5), _.add(w), U(w, [0, 0, -D * 0.5], [0, 0, D * 0.5], 0.28, e.steel, void 0, 14), k(w, [0, 0, 0], [0.95, 0.24, 0.7], e.gold), m.push({ src: y.node, target: w });
    }
    U(_, [0, 0.2, -10], [2.5, 0.2, -10], 1.5, e.copper, void 0, 20), U(_, [2.5, 0.2, -10], [2.5, 3.6, -10], 0.65, e.gold, void 0, 16), k(_, [-2.4, -0.4, -10], [3.4, 2.6, 4], e.steel), jo(_, [0, 0.6, 10], [4.2, 2.8, 3.6], e, e.amber);
  }
  {
    const _ = c.get("internal_steering_drive");
    k(_, [0, 0.2, -46], [4.6, 2, 3.2], e.steel), k(_, [0, 1.35, -46], [3.6, 0.4, 2.4], e.gold);
    for (const y of [-9.2, 9.2])
      U(_, [y * 0.25, 0.2, -46], [y, 0.2, -53], 0.22, e.gold, void 0, 10);
    const x = [
      { side: "p", pos: o, node: r ?? void 0 },
      { side: "s", pos: d, node: l ?? void 0 }
    ];
    for (const y of x) {
      const { x: T, z: P } = y.pos, M = 0.55;
      Ko(_, [T, M, P], 1.45, 0.98, 0.65, e.steel, 24), U(_, [T, -0.85, P], [T, M - 0.25, P], 0.44, e.steel, 0.52, 16);
      const D = new S.Group();
      D.name = `TJ_INT_RUDDER_${y.side}_PIVOT`, D.position.set(T, M + 0.45, P), _.add(D), k(D, [0, 0.2, 0], [2.4, 0.42, 0.85], e.gold), U(D, [0, -1.5, 0], [0, 0.35, 0], 0.32, e.copper, void 0, 14), u.push({ src: y.node, target: D });
    }
  }
  const p = [0, 16.4, 25], g = [0, 1.8, 2];
  {
    const _ = c.get("internal_sensors_controller");
    qo(_, p, [4.6, 1.8, 2.8], e), Qo(_, g, 0.85, e), k(_, [2.5, 2.4, -5], [1.4, 1.2, 1.4], e.teal);
    for (const x of [o, d])
      k(_, [x.x, 1.8, x.z + 1.8], [1.1, 0.9, 1.1], e.teal);
  }
  {
    const _ = c.get("internal_control_wiring"), x = 3.2;
    U(_, [1, p[1], p[2]], [1, x, p[2]], 0.2, e.teal, void 0, 8), U(_, [-1, p[1], p[2]], [-1, x, p[2]], 0.2, e.amber, void 0, 8), U(_, [1, x, 39.5], [1, x, -55.5], 0.22, e.teal, void 0, 8), U(_, [-1, x, 39.5], [-1, x, -55.5], 0.22, e.amber, void 0, 8), U(_, [0, 2, 10], [-1, x, 10], 0.2, e.amber, void 0, 8), U(_, [1, x, g[2]], [0, g[1] + 1.2, g[2]], 0.16, e.teal, void 0, 8);
    for (const y of [o, d])
      U(_, [1, x, -55.5], [y.x, 1.8, y.z + 1.8], 0.18, e.teal, void 0, 8);
  }
  return ko(a, Oo, c), {
    syncFromPivots() {
      for (const _ of m)
        _.src && (_.target.rotation.z = _.src.rotation.z);
      for (const _ of u)
        _.src && (_.target.rotation.y = _.src.rotation.y);
    }
  };
}
const te = {
  "TJ-HULL-001": "主船壳多面片系统",
  "TJ-HULL-002": "主甲板、艏升高甲板及槽壁",
  "TJ-HULL-003": "艉封板与钢桩工作开口",
  "TJ-SUP-001": "白色下层上建",
  "TJ-SUP-002": "驾驶台、窗带与檐口",
  "TJ-SUP-003": "通信桅杆与雷达",
  "TJ-DREDGE-001": "绞刀梯架/桥架主结构",
  "TJ-DREDGE-002": "绞刀轮毂及六臂挖岩母版",
  "TJ-DREDGE-003": "可替换刀齿与齿座",
  "TJ-DREDGE-004": "绞刀驱动箱、轴端与吸口",
  "TJ-DREDGE-005": "梯架耳轴与甲板安装座",
  "TJ-DREDGE-006": "艏部起吊门架与绳轮",
  "TJ-DREDGE-007": "桥架吊索、滑轮与液压软管",
  "TJ-PIPE-001": "梯架吸泥管",
  "TJ-PIPE-002": "甲板主管及支座",
  "TJ-PIPE-003": "可见泵壳与阀组",
  "TJ-PIPE-004": "装驳/岸管接口",
  "TJ-SPUD-PORT": "左舷钢桩（主桩）",
  "TJ-GUIDE-PORT": "钢桩导向架 PORT",
  "TJ-SPUD-STBD": "右舷钢桩（辅桩）",
  "TJ-GUIDE-STBD": "钢桩导向架 STBD",
  "TJ-POS-003": "主钢桩台车、轨道与油缸",
  "TJ-WINCH-PORT": "横移绞车 PORT",
  "TJ-SWING-CABLE-PORT": "横移钢缆 PORT",
  "TJ-ANCHOR-PORT": "横移锚 PORT",
  "TJ-WINCH-STBD": "横移绞车 STBD",
  "TJ-SWING-CABLE-STBD": "横移钢缆 STBD",
  "TJ-ANCHOR-STBD": "横移锚 STBD",
  "TJ-CRANE-FWD": "吊机 A",
  "TJ-CRANE-MID": "吊机 B",
  "TJ-SHAFT-PORT": "轴系 PORT",
  "TJ-PROP-PORT": "螺旋桨 PORT",
  "TJ-RUDDER-PORT": "舵 PORT",
  "TJ-SHAFT-STBD": "轴系 STBD",
  "TJ-PROP-STBD": "螺旋桨 STBD",
  "TJ-RUDDER-STBD": "舵 STBD",
  "TJ-UTIL-001": "排气结构与通风围壁",
  "TJ-SAFE-001": "救生艇与吊架",
  "TJ-MOOR-001": "系泊装置与导缆孔",
  "TJ-DETAIL-001": "栏杆、平台、梯道与格栅",
  "TJ-MARK-001": "船名与标识"
};
function ee(n) {
  return n.startsWith("TJ-HULL") ? n === "TJ-HULL-002" ? "deck" : "hull" : n.startsWith("TJ-SUP") || n === "TJ-UTIL-001" ? "superstructure" : /PROP|RUDDER|SHAFT/.test(n) ? "propulsion" : n === "TJ-MARK-001" ? "decal" : /DREDGE|SPUD|GUIDE|POS|CRANE|WINCH|ANCHOR|SWING|PIPE/.test(n) ? "weapon" : "detail";
}
const ne = {
  ladder_pitch: "绞刀桥架俯仰 (-55°~15°)",
  cutter_spin: "六臂绞刀旋转",
  carriage_travel: "主桩台车纵移 (0~2 m)",
  spud_port: "左舷主钢桩升降",
  spud_starboard: "右舷辅钢桩升降",
  winch_port: "左舷横移绞车收放",
  winch_starboard: "右舷横移绞车收放",
  prop_port: "左螺旋桨旋转",
  prop_starboard: "右螺旋桨旋转",
  rudder_port: "左舵转向 ±25°",
  rudder_starboard: "右舵转向 ±25°",
  crane_FWD_slew: "吊机 A 回转",
  crane_FWD_luff: "吊机 A 变幅",
  crane_FWD_hoist: "吊机 A 起升",
  crane_MID_slew: "吊机 B 回转",
  crane_MID_luff: "吊机 B 变幅",
  crane_MID_hoist: "吊机 B 起升"
};
function ie(n) {
  const a = new S.Group();
  a.name = "TIANJING_PURE_CODE";
  const e = new S.Group();
  e.name = "TJ_CONTRACT_FRAME", e.quaternion.setFromRotationMatrix(new S.Matrix4().set(0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 1)), a.add(e);
  const c = n?.geometryTier ?? "high", t = new At(n?.coatingResolution ?? (c === "high" ? 256 : 128), c), i = t.empty("TJ_ROOT", e), r = t.empty("TJ_HULL", i), l = $t(t, r);
  Yo(l, [0, 1, 2], {
    keel: V.global.keel_z,
    top: V.global.main_deck_z,
    soil: 1.17,
    drains: [
      [-48, 3.2],
      [-24, 3.2],
      [-8, 3.2],
      [17.5, 3.2],
      [32, 4.5],
      [46, 5.6],
      [57.5, 6.2]
    ]
  }), Gt(t, r), Wt(t, i, r), Lt(t, r), Ht(t, r), jt(t, r), Kt(t, r), qt(t, r), Qt(t, r), Ot(t, r), Xo(
    a,
    /::(?:slew_ring_fasteners|grating|grate|spooled_wire|mast_lamps|access_grilles|hydraulic_bundle|flanges|grate_slats|boom_hinge_and_welds|casing_recesses)/,
    /::(?:deck_guardrails|ventilation_hardware|bollards_and_fairleads|worklight_posts|window_frames|gallery_rails|handrails|safety_equipment|deck_hatches|access_ladders|inspection_hardware)/
  );
  const f = Yt(t, i, r, e);
  kt(t, r), f.apply(), a.updateMatrixWorld(!0);
  const s = new Zo(), o = /* @__PURE__ */ new Map(), d = new S.Matrix4().copy(e.matrixWorld).invert(), m = new S.Vector3(0, 0, 4);
  for (const { cid: h, parent: J, group: v } of t.componentGroups) {
    if (!v.children.length) continue;
    const E = (o.get(h) ?? 0) + 1;
    o.set(h, E);
    const A = E === 1 ? h : `${h}@${J.name}`, O = (te[h] ?? h) + (E === 1 ? "" : `（${J.name.replace(/^TJ_/, "")}）`), C = new S.Box3().setFromObject(v).getCenter(new S.Vector3()).applyMatrix4(d), $ = ee(h), R = new S.Vector3(
      (C.x - m.x) * 0.08,
      (C.y - m.y) * 0.35,
      $ === "hull" ? -6 : $ === "propulsion" ? -5 : $ === "deck" ? 2 : 4 + Math.max(0, C.z - m.z) * 0.45
    ), z = J.getWorldQuaternion(new S.Quaternion()).invert().multiply(e.getWorldQuaternion(new S.Quaternion())), B = R.applyQuaternion(z);
    s.register(A, O, $, v, [B.x, B.y, B.z]);
  }
  const u = n?.includeTeachingInternals ? oe(a, s) : null, p = [
    { id: "ladder_pitch", label: "绞刀桥架俯仰", min: -55, max: 15, step: 1, defaultValue: lo.ladder_pitch, unit: "°" },
    { id: "carriage_travel", label: "主桩台车行程", min: 0, max: 2, step: 0.05, defaultValue: 0, unit: "m" },
    { id: "spud_port", label: "左舷主钢桩下放", min: -5, max: 0, step: 0.1, defaultValue: 0, unit: "m" },
    { id: "spud_starboard", label: "右舷辅钢桩下放", min: -5, max: 0, step: 0.1, defaultValue: 0, unit: "m" },
    { id: "winch", label: "横移绞车放缆（转角）", min: 0, max: 80, step: 1, defaultValue: 0, unit: "rad" },
    { id: "crane_FWD_slew", label: "吊机 A 回转", min: -25, max: 25, step: 1, defaultValue: 0, unit: "°" },
    { id: "crane_FWD_luff", label: "吊机 A 变幅", min: 10, max: 50, step: 1, defaultValue: 10, unit: "°" },
    { id: "crane_MID_slew", label: "吊机 B 回转", min: -25, max: 25, step: 1, defaultValue: 0, unit: "°" },
    { id: "crane_MID_luff", label: "吊机 B 变幅", min: 10, max: 50, step: 1, defaultValue: 10, unit: "°" },
    { id: "rudder", label: "双舵舵角", min: -25, max: 25, step: 1, defaultValue: 0, unit: "°" }
  ], g = Object.fromEntries(p.map((h) => [h.id, h.defaultValue])), _ = () => ({
    ladder_pitch: g.ladder_pitch,
    carriage_travel: g.carriage_travel,
    spud_port: g.spud_port,
    spud_starboard: g.spud_starboard,
    winch_port: g.winch,
    winch_starboard: g.winch,
    crane_FWD_slew: g.crane_FWD_slew,
    crane_FWD_luff: g.crane_FWD_luff,
    crane_MID_slew: g.crane_MID_slew,
    crane_MID_luff: g.crane_MID_luff,
    rudder_port: g.rudder,
    rudder_starboard: g.rudder
  }), x = () => {
    f.apply(_()), u?.syncFromPivots();
  }, y = new ot(g, x);
  y.register({
    id: "workcycle",
    label: "作业循环：抛锚→落桥架→绞刀切削→台车步进",
    duration: 8,
    loop: !0,
    apply: (h) => {
      f.apply(Xt(h % 8 / 8)), u?.syncFromPivots();
    }
  });
  for (const h of Object.keys(lo))
    y.register({
      id: h,
      label: ne[h] ?? h,
      duration: 8,
      loop: !0,
      apply: (J) => {
        f.apply(Zt(h, J % 8 / 8)), u?.syncFromPivots();
      }
    });
  y.register({
    id: "explode_demo",
    label: "全船组件爆炸拆装演示",
    duration: 4,
    loop: !0,
    apply: (h) => {
      s.setExplode(0.5 - 0.5 * Math.cos(h / 4 * Math.PI * 2));
    }
  }), x();
  const T = V.propulsion, P = [
    {
      id: "TJ_PROP_PORT",
      label: "左舷定距桨",
      side: "port",
      kind: "propeller",
      nodeName: "TJ_PROP_PORT",
      positionSceneM: [T.shaft_y, T.shaft_z, T.shaft_x],
      shaftAxisScene: [0, 0, 1],
      diameterM: T.prop_radius * 2,
      immersionM: Math.max(0.5, 3.3),
      designRpm: 110
    },
    {
      id: "TJ_PROP_STBD",
      label: "右舷定距桨",
      side: "starboard",
      kind: "propeller",
      nodeName: "TJ_PROP_STBD",
      positionSceneM: [-6.1, T.shaft_z, T.shaft_x],
      shaftAxisScene: [0, 0, 1],
      diameterM: T.prop_radius * 2,
      immersionM: Math.max(0.5, 3.3),
      designRpm: 110
    }
  ], M = { ...lo }, D = (h) => {
    const J = typeof h.dtSec == "number" && Number.isFinite(h.dtSec) ? Math.max(0, h.dtSec) : 0, v = h.advancing !== !1;
    typeof h.ladderPitchDeg == "number" && Number.isFinite(h.ladderPitchDeg) && (M.ladder_pitch = h.ladderPitchDeg), typeof h.spudPortTravelM == "number" && Number.isFinite(h.spudPortTravelM) && (M.spud_port = h.spudPortTravelM), typeof h.spudStarboardTravelM == "number" && Number.isFinite(h.spudStarboardTravelM) && (M.spud_starboard = h.spudStarboardTravelM), typeof h.carriageTravelM == "number" && Number.isFinite(h.carriageTravelM) && (M.carriage_travel = h.carriageTravelM), typeof h.winchPortRad == "number" && Number.isFinite(h.winchPortRad) && (M.winch_port = h.winchPortRad), typeof h.winchStarboardRad == "number" && Number.isFinite(h.winchStarboardRad) && (M.winch_starboard = h.winchStarboardRad), h.winchCableBrokenPort !== void 0 && (M.winchCableBrokenPort = h.winchCableBrokenPort), h.winchCableBrokenStarboard !== void 0 && (M.winchCableBrokenStarboard = h.winchCableBrokenStarboard);
    const E = h.rudderPortDeg ?? h.rudderDeg, A = h.rudderStarboardDeg ?? h.rudderDeg;
    if (typeof E == "number" && Number.isFinite(E) && (M.rudder_port = E), typeof A == "number" && Number.isFinite(A) && (M.rudder_starboard = A), typeof h.cutterPhaseRad == "number" && Number.isFinite(h.cutterPhaseRad) ? M.cutter_spin = h.cutterPhaseRad : v && J > 0 && typeof h.cutterRpm == "number" && Number.isFinite(h.cutterRpm) && (M.cutter_spin = (Number(M.cutter_spin ?? 0) + h.cutterRpm * (_o / 60) * J) % _o), v && J > 0) {
      const O = typeof h.speedMps == "number" ? h.speedMps / 7.2 * 110 : 0, I = h.propPortRpm ?? h.propRpm ?? O, C = h.propStarboardRpm ?? h.propRpm ?? O;
      M.prop_port = Number(M.prop_port ?? 0) + I * (_o / 60) * J, M.prop_starboard = Number(M.prop_starboard ?? 0) - C * (_o / 60) * J;
    }
    f.apply(M), u?.syncFromPivots();
  }, w = tt({
    root: a,
    registry: s,
    propulsionAnchors: P,
    channels: [
      "ladder_pitch",
      "carriage_travel",
      "spud_port",
      "spud_starboard",
      "winch",
      "rudder",
      "cutterRpm",
      "winchCableBrokenPort",
      "winchCableBrokenStarboard"
    ],
    onChannel: (h, J) => h === "winchCableBrokenPort" ? (D({ winchCableBrokenPort: J > 0 }), !0) : h === "winchCableBrokenStarboard" ? (D({ winchCableBrokenStarboard: J > 0 }), !0) : h === "cutterRpm" ? (D({ dtSec: 0.1, cutterRpm: J, advancing: !0 }), !0) : h in g ? (g[h] = J, x(), !0) : !1,
    onTelemetry: D
  });
  n?.qualityTier && w.setQualityTier(n.qualityTier);
  const b = {
    metadata: {
      shipId: "tianjing",
      title: "天鲸号绞吸挖泥船",
      loaM: V.global.hull_length,
      beamM: V.global.half_beam * 2,
      dwlOffsetM: 0,
      originNote: "Contract frame DWL x CL x hull midpoint; scene +Z bow, +X port, +Y up (matches v1.3.0 GLB)"
    },
    root: a,
    registry: s,
    animator: y,
    rig: w,
    propulsionAnchors: P,
    controls: p,
    controlValues: g,
    setControl: (h, J) => {
      g[h] = J, y.currentId() || x();
    },
    setExplode: (h) => s.setExplode(h),
    exportGLB: () => nt(b),
    dispose: () => {
      et(a, [t.mats]);
    }
  };
  return b;
}
export {
  ie as createPureTianjingShip
};
