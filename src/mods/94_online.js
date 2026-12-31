/* 1.0.19 - online: up to 4 players, one of them hosting from their own PC (Windows app).
   Everyone runs their own street; what is shared is the players: where they are, what they hold, drive, shoot and hit. */
var z6ol = { on: !1, id: 0, host: !1, peers: new Map(), av: [], k: 0, d: 0, prot: 0, feed: [], q: 0, code: ``, reach: `` };
var z6olNet = () => window.desktopApp?.net;
var z6olVer = `1.0.20`;
var z6olNum = (v, lo, hi, d = 0) => (typeof v === `number` && v === v ? Math.max(lo, Math.min(hi, v)) : d);
var z6olName = (s) => String(s ?? ``).replace(/[^\p{L}\p{N} _.\-]/gu, ``).trim().slice(0, 14) || `Player`;
/* only what the character creator could have made gets through */
function z6olLook(o) {
  let d = z6lDef(),
    r = {};
  for (let k in d) {
    let v = o?.[k];
    r[k] = Array.isArray(d[k])
      ? Array.isArray(v)
        ? v.filter((s) => typeof s === `string` && /^\w{1,30}$/.test(s)).slice(0, 16)
        : d[k]
      : typeof d[k] === `number`
        ? z6olNum(v, 0, 0xffffff, d[k])
        : typeof v === `string` && /^\w{1,30}$/.test(v)
          ? v
          : d[k];
  }
  return r;
}
function z6olMe(G) {
  let dr = G.rpProfile?.drip ?? {};
  return { t: `p`, name: z6ol.name, gang: G.playerGang, look: z6L, drip: { hat: dr.hat, chain: dr.chain }, w: G.currentWeapon, mods: G.getPlayerWeaponMods(G.currentWeapon) };
}
function z6olSend(m, to) {
  z6ol.on && z6olNet()?.send(m, to);
}
/* ---- other players ---- */
function z6olPeer(id, hello) {
  let p = z6ol.peers.get(id);
  p || ((p = { id, name: `Player`, gang: null, k: 0, d: 0, buf: [], off: null, st: null }), z6ol.peers.set(id, p));
  hello && ((p.name = z6olName(hello.name)), hd.includes(hello.gang) && (p.gang = hello.gang));
  return p;
}
function z6olBuild(G, p) {
  let id = `net_` + p.id,
    pose = null;
  if (p.av) ((pose = [p.av.x, p.av.y, p.av.z]), z6olDrop(G, p));
  let keep = z6L,
    kl = z6cLast,
    rig;
  let make = (look) => {
    z6L = look;
    rig = _2(p.gang, `glock_switch`, G.textures.contactShadow, 0, id, G.textures.woodGrain, G.textures.fabricNormal, G.textures.metalNormal, G.textures.glowHalo, {
      ...G.pbrMaps,
      dripCapTex: G.textures.dripCapTex,
      backpackTex: G.textures.backpackTextures[p.gang],
      isPlayer: !0,
    });
    let ok = (s) => (typeof s === `string` && /^\w{1,30}$/.test(s) ? s : `none`);
    Gf(rig, { hat: ok(p.drip?.hat), chain: ok(p.drip?.chain), outfit: `` }, p.gang);
  };
  try {
    try {
      make(z6olLook(p.look));
    } catch {
      make(z6lDef());
    }
  } finally {
    ((z6L = keep), (z6cLast = kl), z6cFpsSync());
  }
  _0(rig.root);
  G.scene.add(rig.root);
  let a = (p.av = {
    id,
    z6net: p.id,
    p,
    rig,
    name: p.name,
    faction: p.gang,
    isApd: !1,
    isCivilian: !1,
    weaponId: `glock_switch`,
    alive: !0,
    hp: 100,
    maxHp: 100,
    alertTimer: 9,
    flinchTimer: 0,
    flinchZone: `torso`,
    x: pose?.[0] ?? 0,
    y: pose?.[1] ?? 0,
    z: pose?.[2] ?? 0,
    yaw: 0,
    walkPhase: 0,
    firingRecentlyTimer: 0,
    muzzleFlashTimer: 0,
    fall: 1,
    sw: 0,
    left: !1,
  });
  rig.root.visible = !1;
  G.npcHitboxes.push(rig.headHitbox, rig.bodyHitbox);
  G.npcById.set(id, a);
  z6ol.av.push(a);
  z6olTag(p);
  z6olGun(G, p);
}
function z6olDrop(G, p) {
  let a = p.av;
  if (!a) return;
  (G.scene.remove(a.rig.root), a.car && G.scene.remove(a.car.g));
  G.npcHitboxes = G.npcHitboxes.filter((h) => h !== a.rig.headHitbox && h !== a.rig.bodyHitbox);
  (G.npcById.delete(a.id), (z6ol.av = z6ol.av.filter((q) => q !== a)), (p.av = null));
}
function z6olGun(G, p) {
  let a = p.av;
  if (!a) return;
  let w = wd.includes(p.w) ? p.w : `glock_switch`,
    m = {};
  for (let k of [`glockSwitch`, `arpBinary`, `extendedMags`, `hollowPoints`, `tacticalGrip`, `redDot`, `suppressor`, `laserSight`]) m[k] = !!p.mods?.[k];
  a.weaponId = w;
  a.rig.weaponMount.clear();
  let g = (a.rig.weaponRig = Eg(w, G.textures.woodGrain, p.gang, G.textures.metalNormal, G.textures.glowHalo, G.textures.metalRoughness, !1, w === `glock_switch` && m.glockSwitch, m.extendedMags, m));
  (g.group.position.copy(g.tpsMountOffset), _0(g.group), a.rig.weaponMount.add(g.group), g.laserBeam && (g.laserBeam.visible = !1));
  a.rig.z6g = void 0;
}
/* name over the head */
function z6olTag(p) {
  let c = document.createElement(`canvas`);
  ((c.width = 256), (c.height = 64));
  let q = c.getContext(`2d`);
  ((q.font = `700 34px Oswald, Impact, sans-serif`), (q.textAlign = `center`), (q.textBaseline = `middle`), (q.lineWidth = 7), (q.strokeStyle = `rgba(0,0,0,.8)`), (q.lineJoin = `round`));
  (q.strokeText(p.name, 128, 32), (q.fillStyle = gd[p.gang].accentHex), q.fillText(p.name, 128, 32));
  let t = new Ta(c);
  t.colorSpace = ct;
  let m = new z(new Bo(1, 0.25), new hi({ map: t, transparent: !0, depthWrite: !1, fog: !1 }));
  ((m.renderOrder = 9), (m.position.y = 2.12), (m.userData.live = !0));
  (p.av.rig.root.add(m), (p.av.tag = m));
}
/* ---- what each player sends ---- */
function z6olState(G) {
  let c = G.drivingVehicle,
    f =
      (G.phase === `dead` ? 1 : 0) |
      (G.keys.has(`KeyC`) || G.keys.has(`ControlLeft`) ? 2 : 0) |
      (G.playerOnGround ? 0 : 4) |
      (G.holstered || G.activeEmote !== `none` || !G.hasAnyOwnedWeapon() ? 8 : 0) |
      (G.reloading ? 16 : 0) |
      (G.inPrison ? 32 : 0) |
      (G.tauntTimer > 0 ? 64 : 0) |
      (z6ol.prot > 0 ? 128 : 0),
    r = (v, k = 100) => Math.round(v * k) / k,
    m = { t: `s`, T: Math.round(performance.now()), p: [r(G.playerX), r(G.playerY), r(G.playerZ), r(G.playerYaw, 1e3), r(G.playerPitch)], f, h: Math.round(G.playerHealth), n: z6ol.sw ?? 0, k: z6ol.k, d: z6ol.d };
  G.activeEmote !== `none` && (m.e = G.activeEmote);
  c && (m.c = [c.style, parseInt((c.paintHex || `#444444`).slice(1), 16) || 0, r(c.x), r(c.z), r(c.yaw, 1e3), r(c.steerAngle || 0), r(c.curSpeed || 0), c.underglowHex ? parseInt(c.underglowHex.slice(1), 16) || 0 : 0]);
  return m;
}
/* ---- arriving ---- */
function z6olOn(G, e) {
  let S = z6ol;
  if (e.ev === `join`) {
    let p = z6olPeer(e.id, e.hello);
    (z6olFeed(`${p.name} joined`), z6olUi(G));
    z6co.gen = (z6co.gen ?? 0) + 1; // send the running job's people again
    S.play && z6olSend(z6olMe(G), e.id);
    S.play && S.host && z6olSend({ t: `c`, m: G.gameClockMinutes, w: G.weather }, e.id);
  } else if (e.ev === `left`) {
    let p = S.peers.get(e.id);
    p && (z6olFeed(`${p.name} left`), z6coGone(G, p), z6olDrop(G, p), S.peers.delete(e.id), z6olUi(G));
  } else if (e.ev === `closed`) {
    (z6olStop(G), (S.msg = `The host closed the game or the connection dropped.`), z6olUi(G));
    G.phase !== `select` && G.showBanner(`ONLINE ENDED · YOU'RE BACK TO PLAYING SOLO`);
  } else if (e.ev === `msg`) z6olMsg(G, z6olPeer(e.from), e.m);
}
function z6olMsg(G, p, m) {
  if (!m || typeof m !== `object`) return;
  let S = z6ol,
    a = p.av;
  if (m.t === `s`) {
    if (!Array.isArray(m.p)) return;
    let now = performance.now(),
      T = z6olNum(m.T, 0, 1e13),
      o = now - T,
      s = { T, x: z6olNum(m.p[0], -2e3, 2e3), y: z6olNum(m.p[1], -100, 400), z: z6olNum(m.p[2], -2e3, 2e3), yaw: z6olNum(m.p[3], -1e4, 1e4), pit: z6olNum(m.p[4], -1.6, 1.6), f: m.f | 0 };
    if (Array.isArray(m.c) && [`charger`, `suv`, `pickup`, `box_truck`, `apd_cruiser`].includes(m.c[0]))
      s.c = { style: m.c[0], col: z6olNum(m.c[1], 0, 0xffffff) | 0, x: z6olNum(m.c[2], -2e3, 2e3), z: z6olNum(m.c[3], -2e3, 2e3), yaw: z6olNum(m.c[4], -1e4, 1e4), steer: z6olNum(m.c[5], -1, 1), v: z6olNum(m.c[6], -60, 60), glow: z6olNum(m.c[7], 0, 0xffffff) | 0 };
    // sender clocks differ: keep the fastest trip seen, let it drift slowly
    p.off = p.off === null || Math.abs(o - p.off) > 3e3 ? o : Math.min(o, p.off + 0.4);
    let b = p.buf;
    b.length && b[b.length - 1].T >= T ? (b.length = 0) : 0;
    (b.push(s), b.length > 14 && b.shift(), (p.at = now));
    ((p.h = z6olNum(m.h, 0, 200)), (p.e = typeof m.e === `string` && /^\w{1,20}$/.test(m.e) ? m.e : null));
    a && p.n !== void 0 && m.n !== p.n && ((a.sw = 0.24), (a.left = !a.left));
    p.n = m.n;
    let k = z6olNum(m.k, 0, 9999) | 0,
      d = z6olNum(m.d, 0, 9999) | 0;
    (k !== p.k || d !== p.d) && ((p.k = k), (p.d = d), z6olUi(G));
  } else if (m.t === `p`) {
    if (!hd.includes(m.gang)) return;
    let key = JSON.stringify([m.gang, m.name, m.look, m.drip]);
    if (key.length > 4e3) return;
    ((p.name = z6olName(m.name)), (p.gang = m.gang), (p.look = m.look), (p.drip = m.drip), (p.w = m.w), (p.mods = m.mods));
    S.play && (key !== p.key || !a ? ((p.key = key), z6olBuild(G, p)) : z6olGun(G, p));
    z6olUi(G);
  } else if (m.t === `f`) {
    if (!a || !a.rig.root.visible || G.phase === `select` || !Array.isArray(m.e)) return;
    let g = a.rig.weaponRig,
      from = new L(a.x, a.y + 1.45, a.z),
      to = new L(z6olNum(m.e[0], -3e3, 3e3), z6olNum(m.e[1], -200, 500), z6olNum(m.e[2], -3e3, 3e3));
    p.in ? (from.y = a.y + 1.2) : (g.muzzle.getWorldPosition(from), (g.muzzleFlash.visible = !0), (g.muzzleFlash.rotation.z = Math.random() * 6.3), (a.muzzleFlashTimer = 0.055), (a.kick = 0.16));
    a.firingRecentlyTimer = 0.7;
    G.spawnTracer(from, to, Cd[a.weaponId].tracerColor, 0.065);
    m.s || G.sound.playGunshot(a.weaponId, Math.hypot(a.x - G.playerX, a.z - G.playerZ));
    m.x || G.spawnSparks(to, 0xffd27a, 3);
  } else if (m.t === `h`) {
    // they shot us: we take the damage on our own side
    if (G.inPrison || S.prot > 0 || !S.play || p.gang === G.playerGang || (G.phase !== `playing` && G.phase !== `paused`)) return;
    let was = G.phase,
      dmg = z6olNum(m.d, 0, 130);
    ((S.hitBy = p.id), (S.hitW = String(m.w ?? ``).slice(0, 20)), (S.hitH = !!m.h));
    G.phase = `playing`;
    ((z6co.pvp = !0), G.damagePlayer(dmg, a?.x ?? G.playerX, a?.z ?? G.playerZ, p.name, p.gang, S.hitW), (z6co.pvp = !1)); // no job softening against real players
    // if that dropped us, keep the name for the kill message
    G.phase === `playing` && ((G.phase = was), (S.hitBy = 0));
  } else if (m.t === `d`) {
    let by = m.b === S.id ? null : S.peers.get(m.b);
    if (m.b === S.id) {
      if (p.gang === G.playerGang) return;
      (S.k++, G.playerStreak++, (G.playerCash += p.job ? 210 : 60), (G.hitmarkerType = `kill`), (G.hitmarkerTimer = 0.32));
      G.showBanner(p.job ? `YOU WRECKED ${p.name.toUpperCase()}'S JOB · +$210` : `YOU DROPPED ${p.name.toUpperCase()} · +$60`);
    }
    z6olFeed(m.b === S.id ? `You dropped ${p.name}${m.h ? ` (headshot)` : ``}` : by ? `${by.name} dropped ${p.name}` : `${p.name} went down`);
    z6olUi(G);
  } else if (m.t === `c` && p.id === 1 && !S.host && S.play) {
    let c = z6olNum(m.m, 0, 1440),
      d = Math.abs(c - G.gameClockMinutes);
    Math.min(d, 1440 - d) > 12 && (G.gameClockMinutes = c);
    [`clear`, `rain`, `storm`, `fog`, `snow`].includes(m.w) && m.w !== G.weather && G.setWeather(m.w, !0);
  } else S.play && z6coMsg(G, p, m);
}
/* ---- every frame ---- */
function z6olTick(G) {
  let S = z6ol,
    now = performance.now(),
    dt = Math.min(0.1, (now - (S.now ?? now)) / 1e3);
  S.now = now;
  S.G = G;
  S.ui || z6olInit(G);
  let sel = G.phase === `select`;
  sel !== S.sel && ((S.sel = sel), z6olUi(G));
  if (!S.on) return;
  if (sel) {
    // back at the title screen after playing: that's leaving
    if (S.began) z6olLeave(G);
    return;
  }
  if (!S.play) return;
  if (G.phase !== S.ph) {
    S.ph === `dead` && G.phase === `playing` && z6olArm(G);
    if (G.phase === `dead`) {
      (S.d++, z6olSend({ t: `d`, b: S.hitBy || 0, h: S.hitBy ? S.hitH : !1 }));
      z6olFeed(S.hitBy ? `${S.peers.get(S.hitBy)?.name ?? `Someone`} dropped you` : `You went down`);
    }
    ((S.hitBy = 0), (S.ph = G.phase), z6olUi(G));
  }
  G.phase === `playing` && (S.prot = Math.max(0, S.prot - dt));
  G.meleeSwingTimer > (S.mt ?? 0) + 0.05 && (S.sw = ((S.sw ?? 0) + 1) % 1e3);
  S.mt = G.meleeSwingTimer;
  // changed clothes or guns: tell the others
  if ((S.q -= dt) <= 0) {
    S.q = 0.5;
    let k = JSON.stringify(z6olMe(G));
    k !== S.meKey && ((S.meKey = k), z6olSend(z6olMe(G)));
    S.host && (S.ck = (S.ck ?? 0) + 1) % 40 === 0 && z6olSend({ t: `c`, m: G.gameClockMinutes, w: G.weather });
  }
  for (let a of S.av) z6olMove(G, a, dt, now);
  z6coTick(G, dt);
}
function z6olAng(a, b, t) {
  return a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;
}
function z6olMove(G, a, dt, now) {
  let p = a.p,
    b = p.buf,
    R0 = a.rig;
  if (!b.length) return;
  if (z6coHeld(G, a)) return void ((a.tag.visible = !1), a.car && (a.car.g.visible = !1)); // the scene is moving them
  let T = now - p.off - 110,
    i = b.length - 1;
  while (i > 0 && b[i].T > T) i--;
  let s = b[i],
    n = b[i + 1] ?? s,
    k = n === s ? 0 : Math.max(0, Math.min(1, (T - s.T) / Math.max(1, n.T - s.T))),
    x = F.lerp(s.x, n.x, k),
    y = F.lerp(s.y, n.y, k),
    zz = F.lerp(s.z, n.z, k);
  Math.hypot(n.x - s.x, n.z - s.z) > 6 && ((x = n.x), (y = n.y), (zz = n.z));
  // a short gap in the connection: carry on the way they were going
  if (n === s && i > 0 && T > s.T) {
    let o = b[i - 1],
      e = Math.min(0.15, (T - s.T) / 1e3) / Math.max(0.02, (s.T - o.T) / 1e3);
    Math.hypot(s.x - o.x, s.z - o.z) < 1.5 && ((x += (s.x - o.x) * e), (zz += (s.z - o.z) * e));
  }
  let f = n.f,
    dead = !!(f & 1),
    v = Math.hypot(x - a.x, zz - a.z) / Math.max(dt, 0.004),
    show = !!(f & 32) === !!G.inPrison;
  ((a.yaw = z6olAng(s.yaw, n.yaw, k)), (p.lost = now - p.at > 2500));
  a.muzzleFlashTimer > 0 && ((a.muzzleFlashTimer -= dt), a.muzzleFlashTimer <= 0 && (R0.weaponRig.muzzleFlash.visible = !1));
  ((a.firingRecentlyTimer = Math.max(0, a.firingRecentlyTimer - dt)), (a.kick = (a.kick ?? 0) * Math.exp(-12 * dt)), (a.sw = Math.max(0, a.sw - dt)));
  let c = n.c && s.c ? n.c : n.c ?? null;
  p.in = !!c && !dead;
  if (p.in) z6olCar(G, a, s.c ?? c, c, k, dt);
  else a.car && (a.car.g.visible = !1);
  if (dead && a.alive) ((a.alive = !1), (a.dx = a.x || x), (a.dz = a.z || zz), (a.dy = y));
  else if (!dead && !a.alive) {
    a.alive = !0;
    (R0.clearWounds(), R0.root.rotation.set(0, a.yaw, 0), R0.bodyGroup.rotation.set(0, 0, 0), (R0.contactShadow && (R0.contactShadow.visible = !0)));
    R0.z6m = void 0;
  }
  ((a.x = x), (a.y = y), (a.z = zz));
  R0.root.visible = show && !p.in;
  a.tag.visible = !1;
  if (!show) return void R0.root.position.set(0, -500, 0);
  if (!a.alive) return z6mFall(R0, dt, a.x, a.y, a.z, a.yaw, a.fall);
  (R0.root.position.set(x, y, zz), (R0.root.rotation.y = a.yaw));
  if (p.in) return;
  let hol = !!(f & 8);
  R0.weaponRig.group.visible = !hol;
  G.animateCharacterRig(R0, {
    dt,
    walkPhase: 0,
    moving: v > 0.4,
    sprinting: v > 7,
    crouching: !!(f & 2),
    air: !!(f & 4),
    pitch: F.lerp(s.pit, n.pit, k),
    mode: f & 64 ? `taunt` : hol ? `holstered` : f & 16 ? `reloading` : `armed`,
    tauntTimer: G.breatheTime % 1,
    recoilKick: a.kick,
    breatheOffset: p.id,
  });
  if (p.e) {
    a.et = p.e === a.e ? (a.et ?? 0) + dt : 0;
    try {
      G.applyEmoteRigPose(R0, p.gang, p.e, a.et, dt);
    } catch {}
  } else hol && z6fight(R0, a.sw, a.left, dt);
  p.e !== a.e && ((a.e = p.e), p.e || R0.applyHandPose?.(`relaxed`));
  let d = Math.hypot(x - G.camera.position.x, zz - G.camera.position.z);
  if (d < (p.gang === G.playerGang ? 90 : 28)) {
    let t = a.tag,
      h = Math.max(1, d / 9);
    ((t.visible = !0), t.scale.set(h, h, 1), (t.position.y = 2.02 + h * 0.13), (t.rotation.y = Math.atan2(G.camera.position.x - x, G.camera.position.z - zz) - a.yaw));
  }
}
function z6olCar(G, a, s, n, k, dt) {
  let key = n.style + n.col + `_` + n.glow,
    c = a.car;
  if (!c || c.key !== key) {
    c && G.scene.remove(c.g);
    let g = b2(n.col, n.style, G.textures.contactShadow, G.textures.glowHalo, G.textures.tireNormal, { underglowColor: n.glow || void 0 }),
      rig = g.userData.vehicleRig ?? null;
    (rig?.bodyTiltGroup ?? g).add(x2(a.faction, a.p.id, n.style));
    G.scene.add(g);
    c = a.car = { key, g, rig, headlightsOn: !0 };
    G.syncVehicleLights({ rig, headlightsOn: !0 }, !1);
  }
  c.g.visible = !!a.rig && !G.inPrison;
  G.placeVehicleOnTerrain(c.g, F.lerp(s.x, n.x, k), F.lerp(s.z, n.z, k), z6olAng(s.yaw, n.yaw, k));
  if (c.rig?.wheelSpinGroups) for (let w of c.rig.wheelSpinGroups) w.rotation.x -= (n.v / 0.36) * dt;
}
/* ---- called from the game ---- */
function z6olShot(G, end, hit) {
  z6ol.play && z6ol.peers.size && z6olSend({ t: `f`, e: [end.x, end.y, end.z].map((v) => Math.round(v * 100) / 100), x: hit ? 1 : 0, s: G.hasModEquipped(G.currentWeapon, `suppressor`) ? 1 : 0 });
}
/* true when the one hit is another player: they take the damage on their PC */
function z6olHit(G, a, dmg, who, w, head, ax, az, from) {
  if (!a.z6net) return !1;
  if ((who === `YOU` || who === (G.streetAlias || `You`)) && a.faction !== G.playerGang && a.alive) {
    let dx = a.x - (ax ?? G.playerX),
      dz = a.z - (az ?? G.playerZ);
    (z6mHit(a.rig, dx, dz, 0.8, head ? `head` : `torso`), (a.fall = dx * -Math.sin(a.yaw) + dz * -Math.cos(a.yaw) > 0 ? -1 : 1));
    z6olSend({ t: `h`, d: Math.min(head ? 130 : 100, Math.round(dmg)), h: head ? 1 : 0, w }, a.p.id);
  } else from !== G.playerGang && a.alive && z6coHurt(G, a, dmg, who, w, ax, az);
  return !0;
}
function z6olAll(G) {
  return z6ol.av.length ? G.npcs.concat(z6ol.av.filter((a) => a.alive && !a.p.in && a.rig.root.visible), [...z6co.gh.values()].filter((a) => a.alive && a.rig?.root.visible)) : G.npcs;
}
function z6olMap(G, u) {
  for (let a of z6ol.av) a.alive && !!(a.p.buf.at(-1)?.f & 32) === !!G.inPrison && (a.faction === G.playerGang || a.p.job || a.firingRecentlyTimer > 0 || Math.hypot(a.x - G.playerX, a.z - G.playerZ) < 30) && u.push({ x: a.x, z: a.z, yaw: a.yaw, faction: a.faction, firing: a.firingRecentlyTimer > 0, followingPlayer: a.faction === G.playerGang });
  return u;
}
/* you come back with a Glock 19, so nobody has to run errands to join in */
function z6olArm(G) {
  z6ol.prot = 4;
  if (G.hasAnyOwnedWeapon() || G.inPrison) return;
  (G.ownedWeapons.add(`glock_switch`), (G.currentWeapon = `glock_switch`), (G.ammo.glock_switch = { inMag: G.getEffectiveMagSize(`glock_switch`), reserve: 85 }), (G.holstered = !1));
  (G.rebuildPlayerWeapon(), G.syncWeaponVisibility());
}
/* ---- starting and leaving ---- */
function z6olPlay(G) {
  let S = z6ol;
  ((S.play = !0), (S.k = S.d = 0), (S.ph = `playing`), (S.sel = !1), (S.meKey = ``), (S.open = !1));
  G.startGame(S.gang, S.tod);
  let go = () => {
    if (!S.on) return;
    // the character creator may come first
    if (G.phase === `select` || document.body.classList.contains(`z6on`)) return void setTimeout(go, 300);
    ((S.began = !0), z6olArm(G), G.showBanner(`ONLINE · REP ${gd[G.playerGang].shortName} · FRIENDS IN OTHER GANGS ARE FAIR GAME`));
    for (let p of S.peers.values()) p.look && !p.av && z6olBuild(G, p);
    z6olSend(z6olMe(G));
  };
  go();
  z6olUi(G);
}
function z6olStop(G) {
  let S = z6ol;
  z6coGone(G);
  for (let p of S.peers.values()) z6olDrop(G, p);
  (S.peers.clear(), clearInterval(S.iv), Object.assign(S, { on: !1, play: !1, began: !1, host: !1, code: ``, busy: ``, prot: 0 }));
}
function z6olLeave(G) {
  (z6olStop(G), z6olNet()?.leave(), z6olUi(G));
}
async function z6olStart(G, host, code) {
  let S = z6ol,
    N = z6olNet();
  if (S.busy) return;
  ((S.msg = ``), (S.busy = host ? `Opening your game to friends…` : `Connecting…`), z6olUi(G));
  let hello = { ver: z6olVer, name: S.name, gang: S.gang },
    r;
  try {
    r = await (host ? N.host(hello) : N.join(code, hello));
  } catch {
    r = { ok: !1 };
  }
  S.busy = ``;
  if (!r?.ok) {
    S.msg =
      {
        code: `That code isn't right. Copy the whole thing from your friend.`,
        full: `That game is full. 4 players max.`,
        version: `You and the host have different versions (you: ${z6olVer}, host: ${String(r?.ver ?? `?`).slice(0, 10)}). Both need the newest one.`,
        port: `Couldn't open a port on this PC. Close other games and try again.`,
        reach: `Couldn't reach the host. Make sure they're still hosting, sent a new code, and clicked Allow when Windows asked about the firewall.`,
      }[r?.why] ?? `Something went wrong. Try again.`;
    return z6olUi(G);
  }
  Object.assign(S, { on: !0, id: r.id, host, code: r.code ?? ``, reach: r.reach ?? ``, port: r.port, vpn: r.vpn });
  for (let [id, h] of r.roster ?? []) z6olPeer(id, h);
  // sent on a timer so friends still see you while your game is paused
  S.iv = setInterval(() => S.play && G.phase !== `select` && S.peers.size && z6olSend(z6olState(G)), 50);
  host ? z6olUi(G) : z6olPlay(G);
}
/* ---- screens ---- */
function z6olFeed(t) {
  let S = z6ol;
  S.feed = [...S.feed.slice(-3), { t, at: performance.now() }];
  setTimeout(() => ((S.feed = S.feed.filter((f) => performance.now() - f.at < 6500)), z6olHud()), 7e3);
  z6olHud();
}
function z6olEl(tag, cls, text) {
  let e = document.createElement(tag);
  return (cls && (e.className = cls), text !== void 0 && (e.textContent = text), e);
}
function z6olInit(G) {
  let S = z6ol,
    st = z6olEl(`style`);
  st.textContent = `
.z6ol{position:fixed;z-index:60;font-family:"DM Sans",sans-serif;color:#efe9dc}
.z6ol button{font:600 15px Oswald,sans-serif;letter-spacing:.04em;color:#efe9dc;background:#1d2126;border:1px solid #4a4f56;border-radius:6px;padding:10px 16px;cursor:pointer}
.z6ol button:hover{border-color:#efe9dc}.z6ol button:focus-visible,.z6ol input:focus-visible{outline:2px solid #f4c04e;outline-offset:2px}
.z6ol button.go{background:#f4c04e;border-color:#f4c04e;color:#15120c}.z6ol button:disabled{opacity:.45;cursor:default}
#z6olb{top:18px;right:18px}
#z6olp{inset:0;display:grid;place-items:center;background:rgba(5,7,10,.72)}
#z6olp>div{width:min(560px,92vw);max-height:90vh;overflow:auto;box-sizing:border-box;background:#101317;border:1px solid #343a42;border-radius:10px;padding:24px 26px;display:grid;gap:16px}
#z6olp h2{margin:0;font:600 28px Oswald,sans-serif}#z6olp p{margin:0;font-size:15px;line-height:1.5;color:#c3bdb0}#z6olp p.bad{color:#ffb4a2}
#z6olp label{display:grid;gap:6px;font-size:14px;color:#c3bdb0}#z6olp input{font:500 16px "DM Sans",sans-serif;color:#efe9dc;background:#0a0c0f;border:1px solid #4a4f56;border-radius:6px;padding:10px 12px;user-select:text}
.z6olr{display:flex;gap:8px;flex-wrap:wrap}.z6olr>input{flex:1;min-width:200px}.z6olg button[aria-pressed=true]{border-color:currentColor;background:#262b32}
#z6olp code{font:700 17px "JetBrains Mono",monospace;background:#0a0c0f;border-radius:6px;padding:12px;word-break:break-all;user-select:all}
#z6olh{left:50%;top:86px;transform:translateX(-50%);pointer-events:none;display:grid;justify-items:center;gap:6px;font-size:14px;text-shadow:0 1px 3px #000}
#z6olh .r{display:flex;gap:16px;background:rgba(8,10,13,.62);border-radius:6px;padding:5px 12px}#z6olh b{font-weight:600}#z6olh .off{opacity:.45}`;
  document.head.appendChild(st);
  S.ui = z6olEl(`div`, `z6ol`);
  S.ui.id = `z6olb`;
  S.hud = z6olEl(`div`, `z6ol`);
  S.hud.id = `z6olh`;
  document.body.append(S.ui, S.hud);
  try {
    S.name = z6olName(localStorage.getItem(`z6olname`) || `Player`);
  } catch {
    S.name = `Player`;
  }
  z6olNet()?.onEvent((e) => z6olOn(G, e));
}
function z6olHud() {
  let S = z6ol,
    h = S.hud;
  if (!h) return;
  h.replaceChildren();
  if (!S.play) return;
  let r = z6olEl(`div`, `r`),
    add = (n, g, k, d, off) => {
      let e = z6olEl(`span`, off ? `off` : ``),
        b = z6olEl(`b`, ``, n);
      ((b.style.color = gd[g]?.accentHex ?? `#fff`), e.append(b, ` ${k}/${d}`), r.append(e));
    };
  add(S.name, S.gang, S.k, S.d);
  for (let p of S.peers.values()) add(p.name, p.gang, p.k, p.d, !p.av);
  h.append(r);
  z6coHud(h);
  for (let f of S.feed) h.append(z6olEl(`div`, ``, f.t));
}
function z6olUi(G) {
  let S = z6ol;
  if (!S.ui) return;
  z6olHud();
  S.ui.replaceChildren();
  let btn = (t, f, c) => {
    let b = z6olEl(`button`, c, t);
    return ((b.type = `button`), (b.onclick = f), b);
  };
  // in a hosted game the code stays one click away on the pause screen
  if (G.phase === `select`) S.ui.append(btn(`Play online`, () => ((S.open = !0), (S.msg = ``), z6olUi(G)), `go`));
  else if (S.play && G.phase === `paused` && S.host) S.ui.append(btn(`Copy join code`, (e) => z6olCopy(e.target)));
  let old = document.getElementById(`z6olp`);
  if (!S.open || G.phase !== `select`) return void old?.remove();
  let w = old ?? z6olEl(`div`, `z6ol`);
  w.id = `z6olp`;
  let P = z6olEl(`div`);
  (P.setAttribute(`role`, `dialog`), P.setAttribute(`aria-label`, `Play online`), w.replaceChildren(P));
  for (let k of [`keydown`, `keyup`, `mousedown`, `wheel`]) w[`on` + k] = (e) => (e.stopPropagation(), e.key === `Escape` && k === `keydown` && !S.on && ((S.open = !1), z6olUi(G)));
  P.append(z6olEl(`h2`, ``, `Play online`));
  let close = () => (S.on && z6olLeave(G), (S.open = !1), z6olUi(G));
  if (!z6olNet()) {
    P.append(z6olEl(`p`, ``, `Online runs in the Windows version. You and your friends each download it, then one of you hosts and sends the others a join code.`));
    let r = z6olEl(`div`, `z6olr`),
      a = btn(`Get the Windows version`, () => window.open(`https://github.com/c32627940-ux/updatedgame-claude/archive/refs/heads/windows-download.zip`, `_blank`, `noopener`), `go`);
    (r.append(a, btn(`Close`, close)), P.append(r));
  } else if (S.on) {
    P.append(z6olEl(`p`, ``, `You're hosting. Send this code to your friends. It stops working when you close the game.`), z6olEl(`code`, ``, S.code));
    let ok = S.reach === `internet`;
    P.append(
      z6olEl(
        `p`,
        ok ? `` : `bad`,
        ok
          ? `Friends anywhere can join. If Windows asks about the firewall, click Allow.`
          : S.reach === `carrier`
            ? `Your internet provider shares one address between customers, so friends outside your home can't reach this PC. Friends on the same Wi-Fi can. Let another friend host, or both install a free VPN like Tailscale before hosting.`
            : `Your router didn't open the way in, so for now only friends on the same Wi-Fi can join. Turn on UPnP in the router, or forward TCP port ${S.port} to this PC, or let another friend host.`,
      ),
    );
    P.append(z6olEl(`p`, ``, S.peers.size ? `In the game: ${[...S.peers.values()].map((p) => p.name).join(`, `)}` : `No one has joined yet. You can start now and they'll drop in.`));
    let r = z6olEl(`div`, `z6olr`);
    (r.append(btn(`Start playing`, () => z6olPlay(G), `go`), btn(`Copy code`, (e) => z6olCopy(e.target)), btn(`Stop hosting`, close)), P.append(r));
  } else {
    P.append(z6olEl(`p`, ``, `Up to 4 players. No story: rep a gang, run side jobs, and go at friends who picked another gang. Same gang means same team.`));
    let l = z6olEl(`label`, ``, `Your name`),
      n = z6olEl(`input`);
    ((n.maxLength = 14), (n.value = S.name), (n.oninput = () => ((S.name = z6olName(n.value)), localStorage.setItem(`z6olname`, S.name))), l.append(n), P.append(l));
    S.gang ??= G.previewedGang ?? `westend`;
    let g = z6olEl(`div`, `z6olr z6olg`);
    for (let id of hd) {
      let b = btn(gd[id].name, () => ((S.gang = id), G.previewGang?.(id), z6olUi(G)));
      ((b.style.color = gd[id].accentHex), b.setAttribute(`aria-pressed`, S.gang === id), g.append(b));
    }
    P.append(g);
    let r = z6olEl(`div`, `z6olr`),
      c = z6olEl(`input`);
    ((c.placeholder = `Paste a friend's join code`), c.setAttribute(`aria-label`, `Join code`), (c.value = S.typed ?? ``), (c.oninput = () => (S.typed = c.value)));
    (r.append(c, btn(`Join`, () => z6olStart(G, !1, S.typed ?? ``))), P.append(r));
    let q = z6olEl(`div`, `z6olr`);
    (q.append(btn(`Host a game`, () => z6olStart(G, !0), `go`), btn(`Close`, close)), P.append(q));
    S.busy && (P.append(z6olEl(`p`, ``, S.busy)), P.querySelectorAll(`button`).forEach((b) => (b.disabled = !0)));
    S.msg && P.append(z6olEl(`p`, `bad`, S.msg));
  }
  old || document.body.append(w);
}
async function z6olCopy(b) {
  let ok = !1;
  try {
    (await z6olNet().copy(z6ol.code), (ok = !0));
  } catch {}
  let t = b.textContent;
  ((b.textContent = ok ? `Copied` : `Select the code and copy it`), setTimeout(() => (b.textContent = t), 1500));
}
