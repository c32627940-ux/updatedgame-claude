/* street props and signs: modelled furniture and dimensional sign cabinets.
   One mesh per colour (plain materials), so the city batcher folds them all together. */

function z6kit(root) {
  let by = new Map(),
    m4 = new Nn();
  return {
    // c: colour, r: roughness, m: metalness
    add(geo, c, x = 0, y = 0, zz = 0, rx = 0, ry = 0, rz = 0, r = 0.6, m = 0.05) {
      (m4.position.set(x, y, zz), m4.rotation.set(rx, ry, rz), m4.updateMatrix(), geo.applyMatrix4(m4.matrix));
      let k = [c, r, m].join();
      return (by.has(k) || by.set(k, { mat: z6sM(c, r, m), g: [] }), by.get(k).g.push(geo), this);
    },
    done(shadow = !0) {
      for (let { mat, g } of by.values()) {
        let o = new z(g.length === 1 ? g[0] : n_(g), mat);
        ((o.castShadow = shadow), (o.receiveShadow = !0), root.add(o));
      }
      return root;
    },
  };
}
function z6lathe(p, n = 18) {
  return new Ro(p.map(([a, b]) => new I(a, b)), n);
}
// side profile [z,y] pulled along x
function z6prof(p, w) {
  let s = new ro();
  (s.moveTo(-p[0][0], p[0][1]), p.slice(1).forEach(([a, b]) => s.lineTo(-a, b)), s.closePath());
  return new Fo(s, { depth: w, bevelEnabled: !0, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 1, curveSegments: 6 }).rotateY(Math.PI / 2).translate(-w / 2, 0, 0);
}
function z6decal(root, mat, w, h, x, y, zz, ry = 0, rx = 0) {
  let o = new z(new Bo(w, h), mat);
  return (o.position.set(x, y, zz), o.rotation.set(rx, ry, 0), root.add(o), o);
}
function z6grime(q, w, h, n, rgb = `62,46,32`) {
  for (let i = 0; i < n; i++) {
    let x = Math.random() * w,
      y = Math.random() * h * 0.7,
      l = h * (0.12 + Math.random() * 0.5),
      g = q.createLinearGradient(0, y, 0, y + l),
      a = 0.05 + Math.random() * 0.13;
    (g.addColorStop(0, `rgba(${rgb},${a})`), g.addColorStop(1, `rgba(${rgb},0)`), (q.fillStyle = g), q.fillRect(x, y, 1 + Math.random() * 5, l));
  }
}

var z6prop = {
  hydrant(g) {
    let k = z6kit(g),
      red = 0x9c2a20,
      cap = 0xb9b6ab;
    k.add(z6lathe([[0, 0], [0.2, 0], [0.2, 0.045], [0.135, 0.06], [0.125, 0.1], [0.12, 0.42], [0.155, 0.435], [0.155, 0.475], [0.128, 0.49], [0.128, 0.6], [0.16, 0.61], [0.16, 0.65], [0.13, 0.665]], 22), red, 0, 0, 0, 0, 0, 0, 0.42, 0.2);
    k.add(z6lathe([[0.135, 0.66], [0.128, 0.72], [0.095, 0.78], [0.045, 0.815], [0.04, 0.83], [0, 0.832]], 20), cap, 0, 0, 0, 0, 0, 0, 0.45, 0.35);
    k.add(new V(0.026, 0.03, 0.06, 5), cap, 0, 0.855, 0, 0, 0, 0, 0.45, 0.35);
    for (let i = 0; i < 8; i++) {
      let a = (i / 8) * Math.PI * 2;
      (k.add(new V(0.013, 0.013, 0.03, 6), 0x5d5a55, Math.cos(a) * 0.172, 0.055, Math.sin(a) * 0.172, 0, 0, 0, 0.5, 0.6), k.add(new V(0.011, 0.011, 0.065, 6), 0x5d5a55, Math.cos(a) * 0.145, 0.632, Math.sin(a) * 0.145, 0, 0, 0, 0.5, 0.6));
    }
    // two hose outlets, one big pumper outlet, each with a nut and a chain
    for (let [ry, r, y] of [[Math.PI / 2, 0.052, 0.55], [-Math.PI / 2, 0.052, 0.55], [0, 0.078, 0.54]]) {
      let s = Math.sin(ry), c = Math.cos(ry),
        at = (geo, d, col) => k.add(geo, col, s * d, y, c * d, Math.PI / 2, 0, -ry, 0.45, 0.3);
      (at(new V(r * 0.85, r * 0.95, 0.09, 14), 0.145, red), at(new V(r, r, 0.05, 14), 0.2, cap), at(new V(0.02, 0.02, 0.035, 5), 0.238, cap));
      k.add(new Uo(0.055, 0.005, 5, 12, Math.PI), 0x77746c, s * 0.17, y - r - 0.01, c * 0.17, Math.PI, ry, 0, 0.5, 0.7);
    }
    return k.done();
  },
  trash(g) {
    let k = z6kit(g),
      ir = 0x24302b;
    for (let i = 0; i < 26; i++) {
      let a = (i / 26) * Math.PI * 2;
      k.add(new B(0.042, 0.74, 0.01), ir, Math.sin(a) * 0.29, 0.47, Math.cos(a) * 0.29, 0, a, 0, 0.5, 0.45);
    }
    for (let y of [0.09, 0.47, 0.85]) k.add(new Uo(0.293, 0.015, 6, 26), ir, 0, y, 0, Math.PI / 2, 0, 0, 0.5, 0.45);
    k.add(new V(0.265, 0.25, 0.76, 18), 0x0c0d0e, 0, 0.47, 0, 0, 0, 0, 0.95);
    k.add(z6lathe([[0.3, 0.86], [0.315, 0.885], [0.3, 0.92], [0.24, 0.965], [0.15, 0.99], [0.145, 0.95], [0.02, 0.93]], 24), ir, 0, 0, 0, 0, 0, 0, 0.45, 0.45);
    k.add(z6lathe([[0.27, 0.8], [0.296, 0.87], [0.302, 0.83], [0.299, 0.76]], 16), 0x3a3d41, 0, 0.0, 0, 0, 0, 0, 0.3);
    for (let i = 0; i < 4; i++) k.add(new V(0.018, 0.022, 0.07, 8), ir, Math.cos(i * 1.571 + 0.8) * 0.24, 0.035, Math.sin(i * 1.571 + 0.8) * 0.24);
    (k.add(new V(0.034, 0.028, 0.12, 10), 0xb9402e, 0.09, 0.985, 0.03, 0.5, 0, 1.1), k.add(new B(0.16, 0.012, 0.11), 0xd8cfb8, -0.05, 0.965, -0.05, 0.2, 0.6, 0.15, 0.9));
    return k.done();
  },
  bollard(g) {
    let k = z6kit(g);
    (k.add(new V(0.15, 0.155, 0.018, 18), 0x6b6d6e, 0, 0.009, 0, 0, 0, 0, 0.5, 0.6), k.add(z6lathe([[0.092, 0.018], [0.092, 0.84], [0.086, 0.875], [0.062, 0.905], [0.03, 0.918], [0, 0.92]], 20), 0xc2932a, 0, 0, 0, 0, 0, 0, 0.5, 0.1));
    for (let y of [0.6, 0.76]) k.add(new V(0.0945, 0.0945, 0.075, 20, 1, !0), 0xe8e4d8, 0, y, 0, 0, 0, 0, 0.25);
    k.add(new V(0.094, 0.095, 0.13, 20, 1, !0), 0x3b3128, 0, 0.085, 0, 0, 0, 0, 0.95);
    for (let i = 0; i < 4; i++) k.add(new V(0.014, 0.014, 0.03, 6), 0x8c8e8f, Math.cos(i * 1.571) * 0.123, 0.03, Math.sin(i * 1.571) * 0.123, 0, 0, 0, 0.4, 0.7);
    return k.done();
  },
  bench(g) {
    let k = z6kit(g),
      wood = [0x6f4a2c, 0x7a5333, 0x65432a],
      iron = 0x1f2624;
    for (let i = 0; i < 5; i++) k.add(new B(1.76, 0.032, 0.076), wood[i % 3], 0, 0.445 - (i === 0 ? 0.012 : 0), 0.24 - i * 0.092, i === 0 ? 0.25 : 0, 0, 0, 0.75);
    for (let i = 0; i < 4; i++) k.add(new B(1.76, 0.078, 0.028), wood[(i + 1) % 3], 0, 0.55 + i * 0.1, -0.205 - i * 0.026, -0.25, 0, 0, 0.75);
    for (let x of [-0.78, 0, 0.78]) {
      (k.add(new B(0.05, 0.42, 0.045), iron, x, 0.21, 0.2, 0.1, 0, 0, 0.5, 0.5), k.add(new B(0.05, 0.44, 0.045), iron, x, 0.21, -0.2, -0.14, 0, 0, 0.5, 0.5));
      (k.add(new B(0.05, 0.04, 0.5), iron, x, 0.41, 0.03, 0, 0, 0, 0.5, 0.5), k.add(new B(0.05, 0.5, 0.035), iron, x, 0.66, -0.262, -0.25, 0, 0, 0.5, 0.5));
      (k.add(new Uo(0.1, 0.018, 7, 14, Math.PI), iron, x, 0.6, 0.15, 0, Math.PI / 2, 0, 0.5, 0.5), k.add(new B(0.052, 0.032, 0.36), iron, x, 0.69, -0.03, 0.02, 0, 0, 0.5, 0.5), k.add(new B(0.045, 0.17, 0.035), iron, x, 0.52, 0.245, 0, 0, 0, 0.5, 0.5));
      for (let w of [0.225, -0.23]) k.add(new B(0.11, 0.018, 0.12), iron, x, 0.009, w, 0, 0, 0, 0.5, 0.5);
    }
    for (let x of [-0.78, 0, 0.78]) for (let i = 0; i < 4; i++) k.add(new V(0.011, 0.011, 0.01, 6), 0x9a9c9b, x, 0.464, 0.148 - i * 0.092, 0, 0, 0, 0.4, 0.7);
    return k.done();
  },
  dumpster(g, i) {
    let k = z6kit(g),
      col = [0x2c5039, 0x33506b, 0x5b4a2c][i % 3],
      dk = 0x15171a,
      rust = 0x6a412a;
    // tub: taller at the back, front leans out
    k.add(z6prof([[0.5, 0.17], [0.62, 0.98], [-0.6, 1.24], [-0.6, 0.17]], 2.06), col, 0, 0, 0, 0, 0, 0, 0.62, 0.12);
    for (let x of [-0.92, -0.46, 0, 0.46, 0.92]) k.add(new B(0.07, 0.8, 0.06), col, x, 0.57, 0.575, 0.147, 0, 0, 0.6, 0.12);
    (k.add(new B(2.16, 0.07, 0.09), col, 0, 0.985, 0.635, 0, 0, 0, 0.55, 0.15), k.add(new B(2.12, 0.05, 1.16), rust, 0, 0.165, -0.04, 0, 0, 0, 0.95), k.add(new B(2.12, 0.07, 0.08), col, 0, 1.24, -0.6, 0, 0, 0, 0.55, 0.15));
    for (let s of [-1, 1]) {
      // fork pocket, side ribs, pin
      (k.add(new B(0.17, 0.05, 0.8), col, s * 1.12, 0.77, 0, 0, 0, 0, 0.6, 0.12), k.add(new B(0.17, 0.05, 0.8), col, s * 1.12, 0.57, 0, 0, 0, 0, 0.6, 0.12), k.add(new B(0.03, 0.2, 0.8), col, s * 1.195, 0.67, 0, 0, 0, 0, 0.6, 0.12));
      k.add(new B(0.14, 0.14, 0.78), 0x0a0b0c, s * 1.11, 0.67, 0, 0, 0, 0, 0.95);
      for (let w of [-0.5, 0.46]) k.add(new B(0.05, 0.8, 0.06), col, s * 1.045, 0.6, w, 0, 0, 0, 0.6, 0.12);
      // lids: one shut, one propped by rubbish
      let up = s > 0 && i % 2 ? 0.2 : 0,
        ang = 0.21 - up,
        L0 = (y, w) => [-0.6 + w * Math.cos(ang), 1.285 + y - w * Math.sin(ang)];
      let lid = (gx, gy, gz, y, w, x) => { let [a, b] = L0(y, w); k.add(new B(gx, gy, gz), dk, x, b, a, ang, 0, 0, 0.5); };
      lid(1.02, 0.03, 1.28, 0, 0.64, s * 0.53);
      for (let r = 0; r < 4; r++) lid(0.05, 0.028, 1.12, 0.026, 0.62, s * 0.53 - 0.36 + r * 0.24);
      lid(1.02, 0.075, 0.03, -0.02, 1.28, s * 0.53);
      k.add(new V(0.022, 0.022, 0.96, 8), 0x6c6f70, s * 0.53, 1.3, -0.62, 0, 0, Math.PI / 2, 0.45, 0.6);
      if (up) (k.add(new Ho(0.26, 10, 8).scale(1.4, 0.6, 1), 0x101113, 0.5, 1.09, 0.38, 0, 0, 0, 0.35), k.add(new B(0.42, 0.3, 0.3), 0x8f6f49, 0.74, 1.05, 0.34, 0.3, 0.4, 0.2, 0.95));
      for (let w of [-0.42, 0.36]) (k.add(new V(0.085, 0.085, 0.055, 14), 0x101112, s * 0.86, 0.085, w, 0, 0, Math.PI / 2, 0.8), k.add(new B(0.09, 0.05, 0.12), 0x6c6f70, s * 0.86, 0.155, w, 0, 0, 0, 0.45, 0.6));
    }
    k.add(new B(0.5, 0.06, 0.02), rust, -0.4, 0.3, 0.546, 0.147, 0, 0, 0.95);
    k.done();
    let st = z6sTex(`z6dmp`, 256, 160, (q, w, h) => {
      ((q.fillStyle = `#e9e4d4`), q.fillRect(0, 0, w, h), (q.fillStyle = `#b3341f`), q.fillRect(0, 0, w, 44), (q.fillStyle = `#fff`), (q.textAlign = `center`), (q.font = `900 27px Arial`));
      (q.fillText(`SOUTHERN WASTE`, w / 2, 32, w - 16), (q.fillStyle = `#1b1c1f`), (q.font = `900 24px Arial`), q.fillText(`NO PARKING`, w / 2, 80), (q.font = `700 17px Arial`), q.fillText(`KEEP LID CLOSED`, w / 2, 108), q.fillText(`PICKUP TUE · FRI`, w / 2, 134), z6grime(q, w, h, 14));
    });
    z6decal(g, st, 0.4, 0.25, 0.23, 0.72, 0.6, 0, -0.147);
    return g;
  },
  cabinet(g) {
    let k = z6kit(g),
      c = 0x7d8577,
      d = 0x5d6459;
    (k.add(new B(1.4, 0.16, 0.94), 0x8e8b84, 0, 0.08, 0, 0, 0, 0, 0.95), k.add(new B(1.2, 1.3, 0.72), c, 0, 0.81, 0, 0, 0, 0, 0.58, 0.12), k.add(z6prof([[0.43, 1.46], [0.43, 1.49], [0, 1.54], [-0.43, 1.49], [-0.43, 1.46]], 1.3), c, 0, 0, 0, 0, 0, 0, 0.55, 0.12));
    for (let s of [-1, 1]) {
      (k.add(new B(0.565, 1.18, 0.022), c, s * 0.29, 0.82, 0.368, 0, 0, 0, 0.52, 0.15), k.add(new B(0.012, 1.2, 0.01), 0x20241f, 0, 0.82, 0.375));
      for (let i = 0; i < 7; i++) (k.add(new B(0.36, 0.012, 0.03), d, s * 0.29, 0.34 + i * 0.045, 0.385, 0.6, 0, 0, 0.6, 0.12), k.add(new B(0.36, 0.012, 0.03), d, s * 0.29, 1.18 + i * 0.03, 0.385, 0.6, 0, 0, 0.6, 0.12));
      for (let y of [0.45, 0.82, 1.2]) k.add(new V(0.014, 0.014, 0.09, 8), d, s * 0.585, y, 0.385, 0, 0, 0, 0.5, 0.4);
      for (let i = 0; i < 6; i++) k.add(new B(0.03, 0.012, 0.42), d, s * 0.605, 0.4 + i * 0.05, 0, 0, 0, s * 0.6, 0.6, 0.12);
    }
    (k.add(new B(0.035, 0.16, 0.02), 0x2b2d2e, 0.055, 0.86, 0.39, 0, 0, 0, 0.4, 0.6), k.add(new V(0.011, 0.011, 0.11, 7), 0x9da0a0, 0.055, 0.86, 0.42, 0, 0, 0, 0.35, 0.8), k.add(new B(0.05, 0.055, 0.03), 0xb08d3c, 0.055, 0.76, 0.41, 0, 0, 0, 0.35, 0.7));
    k.done();
    let w = z6sTex(`z6cabw`, 128, 128, (q) => {
      ((q.fillStyle = `#e2a91d`), q.fillRect(0, 0, 128, 128), (q.strokeStyle = `#15161a`), (q.lineWidth = 6), q.strokeRect(5, 5, 118, 118), (q.fillStyle = `#15161a`), (q.textAlign = `center`), (q.font = `900 21px Arial`), q.fillText(`DANGER`, 64, 32));
      (q.beginPath(), q.moveTo(70, 40), q.lineTo(44, 78), q.lineTo(61, 78), q.lineTo(54, 104), q.lineTo(86, 66), q.lineTo(68, 66), q.lineTo(80, 40), q.fill(), (q.font = `700 13px Arial`), q.fillText(`HIGH VOLTAGE`, 64, 118), z6grime(q, 128, 128, 26));
    });
    return (z6decal(g, w, 0.2, 0.2, -0.3, 0.95, 0.381), g);
  },
  // letter drop box and two newspaper boxes
  boxes(g, i) {
    let k = z6kit(g),
      b = 0x24497d,
      cols = [0xa62d20, 0xc99a24, 0x2a6b45, 0x30343a],
      dome = new ro();
    (dome.moveTo(-0.27, 0.22), dome.lineTo(0.27, 0.22), dome.lineTo(0.27, 1.06), dome.absarc(0, 1.06, 0.27, 0, Math.PI, !1), dome.closePath());
    k.add(new Fo(dome, { depth: 0.5, bevelEnabled: !0, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 14 }).rotateY(-Math.PI / 2).translate(0.25, 0, 0), b, -0.56, 0, 0, 0, 0, 0, 0.42, 0.2);
    for (let x of [-0.78, -0.34]) for (let w of [-0.2, 0.2]) (k.add(new B(0.045, 0.24, 0.045), b, x, 0.12, w, 0, 0, 0, 0.42, 0.2), k.add(new B(0.09, 0.016, 0.09), 0x5a5d60, x, 0.008, w, 0, 0, 0, 0.5, 0.6));
    (k.add(new B(0.42, 0.2, 0.02), 0x1c3a66, -0.56, 1.12, 0.268, -0.35, 0, 0, 0.4, 0.2), k.add(new B(0.3, 0.022, 0.035), 0xa9adb0, -0.56, 1.05, 0.302, 0, 0, 0, 0.35, 0.7), k.add(new B(0.4, 0.45, 0.012), 0x1f406f, -0.56, 0.52, 0.286, 0, 0, 0, 0.45, 0.2), k.add(new V(0.02, 0.02, 0.02, 10), 0xc0b27a, -0.42, 0.62, 0.296, Math.PI / 2, 0, 0, 0.35, 0.8));
    for (let e = 0; e < 2; e++) {
      let x = 0.08 + e * 0.54,
        c = cols[(i + e) % 4];
      (k.add(new B(0.4, 0.04, 0.38), 0x24272a, x, 0.02, 0, 0, 0, 0, 0.6, 0.3), k.add(new V(0.045, 0.05, 0.3, 10), 0x24272a, x, 0.18, 0, 0, 0, 0, 0.6, 0.3), k.add(z6prof([[0.2, 0.32], [0.2, 0.86], [0.12, 1.08], [-0.2, 1.08], [-0.2, 0.32]], 0.44), c, x, 0, 0, 0, 0, 0, 0.46, 0.12));
      for (let [w, h, X, Y] of [[0.38, 0.03, 0, 0.8], [0.38, 0.03, 0, 0.47], [0.03, 0.36, -0.175, 0.635], [0.03, 0.36, 0.175, 0.635]]) k.add(new B(w, h, 0.02), 0x1d2023, x + X, Y, 0.216, 0, 0, 0, 0.45, 0.4);
      (k.add(new B(0.18, 0.025, 0.04), 0xa9adb0, x, 0.835, 0.225, 0, 0, 0, 0.35, 0.7), k.add(new B(0.12, 0.15, 0.06), 0x9a9ea1, x + 0.11, 1.0, 0.16, -0.35, 0, 0, 0.4, 0.7), k.add(new B(0.05, 0.006, 0.02), 0x111, x + 0.11, 1.03, 0.2, -0.35, 0, 0));
    }
    k.done();
    for (let e = 0; e < 2; e++) {
      let nm = [`ATL WEEKLY`, `Zone 6 News`, `HOMES`, `RIDES`][(i + e) % 4],
        p = z6sTex(`z6np` + nm, 160, 160, (q, w, h) => {
          ((q.fillStyle = `#d9d5c8`), q.fillRect(0, 0, w, h), (q.fillStyle = `#17181b`), (q.textAlign = `center`), (q.font = `900 25px Georgia, serif`), q.fillText(nm, w / 2, 28, w - 12), q.fillRect(6, 35, w - 12, 2), (q.fillStyle = `#6d7278`), q.fillRect(8, 42, 88, 66), (q.fillStyle = `#a98d62`), q.fillRect(18, 62, 34, 46), q.fillRect(60, 54, 24, 54), (q.fillStyle = `#4b4d50`));
          for (let l = 0; l < 9; l++) (q.fillRect(102, 44 + l * 8, 50 - (l % 3) * 6, 3), q.fillRect(8, 116 + l * 5, 144 - (l % 4) * 14, 2));
          ((q.fillStyle = `rgba(190,215,225,.16)`), q.beginPath(), q.moveTo(0, h), q.lineTo(70, 0), q.lineTo(120, 0), q.lineTo(50, h), q.fill());
        }, { r: 0.22 });
      z6decal(g, p, 0.32, 0.3, 0.08 + e * 0.54, 0.635, 0.214);
    }
    let ml = z6sTex(`z6mail`, 128, 96, (q, w, h) => {
      ((q.fillStyle = `#1f406f`), q.fillRect(0, 0, w, h), (q.fillStyle = `#eef1f3`), (q.textAlign = `center`), (q.font = `900 31px Arial`), q.fillText(`MAIL`, w / 2, 36), (q.font = `700 12px Arial`), q.fillText(`PICKUP 10AM · 5PM`, w / 2, 58), q.fillText(`MON – SAT`, w / 2, 76), z6grime(q, w, h, 20));
    }, { r: 0.45 });
    return (z6decal(g, ml, 0.32, 0.24, -0.56, 0.86, 0.264), g);
  },
  // A-frame barricade (stripes come from the game's own striped material)
  barricade(g, stripe) {
    let k = z6kit(g),
      leg = 0xd9d6cb,
      cone = 0xd4521c;
    for (let x of [-0.64, 0.64]) {
      for (let s of [-1, 1]) (k.add(new B(0.055, 1.05, 0.035), leg, x, 0.5, s * 0.16, s * -0.27, 0, 0, 0.6), k.add(new B(0.075, 0.03, 0.09), 0x1c1d1f, x, 0.015, s * 0.3, 0, 0, 0, 0.8));
      k.add(new B(0.04, 0.03, 0.4), leg, x, 0.24, 0, 0, 0, 0, 0.6);
      (k.add(new V(0.05, 0.055, 0.1, 10), 0x2a2c2e, x, 1.05, 0), k.add(new V(0.075, 0.075, 0.05, 16), 0xe0861a, x, 1.16, 0, Math.PI / 2, 0, 0, 0.25), k.add(new Uo(0.077, 0.012, 6, 16), 0x2a2c2e, x, 1.16, 0));
    }
    k.add(new Ho(0.17, 12, 8).scale(2.1, 0.5, 0.95), 0x9a8a68, 0, 0.3, 0, 0, 0.1, 0, 0.95).add(new B(1.3, 0.03, 0.05), leg, 0, 0.235, 0);
    for (let [x, w, tip] of [[-1.02, 0.22, 0], [1.02, -0.18, 1]]) {
      let q = new Nn(), put = (geo, c, r) => (tip && (geo.rotateZ(1.46), geo.translate(0.3, 0.17, 0)), k.add(geo, c, x, 0, w, 0, tip * 0.7, 0, r));
      (put(new B(0.37, 0.035, 0.37).translate(0, 0.018, 0), 0x1b1c1e, 0.85), put(z6lathe([[0.15, 0.035], [0.137, 0.07], [0.034, 0.7], [0.028, 0.71], [0.024, 0.68]], 18), cone, 0.6));
      for (let [a, b] of [[0.33, 0.44], [0.5, 0.57]]) put(z6lathe([[0.1405 - a * 0.1625 + 0.012, a], [0.1405 - b * 0.1625 + 0.012, b]], 18), 0xe9e7de, 0.3);
    }
    k.done();
    for (let [w, h, y] of [[1.52, 0.22, 0.8], [1.44, 0.2, 0.47]])
      for (let s of [-1, 1]) {
        let o = new z(new B(w, h, 0.022), stripe);
        (o.position.set(0, y, s * (0.215 - (y - 0.47) * 0.27)), (o.rotation.x = s * -0.27), (o.castShadow = !0), g.add(o));
      }
    return g;
  },
};

/* ---- signs ---- */
function z6tfit(q, t, px, max, font) {
  for (q.font = font(px); px > 12 && q.measureText(t).width > max; ) q.font = font((px -= 2));
  return px;
}
function z6ink(hex) {
  let n = parseInt(hex.replace(`#`, ``), 16);
  return ((n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11) / 255;
}
// painted metal sign face: seams, screws, trim, sun fade, drips
function z6panel(q, w, h, { title, sub, bg, fg, acc, face = `Impact, "Arial Black", "DejaVu Sans Condensed", sans-serif`, wt = `900`, letters = !0 }) {
  let dark = z6ink(bg) < 0.5,
    g = q.createLinearGradient(0, 0, 0, h);
  ((q.fillStyle = bg), q.fillRect(0, 0, w, h), g.addColorStop(0, `rgba(255,255,255,.14)`), g.addColorStop(0.5, `rgba(255,255,255,0)`), g.addColorStop(1, `rgba(0,0,0,.24)`), (q.fillStyle = g), q.fillRect(0, 0, w, h));
  let p = Math.round(h * 0.055),
    y1 = sub ? h * 0.7 : h - p * 2;
  ((q.strokeStyle = acc), (q.lineWidth = Math.max(3, h * 0.022)), q.strokeRect(p, p, w - p * 2, h - p * 2));
  if (sub) {
    ((q.fillStyle = acc), q.fillRect(p, y1, w - p * 2, h - p - y1), (q.fillStyle = z6ink(acc) > 0.5 ? `#17150f` : `#fbf7ec`), (q.textAlign = `center`), (q.textBaseline = `middle`));
    (z6tfit(q, sub, h * 0.15, w * 0.86, (n) => `700 ${n}px "DM Sans", "Arial Narrow", Arial, sans-serif`), q.fillText(sub, w / 2, (y1 + h - p) / 2 + 1));
  }
  if (title) {
    ((q.textAlign = `center`), (q.textBaseline = `middle`));
    let n = z6tfit(q, title, (y1 - p) * 0.82, w * 0.9, (n) => `${wt} ${n}px ${face}`),
      cy = (p + y1) / 2 + n * 0.03;
    if (letters) {
      q.fillStyle = `rgba(0,0,0,.55)`;
      for (let i = 6; i > 0; i--) q.fillText(title, w / 2 + i * h * 0.004, cy + i * h * 0.005);
      ((q.fillStyle = fg), q.fillText(title, w / 2, cy), (q.save(), (q.globalAlpha = 0.35), (q.strokeStyle = dark ? `#fff` : `#000`), (q.lineWidth = 1.2), q.strokeText(title, w / 2 - 0.6, cy - 0.8), q.restore()));
    } else {
      (q.save(), (q.shadowColor = `rgba(0,0,0,.7)`), (q.shadowBlur = h * 0.06), (q.shadowOffsetX = h * 0.03), (q.shadowOffsetY = h * 0.05), (q.fillStyle = bg), q.fillText(title, w / 2, cy), q.restore());
    }
  }
  ((q.fillStyle = `rgba(0,0,0,.3)`));
  for (let i = 1, n = Math.round(w / h / 1.6); i < n; i++) q.fillRect((w * i) / n, 0, 1.5, h);
  for (let i = 0, n = Math.round((w / h) * 1.5); i <= n; i++)
    for (let y of [p * 0.45, h - p * 0.45]) ((q.fillStyle = `rgba(0,0,0,.45)`), q.beginPath(), q.arc(p * 0.5 + (i / n) * (w - p), y, h * 0.011, 0, 7), q.fill());
  z6grime(q, w, h, (w / h) * 14, dark ? `205,190,165` : `62,46,32`);
}
function z6canvas(w, h, fn) {
  let c = document.createElement(`canvas`);
  ((c.width = w), (c.height = h), fn(c.getContext(`2d`), w, h));
  let t = new Ta(c);
  return ((t.colorSpace = ct), (t.anisotropy = 8), t);
}
var z6signStyle = {
  bodega: { bg: `#17472c`, fg: `#fff1c9`, acc: `#e8b62c` },
  wings: { bg: `#7d1c14`, fg: `#fff0d2`, acc: `#f0a52a`, face: `"Arial Black", Impact, "DejaVu Sans", sans-serif`, wt: `italic 900` },
  liquor: { bg: `#17131f`, fg: `#ff4d6d`, acc: `#7a1f33` },
  armory: { bg: `#343a3f`, fg: `#f1eee2`, acc: `#b5651d`, face: `Stencil, Impact, "DejaVu Sans Condensed", sans-serif` },
  clinic: { bg: `#eef2f0`, fg: `#0d5b86`, acc: `#0d5b86`, face: `"Arial Black", Arial, "DejaVu Sans", sans-serif` },
};
/* sign cabinet with raised, lit letters and gooseneck lamps; faces +z, origin on the wall */
function z6sign(o, w, h, lit, lamps = !0) {
  o = { ...o };
  for (let k of [`bg`, `fg`, `acc`]) typeof o[k] === `number` && (o[k] = `#` + o[k].toString(16).padStart(6, `0`));
  let g = new R(),
    k = z6kit(g),
    H0 = 256,
    W0 = Math.min(2048, Math.round((w / h) * H0)),
    metal = 0x23262a;
  let map = z6canvas(W0, H0, (q, a, b) => z6panel(q, a, b, { ...o, letters: !1 })),
    pm = new H({ map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.12, roughness: 0.5, metalness: 0.05 });
  let body = new z(new B(w, h, 0.2), z6sM(metal, 0.5, 0.5));
  ((body.position.z = 0.1), (body.castShadow = !0), g.add(body));
  let face = new z(new Bo(w, h), pm);
  ((face.position.z = 0.204), g.add(face));
  for (let s of [-1, 1]) (k.add(new B(w + 0.14, 0.07, 0.27), metal, 0, s * (h / 2 + 0.02), 0.115, 0, 0, 0, 0.45, 0.55), k.add(new B(0.07, h + 0.1, 0.27), metal, s * (w / 2 + 0.035), 0, 0.115, 0, 0, 0, 0.45, 0.55));
  // letters: a stack of cut-outs gives them real depth from the side
  let lt = z6canvas(W0, H0, (q, a, b) => {
      let p = Math.round(b * 0.055), y1 = o.sub ? b * 0.7 : b - p * 2;
      ((q.textAlign = `center`), (q.textBaseline = `middle`));
      let f = o.face ?? `Impact, "Arial Black", "DejaVu Sans Condensed", sans-serif`,
        n = z6tfit(q, o.title, (y1 - p) * 0.82, a * 0.9, (n) => `${o.wt ?? `900`} ${n}px ${f}`);
      // the clear part keeps the letter colour, so edges don't go dark
      ((q.fillStyle = o.fg), (q.globalAlpha = 0.004), q.fillRect(0, 0, a, b), (q.globalAlpha = 1), q.fillText(o.title, a / 2, (p + y1) / 2 + n * 0.03));
    }),
    fm = new H({ map: lt, emissive: 0xffffff, emissiveMap: lt, emissiveIntensity: 0.42, roughness: 0.35, alphaTest: 0.45 }),
    sm = new H({ map: lt, color: 0x4a4038, roughness: 0.55, alphaTest: 0.45 });
  ((fm.userData.emissiveScale = 0.75), lit?.push(fm));
  for (let i = 0; i < 5; i++) {
    let m = new z(new Bo(w, h), i === 4 ? fm : sm);
    ((m.position.z = 0.215 + i * 0.016), g.add(m));
  }
  if (lamps) {
    let n = Math.max(2, Math.round(w / 2.6));
    for (let i = 0; i < n; i++) {
      let x = ((i + 0.5) / n - 0.5) * w;
      (k.add(new Uo(0.2, 0.016, 7, 14, Math.PI), metal, x, h / 2 + 0.16, 0.3, 0, Math.PI / 2, 0, 0.45, 0.5), k.add(new V(0.045, 0.045, 0.02, 12), metal, x, h / 2 + 0.07, 0.1));
      (k.add(new V(0.035, 0.12, 0.12, 14), metal, x, h / 2 + 0.12, 0.5, -0.35, 0, 0, 0.45, 0.5), k.add(new V(0.1, 0.1, 0.01, 14), 0xfff0cf, x, h / 2 + 0.062, 0.522, -0.35, 0, 0, 0.3));
    }
  }
  return k.done();
}
/* tall projecting blade sign: neon tubes on a dark can, chaser bulbs round the edge */
function z6blade(e, t, n, r, i) {
  return z6canvas(256, 848, (q, w, h) => {
    let g = q.createLinearGradient(0, 0, w, 0);
    (g.addColorStop(0, `#07070a`), g.addColorStop(0.5, r), g.addColorStop(1, `#07070a`), (q.fillStyle = g), q.fillRect(0, 0, w, h));
    q.strokeStyle = `rgba(0,0,0,.35)`;
    for (let x = 14; x < w; x += 14) (q.beginPath(), q.moveTo(x, 0), q.lineTo(x, h), q.stroke());
    let bulb = (x, y) => { let b = q.createRadialGradient(x, y, 0, x, y, 11); (b.addColorStop(0, `#fff6da`), b.addColorStop(0.35, `#ffd98a`), b.addColorStop(1, `rgba(255,190,90,0)`), (q.fillStyle = b), q.fillRect(x - 11, y - 11, 22, 22)); };
    for (let k = 0; k <= 9; k++) (bulb(16 + (k * (w - 32)) / 9, 16), bulb(16 + (k * (w - 32)) / 9, h - 16));
    for (let k = 1; k < 33; k++) (bulb(16, 16 + (k * (h - 32)) / 33), bulb(w - 16, 16 + (k * (h - 32)) / 33));
    let c = [...e.toUpperCase()], top = 42, bot = t ? h - 168 : h - 42, l = (bot - top) / c.length, u = Math.min(150, l * 0.92);
    ((q.textAlign = `center`), (q.textBaseline = `middle`), (q.font = `900 ${u | 0}px Impact, "Arial Black", "DejaVu Sans Condensed", sans-serif`), (q.lineJoin = `round`));
    c.forEach((s, k) => {
      let y = top + l * (k + 0.5) + u * 0.04;
      ((q.fillStyle = `rgba(0,0,0,.6)`), q.fillText(s, w / 2 + 4, y + 5), (q.shadowColor = n), (q.shadowBlur = 24), (q.strokeStyle = n), (q.lineWidth = 11), q.strokeText(s, w / 2, y), (q.shadowBlur = 0), (q.strokeStyle = `#fff4f4`), (q.lineWidth = 3.5), q.strokeText(s, w / 2, y));
    });
    if (t) ((q.shadowColor = i), (q.shadowBlur = 16), (q.fillStyle = i), q.fillRect(36, h - 148, w - 72, 100), (q.shadowBlur = 0), (q.fillStyle = `#0e0f14`), z6tfit(q, t, 54, w - 96, (n) => `900 ${n}px Impact, "Arial Black", sans-serif`), q.fillText(t, w / 2, h - 96));
  });
}
/* green street-name blade: reflective sheet, block number, quadrant */
function z6street(e) {
  let c = document.createElement(`canvas`);
  ((c.width = 640), (c.height = 132));
  let q = c.getContext(`2d`), name = e.toLowerCase().replace(/(^|\s)\S/g, (s) => s.toUpperCase());
  ((q.fillStyle = `#0b5a37`), q.fillRect(0, 0, 640, 132), (q.fillStyle = `rgba(255,255,255,.035)`));
  for (let y = 0; y < 12; y++) for (let x = 0; x < 54; x++) (q.beginPath(), q.arc(x * 12 + (y % 2) * 6, y * 12, 4.6, 0, 7), q.fill());
  ((q.strokeStyle = `#eef2ee`), (q.lineWidth = 5), q.beginPath(), q.roundRect(8, 8, 624, 116, 16), q.stroke());
  ((q.fillStyle = `#f4f7f4`), (q.textBaseline = `middle`), (q.textAlign = `center`));
  (z6tfit(q, name, 74, 470, (n) => `700 ${n}px "Arial Narrow", "DM Sans", Arial, sans-serif`), q.fillText(name, 285, 70), (q.font = `700 30px Arial, sans-serif`), q.fillText(`SE`, 580, 46), q.fillText(`${(name.length % 9) + 1}00`, 580, 90), z6grime(q, 640, 132, 34, `225,215,190`));
  return c;
}
