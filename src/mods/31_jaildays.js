/* prison days: four routines, a call back to the cells, lights out with the doors locked until morning */
var z6pDL = 220,
  // length in seconds, first hour, hours covered, sky
  z6pPh = [
    [40, 7, 3.5, `sunrise`],
    [40, 10.5, 3.5, `day`],
    [40, 14, 3.5, `day`],
    [40, 17.5, 3.5, `sunset`],
    [20, 21, 1, `dusk`],
    [40, 22, 9, `midnight`],
  ];
// seconds of sentence shown as days and hours
function z6pLeft(t) {
  let h = Math.max(0, Math.ceil((t / z6pDL) * 24)),
    d = Math.floor(h / 24);
  return d ? `${d}d ${h % 24}h` : `${h}h`;
}
function z6pTerm(s) {
  return F.clamp(Math.ceil(s / 140), 1, 3) * z6pDL;
}
function z6pHours(t) {
  return t.replace(/([+-])(\d+)s\b/g, (a, b, n) => `${b}${Math.max(1, Math.round((n / z6pDL) * 24))}h`);
}
function z6pClock(S) {
  let [len, h0, n] = z6pPh[S.ph],
    m = Math.floor(((h0 + (1 - F.clamp(S.t / len, 0, 1)) * n) * 60) / 10) * 10,
    h = Math.floor(m / 60) % 24;
  return `${h % 12 || 12}:${String(m % 60).padStart(2, `0`)} ${h < 12 ? `AM` : `PM`}`;
}
function z6pName(c) {
  return `${c.o < 0 ? `A` : `B`}-${c.n + 1}`;
}
function z6pInCell(G, c) {
  return G.playerY < 1.5 && (G.playerX - z6pX) * c.o > 17.2 && (G.playerX - z6pX) * c.o < 22 && Math.abs(G.playerZ - c.u) < 2.95;
}
// twenty barred doors on their rails, one draw call
function z6pDoors(G) {
  if (G.z6pdoor) return G.z6pdoor;
  let geos = [],
    b = (w, h, d, y, z0) => geos.push(new B(w, h, d).translate(0, y, z0)),
    rod = (z0) => geos.push(new V(0.0125, 0.0125, 2.9, 7).translate(0, 1.5, z0));
  for (let i = 0; i <= 18; i++) rod(-1.08 + (2.16 * i) / 18);
  for (let y of [0.07, 1, 2.05, 2.93]) b(0.016, 0.055, 2.2, y, 0);
  for (let e of [-1.08, 1.08]) b(0.045, 2.92, 0.06, 1.5, e);
  (b(0.09, 0.3, 0.16, 1.15, -0.96), geos.push(new V(0.045, 0.045, 0.02, 12).rotateZ(Math.PI / 2).translate(0, 3.0, -0.6), new V(0.045, 0.045, 0.02, 12).rotateZ(Math.PI / 2).translate(0, 3.0, 0.6)));
  let m = new Zi(n_(geos.map((g) => g.toNonIndexed())), new H({ color: 0x6d777b, metalness: 0.55, roughness: 0.5 }), 20),
    d = new Nn(),
    spots = [];
  for (let o of [-1, 1]) for (let v of [0, 3.6]) for (let n = 0; n < 5; n++) spots.push({ o, v, n, u: -12 + n * 6 });
  spots.forEach((s, i) => (d.position.set(z6pX + s.o * 17.12, s.v, s.u), d.updateMatrix(), m.setMatrixAt(i, d.matrix)));
  ((m.frustumCulled = !1), (m.userData.live = !0), (m.position.z = 1.95), G.prison.root.add(m));
  let cols = spots.map((s) => ({ minX: z6pX + s.o * 17.12 - 0.09, maxX: z6pX + s.o * 17.12 + 0.09, minY: s.v, maxY: s.v + 3.35, minZ: s.u - 1.12, maxZ: s.u + 1.12, z6door: 1 }));
  return (G.z6pdoor = { m, cols, spots, shut: 0, k: 0 });
}
function z6pShut(G, on) {
  let D = z6pDoors(G),
    c = G.prison.colliders;
  if (D.shut === +on) return;
  D.shut = +on;
  for (let i = c.length - 1; i >= 0; i--) c[i].z6door && c.splice(i, 1);
  on && c.push(...D.cols);
}
// everyone else's bed for the night: two to a cell, never yours
function z6pBeds(G) {
  let S = G.z6p,
    k = [0, 0],
    list = [0, 3.6].map((v) => z6pDoors(G).spots.filter((s) => s.v === v && !(v === 0 && s.o === S.cell.o && s.n === S.cell.n)));
  for (let r of G.inmates) {
    let f = r.y > 1 ? 1 : 0,
      i = k[f]++,
      c = list[f][i % list[f].length],
      sit = i < list[f].length;
    r.z6bed = { x: z6pX + c.o * (sit ? 20.25 : 18.9), z: c.u + (sit ? -1.3 : 0.9), y: c.v, yaw: (c.o * Math.PI) / 2 + (sit ? 0 : 0.5), pose: sit ? `sit` : `stand`, room: null };
  }
}
function z6pBedtime(G, r) {
  (r.z6s && r.z6s.by === r && (r.z6s.by = null), (r.z6s = r.z6bed), (r.z6path = null), (r.z6t = 999), (r.aggroTimer = 0));
  ((r.x = r.z6bed.x), (r.z = r.z6bed.z), (r.y = r.z6bed.y), (r.yaw = r.z6bed.yaw), r.rig.root.position.set(r.x, r.y, r.z));
}
function z6pWalkIn(G) {
  let S = G.z6p;
  ((G.playerX = z6pX + S.cell.o * 19.1), (G.playerZ = S.cell.u), (G.playerY = 0), (G.playerOnGround = !0), (G.playerVelY = 0), (G.playerYaw = (S.cell.o * Math.PI) / 2));
  G.camPosSmooth.set(G.playerX + Math.sin(G.playerYaw) * 2.2, 1.9, G.playerZ + Math.cos(G.playerYaw) * 2.2);
}
// upstairs way home: out of the cell you're in, over the bridge if it's the other side, in at your own door
function z6pUpPath(r) {
  let x = r.x - z6pX,
    b = r.z6bed,
    bx = b.x - z6pX,
    side = Math.sign(x) || 1,
    to = Math.sign(bx),
    u = (z) => -12 + 6 * F.clamp(Math.round((z + 12) / 6), 0, 4),
    P = [];
  Math.abs(x) > 16.9 && P.push([z6pX + side * 15.2, u(r.z)]);
  side !== to && P.push([z6pX + side * 14.8, 0], [z6pX + to * 14.8, 0]);
  P.push([z6pX + to * 15.2, u(b.z)], [z6pX + to * 18.2, u(b.z)], [b.x, b.z]);
  return P;
}
/* lockdown: everyone gets a short walk home, then the doors stay locked until it's lifted */
var z6pLdWalk = 18,
  z6pLdHold = 30;
function z6pLockdown(G, dt) {
  let S = G.z6p,
    L = S.ld,
    on = G.prisonRegime === `lockdown`;
  S.mad > 0 && (S.mad -= dt);
  if (!on) {
    if (!L) return;
    ((S.ld = null), (S.sleep = S.sleep && S.ph > 3));
    if (S.ph === 5) return;
    (z6pShut(G, !1), G.sound.playCellDoorSlam());
    if (S.ph < 4) for (let r of G.inmates) r.z6s === r.z6bed && ((r.z6s = null), (r.z6path = null), (r.z6t = 0), (r.z6at = !1));
    return;
  }
  if (!L) {
    L = S.ld = { t: z6pLdWalk, locked: S.ph === 5 };
    if (L.locked) return;
    (z6Mini.close(!0), S.ph === 4 || z6pBeds(G));
    for (let r of G.inmates) z6pSendHome(r);
    G.showBanner(`LOCKDOWN · GET BACK TO CELL ${z6pName(S.cell)} · DOORS LOCK IN ${z6pLdWalk} SECONDS`);
  }
  if (!L.locked) {
    G.prisonLockdownTimer = z6pLdHold;
    // anyone who came back from the infirmary heads home too
    for (let r of G.inmates) r.alive && r.z6s !== r.z6bed && z6pSendHome(r);
    if (S.ph !== 5 && (L.t -= dt) > 0) return;
    L.locked = !0;
    S.lap && z6pEndLap(G);
    z6Mini.close(!0);
    let t = `CELLS LOCKED UNTIL THE LOCKDOWN IS OVER`;
    z6pInCell(G, S.cell) || (z6pWalkIn(G), G.prisonInfractions++, (G.prisonTimeLeft += 14), (t = `GUARDS DRAGGED YOU TO YOUR CELL · +14s · ${t}`));
    (z6pShut(G, !0), G.sound.playCellDoorSlam(), G.showBanner(t), G.emitHud());
  }
  for (let r of G.inmates) r.alive && (r.z6s !== r.z6bed || r.z6path) && z6pBedtime(G, r);
}
function z6pSendHome(r) {
  if (!r.alive || !r.z6bed) return;
  (r.z6s && r.z6s.by === r && (r.z6s.by = null), (r.z6s = r.z6bed), (r.z6t = 999), (r.z6stuck = 0), (r.aggroTimer = 0), (r.z6at = !1));
  r.z6path = r.y > 1 ? z6pUpPath(r) : z6pPath(r.x, r.z, r.z6bed.x, r.z6bed.z);
}
// guards back off while you walk to your cell, unless you are still swinging
function z6pCalm(G) {
  return !!G.z6p?.ld && !(G.z6p.mad > 0);
}
function z6pPhase(G) {
  let S = G.z6p;
  S.ph = (S.ph + 1) % 6;
  S.t += z6pPh[S.ph][0];
  G.setTimeOfDay(z6pPh[S.ph][3]);
  if (S.ph < 4) {
    S.i = S.ph;
    let [n, w] = z6pDay[S.i];
    if (S.ph === 0) {
      ((S.day += 1), (S.sleep = !1), z6pShut(G, !1), G.sound.playCellDoorSlam(), (G.prisonMealClaimed = !1));
      for (let r of G.inmates) (r.z6s === r.z6bed && (r.z6s = null), (r.z6t = Math.random() * 6), (r.z6at = !1));
      let t = `DAY ${S.day} · DOORS OPEN`;
      if (G.hasShank && Math.random() < 0.4) {
        ((G.hasShank = !1), (G.prisonWeapon = `fists`), G.prisonInfractions++, (G.prisonTimeLeft += 18), G.syncWeaponVisibility());
        t += ` · CELL SEARCH FOUND YOUR SHANK · +18s`;
      } else t += ` · ${n.toUpperCase()} IN THE ${w.toUpperCase()}`;
      G.showBanner(t);
    } else {
      G.showBanner(`${n.toUpperCase()} · HEAD TO ${w.toUpperCase()} FOR EXTRA TIME OFF`);
      for (let r of G.inmates) !S.ld && r.z6s && r.z6s.room !== w && Math.random() < 0.6 && (r.z6t = Math.random() * 8);
    }
  } else if (S.ph === 4) {
    (S.ld || z6pBeds(G), G.sound.playRadioSquelch?.());
    for (let r of G.inmates) !S.ld && r.y < 1 && r.alive && (r.z6s && (r.z6s.by = null), (r.z6s = r.z6bed), (r.z6path = z6pPath(r.x, r.z, r.z6bed.x, r.z6bed.z)), (r.z6t = 999), (r.z6stuck = 0));
    G.showBanner(`LIGHTS OUT IN 1 HOUR · GET BACK TO CELL ${z6pName(S.cell)}`);
  } else {
    S.lap && z6pEndLap(G);
    z6Mini.close(!0);
    for (let r of G.inmates) (r.z6bed || z6pBeds(G), r.alive && z6pBedtime(G, r));
    let t = `LIGHTS OUT · CELLS LOCKED UNTIL 7:00 AM`;
    if (!z6pInCell(G, S.cell)) {
      // caught out after the call
      z6pWalkIn(G);
      (G.prisonInfractions++, (G.prisonTimeLeft += 14), (t = `MISSED LOCKUP · GUARDS WALKED YOU TO YOUR CELL · +14s`));
    }
    (z6pShut(G, !0), G.sound.playCellDoorSlam(), G.showBanner(t));
  }
  G.emitHud();
}
function z6pDays(G, dt) {
  let S = G.z6p,
    D = z6pDoors(G);
  if (!S.cell) {
    // the cell you were booked into is yours
    let x = G.playerX - z6pX;
    S.cell = { o: x < 0 ? -1 : 1, n: F.clamp(Math.round((G.playerZ + 12) / 6), 0, 4) };
    S.cell.u = -12 + S.cell.n * 6;
    let st = G.prison.stations,
      b = st.find((q) => q.act === `sleep`);
    b || st.push((b = { id: `z6p_sleep`, kind: `z6p`, act: `sleep`, y: 0, label: `Your Bunk`, sublabel: ``, room: null }));
    ((b.x = z6pX + S.cell.o * 20), (b.z = S.cell.u - 1.2));
    G.setTimeOfDay(z6pPh[S.ph][3]);
  }
  z6pLockdown(G, dt);
  if (S.sleep) {
    let k = Math.min(S.t, dt * (S.ph === 4 ? 14 : 11));
    S.ld?.locked && (G.prisonLockdownTimer = Math.max(0.05, G.prisonLockdownTimer - k));
    ((S.t -= k), (G.prisonTimeLeft = Math.max(0, G.prisonTimeLeft - k)));
    ((G.playerHealth = Math.min(100, G.playerHealth + dt * 22)), (G.playerStamina = 100));
    if (G.keys.has(`KeyW`) || G.keys.has(`KeyS`)) S.sleep = !1;
  }
  G.timeOfDay !== z6pPh[S.ph][3] && G.setTimeOfDay(z6pPh[S.ph][3]);
  S.t <= 0 && z6pPhase(G);
  // the doors roll on their rails
  let want = D.shut ? 0 : 1.95;
  D.m.position.z += F.clamp(want - D.m.position.z, -2.6 * dt, 2.6 * dt);
  let dim = S.ph === 5 ? 0.2 : S.ph === 4 ? 0.7 : 1;
  z6J.U.uDim.value += (dim - z6J.U.uDim.value) * (1 - Math.exp(-3 * dt));
  let o = document.getElementById(`z6pz`);
  if (S.sleep || o) {
    o || ((o = document.createElement(`div`)), (o.id = `z6pz`), (o.style.cssText = `position:fixed;inset:0;z-index:8;pointer-events:none;background:#04060a;opacity:0;transition:opacity .6s;display:flex;align-items:center;justify-content:center;color:#cbd5e1;font:600 20px system-ui,sans-serif`), document.body.appendChild(o));
    ((o.style.opacity = S.sleep ? 0.93 : 0), S.sleep && (o.textContent = `Sleeping · ${z6pClock(S)}`));
  }
}
function z6pSleep(G) {
  let S = G.z6p;
  if (S.ph < 4 && !S.ld?.locked) return (G.sound.playEmptyClick(), G.showBanner(`Too early to sleep · lights out is at 10:00 PM`));
  if (!z6pInCell(G, S.cell)) return;
  S.sleep = !0;
}
function z6pDaysEnd(G) {
  (z6pShut(G, !1), G.z6pdoor && (G.z6pdoor.m.position.z = 1.95), (z6J.U.uDim.value = 1), document.getElementById(`z6pz`)?.remove());
}
