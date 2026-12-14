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
  battle.gift = initGift(state);
  battle.hp = battle.top = 120;
  if (game.sky?.includes(1)) battle.hp -= Math.ceil(120 * 0.18);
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
    guard:
      battle.totals.reduce((n, x) => n + x.guard, 0) +
      (battle.gift?.guard || 0) +
      (battle.stars?.guard || 0),
    damage: battle.totals
      .map((t, i) => ({ id: game.slots[i]?.id, value: t.damage }))
      .filter((o) => o.id != null),
  };
}

// Roadside finds belong to the run, not to the shop pool. One pendant can
// be fastened to a grid position at a time, like a seal but movable for free.
const roadRounds = [2, 5, 8, 10];
const sites = [
  [
    "Угольный двор",
    "В золе ещё светятся две печати. Под камнями дышит жар.",
    "Первый удар врага сильнее на 12.",
  ],
  [
    "Склеп прилива",
    "Вода отступает. На ступенях лежат дары утонувшего города.",
    "У врага +15% здоровья.",
  ],
  [
    "Терновый сад",
    "В ветвях запутались серебряные нити. Стоит потянуть за одну, и сад проснётся.",
    "Начните бой с потерей 12 здоровья.",
  ],
  [
    "Лестница звёзд",
    "Две звезды застыли между ступенями. Часы на башне пошли вспять.",
    "Первая зарядка нижнего ряда дольше на 1 с.",
  ],
  [
    "Забытая застава",
    "Старый караул оставил здесь ларец. На крышке вырезана клятва.",
    "У врага дополнительный щит в 14% его здоровья.",
  ],
  [
    "Галерея ветров",
    "Между колоннами слышен свист. Подвески качаются в такт дыханию башни.",
    "Враг атакует на 0,3 с чаще.",
  ],
  [
    "Колодец имён",
    "Вместо отражения вы видите силуэты тех, кто спускался сюда раньше.",
    "Удары врага сильнее на 12%.",
  ],
  [
    "Зал затмения",
    "Витраж делит пол зала пополам. Одну половину уже поглотила тень.",
    "На бой отведено не больше 16 с.",
  ],
];
const pendants = [
  [
    "Уголь саламандры",
    "Первое срабатывание поджигает на 4 с. Последующие по горящей цели дают 4 щита.",
  ],
  [
    "Красная комета",
    "Каждое второе срабатывание наносит ещё 9 урона и продлевает горение на 1 с.",
  ],
  ["Капля прилива", "Если щита нет, даёт 5 щита. Иначе добавляет 3 урона."],
  [
    "Лунный якорь",
    "Каждое третье срабатывание задерживает удар врага на 0,5 с.",
  ],
  ["Семя цикуты", "Первое срабатывание и каждое четвёртое добавляют 2 яда."],
  [
    "Дикий мёд",
    "При наличии яда лечит на 4. При полном здоровье вместо лечения даёт 3 щита.",
  ],
  ["Осколок зари", "За каждую разную школу среди соседей добавляет 2 урона."],
  [
    "Звёздный узел",
    "Каждое второе срабатывание ускоряет соседние руны на 0,4 с.",
  ],
  ["Знак дозора", "Первое срабатывание после каждого удара врага даёт 7 щита."],
  ["Львиная печать", "Добавляет 3 урона за соседнюю броню, максимум 6."],
  [
    "Северный ветер",
    "Ускоряет предмет в другом ряду того же столбца на 0,5 с.",
  ],
  ["Крыло сокола", "Первые два срабатывания наносят ещё 7 урона каждое."],
  ["Красная нить", "При здоровье ниже половины лечит на 6, иначе даёт 2 щита."],
  [
    "Память камня",
    "Каждое третье срабатывание добавляет урон в размере текущего щита, до 16.",
  ],
  [
    "Сумеречное око",
    "Если у врага осталось меньше половины здоровья, добавляет 8 урона.",
  ],
  [
    "Двойная звезда",
    "Нечётные срабатывания дают 3 щита, чётные добавляют 6 урона.",
  ],
];
for (const [name, desc] of pendants) items.push([name, () => desc, 0, 0]);
groups.push("Талисман");
hues.push("#f2d589");
function planRoad(s) {
  if (!roadRounds.includes(s.round) || s.road?.some((r) => r.round === s.round))
    return;
  const pool = sites
    .map((_, i) => i)
    .filter((i) => !s.road?.some((r) => r.site === i));
  // Keep the daily route independent of how often the shop was refreshed.
  const rng = s.daily
    ? {
        daily: true,
        seed:
          (Number(s.daily.replaceAll("-", "")) || 1) ^
          Math.imul(2654435761, s.round),
      }
    : s;
  (s.road ??= []).push({
    round: s.round,
    site: pool[Math.floor(random(rng) * pool.length)],
    choice: null,
    risk: false,
  });
}
function currentSite(s) {
  return s.road?.find((r) => r.round === s.round);
}
function collection(s) {
  return (s.road || []).flatMap((r) =>
    r.choice == null || r.choice === 2
      ? []
      : [
          96 + 2 * r.site + r.choice,
          ...(r.won ? [96 + 2 * r.site + 1 - r.choice] : []),
        ],
  );
}
function takePendant(s, choice, risk) {
  const r = currentSite(s);
  if (!r || r.choice != null || ![0, 1].includes(choice)) return false;
  r.choice = choice;
  r.risk = !!risk;
  s.pendant = 96 + 2 * r.site + choice;
  if (!s.slots[s.anchor]) s.anchor = s.slots.findIndex(Boolean);
  if (s.anchor < 0) s.anchor = 0;
  return true;
}
function settleRoad(s, win) {
  const r = currentSite(s);
  if (!r) return;
  if (r.risk) {
    r.won = win;
    r.risk = false;
  }
  if (r.choice == null) s.road = s.road.filter((x) => x !== r);
}
function validRoad(s) {
  if (
    s.spins != null &&
    (!Number.isInteger(s.spins) || s.spins < 0 || s.spins > 2)
  )
    return false;
  const list = s.road ?? [];
  if (
    !Array.isArray(list) ||
    list.length > 4 ||
    !list.every(
      (r) =>
        r &&
        roadRounds.includes(r.round) &&
        r.round <= s.round &&
        Number.isInteger(r.site) &&
        r.site >= 0 &&
        r.site < 8 &&
        (r.choice === 0 ||
          r.choice === 1 ||
          (r.choice === 2 && !r.won && !r.risk) ||
          (r.choice === null && r.round === s.round && !r.risk && !r.won)) &&
        typeof r.risk === "boolean" &&
        (r.won === undefined || typeof r.won === "boolean") &&
        (!r.risk || (r.round === s.round && r.won === undefined)),
    )
  )
    return false;
  if (
    new Set(list.map((r) => r.site)).size !== list.length ||
    new Set(list.map((r) => r.round)).size !== list.length
  )
    return false;
  return (
    (!collection(s).length && s.pendant == null && s.anchor == null) ||
    (collection(s).includes(s.pendant) &&
      Number.isInteger(s.anchor) &&
      s.anchor >= 0 &&
      s.anchor < 8)
  );
}
function roadFight(s, b) {
  const r = currentSite(s);
  if (!r?.risk) return;
  switch (r.site) {
    case 0:
      b.firstBlow = 12;
      break;
    case 1:
      b.max = b.enemy = Math.ceil(b.max * 1.15);
      break;
    case 2:
      b.hp -= 12;
      break;
    case 3:
      for (let j = 4; j < 8; j++) b.ready[j] += 10;
      break;
    case 4:
      b.armor += Math.ceil(b.max * 0.14);
      break;
    case 5:
      b.next = b.delay -= 3;
      break;
    case 6:
      b.atk = Math.round(b.atk * 1.12);
      break;
    case 7:
      b.deadline = Math.min(b.deadline, 160);
      break;
  }
}
function pendantCast(s, b, event) {
  const { i, gear } = event,
    n = b.totals[i].casts,
    changes = [];
  const guard = (v) => {
    gear.g += v;
    changes.push("щит +" + v);
  };
  const heal = (v) => {
    gear.h += v;
    changes.push("лечение +" + v);
  };
  const add = (v) => {
    if (v) {
      gear.path.add += v;
      changes.push("урон +" + v);
    }
  };
  function advance(j, v) {
    const x = s.slots[j];
    if (!x) return;
    const old = b.ready[j];
    b.ready[j] = Math.max(
      b.turn + 1,
      b.lastCast[j] + Math.ceil(items[x.id][3] / 2),
      old - v,
    );
    if (old > b.ready[j])
      changes.push(items[x.id][0] + " −" + sec(old - b.ready[j]) + " с");
  }
  switch (s.pendant) {
    case 96:
      if (n === 1) {
        if (b.fire < 40) {
          b.fire = 40;
          changes.push("огонь 4 с");
        }
      } else if (b.fire) guard(4);
      break;
    case 97:
      if (n % 2 === 0) {
        add(9);
        if (b.fire) {
          b.fire += 10;
          changes.push("огонь +1 с");
        }
      }
      break;
    case 98:
      if (b.shield) add(3);
      else guard(5);
      break;
    case 99:
      if (n % 3 === 0) {
        gear.slow += 5;
        changes.push("задержка +0,5 с");
      }
      break;
    case 100:
      if (n === 1 || n % 4 === 0) {
        b.poison += 2;
        changes.push("яд +2");
      }
      break;
    case 101:
      if (b.poison) b.hp < b.top ? heal(4) : guard(3);
      break;
    case 102:
      add(
        new Set(
          adjacent(s, i)
            .map((j) => school(s.slots[j].id))
            .filter((v) => v >= 0),
        ).size * 2,
      );
      break;
    case 103:
      if (n % 2 === 0)
        for (const j of near(s, i, (id) => id < 32)) advance(j, 4);
      break;
    case 104:
      if (b.hits > (b.lastWatch || 0)) {
        guard(7);
        b.lastWatch = b.hits;
      }
      break;
    case 105:
      add(3 * Math.min(2, near(s, i, armour).length));
      break;
    case 106:
      advance(i ^ 4, 5);
      break;
    case 107:
      if (n <= 2) add(7);
      break;
    case 108:
      if (b.hp * 2 < b.top) heal(6);
      else guard(2);
      break;
    case 109:
      if (n % 3 === 0) add(Math.min(16, b.shield));
      break;
    case 110:
      if (b.enemy * 2 < b.max) add(8);
      break;
    case 111:
      if (n % 2) guard(3);
      else add(6);
      break;
  }
  if (changes.length) b.onTrigger?.(-s.pendant, i, changes.join(" · "));
}

// A guaranteed alternative to collecting a pendant. Benefits are applied
// immediately on the same snapshot as the decision, never on reload.
function siteService(s) {
  const site = currentSite(s)?.site;
  if (site == null) return null;
  const target = [
    weapon,
    null,
    (id) => school(id) === 2,
    null,
    armour,
    ranged,
    null,
    (id) => id < 32,
  ][site];
  const item = target && s.slots.find((x) => x && target(x.id) && x.l < 3);
  const fee = [3, 0, 1, 0, 2, 2, 5, 3][site];
  if (item)
    return {
      title: [
        "Закалка",
        "",
        "Прививка",
        "",
        "Чеканка",
        "Оперение",
        "",
        "Посвящение",
      ][site],
      text: items[item.id][0] + " · уровень +1 за " + fee + " зол.",
      possible: s.gold >= fee,
      apply: () => {
        s.gold -= fee;
        item.l++;
      },
    };
  if (site === 6 && s.lives < 3)
    return {
      title: "Второе дыхание",
      text: "Вернуть одну жизнь за 5 зол.",
      possible: s.gold >= 5,
      apply: () => {
        s.gold -= 5;
        s.lives++;
      },
    };
  if (site === 3)
    return {
      title: "Предвидение",
      text: "Два бесплатных обновления лавки. Сохраняются между раундами.",
      possible: true,
      apply: () => {
        s.spins = 2;
      },
    };
  if (site === 1)
    return {
      title: "Выкуп прилива",
      text: "Получить по 1 зол. за каждую школу рун, минимум 2.",
      possible: true,
      apply: () => (s.gold += Math.max(2, affinity(s).filter(Boolean).length)),
    };
  return {
    title: "Сдать находки",
    text: "Получить 3 зол.",
    possible: true,
    apply: () => (s.gold += 3),
  };
}
function useService(s) {
  const site = currentSite(s),
    service = siteService(s);
  if (site?.choice !== null || !service?.possible) return false;
  service.apply();
  site.choice = 2;
  return true;
}
