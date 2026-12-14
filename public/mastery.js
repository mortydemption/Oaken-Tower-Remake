// A column is a coherent build. Each row is an independent choice.
const ranks = [1, 4, 8];
const callings = [
  {
    name: "Звездопад",
    resource: "Искры",
    color: "#c9acff",
    limit: 6,
    rule: "Начинает с одной искрой. Каждая руна даёт искру, первая руна каждой школы за бой даёт ещё одну.",
    base: "12 урона",
    hint: "Смешайте школы для быстрого старта или соберите резонанс для затяжного боя.",
    paths: ["Спектр", "Солнце", "Время"],
    tiers: [
      [
        ["Призма", "Ещё 3 урона за каждую школу в сборке."],
        ["Костёр", "Поджог на 2 с. Если цель уже горит, ещё 6 урона."],
        ["Песочные часы", "Ускорьте все руны на 0,1 с."],
      ],
      [
        ["Созвездие", "При трёх школах верните 1 искру."],
        ["Тепло", "Если цель горит, получите 5 ед. щита."],
        ["Отсрочка", "Каждый второй звездопад задерживает атаку на 0,1 с."],
      ],
      [
        [
          "Северное сияние",
          "Щит за каждую школу равен 2. При четырёх школах ещё 8 урона.",
        ],
        ["Сверхновая", "Ещё 10 урона. При резонансе огня вместо этого 18."],
        [
          "Второй круг",
          "Каждый второй звездопад ускоряет все ячейки на 0,8 с.",
        ],
      ],
    ],
  },
  {
    name: "Воздаяние",
    resource: "Клятва",
    color: "#ffcf79",
    limit: 5,
    rule: "За удар врага получите 2 заряда и ещё 1, если щит принял хотя бы часть урона. Срабатывание брони даёт 1 заряд.",
    base: "11 ед. урона и 3 щита",
    hint: "Броня ускоряет ответ. Попробуйте отдать часть ячеек оружию для натиска.",
    paths: ["Бастион", "Кара", "Милость"],
    tiers: [
      [
        ["Заслон", "Если щит ещё держится, ещё 5 ед. щита. Иначе 4."],
        ["Выпад", "Ещё 3 урона за оружие, до 9."],
        ["Обет", "Восстановите 3 здоровья."],
      ],
      [
        ["Ответ", "Ещё половина последнего поглощённого урона, до 10."],
        ["Строй", "Ускорьте верхний ряд на 0,3 с."],
        ["Убежище", "При здоровье ниже половины ещё 5 ед. щита."],
      ],
      [
        ["Башня", "Ещё 4 урона за предмет брони, до 16."],
        [
          "Приговор",
          "Ещё 10 урона. Против цели с половиной здоровья или меньше вместо этого 20.",
        ],
        [
          "Преображение",
          "Превратите 5 ед. избыточного лечения от предметов в 12 урона за одно воздаяние.",
        ],
      ],
    ],
  },
  {
    name: "Соколиный залп",
    resource: "Метки",
    color: "#8ce9bf",
    limit: 6,
    rule: "Начинает с одной меткой. Дальний бой даёт 2 метки. Смена ряда срабатываний даёт 1. При одновременном срабатывании обоих рядов смена засчитывается один раз.",
    base: "20 урона и 3 щита, первый залп даёт ещё 7 ед. щита",
    hint: "Разнесите быстрые предметы по разным рядам. Для частых залпов подойдут луки, арбалеты и пращи.",
    paths: ["Сокол", "Гадюка", "Ветер"],
    tiers: [
      [
        ["Оперение", "Ещё 4 урона за дальнобойный предмет, до 12."],
        ["Жало", "Добавьте 1 дозу яда до обычного предела."],
        ["Перекат", "Добавьте 1 к щиту."],
      ],
      [
        ["Дуплет", "Ускорьте дальнобойные предметы на 0,5 с."],
        ["Засада", "Ещё 1 ед. урона за каждую дозу яда."],
        ["Попутный ветер", "Ускорьте нижний ряд на 0,3 с."],
      ],
      [
        ["Когти", "Каждый второй залп наносит ещё 26 урона."],
        [
          "Экстракт",
          "При 5 дозах яда восстановите 6 здоровья и нанесите ещё 6 урона.",
        ],
        ["Смена позиции", "После залпа сохраните 2 метки и получите 2 щита."],
      ],
    ],
  },
];
function validTalents(a) {
  return (
    a.talents == null ||
    (Array.isArray(a.talents) &&
      a.talents.length === 3 &&
      a.talents.every((n) => Number.isInteger(n) && n >= 0 && n < 3))
  );
}
function initGift(s) {
  if (s.hero == null) return null;
  const spec = callings[s.hero];
  return {
    spec,
    picks: ranks.map((r, i) => (s.round >= r ? (s.talents?.[i] ?? 0) : -1)),
    charge: s.hero === 1 || s.hero === 3 ? 0 : 1,
    next: 0,
    seen: 0,
    row: -1,
    count: 0,
    damage: 0,
    guard: 0,
    heal: 0,
    blocked: 0,
    surplus: 0,
  };
}
function invoke(s, b, fired) {
  const g = b.gift,
    h = s.hero;
  if (!g) return null;
  if (h === 3) return tideGift(s, b, fired);
  const {
    spec,
    picks: [a, c, d],
  } = g;
  if (h === 0) {
    for (const { id } of fired) {
      const k = school(id);
      if (k < 0) continue;
      g.charge += g.seen & (1 << k) ? 1 : 2;
      g.seen |= 1 << k;
    }
  } else if (h === 1) {
    for (const { id } of fired) if (armour(id)) g.charge++;
  } else {
    let rows = 0;
    for (const { id, i } of fired) {
      if (ranged(id)) g.charge += 2;
      rows |= i < 4 ? 1 : 2;
    }
    if (rows) {
      if (rows === 3 || (g.row !== -1 && g.row !== rows)) g.charge++;
      g.row = rows === 3 ? (g.row === 2 ? 1 : 2) : rows;
    }
  }
  g.charge = Math.min(g.charge, spec.limit);
  if (g.charge < spec.limit || b.turn < g.next) return null;
  g.next = b.turn + 26;
  g.charge = 0;
  g.count++;
  let damage = [12, 11, 20][h],
    guard = h === 0 ? 0 : 3,
    heal = 0;
  const notes = [];
  function haste(filter, n) {
    let changed = 0;
    s.slots.forEach((x, i) => {
      if (!x || !filter(x.id, i)) return;
      const old = b.ready[i];
      b.ready[i] = Math.min(
        old,
        Math.max(
          b.turn + 1,
          b.lastCast[i] + Math.ceil(items[x.id][3] / 2),
          old - n,
        ),
      );
      if (b.ready[i] < old) changed++;
    });
    if (changed) notes.push("ускорено · " + changed);
  }
  const count = (fn) => s.slots.filter((x) => x && fn(x.id)).length;
  if (h === 0) {
    const schools = b.build.schools;
    if (a === 0) damage += 3 * schools;
    if (a === 1) {
      if (b.fire) damage += 6;
      b.fire = Math.max(20, b.fire);
      notes.push("поджог");
    }
    if (a === 2) haste((id) => school(id) >= 0, 1);
    if (c === 0 && schools >= 3) g.charge++;
    if (c === 1 && b.fire) guard += 5;
    if (c === 2 && g.count % 2 === 0) {
      b.next += 1;
      notes.push("задержка 0,1 с");
    }
    if (d === 0) {
      guard += 2 * schools;
      if (schools === 4) damage += 8;
    }
    if (d === 1) damage += b.harmony[0] ? 18 : 10;
    if (d === 2 && g.count % 2 === 0) haste(() => true, 8);
  } else if (h === 1) {
    if (a === 0) guard += b.shield ? 5 : 4;
    if (a === 1) damage += Math.min(9, count(weapon) * 3);
    if (a === 2) heal += 3;
    if (c === 0) damage += Math.min(10, Math.floor(g.blocked / 2));
    if (c === 1) haste((_, i) => i < 4, 3);
    if (c === 2 && b.hp * 2 < b.top) guard += 5;
    if (d === 0) damage += Math.min(16, count(armour) * 4);
    if (d === 1) damage += b.enemy * 2 <= b.max ? 20 : 10;
    if (d === 2 && g.surplus >= 5) {
      damage += 12;
      g.surplus -= 5;
      notes.push("преображение");
    }
  } else {
    if (g.count === 1) guard += 7;
    if (a === 0) damage += Math.min(12, 4 * count(ranged));
    if (a === 1 && b.poison < (b.harmony[2] ? 12 : 10)) {
      b.poison++;
      notes.push("яд +1");
    }
    if (a === 2) guard += 1;
    if (c === 0) haste(ranged, 5);
    if (c === 1) damage += b.poison;
    if (c === 2) haste((_, i) => i >= 4, 3);
    if (d === 0 && g.count % 2 === 0) damage += 26;
    if (d === 1 && b.poison >= 5) {
      heal += 6;
      damage += 6;
    }
    if (d === 2) {
      g.charge += 2;
      guard += 2;
    }
  }
  heal = Math.min(heal, b.top - b.hp);
  g.damage += damage;
  g.guard += guard;
  g.heal += heal;
  return { damage, guard, heal, notes };
}
