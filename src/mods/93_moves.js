/* 1.0.18 - body movement: feet are placed on the ground and the legs solved to reach them, so steps match speed */
var z6mL1 = 0.43,
  z6mL2 = 0.355,
  z6mHA = 0.105;
function z6mS(e) {
  return (e.z6m ??= { u: Math.random(), m: 0, v: 0, fx: 0, fz: 1, w: 0, ac: 0, run: 0, x: NaN, z: 0, yaw: 0, sd: Math.random() * 50, air: 0, land: 0, gd: 0, hx: 0, hz2: 0, hz: 0, hvx: 0, hvz: 0, hd: 0, pu: 1, pt: 0, pl: !1, pn: 0, off: null, dead: 0, hy: 0 });
}
function z6mSm(a, b, x) {
  x = x <= a ? 0 : x >= b ? 1 : (x - a) / (b - a);
  return x * x * (3 - 2 * x);
}
/* small poses added on top of the damped ones are taken off again next frame, so they never pile up */
function z6mUndo(e) {
  let S = z6mS(e),
    o = S.off;
  if (o) {
    ((e.torsoPivot.rotation.x -= o[0]), (e.torsoPivot.rotation.y -= o[1]), (e.torsoPivot.rotation.z -= o[2]), (e.headGroup.rotation.x -= o[3]), (e.headGroup.rotation.z -= o[4]));
    S.off = null;
  }
  S.dead = 0;
  return S;
}
function z6mLeg(leg, knee, foot, hipY, x, y, f, pitch) {
  let dy = hipY - y,
    D = Math.hypot(f, dy),
    mx = z6mL1 + z6mL2 - 0.004;
  D = D > mx ? mx : D < 0.2 ? 0.2 : D;
  let k = Math.PI - Math.acos((z6mL1 * z6mL1 + z6mL2 * z6mL2 - D * D) / (2 * z6mL1 * z6mL2)),
    t = Math.atan2(f, dy) + Math.acos(Math.min(1, (z6mL1 * z6mL1 + D * D - z6mL2 * z6mL2) / (2 * z6mL1 * D)));
  ((leg.rotation.x = t), (leg.rotation.z = Math.max(-0.5, Math.min(0.5, Math.atan2(x, dy)))), (knee.rotation.x = -k));
  foot && ((foot.rotation.x = Math.max(-0.95, Math.min(0.75, pitch - t + k))), (foot.rotation.z = -leg.rotation.z * 0.8));
}
/* returns the arm-swing phase that belongs to these steps */
function z6gait(G, e, t, breath) {
  let S = z6mS(e),
    n = Math.min(0.1, t.dt || 0.016),
    P = e.root.position,
    yaw = e.root.rotation.y,
    v = 0,
    fx = 0,
    fz = 1;
  if (S.x === S.x && n > 0.0005) {
    let dx = P.x - S.x,
      dz = P.z - S.z,
      d = Math.hypot(dx, dz) / n;
    if (d < 16) {
      v = d;
      if (d > 0.25) {
        let c = Math.cos(yaw),
          s = Math.sin(yaw);
        ((fx = (dx * c - dz * s) / n / d), (fz = (-dx * s - dz * c) / n / d));
      }
    }
    let w = Math.atan2(Math.sin(yaw - S.yaw), Math.cos(yaw - S.yaw)) / n;
    S.w = F.damp(S.w, Math.abs(w) < 14 ? w : 0, 6, n);
  }
  ((S.x = P.x), (S.z = P.z), (S.yaw = yaw));
  // shop previews and cutscenes can ask for walking on the spot
  t.moving && v < 0.15 && (v = t.sprinting ? 5 : 1.4);
  t.moving || (v = Math.min(v, 1));
  let ov = S.v;
  ((S.v = F.damp(S.v, t.moving ? v : 0, 9, n)), (S.ac = F.damp(S.ac, (S.v - ov) / Math.max(n, 0.004), 5, n)));
  S.m = F.damp(S.m, t.moving ? 1 : 0, t.moving ? 10 : 7, n);
  ((S.fx = F.damp(S.fx, t.moving ? fx : 0, 8, n)), (S.fz = F.damp(S.fz, t.moving ? fz : 1, 8, n)));
  v = S.v;
  let m = S.m,
    run = (S.run = z6mSm(2, 5, v)),
    walk = 1 - run,
    cr = t.crouching ? 1 : 0,
    back = S.fz < -0.15,
    // hips turn toward where you are going, chest keeps facing where you look
    hy = m * Math.max(-0.85, Math.min(0.85, back ? Math.atan2(S.fx, -S.fz) : -Math.atan2(S.fx, Math.max(0.05, S.fz))));
  S.hy = F.damp(S.hy, hy, 9, n);
  let ch = Math.cos(S.hy),
    sh = Math.sin(S.hy),
    dx = S.fx * ch + S.fz * sh, // travel direction seen from the turned hips
    df = S.fz * ch - S.fx * sh,
    cyc = (0.62 + 0.5 * v - 0.02 * v * v) * (cr ? 0.8 : 1),
    duty = 0.62 - 0.3 * run,
    a = Math.min(0.52, (Math.max(cyc, 0.7) * duty) / 2) * m * Math.min(1, v / 0.9);
  v > 0.08 && m > 0.04 && (S.u = (S.u + (n * v) / Math.max(cyc, 0.7)) % 1);
  let u = S.u,
    c2 = Math.cos(u * 2 * Math.PI),
    s2 = Math.sin(u * 2 * Math.PI),
    T = G.breatheTime,
    idle = (1 - m) * (1 - cr);
  // standing: weight drifts from one leg to the other
  let sway = Math.sin(T * 0.43 + S.sd) + 0.5 * Math.sin(T * 0.19 + S.sd * 2),
    sw = Math.max(-1, Math.min(1, sway * 1.4)) * idle * (1 - S.gd);
  // hits, landings, air
  S.air = F.damp(S.air, t.air ? 1 : 0, t.air ? 9 : 16, n);
  t.air ? (S.wasAir = !0) : S.wasAir && ((S.wasAir = !1), (S.land = 1));
  S.land *= Math.exp(-6.5 * n);
  S.gd = Math.max(0, S.gd - n * 0.9);
  let gd = Math.min(1, S.gd * 1.6),
    stagger = S.hd;
  S.hd *= Math.exp(-5 * n);
  let bob = m * (walk * -0.02 * Math.cos(u * 4 * Math.PI - 0.25) + run * -0.036 * Math.cos((u - duty / 2) * 4 * Math.PI)),
    H =
      (cr ? 0.7 : 0.888) -
      m * (1 - cr) * (0.034 + 0.03 * run) +
      bob * (cr ? 0.5 : 1) +
      breath * 0.003 * idle -
      Math.abs(sw) * 0.008 -
      0.13 * Math.sin(Math.min(1, S.land) * Math.PI * 0.5) * S.land -
      gd * 0.045 -
      stagger * 0.09,
    lean = Math.max(-0.2, Math.min(0.2, (S.w * v) / 9.8 / 2.4)) * m,
    roll = -0.05 * s2 * m * (walk + 0.4 * run) + sw * -0.045 + lean * 0.55,
    bx = -0.022 * s2 * m * walk + sw * 0.026,
    pel = -(0.13 * walk + 0.2 * run) * c2 * m * (back ? -1 : 1);
  let B = e.bodyGroup;
  ((B.position.y = F.damp(B.position.y, H, 26, n)), (B.position.x = bx), (B.rotation.y = S.hy + pel), (B.rotation.z = roll));
  H = B.position.y;
  for (let i = 0; i < 2; i++) {
    let sd = i ? 1 : -1,
      p = (u + i * 0.5) % 1,
      f,
      h = 0,
      toe = 0; // + = toes up
    if (p < duty) {
      let q = p / duty,
        up = Math.max(0, (q - 0.58) / 0.42);
      f = a * (1 - 2 * q);
      toe = (0.3 * walk + 0.08 * run) * (1 - z6mSm(0, 0.18, q)) - (0.62 * walk + 0.8 * run) * up * Math.sqrt(up);
    } else {
      let q = (p - duty) / (1 - duty),
        k = ((-2 * a) / duty) * (1 - duty) * 0.55,
        q2 = q * q,
        q3 = q2 * q;
      f = -a * (2 * q3 - 3 * q2 + 1) + k * (q3 - 2 * q2 + q) + a * (3 * q2 - 2 * q3) + k * (q3 - q2);
      h = (0.055 * walk + (0.1 + 0.032 * v) * run) * Math.sin(Math.PI * Math.pow(q, 0.72));
      toe = -(0.62 * walk + 0.8 * run) * (1 - z6mSm(0, 0.55, q)) + (0.3 * walk + 0.08 * run) * z6mSm(0.5, 1, q);
    }
    ((toe *= m), (h *= m), back && (toe *= 0.5));
    // up on the ball of the foot (or the heel): the ankle rises with it
    let y = z6mHA + h + (toe < 0 ? 0.125 * Math.sin(-toe) : 0.05 * Math.sin(toe)),
      st = 1 - m,
      fwd = f * df + st * (-sd * (0.025 + 0.13 * gd) + (cr ? -sd * 0.12 : 0)) - stagger * S.hz * 0.1 * sd,
      lat = f * dx * 0.75 + sd * (0.02 * idle + 0.035 * gd * st + 0.03 * cr) - bx - sd * 0.012 * run * m;
    if (S.air > 0.01) {
      let A = S.air;
      ((y = F.lerp(y, H - (i ? 0.74 : 0.52), A)), (fwd = F.lerp(fwd, i ? -0.2 : 0.26, A)), (toe = F.lerp(toe, -0.45, A)));
    }
    // in the turned hips the ground under each hip is a bit nearer or further
    let hip = H + sd * 0.1 * Math.sin(roll);
    z6mLeg(i ? e.rightLeg : e.leftLeg, i ? e.rightKnee : e.leftKnee, e.z6ft && e.z6ft[i], hip, lat - Math.sin(roll) * 0.6, y, fwd, toe);
  }
  // chest: undo the hip turn, swing against the pelvis, lean into speed and turns
  let armed = t.mode === `armed` || t.mode === `reloading`,
    tw = (armed ? 0.05 : 0.13 * walk + 0.24 * run) * c2 * m,
    tx =
      (cr ? -0.16 : t.rainHunch ? -0.09 : 0) -
      m * (armed ? 0.5 : 1) * (0.02 + 0.021 * v + run * 0.1) * S.fz -
      Math.max(-0.1, Math.min(0.12, S.ac * 0.009)) +
      m * run * 0.03 * Math.cos((u - duty / 2) * 4 * Math.PI) +
      (t.recoilKick ? t.recoilKick * 0.25 : 0) +
      breath * 0.014 -
      S.land * 0.2 -
      gd * 0.1,
    talk = t.mode === `talking` && !t.moving ? Math.sin(T * 2.1 + (t.breatheOffset ?? 0)) * 0.11 : 0,
    X = e.torsoPivot.rotation;
  ((X.x = F.damp(X.x, tx, 14, n)), (X.y = -(S.hy + pel) + tw + talk), (X.z = -roll * 0.85 + lean * 0.5));
  S.lk = -(tw + talk) * 0.8;
  return u * 2 * Math.PI + Math.PI / 2;
}
/* arms down and swinging */
function z6mArms(e, t, n) {
  let S = z6mS(e),
    m = S.m,
    run = S.run,
    c = Math.cos(S.u * 2 * Math.PI - 0.25) * m,
    amp = (0.36 * Math.min(1, S.v / 1.4) + 0.3 * run) * (S.fz < -0.15 ? 0.6 : 1),
    base = -0.02 + 0.1 * run * m,
    D = F.damp,
    el = 0.17 + m * (0.12 + 1.2 * run) + S.air * 0.6;
  let l = base - c * amp + S.air * 0.5,
    r = base + c * amp - S.air * 0.2;
  ((e.leftArm.rotation.x = D(e.leftArm.rotation.x, l, 16, n)), (e.rightArm.rotation.x = D(e.rightArm.rotation.x, r, 16, n)));
  e.leftArm.rotation.z = D(e.leftArm.rotation.z, 0.02 - 0.05 * run * m - S.air * 0.4, 12, n);
  ((e.leftElbow.rotation.x = D(e.leftElbow.rotation.x, el + Math.max(-0.12, -c * amp * 0.55), 16, n)),
    (e.rightElbow.rotation.x = D(e.rightElbow.rotation.x, el + Math.max(-0.12, c * amp * 0.55), 16, n)));
}
/* got hit: dx,dz = the way the blow travels in the world */
function z6mHit(rig, dx, dz, pow, zone) {
  if (!rig) return;
  let S = z6mS(rig),
    l = Math.hypot(dx, dz) || 1,
    y = rig.root.rotation.y,
    c = Math.cos(y),
    s = Math.sin(y);
  ((dx /= l), (dz /= l));
  let r = dx * c - dz * s,
    f = -dx * s - dz * c;
  ((S.hvx += r * pow * 7), (S.hvz -= f * pow * 7), (S.hz = f < 0 ? 1 : -1), (S.hzone = zone));
  S.hd = Math.min(1, S.hd + pow * (zone === `leftLeg` || zone === `rightLeg` ? 1.1 : 0.45));
  S.htw = zone === `leftArm` ? 0.5 : zone === `rightArm` ? -0.5 : r * 0.35;
}
function z6mAfter(e, t) {
  let S = z6mS(e),
    n = Math.min(0.05, t.dt || 0.016);
  // a loose spring: snaps back with the blow, then settles
  ((S.hvx += (-150 * S.hx - 15 * S.hvx) * n), (S.hvz += (-150 * S.hz2 - 15 * S.hvz) * n));
  ((S.hx += S.hvx * n), (S.hz2 = (S.hz2 || 0) + S.hvz * n));
  let q = Math.hypot(S.hx, S.hz2);
  if (q < 0.002 && S.hd < 0.01) return;
  let hd = S.hzone === `head` ? 1.7 : 0.8,
    o = [S.hz2 * 0.9, (S.htw || 0) * q * 1.6, -S.hx * 0.9, S.hz2 * hd, -S.hx * hd];
  ((e.torsoPivot.rotation.x += o[0]), (e.torsoPivot.rotation.y += o[1]), (e.torsoPivot.rotation.z += o[2]), (e.headGroup.rotation.x += o[3]), (e.headGroup.rotation.z += o[4]));
  S.off = o;
}
/* temporary pose on top, removed by z6mUndo */
function z6mAdd(e, S, tx, tz, hx) {
  let o = (S.off ??= [0, 0, 0, 0, 0]);
  ((o[0] += tx), (o[2] += tz), (o[3] += hx), (e.torsoPivot.rotation.x += tx), (e.torsoPivot.rotation.z += tz), (e.headGroup.rotation.x += hx));
}
/* fists: call each frame after the body is posed. timer = time left on the swing (0.24 at the start) */
function z6fight(e, timer, left, dt, shank, guard) {
  let S = z6mS(e);
  timer > S.pt + 0.05 && ((S.pu = 0), (S.pl = shank ? !1 : !!left), S.pn++);
  S.pt = timer;
  (timer > 0 || guard) && (S.gd = Math.max(S.gd, 1.1));
  S.pu < 1 && (S.pu = Math.min(1, S.pu + dt / 0.4));
  let g = Math.min(1, S.gd * 1.6);
  if (g < 0.02) return;
  let q = S.pu,
    load = z6mSm(0, 0.1, q) * (1 - z6mSm(0.1, 0.24, q)),
    hit = z6mSm(0.1, 0.27, q) * (1 - z6mSm(0.42, 0.95, q)),
    hook = !shank && S.pn % 3 === 0,
    sd = S.pl ? -1 : 1,
    A = S.pl ? e.leftArm : e.rightArm,
    E = S.pl ? e.leftElbow : e.rightElbow,
    O = S.pl ? e.rightArm : e.leftArm,
    OE = S.pl ? e.rightElbow : e.leftElbow,
    bob = Math.sin(S.u * 6.28 + S.sd + performance.now() * 0.006) * 0.04,
    set = (j, x, y, z) => ((j.rotation.x += (x - j.rotation.x) * g), (j.rotation.y += (y - j.rotation.y) * g), (j.rotation.z += (z - j.rotation.z) * g));
  // guard: elbows in, fists by the chin
  let ax = 0.78 + bob - load * 0.3,
    ex = 1.95 + load * 0.15,
    az = -sd * 0.12,
    ay = 0;
  hook ? ((ax += hit * 0.75), (ex -= hit * 0.75), (az += sd * hit * 0.75), (ay = sd * hit * 0.75)) : ((ax += hit * (shank ? 0.45 : 0.8)), (ex -= hit * 1.85));
  (set(A, ax, ay, az), set(O, 0.8 - bob + hit * 0.12, 0, sd * 0.12));
  ((E.rotation.x += (ex - E.rotation.x) * g), (OE.rotation.x += (2.0 - OE.rotation.x) * g));
  let tw = sd * (hit * (hook ? 0.85 : 0.6) - load * 0.4);
  ((e.torsoPivot.rotation.y += tw * 0.75), (e.bodyGroup.rotation.y += tw * 0.35), z6mAdd(e, S, -hit * 0.12 * g, 0, -0.08 * g));
  e.headGroup.rotation.y -= tw * 0.2;
  e.applyHandPose?.(`fist`);
}
/* going down: knees give, the body drops, then it settles on the ground, loose. x,y,z = where they stood */
function z6mFall(e, dt, x, y, z, yaw, pitch) {
  let S = z6mS(e);
  if (!S.dead) {
    ((S.dead = 1e-4), (S.off = null), (S.r = [Math.random(), Math.random(), Math.random(), Math.random()]), (S.h0 = e.bodyGroup.position.y));
    e.contactShadow && (e.contactShadow.visible = !1);
    S.j0 = [e.torsoPivot, e.headGroup, e.leftArm, e.rightArm, e.leftElbow, e.rightElbow].map((j) => [j.rotation.x, j.rotation.y, j.rotation.z]);
    S.hy0 = e.bodyGroup.rotation.y;
  }
  S.dead += dt;
  let q = S.dead,
    [a, b, c, d] = S.r,
    face = pitch < 0, // falls on their face
    sg = a < 0.5 ? -1 : 1,
    buck = z6mSm(0, 0.3, q),
    k = Math.max(0, Math.min(1, (q - 0.13) / 0.5)),
    tip = k * k * (1.6 - 0.6 * k),
    set = z6mSm(0.55, 1.15, q),
    bump = q > 0.63 ? Math.sin(Math.min(1, (q - 0.63) / 0.26) * Math.PI) * 0.05 : 0,
    th = (face ? -1 : 1) * (tip * Math.PI * 0.5 - bump),
    mid = buck * (1 - set);
  // hips sink over the feet first, then the legs slide out as the body lands
  let H = F.lerp(S.h0, 0.89 - 0.36 * mid, Math.max(buck, set)),
    slide = tip * 0.42 * (face ? 1 : -1),
    fx = -Math.sin(yaw),
    fz = -Math.cos(yaw);
  e.root.rotation.set(th, yaw + sg * 0.35 * tip * b, 0, `YXZ`);
  e.root.position.set(x + fx * -slide, y + 0.13 * tip + bump * 0.3, z + fz * -slide);
  let B = e.bodyGroup;
  (B.position.set(0, H, 0), (B.rotation.x = 0), (B.rotation.y = F.lerp(S.hy0, sg * 0.18 * c, tip)), (B.rotation.z = sg * 0.1 * tip * d));
  let e1 = 0.3 + 0.5 * b,
    e2 = 0.1 + 0.25 * c,
    lt = face ? 0.06 : 0.34 * b,
    lk = face ? 0.12 : 0.62 * b + 0.12,
    ph = 0.95 * mid;
  // each leg folds its own amount
  ((e.leftLeg.rotation.x = F.lerp(ph * 0.9, lt, set)), (e.rightLeg.rotation.x = F.lerp(ph * 0.55, face ? 0.02 : 0.08, set)));
  ((e.leftKnee.rotation.x = -F.lerp(ph * 1.9, lk, set)), (e.rightKnee.rotation.x = -F.lerp(ph * 1.5, face ? 0.3 * d : 0.14, set)));
  ((e.leftLeg.rotation.z = -(0.08 + 0.16 * a) * tip), (e.rightLeg.rotation.z = (0.08 + 0.18 * c) * tip));
  e.z6ft && ((e.z6ft[0].rotation.x = e.z6ft[1].rotation.x = -0.55 * tip), (e.z6ft[0].rotation.z = -0.25 * tip), (e.z6ft[1].rotation.z = 0.25 * tip));
  let J = S.j0,
    w = Math.min(1, q / 0.22),
    fling = Math.sin(Math.min(1, q / 0.75) * Math.PI),
    P = (j, i, X, Y, Z) => j.rotation.set(F.lerp(J[i][0], X, w), F.lerp(J[i][1], Y, w), F.lerp(J[i][2], Z, w));
  P(e.torsoPivot, 0, face ? -0.32 * mid : 0.2 * fling - 0.3 * mid, sg * 0.12 * tip, sg * 0.1 * tip);
  P(e.headGroup, 1, face ? 0.25 * tip - 0.3 * mid : -0.4 * mid + 0.05, sg * (0.25 + 0.65 * b) * tip, sg * 0.12 * tip);
  P(e.leftArm, 2, (face ? 1.5 * a : 0.1) * set + fling * 0.75, 0, -(0.25 + e1) * tip - 0.35 * fling);
  P(e.rightArm, 3, (face ? 1.7 * d : 0.12) * set + fling * 0.55, 0, (0.2 + e2 * 2.4) * tip + 0.35 * fling);
  P(e.leftElbow, 4, 0.25 + 0.7 * fling + 0.5 * c * set, 0, 0);
  P(e.rightElbow, 5, 0.2 + 0.6 * fling + 0.7 * a * set, 0, 0);
}
