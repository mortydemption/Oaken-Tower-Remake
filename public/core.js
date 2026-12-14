// Combat time uses integer tenths of a second. All timers start at zero together.
const echoPower = [0, 100, 150, 200];
const items = [
  ["Огонёк", (l) => `${7 * l} урона. Поджигает цель на 3 с.`, 3, 23],
  ["Рубин", (l) => `${9 * l} урона. По горящей цели — ${21 * l}.`, 4, 28],
  [
    "Перо феникса",
    (l) => `${9 * l} урона. Лечит на ${4 * l} за каждую руну огня.`,
    5,
    38,
  ],
  ["Зенит", (l) => `${18 * l} урона. Поджигает на 5 с.`, 5, 42],
  ["Льдинка", (l) => `${7 * l} урона. Если есть щит — ${11 * l}.`, 3, 25],
  [
    "Эгида",
    (l) => `Даёт ${6 * l} щита. Остаток сохраняется до конца боя.`,
    3,
    30,
  ],
  [
    "Иней",
    (l) => `Даёт ${3 * l} щита. Бьёт на ${2 * l} за ед. щита, до ${18 * l}.`,
    6,
    44,
  ],
  ["Часы", (l) => `${10 * l} урона. Отдаляют удар врага на 0,6 с.`, 6, 46],
  [
    "Росток",
    (l) => `Лечит на ${7 * l}. При полном здоровье добавляет ${2 * l} яда.`,
    3,
    34,
  ],
  [
    "Зелье яда",
    (l) => `Добавляет ${2 * l} яда. Урон каждую секунду сквозь щит.`,
    4,
    26,
  ],
  [
    "Колючка",
    (l) => `${6 * l} урона и ещё ${2 * l} за каждую единицу яда.`,
    4,
    31,
  ],
  [
    "Клевер",
    (l) => `Даёт по ${3 * l} щита и здоровья за каждую руну леса.`,
    5,
    45,
  ],
  ["Молния", (l) => `${10 * l} урона. Рядом с руной льда — ${16 * l}.`, 4, 27],
  ["Эхо", (l) => `Копирует предмет слева с силой ${echoPower[l]}%.`, 3, 28],
  [
    "Гримуар",
    (l) => `${14 * l} урона. Ускоряет соседей на ${sec(12 * l)} с.`,
    4,
    40,
  ],
  [
    "Полярис",
    (l) => `${6 * l} урона за каждую школу. Даёт ${4 * l} щита.`,
    4,
    32,
  ],

  [
    "Венец зари",
    (l) => l * 6 + " урона за каждую руну огня. Не менее " + l * 12 + ".",
    5,
    36,
  ],
  [
    "Свеча",
    (l) => l * 5 + " урона. Поджигает на 2 с и лечит на " + l * 2 + ".",
    3,
    19,
  ],
  [
    "Глаз дракона",
    (l) =>
      l * 13 + " урона. Вдвое больше, когда у врага меньше половины здоровья.",
    5,
    32,
  ],
  [
    "Жаровня",
    (l) => l * 8 + " урона. Если враг горит, даёт " + l * 9 + " щита.",
    4,
    27,
  ],
  [
    "Роза зимы",
    (l) => l * 12 + " урона. Если есть щит, лечит на " + l * 4 + ".",
    4,
    32,
  ],
  [
    "Перезвон",
    (l) => l * 2 + " щита. Ускоряет ледяные руны на 0,4 с, кроме себя.",
    4,
    28,
  ],
  [
    "Зеркало",
    (l) =>
      l * 4 +
      " щита. Урон равен " +
      l * 3 +
      " за каждый удар врага, до " +
      l * 24 +
      ".",
    5,
    36,
  ],
  [
    "Полнолуние",
    (l) => l * 16 + " урона. Если нет щита, даёт " + l * 5 + " щита.",
    5,
    39,
  ],
  [
    "Змей",
    (l) =>
      l * 6 + " урона и " + l + " яда. При горении добавляет вдвое больше яда.",
    4,
    22,
  ],
  [
    "Скарабей",
    (l) => l * 4 + " щита и ещё " + l + " за каждую единицу яда.",
    4,
    31,
  ],
  [
    "Яблоко",
    (l) => l * 5 + " лечения. Урон равен " + l * 5 + " за каждую руну леса.",
    4,
    31,
  ],
  [
    "Маска чащи",
    (l) => l * 10 + " урона. При 5 яда и выше лечит на " + l * 7 + ".",
    4,
    26,
  ],
  [
    "Перо ночи",
    (l) => l * 10 + " урона. В крайнем столбце — " + l * 16 + ".",
    3,
    25,
  ],
  [
    "Астролябия",
    (l) =>
      l * 13 +
      " урона. Ускоряет все остальные предметы на " +
      sec(4 * l) +
      " с.",
    6,
    44,
  ],
  [
    "Ключ солнца",
    (l) =>
      l * 5 +
      " урона и по " +
      l * 7 +
      " за соседа. Ещё " +
      l * 7 +
      ", если соседи разных школ.",
    5,
    33,
  ],
  [
    "Кольцо гроз",
    (l) => l * 9 + " урона. Каждый третий раз наносит вчетверо больше.",
    5,
    24,
  ],
];
const school = (id) => (id >= 0 && id < 32 ? (id >> 2) & 3 : -1);
const sec = (t) => String(+(t / 10).toFixed(1)).replace(".", ",");
const schools = ["Огонь", "Лёд", "Лес", "Эфир"],
  colors = ["#ff975d", "#71caff", "#8ede76", "#c598ff"];
const foes = [
  "",
  "Сумрачный волк",
  "Страж чащи",
  "Элементаль",
  "Снежный барс",
  "Теневой король",
  "Златокрыл",
  "Ледяной дракон",
  "Владыка пепла",
  "Железный медведь",
  "Хранитель льда",
  "Феникс",
];
const traits = [
  "",
  "Лечится на 3, если укус пробил щит",
  "Начинает с 20 щита. Каждый второй удар восстанавливает 8 щита, если враг не горит",
  "За несбитый удар получает +3 силы. Активируйте руны двух школ или оружие и броню между ударами",
  "Каждый третий удар наносит двойной урон. При 12 ед. щита или больше множитель падает до ×1,25",
  "Каждый второй удар накладывает проклятие на лидера по прямому урону. Соседняя броня или две школы рун снимают его",
  "Каждый удар даёт 18 щита. Сбейте защиту тремя источниками урона (горение тоже считается) или накопите 3 яда",
  "Каждый второй удар сильнее на 40% и задерживает верхний ряд на 0,6 с. Горение снимает оба бонуса и наносит ещё 5 урона в секунду",
  "При половине здоровья навсегда усиливает удары на 25%. Срабатывание руны льда до перехода снижает прибавку до 15%",
  "Начинает с 32 щита. Каждый второй удар с целым щитом сильнее на 20%",
  "При ударе задерживает предметы на 0,2 с. Руны огня не замерзают",
  "Один раз возрождается с 15% здоровья. При 6 ед. яда или одновременных горении и яде вернёт только 6%",
];
const enemyMoves = [
  "",
  "Кровавый клык",
  "Корни чащи",
  "Разлом",
  "Снежный бросок",
  "Чёрная корона",
  "Золотое перо",
  "Дыхание зимы",
  "Пепельный дождь",
  "Железная поступь",
  "Ледяная печать",
  "Второе солнце",
];
const countBits = (n) => {
  let total = 0;
  while (n) {
    n &= n - 1;
    total++;
  }
  return total;
};
function enemyIntent(s, b) {
  const k = b.k,
    odd = b.hits % 2 === 1;
  const two = countBits(b.schoolsUsed) >= 2;
  const warded = k === 5 && odd && (two || near(s, b.mark, armour).length > 0);
  const counter =
    k === 6
      ? countBits(b.sources) + Number(!!b.fire) >= 3 || b.poison >= 3
      : k === 3
        ? two || b.forms === 3
        : k === 5
          ? warded
          : k === 4
            ? b.shield >= 12
            : k === 7 || k === 2
              ? b.fire > 0
              : k === 9
                ? !b.armor
                : k === 8
                  ? b.chilled
                  : k === 11
                    ? b.poison >= 6 || !!(b.fire && b.poison)
                    : k === 1
                      ? b.shield >= b.atk
                      : false;
  const special =
    k === 4 ? b.hits % 3 === 2 : [2, 5, 7, 9].includes(k) ? odd : true;
  const name = special
    ? enemyMoves[k]
    : ["", "", "Ветвь", "", "Рывок", "Метка", "", "Взмах", "", "Лапа"][k];
  let factor = 1;
  if (special) {
    if (k === 4) factor = counter ? 1.25 : 2;
    if (k === 7 && !counter) factor = 1.4;
    if (k === 9 && !counter) factor = 1.2;
    if (k === 5 && !counter) factor = b.enemy * 2 <= b.max ? 1.35 : 1.2;
  }
  return {
    name,
    special,
    counter,
    damage: Math.round(b.atk * factor) + ((!b.hits && b.firstBlow) || 0),
    target: b.mark,
  };
}
function strikeEnemy(s, b, move) {
  const { k } = b,
    notes = [];
  const shield = (n) => {
    b.armor += n;
    notes.push("щит врага +" + n);
  };
  if (s.hunt === 2)
    b.enemy = Math.min(b.max, b.enemy + Math.ceil(b.max * 0.08));
  if (s.hunt === 5) shield(Math.ceil(b.max * 0.1));
  if (k === 1 && !move.counter) {
    const gain = Math.min(3, b.max - b.enemy);
    b.enemy += gain;
    if (gain) notes.push("лечение +" + gain);
  }
  if (k === 2 && move.special && !move.counter) shield(8);
  if (k === 6 && !move.counter) shield(18);
  if (k === 3 && !move.counter) {
    b.atk += 3;
    notes.push("сила +3");
  }
  if (k === 5) {
    if (!move.special) {
      b.mark = b.totals.reduce(
        (best, x, j) =>
          s.slots[j] && (best < 0 || x.damage > b.totals[best].damage)
            ? j
            : best,
        -1,
      );
      if (b.mark >= 0) notes.push("цель — " + items[s.slots[b.mark].id][0]);
    } else if (!move.counter) {
      shield(16);
      if (b.mark >= 0) {
        b.ready[b.mark] += 9;
        notes.push(items[s.slots[b.mark].id][0] + " +0,9 с");
      }
    }
  }
  if (k === 7 && move.special && !move.counter) {
    for (let i = 0; i < 4; i++) b.ready[i] += 6;
    notes.push("верхний ряд +0,6 с");
  }
  if (k === 10) {
    b.ready = b.ready.map((v, i) => (school(s.slots[i]?.id) === 0 ? v : v + 2));
    notes.push("задержка +0,2 с кроме рун огня");
  }
  if (move.special && [1, 2, 3, 4, 5, 6, 7, 9].includes(k)) {
    b.threats++;
    if (move.counter) {
      b.breaks++;
      notes.push(k === 4 ? "удар смягчён" : "бонус сорван");
    }
  }
  b.forms = b.schoolsUsed = b.sources = 0;
  b.hits++;
  b.next = b.delay;
  return notes;
}
const perks = [
  ["Бастион", "Начинайте бой с 18 щита."],
  ["Натиск", "Прямой урон выше на 18%."],
  ["Казна", "После боя получайте ещё 3 монеты."],
  ["Живучесть", "Максимум здоровья +22."],
  ["Искры", "Первая ячейка наносит на 40% больше прямого урона."],
  ["Алхимия", "В начале боя враг получает 3 яда."],
];
function fresh() {
  return {
    round: 1,
    unclaimed: true,
    lives: 3,
    gold: 12,
    slots: [
      { id: 32, l: 1 },
      { id: 52, l: 1 },
      null,
      null,
      { id: 0, l: 1 },
      null,
      null,
      null,
    ],
    relics: [null, null],
    shop: [35, 9, 50, 66, 1],
    perks: [],
    locked: false,
    stage: "shop",
    speed: 1,
  };
}
const adjacent = (s, i) =>
  s.flood && i >= 0
    ? floodEdges(s, i)
    : i < 0
      ? []
      : [i - 1, i + 1, i ^ 4].filter(
          (j) =>
            s.slots[j] &&
            (j === (i ^ 4) || Math.floor(i / 4) === Math.floor(j / 4)),
        );
const icy = (s, i) => adjacent(s, i).some((j) => school(s.slots[j].id) === 1);
function random(s) {
  if (!s.daily) return Math.random();
  s.seed = (Math.imul(1664525, s.seed) + 1013904223) >>> 0;
  return s.seed / 4294967296;
}
function offers(s) {
  const pool = perks.map((_, i) => i).filter((i) => !s.perks.includes(i));
  return Array.from(
    { length: 3 },
    () => pool.splice(Math.floor(random(s) * pool.length), 1)[0],
  );
}
function roll(s) {
  const all = s.slots.concat(s.relics || []).filter(Boolean);
  const pool = items
    .map((_, id) => id)
    .filter((id) => !all.some((x) => x.id === id && x.l >= 3));
  const picks = [];
  for (const group of [1, 0, 2, 3, -1]) {
    const choices = pool.filter((id) =>
      group === -1 ? id < 64 : category(id) === group,
    );
    const owned = choices.filter((id) => all.some((x) => x.id === id));
    const wants = group === -1 ? sought(s) : null;
    const picksForBuild = wants ? choices.filter((id) => wants.has(id)) : [];
    const targets =
      picksForBuild.length && random(s) < 0.42
        ? picksForBuild
        : owned.length && random(s) < (group === 3 ? 0.18 : 0.27)
          ? owned
          : choices;
    const id = targets[Math.floor(random(s) * targets.length)];
    picks.push(id);
    pool.splice(pool.indexOf(id), 1);
  }
  return picks;
}
const limit = 400;
const blessings = [
  "Любая руна огня поджигает на 1,6 с и даёт 6 ед. щита. Горение наносит 9 урона в секунду. Прямой урон рун огня выше на 20%.",
  "В начале боя добавляет 3 щита.",
  "Предел яда повышается с 10 до 12.",
  "Прямой урон рун эфира повышен на 25%.",
];
function affinity(s) {
  return schools.map(
    (_, k) => s.slots.filter((x) => x && school(x.id) === k).length,
  );
}
function setup(s) {
  const build = prepareBuild(s);
  const harmony = affinity(s).map((n) => n >= 3);
  const r = s.round,
    k = [1, 2, 9, 6, 4, 10, 9, 7, 3, 11, 8, 5][r - 1];
  const hp =
    70 +
    build.relic[5] * 5 * build.schools +
    2 * (r - 1) +
    22 * s.perks.includes(3);
  const max = Math.round(
    (99 + 42 * (r - 1) + 7.65 * r * r) *
      (r >= 5 ? 1.04 : 1) *
      (s.hero == null ? 1 : 1 + Math.min(0.215, r * 0.026)) *
      [1, 1, 1.1, 1.52, 1.12, 1.16, 1.14, 1.25, 1.13, 1.09, 1, 1.16][r - 1],
  );
  const delay = k === 4 ? 24 : 32;
  const battle = {
    deadline: limit,
    gift: initGift(s),
    hp,
    build,
    harmony,
    top: hp,
    max,
    enemy: max,
    k,
    delay,
    next: delay,
    shield:
      (s.hero === 1 ? 14 : 0) +
      4 * build.relic[11] * build.gear +
      s.slots
        .slice(0, 4)
        .reduce((n, x) => n + (x?.id === 53 ? 9 * x.l : 0), 0) +
      18 * s.perks.includes(0) +
      3 * harmony[1],
    armor: k === 2 ? 20 : k === 9 ? 32 : 0,
    atk: Math.round(
      (12 + 5.75 * r) *
        (k === 4
          ? 0.69
          : k === 7
            ? 0.97
            : k === 11
              ? 0.99
              : k === 8
                ? 1.01
                : 1.04),
    ),
    turn: 0,
    fire: 0,
    poison: Math.min(
      harmony[2] ? 12 : 10,
      3 * (Number(s.perks.includes(5)) + build.relic[7]),
    ),
    hits: 0,
    threats: 0,
    breaks: 0,
    sources: 0,
    forms: 0,
    schoolsUsed: 0,
    mark: -1,
    chilled: false,
    lastCast: Array(s.slots.length).fill(0),
    ready: s.slots.map((x) =>
      x
        ? Math.max(
            Math.ceil(items[x.id][3] / 2),
            items[x.id][3] - 5 * build.relic[1],
          )
        : Infinity,
    ),
    totals: s.slots.map(() => ({ damage: 0, guard: 0, heal: 0, casts: 0 })),
    dot: 0,
  };
  if (s.charter && !s.daily) cityCombat(s, battle);
  applyHunt(s, battle);
  roadFight(s, battle);
  if (s.sky) skySetup(s, battle);
  if (
    s.siege &&
    !s.sky &&
    !s.daily &&
    s.round % 4 === 0 &&
    s.round === 4 * (4 - countBits(s.siege.mask))
  ) {
    battle.siege = { ...s.siege, waves: 0 };
    if (s.siege.mask & 1)
      battle.ready = battle.ready.map(
        (n, i) => n + (i >= 4 === s.siege.night ? 6 : 0),
      );
  }
  if (s.challenge) {
    battle.k = s.challenge;
    battle.max = battle.enemy = [, , , , , 1240, 950, 1100][s.challenge];
    battle.atk = 46;
  }
  if (s.sea) seaSetup(s, battle);
  return battle;
}
function tick(s, b) {
  const t = ++b.turn;
  if (s.sea?.cathedral) riseWater(s, b);
  const fired = [],
    slots = s.slots,
    totals = b.totals;
  let hit = 0,
    heal = 0,
    guard = 0,
    ret = 0,
    slow = 0,
    absorb = 0;
  if (b.fire) b.fire--;
  // Resolve simultaneous activations in phases, independent of slot order.
  for (let i = 0; i < slots.length; i++)
    if (b.ready[i] === t) {
      const x = slots[i];
      b.lastCast[i] = t;
      b.ready[i] += items[x.id][3];
      totals[i].casts++;
      let id = x.id,
        m = x.l;
      if (id === 13) {
        const copy = i % 4 ? slots[i - 1] : null;
        id = copy?.id ?? -1;
        m = ((copy?.l || 0) * echoPower[m]) / 100;
      }
      fired.push({ i, id, m });
    }
  const count = (n) => slots.filter((x) => x && school(x.id) === n).length;
  if (b.harmony[0] && fired.some((e) => school(e.id) === 0))
    b.fire = Math.max(b.fire, 16);
  if (fired.some((e) => e.id === 17)) b.fire = Math.max(20, b.fire);
  if (fired.some((e) => e.id === 0)) b.fire = Math.max(30, b.fire);
  if (fired.some((e) => e.id === 3)) b.fire = Math.max(50, b.fire);
  for (const event of fired) {
    event.gear = equipCast(s, b, event);
    markCast(s, b, event);
    if (s.pendant != null && event.i === s.anchor) pendantCast(s, b, event);
    slow += event.gear.slow;
  }
  for (const { i, id, m, gear } of fired) {
    const power = (n) => Math.round(n * m);
    let h = 0,
      g = 0;
    switch (id) {
      case 2:
        h = power(4 * count(0));
        break;

      case 5:
        g = power(6);
        break;
      case 6:
        g = power(3);
        break;
      case 7:
        slow += 6;
        break;
      case 8:
        h = power(7);
        if (b.hp === b.top) b.poison += power(2);
        break;
      case 9:
        b.poison += power(2);
        break;
      case 11:
        h = g = power(3 * count(2));
        break;
      case 15:
        g = power(4);
        break;
      case 17:
        h = power(2);
        break;
      case 19:
        if (b.fire) g = power(9);
        break;
      case 21:
      case 29:
        if (id === 21) g = power(2);
        slots.forEach((x, j) => {
          if (x && j !== i && (id === 29 || school(x.id) === 1))
            b.ready[j] = Math.max(
              t + 1,
              b.lastCast[j] + Math.ceil(items[x.id][3] / 2),
              b.ready[j] - (id === 21 ? 4 : power(4)),
            );
        });
        break;
      case 22:
        g = power(4);
        break;
      case 23:
        if (!b.shield) g = power(5);
        break;
      case 24:
        b.poison += power(b.fire ? 2 : 1);
        break;
      case 26:
        h = power(5);
        break;
      case 14:
        for (const j of adjacent(s, i))
          b.ready[j] = Math.max(
            t + 1,
            b.lastCast[j] + Math.ceil(items[slots[j].id][3] / 2),
            b.ready[j] - power(12),
          );
    }
    h += gear.h;
    g += gear.g;
    if (b.harmony[0] && school(id) === 0) g += 6;
    heal += h;
    guard += g;
    totals[i].guard += g;
    totals[i].heal += h;
  }
  b.poison = Math.min(b.harmony[2] ? 12 : 10, b.poison);
  for (const { i, id, m } of fired)
    if (id === 25) {
      const g = Math.round(m * (4 + b.poison));
      guard += g;
      totals[i].guard += g;
    }
  for (const { i, id, m } of fired) {
    const h = Math.round(
      m *
        (id === 20 && b.shield + guard
          ? 4
          : id === 27 && b.poison >= 5
            ? 7
            : 0),
    );
    heal += h;
    totals[i].heal += h;
  }
  b.shield += guard;
  const excess = Math.max(0, heal + b.hp - b.top);
  if (b.gift) b.gift.surplus += excess;
  heal = Math.min(heal, b.top - b.hp);
  b.hp += heal;
  for (const { i, id, m, gear } of fired) {
    let n = gear.n;
    switch (id) {
      case 16:
        n = 6 * Math.max(2, count(0));
        break;
      case 17:
        n = 5;
        break;
      case 18:
        n = b.enemy * 2 < b.max ? 26 : 13;
        break;
      case 19:
        n = 8;
        break;
      case 20:
        n = 12;
        break;
      case 22:
        n = Math.min(24, b.hits * 3);
        break;
      case 23:
        n = 16;
        break;
      case 24:
        n = 6;
        break;
      case 26:
        n = 5 * count(2);
        break;
      case 27:
        n = 10;
        break;
      case 28:
        n = i % 4 === 0 || i % 4 === 3 ? 16 : 10;
        break;
      case 29:
        n = 13;
        break;
      case 30: {
        const neighbors = adjacent(s, i);
        n =
          5 +
          7 *
            (neighbors.length +
              Number(
                new Set(
                  neighbors
                    .map((j) => school(slots[j].id))
                    .filter((k) => k >= 0),
                ).size >= 2,
              ));
        break;
      }
      case 31:
        n = totals[i].casts % 3 === 0 ? 36 : 9;
        break;
      case 0:
        n = 7;
        break;
      case 1:
        n = b.fire ? 21 : 9;
        break;
      case 2:
        n = 9;
        break;
      case 3:
        n = 18;
        break;
      case 4:
        n = b.shield ? 11 : 7;
        break;
      case 6:
        n = 2 * Math.min(9, b.shield);
        break;
      case 7:
        n = 10;
        break;
      case 10:
        n = 6 + 2 * b.poison;
        break;
      case 12:
        n = icy(s, i) ? 16 : 10;
        break;
      case 14:
        n = 14;
        break;
      case 15:
        n = 6 * b.build.schools;
    }
    let damage = Math.round(
      directPower(b, i, id, n, m, gear.path) *
        (s.marks?.[i] === 0 ? 1.1 : 1) *
        (b.harmony[0] && school(id) === 0 ? 1.2 : 1) *
        (1 + 0.18 * s.perks.includes(1)) *
        (b.harmony[3] && school(slots[i].id) === 3 ? 1.25 : 1) *
        (!i && s.perks.includes(4) ? 1.4 : 1),
    );
    if (s.sea)
      damage = seaHooks.damage(s, b, i, vowDamage(s, b, i, damage, id), id);
    const sunder =
      id === 33 ? Math.min(damage, Math.max(0, b.armor - hit - damage)) : 0;
    hit += damage + sunder;
    gear.dealt = damage + sunder;
    if (b.k === 6 && gear.dealt > 0) b.sources |= 1 << i;
    if (b.k === 3 || b.k === 5) {
      if (weapon(id)) b.forms |= 1;
      if (armour(id)) b.forms |= 2;
      if (school(id) >= 0) b.schoolsUsed |= 1 << school(id);
    }
    if (b.k === 8 && school(id) === 1) b.chilled = true;
    totals[i].damage += damage + sunder;
  }
  const gift = invoke(s, b, fired);
  if (gift) {
    hit += gift.damage;
    guard += gift.guard;
    heal += gift.heal;
    b.hp += gift.heal;
    b.shield += gift.guard;
  }
  const star = s.sky ? skyTick(s, b, fired, excess) : null;
  if (star) {
    hit += star.damage;
    guard += star.guard;
    heal += star.heal;
    b.hp += star.heal;
    b.shield += star.guard;
  }
  const burn =
      t % 10 === 0 && b.fire
        ? (b.harmony[0] ? 9 : 3) + (b.k === 7 ? 5 : 0) + 2 * b.build.relic[2]
        : 0,
    poison = t % 10 === 0 ? b.poison : 0;
  b.dot += burn + poison;
  const highKing = b.k === 5 && b.enemy * 2 > b.max;
  const blocked = Math.min(hit + burn, b.armor);
  b.armor -= blocked;
  b.enemy = Math.max(0, b.enemy - hit - burn + blocked - poison);
  let phase = null,
    attack = null;
  if (!b.enemy && b.k === 11 && !b.reborn) {
    b.reborn = true;
    const weak = enemyIntent(s, b).counter;
    b.enemy = Math.ceil((weak ? 0.06 : 0.15) * b.max);
    phase =
      (weak ? "Ослабленное возрождение" : "Возрождение") +
      " · +" +
      b.enemy +
      " здоровья";
  }
  if (highKing && b.enemy > 0 && b.enemy * 2 <= b.max)
    phase = "Ночь короля · проклятие +35%";
  if (b.k === 8 && b.enemy > 0 && !b.rage && b.enemy * 2 <= b.max) {
    b.rage = true;
    b.atk = Math.round(b.atk * (b.chilled ? 1.15 : 1.25));
    phase = b.chilled ? "Остывший пепел · сила +15%" : "Ярость · сила +25%";
  }
  if (b.siege && b.enemy) {
    const a = b.siege,
      changes = [];
    if (a.mask & 2 && hit > 0 && ++a.waves % 5 === 0) {
      b.armor += 18;
      changes.push("Кузницы · +18 щита");
    }
    if (a.mask & 4 && !a.storm && b.enemy * 2 <= b.max) {
      a.storm = true;
      if (b.fire || b.poison >= 4) changes.push("Буря погашена");
      else {
        b.atk = Math.round(b.atk * 1.15);
        changes.push("Буря · атака +15%");
      }
    }
    if (changes.length) phase = [phase, ...changes].filter(Boolean).join(" · ");
  }
  if (s.sea && b.enemy) {
    const notes = [];
    seaPulse(s, b, hit, notes);
    if (s.sea.cathedral) lastBell(s, b, fired, notes);
    if (notes.length) phase = [phase, ...notes].filter(Boolean).join(" · ");
  }
  b.next += slow - 1;
  if (!b.next && b.enemy) {
    attack = enemyIntent(s, b);
    ret = attack.damage;
    attack.notes = strikeEnemy(s, b, attack);
    if (s.hero === 3 && b.gift?.reserve) {
      b.shield += b.gift.reserve;
      b.gift.guard += b.gift.reserve;
      b.gift.reserve = 0;
    }
    absorb = Math.min(b.shield, ret);
    if (s.sea && absorb) b.sea.parry = true;
    if (s.hero === 1) {
      b.gift.charge = Math.min(
        b.gift.spec.limit,
        b.gift.charge + 2 + Number(absorb > 0),
      );
      b.gift.blocked = absorb;
    }
    if (b.stars?.borrowTime && absorb >= 20) {
      b.stars.borrowTime = false;
      b.deadline += 20;
      attack.notes.push("Песочные часы · +2 с");
    }
    b.shield -= absorb;
    b.hp = Math.max(0, b.hp - ret + absorb);
  }
  if (t >= b.deadline && b.enemy) b.hp = 0;
  return {
    fired,
    star,
    gift,
    hit,
    ret,
    heal,
    guard,
    absorb,
    poison,
    burn,
    blocked,
    attack,
    phase,
  };
}

function finishRound(s, win, income, id) {
  if (id !== undefined) s.perks.push(id);
  delete s.choices;
  delete s.report;
  s.gold += income;
  settleGuild(s, win);
  if (win) {
    s.round++;
    planVisit(s);
    planRoad(s);
  }
  let offers = roll(s);
  const free = offers.filter((n) => !s.shop.includes(n));
  s.shop = s.locked
    ? s.shop.map((n) => n ?? free.shift())
    : keepPinned(s, offers);
  s.locked = false;
  s.stage = "shop";
}
