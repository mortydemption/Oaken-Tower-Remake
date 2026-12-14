// A route keeps its first constellation and adds one law at each chapter gate.
const skies = [
  {
    name: "Молот",
    tone: "#ffc17e",
    price: "Враг начинает со щитом в 10% здоровья.",
    gift: "Каждое третье срабатывание оружия наносит 12 урона плюс 2 за раунд. Счётчик общий.",
    hint: "Поставьте несколько быстрых оружий.",
    shape: [
      [18, 32],
      [37, 12],
      [79, 39],
      [64, 59],
      [18, 32],
      [43, 47],
      [20, 81],
      [31, 89],
      [54, 53],
    ],
  },
  {
    name: "Феникс",
    tone: "#ff9679",
    price: "В начале боя потеряйте 18% здоровья.",
    gift: "Один раз за бой при здоровье не выше половины восстановите 24 здоровья и подожгите врага на 5 с. Смертельный удар не пережить.",
    hint: "Щит поможет пережить тяжёлый удар.",
    shape: [
      [49, 72],
      [32, 46],
      [10, 39],
      [5, 12],
      [40, 33],
      [50, 20],
      [60, 33],
      [95, 12],
      [90, 39],
      [68, 46],
      [49, 72],
      [53, 94],
    ],
  },
  {
    name: "Змея",
    tone: "#9deb9e",
    price: "У врага на 7% больше здоровья.",
    gift: "Начните с 2 дозами яда у врага. Каждые 2 с, пока цель горит и отравлена, нанесите ещё 2 урона за дозу.",
    hint: "Чередуйте огненные и лесные руны.",
    shape: [
      [20, 85],
      [60, 88],
      [80, 69],
      [65, 54],
      [32, 48],
      [19, 30],
      [36, 14],
      [64, 18],
      [78, 9],
      [91, 24],
      [70, 33],
      [64, 18],
    ],
  },
  {
    name: "Близнецы",
    tone: "#90d7ff",
    price: "Первая зарядка нижнего ряда дольше на 0,5 с.",
    gift: "Два предмета в столбце, сработавшие в пределах 0,5 с, наносят 8 урона и дают 1 ед. щита. Каждое срабатывание участвует один раз.",
    hint: "Сверяйте таймеры предметов по вертикали.",
    shape: [
      [14, 83],
      [30, 56],
      [26, 29],
      [38, 10],
      [26, 29],
      [8, 39],
      [26, 29],
      [50, 46],
      [74, 29],
      [62, 10],
      [74, 29],
      [92, 39],
      [74, 29],
      [70, 56],
      [86, 83],
    ],
  },
  {
    name: "Олень",
    tone: "#b1edcf",
    price: "Удары врага сильнее на 5%.",
    gift: "Каждые 2 с превратите до 8 ед. избыточного лечения от предметов в щит. Неиспользованный запас остаётся до конца боя.",
    hint: "Лечение на полном здоровье теперь полезно.",
    shape: [
      [5, 12],
      [16, 42],
      [38, 50],
      [26, 21],
      [38, 50],
      [50, 87],
      [62, 50],
      [74, 21],
      [62, 50],
      [84, 42],
      [95, 12],
      [84, 42],
      [80, 21],
    ],
  },
  {
    name: "Песочные часы",
    tone: "#ceb1ff",
    price:
      "На бой 22 с. Один раз поглотите щитом 20 урона за удар, чтобы вернуть 2 с. У врага +12% здоровья вместо +6%.",
    gift: "Каждые 4 с ускорьте все предметы на 0,4 с. Перезарядка не может стать короче половины базовой.",
    hint: "Собирайте взрывной урон и ускорение.",
    shape: [
      [17, 12],
      [83, 12],
      [69, 35],
      [31, 65],
      [17, 88],
      [83, 88],
      [69, 65],
      [31, 35],
      [17, 12],
    ],
  },
];
function validSky(game) {
  const path = game.sky;
  return (
    path == null ||
    (Array.isArray(path) &&
      path.length === Math.ceil(game.round / 4) &&
      new Set(path).size === path.length &&
      path.every(validSign) &&
      Number.isInteger(game.hero) &&
      game.hero >= 0 &&
      game.hero < 3)
  );
}
const validSign = (i) => Number.isInteger(i) && i >= 0 && i < skies.length;
function skyFork(game) {
  const pool = skies.map((_, i) => i).filter((i) => !game.sky.includes(i));
  return Array.from(
    { length: 2 },
    () => pool.splice(Math.floor(random(game) * pool.length), 1)[0],
  );
}
function skySetup(game, state) {
  state.stars = {
    counts: Array(skies.length).fill(0),
    damage: 0,
    guard: 0,
    heal: 0,
    beats: 0,
    pairs: Array(8).fill(-100),
    extra: 0,
  };
  state.stars.borrowTime = state.deadline > 220 && game.sky.includes(5);
  const laws = game.sky;
  state.enemy = state.max = Math.ceil(
    state.max * (laws.includes(5) ? 1.12 : 1.06),
  );
  if (laws.includes(2)) {
    state.enemy = state.max = Math.ceil(state.max * 1.07);
    state.poison = Math.min(state.harmony[2] ? 12 : 10, state.poison + 2);
  }
  if (laws.includes(0)) state.armor += Math.ceil(state.max * 0.1);
  if (laws.includes(1)) state.hp -= Math.ceil(state.top * 0.18);
  if (laws.includes(3)) for (let i = 4; i < 8; i++) state.ready[i] += 5;
  if (laws.includes(4)) state.atk = Math.round(state.atk * 1.05);
  if (laws.includes(5)) state.deadline = Math.min(220, state.deadline);
}
function skyTick(game, state, fired, extra) {
  const t = state.turn,
    st = state.stars;
  const out = { damage: 0, guard: 0, heal: 0, signs: [] };
  function proc(i, n, d, g, h) {
    if (!n) return;
    st.counts[i] += n;
    out.signs.push(i);
    out.damage += d;
    out.guard += g;
    out.heal += h;
  }
  for (const sign of game.sky) {
    switch (sign) {
      case 0: {
        for (const x of fired) if (weapon(x.id)) st.beats++;
        const n = Math.floor(st.beats / 3);
        st.beats %= 3;
        proc(0, n, n * (12 + 2 * game.round), 0, 0);
        break;
      }
      case 1:
        if (!st.counts[1] && state.hp > 0 && state.hp * 2 <= state.top) {
          state.fire = Math.max(state.fire, 50);
          proc(1, 1, 0, 0, Math.min(24, state.top - state.hp));
        }
        break;
      case 2:
        if (t % 20 === 0 && state.poison && state.fire)
          proc(2, 1, 2 * state.poison, 0, 0);
        break;
      case 3: {
        let n = 0;
        for (const { i } of fired) {
          if (t - st.pairs[i ^ 4] <= 5) {
            st.pairs[i] = st.pairs[i ^ 4] = -100;
            n++;
          } else st.pairs[i] = t;
        }
        proc(3, n, n * 8, n, 0);
        break;
      }
      case 4: {
        st.extra += extra;
        if (t % 20 === 0 && st.extra > 0) {
          const n = Math.min(8, st.extra);
          st.extra -= n;
          proc(4, 1, 0, n, 0);
        }
        break;
      }
      case 5:
        if (t % 40 === 0 && t < state.deadline) {
          let changed = false;
          game.slots.forEach((x, i) => {
            if (!x) return;
            const old = state.ready[i];
            state.ready[i] = Math.min(
              old,
              Math.max(
                t + 1,
                state.lastCast[i] + Math.ceil(items[x.id][3] / 2),
                old - 4,
              ),
            );
            if (state.ready[i] < old) changed = true;
          });
          if (changed) proc(5, 1, 0, 0, 0);
        }
    }
  }
  if (!out.signs.length) return null;
  st.damage += out.damage;
  st.guard += out.guard;
  st.heal += out.heal;
  return out;
}

const legacies = [
  [
    ["Искры севера", [12, 5, 4]],
    ["Ведьмин лес", [46, 8, 9]],
  ],
  [
    ["Зимняя стража", [38, 62, 4]],
    ["Огненный натиск", [36, 50, 0]],
  ],
  [
    ["Едкий след", [43, 50, 24]],
    ["Лунный дозор", [35, 4, 50]],
  ],
];
function equipLegacy(game, kit) {
  if (!kit) return;
  const ids = legacies[game.hero][kit - 1][1];
  ids.forEach((id, j) => (game.slots[[0, 1, 4][j]].id = id));
  game.kit = kit;
}
