const items = [
  ["Огонёк", "8 урона. Поджигает врага на 3 такта.", 3],
  ["Рубин", "9 урона. Вдвое больше по горящей цели.", 4],
  ["Перо феникса", "6 урона и 5 лечения за каждую огненную руну.", 5],
  ["Зенит", "Продлевает горение на 6 тактов. 12 урона.", 5],
  ["Льдинка", "7 урона и ещё столько же, если есть щит.", 3],
  ["Эгида", "Даёт 9 щита до конца боя.", 3],
  ["Иней", "5 щита и 4 урона за каждую ед. щита (до 8).", 6],
  ["Часы", "7 урона. Задерживают удар на 1 такт раз за круг.", 6],
  ["Росток", "Лечит на 6. Даёт 3 яда, если здоровье полное.", 3],
  ["Зелье яда", "Добавляет 2 яда до конца боя.", 4],
  ["Колючка", "6 урона и ещё 3 за каждый яд.", 4],
  ["Клевер", "4 лечения и 4 щита за каждую руну леса.", 5],
  ["Молния", "10 урона. Ещё 10 сразу после ледяной руны.", 4],
  ["Эхо", "Повторяет руну слева с силой 75%. Кроме Эха.", 6],
  ["Гримуар", "Усиливает следующую руну на 80%.", 5],
  ["Полярис", "5 урона за каждую разную школу на поясе.", 5],
];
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
  ["Искры", "Первый такт каждого круга вдвое сильнее."],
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
function roll(s) {
  let picks = [],
    pool = items.map((_, i) => i);
  while (picks.length < 4) {
    let owned = pool.filter((id) =>
      s.slots.some((x) => x && x.id === id && x.l < 3),
    );
    let list = owned.length && Math.random() < 0.18 ? owned : pool;
    let id = list[Math.floor(Math.random() * list.length)];
    picks.push(id);
    pool.splice(pool.indexOf(id), 1);
  }
  return picks;
}
function setup(s) {
  let r = s.round,
    k = [1, 2, 3, 5, 4, 2, 1, 5, 3, 4, 2, 5][(r - 1) % 12];
  let hp = 70 + 2 * (r - 1) + 22 * s.perks.includes(3),
    max = Math.round((34 + (r - 1) * 20 + r * r * 3.1) * (k === 5 ? 1.23 : 1));
  return {
    hp,
    top: hp,
    max,
    enemy: max,
    k,
    shield: 18 * s.perks.includes(0),
    armor: k === 2 ? 20 : 0,
    atk: Math.round((10 + 4.7 * r) * (k === 4 ? 0.74 : k === 5 ? 1.08 : 1)),
    delay: k === 4 ? 4 : 5,
    next: k === 4 ? 4 : 5,
    turn: 0,
    fire: 0,
    poison: 3 * s.perks.includes(5),
    hits: 0,
    amp: 1,
    slow: false,
  };
}
function tick(s, b) {
  let i = b.turn++ % 6,
    x = s.slots[i],
    left = s.slots[i - 1],
    hit = 0,
    ret = 0,
    heal = 0,
    guard = 0;
  if (!i) b.slow = false;
  function cast(id, m) {
    const count = (n) => s.slots.filter((a) => a && a.id >> 2 === n).length;
    const power = (n) => Math.round(n * m);
    const damage = (n) =>
      (hit += Math.round(n * m * (1 + 0.18 * s.perks.includes(1))));
    switch (id) {
      case 0:
        damage(8);
        b.fire += 3;
        break;
      case 1:
        damage(b.fire ? 18 : 9);
        break;
      case 2:
        damage(6);
        heal = power(5 * count(0));
        break;
      case 3:
        b.fire += 6;
        damage(12);
        break;
      case 4:
        damage(b.shield ? 14 : 7);
        break;
      case 5:
        guard = power(9);
        break;
      case 6:
        guard = power(5);
        damage(4 * Math.min(8, b.shield + guard));
        break;
      case 7:
        damage(7);
        if (!b.slow) {
          b.next++;
          b.slow = true;
        }
        break;
      case 8:
        heal = power(6);
        if (b.hp === b.top) b.poison += power(3);
        break;
      case 9:
        b.poison += power(2);
        break;
      case 10:
        damage(6 + 3 * b.poison);
        break;
      case 11:
        guard = heal = power(4 * count(2));
        break;
      case 12:
        damage(left && left.id >> 2 === 1 ? 20 : 10);
        break;
      case 13:
        if (left && left.id !== 13) cast(left.id, m * 0.75 * left.l);
        break;
      case 14:
        b.amp = 1 + 0.8 * m;
        break;
      case 15:
        damage(5 * new Set(s.slots.filter(Boolean).map((a) => a.id >> 2)).size);
    }
  }
  let amp = b.amp;
  b.amp = 1;
  if (x) cast(x.id, x.l * amp * (!i && s.perks.includes(4) ? 2 : 1));
  if (b.fire) {
    hit += 3;
    b.fire--;
  }
  b.poison = Math.min(b.poison, 8);
  let block = Math.min(hit, b.armor);
  b.armor -= block;
  b.enemy = Math.max(0, b.enemy - hit + block - b.poison);
  b.shield += guard;
  b.hp = Math.min(b.top, b.hp + heal);
  if (--b.next <= 0 && b.enemy > 0) {
    b.next = b.delay;
    b.hits++;
    ret = b.atk * (b.k === 4 && b.hits % 3 === 0 ? 2 : 1);
    let absorb = Math.min(b.shield, ret);
    b.shield -= absorb;
    b.hp = Math.max(0, b.hp - ret + absorb);
    if (b.k === 1) b.enemy = Math.min(b.max, b.enemy + 3);
    if (b.k === 3) b.atk += 2;
    if (b.k === 5 && b.hits % 2 === 0) b.armor += 12;
  }
  if (b.turn >= 60 && b.enemy) b.hp = 0;
  return { i, hit: hit + b.poison, ret, heal, guard };
}
