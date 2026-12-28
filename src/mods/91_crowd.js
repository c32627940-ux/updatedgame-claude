/* feet on something solid: prisoners and guards never step off a ledge, and drop if nothing holds them up */
function z6pFoot(G, r, dx, dz, e) {
  let S = G.prison.surfaces,
    at = (x, z) => R_(S, x, z, r.y),
    try1 = (ax, az) => {
      let t = G.resolveHorizontalCollisions(r.x + ax, r.z + az, 0.38, r.y + 1.68, !1, r.y);
      // no drop, and nobody on the ground floor walks up the side of the stairs
      let y = at(t.x, t.z);
      return r.y - y < 0.5 && !(r.y < 0.3 && y > 0.3) ? t : null;
    },
    t = try1(dx, dz) ?? try1(dx, 0) ?? try1(0, dz);
  t ? ((r.x = t.x), (r.z = t.z)) : (r.aiThinkTimer = Math.min(r.aiThinkTimer ?? 0, 0.3));
}
function z6pFall(G, r, e) {
  let y = R_(G.prison.surfaces, r.x, r.z, r.y);
  if (r.y - y > 0.5) ((r.z6v = (r.z6v ?? 0) + 14 * e), (r.y = Math.max(y, r.y - r.z6v * e)));
  else ((r.z6v = 0), (r.y = F.damp(r.y, y, 20, e)));
}
// upstairs, the other side is reached over the bridge
function z6pBridge(r) {
  let x = r.x - z6pX,
    tx = r.targetX - z6pX;
  if (r.y < 3 || Math.abs(r.targetY - r.y) > 1.2) return [r.targetX, r.targetZ];
  if (Math.abs(x) > 13 && Math.abs(tx) > 13 && x * tx > 0) return [r.targetX, r.targetZ];
  if (Math.abs(x) > 13 && Math.abs(r.z) > 1.2) return [z6pX + Math.sign(x) * 14.7, 0];
  if (Math.abs(tx) > 13) return [z6pX + Math.sign(tx) * 14.7, 0];
  return [r.targetX, F.clamp(r.targetZ, -1.4, 1.4)];
}

/* ---- the crowd: people walk the sidewalks, wait for the light, cross, and there are always some near you ---- */
var z6crowdN = (G) => (G.graphicsQuality === `low` && !G.isSoftwareGl ? 22 : G.graphicsQuality === `ultra` ? 42 : 34);
// a sidewalk corner: junction ix,iz and which side of each street
function z6corner2(n) {
  let [a, w] = z6cNS[n.ix],
    [b, h] = z6cEW[n.iz],
    hub = n.ix === 3 && n.iz === 3 ? 2.2 : 0;
  return { x: a + n.sx * (w + 2.1 + hub), z: b + n.sz * (h + 2.1 + hub) };
}
function z6cornerNext(n, prev) {
  let o = [
      { ...n, sx: -n.sx, cross: 1 },
      { ...n, sz: -n.sz, cross: 2 },
      { ix: n.ix + n.sx, iz: n.iz, sx: -n.sx, sz: n.sz },
      { ix: n.ix, iz: n.iz + n.sz, sx: n.sx, sz: -n.sz },
    ].filter((q) => q.ix >= 0 && q.ix < 7 && q.iz >= 0 && q.iz < 7 && !(prev && q.ix === prev.ix && q.iz === prev.iz && q.sx === prev.sx && q.sz === prev.sz)),
    walk = o.filter((q) => !q.cross),
    cross = o.filter((q) => q.cross);
  // mostly keep walking; cross about a third of the time
  let l = cross.length && (!walk.length || Math.random() < 0.34) ? cross : walk;
  return l[Math.floor(Math.random() * l.length)];
}
function z6pickCorner(i) {
  let q = z6cornerNext(i.z6n, i.z6o);
  ((i.z6o = i.z6n), (i.z6n = q), (i.z6lane = (Math.random() - 0.5) * 1.5), (i.z6st = 0));
}
// where a strolling person heads this frame
function z6stroll(G, i, e) {
  if (!i.z6n) return;
  let c = z6corner2(i.z6n),
    n = i.z6n,
    d = Math.hypot(c.x - i.x, c.z - i.z);
  if (d < 2.4) {
    z6pickCorner(i);
    ((n = i.z6n), (c = z6corner2(n)));
  }
  if (n.cross && !i.z6go) {
    // cross:1 walks over the north-south street, so it goes with east-west traffic
    let s = z6ringCorner(n.ix, n.iz) ? 2 : z6lightState(n.ix, n.iz, n.cross === 2, G.breatheTime);
    if (s !== 2) {
      ((i.targetX = i.x), (i.targetZ = i.z), (i.yaw = G.dampAngle(i.yaw, Math.atan2(-(c.x - i.x), -(c.z - i.z)), 5, e)));
      return;
    }
    i.z6go = !0;
  }
  n.cross || (i.z6go = !1);
  let off = n.cross ? 0 : (i.z6lane ?? 0),
    ns = Math.abs(c.z - i.z) > Math.abs(c.x - i.x);
  ((i.targetX = c.x + (ns && d > 6 ? off : 0)), (i.targetZ = c.z + (!ns && d > 6 ? off : 0)));
  // blocked: step round it, then turn back
  let moved = Math.hypot(i.x - (i.z6lx ?? i.x), i.z - (i.z6lz ?? i.z));
  ((i.z6lx = i.x), (i.z6lz = i.z), (i.z6st = moved < 0.35 * e ? (i.z6st ?? 0) + e : Math.max(0, (i.z6st ?? 0) - e * 0.5)));
  if (i.z6st > 0.25) {
    let k = i.strafeDir || 1,
      ux = (c.x - i.x) / (d || 1),
      uz = (c.z - i.z) / (d || 1);
    ((i.targetX = i.x + ux * 1.6 - uz * 3.4 * k), (i.targetZ = i.z + uz * 1.6 + ux * 3.4 * k));
    if (i.z6st > 1.4 && !i.z6fl) ((i.strafeDir = -k), (i.z6fl = !0));
    if (i.z6st > 4) {
      let o = i.z6o;
      (o && !n.cross && ((i.z6o = i.z6n), (i.z6n = { ...o, cross: 0 })), (i.z6st = 0), (i.z6fl = !1));
    }
  } else i.z6fl = !1;
}
function z6crowdPlace(G, i, near, far) {
  let cam = G.camera.position,
    look = G.camera.getWorldDirection(new L());
  for (let k = 0; k < 60; k++) {
    let n = { ix: Math.floor(Math.random() * 7), iz: Math.floor(Math.random() * 7), sx: Math.random() < 0.5 ? -1 : 1, sz: Math.random() < 0.5 ? -1 : 1 },
      q = z6cornerNext(n, null);
    if (!q || q.cross) continue;
    let a = z6corner2(n),
      b = z6corner2(q),
      t = Math.random(),
      x = a.x + (b.x - a.x) * t,
      z = a.z + (b.z - a.z) * t,
      d = Math.hypot(x - G.playerX, z - G.playerZ);
    if (d < near || d > far) continue;
    // never pop in where the camera can see it close up
    if (near > 15 && (x - cam.x) * look.x + (z - cam.z) * look.z > 0 && G.hasLineOfSight(cam.x, cam.y, cam.z, x, N0(x, z) + 1.6, z)) continue;
    let u = G.resolveHorizontalCollisions(x, z, 0.5, 1.7);
    if (Math.hypot(u.x - x, u.z - z) > 0.3 || G.npcs.some((o) => o !== i && Math.hypot(o.x - x, o.z - z) < 1.6)) continue;
    ((i.x = i.homeX = i.targetX = x), (i.z = i.homeZ = i.targetZ = z), (i.y = N0(x, z)), (i.z6n = q), (i.z6o = n), (i.z6go = !1), (i.z6st = 0), (i.z6lx = x), (i.z6lz = z), (i.z6lane = (Math.random() - 0.5) * 1.5));
    ((i.yaw = Math.atan2(-(b.x - x), -(b.z - z))), i.rig.root.position.set(x, i.y, z));
    return !0;
  }
  return !1;
}
function z6crowd(G, e) {
  if (G.phase !== `playing` || G.inPrison) return;
  let S = (G.z6cr ??= { t: 0, k: 0, on: !1 }),
    C = G.npcs.filter((n) => n.isCivilian && n.id.startsWith(`civ_`));
  if (!S.on) {
    S.on = !0;
    for (let n of C) n.alive && z6crowdPlace(G, n, 7, 62);
    return;
  }
  // small in the distance: skip drawing them
  for (let n of C) n.alive && (n.rig.root.visible = (n.x - G.playerX) ** 2 + (n.z - G.playerZ) ** 2 < (G.graphicsQuality === `ultra` ? 8100 : 5476));
  if ((S.t -= e) > 0) return;
  S.t = 0.12;
  let n = C[S.k++ % C.length];
  if (!n || !n.alive || n.panicTimer > 0 || n.isMissionNpc || n.isEventNpc || (n.socialState && n.socialState !== `stroll`) || G.storyHidden?.has(n.id)) return;
  Math.hypot(n.x - G.playerX, n.z - G.playerZ) > 76 && z6crowdPlace(G, n, 18, 66);
}
