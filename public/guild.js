// A bounty can be earned once per chapter. The resulting seals bind to
// places, so selling, moving or upgrading gear never destroys a reward.
const hunts = [
  ["Каменная кожа", "Враг начинает бой со щитом в 32% своего здоровья.", 53],
  ["Красная луна", "Враг бьёт на 30% сильнее и на 0,4 с чаще.", 45],
  [
    "Кровавый пир",
    "Каждый удар врага восстанавливает ему 8% максимального здоровья, даже если вы заблокировали удар.",
    67,
  ],
  [
    "Глухой лес",
    "Первая зарядка каждого предмета на 1,2 с дольше. У врага ещё на 20% больше здоровья.",
    55,
  ],
  [
    "Туманный перевал",
    "У врага ещё на 26% больше здоровья. На бой всего 22 секунды.",
    65,
  ],
  [
    "Вечная стужа",
    "После каждого удара враг получает щит в 10% своего здоровья.",
    4,
  ],
];
const seals = [
  ["Натиск", "Прямой урон предмета выше на 10%.", 64],
  ["Страж", "При каждом втором срабатывании +4 щита.", 52],
  ["Отзвук", "Каждое третье срабатывание ускоряет соседей на 0,4 с.", 14],
  [
    "Росток",
    "При срабатывании лечит на 3, если осталось меньше половины здоровья.",
    8,
  ],
];
const bountyBit = (s) => 1 << Math.floor((s.round - 1) / 4);
const earned = (s) => [1, 2, 4].filter((bit) => bit & s.bounties).length;
function availableHunts(s) {
  if (s.round === 12 || s.bounties & bountyBit(s)) return [];
  const n = (s.round - 1) % 6;
  return [n, (n + 3) % 6];
}
function applyHunt(s, b) {
  if (s.hunt != null) {
    b.enemy = b.max = Math.ceil(b.max * 1.2);
  }
  switch (s.hunt) {
    case 0:
      b.armor += Math.ceil(b.max * 0.32);
      break;
    case 1:
      b.atk = Math.round(b.atk * 1.3);
      b.next = b.delay -= 4;
      break;
    case 3:
      b.enemy = b.max = Math.ceil(b.max * 1.2);
      b.ready = b.ready.map((t) => t + 12);
      break;
    case 4:
      b.enemy = b.max = Math.ceil(b.max * 1.26);
      b.deadline = 220;
      break;
  }
}
function settleGuild(s, win) {
  if (win && s.hunt != null) s.bounties = (s.bounties || 0) | bountyBit(s);
  delete s.hunt;
}
function setSeal(s, slot, kind) {
  if (
    !Number.isInteger(slot) ||
    slot < 0 ||
    slot > 7 ||
    !Number.isInteger(kind) ||
    kind < -1 ||
    kind >= seals.length
  )
    return false;
  const row = (s.marks || Array(8).fill(null)).map((x) =>
    x === kind ? null : x,
  );
  row[slot] = kind < 0 ? null : kind;
  if (row.filter((x) => x != null).length > earned(s)) return false;
  s.marks = row;
  return true;
}
function validGuild(s) {
  if (
    s.bounties != null &&
    (!Number.isInteger(s.bounties) ||
      s.bounties < 0 ||
      s.bounties >= bountyBit(s) * 2)
  )
    return false;
  if (s.hunt != null && !availableHunts(s).includes(s.hunt)) return false;
  if (s.marks === undefined) return true;
  if (!Array.isArray(s.marks) || s.marks.length !== 8) return false;
  const used = s.marks.filter((x) => x !== null);
  return (
    used.every((x) => Number.isInteger(x) && x >= 0 && x < 4) &&
    used.length === new Set(used).size &&
    used.length <= earned(s)
  );
}
function markCast(s, b, e) {
  const kind = s.marks?.[e.i];
  if (kind == null) return;
  const count = b.totals[e.i].casts;
  if (kind === 1 && count % 2 === 0) e.gear.g += 4;
  if (kind === 3 && b.hp * 2 < b.top) e.gear.h += 3;
  if (kind === 2 && count % 3 === 0)
    for (const j of adjacent(s, e.i)) {
      const cd = items[s.slots[j].id][3];
      b.ready[j] = Math.max(
        b.turn + 1,
        b.lastCast[j] + Math.ceil(cd / 2),
        b.ready[j] - 4,
      );
    }
}
// An isolated, repeatable opponent. Nothing from the shop RNG or history is read or advanced.
function practice(state) {
  const game = { ...state, round: 4, hunt: null };
  const battle = setup(game);
  battle.hp = battle.top = 120;
  battle.enemy = battle.max = 100000;
  battle.atk = 25;
  battle.k = 9;
  battle.armor = 0;
  const points = [];
  let total = 0,
    absorbed = 0;
  for (let i = 0; i < 150; i++) {
    const e = tick(game, battle);
    total += e.hit + e.burn + e.poison;
    absorbed += e.absorb;
    if (i % 10 === 9) points.push(total);
  }
  return {
    total,
    points,
    absorbed,
    dot: battle.dot,
    casts: battle.totals.reduce((n, x) => n + x.casts, 0),
    guard: battle.totals.reduce((n, x) => n + x.guard, 0),
    damage: battle.totals
      .map((t, i) => ({ id: game.slots[i]?.id, value: t.damage }))
      .filter((o) => o.id != null),
  };
}
