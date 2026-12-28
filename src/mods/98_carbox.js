/* car hitboxes measured from the car's own model: 16 slices nose to tail, each a body box plus a narrower cabin box.
   Bullets use the slices, driving and walking use the turned outline. Forward is -z in car space. */
var z6boxes = new Map();
function z6carBox(group, style, skip) {
  let b = z6boxes.get(style);
  if (b) return b;
  let N = 16,
    H = 24,
    dy = 0.15,
    rig = group.userData.vehicleRig,
    rl = (rig?.length ?? 5) / 2 + 0.35,
    rw = (rig?.width ?? 2.1) / 2,
    // widest point of every slice at every height
    g = Array.from({ length: N }, () => new Float32Array(H)),
    zs = (2 * rl) / N,
    inv = new on(),
    m = new on(),
    p = [new L(), new L(), new L()],
    z0 = rl,
    z1 = -rl,
    put = (x, y, z) => {
      x = Math.abs(x);
      if (y < 0.12 || y > H * dy || Math.abs(z) > rl || x > rw + 0.12) return;
      y < 1.1 && ((z0 = Math.min(z0, z)), (z1 = Math.max(z1, z)));
      let s = g[Math.min(N - 1, ((z + rl) / zs) | 0)],
        h = Math.min(H - 1, (y / dy) | 0);
      x > s[h] && (s[h] = x);
    };
  (group.updateMatrixWorld(!0), inv.copy(group.matrixWorld).invert());
  let walk = (o) => {
    if (o === skip || (o !== group && !o.visible)) return; // far cars are hidden at the root
    let a = o.isMesh && o.geometry?.getAttribute(`position`),
      mt = Array.isArray(o.material) ? o.material[0] : o.material;
    if (a && mt && mt.blending === 1 && !(mt.transparent && mt.opacity < 0.2)) {
      m.multiplyMatrices(inv, o.matrixWorld);
      let ix = o.geometry.index,
        n = ix ? ix.count : a.count;
      for (let i = 0; i + 2 < n; i += 3) {
        for (let k = 0; k < 3; k++) p[k].fromBufferAttribute(a, ix ? ix.getX(i + k) : i + k).applyMatrix4(m);
        let big = Math.max(p[0].distanceTo(p[1]), p[1].distanceTo(p[2]), p[2].distanceTo(p[0])),
          q = Math.min(24, Math.ceil(big / 0.13));
        for (let u = 0; u <= q; u++)
          for (let v = 0; v <= q - u; v++) {
            let U = u / q,
              V0 = v / q,
              W = 1 - U - V0;
            put(p[0].x * U + p[1].x * V0 + p[2].x * W, p[0].y * U + p[1].y * V0 + p[2].y * W, p[0].z * U + p[1].z * V0 + p[2].z * W);
          }
      }
    }
    for (let c of o.children) walk(c);
  };
  walk(group);
  let slices = [];
  for (let i = 0; i < N; i++) {
    let s = g[i],
      a = Math.max(z0, -rl + i * zs),
      c = Math.min(z1, -rl + (i + 1) * zs),
      top = 0,
      w = 0;
    for (let h = 0; h < H; h++) s[h] > 0.3 && (top = h + 1);
    for (let h = 0; h < 7; h++) w = Math.max(w, s[h]);
    if (!top || c - a < 0.02) continue;
    w = Math.min(w, rw);
    // the belt line: above it the cabin leans in
    let belt = top;
    for (let h = 5; h < top; h++)
      if (s[h] < w * 0.88) {
        belt = h;
        break;
      }
    let cw = 0;
    for (let h = belt; h < top; h++) cw += Math.min(rw, s[h]);
    slices.push({ a, c, w, y0: 0.16, y1: belt * dy });
    belt < top && slices.push({ a, c, w: cw / (top - belt), y0: belt * dy, y1: top * dy });
  }
  let hw = Math.min(rw, Math.max(...slices.map((s) => s.w)));
  b = { hw, hl: (z1 - z0) / 2, zc: (z0 + z1) / 2, top: Math.max(...slices.map((s) => s.y1)), slices };
  z6boxes.set(style, b);
  return b;
}
var z6bq = new It(),
  z6bo = new L(),
  z6bd = new L();
// ray against the slices; returns the distance and fills the world normal
function z6rayCar(o, d, max, group, box, min = 0, nrm) {
  (z6bq.copy(group.quaternion).invert(), z6bo.copy(o).sub(group.position).applyQuaternion(z6bq), z6bd.copy(d).applyQuaternion(z6bq));
  let best = max,
    ax = -1,
    O = [z6bo.x, z6bo.y, z6bo.z],
    D = [z6bd.x, z6bd.y, z6bd.z];
  for (let s of box.slices) {
    let lo = [-s.w, s.y0, s.a],
      hi = [s.w, s.y1, s.c],
      n = min,
      f = best,
      k = -1;
    for (let i = 0; i < 3 && n <= f; i++) {
      if (Math.abs(D[i]) < 1e-7) {
        (O[i] < lo[i] || O[i] > hi[i]) && (n = 1 / 0);
        continue;
      }
      let a = (lo[i] - O[i]) / D[i],
        b = (hi[i] - O[i]) / D[i];
      (a > b && ([a, b] = [b, a]), a > n && ((n = a), (k = i)), b < f && (f = b));
    }
    n <= f && n < best && ((best = n), (ax = k));
  }
  if (best >= max) return null;
  if (nrm) (nrm.set(0, 0, 0), ax < 0 ? (nrm.y = 1) : nrm.setComponent(ax, D[ax] > 0 ? -1 : 1), nrm.applyQuaternion(group.quaternion));
  return best;
}
// every car on the street as { car, group, box }
function* z6cars(G, skip) {
  for (let c of G.ambientTraffic) c !== skip && (yield { car: c, group: c.group, box: z6carBox(c.group, c.style, c.driverMesh) });
  for (let c of G.policeCruisers) c !== skip && ((c.hp ??= c.maxHp = 320), yield { car: c, group: c.group, box: z6carBox(c.group, `apd_cruiser`, c.driver) });
}
function z6rayCars(G, o, d, max, skip, nrm, min = 0) {
  let best = max,
    who = null;
  for (let k of z6cars(G, skip)) {
    let p = k.group.position,
      x = p.x - o.x,
      z = p.z - o.z,
      t = F.clamp(x * d.x + z * d.z, 0, best);
    if ((x - d.x * t) ** 2 + (z - d.z * t) ** 2 > 14.5) continue;
    let h = z6rayCar(o, d, best, k.group, k.box, min, nrm);
    h !== null && ((best = h), (who = k.car));
  }
  return who ? { dist: best, car: who } : null;
}
// turned rectangle against turned rectangle: how far A has to move to clear B
function z6clear(ax, az, ay, aw, al, bx, bz, by, bw, bl) {
  let best = 1 / 0,
    nx = 0,
    nz = 0,
    dx = ax - bx,
    dz = az - bz,
    A = [Math.cos(ay), -Math.sin(ay), Math.sin(ay), Math.cos(ay)],
    C = [Math.cos(by), -Math.sin(by), Math.sin(by), Math.cos(by)];
  for (let [x, z] of [[A[0], A[1]], [A[2], A[3]], [C[0], C[1]], [C[2], C[3]]]) {
    let r = aw * Math.abs(x * A[0] + z * A[1]) + al * Math.abs(x * A[2] + z * A[3]) + bw * Math.abs(x * C[0] + z * C[1]) + bl * Math.abs(x * C[2] + z * C[3]),
      d = dx * x + dz * z,
      o = r - Math.abs(d);
    if (o <= 0) return null;
    o < best && ((best = o), (nx = d < 0 ? -x : x), (nz = d < 0 ? -z : z));
  }
  return { d: best, nx, nz };
}
// keep a car's real outline out of walls, poles and the edge of the map
function z6carWalls(G, x, z, yaw, box) {
  let sx = Math.sin(yaw),
    cx = Math.cos(yaw),
    X = x + sx * box.zc,
    Z = z + cx * box.zc,
    b = G.map.worldBounds,
    head = Math.max(2.4, O0(x, z) + 1.75),
    R0 = Math.hypot(box.hw, box.hl),
    hits = [];
  for (let pass = 0; pass < 3; pass++) {
    let any = !1;
    for (let t of G.map.colliders) {
      if (head < t.minY || t.maxY < 0.32 || X + R0 < t.minX || X - R0 > t.maxX || Z + R0 < t.minZ || Z - R0 > t.maxZ) continue;
      let c = z6clear(X, Z, yaw, box.hw, box.hl, (t.minX + t.maxX) / 2, (t.minZ + t.maxZ) / 2, 0, (t.maxX - t.minX) / 2, (t.maxZ - t.minZ) / 2);
      c && ((X += c.nx * (c.d + 0.002)), (Z += c.nz * (c.d + 0.002)), (any = !0), hits.push(c));
    }
    if (!any) break;
  }
  let ex = Math.abs(cx) * box.hw + Math.abs(sx) * box.hl,
    ez = Math.abs(sx) * box.hw + Math.abs(cx) * box.hl,
    qx = F.clamp(X, b.minX + ex, b.maxX - ex),
    qz = F.clamp(Z, b.minZ + ez, b.maxZ - ez);
  (qx !== X && hits.push({ d: Math.abs(qx - X), nx: Math.sign(qx - X), nz: 0 }), qz !== Z && hits.push({ d: Math.abs(qz - Z), nx: 0, nz: Math.sign(qz - Z) }));
  let hit = hits.sort((a, b) => b.d - a.d)[0] ?? null;
  return { x: qx - sx * box.zc, z: qz - cx * box.zc, hit };
}
// the deepest car this outline is touching
function z6carTouch(G, me, x, z, yaw, box) {
  let best = null,
    X = x + Math.sin(yaw) * box.zc,
    Z = z + Math.cos(yaw) * box.zc,
    see = (car, group, o) => {
      let p = group.position,
        r = group.rotation.y;
      if ((p.x - X) ** 2 + (p.z - Z) ** 2 > 64) return;
      let c = z6clear(X, Z, yaw, box.hw, box.hl, p.x + Math.sin(r) * o.zc, p.z + Math.cos(r) * o.zc, r, o.hw, o.hl);
      c && (!best || c.d > best.d) && (best = { ...c, car });
    };
  for (let k of z6cars(G, me)) see(k.car, k.group, k.box);
  let v = G.activeStreetEvent?.vehicle;
  v?.group && !G.inPrison && see(v, v.group, z6carBox(v.group, v.style ?? `charger`));
  return best;
}
// someone on foot against one car: null, or the shortest way out
function z6footCar(x, z, r, group, box) {
  let p = group.position,
    yaw = group.rotation.y,
    s = Math.sin(yaw),
    c = Math.cos(yaw),
    dx = x - p.x,
    dz = z - p.z,
    u = dx * c - dz * s,
    v = dx * s + dz * c - box.zc,
    qx = F.clamp(u, -box.hw, box.hw),
    qz = F.clamp(v, -box.hl, box.hl),
    ox = u - qx,
    oz = v - qz,
    d = Math.hypot(ox, oz);
  if (d >= r) return null;
  if (d > 1e-5) ((ox = (ox / d) * (r - d)), (oz = (oz / d) * (r - d)));
  else {
    let a = box.hw - Math.abs(u),
      b = box.hl - Math.abs(v);
    a < b ? ((ox = (u < 0 ? -1 : 1) * (a + r)), (oz = 0)) : ((ox = 0), (oz = (v < 0 ? -1 : 1) * (b + r)));
  }
  return { x: ox * c + oz * s, z: -ox * s + oz * c, u, v };
}
// top of the car under this spot (0 when it isn't over the car)
function z6carTop(x, z, group, box) {
  let p = group.position,
    s = Math.sin(group.rotation.y),
    c = Math.cos(group.rotation.y),
    u = Math.abs((x - p.x) * c - (z - p.z) * s),
    v = (x - p.x) * s + (z - p.z) * c,
    t = 0;
  for (let k of box.slices) v >= k.a - 0.3 && v <= k.c + 0.3 && u <= k.w + 0.3 && (t = Math.max(t, k.y1));
  return p.y + t;
}
// people can't stand in or walk through cars any more
function z6carPeople(G, e) {
  if (G.inPrison || G.activeCutscene) return;
  let cars = [...z6cars(G, null)],
    v = G.activeStreetEvent?.vehicle;
  v?.group && cars.push({ car: v, group: v.group, box: z6carBox(v.group, v.style ?? `charger`) });
  let out = (o, r, x, z, k) => {
    let h = z6footCar(x, z, r, k.group, k.box);
    if (!h) return null;
    let m = Math.hypot(h.x, h.z) || 1,
      step = m < 0.6 ? 1 : Math.min(1, (6 * e + 0.02) / m), // eased only when something put them deep inside
      nx = x + h.x * step,
      nz = z + h.z * step;
    // walking straight into it: slide toward the nearer end
    if (o && Math.hypot(x - (o.z6px ?? x), z - (o.z6pz ?? z)) > 0.004) {
      let side = Math.abs(h.u) > k.box.hw - 0.05,
        sg = (side ? h.v : h.u) < 0 ? -1 : 1,
        a = k.group.rotation.y,
        q = 1.7 * e * sg;
      side ? ((nx += Math.sin(a) * q), (nz += Math.cos(a) * q)) : ((nx += Math.cos(a) * q), (nz -= Math.sin(a) * q));
    }
    return G.resolveHorizontalCollisions(nx, nz, r, 1.7);
  };
  for (let n of G.npcs) {
    if (!n.alive || n.inMissionVehicle || n.isSeated || n.headingToCar || G.storyHidden?.has(n.id)) continue;
    for (let k of cars) {
      if (Math.abs(k.group.position.x - n.x) > 4.5 || Math.abs(k.group.position.z - n.z) > 4.5) continue;
      let u = out(n, 0.34, n.x, n.z, k);
      u && ((n.x = u.x), (n.z = u.z), (n.y = N0(n.x, n.z)), n.rig.root.position.set(n.x, n.y, n.z));
    }
    ((n.z6px = n.x), (n.z6pz = n.z));
  }
  if (G.drivingVehicle || G.phase !== `playing`) return;
  for (let k of cars) {
    if (Math.abs(k.group.position.x - G.playerX) > 4.5 || Math.abs(k.group.position.z - G.playerZ) > 4.5) continue;
    // jumping: feet over the bonnet or boot clear it
    if (!G.playerOnGround && G.playerY > z6carTop(G.playerX, G.playerZ, k.group, k.box) - 0.05) continue;
    let u = out(null, 0.36, G.playerX, G.playerZ, k);
    u && ((G.playerX = u.x), (G.playerZ = u.z));
  }
}
// sliding along a wall: lose speed by how hard it's pressed and let the nose follow the wall
function z6scrape(t, hit, k, fx, fz, e) {
  t.curSpeed *= Math.exp(-(0.4 + k * 5) * e);
  let g = t.curSpeed >= 0 ? 1 : -1,
    d = fx * hit.nx + fz * hit.nz;
  // yaw grows toward (-cos, sin) of the current heading
  k < 0.8 && d * g < 0 && (t.yaw += Math.sign(-Math.cos(t.yaw) * hit.nx + Math.sin(t.yaw) * hit.nz) * g * k * (1 - k) * 6 * e);
}
// the driven car against every other car on the street, police included
function z6carBump(G, t, box, fx, fz, e) {
  let h = z6carTouch(G, t, t.x, t.z, t.yaw, box);
  if (!h) return;
  let u = z6carWalls(G, t.x + h.nx * h.d, t.z + h.nz * h.d, t.yaw, box),
    k = Math.abs(fx * h.nx + fz * h.nz),
    sp = Math.abs(t.curSpeed) * Math.max(k, 0.35),
    n = h.car;
  ((t.x = u.x), (t.z = u.z));
  G.placeVehicleOnTerrain(t.group, t.x, t.z, t.yaw);
  if (sp > 4 && t.crashCooldown <= 0) {
    t.crashCooldown = 0.35;
    G.sound.playVehicleCrash(Math.min(1, sp / 20));
    G.cameraShake = Math.max(G.cameraShake, 0.07);
    let g = t.curSpeed >= 0 ? 1 : -1,
      side = Math.sign(-Math.cos(t.yaw) * h.nx + Math.sin(t.yaw) * h.nz) || 1,
      p = Wy.set(t.x + fx * g * box.hl * k + Math.cos(t.yaw) * side * box.hw * (1 - k), O0(t.x, t.z) + 0.7, t.z + fz * g * box.hl * k - Math.sin(t.yaw) * side * box.hw * (1 - k));
    (G.spawnSparks(p, 0xfbbf24, 8), G.effekseer.play(`bullet_impact`, p, void 0, 1.25));
    t.curSpeed *= 1 - 0.55 * k;
    n.curSpeed !== void 0 && n.mode !== `parked` && (n.curSpeed *= 1 - k);
    n.style && n.mode === `traffic` && n.hornCooldown <= 0 && ((n.hornCooldown = 2), G.sound.playCarHorn(n.style === `pickup` || n.style === `box_truck`));
  } else z6scrape(t, h, k, fx, fz, e);
}
// shots at a drive-by car: its real shape, or the shooters leaning out of the windows
function z6hitDriveBy(G, ray) {
  let v = G.activeStreetEvent.vehicle,
    r = ray.ray,
    d = z6rayCar(r.origin, r.direction, ray.far, v.group, z6carBox(v.group, `charger`)),
    out = ray.intersectObjects([v.leftShooter.root, v.rightShooter.root], !0);
  d !== null && out.push({ distance: d, point: r.origin.clone().addScaledVector(r.direction, d) });
  return out.sort((a, b) => a.distance - b.distance);
}
