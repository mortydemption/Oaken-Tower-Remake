// Combat time uses integer tenths of a second. All timers start at zero together.
const echoPower = [0, 95, 125, 155];
const items = [
  ["Огонёк", (l) => `${7 * l} урона. Поджигает цель на 3 с.`, 3, 23],
  ["Рубин", (l) => `${9 * l} урона. По горящей цели — ${18 * l}.`, 4, 28],
  [
    "Перо феникса",
    (l) => `${9 * l} урона. Лечит на ${3 * l} за каждую руну огня.`,
    5,
    38,
  ],
  ["Зенит", (l) => `${16 * l} урона. Поджигает на 5 с.`, 5, 42],
  ["Льдинка", (l) => `${7 * l} урона. Если есть щит — ${14 * l}.`, 3, 25],
  [
    "Эгида",
    (l) => `Даёт ${7 * l} щита. Остаток сохраняется до конца боя.`,
    3,
    30,
  ],
  [
    "Иней",
    (l) => `Даёт ${4 * l} щита. Бьёт на ${2 * l} за ед. щита, до ${20 * l}.`,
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
  ["Молния", (l) => `${9 * l} урона. Рядом с руной льда — ${16 * l}.`, 4, 27],
  ["Эхо", (l) => `Копирует руну слева с силой ${echoPower[l]}%.`, 4, 31],
  [
    "Гримуар",
    (l) => `${12 * l} урона. Ускоряет соседей на ${sec(12 * l)} с.`,
    4,
    40,
  ],
  [
    "Полярис",
    (l) => `${6 * l} урона за каждую школу. Даёт ${3 * l} щита.`,
    4,
    32,
  ],
];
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
];
const traits = [
  "",
  "При ударе лечится на 3",
  "Начинает с 20 щита",
  "С каждым ударом +2 силы",
  "Каждый третий удар двойной",
  "Каждый второй удар даёт 12 щита",
];
const perks = [
  ["Бастион", "Начинайте бой с 18 щита."],
  ["Натиск", "Прямой урон рун выше на 18%."],
  ["Казна", "После боя получайте ещё 3 монеты."],
  ["Живучесть", "Максимум здоровья +22."],
  ["Искры", "Первая ячейка наносит на 40% больше прямого урона."],
  ["Алхимия", "В начале боя враг получает 3 яда."],
];
function fresh() {
  return {
    round: 1,
    lives: 3,
    gold: 10,
    slots: [{ id: 0, l: 1 }, { id: 5, l: 1 }, null, null, null, null],
    shop: [12, 9, 4, 1],
    perks: [],
    locked: false,
    stage: "shop",
    speed: 1,
  };
}
const adjacent = (s, i) => [i - 1, i + 1].filter((j) => s.slots[j]);
const icy = (s, i) => adjacent(s, i).some((j) => s.slots[j].id >> 2 === 1);
function roll(s) {
  const picks = [],
    pool = items
      .map((_, id) => id)
      .filter((id) => !s.slots.some((x) => x?.id === id && x.l === 3));
  while (picks.length < 4) {
    const owned = pool.filter((id) => s.slots.some((x) => x?.id === id));
    const list = owned.length && Math.random() < 0.19 ? owned : pool;
    const id = list[Math.floor(Math.random() * list.length)];
    picks.push(id);
    pool.splice(pool.indexOf(id), 1);
  }
  return picks;
}
const limit = 400;
function setup(s) {
  const r = s.round,
    k = [1, 2, 3, 5, 4, 2, 1, 5, 3, 4, 2, 5][r - 1];
  const hp = 70 + 2 * (r - 1) + 22 * s.perks.includes(3);
  const max = Math.round(
    (48 + 28 * (r - 1) + 2.15 * r * r) * (k === 5 ? 1.17 : 1),
  );
  const delay = k === 4 ? 24 : 32;
  return {
    hp,
    top: hp,
    max,
    enemy: max,
    k,
    delay,
    next: delay,
    shield: 18 * s.perks.includes(0),
    armor: k === 2 ? 20 : 0,
    atk: Math.round((12 + 4.55 * r) * (k === 4 ? 0.69 : k === 5 ? 1.08 : 1.04)),
    turn: 0,
    fire: 0,
    poison: 3 * s.perks.includes(5),
    hits: 0,
    ready: s.slots.map((x) => (x ? items[x.id][3] : Infinity)),
    totals: s.slots.map(() => ({ damage: 0, guard: 0, heal: 0, casts: 0 })),
    dot: 0,
  };
}
function tick(s, b) {
  const t = ++b.turn;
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
  for (let i = 0; i < 6; i++)
    if (b.ready[i] === t) {
      const x = slots[i];
      b.ready[i] += items[x.id][3];
      totals[i].casts++;
      let id = x.id,
        m = x.l;
      if (id === 13) {
        const copy = slots[i - 1];
        id = copy?.id ?? -1;
        m = ((copy?.l || 0) * echoPower[m]) / 100;
      }
      fired.push({ i, id, m });
    }
  const count = (n) => slots.filter((x) => x && x.id >> 2 === n).length;
  for (const { i, id, m } of fired) {
    const power = (n) => Math.round(n * m);
    let h = 0,
      g = 0;
    switch (id) {
      case 0:
        b.fire = Math.max(b.fire, 30);
        break;
      case 2:
        h = power(3 * count(0));
        break;
      case 3:
        b.fire = Math.max(b.fire, 50);
        break;
      case 5:
        g = power(7);
        break;
      case 6:
        g = power(4);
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
        g = power(3);
        break;
      case 14:
        for (const j of adjacent(s, i))
          b.ready[j] = Math.max(t + 1, b.ready[j] - power(12));
    }
    heal += h;
    guard += g;
    totals[i].guard += g;
    totals[i].heal += h;
  }
  b.poison = Math.min(10, b.poison);
  b.shield += guard;
  heal = Math.min(heal, b.top - b.hp);
  b.hp += heal;
  for (const { i, id, m } of fired) {
    let n = 0;
    switch (id) {
      case 0:
        n = 7;
        break;
      case 1:
        n = b.fire ? 18 : 9;
        break;
      case 2:
        n = 9;
        break;
      case 3:
        n = 16;
        break;
      case 4:
        n = b.shield ? 14 : 7;
        break;
      case 6:
        n = 2 * Math.min(10, b.shield);
        break;
      case 7:
        n = 10;
        break;
      case 10:
        n = 6 + 2 * b.poison;
        break;
      case 12:
        n = icy(s, i) ? 16 : 9;
        break;
      case 14:
        n = 12;
        break;
      case 15:
        n = 6 * new Set(slots.filter(Boolean).map((x) => x.id >> 2)).size;
    }
    const damage = Math.round(
      n *
        m *
        (1 + 0.18 * s.perks.includes(1)) *
        (!i && s.perks.includes(4) ? 1.4 : 1),
    );
    hit += damage;
    totals[i].damage += damage;
  }
  const burn = t % 10 === 0 && b.fire ? 3 : 0,
    poison = t % 10 === 0 ? b.poison : 0;
  b.dot += burn + poison;
  const blocked = Math.min(hit + burn, b.armor);
  b.armor -= blocked;
  b.enemy = Math.max(0, b.enemy - hit - burn + blocked - poison);
  b.next += slow - 1;
  if (!b.next && b.enemy) {
    b.next = b.delay;
    b.hits++;
    ret = b.atk * (b.k === 4 && b.hits % 3 === 0 ? 2 : 1);
    absorb = Math.min(b.shield, ret);
    b.shield -= absorb;
    b.hp = Math.max(0, b.hp - ret + absorb);
    if (b.k === 1) b.enemy = Math.min(b.max, b.enemy + 3);
    if (b.k === 3) b.atk += 2;
    if (b.k === 5 && b.hits % 2 === 0) b.armor += 12;
  }
  if (t >= limit && b.enemy) b.hp = 0;
  return { fired, hit, ret, heal, guard, absorb, poison, burn, blocked };
}
