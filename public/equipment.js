// Entries 32–47 are weapons, 48–63 are armour, 64–79 are passive relics.
items.push(
  [
    "Стальной меч",
    (l) => l * 11 + " урона. Рядом со щитом ещё " + l * 6 + ".",
    3,
    27,
  ],
  ["Топор", (l) => l * 17 + " урона. Вдвое больше по вражескому щиту.", 4, 35],
  [
    "Кинжал",
    (l) => l * 6 + " урона. По отравленной цели ещё " + l * 5 + ".",
    3,
    16,
  ],
  [
    "Охотничий лук",
    (l) => l * 10 + " урона. В верхнем ряду ещё " + l * 6 + ".",
    4,
    30,
  ],
  [
    "Копьё",
    (l) => l * 11 + " урона. Ещё " + l * 4 + " за каждую броню в столбце.",
    3,
    25,
  ],
  [
    "Боевой молот",
    (l) => l * 22 + " урона. Отсрочка атаки врага на 0,4 с.",
    5,
    46,
  ],
  [
    "Рапира",
    (l) => l * 9 + " урона. Каждый третий выпад наносит " + l * 27 + ".",
    4,
    22,
  ],
  [
    "Арбалет",
    (l) => l * 20 + " урона. Рядом с колчаном ещё " + l * 15 + ".",
    4,
    37,
  ],
  ["Булава", (l) => l * 12 + " урона и " + l * 4 + " щита.", 4, 30],
  [
    "Парные клинки",
    (l) => l * 7 + " урона. Ещё " + l * 4 + " за соседнее оружие.",
    5,
    20,
  ],
  ["Сабля", (l) => l * 10 + " урона. Вдвое больше под защитой щита.", 4, 27],
  ["Праща", (l) => l * 5 + " урона. После 5 с боя ещё " + l * 4 + ".", 3, 15],
  [
    "Алебарда",
    (l) => l * 13 + " урона и ещё " + l * 3 + " за каждого соседа.",
    4,
    35,
  ],
  [
    "Секира",
    (l) => l * 20 + " урона. Вдвое больше при здоровье врага ниже 35%.",
    5,
    39,
  ],
  [
    "Дубовый посох",
    (l) => l * 6 + " урона и ещё " + l * 6 + " за соседнюю руну.",
    4,
    29,
  ],
  [
    "Двуручный меч",
    (l) => l * 26 + " урона. Если другого оружия нет, ещё " + l * 16 + ".",
    6,
    48,
  ],
  ["Шлем", (l) => l * 6 + " щита. В первом ряду ещё " + l * 3 + ".", 3, 31],
  [
    "Кольчуга",
    (l) => l * 6 + " щита и ещё " + l * 2 + " за каждое оружие.",
    4,
    39,
  ],
  [
    "Наручи",
    (l) => l * 4 + " щита. Соседнее оружие заряжается на 0,6 с быстрее.",
    3,
    27,
  ],
  [
    "Поножи",
    (l) => l * 5 + " щита. В нижнем ряду лечат на " + l * 3 + ".",
    3,
    30,
  ],
  [
    "Дубовый щит",
    (l) => l * 8 + " щита. Активирует бонус соседнего меча.",
    3,
    32,
  ],
  [
    "Кираса",
    (l) => l * 12 + " щита. В первом ряду в начале боя ещё " + l * 9 + ".",
    5,
    45,
  ],
  [
    "Перчатки",
    (l) => l * 5 + " щита. Наносят " + l * 3 + " урона за соседнее оружие.",
    4,
    28,
  ],
  ["Сапоги", (l) => l * 4 + " щита. Ускоряют предмет над собой на 1 с.", 4, 28],
  [
    "Мантия",
    (l) => l * 3 + " лечения и " + l * 3 + " щита за соседнюю руну.",
    4,
    32,
  ],
  [
    "Колчан",
    (l) => l * 6 + " урона. Ускоряет луки, арбалеты и пращи на 0,8 с.",
    3,
    23,
  ],
  ["Пояс", (l) => l * 3 + " щита за каждую разную категорию в сетке.", 4, 29],
  [
    "Крылатый шлем",
    (l) => l * 5 + " щита и " + l * 2 + " урона за каждую броню.",
    5,
    33,
  ],
  [
    "Стёганка",
    (l) => l * 5 + " лечения. При полном здоровье даёт " + l * 7 + " щита.",
    3,
    28,
  ],
  [
    "Наплечники",
    (l) =>
      l * 6 +
      " щита и " +
      l * 3 +
      " урона за каждый удар врага, до " +
      l * 12 +
      ".",
    5,
    36,
  ],
  [
    "Баклер",
    (l) => l * 4 + " щита и " + l * 4 + " урона. Считается щитом.",
    3,
    21,
  ],
  [
    "Латы",
    (l) => l * 15 + " щита. При здоровье ниже половины лечат на " + l * 9 + ".",
    6,
    52,
  ],
  [
    "Сердце льва",
    (l) => "Оружие наносит на " + 12 * l + "% больше прямого урона.",
    5,
    0,
  ],
  [
    "Хронометр",
    (l) => "В начале боя все таймеры короче на " + sec(5 * l) + " с.",
    4,
    0,
  ],
  ["Фонарь", (l) => "Горение наносит ещё " + 2 * l + " урона в секунду.", 4, 0],
  [
    "Кубок жизни",
    (l) => "Каждый третий удар оружия лечит на " + l * 5 + ".",
    5,
    0,
  ],
  [
    "Компас",
    (l) => "Прямой урон крайних столбцов выше на " + l * 16 + "%.",
    5,
    0,
  ],
  [
    "Диадема",
    (l) => "Максимум здоровья +" + l * 5 + " за каждую школу рун.",
    4,
    0,
  ],
  [
    "Боевой рог",
    (l) => "Первый удар каждого оружия наносит ещё " + l * 10 + " урона.",
    4,
    0,
  ],
  ["Эликсир", (l) => "В начале боя накладывает " + l * 3 + " яда.", 4, 0],
  [
    "Череп ворона",
    (l) =>
      "Прямой урон по врагу с менее чем 40% здоровья выше на " + l * 28 + "%.",
    5,
    0,
  ],
  [
    "Кости судьбы",
    (l) => "Каждое четвёртое срабатывание предмета даёт " + l * 3 + " щита.",
    4,
    0,
  ],
  [
    "Подзорная труба",
    (l) => "Луки, арбалеты и пращи наносят на " + l * 30 + "% больше урона.",
    4,
    0,
  ],
  [
    "Весы",
    (l) => "В начале боя +" + l * 4 + " щита за каждый предмет брони.",
    4,
    0,
  ],
  ["Шкатулка", (l) => "После боя получите ещё " + l * 2 + " монеты.", 4, 0],
  ["Солнечный диск", (l) => "Прямой урон рун выше на " + l * 14 + "%.", 5, 0],
  [
    "Идол дракона",
    (l) =>
      "Каждый удар оружия продлевает горение на " +
      sec(l * 6) +
      " с или поджигает цель.",
    6,
    0,
  ],
  [
    "Малый мир",
    (l) => "Все три категории в сетке дают +" + l * 13 + "% к прямому урону.",
    5,
    0,
  ],
);
const guardRate = (gear) => Math.min(1, 2.68 / Math.max(1, gear));
const ranged = (id) => [35, 39, 43].includes(id);
const weapon = (id) => id >= 32 && id < 48;
const armour = (id) => id >= 48 && id < 64;
const category = (id) => (id < 32 ? 0 : 1 + Math.floor((id - 32) / 16));
const groups = ["Руна", "Оружие", "Броня", "Артефакт"];
const hues = ["#c6b0ed", "#ffbb72", "#87cfea", "#f3d680"];
const hue = (id) => (id < 32 ? colors[school(id)] : hues[category(id)]);
const itemTag = (id) => (id < 32 ? schools[school(id)] : groups[category(id)]);
const relicLevel = (s, id) => s.relics?.find((x) => x?.id === id)?.l || 0;
const near = (s, i, test) => adjacent(s, i).filter((j) => test(s.slots[j].id));
const synergies = [
  [
    "Пылающая сталь",
    (id) => weapon(id),
    [0, 3, 17],
    "Оружие рядом с источником огня наносит на 20% больше урона горящей цели.",
  ],
  [
    "Змеиный зуб",
    (id) => [34, 36, 43].includes(id),
    [9, 24],
    "Кинжал, копьё или праща рядом с ядом накладывают ещё 1 яд при ударе.",
  ],
  [
    "Ледяная стена",
    armour,
    [4, 5, 6, 20, 21, 22, 23],
    "Броня рядом со льдом даёт ещё 1 щит при срабатывании.",
  ],
  [
    "Громовой залп",
    ranged,
    [12, 31],
    "Стрелковое оружие рядом с молнией наносит ещё 6 урона.",
  ],
  [
    "Двойная кромка",
    (id) => [32, 42, 38].includes(id),
    [34, 41],
    "Меч, сабля или рапира рядом с кинжалом или парными клинками наносят на 18% больше урона.",
  ],
  [
    "Лесная стража",
    armour,
    [8, 11, 26],
    "Броня рядом с ростком, клевером или яблоком лечит на 2 при срабатывании.",
  ],
  [
    "Солнечная печать",
    (id) => id < 32,
    [46],
    "Руны рядом с дубовым посохом наносят на 15% больше прямого урона.",
  ],
  [
    "Меч и щит",
    (id) => id === 32,
    [52, 62, 5],
    "Стальной меч получает бонус от щита.",
  ],
  [
    "Меткий глаз",
    (id) => id === 39,
    [57],
    "Арбалет получает бонус от колчана.",
  ],
  [
    "Заряд бури",
    (id) => id === 12,
    [4, 5, 6, 7, 20, 21, 22, 23],
    "Молния получает бонус от соседней руны льда.",
  ],
];
function links(s) {
  const list = [];
  s.slots.forEach((x, i) => {
    if (!x) return;
    synergies.forEach(([title, test, partners, desc], k) => {
      if (!test(x.id) || (synergies[k][5] && !relicLevel(s, synergies[k][5])))
        return;
      const others = near(s, i, (id) => partners.includes(id));
      const element = synergies[k][6];
      if (element != null) {
        const runes = near(s, i, (n) => school(n) === element);
        if (!others.length || !runes.length) return;
        others.push(...runes);
      }
      if (others.length) list.push({ title, i, others, desc, k });
    });
  });
  return list;
}
function prepareBuild(s) {
  const ids = s.slots.filter(Boolean).map((x) => x.id);
  const buffs = Array.from({ length: s.slots.length }, () => new Set());
  for (const link of links(s)) buffs[link.i].add(link.k);
  return {
    hero: s.hero,
    arms: ids.filter(weapon).length,
    gear: ids.filter(armour).length,
    types: new Set(ids.map(category)).size,
    schools: new Set(ids.filter((id) => id < 32).map(school)).size,
    buffs,
    relic: Array.from({ length: 16 }, (_, i) => relicLevel(s, i + 64)),
    counters: [],
    strikes: 0,
    triggers: 0,
  };
}
function equipCast(s, b, event) {
  const { id, i, m } = event,
    { arms, gear, types, buffs, relic } = b.build;
  const power = (n) => Math.round(n * m);
  const neighbours = adjacent(s, i),
    armCount = near(s, i, weapon).length;
  let n = 0,
    g = 0,
    h = 0,
    slow = 0,
    extra = 0;
  function hasten(j, t) {
    const x = s.slots[j];
    if (!x || i === j) return;
    b.ready[j] = Math.max(
      b.turn + 1,
      b.lastCast[j] + Math.ceil(items[x.id][3] / 2),
      b.ready[j] - t,
    );
  }
  switch (id) {
    case 32:
      n = buffs[i].has(7) ? 17 : 11;
      break;
    case 33:
      n = 17;
      break;
    case 34:
      n = b.poison ? 11 : 6;
      break;
    case 35:
      n = i < 4 ? 16 : 10;
      break;
    case 36:
      n = 11 + (armour(s.slots[i ^ 4]?.id) ? 4 : 0);
      break;
    case 37:
      n = 22;
      slow = 4;
      break;
    case 38:
      n = b.totals[i].casts % 3 === 0 ? 27 : 9;
      break;
    case 39:
      n = buffs[i].has(8) ? 35 : 20;
      break;
    case 40:
      n = 12;
      g = 4;
      break;
    case 41:
      n = 7 + 4 * armCount;
      break;
    case 42:
      n = b.shield ? 20 : 10;
      break;
    case 43:
      n = b.turn >= 50 ? 9 : 5;
      break;
    case 44:
      n = 13 + 3 * neighbours.length;
      break;
    case 45:
      n = b.enemy < b.max * 0.35 ? 40 : 20;
      break;
    case 46:
      n = 6 + 6 * near(s, i, (id) => id < 32).length;
      break;
    case 47:
      n = arms === 1 ? 42 : 26;
      break;
    case 48:
      g = i < 4 ? 9 : 6;
      break;
    case 49:
      g = 6 + arms * 2;
      break;
    case 50:
      g = 4;
      near(s, i, weapon).forEach((j) => hasten(j, 6));
      break;
    case 51:
      g = 5;
      if (i >= 4) h = 3;
      break;
    case 52:
      g = 8;
      break;
    case 53:
      g = 12;
      break;
    case 54:
      g = 5;
      n = armCount * 3;
      break;
    case 55:
      g = 4;
      if (i >= 4) hasten(i - 4, 10);
      break;
    case 56:
      h = 3;
      g = 3 * near(s, i, (id) => id < 32).length;
      break;
    case 57:
      n = 6;
      s.slots.forEach((x, j) => {
        if (ranged(x?.id)) hasten(j, 8);
      });
      break;
    case 58:
      g = types * 3;
      break;
    case 59:
      g = 5;
      n = gear * 2;
      break;
    case 60:
      if (b.hp === b.top) g = 7;
      else h = 5;
      break;
    case 61:
      g = 6;
      n = Math.min(12, b.hits * 2);
      break;
    case 62:
      g = n = 4;
      break;
    case 63:
      g = 15;
      if (b.hp * 2 < b.top) h = 9;
      break;
  }
  if (weapon(id)) {
    if (++b.build.strikes % 3 === 0) extra = 5 * relic[3];
    if (relic[14]) b.fire += 6 * relic[14];
    if (buffs[i].has(1)) b.poison++;
  }
  const path =
    weapon(id) ||
    (id >= 0 &&
      id < 32 &&
      (buffs[i].size || (!arms && i === 0 && s.unique != null)))
      ? resolvePaths(s, b, event, hasten)
      : { add: 0, boost: 0, slow: 0, guard: 0, heal: 0 };
  const dice = ++b.build.triggers % 4 === 0 ? 3 * relic[9] : 0;
  if (b.onTrigger) {
    if (extra) b.onTrigger(-67, i, "лечение +" + extra);
    if (dice) b.onTrigger(-73, i, "щит +" + dice);
    if (weapon(id) && relic[14])
      b.onTrigger(-78, i, "огонь +" + sec(6 * relic[14]) + " с");
    if (weapon(id) && buffs[i].has(1)) b.onTrigger(1, i, "яд +1");
    if (buffs[i].has(2)) b.onTrigger(2, i, "щит +1");
    if (buffs[i].has(5)) b.onTrigger(5, i, "лечение +2");
    if (id === 32 && buffs[i].has(7)) b.onTrigger(7, i, "базовый урон +6");
    if (id === 39 && buffs[i].has(8)) b.onTrigger(8, i, "базовый урон +15");
  }
  return {
    n,
    path,
    g:
      path.guard +
      Math.round(power(g) * guardRate(gear)) +
      dice +
      (buffs[i].has(2) ? 1 : 0),
    h: path.heal + power(h) + extra + (buffs[i].has(5) ? 2 : 0),
    slow: slow + path.slow,
  };
}
function directPower(b, i, id, n, m, path) {
  const { types, buffs, relic } = b.build;
  const tag = buffs[i];
  let plus = 0,
    boost =
      b.build.hero === 0 && id >= 0 && id < 32
        ? 8
        : b.build.hero === 2 && ranged(id)
          ? 18
          : 0;
  if (weapon(id)) {
    boost += relic[0] * 12;
    if (b.totals[i].casts === 1) plus += relic[6] * 10;
  }
  if (tag.has(0) && b.fire) boost += 20;
  if (tag.has(3)) plus += 6;
  if (tag.has(4)) boost += 18;
  if (tag.has(6)) boost += 15;
  if (i % 4 === 0 || i % 4 === 3) boost += relic[4] * 16;
  if (b.enemy < 0.4 * b.max) boost += relic[8] * 28;
  if (ranged(id)) boost += relic[10] * 30;
  if (id >= 0 && id < 32) boost += relic[13] * 14;
  if (types === 3) boost += relic[15] * 13;
  if (b.onTrigger && n * m + plus + path.add > 0) {
    if (tag.has(0) && b.fire) b.onTrigger(0, i, "сила +20%");
    if (tag.has(3)) b.onTrigger(3, i, "урон +6");
    if (tag.has(4)) b.onTrigger(4, i, "сила +18%");
    if (tag.has(6)) b.onTrigger(6, i, "сила +15%");
    if (id === 12 && tag.has(9)) b.onTrigger(9, i, "базовый урон +6");
    const bonus = (j, amount) => {
      if (relic[j]) b.onTrigger(-64 - j, i, "сила +" + amount * relic[j] + "%");
    };
    if (weapon(id)) {
      bonus(0, 12);
      if (b.totals[i].casts === 1 && relic[6])
        b.onTrigger(-70, i, "урон +" + 10 * relic[6]);
    }
    if (i % 4 === 0 || i % 4 === 3) bonus(4, 16);
    if (b.enemy < 0.4 * b.max) bonus(8, 28);
    if (ranged(id)) bonus(10, 30);
    if (id >= 0 && id < 32) bonus(13, 14);
    if (types === 3) bonus(15, 13);
  }
  return (n * m + plus + path.add) * (1 + (boost + path.boost) / 100);
}
function migrate(s) {
  s.slots = Array.from({ length: 8 }, (_, i) => s.slots[i] || null);
  s.relics ??= [null, null];
  if (s.shop.length === 4) s.shop.push(64);
  return s;
}

const heroes = [
  {
    name: "Альден",
    role: "Чародей",
    skill: "+8% к прямому урону рун",
    atlas: "cast",
    kit: [32, 52, 0],
  },
  {
    name: "Роланд",
    role: "Паладин",
    skill: "+14 щита в начале боя",
    atlas: "knight",
    kit: [32, 52, 12],
  },
  {
    name: "Эйра",
    role: "Следопыт",
    skill: "+18% к урону луков, арбалетов и пращей",
    atlas: "ranger",
    kit: [39, 57, 15],
  },
];

function embark(i, shuffle = false) {
  const game = fresh();
  game.hero = i;
  heroes[i].kit.forEach((id, j) => (game.slots[[0, 1, 4][j]].id = id));
  if (shuffle) game.shop = roll(game);
  return game;
}
