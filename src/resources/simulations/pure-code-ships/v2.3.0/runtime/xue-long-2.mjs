import * as S from "three";
import { a as xo, T as D, p as ho, m as vo, b as bo, k as Bo, o as Vo, F as Mo, g as Ho, E as Uo, f as _o, q as Wo, s as Ko, x as Io, u as No, v as Co, z as Eo, w as Y, y as Do, A as Xo, B as jo, C as Jo, h as Yo, S as Zo, P as Qo, i as ko, e as ot } from "./chunks/teachingInternalsKit-CEq6WikI.mjs";
import { toCreasedNormals as tt } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import "three/examples/jsm/exporters/GLTFExporter.js";
const et = { loa: { value: 122.5 }, moulded_beam: { value: 22.32 } }, nt = { hull: { x: [-61.25, -59, -54, -50, -47, -35, -20, 0, 20, 28, 38, 46, 52, 57, 60, 61.25], half_breadth: [9, 9.4, 10.2, 10.65, 10.9, 11.16, 11.16, 11.16, 11.16, 11.16, 10.9, 9.8, 8.1, 5.35, 2.4, 0.06], bottom: [1.5, 0.2, -2.7, -3.05, -4.6, -7.85, -7.85, -7.85, -7.85, -7.8, -6.5, -4.2, -2.4, 0.1, 4.3, 9.25], deck: [4.55, 4.48, 4.4, 4.39, 4.38, 4.35, 4.35, 4.35, 4.5, 7.35, 7.5, 7.8, 8.15, 8.8, 9.5, 9.6] }, levels: { main: 4.35, D2: 7.85, D3: 11.25, helideck: 13.55 }, funnel: { x: 8.1, z0: 21.15, top: 33.3 }, cranes: [{ id: "FORE", anchor: [49.8, 0, 8.35], boom_length: 22, home_yaw: 180, color: "orange", max_load: "50t at 4-15m; 25t at 4-24m visible plate" }, { id: "AFT", anchor: [-47, -3.5, 4.45], boom_length: 16, home_yaw: 180, color: "orange", max_load: "24t at 5.1-12m; 6t at 5.1-23m visible plate" }, { id: "RESEARCH", anchor: [-44.5, 7.8, 4.45], boom_length: 9, home_yaw: 180, color: "orange", max_load: "UNKNOWN" }], pods: [{ id: "P", anchor: [-55, 5, -2.7], spin_sign: 1 }, { id: "S", anchor: [-55, -5, -2.7], spin_sign: -1 }], boats: [{ id: "P", anchor: [7.8, 10.15, 5] }, { id: "S", anchor: [7.8, -10.15, 5] }], stern_w: { x_fade: [-61.25, -43], transverse_amplitude: 1.05, end_recess: 1.1 }, propeller: { axis_z_local: -3.15, forward_offset: 2.35 } }, st = {
  dimensions: et,
  design: nt
};
function rt(t, c, s, r) {
  t.beginPath();
  for (let f = 0; f < 10; f++) {
    const e = Math.PI * f / 5, n = f % 2 === 0 ? r : r * 0.42, l = c + n * Math.sin(e), u = s - n * Math.cos(e);
    f === 0 ? t.moveTo(l, u) : t.lineTo(l, u);
  }
  t.closePath(), t.fill();
}
function it(t) {
  const r = 33.436734693877554, f = 768 / 21, e = (n, l) => [(n + 61.25) * r, (12 - l) * f];
  return xo(
    4096,
    768,
    (n) => {
      n.fillStyle = "rgb(181,29,44)", n.fillRect(0, 0, 4096, 768);
      let l = 9829241;
      const u = () => (l = l * 1664525 + 1013904223 >>> 0, l / 4294967296), h = Math.round(110 / 1536 * 768), a = Math.round(330 / 8192 * 4096), E = Math.round(160 / 8192 * 4096);
      for (let A = 0; A < 768; A += h) {
        const d = Math.floor(A / h) % 2 * E;
        for (let m = -d; m < 4096; m += a) {
          const R = Math.round((u() - 0.5) * 5);
          n.fillStyle = `rgb(${181 + R},${Math.max(0, 29 + R)},${Math.max(0, 44 + R)})`, n.fillRect(Math.max(0, m), A, a, h);
        }
        n.fillStyle = "rgb(152,27,39)", n.fillRect(0, A, 4096, 1);
      }
      const w = '"Arial","Helvetica Neue",sans-serif', y = '"Times New Roman",Georgia,serif', _ = '"Songti SC","STSong","PingFang SC","Arial Unicode MS",serif', b = (A, d, m, R, v = !1, o = !1, i = "#f0efe1") => {
        const [p, g] = e(d, m), T = Math.max(8, R * f * 0.85), x = r / f;
        n.save(), n.translate(p, g), n.scale((t === "P" ? -1 : 1) * x, 1), n.fillStyle = i, n.textAlign = "center", n.textBaseline = "middle", n.font = `${o ? "700" : "600"} ${T}px ${v ? _ : o ? y : w}`, n.fillText(A, 0, 0), n.restore();
      };
      b("C H I N A R E", 3, 2, 2.35, !1, !0), b("雪 龍 2", 48.4, 5.25, 2.5, !0), b("XUE LONG  2", 48.4, 3.55, 0.93, !1), b("雪龙 2  XUE LONG 2", -48.5, 2.9, 0.57, !0), b("中国上海  SHANGHAI CHINA", -48.5, 2.1, 0.5, !0), b("IMO 9829241", -48.5, 1.4, 0.53, !1);
      for (const A of [-56, 17, 53])
        for (let d = -6; d < 2.95; d += 0.4)
          b(String(Math.floor((d + 7.85) * 10)), A, d, 0.16, !1);
      n.strokeStyle = "rgb(232,231,213)", n.lineWidth = 2;
      for (const A of [-40, -20, 0, 20, 38]) {
        const [d, m] = e(A, 3.4);
        n.beginPath(), n.moveTo(d, m), n.lineTo(d, m + 10), n.stroke();
      }
      n.fillStyle = "rgba(86,48,21,0.14)";
      for (const A of [-53, -36, -29, -5, 16, 32, 54]) {
        const [d, m] = e(A, 3.8);
        for (let R = 0; R < 5; R++) n.fillRect(d + R * 2, m, 2, 16 + u() * 28);
      }
    },
    { clamp: !0 }
  );
}
function ct() {
  const t = '"Songti SC","STSong","PingFang SC","Arial Unicode MS",serif', c = '"Arial","Helvetica Neue",sans-serif';
  return xo(1024, 1024, (s, r, f) => {
    s.fillStyle = "rgb(242,244,239)", s.fillRect(0, 0, r, f), s.strokeStyle = "rgb(163,135,67)", s.lineWidth = 10, s.beginPath(), s.arc(512, 512, 477, 0, D), s.stroke(), s.fillStyle = "rgb(10,70,114)", s.beginPath(), s.arc(512, 512, 339, 0, D), s.fill(), s.strokeStyle = "rgb(242,244,239)", s.lineWidth = 36;
    for (let n = 0; n < 3; n++) {
      s.beginPath();
      for (let l = 185; l <= 840; l += 6) {
        const u = 550 + n * 85 + 31 * Math.sin((l - 180) / 650 * D);
        l === 185 ? s.moveTo(l, u) : s.lineTo(l, u);
      }
      s.stroke();
    }
    s.fillStyle = "rgb(223,174,45)";
    for (const [n, l, u] of [
      [510, 323, 52],
      [390, 406, 31],
      [615, 401, 31],
      [470, 462, 29],
      [579, 480, 29]
    ])
      rt(s, n, l, u);
    const e = (n, l, u, h, a, E) => {
      const w = Array.from(n);
      for (let y = 0; y < w.length; y++) {
        const _ = u + (h - u) * y / Math.max(1, w.length - 1), b = _ * Math.PI / 180, A = 512 + l * Math.cos(b), d = 512 - l * Math.sin(b);
        s.save(), s.translate(A, d), s.rotate((90 - _) * (Math.PI / 180) * -1), s.fillStyle = "rgb(19,31,42)", s.textAlign = "center", s.textBaseline = "middle", s.font = `700 ${a}px ${E ? t : c}`, s.fillText(w[y], 0, 0), s.restore();
      }
    };
    e("国 家 海 洋 局", 415, 135, 45, 62, !0), e("STATE OCEANIC ADMINISTRATION", 418, 210, 330, 38, !1);
  });
}
function at() {
  const s = new Uint8Array(1048576), r = new Uint8Array(1024 * 256 * 4), f = 122.5 / 1024, e = 21 / 256;
  for (let u = 0; u < 256; u++) {
    const h = u * e, a = Math.min(h % 1.6, 1.6 - h % 1.6), E = Math.exp(-((a / 0.025) ** 2)), w = -((a < 0.8 ? 1 : -1) * (2 * a / 0.025 ** 2)) * 1e-3 * E;
    for (let y = 0; y < 1024; y++) {
      const _ = y * f, b = Math.min(_ % 2.4, 2.4 - _ % 2.4), A = Math.exp(-((b / 0.025) ** 2)), d = -((b < 1.2 ? 1 : -1) * (2 * b / 0.025 ** 2)) * 15e-4 * A, m = Math.hypot(-d, w, 1) || 1, R = (u * 1024 + y) * 4;
      s[R] = Math.max(0, Math.min(255, Math.round((-d / m + 1) * 127.5))), s[R + 1] = Math.max(0, Math.min(255, Math.round((w / m + 1) * 127.5))), s[R + 2] = Math.max(0, Math.min(255, Math.round((1 / m + 1) * 127.5))), s[R + 3] = 255;
      const v = Math.max(0, Math.min(1, 0.49 + 0.018 * Math.sin(_ * 0.7) + 0.024 * Math.cos(h * 2.2) + 0.032 * Math.exp(-((b / 0.045) ** 2)))), o = Math.round(v * 255);
      r[R] = o, r[R + 1] = o, r[R + 2] = o, r[R + 3] = 255;
    }
  }
  const n = new S.DataTexture(s, 1024, 256, S.RGBAFormat);
  n.needsUpdate = !0;
  const l = new S.DataTexture(r, 1024, 256, S.RGBAFormat);
  return l.needsUpdate = !0, { normalMap: n, roughnessMap: l };
}
const To = st, eo = To.design, So = eo.hull, Lo = So.x, lt = ho(Lo, So.half_breadth), dt = ho(Lo, So.bottom), ut = ho(Lo, So.deck);
function k(t) {
  return [lt(t), dt(t), ut(t)];
}
function uo(t, c) {
  const [s, r, f] = k(t), e = Math.max(0, Math.min(1, (c - r) / Math.max(1e-6, f - r))), n = Mo((t - 25) / 33), l = Mo((-t - 25) / 30), u = Math.max(n, l), h = 0.62 + 0.38 * Math.sin(Math.min(1, e / 0.32) * (Math.PI / 2)), a = n > l ? 0.08 + 0.92 * Math.sin(e * Math.PI / 2) ** 0.62 : 0.75 + 0.25 * Math.sin(Math.min(1, e / 0.65) * (Math.PI / 2));
  return s * (h * (1 - u) + a * u);
}
function ft(t) {
  const c = eo.stern_w;
  return c ? c.transverse_amplitude * Mo((c.x_fade[1] - t) / (c.x_fade[1] - c.x_fade[0])) : 0;
}
function q(t, c, s) {
  const [, r, f] = k(t), e = Math.max(0, Math.min(1, (s - r) / Math.max(1e-6, f - r))), n = ft(t), l = (1 + Math.cos(Math.PI * c / 5)) / 2, u = eo.stern_w?.end_recess;
  return [t + u * Mo((-t - 54) / 7.25) * l, c, s + n * l * (1 - e) ** 2];
}
function ao(t, c, s = 0.25, r = 4) {
  const f = [];
  for (const [e, n, l] of [
    [t - s, c - s, 0],
    [-t + s, c - s, 90],
    [-t + s, -c + s, 180],
    [t - s, -c + s, 270]
  ])
    for (let u = 0; u <= r; u++) {
      const h = S.MathUtils.degToRad(l + 90 * u / r);
      f.push([e + s * Math.cos(h), n + s * Math.sin(h)]);
    }
  return f;
}
class pt {
  mats = {};
  root;
  componentGroups = /* @__PURE__ */ new Map();
  extraTextures = [];
  extraMaterials = [];
  constructor(c) {
    this.root = new S.Group(), this.root.name = "XUE_LONG_2_ROOT", c.add(this.root);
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
    for (const [l, u, h, a, E] of s)
      this.mats[l] = vo({
        name: `XL2_${l}`,
        linearRgb: u,
        roughness: h,
        metalness: a,
        clearcoat: 0.18,
        clearcoatRoughness: 0.22,
        emissiveIntensity: E,
        backfaceCull: !1
      });
    const { normalMap: r, roughnessMap: f } = at();
    this.extraTextures.push(r, f);
    for (const l of ["S", "P"]) {
      const u = it(l);
      u && this.extraTextures.push(u);
      const h = vo({
        name: `XL2_HULL_${l}`,
        linearRgb: [1, 1, 1],
        roughness: 1,
        metalness: 0.1,
        clearcoat: 0.18,
        clearcoatRoughness: 0.22,
        backfaceCull: !1
      });
      u && (h.map = u), h.normalMap = r, h.roughnessMap = f, this.mats[`hull_${l}`] = h;
    }
    const e = ct();
    e && this.extraTextures.push(e);
    const n = vo({
      name: "XL2_emblem",
      linearRgb: [1, 1, 1],
      roughness: 0.42,
      metalness: 0,
      clearcoat: 0.18,
      backfaceCull: !1
    });
    e && (n.map = e), this.mats.emblem = n;
  }
  group(c) {
    let s = this.componentGroups.get(c);
    return s || (s = new S.Group(), s.name = `Component.${c}`, this.root.add(s), this.componentGroups.set(c, s)), s;
  }
  empty(c, s = [0, 0, 0], r = "hull", f) {
    const e = new S.Group();
    return e.name = `XL2_${c}`, e.position.set(s[0], s[1], s[2]), (f ?? this.group(r)).add(e), e;
  }
  mesh(c, s, r, f, e = "hull", n, l = !1, u, h) {
    const a = Array.isArray(f) ? f : [f], E = l ? r.map((b) => b.length === 4) : !1, w = bo(s, r, {
      smooth: E,
      matIndices: h,
      uvs: u,
      surfaceTileM: [6, 6]
    }), y = a.map((b) => this.mats[b] ?? this.mats.white), _ = new S.Mesh(w, y.length === 1 ? y[0] : y);
    return _.name = `XL2_${c}`, _.castShadow = !0, _.receiveShadow = !0, (n ?? this.group(e)).add(_), _;
  }
  box(c, s, r, f, e = "hull", n, l = 0.03) {
    const u = new M(this, c, f, e, n);
    if (l > 0) {
      const h = Bo(s, r, Math.min(l, Math.min(...r) * 0.25));
      u.add(h.verts, h.faces);
    } else
      u.box(s, r);
    return u.finish();
  }
  cylinder(c, s, r, f, e, n = "hull", l) {
    const u = new M(this, c, e, n, l);
    return u.rod([s[0], s[1], s[2] - f / 2], [s[0], s[1], s[2] + f / 2], r, void 0, 32), u.finish(!0);
  }
  slab(c, s, r, f, e, n, l, u, h = "hull", a = 0.25, E) {
    const w = ao((r - s) / 2, (e - f) / 2, a, 5), y = new M(this, c, u, h, E);
    return y.loft([
      w.map(([_, b]) => [_ + (s + r) / 2, b + (f + e) / 2, n]),
      w.map(([_, b]) => [_ + (s + r) / 2, b + (f + e) / 2, n + l])
    ]), y.finish();
  }
  plate(c, s, r, f, e = "hull", n) {
    const l = new S.Vector3(...s[0]), u = new S.Vector3(...s[1]), h = new S.Vector3(...s[2]), a = new S.Vector3().crossVectors(u.clone().sub(l), h.clone().sub(l)).normalize().multiplyScalar(r), E = new M(this, c, f, e, n);
    return E.loft([s, s.map((w) => [w[0] + a.x, w[1] + a.y, w[2] + a.z])]), E.finish();
  }
  textDecal(c, s, r, f, e, n, l, u, h = !1) {
    const a = Math.max(f * 1.5, s.length * f * (h ? 1.05 : 0.62) + f * 0.35), E = f * 1.35, w = 192, y = Math.min(2048, Math.max(192, Math.round(w * a / E))), _ = '"Songti SC","STSong","PingFang SC","Arial Unicode MS",sans-serif', b = '"Arial","Helvetica Neue",sans-serif', A = xo(y, w, (g, T, x) => {
      g.clearRect(0, 0, T, x), g.fillStyle = e, g.textAlign = "center", g.textBaseline = "middle", g.font = `700 ${Math.round(f / E * x * 0.88)}px ${h ? _ : b}`, g.fillText(s, T / 2, x / 2, T * 0.94);
    });
    A && this.extraTextures.push(A);
    const d = new S.MeshStandardMaterial({
      name: `XL2_${c}.mat`,
      color: 16777215,
      transparent: !0,
      alphaTest: 0.2,
      roughness: 0.45,
      polygonOffset: !0,
      polygonOffsetFactor: -2,
      side: S.DoubleSide,
      ...A ? { map: A } : { opacity: 0 }
    });
    this.extraMaterials.push(d);
    const m = new S.Mesh(new S.PlaneGeometry(a, E), d);
    m.name = `XL2_${c}`, m.position.set(r[0], r[1], r[2]);
    const R = new S.Vector3(...n).normalize(), v = Math.abs(R.z) < 0.9 ? new S.Vector3(0, 0, 1) : new S.Vector3(0, 1, 0), o = new S.Vector3().crossVectors(v, R).normalize(), i = new S.Vector3().crossVectors(R, o).normalize(), p = new S.Matrix4().makeBasis(o, i, R);
    return m.quaternion.setFromRotationMatrix(p), (u ?? this.group(l)).add(m), m;
  }
}
class M {
  constructor(c, s, r, f = "hull", e) {
    this.kit = c, this.name = s, this.mat = r, this.owner = f, this.parent = e;
  }
  v = [];
  f = [];
  add(c, s, r = !1) {
    const f = r ? s : Vo(c, s), e = this.v.length;
    for (const n of c) this.v.push([n[0], n[1], n[2]]);
    for (const n of f) this.f.push(n.map((l) => e + l));
  }
  box(c, s) {
    const [r, f, e] = c, n = s[0] / 2, l = s[1] / 2, u = s[2] / 2, h = [];
    for (const a of [-1, 1])
      for (const [E, w] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) h.push([r + E * n, f + w * l, e + a * u]);
    this.add(h, [[3, 2, 1, 0], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]], !0);
  }
  loft(c, s = !0) {
    if (c.length < 2) return;
    const r = c[0].length, f = c.flat(), e = [];
    for (let n = 0; n < c.length - 1; n++)
      for (let l = 0; l < r; l++)
        e.push([n * r + l, n * r + (l + 1) % r, (n + 1) * r + (l + 1) % r, (n + 1) * r + l]);
    s && (e.push(Array.from({ length: r }, (n, l) => r - 1 - l)), e.push(Array.from({ length: r }, (n, l) => (c.length - 1) * r + l))), this.add(f, e);
  }
  rod(c, s, r, f, e = 12) {
    const n = new S.Vector3(...c), l = new S.Vector3(...s);
    if (n.distanceToSquared(l) < 1e-12) return;
    const u = l.clone().sub(n).normalize(), h = Math.abs(u.z) < 0.9 ? new S.Vector3(0, 0, 1) : new S.Vector3(1, 0, 0), a = new S.Vector3().crossVectors(u, h).normalize(), E = new S.Vector3().crossVectors(u, a), w = f ?? r, y = (_, b) => Array.from({ length: e }, (A, d) => {
      const m = D * d / e, R = _.clone().addScaledVector(a, b * Math.cos(m)).addScaledVector(E, b * Math.sin(m));
      return [R.x, R.y, R.z];
    });
    this.loft([y(n, r), y(l, w)]);
  }
  pipe(c, s, r = 10) {
    const f = [];
    let e = null, n = new S.Vector3(0, 1, 0);
    for (let l = 0; l < c.length; l++) {
      const u = new S.Vector3(...c[Math.max(0, l - 1)]), a = new S.Vector3(...c[Math.min(c.length - 1, l + 1)]).sub(u).normalize();
      if (e) {
        const y = new S.Quaternion().setFromUnitVectors(e, a);
        n = n.clone().applyQuaternion(y), n.addScaledVector(a, -n.dot(a)).normalize();
      } else {
        const y = Math.abs(a.z) < 0.9 ? new S.Vector3(0, 0, 1) : new S.Vector3(1, 0, 0);
        n = new S.Vector3().crossVectors(a, y).normalize();
      }
      const E = new S.Vector3().crossVectors(a, n);
      e = a;
      const w = new S.Vector3(...c[l]);
      f.push(
        Array.from({ length: r }, (y, _) => {
          const b = D * _ / r, A = w.clone().addScaledVector(n, s * Math.cos(b)).addScaledVector(E, s * Math.sin(b));
          return [A.x, A.y, A.z];
        })
      );
    }
    this.loft(f);
  }
  torus(c, s, r, f = "Z", e = 40, n = 8) {
    const l = [];
    for (let h = 0; h < e; h++) {
      const a = D * h / e;
      for (let E = 0; E < n; E++) {
        const w = D * E / n;
        let y = [(s + r * Math.cos(w)) * Math.cos(a), (s + r * Math.cos(w)) * Math.sin(a), r * Math.sin(w)];
        f === "X" ? y = [y[2], y[0], y[1]] : f === "Y" && (y = [y[0], y[2], y[1]]), l.push([c[0] + y[0], c[1] + y[1], c[2] + y[2]]);
      }
    }
    const u = [];
    for (let h = 0; h < e; h++)
      for (let a = 0; a < n; a++)
        u.push([h * n + a, h * n + (a + 1) % n, (h + 1) % e * n + (a + 1) % n, (h + 1) % e * n + a]);
    this.add(l, u);
  }
  sphere(c, s, r = 32, f = 16) {
    const e = [[c[0], c[1], c[2] + s[2]]];
    for (let u = 1; u < f; u++) {
      const h = Math.PI * u / f;
      for (let a = 0; a < r; a++) {
        const E = D * a / r;
        e.push([c[0] + s[0] * Math.sin(h) * Math.cos(E), c[1] + s[1] * Math.sin(h) * Math.sin(E), c[2] + s[2] * Math.cos(h)]);
      }
    }
    const n = e.length;
    e.push([c[0], c[1], c[2] - s[2]]);
    const l = [];
    for (let u = 0; u < r; u++) l.push([0, 1 + u, 1 + (u + 1) % r]);
    for (let u = 0; u < f - 2; u++)
      for (let h = 0; h < r; h++)
        l.push([1 + u * r + h, 1 + (u + 1) * r + h, 1 + (u + 1) * r + (h + 1) % r, 1 + u * r + (h + 1) % r]);
    for (let u = 0; u < r; u++) l.push([n, 1 + (f - 2) * r + (u + 1) % r, 1 + (f - 2) * r + u]);
    this.add(e, l);
  }
  rail(c, s = 1.05, r = 1.7) {
    for (let e = 0; e < c.length - 1; e++) {
      const n = new S.Vector3(...c[e]), l = new S.Vector3(...c[e + 1]), u = Math.max(1, Math.ceil(l.distanceTo(n) / r));
      for (let h = 0; h < u; h++) {
        const a = n.clone().lerp(l, h / u);
        this.rod([a.x, a.y, a.z], [a.x, a.y, a.z + s], 0.035, void 0, 6);
      }
      for (const h of [0.42, 0.76, s])
        this.rod([n.x, n.y, n.z + h], [l.x, l.y, l.z + h], h < s ? 0.027 : 0.04, void 0, 6);
    }
    const f = c[c.length - 1];
    this.rod(f, [f[0], f[1], f[2] + s], 0.035, void 0, 6);
  }
  finish(c = !1) {
    return this.v.length ? this.kit.mesh(this.name, this.v, this.f, this.mat, this.owner, this.parent, c) : null;
  }
}
function ht(t) {
  const s = Math.ceil(175), r = [.../* @__PURE__ */ new Set([...eo.hull.x, ...Array.from({ length: s + 1 }, (O, $) => -61.25 + 122.5 * $ / s)])].sort((O, $) => O - $), f = [0, 0.02, 0.06, 0.12, 0.19, 0.26, 0.32, 0.42, 0.55, 0.7, 0.85, 1], e = new M(t, "HULL", "red", "hull"), n = [];
  for (const O of r) {
    const [$, C, I] = k(O), H = uo(O, C), J = Math.min(5, H * 0.8), X = [H, J, 0, -J, -H], U = [];
    for (let z = 0; z < X.length - 1; z++) {
      const to = X[z], po = X[z + 1];
      for (let lo = 0; lo < 6; lo++) U.push([O, to + (po - to) * lo / 6, C]);
    }
    const B = Math.min(5, $ * 0.8), Q = [-$, -B, 0, B, $], j = [];
    for (let z = 0; z < Q.length - 1; z++) {
      const to = Q[z], po = Q[z + 1];
      for (let lo = 0; lo < 6; lo++) j.push([O, to + (po - to) * lo / 6, I]);
    }
    const ro = [];
    for (let z = f.length - 1; z >= 0; z--) {
      const to = C + (I - C) * f[z];
      ro.push(q(O, uo(O, to), to));
    }
    for (let z = 1; z < U.length; z++) ro.push(q(...U[z]));
    for (let z = 0; z < f.length; z++) {
      const to = C + (I - C) * f[z];
      ro.push(q(O, -uo(O, to), to));
    }
    for (let z = 1; z < j.length; z++) ro.push(q(...j[z]));
    n.push(ro);
  }
  e.loft(n, !1);
  const l = r[0], [, u, h] = k(l), a = /* @__PURE__ */ new Map(), E = n[0].length;
  for (let O = 0; O < E; O++) {
    const $ = e.v[O];
    a.set(`${Math.round($[0] * 1e6)},${Math.round($[1] * 1e6)},${Math.round($[2] * 1e6)}`, O);
  }
  const w = [];
  for (const O of f) {
    const $ = u + (h - u) * O, C = uo(l, $), I = Math.min(5, C * 0.8), H = [C, I, 0, -I, -C], J = [];
    for (let U = 0; U < H.length - 1; U++) {
      const B = H[U], Q = H[U + 1];
      for (let j = 0; j < 6; j++) J.push(B + (Q - B) * j / 6);
    }
    J.push(-C);
    const X = [];
    for (const U of J) {
      const B = q(l, U, $), Q = `${Math.round(B[0] * 1e6)},${Math.round(B[1] * 1e6)},${Math.round(B[2] * 1e6)}`;
      let j = a.get(Q);
      j === void 0 && (j = e.v.length, e.v.push(B), a.set(Q, j)), X.push(j);
    }
    w.push(X);
  }
  for (let O = 0; O < w.length - 1; O++) {
    const $ = w[O], C = w[O + 1];
    for (let I = 0; I < $.length - 1; I++) e.f.push([$[I], $[I + 1], C[I + 1], C[I]]);
  }
  e.f.push(Array.from({ length: E }, (O, $) => (n.length - 1) * E + $));
  const y = Vo(e.v, e.f);
  let _ = bo(e.v, y, { smooth: !0 });
  for (let O = 0; O < 2; O++) {
    const $ = O === 0 ? 36.7 : 42, C = O === 0 ? -4 : -3.35, I = new M(t, `TUNNEL_TOOL_${O}`, "dark", "hull");
    I.rod([$, -16, C], [$, 16, C], 1.04, void 0, 40);
    const H = bo(I.v, I.f, { smooth: !0 }), J = Ho(_, H, "subtract");
    _.dispose(), H.dispose(), _ = J;
    for (const X of [-1, 1]) {
      const U = new M(t, `TUNNEL_GRILLE_${O}_${X}`, "steel", "hull");
      for (const B of [-0.75, -0.45, -0.15, 0.15, 0.45, 0.75]) {
        const Q = Math.sqrt(1.0816000000000001 - B * B), j = $ - Q, ro = Array.from({ length: 13 }, (z, to) => {
          const po = j + 2 * Q * to / 12;
          return [po, X * (uo(po, C + B) + 0.025), C + B];
        });
        U.pipe(ro, 0.045, 6);
      }
      U.finish(!0);
    }
  }
  const b = Uo(_, -0.7);
  _.dispose();
  const A = b.getAttribute("position"), d = A.count / 3, m = [[], [], [], []], R = [[], [], [], []], v = new S.Vector3(), o = new S.Vector3(), i = new S.Vector3(), p = new S.Vector3(), g = new S.Vector3(), T = new S.Vector3();
  for (let O = 0; O < d; O++) {
    v.fromBufferAttribute(A, O * 3), o.fromBufferAttribute(A, O * 3 + 1), i.fromBufferAttribute(A, O * 3 + 2), g.subVectors(o, v), T.subVectors(i, v), p.crossVectors(g, T).normalize();
    const $ = (v.z + o.z + i.z) / 3, C = (v.y + o.y + i.y) / 3;
    let I = 0;
    $ < -0.7 ? I = 2 : p.z > 0.8 && $ > 3 ? I = 3 : I = C > 0 ? 1 : 0;
    for (const H of [v, o, i])
      m[I].push(H.x, H.y, H.z), R[I].push((H.x + 61.25) / 122.5, (H.z + 9) / 21);
  }
  b.dispose();
  const x = (O, $) => {
    const C = new S.BufferGeometry();
    return C.setAttribute("position", new S.Float32BufferAttribute(O, 3)), C.setAttribute("uv", new S.Float32BufferAttribute($, 2)), C;
  }, L = [...m[0], ...m[1], ...m[2]], V = [...R[0], ...R[1], ...R[2]], F = x(L, V), P = tt(F, Math.PI * 0.99);
  F.dispose();
  const N = x(m[3], R[3]);
  N.computeVertexNormals();
  const G = P.getAttribute("position"), W = P.getAttribute("normal"), oo = P.getAttribute("uv"), K = N.getAttribute("position"), no = N.getAttribute("normal"), Z = N.getAttribute("uv"), so = new S.BufferGeometry(), go = new Float32Array((G.count + K.count) * 3), mo = new Float32Array((G.count + K.count) * 3), fo = new Float32Array((G.count + K.count) * 2);
  go.set(G.array, 0), go.set(K.array, G.count * 3), mo.set(W.array, 0), mo.set(no.array, W.count * 3), fo.set(oo.array, 0), fo.set(Z.array, oo.count * 2), so.setAttribute("position", new S.BufferAttribute(go, 3)), so.setAttribute("normal", new S.BufferAttribute(mo, 3)), so.setAttribute("uv", new S.BufferAttribute(fo, 2));
  const io = m[0].length / 3, yo = m[1].length / 3, $o = m[2].length / 3, zo = K.count;
  so.addGroup(0, io, 0), so.addGroup(io, yo, 1), so.addGroup(io + yo, $o, 2), so.addGroup(io + yo + $o, zo, 3), P.dispose(), N.dispose(), so.computeBoundingSphere();
  const Ao = new S.Mesh(so, [t.mats.hull_S, t.mats.hull_P, t.mats.underbody, t.mats.deck]);
  Ao.name = "XL2_HULL", Ao.castShadow = !0, Ao.receiveShadow = !0, t.group("hull").add(Ao);
  const Oo = new M(t, "HULL_RUBBING_STRIP", "red_dark", "hull");
  for (const O of [-1, 1]) {
    const $ = [];
    for (let C = -55; C <= 40; C++) $.push([C, O * (uo(C, 3.3) + 0.055), 3.3]);
    Oo.pipe($, 0.105, 8);
  }
  Oo.finish(!0);
  for (const [O, $, C] of [["AFT", -61.25, -30.8], ["FORE", 28, 61.25]]) {
    for (const I of [-1, 1]) {
      const H = new M(t, `BULWARK_${O}${I}`, "red", "hull"), J = Math.ceil((C - $) / 0.7);
      for (let X = 0; X < J; X++) {
        const U = $ + (C - $) * X / J, B = $ + (C - $) * (X + 1) / J, [Q, , j] = k(U), [ro, , z] = k(B);
        H.loft([
          [q(U, I * Q, j), q(U, I * (Q - 0.16), j), q(U, I * (Q - 0.16), j + 1.12), q(U, I * Q, j + 1.12)],
          [q(B, I * ro, z), q(B, I * (ro - 0.16), z), q(B, I * (ro - 0.16), z + 1.12), q(B, I * ro, z + 1.12)]
        ]);
      }
      H.finish();
    }
    if (O === "AFT") {
      const [I, , H] = k($), J = new M(t, "AFT_TRANSOM_BULWARK", "red", "hull");
      for (let X = 0; X < 48; X++) {
        const U = -I + 2 * I * X / 48, B = -I + 2 * I * (X + 1) / 48;
        J.loft([
          [q($, U, H), q($ + 0.16, U, H), q($ + 0.16, U, H + 1.1), q($, U, H + 1.1)],
          [q($, B, H), q($ + 0.16, B, H), q($ + 0.16, B, H + 1.1), q($, B, H + 1.1)]
        ]);
      }
      J.finish();
    }
  }
  const Po = new M(t, "BOX_KEEL", "underbody", "hull");
  Po.loft([
    [[-30, -1, -7.84], [-30, 1, -7.84], [-30, 1, -8.35], [-30, -1, -8.35]],
    [[16, -1, -7.84], [16, 1, -7.84], [16, 1, -8.35], [16, -1, -8.35]],
    [[21, -0.18, -7.2], [21, 0.18, -7.2], [21, 0.18, -7.7], [21, -0.18, -7.7]]
  ]), Po.finish();
  for (const O of [-1, 1]) {
    const $ = new M(t, `ICE_SKEG_${O}`, "underbody", "hull"), C = O * 5;
    $.loft(
      [
        [-58.6, 0.2, 0, -1.25],
        [-56.8, 1.2, -0.6, -2.72],
        [-53.7, 1.18, -1.8, -2.72],
        [-51.8, 0.35, -2.6, -3.25]
      ].map(([I, H, J, X]) => [
        [I, C - H, J],
        [I, C + H, J],
        [I, C + H * 0.8, X],
        [I, C - H * 0.8, X]
      ])
    ), $.finish();
  }
  return Ao;
}
function co(t, c, s, r, f, e = 0.52, n = 0.82, l, u = "superstructure") {
  const h = r > 0 ? 1 : -1, a = new S.Vector3(...l ?? [0, h, 0]).normalize(), E = Math.abs(a.x) < 0.8 ? new S.Vector3(1, 0, 0) : new S.Vector3(0, 1, 0), w = Math.abs(a.x) > 0.8 ? new S.Vector3().crossVectors(a, E).normalize() : new S.Vector3(0, 0, 1), y = Math.abs(a.x) > 0.8 ? E : new S.Vector3().crossVectors(w, a).normalize(), _ = Math.min(0.16, e * 0.2, n * 0.2);
  for (const [b, A, d, m, R] of [
    ["FRAME", e + 0.12, n + 0.12, 0.03, "white"],
    ["GASKET", e + 0.055, n + 0.055, 0.057, "dark"],
    ["GLASS", e, n, 0.072, "glass"]
  ]) {
    const v = ao(A / 2, d / 2, _, 4), o = new M(t, `${c}_${b}`, R, u), i = new S.Vector3(s, r, f);
    o.loft(
      [m, m + 0.025].map(
        (p) => v.map(([g, T]) => {
          const x = i.clone().addScaledVector(y, g).addScaledVector(w, T).addScaledVector(a, p);
          return [x.x, x.y, x.z];
        })
      )
    ), o.finish();
  }
}
function _t(t, c, s, r, f, e, n = 0.88, l = 2.05, u = "superstructure") {
  t.box(`${c}_SEAL`, [s, r, f + l / 2], [n + 0.12, 0.065, l + 0.1], "dark", u, void 0, 0.09), t.box(`${c}_LEAF`, [s, r + e * 0.05, f + l / 2], [n, 0.08, l], "white", u, void 0, 0.07);
  const h = new M(t, `${c}_FITTINGS`, "steel", u);
  for (const a of [0.36, 1, 1.7]) h.rod([s - n * 0.51, r + e * 0.12, f + a], [s - n * 0.51, r + e * 0.12, f + a + 0.16], 0.045, void 0, 8);
  h.rod([s + n * 0.23, r + e * 0.17, f + 0.9], [s + n * 0.42, r + e * 0.17, f + 0.9], 0.027, void 0, 6), h.finish(), co(t, `${c}_LIGHT`, s, r + e * 0.11, f + 1.5, 0.28, 0.38, void 0, u);
}
function Go(t, c, s, r, f = 1.05, e = "superstructure") {
  const n = new S.Vector3(...s), l = new S.Vector3(...r), u = l.clone().sub(n), h = Math.max(3, Math.ceil(Math.abs(u.z) / 0.2)), a = new S.Vector3(-u.y, u.x, 0).normalize().multiplyScalar(f / 2), E = new M(t, `${c}_TREADS`, "deck", e), w = new M(t, `${c}_STRINGERS`, "white", e), y = new M(t, `${c}_RAILS`, "white", e);
  for (let _ = 0; _ < h; _++) {
    const b = n.clone().lerp(l, (_ + 0.5) / h), A = Math.abs(u.x / h) + 0.025, d = Math.abs(u.y / h) + 0.025;
    E.box(
      [b.x, b.y, b.z],
      [Math.abs(u.y) > Math.abs(u.x) ? Math.max(f, A) : A, Math.abs(u.x) > Math.abs(u.y) ? Math.max(f, d) : d, 0.07]
    );
  }
  for (const _ of [-1, 1]) {
    const b = n.clone().addScaledVector(a, _), A = l.clone().addScaledVector(a, _);
    w.rod([b.x, b.y, b.z], [A.x, A.y, A.z], 0.07, void 0, 6), y.rail([[b.x, b.y, b.z], [A.x, A.y, A.z]], 1, 1.5);
  }
  E.finish(), w.finish(), y.finish();
}
function Ro(t, c, s, r, f, e = 0, n = 0, l = 0, u = 0.9) {
  const h = ao((c - t) / 2, s, u, 3), a = ao((c - t - e - n) / 2, s - l, u, 3), E = { v: [], f: [] }, w = h.length, y = (t + c) / 2, _ = (t + c + n - e) / 2;
  for (const [b, A] of h) E.v.push([b + y, A, r]);
  for (const [b, A] of a) E.v.push([b + _, A, f]);
  for (let b = 0; b < w; b++) E.f.push([b, (b + 1) % w, w + (b + 1) % w, w + b]);
  return E.f.push(Array.from({ length: w }, (b, A) => w - 1 - A)), E.f.push(Array.from({ length: w }, (b, A) => w + A)), bo(E.v, E.f, { smooth: !1, surfaceTileM: [6, 6] });
}
function Fo(t, c, s, r, f, e) {
  const n = ao((r - s) / 2, e, 0.9, 2), l = (s + r) / 2;
  t.slab(`${c}_BALCONY`, s - 1, r + 1, -e - 1, e + 1, f - 0.2, 0.22, "white", "superstructure", 0.9), t.slab(`${c}_FLOOR`, s, r, -e, e, f, 0.11, "deck", "superstructure", 0.8);
  const u = n.map(([A, d]) => [l + A * 0.92, d * 0.94, f + 0.42]), h = n.map(([A, d]) => [l + A * 1.035, d * 1.025, f + 2.67]), a = new M(t, `${c}_LOWER_APRON`, "white", "superstructure");
  a.loft([u.map(([A, d]) => [A, d, f]), u]), a.finish();
  const E = new M(t, `${c}_MULLIONS`, "white", "superstructure"), w = new M(t, `${c}_WIPERS`, "dark", "superstructure");
  for (let A = 0; A < n.length; A++) {
    const d = (A + 1) % n.length, m = new S.Vector3(...u[A]), R = new S.Vector3(...u[d]), v = new S.Vector3(...h[A]), o = new S.Vector3(...h[d]), i = m.distanceTo(R), p = Math.max(1, Math.round(i / 1.35));
    for (let g = 0; g < p; g++) {
      const T = (g + 0.06) / p, x = (g + 0.94) / p, L = m.clone().lerp(R, T), V = m.clone().lerp(R, x), F = v.clone().lerp(o, x), P = v.clone().lerp(o, T);
      t.plate(`${c}_PANE_${A}_${g}`, [[L.x, L.y, L.z], [V.x, V.y, V.z], [F.x, F.y, F.z], [P.x, P.y, P.z]], 0.025, "glass", "superstructure");
      const N = m.clone().lerp(R, g / p), G = v.clone().lerp(o, g / p);
      E.rod([N.x, N.y, N.z], [G.x, G.y, G.z], 0.085, void 0, 6);
      const W = v.clone().lerp(o, (g + 0.5) / p), oo = m.clone().lerp(R, (g + 0.5) / p), K = W.clone().sub(new S.Vector3(l, 0, W.z)).normalize().multiplyScalar(0.09), no = W.clone().add(K), Z = W.clone().lerp(oo, 0.58).add(K);
      w.rod([no.x, no.y, no.z], [Z.x, Z.y, Z.z], 0.027, void 0, 6), E.rod([W.x - 0.25, W.y, W.z], [W.x + 0.25, W.y, W.z], 0.065, void 0, 8);
    }
    E.rod([m.x, m.y, m.z], [R.x, R.y, R.z], 0.095, void 0, 8), E.rod([v.x, v.y, v.z], [o.x, o.y, o.z], 0.095, void 0, 8);
  }
  E.finish(), w.finish(), t.slab(`${c}_ROOF`, s - 0.45, r + 0.45, -e - 0.3, e + 0.3, f + 2.7, 0.22, "red", "superstructure", 0.9), t.slab(`${c}_ROOF_WALK`, s - 0.1, r + 0.1, -e + 0.05, e - 0.05, f + 2.93, 0.035, "deck", "superstructure", 0.7);
  const y = new M(t, `${c}_ROOF_RAILS`, "white", "superstructure");
  y.rail(
    [
      [s + 0.2, -e + 0.25, f + 2.98],
      [r - 0.2, -e + 0.25, f + 2.98],
      [r - 0.2, e - 0.25, f + 2.98],
      [s + 0.2, e - 0.25, f + 2.98],
      [s + 0.2, -e + 0.25, f + 2.98]
    ],
    0.97
  ), y.finish();
  for (let A = 0; A < 3; A++) {
    const d = [-2.8, 0, 2.8][A];
    t.box(`${c}_ROOF_HVAC_${A}`, [l - 0.8, d, f + 3.18], [1.15, 0.86, 0.4], "white", "superstructure", void 0, 0.045);
    const m = new M(t, `${c}_ROOF_FAN_${A}`, "dark", "superstructure");
    m.rod([l - 0.8, d, f + 3.37], [l - 0.8, d, f + 3.4], 0.27, void 0, 24), m.finish(!0);
  }
  const _ = new M(t, `${c}_BALCONY_RAILS`, "white", "superstructure");
  _.rail([...n.map(([A, d]) => [l + A * 1.08, d * 1.09, f + 0.03]), [l + n[0][0] * 1.08, n[0][1] * 1.09, f + 0.03]]), _.finish();
  const b = new M(t, `${c}_WING_BRACKETS`, "white", "superstructure");
  for (const A of [-1, 1])
    for (const d of [s + 1, r - 1]) b.rod([d, A * (e - 2), f - 1.9], [d, A * (e + 0.75), f - 0.2], 0.115, void 0, 6);
  b.finish();
}
function mt(t, c) {
  const s = eo.funnel, r = s.x, f = c * 6.3, e = s.z0, n = s.top, l = new M(t, `FUNNEL_${c}`, "white", "superstructure"), u = ao(3.3, 2.05, 0.8, 5), h = [
    [e, 0, 1],
    [e + 7, 0, 1],
    [n - 1, -1.1, 1.13],
    [n, -1.5, 1.2]
  ].map(([A, d, m]) => u.map(([R, v]) => [r + R + d, f + v * m, A]));
  l.loft(h), l.finish(!0), t.slab(`FUNNEL_SOOT_${c}`, r - 4.6, r + 1.4, f - 2.35, f + 2.35, n + 0.012, 0.08, "dark", "superstructure", 0.6), [-2.3, 0, 2.15].forEach((A, d) => {
    const m = new S.Vector3(r + A - 1.1, f, n - 0.5), R = new S.Vector3(r + A - 2, f, n + 1.8), v = R.clone().sub(m).normalize(), o = new S.Vector3().crossVectors(v, new S.Vector3(0, 1, 0)).normalize(), i = new S.Vector3().crossVectors(v, o), p = d === 0 ? 0.48 : 0.64, g = 40, T = (F, P, N, G, W, oo) => {
      const K = new M(t, F, oo, "superstructure"), no = [
        [P, G],
        [N, G],
        [N, W],
        [P, W]
      ].map(
        ([Z, so]) => Array.from({ length: g }, (go, mo) => {
          const fo = D * mo / g, io = Z.clone().addScaledVector(o, so * Math.cos(fo)).addScaledVector(i, so * Math.sin(fo));
          return [io.x, io.y, io.z];
        })
      );
      K.loft(no, !1);
      for (let Z = 0; Z < g; Z++) K.f.push([3 * g + Z, 3 * g + (Z + 1) % g, (Z + 1) % g, Z]);
      K.finish(!0);
    };
    T(`EXHAUST_${c}_${d}`, m, R, p, p - 0.06, "steel"), T(`EXHAUST_BLACK_${c}_${d}`, R.clone().addScaledVector(v, -0.9), R.clone().addScaledVector(v, 3e-3), p + 8e-3, p - 0.065, "dark");
    const x = new M(t, `EXHAUST_INTERIOR_${c}_${d}`, "dark", "superstructure"), L = R.clone().addScaledVector(v, -1.1), V = R.clone().addScaledVector(v, -1.08);
    x.rod([L.x, L.y, L.z], [V.x, V.y, V.z], p - 0.07, void 0, g), x.finish();
  });
  const E = 27.2, w = 2.07, y = f + c * 2.063, _ = [[r - w, y, E - w], [r + w, y, E - w], [r + w, y, E + w], [r - w, y, E + w]], b = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([A, d]) => [c > 0 ? 1 - A : A, d]);
  t.mesh(`FUNNEL_EMBLEM_${c}`, _, [[0, 1, 2, 3]], "emblem", "superstructure", void 0, !1, [b]);
}
function At(t) {
  const c = eo.levels, s = c.main, r = Ro(-30.5, 27.4, 8.85, s, c.D3, 0.2, 0, 0, 0.65), f = new S.Mesh(r, t.mats.white);
  f.name = "XL2_LOWER_CORE", f.castShadow = !0, f.receiveShadow = !0, t.group("superstructure").add(f), t.slab("D2_PERIMETER", -30.7, 27.5, -11.1, 11.1, c.D2 - 0.22, 0.22, "deck", "superstructure"), t.slab("D3_PERIMETER", -30.7, 27.5, -11.1, 11.1, c.D3 - 0.24, 0.24, "white", "superstructure");
  for (const _ of [-1, 1]) {
    const b = _ * 11.02;
    (_ === -1 ? [[-30.5, 1.5], [14, 27.4]] : [[-2, 1.5], [14, 27.4]]).forEach(([d, m], R) => t.box(`LOWER_SIDE_${_}_${R}`, [(d + m) / 2, b, (s + c.D3) / 2], [m - d, 0.25, c.D3 - s], "white", "superstructure", void 0, 0.09));
    for (const d of [1.65, 14]) t.box(`BOAT_COLUMN_${_}_${d}`, [d, b, (s + c.D3) / 2], [0.48, 0.28, c.D3 - s], "white", "superstructure", void 0, 0.12);
    if (t.box(`BOAT_LINTEL_${_}`, [7.8, b, 10.75], [12.2, 0.25, 1], "white", "superstructure", void 0, 0.12), _ === 1) {
      for (const m of [-30.5, -25, -19.5, -14, -8.5, -3]) t.box(`PORT_WALK_COLUMN_${m}`, [m, b, 6.2], [0.45, 0.26, 3.7], "white", "superstructure", void 0, 0.08);
      t.box("PORT_WALK_SILL", [-16.7, b, 4.85], [27.6, 0.24, 0.98], "white", "superstructure", void 0, 0.04), t.box("PORT_WALK_HEADER", [-16.7, b, 9.95], [27.6, 0.24, 2.6], "white", "superstructure", void 0, 0.05);
      const d = new M(t, "PORT_WORK_RAILS", "white", "superstructure");
      d.rail([[-30.3, 11.05, 5.35], [-2.5, 11.05, 5.35]], 0.85), d.finish();
    }
    for (const d of [5.8, 9.2])
      [16, 20.3, 24.4].forEach((m, R) => {
        d - 0.45 > k(m)[2] && co(t, `LOWER_WIN_${_}_${d}_${R}`, m, b + _ * 0.14, d);
      });
    [-27, -21, -15, -9, -3].forEach((d, m) => co(t, `HANGAR_SIDE_WINDOW_${_}_${m}`, d, b + _ * 0.14, 12.1, 0.5, 0.73)), _ === -1 && [-27, -20, -13, -6].forEach((d, m) => co(t, `LOWER_PORT_${m}`, d, b - 0.14, 6.05, 0.35, 0.35));
  }
  [[11.25, 14.55], [14.55, 17.85], [17.85, 21.15]].forEach(([_, b], A) => {
    const d = 27.1 - (_ - 11.25) * 0.14;
    let m = Ro(-9.5, d, 10.92 - (_ - 11.25) * 0.1, _, b, 0.46, 0, 0.33, 0.7);
    if (b > 13.6)
      for (const v of [-1, 1]) {
        const o = new M(t, "GALLERY_TOOL", "white", "superstructure");
        o.box([-4, v * 10.25, 17.55], [11.6, 3.2, 8]);
        const i = bo(o.v, o.f, { smooth: !1 }), p = Ho(m, i, "subtract");
        m.dispose(), i.dispose(), m = p;
      }
    const R = new S.Mesh(m, t.mats.white);
    R.name = `XL2_UPPER_LEVEL_${A}`, R.castShadow = !0, R.receiveShadow = !0, t.group("superstructure").add(R);
    for (const v of [-1, 1]) {
      const o = v * (10.92 - (_ - 11.25) * 0.1 - 0.17);
      [-7.7, -3.5, 2.8, 7.5, 12.5, 17.3, 22].forEach((i, p) => {
        co(t, `CABIN_${A}_${v}_${p}`, i, i < 1.8 && _ + 1.55 > 13.55 ? v * 8.73 : o, _ + 1.55, i > 12 ? 0.58 : 0.88, 0.85);
      });
    }
    [-7.7, -3.8, 0, 3.8, 7.7].forEach((v, o) => co(t, `FRONT_CABIN_${A}_${o}`, d - 0.21, v, _ + 1.55, 0.62, 0.85, [1, 0, 0.14]));
  });
  const n = Ro(-30.5, -9.5, 11.12, 11.25, 13.3, 0, 0, 0, 0.4), l = new S.Mesh(n, t.mats.white);
  l.name = "XL2_HELIDECK_LOWER_BELT", l.castShadow = !0, l.receiveShadow = !0, t.group("superstructure").add(l), t.slab("HELIDECK", -32.3, -10.2, -11.65, 11.65, c.helideck - 0.32, 0.32, "white", "superstructure", 1.2), t.slab("HELIDECK_SURFACE", -32.05, -10.2, -11.42, 11.42, c.helideck, 0.055, "deck", "superstructure", 1);
  const u = Ro(-11, 1, 8.7, c.D3, 21.15, 0, 0, 0, 0.4), h = new S.Mesh(u, t.mats.white);
  h.name = "XL2_HANGAR", h.castShadow = !0, h.receiveShadow = !0, t.group("superstructure").add(h);
  for (const _ of [-1, 1]) {
    t.box(`HANGAR_DOOR_${_}`, [-11.03, _ * 4.1, 17.05], [0.1, 7.3, 6.65], "steel", "superstructure", void 0, 0.08);
    const b = new M(t, `HANGAR_SHUTTER_SEAMS_${_}`, "white", "superstructure");
    for (let A = 0; A < 18; A++) b.box([-11.095, _ * 4.1, 13.8 + A * 0.38], [0.04, 7.22, 0.035]);
    b.finish(), t.box(`HANGAR_DOOR_JAMB_${_}`, [-11.11, _ * 8.3, 17.05], [0.18, 0.18, 6.8], "white", "superstructure");
  }
  t.box("HANGAR_DIVIDER", [-11.15, 0, 17.1], [0.2, 0.36, 7], "white", "superstructure"), t.slab("SERVICE_ROOF", -10.7, 24.7, -9.8, 9.8, 21.15, 0.14, "deck", "superstructure", 0.65);
  for (const _ of [-1, 1]) {
    t.slab(`SIDE_SERVICE_${_}`, -0.2, 16.1, Math.min(_ * 10.9, _ * 8), Math.max(_ * 10.9, _ * 8), 19.05, 0.15, "deck", "superstructure", 0.12);
    const b = new M(t, `SIDE_SERVICE_RAILS_${_}`, "white", "superstructure");
    b.rail([[-0.1, _ * 10.65, 19.2], [16, _ * 10.65, 19.2]]), b.finish(), Go(t, `SERVICE_STAIR_${_}`, [1, _ * 10.1, 19.2], [6.5, _ * 10.1, 22.05], 0.95);
  }
  Fo(t, "FORWARD_BRIDGE", 18.3, 27.2, 22.05, 10.1), Fo(t, "AFT_CONTROL", -6, 0.5, 22.05, 8.6);
  for (const _ of [-1, 1]) mt(t, _);
  const a = new M(t, "HELIDECK_RAILS", "white", "superstructure");
  a.rail([[-11.3, -11.6, 13.59], [-31.2, -11.6, 13.59], [-32.05, -10.7, 13.59], [-32.05, 10.7, 13.59], [-31.2, 11.6, 13.59], [-11.3, 11.6, 13.59]]), a.finish();
  const E = new M(t, "HELIDECK_MARKS", "yellow", "superstructure");
  E.torus([-23, 0, 13.626], 6.4, 0.29, "Z", 96, 4), E.finish(), t.textDecal("HELIDECK_H", "H", [-23, 0, 13.68], 4, "#eff2ed", [0, 0, 1], "superstructure");
  const w = new M(t, "HELIDECK_OCTAGON", "white", "superstructure"), y = Array.from({ length: 8 }, (_, b) => [
    -23 + 8.4 * Math.cos(Math.PI / 8 + D * b / 8),
    8.4 * Math.sin(Math.PI / 8 + D * b / 8),
    13.64
  ]);
  w.pipe([...y, y[0]], 0.13, 4), w.finish();
  for (const _ of [-30.8, -15]) t.textDecal(`FLIGHT_LOAD_${_}`, "10.6 t", [_, 0, 13.66], 1.05, "#eff2ed", [0, 0, 1], "superstructure");
}
function Et(t, c, s, r, f = 16) {
  for (let e = 0; e < f; e++) {
    const n = D * e / f;
    t.rod([c[0] + s * Math.cos(n), c[1] + s * Math.sin(n), r], [c[0] + s * Math.cos(n), c[1] + s * Math.sin(n), r + 0.055], 0.037, void 0, 6);
  }
}
function wt(t, c) {
  const s = c.id, [r, f, e] = c.anchor, n = s === "FORE" ? 3.6 : 3.15;
  t.cylinder(`CRANE_${s}_FOUNDATION`, [r, f, e + 0.1], 1.7, 0.55, "white", "equipment"), t.cylinder(`CRANE_${s}_PEDESTAL`, [r, f, e + n / 2], 1.37, n, "orange", "equipment");
  const l = new M(t, `CRANE_${s}_SLEW_RINGS`, "dark", "equipment");
  for (const i of [e + n - 0.12, e + n + 0.06]) l.torus([r, f, i], 1.36, 0.04);
  Et(l, [r, f], 1.42, e + n, 32), l.finish(!0);
  const u = S.MathUtils.degToRad(c.home_yaw), { joint: h, content: a } = _o(`XL2_CRANE_${s}_SLEW`, t.group("equipment"), [r, f, e + n]);
  h.rotation.y = u;
  const E = new M(t, `CRANE_${s}_TOWER`, "orange", "equipment", a);
  E.rod([0, 0, 0], [0, 0, 3.4], 1.23, 1.05, 32), E.box([-0.05, 0, 3.2], [2.8, 2.9, 0.25]), E.finish(!0);
  const w = c.boom_length, y = new M(t, `CRANE_${s}_BOOM`, "orange", "equipment", a);
  y.loft(
    [
      [0, 1.05, 1.85, 2.4],
      [w * 0.7, 0.82, 1.35, 2.7],
      [w, 0.48, 0.83, 3]
    ].map(([i, p, g, T]) => [
      [i, -p, T - g / 2],
      [i, p, T - g / 2],
      [i, p, T + g / 2],
      [i, -p, T + g / 2]
    ])
  ), s === "AFT" && y.loft(
    [
      [3, 1.15],
      [w - 1, 2]
    ].map(([i, p]) => [
      [i, -0.43, p - 0.35],
      [i, 0.43, p - 0.35],
      [i, 0.43, p + 0.35],
      [i, -0.43, p + 0.35]
    ])
  ), y.finish();
  const _ = new M(t, `CRANE_${s}_HYDRAULICS`, "orange", "equipment", a), b = new M(t, `CRANE_${s}_RAMS`, "chrome", "equipment", a), A = new M(t, `CRANE_${s}_HOSES`, "rubber", "equipment", a);
  for (const i of [-1, 1]) {
    const p = new S.Vector3(0.1, i * 0.85, 0.6), g = new S.Vector3(w * 0.41, i * 0.7, 1.95), T = p.clone().lerp(g, 0.57);
    _.rod([p.x, p.y, p.z], [T.x, T.y, T.z], 0.2), b.rod([T.x, T.y, T.z], [g.x, g.y, g.z], 0.115);
    for (const x of [p, g]) _.rod([x.x, x.y - 0.18, x.z], [x.x, x.y + 0.18, x.z], 0.29, void 0, 20);
    for (let x = 0; x < 3; x++)
      A.pipe([[-0.5, i * (1.27 + x * 0.06), 0.2], [-1, i * (1.35 + x * 0.06), 1.6], [0, i * (1.31 + x * 0.06), 2.5], [3.2, i * (0.9 + x * 0.06), 2.85]], 0.028, 6);
    _.rod([-0.9, i * 1.2, 3.2], [-2, i * 1.6, 5], 0.065);
  }
  _.finish(!0), b.finish(!0), A.finish(!0), t.box(`CRANE_${s}_CAB`, [-0.65, 0, 4.15], [3, 2.7, 1.8], "orange", "equipment", a, 0.12);
  for (const i of [-1, 1]) t.box(`CRANE_${s}_CAB_GLASS_${i}`, [-0.5, i * 1.365, 4.36], [1.8, 0.05, 0.91], "glass", "equipment", a, 0.05);
  t.box(`CRANE_${s}_CAB_FRONT`, [0.87, 0, 4.37], [0.05, 2, 0.93], "glass", "equipment", a, 0.04);
  const d = new M(t, `CRANE_${s}_PLATFORM`, "orange", "equipment", a);
  d.box([-0.45, 0, 3.19], [4.8, 4.3, 0.12]), d.rail([[-2.8, -2.13, 3.3], [1.95, -2.13, 3.3], [1.95, 2.13, 3.3], [-2.8, 2.13, 3.3], [-2.8, -2.13, 3.3]]), d.finish();
  const m = new M(t, `CRANE_${s}_CABLE`, "dark", "equipment", a);
  for (const i of [-0.32, 0.32])
    m.rod([-1, i, 4.7], [w - 0.3, i, 3.52], 0.029), m.rod([w - 0.3, i, 3.35], [w - 0.3, i, -0.6], 0.029);
  m.finish(!0);
  const R = new M(t, `CRANE_${s}_SHEAVES`, "orange", "equipment", a);
  for (const [i, p, g] of [[w - 0.5, 3.15, 0.48], [w - 0.3, -0.7, 0.38]])
    R.rod([i, -0.28, p], [i, 0.28, p], g, void 0, 24);
  const v = Array.from({ length: 17 }, (i, p) => [
    w - 0.3 + 0.27 * Math.sin(Math.PI * 1.6 * p / 16),
    0,
    -1.3 - 0.27 * Math.cos(Math.PI * 1.6 * p / 16)
  ]);
  R.pipe(v, 0.085), R.finish(!0);
  const o = new M(t, `CRANE_${s}_LADDER`, "orange", "equipment");
  for (let i = 0; i < Math.floor((n + 3.2) / 0.3); i++) {
    const p = e + i * 0.3;
    o.rod([r - 1.4, f - 0.34, p], [r - 1.4, f + 0.34, p], 0.034, void 0, 6);
  }
  for (const i of [-0.39, 0.39]) o.rod([r - 1.4, f + i, e], [r - 1.4, f + i, e + n + 3.2], 0.045, void 0, 6);
  o.finish();
  for (const i of [-1, 1]) t.textDecal(`CRANE_${s}_BRAND_${i}`, "MACGREGOR", [w * 0.43, i * 0.85, 2.55], 0.46, "#f0efe1", [0, i, 0], "equipment", a);
  return { id: s, node: h, homeRad: u };
}
function bt(t, c) {
  const [s, r, f] = c.anchor;
  t.cylinder("RESEARCH_CRANE_BASE", [s, r, f + 0.8], 0.64, 1.6, "orange", "equipment");
  const { joint: e, content: n } = _o("XL2_CRANE_RESEARCH_SLEW", t.group("equipment"), [s, r, f + 1.6]);
  e.rotation.y = Math.PI;
  const l = new M(t, "RESEARCH_KNUCKLE_ARMS", "orange", "equipment", n), u = [[0, 0, 0], [0, 0, 3.9], [5.1, 0, 5.1], [8.8, 0, 3.3], [3.6, 0, 2.7]];
  for (let w = 0; w < u.length - 1; w++) {
    const y = new S.Vector3(...u[w]), _ = new S.Vector3(...u[w + 1]), b = _.clone().sub(y).normalize(), A = new S.Vector3(0, 1, 0), d = new S.Vector3().crossVectors(b, A).normalize();
    l.loft(
      [y, _].map(
        (m) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([R, v]) => {
          const o = m.clone().addScaledVector(A, R * 0.34).addScaledVector(d, v * 0.38);
          return [o.x, o.y, o.z];
        })
      )
    );
  }
  for (const w of u.slice(1)) l.rod([w[0], -0.49, w[2]], [w[0], 0.49, w[2]], 0.39, void 0, 24);
  l.finish();
  const h = new M(t, "RESEARCH_KNUCKLE_RAMS", "chrome", "equipment", n), a = new M(t, "RESEARCH_KNUCKLE_CYLINDERS", "orange", "equipment", n);
  for (const [w, y] of [[[0, 0, 1], [3.7, 0, 4.7]], [[4.7, 0, 4.6], [7.4, 0, 3.1]]]) {
    const _ = new S.Vector3(...w), b = new S.Vector3(...y), A = _.clone().lerp(b, 0.58);
    a.rod([_.x, _.y, _.z], [A.x, A.y, A.z], 0.16), h.rod([A.x, A.y, A.z], [b.x, b.y, b.z], 0.095);
  }
  a.finish(!0), h.finish(!0);
  const E = new M(t, "RESEARCH_KNUCKLE_HOSES", "dark", "equipment", n);
  for (const w of [-0.06, 0, 0.06]) E.pipe(u.map(([y, _, b]) => [y, _ + 0.42 + w, b + 0.27]), 0.027, 6);
  return E.finish(!0), t.textDecal("RESEARCH_CRANE_BRAND", "TRIPLEX", [2.8, -0.37, 4.68], 0.3, "#f0efe1", [0, -1, 0], "equipment", n), { id: "RESEARCH", node: e, homeRad: Math.PI };
}
function wo(t, c, s, r = "orange") {
  const [f, e, n] = [6.05, 2.44, 2.59], l = t.empty(c, s, "equipment");
  t.box(`${c}_BODY`, [0, 0, n / 2], [f, e, n], r, "equipment", l, 0.035);
  const u = new M(t, `${c}_CORRUGATION`, r, "equipment", l), h = new M(t, `${c}_FITTINGS`, "steel", "equipment", l);
  for (let a = 0; a < Math.max(1, Math.floor((f - 0.36) / 0.26)); a++) {
    const E = -f / 2 + 0.18 + a * 0.26;
    for (const w of [-1, 1]) u.box([E, w * (e / 2 + 0.025), n / 2], [0.065, 0.05, n - 0.2]);
    u.box([E, 0, n + 0.02], [0.065, e - 0.15, 0.04]);
  }
  for (const a of [-1, 1])
    u.box([0, a * e / 2, 0.07], [f + 0.06, 0.08, 0.14]), u.box([0, a * e / 2, n - 0.07], [f + 0.06, 0.08, 0.14]);
  for (const a of [-e * 0.37, -e * 0.13, e * 0.13, e * 0.37]) {
    h.rod([-f / 2 - 0.045, a, 0.12], [-f / 2 - 0.045, a, n - 0.12], 0.029, void 0, 6);
    for (const E of [0.25, n / 2, n - 0.25]) h.box([-f / 2 - 0.075, a, E], [0.08, 0.15, 0.1]);
  }
  for (const a of [-f / 2, f / 2])
    for (const E of [-e / 2, e / 2])
      for (const w of [0.08, n - 0.08]) h.box([a, E, w], [0.15, 0.15, 0.15]);
  u.finish(), h.finish();
  for (const a of [-1, 1])
    t.textDecal(`${c}_CN_${a}`, "中国南极考察队", [0, a * (e / 2 + 0.065), n * 0.6], 0.32, "#f0efe1", [0, a, 0], "equipment", l, !0), t.textDecal(`${c}_EN_${a}`, "CHINARE", [0, a * (e / 2 + 0.065), n * 0.4], 0.39, "#f0efe1", [0, a, 0], "equipment", l, !1);
  return l;
}
function gt(t, c, s, r, f, e = 1) {
  const n = t.empty(c, [s, r, f], "equipment"), l = new M(t, `${c}_BASE`, "white", "equipment", n);
  l.box([0, 0, 0.13], [2.2 * e, 1.8 * e, 0.26]), l.box([-0.7 * e, 0, 0.6 * e], [0.18, 1.5 * e, 1 * e]), l.box([0.7 * e, 0, 0.6 * e], [0.18, 1.5 * e, 1 * e]), l.finish();
  const u = new M(t, `${c}_DRUM`, "dark", "equipment", n);
  u.rod([-0.7 * e, 0, 0.83 * e], [0.7 * e, 0, 0.83 * e], 0.38 * e, void 0, 24);
  for (const a of [-0.62 * e, 0.62 * e]) u.rod([a - 0.04, 0, 0.83 * e], [a + 0.04, 0, 0.83 * e], 0.64 * e, void 0, 24);
  u.finish(!0);
  const h = new M(t, `${c}_ROPE`, "rope", "equipment", n);
  for (let a = 0; a < 21; a++) h.torus([(-0.55 + a * 0.055) * e, 0, 0.83 * e], 0.42 * e, 0.024 * e, "X", 24, 6);
  h.finish(!0), t.box(`${c}_MOTOR`, [0.98 * e, 0, 0.83 * e], [0.65 * e, 0.6 * e, 0.6 * e], "steel", "equipment", n, 0.08);
}
function Rt(t, c) {
  const s = t.empty(`LIFEBOAT_${c.id}`, c.anchor, "equipment"), r = 8.1, f = 1.75, e = new M(t, `LIFEBOAT_${c.id}_SHELL`, "orange_boat", "equipment", s), n = ao(r / 2, f, 1.45, 6), l = [
    [0, 0.4, 0.7],
    [0.45, 0.83, 0.97],
    [1.05, 1, 1],
    [1.36, 0.98, 0.95],
    [2.32, 0.81, 0.79],
    [2.8, 0.5, 0.63]
  ].map(([d, m, R]) => n.map(([v, o]) => [v * R, o * m, d]));
  e.loft(l), e.finish(!0);
  const u = new M(t, `LIFEBOAT_${c.id}_FENDER`, "rubber", "equipment", s), h = ao(r / 2 + 0.03, f + 0.04, 1.45, 8).map(([d, m]) => [d, m, 1.08]);
  u.pipe([...h, h[0]], 0.095), u.finish(!0);
  const a = new M(t, `LIFEBOAT_${c.id}_CABIN_WINDOWS`, "glass", "equipment", s);
  for (const d of [-1, 1]) {
    for (const m of [-1.9, -0.8, 0.3, 1.4]) {
      const R = [[m - 0.32, d * 1.62, 1.67], [m + 0.32, d * 1.62, 1.67], [m + 0.32, d * 1.47, 2.16], [m - 0.32, d * 1.47, 2.16]];
      d > 0 && R.reverse(), t.plate(`LIFEBOAT_${c.id}_WIN_${d}_${m}`, R, 0.028, "glass", "equipment", s);
    }
    a.rod([-2.8, d * 1.2, 1.8], [-2.8, d * 1.2, 2.1], 0.15, void 0, 12);
  }
  a.finish(), t.box(`LIFEBOAT_${c.id}_FRONT_NARROW_WINDOW`, [3.16, 0, 1.73], [0.08, 0.9, 0.22], "glass", "equipment", s, 0.06);
  const E = new M(t, `LIFEBOAT_${c.id}_HANDRAILS`, "white", "equipment", s);
  for (const d of [-1, 1]) E.pipe([[-2.8, d * 0.65, 2.45], [-2, d * 0.7, 2.86], [1.9, d * 0.7, 2.86], [2.8, d * 0.65, 2.45]], 0.03, 6);
  E.finish(), t.textDecal(`LIFEBOAT_${c.id}_NUMBER`, c.id, [0, -1.61, 1.43], 0.36, "#f0efe1", [0, -1, 0], "equipment", s);
  const [w, y, _] = c.anchor, b = y > 0 ? 1 : -1, A = new M(t, `LIFEBOAT_${c.id}_DAVIT`, "white", "equipment");
  for (const d of [w - 2.5, w + 2.5])
    A.rod([d, b * 8.8, 4.5], [d, b * 8.8, 9.7], 0.16, void 0, 12), A.rod([d, b * 8.8, 9.7], [d, b * 11, 9.7], 0.2, void 0, 12), A.rod([d, b * 9, 8.7], [d, b * 10.8, 9.7], 0.12), A.rod([d, b * 10.55, 9.7], [d, b * 10.55, _ + 2.4], 0.022, void 0, 6), A.rod([d, b * 8.9, 4.5], [d, b * 10.4, _ + 0.15], 0.12);
  A.finish(!0);
}
function Mt(t) {
  const s = new M(t, "MAIN_MAST_FRAME", "white", "equipment"), r = new M(t, "MAIN_MAST_RAILS", "white", "equipment");
  for (const e of [-1, 1])
    for (const n of [-1, 1]) s.rod([8.3 + e * 1.6, n * 1.7, 21.25], [8.3 + e * 0.65, n * 0.65, 33.2], 0.15, 0.1, 12);
  for (const e of [25.8, 29.4, 33.2]) {
    s.box([8.3, 0, e], [4.5, 4.5, 0.18]), r.rail([[8.3 - 2.2, -2.2, e + 0.1], [8.3 + 2.2, -2.2, e + 0.1], [8.3 + 2.2, 2.2, e + 0.1], [8.3 - 2.2, 2.2, e + 0.1], [8.3 - 2.2, -2.2, e + 0.1]], 0.9);
    for (const n of [-1, 1]) s.rod([8.3 - 1.5, n * 1.5, e - 3.2], [8.3 + 1.1, n * 1.1, e - 0.15], 0.075, void 0, 8);
  }
  s.rod([8.3, 0, 33.2], [8.3, 0, 40], 0.18, 0.1, 16);
  for (const e of [34, 35.5, 37, 38.5])
    s.rod([8.3, 0, e], [8.3, 2.3, e], 0.065, void 0, 8), s.rod([8.3, 2.3, e], [8.3, 2.3, e + 0.72], 0.04, void 0, 6);
  for (let e = 0; e < 20; e++) s.rod([8.3 + 0.2, -0.27, 33.5 + e * 0.3], [8.3 + 0.2, 0.27, 33.5 + e * 0.3], 0.03, void 0, 6);
  s.finish(!0), r.finish();
  const f = [];
  [
    [8.3 - 2.8, 29.7, 4],
    [8.3 - 2.3, 33.55, 3.7],
    [8.3, 38.6, 2.5]
  ].forEach(([e, n, l], u) => {
    const h = new M(t, `RADAR_BASE_${u}`, "white", "equipment");
    Math.abs(8.3 - e) > 1e-3 && h.rod([8.3, 0, n - 0.2], [e, 0, n - 0.2], 0.09), h.rod([e, 0, n - 0.2], [e, 0, n + 0.55], 0.16), h.finish(!0);
    const { joint: a, content: E } = _o(`XL2_RADAR_${u}_PIVOT`, t.group("equipment"), [e, 0, n + 0.55]);
    t.box(`RADAR_${u}_SCANNER`, [0, 0, 0.12], [0.29, l, 0.3], "white", "equipment", E, 0.05), f.push(a);
  }), [
    [21, -5.7, 25.75, 1],
    [21, 5.7, 25.75, 1.05],
    [-3, -4.4, 25.75, 0.95],
    [-3, 4.4, 25.75, 0.68],
    [8.3, 0, 40, 0.42]
  ].forEach(([e, n, l, u], h) => {
    t.cylinder(`DOME_STEM_${h}`, [e, n, l + 0.35], 0.21, 0.7, "white", "equipment");
    const a = new M(t, `RADOME_${h}`, "white", "equipment");
    a.sphere([e, n, l + 0.7 + u * 0.75], [u, u, u]), a.finish(!0);
    const E = new M(t, `RADOME_SEAM_${h}`, "steel", "equipment");
    E.torus([e, n, l + 0.7 + u * 0.75], u + 8e-3, 0.012, "Z", 40, 6), E.finish(!0);
  });
  for (const e of [-3, 21])
    for (const n of [-1, 1]) {
      const l = new M(t, `BRIDGE_WHIP_${e}_${n}`, "white", "equipment");
      l.rod([e, n * 7, 25.75], [e, n * 7, 31.2], 0.035, 8e-3, 8), l.finish(!0);
    }
  return t.box("FORWARD_NAME_BOARD", [26.66, 0, 26.5], [0.14, 4, 1], "white", "equipment"), t.box("AFT_NAME_BOARD", [-5.82, 0, 26.5], [0.14, 3.5, 1], "white", "equipment"), t.textDecal("FORWARD_NAME", "雪龍 2", [26.76, 0, 26.5], 0.67, "#182026", [1, 0, 0], "equipment", void 0, !0), t.textDecal("AFT_NAME", "雪龍 2", [-5.92, 0, 26.5], 0.6, "#182026", [-1, 0, 0], "equipment", void 0, !0), f;
}
function St(t) {
  const c = [];
  for (const o of eo.cranes)
    c.push(o.id === "RESEARCH" ? bt(t, o) : wt(t, o));
  for (const o of eo.boats) Rt(t, o);
  const s = Mt(t);
  t.slab("FORE_HATCH_COAMING", 29, 43.5, -7.4, 7.4, 7.5, 0.72, "white", "equipment", 0.18);
  for (let o = 0; o < 4; o++) {
    const i = 30.85 + o * 3.35;
    t.box(`HATCH_LEAF_${o}`, [i, 0, 8.31], [3.25, 14.5, 0.3], "white", "equipment", void 0, 0.07);
    const p = new M(t, `HATCH_CLEATS_${o}`, "steel", "equipment");
    for (const g of [-7.3, 7.3])
      for (const T of [-1.25, 0, 1.25]) p.box([i + T, g, 8.15], [0.12, 0.25, 0.32]);
    p.finish(), t.textDecal(`HATCH_ID_${o}`, `0${o + 1}`, [i, -6.5, 8.49], 0.42, "#182026", [0, 0, 1], "equipment");
  }
  wo(t, "FORE_CARGO_1", [33.4, -3.9, 8.49], "orange"), wo(t, "FORE_CARGO_2", [38.7, 3.3, 8.49], "teal");
  const r = new M(t, "AFT_WORK_TIMBER", "wood", "equipment"), f = Array.from({ length: 49 }, (o, i) => -60.4 + i * 27.3 / 48);
  r.loft(
    f.map((o) => {
      const [i, , p] = k(o);
      return [
        q(o, -i + 0.24, p + 0.025),
        q(o, i - 0.24, p + 0.025),
        q(o, i - 0.24, p + 0.105),
        q(o, -i + 0.24, p + 0.105)
      ];
    })
  ), r.finish();
  const e = new M(t, "AFT_PLANK_JOINTS", "dark", "equipment");
  for (let o = 0; o < 84; o++) {
    const i = -10 + o * 0.24, p = [];
    for (let g = 0; g < 54; g++) {
      const T = -60 + g * 0.5, [x, , L] = k(T);
      Math.abs(i) < x - 0.25 && p.push(q(T, i, L + 0.112));
    }
    p.length > 1 && e.pipe(p, 6e-3, 4);
  }
  e.finish(), wo(t, "AFT_LAB_1", [-43, 2.6, 4.6], "red"), wo(t, "AFT_LAB_2", [-54.5, -5.2, 4.6], "red"), [-57, -52, -38, -36, 55, 55].forEach((o, i) => {
    const p = [-8, -8, 8, -7.7, 3.2, -3.2][i];
    gt(t, `WINCH_${i}`, o, p, k(o)[2] + 0.15, o > 0 ? 0.8 : 1);
  });
  const n = new M(t, "CTD_ROSETTE", "steel", "equipment"), l = [-38, 4.5, 5.3];
  for (const o of [4.62, 6.25]) n.torus([l[0], l[1], o], 0.72, 0.055);
  for (let o = 0; o < 12; o++) {
    const i = D * o / 12;
    n.rod([l[0] + 0.56 * Math.cos(i), l[1] + 0.56 * Math.sin(i), 4.75], [l[0] + 0.56 * Math.cos(i), l[1] + 0.56 * Math.sin(i), 6.1], 0.13, void 0, 12);
  }
  n.finish(!0);
  for (const o of [-1, 1]) {
    [-4.5, 0].forEach((i, p) => {
      const g = new M(t, `RAFT_${o}_${p}`, "white", "equipment");
      g.sphere([i, o * 9.9, 12.07], [1.35, 0.48, 0.5]), g.finish(!0);
      const T = new M(t, `RAFT_STRAPS_${o}_${p}`, "dark", "equipment");
      for (const x of [-0.66, 0.66]) T.torus([i + x, o * 9.9, 12.07], 0.49, 0.023, "X", 24, 6);
      T.finish(!0);
    });
    for (const i of [-28, -12, 2, 23, 35]) {
      const p = i < 0 ? 13.6 : i < 25 ? 21.3 : 7.55, g = new M(t, `LIFERING_${o}_${i}`, "orange", "equipment");
      g.torus([i, o * (i < 0 ? 11.4 : 9.4), p + 0.75], 0.3, 0.09, "Y", 24, 8), g.finish(!0);
    }
    [-27, -17, -6, 6, 17, 24].forEach((i, p) => {
      const g = o * (i < 0 ? 8.92 : 9.43), T = i < 0 ? 4.7 : 19.2;
      _t(t, `WEATHER_DOOR_${o}_${p}`, i, g, T, o, 0.88, 2.05, "equipment"), t.box(`FIRE_CABINET_${o}_${p}`, [i + 1.2, g + o * 0.07, T + 0.95], [0.48, 0.15, 0.7], "red", "equipment", void 0, 0.045);
    });
  }
  [-58, -58, -35, -35, 53, 53, 58, 58].forEach((o, i) => {
    const p = [-7, 7, -9, 9, -6, 6, -2, 2][i], g = o < 0 ? 4.7 - (o === -35 ? 0.1 : 0) : o === 53 ? 8.5 : 9.2, T = new M(t, `BOLLARD_${i}`, "dark", "equipment");
    T.box([o, p, g], [1.7, 0.85, 0.13]);
    for (const x of [-0.48, 0.48])
      T.rod([o + x, p, g], [o + x, p, g + 0.67], 0.2, void 0, 16), T.rod([o + x, p, g + 0.64], [o + x, p, g + 0.73], 0.29, void 0, 16);
    T.finish(!0);
  });
  for (const o of [-1, 1]) {
    const i = new M(t, `DECK_PIPE_${o}`, "white", "equipment");
    i.pipe([[-29, o * 8.75, 4.85], [-29, o * 8.75, 5.2], [-12, o * 8.75, 5.2], [-12, o * 8.75, 6.6]], 0.075, 10), i.finish(!0);
    for (const p of [2, 8, 14]) {
      t.box(`VENT_DARK_${o}_${p}`, [p, o * 10.18, 20], [1.9, 0.07, 1.4], "dark", "equipment");
      const g = new M(t, `VENT_SLATS_${o}_${p}`, "steel", "equipment");
      for (let T = 0; T < 12; T++) g.box([p, o * 10.25, 19.4 + T * 0.11], [1.83, 0.12, 0.045]);
      g.finish();
    }
    t.box(`NAV_LAMP_${o}`, [26.4, o * 11, 23.15], [0.28, 0.2, 0.28], o > 0 ? "nav_red" : "nav_green", "equipment", void 0, 0.07);
  }
  const u = new M(t, "FORE_OBSERVATION", "red", "equipment");
  u.rod([59, 0, 9], [59, 0, 12.5], 0.34, 0.22, 20), u.box([59, 0, 12.5], [2, 3, 0.16]), u.rail([[58, -1.5, 12.6], [60, -1.5, 12.6], [60, 1.5, 12.6], [58, 1.5, 12.6], [58, -1.5, 12.6]]), u.finish(!0), Go(t, "AFT_DECK_STAIR", [-35, -9, 4.6], [-29, -9, 7.9], 1.05, "equipment"), [[24, -5, 26], [24, 5, 26], [-4, -4, 26], [-4, 4, 26]].forEach(([o, i, p], g) => {
    const T = new M(t, `SEARCHLIGHT_${g}`, "yellow", "equipment");
    T.rod([o, i, p], [o, i, p + 0.65], 0.18), T.rod([o - 0.36, i, p + 1], [o + 0.36, i, p + 1], 0.4, void 0, 24), T.finish(!0);
    const x = new M(t, `SEARCHLIGHT_GLASS_${g}`, "lamp", "equipment");
    x.rod([o + 0.36, i, p + 1], [o + 0.38, i, p + 1], 0.32, void 0, 24), x.finish();
  });
  for (let o = 0; o < 10; o++) {
    const i = -29 + o * 5.8;
    for (const p of [-1, 1]) t.box(`DECK_LIGHT_${o}_${p}`, [i, p * 11.2, 10.95], [0.42, 0.12, 0.2], "lamp", "equipment", void 0, 0.04);
  }
  for (const o of [-1, 1]) {
    const i = new M(t, `BULWARK_WHITE_STRIPE_${o}`, "white", "equipment");
    for (const [L, V] of [[-60.5, -31], [28.1, 60.7]])
      for (let F = 0; F < 65; F++) {
        const P = L + (V - L) * F / 65, N = L + (V - L) * (F + 1) / 65, [G, , W] = k(P), [oo, , K] = k(N);
        i.loft([
          [q(P, o * (G + 8e-3), W + 0.77), q(P, o * (G + 0.018), W + 0.77), q(P, o * (G + 0.018), W + 0.97), q(P, o * (G + 8e-3), W + 0.97)],
          [q(N, o * (oo + 8e-3), K + 0.77), q(N, o * (oo + 0.018), K + 0.77), q(N, o * (oo + 0.018), K + 0.97), q(N, o * (oo + 8e-3), K + 0.97)]
        ]);
      }
    i.finish();
    for (const L of [-55, -42, 33, 42, 54]) {
      const [V, , F] = k(L), P = new M(t, `FAIRLEAD_${o}_${L}`, "dark", "equipment");
      P.rod([L, o * (V - 0.1), F + 0.42], [L, o * (V + 0.11), F + 0.42], 0.22, void 0, 20), P.finish(!0);
    }
    const p = 55.2, g = 4.7, T = o * (uo(p, g) + 0.04);
    t.box(`ANCHOR_RECESS_${o}`, [p, T, g], [1.5, 0.15, 0.97], "dark", "equipment", void 0, 0.12);
    const x = new M(t, `ANCHOR_${o}`, "steel", "equipment");
    x.rod([p, T + o * 0.13, g + 0.35], [p - 0.12, T + o * 0.14, g - 0.35], 0.1, void 0, 12);
    for (const L of [-1, 1]) x.rod([p - 0.12, T + o * 0.15, g - 0.3], [p + L * 0.51, T + o * 0.17, g - 0.16], 0.1, void 0, 10);
    x.finish(!0);
    for (const L of [-31.2, -10.5, 26.8]) {
      const V = L < 0 ? 4.6 : 7.8, F = L < 0 ? 13.4 : 20.8, P = o * 10.6, N = new M(t, `FIXED_LADDER_${o}_${L}`, "white", "equipment");
      for (const G of [-0.29, 0.29]) N.rod([L + G, P, V], [L + G, P, F], 0.037, void 0, 6);
      for (let G = 0; G < Math.ceil((F - V) / 0.29); G++) N.rod([L - 0.29, P, V + G * 0.29], [L + 0.29, P, V + G * 0.29], 0.026, void 0, 6);
      N.finish();
    }
    [-27, -21, -15, -7, 0, 16, 22].forEach((L, V) => {
      const F = L < -9 ? 13.5 : 21.25, P = o * (L < -9 ? 10.7 : 8.1), N = new M(t, `ROOF_VENT_${o}_${V}`, "white", "equipment");
      N.rod([L, P, F], [L, P, F + 0.65], 0.18, void 0, 12), N.rod([L, P, F + 0.55], [L, P, F + 0.68], 0.36, void 0, 16), N.finish(!0), t.box(`ROOF_SERVICE_BOX_${o}_${V}`, [L + 0.6, P, F + 0.18], [0.42, 0.4, 0.32], "white", "equipment", void 0, 0.03);
    });
  }
  const h = new M(t, "STERN_AFRAME", "orange", "equipment"), a = 4.62;
  for (const o of [-1, 1]) {
    const i = o * 6.4;
    h.rod([-58, i, a], [-60, i, 8.3], 0.16, void 0, 12), h.rod([-56.7, i, a + 0.5], [-59.4, i, 7.4], 0.12, void 0, 12), t.cylinder(`AFRAME_FOOT_${o}`, [-58, i, a + 0.15], 0.4, 0.35, "white", "equipment");
  }
  h.rod([-60, -6.4, 8.3], [-60, 6.4, 8.3], 0.2, void 0, 16), h.finish(!0);
  const E = new M(t, "AFT_SCIENCE_RACK", "white", "equipment");
  for (const o of [-7.5, 7.5]) {
    for (const i of [-39, -36]) E.rod([i, o, 4.62], [i, o, 6.7], 0.07, void 0, 8);
    E.rod([-39, o, 6.7], [-36, o, 6.7], 0.08, void 0, 8);
  }
  E.finish(), [[-37, -3], [-56, 4], [31, -9], [40, 9]].forEach(([o, i], p) => {
    const g = k(o)[2];
    t.slab(`ACCESS_HATCH_${p}`, o - 0.65, o + 0.65, i - 0.5, i + 0.5, g + 0.04, 0.17, "deck", "equipment", 0.08);
    const T = new M(t, `ACCESS_HATCH_LATCHES_${p}`, "steel", "equipment");
    for (const x of [-0.45, 0.45]) T.box([o + x, i, g + 0.26], [0.17, 0.08, 0.08]);
    T.finish();
  });
  for (const o of [-1, 1]) {
    const i = o * 9.6;
    t.box(`FLIGHT_FIRE_STATION_${o}`, [-11.2, i, 14.6], [0.18, 0.7, 0.7], "red", "equipment", void 0, 0.04);
    const p = new M(t, `FLIGHT_HOSE_${o}`, "red", "equipment");
    p.torus([-11.35, i, 15.5], 0.24, 0.07, "X", 24, 8), p.finish(!0);
    for (const g of [i - 0.35, i + 0.35]) t.box(`FLIGHT_FLOOD_${o}_${g}`, [-11.4, g, 16.15], [0.16, 0.28, 0.21], "lamp", "equipment", void 0, 0.02);
  }
  for (const [o, i, p] of [["STERN", -60, 5.5], ["FORE", 59.4, 12.65]]) {
    const g = new M(t, `FLAGPOLE_${o}`, "white", "equipment");
    g.rod([i, 0, p], [i, 0, p + 3.9], 0.05, 0.027, 12), g.finish(!0);
    const T = 18, x = 8, L = [], V = [];
    for (let F = 0; F <= x; F++)
      for (let P = 0; P <= T; P++) {
        const N = P / T, G = F / x;
        L.push([i - 1.75 * N, 0.14 * N * Math.sin(N * 8 + G * 2), p + 3.7 - 1.1 * G - 0.15 * N]);
      }
    for (let F = 0; F < x; F++)
      for (let P = 0; P < T; P++) {
        const N = F * (T + 1) + P;
        V.push([N, N + 1, N + T + 2, N + T + 1]);
      }
    t.mesh(`FLAG_${o}`, L, V, "red", "equipment");
    for (const F of [-1, 1])
      [[0.18, 0.22, 0.115], [0.36, 0.1, 0.038], [0.43, 0.23, 0.038], [0.42, 0.37, 0.038], [0.32, 0.45, 0.038]].forEach(([P, N, G], W) => {
        const oo = [];
        for (let K = 0; K < 10; K++) {
          const no = Math.PI * K / 5, Z = K % 2 === 0 ? G : G * 0.43;
          oo.push([i - 1.75 * P + Z * Math.sin(no), 0.14 * P * Math.sin(P * 8 + N * 2) + F * 0.016, p + 3.7 - 1.1 * N - 0.15 * P + Z * Math.cos(no)]);
        }
        t.mesh(`FLAG_STAR_${o}_${F}_${W}`, oo, [Array.from({ length: 10 }, (K, no) => no)], "yellow", "equipment");
      });
  }
  for (const o of [-1, 1]) {
    t.slab(`AVIATION_GALLERY_${o}`, -12.2, 1.65, Math.min(o * 8.65, o * 11.58), Math.max(o * 8.65, o * 11.58), 13.49, 0.21, "deck", "equipment", 0.1);
    const i = new M(t, `AVIATION_GALLERY_RAIL_${o}`, "white", "equipment");
    i.rail([[-12.1, o * 11.55, 13.75], [1.4, o * 11.55, 13.75]]), i.finish();
  }
  wo(t, "AVIATION_LAB", [-2.2, -10.03, 13.75], "red");
  const w = t.empty("JET_FUEL_TANK", [-8.3, -10.03, 13.75], "equipment"), y = new M(t, "JET_FUEL_FRAME", "white", "equipment", w);
  for (const o of [-3, 3]) {
    for (const i of [-1.1, 1.1]) y.rod([o, i, 0.08], [o, i, 2.55], 0.065, void 0, 8);
    for (const i of [0.08, 2.55]) y.rod([o, -1.1, i], [o, 1.1, i], 0.065, void 0, 8);
  }
  for (const o of [-1.1, 1.1])
    for (const i of [0.08, 2.55]) y.rod([-3, o, i], [3, o, i], 0.065, void 0, 8);
  y.finish();
  const _ = new M(t, "JET_FUEL_VESSEL", "white", "equipment", w);
  _.rod([-2.3, 0, 1.25], [2.3, 0, 1.25], 1.04, void 0, 32), _.sphere([-2.3, 0, 1.25], [0.56, 1.04, 1.04]), _.sphere([2.3, 0, 1.25], [0.56, 1.04, 1.04]), _.finish(!0);
  const b = new M(t, "JET_FUEL_STRAPS", "steel", "equipment", w);
  for (const o of [-1.8, 1.8]) b.torus([o, 0, 1.25], 1.055, 0.026, "X", 32, 6);
  b.finish(!0), t.textDecal("JET_FUEL_LABEL", "JET FUEL TANK", [0, -1.06, 1.15], 0.33, "#182026", [0, -1, 0], "equipment", w), t.box("JET_FUEL_HATCH", [0, 0, 2.36], [1.3, 0.9, 0.1], "steel", "equipment", w, 0.05);
  const A = -20, d = -11.185, m = 4.6;
  t.box("SIDE_CARGO_DOOR_SEAL", [A, d, m + 2.5], [3.2, 0.065, 5], "dark", "equipment", void 0, 0.21), t.box("SIDE_CARGO_DOOR", [A, d - 0.047, m + 2.5], [3.04, 0.075, 4.85], "white", "equipment", void 0, 0.19);
  const R = new M(t, "SIDE_CARGO_DOOR_HARDWARE", "steel", "equipment");
  for (const o of [0.45, 1.5, 2.8, 4.25])
    for (const i of [-1, 1]) {
      const p = A + i * 1.47;
      R.rod([p, d - 0.14, m + o], [p, d - 0.14, m + o + 0.23], 0.05, void 0, 8), R.rod([p, d - 0.19, m + o + 0.12], [p - i * 0.23, d - 0.19, m + o + 0.12], 0.035, void 0, 6);
    }
  R.rod([A, d - 0.12, m + 0.15], [A, d - 0.12, m + 4.7], 0.014, void 0, 6), R.finish(!0);
  for (const o of [A - 0.52, A + 0.52]) co(t, `SIDE_CARGO_PORTHOLE_${o}`, o, d - 0.1, m + 1.65, 0.29, 0.29, void 0, "equipment");
  [-6.8, -4.9, -3].forEach((o, i) => co(t, `AFT_WORK_CONTROL_${i}`, -30.54, o, 8.2, 1.58, 1.22, [-1, 0, 0], "equipment"));
  const v = new M(t, "HELIDECK_UNDERSIDE_BRACKETS", "white", "equipment");
  for (const o of [-9, -5, 0, 5, 9]) v.rod([-30.2, o, 11.1], [-32, o, 13.25], 0.1, void 0, 8);
  return v.finish(), { cranes: c, radars: s };
}
function yt(t) {
  const c = [];
  for (const s of eo.pods) {
    const r = s.id, f = _o(`POD_${r}`, t.group("propulsion"), s.anchor), e = f.content, n = new M(t, `POD_${r}_STRUT`, "underbody", "propulsion", e);
    n.loft(
      [
        [0.68, 0.3, 0.05],
        [0.58, 0.25, -1.85],
        [0.78, 0.3, -3.15]
      ].map(([d, m, R]) => [[-d, -m, R], [d, -m, R], [d, m, R], [-d, m, R]])
    ), n.finish();
    const l = new M(t, `POD_${r}_BODY`, "underbody", "propulsion", e), u = 32;
    l.loft(
      [
        [-2.3, 0.07],
        [-1.8, 0.5],
        [-1, 0.8],
        [0.7, 0.87],
        [1.6, 0.6],
        [2.2, 0.26]
      ].map(
        ([d, m]) => Array.from({ length: u }, (R, v) => [d, m * Math.cos(D * v / u), -3.15 + m * Math.sin(D * v / u)])
      )
    ), l.finish(!0);
    const h = new M(t, `POD_${r}_COLLAR`, "steel", "propulsion", e);
    h.rod([0, 0, -0.08], [0, 0, 0.05], 0.59, void 0, 40), h.finish(!0);
    const a = _o(`PROP_${r}`, e, [eo.propeller.forward_offset, 0, eo.propeller.axis_z_local]), E = a.content, w = new M(t, `PROP_${r}_HUB`, "steel", "propulsion", E);
    w.rod([-0.2, 0, 0], [0.5, 0, 0], 0.48, 0.3, 32), w.finish(!0);
    const y = new M(t, `PROP_${r}_BLADES`, "steel", "propulsion", E);
    for (let d = 0; d < 4; d++) {
      const m = D * d / 4, R = [
        [0.38, 0.38, 0],
        [0.7, 0.72, 0.04],
        [1.15, 0.94, 0.1],
        [1.65, 0.91, 0.15],
        [2.04, 0.6, 0.18],
        [2.125, 0.055, 0.18]
      ].map(
        ([v, o, i]) => Array.from({ length: 12 }, (p, g) => {
          const T = D * g / 12, x = Math.cos(T) * o / 2, L = Math.sin(T) * 0.065 * (1 - v / 2.4), V = m + i + x / v;
          return [s.spin_sign * x * 0.75 + L, v * Math.cos(V), v * Math.sin(V)];
        })
      );
      y.loft(R);
    }
    y.finish(!0);
    const [_, b, A] = s.anchor;
    c.push({
      id: r,
      spinSign: s.spin_sign,
      podPivot: f.joint,
      propPivot: a.joint,
      pivotSceneM: [b, A, _],
      propSceneM: [b, A + eo.propeller.axis_z_local, _ + eo.propeller.forward_offset]
    });
  }
  return c;
}
function vt(t) {
  const c = t.empty("HELICOPTER", [-23.2, 0, 13.65], "helicopter"), s = [-3.2, -2.6, -2.1, -1.9, -1.1, -0.9, -0.1, 0.1, 0.85, 1.05, 1.6, 1.85, 2.2, 2.55, 2.8, 3.2, 3.35], r = [-3.2, -2, 0, 1.7, 2.8, 3.35], f = ho(r, [0.45, 1.1, 1.15, 1, 0.62, 0.05]), e = ho(r, [0.55, 1.1, 1.13, 0.97, 0.64, 0.15]), n = ho(r, [2.1, 2, 2, 1.93, 1.75, 1.59]), l = 64, u = new M(t, "HELI_FUSELAGE", "white", "helicopter", c);
  u.loft(
    s.map((d) => {
      const m = f(d), R = e(d), v = n(d);
      return Array.from({ length: l }, (o, i) => [d, m * Math.cos(D * i / l), v + R * Math.sin(D * i / l)]);
    })
  );
  const h = u.f.map((d) => {
    let m = 0, R = 0, v = 0;
    for (const p of d)
      m += u.v[p][0], R += u.v[p][1], v += u.v[p][2];
    m /= d.length, R /= d.length, v /= d.length;
    const o = [[-1.9, -1.1], [-0.9, -0.1], [0.1, 0.85], [1.05, 1.6]].some(([p, g]) => p < m && m < g) && v > 1.62 && v < 2.55 && Math.abs(R) > 0.73, i = m > 1.65 && m < 2.56 && v > 1.86 && v < 2.6 && Math.abs(R) > 0.22;
    return o || i ? 2 : v > 2.3 ? 1 : 0;
  });
  t.mesh("HELI_FUSELAGE", u.v, u.f, ["white", "red", "glass"], "helicopter", c, !0, void 0, h);
  const a = new M(t, "HELI_ENGINE_COWL", "red", "helicopter", c);
  for (const d of [-1, 1])
    a.sphere([-0.9, d * 0.48, 3.05], [1.1, 0.39, 0.33]), a.rod([-1.5, d * 0.48, 3], [-2.45, d * 0.48, 2.8], 0.23, 0.19, 24);
  a.finish(!0);
  const E = new M(t, "HELI_TAIL", "white", "helicopter", c);
  E.loft(
    [
      [-2.7, 0.54, 2.25],
      [-5, 0.29, 2.52],
      [-7, 0.17, 2.83]
    ].map(
      ([d, m, R]) => Array.from({ length: l }, (v, o) => [d, m * Math.cos(D * o / l), R + m * Math.sin(D * o / l)])
    )
  ), E.finish(!0), t.plate("HELI_TAIL_FIN", [[-7.2, 0, 2.55], [-7.4, 0, 4.8], [-6.7, 0, 4.55], [-6, 0, 2.7]], 0.12, "white", "helicopter", c), t.plate("HELI_TAILPLANE", [[-6.5, -1.7, 2.78], [-5.75, -1.8, 2.72], [-5.6, 1.8, 2.72], [-6.5, 1.7, 2.78]], 0.07, "white", "helicopter", c);
  for (const d of [-1, 1]) {
    t.textDecal(`HELI_REG_${d}`, "B-70C0", [-5.5, d * 0.32, 2.6], 0.42, "#182026", [0, d, 0], "helicopter", c), t.textDecal(`HELI_CHINARE_${d}`, "CHINARE", [-0.8, d * 1.17, 1.38], 0.24, "#182026", [0, d, 0], "helicopter", c);
    const m = new M(t, `HELI_GEAR_${d}`, "steel", "helicopter", c);
    for (const v of [-1.7, 1.6]) m.rod([v, d * 0.6, 1.35], [v, d * 1.18, 0.44], 0.075, void 0, 10);
    m.finish(!0);
    const R = new M(t, `HELI_WHEEL_${d}`, "rubber", "helicopter", c);
    for (const v of [-1.7, 1.6]) R.rod([v, d * 1.09, 0.35], [v, d * 1.29, 0.35], 0.32, void 0, 24);
    R.finish(!0);
  }
  const w = _o("HELI_MAIN_ROTOR", c, [-0.35, 0, 3.75]), y = w.content, _ = new M(t, "HELI_ROTOR_HUB", "steel", "helicopter", y);
  _.rod([0, 0, -0.45], [0, 0, 0.13], 0.14, void 0, 20), _.torus([0, 0, -0.23], 0.35, 0.07), _.finish(!0);
  const b = new M(t, "HELI_MAIN_BLADES", "white", "helicopter", y);
  for (let d = 0; d < 5; d++) {
    const m = D * d / 5, R = Math.cos(m), v = Math.sin(m), o = [[0.24, -0.13, 0], [5.65, -0.2, -0.11], [5.83, 0.17, -0.1], [0.55, 0.21, 0]];
    b.loft([0, 0.045].map((i) => o.map(([p, g, T]) => [p * R - g * v, p * v + g * R, T + i])));
  }
  b.finish();
  const A = new M(t, "HELI_TAIL_ROTOR", "dark", "helicopter", c);
  for (let d = 0; d < 4; d++) {
    const m = D * d / 4;
    A.rod([-7, 0.18, 3.55], [-7 + 0.82 * Math.cos(m), 0.18, 3.55 + 0.82 * Math.sin(m)], 0.065, void 0, 6);
  }
  return A.finish(), w.joint;
}
const qo = [
  { id: "internal_propulsion_plant", label: "四机柴电电站、变频柜与艏侧推", category: "propulsion", explode: [0, 6, -8] },
  { id: "internal_steering_drive", label: "破冰吊舱回转舵机、滑环与舱内电机", category: "propulsion", explode: [6, 0, -10] },
  { id: "internal_sensors_controller", label: "极地驾驶台 DP/自驾仪与惯导", category: "sensor", explode: [0, 12, 10] },
  { id: "internal_control_wiring", label: "全船控制与高压供电总线", category: "detail", explode: [0, 8, 0] }
];
function Tt(t, c, s) {
  const r = Wo(), f = Ko(t, c, qo), e = s.map((a) => ({
    id: a.id,
    sideKey: a.id === "P" ? "p" : "s",
    podPivot: a.podPivot,
    propPivot: a.propPivot,
    podPos: Io(a.podPivot, t) ?? new S.Vector3(a.id === "P" ? 5 : -5, -2.7, -55),
    propPos: Io(a.propPivot, t) ?? new S.Vector3(a.id === "P" ? 5 : -5, -5.8, -52.6)
  })), n = [], l = [];
  {
    const a = f.get("internal_propulsion_plant");
    for (const E of [-1, 1])
      No(a, [E * 4.2, -1.2, -12], 6, 0.72, r), No(a, [E * 4.2, -1.2, -24.5], 4, 0.72, r);
    Co(a, [0, 0.2, -34.5], [6.4, 2.8, 3.2], r, r.amber);
    for (const E of e) {
      const w = E.podPos.x;
      Co(a, [w, 0.2, -41.5], [2.8, 2.6, 3.6], r, r.teal), Eo(a, [w, -0.1, -45.5], [2.4, 2.2, 2.6], r.copper);
      for (const y of [-0.35, 0, 0.35])
        Y(a, [w + y, 0.2, -46.8], [w + y, E.podPos.y + 4.7, E.podPos.z + 1.9], 0.14, y === 0 ? r.amber : r.copper, void 0, 8);
    }
    Y(a, [-5.4, -3.2, 38], [5.4, -3.2, 38], 1.15, r.steel, void 0, 20), Y(a, [0, -2, 38], [0, 0.6, 38], 0.95, r.copper, void 0, 16);
  }
  {
    const a = f.get("internal_steering_drive");
    for (const E of e) {
      const { x: w, y, z: _ } = E.podPos, b = y + 3.4, A = E.propPos.y - b;
      Do(a, [w, b, _], 2.15, 1.55, 0.75, r.steel, 28), Y(a, [w, y - 0.12, _], [w, b - 0.35, _], 0.78, r.steel, 0.88, 18);
      for (let R = 0; R < 4; R++) {
        const v = R * Math.PI / 2, o = w + 2.15 * Math.cos(v), i = _ + 2.15 * Math.sin(v);
        Y(a, [o, b + 0.3, i], [o, b + 1.65, i], 0.42, r.gold, void 0, 12);
      }
      Do(a, [w, b + 1.4, _], 1.15, 0.92, 1.35, r.steel, 24), Eo(a, [w, b + 1.4, _ + 1.65], [1.2, 1.1, 1.1], r.amber);
      const d = new S.Group();
      d.name = `XL2_INT_POD_YOKE_${E.sideKey}_PIVOT`, d.position.set(w, b, _), a.add(d), Eo(d, [0, 0.22, 0], [0.9, 0.45, 3.6], r.gold);
      for (const R of [0.85, 1.28, 1.7])
        Y(d, [0, R, 0], [0, R + 0.24, 0], 0.76, r.copper, void 0, 20);
      Y(d, [0, A + 0.3, 0], [0, 1.9, 0], 0.32, r.amber, void 0, 14), Y(d, [0, A, -1.2], [0, A, 1.1], 0.56, r.copper, void 0, 20), Y(d, [0, A, -1.4], [0, A, -1.2], 0.4, r.steel, 0.56, 16), n.push({ src: E.podPivot, target: d });
      const m = new S.Group();
      m.name = `XL2_INT_POD_MOTOR_${E.sideKey}_PIVOT`, m.position.set(0, A, 0), d.add(m), Y(m, [0, 0, -1], [0, 0, 1], 0.34, r.gold, void 0, 16), Eo(m, [0, 0, 0], [0.22, 0.78, 1.55], r.teal), Y(m, [0, 0, 1], [0, 0, E.propPos.z - _], 0.22, r.steel, void 0, 14), l.push({ src: E.propPivot, target: m });
    }
  }
  const u = [0, 23, 22], h = [0, 2.2, 2];
  {
    const a = f.get("internal_sensors_controller");
    Xo(a, u, [4.6, 1.8, 2.8], r), jo(a, h, 0.85, r);
    for (const E of e)
      Eo(a, [E.podPos.x, E.podPos.y + 5.6, E.podPos.z + 2.1], [1.1, 0.9, 1.1], r.teal);
  }
  {
    const a = f.get("internal_control_wiring"), E = 3.8;
    Y(a, [1, u[1], u[2]], [1, E, u[2]], 0.2, r.teal, void 0, 8), Y(a, [-1, u[1], u[2]], [-1, E, u[2]], 0.2, r.amber, void 0, 8), Y(a, [1, E, 38], [1, E, -42], 0.2, r.teal, void 0, 8), Y(a, [-1, E, 38], [-1, E, -34.5], 0.2, r.amber, void 0, 8), Y(a, [0, 0.6, 38], [-1, E, 38], 0.18, r.amber, void 0, 8), Y(a, [1, E, h[2]], [0, h[1] + 1.2, h[2]], 0.16, r.teal, void 0, 8);
    for (const w of e)
      Y(a, [1, E, -42], [w.podPos.x, w.podPos.y + 5.6, w.podPos.z + 2.1], 0.16, r.teal, void 0, 8);
  }
  return Jo(c, qo, f), {
    syncFromPivots() {
      for (const a of n) a.target.rotation.y = a.src.rotation.y;
      for (const a of l) a.target.rotation.z = a.src.rotation.z;
    }
  };
}
const xt = [
  { id: "hull", label: "双向破冰船体、W 尾与艏侧推隧道", category: "hull", explode: [0, 0, -4] },
  { id: "superstructure", label: "前倾驾驶室、双烟囱与直升机甲板", category: "superstructure", explode: [0, 0, 8] },
  { id: "equipment", label: "三台吊机、科考绞车、桅杆雷达与救生艇", category: "detail", explode: [0, 8, 5] },
  { id: "propulsion", label: "双全回转吊舱推进器", category: "propulsion", explode: [-8, 0, -4] },
  { id: "helicopter", label: "雪鹰 301 (B-70C0) 极地直升机", category: "detail", explode: [-6, 0, 12] }
];
function Pt(t) {
  const c = new S.Group();
  c.name = "XUE_LONG_2_PURE_CODE";
  const s = Yo("XUE_LONG_2_CONTRACT_FRAME");
  c.add(s);
  const r = new pt(s);
  ht(r), At(r);
  const { cranes: f, radars: e } = St(r), n = yt(r), l = vt(r);
  c.updateMatrixWorld(!0);
  const u = new Zo();
  for (const o of xt) {
    const i = r.componentGroups.get(o.id);
    i && u.register(o.id, o.label, o.category, i, o.explode);
  }
  const h = t?.includeTeachingInternals ? Tt(c, u, n) : null, a = [
    { id: "podPortDeg", label: "左舷吊舱舵角", min: -180, max: 180, step: 5, defaultValue: 0, unit: "°" },
    { id: "podStarboardDeg", label: "右舷吊舱舵角", min: -180, max: 180, step: 5, defaultValue: 0, unit: "°" },
    { id: "craneForeDeg", label: "前吊机回转偏移", min: -60, max: 60, step: 2, defaultValue: 0, unit: "°" },
    { id: "rpmScale", label: "螺旋桨/旋翼/雷达转速", min: 0, max: 2, step: 0.1, defaultValue: 1, unit: "x" }
  ], E = {
    podPortDeg: 0,
    podStarboardDeg: 0,
    craneForeDeg: 0,
    rpmScale: 1
  }, w = () => {
    for (const i of n) {
      const p = i.id === "P" ? E.podPortDeg : E.podStarboardDeg;
      i.podPivot.rotation.y = S.MathUtils.degToRad(p);
    }
    const o = f.find((i) => i.id === "FORE");
    o && (o.node.rotation.y = o.homeRad + S.MathUtils.degToRad(E.craneForeDeg)), h?.syncFromPivots();
  }, y = () => {
    for (const o of f) o.node.rotation.y = o.homeRad;
    for (const o of e) o.rotation.set(0, 0, 0);
    for (const o of n)
      o.podPivot.rotation.set(0, 0, 0), o.propPivot.rotation.set(0, 0, 0);
    l.rotation.set(0, 0, 0), w();
  }, _ = new Qo(E, y);
  for (const o of f)
    _.register({
      id: `crane_${o.id}_slew`,
      label: o.id === "FORE" ? "前吊机回转演示" : o.id === "AFT" ? "艉吊机回转演示" : "科考折臂吊回转演示",
      duration: 6,
      loop: !0,
      apply: (i) => {
        o.node.rotation.y = o.homeRad + S.MathUtils.degToRad(35 * Math.sin(i / 6 * D));
      }
    });
  _.register({
    id: "helicopter_rotor",
    label: "雪鹰直升机主旋翼旋转",
    duration: 2,
    loop: !0,
    apply: (o, i) => {
      l.rotation.y = o / 2 * D * 4 * (i.rpmScale ?? 1);
    }
  });
  for (const o of n)
    _.register({
      id: `pod_${o.id}_azimuth`,
      label: o.id === "P" ? "左舷吊舱全回转转向" : "右舷吊舱全回转转向",
      duration: 6,
      loop: !0,
      apply: (i) => {
        o.podPivot.rotation.y = S.MathUtils.degToRad(40 * Math.sin(i / 6 * D)), h?.syncFromPivots();
      }
    }), _.register({
      id: `propeller_${o.id}_spin`,
      label: o.id === "P" ? "左舷拉进式螺旋桨旋转" : "右舷拉进式螺旋桨旋转",
      duration: 3,
      loop: !0,
      apply: (i, p) => {
        o.propPivot.rotation.z = o.spinSign * (i / 3) * D * 3 * (p.rpmScale ?? 1), h?.syncFromPivots();
      }
    });
  e.forEach((o, i) => {
    _.register({
      id: `radar_${i}_spin`,
      label: `主桅第 ${i + 1} 部雷达旋转`,
      duration: 4,
      loop: !0,
      apply: (p, g) => {
        o.rotation.y = p / 4 * D * (1 + i * 0.25) * (g.rpmScale ?? 1);
      }
    });
  }), _.register({
    id: "all_systems",
    label: "全船系统联合演示（吊舱/雷达/旋翼/吊机）",
    duration: 6,
    loop: !0,
    apply: (o, i) => {
      const p = i.rpmScale ?? 1;
      for (const g of n)
        g.podPivot.rotation.y = S.MathUtils.degToRad(30 * Math.sin(o / 6 * D)), g.propPivot.rotation.z = g.spinSign * (o / 6) * D * 6 * p;
      e.forEach((g, T) => {
        g.rotation.y = o / 6 * D * (2 + T * 0.5) * p;
      }), l.rotation.y = o / 6 * D * 10 * p;
      for (const g of f)
        g.node.rotation.y = g.homeRad + S.MathUtils.degToRad(20 * Math.sin(o / 6 * D));
      h?.syncFromPivots();
    }
  }), _.register({
    id: "explode_demo",
    label: "全组件拆解演示",
    duration: 8,
    loop: !0,
    apply: (o) => u.setExplode(0.5 - 0.5 * Math.cos(o / 8 * D))
  });
  const b = (o, i) => {
    E[o] = i, w();
  }, A = n.map((o) => ({
    id: o.id === "P" ? "POD_P" : "POD_S",
    label: o.id === "P" ? "左舷全回转吊舱桨" : "右舷全回转吊舱桨",
    side: o.id === "P" ? "port" : "starboard",
    azipodSlot: o.id === "P" ? "port" : "starboard",
    kind: "azipod",
    nodeName: `PROP_${o.id}`,
    positionSceneM: o.propSceneM,
    shaftAxisScene: [0, 0, 1],
    diameterM: 4.25,
    immersionM: Math.max(0.5, -o.propSceneM[1]),
    azimuthPivotSceneM: o.pivotSceneM,
    azimuthAxisScene: [0, 1, 0],
    designRpm: 120
  })), m = ko({
    root: c,
    registry: u,
    propulsionAnchors: A,
    channels: ["podPortDeg", "podStarboardDeg", "podPortRpm", "podStarboardRpm", "craneForeDeg", "rpmScale", "heliRotorActive"],
    onChannel: (o, i) => {
      if (o === "podPortDeg" || o === "podStarboardDeg" || o === "craneForeDeg" || o === "rpmScale")
        return b(o, i), !0;
      if (o === "podPortRpm") {
        const p = n.find((g) => g.id === "P");
        return p && (p.propPivot.rotation.z = i), h?.syncFromPivots(), !0;
      }
      if (o === "podStarboardRpm") {
        const p = n.find((g) => g.id === "S");
        return p && (p.propPivot.rotation.z = -i), h?.syncFromPivots(), !0;
      }
      return o === "heliRotorActive" ? (l.rotation.y = i > 0 ? Math.PI * 0.25 : 0, !0) : !1;
    },
    onTelemetry: (o) => {
      const i = typeof o.dtSec == "number" && Number.isFinite(o.dtSec) ? Math.max(0, o.dtSec) : 0, p = o.advancing !== !1, g = o.podPortDeg ?? o.rudderPortDeg ?? o.rudderDeg, T = o.podStarboardDeg ?? o.rudderStarboardDeg ?? o.rudderDeg;
      for (const x of n) {
        const L = x.id === "P" ? g : T;
        typeof L == "number" && Number.isFinite(L) && (x.podPivot.rotation.y = S.MathUtils.degToRad(L));
      }
      if (p && i > 0) {
        const x = typeof o.speedMps == "number" ? o.speedMps / 7.7 * 120 : 0;
        for (const L of n) {
          const V = L.id === "P" ? o.podPortRpm ?? o.propPortRpm ?? o.propRpm ?? x : o.podStarboardRpm ?? o.propStarboardRpm ?? o.propRpm ?? x;
          L.propPivot.rotation.z += L.spinSign * V * (D / 60) * i;
        }
        o.ambientActive !== !1 && e.forEach((L, V) => {
          L.rotation.y += D * (0.28 + V * 0.08) * i;
        }), o.heliRotorActive === !0 && (l.rotation.y += D * 2.5 * i);
      }
      h?.syncFromPivots();
    }
  });
  t?.qualityTier && m.setQualityTier(t.qualityTier);
  const R = () => {
    c.traverse((i) => {
      const p = i;
      p.geometry && p.geometry.dispose();
    }), (/* @__PURE__ */ new Set([...Object.values(r.mats), ...r.extraMaterials])).forEach((i) => {
      const p = i;
      p.map?.dispose(), p.normalMap?.dispose(), p.roughnessMap?.dispose(), p.dispose();
    });
    for (const i of r.extraTextures) i.dispose();
  }, v = {
    metadata: {
      shipId: "xue-long-2",
      title: "雪龙 2 号极地科考破冰船",
      loaM: To.dimensions.loa.value,
      beamM: To.dimensions.moulded_beam.value,
      dwlOffsetM: 0,
      originNote: "+Z Bow, +X Port, +Y Up, DWL Y=0"
    },
    root: c,
    registry: u,
    animator: _,
    rig: m,
    propulsionAnchors: A,
    controls: a,
    controlValues: E,
    setControl: b,
    setExplode: (o) => u.setExplode(o),
    exportGLB: () => ot(v),
    dispose: R
  };
  return v;
}
export {
  Pt as createPureXuelong2Ship
};
