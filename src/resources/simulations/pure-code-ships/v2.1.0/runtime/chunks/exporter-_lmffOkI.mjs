import * as N from "three";
import { Box3 as qt, Matrix4 as Ct, BufferAttribute as pe, Vector3 as U, Line3 as bt, Plane as de, Vector2 as Zt, Triangle as It, BackSide as No, DoubleSide as go, REVISION as wo, Ray as or, FrontSide as wr, Vector4 as $n, Mesh as Uo, Matrix3 as Lo } from "three";
import { GLTFExporter as Oo } from "three/examples/jsm/exporters/GLTFExporter.js";
function $o(a) {
  let e = 0;
  return a.traverse((o) => {
    const i = o;
    if (!i.isMesh || !i.geometry) return;
    const s = i.geometry, c = i.isInstancedMesh ? i.count : 1, l = s.index ? s.index.count / 3 : (s.getAttribute("position")?.count ?? 0) / 3;
    e += Math.round(l * c);
  }), e;
}
class Js {
  constructor() {
    this.entries = /* @__PURE__ */ new Map(), this.order = [], this.highlightedId = null, this.originalEmissives = /* @__PURE__ */ new Map(), this.faultIdsKey = "", this.faultOriginalEmissives = /* @__PURE__ */ new Map();
  }
  register(e, o, i, s, c = [0, 0, 0], l) {
    s.name || (s.name = e), s.traverse((y) => {
      y.userData.componentId = e;
    });
    const h = {
      id: e,
      label: o,
      category: i,
      object: s,
      basePosition: s.position.clone(),
      explodeOffset: new N.Vector3(...c),
      pivot: l,
      triangleCount: $o(s),
      visible: s.visible
    };
    return this.entries.set(e, h), this.order.includes(e) || this.order.push(e), h;
  }
  list() {
    return this.order.map((e) => this.entries.get(e));
  }
  get(e) {
    return this.entries.get(e);
  }
  setExplode(e) {
    const o = Math.max(0, Math.min(1, e));
    for (const i of this.entries.values())
      i.object.position.copy(i.basePosition).addScaledVector(i.explodeOffset, o);
  }
  setVisible(e, o) {
    const i = this.entries.get(e);
    i && (i.visible = o, i.object.visible = o);
  }
  isolate(e) {
    for (const o of this.entries.values()) {
      const i = e === null || o.id === e;
      o.visible = i, o.object.visible = i;
    }
  }
  highlight(e) {
    if (this.highlightedId === e) return;
    for (const [i, s] of this.originalEmissives.entries())
      i.emissive.setHex(s.color), i.emissiveIntensity = s.intensity;
    if (this.originalEmissives.clear(), this.highlightedId = e, !e) return;
    const o = this.entries.get(e);
    o && o.object.traverse((i) => {
      const s = i;
      if (!s.isMesh) return;
      const c = Array.isArray(s.material) ? s.material : [s.material];
      for (const l of c)
        if (l && "emissive" in l && l.emissive) {
          const h = l;
          this.originalEmissives.has(h) || this.originalEmissives.set(h, {
            color: h.emissive.getHex(),
            intensity: h.emissiveIntensity
          }), h.emissive.setHex(2981375), h.emissiveIntensity = Math.max(h.emissiveIntensity, 0.55);
        }
    });
  }
  setFaultHighlight(e) {
    const o = Array.from(new Set(e.filter(Boolean))).sort(), i = o.join("|");
    if (this.faultIdsKey !== i) {
      for (const [s, c] of this.faultOriginalEmissives.entries())
        s.emissive.setHex(c.color), s.emissiveIntensity = c.intensity;
      if (this.faultOriginalEmissives.clear(), this.faultIdsKey = i, o.length !== 0)
        for (const s of o)
          for (const [c, l] of this.entries.entries()) {
            if (c !== s && !c.startsWith(`${s}@`)) continue;
            l.object.traverse((y) => {
              const w = y;
              if (!w.isMesh) return;
              const p = Array.isArray(w.material) ? w.material : [w.material];
              for (const f of p)
                if (f && "emissive" in f && f.emissive) {
                  const g = f;
                  this.faultOriginalEmissives.has(g) || this.faultOriginalEmissives.set(g, {
                    color: g.emissive.getHex(),
                    intensity: g.emissiveIntensity
                  }), g.emissive.setHex(16734751), g.emissiveIntensity = Math.max(g.emissiveIntensity, 0.72);
                }
            });
          }
    }
  }
  findComponentId(e) {
    let o = e;
    for (; o; ) {
      if (typeof o.userData?.componentId == "string")
        return o.userData.componentId;
      o = o.parent;
    }
    return null;
  }
}
function ko(a, e) {
  const o = a;
  for (const i of ["map", "roughnessMap", "metalnessMap", "normalMap", "aoMap", "emissiveMap", "alphaMap"]) {
    const s = o[i];
    s && typeof s.dispose == "function" && !e.has(s) && (e.add(s), s.dispose());
  }
  a.dispose();
}
function ms(a, e = [], o = []) {
  const i = /* @__PURE__ */ new Set(), s = /* @__PURE__ */ new Set(), c = /* @__PURE__ */ new Set();
  a.traverse((l) => {
    const h = l;
    if (h.geometry && typeof h.geometry.dispose == "function" && i.add(h.geometry), h.material) {
      const y = Array.isArray(h.material) ? h.material : [h.material];
      for (const w of y)
        w && typeof w.dispose == "function" && s.add(w);
    }
  });
  for (const l of e) {
    const h = Symbol.iterator in l ? l : Object.values(l);
    for (const y of h)
      y && typeof y.dispose == "function" && s.add(y);
  }
  for (const l of i) l.dispose();
  for (const l of s) ko(l, c);
  for (const l of o)
    for (const h of l)
      h && typeof h.dispose == "function" && !c.has(h) && (c.add(h), h.dispose());
}
class ta {
  constructor(e, o) {
    this.clips = /* @__PURE__ */ new Map(), this.order = [], this.activeId = null, this.playing = !1, this.time = 0, this.speed = 1, this.controlsRef = e, this.onReset = o;
  }
  register(e) {
    this.clips.set(e.id, e), this.order.includes(e.id) || this.order.push(e.id);
  }
  list() {
    return this.order.map((e) => this.clips.get(e));
  }
  currentId() {
    return this.activeId;
  }
  isPlaying() {
    return this.playing;
  }
  getTime() {
    return this.time;
  }
  getSpeed() {
    return this.speed;
  }
  play(e) {
    if (!e) {
      this.reset();
      return;
    }
    const o = this.clips.get(e);
    o && (this.activeId !== e && (this.reset(), this.activeId = e), this.playing = !0, o.apply(this.time, this.controlsRef));
  }
  pause() {
    this.playing = !1;
  }
  setTime(e) {
    if (!this.activeId) return;
    const o = this.clips.get(this.activeId);
    if (!o) return;
    const i = Math.max(0.01, o.duration);
    this.time = o.loop ? (e % i + i) % i : Math.max(0, Math.min(i, e)), o.apply(this.time, this.controlsRef);
  }
  setSpeed(e) {
    this.speed = Math.max(0.1, Math.min(4, e));
  }
  update(e) {
    if (!this.playing || !this.activeId) return;
    const o = this.clips.get(this.activeId);
    o && (this.time += e * this.speed, o.loop ? this.time = this.time % Math.max(0.01, o.duration) : this.time >= o.duration && (this.time = o.duration, this.playing = !1), o.apply(this.time, this.controlsRef));
  }
  reset() {
    this.playing = !1, this.time = 0, this.activeId = null, this.onReset?.();
  }
}
const vo = 0, Ho = 1, qo = 2, vr = 2, Me = 1.25, dr = 1, Et = 32, wt = Et / 4, xo = 65535, le = Math.pow(2, -24), ir = Symbol("SKIP_GENERATION"), Ao = {
  strategy: vo,
  maxDepth: 40,
  targetLeafSize: 10,
  useSharedArrayBuffer: !1,
  setBoundingBox: !0,
  onProgress: null,
  indirect: !1,
  verbose: !0,
  range: null,
  [ir]: !1
};
function ft(a, e, o) {
  return o.min.x = e[a], o.min.y = e[a + 1], o.min.z = e[a + 2], o.max.x = e[a + 3], o.max.y = e[a + 4], o.max.z = e[a + 5], o;
}
function Qe(a) {
  let e = -1, o = -1 / 0;
  for (let i = 0; i < 3; i++) {
    const s = a[i + 3] - a[i];
    s > o && (o = s, e = i);
  }
  return e;
}
function xr(a, e, o) {
  for (let i = 0; i < 3; i++) {
    const s = e[a + 2 * i], c = e[a + 2 * i + 1], l = s - c, h = s + c;
    l < o[i] && (o[i] = l), h > o[i + 3] && (o[i + 3] = h);
  }
}
function _e(a) {
  const e = a[3] - a[0], o = a[4] - a[1], i = a[5] - a[2];
  return 2 * (e * o + o * i + i * e);
}
function yt(a, e) {
  return e[a + 15] === xo;
}
function xt(a, e) {
  return e[a + 6];
}
function Mt(a, e) {
  return e[a + 14];
}
function vt(a) {
  return a + wt;
}
function dt(a, e) {
  const o = e[a + 6];
  return a + o * wt;
}
function sr(a, e) {
  return e[a + 7];
}
function Te(a, e, o, i, s) {
  let c = 1 / 0, l = 1 / 0, h = 1 / 0, y = -1 / 0, w = -1 / 0, p = -1 / 0, f = 1 / 0, g = 1 / 0, u = 1 / 0, A = -1 / 0, I = -1 / 0, S = -1 / 0;
  const B = a.offset || 0;
  for (let _ = (e - B) * 6, r = (e + o - B) * 6; _ < r; _ += 6) {
    const t = a[_ + 0], v = a[_ + 1], n = t - v, E = t + v;
    n < c && (c = n), E > y && (y = E), t < f && (f = t), t > A && (A = t);
    const T = a[_ + 2], d = a[_ + 3], x = T - d, M = T + d;
    x < l && (l = x), M > w && (w = M), T < g && (g = T), T > I && (I = T);
    const b = a[_ + 4], P = a[_ + 5], C = b - P, D = b + P;
    C < h && (h = C), D > p && (p = D), b < u && (u = b), b > S && (S = b);
  }
  i[0] = c, i[1] = l, i[2] = h, i[3] = y, i[4] = w, i[5] = p, s[0] = f, s[1] = g, s[2] = u, s[3] = A, s[4] = I, s[5] = S;
}
const $t = 8, ar = 8, Se = /* @__PURE__ */ new Int32Array($t), Ot = /* @__PURE__ */ new Float32Array($t * 6), pn = /* @__PURE__ */ new Float32Array($t * 6), Ft = /* @__PURE__ */ new Float32Array(6), kn = /* @__PURE__ */ new Float32Array(6), Qt = /* @__PURE__ */ new Int32Array(ar), Ar = /* @__PURE__ */ new Float32Array(ar * 6);
function Go(a, e, o, i) {
  for (let s = 0; s < 3; s++) {
    const c = e[a + 2 * s], l = e[a + 2 * s + 1], h = c - l, y = c + l;
    h < o[i + s] && (o[i + s] = h), y > o[i + s + 3] && (o[i + s + 3] = y);
  }
}
function br(a, e) {
  const o = a[e + 3] - a[e], i = a[e + 4] - a[e + 1], s = a[e + 5] - a[e + 2];
  return 2 * (o * i + i * s + s * o);
}
function Xo(a, e, o, i, s, c) {
  let l = -1, h = 0;
  if (c === vo)
    l = Qe(e), l !== -1 && (h = (e[l] + e[l + 3]) / 2);
  else if (c === Ho)
    l = Qe(a), l !== -1 && (h = Wo(o, i, s, l));
  else if (c === qo) {
    const y = _e(a);
    let w = Me * s;
    const p = o.offset || 0, f = (i - p) * 6, g = (i + s - p) * 6;
    for (let u = 0; u < 3; u++) {
      const A = e[u], B = (e[u + 3] - A) / $t;
      if (s < ar) {
        for (let _ = 0; _ < s; _++) {
          const r = f + _ * 6, t = o[r + 2 * u];
          let v = _;
          for (; v > 0 && o[Qt[v - 1] + 2 * u] > t; )
            Qt[v] = Qt[v - 1], v--;
          Qt[v] = r;
        }
        for (let _ = 0; _ < 3; _++)
          Ft[_] = 1 / 0, Ft[_ + 3] = -1 / 0, kn[_] = 1 / 0, kn[_ + 3] = -1 / 0;
        for (let _ = s - 1; _ >= 0; _--)
          xr(Qt[_], o, kn), Ar.set(kn, _ * 6);
        for (let _ = 0; _ < s - 1; _++) {
          xr(Qt[_], o, Ft);
          const r = o[Qt[_ + 1] + 2 * u];
          if (o[Qt[_] + 2 * u] === r)
            continue;
          const t = _ + 1, v = s - t, n = _e(Ft) / y, E = br(Ar, t * 6) / y, T = dr + Me * (n * t + E * v);
          T < w && (l = u, w = T, h = r);
        }
      } else {
        for (let t = 0; t < $t; t++) {
          Se[t] = 0;
          for (let v = 0; v < 3; v++)
            Ot[t * 6 + v] = 1 / 0, Ot[t * 6 + v + 3] = -1 / 0;
        }
        for (let t = f; t < g; t += 6) {
          let E = ~~((o[t + 2 * u] - A) / B);
          E >= $t && (E = $t - 1), Se[E]++, Go(t, o, Ot, E * 6);
        }
        const _ = ($t - 1) * 6;
        for (let t = 0; t < 6; t++)
          pn[_ + t] = Ot[_ + t];
        for (let t = $t - 2; t >= 0; t--) {
          const v = t * 6, n = v + 6;
          for (let E = 0; E < 3; E++)
            pn[v + E] = Math.min(Ot[v + E], pn[n + E]), pn[v + E + 3] = Math.max(Ot[v + E + 3], pn[n + E + 3]);
        }
        let r = 0;
        for (let t = 0; t < $t - 1; t++) {
          const v = t * 6, n = Se[t];
          if (n !== 0)
            for (let M = 0; M < 3; M++)
              r === 0 ? (Ft[M] = Ot[v + M], Ft[M + 3] = Ot[v + M + 3]) : (Ft[M] = Math.min(Ft[M], Ot[v + M]), Ft[M + 3] = Math.max(Ft[M + 3], Ot[v + M + 3]));
          r += n;
          let E = 0, T = 0;
          r !== 0 && (E = _e(Ft) / y);
          const d = s - r;
          d !== 0 && (T = br(pn, v + 6) / y);
          const x = dr + Me * (E * r + T * d);
          x < w && (l = u, w = x, h = A + B + t * B);
        }
      }
    }
  } else typeof c == "function" ? { axis: l, pos: h } = c(a, e, o, i, s, o.offset) : console.warn(`BVH: Invalid build strategy value ${c} used.`);
  return { axis: l, pos: h };
}
function Wo(a, e, o, i) {
  let s = 0;
  const c = a.offset;
  for (let l = e, h = e + o; l < h; l++)
    s += a[(l - c) * 6 + i * 2];
  return s / o;
}
function Yo(a, e, o, i, s, c) {
  let l = i, h = i + s - 1;
  const y = c.pos, w = c.axis * 2, p = o.offset || 0;
  for (; ; ) {
    for (; l <= h && o[(l - p) * 6 + w] < y; )
      l++;
    for (; l <= h && o[(h - p) * 6 + w] >= y; )
      h--;
    if (l < h) {
      for (let f = 0; f < e; f++) {
        let g = a[l * e + f];
        a[l * e + f] = a[h * e + f], a[h * e + f] = g;
      }
      for (let f = 0; f < 6; f++) {
        const g = l - p, u = h - p, A = o[g * 6 + f];
        o[g * 6 + f] = o[u * 6 + f], o[u * 6 + f] = A;
      }
      l++, h--;
    } else
      return l;
  }
}
const Zo = Math.pow(2, 32), yn = /* @__PURE__ */ new Float32Array(6), Hn = /* @__PURE__ */ new Float32Array(6);
function jo(a, e, o, i, s, c) {
  const {
    maxDepth: l,
    verbose: h,
    targetLeafSize: y,
    _strictLeafSize: w = 1 / 0,
    strategy: p,
    onProgress: f,
    useSharedArrayBuffer: g = !1
  } = s, u = a.primitiveBuffer, A = a.primitiveBufferStride, I = g ? SharedArrayBuffer : ArrayBuffer, S = new I(Et * Math.max(1, 2 * Math.ceil(i) - 1)), B = new Float32Array(S), _ = new Uint32Array(S), r = new Uint16Array(S);
  let t = 0, v = !1;
  return Te(e, o, i, yn, Hn), T(o, i, 0), S.slice(0, t * Et);
  function n(d) {
    f && f((d - c.offset) / c.count);
  }
  function E(d, x, M) {
    const b = d * 2;
    _[d + 6] = x, r[b + 14] = M, r[b + 15] = xo, n(x + M);
  }
  function T(d, x, M) {
    const b = t++, P = b * wt;
    B.set(yn, P), !v && M >= l && (v = !0, h && console.warn(`BVH: Max depth of ${l} reached when generating BVH. Consider increasing maxDepth.`));
    const C = x > w;
    if (x <= y && !C || M >= l) {
      E(P, d, x);
      return;
    }
    const D = Xo(yn, Hn, e, d, x, p);
    let z = D.axis === -1 ? -1 : Yo(u, A, e, d, x, D);
    if (D.axis === -1 || z === d || z === d + x) {
      if (!C) {
        E(P, d, x);
        return;
      }
      D.axis = Math.max(0, Qe(yn)), z = d + Math.max(1, Math.floor(x / 2));
    }
    _[P + 7] = D.axis;
    const R = z - d;
    Te(e, d, R, yn, Hn), T(d, R, M + 1);
    const V = t - b;
    if (V > Zo)
      throw new Error("MeshBVH: Cannot store relative child node offset greater than 32 bits.");
    _[P + 6] = V;
    const F = x - R;
    Te(e, z, F, yn, Hn), T(z, F, M + 1);
  }
}
function Qo(a, e) {
  const o = a.getRootRanges(e.range), i = o[0], s = o[o.length - 1], c = {
    offset: i.offset,
    count: s.offset + s.count - i.offset
  }, l = new Float32Array(6 * c.count);
  l.offset = c.offset, a.computePrimitiveBounds(c.offset, c.count, l), a._roots = o.map((h) => jo(a, l, h.offset, h.count, e, c));
}
class cr {
  constructor(e) {
    this._getNewPrimitive = e, this._primitives = [];
  }
  getPrimitive() {
    const e = this._primitives;
    return e.length === 0 ? this._getNewPrimitive() : e.pop();
  }
  releasePrimitive(e) {
    this._primitives.push(e);
  }
}
class Ko {
  constructor() {
    this.float32Array = null, this.uint16Array = null, this.uint32Array = null;
    const e = [];
    let o = null;
    this.setBuffer = (i) => {
      o && e.push(o), o = i, this.float32Array = new Float32Array(i), this.uint16Array = new Uint16Array(i), this.uint32Array = new Uint32Array(i);
    }, this.clearBuffer = () => {
      o = null, this.float32Array = null, this.uint16Array = null, this.uint32Array = null, e.length !== 0 && this.setBuffer(e.pop());
    };
  }
}
const rt = /* @__PURE__ */ new Ko();
let nn, Bn;
const gn = [], qn = /* @__PURE__ */ new cr(() => new qt());
function Jo(a, e, o, i, s, c) {
  nn = qn.getPrimitive(), Bn = qn.getPrimitive(), gn.push(nn, Bn), rt.setBuffer(a._roots[e]);
  const l = Ke(0, a.geometry, o, i, s, c);
  rt.clearBuffer(), qn.releasePrimitive(nn), qn.releasePrimitive(Bn), gn.pop(), gn.pop();
  const h = gn.length;
  return h > 0 && (Bn = gn[h - 1], nn = gn[h - 2]), l;
}
function Ke(a, e, o, i, s = null, c = 0, l = 0) {
  const { float32Array: h, uint16Array: y, uint32Array: w } = rt;
  let p = a * 2;
  if (yt(p, y)) {
    const g = xt(a, w), u = Mt(p, y);
    return ft(a, h, nn), i(g, u, !1, l, c + a / wt, nn);
  } else {
    let x = function(b) {
      const { uint16Array: P, uint32Array: C } = rt;
      let D = b * 2;
      for (; !yt(D, P); )
        b = vt(b), D = b * 2;
      return xt(b, C);
    }, M = function(b) {
      const { uint16Array: P, uint32Array: C } = rt;
      let D = b * 2;
      for (; !yt(D, P); )
        b = dt(b, C), D = b * 2;
      return xt(b, C) + Mt(D, P);
    };
    const g = vt(a), u = dt(a, w);
    let A = g, I = u, S, B, _, r;
    if (s && (_ = nn, r = Bn, ft(A, h, _), ft(I, h, r), S = s(_), B = s(r), B < S)) {
      A = u, I = g;
      const b = S;
      S = B, B = b, _ = r;
    }
    _ || (_ = nn, ft(A, h, _));
    const t = yt(A * 2, y), v = o(_, t, S, l + 1, c + A / wt);
    let n;
    if (v === vr) {
      const b = x(A), C = M(A) - b;
      n = i(b, C, !0, l + 1, c + A / wt, _);
    } else
      n = v && Ke(
        A,
        e,
        o,
        i,
        s,
        c,
        l + 1
      );
    if (n) return !0;
    r = Bn, ft(I, h, r);
    const E = yt(I * 2, y), T = o(r, E, B, l + 1, c + I / wt);
    let d;
    if (T === vr) {
      const b = x(I), C = M(I) - b;
      d = i(b, C, !0, l + 1, c + I / wt, r);
    } else
      d = T && Ke(
        I,
        e,
        o,
        i,
        s,
        c,
        l + 1
      );
    return !!d;
  }
}
const Ln = /* @__PURE__ */ new rt.constructor(), ye = /* @__PURE__ */ new rt.constructor(), Jt = /* @__PURE__ */ new cr(() => new qt()), wn = /* @__PURE__ */ new qt(), vn = /* @__PURE__ */ new qt(), Ie = /* @__PURE__ */ new qt(), Be = /* @__PURE__ */ new qt();
let Pe = !1;
function mo(a, e, o, i) {
  if (Pe)
    throw new Error("MeshBVH: Recursive calls to bvhcast not supported.");
  Pe = !0;
  const s = a._roots, c = e._roots;
  let l, h = 0, y = 0;
  const w = new Ct().copy(o).invert();
  for (let p = 0, f = s.length; p < f; p++) {
    Ln.setBuffer(s[p]), y = 0;
    const g = Jt.getPrimitive();
    ft(0, Ln.float32Array, g), g.applyMatrix4(w);
    for (let u = 0, A = c.length; u < A && (ye.setBuffer(c[u]), l = Lt(
      0,
      0,
      o,
      w,
      i,
      h,
      y,
      0,
      0,
      g
    ), ye.clearBuffer(), y += c[u].byteLength / Et, !l); u++)
      ;
    if (Jt.releasePrimitive(g), Ln.clearBuffer(), h += s[p].byteLength / Et, l)
      break;
  }
  return Pe = !1, l;
}
function Lt(a, e, o, i, s, c = 0, l = 0, h = 0, y = 0, w = null, p = !1) {
  let f, g;
  p ? (f = ye, g = Ln) : (f = Ln, g = ye);
  const u = f.float32Array, A = f.uint32Array, I = f.uint16Array, S = g.float32Array, B = g.uint32Array, _ = g.uint16Array, r = a * 2, t = e * 2, v = yt(r, I), n = yt(t, _);
  let E = !1;
  if (n && v)
    p ? E = s(
      xt(e, B),
      Mt(e * 2, _),
      xt(a, A),
      Mt(a * 2, I),
      y,
      l + e / wt,
      h,
      c + a / wt
    ) : E = s(
      xt(a, A),
      Mt(a * 2, I),
      xt(e, B),
      Mt(e * 2, _),
      h,
      c + a / wt,
      y,
      l + e / wt
    );
  else if (n) {
    const T = Jt.getPrimitive();
    ft(e, S, T), T.applyMatrix4(o);
    const d = vt(a), x = dt(a, A);
    ft(d, u, wn), ft(x, u, vn);
    const M = T.intersectsBox(wn), b = T.intersectsBox(vn);
    E = M && Lt(
      e,
      d,
      i,
      o,
      s,
      l,
      c,
      y,
      h + 1,
      T,
      !p
    ) || b && Lt(
      e,
      x,
      i,
      o,
      s,
      l,
      c,
      y,
      h + 1,
      T,
      !p
    ), Jt.releasePrimitive(T);
  } else {
    const T = vt(e), d = dt(e, B);
    ft(T, S, Ie), ft(d, S, Be);
    const x = w.intersectsBox(Ie), M = w.intersectsBox(Be);
    if (x && M)
      E = Lt(
        a,
        T,
        o,
        i,
        s,
        c,
        l,
        h,
        y + 1,
        w,
        p
      ) || Lt(
        a,
        d,
        o,
        i,
        s,
        c,
        l,
        h,
        y + 1,
        w,
        p
      );
    else if (x)
      if (v)
        E = Lt(
          a,
          T,
          o,
          i,
          s,
          c,
          l,
          h,
          y + 1,
          w,
          p
        );
      else {
        const b = Jt.getPrimitive();
        b.copy(Ie).applyMatrix4(o);
        const P = vt(a), C = dt(a, A);
        ft(P, u, wn), ft(C, u, vn);
        const D = b.intersectsBox(wn), z = b.intersectsBox(vn);
        E = D && Lt(
          T,
          P,
          i,
          o,
          s,
          l,
          c,
          y,
          h + 1,
          b,
          !p
        ) || z && Lt(
          T,
          C,
          i,
          o,
          s,
          l,
          c,
          y,
          h + 1,
          b,
          !p
        ), Jt.releasePrimitive(b);
      }
    else if (M)
      if (v)
        E = Lt(
          a,
          d,
          o,
          i,
          s,
          c,
          l,
          h,
          y + 1,
          w,
          p
        );
      else {
        const b = Jt.getPrimitive();
        b.copy(Be).applyMatrix4(o);
        const P = vt(a), C = dt(a, A);
        ft(P, u, wn), ft(C, u, vn);
        const D = b.intersectsBox(wn), z = b.intersectsBox(vn);
        E = D && Lt(
          d,
          P,
          i,
          o,
          s,
          l,
          c,
          y,
          h + 1,
          b,
          !p
        ) || z && Lt(
          d,
          C,
          i,
          o,
          s,
          l,
          c,
          y,
          h + 1,
          b,
          !p
        ), Jt.releasePrimitive(b);
      }
  }
  return E;
}
const Ee = new class {
  constructor() {
    let a = null, e = null, o = null, i = !1;
    this.root = null, this.buffer = null, this.uint32Array = null, this.uint16Array = null, this.setBVH = (c, l) => {
      if (i)
        throw new Error("BVHTraversalHelper: cannot call setBVH during an active traversal.");
      this.root = l, this.buffer = a = c._roots[l], this.uint16Array = o = new Uint16Array(a), this.uint32Array = e = new Uint32Array(a);
    }, this.reset = () => {
      this.root = null, this.buffer = a = null, this.uint16Array = o = null, this.uint32Array = e = null;
    }, this.getRangeStart = (c) => {
      let l = c * 2;
      for (; !yt(l, o); )
        c = vt(c), l = c * 2;
      return xt(c, e);
    }, this.getRangeEnd = (c) => {
      let l = c * 2;
      for (; !yt(l, o); )
        c = dt(c, e), l = c * 2;
      return xt(c, e) + Mt(l, o);
    };
    const s = (c, l, h) => {
      const y = l * 2, w = yt(y, o);
      if (!c(h, w, l) && !w) {
        const f = vt(l), g = dt(l, e);
        s(c, f, h + 1), s(c, g, h + 1);
      }
    };
    this.traverseBuffer = (c) => {
      if (i)
        throw new Error("BVHTraversalHelper: cannot start a traversal during an active traversal.");
      i = !0;
      try {
        s(c, 0, 0);
      } finally {
        i = !1;
      }
    }, this.traverse = (c) => {
      this.traverseBuffer((l, h, y) => {
        if (h) {
          const w = y * 2, p = e[y + 6], f = o[w + 14];
          return c(l, h, new Float32Array(a, y * 4, 6), p, f);
        } else {
          const w = sr(y, e);
          return c(l, h, new Float32Array(a, y * 4, 6), w);
        }
      });
    };
  }
}(), ti = "0.10.0", Mr = /* @__PURE__ */ new qt(), dn = /* @__PURE__ */ new Float32Array(6);
typeof window < "u" && (window.__THREE_MESH_BVH__ ? console.warn("three-mesh-bvh: Multiple instances of three-mesh-bvh being imported.") : window.__THREE_MESH_BVH__ = ti);
class ni {
  constructor() {
    this._roots = null, this.primitiveBuffer = null, this.primitiveBufferStride = null;
  }
  init(e) {
    e = {
      ...Ao,
      ...e
    }, Qo(this, e);
  }
  getRootRanges() {
    throw new Error("BVH: getRootRanges() not implemented");
  }
  // write the i-th primitive bounds in a 6-value min / max format to the buffer
  // starting at the given "writeOffset"
  writePrimitiveBounds() {
    throw new Error("BVH: writePrimitiveBounds() not implemented");
  }
  // writes the union bounds of all primitives in the given range in a min / max format
  // to the buffer
  writePrimitiveRangeBounds(e, o, i, s) {
    let c = 1 / 0, l = 1 / 0, h = 1 / 0, y = -1 / 0, w = -1 / 0, p = -1 / 0;
    for (let f = e, g = e + o; f < g; f++) {
      this.writePrimitiveBounds(f, dn, 0);
      const [u, A, I, S, B, _] = dn;
      u < c && (c = u), S > y && (y = S), A < l && (l = A), B > w && (w = B), I < h && (h = I), _ > p && (p = _);
    }
    return i[s + 0] = c, i[s + 1] = l, i[s + 2] = h, i[s + 3] = y, i[s + 4] = w, i[s + 5] = p, i;
  }
  computePrimitiveBounds(e, o, i) {
    const s = i.offset || 0;
    for (let c = e, l = e + o; c < l; c++) {
      this.writePrimitiveBounds(c, dn, 0);
      const [h, y, w, p, f, g] = dn, u = (h + p) / 2, A = (y + f) / 2, I = (w + g) / 2, S = (p - h) / 2, B = (f - y) / 2, _ = (g - w) / 2, r = (c - s) * 6;
      i[r + 0] = u, i[r + 1] = S + (Math.abs(u) + S) * le, i[r + 2] = A, i[r + 3] = B + (Math.abs(A) + B) * le, i[r + 4] = I, i[r + 5] = _ + (Math.abs(I) + _) * le;
    }
    return i;
  }
  /**
   * Adjusts all primitive offsets stored in the BVH leaf nodes by the given value. Useful when
   * geometry buffers have been shifted or compacted (e.g. when merging geometries).
   * @param {number} offset
   */
  shiftPrimitiveOffsets(e) {
    let o = this._indirectBuffer;
    if (o) {
      if (o.BYTES_PER_ELEMENT === 2 && o.some((i) => i + e >= 2 ** 16)) {
        const i = o.buffer.constructor;
        o = new Uint32Array(new i(4 * o.length)), o.set(this._indirectBuffer), this._indirectBuffer = o;
      }
      for (let i = 0, s = o.length; i < s; i++)
        o[i] += e;
    } else {
      const i = this._roots;
      for (let s = 0; s < i.length; s++) {
        const c = i[s], l = new Uint32Array(c), h = new Uint16Array(c), y = c.byteLength / Et;
        for (let w = 0; w < y; w++) {
          const p = wt * w, f = 2 * p;
          yt(f, h) && (l[p + 6] += e);
        }
      }
    }
  }
  /**
   * Traverses all nodes of the BVH, invoking a callback for each node.
   *
   * For leaf nodes the callback receives `( depth, isLeaf, boundingData, offset, count )`.
   * For internal nodes it receives `( depth, isLeaf, boundingData, splitAxis )` and may
   * return `true` to stop descending into that node's children.
   *
   * @param {Function} callback
   * @param {number} [rootIndex=0]
   */
  traverse(e, o = 0) {
    Ee.setBVH(this, o), Ee.traverse(e), Ee.reset();
  }
  /**
   * Refits all BVH node bounds to reflect the current primitive positions. Faster than
   * rebuilding the BVH but produces a less optimal tree after large vertex deformations.
   */
  refit() {
    const e = this._roots;
    for (let o = 0, i = e.length; o < i; o++) {
      const s = e[o], c = new Uint32Array(s), l = new Uint16Array(s), h = new Float32Array(s), y = s.byteLength / Et;
      for (let w = y - 1; w >= 0; w--) {
        const p = w * wt, f = p * 2;
        if (yt(f, l)) {
          const u = xt(p, c), A = Mt(f, l);
          this.writePrimitiveRangeBounds(u, A, dn, 0), h.set(dn, p);
        } else {
          const u = vt(p), A = dt(p, c);
          for (let I = 0; I < 3; I++) {
            const S = h[u + I], B = h[u + I + 3], _ = h[A + I], r = h[A + I + 3];
            h[p + I] = S < _ ? S : _, h[p + I + 3] = B > r ? B : r;
          }
        }
      }
    }
  }
  /**
   * Computes the axis-aligned bounding box of all primitives in the BVH.
   * @param {Box3} target - Target box to write the result into.
   * @returns {Box3}
   */
  getBoundingBox(e) {
    return e.makeEmpty(), this._roots.forEach((i) => {
      ft(0, new Float32Array(i), Mr), e.union(Mr);
    }), e;
  }
  /**
   * A generalized traversal function for performing spatial queries against the BVH. Returns
   * `true` as soon as a primitive has been reported as intersected. The tree is traversed
   * depth-first; `boundsTraverseOrder` controls which child is visited first. Returning
   * `CONTAINED` from `intersectsBounds` skips further child traversal and intersects all
   * primitives in that subtree immediately.
   *
   * @param {Object} callbacks
   * @param {IntersectsBoundsCallback} callbacks.intersectsBounds
   * @param {IntersectsRangeCallback} [callbacks.intersectsRange]
   * @param {BoundsTraverseOrderCallback} [callbacks.boundsTraverseOrder]
   * @returns {boolean}
   */
  // TODO: see if we can get rid of "iterateFunc" here as well as the primitive so the function
  // API aligns with the "shapecast" implementation
  shapecast(e) {
    let {
      boundsTraverseOrder: o,
      intersectsBounds: i,
      intersectsRange: s,
      intersectsPrimitive: c,
      scratchPrimitive: l,
      iterate: h
    } = e;
    if (s && c) {
      const f = s;
      s = (g, u, A, I, S) => f(g, u, A, I, S) ? !0 : h(g, u, this, c, A, I, l);
    } else s || (c ? s = (f, g, u, A) => h(f, g, this, c, u, A, l) : s = (f, g, u) => u);
    let y = !1, w = 0;
    const p = this._roots;
    for (let f = 0, g = p.length; f < g; f++) {
      const u = p[f];
      if (y = Jo(this, f, i, s, o, w), y)
        break;
      w += u.byteLength / Et;
    }
    return y;
  }
  /**
   * Simultaneously traverses two BVH structures to find intersecting primitive pairs. Returns
   * `true` as soon as any intersection is reported. Both trees are traversed depth-first with
   * alternating descent. `matrixToLocal` transforms `otherBvh` into the local space of this BVH.
   *
   * @param {BVH} otherBvh
   * @param {Matrix4} matrixToLocal
   * @param {Object} callbacks
   * @param {IntersectsRangesCallback} callbacks.intersectsRanges
   * @returns {boolean}
   */
  bvhcast(e, o, i) {
    let { intersectsRanges: s } = i;
    return mo(this, e, o, s);
  }
}
function ei() {
  return typeof SharedArrayBuffer < "u";
}
function lr(a) {
  return a.index ? a.index.count : a.attributes.position.count;
}
function xe(a) {
  return lr(a) / 3;
}
function ri(a, e = ArrayBuffer) {
  return a > 65535 ? new Uint32Array(new e(4 * a)) : new Uint16Array(new e(2 * a));
}
function oi(a, e) {
  if (!a.index) {
    const o = a.attributes.position.count, i = e.useSharedArrayBuffer ? SharedArrayBuffer : ArrayBuffer, s = ri(o, i);
    a.setIndex(new pe(s, 1));
    for (let c = 0; c < o; c++)
      s[c] = c;
  }
}
function ii(a, e, o) {
  const i = lr(a) / o, s = e || a.drawRange, c = s.start / o, l = (s.start + s.count) / o, h = Math.max(0, c), y = Math.min(i, l) - h;
  return {
    offset: Math.floor(h),
    count: Math.floor(y)
  };
}
function si(a, e) {
  return a.groups.map((o) => ({
    offset: o.start / e,
    count: o.count / e
  }));
}
function _r(a, e, o) {
  const i = ii(a, e, o), s = si(a, o);
  if (!s.length)
    return [i];
  const c = [], l = i.offset, h = i.offset + i.count, y = lr(a) / o, w = [];
  for (const g of s) {
    const { offset: u, count: A } = g, I = u, S = isFinite(A) ? A : y - u, B = u + S;
    I < h && B > l && (w.push({ pos: Math.max(l, I), isStart: !0 }), w.push({ pos: Math.min(h, B), isStart: !1 }));
  }
  w.sort((g, u) => g.pos !== u.pos ? g.pos - u.pos : g.type === "end" ? -1 : 1);
  let p = 0, f = null;
  for (const g of w) {
    const u = g.pos;
    p !== 0 && u !== f && c.push({
      offset: f,
      count: u - f
    }), p += g.isStart ? 1 : -1, f = u;
  }
  return c;
}
function ai(a, e) {
  const o = a[a.length - 1], i = o.offset + o.count > 2 ** 16, s = a.reduce((w, p) => w + p.count, 0), c = i ? 4 : 2, l = e ? new SharedArrayBuffer(s * c) : new ArrayBuffer(s * c), h = i ? new Uint32Array(l) : new Uint16Array(l);
  let y = 0;
  for (let w = 0; w < a.length; w++) {
    const { offset: p, count: f } = a[w];
    for (let g = 0; g < f; g++)
      h[y + g] = p + g;
    y += f;
  }
  return h;
}
class ci extends ni {
  /**
   * Whether the BVH was built in indirect mode.
   * @type {boolean}
   * @readonly
   */
  get indirect() {
    return !!this._indirectBuffer;
  }
  get primitiveStride() {
    return null;
  }
  get primitiveBufferStride() {
    return this.indirect ? 1 : this.primitiveStride;
  }
  set primitiveBufferStride(e) {
  }
  get primitiveBuffer() {
    return this.indirect ? this._indirectBuffer : this.geometry.index.array;
  }
  set primitiveBuffer(e) {
  }
  constructor(e, o = {}) {
    if (e.isBufferGeometry) {
      if (e.index && e.index.isInterleavedBufferAttribute)
        throw new Error("BVH: InterleavedBufferAttribute is not supported for the index attribute.");
    } else throw new Error("BVH: Only BufferGeometries are supported.");
    if (o.useSharedArrayBuffer && !ei())
      throw new Error("BVH: SharedArrayBuffer is not available.");
    super(), this.geometry = e, this.resolvePrimitiveIndex = o.indirect ? (i) => this._indirectBuffer[i] : (i) => i, this.primitiveBuffer = null, this.primitiveBufferStride = null, this._indirectBuffer = null, o = {
      ...Ao,
      ...o
    }, o[ir] || this.init(o);
  }
  init(e) {
    const { geometry: o, primitiveStride: i } = this;
    if (e.indirect) {
      const s = _r(o, e.range, i), c = ai(s, e.useSharedArrayBuffer);
      this._indirectBuffer = c;
    } else
      oi(o, e);
    super.init(e), !o.boundingBox && e.setBoundingBox && (o.boundingBox = this.getBoundingBox(new qt()));
  }
  // Abstract methods to be implemented by subclasses
  getRootRanges(e) {
    return this.indirect ? [{ offset: 0, count: this._indirectBuffer.length }] : _r(this.geometry, e, this.primitiveStride);
  }
  raycastObject3D() {
    throw new Error("BVH: raycastObject3D() not implemented");
  }
}
class jt {
  constructor() {
    this.min = 1 / 0, this.max = -1 / 0;
  }
  setFromPointsField(e, o) {
    let i = 1 / 0, s = -1 / 0;
    for (let c = 0, l = e.length; c < l; c++) {
      const y = e[c][o];
      i = y < i ? y : i, s = y > s ? y : s;
    }
    this.min = i, this.max = s;
  }
  setFromPoints(e, o) {
    let i = 1 / 0, s = -1 / 0;
    for (let c = 0, l = o.length; c < l; c++) {
      const h = o[c], y = e.dot(h);
      i = y < i ? y : i, s = y > s ? y : s;
    }
    this.min = i, this.max = s;
  }
  isSeparated(e) {
    return this.min > e.max || e.min > this.max;
  }
}
jt.prototype.setFromBox = /* @__PURE__ */ (function() {
  const a = /* @__PURE__ */ new U();
  return function(o, i) {
    const s = i.min, c = i.max;
    let l = 1 / 0, h = -1 / 0;
    for (let y = 0; y <= 1; y++)
      for (let w = 0; w <= 1; w++)
        for (let p = 0; p <= 1; p++) {
          a.x = s.x * y + c.x * (1 - y), a.y = s.y * w + c.y * (1 - w), a.z = s.z * p + c.z * (1 - p);
          const f = o.dot(a);
          l = Math.min(f, l), h = Math.max(f, h);
        }
    this.min = l, this.max = h;
  };
})();
const li = /* @__PURE__ */ (function() {
  const a = /* @__PURE__ */ new U(), e = /* @__PURE__ */ new U(), o = /* @__PURE__ */ new U();
  return function(s, c, l) {
    const h = s.start, y = a, w = c.start, p = e;
    o.subVectors(h, w), a.subVectors(s.end, s.start), e.subVectors(c.end, c.start);
    const f = o.dot(p), g = p.dot(y), u = p.dot(p), A = o.dot(y), S = y.dot(y) * u - g * g;
    let B, _;
    S !== 0 ? B = (f * g - A * u) / S : B = 0, _ = (f + B * g) / u, l.x = B, l.y = _;
  };
})(), ur = /* @__PURE__ */ (function() {
  const a = /* @__PURE__ */ new Zt(), e = /* @__PURE__ */ new U(), o = /* @__PURE__ */ new U();
  return function(s, c, l, h) {
    li(s, c, a);
    let y = a.x, w = a.y;
    if (y >= 0 && y <= 1 && w >= 0 && w <= 1) {
      s.at(y, l), c.at(w, h);
      return;
    } else if (y >= 0 && y <= 1) {
      w < 0 ? c.at(0, h) : c.at(1, h), s.closestPointToPoint(h, !0, l);
      return;
    } else if (w >= 0 && w <= 1) {
      y < 0 ? s.at(0, l) : s.at(1, l), c.closestPointToPoint(l, !0, h);
      return;
    } else {
      let p;
      y < 0 ? p = s.start : p = s.end;
      let f;
      w < 0 ? f = c.start : f = c.end;
      const g = e, u = o;
      if (s.closestPointToPoint(f, !0, e), c.closestPointToPoint(p, !0, o), g.distanceToSquared(f) <= u.distanceToSquared(p)) {
        l.copy(g), h.copy(f);
        return;
      } else {
        l.copy(p), h.copy(u);
        return;
      }
    }
  };
})(), ui = /* @__PURE__ */ (function() {
  const a = /* @__PURE__ */ new U(), e = /* @__PURE__ */ new U(), o = /* @__PURE__ */ new de(), i = /* @__PURE__ */ new bt();
  return function(c, l) {
    const { radius: h, center: y } = c, { a: w, b: p, c: f } = l;
    if (i.start = w, i.end = p, i.closestPointToPoint(y, !0, a).distanceTo(y) <= h || (i.start = w, i.end = f, i.closestPointToPoint(y, !0, a).distanceTo(y) <= h) || (i.start = p, i.end = f, i.closestPointToPoint(y, !0, a).distanceTo(y) <= h)) return !0;
    const I = l.getPlane(o);
    if (Math.abs(I.distanceToPoint(y)) <= h) {
      const B = I.projectPoint(y, e);
      if (l.containsPoint(B)) return !0;
    }
    return !1;
  };
})(), hi = ["x", "y", "z"], Yt = 1e-15, Tr = Yt * Yt;
function Rt(a) {
  return Math.abs(a) < Yt;
}
class Bt extends It {
  constructor(...e) {
    super(...e), this.isExtendedTriangle = !0, this.satAxes = new Array(4).fill().map(() => new U()), this.satBounds = new Array(4).fill().map(() => new jt()), this.points = [this.a, this.b, this.c], this.plane = new de(), this.isDegenerateIntoSegment = !1, this.isDegenerateIntoPoint = !1, this.degenerateSegment = new bt(), this.needsUpdate = !0;
  }
  /**
   * Returns whether the triangle intersects the given sphere.
   * @param {Sphere} sphere
   * @returns {boolean}
   */
  intersectsSphere(e) {
    return ui(e, this);
  }
  update() {
    const e = this.a, o = this.b, i = this.c, s = this.points, c = this.satAxes, l = this.satBounds, h = c[0], y = l[0];
    this.getNormal(h), y.setFromPoints(h, s);
    const w = c[1], p = l[1];
    w.subVectors(e, o), p.setFromPoints(w, s);
    const f = c[2], g = l[2];
    f.subVectors(o, i), g.setFromPoints(f, s);
    const u = c[3], A = l[3];
    u.subVectors(i, e), A.setFromPoints(u, s);
    const I = w.length(), S = f.length(), B = u.length();
    this.isDegenerateIntoPoint = !1, this.isDegenerateIntoSegment = !1, I < Yt ? S < Yt || B < Yt ? this.isDegenerateIntoPoint = !0 : (this.isDegenerateIntoSegment = !0, this.degenerateSegment.start.copy(e), this.degenerateSegment.end.copy(i)) : S < Yt ? B < Yt ? this.isDegenerateIntoPoint = !0 : (this.isDegenerateIntoSegment = !0, this.degenerateSegment.start.copy(o), this.degenerateSegment.end.copy(e)) : B < Yt && (this.isDegenerateIntoSegment = !0, this.degenerateSegment.start.copy(i), this.degenerateSegment.end.copy(o)), this.plane.setFromNormalAndCoplanarPoint(h, e), this.needsUpdate = !1;
  }
}
Bt.prototype.closestPointToSegment = /* @__PURE__ */ (function() {
  const a = /* @__PURE__ */ new U(), e = /* @__PURE__ */ new U(), o = /* @__PURE__ */ new bt();
  return function(s, c = null, l = null) {
    this.needsUpdate && this.update();
    const { start: h, end: y } = s, w = this.points;
    let p, f = 1 / 0;
    const g = this.plane.distanceToPoint(h), u = this.plane.distanceToPoint(y);
    if (g * u < 0 && this.plane.intersectLine(s, a) !== null && this.containsPoint(a))
      return c && c.copy(a), l && l.copy(a), 0;
    for (let A = 0; A < 3; A++) {
      const I = (A + 1) % 3;
      o.start.copy(w[A]), o.end.copy(w[I]), ur(o, s, a, e), p = a.distanceToSquared(e), p < f && (f = p, c && c.copy(a), l && l.copy(e));
    }
    return this.closestPointToPoint(h, a), p = h.distanceToSquared(a), p < f && (f = p, c && c.copy(a), l && l.copy(h)), this.closestPointToPoint(y, a), p = y.distanceToSquared(a), p < f && (f = p, c && c.copy(a), l && l.copy(y)), Math.sqrt(f);
  };
})();
Bt.prototype.intersectsTriangle = /* @__PURE__ */ (function() {
  const a = /* @__PURE__ */ new Bt(), e = /* @__PURE__ */ new jt(), o = /* @__PURE__ */ new jt(), i = /* @__PURE__ */ new U(), s = /* @__PURE__ */ new U(), c = /* @__PURE__ */ new U(), l = /* @__PURE__ */ new U(), h = /* @__PURE__ */ new bt(), y = /* @__PURE__ */ new bt(), w = /* @__PURE__ */ new U(), p = /* @__PURE__ */ new Zt(), f = /* @__PURE__ */ new Zt();
  function g(r, t, v, n) {
    const E = i;
    !r.isDegenerateIntoPoint && !r.isDegenerateIntoSegment ? E.copy(r.plane.normal) : E.copy(t.plane.normal);
    const T = r.satBounds, d = r.satAxes;
    for (let b = 1; b < 4; b++) {
      const P = T[b], C = d[b];
      if (e.setFromPoints(C, t.points), P.isSeparated(e) || (l.copy(E).cross(C), e.setFromPoints(l, r.points), o.setFromPoints(l, t.points), e.isSeparated(o))) return !1;
    }
    const x = t.satBounds, M = t.satAxes;
    for (let b = 1; b < 4; b++) {
      const P = x[b], C = M[b];
      if (e.setFromPoints(C, r.points), P.isSeparated(e) || (l.crossVectors(E, C), e.setFromPoints(l, r.points), o.setFromPoints(l, t.points), e.isSeparated(o))) return !1;
    }
    return v && (n || console.warn("ExtendedTriangle.intersectsTriangle: Triangles are coplanar which does not support an output edge. Setting edge to 0, 0, 0."), v.start.set(0, 0, 0), v.end.set(0, 0, 0)), !0;
  }
  function u(r, t, v, n, E, T, d, x, M, b, P) {
    let C = d / (d - x);
    b.x = n + (E - n) * C, P.start.subVectors(t, r).multiplyScalar(C).add(r), C = d / (d - M), b.y = n + (T - n) * C, P.end.subVectors(v, r).multiplyScalar(C).add(r);
  }
  function A(r, t, v, n, E, T, d, x, M, b, P) {
    if (E > 0)
      u(r.c, r.a, r.b, n, t, v, M, d, x, b, P);
    else if (T > 0)
      u(r.b, r.a, r.c, v, t, n, x, d, M, b, P);
    else if (x * M > 0 || d != 0)
      u(r.a, r.b, r.c, t, v, n, d, x, M, b, P);
    else if (x != 0)
      u(r.b, r.a, r.c, v, t, n, x, d, M, b, P);
    else if (M != 0)
      u(r.c, r.a, r.b, n, t, v, M, d, x, b, P);
    else
      return !0;
    return !1;
  }
  function I(r, t, v, n) {
    const E = t.degenerateSegment, T = r.plane.distanceToPoint(E.start), d = r.plane.distanceToPoint(E.end);
    return Rt(T) ? Rt(d) ? g(r, t, v, n) : (v && (v.start.copy(E.start), v.end.copy(E.start)), r.containsPoint(E.start)) : Rt(d) ? (v && (v.start.copy(E.end), v.end.copy(E.end)), r.containsPoint(E.end)) : r.plane.intersectLine(E, i) != null ? (v && (v.start.copy(i), v.end.copy(i)), r.containsPoint(i)) : !1;
  }
  function S(r, t, v) {
    const n = t.a;
    return Rt(r.plane.distanceToPoint(n)) && r.containsPoint(n) ? (v && (v.start.copy(n), v.end.copy(n)), !0) : !1;
  }
  function B(r, t, v) {
    const n = r.degenerateSegment, E = t.a;
    return n.closestPointToPoint(E, !0, i), E.distanceToSquared(i) < Tr ? (v && (v.start.copy(E), v.end.copy(E)), !0) : !1;
  }
  function _(r, t, v, n) {
    if (r.isDegenerateIntoSegment)
      if (t.isDegenerateIntoSegment) {
        const E = r.degenerateSegment, T = t.degenerateSegment, d = s, x = c;
        E.delta(d), T.delta(x);
        const M = i.subVectors(T.start, E.start), b = d.x * x.y - d.y * x.x;
        if (Rt(b))
          return !1;
        const P = (M.x * x.y - M.y * x.x) / b, C = -(d.x * M.y - d.y * M.x) / b;
        if (P < 0 || P > 1 || C < 0 || C > 1)
          return !1;
        const D = E.start.z + d.z * P, z = T.start.z + x.z * C;
        return Rt(D - z) ? (v && (v.start.copy(E.start).addScaledVector(d, P), v.end.copy(E.start).addScaledVector(d, P)), !0) : !1;
      } else return t.isDegenerateIntoPoint ? B(r, t, v) : I(t, r, v, n);
    else {
      if (r.isDegenerateIntoPoint)
        return t.isDegenerateIntoPoint ? t.a.distanceToSquared(r.a) < Tr ? (v && (v.start.copy(r.a), v.end.copy(r.a)), !0) : !1 : t.isDegenerateIntoSegment ? B(t, r, v) : S(t, r, v);
      if (t.isDegenerateIntoPoint)
        return S(r, t, v);
      if (t.isDegenerateIntoSegment)
        return I(r, t, v, n);
    }
  }
  return function(t, v = null, n = !1) {
    this.needsUpdate && this.update(), t.isExtendedTriangle ? t.needsUpdate && t.update() : (a.copy(t), a.update(), t = a);
    const E = _(this, t, v, n);
    if (E !== void 0)
      return E;
    const T = this.plane, d = t.plane;
    let x = d.distanceToPoint(this.a), M = d.distanceToPoint(this.b), b = d.distanceToPoint(this.c);
    Rt(x) && (x = 0), Rt(M) && (M = 0), Rt(b) && (b = 0);
    const P = x * M, C = x * b;
    if (P > 0 && C > 0)
      return !1;
    let D = T.distanceToPoint(t.a), z = T.distanceToPoint(t.b), R = T.distanceToPoint(t.c);
    Rt(D) && (D = 0), Rt(z) && (z = 0), Rt(R) && (R = 0);
    const V = D * z, F = D * R;
    if (V > 0 && F > 0)
      return !1;
    s.copy(T.normal), c.copy(d.normal);
    const X = s.cross(c);
    let L = 0, $ = Math.abs(X.x);
    const k = Math.abs(X.y);
    k > $ && ($ = k, L = 1), Math.abs(X.z) > $ && (L = 2);
    const q = hi[L], Q = this.a[q], O = this.b[q], W = this.c[q], G = t.a[q], Y = t.b[q], j = t.c[q];
    if (A(this, Q, O, W, P, C, x, M, b, p, h))
      return g(this, t, v, n);
    if (A(t, G, Y, j, V, F, D, z, R, f, y))
      return g(this, t, v, n);
    if (p.y < p.x) {
      const gt = p.y;
      p.y = p.x, p.x = gt, w.copy(h.start), h.start.copy(h.end), h.end.copy(w);
    }
    if (f.y < f.x) {
      const gt = f.y;
      f.y = f.x, f.x = gt, w.copy(y.start), y.start.copy(y.end), y.end.copy(w);
    }
    return p.y < f.x || f.y < p.x ? !1 : (v && (f.x > p.x ? v.start.copy(y.start) : v.start.copy(h.start), f.y < p.y ? v.end.copy(y.end) : v.end.copy(h.end)), !0);
  };
})();
Bt.prototype.distanceToPoint = /* @__PURE__ */ (function() {
  const a = /* @__PURE__ */ new U();
  return function(o) {
    return this.closestPointToPoint(o, a), o.distanceTo(a);
  };
})();
Bt.prototype.distanceToTriangle = /* @__PURE__ */ (function() {
  const a = /* @__PURE__ */ new U(), e = /* @__PURE__ */ new U(), o = ["a", "b", "c"], i = /* @__PURE__ */ new bt(), s = /* @__PURE__ */ new bt();
  return function(l, h = null, y = null) {
    const w = h || y ? i : null;
    if (this.intersectsTriangle(l, w, !0))
      return (h || y) && (h && w.getCenter(h), y && w.getCenter(y)), 0;
    let p = 1 / 0;
    for (let f = 0; f < 3; f++) {
      let g;
      const u = o[f], A = l[u];
      this.closestPointToPoint(A, a), g = A.distanceToSquared(a), g < p && (p = g, h && h.copy(a), y && y.copy(A));
      const I = this[u];
      l.closestPointToPoint(I, a), g = I.distanceToSquared(a), g < p && (p = g, h && h.copy(I), y && y.copy(a));
    }
    for (let f = 0; f < 3; f++) {
      const g = o[f], u = o[(f + 1) % 3];
      i.set(this[g], this[u]);
      for (let A = 0; A < 3; A++) {
        const I = o[A], S = o[(A + 1) % 3];
        s.set(l[I], l[S]), ur(i, s, a, e);
        const B = a.distanceToSquared(e);
        B < p && (p = B, h && h.copy(a), y && y.copy(e));
      }
    }
    return Math.sqrt(p);
  };
})();
class _t {
  constructor(e, o, i) {
    this.isOrientedBox = !0, this.min = new U(), this.max = new U(), this.matrix = new Ct(), this.invMatrix = new Ct(), this.points = new Array(8).fill().map(() => new U()), this.satAxes = new Array(3).fill().map(() => new U()), this.satBounds = new Array(3).fill().map(() => new jt()), this.alignedSatBounds = new Array(3).fill().map(() => new jt()), this.needsUpdate = !1, e && this.min.copy(e), o && this.max.copy(o), i && this.matrix.copy(i);
  }
  /**
   * Sets the oriented box parameters.
   * @param {Vector3} min
   * @param {Vector3} max
   * @param {Matrix4} matrix
   */
  set(e, o, i) {
    this.min.copy(e), this.max.copy(o), this.matrix.copy(i), this.needsUpdate = !0;
  }
  copy(e) {
    this.min.copy(e.min), this.max.copy(e.max), this.matrix.copy(e.matrix), this.needsUpdate = !0;
  }
}
_t.prototype.update = /* @__PURE__ */ (function() {
  return function() {
    const e = this.matrix, o = this.min, i = this.max, s = this.points;
    for (let w = 0; w <= 1; w++)
      for (let p = 0; p <= 1; p++)
        for (let f = 0; f <= 1; f++) {
          const g = 1 * w | 2 * p | 4 * f, u = s[g];
          u.x = w ? i.x : o.x, u.y = p ? i.y : o.y, u.z = f ? i.z : o.z, u.applyMatrix4(e);
        }
    const c = this.satBounds, l = this.satAxes, h = s[0];
    for (let w = 0; w < 3; w++) {
      const p = l[w], f = c[w], g = 1 << w, u = s[g];
      p.subVectors(h, u), f.setFromPoints(p, s);
    }
    const y = this.alignedSatBounds;
    y[0].setFromPointsField(s, "x"), y[1].setFromPointsField(s, "y"), y[2].setFromPointsField(s, "z"), this.invMatrix.copy(this.matrix).invert(), this.needsUpdate = !1;
  };
})();
_t.prototype.intersectsBox = /* @__PURE__ */ (function() {
  const a = /* @__PURE__ */ new jt();
  return function(o) {
    this.needsUpdate && this.update();
    const i = o.min, s = o.max, c = this.satBounds, l = this.satAxes, h = this.alignedSatBounds;
    if (a.min = i.x, a.max = s.x, h[0].isSeparated(a) || (a.min = i.y, a.max = s.y, h[1].isSeparated(a)) || (a.min = i.z, a.max = s.z, h[2].isSeparated(a))) return !1;
    for (let y = 0; y < 3; y++) {
      const w = l[y], p = c[y];
      if (a.setFromBox(w, o), p.isSeparated(a)) return !1;
    }
    return !0;
  };
})();
_t.prototype.intersectsTriangle = /* @__PURE__ */ (function() {
  const a = /* @__PURE__ */ new Bt(), e = /* @__PURE__ */ new Array(3), o = /* @__PURE__ */ new jt(), i = /* @__PURE__ */ new jt(), s = /* @__PURE__ */ new U();
  return function(l) {
    this.needsUpdate && this.update(), l.isExtendedTriangle ? l.needsUpdate && l.update() : (a.copy(l), a.update(), l = a);
    const h = this.satBounds, y = this.satAxes;
    e[0] = l.a, e[1] = l.b, e[2] = l.c;
    for (let g = 0; g < 3; g++) {
      const u = h[g], A = y[g];
      if (o.setFromPoints(A, e), u.isSeparated(o)) return !1;
    }
    const w = l.satBounds, p = l.satAxes, f = this.points;
    for (let g = 0; g < 3; g++) {
      const u = w[g], A = p[g];
      if (o.setFromPoints(A, f), u.isSeparated(o)) return !1;
    }
    for (let g = 0; g < 3; g++) {
      const u = y[g];
      for (let A = 0; A < 4; A++) {
        const I = p[A];
        if (s.crossVectors(u, I), o.setFromPoints(s, e), i.setFromPoints(s, f), o.isSeparated(i)) return !1;
      }
    }
    return !0;
  };
})();
_t.prototype.closestPointToPoint = /* @__PURE__ */ (function() {
  return function(e, o) {
    return this.needsUpdate && this.update(), o.copy(e).applyMatrix4(this.invMatrix).clamp(this.min, this.max).applyMatrix4(this.matrix), o;
  };
})();
_t.prototype.distanceToPoint = (function() {
  const a = new U();
  return function(o) {
    return this.closestPointToPoint(o, a), o.distanceTo(a);
  };
})();
_t.prototype.distanceToBox = /* @__PURE__ */ (function() {
  const a = ["x", "y", "z"], e = /* @__PURE__ */ new Array(12).fill().map(() => new bt()), o = /* @__PURE__ */ new Array(12).fill().map(() => new bt()), i = /* @__PURE__ */ new U(), s = /* @__PURE__ */ new U();
  return function(l, h = 0, y = null, w = null) {
    if (this.needsUpdate && this.update(), this.intersectsBox(l))
      return (y || w) && (l.getCenter(s), this.closestPointToPoint(s, i), l.clampPoint(i, s), y && y.copy(i), w && w.copy(s)), 0;
    const p = h * h, f = l.min, g = l.max, u = this.points;
    let A = 1 / 0;
    for (let S = 0; S < 8; S++) {
      const B = u[S];
      s.copy(B).clamp(f, g);
      const _ = B.distanceToSquared(s);
      if (_ < A && (A = _, y && y.copy(B), w && w.copy(s), _ < p))
        return Math.sqrt(_);
    }
    let I = 0;
    for (let S = 0; S < 3; S++)
      for (let B = 0; B <= 1; B++)
        for (let _ = 0; _ <= 1; _++) {
          const r = (S + 1) % 3, t = (S + 2) % 3, v = B << r | _ << t, n = 1 << S | B << r | _ << t, E = u[v], T = u[n];
          e[I].set(E, T);
          const x = a[S], M = a[r], b = a[t], P = o[I], C = P.start, D = P.end;
          C[x] = f[x], C[M] = B ? f[M] : g[M], C[b] = _ ? f[b] : g[b], D[x] = g[x], D[M] = B ? f[M] : g[M], D[b] = _ ? f[b] : g[b], I++;
        }
    for (let S = 0; S <= 1; S++)
      for (let B = 0; B <= 1; B++)
        for (let _ = 0; _ <= 1; _++) {
          s.x = S ? g.x : f.x, s.y = B ? g.y : f.y, s.z = _ ? g.z : f.z, this.closestPointToPoint(s, i);
          const r = s.distanceToSquared(i);
          if (r < A && (A = r, y && y.copy(i), w && w.copy(s), r < p))
            return Math.sqrt(r);
        }
    for (let S = 0; S < 12; S++) {
      const B = e[S];
      for (let _ = 0; _ < 12; _++) {
        const r = o[_];
        ur(B, r, i, s);
        const t = i.distanceToSquared(s);
        if (t < A && (A = t, y && y.copy(i), w && w.copy(s), t < p))
          return Math.sqrt(t);
      }
    }
    return Math.sqrt(A);
  };
})();
class fi extends cr {
  constructor() {
    super(() => new Bt());
  }
}
const zt = /* @__PURE__ */ new fi(), Dn = /* @__PURE__ */ new U(), Ce = /* @__PURE__ */ new U();
function pi(a, e, o = {}, i = 0, s = 1 / 0) {
  const c = i * i, l = s * s;
  let h = 1 / 0, y = null;
  if (a.shapecast(
    {
      boundsTraverseOrder: (p) => (Dn.copy(e).clamp(p.min, p.max), Dn.distanceToSquared(e)),
      intersectsBounds: (p, f, g) => g < h && g < l,
      intersectsTriangle: (p, f) => {
        p.closestPointToPoint(e, Dn);
        const g = e.distanceToSquared(Dn);
        return g < h && (Ce.copy(Dn), h = g, y = f), g < c;
      }
    }
  ), h === 1 / 0) return null;
  const w = Math.sqrt(h);
  return o.point ? o.point.copy(Ce) : o.point = Ce.clone(), o.distance = w, o.faceIndex = y, o;
}
const Gn = parseInt(wo) >= 169, yi = parseInt(wo) <= 161, en = /* @__PURE__ */ new U(), rn = /* @__PURE__ */ new U(), on = /* @__PURE__ */ new U(), Xn = /* @__PURE__ */ new Zt(), Wn = /* @__PURE__ */ new Zt(), Yn = /* @__PURE__ */ new Zt(), Sr = /* @__PURE__ */ new U(), Ir = /* @__PURE__ */ new U(), Br = /* @__PURE__ */ new U(), Rn = /* @__PURE__ */ new U();
function gi(a, e, o, i, s, c, l, h) {
  let y;
  if (c === No ? y = a.intersectTriangle(i, o, e, !0, s) : y = a.intersectTriangle(e, o, i, c !== go, s), y === null) return null;
  const w = a.origin.distanceTo(s);
  return w < l || w > h ? null : {
    distance: w,
    point: s.clone()
  };
}
function Pr(a, e, o, i, s, c, l, h, y, w, p) {
  en.fromBufferAttribute(e, c), rn.fromBufferAttribute(e, l), on.fromBufferAttribute(e, h);
  const f = gi(a, en, rn, on, Rn, y, w, p);
  if (f) {
    if (i) {
      Xn.fromBufferAttribute(i, c), Wn.fromBufferAttribute(i, l), Yn.fromBufferAttribute(i, h), f.uv = new Zt();
      const u = It.getInterpolation(Rn, en, rn, on, Xn, Wn, Yn, f.uv);
      Gn || (f.uv = u);
    }
    if (s) {
      Xn.fromBufferAttribute(s, c), Wn.fromBufferAttribute(s, l), Yn.fromBufferAttribute(s, h), f.uv1 = new Zt();
      const u = It.getInterpolation(Rn, en, rn, on, Xn, Wn, Yn, f.uv1);
      Gn || (f.uv1 = u), yi && (f.uv2 = f.uv1);
    }
    if (o) {
      Sr.fromBufferAttribute(o, c), Ir.fromBufferAttribute(o, l), Br.fromBufferAttribute(o, h), f.normal = new U();
      const u = It.getInterpolation(Rn, en, rn, on, Sr, Ir, Br, f.normal);
      f.normal.dot(a.direction) > 0 && f.normal.multiplyScalar(-1), Gn || (f.normal = u);
    }
    const g = {
      a: c,
      b: l,
      c: h,
      normal: new U(),
      materialIndex: 0
    };
    if (It.getNormal(en, rn, on, g.normal), f.face = g, f.faceIndex = c, Gn) {
      const u = new U();
      It.getBarycoord(Rn, en, rn, on, u), f.barycoord = u;
    }
  }
  return f;
}
function Er(a) {
  return a && a.isMaterial ? a.side : a;
}
function Ae(a, e, o, i, s, c, l) {
  const h = i * 3;
  let y = h + 0, w = h + 1, p = h + 2;
  const { index: f, groups: g } = a;
  a.index && (y = f.getX(y), w = f.getX(w), p = f.getX(p));
  const { position: u, normal: A, uv: I, uv1: S } = a.attributes;
  if (Array.isArray(e)) {
    const B = i * 3;
    for (let _ = 0, r = g.length; _ < r; _++) {
      const { start: t, count: v, materialIndex: n } = g[_];
      if (B >= t && B < t + v) {
        const E = Er(e[n]), T = Pr(o, u, A, I, S, y, w, p, E, c, l);
        if (T)
          if (T.faceIndex = i, T.face.materialIndex = n, s)
            s.push(T);
          else
            return T;
      }
    }
  } else {
    const B = Er(e), _ = Pr(o, u, A, I, S, y, w, p, B, c, l);
    if (_)
      if (_.faceIndex = i, _.face.materialIndex = 0, s)
        s.push(_);
      else
        return _;
  }
  return null;
}
function At(a, e, o, i) {
  const s = a.a, c = a.b, l = a.c;
  let h = e, y = e + 1, w = e + 2;
  o && (h = o.getX(h), y = o.getX(y), w = o.getX(w)), s.x = i.getX(h), s.y = i.getY(h), s.z = i.getZ(h), c.x = i.getX(y), c.y = i.getY(y), c.z = i.getZ(y), l.x = i.getX(w), l.y = i.getY(w), l.z = i.getZ(w);
}
function wi(a, e, o, i, s, c, l, h) {
  const { geometry: y, _indirectBuffer: w } = a;
  for (let p = i, f = i + s; p < f; p++)
    Ae(y, e, o, p, c, l, h);
}
function vi(a, e, o, i, s, c, l) {
  const { geometry: h, _indirectBuffer: y } = a;
  let w = 1 / 0, p = null;
  for (let f = i, g = i + s; f < g; f++) {
    let u;
    u = Ae(h, e, o, f, null, c, l), u && u.distance < w && (p = u, w = u.distance);
  }
  return p;
}
function di(a, e, o, i, s, c, l) {
  const { geometry: h } = o, { index: y } = h, w = h.attributes.position;
  for (let p = a, f = e + a; p < f; p++) {
    let g;
    if (g = p, At(l, g * 3, y, w), l.needsUpdate = !0, i(l, g, s, c))
      return !0;
  }
  return !1;
}
function xi(a, e = null) {
  e && Array.isArray(e) && (e = new Set(e));
  const o = a.geometry, i = o.index ? o.index.array : null, s = o.attributes.position;
  let c, l, h, y, w = 0;
  const p = a._roots;
  for (let g = 0, u = p.length; g < u; g++)
    c = p[g], l = new Uint32Array(c), h = new Uint16Array(c), y = new Float32Array(c), f(0, w), w += c.byteLength;
  function f(g, u, A = !1) {
    const I = g * 2;
    if (yt(I, h)) {
      const S = xt(g, l), B = Mt(I, h);
      let _ = 1 / 0, r = 1 / 0, t = 1 / 0, v = -1 / 0, n = -1 / 0, E = -1 / 0;
      for (let T = 3 * S, d = 3 * (S + B); T < d; T++) {
        let x = i[T];
        const M = s.getX(x), b = s.getY(x), P = s.getZ(x);
        M < _ && (_ = M), M > v && (v = M), b < r && (r = b), b > n && (n = b), P < t && (t = P), P > E && (E = P);
      }
      return y[g + 0] !== _ || y[g + 1] !== r || y[g + 2] !== t || y[g + 3] !== v || y[g + 4] !== n || y[g + 5] !== E ? (y[g + 0] = _, y[g + 1] = r, y[g + 2] = t, y[g + 3] = v, y[g + 4] = n, y[g + 5] = E, !0) : !1;
    } else {
      const S = vt(g), B = dt(g, l);
      let _ = A, r = !1, t = !1;
      if (e) {
        if (!_) {
          const x = S / wt + u / Et, M = B / wt + u / Et;
          r = e.has(x), t = e.has(M), _ = !r && !t;
        }
      } else
        r = !0, t = !0;
      const v = _ || r, n = _ || t;
      let E = !1;
      v && (E = f(S, u, _));
      let T = !1;
      n && (T = f(B, u, _));
      const d = E || T;
      if (d)
        for (let x = 0; x < 3; x++) {
          const M = S + x, b = B + x, P = y[M], C = y[M + 3], D = y[b], z = y[b + 3];
          y[g + x] = P < D ? P : D, y[g + x + 3] = C > z ? C : z;
        }
      return d;
    }
  }
}
function Vt(a, e, o, i, s) {
  let c, l, h, y, w, p;
  const f = 1 / o.direction.x, g = 1 / o.direction.y, u = 1 / o.direction.z, A = o.origin.x, I = o.origin.y, S = o.origin.z;
  let B = e[a], _ = e[a + 3], r = e[a + 1], t = e[a + 3 + 1], v = e[a + 2], n = e[a + 3 + 2];
  return f >= 0 ? (c = (B - A) * f, l = (_ - A) * f) : (c = (_ - A) * f, l = (B - A) * f), g >= 0 ? (h = (r - I) * g, y = (t - I) * g) : (h = (t - I) * g, y = (r - I) * g), c > y || h > l || ((h > c || isNaN(c)) && (c = h), (y < l || isNaN(l)) && (l = y), u >= 0 ? (w = (v - S) * u, p = (n - S) * u) : (w = (n - S) * u, p = (v - S) * u), c > p || w > l) ? !1 : ((w > c || c !== c) && (c = w), (p < l || l !== l) && (l = p), c <= s && l >= i);
}
function Ai(a, e, o, i, s, c, l, h) {
  const { geometry: y, _indirectBuffer: w } = a;
  for (let p = i, f = i + s; p < f; p++) {
    let g = w ? w[p] : p;
    Ae(y, e, o, g, c, l, h);
  }
}
function bi(a, e, o, i, s, c, l) {
  const { geometry: h, _indirectBuffer: y } = a;
  let w = 1 / 0, p = null;
  for (let f = i, g = i + s; f < g; f++) {
    let u;
    u = Ae(h, e, o, y ? y[f] : f, null, c, l), u && u.distance < w && (p = u, w = u.distance);
  }
  return p;
}
function Mi(a, e, o, i, s, c, l) {
  const { geometry: h } = o, { index: y } = h, w = h.attributes.position;
  for (let p = a, f = e + a; p < f; p++) {
    let g;
    if (g = o.resolveTriangleIndex(p), At(l, g * 3, y, w), l.needsUpdate = !0, i(l, g, s, c))
      return !0;
  }
  return !1;
}
function _i(a, e, o, i, s, c, l) {
  rt.setBuffer(a._roots[e]), Vt(0, rt.float32Array, i, c, l) && Je(0, a, o, i, s, c, l), rt.clearBuffer();
}
function Je(a, e, o, i, s, c, l) {
  const { float32Array: h, uint16Array: y, uint32Array: w } = rt, p = a * 2;
  if (yt(p, y)) {
    const g = xt(a, w), u = Mt(p, y);
    wi(e, o, i, g, u, s, c, l);
  } else {
    const g = vt(a);
    Vt(g, h, i, c, l) && Je(g, e, o, i, s, c, l);
    const u = dt(a, w);
    Vt(u, h, i, c, l) && Je(u, e, o, i, s, c, l);
  }
}
const Ti = ["x", "y", "z"];
function Si(a, e, o, i, s, c) {
  rt.setBuffer(a._roots[e]);
  let l = null;
  return Vt(0, rt.float32Array, i, s, c) && (l = me(0, a, o, i, s, c)), rt.clearBuffer(), l;
}
function me(a, e, o, i, s, c) {
  const { float32Array: l, uint16Array: h, uint32Array: y } = rt;
  let w = a * 2;
  if (yt(w, h)) {
    const f = xt(a, y), g = Mt(w, h);
    return vi(e, o, i, f, g, s, c);
  } else {
    const f = sr(a, y), g = Ti[f], A = i.direction[g] >= 0;
    let I, S;
    A ? (I = vt(a), S = dt(a, y)) : (I = dt(a, y), S = vt(a));
    const _ = Vt(I, l, i, s, c) ? me(I, e, o, i, s, c) : null;
    if (_) {
      const v = _.point[g];
      if (A ? v <= l[S + f] : (
        // min bounding data
        v >= l[S + f + 3]
      ))
        return _;
    }
    const t = Vt(S, l, i, s, c) ? me(S, e, o, i, s, c) : null;
    return _ && t ? _.distance <= t.distance ? _ : t : _ || t || null;
  }
}
const Zn = /* @__PURE__ */ new qt(), xn = /* @__PURE__ */ new Bt(), An = /* @__PURE__ */ new Bt(), zn = /* @__PURE__ */ new Ct(), Cr = /* @__PURE__ */ new _t(), jn = /* @__PURE__ */ new _t();
function Ii(a, e, o, i) {
  rt.setBuffer(a._roots[e]);
  const s = tr(0, a, o, i);
  return rt.clearBuffer(), s;
}
function tr(a, e, o, i, s = null) {
  const { float32Array: c, uint16Array: l, uint32Array: h } = rt;
  let y = a * 2;
  if (s === null && (o.boundingBox || o.computeBoundingBox(), Cr.set(o.boundingBox.min, o.boundingBox.max, i), s = Cr), yt(y, l)) {
    const p = e.geometry, f = p.index, g = p.attributes.position, u = o.index, A = o.attributes.position, I = xt(a, h), S = Mt(y, l);
    if (zn.copy(i).invert(), o.boundsTree)
      return ft(a, c, jn), jn.matrix.copy(zn), jn.needsUpdate = !0, o.boundsTree.shapecast({
        intersectsBounds: (_) => jn.intersectsBox(_),
        intersectsTriangle: (_) => {
          _.a.applyMatrix4(i), _.b.applyMatrix4(i), _.c.applyMatrix4(i), _.needsUpdate = !0;
          for (let r = I * 3, t = (S + I) * 3; r < t; r += 3)
            if (At(An, r, f, g), An.needsUpdate = !0, _.intersectsTriangle(An))
              return !0;
          return !1;
        }
      });
    {
      const B = xe(o);
      for (let _ = I * 3, r = (S + I) * 3; _ < r; _ += 3) {
        At(xn, _, f, g), xn.a.applyMatrix4(zn), xn.b.applyMatrix4(zn), xn.c.applyMatrix4(zn), xn.needsUpdate = !0;
        for (let t = 0, v = B * 3; t < v; t += 3)
          if (At(An, t, u, A), An.needsUpdate = !0, xn.intersectsTriangle(An))
            return !0;
      }
    }
  } else {
    const p = vt(a), f = dt(a, h);
    return ft(p, c, Zn), !!(s.intersectsBox(Zn) && tr(p, e, o, i, s) || (ft(f, c, Zn), s.intersectsBox(Zn) && tr(f, e, o, i, s)));
  }
}
const Qn = /* @__PURE__ */ new Ct(), De = /* @__PURE__ */ new _t(), Vn = /* @__PURE__ */ new _t(), Bi = /* @__PURE__ */ new U(), Pi = /* @__PURE__ */ new U(), Ei = /* @__PURE__ */ new U(), Ci = /* @__PURE__ */ new U();
function Di(a, e, o, i = {}, s = {}, c = 0, l = 1 / 0) {
  e.boundingBox || e.computeBoundingBox(), De.set(e.boundingBox.min, e.boundingBox.max, o), De.needsUpdate = !0;
  const h = a.geometry, y = h.attributes.position, w = h.index, p = e.attributes.position, f = e.index, g = zt.getPrimitive(), u = zt.getPrimitive();
  let A = Bi, I = Pi, S = null, B = null;
  s && (S = Ei, B = Ci);
  let _ = 1 / 0, r = null, t = null;
  return Qn.copy(o).invert(), Vn.matrix.copy(Qn), a.shapecast(
    {
      boundsTraverseOrder: (v) => De.distanceToBox(v),
      intersectsBounds: (v, n, E) => E < _ && E < l ? (n && (Vn.min.copy(v.min), Vn.max.copy(v.max), Vn.needsUpdate = !0), !0) : !1,
      intersectsRange: (v, n) => {
        if (e.boundsTree)
          return e.boundsTree.shapecast({
            boundsTraverseOrder: (T) => Vn.distanceToBox(T),
            intersectsBounds: (T, d, x) => x < _ && x < l,
            intersectsRange: (T, d) => {
              for (let x = T, M = T + d; x < M; x++) {
                At(u, 3 * x, f, p), u.a.applyMatrix4(o), u.b.applyMatrix4(o), u.c.applyMatrix4(o), u.needsUpdate = !0;
                for (let b = v, P = v + n; b < P; b++) {
                  At(g, 3 * b, w, y), g.needsUpdate = !0;
                  const C = g.distanceToTriangle(u, A, S);
                  if (C < _ && (I.copy(A), B && B.copy(S), _ = C, r = b, t = x), C < c)
                    return !0;
                }
              }
            }
          });
        {
          const E = xe(e);
          for (let T = 0, d = E; T < d; T++) {
            At(u, 3 * T, f, p), u.a.applyMatrix4(o), u.b.applyMatrix4(o), u.c.applyMatrix4(o), u.needsUpdate = !0;
            for (let x = v, M = v + n; x < M; x++) {
              At(g, 3 * x, w, y), g.needsUpdate = !0;
              const b = g.distanceToTriangle(u, A, S);
              if (b < _ && (I.copy(A), B && B.copy(S), _ = b, r = x, t = T), b < c)
                return !0;
            }
          }
        }
      }
    }
  ), zt.releasePrimitive(g), zt.releasePrimitive(u), _ === 1 / 0 ? null : (i.point ? i.point.copy(I) : i.point = I.clone(), i.distance = _, i.faceIndex = r, s && (s.point ? s.point.copy(B) : s.point = B.clone(), s.point.applyMatrix4(Qn), I.applyMatrix4(Qn), s.distance = I.sub(s.point).length(), s.faceIndex = t), i);
}
function Ri(a, e = null) {
  e && Array.isArray(e) && (e = new Set(e));
  const o = a.geometry, i = o.index ? o.index.array : null, s = o.attributes.position;
  let c, l, h, y, w = 0;
  const p = a._roots;
  for (let g = 0, u = p.length; g < u; g++)
    c = p[g], l = new Uint32Array(c), h = new Uint16Array(c), y = new Float32Array(c), f(0, w), w += c.byteLength;
  function f(g, u, A = !1) {
    const I = g * 2;
    if (yt(I, h)) {
      const S = xt(g, l), B = Mt(I, h);
      let _ = 1 / 0, r = 1 / 0, t = 1 / 0, v = -1 / 0, n = -1 / 0, E = -1 / 0;
      for (let T = S, d = S + B; T < d; T++) {
        const x = 3 * a.resolveTriangleIndex(T);
        for (let M = 0; M < 3; M++) {
          let b = x + M;
          b = i ? i[b] : b;
          const P = s.getX(b), C = s.getY(b), D = s.getZ(b);
          P < _ && (_ = P), P > v && (v = P), C < r && (r = C), C > n && (n = C), D < t && (t = D), D > E && (E = D);
        }
      }
      return y[g + 0] !== _ || y[g + 1] !== r || y[g + 2] !== t || y[g + 3] !== v || y[g + 4] !== n || y[g + 5] !== E ? (y[g + 0] = _, y[g + 1] = r, y[g + 2] = t, y[g + 3] = v, y[g + 4] = n, y[g + 5] = E, !0) : !1;
    } else {
      const S = vt(g), B = dt(g, l);
      let _ = A, r = !1, t = !1;
      if (e) {
        if (!_) {
          const x = S / wt + u / Et, M = B / wt + u / Et;
          r = e.has(x), t = e.has(M), _ = !r && !t;
        }
      } else
        r = !0, t = !0;
      const v = _ || r, n = _ || t;
      let E = !1;
      v && (E = f(S, u, _));
      let T = !1;
      n && (T = f(B, u, _));
      const d = E || T;
      if (d)
        for (let x = 0; x < 3; x++) {
          const M = S + x, b = B + x, P = y[M], C = y[M + 3], D = y[b], z = y[b + 3];
          y[g + x] = P < D ? P : D, y[g + x + 3] = C > z ? C : z;
        }
      return d;
    }
  }
}
function zi(a, e, o, i, s, c, l) {
  rt.setBuffer(a._roots[e]), Vt(0, rt.float32Array, i, c, l) && nr(0, a, o, i, s, c, l), rt.clearBuffer();
}
function nr(a, e, o, i, s, c, l) {
  const { float32Array: h, uint16Array: y, uint32Array: w } = rt, p = a * 2;
  if (yt(p, y)) {
    const g = xt(a, w), u = Mt(p, y);
    Ai(e, o, i, g, u, s, c, l);
  } else {
    const g = vt(a);
    Vt(g, h, i, c, l) && nr(g, e, o, i, s, c, l);
    const u = dt(a, w);
    Vt(u, h, i, c, l) && nr(u, e, o, i, s, c, l);
  }
}
const Vi = ["x", "y", "z"];
function Fi(a, e, o, i, s, c) {
  rt.setBuffer(a._roots[e]);
  let l = null;
  return Vt(0, rt.float32Array, i, s, c) && (l = er(0, a, o, i, s, c)), rt.clearBuffer(), l;
}
function er(a, e, o, i, s, c) {
  const { float32Array: l, uint16Array: h, uint32Array: y } = rt;
  let w = a * 2;
  if (yt(w, h)) {
    const f = xt(a, y), g = Mt(w, h);
    return bi(e, o, i, f, g, s, c);
  } else {
    const f = sr(a, y), g = Vi[f], A = i.direction[g] >= 0;
    let I, S;
    A ? (I = vt(a), S = dt(a, y)) : (I = dt(a, y), S = vt(a));
    const _ = Vt(I, l, i, s, c) ? er(I, e, o, i, s, c) : null;
    if (_) {
      const v = _.point[g];
      if (A ? v <= l[S + f] : (
        // min bounding data
        v >= l[S + f + 3]
      ))
        return _;
    }
    const t = Vt(S, l, i, s, c) ? er(S, e, o, i, s, c) : null;
    return _ && t ? _.distance <= t.distance ? _ : t : _ || t || null;
  }
}
const Kn = /* @__PURE__ */ new qt(), bn = /* @__PURE__ */ new Bt(), Mn = /* @__PURE__ */ new Bt(), Fn = /* @__PURE__ */ new Ct(), Dr = /* @__PURE__ */ new _t(), Jn = /* @__PURE__ */ new _t();
function Ni(a, e, o, i) {
  rt.setBuffer(a._roots[e]);
  const s = rr(0, a, o, i);
  return rt.clearBuffer(), s;
}
function rr(a, e, o, i, s = null) {
  const { float32Array: c, uint16Array: l, uint32Array: h } = rt;
  let y = a * 2;
  if (s === null && (o.boundingBox || o.computeBoundingBox(), Dr.set(o.boundingBox.min, o.boundingBox.max, i), s = Dr), yt(y, l)) {
    const p = e.geometry, f = p.index, g = p.attributes.position, u = o.index, A = o.attributes.position, I = xt(a, h), S = Mt(y, l);
    if (Fn.copy(i).invert(), o.boundsTree)
      return ft(a, c, Jn), Jn.matrix.copy(Fn), Jn.needsUpdate = !0, o.boundsTree.shapecast({
        intersectsBounds: (_) => Jn.intersectsBox(_),
        intersectsTriangle: (_) => {
          _.a.applyMatrix4(i), _.b.applyMatrix4(i), _.c.applyMatrix4(i), _.needsUpdate = !0;
          for (let r = I, t = S + I; r < t; r++)
            if (At(Mn, 3 * e.resolveTriangleIndex(r), f, g), Mn.needsUpdate = !0, _.intersectsTriangle(Mn))
              return !0;
          return !1;
        }
      });
    {
      const B = xe(o);
      for (let _ = I, r = S + I; _ < r; _++) {
        const t = e.resolveTriangleIndex(_);
        At(bn, 3 * t, f, g), bn.a.applyMatrix4(Fn), bn.b.applyMatrix4(Fn), bn.c.applyMatrix4(Fn), bn.needsUpdate = !0;
        for (let v = 0, n = B * 3; v < n; v += 3)
          if (At(Mn, v, u, A), Mn.needsUpdate = !0, bn.intersectsTriangle(Mn))
            return !0;
      }
    }
  } else {
    const p = vt(a), f = dt(a, h);
    return ft(p, c, Kn), !!(s.intersectsBox(Kn) && rr(p, e, o, i, s) || (ft(f, c, Kn), s.intersectsBox(Kn) && rr(f, e, o, i, s)));
  }
}
const mn = /* @__PURE__ */ new Ct(), Re = /* @__PURE__ */ new _t(), Nn = /* @__PURE__ */ new _t(), Ui = /* @__PURE__ */ new U(), Li = /* @__PURE__ */ new U(), Oi = /* @__PURE__ */ new U(), $i = /* @__PURE__ */ new U();
function ki(a, e, o, i = {}, s = {}, c = 0, l = 1 / 0) {
  e.boundingBox || e.computeBoundingBox(), Re.set(e.boundingBox.min, e.boundingBox.max, o), Re.needsUpdate = !0;
  const h = a.geometry, y = h.attributes.position, w = h.index, p = e.attributes.position, f = e.index, g = zt.getPrimitive(), u = zt.getPrimitive();
  let A = Ui, I = Li, S = null, B = null;
  s && (S = Oi, B = $i);
  let _ = 1 / 0, r = null, t = null;
  return mn.copy(o).invert(), Nn.matrix.copy(mn), a.shapecast(
    {
      boundsTraverseOrder: (v) => Re.distanceToBox(v),
      intersectsBounds: (v, n, E) => E < _ && E < l ? (n && (Nn.min.copy(v.min), Nn.max.copy(v.max), Nn.needsUpdate = !0), !0) : !1,
      intersectsRange: (v, n) => {
        if (e.boundsTree) {
          const E = e.boundsTree;
          return E.shapecast({
            boundsTraverseOrder: (T) => Nn.distanceToBox(T),
            intersectsBounds: (T, d, x) => x < _ && x < l,
            intersectsRange: (T, d) => {
              for (let x = T, M = T + d; x < M; x++) {
                const b = E.resolveTriangleIndex(x);
                At(u, 3 * b, f, p), u.a.applyMatrix4(o), u.b.applyMatrix4(o), u.c.applyMatrix4(o), u.needsUpdate = !0;
                for (let P = v, C = v + n; P < C; P++) {
                  const D = a.resolveTriangleIndex(P);
                  At(g, 3 * D, w, y), g.needsUpdate = !0;
                  const z = g.distanceToTriangle(u, A, S);
                  if (z < _ && (I.copy(A), B && B.copy(S), _ = z, r = P, t = x), z < c)
                    return !0;
                }
              }
            }
          });
        } else {
          const E = xe(e);
          for (let T = 0, d = E; T < d; T++) {
            At(u, 3 * T, f, p), u.a.applyMatrix4(o), u.b.applyMatrix4(o), u.c.applyMatrix4(o), u.needsUpdate = !0;
            for (let x = v, M = v + n; x < M; x++) {
              const b = a.resolveTriangleIndex(x);
              At(g, 3 * b, w, y), g.needsUpdate = !0;
              const P = g.distanceToTriangle(u, A, S);
              if (P < _ && (I.copy(A), B && B.copy(S), _ = P, r = x, t = T), P < c)
                return !0;
            }
          }
        }
      }
    }
  ), zt.releasePrimitive(g), zt.releasePrimitive(u), _ === 1 / 0 ? null : (i.point ? i.point.copy(I) : i.point = I.clone(), i.distance = _, i.faceIndex = r, s && (s.point ? s.point.copy(B) : s.point = B.clone(), s.point.applyMatrix4(mn), I.applyMatrix4(mn), s.distance = I.sub(s.point).length(), s.faceIndex = t), i);
}
function Rr(a, e, o) {
  return a === null ? null : (a.point.applyMatrix4(e.matrixWorld), a.distance = a.point.distanceTo(o.ray.origin), a.object = e, a);
}
const te = /* @__PURE__ */ new _t(), ne = /* @__PURE__ */ new or(), zr = /* @__PURE__ */ new U(), Vr = /* @__PURE__ */ new Ct(), Fr = /* @__PURE__ */ new U(), ze = ["getX", "getY", "getZ"];
class ge extends ci {
  /**
   * Generates a representation of the complete bounds tree and the geometry index buffer which
   * can be used to recreate a bounds tree using the `deserialize` function. The `serialize` and
   * `deserialize` functions can be used to generate a MeshBVH asynchronously in a background web
   * worker to prevent the main thread from stuttering. The BVH roots buffer stored in the
   * serialized representation are the same as the ones used by the original BVH so they should
   * not be modified. If `SharedArrayBuffers` are used then the same BVH memory can be used for
   * multiple BVH in multiple WebWorkers.
   *
   * @static
   * @param {MeshBVH} bvh - The BVH to serialize.
   * @param {Object} [options]
   * @param {boolean} [options.cloneBuffers=true] - If `true`, the index and BVH root buffers
   *   are cloned so the serialized data is independent of the live BVH.
   * @returns {SerializedBVH}
   */
  static serialize(e, o = {}) {
    o = {
      cloneBuffers: !0,
      ...o
    };
    const i = e.geometry, s = e._roots, c = e._indirectBuffer, l = i.getIndex(), h = {
      version: 1,
      roots: null,
      index: null,
      indirectBuffer: null
    };
    return o.cloneBuffers ? (h.roots = s.map((y) => y.slice()), h.index = l ? l.array.slice() : null, h.indirectBuffer = c ? c.slice() : null) : (h.roots = s, h.index = l ? l.array : null, h.indirectBuffer = c), h;
  }
  /**
   * Returns a new MeshBVH instance from the serialized data. `geometry` is the geometry used
   * to generate the original BVH `data` was derived from. The root buffers stored in `data`
   * are set directly on the new BVH so the memory is shared.
   *
   * @static
   * @param {SerializedBVH} data - Serialized BVH data.
   * @param {BufferGeometry} geometry - The geometry the BVH was originally built from.
   * @param {Object} [options]
   * @param {boolean} [options.setIndex=true] - If `true`, sets `geometry.index` from the
   *   serialized index buffer (creating one if none exists).
   * @returns {MeshBVH}
   */
  static deserialize(e, o, i = {}) {
    i = {
      setIndex: !0,
      indirect: !!e.indirectBuffer,
      ...i
    };
    const { index: s, roots: c, indirectBuffer: l } = e;
    e.version || (console.warn(
      "MeshBVH.deserialize: Serialization format has been changed and will be fixed up. It is recommended to regenerate any stored serialized data."
    ), y(c));
    const h = new ge(o, { ...i, [ir]: !0 });
    if (h._roots = c, h._indirectBuffer = l || null, i.setIndex) {
      const w = o.getIndex();
      if (w === null) {
        const p = new pe(e.index, 1, !1);
        o.setIndex(p);
      } else w.array !== s && (w.array.set(s), w.needsUpdate = !0);
    }
    return h;
    function y(w) {
      for (let p = 0; p < w.length; p++) {
        const f = w[p], g = new Uint32Array(f), u = new Uint16Array(f);
        for (let A = 0, I = f.byteLength / Et; A < I; A++) {
          const S = wt * A, B = 2 * S;
          yt(B, u) || (g[S + 6] = g[S + 6] / wt - A);
        }
      }
    }
  }
  get primitiveStride() {
    return 3;
  }
  /**
   * Helper function for use when `indirect` is set to true. This function takes a triangle
   * index in the BVH layout and returns the associated triangle index in the geometry index
   * buffer or position attribute.
   * @type {function(number): number}
   * @readonly
   */
  get resolveTriangleIndex() {
    return this.resolvePrimitiveIndex;
  }
  /**
   * Adjusts all triangle offsets stored in the BVH by the given offset. This is useful when the
   * triangle data has been compacted or shifted in the geometry buffers (e.g. in `BatchedMesh`
   * when geometries are compacted using the 'optimize' function or constructing a 'merged' BVH).
   * This function only adjusts the BVH to point to different triangles in the geometry. The
   * geometry's index buffer and/or position attributes must be updated separately to match.
   *
   * @param {number} offset
   * @returns {void}
   */
  // implement abstract methods from BVH base class
  shiftTriangleOffsets(e) {
    return super.shiftPrimitiveOffsets(e);
  }
  // write primitive bounds to the buffer - used only for validateBounds at the moment
  writePrimitiveBounds(e, o, i) {
    const s = this.geometry, c = this._indirectBuffer, l = s.attributes.position, h = s.index ? s.index.array : null, w = (c ? c[e] : e) * 3;
    let p = w + 0, f = w + 1, g = w + 2;
    h && (p = h[p], f = h[f], g = h[g]);
    for (let u = 0; u < 3; u++) {
      const A = l[ze[u]](p), I = l[ze[u]](f), S = l[ze[u]](g);
      let B = A;
      I < B && (B = I), S < B && (B = S);
      let _ = A;
      I > _ && (_ = I), S > _ && (_ = S), o[i + u] = B, o[i + u + 3] = _;
    }
    return o;
  }
  // precomputes the bounding box for each triangle; required for quickly calculating tree splits.
  // result is an array of size count * 6 where triangle i maps to a
  // [x_center, x_delta, y_center, y_delta, z_center, z_delta] tuple starting at index (i - offset) * 6,
  // representing the center and half-extent in each dimension of triangle i
  computePrimitiveBounds(e, o, i) {
    const s = this.geometry, c = this._indirectBuffer, l = s.attributes.position, h = s.index ? s.index.array : null, y = l.normalized;
    if (e < 0 || o + e - i.offset > i.length / 6)
      throw new Error("MeshBVH: compute triangle bounds range is invalid.");
    const w = l.array, p = l.offset || 0;
    let f = 3;
    l.isInterleavedBufferAttribute && (f = l.data.stride);
    const g = ["getX", "getY", "getZ"], u = i.offset;
    for (let A = e, I = e + o; A < I; A++) {
      const B = (c ? c[A] : A) * 3, _ = (A - u) * 6;
      let r = B + 0, t = B + 1, v = B + 2;
      h && (r = h[r], t = h[t], v = h[v]), y || (r = r * f + p, t = t * f + p, v = v * f + p);
      for (let n = 0; n < 3; n++) {
        let E, T, d;
        y ? (E = l[g[n]](r), T = l[g[n]](t), d = l[g[n]](v)) : (E = w[r + n], T = w[t + n], d = w[v + n]);
        let x = E;
        T < x && (x = T), d < x && (x = d);
        let M = E;
        T > M && (M = T), d > M && (M = d);
        const b = (M - x) / 2, P = n * 2;
        i[_ + P + 0] = x + b, i[_ + P + 1] = b + (Math.abs(x) + b) * le;
      }
    }
    return i;
  }
  /**
   * A convenience function for performing a raycast based on a mesh. Results are formed like
   * three.js raycast results in world frame.
   *
   * @param {Object3D} object
   * @param {Raycaster} raycaster
   * @param {Array<Intersection>} [intersects=[]]
   * @returns {Array<Intersection>}
   */
  raycastObject3D(e, o, i = []) {
    const { material: s } = e;
    if (s === void 0)
      return;
    Vr.copy(e.matrixWorld).invert(), ne.copy(o.ray).applyMatrix4(Vr), Fr.setFromMatrixScale(e.matrixWorld), zr.copy(ne.direction).multiply(Fr);
    const c = zr.length(), l = o.near / c, h = o.far / c;
    if (o.firstHitOnly === !0) {
      let y = this.raycastFirst(ne, s, l, h);
      y = Rr(y, e, o), y && i.push(y);
    } else {
      const y = this.raycast(ne, s, l, h);
      for (let w = 0, p = y.length; w < p; w++) {
        const f = Rr(y[w], e, o);
        f && i.push(f);
      }
    }
    return i;
  }
  /**
   * Refit the node bounds to the current triangle positions. This is quicker than regenerating
   * a new BVH but will not be optimal after significant changes to the vertices. `nodeIndices`
   * is a set of node indices (provided by the `shapecast` function) that need to be refit
   * including all internal nodes.
   *
   * @param {Set<number>|Array<number>|null} [nodeIndices=null]
   */
  refit(e = null) {
    return (this.indirect ? Ri : xi)(this, e);
  }
  /* Core Cast Functions */
  /**
   * Returns all raycast triangle hits in unsorted order. It is expected that `ray` is in the
   * frame of the BVH already. Likewise the returned results are also provided in the local
   * frame of the BVH. The `side` identifier is used to determine the side to check when
   * raycasting or a material with the given side field can be passed. If an array of materials
   * is provided then it is expected that the geometry has groups and the appropriate material
   * side is used per group.
   *
   * Note that unlike three.js' Raycaster results the points and distances in the intersections
   * returned from this function are relative to the local frame of the MeshBVH. When using the
   * `acceleratedRaycast` function as an override for `Mesh.raycast` they are transformed into
   * world space to be consistent with three's results.
   *
   * @param {Ray} ray
   * @param {number|Material|Array<Material>} [materialOrSide=FrontSide]
   * @param {number} [near=0]
   * @param {number} [far=Infinity]
   * @returns {Array<Intersection>}
   */
  raycast(e, o = wr, i = 0, s = 1 / 0) {
    const c = this._roots, l = [], h = this.indirect ? zi : _i;
    for (let y = 0, w = c.length; y < w; y++)
      h(this, y, o, e, l, i, s);
    return l;
  }
  /**
   * Returns the first raycast hit in the model. This is typically much faster than returning
   * all hits. See `raycast` for information on the side and material options as well as the
   * frame of the returned intersections.
   *
   * @param {Ray} ray
   * @param {number|Material|Array<Material>} [materialOrSide=FrontSide]
   * @param {number} [near=0]
   * @param {number} [far=Infinity]
   * @returns {Intersection|null}
   */
  raycastFirst(e, o = wr, i = 0, s = 1 / 0) {
    const c = this._roots;
    let l = null;
    const h = this.indirect ? Fi : Si;
    for (let y = 0, w = c.length; y < w; y++) {
      const p = h(this, y, o, e, i, s);
      p != null && (l == null || p.distance < l.distance) && (l = p);
    }
    return l;
  }
  /**
   * Returns whether or not the mesh intersects the given geometry.
   *
   * The `geometryToBvh` parameter is the transform of the geometry in the BVH's local frame.
   *
   * Performance improves considerably if the provided geometry also has a `boundsTree`.
   *
   * @param {BufferGeometry} otherGeometry
   * @param {Matrix4} geometryToBvh - Transform of `otherGeometry` into the local space of
   *   this BVH.
   * @returns {boolean}
   */
  intersectsGeometry(e, o) {
    let i = !1;
    const s = this._roots, c = this.indirect ? Ni : Ii;
    for (let l = 0, h = s.length; l < h && (i = c(this, l, e, o), !i); l++)
      ;
    return i;
  }
  /**
   * A generalized cast function that can be used to implement intersection logic for custom
   * shapes. This is used internally for `intersectsBox`, `intersectsSphere`, and more. The
   * function returns as soon as a triangle has been reported as intersected and returns `true`
   * if a triangle has been intersected.
   *
   * @param {Object} callbacks
   * @param {IntersectsBoundsCallback} callbacks.intersectsBounds
   * @param {IntersectsTriangleCallback} [callbacks.intersectsTriangle]
   * @param {IntersectsRangeCallback} [callbacks.intersectsRange]
   * @param {BoundsTraverseOrderCallback} [callbacks.boundsTraverseOrder]
   * @returns {boolean}
   */
  shapecast(e) {
    const o = zt.getPrimitive(), i = super.shapecast(
      {
        ...e,
        intersectsPrimitive: e.intersectsTriangle,
        scratchPrimitive: o,
        // TODO: is the performance significant enough for the added complexity here?
        // can we just use one function?
        iterate: this.indirect ? Mi : di
      }
    );
    return zt.releasePrimitive(o), i;
  }
  /**
   * A generalized cast function that traverses two BVH structures simultaneously to perform
   * intersection tests between them. This is used internally by `intersectsGeometry`. The
   * function returns `true` as soon as a triangle pair has been reported as intersected by
   * the callbacks.
   *
   * `matrixToLocal` is a Matrix4 that transforms `otherBvh` into the local space of this BVH.
   * The other BVH's triangles are transformed by this matrix before intersection tests.
   *
   * @param {MeshBVH} otherBvh
   * @param {Matrix4} matrixToLocal - Transforms `otherBvh` into the local space of this BVH.
   * @param {Object} callbacks
   * @param {IntersectsRangesCallback} [callbacks.intersectsRanges]
   * @param {IntersectsTrianglesCallback} [callbacks.intersectsTriangles]
   * @returns {boolean}
   */
  bvhcast(e, o, i) {
    let {
      intersectsRanges: s,
      intersectsTriangles: c
    } = i;
    const l = zt.getPrimitive(), h = this.geometry.index, y = this.geometry.attributes.position, w = zt.getPrimitive(), p = e.geometry.index, f = e.geometry.attributes.position;
    if (c) {
      if (!(e instanceof ge))
        throw new Error('MeshBVH: "intersectsTriangles" callback can only be used with another MeshBVH.');
      const g = (u, A, I, S, B, _, r, t) => {
        for (let v = I, n = I + S; v < n; v++) {
          const E = e.resolveTriangleIndex(v);
          At(w, E * 3, p, f), w.a.applyMatrix4(o), w.b.applyMatrix4(o), w.c.applyMatrix4(o), w.needsUpdate = !0;
          for (let T = u, d = u + A; T < d; T++) {
            const x = this.resolveTriangleIndex(T);
            if (At(l, x * 3, h, y), l.needsUpdate = !0, c(l, w, x, E, B, _, r, t))
              return !0;
          }
        }
        return !1;
      };
      if (s) {
        const u = s;
        s = function(A, I, S, B, _, r, t, v) {
          return u(A, I, S, B, _, r, t, v) ? !0 : g(A, I, S, B, _, r, t, v);
        };
      } else
        s = g;
    }
    return super.bvhcast(e, o, { intersectsRanges: s });
  }
  /* Derived Cast Functions */
  /**
   * Returns whether or not the mesh intersects the given box.
   *
   * The `boxToBvh` parameter is the transform of the box in the meshes frame.
   *
   * @param {Box3} box
   * @param {Matrix4} boxToBvh - Transform of the box in the local space of this BVH.
   * @returns {boolean}
   */
  intersectsBox(e, o) {
    return te.set(e.min, e.max, o), te.needsUpdate = !0, this.shapecast(
      {
        intersectsBounds: (i) => te.intersectsBox(i),
        intersectsTriangle: (i) => te.intersectsTriangle(i)
      }
    );
  }
  /**
   * Returns whether or not the mesh intersects the given sphere.
   *
   * @param {Sphere} sphere
   * @returns {boolean}
   */
  intersectsSphere(e) {
    return this.shapecast(
      {
        intersectsBounds: (o) => e.intersectsBox(o),
        intersectsTriangle: (o) => o.intersectsSphere(e)
      }
    );
  }
  /**
   * Computes the closest distance from the geometry to the mesh and puts the closest point on
   * the mesh in `target1` (in the frame of the BVH) and the closest point on the other
   * geometry in `target2` (in the geometry frame). If `target1` is not provided a new Object
   * is created and returned from the function.
   *
   * The `geometryToBvh` parameter is the transform of the geometry in the BVH's local frame.
   *
   * If a point is found that is closer than `minThreshold` then the function will return that
   * result early. Any triangles or points outside of `maxThreshold` are ignored. If no point
   * is found within the min / max thresholds then `null` is returned and the target objects
   * are not modified.
   *
   * The returned faceIndex in `target1` and `target2` can be used with the standalone function
   * `getTriangleHitPointInfo` to obtain more information like UV coordinates, triangle normal
   * and materialIndex.
   *
   * @note This function can be very slow if `geometry` does not have a `geometry.boundsTree`
   * computed.
   *
   * @param {BufferGeometry} otherGeometry
   * @param {Matrix4} geometryToBvh - Transform of `otherGeometry` into the local space of
   *   this BVH.
   * @param {HitPointInfo} [target1={}]
   * @param {HitPointInfo} [target2={}]
   * @param {number} [minThreshold=0]
   * @param {number} [maxThreshold=Infinity]
   * @returns {HitPointInfo|null}
   */
  closestPointToGeometry(e, o, i = {}, s = {}, c = 0, l = 1 / 0) {
    return (this.indirect ? ki : Di)(
      this,
      e,
      o,
      i,
      s,
      c,
      l
    );
  }
  /**
   * Computes the closest distance from the point to the mesh and gives additional information
   * in `target`. The target can be left undefined to default to a new object which is
   * ultimately returned by the function.
   *
   * If a point is found that is closer than `minThreshold` then the function will return that
   * result early. Any triangles or points outside of `maxThreshold` are ignored. If no point
   * is found within the min / max thresholds then `null` is returned and the `target` object
   * is not modified.
   *
   * The returned faceIndex can be used with the standalone function `getTriangleHitPointInfo`
   * to obtain more information like UV coordinates, triangle normal and materialIndex.
   *
   * @param {Vector3} point
   * @param {HitPointInfo} [target={}]
   * @param {number} [minThreshold=0]
   * @param {number} [maxThreshold=Infinity]
   * @returns {HitPointInfo|null}
   */
  closestPointToPoint(e, o = {}, i = 0, s = 1 / 0) {
    return pi(
      this,
      e,
      o,
      i,
      s
    );
  }
}
const bo = 1e-6, Hi = bo * 0.5, Mo = Math.pow(10, -Math.log10(bo)), qi = Hi * Mo;
function Ht(a) {
  return ~~(a * Mo + qi);
}
function Gi(a) {
  return `${Ht(a.x)},${Ht(a.y)}`;
}
function Nr(a) {
  return `${Ht(a.x)},${Ht(a.y)},${Ht(a.z)}`;
}
function Xi(a) {
  return `${Ht(a.x)},${Ht(a.y)},${Ht(a.z)},${Ht(a.w)}`;
}
function Wi(a, e, o) {
  o.direction.subVectors(e, a).normalize();
  const i = a.dot(o.direction);
  return o.origin.copy(a).addScaledVector(o.direction, -i), o;
}
function _o() {
  return typeof SharedArrayBuffer < "u";
}
function Yi(a) {
  if (a.buffer instanceof SharedArrayBuffer)
    return a;
  const e = a.constructor, o = a.buffer, i = new SharedArrayBuffer(o.byteLength), s = new Uint8Array(o);
  return new Uint8Array(i).set(s, 0), new e(i);
}
function Zi(a) {
  return a.index ? a.index.count : a.attributes.position.count;
}
function hr(a) {
  return Zi(a) / 3;
}
const ji = 1e-8, Qi = new U();
function Ki(a) {
  return ~~(a / 3);
}
function Ji(a) {
  return a % 3;
}
function Ur(a, e) {
  return a.start - e.start;
}
function Lr(a, e) {
  return Qi.subVectors(e, a.origin).dot(a.direction);
}
function mi(a, e, o, i = ji) {
  a.sort(Ur), e.sort(Ur);
  for (let h = 0; h < a.length; h++) {
    const y = a[h];
    for (let w = 0; w < e.length; w++) {
      const p = e[w];
      if (!(p.start > y.end)) {
        if (y.end < p.start || p.end < y.start)
          continue;
        if (y.start <= p.start && y.end >= p.end)
          c(p.end, y.end) || a.splice(h + 1, 0, {
            start: p.end,
            end: y.end,
            index: y.index
          }), y.end = p.start, p.start = 0, p.end = 0;
        else if (y.start >= p.start && y.end <= p.end)
          c(y.end, p.end) || e.splice(w + 1, 0, {
            start: y.end,
            end: p.end,
            index: p.index
          }), p.end = y.start, y.start = 0, y.end = 0;
        else if (y.start <= p.start && y.end <= p.end) {
          const f = y.end;
          y.end = p.start, p.start = f;
        } else if (y.start >= p.start && y.end >= p.end) {
          const f = p.end;
          p.end = y.start, y.start = f;
        } else
          throw new Error();
      }
      if (o.has(y.index) || o.set(y.index, []), o.has(p.index) || o.set(p.index, []), o.get(y.index).push(p.index), o.get(p.index).push(y.index), l(p) && (e.splice(w, 1), w--), l(y)) {
        a.splice(h, 1), h--;
        break;
      }
    }
  }
  s(a), s(e);
  function s(h) {
    for (let y = 0; y < h.length; y++)
      l(h[y]) && (h.splice(y, 1), y--);
  }
  function c(h, y) {
    return Math.abs(y - h) < i;
  }
  function l(h) {
    return Math.abs(h.end - h.start) < i;
  }
}
const Or = 1e-5, $r = 1e-4;
class ts {
  constructor() {
    this._rays = [];
  }
  addRay(e) {
    this._rays.push(e);
  }
  findClosestRay(e) {
    const o = this._rays, i = e.clone();
    i.direction.multiplyScalar(-1);
    let s = 1 / 0, c = null;
    for (let y = 0, w = o.length; y < w; y++) {
      const p = o[y];
      if (l(p, e) && l(p, i))
        continue;
      const f = h(p, e), g = h(p, i), u = Math.min(f, g);
      u < s && (s = u, c = p);
    }
    return c;
    function l(y, w) {
      const p = y.origin.distanceTo(w.origin) > Or;
      return y.direction.angleTo(w.direction) > $r || p;
    }
    function h(y, w) {
      const p = y.origin.distanceTo(w.origin), f = y.direction.angleTo(w.direction);
      return p / Or + f / $r;
    }
  }
}
const Ve = new U(), Fe = new U(), ee = new or();
function ns(a, e, o) {
  const i = a.attributes, s = a.index, c = i.position, l = /* @__PURE__ */ new Map(), h = /* @__PURE__ */ new Map(), y = Array.from(e), w = new ts();
  for (let p = 0, f = y.length; p < f; p++) {
    const g = y[p], u = Ki(g), A = Ji(g);
    let I = 3 * u + A, S = 3 * u + (A + 1) % 3;
    s && (I = s.getX(I), S = s.getX(S)), Ve.fromBufferAttribute(c, I), Fe.fromBufferAttribute(c, S), Wi(Ve, Fe, ee);
    let B, _ = w.findClosestRay(ee);
    _ === null && (_ = ee.clone(), w.addRay(_)), h.has(_) || h.set(_, {
      forward: [],
      reverse: [],
      ray: _
    }), B = h.get(_);
    let r = Lr(_, Ve), t = Lr(_, Fe);
    r > t && ([r, t] = [t, r]), ee.direction.dot(_.direction) < 0 ? B.reverse.push({ start: r, end: t, index: g }) : B.forward.push({ start: r, end: t, index: g });
  }
  return h.forEach(({ forward: p, reverse: f }, g) => {
    mi(p, f, l, o), p.length === 0 && f.length === 0 && h.delete(g);
  }), {
    disjointConnectivityMap: l,
    fragmentMap: h
  };
}
const es = new Zt(), Ne = new U(), rs = new $n(), Ue = ["", "", ""];
class os {
  constructor() {
    this.data = null, this.disjointConnections = null, this.unmatchedDisjointEdges = null, this.unmatchedEdges = -1, this.matchedEdges = -1, this.useDrawRange = !0, this.useAllAttributes = !1, this.matchDisjointEdges = !1, this.degenerateEpsilon = 1e-8;
  }
  getSiblingTriangleIndex(e, o) {
    const i = this.data[e * 3 + o];
    return i === -1 ? -1 : ~~(i / 3);
  }
  getSiblingEdgeIndex(e, o) {
    const i = this.data[e * 3 + o];
    return i === -1 ? -1 : i % 3;
  }
  getDisjointSiblingTriangleIndices(e, o) {
    const i = e * 3 + o, s = this.disjointConnections.get(i);
    return s ? s.map((c) => ~~(c / 3)) : [];
  }
  getDisjointSiblingEdgeIndices(e, o) {
    const i = e * 3 + o, s = this.disjointConnections.get(i);
    return s ? s.map((c) => c % 3) : [];
  }
  isFullyConnected() {
    return this.unmatchedEdges === 0;
  }
  updateFrom(e) {
    const { useAllAttributes: o, useDrawRange: i, matchDisjointEdges: s, degenerateEpsilon: c } = this, l = o ? r : _, h = /* @__PURE__ */ new Map(), { attributes: y } = e, w = o ? Object.keys(y) : null, p = e.index, f = y.position;
    let g = hr(e);
    const u = g;
    let A = 0;
    i && (A = e.drawRange.start, e.drawRange.count !== 1 / 0 && (g = ~~(e.drawRange.count / 3)));
    let I = this.data;
    (!I || I.length < 3 * u) && (I = new Int32Array(3 * u)), I.fill(-1);
    let S = 0, B = /* @__PURE__ */ new Set();
    for (let t = A, v = g * 3 + A; t < v; t += 3) {
      const n = t;
      for (let E = 0; E < 3; E++) {
        let T = n + E;
        p && (T = p.getX(T)), Ue[E] = l(T);
      }
      for (let E = 0; E < 3; E++) {
        const T = (E + 1) % 3, d = Ue[E], x = Ue[T], M = `${x}_${d}`;
        if (h.has(M)) {
          const b = n + E, P = h.get(M);
          I[b] = P, I[P] = b, h.delete(M), S += 2, B.delete(P);
        } else {
          const b = `${d}_${x}`, P = n + E;
          h.set(b, P), B.add(P);
        }
      }
    }
    if (s) {
      const {
        fragmentMap: t,
        disjointConnectivityMap: v
      } = ns(e, B, c);
      B.clear(), t.forEach(({ forward: n, reverse: E }) => {
        n.forEach(({ index: T }) => B.add(T)), E.forEach(({ index: T }) => B.add(T));
      }), this.unmatchedDisjointEdges = t, this.disjointConnections = v, S = g * 3 - B.size;
    }
    this.matchedEdges = S, this.unmatchedEdges = B.size, this.data = I;
    function _(t) {
      return Ne.fromBufferAttribute(f, t), Nr(Ne);
    }
    function r(t) {
      let v = "";
      for (let n = 0, E = w.length; n < E; n++) {
        const T = y[w[n]];
        let d;
        switch (T.itemSize) {
          case 1:
            d = Ht(T.getX(t));
            break;
          case 2:
            d = Gi(es.fromBufferAttribute(T, t));
            break;
          case 3:
            d = Nr(Ne.fromBufferAttribute(T, t));
            break;
          case 4:
            d = Xi(rs.fromBufferAttribute(T, t));
            break;
        }
        v !== "" && (v += "|"), v += d;
      }
      return v;
    }
  }
}
class we extends Uo {
  constructor(...e) {
    super(...e), this.isBrush = !0, this._previousMatrix = new Ct(), this._previousMatrix.elements.fill(0), this._halfEdges = null, this._boundsTree = null, this._groupIndices = null, this._hash = null;
  }
  markUpdated() {
    this._previousMatrix.copy(this.matrix);
  }
  isDirty() {
    const { matrix: e, _previousMatrix: o } = this, i = e.elements, s = o.elements;
    for (let c = 0; c < 16; c++)
      if (i[c] !== s[c])
        return !0;
    return !1;
  }
  prepareGeometry() {
    const e = this.geometry, o = e.attributes, i = _o(), s = e.index, c = e.attributes.position, l = s ? `${s.uuid}_${s.count}_${s.version}` : "-1_-1_-1", h = `${c.uuid}_${c.count}_${c.version}`, y = `${e.uuid}_${l}_${h}`;
    if (this._hash === y)
      return;
    if (this._hash = y, i)
      for (const g in o) {
        const u = o[g];
        if (u.isInterleavedBufferAttribute)
          throw new Error("Brush: InterleavedBufferAttributes are not supported.");
        u.array = Yi(u.array);
      }
    e.boundsTree = new ge(e, { targetLeafSize: 3, indirect: !0, useSharedArrayBuffer: i }), e.halfEdges || (e.halfEdges = new os()), e.halfEdges.updateFrom(e);
    const w = hr(e);
    (!e.groupIndices || e.groupIndices.length !== w) && (e.groupIndices = new Uint16Array(w));
    const p = e.groupIndices, f = e.groups;
    for (let g = 0, u = f.length; g < u; g++) {
      const { start: A, count: I } = f[g];
      for (let S = A / 3, B = (A + I) / 3; S < B; S++)
        p[S] = g;
    }
  }
  disposeCacheData() {
    const { geometry: e } = this;
    e.halfEdges = null, e.boundsTree = null, e.groupIndices = null;
  }
}
var is = Object.getOwnPropertyNames, Dt = (a, e) => function() {
  return e || (0, a[is(a)[0]])((e = { exports: {} }).exports, e), e.exports;
}, be = Dt({
  "node_modules/binary-search-bounds/search-bounds.js"(a, e) {
    function o(y, w, p, f, g) {
      for (var u = g + 1; f <= g; ) {
        var A = f + g >>> 1, I = y[A], S = p !== void 0 ? p(I, w) : I - w;
        S >= 0 ? (u = A, g = A - 1) : f = A + 1;
      }
      return u;
    }
    function i(y, w, p, f, g) {
      for (var u = g + 1; f <= g; ) {
        var A = f + g >>> 1, I = y[A], S = p !== void 0 ? p(I, w) : I - w;
        S > 0 ? (u = A, g = A - 1) : f = A + 1;
      }
      return u;
    }
    function s(y, w, p, f, g) {
      for (var u = f - 1; f <= g; ) {
        var A = f + g >>> 1, I = y[A], S = p !== void 0 ? p(I, w) : I - w;
        S < 0 ? (u = A, f = A + 1) : g = A - 1;
      }
      return u;
    }
    function c(y, w, p, f, g) {
      for (var u = f - 1; f <= g; ) {
        var A = f + g >>> 1, I = y[A], S = p !== void 0 ? p(I, w) : I - w;
        S <= 0 ? (u = A, f = A + 1) : g = A - 1;
      }
      return u;
    }
    function l(y, w, p, f, g) {
      for (; f <= g; ) {
        var u = f + g >>> 1, A = y[u], I = p !== void 0 ? p(A, w) : A - w;
        if (I === 0)
          return u;
        I <= 0 ? f = u + 1 : g = u - 1;
      }
      return -1;
    }
    function h(y, w, p, f, g, u) {
      return typeof p == "function" ? u(y, w, p, f === void 0 ? 0 : f | 0, g === void 0 ? y.length - 1 : g | 0) : u(y, w, void 0, p === void 0 ? 0 : p | 0, f === void 0 ? y.length - 1 : f | 0);
    }
    e.exports = {
      ge: function(y, w, p, f, g) {
        return h(y, w, p, f, g, o);
      },
      gt: function(y, w, p, f, g) {
        return h(y, w, p, f, g, i);
      },
      lt: function(y, w, p, f, g) {
        return h(y, w, p, f, g, s);
      },
      le: function(y, w, p, f, g) {
        return h(y, w, p, f, g, c);
      },
      eq: function(y, w, p, f, g) {
        return h(y, w, p, f, g, l);
      }
    };
  }
}), fr = Dt({
  "node_modules/two-product/two-product.js"(a, e) {
    e.exports = i;
    var o = +(Math.pow(2, 27) + 1);
    function i(s, c, l) {
      var h = s * c, y = o * s, w = y - s, p = y - w, f = s - p, g = o * c, u = g - c, A = g - u, I = c - A, S = h - p * A, B = S - f * A, _ = B - p * I, r = f * I - _;
      return l ? (l[0] = r, l[1] = h, l) : [r, h];
    }
  }
}), To = Dt({
  "node_modules/robust-sum/robust-sum.js"(a, e) {
    e.exports = i;
    function o(s, c) {
      var l = s + c, h = l - s, y = l - h, w = c - h, p = s - y, f = p + w;
      return f ? [f, l] : [l];
    }
    function i(s, c) {
      var l = s.length | 0, h = c.length | 0;
      if (l === 1 && h === 1)
        return o(s[0], c[0]);
      var y = l + h, w = new Array(y), p = 0, f = 0, g = 0, u = Math.abs, A = s[f], I = u(A), S = c[g], B = u(S), _, r;
      I < B ? (r = A, f += 1, f < l && (A = s[f], I = u(A))) : (r = S, g += 1, g < h && (S = c[g], B = u(S))), f < l && I < B || g >= h ? (_ = A, f += 1, f < l && (A = s[f], I = u(A))) : (_ = S, g += 1, g < h && (S = c[g], B = u(S)));
      for (var t = _ + r, v = t - _, n = r - v, E = n, T = t, d, x, M, b, P; f < l && g < h; )
        I < B ? (_ = A, f += 1, f < l && (A = s[f], I = u(A))) : (_ = S, g += 1, g < h && (S = c[g], B = u(S))), r = E, t = _ + r, v = t - _, n = r - v, n && (w[p++] = n), d = T + t, x = d - T, M = d - x, b = t - x, P = T - M, E = P + b, T = d;
      for (; f < l; )
        _ = A, r = E, t = _ + r, v = t - _, n = r - v, n && (w[p++] = n), d = T + t, x = d - T, M = d - x, b = t - x, P = T - M, E = P + b, T = d, f += 1, f < l && (A = s[f]);
      for (; g < h; )
        _ = S, r = E, t = _ + r, v = t - _, n = r - v, n && (w[p++] = n), d = T + t, x = d - T, M = d - x, b = t - x, P = T - M, E = P + b, T = d, g += 1, g < h && (S = c[g]);
      return E && (w[p++] = E), T && (w[p++] = T), p || (w[p++] = 0), w.length = p, w;
    }
  }
}), ss = Dt({
  "node_modules/two-sum/two-sum.js"(a, e) {
    e.exports = o;
    function o(i, s, c) {
      var l = i + s, h = l - i, y = l - h, w = s - h, p = i - y;
      return c ? (c[0] = p + w, c[1] = l, c) : [p + w, l];
    }
  }
}), So = Dt({
  "node_modules/robust-scale/robust-scale.js"(a, e) {
    var o = fr(), i = ss();
    e.exports = s;
    function s(c, l) {
      var h = c.length;
      if (h === 1) {
        var y = o(c[0], l);
        return y[0] ? y : [y[1]];
      }
      var w = new Array(2 * h), p = [0.1, 0.1], f = [0.1, 0.1], g = 0;
      o(c[0], l, p), p[0] && (w[g++] = p[0]);
      for (var u = 1; u < h; ++u) {
        o(c[u], l, f);
        var A = p[1];
        i(A, f[0], p), p[0] && (w[g++] = p[0]);
        var I = f[1], S = p[1], B = I + S, _ = B - I, r = S - _;
        p[1] = B, r && (w[g++] = r);
      }
      return p[1] && (w[g++] = p[1]), g === 0 && (w[g++] = 0), w.length = g, w;
    }
  }
}), Io = Dt({
  "node_modules/robust-subtract/robust-diff.js"(a, e) {
    e.exports = i;
    function o(s, c) {
      var l = s + c, h = l - s, y = l - h, w = c - h, p = s - y, f = p + w;
      return f ? [f, l] : [l];
    }
    function i(s, c) {
      var l = s.length | 0, h = c.length | 0;
      if (l === 1 && h === 1)
        return o(s[0], -c[0]);
      var y = l + h, w = new Array(y), p = 0, f = 0, g = 0, u = Math.abs, A = s[f], I = u(A), S = -c[g], B = u(S), _, r;
      I < B ? (r = A, f += 1, f < l && (A = s[f], I = u(A))) : (r = S, g += 1, g < h && (S = -c[g], B = u(S))), f < l && I < B || g >= h ? (_ = A, f += 1, f < l && (A = s[f], I = u(A))) : (_ = S, g += 1, g < h && (S = -c[g], B = u(S)));
      for (var t = _ + r, v = t - _, n = r - v, E = n, T = t, d, x, M, b, P; f < l && g < h; )
        I < B ? (_ = A, f += 1, f < l && (A = s[f], I = u(A))) : (_ = S, g += 1, g < h && (S = -c[g], B = u(S))), r = E, t = _ + r, v = t - _, n = r - v, n && (w[p++] = n), d = T + t, x = d - T, M = d - x, b = t - x, P = T - M, E = P + b, T = d;
      for (; f < l; )
        _ = A, r = E, t = _ + r, v = t - _, n = r - v, n && (w[p++] = n), d = T + t, x = d - T, M = d - x, b = t - x, P = T - M, E = P + b, T = d, f += 1, f < l && (A = s[f]);
      for (; g < h; )
        _ = S, r = E, t = _ + r, v = t - _, n = r - v, n && (w[p++] = n), d = T + t, x = d - T, M = d - x, b = t - x, P = T - M, E = P + b, T = d, g += 1, g < h && (S = -c[g]);
      return E && (w[p++] = E), T && (w[p++] = T), p || (w[p++] = 0), w.length = p, w;
    }
  }
}), as = Dt({
  "node_modules/robust-orientation/orientation.js"(a, e) {
    var o = fr(), i = To(), s = So(), c = Io(), l = 5, h = 11102230246251565e-32, y = (3 + 16 * h) * h, w = (7 + 56 * h) * h;
    function p(t, v, n, E) {
      return function(d, x, M) {
        var b = t(t(v(x[1], M[0]), v(-M[1], x[0])), t(v(d[1], x[0]), v(-x[1], d[0]))), P = t(v(d[1], M[0]), v(-M[1], d[0])), C = E(b, P);
        return C[C.length - 1];
      };
    }
    function f(t, v, n, E) {
      return function(d, x, M, b) {
        var P = t(t(n(t(v(M[1], b[0]), v(-b[1], M[0])), x[2]), t(n(t(v(x[1], b[0]), v(-b[1], x[0])), -M[2]), n(t(v(x[1], M[0]), v(-M[1], x[0])), b[2]))), t(n(t(v(x[1], b[0]), v(-b[1], x[0])), d[2]), t(n(t(v(d[1], b[0]), v(-b[1], d[0])), -x[2]), n(t(v(d[1], x[0]), v(-x[1], d[0])), b[2])))), C = t(t(n(t(v(M[1], b[0]), v(-b[1], M[0])), d[2]), t(n(t(v(d[1], b[0]), v(-b[1], d[0])), -M[2]), n(t(v(d[1], M[0]), v(-M[1], d[0])), b[2]))), t(n(t(v(x[1], M[0]), v(-M[1], x[0])), d[2]), t(n(t(v(d[1], M[0]), v(-M[1], d[0])), -x[2]), n(t(v(d[1], x[0]), v(-x[1], d[0])), M[2])))), D = E(P, C);
        return D[D.length - 1];
      };
    }
    function g(t, v, n, E) {
      return function(d, x, M, b, P) {
        var C = t(t(t(n(t(n(t(v(b[1], P[0]), v(-P[1], b[0])), M[2]), t(n(t(v(M[1], P[0]), v(-P[1], M[0])), -b[2]), n(t(v(M[1], b[0]), v(-b[1], M[0])), P[2]))), x[3]), t(n(t(n(t(v(b[1], P[0]), v(-P[1], b[0])), x[2]), t(n(t(v(x[1], P[0]), v(-P[1], x[0])), -b[2]), n(t(v(x[1], b[0]), v(-b[1], x[0])), P[2]))), -M[3]), n(t(n(t(v(M[1], P[0]), v(-P[1], M[0])), x[2]), t(n(t(v(x[1], P[0]), v(-P[1], x[0])), -M[2]), n(t(v(x[1], M[0]), v(-M[1], x[0])), P[2]))), b[3]))), t(n(t(n(t(v(M[1], b[0]), v(-b[1], M[0])), x[2]), t(n(t(v(x[1], b[0]), v(-b[1], x[0])), -M[2]), n(t(v(x[1], M[0]), v(-M[1], x[0])), b[2]))), -P[3]), t(n(t(n(t(v(b[1], P[0]), v(-P[1], b[0])), x[2]), t(n(t(v(x[1], P[0]), v(-P[1], x[0])), -b[2]), n(t(v(x[1], b[0]), v(-b[1], x[0])), P[2]))), d[3]), n(t(n(t(v(b[1], P[0]), v(-P[1], b[0])), d[2]), t(n(t(v(d[1], P[0]), v(-P[1], d[0])), -b[2]), n(t(v(d[1], b[0]), v(-b[1], d[0])), P[2]))), -x[3])))), t(t(n(t(n(t(v(x[1], P[0]), v(-P[1], x[0])), d[2]), t(n(t(v(d[1], P[0]), v(-P[1], d[0])), -x[2]), n(t(v(d[1], x[0]), v(-x[1], d[0])), P[2]))), b[3]), t(n(t(n(t(v(x[1], b[0]), v(-b[1], x[0])), d[2]), t(n(t(v(d[1], b[0]), v(-b[1], d[0])), -x[2]), n(t(v(d[1], x[0]), v(-x[1], d[0])), b[2]))), -P[3]), n(t(n(t(v(M[1], b[0]), v(-b[1], M[0])), x[2]), t(n(t(v(x[1], b[0]), v(-b[1], x[0])), -M[2]), n(t(v(x[1], M[0]), v(-M[1], x[0])), b[2]))), d[3]))), t(n(t(n(t(v(M[1], b[0]), v(-b[1], M[0])), d[2]), t(n(t(v(d[1], b[0]), v(-b[1], d[0])), -M[2]), n(t(v(d[1], M[0]), v(-M[1], d[0])), b[2]))), -x[3]), t(n(t(n(t(v(x[1], b[0]), v(-b[1], x[0])), d[2]), t(n(t(v(d[1], b[0]), v(-b[1], d[0])), -x[2]), n(t(v(d[1], x[0]), v(-x[1], d[0])), b[2]))), M[3]), n(t(n(t(v(x[1], M[0]), v(-M[1], x[0])), d[2]), t(n(t(v(d[1], M[0]), v(-M[1], d[0])), -x[2]), n(t(v(d[1], x[0]), v(-x[1], d[0])), M[2]))), -b[3]))))), D = t(t(t(n(t(n(t(v(b[1], P[0]), v(-P[1], b[0])), M[2]), t(n(t(v(M[1], P[0]), v(-P[1], M[0])), -b[2]), n(t(v(M[1], b[0]), v(-b[1], M[0])), P[2]))), d[3]), n(t(n(t(v(b[1], P[0]), v(-P[1], b[0])), d[2]), t(n(t(v(d[1], P[0]), v(-P[1], d[0])), -b[2]), n(t(v(d[1], b[0]), v(-b[1], d[0])), P[2]))), -M[3])), t(n(t(n(t(v(M[1], P[0]), v(-P[1], M[0])), d[2]), t(n(t(v(d[1], P[0]), v(-P[1], d[0])), -M[2]), n(t(v(d[1], M[0]), v(-M[1], d[0])), P[2]))), b[3]), n(t(n(t(v(M[1], b[0]), v(-b[1], M[0])), d[2]), t(n(t(v(d[1], b[0]), v(-b[1], d[0])), -M[2]), n(t(v(d[1], M[0]), v(-M[1], d[0])), b[2]))), -P[3]))), t(t(n(t(n(t(v(M[1], P[0]), v(-P[1], M[0])), x[2]), t(n(t(v(x[1], P[0]), v(-P[1], x[0])), -M[2]), n(t(v(x[1], M[0]), v(-M[1], x[0])), P[2]))), d[3]), n(t(n(t(v(M[1], P[0]), v(-P[1], M[0])), d[2]), t(n(t(v(d[1], P[0]), v(-P[1], d[0])), -M[2]), n(t(v(d[1], M[0]), v(-M[1], d[0])), P[2]))), -x[3])), t(n(t(n(t(v(x[1], P[0]), v(-P[1], x[0])), d[2]), t(n(t(v(d[1], P[0]), v(-P[1], d[0])), -x[2]), n(t(v(d[1], x[0]), v(-x[1], d[0])), P[2]))), M[3]), n(t(n(t(v(x[1], M[0]), v(-M[1], x[0])), d[2]), t(n(t(v(d[1], M[0]), v(-M[1], d[0])), -x[2]), n(t(v(d[1], x[0]), v(-x[1], d[0])), M[2]))), -P[3])))), z = E(C, D);
        return z[z.length - 1];
      };
    }
    function u(t) {
      var v = t === 3 ? p : t === 4 ? f : g;
      return v(i, o, s, c);
    }
    var A = u(3), I = u(4), S = [
      function() {
        return 0;
      },
      function() {
        return 0;
      },
      function(v, n) {
        return n[0] - v[0];
      },
      function(v, n, E) {
        var T = (v[1] - E[1]) * (n[0] - E[0]), d = (v[0] - E[0]) * (n[1] - E[1]), x = T - d, M;
        if (T > 0) {
          if (d <= 0)
            return x;
          M = T + d;
        } else if (T < 0) {
          if (d >= 0)
            return x;
          M = -(T + d);
        } else
          return x;
        var b = y * M;
        return x >= b || x <= -b ? x : A(v, n, E);
      },
      function(v, n, E, T) {
        var d = v[0] - T[0], x = n[0] - T[0], M = E[0] - T[0], b = v[1] - T[1], P = n[1] - T[1], C = E[1] - T[1], D = v[2] - T[2], z = n[2] - T[2], R = E[2] - T[2], V = x * C, F = M * P, X = M * b, L = d * C, $ = d * P, k = x * b, H = D * (V - F) + z * (X - L) + R * ($ - k), q = (Math.abs(V) + Math.abs(F)) * Math.abs(D) + (Math.abs(X) + Math.abs(L)) * Math.abs(z) + (Math.abs($) + Math.abs(k)) * Math.abs(R), Q = w * q;
        return H > Q || -H > Q ? H : I(v, n, E, T);
      }
    ];
    function B(t) {
      var v = S[t.length];
      return v || (v = S[t.length] = u(t.length)), v.apply(void 0, t);
    }
    function _(t, v, n, E, T, d, x) {
      return function(b, P, C, D, z) {
        switch (arguments.length) {
          case 0:
          case 1:
            return 0;
          case 2:
            return E(b, P);
          case 3:
            return T(b, P, C);
          case 4:
            return d(b, P, C, D);
          case 5:
            return x(b, P, C, D, z);
        }
        for (var R = new Array(arguments.length), V = 0; V < arguments.length; ++V)
          R[V] = arguments[V];
        return t(R);
      };
    }
    function r() {
      for (; S.length <= l; )
        S.push(u(S.length));
      e.exports = _.apply(void 0, [B].concat(S));
      for (var t = 0; t <= l; ++t)
        e.exports[t] = S[t];
    }
    r();
  }
}), cs = Dt({
  "node_modules/cdt2d/lib/monotone.js"(a, e) {
    var o = be(), i = as()[3], s = 0, c = 1, l = 2;
    e.exports = I;
    function h(S, B, _, r, t) {
      this.a = S, this.b = B, this.idx = _, this.lowerIds = r, this.upperIds = t;
    }
    function y(S, B, _, r) {
      this.a = S, this.b = B, this.type = _, this.idx = r;
    }
    function w(S, B) {
      var _ = S.a[0] - B.a[0] || S.a[1] - B.a[1] || S.type - B.type;
      return _ || S.type !== s && (_ = i(S.a, S.b, B.b), _) ? _ : S.idx - B.idx;
    }
    function p(S, B) {
      return i(S.a, S.b, B);
    }
    function f(S, B, _, r, t) {
      for (var v = o.lt(B, r, p), n = o.gt(B, r, p), E = v; E < n; ++E) {
        for (var T = B[E], d = T.lowerIds, M = d.length; M > 1 && i(
          _[d[M - 2]],
          _[d[M - 1]],
          r
        ) > 0; )
          S.push(
            [
              d[M - 1],
              d[M - 2],
              t
            ]
          ), M -= 1;
        d.length = M, d.push(t);
        for (var x = T.upperIds, M = x.length; M > 1 && i(
          _[x[M - 2]],
          _[x[M - 1]],
          r
        ) < 0; )
          S.push(
            [
              x[M - 2],
              x[M - 1],
              t
            ]
          ), M -= 1;
        x.length = M, x.push(t);
      }
    }
    function g(S, B) {
      var _;
      return S.a[0] < B.a[0] ? _ = i(S.a, S.b, B.a) : _ = i(B.b, B.a, S.a), _ || (B.b[0] < S.b[0] ? _ = i(S.a, S.b, B.b) : _ = i(B.b, B.a, S.b), _ || S.idx - B.idx);
    }
    function u(S, B, _) {
      var r = o.le(S, _, g), t = S[r], v = t.upperIds, n = v[v.length - 1];
      t.upperIds = [n], S.splice(
        r + 1,
        0,
        new h(_.a, _.b, _.idx, [n], v)
      );
    }
    function A(S, B, _) {
      var r = _.a;
      _.a = _.b, _.b = r;
      var t = o.eq(S, _, g), v = S[t], n = S[t - 1];
      n.upperIds = v.upperIds, S.splice(t, 1);
    }
    function I(S, B) {
      for (var _ = S.length, r = B.length, t = [], v = 0; v < _; ++v)
        t.push(new y(
          S[v],
          null,
          s,
          v
        ));
      for (var v = 0; v < r; ++v) {
        var n = B[v], E = S[n[0]], T = S[n[1]];
        E[0] < T[0] ? t.push(
          new y(E, T, l, v),
          new y(T, E, c, v)
        ) : E[0] > T[0] && t.push(
          new y(T, E, l, v),
          new y(E, T, c, v)
        );
      }
      t.sort(w);
      for (var d = t[0].a[0] - (1 + Math.abs(t[0].a[0])) * Math.pow(2, -52), x = [new h([d, 1], [d, 0], -1, [], [])], M = [], v = 0, b = t.length; v < b; ++v) {
        var P = t[v], C = P.type;
        C === s ? f(M, x, S, P.a, P.idx) : C === l ? u(x, S, P) : A(x, S, P);
      }
      return M;
    }
  }
}), ls = Dt({
  "node_modules/cdt2d/lib/triangulation.js"(a, e) {
    var o = be();
    e.exports = l;
    function i(h, y) {
      this.stars = h, this.edges = y;
    }
    var s = i.prototype;
    function c(h, y, w) {
      for (var p = 1, f = h.length; p < f; p += 2)
        if (h[p - 1] === y && h[p] === w) {
          h[p - 1] = h[f - 2], h[p] = h[f - 1], h.length = f - 2;
          return;
        }
    }
    s.isConstraint = /* @__PURE__ */ (function() {
      var h = [0, 0];
      function y(w, p) {
        return w[0] - p[0] || w[1] - p[1];
      }
      return function(w, p) {
        return h[0] = Math.min(w, p), h[1] = Math.max(w, p), o.eq(this.edges, h, y) >= 0;
      };
    })(), s.removeTriangle = function(h, y, w) {
      var p = this.stars;
      c(p[h], y, w), c(p[y], w, h), c(p[w], h, y);
    }, s.addTriangle = function(h, y, w) {
      var p = this.stars;
      p[h].push(y, w), p[y].push(w, h), p[w].push(h, y);
    }, s.opposite = function(h, y) {
      for (var w = this.stars[y], p = 1, f = w.length; p < f; p += 2)
        if (w[p] === h)
          return w[p - 1];
      return -1;
    }, s.flip = function(h, y) {
      var w = this.opposite(h, y), p = this.opposite(y, h);
      this.removeTriangle(h, y, w), this.removeTriangle(y, h, p), this.addTriangle(h, p, w), this.addTriangle(y, w, p);
    }, s.edges = function() {
      for (var h = this.stars, y = [], w = 0, p = h.length; w < p; ++w)
        for (var f = h[w], g = 0, u = f.length; g < u; g += 2)
          y.push([f[g], f[g + 1]]);
      return y;
    }, s.cells = function() {
      for (var h = this.stars, y = [], w = 0, p = h.length; w < p; ++w)
        for (var f = h[w], g = 0, u = f.length; g < u; g += 2) {
          var A = f[g], I = f[g + 1];
          w < Math.min(A, I) && y.push([w, A, I]);
        }
      return y;
    };
    function l(h, y) {
      for (var w = new Array(h), p = 0; p < h; ++p)
        w[p] = [];
      return new i(w, y);
    }
  }
}), us = Dt({
  "node_modules/robust-in-sphere/in-sphere.js"(a, e) {
    var o = fr(), i = To(), s = Io(), c = So(), l = 6;
    function h(r) {
      var t = r === 3 ? f : r === 4 ? g : r === 5 ? u : A;
      return t(i, s, o, c);
    }
    function y() {
      return 0;
    }
    function w() {
      return 0;
    }
    function p() {
      return 0;
    }
    function f(r, t, v, n) {
      function E(T, d, x) {
        var M = v(T[0], T[0]), b = n(M, d[0]), P = n(M, x[0]), C = v(d[0], d[0]), D = n(C, T[0]), z = n(C, x[0]), R = v(x[0], x[0]), V = n(R, T[0]), F = n(R, d[0]), X = r(t(F, z), t(D, b)), L = t(V, P), $ = t(X, L);
        return $[$.length - 1];
      }
      return E;
    }
    function g(r, t, v, n) {
      function E(T, d, x, M) {
        var b = r(v(T[0], T[0]), v(T[1], T[1])), P = n(b, d[0]), C = n(b, x[0]), D = n(b, M[0]), z = r(v(d[0], d[0]), v(d[1], d[1])), R = n(z, T[0]), V = n(z, x[0]), F = n(z, M[0]), X = r(v(x[0], x[0]), v(x[1], x[1])), L = n(X, T[0]), $ = n(X, d[0]), k = n(X, M[0]), H = r(v(M[0], M[0]), v(M[1], M[1])), q = n(H, T[0]), Q = n(H, d[0]), O = n(H, x[0]), W = r(r(n(t(O, k), d[1]), r(n(t(Q, F), -x[1]), n(t($, V), M[1]))), r(n(t(Q, F), T[1]), r(n(t(q, D), -d[1]), n(t(R, P), M[1])))), G = r(r(n(t(O, k), T[1]), r(n(t(q, D), -x[1]), n(t(L, C), M[1]))), r(n(t($, V), T[1]), r(n(t(L, C), -d[1]), n(t(R, P), x[1])))), Y = t(W, G);
        return Y[Y.length - 1];
      }
      return E;
    }
    function u(r, t, v, n) {
      function E(T, d, x, M, b) {
        var P = r(v(T[0], T[0]), r(v(T[1], T[1]), v(T[2], T[2]))), C = n(P, d[0]), D = n(P, x[0]), z = n(P, M[0]), R = n(P, b[0]), V = r(v(d[0], d[0]), r(v(d[1], d[1]), v(d[2], d[2]))), F = n(V, T[0]), X = n(V, x[0]), L = n(V, M[0]), $ = n(V, b[0]), k = r(v(x[0], x[0]), r(v(x[1], x[1]), v(x[2], x[2]))), H = n(k, T[0]), q = n(k, d[0]), Q = n(k, M[0]), O = n(k, b[0]), W = r(v(M[0], M[0]), r(v(M[1], M[1]), v(M[2], M[2]))), G = n(W, T[0]), Y = n(W, d[0]), j = n(W, x[0]), gt = n(W, b[0]), tt = r(v(b[0], b[0]), r(v(b[1], b[1]), v(b[2], b[2]))), J = n(tt, T[0]), Z = n(tt, d[0]), K = n(tt, x[0]), m = n(tt, M[0]), Gt = r(r(r(n(r(n(t(m, gt), x[1]), r(n(t(K, O), -M[1]), n(t(j, Q), b[1]))), d[2]), r(n(r(n(t(m, gt), d[1]), r(n(t(Z, $), -M[1]), n(t(Y, L), b[1]))), -x[2]), n(r(n(t(K, O), d[1]), r(n(t(Z, $), -x[1]), n(t(q, X), b[1]))), M[2]))), r(n(r(n(t(j, Q), d[1]), r(n(t(Y, L), -x[1]), n(t(q, X), M[1]))), -b[2]), r(n(r(n(t(m, gt), d[1]), r(n(t(Z, $), -M[1]), n(t(Y, L), b[1]))), T[2]), n(r(n(t(m, gt), T[1]), r(n(t(J, R), -M[1]), n(t(G, z), b[1]))), -d[2])))), r(r(n(r(n(t(Z, $), T[1]), r(n(t(J, R), -d[1]), n(t(F, C), b[1]))), M[2]), r(n(r(n(t(Y, L), T[1]), r(n(t(G, z), -d[1]), n(t(F, C), M[1]))), -b[2]), n(r(n(t(j, Q), d[1]), r(n(t(Y, L), -x[1]), n(t(q, X), M[1]))), T[2]))), r(n(r(n(t(j, Q), T[1]), r(n(t(G, z), -x[1]), n(t(H, D), M[1]))), -d[2]), r(n(r(n(t(Y, L), T[1]), r(n(t(G, z), -d[1]), n(t(F, C), M[1]))), x[2]), n(r(n(t(q, X), T[1]), r(n(t(H, D), -d[1]), n(t(F, C), x[1]))), -M[2]))))), ot = r(r(r(n(r(n(t(m, gt), x[1]), r(n(t(K, O), -M[1]), n(t(j, Q), b[1]))), T[2]), n(r(n(t(m, gt), T[1]), r(n(t(J, R), -M[1]), n(t(G, z), b[1]))), -x[2])), r(n(r(n(t(K, O), T[1]), r(n(t(J, R), -x[1]), n(t(H, D), b[1]))), M[2]), n(r(n(t(j, Q), T[1]), r(n(t(G, z), -x[1]), n(t(H, D), M[1]))), -b[2]))), r(r(n(r(n(t(K, O), d[1]), r(n(t(Z, $), -x[1]), n(t(q, X), b[1]))), T[2]), n(r(n(t(K, O), T[1]), r(n(t(J, R), -x[1]), n(t(H, D), b[1]))), -d[2])), r(n(r(n(t(Z, $), T[1]), r(n(t(J, R), -d[1]), n(t(F, C), b[1]))), x[2]), n(r(n(t(q, X), T[1]), r(n(t(H, D), -d[1]), n(t(F, C), x[1]))), -b[2])))), et = t(Gt, ot);
        return et[et.length - 1];
      }
      return E;
    }
    function A(r, t, v, n) {
      function E(T, d, x, M, b, P) {
        var C = r(r(v(T[0], T[0]), v(T[1], T[1])), r(v(T[2], T[2]), v(T[3], T[3]))), D = n(C, d[0]), z = n(C, x[0]), R = n(C, M[0]), V = n(C, b[0]), F = n(C, P[0]), X = r(r(v(d[0], d[0]), v(d[1], d[1])), r(v(d[2], d[2]), v(d[3], d[3]))), L = n(X, T[0]), $ = n(X, x[0]), k = n(X, M[0]), H = n(X, b[0]), q = n(X, P[0]), Q = r(r(v(x[0], x[0]), v(x[1], x[1])), r(v(x[2], x[2]), v(x[3], x[3]))), O = n(Q, T[0]), W = n(Q, d[0]), G = n(Q, M[0]), Y = n(Q, b[0]), j = n(Q, P[0]), gt = r(r(v(M[0], M[0]), v(M[1], M[1])), r(v(M[2], M[2]), v(M[3], M[3]))), tt = n(gt, T[0]), J = n(gt, d[0]), Z = n(gt, x[0]), K = n(gt, b[0]), m = n(gt, P[0]), Gt = r(r(v(b[0], b[0]), v(b[1], b[1])), r(v(b[2], b[2]), v(b[3], b[3]))), ot = n(Gt, T[0]), et = n(Gt, d[0]), nt = n(Gt, x[0]), it = n(Gt, M[0]), st = n(Gt, P[0]), Cn = r(r(v(P[0], P[0]), v(P[1], P[1])), r(v(P[2], P[2]), v(P[3], P[3]))), at = n(Cn, T[0]), ct = n(Cn, d[0]), lt = n(Cn, x[0]), ut = n(Cn, M[0]), ht = n(Cn, b[0]), Vo = r(r(r(n(r(r(n(r(n(t(ht, st), M[1]), r(n(t(ut, m), -b[1]), n(t(it, K), P[1]))), x[2]), n(r(n(t(ht, st), x[1]), r(n(t(lt, j), -b[1]), n(t(nt, Y), P[1]))), -M[2])), r(n(r(n(t(ut, m), x[1]), r(n(t(lt, j), -M[1]), n(t(Z, G), P[1]))), b[2]), n(r(n(t(it, K), x[1]), r(n(t(nt, Y), -M[1]), n(t(Z, G), b[1]))), -P[2]))), d[3]), r(n(r(r(n(r(n(t(ht, st), M[1]), r(n(t(ut, m), -b[1]), n(t(it, K), P[1]))), d[2]), n(r(n(t(ht, st), d[1]), r(n(t(ct, q), -b[1]), n(t(et, H), P[1]))), -M[2])), r(n(r(n(t(ut, m), d[1]), r(n(t(ct, q), -M[1]), n(t(J, k), P[1]))), b[2]), n(r(n(t(it, K), d[1]), r(n(t(et, H), -M[1]), n(t(J, k), b[1]))), -P[2]))), -x[3]), n(r(r(n(r(n(t(ht, st), x[1]), r(n(t(lt, j), -b[1]), n(t(nt, Y), P[1]))), d[2]), n(r(n(t(ht, st), d[1]), r(n(t(ct, q), -b[1]), n(t(et, H), P[1]))), -x[2])), r(n(r(n(t(lt, j), d[1]), r(n(t(ct, q), -x[1]), n(t(W, $), P[1]))), b[2]), n(r(n(t(nt, Y), d[1]), r(n(t(et, H), -x[1]), n(t(W, $), b[1]))), -P[2]))), M[3]))), r(r(n(r(r(n(r(n(t(ut, m), x[1]), r(n(t(lt, j), -M[1]), n(t(Z, G), P[1]))), d[2]), n(r(n(t(ut, m), d[1]), r(n(t(ct, q), -M[1]), n(t(J, k), P[1]))), -x[2])), r(n(r(n(t(lt, j), d[1]), r(n(t(ct, q), -x[1]), n(t(W, $), P[1]))), M[2]), n(r(n(t(Z, G), d[1]), r(n(t(J, k), -x[1]), n(t(W, $), M[1]))), -P[2]))), -b[3]), n(r(r(n(r(n(t(it, K), x[1]), r(n(t(nt, Y), -M[1]), n(t(Z, G), b[1]))), d[2]), n(r(n(t(it, K), d[1]), r(n(t(et, H), -M[1]), n(t(J, k), b[1]))), -x[2])), r(n(r(n(t(nt, Y), d[1]), r(n(t(et, H), -x[1]), n(t(W, $), b[1]))), M[2]), n(r(n(t(Z, G), d[1]), r(n(t(J, k), -x[1]), n(t(W, $), M[1]))), -b[2]))), P[3])), r(n(r(r(n(r(n(t(ht, st), M[1]), r(n(t(ut, m), -b[1]), n(t(it, K), P[1]))), d[2]), n(r(n(t(ht, st), d[1]), r(n(t(ct, q), -b[1]), n(t(et, H), P[1]))), -M[2])), r(n(r(n(t(ut, m), d[1]), r(n(t(ct, q), -M[1]), n(t(J, k), P[1]))), b[2]), n(r(n(t(it, K), d[1]), r(n(t(et, H), -M[1]), n(t(J, k), b[1]))), -P[2]))), T[3]), n(r(r(n(r(n(t(ht, st), M[1]), r(n(t(ut, m), -b[1]), n(t(it, K), P[1]))), T[2]), n(r(n(t(ht, st), T[1]), r(n(t(at, F), -b[1]), n(t(ot, V), P[1]))), -M[2])), r(n(r(n(t(ut, m), T[1]), r(n(t(at, F), -M[1]), n(t(tt, R), P[1]))), b[2]), n(r(n(t(it, K), T[1]), r(n(t(ot, V), -M[1]), n(t(tt, R), b[1]))), -P[2]))), -d[3])))), r(r(r(n(r(r(n(r(n(t(ht, st), d[1]), r(n(t(ct, q), -b[1]), n(t(et, H), P[1]))), T[2]), n(r(n(t(ht, st), T[1]), r(n(t(at, F), -b[1]), n(t(ot, V), P[1]))), -d[2])), r(n(r(n(t(ct, q), T[1]), r(n(t(at, F), -d[1]), n(t(L, D), P[1]))), b[2]), n(r(n(t(et, H), T[1]), r(n(t(ot, V), -d[1]), n(t(L, D), b[1]))), -P[2]))), M[3]), n(r(r(n(r(n(t(ut, m), d[1]), r(n(t(ct, q), -M[1]), n(t(J, k), P[1]))), T[2]), n(r(n(t(ut, m), T[1]), r(n(t(at, F), -M[1]), n(t(tt, R), P[1]))), -d[2])), r(n(r(n(t(ct, q), T[1]), r(n(t(at, F), -d[1]), n(t(L, D), P[1]))), M[2]), n(r(n(t(J, k), T[1]), r(n(t(tt, R), -d[1]), n(t(L, D), M[1]))), -P[2]))), -b[3])), r(n(r(r(n(r(n(t(it, K), d[1]), r(n(t(et, H), -M[1]), n(t(J, k), b[1]))), T[2]), n(r(n(t(it, K), T[1]), r(n(t(ot, V), -M[1]), n(t(tt, R), b[1]))), -d[2])), r(n(r(n(t(et, H), T[1]), r(n(t(ot, V), -d[1]), n(t(L, D), b[1]))), M[2]), n(r(n(t(J, k), T[1]), r(n(t(tt, R), -d[1]), n(t(L, D), M[1]))), -b[2]))), P[3]), n(r(r(n(r(n(t(ut, m), x[1]), r(n(t(lt, j), -M[1]), n(t(Z, G), P[1]))), d[2]), n(r(n(t(ut, m), d[1]), r(n(t(ct, q), -M[1]), n(t(J, k), P[1]))), -x[2])), r(n(r(n(t(lt, j), d[1]), r(n(t(ct, q), -x[1]), n(t(W, $), P[1]))), M[2]), n(r(n(t(Z, G), d[1]), r(n(t(J, k), -x[1]), n(t(W, $), M[1]))), -P[2]))), T[3]))), r(r(n(r(r(n(r(n(t(ut, m), x[1]), r(n(t(lt, j), -M[1]), n(t(Z, G), P[1]))), T[2]), n(r(n(t(ut, m), T[1]), r(n(t(at, F), -M[1]), n(t(tt, R), P[1]))), -x[2])), r(n(r(n(t(lt, j), T[1]), r(n(t(at, F), -x[1]), n(t(O, z), P[1]))), M[2]), n(r(n(t(Z, G), T[1]), r(n(t(tt, R), -x[1]), n(t(O, z), M[1]))), -P[2]))), -d[3]), n(r(r(n(r(n(t(ut, m), d[1]), r(n(t(ct, q), -M[1]), n(t(J, k), P[1]))), T[2]), n(r(n(t(ut, m), T[1]), r(n(t(at, F), -M[1]), n(t(tt, R), P[1]))), -d[2])), r(n(r(n(t(ct, q), T[1]), r(n(t(at, F), -d[1]), n(t(L, D), P[1]))), M[2]), n(r(n(t(J, k), T[1]), r(n(t(tt, R), -d[1]), n(t(L, D), M[1]))), -P[2]))), x[3])), r(n(r(r(n(r(n(t(lt, j), d[1]), r(n(t(ct, q), -x[1]), n(t(W, $), P[1]))), T[2]), n(r(n(t(lt, j), T[1]), r(n(t(at, F), -x[1]), n(t(O, z), P[1]))), -d[2])), r(n(r(n(t(ct, q), T[1]), r(n(t(at, F), -d[1]), n(t(L, D), P[1]))), x[2]), n(r(n(t(W, $), T[1]), r(n(t(O, z), -d[1]), n(t(L, D), x[1]))), -P[2]))), -M[3]), n(r(r(n(r(n(t(Z, G), d[1]), r(n(t(J, k), -x[1]), n(t(W, $), M[1]))), T[2]), n(r(n(t(Z, G), T[1]), r(n(t(tt, R), -x[1]), n(t(O, z), M[1]))), -d[2])), r(n(r(n(t(J, k), T[1]), r(n(t(tt, R), -d[1]), n(t(L, D), M[1]))), x[2]), n(r(n(t(W, $), T[1]), r(n(t(O, z), -d[1]), n(t(L, D), x[1]))), -M[2]))), P[3]))))), Fo = r(r(r(n(r(r(n(r(n(t(ht, st), M[1]), r(n(t(ut, m), -b[1]), n(t(it, K), P[1]))), x[2]), n(r(n(t(ht, st), x[1]), r(n(t(lt, j), -b[1]), n(t(nt, Y), P[1]))), -M[2])), r(n(r(n(t(ut, m), x[1]), r(n(t(lt, j), -M[1]), n(t(Z, G), P[1]))), b[2]), n(r(n(t(it, K), x[1]), r(n(t(nt, Y), -M[1]), n(t(Z, G), b[1]))), -P[2]))), T[3]), r(n(r(r(n(r(n(t(ht, st), M[1]), r(n(t(ut, m), -b[1]), n(t(it, K), P[1]))), T[2]), n(r(n(t(ht, st), T[1]), r(n(t(at, F), -b[1]), n(t(ot, V), P[1]))), -M[2])), r(n(r(n(t(ut, m), T[1]), r(n(t(at, F), -M[1]), n(t(tt, R), P[1]))), b[2]), n(r(n(t(it, K), T[1]), r(n(t(ot, V), -M[1]), n(t(tt, R), b[1]))), -P[2]))), -x[3]), n(r(r(n(r(n(t(ht, st), x[1]), r(n(t(lt, j), -b[1]), n(t(nt, Y), P[1]))), T[2]), n(r(n(t(ht, st), T[1]), r(n(t(at, F), -b[1]), n(t(ot, V), P[1]))), -x[2])), r(n(r(n(t(lt, j), T[1]), r(n(t(at, F), -x[1]), n(t(O, z), P[1]))), b[2]), n(r(n(t(nt, Y), T[1]), r(n(t(ot, V), -x[1]), n(t(O, z), b[1]))), -P[2]))), M[3]))), r(r(n(r(r(n(r(n(t(ut, m), x[1]), r(n(t(lt, j), -M[1]), n(t(Z, G), P[1]))), T[2]), n(r(n(t(ut, m), T[1]), r(n(t(at, F), -M[1]), n(t(tt, R), P[1]))), -x[2])), r(n(r(n(t(lt, j), T[1]), r(n(t(at, F), -x[1]), n(t(O, z), P[1]))), M[2]), n(r(n(t(Z, G), T[1]), r(n(t(tt, R), -x[1]), n(t(O, z), M[1]))), -P[2]))), -b[3]), n(r(r(n(r(n(t(it, K), x[1]), r(n(t(nt, Y), -M[1]), n(t(Z, G), b[1]))), T[2]), n(r(n(t(it, K), T[1]), r(n(t(ot, V), -M[1]), n(t(tt, R), b[1]))), -x[2])), r(n(r(n(t(nt, Y), T[1]), r(n(t(ot, V), -x[1]), n(t(O, z), b[1]))), M[2]), n(r(n(t(Z, G), T[1]), r(n(t(tt, R), -x[1]), n(t(O, z), M[1]))), -b[2]))), P[3])), r(n(r(r(n(r(n(t(ht, st), x[1]), r(n(t(lt, j), -b[1]), n(t(nt, Y), P[1]))), d[2]), n(r(n(t(ht, st), d[1]), r(n(t(ct, q), -b[1]), n(t(et, H), P[1]))), -x[2])), r(n(r(n(t(lt, j), d[1]), r(n(t(ct, q), -x[1]), n(t(W, $), P[1]))), b[2]), n(r(n(t(nt, Y), d[1]), r(n(t(et, H), -x[1]), n(t(W, $), b[1]))), -P[2]))), T[3]), n(r(r(n(r(n(t(ht, st), x[1]), r(n(t(lt, j), -b[1]), n(t(nt, Y), P[1]))), T[2]), n(r(n(t(ht, st), T[1]), r(n(t(at, F), -b[1]), n(t(ot, V), P[1]))), -x[2])), r(n(r(n(t(lt, j), T[1]), r(n(t(at, F), -x[1]), n(t(O, z), P[1]))), b[2]), n(r(n(t(nt, Y), T[1]), r(n(t(ot, V), -x[1]), n(t(O, z), b[1]))), -P[2]))), -d[3])))), r(r(r(n(r(r(n(r(n(t(ht, st), d[1]), r(n(t(ct, q), -b[1]), n(t(et, H), P[1]))), T[2]), n(r(n(t(ht, st), T[1]), r(n(t(at, F), -b[1]), n(t(ot, V), P[1]))), -d[2])), r(n(r(n(t(ct, q), T[1]), r(n(t(at, F), -d[1]), n(t(L, D), P[1]))), b[2]), n(r(n(t(et, H), T[1]), r(n(t(ot, V), -d[1]), n(t(L, D), b[1]))), -P[2]))), x[3]), n(r(r(n(r(n(t(lt, j), d[1]), r(n(t(ct, q), -x[1]), n(t(W, $), P[1]))), T[2]), n(r(n(t(lt, j), T[1]), r(n(t(at, F), -x[1]), n(t(O, z), P[1]))), -d[2])), r(n(r(n(t(ct, q), T[1]), r(n(t(at, F), -d[1]), n(t(L, D), P[1]))), x[2]), n(r(n(t(W, $), T[1]), r(n(t(O, z), -d[1]), n(t(L, D), x[1]))), -P[2]))), -b[3])), r(n(r(r(n(r(n(t(nt, Y), d[1]), r(n(t(et, H), -x[1]), n(t(W, $), b[1]))), T[2]), n(r(n(t(nt, Y), T[1]), r(n(t(ot, V), -x[1]), n(t(O, z), b[1]))), -d[2])), r(n(r(n(t(et, H), T[1]), r(n(t(ot, V), -d[1]), n(t(L, D), b[1]))), x[2]), n(r(n(t(W, $), T[1]), r(n(t(O, z), -d[1]), n(t(L, D), x[1]))), -b[2]))), P[3]), n(r(r(n(r(n(t(it, K), x[1]), r(n(t(nt, Y), -M[1]), n(t(Z, G), b[1]))), d[2]), n(r(n(t(it, K), d[1]), r(n(t(et, H), -M[1]), n(t(J, k), b[1]))), -x[2])), r(n(r(n(t(nt, Y), d[1]), r(n(t(et, H), -x[1]), n(t(W, $), b[1]))), M[2]), n(r(n(t(Z, G), d[1]), r(n(t(J, k), -x[1]), n(t(W, $), M[1]))), -b[2]))), T[3]))), r(r(n(r(r(n(r(n(t(it, K), x[1]), r(n(t(nt, Y), -M[1]), n(t(Z, G), b[1]))), T[2]), n(r(n(t(it, K), T[1]), r(n(t(ot, V), -M[1]), n(t(tt, R), b[1]))), -x[2])), r(n(r(n(t(nt, Y), T[1]), r(n(t(ot, V), -x[1]), n(t(O, z), b[1]))), M[2]), n(r(n(t(Z, G), T[1]), r(n(t(tt, R), -x[1]), n(t(O, z), M[1]))), -b[2]))), -d[3]), n(r(r(n(r(n(t(it, K), d[1]), r(n(t(et, H), -M[1]), n(t(J, k), b[1]))), T[2]), n(r(n(t(it, K), T[1]), r(n(t(ot, V), -M[1]), n(t(tt, R), b[1]))), -d[2])), r(n(r(n(t(et, H), T[1]), r(n(t(ot, V), -d[1]), n(t(L, D), b[1]))), M[2]), n(r(n(t(J, k), T[1]), r(n(t(tt, R), -d[1]), n(t(L, D), M[1]))), -b[2]))), x[3])), r(n(r(r(n(r(n(t(nt, Y), d[1]), r(n(t(et, H), -x[1]), n(t(W, $), b[1]))), T[2]), n(r(n(t(nt, Y), T[1]), r(n(t(ot, V), -x[1]), n(t(O, z), b[1]))), -d[2])), r(n(r(n(t(et, H), T[1]), r(n(t(ot, V), -d[1]), n(t(L, D), b[1]))), x[2]), n(r(n(t(W, $), T[1]), r(n(t(O, z), -d[1]), n(t(L, D), x[1]))), -b[2]))), -M[3]), n(r(r(n(r(n(t(Z, G), d[1]), r(n(t(J, k), -x[1]), n(t(W, $), M[1]))), T[2]), n(r(n(t(Z, G), T[1]), r(n(t(tt, R), -x[1]), n(t(O, z), M[1]))), -d[2])), r(n(r(n(t(J, k), T[1]), r(n(t(tt, R), -d[1]), n(t(L, D), M[1]))), x[2]), n(r(n(t(W, $), T[1]), r(n(t(O, z), -d[1]), n(t(L, D), x[1]))), -M[2]))), b[3]))))), gr = t(Vo, Fo);
        return gr[gr.length - 1];
      }
      return E;
    }
    var I = [
      y,
      w,
      p
    ];
    function S(r) {
      var t = I[r.length];
      return t || (t = I[r.length] = h(r.length)), t.apply(void 0, r);
    }
    function B(r, t, v, n, E, T, d, x) {
      function M(b, P, C, D, z, R) {
        switch (arguments.length) {
          case 0:
          case 1:
            return 0;
          case 2:
            return n(b, P);
          case 3:
            return E(b, P, C);
          case 4:
            return T(b, P, C, D);
          case 5:
            return d(b, P, C, D, z);
          case 6:
            return x(b, P, C, D, z, R);
        }
        for (var V = new Array(arguments.length), F = 0; F < arguments.length; ++F)
          V[F] = arguments[F];
        return r(V);
      }
      return M;
    }
    function _() {
      for (; I.length <= l; )
        I.push(h(I.length));
      e.exports = B.apply(void 0, [S].concat(I));
      for (var r = 0; r <= l; ++r)
        e.exports[r] = I[r];
    }
    _();
  }
}), hs = Dt({
  "node_modules/cdt2d/lib/delaunay.js"(a, e) {
    var o = us()[4];
    be(), e.exports = s;
    function i(c, l, h, y, w, p) {
      var f = l.opposite(y, w);
      if (!(f < 0)) {
        if (w < y) {
          var g = y;
          y = w, w = g, g = p, p = f, f = g;
        }
        l.isConstraint(y, w) || o(c[y], c[w], c[p], c[f]) < 0 && h.push(y, w);
      }
    }
    function s(c, l) {
      for (var h = [], y = c.length, w = l.stars, p = 0; p < y; ++p)
        for (var f = w[p], g = 1; g < f.length; g += 2) {
          var u = f[g];
          if (!(u < p) && !l.isConstraint(p, u)) {
            for (var A = f[g - 1], I = -1, S = 1; S < f.length; S += 2)
              if (f[S - 1] === u) {
                I = f[S];
                break;
              }
            I < 0 || o(c[p], c[u], c[A], c[I]) < 0 && h.push(p, u);
          }
        }
      for (; h.length > 0; ) {
        for (var u = h.pop(), p = h.pop(), A = -1, I = -1, f = w[p], B = 1; B < f.length; B += 2) {
          var _ = f[B - 1], r = f[B];
          _ === u ? I = r : r === u && (A = _);
        }
        A < 0 || I < 0 || o(c[p], c[u], c[A], c[I]) >= 0 || (l.flip(p, u), i(c, l, h, A, p, I), i(c, l, h, p, I, A), i(c, l, h, I, u, A), i(c, l, h, u, A, I));
      }
    }
  }
}), fs = Dt({
  "node_modules/cdt2d/lib/filter.js"(a, e) {
    var o = be();
    e.exports = y;
    function i(w, p, f, g, u, A, I) {
      this.cells = w, this.neighbor = p, this.flags = g, this.constraint = f, this.active = u, this.next = A, this.boundary = I;
    }
    var s = i.prototype;
    function c(w, p) {
      return w[0] - p[0] || w[1] - p[1] || w[2] - p[2];
    }
    s.locate = /* @__PURE__ */ (function() {
      var w = [0, 0, 0];
      return function(p, f, g) {
        var u = p, A = f, I = g;
        return f < g ? f < p && (u = f, A = g, I = p) : g < p && (u = g, A = p, I = f), u < 0 ? -1 : (w[0] = u, w[1] = A, w[2] = I, o.eq(this.cells, w, c));
      };
    })();
    function l(w, p) {
      for (var f = w.cells(), g = f.length, u = 0; u < g; ++u) {
        var A = f[u], I = A[0], S = A[1], B = A[2];
        S < B ? S < I && (A[0] = S, A[1] = B, A[2] = I) : B < I && (A[0] = B, A[1] = I, A[2] = S);
      }
      f.sort(c);
      for (var _ = new Array(g), u = 0; u < _.length; ++u)
        _[u] = 0;
      var r = [], t = [], v = new Array(3 * g), n = new Array(3 * g), E = null;
      p && (E = []);
      for (var T = new i(
        f,
        v,
        n,
        _,
        r,
        t,
        E
      ), u = 0; u < g; ++u)
        for (var A = f[u], d = 0; d < 3; ++d) {
          var I = A[d], S = A[(d + 1) % 3], x = v[3 * u + d] = T.locate(S, I, w.opposite(S, I)), M = n[3 * u + d] = w.isConstraint(I, S);
          x < 0 && (M ? t.push(u) : (r.push(u), _[u] = 1), p && E.push([S, I, -1]));
        }
      return T;
    }
    function h(w, p, f) {
      for (var g = 0, u = 0; u < w.length; ++u)
        p[u] === f && (w[g++] = w[u]);
      return w.length = g, w;
    }
    function y(w, p, f) {
      var g = l(w, f);
      if (p === 0)
        return f ? g.cells.concat(g.boundary) : g.cells;
      for (var u = 1, A = g.active, I = g.next, S = g.flags, B = g.cells, _ = g.constraint, r = g.neighbor; A.length > 0 || I.length > 0; ) {
        for (; A.length > 0; ) {
          var t = A.pop();
          if (S[t] !== -u) {
            S[t] = u, B[t];
            for (var v = 0; v < 3; ++v) {
              var n = r[3 * t + v];
              n >= 0 && S[n] === 0 && (_[3 * t + v] ? I.push(n) : (A.push(n), S[n] = u));
            }
          }
        }
        var E = I;
        I = A, A = E, I.length = 0, u = -u;
      }
      var T = h(B, S, p);
      return f ? T.concat(g.boundary) : T;
    }
  }
}), ps = Dt({
  "node_modules/cdt2d/cdt2d.js"(a, e) {
    var o = cs(), i = ls(), s = hs(), c = fs();
    e.exports = p;
    function l(f) {
      return [Math.min(f[0], f[1]), Math.max(f[0], f[1])];
    }
    function h(f, g) {
      return f[0] - g[0] || f[1] - g[1];
    }
    function y(f) {
      return f.map(l).sort(h);
    }
    function w(f, g, u) {
      return g in f ? f[g] : u;
    }
    function p(f, g, u) {
      Array.isArray(g) ? (u = u || {}, g = g || []) : (u = g || {}, g = []);
      var A = !!w(u, "delaunay", !0), I = !!w(u, "interior", !0), S = !!w(u, "exterior", !0), B = !!w(u, "infinity", !1);
      if (!I && !S || f.length === 0)
        return [];
      var _ = o(f, g);
      if (A || I !== S || B) {
        for (var r = i(f.length, y(g)), t = 0; t < _.length; ++t) {
          var v = _[t];
          r.addTriangle(v[0], v[1], v[2]);
        }
        return A && s(f, r), S ? I ? B ? c(r, 0, B) : r.cells() : c(r, 1, B) : c(r, -1);
      } else
        return _;
    }
  }
});
const ys = ps();
class fn {
  constructor(e) {
    this.createFn = e, this._pool = [], this._index = 0;
  }
  getInstance() {
    return this._index >= this._pool.length && this._pool.push(this.createFn()), this._pool[this._index++];
  }
  clear() {
    this._index = 0;
  }
  reset() {
    this._pool.length = 0, this._index = 0;
  }
}
const kr = 1e-16, gs = 1e-16, un = new U(), Hr = new U(), qr = new fn(() => ({ param: 0, index: 0 })), ws = new fn(() => new U());
function vs(a, e, o, i) {
  qr.clear(), e.length = 0, o.length = 0;
  for (let w = 0, p = a.length; w < p; w++) {
    const f = a[w];
    y(f.start), y(f.end);
  }
  for (let w = 0, p = a.length; w < p; w++) {
    const f = a[w];
    for (let g = w + 1; g < p; g++) {
      const u = a[g];
      f.distanceSqToLine3(u, un, Hr) < kr * i && y(Hr);
    }
  }
  const s = [];
  for (let w = 0, p = a.length; w < p; w++) {
    s.length = 0;
    const f = a[w];
    for (let g = 0, u = e.length; g < u; g++) {
      const A = e[g], I = f.closestPointToPointParameter(A, !0);
      if (f.at(I, un), A.distanceToSquared(un) < kr * i) {
        const S = qr.getInstance();
        S.param = I, S.index = g, s.push(S);
      }
    }
    s.sort(h);
    for (let g = 0, u = s.length - 1; g < u; g++) {
      const A = s[g].index, I = s[g + 1].index;
      A !== I && o.push([A, I]);
    }
  }
  const c = /* @__PURE__ */ new Set();
  let l = 0;
  for (let w = 0, p = o.length; w < p; w++) {
    const f = o[w], g = Math.min(f[0], f[1]), u = Math.max(f[0], f[1]), A = g + "," + u;
    c.has(A) || (c.add(A), o[l++] = f);
  }
  o.length = l;
  function h(w, p) {
    return w.param - p.param;
  }
  function y(w) {
    for (let p = 0; p < e.length; p++) {
      const f = e[p];
      if (w === f || w.distanceToSquared(f) < gs * i)
        return p;
    }
    return e.push(ws.getInstance().copy(w)), e.length - 1;
  }
}
class Gr {
  constructor() {
    this.trianglePool = new fn(() => new Bt()), this.linePool = new fn(() => new bt()), this.triangles = [], this.triangleIndices = [], this.constrainedEdges = [], this.triangleConnectivity = [], this.normal = new U(), this.projOrigin = new U(), this.projU = new U(), this.projV = new U(), this.baseTri = new Bt(), this.baseIndices = new Array(3);
  }
  // initialize the class with a triangle to be split
  initialize(e, o = null, i = null, s = null) {
    this.reset();
    const { normal: c, baseTri: l, projU: h, projV: y, projOrigin: w, constrainedEdges: p, linePool: f, baseIndices: g } = this;
    e.getNormal(c), l.copy(e), l.update(), g[0] = o, g[1] = i, g[2] = s, p.length = 0;
    const u = f.getInstance();
    u.start.copy(l.a), u.end.copy(l.b);
    const A = f.getInstance();
    A.start.copy(l.b), A.end.copy(l.c);
    const I = f.getInstance();
    I.start.copy(l.c), I.end.copy(l.a), p.push(u, A, I), w.copy(l.a), h.subVectors(l.b, l.a).normalize(), y.crossVectors(c, h).normalize();
  }
  // Add a pre-computed constraint edge to the splitter
  addConstraintEdge(e) {
    const { constrainedEdges: o, linePool: i } = this, s = i.getInstance().copy(e);
    o.push(s);
  }
  // Project a 3D point onto the 2D frame defined by _projOrigin / _projU / _projV
  _to2D(e, o) {
    const { projOrigin: i, projU: s, projV: c } = this;
    return un.subVectors(e, i), o.set(un.dot(s), un.dot(c), 0);
  }
  _from2D(e, o, i) {
    const { projOrigin: s, projU: c, projV: l } = this;
    return i.copy(s).addScaledVector(c, e).addScaledVector(l, o), i;
  }
  // Run the CDT and populate this.triangles with the result
  triangulate() {
    const { triangles: e, trianglePool: o, triangleConnectivity: i, triangleIndices: s, linePool: c, baseTri: l, constrainedEdges: h, baseIndices: y } = this;
    e.length = 0, o.clear();
    const w = [];
    for (let B = 0, _ = h.length; B < _; B++) {
      const r = h[B], t = c.getInstance();
      this._to2D(r.start, t.start), this._to2D(r.end, t.end), w.push(t);
    }
    let p = 0;
    for (let B = 0; B < 3; B++) {
      const _ = this._to2D(l.points[B], un);
      p = Math.max(p, Math.abs(_.x), Math.abs(_.y));
    }
    const f = [], g = [];
    vs(w, f, g, p);
    const u = [];
    for (let B = 0, _ = f.length; B < _; B++) {
      const r = f[B];
      u.push([r.x, r.y]);
    }
    const A = ys(u, g, { exterior: !1 }), I = /* @__PURE__ */ new Map();
    for (let B = 0, _ = g.length; B < _; B++) {
      const r = g[B];
      I.set(`${r[0]}_${r[1]}`, -1), I.set(`${r[1]}_${r[0]}`, -1);
    }
    const S = `${y[0]}_${y[1]}_${y[2]}_`;
    for (let B = 0, _ = A.length; B < _; B++) {
      const r = A[B], [t, v, n] = r, E = o.getInstance();
      this._from2D(u[t][0], u[t][1], E.a), this._from2D(u[v][0], u[v][1], E.b), this._from2D(u[n][0], u[n][1], E.c), e.push(E);
      const T = [];
      i.push(T);
      const d = [];
      s.push(d);
      for (let x = 0; x < 3; x++) {
        const M = r[x];
        d.push(M < 3 ? y[M] : S + M);
        const b = r[(x + 1) % 3], P = `${M}_${b}`;
        if (I.has(P)) {
          const C = I.get(P);
          C !== -1 && (T.push(C), i[C].push(B));
        } else {
          const C = `${b}_${M}`;
          I.set(C, B);
        }
      }
    }
  }
  reset() {
    this.trianglePool.clear(), this.linePool.clear(), this.triangles.length = 0, this.triangleIndices.length = 0, this.triangleConnectivity.length = 0, this.constrainedEdges.length = 0;
  }
}
const ds = 1e-14, Le = new U(), Xr = new U(), Wr = new U();
function tn(a, e = ds) {
  Le.subVectors(a.b, a.a), Xr.subVectors(a.c, a.a), Wr.subVectors(a.b, a.c);
  const o = Le.angleTo(Xr), i = Le.angleTo(Wr), s = Math.PI - o - i;
  return Math.abs(o) < e || Math.abs(i) < e || Math.abs(s) < e || a.a.distanceToSquared(a.b) < e || a.a.distanceToSquared(a.c) < e || a.b.distanceToSquared(a.c) < e;
}
const Oe = 1e-10, Un = 1e-10, Xt = new bt(), pt = new bt(), Wt = new U(), Yr = new U(), Zr = new U(), re = new de(), $e = new Bt();
class jr {
  constructor() {
    this.trianglePool = new fn(() => new It()), this.triangles = [], this.normal = new U();
  }
  // initialize the class with a triangle
  initialize(e) {
    this.reset();
    const { triangles: o, trianglePool: i, normal: s } = this;
    if (Array.isArray(e))
      for (let c = 0, l = e.length; c < l; c++) {
        const h = e[c];
        if (c === 0)
          h.getNormal(s);
        else if (Math.abs(1 - h.getNormal(Wt).dot(s)) > Oe)
          throw new Error("Triangle Splitter: Cannot initialize with triangles that have different normals.");
        const y = i.getInstance();
        y.copy(h), o.push(y);
      }
    else {
      e.getNormal(s);
      const c = i.getInstance();
      c.copy(e), o.push(c);
    }
  }
  // Split the current set of triangles by passing a single triangle in. If the triangle is
  // coplanar it will attempt to split by the triangle edge planes
  splitByTriangle(e, o) {
    const { triangles: i } = this;
    if (o) {
      for (let c = 0, l = i.length; c < l; c++) {
        const h = i[c];
        h.coplanarCount = 0;
      }
      const s = [e.a, e.b, e.c];
      for (let c = 0; c < 3; c++) {
        const l = (c + 1) % 3, h = s[c], y = s[l];
        e.getNormal(Yr).normalize(), Wt.subVectors(y, h).normalize(), Zr.crossVectors(Yr, Wt), re.setFromNormalAndCoplanarPoint(Zr, h), this.splitByPlane(re, e);
      }
    } else
      e.getPlane(re), this.splitByPlane(re, e);
  }
  // Split the triangles by the given plan. If a triangle is provided then we ensure we
  // intersect the triangle before splitting the plane
  splitByPlane(e, o) {
    const { triangles: i, trianglePool: s } = this;
    $e.copy(o), $e.needsUpdate = !0;
    for (let c = 0, l = i.length; c < l; c++) {
      const h = i[c];
      if (!$e.intersectsTriangle(h, Xt, !0))
        continue;
      const { a: y, b: w, c: p } = h;
      let f = 0, g = -1, u = !1, A = [], I = [];
      const S = [y, w, p];
      for (let B = 0; B < 3; B++) {
        const _ = (B + 1) % 3;
        Xt.start.copy(S[B]), Xt.end.copy(S[_]);
        const r = e.distanceToPoint(Xt.start), t = e.distanceToPoint(Xt.end);
        if (Math.abs(r) < Un && Math.abs(t) < Un) {
          u = !0;
          break;
        }
        if (r > 0 ? A.push(B) : I.push(B), Math.abs(r) < Un)
          continue;
        let v = !!e.intersectLine(Xt, Wt);
        !v && Math.abs(t) < Un && (Wt.copy(Xt.end), v = !0), v && !(Wt.distanceTo(Xt.start) < Oe) && (Wt.distanceTo(Xt.end) < Oe && (g = B), f === 0 ? pt.start.copy(Wt) : pt.end.copy(Wt), f++);
      }
      if (!u && f === 2 && pt.distance() > Un)
        if (g !== -1) {
          g = (g + 1) % 3;
          let B = 0;
          B === g && (B = (B + 1) % 3);
          let _ = B + 1;
          _ === g && (_ = (_ + 1) % 3);
          const r = s.getInstance();
          r.a.copy(S[_]), r.b.copy(pt.end), r.c.copy(pt.start), tn(r) || i.push(r), h.a.copy(S[B]), h.b.copy(pt.start), h.c.copy(pt.end), tn(h) && (i.splice(c, 1), c--, l--);
        } else {
          const B = A.length >= 2 ? I[0] : A[0];
          if (B === 0) {
            let n = pt.start;
            pt.start = pt.end, pt.end = n;
          }
          const _ = (B + 1) % 3, r = (B + 2) % 3, t = s.getInstance(), v = s.getInstance();
          S[_].distanceToSquared(pt.start) < S[r].distanceToSquared(pt.end) ? (t.a.copy(S[_]), t.b.copy(pt.start), t.c.copy(pt.end), v.a.copy(S[_]), v.b.copy(S[r]), v.c.copy(pt.start)) : (t.a.copy(S[r]), t.b.copy(pt.start), t.c.copy(pt.end), v.a.copy(S[_]), v.b.copy(S[r]), v.c.copy(pt.end)), h.a.copy(S[B]), h.b.copy(pt.end), h.c.copy(pt.start), tn(t) || i.push(t), tn(v) || i.push(v), tn(h) && (i.splice(c, 1), c--, l--);
        }
      else f === 3 && console.warn("TriangleClipper: Coplanar clip not handled");
    }
  }
  reset() {
    this.triangles.length = 0, this.trianglePool.clear();
  }
}
class Qr {
  constructor() {
    this.coplanarSet = /* @__PURE__ */ new Map(), this.intersectionSet = /* @__PURE__ */ new Map(), this.edgeSet = /* @__PURE__ */ new Map(), this.ids = [];
  }
  add(e, o, i = !1) {
    const { intersectionSet: s, coplanarSet: c, ids: l } = this;
    s.has(e) || (s.set(e, []), l.push(e)), s.get(e).push(o), i && (c.has(e) || c.set(e, /* @__PURE__ */ new Set()), c.get(e).add(o));
  }
  addIntersectionEdge(e, o) {
    const { edgeSet: i } = this;
    i.has(e) || i.set(e, /* @__PURE__ */ new Set()), i.get(e).add(o);
  }
  getIntersectionEdges(e) {
    return this.edgeSet.get(e) || null;
  }
}
const Bo = 0, Po = 1, xs = 2, As = 3, bs = 4, Eo = 5, Co = 6, ke = 1e-10, Ms = 1e-15, _s = 1e-10, Ts = 1e-10, Kr = new bt(), _n = new bt(), Jr = new U(), mr = new U(), to = new U(), He = new de(), Pn = new U(), ve = new U();
function Ss(a, e) {
  a.getNormal(Pn), e.getNormal(ve);
  const o = Pn.dot(ve);
  if (Math.abs(1 - Math.abs(o)) >= _s)
    return !1;
  const i = Pn.dot(a.a), s = Pn.dot(e.a);
  return Math.abs(i - s) < Ts;
}
function no(a, e, o, i) {
  let s = 0, c = 1;
  a.delta(Jr);
  const l = [e.a, e.b, e.c];
  for (let h = 0; h < 3; h++) {
    const y = l[h], w = l[(h + 1) % 3];
    mr.subVectors(w, y), to.crossVectors(o, mr), He.setFromNormalAndCoplanarPoint(to, y);
    const p = He.distanceToPoint(a.start), f = He.normal.dot(Jr);
    if (Math.abs(f) < Ms) {
      if (p < -ke)
        return null;
      continue;
    }
    const g = -p / f;
    if (f > 0 ? s = Math.max(s, g) : c = Math.min(c, g), s > c + ke)
      return null;
  }
  return c - s < ke ? null : (a.at(s, i.start), a.at(c, i.end), i);
}
function eo(a, e, o) {
  let i = 0;
  a.getNormal(Pn), e.getNormal(ve);
  const s = [e.a, e.b, e.c];
  for (let l = 0; l < 3; l++) {
    _n.start.copy(s[l]), _n.end.copy(s[(l + 1) % 3]);
    const h = no(_n, a, Pn, Kr);
    h !== null && (i >= o.length && o.push(new bt()), o[i].copy(h), i++);
  }
  const c = [a.a, a.b, a.c];
  for (let l = 0; l < 3; l++) {
    _n.start.copy(c[l]), _n.end.copy(c[(l + 1) % 3]);
    const h = no(_n, e, ve, Kr);
    h !== null && (i >= o.length && o.push(new bt()), o[i].copy(h), i++);
  }
  return i;
}
const Tn = new or(), ro = new Ct(), oe = new bt(), qe = [], ie = new fn(() => new bt()), Sn = -1, In = 1, ue = -2, he = 2, On = 0, sn = 1, pr = 2;
let fe = null;
function oo(a) {
  fe = a;
}
function Do(a, e, o = null) {
  a.getMidpoint(Tn.origin), a.getNormal(Tn.direction), o && (Tn.origin.applyMatrix4(o), Tn.direction.transformDirection(o));
  const i = e.raycastFirst(Tn, go);
  return !!(i && Tn.direction.dot(i.face.normal) > 0) ? Sn : In;
}
function Is(a, e) {
  const o = new Qr(), i = new Qr();
  return ie.clear(), ro.copy(a.matrixWorld).invert().multiply(e.matrixWorld), a.geometry.boundsTree.bvhcast(e.geometry.boundsTree, ro, {
    intersectsTriangles(s, c, l, h) {
      if (!tn(s) && !tn(c)) {
        const w = (Ss(s, c) ? eo(s, c, qe) : 0) > 2;
        if (w || s.intersectsTriangle(c, oe, !0)) {
          const f = l, g = h;
          if (o.add(f, g, w), i.add(g, f, w), w) {
            const u = eo(s, c, qe);
            for (let A = 0; A < u; A++) {
              const I = ie.getInstance().copy(qe[A]);
              o.addIntersectionEdge(f, I), i.addIntersectionEdge(g, I);
            }
          } else {
            const u = ie.getInstance().copy(oe), A = ie.getInstance().copy(oe);
            o.addIntersectionEdge(f, u), i.addIntersectionEdge(g, A);
          }
          fe && (fe.addEdge(oe), fe.addIntersectingTriangles(l, s, h, c));
        }
      }
      return !1;
    }
  }), { aIntersections: o, bIntersections: i };
}
function Ro(a, e, o = !1) {
  switch (a) {
    case Bo:
      if (e === In || e === he && !o)
        return sn;
      break;
    case Po:
      if (o) {
        if (e === Sn)
          return On;
      } else if (e === In || e === ue)
        return sn;
      break;
    case xs:
      if (o) {
        if (e === In || e === ue)
          return sn;
      } else if (e === Sn)
        return On;
      break;
    case bs:
      if (e === Sn)
        return On;
      if (e === In)
        return sn;
      break;
    case As:
      if (e === Sn || e === he && !o)
        return sn;
      break;
    case Eo:
      if (!o && (e === In || e === ue))
        return sn;
      break;
    case Co:
      if (!o && (e === Sn || e === he))
        return sn;
      break;
    default:
      throw new Error(`Unrecognized CSG operation enum "${a}".`);
  }
  return pr;
}
class Bs {
  constructor(e) {
    this.triangle = new It().copy(e), this.intersects = {};
  }
  addTriangle(e, o) {
    this.intersects[e] = new It().copy(o);
  }
  getIntersectArray() {
    const e = [], { intersects: o } = this;
    for (const i in o)
      e.push(o[i]);
    return e;
  }
}
class io {
  constructor() {
    this.data = {};
  }
  addTriangleIntersection(e, o, i, s) {
    const { data: c } = this;
    c[e] || (c[e] = new Bs(o)), c[e].addTriangle(i, s);
  }
  getTrianglesAsArray(e = null) {
    const { data: o } = this, i = [];
    if (e !== null)
      e in o && i.push(o[e].triangle);
    else
      for (const s in o)
        i.push(o[s].triangle);
    return i;
  }
  getTriangleIndices() {
    return Object.keys(this.data).map((e) => parseInt(e));
  }
  getIntersectionIndices(e) {
    const { data: o } = this;
    return o[e] ? Object.keys(o[e].intersects).map((i) => parseInt(i)) : [];
  }
  getIntersectionsAsArray(e = null, o = null) {
    const { data: i } = this, s = /* @__PURE__ */ new Set(), c = [], l = (h) => {
      if (i[h])
        if (o !== null)
          i[h].intersects[o] && c.push(i[h].intersects[o]);
        else {
          const y = i[h].intersects;
          for (const w in y)
            s.has(w) || (s.add(w), c.push(y[w]));
        }
    };
    if (e !== null)
      l(e);
    else
      for (const h in i)
        l(h);
    return c;
  }
  reset() {
    this.data = {};
  }
}
class Ps {
  constructor() {
    this.enabled = !1, this.triangleIntersectsA = new io(), this.triangleIntersectsB = new io(), this.intersectionEdges = [];
  }
  addIntersectingTriangles(e, o, i, s) {
    const { triangleIntersectsA: c, triangleIntersectsB: l } = this;
    c.addTriangleIntersection(e, o, i, s), l.addTriangleIntersection(i, s, e, o);
  }
  addEdge(e) {
    this.intersectionEdges.push(e.clone());
  }
  reset() {
    this.triangleIntersectsA.reset(), this.triangleIntersectsB.reset(), this.intersectionEdges = [];
  }
  init() {
    this.enabled && (this.reset(), oo(this));
  }
  complete() {
    this.enabled && oo(null);
  }
}
const Pt = new Ct(), an = new Ct(), St = new Ct(), mt = new Lo(), Nt = new It(), cn = new It(), Ut = new It(), Kt = new It(), hn = [], kt = [], se = /* @__PURE__ */ new Set(), so = new U(), ao = new U(), co = new fn(() => new It()), lo = new U(), ae = [];
function Es(a, e, o, i, s, c = {}) {
  const { useGroups: l = !0 } = c, { aIntersections: h, bIntersections: y } = Is(a, e), w = [];
  let p = null, f;
  return f = l ? 0 : -1, ho(a, e, h, o, !1, s, f), uo(a, e, h, o, !1, i, s, f), o.findIndex((u) => u !== Co && u !== Eo) !== -1 && (s.forEach((u) => u.clearIndexMap()), f = l ? a.geometry.groups.length || 1 : -1, ho(e, a, y, o, !0, s, f), uo(e, a, y, o, !0, i, s, f)), s.forEach((u) => u.clearIndexMap()), hn.length = 0, {
    groups: w,
    materials: p
  };
}
function uo(a, e, o, i, s, c, l, h = 0) {
  Pt.copy(e.matrixWorld).invert().multiply(a.matrixWorld), an.copy(Pt).invert(), s ? St.copy(Pt) : St.identity();
  const y = St.determinant() < 0;
  mt.getNormalMatrix(St).multiplyScalar(y ? -1 : 1);
  const w = a.geometry.groupIndices, p = a.geometry.index, f = a.geometry.attributes.position, g = e.geometry.boundsTree, u = e.geometry.index, A = e.geometry.attributes.position, I = o.ids;
  for (let S = 0, B = I.length; S < B; S++) {
    const _ = I[S], r = h === -1 ? 0 : w[_] + h, t = 3 * _;
    let v = t + 0, n = t + 1, E = t + 2;
    p && (v = p.getX(v), n = p.getX(n), E = p.getX(E)), Nt.a.fromBufferAttribute(f, v), Nt.b.fromBufferAttribute(f, n), Nt.c.fromBufferAttribute(f, E), s && (Nt.a.applyMatrix4(Pt), Nt.b.applyMatrix4(Pt), Nt.c.applyMatrix4(Pt)), c.reset(), c.initialize(Nt, v, n, E), ae.length = 0, co.clear(), Nt.getNormal(ao);
    const T = o.coplanarSet.get(_);
    if (T)
      for (const b of T) {
        const P = 3 * b;
        let C = P + 0, D = P + 1, z = P + 2;
        u && (C = u.getX(C), D = u.getX(D), z = u.getX(z));
        const R = co.getInstance();
        R.a.fromBufferAttribute(A, C), R.b.fromBufferAttribute(A, D), R.c.fromBufferAttribute(A, z), s || (R.a.applyMatrix4(an), R.b.applyMatrix4(an), R.c.applyMatrix4(an)), ae.push(R);
      }
    if (c.addConstraintEdge) {
      const b = o.getIntersectionEdges(_);
      if (b)
        for (const P of b)
          c.addConstraintEdge(P);
      c.triangulate();
    } else {
      const P = o.intersectionSet.get(_);
      for (let C = 0, D = P.length; C < D; C++) {
        const z = P[C], R = T && T.has(z), V = 3 * z;
        let F = V + 0, X = V + 1, L = V + 2;
        u && (F = u.getX(F), X = u.getX(X), L = u.getX(L)), cn.a.fromBufferAttribute(A, F), cn.b.fromBufferAttribute(A, X), cn.c.fromBufferAttribute(A, L), s || (cn.a.applyMatrix4(an), cn.b.applyMatrix4(an), cn.c.applyMatrix4(an)), c.splitByTriangle(cn, R);
      }
    }
    const { triangles: d, triangleIndices: x = [], triangleConnectivity: M = [] } = c;
    for (let b = 0, P = l.length; b < P; b++)
      l[b].initInterpolatedAttributeData(a.geometry, St, mt, v, n, E);
    se.clear();
    for (let b = 0, P = d.length; b < P; b++) {
      if (se.has(b))
        continue;
      const C = d[b], D = s ? null : Pt;
      let z = null;
      C.getMidpoint(so);
      for (let R = 0, V = ae.length; R < V; R++) {
        const F = ae[R];
        if (F.containsPoint(so)) {
          F.getNormal(lo), z = ao.dot(lo) > 0 ? he : ue;
          break;
        }
      }
      z === null && (z = Do(C, g, D)), hn.length = 0, kt.length = 0;
      for (let R = 0, V = i.length; R < V; R++) {
        const F = Ro(i[R], z, s);
        F !== pr && (hn.push(F), kt.push(l[R]));
      }
      if (kt.length !== 0) {
        const R = [b];
        for (; R.length > 0; ) {
          const V = R.pop();
          if (se.has(V))
            continue;
          se.add(V);
          const F = x[V];
          let X = null, L = null, $ = null;
          F && (X = F[0], L = F[1], $ = F[2]);
          const k = d[V];
          Nt.getBarycoord(k.a, Kt.a), Nt.getBarycoord(k.b, Kt.b), Nt.getBarycoord(k.c, Kt.c);
          for (let H = 0, q = kt.length; H < q; H++) {
            const Q = kt[H], W = hn[H] === On, G = y !== W;
            Q.appendInterpolatedAttributeData(r, Kt.a, X, G), G ? (Q.appendInterpolatedAttributeData(r, Kt.c, $, G), Q.appendInterpolatedAttributeData(r, Kt.b, L, G)) : (Q.appendInterpolatedAttributeData(r, Kt.b, L, G), Q.appendInterpolatedAttributeData(r, Kt.c, $, G));
          }
        }
      }
    }
  }
  return I.length;
}
function ho(a, e, o, i, s, c, l = 0) {
  Pt.copy(e.matrixWorld).invert().multiply(a.matrixWorld), s ? St.copy(Pt) : St.identity();
  const h = St.determinant() < 0;
  mt.getNormalMatrix(St).multiplyScalar(h ? -1 : 1);
  const y = e.geometry.boundsTree, w = a.geometry.groupIndices, p = a.geometry.index, g = a.geometry.attributes.position, u = [], A = a.geometry.halfEdges, I = new Set(o.ids), S = hr(a.geometry);
  for (let B = 0; B < S && I.size !== S; B++) {
    if (I.has(B))
      continue;
    I.add(B), u.push(B);
    const _ = 3 * B;
    let r = _ + 0, t = _ + 1, v = _ + 2;
    p && (r = p.getX(r), t = p.getX(t), v = p.getX(v)), Ut.a.fromBufferAttribute(g, r), Ut.b.fromBufferAttribute(g, t), Ut.c.fromBufferAttribute(g, v), s && (Ut.a.applyMatrix4(Pt), Ut.b.applyMatrix4(Pt), Ut.c.applyMatrix4(Pt));
    const n = Do(Ut, y, s ? null : Pt);
    hn.length = 0, kt.length = 0;
    for (let E = 0, T = i.length; E < T; E++) {
      const d = Ro(i[E], n, s);
      d !== pr && (hn.push(d), kt.push(c[E]));
    }
    for (; u.length > 0; ) {
      const E = u.pop();
      for (let T = 0; T < 3; T++) {
        const d = A.getSiblingTriangleIndex(E, T);
        d !== -1 && !I.has(d) && (u.push(d), I.add(d));
      }
      if (kt.length !== 0) {
        const T = 3 * E;
        let d = T + 0, x = T + 1, M = T + 2;
        p && (d = p.getX(d), x = p.getX(x), M = p.getX(M));
        const b = l === -1 ? 0 : w[E] + l;
        if (Ut.a.fromBufferAttribute(g, d), Ut.b.fromBufferAttribute(g, x), Ut.c.fromBufferAttribute(g, M), !tn(Ut))
          for (let P = 0, C = kt.length; P < C; P++) {
            const D = kt[P], V = hn[P] === On !== h;
            D.appendIndexFromGeometry(a.geometry, St, mt, b, d, V), V ? (D.appendIndexFromGeometry(a.geometry, St, mt, b, M, V), D.appendIndexFromGeometry(a.geometry, St, mt, b, x, V)) : (D.appendIndexFromGeometry(a.geometry, St, mt, b, x, V), D.appendIndexFromGeometry(a.geometry, St, mt, b, M, V));
          }
      }
    }
  }
}
function Cs(a) {
  return a = ~~a, a + 4 - a % 4;
}
class Ds {
  constructor(e, o = 500) {
    this.expansionFactor = 1.5, this.type = e, this.length = 0, this.array = null, this.setSize(o);
  }
  setType(e) {
    if (e === this.type)
      return;
    if (this.length !== 0)
      throw new Error("TypeBackedArray: Cannot change the type while there is used data in the buffer.");
    const o = this.array.buffer;
    this.array = new e(o), this.type = e;
  }
  setSize(e) {
    if (this.array && e === this.array.length)
      return;
    const o = this.type, i = _o() ? SharedArrayBuffer : ArrayBuffer, s = new o(new i(Cs(e * o.BYTES_PER_ELEMENT)));
    this.array && s.set(this.array, 0), this.array = s;
  }
  expand() {
    const { array: e, expansionFactor: o } = this;
    this.setSize(e.length * o);
  }
  push(...e) {
    let { array: o, length: i } = this;
    i + e.length > o.length && (this.expand(), o = this.array);
    for (let s = 0, c = e.length; s < c; s++)
      o[i + s] = e[s];
    this.length += e.length;
  }
  clear() {
    this.length = 0;
  }
}
const Tt = new U(), Ge = new U(), Xe = new U(), We = new U(), ce = new $n(), Rs = new $n(), zs = new $n(), Vs = new $n();
function Fs(a, e, o, i, s, c = !1, l = !1) {
  return s.set(0, 0, 0, 0).addScaledVector(a, i.x).addScaledVector(e, i.y).addScaledVector(o, i.z), c && s.normalize(), l && s.multiplyScalar(-1), s;
}
function fo(a, e, o) {
  switch (e) {
    case 1:
      o.push(a.x);
      break;
    case 2:
      o.push(a.x, a.y);
      break;
    case 3:
      o.push(a.x, a.y, a.z);
      break;
    case 4:
      o.push(a.x, a.y, a.z, a.w);
      break;
  }
}
class Ye extends Ds {
  get count() {
    return this.length / this.itemSize;
  }
  constructor(...e) {
    super(...e), this.itemSize = 1, this.normalized = !1;
  }
}
class Ns {
  constructor() {
    this.attributeData = {}, this.groupIndices = [], this.forwardIndexMap = /* @__PURE__ */ new Map(), this.invertedIndexMap = /* @__PURE__ */ new Map(), this.interpolatedFields = {};
  }
  initFromGeometry(e, o) {
    this.clear();
    const { attributeData: i } = this, s = e.attributes;
    for (let c = 0, l = o.length; c < l; c++) {
      const h = o[c], y = s[h], w = y.array.constructor;
      i[h] || (i[h] = new Ye(w)), i[h].setType(w), i[h].itemSize = y.itemSize, i[h].normalized = y.normalized;
    }
    for (const c in i)
      o.includes(c) || delete i[c];
  }
  // init and cache all the attribute data for the given indices so we can use it to append interpolated attribute data
  initInterpolatedAttributeData(e, o, i, s, c, l) {
    const { attributeData: h, interpolatedFields: y } = this, { attributes: w } = e;
    for (const p in h) {
      const f = w[p];
      if (!f)
        throw new Error(`CSG Operations: Attribute ${p} not available on geometry.`);
      let g, u, A;
      if (p === "position" ? (g = Ge.fromBufferAttribute(f, s).applyMatrix4(o), u = Xe.fromBufferAttribute(f, c).applyMatrix4(o), A = We.fromBufferAttribute(f, l).applyMatrix4(o)) : p === "normal" ? (g = Ge.fromBufferAttribute(f, s).applyNormalMatrix(i), u = Xe.fromBufferAttribute(f, c).applyNormalMatrix(i), A = We.fromBufferAttribute(f, l).applyNormalMatrix(i)) : p === "tangent" ? (g = Ge.fromBufferAttribute(f, s).transformDirection(o), u = Xe.fromBufferAttribute(f, c).transformDirection(o), A = We.fromBufferAttribute(f, l).transformDirection(o)) : (g = Rs.fromBufferAttribute(f, s), u = zs.fromBufferAttribute(f, c), A = Vs.fromBufferAttribute(f, l)), !y[p])
        y[p] = [g.clone(), u.clone(), A.clone()];
      else {
        const I = y[p];
        I[0].copy(g), I[1].copy(u), I[2].copy(A);
      }
    }
  }
  // push data from the given barycoord onto the geometry
  appendInterpolatedAttributeData(e, o, i = null, s = !1) {
    const { groupIndices: c, attributeData: l, interpolatedFields: h, forwardIndexMap: y, invertedIndexMap: w } = this;
    for (; c.length <= e; )
      c.push(new Ye(Uint32Array));
    const p = s ? w : y, f = c[e];
    if (i !== null && p.has(i))
      f.push(p.get(i));
    else {
      p.set(i, l.position.count), f.push(l.position.count);
      for (const g in h) {
        const u = l[g], A = g === "normal" || g === "tangent", I = s && A, S = u.itemSize, [B, _, r] = h[g];
        Fs(B, _, r, o, ce, A, I), fo(ce, S, u);
      }
    }
  }
  // append the given vertex index from the source geometry to this one
  appendIndexFromGeometry(e, o, i, s, c, l = !1) {
    const { groupIndices: h, attributeData: y, forwardIndexMap: w, invertedIndexMap: p } = this;
    for (; h.length <= s; )
      h.push(new Ye(Uint32Array));
    const f = l ? p : w, g = h[s];
    if (c !== null && f.has(c))
      g.push(f.get(c));
    else {
      f.set(c, y.position.count), g.push(y.position.count);
      const { attributes: u } = e;
      for (const A in y) {
        const I = y[A], S = u[A];
        if (!S)
          throw new Error(`CSG Operations: Attribute ${A} not available on geometry.`);
        const B = S.itemSize;
        A === "position" ? (Tt.fromBufferAttribute(S, c).applyMatrix4(o), I.push(Tt.x, Tt.y, Tt.z)) : A === "normal" ? (Tt.fromBufferAttribute(S, c).applyNormalMatrix(i), l && Tt.multiplyScalar(-1), I.push(Tt.x, Tt.y, Tt.z)) : A === "tangent" ? (Tt.fromBufferAttribute(S, c).transformDirection(o), l && Tt.multiplyScalar(-1), I.push(Tt.x, Tt.y, Tt.z)) : (ce.fromBufferAttribute(S, c), fo(ce, B, I));
      }
    }
  }
  buildGeometry(e, o) {
    let i = !1;
    const { groupIndices: s, attributeData: c } = this, { attributes: l, index: h } = e;
    for (const p in c) {
      const f = c[p], { type: g, itemSize: u, normalized: A, length: I, count: S } = f, B = f.array.buffer;
      let _ = l[p];
      (!_ || _.count < S || _.array.type !== g) && (_ = new pe(new g(I), u, A), e.setAttribute(p, _), i = !0), _.array.set(new g(B, 0, I), 0), _.needsUpdate = !0;
    }
    const y = s.reduce((p, f) => f.count + p, 0);
    (!e.index || h.count < y || h.array.type !== Uint32Array) && (e.setIndex(new pe(new Uint32Array(y), 1)), i = !0), e.clearGroups();
    let w = 0;
    for (let p = 0, f = Math.min(o.length, s.length); p < f; p++) {
      const { index: g, materialIndex: u } = o[p], { count: A } = s[g], I = s[g].array.buffer;
      A !== 0 && (e.index.array.set(new Uint32Array(I, 0, A), w), e.addGroup(w, A, u), w += A);
    }
    e.setDrawRange(0, w), e.boundsTree = null, e.boundingBox = null, e.boundingSphere = null, i && e.dispose();
  }
  clearIndexMap() {
    this.forwardIndexMap.clear(), this.invertedIndexMap.clear();
  }
  clear() {
    const { groupIndices: e, attributeData: o } = this;
    this.interpolatedFields = {};
    for (const i in o)
      o[i].clear();
    e.forEach((i) => {
      i.clear();
    }), this.clearIndexMap();
  }
}
function Us(a, e) {
  for (const o in a.attributes)
    e.includes(o) || (a.deleteAttribute(o), a.dispose());
  return a;
}
function Ls(a, e) {
  const o = [];
  for (let i = 0, s = a.length; i < s; i++) {
    const c = a[i], l = e[c.materialIndex];
    o.push({
      ...c,
      materialIndex: e.indexOf(l)
    });
  }
  return o;
}
function Os(a, e) {
  const o = [], i = /* @__PURE__ */ new Map();
  for (let s = 0, c = a.length; s < c; s++) {
    const l = a[s];
    i.has(l.materialIndex) || (i.set(l.materialIndex, o.length), o.push(e[l.materialIndex])), l.materialIndex = i.get(l.materialIndex);
  }
  return o;
}
function $s(a) {
  for (let e = 0; e < a.length - 1; e++) {
    const o = a[e], i = a[e + 1];
    if (o.materialIndex === i.materialIndex) {
      const s = o.start, c = i.start + i.count;
      i.start = s, i.count = c - s, a.splice(e, 1), e--;
    }
  }
}
function po(a, e) {
  let o = e;
  return Array.isArray(e) || (o = [], a.forEach((i) => {
    o[i.materialIndex] = e;
  })), o;
}
class ks {
  get useCDTClipping() {
    return this.triangleSplitter instanceof Gr;
  }
  set useCDTClipping(e) {
    e !== this.useCDTClipping && (this.triangleSplitter = e ? new Gr() : new jr());
  }
  constructor() {
    this.triangleSplitter = new jr(), this.geometryBuilders = [], this.attributes = ["position", "uv", "normal"], this.useGroups = !0, this.consolidateGroups = !0, this.removeUnusedMaterials = !0, this.debug = new Ps();
  }
  getGroupRanges(e) {
    return !this.useGroups || e.groups.length === 0 ? [{ start: 0, count: 1 / 0, materialIndex: 0 }] : e.groups.map((i) => ({ ...i }));
  }
  evaluate(e, o, i, s = new we()) {
    let c = !0;
    if (Array.isArray(i) || (i = [i]), Array.isArray(s) || (s = [s], c = !1), s.length !== i.length)
      throw new Error("Evaluator: operations and target array passed as different sizes.");
    e.prepareGeometry(), o.prepareGeometry();
    const {
      triangleSplitter: l,
      geometryBuilders: h,
      attributes: y,
      useGroups: w,
      consolidateGroups: p,
      removeUnusedMaterials: f,
      debug: g
    } = this;
    for (; h.length < s.length; )
      h.push(new Ns());
    s.forEach((r, t) => {
      h[t].initFromGeometry(e.geometry, y), Us(r.geometry, y);
    }), g.init(), Es(e, o, i, l, h, { useGroups: w }), g.complete();
    const u = this.getGroupRanges(e.geometry), A = po(u, e.material), I = this.getGroupRanges(o.geometry), S = po(I, o.material);
    I.forEach((r) => r.materialIndex += A.length);
    const B = [...A, ...S];
    let _ = [...u, ...I].map((r, t) => ({ ...r, index: t }));
    return w ? w && p && (_ = Ls(_, B), _.sort((r, t) => r.materialIndex - t.materialIndex)) : _ = [{ start: 0, count: 1 / 0, index: 0, materialIndex: 0 }], s.forEach((r, t) => {
      const v = r.geometry;
      h[t].buildGeometry(v, _), e.matrixWorld.decompose(r.position, r.quaternion, r.scale), r.updateMatrix(), r.matrixWorld.copy(e.matrixWorld), w ? (r.material = B, p && $s(v.groups), f && (r.material = Os(v.groups, B))) : r.material = B[0];
    }), c ? s : s[0];
  }
  // TODO: fix
  evaluateHierarchy(e, o = new we()) {
    e.updateMatrixWorld(!0);
    const i = (c, l) => {
      const h = c.children;
      for (let y = 0, w = h.length; y < w; y++) {
        const p = h[y];
        p.isOperationGroup ? i(p, l) : l(p);
      }
    }, s = (c) => {
      const l = c.children;
      let h = !1;
      for (let w = 0, p = l.length; w < p; w++) {
        const f = l[w];
        h = s(f) || h;
      }
      const y = c.isDirty();
      if (y && c.markUpdated(), h && !c.isOperationGroup) {
        let w;
        return i(c, (p) => {
          w ? w = this.evaluate(w, p, p.operation) : w = this.evaluate(c, p, p.operation);
        }), c._cachedGeometry = w.geometry, c._cachedMaterials = w.material, !0;
      } else
        return h || y;
    };
    return s(e), o.geometry = e._cachedGeometry, o.material = e._cachedMaterials, o;
  }
  reset() {
    this.triangleSplitter.reset();
  }
}
const ln = Math.PI * 2, na = (a) => a * Math.PI / 180, yr = new N.Quaternion().setFromRotationMatrix(
  new N.Matrix4().set(0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 1)
), Hs = yr.clone().invert();
function ea(a, e, o = [0, 0, 0]) {
  const i = new N.Group();
  i.name = `${a}__Mount`, i.position.set(o[0], o[1], o[2]), i.quaternion.copy(Hs), e.add(i);
  const s = new N.Group();
  s.name = a, i.add(s);
  const c = new N.Group();
  return c.name = `${a}__Content`, c.quaternion.copy(yr), s.add(c), s.userData.canonicalContent = c, { mount: i, joint: s, content: c };
}
function ra(a) {
  return a.userData?.canonicalContent ?? a;
}
function qs(a, e) {
  a.traverse((o) => {
    const i = o;
    if (!i.isMesh) return;
    i.userData.__baseCastShadow === void 0 && (i.userData.__baseCastShadow = i.castShadow);
    const s = !!i.userData.__baseCastShadow, c = String(i.userData?.componentId ?? ""), l = /hull|superstructure|bridge|funnel|derrick|accommodation|pontoon|column|deck_box|cargo|hangar/i.test(c) || /^TJ-(HULL|SUP|DREDGE-001|DREDGE-002|SPUD)/i.test(c), h = i.isInstancedMesh && i.count > 180, y = Array.isArray(i.material) ? i.material : i.material ? [i.material] : [];
    for (const w of y)
      if (w && w.isMeshPhysicalMaterial) {
        const p = w;
        p.userData.__baseClearcoat === void 0 && (p.userData.__baseClearcoat = p.clearcoat);
        const f = e === "high" ? p.userData.__baseClearcoat : 0;
        p.clearcoat !== f && (p.clearcoat = f, p.needsUpdate = !0);
      }
    if (e === "high") {
      i.castShadow = s;
      return;
    }
    if (e === "medium") {
      i.castShadow = s && !h && !/decal|detail|rail|boat/i.test(i.name);
      return;
    }
    i.castShadow = s && l && !h;
  });
}
function oa(a, e) {
  if (!e.length)
    throw new Error("compactMeshMaterials requires at least one material");
  if (!a.groups || a.groups.length === 0)
    return { geometry: a, material: e[0] };
  const o = [], i = /* @__PURE__ */ new Map();
  for (const s of a.groups) {
    if (s.count <= 0) continue;
    const c = s.materialIndex ?? 0;
    let l = i.get(c);
    l === void 0 && (l = o.length, o.push(c), i.set(c, l));
  }
  if (o.length === 0)
    return { geometry: a, material: e[0] };
  if (o.length === 1)
    return a.clearGroups(), { geometry: a, material: e[o[0]] ?? e[0] };
  for (const s of a.groups) {
    const c = i.get(s.materialIndex ?? 0);
    c !== void 0 && (s.materialIndex = c);
  }
  return {
    geometry: a,
    material: o.map((s) => e[s] ?? e[0])
  };
}
function ia(a = "CONTRACT_FRAME") {
  const e = new N.Group();
  return e.name = a, e.quaternion.copy(yr), e;
}
function sa(a) {
  const e = Math.max(0, Math.min(1, a));
  return e * e * (3 - 2 * e);
}
function aa(a, e, o = !0) {
  const i = a.length, s = [], c = [];
  for (let h = 0; h < i - 1; h++) {
    const y = a[h + 1] - a[h];
    s.push(y), c.push((e[h + 1] - e[h]) / (y || 1e-12));
  }
  const l = new Array(i).fill(0);
  l[0] = c[0], l[i - 1] = c[i - 2];
  for (let h = 1; h < i - 1; h++)
    if (c[h - 1] * c[h] <= 0) l[h] = 0;
    else {
      const y = 2 * s[h] + s[h - 1], w = s[h] + 2 * s[h - 1];
      l[h] = (y + w) / (y / c[h - 1] + w / c[h]);
    }
  return (h) => {
    if (o) {
      if (h <= a[0]) return e[0];
      if (h >= a[i - 1]) return e[i - 1];
    }
    let y = 0, w = i - 2;
    for (; y < w; ) {
      const u = y + w + 1 >> 1;
      a[u] <= h ? y = u : w = u - 1;
    }
    const p = Math.max(0, Math.min(1, (h - a[y]) / (s[y] || 1e-12))), f = p * p, g = f * p;
    return (2 * g - 3 * f + 1) * e[y] + (g - 2 * f + p) * s[y] * l[y] + (-2 * g + 3 * f) * e[y + 1] + (g - f) * s[y] * l[y + 1];
  };
}
function ca(a, e) {
  const o = Array.isArray(a) ? new N.Vector3(...a) : a.clone(), i = Array.isArray(e) ? new N.Vector3(...e) : e.clone();
  if (o.lengthSq() < 1e-16 || i.lengthSq() < 1e-16) return new N.Quaternion();
  if (o.normalize(), i.normalize(), o.dot(i) < -0.999999) {
    const c = Math.abs(o.x) < 0.8 ? new N.Vector3(1, 0, 0) : new N.Vector3(0, 1, 0), l = o.clone().cross(c).normalize();
    return new N.Quaternion().setFromAxisAngle(l, Math.PI);
  }
  return new N.Quaternion().setFromUnitVectors(o, i);
}
function la(a, e = "Z") {
  const o = Array.isArray(a) ? new N.Vector3(...a) : a.clone();
  if (o.lengthSq() < 1e-16) return new N.Quaternion();
  o.normalize();
  const i = e === "Z" ? o : o.clone().negate();
  let s = new N.Vector3(0, 1, 0);
  Math.abs(i.dot(s)) > 0.999 && (s = new N.Vector3(0, 0, 1));
  const c = new N.Vector3().crossVectors(s, i).normalize(), l = new N.Vector3().crossVectors(i, c).normalize();
  return new N.Quaternion().setFromRotationMatrix(new N.Matrix4().makeBasis(c, l, i));
}
function Gs(a) {
  const e = a.replace("#", ""), o = (i) => {
    const s = i / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return [o(parseInt(e.slice(0, 2), 16)), o(parseInt(e.slice(2, 4), 16)), o(parseInt(e.slice(4, 6), 16))];
}
function ua(a) {
  const e = a.linearRgb ?? (a.hex ? Gs(a.hex) : [0.8, 0.8, 0.8]), o = new N.Color().setRGB(e[0], e[1], e[2], N.LinearSRGBColorSpace), i = a.backfaceCull ? N.FrontSide : N.DoubleSide, s = {
    name: a.name,
    color: o,
    metalness: a.metalness ?? 0,
    roughness: a.roughness ?? 0.5,
    side: i,
    shadowSide: N.BackSide
  }, c = a.clearcoat && a.clearcoat > 0 ? new N.MeshPhysicalMaterial({
    ...s,
    clearcoat: a.clearcoat,
    clearcoatRoughness: a.clearcoatRoughness ?? 0.2
  }) : new N.MeshStandardMaterial(s);
  if (a.emissiveIntensity && a.emissiveIntensity > 0) {
    const l = a.emissiveRgb ?? e;
    c.emissive = new N.Color().setRGB(l[0], l[1], l[2], N.LinearSRGBColorSpace), c.emissiveIntensity = a.emissiveIntensity;
  }
  return c;
}
function Xs(a, e) {
  if (!a.length || !e.length) return e;
  const o = (w) => `${Math.round(w[0] * 1e6)},${Math.round(w[1] * 1e6)},${Math.round(w[2] * 1e6)}`, i = a.map(o), s = /* @__PURE__ */ new Map(), c = e.map((w, p) => {
    const f = [];
    for (let g = 0; g < w.length; g++) {
      const u = i[w[g]], A = i[w[(g + 1) % w.length]];
      if (u === A) continue;
      const I = u < A ? `${u}|${A}` : `${A}|${u}`;
      f.push(I);
      let S = s.get(I);
      S || (S = [], s.set(I, S)), S.push({ fi: p, ka: u, kb: A });
    }
    return f;
  });
  if (!s.size) return e;
  const l = e.map((w) => [...w]), h = new Uint8Array(e.length), y = (w, p, f) => {
    for (let g = 0; g < w.length; g++) {
      const u = i[w[g]], A = i[w[(g + 1) % w.length]];
      if (u === p && A === f) return !0;
    }
    return !1;
  };
  for (let w = 0; w < e.length; w++) {
    if (h[w]) continue;
    h[w] = 1;
    const p = [w], f = [w];
    let g = !0;
    for (let B = 0; B < p.length; B++) {
      const _ = p[B];
      for (const r of c[_]) {
        const t = s.get(r);
        if (t.length !== 2) {
          g = !1;
          continue;
        }
        const v = t[0].fi === _ ? t[1] : t[0];
        h[v.fi] || (h[v.fi] = 1, y(l[_], v.ka, v.kb) && l[v.fi].reverse(), p.push(v.fi), f.push(v.fi));
      }
    }
    if (!g) {
      for (const B of f) l[B] = [...e[B]];
      continue;
    }
    const u = a[l[f[0]][0]][0], A = a[l[f[0]][0]][1], I = a[l[f[0]][0]][2];
    let S = 0;
    for (const B of f) {
      const _ = l[B], r = a[_[0]][0] - u, t = a[_[0]][1] - A, v = a[_[0]][2] - I;
      for (let n = 1; n < _.length - 1; n++) {
        const E = a[_[n]][0] - u, T = a[_[n]][1] - A, d = a[_[n]][2] - I, x = a[_[n + 1]][0] - u, M = a[_[n + 1]][1] - A, b = a[_[n + 1]][2] - I, P = T * b - d * M, C = d * x - E * b, D = E * M - T * x;
        S += (r * P + t * C + v * D) / 6;
      }
    }
    if (S < 0)
      for (const B of f) l[B].reverse();
  }
  return l;
}
function zo(a, e) {
  let o = 0, i = 0, s = 0;
  for (let l = 0; l < e.length; l++) {
    const h = a[e[l]], y = a[e[(l + 1) % e.length]];
    o += (h[1] - y[1]) * (h[2] + y[2]), i += (h[2] - y[2]) * (h[0] + y[0]), s += (h[0] - y[0]) * (h[1] + y[1]);
  }
  const c = Math.hypot(o, i, s) || 1;
  return [o / c, i / c, s / c];
}
function Ws(a, e, o) {
  if (e.length === 3) return [[0, 1, 2]];
  if (e.length === 4)
    return [
      [0, 1, 2],
      [0, 2, 3]
    ];
  const i = new N.Vector3(o[0], o[1], o[2]), s = new N.Vector3(...a[e[0]]);
  let c = new N.Vector3(0, 0, 1);
  Math.abs(i.dot(c)) > 0.9 && (c = new N.Vector3(1, 0, 0));
  const l = new N.Vector3().crossVectors(c, i).normalize(), h = new N.Vector3().crossVectors(i, l).normalize(), y = [];
  for (let f = 0; f < e.length; f++) {
    const g = new N.Vector3(...a[e[f]]).sub(s);
    y.push(new N.Vector2(g.dot(l), g.dot(h)));
  }
  let w = 0;
  for (let f = 0; f < y.length; f++) {
    const g = y[f], u = y[(f + 1) % y.length];
    w += g.x * u.y - u.x * g.y;
  }
  const p = N.ShapeUtils.triangulateShape(y, []);
  if (!p.length) {
    const f = [];
    for (let g = 1; g + 1 < e.length; g++) f.push([0, g, g + 1]);
    return f;
  }
  return w < 0 ? p.map(([f, g, u]) => [f, u, g]) : p;
}
function ha(a, e, o = {}) {
  const i = e.filter((t) => t.length >= 3);
  if (!a.length || !i.length) return new N.BufferGeometry();
  const s = (t) => Array.isArray(o.smooth) ? !!o.smooth[t] : !!o.smooth, c = (t) => o.matIndices ? o.matIndices[t] ?? 0 : 0, l = i.map((t) => zo(a, t)), h = new Float64Array(a.length * 3);
  let y = !1;
  for (let t = 0; t < i.length; t++) {
    if (!s(t)) continue;
    y = !0;
    const v = i[t], [n, E, T] = l[t];
    for (let d = 0; d < v.length; d++) {
      const x = a[v[d]], M = a[v[(d + v.length - 1) % v.length]], b = a[v[(d + 1) % v.length]], P = M[0] - x[0], C = M[1] - x[1], D = M[2] - x[2], z = b[0] - x[0], R = b[1] - x[1], V = b[2] - x[2], F = Math.hypot(P, C, D), X = Math.hypot(z, R, V);
      if (F < 1e-12 || X < 1e-12) continue;
      const L = Math.max(-1, Math.min(1, (P * z + C * R + D * V) / (F * X))), $ = Math.acos(L), k = v[d] * 3;
      h[k] += n * $, h[k + 1] += E * $, h[k + 2] += T * $;
    }
  }
  const w = new Float32Array(a.length * 3);
  if (y)
    for (let t = 0; t < a.length; t++) {
      const v = Math.hypot(h[t * 3], h[t * 3 + 1], h[t * 3 + 2]) || 1;
      w[t * 3] = h[t * 3] / v, w[t * 3 + 1] = h[t * 3 + 1] / v, w[t * 3 + 2] = h[t * 3 + 2] / v;
    }
  const p = /* @__PURE__ */ new Map(), f = (t) => {
    let v = p.get(t);
    return v || (v = { pos: [], nor: [], uv: [] }, p.set(t, v)), v;
  }, g = [[1, 2], [0, 2], [0, 1]];
  for (let t = 0; t < i.length; t++) {
    const v = i[t], n = l[t], E = s(t), T = c(t), d = f(T), x = o.uvs?.[t] ?? null;
    let M = 0, b = 1, P = 8, C = 8;
    if (!x && o.surfaceTileM) {
      const z = [Math.abs(n[0]), Math.abs(n[1]), Math.abs(n[2])], R = z[0] >= z[1] && z[0] >= z[2] ? 0 : z[1] >= z[2] ? 1 : 2;
      [M, b] = g[R];
      const V = typeof o.surfaceTileM == "function" ? o.surfaceTileM(T) : o.surfaceTileM;
      P = V[0], C = V[1];
    }
    const D = Ws(a, v, n);
    for (const z of D)
      for (const R of z) {
        const V = v[R], F = a[V];
        d.pos.push(F[0], F[1], F[2]), E ? d.nor.push(w[V * 3], w[V * 3 + 1], w[V * 3 + 2]) : d.nor.push(n[0], n[1], n[2]), x && x[R] ? d.uv.push(x[R][0], x[R][1]) : o.surfaceTileM ? d.uv.push(F[M] / P, F[b] / C) : d.uv.push(0, 0);
      }
  }
  let u = 0;
  for (const t of p.values()) u += t.pos.length / 3;
  const A = new Float32Array(u * 3), I = new Float32Array(u * 3), S = new Float32Array(u * 2), B = new N.BufferGeometry(), _ = [...p.keys()].sort((t, v) => t - v);
  let r = 0;
  for (const t of _) {
    const v = p.get(t), n = v.pos.length / 3;
    A.set(v.pos, r * 3), I.set(v.nor, r * 3), S.set(v.uv, r * 2), (_.length > 1 || _[0] !== 0) && B.addGroup(r, n, t), r += n;
  }
  return B.setAttribute("position", new N.BufferAttribute(A, 3)), B.setAttribute("normal", new N.BufferAttribute(I, 3)), B.setAttribute("uv", new N.BufferAttribute(S, 2)), B.computeBoundingSphere(), B;
}
function fa(a, e, o, i) {
  const s = e[0] / 2, c = e[1] / 2, l = e[2] / 2, h = Math.min(o, s * 0.45, c * 0.45, l * 0.45);
  if (h <= 1e-6) {
    const S = [
      [-s, -c, -l],
      [s, -c, -l],
      [s, c, -l],
      [-s, c, -l],
      [-s, -c, l],
      [s, -c, l],
      [s, c, l],
      [-s, c, l]
    ];
    return {
      verts: yo(S, a, i),
      faces: [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]
    };
  }
  const y = s - h, w = c - h, p = l - h, f = [], g = [
    [-1, -1, -1],
    [1, -1, -1],
    [1, 1, -1],
    [-1, 1, -1],
    [-1, -1, 1],
    [1, -1, 1],
    [1, 1, 1],
    [-1, 1, 1]
  ];
  for (const [S, B, _] of g)
    f.push([S * y, B * c, _ * l]), f.push([S * s, B * w, _ * l]), f.push([S * s, B * c, _ * p]);
  const u = (S, B) => S * 3 + B, A = [
    // 6 inset faces
    [u(0, 2), u(3, 2), u(2, 2), u(1, 2)]
    // -Z? Wait: these are actually on ±Z if inset on Z? Wait: idx(k,2) has z=±iz, NOT ±hz!
  ];
  A.length = 0, A.push([u(0, 0), u(3, 0), u(3, 1), u(2, 1), u(2, 0), u(1, 0), u(1, 1), u(0, 1)].reverse()), A.length = 0, A.push([u(0, 1), u(0, 0), u(1, 0), u(1, 1), u(2, 1), u(2, 0), u(3, 0), u(3, 1)].reverse()), A.push([u(4, 1), u(4, 0), u(5, 0), u(5, 1), u(6, 1), u(6, 0), u(7, 0), u(7, 1)]), A.push([u(0, 0), u(0, 2), u(4, 2), u(4, 0), u(5, 0), u(5, 2), u(1, 2), u(1, 0)]), A.push([u(3, 0), u(2, 0), u(2, 2), u(6, 2), u(6, 0), u(7, 0), u(7, 2), u(3, 2)]), A.push([u(0, 2), u(0, 1), u(3, 1), u(3, 2), u(7, 2), u(7, 1), u(4, 1), u(4, 2)]), A.push([u(1, 1), u(1, 2), u(5, 2), u(5, 1), u(6, 1), u(6, 2), u(2, 2), u(2, 1)]), f.length = 0;
  for (const [S, B, _] of g)
    f.push([S * s, B * w, _ * p]), f.push([S * y, B * c, _ * p]), f.push([S * y, B * w, _ * l]);
  A.length = 0, A.push([u(0, 2), u(3, 2), u(2, 2), u(1, 2)]), A.push([u(4, 2), u(5, 2), u(6, 2), u(7, 2)]), A.push([u(0, 1), u(1, 1), u(5, 1), u(4, 1)]), A.push([u(3, 1), u(7, 1), u(6, 1), u(2, 1)]), A.push([u(0, 0), u(4, 0), u(7, 0), u(3, 0)]), A.push([u(1, 0), u(2, 0), u(6, 0), u(5, 0)]), A.push([u(0, 0), u(0, 2), u(0, 1)]), A.push([u(1, 0), u(1, 1), u(1, 2)]), A.push([u(2, 0), u(2, 2), u(2, 1)]), A.push([u(3, 0), u(3, 1), u(3, 2)]), A.push([u(4, 0), u(4, 1), u(4, 2)]), A.push([u(5, 0), u(5, 2), u(5, 1)]), A.push([u(6, 0), u(6, 1), u(6, 2)]), A.push([u(7, 0), u(7, 2), u(7, 1)]), A.push([u(0, 1), u(0, 2), u(1, 2), u(1, 1)]), A.push([u(3, 2), u(3, 1), u(2, 1), u(2, 2)]), A.push([u(4, 2), u(4, 1), u(5, 1), u(5, 2)]), A.push([u(7, 1), u(7, 2), u(6, 2), u(6, 1)]), A.push([u(0, 2), u(0, 0), u(3, 0), u(3, 2)]), A.push([u(1, 0), u(1, 2), u(2, 2), u(2, 0)]), A.push([u(4, 0), u(4, 2), u(7, 2), u(7, 0)]), A.push([u(5, 2), u(5, 0), u(6, 0), u(6, 2)]), A.push([u(0, 0), u(0, 1), u(4, 1), u(4, 0)]), A.push([u(1, 1), u(1, 0), u(5, 0), u(5, 1)]), A.push([u(3, 1), u(3, 0), u(7, 0), u(7, 1)]), A.push([u(2, 0), u(2, 1), u(6, 1), u(6, 0)]);
  const I = yo(f, a, i);
  return { verts: I, faces: Xs(I, A) };
}
function yo(a, e, o) {
  const i = new N.Vector3(), s = o instanceof N.Quaternion ? o : o ? new N.Quaternion().setFromRotationMatrix(new N.Matrix4().setFromMatrix3(o)) : null;
  return a.map((c) => (i.set(c[0], c[1], c[2]), s && i.applyQuaternion(s), [i.x + e[0], i.y + e[1], i.z + e[2]]));
}
function pa(a, e, o, i = -1) {
  const s = a.map(() => [0, 0, 0]);
  for (const f of e) {
    const g = zo(a, f);
    for (const u of f)
      s[u][0] += g[0], s[u][1] += g[1], s[u][2] += g[2];
  }
  const c = (i + 1) * 0.5 * o, l = (i - 1) * 0.5 * o, h = [];
  for (let f = 0; f < a.length; f++) {
    const g = Math.hypot(s[f][0], s[f][1], s[f][2]) || 1, u = s[f][0] / g, A = s[f][1] / g, I = s[f][2] / g;
    h.push([a[f][0] + u * c, a[f][1] + A * c, a[f][2] + I * c]);
  }
  const y = a.length;
  for (let f = 0; f < y; f++) {
    const g = Math.hypot(s[f][0], s[f][1], s[f][2]) || 1, u = s[f][0] / g, A = s[f][1] / g, I = s[f][2] / g;
    h.push([a[f][0] + u * l, a[f][1] + A * l, a[f][2] + I * l]);
  }
  const w = [], p = /* @__PURE__ */ new Map();
  for (const f of e) {
    w.push([...f]), w.push([...f].reverse().map((g) => g + y));
    for (let g = 0; g < f.length; g++) {
      const u = f[g], A = f[(g + 1) % f.length], I = `${A}_${u}`;
      p.has(I) ? p.delete(I) : p.set(`${u}_${A}`, [u, A]);
    }
  }
  for (const [f, g] of p.values())
    w.push([f, f + y, g + y, g]);
  return { verts: h, faces: w };
}
function ya(a, e = 0) {
  const o = a.index ? a.toNonIndexed() : a, i = o.getAttribute("position"), s = o.getAttribute("normal"), c = o.getAttribute("uv"), l = [], h = [], y = [], w = (A) => [
    i.getX(A),
    i.getY(A),
    i.getZ(A),
    s ? s.getX(A) : 0,
    s ? s.getY(A) : 0,
    s ? s.getZ(A) : 1,
    c ? c.getX(A) : 0,
    c ? c.getY(A) : 0
  ], p = (A) => {
    l.push(A[0], A[1], A[2]), h.push(A[3], A[4], A[5]), y.push(A[6], A[7]);
  }, f = (A, I, S) => {
    const B = A[3] + (I[3] - A[3]) * S, _ = A[4] + (I[4] - A[4]) * S, r = A[5] + (I[5] - A[5]) * S, t = Math.hypot(B, _, r) || 1;
    return [
      A[0] + (I[0] - A[0]) * S,
      A[1] + (I[1] - A[1]) * S,
      e,
      B / t,
      _ / t,
      r / t,
      A[6] + (I[6] - A[6]) * S,
      A[7] + (I[7] - A[7]) * S
    ];
  }, g = (A, I) => {
    const S = [];
    for (let B = 0; B < A.length; B++) {
      const _ = A[B], r = A[(B + 1) % A.length], t = _[2] - e, v = r[2] - e, n = I ? t >= -1e-7 : t <= 1e-7, E = I ? v >= -1e-7 : v <= 1e-7;
      n && E ? S.push(r) : n && !E ? S.push(f(_, r, t / (t - v || 1e-12))) : !n && E && (S.push(f(_, r, t / (t - v || 1e-12))), S.push(r));
    }
    for (let B = 1; B + 1 < S.length; B++)
      p(S[0]), p(S[B]), p(S[B + 1]);
  };
  for (let A = 0; A < i.count; A += 3) {
    const I = w(A), S = w(A + 1), B = w(A + 2), _ = I[2] - e, r = S[2] - e, t = B[2] - e;
    _ >= 0 && r >= 0 && t >= 0 || _ <= 0 && r <= 0 && t <= 0 ? (p(I), p(S), p(B)) : (g([I, S, B], !0), g([I, S, B], !1));
  }
  const u = new N.BufferGeometry();
  return u.setAttribute("position", new N.Float32BufferAttribute(l, 3)), u.setAttribute("normal", new N.Float32BufferAttribute(h, 3)), u.setAttribute("uv", new N.Float32BufferAttribute(y, 2)), u.computeBoundingSphere(), o !== a && o.dispose(), u;
}
function ga(a, e, o) {
  const i = (w) => {
    const p = w.clone();
    return p.getAttribute("normal") || p.computeVertexNormals(), p.getAttribute("uv") || p.setAttribute("uv", new N.BufferAttribute(new Float32Array(p.getAttribute("position").count * 2), 2)), p;
  }, s = new we(i(a)), c = new we(i(e));
  s.updateMatrixWorld(), c.updateMatrixWorld();
  const l = new ks();
  l.attributes = ["position", "normal"], l.useGroups = !1;
  const y = l.evaluate(s, c, o === "union" ? Bo : Po).geometry;
  return s.geometry.dispose(), c.geometry.dispose(), y;
}
function Ys(a) {
  let e = a >>> 0;
  return () => {
    e = e + 1831565813 >>> 0;
    let o = e;
    return o = Math.imul(o ^ o >>> 15, o | 1), o ^= o + Math.imul(o ^ o >>> 7, o | 61), ((o ^ o >>> 14) >>> 0) / 4294967296;
  };
}
function Ze(a, e, o, i) {
  const s = new N.DataTexture(a, e, o, N.RGBAFormat, N.UnsignedByteType);
  return s.wrapS = s.wrapT = N.RepeatWrapping, s.magFilter = N.LinearFilter, s.minFilter = N.LinearMipmapLinearFilter, s.generateMipmaps = !0, s.anisotropy = 8, s.colorSpace = i ? N.SRGBColorSpace : N.NoColorSpace, s.needsUpdate = !0, s;
}
const En = 4096, je = (() => {
  const a = new Uint8Array(En + 1);
  for (let e = 0; e <= En; e++) {
    const o = e / En, i = o <= 31308e-7 ? o * 12.92 : 1.055 * o ** (1 / 2.4) - 0.055;
    a[e] = Math.round(255 * Math.min(1, Math.max(0, i)));
  }
  return a;
})();
function wa(a, e, o, i, s, c = 0.65, l = 256) {
  const h = Ys(e.seed), y = [];
  for (const [R, V] of [[1, 0.5], [2, 0.27], [4, 0.13], [9, 0.07]])
    for (let F = 0; F < 5; F++) {
      const X = 1 + Math.floor(h() * (R + 1)), L = 1 + Math.floor(h() * (R + 1)), $ = h() * ln, k = new Float32Array(l), H = new Float32Array(l), q = new Float32Array(l), Q = new Float32Array(l);
      for (let O = 0; O < l; O++) {
        const W = ln * X * (O / l) + $, G = ln * L * (O / l);
        k[O] = Math.sin(W), H[O] = Math.cos(W), q[O] = Math.sin(G), Q[O] = Math.cos(G);
      }
      y.push({ amp: V / 5, su: k, cu: H, sv: q, cv: Q });
    }
  const w = y.length, p = new Float32Array(w), f = new Float32Array(w * l), g = new Float32Array(w * l);
  for (let R = 0; R < w; R++)
    p[R] = y[R].amp, f.set(y[R].su, R * l), g.set(y[R].cu, R * l);
  const [u, A] = e.panels_per_tile, I = 1 / l, S = o[0], B = o[1], _ = o[2], r = new Uint8Array(l * l * 4), t = new Uint8Array(l * l * 4), v = new Uint8Array(l * l * 4), n = new Float32Array(l * l), E = Math.round(i * 255), T = new Float32Array(w), d = new Float32Array(w), x = new Float32Array(l), M = new Float32Array(l);
  for (let R = 0; R < l; R++) {
    const V = R * I;
    x[R] = Math.sin(ln * V * 23), M[R] = Math.cos(ln * V * 23);
  }
  for (let R = 0; R < l; R++) {
    const V = R * I, F = A ? Math.exp(-((Math.sin(Math.PI * V * A) / 0.025) ** 2)) : 0, X = 0.1 * Math.floor(V * A), L = Math.sin(Math.PI * V), $ = L * L, k = ln * 0.035 * Math.sin(V * 5), H = Math.sin(k) * $, q = Math.cos(k) * $;
    for (let O = 0; O < w; O++)
      T[O] = p[O] * y[O].cv[R], d[O] = p[O] * y[O].sv[R];
    const Q = R * l;
    for (let O = 0; O < l; O++) {
      const W = O * I;
      let G = 0;
      for (let nt = 0; nt < w; nt++) {
        const it = nt * l + O;
        G += T[nt] * f[it] + d[nt] * g[it];
      }
      const Y = h() - 0.5, j = u ? Math.exp(-((Math.sin(Math.PI * (W * u + X)) / 0.025) ** 2)) : 0, gt = j > F ? j : F, tt = x[O] * q + M[O] * H, J = Q + O, Z = J * 4, K = 1 + e.color_variation * G + e.fine_color * Y + e.weld_color * gt + e.streak_color * tt, m = S * K, Gt = B * K, ot = _ * K;
      r[Z] = je[Math.round(Math.min(1, Math.max(0, m)) * En)], r[Z + 1] = je[Math.round(Math.min(1, Math.max(0, Gt)) * En)], r[Z + 2] = je[Math.round(Math.min(1, Math.max(0, ot)) * En)], r[Z + 3] = 255;
      const et = Math.min(0.95, Math.max(0.05, s + e.rough_variation * G + 0.015 * Y + 0.025 * gt));
      t[Z] = 255, t[Z + 1] = Math.round(et * 255), t[Z + 2] = E, t[Z + 3] = 255, n[J] = e.height_m * (0.5 * G + 0.025 * Y + 0.4 * gt);
    }
  }
  const b = e.tile_m[0] * I, P = e.tile_m[1] * I, C = -0.5 / b, D = -0.5 / P;
  for (let R = 0; R < l; R++) {
    const V = (R + 1) % l * l, F = (R + l - 1) % l * l, X = R * l;
    for (let L = 0; L < l; L++) {
      const k = (X + L) * 4, H = (n[X + (L + 1) % l] - n[X + (L + l - 1) % l]) * C, q = (n[V + L] - n[F + L]) * D, Q = 127.5 / Math.hypot(H, q, 1);
      v[k] = Math.round(H * Q + 127.5), v[k + 1] = Math.round(q * Q + 127.5), v[k + 2] = Math.round(Q + 127.5), v[k + 3] = 255;
    }
  }
  a.map = Ze(r, l, l, !0);
  const z = Ze(t, l, l, !1);
  a.roughnessMap = z, a.metalnessMap = z, a.normalMap = Ze(v, l, l, !1), a.normalScale.set(c, c), a.color.setRGB(1, 1, 1), a.roughness = 1, a.metalness = 1, a.needsUpdate = !0;
}
function Zs(a, e, o, i = {}) {
  if (typeof document > "u") return null;
  const s = document.createElement("canvas");
  s.width = a, s.height = e;
  const c = s.getContext("2d");
  if (!c) return null;
  o(c, a, e);
  const l = new N.CanvasTexture(s);
  return l.colorSpace = N.SRGBColorSpace, l.anisotropy = 8, i.clamp && (l.wrapS = N.ClampToEdgeWrapping, l.wrapT = N.ClampToEdgeWrapping), l;
}
function va(a, e, o, i, s, c, l, h, y = 0.025, w = 24, p = 6) {
  const g = Math.max(128, Math.round(s * 96)), u = Math.max(64, Math.round(c * 96)), A = Zs(g, u, (T) => {
    T.clearRect(0, 0, g, u), T.textAlign = "center", T.textBaseline = "middle";
    for (const d of l)
      T.fillStyle = d.color ?? "#f0efe2", T.font = `${d.weight ? d.weight + " " : ""}${Math.round(d.sizePx * (u / c))}px ${d.font}`, T.save(), T.translate(g / 2, d.yFrac * u), T.scale(d.scaleX ?? 1, 1), T.fillText(d.text, 0, 0), T.restore();
  }), I = new N.MeshStandardMaterial({
    name: `${a}.mat`,
    color: 16777215,
    transparent: !0,
    alphaTest: 0.2,
    roughness: 0.5,
    polygonOffset: !0,
    polygonOffsetFactor: -2,
    side: N.DoubleSide,
    ...A ? { map: A } : { opacity: 0 }
  }), S = o - s / 2, B = o + s / 2, _ = i - c / 2, r = [], t = [], v = [];
  for (let T = 0; T <= w; T++) {
    const d = S + s * T / w;
    for (let x = 0; x <= p; x++) {
      const M = _ + c * x / p, b = e * (h(d, M) + y);
      r.push(d, b, M), t.push(e > 0 ? (B - d) / s : (d - S) / s, (M - _) / c);
    }
  }
  for (let T = 0; T < w; T++)
    for (let d = 0; d < p; d++) {
      const x = T * (p + 1) + d, M = (T + 1) * (p + 1) + d;
      e > 0 ? v.push(x, M + 1, M, x, x + 1, M + 1) : v.push(x, M, M + 1, x, M + 1, x + 1);
    }
  const n = new N.BufferGeometry();
  n.setAttribute("position", new N.Float32BufferAttribute(r, 3)), n.setAttribute("uv", new N.Float32BufferAttribute(t, 2)), n.setIndex(v), n.computeVertexNormals();
  const E = new N.Mesh(n, I);
  return E.name = a, E;
}
function da(a, e, o, i) {
  const s = new N.InstancedMesh(e, o, i.length);
  s.name = a, s.castShadow = !0, s.receiveShadow = !0;
  for (let c = 0; c < i.length; c++) s.setMatrixAt(c, i[c]);
  return s.instanceMatrix.needsUpdate = !0, s.computeBoundingSphere(), s;
}
function xa(a, e, o, i, s) {
  const c = new N.Vector3(...a), l = new N.Vector3(...e), h = l.clone().sub(c);
  if (h.lengthSq() < 1e-14) return { verts: [], faces: [] };
  h.normalize();
  const y = Math.abs(h.z) < 0.9 ? new N.Vector3(0, 0, 1) : new N.Vector3(1, 0, 0), w = new N.Vector3().crossVectors(h, y).normalize(), p = new N.Vector3().crossVectors(h, w), f = [];
  for (const [u, A] of [[c, o], [l, i]])
    for (let I = 0; I < s; I++) {
      const S = ln * I / s, B = Math.cos(S) * A, _ = Math.sin(S) * A;
      f.push([u.x + w.x * B + p.x * _, u.y + w.y * B + p.y * _, u.z + w.z * B + p.z * _]);
    }
  const g = [
    Array.from({ length: s }, (u, A) => s - 1 - A),
    Array.from({ length: s }, (u, A) => s + A)
  ];
  for (let u = 0; u < s; u++) {
    const A = (u + 1) % s;
    g.push([u, A, A + s, u + s]);
  }
  return { verts: f, faces: g };
}
function Aa(a) {
  const e = [...a.channels];
  return {
    coordinateFrame: "canonical-scene-z-bow-x-port-y-up",
    propulsionAnchors: a.propulsionAnchors.map((i) => ({ ...i })),
    listChannels: () => [...e],
    setChannel: (i, s) => a.onChannel(i, s),
    applyTelemetry: (i) => {
      i.faultComponentIds !== void 0 && a.registry.setFaultHighlight(i.faultComponentIds), typeof i.cargoLoadRatio == "number" && Number.isFinite(i.cargoLoadRatio) && a.onCargoLoadRatio?.(i.cargoLoadRatio), a.onTelemetry(i);
    },
    setCargoLoadRatio: (i) => {
      Number.isFinite(i) && a.onCargoLoadRatio?.(i);
    },
    setQualityTier: (i) => {
      qs(a.root, i), a.onQualityTier?.(i);
    },
    setFaultHighlight: (i) => {
      a.registry.setFaultHighlight(i);
    }
  };
}
function js(a) {
  if (typeof document > "u") return null;
  const e = a.image;
  if (!e?.data || !e.width || !e.height) return null;
  const o = document.createElement("canvas");
  o.width = e.width, o.height = e.height;
  const i = o.getContext("2d");
  if (!i) return null;
  const s = new Uint8ClampedArray(e.width * e.height * 4);
  if (e.data.length === s.length)
    s.set(e.data);
  else
    return null;
  i.putImageData(new ImageData(s, e.width, e.height), 0, 0);
  const c = new N.CanvasTexture(o);
  return c.wrapS = a.wrapS, c.wrapT = a.wrapT, c.repeat.copy(a.repeat), c.offset.copy(a.offset), c.center.copy(a.center), c.rotation = a.rotation, c.flipY = a.flipY, c.colorSpace = a.colorSpace, c.needsUpdate = !0, c;
}
async function ba(a) {
  const e = new Oo();
  a.root.updateMatrixWorld(!0);
  const o = [], i = /* @__PURE__ */ new Map(), s = ["map", "normalMap", "roughnessMap", "metalnessMap", "emissiveMap", "aoMap"];
  a.root.traverse((c) => {
    const l = c.material;
    if (!l) return;
    const h = Array.isArray(l) ? l : [l];
    for (const y of h) {
      const w = y;
      for (const p of s) {
        const f = w[p];
        if (f instanceof N.DataTexture) {
          let g = i.get(f);
          if (!g) {
            const u = js(f);
            if (!u) continue;
            g = u, i.set(f, g);
          }
          o.push({ mat: w, slot: p, orig: f }), w[p] = g;
        }
      }
    }
  });
  try {
    const c = await e.parseAsync(a.root, { binary: !0 });
    if (c instanceof ArrayBuffer)
      return c;
    const l = JSON.stringify(c);
    return new TextEncoder().encode(l).buffer;
  } finally {
    for (const c of o) c.mat[c.slot] = c.orig;
    for (const c of i.values()) c.dispose();
  }
}
export {
  we as B,
  ks as E,
  ge as M,
  ta as P,
  Js as S,
  ln as T,
  Zs as a,
  ha as b,
  oa as c,
  da as d,
  ba as e,
  ea as f,
  ga as g,
  ia as h,
  Aa as i,
  ms as j,
  fa as k,
  xa as l,
  ua as m,
  na as n,
  Xs as o,
  aa as p,
  wa as q,
  ca as r,
  ya as s,
  la as t,
  sa as u,
  pa as v,
  va as w,
  Po as x,
  ra as y
};
