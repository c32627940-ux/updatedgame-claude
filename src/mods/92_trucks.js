/* food trucks: step van with an open serving hatch, lit kitchen, menu board and roof sign. +z is the serving side, +x the nose */
function z6truckArt(q, x, y, s, kind) {
  (q.save(), q.translate(x, y), q.scale(s, s), (q.lineJoin = `round`), (q.lineWidth = 5), (q.strokeStyle = `#1b1410`));
  let blob = (c, f) => ((q.fillStyle = c), q.beginPath(), f(), q.closePath(), q.fill(), q.stroke());
  if (kind === `taco`) {
    blob(`#d9992f`, () => q.arc(6, 30, 78, Math.PI, 0));
    for (let i = 0; i < 9; i++) blob([`#5f9a34`, `#c23b22`, `#f1e2b0`][i % 3], () => q.arc(-62 + i * 15.5, 30 - Math.sqrt(Math.max(0, 74 * 74 - (-62 + i * 15.5) ** 2)) * 0.98, 13, 0, 7));
    blob(`#f0b94a`, () => q.arc(0, 40, 78, Math.PI, 0));
    q.fillStyle = `#c98a26`;
    for (let i = 0; i < 14; i++) (q.beginPath(), q.arc(-55 + ((i * 37) % 110), 30 - ((i * 23) % 44), 2.6, 0, 7), q.fill());
  } else if (kind === `burger`) {
    blob(`#d08a35`, () => (q.moveTo(-70, 38), q.lineTo(70, 38), q.quadraticCurveTo(72, 66, 50, 66), q.lineTo(-50, 66), q.quadraticCurveTo(-72, 66, -70, 38)));
    blob(`#5b2c14`, () => q.rect(-74, 18, 148, 20));
    blob(`#f3b61f`, () => (q.moveTo(-76, 8), q.lineTo(76, 8), q.lineTo(52, 18), q.lineTo(30, 32), q.lineTo(8, 18), q.lineTo(-76, 18)));
    blob(`#c8321e`, () => q.rect(-68, -4, 136, 12));
    blob(`#6aa52f`, () => (q.moveTo(-78, -4), [0, 1, 2, 3, 4, 5].forEach((i) => q.quadraticCurveTo(-65 + i * 26, i & 1 ? 6 : 10, -52 + i * 26, -4)), q.lineTo(74, -14), q.lineTo(-74, -14)));
    blob(`#e09a3e`, () => (q.moveTo(-72, -14), q.bezierCurveTo(-72, -82, 72, -82, 72, -14)));
    q.fillStyle = `#fff0cc`;
    for (let [a, b] of [[-36, -40], [-12, -52], [14, -44], [38, -36], [0, -32], [-20, -30]]) (q.beginPath(), q.ellipse(a, b, 5, 3, 0.4, 0, 7), q.fill());
  } else {
    for (let [dx, dy, r, k] of [[6, -6, 0.75, 1.65]]) {
      (q.save(), q.translate(dx, dy), q.rotate(r), q.scale(k, k), (q.lineWidth = 3.4));
      blob(`#efe3c6`, () => (q.moveTo(-6, 20), q.lineTo(-8, 52), q.arc(-6, 56, 8, 0, 7), q.arc(7, 56, 8, 0, 7), q.lineTo(6, 20)));
      blob(`#b8531c`, () => (q.moveTo(-8, 30), q.bezierCurveTo(-48, 4, -30, -46, 2, -44), q.bezierCurveTo(36, -42, 44, 6, 8, 30)));
      ((q.strokeStyle = `#e8913f`), q.beginPath(), q.arc(-4, -12, 18, 3.4, 4.8), q.stroke(), (q.strokeStyle = `#1b1410`), q.restore());
    }
  }
  q.restore();
}
function z6foodTruck(u, lit, o) {
  let k = z6kit(u),
    steel = 0x9ea3a5,
    dark = 0x1c1f22,
    body = o.body,
    P = (w, h, d, x, y, z0, c = body, r = 0.42, m = 0.12) => k.add(new B(w, h, d), c, x, y, z0, 0, 0, 0, r, m),
    // side silhouette pushed across the truck's width
    sil = (pts, d) => {
      let s = new ro();
      (s.moveTo(...pts[0]), pts.slice(1).forEach((p) => s.lineTo(...p)), s.closePath());
      return new Fo(s, { depth: d, bevelEnabled: !0, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 2 }).translate(0, 0, -d / 2);
    };
  // shell, built round a real opening
  P(6.4, 0.8, 0.06, -0.4, 0.96, 1.2);
  P(6.4, 0.6, 0.06, -0.4, 2.68, 1.2);
  P(1.1, 1.02, 0.06, -3.05, 1.87, 1.2);
  P(1.5, 1.02, 0.06, 2.05, 1.87, 1.2);
  P(6.4, 2.42, 0.06, -0.4, 1.77, -1.2);
  P(0.06, 2.42, 2.4, -3.57, 1.77, 0);
  P(6.36, 0.08, 2.4, -0.4, 0.6, 0, 0x6e7274, 0.6);
  k.add(z6prof([[-1.23, 2.95], [-1.21, 3.03], [-1.1, 3.08], [1.1, 3.08], [1.21, 3.03], [1.23, 2.95]], 6.42), 0xd9d6cc, -0.4, 0, 0, 0, 0, 0, 0.5, 0.1);
  k.add(sil([[2.78, 0.58], [4.3, 0.58], [4.38, 1.3], [4.16, 1.46], [3.72, 2.7], [3.5, 2.98], [2.78, 3.05]], 2.38), body, 0, 0, 0, 0, 0, 0, 0.42, 0.12);
  // colour band and rub rails
  for (let s of [-1, 1]) (P(6.42, 0.24, 0.02, -0.4, 0.86, s * 1.24, o.acc, 0.45), P(6.44, 0.035, 0.05, -0.4, 1.0, s * 1.24, steel, 0.35, 0.7), P(6.44, 0.05, 0.05, -0.4, 0.6, s * 1.24, dark, 0.7));
  // cab glass, doors, mirrors
  let gl = 0x0d1317;
  k.add(new B(0.03, 1.2, 2.06), 0x07090b, 3.975, 2.09, 0, 0, 0, 0.342, 0.28, 0);
  P(0.035, 0.05, 0.05, 4.02, 2.05, 0, dark);
  for (let s of [-1, 1]) {
    k.add(sil([[2.98, 1.55], [4.0, 1.55], [3.66, 2.55], [2.98, 2.55]], 0.01), gl, 0, 0, s * 1.215, 0, 0, 0, 0.08, 0.4);
    (P(0.016, 1.9, 0.012, 2.9, 1.65, s * 1.224, 0x15171a, 0.8), P(0.13, 0.03, 0.03, 3.06, 1.38, s * 1.245, steel, 0.3, 0.8));
    (P(0.04, 0.04, 0.26, 3.9, 2.02, s * 1.34, dark), P(0.1, 0.36, 0.2, 3.9, 2.0, s * 1.52, dark, 0.4), P(0.012, 0.3, 0.15, 3.845, 2.0, s * 1.52, 0x9fb0b8, 0.05, 0.9));
    // lamps
    k.add(new V(0.13, 0.13, 0.06, 20), 0xc9ced0, 4.38, 0.98, s * 0.86, 0, 0, Math.PI / 2, 0.25, 0.8);
    k.add(new V(0.105, 0.105, 0.07, 20), 0xfff4d8, 4.39, 0.98, s * 0.86, 0, 0, Math.PI / 2, 0.15);
    (P(0.05, 0.08, 0.14, 4.39, 0.76, s * 0.88, 0xe08a1c, 0.3), P(0.04, 0.22, 0.13, -3.62, 1.12, s * 1.06, 0xa3150f, 0.3));
  }
  // grille, bumpers, plate, wipers
  P(0.03, 0.44, 1.2, 4.38, 0.98, 0, dark, 0.6);
  for (let i = 0; i < 5; i++) P(0.04, 0.03, 1.2, 4.4, 0.82 + i * 0.08, 0, steel, 0.3, 0.8);
  (P(0.16, 0.2, 2.4, 4.46, 0.52, 0, steel, 0.32, 0.75), P(0.16, 0.16, 2.4, -3.72, 0.52, 0, steel, 0.32, 0.75), P(0.02, 0.15, 0.3, 4.55, 0.54, 0, 0xe6e2d6));
  for (let z0 of [-0.45, 0.45]) k.add(new B(0.02, 0.5, 0.025), dark, 4.12, 1.76, z0, z0 > 0 ? 0.5 : 0.5, 0, 0.342, 0.7);
  // rear door
  (P(0.03, 1.95, 0.95, -3.61, 1.72, 0, 0xd9d6cc, 0.5), P(0.03, 0.5, 0.6, -3.625, 2.25, 0, gl, 0.08, 0.4), P(0.05, 0.18, 0.04, -3.64, 1.6, 0.36, steel, 0.3, 0.8), P(0.36, 0.05, 0.9, -3.9, 0.42, 0, steel, 0.5, 0.6));
  // wheels in dark arches
  for (let x of [-2.2, 3.0])
    for (let s of [-1, 1]) {
      k.add(new Uo(0.54, 0.05, 8, 20, Math.PI), dark, x, 0.46, s * 1.225, 0, 0, 0, 0.85);
      k.add(new Aa(0.53, 24, 0, Math.PI), 0x08090a, x, 0.46, s * 1.237, 0, s < 0 ? Math.PI : 0, 0, 1);
      k.add(z6lathe([[0.27, -0.14], [0.41, -0.14], [0.455, -0.1], [0.46, 0], [0.455, 0.1], [0.41, 0.14], [0.27, 0.14]], 28), 0x141516, x, 0.46, s * 1.2, Math.PI / 2, 0, 0, 0.92);
      k.add(z6lathe([[0.285, -0.1], [0.285, 0.12], [0.25, 0.09], [0.2, 0.03], [0.11, 0.04], [0.09, 0.08], [0, 0.085]], 24), 0xb9bdbf, x, 0.46, s * 1.2, (s * Math.PI) / 2, 0, 0, 0.35, 0.75);
      for (let i = 0; i < 6; i++) k.add(new V(0.014, 0.014, 0.03, 6), 0x55595c, x + Math.cos(i * 1.047) * 0.15, 0.46 + Math.sin(i * 1.047) * 0.15, s * 1.235, Math.PI / 2, 0, 0, 0.4, 0.7);
    }
  // serving counter, napkins, sauces
  (P(3.8, 0.04, 0.46, -0.6, 1.36, 1.42, steel, 0.28, 0.75), P(3.8, 0.05, 0.02, -0.6, 1.34, 1.65, steel, 0.3, 0.75));
  for (let x of [-2.2, -0.6, 1.0]) k.add(new B(0.03, 0.03, 0.46), steel, x, 1.2, 1.4, -0.7, 0, 0, 0.35, 0.7);
  P(0.16, 0.13, 0.11, 0.85, 1.445, 1.42, 0x2a2d30, 0.4, 0.4);
  P(0.12, 0.05, 0.08, 0.85, 1.52, 1.42, 0xf0ede4, 0.9);
  [0xa81c12, 0xd8a014, 0xb8451a, 0xe9e4d4].forEach((c, i) => (k.add(new V(0.028, 0.032, 0.15, 12), c, 0.42 + i * 0.085, 1.455, 1.44, 0, 0, 0, 0.35), k.add(new ja(0.018, 0.06, 10), c, 0.42 + i * 0.085, 1.56, 1.44, 0, 0, 0, 0.35)));
  // two finished orders
  for (let x of [-1.6, -1.1]) {
    k.add(new B(0.26, 0.05, 0.18), 0xb3231a, x, 1.405, 1.43, 0, 0.12, 0, 0.6);
    if (o.kind === `burger`) {
      (k.add(new Ho(0.062, 14, 8, 0, 7, 0, Math.PI / 2), 0xc98a3c, x - 0.05, 1.475, 1.43, 0, 0, 0, 0.55), k.add(new V(0.064, 0.064, 0.016, 14), 0x5a9a34, x - 0.05, 1.468, 1.43, 0, 0, 0, 0.7), k.add(new V(0.06, 0.06, 0.022, 14), 0x4a2412, x - 0.05, 1.45, 1.43, 0, 0, 0, 0.8), k.add(new V(0.06, 0.055, 0.02, 14), 0xc98a3c, x - 0.05, 1.432, 1.43, 0, 0, 0, 0.6));
      for (let i = 0; i < 9; i++) k.add(new B(0.012, 0.012, 0.085), 0xe5b445, x + 0.055 + (i % 3) * 0.02, 1.437 + (i % 4) * 0.008, 1.43, 0, i * 0.7, 0, 0.7);
      continue;
    }
    for (let i = 0; i < 5; i++) o.kind === `taco` ? k.add(new V(0.05, 0.05, 0.025, 12, 1, !1, 0, Math.PI), 0xe0a63c, x - 0.09 + i * 0.045, 1.43, 1.43, 0, 0, Math.PI / 2, 0.8) : k.add(new Ho(0.036, 8, 6), 0xa9501d, x - 0.08 + (i % 3) * 0.075, 1.445, 1.39 + (i > 2 ? 0.075 : 0), 0, 0, 0, 0.45);
  }
  // hatch, held up on two struts
  k.add(new B(3.86, 0.05, 1.05), 0xd9d6cc, -0.6, 2.6, 1.68, -0.3, 0, 0, 0.5);
  for (let x of [-2.45, 1.25]) k.add(new V(0.014, 0.014, 0.95, 8), steel, x, 2.3, 1.62, 1.02, 0, 0, 0.3, 0.8);
  // roof: fan, vent, generator box; gas bottles at the back
  (k.add(new V(0.2, 0.24, 0.24, 16), steel, -2.6, 3.2, -0.5, 0, 0, 0, 0.45, 0.6), k.add(new V(0.3, 0.3, 0.05, 16), steel, -2.6, 3.36, -0.5, 0, 0, 0, 0.45, 0.6), P(0.8, 0.24, 0.6, 1.6, 3.2, -0.45, 0xc6c3b8, 0.6));
  for (let z0 of [-0.86, 0.86]) k.add(z6lathe([[0, 0], [0.13, 0.01], [0.15, 0.06], [0.15, 0.42], [0.1, 0.5], [0.035, 0.53], [0.035, 0.6], [0, 0.6]], 16), 0xd8d5cb, -3.86, 0.6, z0, 0, 0, 0, 0.4, 0.2);
  let from = u.children.length;
  k.done();
  let shell = u.children.slice(from);
  // kitchen: its own warm light, so the window reads at night
  let g = new R(),
    n = z6kit(g),
    I2 = (w, h, d, x, y, z0, c, r = 0.35, m = 0.5) => n.add(new B(w, h, d), c, x, y, z0, 0, 0, 0, r, m);
  (I2(6.2, 2.25, 0.02, -0.4, 1.78, -1.16, 0xaeb2b2, 0.4, 0.35), I2(0.02, 2.25, 2.3, 2.74, 1.78, 0, 0xaeb2b2, 0.4, 0.35), I2(0.02, 2.25, 2.3, -3.52, 1.78, 0, 0xaeb2b2, 0.4, 0.35), I2(6.2, 0.02, 2.3, -0.4, 2.93, 0, 0xd2d0c6, 0.8, 0));
  for (let i = 0; i < 6; i++) I2(0.012, 2.2, 0.01, -3 + i, 1.78, -1.145, 0x7d8182);
  (I2(4.6, 0.86, 0.6, -0.5, 1.07, -0.84, 0x8d9294), I2(4.7, 0.04, 0.66, -0.5, 1.52, -0.82, 0xc3c7c8, 0.25, 0.7), I2(2.0, 0.36, 0.7, -1.3, 2.6, -0.78, 0x9da1a2));
  for (let i = 0; i < 2; i++) {
    // fryer baskets or the griddle with its shells
    (I2(0.44, 0.05, 0.44, -1.6 + i * 0.6, 1.55, -0.82, 0x2a2119, 0.3, 0.2), I2(0.36, 0.12, 0.34, -1.6 + i * 0.6, 1.62, -0.82, 0x8b9092, 0.4, 0.7), n.add(new V(0.012, 0.012, 0.3, 6), 0x26282a, -1.6 + i * 0.6, 1.7, -0.56, 1.2, 0, 0, 0.7, 0));
    for (let j = 0; j < 6; j++) n.add(new Ho(0.05, 8, 6), o.kind === `taco` ? 0xd9a13a : o.kind === `burger` ? 0x4a2412 : 0xb05a20, -1.72 + i * 0.6 + (j % 3) * 0.11, 1.69, -0.9 + (j > 2 ? 0.13 : 0), 0, 0, 0, 0.6, 0);
  }
  I2(3.0, 0.03, 0.26, 0.9, 2.25, -1.0, 0xb9bdbe, 0.3, 0.7);
  for (let i = 0; i < 13; i++) i % 4 === 3 ? n.add(new V(0.055, 0.04, 0.3, 12), 0xeeeae0, -0.4 + i * 0.21, 2.41, -1.0, 0, 0, 0, 0.8, 0) : n.add(new V(0.045, 0.045, 0.2, 12), [0xb0281a, 0xd9a31c, 0x3f6d2c, 0x7a3b1c][i % 4 ^ (i >> 2) % 4], -0.4 + i * 0.21, 2.365, -1.0, 0, 0, 0, 0.4, 0.1);
  // order tickets on a rail
  I2(1.4, 0.03, 0.03, 0.2, 2.34, 1.1, 0xb9bdbe);
  for (let i = 0; i < 6; i++) I2(0.09, 0.17 + (i % 3) * 0.03, 0.004, -0.35 + i * 0.21, 2.24, 1.11, 0xf3efe2, 0.9, 0);
  n.done(!1);
  for (let c of g.children) {
    let m = (c.material = c.material.clone());
    (m.emissive.copy(m.color), (m.emissiveIntensity = 0.055), m.emissive.multiply(new Bn(0xffdca6)), m.color.multiplyScalar(0.62), (m.userData.emissiveScale = 0.5), lit.push(m));
  }
  let tube = new H({ color: 0xfff1d2, emissive: 0xffe6b8, emissiveIntensity: 1.1, roughness: 0.4 });
  ((tube.userData.emissiveScale = 1.4), lit.push(tube));
  for (let x of [-1.7, 0.5]) z6decalBox(g, tube, 1.3, 0.04, 0.12, x, 2.9, 0.35);
  // string of bulbs along the hatch
  for (let i = 0; i < 10; i++) {
    let b = new z(new Ho(0.032, 8, 6), tube);
    (b.position.set(-2.4 + i * 0.4, 2.36 - Math.sin((i / 9) * Math.PI * 3) ** 2 * 0.05, 2.17), g.add(b));
  }
  u.add(g);
  // painted graphics
  let ink = (w, h, fn, e = 0) => {
      let t = z6canvas(w, h, fn);
      // no glow: paint on the panel itself, cut out round its edges
      return new H(e ? { map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: e, roughness: 0.55 } : { map: t, roughness: 0.5, alphaTest: 0.45, polygonOffset: !0, polygonOffsetFactor: -2 });
    },
    hex = (c) => `#` + c.toString(16).padStart(6, `0`),
    menu = ink(384, 384, (q, w, h) => {
      ((q.fillStyle = `#17191a`), q.fillRect(0, 0, w, h), (q.strokeStyle = hex(o.acc)), (q.lineWidth = 10), q.strokeRect(8, 8, w - 16, h - 16));
      ((q.textAlign = `center`), (q.fillStyle = hex(o.acc)), (q.font = `900 52px Impact, "DejaVu Sans Condensed", sans-serif`), q.fillText(`MENU`, w / 2, 66));
      q.font = `700 25px "DM Sans", Arial, sans-serif`;
      o.menu.forEach(([a, b], i) => ((q.fillStyle = `#f4efe0`), (q.textAlign = `left`), q.fillText(a, 28, 118 + i * 46), (q.fillStyle = hex(o.acc)), (q.textAlign = `right`), q.fillText(b, w - 28, 118 + i * 46)));
    }, 0.3),
    art = ink(384, 256, (q, w, h) => ((q.fillStyle = hex(o.acc)), q.beginPath(), q.arc(w / 2, h / 2, 112, 0, 7), q.fill(), z6truckArt(q, w / 2, h / 2, 1.05, o.kind))),
    wrap = ink(1536, 384, (q, w, h) => {
      ((q.fillStyle = hex(o.acc)), q.beginPath(), q.moveTo(0, h), q.bezierCurveTo(w * 0.3, h * 0.55, w * 0.6, h * 1.1, w, h * 0.6), q.lineTo(w, h), q.fill());
      (z6truckArt(q, 190, 185, 1.55, o.kind), (q.textAlign = `center`), (q.textBaseline = `middle`), z6tfit(q, o.title, 190, w - 440, (n) => `900 ${n}px Impact, "DejaVu Sans Condensed", sans-serif`));
      ((q.fillStyle = `#15120f`), q.fillText(o.title, w / 2 + 160, 168), (q.fillStyle = `#fff6e2`), q.fillText(o.title, w / 2 + 154, 160));
      (z6tfit(q, o.sub, 54, w - 480, (n) => `700 ${n}px "DM Sans", Arial, sans-serif`), q.fillText(o.sub, w / 2 + 154, 285));
    });
  (z6decal(u, menu, 0.94, 0.94, -3.05, 1.87, 1.236), z6decal(u, art, 1.4, 0.93, 2.03, 1.9, 1.236), z6decal(u, wrap, 5.9, 1.475, -0.45, 1.95, -1.236, Math.PI));
  let st = ink(512, 64, (q, w, h) => {
    for (let i = 0; i < 16; i++) ((q.fillStyle = i & 1 ? `#f1ead8` : hex(o.acc)), q.fillRect(i * 32, 0, 32, h));
  });
  z6decal(u, st, 3.86, 0.2, -0.6, 2.37, 2.19);
  let sg = z6sign({ title: o.title, sub: o.sub, bg: o.sbg, fg: `#fff4da`, acc: o.acc }, 4.2, 0.92, lit, !1);
  (sg.position.set(-0.5, 3.6, 0.7), u.add(sg));
  return shell;
}
function z6decalBox(g, m, w, h, d, x, y, zz) {
  let b = new z(new B(w, h, d), m);
  (b.position.set(x, y, zz), g.add(b));
}
