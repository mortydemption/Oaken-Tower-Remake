// Monday UTC. Four prior boards are available at launch.
const weekEpoch = Date.UTC(2026, 10, 16),
  weekAt = (at = Date.now()) =>
    Math.max(0, Math.floor((at - weekEpoch) / 604800000));
const weekRules = [
  [
    7,
    2,
    "Поддержите огонь при ледяном дыхании",
    "Сохраните 1 монету",
    [0, 17, 1, 4, 6, 52, 39, 15, 25, 50],
  ],
  [
    6,
    1,
    "Сорвите щит тремя источниками урона или ядом",
    "Не берите броню сверх стартовой",
    [9, 10, 8, 1, 12, 32, 54, 5, 0, 55],
  ],
  [
    5,
    0,
    "Защитите метку соседней бронёй или двумя школами",
    "Сохраните отмеченную вещь сверху",
    [52, 50, 0, 4, 8, 9, 12, 35, 39, 6],
  ],
  [
    7,
    1,
    "Погасите дыхание горением",
    "Выиграйте без артефактов",
    [17, 19, 3, 1, 0, 54, 4, 11, 10, 6],
  ],
  [
    6,
    0,
    "Сорвите щит тремя источниками урона или ядом",
    "Сохраните 1 монету",
    [9, 24, 1, 12, 5, 15, 41, 4, 50, 6],
  ],
  [
    5,
    2,
    "Защитите метку соседней бронёй или двумя школами",
    "Сохраните отмеченную вещь снизу",
    [50, 54, 20, 24, 9, 4, 1, 12, 37, 35],
  ],
];
function weekBoard(n, r2 = false) {
  if (r2) {
    const rule = weekRules[n % 6],
      g = embark(rule[1]);
    if (n % 6 === 4) g.slots[4].id = 8;
    g.daily = "weekly";
    g.seed = (n + 1) * 1733;
    g.round = 8;
    g.challenge = rule[0];
    g.gold = 4;
    g.perks = [3];
    for (const x of g.slots) if (x) x.l = 2;
    const start = g.slots.filter(Boolean).map((x) => x.id);
    const stock = [...new Set([...rule[4], ...roll(g), 5, 66, 69])].filter(
      (id) => !start.includes(id),
    );
    return {
      r2: true,
      n,
      g,
      paths: [1, 0],
      stock,
      guest: (n * 3 + 2) % 8,
      start,
      path: 0,
      gift: 0,
    };
  }
  const g = embark(n % 3);
  g.daily = "weekly";
  g.seed = Math.imul(n + 521, 2654435761) >>> 0;
  g.round = 3;
  planVisit(g);
  const guest = g.guest;
  delete g.guest;
  const paths = offers(g)
    .filter((x) => x !== 2)
    .slice(0, 2);
  const stock = [
    ...new Set([...roll(g), ...roll(g), ...roll(g), 0, 1, 5, 9, 6]),
  ].filter((id) => !g.slots.some((x) => x?.id === id));
  g.round = 8;
  g.gold = 4;
  g.perks = [3];
  if (paths.includes(3)) g.perks = [0];
  if (paths.every((x) => x === 3 || x === 0)) g.perks = [5];
  for (const x of g.slots) if (x) x.l = 2;
  return {
    n,
    g,
    paths,
    stock,
    guest,
    start: g.slots.filter(Boolean).map((x) => x.id),
    path: 0,
    gift: 0,
  };
}
function weekPrice(w, x) {
  return Number(!w.start.includes(x.id)) + x.l - 2;
}
function weekBuy(w, id) {
  const list = id >= 64 ? w.g.relics : w.g.slots,
    x = list.find((v) => v?.id === id);
  if (!w.g.gold || x?.l === 3) return;
  if (x) x.l++;
  else if (w.stock.includes(id) && list.includes(null))
    list[list.indexOf(null)] = { id, l: 2 };
  else return;
  w.g.gold--;
}
function weekCode(w) {
  return (
    (w.r2 ? "R2-" : "R1-") +
    w.n +
    "-" +
    w.path +
    w.gift +
    "-" +
    [...w.g.slots, ...w.g.relics]
      .map((x) =>
        (x ? x.id + 1 + 80 * (x.l - 2) : 0).toString(36).padStart(2, "0"),
      )
      .join("")
  );
}
function readWeek(code) {
  const a = /^R[12]-(\d{1,6})-([01])([01])-([\da-z]{20})$/.exec(code);
  if (!a || +a[1] > (code[1] === "2" ? Math.max(5, weekAt()) : weekAt()))
    throw Error();
  const w = weekBoard(+a[1], code[1] === "2"),
    seen = new Set();
  w.path = +a[2];
  w.gift = +a[3];
  const cards = a[4].match(/../g).map((pair, i) => {
    const k = parseInt(pair, 36) - 1;
    if (k < 0) return null;
    const id = k % 80,
      x = { id, l: 2 + Math.floor(k / 80) };
    if (
      x.l > 3 ||
      seen.has(id) ||
      id >= 64 !== i >= 8 ||
      (!w.start.includes(id) && !w.stock.includes(id))
    )
      throw Error();
    seen.add(id);
    w.g.gold -= weekPrice(w, x);
    return x;
  });
  if (!w.start.every((id) => seen.has(id)) || w.g.gold < 0) throw Error();
  w.g.slots = cards.slice(0, 8);
  w.g.relics = cards.slice(8);
  if (weekCode(w) !== code) throw Error();
  return w;
}
function weekGame(w) {
  return {
    ...w.g,
    perks: [...w.g.perks, w.paths[w.path]],
    unique: 80 + w.guest * 2 + w.gift,
  };
}
function weekTrial(w) {
  const run = trial(weekGame(w)),
    hits = run.events.filter((e) => e.attack).length;
  const goals = [
    !w.g.slots.some((x) => x && weapon(x.id) && x.l > 2),
    hits >= 3,
  ];
  if (w.r2) {
    const e = run.events.find((x) => x.move?.special);
    goals[0] = !!e?.move.counter;
    goals[1] = [
      w.g.gold > 0,
      w.g.slots.filter((x) => x && armour(x.id)).length ===
        w.start.filter(armour).length,
      e?.move.target >= 0 && e.move.target < 4,
      w.g.relics.every((x) => !x),
      w.g.gold > 0,
      e?.move.target >= 4,
    ][w.n % 6];
  }
  return {
    run,
    hits,
    goals,
    stars: run.win ? 1 + goals.filter(Boolean).length : 0,
  };
}
profileKeys.push("rvWeeks");
profileChecks.push((d, check) => {
  if ("rvWeeks" in d) {
    check(Array.isArray(d.rvWeeks) && d.rvWeeks.length <= 2000);
    for (const code of d.rvWeeks)
      check(typeof code === "string" && readWeek(code));
  }
});
function weekly(w = weekBoard(weekAt(), true)) {
  let books = storage("rvWeeks", []),
    best = books.find((code) =>
      code.startsWith((w.r2 ? "R2-" : "R1-") + w.n + "-"),
    );
  let result;
  function paint(sel = -1) {
    const { g, n, paths, guest } = w,
      game = weekGame(w),
      list = [...g.slots, ...g.relics],
      pick = list[sel],
      code = weekCode(w);
    const card = (id, l) =>
      art(id) +
      "<b>" +
      items[id][0] +
      "</b><small>" +
      items[id][1](l) +
      "</small>";
    const option = (key, i, content) =>
      "<button data-" +
      key +
      '="' +
      i +
      '" aria-pressed="' +
      (w[key] === i) +
      '">' +
      content +
      "</button>";
    const record = best ? weekTrial(readWeek(best)).stars : 0;
    modal(
      "Вызов недели",
      '<section class="lab weekly"><div class="weekHead">' +
        (n ? btn("weekPrev", "‹ Архив") : "<span></span>") +
        "<b>" +
        new Date(weekEpoch + n * 604800000).toISOString().slice(0, 10) +
        (w.r2 ? " · R2</b>" : " · R1</b>") +
        (n < (w.r2 ? Math.max(5, weekAt()) : weekAt())
          ? btn("weekNext", "Далее ›")
          : "<span>Сейчас</span>") +
        "</div>" +
        btn("changeRule", w.r2 ? "Архив R1 · дракон" : "Открыть R2") +
        "<p>" +
        heroes[g.hero].name +
        " · " +
        foes[g.challenge || 7] +
        " · " +
        perks[g.perks[0]][0] +
        (w.r2
          ? "<br>★ Победа · ★ " +
            weekRules[n % 6][2] +
            " при первом особом приёме · ★ " +
            weekRules[n % 6][3] +
            ". Без события защиты звезда за него не даётся.</p>"
          : "<br>Победите за 40 с. Ещё по звезде за оружие до II уровня и за три пережитых удара.</p>") +
        (result
          ? trialSummary(
              result.run,
              "★ " +
                result.stars +
                (w.r2
                  ? " / 3 · " +
                    result.goals
                      .map(
                        (v, i) => (v ? "✓ " : "× ") + ["Защита", "Условие"][i],
                      )
                      .join(" · ")
                  : " / 3 · Ударов " +
                    result.hits +
                    " · Оружие " +
                    (result.goals[0] ? "до II" : "III")),
            ) +
            decisiveMoment(result.run) +
            trialJournal(result.run)
          : "<small>4 монеты на всё. Вещь II уровня или улучшение до III стоит 1. Две ячейки меняются местами по касанию.</small>") +
        trialGrid(g.slots, sel) +
        '<div class="duo">' +
        g.relics
          .map((x, i) =>
            x
              ? option("relic", i, items[x.id][0] + " " + roman[x.l])
              : "<small>Артефакт " + (i + 1) + "</small>",
          )
          .join("") +
        "</div>" +
        (pick
          ? '<div class="weekPick">' +
            card(pick.id, pick.l) +
            (pick.l < 3 && g.gold ? btn("weekUp", "До III · 1") : "") +
            (weekPrice(w, pick)
              ? btn("weekSell", "Вернуть · +" + weekPrice(w, pick))
              : "") +
            "</div>"
          : "") +
        "<small>Связки · " +
        (links(game)
          .map((z) => z.title)
          .join(" · ") || "нет") +
        '</small><h3>Развилка</h3><div class="duo">' +
        paths
          .map((k, i) =>
            option(
              "path",
              i,
              perks[k][0] + "<small>" + perks[k][1] + "</small>",
            ),
          )
          .join("") +
        "</div><h3>" +
        visitors[guest][0] +
        '</h3><div class="duo">' +
        [0, 1]
          .map((i) => option("gift", i, card(80 + guest * 2 + i, 1)))
          .join("") +
        "</div><h3>Лавка · " +
        g.gold +
        ' мон.</h3><div class="duo">' +
        w.stock
          .map((id) => {
            const x = list.find((y) => y?.id === id),
              ok =
                g.gold &&
                (!x ? (id >= 64 ? g.relics : g.slots).includes(null) : x.l < 3);
            return (
              '<button data-buyweek="' +
              id +
              '" ' +
              (ok ? "" : "disabled") +
              ">" +
              card(id, x ? 3 : 2) +
              (x ? "III" : "II") +
              "</button>"
            );
          })
          .join("") +
        '</div><label>Код сборки · без данных профиля<input id="weekString" maxlength="42" autocomplete="off" spellcheck="false"></label><div class="duo">' +
        btn("weekCopy", "Скопировать") +
        btn("weekLoad", "Открыть код") +
        '</div><div class="labActions">' +
        btn("weekRun", "Бой · " + g.gold + " мон.", "gold") +
        btn("weekClear", "Сначала") +
        (best ? btn("weekBest", "Рекорд ★ " + record) : "") +
        "</div></section>",
    );
    $("#changeRule").onclick = () => weekly(weekBoard(n, !w.r2));
    const input = $("#weekString");
    input.value = code;
    input.onclick = () => input.select();
    dialog.querySelectorAll("[data-tile]").forEach((el, i) => {
      if (list[i])
        el.querySelector("small").textContent += " " + roman[list[i].l];
    });
    const refresh = (i = -1) => {
      const top = dialog.scrollTop;
      result = null;
      paint(i);
      dialog.scrollTop = top;
    };
    wireGrid(dialog, g.slots, sel < 8 ? sel : -1, refresh);
    for (const key of ["path", "gift", "relic", "buyweek"])
      dialog.querySelectorAll("[data-" + key + "]").forEach(
        (el) =>
          (el.onclick = () => {
            const i = +el.dataset[key];
            if (key === "relic") return paint(i + 8);
            if (key === "buyweek") weekBuy(w, i);
            else w[key] = i;
            refresh();
          }),
      );
    if ($("#weekSell"))
      $("#weekSell").onclick = () => {
        g.gold += weekPrice(w, pick);
        if (w.start.includes(pick.id)) pick.l = 2;
        else (sel < 8 ? g.slots : g.relics)[sel % 8] = null;
        refresh();
      };
    if ($("#weekUp"))
      $("#weekUp").onclick = () => {
        weekBuy(w, pick.id);
        refresh(sel);
      };
    if ($("#weekPrev"))
      $("#weekPrev").onclick = () => weekly(weekBoard(n - 1, w.r2));
    if ($("#weekNext"))
      $("#weekNext").onclick = () => weekly(weekBoard(n + 1, w.r2));
    if ($("#weekBest")) $("#weekBest").onclick = () => weekly(readWeek(best));
    $("#weekClear").onclick = () => weekly(weekBoard(n, w.r2));
    $("#weekCopy").onclick = async () => {
      input.value = code;
      try {
        await navigator.clipboard.writeText(code);
        toast("Код скопирован");
      } catch {
        input.select();
      }
    };
    $("#weekLoad").onclick = () => {
      try {
        weekly(readWeek(input.value.trim()));
      } catch {
        input.setCustomValidity("Проверьте неделю и код R1 или R2");
        input.reportValidity();
        input.oninput = () => input.setCustomValidity("");
      }
    };
    $("#weekRun").onclick = () => {
      result = weekTrial(w);
      if (result.stars > record) {
        try {
          localStorage.rvWeeks = JSON.stringify(
            [
              code,
              ...storage("rvWeeks", []).filter(
                (k) => !k.startsWith((w.r2 ? "R2-" : "R1-") + n + "-"),
              ),
            ].slice(0, 2000),
          );
          if (typeof cloudQueue === "function") cloudQueue();
          best = code;
        } catch {
          toast("Не удалось записать рекорд");
        }
      }
      paint();
    };
  }
  paint();
}
