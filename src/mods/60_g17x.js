/* Glock 17X: peanut butter tan frame and slide, red binary trigger */
var z6tanC = new Map();
function z6tan(f) {
  let k = z6tanC.get(f);
  if (k) return k;
  let c = (m, hex, o) => {
      let n = m.clone();
      return (n.color.setHex(hex), Object.assign(n, o), n);
    },
    red = c(f.gangAnodized, 0xc0201c, { metalness: 0.55, roughness: 0.36 });
  red.userData = { preserveSkin: !0 };
  k = {
    ...f,
    darkPolymer: c(f.darkPolymer, 0x9c8462, { roughness: 0.82, envMapIntensity: 0.3 }),
    bluedSteel: c(f.bluedSteel, 0xb39c7a, { metalness: 0.28, roughness: 0.52, envMapIntensity: 0.5 }),
    redTrig: red,
  };
  z6tanC.set(f, k);
  return k;
}
/* its own body: full-size slide and grip, front serrations, flat red trigger, lanyard loop.
   The parts are stretched where the longer gun is longer, so everything still lines up. */
var z6xS = 0.02,
  z6xG = 0.016;
function z617x(d, slide, grip, f) {
  let m = new on(),
    inv = new on(),
    p = new L(),
    stretch = (root, o, axis, at, by) => {
      (o.updateWorldMatrix(!0, !1), m.copy(root.matrixWorld).invert().multiply(o.matrixWorld), inv.copy(m).invert());
      let g = o.geometry.clone(),
        a = g.attributes.position;
      for (let i = 0; i < a.count; i++) (p.fromBufferAttribute(a, i).applyMatrix4(m), p[axis] < at && ((p[axis] -= by), p.applyMatrix4(inv), a.setXYZ(i, p.x, p.y, p.z)));
      ((a.needsUpdate = !0), g.computeBoundingSphere(), g.computeBoundingBox(), (o.geometry = g));
    },
    inGrip = new Set();
  (d.updateMatrixWorld(!0),
    grip.traverse((o) => {
      (inGrip.add(o), o.isMesh && stretch(grip, o, `y`, -0.085, z6xG));
    }),
    d.traverse((o) => o.isMesh && !inGrip.has(o) && stretch(d, o, `z`, -0.1, z6xS)));
  let cut = new B(0.0016, 0.0215, 0.0032);
  for (let i = 0; i < 5; i++)
    for (let s of [-1, 1]) {
      let t = new z(cut, f.darkPolymer);
      (t.position.set(s * 0.0159, -5e-4, -0.086 - i * 0.0076), slide.add(t));
    }
  let loop = new z(new Uo(0.0055, 0.0014, 8, 16), f.gunMetal);
  (loop.position.set(0, -0.13 - z6xG, 0.021), (loop.rotation.y = Math.PI / 2), grip.add(loop));
}
