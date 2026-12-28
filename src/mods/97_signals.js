/* working traffic lights with street lamps on the same poles: black iron like the map's lamps, Atlanta-yellow heads */
function z6lightState(ix, iz, ns, t) {
  let p = (t + ((ix * 13 + iz * 7) % 13) + 130) % 13;
  return ns ? (p < 5 ? 2 : p < 6.5 ? 1 : 0) : p >= 6.5 && p < 11.5 ? 2 : p >= 11.5 ? 1 : 0;
}
var z6ringCorner = (ix, iz) => (ix === 0 || ix === 6) && (iz === 0 || iz === 6);

function z6signals(G, { free, block, scene }) {
  let iron = 0x262c34,
    dark = 0x1e2228,
    yel = 0xc98f1c,
    blk = 0x101214,
    heads = [],
    shapes = Xg(),
    d = new Nn(),
    v = new L(),
    head = (k, x, y, zz) => {
      // housing, backplate, three hoods; faces +z
      k.add(new B(0.34, 1.02, 0.2), yel, x, y, zz, 0, 0, 0, 0.5, 0.15).add(new B(0.6, 1.26, 0.018), blk, x, y, zz + 0.085, 0, 0, 0, 0.75);
      for (let j of [0.33, 0, -0.33]) {
        k.add(new V(0.15, 0.15, 0.03, 14), yel, x, y + j, zz + 0.11, Math.PI / 2, 0, 0, 0.5, 0.15);
        for (let [a, w] of [[0, 0.17], [1, 0.14], [-1, 0.14]]) k.add(new B(w, 0.014, 0.24), blk, x + a * 0.112, y + j + 0.138 - Math.abs(a) * 0.05, zz + 0.22, 0.08, 0, a * -0.9, 0.7);
        for (let a of [-1, 1]) k.add(new B(0.012, 0.13, 0.17), blk, x + a * 0.15, y + j + 0.02, zz + 0.19, 0, 0, 0, 0.7);
      }
    };
  let lamps = 0;
  for (let ix = 0; ix < 7; ix++)
    for (let iz = 0; iz < 7; iz++) {
      if (z6ringCorner(ix, iz)) continue;
      let cx = z6NSx[ix],
        cz = z6EWz[iz],
        w = z6cNS[ix][1],
        h = z6cEW[iz][1],
        hub = ix === 3 && iz === 3,
        lampDone = !1;
      // one mast for each way in, on the far right corner, its arm reaching back over the lane
      for (let [dx, dz] of [[0, -1], [0, 1], [1, 0], [-1, 0]]) {
        if (Math.abs(cx - dx * 20) > 230 || Math.abs(cz - dz * 20) > 190) continue;
        let rx = -dz,
          rz = dx,
          ns = dx === 0,
          X = 0,
          Z = 0,
          ok = !1;
        for (let [a, b] of [[0.95, 0.95], [0.95, 2], [1.7, 1.2], [0.95, 3.2], [2.4, 2.4], [1, 4.6]]) {
          // a: past the kerb beside the lane, b: past the crossing street
          let s = (ns ? w : h) + a + (hub ? 0.9 : 0),
            f = (ns ? h : w) + b + (hub ? 1.6 : 0);
          ((X = cx + rx * s + dx * f), (Z = cz + rz * s + dz * f));
          if (z6cCurb(X, Z) < -0.5 && free(X, Z, 0.35, 0.7)) {
            ok = !0;
            break;
          }
        }
        if (!ok) continue;
        let g = new R(),
          k = z6kit(g),
          side = Math.abs(ns ? X - cx : Z - cz),
          reach = Math.max(2.4, side - (hub ? 3.6 : 3)),
          wide = (ns ? w : h) >= 8;
        // local frame: +z looks back at the drivers, -x runs out over the road
        (g.position.set(X, O0(X, Z) + 0.16, Z), (g.rotation.y = Math.atan2(-dx, -dz)));
        k.add(z6lathe([[0.3, 0], [0.3, 0.09], [0.235, 0.13], [0.215, 0.5], [0.245, 0.55], [0.2, 0.62], [0.15, 0.95], [0.165, 1], [0.128, 1.06]], 12), dark, 0, 0, 0, 0, 0, 0, 0.7, 0.42);
        (k.add(new V(0.092, 0.128, 5.4, 12), iron, 0, 3.72, 0, 0, 0, 0, 0.66, 0.45), k.add(new V(0.15, 0.15, 0.2, 12), dark, 0, 6.2, 0, 0, 0, 0, 0.7, 0.42), k.add(new Ho(0.1, 8, 6), dark, 0, 6.46, 0, 0, 0, 0, 0.7, 0.42));
        k.add(new V(0.05, 0.085, reach + 0.7, 9), iron, -(reach + 0.7) / 2, 6.24, 0, 0, 0, Math.PI / 2, 0.66, 0.45);
        k.add(new V(0.022, 0.022, 1.5, 6), iron, -0.6, 6.62, 0, 0, 0, 1.05, 0.66, 0.45);
        // side = local x of each head; the local x axis points along the driver's right
        let put = (x, y, zz) => { (head(k, x, y, zz), heads.push({ g, x, y, z: zz + 0.13, ix, iz, ns })); };
        for (let x of wide ? [-reach, -reach + 2.7] : [-reach]) (put(x, 5.66, 0.02), k.add(new B(0.07, 0.3, 0.07), dark, x, 6.2, 0));
        (put(0, 3.55, 0.24), k.add(new B(0.08, 0.06, 0.22), dark, 0, 3.95, 0.12), k.add(new B(0.08, 0.06, 0.22), dark, 0, 3.15, 0.12));
        // walk box and push button
        (k.add(new B(0.36, 0.38, 0.2), blk, -0.29, 2.62, 0, 0, 0, 0, 0.6), k.add(new B(0.12, 0.05, 0.05), dark, -0.12, 2.62, 0), k.add(new B(0.13, 0.2, 0.07), yel, 0, 1.16, 0.14, 0, 0, 0, 0.5, 0.1), k.add(new V(0.026, 0.026, 0.03, 10), 0xb9bdc0, 0, 1.13, 0.185, Math.PI / 2, 0, 0, 0.3, 0.8));
        heads.push({ g, x: -0.29, y: 2.62, z: 0.104, ix, iz, ns, walk: !0 });
        if (!lampDone) {
          // the map's own cobra-head lamp on top
          lampDone = !0;
          (k.add(new V(0.066, 0.09, 1.5, 10), iron, 0, 7.05, 0, 0, 0, 0, 0.66, 0.45), k.add(new Ho(0.085, 8, 6), dark, 0, 7.83, 0, 0, 0, 0, 0.7, 0.42));
          for (let [geo, x, y, ry] of [[shapes.armNeg, 0, 0, 0], [shapes.cobraHead, -1.94, 7.52, Math.PI]]) k.add(geo.clone(), iron, x, y, 0, 0, ry, 0, 0.66, 0.45);
          let lens = new z(new V(0.16, 0.13, 0.055, 12).scale(1.45, 1, 0.78), z6lampLens());
          (lens.position.set(-1.98, 7.462, 0), g.add(lens));
          let s = new ci(new Jr({ map: G.textures.glowHalo, color: 0xffb858, transparent: !0, opacity: 0.32, blending: 2, depthWrite: !1, fog: !1 }));
          (s.position.set(-1.98, 7.36, 0), s.scale.set(2.25, 2.25, 1), (s.name = `streetLightHalo`), (s.raycast = () => {}), g.add(s), G.map.streetLightHalos.push(s), lamps++);
        }
        (k.done(), (g.userData.terrainConformed = !0), scene.add(g), block(X, Z, 0.4, 0.4, 6, !1));
      }
    }
  // lenses: every bulb in the city in one draw call
  let bulbs = [];
  for (let h of heads) {
    h.g.updateMatrixWorld(!0);
    h.i = bulbs.length;
    for (let j of h.walk ? [0] : [0.33, 0, -0.33]) {
      (d.position.set(h.x, h.y + j, h.z), d.rotation.set(0, 0, 0), d.scale.setScalar(h.walk ? 1.02 : 1), d.updateMatrix(), bulbs.push(h.g.matrixWorld.clone().multiply(d.matrix)));
    }
  }
  let m = new Zi(new Aa(0.122, 14), new hi({ color: 0xffffff, polygonOffset: !0, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), bulbs.length),
    off = new Bn(0x15110f);
  bulbs.forEach((b, i) => (m.setMatrixAt(i, b), m.setColorAt(i, off)));
  ((m.frustumCulled = !1), (m.raycast = () => {}), (m.userData.terrainConformed = !0), (m.name = `z6signalLenses`), scene.add(m));
  G.z6sig = { heads, m, t: 0, lamps, on: [new Bn(0xff2418), new Bn(0xffb01e), new Bn(0x2cff8a)], off: [new Bn(0x2a0705), new Bn(0x2a1c05), new Bn(0x052414)], walk: new Bn(0xf2f6ff), stop: new Bn(0xff6a14) };
}
function z6lampLens() {
  return (z6lampLens.m ??= new hi({ color: 0xf9d896, polygonOffset: !0, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
}
function z6signalTick(G, e) {
  let S = G.z6sig;
  if (!S) return;
  if (((S.m.visible = !G.inPrison), (S.t -= e) > 0)) return;
  S.t = 0.12;
  let ch = !1;
  for (let h of S.heads) {
    // people walk alongside the street that has the green
    let s = z6lightState(h.ix, h.iz, h.ns, G.breatheTime);
    if (s === h.s) continue;
    ((h.s = s), (ch = !0));
    if (h.walk) S.m.setColorAt(h.i, s === 2 ? S.walk : S.stop);
    else for (let j = 0; j < 3; j++) S.m.setColorAt(h.i + j, j === s ? S.on[j] : S.off[j]);
  }
  ch && (S.m.instanceColor.needsUpdate = !0);
}
