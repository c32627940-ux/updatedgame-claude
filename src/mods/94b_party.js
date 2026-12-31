/* 1.0.21 - block parties: one at a time on a gang's block. Yours can get shot up, theirs can be shot up by you. */
var z6pt = { on: null, next: 45, beef: null, last: ``, n: 0 };
// open ground found by measuring the map: x, z, facing, gang, name
var z6ptSpots = [
  [89, -42, 0, `westend`],
  [53, -21, 0, `westend`],
  [-98, 42, 0, `eastside`],
  [-32, 21, 0, `eastside`],
  [18, -150, 0, `edgewood`],
  [-48, -168, 0, `edgewood`],
  [45, 171, 0, `oldnatl`],
];
var z6ptBpm = 71; // the bounce; hats run at four times that
/* ---- when and where ---- */
function z6ptTick(G, dt) {
  let S = z6pt,
    p = S.on;
  if (G.inPrison || G.phase === `select`) return void (p && z6ptEnd(G));
  if (!p) {
    if (G.phase !== `playing` || G.activeCutscene || G.activeMission || !(G.completedMissionIds.has(`story_01_welcome_home`) || z6ol.play)) return;
    (S.next -= dt) <= 0 && z6ptStart(G);
    return;
  }
  let d = (p.d = Math.hypot(G.playerX - p.x, G.playerZ - p.z));
  p.t += dt;
  // too far to matter: pack it up
  if (d > 235 || (p.t > 420 && d > 70) || (p.off && p.off > 45 && d > 60)) return z6ptEnd(G);
  if (!p.g && d < 150) z6ptBuild(G, p);
  if (!p.g) return;
  if (p.want.length && (p.sp -= dt) <= 0) ((p.sp = d < 45 ? 0.5 : 0.18), z6ptGuest(G, p, p.want.shift()));
  z6ptMusic(G, p, d);
  z6ptLights(G, p, dt);
  let crew = 0,
    mad = 0;
  for (let n of p.npcs) if (n.alive && !n.isCivilian) (crew++, n.alertTimer > 0 && mad++);
  p.crew = crew;
  if (!p.off) {
    p.stay = d < 30 ? p.stay + dt : p.stay;
    // walking up on their party with a gun out
    if (p.gang !== G.playerGang && !G.holstered && !G.drivingVehicle && G.ownedWeapons.size && d < 15 && G.phase === `playing`) z6ptBreak(G, p, `gun`);
    // your people at your party: the other side heard about it
    if (p.raid > 0 && p.stay > p.raid && d < 45 && G.phase === `playing` && !G.activeMission && !G.activeStreetEvent && !G.activeCutscene && !G.drivingVehicle) z6ptRaid(G, p);
  } else {
    p.off += dt;
    let ev = G.activeStreetEvent;
    // it calmed down and enough people are still standing: the music comes back on
    if (p.gang === G.playerGang && !mad && !(ev && ev.id === p.ev) && p.off > 9 && crew >= 3 && !p.done) {
      ((p.off = 0), (p.ev = 0));
      for (let n of p.npcs) n.alive && ((n.panicTimer = 0), (n.z6pt.back = !0), n.isCivilian || (n.rig.weaponRig.group.visible = !1));
      d < 60 && G.showBanner(`THE PARTY'S BACK ON`);
    }
    // you cleared their block
    if (p.gang !== G.playerGang && !p.done && !crew && !p.want.some((w) => w.k !== `civ`) && p.mine > 0) {
      p.done = !0;
      let cash = 180,
        rep = 90;
      ((G.playerCash += cash), (G.playerRep += rep), G.sound.playEventCleared(), (z6pt.beef = p.gang));
      G.showBanner(`${gd[p.gang].shortName} BLOCK PARTY SHUT DOWN · +$${cash} · +${rep} Rep`);
      G.pushNews(`SHOTS FIRED AT A ${gd[p.gang].shortName} BLOCK PARTY. NEIGHBORS SAY THE MUSIC STOPPED FIRST.`, `shooting`, G.playerGang);
      G.emitHud();
    }
  }
}
function z6ptStart(G, want) {
  let S = z6pt,
    own = Math.random() < 0.5,
    l = z6ptSpots.filter((s) => {
      let d = Math.hypot(s[0] - G.playerX, s[1] - G.playerZ);
      return want ? want === s : d > 60 && d < 220 && s[0] + `` + s[1] !== S.last;
    }),
    q = l.filter((s) => (s[3] === G.playerGang) === own);
  q.length || (q = l);
  let s = q[Math.floor(Math.random() * q.length)];
  if (!s) return void (S.next = 12);
  let mine = s[3] === G.playerGang,
    ops = hd.filter((g) => g !== G.playerGang);
  S.last = s[0] + `` + s[1];
  S.on = {
    id: 9e3 + ++S.n * 40,
    x: s[0],
    z: s[1],
    yaw: s[2],
    gang: s[3],
    t: 0,
    d: 999,
    stay: 0,
    off: 0,
    sp: 0,
    mine: 0,
    npcs: [],
    cols: [],
    // about half of your own parties get hit; more likely right after you shot one up
    raid: mine && Math.random() < (S.beef ? 0.85 : 0.5) ? 22 + Math.random() * 28 : 0,
    by: mine ? (S.beef ?? ops[Math.floor(Math.random() * ops.length)]) : null,
    want: z6ptGuests(G),
    song: Math.floor(Math.random() * 3),
  };
  let zone = G.getTerritoryAt(s[0], s[1])?.name;
  G.pushPhoneMessage(
    mine ? gd[s[3]].npcNames[0] : `The Group Chat`,
    `Block Party`,
    s[3],
    mine ? `We got the speakers out${zone ? ` over by ` + zone : ``}. Pull up, eat, bring whoever. Just keep your eyes open.` : `${gd[s[3]].shortName} got a whole block party goin${zone ? ` by ` + zone : ``}. Everybody outside.`,
  );
  G.showBanner(`${gd[s[3]].shortName} BLOCK PARTY · ON YOUR MAP`);
}
function z6ptEnd(G) {
  let p = z6pt.on;
  if (!p) return;
  z6pt.on = null;
  z6pt.next = 100 + Math.random() * 80;
  let ids = new Set(p.npcs.map((n) => n.id));
  for (let n of p.npcs) (G.scene.remove(n.rig.root), G.npcById.delete(n.id));
  G.npcs = G.npcs.filter((n) => !ids.has(n.id));
  G.npcHitboxes = G.npcHitboxes.filter((h) => !ids.has(h.userData.npcId));
  if (p.g) {
    G.scene.remove(p.g);
    p.g.traverse((m) => m.isMesh && m.geometry.dispose());
    for (let t of p.tex) t.dispose();
  }
  if (p.cols.length) G.map.colliders = G.map.colliders.filter((c) => !p.cols.includes(c));
  p.bus && (p.bus.gain.setTargetAtTime(1e-4, G.sound.ctx.currentTime, 0.1), setTimeout(() => p.bus.disconnect(), 900));
}
/* ---- the setup ---- */
function z6ptW(p, x, z) {
  let c = Math.cos(p.yaw),
    s = Math.sin(p.yaw);
  return [p.x + x * c + z * s, p.z - x * s + z * c];
}
function z6ptTex(p, w, h, draw) {
  let c = document.createElement(`canvas`);
  ((c.width = w), (c.height = h));
  draw(c.getContext(`2d`), w, h);
  let t = new Ta(c);
  ((t.colorSpace = ct), (t.anisotropy = 4), p.tex.push(t));
  return t;
}
function z6ptBuild(G, p) {
  let g = (p.g = new R()),
    col = gd[p.gang],
    hex = parseInt(col.primaryHex.slice(1), 16);
  p.tex = [];
  let M = (c, r = 0.7, e = 0.05, o = {}) => new H({ color: c, roughness: r, metalness: e, ...o }),
    black = M(0x17181b, 0.62, 0.2),
    grille = M(0x26282c, 0.5, 0.55),
    steel = M(0xa9adb2, 0.34, 0.85),
    white = M(0xe9e6de, 0.78),
    cloth = M(hex, 0.86, 0, { side: 2 }),
    red = M(0xb3202a, 0.45),
    wood = M(0x76543a, 0.8),
    food = M(0xa8602a, 0.72),
    ice = M(0x2f6fb5, 0.4),
    // one prop: its own ground height, so nothing floats on a slope
    prop = (x, z, yaw, solid) => {
      let [a, b] = z6ptW(p, x, z);
      if (solid) {
        let r = G.resolveHorizontalCollisions(a, b, Math.max(solid[0], solid[1]) * 0.8, 1.2);
        if (Math.hypot(r.x - a, r.z - b) > 0.08) return null;
      }
      let o = new R();
      (o.position.set(a, O0(a, b), b), (o.rotation.y = p.yaw + yaw), g.add(o));
      if (solid) {
        let t = p.yaw + yaw,
          c = Math.abs(Math.cos(t)),
          s = Math.abs(Math.sin(t)),
          hx = solid[0] * c + solid[1] * s,
          hz = solid[0] * s + solid[1] * c,
          q = { minX: a - hx, maxX: a + hx, minZ: b - hz, maxZ: b + hz, minY: o.position.y - 0.2, maxY: o.position.y + solid[2] };
        (p.cols.push(q), G.map.colliders.push(q));
      }
      return o;
    },
    add = (o, geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => {
      let q = new z6mesh(geo, m);
      (q.position.set(x, y, z), q.rotation.set(rx, ry, rz), (q.castShadow = q.receiveShadow = !0), o.add(q));
      return q;
    };
  p.cones = [];
  // speaker stacks
  for (let s of [-1, 1]) {
    let o = prop(s * 2.35, -4.6, s * -0.2, [0.42, 0.36, 2.1]);
    if (!o) continue;
    for (let i = 0; i < 2; i++) {
      let y = 0.52 + i * 1.03;
      add(o, new B(0.8, 1, 0.66), black, 0, y, 0);
      add(o, new B(0.72, 0.92, 0.02), grille, 0, y, 0.335);
      let big = add(o, new Aa(0.29, 28), black, 0, y - 0.15, 0.35),
        rim = add(o, new Uo(0.3, 0.018, 8, 32), steel, 0, y - 0.15, 0.352);
      add(o, new Ho(0.09, 16, 10), grille, 0, y - 0.15, 0.345);
      add(o, new Aa(0.095, 20), black, 0, y + 0.3, 0.35);
      add(o, new Uo(0.1, 0.012, 6, 24), steel, 0, y + 0.3, 0.351);
      p.cones.push(big, rim);
    }
  }
  // DJ table with a cloth in the gang's colour
  let dj = prop(0, -4.3, 0, [1, 0.4, 1]);
  if (dj) {
    add(dj, new B(2, 0.05, 0.78), wood, 0, 0.94, 0);
    let t = z6ptTex(p, 1024, 420, (c, w, h) => {
      ((c.fillStyle = col.primaryHex), c.fillRect(0, 0, w, h));
      for (let i = 0; i < 26; i++) ((c.fillStyle = `rgba(0,0,0,${0.05 + 0.06 * (i % 3)})`), c.fillRect(i * 41, 0, 14, h));
      ((c.strokeStyle = `rgba(255,255,255,.75)`), (c.lineWidth = 7), c.strokeRect(26, 26, w - 52, h - 52));
      ((c.fillStyle = `#fff`), (c.textAlign = `center`), (c.font = `900 170px Impact, "Arial Black", sans-serif`), c.fillText(col.shortName.toUpperCase(), w / 2, 220, w - 120));
      ((c.font = `800 74px "Arial Black", Arial, sans-serif`), c.fillText(`BLOCK PARTY`, w / 2, 332, w - 160));
    });
    add(dj, new Bo(2.04, 0.92), M(0xffffff, 0.86, 0, { map: t, side: 2 }), 0, 0.48, 0.41);
    for (let s of [-1, 1]) add(dj, new Bo(0.8, 0.92), cloth, s * 1.02, 0.48, 0, 0, (s * Math.PI) / 2);
    for (let s of [-1, 1]) {
      add(dj, new B(0.46, 0.07, 0.42), black, s * 0.52, 1, 0);
      let w = add(dj, new V(0.165, 0.165, 0.018, 36), M(0x0c0c0e, 0.28, 0.1), s * 0.52 - 0.03, 1.045, 0);
      add(w, new V(0.055, 0.055, 0.004, 24), cloth, 0, 0.011, 0);
      add(w, new B(0.012, 0.004, 0.05), white, 0.03, 0.014, 0);
      add(dj, new B(0.014, 0.014, 0.24), steel, s * 0.52 + 0.17, 1.07, 0.02, 0, 0.25);
      (p.decks ??= []).push(w);
    }
    add(dj, new B(0.36, 0.08, 0.4), black, 0, 1.005, 0);
    for (let i = 0; i < 9; i++) add(dj, new V(0.012, 0.014, 0.03, 8), steel, -0.11 + (i % 3) * 0.11, 1.055, -0.12 + Math.floor(i / 3) * 0.1);
  }
  // tent with the food table and the cooler under it
  let tent = prop(-5.6, -2.3, Math.PI / 2, null);
  if (tent) {
    for (let a of [-1, 1]) for (let b of [-1, 1]) add(tent, new V(0.028, 0.028, 2.25, 10), steel, a * 1.45, 1.12, b * 1.45);
    let roof = new ja(2.14, 0.72, 4, 1, !0);
    add(tent, roof, cloth, 0, 2.6, 0, 0, Math.PI / 4);
    for (let i = 0; i < 4; i++) add(tent, new Bo(3.02, 0.26), i % 2 ? white : cloth, i === 0 ? 0 : i === 2 ? 0 : i === 1 ? 1.51 : -1.51, 2.13, i === 0 ? 1.51 : i === 2 ? -1.51 : 0, 0, i % 2 ? Math.PI / 2 : 0).material.side = 2;
  }
  let tb = prop(-5.6, -2.3, Math.PI / 2, [1.05, 0.42, 0.9]);
  if (tb) {
    p.food = z6ptW(p, -5.6, -2.3);
    add(tb, new B(2.1, 0.04, 0.8), white, 0, 0.78, 0);
    for (let s of [-1, 1]) (add(tb, new Bo(2.1, 0.5), M(0xb9342f, 0.88, 0, { side: 2 }), 0, 0.54, s * 0.401), add(tb, new V(0.02, 0.02, 0.76, 8), steel, s * 0.9, 0.38, 0));
    for (let i = 0; i < 3; i++) {
      add(tb, new B(0.46, 0.06, 0.32), steel, -0.72 + i * 0.55, 0.83, -0.12);
      for (let k = 0; k < 9; k++) add(tb, new ka(0.028, 0.05, 3, 8), i === 1 ? M(0xc89a4a, 0.7) : food, -0.87 + i * 0.55 + (k % 3) * 0.145, 0.875 + (k % 2) * 0.012, -0.22 + Math.floor(k / 3) * 0.095, 0.4 * k, k, 1.5);
    }
    for (let i = 0; i < 7; i++) add(tb, new V(0.042, 0.032, 0.11, 14), red, 0.62 + (i % 3) * 0.1, 0.855, 0.12 + Math.floor(i / 3) * 0.09);
    for (let i = 0; i < 2; i++) (add(tb, new V(0.05, 0.05, 0.26, 14), i ? M(0x7a2a12, 0.25, 0, {}) : M(0xd9811e, 0.25), 0.88, 0.93, -0.18 + i * 0.14), add(tb, new V(0.022, 0.022, 0.03, 10), white, 0.88, 1.075, -0.18 + i * 0.14));
  }
  let cool = prop(-5.5, 0.05, 1.3, [0.42, 0.26, 0.5]);
  cool && (add(cool, new B(0.78, 0.38, 0.44), ice, 0, 0.22, 0), add(cool, new B(0.82, 0.08, 0.48), white, 0, 0.44, 0), add(cool, new B(0.3, 0.03, 0.03), white, 0, 0.33, 0.24));
  // the grill, smoking
  let gr = prop(5.2, -3, -Math.PI / 2 - 0.3, [0.5, 0.36, 1]);
  if (gr) {
    p.grill = [gr.position.x, gr.position.y + 1.02, gr.position.z];
    let drum = add(gr, new V(0.31, 0.31, 1, 28, 1, !1, 0, Math.PI), black, 0, 0.86, 0, Math.PI, 0, Math.PI / 2);
    drum.material = M(0x1b1c1e, 0.55, 0.4, { side: 2 });
    add(gr, new B(0.98, 0.012, 0.58), M(0xff5a1c, 0.9, 0, { emissive: 0xff3c08, emissiveIntensity: 0.9 }), 0, 0.8, 0);
    for (let i = 0; i < 13; i++) add(gr, new V(0.006, 0.006, 0.6, 6), steel, -0.45 + i * 0.075, 0.875, 0, Math.PI / 2);
    for (let i = 0; i < 8; i++) add(gr, i % 3 ? new ka(0.026, 0.13, 3, 8) : new V(0.06, 0.06, 0.024, 16), food, -0.36 + (i % 4) * 0.24, 0.9, -0.13 + Math.floor(i / 4) * 0.25, i % 3 ? Math.PI / 2 : 0);
    let lid = add(gr, new V(0.32, 0.32, 1, 28, 1, !0, 0, Math.PI), drum.material, 0, 0.9, -0.31, 0, 0, Math.PI / 2);
    lid.rotation.set(-1.25, 0, Math.PI / 2);
    for (let a of [-1, 1]) for (let b of [-1, 1]) add(gr, new B(0.04, 0.62, 0.04), black, a * 0.4, 0.3, b * 0.17);
    add(gr, new B(0.34, 0.03, 0.4), wood, 0.7, 0.86, 0);
  }
  // string lights on four poles
  let P = [
      [-4.3, -5.3],
      [4.3, -5.3],
      [4.6, 3.6],
      [-4.6, 3.6],
    ].map(([a, b]) => {
      let o = prop(a, b, 0, null);
      (add(o, new V(0.03, 0.04, 3.3, 10), black, 0, 1.65, 0), add(o, new V(0.26, 0.3, 0.14, 16), M(0x5b5d60, 0.9), 0, 0.07, 0));
      return new L(o.position.x, o.position.y + 3.25, o.position.z);
    }),
    lines = [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
      [0, 2],
      [1, 3],
    ],
    per = 13,
    bulbs = (p.bulbs = new Zi(new Ho(0.04, 10, 8), new hi({ color: 0xffffff }), lines.length * per)),
    m = new on(),
    k = 0;
  bulbs.frustumCulled = !1;
  for (let [a, b] of lines) {
    let pts = [];
    for (let i = 0; i <= 20; i++) {
      let t = i / 20,
        v = P[a].clone().lerp(P[b], t);
      ((v.y -= Math.sin(t * Math.PI) * 0.55), pts.push(v));
    }
    for (let i = 0; i < 20; i++) {
      let u = pts[i],
        w = pts[i + 1],
        l = u.distanceTo(w),
        q = add(g, new V(0.007, 0.007, l, 4), black, (u.x + w.x) / 2, (u.y + w.y) / 2, (u.z + w.z) / 2);
      (q.quaternion.setFromUnitVectors(new L(0, 1, 0), w.clone().sub(u).normalize()), (q.castShadow = !1));
    }
    for (let i = 0; i < per; i++) {
      let t = (i + 0.5) / per,
        v = P[a].clone().lerp(P[b], t);
      ((v.y -= Math.sin(t * Math.PI) * 0.55 + 0.06), m.makeTranslation(v.x, v.y, v.z), bulbs.setMatrixAt(k++, m));
    }
  }
  g.add(bulbs);
  // warm pool of light on the ground, no real lamp: a new lamp makes every material rebuild
  let glow = (p.glow = new z(new Bo(13, 13, 12, 12), new hi({ map: G.textures.glowHalo, color: 0xffb060, transparent: !0, opacity: 0.3, blending: 2, depthWrite: !1 })));
  (glow.rotation.set(-Math.PI / 2, 0, 0), glow.position.set(p.x, O0(p.x, p.z) + 0.05, p.z));
  let gp = glow.geometry.attributes.position;
  for (let i = 0; i < gp.count; i++) gp.setZ(i, O0(p.x + gp.getX(i), p.z - gp.getY(i)) - O0(p.x, p.z));
  g.add(glow);
  let lit = [0xffd9a0, 0xffd9a0, hex, 0xffd9a0],
    c = new Bn();
  for (let i = 0; i < lines.length * per; i++) bulbs.setColorAt(i, c.setHex(lit[i % 4]));
  G.scene.add(g);
}
function z6ptLights(G, p, dt) {
  let b = z6ptBeat(G, p),
    hit = p.off ? 0 : Math.pow(1 - (b % 1), 3);
  for (let c of p.cones ?? []) c.scale.setScalar(1 + hit * 0.07);
  if (p.decks && !p.off) for (let w of p.decks) w.rotation.y -= dt * 3.5;
  p.glow.material.opacity = (p.off ? 0.2 : 0.24 + hit * 0.1) * ({ midnight: 1, dusk: 0.8, sunset: 0.6, sunrise: 0.6 }[G.timeOfDay] ?? 0.12);
  if (p.grill && p.d < 70 && (p.smk = (p.smk ?? 0) - dt) <= 0) {
    p.smk = 0.22;
    G.spawnSmokePuff(a2.set(p.grill[0] + (Math.random() - 0.5) * 0.5, p.grill[1], p.grill[2] + (Math.random() - 0.5) * 0.4), 0.14, 0.95, 1.9, 0xcfd2d6, 0.18, 0.75, 0.1, 1.2, 0.24);
  }
}
/* ---- the people ---- */
function z6ptGuests(G) {
  let n = { low: 7, medium: 9, high: 11, ultra: 13 }[G.graphicsQuality] ?? 9,
    l = [
      { k: `dj`, x: 0, z: -5.1, y: Math.PI },
      { k: `cook`, x: 5.95, z: -2.8, y: Math.PI / 2 },
      { k: `dance`, x: -1, z: -1.2, y: 0 },
      { k: `dance`, x: 0.9, z: -0.6, y: 0, c: 1 },
      { k: `talk`, x: 3.1, z: 2.2, y: Math.PI / 2 },
      { k: `talk`, x: 4.2, z: 2.3, y: -Math.PI / 2, c: 1 },
      { k: `dance`, x: 0, z: 1.2, y: 0 },
      { k: `eat`, x: -4.6, z: -1.9, y: Math.PI / 2, c: 1 },
      { k: `dance`, x: -2.3, z: 0.6, y: 0, c: 1 },
      { k: `talk`, x: -3.2, z: 3, y: -Math.PI / 2 },
      { k: `talk`, x: -4.3, z: 2.9, y: Math.PI / 2 },
      { k: `dance`, x: 2.1, z: 0.9, y: 0, c: 1 },
      { k: `dance`, x: -0.9, z: 2.5, y: 0 },
    ];
  // forward is -z: dancers look at the DJ
  return l.slice(0, n).map((o, i) => ({ ...o, i }));
}
function z6ptGuest(G, p, w) {
  let [x, zz] = z6ptW(p, w.x, w.z),
    civ = !!w.c,
    n = G.spawnEventNpc(civ ? `eastside` : p.gang, x, zz, `party`, p.id, w.i);
  if (civ) {
    // same slot, but dressed as a neighbour
    (G.scene.remove(n.rig.root), (G.npcHitboxes = G.npcHitboxes.filter((h) => h.userData.npcId !== n.id)));
    n.rig = _2(`civilian`, `glock_switch`, G.textures.contactShadow, p.id + w.i * 3 + 1, n.id, G.textures.woodGrain, G.textures.fabricNormal, G.textures.metalNormal, G.textures.glowHalo, G.pbrMaps);
    (_0(n.rig.root), G.scene.add(n.rig.root), G.npcHitboxes.push(n.rig.headHitbox, n.rig.bodyHitbox));
    ((n.isCivilian = !0), (n.faction = `civilian`), (n.name = _d[(p.id + w.i) % _d.length]), (n.hp = n.maxHp = 65), (n.fireCooldown = 99), (n.chillHabit = `none`), (n.socialState = `stroll`));
  } else n.name = n.name.replace(/ \(.*/, ``);
  ((n.eventId = -p.id), (n.homeX = n.x), (n.homeZ = n.z), (n.targetX = n.x), (n.targetZ = n.z), (n.yaw = p.yaw + w.y));
  n.rig.weaponRig.group.visible = !1;
  n.z6pt = { p, w, x: n.x, z: n.z, yaw: p.yaw + w.y, d: (w.i * 7 + p.song) % 4, ph: Math.random() * 0.12, sayAt: 4 + Math.random() * 14, back: !1 };
  p.npcs.push(n);
  p.off && z6ptScare(G, p, n, G.playerX, G.playerZ);
}
/* true = we posed this one; false = the normal street brain takes over (fighting, running) */
function z6ptNpc(G, n, dt) {
  let q = n.z6pt,
    p = q.p;
  if (z6pt.on !== p || !n.alive || n.inMissionVehicle) return !1;
  if (!p.off && (n.hp < n.maxHp - 0.5) && !q.hurt) ((q.hurt = !0), z6ptBreak(G, p, `shot`, n));
  if (p.off || n.panicTimer > 0) return !1;
  n.alertTimer = 0;
  let r = n.rig,
    dx = q.x - n.x,
    dz = q.z - n.z,
    l = Math.hypot(dx, dz),
    d2 = (n.x - G.playerX) ** 2 + (n.z - G.playerZ) ** 2,
    go = q.back && l > 0.25;
  r.weaponRig.group.visible = !1;
  r.root.visible = d2 < 10500;
  if (go) {
    let c = G.resolveHorizontalCollisions(n.x + (dx / l) * 1.6 * dt, n.z + (dz / l) * 1.6 * dt, 0.42, 1.7);
    // stuck behind something: party right there
    Math.hypot(c.x - n.x, c.z - n.z) < 0.4 * dt && ((q.st = (q.st ?? 0) + dt) > 1.5) && ((q.x = n.x), (q.z = n.z));
    ((n.x = c.x), (n.z = c.z), (n.yaw = G.dampAngle(n.yaw, Math.atan2(-dx, -dz), 7, dt)));
  } else ((q.back = !1), (n.yaw = G.dampAngle(n.yaw, q.yaw, 6, dt)));
  n.y = N0(n.x, n.z);
  r.root.position.set(n.x, n.y, n.z);
  r.root.rotation.y = n.yaw;
  if (!r.root.visible) return !0;
  if (d2 > 3600 && (G.frameCounter + q.w.i) % 2) return !0;
  let k = q.w.k,
    look = d2 < 20 ? G.computeLookYaw(n, G.playerX, G.playerZ) : void 0;
  if (!go && k === `dance`) z6ptDance(r, q.d, z6ptBeat(G, p) + q.ph, Math.min(0.05, dt), q.w.i);
  else {
    G.animateCharacterRig(r, { dt, walkPhase: n.walkPhase, moving: go, sprinting: !1, crouching: !1, pitch: 0, mode: go ? `holstered` : k === `talk` ? `talking` : `holstered`, breatheOffset: q.w.i * 1.3, chillHabit: `none`, lookYaw: look, headNod: 0 });
    go || k === `talk` || z6ptBusy(r, k, z6ptBeat(G, p), dt, q);
  }
  n.flinchTimer > 0 && G.applyHitZoneFlinch(r, n.flinchZone, n.flinchTimer);
  (q.sayAt -= dt) < 0 &&
    ((q.sayAt = 16 + Math.random() * 22),
    d2 < 150 && !G.activeCutscene && !G.activeMission && !p.talk) &&
    ((p.talk = 1), setTimeout(() => (p.talk = 0), 5e3), G.speakNpc(n, z6ptSay(G, p, k), 3.6, !1));
  return !0;
}
function z6ptSay(G, p, k) {
  let l =
    k === `cook`
      ? [`Plates is free. Don't be shy, get you some.`, `Lemon pepper comin off in two minutes!`, `Who keep openin my grill?`]
      : k === `dj`
        ? [`Whole block outside tonight!`, `Whose car is that blockin the hydrant? Move it!`, `One more time, turn it up!`]
        : p.gang === G.playerGang
          ? [`This how the block supposed to feel.`, `You ate yet? Go get a plate.`, `Keep your eyes up, they see all this noise.`, `Somebody's auntie out here dancin better than you.`]
          : [`You ain't from over here, is you?`, `Just here for the food, right?`, `Keep it cool, it's kids on this block.`, `They got the good speakers out today.`];
  return l[Math.floor(Math.random() * l.length)];
}
/* ---- dancing: feet stay planted, everything rides the kick ---- */
function z6ptDance(e, kind, b, dt, id) {
  let S = z6mUndo(e),
    g = 1 - Math.exp(-16 * dt),
    T = 2 * Math.PI,
    s = Math.sin((b * T) / 2), // one side per beat
    c = Math.cos((b * T) / 2),
    dip = 0.5 + 0.5 * Math.cos(b * T), // down on the beat
    bar = Math.floor(b / 8 + id * 0.37) % 2,
    j = (o, x, y = 0, zz = 0) => ((o.rotation.x += (x - o.rotation.x) * g), (o.rotation.y += (y - o.rotation.y) * g), (o.rotation.z += (zz - o.rotation.z) * g)),
    BG = e.bodyGroup,
    swing = [0.07, 0.03, 0.05, 0.04][kind],
    H = 0.875 - dip * [0.045, 0.07, 0.035, 0.05][kind];
  ((S.x = e.root.position.x), (S.z = e.root.position.z), (S.yaw = e.root.rotation.y), (S.m = S.v = 0));
  BG.position.y += (H - BG.position.y) * g;
  BG.position.x += (s * swing - BG.position.x) * g;
  BG.rotation.y += (s * [0.1, 0, 0.22, 0.08][kind] - BG.rotation.y) * g;
  BG.rotation.z += (-s * 0.05 - BG.rotation.z) * g;
  for (let i = 0; i < 2; i++) {
    let sd = i ? 1 : -1,
      // two-step: the light foot taps in
      lift = kind === 0 ? Math.max(0, -s * sd) : kind === 3 ? Math.max(0, -s * sd) * 0.5 : 0,
      lat = sd * (0.055 + (kind === 1 ? 0.05 : 0.02)) - BG.position.x - sd * lift * 0.06;
    z6mLeg(i ? e.rightLeg : e.leftLeg, i ? e.rightKnee : e.leftKnee, e.z6ft && e.z6ft[i], BG.position.y, lat, z6mHA + Math.sin(lift * Math.PI * 0.5) * 0.045, sd * 0.05 - lift * 0.05, -lift * 0.35);
  }
  let la = e.leftArm,
    ra = e.rightArm,
    le = e.leftElbow,
    re = e.rightElbow;
  if (kind === 0) {
    // two-step, arms loose and swinging across
    (j(la, 0.42 + s * 0.42, 0.1, -0.1), j(ra, 0.42 - s * 0.42, -0.1, 0.1));
    ((le.rotation.x += (1.15 + s * 0.35 - le.rotation.x) * g), (re.rotation.x += (1.15 - s * 0.35 - re.rotation.x) * g));
    j(e.torsoPivot, 0.05 - dip * 0.09, -s * 0.2, s * 0.09);
  } else if (kind === 1) {
    // hands up, bouncing
    let up = bar ? 1 : 0.55;
    (j(la, 2.35 * up + dip * 0.22, 0.1, 0.22), j(ra, 2.45 * up + (1 - dip) * 0.22, -0.1, -0.22));
    ((le.rotation.x += (0.75 - dip * 0.35 - le.rotation.x) * g), (re.rotation.x += (0.4 + dip * 0.35 - re.rotation.x) * g));
    j(e.torsoPivot, 0.02 - dip * 0.12, s * 0.08, -s * 0.04);
  } else if (kind === 2) {
    // shoulder lean, one hand waving low
    (j(la, 0.75 + dip * 0.18, 0.25, -0.12), j(ra, 1.25 + c * 0.32, -0.3 + s * 0.2, 0.1));
    ((le.rotation.x += (1.35 - le.rotation.x) * g), (re.rotation.x += (0.95 + s * 0.4 - re.rotation.x) * g));
    j(e.torsoPivot, 0.09 - dip * 0.05, s * 0.3, s * 0.15);
  } else {
    // clap on two and four
    let cl = Math.pow(Math.max(0, Math.cos(((b % 2) - 1) * Math.PI)), 6);
    (j(la, 1.02 + dip * 0.05, 0.12 + cl * 0.34, 0.02), j(ra, 1.02 + dip * 0.05, -0.12 - cl * 0.34, -0.02));
    ((le.rotation.x += (1.2 - le.rotation.x) * g), (re.rotation.x += (1.2 - re.rotation.x) * g));
    j(e.torsoPivot, -0.03 - dip * 0.06, s * 0.12, s * 0.07);
  }
  j(e.headGroup, -0.1 * dip + 0.04, -s * 0.12, -s * 0.07);
  e.applyHandPose?.(kind === 3 || kind === 1 ? `open_palm` : `fist`);
}
function z6ptBusy(e, k, b, dt, q) {
  let S = z6mS(e),
    g = 1 - Math.exp(-12 * dt),
    dip = 0.5 + 0.5 * Math.cos(b * 2 * Math.PI),
    set = (o, x, y, zz) => ((o.rotation.x = x), (o.rotation.y = y), (o.rotation.z = zz)),
    ez = (n, v) => ((q[n] = (q[n] ?? v) + (v - (q[n] ?? v)) * g), q[n]);
  if (k === `dj`) {
    let ear = Math.floor(b / 12) % 2;
    // one hand on the record, the other working the mixer or up in the air
    set(e.rightArm, ez(`a`, 0.62) + Math.sin(b * 12.5) * 0.05, -0.12, -0.05);
    e.rightElbow.rotation.x = ez(`b`, 0.85);
    set(e.leftArm, ez(`c`, ear ? 2.3 : 0.6) + dip * 0.1, 0.1, 0.05);
    e.leftElbow.rotation.x = ez(`d`, ear ? 0.6 : 0.88);
    z6mAdd(e, S, -0.1 - dip * 0.05, 0, -0.16 - dip * 0.1);
  } else if (k === `cook`) {
    let f = Math.sin(b * 1.7);
    set(e.rightArm, 0.72 + f * 0.1, 0.1 + Math.sin(b * 0.6) * 0.22, 0);
    e.rightElbow.rotation.x = 0.82 - f * 0.14;
    set(e.leftArm, 0.3, 0, -0.12);
    e.leftElbow.rotation.x = 1.1;
    z6mAdd(e, S, -0.09, 0, -0.3);
  } else {
    // eating: hand to mouth now and then
    let u = (b * 0.22 + q.ph * 9) % 1,
      m = z6mSm(0.55, 0.7, u) * (1 - z6mSm(0.85, 1, u));
    set(e.leftArm, 0.62, 0.1, -0.05);
    e.leftElbow.rotation.x = 1.25;
    set(e.rightArm, 0.6 + m * 0.42, -0.1 + m * 0.35, 0.02);
    e.rightElbow.rotation.x = 1.2 + m * 0.95;
    z6mAdd(e, S, 0, 0, -0.14 * (1 - m));
  }
}
/* ---- it goes bad ---- */
function z6ptScare(G, p, n, x, zz) {
  n.isCivilian
    ? ((n.panicTimer = 9 + Math.random() * 6), (n.socialState = `stroll`))
    : ((n.alertTimer = 22), (n.swarmTimer = 22), (n.swarmAnchorX = x), (n.swarmAnchorZ = zz), (n.swarmRole ??= [`rush`, `flank_left`, `flank_right`, `suppress`][n.z6pt.w.i % 4]), (n.rig.weaponRig.group.visible = !0), n.z6pt.p.gang !== G.playerGang && !p.raidOn && (n.provokedByPlayerTimer = 24));
}
function z6ptBreak(G, p, why, who) {
  if (p.off) return;
  p.off = 0.01;
  let x = why === `raid` ? p.rx : G.playerX,
    zz = why === `raid` ? p.rz : G.playerZ;
  for (let n of p.npcs) n.alive && z6ptScare(G, p, n, x, zz);
  p.d < 70 && G.sound.playEventWarning();
  if (why === `gun`) G.showBanner(`THEY SEEN THE GUN · PARTY'S OVER`);
}
/* bullets anywhere near end the dancing; called for every reported shot */
function z6ptShots(G, x, zz) {
  let p = z6pt.on;
  if (!p?.g || Math.hypot(x - p.x, zz - p.z) > (p.raidOn || G.playerFiredRecently > 0 ? 42 : 20)) return;
  ((p.rx = x), (p.rz = zz), z6ptBreak(G, p, G.playerFiredRecently > 0 ? `shot` : `raid`));
}
/* the other side pulls up on your party: a car, or a crew on foot */
function z6ptRaid(G, p) {
  ((p.raid = 0), (p.raidOn = !0), (z6pt.beef = null));
  let car = Math.random() < 0.5,
    px = G.playerX,
    pz = G.playerZ;
  if (car) {
    G.playerX = p.x;
    G.playerZ = p.z;
    try {
      G.spawnDriveByEvent(p.by);
    } finally {
      ((G.playerX = px), (G.playerZ = pz));
    }
    G.activeStreetEvent.subtitle = `They came to shoot up the party. Light up the whip`;
    G.showBanner(`${gd[p.by].shortName} PULLIN UP ON THE PARTY · STOP THE WHIP FOR +$270`);
  } else {
    let id = G.nextStreetEventId++,
      a = Math.random() * 6.28,
      ids = [];
    // come from the most open side
    for (let i = 0; i < 8; i++) {
      let t = a + i * 0.785,
        x = p.x + Math.cos(t) * 30,
        q = p.z + Math.sin(t) * 30,
        r = G.resolveHorizontalCollisions(x, q, 1.2, 1.7);
      if (Math.hypot(r.x - x, r.z - q) < 0.1 && G.hasLineOfSight(x, O0(x, q) + 1.5, q, p.x, O0(p.x, p.z) + 1.5, p.z)) {
        a = t;
        break;
      }
    }
    for (let i = 0; i < 4; i++) {
      let t = a + (i - 1.5) * 0.12,
        n = G.spawnEventNpc(p.by, p.x + Math.cos(t) * 30, p.z + Math.sin(t) * 30, `event_raider`, id, i);
      ((n.swarmRole = [`rush`, `flank_left`, `flank_right`, `suppress`][i]), (n.swarmSlot = i), (n.swarmTimer = 50), (n.swarmAnchorX = p.x), (n.swarmAnchorZ = p.z), (n.targetX = p.x), (n.targetZ = p.z), (n.hp = n.maxHp = 170), ids.push(n.id));
    }
    G.activeStreetEvent = { id, type: `creeping`, title: `${gd[p.by].shortName} HITTIN THE PARTY`, subtitle: `Four of them on foot. Keep your people alive`, faction: p.by, x: p.x, z: p.z, total: 4, rewardCash: 260, rewardRep: 80, timeLeft: 60, npcIds: ids, vehicle: null };
    G.sound.playEventWarning();
    G.showBanner(`${gd[p.by].shortName} ON FOOT AT THE PARTY · DROP ALL 4 FOR +$260`);
  }
  p.ev = G.activeStreetEvent.id;
  G.emitHud();
}
/* the drive-by car sprays the crowd too, not only you */
function z6ptSpray(G, v, dt) {
  let p = z6pt.on;
  if (!p?.raidOn || !p.npcs.length || v.wrecked) return;
  let d = Math.hypot(v.x - p.x, v.z - p.z);
  if (d > 34) return;
  p.off || ((p.rx = v.x), (p.rz = v.z), z6ptBreak(G, p, `raid`));
  if ((v.z6cd = (v.z6cd ?? 0.2) - dt) > 0) return;
  v.z6cd = 0.16 + Math.random() * 0.12;
  let l = p.npcs.filter((n) => n.alive),
    n = l[Math.floor(Math.random() * l.length)];
  if (!n) return;
  let y = O0(v.x, v.z) + 1.35;
  if (!G.hasLineOfSight(v.x, y, v.z, n.x, n.y + 1.2, n.z)) return;
  let hit = Math.random() < 0.5,
    f = new L(v.x, y, v.z),
    t = new L(n.x + (hit ? 0 : Math.random() - 0.5) * 1.6, n.y + 1.15 + (hit ? 0 : Math.random() - 0.4), n.z + (hit ? 0 : Math.random() - 0.5) * 1.6);
  (G.spawnTracer(f, t, Cd.draco.tracerColor, 0.07), G.sound.playGunshot(`draco`, Math.hypot(v.x - G.playerX, v.z - G.playerZ)));
  hit && (G.spawnBloodBurst(t, n.x - v.x, n.z - v.z, 0.9, n.y), G.damageNpc(n, 48, `${gd[v.faction].shortName} Drive-By`, v.faction, `Micro Draco`, !1, !1, t, v.x, v.z));
}
/* their block, their party: gun put away and nobody starts on you */
function z6ptCool(G, n) {
  let p = z6pt.on;
  return !!p?.g && !p.off && p.gang === n.faction && G.holstered && !G.drivingVehicle && !(n.provokedByPlayerTimer > 0) && !n.isMissionNpc && p.d < 40 && Math.hypot(n.x - p.x, n.z - p.z) < 60;
}
/* called when one of ours goes down */
function z6ptDown(G, n, by) {
  let p = z6pt.on;
  p && n.z6pt?.p === p && !n.isCivilian && by === `YOU` && p.mine++;
}
/* ---- a plate off the table ---- */
function z6ptPrompt(G) {
  let p = z6pt.on;
  if (!p?.food || p.off || G.drivingVehicle || p.d > 12 || Math.hypot(G.playerX - p.food[0], G.playerZ - p.food[1]) > 2.6) return null;
  return p.ate ? null : { kind: `mission_action`, label: `Get a plate`, sublabel: `Block party · Free` };
}
function z6ptAct(G) {
  if (G.activeMission || G.story.prompt() || !z6ptPrompt(G)) return !1;
  z6pt.on.ate = !0;
  ((G.playerHealth = Math.min(100, G.playerHealth + 40)), (G.playerHunger = Math.min(100, G.playerHunger + 60)), (G.playerThirst = Math.min(100, G.playerThirst + 40)));
  G.sound.playEatDrink(!1);
  G.showBanner(`WINGS, MAC AND A RED CUP · +40 HP`);
  G.emitHud();
  return !0;
}
function z6ptMap(G) {
  let p = z6pt.on;
  return !p || G.inPrison || p.done ? null : { type: `party`, faction: p.gang, x: p.x, z: p.z };
}
/* ---- the music: made here, note by note, heard from where the speakers are ---- */
function z6ptBeat(G, p) {
  let c = G.sound.ctx;
  return p.t0 !== void 0 && c?.state === `running` ? Math.max(0, ((c.currentTime - p.t0) * z6ptBpm) / 60) : (G.breatheTime * z6ptBpm) / 60;
}
var z6ptSongs = [
  { kick: { 0: 41.2, 6: 41.2, 11: 49, 16: 41.2, 22: 36.7, 27: 46.2 }, bell: [659, 0, 0, 784, 0, 0, 988, 0, 0, 0, 784, 0, 740, 0, 0, 0, 659, 0, 0, 587, 0, 0, 659, 0, 0, 0, 494, 0, 0, 0, 0, 0] },
  { kick: { 0: 36.7, 7: 36.7, 10: 43.7, 16: 34.6, 23: 34.6, 26: 41.2 }, bell: [587, 0, 698, 0, 0, 0, 880, 0, 0, 0, 831, 0, 0, 698, 0, 0, 554, 0, 698, 0, 0, 0, 831, 0, 0, 0, 880, 0, 0, 0, 698, 0] },
  { kick: { 0: 46.2, 4: 46.2, 10: 55, 16: 41.2, 20: 41.2, 26: 38.9, 30: 38.9 }, bell: [0, 0, 932, 0, 0, 0, 698, 0, 0, 0, 784, 0, 0, 0, 0, 0, 0, 0, 831, 0, 0, 0, 622, 0, 0, 0, 698, 0, 622, 0, 0, 0] },
];
function z6ptMusic(G, p, d) {
  let s = G.sound,
    c = s.ctx;
  if (!c || !s.bedBus || c.state !== `running`) return;
  if (!p.bus) {
    ((p.bus = c.createGain()), (p.lp = c.createBiquadFilter()), (p.pan = c.createStereoPanner()));
    ((p.bus.gain.value = 1e-4), (p.lp.type = `lowpass`), p.bus.connect(p.lp), p.lp.connect(p.pan), p.pan.connect(s.bedBus));
    ((p.t0 = c.currentTime + 0.1), (p.step = 0));
  }
  let now = c.currentTime,
    quiet = p.off || s.muted || G.activeCutscene || G.phase !== `playing` || d > 120,
    vol = quiet ? 1e-4 : (0.5 * (s.musicVol ?? 1) * (G.drivingVehicle ? 0.6 : 1)) / (1 + (d / 15) ** 2);
  p.bus.gain.setTargetAtTime(vol, now, p.off ? 0.04 : 0.15);
  // far away only the bass gets through
  p.lp.frequency.setTargetAtTime(Math.max(160, 9500 * Math.exp(-d / 26)), now, 0.2);
  p.pan.pan.setTargetAtTime(d < 3 ? 0 : Math.sin(G.computeRelativeAngle(p.x, p.z)) * 0.7, now, 0.1);
  let st = 60 / z6ptBpm / 4,
    song = z6ptSongs[p.song];
  if (p.t0 + p.step * st < now - 0.3) p.step = Math.ceil((now - p.t0) / st);
  while (p.t0 + p.step * st < now + 0.14) {
    let k = p.step % 32,
      bar = Math.floor(p.step / 32) % 4,
      t = Math.max(now, p.t0 + p.step * st);
    p.step++;
    if (quiet) continue;
    let tone = (type, f0, f1, v, len) => {
        let o = c.createOscillator(),
          g = c.createGain();
        ((o.type = type), o.frequency.setValueAtTime(f0, t), f1 && o.frequency.exponentialRampToValueAtTime(f1, t + 0.05));
        (g.gain.setValueAtTime(1e-4, t), g.gain.linearRampToValueAtTime(v, t + 0.005), g.gain.exponentialRampToValueAtTime(8e-4, t + len));
        (o.connect(g), g.connect(p.bus), o.start(t), o.stop(t + len + 0.02));
      },
      noise = (type, f, v, len) => {
        if (!s.noiseBuffer) return;
        let o = c.createBufferSource(),
          q = c.createBiquadFilter(),
          g = c.createGain();
        ((o.buffer = s.noiseBuffer), (q.type = type), (q.frequency.value = f));
        (g.gain.setValueAtTime(1e-4, t), g.gain.linearRampToValueAtTime(v, t + 0.002), g.gain.exponentialRampToValueAtTime(8e-4, t + len));
        (o.connect(q), q.connect(g), g.connect(p.bus), o.start(t, Math.random() * 0.5, len + 0.02));
      };
    let kf = song.kick[k];
    kf && (tone(`sine`, kf * 3, kf, 0.85, 0.52), tone(`triangle`, kf * 2, 0, 0.16, 0.3));
    (k === 8 || k === 24) && (noise(`bandpass`, 1700, 0.42, 0.14), noise(`highpass`, 5200, 0.12, 0.09));
    bar !== 3 || k < 24 ? noise(`highpass`, 8200, k % 4 ? 0.06 : 0.11, 0.035) : (noise(`highpass`, 7800, 0.09, 0.05));
    let bf = song.bell[k];
    bf && bar !== 2 && (tone(`triangle`, bf, 0, 0.13, 0.34), tone(`sine`, bf * 2.01, 0, 0.04, 0.22));
  }
}
