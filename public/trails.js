// A victory advances the same clock that runs while the game is closed.
const guides = [
  ["Лира", "Следопыт", "Сокращает путь на треть"],
  ["Бран", "Рудокоп", "На 50% больше дерева и камня"],
  ["Селена", "Звездочёт", "Дополнительно 3, 6 или 9 эфира по дальности пути"],
];
const trailRoutes = [
  [
    "Золотая роща",
    3,
    [21, 4, 1, 0],
    "Крона старого древа указывает дорогу к забытой переправе.",
  ],
  [
    "Врата глубин",
    6,
    [8, 44, 3, 1],
    "За каменными стражами лежит нетронутая жила горного серебра.",
  ],
  [
    "Лунный перевал",
    9,
    [15, 15, 16, 2],
    "В полярном сиянии проступают ступени затерянной обсерватории.",
  ],
];
const trailFinds = [
  ["Перо иволги", "С двумя рунами леса враг начинает бой с 2 дозами яда."],
  ["Янтарный лист", "За каждую броню получите 2 щита, до 6."],
  ["Семя рассвета", "С тремя разными школами получите 6 здоровья."],
  ["Рунный кремень", "С двумя оружиями их первая зарядка быстрее на 0,4 с."],
  ["Печать стража", "Против стражей получите 8 щита."],
  ["Сердце горы", "С двумя рунами огня враг горит первые 3 с."],
  ["Лунный серп", "С одним оружием его первая зарядка быстрее на 0,8 с."],
  ["Иней титана", "С двумя рунами льда получите 7 щита."],
  [
    "Звёздная пыль",
    "С двумя рунами эфира все руны впервые заряжаются на 0,3 с быстрее.",
  ],
];
const wayStep = 300000;
function trailState() {
  return { visits: Array(9).fill(0), charm: 0, trip: null, last: null };
}
function validTrail(t) {
  const nat = (n, max) => Number.isSafeInteger(n) && n >= 0 && n <= max;
  const j = t?.trip,
    l = t?.last;
  return (
    t &&
    Array.isArray(t.visits) &&
    t.visits.length === 9 &&
    t.visits.every((x) => nat(x, 1e8)) &&
    nat(t.charm, 9) &&
    (!t.charm || t.visits[t.charm - 1] > 0) &&
    (j === null ||
      (j &&
        nat(j.id, 8) &&
        (j.more === undefined || nat(j.more, 2)) &&
        nat(j.at, Number.MAX_SAFE_INTEGER) &&
        nat(j.wins, 9))) &&
    (l === null ||
      (l &&
        nat(l.id, 8) &&
        Array.isArray(l.loot) &&
        l.loot.length === 4 &&
        l.loot.every((x) => nat(x, 1000))))
  );
}
function guideRank(t, h) {
  return Math.min(
    5,
    1 +
      Math.floor(
        t.visits.reduce((n, x, i) => n + (i % 3 === h ? x : 0), 0) / 3,
      ),
  );
}
function trailLength(id) {
  return trailRoutes[Math.floor(id / 3)][1] * (id % 3 === 0 ? 2 / 3 : 1);
}
function trailLoot(t, id) {
  const zone = Math.floor(id / 3),
    h = id % 3;
  return trailRoutes[zone][2].map((x, i) =>
    Math.floor(
      (x + (i === 2 && h === 2 ? 3 * (zone + 1) : 0)) *
        (i < 2 && h === 1 ? 1.5 : 1) *
        (i === 3 ? 1 : 1 + 0.1 * (guideRank(t, h) - 1)),
    ),
  );
}
function trailLeft(j, now = Date.now()) {
  return Math.max(
    0,
    (trailLength(j.id) - j.wins) * wayStep - Math.max(0, now - j.at),
  );
}
function trailClock(j) {
  const sec = Math.ceil(trailLeft(j) / 1000);
  return sec
    ? Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0")
    : "Вернулись";
}
function finishTrail(c, win = false, now = Date.now()) {
  const t = c.trail;
  if (!t?.trip) return null;
  // Settle elapsed legs before applying the current win, carrying surplus travel time forward.
  const payout = [0, 0, 0, 0];
  let arrival = null;
  while (t.trip) {
    const j = t.trip,
      id = j.id;
    if (trailLeft(j, now) && win) {
      j.wins++;
      win = false;
    }
    if (trailLeft(j, now)) break;
    const goods = trailLoot(t, id);
    deposit(c, goods);
    goods.forEach((v, i) => (payout[i] += v));
    t.visits[id]++;
    const total = goods.map((n, i) => n + (t.last?.loot[i] || 0));
    t.last = { id, loot: total };
    arrival = { id, loot: payout };
    t.trip = j.more
      ? {
          id: (id + 3) % 9,
          at: j.at + (trailLength(id) - j.wins) * wayStep,
          wins: 0,
          more: j.more - 1,
        }
      : null;
  }
  return arrival;
}
function circuitPreview(t, id) {
  const projected = { visits: t.visits.slice() },
    loot = [0, 0, 0, 0];
  for (let k = 0; k < 3; k++) {
    const leg = (id + 3 * k) % 9;
    trailLoot(projected, leg).forEach((v, i) => (loot[i] += v));
    projected.visits[leg]++;
  }
  return loot;
}
function charmCombat(g, b, id) {
  const a = affinity(g),
    arms = g.slots.filter((x) => x && weapon(x.id)).length;
  if (id === 1 && a[2] >= 2)
    b.poison = Math.min(b.harmony[2] ? 12 : 10, b.poison + 2);
  if (id === 2)
    b.shield += Math.min(
      6,
      2 * g.slots.filter((x) => x && armour(x.id)).length,
    );
  if (id === 3 && a.filter(Boolean).length >= 3) {
    b.top += 6;
    b.hp += 6;
  }
  if (id === 5 && g.round % 4 === 0) b.shield += 8;
  if (id === 6 && a[0] >= 2) b.fire = 31;
  if (id === 8 && a[1] >= 2) b.shield += 7;
  if ([4, 7, 9].includes(id))
    g.slots.forEach((x, i) => {
      if (!x) return;
      const cut = weapon(x.id)
        ? id === 4 && arms >= 2
          ? 4
          : id === 7 && arms === 1
            ? 8
            : 0
        : id === 9 && x.id < 32 && a[3] >= 2
          ? 3
          : 0;
      if (cut)
        b.ready[i] = Math.max(Math.ceil(items[x.id][3] / 2), b.ready[i] - cut);
    });
}
function guideFace(h) {
  return '<i class="guideFace" style="--row:' + h * 50 + '%"></i>';
}
function trailStatus(c) {
  const t = c.trail,
    j = t.trip;
  return j
    ? guides[j.id % 3][0] +
        ' · <time class="roadTime">' +
        trailClock(j) +
        "</time>"
    : t.last
      ? "Отряд вернулся"
      : "Экспедиции";
}
function trailReturn(t) {
  const l = t.last;
  if (!l) return "";
  return (
    '<div class="trailReturn">' +
    "Добыто · " +
    guides[l.id % 3][0] +
    " · " +
    townGoods(l.loot) +
    (t.visits[l.id] === 1 ? "<br>Новая находка · " + trailFinds[l.id][0] : "") +
    "</div>"
  );
}
function trailWeather(zone) {
  if (subtle()) return "";
  return (
    '<div class="trailWeather zone' +
    zone +
    '">' +
    Array.from(
      { length: 18 },
      (_, i) =>
        '<i style="left:' +
        i * 5.7 +
        "%;animation-delay:-" +
        i * 2.44 +
        "s;animation-duration:" +
        (5 + (i % 6)) +
        's"></i>',
    ).join("") +
    "</div>"
  );
}
function trailScene(c, id) {
  const t = c.trail,
    j = t.trip,
    h = id % 3,
    z = Math.floor(id / 3);
  return (
    '<div class="horizon" style="--row:' +
    z * 50 +
    '%"></div><div class="landShade"></div>' +
    trailWeather(z) +
    ' <div class="routeTitle"><small>' +
    (j ? "Отряд в пути" : "Гильдия искателей") +
    "</small><strong>" +
    trailRoutes[z][0] +
    "</strong></div>" +
    '<svg class="wayLine" viewBox="0 0 600 240" preserveAspectRatio="none" aria-hidden="true"><path id="wayPath" d="M62 185 Q105 140 196 162 S278 112 353 130 S445 83 538 87"/><use href="#wayPath"/></svg><span class="wayDot">' +
    guideFace(h) +
    '</span><b class="wayEnd">✦</b><div class="routeFoot">' +
    (j
      ? 'До возвращения · <time class="roadTime">' + trailClock(j) + "</time>"
      : trailRoutes[z][3]) +
    "</div>"
  );
}
function updateTrailClock(c, view) {
  const j = c.trail.trip;
  if (j)
    view
      .querySelectorAll(".roadTime")
      .forEach((el) => (el.textContent = trailClock(j)));
  const dot = view.querySelector(".wayDot");
  if (!dot) return;
  const path = view.querySelector("#wayPath");
  const p = path.getPointAtLength(
    path.getTotalLength() *
      (j ? 1 - trailLeft(j) / (trailLength(j.id) * wayStep) : 0),
  );
  dot.style.left = p.x / 6 + "%";
  dot.style.top = p.y / 2.4 + "%";
}
function trailPanel(c, id, collection, circuit) {
  const t = c.trail,
    j = t.trip,
    h = id % 3,
    z = Math.floor(id / 3),
    rank = guideRank(t, h);
  const tabs =
    '<div class="trailTabs"><button data-book="0" aria-pressed="' +
    !collection +
    '">Экспедиция</button><button data-book="1" aria-pressed="' +
    collection +
    '">Находки · ' +
    t.visits.filter(Boolean).length +
    "/9</button></div>";
  if (collection)
    return (
      tabs +
      "<p>Один оберег на новые походы и Атлас. Повторное нажатие снимает его.</p>" +
      trailFinds
        .map(
          ([name, desc], i) =>
            '<button class="findRow" data-charm="' +
            (i + 1) +
            '" aria-pressed="' +
            (t.charm === i + 1) +
            '" ' +
            (!t.visits[i] ? "disabled" : "") +
            ">" +
            guideFace(i % 3) +
            "<span>" +
            (t.charm === i + 1 ? "✓ " : "") +
            name +
            "<small>" +
            desc +
            "</small><small>" +
            (t.visits[i]
              ? "Найдено · " + t.visits[i]
              : guides[i % 3][0] + " · " + trailRoutes[Math.floor(i / 3)][0]) +
            "</small></span></button>",
        )
        .join("")
    );
  return (
    tabs +
    trailReturn(t) +
    (j
      ? '<div class="onTrail">' +
        guideFace(h) +
        "<div>" +
        guides[h][0] +
        " · ур. " +
        rank +
        "<small>" +
        trailRoutes[z][0] +
        (j.more != null ? " · этап " + (3 - j.more) + " / 3" : "") +
        "</small></div></div><p>Побед на этапе · " +
        j.wins +
        "</p>"
      : '<div class="guideRow">' +
        guides
          .map(
            ([name], i) =>
              '<button data-guide="' +
              i +
              '" aria-pressed="' +
              (i === h) +
              '">' +
              guideFace(i) +
              name +
              "</button>",
          )
          .join("") +
        "</div>" +
        "<p>" +
        guides[h][1] +
        " · ур. " +
        rank +
        " · " +
        guides[h][2] +
        "</p>" +
        trailRoutes
          .map(
            ([name], i) =>
              '<button data-place="' +
              i +
              '" aria-pressed="' +
              (z === i) +
              '">' +
              name +
              " <small>" +
              trailLength(3 * i + h) * 5 +
              " мин " +
              (t.visits[i * 3 + h] ? "✓" : "✧") +
              "</small></button>",
          )
          .join("")) +
    '<div class="manifest">' +
    (!j
      ? '<button id="circuit" aria-pressed="' +
        circuit +
        '">' +
        (circuit ? "✓ Все три маршрута подряд" : "Пройти все три подряд") +
        "</button>"
      : "") +
    (!j && circuit
      ? "<small>" +
        [0, 3, 6]
          .map((k) => trailRoutes[Math.floor(((id + k) % 9) / 3)][0])
          .join(" → ") +
        "</small>"
      : "") +
    townGoods(!j && circuit ? circuitPreview(t, id) : trailLoot(t, id)) +
    "<small>" +
    (!j && circuit
      ? "Первая остановка"
      : t.visits[id]
        ? "Изучено"
        : "Новая находка") +
    " · " +
    trailFinds[id][0] +
    "</small></div>" +
    '<p class="quiet">Каждая победа ускоряет возвращение на 5 минут. Отряд идёт и вне игры. Добыча зачисляется автоматически.</p><p class="quiet">Каждые три экспедиции повышают уровень спутника. За уровень +10% добычи, кроме клейм. Предел — 5 ур.</p>'
  );
}

// Keep text and hit targets fixed while moving the skyline, streets and foreground independently.
function townMotion(map) {
  const stage = document.createElement("div");
  stage.className = "townDepth";
  stage.innerHTML =
    '<div class="distant"></div><div class="streets"></div><div class="sunVeil"></div><div class="swifts">' +
    Array.from(
      { length: 5 },
      (_, i) =>
        '<i style="--n:' +
        i +
        ";top:" +
        ((i * 17) % 31) +
        "px;left:" +
        i * 23 +
        'px"></i>',
    ).join("") +
    "</div>";
  const streets = stage.querySelector(".streets");
  streets.append(...map.querySelectorAll(".ruin"));
  streets.insertAdjacentHTML(
    "beforeend",
    '<i class="falls"></i><i class="forgeFire"></i><i class="spireLight"></i>',
  );
  map.prepend(stage);
  const trail = document.createElement("div");
  trail.id = "trailVista";
  trail.hidden = true;
  map.append(trail);
  const lens = document.createElement("button");
  lens.id = "openTrails";
  lens.dataset.page = "4";
  map.append(lens);
  function move(x, y) {
    if (subtle()) return;
    map.style.setProperty("--dx", x.toFixed(3));
    map.style.setProperty("--dy", y.toFixed(3));
  }
  map.onpointermove = (e) => {
    if (e.pointerType === "touch" || subtle()) return;
    const rect = map.getBoundingClientRect();
    move(
      1 - (2 * (e.clientX - rect.left)) / rect.width,
      1 - (2 * (e.clientY - rect.top)) / rect.height,
    );
  };
  map.onpointerleave = () => move(0, 0);
  map.onpointerdown = (e) => {
    if (e.pointerType !== "touch" || subtle()) return;
    const rect = map.getBoundingClientRect();
    move(
      1 - (2 * (e.clientX - rect.left)) / rect.width,
      1 - (2 * (e.clientY - rect.top)) / rect.height,
    );
  };
  map.onpointerup = (e) => {
    if (e.pointerType === "touch") move(0, 0);
  };
  return (c, active, id, selected, flash) => {
    map.classList.toggle("journey", active);
    stage.classList.toggle("litForge", !!c.lv[3]);
    stage.classList.toggle("litTower", !!c.lv[5]);
    trail.hidden = !active;
    lens.dataset.page = active ? "0" : "4";
    lens.innerHTML = active ? "‹ Город" : "✧ Гильдия · " + trailStatus(c);
    if (active) {
      const key = [id, !!c.trail.trip, !!subtle()].join("-");
      if (trail.dataset.key !== key) {
        trail.dataset.key = key;
        trail.innerHTML = trailScene(c, id);
      }
    } else {
      trail.replaceChildren();
      delete trail.dataset.key;
    }
    if (flash && !subtle()) {
      const el = map.querySelector('[data-area="' + selected + '"]');
      for (let k = 0; k < 14; k++) {
        const spark = document.createElement("i");
        spark.className = "builderSpark";
        spark.style.left = el.style.left;
        spark.style.top = el.style.top;
        map.append(spark);
        const x = Math.cos(k * 2.4) * (24 + 4 * k);
        spark.animate(
          [
            { opacity: 0, transform: "translate(0,-10px)" },
            { opacity: 1, offset: 0.24 },
            {
              opacity: 0,
              transform: "translate(" + x + "px," + (-50 - 6 * k) + "px)",
            },
          ],
          { duration: 740 + 31 * k, easing: "ease-out" },
        ).onfinish = () => spark.remove();
      }
    }
    updateTrailClock(c, map);
  };
}
