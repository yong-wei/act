import * as y from "three";
import { a as yt, T as P, p as dt, m as gt, b as At, k as Dt, o as Ot, u as bt, g as It, s as Pt, f as ht, h as qt, S as Ht, P as Ft, i as Vt, e as Gt } from "./chunks/exporter-_lmffOkI.mjs";
import { toCreasedNormals as Bt } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import "three/examples/jsm/exporters/GLTFExporter.js";
const zt = { loa: { value: 122.5 }, moulded_beam: { value: 22.32 } }, Ut = { hull: { x: [-61.25, -59, -54, -50, -47, -35, -20, 0, 20, 28, 38, 46, 52, 57, 60, 61.25], half_breadth: [9, 9.4, 10.2, 10.65, 10.9, 11.16, 11.16, 11.16, 11.16, 11.16, 10.9, 9.8, 8.1, 5.35, 2.4, 0.06], bottom: [1.5, 0.2, -2.7, -3.05, -4.6, -7.85, -7.85, -7.85, -7.85, -7.8, -6.5, -4.2, -2.4, 0.1, 4.3, 9.25], deck: [4.55, 4.48, 4.4, 4.39, 4.38, 4.35, 4.35, 4.35, 4.5, 7.35, 7.5, 7.8, 8.15, 8.8, 9.5, 9.6] }, levels: { main: 4.35, D2: 7.85, D3: 11.25, helideck: 13.55 }, funnel: { x: 8.1, z0: 21.15, top: 33.3 }, cranes: [{ id: "FORE", anchor: [49.8, 0, 8.35], boom_length: 22, home_yaw: 180, color: "orange", max_load: "50t at 4-15m; 25t at 4-24m visible plate" }, { id: "AFT", anchor: [-47, -3.5, 4.45], boom_length: 16, home_yaw: 180, color: "orange", max_load: "24t at 5.1-12m; 6t at 5.1-23m visible plate" }, { id: "RESEARCH", anchor: [-44.5, 7.8, 4.45], boom_length: 9, home_yaw: 180, color: "orange", max_load: "UNKNOWN" }], pods: [{ id: "P", anchor: [-55, 5, -2.7], spin_sign: 1 }, { id: "S", anchor: [-55, -5, -2.7], spin_sign: -1 }], boats: [{ id: "P", anchor: [7.8, 10.15, 5] }, { id: "S", anchor: [7.8, -10.15, 5] }], stern_w: { x_fade: [-61.25, -43], transverse_amplitude: 1.05, end_recess: 1.1 }, propeller: { axis_z_local: -3.15, forward_offset: 2.35 } }, Wt = {
  dimensions: zt,
  design: Ut
};
function Kt(t, r, s, c) {
  t.beginPath();
  for (let l = 0; l < 10; l++) {
    const e = Math.PI * l / 5, n = l % 2 === 0 ? c : c * 0.42, a = r + n * Math.sin(e), f = s - n * Math.cos(e);
    l === 0 ? t.moveTo(a, f) : t.lineTo(a, f);
  }
  t.closePath(), t.fill();
}
function Xt(t) {
  const c = 33.436734693877554, l = 768 / 21, e = (n, a) => [(n + 61.25) * c, (12 - a) * l];
  return yt(
    4096,
    768,
    (n) => {
      n.fillStyle = "rgb(181,29,44)", n.fillRect(0, 0, 4096, 768);
      let a = 9829241;
      const f = () => (a = a * 1664525 + 1013904223 >>> 0, a / 4294967296), _ = Math.round(110 / 1536 * 768), h = Math.round(330 / 8192 * 4096), S = Math.round(160 / 8192 * 4096);
      for (let A = 0; A < 768; A += _) {
        const u = Math.floor(A / _) % 2 * S;
        for (let m = -u; m < 4096; m += h) {
          const M = Math.round((f() - 0.5) * 5);
          n.fillStyle = `rgb(${181 + M},${Math.max(0, 29 + M)},${Math.max(0, 44 + M)})`, n.fillRect(Math.max(0, m), A, h, _);
        }
        n.fillStyle = "rgb(152,27,39)", n.fillRect(0, A, 4096, 1);
      }
      const b = '"Arial","Helvetica Neue",sans-serif', T = '"Times New Roman",Georgia,serif', E = '"Songti SC","STSong","PingFang SC","Arial Unicode MS",serif', w = (A, u, m, M, d = !1, o = !1, i = "#f0efe1") => {
        const [p, g] = e(u, m), $ = Math.max(8, M * l * 0.85), L = c / l;
        n.save(), n.translate(p, g), n.scale((t === "P" ? -1 : 1) * L, 1), n.fillStyle = i, n.textAlign = "center", n.textBaseline = "middle", n.font = `${o ? "700" : "600"} ${$}px ${d ? E : o ? T : b}`, n.fillText(A, 0, 0), n.restore();
      };
      w("C H I N A R E", 3, 2, 2.35, !1, !0), w("雪 龍 2", 48.4, 5.25, 2.5, !0), w("XUE LONG  2", 48.4, 3.55, 0.93, !1), w("雪龙 2  XUE LONG 2", -48.5, 2.9, 0.57, !0), w("中国上海  SHANGHAI CHINA", -48.5, 2.1, 0.5, !0), w("IMO 9829241", -48.5, 1.4, 0.53, !1);
      for (const A of [-56, 17, 53])
        for (let u = -6; u < 2.95; u += 0.4)
          w(String(Math.floor((u + 7.85) * 10)), A, u, 0.16, !1);
      n.strokeStyle = "rgb(232,231,213)", n.lineWidth = 2;
      for (const A of [-40, -20, 0, 20, 38]) {
        const [u, m] = e(A, 3.4);
        n.beginPath(), n.moveTo(u, m), n.lineTo(u, m + 10), n.stroke();
      }
      n.fillStyle = "rgba(86,48,21,0.14)";
      for (const A of [-53, -36, -29, -5, 16, 32, 54]) {
        const [u, m] = e(A, 3.8);
        for (let M = 0; M < 5; M++) n.fillRect(u + M * 2, m, 2, 16 + f() * 28);
      }
    },
    { clamp: !0 }
  );
}
function jt() {
  const t = '"Songti SC","STSong","PingFang SC","Arial Unicode MS",serif', r = '"Arial","Helvetica Neue",sans-serif';
  return yt(1024, 1024, (s, c, l) => {
    s.fillStyle = "rgb(242,244,239)", s.fillRect(0, 0, c, l), s.strokeStyle = "rgb(163,135,67)", s.lineWidth = 10, s.beginPath(), s.arc(512, 512, 477, 0, P), s.stroke(), s.fillStyle = "rgb(10,70,114)", s.beginPath(), s.arc(512, 512, 339, 0, P), s.fill(), s.strokeStyle = "rgb(242,244,239)", s.lineWidth = 36;
    for (let n = 0; n < 3; n++) {
      s.beginPath();
      for (let a = 185; a <= 840; a += 6) {
        const f = 550 + n * 85 + 31 * Math.sin((a - 180) / 650 * P);
        a === 185 ? s.moveTo(a, f) : s.lineTo(a, f);
      }
      s.stroke();
    }
    s.fillStyle = "rgb(223,174,45)";
    for (const [n, a, f] of [
      [510, 323, 52],
      [390, 406, 31],
      [615, 401, 31],
      [470, 462, 29],
      [579, 480, 29]
    ])
      Kt(s, n, a, f);
    const e = (n, a, f, _, h, S) => {
      const b = Array.from(n);
      for (let T = 0; T < b.length; T++) {
        const E = f + (_ - f) * T / Math.max(1, b.length - 1), w = E * Math.PI / 180, A = 512 + a * Math.cos(w), u = 512 - a * Math.sin(w);
        s.save(), s.translate(A, u), s.rotate((90 - E) * (Math.PI / 180) * -1), s.fillStyle = "rgb(19,31,42)", s.textAlign = "center", s.textBaseline = "middle", s.font = `700 ${h}px ${S ? t : r}`, s.fillText(b[T], 0, 0), s.restore();
      }
    };
    e("国 家 海 洋 局", 415, 135, 45, 62, !0), e("STATE OCEANIC ADMINISTRATION", 418, 210, 330, 38, !1);
  });
}
function Jt() {
  const s = new Uint8Array(1048576), c = new Uint8Array(1024 * 256 * 4), l = 122.5 / 1024, e = 21 / 256;
  for (let f = 0; f < 256; f++) {
    const _ = f * e, h = Math.min(_ % 1.6, 1.6 - _ % 1.6), S = Math.exp(-((h / 0.025) ** 2)), b = -((h < 0.8 ? 1 : -1) * (2 * h / 0.025 ** 2)) * 1e-3 * S;
    for (let T = 0; T < 1024; T++) {
      const E = T * l, w = Math.min(E % 2.4, 2.4 - E % 2.4), A = Math.exp(-((w / 0.025) ** 2)), u = -((w < 1.2 ? 1 : -1) * (2 * w / 0.025 ** 2)) * 15e-4 * A, m = Math.hypot(-u, b, 1) || 1, M = (f * 1024 + T) * 4;
      s[M] = Math.max(0, Math.min(255, Math.round((-u / m + 1) * 127.5))), s[M + 1] = Math.max(0, Math.min(255, Math.round((b / m + 1) * 127.5))), s[M + 2] = Math.max(0, Math.min(255, Math.round((1 / m + 1) * 127.5))), s[M + 3] = 255;
      const d = Math.max(0, Math.min(1, 0.49 + 0.018 * Math.sin(E * 0.7) + 0.024 * Math.cos(_ * 2.2) + 0.032 * Math.exp(-((w / 0.045) ** 2)))), o = Math.round(d * 255);
      c[M] = o, c[M + 1] = o, c[M + 2] = o, c[M + 3] = 255;
    }
  }
  const n = new y.DataTexture(s, 1024, 256, y.RGBAFormat);
  n.needsUpdate = !0;
  const a = new y.DataTexture(c, 1024, 256, y.RGBAFormat);
  return a.needsUpdate = !0, { normalMap: n, roughnessMap: a };
}
const St = Wt, ot = St.design, Rt = ot.hull, Tt = Rt.x, Yt = dt(Tt, Rt.half_breadth), Zt = dt(Tt, Rt.bottom), Qt = dt(Tt, Rt.deck);
function Q(t) {
  return [Yt(t), Zt(t), Qt(t)];
}
function lt(t, r) {
  const [s, c, l] = Q(t), e = Math.max(0, Math.min(1, (r - c) / Math.max(1e-6, l - c))), n = bt((t - 25) / 33), a = bt((-t - 25) / 30), f = Math.max(n, a), _ = 0.62 + 0.38 * Math.sin(Math.min(1, e / 0.32) * (Math.PI / 2)), h = n > a ? 0.08 + 0.92 * Math.sin(e * Math.PI / 2) ** 0.62 : 0.75 + 0.25 * Math.sin(Math.min(1, e / 0.65) * (Math.PI / 2));
  return s * (_ * (1 - f) + h * f);
}
function kt(t) {
  const r = ot.stern_w;
  return r ? r.transverse_amplitude * bt((r.x_fade[1] - t) / (r.x_fade[1] - r.x_fade[0])) : 0;
}
function H(t, r, s) {
  const [, c, l] = Q(t), e = Math.max(0, Math.min(1, (s - c) / Math.max(1e-6, l - c))), n = kt(t), a = (1 + Math.cos(Math.PI * r / 5)) / 2, f = ot.stern_w?.end_recess;
  return [t + f * bt((-t - 54) / 7.25) * a, r, s + n * a * (1 - e) ** 2];
}
function ct(t, r, s = 0.25, c = 4) {
  const l = [];
  for (const [e, n, a] of [
    [t - s, r - s, 0],
    [-t + s, r - s, 90],
    [-t + s, -r + s, 180],
    [t - s, -r + s, 270]
  ])
    for (let f = 0; f <= c; f++) {
      const _ = y.MathUtils.degToRad(a + 90 * f / c);
      l.push([e + s * Math.cos(_), n + s * Math.sin(_)]);
    }
  return l;
}
class to {
  mats = {};
  root;
  componentGroups = /* @__PURE__ */ new Map();
  extraTextures = [];
  extraMaterials = [];
  constructor(r) {
    this.root = new y.Group(), this.root.name = "XUE_LONG_2_ROOT", r.add(this.root);
    const s = [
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
    for (const [a, f, _, h, S] of s)
      this.mats[a] = gt({
        name: `XL2_${a}`,
        linearRgb: f,
        roughness: _,
        metalness: h,
        clearcoat: 0.18,
        clearcoatRoughness: 0.22,
        emissiveIntensity: S,
        backfaceCull: !1
      });
    const { normalMap: c, roughnessMap: l } = Jt();
    this.extraTextures.push(c, l);
    for (const a of ["S", "P"]) {
      const f = Xt(a);
      f && this.extraTextures.push(f);
      const _ = gt({
        name: `XL2_HULL_${a}`,
        linearRgb: [1, 1, 1],
        roughness: 1,
        metalness: 0.1,
        clearcoat: 0.18,
        clearcoatRoughness: 0.22,
        backfaceCull: !1
      });
      f && (_.map = f), _.normalMap = c, _.roughnessMap = l, this.mats[`hull_${a}`] = _;
    }
    const e = jt();
    e && this.extraTextures.push(e);
    const n = gt({
      name: "XL2_emblem",
      linearRgb: [1, 1, 1],
      roughness: 0.42,
      metalness: 0,
      clearcoat: 0.18,
      backfaceCull: !1
    });
    e && (n.map = e), this.mats.emblem = n;
  }
  group(r) {
    let s = this.componentGroups.get(r);
    return s || (s = new y.Group(), s.name = `Component.${r}`, this.root.add(s), this.componentGroups.set(r, s)), s;
  }
  empty(r, s = [0, 0, 0], c = "hull", l) {
    const e = new y.Group();
    return e.name = `XL2_${r}`, e.position.set(s[0], s[1], s[2]), (l ?? this.group(c)).add(e), e;
  }
  mesh(r, s, c, l, e = "hull", n, a = !1, f, _) {
    const h = Array.isArray(l) ? l : [l], S = a ? c.map((w) => w.length === 4) : !1, b = At(s, c, {
      smooth: S,
      matIndices: _,
      uvs: f,
      surfaceTileM: [6, 6]
    }), T = h.map((w) => this.mats[w] ?? this.mats.white), E = new y.Mesh(b, T.length === 1 ? T[0] : T);
    return E.name = `XL2_${r}`, E.castShadow = !0, E.receiveShadow = !0, (n ?? this.group(e)).add(E), E;
  }
  box(r, s, c, l, e = "hull", n, a = 0.03) {
    const f = new R(this, r, l, e, n);
    if (a > 0) {
      const _ = Dt(s, c, Math.min(a, Math.min(...c) * 0.25));
      f.add(_.verts, _.faces);
    } else
      f.box(s, c);
    return f.finish();
  }
  cylinder(r, s, c, l, e, n = "hull", a) {
    const f = new R(this, r, e, n, a);
    return f.rod([s[0], s[1], s[2] - l / 2], [s[0], s[1], s[2] + l / 2], c, void 0, 32), f.finish(!0);
  }
  slab(r, s, c, l, e, n, a, f, _ = "hull", h = 0.25, S) {
    const b = ct((c - s) / 2, (e - l) / 2, h, 5), T = new R(this, r, f, _, S);
    return T.loft([
      b.map(([E, w]) => [E + (s + c) / 2, w + (l + e) / 2, n]),
      b.map(([E, w]) => [E + (s + c) / 2, w + (l + e) / 2, n + a])
    ]), T.finish();
  }
  plate(r, s, c, l, e = "hull", n) {
    const a = new y.Vector3(...s[0]), f = new y.Vector3(...s[1]), _ = new y.Vector3(...s[2]), h = new y.Vector3().crossVectors(f.clone().sub(a), _.clone().sub(a)).normalize().multiplyScalar(c), S = new R(this, r, l, e, n);
    return S.loft([s, s.map((b) => [b[0] + h.x, b[1] + h.y, b[2] + h.z])]), S.finish();
  }
  textDecal(r, s, c, l, e, n, a, f, _ = !1) {
    const h = Math.max(l * 1.5, s.length * l * (_ ? 1.05 : 0.62) + l * 0.35), S = l * 1.35, b = 192, T = Math.min(2048, Math.max(192, Math.round(b * h / S))), E = '"Songti SC","STSong","PingFang SC","Arial Unicode MS",sans-serif', w = '"Arial","Helvetica Neue",sans-serif', A = yt(T, b, (g, $, L) => {
      g.clearRect(0, 0, $, L), g.fillStyle = e, g.textAlign = "center", g.textBaseline = "middle", g.font = `700 ${Math.round(l / S * L * 0.88)}px ${_ ? E : w}`, g.fillText(s, $ / 2, L / 2, $ * 0.94);
    });
    A && this.extraTextures.push(A);
    const u = new y.MeshStandardMaterial({
      name: `XL2_${r}.mat`,
      color: 16777215,
      transparent: !0,
      alphaTest: 0.2,
      roughness: 0.45,
      polygonOffset: !0,
      polygonOffsetFactor: -2,
      side: y.DoubleSide,
      ...A ? { map: A } : { opacity: 0 }
    });
    this.extraMaterials.push(u);
    const m = new y.Mesh(new y.PlaneGeometry(h, S), u);
    m.name = `XL2_${r}`, m.position.set(c[0], c[1], c[2]);
    const M = new y.Vector3(...n).normalize(), d = Math.abs(M.z) < 0.9 ? new y.Vector3(0, 0, 1) : new y.Vector3(0, 1, 0), o = new y.Vector3().crossVectors(d, M).normalize(), i = new y.Vector3().crossVectors(M, o).normalize(), p = new y.Matrix4().makeBasis(o, i, M);
    return m.quaternion.setFromRotationMatrix(p), (f ?? this.group(a)).add(m), m;
  }
}
class R {
  constructor(r, s, c, l = "hull", e) {
    this.kit = r, this.name = s, this.mat = c, this.owner = l, this.parent = e;
  }
  v = [];
  f = [];
  add(r, s, c = !1) {
    const l = c ? s : Ot(r, s), e = this.v.length;
    for (const n of r) this.v.push([n[0], n[1], n[2]]);
    for (const n of l) this.f.push(n.map((a) => e + a));
  }
  box(r, s) {
    const [c, l, e] = r, n = s[0] / 2, a = s[1] / 2, f = s[2] / 2, _ = [];
    for (const h of [-1, 1])
      for (const [S, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) _.push([c + S * n, l + b * a, e + h * f]);
    this.add(_, [[3, 2, 1, 0], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]], !0);
  }
  loft(r, s = !0) {
    if (r.length < 2) return;
    const c = r[0].length, l = r.flat(), e = [];
    for (let n = 0; n < r.length - 1; n++)
      for (let a = 0; a < c; a++)
        e.push([n * c + a, n * c + (a + 1) % c, (n + 1) * c + (a + 1) % c, (n + 1) * c + a]);
    s && (e.push(Array.from({ length: c }, (n, a) => c - 1 - a)), e.push(Array.from({ length: c }, (n, a) => (r.length - 1) * c + a))), this.add(l, e);
  }
  rod(r, s, c, l, e = 12) {
    const n = new y.Vector3(...r), a = new y.Vector3(...s);
    if (n.distanceToSquared(a) < 1e-12) return;
    const f = a.clone().sub(n).normalize(), _ = Math.abs(f.z) < 0.9 ? new y.Vector3(0, 0, 1) : new y.Vector3(1, 0, 0), h = new y.Vector3().crossVectors(f, _).normalize(), S = new y.Vector3().crossVectors(f, h), b = l ?? c, T = (E, w) => Array.from({ length: e }, (A, u) => {
      const m = P * u / e, M = E.clone().addScaledVector(h, w * Math.cos(m)).addScaledVector(S, w * Math.sin(m));
      return [M.x, M.y, M.z];
    });
    this.loft([T(n, c), T(a, b)]);
  }
  pipe(r, s, c = 10) {
    const l = [];
    let e = null, n = new y.Vector3(0, 1, 0);
    for (let a = 0; a < r.length; a++) {
      const f = new y.Vector3(...r[Math.max(0, a - 1)]), h = new y.Vector3(...r[Math.min(r.length - 1, a + 1)]).sub(f).normalize();
      if (e) {
        const T = new y.Quaternion().setFromUnitVectors(e, h);
        n = n.clone().applyQuaternion(T), n.addScaledVector(h, -n.dot(h)).normalize();
      } else {
        const T = Math.abs(h.z) < 0.9 ? new y.Vector3(0, 0, 1) : new y.Vector3(1, 0, 0);
        n = new y.Vector3().crossVectors(h, T).normalize();
      }
      const S = new y.Vector3().crossVectors(h, n);
      e = h;
      const b = new y.Vector3(...r[a]);
      l.push(
        Array.from({ length: c }, (T, E) => {
          const w = P * E / c, A = b.clone().addScaledVector(n, s * Math.cos(w)).addScaledVector(S, s * Math.sin(w));
          return [A.x, A.y, A.z];
        })
      );
    }
    this.loft(l);
  }
  torus(r, s, c, l = "Z", e = 40, n = 8) {
    const a = [];
    for (let _ = 0; _ < e; _++) {
      const h = P * _ / e;
      for (let S = 0; S < n; S++) {
        const b = P * S / n;
        let T = [(s + c * Math.cos(b)) * Math.cos(h), (s + c * Math.cos(b)) * Math.sin(h), c * Math.sin(b)];
        l === "X" ? T = [T[2], T[0], T[1]] : l === "Y" && (T = [T[0], T[2], T[1]]), a.push([r[0] + T[0], r[1] + T[1], r[2] + T[2]]);
      }
    }
    const f = [];
    for (let _ = 0; _ < e; _++)
      for (let h = 0; h < n; h++)
        f.push([_ * n + h, _ * n + (h + 1) % n, (_ + 1) % e * n + (h + 1) % n, (_ + 1) % e * n + h]);
    this.add(a, f);
  }
  sphere(r, s, c = 32, l = 16) {
    const e = [[r[0], r[1], r[2] + s[2]]];
    for (let f = 1; f < l; f++) {
      const _ = Math.PI * f / l;
      for (let h = 0; h < c; h++) {
        const S = P * h / c;
        e.push([r[0] + s[0] * Math.sin(_) * Math.cos(S), r[1] + s[1] * Math.sin(_) * Math.sin(S), r[2] + s[2] * Math.cos(_)]);
      }
    }
    const n = e.length;
    e.push([r[0], r[1], r[2] - s[2]]);
    const a = [];
    for (let f = 0; f < c; f++) a.push([0, 1 + f, 1 + (f + 1) % c]);
    for (let f = 0; f < l - 2; f++)
      for (let _ = 0; _ < c; _++)
        a.push([1 + f * c + _, 1 + (f + 1) * c + _, 1 + (f + 1) * c + (_ + 1) % c, 1 + f * c + (_ + 1) % c]);
    for (let f = 0; f < c; f++) a.push([n, 1 + (l - 2) * c + (f + 1) % c, 1 + (l - 2) * c + f]);
    this.add(e, a);
  }
  rail(r, s = 1.05, c = 1.7) {
    for (let e = 0; e < r.length - 1; e++) {
      const n = new y.Vector3(...r[e]), a = new y.Vector3(...r[e + 1]), f = Math.max(1, Math.ceil(a.distanceTo(n) / c));
      for (let _ = 0; _ < f; _++) {
        const h = n.clone().lerp(a, _ / f);
        this.rod([h.x, h.y, h.z], [h.x, h.y, h.z + s], 0.035, void 0, 6);
      }
      for (const _ of [0.42, 0.76, s])
        this.rod([n.x, n.y, n.z + _], [a.x, a.y, a.z + _], _ < s ? 0.027 : 0.04, void 0, 6);
    }
    const l = r[r.length - 1];
    this.rod(l, [l[0], l[1], l[2] + s], 0.035, void 0, 6);
  }
  finish(r = !1) {
    return this.v.length ? this.kit.mesh(this.name, this.v, this.f, this.mat, this.owner, this.parent, r) : null;
  }
}
function oo(t) {
  const s = Math.ceil(175), c = [.../* @__PURE__ */ new Set([...ot.hull.x, ...Array.from({ length: s + 1 }, (O, x) => -61.25 + 122.5 * x / s)])].sort((O, x) => O - x), l = [0, 0.02, 0.06, 0.12, 0.19, 0.26, 0.32, 0.42, 0.55, 0.7, 0.85, 1], e = new R(t, "HULL", "red", "hull"), n = [];
  for (const O of c) {
    const [x, D, N] = Q(O), F = lt(O, D), J = Math.min(5, F * 0.8), X = [F, J, 0, -J, -F], U = [];
    for (let G = 0; G < X.length - 1; G++) {
      const tt = X[G], ft = X[G + 1];
      for (let at = 0; at < 6; at++) U.push([O, tt + (ft - tt) * at / 6, D]);
    }
    const z = Math.min(5, x * 0.8), Z = [-x, -z, 0, z, x], j = [];
    for (let G = 0; G < Z.length - 1; G++) {
      const tt = Z[G], ft = Z[G + 1];
      for (let at = 0; at < 6; at++) j.push([O, tt + (ft - tt) * at / 6, N]);
    }
    const st = [];
    for (let G = l.length - 1; G >= 0; G--) {
      const tt = D + (N - D) * l[G];
      st.push(H(O, lt(O, tt), tt));
    }
    for (let G = 1; G < U.length; G++) st.push(H(...U[G]));
    for (let G = 0; G < l.length; G++) {
      const tt = D + (N - D) * l[G];
      st.push(H(O, -lt(O, tt), tt));
    }
    for (let G = 1; G < j.length; G++) st.push(H(...j[G]));
    n.push(st);
  }
  e.loft(n, !1);
  const a = c[0], [, f, _] = Q(a), h = /* @__PURE__ */ new Map(), S = n[0].length;
  for (let O = 0; O < S; O++) {
    const x = e.v[O];
    h.set(`${Math.round(x[0] * 1e6)},${Math.round(x[1] * 1e6)},${Math.round(x[2] * 1e6)}`, O);
  }
  const b = [];
  for (const O of l) {
    const x = f + (_ - f) * O, D = lt(a, x), N = Math.min(5, D * 0.8), F = [D, N, 0, -N, -D], J = [];
    for (let U = 0; U < F.length - 1; U++) {
      const z = F[U], Z = F[U + 1];
      for (let j = 0; j < 6; j++) J.push(z + (Z - z) * j / 6);
    }
    J.push(-D);
    const X = [];
    for (const U of J) {
      const z = H(a, U, x), Z = `${Math.round(z[0] * 1e6)},${Math.round(z[1] * 1e6)},${Math.round(z[2] * 1e6)}`;
      let j = h.get(Z);
      j === void 0 && (j = e.v.length, e.v.push(z), h.set(Z, j)), X.push(j);
    }
    b.push(X);
  }
  for (let O = 0; O < b.length - 1; O++) {
    const x = b[O], D = b[O + 1];
    for (let N = 0; N < x.length - 1; N++) e.f.push([x[N], x[N + 1], D[N + 1], D[N]]);
  }
  e.f.push(Array.from({ length: S }, (O, x) => (n.length - 1) * S + x));
  const T = Ot(e.v, e.f);
  let E = At(e.v, T, { smooth: !0 });
  for (let O = 0; O < 2; O++) {
    const x = O === 0 ? 36.7 : 42, D = O === 0 ? -4 : -3.35, N = new R(t, `TUNNEL_TOOL_${O}`, "dark", "hull");
    N.rod([x, -16, D], [x, 16, D], 1.04, void 0, 40);
    const F = At(N.v, N.f, { smooth: !0 }), J = It(E, F, "subtract");
    E.dispose(), F.dispose(), E = J;
    for (const X of [-1, 1]) {
      const U = new R(t, `TUNNEL_GRILLE_${O}_${X}`, "steel", "hull");
      for (const z of [-0.75, -0.45, -0.15, 0.15, 0.45, 0.75]) {
        const Z = Math.sqrt(1.0816000000000001 - z * z), j = x - Z, st = Array.from({ length: 13 }, (G, tt) => {
          const ft = j + 2 * Z * tt / 12;
          return [ft, X * (lt(ft, D + z) + 0.025), D + z];
        });
        U.pipe(st, 0.045, 6);
      }
      U.finish(!0);
    }
  }
  const w = Pt(E, -0.7);
  E.dispose();
  const A = w.getAttribute("position"), u = A.count / 3, m = [[], [], [], []], M = [[], [], [], []], d = new y.Vector3(), o = new y.Vector3(), i = new y.Vector3(), p = new y.Vector3(), g = new y.Vector3(), $ = new y.Vector3();
  for (let O = 0; O < u; O++) {
    d.fromBufferAttribute(A, O * 3), o.fromBufferAttribute(A, O * 3 + 1), i.fromBufferAttribute(A, O * 3 + 2), g.subVectors(o, d), $.subVectors(i, d), p.crossVectors(g, $).normalize();
    const x = (d.z + o.z + i.z) / 3, D = (d.y + o.y + i.y) / 3;
    let N = 0;
    x < -0.7 ? N = 2 : p.z > 0.8 && x > 3 ? N = 3 : N = D > 0 ? 1 : 0;
    for (const F of [d, o, i])
      m[N].push(F.x, F.y, F.z), M[N].push((F.x + 61.25) / 122.5, (F.z + 9) / 21);
  }
  w.dispose();
  const L = (O, x) => {
    const D = new y.BufferGeometry();
    return D.setAttribute("position", new y.Float32BufferAttribute(O, 3)), D.setAttribute("uv", new y.Float32BufferAttribute(x, 2)), D;
  }, v = [...m[0], ...m[1], ...m[2]], B = [...M[0], ...M[1], ...M[2]], q = L(v, B), I = Bt(q, Math.PI * 0.99);
  q.dispose();
  const C = L(m[3], M[3]);
  C.computeVertexNormals();
  const V = I.getAttribute("position"), W = I.getAttribute("normal"), k = I.getAttribute("uv"), K = C.getAttribute("position"), et = C.getAttribute("normal"), Y = C.getAttribute("uv"), nt = new y.BufferGeometry(), Et = new Float32Array((V.count + K.count) * 3), pt = new Float32Array((V.count + K.count) * 3), ut = new Float32Array((V.count + K.count) * 2);
  Et.set(V.array, 0), Et.set(K.array, V.count * 3), pt.set(W.array, 0), pt.set(et.array, W.count * 3), ut.set(k.array, 0), ut.set(Y.array, k.count * 2), nt.setAttribute("position", new y.BufferAttribute(Et, 3)), nt.setAttribute("normal", new y.BufferAttribute(pt, 3)), nt.setAttribute("uv", new y.BufferAttribute(ut, 2));
  const rt = m[0].length / 3, Mt = m[1].length / 3, $t = m[2].length / 3, Ct = K.count;
  nt.addGroup(0, rt, 0), nt.addGroup(rt, Mt, 1), nt.addGroup(rt + Mt, $t, 2), nt.addGroup(rt + Mt + $t, Ct, 3), I.dispose(), C.dispose(), nt.computeBoundingSphere();
  const _t = new y.Mesh(nt, [t.mats.hull_S, t.mats.hull_P, t.mats.underbody, t.mats.deck]);
  _t.name = "XL2_HULL", _t.castShadow = !0, _t.receiveShadow = !0, t.group("hull").add(_t);
  const Lt = new R(t, "HULL_RUBBING_STRIP", "red_dark", "hull");
  for (const O of [-1, 1]) {
    const x = [];
    for (let D = -55; D <= 40; D++) x.push([D, O * (lt(D, 3.3) + 0.055), 3.3]);
    Lt.pipe(x, 0.105, 8);
  }
  Lt.finish(!0);
  for (const [O, x, D] of [["AFT", -61.25, -30.8], ["FORE", 28, 61.25]]) {
    for (const N of [-1, 1]) {
      const F = new R(t, `BULWARK_${O}${N}`, "red", "hull"), J = Math.ceil((D - x) / 0.7);
      for (let X = 0; X < J; X++) {
        const U = x + (D - x) * X / J, z = x + (D - x) * (X + 1) / J, [Z, , j] = Q(U), [st, , G] = Q(z);
        F.loft([
          [H(U, N * Z, j), H(U, N * (Z - 0.16), j), H(U, N * (Z - 0.16), j + 1.12), H(U, N * Z, j + 1.12)],
          [H(z, N * st, G), H(z, N * (st - 0.16), G), H(z, N * (st - 0.16), G + 1.12), H(z, N * st, G + 1.12)]
        ]);
      }
      F.finish();
    }
    if (O === "AFT") {
      const [N, , F] = Q(x), J = new R(t, "AFT_TRANSOM_BULWARK", "red", "hull");
      for (let X = 0; X < 48; X++) {
        const U = -N + 2 * N * X / 48, z = -N + 2 * N * (X + 1) / 48;
        J.loft([
          [H(x, U, F), H(x + 0.16, U, F), H(x + 0.16, U, F + 1.1), H(x, U, F + 1.1)],
          [H(x, z, F), H(x + 0.16, z, F), H(x + 0.16, z, F + 1.1), H(x, z, F + 1.1)]
        ]);
      }
      J.finish();
    }
  }
  const xt = new R(t, "BOX_KEEL", "underbody", "hull");
  xt.loft([
    [[-30, -1, -7.84], [-30, 1, -7.84], [-30, 1, -8.35], [-30, -1, -8.35]],
    [[16, -1, -7.84], [16, 1, -7.84], [16, 1, -8.35], [16, -1, -8.35]],
    [[21, -0.18, -7.2], [21, 0.18, -7.2], [21, 0.18, -7.7], [21, -0.18, -7.7]]
  ]), xt.finish();
  for (const O of [-1, 1]) {
    const x = new R(t, `ICE_SKEG_${O}`, "underbody", "hull"), D = O * 5;
    x.loft(
      [
        [-58.6, 0.2, 0, -1.25],
        [-56.8, 1.2, -0.6, -2.72],
        [-53.7, 1.18, -1.8, -2.72],
        [-51.8, 0.35, -2.6, -3.25]
      ].map(([N, F, J, X]) => [
        [N, D - F, J],
        [N, D + F, J],
        [N, D + F * 0.8, X],
        [N, D - F * 0.8, X]
      ])
    ), x.finish();
  }
  return _t;
}
function it(t, r, s, c, l, e = 0.52, n = 0.82, a, f = "superstructure") {
  const _ = c > 0 ? 1 : -1, h = new y.Vector3(...a ?? [0, _, 0]).normalize(), S = Math.abs(h.x) < 0.8 ? new y.Vector3(1, 0, 0) : new y.Vector3(0, 1, 0), b = Math.abs(h.x) > 0.8 ? new y.Vector3().crossVectors(h, S).normalize() : new y.Vector3(0, 0, 1), T = Math.abs(h.x) > 0.8 ? S : new y.Vector3().crossVectors(b, h).normalize(), E = Math.min(0.16, e * 0.2, n * 0.2);
  for (const [w, A, u, m, M] of [
    ["FRAME", e + 0.12, n + 0.12, 0.03, "white"],
    ["GASKET", e + 0.055, n + 0.055, 0.057, "dark"],
    ["GLASS", e, n, 0.072, "glass"]
  ]) {
    const d = ct(A / 2, u / 2, E, 4), o = new R(t, `${r}_${w}`, M, f), i = new y.Vector3(s, c, l);
    o.loft(
      [m, m + 0.025].map(
        (p) => d.map(([g, $]) => {
          const L = i.clone().addScaledVector(T, g).addScaledVector(b, $).addScaledVector(h, p);
          return [L.x, L.y, L.z];
        })
      )
    ), o.finish();
  }
}
function eo(t, r, s, c, l, e, n = 0.88, a = 2.05, f = "superstructure") {
  t.box(`${r}_SEAL`, [s, c, l + a / 2], [n + 0.12, 0.065, a + 0.1], "dark", f, void 0, 0.09), t.box(`${r}_LEAF`, [s, c + e * 0.05, l + a / 2], [n, 0.08, a], "white", f, void 0, 0.07);
  const _ = new R(t, `${r}_FITTINGS`, "steel", f);
  for (const h of [0.36, 1, 1.7]) _.rod([s - n * 0.51, c + e * 0.12, l + h], [s - n * 0.51, c + e * 0.12, l + h + 0.16], 0.045, void 0, 8);
  _.rod([s + n * 0.23, c + e * 0.17, l + 0.9], [s + n * 0.42, c + e * 0.17, l + 0.9], 0.027, void 0, 6), _.finish(), it(t, `${r}_LIGHT`, s, c + e * 0.11, l + 1.5, 0.28, 0.38, void 0, f);
}
function Nt(t, r, s, c, l = 1.05, e = "superstructure") {
  const n = new y.Vector3(...s), a = new y.Vector3(...c), f = a.clone().sub(n), _ = Math.max(3, Math.ceil(Math.abs(f.z) / 0.2)), h = new y.Vector3(-f.y, f.x, 0).normalize().multiplyScalar(l / 2), S = new R(t, `${r}_TREADS`, "deck", e), b = new R(t, `${r}_STRINGERS`, "white", e), T = new R(t, `${r}_RAILS`, "white", e);
  for (let E = 0; E < _; E++) {
    const w = n.clone().lerp(a, (E + 0.5) / _), A = Math.abs(f.x / _) + 0.025, u = Math.abs(f.y / _) + 0.025;
    S.box(
      [w.x, w.y, w.z],
      [Math.abs(f.y) > Math.abs(f.x) ? Math.max(l, A) : A, Math.abs(f.x) > Math.abs(f.y) ? Math.max(l, u) : u, 0.07]
    );
  }
  for (const E of [-1, 1]) {
    const w = n.clone().addScaledVector(h, E), A = a.clone().addScaledVector(h, E);
    b.rod([w.x, w.y, w.z], [A.x, A.y, A.z], 0.07, void 0, 6), T.rail([[w.x, w.y, w.z], [A.x, A.y, A.z]], 1, 1.5);
  }
  S.finish(), b.finish(), T.finish();
}
function wt(t, r, s, c, l, e = 0, n = 0, a = 0, f = 0.9) {
  const _ = ct((r - t) / 2, s, f, 3), h = ct((r - t - e - n) / 2, s - a, f, 3), S = { v: [], f: [] }, b = _.length, T = (t + r) / 2, E = (t + r + n - e) / 2;
  for (const [w, A] of _) S.v.push([w + T, A, c]);
  for (const [w, A] of h) S.v.push([w + E, A, l]);
  for (let w = 0; w < b; w++) S.f.push([w, (w + 1) % b, b + (w + 1) % b, b + w]);
  return S.f.push(Array.from({ length: b }, (w, A) => b - 1 - A)), S.f.push(Array.from({ length: b }, (w, A) => b + A)), At(S.v, S.f, { smooth: !1, surfaceTileM: [6, 6] });
}
function vt(t, r, s, c, l, e) {
  const n = ct((c - s) / 2, e, 0.9, 2), a = (s + c) / 2;
  t.slab(`${r}_BALCONY`, s - 1, c + 1, -e - 1, e + 1, l - 0.2, 0.22, "white", "superstructure", 0.9), t.slab(`${r}_FLOOR`, s, c, -e, e, l, 0.11, "deck", "superstructure", 0.8);
  const f = n.map(([A, u]) => [a + A * 0.92, u * 0.94, l + 0.42]), _ = n.map(([A, u]) => [a + A * 1.035, u * 1.025, l + 2.67]), h = new R(t, `${r}_LOWER_APRON`, "white", "superstructure");
  h.loft([f.map(([A, u]) => [A, u, l]), f]), h.finish();
  const S = new R(t, `${r}_MULLIONS`, "white", "superstructure"), b = new R(t, `${r}_WIPERS`, "dark", "superstructure");
  for (let A = 0; A < n.length; A++) {
    const u = (A + 1) % n.length, m = new y.Vector3(...f[A]), M = new y.Vector3(...f[u]), d = new y.Vector3(..._[A]), o = new y.Vector3(..._[u]), i = m.distanceTo(M), p = Math.max(1, Math.round(i / 1.35));
    for (let g = 0; g < p; g++) {
      const $ = (g + 0.06) / p, L = (g + 0.94) / p, v = m.clone().lerp(M, $), B = m.clone().lerp(M, L), q = d.clone().lerp(o, L), I = d.clone().lerp(o, $);
      t.plate(`${r}_PANE_${A}_${g}`, [[v.x, v.y, v.z], [B.x, B.y, B.z], [q.x, q.y, q.z], [I.x, I.y, I.z]], 0.025, "glass", "superstructure");
      const C = m.clone().lerp(M, g / p), V = d.clone().lerp(o, g / p);
      S.rod([C.x, C.y, C.z], [V.x, V.y, V.z], 0.085, void 0, 6);
      const W = d.clone().lerp(o, (g + 0.5) / p), k = m.clone().lerp(M, (g + 0.5) / p), K = W.clone().sub(new y.Vector3(a, 0, W.z)).normalize().multiplyScalar(0.09), et = W.clone().add(K), Y = W.clone().lerp(k, 0.58).add(K);
      b.rod([et.x, et.y, et.z], [Y.x, Y.y, Y.z], 0.027, void 0, 6), S.rod([W.x - 0.25, W.y, W.z], [W.x + 0.25, W.y, W.z], 0.065, void 0, 8);
    }
    S.rod([m.x, m.y, m.z], [M.x, M.y, M.z], 0.095, void 0, 8), S.rod([d.x, d.y, d.z], [o.x, o.y, o.z], 0.095, void 0, 8);
  }
  S.finish(), b.finish(), t.slab(`${r}_ROOF`, s - 0.45, c + 0.45, -e - 0.3, e + 0.3, l + 2.7, 0.22, "red", "superstructure", 0.9), t.slab(`${r}_ROOF_WALK`, s - 0.1, c + 0.1, -e + 0.05, e - 0.05, l + 2.93, 0.035, "deck", "superstructure", 0.7);
  const T = new R(t, `${r}_ROOF_RAILS`, "white", "superstructure");
  T.rail(
    [
      [s + 0.2, -e + 0.25, l + 2.98],
      [c - 0.2, -e + 0.25, l + 2.98],
      [c - 0.2, e - 0.25, l + 2.98],
      [s + 0.2, e - 0.25, l + 2.98],
      [s + 0.2, -e + 0.25, l + 2.98]
    ],
    0.97
  ), T.finish();
  for (let A = 0; A < 3; A++) {
    const u = [-2.8, 0, 2.8][A];
    t.box(`${r}_ROOF_HVAC_${A}`, [a - 0.8, u, l + 3.18], [1.15, 0.86, 0.4], "white", "superstructure", void 0, 0.045);
    const m = new R(t, `${r}_ROOF_FAN_${A}`, "dark", "superstructure");
    m.rod([a - 0.8, u, l + 3.37], [a - 0.8, u, l + 3.4], 0.27, void 0, 24), m.finish(!0);
  }
  const E = new R(t, `${r}_BALCONY_RAILS`, "white", "superstructure");
  E.rail([...n.map(([A, u]) => [a + A * 1.08, u * 1.09, l + 0.03]), [a + n[0][0] * 1.08, n[0][1] * 1.09, l + 0.03]]), E.finish();
  const w = new R(t, `${r}_WING_BRACKETS`, "white", "superstructure");
  for (const A of [-1, 1])
    for (const u of [s + 1, c - 1]) w.rod([u, A * (e - 2), l - 1.9], [u, A * (e + 0.75), l - 0.2], 0.115, void 0, 6);
  w.finish();
}
function no(t, r) {
  const s = ot.funnel, c = s.x, l = r * 6.3, e = s.z0, n = s.top, a = new R(t, `FUNNEL_${r}`, "white", "superstructure"), f = ct(3.3, 2.05, 0.8, 5), _ = [
    [e, 0, 1],
    [e + 7, 0, 1],
    [n - 1, -1.1, 1.13],
    [n, -1.5, 1.2]
  ].map(([A, u, m]) => f.map(([M, d]) => [c + M + u, l + d * m, A]));
  a.loft(_), a.finish(!0), t.slab(`FUNNEL_SOOT_${r}`, c - 4.6, c + 1.4, l - 2.35, l + 2.35, n + 0.012, 0.08, "dark", "superstructure", 0.6), [-2.3, 0, 2.15].forEach((A, u) => {
    const m = new y.Vector3(c + A - 1.1, l, n - 0.5), M = new y.Vector3(c + A - 2, l, n + 1.8), d = M.clone().sub(m).normalize(), o = new y.Vector3().crossVectors(d, new y.Vector3(0, 1, 0)).normalize(), i = new y.Vector3().crossVectors(d, o), p = u === 0 ? 0.48 : 0.64, g = 40, $ = (q, I, C, V, W, k) => {
      const K = new R(t, q, k, "superstructure"), et = [
        [I, V],
        [C, V],
        [C, W],
        [I, W]
      ].map(
        ([Y, nt]) => Array.from({ length: g }, (Et, pt) => {
          const ut = P * pt / g, rt = Y.clone().addScaledVector(o, nt * Math.cos(ut)).addScaledVector(i, nt * Math.sin(ut));
          return [rt.x, rt.y, rt.z];
        })
      );
      K.loft(et, !1);
      for (let Y = 0; Y < g; Y++) K.f.push([3 * g + Y, 3 * g + (Y + 1) % g, (Y + 1) % g, Y]);
      K.finish(!0);
    };
    $(`EXHAUST_${r}_${u}`, m, M, p, p - 0.06, "steel"), $(`EXHAUST_BLACK_${r}_${u}`, M.clone().addScaledVector(d, -0.9), M.clone().addScaledVector(d, 3e-3), p + 8e-3, p - 0.065, "dark");
    const L = new R(t, `EXHAUST_INTERIOR_${r}_${u}`, "dark", "superstructure"), v = M.clone().addScaledVector(d, -1.1), B = M.clone().addScaledVector(d, -1.08);
    L.rod([v.x, v.y, v.z], [B.x, B.y, B.z], p - 0.07, void 0, g), L.finish();
  });
  const S = 27.2, b = 2.07, T = l + r * 2.063, E = [[c - b, T, S - b], [c + b, T, S - b], [c + b, T, S + b], [c - b, T, S + b]], w = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([A, u]) => [r > 0 ? 1 - A : A, u]);
  t.mesh(`FUNNEL_EMBLEM_${r}`, E, [[0, 1, 2, 3]], "emblem", "superstructure", void 0, !1, [w]);
}
function so(t) {
  const r = ot.levels, s = r.main, c = wt(-30.5, 27.4, 8.85, s, r.D3, 0.2, 0, 0, 0.65), l = new y.Mesh(c, t.mats.white);
  l.name = "XL2_LOWER_CORE", l.castShadow = !0, l.receiveShadow = !0, t.group("superstructure").add(l), t.slab("D2_PERIMETER", -30.7, 27.5, -11.1, 11.1, r.D2 - 0.22, 0.22, "deck", "superstructure"), t.slab("D3_PERIMETER", -30.7, 27.5, -11.1, 11.1, r.D3 - 0.24, 0.24, "white", "superstructure");
  for (const E of [-1, 1]) {
    const w = E * 11.02;
    (E === -1 ? [[-30.5, 1.5], [14, 27.4]] : [[-2, 1.5], [14, 27.4]]).forEach(([u, m], M) => t.box(`LOWER_SIDE_${E}_${M}`, [(u + m) / 2, w, (s + r.D3) / 2], [m - u, 0.25, r.D3 - s], "white", "superstructure", void 0, 0.09));
    for (const u of [1.65, 14]) t.box(`BOAT_COLUMN_${E}_${u}`, [u, w, (s + r.D3) / 2], [0.48, 0.28, r.D3 - s], "white", "superstructure", void 0, 0.12);
    if (t.box(`BOAT_LINTEL_${E}`, [7.8, w, 10.75], [12.2, 0.25, 1], "white", "superstructure", void 0, 0.12), E === 1) {
      for (const m of [-30.5, -25, -19.5, -14, -8.5, -3]) t.box(`PORT_WALK_COLUMN_${m}`, [m, w, 6.2], [0.45, 0.26, 3.7], "white", "superstructure", void 0, 0.08);
      t.box("PORT_WALK_SILL", [-16.7, w, 4.85], [27.6, 0.24, 0.98], "white", "superstructure", void 0, 0.04), t.box("PORT_WALK_HEADER", [-16.7, w, 9.95], [27.6, 0.24, 2.6], "white", "superstructure", void 0, 0.05);
      const u = new R(t, "PORT_WORK_RAILS", "white", "superstructure");
      u.rail([[-30.3, 11.05, 5.35], [-2.5, 11.05, 5.35]], 0.85), u.finish();
    }
    for (const u of [5.8, 9.2])
      [16, 20.3, 24.4].forEach((m, M) => {
        u - 0.45 > Q(m)[2] && it(t, `LOWER_WIN_${E}_${u}_${M}`, m, w + E * 0.14, u);
      });
    [-27, -21, -15, -9, -3].forEach((u, m) => it(t, `HANGAR_SIDE_WINDOW_${E}_${m}`, u, w + E * 0.14, 12.1, 0.5, 0.73)), E === -1 && [-27, -20, -13, -6].forEach((u, m) => it(t, `LOWER_PORT_${m}`, u, w - 0.14, 6.05, 0.35, 0.35));
  }
  [[11.25, 14.55], [14.55, 17.85], [17.85, 21.15]].forEach(([E, w], A) => {
    const u = 27.1 - (E - 11.25) * 0.14;
    let m = wt(-9.5, u, 10.92 - (E - 11.25) * 0.1, E, w, 0.46, 0, 0.33, 0.7);
    if (w > 13.6)
      for (const d of [-1, 1]) {
        const o = new R(t, "GALLERY_TOOL", "white", "superstructure");
        o.box([-4, d * 10.25, 17.55], [11.6, 3.2, 8]);
        const i = At(o.v, o.f, { smooth: !1 }), p = It(m, i, "subtract");
        m.dispose(), i.dispose(), m = p;
      }
    const M = new y.Mesh(m, t.mats.white);
    M.name = `XL2_UPPER_LEVEL_${A}`, M.castShadow = !0, M.receiveShadow = !0, t.group("superstructure").add(M);
    for (const d of [-1, 1]) {
      const o = d * (10.92 - (E - 11.25) * 0.1 - 0.17);
      [-7.7, -3.5, 2.8, 7.5, 12.5, 17.3, 22].forEach((i, p) => {
        it(t, `CABIN_${A}_${d}_${p}`, i, i < 1.8 && E + 1.55 > 13.55 ? d * 8.73 : o, E + 1.55, i > 12 ? 0.58 : 0.88, 0.85);
      });
    }
    [-7.7, -3.8, 0, 3.8, 7.7].forEach((d, o) => it(t, `FRONT_CABIN_${A}_${o}`, u - 0.21, d, E + 1.55, 0.62, 0.85, [1, 0, 0.14]));
  });
  const n = wt(-30.5, -9.5, 11.12, 11.25, 13.3, 0, 0, 0, 0.4), a = new y.Mesh(n, t.mats.white);
  a.name = "XL2_HELIDECK_LOWER_BELT", a.castShadow = !0, a.receiveShadow = !0, t.group("superstructure").add(a), t.slab("HELIDECK", -32.3, -10.2, -11.65, 11.65, r.helideck - 0.32, 0.32, "white", "superstructure", 1.2), t.slab("HELIDECK_SURFACE", -32.05, -10.2, -11.42, 11.42, r.helideck, 0.055, "deck", "superstructure", 1);
  const f = wt(-11, 1, 8.7, r.D3, 21.15, 0, 0, 0, 0.4), _ = new y.Mesh(f, t.mats.white);
  _.name = "XL2_HANGAR", _.castShadow = !0, _.receiveShadow = !0, t.group("superstructure").add(_);
  for (const E of [-1, 1]) {
    t.box(`HANGAR_DOOR_${E}`, [-11.03, E * 4.1, 17.05], [0.1, 7.3, 6.65], "steel", "superstructure", void 0, 0.08);
    const w = new R(t, `HANGAR_SHUTTER_SEAMS_${E}`, "white", "superstructure");
    for (let A = 0; A < 18; A++) w.box([-11.095, E * 4.1, 13.8 + A * 0.38], [0.04, 7.22, 0.035]);
    w.finish(), t.box(`HANGAR_DOOR_JAMB_${E}`, [-11.11, E * 8.3, 17.05], [0.18, 0.18, 6.8], "white", "superstructure");
  }
  t.box("HANGAR_DIVIDER", [-11.15, 0, 17.1], [0.2, 0.36, 7], "white", "superstructure"), t.slab("SERVICE_ROOF", -10.7, 24.7, -9.8, 9.8, 21.15, 0.14, "deck", "superstructure", 0.65);
  for (const E of [-1, 1]) {
    t.slab(`SIDE_SERVICE_${E}`, -0.2, 16.1, Math.min(E * 10.9, E * 8), Math.max(E * 10.9, E * 8), 19.05, 0.15, "deck", "superstructure", 0.12);
    const w = new R(t, `SIDE_SERVICE_RAILS_${E}`, "white", "superstructure");
    w.rail([[-0.1, E * 10.65, 19.2], [16, E * 10.65, 19.2]]), w.finish(), Nt(t, `SERVICE_STAIR_${E}`, [1, E * 10.1, 19.2], [6.5, E * 10.1, 22.05], 0.95);
  }
  vt(t, "FORWARD_BRIDGE", 18.3, 27.2, 22.05, 10.1), vt(t, "AFT_CONTROL", -6, 0.5, 22.05, 8.6);
  for (const E of [-1, 1]) no(t, E);
  const h = new R(t, "HELIDECK_RAILS", "white", "superstructure");
  h.rail([[-11.3, -11.6, 13.59], [-31.2, -11.6, 13.59], [-32.05, -10.7, 13.59], [-32.05, 10.7, 13.59], [-31.2, 11.6, 13.59], [-11.3, 11.6, 13.59]]), h.finish();
  const S = new R(t, "HELIDECK_MARKS", "yellow", "superstructure");
  S.torus([-23, 0, 13.626], 6.4, 0.29, "Z", 96, 4), S.finish(), t.textDecal("HELIDECK_H", "H", [-23, 0, 13.68], 4, "#eff2ed", [0, 0, 1], "superstructure");
  const b = new R(t, "HELIDECK_OCTAGON", "white", "superstructure"), T = Array.from({ length: 8 }, (E, w) => [
    -23 + 8.4 * Math.cos(Math.PI / 8 + P * w / 8),
    8.4 * Math.sin(Math.PI / 8 + P * w / 8),
    13.64
  ]);
  b.pipe([...T, T[0]], 0.13, 4), b.finish();
  for (const E of [-30.8, -15]) t.textDecal(`FLIGHT_LOAD_${E}`, "10.6 t", [E, 0, 13.66], 1.05, "#eff2ed", [0, 0, 1], "superstructure");
}
function ro(t, r, s, c, l = 16) {
  for (let e = 0; e < l; e++) {
    const n = P * e / l;
    t.rod([r[0] + s * Math.cos(n), r[1] + s * Math.sin(n), c], [r[0] + s * Math.cos(n), r[1] + s * Math.sin(n), c + 0.055], 0.037, void 0, 6);
  }
}
function io(t, r) {
  const s = r.id, [c, l, e] = r.anchor, n = s === "FORE" ? 3.6 : 3.15;
  t.cylinder(`CRANE_${s}_FOUNDATION`, [c, l, e + 0.1], 1.7, 0.55, "white", "equipment"), t.cylinder(`CRANE_${s}_PEDESTAL`, [c, l, e + n / 2], 1.37, n, "orange", "equipment");
  const a = new R(t, `CRANE_${s}_SLEW_RINGS`, "dark", "equipment");
  for (const i of [e + n - 0.12, e + n + 0.06]) a.torus([c, l, i], 1.36, 0.04);
  ro(a, [c, l], 1.42, e + n, 32), a.finish(!0);
  const f = y.MathUtils.degToRad(r.home_yaw), { joint: _, content: h } = ht(`XL2_CRANE_${s}_SLEW`, t.group("equipment"), [c, l, e + n]);
  _.rotation.y = f;
  const S = new R(t, `CRANE_${s}_TOWER`, "orange", "equipment", h);
  S.rod([0, 0, 0], [0, 0, 3.4], 1.23, 1.05, 32), S.box([-0.05, 0, 3.2], [2.8, 2.9, 0.25]), S.finish(!0);
  const b = r.boom_length, T = new R(t, `CRANE_${s}_BOOM`, "orange", "equipment", h);
  T.loft(
    [
      [0, 1.05, 1.85, 2.4],
      [b * 0.7, 0.82, 1.35, 2.7],
      [b, 0.48, 0.83, 3]
    ].map(([i, p, g, $]) => [
      [i, -p, $ - g / 2],
      [i, p, $ - g / 2],
      [i, p, $ + g / 2],
      [i, -p, $ + g / 2]
    ])
  ), s === "AFT" && T.loft(
    [
      [3, 1.15],
      [b - 1, 2]
    ].map(([i, p]) => [
      [i, -0.43, p - 0.35],
      [i, 0.43, p - 0.35],
      [i, 0.43, p + 0.35],
      [i, -0.43, p + 0.35]
    ])
  ), T.finish();
  const E = new R(t, `CRANE_${s}_HYDRAULICS`, "orange", "equipment", h), w = new R(t, `CRANE_${s}_RAMS`, "chrome", "equipment", h), A = new R(t, `CRANE_${s}_HOSES`, "rubber", "equipment", h);
  for (const i of [-1, 1]) {
    const p = new y.Vector3(0.1, i * 0.85, 0.6), g = new y.Vector3(b * 0.41, i * 0.7, 1.95), $ = p.clone().lerp(g, 0.57);
    E.rod([p.x, p.y, p.z], [$.x, $.y, $.z], 0.2), w.rod([$.x, $.y, $.z], [g.x, g.y, g.z], 0.115);
    for (const L of [p, g]) E.rod([L.x, L.y - 0.18, L.z], [L.x, L.y + 0.18, L.z], 0.29, void 0, 20);
    for (let L = 0; L < 3; L++)
      A.pipe([[-0.5, i * (1.27 + L * 0.06), 0.2], [-1, i * (1.35 + L * 0.06), 1.6], [0, i * (1.31 + L * 0.06), 2.5], [3.2, i * (0.9 + L * 0.06), 2.85]], 0.028, 6);
    E.rod([-0.9, i * 1.2, 3.2], [-2, i * 1.6, 5], 0.065);
  }
  E.finish(!0), w.finish(!0), A.finish(!0), t.box(`CRANE_${s}_CAB`, [-0.65, 0, 4.15], [3, 2.7, 1.8], "orange", "equipment", h, 0.12);
  for (const i of [-1, 1]) t.box(`CRANE_${s}_CAB_GLASS_${i}`, [-0.5, i * 1.365, 4.36], [1.8, 0.05, 0.91], "glass", "equipment", h, 0.05);
  t.box(`CRANE_${s}_CAB_FRONT`, [0.87, 0, 4.37], [0.05, 2, 0.93], "glass", "equipment", h, 0.04);
  const u = new R(t, `CRANE_${s}_PLATFORM`, "orange", "equipment", h);
  u.box([-0.45, 0, 3.19], [4.8, 4.3, 0.12]), u.rail([[-2.8, -2.13, 3.3], [1.95, -2.13, 3.3], [1.95, 2.13, 3.3], [-2.8, 2.13, 3.3], [-2.8, -2.13, 3.3]]), u.finish();
  const m = new R(t, `CRANE_${s}_CABLE`, "dark", "equipment", h);
  for (const i of [-0.32, 0.32])
    m.rod([-1, i, 4.7], [b - 0.3, i, 3.52], 0.029), m.rod([b - 0.3, i, 3.35], [b - 0.3, i, -0.6], 0.029);
  m.finish(!0);
  const M = new R(t, `CRANE_${s}_SHEAVES`, "orange", "equipment", h);
  for (const [i, p, g] of [[b - 0.5, 3.15, 0.48], [b - 0.3, -0.7, 0.38]])
    M.rod([i, -0.28, p], [i, 0.28, p], g, void 0, 24);
  const d = Array.from({ length: 17 }, (i, p) => [
    b - 0.3 + 0.27 * Math.sin(Math.PI * 1.6 * p / 16),
    0,
    -1.3 - 0.27 * Math.cos(Math.PI * 1.6 * p / 16)
  ]);
  M.pipe(d, 0.085), M.finish(!0);
  const o = new R(t, `CRANE_${s}_LADDER`, "orange", "equipment");
  for (let i = 0; i < Math.floor((n + 3.2) / 0.3); i++) {
    const p = e + i * 0.3;
    o.rod([c - 1.4, l - 0.34, p], [c - 1.4, l + 0.34, p], 0.034, void 0, 6);
  }
  for (const i of [-0.39, 0.39]) o.rod([c - 1.4, l + i, e], [c - 1.4, l + i, e + n + 3.2], 0.045, void 0, 6);
  o.finish();
  for (const i of [-1, 1]) t.textDecal(`CRANE_${s}_BRAND_${i}`, "MACGREGOR", [b * 0.43, i * 0.85, 2.55], 0.46, "#f0efe1", [0, i, 0], "equipment", h);
  return { id: s, node: _, homeRad: f };
}
function co(t, r) {
  const [s, c, l] = r.anchor;
  t.cylinder("RESEARCH_CRANE_BASE", [s, c, l + 0.8], 0.64, 1.6, "orange", "equipment");
  const { joint: e, content: n } = ht("XL2_CRANE_RESEARCH_SLEW", t.group("equipment"), [s, c, l + 1.6]);
  e.rotation.y = Math.PI;
  const a = new R(t, "RESEARCH_KNUCKLE_ARMS", "orange", "equipment", n), f = [[0, 0, 0], [0, 0, 3.9], [5.1, 0, 5.1], [8.8, 0, 3.3], [3.6, 0, 2.7]];
  for (let b = 0; b < f.length - 1; b++) {
    const T = new y.Vector3(...f[b]), E = new y.Vector3(...f[b + 1]), w = E.clone().sub(T).normalize(), A = new y.Vector3(0, 1, 0), u = new y.Vector3().crossVectors(w, A).normalize();
    a.loft(
      [T, E].map(
        (m) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([M, d]) => {
          const o = m.clone().addScaledVector(A, M * 0.34).addScaledVector(u, d * 0.38);
          return [o.x, o.y, o.z];
        })
      )
    );
  }
  for (const b of f.slice(1)) a.rod([b[0], -0.49, b[2]], [b[0], 0.49, b[2]], 0.39, void 0, 24);
  a.finish();
  const _ = new R(t, "RESEARCH_KNUCKLE_RAMS", "chrome", "equipment", n), h = new R(t, "RESEARCH_KNUCKLE_CYLINDERS", "orange", "equipment", n);
  for (const [b, T] of [[[0, 0, 1], [3.7, 0, 4.7]], [[4.7, 0, 4.6], [7.4, 0, 3.1]]]) {
    const E = new y.Vector3(...b), w = new y.Vector3(...T), A = E.clone().lerp(w, 0.58);
    h.rod([E.x, E.y, E.z], [A.x, A.y, A.z], 0.16), _.rod([A.x, A.y, A.z], [w.x, w.y, w.z], 0.095);
  }
  h.finish(!0), _.finish(!0);
  const S = new R(t, "RESEARCH_KNUCKLE_HOSES", "dark", "equipment", n);
  for (const b of [-0.06, 0, 0.06]) S.pipe(f.map(([T, E, w]) => [T, E + 0.42 + b, w + 0.27]), 0.027, 6);
  return S.finish(!0), t.textDecal("RESEARCH_CRANE_BRAND", "TRIPLEX", [2.8, -0.37, 4.68], 0.3, "#f0efe1", [0, -1, 0], "equipment", n), { id: "RESEARCH", node: e, homeRad: Math.PI };
}
function mt(t, r, s, c = "orange") {
  const [l, e, n] = [6.05, 2.44, 2.59], a = t.empty(r, s, "equipment");
  t.box(`${r}_BODY`, [0, 0, n / 2], [l, e, n], c, "equipment", a, 0.035);
  const f = new R(t, `${r}_CORRUGATION`, c, "equipment", a), _ = new R(t, `${r}_FITTINGS`, "steel", "equipment", a);
  for (let h = 0; h < Math.max(1, Math.floor((l - 0.36) / 0.26)); h++) {
    const S = -l / 2 + 0.18 + h * 0.26;
    for (const b of [-1, 1]) f.box([S, b * (e / 2 + 0.025), n / 2], [0.065, 0.05, n - 0.2]);
    f.box([S, 0, n + 0.02], [0.065, e - 0.15, 0.04]);
  }
  for (const h of [-1, 1])
    f.box([0, h * e / 2, 0.07], [l + 0.06, 0.08, 0.14]), f.box([0, h * e / 2, n - 0.07], [l + 0.06, 0.08, 0.14]);
  for (const h of [-e * 0.37, -e * 0.13, e * 0.13, e * 0.37]) {
    _.rod([-l / 2 - 0.045, h, 0.12], [-l / 2 - 0.045, h, n - 0.12], 0.029, void 0, 6);
    for (const S of [0.25, n / 2, n - 0.25]) _.box([-l / 2 - 0.075, h, S], [0.08, 0.15, 0.1]);
  }
  for (const h of [-l / 2, l / 2])
    for (const S of [-e / 2, e / 2])
      for (const b of [0.08, n - 0.08]) _.box([h, S, b], [0.15, 0.15, 0.15]);
  f.finish(), _.finish();
  for (const h of [-1, 1])
    t.textDecal(`${r}_CN_${h}`, "中国南极考察队", [0, h * (e / 2 + 0.065), n * 0.6], 0.32, "#f0efe1", [0, h, 0], "equipment", a, !0), t.textDecal(`${r}_EN_${h}`, "CHINARE", [0, h * (e / 2 + 0.065), n * 0.4], 0.39, "#f0efe1", [0, h, 0], "equipment", a, !1);
  return a;
}
function ao(t, r, s, c, l, e = 1) {
  const n = t.empty(r, [s, c, l], "equipment"), a = new R(t, `${r}_BASE`, "white", "equipment", n);
  a.box([0, 0, 0.13], [2.2 * e, 1.8 * e, 0.26]), a.box([-0.7 * e, 0, 0.6 * e], [0.18, 1.5 * e, 1 * e]), a.box([0.7 * e, 0, 0.6 * e], [0.18, 1.5 * e, 1 * e]), a.finish();
  const f = new R(t, `${r}_DRUM`, "dark", "equipment", n);
  f.rod([-0.7 * e, 0, 0.83 * e], [0.7 * e, 0, 0.83 * e], 0.38 * e, void 0, 24);
  for (const h of [-0.62 * e, 0.62 * e]) f.rod([h - 0.04, 0, 0.83 * e], [h + 0.04, 0, 0.83 * e], 0.64 * e, void 0, 24);
  f.finish(!0);
  const _ = new R(t, `${r}_ROPE`, "rope", "equipment", n);
  for (let h = 0; h < 21; h++) _.torus([(-0.55 + h * 0.055) * e, 0, 0.83 * e], 0.42 * e, 0.024 * e, "X", 24, 6);
  _.finish(!0), t.box(`${r}_MOTOR`, [0.98 * e, 0, 0.83 * e], [0.65 * e, 0.6 * e, 0.6 * e], "steel", "equipment", n, 0.08);
}
function lo(t, r) {
  const s = t.empty(`LIFEBOAT_${r.id}`, r.anchor, "equipment"), c = 8.1, l = 1.75, e = new R(t, `LIFEBOAT_${r.id}_SHELL`, "orange_boat", "equipment", s), n = ct(c / 2, l, 1.45, 6), a = [
    [0, 0.4, 0.7],
    [0.45, 0.83, 0.97],
    [1.05, 1, 1],
    [1.36, 0.98, 0.95],
    [2.32, 0.81, 0.79],
    [2.8, 0.5, 0.63]
  ].map(([u, m, M]) => n.map(([d, o]) => [d * M, o * m, u]));
  e.loft(a), e.finish(!0);
  const f = new R(t, `LIFEBOAT_${r.id}_FENDER`, "rubber", "equipment", s), _ = ct(c / 2 + 0.03, l + 0.04, 1.45, 8).map(([u, m]) => [u, m, 1.08]);
  f.pipe([..._, _[0]], 0.095), f.finish(!0);
  const h = new R(t, `LIFEBOAT_${r.id}_CABIN_WINDOWS`, "glass", "equipment", s);
  for (const u of [-1, 1]) {
    for (const m of [-1.9, -0.8, 0.3, 1.4]) {
      const M = [[m - 0.32, u * 1.62, 1.67], [m + 0.32, u * 1.62, 1.67], [m + 0.32, u * 1.47, 2.16], [m - 0.32, u * 1.47, 2.16]];
      u > 0 && M.reverse(), t.plate(`LIFEBOAT_${r.id}_WIN_${u}_${m}`, M, 0.028, "glass", "equipment", s);
    }
    h.rod([-2.8, u * 1.2, 1.8], [-2.8, u * 1.2, 2.1], 0.15, void 0, 12);
  }
  h.finish(), t.box(`LIFEBOAT_${r.id}_FRONT_NARROW_WINDOW`, [3.16, 0, 1.73], [0.08, 0.9, 0.22], "glass", "equipment", s, 0.06);
  const S = new R(t, `LIFEBOAT_${r.id}_HANDRAILS`, "white", "equipment", s);
  for (const u of [-1, 1]) S.pipe([[-2.8, u * 0.65, 2.45], [-2, u * 0.7, 2.86], [1.9, u * 0.7, 2.86], [2.8, u * 0.65, 2.45]], 0.03, 6);
  S.finish(), t.textDecal(`LIFEBOAT_${r.id}_NUMBER`, r.id, [0, -1.61, 1.43], 0.36, "#f0efe1", [0, -1, 0], "equipment", s);
  const [b, T, E] = r.anchor, w = T > 0 ? 1 : -1, A = new R(t, `LIFEBOAT_${r.id}_DAVIT`, "white", "equipment");
  for (const u of [b - 2.5, b + 2.5])
    A.rod([u, w * 8.8, 4.5], [u, w * 8.8, 9.7], 0.16, void 0, 12), A.rod([u, w * 8.8, 9.7], [u, w * 11, 9.7], 0.2, void 0, 12), A.rod([u, w * 9, 8.7], [u, w * 10.8, 9.7], 0.12), A.rod([u, w * 10.55, 9.7], [u, w * 10.55, E + 2.4], 0.022, void 0, 6), A.rod([u, w * 8.9, 4.5], [u, w * 10.4, E + 0.15], 0.12);
  A.finish(!0);
}
function uo(t) {
  const s = new R(t, "MAIN_MAST_FRAME", "white", "equipment"), c = new R(t, "MAIN_MAST_RAILS", "white", "equipment");
  for (const e of [-1, 1])
    for (const n of [-1, 1]) s.rod([8.3 + e * 1.6, n * 1.7, 21.25], [8.3 + e * 0.65, n * 0.65, 33.2], 0.15, 0.1, 12);
  for (const e of [25.8, 29.4, 33.2]) {
    s.box([8.3, 0, e], [4.5, 4.5, 0.18]), c.rail([[8.3 - 2.2, -2.2, e + 0.1], [8.3 + 2.2, -2.2, e + 0.1], [8.3 + 2.2, 2.2, e + 0.1], [8.3 - 2.2, 2.2, e + 0.1], [8.3 - 2.2, -2.2, e + 0.1]], 0.9);
    for (const n of [-1, 1]) s.rod([8.3 - 1.5, n * 1.5, e - 3.2], [8.3 + 1.1, n * 1.1, e - 0.15], 0.075, void 0, 8);
  }
  s.rod([8.3, 0, 33.2], [8.3, 0, 40], 0.18, 0.1, 16);
  for (const e of [34, 35.5, 37, 38.5])
    s.rod([8.3, 0, e], [8.3, 2.3, e], 0.065, void 0, 8), s.rod([8.3, 2.3, e], [8.3, 2.3, e + 0.72], 0.04, void 0, 6);
  for (let e = 0; e < 20; e++) s.rod([8.3 + 0.2, -0.27, 33.5 + e * 0.3], [8.3 + 0.2, 0.27, 33.5 + e * 0.3], 0.03, void 0, 6);
  s.finish(!0), c.finish();
  const l = [];
  [
    [8.3 - 2.8, 29.7, 4],
    [8.3 - 2.3, 33.55, 3.7],
    [8.3, 38.6, 2.5]
  ].forEach(([e, n, a], f) => {
    const _ = new R(t, `RADAR_BASE_${f}`, "white", "equipment");
    Math.abs(8.3 - e) > 1e-3 && _.rod([8.3, 0, n - 0.2], [e, 0, n - 0.2], 0.09), _.rod([e, 0, n - 0.2], [e, 0, n + 0.55], 0.16), _.finish(!0);
    const { joint: h, content: S } = ht(`XL2_RADAR_${f}_PIVOT`, t.group("equipment"), [e, 0, n + 0.55]);
    t.box(`RADAR_${f}_SCANNER`, [0, 0, 0.12], [0.29, a, 0.3], "white", "equipment", S, 0.05), l.push(h);
  }), [
    [21, -5.7, 25.75, 1],
    [21, 5.7, 25.75, 1.05],
    [-3, -4.4, 25.75, 0.95],
    [-3, 4.4, 25.75, 0.68],
    [8.3, 0, 40, 0.42]
  ].forEach(([e, n, a, f], _) => {
    t.cylinder(`DOME_STEM_${_}`, [e, n, a + 0.35], 0.21, 0.7, "white", "equipment");
    const h = new R(t, `RADOME_${_}`, "white", "equipment");
    h.sphere([e, n, a + 0.7 + f * 0.75], [f, f, f]), h.finish(!0);
    const S = new R(t, `RADOME_SEAM_${_}`, "steel", "equipment");
    S.torus([e, n, a + 0.7 + f * 0.75], f + 8e-3, 0.012, "Z", 40, 6), S.finish(!0);
  });
  for (const e of [-3, 21])
    for (const n of [-1, 1]) {
      const a = new R(t, `BRIDGE_WHIP_${e}_${n}`, "white", "equipment");
      a.rod([e, n * 7, 25.75], [e, n * 7, 31.2], 0.035, 8e-3, 8), a.finish(!0);
    }
  return t.box("FORWARD_NAME_BOARD", [26.66, 0, 26.5], [0.14, 4, 1], "white", "equipment"), t.box("AFT_NAME_BOARD", [-5.82, 0, 26.5], [0.14, 3.5, 1], "white", "equipment"), t.textDecal("FORWARD_NAME", "雪龍 2", [26.76, 0, 26.5], 0.67, "#182026", [1, 0, 0], "equipment", void 0, !0), t.textDecal("AFT_NAME", "雪龍 2", [-5.92, 0, 26.5], 0.6, "#182026", [-1, 0, 0], "equipment", void 0, !0), l;
}
function fo(t) {
  const r = [];
  for (const o of ot.cranes)
    r.push(o.id === "RESEARCH" ? co(t, o) : io(t, o));
  for (const o of ot.boats) lo(t, o);
  const s = uo(t);
  t.slab("FORE_HATCH_COAMING", 29, 43.5, -7.4, 7.4, 7.5, 0.72, "white", "equipment", 0.18);
  for (let o = 0; o < 4; o++) {
    const i = 30.85 + o * 3.35;
    t.box(`HATCH_LEAF_${o}`, [i, 0, 8.31], [3.25, 14.5, 0.3], "white", "equipment", void 0, 0.07);
    const p = new R(t, `HATCH_CLEATS_${o}`, "steel", "equipment");
    for (const g of [-7.3, 7.3])
      for (const $ of [-1.25, 0, 1.25]) p.box([i + $, g, 8.15], [0.12, 0.25, 0.32]);
    p.finish(), t.textDecal(`HATCH_ID_${o}`, `0${o + 1}`, [i, -6.5, 8.49], 0.42, "#182026", [0, 0, 1], "equipment");
  }
  mt(t, "FORE_CARGO_1", [33.4, -3.9, 8.49], "orange"), mt(t, "FORE_CARGO_2", [38.7, 3.3, 8.49], "teal");
  const c = new R(t, "AFT_WORK_TIMBER", "wood", "equipment"), l = Array.from({ length: 49 }, (o, i) => -60.4 + i * 27.3 / 48);
  c.loft(
    l.map((o) => {
      const [i, , p] = Q(o);
      return [
        H(o, -i + 0.24, p + 0.025),
        H(o, i - 0.24, p + 0.025),
        H(o, i - 0.24, p + 0.105),
        H(o, -i + 0.24, p + 0.105)
      ];
    })
  ), c.finish();
  const e = new R(t, "AFT_PLANK_JOINTS", "dark", "equipment");
  for (let o = 0; o < 84; o++) {
    const i = -10 + o * 0.24, p = [];
    for (let g = 0; g < 54; g++) {
      const $ = -60 + g * 0.5, [L, , v] = Q($);
      Math.abs(i) < L - 0.25 && p.push(H($, i, v + 0.112));
    }
    p.length > 1 && e.pipe(p, 6e-3, 4);
  }
  e.finish(), mt(t, "AFT_LAB_1", [-43, 2.6, 4.6], "red"), mt(t, "AFT_LAB_2", [-54.5, -5.2, 4.6], "red"), [-57, -52, -38, -36, 55, 55].forEach((o, i) => {
    const p = [-8, -8, 8, -7.7, 3.2, -3.2][i];
    ao(t, `WINCH_${i}`, o, p, Q(o)[2] + 0.15, o > 0 ? 0.8 : 1);
  });
  const n = new R(t, "CTD_ROSETTE", "steel", "equipment"), a = [-38, 4.5, 5.3];
  for (const o of [4.62, 6.25]) n.torus([a[0], a[1], o], 0.72, 0.055);
  for (let o = 0; o < 12; o++) {
    const i = P * o / 12;
    n.rod([a[0] + 0.56 * Math.cos(i), a[1] + 0.56 * Math.sin(i), 4.75], [a[0] + 0.56 * Math.cos(i), a[1] + 0.56 * Math.sin(i), 6.1], 0.13, void 0, 12);
  }
  n.finish(!0);
  for (const o of [-1, 1]) {
    [-4.5, 0].forEach((i, p) => {
      const g = new R(t, `RAFT_${o}_${p}`, "white", "equipment");
      g.sphere([i, o * 9.9, 12.07], [1.35, 0.48, 0.5]), g.finish(!0);
      const $ = new R(t, `RAFT_STRAPS_${o}_${p}`, "dark", "equipment");
      for (const L of [-0.66, 0.66]) $.torus([i + L, o * 9.9, 12.07], 0.49, 0.023, "X", 24, 6);
      $.finish(!0);
    });
    for (const i of [-28, -12, 2, 23, 35]) {
      const p = i < 0 ? 13.6 : i < 25 ? 21.3 : 7.55, g = new R(t, `LIFERING_${o}_${i}`, "orange", "equipment");
      g.torus([i, o * (i < 0 ? 11.4 : 9.4), p + 0.75], 0.3, 0.09, "Y", 24, 8), g.finish(!0);
    }
    [-27, -17, -6, 6, 17, 24].forEach((i, p) => {
      const g = o * (i < 0 ? 8.92 : 9.43), $ = i < 0 ? 4.7 : 19.2;
      eo(t, `WEATHER_DOOR_${o}_${p}`, i, g, $, o, 0.88, 2.05, "equipment"), t.box(`FIRE_CABINET_${o}_${p}`, [i + 1.2, g + o * 0.07, $ + 0.95], [0.48, 0.15, 0.7], "red", "equipment", void 0, 0.045);
    });
  }
  [-58, -58, -35, -35, 53, 53, 58, 58].forEach((o, i) => {
    const p = [-7, 7, -9, 9, -6, 6, -2, 2][i], g = o < 0 ? 4.7 - (o === -35 ? 0.1 : 0) : o === 53 ? 8.5 : 9.2, $ = new R(t, `BOLLARD_${i}`, "dark", "equipment");
    $.box([o, p, g], [1.7, 0.85, 0.13]);
    for (const L of [-0.48, 0.48])
      $.rod([o + L, p, g], [o + L, p, g + 0.67], 0.2, void 0, 16), $.rod([o + L, p, g + 0.64], [o + L, p, g + 0.73], 0.29, void 0, 16);
    $.finish(!0);
  });
  for (const o of [-1, 1]) {
    const i = new R(t, `DECK_PIPE_${o}`, "white", "equipment");
    i.pipe([[-29, o * 8.75, 4.85], [-29, o * 8.75, 5.2], [-12, o * 8.75, 5.2], [-12, o * 8.75, 6.6]], 0.075, 10), i.finish(!0);
    for (const p of [2, 8, 14]) {
      t.box(`VENT_DARK_${o}_${p}`, [p, o * 10.18, 20], [1.9, 0.07, 1.4], "dark", "equipment");
      const g = new R(t, `VENT_SLATS_${o}_${p}`, "steel", "equipment");
      for (let $ = 0; $ < 12; $++) g.box([p, o * 10.25, 19.4 + $ * 0.11], [1.83, 0.12, 0.045]);
      g.finish();
    }
    t.box(`NAV_LAMP_${o}`, [26.4, o * 11, 23.15], [0.28, 0.2, 0.28], o > 0 ? "nav_red" : "nav_green", "equipment", void 0, 0.07);
  }
  const f = new R(t, "FORE_OBSERVATION", "red", "equipment");
  f.rod([59, 0, 9], [59, 0, 12.5], 0.34, 0.22, 20), f.box([59, 0, 12.5], [2, 3, 0.16]), f.rail([[58, -1.5, 12.6], [60, -1.5, 12.6], [60, 1.5, 12.6], [58, 1.5, 12.6], [58, -1.5, 12.6]]), f.finish(!0), Nt(t, "AFT_DECK_STAIR", [-35, -9, 4.6], [-29, -9, 7.9], 1.05, "equipment"), [[24, -5, 26], [24, 5, 26], [-4, -4, 26], [-4, 4, 26]].forEach(([o, i, p], g) => {
    const $ = new R(t, `SEARCHLIGHT_${g}`, "yellow", "equipment");
    $.rod([o, i, p], [o, i, p + 0.65], 0.18), $.rod([o - 0.36, i, p + 1], [o + 0.36, i, p + 1], 0.4, void 0, 24), $.finish(!0);
    const L = new R(t, `SEARCHLIGHT_GLASS_${g}`, "lamp", "equipment");
    L.rod([o + 0.36, i, p + 1], [o + 0.38, i, p + 1], 0.32, void 0, 24), L.finish();
  });
  for (let o = 0; o < 10; o++) {
    const i = -29 + o * 5.8;
    for (const p of [-1, 1]) t.box(`DECK_LIGHT_${o}_${p}`, [i, p * 11.2, 10.95], [0.42, 0.12, 0.2], "lamp", "equipment", void 0, 0.04);
  }
  for (const o of [-1, 1]) {
    const i = new R(t, `BULWARK_WHITE_STRIPE_${o}`, "white", "equipment");
    for (const [v, B] of [[-60.5, -31], [28.1, 60.7]])
      for (let q = 0; q < 65; q++) {
        const I = v + (B - v) * q / 65, C = v + (B - v) * (q + 1) / 65, [V, , W] = Q(I), [k, , K] = Q(C);
        i.loft([
          [H(I, o * (V + 8e-3), W + 0.77), H(I, o * (V + 0.018), W + 0.77), H(I, o * (V + 0.018), W + 0.97), H(I, o * (V + 8e-3), W + 0.97)],
          [H(C, o * (k + 8e-3), K + 0.77), H(C, o * (k + 0.018), K + 0.77), H(C, o * (k + 0.018), K + 0.97), H(C, o * (k + 8e-3), K + 0.97)]
        ]);
      }
    i.finish();
    for (const v of [-55, -42, 33, 42, 54]) {
      const [B, , q] = Q(v), I = new R(t, `FAIRLEAD_${o}_${v}`, "dark", "equipment");
      I.rod([v, o * (B - 0.1), q + 0.42], [v, o * (B + 0.11), q + 0.42], 0.22, void 0, 20), I.finish(!0);
    }
    const p = 55.2, g = 4.7, $ = o * (lt(p, g) + 0.04);
    t.box(`ANCHOR_RECESS_${o}`, [p, $, g], [1.5, 0.15, 0.97], "dark", "equipment", void 0, 0.12);
    const L = new R(t, `ANCHOR_${o}`, "steel", "equipment");
    L.rod([p, $ + o * 0.13, g + 0.35], [p - 0.12, $ + o * 0.14, g - 0.35], 0.1, void 0, 12);
    for (const v of [-1, 1]) L.rod([p - 0.12, $ + o * 0.15, g - 0.3], [p + v * 0.51, $ + o * 0.17, g - 0.16], 0.1, void 0, 10);
    L.finish(!0);
    for (const v of [-31.2, -10.5, 26.8]) {
      const B = v < 0 ? 4.6 : 7.8, q = v < 0 ? 13.4 : 20.8, I = o * 10.6, C = new R(t, `FIXED_LADDER_${o}_${v}`, "white", "equipment");
      for (const V of [-0.29, 0.29]) C.rod([v + V, I, B], [v + V, I, q], 0.037, void 0, 6);
      for (let V = 0; V < Math.ceil((q - B) / 0.29); V++) C.rod([v - 0.29, I, B + V * 0.29], [v + 0.29, I, B + V * 0.29], 0.026, void 0, 6);
      C.finish();
    }
    [-27, -21, -15, -7, 0, 16, 22].forEach((v, B) => {
      const q = v < -9 ? 13.5 : 21.25, I = o * (v < -9 ? 10.7 : 8.1), C = new R(t, `ROOF_VENT_${o}_${B}`, "white", "equipment");
      C.rod([v, I, q], [v, I, q + 0.65], 0.18, void 0, 12), C.rod([v, I, q + 0.55], [v, I, q + 0.68], 0.36, void 0, 16), C.finish(!0), t.box(`ROOF_SERVICE_BOX_${o}_${B}`, [v + 0.6, I, q + 0.18], [0.42, 0.4, 0.32], "white", "equipment", void 0, 0.03);
    });
  }
  const _ = new R(t, "STERN_AFRAME", "orange", "equipment"), h = 4.62;
  for (const o of [-1, 1]) {
    const i = o * 6.4;
    _.rod([-58, i, h], [-60, i, 8.3], 0.16, void 0, 12), _.rod([-56.7, i, h + 0.5], [-59.4, i, 7.4], 0.12, void 0, 12), t.cylinder(`AFRAME_FOOT_${o}`, [-58, i, h + 0.15], 0.4, 0.35, "white", "equipment");
  }
  _.rod([-60, -6.4, 8.3], [-60, 6.4, 8.3], 0.2, void 0, 16), _.finish(!0);
  const S = new R(t, "AFT_SCIENCE_RACK", "white", "equipment");
  for (const o of [-7.5, 7.5]) {
    for (const i of [-39, -36]) S.rod([i, o, 4.62], [i, o, 6.7], 0.07, void 0, 8);
    S.rod([-39, o, 6.7], [-36, o, 6.7], 0.08, void 0, 8);
  }
  S.finish(), [[-37, -3], [-56, 4], [31, -9], [40, 9]].forEach(([o, i], p) => {
    const g = Q(o)[2];
    t.slab(`ACCESS_HATCH_${p}`, o - 0.65, o + 0.65, i - 0.5, i + 0.5, g + 0.04, 0.17, "deck", "equipment", 0.08);
    const $ = new R(t, `ACCESS_HATCH_LATCHES_${p}`, "steel", "equipment");
    for (const L of [-0.45, 0.45]) $.box([o + L, i, g + 0.26], [0.17, 0.08, 0.08]);
    $.finish();
  });
  for (const o of [-1, 1]) {
    const i = o * 9.6;
    t.box(`FLIGHT_FIRE_STATION_${o}`, [-11.2, i, 14.6], [0.18, 0.7, 0.7], "red", "equipment", void 0, 0.04);
    const p = new R(t, `FLIGHT_HOSE_${o}`, "red", "equipment");
    p.torus([-11.35, i, 15.5], 0.24, 0.07, "X", 24, 8), p.finish(!0);
    for (const g of [i - 0.35, i + 0.35]) t.box(`FLIGHT_FLOOD_${o}_${g}`, [-11.4, g, 16.15], [0.16, 0.28, 0.21], "lamp", "equipment", void 0, 0.02);
  }
  for (const [o, i, p] of [["STERN", -60, 5.5], ["FORE", 59.4, 12.65]]) {
    const g = new R(t, `FLAGPOLE_${o}`, "white", "equipment");
    g.rod([i, 0, p], [i, 0, p + 3.9], 0.05, 0.027, 12), g.finish(!0);
    const $ = 18, L = 8, v = [], B = [];
    for (let q = 0; q <= L; q++)
      for (let I = 0; I <= $; I++) {
        const C = I / $, V = q / L;
        v.push([i - 1.75 * C, 0.14 * C * Math.sin(C * 8 + V * 2), p + 3.7 - 1.1 * V - 0.15 * C]);
      }
    for (let q = 0; q < L; q++)
      for (let I = 0; I < $; I++) {
        const C = q * ($ + 1) + I;
        B.push([C, C + 1, C + $ + 2, C + $ + 1]);
      }
    t.mesh(`FLAG_${o}`, v, B, "red", "equipment");
    for (const q of [-1, 1])
      [[0.18, 0.22, 0.115], [0.36, 0.1, 0.038], [0.43, 0.23, 0.038], [0.42, 0.37, 0.038], [0.32, 0.45, 0.038]].forEach(([I, C, V], W) => {
        const k = [];
        for (let K = 0; K < 10; K++) {
          const et = Math.PI * K / 5, Y = K % 2 === 0 ? V : V * 0.43;
          k.push([i - 1.75 * I + Y * Math.sin(et), 0.14 * I * Math.sin(I * 8 + C * 2) + q * 0.016, p + 3.7 - 1.1 * C - 0.15 * I + Y * Math.cos(et)]);
        }
        t.mesh(`FLAG_STAR_${o}_${q}_${W}`, k, [Array.from({ length: 10 }, (K, et) => et)], "yellow", "equipment");
      });
  }
  for (const o of [-1, 1]) {
    t.slab(`AVIATION_GALLERY_${o}`, -12.2, 1.65, Math.min(o * 8.65, o * 11.58), Math.max(o * 8.65, o * 11.58), 13.49, 0.21, "deck", "equipment", 0.1);
    const i = new R(t, `AVIATION_GALLERY_RAIL_${o}`, "white", "equipment");
    i.rail([[-12.1, o * 11.55, 13.75], [1.4, o * 11.55, 13.75]]), i.finish();
  }
  mt(t, "AVIATION_LAB", [-2.2, -10.03, 13.75], "red");
  const b = t.empty("JET_FUEL_TANK", [-8.3, -10.03, 13.75], "equipment"), T = new R(t, "JET_FUEL_FRAME", "white", "equipment", b);
  for (const o of [-3, 3]) {
    for (const i of [-1.1, 1.1]) T.rod([o, i, 0.08], [o, i, 2.55], 0.065, void 0, 8);
    for (const i of [0.08, 2.55]) T.rod([o, -1.1, i], [o, 1.1, i], 0.065, void 0, 8);
  }
  for (const o of [-1.1, 1.1])
    for (const i of [0.08, 2.55]) T.rod([-3, o, i], [3, o, i], 0.065, void 0, 8);
  T.finish();
  const E = new R(t, "JET_FUEL_VESSEL", "white", "equipment", b);
  E.rod([-2.3, 0, 1.25], [2.3, 0, 1.25], 1.04, void 0, 32), E.sphere([-2.3, 0, 1.25], [0.56, 1.04, 1.04]), E.sphere([2.3, 0, 1.25], [0.56, 1.04, 1.04]), E.finish(!0);
  const w = new R(t, "JET_FUEL_STRAPS", "steel", "equipment", b);
  for (const o of [-1.8, 1.8]) w.torus([o, 0, 1.25], 1.055, 0.026, "X", 32, 6);
  w.finish(!0), t.textDecal("JET_FUEL_LABEL", "JET FUEL TANK", [0, -1.06, 1.15], 0.33, "#182026", [0, -1, 0], "equipment", b), t.box("JET_FUEL_HATCH", [0, 0, 2.36], [1.3, 0.9, 0.1], "steel", "equipment", b, 0.05);
  const A = -20, u = -11.185, m = 4.6;
  t.box("SIDE_CARGO_DOOR_SEAL", [A, u, m + 2.5], [3.2, 0.065, 5], "dark", "equipment", void 0, 0.21), t.box("SIDE_CARGO_DOOR", [A, u - 0.047, m + 2.5], [3.04, 0.075, 4.85], "white", "equipment", void 0, 0.19);
  const M = new R(t, "SIDE_CARGO_DOOR_HARDWARE", "steel", "equipment");
  for (const o of [0.45, 1.5, 2.8, 4.25])
    for (const i of [-1, 1]) {
      const p = A + i * 1.47;
      M.rod([p, u - 0.14, m + o], [p, u - 0.14, m + o + 0.23], 0.05, void 0, 8), M.rod([p, u - 0.19, m + o + 0.12], [p - i * 0.23, u - 0.19, m + o + 0.12], 0.035, void 0, 6);
    }
  M.rod([A, u - 0.12, m + 0.15], [A, u - 0.12, m + 4.7], 0.014, void 0, 6), M.finish(!0);
  for (const o of [A - 0.52, A + 0.52]) it(t, `SIDE_CARGO_PORTHOLE_${o}`, o, u - 0.1, m + 1.65, 0.29, 0.29, void 0, "equipment");
  [-6.8, -4.9, -3].forEach((o, i) => it(t, `AFT_WORK_CONTROL_${i}`, -30.54, o, 8.2, 1.58, 1.22, [-1, 0, 0], "equipment"));
  const d = new R(t, "HELIDECK_UNDERSIDE_BRACKETS", "white", "equipment");
  for (const o of [-9, -5, 0, 5, 9]) d.rod([-30.2, o, 11.1], [-32, o, 13.25], 0.1, void 0, 8);
  return d.finish(), { cranes: r, radars: s };
}
function ho(t) {
  const r = [];
  for (const s of ot.pods) {
    const c = s.id, l = ht(`POD_${c}`, t.group("propulsion"), s.anchor), e = l.content, n = new R(t, `POD_${c}_STRUT`, "underbody", "propulsion", e);
    n.loft(
      [
        [0.68, 0.3, 0.05],
        [0.58, 0.25, -1.85],
        [0.78, 0.3, -3.15]
      ].map(([u, m, M]) => [[-u, -m, M], [u, -m, M], [u, m, M], [-u, m, M]])
    ), n.finish();
    const a = new R(t, `POD_${c}_BODY`, "underbody", "propulsion", e), f = 32;
    a.loft(
      [
        [-2.3, 0.07],
        [-1.8, 0.5],
        [-1, 0.8],
        [0.7, 0.87],
        [1.6, 0.6],
        [2.2, 0.26]
      ].map(
        ([u, m]) => Array.from({ length: f }, (M, d) => [u, m * Math.cos(P * d / f), -3.15 + m * Math.sin(P * d / f)])
      )
    ), a.finish(!0);
    const _ = new R(t, `POD_${c}_COLLAR`, "steel", "propulsion", e);
    _.rod([0, 0, -0.08], [0, 0, 0.05], 0.59, void 0, 40), _.finish(!0);
    const h = ht(`PROP_${c}`, e, [ot.propeller.forward_offset, 0, ot.propeller.axis_z_local]), S = h.content, b = new R(t, `PROP_${c}_HUB`, "steel", "propulsion", S);
    b.rod([-0.2, 0, 0], [0.5, 0, 0], 0.48, 0.3, 32), b.finish(!0);
    const T = new R(t, `PROP_${c}_BLADES`, "steel", "propulsion", S);
    for (let u = 0; u < 4; u++) {
      const m = P * u / 4, M = [
        [0.38, 0.38, 0],
        [0.7, 0.72, 0.04],
        [1.15, 0.94, 0.1],
        [1.65, 0.91, 0.15],
        [2.04, 0.6, 0.18],
        [2.125, 0.055, 0.18]
      ].map(
        ([d, o, i]) => Array.from({ length: 12 }, (p, g) => {
          const $ = P * g / 12, L = Math.cos($) * o / 2, v = Math.sin($) * 0.065 * (1 - d / 2.4), B = m + i + L / d;
          return [s.spin_sign * L * 0.75 + v, d * Math.cos(B), d * Math.sin(B)];
        })
      );
      T.loft(M);
    }
    T.finish(!0);
    const [E, w, A] = s.anchor;
    r.push({
      id: c,
      spinSign: s.spin_sign,
      podPivot: l.joint,
      propPivot: h.joint,
      pivotSceneM: [w, A, E],
      propSceneM: [w, A + ot.propeller.axis_z_local, E + ot.propeller.forward_offset]
    });
  }
  return r;
}
function po(t) {
  const r = t.empty("HELICOPTER", [-23.2, 0, 13.65], "helicopter"), s = [-3.2, -2.6, -2.1, -1.9, -1.1, -0.9, -0.1, 0.1, 0.85, 1.05, 1.6, 1.85, 2.2, 2.55, 2.8, 3.2, 3.35], c = [-3.2, -2, 0, 1.7, 2.8, 3.35], l = dt(c, [0.45, 1.1, 1.15, 1, 0.62, 0.05]), e = dt(c, [0.55, 1.1, 1.13, 0.97, 0.64, 0.15]), n = dt(c, [2.1, 2, 2, 1.93, 1.75, 1.59]), a = 64, f = new R(t, "HELI_FUSELAGE", "white", "helicopter", r);
  f.loft(
    s.map((u) => {
      const m = l(u), M = e(u), d = n(u);
      return Array.from({ length: a }, (o, i) => [u, m * Math.cos(P * i / a), d + M * Math.sin(P * i / a)]);
    })
  );
  const _ = f.f.map((u) => {
    let m = 0, M = 0, d = 0;
    for (const p of u)
      m += f.v[p][0], M += f.v[p][1], d += f.v[p][2];
    m /= u.length, M /= u.length, d /= u.length;
    const o = [[-1.9, -1.1], [-0.9, -0.1], [0.1, 0.85], [1.05, 1.6]].some(([p, g]) => p < m && m < g) && d > 1.62 && d < 2.55 && Math.abs(M) > 0.73, i = m > 1.65 && m < 2.56 && d > 1.86 && d < 2.6 && Math.abs(M) > 0.22;
    return o || i ? 2 : d > 2.3 ? 1 : 0;
  });
  t.mesh("HELI_FUSELAGE", f.v, f.f, ["white", "red", "glass"], "helicopter", r, !0, void 0, _);
  const h = new R(t, "HELI_ENGINE_COWL", "red", "helicopter", r);
  for (const u of [-1, 1])
    h.sphere([-0.9, u * 0.48, 3.05], [1.1, 0.39, 0.33]), h.rod([-1.5, u * 0.48, 3], [-2.45, u * 0.48, 2.8], 0.23, 0.19, 24);
  h.finish(!0);
  const S = new R(t, "HELI_TAIL", "white", "helicopter", r);
  S.loft(
    [
      [-2.7, 0.54, 2.25],
      [-5, 0.29, 2.52],
      [-7, 0.17, 2.83]
    ].map(
      ([u, m, M]) => Array.from({ length: a }, (d, o) => [u, m * Math.cos(P * o / a), M + m * Math.sin(P * o / a)])
    )
  ), S.finish(!0), t.plate("HELI_TAIL_FIN", [[-7.2, 0, 2.55], [-7.4, 0, 4.8], [-6.7, 0, 4.55], [-6, 0, 2.7]], 0.12, "white", "helicopter", r), t.plate("HELI_TAILPLANE", [[-6.5, -1.7, 2.78], [-5.75, -1.8, 2.72], [-5.6, 1.8, 2.72], [-6.5, 1.7, 2.78]], 0.07, "white", "helicopter", r);
  for (const u of [-1, 1]) {
    t.textDecal(`HELI_REG_${u}`, "B-70C0", [-5.5, u * 0.32, 2.6], 0.42, "#182026", [0, u, 0], "helicopter", r), t.textDecal(`HELI_CHINARE_${u}`, "CHINARE", [-0.8, u * 1.17, 1.38], 0.24, "#182026", [0, u, 0], "helicopter", r);
    const m = new R(t, `HELI_GEAR_${u}`, "steel", "helicopter", r);
    for (const d of [-1.7, 1.6]) m.rod([d, u * 0.6, 1.35], [d, u * 1.18, 0.44], 0.075, void 0, 10);
    m.finish(!0);
    const M = new R(t, `HELI_WHEEL_${u}`, "rubber", "helicopter", r);
    for (const d of [-1.7, 1.6]) M.rod([d, u * 1.09, 0.35], [d, u * 1.29, 0.35], 0.32, void 0, 24);
    M.finish(!0);
  }
  const b = ht("HELI_MAIN_ROTOR", r, [-0.35, 0, 3.75]), T = b.content, E = new R(t, "HELI_ROTOR_HUB", "steel", "helicopter", T);
  E.rod([0, 0, -0.45], [0, 0, 0.13], 0.14, void 0, 20), E.torus([0, 0, -0.23], 0.35, 0.07), E.finish(!0);
  const w = new R(t, "HELI_MAIN_BLADES", "white", "helicopter", T);
  for (let u = 0; u < 5; u++) {
    const m = P * u / 5, M = Math.cos(m), d = Math.sin(m), o = [[0.24, -0.13, 0], [5.65, -0.2, -0.11], [5.83, 0.17, -0.1], [0.55, 0.21, 0]];
    w.loft([0, 0.045].map((i) => o.map(([p, g, $]) => [p * M - g * d, p * d + g * M, $ + i])));
  }
  w.finish();
  const A = new R(t, "HELI_TAIL_ROTOR", "dark", "helicopter", r);
  for (let u = 0; u < 4; u++) {
    const m = P * u / 4;
    A.rod([-7, 0.18, 3.55], [-7 + 0.82 * Math.cos(m), 0.18, 3.55 + 0.82 * Math.sin(m)], 0.065, void 0, 6);
  }
  return A.finish(), b.joint;
}
const _o = [
  { id: "hull", label: "双向破冰船体、W 尾与艏侧推隧道", category: "hull", explode: [0, 0, -4] },
  { id: "superstructure", label: "前倾驾驶室、双烟囱与直升机甲板", category: "superstructure", explode: [0, 0, 8] },
  { id: "equipment", label: "三台吊机、科考绞车、桅杆雷达与救生艇", category: "detail", explode: [0, 8, 5] },
  { id: "propulsion", label: "双全回转吊舱推进器", category: "propulsion", explode: [-8, 0, -4] },
  { id: "helicopter", label: "雪鹰 301 (B-70C0) 极地直升机", category: "detail", explode: [-6, 0, 12] }
];
function wo(t) {
  const r = new y.Group();
  r.name = "XUE_LONG_2_PURE_CODE";
  const s = qt("XUE_LONG_2_CONTRACT_FRAME");
  r.add(s);
  const c = new to(s);
  oo(c), so(c);
  const { cranes: l, radars: e } = fo(c), n = ho(c), a = po(c);
  r.updateMatrixWorld(!0);
  const f = new Ht();
  for (const d of _o) {
    const o = c.componentGroups.get(d.id);
    o && f.register(d.id, d.label, d.category, o, d.explode);
  }
  const _ = [
    { id: "podPortDeg", label: "左舷吊舱舵角", min: -180, max: 180, step: 5, defaultValue: 0, unit: "°" },
    { id: "podStarboardDeg", label: "右舷吊舱舵角", min: -180, max: 180, step: 5, defaultValue: 0, unit: "°" },
    { id: "craneForeDeg", label: "前吊机回转偏移", min: -60, max: 60, step: 2, defaultValue: 0, unit: "°" },
    { id: "rpmScale", label: "螺旋桨/旋翼/雷达转速", min: 0, max: 2, step: 0.1, defaultValue: 1, unit: "x" }
  ], h = {
    podPortDeg: 0,
    podStarboardDeg: 0,
    craneForeDeg: 0,
    rpmScale: 1
  }, S = () => {
    for (const o of n) {
      const i = o.id === "P" ? h.podPortDeg : h.podStarboardDeg;
      o.podPivot.rotation.y = y.MathUtils.degToRad(i);
    }
    const d = l.find((o) => o.id === "FORE");
    d && (d.node.rotation.y = d.homeRad + y.MathUtils.degToRad(h.craneForeDeg));
  }, b = () => {
    for (const d of l) d.node.rotation.y = d.homeRad;
    for (const d of e) d.rotation.set(0, 0, 0);
    for (const d of n)
      d.podPivot.rotation.set(0, 0, 0), d.propPivot.rotation.set(0, 0, 0);
    a.rotation.set(0, 0, 0), S();
  }, T = new Ft(h, b);
  for (const d of l)
    T.register({
      id: `crane_${d.id}_slew`,
      label: d.id === "FORE" ? "前吊机回转演示" : d.id === "AFT" ? "艉吊机回转演示" : "科考折臂吊回转演示",
      duration: 6,
      loop: !0,
      apply: (o) => {
        d.node.rotation.y = d.homeRad + y.MathUtils.degToRad(35 * Math.sin(o / 6 * P));
      }
    });
  T.register({
    id: "helicopter_rotor",
    label: "雪鹰直升机主旋翼旋转",
    duration: 2,
    loop: !0,
    apply: (d, o) => {
      a.rotation.y = d / 2 * P * 4 * (o.rpmScale ?? 1);
    }
  });
  for (const d of n)
    T.register({
      id: `pod_${d.id}_azimuth`,
      label: d.id === "P" ? "左舷吊舱全回转转向" : "右舷吊舱全回转转向",
      duration: 6,
      loop: !0,
      apply: (o) => {
        d.podPivot.rotation.y = y.MathUtils.degToRad(40 * Math.sin(o / 6 * P));
      }
    }), T.register({
      id: `propeller_${d.id}_spin`,
      label: d.id === "P" ? "左舷拉进式螺旋桨旋转" : "右舷拉进式螺旋桨旋转",
      duration: 3,
      loop: !0,
      apply: (o, i) => {
        d.propPivot.rotation.z = d.spinSign * (o / 3) * P * 3 * (i.rpmScale ?? 1);
      }
    });
  e.forEach((d, o) => {
    T.register({
      id: `radar_${o}_spin`,
      label: `主桅第 ${o + 1} 部雷达旋转`,
      duration: 4,
      loop: !0,
      apply: (i, p) => {
        d.rotation.y = i / 4 * P * (1 + o * 0.25) * (p.rpmScale ?? 1);
      }
    });
  }), T.register({
    id: "all_systems",
    label: "全船系统联合演示（吊舱/雷达/旋翼/吊机）",
    duration: 6,
    loop: !0,
    apply: (d, o) => {
      const i = o.rpmScale ?? 1;
      for (const p of n)
        p.podPivot.rotation.y = y.MathUtils.degToRad(30 * Math.sin(d / 6 * P)), p.propPivot.rotation.z = p.spinSign * (d / 6) * P * 6 * i;
      e.forEach((p, g) => {
        p.rotation.y = d / 6 * P * (2 + g * 0.5) * i;
      }), a.rotation.y = d / 6 * P * 10 * i;
      for (const p of l)
        p.node.rotation.y = p.homeRad + y.MathUtils.degToRad(20 * Math.sin(d / 6 * P));
    }
  }), T.register({
    id: "explode_demo",
    label: "全组件拆解演示",
    duration: 8,
    loop: !0,
    apply: (d) => f.setExplode(0.5 - 0.5 * Math.cos(d / 8 * P))
  });
  const E = (d, o) => {
    h[d] = o, S();
  }, w = n.map((d) => ({
    id: d.id === "P" ? "POD_P" : "POD_S",
    label: d.id === "P" ? "左舷全回转吊舱桨" : "右舷全回转吊舱桨",
    side: d.id === "P" ? "port" : "starboard",
    azipodSlot: d.id === "P" ? "port" : "starboard",
    kind: "azipod",
    nodeName: `PROP_${d.id}`,
    positionSceneM: d.propSceneM,
    shaftAxisScene: [0, 0, 1],
    diameterM: 4.25,
    immersionM: Math.max(0.5, -d.propSceneM[1]),
    azimuthPivotSceneM: d.pivotSceneM,
    azimuthAxisScene: [0, 1, 0],
    designRpm: 120
  })), u = Vt({
    root: r,
    registry: f,
    propulsionAnchors: w,
    channels: ["podPortDeg", "podStarboardDeg", "podPortRpm", "podStarboardRpm", "craneForeDeg", "rpmScale", "heliRotorActive"],
    onChannel: (d, o) => {
      if (d === "podPortDeg" || d === "podStarboardDeg" || d === "craneForeDeg" || d === "rpmScale")
        return E(d, o), !0;
      if (d === "podPortRpm") {
        const i = n.find((p) => p.id === "P");
        return i && (i.propPivot.rotation.z = o), !0;
      }
      if (d === "podStarboardRpm") {
        const i = n.find((p) => p.id === "S");
        return i && (i.propPivot.rotation.z = -o), !0;
      }
      return d === "heliRotorActive" ? (a.rotation.y = o > 0 ? Math.PI * 0.25 : 0, !0) : !1;
    },
    onTelemetry: (d) => {
      const o = typeof d.dtSec == "number" && Number.isFinite(d.dtSec) ? Math.max(0, d.dtSec) : 0, i = d.advancing !== !1, p = d.podPortDeg ?? d.rudderPortDeg ?? d.rudderDeg, g = d.podStarboardDeg ?? d.rudderStarboardDeg ?? d.rudderDeg;
      for (const $ of n) {
        const L = $.id === "P" ? p : g;
        typeof L == "number" && Number.isFinite(L) && ($.podPivot.rotation.y = y.MathUtils.degToRad(L));
      }
      if (i && o > 0) {
        const $ = typeof d.speedMps == "number" ? d.speedMps / 7.7 * 120 : 0;
        for (const L of n) {
          const v = L.id === "P" ? d.podPortRpm ?? d.propPortRpm ?? d.propRpm ?? $ : d.podStarboardRpm ?? d.propStarboardRpm ?? d.propRpm ?? $;
          L.propPivot.rotation.z += L.spinSign * v * (P / 60) * o;
        }
        d.ambientActive !== !1 && e.forEach((L, v) => {
          L.rotation.y += P * (0.28 + v * 0.08) * o;
        }), d.heliRotorActive === !0 && (a.rotation.y += P * 2.5 * o);
      }
    }
  });
  t?.qualityTier && u.setQualityTier(t.qualityTier);
  const m = () => {
    r.traverse((o) => {
      const i = o;
      i.geometry && i.geometry.dispose();
    }), (/* @__PURE__ */ new Set([...Object.values(c.mats), ...c.extraMaterials])).forEach((o) => {
      const i = o;
      i.map?.dispose(), i.normalMap?.dispose(), i.roughnessMap?.dispose(), i.dispose();
    });
    for (const o of c.extraTextures) o.dispose();
  }, M = {
    metadata: {
      shipId: "xue-long-2",
      title: "雪龙 2 号极地科考破冰船",
      loaM: St.dimensions.loa.value,
      beamM: St.dimensions.moulded_beam.value,
      dwlOffsetM: 0,
      originNote: "+Z Bow, +X Port, +Y Up, DWL Y=0"
    },
    root: r,
    registry: f,
    animator: T,
    rig: u,
    propulsionAnchors: w,
    controls: _,
    controlValues: h,
    setControl: E,
    setExplode: (d) => f.setExplode(d),
    exportGLB: () => Gt(M),
    dispose: m
  };
  return M;
}
export {
  wo as createPureXuelong2Ship
};
