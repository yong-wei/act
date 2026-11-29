import * as M from "three";
import { E as vo, B as yo, x as zo, f as L, y as wo, S as Io, P as Oo, i as Vo, j as Co, e as Bo, T as ao } from "./chunks/exporter-_lmffOkI.mjs";
import { toCreasedNormals as $o } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import "three/examples/jsm/exporters/GLTFExporter.js";
import { b as No } from "./chunks/offsetHull-BY8jyGe0.mjs";
const Go = { hull_length: 120, half_beam: 11.5, main_deck_z: 3.2, paint_boundary_z: 0.15 }, Uo = [-60, -53, -40, -20, 0, 20, 38, 50, 60], Fo = [10.2, 11, 11.5, 11.5, 11.5, 11.5, 11.3, 10.5, 8.6], Wo = [8.4, 10, 10.9, 11.2, 11.2, 11.1, 10, 7.9, 5.2], Lo = [6.2, 7.8, 9, 9.4, 9.4, 9.2, 8, 5.8, 3.6], Ho = [-3.4, -4.8, -5.48, -5.48, -5.48, -5.48, -5.1, -4.2, -3.2], jo = [3.2, 3.2, 3.2, 3.2, 3.2, 3.2, 5.5, 6.2, 6.2], Ko = { x_range: [38.5, 60], half_width: 3 }, qo = { x_range: [16, 35], halfwidth_lower: 8.2, halfwidth_bridge: 10.1, lower_z: 3.2, floor_z: [3.2, 6.2, 9.2, 12.2, 15.2], bridge_top_z: 18.4, roof_z: 18.9 }, Qo = { trunnion: [40, 0, 3.8], length: 38, halfwidth: 2.2, beam_depth: 1.8, reference_pitch_deg: 15, teaching_pitch_deg: [-55, 15], cutter_radius: 1.5, cutter_length: 1.8 }, Xo = { reference_x: -54, port_y: 9.2, starboard_y: -9.2, radius: 0.9, z_range: [-7.5, 27], teaching_stroke: [0, 2], vertical_demo_translation: [-5, 0], reference_carriage_q: 0 }, ko = { forward_base: [-25, -8.8, 3.2], middle_base: [-36, 8.8, 3.2], boom_length: 15, pedestal_height: 4, boom_luff_demo_deg: [10, 50], note: "A/B relative labels only; 11m proposed stagger is not an as-built fact or minimum separation. User rejected the claim that the top cranes were exactly mirrored." }, Yo = { outer_radius: 0.65, main_route: [[39, 0, 3.8], [37.2, 0, 3.8], [37.2, 9.3, 7.2], [13, 9.3, 7.2], [9, 2.5, 5], [-44, 2.5, 5]] }, Zo = { shaft_x: -53.5, shaft_y: 6.1, shaft_z: -3.3, prop_radius: 1.7, rudder_x: -57.5, prop_blades: 4, tunnel_radius: 2.08, tunnel_x_range: [-61, -48] }, ot = {
  global: Go,
  longitudinal_controls: Uo,
  deck_halfwidth: Fo,
  dwl_halfwidth: Wo,
  bilge_halfwidth: Lo,
  keel_z_controls: Ho,
  deck_z_controls: jo,
  bow_slot: Ko,
  deckhouse: qo,
  ladder: Qo,
  spuds: Xo,
  cranes: ko,
  pipe: Yo,
  propulsion: Zo
}, tt = 0.65, et = { hull: { seed: 4127, tile_m: [16, 8], panels_per_tile: [3, 5], color_variation: 0.16, fine_color: 0.024, weld_color: -0.025, streak_color: 0.012, rough_variation: 0.14, height_m: 15e-4 }, red: { seed: 4144, tile_m: [16, 8], panels_per_tile: [3, 5], color_variation: 0.24, fine_color: 0.024, weld_color: -0.025, streak_color: 0, rough_variation: 0.14, height_m: 2e-3 }, deck: { seed: 4161, tile_m: [8, 8], panels_per_tile: [0, 0], color_variation: 0.19, fine_color: 0.024, weld_color: -0.025, streak_color: 0, rough_variation: 0.14, height_m: 9e-4 }, white: { seed: 4178, tile_m: [12, 8], panels_per_tile: [0, 0], color_variation: 0.12, fine_color: 0.024, weld_color: -0.025, streak_color: 0.012, rough_variation: 0.14, height_m: 6e-4 }, yellow: { seed: 4195, tile_m: [8, 8], panels_per_tile: [0, 0], color_variation: 0.15, fine_color: 0.024, weld_color: -0.025, streak_color: 0, rough_variation: 0.14, height_m: 8e-4 } }, nt = {
  normal_scale: tt,
  materials: et
}, eo = nt, So = Object.keys(eo.materials), Do = (e) => eo.materials[e]?.tile_m ?? [8, 8];
function st(e) {
  let c = e >>> 0;
  return () => {
    c = c + 1831565813 >>> 0;
    let n = c;
    return n = Math.imul(n ^ n >>> 15, n | 1), n ^= n + Math.imul(n ^ n >>> 7, n | 61), ((n ^ n >>> 14) >>> 0) / 4294967296;
  };
}
const rt = (e) => e <= 31308e-7 ? e * 12.92 : 1.055 * e ** (1 / 2.4) - 0.055;
function ho(e, c, n) {
  const s = new M.DataTexture(e, c, c, M.RGBAFormat, M.UnsignedByteType);
  return s.wrapS = s.wrapT = M.RepeatWrapping, s.magFilter = M.LinearFilter, s.minFilter = M.LinearMipmapLinearFilter, s.generateMipmaps = !0, s.anisotropy = 8, s.colorSpace = n ? M.SRGBColorSpace : M.NoColorSpace, s.needsUpdate = !0, s;
}
function at(e, c, n, s, o, i = 256) {
  const a = eo.materials[e];
  if (!a) return;
  const t = st(a.seed), r = [];
  for (const [D, d] of [[1, 0.5], [2, 0.27], [4, 0.13], [9, 0.07]])
    for (let b = 0; b < 5; b++) {
      const u = 1 + Math.floor(t() * (D + 1)), x = 1 + Math.floor(t() * (D + 1)), R = t() * Math.PI * 2, A = new Float32Array(i), P = new Float32Array(i), v = new Float32Array(i), I = new Float32Array(i);
      for (let O = 0; O < i; O++) {
        const B = 2 * Math.PI * u * (O / i) + R, $ = 2 * Math.PI * x * (O / i);
        A[O] = Math.sin(B), P[O] = Math.cos(B), v[O] = Math.sin($), I[O] = Math.cos($);
      }
      r.push({ amp: d / 5, su: A, cu: P, sv: v, cv: I });
    }
  const [l, f] = a.panels_per_tile, h = new Uint8Array(i * i * 4), _ = new Uint8Array(i * i * 4), T = new Uint8Array(i * i * 4), J = new Float32Array(i * i), w = new Float32Array(i * i), g = new Float32Array(i * i), y = new Float32Array(i * i);
  for (let D = 0; D < i; D++) {
    const d = D / i, b = f ? Math.exp(-((Math.sin(Math.PI * d * f) / 0.025) ** 2)) : 0;
    for (let u = 0; u < i; u++) {
      const x = u / i;
      let R = 0;
      for (const E of r) R += E.amp * (E.su[u] * E.cv[D] + E.cu[u] * E.sv[D]);
      const A = t() - 0.5, P = l ? Math.exp(-((Math.sin(Math.PI * (x * l + 0.1 * Math.floor(d * f))) / 0.025) ** 2)) : 0, v = Math.max(P, b), I = Math.sin(2 * Math.PI * (x * 23 + 0.035 * Math.sin(d * 5))) * Math.sin(Math.PI * d) ** 2, O = D * i + u;
      w[O] = R, g[O] = A, y[O] = v;
      const B = 1 + a.color_variation * R + a.fine_color * A + a.weld_color * v + a.streak_color * I;
      for (let E = 0; E < 3; E++) h[O * 4 + E] = Math.round(255 * rt(Math.min(1, Math.max(0, n[E] * B))));
      h[O * 4 + 3] = 255;
      const $ = Math.min(0.95, Math.max(0.05, o + a.rough_variation * R + 0.015 * A + 0.025 * v));
      _[O * 4] = 255, _[O * 4 + 1] = Math.round($ * 255), _[O * 4 + 2] = Math.round(s * 255), _[O * 4 + 3] = 255, J[O] = a.height_m * (0.5 * R + 0.025 * A + 0.4 * v);
    }
  }
  const m = a.tile_m[0] / i, p = a.tile_m[1] / i;
  for (let D = 0; D < i; D++)
    for (let d = 0; d < i; d++) {
      const b = D * i + d, u = (J[D * i + (d + 1) % i] - J[D * i + (d + i - 1) % i]) / 2, x = (J[(D + 1) % i * i + d] - J[(D + i - 1) % i * i + d]) / 2;
      let R = -u / m, A = -x / p, P = 1;
      const v = Math.hypot(R, A, P);
      R /= v, A /= v, P /= v, T[b * 4] = Math.round((R * 0.5 + 0.5) * 255), T[b * 4 + 1] = Math.round((A * 0.5 + 0.5) * 255), T[b * 4 + 2] = Math.round((P * 0.5 + 0.5) * 255), T[b * 4 + 3] = 255;
    }
  c.map = ho(h, i, !0);
  const S = ho(_, i, !1);
  c.roughnessMap = S, c.metalnessMap = S, c.normalMap = ho(T, i, !1), c.normalScale.set(eo.normal_scale, eo.normal_scale), c.color.setRGB(1, 1, 1), c.roughness = 1, c.metalness = 1, c.userData.surfaceTile = a.tile_m, c.needsUpdate = !0;
}
function Ro(e, c) {
  const n = e.index ? e.toNonIndexed() : e, s = n.attributes.position, o = new Float32Array(s.count * 2), i = new M.Vector3(), a = new M.Vector3(), t = new M.Vector3(), r = [[1, 2], [0, 2], [0, 1]];
  for (let l = 0; l < s.count / 3; l++) {
    i.fromBufferAttribute(s, l * 3), a.fromBufferAttribute(s, l * 3 + 1), t.fromBufferAttribute(s, l * 3 + 2);
    const f = a.clone().sub(i).cross(t.clone().sub(i)), h = [Math.abs(f.x), Math.abs(f.y), Math.abs(f.z)], _ = h[0] >= h[1] && h[0] >= h[2] ? 0 : h[1] >= h[2] ? 1 : 2, [T, J] = r[_], w = c(l);
    for (let g = 0; g < 3; g++) {
      const y = [s.getX(l * 3 + g), s.getY(l * 3 + g), s.getZ(l * 3 + g)];
      o[(l * 3 + g) * 2] = y[T] / w[0], o[(l * 3 + g) * 2 + 1] = y[J] / w[1];
    }
  }
  return n.setAttribute("uv", new M.BufferAttribute(o, 2)), n !== e && e.dispose(), n;
}
const V = ot, G = Math.PI * 2, j = (e) => e * Math.PI / 180, ct = {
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
function it(e = 256) {
  const c = {};
  for (const [n, [s, o, i]] of Object.entries(ct)) {
    const a = new M.Color().setRGB(s[0], s[1], s[2], M.LinearSRGBColorSpace), t = new M.MeshStandardMaterial({ name: `TJ.${n}`, color: a, metalness: o, roughness: i, side: M.DoubleSide });
    t.shadowSide = M.BackSide, (n === "warm_light" || n === "nav_red" || n === "nav_green") && (t.emissive = a.clone(), t.emissiveIntensity = 2), So.includes(n) && at(n, t, s, o, i, e), c[n] = t;
  }
  return c;
}
function Eo(e, c, n, s, o) {
  const i = 2 * o ** 3 - 3 * o * o + 1, a = o ** 3 - 2 * o * o + o, t = -2 * o ** 3 + 3 * o * o, r = o ** 3 - o * o;
  return e.map((l, f) => i * l + a * n[f] + t * c[f] + r * s[f]);
}
function to(e, c, n) {
  const s = e.slice(1).map((r, l) => r - e[l]), o = c.slice(1).map((r, l) => (r - c[l]) / s[l]), i = [o[0]];
  for (let r = 1; r < e.length - 1; r++)
    if (o[r - 1] * o[r] <= 0) i.push(0);
    else {
      const l = 2 * s[r] + s[r - 1], f = s[r] + 2 * s[r - 1];
      i.push((l + f) / (l / o[r - 1] + f / o[r]));
    }
  i.push(o[o.length - 1]);
  let a = s.length - 1;
  for (let r = 0; r < s.length; r++) if (n <= e[r + 1]) {
    a = r;
    break;
  }
  const t = Math.max(0, Math.min(1, (n - e[a]) / s[a]));
  return Eo([c[a]], [c[a + 1]], [i[a] * s[a]], [i[a + 1] * s[a]], t)[0];
}
function bo(e, c = 1) {
  const n = V, s = n.longitudinal_controls, o = to(s, n.deck_halfwidth, e), i = to(s, n.dwl_halfwidth, e), a = to(s, n.bilge_halfwidth, e), t = to(s, n.keel_z_controls, e), r = to(s, n.deck_z_controls, e), l = [[e, 0, t], [e, c * a, t + 0.65], [e, c * i, 0], [e, c * o, r]], f = [[0, c * 6, 0], [0, c * 2.8, 1.8], [0, c * Math.max(0.3, 2 * (o - i)), 3], [0, c * 0.1, 3]];
  return { pts: l, tang: f };
}
function k(e, c, n, s) {
  const i = { bottom: 0, bilge: 1, topsides: 2 }[c], { pts: a, tang: t } = bo(n, 1);
  return Eo(a[i], a[i + 1], t[i], t[i + 1], s);
}
const W = (e) => bo(e, 1).pts[3][2], Z = (e) => bo(e, 1).pts[3][1];
function lt(e, c) {
  let n = 0, s = 1;
  for (let o = 0; o < 40; o++) {
    const i = (n + s) / 2;
    k("port", "topsides", e, i)[2] < c ? n = i : s = i;
  }
  return k("port", "topsides", e, (n + s) / 2)[1];
}
class ft {
  mats;
  constructor(c = 256) {
    this.mats = it(c);
  }
  nodes = /* @__PURE__ */ new Map();
  /** (componentId, parent) -> group; registered as components in creation order. */
  componentGroups = [];
  groupIndex = /* @__PURE__ */ new Map();
  group(c, n) {
    const s = `${c}|${n.uuid}`;
    let o = this.groupIndex.get(s);
    return o || (o = new M.Group(), o.name = `${c}@${n.name || "root"}`, n.add(o), this.groupIndex.set(s, o), this.componentGroups.push({ cid: c, parent: n, group: o })), o;
  }
  empty(c, n, s = [0, 0, 0]) {
    const o = new M.Group();
    return o.name = c, o.position.set(...s), n.add(o), this.nodes.set(c, o), o;
  }
  node(c) {
    const n = this.nodes.get(c);
    if (!n) throw new Error(`Tianjing node ${c} missing`);
    return n;
  }
  batch(c, n, s, o) {
    return new dt(this, c, n, s, o);
  }
  box(c, n, s, o, i, a) {
    const t = this.batch(c, n, i, a);
    return t.box(s, o), t.finish();
  }
}
const X = (e) => e instanceof M.Vector3 ? e.clone() : new M.Vector3(...e);
class dt {
  constructor(c, n, s, o, i) {
    this.kit = c, this.cid = n, this.name = s, this.material = o, this.parent = i;
  }
  v = [];
  f = [];
  /** Append geometry; closed shells are re-oriented outward (signed volume), as in tj_common.Batch.add. */
  add(c, n) {
    const s = (r) => r.map((l) => Math.round(l * 1e7)).join(","), o = c.map(s), i = /* @__PURE__ */ new Map();
    for (const r of n)
      for (let l = 0; l < r.length; l++) {
        const f = o[r[l]], h = o[r[(l + 1) % r.length]];
        if (f !== h) {
          const _ = f < h ? `${f}|${h}` : `${h}|${f}`;
          i.set(_, (i.get(_) ?? 0) + 1);
        }
      }
    let a = n;
    if (i.size && [...i.values()].every((r) => r === 2)) {
      const r = c[0];
      let l = 0;
      for (const f of n) {
        const h = [c[f[0]][0] - r[0], c[f[0]][1] - r[1], c[f[0]][2] - r[2]];
        for (let _ = 1; _ < f.length - 1; _++) {
          const T = [c[f[_]][0] - r[0], c[f[_]][1] - r[1], c[f[_]][2] - r[2]], J = [c[f[_ + 1]][0] - r[0], c[f[_ + 1]][1] - r[1], c[f[_ + 1]][2] - r[2]];
          l += (h[0] * (T[1] * J[2] - T[2] * J[1]) + h[1] * (T[2] * J[0] - T[0] * J[2]) + h[2] * (T[0] * J[1] - T[1] * J[0])) / 6;
        }
      }
      l < 0 && (a = n.map((f) => [...f].reverse()));
    }
    const t = this.v.length;
    this.v.push(...c);
    for (const r of a) this.f.push(r.map((l) => l + t));
  }
  box(c, n) {
    const s = [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]];
    this.add(
      s.map((o) => [c[0] + o[0] * n[0] / 2, c[1] + o[1] * n[1] / 2, c[2] + o[2] * n[2] / 2]),
      [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]
    );
  }
  beam(c, n, s, o = 12, i) {
    const a = X(c), t = X(n), r = t.clone().sub(a).normalize(), l = Math.abs(r.z) < 0.9 ? new M.Vector3(0, 0, 1) : new M.Vector3(1, 0, 0), f = r.clone().cross(l).normalize(), h = r.clone().cross(f), _ = i ?? s, T = [];
    for (const [w, g] of [[a, s], [t, _]])
      for (let y = 0; y < o; y++) {
        const m = y * G / o;
        T.push(w.clone().addScaledVector(f, g * Math.cos(m)).addScaledVector(h, g * Math.sin(m)).toArray());
      }
    const J = [[...Array(o).keys()].reverse(), [...Array(o).keys()].map((w) => w + o)];
    for (let w = 0; w < o; w++) J.push([w, (w + 1) % o, (w + 1) % o + o, w + o]);
    this.add(T, J);
  }
  tube(c, n, s, o, i = 32) {
    const a = i, t = X(c), r = X(n), l = r.clone().sub(t).normalize(), f = Math.abs(l.z) < 0.9 ? new M.Vector3(0, 0, 1) : new M.Vector3(1, 0, 0), h = l.clone().cross(f).normalize(), _ = l.clone().cross(h), T = [];
    for (const [w, g] of [[t, s], [r, s], [t, o], [r, o]])
      for (let y = 0; y < a; y++) {
        const m = y * G / a;
        T.push(w.clone().addScaledVector(h, g * Math.cos(m)).addScaledVector(_, g * Math.sin(m)).toArray());
      }
    const J = [];
    for (let w = 0; w < a; w++) {
      const g = (w + 1) % a;
      J.push([w, g, a + g, a + w], [2 * a + g, 2 * a + w, 3 * a + w, 3 * a + g], [g, w, 2 * a + w, 2 * a + g], [a + w, a + g, 3 * a + g, 3 * a + w]);
    }
    this.add(T, J);
  }
  polygon(c, n, s) {
    const o = c.length, i = [];
    for (const t of [n, s]) for (const [r, l] of c) i.push([r, l, t]);
    const a = [[...Array(o).keys()].reverse(), [...Array(o).keys()].map((t) => t + o)];
    for (let t = 0; t < o; t++) a.push([t, (t + 1) % o, (t + 1) % o + o, t + o]);
    this.add(i, a);
  }
  sphere(c, n, s = 24, o) {
    const i = o ?? Math.max(4, Math.floor(s / 2)), a = [[c[0], c[1], c[2] + n[2]]];
    for (let l = 1; l < i; l++) {
      const f = Math.PI * l / i;
      for (let h = 0; h < s; h++) {
        const _ = G * h / s;
        a.push([c[0] + n[0] * Math.sin(f) * Math.cos(_), c[1] + n[1] * Math.sin(f) * Math.sin(_), c[2] + n[2] * Math.cos(f)]);
      }
    }
    const t = a.length;
    a.push([c[0], c[1], c[2] - n[2]]);
    const r = [];
    for (let l = 0; l < s; l++) r.push([0, 1 + l, 1 + (l + 1) % s]);
    for (let l = 0; l < i - 2; l++) for (let f = 0; f < s; f++) r.push([1 + l * s + f, 1 + (l + 1) * s + f, 1 + (l + 1) * s + (f + 1) % s, 1 + l * s + (f + 1) % s]);
    for (let l = 0; l < s; l++) r.push([t, 1 + (i - 2) * s + (l + 1) % s, 1 + (i - 2) * s + l]);
    this.add(a, r);
  }
  rail(c, n = 1.05, s = 2.2, o = 0.035) {
    for (let i = 0; i < c.length - 1; i++) {
      const a = X(c[i]), t = X(c[i + 1]), r = Math.max(1, Math.ceil(t.distanceTo(a) / s));
      for (let l = 0; l <= r; l++) {
        const f = a.clone().lerp(t, l / r);
        this.beam(f, f.clone().add(new M.Vector3(0, 0, n)), o, 6);
      }
      for (const l of [n * 0.5, n]) this.beam(a.clone().add(new M.Vector3(0, 0, l)), t.clone().add(new M.Vector3(0, 0, l)), o, 6);
    }
  }
  /** Build the mesh (flat or smooth shading) and attach it to the component group under `parent` (or to `target`). */
  finish(c = !1, n) {
    if (!this.v.length) return null;
    const s = this.f.filter((f) => new Set(f).size >= 3), o = [];
    for (const f of this.v) o.push(f[0], f[1], f[2]);
    const { geometry: i } = No({ v: o, f: s, m: s.map(() => 0) }, (f, h, _) => [f, h, _]), a = c ? ht(this.v, s) : i;
    c && i.dispose();
    const t = So.includes(this.material) ? Ro(a, () => Do(this.material)) : a;
    t.computeBoundingSphere();
    const r = this.kit.mats[this.material] ?? this.kit.mats.steel, l = new M.Mesh(t, r);
    return l.name = `${this.cid}::${this.name}`, l.castShadow = !0, l.receiveShadow = !0, (n ?? this.kit.group(this.cid, this.parent)).add(l), l;
  }
}
function ht(e, c) {
  const n = new Float64Array(e.length * 3), s = [];
  for (const t of c) {
    let r = 0, l = 0, f = 0;
    for (let _ = 0; _ < t.length; _++) {
      const T = e[t[_]], J = e[t[(_ + 1) % t.length]];
      r += (T[1] - J[1]) * (T[2] + J[2]), l += (T[2] - J[2]) * (T[0] + J[0]), f += (T[0] - J[0]) * (T[1] + J[1]);
    }
    const h = Math.hypot(r, l, f);
    if (!(h < 1e-12)) {
      r /= h, l /= h, f /= h;
      for (let _ = 0; _ < t.length; _++) {
        const T = e[t[_]], J = e[t[(_ + t.length - 1) % t.length]], w = e[t[(_ + 1) % t.length]], g = [J[0] - T[0], J[1] - T[1], J[2] - T[2]], y = [w[0] - T[0], w[1] - T[1], w[2] - T[2]], m = Math.hypot(g[0], g[1], g[2]), p = Math.hypot(y[0], y[1], y[2]);
        if (m < 1e-12 || p < 1e-12) continue;
        const S = Math.acos(Math.max(-1, Math.min(1, (g[0] * y[0] + g[1] * y[1] + g[2] * y[2]) / (m * p))));
        n[t[_] * 3] += r * S, n[t[_] * 3 + 1] += l * S, n[t[_] * 3 + 2] += f * S;
      }
      for (let _ = 1; _ + 1 < t.length; _++) s.push(t[0], t[_], t[_ + 1]);
    }
  }
  const o = new Float32Array(e.length * 3), i = new Float32Array(e.length * 3);
  for (let t = 0; t < e.length; t++) {
    o.set(e[t], t * 3);
    const r = Math.hypot(n[t * 3], n[t * 3 + 1], n[t * 3 + 2]) || 1;
    i[t * 3] = n[t * 3] / r, i[t * 3 + 1] = n[t * 3 + 1] / r, i[t * 3 + 2] = n[t * 3 + 2] / r;
  }
  const a = new M.BufferGeometry();
  return a.setAttribute("position", new M.BufferAttribute(o, 3)), a.setAttribute("normal", new M.BufferAttribute(i, 3)), a.setIndex(s), a;
}
function oo(e, c = 1.5) {
  const n = e.map((o) => new M.Vector3(...o)), s = [n[0]];
  for (let o = 0; o < n.length - 2; o++) {
    const i = n[o], a = n[o + 1], t = n[o + 2], r = a.clone().sub(i).normalize(), l = t.clone().sub(a).normalize(), f = Math.acos(Math.max(-1, Math.min(1, r.dot(l))));
    if (f < 0.01) {
      s.push(a);
      continue;
    }
    const h = Math.min(c * Math.tan(f / 2), a.distanceTo(i) * 0.42, t.distanceTo(a) * 0.42), _ = h / Math.tan(f / 2), T = a.clone().addScaledVector(r, -h), J = r.clone().cross(l).normalize(), w = T.clone().add(J.clone().cross(r).multiplyScalar(_)), g = T.clone().sub(w), y = Math.max(3, Math.ceil(f / 0.08));
    for (let m = 0; m <= y; m++)
      s.push(w.clone().add(g.clone().applyQuaternion(new M.Quaternion().setFromAxisAngle(J, f * m / y))));
  }
  return s.push(n[n.length - 1]), s;
}
function Y(e, c, n, s, o = 24) {
  const i = c.map(X), a = i.map((w, g) => i[Math.min(g + 1, i.length - 1)].clone().sub(i[Math.max(0, g - 1)]).normalize());
  let t = a[0], r = t.clone().cross(Math.abs(t.z) < 0.85 ? new M.Vector3(0, 0, 1) : new M.Vector3(1, 0, 0)).normalize();
  const l = [];
  let f = t;
  for (t of a)
    r = r.clone().applyQuaternion(new M.Quaternion().setFromUnitVectors(f, t)), r = r.sub(t.clone().multiplyScalar(r.dot(t))).normalize(), l.push([r.clone(), t.clone().cross(r)]), f = t;
  const h = s === void 0 ? [n] : [n, n - s], _ = [];
  for (const w of h)
    i.forEach((g, y) => {
      const [m, p] = l[y];
      for (let S = 0; S < o; S++) {
        const D = S * G / o;
        _.push(g.clone().addScaledVector(m, w * Math.cos(D)).addScaledVector(p, w * Math.sin(D)).toArray());
      }
    });
  const T = [], J = i.length * o;
  if (h.forEach((w, g) => {
    for (let y = 0; y < i.length - 1; y++)
      for (let m = 0; m < o; m++) {
        const p = [g * J + y * o + m, g * J + y * o + (m + 1) % o, g * J + (y + 1) * o + (m + 1) % o, g * J + (y + 1) * o + m];
        T.push(g === 0 ? p : p.reverse());
      }
  }), s === void 0)
    T.push([...Array(o).keys()].reverse(), [...Array(o).keys()].map((w) => (i.length - 1) * o + w));
  else
    for (let w = 0; w < o; w++) {
      const g = (w + 1) % o, y = J - o;
      T.push([g, w, J + w, J + g], [y + w, y + g, J + y + g, J + y + w]);
    }
  e.add(_, T);
}
function uo(e, c, n, s = 0.78, o = 0.55, i = !0) {
  const a = new M.Vector3(...c), t = new M.Vector3(...n).normalize();
  if (e.tube(a.clone().addScaledVector(t, -0.095), a.clone().addScaledVector(t, 0.095), s, o), i) {
    const r = t.clone().cross(Math.abs(t.z) < 0.85 ? new M.Vector3(0, 0, 1) : new M.Vector3(1, 0, 0)).normalize(), l = t.clone().cross(r);
    for (let f = 0; f < 12; f++) {
      const h = a.clone().addScaledVector(r, s * 0.85 * Math.cos(f * G / 12)).addScaledVector(l, s * 0.85 * Math.sin(f * G / 12));
      e.beam(h.clone().addScaledVector(t, -0.14), h.clone().addScaledVector(t, 0.14), 0.04, 6);
    }
  }
}
function _o(e, c, n, s, o = 0.95) {
  const i = new M.Vector3(...n), a = new M.Vector3(...s), t = new M.Vector3(a.x - i.x, a.y - i.y, 0), r = new M.Vector3(-t.y, t.x, 0).normalize();
  t.normalize();
  const l = Math.max(2, Math.ceil(Math.abs(a.z - i.z) / 0.23));
  for (const f of [-1, 1]) {
    const h = i.clone().addScaledVector(r, f * o / 2), _ = a.clone().addScaledVector(r, f * o / 2);
    e.beam(h, _, 0.07, 4), c.rail([h, _], 1, 1.7, 0.028);
  }
  for (let f = 0; f <= l; f++) {
    const h = i.clone().lerp(a, f / l), _ = [];
    for (const T of [0, 0.045])
      for (const [J, w] of [[-1, -1], [1, -1], [1, 1], [-1, 1]])
        _.push(h.clone().addScaledVector(r, J * o / 2).addScaledVector(t, w * 0.13).add(new M.Vector3(0, 0, T)).toArray());
    e.add(_, [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]);
  }
}
function mo(e, c, n, s, o, i = 0.6) {
  for (const a of [-i / 2, i / 2]) e.beam([c, n + a, s], [c, n + a, o], 0.035, 6);
  for (let a = 0; a <= Math.floor((o - s) / 0.3); a++) e.beam([c, n - i / 2, s + a * 0.3], [c, n + i / 2, s + a * 0.3], 0.025, 6);
}
const Ao = ["bottom", "bilge", "topsides"], xo = [12, 16, 12];
function ut(e) {
  const c = [];
  return Ao.forEach((s, o) => {
    for (let i = 0; i < xo[o]; i++) c.push(k("port", s, e, i / xo[o]));
  }), c.push(k("port", "topsides", e, 1)), [...c.map((s) => [s[0], -s[1], s[2]]).slice(1).reverse(), ...c];
}
function _t() {
  const n = [.../* @__PURE__ */ new Set([...V.longitudinal_controls, 38.5, -48])].sort((a, t) => a - t), s = (a, t, r) => {
    const l = a + (t - a) * r;
    let f = 0;
    for (const h of Ao)
      for (const _ of [0, 0.25, 0.5, 0.75, 1]) {
        const T = new M.Vector3(...k("port", h, l, _)), J = new M.Vector3(...k("port", h, a, _)), w = new M.Vector3(...k("port", h, t, _));
        f = Math.max(f, T.distanceTo(J.lerp(w, r)));
      }
    return f;
  }, o = (a, t) => {
    if ((Math.max(s(a, t, 0.25), s(a, t, 0.5), s(a, t, 0.75)) > 0.018 || t - a > 3) && t - a > 0.06) {
      const l = (a + t) / 2;
      return [...o(a, l).slice(0, -1), ...o(l, t)];
    }
    return [a, t];
  }, i = [];
  for (let a = 0; a < n.length - 1; a++) i.push(...o(n[a], n[a + 1]).slice(0, -1));
  return i.push(n[n.length - 1]), i;
}
function pt() {
  const e = _t(), c = e.map(ut), n = c[0].length, s = [], o = (t, r, l) => s.push(...t, ...r, ...l);
  for (let t = 0; t < e.length - 1; t++)
    for (let r = 0; r < n; r++) {
      const l = c[t][r], f = c[t][(r + 1) % n], h = c[t + 1][(r + 1) % n], _ = c[t + 1][r];
      o(l, f, h), o(l, h, _);
    }
  for (const [t, r] of [[c[0], !0], [c[c.length - 1], !1]]) {
    const l = t.map((h) => new M.Vector2(h[1], h[2])), f = M.ShapeUtils.triangulateShape(l, []);
    for (const [h, _, T] of f) r ? o(t[h], t[T], t[_]) : o(t[h], t[_], t[T]);
  }
  const i = new M.BufferGeometry();
  i.setAttribute("position", new M.Float32BufferAttribute(s, 3));
  let a = 0;
  for (let t = 0; t < s.length; t += 9)
    a += (s[t] * (s[t + 4] * s[t + 8] - s[t + 5] * s[t + 7]) - s[t + 1] * (s[t + 3] * s[t + 8] - s[t + 5] * s[t + 6]) + s[t + 2] * (s[t + 3] * s[t + 7] - s[t + 4] * s[t + 6])) / 6;
  if (a < 0) {
    const t = i.getAttribute("position");
    for (let r = 0; r < t.count; r += 3) {
      const l = t.getX(r + 1), f = t.getY(r + 1), h = t.getZ(r + 1);
      t.setXYZ(r + 1, t.getX(r + 2), t.getY(r + 2), t.getZ(r + 2)), t.setXYZ(r + 2, l, f, h);
    }
  }
  return i.computeVertexNormals(), i;
}
function po(e, c, n, s) {
  const o = new M.Vector3(...e), i = new M.Vector3(...c), a = i.clone().sub(o), t = new M.CylinderGeometry(n, n, a.length(), s);
  t.applyQuaternion(new M.Quaternion().setFromUnitVectors(new M.Vector3(0, 1, 0), a.normalize()));
  const r = o.add(i).multiplyScalar(0.5);
  return t.translate(r.x, r.y, r.z), t;
}
function Mo(e, c) {
  const n = new M.BoxGeometry(...c);
  return n.translate(...e), n;
}
function bt(e, c) {
  const n = [], s = [], o = (a, t, r, l) => a.push(...t, ...r, ...l), i = (a, t) => {
    const r = (c - a[2]) / (t[2] - a[2]);
    return [a[0] + (t[0] - a[0]) * r, a[1] + (t[1] - a[1]) * r, c];
  };
  for (let a = 0; a < e.length; a += 9) {
    const t = [0, 1, 2].map((y) => [e[a + 3 * y], e[a + 3 * y + 1], e[a + 3 * y + 2]]), r = t.map((y) => y[2] >= c ? 1 : -1);
    if (r[0] === r[1] && r[1] === r[2]) {
      o(r[0] > 0 ? n : s, t[0], t[1], t[2]);
      continue;
    }
    let l = 0;
    r[1] !== r[0] && r[1] !== r[2] ? l = 1 : r[2] !== r[0] && r[2] !== r[1] && (l = 2);
    const f = t[l], h = t[(l + 1) % 3], _ = t[(l + 2) % 3], T = i(f, h), J = i(f, _), w = r[l] > 0 ? n : s, g = r[l] > 0 ? s : n;
    o(w, f, T, J), o(g, T, h, _), o(g, T, _, J);
  }
  return { above: n, below: s };
}
function mt(e, c) {
  const n = new vo();
  n.attributes = ["position", "normal"], n.useGroups = !1;
  let s = new yo(pt());
  s.updateMatrixWorld();
  const o = (b) => {
    const u = new yo(b);
    u.updateMatrixWorld(), s = n.evaluate(s, u, zo);
  }, i = V.bow_slot, a = i.x_range[0];
  o(Mo([(a + 65) / 2, 0, 4], [65 - a, 2 * i.half_width, 26]));
  const [t, , r] = V.ladder.trunnion;
  o(po([t, -3.55, r], [t, 3.55, r], 0.48, 48));
  const l = V.spuds, f = l.radius + 0.32;
  for (const b of [l.port_y, l.starboard_y]) {
    const u = b > 0 ? l.teaching_stroke[1] : 0, x = l.reference_x;
    o(u ? Mo([x + u / 2, b, 0], [u + 2 * f, 2 * f, 30]) : po([x, b, -15], [x, b, 15], f, 32));
  }
  const h = V.propulsion;
  for (const b of [-1, 1])
    o(po([h.tunnel_x_range[0], b * h.shaft_y, h.shaft_z], [h.tunnel_x_range[1], b * h.shaft_y, h.shaft_z], h.tunnel_radius, 48));
  const _ = s.geometry.index ? s.geometry.toNonIndexed() : s.geometry, { above: T, below: J } = bt(_.getAttribute("position").array, V.global.paint_boundary_z), w = [], g = [];
  for (let b = 0; b < T.length; b += 9) {
    const u = new M.Vector3(T[b], T[b + 1], T[b + 2]), x = new M.Vector3(T[b + 3], T[b + 4], T[b + 5]), R = new M.Vector3(T[b + 6], T[b + 7], T[b + 8]), A = x.clone().sub(u).cross(R.clone().sub(u)).normalize(), P = (u.z + x.z + R.z) / 3;
    (A.z > 0.8 && P > 2.9 ? g : w).push(...T.slice(b, b + 9));
  }
  const y = new M.BufferGeometry(), m = new Float32Array(w.length + J.length + g.length);
  m.set(w, 0), m.set(J, w.length), m.set(g, w.length + J.length), y.setAttribute("position", new M.BufferAttribute(m, 3)), y.addGroup(0, w.length / 3, 0), y.addGroup(w.length / 3, J.length / 3, 1), y.addGroup((w.length + J.length) / 3, g.length / 3, 2);
  const p = $o(y, j(32)), S = ["hull", "red", "deck"], D = Ro(p, (b) => {
    const u = b * 3, x = p.groups.find((R) => u >= R.start && u < R.start + R.count);
    return Do(S[x?.materialIndex ?? 0]);
  });
  D.computeBoundingBox(), D.computeBoundingSphere();
  const d = new M.Mesh(D, [e.mats.hull, e.mats.red, e.mats.deck]);
  return d.name = "TJ-HULL-001::shell", d.castShadow = !0, d.receiveShadow = !0, e.group("TJ-HULL-001", c).add(d), d;
}
function H(e, c, n, s = 1.5) {
  return [[e, -n], [c - s, -n], [c, -n + s], [c, n - s], [c - s, n], [e, n]];
}
function gt(e, c) {
  const n = V.deckhouse, [s, o] = n.x_range, i = n.halfwidth_lower, a = n.floor_z, t = e.batch("TJ-SUP-001", "accommodation", "white", c);
  t.polygon(H(s, o, i), n.lower_z, a[a.length - 1]);
  for (const E of a.slice(1)) t.polygon(H(s - 0.35, o + 0.2, i + 0.3), E - 0.15, E + 0.12);
  t.finish();
  const r = e.batch("TJ-SUP-001", "side_windows", "glass", c), l = e.batch("TJ-SUP-001", "window_frames", "silver", c), f = a.slice(1, -1).map((E, z) => E + (a[z + 2] - E) * 0.47);
  for (const E of [-1, 1])
    for (const z of f)
      for (const N of [18.7, 22, 25.3, 28.6, 31.6])
        l.box([N, E * (i + 0.015), z], [0.87, 0.055, 1.12]), r.box([N, E * (i + 0.051), z], [0.66, 0.035, 0.91]);
  for (const E of f)
    for (const z of [-5.6, -2.8, 0, 2.8, 5.6])
      l.box([o + 0.025, z, E], [0.06, 0.85, 1.08]), r.box([o + 0.062, z, E], [0.03, 0.65, 0.88]);
  r.finish(), l.finish();
  const h = e.batch("TJ-SUP-002", "bridge_body", "white", c), _ = n.halfwidth_bridge, T = a[a.length - 1], J = n.bridge_top_z, w = H(s - 0.55, o + 0.2, _ - 1, 2.4), g = H(s - 0.8, o + 1, _, 2.4), y = w.length, m = [...w.map(([E, z]) => [E, z, T]), ...g.map(([E, z]) => [E, z, J])], p = [[...Array(y).keys()].reverse(), [...Array(y).keys()].map((E) => E + y)];
  for (let E = 0; E < y; E++) p.push([E, (E + 1) % y, (E + 1) % y + y, E + y]);
  h.add(m, p), h.polygon(H(s - 1.2, o + 1.8, _ + 0.55, 2.7), T - 0.2, T + 0.08), h.finish();
  const S = e.batch("TJ-SUP-002", "bridge_glazing", "glass", c), D = e.batch("TJ-SUP-002", "mullions", "white", c);
  for (let E = 0; E < y; E++) {
    const z = (E + 1) % y, N = new M.Vector3(w[E][0], w[E][1], T), K = new M.Vector3(w[z][0], w[z][1], T), F = new M.Vector3(g[E][0], g[E][1], J), C = new M.Vector3(g[z][0], g[z][1], J), U = C.clone().sub(F), io = new M.Vector3(U.y, -U.x, 0).normalize().multiplyScalar(0.03), lo = Math.max(1, Math.floor(U.length() / 1.35));
    for (let so = 0; so < lo; so++) {
      const go = (so + 0.08) / lo, To = (so + 0.92) / lo, ro = [[go, 0.31], [To, 0.31], [To, 0.91], [go, 0.91]].map(([Q, fo]) => N.clone().lerp(K, Q).lerp(F.clone().lerp(C, Q), fo).add(io));
      if (S.add(ro.map((Q) => Q.toArray()), [[0, 1, 2, 3]]), E === 1 || E === 2 || E === 3) {
        const Q = ro[0].clone().lerp(ro[1], 0.3), fo = Q.clone().lerp(ro[3], 0.62);
        D.beam(Q.clone().add(io), fo.clone().add(io), 0.017, 5);
      }
    }
  }
  S.finish(), D.finish();
  const d = e.batch("TJ-SUP-002", "orange_fascia", "orange", c);
  d.polygon(H(s - 1, o + 1.35, _ + 0.25, 2.4), J, J + 0.5), d.finish();
  const b = e.batch("TJ-SUP-002", "roof_deck", "white", c);
  b.polygon(H(s - 0.8, o + 1.1, _, 2.4), J + 0.5, n.roof_z + 0.14), b.finish();
  const u = e.batch("TJ-DETAIL-001", "bridge_and_service_rails", "white", c);
  for (const E of [6.25, 9.25, 12.25, 15.3]) u.rail([[s - 0.5, -i - 0.25, E], [s - 0.5, i + 0.25, E]], 1.05, 2);
  const x = H(s - 1.2, o + 1.8, _ + 0.55, 2.7);
  u.rail([...x.map(([E, z]) => [E, z, T + 0.1]), [s - 1.2, -_ - 0.55, T + 0.1]]);
  const R = H(s - 0.7, o + 0.8, _ - 0.2, 2.2);
  u.rail([...R.map(([E, z]) => [E, z, n.roof_z + 0.15]), [s - 0.7, -_ + 0.2, n.roof_z + 0.15]]), u.finish();
  const A = e.batch("TJ-SUP-002", "wing_supports", "white", c);
  for (const E of [-1, 1]) for (const z of [18, 27, 32]) A.beam([z, E * 7.9, 12.4], [z, E * 10.1, 15.1], 0.22, 4);
  A.finish();
  const P = e.batch("TJ-SUP-003", "mast", "white", c), v = n.roof_z + 0.15, I = 24;
  P.beam([I, 0, v], [I, 0, v + 9.2], 0.28, 24, 0.11);
  for (const E of [2.5, 5, 7.1])
    P.box([I, 0, v + E], [1.45, 1.8, 0.14]), P.rail([[I - 0.6, -0.8, v + E], [I + 0.6, -0.8, v + E], [I + 0.6, 0.8, v + E], [I - 0.6, 0.8, v + E]], 0.65, 1), P.beam([I, -3, v + E + 0.5], [I, 3, v + E + 0.5], 0.075, 8);
  for (const E of [-6, 6])
    P.beam([23, E, v], [23, E, v + 1.4], 0.12, 12), P.sphere([23, E, v + 1.9], [0.58, 0.58, 0.68]);
  P.finish();
  const O = e.batch("TJ-SUP-003", "navigation_fixtures", "steel", c);
  for (const E of [-5, 5]) O.box([29, E, v + 0.8], [2.2, 0.14, 0.18]);
  O.beam([I, 0, v + 9], [I, 0, v + 12], 0.03, 6), O.finish();
  for (const E of [10.4, -10.4])
    e.box("TJ-SUP-003", E > 0 ? "navigation_nav_red" : "navigation_nav_green", [30, E, T + 1.1], [0.25, 0.2, 0.23], E > 0 ? "nav_red" : "nav_green", c);
  const B = e.batch("TJ-UTIL-001", "ventilation_casings", "hull", c);
  for (const E of [-6.2, 6.2]) {
    const z = [[-5.9, -1.95, 3.2], [0.3, -1.95, 3.2], [0.3, 1.95, 3.2], [-5.9, 1.95, 3.2], [-5.9, -1.95, 11], [0.3, -1.95, 10.2], [0.3, 1.95, 10.2], [-5.9, 1.95, 11]].map(([N, K, F]) => [N, E + K, F]);
    B.add(z, [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]);
  }
  B.finish();
  const $ = e.batch("TJ-UTIL-001", "vent_louvres", "black", c);
  for (const E of [-6.2, 6.2]) for (let z = 0; z < 8; z++) $.box([0.32, E, 4.4 + z * 0.25], [0.04, 3.1, 0.12]);
  $.finish();
}
function Tt(e, c, n) {
  let s = e.batch("TJ-DREDGE-004", "drive_casing", "hull", c);
  s.beam([n - 3.1, 0, 0.25], [n - 0.2, 0, 0.25], 0.78, 32, 0.65), s.box([n - 2.1, 0, 0.72], [2.6, 1.7, 0.55]), s.finish(), s = e.batch("TJ-DREDGE-004", "drive_hardware", "silver", c), s.tube([n - 0.2, 0, 0], [n + 0.18, 0, 0], 0.78, 0.32);
  for (let a = 0; a < 12; a++) {
    const t = G * a / 12, r = 0.64 * Math.cos(t), l = 0.64 * Math.sin(t);
    s.beam([n - 0.25, r, l], [n + 0.22, r, l], 0.055, 6);
  }
  s.finish();
  const o = e.batch("TJ-DREDGE-004", "open_suction_intake", "steel", c);
  Y(o, oo([[n - 4, 0, 0], [n - 2, 0, -1.15], [n - 0.5, 0, -1.15]], 0.9), 0.63, 0.07), o.finish(!0);
  const i = e.batch("TJ-DREDGE-004", "drive_fasteners", "silver", c);
  for (const a of [n - 3.05, n - 1.25])
    for (let t = 0; t < 12; t++) {
      const r = G * t / 12, l = 0.72 * Math.cos(r), f = 0.25 + 0.72 * Math.sin(r);
      i.beam([a - 0.055, l, f], [a + 0.055, l, f], 0.046, 6);
    }
  for (const a of [n - 3.25, n - 2.5, n - 1.75, n - 1]) for (const t of [-0.74, 0.74]) i.beam([a, t, 0.98], [a, t, 1.07], 0.035, 6);
  i.finish();
}
function yt(e, c) {
  const n = V.ladder, s = n.cutter_radius, o = n.cutter_length, i = e.batch("TJ-DREDGE-002", "hub", "steel", c);
  i.beam([-0.12, 0, 0], [0.3, 0, 0], 0.28, 32), i.tube([0.24, 0, 0], [0.48, 0, 0], 0.58, 0.26), i.beam([0.25, 0, 0], [o - 0.1, 0, 0], 0.4, 32, 0.22), i.tube([o - 0.17, 0, 0], [o + 0.05, 0, 0], 0.48, 0.18), i.finish(!0);
  const a = e.batch("TJ-DREDGE-002", "six_helical_arms", "steel", c), t = e.batch("TJ-DREDGE-003", "replaceable_teeth", "silver", c), r = e.batch("TJ-DREDGE-003", "tooth_seats", "orange", c), l = 36, f = 0.22 + 0.065 + Math.hypot(0.13, 0.1);
  for (let h = 0; h < 6; h++) {
    const _ = (g) => {
      const y = G * h / 6 + 0.55 * g, m = (0.44 + 0.71 * Math.sin(Math.PI * g)) * s / 1.5;
      return new M.Vector3(f + (o - f) * g, m * Math.cos(y), m * Math.sin(y));
    }, T = (g) => _(Math.min(1, g + 1e-3)).sub(_(Math.max(0, g - 1e-3))).normalize(), J = [];
    for (let g = 0; g <= l; g++) {
      const y = g / l, m = _(y), p = G * h / 6 + 0.55 * y;
      let S = new M.Vector3(0, Math.cos(p), Math.sin(p));
      const D = T(y), d = D.clone().cross(S).normalize();
      S = d.clone().cross(D).normalize();
      for (const [b, u] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) J.push(m.clone().addScaledVector(d, b * 0.13).addScaledVector(S, u * 0.1).toArray());
    }
    const w = [[3, 2, 1, 0], [0, 1, 2, 3].map((g) => l * 4 + g)];
    for (let g = 0; g < l; g++) for (let y = 0; y < 4; y++) w.push([g * 4 + y, g * 4 + (y + 1) % 4, (g + 1) * 4 + (y + 1) % 4, (g + 1) * 4 + y]);
    a.add(J, w), [0.13, 0.28, 0.44, 0.6, 0.76, 0.89].forEach((g, y) => {
      const m = _(g), p = G * h / 6 + 0.55 * g, S = new M.Vector3(0, Math.cos(p), Math.sin(p)), D = T(g), d = D.clone().cross(S).normalize(), b = S.clone().multiplyScalar(0.91).add(D.clone().multiplyScalar(0.4)).normalize(), u = m.clone().addScaledVector(S, 0.1), x = y === 0 || y === 5 ? 0.3 : 0.4, R = [];
      for (const P of [0, 0.13]) for (const [v, I] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) R.push(u.clone().addScaledVector(d, v * 0.14).addScaledVector(D, I * 0.12).addScaledVector(S, P).toArray());
      r.add(R, [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]);
      const A = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([P, v]) => u.clone().addScaledVector(S, 0.1).addScaledVector(d, P * 0.085).addScaledVector(D, v * 0.09).toArray());
      for (const P of [-1, 1]) A.push(u.clone().addScaledVector(b, x).addScaledVector(d, P * 0.035).toArray());
      t.add(A, [[0, 3, 2, 1], [0, 1, 5, 4], [3, 4, 5, 2], [0, 4, 3], [1, 2, 5]]);
    });
  }
  a.finish(), r.finish(), t.finish();
}
function wt(e, c, n) {
  const s = V.ladder, o = s.length, i = s.halfwidth, a = s.beam_depth / 2, t = e.empty("TJ_DREDGE_MOUNT", c), { joint: r, content: l } = L("TJ_LADDER", t, s.trunnion);
  e.nodes.set("TJ_LADDER", r), r.rotation.x = -j(s.reference_pitch_deg);
  let f = e.batch("TJ-DREDGE-001", "longitudinal_beams", "yellow", l);
  for (const b of [-i, i]) {
    for (const u of [-a, a]) f.box([o / 2, b, u], [o, 0.32, 0.24]);
    for (let u = 0; u < Math.floor(o); u += 4) {
      const x = Math.min(o, u + 4);
      f.beam([u, b, -a], [x, b, a], 0.13, 4), f.beam([u, b, a], [x, b, -a], 0.095, 4), f.box([u, b, 0], [0.25, 0.35, 2 * a]);
    }
  }
  for (let b = 0; b < Math.floor(o); b += 4)
    if (b < o - 4) f.box([b, 0, -a], [0.35, 2 * i, 0.25]);
    else for (const u of [-1, 1]) f.box([b, u * (i + 0.85) / 2, -a], [0.35, i - 0.85, 0.25]);
  for (const b of [-a, a]) f.box([0.2, 0, b], [0.55, 2 * i + 1, 0.25]);
  f.finish(), f = e.batch("TJ-DREDGE-001", "heel_pin", "steel", l);
  for (const b of [-1, 1]) f.beam([0, b * (i - 0.2), 0], [0, b * (i + 0.8), 0], 0.39, 32);
  f.finish(!0), f = e.batch("TJ-DREDGE-005", "trunnion_bearings", "yellow", n);
  const [h, , _] = s.trunnion;
  for (const b of [-1, 1]) {
    const u = b * (i + 0.85);
    f.tube([h, u - 0.26, _], [h, u + 0.26, _], 0.82, 0.43), f.box([h, u, _ - 0.65], [2, 0.7, 0.5]), f.box([h, u, _ - 1.2], [2.2, 1, 0.3]);
    for (const x of [-0.65, 0.65]) f.beam([h + x, u, _ - 1.2], [h + x, u, _ - 0.48], 0.1, 6);
  }
  f.finish(), f = e.batch("TJ-PIPE-001", "ladder_suction", "steel", l), f.tube([0.2, 0, 0], [o - 4, 0, 0], 0.63, 0.54, 32);
  for (let b = 2; b < Math.floor(o) - 4; b += 4) f.tube([b - 0.09, 0, 0], [b + 0.09, 0, 0], 0.8, 0.55);
  f.finish(!0);
  const T = e.batch("TJ-PIPE-001", "spherical_union_cover", "silver", l);
  T.sphere([0, 0, 0], [0.76, 0.76, 0.76], 40), T.finish(!0);
  const J = e.batch("TJ-PIPE-002", "fixed_suction_collar", "silver", n), [w, g, y] = s.trunnion;
  J.tube([w - 1, g, y], [w - 0.4, g, y], 0.69, 0.54), J.finish(!0);
  const m = e.batch("TJ-DREDGE-005", "hydraulic_bulkhead_fitting", "silver", n);
  m.beam([40, -3.12, 4.6], [40, -2.6, 4.6], 0.085, 16), m.box([40, -3.1, 4.6], [0.3, 0.12, 0.3]), m.finish(), Tt(e, l, o);
  const { joint: p, content: S } = L("TJ_CUTTER", l, [o, 0, 0]);
  e.nodes.set("TJ_CUTTER", p), yt(e, S);
  const D = e.batch("TJ-DREDGE-006", "gantry_frames", "yellow", n);
  for (const b of [-1, 1]) {
    const u = b * 4;
    D.box([42.5, u, 10.5], [0.9, 0.85, 9]), D.beam([39.8, u, 5.4], [47, u, 15], 0.36, 4), D.beam([49, u, 6.2], [47, u, 15], 0.34, 4), D.box([44.5, u, 5.8], [10, 1.2, 0.5]);
  }
  D.box([47, 0, 15], [1.05, 8.5, 0.8]), D.finish();
  const d = e.batch("TJ-DREDGE-006", "sheave_wheels", "steel", n);
  for (const b of [-1.8, -1.55, 1.55, 1.8]) d.tube([47, b - 0.085, 15], [47, b + 0.085, 15], 0.7, 0.19);
  return d.finish(!0), { ladder: r, cutter: p };
}
function xt(e, c) {
  const n = V.spuds, s = n.reference_x, o = V.global.main_deck_z, { joint: i, content: a } = L("TJ_MAIN_CARRIAGE", c, [s, n.port_y, o]);
  e.nodes.set("TJ_MAIN_CARRIAGE", i);
  const t = e.batch("TJ-POS-003", "fixed_rails", "steel", c);
  for (const l of [-1.45, 1.45]) {
    t.box([s + 1, n.port_y + l, o + 0.3], [7.8, 0.24, 0.6]);
    for (const f of [s - 3, s + 5]) t.box([f, n.port_y + l, o + 0.5], [0.35, 0.6, 1]);
  }
  t.finish();
  const r = e.batch("TJ-POS-003", "moving_carriage", "yellow", a);
  for (const l of [-1.4, 1.4]) r.box([0, l, 0.4], [3.6, 0.5, 0.8]);
  for (const l of [-1.55, 1.55]) r.box([l, 0, 0.4], [0.5, 3.2, 0.8]);
  r.finish();
  for (const [l, f] of [["PORT", n.port_y], ["STBD", n.starboard_y]]) {
    const h = `TJ-SPUD-${l}`, _ = `TJ-GUIDE-${l}`, T = l === "PORT" ? a : e.empty("TJ_AUX_GUIDE", c, [s, f, o]), { joint: J, content: w } = L(`TJ_SPUD_${l}`, T, [0, 0, -o]);
    e.nodes.set(`TJ_SPUD_${l}`, J);
    const [g, y] = n.z_range, m = n.radius;
    let p = e.batch(h, "steel_pile", "steel", w);
    p.beam([0, 0, g + 0.7], [0, 0, y], m, 48), p.beam([0, 0, g], [0, 0, g + 0.7], m * 0.34, 48, m), p.finish(!0), p = e.batch(h, "pile_top_cap", "yellow", w), p.tube([0, 0, y - 0.3], [0, 0, y + 0.25], m + 0.18, m - 0.12);
    for (const d of [-0.7, 0.7]) p.box([0, d, y + 0.42], [1.6, 0.24, 0.36]);
    p.finish(), p = e.batch(_, "open_guides", "yellow", T);
    for (const d of [1, 5.1]) p.tube([0, 0, d - 0.24], [0, 0, d + 0.24], m + 0.44, m + 0.12);
    for (const d of [1, 5.1]) for (const b of [-1.22, 1.22]) p.box([0, b, d], [3.05, 0.22, 0.26]);
    for (const d of [-1.35, 1.35])
      for (const b of [-1.3, 1.3])
        p.box([d, b, 2.8], [0.24, 0.24, 5.6]), p.box([d, b, 0.05], [0.65, 0.65, 0.18]);
    for (const d of [-1.3, 1.3])
      p.beam([-1.35, d, 0.4], [1.35, d, 4.8], 0.085, 4), p.beam([1.35, d, 0.4], [-1.35, d, 4.8], 0.085, 4);
    p.finish();
    const S = e.batch(_, "guide_access", "yellow", T);
    mo(S, -1.52, 0, 0.2, 5.65), S.finish();
    const D = e.batch(_, "guide_rollers", "silver", T);
    for (const d of [1, 5.1]) for (const b of [-1, 1]) D.beam([b * (m + 0.2), -0.32, d], [b * (m + 0.2), 0.32, d], 0.15, 16);
    D.finish(!0);
  }
}
function Mt(e, c) {
  const n = V.cranes, s = n.boom_length;
  for (const [o, i] of [["FWD", "forward_base"], ["MID", "middle_base"]]) {
    const a = `TJ-CRANE-${o}`, t = n[i], r = e.empty(`TJ_CRANE_${o}_MOUNT`, c, t);
    let l = e.batch(a, "pedestal", "white", r);
    l.beam([0, 0, 0], [0, 0, 2.6], 1, 32, 0.72), l.tube([0, 0, 2.55], [0, 0, 2.85], 1.08, 0.2), l.finish(!0);
    const f = e.batch(a, "slew_ring_fasteners", "steel", r);
    for (let u = 0; u < 24; u++) {
      const x = G * u / 24, R = 0.94 * Math.cos(x), A = 0.94 * Math.sin(x);
      f.beam([R, A, 2.8], [R, A, 2.98], 0.043, 6);
    }
    f.finish();
    const { joint: h, content: _ } = L(`TJ_CRANE_${o}_SLEW`, r);
    e.nodes.set(`TJ_CRANE_${o}_SLEW`, h), l = e.batch(a, "slew_body", "yellow", _), l.beam([0, 0, 2.88], [0, 0, 3.25], 0.85, 32), l.box([-1.3, 0, 3.5], [1.4, 1.6, 1.2]);
    for (const u of [-0.82, 0.82])
      l.box([0, u, 3.48], [0.55, 0.2, 0.52]), l.tube([0, u - 0.1, 4], [0, u + 0.1, 4], 0.32, 0.2);
    l.finish();
    const T = e.batch(a, "cab", "white", _);
    T.box([-1.35, 1.15, 3.5], [1.6, 1.05, 1.7]), T.finish();
    const J = e.batch(a, "cab_glazing", "glass", _);
    J.box([-0.51, 1.15, 3.8], [0.045, 0.9, 0.75]), J.box([-1.35, 1.7, 3.8], [1.3, 0.035, 0.75]), J.finish();
    const { joint: w, content: g } = L(`TJ_CRANE_${o}_BOOM`, _, [0, 0, n.pedestal_height]);
    e.nodes.set(`TJ_CRANE_${o}_BOOM`, w), w.rotation.x = -j(n.boom_luff_demo_deg[0]), l = e.batch(a, "tapered_box_boom", "yellow", g);
    const y = [];
    for (const [u, x, R] of [[0, 0.55, 0.65], [s, 0.21, 0.25]]) for (const [A, P] of [[-x, -R], [x, -R], [x, R], [-x, R]]) y.push([u, A, P]);
    l.add(y, [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]);
    for (let u = 0; u < Math.floor(s / 2) - 1; u++) l.box([2 + u * 2, 0, 0.48], [0.055, 0.8, 0.06]);
    l.finish();
    const m = e.batch(a, "boom_hinge_and_welds", "silver", g);
    m.beam([0, -1.05, 0], [0, 1.05, 0], 0.17, 24);
    for (const u of [1, 3, 5, 7, 9, 11, 13]) {
      const x = 0.65 - 0.4 * u / s;
      for (const R of [-0.51, 0.51]) m.beam([u, R, -x * 0.75], [u, R, x * 0.75], 0.018, 5);
    }
    m.finish();
    const p = e.batch(a, "boom_end_sheave", "steel", g);
    p.tube([s, -0.28, 0], [s, 0.28, 0], 0.38, 0.1), p.finish(!0);
    const S = e.empty(`TJ_CRANE_${o}_HOOK_ANCHOR`, g, [s, 0, 0]);
    S.rotation.y = j(n.boom_luff_demo_deg[0]);
    const { joint: D, content: d } = L(`TJ_CRANE_${o}_HOOK`, S, [0, 0, -2]);
    e.nodes.set(`TJ_CRANE_${o}_HOOK`, D), l = e.batch(a, "hook_block", "steel", d), l.box([0, 0, 0], [0.6, 0.6, 0.65]), l.finish(), l = e.batch(a, "hook_forging", "silver", d);
    const b = [];
    for (let u = 0; u < 19; u++) {
      const x = j(-210 + u * 270 / 18);
      b.push([0.28 * Math.cos(x), 0, -0.65 + 0.32 * Math.sin(x)]);
    }
    for (let u = 0; u < b.length - 1; u++) l.beam(b[u], b[u + 1], 0.075, 8);
    l.finish(!0);
  }
}
function Jt(e, c) {
  const n = V.pipe, s = n.outer_radius;
  let o = e.batch("TJ-PIPE-002", "main_swept_pipe", "silver", c);
  Y(o, oo(n.main_route, 2), s, 0.07), o.finish(!0);
  const i = e.batch("TJ-PIPE-002", "flanges", "steel", c);
  for (const m of [13, 9, 3, -3, -18, -25, -33, -41]) uo(i, m < 10 ? [m, 2.5, 5] : [m, 9.3, 7.2], [1, 0, 0], s + 0.17, s - 0.08);
  i.finish();
  const a = e.batch("TJ-PIPE-002", "saddles", "white", c);
  for (const m of [5, -2, -18, -25, -33, -41]) {
    const p = W(m);
    a.box([m, 2.5, (p + 4.2) / 2], [0.35, 1.8, 4.2 - p]), a.box([m, 2.5, p + 0.06], [0.85, 2.1, 0.12]);
  }
  for (const m of [15, 20, 26, 32]) a.box([m, 9.3, 5.6], [0.28, 1.6, 2.2]);
  a.finish(), o = e.batch("TJ-PIPE-003", "pump_volute", "hull", c);
  const t = 64, r = -10, l = 2.5, f = 5, h = [];
  for (let m = 0; m < t; m++) {
    const p = G * m / t, S = 1.1 + 0.45 * m / t;
    h.push([r + S * Math.cos(p), f + S * Math.sin(p)]);
  }
  const _ = [];
  for (const m of [-0.72, 0.72]) for (const [p, S] of h) _.push([p, l + m, S]);
  const T = [[...Array(t).keys()].reverse(), [...Array(t).keys()].map((m) => m + t)];
  for (let m = 0; m < t; m++) T.push([m, (m + 1) % t, (m + 1) % t + t, m + t]);
  o.add(_, T), o.box([r, l, 3.55], [2.8, 2.2, 0.5]), o.finish(), o = e.batch("TJ-PIPE-003", "pump_cover_and_inlet", "silver", c), o.tube([r, l - 0.76, f], [r, l - 1.45, f], 0.78, 0.57), uo(o, [r, l - 0.79, f], [0, 1, 0], 1.04, 0.56), o.finish(!0);
  const J = e.batch("TJ-PIPE-004", "barge_branch", "silver", c);
  Y(J, oo([[-10, 1.1, 5], [-10, -4, 5], [-8, -8.9, 5], [-8, -11.1, 5]], 1.5), 0.58, 0.06), J.finish(!0);
  const w = e.batch("TJ-PIPE-004", "outlet_flange", "steel", c);
  uo(w, [-8, -11.1, 5], [0, 1, 0], 0.75, 0.5), w.finish();
  const g = e.batch("TJ-PIPE-003", "valves", "yellow", c);
  for (const [m, p, S] of [[-3, 2.5, 5], [-23, 2.5, 5], [-8, -7.3, 5]])
    g.tube([m - 0.13, p, S], [m + 0.13, p, S], 0.86, 0.54), g.beam([m, p, S + 0.6], [m, p, S + 1.8], 0.09, 12), g.tube([m, p, S + 1.75], [m, p, S + 1.83], 0.37, 0.3), g.beam([m - 0.35, p, S + 1.79], [m + 0.35, p, S + 1.79], 0.025, 6);
  g.finish();
  const y = e.batch("TJ-PIPE-002", "service_lines", "steel", c);
  for (const m of [3.6, 4]) Y(y, oo([[-42, m, 3.65], [-2, m, 3.65], [3, m, 4.3], [10, m, 4.3]], 0.6), 0.07);
  y.finish(!0);
}
function St(e, c) {
  const n = V.propulsion, s = n.prop_radius;
  for (const [o, i] of [["PORT", 1], ["STBD", -1]]) {
    const a = [n.shaft_x, i * n.shaft_y, n.shaft_z], t = e.batch(`TJ-SHAFT-${o}`, "shaft_and_strut", "steel", c);
    t.beam([a[0] - 1, a[1], a[2]], [a[0] + 7, a[1], a[2]], 0.17, 24);
    for (const S of [2.4, 5]) t.beam([a[0] + S, a[1], a[2]], [a[0] + S + 1, a[1], -0.65], 0.14, 8);
    t.finish(!0);
    const r = `TJ-PROP-${o}`, { joint: l, content: f } = L(`TJ_PROP_${o}`, c, a);
    e.nodes.set(`TJ_PROP_${o}`, l);
    let h = e.batch(r, "hub", "bronze", f);
    h.beam([-0.65, 0, 0], [0.5, 0, 0], 0.3, 32, 0.36), h.sphere([-0.6, 0, 0], [0.35, 0.3, 0.3]), h.finish(!0), h = e.batch(r, "twisted_blades", "bronze", f);
    const _ = 18, T = 10;
    for (let S = 0; S < n.prop_blades; S++) {
      const D = [];
      for (const R of [-1, 1])
        for (let A = 0; A <= _; A++) {
          const P = A / _, v = 0.28 + (s - 0.28) * P, I = 0.24 + 0.4 * Math.sin(Math.PI * (P * 0.82 + 0.08)), O = S * G / n.prop_blades + i * 0.25 * P;
          for (let B = 0; B <= T; B++) {
            const $ = B / T - 0.5, E = i * $ * I * Math.sin(0.8 - 0.43 * P) + R * 0.027 * Math.sin(Math.PI * B / T) + 0.11 * P, z = $ * I * Math.cos(0.8 - 0.43 * P);
            D.push([E, v * Math.cos(O) - z * Math.sin(O), v * Math.sin(O) + z * Math.cos(O)]);
          }
        }
      const d = T + 1, b = (_ + 1) * d, u = [];
      for (let R = 0; R < 2; R++)
        for (let A = 0; A < _; A++)
          for (let P = 0; P < T; P++) {
            const v = [R * b + A * d + P, R * b + A * d + P + 1, R * b + (A + 1) * d + P + 1, R * b + (A + 1) * d + P];
            u.push(R === 0 ? v : v.reverse());
          }
      const x = [...Array(d).keys()];
      for (let R = 1; R <= _; R++) x.push(R * d + T);
      for (let R = T - 1; R >= 0; R--) x.push(_ * d + R);
      for (let R = _ - 1; R > 0; R--) x.push(R * d);
      x.forEach((R, A) => {
        const P = x[(A + 1) % x.length];
        u.push([R, b + R, b + P, P]);
      }), h.add(D, u);
    }
    h.finish(!0);
    const J = `TJ-RUDDER-${o}`, { joint: w, content: g } = L(`TJ_RUDDER_${o}`, c, [n.rudder_x, a[1], a[2]]);
    e.nodes.set(`TJ_RUDDER_${o}`, w), h = e.batch(J, "foil", "red", g);
    const y = 28, m = [];
    for (const S of [-1, 1]) {
      const D = S === -1 ? [...Array(y + 1).keys()].map((d) => d / y) : [...Array(y - 1).keys()].map((d) => (y - 1 - d) / y);
      for (const d of D) {
        const b = 0.24 * Math.sin(Math.PI * d) ** 0.65 + 0.025;
        m.push([1 - 2.4 * d, S * b]);
      }
    }
    h.polygon(m, -1.5, 1.5), h.finish(!0);
    const p = e.batch(J, "stock", "steel", g);
    p.beam([0, 0, 1.1], [0, 0, 2.6], 0.17, 24), p.finish(!0);
  }
}
function Dt(e, c) {
  const n = e.batch("TJ-DETAIL-001", "deck_guardrails", "white", c), s = e.batch("TJ-DETAIL-001", "deck_coamings", "hull", c);
  for (const p of [-1, 1]) {
    const S = [-59, -54, -48, -40, -30, -20, -10, 0, 12, 20, 30, 36, 40, 45, 50, 55, 60].map((D) => [D, p * (Z(D) - 0.15), W(D) + 0.06]);
    n.rail(S, 1.05, 2.2);
    for (let D = 0; D < S.length - 1; D++) s.beam(S[D], S[D + 1], 0.08, 4);
    n.rail([[39, p * 3.25, W(39)], [50, p * 3.25, 6.25], [60, p * 3.25, 6.25]], 1.05, 2.5), n.rail([[60, p * 3.25, 6.25], [60, p * 8.25, 6.25]], 1.05, 2);
  }
  n.rail([[-59, -10, 3.25], [-59, 10, 3.25]], 1.05, 2), n.finish(), s.finish();
  const o = e.batch("TJ-HULL-002", "fore_bulwark", "hull", c);
  for (const p of [-1, 1])
    for (const [S, D] of [[40, 45], [46, 51], [52, 58.5]]) {
      const d = [...Array(9).keys()].map((b) => S + (D - S) * b / 8);
      for (let b = 0; b < 8; b++) {
        const u = d[b], x = d[b + 1], R = [u, p * (Z(u) - 0.1), W(u)], A = [x, p * (Z(x) - 0.1), W(x)], P = [];
        for (const [v, I, O] of [R, A]) for (const [B, $] of [[0, 0], [p * 0.12, 0], [p * 0.12, 0.8], [0, 0.8]]) P.push([v, I + B, O + $]);
        o.add(P, [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]);
      }
    }
  o.finish();
  for (const [p, S] of [["PORT", 1], ["STBD", -1]]) {
    const D = `TJ-WINCH-${p}`, d = S * 7.8, b = e.batch(D, "windlass_platform", "white", c);
    b.box([36, d, 6.08], [4.7, 3.6, 0.24]);
    for (const z of [-1.8, 1.8]) for (const N of [-1.3, 1.3]) b.box([36 + z, d + N, 5.55], [0.18, 0.18, 1]);
    b.finish();
    const u = e.batch(D, "windlass_cradle", "silver", c);
    for (const z of [d - 1.3, d + 1.3])
      u.box([36, z, 6.55], [1.25, 0.28, 0.7]), u.tube([36, z - 0.14, 7.25], [36, z + 0.14, 7.25], 0.36, 0.17);
    u.box([34.65, d, 6.6], [0.95, 1.2, 0.7]), u.finish();
    const { joint: x, content: R } = L(`TJ_WINCH_${p}`, c, [36, d, 7.25]);
    e.nodes.set(`TJ_WINCH_${p}`, x);
    const A = e.batch(D, "drum", "steel", R);
    A.beam([0, -0.85, 0], [0, 0.85, 0], 0.6, 32), A.beam([0, -1.55, 0], [0, 1.55, 0], 0.15, 24);
    for (const z of [-0.95, 0.95]) A.tube([0, z - 0.055, 0], [0, z + 0.055, 0], 0.92, 0.2);
    A.finish(!0);
    const P = e.batch(D, "spooled_wire", "silver", R), v = 26, I = [];
    for (let z = 0; z <= v * 18; z++) {
      const N = G * v * z / (v * 18);
      I.push([0.635 * Math.cos(N), -0.78 + 1.56 * N / (G * v), 0.635 * Math.sin(N)]);
    }
    Y(P, I, 0.022, void 0, 5), P.finish(!0);
    const O = e.batch(`TJ-SWING-CABLE-${p}`, "fixed_roller_fairleads", "steel", c);
    for (const [z, N, K] of [[45, S * 9.6, 7.2], [54, S * 7.2, 6.95]]) {
      const F = W(z);
      O.box([z, N, F + 0.07], [0.95, 0.85, 0.14]);
      for (const C of [-0.25, 0.25]) O.beam([z + C, N, F + 0.14], [z + C, N, K + 0.15], 0.14, 16);
    }
    O.finish(!0);
    const B = `TJ-ANCHOR-${p}`, $ = e.empty(`TJ_ANCHOR_${p}`, c, [55, S * 7.7, 6.9]), E = e.batch(B, "heavy_anchor", "steel", $);
    E.beam([0, 0, 0], [0, 0, 1.8], 0.16, 12), E.tube([0, -0.12, 1.85], [0, 0.12, 1.85], 0.32, 0.19);
    for (const z of [-1, 1]) E.add([[z * 0.15, -0.25, 0.2], [z * 1.25, -0.45, -0.15], [z * 0.8, 0.35, 0.85], [z * 0.15, 0.25, 0.2]], [[0, 2, 1], [0, 1, 3], [1, 2, 3], [2, 0, 3]]);
    E.finish();
  }
  const i = e.batch("TJ-DETAIL-001", "service_gallery", "white", c), a = e.batch("TJ-DETAIL-001", "service_grating", "steel", c), t = e.batch("TJ-DETAIL-001", "service_gallery_rails", "white", c);
  for (const p of [3.9, 5.2]) i.box([-27, p, 6.2], [34, 0.16, 0.24]);
  for (const p of [-43, -36, -29, -22, -15, -10]) {
    for (const S of [3.9, 5.2]) i.box([p, S, 4.65], [0.17, 0.17, 3.1]);
    i.box([p, 4.55, 6.2], [0.18, 1.45, 0.18]);
  }
  const r = [-43, -36, -29, -22, -15], l = [-36, -29, -22, -15, -10];
  r.forEach((p, S) => i.beam([p, 5.2, 3.4], [l[S], 5.2, 6.1], 0.08, 4));
  for (let p = 0; p < 170; p++) a.box([-43 + p * 0.2, 4.55, 6.34], [0.045, 1.3, 0.055]);
  t.rail([[-43, 3.9, 6.4], [-10, 3.9, 6.4]]), t.rail([[-43, 5.2, 6.4], [-10, 5.2, 6.4]]), _o(i, t, [-48, 4.55, 3.25], [-43.2, 4.55, 6.38]), _o(i, t, [-10, 4.55, 6.38], [-6.6, 4.55, 3.25]);
  for (const p of [3.25, 6.25, 9.25, 12.25])
    _o(i, t, [14.7, -5, p], [14.7, 0, p + 3], 0.9), i.box([14.7, 0, p + 3], [1.25, 1.5, 0.15]);
  mo(i, 24.7, 1.2, 19, 28), i.finish(), a.finish(), t.finish();
  const f = e.batch("TJ-UTIL-001", "stern_service_house", "white", c);
  f.box([-37, -2, 4.75], [9.5, 4, 3]), f.box([-37, -2, 6.3], [9.9, 4.4, 0.18]), f.finish();
  const h = e.batch("TJ-UTIL-001", "deck_machinery", "hull", c);
  for (const [p, S, D, d, b] of [[-47, -3, 2.1, 1.4, 1], [-25, -3.1, 3.7, 2.4, 2], [8, -3.1, 3.2, 2.4, 1.6], [-15, -3.1, 2.7, 1.9, 1.2]])
    h.box([p, S, 3.2 + b / 2], [D, d, b]), h.box([p, S, 3.18], [D + 0.35, d + 0.35, 0.18]);
  h.finish();
  const _ = e.batch("TJ-UTIL-001", "access_grilles", "black", c);
  for (let p = 0; p < 9; p++) _.box([-41.77, -2, 4 + p * 0.2], [0.035, 2.8, 0.07]);
  _.box([-32.22, -1, 4.55], [0.04, 0.75, 1.9]), _.finish();
  const T = e.batch("TJ-MOOR-001", "bollards_and_fairleads", "steel", c);
  for (const p of [-58, -45, -26, 5, 48, 57])
    for (const S of [-1, 1]) {
      const D = S * (Z(p) - 1.1), d = W(p);
      T.box([p, D, d + 0.07], [1.6, 0.9, 0.14]);
      for (const b of [-0.47, 0.47])
        T.beam([p + b, D, d + 0.1], [p + b, D, d + 0.85], 0.2, 16), T.beam([p + b, D - 0.28, d + 0.82], [p + b, D + 0.28, d + 0.82], 0.15, 12);
    }
  T.finish();
  const J = e.batch("TJ-SAFE-001", "rescue_boat", "orange", c);
  J.sphere([25, -9.65, 8.25], [3.5, 1.05, 1.22], 36, 18), J.finish(!0);
  const w = e.batch("TJ-SAFE-001", "boat_windows", "glass", c);
  for (const p of [23, 24.1, 25.2, 26.3]) w.box([p, -10.45, 8.6], [0.65, 0.065, 0.36]);
  w.finish();
  const g = e.batch("TJ-SAFE-001", "davit_and_cradle", "yellow", c);
  for (const p of [22.2, 27.8])
    g.beam([p, -8.7, 6.2], [p, -8.7, 10.1], 0.14, 12), g.beam([p, -8.7, 10.1], [p, -9.7, 10.7], 0.14, 12), g.beam([p, -9.7, 10.7], [p, -9.7, 9.05], 0.026, 6), g.box([p, -9.65, 7.2], [0.2, 2.4, 0.22]);
  g.finish();
  const y = e.batch("TJ-DETAIL-001", "worklight_posts", "white", c), m = e.batch("TJ-DETAIL-001", "worklight_lenses", "warm_light", c);
  for (const p of [-47, -31, -16, 6, 43, 57])
    for (const S of [-1, 1]) {
      const D = S * (Z(p) - 0.65), d = W(p);
      y.beam([p, D, d], [p, D, d + 2.7], 0.045, 8), y.box([p, D - S * 0.18, d + 2.65], [0.36, 0.45, 0.18]), m.box([p, D - S * 0.18, d + 2.55], [0.29, 0.36, 0.035]);
    }
  y.finish(), m.finish();
}
function Rt(e, c) {
  const n = e.batch("TJ-DETAIL-001", "fabrication_hardware", "silver", c), s = e.batch("TJ-UTIL-001", "casing_recesses", "steel", c), o = e.batch("TJ-UTIL-001", "ventilation_hardware", "white", c);
  for (const r of [6.2, -6.2]) {
    for (const l of [r - 1.97, r + 1.97]) {
      for (let f = 0; f < 9; f++) s.box([-2.8, l, 4.1 + f * 0.23], [4.9, 0.025, 0.08]);
      for (const f of [-5.1, -0.5]) s.box([f, l, 8.1], [0.026, 0.02, 3.4]);
      for (const f of [6.5, 9.7]) s.box([-2.8, l, f], [4.65, 0.02, 0.023]);
    }
    mo(o, 0.43, r, 3.3, 10.4), o.rail([[-5.6, r - 1.7, 11.08], [-5.6, r + 1.7, 11.08]], 0.8, 1.4), Y(o, oo([[-4.6, r, 10.4], [-4.6, r, 12.1], [-5.7, r, 12.55]], 0.55), 0.3, 0.05);
    for (const l of [-4.8, -0.8]) for (const f of [6.7, 9.5]) n.beam([l, r + 2, f], [l, r + 2.06, f], 0.043, 6);
  }
  for (const r of [-40, -37, -34])
    s.box([r, -4.025, 4.6], [1.45, 0.045, 1.75]), o.box([r, -4.06, 4.6], [1.36, 0.05, 1.65]), n.box([r + 0.48, -4.11, 4.65], [0.04, 0.1, 0.25]);
  for (const [r, l] of [[-39, -2], [-35, -2], [20, 5.5], [29, -5.5]]) {
    const f = r < 0 ? 6.42 : V.deckhouse.roof_z + 0.15;
    o.box([r, l, f + 0.35], [1.65, 1.35, 0.7]);
    for (let h = 0; h < 8; h++) s.box([r - 0.65 + h * 0.18, l, f + 0.72], [0.05, 1, 0.018]);
  }
  s.finish(), o.finish();
  const i = e.batch("TJ-PIPE-002", "hydraulic_bundle", "yellow", c);
  for (let r = 0; r < 4; r++) {
    const l = 1.05 + r * 0.25;
    Y(i, oo([[-44, l, 3.55], [-23, l, 3.55], [-17, l, 4.2], [-12, l, 4.2]], 0.65), 0.05, void 0, 8);
  }
  i.finish(!0);
  for (let r = -42; r < -13; r += 4) {
    n.box([r, 1.5, 3.48], [0.09, 1.55, 0.13]);
    for (const l of [1.05, 1.3, 1.55, 1.8]) n.tube([r - 0.06, l, 3.55], [r + 0.06, l, 3.55], 0.072, 0.052, 12);
  }
  const a = e.batch("TJ-DETAIL-001", "deck_hatches", "white", c), t = e.batch("TJ-DETAIL-001", "safety_equipment", "orange", c);
  for (const [r, l] of [[-46, -6], [-29, 7], [-19, 7], [10, -6], [44, -6], [50, 6]]) {
    const f = W(r);
    a.box([r, l, f + 0.13], [1.55, 1, 0.22]), a.box([r, l, f + 0.26], [1.66, 1.11, 0.07]);
    for (const h of [-0.5, 0.5])
      n.beam([r + h, l - 0.35, f + 0.32], [r + h, l + 0.35, f + 0.32], 0.026, 6), n.box([r + h, l - 0.48, f + 0.33], [0.13, 0.12, 0.04]);
  }
  for (const [r, l] of [[-42, -1], [-21, 1], [8, -1], [39, 1]]) {
    const f = l * (Z(r) - 0.7), h = W(r);
    t.box([r, f, h + 0.6], [0.6, 0.3, 1.1]), a.box([r, f - l * 0.18, h + 0.68], [0.42, 0.08, 0.28]), t.tube([r + 1.2, f - 0.1, h + 0.9], [r + 1.2, f + 0.1, h + 0.9], 0.35, 0.21, 24);
  }
  a.finish(), t.finish(), n.finish();
}
function Jo(e, c, n, s) {
  if (typeof document > "u") return null;
  const o = document.createElement("canvas");
  o.width = c, o.height = n;
  const i = o.getContext("2d");
  if (!i) return null;
  i.clearRect(0, 0, c, n), i.fillStyle = s, i.textAlign = "center", i.textBaseline = "middle";
  for (const t of e)
    i.font = `${t.size}px ${t.font}`, i.save(), i.translate(c / 2, t.y), i.scale(t.sx ?? 1, 1), i.fillText(t.text, 0, 0), i.restore();
  const a = new M.CanvasTexture(o);
  return a.colorSpace = M.SRGBColorSpace, a.anisotropy = 8, a;
}
function Et(e, c) {
  const n = '"STHeiti","PingFang SC","Heiti SC","Noto Sans CJK SC","Microsoft YaHei",sans-serif', s = 3.389830508474576, o = 39.5, i = 56.5, a = 2, t = 4.6, r = 128, l = Math.round((i - o) * r), f = Math.round((t - a) * r), h = (m) => (t - m) * r, _ = Jo([
    { text: "天鲸号", y: h(3.75), size: Math.round(1.25 * r), font: n, sx: s },
    { text: "TIAN JING HAO", y: h(2.55), size: Math.round(0.39 * r), font: n, sx: s }
  ], l, f, "rgb(237,239,227)"), T = new M.MeshStandardMaterial({
    name: "TJ.identity",
    color: 16777215,
    transparent: !0,
    alphaTest: 0.2,
    roughness: 0.6,
    polygonOffset: !0,
    polygonOffsetFactor: -2,
    side: M.DoubleSide,
    ..._ ? { map: _ } : { opacity: 0 }
  }), J = 40, w = 12;
  for (const m of [1, -1]) {
    const p = [], S = [], D = [];
    for (let u = 0; u <= J; u++) {
      const x = o + (i - o) * u / J;
      for (let R = 0; R <= w; R++) {
        const A = a + (t - a) * R / w, P = m * (lt(x, A) + 0.02);
        p.push(x, P, A), S.push(m > 0 ? (i - x) / (i - o) : (x - o) / (i - o), (A - a) / (t - a));
      }
    }
    for (let u = 0; u < J; u++)
      for (let x = 0; x < w; x++) {
        const R = u * (w + 1) + x, A = (u + 1) * (w + 1) + x;
        m > 0 ? D.push(R, A + 1, A, R, R + 1, A + 1) : D.push(R, A, A + 1, R, A + 1, R + 1);
      }
    const d = new M.BufferGeometry();
    d.setAttribute("position", new M.Float32BufferAttribute(p, 3)), d.setAttribute("uv", new M.Float32BufferAttribute(S, 2)), d.setIndex(D), d.computeVertexNormals();
    const b = new M.Mesh(d, T);
    b.name = m > 0 ? "TJ-MARK-001::identity_port" : "TJ-MARK-001::identity_starboard", e.group("TJ-MARK-001", c).add(b);
  }
  e.box("TJ-MARK-001", "bridge_name_plate", [36.52, 0, 18.55], [0.08, 3.1, 0.78], "white", c);
  const g = Jo([{ text: "天鲸号", y: 64, size: 96, font: n }], 400, 128, "rgb(5,8,10)"), y = new M.Mesh(
    new M.PlaneGeometry(3, 0.75),
    new M.MeshStandardMaterial({ name: "TJ.plaque_glyphs", transparent: !0, alphaTest: 0.2, roughness: 0.7, ...g ? { map: g } : { opacity: 0 } })
  );
  y.quaternion.setFromRotationMatrix(new M.Matrix4().makeBasis(new M.Vector3(0, 1, 0), new M.Vector3(0, 0, 1), new M.Vector3(1, 0, 0))), y.position.set(36.568, 0, 18.55), y.name = "TJ-MARK-001::bridge_glyphs", e.group("TJ-MARK-001", c).add(y);
}
const no = {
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
  crane_FWD_slew: 0,
  crane_FWD_luff: V.cranes.boom_luff_demo_deg[0],
  crane_FWD_hoist: 0,
  crane_MID_slew: 0,
  crane_MID_luff: V.cranes.boom_luff_demo_deg[0],
  crane_MID_hoist: 0
}, Po = {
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
function q(e, c, n, s, o, i) {
  const a = e.empty(`${n}::${c}`, e.group(n, i)), t = e.batch(n, c, s, a);
  return t.beam([0, 0, 0], [0, 0, 1], o, 8), t.finish(!0, a), a;
}
function At(e, c, n, s) {
  for (const f of ["PORT", "STBD"]) {
    for (let h = 0; h < 2; h++) q(e, `lift_${f}_${h}`, "TJ-DREDGE-007", "steel", 0.033, n);
    for (let h = 0; h < 3; h++) q(e, `swing_${f}_${h}`, `TJ-SWING-CABLE-${f}`, "steel", 0.03, n);
  }
  for (let f = 0; f < 10; f++) q(e, `hinge_hydraulic_hose_${f}`, "TJ-DREDGE-007", "black", 0.055, n);
  q(e, "carriage_barrel", "TJ-POS-003", "yellow", 0.17, n), q(e, "carriage_rod", "TJ-POS-003", "silver", 0.08, n);
  for (const f of ["FWD", "MID"]) {
    const h = `TJ-CRANE-${f}`;
    q(e, `hoist_wire_${f}`, h, "steel", 0.026, n), q(e, `hydraulic_barrel_${f}`, h, "yellow", 0.22, n), q(e, `hydraulic_rod_${f}`, h, "silver", 0.105, n);
  }
  const o = (f) => e.node(f), i = new M.Vector3(0, 0, 1), a = (f, h) => n.worldToLocal(wo(f).localToWorld(h.clone())), t = (f, h, _) => {
    const T = _.clone().sub(h);
    f.position.copy(h), f.quaternion.setFromUnitVectors(i, T.clone().normalize()), f.scale.set(1, 1, Math.max(1e-4, T.length()));
  }, r = (f, h, _) => new M.Vector3(f, h, _);
  return { apply: (f = {}) => {
    const h = { ...no };
    for (const [u, x] of Object.entries(f)) typeof x == "number" && (h[u] = x);
    const _ = typeof f.ship_step_z == "number" ? f.ship_step_z : typeof f.ship_step_x == "number" ? f.ship_step_x : 0;
    c.position.x = _;
    for (const [u, [x, R]] of Object.entries(Po)) h[u] = Math.max(x, Math.min(R, h[u]));
    o("TJ_LADDER").rotation.set(-j(h.ladder_pitch), 0, 0), o("TJ_CUTTER").rotation.set(0, 0, h.cutter_spin), o("TJ_MAIN_CARRIAGE").position.z = h.carriage_travel;
    for (const [u, x] of [["PORT", "port"], ["STBD", "starboard"]])
      o(`TJ_SPUD_${u}`).position.y = h[`spud_${x}`], o(`TJ_WINCH_${u}`).rotation.set(h[`winch_${x}`], 0, 0), o(`TJ_PROP_${u}`).rotation.set(0, 0, h[`prop_${x}`]), o(`TJ_RUDDER_${u}`).rotation.set(0, j(h[`rudder_${x}`]), 0);
    for (const u of ["FWD", "MID"])
      o(`TJ_CRANE_${u}_SLEW`).rotation.set(0, j(h[`crane_${u}_slew`]), 0), o(`TJ_CRANE_${u}_BOOM`).rotation.set(-j(h[`crane_${u}_luff`]), 0, 0), o(`TJ_CRANE_${u}_HOOK`).position.y = -h[`crane_${u}_hoist`];
    s.updateMatrixWorld(!0);
    const T = s.getWorldQuaternion(new M.Quaternion());
    for (const u of ["FWD", "MID"]) {
      const x = wo(o(`TJ_CRANE_${u}_BOOM`)).getWorldQuaternion(new M.Quaternion()), R = T.clone().invert().multiply(x);
      o(`TJ_CRANE_${u}_HOOK_ANCHOR`).quaternion.copy(R.invert());
    }
    s.updateMatrixWorld(!0);
    const J = o("TJ_LADDER"), w = c.position.x;
    for (const [u, x] of [["PORT", 1], ["STBD", -1]]) {
      for (let C = 0; C < 2; C++) {
        const U = x * (1.5 + C * 0.25);
        t(o(`TJ-DREDGE-007::lift_${u}_${C}`), r(47, U, 15), a(J, r(20, U, 1)));
      }
      const R = x > 0 ? "port" : "starboard", A = Math.max(0, h[`winch_${R}`]), P = r(54, x * 7.2, 6.95), v = (C) => r(55 + 3 * C, x * (7.7 + 57.3 * C), 6.9 - 31.9 * Math.max(0, (C - 0.25) / 0.75)), I = (C) => v(C).add(r(0, 0, 1.85)).distanceTo(P), O = I(0) + A * 0.635;
      let B = 0, $ = 1;
      for (let C = 0; C < 32; C++) {
        const U = (B + $) / 2;
        I(U) < O ? B = U : $ = U;
      }
      const E = A ? (B + $) / 2 : 0, z = o(`TJ_ANCHOR_${u}`);
      z.position.copy(v(E));
      let N = v(E).add(r(0, 0, 1.85));
      f.anchored_world && (N = v(E).add(r(0, 0, 1.85)).add(r(-w, 0, 0)), z.position.copy(N.clone().sub(r(0, 0, 1.85)))), h[`winch_${R}`] = (N.distanceTo(P) - I(0)) / 0.635, o(`TJ_WINCH_${u}`).rotation.set(h[`winch_${R}`], 0, 0);
      const K = [r(36, x * 7.8, 7.9), r(45, x * 9.6, 7.2), P, N], F = u === "PORT" ? !!f.winchCableBrokenPort : !!f.winchCableBrokenStarboard;
      for (let C = 0; C < 3; C++) {
        const U = o(`TJ-SWING-CABLE-${u}::swing_${u}_${C}`);
        U.visible = !F, F || t(U, K[C], K[C + 1]);
      }
    }
    const g = r(40, -2.6, 4.6), y = r(38.6, -2.4, 6.8), m = a(J, r(3, -1.9, 1.8)), p = a(J, r(2.4, -1.9, 1)), S = [...Array(11).keys()].map((u) => {
      const x = u / 10;
      return g.clone().multiplyScalar((1 - x) ** 3).add(y.clone().multiplyScalar(3 * (1 - x) ** 2 * x)).add(m.clone().multiplyScalar(3 * (1 - x) * x * x)).add(p.clone().multiplyScalar(x ** 3));
    });
    for (let u = 0; u < 10; u++) {
      const x = S[u + 1].clone().sub(S[u]).normalize();
      t(o(`TJ-DREDGE-007::hinge_hydraulic_hose_${u}`), S[u].clone().addScaledVector(x, -9e-3), S[u + 1].clone().addScaledVector(x, 9e-3));
    }
    const D = r(-58, 7.6, 3.8), d = a(o("TJ_MAIN_CARRIAGE"), r(-1.8, -1.6, 0.6)), b = d.clone().sub(D).normalize();
    t(o("TJ-POS-003::carriage_barrel"), D, D.clone().addScaledVector(b, 1.9)), t(o("TJ-POS-003::carriage_rod"), D.clone().addScaledVector(b, 1.6), d);
    for (const u of ["FWD", "MID"]) {
      const x = `TJ-CRANE-${u}`, R = a(o(`TJ_CRANE_${u}_HOOK_ANCHOR`), r(0, 0, 0)), A = a(o(`TJ_CRANE_${u}_HOOK`), r(0, 0, 0));
      t(o(`${x}::hoist_wire_${u}`), R, A);
      const P = a(o(`TJ_CRANE_${u}_SLEW`), r(0.6, 0, 2.9)), v = a(o(`TJ_CRANE_${u}_BOOM`), r(5.2, 0, -0.35)), I = v.clone().sub(P).normalize();
      t(o(`${x}::hydraulic_barrel_${u}`), P, P.clone().addScaledVector(I, 3.1)), t(o(`${x}::hydraulic_rod_${u}`), P.clone().addScaledVector(I, 2.8), v);
    }
    return s.updateMatrixWorld(!0), h;
  } };
}
const co = (e) => {
  const c = Math.max(0, Math.min(1, e));
  return c * c * (3 - 2 * c);
};
function Pt(e) {
  const c = co(e / 0.16) * (1 - co((e - 0.84) / 0.16)), n = co((e - 0.16) / 0.18) * (1 - co((e - 0.68) / 0.16)), s = e >= 0.36 && e <= 0.64 ? 2 * Math.sin(Math.PI * Math.max(0, Math.min(1, (e - 0.36) / 0.28))) ** 2 : 0, o = 4 * Math.PI * Math.max(0, Math.min(1, (e - 0.34) / 0.34));
  return {
    winch_port: 80 * c,
    winch_starboard: 80 * c,
    spud_port: -5 * c,
    ladder_pitch: 15 - 40 * n,
    cutter_spin: o,
    carriage_travel: s,
    ship_step_z: -s,
    anchored_world: e >= 0.34 && e <= 0.68,
    crane_FWD_luff: 10 + 20 * n,
    crane_MID_luff: 10 + 15 * n
  };
}
function vt(e, c) {
  const n = (1 - Math.cos(Math.PI * 2 * c)) / 2;
  let s;
  if (e === "cutter_spin") s = Math.PI * 2 * 2 * c;
  else if (e === "prop_port" || e === "prop_starboard") s = Math.PI * 2 * 4 * c * (e === "prop_port" ? 1 : -1);
  else if (e.startsWith("winch_")) s = 30 * n;
  else if (e.startsWith("rudder_") || e.endsWith("_slew")) s = 25 * Math.sin(Math.PI * 2 * c);
  else {
    const [o, i] = Po[e], a = no[e];
    s = a + ((a === i ? o : i) - a) * n;
  }
  return { [e]: s, ship_step_z: 0 };
}
const zt = {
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
function It(e) {
  return e.startsWith("TJ-HULL") ? e === "TJ-HULL-002" ? "deck" : "hull" : e.startsWith("TJ-SUP") || e === "TJ-UTIL-001" ? "superstructure" : /PROP|RUDDER|SHAFT/.test(e) ? "propulsion" : e === "TJ-MARK-001" ? "decal" : /DREDGE|SPUD|GUIDE|POS|CRANE|WINCH|ANCHOR|SWING|PIPE/.test(e) ? "weapon" : "detail";
}
const Ot = {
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
function Nt(e) {
  const c = new M.Group();
  c.name = "TIANJING_PURE_CODE";
  const n = new M.Group();
  n.name = "TJ_CONTRACT_FRAME", n.quaternion.setFromRotationMatrix(new M.Matrix4().set(0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 1)), c.add(n);
  const s = new ft(e?.coatingResolution ?? 256), o = s.empty("TJ_ROOT", n), i = s.empty("TJ_HULL", o);
  mt(s, i), gt(s, i), wt(s, o, i), xt(s, i), Mt(s, i), Jt(s, i), St(s, i), Dt(s, i), Rt(s, i);
  const a = At(s, o, i, n);
  Et(s, i), a.apply(), c.updateMatrixWorld(!0);
  const t = new Io(), r = /* @__PURE__ */ new Map(), l = new M.Matrix4().copy(n.matrixWorld).invert(), f = new M.Vector3(0, 0, 4);
  for (const { cid: d, parent: b, group: u } of s.componentGroups) {
    if (!u.children.length) continue;
    const x = (r.get(d) ?? 0) + 1;
    r.set(d, x);
    const R = x === 1 ? d : `${d}@${b.name}`, A = (zt[d] ?? d) + (x === 1 ? "" : `（${b.name.replace(/^TJ_/, "")}）`), v = new M.Box3().setFromObject(u).getCenter(new M.Vector3()).applyMatrix4(l), I = It(d), O = new M.Vector3(
      (v.x - f.x) * 0.08,
      (v.y - f.y) * 0.35,
      I === "hull" ? -6 : I === "propulsion" ? -5 : I === "deck" ? 2 : 4 + Math.max(0, v.z - f.z) * 0.45
    ), B = b.getWorldQuaternion(new M.Quaternion()).invert().multiply(n.getWorldQuaternion(new M.Quaternion())), $ = O.applyQuaternion(B);
    t.register(R, A, I, u, [$.x, $.y, $.z]);
  }
  const h = [
    { id: "ladder_pitch", label: "绞刀桥架俯仰", min: -55, max: 15, step: 1, defaultValue: no.ladder_pitch, unit: "°" },
    { id: "carriage_travel", label: "主桩台车行程", min: 0, max: 2, step: 0.05, defaultValue: 0, unit: "m" },
    { id: "spud_port", label: "左舷主钢桩下放", min: -5, max: 0, step: 0.1, defaultValue: 0, unit: "m" },
    { id: "spud_starboard", label: "右舷辅钢桩下放", min: -5, max: 0, step: 0.1, defaultValue: 0, unit: "m" },
    { id: "winch", label: "横移绞车放缆（转角）", min: 0, max: 80, step: 1, defaultValue: 0, unit: "rad" },
    { id: "crane_FWD_slew", label: "吊机 A 回转", min: -25, max: 25, step: 1, defaultValue: 0, unit: "°" },
    { id: "crane_FWD_luff", label: "吊机 A 变幅", min: 10, max: 50, step: 1, defaultValue: 10, unit: "°" },
    { id: "crane_MID_slew", label: "吊机 B 回转", min: -25, max: 25, step: 1, defaultValue: 0, unit: "°" },
    { id: "crane_MID_luff", label: "吊机 B 变幅", min: 10, max: 50, step: 1, defaultValue: 10, unit: "°" },
    { id: "rudder", label: "双舵舵角", min: -25, max: 25, step: 1, defaultValue: 0, unit: "°" }
  ], _ = Object.fromEntries(h.map((d) => [d.id, d.defaultValue])), T = () => ({
    ladder_pitch: _.ladder_pitch,
    carriage_travel: _.carriage_travel,
    spud_port: _.spud_port,
    spud_starboard: _.spud_starboard,
    winch_port: _.winch,
    winch_starboard: _.winch,
    crane_FWD_slew: _.crane_FWD_slew,
    crane_FWD_luff: _.crane_FWD_luff,
    crane_MID_slew: _.crane_MID_slew,
    crane_MID_luff: _.crane_MID_luff,
    rudder_port: _.rudder,
    rudder_starboard: _.rudder
  }), J = () => {
    a.apply(T());
  }, w = new Oo(_, J);
  w.register({
    id: "workcycle",
    label: "作业循环：抛锚→落桥架→绞刀切削→台车步进",
    duration: 8,
    loop: !0,
    apply: (d) => {
      a.apply(Pt(d % 8 / 8));
    }
  });
  for (const d of Object.keys(no))
    w.register({
      id: d,
      label: Ot[d] ?? d,
      duration: 8,
      loop: !0,
      apply: (b) => {
        a.apply(vt(d, b % 8 / 8));
      }
    });
  w.register({
    id: "explode_demo",
    label: "全船组件爆炸拆装演示",
    duration: 4,
    loop: !0,
    apply: (d) => {
      t.setExplode(0.5 - 0.5 * Math.cos(d / 4 * Math.PI * 2));
    }
  }), J();
  const g = V.propulsion, y = [
    {
      id: "TJ_PROP_PORT",
      label: "左舷定距桨",
      side: "port",
      kind: "propeller",
      nodeName: "TJ_PROP_PORT",
      positionSceneM: [g.shaft_y, g.shaft_z, g.shaft_x],
      shaftAxisScene: [0, 0, 1],
      diameterM: g.prop_radius * 2,
      immersionM: Math.max(0.5, 3.3),
      designRpm: 110
    },
    {
      id: "TJ_PROP_STBD",
      label: "右舷定距桨",
      side: "starboard",
      kind: "propeller",
      nodeName: "TJ_PROP_STBD",
      positionSceneM: [-6.1, g.shaft_z, g.shaft_x],
      shaftAxisScene: [0, 0, 1],
      diameterM: g.prop_radius * 2,
      immersionM: Math.max(0.5, 3.3),
      designRpm: 110
    }
  ], m = { ...no }, p = (d) => {
    const b = typeof d.dtSec == "number" && Number.isFinite(d.dtSec) ? Math.max(0, d.dtSec) : 0, u = d.advancing !== !1;
    typeof d.ladderPitchDeg == "number" && Number.isFinite(d.ladderPitchDeg) && (m.ladder_pitch = d.ladderPitchDeg), typeof d.spudPortTravelM == "number" && Number.isFinite(d.spudPortTravelM) && (m.spud_port = d.spudPortTravelM), typeof d.spudStarboardTravelM == "number" && Number.isFinite(d.spudStarboardTravelM) && (m.spud_starboard = d.spudStarboardTravelM), typeof d.carriageTravelM == "number" && Number.isFinite(d.carriageTravelM) && (m.carriage_travel = d.carriageTravelM), typeof d.winchPortRad == "number" && Number.isFinite(d.winchPortRad) && (m.winch_port = d.winchPortRad), typeof d.winchStarboardRad == "number" && Number.isFinite(d.winchStarboardRad) && (m.winch_starboard = d.winchStarboardRad), d.winchCableBrokenPort !== void 0 && (m.winchCableBrokenPort = d.winchCableBrokenPort), d.winchCableBrokenStarboard !== void 0 && (m.winchCableBrokenStarboard = d.winchCableBrokenStarboard);
    const x = d.rudderPortDeg ?? d.rudderDeg, R = d.rudderStarboardDeg ?? d.rudderDeg;
    if (typeof x == "number" && Number.isFinite(x) && (m.rudder_port = x), typeof R == "number" && Number.isFinite(R) && (m.rudder_starboard = R), typeof d.cutterPhaseRad == "number" && Number.isFinite(d.cutterPhaseRad) ? m.cutter_spin = d.cutterPhaseRad : u && b > 0 && typeof d.cutterRpm == "number" && Number.isFinite(d.cutterRpm) && (m.cutter_spin = (Number(m.cutter_spin ?? 0) + d.cutterRpm * (ao / 60) * b) % ao), u && b > 0) {
      const A = typeof d.speedMps == "number" ? d.speedMps / 7.2 * 110 : 0, P = d.propPortRpm ?? d.propRpm ?? A, v = d.propStarboardRpm ?? d.propRpm ?? A;
      m.prop_port = Number(m.prop_port ?? 0) + P * (ao / 60) * b, m.prop_starboard = Number(m.prop_starboard ?? 0) - v * (ao / 60) * b;
    }
    a.apply(m);
  }, S = Vo({
    root: c,
    registry: t,
    propulsionAnchors: y,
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
    onChannel: (d, b) => d === "winchCableBrokenPort" ? (p({ winchCableBrokenPort: b > 0 }), !0) : d === "winchCableBrokenStarboard" ? (p({ winchCableBrokenStarboard: b > 0 }), !0) : d === "cutterRpm" ? (p({ dtSec: 0.1, cutterRpm: b, advancing: !0 }), !0) : d in _ ? (_[d] = b, J(), !0) : !1,
    onTelemetry: p
  });
  e?.qualityTier && S.setQualityTier(e.qualityTier);
  const D = {
    metadata: {
      shipId: "tianjing",
      title: "天鲸号绞吸挖泥船",
      loaM: V.global.hull_length,
      beamM: V.global.half_beam * 2,
      dwlOffsetM: 0,
      originNote: "Contract frame DWL x CL x hull midpoint; scene +Z bow, +X port, +Y up (matches v1.3.0 GLB)"
    },
    root: c,
    registry: t,
    animator: w,
    rig: S,
    propulsionAnchors: y,
    controls: h,
    controlValues: _,
    setControl: (d, b) => {
      _[d] = b, w.currentId() || J();
    },
    setExplode: (d) => t.setExplode(d),
    exportGLB: () => Bo(D),
    dispose: () => {
      Co(c, [s.mats]);
    }
  };
  return D;
}
export {
  Nt as createPureTianjingShip
};
