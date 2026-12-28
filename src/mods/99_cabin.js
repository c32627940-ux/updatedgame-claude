/* car interiors: dash, gauges, screen, console, seats, door trim, wheel; plus a real driver's-seat view in first person */
function z6slab(w, h, r, d, bev = 0.01) {
  let s = new ro(),
    a = w / 2 - bev,
    b = h / 2 - bev;
  r = Math.min(r, a, b);
  (s.moveTo(-a + r, -b), s.lineTo(a - r, -b), s.quadraticCurveTo(a, -b, a, -b + r), s.lineTo(a, b - r), s.quadraticCurveTo(a, b, a - r, b), s.lineTo(-a + r, b), s.quadraticCurveTo(-a, b, -a, b - r), s.lineTo(-a, -b + r), s.quadraticCurveTo(-a, -b, -a + r, -b));
  return new Fo(s, { depth: Math.max(0.001, d - bev * 2), bevelEnabled: !0, bevelSize: bev, bevelThickness: bev, bevelSegments: 2, curveSegments: 4 }).translate(0, 0, -d / 2 + bev);
}
var z6cabinLook = [
  { seat: 0x2b2d32, mid: 0x44474e, seam: 0xa8282c, trim: 0x15171a, tm: 0.35 },
  { seat: 0x8c6849, mid: 0xa98662, seam: 0xe0cba6, trim: 0x55301a, tm: 0.05 },
  { seat: 0x611619, mid: 0x84262a, seam: 0xd8d2c8, trim: 0x8d949c, tm: 0.8 },
  { seat: 0x555a62, mid: 0x737983, seam: 0x25282d, trim: 0x2c3036, tm: 0.4 },
];
function z6dash() {
  if (z6dash.v) return z6dash.v;
  let v = { gauge: z6canvas(512, 144, (q) => z6drawGauge(q, 0, 80, 0, `P`)), screen: z6canvas(320, 192, (q) => z6drawScreen(q, `ZONE 6 FM`)) };
  let m = (t) => new hi({ map: t, toneMapped: !1 });
  return ((v.gm = m(v.gauge)), (v.sm = m(v.screen)), (z6dash.v = v));
}
function z6drawGauge(q, mph, fuel, rpm, gear) {
  ((q.fillStyle = `#06080b`), q.fillRect(0, 0, 512, 144), (q.textAlign = `center`), (q.textBaseline = `middle`));
  let dial = (x, v, n, step, name) => {
    ((q.strokeStyle = `#39424d`), (q.lineWidth = 3), q.beginPath(), q.arc(x, 78, 60, 2.36, 7.07), q.stroke());
    for (let i = 0; i <= n; i++) {
      let a = 2.36 + (4.71 * i) / n,
        c = Math.cos(a),
        s = Math.sin(a);
      ((q.strokeStyle = i > n * 0.8 ? `#ff4a3d` : `#e9eef4`), (q.lineWidth = 3), q.beginPath(), q.moveTo(x + c * 59, 78 + s * 59), q.lineTo(x + c * 50, 78 + s * 50), q.stroke());
      ((q.fillStyle = `#cfd7e0`), (q.font = `600 12px Arial, sans-serif`), q.fillText(i * step, x + c * 38, 78 + s * 38));
    }
    let a = 2.36 + 4.71 * Math.min(1, v);
    ((q.strokeStyle = `#ff5a36`), (q.lineWidth = 4), q.beginPath(), q.moveTo(x - Math.cos(a) * 8, 78 - Math.sin(a) * 8), q.lineTo(x + Math.cos(a) * 50, 78 + Math.sin(a) * 50), q.stroke());
    ((q.fillStyle = `#222a33`), q.beginPath(), q.arc(x, 78, 7, 0, 7), q.fill(), (q.fillStyle = `#8f9aa6`), (q.font = `600 11px Arial, sans-serif`), q.fillText(name, x, 122));
  };
  (dial(84, rpm, 8, 1, `x1000 RPM`), dial(428, mph / 140, 7, 20, `MPH`));
  ((q.fillStyle = `#ffffff`), (q.font = `700 54px Arial, sans-serif`), q.fillText(Math.round(mph), 256, 58), (q.font = `600 13px Arial, sans-serif`), (q.fillStyle = `#8f9aa6`), q.fillText(`MPH`, 256, 92));
  ((q.fillStyle = `#4fd0ff`), (q.font = `700 20px Arial, sans-serif`), q.fillText(gear, 256, 18));
  ((q.fillStyle = `#1d242c`), q.fillRect(196, 112, 120, 9), (q.fillStyle = fuel < 18 ? `#ff4a3d` : `#6fe08a`), q.fillRect(196, 112, 1.2 * fuel, 9), (q.fillStyle = `#8f9aa6`), (q.font = `600 11px Arial, sans-serif`), q.fillText(`E`, 186, 117), q.fillText(`F`, 326, 117));
}
function z6drawScreen(q, song, x = 0, z = 0, yaw = 0) {
  ((q.fillStyle = `#0b1016`), q.fillRect(0, 0, 320, 192), q.save(), q.beginPath(), q.rect(8, 28, 190, 156), q.clip(), (q.fillStyle = `#16202a`), q.fillRect(8, 28, 190, 156));
  // the real street grid around the car, heading up
  (q.translate(103, 118), q.rotate(yaw), q.scale(1.15, 1.15), (q.strokeStyle = `#536273`));
  for (let [a, w] of z6cNS) ((q.lineWidth = w * 1.5), q.beginPath(), q.moveTo(a - x, -190 - z), q.lineTo(a - x, 190 - z), q.stroke());
  for (let [a, w] of z6cEW) ((q.lineWidth = w * 1.5), q.beginPath(), q.moveTo(-230 - x, a - z), q.lineTo(230 - x, a - z), q.stroke());
  q.restore();
  ((q.fillStyle = `#35c6ff`), q.beginPath(), q.moveTo(103, 106), q.lineTo(112, 128), q.lineTo(103, 122), q.lineTo(94, 128), q.fill());
  ((q.textAlign = `left`), (q.textBaseline = `middle`), (q.fillStyle = `#e9eef4`), (q.font = `700 14px Arial, sans-serif`), q.fillText(`MAP`, 10, 14), (q.textAlign = `right`), q.fillText(`72°F`, 310, 14));
  ((q.fillStyle = `#1a232d`), q.fillRect(206, 28, 106, 156), (q.fillStyle = `#e2572f`), q.fillRect(218, 38, 82, 66), (q.fillStyle = `#fff1d6`), (q.textAlign = `center`), (q.font = `900 40px Arial, sans-serif`), q.fillText(`Z6`, 259, 72));
  ((q.font = `700 13px Arial, sans-serif`), q.fillText(song, 259, 120), (q.fillStyle = `#3c4855`), q.fillRect(218, 136, 82, 4), (q.fillStyle = `#35c6ff`), q.fillRect(218, 136, 36, 4), (q.fillStyle = `#e9eef4`));
  for (let i of [-1, 1]) (q.beginPath(), q.moveTo(259 + i * 34, 162), q.lineTo(259 + i * 22, 154), q.lineTo(259 + i * 22, 170), q.fill());
  (q.fillRect(253, 154, 4, 16), q.fillRect(261, 154, 4, 16));
}
// c: body group, P: steering wheel group. Same frame as the car: -z ahead, `de` is the belt line, `ge` the roof
function z6cabin(c, P, { style, gold, paint, Te, de, ge, zc, len, Ae, sx }) {
  let truck = style === `box_truck`,
    cop = style === `apd_cruiser`,
    look = z6cabinLook[truck ? 3 : cop ? 0 : gold ? 1 : style === `pickup` ? [1, 3][paint & 1] : [0, 2, 0, 1][(paint >> 3) & 3]],
    D = z6dash(),
    k = z6kit(c),
    W = Te.w0 - 0.12,
    soft = 0x1d1f23,
    hard = 0x121417,
    chr = 0xb4bac2,
    H0 = ge - de,
    tall = Math.min(1.2, H0 / 0.56),
    at = (g, col, x, y, zz, rx = 0, ry = 0, rz = 0, r = 0.72, m = 0.03) => k.add(g, col, x, de + y, zz, rx, ry, rz, r, m);
  // ---- dash
  let f = Te.f0 + 0.3;
  at(z6prof([[f, 0], [f, 0.035], [Ae - 0.1, 0.155], [Ae + 0.07, 0.168], [Ae + 0.165, 0.15], [Ae + 0.195, 0.112], [Ae + 0.165, 0.05], [Ae + 0.13, 0]], 2 * W), soft, 0, 0, 0, 0, 0, 0, 0.85);
  at(new B(2 * W - 0.06, 0.03, 0.014), look.trim, 0, 0.134, Ae + 0.186, 0.42, 0, 0, 0.3, look.tm);
  at(new B(2 * W - 0.06, 0.004, 0.016), chr, 0, 0.116, Ae + 0.2, 0.2, 0, 0, 0.25, 0.85);
  for (let x of [-W + 0.15, W - 0.15, -0.25, 0.25]) {
    (at(z6slab(0.15, 0.056, 0.02, 0.026, 0.006), chr, x, 0.08, Ae + 0.188, 0.28, 0, 0, 0.3, 0.8), at(new B(0.13, 0.04, 0.006), 0x050607, x, 0.08, Ae + 0.2, 0.28));
    for (let j of [-0.011, 0, 0.011]) at(new B(0.126, 0.0035, 0.012), 0x33373d, x, 0.08 + j, Ae + 0.204 + j * -0.29, 0.7);
  }
  // glove box
  at(z6slab(0.4, 0.062, 0.015, 0.01, 0.003), 0x24272b, -sx, 0.035, Ae + 0.168, 0.42);
  at(new B(0.05, 0.01, 0.012), chr, -sx, 0.052, Ae + 0.182, 0.42, 0, 0, 0.3, 0.8);
  // gauge hood
  let arch = new ro();
  (arch.absarc(0, 0, 0.215, 0, Math.PI, !1), arch.lineTo(-0.196, 0), arch.absarc(0, 0, 0.196, Math.PI, 0, !0));
  at(new Fo(arch, { depth: 0.2, bevelEnabled: !1, curveSegments: 14 }).scale(1, 0.6, 1), soft, sx, 0.148, Ae - 0.06, 0, 0, 0, 0.88);
  at(new B(0.4, 0.13, 0.02), 0x07080a, sx, 0.205, Ae - 0.05);
  let pane = (m, w, h, x, y, zz, rx, ry = 0) => {
    let o = new z(new Bo(w, h), m);
    return (o.position.set(x, de + y, zz), (o.rotation.order = `YXZ`), o.rotation.set(rx, ry, 0), c.add(o), o);
  };
  pane(D.gm, 0.37, 0.104, sx, 0.206, Ae + 0.004, -0.16);
  // centre screen on the dash, turned a touch to the driver
  if (!truck) {
    let ry = sx < 0 ? -0.14 : 0.14;
    (at(z6slab(0.3, 0.185, 0.018, 0.022, 0.006), 0x0b0c0e, 0.02, 0.225, Ae + 0.1, -0.16, ry, 0, 0.25, 0.3), pane(D.sm, 0.274, 0.16, 0.0185, 0.2268, Ae + 0.1125, -0.16, ry));
    for (let j of [-1, 1]) at(new V(0.012, 0.013, 0.016, 12), chr, 0.02 + j * 0.13, 0.118, Ae + 0.19, 1.2, 0, 0, 0.3, 0.8);
  }
  // climate knobs
  for (let x of [-0.085, 0, 0.085]) (at(new V(0.021, 0.024, 0.026, 16), 0x17191c, x, 0.066, Ae + 0.19, 1.25, 0, 0, 0.5, 0.2), at(new Uo(0.0225, 0.0022, 6, 18), chr, x, 0.07, Ae + 0.203, -0.32, 0, 0, 0.25, 0.85), at(new B(0.003, 0.014, 0.003), 0xff6a3a, x, 0.075, Ae + 0.205, -0.32));
  // ---- console
  let zA = zc + 0.36;
  at(z6prof([[Ae + 0.14, 0], [Ae + 0.15, 0.05], [Ae + 0.26, 0.075], [zc + 0.02, 0.075], [zc + 0.02, 0]], 0.25), soft, 0, 0, 0, 0, 0, 0, 0.8);
  at(new B(0.2, 0.004, Math.max(0.1, zc - Ae - 0.3)), look.trim, 0, 0.085, (Ae + 0.26 + zc) / 2, 0, 0, 0, 0.28, look.tm);
  at(z6prof([[zc, 0], [zc - 0.01, 0.12], [zc + 0.02, 0.145], [zA - 0.03, 0.145], [zA, 0.12], [zA, 0]], 0.23), look.seat, 0, 0, 0);
  at(new B(0.19, 0.003, 0.003), look.seam, 0, 0.154, zc + 0.04);
  let zs = Ae + 0.36;
  at(z6lathe([[0.058, 0], [0.05, 0.012], [0.032, 0.05], [0.014, 0.075]], 12), 0x202227, 0, 0.085, zs, 0.1, 0, 0, 0.9);
  (at(new V(0.009, 0.011, 0.07, 8), chr, 0, 0.165, zs + 0.008, 0.1, 0, 0, 0.25, 0.9), at(z6lathe([[0, 0], [0.018, 0.002], [0.027, 0.022], [0.028, 0.04], [0.018, 0.056], [0, 0.06]], 14), gold ? 0xd9ab3c : 0x15171a, 0, 0.192, zs + 0.01, 0.1, 0, 0, 0.3, gold ? 0.8 : 0.15));
  for (let x of [-0.052, 0.052]) (at(new Uo(0.039, 0.0045, 6, 20), chr, x, 0.088, zc - 0.09, Math.PI / 2, 0, 0, 0.25, 0.85), at(new V(0.037, 0.037, 0.004, 18), 0x050506, x, 0.087, zc - 0.09));
  // a cup in one of them
  (at(new V(0.032, 0.026, 0.1, 14), 0xefe9dc, -0.052, 0.125, zc - 0.09), at(new V(0.034, 0.034, 0.012, 14), 0x5b2d18, -0.052, 0.178, zc - 0.09), at(new V(0.004, 0.004, 0.09, 6), 0xc62f2a, -0.045, 0.215, zc - 0.09, 0.15, 0, -0.1));
  // ---- seats
  let seat = (x, zz, w, h, head) => {
    let s = new ro(),
      a = w / 2;
    (s.moveTo(-a * 0.86, 0), s.lineTo(a * 0.86, 0), s.quadraticCurveTo(a, h * 0.3, a * 0.98, h * 0.6), s.quadraticCurveTo(a * 0.9, h, a * 0.5, h), s.lineTo(-a * 0.5, h), s.quadraticCurveTo(-a * 0.9, h, -a * 0.98, h * 0.6), s.quadraticCurveTo(-a, h * 0.3, -a * 0.86, 0));
    let tilt = 0.16,
      on2 = (y, d) => [y * Math.cos(tilt) - d * Math.sin(tilt) * -1 * 0, zz + y * Math.sin(tilt) + d];
    at(new Fo(s, { depth: 0.075, bevelEnabled: !0, bevelSize: 0.012, bevelThickness: 0.02, bevelSegments: 3, curveSegments: 7 }), look.seat, x, 0.01, zz - 0.03, tilt, 0, 0, 0.62);
    // padded middle with stitched channels
    for (let j = 0; j < 5; j++) {
      let [y, q] = on2(h * (0.16 + j * 0.155), -0.052);
      (at(z6slab(w * 0.54, h * 0.145, 0.02, 0.026, 0.01), look.mid, x, y, q, tilt, 0, 0, 0.7), at(new B(w * 0.54, 0.0025, 0.006), look.seam, x, y + h * 0.078, q - 0.006, tilt));
    }
    for (let e of [-1, 1]) {
      let [y, q] = on2(h * 0.42, -0.065);
      (at(new Ho(0.05, 12, 10).scale(0.75, (h * 0.36) / 0.05, 0.9), look.seat, x + e * a * 0.76, y, q, tilt, 0, 0, 0.62), at(new B(0.0025, h * 0.6, 0.003), look.seam, x + e * w * 0.285, y, q - 0.012, tilt));
    }
    if (head) {
      let [y, q] = on2(h + 0.075, 0.0);
      at(z6slab(w * 0.5, 0.125, 0.035, 0.08, 0.02), look.seat, x, y, q, tilt - 0.08, 0, 0, 0.62);
      for (let e of [-0.05, 0.05]) at(new V(0.006, 0.006, 0.09, 8), chr, x + e, h + 0.015, zz + h * 0.16, tilt, 0, 0, 0.2, 0.9);
    }
    // cushion
    at(z6prof([[zz - 0.5, 0], [zz - 0.5, 0.045], [zz - 0.46, 0.066], [zz - 0.1, 0.045], [zz - 0.04, 0]], w * 0.94), look.seat, x, 0, 0, 0, 0, 0, 0.62);
    at(z6slab(w * 0.52, 0.34, 0.03, 0.014, 0.006), look.mid, x, 0.064, zz - 0.28, Math.PI / 2 + 0.05, 0, 0, 0.7);
  };
  let fz = zc + 0.12;
  for (let x of [sx, -sx]) seat(x, fz, 0.5, 0.36 * tall, !0);
  if (!truck) {
    let rz = zc + len * 0.42,
      w = (Te.w1 * 2 - 0.16) / 3;
    for (let j of [-1, 0, 1]) seat(j * w, rz, w, 0.3 * tall, j !== 0);
  }
  // belts from the pillar to the buckle
  for (let e of [-1, 1]) {
    let a = new L(e * (Te.w1 - 0.03), de + H0 * 0.72, fz + 0.08),
      b = new L(e * (Math.abs(sx) + 0.24), de + 0.06, fz - 0.02),
      m = a.clone().add(b).multiplyScalar(0.5);
    k.add(new B(0.045, a.distanceTo(b), 0.003), 0x2f3338, m.x, m.y, m.z, 0, 0.5 * e, -Math.atan2(a.x - b.x, a.y - b.y), 0.9, 0);
    at(z6slab(0.05, 0.07, 0.01, 0.018, 0.004), 0x17191c, e * (Te.w1 - 0.035), H0 * 0.72, fz + 0.08);
    // door top, armrest, handle, window switches
    (at(z6prof([[Ae + 0.1, 0], [Ae + 0.12, 0.045], [fz + 0.1, 0.045], [fz + 0.16, 0]], 0.09), look.seat, e * (W + 0.02), 0, 0), at(new B(0.006, 0.006, fz - Ae - 0.1), look.seam, e * (W - 0.03), 0.052, (fz + Ae) / 2 + 0.1));
    (at(new B(0.055, 0.006, 0.15), 0x0c0d0f, e * (W + 0.015), 0.056, Ae + 0.34), at(z6slab(0.012, 0.022, 0.005, 0.1, 0.004), chr, e * (W - 0.04), 0.03, Ae + 0.27, 0, 0, 0, 0.25, 0.85));
    for (let j of [-0.04, 0, 0.04]) at(new B(0.02, 0.008, 0.022), 0x2b2f35, e * (W + 0.015), 0.061, Ae + 0.34 + j);
    // visor
    at(z6slab(0.34, 0.12, 0.025, 0.012, 0.005), 0x3b3f45, e * 0.36, Te.y1 - de - 0.014, Te.f1 + 0.17, Math.PI / 2 - 0.06, 0, 0, 0.9);
  }
  // mirror, stalk and something hanging off it
  let mz = zc - len * 0.45 + 0.04;
  (at(z6slab(0.25, 0.068, 0.028, 0.03, 0.01), 0x101114, 0, H0 - 0.13, mz, 0.12, 0, 0, 0.5), at(z6slab(0.23, 0.052, 0.022, 0.004, 0.001), 0x8fa0b2, 0, H0 - 0.13, mz + 0.017, 0.12, 0, 0, 0.06, 1), at(new V(0.008, 0.01, 0.08, 8), 0x101114, 0, H0 - 0.08, mz - 0.02));
  if (!cop && !truck) {
    let p = new ro();
    (p.moveTo(0, -0.03), p.bezierCurveTo(-0.045, -0.02, -0.04, 0.03, -0.004, 0.022), p.bezierCurveTo(0.04, 0.034, 0.045, -0.018, 0, -0.03));
    (at(new Fo(p, { depth: 0.003, bevelEnabled: !1, curveSegments: 8 }), 0xf08a4b, 0.03, H0 - 0.25, mz + 0.03), at(z6slab(0.026, 0.012, 0.005, 0.003, 0.001), 0x4d9a3f, 0.04, H0 - 0.222, mz + 0.03, 0, 0, 0.4), at(new V(0.0012, 0.0012, 0.08, 4), 0xe8e2d4, 0.03, H0 - 0.19, mz + 0.03));
  }
  let lamp = new z(new B(0.12, 0.008, 0.05), z6lampLens());
  (lamp.position.set(0, Te.y1 - 0.02, zc - 0.15), c.add(lamp));
  if (cop) {
    // laptop on a stand, radio handset, cage
    (at(new V(0.015, 0.015, 0.1, 8), 0x2a2d32, 0.02, 0.12, zc - 0.22), at(z6slab(0.26, 0.17, 0.012, 0.018, 0.005), 0x22252a, 0.02, 0.18, zc - 0.2, Math.PI / 2, 0.25), at(z6slab(0.26, 0.17, 0.012, 0.012, 0.004), 0x22252a, 0, 0.265, zc - 0.3, -0.3, sx < 0 ? -0.25 : 0.25), pane(D.sm, 0.23, 0.14, 0, 0.265, zc - 0.291, -0.3, sx < 0 ? -0.25 : 0.25));
    let cz = fz + 0.2,
      cw = Te.w1 * 1.75;
    for (let j = 0; j <= 14; j++) at(new V(0.005, 0.005, H0 - 0.08, 5), 0x3a3e44, -cw / 2 + (cw * j) / 14, (H0 - 0.08) / 2, cz, 0, 0, 0, 0.5, 0.6);
    for (let y of [0.02, 0.18, 0.34, H0 - 0.08]) at(new B(cw, 0.018, 0.018), 0x2a2d32, 0, y, cz, 0, 0, 0, 0.5, 0.6);
  }
  // column and stalks
  (at(new V(0.036, 0.05, 0.2, 14), soft, sx, 0.125, Ae + 0.15, 1.22), at(new V(0.006, 0.008, 0.15, 8), 0x17191c, sx - 0.1, 0.15, Ae + 0.2, 0, 0, 1.4), at(new V(0.006, 0.008, 0.15, 8), 0x17191c, sx + 0.1, 0.15, Ae + 0.2, 0, 0, -1.4));
  k.done(!1);
  // ---- wheel
  let w = z6kit(P),
    rim = gold ? 0x6d4022 : 0x17191c;
  w.add(new Uo(0.165, 0.0165, 10, 36), rim, 0, 0, 0, 0, 0, 0, 0.55);
  for (let [a, b] of [[0.5, 0.95], [2.2, 2.65]]) w.add(new Uo(0.165, 0.0185, 10, 8, b - a), look.seat, 0, 0, 0, 0, 0, a - 0.2, 0.6);
  for (let [a, l] of [[0.1, 0.105], [Math.PI - 0.1, 0.105], [-Math.PI / 2, 0.105]]) w.add(z6slab(l, 0.036, 0.01, 0.016, 0.005), chr, Math.cos(a) * 0.105, Math.sin(a) * 0.105 - 0.005, 0.002, 0, 0, a, 0.3, 0.75);
  (w.add(z6slab(0.135, 0.1, 0.035, 0.045, 0.014), 0x1b1d21, 0, -0.004, 0.006, 0, 0, 0, 0.7), w.add(new V(0.019, 0.019, 0.004, 18), gold ? 0xd9ab3c : chr, 0, 0.002, 0.0295, Math.PI / 2, 0, 0, 0.25, 0.85), w.add(new Uo(0.02, 0.0018, 6, 18), look.seam, 0, 0.002, 0.03, 0, 0, 0, 0.4, 0.3));
  for (let e of [-1, 1]) for (let j of [-1, 1]) w.add(new B(0.016, 0.009, 0.008), 0x3a3f46, e * 0.094, 0.003 + j * 0.0075, 0.012);
  w.done(!1);
}
/* ---- sitting in it: first person puts you in the driver's seat ---- */
function z6cockpit(G, sx, sy, e) {
  let t = G.perspective === `fps` && !G.activeCutscene && !G.inPrison ? G.drivingVehicle : null,
    S = (G.z6seat ??= {}),
    rig = t?.rig;
  if (S.in && S.in !== t) {
    // back out: everything as it was
    (S.in.driverMesh && (S.in.driverMesh.visible = !0), S.arms?.parent?.remove(S.arms), S.glass?.forEach(([m, o]) => (m.opacity = o)), (G.fpsViewHolder.visible = !0), (S.in = null));
  }
  if (!rig) return !1;
  let body = rig.bodyTiltGroup;
  if (S.in !== t) {
    ((S.in = t), (S.glass = []), (G.vehicleCamYawOffset = 0), (G.vehicleCamPitch = 0.14));
    t.group.traverse((o) => o.isMesh && o.material?.transparent && o.material.userData?.z6glass && !S.glass.some((g) => g[0] === o.material) && S.glass.push([o.material, o.material.opacity]));
    S.arms ??= z6wheelArms(G);
    (S.arms.position.set(rig.driverSeatX, rig.steerWheel.position.y, rig.steerWheel.position.z), body.add(S.arms));
  }
  for (let [m] of S.glass) m.opacity = 0.16;
  t.driverMesh && (t.driverMesh.visible = !1);
  ((G.fpsViewHolder.visible = !1), (S.arms.rotation.z = t.steerAngle * 0.8));
  body.updateWorldMatrix(!0, !1);
  // the mouse turns your head; leaning with it a little when you look back
  let look = G.vehicleCamYawOffset,
    ca = Math.cos(look),
    sa = Math.sin(look);
  body.localToWorld(G.camera.position.set(rig.driverSeatX + sx * 0.5 - sa * 0.05, rig.z6eye + sy * 0.5, rig.steerWheel.position.z + 0.37));
  G.camera.rotation.order = `YXZ`;
  G.camera.rotation.set(0.1 - G.vehicleCamPitch + t.group.rotation.x * ca + t.group.rotation.z * sa, t.yaw + look, t.group.rotation.z * ca - t.group.rotation.x * sa + t.rollTilt * 0.5);
  G.camera.updateMatrixWorld();
  if ((S.t = (S.t ?? 0) - e) <= 0) {
    S.t = 0.09;
    let D = z6dash(),
      v = Math.abs(t.curSpeed) * 2.237,
      g = v < 1 ? 0 : Math.min(6, 1 + Math.floor(v / 22));
    z6drawGauge(D.gauge.image.getContext(`2d`), v, t.fuel, g ? 0.22 + 0.6 * ((v - (g - 1) * 22) / 22) * (g === 6 ? 0.6 : 1) : 0.1, t.curSpeed < -0.3 ? `R` : g ? `D` + g : `P`);
    D.gauge.needsUpdate = !0;
    (S.n = (S.n ?? 0) + 1) % 3 === 0 && (z6drawScreen(D.screen.image.getContext(`2d`), `ZONE 6 FM`, t.x, t.z, t.yaw), (D.screen.needsUpdate = !0));
  }
  return !0;
}
// your forearms and hands on the wheel, built like the drivers' arms
function z6wheelArms(G) {
  let g = new R(),
    u = rg(),
    skin = new es({ userData: { skin: !0 }, color: ag[0], roughness: 0.6, metalness: 0, normalMap: u.skinNormal, normalScale: new I(0.32, 0.32), envMapIntensity: 0.32 }),
    sleeve = new es({ color: gd[G.playerGang].primaryColor, roughness: 0.88, metalness: 0, normalMap: u.denimNormal, normalScale: new I(0.65, 0.65), envMapIntensity: 0.28 });
  for (let e of [-1, 1]) qg(g, e, new L(e * 0.23, -0.1, 0.42), new L(e * 0.158, 0.03, 0.02), 0.86, skin, sleeve, !1);
  return g;
}
