/* street fixes: ground-hugging medians, walkable hills, fist fights, gun mods lost on death */

/* bend a long flat prop so it follows the ground; the later lift pass adds the height at its centre */
function z6hug(o) {
  o.updateMatrixWorld(!0);
  let base = O0(o.position.x, o.position.z),
    v = new L();
  o.traverse((m) => {
    if (!m.isMesh) return;
    m.geometry = m.geometry.clone();
    let p = m.geometry.attributes.position,
      inv = m.matrixWorld.clone().invert();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld);
      v.y += O0(v.x, v.z) - base;
      v.applyMatrix4(inv);
      p.setXYZ(i, v.x, v.y, v.z);
    }
    ((p.needsUpdate = !0), m.geometry.computeBoundingSphere(), m.geometry.computeBoundingBox());
  });
  return o;
}

/* grass hills: remember each dome so people walk over it instead of through it */
function z6dome(m) {
  (z6dome.list ??= []).push({ x: m.position.x, y: m.position.y, z: m.position.z, rx: m.scale.x, ry: m.scale.y, rz: m.scale.z, c: Math.cos(m.rotation.y), s: Math.sin(m.rotation.y) });
}
function z6domeY(x, z, y) {
  let l = z6dome.list;
  if (l)
    for (let d of l) {
      let a = x - d.x,
        b = z - d.z;
      if (a * a + b * b > 110) continue;
      let u = (a * d.c - b * d.s) / d.rx,
        w = (a * d.s + b * d.c) / d.rz,
        q = 1 - u * u - w * w;
      q > 0 && (y = Math.max(y, d.y + d.ry * Math.sqrt(q)));
    }
  return y;
}

/* most opps swing first when you have no gun out */
function z6fists(G, n, onPlayer) {
  if (!onPlayer || n.isApd || n.isCivilian || n.isMissionNpc || (n.role && n.role.startsWith(`event_`)) || G.inPrison || G.activeMission) return !1;
  if (G.playerFiredRecently > 0 || !G.holstered) n.z6gun = G.breatheTime + 14;
  if (G.drivingVehicle || G.breatheTime < (n.z6gun ?? 0)) return !1;
  return (n.z6hands ??= Math.random() < 0.8);
}
function z6brawl(G, n, dist, dt) {
  ((n.z6cd = (n.z6cd ?? 0.5) - dt), (n.z6seen = G.breatheTime));
  if (dist > 1.6 || n.z6cd > 0 || G.phase !== `playing`) return;
  ((n.z6cd = 0.85 + Math.random() * 0.5), (n.z6sw = 0.26), (n.z6left = !n.z6left));
  if (Math.random() < 0.7) {
    (G.sound.playMeleeHit(!1, !1), G.damagePlayer(8, n.x, n.z, n.name, n.faction, `Fists`));
  } else G.sound.playMeleeSwing(!1);
}
function z6brawlPose(n, dt) {
  n.z6sw = Math.max(0, (n.z6sw ?? 0) - dt);
  let r = n.rig,
    k = Math.sin((n.z6sw / 0.26) * Math.PI),
    a = n.z6left ? 0 : k,
    b = n.z6left ? k : 0;
  r.weaponRig.group.visible = !1;
  ((r.rightArm.rotation.x = 0.85 + a * 0.65), (r.rightElbow.rotation.x = 1.55 - a * 1.3));
  ((r.leftArm.rotation.x = 0.85 + b * 0.65), (r.leftElbow.rotation.x = 1.55 - b * 1.3));
  (r.torsoPivot && (r.torsoPivot.rotation.y = 0.3 * (a - b)), r.applyHandPose?.(`fist`));
}
/* your own punch: only when no gun is out and someone is squaring up, or you own no gun */
function z6punch(G) {
  let fx = -Math.sin(G.playerYaw),
    fz = -Math.cos(G.playerYaw),
    best = null,
    bd = 2.3,
    foe = !1;
  for (let n of G.npcs) {
    if (!n.alive || n.faction === G.playerGang || n.isMissionNpc) continue;
    let x = n.x - G.playerX,
      z = n.z - G.playerZ,
      d = Math.hypot(x, z);
    n.z6seen > G.breatheTime - 1 && d < 5 && (foe = !0);
    d < bd && (x * fx + z * fz) / (d || 1) > 0.4 && ((bd = d), (best = n));
  }
  if (!foe && (G.hasAnyOwnedWeapon() || !best)) return !1;
  if ((G.meleeCooldown ?? 0) > 0) return !0;
  ((G.meleeCooldown = 0.38), (G.meleeSwingTimer = 0.24), (G.meleeSwingLeft = !G.meleeSwingLeft));
  if (best) {
    (G.sound.playMeleeHit(!1, !1), (G.cameraShake = Math.min(0.08, G.cameraShake + 0.03)));
    G.damageNpc(best, 24, `YOU`, G.playerGang, `Fists`, !1, !1, new L(best.x, best.y + 1.45, best.z), G.playerX, G.playerZ);
  } else G.sound.playMeleeSwing(!1);
  return !0;
}
function z6punchTick(G, dt) {
  (G.meleeCooldown > 0 && (G.meleeCooldown = Math.max(0, G.meleeCooldown - dt)), G.meleeSwingTimer > 0 && (G.meleeSwingTimer = Math.max(0, G.meleeSwingTimer - dt)));
}

/* story waves: everybody spawns outside, in the open, on the street side of the shop */
function z6waveSpot(S, at, i, n, wave, spread) {
  let G = S.e,
    y = N0(at.x, at.z),
    shop = null,
    front = null,
    best = 16;
  for (let s of G.map.stores) {
    let d = Math.hypot(s.x - at.x, s.z - at.z);
    d < best && ((best = d), (shop = s));
  }
  shop && (front = Math.atan2(at.z - shop.z, at.x - shop.x));
  let used = (S.waveSpots ??= []);
  i === 0 && (used.length = 0);
  let arc = front === null ? Math.PI * 2 : Math.PI * 0.8,
    want = front === null ? (i / n) * arc + wave * 1.1 : front - arc / 2 + ((i + 0.5) / n) * arc;
  for (let r of [spread, spread * 0.85, spread * 1.15, spread * 0.7, spread * 0.55])
    for (let k = 0; k < 15; k++) {
      let off = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.17,
        a = want + off;
      if (front !== null && Math.abs(a - front) > arc / 2 + 0.05) continue;
      let x = at.x + Math.cos(a) * r,
        z = at.z + Math.sin(a) * r,
        u = G.resolveHorizontalCollisions(x, z, 0.7, 1.75);
      if (Math.hypot(u.x - x, u.z - z) > 0.05 || used.some((p) => Math.hypot(p.x - x, p.z - z) < 2.2)) continue;
      if (!G.hasLineOfSight(at.x, y + 1.6, at.z, x, N0(x, z) + 1.4, z)) continue;
      let p = { x, z };
      return (used.push(p), p);
    }
  return null;
}
/* while a wave is on: send other gangs' regulars home so only the wave is out there, and keep the wave coming */
function z6waveTick(S, at) {
  let G = S.e,
    ids = G.activeMission.targetNpcIds;
  for (let n of G.npcs) {
    if (n.isMissionNpc) {
      if (n.alive && ids.includes(n.id)) {
        n.alertTimer < 5 && (n.alertTimer = 60);
        Math.hypot(n.x - at.x, n.z - at.z) > 30 && ((n.targetX = G.playerX), (n.targetZ = G.playerZ));
      }
      continue;
    }
    if (n.isApd || n.isCivilian || n.isEventNpc || n.isSeated || n.faction === G.playerGang || Math.hypot(n.x - at.x, n.z - at.z) > 60) continue;
    if (n.alive) {
      ((n.alive = !1), (n.deadBodyTimer = 0), (n.rig.root.visible = !1), (n.rig.contactShadow.visible = !1));
    }
    n.respawnTimer < 9 && (n.respawnTimer = 9);
  }
}
