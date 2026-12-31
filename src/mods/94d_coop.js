/* 1.0.20 - riding along on a friend's side job. Whoever starts the job runs it on their PC: its people, cars, steps and choices.
   Friends in the same gang get asked, then see the same scenes, objective, enemies and cars, and their hits count.
   `lead` = we run it, `job` = id of the friend whose job we're on. */
var z6co = { lead: !1, in: new Set(), job: 0, offer: null, wait: null, gh: new Map(), cars: new Map(), q: [], n: 0, t: 0, res: null, seed: 1, scene: null };
var z6coStr = (s, n = 90) => String(s ?? ``).replace(/[<>\u0000-\u001f]/g, ``).slice(0, n);
var z6coKey = (p, i) => p.id + `:` + i;
function z6coSeed() {
  return (z6co.seed = 1 + Math.floor(Math.random() * 2 ** 31));
}
function z6coMates(G) {
  return z6ol.play ? [...z6ol.peers.values()].filter((p) => p.gang === G.playerGang && p.av) : [];
}
function z6coExtra() {
  return z6co.lead ? z6co.in.size : 0;
}
/* ---- starting ---- */
function z6coLaunch(G, id) {
  let C = z6co,
    m = z6coMates(G).filter((p) => !p.job);
  C.in.clear();
  if (!m.length) return void G.story.begin(id);
  C.wait = { id, t: 12, ans: new Set(), ask: m.map((p) => p.id) };
  for (let p of m) z6olSend({ t: `ji`, id }, p.id);
  z6olHud();
}
function z6coGo(G) {
  let w = z6co.wait;
  z6co.wait = null;
  z6olHud();
  w && G.phase === `playing` && !G.inPrison && !G.activeMission && G.story.begin(w.id);
}
/* ---- every frame, both sides ---- */
function z6coTick(G, dt) {
  let C = z6co,
    m = G.activeMission,
    st = G.story;
  if (C.wait) {
    let was = Math.ceil(C.wait.t);
    ((C.wait.t -= dt), (C.wait.t <= 0 || C.wait.ask.every((i) => C.wait.ans.has(i) || !z6ol.peers.has(i)) || G.activeMission) && z6coGo(G));
    C.wait && Math.ceil(C.wait.t) !== was && z6olHud();
  }
  let lead = !!m && !m.z6co && !!z6jobs[m.def.id];
  if (lead && !C.lead) ((C.lead = !0), (C.res = null), (C.t = C.jt = 0));
  if (C.lead) {
    if (!lead) {
      z6olSend({ t: `je`, ok: C.res ? C.res.ok : -1, r: C.res?.r });
      ((C.lead = !1), (C.scene = null), C.in.clear());
    } else {
      C.scene && !st.scene && ((C.scene = null), z6olSend({ t: `ce` }));
      if ((C.jt -= dt) <= 0) ((C.jt = 0.4), z6coSendJob(G, m));
      if ((C.t -= dt) <= 0) ((C.t = 0.1), z6coSendCast(G, m));
    }
  }
  // on a friend's job: (re)join it whenever we're up and free
  if (C.job) {
    let p = z6ol.peers.get(C.job);
    if (!p?.job) z6coLeave(G);
    else if (!m && G.phase === `playing` && !G.inPrison && !G.activeCutscene) z6coJoin(G, p);
  }
  if (C.offer && (!z6ol.peers.get(C.offer.p)?.av || (C.offer.t -= dt) <= 0)) ((C.offer = null), z6olHud());
  for (let p of z6ol.peers.values()) p.job && performance.now() - p.job.at > 25e3 && ((p.job = null), z6olHud());
  if (C.q.length && (C.bt = (C.bt ?? 0) - dt) <= 0) ((C.bt = 0.12), z6coBuild(G, C.q.shift()));
  for (let a of C.gh.values()) z6coMove(G, a, dt);
  for (let [k, c] of C.cars) z6coCarMove(G, k, c, dt);
}
function z6coSendJob(G, m) {
  let st = G.story,
    s = st.steps[st.idx],
    r = (v) => Math.round(v * 10) / 10,
    a = s?.id && (s.cast || s.prop) && st.actAt ? [s.id, r(st.actAt.x), r(st.actAt.z), st.actYaw] : null;
  z6olSend({ t: `j`, id: m.def.id, sd: z6co.seed, rg: z6jr, o: m.objectiveText, h: m.subHint, x: r(m.targetX), z: r(m.targetZ), n: m.targetName, st: s?.t ?? ``, sg: m.stage, w: s?.action, p: m.holdStarted ? Math.round(m.holdProgress) : -1, m: st.meter ? [st.meter.label, r(st.meter.value * 10) / 10, st.meter.tone] : null, a });
}
function z6coSendCast(G, m) {
  let C = z6co,
    L0 = [],
    nw = [],
    r = (v) => Math.round(v * 100) / 100;
  if (!z6ol.peers.size) return;
  for (let id of [...m.targetNpcIds, ...m.crewNpcIds, ...m.extraNpcIds]) {
    let n = G.npcById.get(id);
    if (!n) continue;
    n.z6i ??= ++C.n;
    n.z6sent !== C.gen && ((n.z6sent = C.gen), nw.push([n.z6i, n.faction, n.weaponId, n.z6seed | 0, n.name, n.rig.root.scale.x > 1.04 ? 1 : 0]));
    L0.push([n.z6i, r(n.x), r(n.z), r(n.yaw), (n.alive ? 1 : 0) | (n.crouching ? 2 : 0) | (n.inMissionVehicle || G.storyHidden.has(n.id) ? 4 : 0), Math.max(0, Math.ceil((n.hp / n.maxHp) * 100)), n.deathFallPitch < 0 ? 1 : 0]);
  }
  let cars = [],
    st = G.story,
    add = (c, i) => c && c !== G.drivingVehicle && cars.push([i, c.style, c.z6c ?? 0x2a2a2e, r(c.x), r(c.z), r(c.yaw), Math.round(c.hp), i === 1 ? 1 : 0]);
  add(st.runner?.car, 1);
  st.stolenId && add(G.ambientTraffic.find((c) => c.id === st.stolenId), 2);
  nw.length && z6olSend({ t: `jn`, l: nw });
  z6olSend({ t: `jp`, l: L0, c: cars });
}
/* ---- messages ---- */
function z6coMsg(G, p, m) {
  let C = z6co,
    mine = C.job === p.id,
    num = z6olNum;
  if (m.t === `ji`) {
    if (p.gang !== G.playerGang || !z6jobs[m.id]) return;
    C.offer = { p: p.id, id: m.id, t: 40 };
    G.sound.playPhoneChime?.(!0);
    z6olHud();
  } else if (m.t === `jj`) {
    if (p.gang !== G.playerGang) return;
    C.wait?.ans.add(p.id);
    if (m.y && (C.lead || C.wait)) (C.in.add(p.id), z6olFeed(`${p.name} is riding with you`), (C.jt = 0));
    else C.in.delete(p.id) && z6olFeed(`${p.name} dipped off the job`);
    z6olHud();
  } else if (m.t === `j`) {
    if (!z6jobs[m.id]) return;
    let nw = !p.job;
    p.job = {
      at: performance.now(),
      id: m.id,
      sd: num(m.sd, 1, 2 ** 32, 1) | 0,
      rg: hd.includes(m.rg) ? m.rg : null,
      o: z6coStr(m.o),
      h: m.h ? z6coStr(m.h, 120) : null,
      n: z6coStr(m.n, 50),
      x: num(m.x, -400, 400),
      z: num(m.z, -400, 400),
      st: z6coStr(m.st, 10),
      sg: [`scripted`, `interact_point`, `eliminate_targets`, `escape`].includes(m.sg) ? m.sg : `scripted`,
      w: z6coStr(m.w ?? `Help out`, 40),
      p: num(m.p, -1, 100, -1),
      m: Array.isArray(m.m) ? { label: z6coStr(m.m[0], 30), value: num(m.m[1], 0, 1), tone: [`good`, `warn`, `bad`].includes(m.m[2]) ? m.m[2] : `warn` } : null,
      a: Array.isArray(m.a) && /^\w{1,12}$/.test(m.a[0]) ? { id: m.a[0], x: num(m.a[1], -400, 400), z: num(m.a[2], -400, 400), yaw: num(m.a[3], -10, 10) } : null,
    };
    if (nw) {
      let t = rf.find((q) => q.id === m.id).title;
      p.gang !== G.playerGang ? z6olFeed(`${p.name} started a job: ${t}. Drop them before it's done for +$150`) : !mine && !C.offer && !C.lead && ((C.offer = { p: p.id, id: m.id, t: 40 }), z6olHud());
    }
  } else if (m.t === `je`) {
    let id = p.job?.id;
    p.job = null;
    C.offer?.p === p.id && (C.offer = null);
    for (let [k, a] of C.gh) a.p === p && z6coDrop(G, k);
    for (let [k] of C.cars) k.startsWith(p.id + `:`) && z6coCarDrop(G, k);
    if (mine && id) {
      C.job = 0;
      G.story.scene && z6co.scene && G.story.finishScene();
      C.scene = null;
      let q = G.activeMission,
        ok = m.ok | 0;
      if (!q && ok > 0 && !G.inPrison) q = G.activeMission = z6coMission(G, p, id);
      if (q?.z6co) {
        q.z6co = 0;
        ok > 0 ? G.completeMission(z6jobs[id].done) : ok === 0 ? G.failMission(z6coStr(m.r) || `The job fell through.`) : (G.clearActiveMissionState(), G.showBanner(`${p.name} called the job off`));
      }
    }
    z6olHud();
  } else if (m.t === `jn`) {
    if (!Array.isArray(m.l) || !p.job) return;
    for (let q of m.l.slice(0, 24)) {
      if (!Array.isArray(q) || !(hd.includes(q[1]) || q[1] === `apd`) || !wd.includes(q[2])) continue;
      let k = z6coKey(p, q[0] | 0);
      C.gh.has(k) || C.gh.size > 40 || (C.gh.set(k, { p, i: q[0] | 0, f: q[1], w: q[2], s: num(q[3], 0, 5e3) | 0, name: z6coStr(q[4], 30), boss: !!q[5], rig: null, alive: !0, to: null, at: performance.now() }), C.q.push(k));
    }
  } else if (m.t === `jp`) {
    let now = performance.now();
    if (Array.isArray(m.l))
      for (let q of m.l.slice(0, 40)) {
        let a = Array.isArray(q) && C.gh.get(z6coKey(p, q[0] | 0));
        if (!a) continue;
        ((a.at = now), (a.to = { x: num(q[1], -400, 400), z: num(q[2], -400, 400), yaw: num(q[3], -100, 100), f: q[4] | 0 }), (a.hp = num(q[5], 0, 100)), (a.fall = q[6] ? -1 : 1));
      }
    if (Array.isArray(m.c)) {
      let seen = new Set();
      for (let q of m.c.slice(0, 3)) {
        if (!Array.isArray(q) || ![`charger`, `suv`, `pickup`, `box_truck`].includes(q[1])) continue;
        let k = z6coKey(p, q[0] | 0),
          c = C.cars.get(k),
          to = { x: num(q[3], -400, 400), z: num(q[4], -400, 400), yaw: num(q[5], -100, 100) };
        if (!c) {
          let last = G.lastPlayerVehicleId;
          c = G.spawnMissionCrewVehicle(to.x, to.z, to.yaw, q[1], num(q[2], 0, 0xffffff) | 0);
          G.lastPlayerVehicleId = last;
          ((c.z6gh = p.id), (c.storyRunner = !0), (c.z6i = q[0] | 0), (c.maxHp = 1e4), C.cars.set(k, c));
          q[7] && (c.rig?.bodyTiltGroup ?? c.group).add(x2(p.job?.rg ?? `eastside`, 1, q[1]));
          c.hp = c.z6hp = num(q[6], 1, 5e3, 100);
        } else {
          let d = c.z6hp - c.hp;
          d > 0.5 && z6olSend({ t: `jv`, i: c.z6i, d: Math.round(d) }, p.id);
          c.hp = c.z6hp = num(q[6], 1, 5e3, 100);
        }
        ((c.z6to = to), (c.z6run = !!q[7]), seen.add(k));
      }
      for (let [k] of C.cars) k.startsWith(p.id + `:`) && !seen.has(k) && z6coCarDrop(G, k);
    }
  } else if (m.t === `jf`) {
    let a = C.gh.get(z6coKey(p, m.i | 0));
    if (!a?.rig?.root.visible || !Array.isArray(m.e)) return;
    let g = a.rig.weaponRig,
      f = new L();
    g.muzzle.getWorldPosition(f);
    ((g.muzzleFlash.visible = !0), (a.mz = 0.055), (a.firingRecentlyTimer = 0.7));
    G.spawnTracer(f, new L(num(m.e[0], -500, 500), num(m.e[1], -60, 200), num(m.e[2], -500, 500)), Cd[a.w].tracerColor, 0.065);
    G.sound.playGunshot(a.w, Math.hypot(a.x - G.playerX, a.z - G.playerZ));
  } else if (m.t === `jd`) {
    // one of the job's people hit us
    mine && G.phase === `playing` && z6ol.prot <= 0 && G.damagePlayer(num(m.d, 0, 26), num(m.x, -400, 400), num(m.z, -400, 400), z6coStr(m.n, 30), p.job?.rg ?? `apd`, z6coStr(m.w, 20));
  } else if (m.t === `jk`) {
    // our hit finished somebody
    if (!mine && !p.job) return;
    ((G.playerCash += 50), (G.playerRep += 25), G.playerStreak++, (G.hitmarkerType = `kill`), (G.hitmarkerTimer = 0.32));
    G.showBanner(`${z6coStr(m.n, 30).toUpperCase()} DOWN · +$50`);
  } else if (m.t === `jv`) {
    if (!C.lead) return;
    let c = m.i === 1 ? G.story.runner?.car : null;
    c && (c.hp = Math.max(0, c.hp - num(m.d, 0, 400)));
  } else if (m.t === `jh`) {
    if (!C.lead) return;
    let q = [...G.activeMission.targetNpcIds, ...G.activeMission.extraNpcIds].map((id) => G.npcById.get(id)).find((n) => n?.z6i === m.i);
    if (!q?.alive || q.faction === p.gang) return;
    G.damageNpc(q, num(m.d, 0, 130), p.name, p.gang, z6coStr(m.w, 20), !!m.h, !1, void 0, p.av?.x, p.av?.z) && z6olSend({ t: `jk`, n: q.name }, p.id);
  } else if (m.t === `ja`) {
    // a friend pressed the button at the marker
    let q = G.activeMission,
      s = G.story.steps[G.story.idx];
    C.lead && C.in.has(p.id) && s?.t === `act` && !q.holdStarted && !G.story.scene && p.av && Math.hypot(p.av.x - q.targetX, p.av.z - q.targetZ) < 9 && G.story.action();
  } else if (m.t === `cs`) z6coPlay(G, p, m);
  else if (m.t === `ce`) mine && C.scene && ((C.scene = null), G.story.scene && G.story.finishScene());
}
/* ---- joining and leaving ---- */
function z6coMission(G, p, id = p.job.id) {
  let def = rf.find((q) => q.id === id);
  return { def, z6co: p.id, stage: `scripted`, stageLabel: `With ${p.name}`, objectiveText: ``, subHint: null, targetX: G.playerX, targetZ: G.playerZ, targetName: def.title, escapeOriginX: 0, escapeOriginZ: 0, escapeRadius: 0, waypoints: [], waypointIdx: 0, targetNpcIds: [], crewNpcIds: [], extraNpcIds: [], crewVehicleId: null, crewPassengerMeshes: [], crewFireCooldown: 1, playerDriveByCooldown: 0, holdProgress: 0, holdDuration: 0, holdStarted: !1, rollupCutscenePlayed: !0, midCutscenePlayed: !0, timeLeft: hy, rivalGang: p.job?.rg ?? `eastside`, bonusCashEarned: 0 };
}
function z6coJoin(G, p) {
  let st = G.story,
    m = parseInt(rf.find((q) => q.id === p.job.id).accentHex.slice(1), 16);
  (st.abort(), (G.activeHustle = null), G.missionBeaconMat?.color.setHex(m), G.missionRingMat?.color.setHex(m));
  G.activeMission = z6coMission(G, p);
  z6co.lose = !1;
  G.emitHud();
}
function z6coYes(G) {
  let C = z6co,
    o = C.offer;
  if (!o) return;
  C.offer = null;
  G.activeMission && G.cancelActiveMission();
  C.job = o.p;
  // the job's first message may still be on its way
  let p = z6ol.peers.get(o.p);
  p.job ??= { at: performance.now(), id: o.id, sd: 1, rg: null, o: `Meeting up`, h: null, n: ``, x: p.av.x, z: p.av.z, st: ``, sg: `scripted`, w: ``, p: -1, m: null, a: null };
  z6olSend({ t: `jj`, y: 1 }, o.p);
  G.showBanner(`RIDING WITH ${p.name.toUpperCase()}`);
  z6olHud();
}
function z6coLeave(G) {
  let C = z6co;
  C.wait = null;
  if (!C.job) return;
  let id = C.job;
  C.job = 0;
  z6olSend({ t: `jj`, y: 0 }, id);
  C.scene && G.story.scene && G.story.finishScene();
  C.scene = null;
  G.activeMission?.z6co && G.clearActiveMissionState();
  z6olHud();
}
/* our part of a mission failing: on a friend's job you just come back after you respawn */
function z6coFail(G, m, why) {
  if (m.z6co) return (G.clearActiveMissionState(), !0);
  z6co.res = { ok: 0, r: why };
  return !1;
}
/* someone disconnected, or online ended */
function z6coGone(G, p) {
  let C = z6co;
  for (let [k, a] of C.gh) (!p || a.p === p) && z6coDrop(G, k);
  for (let [k] of C.cars) (!p || k.startsWith(p.id + `:`)) && z6coCarDrop(G, k);
  p ? C.in.delete(p.id) : (C.in.clear(), (C.offer = C.wait = null));
  p && (p.job = null);
  if (C.job && (!p || C.job === p.id)) z6coLeave(G);
}
/* ---- on a friend's job ---- */
function z6coFollow(G, dt, m) {
  let st = G.story,
    p = z6ol.peers.get(m.z6co),
    j = p?.job;
  st.hitBudget = Math.min(24, st.hitBudget + 15 * dt);
  if (!j || G.inPrison) return void (G.inPrison && G.clearActiveMissionState());
  if (G.activeCutscene) return;
  st.playerLight();
  ((m.stage = j.sg), (m.objectiveText = j.o), (m.subHint = j.h), (m.targetX = j.x), (m.targetZ = j.z), (m.targetName = j.n), (m.holdStarted = j.p >= 0), (m.holdProgress = Math.max(0, j.p)), (st.meter = j.m));
  j.st === `lose` ? z6co.lose || ((z6co.lose = !0), (G.wantedHeat = Math.max(G.wantedHeat, 28))) : (z6co.lose = !1);
  // the people waiting at the meet
  let a = j.a,
    key = a ? a.id + j.p : ``;
  if (key !== z6co.ak) {
    ((z6co.ak = key), st.cleanupStep());
    let s = a && z6coFind(z6coSteps(G, j), (q) => q.id === a.id);
    s?.prop && z6jobSafe(st, 1, a.x, a.z, a.yaw);
    s?.cast && ((st.photoActors = [...st.stage(s.cast, a.x, a.z, a.yaw).values()]), (st.meter = j.m));
  }
  for (let q of st.photoActors) st.animate(q, dt, null, z6coActors(st));
  st.updateBeacon(j.x, j.z, j.sg !== `escape`);
  if ((z6co.ct = (z6co.ct ?? 0) - dt) <= 0) ((z6co.ct = 2), j.sg !== `escape` && Math.hypot(G.playerX - p.av?.x, G.playerZ - p.av?.z) < 60 && st.ensureCar({ x: j.x, z: j.z }));
}
function z6coPrompt(G, m) {
  let j = z6ol.peers.get(m.z6co)?.job;
  return j?.st === `act` && j.p < 0 && !G.drivingVehicle && Math.hypot(G.playerX - j.x, G.playerZ - j.z) < 6.8 ? { kind: `mission_action`, label: j.w, sublabel: m.def.title } : null;
}
function z6coAct(G, m) {
  z6coPrompt(G, m) && z6olSend({ t: `ja` }, m.z6co);
  return !0;
}
/* same seed, same job: only the ids of scenes cross the wire */
function z6coSteps(G, j) {
  if (z6co.sk !== j.id + j.sd) {
    z6co.sk = j.id + j.sd;
    let jr = z6jr;
    z6co.steps = z6jobs[j.id].steps(z6jobCtx(G.story, j.sd));
    z6jr = j.rg ?? jr;
  }
  return z6co.steps;
}
function z6coFind(l, f) {
  for (let s of l) {
    if (f(s)) return s;
    if (s.when) for (let k in s.when) { let q = z6coFind(s.when[k], f); if (q) return q; }
  }
  return null;
}
/* people standing around at the next stop look at whoever walks up */
function z6coActors(st) {
  let G = st.e,
    m = new Map(st.photoActors.map((q) => [q.id, q]));
  m.set(`you`, { id: `you`, x: G.playerX, z: G.playerZ, pose: `idle`, head: new L(G.playerX, G.playerY + 1.7, G.playerZ) });
  return m;
}
function z6coStage(st, step, at) {
  if (!step.cast && !step.prop) return;
  ((st.actAt = at), (st.actYaw = step.yaw ?? st.bestYaw(at.x, at.z)));
  step.prop && z6jobSafe(st, 1, at.x, at.z, st.actYaw);
  step.cast && (st.photoActors = [...st.stage(step.cast, at.x, at.z, st.actYaw).values()]);
}
/* ---- scenes ---- */
var z6coSpots = [[-1.35, -1.2], [1.4, -1.3], [0.1, -2.2]];
function z6coScene(st, spec) {
  let C = z6co,
    G = st.e;
  G.missionBeaconGroup && (G.missionBeaconGroup.visible = !1);
  if (!C.lead && z6jobs[G.activeMission?.def.id] && !G.activeMission.z6co) C.lead = !0;
  if (!C.lead || !C.in.size || !spec.id) return spec;
  let o = spec.at === `here` ? st.clearSpot(G.playerX, G.playerZ, 2.2, !0) : st.place(spec.at),
    yaw = spec.yaw ?? st.bestYaw(o.x, o.z),
    ids = [...C.in].filter((i) => z6ol.peers.get(i)?.av).slice(0, 3);
  C.scene = { id: spec.id, you: 0, f: ids };
  z6olSend({ t: `cs`, id: spec.id, x: Math.round(o.x * 100) / 100, z: Math.round(o.z * 100) / 100, y: Math.round(yaw * 100) / 100, f: ids });
  return z6coCrowd({ ...spec, at: o, yaw }, ids);
}
function z6coCrowd(spec, ids) {
  if (!spec.cast.you) return spec;
  let cast = { ...spec.cast };
  ids.forEach((_, i) => (cast[`f` + (i + 1)] = { at: z6coSpots[i], face: spec.cast.you.face, pose: spec.cast.you.pose === `armed` ? `armed` : `idle` }));
  return { ...spec, cast };
}
function z6coPlay(G, p, m) {
  let C = z6co;
  if (C.job !== p.id || !p.job || G.phase !== `playing` || G.inPrison || G.story.scene || z6Shop.on || !p.av) return;
  G.activeMission || z6coJoin(G, p);
  let s = z6coFind(z6coSteps(G, p.job), (q) => q.scene?.id === m.id)?.scene,
    ids = Array.isArray(m.f) ? m.f.slice(0, 3).map((i) => i | 0) : [];
  // everybody in the shot has to exist here
  if (!s || !G.activeMission?.z6co || !ids.includes(z6ol.id) || ids.some((i) => i !== z6ol.id && !z6ol.peers.get(i)?.av)) return;
  p.job.rg && (z6jr = p.job.rg);
  G.missionBoardOpen && G.closeMissionBoard();
  G.phoneOpen && G.closePhone();
  C.scene = { id: s.id, you: p.id, f: ids };
  let spec = z6coCrowd({ ...s, choice: void 0, at: { x: z6olNum(m.x, -400, 400), z: z6olNum(m.z, -400, 400) }, yaw: z6olNum(m.y, -10, 10) }, ids);
  G.story.cleanupStep();
  G.story.play(spec, () => (C.scene = null));
}
/* which actor is us */
function z6coSelf() {
  let s = z6co.scene;
  return s?.you ? `f` + (s.f.indexOf(z6ol.id) + 1) : `you`;
}
function z6coCast(id, gang) {
  let s = z6co.scene;
  return id === `you` && s?.you && z6co.job ? { name: z6ol.peers.get(s.you)?.name ?? `Player`, faction: gang, seed: 0, weapon: `glock_switch` } : null;
}
function z6coRig(G, id) {
  let s = z6co.scene;
  if (!s) return null;
  let pid = id === `you` ? s.you : /^f[123]$/.test(id) ? s.f[+id[1] - 1] : 0;
  if (!pid) return null;
  let a = z6ol.peers.get(pid)?.av;
  return pid === z6ol.id || !a ? { rig: G.playerRig, name: G.streetAlias, faction: G.playerGang, owned: !1 } : { rig: a.rig, name: a.name, faction: a.faction, owned: !1 };
}
function z6coHeld(G, a) {
  let s = G.story.scene;
  if (!s || !z6co.scene) return !1;
  for (let q of s.actors.values()) if (q.rig === a.rig) return !0;
  return !1;
}
/* ---- the job's people, as friends see them ---- */
function z6coBuild(G, k) {
  let a = z6co.gh.get(k);
  if (!a) return;
  let id = `net_job_` + k,
    rig = (a.rig = G.makeStoryRig(a.f, a.w, a.s, id));
  a.boss && rig.root.scale.setScalar(1.06);
  Object.assign(a, { id, z6gh: a.p.id, faction: a.f, isApd: a.f === `apd`, isCivilian: !1, weaponId: a.w, alertTimer: 9, flinchTimer: 0, firingRecentlyTimer: 0, isMissionNpc: !0, missionRole: `target`, maxHp: 100, x: a.to?.x ?? 0, y: 0, z: a.to?.z ?? 0, yaw: a.to?.yaw ?? 0, mz: 0, dead: 0 });
  rig.root.visible = !1;
  G.npcHitboxes.push(rig.headHitbox, rig.bodyHitbox);
  G.npcById.set(id, a);
}
function z6coDrop(G, k) {
  let a = z6co.gh.get(k);
  z6co.gh.delete(k);
  if (!a?.rig) return;
  G.scene.remove(a.rig.root);
  G.npcById.delete(a.id);
  G.npcHitboxes = G.npcHitboxes.filter((h) => h !== a.rig.headHitbox && h !== a.rig.bodyHitbox);
}
function z6coMove(G, a, dt) {
  let r = a.rig,
    t = a.to;
  if (performance.now() - a.at > 2500 && (a.alive || a.dead > 3)) return void z6coDrop(G, z6coKey(a.p, a.i));
  if (!r || !t) return;
  let k = 1 - Math.exp(-11 * dt),
    far = Math.hypot(t.x - a.x, t.z - a.z) > 9,
    ox = a.x,
    oz = a.z;
  ((a.x = far ? t.x : a.x + (t.x - a.x) * k), (a.z = far ? t.z : a.z + (t.z - a.z) * k), (a.yaw = z6olAng(a.yaw, t.yaw, k)), (a.y = N0(a.x, a.z)));
  a.firingRecentlyTimer = Math.max(0, a.firingRecentlyTimer - dt);
  a.mz > 0 && (a.mz -= dt) <= 0 && (r.weaponRig.muzzleFlash.visible = !1);
  let on = !(t.f & 4) && !G.inPrison && Math.hypot(a.x - G.camera.position.x, a.z - G.camera.position.z) < 130;
  a.alive && !(t.f & 1) && (a.alive = !1);
  if (!a.alive) {
    ((a.dead += dt), (r.root.visible = on && a.dead < 3.4));
    return z6mFall(r, dt, a.x, a.y, a.z, a.yaw, a.fall);
  }
  r.root.visible = on;
  if (!on) return void r.root.position.set(0, -500, 0);
  (r.root.position.set(a.x, a.y, a.z), (r.root.rotation.y = a.yaw));
  G.animateCharacterRig(r, { dt, walkPhase: 0, moving: Math.hypot(a.x - ox, a.z - oz) / Math.max(dt, 0.004) > 0.5, sprinting: !1, crouching: !!(t.f & 2), pitch: 0, mode: `armed`, recoilKick: a.mz > 0 ? 0.14 : 0, breatheOffset: a.i });
}
function z6coHit(G, a, dmg, who, w, head, ax, az) {
  if (!a.alive || (who !== `YOU` && who !== (G.streetAlias || `You`))) return;
  z6mHit(a.rig, a.x - (ax ?? G.playerX), a.z - (az ?? G.playerZ), 0.8, head ? `head` : `torso`);
  z6olSend({ t: `jh`, i: a.i, d: Math.min(130, Math.round(dmg)), h: head ? 1 : 0, w }, a.p.id);
}
function z6coShot(n, to) {
  z6co.lead && z6ol.peers.size && z6olSend({ t: `jf`, i: n.z6i, e: [to.x, to.y, to.z].map((v) => Math.round(v * 10) / 10) });
}
/* who the job's people can see: everyone, plus friends riding along */
function z6coSeen(G) {
  return z6co.lead && z6co.in.size ? G.npcs.concat(z6ol.av.filter((a) => a.alive && z6co.in.has(a.p.id) && !z6coHeld(G, a))) : G.npcs;
}
function z6coHurt(G, a, dmg, who, w, ax, az) {
  z6co.lead && z6co.in.has(a.p.id) && z6olSend({ t: `jd`, d: Math.min(24, Math.round(dmg * 0.7)), n: who, w, x: Math.round(ax ?? a.x), z: Math.round(az ?? a.z) }, a.p.id);
}
function z6coNear(G, x, z, r) {
  if (Math.hypot(G.playerX - x, G.playerZ - z) < r) return !0;
  return z6co.lead && z6ol.av.some((a) => a.alive && z6co.in.has(a.p.id) && Math.hypot(a.x - x, a.z - z) < r);
}
/* ---- the car being chased or stolen ---- */
function z6coCarMove(G, k, c, dt) {
  let t = c.z6to,
    q = 1 - Math.exp(-9 * dt),
    ox = c.x,
    oz = c.z;
  ((c.x += (t.x - c.x) * q), (c.z += (t.z - c.z) * q), (c.yaw = z6olAng(c.yaw, t.yaw, q)));
  G.placeVehicleOnTerrain(c.group, c.x, c.z, c.yaw);
  if (c.rig?.wheelSpinGroups) for (let w of c.rig.wheelSpinGroups) w.rotation.x -= Math.hypot(c.x - ox, c.z - oz) / 0.36;
}
function z6coCarDrop(G, k) {
  let c = z6co.cars.get(k);
  if (!c) return;
  z6co.cars.delete(k);
  G.scene.remove(c.group);
  let i = G.ambientTraffic.indexOf(c);
  i >= 0 && G.ambientTraffic.splice(i, 1);
}
function z6coCar(G) {
  for (let c of z6co.cars.values()) if (c.z6run && c.z6gh === z6co.job) return c;
  return null;
}
/* the line under the score */
function z6coHud(h) {
  let C = z6co,
    t = null;
  if (C.wait) t = `Waiting for your people · ${Math.ceil(C.wait.t)} · Enter to go now`;
  else if (C.offer) t = `${z6ol.peers.get(C.offer.p)?.name ?? `A friend`} wants you on a job: ${rf.find((q) => q.id === C.offer.id).title} · Enter to ride along`;
  t && h.append(z6olEl(`div`, `r`, t));
}
window.addEventListener(
  `keydown`,
  (e) => {
    let G = z6ol.G,
      C = z6co;
    if (e.code !== `Enter` || !G || !(C.offer || C.wait) || G.phase !== `playing` || G.activeCutscene || /INPUT|TEXTAREA/.test(e.target?.tagName)) return;
    (e.preventDefault(), e.stopImmediatePropagation());
    C.wait ? z6coGo(G) : z6coYes(G);
  },
  !0,
);
