import * as S from "three";
import { f as Rt, a as Lt, T as C, p as ht, K as Ut, L as Wt, m as vt, b as Et, t as Kt, o as qt, Q as Mt, h as Gt, O as Xt, g as pt, S as Pt, z as jt, A as Yt, E as Dt, B as Nt, C as Ct, G as At, D as Z, F as Ft, H as Jt, I as Zt, J as Qt, i as kt, s as to, j as oo, k as eo, P as no, l as so, e as ro, n as io } from "./chunks/teachingInternalsKit-DTzMJLD0.mjs";
import "three/examples/jsm/utils/BufferGeometryUtils.js";
import { s as co } from "./chunks/surfaceNormals-slrccp14.mjs";
const ao = { loa: { value: 122.5 }, moulded_beam: { value: 22.32 } }, lo = { hull: { x: [-61.25, -59, -54, -50, -47, -35, -20, 0, 20, 28, 38, 46, 52, 57, 60, 61.25], half_breadth: [9, 9.4, 10.2, 10.65, 10.9, 11.16, 11.16, 11.16, 11.16, 11.16, 10.9, 9.8, 8.1, 5.35, 2.4, 0.06], bottom: [1.5, 0.2, -2.7, -3.05, -4.6, -7.85, -7.85, -7.85, -7.85, -7.8, -6.5, -4.2, -2.4, 0.1, 4.3, 9.25], deck: [4.55, 4.48, 4.4, 4.39, 4.38, 4.35, 4.35, 4.35, 4.5, 7.35, 7.5, 7.8, 8.15, 8.8, 9.5, 9.6] }, levels: { main: 4.35, D2: 7.85, D3: 11.25, helideck: 13.55 }, funnel: { x: 8.1, z0: 21.15, top: 33.3 }, cranes: [{ id: "FORE", anchor: [49.8, 0, 8.35], boom_length: 22, home_yaw: 180, color: "orange", max_load: "50t at 4-15m; 25t at 4-24m visible plate" }, { id: "AFT", anchor: [-47, -3.5, 4.45], boom_length: 16, home_yaw: 180, color: "orange", max_load: "24t at 5.1-12m; 6t at 5.1-23m visible plate" }, { id: "RESEARCH", anchor: [-44.5, 7.8, 4.45], boom_length: 9, home_yaw: 180, color: "orange", max_load: "UNKNOWN" }], pods: [{ id: "P", anchor: [-55, 5, -2.7], spin_sign: 1 }, { id: "S", anchor: [-55, -5, -2.7], spin_sign: -1 }], boats: [{ id: "P", anchor: [7.8, 10.15, 5] }, { id: "S", anchor: [7.8, -10.15, 5] }], stern_w: { x_fade: [-61.25, -43], transverse_amplitude: 1.05, end_recess: 1.1 }, propeller: { axis_z_local: -3.15, forward_offset: 2.35 } }, uo = {
  dimensions: ao,
  design: lo
};
function fo(o, s, n, i) {
  o.beginPath();
  for (let c = 0; c < 10; c++) {
    const e = Math.PI * c / 5, a = c % 2 === 0 ? i : i * 0.42, r = s + a * Math.sin(e), d = n - a * Math.cos(e);
    c === 0 ? o.moveTo(r, d) : o.lineTo(r, d);
  }
  o.closePath(), o.fill();
}
function ho(o, s) {
  const n = s === "high" ? 4096 : s === "medium" ? 2048 : 1024, i = n * 3 / 16, c = n / 122.5, e = i / 21, a = (r, d) => [(r + 61.25) * c, (12 - d) * e];
  return Lt(
    n,
    i,
    (r) => {
      r.fillStyle = "rgb(181,29,44)", r.fillRect(0, 0, n, i);
      let d = 9829241;
      const p = () => (d = d * 1664525 + 1013904223 >>> 0, d / 4294967296), u = Math.round(110 / 1536 * i), _ = Math.round(330 / 8192 * n), b = Math.round(160 / 8192 * n);
      for (let f = 0; f < i; f += u) {
        const A = Math.floor(f / u) % 2 * b;
        for (let R = -A; R < n; R += _) {
          const y = Math.round((p() - 0.5) * 5);
          r.fillStyle = `rgb(${181 + y},${Math.max(0, 29 + y)},${Math.max(0, 44 + y)})`, r.fillRect(Math.max(0, R), f, _, u);
        }
        r.fillStyle = "rgb(152,27,39)", r.fillRect(0, f, n, 1);
      }
      d ^= o === "P" ? 8489 : 36781;
      for (let f = 0; f < 920; f++) {
        const A = (p() < 0.5 ? -1 : 1) * (1 - p() ** 1.7) * 59, R = -0.54 + p() ** 2 * (1.2 + Math.abs(A) * 0.036), [y, t] = a(A, R), l = (0.07 + p() ** 3 * 2.1) * c, m = (0.12 - 0.26 * p()) * l;
        r.strokeStyle = p() < 0.57 ? "rgba(224,178,148,0.24)" : "rgba(74,35,28,0.27)", r.lineWidth = Math.max(0.4, (7e-3 + 0.03 * p()) * e), r.beginPath(), r.moveTo(y, t), r.lineTo(y + l * 0.64, t + m * 0.65 + 0.01 * e), r.lineTo(y + l, t + m), r.stroke();
      }
      const v = '"Arial","Helvetica Neue",sans-serif', h = '"Times New Roman",Georgia,serif', w = '"Songti SC","STSong","PingFang SC","Arial Unicode MS",serif', E = (f, A, R, y, t = !1, l = !1, m = "#f0efe1") => {
        const [g, T] = a(A, R), L = Math.max(8, y * e * 0.85), x = c / e;
        r.save(), r.translate(g, T), r.scale((o === "P" ? -1 : 1) * x, 1), r.fillStyle = m, r.textAlign = "center", r.textBaseline = "middle", r.font = `${l ? "700" : "600"} ${L}px ${t ? w : l ? h : v}`, r.fillText(f, 0, 0), r.restore();
      };
      E("C H I N A R E", 3, 2, 2.35, !1, !0), E("雪 龍 2", 48.4, 5.25, 2.5, !0), E("XUE LONG  2", 48.4, 3.55, 0.93, !1), E("雪龙 2  XUE LONG 2", -48.5, 2.9, 0.57, !0), E("中国上海  SHANGHAI CHINA", -48.5, 2.1, 0.5, !0), E("IMO 9829241", -48.5, 1.4, 0.53, !1);
      for (const f of [-56, 17, 53])
        for (let A = -6; A < 2.95; A += 0.4)
          E(String(Math.floor((A + 7.85) * 10)), f, A, 0.16, !1);
      r.strokeStyle = "rgb(232,231,213)", r.lineWidth = 2;
      for (const f of [-40, -20, 0, 20, 38]) {
        const [A, R] = a(f, 3.4);
        r.beginPath(), r.moveTo(A, R), r.lineTo(A, R + 10), r.stroke();
      }
      r.fillStyle = "rgba(86,48,21,0.14)";
      for (const f of [-53, -36, -29, -5, 16, 32, 54]) {
        const [A, R] = a(f, 3.8);
        for (let y = 0; y < 5; y++) r.fillRect(A + y * c * 0.044, R, c * 0.038, e * (0.4 + p() * 0.93));
      }
    },
    { clamp: !0 }
  );
}
function po() {
  const o = '"Songti SC","STSong","PingFang SC","Arial Unicode MS",serif', s = '"Arial","Helvetica Neue",sans-serif';
  return Lt(1024, 1024, (n, i, c) => {
    n.fillStyle = "rgb(242,244,239)", n.fillRect(0, 0, i, c), n.strokeStyle = "rgb(163,135,67)", n.lineWidth = 10, n.beginPath(), n.arc(512, 512, 477, 0, C), n.stroke(), n.fillStyle = "rgb(10,70,114)", n.beginPath(), n.arc(512, 512, 339, 0, C), n.fill(), n.strokeStyle = "rgb(242,244,239)", n.lineWidth = 36;
    for (let a = 0; a < 3; a++) {
      n.beginPath();
      for (let r = 185; r <= 840; r += 6) {
        const d = 550 + a * 85 + 31 * Math.sin((r - 180) / 650 * C);
        r === 185 ? n.moveTo(r, d) : n.lineTo(r, d);
      }
      n.stroke();
    }
    n.fillStyle = "rgb(223,174,45)";
    for (const [a, r, d] of [
      [510, 323, 52],
      [390, 406, 31],
      [615, 401, 31],
      [470, 462, 29],
      [579, 480, 29]
    ])
      fo(n, a, r, d);
    const e = (a, r, d, p, u, _) => {
      const b = Array.from(a);
      for (let v = 0; v < b.length; v++) {
        const h = d + (p - d) * v / Math.max(1, b.length - 1), w = h * Math.PI / 180, E = 512 + r * Math.cos(w), f = 512 - r * Math.sin(w);
        n.save(), n.translate(E, f), n.rotate((90 - h) * (Math.PI / 180) * -1), n.fillStyle = "rgb(19,31,42)", n.textAlign = "center", n.textBaseline = "middle", n.font = `700 ${u}px ${_ ? o : s}`, n.fillText(b[v], 0, 0), n.restore();
      }
    };
    e("国 家 海 洋 局", 415, 135, 45, 62, !0), e("STATE OCEANIC ADMINISTRATION", 418, 210, 330, 38, !1);
  });
}
function _o(o) {
  const s = o === "high" ? 1024 : o === "medium" ? 512 : 256, n = s / 4, i = new Uint8Array(s * n * 4), c = new Uint8Array(s * n * 4), e = 122.5 / s, a = 21 / n, r = Math.max(0.072, e * 0.72), d = Array.from({ length: s }, (_, b) => Math.sin(b * e * 0.72) * 0.017);
  for (let _ = 0; _ < n; _++) {
    const b = (_ + 0.5) * a - 9, v = (12 - b) / 1.504, h = (v - Math.round(v)) * 1.504, w = Math.exp(-((h / r) ** 2)), E = Math.floor(v) % 2 ? 2.39 : 0, f = Math.exp(-((b / 0.76) ** 2));
    for (let A = 0; A < s; A++) {
      const R = (A + 0.5) * e + E, y = R - Math.round(R / 4.935) * 4.935, t = Math.exp(-((y / r) ** 2)), l = (A * 941 + _ * 1093 + A * _ % 317) % 997 / 997 - 0.5, m = (_ * s + A) * 4;
      i[m] = Math.round(127.5 + t * (y / r) * 17 + l * 3), i[m + 1] = Math.round(127.5 - w * (h / r) * 21 + l * 3), i[m + 2] = 255, i[m + 3] = 255;
      const g = Math.round(255 * (0.49 + d[A] + 0.04 * t + 0.04 * w + 0.04 * l - 0.14 * f));
      c[m] = g, c[m + 1] = g, c[m + 2] = g, c[m + 3] = 255;
    }
  }
  const p = new S.DataTexture(i, s, n, S.RGBAFormat);
  Rt(p, !1);
  const u = new S.DataTexture(c, s, n, S.RGBAFormat);
  return Rt(u, !1), { normalMap: p, roughnessMap: u };
}
const Tt = uo, ot = Tt.design, St = ot.hull, xt = St.x, mo = ht(xt, St.half_breadth), Ao = ht(xt, St.bottom), bo = ht(xt, St.deck);
function tt(o) {
  return [mo(o), Ao(o), bo(o)];
}
function ut(o, s) {
  const [n, i, c] = tt(o), e = Math.max(0, Math.min(1, (s - i) / Math.max(1e-6, c - i))), a = Mt((o - 25) / 33), r = Mt((-o - 25) / 30), d = Math.max(a, r), p = 0.62 + 0.38 * Math.sin(Math.min(1, e / 0.32) * (Math.PI / 2)), u = a > r ? 0.08 + 0.92 * Math.sin(e * Math.PI / 2) ** 0.62 : 0.75 + 0.25 * Math.sin(Math.min(1, e / 0.65) * (Math.PI / 2));
  return n * (p * (1 - d) + u * d);
}
function Eo(o) {
  const s = ot.stern_w;
  return s ? s.transverse_amplitude * Mt((s.x_fade[1] - o) / (s.x_fade[1] - s.x_fade[0])) : 0;
}
function q(o, s, n) {
  const [, i, c] = tt(o), e = Math.max(0, Math.min(1, (n - i) / Math.max(1e-6, c - i))), a = Eo(o), r = (1 + Math.cos(Math.PI * s / 5)) / 2, d = ot.stern_w?.end_recess;
  return [o + d * Mt((-o - 54) / 7.25) * r, s, n + a * r * (1 - e) ** 2];
}
function at(o, s, n = 0.25, i = 4) {
  const c = [];
  for (const [e, a, r] of [
    [o - n, s - n, 0],
    [-o + n, s - n, 90],
    [-o + n, -s + n, 180],
    [o - n, -s + n, 270]
  ])
    for (let d = 0; d <= i; d++) {
      const p = S.MathUtils.degToRad(r + 90 * d / i);
      c.push([e + n * Math.cos(p), a + n * Math.sin(p)]);
    }
  return c;
}
class wo {
  constructor(s, n = "high") {
    this.tier = n, this.decals = new Ut(Wt(n)), this.root = new S.Group(), this.root.name = "XUE_LONG_2_ROOT", s.add(this.root);
    const i = [
      ["red", [0.46, 0.025, 0.042], 0.4, 0.1],
      ["red_dark", [0.27, 0.016, 0.025], 0.5, 0.18],
      ["underbody", [0.055, 0.039, 0.041], 0.62, 0.15],
      ["white", [0.84, 0.865, 0.85], 0.4, 0.06],
      ["deck", [0.045, 0.22, 0.125], 0.69, 0],
      ["glass", [0.019, 0.075, 0.09], 0.16, 0.42],
      ["dark", [0.012, 0.016, 0.02], 0.6, 0.2],
      ["steel", [0.31, 0.34, 0.35], 0.32, 0.8],
      ["chrome", [0.56, 0.61, 0.64], 0.22, 0.9],
      ["orange", [0.84, 0.115, 0.023], 0.37, 0.12],
      ["orange_boat", [0.94, 0.135, 0.025], 0.35, 0.03],
      ["rubber", [0.014, 0.015, 0.019], 0.84, 0],
      ["rope", [0.54, 0.42, 0.26], 0.89, 0],
      ["yellow", [0.96, 0.63, 0.015], 0.5, 0.04],
      ["wood", [0.34, 0.26, 0.18], 0.8, 0],
      ["bronze", [0.38, 0.23, 0.075], 0.32, 0.8],
      ["teal", [0.12, 0.37, 0.34], 0.58, 0.12],
      ["nav_red", [1, 3e-3, 3e-3], 0.24, 0, 3],
      ["nav_green", [3e-3, 1, 0.09], 0.24, 0, 3],
      ["lamp", [0.98, 0.66, 0.29], 0.3, 0, 2.5]
    ];
    for (const [d, p, u, _, b] of i)
      this.mats[d] = vt({
        name: `XL2_${d}`,
        linearRgb: p,
        roughness: u,
        metalness: _,
        clearcoat: 0.18,
        clearcoatRoughness: 0.22,
        emissiveIntensity: b,
        backfaceCull: !1
      });
    const { normalMap: c, roughnessMap: e } = _o(n);
    this.extraTextures.push(c, e);
    for (const d of ["S", "P"]) {
      const p = ho(d, n);
      p && this.extraTextures.push(p);
      const u = vt({
        name: `XL2_HULL_${d}`,
        linearRgb: [1, 1, 1],
        roughness: 1,
        metalness: 0.1,
        clearcoat: 0.18,
        clearcoatRoughness: 0.22,
        backfaceCull: !1
      });
      p && (u.map = p), u.normalMap = c, u.roughnessMap = e, this.mats[`hull_${d}`] = u;
    }
    const a = po();
    a && this.extraTextures.push(a);
    const r = vt({
      name: "XL2_emblem",
      linearRgb: [1, 1, 1],
      roughness: 0.42,
      metalness: 0,
      clearcoat: 0.18,
      backfaceCull: !1
    });
    a && (r.map = a), this.mats.emblem = r;
  }
  mats = {};
  root;
  componentGroups = /* @__PURE__ */ new Map();
  extraTextures = [];
  extraMaterials = [];
  decals;
  group(s) {
    let n = this.componentGroups.get(s);
    return n || (n = new S.Group(), n.name = `Component.${s}`, this.root.add(n), this.componentGroups.set(s, n)), n;
  }
  empty(s, n = [0, 0, 0], i = "hull", c) {
    const e = new S.Group();
    return e.name = `XL2_${s}`, e.position.set(n[0], n[1], n[2]), (c ?? this.group(i)).add(e), e;
  }
  mesh(s, n, i, c, e = "hull", a, r = !1, d, p) {
    const u = Array.isArray(c) ? c : [c], _ = r ? i.map((w) => w.length === 4) : !1, b = Et(n, i, {
      smooth: _,
      matIndices: p,
      uvs: d,
      surfaceTileM: [6, 6]
    }), v = u.map((w) => this.mats[w] ?? this.mats.white), h = new S.Mesh(b, v.length === 1 ? v[0] : v);
    return h.name = `XL2_${s}`, h.castShadow = !0, h.receiveShadow = !0, (a ?? this.group(e)).add(h), h;
  }
  box(s, n, i, c, e = "hull", a, r = 0.03) {
    const d = new M(this, s, c, e, a);
    if (r > 0 && (this.tier === "high" || this.tier === "medium" && Math.max(...i) > 1)) {
      const p = Kt(n, i, Math.min(r, Math.min(...i) * 0.25));
      d.add(p.verts, p.faces);
    } else
      d.box(n, i);
    return d.finish();
  }
  cylinder(s, n, i, c, e, a = "hull", r) {
    const d = new M(this, s, e, a, r);
    return d.rod([n[0], n[1], n[2] - c / 2], [n[0], n[1], n[2] + c / 2], i, void 0, 32), d.finish(!0);
  }
  slab(s, n, i, c, e, a, r, d, p = "hull", u = 0.25, _) {
    const b = at((i - n) / 2, (e - c) / 2, u, 5), v = new M(this, s, d, p, _);
    return v.loft([
      b.map(([h, w]) => [h + (n + i) / 2, w + (c + e) / 2, a]),
      b.map(([h, w]) => [h + (n + i) / 2, w + (c + e) / 2, a + r])
    ]), v.finish();
  }
  plate(s, n, i, c, e = "hull", a) {
    const r = new S.Vector3(...n[0]), d = new S.Vector3(...n[1]), p = new S.Vector3(...n[2]), u = new S.Vector3().crossVectors(d.clone().sub(r), p.clone().sub(r)).normalize().multiplyScalar(i), _ = new M(this, s, c, e, a);
    return _.loft([n, n.map((b) => [b[0] + u.x, b[1] + u.y, b[2] + u.z])]), _.finish();
  }
  textDecal(s, n, i, c, e, a, r, d, p = !1) {
    const u = Math.max(c * 1.5, n.length * c * (p ? 1.05 : 0.62) + c * 0.35), _ = c * 1.35, b = this.tier === "low" ? 64 : this.tier === "medium" ? 96 : 144, v = Math.min(2048, Math.max(192, Math.round(b * u / _))), h = '"Songti SC","STSong","PingFang SC","Arial Unicode MS",sans-serif', w = '"Arial","Helvetica Neue",sans-serif', E = this.decals.get(["label", n, e, p, v, b], () => Lt(v, b, (g, T, L) => {
      g.clearRect(0, 0, T, L), g.fillStyle = e, g.textAlign = "center", g.textBaseline = "middle", g.font = `700 ${Math.round(c / _ * L * 0.88)}px ${p ? h : w}`, g.fillText(n, T / 2, L / 2, T * 0.94);
    }, { clamp: !0 }));
    E && this.extraTextures.push(E);
    const f = new S.MeshStandardMaterial({
      name: `XL2_${s}.mat`,
      color: 16777215,
      transparent: !0,
      alphaTest: 0.2,
      roughness: 0.45,
      polygonOffset: !0,
      polygonOffsetFactor: -2,
      side: S.DoubleSide,
      ...E ? { map: E } : { opacity: 0 }
    });
    this.extraMaterials.push(f);
    const A = new S.Mesh(new S.PlaneGeometry(u, _), f);
    A.name = `XL2_${s}`, A.position.set(i[0], i[1], i[2]);
    const R = new S.Vector3(...a).normalize(), y = Math.abs(R.z) < 0.9 ? new S.Vector3(0, 0, 1) : new S.Vector3(0, 1, 0), t = new S.Vector3().crossVectors(y, R).normalize(), l = new S.Vector3().crossVectors(R, t).normalize(), m = new S.Matrix4().makeBasis(t, l, R);
    return A.quaternion.setFromRotationMatrix(m), (d ?? this.group(r)).add(A), A;
  }
}
class M {
  constructor(s, n, i, c = "hull", e) {
    this.kit = s, this.name = n, this.mat = i, this.owner = c, this.parent = e;
  }
  v = [];
  f = [];
  add(s, n, i = !1) {
    const c = i ? n : qt(s, n), e = this.v.length;
    for (const a of s) this.v.push([a[0], a[1], a[2]]);
    for (const a of c) this.f.push(a.map((r) => e + r));
  }
  box(s, n) {
    const [i, c, e] = s, a = n[0] / 2, r = n[1] / 2, d = n[2] / 2, p = [];
    for (const u of [-1, 1])
      for (const [_, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) p.push([i + _ * a, c + b * r, e + u * d]);
    this.add(p, [[3, 2, 1, 0], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]], !0);
  }
  loft(s, n = !0, i = !1) {
    if (s.length < 2) return;
    const c = s[0].length, e = s.flat(), a = [];
    for (let r = 0; r < s.length - 1; r++)
      for (let d = 0; d < c; d++)
        a.push([r * c + d, r * c + (d + 1) % c, (r + 1) * c + (d + 1) % c, (r + 1) * c + d]);
    n && (a.push(Array.from({ length: c }, (r, d) => c - 1 - d)), a.push(Array.from({ length: c }, (r, d) => (s.length - 1) * c + d))), this.add(e, a, i);
  }
  rod(s, n, i, c, e = 12) {
    const a = this.kit.tier === "low" ? 0.45 : this.kit.tier === "medium" ? 0.7 : 1;
    e = Math.max(4, Math.min(Math.round(e * a), i < 0.055 ? 5 : i < 0.2 ? 10 : 28));
    const r = new S.Vector3(...s), d = new S.Vector3(...n);
    if (r.distanceToSquared(d) < 1e-12) return;
    const p = d.clone().sub(r).normalize(), u = Math.abs(p.z) < 0.9 ? new S.Vector3(0, 0, 1) : new S.Vector3(1, 0, 0), _ = new S.Vector3().crossVectors(p, u).normalize(), b = new S.Vector3().crossVectors(p, _), v = c ?? i, h = (w, E) => Array.from({ length: e }, (f, A) => {
      const R = C * A / e, y = w.clone().addScaledVector(_, E * Math.cos(R)).addScaledVector(b, E * Math.sin(R));
      return [y.x, y.y, y.z];
    });
    this.loft([h(r, i), h(d, v)], i > 0.055, !0);
  }
  pipe(s, n, i = 10) {
    const c = [];
    let e = null, a = new S.Vector3(0, 1, 0);
    for (let r = 0; r < s.length; r++) {
      const d = new S.Vector3(...s[Math.max(0, r - 1)]), u = new S.Vector3(...s[Math.min(s.length - 1, r + 1)]).sub(d).normalize();
      if (e) {
        const v = new S.Quaternion().setFromUnitVectors(e, u);
        a = a.clone().applyQuaternion(v), a.addScaledVector(u, -a.dot(u)).normalize();
      } else {
        const v = Math.abs(u.z) < 0.9 ? new S.Vector3(0, 0, 1) : new S.Vector3(1, 0, 0);
        a = new S.Vector3().crossVectors(u, v).normalize();
      }
      const _ = new S.Vector3().crossVectors(u, a);
      e = u;
      const b = new S.Vector3(...s[r]);
      c.push(
        Array.from({ length: i }, (v, h) => {
          const w = C * h / i, E = b.clone().addScaledVector(a, n * Math.cos(w)).addScaledVector(_, n * Math.sin(w));
          return [E.x, E.y, E.z];
        })
      );
    }
    this.loft(c, n > 0.055, !0);
  }
  torus(s, n, i, c = "Z", e = 40, a = 8) {
    const r = this.kit.tier === "low" ? 0.4 : this.kit.tier === "medium" ? 0.6 : 0.88;
    e = Math.max(8, Math.round(e * r)), a = Math.max(3, Math.round(a * r));
    const d = [];
    for (let u = 0; u < e; u++) {
      const _ = C * u / e;
      for (let b = 0; b < a; b++) {
        const v = C * b / a;
        let h = [(n + i * Math.cos(v)) * Math.cos(_), (n + i * Math.cos(v)) * Math.sin(_), i * Math.sin(v)];
        c === "X" ? h = [h[2], h[0], h[1]] : c === "Y" && (h = [h[0], h[2], h[1]]), d.push([s[0] + h[0], s[1] + h[1], s[2] + h[2]]);
      }
    }
    const p = [];
    for (let u = 0; u < e; u++)
      for (let _ = 0; _ < a; _++)
        p.push([u * a + _, u * a + (_ + 1) % a, (u + 1) % e * a + (_ + 1) % a, (u + 1) % e * a + _]);
    if (c !== "Y") for (const u of p) u.reverse();
    this.add(d, p, !0);
  }
  sphere(s, n, i = 32, c = 16) {
    const e = this.kit.tier === "low" ? 0.38 : this.kit.tier === "medium" ? 0.59 : 0.84;
    i = Math.max(8, Math.round(i * e)), c = Math.max(4, Math.round(c * e));
    const a = [[s[0], s[1], s[2] + n[2]]];
    for (let p = 1; p < c; p++) {
      const u = Math.PI * p / c;
      for (let _ = 0; _ < i; _++) {
        const b = C * _ / i;
        a.push([s[0] + n[0] * Math.sin(u) * Math.cos(b), s[1] + n[1] * Math.sin(u) * Math.sin(b), s[2] + n[2] * Math.cos(u)]);
      }
    }
    const r = a.length;
    a.push([s[0], s[1], s[2] - n[2]]);
    const d = [];
    for (let p = 0; p < i; p++) d.push([0, 1 + p, 1 + (p + 1) % i]);
    for (let p = 0; p < c - 2; p++)
      for (let u = 0; u < i; u++)
        d.push([1 + p * i + u, 1 + (p + 1) * i + u, 1 + (p + 1) * i + (u + 1) % i, 1 + p * i + (u + 1) % i]);
    for (let p = 0; p < i; p++) d.push([r, 1 + (c - 2) * i + (p + 1) % i, 1 + (c - 2) * i + p]);
    this.add(a, d);
  }
  rail(s, n = 1.05, i = 1.7) {
    for (let e = 0; e < s.length - 1; e++) {
      const a = new S.Vector3(...s[e]), r = new S.Vector3(...s[e + 1]), d = Math.max(1, Math.ceil(r.distanceTo(a) / i));
      for (let p = 0; p < d; p++) {
        const u = a.clone().lerp(r, p / d);
        this.rod([u.x, u.y, u.z], [u.x, u.y, u.z + n], 0.035, void 0, 6);
      }
      for (const p of [0.42, 0.76, n])
        this.rod([a.x, a.y, a.z + p], [r.x, r.y, r.z + p], p < n ? 0.027 : 0.04, void 0, 6);
    }
    const c = s[s.length - 1];
    this.rod(c, [c[0], c[1], c[2] + n], 0.035, void 0, 6);
  }
  finish(s = !1) {
    return this.v.length ? this.kit.mesh(this.name, this.v, this.f, this.mat, this.owner, this.parent, s) : null;
  }
}
function go(o) {
  const s = o.tier === "high" ? 0.7 : o.tier === "medium" ? 1.15 : 1.9, n = Math.ceil(122.5 / s), i = [.../* @__PURE__ */ new Set([...ot.hull.x, ...Array.from({ length: n + 1 }, (O, $) => -61.25 + 122.5 * $ / n)])].sort((O, $) => O - $), c = [0, 0.02, 0.06, 0.12, 0.19, 0.26, 0.32, 0.42, 0.55, 0.7, 0.85, 1], e = new M(o, "HULL", "red", "hull"), a = [];
  for (const O of i) {
    const [$, N, P] = tt(O), V = ut(O, N), J = Math.min(5, V * 0.8), K = [V, J, 0, -J, -V], W = [];
    for (let G = 0; G < K.length - 1; G++) {
      const st = K[G], ft = K[G + 1];
      for (let lt = 0; lt < 6; lt++) W.push([O, st + (ft - st) * lt / 6, N]);
    }
    const U = Math.min(5, $ * 0.8), Q = [-$, -U, 0, U, $], Y = [];
    for (let G = 0; G < Q.length - 1; G++) {
      const st = Q[G], ft = Q[G + 1];
      for (let lt = 0; lt < 6; lt++) Y.push([O, st + (ft - st) * lt / 6, P]);
    }
    const rt = [];
    for (let G = c.length - 1; G >= 0; G--) {
      const st = N + (P - N) * c[G];
      rt.push(q(O, ut(O, st), st));
    }
    for (let G = 1; G < W.length; G++) rt.push(q(...W[G]));
    for (let G = 0; G < c.length; G++) {
      const st = N + (P - N) * c[G];
      rt.push(q(O, -ut(O, st), st));
    }
    for (let G = 1; G < Y.length; G++) rt.push(q(...Y[G]));
    a.push(rt);
  }
  e.loft(a, !1);
  const r = i[0], [, d, p] = tt(r), u = /* @__PURE__ */ new Map(), _ = a[0].length;
  for (let O = 0; O < _; O++) {
    const $ = e.v[O];
    u.set(`${Math.round($[0] * 1e6)},${Math.round($[1] * 1e6)},${Math.round($[2] * 1e6)}`, O);
  }
  const b = [];
  for (const O of c) {
    const $ = d + (p - d) * O, N = ut(r, $), P = Math.min(5, N * 0.8), V = [N, P, 0, -P, -N], J = [];
    for (let W = 0; W < V.length - 1; W++) {
      const U = V[W], Q = V[W + 1];
      for (let Y = 0; Y < 6; Y++) J.push(U + (Q - U) * Y / 6);
    }
    J.push(-N);
    const K = [];
    for (const W of J) {
      const U = q(r, W, $), Q = `${Math.round(U[0] * 1e6)},${Math.round(U[1] * 1e6)},${Math.round(U[2] * 1e6)}`;
      let Y = u.get(Q);
      Y === void 0 && (Y = e.v.length, e.v.push(U), u.set(Q, Y)), K.push(Y);
    }
    b.push(K);
  }
  for (let O = 0; O < b.length - 1; O++) {
    const $ = b[O], N = b[O + 1];
    for (let P = 0; P < $.length - 1; P++) e.f.push([$[P], $[P + 1], N[P + 1], N[P]]);
  }
  e.f.push(Array.from({ length: _ }, (O, $) => (a.length - 1) * _ + $));
  const v = qt(e.v, e.f);
  let h = Et(e.v, v, { smooth: !0 });
  for (let O = 0; O < 2; O++) {
    const $ = O === 0 ? 36.7 : 42, N = O === 0 ? -4 : -3.35, P = new M(o, `TUNNEL_TOOL_${O}`, "dark", "hull");
    P.rod([$, -16, N], [$, 16, N], 1.04, void 0, 40);
    const V = Et(P.v, P.f, { smooth: !0 }), J = Gt(h, V, "subtract");
    h.dispose(), V.dispose(), h = J;
    for (const K of [-1, 1]) {
      const W = new M(o, `TUNNEL_GRILLE_${O}_${K}`, "steel", "hull");
      for (const U of [-0.75, -0.45, -0.15, 0.15, 0.45, 0.75]) {
        const Q = Math.sqrt(1.0816000000000001 - U * U), Y = $ - Q, rt = Array.from({ length: 13 }, (G, st) => {
          const ft = Y + 2 * Q * st / 12;
          return [ft, K * (ut(ft, N + U) + 0.025), N + U];
        });
        W.pipe(rt, 0.045, 6);
      }
      W.finish(!0);
    }
  }
  const w = Xt(h, -0.7);
  h.dispose();
  const E = w.getAttribute("position"), f = E.count / 3, A = [[], [], [], []], R = [[], [], [], []], y = new S.Vector3(), t = new S.Vector3(), l = new S.Vector3(), m = new S.Vector3(), g = new S.Vector3(), T = new S.Vector3();
  for (let O = 0; O < f; O++) {
    y.fromBufferAttribute(E, O * 3), t.fromBufferAttribute(E, O * 3 + 1), l.fromBufferAttribute(E, O * 3 + 2), g.subVectors(t, y), T.subVectors(l, y), m.crossVectors(g, T).normalize();
    const $ = (y.z + t.z + l.z) / 3, N = (y.y + t.y + l.y) / 3;
    let P = 0;
    $ < -0.7 ? P = 2 : m.z > 0.8 && $ > 3 ? P = 3 : P = N > 0 ? 1 : 0;
    for (const V of [y, t, l])
      A[P].push(V.x, V.y, V.z), R[P].push((V.x + 61.25) / 122.5, (V.z + 9) / 21);
  }
  w.dispose();
  const L = (O, $) => {
    const N = new S.BufferGeometry();
    return N.setAttribute("position", new S.Float32BufferAttribute(O, 3)), N.setAttribute("uv", new S.Float32BufferAttribute($, 2)), N;
  }, x = [...A[0], ...A[1], ...A[2]], H = [...R[0], ...R[1], ...R[2]], B = L(x, H), I = co(B, Math.PI * 0.99), D = L(A[3], R[3]);
  D.computeVertexNormals();
  const F = I.getAttribute("position"), z = I.getAttribute("normal"), et = I.getAttribute("uv"), X = D.getAttribute("position"), nt = D.getAttribute("normal"), j = D.getAttribute("uv"), k = new S.BufferGeometry(), wt = new Float32Array((F.count + X.count) * 3), _t = new Float32Array((F.count + X.count) * 3), dt = new Float32Array((F.count + X.count) * 2);
  wt.set(F.array, 0), wt.set(X.array, F.count * 3), _t.set(z.array, 0), _t.set(nt.array, z.count * 3), dt.set(et.array, 0), dt.set(j.array, et.count * 2), k.setAttribute("position", new S.BufferAttribute(wt, 3)), k.setAttribute("normal", new S.BufferAttribute(_t, 3)), k.setAttribute("uv", new S.BufferAttribute(dt, 2));
  const it = A[0].length / 3, yt = A[1].length / 3, $t = A[2].length / 3, zt = X.count;
  k.addGroup(0, it, 0), k.addGroup(it, yt, 1), k.addGroup(it + yt, $t, 2), k.addGroup(it + yt + $t, zt, 3), I.dispose(), D.dispose(), k.computeBoundingSphere();
  const mt = new S.Mesh(k, [o.mats.hull_S, o.mats.hull_P, o.mats.underbody, o.mats.deck]);
  mt.name = "XL2_HULL", mt.castShadow = !0, mt.receiveShadow = !0, o.group("hull").add(mt);
  const Ot = new M(o, "HULL_RUBBING_STRIP", "red_dark", "hull");
  for (const O of [-1, 1]) {
    const $ = [];
    for (let N = -55; N <= 40; N++) $.push([N, O * (ut(N, 3.3) + 0.055), 3.3]);
    Ot.pipe($, 0.105, 8);
  }
  Ot.finish(!0);
  for (const [O, $, N] of [["AFT", -61.25, -30.8], ["FORE", 28, 61.25]]) {
    for (const P of [-1, 1]) {
      const V = new M(o, `BULWARK_${O}${P}`, "red", "hull"), J = Math.ceil((N - $) / s);
      for (let K = 0; K < J; K++) {
        const W = $ + (N - $) * K / J, U = $ + (N - $) * (K + 1) / J, [Q, , Y] = tt(W), [rt, , G] = tt(U);
        V.loft([
          [q(W, P * Q, Y), q(W, P * (Q - 0.16), Y), q(W, P * (Q - 0.16), Y + 1.12), q(W, P * Q, Y + 1.12)],
          [q(U, P * rt, G), q(U, P * (rt - 0.16), G), q(U, P * (rt - 0.16), G + 1.12), q(U, P * rt, G + 1.12)]
        ]);
      }
      V.finish();
    }
    if (O === "AFT") {
      const [P, , V] = tt($), J = new M(o, "AFT_TRANSOM_BULWARK", "red", "hull");
      for (let K = 0; K < 48; K++) {
        const W = -P + 2 * P * K / 48, U = -P + 2 * P * (K + 1) / 48;
        J.loft([
          [q($, W, V), q($ + 0.16, W, V), q($ + 0.16, W, V + 1.1), q($, W, V + 1.1)],
          [q($, U, V), q($ + 0.16, U, V), q($ + 0.16, U, V + 1.1), q($, U, V + 1.1)]
        ]);
      }
      J.finish();
    }
  }
  const It = new M(o, "BOX_KEEL", "underbody", "hull");
  It.loft([
    [[-30, -1, -7.84], [-30, 1, -7.84], [-30, 1, -8.35], [-30, -1, -8.35]],
    [[16, -1, -7.84], [16, 1, -7.84], [16, 1, -8.35], [16, -1, -8.35]],
    [[21, -0.18, -7.2], [21, 0.18, -7.2], [21, 0.18, -7.7], [21, -0.18, -7.7]]
  ]), It.finish();
  for (const O of [-1, 1]) {
    const $ = new M(o, `ICE_SKEG_${O}`, "underbody", "hull"), N = O * 5;
    $.loft(
      [
        [-58.6, 0.2, 0, -1.25],
        [-56.8, 1.2, -0.6, -2.72],
        [-53.7, 1.18, -1.8, -2.72],
        [-51.8, 0.35, -2.6, -3.25]
      ].map(([P, V, J, K]) => [
        [P, N - V, J],
        [P, N + V, J],
        [P, N + V * 0.8, K],
        [P, N - V * 0.8, K]
      ])
    ), $.finish();
  }
  return mt;
}
function ct(o, s, n, i, c, e = 0.52, a = 0.82, r, d = "superstructure") {
  const p = i > 0 ? 1 : -1, u = new S.Vector3(...r ?? [0, p, 0]).normalize(), _ = Math.abs(u.x) < 0.8 ? new S.Vector3(1, 0, 0) : new S.Vector3(0, 1, 0), b = Math.abs(u.x) > 0.8 ? new S.Vector3().crossVectors(u, _).normalize() : new S.Vector3(0, 0, 1), v = Math.abs(u.x) > 0.8 ? _ : new S.Vector3().crossVectors(b, u).normalize(), h = Math.min(0.16, e * 0.2, a * 0.2);
  for (const [w, E, f, A, R] of [
    ["FRAME", e + 0.12, a + 0.12, 0.03, "white"],
    ["GASKET", e + 0.055, a + 0.055, 0.057, "dark"],
    ["GLASS", e, a, 0.072, "glass"]
  ]) {
    const y = at(E / 2, f / 2, h, 4), t = new M(o, `${s}_${w}`, R, d), l = new S.Vector3(n, i, c);
    t.loft(
      [A, A + 0.025].map(
        (m) => y.map(([g, T]) => {
          const L = l.clone().addScaledVector(v, g).addScaledVector(b, T).addScaledVector(u, m);
          return [L.x, L.y, L.z];
        })
      )
    ), t.finish();
  }
}
function Ro(o, s, n, i, c, e, a = 0.88, r = 2.05, d = "superstructure") {
  o.box(`${s}_SEAL`, [n, i, c + r / 2], [a + 0.12, 0.065, r + 0.1], "dark", d, void 0, 0.09), o.box(`${s}_LEAF`, [n, i + e * 0.05, c + r / 2], [a, 0.08, r], "white", d, void 0, 0.07);
  const p = new M(o, `${s}_FITTINGS`, "steel", d);
  for (const u of [0.36, 1, 1.7]) p.rod([n - a * 0.51, i + e * 0.12, c + u], [n - a * 0.51, i + e * 0.12, c + u + 0.16], 0.045, void 0, 8);
  p.rod([n + a * 0.23, i + e * 0.17, c + 0.9], [n + a * 0.42, i + e * 0.17, c + 0.9], 0.027, void 0, 6), p.finish(), ct(o, `${s}_LIGHT`, n, i + e * 0.11, c + 1.5, 0.28, 0.38, void 0, d);
}
function Bt(o, s, n, i, c = 1.05, e = "superstructure") {
  const a = new S.Vector3(...n), r = new S.Vector3(...i), d = r.clone().sub(a), p = Math.max(3, Math.ceil(Math.abs(d.z) / 0.2)), u = new S.Vector3(-d.y, d.x, 0).normalize().multiplyScalar(c / 2), _ = new M(o, `${s}_TREADS`, "deck", e), b = new M(o, `${s}_STRINGERS`, "white", e), v = new M(o, `${s}_RAILS`, "white", e);
  for (let h = 0; h < p; h++) {
    const w = a.clone().lerp(r, (h + 0.5) / p), E = Math.abs(d.x / p) + 0.025, f = Math.abs(d.y / p) + 0.025;
    _.box(
      [w.x, w.y, w.z],
      [Math.abs(d.y) > Math.abs(d.x) ? Math.max(c, E) : E, Math.abs(d.x) > Math.abs(d.y) ? Math.max(c, f) : f, 0.07]
    );
  }
  for (const h of [-1, 1]) {
    const w = a.clone().addScaledVector(u, h), E = r.clone().addScaledVector(u, h);
    b.rod([w.x, w.y, w.z], [E.x, E.y, E.z], 0.07, void 0, 6), v.rail([[w.x, w.y, w.z], [E.x, E.y, E.z]], 1, 1.5);
  }
  _.finish(), b.finish(), v.finish();
}
function gt(o, s, n, i, c, e = 0, a = 0, r = 0, d = 0.9) {
  const p = at((s - o) / 2, n, d, 3), u = at((s - o - e - a) / 2, n - r, d, 3), _ = { v: [], f: [] }, b = p.length, v = (o + s) / 2, h = (o + s + a - e) / 2;
  for (const [w, E] of p) _.v.push([w + v, E, i]);
  for (const [w, E] of u) _.v.push([w + h, E, c]);
  for (let w = 0; w < b; w++) _.f.push([w, (w + 1) % b, b + (w + 1) % b, b + w]);
  return _.f.push(Array.from({ length: b }, (w, E) => b - 1 - E)), _.f.push(Array.from({ length: b }, (w, E) => b + E)), Et(_.v, _.f, { smooth: !1, surfaceTileM: [6, 6] });
}
function Ht(o, s, n, i, c, e) {
  const a = at((i - n) / 2, e, 0.9, 2), r = (n + i) / 2;
  o.slab(`${s}_BALCONY`, n - 1, i + 1, -e - 1, e + 1, c - 0.2, 0.22, "white", "superstructure", 0.9), o.slab(`${s}_FLOOR`, n, i, -e, e, c, 0.11, "deck", "superstructure", 0.8);
  const d = a.map(([E, f]) => [r + E * 0.92, f * 0.94, c + 0.42]), p = a.map(([E, f]) => [r + E * 1.035, f * 1.025, c + 2.67]), u = new M(o, `${s}_LOWER_APRON`, "white", "superstructure");
  u.loft([d.map(([E, f]) => [E, f, c]), d]), u.finish();
  const _ = new M(o, `${s}_MULLIONS`, "white", "superstructure"), b = new M(o, `${s}_WIPERS`, "dark", "superstructure");
  for (let E = 0; E < a.length; E++) {
    const f = (E + 1) % a.length, A = new S.Vector3(...d[E]), R = new S.Vector3(...d[f]), y = new S.Vector3(...p[E]), t = new S.Vector3(...p[f]), l = A.distanceTo(R), m = Math.max(1, Math.round(l / 1.35));
    for (let g = 0; g < m; g++) {
      const T = (g + 0.06) / m, L = (g + 0.94) / m, x = A.clone().lerp(R, T), H = A.clone().lerp(R, L), B = y.clone().lerp(t, L), I = y.clone().lerp(t, T);
      o.plate(`${s}_PANE_${E}_${g}`, [[x.x, x.y, x.z], [H.x, H.y, H.z], [B.x, B.y, B.z], [I.x, I.y, I.z]], 0.025, "glass", "superstructure");
      const D = A.clone().lerp(R, g / m), F = y.clone().lerp(t, g / m);
      _.rod([D.x, D.y, D.z], [F.x, F.y, F.z], 0.085, void 0, 6);
      const z = y.clone().lerp(t, (g + 0.5) / m), et = A.clone().lerp(R, (g + 0.5) / m), X = z.clone().sub(new S.Vector3(r, 0, z.z)).normalize().multiplyScalar(0.09), nt = z.clone().add(X), j = z.clone().lerp(et, 0.58).add(X);
      b.rod([nt.x, nt.y, nt.z], [j.x, j.y, j.z], 0.027, void 0, 6), _.rod([z.x - 0.25, z.y, z.z], [z.x + 0.25, z.y, z.z], 0.065, void 0, 8);
    }
    _.rod([A.x, A.y, A.z], [R.x, R.y, R.z], 0.095, void 0, 8), _.rod([y.x, y.y, y.z], [t.x, t.y, t.z], 0.095, void 0, 8);
  }
  _.finish(), b.finish(), o.slab(`${s}_ROOF`, n - 0.45, i + 0.45, -e - 0.3, e + 0.3, c + 2.7, 0.22, "red", "superstructure", 0.9), o.slab(`${s}_ROOF_WALK`, n - 0.1, i + 0.1, -e + 0.05, e - 0.05, c + 2.93, 0.035, "deck", "superstructure", 0.7);
  const v = new M(o, `${s}_ROOF_RAILS`, "white", "superstructure");
  v.rail(
    [
      [n + 0.2, -e + 0.25, c + 2.98],
      [i - 0.2, -e + 0.25, c + 2.98],
      [i - 0.2, e - 0.25, c + 2.98],
      [n + 0.2, e - 0.25, c + 2.98],
      [n + 0.2, -e + 0.25, c + 2.98]
    ],
    0.97
  ), v.finish();
  for (let E = 0; E < 3; E++) {
    const f = [-2.8, 0, 2.8][E];
    o.box(`${s}_ROOF_HVAC_${E}`, [r - 0.8, f, c + 3.18], [1.15, 0.86, 0.4], "white", "superstructure", void 0, 0.045);
    const A = new M(o, `${s}_ROOF_FAN_${E}`, "dark", "superstructure");
    A.rod([r - 0.8, f, c + 3.37], [r - 0.8, f, c + 3.4], 0.27, void 0, 24), A.finish(!0);
  }
  const h = new M(o, `${s}_BALCONY_RAILS`, "white", "superstructure");
  h.rail([...a.map(([E, f]) => [r + E * 1.08, f * 1.09, c + 0.03]), [r + a[0][0] * 1.08, a[0][1] * 1.09, c + 0.03]]), h.finish();
  const w = new M(o, `${s}_WING_BRACKETS`, "white", "superstructure");
  for (const E of [-1, 1])
    for (const f of [n + 1, i - 1]) w.rod([f, E * (e - 2), c - 1.9], [f, E * (e + 0.75), c - 0.2], 0.115, void 0, 6);
  w.finish();
}
function Mo(o, s) {
  const n = ot.funnel, i = n.x, c = s * 6.3, e = n.z0, a = n.top, r = new M(o, `FUNNEL_${s}`, "white", "superstructure"), d = at(3.3, 2.05, 0.8, 5), p = [
    [e, 0, 1],
    [e + 7, 0, 1],
    [a - 1, -1.1, 1.13],
    [a, -1.5, 1.2]
  ].map(([E, f, A]) => d.map(([R, y]) => [i + R + f, c + y * A, E]));
  r.loft(p), r.finish(!0), o.slab(`FUNNEL_SOOT_${s}`, i - 4.6, i + 1.4, c - 2.35, c + 2.35, a + 0.012, 0.08, "dark", "superstructure", 0.6), [-2.3, 0, 2.15].forEach((E, f) => {
    const A = new S.Vector3(i + E - 1.1, c, a - 0.5), R = new S.Vector3(i + E - 2, c, a + 1.8), y = R.clone().sub(A).normalize(), t = new S.Vector3().crossVectors(y, new S.Vector3(0, 1, 0)).normalize(), l = new S.Vector3().crossVectors(y, t), m = f === 0 ? 0.48 : 0.64, g = 40, T = (B, I, D, F, z, et) => {
      const X = new M(o, B, et, "superstructure"), nt = [
        [I, F],
        [D, F],
        [D, z],
        [I, z]
      ].map(
        ([j, k]) => Array.from({ length: g }, (wt, _t) => {
          const dt = C * _t / g, it = j.clone().addScaledVector(t, k * Math.cos(dt)).addScaledVector(l, k * Math.sin(dt));
          return [it.x, it.y, it.z];
        })
      );
      X.loft(nt, !1);
      for (let j = 0; j < g; j++) X.f.push([3 * g + j, 3 * g + (j + 1) % g, (j + 1) % g, j]);
      X.finish(!0);
    };
    T(`EXHAUST_${s}_${f}`, A, R, m, m - 0.06, "steel"), T(`EXHAUST_BLACK_${s}_${f}`, R.clone().addScaledVector(y, -0.9), R.clone().addScaledVector(y, 3e-3), m + 8e-3, m - 0.065, "dark");
    const L = new M(o, `EXHAUST_INTERIOR_${s}_${f}`, "dark", "superstructure"), x = R.clone().addScaledVector(y, -1.1), H = R.clone().addScaledVector(y, -1.08);
    L.rod([x.x, x.y, x.z], [H.x, H.y, H.z], m - 0.07, void 0, g), L.finish();
  });
  const _ = 27.2, b = 2.07, v = c + s * 2.063, h = [[i - b, v, _ - b], [i + b, v, _ - b], [i + b, v, _ + b], [i - b, v, _ + b]], w = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([E, f]) => [s > 0 ? 1 - E : E, f]);
  o.mesh(`FUNNEL_EMBLEM_${s}`, h, [[0, 1, 2, 3]], "emblem", "superstructure", void 0, !1, [w]);
}
function So(o) {
  const s = ot.levels, n = s.main, i = gt(-30.5, 27.4, 8.85, n, s.D3, 0.2, 0, 0, 0.65), c = new S.Mesh(i, o.mats.white);
  c.name = "XL2_LOWER_CORE", c.castShadow = !0, c.receiveShadow = !0, o.group("superstructure").add(c), o.slab("D2_PERIMETER", -30.7, 1.65, -11.1, 11.1, s.D2 - 0.22, 0.22, "deck", "superstructure"), o.slab("D2_INBOARD", 1.65, 14, -8.8, 8.8, s.D2 - 0.22, 0.22, "deck", "superstructure"), o.slab("D2_FORWARD", 14, 27.5, -11.1, 11.1, s.D2 - 0.22, 0.22, "deck", "superstructure"), o.slab("D3_PERIMETER", -30.7, 27.5, -11.1, 11.1, s.D3 - 0.24, 0.24, "white", "superstructure");
  for (const h of [-1, 1]) {
    const w = h * 11.02;
    (h === -1 ? [[-30.5, 1.5], [14, 27.4]] : [[-2, 1.5], [14, 27.4]]).forEach(([f, A], R) => o.box(`LOWER_SIDE_${h}_${R}`, [(f + A) / 2, w, (n + s.D3) / 2], [A - f, 0.25, s.D3 - n], "white", "superstructure", void 0, 0.09));
    for (const f of [1.65, 14]) o.box(`BOAT_COLUMN_${h}_${f}`, [f, w, (n + s.D3) / 2], [0.48, 0.28, s.D3 - n], "white", "superstructure", void 0, 0.12);
    if (o.box(`BOAT_LINTEL_${h}`, [7.8, w, 10.75], [12.2, 0.25, 1], "white", "superstructure", void 0, 0.12), h === 1) {
      for (const A of [-30.5, -25, -19.5, -14, -8.5, -3]) o.box(`PORT_WALK_COLUMN_${A}`, [A, w, 6.2], [0.45, 0.26, 3.7], "white", "superstructure", void 0, 0.08);
      o.box("PORT_WALK_SILL", [-16.7, w, 4.85], [27.6, 0.24, 0.98], "white", "superstructure", void 0, 0.04), o.box("PORT_WALK_HEADER", [-16.7, w, 9.95], [27.6, 0.24, 2.6], "white", "superstructure", void 0, 0.05);
      const f = new M(o, "PORT_WORK_RAILS", "white", "superstructure");
      f.rail([[-30.3, 11.05, 5.35], [-2.5, 11.05, 5.35]], 0.85), f.finish();
    }
    for (const f of [5.8, 9.2])
      [16, 20.3, 24.4].forEach((A, R) => {
        f - 0.45 > tt(A)[2] && ct(o, `LOWER_WIN_${h}_${f}_${R}`, A, w + h * 0.14, f);
      });
    [-27, -21, -15, -9, -3].forEach((f, A) => ct(o, `HANGAR_SIDE_WINDOW_${h}_${A}`, f, w + h * 0.14, 12.1, 0.5, 0.73)), h === -1 && [-27, -20, -13, -6].forEach((f, A) => ct(o, `LOWER_PORT_${A}`, f, w - 0.14, 6.05, 0.35, 0.35));
  }
  [[11.25, 14.55], [14.55, 17.85], [17.85, 21.15]].forEach(([h, w], E) => {
    const f = 27.1 - (h - 11.25) * 0.14;
    let A = gt(-9.5, f, 10.92 - (h - 11.25) * 0.1, h, w, 0.46, 0, 0.33, 0.7);
    if (w > 13.6)
      for (const y of [-1, 1]) {
        const t = new M(o, "GALLERY_TOOL", "white", "superstructure");
        t.box([-4, y * 10.25, 17.55], [11.6, 3.2, 8]);
        const l = Et(t.v, t.f, { smooth: !1 }), m = Gt(A, l, "subtract");
        A.dispose(), l.dispose(), A = m;
      }
    const R = new S.Mesh(A, o.mats.white);
    R.name = `XL2_UPPER_LEVEL_${E}`, R.castShadow = !0, R.receiveShadow = !0, o.group("superstructure").add(R);
    for (const y of [-1, 1]) {
      const t = y * (10.92 - (h - 11.25) * 0.1 - 0.17);
      [-7.7, -3.5, 2.8, 7.5, 12.5, 17.3, 22].forEach((l, m) => {
        ct(o, `CABIN_${E}_${y}_${m}`, l, l < 1.8 && h + 1.55 > 13.55 ? y * 8.73 : t, h + 1.55, l > 12 ? 0.58 : 0.88, 0.85);
      });
    }
    [-7.7, -3.8, 0, 3.8, 7.7].forEach((y, t) => ct(o, `FRONT_CABIN_${E}_${t}`, f - 0.21, y, h + 1.55, 0.62, 0.85, [1, 0, 0.14]));
  });
  const a = gt(-30.5, -9.5, 11.12, 11.25, 13.3, 0, 0, 0, 0.4), r = new S.Mesh(a, o.mats.white);
  r.name = "XL2_HELIDECK_LOWER_BELT", r.castShadow = !0, r.receiveShadow = !0, o.group("superstructure").add(r), o.slab("HELIDECK", -32.3, -10.2, -11.65, 11.65, s.helideck - 0.32, 0.32, "white", "superstructure", 1.2), o.slab("HELIDECK_SURFACE", -32.05, -10.2, -11.42, 11.42, s.helideck, 0.055, "deck", "superstructure", 1);
  const d = gt(-11, 1, 8.7, s.D3, 21.15, 0, 0, 0, 0.4), p = new S.Mesh(d, o.mats.white);
  p.name = "XL2_HANGAR", p.castShadow = !0, p.receiveShadow = !0, o.group("superstructure").add(p);
  for (const h of [-1, 1]) {
    o.box(`HANGAR_DOOR_${h}`, [-11.03, h * 4.1, 17.05], [0.1, 7.3, 6.65], "steel", "superstructure", void 0, 0.08);
    const w = new M(o, `HANGAR_SHUTTER_SEAMS_${h}`, "white", "superstructure");
    for (let E = 0; E < 18; E++) w.box([-11.095, h * 4.1, 13.8 + E * 0.38], [0.04, 7.22, 0.035]);
    w.finish(), o.box(`HANGAR_DOOR_JAMB_${h}`, [-11.11, h * 8.3, 17.05], [0.18, 0.18, 6.8], "white", "superstructure");
  }
  o.box("HANGAR_DIVIDER", [-11.15, 0, 17.1], [0.2, 0.36, 7], "white", "superstructure"), o.slab("SERVICE_ROOF", -10.7, 24.7, -9.8, 9.8, 21.15, 0.14, "deck", "superstructure", 0.65);
  for (const h of [-1, 1]) {
    o.slab(`SIDE_SERVICE_${h}`, -0.2, 16.1, Math.min(h * 10.9, h * 8), Math.max(h * 10.9, h * 8), 19.05, 0.15, "deck", "superstructure", 0.12);
    const w = new M(o, `SIDE_SERVICE_RAILS_${h}`, "white", "superstructure");
    w.rail([[-0.1, h * 10.65, 19.2], [16, h * 10.65, 19.2]]), w.finish(), Bt(o, `SERVICE_STAIR_${h}`, [1, h * 10.1, 19.2], [6.5, h * 10.1, 22.05], 0.95);
  }
  Ht(o, "FORWARD_BRIDGE", 18.3, 27.2, 22.05, 10.1), Ht(o, "AFT_CONTROL", -6, 0.5, 22.05, 8.6);
  for (const h of [-1, 1]) Mo(o, h);
  const u = new M(o, "HELIDECK_RAILS", "white", "superstructure");
  u.rail([[-11.3, -11.6, 13.59], [-31.2, -11.6, 13.59], [-32.05, -10.7, 13.59], [-32.05, 10.7, 13.59], [-31.2, 11.6, 13.59], [-11.3, 11.6, 13.59]]), u.finish();
  const _ = new M(o, "HELIDECK_MARKS", "yellow", "superstructure");
  _.torus([-23, 0, 13.626], 6.4, 0.29, "Z", 96, 4), _.finish(), o.textDecal("HELIDECK_H", "H", [-23, 0, 13.68], 4, "#eff2ed", [0, 0, 1], "superstructure");
  const b = new M(o, "HELIDECK_OCTAGON", "white", "superstructure"), v = Array.from({ length: 8 }, (h, w) => [
    -23 + 8.4 * Math.cos(Math.PI / 8 + C * w / 8),
    8.4 * Math.sin(Math.PI / 8 + C * w / 8),
    13.64
  ]);
  b.pipe([...v, v[0]], 0.13, 4), b.finish();
  for (const h of [-30.8, -15]) o.textDecal(`FLIGHT_LOAD_${h}`, "10.6 t", [h, 0, 13.66], 1.05, "#eff2ed", [0, 0, 1], "superstructure");
}
function yo(o, s, n, i, c = 16) {
  for (let e = 0; e < c; e++) {
    const a = C * e / c;
    o.rod([s[0] + n * Math.cos(a), s[1] + n * Math.sin(a), i], [s[0] + n * Math.cos(a), s[1] + n * Math.sin(a), i + 0.055], 0.037, void 0, 6);
  }
}
function vo(o, s) {
  const n = s.id, [i, c, e] = s.anchor, a = n === "FORE" ? 3.6 : 3.15;
  o.cylinder(`CRANE_${n}_FOUNDATION`, [i, c, e + 0.1], 1.7, 0.55, "white", "equipment"), o.cylinder(`CRANE_${n}_PEDESTAL`, [i, c, e + a / 2], 1.37, a, "orange", "equipment");
  const r = new M(o, `CRANE_${n}_SLEW_RINGS`, "dark", "equipment");
  for (const l of [e + a - 0.12, e + a + 0.06]) r.torus([i, c, l], 1.36, 0.04);
  yo(r, [i, c], 1.42, e + a, 32), r.finish(!0);
  const d = S.MathUtils.degToRad(s.home_yaw), { joint: p, content: u } = pt(`XL2_CRANE_${n}_SLEW`, o.group("equipment"), [i, c, e + a]);
  p.rotation.y = d;
  const _ = new M(o, `CRANE_${n}_TOWER`, "orange", "equipment", u);
  _.rod([0, 0, 0], [0, 0, 3.4], 1.23, 1.05, 32), _.box([-0.05, 0, 3.2], [2.8, 2.9, 0.25]), _.finish(!0);
  const b = s.boom_length, v = new M(o, `CRANE_${n}_BOOM`, "orange", "equipment", u);
  v.loft(
    [
      [0, 1.05, 1.85, 2.4],
      [b * 0.7, 0.82, 1.35, 2.7],
      [b, 0.48, 0.83, 3]
    ].map(([l, m, g, T]) => [
      [l, -m, T - g / 2],
      [l, m, T - g / 2],
      [l, m, T + g / 2],
      [l, -m, T + g / 2]
    ])
  ), n === "AFT" && v.loft(
    [
      [3, 1.15],
      [b - 1, 2]
    ].map(([l, m]) => [
      [l, -0.43, m - 0.35],
      [l, 0.43, m - 0.35],
      [l, 0.43, m + 0.35],
      [l, -0.43, m + 0.35]
    ])
  ), v.finish();
  const h = new M(o, `CRANE_${n}_HYDRAULICS`, "orange", "equipment", u), w = new M(o, `CRANE_${n}_RAMS`, "chrome", "equipment", u), E = new M(o, `CRANE_${n}_HOSES`, "rubber", "equipment", u);
  for (const l of [-1, 1]) {
    const m = new S.Vector3(0.1, l * 0.85, 0.6), g = new S.Vector3(b * 0.41, l * 0.7, 1.95), T = m.clone().lerp(g, 0.57);
    h.rod([m.x, m.y, m.z], [T.x, T.y, T.z], 0.2), w.rod([T.x, T.y, T.z], [g.x, g.y, g.z], 0.115);
    for (const L of [m, g]) h.rod([L.x, L.y - 0.18, L.z], [L.x, L.y + 0.18, L.z], 0.29, void 0, 20);
    for (let L = 0; L < 3; L++)
      E.pipe([[-0.5, l * (1.27 + L * 0.06), 0.2], [-1, l * (1.35 + L * 0.06), 1.6], [0, l * (1.31 + L * 0.06), 2.5], [3.2, l * (0.9 + L * 0.06), 2.85]], 0.028, 6);
    h.rod([-0.9, l * 1.2, 3.2], [-2, l * 1.6, 5], 0.065);
  }
  h.finish(!0), w.finish(!0), E.finish(!0), o.box(`CRANE_${n}_CAB`, [-0.65, 0, 4.15], [3, 2.7, 1.8], "orange", "equipment", u, 0.12);
  for (const l of [-1, 1]) o.box(`CRANE_${n}_CAB_GLASS_${l}`, [-0.5, l * 1.365, 4.36], [1.8, 0.05, 0.91], "glass", "equipment", u, 0.05);
  o.box(`CRANE_${n}_CAB_FRONT`, [0.87, 0, 4.37], [0.05, 2, 0.93], "glass", "equipment", u, 0.04);
  const f = new M(o, `CRANE_${n}_PLATFORM`, "orange", "equipment", u);
  f.box([-0.45, 0, 3.19], [4.8, 4.3, 0.12]), f.rail([[-2.8, -2.13, 3.3], [1.95, -2.13, 3.3], [1.95, 2.13, 3.3], [-2.8, 2.13, 3.3], [-2.8, -2.13, 3.3]]), f.finish();
  const A = new M(o, `CRANE_${n}_CABLE`, "dark", "equipment", u);
  for (const l of [-0.32, 0.32])
    A.rod([-1, l, 4.7], [b - 0.3, l, 3.52], 0.029), A.rod([b - 0.3, l, 3.35], [b - 0.3, l, -0.6], 0.029);
  A.finish(!0);
  const R = new M(o, `CRANE_${n}_SHEAVES`, "orange", "equipment", u);
  for (const [l, m, g] of [[b - 0.5, 3.15, 0.48], [b - 0.3, -0.7, 0.38]])
    R.rod([l, -0.28, m], [l, 0.28, m], g, void 0, 24);
  const y = Array.from({ length: 17 }, (l, m) => [
    b - 0.3 + 0.27 * Math.sin(Math.PI * 1.6 * m / 16),
    0,
    -1.3 - 0.27 * Math.cos(Math.PI * 1.6 * m / 16)
  ]);
  R.pipe(y, 0.085), R.finish(!0);
  const t = new M(o, `CRANE_${n}_LADDER`, "orange", "equipment");
  for (let l = 0; l < Math.floor((a + 3.2) / 0.3); l++) {
    const m = e + l * 0.3;
    t.rod([i - 1.4, c - 0.34, m], [i - 1.4, c + 0.34, m], 0.034, void 0, 6);
  }
  for (const l of [-0.39, 0.39]) t.rod([i - 1.4, c + l, e], [i - 1.4, c + l, e + a + 3.2], 0.045, void 0, 6);
  t.finish();
  for (const l of [-1, 1]) o.textDecal(`CRANE_${n}_BRAND_${l}`, "MACGREGOR", [b * 0.43, l * 0.85, 2.55], 0.46, "#f0efe1", [0, l, 0], "equipment", u);
  return { id: n, node: p, homeRad: d };
}
function To(o, s) {
  const [n, i, c] = s.anchor;
  o.cylinder("RESEARCH_CRANE_BASE", [n, i, c + 0.8], 0.64, 1.6, "orange", "equipment");
  const { joint: e, content: a } = pt("XL2_CRANE_RESEARCH_SLEW", o.group("equipment"), [n, i, c + 1.6]);
  e.rotation.y = Math.PI;
  const r = new M(o, "RESEARCH_KNUCKLE_ARMS", "orange", "equipment", a), d = [[0, 0, 0], [0, 0, 3.9], [5.1, 0, 5.1], [8.8, 0, 3.3], [3.6, 0, 2.7]];
  for (let b = 0; b < d.length - 1; b++) {
    const v = new S.Vector3(...d[b]), h = new S.Vector3(...d[b + 1]), w = h.clone().sub(v).normalize(), E = new S.Vector3(0, 1, 0), f = new S.Vector3().crossVectors(w, E).normalize();
    r.loft(
      [v, h].map(
        (A) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([R, y]) => {
          const t = A.clone().addScaledVector(E, R * 0.34).addScaledVector(f, y * 0.38);
          return [t.x, t.y, t.z];
        })
      )
    );
  }
  for (const b of d.slice(1)) r.rod([b[0], -0.49, b[2]], [b[0], 0.49, b[2]], 0.39, void 0, 24);
  r.finish();
  const p = new M(o, "RESEARCH_KNUCKLE_RAMS", "chrome", "equipment", a), u = new M(o, "RESEARCH_KNUCKLE_CYLINDERS", "orange", "equipment", a);
  for (const [b, v] of [[[0, 0, 1], [3.7, 0, 4.7]], [[4.7, 0, 4.6], [7.4, 0, 3.1]]]) {
    const h = new S.Vector3(...b), w = new S.Vector3(...v), E = h.clone().lerp(w, 0.58);
    u.rod([h.x, h.y, h.z], [E.x, E.y, E.z], 0.16), p.rod([E.x, E.y, E.z], [w.x, w.y, w.z], 0.095);
  }
  u.finish(!0), p.finish(!0);
  const _ = new M(o, "RESEARCH_KNUCKLE_HOSES", "dark", "equipment", a);
  for (const b of [-0.06, 0, 0.06]) _.pipe(d.map(([v, h, w]) => [v, h + 0.42 + b, w + 0.27]), 0.027, 6);
  return _.finish(!0), o.textDecal("RESEARCH_CRANE_BRAND", "TRIPLEX", [2.8, -0.37, 4.68], 0.3, "#f0efe1", [0, -1, 0], "equipment", a), { id: "RESEARCH", node: e, homeRad: Math.PI };
}
function bt(o, s, n, i = "orange") {
  const [c, e, a] = [6.05, 2.44, 2.59], r = o.empty(s, n, "equipment");
  o.box(`${s}_BODY`, [0, 0, a / 2], [c, e, a], i, "equipment", r, 0.035);
  const d = new M(o, `${s}_CORRUGATION`, i, "equipment", r), p = new M(o, `${s}_FITTINGS`, "steel", "equipment", r);
  for (let u = 0; u < Math.max(1, Math.floor((c - 0.36) / 0.26)); u++) {
    const _ = -c / 2 + 0.18 + u * 0.26;
    for (const b of [-1, 1]) d.box([_, b * (e / 2 + 0.025), a / 2], [0.065, 0.05, a - 0.2]);
    d.box([_, 0, a + 0.02], [0.065, e - 0.15, 0.04]);
  }
  for (const u of [-1, 1])
    d.box([0, u * e / 2, 0.07], [c + 0.06, 0.08, 0.14]), d.box([0, u * e / 2, a - 0.07], [c + 0.06, 0.08, 0.14]);
  for (const u of [-e * 0.37, -e * 0.13, e * 0.13, e * 0.37]) {
    p.rod([-c / 2 - 0.045, u, 0.12], [-c / 2 - 0.045, u, a - 0.12], 0.029, void 0, 6);
    for (const _ of [0.25, a / 2, a - 0.25]) p.box([-c / 2 - 0.075, u, _], [0.08, 0.15, 0.1]);
  }
  for (const u of [-c / 2, c / 2])
    for (const _ of [-e / 2, e / 2])
      for (const b of [0.08, a - 0.08]) p.box([u, _, b], [0.15, 0.15, 0.15]);
  d.finish(), p.finish();
  for (const u of [-1, 1])
    o.textDecal(`${s}_CN_${u}`, "中国南极考察队", [0, u * (e / 2 + 0.065), a * 0.6], 0.32, "#f0efe1", [0, u, 0], "equipment", r, !0), o.textDecal(`${s}_EN_${u}`, "CHINARE", [0, u * (e / 2 + 0.065), a * 0.4], 0.39, "#f0efe1", [0, u, 0], "equipment", r, !1);
  return r;
}
function Lo(o, s, n, i, c, e = 1) {
  const a = o.empty(s, [n, i, c], "equipment"), r = new M(o, `${s}_BASE`, "white", "equipment", a);
  r.box([0, 0, 0.13], [2.2 * e, 1.8 * e, 0.26]), r.box([-0.7 * e, 0, 0.6 * e], [0.18, 1.5 * e, 1 * e]), r.box([0.7 * e, 0, 0.6 * e], [0.18, 1.5 * e, 1 * e]), r.finish();
  const d = new M(o, `${s}_DRUM`, "dark", "equipment", a);
  d.rod([-0.7 * e, 0, 0.83 * e], [0.7 * e, 0, 0.83 * e], 0.38 * e, void 0, 24);
  for (const b of [-0.62 * e, 0.62 * e]) d.rod([b - 0.04, 0, 0.83 * e], [b + 0.04, 0, 0.83 * e], 0.64 * e, void 0, 24);
  d.finish(!0);
  const p = new M(o, `${s}_ROPE`, "rope", "equipment", a), u = o.tier === "high" ? 21 : o.tier === "medium" ? 11 : 1, _ = o.tier === "low" ? 8 : 16;
  p.loft(
    Array.from({ length: 2 * u + 1 }, (b, v) => {
      const h = (v % 2 ? 0.444 : u === 1 ? 0.427 : 0.415) * e;
      return Array.from(
        { length: _ },
        (w, E) => [
          (-0.57 + v * 0.57 / u) * e,
          h * Math.cos(E * C / _),
          0.83 * e + h * Math.sin(E * C / _)
        ]
      );
    }),
    !1,
    !0
  ), p.finish(!0), o.box(`${s}_MOTOR`, [0.98 * e, 0, 0.83 * e], [0.65 * e, 0.6 * e, 0.6 * e], "steel", "equipment", a, 0.08);
}
function xo(o, s) {
  const n = o.empty(`LIFEBOAT_${s.id}`, s.anchor, "equipment"), i = 8.1, c = 1.75, e = new M(o, `LIFEBOAT_${s.id}_SHELL`, "orange_boat", "equipment", n), a = at(i / 2, c, 1.45, 6), r = [
    [0, 0.4, 0.7],
    [0.45, 0.83, 0.97],
    [1.05, 1, 1],
    [1.36, 0.98, 0.95],
    [2.32, 0.81, 0.79],
    [2.8, 0.5, 0.63]
  ].map(([f, A, R]) => a.map(([y, t]) => [y * R, t * A, f]));
  e.loft(r), e.finish(!0);
  const d = new M(o, `LIFEBOAT_${s.id}_FENDER`, "rubber", "equipment", n), p = at(i / 2 + 0.03, c + 0.04, 1.45, 8).map(([f, A]) => [f, A, 1.08]);
  d.pipe([...p, p[0]], 0.095), d.finish(!0);
  const u = new M(o, `LIFEBOAT_${s.id}_CABIN_WINDOWS`, "glass", "equipment", n);
  for (const f of [-1, 1]) {
    for (const A of [-1.9, -0.8, 0.3, 1.4]) {
      const R = [[A - 0.32, f * 1.62, 1.67], [A + 0.32, f * 1.62, 1.67], [A + 0.32, f * 1.47, 2.16], [A - 0.32, f * 1.47, 2.16]];
      f > 0 && R.reverse(), o.plate(`LIFEBOAT_${s.id}_WIN_${f}_${A}`, R, 0.028, "glass", "equipment", n);
    }
    u.rod([-2.8, f * 1.2, 1.8], [-2.8, f * 1.2, 2.1], 0.15, void 0, 12);
  }
  u.finish(), o.box(`LIFEBOAT_${s.id}_FRONT_NARROW_WINDOW`, [3.16, 0, 1.73], [0.08, 0.9, 0.22], "glass", "equipment", n, 0.06);
  const _ = new M(o, `LIFEBOAT_${s.id}_HANDRAILS`, "white", "equipment", n);
  for (const f of [-1, 1]) _.pipe([[-2.8, f * 0.65, 2.45], [-2, f * 0.7, 2.86], [1.9, f * 0.7, 2.86], [2.8, f * 0.65, 2.45]], 0.03, 6);
  _.finish(), o.textDecal(`LIFEBOAT_${s.id}_NUMBER`, s.id, [0, -1.61, 1.43], 0.36, "#f0efe1", [0, -1, 0], "equipment", n);
  const [b, v, h] = s.anchor, w = v > 0 ? 1 : -1, E = new M(o, `LIFEBOAT_${s.id}_DAVIT`, "white", "equipment");
  for (const f of [b - 2.5, b + 2.5])
    E.rod([f, w * 8.8, 4.5], [f, w * 8.8, 9.7], 0.16, void 0, 12), E.rod([f, w * 8.8, 9.7], [f, w * 11, 9.7], 0.2, void 0, 12), E.rod([f, w * 9, 8.7], [f, w * 10.8, 9.7], 0.12), E.rod([f, w * 10.55, 9.7], [f, w * 10.55, h + 2.4], 0.022, void 0, 6), E.rod([f, w * 8.9, 4.5], [f, w * 10.4, h + 0.15], 0.12);
  E.finish(!0);
}
function $o(o) {
  const n = new M(o, "MAIN_MAST_FRAME", "white", "equipment"), i = new M(o, "MAIN_MAST_RAILS", "white", "equipment");
  for (const e of [-1, 1])
    for (const a of [-1, 1]) n.rod([8.3 + e * 1.6, a * 1.7, 21.25], [8.3 + e * 0.65, a * 0.65, 33.2], 0.15, 0.1, 12);
  for (const e of [25.8, 29.4, 33.2]) {
    n.box([8.3, 0, e], [4.5, 4.5, 0.18]), i.rail([[8.3 - 2.2, -2.2, e + 0.1], [8.3 + 2.2, -2.2, e + 0.1], [8.3 + 2.2, 2.2, e + 0.1], [8.3 - 2.2, 2.2, e + 0.1], [8.3 - 2.2, -2.2, e + 0.1]], 0.9);
    for (const a of [-1, 1]) n.rod([8.3 - 1.5, a * 1.5, e - 3.2], [8.3 + 1.1, a * 1.1, e - 0.15], 0.075, void 0, 8);
  }
  n.rod([8.3, 0, 33.2], [8.3, 0, 40], 0.18, 0.1, 16);
  for (const e of [34, 35.5, 37, 38.5])
    n.rod([8.3, 0, e], [8.3, 2.3, e], 0.065, void 0, 8), n.rod([8.3, 2.3, e], [8.3, 2.3, e + 0.72], 0.04, void 0, 6);
  for (let e = 0; e < 20; e++) n.rod([8.3 + 0.2, -0.27, 33.5 + e * 0.3], [8.3 + 0.2, 0.27, 33.5 + e * 0.3], 0.03, void 0, 6);
  n.finish(!0), i.finish();
  const c = [];
  [
    [8.3 - 2.8, 29.7, 4],
    [8.3 - 2.3, 33.55, 3.7],
    [8.3, 38.6, 2.5]
  ].forEach(([e, a, r], d) => {
    const p = new M(o, `RADAR_BASE_${d}`, "white", "equipment");
    Math.abs(8.3 - e) > 1e-3 && p.rod([8.3, 0, a - 0.2], [e, 0, a - 0.2], 0.09), p.rod([e, 0, a - 0.2], [e, 0, a + 0.55], 0.16), p.finish(!0);
    const { joint: u, content: _ } = pt(`XL2_RADAR_${d}_PIVOT`, o.group("equipment"), [e, 0, a + 0.55]);
    o.box(`RADAR_${d}_SCANNER`, [0, 0, 0.12], [0.29, r, 0.3], "white", "equipment", _, 0.05), c.push(u);
  }), [
    [21, -5.7, 25.75, 1],
    [21, 5.7, 25.75, 1.05],
    [-3, -4.4, 25.75, 0.95],
    [-3, 4.4, 25.75, 0.68],
    [8.3, 0, 40, 0.42]
  ].forEach(([e, a, r, d], p) => {
    o.cylinder(`DOME_STEM_${p}`, [e, a, r + 0.35], 0.21, 0.7, "white", "equipment");
    const u = new M(o, `RADOME_${p}`, "white", "equipment");
    u.sphere([e, a, r + 0.7 + d * 0.75], [d, d, d]), u.finish(!0);
    const _ = new M(o, `RADOME_SEAM_${p}`, "steel", "equipment");
    _.torus([e, a, r + 0.7 + d * 0.75], d + 8e-3, 0.012, "Z", 40, 6), _.finish(!0);
  });
  for (const e of [-3, 21])
    for (const a of [-1, 1]) {
      const r = new M(o, `BRIDGE_WHIP_${e}_${a}`, "white", "equipment");
      r.rod([e, a * 7, 25.75], [e, a * 7, 31.2], 0.035, 8e-3, 8), r.finish(!0);
    }
  return o.box("FORWARD_NAME_BOARD", [26.66, 0, 26.5], [0.14, 4, 1], "white", "equipment"), o.box("AFT_NAME_BOARD", [-5.82, 0, 26.5], [0.14, 3.5, 1], "white", "equipment"), o.textDecal("FORWARD_NAME", "雪龍 2", [26.76, 0, 26.5], 0.67, "#182026", [1, 0, 0], "equipment", void 0, !0), o.textDecal("AFT_NAME", "雪龍 2", [-5.92, 0, 26.5], 0.6, "#182026", [-1, 0, 0], "equipment", void 0, !0), c;
}
function Oo(o, s) {
  const n = s.geometry, i = n.getAttribute("position"), c = new Float32Array(i.count * 2);
  for (let u = 0; u < i.count; u++)
    c[u * 2] = i.getX(u) / 6, c[u * 2 + 1] = i.getY(u) / 3.84;
  n.setAttribute("uv", new S.BufferAttribute(c, 2));
  const e = o.tier === "high" ? 512 : o.tier === "medium" ? 256 : 128, a = e / 16, r = new Uint8Array(e * e * 4), d = new Uint8Array(e * e * 4);
  for (let u = 0; u < e; u++) {
    const _ = Math.floor(u / a), b = u % a, v = 212 + _ * 73 % 31;
    for (let h = 0; h < e; h++) {
      const w = (u * e + h) * 4, E = (h + _ * 97) % e === 0, A = E || b === 0 ? e === 512 ? 65 : e === 256 ? 126 : 175 : Math.round(v + 6 * Math.sin(u * 17 + Math.sin(h * 0.036)) + (h * 53 + u * 29) % 11);
      r[w] = A, r[w + 1] = A - 5, r[w + 2] = A - 10, r[w + 3] = 255, d[w] = E ? 106 : 128, d[w + 1] = b === 0 ? 156 : b === 1 ? 99 : 128, d[w + 2] = d[w + 3] = 255;
    }
  }
  const p = o.mats.wood;
  p.map = Rt(new S.DataTexture(r, e, e)), p.normalMap = Rt(new S.DataTexture(d, e, e));
}
function Io(o) {
  const s = new Pt(), n = new Pt();
  for (const i of ot.boats) {
    const [c, e, a] = i.anchor, r = Math.sign(e);
    s.box([c, r * 8.876, 7.28], [12, 0.045, 5.88], 6452087), s.box([c, r * 9.85, 10.35], [12, 2, 0.18], 4412506), s.box([c, r * 9.95, 4.49], [12.2, 2.24, 0.18], 4217681);
    for (const d of [-5.62, -3.9, 0, 3.9, 5.62]) s.box([c + d, r * 8.93, 7.28], [0.15, 0.12, 5.85], 10858667);
    for (const d of [-2.5, 2.5]) {
      s.box([c + d, r * 10.14, 4.86], [0.24, 2.11, 0.56], 12306369), s.box([c + d, r * 10.14, 5.14], [0.28, 2.11, 0.11], 2633262), s.box([c + d, r * 10.5, 9.42], [0.45, 0.34, 0.55], 4213072), s.pipe([c + d, r * 10.5, a + 1.83], [c + d, r * 10.5, 9.17], 0.037, 3227463), n.pipe([c + d, r * 10.25, 9.39], [c + d, r * 10.75, 9.39], 0.135, 15121492, 10);
      for (const p of [-1, 1])
        n.pipe([c + d, r * 10.5, a + 2.42], [c + d + 0.15 * p, r * 10.48, 9.13], 0.019, 13027005);
    }
    s.box([c + 4.75, r * 8.94, 5.68], [1.06, 0.11, 2.1], 2503224), s.box([c + 4.75, r * 9.012, 5.68], [0.9, 0.06, 1.97], 10925747), s.box([c + 4.75, r * 9.05, 6.12], [0.43, 0.052, 0.48], 2372410);
    for (const d of [-5.1, 5.1])
      n.box([c + d, r * 10.57, 10.12], [0.7, 0.19, 0.17], 14998210), n.path(
        [
          [c + d, r * 9.15, 4.67],
          [c + d, r * 9.15, 9.9],
          [c + d, r * 10.55, 9.9]
        ],
        0.058,
        14606808
      );
  }
  s.finish(o.group("superstructure"), "XL2_BAY_REVEALS"), n.finish(o.group("equipment"), "XL2_HOIST_SHEAVES", 1);
}
function Po(o) {
  const s = [];
  for (const t of ot.cranes)
    s.push(t.id === "RESEARCH" ? To(o, t) : vo(o, t));
  for (const t of ot.boats) xo(o, t);
  const n = $o(o);
  o.slab("FORE_HATCH_COAMING", 29, 43.5, -7.4, 7.4, 7.5, 0.72, "white", "equipment", 0.18);
  for (let t = 0; t < 4; t++) {
    const l = 30.85 + t * 3.35;
    o.box(`HATCH_LEAF_${t}`, [l, 0, 8.31], [3.25, 14.5, 0.3], "white", "equipment", void 0, 0.07);
    const m = new M(o, `HATCH_CLEATS_${t}`, "steel", "equipment");
    for (const g of [-7.3, 7.3])
      for (const T of [-1.25, 0, 1.25]) m.box([l + T, g, 8.15], [0.12, 0.25, 0.32]);
    m.finish(), o.textDecal(`HATCH_ID_${t}`, `0${t + 1}`, [l, -6.5, 8.49], 0.42, "#182026", [0, 0, 1], "equipment");
  }
  bt(o, "FORE_CARGO_1", [33.4, -3.9, 8.49], "orange"), bt(o, "FORE_CARGO_2", [38.7, 3.3, 8.49], "teal");
  const i = new M(o, "AFT_WORK_TIMBER", "wood", "equipment"), c = Array.from({ length: 49 }, (t, l) => -60.4 + l * 27.3 / 48);
  i.loft(
    c.map((t) => {
      const [l, , m] = tt(t);
      return [
        q(t, -l + 0.24, m + 0.025),
        q(t, l - 0.24, m + 0.025),
        q(t, l - 0.24, m + 0.105),
        q(t, -l + 0.24, m + 0.105)
      ];
    })
  );
  const e = i.finish();
  e && Oo(o, e), Io(o), bt(o, "AFT_LAB_1", [-43, 2.6, 4.6], "red"), bt(o, "AFT_LAB_2", [-54.5, -5.2, 4.6], "red"), [-57, -52, -38, -36, 55, 55].forEach((t, l) => {
    const m = [-8, -8, 8, -7.7, 3.2, -3.2][l];
    Lo(o, `WINCH_${l}`, t, m, tt(t)[2] + 0.15, t > 0 ? 0.8 : 1);
  });
  const a = new M(o, "CTD_ROSETTE", "steel", "equipment"), r = [-38, 4.5, 5.3];
  for (const t of [4.62, 6.25]) a.torus([r[0], r[1], t], 0.72, 0.055);
  for (let t = 0; t < 12; t++) {
    const l = C * t / 12;
    a.rod([r[0] + 0.56 * Math.cos(l), r[1] + 0.56 * Math.sin(l), 4.75], [r[0] + 0.56 * Math.cos(l), r[1] + 0.56 * Math.sin(l), 6.1], 0.13, void 0, 12);
  }
  a.finish(!0);
  for (const t of [-1, 1]) {
    [-4.5, 0].forEach((l, m) => {
      const g = new M(o, `RAFT_${t}_${m}`, "white", "equipment");
      g.sphere([l, t * 9.9, 12.07], [1.35, 0.48, 0.5]), g.finish(!0);
      const T = new M(o, `RAFT_STRAPS_${t}_${m}`, "dark", "equipment");
      for (const L of [-0.66, 0.66]) T.torus([l + L, t * 9.9, 12.07], 0.49, 0.023, "X", 24, 6);
      T.finish(!0);
    });
    for (const l of [-28, -12, 2, 23, 35]) {
      const m = l < 0 ? 13.6 : l < 25 ? 21.3 : 7.55, g = new M(o, `LIFERING_${t}_${l}`, "orange", "equipment");
      g.torus([l, t * (l < 0 ? 11.4 : 9.4), m + 0.75], 0.3, 0.09, "Y", 24, 8), g.finish(!0);
    }
    [-27, -17, -6, 6, 17, 24].forEach((l, m) => {
      const g = t * (l < 0 ? 8.92 : 9.43), T = l < 0 ? 4.7 : 19.2;
      Ro(o, `WEATHER_DOOR_${t}_${m}`, l, g, T, t, 0.88, 2.05, "equipment"), o.box(`FIRE_CABINET_${t}_${m}`, [l + 1.2, g + t * 0.07, T + 0.95], [0.48, 0.15, 0.7], "red", "equipment", void 0, 0.045);
    });
  }
  [-58, -58, -35, -35, 53, 53, 58, 58].forEach((t, l) => {
    const m = [-7, 7, -9, 9, -6, 6, -2, 2][l], g = t < 0 ? 4.7 - (t === -35 ? 0.1 : 0) : t === 53 ? 8.5 : 9.2, T = new M(o, `BOLLARD_${l}`, "dark", "equipment");
    T.box([t, m, g], [1.7, 0.85, 0.13]);
    for (const L of [-0.48, 0.48])
      T.rod([t + L, m, g], [t + L, m, g + 0.67], 0.2, void 0, 16), T.rod([t + L, m, g + 0.64], [t + L, m, g + 0.73], 0.29, void 0, 16);
    T.finish(!0);
  });
  for (const t of [-1, 1]) {
    const l = new M(o, `DECK_PIPE_${t}`, "white", "equipment");
    l.pipe([[-29, t * 8.75, 4.85], [-29, t * 8.75, 5.2], [-12, t * 8.75, 5.2], [-12, t * 8.75, 6.6]], 0.075, 10), l.finish(!0);
    for (const m of [2, 8, 14]) {
      o.box(`VENT_DARK_${t}_${m}`, [m, t * 10.18, 20], [1.9, 0.07, 1.4], "dark", "equipment");
      const g = new M(o, `VENT_SLATS_${t}_${m}`, "steel", "equipment");
      for (let T = 0; T < 12; T++) g.box([m, t * 10.25, 19.4 + T * 0.11], [1.83, 0.12, 0.045]);
      g.finish();
    }
    o.box(`NAV_LAMP_${t}`, [26.4, t * 11, 23.15], [0.28, 0.2, 0.28], t > 0 ? "nav_red" : "nav_green", "equipment", void 0, 0.07);
  }
  const d = new M(o, "FORE_OBSERVATION", "red", "equipment");
  d.rod([59, 0, 9], [59, 0, 12.5], 0.34, 0.22, 20), d.box([59, 0, 12.5], [2, 3, 0.16]), d.rail([[58, -1.5, 12.6], [60, -1.5, 12.6], [60, 1.5, 12.6], [58, 1.5, 12.6], [58, -1.5, 12.6]]), d.finish(!0), Bt(o, "AFT_DECK_STAIR", [-35, -9, 4.6], [-29, -9, 7.9], 1.05, "equipment"), [[24, -5, 26], [24, 5, 26], [-4, -4, 26], [-4, 4, 26]].forEach(([t, l, m], g) => {
    const T = new M(o, `SEARCHLIGHT_${g}`, "yellow", "equipment");
    T.rod([t, l, m], [t, l, m + 0.65], 0.18), T.rod([t - 0.36, l, m + 1], [t + 0.36, l, m + 1], 0.4, void 0, 24), T.finish(!0);
    const L = new M(o, `SEARCHLIGHT_GLASS_${g}`, "lamp", "equipment");
    L.rod([t + 0.36, l, m + 1], [t + 0.38, l, m + 1], 0.32, void 0, 24), L.finish();
  });
  for (let t = 0; t < 10; t++) {
    const l = -29 + t * 5.8;
    for (const m of [-1, 1]) o.box(`DECK_LIGHT_${t}_${m}`, [l, m * 11.2, 10.95], [0.42, 0.12, 0.2], "lamp", "equipment", void 0, 0.04);
  }
  for (const t of [-1, 1]) {
    const l = new M(o, `BULWARK_WHITE_STRIPE_${t}`, "white", "equipment");
    for (const [x, H] of [[-60.5, -31], [28.1, 60.7]])
      for (let B = 0; B < 65; B++) {
        const I = x + (H - x) * B / 65, D = x + (H - x) * (B + 1) / 65, [F, , z] = tt(I), [et, , X] = tt(D);
        l.loft([
          [q(I, t * (F + 8e-3), z + 0.77), q(I, t * (F + 0.018), z + 0.77), q(I, t * (F + 0.018), z + 0.97), q(I, t * (F + 8e-3), z + 0.97)],
          [q(D, t * (et + 8e-3), X + 0.77), q(D, t * (et + 0.018), X + 0.77), q(D, t * (et + 0.018), X + 0.97), q(D, t * (et + 8e-3), X + 0.97)]
        ]);
      }
    l.finish();
    for (const x of [-55, -42, 33, 42, 54]) {
      const [H, , B] = tt(x), I = new M(o, `FAIRLEAD_${t}_${x}`, "dark", "equipment");
      I.rod([x, t * (H - 0.1), B + 0.42], [x, t * (H + 0.11), B + 0.42], 0.22, void 0, 20), I.finish(!0);
    }
    const m = 55.2, g = 4.7, T = t * (ut(m, g) + 0.04);
    o.box(`ANCHOR_RECESS_${t}`, [m, T, g], [1.5, 0.15, 0.97], "dark", "equipment", void 0, 0.12);
    const L = new M(o, `ANCHOR_${t}`, "steel", "equipment");
    L.rod([m, T + t * 0.13, g + 0.35], [m - 0.12, T + t * 0.14, g - 0.35], 0.1, void 0, 12);
    for (const x of [-1, 1]) L.rod([m - 0.12, T + t * 0.15, g - 0.3], [m + x * 0.51, T + t * 0.17, g - 0.16], 0.1, void 0, 10);
    L.finish(!0);
    for (const x of [-31.2, -10.5, 26.8]) {
      const H = x < 0 ? 4.6 : 7.8, B = x < 0 ? 13.4 : 20.8, I = t * 10.6, D = new M(o, `FIXED_LADDER_${t}_${x}`, "white", "equipment");
      for (const F of [-0.29, 0.29]) D.rod([x + F, I, H], [x + F, I, B], 0.037, void 0, 6);
      for (let F = 0; F < Math.ceil((B - H) / 0.29); F++) D.rod([x - 0.29, I, H + F * 0.29], [x + 0.29, I, H + F * 0.29], 0.026, void 0, 6);
      D.finish();
    }
    [-27, -21, -15, -7, 0, 16, 22].forEach((x, H) => {
      const B = x < -9 ? 13.5 : 21.25, I = t * (x < -9 ? 10.7 : 8.1), D = new M(o, `ROOF_VENT_${t}_${H}`, "white", "equipment");
      D.rod([x, I, B], [x, I, B + 0.65], 0.18, void 0, 12), D.rod([x, I, B + 0.55], [x, I, B + 0.68], 0.36, void 0, 16), D.finish(!0), o.box(`ROOF_SERVICE_BOX_${t}_${H}`, [x + 0.6, I, B + 0.18], [0.42, 0.4, 0.32], "white", "equipment", void 0, 0.03);
    });
  }
  const p = new M(o, "STERN_AFRAME", "orange", "equipment"), u = 4.62;
  for (const t of [-1, 1]) {
    const l = t * 6.4;
    p.rod([-58, l, u], [-60, l, 8.3], 0.16, void 0, 12), p.rod([-56.7, l, u + 0.5], [-59.4, l, 7.4], 0.12, void 0, 12), o.cylinder(`AFRAME_FOOT_${t}`, [-58, l, u + 0.15], 0.4, 0.35, "white", "equipment");
  }
  p.rod([-60, -6.4, 8.3], [-60, 6.4, 8.3], 0.2, void 0, 16), p.finish(!0);
  const _ = new M(o, "AFT_SCIENCE_RACK", "white", "equipment");
  for (const t of [-7.5, 7.5]) {
    for (const l of [-39, -36]) _.rod([l, t, 4.62], [l, t, 6.7], 0.07, void 0, 8);
    _.rod([-39, t, 6.7], [-36, t, 6.7], 0.08, void 0, 8);
  }
  _.finish(), [[-37, -3], [-56, 4], [31, -9], [40, 9]].forEach(([t, l], m) => {
    const g = tt(t)[2];
    o.slab(`ACCESS_HATCH_${m}`, t - 0.65, t + 0.65, l - 0.5, l + 0.5, g + 0.04, 0.17, "deck", "equipment", 0.08);
    const T = new M(o, `ACCESS_HATCH_LATCHES_${m}`, "steel", "equipment");
    for (const L of [-0.45, 0.45]) T.box([t + L, l, g + 0.26], [0.17, 0.08, 0.08]);
    T.finish();
  });
  for (const t of [-1, 1]) {
    const l = t * 9.6;
    o.box(`FLIGHT_FIRE_STATION_${t}`, [-11.2, l, 14.6], [0.18, 0.7, 0.7], "red", "equipment", void 0, 0.04);
    const m = new M(o, `FLIGHT_HOSE_${t}`, "red", "equipment");
    m.torus([-11.35, l, 15.5], 0.24, 0.07, "X", 24, 8), m.finish(!0);
    for (const g of [l - 0.35, l + 0.35]) o.box(`FLIGHT_FLOOD_${t}_${g}`, [-11.4, g, 16.15], [0.16, 0.28, 0.21], "lamp", "equipment", void 0, 0.02);
  }
  for (const [t, l, m] of [["STERN", -60, 5.5], ["FORE", 59.4, 12.65]]) {
    const g = new M(o, `FLAGPOLE_${t}`, "white", "equipment"), T = tt(l)[2];
    g.rod([l, 0, T], [l, 0, m + 3.9], 0.075, 0.043, 12), g.rod([l, 0, T], [l, 0, T + 0.6], 0.18, 0.135, 12);
    for (const I of [-1, 1]) g.rod([l, I * 1.4, T], [l, 0, T + 2.35], 0.038, void 0, 6);
    g.finish(!0);
    const L = 18, x = 8, H = [], B = [];
    for (let I = 0; I <= x; I++)
      for (let D = 0; D <= L; D++) {
        const F = D / L, z = I / x;
        H.push([l - 1.75 * F, 0.14 * F * Math.sin(F * 8 + z * 2), m + 3.7 - 1.1 * z - 0.15 * F]);
      }
    for (let I = 0; I < x; I++)
      for (let D = 0; D < L; D++) {
        const F = I * (L + 1) + D;
        B.push([F, F + 1, F + L + 2, F + L + 1]);
      }
    o.mesh(`FLAG_${t}`, H, B, "red", "equipment");
    for (const I of [-1, 1])
      [[0.18, 0.22, 0.115], [0.36, 0.1, 0.038], [0.43, 0.23, 0.038], [0.42, 0.37, 0.038], [0.32, 0.45, 0.038]].forEach(([D, F, z], et) => {
        const X = [];
        for (let nt = 0; nt < 10; nt++) {
          const j = Math.PI * nt / 5, k = nt % 2 === 0 ? z : z * 0.43;
          X.push([l - 1.75 * D + k * Math.sin(j), 0.14 * D * Math.sin(D * 8 + F * 2) + I * 0.016, m + 3.7 - 1.1 * F - 0.15 * D + k * Math.cos(j)]);
        }
        o.mesh(`FLAG_STAR_${t}_${I}_${et}`, X, [Array.from({ length: 10 }, (nt, j) => j)], "yellow", "equipment");
      });
  }
  for (const t of [-1, 1]) {
    o.slab(`AVIATION_GALLERY_${t}`, -12.2, 1.65, Math.min(t * 8.65, t * 11.58), Math.max(t * 8.65, t * 11.58), 13.49, 0.21, "deck", "equipment", 0.1);
    const l = new M(o, `AVIATION_GALLERY_RAIL_${t}`, "white", "equipment");
    l.rail([[-12.1, t * 11.55, 13.75], [1.4, t * 11.55, 13.75]]), l.finish();
  }
  bt(o, "AVIATION_LAB", [-2.2, -10.03, 13.75], "red");
  const b = o.empty("JET_FUEL_TANK", [-8.3, -10.03, 13.75], "equipment"), v = new M(o, "JET_FUEL_FRAME", "white", "equipment", b);
  for (const t of [-3, 3]) {
    for (const l of [-1.1, 1.1]) v.rod([t, l, 0.08], [t, l, 2.55], 0.065, void 0, 8);
    for (const l of [0.08, 2.55]) v.rod([t, -1.1, l], [t, 1.1, l], 0.065, void 0, 8);
  }
  for (const t of [-1.1, 1.1])
    for (const l of [0.08, 2.55]) v.rod([-3, t, l], [3, t, l], 0.065, void 0, 8);
  v.finish();
  const h = new M(o, "JET_FUEL_VESSEL", "white", "equipment", b);
  h.rod([-2.3, 0, 1.25], [2.3, 0, 1.25], 1.04, void 0, 32), h.sphere([-2.3, 0, 1.25], [0.56, 1.04, 1.04]), h.sphere([2.3, 0, 1.25], [0.56, 1.04, 1.04]), h.finish(!0);
  const w = new M(o, "JET_FUEL_STRAPS", "steel", "equipment", b);
  for (const t of [-1.8, 1.8]) w.torus([t, 0, 1.25], 1.055, 0.026, "X", 32, 6);
  w.finish(!0), o.textDecal("JET_FUEL_LABEL", "JET FUEL TANK", [0, -1.06, 1.15], 0.33, "#182026", [0, -1, 0], "equipment", b), o.box("JET_FUEL_HATCH", [0, 0, 2.36], [1.3, 0.9, 0.1], "steel", "equipment", b, 0.05);
  const E = -20, f = -11.185, A = 4.6;
  o.box("SIDE_CARGO_DOOR_SEAL", [E, f, A + 2.5], [3.2, 0.065, 5], "dark", "equipment", void 0, 0.21), o.box("SIDE_CARGO_DOOR", [E, f - 0.047, A + 2.5], [3.04, 0.075, 4.85], "white", "equipment", void 0, 0.19);
  const R = new M(o, "SIDE_CARGO_DOOR_HARDWARE", "steel", "equipment");
  for (const t of [0.45, 1.5, 2.8, 4.25])
    for (const l of [-1, 1]) {
      const m = E + l * 1.47;
      R.rod([m, f - 0.14, A + t], [m, f - 0.14, A + t + 0.23], 0.05, void 0, 8), R.rod([m, f - 0.19, A + t + 0.12], [m - l * 0.23, f - 0.19, A + t + 0.12], 0.035, void 0, 6);
    }
  R.rod([E, f - 0.12, A + 0.15], [E, f - 0.12, A + 4.7], 0.014, void 0, 6), R.finish(!0);
  for (const t of [E - 0.52, E + 0.52]) ct(o, `SIDE_CARGO_PORTHOLE_${t}`, t, f - 0.1, A + 1.65, 0.29, 0.29, void 0, "equipment");
  [-6.8, -4.9, -3].forEach((t, l) => ct(o, `AFT_WORK_CONTROL_${l}`, -30.54, t, 8.2, 1.58, 1.22, [-1, 0, 0], "equipment"));
  const y = new M(o, "HELIDECK_UNDERSIDE_BRACKETS", "white", "equipment");
  for (const t of [-9, -5, 0, 5, 9]) y.rod([-30.2, t, 11.1], [-32, t, 13.25], 0.1, void 0, 8);
  return y.finish(), { cranes: s, radars: n };
}
function Do(o) {
  const s = [];
  for (const n of ot.pods) {
    const i = n.id, c = pt(`POD_${i}`, o.group("propulsion"), n.anchor), e = c.content, a = new M(o, `POD_${i}_STRUT`, "underbody", "propulsion", e);
    a.loft(
      [
        [0.68, 0.3, 0.05],
        [0.58, 0.25, -1.85],
        [0.78, 0.3, -3.15]
      ].map(([f, A, R]) => [[-f, -A, R], [f, -A, R], [f, A, R], [-f, A, R]])
    ), a.finish();
    const r = new M(o, `POD_${i}_BODY`, "underbody", "propulsion", e), d = 32;
    r.loft(
      [
        [-2.3, 0.07],
        [-1.8, 0.5],
        [-1, 0.8],
        [0.7, 0.87],
        [1.6, 0.6],
        [2.2, 0.26]
      ].map(
        ([f, A]) => Array.from({ length: d }, (R, y) => [f, A * Math.cos(C * y / d), -3.15 + A * Math.sin(C * y / d)])
      )
    ), r.finish(!0);
    const p = new M(o, `POD_${i}_COLLAR`, "steel", "propulsion", e);
    p.rod([0, 0, -0.08], [0, 0, 0.05], 0.59, void 0, 40), p.finish(!0);
    const u = pt(`PROP_${i}`, e, [ot.propeller.forward_offset, 0, ot.propeller.axis_z_local]), _ = u.content, b = new M(o, `PROP_${i}_HUB`, "steel", "propulsion", _);
    b.rod([-0.2, 0, 0], [0.5, 0, 0], 0.48, 0.3, 32), b.finish(!0);
    const v = new M(o, `PROP_${i}_BLADES`, "steel", "propulsion", _);
    for (let f = 0; f < 4; f++) {
      const A = C * f / 4, R = [
        [0.38, 0.38, 0],
        [0.7, 0.72, 0.04],
        [1.15, 0.94, 0.1],
        [1.65, 0.91, 0.15],
        [2.04, 0.6, 0.18],
        [2.125, 0.055, 0.18]
      ].map(
        ([y, t, l]) => Array.from({ length: 12 }, (m, g) => {
          const T = C * g / 12, L = Math.cos(T) * t / 2, x = Math.sin(T) * 0.065 * (1 - y / 2.4), H = A + l + L / y;
          return [n.spin_sign * L * 0.75 + x, y * Math.cos(H), y * Math.sin(H)];
        })
      );
      v.loft(R);
    }
    v.finish(!0);
    const [h, w, E] = n.anchor;
    s.push({
      id: i,
      spinSign: n.spin_sign,
      podPivot: c.joint,
      propPivot: u.joint,
      pivotSceneM: [w, E, h],
      propSceneM: [w, E + ot.propeller.axis_z_local, h + ot.propeller.forward_offset]
    });
  }
  return s;
}
function No(o) {
  const s = o.empty("HELICOPTER", [-23.2, 0, 13.65], "helicopter"), n = [-3.2, -2.6, -2.1, -1.9, -1.1, -0.9, -0.1, 0.1, 0.85, 1.05, 1.6, 1.85, 2.2, 2.55, 2.8, 3.2, 3.35], i = [-3.2, -2, 0, 1.7, 2.8, 3.35], c = ht(i, [0.45, 1.1, 1.15, 1, 0.62, 0.05]), e = ht(i, [0.55, 1.1, 1.13, 0.97, 0.64, 0.15]), a = ht(i, [2.1, 2, 2, 1.93, 1.75, 1.59]), r = 64, d = new M(o, "HELI_FUSELAGE", "white", "helicopter", s);
  d.loft(
    n.map((f) => {
      const A = c(f), R = e(f), y = a(f);
      return Array.from({ length: r }, (t, l) => [f, A * Math.cos(C * l / r), y + R * Math.sin(C * l / r)]);
    })
  );
  const p = d.f.map((f) => {
    let A = 0, R = 0, y = 0;
    for (const m of f)
      A += d.v[m][0], R += d.v[m][1], y += d.v[m][2];
    A /= f.length, R /= f.length, y /= f.length;
    const t = [[-1.9, -1.1], [-0.9, -0.1], [0.1, 0.85], [1.05, 1.6]].some(([m, g]) => m < A && A < g) && y > 1.62 && y < 2.55 && Math.abs(R) > 0.73, l = A > 1.65 && A < 2.56 && y > 1.86 && y < 2.6 && Math.abs(R) > 0.22;
    return t || l ? 2 : y > 2.3 ? 1 : 0;
  });
  o.mesh("HELI_FUSELAGE", d.v, d.f, ["white", "red", "glass"], "helicopter", s, !0, void 0, p);
  const u = new M(o, "HELI_ENGINE_COWL", "red", "helicopter", s);
  for (const f of [-1, 1])
    u.sphere([-0.9, f * 0.48, 3.05], [1.1, 0.39, 0.33]), u.rod([-1.5, f * 0.48, 3], [-2.45, f * 0.48, 2.8], 0.23, 0.19, 24);
  u.finish(!0);
  const _ = new M(o, "HELI_TAIL", "white", "helicopter", s);
  _.loft(
    [
      [-2.7, 0.54, 2.25],
      [-5, 0.29, 2.52],
      [-7, 0.17, 2.83]
    ].map(
      ([f, A, R]) => Array.from({ length: r }, (y, t) => [f, A * Math.cos(C * t / r), R + A * Math.sin(C * t / r)])
    )
  ), _.finish(!0), o.plate("HELI_TAIL_FIN", [[-7.2, 0, 2.55], [-7.4, 0, 4.8], [-6.7, 0, 4.55], [-6, 0, 2.7]], 0.12, "white", "helicopter", s), o.plate("HELI_TAILPLANE", [[-6.5, -1.7, 2.78], [-5.75, -1.8, 2.72], [-5.6, 1.8, 2.72], [-6.5, 1.7, 2.78]], 0.07, "white", "helicopter", s);
  for (const f of [-1, 1]) {
    o.textDecal(`HELI_REG_${f}`, "B-70C0", [-5.5, f * 0.32, 2.6], 0.42, "#182026", [0, f, 0], "helicopter", s), o.textDecal(`HELI_CHINARE_${f}`, "CHINARE", [-0.8, f * 1.17, 1.38], 0.24, "#182026", [0, f, 0], "helicopter", s);
    const A = new M(o, `HELI_GEAR_${f}`, "steel", "helicopter", s);
    for (const y of [-1.7, 1.6]) A.rod([y, f * 0.6, 1.35], [y, f * 1.18, 0.44], 0.075, void 0, 10);
    A.finish(!0);
    const R = new M(o, `HELI_WHEEL_${f}`, "rubber", "helicopter", s);
    for (const y of [-1.7, 1.6]) R.rod([y, f * 1.09, 0.35], [y, f * 1.29, 0.35], 0.32, void 0, 24);
    R.finish(!0);
  }
  const b = pt("HELI_MAIN_ROTOR", s, [-0.35, 0, 3.75]), v = b.content, h = new M(o, "HELI_ROTOR_HUB", "steel", "helicopter", v);
  h.rod([0, 0, -0.45], [0, 0, 0.13], 0.14, void 0, 20), h.torus([0, 0, -0.23], 0.35, 0.07), h.finish(!0);
  const w = new M(o, "HELI_MAIN_BLADES", "white", "helicopter", v);
  for (let f = 0; f < 5; f++) {
    const A = C * f / 5, R = Math.cos(A), y = Math.sin(A), t = [[0.24, -0.13, 0], [5.65, -0.2, -0.11], [5.83, 0.17, -0.1], [0.55, 0.21, 0]];
    w.loft([0, 0.045].map((l) => t.map(([m, g, T]) => [m * R - g * y, m * y + g * R, T + l])));
  }
  w.finish();
  const E = new M(o, "HELI_TAIL_ROTOR", "dark", "helicopter", s);
  for (let f = 0; f < 4; f++) {
    const A = C * f / 4;
    E.rod([-7, 0.18, 3.55], [-7 + 0.82 * Math.cos(A), 0.18, 3.55 + 0.82 * Math.sin(A)], 0.065, void 0, 6);
  }
  return E.finish(), b.joint;
}
const Vt = [
  { id: "internal_propulsion_plant", label: "四机柴电电站、变频柜与艏侧推", category: "propulsion", explode: [0, 6, -8] },
  { id: "internal_steering_drive", label: "破冰吊舱回转舵机、滑环与舱内电机", category: "propulsion", explode: [6, 0, -10] },
  { id: "internal_sensors_controller", label: "极地驾驶台 DP/自驾仪与惯导", category: "sensor", explode: [0, 12, 10] },
  { id: "internal_control_wiring", label: "全船控制与高压供电总线", category: "detail", explode: [0, 8, 0] }
];
function Co(o, s, n) {
  const i = jt(), c = Yt(o, s, Vt), e = n.map((u) => ({
    id: u.id,
    sideKey: u.id === "P" ? "p" : "s",
    podPivot: u.podPivot,
    propPivot: u.propPivot,
    podPos: Dt(u.podPivot, o) ?? new S.Vector3(u.id === "P" ? 5 : -5, -2.7, -55),
    propPos: Dt(u.propPivot, o) ?? new S.Vector3(u.id === "P" ? 5 : -5, -5.8, -52.6)
  })), a = [], r = [];
  {
    const u = c.get("internal_propulsion_plant");
    for (const _ of [-1, 1])
      Nt(u, [_ * 4.2, -1.2, -12], 6, 0.72, i), Nt(u, [_ * 4.2, -1.2, -24.5], 4, 0.72, i);
    Ct(u, [0, 0.2, -34.5], [6.4, 2.8, 3.2], i, i.amber);
    for (const _ of e) {
      const b = _.podPos.x;
      Ct(u, [b, 0.2, -41.5], [2.8, 2.6, 3.6], i, i.teal), At(u, [b, -0.1, -45.5], [2.4, 2.2, 2.6], i.copper);
      for (const v of [-0.35, 0, 0.35])
        Z(u, [b + v, 0.2, -46.8], [b + v, _.podPos.y + 4.7, _.podPos.z + 1.9], 0.14, v === 0 ? i.amber : i.copper, void 0, 8);
    }
    Z(u, [-5.4, -3.2, 38], [5.4, -3.2, 38], 1.15, i.steel, void 0, 20), Z(u, [0, -2, 38], [0, 0.6, 38], 0.95, i.copper, void 0, 16);
  }
  {
    const u = c.get("internal_steering_drive");
    for (const _ of e) {
      const { x: b, y: v, z: h } = _.podPos, w = v + 3.4, E = _.propPos.y - w;
      Ft(u, [b, w, h], 2.15, 1.55, 0.75, i.steel, 28), Z(u, [b, v - 0.12, h], [b, w - 0.35, h], 0.78, i.steel, 0.88, 18);
      for (let R = 0; R < 4; R++) {
        const y = R * Math.PI / 2, t = b + 2.15 * Math.cos(y), l = h + 2.15 * Math.sin(y);
        Z(u, [t, w + 0.3, l], [t, w + 1.65, l], 0.42, i.gold, void 0, 12);
      }
      Ft(u, [b, w + 1.4, h], 1.15, 0.92, 1.35, i.steel, 24), At(u, [b, w + 1.4, h + 1.65], [1.2, 1.1, 1.1], i.amber);
      const f = new S.Group();
      f.name = `XL2_INT_POD_YOKE_${_.sideKey}_PIVOT`, f.position.set(b, w, h), u.add(f), At(f, [0, 0.22, 0], [0.9, 0.45, 3.6], i.gold);
      for (const R of [0.85, 1.28, 1.7])
        Z(f, [0, R, 0], [0, R + 0.24, 0], 0.76, i.copper, void 0, 20);
      Z(f, [0, E + 0.3, 0], [0, 1.9, 0], 0.32, i.amber, void 0, 14), Z(f, [0, E, -1.2], [0, E, 1.1], 0.56, i.copper, void 0, 20), Z(f, [0, E, -1.4], [0, E, -1.2], 0.4, i.steel, 0.56, 16), a.push({ src: _.podPivot, target: f });
      const A = new S.Group();
      A.name = `XL2_INT_POD_MOTOR_${_.sideKey}_PIVOT`, A.position.set(0, E, 0), f.add(A), Z(A, [0, 0, -1], [0, 0, 1], 0.34, i.gold, void 0, 16), At(A, [0, 0, 0], [0.22, 0.78, 1.55], i.teal), Z(A, [0, 0, 1], [0, 0, _.propPos.z - h], 0.22, i.steel, void 0, 14), r.push({ src: _.propPivot, target: A });
    }
  }
  const d = [0, 23, 22], p = [0, 2.2, 2];
  {
    const u = c.get("internal_sensors_controller");
    Jt(u, d, [4.6, 1.8, 2.8], i), Zt(u, p, 0.85, i);
    for (const _ of e)
      At(u, [_.podPos.x, _.podPos.y + 5.6, _.podPos.z + 2.1], [1.1, 0.9, 1.1], i.teal);
  }
  {
    const u = c.get("internal_control_wiring"), _ = 3.8;
    Z(u, [1, d[1], d[2]], [1, _, d[2]], 0.2, i.teal, void 0, 8), Z(u, [-1, d[1], d[2]], [-1, _, d[2]], 0.2, i.amber, void 0, 8), Z(u, [1, _, 38], [1, _, -42], 0.2, i.teal, void 0, 8), Z(u, [-1, _, 38], [-1, _, -34.5], 0.2, i.amber, void 0, 8), Z(u, [0, 0.6, 38], [-1, _, 38], 0.18, i.amber, void 0, 8), Z(u, [1, _, p[2]], [0, p[1] + 1.2, p[2]], 0.16, i.teal, void 0, 8);
    for (const b of e)
      Z(u, [1, _, -42], [b.podPos.x, b.podPos.y + 5.6, b.podPos.z + 2.1], 0.16, i.teal, void 0, 8);
  }
  return Qt(s, Vt, c), {
    syncFromPivots() {
      for (const u of a) u.target.rotation.y = u.src.rotation.y;
      for (const u of r) u.target.rotation.z = u.src.rotation.z;
    }
  };
}
const Fo = [
  { id: "hull", label: "双向破冰船体、W 尾与艏侧推隧道", category: "hull", explode: [0, 0, -4] },
  { id: "superstructure", label: "前倾驾驶室、双烟囱与直升机甲板", category: "superstructure", explode: [0, 0, 8] },
  { id: "equipment", label: "三台吊机、科考绞车、桅杆雷达与救生艇", category: "detail", explode: [0, 8, 5] },
  { id: "propulsion", label: "双全回转吊舱推进器", category: "propulsion", explode: [-8, 0, -4] },
  { id: "helicopter", label: "雪鹰 301 (B-70C0) 极地直升机", category: "detail", explode: [-6, 0, 12] }
];
function Go(o) {
  const s = new S.Group();
  s.name = "XUE_LONG_2_PURE_CODE";
  const n = kt("XUE_LONG_2_CONTRACT_FRAME");
  s.add(n);
  const i = new wo(n, o?.geometryTier);
  to(go(i), [0, 1, 2], {
    keel: -7.85,
    top: 7.5,
    ice: !0,
    soil: 0.76,
    drains: [
      [-52, 3.8],
      [-34, 3.4],
      [28, 4.7],
      [54, 5.8]
    ]
  }), So(i);
  const { cranes: c, radars: e } = Po(i), a = Do(i), r = No(i);
  oo(
    s,
    /_SEAM_|_BOLTS|_CLEATS_|_STRAPS_|_HOSES|_HATCH_ID_|_DECK_LIGHT_|_STAR_|_FLOOD_|_BRAND_|_HANDRAILS|_WHIP_/,
    /_RAILS|_RAIL_|_LIFERING_|_LADDER|_VENT_SLATS|_GRILLE_|_SLEW_RINGS|_WHIP|_ACCESS_HATCH_|_WIRE|_SAMPLER/
  ), s.updateMatrixWorld(!0);
  const d = new eo();
  for (const t of Fo) {
    const l = i.componentGroups.get(t.id);
    l && d.register(t.id, t.label, t.category, l, t.explode);
  }
  const p = o?.includeTeachingInternals ? Co(s, d, a) : null, u = [
    { id: "podPortDeg", label: "左舷吊舱舵角", min: -180, max: 180, step: 5, defaultValue: 0, unit: "°" },
    { id: "podStarboardDeg", label: "右舷吊舱舵角", min: -180, max: 180, step: 5, defaultValue: 0, unit: "°" },
    { id: "craneForeDeg", label: "前吊机回转偏移", min: -60, max: 60, step: 2, defaultValue: 0, unit: "°" },
    { id: "rpmScale", label: "螺旋桨/旋翼/雷达转速", min: 0, max: 2, step: 0.1, defaultValue: 1, unit: "x" }
  ], _ = {
    podPortDeg: 0,
    podStarboardDeg: 0,
    craneForeDeg: 0,
    rpmScale: 1
  }, b = () => {
    for (const l of a) {
      const m = l.id === "P" ? _.podPortDeg : _.podStarboardDeg;
      l.podPivot.rotation.y = S.MathUtils.degToRad(m);
    }
    const t = c.find((l) => l.id === "FORE");
    t && (t.node.rotation.y = t.homeRad + S.MathUtils.degToRad(_.craneForeDeg)), p?.syncFromPivots();
  }, v = () => {
    for (const t of c) t.node.rotation.y = t.homeRad;
    for (const t of e) t.rotation.set(0, 0, 0);
    for (const t of a)
      t.podPivot.rotation.set(0, 0, 0), t.propPivot.rotation.set(0, 0, 0);
    r.rotation.set(0, 0, 0), b();
  }, h = new no(_, v);
  for (const t of c)
    h.register({
      id: `crane_${t.id}_slew`,
      label: t.id === "FORE" ? "前吊机回转演示" : t.id === "AFT" ? "艉吊机回转演示" : "科考折臂吊回转演示",
      duration: 6,
      loop: !0,
      apply: (l) => {
        t.node.rotation.y = t.homeRad + S.MathUtils.degToRad(35 * Math.sin(l / 6 * C));
      }
    });
  h.register({
    id: "helicopter_rotor",
    label: "雪鹰直升机主旋翼旋转",
    duration: 2,
    loop: !0,
    apply: (t, l) => {
      r.rotation.y = t / 2 * C * 4 * (l.rpmScale ?? 1);
    }
  });
  for (const t of a)
    h.register({
      id: `pod_${t.id}_azimuth`,
      label: t.id === "P" ? "左舷吊舱全回转转向" : "右舷吊舱全回转转向",
      duration: 6,
      loop: !0,
      apply: (l) => {
        t.podPivot.rotation.y = S.MathUtils.degToRad(40 * Math.sin(l / 6 * C)), p?.syncFromPivots();
      }
    }), h.register({
      id: `propeller_${t.id}_spin`,
      label: t.id === "P" ? "左舷拉进式螺旋桨旋转" : "右舷拉进式螺旋桨旋转",
      duration: 3,
      loop: !0,
      apply: (l, m) => {
        t.propPivot.rotation.z = t.spinSign * (l / 3) * C * 3 * (m.rpmScale ?? 1), p?.syncFromPivots();
      }
    });
  e.forEach((t, l) => {
    h.register({
      id: `radar_${l}_spin`,
      label: `主桅第 ${l + 1} 部雷达旋转`,
      duration: 4,
      loop: !0,
      apply: (m, g) => {
        t.rotation.y = m / 4 * C * (1 + l * 0.25) * (g.rpmScale ?? 1);
      }
    });
  }), h.register({
    id: "all_systems",
    label: "全船系统联合演示（吊舱/雷达/旋翼/吊机）",
    duration: 6,
    loop: !0,
    apply: (t, l) => {
      const m = l.rpmScale ?? 1;
      for (const g of a)
        g.podPivot.rotation.y = S.MathUtils.degToRad(30 * Math.sin(t / 6 * C)), g.propPivot.rotation.z = g.spinSign * (t / 6) * C * 6 * m;
      e.forEach((g, T) => {
        g.rotation.y = t / 6 * C * (2 + T * 0.5) * m;
      }), r.rotation.y = t / 6 * C * 10 * m;
      for (const g of c)
        g.node.rotation.y = g.homeRad + S.MathUtils.degToRad(20 * Math.sin(t / 6 * C));
      p?.syncFromPivots();
    }
  }), h.register({
    id: "explode_demo",
    label: "全组件拆解演示",
    duration: 8,
    loop: !0,
    apply: (t) => d.setExplode(0.5 - 0.5 * Math.cos(t / 8 * C))
  });
  const w = (t, l) => {
    _[t] = l, b();
  }, E = a.map((t) => ({
    id: t.id === "P" ? "POD_P" : "POD_S",
    label: t.id === "P" ? "左舷全回转吊舱桨" : "右舷全回转吊舱桨",
    side: t.id === "P" ? "port" : "starboard",
    azipodSlot: t.id === "P" ? "port" : "starboard",
    kind: "azipod",
    nodeName: `PROP_${t.id}`,
    positionSceneM: t.propSceneM,
    shaftAxisScene: [0, 0, 1],
    diameterM: 4.25,
    immersionM: Math.max(0.5, -t.propSceneM[1]),
    azimuthPivotSceneM: t.pivotSceneM,
    azimuthAxisScene: [0, 1, 0],
    designRpm: 120
  })), A = so({
    root: s,
    registry: d,
    propulsionAnchors: E,
    channels: ["podPortDeg", "podStarboardDeg", "podPortRpm", "podStarboardRpm", "craneForeDeg", "rpmScale", "heliRotorActive"],
    onChannel: (t, l) => {
      if (t === "podPortDeg" || t === "podStarboardDeg" || t === "craneForeDeg" || t === "rpmScale")
        return w(t, l), !0;
      if (t === "podPortRpm") {
        const m = a.find((g) => g.id === "P");
        return m && (m.propPivot.rotation.z = l), p?.syncFromPivots(), !0;
      }
      if (t === "podStarboardRpm") {
        const m = a.find((g) => g.id === "S");
        return m && (m.propPivot.rotation.z = -l), p?.syncFromPivots(), !0;
      }
      return t === "heliRotorActive" ? (r.rotation.y = l > 0 ? Math.PI * 0.25 : 0, !0) : !1;
    },
    onTelemetry: (t) => {
      const l = typeof t.dtSec == "number" && Number.isFinite(t.dtSec) ? Math.max(0, t.dtSec) : 0, m = t.advancing !== !1, g = t.podPortDeg ?? t.rudderPortDeg ?? t.rudderDeg, T = t.podStarboardDeg ?? t.rudderStarboardDeg ?? t.rudderDeg;
      for (const L of a) {
        const x = L.id === "P" ? g : T;
        typeof x == "number" && Number.isFinite(x) && (L.podPivot.rotation.y = S.MathUtils.degToRad(x));
      }
      if (m && l > 0) {
        const L = typeof t.speedMps == "number" ? t.speedMps / 7.7 * 120 : 0;
        for (const x of a) {
          const H = x.id === "P" ? t.podPortRpm ?? t.propPortRpm ?? t.propRpm ?? L : t.podStarboardRpm ?? t.propStarboardRpm ?? t.propRpm ?? L;
          x.propPivot.rotation.z += x.spinSign * H * (C / 60) * l;
        }
        t.ambientActive !== !1 && e.forEach((x, H) => {
          x.rotation.y += C * (0.28 + H * 0.08) * l;
        }), t.heliRotorActive === !0 && (r.rotation.y += C * 2.5 * l);
      }
      p?.syncFromPivots();
    }
  });
  o?.qualityTier && A.setQualityTier(o.qualityTier);
  const R = () => io(s, [i.mats, i.extraMaterials], [i.extraTextures]), y = {
    metadata: {
      shipId: "xue-long-2",
      title: "雪龙 2 号极地科考破冰船",
      loaM: Tt.dimensions.loa.value,
      beamM: Tt.dimensions.moulded_beam.value,
      dwlOffsetM: 0,
      originNote: "+Z Bow, +X Port, +Y Up, DWL Y=0"
    },
    root: s,
    registry: d,
    animator: h,
    rig: A,
    propulsionAnchors: E,
    controls: u,
    controlValues: _,
    setControl: w,
    setExplode: (t) => d.setExplode(t),
    exportGLB: () => ro(y),
    dispose: R
  };
  return y;
}
export {
  Go as createPureXuelong2Ship
};
