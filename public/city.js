// Persistent economy. Combat reads only the expedition's immutable departure snapshot.
const districts = [
  "Цитадель",
  "Лесопилка",
  "Карьер",
  "Кузница",
  "Рынок",
  "Обсерватория",
];
const materials = ["Дерево", "Камень", "Эфир", "Клейма"];
const cargo = [
  ["Без припасов", "Сохранить ресурсы", [0, 0, 0, 0]],
  ["Кошель", "+3 золота", [20, 12, 0, 0]],
  ["Караван", "2 обновления лавки", [12, 16, 1, 0]],
  ["Панцирь", "+9 щита в первых 4 раундах", [14, 28, 2, 0]],
  ["Ядовитый дым", "3 дозы яда в первых 4 раундах", [28, 14, 3, 0]],
];
const decrees = ["Снабжение", "Оплот", "Искра"];
const shiftMs = 600000;
function cityStart(now = Date.now()) {
  return {
    name: "Светлогорье",
    lv: [1, 0, 0, 0, 0, 0],
    stock: [32, 31, 3, 0],
    at: now,
    orders: [0, 0, 0],
    done: [0, 0, 0],
    pack: 0,
    trade: 0,
    law: 0,
    rank: 0,
    records: [0, 0, 0],
    era: 0,
    trail: trailState(),
    lands: newLands(),
  };
}
function validCity(c) {
  const int = (n, max = 1e9) => Number.isSafeInteger(n) && n >= 0 && n <= max;
  const row = (v, n, m) =>
    Array.isArray(v) && v.length === n && v.every((x) => int(x, m));
  return (
    c &&
    typeof c.name === "string" &&
    /^[\p{L}\d -]{1,18}$/u.test(c.name) &&
    !!c.name.trim() &&
    row(c.lv, 6, 10) &&
    c.lv[0] > 0 &&
    row(c.stock, 4, Number.MAX_SAFE_INTEGER) &&
    int(c.at, Number.MAX_SAFE_INTEGER) &&
    row(c.orders, 3, 100) &&
    row(c.done, 3) &&
    int(c.trade, Math.max(0, c.lv[4] - 4)) &&
    int(c.pack, Math.min(4, c.lv[4])) &&
    int(c.law, c.lv[0] > 1 ? 2 : 0) &&
    row(c.records, 3, 20) &&
    int(c.rank, Math.min(20, Math.max(c.miraRank || 0, ...c.records) + 1)) &&
    (c.trail === undefined || validTrail(c.trail)) &&
    (c.lands === undefined || validLands(c.lands)) &&
    (c.crossing === undefined || validCrossing(c.crossing)) &&
    (c.siege === undefined || validSiege(c.siege)) &&
    (c.miraRank == null || int(c.miraRank, 20)) &&
    int(c.era)
  );
}
function validCharter(v) {
  return (
    v == null ||
    (Array.isArray(v) &&
      [6, 7, 8].includes(v.length) &&
      v.every(
        (x, i) =>
          Number.isInteger(x) && x >= 0 && x <= [10, 10, 10, 2, 4, 20, 9, 3][i],
      ))
  );
}
function cityRead() {
  const c = storage("rvCity", null);
  if (!validCity(c)) return cityStart();
  c.trail ??= trailState();
  c.lands ??= newLands();
  return c;
}
function cityWrite(c) {
  try {
    localStorage.rvCity = JSON.stringify(c);
    if (typeof cloudQueue === "function") cloudQueue();
    return true;
  } catch {
    toast("Город не сохранён. Проверьте свободное место.");
    return false;
  }
}
function deposit(c, loot) {
  loot.forEach((n, i) => (c.stock[i] += n));
}
function affordable(c, cost) {
  return cost.every((n, i) => c.stock[i] >= n);
}
function spend(c, cost) {
  if (!affordable(c, cost)) return false;
  deposit(
    c,
    cost.map((n) => -n),
  );
  return true;
}
function production(c) {
  const extra = landYield(c.lands);
  return [c.lv[1] + c.era, c.lv[2] + c.era, Math.floor(c.lv[5] / 3), 0].map(
    (n, i) => n + extra[i],
  );
}
function collectCity(c, now = Date.now()) {
  const elapsed = Math.floor((now - c.at) / shiftMs);
  if (elapsed < 1) return null;
  const goods = production(c).map((n) => n * Math.min(72, elapsed));
  c.at += elapsed * shiftMs;
  deposit(c, goods);
  return goods.some(Boolean) ? goods : null;
}
function buildCost(c, i) {
  const n = c.lv[i] + 1,
    base = 8 + 4 * n + 2 * n * n;
  if (!i) return [base * 2, base * 2, n * 2, n - 1];
  return [
    base + (i === 2 ? 4 : 0),
    base + (i === 1 ? 0 : 3),
    i < 3 ? n - 1 : n,
    Math.floor(n / 4),
  ];
}
function blocked(c, i) {
  if (c.lv[i] >= 10) return "Достигнут высший уровень";
  if (i && c.lv[i] >= c.lv[0] + 1) return "Повысьте уровень цитадели";
  if (!i && c.lv.slice(1).reduce((a, b) => a + b, 0) < 3 * c.lv[0])
    return (
      "Уровни районов · " +
      c.lv.slice(1).reduce((a, b) => a + b, 0) +
      " из " +
      3 * c.lv[0]
    );
  return "";
}
function packPrice(c, i) {
  return cargo[i][2].map((n, k) =>
    k < 2 ? Math.ceil(n * (1 - 0.04 * c.lv[4])) : n,
  );
}
const tradeNames = [
  "Свободная торговля",
  "Огонь",
  "Лёд",
  "Лес",
  "Эфир",
  "Оружие",
  "Броня",
];
function tradeOffer(g, trade) {
  if (!trade) return;
  // Only the flexible fifth offer changes. Never displace a guaranteed item category.
  const pool = items
    .slice(0, 64)
    .map((_, id) => id)
    .filter(
      (id) =>
        !g.shop.slice(0, 4).includes(id) &&
        (trade <= 4 ? school(id) === trade - 1 : category(id) === trade - 4),
    );
  if (pool.length) g.shop[4] = pool[Math.floor(random(g) * pool.length)];
}
function cityLaunch(g) {
  if (g.daily || g.charter) return;
  const c = cityRead();
  collectCity(c);
  finishTrail(c);
  const take = c.pack && spend(c, packPrice(c, c.pack)) ? c.pack : 0;
  if (c.pack && !take) toast("Припасов не хватило. Поход начат без них.");
  if (take) c.pack = 0;
  if (!cityWrite(c)) return;
  g.charter = [
    c.lv[0],
    c.lv[3],
    c.lv[5],
    c.law,
    take,
    c.rank,
    c.trail.charm,
    c.lands.banner,
  ];
  if (c.lands.banner === 2) g.gold += 4;
  g.gold += (take === 1 ? 3 : 0) + (c.law === 0 ? Math.floor(c.lv[0] / 3) : 0);
  if (take === 2) g.spins = 2;
  tradeOffer(g, c.trade);
}
function cityCombat(g, b) {
  const [keep, forge, tower, law, pack, rank] = g.charter;
  b.hp = b.top += Math.floor(keep / 2);
  b.shield +=
    Math.ceil(forge / 2) +
    (law === 1 ? 4 : 0) +
    (pack === 3 && g.round <= 4 ? 9 : 0);
  if (pack === 4 && g.round <= 4) b.poison += 3;
  const start = Math.ceil(tower / 3) + (law === 2 ? 3 : 0);
  if (start)
    b.ready = b.ready.map((t, i) =>
      g.slots[i]
        ? Math.max(Math.ceil(items[g.slots[i].id][3] / 2), t - start)
        : t,
    );
  if (g.charter[6]) {
    const before = b.hp + b.shield + b.poison + b.fire,
      ready = b.ready.slice();
    charmCombat(g, b, g.charter[6]);
    if (
      before !== b.hp + b.shield + b.poison + b.fire ||
      b.ready.some((v, i) => v !== ready[i])
    )
      b.charm = g.charter[6];
  }
  if (g.charter[7]) applyStandard(g.charter[7], b);
  if (rank) {
    b.enemy = b.max = Math.ceil(b.max * (1 + 0.035 * rank));
    b.atk = Math.ceil(b.atk * (1 + 0.015 * rank));
  }
}
function cityJobs(c) {
  const n = c.done[1] % 4,
    m = c.done[2] % 4;
  return [
    ["Дозор", "Побеждайте в боях", 3 + (c.done[0] % 3), [10, 10, 2, 0]],
    [
      "Цеха",
      [
        "Создайте 35 щита за бой",
        "Нанесите урон ядом или огнём",
        "Победите с двумя оружиями",
        "Победите с артефактом",
      ][n],
      2,
      [18, 12, 4, 0],
    ],
    [
      "Совет",
      [
        "Одолейте стража",
        "Выиграйте бой за 15 с",
        "Победите в охоте",
        "Пройдите бой с тремя школами",
      ][m],
      1,
      [12, 18, 3, 1],
    ],
  ];
}
function cityReward(g, win) {
  const c = cityRead(),
    offline = collectCity(c),
    arrival = finishTrail(c, win),
    r = g.report,
    rank = g.charter?.[5] || 0;
  const boss = g.round % 4 === 0;
  const factor = 1 + rank * 0.05;
  const loot = win
    ? [
        Math.ceil((4 + g.round) * factor),
        Math.ceil((3 + g.round) * factor),
        boss ? 5 : 1,
        boss ? g.round / 4 : 0,
      ]
    : [2, 2, 0, 0];
  const jobs = [];
  if (win) {
    const checks = [
      true,
      [
        r.shield >= 35,
        r.dot > 0,
        g.slots.filter((x) => x && x.id >= 32 && x.id < 48).length >= 2,
        g.relics.some(Boolean),
      ][c.done[1] % 4],
      [
        boss,
        r.time <= 150,
        g.hunt != null,
        affinity(g).filter(Boolean).length >= 3,
      ][c.done[2] % 4],
    ];
    cityJobs(c).forEach(([name, , goal, pay], i) => {
      if (checks[i] && ++c.orders[i] >= goal) {
        c.orders[i] = 0;
        c.done[i]++;
        jobs.push(i);
        pay.forEach((n, k) => (loot[k] += n));
      }
    });
  }
  let record = 0;
  if (
    win &&
    g.round === 12 &&
    rank > 0 &&
    g.hero != null &&
    rank > (g.hero === 3 ? c.miraRank || 0 : c.records[g.hero])
  ) {
    record = rank;
    if (g.hero === 3) c.miraRank = rank;
    else c.records[g.hero] = rank;
    loot[3] += rank;
    loot[2] += 10;
  }
  const land = win ? conquerLand(c, g, loot) : null;
  const siege = win && c.siege ? siegeFinish(c, g) : null;
  const crossing = win && c.crossing ? crossingWin(c, g) : null;
  deposit(c, loot);

  return cityWrite(c)
    ? { loot, jobs, record, offline, arrival, land, crossing, siege }
    : null;
}

const townSigils = [
  "M3 15 14 4l6 3 1 6-11 9-6-1zM3 15l6 1 1 6m-1-6L20 7",
  "M2 15 6 6l10-3 6 8-4 9-11 1zM6 6l5 6 11-1m-11 1-4 9",
  "M12 1 20 10 12 23 4 10zM4 10h16M12 1l-3 9 3 13 3-13z",
  "M12 2 21 6v10l-9 6-9-6V6zM12 6l2 4 4 2-4 1-2 5-2-5-4-1 4-2z",
];
function materialLabel(n, i, stock, labels) {
  return n || labels
    ? '<span class="ore ore' +
        i +
        (stock && n > stock[i] ? " short" : "") +
        '" title="' +
        materials[i] +
        '" aria-label="' +
        materials[i] +
        " " +
        n +
        '"><svg viewBox="0 0 24 24"><path d="' +
        townSigils[i] +
        '"/></svg>' +
        (labels ? "<small>" + materials[i] + "</small>" : "") +
        n +
        "</span>"
    : "";
}
function townGoods(list, stock, labels = false) {
  return list.map((n, i) => materialLabel(n, i, stock, labels)).join("");
}
function citySummary(v) {
  if (!v) return "";
  const [keep, f, t, law, p, r] = v;
  return [
    v[7] && standards[v[7] - 1][0],
    v[6] && trailFinds[v[6] - 1][0],
    r && "Рубеж " + r,
    p && cargo[p][0],
    keep > 1 && decrees[law],
    keep > 1 && "+" + Math.floor(keep / 2) + " здоровья",
    f && "+" + Math.ceil(f / 2) + " щита",
    t && "Старт −" + Math.ceil(t / 3) / 10 + " с",
  ]
    .filter(Boolean)
    .join(" · ");
}
function departure() {
  const c = cityRead();
  const info = [
    citySummary([
      c.lv[0],
      c.lv[3],
      c.lv[5],
      c.law,
      c.pack,
      c.rank,
      c.trail.charm,
      c.lands.banner,
    ]),
    c.trade && tradeNames[c.trade],
  ]
    .filter(Boolean)
    .join(" · ");
  return info ? '<div class="citizen">' + c.name + " · " + info + "</div>" : "";
}
function townReport(r) {
  if (!r.city) return "";
  const { loot, jobs, record, offline } = r.city;
  const c = cityRead(),
    next = recommendation(c),
    ready = !blocked(c, next) && affordable(c, buildCost(c, next));
  return (
    '<div class="haul"><button data-town>Город ' +
    townGoods(loot) +
    (ready ? " <small>↑ " + districts[next] + "</small>" : " ›") +
    "</button>" +
    (r.city.crossing ? "<small>" + r.city.crossing + "</small>" : "") +
    (r.city.siege
      ? '<button data-realm="0">' + r.city.siege + "</button>"
      : "") +
    landReport(r.city.land) +
    (!s.daily && c.lands.pin >= 0 && c.lands.pin !== r.city.land?.id
      ? '<small class="goalMiss">Цель · ' +
        landSites[c.lands.pin][0] +
        ". " +
        landGoal(c, c.lands.pin) +
        "</small>"
      : "") +
    (r.city.arrival
      ? "<small>Экспедиция · " +
        guides[r.city.arrival.id % 3][0] +
        " " +
        townGoods(r.city.arrival.loot) +
        "</small>"
      : c.trail.trip
        ? "<small>" +
          guides[c.trail.trip.id % 3][0] +
          " в пути · " +
          trailClock(c.trail.trip) +
          "</small>"
        : "") +
    (offline ? "<div>Добыто " + townGoods(offline) + "</div>" : "") +
    (jobs.length
      ? "<small>Поручения выполнены · " +
        jobs.map((i) => cityJobs(cityRead())[i][0]).join(" · ") +
        "</small>"
      : "") +
    (record ? "<small>Новый рекорд · Рубеж " + record + "</small>" : "") +
    "</div>"
  );
}
const districtInfo = [
  (n) =>
    "Предел районов " +
    Math.min(10, n + 1) +
    " ур. · +" +
    Math.floor(n / 2) +
    " здоровья. " +
    (n < 2 ? "На 2 ур. откроются указы." : "Доступны указы совета."),
  (n) => "+" + n * 6 + " дерева в час",
  (n) => "+" + n * 6 + " камня в час",
  (n) => "+" + Math.ceil(n / 2) + " щита в начале боя",
  (n) =>
    Math.min(4, n) +
    " из 4 припасов · скидка " +
    n * 4 +
    "% на дерево и камень" +
    (n >= 5
      ? " · Поставка «" + tradeNames[n - 4] + "»"
      : " · Поставки с 5 ур."),
  (n) =>
    "Первая зарядка быстрее на " +
    Math.ceil(n / 3) / 10 +
    " с · +" +
    Math.floor(n / 3) * 6 +
    " эфира в час",
];
function recommendation(c) {
  const list = [1, 2, 4, 3, 5, 0].filter((i) => !blocked(c, i));
  return (
    list.sort(
      (a, b) =>
        Number(affordable(c, buildCost(c, b))) -
          Number(affordable(c, buildCost(c, a))) || c.lv[a] - c.lv[b],
    )[0] ?? 0
  );
}
function openCity(origin, land = null, initial = 0) {
  let c = cityRead(),
    selected = recommendation(c),
    page = land == null ? initial : 5,
    flags = false,
    focus = land ?? realmFocus(c);
  const income = collectCity(c);
  finishTrail(c);
  let choice = c.trail.trip?.id ?? c.trail.last?.id ?? 0,
    circuit = false,
    book = false;
  if (income) selected = recommendation(c);
  cityWrite(c);
  modal(
    "Мой город",
    '<section id="townView"><div id="townTop"><button id="rename"></button><button id="stocks" aria-label="Казна и доход города" aria-expanded="false"></button></div><nav id="townNav" aria-label="Разделы города"></nav><div id="townBody"><div id="valley"></div><div id="council"><div id="townPanel"></div><div id="townNotice" role="status"></div><button id="sendGuide" class="gold" hidden></button><button class="gold" id="returnTown"></button></div></div></section>',
  );
  const map = $("#valley"),
    panel = $("#townPanel"),
    notice = $("#townNotice");
  const view = $("#townView");
  const leave = () => {
    dialog.close();
    if (origin === "result") result();
    if (origin === "home") homePanel();
    if (origin === "menu" && !running && s.stage === "shop" && c.siege) draw();
  };
  $("#close").onclick = leave;
  dialog.oncancel = (e) => {
    e.preventDefault();
    leave();
  };
  $("#returnTown").textContent =
    origin === "home"
      ? $("#enter span").textContent
      : origin === "result"
        ? "К итогам боя"
        : "Вернуться в поход";
  $("#returnTown").onclick = () => {
    leave();
    if (origin === "home") $("#enter").click();
  };
  map.innerHTML =
    c.lv
      .map((n, i) => (!n ? '<div class="ruin r' + i + '"></div>' : ""))
      .join("") +
    '<div class="sunMotes">' +
    Array.from(
      { length: 18 },
      (_, i) =>
        '<i style="left:' +
        ((i * 17) % 98) +
        "%;top:" +
        (40 + ((i * 31) % 60)) +
        "%;animation-delay:-" +
        i * 1.7 +
        's"></i>',
    ).join("") +
    "</div>" +
    [
      [52, 32],
      [16, 46],
      [83, 46],
      [21, 77],
      [51, 77],
      [82, 77],
    ]
      .map(
        ([x, y], i) =>
          '<button data-area="' +
          i +
          '" style="left:' +
          x +
          "%;top:" +
          y +
          '%"></button>',
      )
      .join("") +
    '<div id="townHint"></div>';
  const present = townMotion(map);
  map.insertAdjacentHTML("beforeend", '<div id="landBoard" hidden></div>');
  $("#townNav").innerHTML = [
    "Районы",
    "Совет",
    "Припасы",
    "Рубеж",
    "Гильдия",
    "Земли",
  ]
    .map(
      (label, i) =>
        "<button " +
        (i === 4 ? 'id="openTrails"' : i === 5 ? 'id="worldKey"' : "") +
        ' data-page="' +
        i +
        '">' +
        glyph(["town", "book", "gift", "target", "compass", "flag"][i]) +
        "<span>" +
        label +
        "</span><small></small></button>",
    )
    .join("");
  function paint(msg = "", flash = false) {
    notice.innerHTML = msg;
    $("#rename").innerHTML =
      "<span>" +
      c.name +
      " <b>✎</b></span><small>Цитадель · " +
      c.lv[0] +
      " ур." +
      (c.era ? " · Эпоха " + (1 + c.era) : "") +
      "</small>";
    $("#stocks").innerHTML = townGoods(c.stock, null, true) + glyph("more");
    $("#stocks").setAttribute("aria-expanded", false);
    const rec = recommendation(c);
    for (const el of map.querySelectorAll("[data-area]")) {
      const i = +el.dataset.area;
      el.innerHTML = districts[i] + "<b>" + (c.lv[i] || "+") + "</b>";
      el.classList.toggle("built", !!c.lv[i]);
      const ruin = map.querySelector(".r" + i);
      if (ruin && c.lv[i]) {
        if (subtle()) ruin.remove();
        else
          ruin.animate([{ opacity: 1 }, { opacity: 0 }], {
            duration: 940,
            fill: "forwards",
          }).onfinish = () => ruin.remove();
      }
      el.classList.toggle(
        "canBuild",
        !blocked(c, i) && affordable(c, buildCost(c, i)),
      );
      el.setAttribute("aria-pressed", page === 0 && selected === i);
      if (flash && selected === i && !subtle())
        el.animate(
          [
            { boxShadow: "0 0 0 0 #fff8ac", color: "#fff" },
            { boxShadow: "0 0 24px 28px #ffce5300" },
          ],
          { duration: 820 },
        );
    }
    $("#townHint").textContent = c.lv.every((n) => n === 10)
      ? "Совет ждёт открытия новой эпохи"
      : (affordable(c, buildCost(c, rec))
          ? "Можно улучшить · "
          : "Следующая цель · ") + districts[rec];
    view
      .querySelectorAll("nav button")
      .forEach((el) =>
        el.setAttribute("aria-pressed", +el.dataset.page === page),
      );
    const i = selected,
      n = c.lv[i],
      cost = buildCost(c, i),
      limit = blocked(c, i);
    const head = (a, b) => "<small>" + a + "</small><h2>" + b + "</h2>";
    if (page === 0) {
      panel.innerHTML =
        head(n ? "Уровень " + n + " / 10" : "Заброшенный район", districts[i]) +
        (n ? "<p>" + districtInfo[i](n) + "</p>" : "") +
        (n < 10
          ? '<div class="proposal"><small>Следующий уровень · ' +
            (n + 1) +
            " ур.</small><p>" +
            districtInfo[i](n + 1) +
            "</p><div>" +
            townGoods(cost, c.stock) +
            '</div></div><button id="raise" ' +
            (limit || !affordable(c, cost) ? "disabled" : "") +
            ">" +
            (limit ||
              (affordable(c, cost)
                ? n
                  ? "Улучшить"
                  : "Восстановить"
                : "Нужны ресурсы")) +
            "</button>"
          : "<p>" + limit + "</p>") +
        (i === 4 ? '<button data-page="2">Выбрать припасы ›</button>' : "") +
        (production(c).some(Boolean)
          ? '<div class="shift">В час ' +
            townGoods(production(c).map((v) => v * 6)) +
            "</div>"
          : "") +
        '<p class="quiet">Доход каждые 10 минут, в том числе до 12 ч вне игры. Побеждайте в боях за ресурсы, стражи дают клейма. Бонусы действуют со следующего похода, кроме испытания дня.</p>' +
        (rec !== i
          ? '<button data-area="' +
            rec +
            '">К цели · ' +
            districts[rec] +
            " ›</button>"
          : "");
    }
    if (page === 1) {
      const monument = [300, 300, 75, 12];
      panel.innerHTML =
        head("Выполнено · " + c.done.reduce((a, b) => a + b, 0), "Поручения") +
        cityJobs(c)
          .map(
            ([title, goal, count, pay], j) =>
              '<div class="cityJob"><small>' +
              title +
              " · " +
              c.orders[j] +
              " / " +
              count +
              "</small><p>" +
              goal +
              "</p>" +
              townGoods(pay) +
              "</div>",
          )
          .join("") +
        '<p class="quiet">Награды приходят автоматически. Все поручения выполняются в победных боях.</p><h2>Указ</h2>' +
        (c.lv[0] < 2
          ? "<p>Откроется на 2 уровне цитадели.</p>"
          : decrees
              .map(
                (name, j) =>
                  '<button data-law="' +
                  j +
                  '" aria-pressed="' +
                  (j === c.law) +
                  '">' +
                  name +
                  " · " +
                  [
                    "+" +
                      Math.floor(c.lv[0] / 3) +
                      " золота на старте (с 3 ур.)",
                    "+4 щита",
                    "первая зарядка −0,3 с",
                  ][j] +
                  "</button>",
              )
              .join("")) +
        (c.lv[0] === 10
          ? "<h2>Летопись эпох · " +
            c.era +
            "</h2><p>Завершите все районы, чтобы возвести памятник. Каждая эпоха навсегда добавляет 1 дерево и камень за смену.</p>" +
            townGoods(monument, c.stock) +
            '<button id="era" ' +
            (c.lv.some((n) => n < 10) || !affordable(c, monument)
              ? "disabled"
              : "") +
            ">Открыть эпоху</button>"
          : "");
    }
    if (page === 2)
      panel.innerHTML =
        head("Рынок · " + c.lv[4] + " ур.", "Припасы в дорогу") +
        "<p>Выберите один набор. Оплата один раз при старте нового похода или пути Атласа. Для испытания дня припасы сохранятся.</p>" +
        cargo
          .map(
            ([name, benefit], j) =>
              '<button class="pack" data-pack="' +
              j +
              '" aria-pressed="' +
              (j === c.pack) +
              '" ' +
              (j > c.lv[4] ? "disabled" : "") +
              "><span>" +
              name +
              "<small>" +
              benefit +
              "</small></span><div>" +
              (j > c.lv[4]
                ? "Рынок " + j + " ур."
                : townGoods(packPrice(c, j), c.stock)) +
              "</div></button>",
          )
          .join("") +
        "<h2>Поставки</h2><p>Выберите, что появится на пятом месте в первой лавке. Выбор сохраняется для будущих походов.</p>" +
        '<div class="trade">' +
        tradeNames
          .map(
            (name, j) =>
              '<button data-trade="' +
              j +
              '" aria-pressed="' +
              (j === c.trade) +
              '" ' +
              (j && c.lv[4] < j + 4 ? "disabled" : "") +
              ">" +
              name +
              (j && c.lv[4] < j + 4 ? " · " + (j + 4) + " ур." : "") +
              "</button>",
          )
          .join("") +
        "</div>" +
        '<button data-area="4">Развить рынок ›</button>';
    if (page === 3)
      panel.innerHTML =
        head("Добровольное испытание", "Рубеж " + (c.rank || "· мирный")) +
        '<div class="ranks"><button data-delta="-1" ' +
        (!c.rank ? "disabled" : "") +
        ">−</button><b>" +
        c.rank +
        ' / 20</b><button data-delta="1" ' +
        (c.rank >= Math.min(20, Math.max(c.miraRank || 0, ...c.records) + 1)
          ? "disabled"
          : "") +
        ">+</button></div><p>Враги получают +" +
        c.rank * 3.5 +
        "% здоровья и +" +
        c.rank * 1.5 +
        "% атаки. За победы +" +
        c.rank * 5 +
        "% дерева и камня.</p><p>Победите короля на выбранном рубеже, чтобы открыть следующий. Настройка действует на новые походы и Атлас до смены рубежа.</p><h2>Рекорды героев</h2>" +
        heroes
          .map(
            (h, j) =>
              "<p>" +
              h.name +
              " · " +
              (j === 3 ? c.miraRank || 0 : c.records[j]) +
              " / 20</p>",
          )
          .join("");
    const id = c.trail.trip?.id ?? choice;
    present(c, page === 4, id, selected, flash);
    drawLands(map, c, page === 5, focus);
    if (page === 5) panel.innerHTML = landPanel(c, focus, flags);
    if (page === 4) panel.innerHTML = trailPanel(c, id, book, circuit);
    if (page === 1) panel.insertAdjacentHTML("afterbegin", crossingPanel(c));
    paintCrossing(map, c, page);
    siegeBanner(map, c, page);
    seaPier(map, page);
    paintBanks(map, page);
    sagaCity(map, page);
    if (page === 5 && !flags)
      panel.insertAdjacentHTML("afterbegin", siegePanel(c));
    const planning = page === 4 && !book && !c.trail.trip;
    $("#returnTown").hidden = planning;
    $("#sendGuide").hidden = !planning;
    $("#sendGuide").textContent =
      (circuit ? "Три пути · " : "Отправить · ") +
      (circuit ? (id % 3 === 0 ? 60 : 90) : trailLength(id) * 5) +
      " мин";
    if (page === 5 && origin === "home" && !flags) {
      panel.insertAdjacentHTML("afterbegin", btn("toSea", "Море колоколов"));
      $("#toSea").onclick = seaHub;
    }
    const nav = $("#townNav");
    const canRaise = c.lv.filter(
      (_, i) => !blocked(c, i) && affordable(c, buildCost(c, i)),
    ).length;
    const notes = [
      canRaise ? canRaise + " улучш." : "Постройки",
      c.crossing?.path
        ? "Переправа " + c.crossing.progress + "/3"
        : c.crossing?.reward
          ? "Награда"
          : "Поручения",
      c.pack ? cargo[c.pack][0] : "На старт",
      "Ур. " + c.rank,
      trailStatus(c),
      landTitle(c.lands),
    ];
    for (const el of nav.children) {
      const i = +el.dataset.page;
      el.querySelector("small").innerHTML = notes[i];
      el.classList.toggle(
        "noticeDot",
        (i === 0 && canRaise > 0) ||
          (i === 4 && !!c.trail.last && !c.trail.trip),
      );
    }
    panel.scrollTop = 0;
  }
  $("#stocks").onclick = () => {
    if ($("#treasury")) return paint();
    $("#stocks").setAttribute("aria-expanded", true);
    $("#sendGuide").hidden = true;
    $("#returnTown").hidden = false;
    notice.textContent = "";
    panel.innerHTML =
      '<section id="treasury"><h2>Городская казна</h2><p>Доход за 10 минут. Вне игры запасы копятся до 12 часов.</p>' +
      production(c)
        .map((rate, i) => {
          const district = [1, 2, 5][i];
          const source = [
            "Лесопилка",
            "Карьер",
            "Обсерватория с 3 ур.",
            "Победы над стражами",
          ][i];
          const tag = district ? "button" : "div";
          return (
            "<" +
            tag +
            (district ? ' data-area="' + district + '"' : "") +
            ">" +
            materialLabel(c.stock[i], i, null, true) +
            "<small>" +
            source +
            "</small><b>" +
            (rate ? "+" + rate : "—") +
            "</b>" +
            (district ? glyph("more") : "") +
            "</" +
            tag +
            ">"
          );
        })
        .join("") +
      '<button data-page="' +
      page +
      '">Назад</button></section>';
    panel.scrollTop = 0;
    if (
      window.innerWidth < 711 &&
      panel.getBoundingClientRect().top > innerHeight * 0.6
    )
      panel.scrollIntoView({ block: "nearest" });
  };
  $("#rename").onclick = () => {
    $("#stocks").setAttribute("aria-expanded", false);
    $("#sendGuide").hidden = true;
    $("#returnTown").hidden = false;
    panel.innerHTML =
      '<label>Название города<input id="cityInput" maxlength="18" /></label><button id="setName">Сохранить</button><button data-page="' +
      page +
      '">Отмена</button>';
    $("#cityInput").value = c.name;
    $("#cityInput").select();
    $("#cityInput").onkeydown = (e) => {
      if (e.key === "Enter") $("#setName").click();
    };
  };
  view.onclick = (e) => {
    const el = e.target.closest("button");
    if (!el || !view.isConnected || !view.contains(el) || el.disabled) return;
    const d = el.dataset;
    if (el.id === "rename" || el.id === "stocks" || el.id === "returnTown")
      return;
    const latest = cityRead();
    if (JSON.stringify(c) !== JSON.stringify(latest)) {
      c = latest;
      return paint("Город обновлён в другой вкладке.");
    }
    const collected = collectCity(c);
    let msg = collected ? "Добыто " + townGoods(collected) : "",
      flash = false;
    if (finishTrail(c))
      msg = c.trail.trip ? "Этап пройден" : "Отряд вернулся с добычей";
    if (d.siege != null) issueSiege(c, d.siege);
    else if (d.path != null) chooseCrossing(c, +d.path);
    else if (
      d.lumber != null &&
      c.crossing?.path === 1 &&
      !c.crossing.paid &&
      spend(c, [20, 0, 0, 0])
    )
      c.crossing.paid = true;
    else if (d.forfeit != null && c.crossing) c.crossing.reward = 0;
    else if (d.land != null) {
      focus = +d.land;
      flags = false;
    } else if (d.flags != null) flags = !!Number(d.flags);
    else if (d.scoutZone != null) {
      const z = +d.scoutZone;
      choice =
        z * 3 +
        Math.max(
          0,
          c.trail.visits.slice(z * 3, z * 3 + 3).findIndex((v) => !v),
        );
      page = 4;
      book = false;
      if (c.trail.trip) msg = "Дождитесь возвращения отряда";
    } else if (d.banner != null && regionHeld(c.lands, +d.banner - 1)) {
      c.lands.banner = c.lands.banner === +d.banner ? 0 : +d.banner;
      msg = c.lands.banner ? "Знамя выбрано для новых походов" : "Знамя снято";
    } else if (
      el.id === "pinLand" &&
      !landLock(c, focus) &&
      c.lands.marks[focus] < 8
    ) {
      c.lands.pin = c.lands.pin === focus ? -1 : focus;
      msg = c.lands.pin < 0 ? "Цель снята" : "Цель · " + landSites[focus][0];
    } else if (d.guide != null)
      choice = 3 * Math.floor(choice / 3) + Number(d.guide);
    else if (d.place != null) choice = 3 * Number(d.place) + (choice % 3);
    else if (el.id === "circuit") circuit = !circuit;
    else if (d.book != null) book = !!Number(d.book);
    else if (d.charm != null && c.trail.visits[+d.charm - 1]) {
      c.trail.charm = c.trail.charm === +d.charm ? 0 : +d.charm;
      msg = c.trail.charm ? "Оберег выбран для новых походов" : "Оберег снят";
    } else if (el.id === "sendGuide" && !c.trail.trip) {
      c.trail.last = null;
      c.trail.trip = {
        id: choice,
        at: Date.now(),
        wins: 0,
        more: circuit ? 2 : undefined,
      };
      circuit = false;
      msg = "Отряд вышел в путь";
      fx(180);
    } else if (d.area != null) {
      page = 0;
      selected = +d.area;
    } else if (d.page != null) {
      page = +d.page;
      if (page === 4) book = false;
      if (page === 5) flags = false;
    } else if (
      el.id === "raise" &&
      !blocked(c, selected) &&
      spend(c, buildCost(c, selected))
    ) {
      c.lv[selected]++;
      flash = true;
      msg = districts[selected] + " · уровень " + c.lv[selected];
      fx("win");
    } else if (d.law != null) {
      c.law = +d.law;
      msg = "Указ принят для новых походов";
    } else if (d.trade != null) {
      c.trade = +d.trade;
      msg = "Поставка · " + tradeNames[c.trade];
    } else if (d.pack != null) {
      c.pack = +d.pack;
      msg = c.pack ? "Припасы выбраны" : "Заказ отменён";
    } else if (d.delta != null) c.rank += +d.delta;
    else if (
      el.id === "era" &&
      c.lv.every((n) => n === 10) &&
      spend(c, [300, 300, 75, 12])
    ) {
      c.era++;
      msg = "Началась новая эпоха";
    } else if (el.id === "setName") {
      const name = $("#cityInput").value.trim();
      if (!validCity({ ...c, name })) {
        notice.textContent = "Введите 1–18 букв, цифр, пробелов или дефисов";
        return;
      }
      c.name = name;
    }
    if (validCity(c) && cityWrite(c)) {
      const keepScroll =
        el.id === "circuit" ||
        d.place != null ||
        d.banner != null ||
        d.charm != null ||
        d.trade != null ||
        d.pack != null ||
        d.law != null ||
        el.id === "era";
      const offset = panel.scrollTop;
      paint(msg, flash);
      if (keepScroll) panel.scrollTop = offset;
    }
  };
  paint(income ? "Добыто " + townGoods(income) : "");
  const clock = setInterval(() => {
    if (!view.isConnected || !dialog.open) {
      clearInterval(clock);
      return;
    }
    if (document.hidden || $("#cityInput")) return;
    updateTrailClock(c, view);
    if (
      Date.now() - c.at < shiftMs &&
      (!c.trail.trip || trailLeft(c.trail.trip))
    )
      return;
    c = cityRead();
    const gain = collectCity(c),
      arrived = finishTrail(c);
    cityWrite(c);
    if (arrived)
      paint(
        c.trail.trip
          ? "Этап пройден · отряд продолжает путь"
          : "Отряд вернулся с добычей",
      );
    else if (gain) paint("Добыто " + townGoods(gain));
  }, 1000);
}
