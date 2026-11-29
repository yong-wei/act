import * as z from "three";
import { toCreasedNormals as C } from "three/examples/jsm/utils/BufferGeometryUtils.js";
function v(t, a) {
  const f = [];
  a && f.push([0, t.d[1]]), f.push([t.d[0], t.d[1]]);
  for (let h = 0; h < t.l.length; h += 2) f.push([t.l[h], t.l[h + 1]]);
  return f;
}
function y(t, a, f, h) {
  const u = f[0] - a[0], o = f[1] - a[1], r = f[2] - a[2], e = h[0] - a[0], c = h[1] - a[1], s = h[2] - a[2], p = o * s - r * c, n = r * e - u * s, l = u * c - o * e;
  p * p + n * n + l * l < 1e-14 || t.push(a[0], a[1], a[2], f[0], f[1], f[2], h[0], h[1], h[2]);
}
function F(t, a) {
  const f = [], h = [], u = (o, r) => {
    const e = (a - o[1]) / (r[1] - o[1]);
    return [o[0] + (r[0] - o[0]) * e, a, o[2] + (r[2] - o[2]) * e];
  };
  for (let o = 0; o < t.length; o += 9) {
    const r = [
      [t[o], t[o + 1], t[o + 2]],
      [t[o + 3], t[o + 4], t[o + 5]],
      [t[o + 6], t[o + 7], t[o + 8]]
    ], e = r.map((d) => d[1] >= a ? 1 : -1);
    if (e[0] === e[1] && e[1] === e[2]) {
      y(e[0] > 0 ? f : h, r[0], r[1], r[2]);
      continue;
    }
    let c = 0;
    e[1] !== e[0] && e[1] !== e[2] ? c = 1 : e[2] !== e[0] && e[2] !== e[1] && (c = 2);
    const s = r[c], p = r[(c + 1) % 3], n = r[(c + 2) % 3], l = u(s, p), i = u(s, n), g = e[c] > 0 ? f : h, m = e[c] > 0 ? h : f;
    y(g, s, l, i), y(m, l, p, n), y(m, l, n, i);
  }
  return { above: f, below: h };
}
function E(t, a) {
  const f = t.reduce((e, c) => e + c.length, 0), h = new Float32Array(f), u = new z.BufferGeometry();
  let o = 0;
  t.forEach((e, c) => {
    h.set(e, o), u.addGroup(o / 3, e.length / 3, c), o += e.length;
  }), u.setAttribute("position", new z.BufferAttribute(h, 3));
  const r = C(u, a * Math.PI / 180);
  return r.computeBoundingBox(), r.computeBoundingSphere(), r;
}
function P(t, a, f, h, u) {
  const o = (e) => typeof a == "number" ? a : a(e[0], e[1]);
  if (t.length < 3) return;
  const r = z.ShapeUtils.triangulateShape(t.map(([e, c]) => new z.Vector2(e, c)), []);
  for (const [e, c, s] of r) {
    const p = f(o(t[e]), t[e][0], t[e][1]), n = f(o(t[c]), t[c][0], t[c][1]), l = f(o(t[s]), t[s][0], t[s][1]), [i, g] = t[e], [m, d] = t[c], [w, b] = t[s];
    (m - i) * (b - g) - (d - g) * (w - i) > 0 === h ? y(u, p, n, l) : y(u, p, l, n);
  }
}
function N(t, a) {
  const { toScene: f } = a, h = a.deckCap ?? !0, u = t.map((c) => v(c, h)), o = [];
  for (let c = 0; c < t.length - 1; c++) {
    const s = t[c].x, p = t[c + 1].x, n = u[c], l = u[c + 1], i = Math.min(n.length, l.length);
    for (let g = 0; g < i - 1; g++)
      for (const m of [1, -1]) {
        const d = f(s, m * n[g][0], n[g][1]), w = f(p, m * l[g][0], l[g][1]), b = f(s, m * n[g + 1][0], n[g + 1][1]), x = f(p, m * l[g + 1][0], l[g + 1][1]);
        m > 0 ? (y(o, d, w, b), y(o, w, x, b)) : (y(o, d, b, w), y(o, w, b, x));
      }
  }
  if (a.transomX) {
    const c = u[0], s = t[0].x, p = a.transomX;
    for (let n = 0; n < c.length - 1; n++)
      for (const l of [1, -1]) {
        const i = f(p(c[n][1]), l * c[n][0], c[n][1]), g = f(s, l * c[n][0], c[n][1]), m = f(p(c[n + 1][1]), l * c[n + 1][0], c[n + 1][1]), d = f(s, l * c[n + 1][0], c[n + 1][1]);
        l > 0 ? (y(o, i, g, m), y(o, g, d, m)) : (y(o, i, m, g), y(o, g, m, d));
      }
  }
  for (const [c, s] of [[0, !1], [t.length - 1, !0]]) {
    const p = u[c], n = [...p.map((i) => [i[0], i[1]])];
    for (let i = p.length - 1; i >= 0; i--) p[i][0] > 1e-6 && n.push([-p[i][0], p[i][1]]);
    const l = n.filter((i, g) => g === 0 || Math.hypot(i[0] - n[g - 1][0], i[1] - n[g - 1][1]) > 1e-5);
    P(l, c === 0 && a.transomX ? (i, g) => a.transomX(g) : t[c].x, f, s, o);
  }
  const { above: r, below: e } = F(o, a.waterlineSceneY ?? 0);
  return E([r, e], a.creaseAngleDeg ?? 28);
}
function O(t, a, f) {
  let h = 0;
  for (; h < t.length - 2 && t[h + 1].x < a; ) h++;
  const u = t[h], o = t[h + 1], r = o.x - u.x < 1e-9 ? 0 : Math.min(1, Math.max(0, (a - u.x) / (o.x - u.x))), e = v(u, !1), c = v(o, !1), s = Math.min(e.length, c.length), p = [];
  for (let n = 0; n < s; n++) p.push([e[n][0] + (c[n][0] - e[n][0]) * r, e[n][1] + (c[n][1] - e[n][1]) * r]);
  for (let n = 0; n < p.length - 1; n++) {
    const [l, i] = p[n], [g, m] = p[n + 1];
    if ((f - i) * (f - m) <= 0 && Math.abs(m - i) > 1e-9)
      return l + (f - i) / (m - i) * (g - l);
  }
  return null;
}
function j(t, a) {
  if (a <= t[0].x) return [t[0].d[0], t[0].d[1]];
  for (let h = 0; h < t.length - 1; h++) {
    const u = t[h], o = t[h + 1];
    if (a >= u.x && a <= o.x) {
      const r = o.x - u.x < 1e-9 ? 0 : (a - u.x) / (o.x - u.x);
      return [u.d[0] + (o.d[0] - u.d[0]) * r, u.d[1] + (o.d[1] - u.d[1]) * r];
    }
  }
  const f = t[t.length - 1];
  return [f.d[0], f.d[1]];
}
function R(t, a, f, h, u = 0.012, o = 0) {
  const r = [a, ...t.map((s) => s.x).filter((s) => s > a + 1e-4 && s < f - 1e-4), f], e = [];
  for (let s = 0; s < r.length - 1; s++) {
    const [p, n] = j(t, r[s] + 1e-5), [l, i] = j(t, r[s + 1] - 1e-5), g = Math.max(5e-3, p - o), m = Math.max(5e-3, l - o), d = h(r[s], g, n + u), w = h(r[s], -g, n + u), b = h(r[s + 1], m, i + u), x = h(r[s + 1], -m, i + u);
    y(e, w, x, d), y(e, x, b, d);
  }
  const c = new z.BufferGeometry();
  return c.setAttribute("position", new z.BufferAttribute(new Float32Array(e), 3)), c.computeVertexNormals(), c;
}
function q(t) {
  const a = t.y.length, f = (u) => t.z[0] + (t.z[1] - t.z[0]) * (1 - Math.cos(Math.PI * u / (a - 1))) / 2, h = [];
  for (let u = 0; u < a; u++) h.push(t.y[u], f(u));
  for (let u = a - 2; u >= 1; u--) h.push(-t.y[u], f(u));
  return { x: t.x, p: h };
}
function D(t, a, f = 40) {
  const h = [], u = (o) => {
    let r = 0, e = 0;
    const c = o.p.length / 2;
    for (let s = 0; s < o.p.length; s += 2)
      r += o.p[s], e += o.p[s + 1];
    return [r / c, e / c];
  };
  for (let o = 0; o < t.length - 1; o++) {
    const r = t[o], e = t[o + 1], c = Math.min(r.p.length, e.p.length) / 2, [s, p] = u(r);
    for (let n = 0; n < c; n++) {
      const l = (n + 1) % c;
      if (Math.abs(r.p[2 * n]) < 1e-4 && Math.abs(r.p[2 * l]) < 1e-4 && Math.abs(e.p[2 * n]) < 1e-4 && Math.abs(e.p[2 * l]) < 1e-4) continue;
      const i = a(r.x, r.p[2 * n], r.p[2 * n + 1]), g = a(e.x, e.p[2 * n], e.p[2 * n + 1]), m = a(r.x, r.p[2 * l], r.p[2 * l + 1]), d = a(e.x, e.p[2 * l], e.p[2 * l + 1]), w = (r.p[2 * n] + r.p[2 * l]) / 2 - s, b = (r.p[2 * n + 1] + r.p[2 * l + 1]) / 2 - p, x = r.p[2 * l] - r.p[2 * n];
      -(r.p[2 * l + 1] - r.p[2 * n + 1]) * w + x * b > 0 ? (y(h, i, g, m), y(h, g, d, m)) : (y(h, i, m, g), y(h, g, m, d));
    }
  }
  for (const [o, r] of [[t[0], !1], [t[t.length - 1], !0]]) {
    const e = [];
    for (let s = 0; s < o.p.length; s += 2) e.push([o.p[s], o.p[s + 1]]);
    const c = e.filter((s, p) => p === 0 || Math.hypot(s[0] - e[p - 1][0], s[1] - e[p - 1][1]) > 1e-5);
    c.length >= 3 && P(c, o.x, a, r, h);
  }
  return E([h], f);
}
function I(t, a) {
  const f = /* @__PURE__ */ new Map(), h = (s) => new z.Vector3(t.v[3 * s], t.v[3 * s + 1], t.v[3 * s + 2]);
  t.f.forEach((s, p) => {
    if (s.length < 3) return;
    const n = s.map(h), l = n.filter((b, x) => b.distanceToSquared(n[(x + n.length - 1) % n.length]) > 1e-10);
    if (l.length < 3) return;
    const i = new z.Vector3();
    for (let b = 0; b < l.length; b++) {
      const x = l[b], M = l[(b + 1) % l.length];
      i.x += (x.y - M.y) * (x.z + M.z), i.y += (x.z - M.z) * (x.x + M.x), i.z += (x.x - M.x) * (x.y + M.y);
    }
    if (i.lengthSq() < 1e-14) return;
    i.normalize();
    let g = 0;
    for (const b of l) g = Math.max(g, Math.abs(b.clone().sub(l[0]).dot(i)));
    if (g > 0.3) return;
    let m;
    if (l.length === 3) m = [[0, 1, 2]];
    else if (l.length === 4)
      m = l[0].distanceToSquared(l[2]) <= l[1].distanceToSquared(l[3]) ? [[0, 1, 2], [0, 2, 3]] : [[0, 1, 3], [1, 2, 3]];
    else {
      const b = Math.abs(i.x) < 0.9 ? new z.Vector3(1, 0, 0) : new z.Vector3(0, 1, 0), x = new z.Vector3().crossVectors(i, b).normalize(), M = new z.Vector3().crossVectors(i, x).normalize(), V = l.map((B) => new z.Vector2(B.clone().sub(l[0]).dot(x), B.clone().sub(l[0]).dot(M)));
      m = z.ShapeUtils.triangulateShape(V, []);
    }
    const d = t.m[p] ?? 0;
    f.has(d) || f.set(d, []);
    const w = f.get(d);
    for (const [b, x, M] of m) {
      const V = l[b], B = l[x], A = l[M], X = new z.Vector3().subVectors(B, V).cross(new z.Vector3().subVectors(A, V)), [k, G, T] = X.dot(i) >= 0 ? [V, B, A] : [V, A, B];
      y(w, a(k.x, k.y, k.z), a(G.x, G.y, G.z), a(T.x, T.y, T.z));
    }
  });
  const u = [...f.keys()].sort((s, p) => s - p), o = u.reduce((s, p) => s + f.get(p).length, 0), r = new Float32Array(o), e = new z.BufferGeometry();
  let c = 0;
  return u.forEach((s, p) => {
    const n = f.get(s);
    r.set(n, c), e.addGroup(c / 3, n.length / 3, p), c += n.length;
  }), e.setAttribute("position", new z.BufferAttribute(r, 3)), e.computeVertexNormals(), e.computeBoundingBox(), { geometry: e, slots: u };
}
export {
  N as a,
  I as b,
  D as c,
  R as d,
  j as e,
  O as h,
  q as s
};
