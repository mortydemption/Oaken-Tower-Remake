const crossingNames = ["Переправа", "Торговый мост", "Лесная тропа"];
function validCrossing(q) {
  return (
    !q ||
    ([q.serial, q.visits].every((i) => inRange(i, 0, 1e9)) &&
      inRange(q.path, 0, 2) &&
      inRange(q.progress, 0, 3) &&
      inRange(q.reward, 0, 2) &&
      typeof q.paid === "boolean" &&
      Array.isArray(q.book) &&
      q.book.length <= 12 &&
      q.book.every((i) => i === 1 || i === 2) &&
      Array.isArray(q.wins) &&
      q.wins.length === q.progress &&
      q.wins.every((k) => typeof k === "string" && /^[\w-]{1,80}$/.test(k)))
  );
}
const groveCount = (c) => c.trail.visits.slice(0, 3).reduce((a, b) => a + b, 0);
function chooseCrossing(c, path) {
  if (
    c.lands.marks[0] < 2 ||
    ![1, 2].includes(path) ||
    c.crossing?.reward ||
    c.crossing?.path
  )
    return;
  c.crossing = {
    serial: (c.crossing?.serial || 0) + 1,
    path,
    progress: 0,
    visits: groveCount(c),
    paid: false,
    wins: [],
    book: c.crossing?.book || [],
    reward: 0,
  };
}
function crossingReady(c) {
  const q = c.crossing;
  return q?.path === 1 ? q.paid : q?.path === 2 && groveCount(c) > q.visits;
}
function crossingWin(c, g) {
  const q = c.crossing;
  if (!q?.path || g.daily || !crossingReady(c) || !g.trailRun) return;
  const token = g.trailRun + "-" + g.round;
  if (q.wins.includes(token)) return;
  if (
    q.path === 1
      ? new Set(g.slots.filter((x) => x && weapon(x.id)).map((x) => x.id))
          .size < 2
      : affinity(g).filter(Boolean).length < 3
  )
    return;
  q.wins.push(token);
  const label = crossingNames[q.path];
  if (++q.progress === 3) {
    q.book = [q.path, ...q.book].slice(0, 12);
    q.reward = q.path;
    q.path = 0;
    return (
      label +
      " · готово! " +
      (q.reward === 1 ? "Найдите путника" : "Откройте следующий дар")
    );
  }
  return label + " · " + q.progress + " / 3";
}
function crossingPanel(c) {
  const q = c.crossing;
  const content =
    c.lands.marks[0] < 2
      ? '<p>Займите Дубовый брод. Для форпоста нужны две победы с руной. Сделайте брод целью на карте.</p><button data-page="5">К землям</button>'
      : q?.reward
        ? "<p>" +
          crossingNames[q.reward] +
          " · путь открыт. " +
          (q.reward === 1
            ? "Обменяйте товар равной цены у путника вместо его услуги."
            : "На перепутье откройте «Дар» и смените пару талисманов.") +
          " Награда ждёт в походе или Атласе.</p><details><summary>Пропустить награду</summary><button data-forfeit>Отказаться и начать другую историю</button></details>"
        : q?.path
          ? "<p>" +
            crossingNames[q.path] +
            " · " +
            q.progress +
            " / 3</p>" +
            (!crossingReady(c)
              ? q.path === 1
                ? "<button data-lumber " +
                  (c.stock[0] < 20 ? "disabled" : "") +
                  ">Доставить 20 дерева · есть " +
                  c.stock[0] +
                  "</button><small>Дерево дают лесопилка и бои.</small>"
                : '<p>Завершите вылазку в Золотую рощу после выбора тропы.</p><button data-scout-zone="0">К гильдии</button>'
              : "") +
            "<small>Затем победите трижды " +
            (q.path === 1 ? "с двумя разными оружиями" : "с рунами трёх школ") +
            " в походе или Атласе.</small>"
          : '<p>Лира вернулась с брода. «Утром река унесла настил. Купцы просят мост, а следопыты зовут нас в обход». Выбор можно отложить.</p><button data-path="1">Мост · 20 дерева и 3 победы с двумя оружиями</button><small>Один обмен у путника</small><button data-path="2">Тропа · вылазка и 3 победы с тремя школами</button><small>Одна смена дара</small>';
  return (
    '<details class="crossing" ' +
    (q?.path || q?.reward ? "open" : "") +
    "><summary>Лира · Переправа " +
    (q?.path ? q.progress + "/3" : q?.reward ? "◆" : "") +
    "</summary>" +
    content +
    (q?.book.length
      ? "<p>Летопись · " +
        q.book.map((i) => crossingNames[i]).join(" • ") +
        "</p>"
      : "") +
    "</details>"
  );
}
function paintCrossing(map, c, page) {
  map.querySelector(".crossArt")?.remove();
  const path = c.crossing?.book[0];
  if (!path || page >= 4) return;
  const shape =
    path === 1
      ? '<path d="M4 60Q80 2 156 60M4 65Q80 7 156 65" fill="none" stroke="#362514" stroke-width="8"/><path d="M4 58Q80 0 156 58" stroke="#e8bd7a" stroke-dasharray="4 2" stroke-width="9" fill="none"/>'
      : '<path d="M0 58Q42 13 70 40T160 12" stroke="#efbd79" stroke-width="5" stroke-dasharray="2 6" fill="none"/>';
  map.insertAdjacentHTML(
    "beforeend",
    '<svg aria-hidden="true" class="crossArt" viewBox="0 0 160 80">' +
      shape +
      [20, 80, 140]
        .map(
          (x, i) =>
            '<g transform="translate(' +
            x +
            " " +
            (path === 1 ? [45, 26, 45] : [39, 47, 36])[i] +
            ')"><path d="M0 0v-15" stroke="#462a18" stroke-width="3"/><circle cy="-15" r="4" fill="#ffe8a1"/></g>',
        )
        .join("") +
      "</svg>",
  );
}
function redeemCrossing(code, serial) {
  const c = cityRead(),
    q = c.crossing;
  if (s.daily || !q || q.reward !== code || serial !== q.serial) return false;
  q.reward = 0;
  if (!cityWrite(c)) return false;
  undo = null;
  return true;
}
function bridgeTrade() {
  const q = cityRead().crossing;
  if (s.daily || q?.reward !== 1) return;
  const choices = s.shop
    .map((id, i) => {
      if (id == null || s.pin === id) return "";
      const alt = items.findIndex(
        (it, k) =>
          k < 80 &&
          it[2] === items[id][2] &&
          !s.shop.includes(k) &&
          !s.slots.concat(s.relics).some((x) => x?.id === k && x.l === 3),
      );
      return alt < 0
        ? ""
        : '<button data-barter="' +
            i +
            '" data-alt-id="' +
            alt +
            '">' +
            items[id][0] +
            " → " +
            items[alt][0] +
            " · " +
            items[id][2] +
            " зол.</button>";
    })
    .join("");
  if (!choices) return;
  $(".favor").insertAdjacentHTML(
    "afterend",
    '<details class="crossing"><summary>Торговый мост · обмен вместо услуги</summary><p>Заменит товар в лавке. Покупка оплачивается отдельно.</p>' +
      choices +
      "</details>",
  );
  for (const el of dialog.querySelectorAll("[data-barter]"))
    el.onclick = () => {
      if (s.guest == null || !redeemCrossing(1, q.serial)) return;
      s.shop[+el.dataset.barter] = +el.dataset.altId;
      s.met.push(s.guest);
      delete s.guest;
      dialog.close();
      draw();
      toast("Товар заменён");
    };
}
function forestGift() {
  const q = cityRead().crossing,
    site = currentSite(s);
  if (s.daily || q?.reward !== 2 || site?.choice !== null) return;
  const next = Array.from(
    { length: sites.length },
    (_, i) => (site.site + 1 + i) % sites.length,
  ).find((n) => !s.road.some((r) => r.site === n));
  if (next == null) return;
  $("#siteService").insertAdjacentHTML(
    "afterend",
    btn("reroute", "Лесная тропа · сменить дар на «" + sites[next][0] + "»"),
  );
  $("#reroute").onclick = () => {
    if (!redeemCrossing(2, q.serial)) return;
    site.site = next;
    draw();
    roadMenu();
  };
}
