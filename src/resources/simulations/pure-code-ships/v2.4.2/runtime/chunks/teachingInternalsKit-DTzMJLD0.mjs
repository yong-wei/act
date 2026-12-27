import * as V from "three";
import { Box3 as Gt, Matrix4 as Dt, BufferAttribute as de, Vector3 as U, Line3 as At, Plane as Ae, Vector2 as Qt, Triangle as Bt, BackSide as ko, DoubleSide as bo, REVISION as Ao, Ray as ar, FrontSide as xr, Vector4 as qn, Mesh as $o, Matrix3 as Ho } from "three";
function ra(a, t, o) {
  a.traverse((r) => {
    !r.isMesh || !r.visible || r.children.length || r.userData.usageTag === "teaching-internal" || r.userData.marineDetail !== void 0 || (t.test(r.name) ? r.userData.marineDetail = 2 : o.test(r.name) && (r.userData.marineDetail = 1));
  });
}
function br(a, t) {
  const o = t === "high" ? 2 : t === "medium" ? 1 : 0;
  a.traverse((r) => {
    (r.userData.marineDetail === 1 || r.userData.marineDetail === 2) && (r.visible = r.userData.marineDetail <= o);
  });
}
function qo(a, t = !0) {
  return t && (a.wrapS = a.wrapT = V.RepeatWrapping), a.magFilter = V.LinearFilter, a.minFilter = V.LinearMipmapLinearFilter, a.generateMipmaps = !0, a.anisotropy = 4, a.colorSpace = V.NoColorSpace, a.needsUpdate = !0, a;
}
class oa {
  constructor(t = 2048) {
    this.maxWidth = t, this.textures = /* @__PURE__ */ new Map();
  }
  get(t, o) {
    const r = JSON.stringify(t), s = this.textures.get(r);
    if (s) return s;
    const c = o();
    return c && this.textures.set(r, c), c;
  }
}
function ia(a) {
  return a === "high" ? 2048 : a === "medium" ? 1536 : 768;
}
function sa(a, t, o, r = !1) {
  const s = r ? 16 : 4, c = new Uint8Array(t * t * 4), l = new Uint8Array(c.length), h = new Uint8Array(c.length), p = new Float32Array(t * t), d = Math.PI * 2, y = Array.from(
    { length: t },
    (v, I) => Math.sin(d * I * 7 / t + a) * 0.42 + Math.sin(d * I * 29 / t) * 0.22 + Math.cos(d * I * 19 / t) * 0.36
  );
  let f = a;
  const g = () => (f = Math.imul(1664525, f) + 1013904223 >>> 0) / 4294967296 - 0.5;
  for (let v = 0; v < t; v++) {
    const I = v / t, _ = Math.floor(I * s), P = Math.min(v * s % t, t - v * s % t) / s, A = 0.45 + 0.35 * Math.sin(d * I) + 0.2 * Math.cos(3 * d * I);
    for (let i = 0; i < t; i++) {
      const e = v * t + i, w = e * 4, n = (i / t + _ % 2 * 0.25) * (r ? 8 : 2), E = Math.max(0, 1 - Math.min(P, Math.abs(Math.round(n) - n) * t / (r ? 8 : 2)) / 1.45), T = (_ * 7 + Math.floor(n) % 2 * 5 + a) % 11 / 11, x = g(), b = y[i] * A, S = 1 - o * (0.073 + 0.066 * T + 0.055 * b + 0.11 * E + 0.038 * x);
      c[w] = c[w + 1] = c[w + 2] = Math.min(255, Math.round(S * 255)), h[w] = h[w + 1] = h[w + 2] = Math.round(212 + o * (24 * b + 16 * x + 14 * E)), p[e] = o * (0.018 * x + 0.05 * b + 0.095 * E), c[w + 3] = l[w + 3] = h[w + 3] = 255;
    }
  }
  for (let v = 0; v < t; v++)
    for (let I = 0; I < t; I++) {
      const _ = (v * t + I) * 4, P = p[v * t + (I + t - 1) % t] - p[v * t + (I + 1) % t], A = p[(v + t - 1) % t * t + I] - p[(v + 1) % t * t + I];
      l[_] = Math.round(127.5 + 127 * P), l[_ + 1] = Math.round(127.5 + 127 * A), l[_ + 2] = 255;
    }
  const u = (v) => qo(new V.DataTexture(v, t, t, V.RGBAFormat));
  return { map: u(c), normalMap: u(l), roughnessMap: u(h) };
}
function aa(a, t) {
  a.map || (a.map = t.map), a.roughnessMap = t.roughnessMap, a.normalMap = t.normalMap, a.normalScale.set(0.72, 0.72), a.roughness = Math.min(0.99, a.roughness * 1.16);
}
function ca(a, t, o) {
  const r = a.geometry, s = r.getAttribute("position"), c = new Uint8Array(s.count * 4), l = o.tileM ? new Float32Array(s.count * 2) : void 0, [h, p, d] = t, y = (I) => Math.min(1, Math.max(0, I)), f = o.soil, g = o.level ?? 0, u = r.getAttribute("normal");
  for (let I = 0; I < s.count; I++) {
    const _ = s.getComponent(I, h), P = s.getComponent(I, p), A = s.getComponent(I, d) - g, i = Math.abs(u.getComponent(I, d));
    l && o.tileM && (l[I * 2] = (Math.abs(u.getComponent(I, h)) > 0.84 ? P : _) / o.tileM[0], l[I * 2 + 1] = (i > 0.84 ? P : A) / o.tileM[1]);
    const e = Math.sin(_ * 0.71 + Math.sin(_ * 0.16)) * 0.5 + Math.sin(_ * 2.19 + 0.7) * 0.23, w = y(1 - Math.abs(A + 0.11 + 0.09 * e) / (o.ice ? 1.48 : 0.65)), n = y(-A / Math.max(0.2, -o.keel)), E = y((A - o.top + 1.15) / 1.15) * (1 - i);
    let T = 0;
    if (o.drains)
      for (const [b, S] of o.drains)
        A > S || A < S - 5 || Math.abs(_ - b) > 1.5 || (T = Math.max(T, y(1 - Math.abs(_ - b) / (0.4 + 0.14 * (S - A))) * (1 - (S - A) * 0.2)));
    const x = 1 - 0.18 * n - 0.2 * E - f * ((0.22 + 0.06 * e) * w + (0.04 + 0.04 * e) * (1 - i));
    c[I * 4] = Math.round(y(x - f * 0.08 * T) * 255), c[I * 4 + 1] = Math.round(y(x - f * 0.3 * T) * 255), c[I * 4 + 3] = 255, c[I * 4 + 2] = Math.round(y(x - f * 0.44 * T) * 255);
  }
  l && r.setAttribute("uv", new V.BufferAttribute(l, 2)), r.setAttribute("color", new V.BufferAttribute(c, 4, !0));
  const v = (I) => {
    const _ = I.clone();
    return _.vertexColors = !0, _;
  };
  a.material = Array.isArray(a.material) ? a.material.map(v) : v(a.material);
}
class la {
  constructor() {
    this.pos = [], this.shades = [], this.tint = new V.Color();
  }
  face(t, o, r, s) {
    const c = (l) => {
      this.pos.push(...l), this.shades.push(this.tint.r, this.tint.g, this.tint.b);
    };
    c(t), c(o), c(r), s && (c(r), c(s), c(t));
  }
  panel(t, o, r, s, c) {
    this.tint.setHex(c), this.face(t, o, r, s);
  }
  box(t, o, r) {
    this.tint.setHex(r);
    const s = [];
    for (let c = 0; c < 8; c++)
      s.push([
        t[0] + (c & 1 ? 0.5 : -0.5) * o[0],
        t[1] + (c & 2 ? 0.5 : -0.5) * o[1],
        t[2] + (c & 4 ? 0.5 : -0.5) * o[2]
      ]);
    for (const [c, l, h, p] of [
      [0, 2, 3, 1],
      [4, 5, 7, 6],
      [0, 1, 5, 4],
      [2, 6, 7, 3],
      [0, 4, 6, 2],
      [1, 3, 7, 5]
    ])
      this.face(s[c], s[l], s[h], s[p]);
  }
  pipe(t, o, r, s, c = 6, l = r) {
    const h = new V.Vector3(...o).sub(new V.Vector3(...t));
    if (h.lengthSq() < 1e-10) return;
    h.normalize();
    const p = new V.Vector3().crossVectors(h, Math.abs(h.z) < 0.9 ? new V.Vector3(0, 0, 1) : new V.Vector3(1, 0, 0)).normalize(), d = new V.Vector3().crossVectors(h, p);
    this.tint.setHex(s);
    const y = (u, v, I) => {
      const _ = v / c * Math.PI * 2;
      return new V.Vector3(...u).addScaledVector(p, Math.cos(_) * I).addScaledVector(d, Math.sin(_) * I).toArray();
    };
    let f = y(t, 0, r), g = y(o, 0, l);
    for (let u = 1; u <= c; u++) {
      const v = y(t, u, r), I = y(o, u, l);
      this.face(f, v, I, g), r > 0.065 && (this.face(t, v, f), this.face(o, g, I)), f = v, g = I;
    }
  }
  path(t, o, r, s = 6) {
    for (let c = 1; c < t.length; c++) this.pipe(t[c - 1], t[c], o, r, s);
  }
  finish(t, o, r = 0, s = 0.57, c = 0.16) {
    if (!this.pos.length) return;
    const l = new V.BufferGeometry();
    l.setAttribute("position", new V.Float32BufferAttribute(this.pos, 3)), l.setAttribute("color", new V.Float32BufferAttribute(this.shades, 3)), l.computeVertexNormals(), l.computeBoundingSphere();
    const h = new V.MeshStandardMaterial({ name: o + ".paint", vertexColors: !0, roughness: s, metalness: c }), p = new V.Mesh(l, h);
    return p.name = o, p.userData.marineDetail = r, p.receiveShadow = !0, p.castShadow = r === 0, t.add(p), p;
  }
}
function Go(a) {
  let t = 0;
  return a.traverse((o) => {
    const r = o;
    if (!r.isMesh || !r.geometry) return;
    const s = r.geometry, c = r.isInstancedMesh ? r.count : 1, l = s.index ? s.index.count / 3 : (s.getAttribute("position")?.count ?? 0) / 3;
    t += Math.round(l * c);
  }), t;
}
class ua {
  constructor() {
    this.entries = /* @__PURE__ */ new Map(), this.order = [], this.highlightedId = null, this.originalEmissives = /* @__PURE__ */ new Map(), this.faultIdsKey = "", this.faultOriginalEmissives = /* @__PURE__ */ new Map();
  }
  register(t, o, r, s, c = [0, 0, 0], l, h = "runtime") {
    s.name || (s.name = t), s.traverse((d) => {
      if (d instanceof V.Mesh) {
        const y = Array.isArray(d.material) ? d.material : [d.material];
        for (const f of y)
          f.side === V.DoubleSide && f.shadowSide === null && (f.shadowSide = V.BackSide);
      }
      d.userData.componentId = t, d.userData.usageTag = h;
    });
    const p = {
      id: t,
      label: o,
      category: r,
      object: s,
      basePosition: s.position.clone(),
      explodeOffset: new V.Vector3(...c),
      pivot: l,
      triangleCount: Go(s),
      visible: s.visible,
      usageTag: h
    };
    return this.entries.set(t, p), this.order.includes(t) || this.order.push(t), p;
  }
  list() {
    return this.order.map((t) => this.entries.get(t));
  }
  get(t) {
    return this.entries.get(t);
  }
  setExplode(t) {
    const o = Math.max(0, Math.min(1, t));
    for (const r of this.entries.values())
      r.object.position.copy(r.basePosition).addScaledVector(r.explodeOffset, o);
  }
  setVisible(t, o) {
    const r = this.entries.get(t);
    r && (r.visible = o, r.object.visible = o);
  }
  isolate(t) {
    for (const o of this.entries.values()) {
      const r = t === null || o.id === t;
      o.visible = r, o.object.visible = r;
    }
  }
  highlight(t) {
    if (this.highlightedId === t) return;
    for (const [r, s] of this.originalEmissives.entries())
      r.emissive.setHex(s.color), r.emissiveIntensity = s.intensity;
    if (this.originalEmissives.clear(), this.highlightedId = t, !t) return;
    const o = this.entries.get(t);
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
  setFaultHighlight(t) {
    const o = Array.from(new Set(t.filter(Boolean))).sort(), r = o.join("|");
    if (this.faultIdsKey !== r) {
      for (const [s, c] of this.faultOriginalEmissives.entries())
        s.emissive.setHex(c.color), s.emissiveIntensity = c.intensity;
      if (this.faultOriginalEmissives.clear(), this.faultIdsKey = r, o.length !== 0)
        for (const s of o)
          for (const [c, l] of this.entries.entries()) {
            if (c !== s && !c.startsWith(`${s}@`)) continue;
            l.object.traverse((p) => {
              const d = p;
              if (!d.isMesh) return;
              const y = Array.isArray(d.material) ? d.material : [d.material];
              for (const f of y)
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
  findComponentId(t) {
    let o = t;
    for (; o; ) {
      if (typeof o.userData?.componentId == "string")
        return o.userData.componentId;
      o = o.parent;
    }
    return null;
  }
}
function Xo(a, t) {
  const o = a;
  for (const r of ["map", "roughnessMap", "metalnessMap", "normalMap", "aoMap", "emissiveMap", "alphaMap"]) {
    const s = o[r];
    s && typeof s.dispose == "function" && !t.has(s) && (t.add(s), s.dispose());
  }
  a.dispose();
}
function ha(a, t = [], o = []) {
  const r = /* @__PURE__ */ new Set(), s = /* @__PURE__ */ new Set(), c = /* @__PURE__ */ new Set();
  a.traverse((l) => {
    const h = l;
    if (h.isInstancedMesh && h.dispose(), h.geometry && typeof h.geometry.dispose == "function" && r.add(h.geometry), h.material) {
      const p = Array.isArray(h.material) ? h.material : [h.material];
      for (const d of p)
        d && typeof d.dispose == "function" && s.add(d);
    }
  });
  for (const l of t) {
    const h = Symbol.iterator in l ? l : Object.values(l);
    for (const p of h)
      p && typeof p.dispose == "function" && s.add(p);
  }
  for (const l of r) l.dispose();
  for (const l of s) Xo(l, c);
  for (const l of o)
    for (const h of l)
      h && typeof h.dispose == "function" && !c.has(h) && (c.add(h), h.dispose());
}
class fa {
  constructor(t, o) {
    this.clips = /* @__PURE__ */ new Map(), this.order = [], this.activeId = null, this.playing = !1, this.time = 0, this.speed = 1, this.controlsRef = t, this.onReset = o;
  }
  register(t) {
    this.clips.set(t.id, t), this.order.includes(t.id) || this.order.push(t.id);
  }
  list() {
    return this.order.map((t) => this.clips.get(t));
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
  play(t) {
    if (!t) {
      this.reset();
      return;
    }
    const o = this.clips.get(t);
    o && (this.activeId !== t && (this.reset(), this.activeId = t), this.playing = !0, o.apply(this.time, this.controlsRef));
  }
  pause() {
    this.playing = !1;
  }
  setTime(t) {
    if (!this.activeId) return;
    const o = this.clips.get(this.activeId);
    if (!o) return;
    const r = Math.max(0.01, o.duration);
    this.time = o.loop ? (t % r + r) % r : Math.max(0, Math.min(r, t)), o.apply(this.time, this.controlsRef);
  }
  setSpeed(t) {
    this.speed = Math.max(0.1, Math.min(4, t));
  }
  update(t) {
    if (!this.playing || !this.activeId) return;
    const o = this.clips.get(this.activeId);
    o && (this.time += t * this.speed, o.loop ? this.time = this.time % Math.max(0.01, o.duration) : this.time >= o.duration && (this.time = o.duration, this.playing = !1), o.apply(this.time, this.controlsRef));
  }
  reset() {
    this.playing = !1, this.time = 0, this.activeId = null, this.onReset?.();
  }
}
const Mo = 0, Wo = 1, Yo = 2, Ar = 2, _e = 1.25, Mr = 1, Ct = 32, dt = Ct / 4, So = 65535, fe = Math.pow(2, -24), cr = Symbol("SKIP_GENERATION"), To = {
  strategy: Mo,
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
function ft(a, t, o) {
  return o.min.x = t[a], o.min.y = t[a + 1], o.min.z = t[a + 2], o.max.x = t[a + 3], o.max.y = t[a + 4], o.max.z = t[a + 5], o;
}
function me(a) {
  let t = -1, o = -1 / 0;
  for (let r = 0; r < 3; r++) {
    const s = a[r + 3] - a[r];
    s > o && (o = s, t = r);
  }
  return t;
}
function Sr(a, t, o) {
  for (let r = 0; r < 3; r++) {
    const s = t[a + 2 * r], c = t[a + 2 * r + 1], l = s - c, h = s + c;
    l < o[r] && (o[r] = l), h > o[r + 3] && (o[r + 3] = h);
  }
}
function Ie(a) {
  const t = a[3] - a[0], o = a[4] - a[1], r = a[5] - a[2];
  return 2 * (t * o + o * r + r * t);
}
function yt(a, t) {
  return t[a + 15] === So;
}
function xt(a, t) {
  return t[a + 6];
}
function Mt(a, t) {
  return t[a + 14];
}
function wt(a) {
  return a + dt;
}
function vt(a, t) {
  const o = t[a + 6];
  return a + o * dt;
}
function lr(a, t) {
  return t[a + 7];
}
function Be(a, t, o, r, s) {
  let c = 1 / 0, l = 1 / 0, h = 1 / 0, p = -1 / 0, d = -1 / 0, y = -1 / 0, f = 1 / 0, g = 1 / 0, u = 1 / 0, v = -1 / 0, I = -1 / 0, _ = -1 / 0;
  const P = a.offset || 0;
  for (let A = (t - P) * 6, i = (t + o - P) * 6; A < i; A += 6) {
    const e = a[A + 0], w = a[A + 1], n = e - w, E = e + w;
    n < c && (c = n), E > p && (p = E), e < f && (f = e), e > v && (v = e);
    const T = a[A + 2], x = a[A + 3], b = T - x, S = T + x;
    b < l && (l = b), S > d && (d = S), T < g && (g = T), T > I && (I = T);
    const M = a[A + 4], B = a[A + 5], C = M - B, D = M + B;
    C < h && (h = C), D > y && (y = D), M < u && (u = M), M > _ && (_ = M);
  }
  r[0] = c, r[1] = l, r[2] = h, r[3] = p, r[4] = d, r[5] = y, s[0] = f, s[1] = g, s[2] = u, s[3] = v, s[4] = I, s[5] = _;
}
const $t = 8, ur = 8, Pe = /* @__PURE__ */ new Int32Array($t), kt = /* @__PURE__ */ new Float32Array($t * 6), dn = /* @__PURE__ */ new Float32Array($t * 6), Lt = /* @__PURE__ */ new Float32Array(6), Gn = /* @__PURE__ */ new Float32Array(6), Jt = /* @__PURE__ */ new Int32Array(ur), Tr = /* @__PURE__ */ new Float32Array(ur * 6);
function Zo(a, t, o, r) {
  for (let s = 0; s < 3; s++) {
    const c = t[a + 2 * s], l = t[a + 2 * s + 1], h = c - l, p = c + l;
    h < o[r + s] && (o[r + s] = h), p > o[r + s + 3] && (o[r + s + 3] = p);
  }
}
function _r(a, t) {
  const o = a[t + 3] - a[t], r = a[t + 4] - a[t + 1], s = a[t + 5] - a[t + 2];
  return 2 * (o * r + r * s + s * o);
}
function jo(a, t, o, r, s, c) {
  let l = -1, h = 0;
  if (c === Mo)
    l = me(t), l !== -1 && (h = (t[l] + t[l + 3]) / 2);
  else if (c === Wo)
    l = me(a), l !== -1 && (h = Qo(o, r, s, l));
  else if (c === Yo) {
    const p = Ie(a);
    let d = _e * s;
    const y = o.offset || 0, f = (r - y) * 6, g = (r + s - y) * 6;
    for (let u = 0; u < 3; u++) {
      const v = t[u], P = (t[u + 3] - v) / $t;
      if (s < ur) {
        for (let A = 0; A < s; A++) {
          const i = f + A * 6, e = o[i + 2 * u];
          let w = A;
          for (; w > 0 && o[Jt[w - 1] + 2 * u] > e; )
            Jt[w] = Jt[w - 1], w--;
          Jt[w] = i;
        }
        for (let A = 0; A < 3; A++)
          Lt[A] = 1 / 0, Lt[A + 3] = -1 / 0, Gn[A] = 1 / 0, Gn[A + 3] = -1 / 0;
        for (let A = s - 1; A >= 0; A--)
          Sr(Jt[A], o, Gn), Tr.set(Gn, A * 6);
        for (let A = 0; A < s - 1; A++) {
          Sr(Jt[A], o, Lt);
          const i = o[Jt[A + 1] + 2 * u];
          if (o[Jt[A] + 2 * u] === i)
            continue;
          const e = A + 1, w = s - e, n = Ie(Lt) / p, E = _r(Tr, e * 6) / p, T = Mr + _e * (n * e + E * w);
          T < d && (l = u, d = T, h = i);
        }
      } else {
        for (let e = 0; e < $t; e++) {
          Pe[e] = 0;
          for (let w = 0; w < 3; w++)
            kt[e * 6 + w] = 1 / 0, kt[e * 6 + w + 3] = -1 / 0;
        }
        for (let e = f; e < g; e += 6) {
          let E = ~~((o[e + 2 * u] - v) / P);
          E >= $t && (E = $t - 1), Pe[E]++, Zo(e, o, kt, E * 6);
        }
        const A = ($t - 1) * 6;
        for (let e = 0; e < 6; e++)
          dn[A + e] = kt[A + e];
        for (let e = $t - 2; e >= 0; e--) {
          const w = e * 6, n = w + 6;
          for (let E = 0; E < 3; E++)
            dn[w + E] = Math.min(kt[w + E], dn[n + E]), dn[w + E + 3] = Math.max(kt[w + E + 3], dn[n + E + 3]);
        }
        let i = 0;
        for (let e = 0; e < $t - 1; e++) {
          const w = e * 6, n = Pe[e];
          if (n !== 0)
            for (let S = 0; S < 3; S++)
              i === 0 ? (Lt[S] = kt[w + S], Lt[S + 3] = kt[w + S + 3]) : (Lt[S] = Math.min(Lt[S], kt[w + S]), Lt[S + 3] = Math.max(Lt[S + 3], kt[w + S + 3]));
          i += n;
          let E = 0, T = 0;
          i !== 0 && (E = Ie(Lt) / p);
          const x = s - i;
          x !== 0 && (T = _r(dn, w + 6) / p);
          const b = Mr + _e * (E * i + T * x);
          b < d && (l = u, d = b, h = v + P + e * P);
        }
      }
    }
  } else typeof c == "function" ? { axis: l, pos: h } = c(a, t, o, r, s, o.offset) : console.warn(`BVH: Invalid build strategy value ${c} used.`);
  return { axis: l, pos: h };
}
function Qo(a, t, o, r) {
  let s = 0;
  const c = a.offset;
  for (let l = t, h = t + o; l < h; l++)
    s += a[(l - c) * 6 + r * 2];
  return s / o;
}
function Ko(a, t, o, r, s, c) {
  let l = r, h = r + s - 1;
  const p = c.pos, d = c.axis * 2, y = o.offset || 0;
  for (; ; ) {
    for (; l <= h && o[(l - y) * 6 + d] < p; )
      l++;
    for (; l <= h && o[(h - y) * 6 + d] >= p; )
      h--;
    if (l < h) {
      for (let f = 0; f < t; f++) {
        let g = a[l * t + f];
        a[l * t + f] = a[h * t + f], a[h * t + f] = g;
      }
      for (let f = 0; f < 6; f++) {
        const g = l - y, u = h - y, v = o[g * 6 + f];
        o[g * 6 + f] = o[u * 6 + f], o[u * 6 + f] = v;
      }
      l++, h--;
    } else
      return l;
  }
}
const Jo = Math.pow(2, 32), wn = /* @__PURE__ */ new Float32Array(6), Xn = /* @__PURE__ */ new Float32Array(6);
function mo(a, t, o, r, s, c) {
  const {
    maxDepth: l,
    verbose: h,
    targetLeafSize: p,
    _strictLeafSize: d = 1 / 0,
    strategy: y,
    onProgress: f,
    useSharedArrayBuffer: g = !1
  } = s, u = a.primitiveBuffer, v = a.primitiveBufferStride, I = g ? SharedArrayBuffer : ArrayBuffer, _ = new I(Ct * Math.max(1, 2 * Math.ceil(r) - 1)), P = new Float32Array(_), A = new Uint32Array(_), i = new Uint16Array(_);
  let e = 0, w = !1;
  return Be(t, o, r, wn, Xn), T(o, r, 0), _.slice(0, e * Ct);
  function n(x) {
    f && f((x - c.offset) / c.count);
  }
  function E(x, b, S) {
    const M = x * 2;
    A[x + 6] = b, i[M + 14] = S, i[M + 15] = So, n(b + S);
  }
  function T(x, b, S) {
    const M = e++, B = M * dt;
    P.set(wn, B), !w && S >= l && (w = !0, h && console.warn(`BVH: Max depth of ${l} reached when generating BVH. Consider increasing maxDepth.`));
    const C = b > d;
    if (b <= p && !C || S >= l) {
      E(B, x, b);
      return;
    }
    const D = jo(wn, Xn, t, x, b, y);
    let N = D.axis === -1 ? -1 : Ko(u, v, t, x, b, D);
    if (D.axis === -1 || N === x || N === x + b) {
      if (!C) {
        E(B, x, b);
        return;
      }
      D.axis = Math.max(0, me(wn)), N = x + Math.max(1, Math.floor(b / 2));
    }
    A[B + 7] = D.axis;
    const R = N - x;
    Be(t, x, R, wn, Xn), T(x, R, S + 1);
    const F = e - M;
    if (F > Jo)
      throw new Error("MeshBVH: Cannot store relative child node offset greater than 32 bits.");
    A[B + 6] = F;
    const L = b - R;
    Be(t, N, L, wn, Xn), T(N, L, S + 1);
  }
}
function ti(a, t) {
  const o = a.getRootRanges(t.range), r = o[0], s = o[o.length - 1], c = {
    offset: r.offset,
    count: s.offset + s.count - r.offset
  }, l = new Float32Array(6 * c.count);
  l.offset = c.offset, a.computePrimitiveBounds(c.offset, c.count, l), a._roots = o.map((h) => mo(a, l, h.offset, h.count, t, c));
}
class hr {
  constructor(t) {
    this._getNewPrimitive = t, this._primitives = [];
  }
  getPrimitive() {
    const t = this._primitives;
    return t.length === 0 ? this._getNewPrimitive() : t.pop();
  }
  releasePrimitive(t) {
    this._primitives.push(t);
  }
}
class ni {
  constructor() {
    this.float32Array = null, this.uint16Array = null, this.uint32Array = null;
    const t = [];
    let o = null;
    this.setBuffer = (r) => {
      o && t.push(o), o = r, this.float32Array = new Float32Array(r), this.uint16Array = new Uint16Array(r), this.uint32Array = new Uint32Array(r);
    }, this.clearBuffer = () => {
      o = null, this.float32Array = null, this.uint16Array = null, this.uint32Array = null, t.length !== 0 && this.setBuffer(t.pop());
    };
  }
}
const rt = /* @__PURE__ */ new ni();
let rn, Cn;
const vn = [], Wn = /* @__PURE__ */ new hr(() => new Gt());
function ei(a, t, o, r, s, c) {
  rn = Wn.getPrimitive(), Cn = Wn.getPrimitive(), vn.push(rn, Cn), rt.setBuffer(a._roots[t]);
  const l = tr(0, a.geometry, o, r, s, c);
  rt.clearBuffer(), Wn.releasePrimitive(rn), Wn.releasePrimitive(Cn), vn.pop(), vn.pop();
  const h = vn.length;
  return h > 0 && (Cn = vn[h - 1], rn = vn[h - 2]), l;
}
function tr(a, t, o, r, s = null, c = 0, l = 0) {
  const { float32Array: h, uint16Array: p, uint32Array: d } = rt;
  let y = a * 2;
  if (yt(y, p)) {
    const g = xt(a, d), u = Mt(y, p);
    return ft(a, h, rn), r(g, u, !1, l, c + a / dt, rn);
  } else {
    let b = function(M) {
      const { uint16Array: B, uint32Array: C } = rt;
      let D = M * 2;
      for (; !yt(D, B); )
        M = wt(M), D = M * 2;
      return xt(M, C);
    }, S = function(M) {
      const { uint16Array: B, uint32Array: C } = rt;
      let D = M * 2;
      for (; !yt(D, B); )
        M = vt(M, C), D = M * 2;
      return xt(M, C) + Mt(D, B);
    };
    const g = wt(a), u = vt(a, d);
    let v = g, I = u, _, P, A, i;
    if (s && (A = rn, i = Cn, ft(v, h, A), ft(I, h, i), _ = s(A), P = s(i), P < _)) {
      v = u, I = g;
      const M = _;
      _ = P, P = M, A = i;
    }
    A || (A = rn, ft(v, h, A));
    const e = yt(v * 2, p), w = o(A, e, _, l + 1, c + v / dt);
    let n;
    if (w === Ar) {
      const M = b(v), C = S(v) - M;
      n = r(M, C, !0, l + 1, c + v / dt, A);
    } else
      n = w && tr(
        v,
        t,
        o,
        r,
        s,
        c,
        l + 1
      );
    if (n) return !0;
    i = Cn, ft(I, h, i);
    const E = yt(I * 2, p), T = o(i, E, P, l + 1, c + I / dt);
    let x;
    if (T === Ar) {
      const M = b(I), C = S(I) - M;
      x = r(M, C, !0, l + 1, c + I / dt, i);
    } else
      x = T && tr(
        I,
        t,
        o,
        r,
        s,
        c,
        l + 1
      );
    return !!x;
  }
}
const $n = /* @__PURE__ */ new rt.constructor(), we = /* @__PURE__ */ new rt.constructor(), tn = /* @__PURE__ */ new hr(() => new Gt()), xn = /* @__PURE__ */ new Gt(), bn = /* @__PURE__ */ new Gt(), Ee = /* @__PURE__ */ new Gt(), Ce = /* @__PURE__ */ new Gt();
let De = !1;
function ri(a, t, o, r) {
  if (De)
    throw new Error("MeshBVH: Recursive calls to bvhcast not supported.");
  De = !0;
  const s = a._roots, c = t._roots;
  let l, h = 0, p = 0;
  const d = new Dt().copy(o).invert();
  for (let y = 0, f = s.length; y < f; y++) {
    $n.setBuffer(s[y]), p = 0;
    const g = tn.getPrimitive();
    ft(0, $n.float32Array, g), g.applyMatrix4(d);
    for (let u = 0, v = c.length; u < v && (we.setBuffer(c[u]), l = Ot(
      0,
      0,
      o,
      d,
      r,
      h,
      p,
      0,
      0,
      g
    ), we.clearBuffer(), p += c[u].byteLength / Ct, !l); u++)
      ;
    if (tn.releasePrimitive(g), $n.clearBuffer(), h += s[y].byteLength / Ct, l)
      break;
  }
  return De = !1, l;
}
function Ot(a, t, o, r, s, c = 0, l = 0, h = 0, p = 0, d = null, y = !1) {
  let f, g;
  y ? (f = we, g = $n) : (f = $n, g = we);
  const u = f.float32Array, v = f.uint32Array, I = f.uint16Array, _ = g.float32Array, P = g.uint32Array, A = g.uint16Array, i = a * 2, e = t * 2, w = yt(i, I), n = yt(e, A);
  let E = !1;
  if (n && w)
    y ? E = s(
      xt(t, P),
      Mt(t * 2, A),
      xt(a, v),
      Mt(a * 2, I),
      p,
      l + t / dt,
      h,
      c + a / dt
    ) : E = s(
      xt(a, v),
      Mt(a * 2, I),
      xt(t, P),
      Mt(t * 2, A),
      h,
      c + a / dt,
      p,
      l + t / dt
    );
  else if (n) {
    const T = tn.getPrimitive();
    ft(t, _, T), T.applyMatrix4(o);
    const x = wt(a), b = vt(a, v);
    ft(x, u, xn), ft(b, u, bn);
    const S = T.intersectsBox(xn), M = T.intersectsBox(bn);
    E = S && Ot(
      t,
      x,
      r,
      o,
      s,
      l,
      c,
      p,
      h + 1,
      T,
      !y
    ) || M && Ot(
      t,
      b,
      r,
      o,
      s,
      l,
      c,
      p,
      h + 1,
      T,
      !y
    ), tn.releasePrimitive(T);
  } else {
    const T = wt(t), x = vt(t, P);
    ft(T, _, Ee), ft(x, _, Ce);
    const b = d.intersectsBox(Ee), S = d.intersectsBox(Ce);
    if (b && S)
      E = Ot(
        a,
        T,
        o,
        r,
        s,
        c,
        l,
        h,
        p + 1,
        d,
        y
      ) || Ot(
        a,
        x,
        o,
        r,
        s,
        c,
        l,
        h,
        p + 1,
        d,
        y
      );
    else if (b)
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
          p + 1,
          d,
          y
        );
      else {
        const M = tn.getPrimitive();
        M.copy(Ee).applyMatrix4(o);
        const B = wt(a), C = vt(a, v);
        ft(B, u, xn), ft(C, u, bn);
        const D = M.intersectsBox(xn), N = M.intersectsBox(bn);
        E = D && Ot(
          T,
          B,
          r,
          o,
          s,
          l,
          c,
          p,
          h + 1,
          M,
          !y
        ) || N && Ot(
          T,
          C,
          r,
          o,
          s,
          l,
          c,
          p,
          h + 1,
          M,
          !y
        ), tn.releasePrimitive(M);
      }
    else if (S)
      if (w)
        E = Ot(
          a,
          x,
          o,
          r,
          s,
          c,
          l,
          h,
          p + 1,
          d,
          y
        );
      else {
        const M = tn.getPrimitive();
        M.copy(Ce).applyMatrix4(o);
        const B = wt(a), C = vt(a, v);
        ft(B, u, xn), ft(C, u, bn);
        const D = M.intersectsBox(xn), N = M.intersectsBox(bn);
        E = D && Ot(
          x,
          B,
          r,
          o,
          s,
          l,
          c,
          p,
          h + 1,
          M,
          !y
        ) || N && Ot(
          x,
          C,
          r,
          o,
          s,
          l,
          c,
          p,
          h + 1,
          M,
          !y
        ), tn.releasePrimitive(M);
      }
  }
  return E;
}
const Re = new class {
  constructor() {
    let a = null, t = null, o = null, r = !1;
    this.root = null, this.buffer = null, this.uint32Array = null, this.uint16Array = null, this.setBVH = (c, l) => {
      if (r)
        throw new Error("BVHTraversalHelper: cannot call setBVH during an active traversal.");
      this.root = l, this.buffer = a = c._roots[l], this.uint16Array = o = new Uint16Array(a), this.uint32Array = t = new Uint32Array(a);
    }, this.reset = () => {
      this.root = null, this.buffer = a = null, this.uint16Array = o = null, this.uint32Array = t = null;
    }, this.getRangeStart = (c) => {
      let l = c * 2;
      for (; !yt(l, o); )
        c = wt(c), l = c * 2;
      return xt(c, t);
    }, this.getRangeEnd = (c) => {
      let l = c * 2;
      for (; !yt(l, o); )
        c = vt(c, t), l = c * 2;
      return xt(c, t) + Mt(l, o);
    };
    const s = (c, l, h) => {
      const p = l * 2, d = yt(p, o);
      if (!c(h, d, l) && !d) {
        const f = wt(l), g = vt(l, t);
        s(c, f, h + 1), s(c, g, h + 1);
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
      this.traverseBuffer((l, h, p) => {
        if (h) {
          const d = p * 2, y = t[p + 6], f = o[d + 14];
          return c(l, h, new Float32Array(a, p * 4, 6), y, f);
        } else {
          const d = lr(p, t);
          return c(l, h, new Float32Array(a, p * 4, 6), d);
        }
      });
    };
  }
}(), oi = "0.10.0", Ir = /* @__PURE__ */ new Gt(), An = /* @__PURE__ */ new Float32Array(6);
typeof window < "u" && (window.__THREE_MESH_BVH__ ? console.warn("three-mesh-bvh: Multiple instances of three-mesh-bvh being imported.") : window.__THREE_MESH_BVH__ = oi);
class ii {
  constructor() {
    this._roots = null, this.primitiveBuffer = null, this.primitiveBufferStride = null;
  }
  init(t) {
    t = {
      ...To,
      ...t
    }, ti(this, t);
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
  writePrimitiveRangeBounds(t, o, r, s) {
    let c = 1 / 0, l = 1 / 0, h = 1 / 0, p = -1 / 0, d = -1 / 0, y = -1 / 0;
    for (let f = t, g = t + o; f < g; f++) {
      this.writePrimitiveBounds(f, An, 0);
      const [u, v, I, _, P, A] = An;
      u < c && (c = u), _ > p && (p = _), v < l && (l = v), P > d && (d = P), I < h && (h = I), A > y && (y = A);
    }
    return r[s + 0] = c, r[s + 1] = l, r[s + 2] = h, r[s + 3] = p, r[s + 4] = d, r[s + 5] = y, r;
  }
  computePrimitiveBounds(t, o, r) {
    const s = r.offset || 0;
    for (let c = t, l = t + o; c < l; c++) {
      this.writePrimitiveBounds(c, An, 0);
      const [h, p, d, y, f, g] = An, u = (h + y) / 2, v = (p + f) / 2, I = (d + g) / 2, _ = (y - h) / 2, P = (f - p) / 2, A = (g - d) / 2, i = (c - s) * 6;
      r[i + 0] = u, r[i + 1] = _ + (Math.abs(u) + _) * fe, r[i + 2] = v, r[i + 3] = P + (Math.abs(v) + P) * fe, r[i + 4] = I, r[i + 5] = A + (Math.abs(I) + A) * fe;
    }
    return r;
  }
  /**
   * Adjusts all primitive offsets stored in the BVH leaf nodes by the given value. Useful when
   * geometry buffers have been shifted or compacted (e.g. when merging geometries).
   * @param {number} offset
   */
  shiftPrimitiveOffsets(t) {
    let o = this._indirectBuffer;
    if (o) {
      if (o.BYTES_PER_ELEMENT === 2 && o.some((r) => r + t >= 2 ** 16)) {
        const r = o.buffer.constructor;
        o = new Uint32Array(new r(4 * o.length)), o.set(this._indirectBuffer), this._indirectBuffer = o;
      }
      for (let r = 0, s = o.length; r < s; r++)
        o[r] += t;
    } else {
      const r = this._roots;
      for (let s = 0; s < r.length; s++) {
        const c = r[s], l = new Uint32Array(c), h = new Uint16Array(c), p = c.byteLength / Ct;
        for (let d = 0; d < p; d++) {
          const y = dt * d, f = 2 * y;
          yt(f, h) && (l[y + 6] += t);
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
  traverse(t, o = 0) {
    Re.setBVH(this, o), Re.traverse(t), Re.reset();
  }
  /**
   * Refits all BVH node bounds to reflect the current primitive positions. Faster than
   * rebuilding the BVH but produces a less optimal tree after large vertex deformations.
   */
  refit() {
    const t = this._roots;
    for (let o = 0, r = t.length; o < r; o++) {
      const s = t[o], c = new Uint32Array(s), l = new Uint16Array(s), h = new Float32Array(s), p = s.byteLength / Ct;
      for (let d = p - 1; d >= 0; d--) {
        const y = d * dt, f = y * 2;
        if (yt(f, l)) {
          const u = xt(y, c), v = Mt(f, l);
          this.writePrimitiveRangeBounds(u, v, An, 0), h.set(An, y);
        } else {
          const u = wt(y), v = vt(y, c);
          for (let I = 0; I < 3; I++) {
            const _ = h[u + I], P = h[u + I + 3], A = h[v + I], i = h[v + I + 3];
            h[y + I] = _ < A ? _ : A, h[y + I + 3] = P > i ? P : i;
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
  getBoundingBox(t) {
    return t.makeEmpty(), this._roots.forEach((r) => {
      ft(0, new Float32Array(r), Ir), t.union(Ir);
    }), t;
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
  shapecast(t) {
    let {
      boundsTraverseOrder: o,
      intersectsBounds: r,
      intersectsRange: s,
      intersectsPrimitive: c,
      scratchPrimitive: l,
      iterate: h
    } = t;
    if (s && c) {
      const f = s;
      s = (g, u, v, I, _) => f(g, u, v, I, _) ? !0 : h(g, u, this, c, v, I, l);
    } else s || (c ? s = (f, g, u, v) => h(f, g, this, c, u, v, l) : s = (f, g, u) => u);
    let p = !1, d = 0;
    const y = this._roots;
    for (let f = 0, g = y.length; f < g; f++) {
      const u = y[f];
      if (p = ei(this, f, r, s, o, d), p)
        break;
      d += u.byteLength / Ct;
    }
    return p;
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
  bvhcast(t, o, r) {
    let { intersectsRanges: s } = r;
    return ri(this, t, o, s);
  }
}
function si() {
  return typeof SharedArrayBuffer < "u";
}
function fr(a) {
  return a.index ? a.index.count : a.attributes.position.count;
}
function Me(a) {
  return fr(a) / 3;
}
function ai(a, t = ArrayBuffer) {
  return a > 65535 ? new Uint32Array(new t(4 * a)) : new Uint16Array(new t(2 * a));
}
function ci(a, t) {
  if (!a.index) {
    const o = a.attributes.position.count, r = t.useSharedArrayBuffer ? SharedArrayBuffer : ArrayBuffer, s = ai(o, r);
    a.setIndex(new de(s, 1));
    for (let c = 0; c < o; c++)
      s[c] = c;
  }
}
function li(a, t, o) {
  const r = fr(a) / o, s = t || a.drawRange, c = s.start / o, l = (s.start + s.count) / o, h = Math.max(0, c), p = Math.min(r, l) - h;
  return {
    offset: Math.floor(h),
    count: Math.floor(p)
  };
}
function ui(a, t) {
  return a.groups.map((o) => ({
    offset: o.start / t,
    count: o.count / t
  }));
}
function Br(a, t, o) {
  const r = li(a, t, o), s = ui(a, o);
  if (!s.length)
    return [r];
  const c = [], l = r.offset, h = r.offset + r.count, p = fr(a) / o, d = [];
  for (const g of s) {
    const { offset: u, count: v } = g, I = u, _ = isFinite(v) ? v : p - u, P = u + _;
    I < h && P > l && (d.push({ pos: Math.max(l, I), isStart: !0 }), d.push({ pos: Math.min(h, P), isStart: !1 }));
  }
  d.sort((g, u) => g.pos !== u.pos ? g.pos - u.pos : g.type === "end" ? -1 : 1);
  let y = 0, f = null;
  for (const g of d) {
    const u = g.pos;
    y !== 0 && u !== f && c.push({
      offset: f,
      count: u - f
    }), y += g.isStart ? 1 : -1, f = u;
  }
  return c;
}
function hi(a, t) {
  const o = a[a.length - 1], r = o.offset + o.count > 2 ** 16, s = a.reduce((d, y) => d + y.count, 0), c = r ? 4 : 2, l = t ? new SharedArrayBuffer(s * c) : new ArrayBuffer(s * c), h = r ? new Uint32Array(l) : new Uint16Array(l);
  let p = 0;
  for (let d = 0; d < a.length; d++) {
    const { offset: y, count: f } = a[d];
    for (let g = 0; g < f; g++)
      h[p + g] = y + g;
    p += f;
  }
  return h;
}
class fi extends ii {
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
  set primitiveBufferStride(t) {
  }
  get primitiveBuffer() {
    return this.indirect ? this._indirectBuffer : this.geometry.index.array;
  }
  set primitiveBuffer(t) {
  }
  constructor(t, o = {}) {
    if (t.isBufferGeometry) {
      if (t.index && t.index.isInterleavedBufferAttribute)
        throw new Error("BVH: InterleavedBufferAttribute is not supported for the index attribute.");
    } else throw new Error("BVH: Only BufferGeometries are supported.");
    if (o.useSharedArrayBuffer && !si())
      throw new Error("BVH: SharedArrayBuffer is not available.");
    super(), this.geometry = t, this.resolvePrimitiveIndex = o.indirect ? (r) => this._indirectBuffer[r] : (r) => r, this.primitiveBuffer = null, this.primitiveBufferStride = null, this._indirectBuffer = null, o = {
      ...To,
      ...o
    }, o[cr] || this.init(o);
  }
  init(t) {
    const { geometry: o, primitiveStride: r } = this;
    if (t.indirect) {
      const s = Br(o, t.range, r), c = hi(s, t.useSharedArrayBuffer);
      this._indirectBuffer = c;
    } else
      ci(o, t);
    super.init(t), !o.boundingBox && t.setBoundingBox && (o.boundingBox = this.getBoundingBox(new Gt()));
  }
  // Abstract methods to be implemented by subclasses
  getRootRanges(t) {
    return this.indirect ? [{ offset: 0, count: this._indirectBuffer.length }] : Br(this.geometry, t, this.primitiveStride);
  }
  raycastObject3D() {
    throw new Error("BVH: raycastObject3D() not implemented");
  }
}
class Kt {
  constructor() {
    this.min = 1 / 0, this.max = -1 / 0;
  }
  setFromPointsField(t, o) {
    let r = 1 / 0, s = -1 / 0;
    for (let c = 0, l = t.length; c < l; c++) {
      const p = t[c][o];
      r = p < r ? p : r, s = p > s ? p : s;
    }
    this.min = r, this.max = s;
  }
  setFromPoints(t, o) {
    let r = 1 / 0, s = -1 / 0;
    for (let c = 0, l = o.length; c < l; c++) {
      const h = o[c], p = t.dot(h);
      r = p < r ? p : r, s = p > s ? p : s;
    }
    this.min = r, this.max = s;
  }
  isSeparated(t) {
    return this.min > t.max || t.min > this.max;
  }
}
Kt.prototype.setFromBox = /* @__PURE__ */ (function() {
  const a = /* @__PURE__ */ new U();
  return function(o, r) {
    const s = r.min, c = r.max;
    let l = 1 / 0, h = -1 / 0;
    for (let p = 0; p <= 1; p++)
      for (let d = 0; d <= 1; d++)
        for (let y = 0; y <= 1; y++) {
          a.x = s.x * p + c.x * (1 - p), a.y = s.y * d + c.y * (1 - d), a.z = s.z * y + c.z * (1 - y);
          const f = o.dot(a);
          l = Math.min(f, l), h = Math.max(f, h);
        }
    this.min = l, this.max = h;
  };
})();
const pi = /* @__PURE__ */ (function() {
  const a = /* @__PURE__ */ new U(), t = /* @__PURE__ */ new U(), o = /* @__PURE__ */ new U();
  return function(s, c, l) {
    const h = s.start, p = a, d = c.start, y = t;
    o.subVectors(h, d), a.subVectors(s.end, s.start), t.subVectors(c.end, c.start);
    const f = o.dot(y), g = y.dot(p), u = y.dot(y), v = o.dot(p), _ = p.dot(p) * u - g * g;
    let P, A;
    _ !== 0 ? P = (f * g - v * u) / _ : P = 0, A = (f + P * g) / u, l.x = P, l.y = A;
  };
})(), pr = /* @__PURE__ */ (function() {
  const a = /* @__PURE__ */ new Qt(), t = /* @__PURE__ */ new U(), o = /* @__PURE__ */ new U();
  return function(s, c, l, h) {
    pi(s, c, a);
    let p = a.x, d = a.y;
    if (p >= 0 && p <= 1 && d >= 0 && d <= 1) {
      s.at(p, l), c.at(d, h);
      return;
    } else if (p >= 0 && p <= 1) {
      d < 0 ? c.at(0, h) : c.at(1, h), s.closestPointToPoint(h, !0, l);
      return;
    } else if (d >= 0 && d <= 1) {
      p < 0 ? s.at(0, l) : s.at(1, l), c.closestPointToPoint(l, !0, h);
      return;
    } else {
      let y;
      p < 0 ? y = s.start : y = s.end;
      let f;
      d < 0 ? f = c.start : f = c.end;
      const g = t, u = o;
      if (s.closestPointToPoint(f, !0, t), c.closestPointToPoint(y, !0, o), g.distanceToSquared(f) <= u.distanceToSquared(y)) {
        l.copy(g), h.copy(f);
        return;
      } else {
        l.copy(y), h.copy(u);
        return;
      }
    }
  };
})(), yi = /* @__PURE__ */ (function() {
  const a = /* @__PURE__ */ new U(), t = /* @__PURE__ */ new U(), o = /* @__PURE__ */ new Ae(), r = /* @__PURE__ */ new At();
  return function(c, l) {
    const { radius: h, center: p } = c, { a: d, b: y, c: f } = l;
    if (r.start = d, r.end = y, r.closestPointToPoint(p, !0, a).distanceTo(p) <= h || (r.start = d, r.end = f, r.closestPointToPoint(p, !0, a).distanceTo(p) <= h) || (r.start = y, r.end = f, r.closestPointToPoint(p, !0, a).distanceTo(p) <= h)) return !0;
    const I = l.getPlane(o);
    if (Math.abs(I.distanceToPoint(p)) <= h) {
      const P = I.projectPoint(p, t);
      if (l.containsPoint(P)) return !0;
    }
    return !1;
  };
})(), gi = ["x", "y", "z"], Zt = 1e-15, Pr = Zt * Zt;
function Vt(a) {
  return Math.abs(a) < Zt;
}
class Pt extends Bt {
  constructor(...t) {
    super(...t), this.isExtendedTriangle = !0, this.satAxes = new Array(4).fill().map(() => new U()), this.satBounds = new Array(4).fill().map(() => new Kt()), this.points = [this.a, this.b, this.c], this.plane = new Ae(), this.isDegenerateIntoSegment = !1, this.isDegenerateIntoPoint = !1, this.degenerateSegment = new At(), this.needsUpdate = !0;
  }
  /**
   * Returns whether the triangle intersects the given sphere.
   * @param {Sphere} sphere
   * @returns {boolean}
   */
  intersectsSphere(t) {
    return yi(t, this);
  }
  update() {
    const t = this.a, o = this.b, r = this.c, s = this.points, c = this.satAxes, l = this.satBounds, h = c[0], p = l[0];
    this.getNormal(h), p.setFromPoints(h, s);
    const d = c[1], y = l[1];
    d.subVectors(t, o), y.setFromPoints(d, s);
    const f = c[2], g = l[2];
    f.subVectors(o, r), g.setFromPoints(f, s);
    const u = c[3], v = l[3];
    u.subVectors(r, t), v.setFromPoints(u, s);
    const I = d.length(), _ = f.length(), P = u.length();
    this.isDegenerateIntoPoint = !1, this.isDegenerateIntoSegment = !1, I < Zt ? _ < Zt || P < Zt ? this.isDegenerateIntoPoint = !0 : (this.isDegenerateIntoSegment = !0, this.degenerateSegment.start.copy(t), this.degenerateSegment.end.copy(r)) : _ < Zt ? P < Zt ? this.isDegenerateIntoPoint = !0 : (this.isDegenerateIntoSegment = !0, this.degenerateSegment.start.copy(o), this.degenerateSegment.end.copy(t)) : P < Zt && (this.isDegenerateIntoSegment = !0, this.degenerateSegment.start.copy(r), this.degenerateSegment.end.copy(o)), this.plane.setFromNormalAndCoplanarPoint(h, t), this.needsUpdate = !1;
  }
}
Pt.prototype.closestPointToSegment = /* @__PURE__ */ (function() {
  const a = /* @__PURE__ */ new U(), t = /* @__PURE__ */ new U(), o = /* @__PURE__ */ new At();
  return function(s, c = null, l = null) {
    this.needsUpdate && this.update();
    const { start: h, end: p } = s, d = this.points;
    let y, f = 1 / 0;
    const g = this.plane.distanceToPoint(h), u = this.plane.distanceToPoint(p);
    if (g * u < 0 && this.plane.intersectLine(s, a) !== null && this.containsPoint(a))
      return c && c.copy(a), l && l.copy(a), 0;
    for (let v = 0; v < 3; v++) {
      const I = (v + 1) % 3;
      o.start.copy(d[v]), o.end.copy(d[I]), pr(o, s, a, t), y = a.distanceToSquared(t), y < f && (f = y, c && c.copy(a), l && l.copy(t));
    }
    return this.closestPointToPoint(h, a), y = h.distanceToSquared(a), y < f && (f = y, c && c.copy(a), l && l.copy(h)), this.closestPointToPoint(p, a), y = p.distanceToSquared(a), y < f && (f = y, c && c.copy(a), l && l.copy(p)), Math.sqrt(f);
  };
})();
Pt.prototype.intersectsTriangle = /* @__PURE__ */ (function() {
  const a = /* @__PURE__ */ new Pt(), t = /* @__PURE__ */ new Kt(), o = /* @__PURE__ */ new Kt(), r = /* @__PURE__ */ new U(), s = /* @__PURE__ */ new U(), c = /* @__PURE__ */ new U(), l = /* @__PURE__ */ new U(), h = /* @__PURE__ */ new At(), p = /* @__PURE__ */ new At(), d = /* @__PURE__ */ new U(), y = /* @__PURE__ */ new Qt(), f = /* @__PURE__ */ new Qt();
  function g(i, e, w, n) {
    const E = r;
    !i.isDegenerateIntoPoint && !i.isDegenerateIntoSegment ? E.copy(i.plane.normal) : E.copy(e.plane.normal);
    const T = i.satBounds, x = i.satAxes;
    for (let M = 1; M < 4; M++) {
      const B = T[M], C = x[M];
      if (t.setFromPoints(C, e.points), B.isSeparated(t) || (l.copy(E).cross(C), t.setFromPoints(l, i.points), o.setFromPoints(l, e.points), t.isSeparated(o))) return !1;
    }
    const b = e.satBounds, S = e.satAxes;
    for (let M = 1; M < 4; M++) {
      const B = b[M], C = S[M];
      if (t.setFromPoints(C, i.points), B.isSeparated(t) || (l.crossVectors(E, C), t.setFromPoints(l, i.points), o.setFromPoints(l, e.points), t.isSeparated(o))) return !1;
    }
    return w && (n || console.warn("ExtendedTriangle.intersectsTriangle: Triangles are coplanar which does not support an output edge. Setting edge to 0, 0, 0."), w.start.set(0, 0, 0), w.end.set(0, 0, 0)), !0;
  }
  function u(i, e, w, n, E, T, x, b, S, M, B) {
    let C = x / (x - b);
    M.x = n + (E - n) * C, B.start.subVectors(e, i).multiplyScalar(C).add(i), C = x / (x - S), M.y = n + (T - n) * C, B.end.subVectors(w, i).multiplyScalar(C).add(i);
  }
  function v(i, e, w, n, E, T, x, b, S, M, B) {
    if (E > 0)
      u(i.c, i.a, i.b, n, e, w, S, x, b, M, B);
    else if (T > 0)
      u(i.b, i.a, i.c, w, e, n, b, x, S, M, B);
    else if (b * S > 0 || x != 0)
      u(i.a, i.b, i.c, e, w, n, x, b, S, M, B);
    else if (b != 0)
      u(i.b, i.a, i.c, w, e, n, b, x, S, M, B);
    else if (S != 0)
      u(i.c, i.a, i.b, n, e, w, S, x, b, M, B);
    else
      return !0;
    return !1;
  }
  function I(i, e, w, n) {
    const E = e.degenerateSegment, T = i.plane.distanceToPoint(E.start), x = i.plane.distanceToPoint(E.end);
    return Vt(T) ? Vt(x) ? g(i, e, w, n) : (w && (w.start.copy(E.start), w.end.copy(E.start)), i.containsPoint(E.start)) : Vt(x) ? (w && (w.start.copy(E.end), w.end.copy(E.end)), i.containsPoint(E.end)) : i.plane.intersectLine(E, r) != null ? (w && (w.start.copy(r), w.end.copy(r)), i.containsPoint(r)) : !1;
  }
  function _(i, e, w) {
    const n = e.a;
    return Vt(i.plane.distanceToPoint(n)) && i.containsPoint(n) ? (w && (w.start.copy(n), w.end.copy(n)), !0) : !1;
  }
  function P(i, e, w) {
    const n = i.degenerateSegment, E = e.a;
    return n.closestPointToPoint(E, !0, r), E.distanceToSquared(r) < Pr ? (w && (w.start.copy(E), w.end.copy(E)), !0) : !1;
  }
  function A(i, e, w, n) {
    if (i.isDegenerateIntoSegment)
      if (e.isDegenerateIntoSegment) {
        const E = i.degenerateSegment, T = e.degenerateSegment, x = s, b = c;
        E.delta(x), T.delta(b);
        const S = r.subVectors(T.start, E.start), M = x.x * b.y - x.y * b.x;
        if (Vt(M))
          return !1;
        const B = (S.x * b.y - S.y * b.x) / M, C = -(x.x * S.y - x.y * S.x) / M;
        if (B < 0 || B > 1 || C < 0 || C > 1)
          return !1;
        const D = E.start.z + x.z * B, N = T.start.z + b.z * C;
        return Vt(D - N) ? (w && (w.start.copy(E.start).addScaledVector(x, B), w.end.copy(E.start).addScaledVector(x, B)), !0) : !1;
      } else return e.isDegenerateIntoPoint ? P(i, e, w) : I(e, i, w, n);
    else {
      if (i.isDegenerateIntoPoint)
        return e.isDegenerateIntoPoint ? e.a.distanceToSquared(i.a) < Pr ? (w && (w.start.copy(i.a), w.end.copy(i.a)), !0) : !1 : e.isDegenerateIntoSegment ? P(e, i, w) : _(e, i, w);
      if (e.isDegenerateIntoPoint)
        return _(i, e, w);
      if (e.isDegenerateIntoSegment)
        return I(i, e, w, n);
    }
  }
  return function(e, w = null, n = !1) {
    this.needsUpdate && this.update(), e.isExtendedTriangle ? e.needsUpdate && e.update() : (a.copy(e), a.update(), e = a);
    const E = A(this, e, w, n);
    if (E !== void 0)
      return E;
    const T = this.plane, x = e.plane;
    let b = x.distanceToPoint(this.a), S = x.distanceToPoint(this.b), M = x.distanceToPoint(this.c);
    Vt(b) && (b = 0), Vt(S) && (S = 0), Vt(M) && (M = 0);
    const B = b * S, C = b * M;
    if (B > 0 && C > 0)
      return !1;
    let D = T.distanceToPoint(e.a), N = T.distanceToPoint(e.b), R = T.distanceToPoint(e.c);
    Vt(D) && (D = 0), Vt(N) && (N = 0), Vt(R) && (R = 0);
    const F = D * N, L = D * R;
    if (F > 0 && L > 0)
      return !1;
    s.copy(T.normal), c.copy(x.normal);
    const k = s.cross(c);
    let z = 0, $ = Math.abs(k.x);
    const H = Math.abs(k.y);
    H > $ && ($ = H, z = 1), Math.abs(k.z) > $ && (z = 2);
    const G = gi[z], Q = this.a[G], O = this.b[G], W = this.c[G], X = e.a[G], Y = e.b[G], j = e.c[G];
    if (v(this, Q, O, W, B, C, b, S, M, y, h))
      return g(this, e, w, n);
    if (v(e, X, Y, j, F, L, D, N, R, f, p))
      return g(this, e, w, n);
    if (y.y < y.x) {
      const gt = y.y;
      y.y = y.x, y.x = gt, d.copy(h.start), h.start.copy(h.end), h.end.copy(d);
    }
    if (f.y < f.x) {
      const gt = f.y;
      f.y = f.x, f.x = gt, d.copy(p.start), p.start.copy(p.end), p.end.copy(d);
    }
    return y.y < f.x || f.y < y.x ? !1 : (w && (f.x > y.x ? w.start.copy(p.start) : w.start.copy(h.start), f.y < y.y ? w.end.copy(p.end) : w.end.copy(h.end)), !0);
  };
})();
Pt.prototype.distanceToPoint = /* @__PURE__ */ (function() {
  const a = /* @__PURE__ */ new U();
  return function(o) {
    return this.closestPointToPoint(o, a), o.distanceTo(a);
  };
})();
Pt.prototype.distanceToTriangle = /* @__PURE__ */ (function() {
  const a = /* @__PURE__ */ new U(), t = /* @__PURE__ */ new U(), o = ["a", "b", "c"], r = /* @__PURE__ */ new At(), s = /* @__PURE__ */ new At();
  return function(l, h = null, p = null) {
    const d = h || p ? r : null;
    if (this.intersectsTriangle(l, d, !0))
      return (h || p) && (h && d.getCenter(h), p && d.getCenter(p)), 0;
    let y = 1 / 0;
    for (let f = 0; f < 3; f++) {
      let g;
      const u = o[f], v = l[u];
      this.closestPointToPoint(v, a), g = v.distanceToSquared(a), g < y && (y = g, h && h.copy(a), p && p.copy(v));
      const I = this[u];
      l.closestPointToPoint(I, a), g = I.distanceToSquared(a), g < y && (y = g, h && h.copy(I), p && p.copy(a));
    }
    for (let f = 0; f < 3; f++) {
      const g = o[f], u = o[(f + 1) % 3];
      r.set(this[g], this[u]);
      for (let v = 0; v < 3; v++) {
        const I = o[v], _ = o[(v + 1) % 3];
        s.set(l[I], l[_]), pr(r, s, a, t);
        const P = a.distanceToSquared(t);
        P < y && (y = P, h && h.copy(a), p && p.copy(t));
      }
    }
    return Math.sqrt(y);
  };
})();
class Tt {
  constructor(t, o, r) {
    this.isOrientedBox = !0, this.min = new U(), this.max = new U(), this.matrix = new Dt(), this.invMatrix = new Dt(), this.points = new Array(8).fill().map(() => new U()), this.satAxes = new Array(3).fill().map(() => new U()), this.satBounds = new Array(3).fill().map(() => new Kt()), this.alignedSatBounds = new Array(3).fill().map(() => new Kt()), this.needsUpdate = !1, t && this.min.copy(t), o && this.max.copy(o), r && this.matrix.copy(r);
  }
  /**
   * Sets the oriented box parameters.
   * @param {Vector3} min
   * @param {Vector3} max
   * @param {Matrix4} matrix
   */
  set(t, o, r) {
    this.min.copy(t), this.max.copy(o), this.matrix.copy(r), this.needsUpdate = !0;
  }
  copy(t) {
    this.min.copy(t.min), this.max.copy(t.max), this.matrix.copy(t.matrix), this.needsUpdate = !0;
  }
}
Tt.prototype.update = /* @__PURE__ */ (function() {
  return function() {
    const t = this.matrix, o = this.min, r = this.max, s = this.points;
    for (let d = 0; d <= 1; d++)
      for (let y = 0; y <= 1; y++)
        for (let f = 0; f <= 1; f++) {
          const g = 1 * d | 2 * y | 4 * f, u = s[g];
          u.x = d ? r.x : o.x, u.y = y ? r.y : o.y, u.z = f ? r.z : o.z, u.applyMatrix4(t);
        }
    const c = this.satBounds, l = this.satAxes, h = s[0];
    for (let d = 0; d < 3; d++) {
      const y = l[d], f = c[d], g = 1 << d, u = s[g];
      y.subVectors(h, u), f.setFromPoints(y, s);
    }
    const p = this.alignedSatBounds;
    p[0].setFromPointsField(s, "x"), p[1].setFromPointsField(s, "y"), p[2].setFromPointsField(s, "z"), this.invMatrix.copy(this.matrix).invert(), this.needsUpdate = !1;
  };
})();
Tt.prototype.intersectsBox = /* @__PURE__ */ (function() {
  const a = /* @__PURE__ */ new Kt();
  return function(o) {
    this.needsUpdate && this.update();
    const r = o.min, s = o.max, c = this.satBounds, l = this.satAxes, h = this.alignedSatBounds;
    if (a.min = r.x, a.max = s.x, h[0].isSeparated(a) || (a.min = r.y, a.max = s.y, h[1].isSeparated(a)) || (a.min = r.z, a.max = s.z, h[2].isSeparated(a))) return !1;
    for (let p = 0; p < 3; p++) {
      const d = l[p], y = c[p];
      if (a.setFromBox(d, o), y.isSeparated(a)) return !1;
    }
    return !0;
  };
})();
Tt.prototype.intersectsTriangle = /* @__PURE__ */ (function() {
  const a = /* @__PURE__ */ new Pt(), t = /* @__PURE__ */ new Array(3), o = /* @__PURE__ */ new Kt(), r = /* @__PURE__ */ new Kt(), s = /* @__PURE__ */ new U();
  return function(l) {
    this.needsUpdate && this.update(), l.isExtendedTriangle ? l.needsUpdate && l.update() : (a.copy(l), a.update(), l = a);
    const h = this.satBounds, p = this.satAxes;
    t[0] = l.a, t[1] = l.b, t[2] = l.c;
    for (let g = 0; g < 3; g++) {
      const u = h[g], v = p[g];
      if (o.setFromPoints(v, t), u.isSeparated(o)) return !1;
    }
    const d = l.satBounds, y = l.satAxes, f = this.points;
    for (let g = 0; g < 3; g++) {
      const u = d[g], v = y[g];
      if (o.setFromPoints(v, f), u.isSeparated(o)) return !1;
    }
    for (let g = 0; g < 3; g++) {
      const u = p[g];
      for (let v = 0; v < 4; v++) {
        const I = y[v];
        if (s.crossVectors(u, I), o.setFromPoints(s, t), r.setFromPoints(s, f), o.isSeparated(r)) return !1;
      }
    }
    return !0;
  };
})();
Tt.prototype.closestPointToPoint = /* @__PURE__ */ (function() {
  return function(t, o) {
    return this.needsUpdate && this.update(), o.copy(t).applyMatrix4(this.invMatrix).clamp(this.min, this.max).applyMatrix4(this.matrix), o;
  };
})();
Tt.prototype.distanceToPoint = (function() {
  const a = new U();
  return function(o) {
    return this.closestPointToPoint(o, a), o.distanceTo(a);
  };
})();
Tt.prototype.distanceToBox = /* @__PURE__ */ (function() {
  const a = ["x", "y", "z"], t = /* @__PURE__ */ new Array(12).fill().map(() => new At()), o = /* @__PURE__ */ new Array(12).fill().map(() => new At()), r = /* @__PURE__ */ new U(), s = /* @__PURE__ */ new U();
  return function(l, h = 0, p = null, d = null) {
    if (this.needsUpdate && this.update(), this.intersectsBox(l))
      return (p || d) && (l.getCenter(s), this.closestPointToPoint(s, r), l.clampPoint(r, s), p && p.copy(r), d && d.copy(s)), 0;
    const y = h * h, f = l.min, g = l.max, u = this.points;
    let v = 1 / 0;
    for (let _ = 0; _ < 8; _++) {
      const P = u[_];
      s.copy(P).clamp(f, g);
      const A = P.distanceToSquared(s);
      if (A < v && (v = A, p && p.copy(P), d && d.copy(s), A < y))
        return Math.sqrt(A);
    }
    let I = 0;
    for (let _ = 0; _ < 3; _++)
      for (let P = 0; P <= 1; P++)
        for (let A = 0; A <= 1; A++) {
          const i = (_ + 1) % 3, e = (_ + 2) % 3, w = P << i | A << e, n = 1 << _ | P << i | A << e, E = u[w], T = u[n];
          t[I].set(E, T);
          const b = a[_], S = a[i], M = a[e], B = o[I], C = B.start, D = B.end;
          C[b] = f[b], C[S] = P ? f[S] : g[S], C[M] = A ? f[M] : g[M], D[b] = g[b], D[S] = P ? f[S] : g[S], D[M] = A ? f[M] : g[M], I++;
        }
    for (let _ = 0; _ <= 1; _++)
      for (let P = 0; P <= 1; P++)
        for (let A = 0; A <= 1; A++) {
          s.x = _ ? g.x : f.x, s.y = P ? g.y : f.y, s.z = A ? g.z : f.z, this.closestPointToPoint(s, r);
          const i = s.distanceToSquared(r);
          if (i < v && (v = i, p && p.copy(r), d && d.copy(s), i < y))
            return Math.sqrt(i);
        }
    for (let _ = 0; _ < 12; _++) {
      const P = t[_];
      for (let A = 0; A < 12; A++) {
        const i = o[A];
        pr(P, i, r, s);
        const e = r.distanceToSquared(s);
        if (e < v && (v = e, p && p.copy(r), d && d.copy(s), e < y))
          return Math.sqrt(e);
      }
    }
    return Math.sqrt(v);
  };
})();
class di extends hr {
  constructor() {
    super(() => new Pt());
  }
}
const Nt = /* @__PURE__ */ new di(), Nn = /* @__PURE__ */ new U(), Ve = /* @__PURE__ */ new U();
function wi(a, t, o = {}, r = 0, s = 1 / 0) {
  const c = r * r, l = s * s;
  let h = 1 / 0, p = null;
  if (a.shapecast(
    {
      boundsTraverseOrder: (y) => (Nn.copy(t).clamp(y.min, y.max), Nn.distanceToSquared(t)),
      intersectsBounds: (y, f, g) => g < h && g < l,
      intersectsTriangle: (y, f) => {
        y.closestPointToPoint(t, Nn);
        const g = t.distanceToSquared(Nn);
        return g < h && (Ve.copy(Nn), h = g, p = f), g < c;
      }
    }
  ), h === 1 / 0) return null;
  const d = Math.sqrt(h);
  return o.point ? o.point.copy(Ve) : o.point = Ve.clone(), o.distance = d, o.faceIndex = p, o;
}
const Yn = parseInt(Ao) >= 169, vi = parseInt(Ao) <= 161, on = /* @__PURE__ */ new U(), sn = /* @__PURE__ */ new U(), an = /* @__PURE__ */ new U(), Zn = /* @__PURE__ */ new Qt(), jn = /* @__PURE__ */ new Qt(), Qn = /* @__PURE__ */ new Qt(), Er = /* @__PURE__ */ new U(), Cr = /* @__PURE__ */ new U(), Dr = /* @__PURE__ */ new U(), Fn = /* @__PURE__ */ new U();
function xi(a, t, o, r, s, c, l, h) {
  let p;
  if (c === ko ? p = a.intersectTriangle(r, o, t, !0, s) : p = a.intersectTriangle(t, o, r, c !== bo, s), p === null) return null;
  const d = a.origin.distanceTo(s);
  return d < l || d > h ? null : {
    distance: d,
    point: s.clone()
  };
}
function Rr(a, t, o, r, s, c, l, h, p, d, y) {
  on.fromBufferAttribute(t, c), sn.fromBufferAttribute(t, l), an.fromBufferAttribute(t, h);
  const f = xi(a, on, sn, an, Fn, p, d, y);
  if (f) {
    if (r) {
      Zn.fromBufferAttribute(r, c), jn.fromBufferAttribute(r, l), Qn.fromBufferAttribute(r, h), f.uv = new Qt();
      const u = Bt.getInterpolation(Fn, on, sn, an, Zn, jn, Qn, f.uv);
      Yn || (f.uv = u);
    }
    if (s) {
      Zn.fromBufferAttribute(s, c), jn.fromBufferAttribute(s, l), Qn.fromBufferAttribute(s, h), f.uv1 = new Qt();
      const u = Bt.getInterpolation(Fn, on, sn, an, Zn, jn, Qn, f.uv1);
      Yn || (f.uv1 = u), vi && (f.uv2 = f.uv1);
    }
    if (o) {
      Er.fromBufferAttribute(o, c), Cr.fromBufferAttribute(o, l), Dr.fromBufferAttribute(o, h), f.normal = new U();
      const u = Bt.getInterpolation(Fn, on, sn, an, Er, Cr, Dr, f.normal);
      f.normal.dot(a.direction) > 0 && f.normal.multiplyScalar(-1), Yn || (f.normal = u);
    }
    const g = {
      a: c,
      b: l,
      c: h,
      normal: new U(),
      materialIndex: 0
    };
    if (Bt.getNormal(on, sn, an, g.normal), f.face = g, f.faceIndex = c, Yn) {
      const u = new U();
      Bt.getBarycoord(Fn, on, sn, an, u), f.barycoord = u;
    }
  }
  return f;
}
function Vr(a) {
  return a && a.isMaterial ? a.side : a;
}
function Se(a, t, o, r, s, c, l) {
  const h = r * 3;
  let p = h + 0, d = h + 1, y = h + 2;
  const { index: f, groups: g } = a;
  a.index && (p = f.getX(p), d = f.getX(d), y = f.getX(y));
  const { position: u, normal: v, uv: I, uv1: _ } = a.attributes;
  if (Array.isArray(t)) {
    const P = r * 3;
    for (let A = 0, i = g.length; A < i; A++) {
      const { start: e, count: w, materialIndex: n } = g[A];
      if (P >= e && P < e + w) {
        const E = Vr(t[n]), T = Rr(o, u, v, I, _, p, d, y, E, c, l);
        if (T)
          if (T.faceIndex = r, T.face.materialIndex = n, s)
            s.push(T);
          else
            return T;
      }
    }
  } else {
    const P = Vr(t), A = Rr(o, u, v, I, _, p, d, y, P, c, l);
    if (A)
      if (A.faceIndex = r, A.face.materialIndex = 0, s)
        s.push(A);
      else
        return A;
  }
  return null;
}
function bt(a, t, o, r) {
  const s = a.a, c = a.b, l = a.c;
  let h = t, p = t + 1, d = t + 2;
  o && (h = o.getX(h), p = o.getX(p), d = o.getX(d)), s.x = r.getX(h), s.y = r.getY(h), s.z = r.getZ(h), c.x = r.getX(p), c.y = r.getY(p), c.z = r.getZ(p), l.x = r.getX(d), l.y = r.getY(d), l.z = r.getZ(d);
}
function bi(a, t, o, r, s, c, l, h) {
  const { geometry: p, _indirectBuffer: d } = a;
  for (let y = r, f = r + s; y < f; y++)
    Se(p, t, o, y, c, l, h);
}
function Ai(a, t, o, r, s, c, l) {
  const { geometry: h, _indirectBuffer: p } = a;
  let d = 1 / 0, y = null;
  for (let f = r, g = r + s; f < g; f++) {
    let u;
    u = Se(h, t, o, f, null, c, l), u && u.distance < d && (y = u, d = u.distance);
  }
  return y;
}
function Mi(a, t, o, r, s, c, l) {
  const { geometry: h } = o, { index: p } = h, d = h.attributes.position;
  for (let y = a, f = t + a; y < f; y++) {
    let g;
    if (g = y, bt(l, g * 3, p, d), l.needsUpdate = !0, r(l, g, s, c))
      return !0;
  }
  return !1;
}
function Si(a, t = null) {
  t && Array.isArray(t) && (t = new Set(t));
  const o = a.geometry, r = o.index ? o.index.array : null, s = o.attributes.position;
  let c, l, h, p, d = 0;
  const y = a._roots;
  for (let g = 0, u = y.length; g < u; g++)
    c = y[g], l = new Uint32Array(c), h = new Uint16Array(c), p = new Float32Array(c), f(0, d), d += c.byteLength;
  function f(g, u, v = !1) {
    const I = g * 2;
    if (yt(I, h)) {
      const _ = xt(g, l), P = Mt(I, h);
      let A = 1 / 0, i = 1 / 0, e = 1 / 0, w = -1 / 0, n = -1 / 0, E = -1 / 0;
      for (let T = 3 * _, x = 3 * (_ + P); T < x; T++) {
        let b = r[T];
        const S = s.getX(b), M = s.getY(b), B = s.getZ(b);
        S < A && (A = S), S > w && (w = S), M < i && (i = M), M > n && (n = M), B < e && (e = B), B > E && (E = B);
      }
      return p[g + 0] !== A || p[g + 1] !== i || p[g + 2] !== e || p[g + 3] !== w || p[g + 4] !== n || p[g + 5] !== E ? (p[g + 0] = A, p[g + 1] = i, p[g + 2] = e, p[g + 3] = w, p[g + 4] = n, p[g + 5] = E, !0) : !1;
    } else {
      const _ = wt(g), P = vt(g, l);
      let A = v, i = !1, e = !1;
      if (t) {
        if (!A) {
          const b = _ / dt + u / Ct, S = P / dt + u / Ct;
          i = t.has(b), e = t.has(S), A = !i && !e;
        }
      } else
        i = !0, e = !0;
      const w = A || i, n = A || e;
      let E = !1;
      w && (E = f(_, u, A));
      let T = !1;
      n && (T = f(P, u, A));
      const x = E || T;
      if (x)
        for (let b = 0; b < 3; b++) {
          const S = _ + b, M = P + b, B = p[S], C = p[S + 3], D = p[M], N = p[M + 3];
          p[g + b] = B < D ? B : D, p[g + b + 3] = C > N ? C : N;
        }
      return x;
    }
  }
}
function Ft(a, t, o, r, s) {
  let c, l, h, p, d, y;
  const f = 1 / o.direction.x, g = 1 / o.direction.y, u = 1 / o.direction.z, v = o.origin.x, I = o.origin.y, _ = o.origin.z;
  let P = t[a], A = t[a + 3], i = t[a + 1], e = t[a + 3 + 1], w = t[a + 2], n = t[a + 3 + 2];
  return f >= 0 ? (c = (P - v) * f, l = (A - v) * f) : (c = (A - v) * f, l = (P - v) * f), g >= 0 ? (h = (i - I) * g, p = (e - I) * g) : (h = (e - I) * g, p = (i - I) * g), c > p || h > l || ((h > c || isNaN(c)) && (c = h), (p < l || isNaN(l)) && (l = p), u >= 0 ? (d = (w - _) * u, y = (n - _) * u) : (d = (n - _) * u, y = (w - _) * u), c > y || d > l) ? !1 : ((d > c || c !== c) && (c = d), (y < l || l !== l) && (l = y), c <= s && l >= r);
}
function Ti(a, t, o, r, s, c, l, h) {
  const { geometry: p, _indirectBuffer: d } = a;
  for (let y = r, f = r + s; y < f; y++) {
    let g = d ? d[y] : y;
    Se(p, t, o, g, c, l, h);
  }
}
function _i(a, t, o, r, s, c, l) {
  const { geometry: h, _indirectBuffer: p } = a;
  let d = 1 / 0, y = null;
  for (let f = r, g = r + s; f < g; f++) {
    let u;
    u = Se(h, t, o, p ? p[f] : f, null, c, l), u && u.distance < d && (y = u, d = u.distance);
  }
  return y;
}
function Ii(a, t, o, r, s, c, l) {
  const { geometry: h } = o, { index: p } = h, d = h.attributes.position;
  for (let y = a, f = t + a; y < f; y++) {
    let g;
    if (g = o.resolveTriangleIndex(y), bt(l, g * 3, p, d), l.needsUpdate = !0, r(l, g, s, c))
      return !0;
  }
  return !1;
}
function Bi(a, t, o, r, s, c, l) {
  rt.setBuffer(a._roots[t]), Ft(0, rt.float32Array, r, c, l) && nr(0, a, o, r, s, c, l), rt.clearBuffer();
}
function nr(a, t, o, r, s, c, l) {
  const { float32Array: h, uint16Array: p, uint32Array: d } = rt, y = a * 2;
  if (yt(y, p)) {
    const g = xt(a, d), u = Mt(y, p);
    bi(t, o, r, g, u, s, c, l);
  } else {
    const g = wt(a);
    Ft(g, h, r, c, l) && nr(g, t, o, r, s, c, l);
    const u = vt(a, d);
    Ft(u, h, r, c, l) && nr(u, t, o, r, s, c, l);
  }
}
const Pi = ["x", "y", "z"];
function Ei(a, t, o, r, s, c) {
  rt.setBuffer(a._roots[t]);
  let l = null;
  return Ft(0, rt.float32Array, r, s, c) && (l = er(0, a, o, r, s, c)), rt.clearBuffer(), l;
}
function er(a, t, o, r, s, c) {
  const { float32Array: l, uint16Array: h, uint32Array: p } = rt;
  let d = a * 2;
  if (yt(d, h)) {
    const f = xt(a, p), g = Mt(d, h);
    return Ai(t, o, r, f, g, s, c);
  } else {
    const f = lr(a, p), g = Pi[f], v = r.direction[g] >= 0;
    let I, _;
    v ? (I = wt(a), _ = vt(a, p)) : (I = vt(a, p), _ = wt(a));
    const A = Ft(I, l, r, s, c) ? er(I, t, o, r, s, c) : null;
    if (A) {
      const w = A.point[g];
      if (v ? w <= l[_ + f] : (
        // min bounding data
        w >= l[_ + f + 3]
      ))
        return A;
    }
    const e = Ft(_, l, r, s, c) ? er(_, t, o, r, s, c) : null;
    return A && e ? A.distance <= e.distance ? A : e : A || e || null;
  }
}
const Kn = /* @__PURE__ */ new Gt(), Mn = /* @__PURE__ */ new Pt(), Sn = /* @__PURE__ */ new Pt(), Ln = /* @__PURE__ */ new Dt(), Nr = /* @__PURE__ */ new Tt(), Jn = /* @__PURE__ */ new Tt();
function Ci(a, t, o, r) {
  rt.setBuffer(a._roots[t]);
  const s = rr(0, a, o, r);
  return rt.clearBuffer(), s;
}
function rr(a, t, o, r, s = null) {
  const { float32Array: c, uint16Array: l, uint32Array: h } = rt;
  let p = a * 2;
  if (s === null && (o.boundingBox || o.computeBoundingBox(), Nr.set(o.boundingBox.min, o.boundingBox.max, r), s = Nr), yt(p, l)) {
    const y = t.geometry, f = y.index, g = y.attributes.position, u = o.index, v = o.attributes.position, I = xt(a, h), _ = Mt(p, l);
    if (Ln.copy(r).invert(), o.boundsTree)
      return ft(a, c, Jn), Jn.matrix.copy(Ln), Jn.needsUpdate = !0, o.boundsTree.shapecast({
        intersectsBounds: (A) => Jn.intersectsBox(A),
        intersectsTriangle: (A) => {
          A.a.applyMatrix4(r), A.b.applyMatrix4(r), A.c.applyMatrix4(r), A.needsUpdate = !0;
          for (let i = I * 3, e = (_ + I) * 3; i < e; i += 3)
            if (bt(Sn, i, f, g), Sn.needsUpdate = !0, A.intersectsTriangle(Sn))
              return !0;
          return !1;
        }
      });
    {
      const P = Me(o);
      for (let A = I * 3, i = (_ + I) * 3; A < i; A += 3) {
        bt(Mn, A, f, g), Mn.a.applyMatrix4(Ln), Mn.b.applyMatrix4(Ln), Mn.c.applyMatrix4(Ln), Mn.needsUpdate = !0;
        for (let e = 0, w = P * 3; e < w; e += 3)
          if (bt(Sn, e, u, v), Sn.needsUpdate = !0, Mn.intersectsTriangle(Sn))
            return !0;
      }
    }
  } else {
    const y = wt(a), f = vt(a, h);
    return ft(y, c, Kn), !!(s.intersectsBox(Kn) && rr(y, t, o, r, s) || (ft(f, c, Kn), s.intersectsBox(Kn) && rr(f, t, o, r, s)));
  }
}
const mn = /* @__PURE__ */ new Dt(), Ne = /* @__PURE__ */ new Tt(), Un = /* @__PURE__ */ new Tt(), Di = /* @__PURE__ */ new U(), Ri = /* @__PURE__ */ new U(), Vi = /* @__PURE__ */ new U(), Ni = /* @__PURE__ */ new U();
function Fi(a, t, o, r = {}, s = {}, c = 0, l = 1 / 0) {
  t.boundingBox || t.computeBoundingBox(), Ne.set(t.boundingBox.min, t.boundingBox.max, o), Ne.needsUpdate = !0;
  const h = a.geometry, p = h.attributes.position, d = h.index, y = t.attributes.position, f = t.index, g = Nt.getPrimitive(), u = Nt.getPrimitive();
  let v = Di, I = Ri, _ = null, P = null;
  s && (_ = Vi, P = Ni);
  let A = 1 / 0, i = null, e = null;
  return mn.copy(o).invert(), Un.matrix.copy(mn), a.shapecast(
    {
      boundsTraverseOrder: (w) => Ne.distanceToBox(w),
      intersectsBounds: (w, n, E) => E < A && E < l ? (n && (Un.min.copy(w.min), Un.max.copy(w.max), Un.needsUpdate = !0), !0) : !1,
      intersectsRange: (w, n) => {
        if (t.boundsTree)
          return t.boundsTree.shapecast({
            boundsTraverseOrder: (T) => Un.distanceToBox(T),
            intersectsBounds: (T, x, b) => b < A && b < l,
            intersectsRange: (T, x) => {
              for (let b = T, S = T + x; b < S; b++) {
                bt(u, 3 * b, f, y), u.a.applyMatrix4(o), u.b.applyMatrix4(o), u.c.applyMatrix4(o), u.needsUpdate = !0;
                for (let M = w, B = w + n; M < B; M++) {
                  bt(g, 3 * M, d, p), g.needsUpdate = !0;
                  const C = g.distanceToTriangle(u, v, _);
                  if (C < A && (I.copy(v), P && P.copy(_), A = C, i = M, e = b), C < c)
                    return !0;
                }
              }
            }
          });
        {
          const E = Me(t);
          for (let T = 0, x = E; T < x; T++) {
            bt(u, 3 * T, f, y), u.a.applyMatrix4(o), u.b.applyMatrix4(o), u.c.applyMatrix4(o), u.needsUpdate = !0;
            for (let b = w, S = w + n; b < S; b++) {
              bt(g, 3 * b, d, p), g.needsUpdate = !0;
              const M = g.distanceToTriangle(u, v, _);
              if (M < A && (I.copy(v), P && P.copy(_), A = M, i = b, e = T), M < c)
                return !0;
            }
          }
        }
      }
    }
  ), Nt.releasePrimitive(g), Nt.releasePrimitive(u), A === 1 / 0 ? null : (r.point ? r.point.copy(I) : r.point = I.clone(), r.distance = A, r.faceIndex = i, s && (s.point ? s.point.copy(P) : s.point = P.clone(), s.point.applyMatrix4(mn), I.applyMatrix4(mn), s.distance = I.sub(s.point).length(), s.faceIndex = e), r);
}
function Li(a, t = null) {
  t && Array.isArray(t) && (t = new Set(t));
  const o = a.geometry, r = o.index ? o.index.array : null, s = o.attributes.position;
  let c, l, h, p, d = 0;
  const y = a._roots;
  for (let g = 0, u = y.length; g < u; g++)
    c = y[g], l = new Uint32Array(c), h = new Uint16Array(c), p = new Float32Array(c), f(0, d), d += c.byteLength;
  function f(g, u, v = !1) {
    const I = g * 2;
    if (yt(I, h)) {
      const _ = xt(g, l), P = Mt(I, h);
      let A = 1 / 0, i = 1 / 0, e = 1 / 0, w = -1 / 0, n = -1 / 0, E = -1 / 0;
      for (let T = _, x = _ + P; T < x; T++) {
        const b = 3 * a.resolveTriangleIndex(T);
        for (let S = 0; S < 3; S++) {
          let M = b + S;
          M = r ? r[M] : M;
          const B = s.getX(M), C = s.getY(M), D = s.getZ(M);
          B < A && (A = B), B > w && (w = B), C < i && (i = C), C > n && (n = C), D < e && (e = D), D > E && (E = D);
        }
      }
      return p[g + 0] !== A || p[g + 1] !== i || p[g + 2] !== e || p[g + 3] !== w || p[g + 4] !== n || p[g + 5] !== E ? (p[g + 0] = A, p[g + 1] = i, p[g + 2] = e, p[g + 3] = w, p[g + 4] = n, p[g + 5] = E, !0) : !1;
    } else {
      const _ = wt(g), P = vt(g, l);
      let A = v, i = !1, e = !1;
      if (t) {
        if (!A) {
          const b = _ / dt + u / Ct, S = P / dt + u / Ct;
          i = t.has(b), e = t.has(S), A = !i && !e;
        }
      } else
        i = !0, e = !0;
      const w = A || i, n = A || e;
      let E = !1;
      w && (E = f(_, u, A));
      let T = !1;
      n && (T = f(P, u, A));
      const x = E || T;
      if (x)
        for (let b = 0; b < 3; b++) {
          const S = _ + b, M = P + b, B = p[S], C = p[S + 3], D = p[M], N = p[M + 3];
          p[g + b] = B < D ? B : D, p[g + b + 3] = C > N ? C : N;
        }
      return x;
    }
  }
}
function Ui(a, t, o, r, s, c, l) {
  rt.setBuffer(a._roots[t]), Ft(0, rt.float32Array, r, c, l) && or(0, a, o, r, s, c, l), rt.clearBuffer();
}
function or(a, t, o, r, s, c, l) {
  const { float32Array: h, uint16Array: p, uint32Array: d } = rt, y = a * 2;
  if (yt(y, p)) {
    const g = xt(a, d), u = Mt(y, p);
    Ti(t, o, r, g, u, s, c, l);
  } else {
    const g = wt(a);
    Ft(g, h, r, c, l) && or(g, t, o, r, s, c, l);
    const u = vt(a, d);
    Ft(u, h, r, c, l) && or(u, t, o, r, s, c, l);
  }
}
const zi = ["x", "y", "z"];
function Oi(a, t, o, r, s, c) {
  rt.setBuffer(a._roots[t]);
  let l = null;
  return Ft(0, rt.float32Array, r, s, c) && (l = ir(0, a, o, r, s, c)), rt.clearBuffer(), l;
}
function ir(a, t, o, r, s, c) {
  const { float32Array: l, uint16Array: h, uint32Array: p } = rt;
  let d = a * 2;
  if (yt(d, h)) {
    const f = xt(a, p), g = Mt(d, h);
    return _i(t, o, r, f, g, s, c);
  } else {
    const f = lr(a, p), g = zi[f], v = r.direction[g] >= 0;
    let I, _;
    v ? (I = wt(a), _ = vt(a, p)) : (I = vt(a, p), _ = wt(a));
    const A = Ft(I, l, r, s, c) ? ir(I, t, o, r, s, c) : null;
    if (A) {
      const w = A.point[g];
      if (v ? w <= l[_ + f] : (
        // min bounding data
        w >= l[_ + f + 3]
      ))
        return A;
    }
    const e = Ft(_, l, r, s, c) ? ir(_, t, o, r, s, c) : null;
    return A && e ? A.distance <= e.distance ? A : e : A || e || null;
  }
}
const te = /* @__PURE__ */ new Gt(), Tn = /* @__PURE__ */ new Pt(), _n = /* @__PURE__ */ new Pt(), zn = /* @__PURE__ */ new Dt(), Fr = /* @__PURE__ */ new Tt(), ne = /* @__PURE__ */ new Tt();
function ki(a, t, o, r) {
  rt.setBuffer(a._roots[t]);
  const s = sr(0, a, o, r);
  return rt.clearBuffer(), s;
}
function sr(a, t, o, r, s = null) {
  const { float32Array: c, uint16Array: l, uint32Array: h } = rt;
  let p = a * 2;
  if (s === null && (o.boundingBox || o.computeBoundingBox(), Fr.set(o.boundingBox.min, o.boundingBox.max, r), s = Fr), yt(p, l)) {
    const y = t.geometry, f = y.index, g = y.attributes.position, u = o.index, v = o.attributes.position, I = xt(a, h), _ = Mt(p, l);
    if (zn.copy(r).invert(), o.boundsTree)
      return ft(a, c, ne), ne.matrix.copy(zn), ne.needsUpdate = !0, o.boundsTree.shapecast({
        intersectsBounds: (A) => ne.intersectsBox(A),
        intersectsTriangle: (A) => {
          A.a.applyMatrix4(r), A.b.applyMatrix4(r), A.c.applyMatrix4(r), A.needsUpdate = !0;
          for (let i = I, e = _ + I; i < e; i++)
            if (bt(_n, 3 * t.resolveTriangleIndex(i), f, g), _n.needsUpdate = !0, A.intersectsTriangle(_n))
              return !0;
          return !1;
        }
      });
    {
      const P = Me(o);
      for (let A = I, i = _ + I; A < i; A++) {
        const e = t.resolveTriangleIndex(A);
        bt(Tn, 3 * e, f, g), Tn.a.applyMatrix4(zn), Tn.b.applyMatrix4(zn), Tn.c.applyMatrix4(zn), Tn.needsUpdate = !0;
        for (let w = 0, n = P * 3; w < n; w += 3)
          if (bt(_n, w, u, v), _n.needsUpdate = !0, Tn.intersectsTriangle(_n))
            return !0;
      }
    }
  } else {
    const y = wt(a), f = vt(a, h);
    return ft(y, c, te), !!(s.intersectsBox(te) && sr(y, t, o, r, s) || (ft(f, c, te), s.intersectsBox(te) && sr(f, t, o, r, s)));
  }
}
const ee = /* @__PURE__ */ new Dt(), Fe = /* @__PURE__ */ new Tt(), On = /* @__PURE__ */ new Tt(), $i = /* @__PURE__ */ new U(), Hi = /* @__PURE__ */ new U(), qi = /* @__PURE__ */ new U(), Gi = /* @__PURE__ */ new U();
function Xi(a, t, o, r = {}, s = {}, c = 0, l = 1 / 0) {
  t.boundingBox || t.computeBoundingBox(), Fe.set(t.boundingBox.min, t.boundingBox.max, o), Fe.needsUpdate = !0;
  const h = a.geometry, p = h.attributes.position, d = h.index, y = t.attributes.position, f = t.index, g = Nt.getPrimitive(), u = Nt.getPrimitive();
  let v = $i, I = Hi, _ = null, P = null;
  s && (_ = qi, P = Gi);
  let A = 1 / 0, i = null, e = null;
  return ee.copy(o).invert(), On.matrix.copy(ee), a.shapecast(
    {
      boundsTraverseOrder: (w) => Fe.distanceToBox(w),
      intersectsBounds: (w, n, E) => E < A && E < l ? (n && (On.min.copy(w.min), On.max.copy(w.max), On.needsUpdate = !0), !0) : !1,
      intersectsRange: (w, n) => {
        if (t.boundsTree) {
          const E = t.boundsTree;
          return E.shapecast({
            boundsTraverseOrder: (T) => On.distanceToBox(T),
            intersectsBounds: (T, x, b) => b < A && b < l,
            intersectsRange: (T, x) => {
              for (let b = T, S = T + x; b < S; b++) {
                const M = E.resolveTriangleIndex(b);
                bt(u, 3 * M, f, y), u.a.applyMatrix4(o), u.b.applyMatrix4(o), u.c.applyMatrix4(o), u.needsUpdate = !0;
                for (let B = w, C = w + n; B < C; B++) {
                  const D = a.resolveTriangleIndex(B);
                  bt(g, 3 * D, d, p), g.needsUpdate = !0;
                  const N = g.distanceToTriangle(u, v, _);
                  if (N < A && (I.copy(v), P && P.copy(_), A = N, i = B, e = b), N < c)
                    return !0;
                }
              }
            }
          });
        } else {
          const E = Me(t);
          for (let T = 0, x = E; T < x; T++) {
            bt(u, 3 * T, f, y), u.a.applyMatrix4(o), u.b.applyMatrix4(o), u.c.applyMatrix4(o), u.needsUpdate = !0;
            for (let b = w, S = w + n; b < S; b++) {
              const M = a.resolveTriangleIndex(b);
              bt(g, 3 * M, d, p), g.needsUpdate = !0;
              const B = g.distanceToTriangle(u, v, _);
              if (B < A && (I.copy(v), P && P.copy(_), A = B, i = b, e = T), B < c)
                return !0;
            }
          }
        }
      }
    }
  ), Nt.releasePrimitive(g), Nt.releasePrimitive(u), A === 1 / 0 ? null : (r.point ? r.point.copy(I) : r.point = I.clone(), r.distance = A, r.faceIndex = i, s && (s.point ? s.point.copy(P) : s.point = P.clone(), s.point.applyMatrix4(ee), I.applyMatrix4(ee), s.distance = I.sub(s.point).length(), s.faceIndex = e), r);
}
function Lr(a, t, o) {
  return a === null ? null : (a.point.applyMatrix4(t.matrixWorld), a.distance = a.point.distanceTo(o.ray.origin), a.object = t, a);
}
const re = /* @__PURE__ */ new Tt(), oe = /* @__PURE__ */ new ar(), Ur = /* @__PURE__ */ new U(), zr = /* @__PURE__ */ new Dt(), Or = /* @__PURE__ */ new U(), Le = ["getX", "getY", "getZ"];
class ve extends fi {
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
  static serialize(t, o = {}) {
    o = {
      cloneBuffers: !0,
      ...o
    };
    const r = t.geometry, s = t._roots, c = t._indirectBuffer, l = r.getIndex(), h = {
      version: 1,
      roots: null,
      index: null,
      indirectBuffer: null
    };
    return o.cloneBuffers ? (h.roots = s.map((p) => p.slice()), h.index = l ? l.array.slice() : null, h.indirectBuffer = c ? c.slice() : null) : (h.roots = s, h.index = l ? l.array : null, h.indirectBuffer = c), h;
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
  static deserialize(t, o, r = {}) {
    r = {
      setIndex: !0,
      indirect: !!t.indirectBuffer,
      ...r
    };
    const { index: s, roots: c, indirectBuffer: l } = t;
    t.version || (console.warn(
      "MeshBVH.deserialize: Serialization format has been changed and will be fixed up. It is recommended to regenerate any stored serialized data."
    ), p(c));
    const h = new ve(o, { ...r, [cr]: !0 });
    if (h._roots = c, h._indirectBuffer = l || null, r.setIndex) {
      const d = o.getIndex();
      if (d === null) {
        const y = new de(t.index, 1, !1);
        o.setIndex(y);
      } else d.array !== s && (d.array.set(s), d.needsUpdate = !0);
    }
    return h;
    function p(d) {
      for (let y = 0; y < d.length; y++) {
        const f = d[y], g = new Uint32Array(f), u = new Uint16Array(f);
        for (let v = 0, I = f.byteLength / Ct; v < I; v++) {
          const _ = dt * v, P = 2 * _;
          yt(P, u) || (g[_ + 6] = g[_ + 6] / dt - v);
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
  shiftTriangleOffsets(t) {
    return super.shiftPrimitiveOffsets(t);
  }
  // write primitive bounds to the buffer - used only for validateBounds at the moment
  writePrimitiveBounds(t, o, r) {
    const s = this.geometry, c = this._indirectBuffer, l = s.attributes.position, h = s.index ? s.index.array : null, d = (c ? c[t] : t) * 3;
    let y = d + 0, f = d + 1, g = d + 2;
    h && (y = h[y], f = h[f], g = h[g]);
    for (let u = 0; u < 3; u++) {
      const v = l[Le[u]](y), I = l[Le[u]](f), _ = l[Le[u]](g);
      let P = v;
      I < P && (P = I), _ < P && (P = _);
      let A = v;
      I > A && (A = I), _ > A && (A = _), o[r + u] = P, o[r + u + 3] = A;
    }
    return o;
  }
  // precomputes the bounding box for each triangle; required for quickly calculating tree splits.
  // result is an array of size count * 6 where triangle i maps to a
  // [x_center, x_delta, y_center, y_delta, z_center, z_delta] tuple starting at index (i - offset) * 6,
  // representing the center and half-extent in each dimension of triangle i
  computePrimitiveBounds(t, o, r) {
    const s = this.geometry, c = this._indirectBuffer, l = s.attributes.position, h = s.index ? s.index.array : null, p = l.normalized;
    if (t < 0 || o + t - r.offset > r.length / 6)
      throw new Error("MeshBVH: compute triangle bounds range is invalid.");
    const d = l.array, y = l.offset || 0;
    let f = 3;
    l.isInterleavedBufferAttribute && (f = l.data.stride);
    const g = ["getX", "getY", "getZ"], u = r.offset;
    for (let v = t, I = t + o; v < I; v++) {
      const P = (c ? c[v] : v) * 3, A = (v - u) * 6;
      let i = P + 0, e = P + 1, w = P + 2;
      h && (i = h[i], e = h[e], w = h[w]), p || (i = i * f + y, e = e * f + y, w = w * f + y);
      for (let n = 0; n < 3; n++) {
        let E, T, x;
        p ? (E = l[g[n]](i), T = l[g[n]](e), x = l[g[n]](w)) : (E = d[i + n], T = d[e + n], x = d[w + n]);
        let b = E;
        T < b && (b = T), x < b && (b = x);
        let S = E;
        T > S && (S = T), x > S && (S = x);
        const M = (S - b) / 2, B = n * 2;
        r[A + B + 0] = b + M, r[A + B + 1] = M + (Math.abs(b) + M) * fe;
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
  raycastObject3D(t, o, r = []) {
    const { material: s } = t;
    if (s === void 0)
      return;
    zr.copy(t.matrixWorld).invert(), oe.copy(o.ray).applyMatrix4(zr), Or.setFromMatrixScale(t.matrixWorld), Ur.copy(oe.direction).multiply(Or);
    const c = Ur.length(), l = o.near / c, h = o.far / c;
    if (o.firstHitOnly === !0) {
      let p = this.raycastFirst(oe, s, l, h);
      p = Lr(p, t, o), p && r.push(p);
    } else {
      const p = this.raycast(oe, s, l, h);
      for (let d = 0, y = p.length; d < y; d++) {
        const f = Lr(p[d], t, o);
        f && r.push(f);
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
  refit(t = null) {
    return (this.indirect ? Li : Si)(this, t);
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
  raycast(t, o = xr, r = 0, s = 1 / 0) {
    const c = this._roots, l = [], h = this.indirect ? Ui : Bi;
    for (let p = 0, d = c.length; p < d; p++)
      h(this, p, o, t, l, r, s);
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
  raycastFirst(t, o = xr, r = 0, s = 1 / 0) {
    const c = this._roots;
    let l = null;
    const h = this.indirect ? Oi : Ei;
    for (let p = 0, d = c.length; p < d; p++) {
      const y = h(this, p, o, t, r, s);
      y != null && (l == null || y.distance < l.distance) && (l = y);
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
  intersectsGeometry(t, o) {
    let r = !1;
    const s = this._roots, c = this.indirect ? ki : Ci;
    for (let l = 0, h = s.length; l < h && (r = c(this, l, t, o), !r); l++)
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
  shapecast(t) {
    const o = Nt.getPrimitive(), r = super.shapecast(
      {
        ...t,
        intersectsPrimitive: t.intersectsTriangle,
        scratchPrimitive: o,
        // TODO: is the performance significant enough for the added complexity here?
        // can we just use one function?
        iterate: this.indirect ? Ii : Mi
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
  bvhcast(t, o, r) {
    let {
      intersectsRanges: s,
      intersectsTriangles: c
    } = r;
    const l = Nt.getPrimitive(), h = this.geometry.index, p = this.geometry.attributes.position, d = Nt.getPrimitive(), y = t.geometry.index, f = t.geometry.attributes.position;
    if (c) {
      if (!(t instanceof ve))
        throw new Error('MeshBVH: "intersectsTriangles" callback can only be used with another MeshBVH.');
      const g = (u, v, I, _, P, A, i, e) => {
        for (let w = I, n = I + _; w < n; w++) {
          const E = t.resolveTriangleIndex(w);
          bt(d, E * 3, y, f), d.a.applyMatrix4(o), d.b.applyMatrix4(o), d.c.applyMatrix4(o), d.needsUpdate = !0;
          for (let T = u, x = u + v; T < x; T++) {
            const b = this.resolveTriangleIndex(T);
            if (bt(l, b * 3, h, p), l.needsUpdate = !0, c(l, d, b, E, P, A, i, e))
              return !0;
          }
        }
        return !1;
      };
      if (s) {
        const u = s;
        s = function(v, I, _, P, A, i, e, w) {
          return u(v, I, _, P, A, i, e, w) ? !0 : g(v, I, _, P, A, i, e, w);
        };
      } else
        s = g;
    }
    return super.bvhcast(t, o, { intersectsRanges: s });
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
  intersectsBox(t, o) {
    return re.set(t.min, t.max, o), re.needsUpdate = !0, this.shapecast(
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
  intersectsSphere(t) {
    return this.shapecast(
      {
        intersectsBounds: (o) => t.intersectsBox(o),
        intersectsTriangle: (o) => o.intersectsSphere(t)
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
  closestPointToGeometry(t, o, r = {}, s = {}, c = 0, l = 1 / 0) {
    return (this.indirect ? Xi : Fi)(
      this,
      t,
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
  closestPointToPoint(t, o = {}, r = 0, s = 1 / 0) {
    return wi(
      this,
      t,
      o,
      r,
      s
    );
  }
}
const _o = 1e-6, Wi = _o * 0.5, Io = Math.pow(10, -Math.log10(_o)), Yi = Wi * Io;
function qt(a) {
  return ~~(a * Io + Yi);
}
function Zi(a) {
  return `${qt(a.x)},${qt(a.y)}`;
}
function kr(a) {
  return `${qt(a.x)},${qt(a.y)},${qt(a.z)}`;
}
function ji(a) {
  return `${qt(a.x)},${qt(a.y)},${qt(a.z)},${qt(a.w)}`;
}
function Qi(a, t, o) {
  o.direction.subVectors(t, a).normalize();
  const r = a.dot(o.direction);
  return o.origin.copy(a).addScaledVector(o.direction, -r), o;
}
function Bo() {
  return typeof SharedArrayBuffer < "u";
}
function Ki(a) {
  if (a.buffer instanceof SharedArrayBuffer)
    return a;
  const t = a.constructor, o = a.buffer, r = new SharedArrayBuffer(o.byteLength), s = new Uint8Array(o);
  return new Uint8Array(r).set(s, 0), new t(r);
}
function Ji(a) {
  return a.index ? a.index.count : a.attributes.position.count;
}
function yr(a) {
  return Ji(a) / 3;
}
const mi = 1e-8, ts = new U();
function ns(a) {
  return ~~(a / 3);
}
function es(a) {
  return a % 3;
}
function $r(a, t) {
  return a.start - t.start;
}
function Hr(a, t) {
  return ts.subVectors(t, a.origin).dot(a.direction);
}
function rs(a, t, o, r = mi) {
  a.sort($r), t.sort($r);
  for (let h = 0; h < a.length; h++) {
    const p = a[h];
    for (let d = 0; d < t.length; d++) {
      const y = t[d];
      if (!(y.start > p.end)) {
        if (p.end < y.start || y.end < p.start)
          continue;
        if (p.start <= y.start && p.end >= y.end)
          c(y.end, p.end) || a.splice(h + 1, 0, {
            start: y.end,
            end: p.end,
            index: p.index
          }), p.end = y.start, y.start = 0, y.end = 0;
        else if (p.start >= y.start && p.end <= y.end)
          c(p.end, y.end) || t.splice(d + 1, 0, {
            start: p.end,
            end: y.end,
            index: y.index
          }), y.end = p.start, p.start = 0, p.end = 0;
        else if (p.start <= y.start && p.end <= y.end) {
          const f = p.end;
          p.end = y.start, y.start = f;
        } else if (p.start >= y.start && p.end >= y.end) {
          const f = y.end;
          y.end = p.start, p.start = f;
        } else
          throw new Error();
      }
      if (o.has(p.index) || o.set(p.index, []), o.has(y.index) || o.set(y.index, []), o.get(p.index).push(y.index), o.get(y.index).push(p.index), l(y) && (t.splice(d, 1), d--), l(p)) {
        a.splice(h, 1), h--;
        break;
      }
    }
  }
  s(a), s(t);
  function s(h) {
    for (let p = 0; p < h.length; p++)
      l(h[p]) && (h.splice(p, 1), p--);
  }
  function c(h, p) {
    return Math.abs(p - h) < r;
  }
  function l(h) {
    return Math.abs(h.end - h.start) < r;
  }
}
const qr = 1e-5, Gr = 1e-4;
class os {
  constructor() {
    this._rays = [];
  }
  addRay(t) {
    this._rays.push(t);
  }
  findClosestRay(t) {
    const o = this._rays, r = t.clone();
    r.direction.multiplyScalar(-1);
    let s = 1 / 0, c = null;
    for (let p = 0, d = o.length; p < d; p++) {
      const y = o[p];
      if (l(y, t) && l(y, r))
        continue;
      const f = h(y, t), g = h(y, r), u = Math.min(f, g);
      u < s && (s = u, c = y);
    }
    return c;
    function l(p, d) {
      const y = p.origin.distanceTo(d.origin) > qr;
      return p.direction.angleTo(d.direction) > Gr || y;
    }
    function h(p, d) {
      const y = p.origin.distanceTo(d.origin), f = p.direction.angleTo(d.direction);
      return y / qr + f / Gr;
    }
  }
}
const Ue = new U(), ze = new U(), ie = new ar();
function is(a, t, o) {
  const r = a.attributes, s = a.index, c = r.position, l = /* @__PURE__ */ new Map(), h = /* @__PURE__ */ new Map(), p = Array.from(t), d = new os();
  for (let y = 0, f = p.length; y < f; y++) {
    const g = p[y], u = ns(g), v = es(g);
    let I = 3 * u + v, _ = 3 * u + (v + 1) % 3;
    s && (I = s.getX(I), _ = s.getX(_)), Ue.fromBufferAttribute(c, I), ze.fromBufferAttribute(c, _), Qi(Ue, ze, ie);
    let P, A = d.findClosestRay(ie);
    A === null && (A = ie.clone(), d.addRay(A)), h.has(A) || h.set(A, {
      forward: [],
      reverse: [],
      ray: A
    }), P = h.get(A);
    let i = Hr(A, Ue), e = Hr(A, ze);
    i > e && ([i, e] = [e, i]), ie.direction.dot(A.direction) < 0 ? P.reverse.push({ start: i, end: e, index: g }) : P.forward.push({ start: i, end: e, index: g });
  }
  return h.forEach(({ forward: y, reverse: f }, g) => {
    rs(y, f, l, o), y.length === 0 && f.length === 0 && h.delete(g);
  }), {
    disjointConnectivityMap: l,
    fragmentMap: h
  };
}
const ss = new Qt(), Oe = new U(), as = new qn(), ke = ["", "", ""];
class cs {
  constructor() {
    this.data = null, this.disjointConnections = null, this.unmatchedDisjointEdges = null, this.unmatchedEdges = -1, this.matchedEdges = -1, this.useDrawRange = !0, this.useAllAttributes = !1, this.matchDisjointEdges = !1, this.degenerateEpsilon = 1e-8;
  }
  getSiblingTriangleIndex(t, o) {
    const r = this.data[t * 3 + o];
    return r === -1 ? -1 : ~~(r / 3);
  }
  getSiblingEdgeIndex(t, o) {
    const r = this.data[t * 3 + o];
    return r === -1 ? -1 : r % 3;
  }
  getDisjointSiblingTriangleIndices(t, o) {
    const r = t * 3 + o, s = this.disjointConnections.get(r);
    return s ? s.map((c) => ~~(c / 3)) : [];
  }
  getDisjointSiblingEdgeIndices(t, o) {
    const r = t * 3 + o, s = this.disjointConnections.get(r);
    return s ? s.map((c) => c % 3) : [];
  }
  isFullyConnected() {
    return this.unmatchedEdges === 0;
  }
  updateFrom(t) {
    const { useAllAttributes: o, useDrawRange: r, matchDisjointEdges: s, degenerateEpsilon: c } = this, l = o ? i : A, h = /* @__PURE__ */ new Map(), { attributes: p } = t, d = o ? Object.keys(p) : null, y = t.index, f = p.position;
    let g = yr(t);
    const u = g;
    let v = 0;
    r && (v = t.drawRange.start, t.drawRange.count !== 1 / 0 && (g = ~~(t.drawRange.count / 3)));
    let I = this.data;
    (!I || I.length < 3 * u) && (I = new Int32Array(3 * u)), I.fill(-1);
    let _ = 0, P = /* @__PURE__ */ new Set();
    for (let e = v, w = g * 3 + v; e < w; e += 3) {
      const n = e;
      for (let E = 0; E < 3; E++) {
        let T = n + E;
        y && (T = y.getX(T)), ke[E] = l(T);
      }
      for (let E = 0; E < 3; E++) {
        const T = (E + 1) % 3, x = ke[E], b = ke[T], S = `${b}_${x}`;
        if (h.has(S)) {
          const M = n + E, B = h.get(S);
          I[M] = B, I[B] = M, h.delete(S), _ += 2, P.delete(B);
        } else {
          const M = `${x}_${b}`, B = n + E;
          h.set(M, B), P.add(B);
        }
      }
    }
    if (s) {
      const {
        fragmentMap: e,
        disjointConnectivityMap: w
      } = is(t, P, c);
      P.clear(), e.forEach(({ forward: n, reverse: E }) => {
        n.forEach(({ index: T }) => P.add(T)), E.forEach(({ index: T }) => P.add(T));
      }), this.unmatchedDisjointEdges = e, this.disjointConnections = w, _ = g * 3 - P.size;
    }
    this.matchedEdges = _, this.unmatchedEdges = P.size, this.data = I;
    function A(e) {
      return Oe.fromBufferAttribute(f, e), kr(Oe);
    }
    function i(e) {
      let w = "";
      for (let n = 0, E = d.length; n < E; n++) {
        const T = p[d[n]];
        let x;
        switch (T.itemSize) {
          case 1:
            x = qt(T.getX(e));
            break;
          case 2:
            x = Zi(ss.fromBufferAttribute(T, e));
            break;
          case 3:
            x = kr(Oe.fromBufferAttribute(T, e));
            break;
          case 4:
            x = ji(as.fromBufferAttribute(T, e));
            break;
        }
        w !== "" && (w += "|"), w += x;
      }
      return w;
    }
  }
}
class xe extends $o {
  constructor(...t) {
    super(...t), this.isBrush = !0, this._previousMatrix = new Dt(), this._previousMatrix.elements.fill(0), this._halfEdges = null, this._boundsTree = null, this._groupIndices = null, this._hash = null;
  }
  markUpdated() {
    this._previousMatrix.copy(this.matrix);
  }
  isDirty() {
    const { matrix: t, _previousMatrix: o } = this, r = t.elements, s = o.elements;
    for (let c = 0; c < 16; c++)
      if (r[c] !== s[c])
        return !0;
    return !1;
  }
  prepareGeometry() {
    const t = this.geometry, o = t.attributes, r = Bo(), s = t.index, c = t.attributes.position, l = s ? `${s.uuid}_${s.count}_${s.version}` : "-1_-1_-1", h = `${c.uuid}_${c.count}_${c.version}`, p = `${t.uuid}_${l}_${h}`;
    if (this._hash === p)
      return;
    if (this._hash = p, r)
      for (const g in o) {
        const u = o[g];
        if (u.isInterleavedBufferAttribute)
          throw new Error("Brush: InterleavedBufferAttributes are not supported.");
        u.array = Ki(u.array);
      }
    t.boundsTree = new ve(t, { targetLeafSize: 3, indirect: !0, useSharedArrayBuffer: r }), t.halfEdges || (t.halfEdges = new cs()), t.halfEdges.updateFrom(t);
    const d = yr(t);
    (!t.groupIndices || t.groupIndices.length !== d) && (t.groupIndices = new Uint16Array(d));
    const y = t.groupIndices, f = t.groups;
    for (let g = 0, u = f.length; g < u; g++) {
      const { start: v, count: I } = f[g];
      for (let _ = v / 3, P = (v + I) / 3; _ < P; _++)
        y[_] = g;
    }
  }
  disposeCacheData() {
    const { geometry: t } = this;
    t.halfEdges = null, t.boundsTree = null, t.groupIndices = null;
  }
}
var ls = Object.getOwnPropertyNames, Rt = (a, t) => function() {
  return t || (0, a[ls(a)[0]])((t = { exports: {} }).exports, t), t.exports;
}, Te = Rt({
  "node_modules/binary-search-bounds/search-bounds.js"(a, t) {
    function o(p, d, y, f, g) {
      for (var u = g + 1; f <= g; ) {
        var v = f + g >>> 1, I = p[v], _ = y !== void 0 ? y(I, d) : I - d;
        _ >= 0 ? (u = v, g = v - 1) : f = v + 1;
      }
      return u;
    }
    function r(p, d, y, f, g) {
      for (var u = g + 1; f <= g; ) {
        var v = f + g >>> 1, I = p[v], _ = y !== void 0 ? y(I, d) : I - d;
        _ > 0 ? (u = v, g = v - 1) : f = v + 1;
      }
      return u;
    }
    function s(p, d, y, f, g) {
      for (var u = f - 1; f <= g; ) {
        var v = f + g >>> 1, I = p[v], _ = y !== void 0 ? y(I, d) : I - d;
        _ < 0 ? (u = v, f = v + 1) : g = v - 1;
      }
      return u;
    }
    function c(p, d, y, f, g) {
      for (var u = f - 1; f <= g; ) {
        var v = f + g >>> 1, I = p[v], _ = y !== void 0 ? y(I, d) : I - d;
        _ <= 0 ? (u = v, f = v + 1) : g = v - 1;
      }
      return u;
    }
    function l(p, d, y, f, g) {
      for (; f <= g; ) {
        var u = f + g >>> 1, v = p[u], I = y !== void 0 ? y(v, d) : v - d;
        if (I === 0)
          return u;
        I <= 0 ? f = u + 1 : g = u - 1;
      }
      return -1;
    }
    function h(p, d, y, f, g, u) {
      return typeof y == "function" ? u(p, d, y, f === void 0 ? 0 : f | 0, g === void 0 ? p.length - 1 : g | 0) : u(p, d, void 0, y === void 0 ? 0 : y | 0, f === void 0 ? p.length - 1 : f | 0);
    }
    t.exports = {
      ge: function(p, d, y, f, g) {
        return h(p, d, y, f, g, o);
      },
      gt: function(p, d, y, f, g) {
        return h(p, d, y, f, g, r);
      },
      lt: function(p, d, y, f, g) {
        return h(p, d, y, f, g, s);
      },
      le: function(p, d, y, f, g) {
        return h(p, d, y, f, g, c);
      },
      eq: function(p, d, y, f, g) {
        return h(p, d, y, f, g, l);
      }
    };
  }
}), gr = Rt({
  "node_modules/two-product/two-product.js"(a, t) {
    t.exports = r;
    var o = +(Math.pow(2, 27) + 1);
    function r(s, c, l) {
      var h = s * c, p = o * s, d = p - s, y = p - d, f = s - y, g = o * c, u = g - c, v = g - u, I = c - v, _ = h - y * v, P = _ - f * v, A = P - y * I, i = f * I - A;
      return l ? (l[0] = i, l[1] = h, l) : [i, h];
    }
  }
}), Po = Rt({
  "node_modules/robust-sum/robust-sum.js"(a, t) {
    t.exports = r;
    function o(s, c) {
      var l = s + c, h = l - s, p = l - h, d = c - h, y = s - p, f = y + d;
      return f ? [f, l] : [l];
    }
    function r(s, c) {
      var l = s.length | 0, h = c.length | 0;
      if (l === 1 && h === 1)
        return o(s[0], c[0]);
      var p = l + h, d = new Array(p), y = 0, f = 0, g = 0, u = Math.abs, v = s[f], I = u(v), _ = c[g], P = u(_), A, i;
      I < P ? (i = v, f += 1, f < l && (v = s[f], I = u(v))) : (i = _, g += 1, g < h && (_ = c[g], P = u(_))), f < l && I < P || g >= h ? (A = v, f += 1, f < l && (v = s[f], I = u(v))) : (A = _, g += 1, g < h && (_ = c[g], P = u(_)));
      for (var e = A + i, w = e - A, n = i - w, E = n, T = e, x, b, S, M, B; f < l && g < h; )
        I < P ? (A = v, f += 1, f < l && (v = s[f], I = u(v))) : (A = _, g += 1, g < h && (_ = c[g], P = u(_))), i = E, e = A + i, w = e - A, n = i - w, n && (d[y++] = n), x = T + e, b = x - T, S = x - b, M = e - b, B = T - S, E = B + M, T = x;
      for (; f < l; )
        A = v, i = E, e = A + i, w = e - A, n = i - w, n && (d[y++] = n), x = T + e, b = x - T, S = x - b, M = e - b, B = T - S, E = B + M, T = x, f += 1, f < l && (v = s[f]);
      for (; g < h; )
        A = _, i = E, e = A + i, w = e - A, n = i - w, n && (d[y++] = n), x = T + e, b = x - T, S = x - b, M = e - b, B = T - S, E = B + M, T = x, g += 1, g < h && (_ = c[g]);
      return E && (d[y++] = E), T && (d[y++] = T), y || (d[y++] = 0), d.length = y, d;
    }
  }
}), us = Rt({
  "node_modules/two-sum/two-sum.js"(a, t) {
    t.exports = o;
    function o(r, s, c) {
      var l = r + s, h = l - r, p = l - h, d = s - h, y = r - p;
      return c ? (c[0] = y + d, c[1] = l, c) : [y + d, l];
    }
  }
}), Eo = Rt({
  "node_modules/robust-scale/robust-scale.js"(a, t) {
    var o = gr(), r = us();
    t.exports = s;
    function s(c, l) {
      var h = c.length;
      if (h === 1) {
        var p = o(c[0], l);
        return p[0] ? p : [p[1]];
      }
      var d = new Array(2 * h), y = [0.1, 0.1], f = [0.1, 0.1], g = 0;
      o(c[0], l, y), y[0] && (d[g++] = y[0]);
      for (var u = 1; u < h; ++u) {
        o(c[u], l, f);
        var v = y[1];
        r(v, f[0], y), y[0] && (d[g++] = y[0]);
        var I = f[1], _ = y[1], P = I + _, A = P - I, i = _ - A;
        y[1] = P, i && (d[g++] = i);
      }
      return y[1] && (d[g++] = y[1]), g === 0 && (d[g++] = 0), d.length = g, d;
    }
  }
}), Co = Rt({
  "node_modules/robust-subtract/robust-diff.js"(a, t) {
    t.exports = r;
    function o(s, c) {
      var l = s + c, h = l - s, p = l - h, d = c - h, y = s - p, f = y + d;
      return f ? [f, l] : [l];
    }
    function r(s, c) {
      var l = s.length | 0, h = c.length | 0;
      if (l === 1 && h === 1)
        return o(s[0], -c[0]);
      var p = l + h, d = new Array(p), y = 0, f = 0, g = 0, u = Math.abs, v = s[f], I = u(v), _ = -c[g], P = u(_), A, i;
      I < P ? (i = v, f += 1, f < l && (v = s[f], I = u(v))) : (i = _, g += 1, g < h && (_ = -c[g], P = u(_))), f < l && I < P || g >= h ? (A = v, f += 1, f < l && (v = s[f], I = u(v))) : (A = _, g += 1, g < h && (_ = -c[g], P = u(_)));
      for (var e = A + i, w = e - A, n = i - w, E = n, T = e, x, b, S, M, B; f < l && g < h; )
        I < P ? (A = v, f += 1, f < l && (v = s[f], I = u(v))) : (A = _, g += 1, g < h && (_ = -c[g], P = u(_))), i = E, e = A + i, w = e - A, n = i - w, n && (d[y++] = n), x = T + e, b = x - T, S = x - b, M = e - b, B = T - S, E = B + M, T = x;
      for (; f < l; )
        A = v, i = E, e = A + i, w = e - A, n = i - w, n && (d[y++] = n), x = T + e, b = x - T, S = x - b, M = e - b, B = T - S, E = B + M, T = x, f += 1, f < l && (v = s[f]);
      for (; g < h; )
        A = _, i = E, e = A + i, w = e - A, n = i - w, n && (d[y++] = n), x = T + e, b = x - T, S = x - b, M = e - b, B = T - S, E = B + M, T = x, g += 1, g < h && (_ = -c[g]);
      return E && (d[y++] = E), T && (d[y++] = T), y || (d[y++] = 0), d.length = y, d;
    }
  }
}), hs = Rt({
  "node_modules/robust-orientation/orientation.js"(a, t) {
    var o = gr(), r = Po(), s = Eo(), c = Co(), l = 5, h = 11102230246251565e-32, p = (3 + 16 * h) * h, d = (7 + 56 * h) * h;
    function y(e, w, n, E) {
      return function(x, b, S) {
        var M = e(e(w(b[1], S[0]), w(-S[1], b[0])), e(w(x[1], b[0]), w(-b[1], x[0]))), B = e(w(x[1], S[0]), w(-S[1], x[0])), C = E(M, B);
        return C[C.length - 1];
      };
    }
    function f(e, w, n, E) {
      return function(x, b, S, M) {
        var B = e(e(n(e(w(S[1], M[0]), w(-M[1], S[0])), b[2]), e(n(e(w(b[1], M[0]), w(-M[1], b[0])), -S[2]), n(e(w(b[1], S[0]), w(-S[1], b[0])), M[2]))), e(n(e(w(b[1], M[0]), w(-M[1], b[0])), x[2]), e(n(e(w(x[1], M[0]), w(-M[1], x[0])), -b[2]), n(e(w(x[1], b[0]), w(-b[1], x[0])), M[2])))), C = e(e(n(e(w(S[1], M[0]), w(-M[1], S[0])), x[2]), e(n(e(w(x[1], M[0]), w(-M[1], x[0])), -S[2]), n(e(w(x[1], S[0]), w(-S[1], x[0])), M[2]))), e(n(e(w(b[1], S[0]), w(-S[1], b[0])), x[2]), e(n(e(w(x[1], S[0]), w(-S[1], x[0])), -b[2]), n(e(w(x[1], b[0]), w(-b[1], x[0])), S[2])))), D = E(B, C);
        return D[D.length - 1];
      };
    }
    function g(e, w, n, E) {
      return function(x, b, S, M, B) {
        var C = e(e(e(n(e(n(e(w(M[1], B[0]), w(-B[1], M[0])), S[2]), e(n(e(w(S[1], B[0]), w(-B[1], S[0])), -M[2]), n(e(w(S[1], M[0]), w(-M[1], S[0])), B[2]))), b[3]), e(n(e(n(e(w(M[1], B[0]), w(-B[1], M[0])), b[2]), e(n(e(w(b[1], B[0]), w(-B[1], b[0])), -M[2]), n(e(w(b[1], M[0]), w(-M[1], b[0])), B[2]))), -S[3]), n(e(n(e(w(S[1], B[0]), w(-B[1], S[0])), b[2]), e(n(e(w(b[1], B[0]), w(-B[1], b[0])), -S[2]), n(e(w(b[1], S[0]), w(-S[1], b[0])), B[2]))), M[3]))), e(n(e(n(e(w(S[1], M[0]), w(-M[1], S[0])), b[2]), e(n(e(w(b[1], M[0]), w(-M[1], b[0])), -S[2]), n(e(w(b[1], S[0]), w(-S[1], b[0])), M[2]))), -B[3]), e(n(e(n(e(w(M[1], B[0]), w(-B[1], M[0])), b[2]), e(n(e(w(b[1], B[0]), w(-B[1], b[0])), -M[2]), n(e(w(b[1], M[0]), w(-M[1], b[0])), B[2]))), x[3]), n(e(n(e(w(M[1], B[0]), w(-B[1], M[0])), x[2]), e(n(e(w(x[1], B[0]), w(-B[1], x[0])), -M[2]), n(e(w(x[1], M[0]), w(-M[1], x[0])), B[2]))), -b[3])))), e(e(n(e(n(e(w(b[1], B[0]), w(-B[1], b[0])), x[2]), e(n(e(w(x[1], B[0]), w(-B[1], x[0])), -b[2]), n(e(w(x[1], b[0]), w(-b[1], x[0])), B[2]))), M[3]), e(n(e(n(e(w(b[1], M[0]), w(-M[1], b[0])), x[2]), e(n(e(w(x[1], M[0]), w(-M[1], x[0])), -b[2]), n(e(w(x[1], b[0]), w(-b[1], x[0])), M[2]))), -B[3]), n(e(n(e(w(S[1], M[0]), w(-M[1], S[0])), b[2]), e(n(e(w(b[1], M[0]), w(-M[1], b[0])), -S[2]), n(e(w(b[1], S[0]), w(-S[1], b[0])), M[2]))), x[3]))), e(n(e(n(e(w(S[1], M[0]), w(-M[1], S[0])), x[2]), e(n(e(w(x[1], M[0]), w(-M[1], x[0])), -S[2]), n(e(w(x[1], S[0]), w(-S[1], x[0])), M[2]))), -b[3]), e(n(e(n(e(w(b[1], M[0]), w(-M[1], b[0])), x[2]), e(n(e(w(x[1], M[0]), w(-M[1], x[0])), -b[2]), n(e(w(x[1], b[0]), w(-b[1], x[0])), M[2]))), S[3]), n(e(n(e(w(b[1], S[0]), w(-S[1], b[0])), x[2]), e(n(e(w(x[1], S[0]), w(-S[1], x[0])), -b[2]), n(e(w(x[1], b[0]), w(-b[1], x[0])), S[2]))), -M[3]))))), D = e(e(e(n(e(n(e(w(M[1], B[0]), w(-B[1], M[0])), S[2]), e(n(e(w(S[1], B[0]), w(-B[1], S[0])), -M[2]), n(e(w(S[1], M[0]), w(-M[1], S[0])), B[2]))), x[3]), n(e(n(e(w(M[1], B[0]), w(-B[1], M[0])), x[2]), e(n(e(w(x[1], B[0]), w(-B[1], x[0])), -M[2]), n(e(w(x[1], M[0]), w(-M[1], x[0])), B[2]))), -S[3])), e(n(e(n(e(w(S[1], B[0]), w(-B[1], S[0])), x[2]), e(n(e(w(x[1], B[0]), w(-B[1], x[0])), -S[2]), n(e(w(x[1], S[0]), w(-S[1], x[0])), B[2]))), M[3]), n(e(n(e(w(S[1], M[0]), w(-M[1], S[0])), x[2]), e(n(e(w(x[1], M[0]), w(-M[1], x[0])), -S[2]), n(e(w(x[1], S[0]), w(-S[1], x[0])), M[2]))), -B[3]))), e(e(n(e(n(e(w(S[1], B[0]), w(-B[1], S[0])), b[2]), e(n(e(w(b[1], B[0]), w(-B[1], b[0])), -S[2]), n(e(w(b[1], S[0]), w(-S[1], b[0])), B[2]))), x[3]), n(e(n(e(w(S[1], B[0]), w(-B[1], S[0])), x[2]), e(n(e(w(x[1], B[0]), w(-B[1], x[0])), -S[2]), n(e(w(x[1], S[0]), w(-S[1], x[0])), B[2]))), -b[3])), e(n(e(n(e(w(b[1], B[0]), w(-B[1], b[0])), x[2]), e(n(e(w(x[1], B[0]), w(-B[1], x[0])), -b[2]), n(e(w(x[1], b[0]), w(-b[1], x[0])), B[2]))), S[3]), n(e(n(e(w(b[1], S[0]), w(-S[1], b[0])), x[2]), e(n(e(w(x[1], S[0]), w(-S[1], x[0])), -b[2]), n(e(w(x[1], b[0]), w(-b[1], x[0])), S[2]))), -B[3])))), N = E(C, D);
        return N[N.length - 1];
      };
    }
    function u(e) {
      var w = e === 3 ? y : e === 4 ? f : g;
      return w(r, o, s, c);
    }
    var v = u(3), I = u(4), _ = [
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
        var T = (w[1] - E[1]) * (n[0] - E[0]), x = (w[0] - E[0]) * (n[1] - E[1]), b = T - x, S;
        if (T > 0) {
          if (x <= 0)
            return b;
          S = T + x;
        } else if (T < 0) {
          if (x >= 0)
            return b;
          S = -(T + x);
        } else
          return b;
        var M = p * S;
        return b >= M || b <= -M ? b : v(w, n, E);
      },
      function(w, n, E, T) {
        var x = w[0] - T[0], b = n[0] - T[0], S = E[0] - T[0], M = w[1] - T[1], B = n[1] - T[1], C = E[1] - T[1], D = w[2] - T[2], N = n[2] - T[2], R = E[2] - T[2], F = b * C, L = S * B, k = S * M, z = x * C, $ = x * B, H = b * M, q = D * (F - L) + N * (k - z) + R * ($ - H), G = (Math.abs(F) + Math.abs(L)) * Math.abs(D) + (Math.abs(k) + Math.abs(z)) * Math.abs(N) + (Math.abs($) + Math.abs(H)) * Math.abs(R), Q = d * G;
        return q > Q || -q > Q ? q : I(w, n, E, T);
      }
    ];
    function P(e) {
      var w = _[e.length];
      return w || (w = _[e.length] = u(e.length)), w.apply(void 0, e);
    }
    function A(e, w, n, E, T, x, b) {
      return function(M, B, C, D, N) {
        switch (arguments.length) {
          case 0:
          case 1:
            return 0;
          case 2:
            return E(M, B);
          case 3:
            return T(M, B, C);
          case 4:
            return x(M, B, C, D);
          case 5:
            return b(M, B, C, D, N);
        }
        for (var R = new Array(arguments.length), F = 0; F < arguments.length; ++F)
          R[F] = arguments[F];
        return e(R);
      };
    }
    function i() {
      for (; _.length <= l; )
        _.push(u(_.length));
      t.exports = A.apply(void 0, [P].concat(_));
      for (var e = 0; e <= l; ++e)
        t.exports[e] = _[e];
    }
    i();
  }
}), fs = Rt({
  "node_modules/cdt2d/lib/monotone.js"(a, t) {
    var o = Te(), r = hs()[3], s = 0, c = 1, l = 2;
    t.exports = I;
    function h(_, P, A, i, e) {
      this.a = _, this.b = P, this.idx = A, this.lowerIds = i, this.upperIds = e;
    }
    function p(_, P, A, i) {
      this.a = _, this.b = P, this.type = A, this.idx = i;
    }
    function d(_, P) {
      var A = _.a[0] - P.a[0] || _.a[1] - P.a[1] || _.type - P.type;
      return A || _.type !== s && (A = r(_.a, _.b, P.b), A) ? A : _.idx - P.idx;
    }
    function y(_, P) {
      return r(_.a, _.b, P);
    }
    function f(_, P, A, i, e) {
      for (var w = o.lt(P, i, y), n = o.gt(P, i, y), E = w; E < n; ++E) {
        for (var T = P[E], x = T.lowerIds, S = x.length; S > 1 && r(
          A[x[S - 2]],
          A[x[S - 1]],
          i
        ) > 0; )
          _.push(
            [
              x[S - 1],
              x[S - 2],
              e
            ]
          ), S -= 1;
        x.length = S, x.push(e);
        for (var b = T.upperIds, S = b.length; S > 1 && r(
          A[b[S - 2]],
          A[b[S - 1]],
          i
        ) < 0; )
          _.push(
            [
              b[S - 2],
              b[S - 1],
              e
            ]
          ), S -= 1;
        b.length = S, b.push(e);
      }
    }
    function g(_, P) {
      var A;
      return _.a[0] < P.a[0] ? A = r(_.a, _.b, P.a) : A = r(P.b, P.a, _.a), A || (P.b[0] < _.b[0] ? A = r(_.a, _.b, P.b) : A = r(P.b, P.a, _.b), A || _.idx - P.idx);
    }
    function u(_, P, A) {
      var i = o.le(_, A, g), e = _[i], w = e.upperIds, n = w[w.length - 1];
      e.upperIds = [n], _.splice(
        i + 1,
        0,
        new h(A.a, A.b, A.idx, [n], w)
      );
    }
    function v(_, P, A) {
      var i = A.a;
      A.a = A.b, A.b = i;
      var e = o.eq(_, A, g), w = _[e], n = _[e - 1];
      n.upperIds = w.upperIds, _.splice(e, 1);
    }
    function I(_, P) {
      for (var A = _.length, i = P.length, e = [], w = 0; w < A; ++w)
        e.push(new p(
          _[w],
          null,
          s,
          w
        ));
      for (var w = 0; w < i; ++w) {
        var n = P[w], E = _[n[0]], T = _[n[1]];
        E[0] < T[0] ? e.push(
          new p(E, T, l, w),
          new p(T, E, c, w)
        ) : E[0] > T[0] && e.push(
          new p(T, E, l, w),
          new p(E, T, c, w)
        );
      }
      e.sort(d);
      for (var x = e[0].a[0] - (1 + Math.abs(e[0].a[0])) * Math.pow(2, -52), b = [new h([x, 1], [x, 0], -1, [], [])], S = [], w = 0, M = e.length; w < M; ++w) {
        var B = e[w], C = B.type;
        C === s ? f(S, b, _, B.a, B.idx) : C === l ? u(b, _, B) : v(b, _, B);
      }
      return S;
    }
  }
}), ps = Rt({
  "node_modules/cdt2d/lib/triangulation.js"(a, t) {
    var o = Te();
    t.exports = l;
    function r(h, p) {
      this.stars = h, this.edges = p;
    }
    var s = r.prototype;
    function c(h, p, d) {
      for (var y = 1, f = h.length; y < f; y += 2)
        if (h[y - 1] === p && h[y] === d) {
          h[y - 1] = h[f - 2], h[y] = h[f - 1], h.length = f - 2;
          return;
        }
    }
    s.isConstraint = /* @__PURE__ */ (function() {
      var h = [0, 0];
      function p(d, y) {
        return d[0] - y[0] || d[1] - y[1];
      }
      return function(d, y) {
        return h[0] = Math.min(d, y), h[1] = Math.max(d, y), o.eq(this.edges, h, p) >= 0;
      };
    })(), s.removeTriangle = function(h, p, d) {
      var y = this.stars;
      c(y[h], p, d), c(y[p], d, h), c(y[d], h, p);
    }, s.addTriangle = function(h, p, d) {
      var y = this.stars;
      y[h].push(p, d), y[p].push(d, h), y[d].push(h, p);
    }, s.opposite = function(h, p) {
      for (var d = this.stars[p], y = 1, f = d.length; y < f; y += 2)
        if (d[y] === h)
          return d[y - 1];
      return -1;
    }, s.flip = function(h, p) {
      var d = this.opposite(h, p), y = this.opposite(p, h);
      this.removeTriangle(h, p, d), this.removeTriangle(p, h, y), this.addTriangle(h, y, d), this.addTriangle(p, d, y);
    }, s.edges = function() {
      for (var h = this.stars, p = [], d = 0, y = h.length; d < y; ++d)
        for (var f = h[d], g = 0, u = f.length; g < u; g += 2)
          p.push([f[g], f[g + 1]]);
      return p;
    }, s.cells = function() {
      for (var h = this.stars, p = [], d = 0, y = h.length; d < y; ++d)
        for (var f = h[d], g = 0, u = f.length; g < u; g += 2) {
          var v = f[g], I = f[g + 1];
          d < Math.min(v, I) && p.push([d, v, I]);
        }
      return p;
    };
    function l(h, p) {
      for (var d = new Array(h), y = 0; y < h; ++y)
        d[y] = [];
      return new r(d, p);
    }
  }
}), ys = Rt({
  "node_modules/robust-in-sphere/in-sphere.js"(a, t) {
    var o = gr(), r = Po(), s = Co(), c = Eo(), l = 6;
    function h(i) {
      var e = i === 3 ? f : i === 4 ? g : i === 5 ? u : v;
      return e(r, s, o, c);
    }
    function p() {
      return 0;
    }
    function d() {
      return 0;
    }
    function y() {
      return 0;
    }
    function f(i, e, w, n) {
      function E(T, x, b) {
        var S = w(T[0], T[0]), M = n(S, x[0]), B = n(S, b[0]), C = w(x[0], x[0]), D = n(C, T[0]), N = n(C, b[0]), R = w(b[0], b[0]), F = n(R, T[0]), L = n(R, x[0]), k = i(e(L, N), e(D, M)), z = e(F, B), $ = e(k, z);
        return $[$.length - 1];
      }
      return E;
    }
    function g(i, e, w, n) {
      function E(T, x, b, S) {
        var M = i(w(T[0], T[0]), w(T[1], T[1])), B = n(M, x[0]), C = n(M, b[0]), D = n(M, S[0]), N = i(w(x[0], x[0]), w(x[1], x[1])), R = n(N, T[0]), F = n(N, b[0]), L = n(N, S[0]), k = i(w(b[0], b[0]), w(b[1], b[1])), z = n(k, T[0]), $ = n(k, x[0]), H = n(k, S[0]), q = i(w(S[0], S[0]), w(S[1], S[1])), G = n(q, T[0]), Q = n(q, x[0]), O = n(q, b[0]), W = i(i(n(e(O, H), x[1]), i(n(e(Q, L), -b[1]), n(e($, F), S[1]))), i(n(e(Q, L), T[1]), i(n(e(G, D), -x[1]), n(e(R, B), S[1])))), X = i(i(n(e(O, H), T[1]), i(n(e(G, D), -b[1]), n(e(z, C), S[1]))), i(n(e($, F), T[1]), i(n(e(z, C), -x[1]), n(e(R, B), b[1])))), Y = e(W, X);
        return Y[Y.length - 1];
      }
      return E;
    }
    function u(i, e, w, n) {
      function E(T, x, b, S, M) {
        var B = i(w(T[0], T[0]), i(w(T[1], T[1]), w(T[2], T[2]))), C = n(B, x[0]), D = n(B, b[0]), N = n(B, S[0]), R = n(B, M[0]), F = i(w(x[0], x[0]), i(w(x[1], x[1]), w(x[2], x[2]))), L = n(F, T[0]), k = n(F, b[0]), z = n(F, S[0]), $ = n(F, M[0]), H = i(w(b[0], b[0]), i(w(b[1], b[1]), w(b[2], b[2]))), q = n(H, T[0]), G = n(H, x[0]), Q = n(H, S[0]), O = n(H, M[0]), W = i(w(S[0], S[0]), i(w(S[1], S[1]), w(S[2], S[2]))), X = n(W, T[0]), Y = n(W, x[0]), j = n(W, b[0]), gt = n(W, M[0]), tt = i(w(M[0], M[0]), i(w(M[1], M[1]), w(M[2], M[2]))), J = n(tt, T[0]), Z = n(tt, x[0]), K = n(tt, b[0]), m = n(tt, S[0]), Xt = i(i(i(n(i(n(e(m, gt), b[1]), i(n(e(K, O), -S[1]), n(e(j, Q), M[1]))), x[2]), i(n(i(n(e(m, gt), x[1]), i(n(e(Z, $), -S[1]), n(e(Y, z), M[1]))), -b[2]), n(i(n(e(K, O), x[1]), i(n(e(Z, $), -b[1]), n(e(G, k), M[1]))), S[2]))), i(n(i(n(e(j, Q), x[1]), i(n(e(Y, z), -b[1]), n(e(G, k), S[1]))), -M[2]), i(n(i(n(e(m, gt), x[1]), i(n(e(Z, $), -S[1]), n(e(Y, z), M[1]))), T[2]), n(i(n(e(m, gt), T[1]), i(n(e(J, R), -S[1]), n(e(X, N), M[1]))), -x[2])))), i(i(n(i(n(e(Z, $), T[1]), i(n(e(J, R), -x[1]), n(e(L, C), M[1]))), S[2]), i(n(i(n(e(Y, z), T[1]), i(n(e(X, N), -x[1]), n(e(L, C), S[1]))), -M[2]), n(i(n(e(j, Q), x[1]), i(n(e(Y, z), -b[1]), n(e(G, k), S[1]))), T[2]))), i(n(i(n(e(j, Q), T[1]), i(n(e(X, N), -b[1]), n(e(q, D), S[1]))), -x[2]), i(n(i(n(e(Y, z), T[1]), i(n(e(X, N), -x[1]), n(e(L, C), S[1]))), b[2]), n(i(n(e(G, k), T[1]), i(n(e(q, D), -x[1]), n(e(L, C), b[1]))), -S[2]))))), ot = i(i(i(n(i(n(e(m, gt), b[1]), i(n(e(K, O), -S[1]), n(e(j, Q), M[1]))), T[2]), n(i(n(e(m, gt), T[1]), i(n(e(J, R), -S[1]), n(e(X, N), M[1]))), -b[2])), i(n(i(n(e(K, O), T[1]), i(n(e(J, R), -b[1]), n(e(q, D), M[1]))), S[2]), n(i(n(e(j, Q), T[1]), i(n(e(X, N), -b[1]), n(e(q, D), S[1]))), -M[2]))), i(i(n(i(n(e(K, O), x[1]), i(n(e(Z, $), -b[1]), n(e(G, k), M[1]))), T[2]), n(i(n(e(K, O), T[1]), i(n(e(J, R), -b[1]), n(e(q, D), M[1]))), -x[2])), i(n(i(n(e(Z, $), T[1]), i(n(e(J, R), -x[1]), n(e(L, C), M[1]))), b[2]), n(i(n(e(G, k), T[1]), i(n(e(q, D), -x[1]), n(e(L, C), b[1]))), -M[2])))), et = e(Xt, ot);
        return et[et.length - 1];
      }
      return E;
    }
    function v(i, e, w, n) {
      function E(T, x, b, S, M, B) {
        var C = i(i(w(T[0], T[0]), w(T[1], T[1])), i(w(T[2], T[2]), w(T[3], T[3]))), D = n(C, x[0]), N = n(C, b[0]), R = n(C, S[0]), F = n(C, M[0]), L = n(C, B[0]), k = i(i(w(x[0], x[0]), w(x[1], x[1])), i(w(x[2], x[2]), w(x[3], x[3]))), z = n(k, T[0]), $ = n(k, b[0]), H = n(k, S[0]), q = n(k, M[0]), G = n(k, B[0]), Q = i(i(w(b[0], b[0]), w(b[1], b[1])), i(w(b[2], b[2]), w(b[3], b[3]))), O = n(Q, T[0]), W = n(Q, x[0]), X = n(Q, S[0]), Y = n(Q, M[0]), j = n(Q, B[0]), gt = i(i(w(S[0], S[0]), w(S[1], S[1])), i(w(S[2], S[2]), w(S[3], S[3]))), tt = n(gt, T[0]), J = n(gt, x[0]), Z = n(gt, b[0]), K = n(gt, M[0]), m = n(gt, B[0]), Xt = i(i(w(M[0], M[0]), w(M[1], M[1])), i(w(M[2], M[2]), w(M[3], M[3]))), ot = n(Xt, T[0]), et = n(Xt, x[0]), nt = n(Xt, b[0]), it = n(Xt, S[0]), st = n(Xt, B[0]), Vn = i(i(w(B[0], B[0]), w(B[1], B[1])), i(w(B[2], B[2]), w(B[3], B[3]))), at = n(Vn, T[0]), ct = n(Vn, x[0]), lt = n(Vn, b[0]), ut = n(Vn, S[0]), ht = n(Vn, M[0]), zo = i(i(i(n(i(i(n(i(n(e(ht, st), S[1]), i(n(e(ut, m), -M[1]), n(e(it, K), B[1]))), b[2]), n(i(n(e(ht, st), b[1]), i(n(e(lt, j), -M[1]), n(e(nt, Y), B[1]))), -S[2])), i(n(i(n(e(ut, m), b[1]), i(n(e(lt, j), -S[1]), n(e(Z, X), B[1]))), M[2]), n(i(n(e(it, K), b[1]), i(n(e(nt, Y), -S[1]), n(e(Z, X), M[1]))), -B[2]))), x[3]), i(n(i(i(n(i(n(e(ht, st), S[1]), i(n(e(ut, m), -M[1]), n(e(it, K), B[1]))), x[2]), n(i(n(e(ht, st), x[1]), i(n(e(ct, G), -M[1]), n(e(et, q), B[1]))), -S[2])), i(n(i(n(e(ut, m), x[1]), i(n(e(ct, G), -S[1]), n(e(J, H), B[1]))), M[2]), n(i(n(e(it, K), x[1]), i(n(e(et, q), -S[1]), n(e(J, H), M[1]))), -B[2]))), -b[3]), n(i(i(n(i(n(e(ht, st), b[1]), i(n(e(lt, j), -M[1]), n(e(nt, Y), B[1]))), x[2]), n(i(n(e(ht, st), x[1]), i(n(e(ct, G), -M[1]), n(e(et, q), B[1]))), -b[2])), i(n(i(n(e(lt, j), x[1]), i(n(e(ct, G), -b[1]), n(e(W, $), B[1]))), M[2]), n(i(n(e(nt, Y), x[1]), i(n(e(et, q), -b[1]), n(e(W, $), M[1]))), -B[2]))), S[3]))), i(i(n(i(i(n(i(n(e(ut, m), b[1]), i(n(e(lt, j), -S[1]), n(e(Z, X), B[1]))), x[2]), n(i(n(e(ut, m), x[1]), i(n(e(ct, G), -S[1]), n(e(J, H), B[1]))), -b[2])), i(n(i(n(e(lt, j), x[1]), i(n(e(ct, G), -b[1]), n(e(W, $), B[1]))), S[2]), n(i(n(e(Z, X), x[1]), i(n(e(J, H), -b[1]), n(e(W, $), S[1]))), -B[2]))), -M[3]), n(i(i(n(i(n(e(it, K), b[1]), i(n(e(nt, Y), -S[1]), n(e(Z, X), M[1]))), x[2]), n(i(n(e(it, K), x[1]), i(n(e(et, q), -S[1]), n(e(J, H), M[1]))), -b[2])), i(n(i(n(e(nt, Y), x[1]), i(n(e(et, q), -b[1]), n(e(W, $), M[1]))), S[2]), n(i(n(e(Z, X), x[1]), i(n(e(J, H), -b[1]), n(e(W, $), S[1]))), -M[2]))), B[3])), i(n(i(i(n(i(n(e(ht, st), S[1]), i(n(e(ut, m), -M[1]), n(e(it, K), B[1]))), x[2]), n(i(n(e(ht, st), x[1]), i(n(e(ct, G), -M[1]), n(e(et, q), B[1]))), -S[2])), i(n(i(n(e(ut, m), x[1]), i(n(e(ct, G), -S[1]), n(e(J, H), B[1]))), M[2]), n(i(n(e(it, K), x[1]), i(n(e(et, q), -S[1]), n(e(J, H), M[1]))), -B[2]))), T[3]), n(i(i(n(i(n(e(ht, st), S[1]), i(n(e(ut, m), -M[1]), n(e(it, K), B[1]))), T[2]), n(i(n(e(ht, st), T[1]), i(n(e(at, L), -M[1]), n(e(ot, F), B[1]))), -S[2])), i(n(i(n(e(ut, m), T[1]), i(n(e(at, L), -S[1]), n(e(tt, R), B[1]))), M[2]), n(i(n(e(it, K), T[1]), i(n(e(ot, F), -S[1]), n(e(tt, R), M[1]))), -B[2]))), -x[3])))), i(i(i(n(i(i(n(i(n(e(ht, st), x[1]), i(n(e(ct, G), -M[1]), n(e(et, q), B[1]))), T[2]), n(i(n(e(ht, st), T[1]), i(n(e(at, L), -M[1]), n(e(ot, F), B[1]))), -x[2])), i(n(i(n(e(ct, G), T[1]), i(n(e(at, L), -x[1]), n(e(z, D), B[1]))), M[2]), n(i(n(e(et, q), T[1]), i(n(e(ot, F), -x[1]), n(e(z, D), M[1]))), -B[2]))), S[3]), n(i(i(n(i(n(e(ut, m), x[1]), i(n(e(ct, G), -S[1]), n(e(J, H), B[1]))), T[2]), n(i(n(e(ut, m), T[1]), i(n(e(at, L), -S[1]), n(e(tt, R), B[1]))), -x[2])), i(n(i(n(e(ct, G), T[1]), i(n(e(at, L), -x[1]), n(e(z, D), B[1]))), S[2]), n(i(n(e(J, H), T[1]), i(n(e(tt, R), -x[1]), n(e(z, D), S[1]))), -B[2]))), -M[3])), i(n(i(i(n(i(n(e(it, K), x[1]), i(n(e(et, q), -S[1]), n(e(J, H), M[1]))), T[2]), n(i(n(e(it, K), T[1]), i(n(e(ot, F), -S[1]), n(e(tt, R), M[1]))), -x[2])), i(n(i(n(e(et, q), T[1]), i(n(e(ot, F), -x[1]), n(e(z, D), M[1]))), S[2]), n(i(n(e(J, H), T[1]), i(n(e(tt, R), -x[1]), n(e(z, D), S[1]))), -M[2]))), B[3]), n(i(i(n(i(n(e(ut, m), b[1]), i(n(e(lt, j), -S[1]), n(e(Z, X), B[1]))), x[2]), n(i(n(e(ut, m), x[1]), i(n(e(ct, G), -S[1]), n(e(J, H), B[1]))), -b[2])), i(n(i(n(e(lt, j), x[1]), i(n(e(ct, G), -b[1]), n(e(W, $), B[1]))), S[2]), n(i(n(e(Z, X), x[1]), i(n(e(J, H), -b[1]), n(e(W, $), S[1]))), -B[2]))), T[3]))), i(i(n(i(i(n(i(n(e(ut, m), b[1]), i(n(e(lt, j), -S[1]), n(e(Z, X), B[1]))), T[2]), n(i(n(e(ut, m), T[1]), i(n(e(at, L), -S[1]), n(e(tt, R), B[1]))), -b[2])), i(n(i(n(e(lt, j), T[1]), i(n(e(at, L), -b[1]), n(e(O, N), B[1]))), S[2]), n(i(n(e(Z, X), T[1]), i(n(e(tt, R), -b[1]), n(e(O, N), S[1]))), -B[2]))), -x[3]), n(i(i(n(i(n(e(ut, m), x[1]), i(n(e(ct, G), -S[1]), n(e(J, H), B[1]))), T[2]), n(i(n(e(ut, m), T[1]), i(n(e(at, L), -S[1]), n(e(tt, R), B[1]))), -x[2])), i(n(i(n(e(ct, G), T[1]), i(n(e(at, L), -x[1]), n(e(z, D), B[1]))), S[2]), n(i(n(e(J, H), T[1]), i(n(e(tt, R), -x[1]), n(e(z, D), S[1]))), -B[2]))), b[3])), i(n(i(i(n(i(n(e(lt, j), x[1]), i(n(e(ct, G), -b[1]), n(e(W, $), B[1]))), T[2]), n(i(n(e(lt, j), T[1]), i(n(e(at, L), -b[1]), n(e(O, N), B[1]))), -x[2])), i(n(i(n(e(ct, G), T[1]), i(n(e(at, L), -x[1]), n(e(z, D), B[1]))), b[2]), n(i(n(e(W, $), T[1]), i(n(e(O, N), -x[1]), n(e(z, D), b[1]))), -B[2]))), -S[3]), n(i(i(n(i(n(e(Z, X), x[1]), i(n(e(J, H), -b[1]), n(e(W, $), S[1]))), T[2]), n(i(n(e(Z, X), T[1]), i(n(e(tt, R), -b[1]), n(e(O, N), S[1]))), -x[2])), i(n(i(n(e(J, H), T[1]), i(n(e(tt, R), -x[1]), n(e(z, D), S[1]))), b[2]), n(i(n(e(W, $), T[1]), i(n(e(O, N), -x[1]), n(e(z, D), b[1]))), -S[2]))), B[3]))))), Oo = i(i(i(n(i(i(n(i(n(e(ht, st), S[1]), i(n(e(ut, m), -M[1]), n(e(it, K), B[1]))), b[2]), n(i(n(e(ht, st), b[1]), i(n(e(lt, j), -M[1]), n(e(nt, Y), B[1]))), -S[2])), i(n(i(n(e(ut, m), b[1]), i(n(e(lt, j), -S[1]), n(e(Z, X), B[1]))), M[2]), n(i(n(e(it, K), b[1]), i(n(e(nt, Y), -S[1]), n(e(Z, X), M[1]))), -B[2]))), T[3]), i(n(i(i(n(i(n(e(ht, st), S[1]), i(n(e(ut, m), -M[1]), n(e(it, K), B[1]))), T[2]), n(i(n(e(ht, st), T[1]), i(n(e(at, L), -M[1]), n(e(ot, F), B[1]))), -S[2])), i(n(i(n(e(ut, m), T[1]), i(n(e(at, L), -S[1]), n(e(tt, R), B[1]))), M[2]), n(i(n(e(it, K), T[1]), i(n(e(ot, F), -S[1]), n(e(tt, R), M[1]))), -B[2]))), -b[3]), n(i(i(n(i(n(e(ht, st), b[1]), i(n(e(lt, j), -M[1]), n(e(nt, Y), B[1]))), T[2]), n(i(n(e(ht, st), T[1]), i(n(e(at, L), -M[1]), n(e(ot, F), B[1]))), -b[2])), i(n(i(n(e(lt, j), T[1]), i(n(e(at, L), -b[1]), n(e(O, N), B[1]))), M[2]), n(i(n(e(nt, Y), T[1]), i(n(e(ot, F), -b[1]), n(e(O, N), M[1]))), -B[2]))), S[3]))), i(i(n(i(i(n(i(n(e(ut, m), b[1]), i(n(e(lt, j), -S[1]), n(e(Z, X), B[1]))), T[2]), n(i(n(e(ut, m), T[1]), i(n(e(at, L), -S[1]), n(e(tt, R), B[1]))), -b[2])), i(n(i(n(e(lt, j), T[1]), i(n(e(at, L), -b[1]), n(e(O, N), B[1]))), S[2]), n(i(n(e(Z, X), T[1]), i(n(e(tt, R), -b[1]), n(e(O, N), S[1]))), -B[2]))), -M[3]), n(i(i(n(i(n(e(it, K), b[1]), i(n(e(nt, Y), -S[1]), n(e(Z, X), M[1]))), T[2]), n(i(n(e(it, K), T[1]), i(n(e(ot, F), -S[1]), n(e(tt, R), M[1]))), -b[2])), i(n(i(n(e(nt, Y), T[1]), i(n(e(ot, F), -b[1]), n(e(O, N), M[1]))), S[2]), n(i(n(e(Z, X), T[1]), i(n(e(tt, R), -b[1]), n(e(O, N), S[1]))), -M[2]))), B[3])), i(n(i(i(n(i(n(e(ht, st), b[1]), i(n(e(lt, j), -M[1]), n(e(nt, Y), B[1]))), x[2]), n(i(n(e(ht, st), x[1]), i(n(e(ct, G), -M[1]), n(e(et, q), B[1]))), -b[2])), i(n(i(n(e(lt, j), x[1]), i(n(e(ct, G), -b[1]), n(e(W, $), B[1]))), M[2]), n(i(n(e(nt, Y), x[1]), i(n(e(et, q), -b[1]), n(e(W, $), M[1]))), -B[2]))), T[3]), n(i(i(n(i(n(e(ht, st), b[1]), i(n(e(lt, j), -M[1]), n(e(nt, Y), B[1]))), T[2]), n(i(n(e(ht, st), T[1]), i(n(e(at, L), -M[1]), n(e(ot, F), B[1]))), -b[2])), i(n(i(n(e(lt, j), T[1]), i(n(e(at, L), -b[1]), n(e(O, N), B[1]))), M[2]), n(i(n(e(nt, Y), T[1]), i(n(e(ot, F), -b[1]), n(e(O, N), M[1]))), -B[2]))), -x[3])))), i(i(i(n(i(i(n(i(n(e(ht, st), x[1]), i(n(e(ct, G), -M[1]), n(e(et, q), B[1]))), T[2]), n(i(n(e(ht, st), T[1]), i(n(e(at, L), -M[1]), n(e(ot, F), B[1]))), -x[2])), i(n(i(n(e(ct, G), T[1]), i(n(e(at, L), -x[1]), n(e(z, D), B[1]))), M[2]), n(i(n(e(et, q), T[1]), i(n(e(ot, F), -x[1]), n(e(z, D), M[1]))), -B[2]))), b[3]), n(i(i(n(i(n(e(lt, j), x[1]), i(n(e(ct, G), -b[1]), n(e(W, $), B[1]))), T[2]), n(i(n(e(lt, j), T[1]), i(n(e(at, L), -b[1]), n(e(O, N), B[1]))), -x[2])), i(n(i(n(e(ct, G), T[1]), i(n(e(at, L), -x[1]), n(e(z, D), B[1]))), b[2]), n(i(n(e(W, $), T[1]), i(n(e(O, N), -x[1]), n(e(z, D), b[1]))), -B[2]))), -M[3])), i(n(i(i(n(i(n(e(nt, Y), x[1]), i(n(e(et, q), -b[1]), n(e(W, $), M[1]))), T[2]), n(i(n(e(nt, Y), T[1]), i(n(e(ot, F), -b[1]), n(e(O, N), M[1]))), -x[2])), i(n(i(n(e(et, q), T[1]), i(n(e(ot, F), -x[1]), n(e(z, D), M[1]))), b[2]), n(i(n(e(W, $), T[1]), i(n(e(O, N), -x[1]), n(e(z, D), b[1]))), -M[2]))), B[3]), n(i(i(n(i(n(e(it, K), b[1]), i(n(e(nt, Y), -S[1]), n(e(Z, X), M[1]))), x[2]), n(i(n(e(it, K), x[1]), i(n(e(et, q), -S[1]), n(e(J, H), M[1]))), -b[2])), i(n(i(n(e(nt, Y), x[1]), i(n(e(et, q), -b[1]), n(e(W, $), M[1]))), S[2]), n(i(n(e(Z, X), x[1]), i(n(e(J, H), -b[1]), n(e(W, $), S[1]))), -M[2]))), T[3]))), i(i(n(i(i(n(i(n(e(it, K), b[1]), i(n(e(nt, Y), -S[1]), n(e(Z, X), M[1]))), T[2]), n(i(n(e(it, K), T[1]), i(n(e(ot, F), -S[1]), n(e(tt, R), M[1]))), -b[2])), i(n(i(n(e(nt, Y), T[1]), i(n(e(ot, F), -b[1]), n(e(O, N), M[1]))), S[2]), n(i(n(e(Z, X), T[1]), i(n(e(tt, R), -b[1]), n(e(O, N), S[1]))), -M[2]))), -x[3]), n(i(i(n(i(n(e(it, K), x[1]), i(n(e(et, q), -S[1]), n(e(J, H), M[1]))), T[2]), n(i(n(e(it, K), T[1]), i(n(e(ot, F), -S[1]), n(e(tt, R), M[1]))), -x[2])), i(n(i(n(e(et, q), T[1]), i(n(e(ot, F), -x[1]), n(e(z, D), M[1]))), S[2]), n(i(n(e(J, H), T[1]), i(n(e(tt, R), -x[1]), n(e(z, D), S[1]))), -M[2]))), b[3])), i(n(i(i(n(i(n(e(nt, Y), x[1]), i(n(e(et, q), -b[1]), n(e(W, $), M[1]))), T[2]), n(i(n(e(nt, Y), T[1]), i(n(e(ot, F), -b[1]), n(e(O, N), M[1]))), -x[2])), i(n(i(n(e(et, q), T[1]), i(n(e(ot, F), -x[1]), n(e(z, D), M[1]))), b[2]), n(i(n(e(W, $), T[1]), i(n(e(O, N), -x[1]), n(e(z, D), b[1]))), -M[2]))), -S[3]), n(i(i(n(i(n(e(Z, X), x[1]), i(n(e(J, H), -b[1]), n(e(W, $), S[1]))), T[2]), n(i(n(e(Z, X), T[1]), i(n(e(tt, R), -b[1]), n(e(O, N), S[1]))), -x[2])), i(n(i(n(e(J, H), T[1]), i(n(e(tt, R), -x[1]), n(e(z, D), S[1]))), b[2]), n(i(n(e(W, $), T[1]), i(n(e(O, N), -x[1]), n(e(z, D), b[1]))), -S[2]))), M[3]))))), vr = e(zo, Oo);
        return vr[vr.length - 1];
      }
      return E;
    }
    var I = [
      p,
      d,
      y
    ];
    function _(i) {
      var e = I[i.length];
      return e || (e = I[i.length] = h(i.length)), e.apply(void 0, i);
    }
    function P(i, e, w, n, E, T, x, b) {
      function S(M, B, C, D, N, R) {
        switch (arguments.length) {
          case 0:
          case 1:
            return 0;
          case 2:
            return n(M, B);
          case 3:
            return E(M, B, C);
          case 4:
            return T(M, B, C, D);
          case 5:
            return x(M, B, C, D, N);
          case 6:
            return b(M, B, C, D, N, R);
        }
        for (var F = new Array(arguments.length), L = 0; L < arguments.length; ++L)
          F[L] = arguments[L];
        return i(F);
      }
      return S;
    }
    function A() {
      for (; I.length <= l; )
        I.push(h(I.length));
      t.exports = P.apply(void 0, [_].concat(I));
      for (var i = 0; i <= l; ++i)
        t.exports[i] = I[i];
    }
    A();
  }
}), gs = Rt({
  "node_modules/cdt2d/lib/delaunay.js"(a, t) {
    var o = ys()[4];
    Te(), t.exports = s;
    function r(c, l, h, p, d, y) {
      var f = l.opposite(p, d);
      if (!(f < 0)) {
        if (d < p) {
          var g = p;
          p = d, d = g, g = y, y = f, f = g;
        }
        l.isConstraint(p, d) || o(c[p], c[d], c[y], c[f]) < 0 && h.push(p, d);
      }
    }
    function s(c, l) {
      for (var h = [], p = c.length, d = l.stars, y = 0; y < p; ++y)
        for (var f = d[y], g = 1; g < f.length; g += 2) {
          var u = f[g];
          if (!(u < y) && !l.isConstraint(y, u)) {
            for (var v = f[g - 1], I = -1, _ = 1; _ < f.length; _ += 2)
              if (f[_ - 1] === u) {
                I = f[_];
                break;
              }
            I < 0 || o(c[y], c[u], c[v], c[I]) < 0 && h.push(y, u);
          }
        }
      for (; h.length > 0; ) {
        for (var u = h.pop(), y = h.pop(), v = -1, I = -1, f = d[y], P = 1; P < f.length; P += 2) {
          var A = f[P - 1], i = f[P];
          A === u ? I = i : i === u && (v = A);
        }
        v < 0 || I < 0 || o(c[y], c[u], c[v], c[I]) >= 0 || (l.flip(y, u), r(c, l, h, v, y, I), r(c, l, h, y, I, v), r(c, l, h, I, u, v), r(c, l, h, u, v, I));
      }
    }
  }
}), ds = Rt({
  "node_modules/cdt2d/lib/filter.js"(a, t) {
    var o = Te();
    t.exports = p;
    function r(d, y, f, g, u, v, I) {
      this.cells = d, this.neighbor = y, this.flags = g, this.constraint = f, this.active = u, this.next = v, this.boundary = I;
    }
    var s = r.prototype;
    function c(d, y) {
      return d[0] - y[0] || d[1] - y[1] || d[2] - y[2];
    }
    s.locate = /* @__PURE__ */ (function() {
      var d = [0, 0, 0];
      return function(y, f, g) {
        var u = y, v = f, I = g;
        return f < g ? f < y && (u = f, v = g, I = y) : g < y && (u = g, v = y, I = f), u < 0 ? -1 : (d[0] = u, d[1] = v, d[2] = I, o.eq(this.cells, d, c));
      };
    })();
    function l(d, y) {
      for (var f = d.cells(), g = f.length, u = 0; u < g; ++u) {
        var v = f[u], I = v[0], _ = v[1], P = v[2];
        _ < P ? _ < I && (v[0] = _, v[1] = P, v[2] = I) : P < I && (v[0] = P, v[1] = I, v[2] = _);
      }
      f.sort(c);
      for (var A = new Array(g), u = 0; u < A.length; ++u)
        A[u] = 0;
      var i = [], e = [], w = new Array(3 * g), n = new Array(3 * g), E = null;
      y && (E = []);
      for (var T = new r(
        f,
        w,
        n,
        A,
        i,
        e,
        E
      ), u = 0; u < g; ++u)
        for (var v = f[u], x = 0; x < 3; ++x) {
          var I = v[x], _ = v[(x + 1) % 3], b = w[3 * u + x] = T.locate(_, I, d.opposite(_, I)), S = n[3 * u + x] = d.isConstraint(I, _);
          b < 0 && (S ? e.push(u) : (i.push(u), A[u] = 1), y && E.push([_, I, -1]));
        }
      return T;
    }
    function h(d, y, f) {
      for (var g = 0, u = 0; u < d.length; ++u)
        y[u] === f && (d[g++] = d[u]);
      return d.length = g, d;
    }
    function p(d, y, f) {
      var g = l(d, f);
      if (y === 0)
        return f ? g.cells.concat(g.boundary) : g.cells;
      for (var u = 1, v = g.active, I = g.next, _ = g.flags, P = g.cells, A = g.constraint, i = g.neighbor; v.length > 0 || I.length > 0; ) {
        for (; v.length > 0; ) {
          var e = v.pop();
          if (_[e] !== -u) {
            _[e] = u, P[e];
            for (var w = 0; w < 3; ++w) {
              var n = i[3 * e + w];
              n >= 0 && _[n] === 0 && (A[3 * e + w] ? I.push(n) : (v.push(n), _[n] = u));
            }
          }
        }
        var E = I;
        I = v, v = E, I.length = 0, u = -u;
      }
      var T = h(P, _, y);
      return f ? T.concat(g.boundary) : T;
    }
  }
}), ws = Rt({
  "node_modules/cdt2d/cdt2d.js"(a, t) {
    var o = fs(), r = ps(), s = gs(), c = ds();
    t.exports = y;
    function l(f) {
      return [Math.min(f[0], f[1]), Math.max(f[0], f[1])];
    }
    function h(f, g) {
      return f[0] - g[0] || f[1] - g[1];
    }
    function p(f) {
      return f.map(l).sort(h);
    }
    function d(f, g, u) {
      return g in f ? f[g] : u;
    }
    function y(f, g, u) {
      Array.isArray(g) ? (u = u || {}, g = g || []) : (u = g || {}, g = []);
      var v = !!d(u, "delaunay", !0), I = !!d(u, "interior", !0), _ = !!d(u, "exterior", !0), P = !!d(u, "infinity", !1);
      if (!I && !_ || f.length === 0)
        return [];
      var A = o(f, g);
      if (v || I !== _ || P) {
        for (var i = r(f.length, p(g)), e = 0; e < A.length; ++e) {
          var w = A[e];
          i.addTriangle(w[0], w[1], w[2]);
        }
        return v && s(f, i), _ ? I ? P ? c(i, 0, P) : i.cells() : c(i, 1, P) : c(i, -1);
      } else
        return A;
    }
  }
});
const vs = ws();
class gn {
  constructor(t) {
    this.createFn = t, this._pool = [], this._index = 0;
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
const Xr = 1e-16, xs = 1e-16, pn = new U(), Wr = new U(), Yr = new gn(() => ({ param: 0, index: 0 })), bs = new gn(() => new U());
function As(a, t, o, r) {
  Yr.clear(), t.length = 0, o.length = 0;
  for (let d = 0, y = a.length; d < y; d++) {
    const f = a[d];
    p(f.start), p(f.end);
  }
  for (let d = 0, y = a.length; d < y; d++) {
    const f = a[d];
    for (let g = d + 1; g < y; g++) {
      const u = a[g];
      f.distanceSqToLine3(u, pn, Wr) < Xr * r && p(Wr);
    }
  }
  const s = [];
  for (let d = 0, y = a.length; d < y; d++) {
    s.length = 0;
    const f = a[d];
    for (let g = 0, u = t.length; g < u; g++) {
      const v = t[g], I = f.closestPointToPointParameter(v, !0);
      if (f.at(I, pn), v.distanceToSquared(pn) < Xr * r) {
        const _ = Yr.getInstance();
        _.param = I, _.index = g, s.push(_);
      }
    }
    s.sort(h);
    for (let g = 0, u = s.length - 1; g < u; g++) {
      const v = s[g].index, I = s[g + 1].index;
      v !== I && o.push([v, I]);
    }
  }
  const c = /* @__PURE__ */ new Set();
  let l = 0;
  for (let d = 0, y = o.length; d < y; d++) {
    const f = o[d], g = Math.min(f[0], f[1]), u = Math.max(f[0], f[1]), v = g + "," + u;
    c.has(v) || (c.add(v), o[l++] = f);
  }
  o.length = l;
  function h(d, y) {
    return d.param - y.param;
  }
  function p(d) {
    for (let y = 0; y < t.length; y++) {
      const f = t[y];
      if (d === f || d.distanceToSquared(f) < xs * r)
        return y;
    }
    return t.push(bs.getInstance().copy(d)), t.length - 1;
  }
}
class Zr {
  constructor() {
    this.trianglePool = new gn(() => new Pt()), this.linePool = new gn(() => new At()), this.triangles = [], this.triangleIndices = [], this.constrainedEdges = [], this.triangleConnectivity = [], this.normal = new U(), this.projOrigin = new U(), this.projU = new U(), this.projV = new U(), this.baseTri = new Pt(), this.baseIndices = new Array(3);
  }
  // initialize the class with a triangle to be split
  initialize(t, o = null, r = null, s = null) {
    this.reset();
    const { normal: c, baseTri: l, projU: h, projV: p, projOrigin: d, constrainedEdges: y, linePool: f, baseIndices: g } = this;
    t.getNormal(c), l.copy(t), l.update(), g[0] = o, g[1] = r, g[2] = s, y.length = 0;
    const u = f.getInstance();
    u.start.copy(l.a), u.end.copy(l.b);
    const v = f.getInstance();
    v.start.copy(l.b), v.end.copy(l.c);
    const I = f.getInstance();
    I.start.copy(l.c), I.end.copy(l.a), y.push(u, v, I), d.copy(l.a), h.subVectors(l.b, l.a).normalize(), p.crossVectors(c, h).normalize();
  }
  // Add a pre-computed constraint edge to the splitter
  addConstraintEdge(t) {
    const { constrainedEdges: o, linePool: r } = this, s = r.getInstance().copy(t);
    o.push(s);
  }
  // Project a 3D point onto the 2D frame defined by _projOrigin / _projU / _projV
  _to2D(t, o) {
    const { projOrigin: r, projU: s, projV: c } = this;
    return pn.subVectors(t, r), o.set(pn.dot(s), pn.dot(c), 0);
  }
  _from2D(t, o, r) {
    const { projOrigin: s, projU: c, projV: l } = this;
    return r.copy(s).addScaledVector(c, t).addScaledVector(l, o), r;
  }
  // Run the CDT and populate this.triangles with the result
  triangulate() {
    const { triangles: t, trianglePool: o, triangleConnectivity: r, triangleIndices: s, linePool: c, baseTri: l, constrainedEdges: h, baseIndices: p } = this;
    t.length = 0, o.clear();
    const d = [];
    for (let P = 0, A = h.length; P < A; P++) {
      const i = h[P], e = c.getInstance();
      this._to2D(i.start, e.start), this._to2D(i.end, e.end), d.push(e);
    }
    let y = 0;
    for (let P = 0; P < 3; P++) {
      const A = this._to2D(l.points[P], pn);
      y = Math.max(y, Math.abs(A.x), Math.abs(A.y));
    }
    const f = [], g = [];
    As(d, f, g, y);
    const u = [];
    for (let P = 0, A = f.length; P < A; P++) {
      const i = f[P];
      u.push([i.x, i.y]);
    }
    const v = vs(u, g, { exterior: !1 }), I = /* @__PURE__ */ new Map();
    for (let P = 0, A = g.length; P < A; P++) {
      const i = g[P];
      I.set(`${i[0]}_${i[1]}`, -1), I.set(`${i[1]}_${i[0]}`, -1);
    }
    const _ = `${p[0]}_${p[1]}_${p[2]}_`;
    for (let P = 0, A = v.length; P < A; P++) {
      const i = v[P], [e, w, n] = i, E = o.getInstance();
      this._from2D(u[e][0], u[e][1], E.a), this._from2D(u[w][0], u[w][1], E.b), this._from2D(u[n][0], u[n][1], E.c), t.push(E);
      const T = [];
      r.push(T);
      const x = [];
      s.push(x);
      for (let b = 0; b < 3; b++) {
        const S = i[b];
        x.push(S < 3 ? p[S] : _ + S);
        const M = i[(b + 1) % 3], B = `${S}_${M}`;
        if (I.has(B)) {
          const C = I.get(B);
          C !== -1 && (T.push(C), r[C].push(P));
        } else {
          const C = `${M}_${S}`;
          I.set(C, P);
        }
      }
    }
  }
  reset() {
    this.trianglePool.clear(), this.linePool.clear(), this.triangles.length = 0, this.triangleIndices.length = 0, this.triangleConnectivity.length = 0, this.constrainedEdges.length = 0;
  }
}
const Ms = 1e-14, $e = new U(), jr = new U(), Qr = new U();
function en(a, t = Ms) {
  $e.subVectors(a.b, a.a), jr.subVectors(a.c, a.a), Qr.subVectors(a.b, a.c);
  const o = $e.angleTo(jr), r = $e.angleTo(Qr), s = Math.PI - o - r;
  return Math.abs(o) < t || Math.abs(r) < t || Math.abs(s) < t || a.a.distanceToSquared(a.b) < t || a.a.distanceToSquared(a.c) < t || a.b.distanceToSquared(a.c) < t;
}
const He = 1e-10, kn = 1e-10, Wt = new At(), pt = new At(), Yt = new U(), Kr = new U(), Jr = new U(), se = new Ae(), qe = new Pt();
class mr {
  constructor() {
    this.trianglePool = new gn(() => new Bt()), this.triangles = [], this.normal = new U();
  }
  // initialize the class with a triangle
  initialize(t) {
    this.reset();
    const { triangles: o, trianglePool: r, normal: s } = this;
    if (Array.isArray(t))
      for (let c = 0, l = t.length; c < l; c++) {
        const h = t[c];
        if (c === 0)
          h.getNormal(s);
        else if (Math.abs(1 - h.getNormal(Yt).dot(s)) > He)
          throw new Error("Triangle Splitter: Cannot initialize with triangles that have different normals.");
        const p = r.getInstance();
        p.copy(h), o.push(p);
      }
    else {
      t.getNormal(s);
      const c = r.getInstance();
      c.copy(t), o.push(c);
    }
  }
  // Split the current set of triangles by passing a single triangle in. If the triangle is
  // coplanar it will attempt to split by the triangle edge planes
  splitByTriangle(t, o) {
    const { triangles: r } = this;
    if (o) {
      for (let c = 0, l = r.length; c < l; c++) {
        const h = r[c];
        h.coplanarCount = 0;
      }
      const s = [t.a, t.b, t.c];
      for (let c = 0; c < 3; c++) {
        const l = (c + 1) % 3, h = s[c], p = s[l];
        t.getNormal(Kr).normalize(), Yt.subVectors(p, h).normalize(), Jr.crossVectors(Kr, Yt), se.setFromNormalAndCoplanarPoint(Jr, h), this.splitByPlane(se, t);
      }
    } else
      t.getPlane(se), this.splitByPlane(se, t);
  }
  // Split the triangles by the given plan. If a triangle is provided then we ensure we
  // intersect the triangle before splitting the plane
  splitByPlane(t, o) {
    const { triangles: r, trianglePool: s } = this;
    qe.copy(o), qe.needsUpdate = !0;
    for (let c = 0, l = r.length; c < l; c++) {
      const h = r[c];
      if (!qe.intersectsTriangle(h, Wt, !0))
        continue;
      const { a: p, b: d, c: y } = h;
      let f = 0, g = -1, u = !1, v = [], I = [];
      const _ = [p, d, y];
      for (let P = 0; P < 3; P++) {
        const A = (P + 1) % 3;
        Wt.start.copy(_[P]), Wt.end.copy(_[A]);
        const i = t.distanceToPoint(Wt.start), e = t.distanceToPoint(Wt.end);
        if (Math.abs(i) < kn && Math.abs(e) < kn) {
          u = !0;
          break;
        }
        if (i > 0 ? v.push(P) : I.push(P), Math.abs(i) < kn)
          continue;
        let w = !!t.intersectLine(Wt, Yt);
        !w && Math.abs(e) < kn && (Yt.copy(Wt.end), w = !0), w && !(Yt.distanceTo(Wt.start) < He) && (Yt.distanceTo(Wt.end) < He && (g = P), f === 0 ? pt.start.copy(Yt) : pt.end.copy(Yt), f++);
      }
      if (!u && f === 2 && pt.distance() > kn)
        if (g !== -1) {
          g = (g + 1) % 3;
          let P = 0;
          P === g && (P = (P + 1) % 3);
          let A = P + 1;
          A === g && (A = (A + 1) % 3);
          const i = s.getInstance();
          i.a.copy(_[A]), i.b.copy(pt.end), i.c.copy(pt.start), en(i) || r.push(i), h.a.copy(_[P]), h.b.copy(pt.start), h.c.copy(pt.end), en(h) && (r.splice(c, 1), c--, l--);
        } else {
          const P = v.length >= 2 ? I[0] : v[0];
          if (P === 0) {
            let n = pt.start;
            pt.start = pt.end, pt.end = n;
          }
          const A = (P + 1) % 3, i = (P + 2) % 3, e = s.getInstance(), w = s.getInstance();
          _[A].distanceToSquared(pt.start) < _[i].distanceToSquared(pt.end) ? (e.a.copy(_[A]), e.b.copy(pt.start), e.c.copy(pt.end), w.a.copy(_[A]), w.b.copy(_[i]), w.c.copy(pt.start)) : (e.a.copy(_[i]), e.b.copy(pt.start), e.c.copy(pt.end), w.a.copy(_[A]), w.b.copy(_[i]), w.c.copy(pt.end)), h.a.copy(_[P]), h.b.copy(pt.end), h.c.copy(pt.start), en(e) || r.push(e), en(w) || r.push(w), en(h) && (r.splice(c, 1), c--, l--);
        }
      else f === 3 && console.warn("TriangleClipper: Coplanar clip not handled");
    }
  }
  reset() {
    this.triangles.length = 0, this.trianglePool.clear();
  }
}
class to {
  constructor() {
    this.coplanarSet = /* @__PURE__ */ new Map(), this.intersectionSet = /* @__PURE__ */ new Map(), this.edgeSet = /* @__PURE__ */ new Map(), this.ids = [];
  }
  add(t, o, r = !1) {
    const { intersectionSet: s, coplanarSet: c, ids: l } = this;
    s.has(t) || (s.set(t, []), l.push(t)), s.get(t).push(o), r && (c.has(t) || c.set(t, /* @__PURE__ */ new Set()), c.get(t).add(o));
  }
  addIntersectionEdge(t, o) {
    const { edgeSet: r } = this;
    r.has(t) || r.set(t, /* @__PURE__ */ new Set()), r.get(t).add(o);
  }
  getIntersectionEdges(t) {
    return this.edgeSet.get(t) || null;
  }
}
const Do = 0, Ro = 1, Ss = 2, Ts = 3, _s = 4, Vo = 5, No = 6, Ge = 1e-10, Is = 1e-15, Bs = 1e-10, Ps = 1e-10, no = new At(), In = new At(), eo = new U(), ro = new U(), oo = new U(), Xe = new Ae(), Dn = new U(), be = new U();
function Es(a, t) {
  a.getNormal(Dn), t.getNormal(be);
  const o = Dn.dot(be);
  if (Math.abs(1 - Math.abs(o)) >= Bs)
    return !1;
  const r = Dn.dot(a.a), s = Dn.dot(t.a);
  return Math.abs(r - s) < Ps;
}
function io(a, t, o, r) {
  let s = 0, c = 1;
  a.delta(eo);
  const l = [t.a, t.b, t.c];
  for (let h = 0; h < 3; h++) {
    const p = l[h], d = l[(h + 1) % 3];
    ro.subVectors(d, p), oo.crossVectors(o, ro), Xe.setFromNormalAndCoplanarPoint(oo, p);
    const y = Xe.distanceToPoint(a.start), f = Xe.normal.dot(eo);
    if (Math.abs(f) < Is) {
      if (y < -Ge)
        return null;
      continue;
    }
    const g = -y / f;
    if (f > 0 ? s = Math.max(s, g) : c = Math.min(c, g), s > c + Ge)
      return null;
  }
  return c - s < Ge ? null : (a.at(s, r.start), a.at(c, r.end), r);
}
function so(a, t, o) {
  let r = 0;
  a.getNormal(Dn), t.getNormal(be);
  const s = [t.a, t.b, t.c];
  for (let l = 0; l < 3; l++) {
    In.start.copy(s[l]), In.end.copy(s[(l + 1) % 3]);
    const h = io(In, a, Dn, no);
    h !== null && (r >= o.length && o.push(new At()), o[r].copy(h), r++);
  }
  const c = [a.a, a.b, a.c];
  for (let l = 0; l < 3; l++) {
    In.start.copy(c[l]), In.end.copy(c[(l + 1) % 3]);
    const h = io(In, t, be, no);
    h !== null && (r >= o.length && o.push(new At()), o[r].copy(h), r++);
  }
  return r;
}
const Bn = new ar(), ao = new Dt(), ae = new At(), We = [], ce = new gn(() => new At()), Pn = -1, En = 1, pe = -2, ye = 2, Hn = 0, cn = 1, dr = 2;
let ge = null;
function co(a) {
  ge = a;
}
function Fo(a, t, o = null) {
  a.getMidpoint(Bn.origin), a.getNormal(Bn.direction), o && (Bn.origin.applyMatrix4(o), Bn.direction.transformDirection(o));
  const r = t.raycastFirst(Bn, bo);
  return !!(r && Bn.direction.dot(r.face.normal) > 0) ? Pn : En;
}
function Cs(a, t) {
  const o = new to(), r = new to();
  return ce.clear(), ao.copy(a.matrixWorld).invert().multiply(t.matrixWorld), a.geometry.boundsTree.bvhcast(t.geometry.boundsTree, ao, {
    intersectsTriangles(s, c, l, h) {
      if (!en(s) && !en(c)) {
        const d = (Es(s, c) ? so(s, c, We) : 0) > 2;
        if (d || s.intersectsTriangle(c, ae, !0)) {
          const f = l, g = h;
          if (o.add(f, g, d), r.add(g, f, d), d) {
            const u = so(s, c, We);
            for (let v = 0; v < u; v++) {
              const I = ce.getInstance().copy(We[v]);
              o.addIntersectionEdge(f, I), r.addIntersectionEdge(g, I);
            }
          } else {
            const u = ce.getInstance().copy(ae), v = ce.getInstance().copy(ae);
            o.addIntersectionEdge(f, u), r.addIntersectionEdge(g, v);
          }
          ge && (ge.addEdge(ae), ge.addIntersectingTriangles(l, s, h, c));
        }
      }
      return !1;
    }
  }), { aIntersections: o, bIntersections: r };
}
function Lo(a, t, o = !1) {
  switch (a) {
    case Do:
      if (t === En || t === ye && !o)
        return cn;
      break;
    case Ro:
      if (o) {
        if (t === Pn)
          return Hn;
      } else if (t === En || t === pe)
        return cn;
      break;
    case Ss:
      if (o) {
        if (t === En || t === pe)
          return cn;
      } else if (t === Pn)
        return Hn;
      break;
    case _s:
      if (t === Pn)
        return Hn;
      if (t === En)
        return cn;
      break;
    case Ts:
      if (t === Pn || t === ye && !o)
        return cn;
      break;
    case Vo:
      if (!o && (t === En || t === pe))
        return cn;
      break;
    case No:
      if (!o && (t === Pn || t === ye))
        return cn;
      break;
    default:
      throw new Error(`Unrecognized CSG operation enum "${a}".`);
  }
  return dr;
}
class Ds {
  constructor(t) {
    this.triangle = new Bt().copy(t), this.intersects = {};
  }
  addTriangle(t, o) {
    this.intersects[t] = new Bt().copy(o);
  }
  getIntersectArray() {
    const t = [], { intersects: o } = this;
    for (const r in o)
      t.push(o[r]);
    return t;
  }
}
class lo {
  constructor() {
    this.data = {};
  }
  addTriangleIntersection(t, o, r, s) {
    const { data: c } = this;
    c[t] || (c[t] = new Ds(o)), c[t].addTriangle(r, s);
  }
  getTrianglesAsArray(t = null) {
    const { data: o } = this, r = [];
    if (t !== null)
      t in o && r.push(o[t].triangle);
    else
      for (const s in o)
        r.push(o[s].triangle);
    return r;
  }
  getTriangleIndices() {
    return Object.keys(this.data).map((t) => parseInt(t));
  }
  getIntersectionIndices(t) {
    const { data: o } = this;
    return o[t] ? Object.keys(o[t].intersects).map((r) => parseInt(r)) : [];
  }
  getIntersectionsAsArray(t = null, o = null) {
    const { data: r } = this, s = /* @__PURE__ */ new Set(), c = [], l = (h) => {
      if (r[h])
        if (o !== null)
          r[h].intersects[o] && c.push(r[h].intersects[o]);
        else {
          const p = r[h].intersects;
          for (const d in p)
            s.has(d) || (s.add(d), c.push(p[d]));
        }
    };
    if (t !== null)
      l(t);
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
    this.enabled = !1, this.triangleIntersectsA = new lo(), this.triangleIntersectsB = new lo(), this.intersectionEdges = [];
  }
  addIntersectingTriangles(t, o, r, s) {
    const { triangleIntersectsA: c, triangleIntersectsB: l } = this;
    c.addTriangleIntersection(t, o, r, s), l.addTriangleIntersection(r, s, t, o);
  }
  addEdge(t) {
    this.intersectionEdges.push(t.clone());
  }
  reset() {
    this.triangleIntersectsA.reset(), this.triangleIntersectsB.reset(), this.intersectionEdges = [];
  }
  init() {
    this.enabled && (this.reset(), co(this));
  }
  complete() {
    this.enabled && co(null);
  }
}
const Et = new Dt(), ln = new Dt(), It = new Dt(), nn = new Ho(), Ut = new Bt(), un = new Bt(), zt = new Bt(), mt = new Bt(), yn = [], Ht = [], le = /* @__PURE__ */ new Set(), uo = new U(), ho = new U(), fo = new gn(() => new Bt()), po = new U(), ue = [];
function Vs(a, t, o, r, s, c = {}) {
  const { useGroups: l = !0 } = c, { aIntersections: h, bIntersections: p } = Cs(a, t), d = [];
  let y = null, f;
  return f = l ? 0 : -1, go(a, t, h, o, !1, s, f), yo(a, t, h, o, !1, r, s, f), o.findIndex((u) => u !== No && u !== Vo) !== -1 && (s.forEach((u) => u.clearIndexMap()), f = l ? a.geometry.groups.length || 1 : -1, go(t, a, p, o, !0, s, f), yo(t, a, p, o, !0, r, s, f)), s.forEach((u) => u.clearIndexMap()), yn.length = 0, {
    groups: d,
    materials: y
  };
}
function yo(a, t, o, r, s, c, l, h = 0) {
  Et.copy(t.matrixWorld).invert().multiply(a.matrixWorld), ln.copy(Et).invert(), s ? It.copy(Et) : It.identity();
  const p = It.determinant() < 0;
  nn.getNormalMatrix(It).multiplyScalar(p ? -1 : 1);
  const d = a.geometry.groupIndices, y = a.geometry.index, f = a.geometry.attributes.position, g = t.geometry.boundsTree, u = t.geometry.index, v = t.geometry.attributes.position, I = o.ids;
  for (let _ = 0, P = I.length; _ < P; _++) {
    const A = I[_], i = h === -1 ? 0 : d[A] + h, e = 3 * A;
    let w = e + 0, n = e + 1, E = e + 2;
    y && (w = y.getX(w), n = y.getX(n), E = y.getX(E)), Ut.a.fromBufferAttribute(f, w), Ut.b.fromBufferAttribute(f, n), Ut.c.fromBufferAttribute(f, E), s && (Ut.a.applyMatrix4(Et), Ut.b.applyMatrix4(Et), Ut.c.applyMatrix4(Et)), c.reset(), c.initialize(Ut, w, n, E), ue.length = 0, fo.clear(), Ut.getNormal(ho);
    const T = o.coplanarSet.get(A);
    if (T)
      for (const M of T) {
        const B = 3 * M;
        let C = B + 0, D = B + 1, N = B + 2;
        u && (C = u.getX(C), D = u.getX(D), N = u.getX(N));
        const R = fo.getInstance();
        R.a.fromBufferAttribute(v, C), R.b.fromBufferAttribute(v, D), R.c.fromBufferAttribute(v, N), s || (R.a.applyMatrix4(ln), R.b.applyMatrix4(ln), R.c.applyMatrix4(ln)), ue.push(R);
      }
    if (c.addConstraintEdge) {
      const M = o.getIntersectionEdges(A);
      if (M)
        for (const B of M)
          c.addConstraintEdge(B);
      c.triangulate();
    } else {
      const B = o.intersectionSet.get(A);
      for (let C = 0, D = B.length; C < D; C++) {
        const N = B[C], R = T && T.has(N), F = 3 * N;
        let L = F + 0, k = F + 1, z = F + 2;
        u && (L = u.getX(L), k = u.getX(k), z = u.getX(z)), un.a.fromBufferAttribute(v, L), un.b.fromBufferAttribute(v, k), un.c.fromBufferAttribute(v, z), s || (un.a.applyMatrix4(ln), un.b.applyMatrix4(ln), un.c.applyMatrix4(ln)), c.splitByTriangle(un, R);
      }
    }
    const { triangles: x, triangleIndices: b = [], triangleConnectivity: S = [] } = c;
    for (let M = 0, B = l.length; M < B; M++)
      l[M].initInterpolatedAttributeData(a.geometry, It, nn, w, n, E);
    le.clear();
    for (let M = 0, B = x.length; M < B; M++) {
      if (le.has(M))
        continue;
      const C = x[M], D = s ? null : Et;
      let N = null;
      C.getMidpoint(uo);
      for (let R = 0, F = ue.length; R < F; R++) {
        const L = ue[R];
        if (L.containsPoint(uo)) {
          L.getNormal(po), N = ho.dot(po) > 0 ? ye : pe;
          break;
        }
      }
      N === null && (N = Fo(C, g, D)), yn.length = 0, Ht.length = 0;
      for (let R = 0, F = r.length; R < F; R++) {
        const L = Lo(r[R], N, s);
        L !== dr && (yn.push(L), Ht.push(l[R]));
      }
      if (Ht.length !== 0) {
        const R = [M];
        for (; R.length > 0; ) {
          const F = R.pop();
          if (le.has(F))
            continue;
          le.add(F);
          const L = b[F];
          let k = null, z = null, $ = null;
          L && (k = L[0], z = L[1], $ = L[2]);
          const H = x[F];
          Ut.getBarycoord(H.a, mt.a), Ut.getBarycoord(H.b, mt.b), Ut.getBarycoord(H.c, mt.c);
          for (let q = 0, G = Ht.length; q < G; q++) {
            const Q = Ht[q], W = yn[q] === Hn, X = p !== W;
            Q.appendInterpolatedAttributeData(i, mt.a, k, X), X ? (Q.appendInterpolatedAttributeData(i, mt.c, $, X), Q.appendInterpolatedAttributeData(i, mt.b, z, X)) : (Q.appendInterpolatedAttributeData(i, mt.b, z, X), Q.appendInterpolatedAttributeData(i, mt.c, $, X));
          }
        }
      }
    }
  }
  return I.length;
}
function go(a, t, o, r, s, c, l = 0) {
  Et.copy(t.matrixWorld).invert().multiply(a.matrixWorld), s ? It.copy(Et) : It.identity();
  const h = It.determinant() < 0;
  nn.getNormalMatrix(It).multiplyScalar(h ? -1 : 1);
  const p = t.geometry.boundsTree, d = a.geometry.groupIndices, y = a.geometry.index, g = a.geometry.attributes.position, u = [], v = a.geometry.halfEdges, I = new Set(o.ids), _ = yr(a.geometry);
  for (let P = 0; P < _ && I.size !== _; P++) {
    if (I.has(P))
      continue;
    I.add(P), u.push(P);
    const A = 3 * P;
    let i = A + 0, e = A + 1, w = A + 2;
    y && (i = y.getX(i), e = y.getX(e), w = y.getX(w)), zt.a.fromBufferAttribute(g, i), zt.b.fromBufferAttribute(g, e), zt.c.fromBufferAttribute(g, w), s && (zt.a.applyMatrix4(Et), zt.b.applyMatrix4(Et), zt.c.applyMatrix4(Et));
    const n = Fo(zt, p, s ? null : Et);
    yn.length = 0, Ht.length = 0;
    for (let E = 0, T = r.length; E < T; E++) {
      const x = Lo(r[E], n, s);
      x !== dr && (yn.push(x), Ht.push(c[E]));
    }
    for (; u.length > 0; ) {
      const E = u.pop();
      for (let T = 0; T < 3; T++) {
        const x = v.getSiblingTriangleIndex(E, T);
        x !== -1 && !I.has(x) && (u.push(x), I.add(x));
      }
      if (Ht.length !== 0) {
        const T = 3 * E;
        let x = T + 0, b = T + 1, S = T + 2;
        y && (x = y.getX(x), b = y.getX(b), S = y.getX(S));
        const M = l === -1 ? 0 : d[E] + l;
        if (zt.a.fromBufferAttribute(g, x), zt.b.fromBufferAttribute(g, b), zt.c.fromBufferAttribute(g, S), !en(zt))
          for (let B = 0, C = Ht.length; B < C; B++) {
            const D = Ht[B], F = yn[B] === Hn !== h;
            D.appendIndexFromGeometry(a.geometry, It, nn, M, x, F), F ? (D.appendIndexFromGeometry(a.geometry, It, nn, M, S, F), D.appendIndexFromGeometry(a.geometry, It, nn, M, b, F)) : (D.appendIndexFromGeometry(a.geometry, It, nn, M, b, F), D.appendIndexFromGeometry(a.geometry, It, nn, M, S, F));
          }
      }
    }
  }
}
function Ns(a) {
  return a = ~~a, a + 4 - a % 4;
}
class Fs {
  constructor(t, o = 500) {
    this.expansionFactor = 1.5, this.type = t, this.length = 0, this.array = null, this.setSize(o);
  }
  setType(t) {
    if (t === this.type)
      return;
    if (this.length !== 0)
      throw new Error("TypeBackedArray: Cannot change the type while there is used data in the buffer.");
    const o = this.array.buffer;
    this.array = new t(o), this.type = t;
  }
  setSize(t) {
    if (this.array && t === this.array.length)
      return;
    const o = this.type, r = Bo() ? SharedArrayBuffer : ArrayBuffer, s = new o(new r(Ns(t * o.BYTES_PER_ELEMENT)));
    this.array && s.set(this.array, 0), this.array = s;
  }
  expand() {
    const { array: t, expansionFactor: o } = this;
    this.setSize(t.length * o);
  }
  push(...t) {
    let { array: o, length: r } = this;
    r + t.length > o.length && (this.expand(), o = this.array);
    for (let s = 0, c = t.length; s < c; s++)
      o[r + s] = t[s];
    this.length += t.length;
  }
  clear() {
    this.length = 0;
  }
}
const _t = new U(), Ye = new U(), Ze = new U(), je = new U(), he = new qn(), Ls = new qn(), Us = new qn(), zs = new qn();
function Os(a, t, o, r, s, c = !1, l = !1) {
  return s.set(0, 0, 0, 0).addScaledVector(a, r.x).addScaledVector(t, r.y).addScaledVector(o, r.z), c && s.normalize(), l && s.multiplyScalar(-1), s;
}
function wo(a, t, o) {
  switch (t) {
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
class Qe extends Fs {
  get count() {
    return this.length / this.itemSize;
  }
  constructor(...t) {
    super(...t), this.itemSize = 1, this.normalized = !1;
  }
}
class ks {
  constructor() {
    this.attributeData = {}, this.groupIndices = [], this.forwardIndexMap = /* @__PURE__ */ new Map(), this.invertedIndexMap = /* @__PURE__ */ new Map(), this.interpolatedFields = {};
  }
  initFromGeometry(t, o) {
    this.clear();
    const { attributeData: r } = this, s = t.attributes;
    for (let c = 0, l = o.length; c < l; c++) {
      const h = o[c], p = s[h], d = p.array.constructor;
      r[h] || (r[h] = new Qe(d)), r[h].setType(d), r[h].itemSize = p.itemSize, r[h].normalized = p.normalized;
    }
    for (const c in r)
      o.includes(c) || delete r[c];
  }
  // init and cache all the attribute data for the given indices so we can use it to append interpolated attribute data
  initInterpolatedAttributeData(t, o, r, s, c, l) {
    const { attributeData: h, interpolatedFields: p } = this, { attributes: d } = t;
    for (const y in h) {
      const f = d[y];
      if (!f)
        throw new Error(`CSG Operations: Attribute ${y} not available on geometry.`);
      let g, u, v;
      if (y === "position" ? (g = Ye.fromBufferAttribute(f, s).applyMatrix4(o), u = Ze.fromBufferAttribute(f, c).applyMatrix4(o), v = je.fromBufferAttribute(f, l).applyMatrix4(o)) : y === "normal" ? (g = Ye.fromBufferAttribute(f, s).applyNormalMatrix(r), u = Ze.fromBufferAttribute(f, c).applyNormalMatrix(r), v = je.fromBufferAttribute(f, l).applyNormalMatrix(r)) : y === "tangent" ? (g = Ye.fromBufferAttribute(f, s).transformDirection(o), u = Ze.fromBufferAttribute(f, c).transformDirection(o), v = je.fromBufferAttribute(f, l).transformDirection(o)) : (g = Ls.fromBufferAttribute(f, s), u = Us.fromBufferAttribute(f, c), v = zs.fromBufferAttribute(f, l)), !p[y])
        p[y] = [g.clone(), u.clone(), v.clone()];
      else {
        const I = p[y];
        I[0].copy(g), I[1].copy(u), I[2].copy(v);
      }
    }
  }
  // push data from the given barycoord onto the geometry
  appendInterpolatedAttributeData(t, o, r = null, s = !1) {
    const { groupIndices: c, attributeData: l, interpolatedFields: h, forwardIndexMap: p, invertedIndexMap: d } = this;
    for (; c.length <= t; )
      c.push(new Qe(Uint32Array));
    const y = s ? d : p, f = c[t];
    if (r !== null && y.has(r))
      f.push(y.get(r));
    else {
      y.set(r, l.position.count), f.push(l.position.count);
      for (const g in h) {
        const u = l[g], v = g === "normal" || g === "tangent", I = s && v, _ = u.itemSize, [P, A, i] = h[g];
        Os(P, A, i, o, he, v, I), wo(he, _, u);
      }
    }
  }
  // append the given vertex index from the source geometry to this one
  appendIndexFromGeometry(t, o, r, s, c, l = !1) {
    const { groupIndices: h, attributeData: p, forwardIndexMap: d, invertedIndexMap: y } = this;
    for (; h.length <= s; )
      h.push(new Qe(Uint32Array));
    const f = l ? y : d, g = h[s];
    if (c !== null && f.has(c))
      g.push(f.get(c));
    else {
      f.set(c, p.position.count), g.push(p.position.count);
      const { attributes: u } = t;
      for (const v in p) {
        const I = p[v], _ = u[v];
        if (!_)
          throw new Error(`CSG Operations: Attribute ${v} not available on geometry.`);
        const P = _.itemSize;
        v === "position" ? (_t.fromBufferAttribute(_, c).applyMatrix4(o), I.push(_t.x, _t.y, _t.z)) : v === "normal" ? (_t.fromBufferAttribute(_, c).applyNormalMatrix(r), l && _t.multiplyScalar(-1), I.push(_t.x, _t.y, _t.z)) : v === "tangent" ? (_t.fromBufferAttribute(_, c).transformDirection(o), l && _t.multiplyScalar(-1), I.push(_t.x, _t.y, _t.z)) : (he.fromBufferAttribute(_, c), wo(he, P, I));
      }
    }
  }
  buildGeometry(t, o) {
    let r = !1;
    const { groupIndices: s, attributeData: c } = this, { attributes: l, index: h } = t;
    for (const y in c) {
      const f = c[y], { type: g, itemSize: u, normalized: v, length: I, count: _ } = f, P = f.array.buffer;
      let A = l[y];
      (!A || A.count < _ || A.array.type !== g) && (A = new de(new g(I), u, v), t.setAttribute(y, A), r = !0), A.array.set(new g(P, 0, I), 0), A.needsUpdate = !0;
    }
    const p = s.reduce((y, f) => f.count + y, 0);
    (!t.index || h.count < p || h.array.type !== Uint32Array) && (t.setIndex(new de(new Uint32Array(p), 1)), r = !0), t.clearGroups();
    let d = 0;
    for (let y = 0, f = Math.min(o.length, s.length); y < f; y++) {
      const { index: g, materialIndex: u } = o[y], { count: v } = s[g], I = s[g].array.buffer;
      v !== 0 && (t.index.array.set(new Uint32Array(I, 0, v), d), t.addGroup(d, v, u), d += v);
    }
    t.setDrawRange(0, d), t.boundsTree = null, t.boundingBox = null, t.boundingSphere = null, r && t.dispose();
  }
  clearIndexMap() {
    this.forwardIndexMap.clear(), this.invertedIndexMap.clear();
  }
  clear() {
    const { groupIndices: t, attributeData: o } = this;
    this.interpolatedFields = {};
    for (const r in o)
      o[r].clear();
    t.forEach((r) => {
      r.clear();
    }), this.clearIndexMap();
  }
}
function $s(a, t) {
  for (const o in a.attributes)
    t.includes(o) || (a.deleteAttribute(o), a.dispose());
  return a;
}
function Hs(a, t) {
  const o = [];
  for (let r = 0, s = a.length; r < s; r++) {
    const c = a[r], l = t[c.materialIndex];
    o.push({
      ...c,
      materialIndex: t.indexOf(l)
    });
  }
  return o;
}
function qs(a, t) {
  const o = [], r = /* @__PURE__ */ new Map();
  for (let s = 0, c = a.length; s < c; s++) {
    const l = a[s];
    r.has(l.materialIndex) || (r.set(l.materialIndex, o.length), o.push(t[l.materialIndex])), l.materialIndex = r.get(l.materialIndex);
  }
  return o;
}
function Gs(a) {
  for (let t = 0; t < a.length - 1; t++) {
    const o = a[t], r = a[t + 1];
    if (o.materialIndex === r.materialIndex) {
      const s = o.start, c = r.start + r.count;
      r.start = s, r.count = c - s, a.splice(t, 1), t--;
    }
  }
}
function vo(a, t) {
  let o = t;
  return Array.isArray(t) || (o = [], a.forEach((r) => {
    o[r.materialIndex] = t;
  })), o;
}
class Xs {
  get useCDTClipping() {
    return this.triangleSplitter instanceof Zr;
  }
  set useCDTClipping(t) {
    t !== this.useCDTClipping && (this.triangleSplitter = t ? new Zr() : new mr());
  }
  constructor() {
    this.triangleSplitter = new mr(), this.geometryBuilders = [], this.attributes = ["position", "uv", "normal"], this.useGroups = !0, this.consolidateGroups = !0, this.removeUnusedMaterials = !0, this.debug = new Rs();
  }
  getGroupRanges(t) {
    return !this.useGroups || t.groups.length === 0 ? [{ start: 0, count: 1 / 0, materialIndex: 0 }] : t.groups.map((r) => ({ ...r }));
  }
  evaluate(t, o, r, s = new xe()) {
    let c = !0;
    if (Array.isArray(r) || (r = [r]), Array.isArray(s) || (s = [s], c = !1), s.length !== r.length)
      throw new Error("Evaluator: operations and target array passed as different sizes.");
    t.prepareGeometry(), o.prepareGeometry();
    const {
      triangleSplitter: l,
      geometryBuilders: h,
      attributes: p,
      useGroups: d,
      consolidateGroups: y,
      removeUnusedMaterials: f,
      debug: g
    } = this;
    for (; h.length < s.length; )
      h.push(new ks());
    s.forEach((i, e) => {
      h[e].initFromGeometry(t.geometry, p), $s(i.geometry, p);
    }), g.init(), Vs(t, o, r, l, h, { useGroups: d }), g.complete();
    const u = this.getGroupRanges(t.geometry), v = vo(u, t.material), I = this.getGroupRanges(o.geometry), _ = vo(I, o.material);
    I.forEach((i) => i.materialIndex += v.length);
    const P = [...v, ..._];
    let A = [...u, ...I].map((i, e) => ({ ...i, index: e }));
    return d ? d && y && (A = Hs(A, P), A.sort((i, e) => i.materialIndex - e.materialIndex)) : A = [{ start: 0, count: 1 / 0, index: 0, materialIndex: 0 }], s.forEach((i, e) => {
      const w = i.geometry;
      h[e].buildGeometry(w, A), t.matrixWorld.decompose(i.position, i.quaternion, i.scale), i.updateMatrix(), i.matrixWorld.copy(t.matrixWorld), d ? (i.material = P, y && Gs(w.groups), f && (i.material = qs(w.groups, P))) : i.material = P[0];
    }), c ? s : s[0];
  }
  // TODO: fix
  evaluateHierarchy(t, o = new xe()) {
    t.updateMatrixWorld(!0);
    const r = (c, l) => {
      const h = c.children;
      for (let p = 0, d = h.length; p < d; p++) {
        const y = h[p];
        y.isOperationGroup ? r(y, l) : l(y);
      }
    }, s = (c) => {
      const l = c.children;
      let h = !1;
      for (let d = 0, y = l.length; d < y; d++) {
        const f = l[d];
        h = s(f) || h;
      }
      const p = c.isDirty();
      if (p && c.markUpdated(), h && !c.isOperationGroup) {
        let d;
        return r(c, (y) => {
          d ? d = this.evaluate(d, y, y.operation) : d = this.evaluate(c, y, y.operation);
        }), c._cachedGeometry = d.geometry, c._cachedMaterials = d.material, !0;
      } else
        return h || p;
    };
    return s(t), o.geometry = t._cachedGeometry, o.material = t._cachedMaterials, o;
  }
  reset() {
    this.triangleSplitter.reset();
  }
}
const fn = Math.PI * 2, pa = (a) => a * Math.PI / 180, wr = new V.Quaternion().setFromRotationMatrix(
  new V.Matrix4().set(0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 1)
), Ws = wr.clone().invert();
function ya(a, t, o = [0, 0, 0]) {
  const r = new V.Group();
  r.name = `${a}__Mount`, r.position.set(o[0], o[1], o[2]), r.quaternion.copy(Ws), t.add(r);
  const s = new V.Group();
  s.name = a, r.add(s);
  const c = new V.Group();
  return c.name = `${a}__Content`, c.quaternion.copy(wr), s.add(c), s.userData.canonicalContent = c, { mount: r, joint: s, content: c };
}
function ga(a) {
  return a.userData?.canonicalContent ?? a;
}
function Ys(a, t) {
  a.traverse((o) => {
    const r = o;
    if (!r.isMesh) return;
    r.userData.__baseCastShadow === void 0 && (r.userData.__baseCastShadow = r.castShadow);
    const s = !!r.userData.__baseCastShadow, c = String(r.userData?.componentId ?? ""), l = /hull|superstructure|bridge|funnel|derrick|accommodation|pontoon|column|deck_box|cargo|hangar/i.test(c) || /^TJ-(HULL|SUP|DREDGE-001|DREDGE-002|SPUD)/i.test(c), h = r.isInstancedMesh && r.count > 180, p = Array.isArray(r.material) ? r.material : r.material ? [r.material] : [];
    for (const d of p)
      if (d && d.isMeshPhysicalMaterial) {
        const y = d;
        y.userData.__baseClearcoat === void 0 && (y.userData.__baseClearcoat = y.clearcoat);
        const f = t === "high" ? y.userData.__baseClearcoat : 0;
        y.clearcoat !== f && (y.clearcoat = f, y.needsUpdate = !0);
      }
    if (t === "high") {
      r.castShadow = s;
      return;
    }
    if (t === "medium") {
      r.castShadow = s && !h && !/decal|detail|rail|boat/i.test(r.name);
      return;
    }
    r.castShadow = s && l && !h;
  });
}
function da(a, t) {
  if (!t.length)
    throw new Error("compactMeshMaterials requires at least one material");
  if (!a.groups || a.groups.length === 0)
    return { geometry: a, material: t[0] };
  const o = [], r = /* @__PURE__ */ new Map();
  for (const s of a.groups) {
    if (s.count <= 0) continue;
    const c = s.materialIndex ?? 0;
    let l = r.get(c);
    l === void 0 && (l = o.length, o.push(c), r.set(c, l));
  }
  if (o.length === 0)
    return { geometry: a, material: t[0] };
  if (o.length === 1)
    return a.clearGroups(), { geometry: a, material: t[o[0]] ?? t[0] };
  for (const s of a.groups) {
    const c = r.get(s.materialIndex ?? 0);
    c !== void 0 && (s.materialIndex = c);
  }
  return {
    geometry: a,
    material: o.map((s) => t[s] ?? t[0])
  };
}
function wa(a = "CONTRACT_FRAME") {
  const t = new V.Group();
  return t.name = a, t.quaternion.copy(wr), t;
}
function va(a) {
  const t = Math.max(0, Math.min(1, a));
  return t * t * (3 - 2 * t);
}
function xa(a, t, o = !0) {
  const r = a.length, s = [], c = [];
  for (let h = 0; h < r - 1; h++) {
    const p = a[h + 1] - a[h];
    s.push(p), c.push((t[h + 1] - t[h]) / (p || 1e-12));
  }
  const l = new Array(r).fill(0);
  l[0] = c[0], l[r - 1] = c[r - 2];
  for (let h = 1; h < r - 1; h++)
    if (c[h - 1] * c[h] <= 0) l[h] = 0;
    else {
      const p = 2 * s[h] + s[h - 1], d = s[h] + 2 * s[h - 1];
      l[h] = (p + d) / (p / c[h - 1] + d / c[h]);
    }
  return (h) => {
    if (o) {
      if (h <= a[0]) return t[0];
      if (h >= a[r - 1]) return t[r - 1];
    }
    let p = 0, d = r - 2;
    for (; p < d; ) {
      const u = p + d + 1 >> 1;
      a[u] <= h ? p = u : d = u - 1;
    }
    const y = Math.max(0, Math.min(1, (h - a[p]) / (s[p] || 1e-12))), f = y * y, g = f * y;
    return (2 * g - 3 * f + 1) * t[p] + (g - 2 * f + y) * s[p] * l[p] + (-2 * g + 3 * f) * t[p + 1] + (g - f) * s[p] * l[p + 1];
  };
}
function ba(a, t) {
  const o = Array.isArray(a) ? new V.Vector3(...a) : a.clone(), r = Array.isArray(t) ? new V.Vector3(...t) : t.clone();
  if (o.lengthSq() < 1e-16 || r.lengthSq() < 1e-16) return new V.Quaternion();
  if (o.normalize(), r.normalize(), o.dot(r) < -0.999999) {
    const c = Math.abs(o.x) < 0.8 ? new V.Vector3(1, 0, 0) : new V.Vector3(0, 1, 0), l = o.clone().cross(c).normalize();
    return new V.Quaternion().setFromAxisAngle(l, Math.PI);
  }
  return new V.Quaternion().setFromUnitVectors(o, r);
}
function Aa(a, t = "Z") {
  const o = Array.isArray(a) ? new V.Vector3(...a) : a.clone();
  if (o.lengthSq() < 1e-16) return new V.Quaternion();
  o.normalize();
  const r = t === "Z" ? o : o.clone().negate();
  let s = new V.Vector3(0, 1, 0);
  Math.abs(r.dot(s)) > 0.999 && (s = new V.Vector3(0, 0, 1));
  const c = new V.Vector3().crossVectors(s, r).normalize(), l = new V.Vector3().crossVectors(r, c).normalize();
  return new V.Quaternion().setFromRotationMatrix(new V.Matrix4().makeBasis(c, l, r));
}
function Zs(a) {
  const t = a.replace("#", ""), o = (r) => {
    const s = r / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return [o(parseInt(t.slice(0, 2), 16)), o(parseInt(t.slice(2, 4), 16)), o(parseInt(t.slice(4, 6), 16))];
}
function hn(a) {
  const t = a.linearRgb ?? (a.hex ? Zs(a.hex) : [0.8, 0.8, 0.8]), o = new V.Color().setRGB(t[0], t[1], t[2], V.LinearSRGBColorSpace), r = a.backfaceCull ? V.FrontSide : V.DoubleSide, s = {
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
    const l = a.emissiveRgb ?? t;
    c.emissive = new V.Color().setRGB(l[0], l[1], l[2], V.LinearSRGBColorSpace), c.emissiveIntensity = a.emissiveIntensity;
  }
  return c;
}
function js(a, t) {
  if (!a.length || !t.length) return t;
  const o = (f) => `${Math.round(f[0] * 1e6)},${Math.round(f[1] * 1e6)},${Math.round(f[2] * 1e6)}`, r = /* @__PURE__ */ new Map(), s = a.map((f) => {
    const g = o(f), u = r.get(g);
    if (u !== void 0) return u;
    const v = r.size;
    return r.set(g, v), v;
  }), c = r.size, l = /* @__PURE__ */ new Map(), h = t.map((f, g) => {
    const u = [];
    for (let v = 0; v < f.length; v++) {
      const I = s[f[v]], _ = s[f[(v + 1) % f.length]];
      if (I === _) continue;
      const P = Math.min(I, _) * c + Math.max(I, _);
      u.push(P);
      let A = l.get(P);
      A || (A = [], l.set(P, A)), A.push({ fi: g, ka: I, kb: _ });
    }
    return u;
  });
  if (!l.size) return t;
  const p = t.map((f) => [...f]), d = new Uint8Array(t.length), y = (f, g, u) => {
    for (let v = 0; v < f.length; v++) {
      const I = s[f[v]], _ = s[f[(v + 1) % f.length]];
      if (I === g && _ === u) return !0;
    }
    return !1;
  };
  for (let f = 0; f < t.length; f++) {
    if (d[f]) continue;
    d[f] = 1;
    const g = [f], u = [f];
    let v = !0;
    for (let i = 0; i < g.length; i++) {
      const e = g[i];
      for (const w of h[e]) {
        const n = l.get(w);
        if (n.length !== 2) {
          v = !1;
          continue;
        }
        const E = n[0].fi === e ? n[1] : n[0];
        d[E.fi] || (d[E.fi] = 1, y(p[e], E.ka, E.kb) && p[E.fi].reverse(), g.push(E.fi), u.push(E.fi));
      }
    }
    if (!v) {
      for (const i of u) p[i] = [...t[i]];
      continue;
    }
    const I = a[p[u[0]][0]][0], _ = a[p[u[0]][0]][1], P = a[p[u[0]][0]][2];
    let A = 0;
    for (const i of u) {
      const e = p[i], w = a[e[0]][0] - I, n = a[e[0]][1] - _, E = a[e[0]][2] - P;
      for (let T = 1; T < e.length - 1; T++) {
        const x = a[e[T]][0] - I, b = a[e[T]][1] - _, S = a[e[T]][2] - P, M = a[e[T + 1]][0] - I, B = a[e[T + 1]][1] - _, C = a[e[T + 1]][2] - P, D = b * C - S * B, N = S * M - x * C, R = x * B - b * M;
        A += (w * D + n * N + E * R) / 6;
      }
    }
    if (A < 0)
      for (const i of u) p[i].reverse();
  }
  return p;
}
function Uo(a, t) {
  let o = 0, r = 0, s = 0;
  for (let l = 0; l < t.length; l++) {
    const h = a[t[l]], p = a[t[(l + 1) % t.length]];
    o += (h[1] - p[1]) * (h[2] + p[2]), r += (h[2] - p[2]) * (h[0] + p[0]), s += (h[0] - p[0]) * (h[1] + p[1]);
  }
  const c = Math.hypot(o, r, s) || 1;
  return [o / c, r / c, s / c];
}
function Qs(a, t, o) {
  const r = new V.Vector3(o[0], o[1], o[2]), s = new V.Vector3(...a[t[0]]);
  let c = new V.Vector3(0, 0, 1);
  Math.abs(r.dot(c)) > 0.9 && (c = new V.Vector3(1, 0, 0));
  const l = new V.Vector3().crossVectors(c, r).normalize(), h = new V.Vector3().crossVectors(r, l).normalize(), p = [];
  for (let f = 0; f < t.length; f++) {
    const g = new V.Vector3(...a[t[f]]).sub(s);
    p.push(new V.Vector2(g.dot(l), g.dot(h)));
  }
  let d = 0;
  for (let f = 0; f < p.length; f++) {
    const g = p[f], u = p[(f + 1) % p.length];
    d += g.x * u.y - u.x * g.y;
  }
  const y = V.ShapeUtils.triangulateShape(p, []);
  if (!y.length) {
    const f = [];
    for (let g = 1; g + 1 < t.length; g++) f.push([0, g, g + 1]);
    return f;
  }
  return d < 0 ? y.map(([f, g, u]) => [f, u, g]) : y;
}
function Ma(a, t, o = {}) {
  const r = t.filter((A) => A.length >= 3);
  if (!a.length || !r.length) return new V.BufferGeometry();
  const s = (A) => Array.isArray(o.smooth) ? !!o.smooth[A] : !!o.smooth, c = (A) => o.matIndices ? o.matIndices[A] ?? 0 : 0, l = r.map((A) => Uo(a, A)), h = new Float64Array(a.length * 3);
  let p = !1;
  for (let A = 0; A < r.length; A++) {
    if (!s(A)) continue;
    p = !0;
    const i = r[A], [e, w, n] = l[A];
    for (let E = 0; E < i.length; E++) {
      const T = a[i[E]], x = a[i[(E + i.length - 1) % i.length]], b = a[i[(E + 1) % i.length]], S = x[0] - T[0], M = x[1] - T[1], B = x[2] - T[2], C = b[0] - T[0], D = b[1] - T[1], N = b[2] - T[2], R = Math.hypot(S, M, B), F = Math.hypot(C, D, N);
      if (R < 1e-12 || F < 1e-12) continue;
      const L = Math.max(-1, Math.min(1, (S * C + M * D + B * N) / (R * F))), k = Math.acos(L), z = i[E] * 3;
      h[z] += e * k, h[z + 1] += w * k, h[z + 2] += n * k;
    }
  }
  const d = new Float32Array(a.length * 3);
  if (p)
    for (let A = 0; A < a.length; A++) {
      const i = Math.hypot(h[A * 3], h[A * 3 + 1], h[A * 3 + 2]) || 1;
      d[A * 3] = h[A * 3] / i, d[A * 3 + 1] = h[A * 3 + 1] / i, d[A * 3 + 2] = h[A * 3 + 2] / i;
    }
  const y = /* @__PURE__ */ new Map(), f = /* @__PURE__ */ new Map();
  for (let A = 0; A < r.length; A++) {
    const i = c(A);
    let e = y.get(i);
    e || (e = { count: 0, cursor: 0 }, y.set(i, e));
    const w = r[A];
    if (w.length <= 4) e.count += (w.length - 2) * 3;
    else {
      const n = Qs(a, w, l[A]);
      f.set(A, n), e.count += n.length * 3;
    }
  }
  const g = new V.BufferGeometry();
  let u = 0;
  for (const A of [...y.keys()].sort((i, e) => i - e)) {
    const i = y.get(A);
    i.cursor = u, (y.size > 1 || A !== 0) && g.addGroup(u, i.count, A), u += i.count;
  }
  const v = new Float32Array(u * 3), I = new Float32Array(u * 3), _ = new Float32Array(u * 2), P = [0, 1, 2, 0, 2, 3];
  for (let A = 0; A < r.length; A++) {
    const i = r[A], e = l[A], w = s(A), n = c(A), E = y.get(n), T = o.uvs?.[A];
    let x = 0, b = 1, S = 8, M = 8;
    if (!T && o.surfaceTileM) {
      const D = Math.abs(e[0]), N = Math.abs(e[1]), R = Math.abs(e[2]);
      D >= N && D >= R ? (x = 1, b = 2) : N >= R && (b = 2);
      const F = typeof o.surfaceTileM == "function" ? o.surfaceTileM(n) : o.surfaceTileM;
      S = F[0], M = F[1];
    }
    const B = i.length > 4 ? f.get(A) : void 0, C = B ? B.length * 3 : (i.length - 2) * 3;
    for (let D = 0; D < C; D++) {
      const N = B ? B[Math.floor(D / 3)][D % 3] : P[D], R = i[N], F = a[R], L = E.cursor++, k = L * 3;
      v[k] = F[0], v[k + 1] = F[1], v[k + 2] = F[2], w ? (I[k] = d[R * 3], I[k + 1] = d[R * 3 + 1], I[k + 2] = d[R * 3 + 2]) : (I[k] = e[0], I[k + 1] = e[1], I[k + 2] = e[2]);
      const z = T?.[N];
      z ? (_[L * 2] = z[0], _[L * 2 + 1] = z[1]) : o.surfaceTileM && (_[L * 2] = F[x] / S, _[L * 2 + 1] = F[b] / M);
    }
  }
  return g.setAttribute("position", new V.BufferAttribute(v, 3)), g.setAttribute("normal", new V.BufferAttribute(I, 3)), g.setAttribute("uv", new V.BufferAttribute(_, 2)), g.computeBoundingSphere(), g;
}
function Sa(a, t, o, r) {
  const s = t[0] / 2, c = t[1] / 2, l = t[2] / 2, h = Math.min(o, s * 0.45, c * 0.45, l * 0.45);
  if (h <= 1e-6) {
    const _ = [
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
      verts: xo(_, a, r),
      faces: [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]
    };
  }
  const p = s - h, d = c - h, y = l - h, f = [], g = [
    [-1, -1, -1],
    [1, -1, -1],
    [1, 1, -1],
    [-1, 1, -1],
    [-1, -1, 1],
    [1, -1, 1],
    [1, 1, 1],
    [-1, 1, 1]
  ];
  for (const [_, P, A] of g)
    f.push([_ * p, P * c, A * l]), f.push([_ * s, P * d, A * l]), f.push([_ * s, P * c, A * y]);
  const u = (_, P) => _ * 3 + P, v = [
    // 6 inset faces
    [u(0, 2), u(3, 2), u(2, 2), u(1, 2)]
    // -Z? Wait: these are actually on ±Z if inset on Z? Wait: idx(k,2) has z=±iz, NOT ±hz!
  ];
  v.length = 0, v.push([u(0, 0), u(3, 0), u(3, 1), u(2, 1), u(2, 0), u(1, 0), u(1, 1), u(0, 1)].reverse()), v.length = 0, v.push([u(0, 1), u(0, 0), u(1, 0), u(1, 1), u(2, 1), u(2, 0), u(3, 0), u(3, 1)].reverse()), v.push([u(4, 1), u(4, 0), u(5, 0), u(5, 1), u(6, 1), u(6, 0), u(7, 0), u(7, 1)]), v.push([u(0, 0), u(0, 2), u(4, 2), u(4, 0), u(5, 0), u(5, 2), u(1, 2), u(1, 0)]), v.push([u(3, 0), u(2, 0), u(2, 2), u(6, 2), u(6, 0), u(7, 0), u(7, 2), u(3, 2)]), v.push([u(0, 2), u(0, 1), u(3, 1), u(3, 2), u(7, 2), u(7, 1), u(4, 1), u(4, 2)]), v.push([u(1, 1), u(1, 2), u(5, 2), u(5, 1), u(6, 1), u(6, 2), u(2, 2), u(2, 1)]), f.length = 0;
  for (const [_, P, A] of g)
    f.push([_ * s, P * d, A * y]), f.push([_ * p, P * c, A * y]), f.push([_ * p, P * d, A * l]);
  v.length = 0, v.push([u(0, 2), u(3, 2), u(2, 2), u(1, 2)]), v.push([u(4, 2), u(5, 2), u(6, 2), u(7, 2)]), v.push([u(0, 1), u(1, 1), u(5, 1), u(4, 1)]), v.push([u(3, 1), u(7, 1), u(6, 1), u(2, 1)]), v.push([u(0, 0), u(4, 0), u(7, 0), u(3, 0)]), v.push([u(1, 0), u(2, 0), u(6, 0), u(5, 0)]), v.push([u(0, 0), u(0, 2), u(0, 1)]), v.push([u(1, 0), u(1, 1), u(1, 2)]), v.push([u(2, 0), u(2, 2), u(2, 1)]), v.push([u(3, 0), u(3, 1), u(3, 2)]), v.push([u(4, 0), u(4, 1), u(4, 2)]), v.push([u(5, 0), u(5, 2), u(5, 1)]), v.push([u(6, 0), u(6, 1), u(6, 2)]), v.push([u(7, 0), u(7, 2), u(7, 1)]), v.push([u(0, 1), u(0, 2), u(1, 2), u(1, 1)]), v.push([u(3, 2), u(3, 1), u(2, 1), u(2, 2)]), v.push([u(4, 2), u(4, 1), u(5, 1), u(5, 2)]), v.push([u(7, 1), u(7, 2), u(6, 2), u(6, 1)]), v.push([u(0, 2), u(0, 0), u(3, 0), u(3, 2)]), v.push([u(1, 0), u(1, 2), u(2, 2), u(2, 0)]), v.push([u(4, 0), u(4, 2), u(7, 2), u(7, 0)]), v.push([u(5, 2), u(5, 0), u(6, 0), u(6, 2)]), v.push([u(0, 0), u(0, 1), u(4, 1), u(4, 0)]), v.push([u(1, 1), u(1, 0), u(5, 0), u(5, 1)]), v.push([u(3, 1), u(3, 0), u(7, 0), u(7, 1)]), v.push([u(2, 0), u(2, 1), u(6, 1), u(6, 0)]);
  const I = xo(f, a, r);
  return { verts: I, faces: js(I, v) };
}
function xo(a, t, o) {
  const r = new V.Vector3(), s = o instanceof V.Quaternion ? o : o ? new V.Quaternion().setFromRotationMatrix(new V.Matrix4().setFromMatrix3(o)) : null;
  return a.map((c) => (r.set(c[0], c[1], c[2]), s && r.applyQuaternion(s), [r.x + t[0], r.y + t[1], r.z + t[2]]));
}
function Ta(a, t, o, r = -1) {
  const s = a.map(() => [0, 0, 0]);
  for (const f of t) {
    const g = Uo(a, f);
    for (const u of f)
      s[u][0] += g[0], s[u][1] += g[1], s[u][2] += g[2];
  }
  const c = (r + 1) * 0.5 * o, l = (r - 1) * 0.5 * o, h = [];
  for (let f = 0; f < a.length; f++) {
    const g = Math.hypot(s[f][0], s[f][1], s[f][2]) || 1, u = s[f][0] / g, v = s[f][1] / g, I = s[f][2] / g;
    h.push([a[f][0] + u * c, a[f][1] + v * c, a[f][2] + I * c]);
  }
  const p = a.length;
  for (let f = 0; f < p; f++) {
    const g = Math.hypot(s[f][0], s[f][1], s[f][2]) || 1, u = s[f][0] / g, v = s[f][1] / g, I = s[f][2] / g;
    h.push([a[f][0] + u * l, a[f][1] + v * l, a[f][2] + I * l]);
  }
  const d = [], y = /* @__PURE__ */ new Map();
  for (const f of t) {
    d.push([...f]), d.push([...f].reverse().map((g) => g + p));
    for (let g = 0; g < f.length; g++) {
      const u = f[g], v = f[(g + 1) % f.length], I = `${v}_${u}`;
      y.has(I) ? y.delete(I) : y.set(`${u}_${v}`, [u, v]);
    }
  }
  for (const [f, g] of y.values())
    d.push([f, f + p, g + p, g]);
  return { verts: h, faces: d };
}
function _a(a, t = 0) {
  const o = a.index ? a.toNonIndexed() : a, r = o.getAttribute("position"), s = o.getAttribute("normal"), c = o.getAttribute("uv"), l = [], h = [], p = [], d = (v) => [
    r.getX(v),
    r.getY(v),
    r.getZ(v),
    s ? s.getX(v) : 0,
    s ? s.getY(v) : 0,
    s ? s.getZ(v) : 1,
    c ? c.getX(v) : 0,
    c ? c.getY(v) : 0
  ], y = (v) => {
    l.push(v[0], v[1], v[2]), h.push(v[3], v[4], v[5]), p.push(v[6], v[7]);
  }, f = (v, I, _) => {
    const P = v[3] + (I[3] - v[3]) * _, A = v[4] + (I[4] - v[4]) * _, i = v[5] + (I[5] - v[5]) * _, e = Math.hypot(P, A, i) || 1;
    return [
      v[0] + (I[0] - v[0]) * _,
      v[1] + (I[1] - v[1]) * _,
      t,
      P / e,
      A / e,
      i / e,
      v[6] + (I[6] - v[6]) * _,
      v[7] + (I[7] - v[7]) * _
    ];
  }, g = (v, I) => {
    const _ = [];
    for (let P = 0; P < v.length; P++) {
      const A = v[P], i = v[(P + 1) % v.length], e = A[2] - t, w = i[2] - t, n = I ? e >= -1e-7 : e <= 1e-7, E = I ? w >= -1e-7 : w <= 1e-7;
      n && E ? _.push(i) : n && !E ? _.push(f(A, i, e / (e - w || 1e-12))) : !n && E && (_.push(f(A, i, e / (e - w || 1e-12))), _.push(i));
    }
    for (let P = 1; P + 1 < _.length; P++)
      y(_[0]), y(_[P]), y(_[P + 1]);
  };
  for (let v = 0; v < r.count; v += 3) {
    const I = d(v), _ = d(v + 1), P = d(v + 2), A = I[2] - t, i = _[2] - t, e = P[2] - t;
    A >= 0 && i >= 0 && e >= 0 || A <= 0 && i <= 0 && e <= 0 ? (y(I), y(_), y(P)) : (g([I, _, P], !0), g([I, _, P], !1));
  }
  const u = new V.BufferGeometry();
  return u.setAttribute("position", new V.Float32BufferAttribute(l, 3)), u.setAttribute("normal", new V.Float32BufferAttribute(h, 3)), u.setAttribute("uv", new V.Float32BufferAttribute(p, 2)), u.computeBoundingSphere(), o !== a && o.dispose(), u;
}
function Ia(a, t, o) {
  const r = (d) => {
    const y = d.clone();
    return y.getAttribute("normal") || y.computeVertexNormals(), y.getAttribute("uv") || y.setAttribute("uv", new V.BufferAttribute(new Float32Array(y.getAttribute("position").count * 2), 2)), y;
  }, s = new xe(r(a)), c = new xe(r(t));
  s.updateMatrixWorld(), c.updateMatrixWorld();
  const l = new Xs();
  l.attributes = ["position", "normal"], l.useGroups = !1;
  const p = l.evaluate(s, c, o === "union" ? Do : Ro).geometry;
  return s.geometry.dispose(), c.geometry.dispose(), p;
}
function Ks(a) {
  let t = a >>> 0;
  return () => {
    t = t + 1831565813 >>> 0;
    let o = t;
    return o = Math.imul(o ^ o >>> 15, o | 1), o ^= o + Math.imul(o ^ o >>> 7, o | 61), ((o ^ o >>> 14) >>> 0) / 4294967296;
  };
}
function Ke(a, t, o, r) {
  const s = new V.DataTexture(a, t, o, V.RGBAFormat, V.UnsignedByteType);
  return s.wrapS = s.wrapT = V.RepeatWrapping, s.magFilter = V.LinearFilter, s.minFilter = V.LinearMipmapLinearFilter, s.generateMipmaps = !0, s.anisotropy = 8, s.colorSpace = r ? V.SRGBColorSpace : V.NoColorSpace, s.needsUpdate = !0, s;
}
const Rn = 4096, Je = (() => {
  const a = new Uint8Array(Rn + 1);
  for (let t = 0; t <= Rn; t++) {
    const o = t / Rn, r = o <= 31308e-7 ? o * 12.92 : 1.055 * o ** (1 / 2.4) - 0.055;
    a[t] = Math.round(255 * Math.min(1, Math.max(0, r)));
  }
  return a;
})();
function Ba(a, t, o, r, s, c = 0.65, l = 256) {
  const h = Ks(t.seed), p = [];
  for (const [R, F] of [[1, 0.5], [2, 0.27], [4, 0.13], [9, 0.07]])
    for (let L = 0; L < 5; L++) {
      const k = 1 + Math.floor(h() * (R + 1)), z = 1 + Math.floor(h() * (R + 1)), $ = h() * fn, H = new Float32Array(l), q = new Float32Array(l), G = new Float32Array(l), Q = new Float32Array(l);
      for (let O = 0; O < l; O++) {
        const W = fn * k * (O / l) + $, X = fn * z * (O / l);
        H[O] = Math.sin(W), q[O] = Math.cos(W), G[O] = Math.sin(X), Q[O] = Math.cos(X);
      }
      p.push({ amp: F / 5, su: H, cu: q, sv: G, cv: Q });
    }
  const d = p.length, y = new Float32Array(d), f = new Float32Array(d * l), g = new Float32Array(d * l);
  for (let R = 0; R < d; R++)
    y[R] = p[R].amp, f.set(p[R].su, R * l), g.set(p[R].cu, R * l);
  const [u, v] = t.panels_per_tile, I = 1 / l, _ = o[0], P = o[1], A = o[2], i = new Uint8Array(l * l * 4), e = new Uint8Array(l * l * 4), w = new Uint8Array(l * l * 4), n = new Float32Array(l * l), E = Math.round(r * 255), T = new Float32Array(d), x = new Float32Array(d), b = new Float32Array(l), S = new Float32Array(l);
  for (let R = 0; R < l; R++) {
    const F = R * I;
    b[R] = Math.sin(fn * F * 23), S[R] = Math.cos(fn * F * 23);
  }
  for (let R = 0; R < l; R++) {
    const F = R * I, L = v ? Math.exp(-((Math.sin(Math.PI * F * v) / 0.025) ** 2)) : 0, k = 0.1 * Math.floor(F * v), z = Math.sin(Math.PI * F), $ = z * z, H = fn * 0.035 * Math.sin(F * 5), q = Math.sin(H) * $, G = Math.cos(H) * $;
    for (let O = 0; O < d; O++)
      T[O] = y[O] * p[O].cv[R], x[O] = y[O] * p[O].sv[R];
    const Q = R * l;
    for (let O = 0; O < l; O++) {
      const W = O * I;
      let X = 0;
      for (let nt = 0; nt < d; nt++) {
        const it = nt * l + O;
        X += T[nt] * f[it] + x[nt] * g[it];
      }
      const Y = h() - 0.5, j = u ? Math.exp(-((Math.sin(Math.PI * (W * u + k)) / 0.025) ** 2)) : 0, gt = j > L ? j : L, tt = b[O] * G + S[O] * q, J = Q + O, Z = J * 4, K = 1 + t.color_variation * X + t.fine_color * Y + t.weld_color * gt + t.streak_color * tt, m = _ * K, Xt = P * K, ot = A * K;
      i[Z] = Je[Math.round(Math.min(1, Math.max(0, m)) * Rn)], i[Z + 1] = Je[Math.round(Math.min(1, Math.max(0, Xt)) * Rn)], i[Z + 2] = Je[Math.round(Math.min(1, Math.max(0, ot)) * Rn)], i[Z + 3] = 255;
      const et = Math.min(0.95, Math.max(0.05, s + t.rough_variation * X + 0.015 * Y + 0.025 * gt));
      e[Z] = 255, e[Z + 1] = Math.round(et * 255), e[Z + 2] = E, e[Z + 3] = 255, n[J] = t.height_m * (0.5 * X + 0.025 * Y + 0.4 * gt);
    }
  }
  const M = t.tile_m[0] * I, B = t.tile_m[1] * I, C = -0.5 / M, D = -0.5 / B;
  for (let R = 0; R < l; R++) {
    const F = (R + 1) % l * l, L = (R + l - 1) % l * l, k = R * l;
    for (let z = 0; z < l; z++) {
      const H = (k + z) * 4, q = (n[k + (z + 1) % l] - n[k + (z + l - 1) % l]) * C, G = (n[F + z] - n[L + z]) * D, Q = 127.5 / Math.hypot(q, G, 1);
      w[H] = Math.round(q * Q + 127.5), w[H + 1] = Math.round(G * Q + 127.5), w[H + 2] = Math.round(Q + 127.5), w[H + 3] = 255;
    }
  }
  a.map = Ke(i, l, l, !0);
  const N = Ke(e, l, l, !1);
  a.roughnessMap = N, a.metalnessMap = N, a.normalMap = Ke(w, l, l, !1), a.normalScale.set(c, c), a.color.setRGB(1, 1, 1), a.roughness = 1, a.metalness = 1, a.needsUpdate = !0;
}
function Js(a, t, o, r = {}) {
  if (typeof document > "u") return null;
  const s = document.createElement("canvas");
  s.width = a, s.height = t;
  const c = s.getContext("2d");
  if (!c) return null;
  o(c, a, t);
  const l = new V.CanvasTexture(s);
  return l.colorSpace = V.SRGBColorSpace, l.anisotropy = 8, r.clamp && (l.wrapS = V.ClampToEdgeWrapping, l.wrapT = V.ClampToEdgeWrapping), l;
}
function Pa(a, t, o, r, s, c, l, h, p, d = 0.025, y = 24, f = 6) {
  const g = Math.min(96, a.maxWidth / Math.max(c, l)), u = Math.max(128, Math.round(c * g)), v = Math.max(64, Math.round(l * g)), I = a.get(["hull", u, v, l, h], () => Js(u, v, (x) => {
    x.clearRect(0, 0, u, v), x.textAlign = "center", x.textBaseline = "middle";
    for (const b of h)
      x.fillStyle = b.color ?? "#f0efe2", x.font = `${b.weight ? b.weight + " " : ""}${Math.round(b.sizePx * (v / l))}px ${b.font}`, x.save(), x.translate(u / 2, b.yFrac * v), x.scale(b.scaleX ?? 1, 1), x.fillText(b.text, 0, 0), x.restore();
  }, { clamp: !0 })), _ = new V.MeshStandardMaterial({
    name: `${t}.mat`,
    color: 16777215,
    transparent: !0,
    alphaTest: 0.2,
    roughness: 0.5,
    polygonOffset: !0,
    polygonOffsetFactor: -2,
    side: V.DoubleSide,
    ...I ? { map: I } : { opacity: 0 }
  }), P = r - c / 2, A = r + c / 2, i = s - l / 2, e = [], w = [], n = [];
  for (let x = 0; x <= y; x++) {
    const b = P + c * x / y;
    for (let S = 0; S <= f; S++) {
      const M = i + l * S / f, B = o * (p(b, M) + d);
      e.push(b, B, M), w.push(o > 0 ? (A - b) / c : (b - P) / c, (M - i) / l);
    }
  }
  for (let x = 0; x < y; x++)
    for (let b = 0; b < f; b++) {
      const S = x * (f + 1) + b, M = (x + 1) * (f + 1) + b;
      o > 0 ? n.push(S, M + 1, M, S, S + 1, M + 1) : n.push(S, M, M + 1, S, M + 1, S + 1);
    }
  const E = new V.BufferGeometry();
  E.setAttribute("position", new V.Float32BufferAttribute(e, 3)), E.setAttribute("uv", new V.Float32BufferAttribute(w, 2)), E.setIndex(n), E.computeVertexNormals();
  const T = new V.Mesh(E, _);
  return T.name = t, T;
}
function Ea(a, t, o, r) {
  const s = new V.InstancedMesh(t, o, r.length);
  s.name = a, s.castShadow = !0, s.receiveShadow = !0;
  for (let c = 0; c < r.length; c++) s.setMatrixAt(c, r[c]);
  return s.instanceMatrix.needsUpdate = !0, s.computeBoundingSphere(), s;
}
function Ca(a, t, o, r, s) {
  const c = new V.Vector3(...a), l = new V.Vector3(...t), h = l.clone().sub(c);
  if (h.lengthSq() < 1e-14) return { verts: [], faces: [] };
  h.normalize();
  const p = Math.abs(h.z) < 0.9 ? new V.Vector3(0, 0, 1) : new V.Vector3(1, 0, 0), d = new V.Vector3().crossVectors(h, p).normalize(), y = new V.Vector3().crossVectors(h, d), f = [];
  for (const [u, v] of [[c, o], [l, r]])
    for (let I = 0; I < s; I++) {
      const _ = fn * I / s, P = Math.cos(_) * v, A = Math.sin(_) * v;
      f.push([u.x + d.x * P + y.x * A, u.y + d.y * P + y.y * A, u.z + d.z * P + y.z * A]);
    }
  const g = [
    Array.from({ length: s }, (u, v) => s - 1 - v),
    Array.from({ length: s }, (u, v) => s + v)
  ];
  for (let u = 0; u < s; u++) {
    const v = (u + 1) % s;
    g.push([u, v, v + s, u + s]);
  }
  return { verts: f, faces: g };
}
function Da(a) {
  const t = [...a.channels];
  return {
    coordinateFrame: "canonical-scene-z-bow-x-port-y-up",
    propulsionAnchors: a.propulsionAnchors.map((r) => ({ ...r })),
    listChannels: () => [...t],
    setChannel: (r, s) => a.onChannel(r, s),
    applyTelemetry: (r) => {
      r.faultComponentIds !== void 0 && a.registry.setFaultHighlight(r.faultComponentIds), typeof r.cargoLoadRatio == "number" && Number.isFinite(r.cargoLoadRatio) && a.onCargoLoadRatio?.(r.cargoLoadRatio), a.onTelemetry(r);
    },
    setCargoLoadRatio: (r) => {
      Number.isFinite(r) && a.onCargoLoadRatio?.(r);
    },
    setQualityTier: (r) => {
      br(a.root, r), Ys(a.root, r), a.onQualityTier?.(r);
    },
    setDetailTier: (r) => br(a.root, r),
    setFaultHighlight: (r) => {
      a.registry.setFaultHighlight(r);
    }
  };
}
function ms(a) {
  if (typeof document > "u") return null;
  const t = a.image;
  if (!t?.data || !t.width || !t.height) return null;
  const o = document.createElement("canvas");
  o.width = t.width, o.height = t.height;
  const r = o.getContext("2d");
  if (!r) return null;
  const s = new Uint8ClampedArray(t.width * t.height * 4);
  if (t.data.length === s.length)
    s.set(t.data);
  else
    return null;
  r.putImageData(new ImageData(s, t.width, t.height), 0, 0);
  const c = new V.CanvasTexture(o);
  return c.wrapS = a.wrapS, c.wrapT = a.wrapT, c.repeat.copy(a.repeat), c.offset.copy(a.offset), c.center.copy(a.center), c.rotation = a.rotation, c.flipY = a.flipY, c.colorSpace = a.colorSpace, c.needsUpdate = !0, c;
}
async function Ra(a) {
  const { GLTFExporter: t } = await import("three/examples/jsm/exporters/GLTFExporter.js"), o = new t();
  a.root.updateMatrixWorld(!0);
  const r = [], s = /* @__PURE__ */ new Map(), c = ["map", "normalMap", "roughnessMap", "metalnessMap", "emissiveMap", "aoMap"];
  a.root.traverse((l) => {
    const h = l.material;
    if (!h) return;
    const p = Array.isArray(h) ? h : [h];
    for (const d of p) {
      const y = d;
      for (const f of c) {
        const g = y[f];
        if (g instanceof V.DataTexture) {
          let u = s.get(g);
          if (!u) {
            const v = ms(g);
            if (!v) continue;
            u = v, s.set(g, u);
          }
          r.push({ mat: y, slot: f, orig: g }), y[f] = u;
        }
      }
    }
  });
  try {
    const l = await o.parseAsync(a.root, { binary: !0 });
    if (l instanceof ArrayBuffer)
      return l;
    const h = JSON.stringify(l);
    return new TextEncoder().encode(h).buffer;
  } finally {
    for (const l of r) l.mat[l.slot] = l.orig;
    for (const l of s.values()) l.dispose();
  }
}
function Va() {
  const a = hn({
    name: "INT_ENGINE_STEEL",
    linearRgb: [0.22, 0.27, 0.33],
    metalness: 0.72,
    roughness: 0.34,
    backfaceCull: !1
  }), t = hn({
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
    copper: t,
    gold: o,
    teal: r,
    red: s,
    amber: c,
    cryo: l,
    materials: [a, t, o, r, s, c, l]
  };
}
function St(a, t, o, r, s) {
  const c = new V.BoxGeometry(o[0], o[1], o[2]), l = new V.Mesh(c, r);
  return l.position.set(t[0], t[1], t[2]), l.castShadow = !0, l.receiveShadow = !0, a.add(l), l;
}
const ta = new V.Vector3(0, 1, 0);
function jt(a, t, o, r, s, c, l = 14) {
  const h = new V.Vector3(t[0], t[1], t[2]), p = new V.Vector3(o[0], o[1], o[2]), d = p.clone().sub(h), y = d.length();
  if (y < 1e-4) return null;
  const f = c ?? r, g = new V.CylinderGeometry(f, r, y, l), u = new V.Mesh(g, s);
  u.position.copy(h).add(p).multiplyScalar(0.5);
  const v = d.divideScalar(y);
  return u.quaternion.setFromUnitVectors(ta, v), u.castShadow = !0, u.receiveShadow = !0, a.add(u), u;
}
function na(a, t, o, r, s, c, l = 28) {
  const h = new V.Shape();
  h.absarc(0, 0, o, 0, Math.PI * 2, !1);
  const p = new V.Path();
  p.absarc(0, 0, Math.max(0.05, r), 0, Math.PI * 2, !0), h.holes.push(p);
  const d = new V.ExtrudeGeometry(h, {
    depth: s,
    bevelEnabled: !1,
    curveSegments: l
  });
  d.rotateX(-Math.PI / 2), d.translate(0, -s * 0.5, 0);
  const y = new V.Mesh(d, c);
  return y.position.set(t[0], t[1], t[2]), y.castShadow = !0, y.receiveShadow = !0, a.add(y), y;
}
function Na(a, t, o, r, s) {
  const [c, l, h] = t, p = o * 1.15 * r, d = h + 1.1 * r;
  St(a, [c, l - 1.1 * r, h], [3.2 * r, 0.5 * r, p + 4.4 * r], s.steel), St(a, [c, l + 0.1 * r, d], [2.2 * r, 2 * r, p], s.steel);
  for (let g = 0; g < o; g++) {
    const u = d - p * 0.4 + g * (p * 0.8 / Math.max(1, o - 1));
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
  const y = d - p * 0.5 - 2.6 * r, f = d - p * 0.5 - 0.2 * r;
  jt(a, [c, l + 0.2 * r, y], [c, l + 0.2 * r, f], 1.25 * r, s.copper, void 0, 16), St(a, [c, l + 1.65 * r, (y + f) * 0.5], [1.4 * r, 0.45 * r, 1.8 * r], s.gold);
}
function Fa(a, t, o, r = 1) {
  const [s, c, l] = t;
  St(a, [s, c - 0.9 * r, l], [2.8 * r, 0.45 * r, 9.4 * r], o.steel), jt(a, [s, c + 0.35 * r, l - 3.6 * r], [s, c + 0.35 * r, l + 3.6 * r], 1.15 * r, o.steel, 1 * r, 18), jt(a, [s, c + 0.35 * r, l - 2.2 * r], [s, c + 0.35 * r, l + 1.8 * r], 1.26 * r, o.copper, void 0, 16), St(a, [s, c + 1.8 * r, l + 0.8 * r], [2 * r, 1.2 * r, 2.2 * r], o.gold), jt(a, [s, c + 1.4 * r, l - 1.5 * r], [s, c + 4.4 * r, l - 1.5 * r], 0.82 * r, o.amber, void 0, 14);
}
function La(a, t, o, r, s) {
  const [c, l, h] = t, [p, d, y] = r;
  St(a, [c, l - d * 0.34, h], [p, d * 0.32, y], s.steel), St(a, [c, l + d * 0.05, h], [p * 0.82, d * 0.46, y * 0.92], s.steel), jt(
    a,
    [c + p * 0.42, l + d * 0.12, h - y * 0.42],
    [c + p * 0.42, l + d * 0.12, h + y * 0.42],
    p * 0.12,
    s.amber,
    void 0,
    14
  );
  for (let f = 0; f < o; f++) {
    const g = h - y * 0.41 + f * (y * 0.82 / Math.max(1, o - 1)), u = Math.min(p * 0.24, y / o * 0.36);
    jt(a, [c, l + d * 0.28, g], [c, l + d * 0.5, g], u, s.copper, void 0, 14), St(a, [c, l + d * 0.54, g], [u * 1.4, d * 0.08, u * 1.4], s.gold);
  }
}
function Ua(a, t, o, r, s) {
  const [c, l, h] = t, [p, d, y] = o;
  St(a, [c, l, h], [p, d, y], r.steel), St(a, [c, l + d * 0.5 + 0.16, h], [p * 0.88, 0.28, y * 0.88], s ?? r.amber), St(a, [c, l + d * 0.1, h + y * 0.5 + 0.1], [p * 0.72, d * 0.25, 0.18], r.teal);
}
function za(a, t, o, r) {
  const [s, c, l] = t;
  St(a, [s, c, l], [3.6 * o, 1.8 * o, 3.6 * o], r.steel), na(a, [s, c + 1.35 * o, l], 1.55 * o, 1.15 * o, 0.75 * o, r.teal, 28), jt(
    a,
    [s, c + 0.9 * o, l],
    [s, c + 2.3 * o, l],
    0.45 * o,
    r.red,
    void 0,
    14
  );
}
function Oa(a, t, o, r) {
  const [s, c, l] = t, [h, p, d] = o;
  St(a, [s, c, l], [h, p, d], r.steel), St(a, [s, c + p * 0.5 + 0.2, l], [h * 0.88, 0.36, d * 0.86], r.red), St(a, [s, c + p * 0.15, l + d * 0.5 + 0.12], [h * 0.78, p * 0.24, 0.22], r.teal);
}
function ka(a, t) {
  if (!a) return null;
  t.updateMatrixWorld(!0), a.updateMatrixWorld(!0);
  const o = new V.Vector3();
  return a.getWorldPosition(o), t.worldToLocal(o);
}
function $a(a, t, o) {
  const r = /* @__PURE__ */ new Map();
  for (const s of o) {
    const c = new V.Group();
    c.name = s.id, a.add(c), r.set(s.id, c);
  }
  return r;
}
function Ha(a, t, o) {
  for (const r of t) {
    const s = o.get(r.id);
    s && a.register(r.id, r.label, r.category, s, r.explode, void 0, "teaching-internal");
  }
}
export {
  $a as A,
  Na as B,
  Ua as C,
  jt as D,
  ka as E,
  na as F,
  St as G,
  Oa as H,
  za as I,
  Ha as J,
  oa as K,
  ia as L,
  ve as M,
  Ba as N,
  _a as O,
  fa as P,
  va as Q,
  Ta as R,
  la as S,
  fn as T,
  Pa as U,
  La as V,
  Xs as W,
  xe as X,
  Ro as Y,
  Fa as Z,
  Js as a,
  Ma as b,
  da as c,
  Ea as d,
  Ra as e,
  qo as f,
  ya as g,
  Ia as h,
  wa as i,
  ra as j,
  ua as k,
  Da as l,
  hn as m,
  ha as n,
  js as o,
  xa as p,
  aa as q,
  sa as r,
  ca as s,
  Sa as t,
  Ca as u,
  ba as v,
  pa as w,
  ga as x,
  Aa as y,
  Va as z
};
