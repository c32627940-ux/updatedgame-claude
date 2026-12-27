/* traffic that takes turns, keeps its distance and corners properly; tougher police; meaner drive-bys */
var z6NSx = [-228, -148, -72, 0, 72, 148, 228],
  z6EWz = [-188, -112, -62, 0, 62, 112, 188];

// every junction has a timed right of way: 5 s one way, 1.5 s clear, 5 s the other
function z6green(ix, iz, ns, t) {
  let p = (t + ((ix * 13 + iz * 7) % 13) + 130) % 13;
  return ns ? p < 5 : p >= 6.5 && p < 11.5;
}
// distance a car may still roll before the stop line of the next junction (Infinity = clear)
function z6stopLine(x, z, c, l, t, v) {
  let ns = Math.abs(l) > 0.7;
  if (!ns && Math.abs(c) < 0.7) return 1 / 0;
  let best = 1 / 0;
  for (let ix = 0; ix < 7; ix++)
    for (let iz = 0; iz < 7; iz++) {
      let dx = z6NSx[ix] - x,
        dz = z6EWz[iz] - z,
        side = Math.abs(ns ? dx : dz);
      if (side > 8) continue;
      let hub = ix === 3 && iz === 3,
        d = dx * c + dz * l - (hub ? 19 : 11);
      // already past the line (or too close to stop): keep going and clear the junction
      if (d < -1.2 || d > 34 || d >= best) continue;
      z6green(ix, iz, ns, t) || (d < (v * v) / 26 - 1.5 && d < 1) || (best = d);
    }
  return best;
}
// nearest vehicle in front, along a lane-wide corridor
function z6ahead(G, me, x, z, c, l, width = 2.35) {
  let best = 1 / 0,
    who = null,
    see = (o, ox, oz, still) => {
      if (o === me) return;
      let dx = ox - x,
        dz = oz - z,
        d = dx * c + dz * l;
      if (d < 0.8 || d > 32 || d >= best || Math.abs(dz * c - dx * l) > width) return;
      ((best = d), (who = { o, still }));
    };
  for (let o of G.ambientTraffic) see(o, o.x, o.z, o.mode !== `traffic` && Math.abs(o.curSpeed) < 0.6);
  for (let o of G.policeCruisers) see(o, o.group.position.x, o.group.position.z, o.response?.mode === `scene`);
  let v = G.activeStreetEvent?.vehicle;
  v && see(v, v.x, v.z, v.wrecked);
  return { d: best, who };
}
function z6walker(G, x, z, c, l) {
  for (let n of G.npcs) {
    if (!n.alive || n.inMissionVehicle || n.isSeated) continue;
    let dx = n.x - x,
      dz = n.z - z,
      d = dx * c + dz * l;
    if (d > 1.5 && d < 9 && Math.abs(dz * c - dx * l) < 1.5) return !0;
  }
  return !1;
}
// position on a loop with rounded corners
function z6lane(w, i, t) {
  let n = w.length,
    a = w[i],
    b = w[(i + 1) % n],
    L = Math.hypot(b.x - a.x, b.z - a.z) || 1,
    s = t * L,
    curve = (p, q, r, k) => {
      let u = 1 - k,
        d1 = Math.hypot(p.x - q.x, p.z - q.z) || 1,
        d2 = Math.hypot(r.x - q.x, r.z - q.z) || 1,
        R1 = Math.min(6, d1 / 2),
        R2 = Math.min(6, d2 / 2),
        A = { x: q.x + ((p.x - q.x) / d1) * R1, z: q.z + ((p.z - q.z) / d1) * R1 },
        B0 = { x: q.x + ((r.x - q.x) / d2) * R2, z: q.z + ((r.z - q.z) / d2) * R2 };
      return { x: u * u * A.x + 2 * u * k * q.x + k * k * B0.x, z: u * u * A.z + 2 * u * k * q.z + k * k * B0.z, dx: 2 * u * (q.x - A.x) + 2 * k * (B0.x - q.x), dz: 2 * u * (q.z - A.z) + 2 * k * (B0.z - q.z) };
    },
    R = Math.min(6, L / 2),
    o =
      s > L - R
        ? curve(a, b, w[(i + 2) % n], ((s - (L - R)) / R) * 0.5)
        : s < R
          ? curve(w[(i + n - 1) % n], a, b, 0.5 + (s / R) * 0.5)
          : { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, dx: b.x - a.x, dz: b.z - a.z },
    m = Math.hypot(o.dx, o.dz) || 1;
  return { x: o.x, z: o.z, c: o.dx / m, l: o.dz / m, L, left: L - s };
}
function z6corner(w, i) {
  let n = w.length,
    a = w[i],
    b = w[(i + 1) % n],
    c = w[(i + 2) % n],
    r = Math.atan2(b.x - a.x, b.z - a.z) - Math.atan2(c.x - b.x, c.z - b.z);
  return Math.abs(Math.atan2(Math.sin(r), Math.cos(r)));
}
// speed this vehicle should aim for right now
function z6pace(G, me, p, top, e, sirens) {
  let i = me.segIdx,
    u = top,
    v = me.curSpeed,
    turn = z6corner(me.waypoints, i);
  turn > 0.5 && (u = Math.min(u, 6.4 + Math.max(0, p.left - 4) * 0.75));
  sirens || (u = Math.min(u, Math.max(0, z6stopLine(p.x, p.z, p.c, p.l, G.breatheTime, v)) * 0.85));
  let f = z6ahead(G, me, p.x, p.z, p.c, p.l),
    gap = f.d - (me.style === `box_truck` || f.who?.o.style === `box_truck` ? 8.4 : 6.4);
  me.z6jam = v < 0.4 && f.who && gap < 1.5 ? (me.z6jam ?? 0) + e : 0;
  if (me.z6slip > 0) ((me.z6slip -= e), (u = Math.min(u, 5.5)));
  else {
    u = Math.min(u, Math.max(0, gap) * 0.95);
    // stuck behind something that isn't going to move: pull round it when the other side is clear
    let still = f.who?.still && me.z6jam > 1.6;
    if (still || me.z6jam > 6) {
      let o = z6ahead(G, me, p.x + p.l * 4.6, p.z - p.c * 4.6, p.c, p.l, 2.4);
      (!still || o.d > 26) && ((me.z6slip = 3.6), (me.z6jam = 0));
    }
  }
  return u;
}
function z6traffic(G, n, e) {
  let p = z6lane(n.waypoints, n.segIdx, n.segT),
    u = z6pace(G, n, p, n.speed, e, !1),
    off = n.z6slip > 0 ? -3 : 0;
  // blue lights coming up behind: pull right and wait
  for (let k of G.policeCruisers) {
    if (!k.code3 || k.response?.mode !== `drive` || k.curSpeed < 4) continue;
    let dx = k.group.position.x - n.x,
      dz = k.group.position.z - n.z,
      d = dx * p.c + dz * p.l;
    d < 2 && d > -30 && Math.abs(dz * p.c - dx * p.l) < 5 && ((off = 2.3), (u = Math.min(u, d > -16 ? 0 : 3)));
  }
  if (G.phase === `playing`) {
    let dx = G.playerX - n.x,
      dz = G.playerZ - n.z,
      d = dx * p.c + dz * p.l,
      s = Math.abs(dz * p.c - dx * p.l),
      foot = !G.drivingVehicle && d > 0 && d < 13 && s < 2.3,
      walk = !foot && u > 0 && z6walker(G, n.x, n.z, p.c, p.l);
    n.z6wait = foot || walk ? (n.z6wait ?? 0) + e : 0;
    if (foot || (walk && n.z6wait < 7)) {
      u = Math.min(u, Math.max(0, (foot ? d : 4) - 5) * 0.9);
      n.z6wait > 1.2 && n.hornCooldown <= 0 && ((n.hornCooldown = 4 + Math.random() * 4), Math.hypot(dx, dz) < 45 && G.sound.playCarHorn(n.style === `pickup` || n.style === `box_truck`));
    }
  }
  let brake = u < n.curSpeed - 1.2;
  n.curSpeed = F.damp(n.curSpeed, u, u < n.curSpeed ? 5.2 : 1.5, e);
  n.curSpeed < 0.03 && u < 0.1 && (n.curSpeed = 0);
  ((n.segT += (n.curSpeed * e) / p.L), n.segT >= 1 && (--n.segT, (n.segIdx = (n.segIdx + 1) % n.waypoints.length)));
  p = z6lane(n.waypoints, n.segIdx, n.segT);
  n.z6off = F.damp(n.z6off ?? 0, off, n.curSpeed > 1 ? 1.6 : 0.5, e);
  let ox = n.x,
    oz = n.z,
    yaw = Math.atan2(-p.c, -p.l);
  ((n.x = p.x - p.l * n.z6off), (n.z = p.z + p.c * n.z6off));
  Math.hypot(n.x - ox, n.z - oz) > 0.004 && (yaw += F.clamp((off - n.z6off) * -0.09, -0.24, 0.24));
  n.yaw = G.dampAngle(n.yaw, yaw, 9, e);
  G.placeVehicleOnTerrain(n.group, n.x, n.z, n.yaw);
  if (n.rig) {
    n.wheelSpin -= (n.curSpeed * e) / n.rig.wheelRadius;
    for (let e of n.rig.wheelSpinGroups) e.rotation.x = n.wheelSpin;
    n.rig.brakeLightMat.color.setHex(brake || n.curSpeed < 0.2 ? 0xff2b3d : 0xa91422);
  }
}
// patrol cars share the lanes and the rules (unless the lights are on)
function z6patrol(G, n, top, e) {
  let p = z6lane(n.waypoints, n.segIdx, n.segT),
    u = top > 0 ? z6pace(G, n, p, top, e, n.code3) : 0;
  n.curSpeed = F.damp(n.curSpeed, u, u < n.curSpeed ? 5.2 : 1.8, e);
  ((n.segT += (n.curSpeed * e) / p.L), n.segT >= 1 && (--n.segT, (n.segIdx = (n.segIdx + 1) % n.waypoints.length)));
  p = z6lane(n.waypoints, n.segIdx, n.segT);
  n.z6off = F.damp(n.z6off ?? 0, n.z6slip > 0 ? -3 : 0, 1.6, e);
  G.placeVehicleOnTerrain(n.group, p.x - p.l * n.z6off, p.z + p.c * n.z6off, Math.atan2(-p.c, -p.l));
}

/* ---- police backup: squads keep coming while you're hot ---- */
function z6backup(G, e) {
  let S = (G.z6bk ??= { ids: [], t: 9, n: 0 }),
    lv = G.inPrison ? 0 : G.getWantedLevel();
  S.ids = S.ids.filter((id) => {
    let n = G.npcById.get(id);
    if (!n) return !1;
    let d = Math.hypot(n.x - G.playerX, n.z - G.playerZ);
    if ((n.alive ? lv < 1 && d > 34 : n.deadBodyTimer <= 0) || d > 130 || G.inPrison) return (G.removeMissionNpc(id), !1);
    return (n.alive && lv >= 1 && ((n.alertTimer = Math.max(n.alertTimer, 6)), n.cachedTargetIsPlayer || ((n.investigateTimer = 5), (n.gunfireX = G.lastKnownPlayerX), (n.gunfireZ = G.lastKnownPlayerZ))), !0);
  });
  if (lv < 2 || G.phase !== `playing` || G.activeCutscene || G.activeMission?.def.category === `story`) {
    S.t = Math.max(S.t, 6);
    return;
  }
  if ((S.t -= e) > 0) return;
  let alive = S.ids.filter((id) => G.npcById.get(id)?.alive).length,
    want = Math.min([0, 0, 2, 3, 4, 5][lv], [0, 0, 2, 4, 6, 7][lv] - alive);
  S.t = [0, 0, 26, 21, 17, 14][lv];
  if (want <= 0) return;
  // step off a street, out of sight, 38-60 m away
  let best = null;
  for (let k = 0; k < 26 && !best; k++) {
    let a = Math.random() * 6.283,
      r = 38 + Math.random() * 22,
      x = F.clamp(G.lastKnownPlayerX + Math.cos(a) * r, -280, 280),
      z = F.clamp(G.lastKnownPlayerZ + Math.sin(a) * r, -226, 226),
      u = G.resolveHorizontalCollisions(x, z, 0.8, 1.75);
    if (Math.hypot(u.x - x, u.z - z) > 0.05 || Math.hypot(x - G.playerX, z - G.playerZ) < 30) continue;
    (k > 18 || !G.hasLineOfSight(G.playerX, G.playerY + 1.6, G.playerZ, x, N0(x, z) + 1.5, z)) && (best = { x, z });
  }
  if (!best) return void (S.t = 3);
  let roles = [`rush`, `flank_left`, `flank_right`, `suppress`];
  for (let i = 0; i < want; i++) {
    let gun = lv >= 4 ? (i % 3 === 2 ? `shotgun` : `arp`) : lv === 3 && i % 2 === 0 ? `arp` : `glock_switch`,
      n = G.spawnMissionNpc(`apd`, best.x + (i % 3) * 1.5 - 1.5, best.z + Math.floor(i / 3) * 1.6, lv >= 4 ? `APD SWAT` : `APD Officer`, gun, [0, 0, 100, 115, 140, 160][lv], `backup`, 40 + (S.n++ % 50));
    ((n.alertTimer = 20), (n.investigateTimer = 20), (n.gunfireX = G.lastKnownPlayerX), (n.gunfireZ = G.lastKnownPlayerZ), (n.targetX = G.lastKnownPlayerX), (n.targetZ = G.lastKnownPlayerZ));
    ((n.swarmRole = roles[i % 4]), (n.swarmSlot = i), (n.swarmTimer = 40), (n.swarmAnchorX = G.lastKnownPlayerX), (n.swarmAnchorZ = G.lastKnownPlayerZ), S.ids.push(n.id));
  }
  (G.sound.playDistantSiren(), G.showBanner(lv >= 4 ? `SWAT MOVING IN · ${want} UNITS` : `APD BACKUP ON THE WAY · ${want} OFFICERS`));
}

/* ---- drive-bys: they spin the block, and sometimes hop out ---- */
function z6spin(G, t, n, i, r, e) {
  if (n.z6turn > 0) {
    // U-turn into the other lane
    ((n.z6turn = Math.max(0, n.z6turn - e)), (n.speed = Math.min(n.speed, 9)));
    let k = 1 - n.z6turn / 1.9,
      a = k * Math.PI,
      R0 = 3.2,
      s = n.z6from;
    n.axis === `x`
      ? ((n.x = s.x + s.dir * Math.sin(a) * R0 * 1.5), (n.z = s.z - s.dir * (1 - Math.cos(a)) * R0))
      : ((n.z = s.z + s.dir * Math.sin(a) * R0 * 1.5), (n.x = s.x + s.dir * (1 - Math.cos(a)) * R0));
    n.yaw = s.yaw + a;
    n.z6turn === 0 && ((n.dir = -s.dir), (n.endCoord = -n.endCoord), (n.honkedNear = !1), (n.z6pass = 1), (n.speed = 9));
    return !0;
  }
  if (!n.z6pass && i < -34 && Math.abs(n.axis === `x` ? n.x : n.z) < (n.axis === `x` ? 262 : 206)) {
    ((n.z6turn = 1.9), (n.z6from = { x: n.x, z: n.z, dir: n.dir, yaw: n.yaw }), (t.timeLeft = Math.max(t.timeLeft, 24)), G.sound.playDriveByAlert(), G.showBanner(`${gd[n.faction].shortName} SPINNING THE BLOCK · THEY'RE COMING BACK`));
    return !0;
  }
  if (n.z6pass && n.z6hop === void 0 && i < 20 && i > 4 && r < 30) n.z6hop = Math.random() < (G.playerRep >= 300 ? 0.7 : 0.45) ? 1.7 : 0;
  if (n.z6hop > 0) {
    ((n.speed = F.damp(n.speed, 0, 6, e)), (n.z6hop -= n.speed < 1 ? e : 0));
    if (n.z6hop <= 0) {
      let side = n.axis === `x` ? { x: 0, z: 1 } : { x: 1, z: 0 },
        roles = [`rush`, `flank_left`, `flank_right`];
      for (let k = 0; k < 3; k++) {
        let s = k % 2 ? 1 : -1,
          q = G.spawnEventNpc(n.faction, n.x + side.x * 2.2 * s + side.z * (k - 1) * 1.6, n.z + side.z * 2.2 * s + side.x * (k - 1) * 1.6, `event_raider`, t.id, k);
        ((q.swarmRole = roles[k]), (q.swarmSlot = k), (q.swarmTimer = 45), (q.swarmAnchorX = G.playerX), (q.swarmAnchorZ = G.playerZ), t.npcIds.push(q.id));
      }
      ((t.total = 3), G.sound.playCarDoor(!1), G.showBanner(`THEY HOPPED OUT · DROP ALL 3`));
    }
    return !1;
  }
  return !1;
}
// the car is gone but the shooters it dropped are still here: keep the event going on foot
function z6onFoot(G, t) {
  if (!t.npcIds.some((id) => G.npcById.get(id)?.alive)) return !1;
  let v = t.vehicle;
  v.wrecked && (t.rewardCash = 150);
  (G.scene.remove(v.group), v.leftFlash.material.dispose(), v.rightFlash.material.dispose(), (G.driveByHitboxes.length = 0));
  ((t.vehicle = null), (t.type = `creeping`), (t.title = `${gd[t.faction].shortName} HIT SQUAD`), (t.subtitle = `They hopped out. Drop the shooters`), (t.timeLeft = 45), G.emitHud());
  return !0;
}
