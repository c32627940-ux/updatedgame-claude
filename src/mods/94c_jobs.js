/* 1.0.20 - side jobs told with real scenes. They run on the story's step engine (scenes, tails, chases, holds, choices),
   and friends in the same gang can ride along online: see 94d_coop.js. */
var z6jr = null; // gang on the other side of the job that is running
var z6jobCast = {
  clerk: [`Miss Pat`, `civilian`, 34],
  clerk2: [`Mr. Ruiz`, `civilian`, 3],
  plug: [`Lonnie`, `civilian`, 6],
  tee: [`Tee`, `civilian`, 14],
  nico: [`Nico`, `civilian`, 21],
  rash: [`Rashad`, `civilian`, 27],
  flex: [`Goldie`, null, 81, `arp`],
  cap: [`Big Stretch`, null, 76, `draco`],
  g1: [null, null, 73, `glock_switch`],
  g2: [null, null, 74, `draco`],
};
function z6castFor(id, gang) {
  let q = z6jobCast[id];
  if (!q) return null;
  let f = q[1] ?? z6jr ?? Qd(gang).primaryRival;
  return { name: q[0] ?? `${gd[f].shortName} shooter`, faction: f, seed: q[2], weapon: q[3] ?? `glock_switch` };
}
/* everything the story engine does, side jobs do too */
function z6sc(def) {
  return def.category === `story` || !!z6jobs[def.id];
}
function z6jobCtx(st, seed) {
  let e = st.e,
    g = e.playerGang,
    s = seed >>> 0 || 1,
    rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0), s / 4294967296),
    pick = (a) => a[Math.floor(rnd() * a.length)],
    c = st.ctx();
  z6jr = pick(hd.filter((q) => q !== g));
  let rg = z6jr;
  let shop = (id) => {
    let q = e.map.stores.find((a) => a.id === id),
      r = z6i.rooms.find((a) => a.id === id);
    return { name: q.name, at: { x: q.x, z: q.z }, yaw: r?.yaw ?? 0, curb: st.curb(q.x, q.z) };
  };
  let hx = pick([44, 100, 114, -44, -100, -114]),
    hz = pick([1, -1]);
  return {
    ...c,
    rnd,
    pick,
    rg,
    r: gd[rg].shortName,
    rblock: gd[rg].blockName,
    v: (k) => uf(k, g, rg),
    shop,
    // front yard of one of the brick houses, door on the far side of the porch
    house: { x: hx, z: hz * 73.2, yaw: hz > 0 ? Math.PI : 0, back: { x: hx + (Math.abs(hx) === 114 ? 7 : -7) * Math.sign(hx), z: hz * 84 } },
    spot: (k) => st.place(k),
    rival: st.clearSpot(gd[rg].spawnCenter.x + (rnd() - 0.5) * 20, gd[rg].spawnCenter.z + (rnd() - 0.5) * 20, 1.6),
  };
}
var z6js = (id, at, cast, beats, o = {}) => {
  // a handshake or a handover needs arm's reach: whoever does it with you steps in first (not across a counter)
  beats.forEach((b, i) => {
    if (!/dap|give|cash/.test(b.act?.you)) return;
    for (let k in b.act) {
      if (k === `you` || /^clerk/.test(k) || !/dap|give|cash/.test(b.act[k])) continue;
      i ? (beats[i - 1].move = { ...beats[i - 1].move, [k]: [0.08, 1.3] }) : (cast[k].at = [0.08, 1.3]);
    }
  });
  return { t: `scene`, scene: { id, at, cast, beats, ...o } };
};
/* the usual ending: back on the block, money counted out */
var z6pay = (c, id, beats, who = `og`) => [
  { t: `goto`, at: `hq`, car: `charger`, label: `Take it back to ${c.block}` },
  z6js(id, `hq`, { you: { at: [0, 0], face: who }, [who]: { at: [0.2, 2], face: `you`, pose: `idle` } }, beats),
];
var z6jobs = {
  driveby_spin_block: {
    done: `Their corner is empty and the driver didn't get far.`,
    steps: (c) => [
      z6js(
        `spin1`,
        `here`,
        { you: { at: [0, 0], face: `right` }, right: { at: [0.3, 2.3], face: `you`, pose: `idle` }, heavy: { at: [-1.8, 2], face: `right`, pose: `armed` }, wheel: { at: [2, 2.6], face: `you`, pose: `chill` } },
        [
          ly(`right`, c.v(`jobSpin`), { pose: { right: `talk` }, act: { right: `dap`, you: `dap` }, sfx: `dap`, shot: { k: `two`, a: `you`, b: `right` } }),
          ly(`wheel`, `I rode past there twice already. They got a car runnin' at the curb, too. Somebody plannin' on leavin'.`, { pose: { wheel: `talk` }, act: { wheel: `thumb` }, shot: { k: `track`, on: `wheel` } }),
          ly(`you`, `Then nobody leave.`, { pose: { you: `talk` }, shot: { k: `push`, on: `you` } }),
          ly(`heavy`, c.v(`jobSpinGo`), { pose: { heavy: `talk` }, act: { right: `nod` }, shot: { k: `low`, on: `heavy` } }),
        ],
        { car: { style: `charger`, at: [-3.4, 5.4], yaw: 0.7 } },
      ),
      { t: `crew`, who: [`right`, `heavy`, `wheel`] },
      {
        t: `goto`,
        at: c.rival,
        r: 34,
        car: `charger`,
        label: `Ride out to ${c.rblock}`,
        hint: `Your crew shoots from the car · [F] hop out on foot`,
        lines: [
          [`heavy`, `Windows down when we turn this corner.`],
          [`wheel`, `Don't nobody shoot my damn dashboard again, I'm so serious.`],
        ],
      },
      { t: `kill`, label: `Clear the ${c.r} corner`, hint: `LMB shoot from the car · [F] hop out`, squads: [{ side: c.rg, at: c.rival, n: 3, weapon: `glock_switch`, hp: 90, spread: 9 }], lines: [[`right`, `There they go! Light it up!`]] },
      z6js(
        `spin2`,
        c.rival,
        { you: { at: [0, 0], face: `wheel` }, wheel: { at: [0.4, 1.9], face: `you`, pose: `idle` }, heavy: { at: [-1.8, 1.1], face: `wheel`, pose: `armed` } },
        [
          ly(`wheel`, `Hold up. The one with the car. He gone!`, { pose: { wheel: `talk` }, act: { wheel: `point` }, sfx: `peel`, shot: { k: `whip`, from: `you`, to: `wheel` } }),
          ly(`you`, `Get in. He don't make it home.`, { pose: { you: `talk` }, shot: { k: `low`, on: `you`, dutch: 0.05 } }),
        ],
      ),
      { t: `chase`, from: c.rival, style: `charger`, hp: 420, who: `${c.r} driver`, label: `Stop the driver`, lines: [[`wheel`, `Stay on his bumper! Ram him if you gotta!`]] },
      { t: `lose`, heat: 44, label: `Lose the police`, lines: [[`right`, `Whole city heard that. Get us off the main road.`]] },
      ...z6pay(c, `spin3`, [
        ly(`og`, `I heard it from my porch. You know what I ain't hear? Them shootin' back.`, { pose: { og: `talk` }, shot: { k: `two`, a: `you`, b: `og` } }),
        ly(`og`, `Here. Eat good tonight, and stay off that side of town a couple days.`, { act: { og: `cash`, you: `give` }, sfx: `cash`, shot: { k: `close`, on: `og` } }),
        ly(`you`, `A couple days. Bet.`, { pose: { you: `talk` }, act: { you: `nod` } }),
      ]),
    ],
  },
  driveby_four_deep: {
    done: `Big Stretch won't be holding any more meetings.`,
    steps: (c) => {
      let end = c.spot(c.pick([`railyard`, `overlook`, `park`]));
      return [
        z6js(
          `deep1`,
          `here`,
          { you: { at: [0, 0], face: `heavy` }, heavy: { at: [-0.4, 2.2], face: `you`, pose: `idle` }, right: { at: [1.7, 1.8], face: `heavy`, pose: `armed` }, wheel: { at: [-2.3, 2.9], face: `you`, pose: `phone` } },
          [
            ly(`right`, c.v(`jobSpinDeep`), { pose: { right: `talk` }, shot: { k: `crane` } }),
            ly(`heavy`, `They captain call hisself Big Stretch. He don't sit on no corner. He move, and he only talk face to face.`, { pose: { heavy: `talk` }, act: { heavy: `lean` } }),
            ly(`wheel`, `But his driver dumb. Same truck, same time, every day. We follow the truck, the truck take us to Stretch.`, { pose: { wheel: `talk` }, act: { wheel: `point` }, shot: { k: `push`, on: `wheel` } }),
            ly(`you`, `Hang back till he park. Then we introduce ourselves.`, { pose: { you: `talk` }, shot: { k: `low`, on: `you` } }),
          ],
          { car: { style: `suv`, at: [3.2, 5.6], yaw: -0.6 } },
        ),
        { t: `crew`, who: [`right`, `heavy`, `wheel`] },
        { t: `tail`, from: c.rival, to: end, dist: 420, style: `suv`, label: `Follow the truck to Big Stretch`, lines: [[`wheel`, `Not too close. Let a car get in front of us.`], [`heavy`, `He goin' the long way. He nervous.`]] },
        z6js(
          `deep2`,
          end,
          { cap: { at: [0, 0], face: `g1`, pose: `talk` }, g1: { at: [0.4, 2.1], face: `cap`, pose: `armed` }, g2: { at: [-1.9, 1.5], face: `cap`, pose: `armed` } },
          [
            ly(`cap`, `Who was that behind you?`, { shot: { k: `track`, on: `cap` } }),
            ly(`g1`, `Wasn't nobody behind me, Stretch. I looked. I looked like two times.`, { pose: { g1: `talk` }, act: { g1: `shrug` } }),
            ly(`cap`, `Two times. In thirty minutes.`, { shot: { k: `low`, on: `cap`, dutch: -0.05 }, act: { cap: `shake` } }),
          ],
        ),
        {
          t: `kill`,
          label: `Take out Big Stretch and his shooters`,
          hint: `He's wearing a vest · use the car for cover`,
          squads: [
            { side: c.rg, at: end, n: 1, weapon: `draco`, hp: 280, spread: 3, boss: `Big Stretch`, seed: 76 },
            { side: c.rg, at: end, n: 4, weapon: `glock_switch`, hp: 100, spread: 12 },
          ],
          lines: [[`heavy`, `That's him! Big dude with the Drac!`]],
        },
        { t: `lose`, heat: 58, label: `Lose the police`, lines: [[`wheel`, `Helicopter gon' be next. Move, move!`]] },
        ...z6pay(
          c,
          `deep3`,
          [
            ly(`right`, `You seen his face when the truck pulled up and it was us right behind it?`, { pose: { right: `talk` }, act: { right: `lean` }, shot: { k: `two`, a: `you`, b: `right` } }),
            ly(`you`, `He looked three times that time.`, { pose: { you: `talk` }, act: { you: `shrug` } }),
            ly(`right`, `That's cold, bruh. Here, OG said this yours.`, { act: { right: `cash`, you: `give` }, sfx: `cash` }),
          ],
          `right`,
        ),
      ];
    },
  },
  robbery_store: {
    done: `In and out. The bag was heavier than it looked.`,
    steps: (c) => {
      let s = c.shop(c.pick([`eastside_mart`, `bankhead_liquor`, `atl_wings`])),
        k = s.name === `ATL Wings & Cutz` ? `clerk` : c.pick([`clerk`, `clerk2`]),
        cast = { [k]: { at: [0, 2.5], face: `you`, pose: `idle` } };
      return [
        z6js(
          `store1`,
          `here`,
          { you: { at: [0, 0], face: `right` }, right: { at: [0.3, 1.9], face: `you`, pose: `idle` } },
          [
            ly(`right`, c.v(`jobStore`), { pose: { right: `talk` }, act: { right: `dap`, you: `dap` }, sfx: `dap`, shot: { k: `two`, a: `you`, b: `right` } }),
            ly(`right`, `It's ${s.name}. One register up front, and a safe in the back they think don't nobody know about.`, { act: { right: `thumb` }, shot: { k: `push`, on: `right` } }),
            ly(`you`, c.v(`jobStoreMe`), { pose: { you: `talk` }, shot: { k: `low`, on: `you` } }),
          ],
        ),
        { t: `crew`, who: [`right`] },
        { t: `goto`, at: s.curb, r: 12, car: `charger`, label: `Drive to ${s.name}`, hint: `[H] ski mask keeps your heat down`, lines: [[`right`, `Park facin' out. I ain't runnin' round no car.`]] },
        { t: `act`, id: `storeA`, at: s.at, yaw: s.yaw, cast, label: `Walk up to the counter`, action: `Stick up the clerk`, hint: `The front door is open` },
        z6js(
          `store2`,
          s.at,
          { you: { at: [0, 0], face: k, pose: `armed` }, right: { at: [-1.7, -1.2], face: `you`, pose: `armed` }, [k]: { at: [0, 2.5], face: `you`, pose: `idle` } },
          [
            ly(k, `Be right with you, baby. Chips two for three to...`, { pose: { [k]: `talk` }, shot: { k: `ots`, on: k, over: `you` } }),
            ly(`you`, c.v(`robRegister`), { pose: { [k]: `handsup` }, act: { [k]: `recoil` }, shot: { k: `low`, on: `you`, dutch: 0.06 } }),
            ly(k, `Okay! Okay! The register, take it! I got grandkids, please!`, { shot: { k: `close`, on: k } }),
            ly(`right`, `Ask about the safe, bruh. Or don't. But decide, I hear sirens already.`, { sfx: `siren`, shot: { k: `track`, on: `right` } }),
          ],
          {
            yaw: s.yaw,
            choice: {
              flag: `job_store`,
              prompt: `What do you go for?`,
              options: [
                { value: `reg`, label: `Just the register`, hint: `Quick. Less money, and the police are slower.` },
                { value: `safe`, label: `The safe too`, hint: `Takes longer and security shows up. Bigger bag.` },
              ],
            },
          },
        ),
        {
          t: `branch`,
          flag: `job_store`,
          when: {
            reg: [
              { t: `act`, id: `storeB`, at: s.at, yaw: s.yaw, cast: { [k]: { at: [0, 2.5], face: `you`, pose: `handsup` } }, label: `Empty the register`, action: `Grab the cash`, hold: 3 },
              { t: `cash`, amount: 60 },
              { t: `lose`, heat: 30, label: `Get gone`, lines: [[`right`, `Go, go! Out the front!`]] },
            ],
            safe: [
              { t: `act`, id: `storeC`, at: s.at, yaw: s.yaw, cast: { [k]: { at: [0, 2.5], face: `you`, pose: `handsup` } }, label: `Make them open the safe`, action: `Work the safe`, hold: 9, ambush: [{ side: c.rg, at: s.curb, n: 2, weapon: `glock_switch`, hp: 90, spread: 7 }], lines: [[`right`, `Somebody outside! That's they security!`]] },
              { t: `cash`, amount: 170 },
              { t: `lose`, heat: 52, label: `Shake the police`, lines: [[`right`, `That bag draggin' on the ground, bruh. Come on!`]] },
            ],
          },
        },
        { t: `goto`, at: `park`, car: `charger`, label: `Split the money at the park` },
        z6js(
          `store3`,
          `park`,
          { you: { at: [0, 0], face: `right` }, right: { at: [0.2, 1.8], face: `you`, pose: `idle` } },
          [
            ly(`right`, `Grandkids. They always got grandkids.`, { pose: { right: `talk` }, act: { right: `shake` }, shot: { k: `two`, a: `you`, b: `right` } }),
            ly(`you`, `Maybe that one really do.`, { pose: { you: `talk` }, shot: { k: `close`, on: `you` } }),
            ly(`right`, `Then they gon' have a story at Thanksgivin'. Here, half. Count it, I ain't offended.`, { act: { right: `cash`, you: `give` }, sfx: `cash` }),
          ],
        ),
      ];
    },
  },
  robbery_house: {
    done: `Three bags, one door, nobody left to say who.`,
    steps: (c) => {
      let h = c.house,
        at = { x: h.x, z: h.z };
      return [
        z6js(
          `house1`,
          `here`,
          { you: { at: [0, 0], face: `right` }, right: { at: [0.3, 2], face: `you`, pose: `idle` }, heavy: { at: [-1.8, 1.5], face: `right`, pose: `chill` } },
          [
            ly(`right`, c.v(`jobHouse`), { pose: { right: `talk` }, shot: { k: `two`, a: `you`, b: `right` } }),
            ly(`heavy`, `Look at it first. Last time somebody "had the drop" on a house, it was a daycare.`, { pose: { heavy: `talk` }, act: { heavy: `point` }, shot: { k: `track`, on: `heavy` } }),
            ly(`right`, `That was one time!`, { act: { right: `shrug` }, shot: { k: `close`, on: `right` } }),
            ly(`you`, c.v(`jobHouseMe`), { pose: { you: `talk` }, shot: { k: `low`, on: `you` } }),
          ],
        ),
        { t: `crew`, who: [`right`, `heavy`] },
        { t: `goto`, at, r: 40, car: `charger`, label: `Drive to the brick house` },
        { t: `photo`, id: `houseP`, at, yaw: h.yaw, shots: 2, cast: { g1: { at: [-1.2, 1], face: `g2`, pose: `armed` }, g2: { at: [0.9, 1.4], face: `g1`, pose: `chill` } }, label: `Scope the guards from across the street`, lines: [[`heavy`, `Stay low. If they see you lookin', it's over.`]] },
        z6js(
          `house2`,
          at,
          { you: { at: [0, 0], face: `right`, pose: `armed` }, right: { at: [0.9, 1.9], face: `you`, pose: `armed` }, heavy: { at: [-1.6, 0.8], face: `right`, pose: `armed` } },
          [
            ly(`right`, `Two outside, so it's four inside. On three. One...`, { pose: { right: `talk` }, shot: { k: `crane` } }),
            ly(`heavy`, `Three!`, { pose: { heavy: `talk` }, act: { right: `recoil` }, sfx: `door`, shot: { k: `low`, on: `heavy`, dutch: 0.07 } }),
            ly(`right`, c.v(`jobDoor`), { sfx: `gunshots`, shot: { k: `track`, on: `right` } }),
          ],
          { yaw: h.yaw },
        ),
        {
          t: `kill`,
          label: `Clear the house guards`,
          squads: [
            { side: c.rg, at, n: 3, weapon: `glock_switch`, hp: 95, spread: 9 },
            { side: c.rg, at: h.back, n: 1, weapon: `shotgun`, hp: 110, spread: 4 },
          ],
        },
        { t: `act`, at, label: `Bag the cash in the front room`, action: `Fill the first bag`, hold: 5, lines: [[`right`, `Couch cushions! They always in the couch!`]] },
        { t: `cash`, amount: 80 },
        { t: `act`, at: h.back, label: `Dig up the stash by the side of the house`, action: `Fill the second bag`, hold: 6, ambush: [{ side: c.rg, at, n: 3, weapon: `draco`, hp: 95, spread: 12 }], lines: [[`heavy`, `More of 'em pullin' up out front! Keep diggin', I got you!`]] },
        { t: `cash`, amount: 110 },
        { t: `lose`, heat: 46, label: `Get clear of the block` },
        ...z6pay(c, `house3`, [
          ly(`og`, `And it wasn't no daycare?`, { pose: { og: `talk` }, shot: { k: `ots`, on: `og`, over: `you` } }),
          ly(`you`, `No sir. Not this time.`, { pose: { you: `talk` }, act: { you: `shake` } }),
          ly(`og`, `Progress. Take your cut, and tell that boy to learn how to count to three.`, { act: { og: `cash`, you: `give` }, sfx: `cash`, shot: { k: `close`, on: `og` } }),
        ]),
      ];
    },
  },
  robbery_opps: {
    done: `Goldie's chain is on somebody else's neck now.`,
    steps: (c) => [
      z6js(
        `chain1`,
        `here`,
        { you: { at: [0, 0], face: `heavy` }, heavy: { at: [0.2, 2], face: `you`, pose: `idle` }, right: { at: [-1.7, 1.7], face: `you`, pose: `phone` } },
        [
          ly(`heavy`, c.v(`jobChain`), { pose: { heavy: `talk` }, shot: { k: `two`, a: `you`, b: `heavy` } }),
          ly(`right`, `He live right now, look. "Can't nobody touch me." Sixty-two people watchin'.`, { pose: { right: `talk` }, act: { right: `give` }, shot: { k: `close`, on: `right` } }),
          ly(`you`, `Make it sixty-three.`, { pose: { you: `talk` }, shot: { k: `push`, on: `you` } }),
        ],
      ),
      { t: `crew`, who: [`heavy`] },
      { t: `goto`, at: c.rival, r: 15, car: `charger`, id: `chainG`, cast: { flex: { at: [0, 1.8], face: `g1`, pose: `taunt` }, g1: { at: [1.8, 2.3], face: `flex`, pose: `armed` } }, label: `Find Goldie in ${c.rblock}`, hint: `Walk up on him · don't shoot yet`, lines: [[`heavy`, `That's a lot of diamonds for a dude with one bodyguard.`]] },
      z6js(
        `chain2`,
        c.rival,
        { you: { at: [0, 0], face: `flex`, pose: `armed` }, heavy: { at: [-1.7, -0.5], face: `flex`, pose: `armed` }, flex: { at: [0, 2.3], face: `you`, pose: `taunt` }, g1: { at: [1.9, 2.9], face: `you`, pose: `armed` } },
        [
          ly(`flex`, `Ayy, chat, look who pulled up! ${c.set}! They sent they lil' cousins!`, { shot: { k: `track`, on: `flex` } }),
          ly(`you`, `Say hey to the people, Goldie. Then take the chain off.`, { pose: { you: `armed`, flex: `idle` }, shot: { k: `low`, on: `you`, dutch: 0.05 } }),
          ly(`flex`, `Bruh. Bruh. This rented.`, { pose: { flex: `handsup` }, act: { flex: `recoil` }, shot: { k: `close`, on: `flex` } }),
        ],
        {
          choice: {
            flag: `job_chain`,
            prompt: `What happens to Goldie?`,
            options: [
              { value: `take`, label: `Take the chain, let him walk`, hint: `Nobody dies on camera. His people will still come looking.` },
              { value: `drop`, label: `Drop him`, hint: `Bigger name for you, and a bigger fight right now.` },
            ],
          },
        },
      ),
      {
        t: `branch`,
        flag: `job_chain`,
        when: {
          take: [
            z6js(
              `chain3`,
              c.rival,
              { you: { at: [0, 0], face: `flex` }, flex: { at: [0, 1.7], face: `you`, pose: `idle` }, g1: { at: [1.9, 2.9], face: `flex`, pose: `handsup` } },
              [
                ly(`flex`, `Chat, he takin' it. He takin' it, chat. Somebody clip this.`, { pose: { flex: `talk` }, act: { flex: `give`, you: `give` }, shot: { k: `two`, a: `you`, b: `flex` } }),
                ly(`you`, c.v(`gotChain`), { pose: { you: `talk` }, shot: { k: `push`, on: `you` } }),
              ],
            ),
            { t: `kill`, label: `Goldie's people saw the stream. Fight your way out`, squads: [{ side: c.rg, at: c.rival, n: 3, weapon: `glock_switch`, hp: 90, spread: 18 }] },
            { t: `lose`, heat: 26, label: `Get off the block` },
          ],
          drop: [
            {
              t: `kill`,
              label: `Drop Goldie and his crew`,
              squads: [
                { side: c.rg, at: c.rival, n: 1, weapon: `arp`, hp: 230, spread: 3, boss: `Goldie`, seed: 81 },
                { side: c.rg, at: c.rival, n: 3, weapon: `draco`, hp: 100, spread: 13 },
              ],
            },
            { t: `act`, at: c.rival, label: `Snatch the chain`, action: `Take the chain`, hold: 2 },
            { t: `cash`, amount: 90 },
            { t: `lose`, heat: 50, label: `Lose the police` },
          ],
        },
      },
      ...z6pay(
        c,
        `chain4`,
        [
          ly(`heavy`, `Let me see it. Aw, man. It's turnin' green already.`, { pose: { heavy: `talk` }, act: { you: `give`, heavy: `give` }, shot: { k: `two`, a: `you`, b: `heavy` } }),
          ly(`you`, `He told us it was rented.`, { pose: { you: `talk` }, act: { you: `shrug` } }),
          ly(`heavy`, `The jeweler still want it back. He payin'. So we got paid for bringin' a man his own chain.`, { act: { heavy: `cash` }, sfx: `cash`, shot: { k: `push`, on: `heavy` } }),
        ],
        `heavy`,
      ),
    ],
  },
  robbery_turf: {
    done: `Their whole bankroll sleeps at your house tonight.`,
    steps: (c) => {
      let hq = c.spot(`hq_` + c.rg);
      return [
        z6js(
          `vault1`,
          `here`,
          { you: { at: [0, 0], face: `right` }, right: { at: [0.3, 2.1], face: `you`, pose: `idle` }, heavy: { at: [-1.9, 1.9], face: `you`, pose: `armed` }, wheel: { at: [2.1, 2.4], face: `right`, pose: `idle` } },
          [
            ly(`right`, c.v(`jobVault`), { pose: { right: `talk` }, shot: { k: `crane` } }),
            ly(`wheel`, `And it's a safe. A real one. We ain't openin' it on the sidewalk, so y'all hold the door till it pop.`, { pose: { wheel: `talk` }, act: { wheel: `lean` } }),
            ly(`heavy`, `How long?`, { pose: { heavy: `talk` } }),
            ly(`wheel`, `Long enough for everybody they know to show up.`, { shot: { k: `push`, on: `wheel` }, act: { wheel: `shrug` } }),
            ly(`you`, `Then bring extra clips.`, { pose: { you: `talk` }, shot: { k: `low`, on: `you` } }),
          ],
          { car: { style: `suv`, at: [-3.4, 5.6], yaw: 0.6 } },
        ),
        { t: `crew`, who: [`right`, `heavy`] },
        { t: `goto`, at: hq, r: 38, car: `suv`, label: `Roll up on ${c.r} headquarters`, lines: [[`heavy`, `It's quiet. I don't like when they quiet.`]] },
        {
          t: `kill`,
          label: `Clear the guards out front`,
          squads: [
            { side: c.rg, at: hq, n: 3, weapon: `draco`, hp: 110, spread: 11 },
            { side: c.rg, at: hq, n: 1, weapon: `arp`, hp: 120, spread: 16 },
          ],
        },
        z6js(
          `vault2`,
          hq,
          { you: { at: [0, 0], face: `right`, pose: `armed` }, right: { at: [0.4, 2], face: `you`, pose: `armed` }, heavy: { at: [-1.8, 1.2], face: `you`, pose: `armed` } },
          [
            ly(`right`, `Drag it out here where I can see it. This thing older than ${c.og}.`, { pose: { right: `talk` }, act: { right: `point` }, shot: { k: `two`, a: `you`, b: `right` } }),
            ly(`heavy`, c.v(`jobVaultGo`), { pose: { heavy: `talk` }, sfx: `siren`, shot: { k: `track`, on: `heavy` } }),
          ],
          { prop: `safe` },
        ),
        { t: `act`, id: `vaultA`, at: hq, prop: `safe`, label: `Crack the safe`, action: `Start on the safe`, hold: 14, ambush: [{ side: c.rg, at: hq, n: 5, weapon: `glock_switch`, hp: 95, spread: 16 }], hint: `Stay close or it stops · somebody has to work it while the rest shoot`, lines: [[`right`, `Two more numbers! Keep 'em off me!`]] },
        { t: `cash`, amount: 150 },
        { t: `steal`, at: { x: hq.x + 5, z: hq.z + 5 }, style: `box_truck`, label: `Get in their truck`, to: `hq`, toLabel: `Drive the money home`, lines: [[`heavy`, `Leave our car! Take theirs, it's already loaded!`]] },
        z6js(
          `vault3`,
          `hq`,
          { you: { at: [0, 0], face: `og` }, og: { at: [0.2, 2.1], face: `you`, pose: `idle` }, right: { at: [1.8, 1.4], face: `og`, pose: `idle` }, heavy: { at: [-1.7, 1.6], face: `og`, pose: `idle` } },
          [
            ly(`og`, `That's they truck.`, { pose: { og: `talk` }, shot: { k: `crane` } }),
            ly(`right`, `It was double parked, OG.`, { pose: { right: `talk` }, act: { right: `shrug` } }),
            ly(`og`, `I been tryna get in that safe since I was younger than you. Come here. Y'all did that.`, { act: { og: `dap`, you: `dap` }, sfx: `dap`, shot: { k: `two`, a: `you`, b: `og` } }),
          ],
        ),
      ];
    },
  },
  store_run_og: {
    done: `He complained the whole time and ate every one of them.`,
    steps: (c) => {
      let s = c.shop(`atl_wings`);
      return [
        z6js(
          `run1`,
          `here`,
          { you: { at: [0, 0], face: `og` }, og: { at: [0.2, 2], face: `you`, pose: `chill` }, wheel: { at: [1.8, 2.5], face: `og`, pose: `chill` } },
          [
            ly(`og`, c.v(`jobRun`), { pose: { og: `talk` }, act: { og: `cash`, you: `give` }, shot: { k: `two`, a: `you`, b: `og` } }),
            ly(`wheel`, `Get me a grape drank. Not the diet one. If you bring me the diet one, I'm throwin' it at you.`, { pose: { wheel: `talk` }, act: { wheel: `point` }, shot: { k: `track`, on: `wheel` } }),
            ly(`you`, c.v(`sayLess`), { pose: { you: `talk` }, shot: { k: `close`, on: `you` } }),
          ],
        ),
        { t: `goto`, at: s.curb, r: 12, car: `charger`, label: `Go to ${s.name}` },
        { t: `act`, id: `runA`, at: s.at, yaw: s.yaw, cast: { clerk: { at: [0, 2.5], face: `you`, pose: `idle` } }, label: `Order at the counter`, action: `Pick up the order` },
        z6js(
          `run2`,
          s.at,
          { you: { at: [0, 0], face: `clerk` }, clerk: { at: [0, 2.5], face: `you`, pose: `idle` } },
          [
            ly(`clerk`, `Lemon pepper, all flats, extra wet. That's ${c.og}'s order. Boy been gettin' that since the nineties.`, { pose: { clerk: `talk` }, shot: { k: `ots`, on: `clerk`, over: `you` } }),
            ly(`you`, `And a grape drank. Not the diet.`, { pose: { you: `talk` }, shot: { k: `close`, on: `you` } }),
            ly(`clerk`, `Baby, all I got is diet.`, { act: { clerk: `shrug` }, shot: { k: `push`, on: `clerk` } }),
            ly(`clerk`, c.v(`clerk`), { act: { clerk: `give`, you: `give` }, sfx: `cash`, shot: { k: `two`, a: `you`, b: `clerk` } }),
          ],
          { yaw: s.yaw },
        ),
        { t: `kill`, label: `Two corner boys want the food`, hint: `Drop them or they'll follow you home`, squads: [{ side: c.rg, at: s.curb, n: 2, weapon: `glock_switch`, hp: 65, spread: 13 }], lines: [[`you`, `Y'all robbin' me for chicken?`]] },
        ...z6pay(c, `run3`, [
          ly(`og`, `These drums.`, { pose: { og: `talk` }, act: { og: `bow` }, shot: { k: `close`, on: `og` } }),
          ly(`you`, `They shot at me for them wings, OG.`, { pose: { you: `talk` }, act: { you: `shrug` } }),
          ly(`og`, `And I respect that. But I said flats.`, { shot: { k: `push`, on: `og` } }),
          ly(`og`, `Keep the change, youngin. You did good.`, { act: { og: `cash`, you: `give` }, sfx: `cash`, shot: { k: `two`, a: `you`, b: `og` } }),
        ]),
      ];
    },
  },
  store_run_late_night: {
    done: `Both bags made it. One of them made it twice.`,
    steps: (c) => {
      let a = c.shop(`bankhead_liquor`),
        b = c.shop(`eastside_mart`);
      return [
        z6js(
          `two1`,
          `here`,
          { you: { at: [0, 0], face: `heavy` }, heavy: { at: [0.3, 2], face: `you`, pose: `idle` }, right: { at: [-1.8, 2.2], face: `heavy`, pose: `chill` } },
          [
            ly(`heavy`, c.v(`jobRunTwo`), { pose: { heavy: `talk` }, act: { heavy: `cash`, you: `give` }, shot: { k: `two`, a: `you`, b: `heavy` } }),
            ly(`right`, `Everybody comin' tonight. Everybody. You mess up this food, you gon' have thirty people mad at you by name.`, { pose: { right: `talk` }, shot: { k: `track`, on: `right` } }),
            ly(`you`, `No pressure, then.`, { pose: { you: `talk` }, act: { you: `shrug` }, shot: { k: `close`, on: `you` } }),
          ],
        ),
        { t: `goto`, at: a.curb, r: 12, car: `charger`, label: `First stop: ${a.name}` },
        { t: `act`, id: `twoA`, at: a.at, yaw: a.yaw, cast: { clerk2: { at: [0, 2.5], face: `you`, pose: `idle` } }, label: `Pick up the first bag`, action: `Get the drinks` },
        z6js(
          `two2`,
          a.at,
          { you: { at: [0, 0], face: `clerk2` }, clerk2: { at: [0, 2.5], face: `you`, pose: `idle` } },
          [
            ly(`clerk2`, `Four cases of this, two of that. You having a party or a problem?`, { pose: { clerk2: `talk` }, shot: { k: `ots`, on: `clerk2`, over: `you` } }),
            ly(`you`, `Depends who show up.`, { pose: { you: `talk` }, act: { clerk2: `give`, you: `cash` }, sfx: `cash`, shot: { k: `close`, on: `you` } }),
          ],
          { yaw: a.yaw },
        ),
        { t: `goto`, at: b.curb, r: 12, car: `charger`, label: `Second stop: ${b.name}` },
        { t: `act`, id: `twoB`, at: b.at, yaw: b.yaw, cast: { clerk: { at: [0, 2.5], face: `you`, pose: `idle` } }, label: `Pick up the second bag`, action: `Get the food` },
        z6js(
          `two3`,
          b.curb,
          { you: { at: [0, 0], face: `g1` }, g1: { at: [0.3, 2.2], face: `you`, pose: `idle` } },
          [
            ly(`g1`, `Ayy, that look heavy. Let me help you with that.`, { pose: { g1: `talk` }, shot: { k: `track`, on: `g1` } }),
            ly(`you`, `I'm good.`, { pose: { you: `talk` }, shot: { k: `close`, on: `you` } }),
            ly(`g1`, `Wasn't really askin'!`, { act: { g1: `give`, you: `recoil` }, sfx: `peel`, shot: { k: `low`, on: `g1`, dutch: 0.07 } }),
          ],
        ),
        { t: `chase`, from: b.curb, style: `pickup`, hp: 300, who: `Bag thief`, label: `Get the food back`, lines: [[`you`, `Thirty people. By name. Not today.`]] },
        ...z6pay(
          c,
          `two4`,
          [
            ly(`heavy`, `Why it's a bullet hole in the potato salad?`, { pose: { heavy: `talk` }, act: { heavy: `bow` }, shot: { k: `close`, on: `heavy` } }),
            ly(`you`, `Extra seasonin'.`, { pose: { you: `talk` }, shot: { k: `push`, on: `you` } }),
            ly(`heavy`, `Man, get in here and eat.`, { act: { heavy: `dap`, you: `dap` }, sfx: `dap`, shot: { k: `two`, a: `you`, b: `heavy` } }),
          ],
          `heavy`,
        ),
      ];
    },
  },
  drug_trap_handoffs: {
    done: `Three stops, three envelopes, still breathing.`,
    steps: (c) => {
      let a = c.spot(`downtown`),
        b = c.spot(`railyard`),
        d = c.spot(`border`);
      return [
        z6js(
          `trap1`,
          `here`,
          { you: { at: [0, 0], face: `right` }, right: { at: [0.3, 2], face: `you`, pose: `idle` }, heavy: { at: [-1.8, 1.8], face: `right`, pose: `phone` } },
          [
            ly(`right`, c.v(`jobDrops`), { pose: { right: `talk` }, shot: { k: `two`, a: `you`, b: `right` } }),
            ly(`heavy`, `Tee, Nico, Rashad. Tee cool. Nico broke. Rashad I don't know, and I don't like that I don't know.`, { pose: { heavy: `talk` }, act: { heavy: `shake` }, shot: { k: `push`, on: `heavy` } }),
            ly(`you`, `So don't turn my back on Rashad.`, { pose: { you: `talk` }, act: { you: `nod` }, shot: { k: `close`, on: `you` } }),
          ],
        ),
        { t: `crew`, who: [`heavy`] },
        { t: `act`, id: `trapA`, at: a, cast: { tee: { at: [0, 2], face: `you`, pose: `phone` } }, label: `Meet Tee in Midtown`, action: `Make the handoff`, lines: [[`heavy`, c.v(`jobDropsGo`)]] },
        z6js(
          `trap2`,
          a,
          { you: { at: [0, 0], face: `tee` }, tee: { at: [0, 1.9], face: `you`, pose: `idle` } },
          [
            ly(`tee`, `Right on time. See, this why I don't mess with nobody else.`, { pose: { tee: `talk` }, act: { tee: `dap`, you: `dap` }, sfx: `dap`, shot: { k: `two`, a: `you`, b: `tee` } }),
            ly(`tee`, `It's all there. You ain't gotta count it.`, { act: { tee: `cash`, you: `give` }, sfx: `cash`, shot: { k: `close`, on: `tee` } }),
            ly(`you`, `I'm still gon' count it.`, { pose: { you: `talk` }, shot: { k: `push`, on: `you` } }),
          ],
        ),
        { t: `cash`, amount: 110 },
        { t: `act`, id: `trapB`, at: b, cast: { nico: { at: [0, 2], face: `you`, pose: `chill` } }, label: `Meet Nico at the railyard`, action: `Make the handoff`, lines: [[`heavy`, `Watch. He gon' have a story.`]] },
        z6js(
          `trap3`,
          b,
          { you: { at: [0, 0], face: `nico` }, nico: { at: [0, 1.9], face: `you`, pose: `idle` } },
          [
            ly(`nico`, `So, funny story.`, { pose: { nico: `talk` }, act: { nico: `shrug` }, shot: { k: `close`, on: `nico` } }),
            ly(`you`, `How short?`, { pose: { you: `talk` }, shot: { k: `ots`, on: `you`, over: `nico` } }),
            ly(`nico`, `Half. But I hear things out here, I swear to God. I get you back Friday, and I tell you what I hear.`, { act: { nico: `heart` }, shot: { k: `push`, on: `nico` } }),
          ],
          {
            choice: {
              flag: `job_nico`,
              prompt: `Nico is half short.`,
              options: [
                { value: `slide`, label: `Let it slide till Friday`, hint: `Less money now. Nico might know something.` },
                { value: `press`, label: `Take everything he's got`, hint: `Full price. Nico won't be warning you about anything.` },
              ],
            },
          },
        ),
        {
          t: `branch`,
          flag: `job_nico`,
          when: {
            slide: [
              z6js(
                `trap4`,
                b,
                { you: { at: [0, 0], face: `nico` }, nico: { at: [0, 1.7], face: `you`, pose: `idle` } },
                [ly(`nico`, `Okay, listen. Rashad ain't by hisself. It's two of 'em behind the fence, and he got a wire or a pistol, I ain't sure which.`, { pose: { nico: `talk` }, act: { nico: `lean` }, shot: { k: `two`, a: `you`, b: `nico` } }), ly(`you`, `See, that's worth half.`, { pose: { you: `talk` }, shot: { k: `close`, on: `you` } })],
                    ),
              { t: `kill`, label: `Get the drop on Rashad's people`, hint: `They don't know you know`, squads: [{ side: c.rg, at: d, n: 2, weapon: `glock_switch`, hp: 80, spread: 9 }] },
            ],
            press: [
              { t: `cash`, amount: 90 },
              { t: `goto`, id: `trapG`, at: d, r: 9, cast: { rash: { at: [0, 2], face: `you`, pose: `phone` } }, label: `Meet Rashad`, car: `charger`, lines: [[`heavy`, `He ain't tell us nothin', huh. Bet that don't matter.`]] },
              z6js(
                `trap5`,
                d,
                { you: { at: [0, 0], face: `rash` }, rash: { at: [0, 2.1], face: `you`, pose: `idle` }, g1: { at: [2.4, 3.2], face: `you`, pose: `armed` }, g2: { at: [-2.6, 2.9], face: `you`, pose: `armed` } },
                [
                  ly(`rash`, `You got the thing? Say what it is. Say it real clear.`, { pose: { rash: `talk` }, shot: { k: `close`, on: `rash` } }),
                  ly(`you`, `Why you talkin' to your shirt, Rashad?`, { pose: { you: `talk` }, shot: { k: `push`, on: `you` } }),
                  ly(`g1`, c.v(`jackBoys`), { pose: { g1: `armed` }, hide: [`rash`], shot: { k: `low`, on: `g1`, dutch: 0.06 } }),
                ],
                    ),
              { t: `kill`, label: `Fight off the jack boys`, squads: [{ side: c.rg, at: d, n: 5, weapon: `draco`, hp: 90, spread: 13 }] },
            ],
          },
        },
        { t: `lose`, heat: 46, label: `Lose the police`, lines: [[`heavy`, `I said I ain't like him. Ain't I say that?`]] },
        ...z6pay(
          c,
          `trap6`,
          [
            ly(`right`, `Heard about Rashad. You good?`, { pose: { right: `talk` }, shot: { k: `two`, a: `you`, b: `right` } }),
            ly(`you`, `Better than Rashad.`, { pose: { you: `talk` }, act: { you: `nod` }, shot: { k: `close`, on: `you` } }),
            ly(`right`, `Then you movin' up. Here.`, { act: { right: `cash`, you: `give` }, sfx: `cash` }),
          ],
          `right`,
        ),
      ];
    },
  },
  drug_wholesale_connect: {
    done: `The load made it, and Lonnie picked up on the first ring.`,
    steps: (c) => {
      let y = c.spot(`autoyard`),
        d = c.spot(`overlook`);
      return [
        z6js(
          `plug1`,
          `here`,
          { you: { at: [0, 0], face: `og` }, og: { at: [0.2, 2.1], face: `you`, pose: `idle` }, right: { at: [1.8, 1.8], face: `og`, pose: `armed` }, heavy: { at: [-1.8, 1.9], face: `og`, pose: `armed` } },
          [
            ly(`right`, c.v(`jobPlug`), { pose: { right: `talk` }, shot: { k: `crane` } }),
            ly(`og`, `Lonnie been doin' this thirty years and never been to jail. You know why? He don't talk, and he don't wait. So don't make him do neither one.`, { pose: { og: `talk` }, act: { og: `point` }, shot: { k: `push`, on: `og` } }),
            ly(`you`, `In and out. Got it.`, { pose: { you: `talk` }, act: { you: `nod` }, shot: { k: `close`, on: `you` } }),
          ],
        ),
        { t: `crew`, who: [`right`, `heavy`] },
        { t: `act`, id: `plugA`, at: y, cast: { plug: { at: [0, 2.2], face: `you`, pose: `chill` } }, label: `Meet Lonnie at the auto yard`, action: `Talk to Lonnie`, lines: [[`plug`, c.v(`plugWait`)], [`right`, `That was him? He sound like somebody uncle.`]] },
        z6js(
          `plug2`,
          y,
          { you: { at: [0, 0], face: `plug` }, plug: { at: [0, 2], face: `you`, pose: `idle` }, right: { at: [-1.8, -0.4], face: `plug`, pose: `armed` } },
          [
            ly(`plug`, `You're early. I like early.`, { pose: { plug: `talk` }, shot: { k: `track`, on: `plug` } }),
            ly(`plug`, c.v(`plugMeet`), { act: { plug: `thumb` }, shot: { k: `ots`, on: `plug`, over: `you` } }),
            ly(`you`, `Who told them?`, { pose: { you: `talk` }, shot: { k: `close`, on: `you` } }),
            ly(`plug`, `Everybody tells somebody. That's why I'm leaving and you're driving.`, { act: { plug: `give`, you: `give` }, shot: { k: `push`, on: `plug` } }),
          ],
          { car: { style: `box_truck`, at: [4, 5], yaw: -0.8 } },
        ),
        {
          t: `defend`,
          at: y,
          label: `Hold the yard while the truck gets loaded`,
          waves: [
            [{ side: c.rg, at: y, n: 3, weapon: `glock_switch`, hp: 95, spread: 24 }],
            [
              { side: c.rg, at: y, n: 3, weapon: `draco`, hp: 100, spread: 26 },
              { side: c.rg, at: y, n: 1, weapon: `shotgun`, hp: 130, spread: 20 },
            ],
          ],
          lines: [[`right`, `Here they come! Lonnie, where you... Lonnie gone. Of course Lonnie gone.`]],
        },
        { t: `steal`, at: y, style: `box_truck`, label: `Get in the truck`, to: d, toLabel: `Deliver the load at the overlook`, lines: [[`heavy`, `Easy on the bumps! That's more money than my house back there!`]] },
        z6js(
          `plug3`,
          d,
          { you: { at: [0, 0], face: `tee` }, tee: { at: [0, 2], face: `you`, pose: `idle` }, right: { at: [1.7, 0.4], face: `tee`, pose: `armed` } },
          [
            ly(`tee`, `That's you? In the big truck? Look at you, grown up and everything.`, { pose: { tee: `talk` }, act: { tee: `dap`, you: `dap` }, sfx: `dap`, shot: { k: `two`, a: `you`, b: `tee` } }),
            ly(`you`, `Count it out, Tee. I had a long day.`, { pose: { you: `talk` }, shot: { k: `close`, on: `you` } }),
            ly(`tee`, `You ain't gotta count it.`, { act: { tee: `cash`, you: `give` }, sfx: `cash`, shot: { k: `close`, on: `tee` } }),
          ],
        ),
        { t: `cash`, amount: 220 },
      ];
    },
  },
};
var z6mesh = z; // `z` is also a coordinate name below
/* an old floor safe, for the jobs that need one */
function z6jobSafe(st, on, x, z, yaw) {
  let g = st.z6safe;
  if (!on) return void (g && (g.visible = !1));
  if (!g) {
    let m = (c, r, e) => new H({ color: c, roughness: r, metalness: e }),
      body = m(0x2b302d, 0.5, 0.55),
      dark = m(0x15181a, 0.6, 0.5),
      brass = m(0xb08d45, 0.32, 0.9),
      steel = m(0x9aa0a4, 0.3, 0.9);
    g = st.z6safe = new R();
    let add = (geo, mat, x, y, z, rx = 0, rz = 0) => {
      let q = new z6mesh(geo, mat);
      (q.position.set(x, y, z), q.rotation.set(rx, 0, rz), (q.castShadow = q.receiveShadow = !0), g.add(q));
    };
    add(new B(0.86, 1.02, 0.72), body, 0, 0.6, 0);
    add(new B(0.76, 0.9, 0.05), dark, 0, 0.6, 0.35);
    add(new B(0.7, 0.84, 0.06), body, 0, 0.6, 0.375);
    for (let s of [-1, 1]) add(new V(0.025, 0.025, 0.2, 12), steel, -0.37, 0.6 + s * 0.28, 0.4);
    add(new V(0.085, 0.095, 0.05, 32), brass, 0.02, 0.74, 0.425, Math.PI / 2);
    add(new V(0.04, 0.045, 0.05, 24), dark, 0.02, 0.74, 0.46, Math.PI / 2);
    for (let i = 0; i < 3; i++) add(new V(0.012, 0.012, 0.26, 10), steel, 0.02, 0.5, 0.45, 0, (i * Math.PI) / 3);
    for (let x of [-0.34, 0.34]) for (let z of [-0.26, 0.26]) add(new V(0.055, 0.055, 0.09, 12), dark, x, 0.045, z);
    st.e.scene.add(g);
  }
  let p = st.mark(x, z, yaw, [1.15, 1.15]);
  ((g.visible = !0), g.position.set(p.x, N0(p.x, p.z), p.z), (g.rotation.y = Math.atan2(x - p.x, z - p.z)));
}
/* what the board and the phone say about each job */
var z6jobText = {
  driveby_spin_block: `Four deep to a rival corner, clear it from the car or on foot, then run down the driver who gets away.`,
  driveby_four_deep: `Nobody knows where Big Stretch holds his meetings. Follow his driver there without getting made, then end the meeting.`,
  robbery_store: `Walk into a real store with a homie on the door. Take the register and go, or push your luck with the safe.`,
  robbery_house: `Scope the guards, kick the door, and fill the bags before the rest of them pull up.`,
  robbery_opps: `Goldie is live-streaming his chain on the block. Take it or take him out. Your call.`,
  robbery_turf: `Clear a rival headquarters, hold off everybody while the safe gets cracked, and drive home in their truck.`,
  store_run_og: `Wings for the OG, a grape drank for the driver. How hard can it be?`,
  store_run_late_night: `Two stops for the whole crew. Somebody is going to try to take the bag.`,
  drug_trap_handoffs: `Three meets: one cool, one broke, one nobody trusts. How you treat the second changes the third.`,
  drug_wholesale_connect: `Meet Lonnie, hold the yard while the truck gets loaded, and get it across town in one piece.`,
};
for (let q of rf) z6jobText[q.id] && ((q.briefing = z6jobText[q.id]), (q.supportsCrewRide = !0), (q.estimatedTimeLabel = q.category === `store_run` ? `4–5 min` : `5–8 min`));
