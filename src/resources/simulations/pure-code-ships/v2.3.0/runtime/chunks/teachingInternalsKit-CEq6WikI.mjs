import * as V from "three";
import { Box3 as Gt, Matrix4 as Rt, BufferAttribute as de, Vector3 as L, Line3 as At, Plane as Ae, Vector2 as Qt, Triangle as Pt, BackSide as Oo, DoubleSide as xo, REVISION as bo, Ray as ar, FrontSide as xr, Vector4 as qn, Mesh as ko, Matrix3 as $o } from "three";
function qo(a) {
  let e = 0;
  return a.traverse((o) => {
    const r = o;
    if (!r.isMesh || !r.geometry) return;
    const s = r.geometry, c = r.isInstancedMesh ? r.count : 1, l = s.index ? s.index.count / 3 : (s.getAttribute("position")?.count ?? 0) / 3;
    e += Math.round(l * c);
  }), e;
}
class ra {
  constructor() {
    this.entries = /* @__PURE__ */ new Map(), this.order = [], this.highlightedId = null, this.originalEmissives = /* @__PURE__ */ new Map(), this.faultIdsKey = "", this.faultOriginalEmissives = /* @__PURE__ */ new Map();
  }
  register(e, o, r, s, c = [0, 0, 0], l, h = "runtime") {
    s.name || (s.name = e), s.traverse((g) => {
      g.userData.componentId = e, g.userData.usageTag = h;
    });
    const y = {
      id: e,
      label: o,
      category: r,
      object: s,
      basePosition: s.position.clone(),
      explodeOffset: new V.Vector3(...c),
      pivot: l,
      triangleCount: qo(s),
      visible: s.visible,
      usageTag: h
    };
    return this.entries.set(e, y), this.order.includes(e) || this.order.push(e), y;
  }
  list() {
    return this.order.map((e) => this.entries.get(e));
  }
  get(e) {
    return this.entries.get(e);
  }
  setExplode(e) {
    const o = Math.max(0, Math.min(1, e));
    for (const r of this.entries.values())
      r.object.position.copy(r.basePosition).addScaledVector(r.explodeOffset, o);
  }
  setVisible(e, o) {
    const r = this.entries.get(e);
    r && (r.visible = o, r.object.visible = o);
  }
  isolate(e) {
    for (const o of this.entries.values()) {
      const r = e === null || o.id === e;
      o.visible = r, o.object.visible = r;
    }
  }
  highlight(e) {
    if (this.highlightedId === e) return;
    for (const [r, s] of this.originalEmissives.entries())
      r.emissive.setHex(s.color), r.emissiveIntensity = s.intensity;
    if (this.originalEmissives.clear(), this.highlightedId = e, !e) return;
    const o = this.entries.get(e);
    o && o.object.traverse((r) => {
      const s = r;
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
    const o = Array.from(new Set(e.filter(Boolean))).sort(), r = o.join("|");
    if (this.faultIdsKey !== r) {
      for (const [s, c] of this.faultOriginalEmissives.entries())
        s.emissive.setHex(c.color), s.emissiveIntensity = c.intensity;
      if (this.faultOriginalEmissives.clear(), this.faultIdsKey = r, o.length !== 0)
        for (const s of o)
          for (const [c, l] of this.entries.entries()) {
            if (c !== s && !c.startsWith(`${s}@`)) continue;
            l.object.traverse((y) => {
              const g = y;
              if (!g.isMesh) return;
              const f = Array.isArray(g.material) ? g.material : [g.material];
              for (const p of f)
                if (p && "emissive" in p && p.emissive) {
                  const d = p;
                  this.faultOriginalEmissives.has(d) || this.faultOriginalEmissives.set(d, {
                    color: d.emissive.getHex(),
                    intensity: d.emissiveIntensity
                  }), d.emissive.setHex(16734751), d.emissiveIntensity = Math.max(d.emissiveIntensity, 0.72);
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
function Go(a, e) {
  const o = a;
  for (const r of ["map", "roughnessMap", "metalnessMap", "normalMap", "aoMap", "emissiveMap", "alphaMap"]) {
    const s = o[r];
    s && typeof s.dispose == "function" && !e.has(s) && (e.add(s), s.dispose());
  }
  a.dispose();
}
function oa(a, e = [], o = []) {
  const r = /* @__PURE__ */ new Set(), s = /* @__PURE__ */ new Set(), c = /* @__PURE__ */ new Set();
  a.traverse((l) => {
    const h = l;
    if (h.geometry && typeof h.geometry.dispose == "function" && r.add(h.geometry), h.material) {
      const y = Array.isArray(h.material) ? h.material : [h.material];
      for (const g of y)
        g && typeof g.dispose == "function" && s.add(g);
    }
  });
  for (const l of e) {
    const h = Symbol.iterator in l ? l : Object.values(l);
    for (const y of h)
      y && typeof y.dispose == "function" && s.add(y);
  }
  for (const l of r) l.dispose();
  for (const l of s) Go(l, c);
  for (const l of o)
    for (const h of l)
      h && typeof h.dispose == "function" && !c.has(h) && (c.add(h), h.dispose());
}
class ia {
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
    const r = Math.max(0.01, o.duration);
    this.time = o.loop ? (e % r + r) % r : Math.max(0, Math.min(r, e)), o.apply(this.time, this.controlsRef);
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
const Ao = 0, Xo = 1, Wo = 2, br = 2, Se = 1.25, Ar = 1, Ct = 32, dt = Ct / 4, Mo = 65535, fe = Math.pow(2, -24), cr = Symbol("SKIP_GENERATION"), _o = {
  strategy: Ao,
  maxDepth: 40,
  targetLeafSize: 10,
  useSharedArrayBuffer: !1,
  setBoundingBox: !0,
  onProgress: null,
  indirect: !1,
  verbose: !0,
  range: null,
  [cr]: !1
};
function ft(a, e, o) {
  return o.min.x = e[a], o.min.y = e[a + 1], o.min.z = e[a + 2], o.max.x = e[a + 3], o.max.y = e[a + 4], o.max.z = e[a + 5], o;
}
function me(a) {
  let e = -1, o = -1 / 0;
  for (let r = 0; r < 3; r++) {
    const s = a[r + 3] - a[r];
    s > o && (o = s, e = r);
  }
  return e;
}
function Mr(a, e, o) {
  for (let r = 0; r < 3; r++) {
    const s = e[a + 2 * r], c = e[a + 2 * r + 1], l = s - c, h = s + c;
    l < o[r] && (o[r] = l), h > o[r + 3] && (o[r + 3] = h);
  }
}
function Ie(a) {
  const e = a[3] - a[0], o = a[4] - a[1], r = a[5] - a[2];
  return 2 * (e * o + o * r + r * e);
}
function yt(a, e) {
  return e[a + 15] === Mo;
}
function xt(a, e) {
  return e[a + 6];
}
function Mt(a, e) {
  return e[a + 14];
}
function wt(a) {
  return a + dt;
}
function vt(a, e) {
  const o = e[a + 6];
  return a + o * dt;
}
function lr(a, e) {
  return e[a + 7];
}
function Pe(a, e, o, r, s) {
  let c = 1 / 0, l = 1 / 0, h = 1 / 0, y = -1 / 0, g = -1 / 0, f = -1 / 0, p = 1 / 0, d = 1 / 0, u = 1 / 0, b = -1 / 0, I = -1 / 0, S = -1 / 0;
  const P = a.offset || 0;
  for (let _ = (e - P) * 6, i = (e + o - P) * 6; _ < i; _ += 6) {
    const t = a[_ + 0], w = a[_ + 1], n = t - w, E = t + w;
    n < c && (c = n), E > y && (y = E), t < p && (p = t), t > b && (b = t);
    const T = a[_ + 2], v = a[_ + 3], x = T - v, M = T + v;
    x < l && (l = x), M > g && (g = M), T < d && (d = T), T > I && (I = T);
    const A = a[_ + 4], B = a[_ + 5], C = A - B, R = A + B;
    C < h && (h = C), R > f && (f = R), A < u && (u = A), A > S && (S = A);
  }
  r[0] = c, r[1] = l, r[2] = h, r[3] = y, r[4] = g, r[5] = f, s[0] = p, s[1] = d, s[2] = u, s[3] = b, s[4] = I, s[5] = S;
}
const $t = 8, ur = 8, Be = /* @__PURE__ */ new Int32Array($t), kt = /* @__PURE__ */ new Float32Array($t * 6), dn = /* @__PURE__ */ new Float32Array($t * 6), Ft = /* @__PURE__ */ new Float32Array(6), Gn = /* @__PURE__ */ new Float32Array(6), Jt = /* @__PURE__ */ new Int32Array(ur), _r = /* @__PURE__ */ new Float32Array(ur * 6);
function Yo(a, e, o, r) {
  for (let s = 0; s < 3; s++) {
    const c = e[a + 2 * s], l = e[a + 2 * s + 1], h = c - l, y = c + l;
    h < o[r + s] && (o[r + s] = h), y > o[r + s + 3] && (o[r + s + 3] = y);
  }
}
function Tr(a, e) {
  const o = a[e + 3] - a[e], r = a[e + 4] - a[e + 1], s = a[e + 5] - a[e + 2];
  return 2 * (o * r + r * s + s * o);
}
function Zo(a, e, o, r, s, c) {
  let l = -1, h = 0;
  if (c === Ao)
    l = me(e), l !== -1 && (h = (e[l] + e[l + 3]) / 2);
  else if (c === Xo)
    l = me(a), l !== -1 && (h = jo(o, r, s, l));
  else if (c === Wo) {
    const y = Ie(a);
    let g = Se * s;
    const f = o.offset || 0, p = (r - f) * 6, d = (r + s - f) * 6;
    for (let u = 0; u < 3; u++) {
      const b = e[u], P = (e[u + 3] - b) / $t;
      if (s < ur) {
        for (let _ = 0; _ < s; _++) {
          const i = p + _ * 6, t = o[i + 2 * u];
          let w = _;
          for (; w > 0 && o[Jt[w - 1] + 2 * u] > t; )
            Jt[w] = Jt[w - 1], w--;
          Jt[w] = i;
        }
        for (let _ = 0; _ < 3; _++)
          Ft[_] = 1 / 0, Ft[_ + 3] = -1 / 0, Gn[_] = 1 / 0, Gn[_ + 3] = -1 / 0;
        for (let _ = s - 1; _ >= 0; _--)
          Mr(Jt[_], o, Gn), _r.set(Gn, _ * 6);
        for (let _ = 0; _ < s - 1; _++) {
          Mr(Jt[_], o, Ft);
          const i = o[Jt[_ + 1] + 2 * u];
          if (o[Jt[_] + 2 * u] === i)
            continue;
          const t = _ + 1, w = s - t, n = Ie(Ft) / y, E = Tr(_r, t * 6) / y, T = Ar + Se * (n * t + E * w);
          T < g && (l = u, g = T, h = i);
        }
      } else {
        for (let t = 0; t < $t; t++) {
          Be[t] = 0;
          for (let w = 0; w < 3; w++)
            kt[t * 6 + w] = 1 / 0, kt[t * 6 + w + 3] = -1 / 0;
        }
        for (let t = p; t < d; t += 6) {
          let E = ~~((o[t + 2 * u] - b) / P);
          E >= $t && (E = $t - 1), Be[E]++, Yo(t, o, kt, E * 6);
        }
        const _ = ($t - 1) * 6;
        for (let t = 0; t < 6; t++)
          dn[_ + t] = kt[_ + t];
        for (let t = $t - 2; t >= 0; t--) {
          const w = t * 6, n = w + 6;
          for (let E = 0; E < 3; E++)
            dn[w + E] = Math.min(kt[w + E], dn[n + E]), dn[w + E + 3] = Math.max(kt[w + E + 3], dn[n + E + 3]);
        }
        let i = 0;
        for (let t = 0; t < $t - 1; t++) {
          const w = t * 6, n = Be[t];
          if (n !== 0)
            for (let M = 0; M < 3; M++)
              i === 0 ? (Ft[M] = kt[w + M], Ft[M + 3] = kt[w + M + 3]) : (Ft[M] = Math.min(Ft[M], kt[w + M]), Ft[M + 3] = Math.max(Ft[M + 3], kt[w + M + 3]));
          i += n;
          let E = 0, T = 0;
          i !== 0 && (E = Ie(Ft) / y);
          const v = s - i;
          v !== 0 && (T = Tr(dn, w + 6) / y);
          const x = Ar + Se * (E * i + T * v);
          x < g && (l = u, g = x, h = b + P + t * P);
        }
      }
    }
  } else typeof c == "function" ? { axis: l, pos: h } = c(a, e, o, r, s, o.offset) : console.warn(`BVH: Invalid build strategy value ${c} used.`);
  return { axis: l, pos: h };
}
function jo(a, e, o, r) {
  let s = 0;
  const c = a.offset;
  for (let l = e, h = e + o; l < h; l++)
    s += a[(l - c) * 6 + r * 2];
  return s / o;
}
function Qo(a, e, o, r, s, c) {
  let l = r, h = r + s - 1;
  const y = c.pos, g = c.axis * 2, f = o.offset || 0;
  for (; ; ) {
    for (; l <= h && o[(l - f) * 6 + g] < y; )
      l++;
    for (; l <= h && o[(h - f) * 6 + g] >= y; )
      h--;
    if (l < h) {
      for (let p = 0; p < e; p++) {
        let d = a[l * e + p];
        a[l * e + p] = a[h * e + p], a[h * e + p] = d;
      }
      for (let p = 0; p < 6; p++) {
        const d = l - f, u = h - f, b = o[d * 6 + p];
        o[d * 6 + p] = o[u * 6 + p], o[u * 6 + p] = b;
      }
      l++, h--;
    } else
      return l;
  }
}
const Ko = Math.pow(2, 32), wn = /* @__PURE__ */ new Float32Array(6), Xn = /* @__PURE__ */ new Float32Array(6);
function Jo(a, e, o, r, s, c) {
  const {
    maxDepth: l,
    verbose: h,
    targetLeafSize: y,
    _strictLeafSize: g = 1 / 0,
    strategy: f,
    onProgress: p,
    useSharedArrayBuffer: d = !1
  } = s, u = a.primitiveBuffer, b = a.primitiveBufferStride, I = d ? SharedArrayBuffer : ArrayBuffer, S = new I(Ct * Math.max(1, 2 * Math.ceil(r) - 1)), P = new Float32Array(S), _ = new Uint32Array(S), i = new Uint16Array(S);
  let t = 0, w = !1;
  return Pe(e, o, r, wn, Xn), T(o, r, 0), S.slice(0, t * Ct);
  function n(v) {
    p && p((v - c.offset) / c.count);
  }
  function E(v, x, M) {
    const A = v * 2;
    _[v + 6] = x, i[A + 14] = M, i[A + 15] = Mo, n(x + M);
  }
  function T(v, x, M) {
    const A = t++, B = A * dt;
    P.set(wn, B), !w && M >= l && (w = !0, h && console.warn(`BVH: Max depth of ${l} reached when generating BVH. Consider increasing maxDepth.`));
    const C = x > g;
    if (x <= y && !C || M >= l) {
      E(B, v, x);
      return;
    }
    const R = Zo(wn, Xn, e, v, x, f);
    let z = R.axis === -1 ? -1 : Qo(u, b, e, v, x, R);
    if (R.axis === -1 || z === v || z === v + x) {
      if (!C) {
        E(B, v, x);
        return;
      }
      R.axis = Math.max(0, me(wn)), z = v + Math.max(1, Math.floor(x / 2));
    }
    _[B + 7] = R.axis;
    const D = z - v;
    Pe(e, v, D, wn, Xn), T(v, D, M + 1);
    const N = t - A;
    if (N > Ko)
      throw new Error("MeshBVH: Cannot store relative child node offset greater than 32 bits.");
    _[B + 6] = N;
    const F = x - D;
    Pe(e, z, F, wn, Xn), T(z, F, M + 1);
  }
}
function mo(a, e) {
  const o = a.getRootRanges(e.range), r = o[0], s = o[o.length - 1], c = {
    offset: r.offset,
    count: s.offset + s.count - r.offset
  }, l = new Float32Array(6 * c.count);
  l.offset = c.offset, a.computePrimitiveBounds(c.offset, c.count, l), a._roots = o.map((h) => Jo(a, l, h.offset, h.count, e, c));
}
class hr {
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
class ti {
  constructor() {
    this.float32Array = null, this.uint16Array = null, this.uint32Array = null;
    const e = [];
    let o = null;
    this.setBuffer = (r) => {
      o && e.push(o), o = r, this.float32Array = new Float32Array(r), this.uint16Array = new Uint16Array(r), this.uint32Array = new Uint32Array(r);
    }, this.clearBuffer = () => {
      o = null, this.float32Array = null, this.uint16Array = null, this.uint32Array = null, e.length !== 0 && this.setBuffer(e.pop());
    };
  }
}
const rt = /* @__PURE__ */ new ti();
let rn, Cn;
const vn = [], Wn = /* @__PURE__ */ new hr(() => new Gt());
function ni(a, e, o, r, s, c) {
  rn = Wn.getPrimitive(), Cn = Wn.getPrimitive(), vn.push(rn, Cn), rt.setBuffer(a._roots[e]);
  const l = tr(0, a.geometry, o, r, s, c);
  rt.clearBuffer(), Wn.releasePrimitive(rn), Wn.releasePrimitive(Cn), vn.pop(), vn.pop();
  const h = vn.length;
  return h > 0 && (Cn = vn[h - 1], rn = vn[h - 2]), l;
}
function tr(a, e, o, r, s = null, c = 0, l = 0) {
  const { float32Array: h, uint16Array: y, uint32Array: g } = rt;
  let f = a * 2;
  if (yt(f, y)) {
    const d = xt(a, g), u = Mt(f, y);
    return ft(a, h, rn), r(d, u, !1, l, c + a / dt, rn);
  } else {
    let x = function(A) {
      const { uint16Array: B, uint32Array: C } = rt;
      let R = A * 2;
      for (; !yt(R, B); )
        A = wt(A), R = A * 2;
      return xt(A, C);
    }, M = function(A) {
      const { uint16Array: B, uint32Array: C } = rt;
      let R = A * 2;
      for (; !yt(R, B); )
        A = vt(A, C), R = A * 2;
      return xt(A, C) + Mt(R, B);
    };
    const d = wt(a), u = vt(a, g);
    let b = d, I = u, S, P, _, i;
    if (s && (_ = rn, i = Cn, ft(b, h, _), ft(I, h, i), S = s(_), P = s(i), P < S)) {
      b = u, I = d;
      const A = S;
      S = P, P = A, _ = i;
    }
    _ || (_ = rn, ft(b, h, _));
    const t = yt(b * 2, y), w = o(_, t, S, l + 1, c + b / dt);
    let n;
    if (w === br) {
      const A = x(b), C = M(b) - A;
      n = r(A, C, !0, l + 1, c + b / dt, _);
    } else
      n = w && tr(
        b,
        e,
        o,
        r,
        s,
        c,
        l + 1
      );
    if (n) return !0;
    i = Cn, ft(I, h, i);
    const E = yt(I * 2, y), T = o(i, E, P, l + 1, c + I / dt);
    let v;
    if (T === br) {
      const A = x(I), C = M(I) - A;
      v = r(A, C, !0, l + 1, c + I / dt, i);
    } else
      v = T && tr(
        I,
        e,
        o,
        r,
        s,
        c,
        l + 1
      );
    return !!v;
  }
}
const $n = /* @__PURE__ */ new rt.constructor(), we = /* @__PURE__ */ new rt.constructor(), tn = /* @__PURE__ */ new hr(() => new Gt()), xn = /* @__PURE__ */ new Gt(), bn = /* @__PURE__ */ new Gt(), Ee = /* @__PURE__ */ new Gt(), Ce = /* @__PURE__ */ new Gt();
let Re = !1;
function ei(a, e, o, r) {
  if (Re)
    throw new Error("MeshBVH: Recursive calls to bvhcast not supported.");
  Re = !0;
  const s = a._roots, c = e._roots;
  let l, h = 0, y = 0;
  const g = new Rt().copy(o).invert();
  for (let f = 0, p = s.length; f < p; f++) {
    $n.setBuffer(s[f]), y = 0;
    const d = tn.getPrimitive();
    ft(0, $n.float32Array, d), d.applyMatrix4(g);
    for (let u = 0, b = c.length; u < b && (we.setBuffer(c[u]), l = Ot(
      0,
      0,
      o,
      g,
      r,
      h,
      y,
      0,
      0,
      d
    ), we.clearBuffer(), y += c[u].byteLength / Ct, !l); u++)
      ;
    if (tn.releasePrimitive(d), $n.clearBuffer(), h += s[f].byteLength / Ct, l)
      break;
  }
  return Re = !1, l;
}
function Ot(a, e, o, r, s, c = 0, l = 0, h = 0, y = 0, g = null, f = !1) {
  let p, d;
  f ? (p = we, d = $n) : (p = $n, d = we);
  const u = p.float32Array, b = p.uint32Array, I = p.uint16Array, S = d.float32Array, P = d.uint32Array, _ = d.uint16Array, i = a * 2, t = e * 2, w = yt(i, I), n = yt(t, _);
  let E = !1;
  if (n && w)
    f ? E = s(
      xt(e, P),
      Mt(e * 2, _),
      xt(a, b),
      Mt(a * 2, I),
      y,
      l + e / dt,
      h,
      c + a / dt
    ) : E = s(
      xt(a, b),
      Mt(a * 2, I),
      xt(e, P),
      Mt(e * 2, _),
      h,
      c + a / dt,
      y,
      l + e / dt
    );
  else if (n) {
    const T = tn.getPrimitive();
    ft(e, S, T), T.applyMatrix4(o);
    const v = wt(a), x = vt(a, b);
    ft(v, u, xn), ft(x, u, bn);
    const M = T.intersectsBox(xn), A = T.intersectsBox(bn);
    E = M && Ot(
      e,
      v,
      r,
      o,
      s,
      l,
      c,
      y,
      h + 1,
      T,
      !f
    ) || A && Ot(
      e,
      x,
      r,
      o,
      s,
      l,
      c,
      y,
      h + 1,
      T,
      !f
    ), tn.releasePrimitive(T);
  } else {
    const T = wt(e), v = vt(e, P);
    ft(T, S, Ee), ft(v, S, Ce);
    const x = g.intersectsBox(Ee), M = g.intersectsBox(Ce);
    if (x && M)
      E = Ot(
        a,
        T,
        o,
        r,
        s,
        c,
        l,
        h,
        y + 1,
        g,
        f
      ) || Ot(
        a,
        v,
        o,
        r,
        s,
        c,
        l,
        h,
        y + 1,
        g,
        f
      );
    else if (x)
      if (w)
        E = Ot(
          a,
          T,
          o,
          r,
          s,
          c,
          l,
          h,
          y + 1,
          g,
          f
        );
      else {
        const A = tn.getPrimitive();
        A.copy(Ee).applyMatrix4(o);
        const B = wt(a), C = vt(a, b);
        ft(B, u, xn), ft(C, u, bn);
        const R = A.intersectsBox(xn), z = A.intersectsBox(bn);
        E = R && Ot(
          T,
          B,
          r,
          o,
          s,
          l,
          c,
          y,
          h + 1,
          A,
          !f
        ) || z && Ot(
          T,
          C,
          r,
          o,
          s,
          l,
          c,
          y,
          h + 1,
          A,
          !f
        ), tn.releasePrimitive(A);
      }
    else if (M)
      if (w)
        E = Ot(
          a,
          v,
          o,
          r,
          s,
          c,
          l,
          h,
          y + 1,
          g,
          f
        );
      else {
        const A = tn.getPrimitive();
        A.copy(Ce).applyMatrix4(o);
        const B = wt(a), C = vt(a, b);
        ft(B, u, xn), ft(C, u, bn);
        const R = A.intersectsBox(xn), z = A.intersectsBox(bn);
        E = R && Ot(
          v,
          B,
          r,
          o,
          s,
          l,
          c,
          y,
          h + 1,
          A,
          !f
        ) || z && Ot(
          v,
          C,
          r,
          o,
          s,
          l,
          c,
          y,
          h + 1,
          A,
          !f
        ), tn.releasePrimitive(A);
      }
  }
  return E;
}
const De = new class {
  constructor() {
    let a = null, e = null, o = null, r = !1;
    this.root = null, this.buffer = null, this.uint32Array = null, this.uint16Array = null, this.setBVH = (c, l) => {
      if (r)
        throw new Error("BVHTraversalHelper: cannot call setBVH during an active traversal.");
      this.root = l, this.buffer = a = c._roots[l], this.uint16Array = o = new Uint16Array(a), this.uint32Array = e = new Uint32Array(a);
    }, this.reset = () => {
      this.root = null, this.buffer = a = null, this.uint16Array = o = null, this.uint32Array = e = null;
    }, this.getRangeStart = (c) => {
      let l = c * 2;
      for (; !yt(l, o); )
        c = wt(c), l = c * 2;
      return xt(c, e);
    }, this.getRangeEnd = (c) => {
      let l = c * 2;
      for (; !yt(l, o); )
        c = vt(c, e), l = c * 2;
      return xt(c, e) + Mt(l, o);
    };
    const s = (c, l, h) => {
      const y = l * 2, g = yt(y, o);
      if (!c(h, g, l) && !g) {
        const p = wt(l), d = vt(l, e);
        s(c, p, h + 1), s(c, d, h + 1);
      }
    };
    this.traverseBuffer = (c) => {
      if (r)
        throw new Error("BVHTraversalHelper: cannot start a traversal during an active traversal.");
      r = !0;
      try {
        s(c, 0, 0);
      } finally {
        r = !1;
      }
    }, this.traverse = (c) => {
      this.traverseBuffer((l, h, y) => {
        if (h) {
          const g = y * 2, f = e[y + 6], p = o[g + 14];
          return c(l, h, new Float32Array(a, y * 4, 6), f, p);
        } else {
          const g = lr(y, e);
          return c(l, h, new Float32Array(a, y * 4, 6), g);
        }
      });
    };
  }
}(), ri = "0.10.0", Sr = /* @__PURE__ */ new Gt(), An = /* @__PURE__ */ new Float32Array(6);
typeof window < "u" && (window.__THREE_MESH_BVH__ ? console.warn("three-mesh-bvh: Multiple instances of three-mesh-bvh being imported.") : window.__THREE_MESH_BVH__ = ri);
class oi {
  constructor() {
    this._roots = null, this.primitiveBuffer = null, this.primitiveBufferStride = null;
  }
  init(e) {
    e = {
      ..._o,
      ...e
    }, mo(this, e);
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
  writePrimitiveRangeBounds(e, o, r, s) {
    let c = 1 / 0, l = 1 / 0, h = 1 / 0, y = -1 / 0, g = -1 / 0, f = -1 / 0;
    for (let p = e, d = e + o; p < d; p++) {
      this.writePrimitiveBounds(p, An, 0);
      const [u, b, I, S, P, _] = An;
      u < c && (c = u), S > y && (y = S), b < l && (l = b), P > g && (g = P), I < h && (h = I), _ > f && (f = _);
    }
    return r[s + 0] = c, r[s + 1] = l, r[s + 2] = h, r[s + 3] = y, r[s + 4] = g, r[s + 5] = f, r;
  }
  computePrimitiveBounds(e, o, r) {
    const s = r.offset || 0;
    for (let c = e, l = e + o; c < l; c++) {
      this.writePrimitiveBounds(c, An, 0);
      const [h, y, g, f, p, d] = An, u = (h + f) / 2, b = (y + p) / 2, I = (g + d) / 2, S = (f - h) / 2, P = (p - y) / 2, _ = (d - g) / 2, i = (c - s) * 6;
      r[i + 0] = u, r[i + 1] = S + (Math.abs(u) + S) * fe, r[i + 2] = b, r[i + 3] = P + (Math.abs(b) + P) * fe, r[i + 4] = I, r[i + 5] = _ + (Math.abs(I) + _) * fe;
    }
    return r;
  }
  /**
   * Adjusts all primitive offsets stored in the BVH leaf nodes by the given value. Useful when
   * geometry buffers have been shifted or compacted (e.g. when merging geometries).
   * @param {number} offset
   */
  shiftPrimitiveOffsets(e) {
    let o = this._indirectBuffer;
    if (o) {
      if (o.BYTES_PER_ELEMENT === 2 && o.some((r) => r + e >= 2 ** 16)) {
        const r = o.buffer.constructor;
        o = new Uint32Array(new r(4 * o.length)), o.set(this._indirectBuffer), this._indirectBuffer = o;
      }
      for (let r = 0, s = o.length; r < s; r++)
        o[r] += e;
    } else {
      const r = this._roots;
      for (let s = 0; s < r.length; s++) {
        const c = r[s], l = new Uint32Array(c), h = new Uint16Array(c), y = c.byteLength / Ct;
        for (let g = 0; g < y; g++) {
          const f = dt * g, p = 2 * f;
          yt(p, h) && (l[f + 6] += e);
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
    De.setBVH(this, o), De.traverse(e), De.reset();
  }
  /**
   * Refits all BVH node bounds to reflect the current primitive positions. Faster than
   * rebuilding the BVH but produces a less optimal tree after large vertex deformations.
   */
  refit() {
    const e = this._roots;
    for (let o = 0, r = e.length; o < r; o++) {
      const s = e[o], c = new Uint32Array(s), l = new Uint16Array(s), h = new Float32Array(s), y = s.byteLength / Ct;
      for (let g = y - 1; g >= 0; g--) {
        const f = g * dt, p = f * 2;
        if (yt(p, l)) {
          const u = xt(f, c), b = Mt(p, l);
          this.writePrimitiveRangeBounds(u, b, An, 0), h.set(An, f);
        } else {
          const u = wt(f), b = vt(f, c);
          for (let I = 0; I < 3; I++) {
            const S = h[u + I], P = h[u + I + 3], _ = h[b + I], i = h[b + I + 3];
            h[f + I] = S < _ ? S : _, h[f + I + 3] = P > i ? P : i;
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
    return e.makeEmpty(), this._roots.forEach((r) => {
      ft(0, new Float32Array(r), Sr), e.union(Sr);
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
      intersectsBounds: r,
      intersectsRange: s,
      intersectsPrimitive: c,
      scratchPrimitive: l,
      iterate: h
    } = e;
    if (s && c) {
      const p = s;
      s = (d, u, b, I, S) => p(d, u, b, I, S) ? !0 : h(d, u, this, c, b, I, l);
    } else s || (c ? s = (p, d, u, b) => h(p, d, this, c, u, b, l) : s = (p, d, u) => u);
    let y = !1, g = 0;
    const f = this._roots;
    for (let p = 0, d = f.length; p < d; p++) {
      const u = f[p];
      if (y = ni(this, p, r, s, o, g), y)
        break;
      g += u.byteLength / Ct;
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
  bvhcast(e, o, r) {
    let { intersectsRanges: s } = r;
    return ei(this, e, o, s);
  }
}
function ii() {
  return typeof SharedArrayBuffer < "u";
}
function fr(a) {
  return a.index ? a.index.count : a.attributes.position.count;
}
function Me(a) {
  return fr(a) / 3;
}
function si(a, e = ArrayBuffer) {
  return a > 65535 ? new Uint32Array(new e(4 * a)) : new Uint16Array(new e(2 * a));
}
function ai(a, e) {
  if (!a.index) {
    const o = a.attributes.position.count, r = e.useSharedArrayBuffer ? SharedArrayBuffer : ArrayBuffer, s = si(o, r);
    a.setIndex(new de(s, 1));
    for (let c = 0; c < o; c++)
      s[c] = c;
  }
}
function ci(a, e, o) {
  const r = fr(a) / o, s = e || a.drawRange, c = s.start / o, l = (s.start + s.count) / o, h = Math.max(0, c), y = Math.min(r, l) - h;
  return {
    offset: Math.floor(h),
    count: Math.floor(y)
  };
}
function li(a, e) {
  return a.groups.map((o) => ({
    offset: o.start / e,
    count: o.count / e
  }));
}
function Ir(a, e, o) {
  const r = ci(a, e, o), s = li(a, o);
  if (!s.length)
    return [r];
  const c = [], l = r.offset, h = r.offset + r.count, y = fr(a) / o, g = [];
  for (const d of s) {
    const { offset: u, count: b } = d, I = u, S = isFinite(b) ? b : y - u, P = u + S;
    I < h && P > l && (g.push({ pos: Math.max(l, I), isStart: !0 }), g.push({ pos: Math.min(h, P), isStart: !1 }));
  }
  g.sort((d, u) => d.pos !== u.pos ? d.pos - u.pos : d.type === "end" ? -1 : 1);
  let f = 0, p = null;
  for (const d of g) {
    const u = d.pos;
    f !== 0 && u !== p && c.push({
      offset: p,
      count: u - p
    }), f += d.isStart ? 1 : -1, p = u;
  }
  return c;
}
function ui(a, e) {
  const o = a[a.length - 1], r = o.offset + o.count > 2 ** 16, s = a.reduce((g, f) => g + f.count, 0), c = r ? 4 : 2, l = e ? new SharedArrayBuffer(s * c) : new ArrayBuffer(s * c), h = r ? new Uint32Array(l) : new Uint16Array(l);
  let y = 0;
  for (let g = 0; g < a.length; g++) {
    const { offset: f, count: p } = a[g];
    for (let d = 0; d < p; d++)
      h[y + d] = f + d;
    y += p;
  }
  return h;
}
class hi extends oi {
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
    if (o.useSharedArrayBuffer && !ii())
      throw new Error("BVH: SharedArrayBuffer is not available.");
    super(), this.geometry = e, this.resolvePrimitiveIndex = o.indirect ? (r) => this._indirectBuffer[r] : (r) => r, this.primitiveBuffer = null, this.primitiveBufferStride = null, this._indirectBuffer = null, o = {
      ..._o,
      ...o
    }, o[cr] || this.init(o);
  }
  init(e) {
    const { geometry: o, primitiveStride: r } = this;
    if (e.indirect) {
      const s = Ir(o, e.range, r), c = ui(s, e.useSharedArrayBuffer);
      this._indirectBuffer = c;
    } else
      ai(o, e);
    super.init(e), !o.boundingBox && e.setBoundingBox && (o.boundingBox = this.getBoundingBox(new Gt()));
  }
  // Abstract methods to be implemented by subclasses
  getRootRanges(e) {
    return this.indirect ? [{ offset: 0, count: this._indirectBuffer.length }] : Ir(this.geometry, e, this.primitiveStride);
  }
  raycastObject3D() {
    throw new Error("BVH: raycastObject3D() not implemented");
  }
}
class Kt {
  constructor() {
    this.min = 1 / 0, this.max = -1 / 0;
  }
  setFromPointsField(e, o) {
    let r = 1 / 0, s = -1 / 0;
    for (let c = 0, l = e.length; c < l; c++) {
      const y = e[c][o];
      r = y < r ? y : r, s = y > s ? y : s;
    }
    this.min = r, this.max = s;
  }
  setFromPoints(e, o) {
    let r = 1 / 0, s = -1 / 0;
    for (let c = 0, l = o.length; c < l; c++) {
      const h = o[c], y = e.dot(h);
      r = y < r ? y : r, s = y > s ? y : s;
    }
    this.min = r, this.max = s;
  }
  isSeparated(e) {
    return this.min > e.max || e.min > this.max;
  }
}
Kt.prototype.setFromBox = /* @__PURE__ */ (function() {
  const a = /* @__PURE__ */ new L();
  return function(o, r) {
    const s = r.min, c = r.max;
    let l = 1 / 0, h = -1 / 0;
    for (let y = 0; y <= 1; y++)
      for (let g = 0; g <= 1; g++)
        for (let f = 0; f <= 1; f++) {
          a.x = s.x * y + c.x * (1 - y), a.y = s.y * g + c.y * (1 - g), a.z = s.z * f + c.z * (1 - f);
          const p = o.dot(a);
          l = Math.min(p, l), h = Math.max(p, h);
        }
    this.min = l, this.max = h;
  };
})();
const fi = /* @__PURE__ */ (function() {
  const a = /* @__PURE__ */ new L(), e = /* @__PURE__ */ new L(), o = /* @__PURE__ */ new L();
  return function(s, c, l) {
    const h = s.start, y = a, g = c.start, f = e;
    o.subVectors(h, g), a.subVectors(s.end, s.start), e.subVectors(c.end, c.start);
    const p = o.dot(f), d = f.dot(y), u = f.dot(f), b = o.dot(y), S = y.dot(y) * u - d * d;
    let P, _;
    S !== 0 ? P = (p * d - b * u) / S : P = 0, _ = (p + P * d) / u, l.x = P, l.y = _;
  };
})(), pr = /* @__PURE__ */ (function() {
  const a = /* @__PURE__ */ new Qt(), e = /* @__PURE__ */ new L(), o = /* @__PURE__ */ new L();
  return function(s, c, l, h) {
    fi(s, c, a);
    let y = a.x, g = a.y;
    if (y >= 0 && y <= 1 && g >= 0 && g <= 1) {
      s.at(y, l), c.at(g, h);
      return;
    } else if (y >= 0 && y <= 1) {
      g < 0 ? c.at(0, h) : c.at(1, h), s.closestPointToPoint(h, !0, l);
      return;
    } else if (g >= 0 && g <= 1) {
      y < 0 ? s.at(0, l) : s.at(1, l), c.closestPointToPoint(l, !0, h);
      return;
    } else {
      let f;
      y < 0 ? f = s.start : f = s.end;
      let p;
      g < 0 ? p = c.start : p = c.end;
      const d = e, u = o;
      if (s.closestPointToPoint(p, !0, e), c.closestPointToPoint(f, !0, o), d.distanceToSquared(p) <= u.distanceToSquared(f)) {
        l.copy(d), h.copy(p);
        return;
      } else {
        l.copy(f), h.copy(u);
        return;
      }
    }
  };
})(), pi = /* @__PURE__ */ (function() {
  const a = /* @__PURE__ */ new L(), e = /* @__PURE__ */ new L(), o = /* @__PURE__ */ new Ae(), r = /* @__PURE__ */ new At();
  return function(c, l) {
    const { radius: h, center: y } = c, { a: g, b: f, c: p } = l;
    if (r.start = g, r.end = f, r.closestPointToPoint(y, !0, a).distanceTo(y) <= h || (r.start = g, r.end = p, r.closestPointToPoint(y, !0, a).distanceTo(y) <= h) || (r.start = f, r.end = p, r.closestPointToPoint(y, !0, a).distanceTo(y) <= h)) return !0;
    const I = l.getPlane(o);
    if (Math.abs(I.distanceToPoint(y)) <= h) {
      const P = I.projectPoint(y, e);
      if (l.containsPoint(P)) return !0;
    }
    return !1;
  };
})(), yi = ["x", "y", "z"], Zt = 1e-15, Pr = Zt * Zt;
function zt(a) {
  return Math.abs(a) < Zt;
}
class Bt extends Pt {
  constructor(...e) {
    super(...e), this.isExtendedTriangle = !0, this.satAxes = new Array(4).fill().map(() => new L()), this.satBounds = new Array(4).fill().map(() => new Kt()), this.points = [this.a, this.b, this.c], this.plane = new Ae(), this.isDegenerateIntoSegment = !1, this.isDegenerateIntoPoint = !1, this.degenerateSegment = new At(), this.needsUpdate = !0;
  }
  /**
   * Returns whether the triangle intersects the given sphere.
   * @param {Sphere} sphere
   * @returns {boolean}
   */
  intersectsSphere(e) {
    return pi(e, this);
  }
  update() {
    const e = this.a, o = this.b, r = this.c, s = this.points, c = this.satAxes, l = this.satBounds, h = c[0], y = l[0];
    this.getNormal(h), y.setFromPoints(h, s);
    const g = c[1], f = l[1];
    g.subVectors(e, o), f.setFromPoints(g, s);
    const p = c[2], d = l[2];
    p.subVectors(o, r), d.setFromPoints(p, s);
    const u = c[3], b = l[3];
    u.subVectors(r, e), b.setFromPoints(u, s);
    const I = g.length(), S = p.length(), P = u.length();
    this.isDegenerateIntoPoint = !1, this.isDegenerateIntoSegment = !1, I < Zt ? S < Zt || P < Zt ? this.isDegenerateIntoPoint = !0 : (this.isDegenerateIntoSegment = !0, this.degenerateSegment.start.copy(e), this.degenerateSegment.end.copy(r)) : S < Zt ? P < Zt ? this.isDegenerateIntoPoint = !0 : (this.isDegenerateIntoSegment = !0, this.degenerateSegment.start.copy(o), this.degenerateSegment.end.copy(e)) : P < Zt && (this.isDegenerateIntoSegment = !0, this.degenerateSegment.start.copy(r), this.degenerateSegment.end.copy(o)), this.plane.setFromNormalAndCoplanarPoint(h, e), this.needsUpdate = !1;
  }
}
Bt.prototype.closestPointToSegment = /* @__PURE__ */ (function() {
  const a = /* @__PURE__ */ new L(), e = /* @__PURE__ */ new L(), o = /* @__PURE__ */ new At();
  return function(s, c = null, l = null) {
    this.needsUpdate && this.update();
    const { start: h, end: y } = s, g = this.points;
    let f, p = 1 / 0;
    const d = this.plane.distanceToPoint(h), u = this.plane.distanceToPoint(y);
    if (d * u < 0 && this.plane.intersectLine(s, a) !== null && this.containsPoint(a))
      return c && c.copy(a), l && l.copy(a), 0;
    for (let b = 0; b < 3; b++) {
      const I = (b + 1) % 3;
      o.start.copy(g[b]), o.end.copy(g[I]), pr(o, s, a, e), f = a.distanceToSquared(e), f < p && (p = f, c && c.copy(a), l && l.copy(e));
    }
    return this.closestPointToPoint(h, a), f = h.distanceToSquared(a), f < p && (p = f, c && c.copy(a), l && l.copy(h)), this.closestPointToPoint(y, a), f = y.distanceToSquared(a), f < p && (p = f, c && c.copy(a), l && l.copy(y)), Math.sqrt(p);
  };
})();
Bt.prototype.intersectsTriangle = /* @__PURE__ */ (function() {
  const a = /* @__PURE__ */ new Bt(), e = /* @__PURE__ */ new Kt(), o = /* @__PURE__ */ new Kt(), r = /* @__PURE__ */ new L(), s = /* @__PURE__ */ new L(), c = /* @__PURE__ */ new L(), l = /* @__PURE__ */ new L(), h = /* @__PURE__ */ new At(), y = /* @__PURE__ */ new At(), g = /* @__PURE__ */ new L(), f = /* @__PURE__ */ new Qt(), p = /* @__PURE__ */ new Qt();
  function d(i, t, w, n) {
    const E = r;
    !i.isDegenerateIntoPoint && !i.isDegenerateIntoSegment ? E.copy(i.plane.normal) : E.copy(t.plane.normal);
    const T = i.satBounds, v = i.satAxes;
    for (let A = 1; A < 4; A++) {
      const B = T[A], C = v[A];
      if (e.setFromPoints(C, t.points), B.isSeparated(e) || (l.copy(E).cross(C), e.setFromPoints(l, i.points), o.setFromPoints(l, t.points), e.isSeparated(o))) return !1;
    }
    const x = t.satBounds, M = t.satAxes;
    for (let A = 1; A < 4; A++) {
      const B = x[A], C = M[A];
      if (e.setFromPoints(C, i.points), B.isSeparated(e) || (l.crossVectors(E, C), e.setFromPoints(l, i.points), o.setFromPoints(l, t.points), e.isSeparated(o))) return !1;
    }
    return w && (n || console.warn("ExtendedTriangle.intersectsTriangle: Triangles are coplanar which does not support an output edge. Setting edge to 0, 0, 0."), w.start.set(0, 0, 0), w.end.set(0, 0, 0)), !0;
  }
  function u(i, t, w, n, E, T, v, x, M, A, B) {
    let C = v / (v - x);
    A.x = n + (E - n) * C, B.start.subVectors(t, i).multiplyScalar(C).add(i), C = v / (v - M), A.y = n + (T - n) * C, B.end.subVectors(w, i).multiplyScalar(C).add(i);
  }
  function b(i, t, w, n, E, T, v, x, M, A, B) {
    if (E > 0)
      u(i.c, i.a, i.b, n, t, w, M, v, x, A, B);
    else if (T > 0)
      u(i.b, i.a, i.c, w, t, n, x, v, M, A, B);
    else if (x * M > 0 || v != 0)
      u(i.a, i.b, i.c, t, w, n, v, x, M, A, B);
    else if (x != 0)
      u(i.b, i.a, i.c, w, t, n, x, v, M, A, B);
    else if (M != 0)
      u(i.c, i.a, i.b, n, t, w, M, v, x, A, B);
    else
      return !0;
    return !1;
  }
  function I(i, t, w, n) {
    const E = t.degenerateSegment, T = i.plane.distanceToPoint(E.start), v = i.plane.distanceToPoint(E.end);
    return zt(T) ? zt(v) ? d(i, t, w, n) : (w && (w.start.copy(E.start), w.end.copy(E.start)), i.containsPoint(E.start)) : zt(v) ? (w && (w.start.copy(E.end), w.end.copy(E.end)), i.containsPoint(E.end)) : i.plane.intersectLine(E, r) != null ? (w && (w.start.copy(r), w.end.copy(r)), i.containsPoint(r)) : !1;
  }
  function S(i, t, w) {
    const n = t.a;
    return zt(i.plane.distanceToPoint(n)) && i.containsPoint(n) ? (w && (w.start.copy(n), w.end.copy(n)), !0) : !1;
  }
  function P(i, t, w) {
    const n = i.degenerateSegment, E = t.a;
    return n.closestPointToPoint(E, !0, r), E.distanceToSquared(r) < Pr ? (w && (w.start.copy(E), w.end.copy(E)), !0) : !1;
  }
  function _(i, t, w, n) {
    if (i.isDegenerateIntoSegment)
      if (t.isDegenerateIntoSegment) {
        const E = i.degenerateSegment, T = t.degenerateSegment, v = s, x = c;
        E.delta(v), T.delta(x);
        const M = r.subVectors(T.start, E.start), A = v.x * x.y - v.y * x.x;
        if (zt(A))
          return !1;
        const B = (M.x * x.y - M.y * x.x) / A, C = -(v.x * M.y - v.y * M.x) / A;
        if (B < 0 || B > 1 || C < 0 || C > 1)
          return !1;
        const R = E.start.z + v.z * B, z = T.start.z + x.z * C;
        return zt(R - z) ? (w && (w.start.copy(E.start).addScaledVector(v, B), w.end.copy(E.start).addScaledVector(v, B)), !0) : !1;
      } else return t.isDegenerateIntoPoint ? P(i, t, w) : I(t, i, w, n);
    else {
      if (i.isDegenerateIntoPoint)
        return t.isDegenerateIntoPoint ? t.a.distanceToSquared(i.a) < Pr ? (w && (w.start.copy(i.a), w.end.copy(i.a)), !0) : !1 : t.isDegenerateIntoSegment ? P(t, i, w) : S(t, i, w);
      if (t.isDegenerateIntoPoint)
        return S(i, t, w);
      if (t.isDegenerateIntoSegment)
        return I(i, t, w, n);
    }
  }
  return function(t, w = null, n = !1) {
    this.needsUpdate && this.update(), t.isExtendedTriangle ? t.needsUpdate && t.update() : (a.copy(t), a.update(), t = a);
    const E = _(this, t, w, n);
    if (E !== void 0)
      return E;
    const T = this.plane, v = t.plane;
    let x = v.distanceToPoint(this.a), M = v.distanceToPoint(this.b), A = v.distanceToPoint(this.c);
    zt(x) && (x = 0), zt(M) && (M = 0), zt(A) && (A = 0);
    const B = x * M, C = x * A;
    if (B > 0 && C > 0)
      return !1;
    let R = T.distanceToPoint(t.a), z = T.distanceToPoint(t.b), D = T.distanceToPoint(t.c);
    zt(R) && (R = 0), zt(z) && (z = 0), zt(D) && (D = 0);
    const N = R * z, F = R * D;
    if (N > 0 && F > 0)
      return !1;
    s.copy(T.normal), c.copy(v.normal);
    const X = s.cross(c);
    let U = 0, k = Math.abs(X.x);
    const $ = Math.abs(X.y);
    $ > k && (k = $, U = 1), Math.abs(X.z) > k && (U = 2);
    const q = yi[U], Q = this.a[q], O = this.b[q], W = this.c[q], G = t.a[q], Y = t.b[q], j = t.c[q];
    if (b(this, Q, O, W, B, C, x, M, A, f, h))
      return d(this, t, w, n);
    if (b(t, G, Y, j, N, F, R, z, D, p, y))
      return d(this, t, w, n);
    if (f.y < f.x) {
      const gt = f.y;
      f.y = f.x, f.x = gt, g.copy(h.start), h.start.copy(h.end), h.end.copy(g);
    }
    if (p.y < p.x) {
      const gt = p.y;
      p.y = p.x, p.x = gt, g.copy(y.start), y.start.copy(y.end), y.end.copy(g);
    }
    return f.y < p.x || p.y < f.x ? !1 : (w && (p.x > f.x ? w.start.copy(y.start) : w.start.copy(h.start), p.y < f.y ? w.end.copy(y.end) : w.end.copy(h.end)), !0);
  };
})();
Bt.prototype.distanceToPoint = /* @__PURE__ */ (function() {
  const a = /* @__PURE__ */ new L();
  return function(o) {
    return this.closestPointToPoint(o, a), o.distanceTo(a);
  };
})();
Bt.prototype.distanceToTriangle = /* @__PURE__ */ (function() {
  const a = /* @__PURE__ */ new L(), e = /* @__PURE__ */ new L(), o = ["a", "b", "c"], r = /* @__PURE__ */ new At(), s = /* @__PURE__ */ new At();
  return function(l, h = null, y = null) {
    const g = h || y ? r : null;
    if (this.intersectsTriangle(l, g, !0))
      return (h || y) && (h && g.getCenter(h), y && g.getCenter(y)), 0;
    let f = 1 / 0;
    for (let p = 0; p < 3; p++) {
      let d;
      const u = o[p], b = l[u];
      this.closestPointToPoint(b, a), d = b.distanceToSquared(a), d < f && (f = d, h && h.copy(a), y && y.copy(b));
      const I = this[u];
      l.closestPointToPoint(I, a), d = I.distanceToSquared(a), d < f && (f = d, h && h.copy(I), y && y.copy(a));
    }
    for (let p = 0; p < 3; p++) {
      const d = o[p], u = o[(p + 1) % 3];
      r.set(this[d], this[u]);
      for (let b = 0; b < 3; b++) {
        const I = o[b], S = o[(b + 1) % 3];
        s.set(l[I], l[S]), pr(r, s, a, e);
        const P = a.distanceToSquared(e);
        P < f && (f = P, h && h.copy(a), y && y.copy(e));
      }
    }
    return Math.sqrt(f);
  };
})();
class Tt {
  constructor(e, o, r) {
    this.isOrientedBox = !0, this.min = new L(), this.max = new L(), this.matrix = new Rt(), this.invMatrix = new Rt(), this.points = new Array(8).fill().map(() => new L()), this.satAxes = new Array(3).fill().map(() => new L()), this.satBounds = new Array(3).fill().map(() => new Kt()), this.alignedSatBounds = new Array(3).fill().map(() => new Kt()), this.needsUpdate = !1, e && this.min.copy(e), o && this.max.copy(o), r && this.matrix.copy(r);
  }
  /**
   * Sets the oriented box parameters.
   * @param {Vector3} min
   * @param {Vector3} max
   * @param {Matrix4} matrix
   */
  set(e, o, r) {
    this.min.copy(e), this.max.copy(o), this.matrix.copy(r), this.needsUpdate = !0;
  }
  copy(e) {
    this.min.copy(e.min), this.max.copy(e.max), this.matrix.copy(e.matrix), this.needsUpdate = !0;
  }
}
Tt.prototype.update = /* @__PURE__ */ (function() {
  return function() {
    const e = this.matrix, o = this.min, r = this.max, s = this.points;
    for (let g = 0; g <= 1; g++)
      for (let f = 0; f <= 1; f++)
        for (let p = 0; p <= 1; p++) {
          const d = 1 * g | 2 * f | 4 * p, u = s[d];
          u.x = g ? r.x : o.x, u.y = f ? r.y : o.y, u.z = p ? r.z : o.z, u.applyMatrix4(e);
        }
    const c = this.satBounds, l = this.satAxes, h = s[0];
    for (let g = 0; g < 3; g++) {
      const f = l[g], p = c[g], d = 1 << g, u = s[d];
      f.subVectors(h, u), p.setFromPoints(f, s);
    }
    const y = this.alignedSatBounds;
    y[0].setFromPointsField(s, "x"), y[1].setFromPointsField(s, "y"), y[2].setFromPointsField(s, "z"), this.invMatrix.copy(this.matrix).invert(), this.needsUpdate = !1;
  };
})();
Tt.prototype.intersectsBox = /* @__PURE__ */ (function() {
  const a = /* @__PURE__ */ new Kt();
  return function(o) {
    this.needsUpdate && this.update();
    const r = o.min, s = o.max, c = this.satBounds, l = this.satAxes, h = this.alignedSatBounds;
    if (a.min = r.x, a.max = s.x, h[0].isSeparated(a) || (a.min = r.y, a.max = s.y, h[1].isSeparated(a)) || (a.min = r.z, a.max = s.z, h[2].isSeparated(a))) return !1;
    for (let y = 0; y < 3; y++) {
      const g = l[y], f = c[y];
      if (a.setFromBox(g, o), f.isSeparated(a)) return !1;
    }
    return !0;
  };
})();
Tt.prototype.intersectsTriangle = /* @__PURE__ */ (function() {
  const a = /* @__PURE__ */ new Bt(), e = /* @__PURE__ */ new Array(3), o = /* @__PURE__ */ new Kt(), r = /* @__PURE__ */ new Kt(), s = /* @__PURE__ */ new L();
  return function(l) {
    this.needsUpdate && this.update(), l.isExtendedTriangle ? l.needsUpdate && l.update() : (a.copy(l), a.update(), l = a);
    const h = this.satBounds, y = this.satAxes;
    e[0] = l.a, e[1] = l.b, e[2] = l.c;
    for (let d = 0; d < 3; d++) {
      const u = h[d], b = y[d];
      if (o.setFromPoints(b, e), u.isSeparated(o)) return !1;
    }
    const g = l.satBounds, f = l.satAxes, p = this.points;
    for (let d = 0; d < 3; d++) {
      const u = g[d], b = f[d];
      if (o.setFromPoints(b, p), u.isSeparated(o)) return !1;
    }
    for (let d = 0; d < 3; d++) {
      const u = y[d];
      for (let b = 0; b < 4; b++) {
        const I = f[b];
        if (s.crossVectors(u, I), o.setFromPoints(s, e), r.setFromPoints(s, p), o.isSeparated(r)) return !1;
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
  const a = new L();
  return function(o) {
    return this.closestPointToPoint(o, a), o.distanceTo(a);
  };
})();
Tt.prototype.distanceToBox = /* @__PURE__ */ (function() {
  const a = ["x", "y", "z"], e = /* @__PURE__ */ new Array(12).fill().map(() => new At()), o = /* @__PURE__ */ new Array(12).fill().map(() => new At()), r = /* @__PURE__ */ new L(), s = /* @__PURE__ */ new L();
  return function(l, h = 0, y = null, g = null) {
    if (this.needsUpdate && this.update(), this.intersectsBox(l))
      return (y || g) && (l.getCenter(s), this.closestPointToPoint(s, r), l.clampPoint(r, s), y && y.copy(r), g && g.copy(s)), 0;
    const f = h * h, p = l.min, d = l.max, u = this.points;
    let b = 1 / 0;
    for (let S = 0; S < 8; S++) {
      const P = u[S];
      s.copy(P).clamp(p, d);
      const _ = P.distanceToSquared(s);
      if (_ < b && (b = _, y && y.copy(P), g && g.copy(s), _ < f))
        return Math.sqrt(_);
    }
    let I = 0;
    for (let S = 0; S < 3; S++)
      for (let P = 0; P <= 1; P++)
        for (let _ = 0; _ <= 1; _++) {
          const i = (S + 1) % 3, t = (S + 2) % 3, w = P << i | _ << t, n = 1 << S | P << i | _ << t, E = u[w], T = u[n];
          e[I].set(E, T);
          const x = a[S], M = a[i], A = a[t], B = o[I], C = B.start, R = B.end;
          C[x] = p[x], C[M] = P ? p[M] : d[M], C[A] = _ ? p[A] : d[A], R[x] = d[x], R[M] = P ? p[M] : d[M], R[A] = _ ? p[A] : d[A], I++;
        }
    for (let S = 0; S <= 1; S++)
      for (let P = 0; P <= 1; P++)
        for (let _ = 0; _ <= 1; _++) {
          s.x = S ? d.x : p.x, s.y = P ? d.y : p.y, s.z = _ ? d.z : p.z, this.closestPointToPoint(s, r);
          const i = s.distanceToSquared(r);
          if (i < b && (b = i, y && y.copy(r), g && g.copy(s), i < f))
            return Math.sqrt(i);
        }
    for (let S = 0; S < 12; S++) {
      const P = e[S];
      for (let _ = 0; _ < 12; _++) {
        const i = o[_];
        pr(P, i, r, s);
        const t = r.distanceToSquared(s);
        if (t < b && (b = t, y && y.copy(r), g && g.copy(s), t < f))
          return Math.sqrt(t);
      }
    }
    return Math.sqrt(b);
  };
})();
class gi extends hr {
  constructor() {
    super(() => new Bt());
  }
}
const Nt = /* @__PURE__ */ new gi(), Nn = /* @__PURE__ */ new L(), ze = /* @__PURE__ */ new L();
function di(a, e, o = {}, r = 0, s = 1 / 0) {
  const c = r * r, l = s * s;
  let h = 1 / 0, y = null;
  if (a.shapecast(
    {
      boundsTraverseOrder: (f) => (Nn.copy(e).clamp(f.min, f.max), Nn.distanceToSquared(e)),
      intersectsBounds: (f, p, d) => d < h && d < l,
      intersectsTriangle: (f, p) => {
        f.closestPointToPoint(e, Nn);
        const d = e.distanceToSquared(Nn);
        return d < h && (ze.copy(Nn), h = d, y = p), d < c;
      }
    }
  ), h === 1 / 0) return null;
  const g = Math.sqrt(h);
  return o.point ? o.point.copy(ze) : o.point = ze.clone(), o.distance = g, o.faceIndex = y, o;
}
const Yn = parseInt(bo) >= 169, wi = parseInt(bo) <= 161, on = /* @__PURE__ */ new L(), sn = /* @__PURE__ */ new L(), an = /* @__PURE__ */ new L(), Zn = /* @__PURE__ */ new Qt(), jn = /* @__PURE__ */ new Qt(), Qn = /* @__PURE__ */ new Qt(), Br = /* @__PURE__ */ new L(), Er = /* @__PURE__ */ new L(), Cr = /* @__PURE__ */ new L(), Vn = /* @__PURE__ */ new L();
function vi(a, e, o, r, s, c, l, h) {
  let y;
  if (c === Oo ? y = a.intersectTriangle(r, o, e, !0, s) : y = a.intersectTriangle(e, o, r, c !== xo, s), y === null) return null;
  const g = a.origin.distanceTo(s);
  return g < l || g > h ? null : {
    distance: g,
    point: s.clone()
  };
}
function Rr(a, e, o, r, s, c, l, h, y, g, f) {
  on.fromBufferAttribute(e, c), sn.fromBufferAttribute(e, l), an.fromBufferAttribute(e, h);
  const p = vi(a, on, sn, an, Vn, y, g, f);
  if (p) {
    if (r) {
      Zn.fromBufferAttribute(r, c), jn.fromBufferAttribute(r, l), Qn.fromBufferAttribute(r, h), p.uv = new Qt();
      const u = Pt.getInterpolation(Vn, on, sn, an, Zn, jn, Qn, p.uv);
      Yn || (p.uv = u);
    }
    if (s) {
      Zn.fromBufferAttribute(s, c), jn.fromBufferAttribute(s, l), Qn.fromBufferAttribute(s, h), p.uv1 = new Qt();
      const u = Pt.getInterpolation(Vn, on, sn, an, Zn, jn, Qn, p.uv1);
      Yn || (p.uv1 = u), wi && (p.uv2 = p.uv1);
    }
    if (o) {
      Br.fromBufferAttribute(o, c), Er.fromBufferAttribute(o, l), Cr.fromBufferAttribute(o, h), p.normal = new L();
      const u = Pt.getInterpolation(Vn, on, sn, an, Br, Er, Cr, p.normal);
      p.normal.dot(a.direction) > 0 && p.normal.multiplyScalar(-1), Yn || (p.normal = u);
    }
    const d = {
      a: c,
      b: l,
      c: h,
      normal: new L(),
      materialIndex: 0
    };
    if (Pt.getNormal(on, sn, an, d.normal), p.face = d, p.faceIndex = c, Yn) {
      const u = new L();
      Pt.getBarycoord(Vn, on, sn, an, u), p.barycoord = u;
    }
  }
  return p;
}
function Dr(a) {
  return a && a.isMaterial ? a.side : a;
}
function _e(a, e, o, r, s, c, l) {
  const h = r * 3;
  let y = h + 0, g = h + 1, f = h + 2;
  const { index: p, groups: d } = a;
  a.index && (y = p.getX(y), g = p.getX(g), f = p.getX(f));
  const { position: u, normal: b, uv: I, uv1: S } = a.attributes;
  if (Array.isArray(e)) {
    const P = r * 3;
    for (let _ = 0, i = d.length; _ < i; _++) {
      const { start: t, count: w, materialIndex: n } = d[_];
      if (P >= t && P < t + w) {
        const E = Dr(e[n]), T = Rr(o, u, b, I, S, y, g, f, E, c, l);
        if (T)
          if (T.faceIndex = r, T.face.materialIndex = n, s)
            s.push(T);
          else
            return T;
      }
    }
  } else {
    const P = Dr(e), _ = Rr(o, u, b, I, S, y, g, f, P, c, l);
    if (_)
      if (_.faceIndex = r, _.face.materialIndex = 0, s)
        s.push(_);
      else
        return _;
  }
  return null;
}
function bt(a, e, o, r) {
  const s = a.a, c = a.b, l = a.c;
  let h = e, y = e + 1, g = e + 2;
  o && (h = o.getX(h), y = o.getX(y), g = o.getX(g)), s.x = r.getX(h), s.y = r.getY(h), s.z = r.getZ(h), c.x = r.getX(y), c.y = r.getY(y), c.z = r.getZ(y), l.x = r.getX(g), l.y = r.getY(g), l.z = r.getZ(g);
}
function xi(a, e, o, r, s, c, l, h) {
  const { geometry: y, _indirectBuffer: g } = a;
  for (let f = r, p = r + s; f < p; f++)
    _e(y, e, o, f, c, l, h);
}
function bi(a, e, o, r, s, c, l) {
  const { geometry: h, _indirectBuffer: y } = a;
  let g = 1 / 0, f = null;
  for (let p = r, d = r + s; p < d; p++) {
    let u;
    u = _e(h, e, o, p, null, c, l), u && u.distance < g && (f = u, g = u.distance);
  }
  return f;
}
function Ai(a, e, o, r, s, c, l) {
  const { geometry: h } = o, { index: y } = h, g = h.attributes.position;
  for (let f = a, p = e + a; f < p; f++) {
    let d;
    if (d = f, bt(l, d * 3, y, g), l.needsUpdate = !0, r(l, d, s, c))
      return !0;
  }
  return !1;
}
function Mi(a, e = null) {
  e && Array.isArray(e) && (e = new Set(e));
  const o = a.geometry, r = o.index ? o.index.array : null, s = o.attributes.position;
  let c, l, h, y, g = 0;
  const f = a._roots;
  for (let d = 0, u = f.length; d < u; d++)
    c = f[d], l = new Uint32Array(c), h = new Uint16Array(c), y = new Float32Array(c), p(0, g), g += c.byteLength;
  function p(d, u, b = !1) {
    const I = d * 2;
    if (yt(I, h)) {
      const S = xt(d, l), P = Mt(I, h);
      let _ = 1 / 0, i = 1 / 0, t = 1 / 0, w = -1 / 0, n = -1 / 0, E = -1 / 0;
      for (let T = 3 * S, v = 3 * (S + P); T < v; T++) {
        let x = r[T];
        const M = s.getX(x), A = s.getY(x), B = s.getZ(x);
        M < _ && (_ = M), M > w && (w = M), A < i && (i = A), A > n && (n = A), B < t && (t = B), B > E && (E = B);
      }
      return y[d + 0] !== _ || y[d + 1] !== i || y[d + 2] !== t || y[d + 3] !== w || y[d + 4] !== n || y[d + 5] !== E ? (y[d + 0] = _, y[d + 1] = i, y[d + 2] = t, y[d + 3] = w, y[d + 4] = n, y[d + 5] = E, !0) : !1;
    } else {
      const S = wt(d), P = vt(d, l);
      let _ = b, i = !1, t = !1;
      if (e) {
        if (!_) {
          const x = S / dt + u / Ct, M = P / dt + u / Ct;
          i = e.has(x), t = e.has(M), _ = !i && !t;
        }
      } else
        i = !0, t = !0;
      const w = _ || i, n = _ || t;
      let E = !1;
      w && (E = p(S, u, _));
      let T = !1;
      n && (T = p(P, u, _));
      const v = E || T;
      if (v)
        for (let x = 0; x < 3; x++) {
          const M = S + x, A = P + x, B = y[M], C = y[M + 3], R = y[A], z = y[A + 3];
          y[d + x] = B < R ? B : R, y[d + x + 3] = C > z ? C : z;
        }
      return v;
    }
  }
}
function Vt(a, e, o, r, s) {
  let c, l, h, y, g, f;
  const p = 1 / o.direction.x, d = 1 / o.direction.y, u = 1 / o.direction.z, b = o.origin.x, I = o.origin.y, S = o.origin.z;
  let P = e[a], _ = e[a + 3], i = e[a + 1], t = e[a + 3 + 1], w = e[a + 2], n = e[a + 3 + 2];
  return p >= 0 ? (c = (P - b) * p, l = (_ - b) * p) : (c = (_ - b) * p, l = (P - b) * p), d >= 0 ? (h = (i - I) * d, y = (t - I) * d) : (h = (t - I) * d, y = (i - I) * d), c > y || h > l || ((h > c || isNaN(c)) && (c = h), (y < l || isNaN(l)) && (l = y), u >= 0 ? (g = (w - S) * u, f = (n - S) * u) : (g = (n - S) * u, f = (w - S) * u), c > f || g > l) ? !1 : ((g > c || c !== c) && (c = g), (f < l || l !== l) && (l = f), c <= s && l >= r);
}
function _i(a, e, o, r, s, c, l, h) {
  const { geometry: y, _indirectBuffer: g } = a;
  for (let f = r, p = r + s; f < p; f++) {
    let d = g ? g[f] : f;
    _e(y, e, o, d, c, l, h);
  }
}
function Ti(a, e, o, r, s, c, l) {
  const { geometry: h, _indirectBuffer: y } = a;
  let g = 1 / 0, f = null;
  for (let p = r, d = r + s; p < d; p++) {
    let u;
    u = _e(h, e, o, y ? y[p] : p, null, c, l), u && u.distance < g && (f = u, g = u.distance);
  }
  return f;
}
function Si(a, e, o, r, s, c, l) {
  const { geometry: h } = o, { index: y } = h, g = h.attributes.position;
  for (let f = a, p = e + a; f < p; f++) {
    let d;
    if (d = o.resolveTriangleIndex(f), bt(l, d * 3, y, g), l.needsUpdate = !0, r(l, d, s, c))
      return !0;
  }
  return !1;
}
function Ii(a, e, o, r, s, c, l) {
  rt.setBuffer(a._roots[e]), Vt(0, rt.float32Array, r, c, l) && nr(0, a, o, r, s, c, l), rt.clearBuffer();
}
function nr(a, e, o, r, s, c, l) {
  const { float32Array: h, uint16Array: y, uint32Array: g } = rt, f = a * 2;
  if (yt(f, y)) {
    const d = xt(a, g), u = Mt(f, y);
    xi(e, o, r, d, u, s, c, l);
  } else {
    const d = wt(a);
    Vt(d, h, r, c, l) && nr(d, e, o, r, s, c, l);
    const u = vt(a, g);
    Vt(u, h, r, c, l) && nr(u, e, o, r, s, c, l);
  }
}
const Pi = ["x", "y", "z"];
function Bi(a, e, o, r, s, c) {
  rt.setBuffer(a._roots[e]);
  let l = null;
  return Vt(0, rt.float32Array, r, s, c) && (l = er(0, a, o, r, s, c)), rt.clearBuffer(), l;
}
function er(a, e, o, r, s, c) {
  const { float32Array: l, uint16Array: h, uint32Array: y } = rt;
  let g = a * 2;
  if (yt(g, h)) {
    const p = xt(a, y), d = Mt(g, h);
    return bi(e, o, r, p, d, s, c);
  } else {
    const p = lr(a, y), d = Pi[p], b = r.direction[d] >= 0;
    let I, S;
    b ? (I = wt(a), S = vt(a, y)) : (I = vt(a, y), S = wt(a));
    const _ = Vt(I, l, r, s, c) ? er(I, e, o, r, s, c) : null;
    if (_) {
      const w = _.point[d];
      if (b ? w <= l[S + p] : (
        // min bounding data
        w >= l[S + p + 3]
      ))
        return _;
    }
    const t = Vt(S, l, r, s, c) ? er(S, e, o, r, s, c) : null;
    return _ && t ? _.distance <= t.distance ? _ : t : _ || t || null;
  }
}
const Kn = /* @__PURE__ */ new Gt(), Mn = /* @__PURE__ */ new Bt(), _n = /* @__PURE__ */ new Bt(), Fn = /* @__PURE__ */ new Rt(), zr = /* @__PURE__ */ new Tt(), Jn = /* @__PURE__ */ new Tt();
function Ei(a, e, o, r) {
  rt.setBuffer(a._roots[e]);
  const s = rr(0, a, o, r);
  return rt.clearBuffer(), s;
}
function rr(a, e, o, r, s = null) {
  const { float32Array: c, uint16Array: l, uint32Array: h } = rt;
  let y = a * 2;
  if (s === null && (o.boundingBox || o.computeBoundingBox(), zr.set(o.boundingBox.min, o.boundingBox.max, r), s = zr), yt(y, l)) {
    const f = e.geometry, p = f.index, d = f.attributes.position, u = o.index, b = o.attributes.position, I = xt(a, h), S = Mt(y, l);
    if (Fn.copy(r).invert(), o.boundsTree)
      return ft(a, c, Jn), Jn.matrix.copy(Fn), Jn.needsUpdate = !0, o.boundsTree.shapecast({
        intersectsBounds: (_) => Jn.intersectsBox(_),
        intersectsTriangle: (_) => {
          _.a.applyMatrix4(r), _.b.applyMatrix4(r), _.c.applyMatrix4(r), _.needsUpdate = !0;
          for (let i = I * 3, t = (S + I) * 3; i < t; i += 3)
            if (bt(_n, i, p, d), _n.needsUpdate = !0, _.intersectsTriangle(_n))
              return !0;
          return !1;
        }
      });
    {
      const P = Me(o);
      for (let _ = I * 3, i = (S + I) * 3; _ < i; _ += 3) {
        bt(Mn, _, p, d), Mn.a.applyMatrix4(Fn), Mn.b.applyMatrix4(Fn), Mn.c.applyMatrix4(Fn), Mn.needsUpdate = !0;
        for (let t = 0, w = P * 3; t < w; t += 3)
          if (bt(_n, t, u, b), _n.needsUpdate = !0, Mn.intersectsTriangle(_n))
            return !0;
      }
    }
  } else {
    const f = wt(a), p = vt(a, h);
    return ft(f, c, Kn), !!(s.intersectsBox(Kn) && rr(f, e, o, r, s) || (ft(p, c, Kn), s.intersectsBox(Kn) && rr(p, e, o, r, s)));
  }
}
const mn = /* @__PURE__ */ new Rt(), Ne = /* @__PURE__ */ new Tt(), Ln = /* @__PURE__ */ new Tt(), Ci = /* @__PURE__ */ new L(), Ri = /* @__PURE__ */ new L(), Di = /* @__PURE__ */ new L(), zi = /* @__PURE__ */ new L();
function Ni(a, e, o, r = {}, s = {}, c = 0, l = 1 / 0) {
  e.boundingBox || e.computeBoundingBox(), Ne.set(e.boundingBox.min, e.boundingBox.max, o), Ne.needsUpdate = !0;
  const h = a.geometry, y = h.attributes.position, g = h.index, f = e.attributes.position, p = e.index, d = Nt.getPrimitive(), u = Nt.getPrimitive();
  let b = Ci, I = Ri, S = null, P = null;
  s && (S = Di, P = zi);
  let _ = 1 / 0, i = null, t = null;
  return mn.copy(o).invert(), Ln.matrix.copy(mn), a.shapecast(
    {
      boundsTraverseOrder: (w) => Ne.distanceToBox(w),
      intersectsBounds: (w, n, E) => E < _ && E < l ? (n && (Ln.min.copy(w.min), Ln.max.copy(w.max), Ln.needsUpdate = !0), !0) : !1,
      intersectsRange: (w, n) => {
        if (e.boundsTree)
          return e.boundsTree.shapecast({
            boundsTraverseOrder: (T) => Ln.distanceToBox(T),
            intersectsBounds: (T, v, x) => x < _ && x < l,
            intersectsRange: (T, v) => {
              for (let x = T, M = T + v; x < M; x++) {
                bt(u, 3 * x, p, f), u.a.applyMatrix4(o), u.b.applyMatrix4(o), u.c.applyMatrix4(o), u.needsUpdate = !0;
                for (let A = w, B = w + n; A < B; A++) {
                  bt(d, 3 * A, g, y), d.needsUpdate = !0;
                  const C = d.distanceToTriangle(u, b, S);
                  if (C < _ && (I.copy(b), P && P.copy(S), _ = C, i = A, t = x), C < c)
                    return !0;
                }
              }
            }
          });
        {
          const E = Me(e);
          for (let T = 0, v = E; T < v; T++) {
            bt(u, 3 * T, p, f), u.a.applyMatrix4(o), u.b.applyMatrix4(o), u.c.applyMatrix4(o), u.needsUpdate = !0;
            for (let x = w, M = w + n; x < M; x++) {
              bt(d, 3 * x, g, y), d.needsUpdate = !0;
              const A = d.distanceToTriangle(u, b, S);
              if (A < _ && (I.copy(b), P && P.copy(S), _ = A, i = x, t = T), A < c)
                return !0;
            }
          }
        }
      }
    }
  ), Nt.releasePrimitive(d), Nt.releasePrimitive(u), _ === 1 / 0 ? null : (r.point ? r.point.copy(I) : r.point = I.clone(), r.distance = _, r.faceIndex = i, s && (s.point ? s.point.copy(P) : s.point = P.clone(), s.point.applyMatrix4(mn), I.applyMatrix4(mn), s.distance = I.sub(s.point).length(), s.faceIndex = t), r);
}
function Vi(a, e = null) {
  e && Array.isArray(e) && (e = new Set(e));
  const o = a.geometry, r = o.index ? o.index.array : null, s = o.attributes.position;
  let c, l, h, y, g = 0;
  const f = a._roots;
  for (let d = 0, u = f.length; d < u; d++)
    c = f[d], l = new Uint32Array(c), h = new Uint16Array(c), y = new Float32Array(c), p(0, g), g += c.byteLength;
  function p(d, u, b = !1) {
    const I = d * 2;
    if (yt(I, h)) {
      const S = xt(d, l), P = Mt(I, h);
      let _ = 1 / 0, i = 1 / 0, t = 1 / 0, w = -1 / 0, n = -1 / 0, E = -1 / 0;
      for (let T = S, v = S + P; T < v; T++) {
        const x = 3 * a.resolveTriangleIndex(T);
        for (let M = 0; M < 3; M++) {
          let A = x + M;
          A = r ? r[A] : A;
          const B = s.getX(A), C = s.getY(A), R = s.getZ(A);
          B < _ && (_ = B), B > w && (w = B), C < i && (i = C), C > n && (n = C), R < t && (t = R), R > E && (E = R);
        }
      }
      return y[d + 0] !== _ || y[d + 1] !== i || y[d + 2] !== t || y[d + 3] !== w || y[d + 4] !== n || y[d + 5] !== E ? (y[d + 0] = _, y[d + 1] = i, y[d + 2] = t, y[d + 3] = w, y[d + 4] = n, y[d + 5] = E, !0) : !1;
    } else {
      const S = wt(d), P = vt(d, l);
      let _ = b, i = !1, t = !1;
      if (e) {
        if (!_) {
          const x = S / dt + u / Ct, M = P / dt + u / Ct;
          i = e.has(x), t = e.has(M), _ = !i && !t;
        }
      } else
        i = !0, t = !0;
      const w = _ || i, n = _ || t;
      let E = !1;
      w && (E = p(S, u, _));
      let T = !1;
      n && (T = p(P, u, _));
      const v = E || T;
      if (v)
        for (let x = 0; x < 3; x++) {
          const M = S + x, A = P + x, B = y[M], C = y[M + 3], R = y[A], z = y[A + 3];
          y[d + x] = B < R ? B : R, y[d + x + 3] = C > z ? C : z;
        }
      return v;
    }
  }
}
function Fi(a, e, o, r, s, c, l) {
  rt.setBuffer(a._roots[e]), Vt(0, rt.float32Array, r, c, l) && or(0, a, o, r, s, c, l), rt.clearBuffer();
}
function or(a, e, o, r, s, c, l) {
  const { float32Array: h, uint16Array: y, uint32Array: g } = rt, f = a * 2;
  if (yt(f, y)) {
    const d = xt(a, g), u = Mt(f, y);
    _i(e, o, r, d, u, s, c, l);
  } else {
    const d = wt(a);
    Vt(d, h, r, c, l) && or(d, e, o, r, s, c, l);
    const u = vt(a, g);
    Vt(u, h, r, c, l) && or(u, e, o, r, s, c, l);
  }
}
const Li = ["x", "y", "z"];
function Ui(a, e, o, r, s, c) {
  rt.setBuffer(a._roots[e]);
  let l = null;
  return Vt(0, rt.float32Array, r, s, c) && (l = ir(0, a, o, r, s, c)), rt.clearBuffer(), l;
}
function ir(a, e, o, r, s, c) {
  const { float32Array: l, uint16Array: h, uint32Array: y } = rt;
  let g = a * 2;
  if (yt(g, h)) {
    const p = xt(a, y), d = Mt(g, h);
    return Ti(e, o, r, p, d, s, c);
  } else {
    const p = lr(a, y), d = Li[p], b = r.direction[d] >= 0;
    let I, S;
    b ? (I = wt(a), S = vt(a, y)) : (I = vt(a, y), S = wt(a));
    const _ = Vt(I, l, r, s, c) ? ir(I, e, o, r, s, c) : null;
    if (_) {
      const w = _.point[d];
      if (b ? w <= l[S + p] : (
        // min bounding data
        w >= l[S + p + 3]
      ))
        return _;
    }
    const t = Vt(S, l, r, s, c) ? ir(S, e, o, r, s, c) : null;
    return _ && t ? _.distance <= t.distance ? _ : t : _ || t || null;
  }
}
const te = /* @__PURE__ */ new Gt(), Tn = /* @__PURE__ */ new Bt(), Sn = /* @__PURE__ */ new Bt(), Un = /* @__PURE__ */ new Rt(), Nr = /* @__PURE__ */ new Tt(), ne = /* @__PURE__ */ new Tt();
function Oi(a, e, o, r) {
  rt.setBuffer(a._roots[e]);
  const s = sr(0, a, o, r);
  return rt.clearBuffer(), s;
}
function sr(a, e, o, r, s = null) {
  const { float32Array: c, uint16Array: l, uint32Array: h } = rt;
  let y = a * 2;
  if (s === null && (o.boundingBox || o.computeBoundingBox(), Nr.set(o.boundingBox.min, o.boundingBox.max, r), s = Nr), yt(y, l)) {
    const f = e.geometry, p = f.index, d = f.attributes.position, u = o.index, b = o.attributes.position, I = xt(a, h), S = Mt(y, l);
    if (Un.copy(r).invert(), o.boundsTree)
      return ft(a, c, ne), ne.matrix.copy(Un), ne.needsUpdate = !0, o.boundsTree.shapecast({
        intersectsBounds: (_) => ne.intersectsBox(_),
        intersectsTriangle: (_) => {
          _.a.applyMatrix4(r), _.b.applyMatrix4(r), _.c.applyMatrix4(r), _.needsUpdate = !0;
          for (let i = I, t = S + I; i < t; i++)
            if (bt(Sn, 3 * e.resolveTriangleIndex(i), p, d), Sn.needsUpdate = !0, _.intersectsTriangle(Sn))
              return !0;
          return !1;
        }
      });
    {
      const P = Me(o);
      for (let _ = I, i = S + I; _ < i; _++) {
        const t = e.resolveTriangleIndex(_);
        bt(Tn, 3 * t, p, d), Tn.a.applyMatrix4(Un), Tn.b.applyMatrix4(Un), Tn.c.applyMatrix4(Un), Tn.needsUpdate = !0;
        for (let w = 0, n = P * 3; w < n; w += 3)
          if (bt(Sn, w, u, b), Sn.needsUpdate = !0, Tn.intersectsTriangle(Sn))
            return !0;
      }
    }
  } else {
    const f = wt(a), p = vt(a, h);
    return ft(f, c, te), !!(s.intersectsBox(te) && sr(f, e, o, r, s) || (ft(p, c, te), s.intersectsBox(te) && sr(p, e, o, r, s)));
  }
}
const ee = /* @__PURE__ */ new Rt(), Ve = /* @__PURE__ */ new Tt(), On = /* @__PURE__ */ new Tt(), ki = /* @__PURE__ */ new L(), $i = /* @__PURE__ */ new L(), Hi = /* @__PURE__ */ new L(), qi = /* @__PURE__ */ new L();
function Gi(a, e, o, r = {}, s = {}, c = 0, l = 1 / 0) {
  e.boundingBox || e.computeBoundingBox(), Ve.set(e.boundingBox.min, e.boundingBox.max, o), Ve.needsUpdate = !0;
  const h = a.geometry, y = h.attributes.position, g = h.index, f = e.attributes.position, p = e.index, d = Nt.getPrimitive(), u = Nt.getPrimitive();
  let b = ki, I = $i, S = null, P = null;
  s && (S = Hi, P = qi);
  let _ = 1 / 0, i = null, t = null;
  return ee.copy(o).invert(), On.matrix.copy(ee), a.shapecast(
    {
      boundsTraverseOrder: (w) => Ve.distanceToBox(w),
      intersectsBounds: (w, n, E) => E < _ && E < l ? (n && (On.min.copy(w.min), On.max.copy(w.max), On.needsUpdate = !0), !0) : !1,
      intersectsRange: (w, n) => {
        if (e.boundsTree) {
          const E = e.boundsTree;
          return E.shapecast({
            boundsTraverseOrder: (T) => On.distanceToBox(T),
            intersectsBounds: (T, v, x) => x < _ && x < l,
            intersectsRange: (T, v) => {
              for (let x = T, M = T + v; x < M; x++) {
                const A = E.resolveTriangleIndex(x);
                bt(u, 3 * A, p, f), u.a.applyMatrix4(o), u.b.applyMatrix4(o), u.c.applyMatrix4(o), u.needsUpdate = !0;
                for (let B = w, C = w + n; B < C; B++) {
                  const R = a.resolveTriangleIndex(B);
                  bt(d, 3 * R, g, y), d.needsUpdate = !0;
                  const z = d.distanceToTriangle(u, b, S);
                  if (z < _ && (I.copy(b), P && P.copy(S), _ = z, i = B, t = x), z < c)
                    return !0;
                }
              }
            }
          });
        } else {
          const E = Me(e);
          for (let T = 0, v = E; T < v; T++) {
            bt(u, 3 * T, p, f), u.a.applyMatrix4(o), u.b.applyMatrix4(o), u.c.applyMatrix4(o), u.needsUpdate = !0;
            for (let x = w, M = w + n; x < M; x++) {
              const A = a.resolveTriangleIndex(x);
              bt(d, 3 * A, g, y), d.needsUpdate = !0;
              const B = d.distanceToTriangle(u, b, S);
              if (B < _ && (I.copy(b), P && P.copy(S), _ = B, i = x, t = T), B < c)
                return !0;
            }
          }
        }
      }
    }
  ), Nt.releasePrimitive(d), Nt.releasePrimitive(u), _ === 1 / 0 ? null : (r.point ? r.point.copy(I) : r.point = I.clone(), r.distance = _, r.faceIndex = i, s && (s.point ? s.point.copy(P) : s.point = P.clone(), s.point.applyMatrix4(ee), I.applyMatrix4(ee), s.distance = I.sub(s.point).length(), s.faceIndex = t), r);
}
function Vr(a, e, o) {
  return a === null ? null : (a.point.applyMatrix4(e.matrixWorld), a.distance = a.point.distanceTo(o.ray.origin), a.object = e, a);
}
const re = /* @__PURE__ */ new Tt(), oe = /* @__PURE__ */ new ar(), Fr = /* @__PURE__ */ new L(), Lr = /* @__PURE__ */ new Rt(), Ur = /* @__PURE__ */ new L(), Fe = ["getX", "getY", "getZ"];
class ve extends hi {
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
    const r = e.geometry, s = e._roots, c = e._indirectBuffer, l = r.getIndex(), h = {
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
  static deserialize(e, o, r = {}) {
    r = {
      setIndex: !0,
      indirect: !!e.indirectBuffer,
      ...r
    };
    const { index: s, roots: c, indirectBuffer: l } = e;
    e.version || (console.warn(
      "MeshBVH.deserialize: Serialization format has been changed and will be fixed up. It is recommended to regenerate any stored serialized data."
    ), y(c));
    const h = new ve(o, { ...r, [cr]: !0 });
    if (h._roots = c, h._indirectBuffer = l || null, r.setIndex) {
      const g = o.getIndex();
      if (g === null) {
        const f = new de(e.index, 1, !1);
        o.setIndex(f);
      } else g.array !== s && (g.array.set(s), g.needsUpdate = !0);
    }
    return h;
    function y(g) {
      for (let f = 0; f < g.length; f++) {
        const p = g[f], d = new Uint32Array(p), u = new Uint16Array(p);
        for (let b = 0, I = p.byteLength / Ct; b < I; b++) {
          const S = dt * b, P = 2 * S;
          yt(P, u) || (d[S + 6] = d[S + 6] / dt - b);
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
  writePrimitiveBounds(e, o, r) {
    const s = this.geometry, c = this._indirectBuffer, l = s.attributes.position, h = s.index ? s.index.array : null, g = (c ? c[e] : e) * 3;
    let f = g + 0, p = g + 1, d = g + 2;
    h && (f = h[f], p = h[p], d = h[d]);
    for (let u = 0; u < 3; u++) {
      const b = l[Fe[u]](f), I = l[Fe[u]](p), S = l[Fe[u]](d);
      let P = b;
      I < P && (P = I), S < P && (P = S);
      let _ = b;
      I > _ && (_ = I), S > _ && (_ = S), o[r + u] = P, o[r + u + 3] = _;
    }
    return o;
  }
  // precomputes the bounding box for each triangle; required for quickly calculating tree splits.
  // result is an array of size count * 6 where triangle i maps to a
  // [x_center, x_delta, y_center, y_delta, z_center, z_delta] tuple starting at index (i - offset) * 6,
  // representing the center and half-extent in each dimension of triangle i
  computePrimitiveBounds(e, o, r) {
    const s = this.geometry, c = this._indirectBuffer, l = s.attributes.position, h = s.index ? s.index.array : null, y = l.normalized;
    if (e < 0 || o + e - r.offset > r.length / 6)
      throw new Error("MeshBVH: compute triangle bounds range is invalid.");
    const g = l.array, f = l.offset || 0;
    let p = 3;
    l.isInterleavedBufferAttribute && (p = l.data.stride);
    const d = ["getX", "getY", "getZ"], u = r.offset;
    for (let b = e, I = e + o; b < I; b++) {
      const P = (c ? c[b] : b) * 3, _ = (b - u) * 6;
      let i = P + 0, t = P + 1, w = P + 2;
      h && (i = h[i], t = h[t], w = h[w]), y || (i = i * p + f, t = t * p + f, w = w * p + f);
      for (let n = 0; n < 3; n++) {
        let E, T, v;
        y ? (E = l[d[n]](i), T = l[d[n]](t), v = l[d[n]](w)) : (E = g[i + n], T = g[t + n], v = g[w + n]);
        let x = E;
        T < x && (x = T), v < x && (x = v);
        let M = E;
        T > M && (M = T), v > M && (M = v);
        const A = (M - x) / 2, B = n * 2;
        r[_ + B + 0] = x + A, r[_ + B + 1] = A + (Math.abs(x) + A) * fe;
      }
    }
    return r;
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
  raycastObject3D(e, o, r = []) {
    const { material: s } = e;
    if (s === void 0)
      return;
    Lr.copy(e.matrixWorld).invert(), oe.copy(o.ray).applyMatrix4(Lr), Ur.setFromMatrixScale(e.matrixWorld), Fr.copy(oe.direction).multiply(Ur);
    const c = Fr.length(), l = o.near / c, h = o.far / c;
    if (o.firstHitOnly === !0) {
      let y = this.raycastFirst(oe, s, l, h);
      y = Vr(y, e, o), y && r.push(y);
    } else {
      const y = this.raycast(oe, s, l, h);
      for (let g = 0, f = y.length; g < f; g++) {
        const p = Vr(y[g], e, o);
        p && r.push(p);
      }
    }
    return r;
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
    return (this.indirect ? Vi : Mi)(this, e);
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
  raycast(e, o = xr, r = 0, s = 1 / 0) {
    const c = this._roots, l = [], h = this.indirect ? Fi : Ii;
    for (let y = 0, g = c.length; y < g; y++)
      h(this, y, o, e, l, r, s);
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
  raycastFirst(e, o = xr, r = 0, s = 1 / 0) {
    const c = this._roots;
    let l = null;
    const h = this.indirect ? Ui : Bi;
    for (let y = 0, g = c.length; y < g; y++) {
      const f = h(this, y, o, e, r, s);
      f != null && (l == null || f.distance < l.distance) && (l = f);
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
    let r = !1;
    const s = this._roots, c = this.indirect ? Oi : Ei;
    for (let l = 0, h = s.length; l < h && (r = c(this, l, e, o), !r); l++)
      ;
    return r;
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
    const o = Nt.getPrimitive(), r = super.shapecast(
      {
        ...e,
        intersectsPrimitive: e.intersectsTriangle,
        scratchPrimitive: o,
        // TODO: is the performance significant enough for the added complexity here?
        // can we just use one function?
        iterate: this.indirect ? Si : Ai
      }
    );
    return Nt.releasePrimitive(o), r;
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
  bvhcast(e, o, r) {
    let {
      intersectsRanges: s,
      intersectsTriangles: c
    } = r;
    const l = Nt.getPrimitive(), h = this.geometry.index, y = this.geometry.attributes.position, g = Nt.getPrimitive(), f = e.geometry.index, p = e.geometry.attributes.position;
    if (c) {
      if (!(e instanceof ve))
        throw new Error('MeshBVH: "intersectsTriangles" callback can only be used with another MeshBVH.');
      const d = (u, b, I, S, P, _, i, t) => {
        for (let w = I, n = I + S; w < n; w++) {
          const E = e.resolveTriangleIndex(w);
          bt(g, E * 3, f, p), g.a.applyMatrix4(o), g.b.applyMatrix4(o), g.c.applyMatrix4(o), g.needsUpdate = !0;
          for (let T = u, v = u + b; T < v; T++) {
            const x = this.resolveTriangleIndex(T);
            if (bt(l, x * 3, h, y), l.needsUpdate = !0, c(l, g, x, E, P, _, i, t))
              return !0;
          }
        }
        return !1;
      };
      if (s) {
        const u = s;
        s = function(b, I, S, P, _, i, t, w) {
          return u(b, I, S, P, _, i, t, w) ? !0 : d(b, I, S, P, _, i, t, w);
        };
      } else
        s = d;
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
    return re.set(e.min, e.max, o), re.needsUpdate = !0, this.shapecast(
      {
        intersectsBounds: (r) => re.intersectsBox(r),
        intersectsTriangle: (r) => re.intersectsTriangle(r)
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
  closestPointToGeometry(e, o, r = {}, s = {}, c = 0, l = 1 / 0) {
    return (this.indirect ? Gi : Ni)(
      this,
      e,
      o,
      r,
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
  closestPointToPoint(e, o = {}, r = 0, s = 1 / 0) {
    return di(
      this,
      e,
      o,
      r,
      s
    );
  }
}
const To = 1e-6, Xi = To * 0.5, So = Math.pow(10, -Math.log10(To)), Wi = Xi * So;
function qt(a) {
  return ~~(a * So + Wi);
}
function Yi(a) {
  return `${qt(a.x)},${qt(a.y)}`;
}
function Or(a) {
  return `${qt(a.x)},${qt(a.y)},${qt(a.z)}`;
}
function Zi(a) {
  return `${qt(a.x)},${qt(a.y)},${qt(a.z)},${qt(a.w)}`;
}
function ji(a, e, o) {
  o.direction.subVectors(e, a).normalize();
  const r = a.dot(o.direction);
  return o.origin.copy(a).addScaledVector(o.direction, -r), o;
}
function Io() {
  return typeof SharedArrayBuffer < "u";
}
function Qi(a) {
  if (a.buffer instanceof SharedArrayBuffer)
    return a;
  const e = a.constructor, o = a.buffer, r = new SharedArrayBuffer(o.byteLength), s = new Uint8Array(o);
  return new Uint8Array(r).set(s, 0), new e(r);
}
function Ki(a) {
  return a.index ? a.index.count : a.attributes.position.count;
}
function yr(a) {
  return Ki(a) / 3;
}
const Ji = 1e-8, mi = new L();
function ts(a) {
  return ~~(a / 3);
}
function ns(a) {
  return a % 3;
}
function kr(a, e) {
  return a.start - e.start;
}
function $r(a, e) {
  return mi.subVectors(e, a.origin).dot(a.direction);
}
function es(a, e, o, r = Ji) {
  a.sort(kr), e.sort(kr);
  for (let h = 0; h < a.length; h++) {
    const y = a[h];
    for (let g = 0; g < e.length; g++) {
      const f = e[g];
      if (!(f.start > y.end)) {
        if (y.end < f.start || f.end < y.start)
          continue;
        if (y.start <= f.start && y.end >= f.end)
          c(f.end, y.end) || a.splice(h + 1, 0, {
            start: f.end,
            end: y.end,
            index: y.index
          }), y.end = f.start, f.start = 0, f.end = 0;
        else if (y.start >= f.start && y.end <= f.end)
          c(y.end, f.end) || e.splice(g + 1, 0, {
            start: y.end,
            end: f.end,
            index: f.index
          }), f.end = y.start, y.start = 0, y.end = 0;
        else if (y.start <= f.start && y.end <= f.end) {
          const p = y.end;
          y.end = f.start, f.start = p;
        } else if (y.start >= f.start && y.end >= f.end) {
          const p = f.end;
          f.end = y.start, y.start = p;
        } else
          throw new Error();
      }
      if (o.has(y.index) || o.set(y.index, []), o.has(f.index) || o.set(f.index, []), o.get(y.index).push(f.index), o.get(f.index).push(y.index), l(f) && (e.splice(g, 1), g--), l(y)) {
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
    return Math.abs(y - h) < r;
  }
  function l(h) {
    return Math.abs(h.end - h.start) < r;
  }
}
const Hr = 1e-5, qr = 1e-4;
class rs {
  constructor() {
    this._rays = [];
  }
  addRay(e) {
    this._rays.push(e);
  }
  findClosestRay(e) {
    const o = this._rays, r = e.clone();
    r.direction.multiplyScalar(-1);
    let s = 1 / 0, c = null;
    for (let y = 0, g = o.length; y < g; y++) {
      const f = o[y];
      if (l(f, e) && l(f, r))
        continue;
      const p = h(f, e), d = h(f, r), u = Math.min(p, d);
      u < s && (s = u, c = f);
    }
    return c;
    function l(y, g) {
      const f = y.origin.distanceTo(g.origin) > Hr;
      return y.direction.angleTo(g.direction) > qr || f;
    }
    function h(y, g) {
      const f = y.origin.distanceTo(g.origin), p = y.direction.angleTo(g.direction);
      return f / Hr + p / qr;
    }
  }
}
const Le = new L(), Ue = new L(), ie = new ar();
function os(a, e, o) {
  const r = a.attributes, s = a.index, c = r.position, l = /* @__PURE__ */ new Map(), h = /* @__PURE__ */ new Map(), y = Array.from(e), g = new rs();
  for (let f = 0, p = y.length; f < p; f++) {
    const d = y[f], u = ts(d), b = ns(d);
    let I = 3 * u + b, S = 3 * u + (b + 1) % 3;
    s && (I = s.getX(I), S = s.getX(S)), Le.fromBufferAttribute(c, I), Ue.fromBufferAttribute(c, S), ji(Le, Ue, ie);
    let P, _ = g.findClosestRay(ie);
    _ === null && (_ = ie.clone(), g.addRay(_)), h.has(_) || h.set(_, {
      forward: [],
      reverse: [],
      ray: _
    }), P = h.get(_);
    let i = $r(_, Le), t = $r(_, Ue);
    i > t && ([i, t] = [t, i]), ie.direction.dot(_.direction) < 0 ? P.reverse.push({ start: i, end: t, index: d }) : P.forward.push({ start: i, end: t, index: d });
  }
  return h.forEach(({ forward: f, reverse: p }, d) => {
    es(f, p, l, o), f.length === 0 && p.length === 0 && h.delete(d);
  }), {
    disjointConnectivityMap: l,
    fragmentMap: h
  };
}
const is = new Qt(), Oe = new L(), ss = new qn(), ke = ["", "", ""];
class as {
  constructor() {
    this.data = null, this.disjointConnections = null, this.unmatchedDisjointEdges = null, this.unmatchedEdges = -1, this.matchedEdges = -1, this.useDrawRange = !0, this.useAllAttributes = !1, this.matchDisjointEdges = !1, this.degenerateEpsilon = 1e-8;
  }
  getSiblingTriangleIndex(e, o) {
    const r = this.data[e * 3 + o];
    return r === -1 ? -1 : ~~(r / 3);
  }
  getSiblingEdgeIndex(e, o) {
    const r = this.data[e * 3 + o];
    return r === -1 ? -1 : r % 3;
  }
  getDisjointSiblingTriangleIndices(e, o) {
    const r = e * 3 + o, s = this.disjointConnections.get(r);
    return s ? s.map((c) => ~~(c / 3)) : [];
  }
  getDisjointSiblingEdgeIndices(e, o) {
    const r = e * 3 + o, s = this.disjointConnections.get(r);
    return s ? s.map((c) => c % 3) : [];
  }
  isFullyConnected() {
    return this.unmatchedEdges === 0;
  }
  updateFrom(e) {
    const { useAllAttributes: o, useDrawRange: r, matchDisjointEdges: s, degenerateEpsilon: c } = this, l = o ? i : _, h = /* @__PURE__ */ new Map(), { attributes: y } = e, g = o ? Object.keys(y) : null, f = e.index, p = y.position;
    let d = yr(e);
    const u = d;
    let b = 0;
    r && (b = e.drawRange.start, e.drawRange.count !== 1 / 0 && (d = ~~(e.drawRange.count / 3)));
    let I = this.data;
    (!I || I.length < 3 * u) && (I = new Int32Array(3 * u)), I.fill(-1);
    let S = 0, P = /* @__PURE__ */ new Set();
    for (let t = b, w = d * 3 + b; t < w; t += 3) {
      const n = t;
      for (let E = 0; E < 3; E++) {
        let T = n + E;
        f && (T = f.getX(T)), ke[E] = l(T);
      }
      for (let E = 0; E < 3; E++) {
        const T = (E + 1) % 3, v = ke[E], x = ke[T], M = `${x}_${v}`;
        if (h.has(M)) {
          const A = n + E, B = h.get(M);
          I[A] = B, I[B] = A, h.delete(M), S += 2, P.delete(B);
        } else {
          const A = `${v}_${x}`, B = n + E;
          h.set(A, B), P.add(B);
        }
      }
    }
    if (s) {
      const {
        fragmentMap: t,
        disjointConnectivityMap: w
      } = os(e, P, c);
      P.clear(), t.forEach(({ forward: n, reverse: E }) => {
        n.forEach(({ index: T }) => P.add(T)), E.forEach(({ index: T }) => P.add(T));
      }), this.unmatchedDisjointEdges = t, this.disjointConnections = w, S = d * 3 - P.size;
    }
    this.matchedEdges = S, this.unmatchedEdges = P.size, this.data = I;
    function _(t) {
      return Oe.fromBufferAttribute(p, t), Or(Oe);
    }
    function i(t) {
      let w = "";
      for (let n = 0, E = g.length; n < E; n++) {
        const T = y[g[n]];
        let v;
        switch (T.itemSize) {
          case 1:
            v = qt(T.getX(t));
            break;
          case 2:
            v = Yi(is.fromBufferAttribute(T, t));
            break;
          case 3:
            v = Or(Oe.fromBufferAttribute(T, t));
            break;
          case 4:
            v = Zi(ss.fromBufferAttribute(T, t));
            break;
        }
        w !== "" && (w += "|"), w += v;
      }
      return w;
    }
  }
}
class xe extends ko {
  constructor(...e) {
    super(...e), this.isBrush = !0, this._previousMatrix = new Rt(), this._previousMatrix.elements.fill(0), this._halfEdges = null, this._boundsTree = null, this._groupIndices = null, this._hash = null;
  }
  markUpdated() {
    this._previousMatrix.copy(this.matrix);
  }
  isDirty() {
    const { matrix: e, _previousMatrix: o } = this, r = e.elements, s = o.elements;
    for (let c = 0; c < 16; c++)
      if (r[c] !== s[c])
        return !0;
    return !1;
  }
  prepareGeometry() {
    const e = this.geometry, o = e.attributes, r = Io(), s = e.index, c = e.attributes.position, l = s ? `${s.uuid}_${s.count}_${s.version}` : "-1_-1_-1", h = `${c.uuid}_${c.count}_${c.version}`, y = `${e.uuid}_${l}_${h}`;
    if (this._hash === y)
      return;
    if (this._hash = y, r)
      for (const d in o) {
        const u = o[d];
        if (u.isInterleavedBufferAttribute)
          throw new Error("Brush: InterleavedBufferAttributes are not supported.");
        u.array = Qi(u.array);
      }
    e.boundsTree = new ve(e, { targetLeafSize: 3, indirect: !0, useSharedArrayBuffer: r }), e.halfEdges || (e.halfEdges = new as()), e.halfEdges.updateFrom(e);
    const g = yr(e);
    (!e.groupIndices || e.groupIndices.length !== g) && (e.groupIndices = new Uint16Array(g));
    const f = e.groupIndices, p = e.groups;
    for (let d = 0, u = p.length; d < u; d++) {
      const { start: b, count: I } = p[d];
      for (let S = b / 3, P = (b + I) / 3; S < P; S++)
        f[S] = d;
    }
  }
  disposeCacheData() {
    const { geometry: e } = this;
    e.halfEdges = null, e.boundsTree = null, e.groupIndices = null;
  }
}
var cs = Object.getOwnPropertyNames, Dt = (a, e) => function() {
  return e || (0, a[cs(a)[0]])((e = { exports: {} }).exports, e), e.exports;
}, Te = Dt({
  "node_modules/binary-search-bounds/search-bounds.js"(a, e) {
    function o(y, g, f, p, d) {
      for (var u = d + 1; p <= d; ) {
        var b = p + d >>> 1, I = y[b], S = f !== void 0 ? f(I, g) : I - g;
        S >= 0 ? (u = b, d = b - 1) : p = b + 1;
      }
      return u;
    }
    function r(y, g, f, p, d) {
      for (var u = d + 1; p <= d; ) {
        var b = p + d >>> 1, I = y[b], S = f !== void 0 ? f(I, g) : I - g;
        S > 0 ? (u = b, d = b - 1) : p = b + 1;
      }
      return u;
    }
    function s(y, g, f, p, d) {
      for (var u = p - 1; p <= d; ) {
        var b = p + d >>> 1, I = y[b], S = f !== void 0 ? f(I, g) : I - g;
        S < 0 ? (u = b, p = b + 1) : d = b - 1;
      }
      return u;
    }
    function c(y, g, f, p, d) {
      for (var u = p - 1; p <= d; ) {
        var b = p + d >>> 1, I = y[b], S = f !== void 0 ? f(I, g) : I - g;
        S <= 0 ? (u = b, p = b + 1) : d = b - 1;
      }
      return u;
    }
    function l(y, g, f, p, d) {
      for (; p <= d; ) {
        var u = p + d >>> 1, b = y[u], I = f !== void 0 ? f(b, g) : b - g;
        if (I === 0)
          return u;
        I <= 0 ? p = u + 1 : d = u - 1;
      }
      return -1;
    }
    function h(y, g, f, p, d, u) {
      return typeof f == "function" ? u(y, g, f, p === void 0 ? 0 : p | 0, d === void 0 ? y.length - 1 : d | 0) : u(y, g, void 0, f === void 0 ? 0 : f | 0, p === void 0 ? y.length - 1 : p | 0);
    }
    e.exports = {
      ge: function(y, g, f, p, d) {
        return h(y, g, f, p, d, o);
      },
      gt: function(y, g, f, p, d) {
        return h(y, g, f, p, d, r);
      },
      lt: function(y, g, f, p, d) {
        return h(y, g, f, p, d, s);
      },
      le: function(y, g, f, p, d) {
        return h(y, g, f, p, d, c);
      },
      eq: function(y, g, f, p, d) {
        return h(y, g, f, p, d, l);
      }
    };
  }
}), gr = Dt({
  "node_modules/two-product/two-product.js"(a, e) {
    e.exports = r;
    var o = +(Math.pow(2, 27) + 1);
    function r(s, c, l) {
      var h = s * c, y = o * s, g = y - s, f = y - g, p = s - f, d = o * c, u = d - c, b = d - u, I = c - b, S = h - f * b, P = S - p * b, _ = P - f * I, i = p * I - _;
      return l ? (l[0] = i, l[1] = h, l) : [i, h];
    }
  }
}), Po = Dt({
  "node_modules/robust-sum/robust-sum.js"(a, e) {
    e.exports = r;
    function o(s, c) {
      var l = s + c, h = l - s, y = l - h, g = c - h, f = s - y, p = f + g;
      return p ? [p, l] : [l];
    }
    function r(s, c) {
      var l = s.length | 0, h = c.length | 0;
      if (l === 1 && h === 1)
        return o(s[0], c[0]);
      var y = l + h, g = new Array(y), f = 0, p = 0, d = 0, u = Math.abs, b = s[p], I = u(b), S = c[d], P = u(S), _, i;
      I < P ? (i = b, p += 1, p < l && (b = s[p], I = u(b))) : (i = S, d += 1, d < h && (S = c[d], P = u(S))), p < l && I < P || d >= h ? (_ = b, p += 1, p < l && (b = s[p], I = u(b))) : (_ = S, d += 1, d < h && (S = c[d], P = u(S)));
      for (var t = _ + i, w = t - _, n = i - w, E = n, T = t, v, x, M, A, B; p < l && d < h; )
        I < P ? (_ = b, p += 1, p < l && (b = s[p], I = u(b))) : (_ = S, d += 1, d < h && (S = c[d], P = u(S))), i = E, t = _ + i, w = t - _, n = i - w, n && (g[f++] = n), v = T + t, x = v - T, M = v - x, A = t - x, B = T - M, E = B + A, T = v;
      for (; p < l; )
        _ = b, i = E, t = _ + i, w = t - _, n = i - w, n && (g[f++] = n), v = T + t, x = v - T, M = v - x, A = t - x, B = T - M, E = B + A, T = v, p += 1, p < l && (b = s[p]);
      for (; d < h; )
        _ = S, i = E, t = _ + i, w = t - _, n = i - w, n && (g[f++] = n), v = T + t, x = v - T, M = v - x, A = t - x, B = T - M, E = B + A, T = v, d += 1, d < h && (S = c[d]);
      return E && (g[f++] = E), T && (g[f++] = T), f || (g[f++] = 0), g.length = f, g;
    }
  }
}), ls = Dt({
  "node_modules/two-sum/two-sum.js"(a, e) {
    e.exports = o;
    function o(r, s, c) {
      var l = r + s, h = l - r, y = l - h, g = s - h, f = r - y;
      return c ? (c[0] = f + g, c[1] = l, c) : [f + g, l];
    }
  }
}), Bo = Dt({
  "node_modules/robust-scale/robust-scale.js"(a, e) {
    var o = gr(), r = ls();
    e.exports = s;
    function s(c, l) {
      var h = c.length;
      if (h === 1) {
        var y = o(c[0], l);
        return y[0] ? y : [y[1]];
      }
      var g = new Array(2 * h), f = [0.1, 0.1], p = [0.1, 0.1], d = 0;
      o(c[0], l, f), f[0] && (g[d++] = f[0]);
      for (var u = 1; u < h; ++u) {
        o(c[u], l, p);
        var b = f[1];
        r(b, p[0], f), f[0] && (g[d++] = f[0]);
        var I = p[1], S = f[1], P = I + S, _ = P - I, i = S - _;
        f[1] = P, i && (g[d++] = i);
      }
      return f[1] && (g[d++] = f[1]), d === 0 && (g[d++] = 0), g.length = d, g;
    }
  }
}), Eo = Dt({
  "node_modules/robust-subtract/robust-diff.js"(a, e) {
    e.exports = r;
    function o(s, c) {
      var l = s + c, h = l - s, y = l - h, g = c - h, f = s - y, p = f + g;
      return p ? [p, l] : [l];
    }
    function r(s, c) {
      var l = s.length | 0, h = c.length | 0;
      if (l === 1 && h === 1)
        return o(s[0], -c[0]);
      var y = l + h, g = new Array(y), f = 0, p = 0, d = 0, u = Math.abs, b = s[p], I = u(b), S = -c[d], P = u(S), _, i;
      I < P ? (i = b, p += 1, p < l && (b = s[p], I = u(b))) : (i = S, d += 1, d < h && (S = -c[d], P = u(S))), p < l && I < P || d >= h ? (_ = b, p += 1, p < l && (b = s[p], I = u(b))) : (_ = S, d += 1, d < h && (S = -c[d], P = u(S)));
      for (var t = _ + i, w = t - _, n = i - w, E = n, T = t, v, x, M, A, B; p < l && d < h; )
        I < P ? (_ = b, p += 1, p < l && (b = s[p], I = u(b))) : (_ = S, d += 1, d < h && (S = -c[d], P = u(S))), i = E, t = _ + i, w = t - _, n = i - w, n && (g[f++] = n), v = T + t, x = v - T, M = v - x, A = t - x, B = T - M, E = B + A, T = v;
      for (; p < l; )
        _ = b, i = E, t = _ + i, w = t - _, n = i - w, n && (g[f++] = n), v = T + t, x = v - T, M = v - x, A = t - x, B = T - M, E = B + A, T = v, p += 1, p < l && (b = s[p]);
      for (; d < h; )
        _ = S, i = E, t = _ + i, w = t - _, n = i - w, n && (g[f++] = n), v = T + t, x = v - T, M = v - x, A = t - x, B = T - M, E = B + A, T = v, d += 1, d < h && (S = -c[d]);
      return E && (g[f++] = E), T && (g[f++] = T), f || (g[f++] = 0), g.length = f, g;
    }
  }
}), us = Dt({
  "node_modules/robust-orientation/orientation.js"(a, e) {
    var o = gr(), r = Po(), s = Bo(), c = Eo(), l = 5, h = 11102230246251565e-32, y = (3 + 16 * h) * h, g = (7 + 56 * h) * h;
    function f(t, w, n, E) {
      return function(v, x, M) {
        var A = t(t(w(x[1], M[0]), w(-M[1], x[0])), t(w(v[1], x[0]), w(-x[1], v[0]))), B = t(w(v[1], M[0]), w(-M[1], v[0])), C = E(A, B);
        return C[C.length - 1];
      };
    }
    function p(t, w, n, E) {
      return function(v, x, M, A) {
        var B = t(t(n(t(w(M[1], A[0]), w(-A[1], M[0])), x[2]), t(n(t(w(x[1], A[0]), w(-A[1], x[0])), -M[2]), n(t(w(x[1], M[0]), w(-M[1], x[0])), A[2]))), t(n(t(w(x[1], A[0]), w(-A[1], x[0])), v[2]), t(n(t(w(v[1], A[0]), w(-A[1], v[0])), -x[2]), n(t(w(v[1], x[0]), w(-x[1], v[0])), A[2])))), C = t(t(n(t(w(M[1], A[0]), w(-A[1], M[0])), v[2]), t(n(t(w(v[1], A[0]), w(-A[1], v[0])), -M[2]), n(t(w(v[1], M[0]), w(-M[1], v[0])), A[2]))), t(n(t(w(x[1], M[0]), w(-M[1], x[0])), v[2]), t(n(t(w(v[1], M[0]), w(-M[1], v[0])), -x[2]), n(t(w(v[1], x[0]), w(-x[1], v[0])), M[2])))), R = E(B, C);
        return R[R.length - 1];
      };
    }
    function d(t, w, n, E) {
      return function(v, x, M, A, B) {
        var C = t(t(t(n(t(n(t(w(A[1], B[0]), w(-B[1], A[0])), M[2]), t(n(t(w(M[1], B[0]), w(-B[1], M[0])), -A[2]), n(t(w(M[1], A[0]), w(-A[1], M[0])), B[2]))), x[3]), t(n(t(n(t(w(A[1], B[0]), w(-B[1], A[0])), x[2]), t(n(t(w(x[1], B[0]), w(-B[1], x[0])), -A[2]), n(t(w(x[1], A[0]), w(-A[1], x[0])), B[2]))), -M[3]), n(t(n(t(w(M[1], B[0]), w(-B[1], M[0])), x[2]), t(n(t(w(x[1], B[0]), w(-B[1], x[0])), -M[2]), n(t(w(x[1], M[0]), w(-M[1], x[0])), B[2]))), A[3]))), t(n(t(n(t(w(M[1], A[0]), w(-A[1], M[0])), x[2]), t(n(t(w(x[1], A[0]), w(-A[1], x[0])), -M[2]), n(t(w(x[1], M[0]), w(-M[1], x[0])), A[2]))), -B[3]), t(n(t(n(t(w(A[1], B[0]), w(-B[1], A[0])), x[2]), t(n(t(w(x[1], B[0]), w(-B[1], x[0])), -A[2]), n(t(w(x[1], A[0]), w(-A[1], x[0])), B[2]))), v[3]), n(t(n(t(w(A[1], B[0]), w(-B[1], A[0])), v[2]), t(n(t(w(v[1], B[0]), w(-B[1], v[0])), -A[2]), n(t(w(v[1], A[0]), w(-A[1], v[0])), B[2]))), -x[3])))), t(t(n(t(n(t(w(x[1], B[0]), w(-B[1], x[0])), v[2]), t(n(t(w(v[1], B[0]), w(-B[1], v[0])), -x[2]), n(t(w(v[1], x[0]), w(-x[1], v[0])), B[2]))), A[3]), t(n(t(n(t(w(x[1], A[0]), w(-A[1], x[0])), v[2]), t(n(t(w(v[1], A[0]), w(-A[1], v[0])), -x[2]), n(t(w(v[1], x[0]), w(-x[1], v[0])), A[2]))), -B[3]), n(t(n(t(w(M[1], A[0]), w(-A[1], M[0])), x[2]), t(n(t(w(x[1], A[0]), w(-A[1], x[0])), -M[2]), n(t(w(x[1], M[0]), w(-M[1], x[0])), A[2]))), v[3]))), t(n(t(n(t(w(M[1], A[0]), w(-A[1], M[0])), v[2]), t(n(t(w(v[1], A[0]), w(-A[1], v[0])), -M[2]), n(t(w(v[1], M[0]), w(-M[1], v[0])), A[2]))), -x[3]), t(n(t(n(t(w(x[1], A[0]), w(-A[1], x[0])), v[2]), t(n(t(w(v[1], A[0]), w(-A[1], v[0])), -x[2]), n(t(w(v[1], x[0]), w(-x[1], v[0])), A[2]))), M[3]), n(t(n(t(w(x[1], M[0]), w(-M[1], x[0])), v[2]), t(n(t(w(v[1], M[0]), w(-M[1], v[0])), -x[2]), n(t(w(v[1], x[0]), w(-x[1], v[0])), M[2]))), -A[3]))))), R = t(t(t(n(t(n(t(w(A[1], B[0]), w(-B[1], A[0])), M[2]), t(n(t(w(M[1], B[0]), w(-B[1], M[0])), -A[2]), n(t(w(M[1], A[0]), w(-A[1], M[0])), B[2]))), v[3]), n(t(n(t(w(A[1], B[0]), w(-B[1], A[0])), v[2]), t(n(t(w(v[1], B[0]), w(-B[1], v[0])), -A[2]), n(t(w(v[1], A[0]), w(-A[1], v[0])), B[2]))), -M[3])), t(n(t(n(t(w(M[1], B[0]), w(-B[1], M[0])), v[2]), t(n(t(w(v[1], B[0]), w(-B[1], v[0])), -M[2]), n(t(w(v[1], M[0]), w(-M[1], v[0])), B[2]))), A[3]), n(t(n(t(w(M[1], A[0]), w(-A[1], M[0])), v[2]), t(n(t(w(v[1], A[0]), w(-A[1], v[0])), -M[2]), n(t(w(v[1], M[0]), w(-M[1], v[0])), A[2]))), -B[3]))), t(t(n(t(n(t(w(M[1], B[0]), w(-B[1], M[0])), x[2]), t(n(t(w(x[1], B[0]), w(-B[1], x[0])), -M[2]), n(t(w(x[1], M[0]), w(-M[1], x[0])), B[2]))), v[3]), n(t(n(t(w(M[1], B[0]), w(-B[1], M[0])), v[2]), t(n(t(w(v[1], B[0]), w(-B[1], v[0])), -M[2]), n(t(w(v[1], M[0]), w(-M[1], v[0])), B[2]))), -x[3])), t(n(t(n(t(w(x[1], B[0]), w(-B[1], x[0])), v[2]), t(n(t(w(v[1], B[0]), w(-B[1], v[0])), -x[2]), n(t(w(v[1], x[0]), w(-x[1], v[0])), B[2]))), M[3]), n(t(n(t(w(x[1], M[0]), w(-M[1], x[0])), v[2]), t(n(t(w(v[1], M[0]), w(-M[1], v[0])), -x[2]), n(t(w(v[1], x[0]), w(-x[1], v[0])), M[2]))), -B[3])))), z = E(C, R);
        return z[z.length - 1];
      };
    }
    function u(t) {
      var w = t === 3 ? f : t === 4 ? p : d;
      return w(r, o, s, c);
    }
    var b = u(3), I = u(4), S = [
      function() {
        return 0;
      },
      function() {
        return 0;
      },
      function(w, n) {
        return n[0] - w[0];
      },
      function(w, n, E) {
        var T = (w[1] - E[1]) * (n[0] - E[0]), v = (w[0] - E[0]) * (n[1] - E[1]), x = T - v, M;
        if (T > 0) {
          if (v <= 0)
            return x;
          M = T + v;
        } else if (T < 0) {
          if (v >= 0)
            return x;
          M = -(T + v);
        } else
          return x;
        var A = y * M;
        return x >= A || x <= -A ? x : b(w, n, E);
      },
      function(w, n, E, T) {
        var v = w[0] - T[0], x = n[0] - T[0], M = E[0] - T[0], A = w[1] - T[1], B = n[1] - T[1], C = E[1] - T[1], R = w[2] - T[2], z = n[2] - T[2], D = E[2] - T[2], N = x * C, F = M * B, X = M * A, U = v * C, k = v * B, $ = x * A, H = R * (N - F) + z * (X - U) + D * (k - $), q = (Math.abs(N) + Math.abs(F)) * Math.abs(R) + (Math.abs(X) + Math.abs(U)) * Math.abs(z) + (Math.abs(k) + Math.abs($)) * Math.abs(D), Q = g * q;
        return H > Q || -H > Q ? H : I(w, n, E, T);
      }
    ];
    function P(t) {
      var w = S[t.length];
      return w || (w = S[t.length] = u(t.length)), w.apply(void 0, t);
    }
    function _(t, w, n, E, T, v, x) {
      return function(A, B, C, R, z) {
        switch (arguments.length) {
          case 0:
          case 1:
            return 0;
          case 2:
            return E(A, B);
          case 3:
            return T(A, B, C);
          case 4:
            return v(A, B, C, R);
          case 5:
            return x(A, B, C, R, z);
        }
        for (var D = new Array(arguments.length), N = 0; N < arguments.length; ++N)
          D[N] = arguments[N];
        return t(D);
      };
    }
    function i() {
      for (; S.length <= l; )
        S.push(u(S.length));
      e.exports = _.apply(void 0, [P].concat(S));
      for (var t = 0; t <= l; ++t)
        e.exports[t] = S[t];
    }
    i();
  }
}), hs = Dt({
  "node_modules/cdt2d/lib/monotone.js"(a, e) {
    var o = Te(), r = us()[3], s = 0, c = 1, l = 2;
    e.exports = I;
    function h(S, P, _, i, t) {
      this.a = S, this.b = P, this.idx = _, this.lowerIds = i, this.upperIds = t;
    }
    function y(S, P, _, i) {
      this.a = S, this.b = P, this.type = _, this.idx = i;
    }
    function g(S, P) {
      var _ = S.a[0] - P.a[0] || S.a[1] - P.a[1] || S.type - P.type;
      return _ || S.type !== s && (_ = r(S.a, S.b, P.b), _) ? _ : S.idx - P.idx;
    }
    function f(S, P) {
      return r(S.a, S.b, P);
    }
    function p(S, P, _, i, t) {
      for (var w = o.lt(P, i, f), n = o.gt(P, i, f), E = w; E < n; ++E) {
        for (var T = P[E], v = T.lowerIds, M = v.length; M > 1 && r(
          _[v[M - 2]],
          _[v[M - 1]],
          i
        ) > 0; )
          S.push(
            [
              v[M - 1],
              v[M - 2],
              t
            ]
          ), M -= 1;
        v.length = M, v.push(t);
        for (var x = T.upperIds, M = x.length; M > 1 && r(
          _[x[M - 2]],
          _[x[M - 1]],
          i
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
    function d(S, P) {
      var _;
      return S.a[0] < P.a[0] ? _ = r(S.a, S.b, P.a) : _ = r(P.b, P.a, S.a), _ || (P.b[0] < S.b[0] ? _ = r(S.a, S.b, P.b) : _ = r(P.b, P.a, S.b), _ || S.idx - P.idx);
    }
    function u(S, P, _) {
      var i = o.le(S, _, d), t = S[i], w = t.upperIds, n = w[w.length - 1];
      t.upperIds = [n], S.splice(
        i + 1,
        0,
        new h(_.a, _.b, _.idx, [n], w)
      );
    }
    function b(S, P, _) {
      var i = _.a;
      _.a = _.b, _.b = i;
      var t = o.eq(S, _, d), w = S[t], n = S[t - 1];
      n.upperIds = w.upperIds, S.splice(t, 1);
    }
    function I(S, P) {
      for (var _ = S.length, i = P.length, t = [], w = 0; w < _; ++w)
        t.push(new y(
          S[w],
          null,
          s,
          w
        ));
      for (var w = 0; w < i; ++w) {
        var n = P[w], E = S[n[0]], T = S[n[1]];
        E[0] < T[0] ? t.push(
          new y(E, T, l, w),
          new y(T, E, c, w)
        ) : E[0] > T[0] && t.push(
          new y(T, E, l, w),
          new y(E, T, c, w)
        );
      }
      t.sort(g);
      for (var v = t[0].a[0] - (1 + Math.abs(t[0].a[0])) * Math.pow(2, -52), x = [new h([v, 1], [v, 0], -1, [], [])], M = [], w = 0, A = t.length; w < A; ++w) {
        var B = t[w], C = B.type;
        C === s ? p(M, x, S, B.a, B.idx) : C === l ? u(x, S, B) : b(x, S, B);
      }
      return M;
    }
  }
}), fs = Dt({
  "node_modules/cdt2d/lib/triangulation.js"(a, e) {
    var o = Te();
    e.exports = l;
    function r(h, y) {
      this.stars = h, this.edges = y;
    }
    var s = r.prototype;
    function c(h, y, g) {
      for (var f = 1, p = h.length; f < p; f += 2)
        if (h[f - 1] === y && h[f] === g) {
          h[f - 1] = h[p - 2], h[f] = h[p - 1], h.length = p - 2;
          return;
        }
    }
    s.isConstraint = /* @__PURE__ */ (function() {
      var h = [0, 0];
      function y(g, f) {
        return g[0] - f[0] || g[1] - f[1];
      }
      return function(g, f) {
        return h[0] = Math.min(g, f), h[1] = Math.max(g, f), o.eq(this.edges, h, y) >= 0;
      };
    })(), s.removeTriangle = function(h, y, g) {
      var f = this.stars;
      c(f[h], y, g), c(f[y], g, h), c(f[g], h, y);
    }, s.addTriangle = function(h, y, g) {
      var f = this.stars;
      f[h].push(y, g), f[y].push(g, h), f[g].push(h, y);
    }, s.opposite = function(h, y) {
      for (var g = this.stars[y], f = 1, p = g.length; f < p; f += 2)
        if (g[f] === h)
          return g[f - 1];
      return -1;
    }, s.flip = function(h, y) {
      var g = this.opposite(h, y), f = this.opposite(y, h);
      this.removeTriangle(h, y, g), this.removeTriangle(y, h, f), this.addTriangle(h, f, g), this.addTriangle(y, g, f);
    }, s.edges = function() {
      for (var h = this.stars, y = [], g = 0, f = h.length; g < f; ++g)
        for (var p = h[g], d = 0, u = p.length; d < u; d += 2)
          y.push([p[d], p[d + 1]]);
      return y;
    }, s.cells = function() {
      for (var h = this.stars, y = [], g = 0, f = h.length; g < f; ++g)
        for (var p = h[g], d = 0, u = p.length; d < u; d += 2) {
          var b = p[d], I = p[d + 1];
          g < Math.min(b, I) && y.push([g, b, I]);
        }
      return y;
    };
    function l(h, y) {
      for (var g = new Array(h), f = 0; f < h; ++f)
        g[f] = [];
      return new r(g, y);
    }
  }
}), ps = Dt({
  "node_modules/robust-in-sphere/in-sphere.js"(a, e) {
    var o = gr(), r = Po(), s = Eo(), c = Bo(), l = 6;
    function h(i) {
      var t = i === 3 ? p : i === 4 ? d : i === 5 ? u : b;
      return t(r, s, o, c);
    }
    function y() {
      return 0;
    }
    function g() {
      return 0;
    }
    function f() {
      return 0;
    }
    function p(i, t, w, n) {
      function E(T, v, x) {
        var M = w(T[0], T[0]), A = n(M, v[0]), B = n(M, x[0]), C = w(v[0], v[0]), R = n(C, T[0]), z = n(C, x[0]), D = w(x[0], x[0]), N = n(D, T[0]), F = n(D, v[0]), X = i(t(F, z), t(R, A)), U = t(N, B), k = t(X, U);
        return k[k.length - 1];
      }
      return E;
    }
    function d(i, t, w, n) {
      function E(T, v, x, M) {
        var A = i(w(T[0], T[0]), w(T[1], T[1])), B = n(A, v[0]), C = n(A, x[0]), R = n(A, M[0]), z = i(w(v[0], v[0]), w(v[1], v[1])), D = n(z, T[0]), N = n(z, x[0]), F = n(z, M[0]), X = i(w(x[0], x[0]), w(x[1], x[1])), U = n(X, T[0]), k = n(X, v[0]), $ = n(X, M[0]), H = i(w(M[0], M[0]), w(M[1], M[1])), q = n(H, T[0]), Q = n(H, v[0]), O = n(H, x[0]), W = i(i(n(t(O, $), v[1]), i(n(t(Q, F), -x[1]), n(t(k, N), M[1]))), i(n(t(Q, F), T[1]), i(n(t(q, R), -v[1]), n(t(D, B), M[1])))), G = i(i(n(t(O, $), T[1]), i(n(t(q, R), -x[1]), n(t(U, C), M[1]))), i(n(t(k, N), T[1]), i(n(t(U, C), -v[1]), n(t(D, B), x[1])))), Y = t(W, G);
        return Y[Y.length - 1];
      }
      return E;
    }
    function u(i, t, w, n) {
      function E(T, v, x, M, A) {
        var B = i(w(T[0], T[0]), i(w(T[1], T[1]), w(T[2], T[2]))), C = n(B, v[0]), R = n(B, x[0]), z = n(B, M[0]), D = n(B, A[0]), N = i(w(v[0], v[0]), i(w(v[1], v[1]), w(v[2], v[2]))), F = n(N, T[0]), X = n(N, x[0]), U = n(N, M[0]), k = n(N, A[0]), $ = i(w(x[0], x[0]), i(w(x[1], x[1]), w(x[2], x[2]))), H = n($, T[0]), q = n($, v[0]), Q = n($, M[0]), O = n($, A[0]), W = i(w(M[0], M[0]), i(w(M[1], M[1]), w(M[2], M[2]))), G = n(W, T[0]), Y = n(W, v[0]), j = n(W, x[0]), gt = n(W, A[0]), tt = i(w(A[0], A[0]), i(w(A[1], A[1]), w(A[2], A[2]))), J = n(tt, T[0]), Z = n(tt, v[0]), K = n(tt, x[0]), m = n(tt, M[0]), Xt = i(i(i(n(i(n(t(m, gt), x[1]), i(n(t(K, O), -M[1]), n(t(j, Q), A[1]))), v[2]), i(n(i(n(t(m, gt), v[1]), i(n(t(Z, k), -M[1]), n(t(Y, U), A[1]))), -x[2]), n(i(n(t(K, O), v[1]), i(n(t(Z, k), -x[1]), n(t(q, X), A[1]))), M[2]))), i(n(i(n(t(j, Q), v[1]), i(n(t(Y, U), -x[1]), n(t(q, X), M[1]))), -A[2]), i(n(i(n(t(m, gt), v[1]), i(n(t(Z, k), -M[1]), n(t(Y, U), A[1]))), T[2]), n(i(n(t(m, gt), T[1]), i(n(t(J, D), -M[1]), n(t(G, z), A[1]))), -v[2])))), i(i(n(i(n(t(Z, k), T[1]), i(n(t(J, D), -v[1]), n(t(F, C), A[1]))), M[2]), i(n(i(n(t(Y, U), T[1]), i(n(t(G, z), -v[1]), n(t(F, C), M[1]))), -A[2]), n(i(n(t(j, Q), v[1]), i(n(t(Y, U), -x[1]), n(t(q, X), M[1]))), T[2]))), i(n(i(n(t(j, Q), T[1]), i(n(t(G, z), -x[1]), n(t(H, R), M[1]))), -v[2]), i(n(i(n(t(Y, U), T[1]), i(n(t(G, z), -v[1]), n(t(F, C), M[1]))), x[2]), n(i(n(t(q, X), T[1]), i(n(t(H, R), -v[1]), n(t(F, C), x[1]))), -M[2]))))), ot = i(i(i(n(i(n(t(m, gt), x[1]), i(n(t(K, O), -M[1]), n(t(j, Q), A[1]))), T[2]), n(i(n(t(m, gt), T[1]), i(n(t(J, D), -M[1]), n(t(G, z), A[1]))), -x[2])), i(n(i(n(t(K, O), T[1]), i(n(t(J, D), -x[1]), n(t(H, R), A[1]))), M[2]), n(i(n(t(j, Q), T[1]), i(n(t(G, z), -x[1]), n(t(H, R), M[1]))), -A[2]))), i(i(n(i(n(t(K, O), v[1]), i(n(t(Z, k), -x[1]), n(t(q, X), A[1]))), T[2]), n(i(n(t(K, O), T[1]), i(n(t(J, D), -x[1]), n(t(H, R), A[1]))), -v[2])), i(n(i(n(t(Z, k), T[1]), i(n(t(J, D), -v[1]), n(t(F, C), A[1]))), x[2]), n(i(n(t(q, X), T[1]), i(n(t(H, R), -v[1]), n(t(F, C), x[1]))), -A[2])))), et = t(Xt, ot);
        return et[et.length - 1];
      }
      return E;
    }
    function b(i, t, w, n) {
      function E(T, v, x, M, A, B) {
        var C = i(i(w(T[0], T[0]), w(T[1], T[1])), i(w(T[2], T[2]), w(T[3], T[3]))), R = n(C, v[0]), z = n(C, x[0]), D = n(C, M[0]), N = n(C, A[0]), F = n(C, B[0]), X = i(i(w(v[0], v[0]), w(v[1], v[1])), i(w(v[2], v[2]), w(v[3], v[3]))), U = n(X, T[0]), k = n(X, x[0]), $ = n(X, M[0]), H = n(X, A[0]), q = n(X, B[0]), Q = i(i(w(x[0], x[0]), w(x[1], x[1])), i(w(x[2], x[2]), w(x[3], x[3]))), O = n(Q, T[0]), W = n(Q, v[0]), G = n(Q, M[0]), Y = n(Q, A[0]), j = n(Q, B[0]), gt = i(i(w(M[0], M[0]), w(M[1], M[1])), i(w(M[2], M[2]), w(M[3], M[3]))), tt = n(gt, T[0]), J = n(gt, v[0]), Z = n(gt, x[0]), K = n(gt, A[0]), m = n(gt, B[0]), Xt = i(i(w(A[0], A[0]), w(A[1], A[1])), i(w(A[2], A[2]), w(A[3], A[3]))), ot = n(Xt, T[0]), et = n(Xt, v[0]), nt = n(Xt, x[0]), it = n(Xt, M[0]), st = n(Xt, B[0]), zn = i(i(w(B[0], B[0]), w(B[1], B[1])), i(w(B[2], B[2]), w(B[3], B[3]))), at = n(zn, T[0]), ct = n(zn, v[0]), lt = n(zn, x[0]), ut = n(zn, M[0]), ht = n(zn, A[0]), Lo = i(i(i(n(i(i(n(i(n(t(ht, st), M[1]), i(n(t(ut, m), -A[1]), n(t(it, K), B[1]))), x[2]), n(i(n(t(ht, st), x[1]), i(n(t(lt, j), -A[1]), n(t(nt, Y), B[1]))), -M[2])), i(n(i(n(t(ut, m), x[1]), i(n(t(lt, j), -M[1]), n(t(Z, G), B[1]))), A[2]), n(i(n(t(it, K), x[1]), i(n(t(nt, Y), -M[1]), n(t(Z, G), A[1]))), -B[2]))), v[3]), i(n(i(i(n(i(n(t(ht, st), M[1]), i(n(t(ut, m), -A[1]), n(t(it, K), B[1]))), v[2]), n(i(n(t(ht, st), v[1]), i(n(t(ct, q), -A[1]), n(t(et, H), B[1]))), -M[2])), i(n(i(n(t(ut, m), v[1]), i(n(t(ct, q), -M[1]), n(t(J, $), B[1]))), A[2]), n(i(n(t(it, K), v[1]), i(n(t(et, H), -M[1]), n(t(J, $), A[1]))), -B[2]))), -x[3]), n(i(i(n(i(n(t(ht, st), x[1]), i(n(t(lt, j), -A[1]), n(t(nt, Y), B[1]))), v[2]), n(i(n(t(ht, st), v[1]), i(n(t(ct, q), -A[1]), n(t(et, H), B[1]))), -x[2])), i(n(i(n(t(lt, j), v[1]), i(n(t(ct, q), -x[1]), n(t(W, k), B[1]))), A[2]), n(i(n(t(nt, Y), v[1]), i(n(t(et, H), -x[1]), n(t(W, k), A[1]))), -B[2]))), M[3]))), i(i(n(i(i(n(i(n(t(ut, m), x[1]), i(n(t(lt, j), -M[1]), n(t(Z, G), B[1]))), v[2]), n(i(n(t(ut, m), v[1]), i(n(t(ct, q), -M[1]), n(t(J, $), B[1]))), -x[2])), i(n(i(n(t(lt, j), v[1]), i(n(t(ct, q), -x[1]), n(t(W, k), B[1]))), M[2]), n(i(n(t(Z, G), v[1]), i(n(t(J, $), -x[1]), n(t(W, k), M[1]))), -B[2]))), -A[3]), n(i(i(n(i(n(t(it, K), x[1]), i(n(t(nt, Y), -M[1]), n(t(Z, G), A[1]))), v[2]), n(i(n(t(it, K), v[1]), i(n(t(et, H), -M[1]), n(t(J, $), A[1]))), -x[2])), i(n(i(n(t(nt, Y), v[1]), i(n(t(et, H), -x[1]), n(t(W, k), A[1]))), M[2]), n(i(n(t(Z, G), v[1]), i(n(t(J, $), -x[1]), n(t(W, k), M[1]))), -A[2]))), B[3])), i(n(i(i(n(i(n(t(ht, st), M[1]), i(n(t(ut, m), -A[1]), n(t(it, K), B[1]))), v[2]), n(i(n(t(ht, st), v[1]), i(n(t(ct, q), -A[1]), n(t(et, H), B[1]))), -M[2])), i(n(i(n(t(ut, m), v[1]), i(n(t(ct, q), -M[1]), n(t(J, $), B[1]))), A[2]), n(i(n(t(it, K), v[1]), i(n(t(et, H), -M[1]), n(t(J, $), A[1]))), -B[2]))), T[3]), n(i(i(n(i(n(t(ht, st), M[1]), i(n(t(ut, m), -A[1]), n(t(it, K), B[1]))), T[2]), n(i(n(t(ht, st), T[1]), i(n(t(at, F), -A[1]), n(t(ot, N), B[1]))), -M[2])), i(n(i(n(t(ut, m), T[1]), i(n(t(at, F), -M[1]), n(t(tt, D), B[1]))), A[2]), n(i(n(t(it, K), T[1]), i(n(t(ot, N), -M[1]), n(t(tt, D), A[1]))), -B[2]))), -v[3])))), i(i(i(n(i(i(n(i(n(t(ht, st), v[1]), i(n(t(ct, q), -A[1]), n(t(et, H), B[1]))), T[2]), n(i(n(t(ht, st), T[1]), i(n(t(at, F), -A[1]), n(t(ot, N), B[1]))), -v[2])), i(n(i(n(t(ct, q), T[1]), i(n(t(at, F), -v[1]), n(t(U, R), B[1]))), A[2]), n(i(n(t(et, H), T[1]), i(n(t(ot, N), -v[1]), n(t(U, R), A[1]))), -B[2]))), M[3]), n(i(i(n(i(n(t(ut, m), v[1]), i(n(t(ct, q), -M[1]), n(t(J, $), B[1]))), T[2]), n(i(n(t(ut, m), T[1]), i(n(t(at, F), -M[1]), n(t(tt, D), B[1]))), -v[2])), i(n(i(n(t(ct, q), T[1]), i(n(t(at, F), -v[1]), n(t(U, R), B[1]))), M[2]), n(i(n(t(J, $), T[1]), i(n(t(tt, D), -v[1]), n(t(U, R), M[1]))), -B[2]))), -A[3])), i(n(i(i(n(i(n(t(it, K), v[1]), i(n(t(et, H), -M[1]), n(t(J, $), A[1]))), T[2]), n(i(n(t(it, K), T[1]), i(n(t(ot, N), -M[1]), n(t(tt, D), A[1]))), -v[2])), i(n(i(n(t(et, H), T[1]), i(n(t(ot, N), -v[1]), n(t(U, R), A[1]))), M[2]), n(i(n(t(J, $), T[1]), i(n(t(tt, D), -v[1]), n(t(U, R), M[1]))), -A[2]))), B[3]), n(i(i(n(i(n(t(ut, m), x[1]), i(n(t(lt, j), -M[1]), n(t(Z, G), B[1]))), v[2]), n(i(n(t(ut, m), v[1]), i(n(t(ct, q), -M[1]), n(t(J, $), B[1]))), -x[2])), i(n(i(n(t(lt, j), v[1]), i(n(t(ct, q), -x[1]), n(t(W, k), B[1]))), M[2]), n(i(n(t(Z, G), v[1]), i(n(t(J, $), -x[1]), n(t(W, k), M[1]))), -B[2]))), T[3]))), i(i(n(i(i(n(i(n(t(ut, m), x[1]), i(n(t(lt, j), -M[1]), n(t(Z, G), B[1]))), T[2]), n(i(n(t(ut, m), T[1]), i(n(t(at, F), -M[1]), n(t(tt, D), B[1]))), -x[2])), i(n(i(n(t(lt, j), T[1]), i(n(t(at, F), -x[1]), n(t(O, z), B[1]))), M[2]), n(i(n(t(Z, G), T[1]), i(n(t(tt, D), -x[1]), n(t(O, z), M[1]))), -B[2]))), -v[3]), n(i(i(n(i(n(t(ut, m), v[1]), i(n(t(ct, q), -M[1]), n(t(J, $), B[1]))), T[2]), n(i(n(t(ut, m), T[1]), i(n(t(at, F), -M[1]), n(t(tt, D), B[1]))), -v[2])), i(n(i(n(t(ct, q), T[1]), i(n(t(at, F), -v[1]), n(t(U, R), B[1]))), M[2]), n(i(n(t(J, $), T[1]), i(n(t(tt, D), -v[1]), n(t(U, R), M[1]))), -B[2]))), x[3])), i(n(i(i(n(i(n(t(lt, j), v[1]), i(n(t(ct, q), -x[1]), n(t(W, k), B[1]))), T[2]), n(i(n(t(lt, j), T[1]), i(n(t(at, F), -x[1]), n(t(O, z), B[1]))), -v[2])), i(n(i(n(t(ct, q), T[1]), i(n(t(at, F), -v[1]), n(t(U, R), B[1]))), x[2]), n(i(n(t(W, k), T[1]), i(n(t(O, z), -v[1]), n(t(U, R), x[1]))), -B[2]))), -M[3]), n(i(i(n(i(n(t(Z, G), v[1]), i(n(t(J, $), -x[1]), n(t(W, k), M[1]))), T[2]), n(i(n(t(Z, G), T[1]), i(n(t(tt, D), -x[1]), n(t(O, z), M[1]))), -v[2])), i(n(i(n(t(J, $), T[1]), i(n(t(tt, D), -v[1]), n(t(U, R), M[1]))), x[2]), n(i(n(t(W, k), T[1]), i(n(t(O, z), -v[1]), n(t(U, R), x[1]))), -M[2]))), B[3]))))), Uo = i(i(i(n(i(i(n(i(n(t(ht, st), M[1]), i(n(t(ut, m), -A[1]), n(t(it, K), B[1]))), x[2]), n(i(n(t(ht, st), x[1]), i(n(t(lt, j), -A[1]), n(t(nt, Y), B[1]))), -M[2])), i(n(i(n(t(ut, m), x[1]), i(n(t(lt, j), -M[1]), n(t(Z, G), B[1]))), A[2]), n(i(n(t(it, K), x[1]), i(n(t(nt, Y), -M[1]), n(t(Z, G), A[1]))), -B[2]))), T[3]), i(n(i(i(n(i(n(t(ht, st), M[1]), i(n(t(ut, m), -A[1]), n(t(it, K), B[1]))), T[2]), n(i(n(t(ht, st), T[1]), i(n(t(at, F), -A[1]), n(t(ot, N), B[1]))), -M[2])), i(n(i(n(t(ut, m), T[1]), i(n(t(at, F), -M[1]), n(t(tt, D), B[1]))), A[2]), n(i(n(t(it, K), T[1]), i(n(t(ot, N), -M[1]), n(t(tt, D), A[1]))), -B[2]))), -x[3]), n(i(i(n(i(n(t(ht, st), x[1]), i(n(t(lt, j), -A[1]), n(t(nt, Y), B[1]))), T[2]), n(i(n(t(ht, st), T[1]), i(n(t(at, F), -A[1]), n(t(ot, N), B[1]))), -x[2])), i(n(i(n(t(lt, j), T[1]), i(n(t(at, F), -x[1]), n(t(O, z), B[1]))), A[2]), n(i(n(t(nt, Y), T[1]), i(n(t(ot, N), -x[1]), n(t(O, z), A[1]))), -B[2]))), M[3]))), i(i(n(i(i(n(i(n(t(ut, m), x[1]), i(n(t(lt, j), -M[1]), n(t(Z, G), B[1]))), T[2]), n(i(n(t(ut, m), T[1]), i(n(t(at, F), -M[1]), n(t(tt, D), B[1]))), -x[2])), i(n(i(n(t(lt, j), T[1]), i(n(t(at, F), -x[1]), n(t(O, z), B[1]))), M[2]), n(i(n(t(Z, G), T[1]), i(n(t(tt, D), -x[1]), n(t(O, z), M[1]))), -B[2]))), -A[3]), n(i(i(n(i(n(t(it, K), x[1]), i(n(t(nt, Y), -M[1]), n(t(Z, G), A[1]))), T[2]), n(i(n(t(it, K), T[1]), i(n(t(ot, N), -M[1]), n(t(tt, D), A[1]))), -x[2])), i(n(i(n(t(nt, Y), T[1]), i(n(t(ot, N), -x[1]), n(t(O, z), A[1]))), M[2]), n(i(n(t(Z, G), T[1]), i(n(t(tt, D), -x[1]), n(t(O, z), M[1]))), -A[2]))), B[3])), i(n(i(i(n(i(n(t(ht, st), x[1]), i(n(t(lt, j), -A[1]), n(t(nt, Y), B[1]))), v[2]), n(i(n(t(ht, st), v[1]), i(n(t(ct, q), -A[1]), n(t(et, H), B[1]))), -x[2])), i(n(i(n(t(lt, j), v[1]), i(n(t(ct, q), -x[1]), n(t(W, k), B[1]))), A[2]), n(i(n(t(nt, Y), v[1]), i(n(t(et, H), -x[1]), n(t(W, k), A[1]))), -B[2]))), T[3]), n(i(i(n(i(n(t(ht, st), x[1]), i(n(t(lt, j), -A[1]), n(t(nt, Y), B[1]))), T[2]), n(i(n(t(ht, st), T[1]), i(n(t(at, F), -A[1]), n(t(ot, N), B[1]))), -x[2])), i(n(i(n(t(lt, j), T[1]), i(n(t(at, F), -x[1]), n(t(O, z), B[1]))), A[2]), n(i(n(t(nt, Y), T[1]), i(n(t(ot, N), -x[1]), n(t(O, z), A[1]))), -B[2]))), -v[3])))), i(i(i(n(i(i(n(i(n(t(ht, st), v[1]), i(n(t(ct, q), -A[1]), n(t(et, H), B[1]))), T[2]), n(i(n(t(ht, st), T[1]), i(n(t(at, F), -A[1]), n(t(ot, N), B[1]))), -v[2])), i(n(i(n(t(ct, q), T[1]), i(n(t(at, F), -v[1]), n(t(U, R), B[1]))), A[2]), n(i(n(t(et, H), T[1]), i(n(t(ot, N), -v[1]), n(t(U, R), A[1]))), -B[2]))), x[3]), n(i(i(n(i(n(t(lt, j), v[1]), i(n(t(ct, q), -x[1]), n(t(W, k), B[1]))), T[2]), n(i(n(t(lt, j), T[1]), i(n(t(at, F), -x[1]), n(t(O, z), B[1]))), -v[2])), i(n(i(n(t(ct, q), T[1]), i(n(t(at, F), -v[1]), n(t(U, R), B[1]))), x[2]), n(i(n(t(W, k), T[1]), i(n(t(O, z), -v[1]), n(t(U, R), x[1]))), -B[2]))), -A[3])), i(n(i(i(n(i(n(t(nt, Y), v[1]), i(n(t(et, H), -x[1]), n(t(W, k), A[1]))), T[2]), n(i(n(t(nt, Y), T[1]), i(n(t(ot, N), -x[1]), n(t(O, z), A[1]))), -v[2])), i(n(i(n(t(et, H), T[1]), i(n(t(ot, N), -v[1]), n(t(U, R), A[1]))), x[2]), n(i(n(t(W, k), T[1]), i(n(t(O, z), -v[1]), n(t(U, R), x[1]))), -A[2]))), B[3]), n(i(i(n(i(n(t(it, K), x[1]), i(n(t(nt, Y), -M[1]), n(t(Z, G), A[1]))), v[2]), n(i(n(t(it, K), v[1]), i(n(t(et, H), -M[1]), n(t(J, $), A[1]))), -x[2])), i(n(i(n(t(nt, Y), v[1]), i(n(t(et, H), -x[1]), n(t(W, k), A[1]))), M[2]), n(i(n(t(Z, G), v[1]), i(n(t(J, $), -x[1]), n(t(W, k), M[1]))), -A[2]))), T[3]))), i(i(n(i(i(n(i(n(t(it, K), x[1]), i(n(t(nt, Y), -M[1]), n(t(Z, G), A[1]))), T[2]), n(i(n(t(it, K), T[1]), i(n(t(ot, N), -M[1]), n(t(tt, D), A[1]))), -x[2])), i(n(i(n(t(nt, Y), T[1]), i(n(t(ot, N), -x[1]), n(t(O, z), A[1]))), M[2]), n(i(n(t(Z, G), T[1]), i(n(t(tt, D), -x[1]), n(t(O, z), M[1]))), -A[2]))), -v[3]), n(i(i(n(i(n(t(it, K), v[1]), i(n(t(et, H), -M[1]), n(t(J, $), A[1]))), T[2]), n(i(n(t(it, K), T[1]), i(n(t(ot, N), -M[1]), n(t(tt, D), A[1]))), -v[2])), i(n(i(n(t(et, H), T[1]), i(n(t(ot, N), -v[1]), n(t(U, R), A[1]))), M[2]), n(i(n(t(J, $), T[1]), i(n(t(tt, D), -v[1]), n(t(U, R), M[1]))), -A[2]))), x[3])), i(n(i(i(n(i(n(t(nt, Y), v[1]), i(n(t(et, H), -x[1]), n(t(W, k), A[1]))), T[2]), n(i(n(t(nt, Y), T[1]), i(n(t(ot, N), -x[1]), n(t(O, z), A[1]))), -v[2])), i(n(i(n(t(et, H), T[1]), i(n(t(ot, N), -v[1]), n(t(U, R), A[1]))), x[2]), n(i(n(t(W, k), T[1]), i(n(t(O, z), -v[1]), n(t(U, R), x[1]))), -A[2]))), -M[3]), n(i(i(n(i(n(t(Z, G), v[1]), i(n(t(J, $), -x[1]), n(t(W, k), M[1]))), T[2]), n(i(n(t(Z, G), T[1]), i(n(t(tt, D), -x[1]), n(t(O, z), M[1]))), -v[2])), i(n(i(n(t(J, $), T[1]), i(n(t(tt, D), -v[1]), n(t(U, R), M[1]))), x[2]), n(i(n(t(W, k), T[1]), i(n(t(O, z), -v[1]), n(t(U, R), x[1]))), -M[2]))), A[3]))))), vr = t(Lo, Uo);
        return vr[vr.length - 1];
      }
      return E;
    }
    var I = [
      y,
      g,
      f
    ];
    function S(i) {
      var t = I[i.length];
      return t || (t = I[i.length] = h(i.length)), t.apply(void 0, i);
    }
    function P(i, t, w, n, E, T, v, x) {
      function M(A, B, C, R, z, D) {
        switch (arguments.length) {
          case 0:
          case 1:
            return 0;
          case 2:
            return n(A, B);
          case 3:
            return E(A, B, C);
          case 4:
            return T(A, B, C, R);
          case 5:
            return v(A, B, C, R, z);
          case 6:
            return x(A, B, C, R, z, D);
        }
        for (var N = new Array(arguments.length), F = 0; F < arguments.length; ++F)
          N[F] = arguments[F];
        return i(N);
      }
      return M;
    }
    function _() {
      for (; I.length <= l; )
        I.push(h(I.length));
      e.exports = P.apply(void 0, [S].concat(I));
      for (var i = 0; i <= l; ++i)
        e.exports[i] = I[i];
    }
    _();
  }
}), ys = Dt({
  "node_modules/cdt2d/lib/delaunay.js"(a, e) {
    var o = ps()[4];
    Te(), e.exports = s;
    function r(c, l, h, y, g, f) {
      var p = l.opposite(y, g);
      if (!(p < 0)) {
        if (g < y) {
          var d = y;
          y = g, g = d, d = f, f = p, p = d;
        }
        l.isConstraint(y, g) || o(c[y], c[g], c[f], c[p]) < 0 && h.push(y, g);
      }
    }
    function s(c, l) {
      for (var h = [], y = c.length, g = l.stars, f = 0; f < y; ++f)
        for (var p = g[f], d = 1; d < p.length; d += 2) {
          var u = p[d];
          if (!(u < f) && !l.isConstraint(f, u)) {
            for (var b = p[d - 1], I = -1, S = 1; S < p.length; S += 2)
              if (p[S - 1] === u) {
                I = p[S];
                break;
              }
            I < 0 || o(c[f], c[u], c[b], c[I]) < 0 && h.push(f, u);
          }
        }
      for (; h.length > 0; ) {
        for (var u = h.pop(), f = h.pop(), b = -1, I = -1, p = g[f], P = 1; P < p.length; P += 2) {
          var _ = p[P - 1], i = p[P];
          _ === u ? I = i : i === u && (b = _);
        }
        b < 0 || I < 0 || o(c[f], c[u], c[b], c[I]) >= 0 || (l.flip(f, u), r(c, l, h, b, f, I), r(c, l, h, f, I, b), r(c, l, h, I, u, b), r(c, l, h, u, b, I));
      }
    }
  }
}), gs = Dt({
  "node_modules/cdt2d/lib/filter.js"(a, e) {
    var o = Te();
    e.exports = y;
    function r(g, f, p, d, u, b, I) {
      this.cells = g, this.neighbor = f, this.flags = d, this.constraint = p, this.active = u, this.next = b, this.boundary = I;
    }
    var s = r.prototype;
    function c(g, f) {
      return g[0] - f[0] || g[1] - f[1] || g[2] - f[2];
    }
    s.locate = /* @__PURE__ */ (function() {
      var g = [0, 0, 0];
      return function(f, p, d) {
        var u = f, b = p, I = d;
        return p < d ? p < f && (u = p, b = d, I = f) : d < f && (u = d, b = f, I = p), u < 0 ? -1 : (g[0] = u, g[1] = b, g[2] = I, o.eq(this.cells, g, c));
      };
    })();
    function l(g, f) {
      for (var p = g.cells(), d = p.length, u = 0; u < d; ++u) {
        var b = p[u], I = b[0], S = b[1], P = b[2];
        S < P ? S < I && (b[0] = S, b[1] = P, b[2] = I) : P < I && (b[0] = P, b[1] = I, b[2] = S);
      }
      p.sort(c);
      for (var _ = new Array(d), u = 0; u < _.length; ++u)
        _[u] = 0;
      var i = [], t = [], w = new Array(3 * d), n = new Array(3 * d), E = null;
      f && (E = []);
      for (var T = new r(
        p,
        w,
        n,
        _,
        i,
        t,
        E
      ), u = 0; u < d; ++u)
        for (var b = p[u], v = 0; v < 3; ++v) {
          var I = b[v], S = b[(v + 1) % 3], x = w[3 * u + v] = T.locate(S, I, g.opposite(S, I)), M = n[3 * u + v] = g.isConstraint(I, S);
          x < 0 && (M ? t.push(u) : (i.push(u), _[u] = 1), f && E.push([S, I, -1]));
        }
      return T;
    }
    function h(g, f, p) {
      for (var d = 0, u = 0; u < g.length; ++u)
        f[u] === p && (g[d++] = g[u]);
      return g.length = d, g;
    }
    function y(g, f, p) {
      var d = l(g, p);
      if (f === 0)
        return p ? d.cells.concat(d.boundary) : d.cells;
      for (var u = 1, b = d.active, I = d.next, S = d.flags, P = d.cells, _ = d.constraint, i = d.neighbor; b.length > 0 || I.length > 0; ) {
        for (; b.length > 0; ) {
          var t = b.pop();
          if (S[t] !== -u) {
            S[t] = u, P[t];
            for (var w = 0; w < 3; ++w) {
              var n = i[3 * t + w];
              n >= 0 && S[n] === 0 && (_[3 * t + w] ? I.push(n) : (b.push(n), S[n] = u));
            }
          }
        }
        var E = I;
        I = b, b = E, I.length = 0, u = -u;
      }
      var T = h(P, S, f);
      return p ? T.concat(d.boundary) : T;
    }
  }
}), ds = Dt({
  "node_modules/cdt2d/cdt2d.js"(a, e) {
    var o = hs(), r = fs(), s = ys(), c = gs();
    e.exports = f;
    function l(p) {
      return [Math.min(p[0], p[1]), Math.max(p[0], p[1])];
    }
    function h(p, d) {
      return p[0] - d[0] || p[1] - d[1];
    }
    function y(p) {
      return p.map(l).sort(h);
    }
    function g(p, d, u) {
      return d in p ? p[d] : u;
    }
    function f(p, d, u) {
      Array.isArray(d) ? (u = u || {}, d = d || []) : (u = d || {}, d = []);
      var b = !!g(u, "delaunay", !0), I = !!g(u, "interior", !0), S = !!g(u, "exterior", !0), P = !!g(u, "infinity", !1);
      if (!I && !S || p.length === 0)
        return [];
      var _ = o(p, d);
      if (b || I !== S || P) {
        for (var i = r(p.length, y(d)), t = 0; t < _.length; ++t) {
          var w = _[t];
          i.addTriangle(w[0], w[1], w[2]);
        }
        return b && s(p, i), S ? I ? P ? c(i, 0, P) : i.cells() : c(i, 1, P) : c(i, -1);
      } else
        return _;
    }
  }
});
const ws = ds();
class gn {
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
const Gr = 1e-16, vs = 1e-16, pn = new L(), Xr = new L(), Wr = new gn(() => ({ param: 0, index: 0 })), xs = new gn(() => new L());
function bs(a, e, o, r) {
  Wr.clear(), e.length = 0, o.length = 0;
  for (let g = 0, f = a.length; g < f; g++) {
    const p = a[g];
    y(p.start), y(p.end);
  }
  for (let g = 0, f = a.length; g < f; g++) {
    const p = a[g];
    for (let d = g + 1; d < f; d++) {
      const u = a[d];
      p.distanceSqToLine3(u, pn, Xr) < Gr * r && y(Xr);
    }
  }
  const s = [];
  for (let g = 0, f = a.length; g < f; g++) {
    s.length = 0;
    const p = a[g];
    for (let d = 0, u = e.length; d < u; d++) {
      const b = e[d], I = p.closestPointToPointParameter(b, !0);
      if (p.at(I, pn), b.distanceToSquared(pn) < Gr * r) {
        const S = Wr.getInstance();
        S.param = I, S.index = d, s.push(S);
      }
    }
    s.sort(h);
    for (let d = 0, u = s.length - 1; d < u; d++) {
      const b = s[d].index, I = s[d + 1].index;
      b !== I && o.push([b, I]);
    }
  }
  const c = /* @__PURE__ */ new Set();
  let l = 0;
  for (let g = 0, f = o.length; g < f; g++) {
    const p = o[g], d = Math.min(p[0], p[1]), u = Math.max(p[0], p[1]), b = d + "," + u;
    c.has(b) || (c.add(b), o[l++] = p);
  }
  o.length = l;
  function h(g, f) {
    return g.param - f.param;
  }
  function y(g) {
    for (let f = 0; f < e.length; f++) {
      const p = e[f];
      if (g === p || g.distanceToSquared(p) < vs * r)
        return f;
    }
    return e.push(xs.getInstance().copy(g)), e.length - 1;
  }
}
class Yr {
  constructor() {
    this.trianglePool = new gn(() => new Bt()), this.linePool = new gn(() => new At()), this.triangles = [], this.triangleIndices = [], this.constrainedEdges = [], this.triangleConnectivity = [], this.normal = new L(), this.projOrigin = new L(), this.projU = new L(), this.projV = new L(), this.baseTri = new Bt(), this.baseIndices = new Array(3);
  }
  // initialize the class with a triangle to be split
  initialize(e, o = null, r = null, s = null) {
    this.reset();
    const { normal: c, baseTri: l, projU: h, projV: y, projOrigin: g, constrainedEdges: f, linePool: p, baseIndices: d } = this;
    e.getNormal(c), l.copy(e), l.update(), d[0] = o, d[1] = r, d[2] = s, f.length = 0;
    const u = p.getInstance();
    u.start.copy(l.a), u.end.copy(l.b);
    const b = p.getInstance();
    b.start.copy(l.b), b.end.copy(l.c);
    const I = p.getInstance();
    I.start.copy(l.c), I.end.copy(l.a), f.push(u, b, I), g.copy(l.a), h.subVectors(l.b, l.a).normalize(), y.crossVectors(c, h).normalize();
  }
  // Add a pre-computed constraint edge to the splitter
  addConstraintEdge(e) {
    const { constrainedEdges: o, linePool: r } = this, s = r.getInstance().copy(e);
    o.push(s);
  }
  // Project a 3D point onto the 2D frame defined by _projOrigin / _projU / _projV
  _to2D(e, o) {
    const { projOrigin: r, projU: s, projV: c } = this;
    return pn.subVectors(e, r), o.set(pn.dot(s), pn.dot(c), 0);
  }
  _from2D(e, o, r) {
    const { projOrigin: s, projU: c, projV: l } = this;
    return r.copy(s).addScaledVector(c, e).addScaledVector(l, o), r;
  }
  // Run the CDT and populate this.triangles with the result
  triangulate() {
    const { triangles: e, trianglePool: o, triangleConnectivity: r, triangleIndices: s, linePool: c, baseTri: l, constrainedEdges: h, baseIndices: y } = this;
    e.length = 0, o.clear();
    const g = [];
    for (let P = 0, _ = h.length; P < _; P++) {
      const i = h[P], t = c.getInstance();
      this._to2D(i.start, t.start), this._to2D(i.end, t.end), g.push(t);
    }
    let f = 0;
    for (let P = 0; P < 3; P++) {
      const _ = this._to2D(l.points[P], pn);
      f = Math.max(f, Math.abs(_.x), Math.abs(_.y));
    }
    const p = [], d = [];
    bs(g, p, d, f);
    const u = [];
    for (let P = 0, _ = p.length; P < _; P++) {
      const i = p[P];
      u.push([i.x, i.y]);
    }
    const b = ws(u, d, { exterior: !1 }), I = /* @__PURE__ */ new Map();
    for (let P = 0, _ = d.length; P < _; P++) {
      const i = d[P];
      I.set(`${i[0]}_${i[1]}`, -1), I.set(`${i[1]}_${i[0]}`, -1);
    }
    const S = `${y[0]}_${y[1]}_${y[2]}_`;
    for (let P = 0, _ = b.length; P < _; P++) {
      const i = b[P], [t, w, n] = i, E = o.getInstance();
      this._from2D(u[t][0], u[t][1], E.a), this._from2D(u[w][0], u[w][1], E.b), this._from2D(u[n][0], u[n][1], E.c), e.push(E);
      const T = [];
      r.push(T);
      const v = [];
      s.push(v);
      for (let x = 0; x < 3; x++) {
        const M = i[x];
        v.push(M < 3 ? y[M] : S + M);
        const A = i[(x + 1) % 3], B = `${M}_${A}`;
        if (I.has(B)) {
          const C = I.get(B);
          C !== -1 && (T.push(C), r[C].push(P));
        } else {
          const C = `${A}_${M}`;
          I.set(C, P);
        }
      }
    }
  }
  reset() {
    this.trianglePool.clear(), this.linePool.clear(), this.triangles.length = 0, this.triangleIndices.length = 0, this.triangleConnectivity.length = 0, this.constrainedEdges.length = 0;
  }
}
const As = 1e-14, $e = new L(), Zr = new L(), jr = new L();
function en(a, e = As) {
  $e.subVectors(a.b, a.a), Zr.subVectors(a.c, a.a), jr.subVectors(a.b, a.c);
  const o = $e.angleTo(Zr), r = $e.angleTo(jr), s = Math.PI - o - r;
  return Math.abs(o) < e || Math.abs(r) < e || Math.abs(s) < e || a.a.distanceToSquared(a.b) < e || a.a.distanceToSquared(a.c) < e || a.b.distanceToSquared(a.c) < e;
}
const He = 1e-10, kn = 1e-10, Wt = new At(), pt = new At(), Yt = new L(), Qr = new L(), Kr = new L(), se = new Ae(), qe = new Bt();
class Jr {
  constructor() {
    this.trianglePool = new gn(() => new Pt()), this.triangles = [], this.normal = new L();
  }
  // initialize the class with a triangle
  initialize(e) {
    this.reset();
    const { triangles: o, trianglePool: r, normal: s } = this;
    if (Array.isArray(e))
      for (let c = 0, l = e.length; c < l; c++) {
        const h = e[c];
        if (c === 0)
          h.getNormal(s);
        else if (Math.abs(1 - h.getNormal(Yt).dot(s)) > He)
          throw new Error("Triangle Splitter: Cannot initialize with triangles that have different normals.");
        const y = r.getInstance();
        y.copy(h), o.push(y);
      }
    else {
      e.getNormal(s);
      const c = r.getInstance();
      c.copy(e), o.push(c);
    }
  }
  // Split the current set of triangles by passing a single triangle in. If the triangle is
  // coplanar it will attempt to split by the triangle edge planes
  splitByTriangle(e, o) {
    const { triangles: r } = this;
    if (o) {
      for (let c = 0, l = r.length; c < l; c++) {
        const h = r[c];
        h.coplanarCount = 0;
      }
      const s = [e.a, e.b, e.c];
      for (let c = 0; c < 3; c++) {
        const l = (c + 1) % 3, h = s[c], y = s[l];
        e.getNormal(Qr).normalize(), Yt.subVectors(y, h).normalize(), Kr.crossVectors(Qr, Yt), se.setFromNormalAndCoplanarPoint(Kr, h), this.splitByPlane(se, e);
      }
    } else
      e.getPlane(se), this.splitByPlane(se, e);
  }
  // Split the triangles by the given plan. If a triangle is provided then we ensure we
  // intersect the triangle before splitting the plane
  splitByPlane(e, o) {
    const { triangles: r, trianglePool: s } = this;
    qe.copy(o), qe.needsUpdate = !0;
    for (let c = 0, l = r.length; c < l; c++) {
      const h = r[c];
      if (!qe.intersectsTriangle(h, Wt, !0))
        continue;
      const { a: y, b: g, c: f } = h;
      let p = 0, d = -1, u = !1, b = [], I = [];
      const S = [y, g, f];
      for (let P = 0; P < 3; P++) {
        const _ = (P + 1) % 3;
        Wt.start.copy(S[P]), Wt.end.copy(S[_]);
        const i = e.distanceToPoint(Wt.start), t = e.distanceToPoint(Wt.end);
        if (Math.abs(i) < kn && Math.abs(t) < kn) {
          u = !0;
          break;
        }
        if (i > 0 ? b.push(P) : I.push(P), Math.abs(i) < kn)
          continue;
        let w = !!e.intersectLine(Wt, Yt);
        !w && Math.abs(t) < kn && (Yt.copy(Wt.end), w = !0), w && !(Yt.distanceTo(Wt.start) < He) && (Yt.distanceTo(Wt.end) < He && (d = P), p === 0 ? pt.start.copy(Yt) : pt.end.copy(Yt), p++);
      }
      if (!u && p === 2 && pt.distance() > kn)
        if (d !== -1) {
          d = (d + 1) % 3;
          let P = 0;
          P === d && (P = (P + 1) % 3);
          let _ = P + 1;
          _ === d && (_ = (_ + 1) % 3);
          const i = s.getInstance();
          i.a.copy(S[_]), i.b.copy(pt.end), i.c.copy(pt.start), en(i) || r.push(i), h.a.copy(S[P]), h.b.copy(pt.start), h.c.copy(pt.end), en(h) && (r.splice(c, 1), c--, l--);
        } else {
          const P = b.length >= 2 ? I[0] : b[0];
          if (P === 0) {
            let n = pt.start;
            pt.start = pt.end, pt.end = n;
          }
          const _ = (P + 1) % 3, i = (P + 2) % 3, t = s.getInstance(), w = s.getInstance();
          S[_].distanceToSquared(pt.start) < S[i].distanceToSquared(pt.end) ? (t.a.copy(S[_]), t.b.copy(pt.start), t.c.copy(pt.end), w.a.copy(S[_]), w.b.copy(S[i]), w.c.copy(pt.start)) : (t.a.copy(S[i]), t.b.copy(pt.start), t.c.copy(pt.end), w.a.copy(S[_]), w.b.copy(S[i]), w.c.copy(pt.end)), h.a.copy(S[P]), h.b.copy(pt.end), h.c.copy(pt.start), en(t) || r.push(t), en(w) || r.push(w), en(h) && (r.splice(c, 1), c--, l--);
        }
      else p === 3 && console.warn("TriangleClipper: Coplanar clip not handled");
    }
  }
  reset() {
    this.triangles.length = 0, this.trianglePool.clear();
  }
}
class mr {
  constructor() {
    this.coplanarSet = /* @__PURE__ */ new Map(), this.intersectionSet = /* @__PURE__ */ new Map(), this.edgeSet = /* @__PURE__ */ new Map(), this.ids = [];
  }
  add(e, o, r = !1) {
    const { intersectionSet: s, coplanarSet: c, ids: l } = this;
    s.has(e) || (s.set(e, []), l.push(e)), s.get(e).push(o), r && (c.has(e) || c.set(e, /* @__PURE__ */ new Set()), c.get(e).add(o));
  }
  addIntersectionEdge(e, o) {
    const { edgeSet: r } = this;
    r.has(e) || r.set(e, /* @__PURE__ */ new Set()), r.get(e).add(o);
  }
  getIntersectionEdges(e) {
    return this.edgeSet.get(e) || null;
  }
}
const Co = 0, Ro = 1, Ms = 2, _s = 3, Ts = 4, Do = 5, zo = 6, Ge = 1e-10, Ss = 1e-15, Is = 1e-10, Ps = 1e-10, to = new At(), In = new At(), no = new L(), eo = new L(), ro = new L(), Xe = new Ae(), Rn = new L(), be = new L();
function Bs(a, e) {
  a.getNormal(Rn), e.getNormal(be);
  const o = Rn.dot(be);
  if (Math.abs(1 - Math.abs(o)) >= Is)
    return !1;
  const r = Rn.dot(a.a), s = Rn.dot(e.a);
  return Math.abs(r - s) < Ps;
}
function oo(a, e, o, r) {
  let s = 0, c = 1;
  a.delta(no);
  const l = [e.a, e.b, e.c];
  for (let h = 0; h < 3; h++) {
    const y = l[h], g = l[(h + 1) % 3];
    eo.subVectors(g, y), ro.crossVectors(o, eo), Xe.setFromNormalAndCoplanarPoint(ro, y);
    const f = Xe.distanceToPoint(a.start), p = Xe.normal.dot(no);
    if (Math.abs(p) < Ss) {
      if (f < -Ge)
        return null;
      continue;
    }
    const d = -f / p;
    if (p > 0 ? s = Math.max(s, d) : c = Math.min(c, d), s > c + Ge)
      return null;
  }
  return c - s < Ge ? null : (a.at(s, r.start), a.at(c, r.end), r);
}
function io(a, e, o) {
  let r = 0;
  a.getNormal(Rn), e.getNormal(be);
  const s = [e.a, e.b, e.c];
  for (let l = 0; l < 3; l++) {
    In.start.copy(s[l]), In.end.copy(s[(l + 1) % 3]);
    const h = oo(In, a, Rn, to);
    h !== null && (r >= o.length && o.push(new At()), o[r].copy(h), r++);
  }
  const c = [a.a, a.b, a.c];
  for (let l = 0; l < 3; l++) {
    In.start.copy(c[l]), In.end.copy(c[(l + 1) % 3]);
    const h = oo(In, e, be, to);
    h !== null && (r >= o.length && o.push(new At()), o[r].copy(h), r++);
  }
  return r;
}
const Pn = new ar(), so = new Rt(), ae = new At(), We = [], ce = new gn(() => new At()), Bn = -1, En = 1, pe = -2, ye = 2, Hn = 0, cn = 1, dr = 2;
let ge = null;
function ao(a) {
  ge = a;
}
function No(a, e, o = null) {
  a.getMidpoint(Pn.origin), a.getNormal(Pn.direction), o && (Pn.origin.applyMatrix4(o), Pn.direction.transformDirection(o));
  const r = e.raycastFirst(Pn, xo);
  return !!(r && Pn.direction.dot(r.face.normal) > 0) ? Bn : En;
}
function Es(a, e) {
  const o = new mr(), r = new mr();
  return ce.clear(), so.copy(a.matrixWorld).invert().multiply(e.matrixWorld), a.geometry.boundsTree.bvhcast(e.geometry.boundsTree, so, {
    intersectsTriangles(s, c, l, h) {
      if (!en(s) && !en(c)) {
        const g = (Bs(s, c) ? io(s, c, We) : 0) > 2;
        if (g || s.intersectsTriangle(c, ae, !0)) {
          const p = l, d = h;
          if (o.add(p, d, g), r.add(d, p, g), g) {
            const u = io(s, c, We);
            for (let b = 0; b < u; b++) {
              const I = ce.getInstance().copy(We[b]);
              o.addIntersectionEdge(p, I), r.addIntersectionEdge(d, I);
            }
          } else {
            const u = ce.getInstance().copy(ae), b = ce.getInstance().copy(ae);
            o.addIntersectionEdge(p, u), r.addIntersectionEdge(d, b);
          }
          ge && (ge.addEdge(ae), ge.addIntersectingTriangles(l, s, h, c));
        }
      }
      return !1;
    }
  }), { aIntersections: o, bIntersections: r };
}
function Vo(a, e, o = !1) {
  switch (a) {
    case Co:
      if (e === En || e === ye && !o)
        return cn;
      break;
    case Ro:
      if (o) {
        if (e === Bn)
          return Hn;
      } else if (e === En || e === pe)
        return cn;
      break;
    case Ms:
      if (o) {
        if (e === En || e === pe)
          return cn;
      } else if (e === Bn)
        return Hn;
      break;
    case Ts:
      if (e === Bn)
        return Hn;
      if (e === En)
        return cn;
      break;
    case _s:
      if (e === Bn || e === ye && !o)
        return cn;
      break;
    case Do:
      if (!o && (e === En || e === pe))
        return cn;
      break;
    case zo:
      if (!o && (e === Bn || e === ye))
        return cn;
      break;
    default:
      throw new Error(`Unrecognized CSG operation enum "${a}".`);
  }
  return dr;
}
class Cs {
  constructor(e) {
    this.triangle = new Pt().copy(e), this.intersects = {};
  }
  addTriangle(e, o) {
    this.intersects[e] = new Pt().copy(o);
  }
  getIntersectArray() {
    const e = [], { intersects: o } = this;
    for (const r in o)
      e.push(o[r]);
    return e;
  }
}
class co {
  constructor() {
    this.data = {};
  }
  addTriangleIntersection(e, o, r, s) {
    const { data: c } = this;
    c[e] || (c[e] = new Cs(o)), c[e].addTriangle(r, s);
  }
  getTrianglesAsArray(e = null) {
    const { data: o } = this, r = [];
    if (e !== null)
      e in o && r.push(o[e].triangle);
    else
      for (const s in o)
        r.push(o[s].triangle);
    return r;
  }
  getTriangleIndices() {
    return Object.keys(this.data).map((e) => parseInt(e));
  }
  getIntersectionIndices(e) {
    const { data: o } = this;
    return o[e] ? Object.keys(o[e].intersects).map((r) => parseInt(r)) : [];
  }
  getIntersectionsAsArray(e = null, o = null) {
    const { data: r } = this, s = /* @__PURE__ */ new Set(), c = [], l = (h) => {
      if (r[h])
        if (o !== null)
          r[h].intersects[o] && c.push(r[h].intersects[o]);
        else {
          const y = r[h].intersects;
          for (const g in y)
            s.has(g) || (s.add(g), c.push(y[g]));
        }
    };
    if (e !== null)
      l(e);
    else
      for (const h in r)
        l(h);
    return c;
  }
  reset() {
    this.data = {};
  }
}
class Rs {
  constructor() {
    this.enabled = !1, this.triangleIntersectsA = new co(), this.triangleIntersectsB = new co(), this.intersectionEdges = [];
  }
  addIntersectingTriangles(e, o, r, s) {
    const { triangleIntersectsA: c, triangleIntersectsB: l } = this;
    c.addTriangleIntersection(e, o, r, s), l.addTriangleIntersection(r, s, e, o);
  }
  addEdge(e) {
    this.intersectionEdges.push(e.clone());
  }
  reset() {
    this.triangleIntersectsA.reset(), this.triangleIntersectsB.reset(), this.intersectionEdges = [];
  }
  init() {
    this.enabled && (this.reset(), ao(this));
  }
  complete() {
    this.enabled && ao(null);
  }
}
const Et = new Rt(), ln = new Rt(), It = new Rt(), nn = new $o(), Lt = new Pt(), un = new Pt(), Ut = new Pt(), mt = new Pt(), yn = [], Ht = [], le = /* @__PURE__ */ new Set(), lo = new L(), uo = new L(), ho = new gn(() => new Pt()), fo = new L(), ue = [];
function Ds(a, e, o, r, s, c = {}) {
  const { useGroups: l = !0 } = c, { aIntersections: h, bIntersections: y } = Es(a, e), g = [];
  let f = null, p;
  return p = l ? 0 : -1, yo(a, e, h, o, !1, s, p), po(a, e, h, o, !1, r, s, p), o.findIndex((u) => u !== zo && u !== Do) !== -1 && (s.forEach((u) => u.clearIndexMap()), p = l ? a.geometry.groups.length || 1 : -1, yo(e, a, y, o, !0, s, p), po(e, a, y, o, !0, r, s, p)), s.forEach((u) => u.clearIndexMap()), yn.length = 0, {
    groups: g,
    materials: f
  };
}
function po(a, e, o, r, s, c, l, h = 0) {
  Et.copy(e.matrixWorld).invert().multiply(a.matrixWorld), ln.copy(Et).invert(), s ? It.copy(Et) : It.identity();
  const y = It.determinant() < 0;
  nn.getNormalMatrix(It).multiplyScalar(y ? -1 : 1);
  const g = a.geometry.groupIndices, f = a.geometry.index, p = a.geometry.attributes.position, d = e.geometry.boundsTree, u = e.geometry.index, b = e.geometry.attributes.position, I = o.ids;
  for (let S = 0, P = I.length; S < P; S++) {
    const _ = I[S], i = h === -1 ? 0 : g[_] + h, t = 3 * _;
    let w = t + 0, n = t + 1, E = t + 2;
    f && (w = f.getX(w), n = f.getX(n), E = f.getX(E)), Lt.a.fromBufferAttribute(p, w), Lt.b.fromBufferAttribute(p, n), Lt.c.fromBufferAttribute(p, E), s && (Lt.a.applyMatrix4(Et), Lt.b.applyMatrix4(Et), Lt.c.applyMatrix4(Et)), c.reset(), c.initialize(Lt, w, n, E), ue.length = 0, ho.clear(), Lt.getNormal(uo);
    const T = o.coplanarSet.get(_);
    if (T)
      for (const A of T) {
        const B = 3 * A;
        let C = B + 0, R = B + 1, z = B + 2;
        u && (C = u.getX(C), R = u.getX(R), z = u.getX(z));
        const D = ho.getInstance();
        D.a.fromBufferAttribute(b, C), D.b.fromBufferAttribute(b, R), D.c.fromBufferAttribute(b, z), s || (D.a.applyMatrix4(ln), D.b.applyMatrix4(ln), D.c.applyMatrix4(ln)), ue.push(D);
      }
    if (c.addConstraintEdge) {
      const A = o.getIntersectionEdges(_);
      if (A)
        for (const B of A)
          c.addConstraintEdge(B);
      c.triangulate();
    } else {
      const B = o.intersectionSet.get(_);
      for (let C = 0, R = B.length; C < R; C++) {
        const z = B[C], D = T && T.has(z), N = 3 * z;
        let F = N + 0, X = N + 1, U = N + 2;
        u && (F = u.getX(F), X = u.getX(X), U = u.getX(U)), un.a.fromBufferAttribute(b, F), un.b.fromBufferAttribute(b, X), un.c.fromBufferAttribute(b, U), s || (un.a.applyMatrix4(ln), un.b.applyMatrix4(ln), un.c.applyMatrix4(ln)), c.splitByTriangle(un, D);
      }
    }
    const { triangles: v, triangleIndices: x = [], triangleConnectivity: M = [] } = c;
    for (let A = 0, B = l.length; A < B; A++)
      l[A].initInterpolatedAttributeData(a.geometry, It, nn, w, n, E);
    le.clear();
    for (let A = 0, B = v.length; A < B; A++) {
      if (le.has(A))
        continue;
      const C = v[A], R = s ? null : Et;
      let z = null;
      C.getMidpoint(lo);
      for (let D = 0, N = ue.length; D < N; D++) {
        const F = ue[D];
        if (F.containsPoint(lo)) {
          F.getNormal(fo), z = uo.dot(fo) > 0 ? ye : pe;
          break;
        }
      }
      z === null && (z = No(C, d, R)), yn.length = 0, Ht.length = 0;
      for (let D = 0, N = r.length; D < N; D++) {
        const F = Vo(r[D], z, s);
        F !== dr && (yn.push(F), Ht.push(l[D]));
      }
      if (Ht.length !== 0) {
        const D = [A];
        for (; D.length > 0; ) {
          const N = D.pop();
          if (le.has(N))
            continue;
          le.add(N);
          const F = x[N];
          let X = null, U = null, k = null;
          F && (X = F[0], U = F[1], k = F[2]);
          const $ = v[N];
          Lt.getBarycoord($.a, mt.a), Lt.getBarycoord($.b, mt.b), Lt.getBarycoord($.c, mt.c);
          for (let H = 0, q = Ht.length; H < q; H++) {
            const Q = Ht[H], W = yn[H] === Hn, G = y !== W;
            Q.appendInterpolatedAttributeData(i, mt.a, X, G), G ? (Q.appendInterpolatedAttributeData(i, mt.c, k, G), Q.appendInterpolatedAttributeData(i, mt.b, U, G)) : (Q.appendInterpolatedAttributeData(i, mt.b, U, G), Q.appendInterpolatedAttributeData(i, mt.c, k, G));
          }
        }
      }
    }
  }
  return I.length;
}
function yo(a, e, o, r, s, c, l = 0) {
  Et.copy(e.matrixWorld).invert().multiply(a.matrixWorld), s ? It.copy(Et) : It.identity();
  const h = It.determinant() < 0;
  nn.getNormalMatrix(It).multiplyScalar(h ? -1 : 1);
  const y = e.geometry.boundsTree, g = a.geometry.groupIndices, f = a.geometry.index, d = a.geometry.attributes.position, u = [], b = a.geometry.halfEdges, I = new Set(o.ids), S = yr(a.geometry);
  for (let P = 0; P < S && I.size !== S; P++) {
    if (I.has(P))
      continue;
    I.add(P), u.push(P);
    const _ = 3 * P;
    let i = _ + 0, t = _ + 1, w = _ + 2;
    f && (i = f.getX(i), t = f.getX(t), w = f.getX(w)), Ut.a.fromBufferAttribute(d, i), Ut.b.fromBufferAttribute(d, t), Ut.c.fromBufferAttribute(d, w), s && (Ut.a.applyMatrix4(Et), Ut.b.applyMatrix4(Et), Ut.c.applyMatrix4(Et));
    const n = No(Ut, y, s ? null : Et);
    yn.length = 0, Ht.length = 0;
    for (let E = 0, T = r.length; E < T; E++) {
      const v = Vo(r[E], n, s);
      v !== dr && (yn.push(v), Ht.push(c[E]));
    }
    for (; u.length > 0; ) {
      const E = u.pop();
      for (let T = 0; T < 3; T++) {
        const v = b.getSiblingTriangleIndex(E, T);
        v !== -1 && !I.has(v) && (u.push(v), I.add(v));
      }
      if (Ht.length !== 0) {
        const T = 3 * E;
        let v = T + 0, x = T + 1, M = T + 2;
        f && (v = f.getX(v), x = f.getX(x), M = f.getX(M));
        const A = l === -1 ? 0 : g[E] + l;
        if (Ut.a.fromBufferAttribute(d, v), Ut.b.fromBufferAttribute(d, x), Ut.c.fromBufferAttribute(d, M), !en(Ut))
          for (let B = 0, C = Ht.length; B < C; B++) {
            const R = Ht[B], N = yn[B] === Hn !== h;
            R.appendIndexFromGeometry(a.geometry, It, nn, A, v, N), N ? (R.appendIndexFromGeometry(a.geometry, It, nn, A, M, N), R.appendIndexFromGeometry(a.geometry, It, nn, A, x, N)) : (R.appendIndexFromGeometry(a.geometry, It, nn, A, x, N), R.appendIndexFromGeometry(a.geometry, It, nn, A, M, N));
          }
      }
    }
  }
}
function zs(a) {
  return a = ~~a, a + 4 - a % 4;
}
class Ns {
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
    const o = this.type, r = Io() ? SharedArrayBuffer : ArrayBuffer, s = new o(new r(zs(e * o.BYTES_PER_ELEMENT)));
    this.array && s.set(this.array, 0), this.array = s;
  }
  expand() {
    const { array: e, expansionFactor: o } = this;
    this.setSize(e.length * o);
  }
  push(...e) {
    let { array: o, length: r } = this;
    r + e.length > o.length && (this.expand(), o = this.array);
    for (let s = 0, c = e.length; s < c; s++)
      o[r + s] = e[s];
    this.length += e.length;
  }
  clear() {
    this.length = 0;
  }
}
const St = new L(), Ye = new L(), Ze = new L(), je = new L(), he = new qn(), Vs = new qn(), Fs = new qn(), Ls = new qn();
function Us(a, e, o, r, s, c = !1, l = !1) {
  return s.set(0, 0, 0, 0).addScaledVector(a, r.x).addScaledVector(e, r.y).addScaledVector(o, r.z), c && s.normalize(), l && s.multiplyScalar(-1), s;
}
function go(a, e, o) {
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
class Qe extends Ns {
  get count() {
    return this.length / this.itemSize;
  }
  constructor(...e) {
    super(...e), this.itemSize = 1, this.normalized = !1;
  }
}
class Os {
  constructor() {
    this.attributeData = {}, this.groupIndices = [], this.forwardIndexMap = /* @__PURE__ */ new Map(), this.invertedIndexMap = /* @__PURE__ */ new Map(), this.interpolatedFields = {};
  }
  initFromGeometry(e, o) {
    this.clear();
    const { attributeData: r } = this, s = e.attributes;
    for (let c = 0, l = o.length; c < l; c++) {
      const h = o[c], y = s[h], g = y.array.constructor;
      r[h] || (r[h] = new Qe(g)), r[h].setType(g), r[h].itemSize = y.itemSize, r[h].normalized = y.normalized;
    }
    for (const c in r)
      o.includes(c) || delete r[c];
  }
  // init and cache all the attribute data for the given indices so we can use it to append interpolated attribute data
  initInterpolatedAttributeData(e, o, r, s, c, l) {
    const { attributeData: h, interpolatedFields: y } = this, { attributes: g } = e;
    for (const f in h) {
      const p = g[f];
      if (!p)
        throw new Error(`CSG Operations: Attribute ${f} not available on geometry.`);
      let d, u, b;
      if (f === "position" ? (d = Ye.fromBufferAttribute(p, s).applyMatrix4(o), u = Ze.fromBufferAttribute(p, c).applyMatrix4(o), b = je.fromBufferAttribute(p, l).applyMatrix4(o)) : f === "normal" ? (d = Ye.fromBufferAttribute(p, s).applyNormalMatrix(r), u = Ze.fromBufferAttribute(p, c).applyNormalMatrix(r), b = je.fromBufferAttribute(p, l).applyNormalMatrix(r)) : f === "tangent" ? (d = Ye.fromBufferAttribute(p, s).transformDirection(o), u = Ze.fromBufferAttribute(p, c).transformDirection(o), b = je.fromBufferAttribute(p, l).transformDirection(o)) : (d = Vs.fromBufferAttribute(p, s), u = Fs.fromBufferAttribute(p, c), b = Ls.fromBufferAttribute(p, l)), !y[f])
        y[f] = [d.clone(), u.clone(), b.clone()];
      else {
        const I = y[f];
        I[0].copy(d), I[1].copy(u), I[2].copy(b);
      }
    }
  }
  // push data from the given barycoord onto the geometry
  appendInterpolatedAttributeData(e, o, r = null, s = !1) {
    const { groupIndices: c, attributeData: l, interpolatedFields: h, forwardIndexMap: y, invertedIndexMap: g } = this;
    for (; c.length <= e; )
      c.push(new Qe(Uint32Array));
    const f = s ? g : y, p = c[e];
    if (r !== null && f.has(r))
      p.push(f.get(r));
    else {
      f.set(r, l.position.count), p.push(l.position.count);
      for (const d in h) {
        const u = l[d], b = d === "normal" || d === "tangent", I = s && b, S = u.itemSize, [P, _, i] = h[d];
        Us(P, _, i, o, he, b, I), go(he, S, u);
      }
    }
  }
  // append the given vertex index from the source geometry to this one
  appendIndexFromGeometry(e, o, r, s, c, l = !1) {
    const { groupIndices: h, attributeData: y, forwardIndexMap: g, invertedIndexMap: f } = this;
    for (; h.length <= s; )
      h.push(new Qe(Uint32Array));
    const p = l ? f : g, d = h[s];
    if (c !== null && p.has(c))
      d.push(p.get(c));
    else {
      p.set(c, y.position.count), d.push(y.position.count);
      const { attributes: u } = e;
      for (const b in y) {
        const I = y[b], S = u[b];
        if (!S)
          throw new Error(`CSG Operations: Attribute ${b} not available on geometry.`);
        const P = S.itemSize;
        b === "position" ? (St.fromBufferAttribute(S, c).applyMatrix4(o), I.push(St.x, St.y, St.z)) : b === "normal" ? (St.fromBufferAttribute(S, c).applyNormalMatrix(r), l && St.multiplyScalar(-1), I.push(St.x, St.y, St.z)) : b === "tangent" ? (St.fromBufferAttribute(S, c).transformDirection(o), l && St.multiplyScalar(-1), I.push(St.x, St.y, St.z)) : (he.fromBufferAttribute(S, c), go(he, P, I));
      }
    }
  }
  buildGeometry(e, o) {
    let r = !1;
    const { groupIndices: s, attributeData: c } = this, { attributes: l, index: h } = e;
    for (const f in c) {
      const p = c[f], { type: d, itemSize: u, normalized: b, length: I, count: S } = p, P = p.array.buffer;
      let _ = l[f];
      (!_ || _.count < S || _.array.type !== d) && (_ = new de(new d(I), u, b), e.setAttribute(f, _), r = !0), _.array.set(new d(P, 0, I), 0), _.needsUpdate = !0;
    }
    const y = s.reduce((f, p) => p.count + f, 0);
    (!e.index || h.count < y || h.array.type !== Uint32Array) && (e.setIndex(new de(new Uint32Array(y), 1)), r = !0), e.clearGroups();
    let g = 0;
    for (let f = 0, p = Math.min(o.length, s.length); f < p; f++) {
      const { index: d, materialIndex: u } = o[f], { count: b } = s[d], I = s[d].array.buffer;
      b !== 0 && (e.index.array.set(new Uint32Array(I, 0, b), g), e.addGroup(g, b, u), g += b);
    }
    e.setDrawRange(0, g), e.boundsTree = null, e.boundingBox = null, e.boundingSphere = null, r && e.dispose();
  }
  clearIndexMap() {
    this.forwardIndexMap.clear(), this.invertedIndexMap.clear();
  }
  clear() {
    const { groupIndices: e, attributeData: o } = this;
    this.interpolatedFields = {};
    for (const r in o)
      o[r].clear();
    e.forEach((r) => {
      r.clear();
    }), this.clearIndexMap();
  }
}
function ks(a, e) {
  for (const o in a.attributes)
    e.includes(o) || (a.deleteAttribute(o), a.dispose());
  return a;
}
function $s(a, e) {
  const o = [];
  for (let r = 0, s = a.length; r < s; r++) {
    const c = a[r], l = e[c.materialIndex];
    o.push({
      ...c,
      materialIndex: e.indexOf(l)
    });
  }
  return o;
}
function Hs(a, e) {
  const o = [], r = /* @__PURE__ */ new Map();
  for (let s = 0, c = a.length; s < c; s++) {
    const l = a[s];
    r.has(l.materialIndex) || (r.set(l.materialIndex, o.length), o.push(e[l.materialIndex])), l.materialIndex = r.get(l.materialIndex);
  }
  return o;
}
function qs(a) {
  for (let e = 0; e < a.length - 1; e++) {
    const o = a[e], r = a[e + 1];
    if (o.materialIndex === r.materialIndex) {
      const s = o.start, c = r.start + r.count;
      r.start = s, r.count = c - s, a.splice(e, 1), e--;
    }
  }
}
function wo(a, e) {
  let o = e;
  return Array.isArray(e) || (o = [], a.forEach((r) => {
    o[r.materialIndex] = e;
  })), o;
}
class Gs {
  get useCDTClipping() {
    return this.triangleSplitter instanceof Yr;
  }
  set useCDTClipping(e) {
    e !== this.useCDTClipping && (this.triangleSplitter = e ? new Yr() : new Jr());
  }
  constructor() {
    this.triangleSplitter = new Jr(), this.geometryBuilders = [], this.attributes = ["position", "uv", "normal"], this.useGroups = !0, this.consolidateGroups = !0, this.removeUnusedMaterials = !0, this.debug = new Rs();
  }
  getGroupRanges(e) {
    return !this.useGroups || e.groups.length === 0 ? [{ start: 0, count: 1 / 0, materialIndex: 0 }] : e.groups.map((r) => ({ ...r }));
  }
  evaluate(e, o, r, s = new xe()) {
    let c = !0;
    if (Array.isArray(r) || (r = [r]), Array.isArray(s) || (s = [s], c = !1), s.length !== r.length)
      throw new Error("Evaluator: operations and target array passed as different sizes.");
    e.prepareGeometry(), o.prepareGeometry();
    const {
      triangleSplitter: l,
      geometryBuilders: h,
      attributes: y,
      useGroups: g,
      consolidateGroups: f,
      removeUnusedMaterials: p,
      debug: d
    } = this;
    for (; h.length < s.length; )
      h.push(new Os());
    s.forEach((i, t) => {
      h[t].initFromGeometry(e.geometry, y), ks(i.geometry, y);
    }), d.init(), Ds(e, o, r, l, h, { useGroups: g }), d.complete();
    const u = this.getGroupRanges(e.geometry), b = wo(u, e.material), I = this.getGroupRanges(o.geometry), S = wo(I, o.material);
    I.forEach((i) => i.materialIndex += b.length);
    const P = [...b, ...S];
    let _ = [...u, ...I].map((i, t) => ({ ...i, index: t }));
    return g ? g && f && (_ = $s(_, P), _.sort((i, t) => i.materialIndex - t.materialIndex)) : _ = [{ start: 0, count: 1 / 0, index: 0, materialIndex: 0 }], s.forEach((i, t) => {
      const w = i.geometry;
      h[t].buildGeometry(w, _), e.matrixWorld.decompose(i.position, i.quaternion, i.scale), i.updateMatrix(), i.matrixWorld.copy(e.matrixWorld), g ? (i.material = P, f && qs(w.groups), p && (i.material = Hs(w.groups, P))) : i.material = P[0];
    }), c ? s : s[0];
  }
  // TODO: fix
  evaluateHierarchy(e, o = new xe()) {
    e.updateMatrixWorld(!0);
    const r = (c, l) => {
      const h = c.children;
      for (let y = 0, g = h.length; y < g; y++) {
        const f = h[y];
        f.isOperationGroup ? r(f, l) : l(f);
      }
    }, s = (c) => {
      const l = c.children;
      let h = !1;
      for (let g = 0, f = l.length; g < f; g++) {
        const p = l[g];
        h = s(p) || h;
      }
      const y = c.isDirty();
      if (y && c.markUpdated(), h && !c.isOperationGroup) {
        let g;
        return r(c, (f) => {
          g ? g = this.evaluate(g, f, f.operation) : g = this.evaluate(c, f, f.operation);
        }), c._cachedGeometry = g.geometry, c._cachedMaterials = g.material, !0;
      } else
        return h || y;
    };
    return s(e), o.geometry = e._cachedGeometry, o.material = e._cachedMaterials, o;
  }
  reset() {
    this.triangleSplitter.reset();
  }
}
const fn = Math.PI * 2, sa = (a) => a * Math.PI / 180, wr = new V.Quaternion().setFromRotationMatrix(
  new V.Matrix4().set(0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 1)
), Xs = wr.clone().invert();
function aa(a, e, o = [0, 0, 0]) {
  const r = new V.Group();
  r.name = `${a}__Mount`, r.position.set(o[0], o[1], o[2]), r.quaternion.copy(Xs), e.add(r);
  const s = new V.Group();
  s.name = a, r.add(s);
  const c = new V.Group();
  return c.name = `${a}__Content`, c.quaternion.copy(wr), s.add(c), s.userData.canonicalContent = c, { mount: r, joint: s, content: c };
}
function ca(a) {
  return a.userData?.canonicalContent ?? a;
}
function Ws(a, e) {
  a.traverse((o) => {
    const r = o;
    if (!r.isMesh) return;
    r.userData.__baseCastShadow === void 0 && (r.userData.__baseCastShadow = r.castShadow);
    const s = !!r.userData.__baseCastShadow, c = String(r.userData?.componentId ?? ""), l = /hull|superstructure|bridge|funnel|derrick|accommodation|pontoon|column|deck_box|cargo|hangar/i.test(c) || /^TJ-(HULL|SUP|DREDGE-001|DREDGE-002|SPUD)/i.test(c), h = r.isInstancedMesh && r.count > 180, y = Array.isArray(r.material) ? r.material : r.material ? [r.material] : [];
    for (const g of y)
      if (g && g.isMeshPhysicalMaterial) {
        const f = g;
        f.userData.__baseClearcoat === void 0 && (f.userData.__baseClearcoat = f.clearcoat);
        const p = e === "high" ? f.userData.__baseClearcoat : 0;
        f.clearcoat !== p && (f.clearcoat = p, f.needsUpdate = !0);
      }
    if (e === "high") {
      r.castShadow = s;
      return;
    }
    if (e === "medium") {
      r.castShadow = s && !h && !/decal|detail|rail|boat/i.test(r.name);
      return;
    }
    r.castShadow = s && l && !h;
  });
}
function la(a, e) {
  if (!e.length)
    throw new Error("compactMeshMaterials requires at least one material");
  if (!a.groups || a.groups.length === 0)
    return { geometry: a, material: e[0] };
  const o = [], r = /* @__PURE__ */ new Map();
  for (const s of a.groups) {
    if (s.count <= 0) continue;
    const c = s.materialIndex ?? 0;
    let l = r.get(c);
    l === void 0 && (l = o.length, o.push(c), r.set(c, l));
  }
  if (o.length === 0)
    return { geometry: a, material: e[0] };
  if (o.length === 1)
    return a.clearGroups(), { geometry: a, material: e[o[0]] ?? e[0] };
  for (const s of a.groups) {
    const c = r.get(s.materialIndex ?? 0);
    c !== void 0 && (s.materialIndex = c);
  }
  return {
    geometry: a,
    material: o.map((s) => e[s] ?? e[0])
  };
}
function ua(a = "CONTRACT_FRAME") {
  const e = new V.Group();
  return e.name = a, e.quaternion.copy(wr), e;
}
function ha(a) {
  const e = Math.max(0, Math.min(1, a));
  return e * e * (3 - 2 * e);
}
function fa(a, e, o = !0) {
  const r = a.length, s = [], c = [];
  for (let h = 0; h < r - 1; h++) {
    const y = a[h + 1] - a[h];
    s.push(y), c.push((e[h + 1] - e[h]) / (y || 1e-12));
  }
  const l = new Array(r).fill(0);
  l[0] = c[0], l[r - 1] = c[r - 2];
  for (let h = 1; h < r - 1; h++)
    if (c[h - 1] * c[h] <= 0) l[h] = 0;
    else {
      const y = 2 * s[h] + s[h - 1], g = s[h] + 2 * s[h - 1];
      l[h] = (y + g) / (y / c[h - 1] + g / c[h]);
    }
  return (h) => {
    if (o) {
      if (h <= a[0]) return e[0];
      if (h >= a[r - 1]) return e[r - 1];
    }
    let y = 0, g = r - 2;
    for (; y < g; ) {
      const u = y + g + 1 >> 1;
      a[u] <= h ? y = u : g = u - 1;
    }
    const f = Math.max(0, Math.min(1, (h - a[y]) / (s[y] || 1e-12))), p = f * f, d = p * f;
    return (2 * d - 3 * p + 1) * e[y] + (d - 2 * p + f) * s[y] * l[y] + (-2 * d + 3 * p) * e[y + 1] + (d - p) * s[y] * l[y + 1];
  };
}
function pa(a, e) {
  const o = Array.isArray(a) ? new V.Vector3(...a) : a.clone(), r = Array.isArray(e) ? new V.Vector3(...e) : e.clone();
  if (o.lengthSq() < 1e-16 || r.lengthSq() < 1e-16) return new V.Quaternion();
  if (o.normalize(), r.normalize(), o.dot(r) < -0.999999) {
    const c = Math.abs(o.x) < 0.8 ? new V.Vector3(1, 0, 0) : new V.Vector3(0, 1, 0), l = o.clone().cross(c).normalize();
    return new V.Quaternion().setFromAxisAngle(l, Math.PI);
  }
  return new V.Quaternion().setFromUnitVectors(o, r);
}
function ya(a, e = "Z") {
  const o = Array.isArray(a) ? new V.Vector3(...a) : a.clone();
  if (o.lengthSq() < 1e-16) return new V.Quaternion();
  o.normalize();
  const r = e === "Z" ? o : o.clone().negate();
  let s = new V.Vector3(0, 1, 0);
  Math.abs(r.dot(s)) > 0.999 && (s = new V.Vector3(0, 0, 1));
  const c = new V.Vector3().crossVectors(s, r).normalize(), l = new V.Vector3().crossVectors(r, c).normalize();
  return new V.Quaternion().setFromRotationMatrix(new V.Matrix4().makeBasis(c, l, r));
}
function Ys(a) {
  const e = a.replace("#", ""), o = (r) => {
    const s = r / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return [o(parseInt(e.slice(0, 2), 16)), o(parseInt(e.slice(2, 4), 16)), o(parseInt(e.slice(4, 6), 16))];
}
function hn(a) {
  const e = a.linearRgb ?? (a.hex ? Ys(a.hex) : [0.8, 0.8, 0.8]), o = new V.Color().setRGB(e[0], e[1], e[2], V.LinearSRGBColorSpace), r = a.backfaceCull ? V.FrontSide : V.DoubleSide, s = {
    name: a.name,
    color: o,
    metalness: a.metalness ?? 0,
    roughness: a.roughness ?? 0.5,
    side: r,
    shadowSide: V.BackSide
  }, c = a.clearcoat && a.clearcoat > 0 ? new V.MeshPhysicalMaterial({
    ...s,
    clearcoat: a.clearcoat,
    clearcoatRoughness: a.clearcoatRoughness ?? 0.2
  }) : new V.MeshStandardMaterial(s);
  if (a.emissiveIntensity && a.emissiveIntensity > 0) {
    const l = a.emissiveRgb ?? e;
    c.emissive = new V.Color().setRGB(l[0], l[1], l[2], V.LinearSRGBColorSpace), c.emissiveIntensity = a.emissiveIntensity;
  }
  return c;
}
function Zs(a, e) {
  if (!a.length || !e.length) return e;
  const o = (g) => `${Math.round(g[0] * 1e6)},${Math.round(g[1] * 1e6)},${Math.round(g[2] * 1e6)}`, r = a.map(o), s = /* @__PURE__ */ new Map(), c = e.map((g, f) => {
    const p = [];
    for (let d = 0; d < g.length; d++) {
      const u = r[g[d]], b = r[g[(d + 1) % g.length]];
      if (u === b) continue;
      const I = u < b ? `${u}|${b}` : `${b}|${u}`;
      p.push(I);
      let S = s.get(I);
      S || (S = [], s.set(I, S)), S.push({ fi: f, ka: u, kb: b });
    }
    return p;
  });
  if (!s.size) return e;
  const l = e.map((g) => [...g]), h = new Uint8Array(e.length), y = (g, f, p) => {
    for (let d = 0; d < g.length; d++) {
      const u = r[g[d]], b = r[g[(d + 1) % g.length]];
      if (u === f && b === p) return !0;
    }
    return !1;
  };
  for (let g = 0; g < e.length; g++) {
    if (h[g]) continue;
    h[g] = 1;
    const f = [g], p = [g];
    let d = !0;
    for (let P = 0; P < f.length; P++) {
      const _ = f[P];
      for (const i of c[_]) {
        const t = s.get(i);
        if (t.length !== 2) {
          d = !1;
          continue;
        }
        const w = t[0].fi === _ ? t[1] : t[0];
        h[w.fi] || (h[w.fi] = 1, y(l[_], w.ka, w.kb) && l[w.fi].reverse(), f.push(w.fi), p.push(w.fi));
      }
    }
    if (!d) {
      for (const P of p) l[P] = [...e[P]];
      continue;
    }
    const u = a[l[p[0]][0]][0], b = a[l[p[0]][0]][1], I = a[l[p[0]][0]][2];
    let S = 0;
    for (const P of p) {
      const _ = l[P], i = a[_[0]][0] - u, t = a[_[0]][1] - b, w = a[_[0]][2] - I;
      for (let n = 1; n < _.length - 1; n++) {
        const E = a[_[n]][0] - u, T = a[_[n]][1] - b, v = a[_[n]][2] - I, x = a[_[n + 1]][0] - u, M = a[_[n + 1]][1] - b, A = a[_[n + 1]][2] - I, B = T * A - v * M, C = v * x - E * A, R = E * M - T * x;
        S += (i * B + t * C + w * R) / 6;
      }
    }
    if (S < 0)
      for (const P of p) l[P].reverse();
  }
  return l;
}
function Fo(a, e) {
  let o = 0, r = 0, s = 0;
  for (let l = 0; l < e.length; l++) {
    const h = a[e[l]], y = a[e[(l + 1) % e.length]];
    o += (h[1] - y[1]) * (h[2] + y[2]), r += (h[2] - y[2]) * (h[0] + y[0]), s += (h[0] - y[0]) * (h[1] + y[1]);
  }
  const c = Math.hypot(o, r, s) || 1;
  return [o / c, r / c, s / c];
}
function js(a, e, o) {
  if (e.length === 3) return [[0, 1, 2]];
  if (e.length === 4)
    return [
      [0, 1, 2],
      [0, 2, 3]
    ];
  const r = new V.Vector3(o[0], o[1], o[2]), s = new V.Vector3(...a[e[0]]);
  let c = new V.Vector3(0, 0, 1);
  Math.abs(r.dot(c)) > 0.9 && (c = new V.Vector3(1, 0, 0));
  const l = new V.Vector3().crossVectors(c, r).normalize(), h = new V.Vector3().crossVectors(r, l).normalize(), y = [];
  for (let p = 0; p < e.length; p++) {
    const d = new V.Vector3(...a[e[p]]).sub(s);
    y.push(new V.Vector2(d.dot(l), d.dot(h)));
  }
  let g = 0;
  for (let p = 0; p < y.length; p++) {
    const d = y[p], u = y[(p + 1) % y.length];
    g += d.x * u.y - u.x * d.y;
  }
  const f = V.ShapeUtils.triangulateShape(y, []);
  if (!f.length) {
    const p = [];
    for (let d = 1; d + 1 < e.length; d++) p.push([0, d, d + 1]);
    return p;
  }
  return g < 0 ? f.map(([p, d, u]) => [p, u, d]) : f;
}
function ga(a, e, o = {}) {
  const r = e.filter((t) => t.length >= 3);
  if (!a.length || !r.length) return new V.BufferGeometry();
  const s = (t) => Array.isArray(o.smooth) ? !!o.smooth[t] : !!o.smooth, c = (t) => o.matIndices ? o.matIndices[t] ?? 0 : 0, l = r.map((t) => Fo(a, t)), h = new Float64Array(a.length * 3);
  let y = !1;
  for (let t = 0; t < r.length; t++) {
    if (!s(t)) continue;
    y = !0;
    const w = r[t], [n, E, T] = l[t];
    for (let v = 0; v < w.length; v++) {
      const x = a[w[v]], M = a[w[(v + w.length - 1) % w.length]], A = a[w[(v + 1) % w.length]], B = M[0] - x[0], C = M[1] - x[1], R = M[2] - x[2], z = A[0] - x[0], D = A[1] - x[1], N = A[2] - x[2], F = Math.hypot(B, C, R), X = Math.hypot(z, D, N);
      if (F < 1e-12 || X < 1e-12) continue;
      const U = Math.max(-1, Math.min(1, (B * z + C * D + R * N) / (F * X))), k = Math.acos(U), $ = w[v] * 3;
      h[$] += n * k, h[$ + 1] += E * k, h[$ + 2] += T * k;
    }
  }
  const g = new Float32Array(a.length * 3);
  if (y)
    for (let t = 0; t < a.length; t++) {
      const w = Math.hypot(h[t * 3], h[t * 3 + 1], h[t * 3 + 2]) || 1;
      g[t * 3] = h[t * 3] / w, g[t * 3 + 1] = h[t * 3 + 1] / w, g[t * 3 + 2] = h[t * 3 + 2] / w;
    }
  const f = /* @__PURE__ */ new Map(), p = (t) => {
    let w = f.get(t);
    return w || (w = { pos: [], nor: [], uv: [] }, f.set(t, w)), w;
  }, d = [[1, 2], [0, 2], [0, 1]];
  for (let t = 0; t < r.length; t++) {
    const w = r[t], n = l[t], E = s(t), T = c(t), v = p(T), x = o.uvs?.[t] ?? null;
    let M = 0, A = 1, B = 8, C = 8;
    if (!x && o.surfaceTileM) {
      const z = [Math.abs(n[0]), Math.abs(n[1]), Math.abs(n[2])], D = z[0] >= z[1] && z[0] >= z[2] ? 0 : z[1] >= z[2] ? 1 : 2;
      [M, A] = d[D];
      const N = typeof o.surfaceTileM == "function" ? o.surfaceTileM(T) : o.surfaceTileM;
      B = N[0], C = N[1];
    }
    const R = js(a, w, n);
    for (const z of R)
      for (const D of z) {
        const N = w[D], F = a[N];
        v.pos.push(F[0], F[1], F[2]), E ? v.nor.push(g[N * 3], g[N * 3 + 1], g[N * 3 + 2]) : v.nor.push(n[0], n[1], n[2]), x && x[D] ? v.uv.push(x[D][0], x[D][1]) : o.surfaceTileM ? v.uv.push(F[M] / B, F[A] / C) : v.uv.push(0, 0);
      }
  }
  let u = 0;
  for (const t of f.values()) u += t.pos.length / 3;
  const b = new Float32Array(u * 3), I = new Float32Array(u * 3), S = new Float32Array(u * 2), P = new V.BufferGeometry(), _ = [...f.keys()].sort((t, w) => t - w);
  let i = 0;
  for (const t of _) {
    const w = f.get(t), n = w.pos.length / 3;
    b.set(w.pos, i * 3), I.set(w.nor, i * 3), S.set(w.uv, i * 2), (_.length > 1 || _[0] !== 0) && P.addGroup(i, n, t), i += n;
  }
  return P.setAttribute("position", new V.BufferAttribute(b, 3)), P.setAttribute("normal", new V.BufferAttribute(I, 3)), P.setAttribute("uv", new V.BufferAttribute(S, 2)), P.computeBoundingSphere(), P;
}
function da(a, e, o, r) {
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
      verts: vo(S, a, r),
      faces: [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]
    };
  }
  const y = s - h, g = c - h, f = l - h, p = [], d = [
    [-1, -1, -1],
    [1, -1, -1],
    [1, 1, -1],
    [-1, 1, -1],
    [-1, -1, 1],
    [1, -1, 1],
    [1, 1, 1],
    [-1, 1, 1]
  ];
  for (const [S, P, _] of d)
    p.push([S * y, P * c, _ * l]), p.push([S * s, P * g, _ * l]), p.push([S * s, P * c, _ * f]);
  const u = (S, P) => S * 3 + P, b = [
    // 6 inset faces
    [u(0, 2), u(3, 2), u(2, 2), u(1, 2)]
    // -Z? Wait: these are actually on ±Z if inset on Z? Wait: idx(k,2) has z=±iz, NOT ±hz!
  ];
  b.length = 0, b.push([u(0, 0), u(3, 0), u(3, 1), u(2, 1), u(2, 0), u(1, 0), u(1, 1), u(0, 1)].reverse()), b.length = 0, b.push([u(0, 1), u(0, 0), u(1, 0), u(1, 1), u(2, 1), u(2, 0), u(3, 0), u(3, 1)].reverse()), b.push([u(4, 1), u(4, 0), u(5, 0), u(5, 1), u(6, 1), u(6, 0), u(7, 0), u(7, 1)]), b.push([u(0, 0), u(0, 2), u(4, 2), u(4, 0), u(5, 0), u(5, 2), u(1, 2), u(1, 0)]), b.push([u(3, 0), u(2, 0), u(2, 2), u(6, 2), u(6, 0), u(7, 0), u(7, 2), u(3, 2)]), b.push([u(0, 2), u(0, 1), u(3, 1), u(3, 2), u(7, 2), u(7, 1), u(4, 1), u(4, 2)]), b.push([u(1, 1), u(1, 2), u(5, 2), u(5, 1), u(6, 1), u(6, 2), u(2, 2), u(2, 1)]), p.length = 0;
  for (const [S, P, _] of d)
    p.push([S * s, P * g, _ * f]), p.push([S * y, P * c, _ * f]), p.push([S * y, P * g, _ * l]);
  b.length = 0, b.push([u(0, 2), u(3, 2), u(2, 2), u(1, 2)]), b.push([u(4, 2), u(5, 2), u(6, 2), u(7, 2)]), b.push([u(0, 1), u(1, 1), u(5, 1), u(4, 1)]), b.push([u(3, 1), u(7, 1), u(6, 1), u(2, 1)]), b.push([u(0, 0), u(4, 0), u(7, 0), u(3, 0)]), b.push([u(1, 0), u(2, 0), u(6, 0), u(5, 0)]), b.push([u(0, 0), u(0, 2), u(0, 1)]), b.push([u(1, 0), u(1, 1), u(1, 2)]), b.push([u(2, 0), u(2, 2), u(2, 1)]), b.push([u(3, 0), u(3, 1), u(3, 2)]), b.push([u(4, 0), u(4, 1), u(4, 2)]), b.push([u(5, 0), u(5, 2), u(5, 1)]), b.push([u(6, 0), u(6, 1), u(6, 2)]), b.push([u(7, 0), u(7, 2), u(7, 1)]), b.push([u(0, 1), u(0, 2), u(1, 2), u(1, 1)]), b.push([u(3, 2), u(3, 1), u(2, 1), u(2, 2)]), b.push([u(4, 2), u(4, 1), u(5, 1), u(5, 2)]), b.push([u(7, 1), u(7, 2), u(6, 2), u(6, 1)]), b.push([u(0, 2), u(0, 0), u(3, 0), u(3, 2)]), b.push([u(1, 0), u(1, 2), u(2, 2), u(2, 0)]), b.push([u(4, 0), u(4, 2), u(7, 2), u(7, 0)]), b.push([u(5, 2), u(5, 0), u(6, 0), u(6, 2)]), b.push([u(0, 0), u(0, 1), u(4, 1), u(4, 0)]), b.push([u(1, 1), u(1, 0), u(5, 0), u(5, 1)]), b.push([u(3, 1), u(3, 0), u(7, 0), u(7, 1)]), b.push([u(2, 0), u(2, 1), u(6, 1), u(6, 0)]);
  const I = vo(p, a, r);
  return { verts: I, faces: Zs(I, b) };
}
function vo(a, e, o) {
  const r = new V.Vector3(), s = o instanceof V.Quaternion ? o : o ? new V.Quaternion().setFromRotationMatrix(new V.Matrix4().setFromMatrix3(o)) : null;
  return a.map((c) => (r.set(c[0], c[1], c[2]), s && r.applyQuaternion(s), [r.x + e[0], r.y + e[1], r.z + e[2]]));
}
function wa(a, e, o, r = -1) {
  const s = a.map(() => [0, 0, 0]);
  for (const p of e) {
    const d = Fo(a, p);
    for (const u of p)
      s[u][0] += d[0], s[u][1] += d[1], s[u][2] += d[2];
  }
  const c = (r + 1) * 0.5 * o, l = (r - 1) * 0.5 * o, h = [];
  for (let p = 0; p < a.length; p++) {
    const d = Math.hypot(s[p][0], s[p][1], s[p][2]) || 1, u = s[p][0] / d, b = s[p][1] / d, I = s[p][2] / d;
    h.push([a[p][0] + u * c, a[p][1] + b * c, a[p][2] + I * c]);
  }
  const y = a.length;
  for (let p = 0; p < y; p++) {
    const d = Math.hypot(s[p][0], s[p][1], s[p][2]) || 1, u = s[p][0] / d, b = s[p][1] / d, I = s[p][2] / d;
    h.push([a[p][0] + u * l, a[p][1] + b * l, a[p][2] + I * l]);
  }
  const g = [], f = /* @__PURE__ */ new Map();
  for (const p of e) {
    g.push([...p]), g.push([...p].reverse().map((d) => d + y));
    for (let d = 0; d < p.length; d++) {
      const u = p[d], b = p[(d + 1) % p.length], I = `${b}_${u}`;
      f.has(I) ? f.delete(I) : f.set(`${u}_${b}`, [u, b]);
    }
  }
  for (const [p, d] of f.values())
    g.push([p, p + y, d + y, d]);
  return { verts: h, faces: g };
}
function va(a, e = 0) {
  const o = a.index ? a.toNonIndexed() : a, r = o.getAttribute("position"), s = o.getAttribute("normal"), c = o.getAttribute("uv"), l = [], h = [], y = [], g = (b) => [
    r.getX(b),
    r.getY(b),
    r.getZ(b),
    s ? s.getX(b) : 0,
    s ? s.getY(b) : 0,
    s ? s.getZ(b) : 1,
    c ? c.getX(b) : 0,
    c ? c.getY(b) : 0
  ], f = (b) => {
    l.push(b[0], b[1], b[2]), h.push(b[3], b[4], b[5]), y.push(b[6], b[7]);
  }, p = (b, I, S) => {
    const P = b[3] + (I[3] - b[3]) * S, _ = b[4] + (I[4] - b[4]) * S, i = b[5] + (I[5] - b[5]) * S, t = Math.hypot(P, _, i) || 1;
    return [
      b[0] + (I[0] - b[0]) * S,
      b[1] + (I[1] - b[1]) * S,
      e,
      P / t,
      _ / t,
      i / t,
      b[6] + (I[6] - b[6]) * S,
      b[7] + (I[7] - b[7]) * S
    ];
  }, d = (b, I) => {
    const S = [];
    for (let P = 0; P < b.length; P++) {
      const _ = b[P], i = b[(P + 1) % b.length], t = _[2] - e, w = i[2] - e, n = I ? t >= -1e-7 : t <= 1e-7, E = I ? w >= -1e-7 : w <= 1e-7;
      n && E ? S.push(i) : n && !E ? S.push(p(_, i, t / (t - w || 1e-12))) : !n && E && (S.push(p(_, i, t / (t - w || 1e-12))), S.push(i));
    }
    for (let P = 1; P + 1 < S.length; P++)
      f(S[0]), f(S[P]), f(S[P + 1]);
  };
  for (let b = 0; b < r.count; b += 3) {
    const I = g(b), S = g(b + 1), P = g(b + 2), _ = I[2] - e, i = S[2] - e, t = P[2] - e;
    _ >= 0 && i >= 0 && t >= 0 || _ <= 0 && i <= 0 && t <= 0 ? (f(I), f(S), f(P)) : (d([I, S, P], !0), d([I, S, P], !1));
  }
  const u = new V.BufferGeometry();
  return u.setAttribute("position", new V.Float32BufferAttribute(l, 3)), u.setAttribute("normal", new V.Float32BufferAttribute(h, 3)), u.setAttribute("uv", new V.Float32BufferAttribute(y, 2)), u.computeBoundingSphere(), o !== a && o.dispose(), u;
}
function xa(a, e, o) {
  const r = (g) => {
    const f = g.clone();
    return f.getAttribute("normal") || f.computeVertexNormals(), f.getAttribute("uv") || f.setAttribute("uv", new V.BufferAttribute(new Float32Array(f.getAttribute("position").count * 2), 2)), f;
  }, s = new xe(r(a)), c = new xe(r(e));
  s.updateMatrixWorld(), c.updateMatrixWorld();
  const l = new Gs();
  l.attributes = ["position", "normal"], l.useGroups = !1;
  const y = l.evaluate(s, c, o === "union" ? Co : Ro).geometry;
  return s.geometry.dispose(), c.geometry.dispose(), y;
}
function Qs(a) {
  let e = a >>> 0;
  return () => {
    e = e + 1831565813 >>> 0;
    let o = e;
    return o = Math.imul(o ^ o >>> 15, o | 1), o ^= o + Math.imul(o ^ o >>> 7, o | 61), ((o ^ o >>> 14) >>> 0) / 4294967296;
  };
}
function Ke(a, e, o, r) {
  const s = new V.DataTexture(a, e, o, V.RGBAFormat, V.UnsignedByteType);
  return s.wrapS = s.wrapT = V.RepeatWrapping, s.magFilter = V.LinearFilter, s.minFilter = V.LinearMipmapLinearFilter, s.generateMipmaps = !0, s.anisotropy = 8, s.colorSpace = r ? V.SRGBColorSpace : V.NoColorSpace, s.needsUpdate = !0, s;
}
const Dn = 4096, Je = (() => {
  const a = new Uint8Array(Dn + 1);
  for (let e = 0; e <= Dn; e++) {
    const o = e / Dn, r = o <= 31308e-7 ? o * 12.92 : 1.055 * o ** (1 / 2.4) - 0.055;
    a[e] = Math.round(255 * Math.min(1, Math.max(0, r)));
  }
  return a;
})();
function ba(a, e, o, r, s, c = 0.65, l = 256) {
  const h = Qs(e.seed), y = [];
  for (const [D, N] of [[1, 0.5], [2, 0.27], [4, 0.13], [9, 0.07]])
    for (let F = 0; F < 5; F++) {
      const X = 1 + Math.floor(h() * (D + 1)), U = 1 + Math.floor(h() * (D + 1)), k = h() * fn, $ = new Float32Array(l), H = new Float32Array(l), q = new Float32Array(l), Q = new Float32Array(l);
      for (let O = 0; O < l; O++) {
        const W = fn * X * (O / l) + k, G = fn * U * (O / l);
        $[O] = Math.sin(W), H[O] = Math.cos(W), q[O] = Math.sin(G), Q[O] = Math.cos(G);
      }
      y.push({ amp: N / 5, su: $, cu: H, sv: q, cv: Q });
    }
  const g = y.length, f = new Float32Array(g), p = new Float32Array(g * l), d = new Float32Array(g * l);
  for (let D = 0; D < g; D++)
    f[D] = y[D].amp, p.set(y[D].su, D * l), d.set(y[D].cu, D * l);
  const [u, b] = e.panels_per_tile, I = 1 / l, S = o[0], P = o[1], _ = o[2], i = new Uint8Array(l * l * 4), t = new Uint8Array(l * l * 4), w = new Uint8Array(l * l * 4), n = new Float32Array(l * l), E = Math.round(r * 255), T = new Float32Array(g), v = new Float32Array(g), x = new Float32Array(l), M = new Float32Array(l);
  for (let D = 0; D < l; D++) {
    const N = D * I;
    x[D] = Math.sin(fn * N * 23), M[D] = Math.cos(fn * N * 23);
  }
  for (let D = 0; D < l; D++) {
    const N = D * I, F = b ? Math.exp(-((Math.sin(Math.PI * N * b) / 0.025) ** 2)) : 0, X = 0.1 * Math.floor(N * b), U = Math.sin(Math.PI * N), k = U * U, $ = fn * 0.035 * Math.sin(N * 5), H = Math.sin($) * k, q = Math.cos($) * k;
    for (let O = 0; O < g; O++)
      T[O] = f[O] * y[O].cv[D], v[O] = f[O] * y[O].sv[D];
    const Q = D * l;
    for (let O = 0; O < l; O++) {
      const W = O * I;
      let G = 0;
      for (let nt = 0; nt < g; nt++) {
        const it = nt * l + O;
        G += T[nt] * p[it] + v[nt] * d[it];
      }
      const Y = h() - 0.5, j = u ? Math.exp(-((Math.sin(Math.PI * (W * u + X)) / 0.025) ** 2)) : 0, gt = j > F ? j : F, tt = x[O] * q + M[O] * H, J = Q + O, Z = J * 4, K = 1 + e.color_variation * G + e.fine_color * Y + e.weld_color * gt + e.streak_color * tt, m = S * K, Xt = P * K, ot = _ * K;
      i[Z] = Je[Math.round(Math.min(1, Math.max(0, m)) * Dn)], i[Z + 1] = Je[Math.round(Math.min(1, Math.max(0, Xt)) * Dn)], i[Z + 2] = Je[Math.round(Math.min(1, Math.max(0, ot)) * Dn)], i[Z + 3] = 255;
      const et = Math.min(0.95, Math.max(0.05, s + e.rough_variation * G + 0.015 * Y + 0.025 * gt));
      t[Z] = 255, t[Z + 1] = Math.round(et * 255), t[Z + 2] = E, t[Z + 3] = 255, n[J] = e.height_m * (0.5 * G + 0.025 * Y + 0.4 * gt);
    }
  }
  const A = e.tile_m[0] * I, B = e.tile_m[1] * I, C = -0.5 / A, R = -0.5 / B;
  for (let D = 0; D < l; D++) {
    const N = (D + 1) % l * l, F = (D + l - 1) % l * l, X = D * l;
    for (let U = 0; U < l; U++) {
      const $ = (X + U) * 4, H = (n[X + (U + 1) % l] - n[X + (U + l - 1) % l]) * C, q = (n[N + U] - n[F + U]) * R, Q = 127.5 / Math.hypot(H, q, 1);
      w[$] = Math.round(H * Q + 127.5), w[$ + 1] = Math.round(q * Q + 127.5), w[$ + 2] = Math.round(Q + 127.5), w[$ + 3] = 255;
    }
  }
  a.map = Ke(i, l, l, !0);
  const z = Ke(t, l, l, !1);
  a.roughnessMap = z, a.metalnessMap = z, a.normalMap = Ke(w, l, l, !1), a.normalScale.set(c, c), a.color.setRGB(1, 1, 1), a.roughness = 1, a.metalness = 1, a.needsUpdate = !0;
}
function Ks(a, e, o, r = {}) {
  if (typeof document > "u") return null;
  const s = document.createElement("canvas");
  s.width = a, s.height = e;
  const c = s.getContext("2d");
  if (!c) return null;
  o(c, a, e);
  const l = new V.CanvasTexture(s);
  return l.colorSpace = V.SRGBColorSpace, l.anisotropy = 8, r.clamp && (l.wrapS = V.ClampToEdgeWrapping, l.wrapT = V.ClampToEdgeWrapping), l;
}
function Aa(a, e, o, r, s, c, l, h, y = 0.025, g = 24, f = 6) {
  const d = Math.max(128, Math.round(s * 96)), u = Math.max(64, Math.round(c * 96)), b = Ks(d, u, (T) => {
    T.clearRect(0, 0, d, u), T.textAlign = "center", T.textBaseline = "middle";
    for (const v of l)
      T.fillStyle = v.color ?? "#f0efe2", T.font = `${v.weight ? v.weight + " " : ""}${Math.round(v.sizePx * (u / c))}px ${v.font}`, T.save(), T.translate(d / 2, v.yFrac * u), T.scale(v.scaleX ?? 1, 1), T.fillText(v.text, 0, 0), T.restore();
  }), I = new V.MeshStandardMaterial({
    name: `${a}.mat`,
    color: 16777215,
    transparent: !0,
    alphaTest: 0.2,
    roughness: 0.5,
    polygonOffset: !0,
    polygonOffsetFactor: -2,
    side: V.DoubleSide,
    ...b ? { map: b } : { opacity: 0 }
  }), S = o - s / 2, P = o + s / 2, _ = r - c / 2, i = [], t = [], w = [];
  for (let T = 0; T <= g; T++) {
    const v = S + s * T / g;
    for (let x = 0; x <= f; x++) {
      const M = _ + c * x / f, A = e * (h(v, M) + y);
      i.push(v, A, M), t.push(e > 0 ? (P - v) / s : (v - S) / s, (M - _) / c);
    }
  }
  for (let T = 0; T < g; T++)
    for (let v = 0; v < f; v++) {
      const x = T * (f + 1) + v, M = (T + 1) * (f + 1) + v;
      e > 0 ? w.push(x, M + 1, M, x, x + 1, M + 1) : w.push(x, M, M + 1, x, M + 1, x + 1);
    }
  const n = new V.BufferGeometry();
  n.setAttribute("position", new V.Float32BufferAttribute(i, 3)), n.setAttribute("uv", new V.Float32BufferAttribute(t, 2)), n.setIndex(w), n.computeVertexNormals();
  const E = new V.Mesh(n, I);
  return E.name = a, E;
}
function Ma(a, e, o, r) {
  const s = new V.InstancedMesh(e, o, r.length);
  s.name = a, s.castShadow = !0, s.receiveShadow = !0;
  for (let c = 0; c < r.length; c++) s.setMatrixAt(c, r[c]);
  return s.instanceMatrix.needsUpdate = !0, s.computeBoundingSphere(), s;
}
function _a(a, e, o, r, s) {
  const c = new V.Vector3(...a), l = new V.Vector3(...e), h = l.clone().sub(c);
  if (h.lengthSq() < 1e-14) return { verts: [], faces: [] };
  h.normalize();
  const y = Math.abs(h.z) < 0.9 ? new V.Vector3(0, 0, 1) : new V.Vector3(1, 0, 0), g = new V.Vector3().crossVectors(h, y).normalize(), f = new V.Vector3().crossVectors(h, g), p = [];
  for (const [u, b] of [[c, o], [l, r]])
    for (let I = 0; I < s; I++) {
      const S = fn * I / s, P = Math.cos(S) * b, _ = Math.sin(S) * b;
      p.push([u.x + g.x * P + f.x * _, u.y + g.y * P + f.y * _, u.z + g.z * P + f.z * _]);
    }
  const d = [
    Array.from({ length: s }, (u, b) => s - 1 - b),
    Array.from({ length: s }, (u, b) => s + b)
  ];
  for (let u = 0; u < s; u++) {
    const b = (u + 1) % s;
    d.push([u, b, b + s, u + s]);
  }
  return { verts: p, faces: d };
}
function Ta(a) {
  const e = [...a.channels];
  return {
    coordinateFrame: "canonical-scene-z-bow-x-port-y-up",
    propulsionAnchors: a.propulsionAnchors.map((r) => ({ ...r })),
    listChannels: () => [...e],
    setChannel: (r, s) => a.onChannel(r, s),
    applyTelemetry: (r) => {
      r.faultComponentIds !== void 0 && a.registry.setFaultHighlight(r.faultComponentIds), typeof r.cargoLoadRatio == "number" && Number.isFinite(r.cargoLoadRatio) && a.onCargoLoadRatio?.(r.cargoLoadRatio), a.onTelemetry(r);
    },
    setCargoLoadRatio: (r) => {
      Number.isFinite(r) && a.onCargoLoadRatio?.(r);
    },
    setQualityTier: (r) => {
      Ws(a.root, r), a.onQualityTier?.(r);
    },
    setFaultHighlight: (r) => {
      a.registry.setFaultHighlight(r);
    }
  };
}
function Js(a) {
  if (typeof document > "u") return null;
  const e = a.image;
  if (!e?.data || !e.width || !e.height) return null;
  const o = document.createElement("canvas");
  o.width = e.width, o.height = e.height;
  const r = o.getContext("2d");
  if (!r) return null;
  const s = new Uint8ClampedArray(e.width * e.height * 4);
  if (e.data.length === s.length)
    s.set(e.data);
  else
    return null;
  r.putImageData(new ImageData(s, e.width, e.height), 0, 0);
  const c = new V.CanvasTexture(o);
  return c.wrapS = a.wrapS, c.wrapT = a.wrapT, c.repeat.copy(a.repeat), c.offset.copy(a.offset), c.center.copy(a.center), c.rotation = a.rotation, c.flipY = a.flipY, c.colorSpace = a.colorSpace, c.needsUpdate = !0, c;
}
async function Sa(a) {
  const { GLTFExporter: Ho } = await import("three/examples/jsm/exporters/GLTFExporter.js");
  const e = new Ho();
  a.root.updateMatrixWorld(!0);
  const o = [], r = /* @__PURE__ */ new Map(), s = ["map", "normalMap", "roughnessMap", "metalnessMap", "emissiveMap", "aoMap"];
  a.root.traverse((c) => {
    const l = c.material;
    if (!l) return;
    const h = Array.isArray(l) ? l : [l];
    for (const y of h) {
      const g = y;
      for (const f of s) {
        const p = g[f];
        if (p instanceof V.DataTexture) {
          let d = r.get(p);
          if (!d) {
            const u = Js(p);
            if (!u) continue;
            d = u, r.set(p, d);
          }
          o.push({ mat: g, slot: f, orig: p }), g[f] = d;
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
    for (const c of r.values()) c.dispose();
  }
}
function Ia() {
  const a = hn({
    name: "INT_ENGINE_STEEL",
    linearRgb: [0.22, 0.27, 0.33],
    metalness: 0.72,
    roughness: 0.34,
    backfaceCull: !1
  }), e = hn({
    name: "INT_COPPER_COIL",
    linearRgb: [0.84, 0.42, 0.14],
    metalness: 0.78,
    roughness: 0.26,
    emissiveRgb: [0.18, 0.08, 0.02],
    emissiveIntensity: 0.25,
    backfaceCull: !1
  }), o = hn({
    name: "INT_HYDRAULIC_GOLD",
    linearRgb: [0.92, 0.62, 0.08],
    metalness: 0.55,
    roughness: 0.28,
    emissiveRgb: [0.25, 0.14, 0.02],
    emissiveIntensity: 0.35,
    backfaceCull: !1
  }), r = hn({
    name: "INT_SENSOR_TEAL",
    linearRgb: [0.06, 0.76, 0.88],
    metalness: 0.25,
    roughness: 0.26,
    emissiveRgb: [0.05, 0.52, 0.68],
    emissiveIntensity: 0.65,
    backfaceCull: !1
  }), s = hn({
    name: "INT_CTRL_RED",
    linearRgb: [0.85, 0.16, 0.14],
    metalness: 0.2,
    roughness: 0.35,
    emissiveRgb: [0.35, 0.04, 0.03],
    emissiveIntensity: 0.35,
    backfaceCull: !1
  }), c = hn({
    name: "INT_POWER_AMBER",
    linearRgb: [0.96, 0.58, 0.08],
    metalness: 0.15,
    roughness: 0.38,
    emissiveRgb: [0.42, 0.22, 0.02],
    emissiveIntensity: 0.38,
    backfaceCull: !1
  }), l = hn({
    name: "INT_CRYO_BLUE",
    linearRgb: [0.14, 0.66, 0.98],
    metalness: 0.35,
    roughness: 0.25,
    emissiveRgb: [0.06, 0.38, 0.72],
    emissiveIntensity: 0.55,
    backfaceCull: !1
  });
  return {
    steel: a,
    copper: e,
    gold: o,
    teal: r,
    red: s,
    amber: c,
    cryo: l,
    materials: [a, e, o, r, s, c, l]
  };
}
function _t(a, e, o, r, s) {
  const c = new V.BoxGeometry(o[0], o[1], o[2]), l = new V.Mesh(c, r);
  return l.position.set(e[0], e[1], e[2]), l.castShadow = !0, l.receiveShadow = !0, a.add(l), l;
}
const ms = new V.Vector3(0, 1, 0);
function jt(a, e, o, r, s, c, l = 14) {
  const h = new V.Vector3(e[0], e[1], e[2]), y = new V.Vector3(o[0], o[1], o[2]), g = y.clone().sub(h), f = g.length();
  if (f < 1e-4) return null;
  const p = c ?? r, d = new V.CylinderGeometry(p, r, f, l), u = new V.Mesh(d, s);
  u.position.copy(h).add(y).multiplyScalar(0.5);
  const b = g.divideScalar(f);
  return u.quaternion.setFromUnitVectors(ms, b), u.castShadow = !0, u.receiveShadow = !0, a.add(u), u;
}
function ta(a, e, o, r, s, c, l = 28) {
  const h = new V.Shape();
  h.absarc(0, 0, o, 0, Math.PI * 2, !1);
  const y = new V.Path();
  y.absarc(0, 0, Math.max(0.05, r), 0, Math.PI * 2, !0), h.holes.push(y);
  const g = new V.ExtrudeGeometry(h, {
    depth: s,
    bevelEnabled: !1,
    curveSegments: l
  });
  g.rotateX(-Math.PI / 2), g.translate(0, -s * 0.5, 0);
  const f = new V.Mesh(g, c);
  return f.position.set(e[0], e[1], e[2]), f.castShadow = !0, f.receiveShadow = !0, a.add(f), f;
}
function Pa(a, e, o, r, s) {
  const [c, l, h] = e, y = o * 1.15 * r, g = h + 1.1 * r;
  _t(a, [c, l - 1.1 * r, h], [3.2 * r, 0.5 * r, y + 4.4 * r], s.steel), _t(a, [c, l + 0.1 * r, g], [2.2 * r, 2 * r, y], s.steel);
  for (let d = 0; d < o; d++) {
    const u = g - y * 0.4 + d * (y * 0.8 / Math.max(1, o - 1));
    jt(
      a,
      [c - 0.45 * r, l + 0.9 * r, u],
      [c - 0.95 * r, l + 1.9 * r, u],
      0.26 * r,
      s.copper,
      void 0,
      10
    ), jt(
      a,
      [c + 0.45 * r, l + 0.9 * r, u],
      [c + 0.95 * r, l + 1.9 * r, u],
      0.26 * r,
      s.copper,
      void 0,
      10
    );
  }
  const f = g - y * 0.5 - 2.6 * r, p = g - y * 0.5 - 0.2 * r;
  jt(a, [c, l + 0.2 * r, f], [c, l + 0.2 * r, p], 1.25 * r, s.copper, void 0, 16), _t(a, [c, l + 1.65 * r, (f + p) * 0.5], [1.4 * r, 0.45 * r, 1.8 * r], s.gold);
}
function Ba(a, e, o, r = 1) {
  const [s, c, l] = e;
  _t(a, [s, c - 0.9 * r, l], [2.8 * r, 0.45 * r, 9.4 * r], o.steel), jt(a, [s, c + 0.35 * r, l - 3.6 * r], [s, c + 0.35 * r, l + 3.6 * r], 1.15 * r, o.steel, 1 * r, 18), jt(a, [s, c + 0.35 * r, l - 2.2 * r], [s, c + 0.35 * r, l + 1.8 * r], 1.26 * r, o.copper, void 0, 16), _t(a, [s, c + 1.8 * r, l + 0.8 * r], [2 * r, 1.2 * r, 2.2 * r], o.gold), jt(a, [s, c + 1.4 * r, l - 1.5 * r], [s, c + 4.4 * r, l - 1.5 * r], 0.82 * r, o.amber, void 0, 14);
}
function Ea(a, e, o, r, s) {
  const [c, l, h] = e, [y, g, f] = r;
  _t(a, [c, l - g * 0.34, h], [y, g * 0.32, f], s.steel), _t(a, [c, l + g * 0.05, h], [y * 0.82, g * 0.46, f * 0.92], s.steel), jt(
    a,
    [c + y * 0.42, l + g * 0.12, h - f * 0.42],
    [c + y * 0.42, l + g * 0.12, h + f * 0.42],
    y * 0.12,
    s.amber,
    void 0,
    14
  );
  for (let p = 0; p < o; p++) {
    const d = h - f * 0.41 + p * (f * 0.82 / Math.max(1, o - 1)), u = Math.min(y * 0.24, f / o * 0.36);
    jt(a, [c, l + g * 0.28, d], [c, l + g * 0.5, d], u, s.copper, void 0, 14), _t(a, [c, l + g * 0.54, d], [u * 1.4, g * 0.08, u * 1.4], s.gold);
  }
}
function Ca(a, e, o, r, s) {
  const [c, l, h] = e, [y, g, f] = o;
  _t(a, [c, l, h], [y, g, f], r.steel), _t(a, [c, l + g * 0.5 + 0.16, h], [y * 0.88, 0.28, f * 0.88], s ?? r.amber), _t(a, [c, l + g * 0.1, h + f * 0.5 + 0.1], [y * 0.72, g * 0.25, 0.18], r.teal);
}
function Ra(a, e, o, r) {
  const [s, c, l] = e;
  _t(a, [s, c, l], [3.6 * o, 1.8 * o, 3.6 * o], r.steel), ta(a, [s, c + 1.35 * o, l], 1.55 * o, 1.15 * o, 0.75 * o, r.teal, 28), jt(
    a,
    [s, c + 0.9 * o, l],
    [s, c + 2.3 * o, l],
    0.45 * o,
    r.red,
    void 0,
    14
  );
}
function Da(a, e, o, r) {
  const [s, c, l] = e, [h, y, g] = o;
  _t(a, [s, c, l], [h, y, g], r.steel), _t(a, [s, c + y * 0.5 + 0.2, l], [h * 0.88, 0.36, g * 0.86], r.red), _t(a, [s, c + y * 0.15, l + g * 0.5 + 0.12], [h * 0.78, y * 0.24, 0.22], r.teal);
}
function za(a, e) {
  if (!a) return null;
  e.updateMatrixWorld(!0), a.updateMatrixWorld(!0);
  const o = new V.Vector3();
  return a.getWorldPosition(o), e.worldToLocal(o);
}
function Na(a, e, o) {
  const r = /* @__PURE__ */ new Map();
  for (const s of o) {
    const c = new V.Group();
    c.name = s.id, a.add(c), r.set(s.id, c);
  }
  return r;
}
function Va(a, e, o) {
  for (const r of e) {
    const s = o.get(r.id);
    s && a.register(r.id, r.label, r.category, s, r.explode, void 0, "teaching-internal");
  }
}
export {
  Da as A,
  Ra as B,
  Va as C,
  ba as D,
  va as E,
  ha as F,
  wa as G,
  Aa as H,
  Ea as I,
  Gs as J,
  xe as K,
  Ro as L,
  ve as M,
  ca as N,
  Ba as O,
  ia as P,
  ra as S,
  fn as T,
  Ks as a,
  ga as b,
  la as c,
  Ma as d,
  Sa as e,
  aa as f,
  xa as g,
  ua as h,
  Ta as i,
  oa as j,
  da as k,
  _a as l,
  hn as m,
  sa as n,
  Zs as o,
  fa as p,
  Ia as q,
  pa as r,
  Na as s,
  ya as t,
  Pa as u,
  Ca as v,
  jt as w,
  za as x,
  ta as y,
  _t as z
};
