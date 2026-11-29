import * as x from "three";
import { J as Vo, K as Mo, L as Bo, f as H, N as So, q as Co, s as No, x as io, u as $o, z as Q, w as U, v as Go, y as Fo, A as Uo, B as Wo, C as Lo, S as Ho, P as jo, i as Ko, j as qo, e as Qo, T as lo } from "./chunks/teachingInternalsKit-CEq6WikI.mjs";
import { toCreasedNormals as Yo } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import "three/examples/jsm/exporters/GLTFExporter.js";
import { b as ko } from "./chunks/offsetHull-BY8jyGe0.mjs";
const Xo = { hull_length: 120, half_beam: 11.5, main_deck_z: 3.2, paint_boundary_z: 0.15 }, Zo = [-60, -53, -40, -20, 0, 20, 38, 50, 60], ot = [10.2, 11, 11.5, 11.5, 11.5, 11.5, 11.3, 10.5, 8.6], tt = [8.4, 10, 10.9, 11.2, 11.2, 11.1, 10, 7.9, 5.2], et = [6.2, 7.8, 9, 9.4, 9.4, 9.2, 8, 5.8, 3.6], nt = [-3.4, -4.8, -5.48, -5.48, -5.48, -5.48, -5.1, -4.2, -3.2], st = [3.2, 3.2, 3.2, 3.2, 3.2, 3.2, 5.5, 6.2, 6.2], rt = { x_range: [38.5, 60], half_width: 3 }, at = { x_range: [16, 35], halfwidth_lower: 8.2, halfwidth_bridge: 10.1, lower_z: 3.2, floor_z: [3.2, 6.2, 9.2, 12.2, 15.2], bridge_top_z: 18.4, roof_z: 18.9 }, ct = { trunnion: [40, 0, 3.8], length: 38, halfwidth: 2.2, beam_depth: 1.8, reference_pitch_deg: 15, teaching_pitch_deg: [-55, 15], cutter_radius: 1.5, cutter_length: 1.8 }, it = { reference_x: -54, port_y: 9.2, starboard_y: -9.2, radius: 0.9, z_range: [-7.5, 27], teaching_stroke: [0, 2], vertical_demo_translation: [-5, 0], reference_carriage_q: 0 }, lt = { forward_base: [-25, -8.8, 3.2], middle_base: [-36, 8.8, 3.2], boom_length: 15, pedestal_height: 4, boom_luff_demo_deg: [10, 50], note: "A/B relative labels only; 11m proposed stagger is not an as-built fact or minimum separation. User rejected the claim that the top cranes were exactly mirrored." }, dt = { outer_radius: 0.65, main_route: [[39, 0, 3.8], [37.2, 0, 3.8], [37.2, 9.3, 7.2], [13, 9.3, 7.2], [9, 2.5, 5], [-44, 2.5, 5]] }, ft = { shaft_x: -53.5, shaft_y: 6.1, shaft_z: -3.3, prop_radius: 1.7, rudder_x: -57.5, prop_blades: 4, tunnel_radius: 2.08, tunnel_x_range: [-61, -48] }, ht = {
  global: Xo,
  longitudinal_controls: Zo,
  deck_halfwidth: ot,
  dwl_halfwidth: tt,
  bilge_halfwidth: et,
  keel_z_controls: nt,
  deck_z_controls: st,
  bow_slot: rt,
  deckhouse: at,
  ladder: ct,
  spuds: it,
  cranes: lt,
  pipe: dt,
  propulsion: ft
}, ut = 0.65, _t = { hull: { seed: 4127, tile_m: [16, 8], panels_per_tile: [3, 5], color_variation: 0.16, fine_color: 0.024, weld_color: -0.025, streak_color: 0.012, rough_variation: 0.14, height_m: 15e-4 }, red: { seed: 4144, tile_m: [16, 8], panels_per_tile: [3, 5], color_variation: 0.24, fine_color: 0.024, weld_color: -0.025, streak_color: 0, rough_variation: 0.14, height_m: 2e-3 }, deck: { seed: 4161, tile_m: [8, 8], panels_per_tile: [0, 0], color_variation: 0.19, fine_color: 0.024, weld_color: -0.025, streak_color: 0, rough_variation: 0.14, height_m: 9e-4 }, white: { seed: 4178, tile_m: [12, 8], panels_per_tile: [0, 0], color_variation: 0.12, fine_color: 0.024, weld_color: -0.025, streak_color: 0.012, rough_variation: 0.14, height_m: 6e-4 }, yellow: { seed: 4195, tile_m: [8, 8], panels_per_tile: [0, 0], color_variation: 0.15, fine_color: 0.024, weld_color: -0.025, streak_color: 0, rough_variation: 0.14, height_m: 8e-4 } }, pt = {
  normal_scale: ut,
  materials: _t
}, so = pt, vo = Object.keys(so.materials), Ao = (e) => so.materials[e]?.tile_m ?? [8, 8];
function bt(e) {
  let c = e >>> 0;
  return () => {
    c = c + 1831565813 >>> 0;
    let o = c;
    return o = Math.imul(o ^ o >>> 15, o | 1), o ^= o + Math.imul(o ^ o >>> 7, o | 61), ((o ^ o >>> 14) >>> 0) / 4294967296;
  };
}
const mt = (e) => e <= 31308e-7 ? e * 12.92 : 1.055 * e ** (1 / 2.4) - 0.055;
function po(e, c, o) {
  const s = new x.DataTexture(e, c, c, x.RGBAFormat, x.UnsignedByteType);
  return s.wrapS = s.wrapT = x.RepeatWrapping, s.magFilter = x.LinearFilter, s.minFilter = x.LinearMipmapLinearFilter, s.generateMipmaps = !0, s.anisotropy = 8, s.colorSpace = o ? x.SRGBColorSpace : x.NoColorSpace, s.needsUpdate = !0, s;
}
function gt(e, c, o, s, t, i = 256) {
  const a = so.materials[e];
  if (!a) return;
  const n = bt(a.seed), r = [];
  for (const [D, y] of [[1, 0.5], [2, 0.27], [4, 0.13], [9, 0.07]])
    for (let f = 0; f < 5; f++) {
      const u = 1 + Math.floor(n() * (D + 1)), J = 1 + Math.floor(n() * (D + 1)), P = n() * Math.PI * 2, v = new Float32Array(i), A = new Float32Array(i), z = new Float32Array(i), O = new Float32Array(i);
      for (let I = 0; I < i; I++) {
        const C = 2 * Math.PI * u * (I / i) + P, $ = 2 * Math.PI * J * (I / i);
        v[I] = Math.sin(C), A[I] = Math.cos(C), z[I] = Math.sin($), O[I] = Math.cos($);
      }
      r.push({ amp: y / 5, su: v, cu: A, sv: z, cv: O });
    }
  const [l, d] = a.panels_per_tile, h = new Uint8Array(i * i * 4), b = new Uint8Array(i * i * 4), m = new Uint8Array(i * i * 4), S = new Float32Array(i * i), w = new Float32Array(i * i), p = new Float32Array(i * i), g = new Float32Array(i * i);
  for (let D = 0; D < i; D++) {
    const y = D / i, f = d ? Math.exp(-((Math.sin(Math.PI * y * d) / 0.025) ** 2)) : 0;
    for (let u = 0; u < i; u++) {
      const J = u / i;
      let P = 0;
      for (const R of r) P += R.amp * (R.su[u] * R.cv[D] + R.cu[u] * R.sv[D]);
      const v = n() - 0.5, A = l ? Math.exp(-((Math.sin(Math.PI * (J * l + 0.1 * Math.floor(y * d))) / 0.025) ** 2)) : 0, z = Math.max(A, f), O = Math.sin(2 * Math.PI * (J * 23 + 0.035 * Math.sin(y * 5))) * Math.sin(Math.PI * y) ** 2, I = D * i + u;
      w[I] = P, p[I] = v, g[I] = z;
      const C = 1 + a.color_variation * P + a.fine_color * v + a.weld_color * z + a.streak_color * O;
      for (let R = 0; R < 3; R++) h[I * 4 + R] = Math.round(255 * mt(Math.min(1, Math.max(0, o[R] * C))));
      h[I * 4 + 3] = 255;
      const $ = Math.min(0.95, Math.max(0.05, t + a.rough_variation * P + 0.015 * v + 0.025 * z));
      b[I * 4] = 255, b[I * 4 + 1] = Math.round($ * 255), b[I * 4 + 2] = Math.round(s * 255), b[I * 4 + 3] = 255, S[I] = a.height_m * (0.5 * P + 0.025 * v + 0.4 * z);
    }
  }
  const T = a.tile_m[0] / i, _ = a.tile_m[1] / i;
  for (let D = 0; D < i; D++)
    for (let y = 0; y < i; y++) {
      const f = D * i + y, u = (S[D * i + (y + 1) % i] - S[D * i + (y + i - 1) % i]) / 2, J = (S[(D + 1) % i * i + y] - S[(D + i - 1) % i * i + y]) / 2;
      let P = -u / T, v = -J / _, A = 1;
      const z = Math.hypot(P, v, A);
      P /= z, v /= z, A /= z, m[f * 4] = Math.round((P * 0.5 + 0.5) * 255), m[f * 4 + 1] = Math.round((v * 0.5 + 0.5) * 255), m[f * 4 + 2] = Math.round((A * 0.5 + 0.5) * 255), m[f * 4 + 3] = 255;
    }
  c.map = po(h, i, !0);
  const M = po(b, i, !1);
  c.roughnessMap = M, c.metalnessMap = M, c.normalMap = po(m, i, !1), c.normalScale.set(so.normal_scale, so.normal_scale), c.color.setRGB(1, 1, 1), c.roughness = 1, c.metalness = 1, c.userData.surfaceTile = a.tile_m, c.needsUpdate = !0;
}
function Eo(e, c) {
  const o = e.index ? e.toNonIndexed() : e, s = o.attributes.position, t = new Float32Array(s.count * 2), i = new x.Vector3(), a = new x.Vector3(), n = new x.Vector3(), r = [[1, 2], [0, 2], [0, 1]];
  for (let l = 0; l < s.count / 3; l++) {
    i.fromBufferAttribute(s, l * 3), a.fromBufferAttribute(s, l * 3 + 1), n.fromBufferAttribute(s, l * 3 + 2);
    const d = a.clone().sub(i).cross(n.clone().sub(i)), h = [Math.abs(d.x), Math.abs(d.y), Math.abs(d.z)], b = h[0] >= h[1] && h[0] >= h[2] ? 0 : h[1] >= h[2] ? 1 : 2, [m, S] = r[b], w = c(l);
    for (let p = 0; p < 3; p++) {
      const g = [s.getX(l * 3 + p), s.getY(l * 3 + p), s.getZ(l * 3 + p)];
      t[(l * 3 + p) * 2] = g[m] / w[0], t[(l * 3 + p) * 2 + 1] = g[S] / w[1];
    }
  }
  return o.setAttribute("uv", new x.BufferAttribute(t, 2)), o !== e && e.dispose(), o;
}
const V = ht, G = Math.PI * 2, K = (e) => e * Math.PI / 180, Tt = {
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
function yt(e = 256) {
  const c = {};
  for (const [o, [s, t, i]] of Object.entries(Tt)) {
    const a = new x.Color().setRGB(s[0], s[1], s[2], x.LinearSRGBColorSpace), n = new x.MeshStandardMaterial({ name: `TJ.${o}`, color: a, metalness: t, roughness: i, side: x.DoubleSide });
    n.shadowSide = x.BackSide, (o === "warm_light" || o === "nav_red" || o === "nav_green") && (n.emissive = a.clone(), n.emissiveIntensity = 2), vo.includes(o) && gt(o, n, s, t, i, e), c[o] = n;
  }
  return c;
}
function zo(e, c, o, s, t) {
  const i = 2 * t ** 3 - 3 * t * t + 1, a = t ** 3 - 2 * t * t + t, n = -2 * t ** 3 + 3 * t * t, r = t ** 3 - t * t;
  return e.map((l, d) => i * l + a * o[d] + n * c[d] + r * s[d]);
}
function no(e, c, o) {
  const s = e.slice(1).map((r, l) => r - e[l]), t = c.slice(1).map((r, l) => (r - c[l]) / s[l]), i = [t[0]];
  for (let r = 1; r < e.length - 1; r++)
    if (t[r - 1] * t[r] <= 0) i.push(0);
    else {
      const l = 2 * s[r] + s[r - 1], d = s[r] + 2 * s[r - 1];
      i.push((l + d) / (l / t[r - 1] + d / t[r]));
    }
  i.push(t[t.length - 1]);
  let a = s.length - 1;
  for (let r = 0; r < s.length; r++) if (o <= e[r + 1]) {
    a = r;
    break;
  }
  const n = Math.max(0, Math.min(1, (o - e[a]) / s[a]));
  return zo([c[a]], [c[a + 1]], [i[a] * s[a]], [i[a + 1] * s[a]], n)[0];
}
function To(e, c = 1) {
  const o = V, s = o.longitudinal_controls, t = no(s, o.deck_halfwidth, e), i = no(s, o.dwl_halfwidth, e), a = no(s, o.bilge_halfwidth, e), n = no(s, o.keel_z_controls, e), r = no(s, o.deck_z_controls, e), l = [[e, 0, n], [e, c * a, n + 0.65], [e, c * i, 0], [e, c * t, r]], d = [[0, c * 6, 0], [0, c * 2.8, 1.8], [0, c * Math.max(0.3, 2 * (t - i)), 3], [0, c * 0.1, 3]];
  return { pts: l, tang: d };
}
function Z(e, c, o, s) {
  const i = { bottom: 0, bilge: 1, topsides: 2 }[c], { pts: a, tang: n } = To(o, 1);
  return zo(a[i], a[i + 1], n[i], n[i + 1], s);
}
const L = (e) => To(e, 1).pts[3][2], to = (e) => To(e, 1).pts[3][1];
function wt(e, c) {
  let o = 0, s = 1;
  for (let t = 0; t < 40; t++) {
    const i = (o + s) / 2;
    Z("port", "topsides", e, i)[2] < c ? o = i : s = i;
  }
  return Z("port", "topsides", e, (o + s) / 2)[1];
}
class xt {
  mats;
  constructor(c = 256) {
    this.mats = yt(c);
  }
  nodes = /* @__PURE__ */ new Map();
  /** (componentId, parent) -> group; registered as components in creation order. */
  componentGroups = [];
  groupIndex = /* @__PURE__ */ new Map();
  group(c, o) {
    const s = `${c}|${o.uuid}`;
    let t = this.groupIndex.get(s);
    return t || (t = new x.Group(), t.name = `${c}@${o.name || "root"}`, o.add(t), this.groupIndex.set(s, t), this.componentGroups.push({ cid: c, parent: o, group: t })), t;
  }
  empty(c, o, s = [0, 0, 0]) {
    const t = new x.Group();
    return t.name = c, t.position.set(...s), o.add(t), this.nodes.set(c, t), t;
  }
  node(c) {
    const o = this.nodes.get(c);
    if (!o) throw new Error(`Tianjing node ${c} missing`);
    return o;
  }
  batch(c, o, s, t) {
    return new Mt(this, c, o, s, t);
  }
  box(c, o, s, t, i, a) {
    const n = this.batch(c, o, i, a);
    return n.box(s, t), n.finish();
  }
}
const X = (e) => e instanceof x.Vector3 ? e.clone() : new x.Vector3(...e);
class Mt {
  constructor(c, o, s, t, i) {
    this.kit = c, this.cid = o, this.name = s, this.material = t, this.parent = i;
  }
  v = [];
  f = [];
  /** Append geometry; closed shells are re-oriented outward (signed volume), as in tj_common.Batch.add. */
  add(c, o) {
    const s = (r) => r.map((l) => Math.round(l * 1e7)).join(","), t = c.map(s), i = /* @__PURE__ */ new Map();
    for (const r of o)
      for (let l = 0; l < r.length; l++) {
        const d = t[r[l]], h = t[r[(l + 1) % r.length]];
        if (d !== h) {
          const b = d < h ? `${d}|${h}` : `${h}|${d}`;
          i.set(b, (i.get(b) ?? 0) + 1);
        }
      }
    let a = o;
    if (i.size && [...i.values()].every((r) => r === 2)) {
      const r = c[0];
      let l = 0;
      for (const d of o) {
        const h = [c[d[0]][0] - r[0], c[d[0]][1] - r[1], c[d[0]][2] - r[2]];
        for (let b = 1; b < d.length - 1; b++) {
          const m = [c[d[b]][0] - r[0], c[d[b]][1] - r[1], c[d[b]][2] - r[2]], S = [c[d[b + 1]][0] - r[0], c[d[b + 1]][1] - r[1], c[d[b + 1]][2] - r[2]];
          l += (h[0] * (m[1] * S[2] - m[2] * S[1]) + h[1] * (m[2] * S[0] - m[0] * S[2]) + h[2] * (m[0] * S[1] - m[1] * S[0])) / 6;
        }
      }
      l < 0 && (a = o.map((d) => [...d].reverse()));
    }
    const n = this.v.length;
    this.v.push(...c);
    for (const r of a) this.f.push(r.map((l) => l + n));
  }
  box(c, o) {
    const s = [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]];
    this.add(
      s.map((t) => [c[0] + t[0] * o[0] / 2, c[1] + t[1] * o[1] / 2, c[2] + t[2] * o[2] / 2]),
      [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]
    );
  }
  beam(c, o, s, t = 12, i) {
    const a = X(c), n = X(o), r = n.clone().sub(a).normalize(), l = Math.abs(r.z) < 0.9 ? new x.Vector3(0, 0, 1) : new x.Vector3(1, 0, 0), d = r.clone().cross(l).normalize(), h = r.clone().cross(d), b = i ?? s, m = [];
    for (const [w, p] of [[a, s], [n, b]])
      for (let g = 0; g < t; g++) {
        const T = g * G / t;
        m.push(w.clone().addScaledVector(d, p * Math.cos(T)).addScaledVector(h, p * Math.sin(T)).toArray());
      }
    const S = [[...Array(t).keys()].reverse(), [...Array(t).keys()].map((w) => w + t)];
    for (let w = 0; w < t; w++) S.push([w, (w + 1) % t, (w + 1) % t + t, w + t]);
    this.add(m, S);
  }
  tube(c, o, s, t, i = 32) {
    const a = i, n = X(c), r = X(o), l = r.clone().sub(n).normalize(), d = Math.abs(l.z) < 0.9 ? new x.Vector3(0, 0, 1) : new x.Vector3(1, 0, 0), h = l.clone().cross(d).normalize(), b = l.clone().cross(h), m = [];
    for (const [w, p] of [[n, s], [r, s], [n, t], [r, t]])
      for (let g = 0; g < a; g++) {
        const T = g * G / a;
        m.push(w.clone().addScaledVector(h, p * Math.cos(T)).addScaledVector(b, p * Math.sin(T)).toArray());
      }
    const S = [];
    for (let w = 0; w < a; w++) {
      const p = (w + 1) % a;
      S.push([w, p, a + p, a + w], [2 * a + p, 2 * a + w, 3 * a + w, 3 * a + p], [p, w, 2 * a + w, 2 * a + p], [a + w, a + p, 3 * a + p, 3 * a + w]);
    }
    this.add(m, S);
  }
  polygon(c, o, s) {
    const t = c.length, i = [];
    for (const n of [o, s]) for (const [r, l] of c) i.push([r, l, n]);
    const a = [[...Array(t).keys()].reverse(), [...Array(t).keys()].map((n) => n + t)];
    for (let n = 0; n < t; n++) a.push([n, (n + 1) % t, (n + 1) % t + t, n + t]);
    this.add(i, a);
  }
  sphere(c, o, s = 24, t) {
    const i = t ?? Math.max(4, Math.floor(s / 2)), a = [[c[0], c[1], c[2] + o[2]]];
    for (let l = 1; l < i; l++) {
      const d = Math.PI * l / i;
      for (let h = 0; h < s; h++) {
        const b = G * h / s;
        a.push([c[0] + o[0] * Math.sin(d) * Math.cos(b), c[1] + o[1] * Math.sin(d) * Math.sin(b), c[2] + o[2] * Math.cos(d)]);
      }
    }
    const n = a.length;
    a.push([c[0], c[1], c[2] - o[2]]);
    const r = [];
    for (let l = 0; l < s; l++) r.push([0, 1 + l, 1 + (l + 1) % s]);
    for (let l = 0; l < i - 2; l++) for (let d = 0; d < s; d++) r.push([1 + l * s + d, 1 + (l + 1) * s + d, 1 + (l + 1) * s + (d + 1) % s, 1 + l * s + (d + 1) % s]);
    for (let l = 0; l < s; l++) r.push([n, 1 + (i - 2) * s + (l + 1) % s, 1 + (i - 2) * s + l]);
    this.add(a, r);
  }
  rail(c, o = 1.05, s = 2.2, t = 0.035) {
    for (let i = 0; i < c.length - 1; i++) {
      const a = X(c[i]), n = X(c[i + 1]), r = Math.max(1, Math.ceil(n.distanceTo(a) / s));
      for (let l = 0; l <= r; l++) {
        const d = a.clone().lerp(n, l / r);
        this.beam(d, d.clone().add(new x.Vector3(0, 0, o)), t, 6);
      }
      for (const l of [o * 0.5, o]) this.beam(a.clone().add(new x.Vector3(0, 0, l)), n.clone().add(new x.Vector3(0, 0, l)), t, 6);
    }
  }
  /** Build the mesh (flat or smooth shading) and attach it to the component group under `parent` (or to `target`). */
  finish(c = !1, o) {
    if (!this.v.length) return null;
    const s = this.f.filter((d) => new Set(d).size >= 3), t = [];
    for (const d of this.v) t.push(d[0], d[1], d[2]);
    const { geometry: i } = ko({ v: t, f: s, m: s.map(() => 0) }, (d, h, b) => [d, h, b]), a = c ? St(this.v, s) : i;
    c && i.dispose();
    const n = vo.includes(this.material) ? Eo(a, () => Ao(this.material)) : a;
    n.computeBoundingSphere();
    const r = this.kit.mats[this.material] ?? this.kit.mats.steel, l = new x.Mesh(n, r);
    return l.name = `${this.cid}::${this.name}`, l.castShadow = !0, l.receiveShadow = !0, (o ?? this.kit.group(this.cid, this.parent)).add(l), l;
  }
}
function St(e, c) {
  const o = new Float64Array(e.length * 3), s = [];
  for (const n of c) {
    let r = 0, l = 0, d = 0;
    for (let b = 0; b < n.length; b++) {
      const m = e[n[b]], S = e[n[(b + 1) % n.length]];
      r += (m[1] - S[1]) * (m[2] + S[2]), l += (m[2] - S[2]) * (m[0] + S[0]), d += (m[0] - S[0]) * (m[1] + S[1]);
    }
    const h = Math.hypot(r, l, d);
    if (!(h < 1e-12)) {
      r /= h, l /= h, d /= h;
      for (let b = 0; b < n.length; b++) {
        const m = e[n[b]], S = e[n[(b + n.length - 1) % n.length]], w = e[n[(b + 1) % n.length]], p = [S[0] - m[0], S[1] - m[1], S[2] - m[2]], g = [w[0] - m[0], w[1] - m[1], w[2] - m[2]], T = Math.hypot(p[0], p[1], p[2]), _ = Math.hypot(g[0], g[1], g[2]);
        if (T < 1e-12 || _ < 1e-12) continue;
        const M = Math.acos(Math.max(-1, Math.min(1, (p[0] * g[0] + p[1] * g[1] + p[2] * g[2]) / (T * _))));
        o[n[b] * 3] += r * M, o[n[b] * 3 + 1] += l * M, o[n[b] * 3 + 2] += d * M;
      }
      for (let b = 1; b + 1 < n.length; b++) s.push(n[0], n[b], n[b + 1]);
    }
  }
  const t = new Float32Array(e.length * 3), i = new Float32Array(e.length * 3);
  for (let n = 0; n < e.length; n++) {
    t.set(e[n], n * 3);
    const r = Math.hypot(o[n * 3], o[n * 3 + 1], o[n * 3 + 2]) || 1;
    i[n * 3] = o[n * 3] / r, i[n * 3 + 1] = o[n * 3 + 1] / r, i[n * 3 + 2] = o[n * 3 + 2] / r;
  }
  const a = new x.BufferGeometry();
  return a.setAttribute("position", new x.BufferAttribute(t, 3)), a.setAttribute("normal", new x.BufferAttribute(i, 3)), a.setIndex(s), a;
}
function eo(e, c = 1.5) {
  const o = e.map((t) => new x.Vector3(...t)), s = [o[0]];
  for (let t = 0; t < o.length - 2; t++) {
    const i = o[t], a = o[t + 1], n = o[t + 2], r = a.clone().sub(i).normalize(), l = n.clone().sub(a).normalize(), d = Math.acos(Math.max(-1, Math.min(1, r.dot(l))));
    if (d < 0.01) {
      s.push(a);
      continue;
    }
    const h = Math.min(c * Math.tan(d / 2), a.distanceTo(i) * 0.42, n.distanceTo(a) * 0.42), b = h / Math.tan(d / 2), m = a.clone().addScaledVector(r, -h), S = r.clone().cross(l).normalize(), w = m.clone().add(S.clone().cross(r).multiplyScalar(b)), p = m.clone().sub(w), g = Math.max(3, Math.ceil(d / 0.08));
    for (let T = 0; T <= g; T++)
      s.push(w.clone().add(p.clone().applyQuaternion(new x.Quaternion().setFromAxisAngle(S, d * T / g))));
  }
  return s.push(o[o.length - 1]), s;
}
function oo(e, c, o, s, t = 24) {
  const i = c.map(X), a = i.map((w, p) => i[Math.min(p + 1, i.length - 1)].clone().sub(i[Math.max(0, p - 1)]).normalize());
  let n = a[0], r = n.clone().cross(Math.abs(n.z) < 0.85 ? new x.Vector3(0, 0, 1) : new x.Vector3(1, 0, 0)).normalize();
  const l = [];
  let d = n;
  for (n of a)
    r = r.clone().applyQuaternion(new x.Quaternion().setFromUnitVectors(d, n)), r = r.sub(n.clone().multiplyScalar(r.dot(n))).normalize(), l.push([r.clone(), n.clone().cross(r)]), d = n;
  const h = s === void 0 ? [o] : [o, o - s], b = [];
  for (const w of h)
    i.forEach((p, g) => {
      const [T, _] = l[g];
      for (let M = 0; M < t; M++) {
        const D = M * G / t;
        b.push(p.clone().addScaledVector(T, w * Math.cos(D)).addScaledVector(_, w * Math.sin(D)).toArray());
      }
    });
  const m = [], S = i.length * t;
  if (h.forEach((w, p) => {
    for (let g = 0; g < i.length - 1; g++)
      for (let T = 0; T < t; T++) {
        const _ = [p * S + g * t + T, p * S + g * t + (T + 1) % t, p * S + (g + 1) * t + (T + 1) % t, p * S + (g + 1) * t + T];
        m.push(p === 0 ? _ : _.reverse());
      }
  }), s === void 0)
    m.push([...Array(t).keys()].reverse(), [...Array(t).keys()].map((w) => (i.length - 1) * t + w));
  else
    for (let w = 0; w < t; w++) {
      const p = (w + 1) % t, g = S - t;
      m.push([p, w, S + w, S + p], [g + w, g + p, S + g + p, S + g + w]);
    }
  e.add(b, m);
}
function bo(e, c, o, s = 0.78, t = 0.55, i = !0) {
  const a = new x.Vector3(...c), n = new x.Vector3(...o).normalize();
  if (e.tube(a.clone().addScaledVector(n, -0.095), a.clone().addScaledVector(n, 0.095), s, t), i) {
    const r = n.clone().cross(Math.abs(n.z) < 0.85 ? new x.Vector3(0, 0, 1) : new x.Vector3(1, 0, 0)).normalize(), l = n.clone().cross(r);
    for (let d = 0; d < 12; d++) {
      const h = a.clone().addScaledVector(r, s * 0.85 * Math.cos(d * G / 12)).addScaledVector(l, s * 0.85 * Math.sin(d * G / 12));
      e.beam(h.clone().addScaledVector(n, -0.14), h.clone().addScaledVector(n, 0.14), 0.04, 6);
    }
  }
}
function mo(e, c, o, s, t = 0.95) {
  const i = new x.Vector3(...o), a = new x.Vector3(...s), n = new x.Vector3(a.x - i.x, a.y - i.y, 0), r = new x.Vector3(-n.y, n.x, 0).normalize();
  n.normalize();
  const l = Math.max(2, Math.ceil(Math.abs(a.z - i.z) / 0.23));
  for (const d of [-1, 1]) {
    const h = i.clone().addScaledVector(r, d * t / 2), b = a.clone().addScaledVector(r, d * t / 2);
    e.beam(h, b, 0.07, 4), c.rail([h, b], 1, 1.7, 0.028);
  }
  for (let d = 0; d <= l; d++) {
    const h = i.clone().lerp(a, d / l), b = [];
    for (const m of [0, 0.045])
      for (const [S, w] of [[-1, -1], [1, -1], [1, 1], [-1, 1]])
        b.push(h.clone().addScaledVector(r, S * t / 2).addScaledVector(n, w * 0.13).add(new x.Vector3(0, 0, m)).toArray());
    e.add(b, [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]);
  }
}
function yo(e, c, o, s, t, i = 0.6) {
  for (const a of [-i / 2, i / 2]) e.beam([c, o + a, s], [c, o + a, t], 0.035, 6);
  for (let a = 0; a <= Math.floor((t - s) / 0.3); a++) e.beam([c, o - i / 2, s + a * 0.3], [c, o + i / 2, s + a * 0.3], 0.025, 6);
}
const Io = ["bottom", "bilge", "topsides"], Jo = [12, 16, 12];
function Jt(e) {
  const c = [];
  return Io.forEach((s, t) => {
    for (let i = 0; i < Jo[t]; i++) c.push(Z("port", s, e, i / Jo[t]));
  }), c.push(Z("port", "topsides", e, 1)), [...c.map((s) => [s[0], -s[1], s[2]]).slice(1).reverse(), ...c];
}
function Dt() {
  const o = [.../* @__PURE__ */ new Set([...V.longitudinal_controls, 38.5, -48])].sort((a, n) => a - n), s = (a, n, r) => {
    const l = a + (n - a) * r;
    let d = 0;
    for (const h of Io)
      for (const b of [0, 0.25, 0.5, 0.75, 1]) {
        const m = new x.Vector3(...Z("port", h, l, b)), S = new x.Vector3(...Z("port", h, a, b)), w = new x.Vector3(...Z("port", h, n, b));
        d = Math.max(d, m.distanceTo(S.lerp(w, r)));
      }
    return d;
  }, t = (a, n) => {
    if ((Math.max(s(a, n, 0.25), s(a, n, 0.5), s(a, n, 0.75)) > 0.018 || n - a > 3) && n - a > 0.06) {
      const l = (a + n) / 2;
      return [...t(a, l).slice(0, -1), ...t(l, n)];
    }
    return [a, n];
  }, i = [];
  for (let a = 0; a < o.length - 1; a++) i.push(...t(o[a], o[a + 1]).slice(0, -1));
  return i.push(o[o.length - 1]), i;
}
function Pt() {
  const e = Dt(), c = e.map(Jt), o = c[0].length, s = [], t = (n, r, l) => s.push(...n, ...r, ...l);
  for (let n = 0; n < e.length - 1; n++)
    for (let r = 0; r < o; r++) {
      const l = c[n][r], d = c[n][(r + 1) % o], h = c[n + 1][(r + 1) % o], b = c[n + 1][r];
      t(l, d, h), t(l, h, b);
    }
  for (const [n, r] of [[c[0], !0], [c[c.length - 1], !1]]) {
    const l = n.map((h) => new x.Vector2(h[1], h[2])), d = x.ShapeUtils.triangulateShape(l, []);
    for (const [h, b, m] of d) r ? t(n[h], n[m], n[b]) : t(n[h], n[b], n[m]);
  }
  const i = new x.BufferGeometry();
  i.setAttribute("position", new x.Float32BufferAttribute(s, 3));
  let a = 0;
  for (let n = 0; n < s.length; n += 9)
    a += (s[n] * (s[n + 4] * s[n + 8] - s[n + 5] * s[n + 7]) - s[n + 1] * (s[n + 3] * s[n + 8] - s[n + 5] * s[n + 6]) + s[n + 2] * (s[n + 3] * s[n + 7] - s[n + 4] * s[n + 6])) / 6;
  if (a < 0) {
    const n = i.getAttribute("position");
    for (let r = 0; r < n.count; r += 3) {
      const l = n.getX(r + 1), d = n.getY(r + 1), h = n.getZ(r + 1);
      n.setXYZ(r + 1, n.getX(r + 2), n.getY(r + 2), n.getZ(r + 2)), n.setXYZ(r + 2, l, d, h);
    }
  }
  return i.computeVertexNormals(), i;
}
function go(e, c, o, s) {
  const t = new x.Vector3(...e), i = new x.Vector3(...c), a = i.clone().sub(t), n = new x.CylinderGeometry(o, o, a.length(), s);
  n.applyQuaternion(new x.Quaternion().setFromUnitVectors(new x.Vector3(0, 1, 0), a.normalize()));
  const r = t.add(i).multiplyScalar(0.5);
  return n.translate(r.x, r.y, r.z), n;
}
function Do(e, c) {
  const o = new x.BoxGeometry(...c);
  return o.translate(...e), o;
}
function Rt(e, c) {
  const o = [], s = [], t = (a, n, r, l) => a.push(...n, ...r, ...l), i = (a, n) => {
    const r = (c - a[2]) / (n[2] - a[2]);
    return [a[0] + (n[0] - a[0]) * r, a[1] + (n[1] - a[1]) * r, c];
  };
  for (let a = 0; a < e.length; a += 9) {
    const n = [0, 1, 2].map((g) => [e[a + 3 * g], e[a + 3 * g + 1], e[a + 3 * g + 2]]), r = n.map((g) => g[2] >= c ? 1 : -1);
    if (r[0] === r[1] && r[1] === r[2]) {
      t(r[0] > 0 ? o : s, n[0], n[1], n[2]);
      continue;
    }
    let l = 0;
    r[1] !== r[0] && r[1] !== r[2] ? l = 1 : r[2] !== r[0] && r[2] !== r[1] && (l = 2);
    const d = n[l], h = n[(l + 1) % 3], b = n[(l + 2) % 3], m = i(d, h), S = i(d, b), w = r[l] > 0 ? o : s, p = r[l] > 0 ? s : o;
    t(w, d, m, S), t(p, m, h, b), t(p, m, b, S);
  }
  return { above: o, below: s };
}
function vt(e, c) {
  const o = new Vo();
  o.attributes = ["position", "normal"], o.useGroups = !1;
  let s = new Mo(Pt());
  s.updateMatrixWorld();
  const t = (f) => {
    const u = new Mo(f);
    u.updateMatrixWorld(), s = o.evaluate(s, u, Bo);
  }, i = V.bow_slot, a = i.x_range[0];
  t(Do([(a + 65) / 2, 0, 4], [65 - a, 2 * i.half_width, 26]));
  const [n, , r] = V.ladder.trunnion;
  t(go([n, -3.55, r], [n, 3.55, r], 0.48, 48));
  const l = V.spuds, d = l.radius + 0.32;
  for (const f of [l.port_y, l.starboard_y]) {
    const u = f > 0 ? l.teaching_stroke[1] : 0, J = l.reference_x;
    t(u ? Do([J + u / 2, f, 0], [u + 2 * d, 2 * d, 30]) : go([J, f, -15], [J, f, 15], d, 32));
  }
  const h = V.propulsion;
  for (const f of [-1, 1])
    t(go([h.tunnel_x_range[0], f * h.shaft_y, h.shaft_z], [h.tunnel_x_range[1], f * h.shaft_y, h.shaft_z], h.tunnel_radius, 48));
  const b = s.geometry.index ? s.geometry.toNonIndexed() : s.geometry, { above: m, below: S } = Rt(b.getAttribute("position").array, V.global.paint_boundary_z), w = [], p = [];
  for (let f = 0; f < m.length; f += 9) {
    const u = new x.Vector3(m[f], m[f + 1], m[f + 2]), J = new x.Vector3(m[f + 3], m[f + 4], m[f + 5]), P = new x.Vector3(m[f + 6], m[f + 7], m[f + 8]), v = J.clone().sub(u).cross(P.clone().sub(u)).normalize(), A = (u.z + J.z + P.z) / 3;
    (v.z > 0.8 && A > 2.9 ? p : w).push(...m.slice(f, f + 9));
  }
  const g = new x.BufferGeometry(), T = new Float32Array(w.length + S.length + p.length);
  T.set(w, 0), T.set(S, w.length), T.set(p, w.length + S.length), g.setAttribute("position", new x.BufferAttribute(T, 3)), g.addGroup(0, w.length / 3, 0), g.addGroup(w.length / 3, S.length / 3, 1), g.addGroup((w.length + S.length) / 3, p.length / 3, 2);
  const _ = Yo(g, K(32)), M = ["hull", "red", "deck"], D = Eo(_, (f) => {
    const u = f * 3, J = _.groups.find((P) => u >= P.start && u < P.start + P.count);
    return Ao(M[J?.materialIndex ?? 0]);
  });
  D.computeBoundingBox(), D.computeBoundingSphere();
  const y = new x.Mesh(D, [e.mats.hull, e.mats.red, e.mats.deck]);
  return y.name = "TJ-HULL-001::shell", y.castShadow = !0, y.receiveShadow = !0, e.group("TJ-HULL-001", c).add(y), y;
}
function j(e, c, o, s = 1.5) {
  return [[e, -o], [c - s, -o], [c, -o + s], [c, o - s], [c - s, o], [e, o]];
}
function At(e, c) {
  const o = V.deckhouse, [s, t] = o.x_range, i = o.halfwidth_lower, a = o.floor_z, n = e.batch("TJ-SUP-001", "accommodation", "white", c);
  n.polygon(j(s, t, i), o.lower_z, a[a.length - 1]);
  for (const R of a.slice(1)) n.polygon(j(s - 0.35, t + 0.2, i + 0.3), R - 0.15, R + 0.12);
  n.finish();
  const r = e.batch("TJ-SUP-001", "side_windows", "glass", c), l = e.batch("TJ-SUP-001", "window_frames", "silver", c), d = a.slice(1, -1).map((R, E) => R + (a[E + 2] - R) * 0.47);
  for (const R of [-1, 1])
    for (const E of d)
      for (const N of [18.7, 22, 25.3, 28.6, 31.6])
        l.box([N, R * (i + 0.015), E], [0.87, 0.055, 1.12]), r.box([N, R * (i + 0.051), E], [0.66, 0.035, 0.91]);
  for (const R of d)
    for (const E of [-5.6, -2.8, 0, 2.8, 5.6])
      l.box([t + 0.025, E, R], [0.06, 0.85, 1.08]), r.box([t + 0.062, E, R], [0.03, 0.65, 0.88]);
  r.finish(), l.finish();
  const h = e.batch("TJ-SUP-002", "bridge_body", "white", c), b = o.halfwidth_bridge, m = a[a.length - 1], S = o.bridge_top_z, w = j(s - 0.55, t + 0.2, b - 1, 2.4), p = j(s - 0.8, t + 1, b, 2.4), g = w.length, T = [...w.map(([R, E]) => [R, E, m]), ...p.map(([R, E]) => [R, E, S])], _ = [[...Array(g).keys()].reverse(), [...Array(g).keys()].map((R) => R + g)];
  for (let R = 0; R < g; R++) _.push([R, (R + 1) % g, (R + 1) % g + g, R + g]);
  h.add(T, _), h.polygon(j(s - 1.2, t + 1.8, b + 0.55, 2.7), m - 0.2, m + 0.08), h.finish();
  const M = e.batch("TJ-SUP-002", "bridge_glazing", "glass", c), D = e.batch("TJ-SUP-002", "mullions", "white", c);
  for (let R = 0; R < g; R++) {
    const E = (R + 1) % g, N = new x.Vector3(w[R][0], w[R][1], m), q = new x.Vector3(w[E][0], w[E][1], m), W = new x.Vector3(p[R][0], p[R][1], S), B = new x.Vector3(p[E][0], p[E][1], S), F = B.clone().sub(W), ho = new x.Vector3(F.y, -F.x, 0).normalize().multiplyScalar(0.03), uo = Math.max(1, Math.floor(F.length() / 1.35));
    for (let ao = 0; ao < uo; ao++) {
      const wo = (ao + 0.08) / uo, xo = (ao + 0.92) / uo, co = [[wo, 0.31], [xo, 0.31], [xo, 0.91], [wo, 0.91]].map(([k, _o]) => N.clone().lerp(q, k).lerp(W.clone().lerp(B, k), _o).add(ho));
      if (M.add(co.map((k) => k.toArray()), [[0, 1, 2, 3]]), R === 1 || R === 2 || R === 3) {
        const k = co[0].clone().lerp(co[1], 0.3), _o = k.clone().lerp(co[3], 0.62);
        D.beam(k.clone().add(ho), _o.clone().add(ho), 0.017, 5);
      }
    }
  }
  M.finish(), D.finish();
  const y = e.batch("TJ-SUP-002", "orange_fascia", "orange", c);
  y.polygon(j(s - 1, t + 1.35, b + 0.25, 2.4), S, S + 0.5), y.finish();
  const f = e.batch("TJ-SUP-002", "roof_deck", "white", c);
  f.polygon(j(s - 0.8, t + 1.1, b, 2.4), S + 0.5, o.roof_z + 0.14), f.finish();
  const u = e.batch("TJ-DETAIL-001", "bridge_and_service_rails", "white", c);
  for (const R of [6.25, 9.25, 12.25, 15.3]) u.rail([[s - 0.5, -i - 0.25, R], [s - 0.5, i + 0.25, R]], 1.05, 2);
  const J = j(s - 1.2, t + 1.8, b + 0.55, 2.7);
  u.rail([...J.map(([R, E]) => [R, E, m + 0.1]), [s - 1.2, -b - 0.55, m + 0.1]]);
  const P = j(s - 0.7, t + 0.8, b - 0.2, 2.2);
  u.rail([...P.map(([R, E]) => [R, E, o.roof_z + 0.15]), [s - 0.7, -b + 0.2, o.roof_z + 0.15]]), u.finish();
  const v = e.batch("TJ-SUP-002", "wing_supports", "white", c);
  for (const R of [-1, 1]) for (const E of [18, 27, 32]) v.beam([E, R * 7.9, 12.4], [E, R * 10.1, 15.1], 0.22, 4);
  v.finish();
  const A = e.batch("TJ-SUP-003", "mast", "white", c), z = o.roof_z + 0.15, O = 24;
  A.beam([O, 0, z], [O, 0, z + 9.2], 0.28, 24, 0.11);
  for (const R of [2.5, 5, 7.1])
    A.box([O, 0, z + R], [1.45, 1.8, 0.14]), A.rail([[O - 0.6, -0.8, z + R], [O + 0.6, -0.8, z + R], [O + 0.6, 0.8, z + R], [O - 0.6, 0.8, z + R]], 0.65, 1), A.beam([O, -3, z + R + 0.5], [O, 3, z + R + 0.5], 0.075, 8);
  for (const R of [-6, 6])
    A.beam([23, R, z], [23, R, z + 1.4], 0.12, 12), A.sphere([23, R, z + 1.9], [0.58, 0.58, 0.68]);
  A.finish();
  const I = e.batch("TJ-SUP-003", "navigation_fixtures", "steel", c);
  for (const R of [-5, 5]) I.box([29, R, z + 0.8], [2.2, 0.14, 0.18]);
  I.beam([O, 0, z + 9], [O, 0, z + 12], 0.03, 6), I.finish();
  for (const R of [10.4, -10.4])
    e.box("TJ-SUP-003", R > 0 ? "navigation_nav_red" : "navigation_nav_green", [30, R, m + 1.1], [0.25, 0.2, 0.23], R > 0 ? "nav_red" : "nav_green", c);
  const C = e.batch("TJ-UTIL-001", "ventilation_casings", "hull", c);
  for (const R of [-6.2, 6.2]) {
    const E = [[-5.9, -1.95, 3.2], [0.3, -1.95, 3.2], [0.3, 1.95, 3.2], [-5.9, 1.95, 3.2], [-5.9, -1.95, 11], [0.3, -1.95, 10.2], [0.3, 1.95, 10.2], [-5.9, 1.95, 11]].map(([N, q, W]) => [N, R + q, W]);
    C.add(E, [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]);
  }
  C.finish();
  const $ = e.batch("TJ-UTIL-001", "vent_louvres", "black", c);
  for (const R of [-6.2, 6.2]) for (let E = 0; E < 8; E++) $.box([0.32, R, 4.4 + E * 0.25], [0.04, 3.1, 0.12]);
  $.finish();
}
function Et(e, c, o) {
  let s = e.batch("TJ-DREDGE-004", "drive_casing", "hull", c);
  s.beam([o - 3.1, 0, 0.25], [o - 0.2, 0, 0.25], 0.78, 32, 0.65), s.box([o - 2.1, 0, 0.72], [2.6, 1.7, 0.55]), s.finish(), s = e.batch("TJ-DREDGE-004", "drive_hardware", "silver", c), s.tube([o - 0.2, 0, 0], [o + 0.18, 0, 0], 0.78, 0.32);
  for (let a = 0; a < 12; a++) {
    const n = G * a / 12, r = 0.64 * Math.cos(n), l = 0.64 * Math.sin(n);
    s.beam([o - 0.25, r, l], [o + 0.22, r, l], 0.055, 6);
  }
  s.finish();
  const t = e.batch("TJ-DREDGE-004", "open_suction_intake", "steel", c);
  oo(t, eo([[o - 4, 0, 0], [o - 2, 0, -1.15], [o - 0.5, 0, -1.15]], 0.9), 0.63, 0.07), t.finish(!0);
  const i = e.batch("TJ-DREDGE-004", "drive_fasteners", "silver", c);
  for (const a of [o - 3.05, o - 1.25])
    for (let n = 0; n < 12; n++) {
      const r = G * n / 12, l = 0.72 * Math.cos(r), d = 0.25 + 0.72 * Math.sin(r);
      i.beam([a - 0.055, l, d], [a + 0.055, l, d], 0.046, 6);
    }
  for (const a of [o - 3.25, o - 2.5, o - 1.75, o - 1]) for (const n of [-0.74, 0.74]) i.beam([a, n, 0.98], [a, n, 1.07], 0.035, 6);
  i.finish();
}
function zt(e, c) {
  const o = V.ladder, s = o.cutter_radius, t = o.cutter_length, i = e.batch("TJ-DREDGE-002", "hub", "steel", c);
  i.beam([-0.12, 0, 0], [0.3, 0, 0], 0.28, 32), i.tube([0.24, 0, 0], [0.48, 0, 0], 0.58, 0.26), i.beam([0.25, 0, 0], [t - 0.1, 0, 0], 0.4, 32, 0.22), i.tube([t - 0.17, 0, 0], [t + 0.05, 0, 0], 0.48, 0.18), i.finish(!0);
  const a = e.batch("TJ-DREDGE-002", "six_helical_arms", "steel", c), n = e.batch("TJ-DREDGE-003", "replaceable_teeth", "silver", c), r = e.batch("TJ-DREDGE-003", "tooth_seats", "orange", c), l = 36, d = 0.22 + 0.065 + Math.hypot(0.13, 0.1);
  for (let h = 0; h < 6; h++) {
    const b = (p) => {
      const g = G * h / 6 + 0.55 * p, T = (0.44 + 0.71 * Math.sin(Math.PI * p)) * s / 1.5;
      return new x.Vector3(d + (t - d) * p, T * Math.cos(g), T * Math.sin(g));
    }, m = (p) => b(Math.min(1, p + 1e-3)).sub(b(Math.max(0, p - 1e-3))).normalize(), S = [];
    for (let p = 0; p <= l; p++) {
      const g = p / l, T = b(g), _ = G * h / 6 + 0.55 * g;
      let M = new x.Vector3(0, Math.cos(_), Math.sin(_));
      const D = m(g), y = D.clone().cross(M).normalize();
      M = y.clone().cross(D).normalize();
      for (const [f, u] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) S.push(T.clone().addScaledVector(y, f * 0.13).addScaledVector(M, u * 0.1).toArray());
    }
    const w = [[3, 2, 1, 0], [0, 1, 2, 3].map((p) => l * 4 + p)];
    for (let p = 0; p < l; p++) for (let g = 0; g < 4; g++) w.push([p * 4 + g, p * 4 + (g + 1) % 4, (p + 1) * 4 + (g + 1) % 4, (p + 1) * 4 + g]);
    a.add(S, w), [0.13, 0.28, 0.44, 0.6, 0.76, 0.89].forEach((p, g) => {
      const T = b(p), _ = G * h / 6 + 0.55 * p, M = new x.Vector3(0, Math.cos(_), Math.sin(_)), D = m(p), y = D.clone().cross(M).normalize(), f = M.clone().multiplyScalar(0.91).add(D.clone().multiplyScalar(0.4)).normalize(), u = T.clone().addScaledVector(M, 0.1), J = g === 0 || g === 5 ? 0.3 : 0.4, P = [];
      for (const A of [0, 0.13]) for (const [z, O] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) P.push(u.clone().addScaledVector(y, z * 0.14).addScaledVector(D, O * 0.12).addScaledVector(M, A).toArray());
      r.add(P, [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]);
      const v = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([A, z]) => u.clone().addScaledVector(M, 0.1).addScaledVector(y, A * 0.085).addScaledVector(D, z * 0.09).toArray());
      for (const A of [-1, 1]) v.push(u.clone().addScaledVector(f, J).addScaledVector(y, A * 0.035).toArray());
      n.add(v, [[0, 3, 2, 1], [0, 1, 5, 4], [3, 4, 5, 2], [0, 4, 3], [1, 2, 5]]);
    });
  }
  a.finish(), r.finish(), n.finish();
}
function It(e, c, o) {
  const s = V.ladder, t = s.length, i = s.halfwidth, a = s.beam_depth / 2, n = e.empty("TJ_DREDGE_MOUNT", c), { joint: r, content: l } = H("TJ_LADDER", n, s.trunnion);
  e.nodes.set("TJ_LADDER", r), r.rotation.x = -K(s.reference_pitch_deg);
  let d = e.batch("TJ-DREDGE-001", "longitudinal_beams", "yellow", l);
  for (const f of [-i, i]) {
    for (const u of [-a, a]) d.box([t / 2, f, u], [t, 0.32, 0.24]);
    for (let u = 0; u < Math.floor(t); u += 4) {
      const J = Math.min(t, u + 4);
      d.beam([u, f, -a], [J, f, a], 0.13, 4), d.beam([u, f, a], [J, f, -a], 0.095, 4), d.box([u, f, 0], [0.25, 0.35, 2 * a]);
    }
  }
  for (let f = 0; f < Math.floor(t); f += 4)
    if (f < t - 4) d.box([f, 0, -a], [0.35, 2 * i, 0.25]);
    else for (const u of [-1, 1]) d.box([f, u * (i + 0.85) / 2, -a], [0.35, i - 0.85, 0.25]);
  for (const f of [-a, a]) d.box([0.2, 0, f], [0.55, 2 * i + 1, 0.25]);
  d.finish(), d = e.batch("TJ-DREDGE-001", "heel_pin", "steel", l);
  for (const f of [-1, 1]) d.beam([0, f * (i - 0.2), 0], [0, f * (i + 0.8), 0], 0.39, 32);
  d.finish(!0), d = e.batch("TJ-DREDGE-005", "trunnion_bearings", "yellow", o);
  const [h, , b] = s.trunnion;
  for (const f of [-1, 1]) {
    const u = f * (i + 0.85);
    d.tube([h, u - 0.26, b], [h, u + 0.26, b], 0.82, 0.43), d.box([h, u, b - 0.65], [2, 0.7, 0.5]), d.box([h, u, b - 1.2], [2.2, 1, 0.3]);
    for (const J of [-0.65, 0.65]) d.beam([h + J, u, b - 1.2], [h + J, u, b - 0.48], 0.1, 6);
  }
  d.finish(), d = e.batch("TJ-PIPE-001", "ladder_suction", "steel", l), d.tube([0.2, 0, 0], [t - 4, 0, 0], 0.63, 0.54, 32);
  for (let f = 2; f < Math.floor(t) - 4; f += 4) d.tube([f - 0.09, 0, 0], [f + 0.09, 0, 0], 0.8, 0.55);
  d.finish(!0);
  const m = e.batch("TJ-PIPE-001", "spherical_union_cover", "silver", l);
  m.sphere([0, 0, 0], [0.76, 0.76, 0.76], 40), m.finish(!0);
  const S = e.batch("TJ-PIPE-002", "fixed_suction_collar", "silver", o), [w, p, g] = s.trunnion;
  S.tube([w - 1, p, g], [w - 0.4, p, g], 0.69, 0.54), S.finish(!0);
  const T = e.batch("TJ-DREDGE-005", "hydraulic_bulkhead_fitting", "silver", o);
  T.beam([40, -3.12, 4.6], [40, -2.6, 4.6], 0.085, 16), T.box([40, -3.1, 4.6], [0.3, 0.12, 0.3]), T.finish(), Et(e, l, t);
  const { joint: _, content: M } = H("TJ_CUTTER", l, [t, 0, 0]);
  e.nodes.set("TJ_CUTTER", _), zt(e, M);
  const D = e.batch("TJ-DREDGE-006", "gantry_frames", "yellow", o);
  for (const f of [-1, 1]) {
    const u = f * 4;
    D.box([42.5, u, 10.5], [0.9, 0.85, 9]), D.beam([39.8, u, 5.4], [47, u, 15], 0.36, 4), D.beam([49, u, 6.2], [47, u, 15], 0.34, 4), D.box([44.5, u, 5.8], [10, 1.2, 0.5]);
  }
  D.box([47, 0, 15], [1.05, 8.5, 0.8]), D.finish();
  const y = e.batch("TJ-DREDGE-006", "sheave_wheels", "steel", o);
  for (const f of [-1.8, -1.55, 1.55, 1.8]) y.tube([47, f - 0.085, 15], [47, f + 0.085, 15], 0.7, 0.19);
  return y.finish(!0), { ladder: r, cutter: _ };
}
function Ot(e, c) {
  const o = V.spuds, s = o.reference_x, t = V.global.main_deck_z, { joint: i, content: a } = H("TJ_MAIN_CARRIAGE", c, [s, o.port_y, t]);
  e.nodes.set("TJ_MAIN_CARRIAGE", i);
  const n = e.batch("TJ-POS-003", "fixed_rails", "steel", c);
  for (const l of [-1.45, 1.45]) {
    n.box([s + 1, o.port_y + l, t + 0.3], [7.8, 0.24, 0.6]);
    for (const d of [s - 3, s + 5]) n.box([d, o.port_y + l, t + 0.5], [0.35, 0.6, 1]);
  }
  n.finish();
  const r = e.batch("TJ-POS-003", "moving_carriage", "yellow", a);
  for (const l of [-1.4, 1.4]) r.box([0, l, 0.4], [3.6, 0.5, 0.8]);
  for (const l of [-1.55, 1.55]) r.box([l, 0, 0.4], [0.5, 3.2, 0.8]);
  r.finish();
  for (const [l, d] of [["PORT", o.port_y], ["STBD", o.starboard_y]]) {
    const h = `TJ-SPUD-${l}`, b = `TJ-GUIDE-${l}`, m = l === "PORT" ? a : e.empty("TJ_AUX_GUIDE", c, [s, d, t]), { joint: S, content: w } = H(`TJ_SPUD_${l}`, m, [0, 0, -t]);
    e.nodes.set(`TJ_SPUD_${l}`, S);
    const [p, g] = o.z_range, T = o.radius;
    let _ = e.batch(h, "steel_pile", "steel", w);
    _.beam([0, 0, p + 0.7], [0, 0, g], T, 48), _.beam([0, 0, p], [0, 0, p + 0.7], T * 0.34, 48, T), _.finish(!0), _ = e.batch(h, "pile_top_cap", "yellow", w), _.tube([0, 0, g - 0.3], [0, 0, g + 0.25], T + 0.18, T - 0.12);
    for (const y of [-0.7, 0.7]) _.box([0, y, g + 0.42], [1.6, 0.24, 0.36]);
    _.finish(), _ = e.batch(b, "open_guides", "yellow", m);
    for (const y of [1, 5.1]) _.tube([0, 0, y - 0.24], [0, 0, y + 0.24], T + 0.44, T + 0.12);
    for (const y of [1, 5.1]) for (const f of [-1.22, 1.22]) _.box([0, f, y], [3.05, 0.22, 0.26]);
    for (const y of [-1.35, 1.35])
      for (const f of [-1.3, 1.3])
        _.box([y, f, 2.8], [0.24, 0.24, 5.6]), _.box([y, f, 0.05], [0.65, 0.65, 0.18]);
    for (const y of [-1.3, 1.3])
      _.beam([-1.35, y, 0.4], [1.35, y, 4.8], 0.085, 4), _.beam([1.35, y, 0.4], [-1.35, y, 4.8], 0.085, 4);
    _.finish();
    const M = e.batch(b, "guide_access", "yellow", m);
    yo(M, -1.52, 0, 0.2, 5.65), M.finish();
    const D = e.batch(b, "guide_rollers", "silver", m);
    for (const y of [1, 5.1]) for (const f of [-1, 1]) D.beam([f * (T + 0.2), -0.32, y], [f * (T + 0.2), 0.32, y], 0.15, 16);
    D.finish(!0);
  }
}
function Vt(e, c) {
  const o = V.cranes, s = o.boom_length;
  for (const [t, i] of [["FWD", "forward_base"], ["MID", "middle_base"]]) {
    const a = `TJ-CRANE-${t}`, n = o[i], r = e.empty(`TJ_CRANE_${t}_MOUNT`, c, n);
    let l = e.batch(a, "pedestal", "white", r);
    l.beam([0, 0, 0], [0, 0, 2.6], 1, 32, 0.72), l.tube([0, 0, 2.55], [0, 0, 2.85], 1.08, 0.2), l.finish(!0);
    const d = e.batch(a, "slew_ring_fasteners", "steel", r);
    for (let u = 0; u < 24; u++) {
      const J = G * u / 24, P = 0.94 * Math.cos(J), v = 0.94 * Math.sin(J);
      d.beam([P, v, 2.8], [P, v, 2.98], 0.043, 6);
    }
    d.finish();
    const { joint: h, content: b } = H(`TJ_CRANE_${t}_SLEW`, r);
    e.nodes.set(`TJ_CRANE_${t}_SLEW`, h), l = e.batch(a, "slew_body", "yellow", b), l.beam([0, 0, 2.88], [0, 0, 3.25], 0.85, 32), l.box([-1.3, 0, 3.5], [1.4, 1.6, 1.2]);
    for (const u of [-0.82, 0.82])
      l.box([0, u, 3.48], [0.55, 0.2, 0.52]), l.tube([0, u - 0.1, 4], [0, u + 0.1, 4], 0.32, 0.2);
    l.finish();
    const m = e.batch(a, "cab", "white", b);
    m.box([-1.35, 1.15, 3.5], [1.6, 1.05, 1.7]), m.finish();
    const S = e.batch(a, "cab_glazing", "glass", b);
    S.box([-0.51, 1.15, 3.8], [0.045, 0.9, 0.75]), S.box([-1.35, 1.7, 3.8], [1.3, 0.035, 0.75]), S.finish();
    const { joint: w, content: p } = H(`TJ_CRANE_${t}_BOOM`, b, [0, 0, o.pedestal_height]);
    e.nodes.set(`TJ_CRANE_${t}_BOOM`, w), w.rotation.x = -K(o.boom_luff_demo_deg[0]), l = e.batch(a, "tapered_box_boom", "yellow", p);
    const g = [];
    for (const [u, J, P] of [[0, 0.55, 0.65], [s, 0.21, 0.25]]) for (const [v, A] of [[-J, -P], [J, -P], [J, P], [-J, P]]) g.push([u, v, A]);
    l.add(g, [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]);
    for (let u = 0; u < Math.floor(s / 2) - 1; u++) l.box([2 + u * 2, 0, 0.48], [0.055, 0.8, 0.06]);
    l.finish();
    const T = e.batch(a, "boom_hinge_and_welds", "silver", p);
    T.beam([0, -1.05, 0], [0, 1.05, 0], 0.17, 24);
    for (const u of [1, 3, 5, 7, 9, 11, 13]) {
      const J = 0.65 - 0.4 * u / s;
      for (const P of [-0.51, 0.51]) T.beam([u, P, -J * 0.75], [u, P, J * 0.75], 0.018, 5);
    }
    T.finish();
    const _ = e.batch(a, "boom_end_sheave", "steel", p);
    _.tube([s, -0.28, 0], [s, 0.28, 0], 0.38, 0.1), _.finish(!0);
    const M = e.empty(`TJ_CRANE_${t}_HOOK_ANCHOR`, p, [s, 0, 0]);
    M.rotation.y = K(o.boom_luff_demo_deg[0]);
    const { joint: D, content: y } = H(`TJ_CRANE_${t}_HOOK`, M, [0, 0, -2]);
    e.nodes.set(`TJ_CRANE_${t}_HOOK`, D), l = e.batch(a, "hook_block", "steel", y), l.box([0, 0, 0], [0.6, 0.6, 0.65]), l.finish(), l = e.batch(a, "hook_forging", "silver", y);
    const f = [];
    for (let u = 0; u < 19; u++) {
      const J = K(-210 + u * 270 / 18);
      f.push([0.28 * Math.cos(J), 0, -0.65 + 0.32 * Math.sin(J)]);
    }
    for (let u = 0; u < f.length - 1; u++) l.beam(f[u], f[u + 1], 0.075, 8);
    l.finish(!0);
  }
}
function Bt(e, c) {
  const o = V.pipe, s = o.outer_radius;
  let t = e.batch("TJ-PIPE-002", "main_swept_pipe", "silver", c);
  oo(t, eo(o.main_route, 2), s, 0.07), t.finish(!0);
  const i = e.batch("TJ-PIPE-002", "flanges", "steel", c);
  for (const T of [13, 9, 3, -3, -18, -25, -33, -41]) bo(i, T < 10 ? [T, 2.5, 5] : [T, 9.3, 7.2], [1, 0, 0], s + 0.17, s - 0.08);
  i.finish();
  const a = e.batch("TJ-PIPE-002", "saddles", "white", c);
  for (const T of [5, -2, -18, -25, -33, -41]) {
    const _ = L(T);
    a.box([T, 2.5, (_ + 4.2) / 2], [0.35, 1.8, 4.2 - _]), a.box([T, 2.5, _ + 0.06], [0.85, 2.1, 0.12]);
  }
  for (const T of [15, 20, 26, 32]) a.box([T, 9.3, 5.6], [0.28, 1.6, 2.2]);
  a.finish(), t = e.batch("TJ-PIPE-003", "pump_volute", "hull", c);
  const n = 64, r = -10, l = 2.5, d = 5, h = [];
  for (let T = 0; T < n; T++) {
    const _ = G * T / n, M = 1.1 + 0.45 * T / n;
    h.push([r + M * Math.cos(_), d + M * Math.sin(_)]);
  }
  const b = [];
  for (const T of [-0.72, 0.72]) for (const [_, M] of h) b.push([_, l + T, M]);
  const m = [[...Array(n).keys()].reverse(), [...Array(n).keys()].map((T) => T + n)];
  for (let T = 0; T < n; T++) m.push([T, (T + 1) % n, (T + 1) % n + n, T + n]);
  t.add(b, m), t.box([r, l, 3.55], [2.8, 2.2, 0.5]), t.finish(), t = e.batch("TJ-PIPE-003", "pump_cover_and_inlet", "silver", c), t.tube([r, l - 0.76, d], [r, l - 1.45, d], 0.78, 0.57), bo(t, [r, l - 0.79, d], [0, 1, 0], 1.04, 0.56), t.finish(!0);
  const S = e.batch("TJ-PIPE-004", "barge_branch", "silver", c);
  oo(S, eo([[-10, 1.1, 5], [-10, -4, 5], [-8, -8.9, 5], [-8, -11.1, 5]], 1.5), 0.58, 0.06), S.finish(!0);
  const w = e.batch("TJ-PIPE-004", "outlet_flange", "steel", c);
  bo(w, [-8, -11.1, 5], [0, 1, 0], 0.75, 0.5), w.finish();
  const p = e.batch("TJ-PIPE-003", "valves", "yellow", c);
  for (const [T, _, M] of [[-3, 2.5, 5], [-23, 2.5, 5], [-8, -7.3, 5]])
    p.tube([T - 0.13, _, M], [T + 0.13, _, M], 0.86, 0.54), p.beam([T, _, M + 0.6], [T, _, M + 1.8], 0.09, 12), p.tube([T, _, M + 1.75], [T, _, M + 1.83], 0.37, 0.3), p.beam([T - 0.35, _, M + 1.79], [T + 0.35, _, M + 1.79], 0.025, 6);
  p.finish();
  const g = e.batch("TJ-PIPE-002", "service_lines", "steel", c);
  for (const T of [3.6, 4]) oo(g, eo([[-42, T, 3.65], [-2, T, 3.65], [3, T, 4.3], [10, T, 4.3]], 0.6), 0.07);
  g.finish(!0);
}
function Ct(e, c) {
  const o = V.propulsion, s = o.prop_radius;
  for (const [t, i] of [["PORT", 1], ["STBD", -1]]) {
    const a = [o.shaft_x, i * o.shaft_y, o.shaft_z], n = e.batch(`TJ-SHAFT-${t}`, "shaft_and_strut", "steel", c);
    n.beam([a[0] - 1, a[1], a[2]], [a[0] + 7, a[1], a[2]], 0.17, 24);
    for (const M of [2.4, 5]) n.beam([a[0] + M, a[1], a[2]], [a[0] + M + 1, a[1], -0.65], 0.14, 8);
    n.finish(!0);
    const r = `TJ-PROP-${t}`, { joint: l, content: d } = H(`TJ_PROP_${t}`, c, a);
    e.nodes.set(`TJ_PROP_${t}`, l);
    let h = e.batch(r, "hub", "bronze", d);
    h.beam([-0.65, 0, 0], [0.5, 0, 0], 0.3, 32, 0.36), h.sphere([-0.6, 0, 0], [0.35, 0.3, 0.3]), h.finish(!0), h = e.batch(r, "twisted_blades", "bronze", d);
    const b = 18, m = 10;
    for (let M = 0; M < o.prop_blades; M++) {
      const D = [];
      for (const P of [-1, 1])
        for (let v = 0; v <= b; v++) {
          const A = v / b, z = 0.28 + (s - 0.28) * A, O = 0.24 + 0.4 * Math.sin(Math.PI * (A * 0.82 + 0.08)), I = M * G / o.prop_blades + i * 0.25 * A;
          for (let C = 0; C <= m; C++) {
            const $ = C / m - 0.5, R = i * $ * O * Math.sin(0.8 - 0.43 * A) + P * 0.027 * Math.sin(Math.PI * C / m) + 0.11 * A, E = $ * O * Math.cos(0.8 - 0.43 * A);
            D.push([R, z * Math.cos(I) - E * Math.sin(I), z * Math.sin(I) + E * Math.cos(I)]);
          }
        }
      const y = m + 1, f = (b + 1) * y, u = [];
      for (let P = 0; P < 2; P++)
        for (let v = 0; v < b; v++)
          for (let A = 0; A < m; A++) {
            const z = [P * f + v * y + A, P * f + v * y + A + 1, P * f + (v + 1) * y + A + 1, P * f + (v + 1) * y + A];
            u.push(P === 0 ? z : z.reverse());
          }
      const J = [...Array(y).keys()];
      for (let P = 1; P <= b; P++) J.push(P * y + m);
      for (let P = m - 1; P >= 0; P--) J.push(b * y + P);
      for (let P = b - 1; P > 0; P--) J.push(P * y);
      J.forEach((P, v) => {
        const A = J[(v + 1) % J.length];
        u.push([P, f + P, f + A, A]);
      }), h.add(D, u);
    }
    h.finish(!0);
    const S = `TJ-RUDDER-${t}`, { joint: w, content: p } = H(`TJ_RUDDER_${t}`, c, [o.rudder_x, a[1], a[2]]);
    e.nodes.set(`TJ_RUDDER_${t}`, w), h = e.batch(S, "foil", "red", p);
    const g = 28, T = [];
    for (const M of [-1, 1]) {
      const D = M === -1 ? [...Array(g + 1).keys()].map((y) => y / g) : [...Array(g - 1).keys()].map((y) => (g - 1 - y) / g);
      for (const y of D) {
        const f = 0.24 * Math.sin(Math.PI * y) ** 0.65 + 0.025;
        T.push([1 - 2.4 * y, M * f]);
      }
    }
    h.polygon(T, -1.5, 1.5), h.finish(!0);
    const _ = e.batch(S, "stock", "steel", p);
    _.beam([0, 0, 1.1], [0, 0, 2.6], 0.17, 24), _.finish(!0);
  }
}
function Nt(e, c) {
  const o = e.batch("TJ-DETAIL-001", "deck_guardrails", "white", c), s = e.batch("TJ-DETAIL-001", "deck_coamings", "hull", c);
  for (const _ of [-1, 1]) {
    const M = [-59, -54, -48, -40, -30, -20, -10, 0, 12, 20, 30, 36, 40, 45, 50, 55, 60].map((D) => [D, _ * (to(D) - 0.15), L(D) + 0.06]);
    o.rail(M, 1.05, 2.2);
    for (let D = 0; D < M.length - 1; D++) s.beam(M[D], M[D + 1], 0.08, 4);
    o.rail([[39, _ * 3.25, L(39)], [50, _ * 3.25, 6.25], [60, _ * 3.25, 6.25]], 1.05, 2.5), o.rail([[60, _ * 3.25, 6.25], [60, _ * 8.25, 6.25]], 1.05, 2);
  }
  o.rail([[-59, -10, 3.25], [-59, 10, 3.25]], 1.05, 2), o.finish(), s.finish();
  const t = e.batch("TJ-HULL-002", "fore_bulwark", "hull", c);
  for (const _ of [-1, 1])
    for (const [M, D] of [[40, 45], [46, 51], [52, 58.5]]) {
      const y = [...Array(9).keys()].map((f) => M + (D - M) * f / 8);
      for (let f = 0; f < 8; f++) {
        const u = y[f], J = y[f + 1], P = [u, _ * (to(u) - 0.1), L(u)], v = [J, _ * (to(J) - 0.1), L(J)], A = [];
        for (const [z, O, I] of [P, v]) for (const [C, $] of [[0, 0], [_ * 0.12, 0], [_ * 0.12, 0.8], [0, 0.8]]) A.push([z, O + C, I + $]);
        t.add(A, [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]);
      }
    }
  t.finish();
  for (const [_, M] of [["PORT", 1], ["STBD", -1]]) {
    const D = `TJ-WINCH-${_}`, y = M * 7.8, f = e.batch(D, "windlass_platform", "white", c);
    f.box([36, y, 6.08], [4.7, 3.6, 0.24]);
    for (const E of [-1.8, 1.8]) for (const N of [-1.3, 1.3]) f.box([36 + E, y + N, 5.55], [0.18, 0.18, 1]);
    f.finish();
    const u = e.batch(D, "windlass_cradle", "silver", c);
    for (const E of [y - 1.3, y + 1.3])
      u.box([36, E, 6.55], [1.25, 0.28, 0.7]), u.tube([36, E - 0.14, 7.25], [36, E + 0.14, 7.25], 0.36, 0.17);
    u.box([34.65, y, 6.6], [0.95, 1.2, 0.7]), u.finish();
    const { joint: J, content: P } = H(`TJ_WINCH_${_}`, c, [36, y, 7.25]);
    e.nodes.set(`TJ_WINCH_${_}`, J);
    const v = e.batch(D, "drum", "steel", P);
    v.beam([0, -0.85, 0], [0, 0.85, 0], 0.6, 32), v.beam([0, -1.55, 0], [0, 1.55, 0], 0.15, 24);
    for (const E of [-0.95, 0.95]) v.tube([0, E - 0.055, 0], [0, E + 0.055, 0], 0.92, 0.2);
    v.finish(!0);
    const A = e.batch(D, "spooled_wire", "silver", P), z = 26, O = [];
    for (let E = 0; E <= z * 18; E++) {
      const N = G * z * E / (z * 18);
      O.push([0.635 * Math.cos(N), -0.78 + 1.56 * N / (G * z), 0.635 * Math.sin(N)]);
    }
    oo(A, O, 0.022, void 0, 5), A.finish(!0);
    const I = e.batch(`TJ-SWING-CABLE-${_}`, "fixed_roller_fairleads", "steel", c);
    for (const [E, N, q] of [[45, M * 9.6, 7.2], [54, M * 7.2, 6.95]]) {
      const W = L(E);
      I.box([E, N, W + 0.07], [0.95, 0.85, 0.14]);
      for (const B of [-0.25, 0.25]) I.beam([E + B, N, W + 0.14], [E + B, N, q + 0.15], 0.14, 16);
    }
    I.finish(!0);
    const C = `TJ-ANCHOR-${_}`, $ = e.empty(`TJ_ANCHOR_${_}`, c, [55, M * 7.7, 6.9]), R = e.batch(C, "heavy_anchor", "steel", $);
    R.beam([0, 0, 0], [0, 0, 1.8], 0.16, 12), R.tube([0, -0.12, 1.85], [0, 0.12, 1.85], 0.32, 0.19);
    for (const E of [-1, 1]) R.add([[E * 0.15, -0.25, 0.2], [E * 1.25, -0.45, -0.15], [E * 0.8, 0.35, 0.85], [E * 0.15, 0.25, 0.2]], [[0, 2, 1], [0, 1, 3], [1, 2, 3], [2, 0, 3]]);
    R.finish();
  }
  const i = e.batch("TJ-DETAIL-001", "service_gallery", "white", c), a = e.batch("TJ-DETAIL-001", "service_grating", "steel", c), n = e.batch("TJ-DETAIL-001", "service_gallery_rails", "white", c);
  for (const _ of [3.9, 5.2]) i.box([-27, _, 6.2], [34, 0.16, 0.24]);
  for (const _ of [-43, -36, -29, -22, -15, -10]) {
    for (const M of [3.9, 5.2]) i.box([_, M, 4.65], [0.17, 0.17, 3.1]);
    i.box([_, 4.55, 6.2], [0.18, 1.45, 0.18]);
  }
  const r = [-43, -36, -29, -22, -15], l = [-36, -29, -22, -15, -10];
  r.forEach((_, M) => i.beam([_, 5.2, 3.4], [l[M], 5.2, 6.1], 0.08, 4));
  for (let _ = 0; _ < 170; _++) a.box([-43 + _ * 0.2, 4.55, 6.34], [0.045, 1.3, 0.055]);
  n.rail([[-43, 3.9, 6.4], [-10, 3.9, 6.4]]), n.rail([[-43, 5.2, 6.4], [-10, 5.2, 6.4]]), mo(i, n, [-48, 4.55, 3.25], [-43.2, 4.55, 6.38]), mo(i, n, [-10, 4.55, 6.38], [-6.6, 4.55, 3.25]);
  for (const _ of [3.25, 6.25, 9.25, 12.25])
    mo(i, n, [14.7, -5, _], [14.7, 0, _ + 3], 0.9), i.box([14.7, 0, _ + 3], [1.25, 1.5, 0.15]);
  yo(i, 24.7, 1.2, 19, 28), i.finish(), a.finish(), n.finish();
  const d = e.batch("TJ-UTIL-001", "stern_service_house", "white", c);
  d.box([-37, -2, 4.75], [9.5, 4, 3]), d.box([-37, -2, 6.3], [9.9, 4.4, 0.18]), d.finish();
  const h = e.batch("TJ-UTIL-001", "deck_machinery", "hull", c);
  for (const [_, M, D, y, f] of [[-47, -3, 2.1, 1.4, 1], [-25, -3.1, 3.7, 2.4, 2], [8, -3.1, 3.2, 2.4, 1.6], [-15, -3.1, 2.7, 1.9, 1.2]])
    h.box([_, M, 3.2 + f / 2], [D, y, f]), h.box([_, M, 3.18], [D + 0.35, y + 0.35, 0.18]);
  h.finish();
  const b = e.batch("TJ-UTIL-001", "access_grilles", "black", c);
  for (let _ = 0; _ < 9; _++) b.box([-41.77, -2, 4 + _ * 0.2], [0.035, 2.8, 0.07]);
  b.box([-32.22, -1, 4.55], [0.04, 0.75, 1.9]), b.finish();
  const m = e.batch("TJ-MOOR-001", "bollards_and_fairleads", "steel", c);
  for (const _ of [-58, -45, -26, 5, 48, 57])
    for (const M of [-1, 1]) {
      const D = M * (to(_) - 1.1), y = L(_);
      m.box([_, D, y + 0.07], [1.6, 0.9, 0.14]);
      for (const f of [-0.47, 0.47])
        m.beam([_ + f, D, y + 0.1], [_ + f, D, y + 0.85], 0.2, 16), m.beam([_ + f, D - 0.28, y + 0.82], [_ + f, D + 0.28, y + 0.82], 0.15, 12);
    }
  m.finish();
  const S = e.batch("TJ-SAFE-001", "rescue_boat", "orange", c);
  S.sphere([25, -9.65, 8.25], [3.5, 1.05, 1.22], 36, 18), S.finish(!0);
  const w = e.batch("TJ-SAFE-001", "boat_windows", "glass", c);
  for (const _ of [23, 24.1, 25.2, 26.3]) w.box([_, -10.45, 8.6], [0.65, 0.065, 0.36]);
  w.finish();
  const p = e.batch("TJ-SAFE-001", "davit_and_cradle", "yellow", c);
  for (const _ of [22.2, 27.8])
    p.beam([_, -8.7, 6.2], [_, -8.7, 10.1], 0.14, 12), p.beam([_, -8.7, 10.1], [_, -9.7, 10.7], 0.14, 12), p.beam([_, -9.7, 10.7], [_, -9.7, 9.05], 0.026, 6), p.box([_, -9.65, 7.2], [0.2, 2.4, 0.22]);
  p.finish();
  const g = e.batch("TJ-DETAIL-001", "worklight_posts", "white", c), T = e.batch("TJ-DETAIL-001", "worklight_lenses", "warm_light", c);
  for (const _ of [-47, -31, -16, 6, 43, 57])
    for (const M of [-1, 1]) {
      const D = M * (to(_) - 0.65), y = L(_);
      g.beam([_, D, y], [_, D, y + 2.7], 0.045, 8), g.box([_, D - M * 0.18, y + 2.65], [0.36, 0.45, 0.18]), T.box([_, D - M * 0.18, y + 2.55], [0.29, 0.36, 0.035]);
    }
  g.finish(), T.finish();
}
function $t(e, c) {
  const o = e.batch("TJ-DETAIL-001", "fabrication_hardware", "silver", c), s = e.batch("TJ-UTIL-001", "casing_recesses", "steel", c), t = e.batch("TJ-UTIL-001", "ventilation_hardware", "white", c);
  for (const r of [6.2, -6.2]) {
    for (const l of [r - 1.97, r + 1.97]) {
      for (let d = 0; d < 9; d++) s.box([-2.8, l, 4.1 + d * 0.23], [4.9, 0.025, 0.08]);
      for (const d of [-5.1, -0.5]) s.box([d, l, 8.1], [0.026, 0.02, 3.4]);
      for (const d of [6.5, 9.7]) s.box([-2.8, l, d], [4.65, 0.02, 0.023]);
    }
    yo(t, 0.43, r, 3.3, 10.4), t.rail([[-5.6, r - 1.7, 11.08], [-5.6, r + 1.7, 11.08]], 0.8, 1.4), oo(t, eo([[-4.6, r, 10.4], [-4.6, r, 12.1], [-5.7, r, 12.55]], 0.55), 0.3, 0.05);
    for (const l of [-4.8, -0.8]) for (const d of [6.7, 9.5]) o.beam([l, r + 2, d], [l, r + 2.06, d], 0.043, 6);
  }
  for (const r of [-40, -37, -34])
    s.box([r, -4.025, 4.6], [1.45, 0.045, 1.75]), t.box([r, -4.06, 4.6], [1.36, 0.05, 1.65]), o.box([r + 0.48, -4.11, 4.65], [0.04, 0.1, 0.25]);
  for (const [r, l] of [[-39, -2], [-35, -2], [20, 5.5], [29, -5.5]]) {
    const d = r < 0 ? 6.42 : V.deckhouse.roof_z + 0.15;
    t.box([r, l, d + 0.35], [1.65, 1.35, 0.7]);
    for (let h = 0; h < 8; h++) s.box([r - 0.65 + h * 0.18, l, d + 0.72], [0.05, 1, 0.018]);
  }
  s.finish(), t.finish();
  const i = e.batch("TJ-PIPE-002", "hydraulic_bundle", "yellow", c);
  for (let r = 0; r < 4; r++) {
    const l = 1.05 + r * 0.25;
    oo(i, eo([[-44, l, 3.55], [-23, l, 3.55], [-17, l, 4.2], [-12, l, 4.2]], 0.65), 0.05, void 0, 8);
  }
  i.finish(!0);
  for (let r = -42; r < -13; r += 4) {
    o.box([r, 1.5, 3.48], [0.09, 1.55, 0.13]);
    for (const l of [1.05, 1.3, 1.55, 1.8]) o.tube([r - 0.06, l, 3.55], [r + 0.06, l, 3.55], 0.072, 0.052, 12);
  }
  const a = e.batch("TJ-DETAIL-001", "deck_hatches", "white", c), n = e.batch("TJ-DETAIL-001", "safety_equipment", "orange", c);
  for (const [r, l] of [[-46, -6], [-29, 7], [-19, 7], [10, -6], [44, -6], [50, 6]]) {
    const d = L(r);
    a.box([r, l, d + 0.13], [1.55, 1, 0.22]), a.box([r, l, d + 0.26], [1.66, 1.11, 0.07]);
    for (const h of [-0.5, 0.5])
      o.beam([r + h, l - 0.35, d + 0.32], [r + h, l + 0.35, d + 0.32], 0.026, 6), o.box([r + h, l - 0.48, d + 0.33], [0.13, 0.12, 0.04]);
  }
  for (const [r, l] of [[-42, -1], [-21, 1], [8, -1], [39, 1]]) {
    const d = l * (to(r) - 0.7), h = L(r);
    n.box([r, d, h + 0.6], [0.6, 0.3, 1.1]), a.box([r, d - l * 0.18, h + 0.68], [0.42, 0.08, 0.28]), n.tube([r + 1.2, d - 0.1, h + 0.9], [r + 1.2, d + 0.1, h + 0.9], 0.35, 0.21, 24);
  }
  a.finish(), n.finish(), o.finish();
}
function Po(e, c, o, s) {
  if (typeof document > "u") return null;
  const t = document.createElement("canvas");
  t.width = c, t.height = o;
  const i = t.getContext("2d");
  if (!i) return null;
  i.clearRect(0, 0, c, o), i.fillStyle = s, i.textAlign = "center", i.textBaseline = "middle";
  for (const n of e)
    i.font = `${n.size}px ${n.font}`, i.save(), i.translate(c / 2, n.y), i.scale(n.sx ?? 1, 1), i.fillText(n.text, 0, 0), i.restore();
  const a = new x.CanvasTexture(t);
  return a.colorSpace = x.SRGBColorSpace, a.anisotropy = 8, a;
}
function Gt(e, c) {
  const o = '"STHeiti","PingFang SC","Heiti SC","Noto Sans CJK SC","Microsoft YaHei",sans-serif', s = 3.389830508474576, t = 39.5, i = 56.5, a = 2, n = 4.6, r = 128, l = Math.round((i - t) * r), d = Math.round((n - a) * r), h = (T) => (n - T) * r, b = Po([
    { text: "天鲸号", y: h(3.75), size: Math.round(1.25 * r), font: o, sx: s },
    { text: "TIAN JING HAO", y: h(2.55), size: Math.round(0.39 * r), font: o, sx: s }
  ], l, d, "rgb(237,239,227)"), m = new x.MeshStandardMaterial({
    name: "TJ.identity",
    color: 16777215,
    transparent: !0,
    alphaTest: 0.2,
    roughness: 0.6,
    polygonOffset: !0,
    polygonOffsetFactor: -2,
    side: x.DoubleSide,
    ...b ? { map: b } : { opacity: 0 }
  }), S = 40, w = 12;
  for (const T of [1, -1]) {
    const _ = [], M = [], D = [];
    for (let u = 0; u <= S; u++) {
      const J = t + (i - t) * u / S;
      for (let P = 0; P <= w; P++) {
        const v = a + (n - a) * P / w, A = T * (wt(J, v) + 0.02);
        _.push(J, A, v), M.push(T > 0 ? (i - J) / (i - t) : (J - t) / (i - t), (v - a) / (n - a));
      }
    }
    for (let u = 0; u < S; u++)
      for (let J = 0; J < w; J++) {
        const P = u * (w + 1) + J, v = (u + 1) * (w + 1) + J;
        T > 0 ? D.push(P, v + 1, v, P, P + 1, v + 1) : D.push(P, v, v + 1, P, v + 1, P + 1);
      }
    const y = new x.BufferGeometry();
    y.setAttribute("position", new x.Float32BufferAttribute(_, 3)), y.setAttribute("uv", new x.Float32BufferAttribute(M, 2)), y.setIndex(D), y.computeVertexNormals();
    const f = new x.Mesh(y, m);
    f.name = T > 0 ? "TJ-MARK-001::identity_port" : "TJ-MARK-001::identity_starboard", e.group("TJ-MARK-001", c).add(f);
  }
  e.box("TJ-MARK-001", "bridge_name_plate", [36.52, 0, 18.55], [0.08, 3.1, 0.78], "white", c);
  const p = Po([{ text: "天鲸号", y: 64, size: 96, font: o }], 400, 128, "rgb(5,8,10)"), g = new x.Mesh(
    new x.PlaneGeometry(3, 0.75),
    new x.MeshStandardMaterial({ name: "TJ.plaque_glyphs", transparent: !0, alphaTest: 0.2, roughness: 0.7, ...p ? { map: p } : { opacity: 0 } })
  );
  g.quaternion.setFromRotationMatrix(new x.Matrix4().makeBasis(new x.Vector3(0, 1, 0), new x.Vector3(0, 0, 1), new x.Vector3(1, 0, 0))), g.position.set(36.568, 0, 18.55), g.name = "TJ-MARK-001::bridge_glyphs", e.group("TJ-MARK-001", c).add(g);
}
const ro = {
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
}, Oo = {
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
function Y(e, c, o, s, t, i) {
  const a = e.empty(`${o}::${c}`, e.group(o, i)), n = e.batch(o, c, s, a);
  return n.beam([0, 0, 0], [0, 0, 1], t, 8), n.finish(!0, a), a;
}
function Ft(e, c, o, s) {
  for (const d of ["PORT", "STBD"]) {
    for (let h = 0; h < 2; h++) Y(e, `lift_${d}_${h}`, "TJ-DREDGE-007", "steel", 0.033, o);
    for (let h = 0; h < 3; h++) Y(e, `swing_${d}_${h}`, `TJ-SWING-CABLE-${d}`, "steel", 0.03, o);
  }
  for (let d = 0; d < 10; d++) Y(e, `hinge_hydraulic_hose_${d}`, "TJ-DREDGE-007", "black", 0.055, o);
  Y(e, "carriage_barrel", "TJ-POS-003", "yellow", 0.17, o), Y(e, "carriage_rod", "TJ-POS-003", "silver", 0.08, o);
  for (const d of ["FWD", "MID"]) {
    const h = `TJ-CRANE-${d}`;
    Y(e, `hoist_wire_${d}`, h, "steel", 0.026, o), Y(e, `hydraulic_barrel_${d}`, h, "yellow", 0.22, o), Y(e, `hydraulic_rod_${d}`, h, "silver", 0.105, o);
  }
  const t = (d) => e.node(d), i = new x.Vector3(0, 0, 1), a = (d, h) => o.worldToLocal(So(d).localToWorld(h.clone())), n = (d, h, b) => {
    const m = b.clone().sub(h);
    d.position.copy(h), d.quaternion.setFromUnitVectors(i, m.clone().normalize()), d.scale.set(1, 1, Math.max(1e-4, m.length()));
  }, r = (d, h, b) => new x.Vector3(d, h, b);
  return { apply: (d = {}) => {
    const h = { ...ro };
    for (const [u, J] of Object.entries(d)) typeof J == "number" && (h[u] = J);
    const b = typeof d.ship_step_z == "number" ? d.ship_step_z : typeof d.ship_step_x == "number" ? d.ship_step_x : 0;
    c.position.x = b;
    for (const [u, [J, P]] of Object.entries(Oo)) h[u] = Math.max(J, Math.min(P, h[u]));
    t("TJ_LADDER").rotation.set(-K(h.ladder_pitch), 0, 0), t("TJ_CUTTER").rotation.set(0, 0, h.cutter_spin), t("TJ_MAIN_CARRIAGE").position.z = h.carriage_travel;
    for (const [u, J] of [["PORT", "port"], ["STBD", "starboard"]])
      t(`TJ_SPUD_${u}`).position.y = h[`spud_${J}`], t(`TJ_WINCH_${u}`).rotation.set(h[`winch_${J}`], 0, 0), t(`TJ_PROP_${u}`).rotation.set(0, 0, h[`prop_${J}`]), t(`TJ_RUDDER_${u}`).rotation.set(0, K(h[`rudder_${J}`]), 0);
    for (const u of ["FWD", "MID"])
      t(`TJ_CRANE_${u}_SLEW`).rotation.set(0, K(h[`crane_${u}_slew`]), 0), t(`TJ_CRANE_${u}_BOOM`).rotation.set(-K(h[`crane_${u}_luff`]), 0, 0), t(`TJ_CRANE_${u}_HOOK`).position.y = -h[`crane_${u}_hoist`];
    s.updateMatrixWorld(!0);
    const m = s.getWorldQuaternion(new x.Quaternion());
    for (const u of ["FWD", "MID"]) {
      const J = So(t(`TJ_CRANE_${u}_BOOM`)).getWorldQuaternion(new x.Quaternion()), P = m.clone().invert().multiply(J);
      t(`TJ_CRANE_${u}_HOOK_ANCHOR`).quaternion.copy(P.invert());
    }
    s.updateMatrixWorld(!0);
    const S = t("TJ_LADDER"), w = c.position.x;
    for (const [u, J] of [["PORT", 1], ["STBD", -1]]) {
      for (let B = 0; B < 2; B++) {
        const F = J * (1.5 + B * 0.25);
        n(t(`TJ-DREDGE-007::lift_${u}_${B}`), r(47, F, 15), a(S, r(20, F, 1)));
      }
      const P = J > 0 ? "port" : "starboard", v = Math.max(0, h[`winch_${P}`]), A = r(54, J * 7.2, 6.95), z = (B) => r(55 + 3 * B, J * (7.7 + 57.3 * B), 6.9 - 31.9 * Math.max(0, (B - 0.25) / 0.75)), O = (B) => z(B).add(r(0, 0, 1.85)).distanceTo(A), I = O(0) + v * 0.635;
      let C = 0, $ = 1;
      for (let B = 0; B < 32; B++) {
        const F = (C + $) / 2;
        O(F) < I ? C = F : $ = F;
      }
      const R = v ? (C + $) / 2 : 0, E = t(`TJ_ANCHOR_${u}`);
      E.position.copy(z(R));
      let N = z(R).add(r(0, 0, 1.85));
      d.anchored_world && (N = z(R).add(r(0, 0, 1.85)).add(r(-w, 0, 0)), E.position.copy(N.clone().sub(r(0, 0, 1.85)))), h[`winch_${P}`] = (N.distanceTo(A) - O(0)) / 0.635, t(`TJ_WINCH_${u}`).rotation.set(h[`winch_${P}`], 0, 0);
      const q = [r(36, J * 7.8, 7.9), r(45, J * 9.6, 7.2), A, N], W = u === "PORT" ? !!d.winchCableBrokenPort : !!d.winchCableBrokenStarboard;
      for (let B = 0; B < 3; B++) {
        const F = t(`TJ-SWING-CABLE-${u}::swing_${u}_${B}`);
        F.visible = !W, W || n(F, q[B], q[B + 1]);
      }
    }
    const p = r(40, -2.6, 4.6), g = r(38.6, -2.4, 6.8), T = a(S, r(3, -1.9, 1.8)), _ = a(S, r(2.4, -1.9, 1)), M = [...Array(11).keys()].map((u) => {
      const J = u / 10;
      return p.clone().multiplyScalar((1 - J) ** 3).add(g.clone().multiplyScalar(3 * (1 - J) ** 2 * J)).add(T.clone().multiplyScalar(3 * (1 - J) * J * J)).add(_.clone().multiplyScalar(J ** 3));
    });
    for (let u = 0; u < 10; u++) {
      const J = M[u + 1].clone().sub(M[u]).normalize();
      n(t(`TJ-DREDGE-007::hinge_hydraulic_hose_${u}`), M[u].clone().addScaledVector(J, -9e-3), M[u + 1].clone().addScaledVector(J, 9e-3));
    }
    const D = r(-58, 7.6, 3.8), y = a(t("TJ_MAIN_CARRIAGE"), r(-1.8, -1.6, 0.6)), f = y.clone().sub(D).normalize();
    n(t("TJ-POS-003::carriage_barrel"), D, D.clone().addScaledVector(f, 1.9)), n(t("TJ-POS-003::carriage_rod"), D.clone().addScaledVector(f, 1.6), y);
    for (const u of ["FWD", "MID"]) {
      const J = `TJ-CRANE-${u}`, P = a(t(`TJ_CRANE_${u}_HOOK_ANCHOR`), r(0, 0, 0)), v = a(t(`TJ_CRANE_${u}_HOOK`), r(0, 0, 0));
      n(t(`${J}::hoist_wire_${u}`), P, v);
      const A = a(t(`TJ_CRANE_${u}_SLEW`), r(0.6, 0, 2.9)), z = a(t(`TJ_CRANE_${u}_BOOM`), r(5.2, 0, -0.35)), O = z.clone().sub(A).normalize();
      n(t(`${J}::hydraulic_barrel_${u}`), A, A.clone().addScaledVector(O, 3.1)), n(t(`${J}::hydraulic_rod_${u}`), A.clone().addScaledVector(O, 2.8), z);
    }
    return s.updateMatrixWorld(!0), h;
  } };
}
const fo = (e) => {
  const c = Math.max(0, Math.min(1, e));
  return c * c * (3 - 2 * c);
};
function Ut(e) {
  const c = fo(e / 0.16) * (1 - fo((e - 0.84) / 0.16)), o = fo((e - 0.16) / 0.18) * (1 - fo((e - 0.68) / 0.16)), s = e >= 0.36 && e <= 0.64 ? 2 * Math.sin(Math.PI * Math.max(0, Math.min(1, (e - 0.36) / 0.28))) ** 2 : 0, t = 4 * Math.PI * Math.max(0, Math.min(1, (e - 0.34) / 0.34));
  return {
    winch_port: 80 * c,
    winch_starboard: 80 * c,
    spud_port: -5 * c,
    ladder_pitch: 15 - 40 * o,
    cutter_spin: t,
    carriage_travel: s,
    ship_step_z: -s,
    anchored_world: e >= 0.34 && e <= 0.68,
    crane_FWD_luff: 10 + 20 * o,
    crane_MID_luff: 10 + 15 * o
  };
}
function Wt(e, c) {
  const o = (1 - Math.cos(Math.PI * 2 * c)) / 2;
  let s;
  if (e === "cutter_spin") s = Math.PI * 2 * 2 * c;
  else if (e === "prop_port" || e === "prop_starboard") s = Math.PI * 2 * 4 * c * (e === "prop_port" ? 1 : -1);
  else if (e.startsWith("winch_")) s = 30 * o;
  else if (e.startsWith("rudder_") || e.endsWith("_slew")) s = 25 * Math.sin(Math.PI * 2 * c);
  else {
    const [t, i] = Oo[e], a = ro[e];
    s = a + ((a === i ? t : i) - a) * o;
  }
  return { [e]: s, ship_step_z: 0 };
}
const Ro = [
  { id: "internal_propulsion_plant", label: "主推双机轴系、舱内泥泵与绞刀变频电站", category: "propulsion", explode: [0, 6, -8] },
  { id: "internal_steering_drive", label: "双舵液压舵机与钢桩台车油压站", category: "propulsion", explode: [6, 0, -10] },
  { id: "internal_sensors_controller", label: "挖泥 PLC 主控台、浓度流量计与惯导", category: "sensor", explode: [0, 12, 8] },
  { id: "internal_control_wiring", label: "绞吸联动控制与高压供电总线", category: "detail", explode: [0, 8, 0] }
];
function Lt(e, c) {
  const o = Co(), s = No(e, c, Ro), t = e.getObjectByName("TJ_PROP_PORT"), i = e.getObjectByName("TJ_PROP_STBD"), a = e.getObjectByName("TJ_RUDDER_PORT"), n = e.getObjectByName("TJ_RUDDER_STBD"), r = io(t, e) ?? new x.Vector3(6.1, -3.3, -53.5), l = io(i, e) ?? new x.Vector3(-6.1, -3.3, -53.5), d = io(a, e) ?? new x.Vector3(6.1, -3.3, -57.5), h = io(n, e) ?? new x.Vector3(-6.1, -3.3, -57.5), b = [], m = [];
  {
    const p = s.get("internal_propulsion_plant"), g = [
      { side: "p", pos: r, node: t ?? void 0 },
      { side: "s", pos: l, node: i ?? void 0 }
    ];
    for (const T of g) {
      const _ = T.pos.x;
      $o(p, [_, -1.2, -31.5], 5, 0.72, o), Q(p, [_, -2, -37.2], [2.4, 2, 2.6], o.steel);
      const M = -38.5, D = -46.8, y = Math.abs(M - D), f = new x.Group();
      f.name = `TJ_INT_SHAFT_${T.side}_PIVOT`, f.position.set(_, -2, (M + D) * 0.5), p.add(f), U(f, [0, 0, -y * 0.5], [0, 0, y * 0.5], 0.28, o.steel, void 0, 14), Q(f, [0, 0, 0], [0.95, 0.24, 0.7], o.gold), b.push({ src: T.node, target: f });
    }
    U(p, [0, 0.2, -10], [2.5, 0.2, -10], 1.5, o.copper, void 0, 20), U(p, [2.5, 0.2, -10], [2.5, 3.6, -10], 0.65, o.gold, void 0, 16), Q(p, [-2.4, -0.4, -10], [3.4, 2.6, 4], o.steel), Go(p, [0, 0.6, 10], [4.2, 2.8, 3.6], o, o.amber);
  }
  {
    const p = s.get("internal_steering_drive");
    Q(p, [0, 0.2, -46], [4.6, 2, 3.2], o.steel), Q(p, [0, 1.35, -46], [3.6, 0.4, 2.4], o.gold);
    for (const T of [-9.2, 9.2])
      U(p, [T * 0.25, 0.2, -46], [T, 0.2, -53], 0.22, o.gold, void 0, 10);
    const g = [
      { side: "p", pos: d, node: a ?? void 0 },
      { side: "s", pos: h, node: n ?? void 0 }
    ];
    for (const T of g) {
      const { x: _, z: M } = T.pos, D = 0.55;
      Fo(p, [_, D, M], 1.45, 0.98, 0.65, o.steel, 24), U(p, [_, -0.85, M], [_, D - 0.25, M], 0.44, o.steel, 0.52, 16);
      const y = new x.Group();
      y.name = `TJ_INT_RUDDER_${T.side}_PIVOT`, y.position.set(_, D + 0.45, M), p.add(y), Q(y, [0, 0.2, 0], [2.4, 0.42, 0.85], o.gold), U(y, [0, -1.5, 0], [0, 0.35, 0], 0.32, o.copper, void 0, 14), m.push({ src: T.node, target: y });
    }
  }
  const S = [0, 16.4, 25], w = [0, 1.8, 2];
  {
    const p = s.get("internal_sensors_controller");
    Uo(p, S, [4.6, 1.8, 2.8], o), Wo(p, w, 0.85, o), Q(p, [2.5, 2.4, -5], [1.4, 1.2, 1.4], o.teal);
    for (const g of [d, h])
      Q(p, [g.x, 1.8, g.z + 1.8], [1.1, 0.9, 1.1], o.teal);
  }
  {
    const p = s.get("internal_control_wiring"), g = 3.2;
    U(p, [1, S[1], S[2]], [1, g, S[2]], 0.2, o.teal, void 0, 8), U(p, [-1, S[1], S[2]], [-1, g, S[2]], 0.2, o.amber, void 0, 8), U(p, [1, g, 39.5], [1, g, -55.5], 0.22, o.teal, void 0, 8), U(p, [-1, g, 39.5], [-1, g, -55.5], 0.22, o.amber, void 0, 8), U(p, [0, 2, 10], [-1, g, 10], 0.2, o.amber, void 0, 8), U(p, [1, g, w[2]], [0, w[1] + 1.2, w[2]], 0.16, o.teal, void 0, 8);
    for (const T of [d, h])
      U(p, [1, g, -55.5], [T.x, 1.8, T.z + 1.8], 0.18, o.teal, void 0, 8);
  }
  return Lo(c, Ro, s), {
    syncFromPivots() {
      for (const p of b)
        p.src && (p.target.rotation.z = p.src.rotation.z);
      for (const p of m)
        p.src && (p.target.rotation.y = p.src.rotation.y);
    }
  };
}
const Ht = {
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
function jt(e) {
  return e.startsWith("TJ-HULL") ? e === "TJ-HULL-002" ? "deck" : "hull" : e.startsWith("TJ-SUP") || e === "TJ-UTIL-001" ? "superstructure" : /PROP|RUDDER|SHAFT/.test(e) ? "propulsion" : e === "TJ-MARK-001" ? "decal" : /DREDGE|SPUD|GUIDE|POS|CRANE|WINCH|ANCHOR|SWING|PIPE/.test(e) ? "weapon" : "detail";
}
const Kt = {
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
function Xt(e) {
  const c = new x.Group();
  c.name = "TIANJING_PURE_CODE";
  const o = new x.Group();
  o.name = "TJ_CONTRACT_FRAME", o.quaternion.setFromRotationMatrix(new x.Matrix4().set(0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 1)), c.add(o);
  const s = new xt(e?.coatingResolution ?? 256), t = s.empty("TJ_ROOT", o), i = s.empty("TJ_HULL", t);
  vt(s, i), At(s, i), It(s, t, i), Ot(s, i), Vt(s, i), Bt(s, i), Ct(s, i), Nt(s, i), $t(s, i);
  const a = Ft(s, t, i, o);
  Gt(s, i), a.apply(), c.updateMatrixWorld(!0);
  const n = new Ho(), r = /* @__PURE__ */ new Map(), l = new x.Matrix4().copy(o.matrixWorld).invert(), d = new x.Vector3(0, 0, 4);
  for (const { cid: f, parent: u, group: J } of s.componentGroups) {
    if (!J.children.length) continue;
    const P = (r.get(f) ?? 0) + 1;
    r.set(f, P);
    const v = P === 1 ? f : `${f}@${u.name}`, A = (Ht[f] ?? f) + (P === 1 ? "" : `（${u.name.replace(/^TJ_/, "")}）`), O = new x.Box3().setFromObject(J).getCenter(new x.Vector3()).applyMatrix4(l), I = jt(f), C = new x.Vector3(
      (O.x - d.x) * 0.08,
      (O.y - d.y) * 0.35,
      I === "hull" ? -6 : I === "propulsion" ? -5 : I === "deck" ? 2 : 4 + Math.max(0, O.z - d.z) * 0.45
    ), $ = u.getWorldQuaternion(new x.Quaternion()).invert().multiply(o.getWorldQuaternion(new x.Quaternion())), R = C.applyQuaternion($);
    n.register(v, A, I, J, [R.x, R.y, R.z]);
  }
  const h = e?.includeTeachingInternals ? Lt(c, n) : null, b = [
    { id: "ladder_pitch", label: "绞刀桥架俯仰", min: -55, max: 15, step: 1, defaultValue: ro.ladder_pitch, unit: "°" },
    { id: "carriage_travel", label: "主桩台车行程", min: 0, max: 2, step: 0.05, defaultValue: 0, unit: "m" },
    { id: "spud_port", label: "左舷主钢桩下放", min: -5, max: 0, step: 0.1, defaultValue: 0, unit: "m" },
    { id: "spud_starboard", label: "右舷辅钢桩下放", min: -5, max: 0, step: 0.1, defaultValue: 0, unit: "m" },
    { id: "winch", label: "横移绞车放缆（转角）", min: 0, max: 80, step: 1, defaultValue: 0, unit: "rad" },
    { id: "crane_FWD_slew", label: "吊机 A 回转", min: -25, max: 25, step: 1, defaultValue: 0, unit: "°" },
    { id: "crane_FWD_luff", label: "吊机 A 变幅", min: 10, max: 50, step: 1, defaultValue: 10, unit: "°" },
    { id: "crane_MID_slew", label: "吊机 B 回转", min: -25, max: 25, step: 1, defaultValue: 0, unit: "°" },
    { id: "crane_MID_luff", label: "吊机 B 变幅", min: 10, max: 50, step: 1, defaultValue: 10, unit: "°" },
    { id: "rudder", label: "双舵舵角", min: -25, max: 25, step: 1, defaultValue: 0, unit: "°" }
  ], m = Object.fromEntries(b.map((f) => [f.id, f.defaultValue])), S = () => ({
    ladder_pitch: m.ladder_pitch,
    carriage_travel: m.carriage_travel,
    spud_port: m.spud_port,
    spud_starboard: m.spud_starboard,
    winch_port: m.winch,
    winch_starboard: m.winch,
    crane_FWD_slew: m.crane_FWD_slew,
    crane_FWD_luff: m.crane_FWD_luff,
    crane_MID_slew: m.crane_MID_slew,
    crane_MID_luff: m.crane_MID_luff,
    rudder_port: m.rudder,
    rudder_starboard: m.rudder
  }), w = () => {
    a.apply(S()), h?.syncFromPivots();
  }, p = new jo(m, w);
  p.register({
    id: "workcycle",
    label: "作业循环：抛锚→落桥架→绞刀切削→台车步进",
    duration: 8,
    loop: !0,
    apply: (f) => {
      a.apply(Ut(f % 8 / 8)), h?.syncFromPivots();
    }
  });
  for (const f of Object.keys(ro))
    p.register({
      id: f,
      label: Kt[f] ?? f,
      duration: 8,
      loop: !0,
      apply: (u) => {
        a.apply(Wt(f, u % 8 / 8)), h?.syncFromPivots();
      }
    });
  p.register({
    id: "explode_demo",
    label: "全船组件爆炸拆装演示",
    duration: 4,
    loop: !0,
    apply: (f) => {
      n.setExplode(0.5 - 0.5 * Math.cos(f / 4 * Math.PI * 2));
    }
  }), w();
  const g = V.propulsion, T = [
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
  ], _ = { ...ro }, M = (f) => {
    const u = typeof f.dtSec == "number" && Number.isFinite(f.dtSec) ? Math.max(0, f.dtSec) : 0, J = f.advancing !== !1;
    typeof f.ladderPitchDeg == "number" && Number.isFinite(f.ladderPitchDeg) && (_.ladder_pitch = f.ladderPitchDeg), typeof f.spudPortTravelM == "number" && Number.isFinite(f.spudPortTravelM) && (_.spud_port = f.spudPortTravelM), typeof f.spudStarboardTravelM == "number" && Number.isFinite(f.spudStarboardTravelM) && (_.spud_starboard = f.spudStarboardTravelM), typeof f.carriageTravelM == "number" && Number.isFinite(f.carriageTravelM) && (_.carriage_travel = f.carriageTravelM), typeof f.winchPortRad == "number" && Number.isFinite(f.winchPortRad) && (_.winch_port = f.winchPortRad), typeof f.winchStarboardRad == "number" && Number.isFinite(f.winchStarboardRad) && (_.winch_starboard = f.winchStarboardRad), f.winchCableBrokenPort !== void 0 && (_.winchCableBrokenPort = f.winchCableBrokenPort), f.winchCableBrokenStarboard !== void 0 && (_.winchCableBrokenStarboard = f.winchCableBrokenStarboard);
    const P = f.rudderPortDeg ?? f.rudderDeg, v = f.rudderStarboardDeg ?? f.rudderDeg;
    if (typeof P == "number" && Number.isFinite(P) && (_.rudder_port = P), typeof v == "number" && Number.isFinite(v) && (_.rudder_starboard = v), typeof f.cutterPhaseRad == "number" && Number.isFinite(f.cutterPhaseRad) ? _.cutter_spin = f.cutterPhaseRad : J && u > 0 && typeof f.cutterRpm == "number" && Number.isFinite(f.cutterRpm) && (_.cutter_spin = (Number(_.cutter_spin ?? 0) + f.cutterRpm * (lo / 60) * u) % lo), J && u > 0) {
      const A = typeof f.speedMps == "number" ? f.speedMps / 7.2 * 110 : 0, z = f.propPortRpm ?? f.propRpm ?? A, O = f.propStarboardRpm ?? f.propRpm ?? A;
      _.prop_port = Number(_.prop_port ?? 0) + z * (lo / 60) * u, _.prop_starboard = Number(_.prop_starboard ?? 0) - O * (lo / 60) * u;
    }
    a.apply(_), h?.syncFromPivots();
  }, D = Ko({
    root: c,
    registry: n,
    propulsionAnchors: T,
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
    onChannel: (f, u) => f === "winchCableBrokenPort" ? (M({ winchCableBrokenPort: u > 0 }), !0) : f === "winchCableBrokenStarboard" ? (M({ winchCableBrokenStarboard: u > 0 }), !0) : f === "cutterRpm" ? (M({ dtSec: 0.1, cutterRpm: u, advancing: !0 }), !0) : f in m ? (m[f] = u, w(), !0) : !1,
    onTelemetry: M
  });
  e?.qualityTier && D.setQualityTier(e.qualityTier);
  const y = {
    metadata: {
      shipId: "tianjing",
      title: "天鲸号绞吸挖泥船",
      loaM: V.global.hull_length,
      beamM: V.global.half_beam * 2,
      dwlOffsetM: 0,
      originNote: "Contract frame DWL x CL x hull midpoint; scene +Z bow, +X port, +Y up (matches v1.3.0 GLB)"
    },
    root: c,
    registry: n,
    animator: p,
    rig: D,
    propulsionAnchors: T,
    controls: b,
    controlValues: m,
    setControl: (f, u) => {
      m[f] = u, p.currentId() || w();
    },
    setExplode: (f) => n.setExplode(f),
    exportGLB: () => Qo(y),
    dispose: () => {
      qo(c, [s.mats]);
    }
  };
  return y;
}
export {
  Xt as createPureTianjingShip
};
