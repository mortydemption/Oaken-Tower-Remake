// Monday UTC. Four prior boards are available at launch.
const weekEpoch = Date.UTC(2026, 10, 16),
  weekAt = (at = Date.now()) =>
    Math.max(0, Math.floor((at - weekEpoch) / 604800000));
function weekBoard(n) {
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
    "R1-" +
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
  const a = /^R1-(\d{1,6})-([01])([01])-([\da-z]{20})$/.exec(code);
  if (!a || +a[1] > weekAt()) throw Error();
  const w = weekBoard(+a[1]),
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
function weekly(w = weekBoard(weekAt())) {
  let books = storage("rvWeeks", []),
    best = books.find((code) => code.startsWith("R1-" + w.n + "-"));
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
        " · R1</b>" +
        (n < weekAt() ? btn("weekNext", "Далее ›") : "<span>Сейчас</span>") +
        "</div>" +
        "<p>" +
        heroes[g.hero].name +
        " · Ледяной дракон · " +
        perks[g.perks[0]][0] +
        "<br>Победите за 40 с. Ещё по звезде за оружие до II уровня и за три пережитых удара.</p>" +
        (result
          ? trialSummary(
              result.run,
              "★ " +
                result.stars +
                " / 3 · Ударов " +
                result.hits +
                " · Оружие " +
                (result.goals[0] ? "до II" : "III"),
            ) + trialJournal(result.run)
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
        (best ? btn("weekBest", "Мой рекорд · ★ " + record) : "") +
        "</div></section>",
    );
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
    if ($("#weekPrev")) $("#weekPrev").onclick = () => weekly(weekBoard(n - 1));
    if ($("#weekNext")) $("#weekNext").onclick = () => weekly(weekBoard(n + 1));
    if ($("#weekBest")) $("#weekBest").onclick = () => weekly(readWeek(best));
    $("#weekClear").onclick = () => weekly(weekBoard(n));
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
        input.setCustomValidity("Проверьте неделю и код R1");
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
                (k) => !k.startsWith("R1-" + n + "-"),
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
