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
    s.name || (s.name = e), s.traverse((g) => {
      g.userData.componentId = e;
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
            l.object.traverse((g) => {
              const w = g;
              if (!w.isMesh) return;
              const p = Array.isArray(w.material) ? w.material : [w.material];
              for (const f of p)
                if (f && "emissive" in f && f.emissive) {
                  const y = f;
                  this.faultOriginalEmissives.has(y) || this.faultOriginalEmissives.set(y, {
                    color: y.emissive.getHex(),
                    intensity: y.emissiveIntensity
                  }), y.emissive.setHex(16734751), y.emissiveIntensity = Math.max(y.emissiveIntensity, 0.72);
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
      const g = Array.isArray(h.material) ? h.material : [h.material];
      for (const w of g)
        w && typeof w.dispose == "function" && s.add(w);
    }
  });
  for (const l of e) {
    const h = Symbol.iterator in l ? l : Object.values(l);
    for (const g of h)
      g && typeof g.dispose == "function" && s.add(g);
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
function Te(a) {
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
function _e(a, e, o, i, s) {
  let c = 1 / 0, l = 1 / 0, h = 1 / 0, g = -1 / 0, w = -1 / 0, p = -1 / 0, f = 1 / 0, y = 1 / 0, u = 1 / 0, A = -1 / 0, I = -1 / 0, S = -1 / 0;
  const B = a.offset || 0;
  for (let T = (e - B) * 6, r = (e + o - B) * 6; T < r; T += 6) {
    const t = a[T + 0], v = a[T + 1], n = t - v, E = t + v;
    n < c && (c = n), E > g && (g = E), t < f && (f = t), t > A && (A = t);
    const _ = a[T + 2], d = a[T + 3], x = _ - d, M = _ + d;
    x < l && (l = x), M > w && (w = M), _ < y && (y = _), _ > I && (I = _);
    const b = a[T + 4], P = a[T + 5], C = b - P, R = b + P;
    C < h && (h = C), R > p && (p = R), b < u && (u = b), b > S && (S = b);
  }
  i[0] = c, i[1] = l, i[2] = h, i[3] = g, i[4] = w, i[5] = p, s[0] = f, s[1] = y, s[2] = u, s[3] = A, s[4] = I, s[5] = S;
}
const $t = 8, ar = 8, Se = /* @__PURE__ */ new Int32Array($t), Ot = /* @__PURE__ */ new Float32Array($t * 6), pn = /* @__PURE__ */ new Float32Array($t * 6), Ft = /* @__PURE__ */ new Float32Array(6), kn = /* @__PURE__ */ new Float32Array(6), Qt = /* @__PURE__ */ new Int32Array(ar), Ar = /* @__PURE__ */ new Float32Array(ar * 6);
function Go(a, e, o, i) {
  for (let s = 0; s < 3; s++) {
    const c = e[a + 2 * s], l = e[a + 2 * s + 1], h = c - l, g = c + l;
    h < o[i + s] && (o[i + s] = h), g > o[i + s + 3] && (o[i + s + 3] = g);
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
    const g = Te(a);
    let w = Me * s;
    const p = o.offset || 0, f = (i - p) * 6, y = (i + s - p) * 6;
    for (let u = 0; u < 3; u++) {
      const A = e[u], B = (e[u + 3] - A) / $t;
      if (s < ar) {
        for (let T = 0; T < s; T++) {
          const r = f + T * 6, t = o[r + 2 * u];
          let v = T;
          for (; v > 0 && o[Qt[v - 1] + 2 * u] > t; )
            Qt[v] = Qt[v - 1], v--;
          Qt[v] = r;
        }
        for (let T = 0; T < 3; T++)
          Ft[T] = 1 / 0, Ft[T + 3] = -1 / 0, kn[T] = 1 / 0, kn[T + 3] = -1 / 0;
        for (let T = s - 1; T >= 0; T--)
          xr(Qt[T], o, kn), Ar.set(kn, T * 6);
        for (let T = 0; T < s - 1; T++) {
          xr(Qt[T], o, Ft);
          const r = o[Qt[T + 1] + 2 * u];
          if (o[Qt[T] + 2 * u] === r)
            continue;
          const t = T + 1, v = s - t, n = Te(Ft) / g, E = br(Ar, t * 6) / g, _ = dr + Me * (n * t + E * v);
          _ < w && (l = u, w = _, h = r);
        }
      } else {
        for (let t = 0; t < $t; t++) {
          Se[t] = 0;
          for (let v = 0; v < 3; v++)
            Ot[t * 6 + v] = 1 / 0, Ot[t * 6 + v + 3] = -1 / 0;
        }
        for (let t = f; t < y; t += 6) {
          let E = ~~((o[t + 2 * u] - A) / B);
          E >= $t && (E = $t - 1), Se[E]++, Go(t, o, Ot, E * 6);
        }
        const T = ($t - 1) * 6;
        for (let t = 0; t < 6; t++)
          pn[T + t] = Ot[T + t];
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
          let E = 0, _ = 0;
          r !== 0 && (E = Te(Ft) / g);
          const d = s - r;
          d !== 0 && (_ = br(pn, v + 6) / g);
          const x = dr + Me * (E * r + _ * d);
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
  const g = c.pos, w = c.axis * 2, p = o.offset || 0;
  for (; ; ) {
    for (; l <= h && o[(l - p) * 6 + w] < g; )
      l++;
    for (; l <= h && o[(h - p) * 6 + w] >= g; )
      h--;
    if (l < h) {
      for (let f = 0; f < e; f++) {
        let y = a[l * e + f];
        a[l * e + f] = a[h * e + f], a[h * e + f] = y;
      }
      for (let f = 0; f < 6; f++) {
        const y = l - p, u = h - p, A = o[y * 6 + f];
        o[y * 6 + f] = o[u * 6 + f], o[u * 6 + f] = A;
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
    targetLeafSize: g,
    _strictLeafSize: w = 1 / 0,
    strategy: p,
    onProgress: f,
    useSharedArrayBuffer: y = !1
  } = s, u = a.primitiveBuffer, A = a.primitiveBufferStride, I = y ? SharedArrayBuffer : ArrayBuffer, S = new I(Et * Math.max(1, 2 * Math.ceil(i) - 1)), B = new Float32Array(S), T = new Uint32Array(S), r = new Uint16Array(S);
  let t = 0, v = !1;
  return _e(e, o, i, yn, Hn), _(o, i, 0), S.slice(0, t * Et);
  function n(d) {
    f && f((d - c.offset) / c.count);
  }
  function E(d, x, M) {
    const b = d * 2;
    T[d + 6] = x, r[b + 14] = M, r[b + 15] = xo, n(x + M);
  }
  function _(d, x, M) {
    const b = t++, P = b * wt;
    B.set(yn, P), !v && M >= l && (v = !0, h && console.warn(`BVH: Max depth of ${l} reached when generating BVH. Consider increasing maxDepth.`));
    const C = x > w;
    if (x <= g && !C || M >= l) {
      E(P, d, x);
      return;
    }
    const R = Xo(yn, Hn, e, d, x, p);
    let z = R.axis === -1 ? -1 : Yo(u, A, e, d, x, R);
    if (R.axis === -1 || z === d || z === d + x) {
      if (!C) {
        E(P, d, x);
        return;
      }
      R.axis = Math.max(0, Qe(yn)), z = d + Math.max(1, Math.floor(x / 2));
    }
    T[P + 7] = R.axis;
    const D = z - d;
    _e(e, d, D, yn, Hn), _(d, D, M + 1);
    const V = t - b;
    if (V > Zo)
      throw new Error("MeshBVH: Cannot store relative child node offset greater than 32 bits.");
    T[P + 6] = V;
    const F = x - D;
    _e(e, z, F, yn, Hn), _(z, F, M + 1);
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
  const { float32Array: h, uint16Array: g, uint32Array: w } = rt;
  let p = a * 2;
  if (yt(p, g)) {
    const y = xt(a, w), u = Mt(p, g);
    return ft(a, h, nn), i(y, u, !1, l, c + a / wt, nn);
  } else {
    let x = function(b) {
      const { uint16Array: P, uint32Array: C } = rt;
      let R = b * 2;
      for (; !yt(R, P); )
        b = vt(b), R = b * 2;
      return xt(b, C);
    }, M = function(b) {
      const { uint16Array: P, uint32Array: C } = rt;
      let R = b * 2;
      for (; !yt(R, P); )
        b = dt(b, C), R = b * 2;
      return xt(b, C) + Mt(R, P);
    };
    const y = vt(a), u = dt(a, w);
    let A = y, I = u, S, B, T, r;
    if (s && (T = nn, r = Bn, ft(A, h, T), ft(I, h, r), S = s(T), B = s(r), B < S)) {
      A = u, I = y;
      const b = S;
      S = B, B = b, T = r;
    }
    T || (T = nn, ft(A, h, T));
    const t = yt(A * 2, g), v = o(T, t, S, l + 1, c + A / wt);
    let n;
    if (v === vr) {
      const b = x(A), C = M(A) - b;
      n = i(b, C, !0, l + 1, c + A / wt, T);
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
    const E = yt(I * 2, g), _ = o(r, E, B, l + 1, c + I / wt);
    let d;
    if (_ === vr) {
      const b = x(I), C = M(I) - b;
      d = i(b, C, !0, l + 1, c + I / wt, r);
    } else
      d = _ && Ke(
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
  let l, h = 0, g = 0;
  const w = new Ct().copy(o).invert();
  for (let p = 0, f = s.length; p < f; p++) {
    Ln.setBuffer(s[p]), g = 0;
    const y = Jt.getPrimitive();
    ft(0, Ln.float32Array, y), y.applyMatrix4(w);
    for (let u = 0, A = c.length; u < A && (ye.setBuffer(c[u]), l = Lt(
      0,
      0,
      o,
      w,
      i,
      h,
      g,
      0,
      0,
      y
    ), ye.clearBuffer(), g += c[u].byteLength / Et, !l); u++)
      ;
    if (Jt.releasePrimitive(y), Ln.clearBuffer(), h += s[p].byteLength / Et, l)
      break;
  }
  return Pe = !1, l;
}
function Lt(a, e, o, i, s, c = 0, l = 0, h = 0, g = 0, w = null, p = !1) {
  let f, y;
  p ? (f = ye, y = Ln) : (f = Ln, y = ye);
  const u = f.float32Array, A = f.uint32Array, I = f.uint16Array, S = y.float32Array, B = y.uint32Array, T = y.uint16Array, r = a * 2, t = e * 2, v = yt(r, I), n = yt(t, T);
  let E = !1;
  if (n && v)
    p ? E = s(
      xt(e, B),
      Mt(e * 2, T),
      xt(a, A),
      Mt(a * 2, I),
      g,
      l + e / wt,
      h,
      c + a / wt
    ) : E = s(
      xt(a, A),
      Mt(a * 2, I),
      xt(e, B),
      Mt(e * 2, T),
      h,
      c + a / wt,
      g,
      l + e / wt
    );
  else if (n) {
    const _ = Jt.getPrimitive();
    ft(e, S, _), _.applyMatrix4(o);
    const d = vt(a), x = dt(a, A);
    ft(d, u, wn), ft(x, u, vn);
    const M = _.intersectsBox(wn), b = _.intersectsBox(vn);
    E = M && Lt(
      e,
      d,
      i,
      o,
      s,
      l,
      c,
      g,
      h + 1,
      _,
      !p
    ) || b && Lt(
      e,
      x,
      i,
      o,
      s,
      l,
      c,
      g,
      h + 1,
      _,
      !p
    ), Jt.releasePrimitive(_);
  } else {
    const _ = vt(e), d = dt(e, B);
    ft(_, S, Ie), ft(d, S, Be);
    const x = w.intersectsBox(Ie), M = w.intersectsBox(Be);
    if (x && M)
      E = Lt(
        a,
        _,
        o,
        i,
        s,
        c,
        l,
        h,
        g + 1,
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
        g + 1,
        w,
        p
      );
    else if (x)
      if (v)
        E = Lt(
          a,
          _,
          o,
          i,
          s,
          c,
          l,
          h,
          g + 1,
          w,
          p
        );
      else {
        const b = Jt.getPrimitive();
        b.copy(Ie).applyMatrix4(o);
        const P = vt(a), C = dt(a, A);
        ft(P, u, wn), ft(C, u, vn);
        const R = b.intersectsBox(wn), z = b.intersectsBox(vn);
        E = R && Lt(
          _,
          P,
          i,
          o,
          s,
          l,
          c,
          g,
          h + 1,
          b,
          !p
        ) || z && Lt(
          _,
          C,
          i,
          o,
          s,
          l,
          c,
          g,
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
          g + 1,
          w,
          p
        );
      else {
        const b = Jt.getPrimitive();
        b.copy(Be).applyMatrix4(o);
        const P = vt(a), C = dt(a, A);
        ft(P, u, wn), ft(C, u, vn);
        const R = b.intersectsBox(wn), z = b.intersectsBox(vn);
        E = R && Lt(
          d,
          P,
          i,
          o,
          s,
          l,
          c,
          g,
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
          g,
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
      const g = l * 2, w = yt(g, o);
      if (!c(h, w, l) && !w) {
        const f = vt(l), y = dt(l, e);
        s(c, f, h + 1), s(c, y, h + 1);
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
      this.traverseBuffer((l, h, g) => {
        if (h) {
          const w = g * 2, p = e[g + 6], f = o[w + 14];
          return c(l, h, new Float32Array(a, g * 4, 6), p, f);
        } else {
          const w = sr(g, e);
          return c(l, h, new Float32Array(a, g * 4, 6), w);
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
    let c = 1 / 0, l = 1 / 0, h = 1 / 0, g = -1 / 0, w = -1 / 0, p = -1 / 0;
    for (let f = e, y = e + o; f < y; f++) {
      this.writePrimitiveBounds(f, dn, 0);
      const [u, A, I, S, B, T] = dn;
      u < c && (c = u), S > g && (g = S), A < l && (l = A), B > w && (w = B), I < h && (h = I), T > p && (p = T);
    }
    return i[s + 0] = c, i[s + 1] = l, i[s + 2] = h, i[s + 3] = g, i[s + 4] = w, i[s + 5] = p, i;
  }
  computePrimitiveBounds(e, o, i) {
    const s = i.offset || 0;
    for (let c = e, l = e + o; c < l; c++) {
      this.writePrimitiveBounds(c, dn, 0);
      const [h, g, w, p, f, y] = dn, u = (h + p) / 2, A = (g + f) / 2, I = (w + y) / 2, S = (p - h) / 2, B = (f - g) / 2, T = (y - w) / 2, r = (c - s) * 6;
      i[r + 0] = u, i[r + 1] = S + (Math.abs(u) + S) * le, i[r + 2] = A, i[r + 3] = B + (Math.abs(A) + B) * le, i[r + 4] = I, i[r + 5] = T + (Math.abs(I) + T) * le;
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
        const c = i[s], l = new Uint32Array(c), h = new Uint16Array(c), g = c.byteLength / Et;
        for (let w = 0; w < g; w++) {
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
      const s = e[o], c = new Uint32Array(s), l = new Uint16Array(s), h = new Float32Array(s), g = s.byteLength / Et;
      for (let w = g - 1; w >= 0; w--) {
        const p = w * wt, f = p * 2;
        if (yt(f, l)) {
          const u = xt(p, c), A = Mt(f, l);
          this.writePrimitiveRangeBounds(u, A, dn, 0), h.set(dn, p);
        } else {
          const u = vt(p), A = dt(p, c);
          for (let I = 0; I < 3; I++) {
            const S = h[u + I], B = h[u + I + 3], T = h[A + I], r = h[A + I + 3];
            h[p + I] = S < T ? S : T, h[p + I + 3] = B > r ? B : r;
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
      s = (y, u, A, I, S) => f(y, u, A, I, S) ? !0 : h(y, u, this, c, A, I, l);
    } else s || (c ? s = (f, y, u, A) => h(f, y, this, c, u, A, l) : s = (f, y, u) => u);
    let g = !1, w = 0;
    const p = this._roots;
    for (let f = 0, y = p.length; f < y; f++) {
      const u = p[f];
      if (g = Jo(this, f, i, s, o, w), g)
        break;
      w += u.byteLength / Et;
    }
    return g;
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
  const i = lr(a) / o, s = e || a.drawRange, c = s.start / o, l = (s.start + s.count) / o, h = Math.max(0, c), g = Math.min(i, l) - h;
  return {
    offset: Math.floor(h),
    count: Math.floor(g)
  };
}
function si(a, e) {
  return a.groups.map((o) => ({
    offset: o.start / e,
    count: o.count / e
  }));
}
function Tr(a, e, o) {
  const i = ii(a, e, o), s = si(a, o);
  if (!s.length)
    return [i];
  const c = [], l = i.offset, h = i.offset + i.count, g = lr(a) / o, w = [];
  for (const y of s) {
    const { offset: u, count: A } = y, I = u, S = isFinite(A) ? A : g - u, B = u + S;
    I < h && B > l && (w.push({ pos: Math.max(l, I), isStart: !0 }), w.push({ pos: Math.min(h, B), isStart: !1 }));
  }
  w.sort((y, u) => y.pos !== u.pos ? y.pos - u.pos : y.type === "end" ? -1 : 1);
  let p = 0, f = null;
  for (const y of w) {
    const u = y.pos;
    p !== 0 && u !== f && c.push({
      offset: f,
      count: u - f
    }), p += y.isStart ? 1 : -1, f = u;
  }
  return c;
}
function ai(a, e) {
  const o = a[a.length - 1], i = o.offset + o.count > 2 ** 16, s = a.reduce((w, p) => w + p.count, 0), c = i ? 4 : 2, l = e ? new SharedArrayBuffer(s * c) : new ArrayBuffer(s * c), h = i ? new Uint32Array(l) : new Uint16Array(l);
  let g = 0;
  for (let w = 0; w < a.length; w++) {
    const { offset: p, count: f } = a[w];
    for (let y = 0; y < f; y++)
      h[g + y] = p + y;
    g += f;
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
      const s = Tr(o, e.range, i), c = ai(s, e.useSharedArrayBuffer);
      this._indirectBuffer = c;
    } else
      oi(o, e);
    super.init(e), !o.boundingBox && e.setBoundingBox && (o.boundingBox = this.getBoundingBox(new qt()));
  }
  // Abstract methods to be implemented by subclasses
  getRootRanges(e) {
    return this.indirect ? [{ offset: 0, count: this._indirectBuffer.length }] : Tr(this.geometry, e, this.primitiveStride);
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
      const g = e[c][o];
      i = g < i ? g : i, s = g > s ? g : s;
    }
    this.min = i, this.max = s;
  }
  setFromPoints(e, o) {
    let i = 1 / 0, s = -1 / 0;
    for (let c = 0, l = o.length; c < l; c++) {
      const h = o[c], g = e.dot(h);
      i = g < i ? g : i, s = g > s ? g : s;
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
    for (let g = 0; g <= 1; g++)
      for (let w = 0; w <= 1; w++)
        for (let p = 0; p <= 1; p++) {
          a.x = s.x * g + c.x * (1 - g), a.y = s.y * w + c.y * (1 - w), a.z = s.z * p + c.z * (1 - p);
          const f = o.dot(a);
          l = Math.min(f, l), h = Math.max(f, h);
        }
    this.min = l, this.max = h;
  };
})();
const li = /* @__PURE__ */ (function() {
  const a = /* @__PURE__ */ new U(), e = /* @__PURE__ */ new U(), o = /* @__PURE__ */ new U();
  return function(s, c, l) {
    const h = s.start, g = a, w = c.start, p = e;
    o.subVectors(h, w), a.subVectors(s.end, s.start), e.subVectors(c.end, c.start);
    const f = o.dot(p), y = p.dot(g), u = p.dot(p), A = o.dot(g), S = g.dot(g) * u - y * y;
    let B, T;
    S !== 0 ? B = (f * y - A * u) / S : B = 0, T = (f + B * y) / u, l.x = B, l.y = T;
  };
})(), ur = /* @__PURE__ */ (function() {
  const a = /* @__PURE__ */ new Zt(), e = /* @__PURE__ */ new U(), o = /* @__PURE__ */ new U();
  return function(s, c, l, h) {
    li(s, c, a);
    let g = a.x, w = a.y;
    if (g >= 0 && g <= 1 && w >= 0 && w <= 1) {
      s.at(g, l), c.at(w, h);
      return;
    } else if (g >= 0 && g <= 1) {
      w < 0 ? c.at(0, h) : c.at(1, h), s.closestPointToPoint(h, !0, l);
      return;
    } else if (w >= 0 && w <= 1) {
      g < 0 ? s.at(0, l) : s.at(1, l), c.closestPointToPoint(l, !0, h);
      return;
    } else {
      let p;
      g < 0 ? p = s.start : p = s.end;
      let f;
      w < 0 ? f = c.start : f = c.end;
      const y = e, u = o;
      if (s.closestPointToPoint(f, !0, e), c.closestPointToPoint(p, !0, o), y.distanceToSquared(f) <= u.distanceToSquared(p)) {
        l.copy(y), h.copy(f);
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
    const { radius: h, center: g } = c, { a: w, b: p, c: f } = l;
    if (i.start = w, i.end = p, i.closestPointToPoint(g, !0, a).distanceTo(g) <= h || (i.start = w, i.end = f, i.closestPointToPoint(g, !0, a).distanceTo(g) <= h) || (i.start = p, i.end = f, i.closestPointToPoint(g, !0, a).distanceTo(g) <= h)) return !0;
    const I = l.getPlane(o);
    if (Math.abs(I.distanceToPoint(g)) <= h) {
      const B = I.projectPoint(g, e);
      if (l.containsPoint(B)) return !0;
    }
    return !1;
  };
})(), hi = ["x", "y", "z"], Yt = 1e-15, _r = Yt * Yt;
function Dt(a) {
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
    const e = this.a, o = this.b, i = this.c, s = this.points, c = this.satAxes, l = this.satBounds, h = c[0], g = l[0];
    this.getNormal(h), g.setFromPoints(h, s);
    const w = c[1], p = l[1];
    w.subVectors(e, o), p.setFromPoints(w, s);
    const f = c[2], y = l[2];
    f.subVectors(o, i), y.setFromPoints(f, s);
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
    const { start: h, end: g } = s, w = this.points;
    let p, f = 1 / 0;
    const y = this.plane.distanceToPoint(h), u = this.plane.distanceToPoint(g);
    if (y * u < 0 && this.plane.intersectLine(s, a) !== null && this.containsPoint(a))
      return c && c.copy(a), l && l.copy(a), 0;
    for (let A = 0; A < 3; A++) {
      const I = (A + 1) % 3;
      o.start.copy(w[A]), o.end.copy(w[I]), ur(o, s, a, e), p = a.distanceToSquared(e), p < f && (f = p, c && c.copy(a), l && l.copy(e));
    }
    return this.closestPointToPoint(h, a), p = h.distanceToSquared(a), p < f && (f = p, c && c.copy(a), l && l.copy(h)), this.closestPointToPoint(g, a), p = g.distanceToSquared(a), p < f && (f = p, c && c.copy(a), l && l.copy(g)), Math.sqrt(f);
  };
})();
Bt.prototype.intersectsTriangle = /* @__PURE__ */ (function() {
  const a = /* @__PURE__ */ new Bt(), e = /* @__PURE__ */ new jt(), o = /* @__PURE__ */ new jt(), i = /* @__PURE__ */ new U(), s = /* @__PURE__ */ new U(), c = /* @__PURE__ */ new U(), l = /* @__PURE__ */ new U(), h = /* @__PURE__ */ new bt(), g = /* @__PURE__ */ new bt(), w = /* @__PURE__ */ new U(), p = /* @__PURE__ */ new Zt(), f = /* @__PURE__ */ new Zt();
  function y(r, t, v, n) {
    const E = i;
    !r.isDegenerateIntoPoint && !r.isDegenerateIntoSegment ? E.copy(r.plane.normal) : E.copy(t.plane.normal);
    const _ = r.satBounds, d = r.satAxes;
    for (let b = 1; b < 4; b++) {
      const P = _[b], C = d[b];
      if (e.setFromPoints(C, t.points), P.isSeparated(e) || (l.copy(E).cross(C), e.setFromPoints(l, r.points), o.setFromPoints(l, t.points), e.isSeparated(o))) return !1;
    }
    const x = t.satBounds, M = t.satAxes;
    for (let b = 1; b < 4; b++) {
      const P = x[b], C = M[b];
      if (e.setFromPoints(C, r.points), P.isSeparated(e) || (l.crossVectors(E, C), e.setFromPoints(l, r.points), o.setFromPoints(l, t.points), e.isSeparated(o))) return !1;
    }
    return v && (n || console.warn("ExtendedTriangle.intersectsTriangle: Triangles are coplanar which does not support an output edge. Setting edge to 0, 0, 0."), v.start.set(0, 0, 0), v.end.set(0, 0, 0)), !0;
  }
  function u(r, t, v, n, E, _, d, x, M, b, P) {
    let C = d / (d - x);
    b.x = n + (E - n) * C, P.start.subVectors(t, r).multiplyScalar(C).add(r), C = d / (d - M), b.y = n + (_ - n) * C, P.end.subVectors(v, r).multiplyScalar(C).add(r);
  }
  function A(r, t, v, n, E, _, d, x, M, b, P) {
    if (E > 0)
      u(r.c, r.a, r.b, n, t, v, M, d, x, b, P);
    else if (_ > 0)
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
    const E = t.degenerateSegment, _ = r.plane.distanceToPoint(E.start), d = r.plane.distanceToPoint(E.end);
    return Dt(_) ? Dt(d) ? y(r, t, v, n) : (v && (v.start.copy(E.start), v.end.copy(E.start)), r.containsPoint(E.start)) : Dt(d) ? (v && (v.start.copy(E.end), v.end.copy(E.end)), r.containsPoint(E.end)) : r.plane.intersectLine(E, i) != null ? (v && (v.start.copy(i), v.end.copy(i)), r.containsPoint(i)) : !1;
  }
  function S(r, t, v) {
    const n = t.a;
    return Dt(r.plane.distanceToPoint(n)) && r.containsPoint(n) ? (v && (v.start.copy(n), v.end.copy(n)), !0) : !1;
  }
  function B(r, t, v) {
    const n = r.degenerateSegment, E = t.a;
    return n.closestPointToPoint(E, !0, i), E.distanceToSquared(i) < _r ? (v && (v.start.copy(E), v.end.copy(E)), !0) : !1;
  }
  function T(r, t, v, n) {
    if (r.isDegenerateIntoSegment)
      if (t.isDegenerateIntoSegment) {
        const E = r.degenerateSegment, _ = t.degenerateSegment, d = s, x = c;
        E.delta(d), _.delta(x);
        const M = i.subVectors(_.start, E.start), b = d.x * x.y - d.y * x.x;
        if (Dt(b))
          return !1;
        const P = (M.x * x.y - M.y * x.x) / b, C = -(d.x * M.y - d.y * M.x) / b;
        if (P < 0 || P > 1 || C < 0 || C > 1)
          return !1;
        const R = E.start.z + d.z * P, z = _.start.z + x.z * C;
        return Dt(R - z) ? (v && (v.start.copy(E.start).addScaledVector(d, P), v.end.copy(E.start).addScaledVector(d, P)), !0) : !1;
      } else return t.isDegenerateIntoPoint ? B(r, t, v) : I(t, r, v, n);
    else {
      if (r.isDegenerateIntoPoint)
        return t.isDegenerateIntoPoint ? t.a.distanceToSquared(r.a) < _r ? (v && (v.start.copy(r.a), v.end.copy(r.a)), !0) : !1 : t.isDegenerateIntoSegment ? B(t, r, v) : S(t, r, v);
      if (t.isDegenerateIntoPoint)
        return S(r, t, v);
      if (t.isDegenerateIntoSegment)
        return I(r, t, v, n);
    }
  }
  return function(t, v = null, n = !1) {
    this.needsUpdate && this.update(), t.isExtendedTriangle ? t.needsUpdate && t.update() : (a.copy(t), a.update(), t = a);
    const E = T(this, t, v, n);
    if (E !== void 0)
      return E;
    const _ = this.plane, d = t.plane;
    let x = d.distanceToPoint(this.a), M = d.distanceToPoint(this.b), b = d.distanceToPoint(this.c);
    Dt(x) && (x = 0), Dt(M) && (M = 0), Dt(b) && (b = 0);
    const P = x * M, C = x * b;
    if (P > 0 && C > 0)
      return !1;
    let R = _.distanceToPoint(t.a), z = _.distanceToPoint(t.b), D = _.distanceToPoint(t.c);
    Dt(R) && (R = 0), Dt(z) && (z = 0), Dt(D) && (D = 0);
    const V = R * z, F = R * D;
    if (V > 0 && F > 0)
      return !1;
    s.copy(_.normal), c.copy(d.normal);
    const X = s.cross(c);
    let L = 0, $ = Math.abs(X.x);
    const k = Math.abs(X.y);
    k > $ && ($ = k, L = 1), Math.abs(X.z) > $ && (L = 2);
    const q = hi[L], Q = this.a[q], O = this.b[q], W = this.c[q], G = t.a[q], Y = t.b[q], j = t.c[q];
    if (A(this, Q, O, W, P, C, x, M, b, p, h))
      return y(this, t, v, n);
    if (A(t, G, Y, j, V, F, R, z, D, f, g))
      return y(this, t, v, n);
    if (p.y < p.x) {
      const gt = p.y;
      p.y = p.x, p.x = gt, w.copy(h.start), h.start.copy(h.end), h.end.copy(w);
    }
    if (f.y < f.x) {
      const gt = f.y;
      f.y = f.x, f.x = gt, w.copy(g.start), g.start.copy(g.end), g.end.copy(w);
    }
    return p.y < f.x || f.y < p.x ? !1 : (v && (f.x > p.x ? v.start.copy(g.start) : v.start.copy(h.start), f.y < p.y ? v.end.copy(g.end) : v.end.copy(h.end)), !0);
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
  return function(l, h = null, g = null) {
    const w = h || g ? i : null;
    if (this.intersectsTriangle(l, w, !0))
      return (h || g) && (h && w.getCenter(h), g && w.getCenter(g)), 0;
    let p = 1 / 0;
    for (let f = 0; f < 3; f++) {
      let y;
      const u = o[f], A = l[u];
      this.closestPointToPoint(A, a), y = A.distanceToSquared(a), y < p && (p = y, h && h.copy(a), g && g.copy(A));
      const I = this[u];
      l.closestPointToPoint(I, a), y = I.distanceToSquared(a), y < p && (p = y, h && h.copy(I), g && g.copy(a));
    }
    for (let f = 0; f < 3; f++) {
      const y = o[f], u = o[(f + 1) % 3];
      i.set(this[y], this[u]);
      for (let A = 0; A < 3; A++) {
        const I = o[A], S = o[(A + 1) % 3];
        s.set(l[I], l[S]), ur(i, s, a, e);
        const B = a.distanceToSquared(e);
        B < p && (p = B, h && h.copy(a), g && g.copy(e));
      }
    }
    return Math.sqrt(p);
  };
})();
class Tt {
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
Tt.prototype.update = /* @__PURE__ */ (function() {
  return function() {
    const e = this.matrix, o = this.min, i = this.max, s = this.points;
    for (let w = 0; w <= 1; w++)
      for (let p = 0; p <= 1; p++)
        for (let f = 0; f <= 1; f++) {
          const y = 1 * w | 2 * p | 4 * f, u = s[y];
          u.x = w ? i.x : o.x, u.y = p ? i.y : o.y, u.z = f ? i.z : o.z, u.applyMatrix4(e);
        }
    const c = this.satBounds, l = this.satAxes, h = s[0];
    for (let w = 0; w < 3; w++) {
      const p = l[w], f = c[w], y = 1 << w, u = s[y];
      p.subVectors(h, u), f.setFromPoints(p, s);
    }
    const g = this.alignedSatBounds;
    g[0].setFromPointsField(s, "x"), g[1].setFromPointsField(s, "y"), g[2].setFromPointsField(s, "z"), this.invMatrix.copy(this.matrix).invert(), this.needsUpdate = !1;
  };
})();
Tt.prototype.intersectsBox = /* @__PURE__ */ (function() {
  const a = /* @__PURE__ */ new jt();
  return function(o) {
    this.needsUpdate && this.update();
    const i = o.min, s = o.max, c = this.satBounds, l = this.satAxes, h = this.alignedSatBounds;
    if (a.min = i.x, a.max = s.x, h[0].isSeparated(a) || (a.min = i.y, a.max = s.y, h[1].isSeparated(a)) || (a.min = i.z, a.max = s.z, h[2].isSeparated(a))) return !1;
    for (let g = 0; g < 3; g++) {
      const w = l[g], p = c[g];
      if (a.setFromBox(w, o), p.isSeparated(a)) return !1;
    }
    return !0;
  };
})();
Tt.prototype.intersectsTriangle = /* @__PURE__ */ (function() {
  const a = /* @__PURE__ */ new Bt(), e = /* @__PURE__ */ new Array(3), o = /* @__PURE__ */ new jt(), i = /* @__PURE__ */ new jt(), s = /* @__PURE__ */ new U();
  return function(l) {
    this.needsUpdate && this.update(), l.isExtendedTriangle ? l.needsUpdate && l.update() : (a.copy(l), a.update(), l = a);
    const h = this.satBounds, g = this.satAxes;
    e[0] = l.a, e[1] = l.b, e[2] = l.c;
    for (let y = 0; y < 3; y++) {
      const u = h[y], A = g[y];
      if (o.setFromPoints(A, e), u.isSeparated(o)) return !1;
    }
    const w = l.satBounds, p = l.satAxes, f = this.points;
    for (let y = 0; y < 3; y++) {
      const u = w[y], A = p[y];
      if (o.setFromPoints(A, f), u.isSeparated(o)) return !1;
    }
    for (let y = 0; y < 3; y++) {
      const u = g[y];
      for (let A = 0; A < 4; A++) {
        const I = p[A];
        if (s.crossVectors(u, I), o.setFromPoints(s, e), i.setFromPoints(s, f), o.isSeparated(i)) return !1;
      }
    }
    return !0;
  };
})();
Tt.prototype.closestPointToPoint = /* @__PURE__ */ (function() {
  return function(e, o) {
    return this.needsUpdate && this.update(), o.copy(e).applyMatrix4(this.invMatrix).clamp(this.min, this.max).applyMatrix4(this.matrix), o;
  };
})();
Tt.prototype.distanceToPoint = (function() {
  const a = new U();
  return function(o) {
    return this.closestPointToPoint(o, a), o.distanceTo(a);
  };
})();
Tt.prototype.distanceToBox = /* @__PURE__ */ (function() {
  const a = ["x", "y", "z"], e = /* @__PURE__ */ new Array(12).fill().map(() => new bt()), o = /* @__PURE__ */ new Array(12).fill().map(() => new bt()), i = /* @__PURE__ */ new U(), s = /* @__PURE__ */ new U();
  return function(l, h = 0, g = null, w = null) {
    if (this.needsUpdate && this.update(), this.intersectsBox(l))
      return (g || w) && (l.getCenter(s), this.closestPointToPoint(s, i), l.clampPoint(i, s), g && g.copy(i), w && w.copy(s)), 0;
    const p = h * h, f = l.min, y = l.max, u = this.points;
    let A = 1 / 0;
    for (let S = 0; S < 8; S++) {
      const B = u[S];
      s.copy(B).clamp(f, y);
      const T = B.distanceToSquared(s);
      if (T < A && (A = T, g && g.copy(B), w && w.copy(s), T < p))
        return Math.sqrt(T);
    }
    let I = 0;
    for (let S = 0; S < 3; S++)
      for (let B = 0; B <= 1; B++)
        for (let T = 0; T <= 1; T++) {
          const r = (S + 1) % 3, t = (S + 2) % 3, v = B << r | T << t, n = 1 << S | B << r | T << t, E = u[v], _ = u[n];
          e[I].set(E, _);
          const x = a[S], M = a[r], b = a[t], P = o[I], C = P.start, R = P.end;
          C[x] = f[x], C[M] = B ? f[M] : y[M], C[b] = T ? f[b] : y[b], R[x] = y[x], R[M] = B ? f[M] : y[M], R[b] = T ? f[b] : y[b], I++;
        }
    for (let S = 0; S <= 1; S++)
      for (let B = 0; B <= 1; B++)
        for (let T = 0; T <= 1; T++) {
          s.x = S ? y.x : f.x, s.y = B ? y.y : f.y, s.z = T ? y.z : f.z, this.closestPointToPoint(s, i);
          const r = s.distanceToSquared(i);
          if (r < A && (A = r, g && g.copy(i), w && w.copy(s), r < p))
            return Math.sqrt(r);
        }
    for (let S = 0; S < 12; S++) {
      const B = e[S];
      for (let T = 0; T < 12; T++) {
        const r = o[T];
        ur(B, r, i, s);
        const t = i.distanceToSquared(s);
        if (t < A && (A = t, g && g.copy(i), w && w.copy(s), t < p))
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
const zt = /* @__PURE__ */ new fi(), Rn = /* @__PURE__ */ new U(), Ce = /* @__PURE__ */ new U();
function pi(a, e, o = {}, i = 0, s = 1 / 0) {
  const c = i * i, l = s * s;
  let h = 1 / 0, g = null;
  if (a.shapecast(
    {
      boundsTraverseOrder: (p) => (Rn.copy(e).clamp(p.min, p.max), Rn.distanceToSquared(e)),
      intersectsBounds: (p, f, y) => y < h && y < l,
      intersectsTriangle: (p, f) => {
        p.closestPointToPoint(e, Rn);
        const y = e.distanceToSquared(Rn);
        return y < h && (Ce.copy(Rn), h = y, g = f), y < c;
      }
    }
  ), h === 1 / 0) return null;
  const w = Math.sqrt(h);
  return o.point ? o.point.copy(Ce) : o.point = Ce.clone(), o.distance = w, o.faceIndex = g, o;
}
const Gn = parseInt(wo) >= 169, yi = parseInt(wo) <= 161, en = /* @__PURE__ */ new U(), rn = /* @__PURE__ */ new U(), on = /* @__PURE__ */ new U(), Xn = /* @__PURE__ */ new Zt(), Wn = /* @__PURE__ */ new Zt(), Yn = /* @__PURE__ */ new Zt(), Sr = /* @__PURE__ */ new U(), Ir = /* @__PURE__ */ new U(), Br = /* @__PURE__ */ new U(), Dn = /* @__PURE__ */ new U();
function gi(a, e, o, i, s, c, l, h) {
  let g;
  if (c === No ? g = a.intersectTriangle(i, o, e, !0, s) : g = a.intersectTriangle(e, o, i, c !== go, s), g === null) return null;
  const w = a.origin.distanceTo(s);
  return w < l || w > h ? null : {
    distance: w,
    point: s.clone()
  };
}
function Pr(a, e, o, i, s, c, l, h, g, w, p) {
  en.fromBufferAttribute(e, c), rn.fromBufferAttribute(e, l), on.fromBufferAttribute(e, h);
  const f = gi(a, en, rn, on, Dn, g, w, p);
  if (f) {
    if (i) {
      Xn.fromBufferAttribute(i, c), Wn.fromBufferAttribute(i, l), Yn.fromBufferAttribute(i, h), f.uv = new Zt();
      const u = It.getInterpolation(Dn, en, rn, on, Xn, Wn, Yn, f.uv);
      Gn || (f.uv = u);
    }
    if (s) {
      Xn.fromBufferAttribute(s, c), Wn.fromBufferAttribute(s, l), Yn.fromBufferAttribute(s, h), f.uv1 = new Zt();
      const u = It.getInterpolation(Dn, en, rn, on, Xn, Wn, Yn, f.uv1);
      Gn || (f.uv1 = u), yi && (f.uv2 = f.uv1);
    }
    if (o) {
      Sr.fromBufferAttribute(o, c), Ir.fromBufferAttribute(o, l), Br.fromBufferAttribute(o, h), f.normal = new U();
      const u = It.getInterpolation(Dn, en, rn, on, Sr, Ir, Br, f.normal);
      f.normal.dot(a.direction) > 0 && f.normal.multiplyScalar(-1), Gn || (f.normal = u);
    }
    const y = {
      a: c,
      b: l,
      c: h,
      normal: new U(),
      materialIndex: 0
    };
    if (It.getNormal(en, rn, on, y.normal), f.face = y, f.faceIndex = c, Gn) {
      const u = new U();
      It.getBarycoord(Dn, en, rn, on, u), f.barycoord = u;
    }
  }
  return f;
}
function Er(a) {
  return a && a.isMaterial ? a.side : a;
}
function Ae(a, e, o, i, s, c, l) {
  const h = i * 3;
  let g = h + 0, w = h + 1, p = h + 2;
  const { index: f, groups: y } = a;
  a.index && (g = f.getX(g), w = f.getX(w), p = f.getX(p));
  const { position: u, normal: A, uv: I, uv1: S } = a.attributes;
  if (Array.isArray(e)) {
    const B = i * 3;
    for (let T = 0, r = y.length; T < r; T++) {
      const { start: t, count: v, materialIndex: n } = y[T];
      if (B >= t && B < t + v) {
        const E = Er(e[n]), _ = Pr(o, u, A, I, S, g, w, p, E, c, l);
        if (_)
          if (_.faceIndex = i, _.face.materialIndex = n, s)
            s.push(_);
          else
            return _;
      }
    }
  } else {
    const B = Er(e), T = Pr(o, u, A, I, S, g, w, p, B, c, l);
    if (T)
      if (T.faceIndex = i, T.face.materialIndex = 0, s)
        s.push(T);
      else
        return T;
  }
  return null;
}
function At(a, e, o, i) {
  const s = a.a, c = a.b, l = a.c;
  let h = e, g = e + 1, w = e + 2;
  o && (h = o.getX(h), g = o.getX(g), w = o.getX(w)), s.x = i.getX(h), s.y = i.getY(h), s.z = i.getZ(h), c.x = i.getX(g), c.y = i.getY(g), c.z = i.getZ(g), l.x = i.getX(w), l.y = i.getY(w), l.z = i.getZ(w);
}
function wi(a, e, o, i, s, c, l, h) {
  const { geometry: g, _indirectBuffer: w } = a;
  for (let p = i, f = i + s; p < f; p++)
    Ae(g, e, o, p, c, l, h);
}
function vi(a, e, o, i, s, c, l) {
  const { geometry: h, _indirectBuffer: g } = a;
  let w = 1 / 0, p = null;
  for (let f = i, y = i + s; f < y; f++) {
    let u;
    u = Ae(h, e, o, f, null, c, l), u && u.distance < w && (p = u, w = u.distance);
  }
  return p;
}
function di(a, e, o, i, s, c, l) {
  const { geometry: h } = o, { index: g } = h, w = h.attributes.position;
  for (let p = a, f = e + a; p < f; p++) {
    let y;
    if (y = p, At(l, y * 3, g, w), l.needsUpdate = !0, i(l, y, s, c))
      return !0;
  }
  return !1;
}
function xi(a, e = null) {
  e && Array.isArray(e) && (e = new Set(e));
  const o = a.geometry, i = o.index ? o.index.array : null, s = o.attributes.position;
  let c, l, h, g, w = 0;
  const p = a._roots;
  for (let y = 0, u = p.length; y < u; y++)
    c = p[y], l = new Uint32Array(c), h = new Uint16Array(c), g = new Float32Array(c), f(0, w), w += c.byteLength;
  function f(y, u, A = !1) {
    const I = y * 2;
    if (yt(I, h)) {
      const S = xt(y, l), B = Mt(I, h);
      let T = 1 / 0, r = 1 / 0, t = 1 / 0, v = -1 / 0, n = -1 / 0, E = -1 / 0;
      for (let _ = 3 * S, d = 3 * (S + B); _ < d; _++) {
        let x = i[_];
        const M = s.getX(x), b = s.getY(x), P = s.getZ(x);
        M < T && (T = M), M > v && (v = M), b < r && (r = b), b > n && (n = b), P < t && (t = P), P > E && (E = P);
      }
      return g[y + 0] !== T || g[y + 1] !== r || g[y + 2] !== t || g[y + 3] !== v || g[y + 4] !== n || g[y + 5] !== E ? (g[y + 0] = T, g[y + 1] = r, g[y + 2] = t, g[y + 3] = v, g[y + 4] = n, g[y + 5] = E, !0) : !1;
    } else {
      const S = vt(y), B = dt(y, l);
      let T = A, r = !1, t = !1;
      if (e) {
        if (!T) {
          const x = S / wt + u / Et, M = B / wt + u / Et;
          r = e.has(x), t = e.has(M), T = !r && !t;
        }
      } else
        r = !0, t = !0;
      const v = T || r, n = T || t;
      let E = !1;
      v && (E = f(S, u, T));
      let _ = !1;
      n && (_ = f(B, u, T));
      const d = E || _;
      if (d)
        for (let x = 0; x < 3; x++) {
          const M = S + x, b = B + x, P = g[M], C = g[M + 3], R = g[b], z = g[b + 3];
          g[y + x] = P < R ? P : R, g[y + x + 3] = C > z ? C : z;
        }
      return d;
    }
  }
}
function Vt(a, e, o, i, s) {
  let c, l, h, g, w, p;
  const f = 1 / o.direction.x, y = 1 / o.direction.y, u = 1 / o.direction.z, A = o.origin.x, I = o.origin.y, S = o.origin.z;
  let B = e[a], T = e[a + 3], r = e[a + 1], t = e[a + 3 + 1], v = e[a + 2], n = e[a + 3 + 2];
  return f >= 0 ? (c = (B - A) * f, l = (T - A) * f) : (c = (T - A) * f, l = (B - A) * f), y >= 0 ? (h = (r - I) * y, g = (t - I) * y) : (h = (t - I) * y, g = (r - I) * y), c > g || h > l || ((h > c || isNaN(c)) && (c = h), (g < l || isNaN(l)) && (l = g), u >= 0 ? (w = (v - S) * u, p = (n - S) * u) : (w = (n - S) * u, p = (v - S) * u), c > p || w > l) ? !1 : ((w > c || c !== c) && (c = w), (p < l || l !== l) && (l = p), c <= s && l >= i);
}
function Ai(a, e, o, i, s, c, l, h) {
  const { geometry: g, _indirectBuffer: w } = a;
  for (let p = i, f = i + s; p < f; p++) {
    let y = w ? w[p] : p;
    Ae(g, e, o, y, c, l, h);
  }
}
function bi(a, e, o, i, s, c, l) {
  const { geometry: h, _indirectBuffer: g } = a;
  let w = 1 / 0, p = null;
  for (let f = i, y = i + s; f < y; f++) {
    let u;
    u = Ae(h, e, o, g ? g[f] : f, null, c, l), u && u.distance < w && (p = u, w = u.distance);
  }
  return p;
}
function Mi(a, e, o, i, s, c, l) {
  const { geometry: h } = o, { index: g } = h, w = h.attributes.position;
  for (let p = a, f = e + a; p < f; p++) {
    let y;
    if (y = o.resolveTriangleIndex(p), At(l, y * 3, g, w), l.needsUpdate = !0, i(l, y, s, c))
      return !0;
  }
  return !1;
}
function Ti(a, e, o, i, s, c, l) {
  rt.setBuffer(a._roots[e]), Vt(0, rt.float32Array, i, c, l) && Je(0, a, o, i, s, c, l), rt.clearBuffer();
}
function Je(a, e, o, i, s, c, l) {
  const { float32Array: h, uint16Array: g, uint32Array: w } = rt, p = a * 2;
  if (yt(p, g)) {
    const y = xt(a, w), u = Mt(p, g);
    wi(e, o, i, y, u, s, c, l);
  } else {
    const y = vt(a);
    Vt(y, h, i, c, l) && Je(y, e, o, i, s, c, l);
    const u = dt(a, w);
    Vt(u, h, i, c, l) && Je(u, e, o, i, s, c, l);
  }
}
const _i = ["x", "y", "z"];
function Si(a, e, o, i, s, c) {
  rt.setBuffer(a._roots[e]);
  let l = null;
  return Vt(0, rt.float32Array, i, s, c) && (l = me(0, a, o, i, s, c)), rt.clearBuffer(), l;
}
function me(a, e, o, i, s, c) {
  const { float32Array: l, uint16Array: h, uint32Array: g } = rt;
  let w = a * 2;
  if (yt(w, h)) {
    const f = xt(a, g), y = Mt(w, h);
    return vi(e, o, i, f, y, s, c);
  } else {
    const f = sr(a, g), y = _i[f], A = i.direction[y] >= 0;
    let I, S;
    A ? (I = vt(a), S = dt(a, g)) : (I = dt(a, g), S = vt(a));
    const T = Vt(I, l, i, s, c) ? me(I, e, o, i, s, c) : null;
    if (T) {
      const v = T.point[y];
      if (A ? v <= l[S + f] : (
        // min bounding data
        v >= l[S + f + 3]
      ))
        return T;
    }
    const t = Vt(S, l, i, s, c) ? me(S, e, o, i, s, c) : null;
    return T && t ? T.distance <= t.distance ? T : t : T || t || null;
  }
}
const Zn = /* @__PURE__ */ new qt(), xn = /* @__PURE__ */ new Bt(), An = /* @__PURE__ */ new Bt(), zn = /* @__PURE__ */ new Ct(), Cr = /* @__PURE__ */ new Tt(), jn = /* @__PURE__ */ new Tt();
function Ii(a, e, o, i) {
  rt.setBuffer(a._roots[e]);
  const s = tr(0, a, o, i);
  return rt.clearBuffer(), s;
}
function tr(a, e, o, i, s = null) {
  const { float32Array: c, uint16Array: l, uint32Array: h } = rt;
  let g = a * 2;
  if (s === null && (o.boundingBox || o.computeBoundingBox(), Cr.set(o.boundingBox.min, o.boundingBox.max, i), s = Cr), yt(g, l)) {
    const p = e.geometry, f = p.index, y = p.attributes.position, u = o.index, A = o.attributes.position, I = xt(a, h), S = Mt(g, l);
    if (zn.copy(i).invert(), o.boundsTree)
      return ft(a, c, jn), jn.matrix.copy(zn), jn.needsUpdate = !0, o.boundsTree.shapecast({
        intersectsBounds: (T) => jn.intersectsBox(T),
        intersectsTriangle: (T) => {
          T.a.applyMatrix4(i), T.b.applyMatrix4(i), T.c.applyMatrix4(i), T.needsUpdate = !0;
          for (let r = I * 3, t = (S + I) * 3; r < t; r += 3)
            if (At(An, r, f, y), An.needsUpdate = !0, T.intersectsTriangle(An))
              return !0;
          return !1;
        }
      });
    {
      const B = xe(o);
      for (let T = I * 3, r = (S + I) * 3; T < r; T += 3) {
        At(xn, T, f, y), xn.a.applyMatrix4(zn), xn.b.applyMatrix4(zn), xn.c.applyMatrix4(zn), xn.needsUpdate = !0;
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
const Qn = /* @__PURE__ */ new Ct(), Re = /* @__PURE__ */ new Tt(), Vn = /* @__PURE__ */ new Tt(), Bi = /* @__PURE__ */ new U(), Pi = /* @__PURE__ */ new U(), Ei = /* @__PURE__ */ new U(), Ci = /* @__PURE__ */ new U();
function Ri(a, e, o, i = {}, s = {}, c = 0, l = 1 / 0) {
  e.boundingBox || e.computeBoundingBox(), Re.set(e.boundingBox.min, e.boundingBox.max, o), Re.needsUpdate = !0;
  const h = a.geometry, g = h.attributes.position, w = h.index, p = e.attributes.position, f = e.index, y = zt.getPrimitive(), u = zt.getPrimitive();
  let A = Bi, I = Pi, S = null, B = null;
  s && (S = Ei, B = Ci);
  let T = 1 / 0, r = null, t = null;
  return Qn.copy(o).invert(), Vn.matrix.copy(Qn), a.shapecast(
    {
      boundsTraverseOrder: (v) => Re.distanceToBox(v),
      intersectsBounds: (v, n, E) => E < T && E < l ? (n && (Vn.min.copy(v.min), Vn.max.copy(v.max), Vn.needsUpdate = !0), !0) : !1,
      intersectsRange: (v, n) => {
        if (e.boundsTree)
          return e.boundsTree.shapecast({
            boundsTraverseOrder: (_) => Vn.distanceToBox(_),
            intersectsBounds: (_, d, x) => x < T && x < l,
            intersectsRange: (_, d) => {
              for (let x = _, M = _ + d; x < M; x++) {
                At(u, 3 * x, f, p), u.a.applyMatrix4(o), u.b.applyMatrix4(o), u.c.applyMatrix4(o), u.needsUpdate = !0;
                for (let b = v, P = v + n; b < P; b++) {
                  At(y, 3 * b, w, g), y.needsUpdate = !0;
                  const C = y.distanceToTriangle(u, A, S);
                  if (C < T && (I.copy(A), B && B.copy(S), T = C, r = b, t = x), C < c)
                    return !0;
                }
              }
            }
          });
        {
          const E = xe(e);
          for (let _ = 0, d = E; _ < d; _++) {
            At(u, 3 * _, f, p), u.a.applyMatrix4(o), u.b.applyMatrix4(o), u.c.applyMatrix4(o), u.needsUpdate = !0;
            for (let x = v, M = v + n; x < M; x++) {
              At(y, 3 * x, w, g), y.needsUpdate = !0;
              const b = y.distanceToTriangle(u, A, S);
              if (b < T && (I.copy(A), B && B.copy(S), T = b, r = x, t = _), b < c)
                return !0;
            }
          }
        }
      }
    }
  ), zt.releasePrimitive(y), zt.releasePrimitive(u), T === 1 / 0 ? null : (i.point ? i.point.copy(I) : i.point = I.clone(), i.distance = T, i.faceIndex = r, s && (s.point ? s.point.copy(B) : s.point = B.clone(), s.point.applyMatrix4(Qn), I.applyMatrix4(Qn), s.distance = I.sub(s.point).length(), s.faceIndex = t), i);
}
function Di(a, e = null) {
  e && Array.isArray(e) && (e = new Set(e));
  const o = a.geometry, i = o.index ? o.index.array : null, s = o.attributes.position;
  let c, l, h, g, w = 0;
  const p = a._roots;
  for (let y = 0, u = p.length; y < u; y++)
    c = p[y], l = new Uint32Array(c), h = new Uint16Array(c), g = new Float32Array(c), f(0, w), w += c.byteLength;
  function f(y, u, A = !1) {
    const I = y * 2;
    if (yt(I, h)) {
      const S = xt(y, l), B = Mt(I, h);
      let T = 1 / 0, r = 1 / 0, t = 1 / 0, v = -1 / 0, n = -1 / 0, E = -1 / 0;
      for (let _ = S, d = S + B; _ < d; _++) {
        const x = 3 * a.resolveTriangleIndex(_);
        for (let M = 0; M < 3; M++) {
          let b = x + M;
          b = i ? i[b] : b;
          const P = s.getX(b), C = s.getY(b), R = s.getZ(b);
          P < T && (T = P), P > v && (v = P), C < r && (r = C), C > n && (n = C), R < t && (t = R), R > E && (E = R);
        }
      }
      return g[y + 0] !== T || g[y + 1] !== r || g[y + 2] !== t || g[y + 3] !== v || g[y + 4] !== n || g[y + 5] !== E ? (g[y + 0] = T, g[y + 1] = r, g[y + 2] = t, g[y + 3] = v, g[y + 4] = n, g[y + 5] = E, !0) : !1;
    } else {
      const S = vt(y), B = dt(y, l);
      let T = A, r = !1, t = !1;
      if (e) {
        if (!T) {
          const x = S / wt + u / Et, M = B / wt + u / Et;
          r = e.has(x), t = e.has(M), T = !r && !t;
        }
      } else
        r = !0, t = !0;
      const v = T || r, n = T || t;
      let E = !1;
      v && (E = f(S, u, T));
      let _ = !1;
      n && (_ = f(B, u, T));
      const d = E || _;
      if (d)
        for (let x = 0; x < 3; x++) {
          const M = S + x, b = B + x, P = g[M], C = g[M + 3], R = g[b], z = g[b + 3];
          g[y + x] = P < R ? P : R, g[y + x + 3] = C > z ? C : z;
        }
      return d;
    }
  }
}
function zi(a, e, o, i, s, c, l) {
  rt.setBuffer(a._roots[e]), Vt(0, rt.float32Array, i, c, l) && nr(0, a, o, i, s, c, l), rt.clearBuffer();
}
function nr(a, e, o, i, s, c, l) {
  const { float32Array: h, uint16Array: g, uint32Array: w } = rt, p = a * 2;
  if (yt(p, g)) {
    const y = xt(a, w), u = Mt(p, g);
    Ai(e, o, i, y, u, s, c, l);
  } else {
    const y = vt(a);
    Vt(y, h, i, c, l) && nr(y, e, o, i, s, c, l);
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
  const { float32Array: l, uint16Array: h, uint32Array: g } = rt;
  let w = a * 2;
  if (yt(w, h)) {
    const f = xt(a, g), y = Mt(w, h);
    return bi(e, o, i, f, y, s, c);
  } else {
    const f = sr(a, g), y = Vi[f], A = i.direction[y] >= 0;
    let I, S;
    A ? (I = vt(a), S = dt(a, g)) : (I = dt(a, g), S = vt(a));
    const T = Vt(I, l, i, s, c) ? er(I, e, o, i, s, c) : null;
    if (T) {
      const v = T.point[y];
      if (A ? v <= l[S + f] : (
        // min bounding data
        v >= l[S + f + 3]
      ))
        return T;
    }
    const t = Vt(S, l, i, s, c) ? er(S, e, o, i, s, c) : null;
    return T && t ? T.distance <= t.distance ? T : t : T || t || null;
  }
}
const Kn = /* @__PURE__ */ new qt(), bn = /* @__PURE__ */ new Bt(), Mn = /* @__PURE__ */ new Bt(), Fn = /* @__PURE__ */ new Ct(), Rr = /* @__PURE__ */ new Tt(), Jn = /* @__PURE__ */ new Tt();
function Ni(a, e, o, i) {
  rt.setBuffer(a._roots[e]);
  const s = rr(0, a, o, i);
  return rt.clearBuffer(), s;
}
function rr(a, e, o, i, s = null) {
  const { float32Array: c, uint16Array: l, uint32Array: h } = rt;
  let g = a * 2;
  if (s === null && (o.boundingBox || o.computeBoundingBox(), Rr.set(o.boundingBox.min, o.boundingBox.max, i), s = Rr), yt(g, l)) {
    const p = e.geometry, f = p.index, y = p.attributes.position, u = o.index, A = o.attributes.position, I = xt(a, h), S = Mt(g, l);
    if (Fn.copy(i).invert(), o.boundsTree)
      return ft(a, c, Jn), Jn.matrix.copy(Fn), Jn.needsUpdate = !0, o.boundsTree.shapecast({
        intersectsBounds: (T) => Jn.intersectsBox(T),
        intersectsTriangle: (T) => {
          T.a.applyMatrix4(i), T.b.applyMatrix4(i), T.c.applyMatrix4(i), T.needsUpdate = !0;
          for (let r = I, t = S + I; r < t; r++)
            if (At(Mn, 3 * e.resolveTriangleIndex(r), f, y), Mn.needsUpdate = !0, T.intersectsTriangle(Mn))
              return !0;
          return !1;
        }
      });
    {
      const B = xe(o);
      for (let T = I, r = S + I; T < r; T++) {
        const t = e.resolveTriangleIndex(T);
        At(bn, 3 * t, f, y), bn.a.applyMatrix4(Fn), bn.b.applyMatrix4(Fn), bn.c.applyMatrix4(Fn), bn.needsUpdate = !0;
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
const mn = /* @__PURE__ */ new Ct(), De = /* @__PURE__ */ new Tt(), Nn = /* @__PURE__ */ new Tt(), Ui = /* @__PURE__ */ new U(), Li = /* @__PURE__ */ new U(), Oi = /* @__PURE__ */ new U(), $i = /* @__PURE__ */ new U();
function ki(a, e, o, i = {}, s = {}, c = 0, l = 1 / 0) {
  e.boundingBox || e.computeBoundingBox(), De.set(e.boundingBox.min, e.boundingBox.max, o), De.needsUpdate = !0;
  const h = a.geometry, g = h.attributes.position, w = h.index, p = e.attributes.position, f = e.index, y = zt.getPrimitive(), u = zt.getPrimitive();
  let A = Ui, I = Li, S = null, B = null;
  s && (S = Oi, B = $i);
  let T = 1 / 0, r = null, t = null;
  return mn.copy(o).invert(), Nn.matrix.copy(mn), a.shapecast(
    {
      boundsTraverseOrder: (v) => De.distanceToBox(v),
      intersectsBounds: (v, n, E) => E < T && E < l ? (n && (Nn.min.copy(v.min), Nn.max.copy(v.max), Nn.needsUpdate = !0), !0) : !1,
      intersectsRange: (v, n) => {
        if (e.boundsTree) {
          const E = e.boundsTree;
          return E.shapecast({
            boundsTraverseOrder: (_) => Nn.distanceToBox(_),
            intersectsBounds: (_, d, x) => x < T && x < l,
            intersectsRange: (_, d) => {
              for (let x = _, M = _ + d; x < M; x++) {
                const b = E.resolveTriangleIndex(x);
                At(u, 3 * b, f, p), u.a.applyMatrix4(o), u.b.applyMatrix4(o), u.c.applyMatrix4(o), u.needsUpdate = !0;
                for (let P = v, C = v + n; P < C; P++) {
                  const R = a.resolveTriangleIndex(P);
                  At(y, 3 * R, w, g), y.needsUpdate = !0;
                  const z = y.distanceToTriangle(u, A, S);
                  if (z < T && (I.copy(A), B && B.copy(S), T = z, r = P, t = x), z < c)
                    return !0;
                }
              }
            }
          });
        } else {
          const E = xe(e);
          for (let _ = 0, d = E; _ < d; _++) {
            At(u, 3 * _, f, p), u.a.applyMatrix4(o), u.b.applyMatrix4(o), u.c.applyMatrix4(o), u.needsUpdate = !0;
            for (let x = v, M = v + n; x < M; x++) {
              const b = a.resolveTriangleIndex(x);
              At(y, 3 * b, w, g), y.needsUpdate = !0;
              const P = y.distanceToTriangle(u, A, S);
              if (P < T && (I.copy(A), B && B.copy(S), T = P, r = x, t = _), P < c)
                return !0;
            }
          }
        }
      }
    }
  ), zt.releasePrimitive(y), zt.releasePrimitive(u), T === 1 / 0 ? null : (i.point ? i.point.copy(I) : i.point = I.clone(), i.distance = T, i.faceIndex = r, s && (s.point ? s.point.copy(B) : s.point = B.clone(), s.point.applyMatrix4(mn), I.applyMatrix4(mn), s.distance = I.sub(s.point).length(), s.faceIndex = t), i);
}
function Dr(a, e, o) {
  return a === null ? null : (a.point.applyMatrix4(e.matrixWorld), a.distance = a.point.distanceTo(o.ray.origin), a.object = e, a);
}
const te = /* @__PURE__ */ new Tt(), ne = /* @__PURE__ */ new or(), zr = /* @__PURE__ */ new U(), Vr = /* @__PURE__ */ new Ct(), Fr = /* @__PURE__ */ new U(), ze = ["getX", "getY", "getZ"];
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
    return o.cloneBuffers ? (h.roots = s.map((g) => g.slice()), h.index = l ? l.array.slice() : null, h.indirectBuffer = c ? c.slice() : null) : (h.roots = s, h.index = l ? l.array : null, h.indirectBuffer = c), h;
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
    ), g(c));
    const h = new ge(o, { ...i, [ir]: !0 });
    if (h._roots = c, h._indirectBuffer = l || null, i.setIndex) {
      const w = o.getIndex();
      if (w === null) {
        const p = new pe(e.index, 1, !1);
        o.setIndex(p);
      } else w.array !== s && (w.array.set(s), w.needsUpdate = !0);
    }
    return h;
    function g(w) {
      for (let p = 0; p < w.length; p++) {
        const f = w[p], y = new Uint32Array(f), u = new Uint16Array(f);
        for (let A = 0, I = f.byteLength / Et; A < I; A++) {
          const S = wt * A, B = 2 * S;
          yt(B, u) || (y[S + 6] = y[S + 6] / wt - A);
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
    let p = w + 0, f = w + 1, y = w + 2;
    h && (p = h[p], f = h[f], y = h[y]);
    for (let u = 0; u < 3; u++) {
      const A = l[ze[u]](p), I = l[ze[u]](f), S = l[ze[u]](y);
      let B = A;
      I < B && (B = I), S < B && (B = S);
      let T = A;
      I > T && (T = I), S > T && (T = S), o[i + u] = B, o[i + u + 3] = T;
    }
    return o;
  }
  // precomputes the bounding box for each triangle; required for quickly calculating tree splits.
  // result is an array of size count * 6 where triangle i maps to a
  // [x_center, x_delta, y_center, y_delta, z_center, z_delta] tuple starting at index (i - offset) * 6,
  // representing the center and half-extent in each dimension of triangle i
  computePrimitiveBounds(e, o, i) {
    const s = this.geometry, c = this._indirectBuffer, l = s.attributes.position, h = s.index ? s.index.array : null, g = l.normalized;
    if (e < 0 || o + e - i.offset > i.length / 6)
      throw new Error("MeshBVH: compute triangle bounds range is invalid.");
    const w = l.array, p = l.offset || 0;
    let f = 3;
    l.isInterleavedBufferAttribute && (f = l.data.stride);
    const y = ["getX", "getY", "getZ"], u = i.offset;
    for (let A = e, I = e + o; A < I; A++) {
      const B = (c ? c[A] : A) * 3, T = (A - u) * 6;
      let r = B + 0, t = B + 1, v = B + 2;
      h && (r = h[r], t = h[t], v = h[v]), g || (r = r * f + p, t = t * f + p, v = v * f + p);
      for (let n = 0; n < 3; n++) {
        let E, _, d;
        g ? (E = l[y[n]](r), _ = l[y[n]](t), d = l[y[n]](v)) : (E = w[r + n], _ = w[t + n], d = w[v + n]);
        let x = E;
        _ < x && (x = _), d < x && (x = d);
        let M = E;
        _ > M && (M = _), d > M && (M = d);
        const b = (M - x) / 2, P = n * 2;
        i[T + P + 0] = x + b, i[T + P + 1] = b + (Math.abs(x) + b) * le;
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
      let g = this.raycastFirst(ne, s, l, h);
      g = Dr(g, e, o), g && i.push(g);
    } else {
      const g = this.raycast(ne, s, l, h);
      for (let w = 0, p = g.length; w < p; w++) {
        const f = Dr(g[w], e, o);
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
    return (this.indirect ? Di : xi)(this, e);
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
    const c = this._roots, l = [], h = this.indirect ? zi : Ti;
    for (let g = 0, w = c.length; g < w; g++)
      h(this, g, o, e, l, i, s);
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
    for (let g = 0, w = c.length; g < w; g++) {
      const p = h(this, g, o, e, i, s);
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
    const l = zt.getPrimitive(), h = this.geometry.index, g = this.geometry.attributes.position, w = zt.getPrimitive(), p = e.geometry.index, f = e.geometry.attributes.position;
    if (c) {
      if (!(e instanceof ge))
        throw new Error('MeshBVH: "intersectsTriangles" callback can only be used with another MeshBVH.');
      const y = (u, A, I, S, B, T, r, t) => {
        for (let v = I, n = I + S; v < n; v++) {
          const E = e.resolveTriangleIndex(v);
          At(w, E * 3, p, f), w.a.applyMatrix4(o), w.b.applyMatrix4(o), w.c.applyMatrix4(o), w.needsUpdate = !0;
          for (let _ = u, d = u + A; _ < d; _++) {
            const x = this.resolveTriangleIndex(_);
            if (At(l, x * 3, h, g), l.needsUpdate = !0, c(l, w, x, E, B, T, r, t))
              return !0;
          }
        }
        return !1;
      };
      if (s) {
        const u = s;
        s = function(A, I, S, B, T, r, t, v) {
          return u(A, I, S, B, T, r, t, v) ? !0 : y(A, I, S, B, T, r, t, v);
        };
      } else
        s = y;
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
    return (this.indirect ? ki : Ri)(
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
function To() {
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
    const g = a[h];
    for (let w = 0; w < e.length; w++) {
      const p = e[w];
      if (!(p.start > g.end)) {
        if (g.end < p.start || p.end < g.start)
          continue;
        if (g.start <= p.start && g.end >= p.end)
          c(p.end, g.end) || a.splice(h + 1, 0, {
            start: p.end,
            end: g.end,
            index: g.index
          }), g.end = p.start, p.start = 0, p.end = 0;
        else if (g.start >= p.start && g.end <= p.end)
          c(g.end, p.end) || e.splice(w + 1, 0, {
            start: g.end,
            end: p.end,
            index: p.index
          }), p.end = g.start, g.start = 0, g.end = 0;
        else if (g.start <= p.start && g.end <= p.end) {
          const f = g.end;
          g.end = p.start, p.start = f;
        } else if (g.start >= p.start && g.end >= p.end) {
          const f = p.end;
          p.end = g.start, g.start = f;
        } else
          throw new Error();
      }
      if (o.has(g.index) || o.set(g.index, []), o.has(p.index) || o.set(p.index, []), o.get(g.index).push(p.index), o.get(p.index).push(g.index), l(p) && (e.splice(w, 1), w--), l(g)) {
        a.splice(h, 1), h--;
        break;
      }
    }
  }
  s(a), s(e);
  function s(h) {
    for (let g = 0; g < h.length; g++)
      l(h[g]) && (h.splice(g, 1), g--);
  }
  function c(h, g) {
    return Math.abs(g - h) < i;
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
    for (let g = 0, w = o.length; g < w; g++) {
      const p = o[g];
      if (l(p, e) && l(p, i))
        continue;
      const f = h(p, e), y = h(p, i), u = Math.min(f, y);
      u < s && (s = u, c = p);
    }
    return c;
    function l(g, w) {
      const p = g.origin.distanceTo(w.origin) > Or;
      return g.direction.angleTo(w.direction) > $r || p;
    }
    function h(g, w) {
      const p = g.origin.distanceTo(w.origin), f = g.direction.angleTo(w.direction);
      return p / Or + f / $r;
    }
  }
}
const Ve = new U(), Fe = new U(), ee = new or();
function ns(a, e, o) {
  const i = a.attributes, s = a.index, c = i.position, l = /* @__PURE__ */ new Map(), h = /* @__PURE__ */ new Map(), g = Array.from(e), w = new ts();
  for (let p = 0, f = g.length; p < f; p++) {
    const y = g[p], u = Ki(y), A = Ji(y);
    let I = 3 * u + A, S = 3 * u + (A + 1) % 3;
    s && (I = s.getX(I), S = s.getX(S)), Ve.fromBufferAttribute(c, I), Fe.fromBufferAttribute(c, S), Wi(Ve, Fe, ee);
    let B, T = w.findClosestRay(ee);
    T === null && (T = ee.clone(), w.addRay(T)), h.has(T) || h.set(T, {
      forward: [],
      reverse: [],
      ray: T
    }), B = h.get(T);
    let r = Lr(T, Ve), t = Lr(T, Fe);
    r > t && ([r, t] = [t, r]), ee.direction.dot(T.direction) < 0 ? B.reverse.push({ start: r, end: t, index: y }) : B.forward.push({ start: r, end: t, index: y });
  }
  return h.forEach(({ forward: p, reverse: f }, y) => {
    mi(p, f, l, o), p.length === 0 && f.length === 0 && h.delete(y);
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
    const { useAllAttributes: o, useDrawRange: i, matchDisjointEdges: s, degenerateEpsilon: c } = this, l = o ? r : T, h = /* @__PURE__ */ new Map(), { attributes: g } = e, w = o ? Object.keys(g) : null, p = e.index, f = g.position;
    let y = hr(e);
    const u = y;
    let A = 0;
    i && (A = e.drawRange.start, e.drawRange.count !== 1 / 0 && (y = ~~(e.drawRange.count / 3)));
    let I = this.data;
    (!I || I.length < 3 * u) && (I = new Int32Array(3 * u)), I.fill(-1);
    let S = 0, B = /* @__PURE__ */ new Set();
    for (let t = A, v = y * 3 + A; t < v; t += 3) {
      const n = t;
      for (let E = 0; E < 3; E++) {
        let _ = n + E;
        p && (_ = p.getX(_)), Ue[E] = l(_);
      }
      for (let E = 0; E < 3; E++) {
        const _ = (E + 1) % 3, d = Ue[E], x = Ue[_], M = `${x}_${d}`;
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
        n.forEach(({ index: _ }) => B.add(_)), E.forEach(({ index: _ }) => B.add(_));
      }), this.unmatchedDisjointEdges = t, this.disjointConnections = v, S = y * 3 - B.size;
    }
    this.matchedEdges = S, this.unmatchedEdges = B.size, this.data = I;
    function T(t) {
      return Ne.fromBufferAttribute(f, t), Nr(Ne);
    }
    function r(t) {
      let v = "";
      for (let n = 0, E = w.length; n < E; n++) {
        const _ = g[w[n]];
        let d;
        switch (_.itemSize) {
          case 1:
            d = Ht(_.getX(t));
            break;
          case 2:
            d = Gi(es.fromBufferAttribute(_, t));
            break;
          case 3:
            d = Nr(Ne.fromBufferAttribute(_, t));
            break;
          case 4:
            d = Xi(rs.fromBufferAttribute(_, t));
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
    const e = this.geometry, o = e.attributes, i = To(), s = e.index, c = e.attributes.position, l = s ? `${s.uuid}_${s.count}_${s.version}` : "-1_-1_-1", h = `${c.uuid}_${c.count}_${c.version}`, g = `${e.uuid}_${l}_${h}`;
    if (this._hash === g)
      return;
    if (this._hash = g, i)
      for (const y in o) {
        const u = o[y];
        if (u.isInterleavedBufferAttribute)
          throw new Error("Brush: InterleavedBufferAttributes are not supported.");
        u.array = Yi(u.array);
      }
    e.boundsTree = new ge(e, { targetLeafSize: 3, indirect: !0, useSharedArrayBuffer: i }), e.halfEdges || (e.halfEdges = new os()), e.halfEdges.updateFrom(e);
    const w = hr(e);
    (!e.groupIndices || e.groupIndices.length !== w) && (e.groupIndices = new Uint16Array(w));
    const p = e.groupIndices, f = e.groups;
    for (let y = 0, u = f.length; y < u; y++) {
      const { start: A, count: I } = f[y];
      for (let S = A / 3, B = (A + I) / 3; S < B; S++)
        p[S] = y;
    }
  }
  disposeCacheData() {
    const { geometry: e } = this;
    e.halfEdges = null, e.boundsTree = null, e.groupIndices = null;
  }
}
var is = Object.getOwnPropertyNames, Rt = (a, e) => function() {
  return e || (0, a[is(a)[0]])((e = { exports: {} }).exports, e), e.exports;
}, be = Rt({
  "node_modules/binary-search-bounds/search-bounds.js"(a, e) {
    function o(g, w, p, f, y) {
      for (var u = y + 1; f <= y; ) {
        var A = f + y >>> 1, I = g[A], S = p !== void 0 ? p(I, w) : I - w;
        S >= 0 ? (u = A, y = A - 1) : f = A + 1;
      }
      return u;
    }
    function i(g, w, p, f, y) {
      for (var u = y + 1; f <= y; ) {
        var A = f + y >>> 1, I = g[A], S = p !== void 0 ? p(I, w) : I - w;
        S > 0 ? (u = A, y = A - 1) : f = A + 1;
      }
      return u;
    }
    function s(g, w, p, f, y) {
      for (var u = f - 1; f <= y; ) {
        var A = f + y >>> 1, I = g[A], S = p !== void 0 ? p(I, w) : I - w;
        S < 0 ? (u = A, f = A + 1) : y = A - 1;
      }
      return u;
    }
    function c(g, w, p, f, y) {
      for (var u = f - 1; f <= y; ) {
        var A = f + y >>> 1, I = g[A], S = p !== void 0 ? p(I, w) : I - w;
        S <= 0 ? (u = A, f = A + 1) : y = A - 1;
      }
      return u;
    }
    function l(g, w, p, f, y) {
      for (; f <= y; ) {
        var u = f + y >>> 1, A = g[u], I = p !== void 0 ? p(A, w) : A - w;
        if (I === 0)
          return u;
        I <= 0 ? f = u + 1 : y = u - 1;
      }
      return -1;
    }
    function h(g, w, p, f, y, u) {
      return typeof p == "function" ? u(g, w, p, f === void 0 ? 0 : f | 0, y === void 0 ? g.length - 1 : y | 0) : u(g, w, void 0, p === void 0 ? 0 : p | 0, f === void 0 ? g.length - 1 : f | 0);
    }
    e.exports = {
      ge: function(g, w, p, f, y) {
        return h(g, w, p, f, y, o);
      },
      gt: function(g, w, p, f, y) {
        return h(g, w, p, f, y, i);
      },
      lt: function(g, w, p, f, y) {
        return h(g, w, p, f, y, s);
      },
      le: function(g, w, p, f, y) {
        return h(g, w, p, f, y, c);
      },
      eq: function(g, w, p, f, y) {
        return h(g, w, p, f, y, l);
      }
    };
  }
}), fr = Rt({
  "node_modules/two-product/two-product.js"(a, e) {
    e.exports = i;
    var o = +(Math.pow(2, 27) + 1);
    function i(s, c, l) {
      var h = s * c, g = o * s, w = g - s, p = g - w, f = s - p, y = o * c, u = y - c, A = y - u, I = c - A, S = h - p * A, B = S - f * A, T = B - p * I, r = f * I - T;
      return l ? (l[0] = r, l[1] = h, l) : [r, h];
    }
  }
}), _o = Rt({
  "node_modules/robust-sum/robust-sum.js"(a, e) {
    e.exports = i;
    function o(s, c) {
      var l = s + c, h = l - s, g = l - h, w = c - h, p = s - g, f = p + w;
      return f ? [f, l] : [l];
    }
    function i(s, c) {
      var l = s.length | 0, h = c.length | 0;
      if (l === 1 && h === 1)
        return o(s[0], c[0]);
      var g = l + h, w = new Array(g), p = 0, f = 0, y = 0, u = Math.abs, A = s[f], I = u(A), S = c[y], B = u(S), T, r;
      I < B ? (r = A, f += 1, f < l && (A = s[f], I = u(A))) : (r = S, y += 1, y < h && (S = c[y], B = u(S))), f < l && I < B || y >= h ? (T = A, f += 1, f < l && (A = s[f], I = u(A))) : (T = S, y += 1, y < h && (S = c[y], B = u(S)));
      for (var t = T + r, v = t - T, n = r - v, E = n, _ = t, d, x, M, b, P; f < l && y < h; )
        I < B ? (T = A, f += 1, f < l && (A = s[f], I = u(A))) : (T = S, y += 1, y < h && (S = c[y], B = u(S))), r = E, t = T + r, v = t - T, n = r - v, n && (w[p++] = n), d = _ + t, x = d - _, M = d - x, b = t - x, P = _ - M, E = P + b, _ = d;
      for (; f < l; )
        T = A, r = E, t = T + r, v = t - T, n = r - v, n && (w[p++] = n), d = _ + t, x = d - _, M = d - x, b = t - x, P = _ - M, E = P + b, _ = d, f += 1, f < l && (A = s[f]);
      for (; y < h; )
        T = S, r = E, t = T + r, v = t - T, n = r - v, n && (w[p++] = n), d = _ + t, x = d - _, M = d - x, b = t - x, P = _ - M, E = P + b, _ = d, y += 1, y < h && (S = c[y]);
      return E && (w[p++] = E), _ && (w[p++] = _), p || (w[p++] = 0), w.length = p, w;
    }
  }
}), ss = Rt({
  "node_modules/two-sum/two-sum.js"(a, e) {
    e.exports = o;
    function o(i, s, c) {
      var l = i + s, h = l - i, g = l - h, w = s - h, p = i - g;
      return c ? (c[0] = p + w, c[1] = l, c) : [p + w, l];
    }
  }
}), So = Rt({
  "node_modules/robust-scale/robust-scale.js"(a, e) {
    var o = fr(), i = ss();
    e.exports = s;
    function s(c, l) {
      var h = c.length;
      if (h === 1) {
        var g = o(c[0], l);
        return g[0] ? g : [g[1]];
      }
      var w = new Array(2 * h), p = [0.1, 0.1], f = [0.1, 0.1], y = 0;
      o(c[0], l, p), p[0] && (w[y++] = p[0]);
      for (var u = 1; u < h; ++u) {
        o(c[u], l, f);
        var A = p[1];
        i(A, f[0], p), p[0] && (w[y++] = p[0]);
        var I = f[1], S = p[1], B = I + S, T = B - I, r = S - T;
        p[1] = B, r && (w[y++] = r);
      }
      return p[1] && (w[y++] = p[1]), y === 0 && (w[y++] = 0), w.length = y, w;
    }
  }
}), Io = Rt({
  "node_modules/robust-subtract/robust-diff.js"(a, e) {
    e.exports = i;
    function o(s, c) {
      var l = s + c, h = l - s, g = l - h, w = c - h, p = s - g, f = p + w;
      return f ? [f, l] : [l];
    }
    function i(s, c) {
      var l = s.length | 0, h = c.length | 0;
      if (l === 1 && h === 1)
        return o(s[0], -c[0]);
      var g = l + h, w = new Array(g), p = 0, f = 0, y = 0, u = Math.abs, A = s[f], I = u(A), S = -c[y], B = u(S), T, r;
      I < B ? (r = A, f += 1, f < l && (A = s[f], I = u(A))) : (r = S, y += 1, y < h && (S = -c[y], B = u(S))), f < l && I < B || y >= h ? (T = A, f += 1, f < l && (A = s[f], I = u(A))) : (T = S, y += 1, y < h && (S = -c[y], B = u(S)));
      for (var t = T + r, v = t - T, n = r - v, E = n, _ = t, d, x, M, b, P; f < l && y < h; )
        I < B ? (T = A, f += 1, f < l && (A = s[f], I = u(A))) : (T = S, y += 1, y < h && (S = -c[y], B = u(S))), r = E, t = T + r, v = t - T, n = r - v, n && (w[p++] = n), d = _ + t, x = d - _, M = d - x, b = t - x, P = _ - M, E = P + b, _ = d;
      for (; f < l; )
        T = A, r = E, t = T + r, v = t - T, n = r - v, n && (w[p++] = n), d = _ + t, x = d - _, M = d - x, b = t - x, P = _ - M, E = P + b, _ = d, f += 1, f < l && (A = s[f]);
      for (; y < h; )
        T = S, r = E, t = T + r, v = t - T, n = r - v, n && (w[p++] = n), d = _ + t, x = d - _, M = d - x, b = t - x, P = _ - M, E = P + b, _ = d, y += 1, y < h && (S = -c[y]);
      return E && (w[p++] = E), _ && (w[p++] = _), p || (w[p++] = 0), w.length = p, w;
    }
  }
}), as = Rt({
  "node_modules/robust-orientation/orientation.js"(a, e) {
    var o = fr(), i = _o(), s = So(), c = Io(), l = 5, h = 11102230246251565e-32, g = (3 + 16 * h) * h, w = (7 + 56 * h) * h;
    function p(t, v, n, E) {
      return function(d, x, M) {
        var b = t(t(v(x[1], M[0]), v(-M[1], x[0])), t(v(d[1], x[0]), v(-x[1], d[0]))), P = t(v(d[1], M[0]), v(-M[1], d[0])), C = E(b, P);
        return C[C.length - 1];
      };
    }
    function f(t, v, n, E) {
      return function(d, x, M, b) {
        var P = t(t(n(t(v(M[1], b[0]), v(-b[1], M[0])), x[2]), t(n(t(v(x[1], b[0]), v(-b[1], x[0])), -M[2]), n(t(v(x[1], M[0]), v(-M[1], x[0])), b[2]))), t(n(t(v(x[1], b[0]), v(-b[1], x[0])), d[2]), t(n(t(v(d[1], b[0]), v(-b[1], d[0])), -x[2]), n(t(v(d[1], x[0]), v(-x[1], d[0])), b[2])))), C = t(t(n(t(v(M[1], b[0]), v(-b[1], M[0])), d[2]), t(n(t(v(d[1], b[0]), v(-b[1], d[0])), -M[2]), n(t(v(d[1], M[0]), v(-M[1], d[0])), b[2]))), t(n(t(v(x[1], M[0]), v(-M[1], x[0])), d[2]), t(n(t(v(d[1], M[0]), v(-M[1], d[0])), -x[2]), n(t(v(d[1], x[0]), v(-x[1], d[0])), M[2])))), R = E(P, C);
        return R[R.length - 1];
      };
    }
    function y(t, v, n, E) {
      return function(d, x, M, b, P) {
        var C = t(t(t(n(t(n(t(v(b[1], P[0]), v(-P[1], b[0])), M[2]), t(n(t(v(M[1], P[0]), v(-P[1], M[0])), -b[2]), n(t(v(M[1], b[0]), v(-b[1], M[0])), P[2]))), x[3]), t(n(t(n(t(v(b[1], P[0]), v(-P[1], b[0])), x[2]), t(n(t(v(x[1], P[0]), v(-P[1], x[0])), -b[2]), n(t(v(x[1], b[0]), v(-b[1], x[0])), P[2]))), -M[3]), n(t(n(t(v(M[1], P[0]), v(-P[1], M[0])), x[2]), t(n(t(v(x[1], P[0]), v(-P[1], x[0])), -M[2]), n(t(v(x[1], M[0]), v(-M[1], x[0])), P[2]))), b[3]))), t(n(t(n(t(v(M[1], b[0]), v(-b[1], M[0])), x[2]), t(n(t(v(x[1], b[0]), v(-b[1], x[0])), -M[2]), n(t(v(x[1], M[0]), v(-M[1], x[0])), b[2]))), -P[3]), t(n(t(n(t(v(b[1], P[0]), v(-P[1], b[0])), x[2]), t(n(t(v(x[1], P[0]), v(-P[1], x[0])), -b[2]), n(t(v(x[1], b[0]), v(-b[1], x[0])), P[2]))), d[3]), n(t(n(t(v(b[1], P[0]), v(-P[1], b[0])), d[2]), t(n(t(v(d[1], P[0]), v(-P[1], d[0])), -b[2]), n(t(v(d[1], b[0]), v(-b[1], d[0])), P[2]))), -x[3])))), t(t(n(t(n(t(v(x[1], P[0]), v(-P[1], x[0])), d[2]), t(n(t(v(d[1], P[0]), v(-P[1], d[0])), -x[2]), n(t(v(d[1], x[0]), v(-x[1], d[0])), P[2]))), b[3]), t(n(t(n(t(v(x[1], b[0]), v(-b[1], x[0])), d[2]), t(n(t(v(d[1], b[0]), v(-b[1], d[0])), -x[2]), n(t(v(d[1], x[0]), v(-x[1], d[0])), b[2]))), -P[3]), n(t(n(t(v(M[1], b[0]), v(-b[1], M[0])), x[2]), t(n(t(v(x[1], b[0]), v(-b[1], x[0])), -M[2]), n(t(v(x[1], M[0]), v(-M[1], x[0])), b[2]))), d[3]))), t(n(t(n(t(v(M[1], b[0]), v(-b[1], M[0])), d[2]), t(n(t(v(d[1], b[0]), v(-b[1], d[0])), -M[2]), n(t(v(d[1], M[0]), v(-M[1], d[0])), b[2]))), -x[3]), t(n(t(n(t(v(x[1], b[0]), v(-b[1], x[0])), d[2]), t(n(t(v(d[1], b[0]), v(-b[1], d[0])), -x[2]), n(t(v(d[1], x[0]), v(-x[1], d[0])), b[2]))), M[3]), n(t(n(t(v(x[1], M[0]), v(-M[1], x[0])), d[2]), t(n(t(v(d[1], M[0]), v(-M[1], d[0])), -x[2]), n(t(v(d[1], x[0]), v(-x[1], d[0])), M[2]))), -b[3]))))), R = t(t(t(n(t(n(t(v(b[1], P[0]), v(-P[1], b[0])), M[2]), t(n(t(v(M[1], P[0]), v(-P[1], M[0])), -b[2]), n(t(v(M[1], b[0]), v(-b[1], M[0])), P[2]))), d[3]), n(t(n(t(v(b[1], P[0]), v(-P[1], b[0])), d[2]), t(n(t(v(d[1], P[0]), v(-P[1], d[0])), -b[2]), n(t(v(d[1], b[0]), v(-b[1], d[0])), P[2]))), -M[3])), t(n(t(n(t(v(M[1], P[0]), v(-P[1], M[0])), d[2]), t(n(t(v(d[1], P[0]), v(-P[1], d[0])), -M[2]), n(t(v(d[1], M[0]), v(-M[1], d[0])), P[2]))), b[3]), n(t(n(t(v(M[1], b[0]), v(-b[1], M[0])), d[2]), t(n(t(v(d[1], b[0]), v(-b[1], d[0])), -M[2]), n(t(v(d[1], M[0]), v(-M[1], d[0])), b[2]))), -P[3]))), t(t(n(t(n(t(v(M[1], P[0]), v(-P[1], M[0])), x[2]), t(n(t(v(x[1], P[0]), v(-P[1], x[0])), -M[2]), n(t(v(x[1], M[0]), v(-M[1], x[0])), P[2]))), d[3]), n(t(n(t(v(M[1], P[0]), v(-P[1], M[0])), d[2]), t(n(t(v(d[1], P[0]), v(-P[1], d[0])), -M[2]), n(t(v(d[1], M[0]), v(-M[1], d[0])), P[2]))), -x[3])), t(n(t(n(t(v(x[1], P[0]), v(-P[1], x[0])), d[2]), t(n(t(v(d[1], P[0]), v(-P[1], d[0])), -x[2]), n(t(v(d[1], x[0]), v(-x[1], d[0])), P[2]))), M[3]), n(t(n(t(v(x[1], M[0]), v(-M[1], x[0])), d[2]), t(n(t(v(d[1], M[0]), v(-M[1], d[0])), -x[2]), n(t(v(d[1], x[0]), v(-x[1], d[0])), M[2]))), -P[3])))), z = E(C, R);
        return z[z.length - 1];
      };
    }
    function u(t) {
      var v = t === 3 ? p : t === 4 ? f : y;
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
        var _ = (v[1] - E[1]) * (n[0] - E[0]), d = (v[0] - E[0]) * (n[1] - E[1]), x = _ - d, M;
        if (_ > 0) {
          if (d <= 0)
            return x;
          M = _ + d;
        } else if (_ < 0) {
          if (d >= 0)
            return x;
          M = -(_ + d);
        } else
          return x;
        var b = g * M;
        return x >= b || x <= -b ? x : A(v, n, E);
      },
      function(v, n, E, _) {
        var d = v[0] - _[0], x = n[0] - _[0], M = E[0] - _[0], b = v[1] - _[1], P = n[1] - _[1], C = E[1] - _[1], R = v[2] - _[2], z = n[2] - _[2], D = E[2] - _[2], V = x * C, F = M * P, X = M * b, L = d * C, $ = d * P, k = x * b, H = R * (V - F) + z * (X - L) + D * ($ - k), q = (Math.abs(V) + Math.abs(F)) * Math.abs(R) + (Math.abs(X) + Math.abs(L)) * Math.abs(z) + (Math.abs($) + Math.abs(k)) * Math.abs(D), Q = w * q;
        return H > Q || -H > Q ? H : I(v, n, E, _);
      }
    ];
    function B(t) {
      var v = S[t.length];
      return v || (v = S[t.length] = u(t.length)), v.apply(void 0, t);
    }
    function T(t, v, n, E, _, d, x) {
      return function(b, P, C, R, z) {
        switch (arguments.length) {
          case 0:
          case 1:
            return 0;
          case 2:
            return E(b, P);
          case 3:
            return _(b, P, C);
          case 4:
            return d(b, P, C, R);
          case 5:
            return x(b, P, C, R, z);
        }
        for (var D = new Array(arguments.length), V = 0; V < arguments.length; ++V)
          D[V] = arguments[V];
        return t(D);
      };
    }
    function r() {
      for (; S.length <= l; )
        S.push(u(S.length));
      e.exports = T.apply(void 0, [B].concat(S));
      for (var t = 0; t <= l; ++t)
        e.exports[t] = S[t];
    }
    r();
  }
}), cs = Rt({
  "node_modules/cdt2d/lib/monotone.js"(a, e) {
    var o = be(), i = as()[3], s = 0, c = 1, l = 2;
    e.exports = I;
    function h(S, B, T, r, t) {
      this.a = S, this.b = B, this.idx = T, this.lowerIds = r, this.upperIds = t;
    }
    function g(S, B, T, r) {
      this.a = S, this.b = B, this.type = T, this.idx = r;
    }
    function w(S, B) {
      var T = S.a[0] - B.a[0] || S.a[1] - B.a[1] || S.type - B.type;
      return T || S.type !== s && (T = i(S.a, S.b, B.b), T) ? T : S.idx - B.idx;
    }
    function p(S, B) {
      return i(S.a, S.b, B);
    }
    function f(S, B, T, r, t) {
      for (var v = o.lt(B, r, p), n = o.gt(B, r, p), E = v; E < n; ++E) {
        for (var _ = B[E], d = _.lowerIds, M = d.length; M > 1 && i(
          T[d[M - 2]],
          T[d[M - 1]],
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
        for (var x = _.upperIds, M = x.length; M > 1 && i(
          T[x[M - 2]],
          T[x[M - 1]],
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
    function y(S, B) {
      var T;
      return S.a[0] < B.a[0] ? T = i(S.a, S.b, B.a) : T = i(B.b, B.a, S.a), T || (B.b[0] < S.b[0] ? T = i(S.a, S.b, B.b) : T = i(B.b, B.a, S.b), T || S.idx - B.idx);
    }
    function u(S, B, T) {
      var r = o.le(S, T, y), t = S[r], v = t.upperIds, n = v[v.length - 1];
      t.upperIds = [n], S.splice(
        r + 1,
        0,
        new h(T.a, T.b, T.idx, [n], v)
      );
    }
    function A(S, B, T) {
      var r = T.a;
      T.a = T.b, T.b = r;
      var t = o.eq(S, T, y), v = S[t], n = S[t - 1];
      n.upperIds = v.upperIds, S.splice(t, 1);
    }
    function I(S, B) {
      for (var T = S.length, r = B.length, t = [], v = 0; v < T; ++v)
        t.push(new g(
          S[v],
          null,
          s,
          v
        ));
      for (var v = 0; v < r; ++v) {
        var n = B[v], E = S[n[0]], _ = S[n[1]];
        E[0] < _[0] ? t.push(
          new g(E, _, l, v),
          new g(_, E, c, v)
        ) : E[0] > _[0] && t.push(
          new g(_, E, l, v),
          new g(E, _, c, v)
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
}), ls = Rt({
  "node_modules/cdt2d/lib/triangulation.js"(a, e) {
    var o = be();
    e.exports = l;
    function i(h, g) {
      this.stars = h, this.edges = g;
    }
    var s = i.prototype;
    function c(h, g, w) {
      for (var p = 1, f = h.length; p < f; p += 2)
        if (h[p - 1] === g && h[p] === w) {
          h[p - 1] = h[f - 2], h[p] = h[f - 1], h.length = f - 2;
          return;
        }
    }
    s.isConstraint = /* @__PURE__ */ (function() {
      var h = [0, 0];
      function g(w, p) {
        return w[0] - p[0] || w[1] - p[1];
      }
      return function(w, p) {
        return h[0] = Math.min(w, p), h[1] = Math.max(w, p), o.eq(this.edges, h, g) >= 0;
      };
    })(), s.removeTriangle = function(h, g, w) {
      var p = this.stars;
      c(p[h], g, w), c(p[g], w, h), c(p[w], h, g);
    }, s.addTriangle = function(h, g, w) {
      var p = this.stars;
      p[h].push(g, w), p[g].push(w, h), p[w].push(h, g);
    }, s.opposite = function(h, g) {
      for (var w = this.stars[g], p = 1, f = w.length; p < f; p += 2)
        if (w[p] === h)
          return w[p - 1];
      return -1;
    }, s.flip = function(h, g) {
      var w = this.opposite(h, g), p = this.opposite(g, h);
      this.removeTriangle(h, g, w), this.removeTriangle(g, h, p), this.addTriangle(h, p, w), this.addTriangle(g, w, p);
    }, s.edges = function() {
      for (var h = this.stars, g = [], w = 0, p = h.length; w < p; ++w)
        for (var f = h[w], y = 0, u = f.length; y < u; y += 2)
          g.push([f[y], f[y + 1]]);
      return g;
    }, s.cells = function() {
      for (var h = this.stars, g = [], w = 0, p = h.length; w < p; ++w)
        for (var f = h[w], y = 0, u = f.length; y < u; y += 2) {
          var A = f[y], I = f[y + 1];
          w < Math.min(A, I) && g.push([w, A, I]);
        }
      return g;
    };
    function l(h, g) {
      for (var w = new Array(h), p = 0; p < h; ++p)
        w[p] = [];
      return new i(w, g);
    }
  }
}), us = Rt({
  "node_modules/robust-in-sphere/in-sphere.js"(a, e) {
    var o = fr(), i = _o(), s = Io(), c = So(), l = 6;
    function h(r) {
      var t = r === 3 ? f : r === 4 ? y : r === 5 ? u : A;
      return t(i, s, o, c);
    }
    function g() {
      return 0;
    }
    function w() {
      return 0;
    }
    function p() {
      return 0;
    }
    function f(r, t, v, n) {
      function E(_, d, x) {
        var M = v(_[0], _[0]), b = n(M, d[0]), P = n(M, x[0]), C = v(d[0], d[0]), R = n(C, _[0]), z = n(C, x[0]), D = v(x[0], x[0]), V = n(D, _[0]), F = n(D, d[0]), X = r(t(F, z), t(R, b)), L = t(V, P), $ = t(X, L);
        return $[$.length - 1];
      }
      return E;
    }
    function y(r, t, v, n) {
      function E(_, d, x, M) {
        var b = r(v(_[0], _[0]), v(_[1], _[1])), P = n(b, d[0]), C = n(b, x[0]), R = n(b, M[0]), z = r(v(d[0], d[0]), v(d[1], d[1])), D = n(z, _[0]), V = n(z, x[0]), F = n(z, M[0]), X = r(v(x[0], x[0]), v(x[1], x[1])), L = n(X, _[0]), $ = n(X, d[0]), k = n(X, M[0]), H = r(v(M[0], M[0]), v(M[1], M[1])), q = n(H, _[0]), Q = n(H, d[0]), O = n(H, x[0]), W = r(r(n(t(O, k), d[1]), r(n(t(Q, F), -x[1]), n(t($, V), M[1]))), r(n(t(Q, F), _[1]), r(n(t(q, R), -d[1]), n(t(D, P), M[1])))), G = r(r(n(t(O, k), _[1]), r(n(t(q, R), -x[1]), n(t(L, C), M[1]))), r(n(t($, V), _[1]), r(n(t(L, C), -d[1]), n(t(D, P), x[1])))), Y = t(W, G);
        return Y[Y.length - 1];
      }
      return E;
    }
    function u(r, t, v, n) {
      function E(_, d, x, M, b) {
        var P = r(v(_[0], _[0]), r(v(_[1], _[1]), v(_[2], _[2]))), C = n(P, d[0]), R = n(P, x[0]), z = n(P, M[0]), D = n(P, b[0]), V = r(v(d[0], d[0]), r(v(d[1], d[1]), v(d[2], d[2]))), F = n(V, _[0]), X = n(V, x[0]), L = n(V, M[0]), $ = n(V, b[0]), k = r(v(x[0], x[0]), r(v(x[1], x[1]), v(x[2], x[2]))), H = n(k, _[0]), q = n(k, d[0]), Q = n(k, M[0]), O = n(k, b[0]), W = r(v(M[0], M[0]), r(v(M[1], M[1]), v(M[2], M[2]))), G = n(W, _[0]), Y = n(W, d[0]), j = n(W, x[0]), gt = n(W, b[0]), tt = r(v(b[0], b[0]), r(v(b[1], b[1]), v(b[2], b[2]))), J = n(tt, _[0]), Z = n(tt, d[0]), K = n(tt, x[0]), m = n(tt, M[0]), Gt = r(r(r(n(r(n(t(m, gt), x[1]), r(n(t(K, O), -M[1]), n(t(j, Q), b[1]))), d[2]), r(n(r(n(t(m, gt), d[1]), r(n(t(Z, $), -M[1]), n(t(Y, L), b[1]))), -x[2]), n(r(n(t(K, O), d[1]), r(n(t(Z, $), -x[1]), n(t(q, X), b[1]))), M[2]))), r(n(r(n(t(j, Q), d[1]), r(n(t(Y, L), -x[1]), n(t(q, X), M[1]))), -b[2]), r(n(r(n(t(m, gt), d[1]), r(n(t(Z, $), -M[1]), n(t(Y, L), b[1]))), _[2]), n(r(n(t(m, gt), _[1]), r(n(t(J, D), -M[1]), n(t(G, z), b[1]))), -d[2])))), r(r(n(r(n(t(Z, $), _[1]), r(n(t(J, D), -d[1]), n(t(F, C), b[1]))), M[2]), r(n(r(n(t(Y, L), _[1]), r(n(t(G, z), -d[1]), n(t(F, C), M[1]))), -b[2]), n(r(n(t(j, Q), d[1]), r(n(t(Y, L), -x[1]), n(t(q, X), M[1]))), _[2]))), r(n(r(n(t(j, Q), _[1]), r(n(t(G, z), -x[1]), n(t(H, R), M[1]))), -d[2]), r(n(r(n(t(Y, L), _[1]), r(n(t(G, z), -d[1]), n(t(F, C), M[1]))), x[2]), n(r(n(t(q, X), _[1]), r(n(t(H, R), -d[1]), n(t(F, C), x[1]))), -M[2]))))), ot = r(r(r(n(r(n(t(m, gt), x[1]), r(n(t(K, O), -M[1]), n(t(j, Q), b[1]))), _[2]), n(r(n(t(m, gt), _[1]), r(n(t(J, D), -M[1]), n(t(G, z), b[1]))), -x[2])), r(n(r(n(t(K, O), _[1]), r(n(t(J, D), -x[1]), n(t(H, R), b[1]))), M[2]), n(r(n(t(j, Q), _[1]), r(n(t(G, z), -x[1]), n(t(H, R), M[1]))), -b[2]))), r(r(n(r(n(t(K, O), d[1]), r(n(t(Z, $), -x[1]), n(t(q, X), b[1]))), _[2]), n(r(n(t(K, O), _[1]), r(n(t(J, D), -x[1]), n(t(H, R), b[1]))), -d[2])), r(n(r(n(t(Z, $), _[1]), r(n(t(J, D), -d[1]), n(t(F, C), b[1]))), x[2]), n(r(n(t(q, X), _[1]), r(n(t(H, R), -d[1]), n(t(F, C), x[1]))), -b[2])))), et = t(Gt, ot);
        return et[et.length - 1];
      }
      return E;
    }
    function A(r, t, v, n) {
      function E(_, d, x, M, b, P) {
        var C = r(r(v(_[0], _[0]), v(_[1], _[1])), r(v(_[2], _[2]), v(_[3], _[3]))), R = n(C, d[0]), z = n(C, x[0]), D = n(C, M[0]), V = n(C, b[0]), F = n(C, P[0]), X = r(r(v(d[0], d[0]), v(d[1], d[1])), r(v(d[2], d[2]), v(d[3], d[3]))), L = n(X, _[0]), $ = n(X, x[0]), k = n(X, M[0]), H = n(X, b[0]), q = n(X, P[0]), Q = r(r(v(x[0], x[0]), v(x[1], x[1])), r(v(x[2], x[2]), v(x[3], x[3]))), O = n(Q, _[0]), W = n(Q, d[0]), G = n(Q, M[0]), Y = n(Q, b[0]), j = n(Q, P[0]), gt = r(r(v(M[0], M[0]), v(M[1], M[1])), r(v(M[2], M[2]), v(M[3], M[3]))), tt = n(gt, _[0]), J = n(gt, d[0]), Z = n(gt, x[0]), K = n(gt, b[0]), m = n(gt, P[0]), Gt = r(r(v(b[0], b[0]), v(b[1], b[1])), r(v(b[2], b[2]), v(b[3], b[3]))), ot = n(Gt, _[0]), et = n(Gt, d[0]), nt = n(Gt, x[0]), it = n(Gt, M[0]), st = n(Gt, P[0]), Cn = r(r(v(P[0], P[0]), v(P[1], P[1])), r(v(P[2], P[2]), v(P[3], P[3]))), at = n(Cn, _[0]), ct = n(Cn, d[0]), lt = n(Cn, x[0]), ut = n(Cn, M[0]), ht = n(Cn, b[0]), Vo = r(r(r(n(r(r(n(r(n(t(ht, st), M[1]), r(n(t(ut, m), -b[1]), n(t(it, K), P[1]))), x[2]), n(r(n(t(ht, st), x[1]), r(n(t(lt, j), -b[1]), n(t(nt, Y), P[1]))), -M[2])), r(n(r(n(t(ut, m), x[1]), r(n(t(lt, j), -M[1]), n(t(Z, G), P[1]))), b[2]), n(r(n(t(it, K), x[1]), r(n(t(nt, Y), -M[1]), n(t(Z, G), b[1]))), -P[2]))), d[3]), r(n(r(r(n(r(n(t(ht, st), M[1]), r(n(t(ut, m), -b[1]), n(t(it, K), P[1]))), d[2]), n(r(n(t(ht, st), d[1]), r(n(t(ct, q), -b[1]), n(t(et, H), P[1]))), -M[2])), r(n(r(n(t(ut, m), d[1]), r(n(t(ct, q), -M[1]), n(t(J, k), P[1]))), b[2]), n(r(n(t(it, K), d[1]), r(n(t(et, H), -M[1]), n(t(J, k), b[1]))), -P[2]))), -x[3]), n(r(r(n(r(n(t(ht, st), x[1]), r(n(t(lt, j), -b[1]), n(t(nt, Y), P[1]))), d[2]), n(r(n(t(ht, st), d[1]), r(n(t(ct, q), -b[1]), n(t(et, H), P[1]))), -x[2])), r(n(r(n(t(lt, j), d[1]), r(n(t(ct, q), -x[1]), n(t(W, $), P[1]))), b[2]), n(r(n(t(nt, Y), d[1]), r(n(t(et, H), -x[1]), n(t(W, $), b[1]))), -P[2]))), M[3]))), r(r(n(r(r(n(r(n(t(ut, m), x[1]), r(n(t(lt, j), -M[1]), n(t(Z, G), P[1]))), d[2]), n(r(n(t(ut, m), d[1]), r(n(t(ct, q), -M[1]), n(t(J, k), P[1]))), -x[2])), r(n(r(n(t(lt, j), d[1]), r(n(t(ct, q), -x[1]), n(t(W, $), P[1]))), M[2]), n(r(n(t(Z, G), d[1]), r(n(t(J, k), -x[1]), n(t(W, $), M[1]))), -P[2]))), -b[3]), n(r(r(n(r(n(t(it, K), x[1]), r(n(t(nt, Y), -M[1]), n(t(Z, G), b[1]))), d[2]), n(r(n(t(it, K), d[1]), r(n(t(et, H), -M[1]), n(t(J, k), b[1]))), -x[2])), r(n(r(n(t(nt, Y), d[1]), r(n(t(et, H), -x[1]), n(t(W, $), b[1]))), M[2]), n(r(n(t(Z, G), d[1]), r(n(t(J, k), -x[1]), n(t(W, $), M[1]))), -b[2]))), P[3])), r(n(r(r(n(r(n(t(ht, st), M[1]), r(n(t(ut, m), -b[1]), n(t(it, K), P[1]))), d[2]), n(r(n(t(ht, st), d[1]), r(n(t(ct, q), -b[1]), n(t(et, H), P[1]))), -M[2])), r(n(r(n(t(ut, m), d[1]), r(n(t(ct, q), -M[1]), n(t(J, k), P[1]))), b[2]), n(r(n(t(it, K), d[1]), r(n(t(et, H), -M[1]), n(t(J, k), b[1]))), -P[2]))), _[3]), n(r(r(n(r(n(t(ht, st), M[1]), r(n(t(ut, m), -b[1]), n(t(it, K), P[1]))), _[2]), n(r(n(t(ht, st), _[1]), r(n(t(at, F), -b[1]), n(t(ot, V), P[1]))), -M[2])), r(n(r(n(t(ut, m), _[1]), r(n(t(at, F), -M[1]), n(t(tt, D), P[1]))), b[2]), n(r(n(t(it, K), _[1]), r(n(t(ot, V), -M[1]), n(t(tt, D), b[1]))), -P[2]))), -d[3])))), r(r(r(n(r(r(n(r(n(t(ht, st), d[1]), r(n(t(ct, q), -b[1]), n(t(et, H), P[1]))), _[2]), n(r(n(t(ht, st), _[1]), r(n(t(at, F), -b[1]), n(t(ot, V), P[1]))), -d[2])), r(n(r(n(t(ct, q), _[1]), r(n(t(at, F), -d[1]), n(t(L, R), P[1]))), b[2]), n(r(n(t(et, H), _[1]), r(n(t(ot, V), -d[1]), n(t(L, R), b[1]))), -P[2]))), M[3]), n(r(r(n(r(n(t(ut, m), d[1]), r(n(t(ct, q), -M[1]), n(t(J, k), P[1]))), _[2]), n(r(n(t(ut, m), _[1]), r(n(t(at, F), -M[1]), n(t(tt, D), P[1]))), -d[2])), r(n(r(n(t(ct, q), _[1]), r(n(t(at, F), -d[1]), n(t(L, R), P[1]))), M[2]), n(r(n(t(J, k), _[1]), r(n(t(tt, D), -d[1]), n(t(L, R), M[1]))), -P[2]))), -b[3])), r(n(r(r(n(r(n(t(it, K), d[1]), r(n(t(et, H), -M[1]), n(t(J, k), b[1]))), _[2]), n(r(n(t(it, K), _[1]), r(n(t(ot, V), -M[1]), n(t(tt, D), b[1]))), -d[2])), r(n(r(n(t(et, H), _[1]), r(n(t(ot, V), -d[1]), n(t(L, R), b[1]))), M[2]), n(r(n(t(J, k), _[1]), r(n(t(tt, D), -d[1]), n(t(L, R), M[1]))), -b[2]))), P[3]), n(r(r(n(r(n(t(ut, m), x[1]), r(n(t(lt, j), -M[1]), n(t(Z, G), P[1]))), d[2]), n(r(n(t(ut, m), d[1]), r(n(t(ct, q), -M[1]), n(t(J, k), P[1]))), -x[2])), r(n(r(n(t(lt, j), d[1]), r(n(t(ct, q), -x[1]), n(t(W, $), P[1]))), M[2]), n(r(n(t(Z, G), d[1]), r(n(t(J, k), -x[1]), n(t(W, $), M[1]))), -P[2]))), _[3]))), r(r(n(r(r(n(r(n(t(ut, m), x[1]), r(n(t(lt, j), -M[1]), n(t(Z, G), P[1]))), _[2]), n(r(n(t(ut, m), _[1]), r(n(t(at, F), -M[1]), n(t(tt, D), P[1]))), -x[2])), r(n(r(n(t(lt, j), _[1]), r(n(t(at, F), -x[1]), n(t(O, z), P[1]))), M[2]), n(r(n(t(Z, G), _[1]), r(n(t(tt, D), -x[1]), n(t(O, z), M[1]))), -P[2]))), -d[3]), n(r(r(n(r(n(t(ut, m), d[1]), r(n(t(ct, q), -M[1]), n(t(J, k), P[1]))), _[2]), n(r(n(t(ut, m), _[1]), r(n(t(at, F), -M[1]), n(t(tt, D), P[1]))), -d[2])), r(n(r(n(t(ct, q), _[1]), r(n(t(at, F), -d[1]), n(t(L, R), P[1]))), M[2]), n(r(n(t(J, k), _[1]), r(n(t(tt, D), -d[1]), n(t(L, R), M[1]))), -P[2]))), x[3])), r(n(r(r(n(r(n(t(lt, j), d[1]), r(n(t(ct, q), -x[1]), n(t(W, $), P[1]))), _[2]), n(r(n(t(lt, j), _[1]), r(n(t(at, F), -x[1]), n(t(O, z), P[1]))), -d[2])), r(n(r(n(t(ct, q), _[1]), r(n(t(at, F), -d[1]), n(t(L, R), P[1]))), x[2]), n(r(n(t(W, $), _[1]), r(n(t(O, z), -d[1]), n(t(L, R), x[1]))), -P[2]))), -M[3]), n(r(r(n(r(n(t(Z, G), d[1]), r(n(t(J, k), -x[1]), n(t(W, $), M[1]))), _[2]), n(r(n(t(Z, G), _[1]), r(n(t(tt, D), -x[1]), n(t(O, z), M[1]))), -d[2])), r(n(r(n(t(J, k), _[1]), r(n(t(tt, D), -d[1]), n(t(L, R), M[1]))), x[2]), n(r(n(t(W, $), _[1]), r(n(t(O, z), -d[1]), n(t(L, R), x[1]))), -M[2]))), P[3]))))), Fo = r(r(r(n(r(r(n(r(n(t(ht, st), M[1]), r(n(t(ut, m), -b[1]), n(t(it, K), P[1]))), x[2]), n(r(n(t(ht, st), x[1]), r(n(t(lt, j), -b[1]), n(t(nt, Y), P[1]))), -M[2])), r(n(r(n(t(ut, m), x[1]), r(n(t(lt, j), -M[1]), n(t(Z, G), P[1]))), b[2]), n(r(n(t(it, K), x[1]), r(n(t(nt, Y), -M[1]), n(t(Z, G), b[1]))), -P[2]))), _[3]), r(n(r(r(n(r(n(t(ht, st), M[1]), r(n(t(ut, m), -b[1]), n(t(it, K), P[1]))), _[2]), n(r(n(t(ht, st), _[1]), r(n(t(at, F), -b[1]), n(t(ot, V), P[1]))), -M[2])), r(n(r(n(t(ut, m), _[1]), r(n(t(at, F), -M[1]), n(t(tt, D), P[1]))), b[2]), n(r(n(t(it, K), _[1]), r(n(t(ot, V), -M[1]), n(t(tt, D), b[1]))), -P[2]))), -x[3]), n(r(r(n(r(n(t(ht, st), x[1]), r(n(t(lt, j), -b[1]), n(t(nt, Y), P[1]))), _[2]), n(r(n(t(ht, st), _[1]), r(n(t(at, F), -b[1]), n(t(ot, V), P[1]))), -x[2])), r(n(r(n(t(lt, j), _[1]), r(n(t(at, F), -x[1]), n(t(O, z), P[1]))), b[2]), n(r(n(t(nt, Y), _[1]), r(n(t(ot, V), -x[1]), n(t(O, z), b[1]))), -P[2]))), M[3]))), r(r(n(r(r(n(r(n(t(ut, m), x[1]), r(n(t(lt, j), -M[1]), n(t(Z, G), P[1]))), _[2]), n(r(n(t(ut, m), _[1]), r(n(t(at, F), -M[1]), n(t(tt, D), P[1]))), -x[2])), r(n(r(n(t(lt, j), _[1]), r(n(t(at, F), -x[1]), n(t(O, z), P[1]))), M[2]), n(r(n(t(Z, G), _[1]), r(n(t(tt, D), -x[1]), n(t(O, z), M[1]))), -P[2]))), -b[3]), n(r(r(n(r(n(t(it, K), x[1]), r(n(t(nt, Y), -M[1]), n(t(Z, G), b[1]))), _[2]), n(r(n(t(it, K), _[1]), r(n(t(ot, V), -M[1]), n(t(tt, D), b[1]))), -x[2])), r(n(r(n(t(nt, Y), _[1]), r(n(t(ot, V), -x[1]), n(t(O, z), b[1]))), M[2]), n(r(n(t(Z, G), _[1]), r(n(t(tt, D), -x[1]), n(t(O, z), M[1]))), -b[2]))), P[3])), r(n(r(r(n(r(n(t(ht, st), x[1]), r(n(t(lt, j), -b[1]), n(t(nt, Y), P[1]))), d[2]), n(r(n(t(ht, st), d[1]), r(n(t(ct, q), -b[1]), n(t(et, H), P[1]))), -x[2])), r(n(r(n(t(lt, j), d[1]), r(n(t(ct, q), -x[1]), n(t(W, $), P[1]))), b[2]), n(r(n(t(nt, Y), d[1]), r(n(t(et, H), -x[1]), n(t(W, $), b[1]))), -P[2]))), _[3]), n(r(r(n(r(n(t(ht, st), x[1]), r(n(t(lt, j), -b[1]), n(t(nt, Y), P[1]))), _[2]), n(r(n(t(ht, st), _[1]), r(n(t(at, F), -b[1]), n(t(ot, V), P[1]))), -x[2])), r(n(r(n(t(lt, j), _[1]), r(n(t(at, F), -x[1]), n(t(O, z), P[1]))), b[2]), n(r(n(t(nt, Y), _[1]), r(n(t(ot, V), -x[1]), n(t(O, z), b[1]))), -P[2]))), -d[3])))), r(r(r(n(r(r(n(r(n(t(ht, st), d[1]), r(n(t(ct, q), -b[1]), n(t(et, H), P[1]))), _[2]), n(r(n(t(ht, st), _[1]), r(n(t(at, F), -b[1]), n(t(ot, V), P[1]))), -d[2])), r(n(r(n(t(ct, q), _[1]), r(n(t(at, F), -d[1]), n(t(L, R), P[1]))), b[2]), n(r(n(t(et, H), _[1]), r(n(t(ot, V), -d[1]), n(t(L, R), b[1]))), -P[2]))), x[3]), n(r(r(n(r(n(t(lt, j), d[1]), r(n(t(ct, q), -x[1]), n(t(W, $), P[1]))), _[2]), n(r(n(t(lt, j), _[1]), r(n(t(at, F), -x[1]), n(t(O, z), P[1]))), -d[2])), r(n(r(n(t(ct, q), _[1]), r(n(t(at, F), -d[1]), n(t(L, R), P[1]))), x[2]), n(r(n(t(W, $), _[1]), r(n(t(O, z), -d[1]), n(t(L, R), x[1]))), -P[2]))), -b[3])), r(n(r(r(n(r(n(t(nt, Y), d[1]), r(n(t(et, H), -x[1]), n(t(W, $), b[1]))), _[2]), n(r(n(t(nt, Y), _[1]), r(n(t(ot, V), -x[1]), n(t(O, z), b[1]))), -d[2])), r(n(r(n(t(et, H), _[1]), r(n(t(ot, V), -d[1]), n(t(L, R), b[1]))), x[2]), n(r(n(t(W, $), _[1]), r(n(t(O, z), -d[1]), n(t(L, R), x[1]))), -b[2]))), P[3]), n(r(r(n(r(n(t(it, K), x[1]), r(n(t(nt, Y), -M[1]), n(t(Z, G), b[1]))), d[2]), n(r(n(t(it, K), d[1]), r(n(t(et, H), -M[1]), n(t(J, k), b[1]))), -x[2])), r(n(r(n(t(nt, Y), d[1]), r(n(t(et, H), -x[1]), n(t(W, $), b[1]))), M[2]), n(r(n(t(Z, G), d[1]), r(n(t(J, k), -x[1]), n(t(W, $), M[1]))), -b[2]))), _[3]))), r(r(n(r(r(n(r(n(t(it, K), x[1]), r(n(t(nt, Y), -M[1]), n(t(Z, G), b[1]))), _[2]), n(r(n(t(it, K), _[1]), r(n(t(ot, V), -M[1]), n(t(tt, D), b[1]))), -x[2])), r(n(r(n(t(nt, Y), _[1]), r(n(t(ot, V), -x[1]), n(t(O, z), b[1]))), M[2]), n(r(n(t(Z, G), _[1]), r(n(t(tt, D), -x[1]), n(t(O, z), M[1]))), -b[2]))), -d[3]), n(r(r(n(r(n(t(it, K), d[1]), r(n(t(et, H), -M[1]), n(t(J, k), b[1]))), _[2]), n(r(n(t(it, K), _[1]), r(n(t(ot, V), -M[1]), n(t(tt, D), b[1]))), -d[2])), r(n(r(n(t(et, H), _[1]), r(n(t(ot, V), -d[1]), n(t(L, R), b[1]))), M[2]), n(r(n(t(J, k), _[1]), r(n(t(tt, D), -d[1]), n(t(L, R), M[1]))), -b[2]))), x[3])), r(n(r(r(n(r(n(t(nt, Y), d[1]), r(n(t(et, H), -x[1]), n(t(W, $), b[1]))), _[2]), n(r(n(t(nt, Y), _[1]), r(n(t(ot, V), -x[1]), n(t(O, z), b[1]))), -d[2])), r(n(r(n(t(et, H), _[1]), r(n(t(ot, V), -d[1]), n(t(L, R), b[1]))), x[2]), n(r(n(t(W, $), _[1]), r(n(t(O, z), -d[1]), n(t(L, R), x[1]))), -b[2]))), -M[3]), n(r(r(n(r(n(t(Z, G), d[1]), r(n(t(J, k), -x[1]), n(t(W, $), M[1]))), _[2]), n(r(n(t(Z, G), _[1]), r(n(t(tt, D), -x[1]), n(t(O, z), M[1]))), -d[2])), r(n(r(n(t(J, k), _[1]), r(n(t(tt, D), -d[1]), n(t(L, R), M[1]))), x[2]), n(r(n(t(W, $), _[1]), r(n(t(O, z), -d[1]), n(t(L, R), x[1]))), -M[2]))), b[3]))))), gr = t(Vo, Fo);
        return gr[gr.length - 1];
      }
      return E;
    }
    var I = [
      g,
      w,
      p
    ];
    function S(r) {
      var t = I[r.length];
      return t || (t = I[r.length] = h(r.length)), t.apply(void 0, r);
    }
    function B(r, t, v, n, E, _, d, x) {
      function M(b, P, C, R, z, D) {
        switch (arguments.length) {
          case 0:
          case 1:
            return 0;
          case 2:
            return n(b, P);
          case 3:
            return E(b, P, C);
          case 4:
            return _(b, P, C, R);
          case 5:
            return d(b, P, C, R, z);
          case 6:
            return x(b, P, C, R, z, D);
        }
        for (var V = new Array(arguments.length), F = 0; F < arguments.length; ++F)
          V[F] = arguments[F];
        return r(V);
      }
      return M;
    }
    function T() {
      for (; I.length <= l; )
        I.push(h(I.length));
      e.exports = B.apply(void 0, [S].concat(I));
      for (var r = 0; r <= l; ++r)
        e.exports[r] = I[r];
    }
    T();
  }
}), hs = Rt({
  "node_modules/cdt2d/lib/delaunay.js"(a, e) {
    var o = us()[4];
    be(), e.exports = s;
    function i(c, l, h, g, w, p) {
      var f = l.opposite(g, w);
      if (!(f < 0)) {
        if (w < g) {
          var y = g;
          g = w, w = y, y = p, p = f, f = y;
        }
        l.isConstraint(g, w) || o(c[g], c[w], c[p], c[f]) < 0 && h.push(g, w);
      }
    }
    function s(c, l) {
      for (var h = [], g = c.length, w = l.stars, p = 0; p < g; ++p)
        for (var f = w[p], y = 1; y < f.length; y += 2) {
          var u = f[y];
          if (!(u < p) && !l.isConstraint(p, u)) {
            for (var A = f[y - 1], I = -1, S = 1; S < f.length; S += 2)
              if (f[S - 1] === u) {
                I = f[S];
                break;
              }
            I < 0 || o(c[p], c[u], c[A], c[I]) < 0 && h.push(p, u);
          }
        }
      for (; h.length > 0; ) {
        for (var u = h.pop(), p = h.pop(), A = -1, I = -1, f = w[p], B = 1; B < f.length; B += 2) {
          var T = f[B - 1], r = f[B];
          T === u ? I = r : r === u && (A = T);
        }
        A < 0 || I < 0 || o(c[p], c[u], c[A], c[I]) >= 0 || (l.flip(p, u), i(c, l, h, A, p, I), i(c, l, h, p, I, A), i(c, l, h, I, u, A), i(c, l, h, u, A, I));
      }
    }
  }
}), fs = Rt({
  "node_modules/cdt2d/lib/filter.js"(a, e) {
    var o = be();
    e.exports = g;
    function i(w, p, f, y, u, A, I) {
      this.cells = w, this.neighbor = p, this.flags = y, this.constraint = f, this.active = u, this.next = A, this.boundary = I;
    }
    var s = i.prototype;
    function c(w, p) {
      return w[0] - p[0] || w[1] - p[1] || w[2] - p[2];
    }
    s.locate = /* @__PURE__ */ (function() {
      var w = [0, 0, 0];
      return function(p, f, y) {
        var u = p, A = f, I = y;
        return f < y ? f < p && (u = f, A = y, I = p) : y < p && (u = y, A = p, I = f), u < 0 ? -1 : (w[0] = u, w[1] = A, w[2] = I, o.eq(this.cells, w, c));
      };
    })();
    function l(w, p) {
      for (var f = w.cells(), y = f.length, u = 0; u < y; ++u) {
        var A = f[u], I = A[0], S = A[1], B = A[2];
        S < B ? S < I && (A[0] = S, A[1] = B, A[2] = I) : B < I && (A[0] = B, A[1] = I, A[2] = S);
      }
      f.sort(c);
      for (var T = new Array(y), u = 0; u < T.length; ++u)
        T[u] = 0;
      var r = [], t = [], v = new Array(3 * y), n = new Array(3 * y), E = null;
      p && (E = []);
      for (var _ = new i(
        f,
        v,
        n,
        T,
        r,
        t,
        E
      ), u = 0; u < y; ++u)
        for (var A = f[u], d = 0; d < 3; ++d) {
          var I = A[d], S = A[(d + 1) % 3], x = v[3 * u + d] = _.locate(S, I, w.opposite(S, I)), M = n[3 * u + d] = w.isConstraint(I, S);
          x < 0 && (M ? t.push(u) : (r.push(u), T[u] = 1), p && E.push([S, I, -1]));
        }
      return _;
    }
    function h(w, p, f) {
      for (var y = 0, u = 0; u < w.length; ++u)
        p[u] === f && (w[y++] = w[u]);
      return w.length = y, w;
    }
    function g(w, p, f) {
      var y = l(w, f);
      if (p === 0)
        return f ? y.cells.concat(y.boundary) : y.cells;
      for (var u = 1, A = y.active, I = y.next, S = y.flags, B = y.cells, T = y.constraint, r = y.neighbor; A.length > 0 || I.length > 0; ) {
        for (; A.length > 0; ) {
          var t = A.pop();
          if (S[t] !== -u) {
            S[t] = u, B[t];
            for (var v = 0; v < 3; ++v) {
              var n = r[3 * t + v];
              n >= 0 && S[n] === 0 && (T[3 * t + v] ? I.push(n) : (A.push(n), S[n] = u));
            }
          }
        }
        var E = I;
        I = A, A = E, I.length = 0, u = -u;
      }
      var _ = h(B, S, p);
      return f ? _.concat(y.boundary) : _;
    }
  }
}), ps = Rt({
  "node_modules/cdt2d/cdt2d.js"(a, e) {
    var o = cs(), i = ls(), s = hs(), c = fs();
    e.exports = p;
    function l(f) {
      return [Math.min(f[0], f[1]), Math.max(f[0], f[1])];
    }
    function h(f, y) {
      return f[0] - y[0] || f[1] - y[1];
    }
    function g(f) {
      return f.map(l).sort(h);
    }
    function w(f, y, u) {
      return y in f ? f[y] : u;
    }
    function p(f, y, u) {
      Array.isArray(y) ? (u = u || {}, y = y || []) : (u = y || {}, y = []);
      var A = !!w(u, "delaunay", !0), I = !!w(u, "interior", !0), S = !!w(u, "exterior", !0), B = !!w(u, "infinity", !1);
      if (!I && !S || f.length === 0)
        return [];
      var T = o(f, y);
      if (A || I !== S || B) {
        for (var r = i(f.length, g(y)), t = 0; t < T.length; ++t) {
          var v = T[t];
          r.addTriangle(v[0], v[1], v[2]);
        }
        return A && s(f, r), S ? I ? B ? c(r, 0, B) : r.cells() : c(r, 1, B) : c(r, -1);
      } else
        return T;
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
    g(f.start), g(f.end);
  }
  for (let w = 0, p = a.length; w < p; w++) {
    const f = a[w];
    for (let y = w + 1; y < p; y++) {
      const u = a[y];
      f.distanceSqToLine3(u, un, Hr) < kr * i && g(Hr);
    }
  }
  const s = [];
  for (let w = 0, p = a.length; w < p; w++) {
    s.length = 0;
    const f = a[w];
    for (let y = 0, u = e.length; y < u; y++) {
      const A = e[y], I = f.closestPointToPointParameter(A, !0);
      if (f.at(I, un), A.distanceToSquared(un) < kr * i) {
        const S = qr.getInstance();
        S.param = I, S.index = y, s.push(S);
      }
    }
    s.sort(h);
    for (let y = 0, u = s.length - 1; y < u; y++) {
      const A = s[y].index, I = s[y + 1].index;
      A !== I && o.push([A, I]);
    }
  }
  const c = /* @__PURE__ */ new Set();
  let l = 0;
  for (let w = 0, p = o.length; w < p; w++) {
    const f = o[w], y = Math.min(f[0], f[1]), u = Math.max(f[0], f[1]), A = y + "," + u;
    c.has(A) || (c.add(A), o[l++] = f);
  }
  o.length = l;
  function h(w, p) {
    return w.param - p.param;
  }
  function g(w) {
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
    const { normal: c, baseTri: l, projU: h, projV: g, projOrigin: w, constrainedEdges: p, linePool: f, baseIndices: y } = this;
    e.getNormal(c), l.copy(e), l.update(), y[0] = o, y[1] = i, y[2] = s, p.length = 0;
    const u = f.getInstance();
    u.start.copy(l.a), u.end.copy(l.b);
    const A = f.getInstance();
    A.start.copy(l.b), A.end.copy(l.c);
    const I = f.getInstance();
    I.start.copy(l.c), I.end.copy(l.a), p.push(u, A, I), w.copy(l.a), h.subVectors(l.b, l.a).normalize(), g.crossVectors(c, h).normalize();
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
    const { triangles: e, trianglePool: o, triangleConnectivity: i, triangleIndices: s, linePool: c, baseTri: l, constrainedEdges: h, baseIndices: g } = this;
    e.length = 0, o.clear();
    const w = [];
    for (let B = 0, T = h.length; B < T; B++) {
      const r = h[B], t = c.getInstance();
      this._to2D(r.start, t.start), this._to2D(r.end, t.end), w.push(t);
    }
    let p = 0;
    for (let B = 0; B < 3; B++) {
      const T = this._to2D(l.points[B], un);
      p = Math.max(p, Math.abs(T.x), Math.abs(T.y));
    }
    const f = [], y = [];
    vs(w, f, y, p);
    const u = [];
    for (let B = 0, T = f.length; B < T; B++) {
      const r = f[B];
      u.push([r.x, r.y]);
    }
    const A = ys(u, y, { exterior: !1 }), I = /* @__PURE__ */ new Map();
    for (let B = 0, T = y.length; B < T; B++) {
      const r = y[B];
      I.set(`${r[0]}_${r[1]}`, -1), I.set(`${r[1]}_${r[0]}`, -1);
    }
    const S = `${g[0]}_${g[1]}_${g[2]}_`;
    for (let B = 0, T = A.length; B < T; B++) {
      const r = A[B], [t, v, n] = r, E = o.getInstance();
      this._from2D(u[t][0], u[t][1], E.a), this._from2D(u[v][0], u[v][1], E.b), this._from2D(u[n][0], u[n][1], E.c), e.push(E);
      const _ = [];
      i.push(_);
      const d = [];
      s.push(d);
      for (let x = 0; x < 3; x++) {
        const M = r[x];
        d.push(M < 3 ? g[M] : S + M);
        const b = r[(x + 1) % 3], P = `${M}_${b}`;
        if (I.has(P)) {
          const C = I.get(P);
          C !== -1 && (_.push(C), i[C].push(B));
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
        const g = i.getInstance();
        g.copy(h), o.push(g);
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
        const l = (c + 1) % 3, h = s[c], g = s[l];
        e.getNormal(Yr).normalize(), Wt.subVectors(g, h).normalize(), Zr.crossVectors(Yr, Wt), re.setFromNormalAndCoplanarPoint(Zr, h), this.splitByPlane(re, e);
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
      const { a: g, b: w, c: p } = h;
      let f = 0, y = -1, u = !1, A = [], I = [];
      const S = [g, w, p];
      for (let B = 0; B < 3; B++) {
        const T = (B + 1) % 3;
        Xt.start.copy(S[B]), Xt.end.copy(S[T]);
        const r = e.distanceToPoint(Xt.start), t = e.distanceToPoint(Xt.end);
        if (Math.abs(r) < Un && Math.abs(t) < Un) {
          u = !0;
          break;
        }
        if (r > 0 ? A.push(B) : I.push(B), Math.abs(r) < Un)
          continue;
        let v = !!e.intersectLine(Xt, Wt);
        !v && Math.abs(t) < Un && (Wt.copy(Xt.end), v = !0), v && !(Wt.distanceTo(Xt.start) < Oe) && (Wt.distanceTo(Xt.end) < Oe && (y = B), f === 0 ? pt.start.copy(Wt) : pt.end.copy(Wt), f++);
      }
      if (!u && f === 2 && pt.distance() > Un)
        if (y !== -1) {
          y = (y + 1) % 3;
          let B = 0;
          B === y && (B = (B + 1) % 3);
          let T = B + 1;
          T === y && (T = (T + 1) % 3);
          const r = s.getInstance();
          r.a.copy(S[T]), r.b.copy(pt.end), r.c.copy(pt.start), tn(r) || i.push(r), h.a.copy(S[B]), h.b.copy(pt.start), h.c.copy(pt.end), tn(h) && (i.splice(c, 1), c--, l--);
        } else {
          const B = A.length >= 2 ? I[0] : A[0];
          if (B === 0) {
            let n = pt.start;
            pt.start = pt.end, pt.end = n;
          }
          const T = (B + 1) % 3, r = (B + 2) % 3, t = s.getInstance(), v = s.getInstance();
          S[T].distanceToSquared(pt.start) < S[r].distanceToSquared(pt.end) ? (t.a.copy(S[T]), t.b.copy(pt.start), t.c.copy(pt.end), v.a.copy(S[T]), v.b.copy(S[r]), v.c.copy(pt.start)) : (t.a.copy(S[r]), t.b.copy(pt.start), t.c.copy(pt.end), v.a.copy(S[T]), v.b.copy(S[r]), v.c.copy(pt.end)), h.a.copy(S[B]), h.b.copy(pt.end), h.c.copy(pt.start), tn(t) || i.push(t), tn(v) || i.push(v), tn(h) && (i.splice(c, 1), c--, l--);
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
const Bo = 0, Po = 1, xs = 2, As = 3, bs = 4, Eo = 5, Co = 6, ke = 1e-10, Ms = 1e-15, Ts = 1e-10, _s = 1e-10, Kr = new bt(), Tn = new bt(), Jr = new U(), mr = new U(), to = new U(), He = new de(), Pn = new U(), ve = new U();
function Ss(a, e) {
  a.getNormal(Pn), e.getNormal(ve);
  const o = Pn.dot(ve);
  if (Math.abs(1 - Math.abs(o)) >= Ts)
    return !1;
  const i = Pn.dot(a.a), s = Pn.dot(e.a);
  return Math.abs(i - s) < _s;
}
function no(a, e, o, i) {
  let s = 0, c = 1;
  a.delta(Jr);
  const l = [e.a, e.b, e.c];
  for (let h = 0; h < 3; h++) {
    const g = l[h], w = l[(h + 1) % 3];
    mr.subVectors(w, g), to.crossVectors(o, mr), He.setFromNormalAndCoplanarPoint(to, g);
    const p = He.distanceToPoint(a.start), f = He.normal.dot(Jr);
    if (Math.abs(f) < Ms) {
      if (p < -ke)
        return null;
      continue;
    }
    const y = -p / f;
    if (f > 0 ? s = Math.max(s, y) : c = Math.min(c, y), s > c + ke)
      return null;
  }
  return c - s < ke ? null : (a.at(s, i.start), a.at(c, i.end), i);
}
function eo(a, e, o) {
  let i = 0;
  a.getNormal(Pn), e.getNormal(ve);
  const s = [e.a, e.b, e.c];
  for (let l = 0; l < 3; l++) {
    Tn.start.copy(s[l]), Tn.end.copy(s[(l + 1) % 3]);
    const h = no(Tn, a, Pn, Kr);
    h !== null && (i >= o.length && o.push(new bt()), o[i].copy(h), i++);
  }
  const c = [a.a, a.b, a.c];
  for (let l = 0; l < 3; l++) {
    Tn.start.copy(c[l]), Tn.end.copy(c[(l + 1) % 3]);
    const h = no(Tn, e, ve, Kr);
    h !== null && (i >= o.length && o.push(new bt()), o[i].copy(h), i++);
  }
  return i;
}
const _n = new or(), ro = new Ct(), oe = new bt(), qe = [], ie = new fn(() => new bt()), Sn = -1, In = 1, ue = -2, he = 2, On = 0, sn = 1, pr = 2;
let fe = null;
function oo(a) {
  fe = a;
}
function Ro(a, e, o = null) {
  a.getMidpoint(_n.origin), a.getNormal(_n.direction), o && (_n.origin.applyMatrix4(o), _n.direction.transformDirection(o));
  const i = e.raycastFirst(_n, go);
  return !!(i && _n.direction.dot(i.face.normal) > 0) ? Sn : In;
}
function Is(a, e) {
  const o = new Qr(), i = new Qr();
  return ie.clear(), ro.copy(a.matrixWorld).invert().multiply(e.matrixWorld), a.geometry.boundsTree.bvhcast(e.geometry.boundsTree, ro, {
    intersectsTriangles(s, c, l, h) {
      if (!tn(s) && !tn(c)) {
        const w = (Ss(s, c) ? eo(s, c, qe) : 0) > 2;
        if (w || s.intersectsTriangle(c, oe, !0)) {
          const f = l, y = h;
          if (o.add(f, y, w), i.add(y, f, w), w) {
            const u = eo(s, c, qe);
            for (let A = 0; A < u; A++) {
              const I = ie.getInstance().copy(qe[A]);
              o.addIntersectionEdge(f, I), i.addIntersectionEdge(y, I);
            }
          } else {
            const u = ie.getInstance().copy(oe), A = ie.getInstance().copy(oe);
            o.addIntersectionEdge(f, u), i.addIntersectionEdge(y, A);
          }
          fe && (fe.addEdge(oe), fe.addIntersectingTriangles(l, s, h, c));
        }
      }
      return !1;
    }
  }), { aIntersections: o, bIntersections: i };
}
function Do(a, e, o = !1) {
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
          const g = i[h].intersects;
          for (const w in g)
            s.has(w) || (s.add(w), c.push(g[w]));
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
  const { useGroups: l = !0 } = c, { aIntersections: h, bIntersections: g } = Is(a, e), w = [];
  let p = null, f;
  return f = l ? 0 : -1, ho(a, e, h, o, !1, s, f), uo(a, e, h, o, !1, i, s, f), o.findIndex((u) => u !== Co && u !== Eo) !== -1 && (s.forEach((u) => u.clearIndexMap()), f = l ? a.geometry.groups.length || 1 : -1, ho(e, a, g, o, !0, s, f), uo(e, a, g, o, !0, i, s, f)), s.forEach((u) => u.clearIndexMap()), hn.length = 0, {
    groups: w,
    materials: p
  };
}
function uo(a, e, o, i, s, c, l, h = 0) {
  Pt.copy(e.matrixWorld).invert().multiply(a.matrixWorld), an.copy(Pt).invert(), s ? St.copy(Pt) : St.identity();
  const g = St.determinant() < 0;
  mt.getNormalMatrix(St).multiplyScalar(g ? -1 : 1);
  const w = a.geometry.groupIndices, p = a.geometry.index, f = a.geometry.attributes.position, y = e.geometry.boundsTree, u = e.geometry.index, A = e.geometry.attributes.position, I = o.ids;
  for (let S = 0, B = I.length; S < B; S++) {
    const T = I[S], r = h === -1 ? 0 : w[T] + h, t = 3 * T;
    let v = t + 0, n = t + 1, E = t + 2;
    p && (v = p.getX(v), n = p.getX(n), E = p.getX(E)), Nt.a.fromBufferAttribute(f, v), Nt.b.fromBufferAttribute(f, n), Nt.c.fromBufferAttribute(f, E), s && (Nt.a.applyMatrix4(Pt), Nt.b.applyMatrix4(Pt), Nt.c.applyMatrix4(Pt)), c.reset(), c.initialize(Nt, v, n, E), ae.length = 0, co.clear(), Nt.getNormal(ao);
    const _ = o.coplanarSet.get(T);
    if (_)
      for (const b of _) {
        const P = 3 * b;
        let C = P + 0, R = P + 1, z = P + 2;
        u && (C = u.getX(C), R = u.getX(R), z = u.getX(z));
        const D = co.getInstance();
        D.a.fromBufferAttribute(A, C), D.b.fromBufferAttribute(A, R), D.c.fromBufferAttribute(A, z), s || (D.a.applyMatrix4(an), D.b.applyMatrix4(an), D.c.applyMatrix4(an)), ae.push(D);
      }
    if (c.addConstraintEdge) {
      const b = o.getIntersectionEdges(T);
      if (b)
        for (const P of b)
          c.addConstraintEdge(P);
      c.triangulate();
    } else {
      const P = o.intersectionSet.get(T);
      for (let C = 0, R = P.length; C < R; C++) {
        const z = P[C], D = _ && _.has(z), V = 3 * z;
        let F = V + 0, X = V + 1, L = V + 2;
        u && (F = u.getX(F), X = u.getX(X), L = u.getX(L)), cn.a.fromBufferAttribute(A, F), cn.b.fromBufferAttribute(A, X), cn.c.fromBufferAttribute(A, L), s || (cn.a.applyMatrix4(an), cn.b.applyMatrix4(an), cn.c.applyMatrix4(an)), c.splitByTriangle(cn, D);
      }
    }
    const { triangles: d, triangleIndices: x = [], triangleConnectivity: M = [] } = c;
    for (let b = 0, P = l.length; b < P; b++)
      l[b].initInterpolatedAttributeData(a.geometry, St, mt, v, n, E);
    se.clear();
    for (let b = 0, P = d.length; b < P; b++) {
      if (se.has(b))
        continue;
      const C = d[b], R = s ? null : Pt;
      let z = null;
      C.getMidpoint(so);
      for (let D = 0, V = ae.length; D < V; D++) {
        const F = ae[D];
        if (F.containsPoint(so)) {
          F.getNormal(lo), z = ao.dot(lo) > 0 ? he : ue;
          break;
        }
      }
      z === null && (z = Ro(C, y, R)), hn.length = 0, kt.length = 0;
      for (let D = 0, V = i.length; D < V; D++) {
        const F = Do(i[D], z, s);
        F !== pr && (hn.push(F), kt.push(l[D]));
      }
      if (kt.length !== 0) {
        const D = [b];
        for (; D.length > 0; ) {
          const V = D.pop();
          if (se.has(V))
            continue;
          se.add(V);
          const F = x[V];
          let X = null, L = null, $ = null;
          F && (X = F[0], L = F[1], $ = F[2]);
          const k = d[V];
          Nt.getBarycoord(k.a, Kt.a), Nt.getBarycoord(k.b, Kt.b), Nt.getBarycoord(k.c, Kt.c);
          for (let H = 0, q = kt.length; H < q; H++) {
            const Q = kt[H], W = hn[H] === On, G = g !== W;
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
  const g = e.geometry.boundsTree, w = a.geometry.groupIndices, p = a.geometry.index, y = a.geometry.attributes.position, u = [], A = a.geometry.halfEdges, I = new Set(o.ids), S = hr(a.geometry);
  for (let B = 0; B < S && I.size !== S; B++) {
    if (I.has(B))
      continue;
    I.add(B), u.push(B);
    const T = 3 * B;
    let r = T + 0, t = T + 1, v = T + 2;
    p && (r = p.getX(r), t = p.getX(t), v = p.getX(v)), Ut.a.fromBufferAttribute(y, r), Ut.b.fromBufferAttribute(y, t), Ut.c.fromBufferAttribute(y, v), s && (Ut.a.applyMatrix4(Pt), Ut.b.applyMatrix4(Pt), Ut.c.applyMatrix4(Pt));
    const n = Ro(Ut, g, s ? null : Pt);
    hn.length = 0, kt.length = 0;
    for (let E = 0, _ = i.length; E < _; E++) {
      const d = Do(i[E], n, s);
      d !== pr && (hn.push(d), kt.push(c[E]));
    }
    for (; u.length > 0; ) {
      const E = u.pop();
      for (let _ = 0; _ < 3; _++) {
        const d = A.getSiblingTriangleIndex(E, _);
        d !== -1 && !I.has(d) && (u.push(d), I.add(d));
      }
      if (kt.length !== 0) {
        const _ = 3 * E;
        let d = _ + 0, x = _ + 1, M = _ + 2;
        p && (d = p.getX(d), x = p.getX(x), M = p.getX(M));
        const b = l === -1 ? 0 : w[E] + l;
        if (Ut.a.fromBufferAttribute(y, d), Ut.b.fromBufferAttribute(y, x), Ut.c.fromBufferAttribute(y, M), !tn(Ut))
          for (let P = 0, C = kt.length; P < C; P++) {
            const R = kt[P], V = hn[P] === On !== h;
            R.appendIndexFromGeometry(a.geometry, St, mt, b, d, V), V ? (R.appendIndexFromGeometry(a.geometry, St, mt, b, M, V), R.appendIndexFromGeometry(a.geometry, St, mt, b, x, V)) : (R.appendIndexFromGeometry(a.geometry, St, mt, b, x, V), R.appendIndexFromGeometry(a.geometry, St, mt, b, M, V));
          }
      }
    }
  }
}
function Cs(a) {
  return a = ~~a, a + 4 - a % 4;
}
class Rs {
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
    const o = this.type, i = To() ? SharedArrayBuffer : ArrayBuffer, s = new o(new i(Cs(e * o.BYTES_PER_ELEMENT)));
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
const _t = new U(), Ge = new U(), Xe = new U(), We = new U(), ce = new $n(), Ds = new $n(), zs = new $n(), Vs = new $n();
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
class Ye extends Rs {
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
      const h = o[c], g = s[h], w = g.array.constructor;
      i[h] || (i[h] = new Ye(w)), i[h].setType(w), i[h].itemSize = g.itemSize, i[h].normalized = g.normalized;
    }
    for (const c in i)
      o.includes(c) || delete i[c];
  }
  // init and cache all the attribute data for the given indices so we can use it to append interpolated attribute data
  initInterpolatedAttributeData(e, o, i, s, c, l) {
    const { attributeData: h, interpolatedFields: g } = this, { attributes: w } = e;
    for (const p in h) {
      const f = w[p];
      if (!f)
        throw new Error(`CSG Operations: Attribute ${p} not available on geometry.`);
      let y, u, A;
      if (p === "position" ? (y = Ge.fromBufferAttribute(f, s).applyMatrix4(o), u = Xe.fromBufferAttribute(f, c).applyMatrix4(o), A = We.fromBufferAttribute(f, l).applyMatrix4(o)) : p === "normal" ? (y = Ge.fromBufferAttribute(f, s).applyNormalMatrix(i), u = Xe.fromBufferAttribute(f, c).applyNormalMatrix(i), A = We.fromBufferAttribute(f, l).applyNormalMatrix(i)) : p === "tangent" ? (y = Ge.fromBufferAttribute(f, s).transformDirection(o), u = Xe.fromBufferAttribute(f, c).transformDirection(o), A = We.fromBufferAttribute(f, l).transformDirection(o)) : (y = Ds.fromBufferAttribute(f, s), u = zs.fromBufferAttribute(f, c), A = Vs.fromBufferAttribute(f, l)), !g[p])
        g[p] = [y.clone(), u.clone(), A.clone()];
      else {
        const I = g[p];
        I[0].copy(y), I[1].copy(u), I[2].copy(A);
      }
    }
  }
  // push data from the given barycoord onto the geometry
  appendInterpolatedAttributeData(e, o, i = null, s = !1) {
    const { groupIndices: c, attributeData: l, interpolatedFields: h, forwardIndexMap: g, invertedIndexMap: w } = this;
    for (; c.length <= e; )
      c.push(new Ye(Uint32Array));
    const p = s ? w : g, f = c[e];
    if (i !== null && p.has(i))
      f.push(p.get(i));
    else {
      p.set(i, l.position.count), f.push(l.position.count);
      for (const y in h) {
        const u = l[y], A = y === "normal" || y === "tangent", I = s && A, S = u.itemSize, [B, T, r] = h[y];
        Fs(B, T, r, o, ce, A, I), fo(ce, S, u);
      }
    }
  }
  // append the given vertex index from the source geometry to this one
  appendIndexFromGeometry(e, o, i, s, c, l = !1) {
    const { groupIndices: h, attributeData: g, forwardIndexMap: w, invertedIndexMap: p } = this;
    for (; h.length <= s; )
      h.push(new Ye(Uint32Array));
    const f = l ? p : w, y = h[s];
    if (c !== null && f.has(c))
      y.push(f.get(c));
    else {
      f.set(c, g.position.count), y.push(g.position.count);
      const { attributes: u } = e;
      for (const A in g) {
        const I = g[A], S = u[A];
        if (!S)
          throw new Error(`CSG Operations: Attribute ${A} not available on geometry.`);
        const B = S.itemSize;
        A === "position" ? (_t.fromBufferAttribute(S, c).applyMatrix4(o), I.push(_t.x, _t.y, _t.z)) : A === "normal" ? (_t.fromBufferAttribute(S, c).applyNormalMatrix(i), l && _t.multiplyScalar(-1), I.push(_t.x, _t.y, _t.z)) : A === "tangent" ? (_t.fromBufferAttribute(S, c).transformDirection(o), l && _t.multiplyScalar(-1), I.push(_t.x, _t.y, _t.z)) : (ce.fromBufferAttribute(S, c), fo(ce, B, I));
      }
    }
  }
  buildGeometry(e, o) {
    let i = !1;
    const { groupIndices: s, attributeData: c } = this, { attributes: l, index: h } = e;
    for (const p in c) {
      const f = c[p], { type: y, itemSize: u, normalized: A, length: I, count: S } = f, B = f.array.buffer;
      let T = l[p];
      (!T || T.count < S || T.array.type !== y) && (T = new pe(new y(I), u, A), e.setAttribute(p, T), i = !0), T.array.set(new y(B, 0, I), 0), T.needsUpdate = !0;
    }
    const g = s.reduce((p, f) => f.count + p, 0);
    (!e.index || h.count < g || h.array.type !== Uint32Array) && (e.setIndex(new pe(new Uint32Array(g), 1)), i = !0), e.clearGroups();
    let w = 0;
    for (let p = 0, f = Math.min(o.length, s.length); p < f; p++) {
      const { index: y, materialIndex: u } = o[p], { count: A } = s[y], I = s[y].array.buffer;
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
      attributes: g,
      useGroups: w,
      consolidateGroups: p,
      removeUnusedMaterials: f,
      debug: y
    } = this;
    for (; h.length < s.length; )
      h.push(new Ns());
    s.forEach((r, t) => {
      h[t].initFromGeometry(e.geometry, g), Us(r.geometry, g);
    }), y.init(), Es(e, o, i, l, h, { useGroups: w }), y.complete();
    const u = this.getGroupRanges(e.geometry), A = po(u, e.material), I = this.getGroupRanges(o.geometry), S = po(I, o.material);
    I.forEach((r) => r.materialIndex += A.length);
    const B = [...A, ...S];
    let T = [...u, ...I].map((r, t) => ({ ...r, index: t }));
    return w ? w && p && (T = Ls(T, B), T.sort((r, t) => r.materialIndex - t.materialIndex)) : T = [{ start: 0, count: 1 / 0, index: 0, materialIndex: 0 }], s.forEach((r, t) => {
      const v = r.geometry;
      h[t].buildGeometry(v, T), e.matrixWorld.decompose(r.position, r.quaternion, r.scale), r.updateMatrix(), r.matrixWorld.copy(e.matrixWorld), w ? (r.material = B, p && $s(v.groups), f && (r.material = Os(v.groups, B))) : r.material = B[0];
    }), c ? s : s[0];
  }
  // TODO: fix
  evaluateHierarchy(e, o = new we()) {
    e.updateMatrixWorld(!0);
    const i = (c, l) => {
      const h = c.children;
      for (let g = 0, w = h.length; g < w; g++) {
        const p = h[g];
        p.isOperationGroup ? i(p, l) : l(p);
      }
    }, s = (c) => {
      const l = c.children;
      let h = !1;
      for (let w = 0, p = l.length; w < p; w++) {
        const f = l[w];
        h = s(f) || h;
      }
      const g = c.isDirty();
      if (g && c.markUpdated(), h && !c.isOperationGroup) {
        let w;
        return i(c, (p) => {
          w ? w = this.evaluate(w, p, p.operation) : w = this.evaluate(c, p, p.operation);
        }), c._cachedGeometry = w.geometry, c._cachedMaterials = w.material, !0;
      } else
        return h || g;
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
    const s = !!i.userData.__baseCastShadow;
    if (e === "high") {
      i.castShadow = s;
      return;
    }
    const c = String(i.userData?.componentId ?? ""), l = /hull|superstructure|bridge|funnel|derrick|accommodation|pontoon|column|deck_box|cargo|hangar/i.test(c) || /^TJ-(HULL|SUP|DREDGE-001|DREDGE-002|SPUD)/i.test(c), h = i.isInstancedMesh && i.count > 180;
    if (e === "medium") {
      i.castShadow = s && !h && !/decal|detail|rail|boat/i.test(i.name);
      return;
    }
    i.castShadow = s && l && !h;
  });
}
function oa(a = "CONTRACT_FRAME") {
  const e = new N.Group();
  return e.name = a, e.quaternion.copy(yr), e;
}
function ia(a) {
  const e = Math.max(0, Math.min(1, a));
  return e * e * (3 - 2 * e);
}
function sa(a, e, o = !0) {
  const i = a.length, s = [], c = [];
  for (let h = 0; h < i - 1; h++) {
    const g = a[h + 1] - a[h];
    s.push(g), c.push((e[h + 1] - e[h]) / (g || 1e-12));
  }
  const l = new Array(i).fill(0);
  l[0] = c[0], l[i - 1] = c[i - 2];
  for (let h = 1; h < i - 1; h++)
    if (c[h - 1] * c[h] <= 0) l[h] = 0;
    else {
      const g = 2 * s[h] + s[h - 1], w = s[h] + 2 * s[h - 1];
      l[h] = (g + w) / (g / c[h - 1] + w / c[h]);
    }
  return (h) => {
    if (o) {
      if (h <= a[0]) return e[0];
      if (h >= a[i - 1]) return e[i - 1];
    }
    let g = 0, w = i - 2;
    for (; g < w; ) {
      const u = g + w + 1 >> 1;
      a[u] <= h ? g = u : w = u - 1;
    }
    const p = Math.max(0, Math.min(1, (h - a[g]) / (s[g] || 1e-12))), f = p * p, y = f * p;
    return (2 * y - 3 * f + 1) * e[g] + (y - 2 * f + p) * s[g] * l[g] + (-2 * y + 3 * f) * e[g + 1] + (y - f) * s[g] * l[g + 1];
  };
}
function aa(a, e) {
  const o = Array.isArray(a) ? new N.Vector3(...a) : a.clone(), i = Array.isArray(e) ? new N.Vector3(...e) : e.clone();
  if (o.lengthSq() < 1e-16 || i.lengthSq() < 1e-16) return new N.Quaternion();
  if (o.normalize(), i.normalize(), o.dot(i) < -0.999999) {
    const c = Math.abs(o.x) < 0.8 ? new N.Vector3(1, 0, 0) : new N.Vector3(0, 1, 0), l = o.clone().cross(c).normalize();
    return new N.Quaternion().setFromAxisAngle(l, Math.PI);
  }
  return new N.Quaternion().setFromUnitVectors(o, i);
}
function ca(a, e = "Z") {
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
function la(a) {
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
    for (let y = 0; y < w.length; y++) {
      const u = i[w[y]], A = i[w[(y + 1) % w.length]];
      if (u === A) continue;
      const I = u < A ? `${u}|${A}` : `${A}|${u}`;
      f.push(I);
      let S = s.get(I);
      S || (S = [], s.set(I, S)), S.push({ fi: p, ka: u, kb: A });
    }
    return f;
  });
  if (!s.size) return e;
  const l = e.map((w) => [...w]), h = new Uint8Array(e.length), g = (w, p, f) => {
    for (let y = 0; y < w.length; y++) {
      const u = i[w[y]], A = i[w[(y + 1) % w.length]];
      if (u === p && A === f) return !0;
    }
    return !1;
  };
  for (let w = 0; w < e.length; w++) {
    if (h[w]) continue;
    h[w] = 1;
    const p = [w], f = [w];
    let y = !0;
    for (let B = 0; B < p.length; B++) {
      const T = p[B];
      for (const r of c[T]) {
        const t = s.get(r);
        if (t.length !== 2) {
          y = !1;
          continue;
        }
        const v = t[0].fi === T ? t[1] : t[0];
        h[v.fi] || (h[v.fi] = 1, g(l[T], v.ka, v.kb) && l[v.fi].reverse(), p.push(v.fi), f.push(v.fi));
      }
    }
    if (!y) {
      for (const B of f) l[B] = [...e[B]];
      continue;
    }
    const u = a[l[f[0]][0]][0], A = a[l[f[0]][0]][1], I = a[l[f[0]][0]][2];
    let S = 0;
    for (const B of f) {
      const T = l[B], r = a[T[0]][0] - u, t = a[T[0]][1] - A, v = a[T[0]][2] - I;
      for (let n = 1; n < T.length - 1; n++) {
        const E = a[T[n]][0] - u, _ = a[T[n]][1] - A, d = a[T[n]][2] - I, x = a[T[n + 1]][0] - u, M = a[T[n + 1]][1] - A, b = a[T[n + 1]][2] - I, P = _ * b - d * M, C = d * x - E * b, R = E * M - _ * x;
        S += (r * P + t * C + v * R) / 6;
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
    const h = a[e[l]], g = a[e[(l + 1) % e.length]];
    o += (h[1] - g[1]) * (h[2] + g[2]), i += (h[2] - g[2]) * (h[0] + g[0]), s += (h[0] - g[0]) * (h[1] + g[1]);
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
  const l = new N.Vector3().crossVectors(c, i).normalize(), h = new N.Vector3().crossVectors(i, l).normalize(), g = [];
  for (let f = 0; f < e.length; f++) {
    const y = new N.Vector3(...a[e[f]]).sub(s);
    g.push(new N.Vector2(y.dot(l), y.dot(h)));
  }
  let w = 0;
  for (let f = 0; f < g.length; f++) {
    const y = g[f], u = g[(f + 1) % g.length];
    w += y.x * u.y - u.x * y.y;
  }
  const p = N.ShapeUtils.triangulateShape(g, []);
  if (!p.length) {
    const f = [];
    for (let y = 1; y + 1 < e.length; y++) f.push([0, y, y + 1]);
    return f;
  }
  return w < 0 ? p.map(([f, y, u]) => [f, u, y]) : p;
}
function ua(a, e, o = {}) {
  const i = e.filter((t) => t.length >= 3);
  if (!a.length || !i.length) return new N.BufferGeometry();
  const s = (t) => Array.isArray(o.smooth) ? !!o.smooth[t] : !!o.smooth, c = (t) => o.matIndices ? o.matIndices[t] ?? 0 : 0, l = i.map((t) => zo(a, t)), h = new Float64Array(a.length * 3);
  let g = !1;
  for (let t = 0; t < i.length; t++) {
    if (!s(t)) continue;
    g = !0;
    const v = i[t], [n, E, _] = l[t];
    for (let d = 0; d < v.length; d++) {
      const x = a[v[d]], M = a[v[(d + v.length - 1) % v.length]], b = a[v[(d + 1) % v.length]], P = M[0] - x[0], C = M[1] - x[1], R = M[2] - x[2], z = b[0] - x[0], D = b[1] - x[1], V = b[2] - x[2], F = Math.hypot(P, C, R), X = Math.hypot(z, D, V);
      if (F < 1e-12 || X < 1e-12) continue;
      const L = Math.max(-1, Math.min(1, (P * z + C * D + R * V) / (F * X))), $ = Math.acos(L), k = v[d] * 3;
      h[k] += n * $, h[k + 1] += E * $, h[k + 2] += _ * $;
    }
  }
  const w = new Float32Array(a.length * 3);
  if (g)
    for (let t = 0; t < a.length; t++) {
      const v = Math.hypot(h[t * 3], h[t * 3 + 1], h[t * 3 + 2]) || 1;
      w[t * 3] = h[t * 3] / v, w[t * 3 + 1] = h[t * 3 + 1] / v, w[t * 3 + 2] = h[t * 3 + 2] / v;
    }
  const p = /* @__PURE__ */ new Map(), f = (t) => {
    let v = p.get(t);
    return v || (v = { pos: [], nor: [], uv: [] }, p.set(t, v)), v;
  }, y = [[1, 2], [0, 2], [0, 1]];
  for (let t = 0; t < i.length; t++) {
    const v = i[t], n = l[t], E = s(t), _ = c(t), d = f(_), x = o.uvs?.[t] ?? null;
    let M = 0, b = 1, P = 8, C = 8;
    if (!x && o.surfaceTileM) {
      const z = [Math.abs(n[0]), Math.abs(n[1]), Math.abs(n[2])], D = z[0] >= z[1] && z[0] >= z[2] ? 0 : z[1] >= z[2] ? 1 : 2;
      [M, b] = y[D];
      const V = typeof o.surfaceTileM == "function" ? o.surfaceTileM(_) : o.surfaceTileM;
      P = V[0], C = V[1];
    }
    const R = Ws(a, v, n);
    for (const z of R)
      for (const D of z) {
        const V = v[D], F = a[V];
        d.pos.push(F[0], F[1], F[2]), E ? d.nor.push(w[V * 3], w[V * 3 + 1], w[V * 3 + 2]) : d.nor.push(n[0], n[1], n[2]), x && x[D] ? d.uv.push(x[D][0], x[D][1]) : o.surfaceTileM ? d.uv.push(F[M] / P, F[b] / C) : d.uv.push(0, 0);
      }
  }
  let u = 0;
  for (const t of p.values()) u += t.pos.length / 3;
  const A = new Float32Array(u * 3), I = new Float32Array(u * 3), S = new Float32Array(u * 2), B = new N.BufferGeometry(), T = [...p.keys()].sort((t, v) => t - v);
  let r = 0;
  for (const t of T) {
    const v = p.get(t), n = v.pos.length / 3;
    A.set(v.pos, r * 3), I.set(v.nor, r * 3), S.set(v.uv, r * 2), (T.length > 1 || T[0] !== 0) && B.addGroup(r, n, t), r += n;
  }
  return B.setAttribute("position", new N.BufferAttribute(A, 3)), B.setAttribute("normal", new N.BufferAttribute(I, 3)), B.setAttribute("uv", new N.BufferAttribute(S, 2)), B.computeBoundingSphere(), B;
}
function ha(a, e, o, i) {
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
  const g = s - h, w = c - h, p = l - h, f = [], y = [
    [-1, -1, -1],
    [1, -1, -1],
    [1, 1, -1],
    [-1, 1, -1],
    [-1, -1, 1],
    [1, -1, 1],
    [1, 1, 1],
    [-1, 1, 1]
  ];
  for (const [S, B, T] of y)
    f.push([S * g, B * c, T * l]), f.push([S * s, B * w, T * l]), f.push([S * s, B * c, T * p]);
  const u = (S, B) => S * 3 + B, A = [
    // 6 inset faces
    [u(0, 2), u(3, 2), u(2, 2), u(1, 2)]
    // -Z? Wait: these are actually on ±Z if inset on Z? Wait: idx(k,2) has z=±iz, NOT ±hz!
  ];
  A.length = 0, A.push([u(0, 0), u(3, 0), u(3, 1), u(2, 1), u(2, 0), u(1, 0), u(1, 1), u(0, 1)].reverse()), A.length = 0, A.push([u(0, 1), u(0, 0), u(1, 0), u(1, 1), u(2, 1), u(2, 0), u(3, 0), u(3, 1)].reverse()), A.push([u(4, 1), u(4, 0), u(5, 0), u(5, 1), u(6, 1), u(6, 0), u(7, 0), u(7, 1)]), A.push([u(0, 0), u(0, 2), u(4, 2), u(4, 0), u(5, 0), u(5, 2), u(1, 2), u(1, 0)]), A.push([u(3, 0), u(2, 0), u(2, 2), u(6, 2), u(6, 0), u(7, 0), u(7, 2), u(3, 2)]), A.push([u(0, 2), u(0, 1), u(3, 1), u(3, 2), u(7, 2), u(7, 1), u(4, 1), u(4, 2)]), A.push([u(1, 1), u(1, 2), u(5, 2), u(5, 1), u(6, 1), u(6, 2), u(2, 2), u(2, 1)]), f.length = 0;
  for (const [S, B, T] of y)
    f.push([S * s, B * w, T * p]), f.push([S * g, B * c, T * p]), f.push([S * g, B * w, T * l]);
  A.length = 0, A.push([u(0, 2), u(3, 2), u(2, 2), u(1, 2)]), A.push([u(4, 2), u(5, 2), u(6, 2), u(7, 2)]), A.push([u(0, 1), u(1, 1), u(5, 1), u(4, 1)]), A.push([u(3, 1), u(7, 1), u(6, 1), u(2, 1)]), A.push([u(0, 0), u(4, 0), u(7, 0), u(3, 0)]), A.push([u(1, 0), u(2, 0), u(6, 0), u(5, 0)]), A.push([u(0, 0), u(0, 2), u(0, 1)]), A.push([u(1, 0), u(1, 1), u(1, 2)]), A.push([u(2, 0), u(2, 2), u(2, 1)]), A.push([u(3, 0), u(3, 1), u(3, 2)]), A.push([u(4, 0), u(4, 1), u(4, 2)]), A.push([u(5, 0), u(5, 2), u(5, 1)]), A.push([u(6, 0), u(6, 1), u(6, 2)]), A.push([u(7, 0), u(7, 2), u(7, 1)]), A.push([u(0, 1), u(0, 2), u(1, 2), u(1, 1)]), A.push([u(3, 2), u(3, 1), u(2, 1), u(2, 2)]), A.push([u(4, 2), u(4, 1), u(5, 1), u(5, 2)]), A.push([u(7, 1), u(7, 2), u(6, 2), u(6, 1)]), A.push([u(0, 2), u(0, 0), u(3, 0), u(3, 2)]), A.push([u(1, 0), u(1, 2), u(2, 2), u(2, 0)]), A.push([u(4, 0), u(4, 2), u(7, 2), u(7, 0)]), A.push([u(5, 2), u(5, 0), u(6, 0), u(6, 2)]), A.push([u(0, 0), u(0, 1), u(4, 1), u(4, 0)]), A.push([u(1, 1), u(1, 0), u(5, 0), u(5, 1)]), A.push([u(3, 1), u(3, 0), u(7, 0), u(7, 1)]), A.push([u(2, 0), u(2, 1), u(6, 1), u(6, 0)]);
  const I = yo(f, a, i);
  return { verts: I, faces: Xs(I, A) };
}
function yo(a, e, o) {
  const i = new N.Vector3(), s = o instanceof N.Quaternion ? o : o ? new N.Quaternion().setFromRotationMatrix(new N.Matrix4().setFromMatrix3(o)) : null;
  return a.map((c) => (i.set(c[0], c[1], c[2]), s && i.applyQuaternion(s), [i.x + e[0], i.y + e[1], i.z + e[2]]));
}
function fa(a, e, o, i = -1) {
  const s = a.map(() => [0, 0, 0]);
  for (const f of e) {
    const y = zo(a, f);
    for (const u of f)
      s[u][0] += y[0], s[u][1] += y[1], s[u][2] += y[2];
  }
  const c = (i + 1) * 0.5 * o, l = (i - 1) * 0.5 * o, h = [];
  for (let f = 0; f < a.length; f++) {
    const y = Math.hypot(s[f][0], s[f][1], s[f][2]) || 1, u = s[f][0] / y, A = s[f][1] / y, I = s[f][2] / y;
    h.push([a[f][0] + u * c, a[f][1] + A * c, a[f][2] + I * c]);
  }
  const g = a.length;
  for (let f = 0; f < g; f++) {
    const y = Math.hypot(s[f][0], s[f][1], s[f][2]) || 1, u = s[f][0] / y, A = s[f][1] / y, I = s[f][2] / y;
    h.push([a[f][0] + u * l, a[f][1] + A * l, a[f][2] + I * l]);
  }
  const w = [], p = /* @__PURE__ */ new Map();
  for (const f of e) {
    w.push([...f]), w.push([...f].reverse().map((y) => y + g));
    for (let y = 0; y < f.length; y++) {
      const u = f[y], A = f[(y + 1) % f.length], I = `${A}_${u}`;
      p.has(I) ? p.delete(I) : p.set(`${u}_${A}`, [u, A]);
    }
  }
  for (const [f, y] of p.values())
    w.push([f, f + g, y + g, y]);
  return { verts: h, faces: w };
}
function pa(a, e = 0) {
  const o = a.index ? a.toNonIndexed() : a, i = o.getAttribute("position"), s = o.getAttribute("normal"), c = o.getAttribute("uv"), l = [], h = [], g = [], w = (A) => [
    i.getX(A),
    i.getY(A),
    i.getZ(A),
    s ? s.getX(A) : 0,
    s ? s.getY(A) : 0,
    s ? s.getZ(A) : 1,
    c ? c.getX(A) : 0,
    c ? c.getY(A) : 0
  ], p = (A) => {
    l.push(A[0], A[1], A[2]), h.push(A[3], A[4], A[5]), g.push(A[6], A[7]);
  }, f = (A, I, S) => {
    const B = A[3] + (I[3] - A[3]) * S, T = A[4] + (I[4] - A[4]) * S, r = A[5] + (I[5] - A[5]) * S, t = Math.hypot(B, T, r) || 1;
    return [
      A[0] + (I[0] - A[0]) * S,
      A[1] + (I[1] - A[1]) * S,
      e,
      B / t,
      T / t,
      r / t,
      A[6] + (I[6] - A[6]) * S,
      A[7] + (I[7] - A[7]) * S
    ];
  }, y = (A, I) => {
    const S = [];
    for (let B = 0; B < A.length; B++) {
      const T = A[B], r = A[(B + 1) % A.length], t = T[2] - e, v = r[2] - e, n = I ? t >= -1e-7 : t <= 1e-7, E = I ? v >= -1e-7 : v <= 1e-7;
      n && E ? S.push(r) : n && !E ? S.push(f(T, r, t / (t - v || 1e-12))) : !n && E && (S.push(f(T, r, t / (t - v || 1e-12))), S.push(r));
    }
    for (let B = 1; B + 1 < S.length; B++)
      p(S[0]), p(S[B]), p(S[B + 1]);
  };
  for (let A = 0; A < i.count; A += 3) {
    const I = w(A), S = w(A + 1), B = w(A + 2), T = I[2] - e, r = S[2] - e, t = B[2] - e;
    T >= 0 && r >= 0 && t >= 0 || T <= 0 && r <= 0 && t <= 0 ? (p(I), p(S), p(B)) : (y([I, S, B], !0), y([I, S, B], !1));
  }
  const u = new N.BufferGeometry();
  return u.setAttribute("position", new N.Float32BufferAttribute(l, 3)), u.setAttribute("normal", new N.Float32BufferAttribute(h, 3)), u.setAttribute("uv", new N.Float32BufferAttribute(g, 2)), u.computeBoundingSphere(), o !== a && o.dispose(), u;
}
function ya(a, e, o) {
  const i = (w) => {
    const p = w.clone();
    return p.getAttribute("normal") || p.computeVertexNormals(), p.getAttribute("uv") || p.setAttribute("uv", new N.BufferAttribute(new Float32Array(p.getAttribute("position").count * 2), 2)), p;
  }, s = new we(i(a)), c = new we(i(e));
  s.updateMatrixWorld(), c.updateMatrixWorld();
  const l = new ks();
  l.attributes = ["position", "normal"], l.useGroups = !1;
  const g = l.evaluate(s, c, o === "union" ? Bo : Po).geometry;
  return s.geometry.dispose(), c.geometry.dispose(), g;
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
function ga(a, e, o, i, s, c = 0.65, l = 256) {
  const h = Ys(e.seed), g = [];
  for (const [D, V] of [[1, 0.5], [2, 0.27], [4, 0.13], [9, 0.07]])
    for (let F = 0; F < 5; F++) {
      const X = 1 + Math.floor(h() * (D + 1)), L = 1 + Math.floor(h() * (D + 1)), $ = h() * ln, k = new Float32Array(l), H = new Float32Array(l), q = new Float32Array(l), Q = new Float32Array(l);
      for (let O = 0; O < l; O++) {
        const W = ln * X * (O / l) + $, G = ln * L * (O / l);
        k[O] = Math.sin(W), H[O] = Math.cos(W), q[O] = Math.sin(G), Q[O] = Math.cos(G);
      }
      g.push({ amp: V / 5, su: k, cu: H, sv: q, cv: Q });
    }
  const w = g.length, p = new Float32Array(w), f = new Float32Array(w * l), y = new Float32Array(w * l);
  for (let D = 0; D < w; D++)
    p[D] = g[D].amp, f.set(g[D].su, D * l), y.set(g[D].cu, D * l);
  const [u, A] = e.panels_per_tile, I = 1 / l, S = o[0], B = o[1], T = o[2], r = new Uint8Array(l * l * 4), t = new Uint8Array(l * l * 4), v = new Uint8Array(l * l * 4), n = new Float32Array(l * l), E = Math.round(i * 255), _ = new Float32Array(w), d = new Float32Array(w), x = new Float32Array(l), M = new Float32Array(l);
  for (let D = 0; D < l; D++) {
    const V = D * I;
    x[D] = Math.sin(ln * V * 23), M[D] = Math.cos(ln * V * 23);
  }
  for (let D = 0; D < l; D++) {
    const V = D * I, F = A ? Math.exp(-((Math.sin(Math.PI * V * A) / 0.025) ** 2)) : 0, X = 0.1 * Math.floor(V * A), L = Math.sin(Math.PI * V), $ = L * L, k = ln * 0.035 * Math.sin(V * 5), H = Math.sin(k) * $, q = Math.cos(k) * $;
    for (let O = 0; O < w; O++)
      _[O] = p[O] * g[O].cv[D], d[O] = p[O] * g[O].sv[D];
    const Q = D * l;
    for (let O = 0; O < l; O++) {
      const W = O * I;
      let G = 0;
      for (let nt = 0; nt < w; nt++) {
        const it = nt * l + O;
        G += _[nt] * f[it] + d[nt] * y[it];
      }
      const Y = h() - 0.5, j = u ? Math.exp(-((Math.sin(Math.PI * (W * u + X)) / 0.025) ** 2)) : 0, gt = j > F ? j : F, tt = x[O] * q + M[O] * H, J = Q + O, Z = J * 4, K = 1 + e.color_variation * G + e.fine_color * Y + e.weld_color * gt + e.streak_color * tt, m = S * K, Gt = B * K, ot = T * K;
      r[Z] = je[Math.round(Math.min(1, Math.max(0, m)) * En)], r[Z + 1] = je[Math.round(Math.min(1, Math.max(0, Gt)) * En)], r[Z + 2] = je[Math.round(Math.min(1, Math.max(0, ot)) * En)], r[Z + 3] = 255;
      const et = Math.min(0.95, Math.max(0.05, s + e.rough_variation * G + 0.015 * Y + 0.025 * gt));
      t[Z] = 255, t[Z + 1] = Math.round(et * 255), t[Z + 2] = E, t[Z + 3] = 255, n[J] = e.height_m * (0.5 * G + 0.025 * Y + 0.4 * gt);
    }
  }
  const b = e.tile_m[0] * I, P = e.tile_m[1] * I, C = -0.5 / b, R = -0.5 / P;
  for (let D = 0; D < l; D++) {
    const V = (D + 1) % l * l, F = (D + l - 1) % l * l, X = D * l;
    for (let L = 0; L < l; L++) {
      const k = (X + L) * 4, H = (n[X + (L + 1) % l] - n[X + (L + l - 1) % l]) * C, q = (n[V + L] - n[F + L]) * R, Q = 127.5 / Math.hypot(H, q, 1);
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
function wa(a, e, o, i, s, c, l, h, g = 0.025, w = 24, p = 6) {
  const y = Math.max(128, Math.round(s * 96)), u = Math.max(64, Math.round(c * 96)), A = Zs(y, u, (_) => {
    _.clearRect(0, 0, y, u), _.textAlign = "center", _.textBaseline = "middle";
    for (const d of l)
      _.fillStyle = d.color ?? "#f0efe2", _.font = `${d.weight ? d.weight + " " : ""}${Math.round(d.sizePx * (u / c))}px ${d.font}`, _.save(), _.translate(y / 2, d.yFrac * u), _.scale(d.scaleX ?? 1, 1), _.fillText(d.text, 0, 0), _.restore();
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
  }), S = o - s / 2, B = o + s / 2, T = i - c / 2, r = [], t = [], v = [];
  for (let _ = 0; _ <= w; _++) {
    const d = S + s * _ / w;
    for (let x = 0; x <= p; x++) {
      const M = T + c * x / p, b = e * (h(d, M) + g);
      r.push(d, b, M), t.push(e > 0 ? (B - d) / s : (d - S) / s, (M - T) / c);
    }
  }
  for (let _ = 0; _ < w; _++)
    for (let d = 0; d < p; d++) {
      const x = _ * (p + 1) + d, M = (_ + 1) * (p + 1) + d;
      e > 0 ? v.push(x, M + 1, M, x, x + 1, M + 1) : v.push(x, M, M + 1, x, M + 1, x + 1);
    }
  const n = new N.BufferGeometry();
  n.setAttribute("position", new N.Float32BufferAttribute(r, 3)), n.setAttribute("uv", new N.Float32BufferAttribute(t, 2)), n.setIndex(v), n.computeVertexNormals();
  const E = new N.Mesh(n, I);
  return E.name = a, E;
}
function va(a, e, o, i) {
  const s = new N.InstancedMesh(e, o, i.length);
  s.name = a, s.castShadow = !0, s.receiveShadow = !0;
  for (let c = 0; c < i.length; c++) s.setMatrixAt(c, i[c]);
  return s.instanceMatrix.needsUpdate = !0, s.computeBoundingSphere(), s;
}
function da(a, e, o, i, s) {
  const c = new N.Vector3(...a), l = new N.Vector3(...e), h = l.clone().sub(c);
  if (h.lengthSq() < 1e-14) return { verts: [], faces: [] };
  h.normalize();
  const g = Math.abs(h.z) < 0.9 ? new N.Vector3(0, 0, 1) : new N.Vector3(1, 0, 0), w = new N.Vector3().crossVectors(h, g).normalize(), p = new N.Vector3().crossVectors(h, w), f = [];
  for (const [u, A] of [[c, o], [l, i]])
    for (let I = 0; I < s; I++) {
      const S = ln * I / s, B = Math.cos(S) * A, T = Math.sin(S) * A;
      f.push([u.x + w.x * B + p.x * T, u.y + w.y * B + p.y * T, u.z + w.z * B + p.z * T]);
    }
  const y = [
    Array.from({ length: s }, (u, A) => s - 1 - A),
    Array.from({ length: s }, (u, A) => s + A)
  ];
  for (let u = 0; u < s; u++) {
    const A = (u + 1) % s;
    y.push([u, A, A + s, u + s]);
  }
  return { verts: f, faces: y };
}
function xa(a) {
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
async function Aa(a) {
  const e = new Oo();
  a.root.updateMatrixWorld(!0);
  const o = [], i = /* @__PURE__ */ new Map(), s = ["map", "normalMap", "roughnessMap", "metalnessMap", "emissiveMap", "aoMap"];
  a.root.traverse((c) => {
    const l = c.material;
    if (!l) return;
    const h = Array.isArray(l) ? l : [l];
    for (const g of h) {
      const w = g;
      for (const p of s) {
        const f = w[p];
        if (f instanceof N.DataTexture) {
          let y = i.get(f);
          if (!y) {
            const u = js(f);
            if (!u) continue;
            y = u, i.set(f, y);
          }
          o.push({ mat: w, slot: p, orig: f }), w[p] = y;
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
  ua as b,
  va as c,
  ea as d,
  Aa as e,
  ya as f,
  oa as g,
  xa as h,
  ms as i,
  ha as j,
  da as k,
  na as l,
  la as m,
  ga as n,
  Xs as o,
  sa as p,
  pa as q,
  aa as r,
  ia as s,
  ca as t,
  fa as u,
  wa as v,
  Po as w,
  ra as x
};
