import * as A from "three";
function N(b, E) {
  const y = b.index ? b.toNonIndexed() : b, c = y.getAttribute("position"), s = c.count, m = /* @__PURE__ */ new Map(), z = new Int32Array(s), h = new Int32Array(s), I = new Int32Array(s), M = new Int32Array(s).fill(-1), n = new Float64Array(s), V = new Float32Array(s * 3), F = Math.cos(E), d = (1 + 1e-10) * 100, x = 65536, l = 131072, g = new A.Vector3(), p = new A.Vector3(), B = new A.Vector3(), j = new A.Vector3();
  for (let t = 0; t < s; t += 3) {
    g.fromBufferAttribute(c, t), p.fromBufferAttribute(c, t + 1), B.fromBufferAttribute(c, t + 2), j.crossVectors(B.sub(p), g.sub(p)).normalize().toArray(n, t);
    for (let e = t; e < t + 3; e++) {
      const a = Math.trunc(c.getX(e) * d) + x, i = Math.trunc(c.getY(e) * d) + x, o = Math.trunc(c.getZ(e) * d) + x, u = a >= 0 && i >= 0 && o >= 0 && a < l && i < l && o < l ? (a * l + i) * l + o : [a, i, o].join(",");
      let r = m.get(u);
      r === void 0 ? (r = m.size, m.set(u, r), z[r] = e) : M[h[r]] = e, h[r] = e, I[e] = r;
    }
  }
  for (let t = 0; t < s; t += 3) {
    const e = n[t], a = n[t + 1], i = n[t + 2];
    for (let o = t; o < t + 3; o++) {
      let u = 0, r = 0, k = 0;
      for (let w = z[I[o]]; w !== -1; w = M[w]) {
        const f = w - w % 3;
        e * n[f] + a * n[f + 1] + i * n[f + 2] > F && (u += n[f], r += n[f + 1], k += n[f + 2]);
      }
      j.set(u, r, k).normalize().toArray(V, o * 3);
    }
  }
  return y.setAttribute("normal", new A.BufferAttribute(V, 3)), y;
}
export {
  N as s
};
