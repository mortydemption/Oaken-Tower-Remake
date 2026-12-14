// One attack clock drives the actor pose, sound impact, telegraph and replay.
const foeColors = [
  "",
  "#fc7958",
  "#a5e367",
  "#69e5ed",
  "#8dcfff",
  "#c288ff",
  "#ffd477",
  "#58dfff",
  "#ff6d37",
  "#ffbb73",
  "#99baff",
  "#ff953f",
];
const foeImpact = [
  0, 0.16, 0.27, 0.34, 0.19, 0.38, 0.25, 0.37, 0.42, 0.24, 0.31, 0.36,
];
function enemyArt({
  e,
  c,
  t,
  p,
  q,
  origin,
  ray,
  path,
  points,
  ring,
  gem,
  light,
  star,
  burst,
  bolt,
  sweep,
  clamp,
  tint,
  white,
}) {
  const { sin, cos, PI } = Math,
    T = PI * 2,
    a = t * T,
    r = 52 * Math.sqrt(q),
    power = e.special ? 1 : 0.65;
  const pair = (fn) => {
    for (const d of [-1, 1]) fn(d);
  };
  function plume(x, y, d, z) {
    for (let j = 0; j < 10; j++) {
      const f = j / 10;
      gem(
        x + d * (14 + 56 * f) * z,
        y + (15 - 36 * f - 13 * sin(f * PI)) * z,
        d * (-0.25 - f * 0.81),
        z * (23 - j),
        3.4,
        tint,
        0.94 - f * 0.4,
      );
    }
  }
  function crown(x, y, v) {
    for (let i = -2; i <= 2; i++)
      gem(x + i * 13, y + Math.abs(i) * 4, 1.57 - i * 0.18, 19 * v, 4);
    ring(x, y + 10, 34 * v, 0.25);
  }
  function frost(x, y, r) {
    for (let i = 0; i < 6; i++) {
      const u = (T * i) / 6 + t;
      gem(x + r * 0.5 * cos(u), y + r * 0.5 * sin(u), u, r * 0.57, 2.4);
      star(x + r * cos(u), y + r * sin(u), 6);
    }
  }
  if (e.phase) {
    ring(0, 41, 72 * p, 0.24, 0, 1 - q);
    if (e.foe === 11) {
      pair((d) => plume(0, 16 - 29 * p, d, p));
      star(0, -35 * p, 28);
    } else if (e.foe === 5) {
      crown(0, -43, p);
      ring(0, 0, 53, 0.92, a);
    } else {
      burst(14, 29 + 24 * t, a);
      light(0, 0, 58, 0.52);
    }
    return;
  }
  if (!e.special && [2, 7, 9].includes(e.foe)) {
    if (e.foe === 2) {
      const whip = (u) => [origin * (1 - u), sin(u * 10 + a) * 15];
      ray(
        points(28, (u) => whip(u * p)),
        3,
        1 - q,
      );
      for (let i = 1; i <= 9; i++)
        gem(...whip((i * p) / 9), i, 10 * (1 - q), 3);
    } else if (e.foe === 7) {
      for (let i = -1; i <= 1; i++) {
        const x = origin * (1 - p),
          y = i * 14 - 22 * sin(p * PI);
        ray(
          [
            [x, y],
            [x + 48, y + 8],
          ],
          2,
          1 - q,
        );
        gem(x, y, 0.12, 19, 5, tint, 1 - q);
      }
    } else sweep(63, -0.53, 2.78, 0, 0.5, 14);
    light(0, 0, 35 * q, 1 - q);
    return;
  }
  switch (e.foe) {
    case 1:
      for (let j = -1; j <= 1; j++) {
        c.save();
        c.translate(j * 14, 0);
        sweep(57, 0.94, -2.48, 0.036 * (j + 1), 0.34, 6);
        c.restore();
      }
      if (!e.counter && q)
        for (let i = 0; i < 5; i++) {
          const v = clamp(q * 1.4 - i * 0.1);
          light(origin * v, -sin(v * PI) * (26 + i * 5), 8, 1 - v);
        }
      break;
    case 2:
      for (let j = -1; j <= 1; j++) {
        const x = j * 34,
          v = clamp(t * 3.3 - Math.abs(j) * 0.22);
        const branch = (u) => [x + sin(u * 7 + j) * 13, 48 - 84 * u * v];
        ray(points(20, branch), 4, 1 - q * 0.7);
        for (let i = 1; i < 6; i++) {
          const [X, Y] = branch(i / 6);
          gem(X, Y, (i % 2 ? 1 : -1) * 0.85, 10 * v, 3);
        }
      }
      ring(0, 45, 65 * p, 0.23);
      break;
    case 3:
      for (let i = 0; i < 3; i++) {
        const u = a + (i * T) / 3,
          X = origin * (1 - p) + 28 * cos(u) * (1 - p),
          Y = 33 * sin(u) * (1 - p);
        gem(X, Y, u, 16, 7, colors[i + 1]);
        light(X, Y, 18, 0.6, colors[i + 1]);
        if (q) bolt([0, 0], [r * cos(u), r * sin(u)], u, 2);
      }
      break;
    case 4:
      sweep(64, -0.95, 2.9, 0, 0.45, 9);
      if (e.special) {
        sweep(70, 0.95, -2.86, 0.13, 0.4, 11);
        frost(0, 0, 48 * p);
      }
      for (let i = 0; i < 7; i++)
        gem(
          (1 - p) * 90 + i * 12 - 32,
          34 - i * 10,
          -0.6,
          18 * (1 - q),
          2,
          tint,
          1 - q,
        );
      break;
    case 5:
      if (!e.special) {
        ring(0, 0, 67 - 29 * p, 0.87, a);
        crown(0, -38 * p, p);
        for (let j = 0; j < 3; j++)
          ray(
            points(18, (u) => [
              origin * (1 - p * u),
              sin(u * 8 + a + j * 2) * 14,
            ]),
            1.6,
            1 - q,
          );
      } else {
        pair((d) => {
          ring(d * (1 - p) * 54, 0, 49, 0.34, d * 0.38);
          ray(
            [
              [d * 35, -83],
              [0, 0],
              [d * r, 35],
            ],
            3,
            1 - q,
          );
        });
        crown(0, -66 + 42 * p, p);
        burst(8, 20 + r, -t);
      }
      break;
    case 6:
      pair((d) => plume(0, -4, d, 0.45 + 0.55 * p));
      for (let j = -3; j <= 3; j++) {
        const v = clamp(t * 4 - Math.abs(j) * 0.12);
        gem(
          (1 - v) * origin * 0.62 + j * 12,
          -52 + 74 * v,
          j * 0.19 + 1.7,
          18,
          3,
          tint,
          1 - q,
        );
      }
      if (q && !e.counter) ring(origin, 0, 43 * q);
      break;
    case 7:
      for (let j = -3; j <= 3; j++) {
        const line = (u) => [
          origin * (1 - u),
          -16 * (1 - u) + j * 14 * u * power + sin(u * 16 + a + j) * 4,
        ];
        ray(
          points(23, (u) => line(u * p)),
          j === 0 ? 6 : 1.4,
          0.86 * (1 - q),
        );
        gem(...line(p), j * 0.12, 16, 4, tint, 1 - q);
      }
      if (q) frost(0, 0, 32 + r * 0.52);
      break;
    case 8:
      for (let j = -2; j <= 2; j++) {
        const v = clamp(t * 2.7 - 0.08 * Math.abs(j)),
          X = 24 * j + 55 * (1 - v),
          Y = -102 + 140 * v * v;
        ray(
          [
            [X + 20, Y - 54],
            [X, Y],
          ],
          4,
          1 - q,
        );
        light(X, Y, 22, 1 - q * 0.8);
        ring(j * 24, 38, 25 * q, 0.26, 0, 1 - q);
      }
      if (q) burst(14, r, 0.4);
      break;
    case 9:
      pair((d) => {
        gem(d * 26, 41 - 89 * (1 - p * p), 1.57, 22, 9);
        for (let j = 0; j < 3; j++)
          ray(
            points(10, (u) => [
              d * u * (26 + j * 30) * p,
              38 + sin(18 * u + j) * 7 + j * 4,
            ]),
            2,
            1 - q,
          );
      });
      ring(0, 43, 90 * Math.sqrt(q), 0.21);
      break;
    case 10:
      ring(0, 0, 53, 0.84, t);
      for (let i = 0; i < 12; i++) {
        const u = (i * T) / 12;
        gem(cos(u) * 48, sin(u) * 48, u, 5, 2);
        gem(
          cos(u) * (72 - 40 * p),
          sin(u) * (72 - 40 * p),
          u,
          13,
          3,
          tint,
          0.66,
        );
      }
      ray(
        [
          [0, -32],
          [0, 0],
          [29 * cos(-a), 29 * sin(-a)],
        ],
        3,
      );
      break;
    case 11: {
      const X = origin * (1 - p),
        Y = -34 * sin(p * PI);
      pair((d) => plume(X, Y, d, 0.81 + 0.13 * sin(a * 2)));
      light(X, Y, 30);
      star(X, Y, 18);
      for (let i = 0; i < 11; i++) {
        const u = (T * i) / 11;
        gem(X + r * cos(u), Y + r * sin(u) - q * 22, u + t, 12, 2);
      }
      break;
    }
  }
  if (q) {
    light(0, 5, 33 * (1 - q), power * 0.65);
    for (let i = 0; i < 10; i++) {
      const z = i * 2.4 + e.angle,
        d = r * (1 + 0.32 * sin(i * 48));
      gem(
        d * cos(z),
        d * sin(z) + q * q * 22,
        z,
        7,
        1.7,
        e.counter ? "#8cead5" : white,
        1 - q,
      );
    }
  }
}
const tactic = [
  "",
  "К первому укусу нужен щит. Посмотрите время зарядки брони и сравните с таймером волка.",
  "Поджигайте стража перед чётными ударами. Яд проходит сквозь щит.",
  "В каждом цикле активируйте две школы рун или хотя бы одно оружие и одну броню. Одних пассивных артефактов мало.",
  "Берегите щит к третьему удару. Замедление даст броне время зарядиться.",
  "После нечётного удара король отмечает лидера по прямому урону. Поставьте рядом с ним броню или активируйте две школы между отметкой и ударом. Иначе король получит 16 щита, задержит цель на 0,9 с и ударит на 20% сильнее. Во второй фазе прибавка вырастет до 35%.",
  "Проверьте, сколько ячеек успевает нанести прямой урон за цикл. Горение в момент удара считается ещё одним источником. Альтернатива — 3 яда.",
  "Держите важные предметы в нижнем ряду или поджигайте дракона перед выдохом. Замедление даст огню время зарядиться.",
  "Нужна хотя бы одна ледяная руна, которая успеет сработать до половины здоровья врага. Можно также усилить защиту на вторую фазу.",
  "Снимите щит до второго удара. Топор разбивает его быстрее, яд обходит защиту, но оставляет её целой.",
  "Руны огня сохраняют свой темп. Для остальных предметов пригодятся ускорение соседей и короткая перезарядка.",
  "Поддерживайте яд и огонь к моменту гибели феникса или накопите 6 яда. После воскрешения оба эффекта сохраняются.",
];
function counterText(state, move) {
  const k = state.k;
  switch (k) {
    case 1:
      return move.counter ? "Укус заблокирован" : "Лечение +3";
    case 2:
      return move.special
        ? move.counter
          ? "Корни горят"
          : "Щит +8"
        : "Затем корни";
    case 3:
      return move.counter
        ? "Разлом сорван"
        : "Школы " +
            countBits(state.schoolsUsed) +
            "/2 · виды " +
            countBits(state.forms) +
            "/2";
    case 4:
      return move.special
        ? move.counter
          ? "Щит смягчит"
          : "Двойной удар"
        : "Серия " + ((state.hits % 3) + 1) + "/3";
    case 5:
      return move.special
        ? move.counter
          ? "Печать снята"
          : "Цель №" + (state.mark + 1)
        : "Выбор цели";
    case 6:
      return move.counter
        ? "Щит сорван"
        : "Урон " +
            (countBits(state.sources) + Number(!!state.fire)) +
            "/3 · яд " +
            state.poison +
            "/3";
    case 7:
      return move.special
        ? move.counter
          ? "Лёд растаял"
          : "Мороз · ряд 1"
        : "Затем выдох";
    case 8:
      return state.rage ? "Ярость" : state.chilled ? "Охлаждён" : "Порог 50%";
    case 9:
      return move.special && !move.counter
        ? "Урон +20%"
        : state.armor
          ? "Броня цела"
          : "Броня разбита";
    case 10:
      return "Задержка 0,2 с";
    case 11:
      return state.reborn
        ? "Вторая жизнь"
        : "Вернётся с " + (move.counter ? 6 : 15) + "%";
  }
}
function showIntent() {
  const m = enemyIntent(s, b),
    button = $("#intent"),
    lost = Math.max(0, m.damage - b.shield);
  button.classList.toggle("safe", m.counter && m.special);
  button.classList.toggle("soon", b.next <= 9);
  const label = m.name + " · " + m.damage + " · " + sec(b.next) + " с";
  const counter = counterText(b, m);
  button.ariaLabel =
    label +
    " · " +
    counter +
    ". Полоски на здоровье показывают угрозу после щита.";
  button.querySelector("strong").textContent = label;
  setLabel(button.querySelector("small"), counter);
  const hp = $("#hero .hp");
  hp.style.setProperty(
    "--loss",
    (Math.min(b.hp, lost) * 100) / Math.max(1, b.hp) + "%",
  );
  for (const [i, slot] of Array.from($("#slots").children).entries()) {
    const marked = b.k === 5 && m.special && i === m.target;
    slot.classList.toggle(
      "frozenTarget",
      b.k === 7 && m.special && !m.counter && i < 4 && !!s.slots[i],
    );
    slot.classList.toggle("cursed", marked);
    slot.classList.toggle("cleansed", marked && m.counter);
  }
}
// Preview on a separate state. No random shop rolls, counters or rewards.
function forecast(game) {
  const state = setup(game),
    rows = [];
  for (
    let i = 0;
    i < state.deadline && state.hp && state.enemy && rows.length < 3;
    i++
  ) {
    const { attack, absorb } = tick(game, state);
    if (attack)
      rows.push({
        time: sec(state.turn),
        name: attack.name,
        loss: attack.damage - absorb,
        notes: attack.notes,
        damage: attack.damage,
        hp: state.hp,
      });
  }
  return rows;
}
function scout(round = s.round) {
  stopForInfo();
  const here = round === s.round,
    game = { ...s, round, hunt: here ? s.hunt : null };
  const state = setup(game),
    k = state.k,
    boss = round % 4 === 0,
    live = here && running;
  const m = enemyIntent(game, live ? b : state),
    rows = forecast(game);
  const title = foes[k];
  modal(
    title,
    '<div class="opponentGuide"><div class="duel act' +
      chapterNo(round) +
      '"><canvas width="512" height="418"></canvas><canvas width="512" height="418"></canvas><canvas width="800" height="400"></canvas><span>' +
      (boss ? "Босс · раунд " + round : "Раунд " + round) +
      " · " +
      state.max +
      " зд.</span></div>" +
      '<div class="scoutNav"><button id="prevFoe" aria-label="Предыдущий раунд" ' +
      (round === 1 ? "disabled" : "") +
      '>‹</button><button id="bossJump">' +
      (boss && round !== s.round
        ? "Мой раунд"
        : round === 12
          ? "К началу"
          : "К боссу · " + (Math.floor(round / 4) + 1) * 4) +
      '</button><button id="nextFoe" aria-label="Следующий раунд" ' +
      (round === 12 ? "disabled" : "") +
      ">›</button></div>" +
      "<h3>" +
      enemyMoves[k] +
      " · удар раз в " +
      sec(state.delay) +
      " с</h3><p>" +
      traits[k] +
      ".</p>" +
      (currentSite(game)?.risk
        ? "<p>Испытание · " + sites[currentSite(game).site][2] + "</p>"
        : "") +
      (game.hunt != null
        ? "<p>" + hunts[game.hunt][0] + " · " + hunts[game.hunt][1] + "</p>"
        : "") +
      '<div class="advice">' +
      tactic[k] +
      "</div>" +
      (live
        ? "<p>" +
          m.name +
          " через " +
          sec(b.next) +
          " с · " +
          m.damage +
          " урона. " +
          counterText(b, m) +
          ".</p>"
        : "") +
      (state.siege
        ? '<div class="crossing">Осада' + siegeText(state.siege) + "</div>"
        : "") +
      "<h3>Первые удары по вашей сборке</h3>" +
      '<div id="strikeList">' +
      strikeList(rows) +
      "</div>" +
      (!running
        ? '<details class="draftBox"><summary>Проверить перестановку</summary><div id="formation"></div></details>'
        : "") +
      "<small>Расчёт с начала раунда с текущими вещами. Урон показан после щита. Будущие покупки и дары не учитываются.</small></div>",
  );
  if (!running) scoutingBoard(game);
  $("#prevFoe").onclick = () => scout(round - 1);
  $("#nextFoe").onclick = () => scout(round + 1);
  $("#bossJump").onclick = () =>
    scout(
      boss && !here
        ? s.round
        : round === 12
          ? 1
          : (Math.floor(round / 4) + 1) * 4,
    );
  const [caster, enemy, fx] = dialog.querySelectorAll(".duel canvas");
  const c = fx.getContext("2d"),
    [num, row] = opponents[k],
    hero = heroes[s.hero ?? 0].atlas,
    foe = "foe" + num;
  const start = performance.now();
  function paint(now) {
    if (!fx.isConnected || !dialog.open) return;
    const t = subtle() ? 0.36 : (((now - start) % 2350) - 630) / 1050;
    frame(caster, hero, 0, false);
    frame(
      enemy,
      foe,
      row * 4 + (t < -0.32 || t > 0.66 ? 0 : t < 0 ? 1 : t < 0.26 ? 2 : 3),
      false,
    );
    c.clearRect(0, 0, 800, 400);
    c.globalCompositeOperation = "lighter";
    if (t >= 0 && t < 1)
      drawCast(
        c,
        { id: -1, foe: k, lane: 0, angle: 1, special: true },
        t,
        800,
        400,
        0.72,
        0.22,
      );
    if (!subtle()) requestAnimationFrame(paint);
  }
  Promise.all([atlas(hero).decode(), atlas(foe).decode()])
    .then(() => paint(performance.now()))
    .catch(() => {});
}

// The scouting board is a draft. Coins, seals, the current hunt and undo
// history stay untouched until the player chooses to apply the formation.
function scoutingBoard(game) {
  const host = $("#formation");
  const draft = { ...game, slots: game.slots.slice() };
  let selected = -1;
  const initial = forecast(game);
  const total = (rows) => rows.reduce((n, x) => n + x.loss, 0);
  const names = (state) => new Set(links(state).map((x) => x.title));
  const original = names(game);
  function refresh() {
    const changed = draft.slots.some((x, i) => x !== game.slots[i]);
    const next = forecast(draft),
      after = names(draft);
    const gained = [...after].filter((x) => !original.has(x)),
      lost = [...original].filter((x) => !after.has(x));
    host.innerHTML =
      '<div class="draft">' +
      draft.slots
        .map(
          (x, i) =>
            '<button aria-label="' +
            (i + 1) +
            " · " +
            (x ? items[x.id][0] : "пусто") +
            '" data-position="' +
            i +
            '" aria-pressed="' +
            (i === selected) +
            '">' +
            (x ? art(x.id) : "+") +
            "</button>",
        )
        .join("") +
      "</div><small>" +
      (selected >= 0
        ? items[draft.slots[selected].id][0] + " · выберите новое место"
        : "Коснитесь предмета, затем нужной ячейки. Печати останутся на местах.") +
      "</small>" +
      (changed
        ? "<p>Получено урона после щита<br>" +
          initial.length +
          " уд. · −" +
          total(initial) +
          " зд. → " +
          next.length +
          " уд. · −" +
          total(next) +
          " зд." +
          (next.at(-1)?.hp === 0 ? " · герой погибнет" : "") +
          "</p>" +
          (gained.length
            ? '<div class="plus">+ ' + gained.join(", ") + "</div>"
            : "") +
          (lost.length
            ? '<div class="minus">− ' + lost.join(", ") + "</div>"
            : "") +
          '<button id="useDraft">Применить расстановку</button><button id="resetDraft">Сбросить</button>'
        : "");
    $("#strikeList").innerHTML = strikeList(next);
    for (const el of host.querySelectorAll("[data-position]"))
      el.onclick = () => {
        const j = Number(el.dataset.position);
        if (selected < 0) {
          if (!draft.slots[j]) return;
          selected = j;
        } else {
          [draft.slots[j], draft.slots[selected]] = [
            draft.slots[selected],
            draft.slots[j],
          ];
          selected = -1;
        }
        refresh();
      };
    if (changed && selected < 0)
      host.querySelector("#useDraft").scrollIntoView({ block: "nearest" });
    if (changed) {
      $("#resetDraft").onclick = () => {
        draft.slots = game.slots.slice();
        selected = -1;
        refresh();
      };
      $("#useDraft").onclick = () => {
        dialog.close();
        movePieces(draft.slots);
        toast("Расстановка применена · можно отменить");
      };
    }
  }
  refresh();
}
function strikeList(rows) {
  return (
    rows
      .map(
        (row) =>
          '<div class="forecast"><time>' +
          row.time +
          " с</time><span>" +
          row.name +
          "<small>" +
          row.notes.join(" · ") +
          "</small></span><b>" +
          (row.hp === 0
            ? "Гибель"
            : row.loss
              ? "−" + row.loss + " зд."
              : "Блок") +
          "</b></div>",
      )
      .join("") || "<p>Противник не успевает ударить.</p>"
  );
}

// The countdown uses the same next-hit tick as slows and the intent button.
function telegraph(ctx, w, h, progress) {
  const k = b.k,
    move = enemyIntent(s, b);
  const radius = Math.min(w * 0.063, h * 0.12),
    p = Math.min(1, Math.max(progress, 0));
  ctx.save();
  ctx.translate(w * 0.66, h * 0.52);
  ctx.globalAlpha = 0.26 + 0.55 * p;
  ctx.globalCompositeOperation = "lighter";
  ctx.strokeStyle = move.special && move.counter ? "#97fadb" : foeColors[k];
  ctx.beginPath();
  ctx.lineWidth = 1.55;
  ctx.rotate(p * (k % 2 ? 1 : -1));
  const n = [0, 3, 5, 3, 4, 5, 6, 6, 8, 4, 8, 9][k],
    r = radius * (1.3 - 0.47 * p),
    angle = (2 * Math.PI) / n;
  for (let j = 0; j < n; j++) {
    ctx.rotate(angle);
    ctx.moveTo(r * 0.36, 0);
    ctx.lineTo(r, 0);
    ctx.lineTo(r * 0.64, r * (move.special ? 0.26 : 0.1));
    if (move.special) ctx.lineTo(r * 0.36, 0);
  }
  ctx.moveTo(r * 1.1, 0);
  ctx.arc(0, 0, r * 1.1, 0, p * 2 * Math.PI);
  luminousStroke(ctx);
  ctx.restore();
}
