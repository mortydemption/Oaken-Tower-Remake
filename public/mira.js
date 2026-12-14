// Preserve the three legacy positions. New progress has its own named slot.
const pilotIds = ["alden", "roland", "eyra", "mira"];
heroes.push({
  name: "Мира",
  role: "Хранительница прилива",
  atlas: "cast",
  kit: [46, 4, 0],
  skill:
    "Линза запоминает школу соседней руны. При полной сетке срабатывает защита.",
});
heroes.forEach((h, i) => (h.key = pilotIds[i]));
legacies.push([
  ["Морская пена", [5, 9, 35]],
  ["Тихий свет", [12, 50, 4]],
]);
sigils.push("M4 20Q12 3 20 20T36 20M20 2Q4 21 20 37Q36 21 20 2Z");
callings.push({
  name: "Линза прилива",
  resource: "Эхо",
  color: "#71e4e4",
  limit: 1,
  rule: "Коснитесь пустой ячейки до боя. Линза запоминает соседнюю руну. Предмет из другого ряда выпускает эхо школы. Полная сетка даёт 6 щита.",
  base: "Огонь · поджог, лёд · щит, лес · яд, эфир · удар",
  hint: "Поставьте линзу рядом с быстрой руной.",
  paths: ["Отлив", "Прилив", "Штиль"],
  tiers: [
    [
      ["Запруда", "Эхо откладывает 6 щита до следующего удара."],
      ["Солёная вода", "Эхо добавляет яд и поддерживает огонь."],
      ["Гладь", "Удерживает эхо до атаки врага. +14 урона."],
    ],
    [
      ["Пена", "Эхо даёт 4 щита."],
      ["Глубина", "+3 урона за дозу яда."],
      ["Свет", "Лечение на 4."],
    ],
    [
      ["Залив", "Каждое второе эхо даёт 12 щита."],
      ["Шквал", "Двойной урон эха по горящим целям."],
      ["Затишье", "Перезарядка быстрее на 0,6 с."],
    ],
  ],
});
function lensOf(g) {
  return inRange(g.lens, 0, 7) && !g.slots[g.lens]
    ? g.lens
    : g.slots.indexOf(null);
}
function tideGift(s, b, fired) {
  const g = b.gift,
    i = lensOf(s),
    [a, c, d] = g.picks;
  if (i < 0) {
    if (b.turn < 26 || g.next > b.turn) return null;
  } else {
    if (!g.memory) {
      const source = fired.find(
        (x) =>
          school(x.id) >= 0 &&
          s.slots[x.i].id !== 13 &&
          adjacent(s, i).includes(x.i),
      );
      if (!source) return null;
      g.memory = {
        school: school(source.id),
        level: source.m,
        id: source.id,
        at: b.turn,
      };
      g.charge = 1;
      return null;
    }
    if (fired.some((x) => x.i >= 4 !== i >= 4)) g.release = true;
    if (!g.release || b.turn < g.next || (a === 2 && b.next > 1)) return null;
  }
  const m = g.memory,
    k = m?.school;
  g.count++;
  g.charge = 0;
  g.next = b.turn + (d === 2 ? 20 : 26);
  g.release = false;
  g.memory = null;
  let damage = m ? Math.round(m.level * (k === 3 ? 10 : 5)) : 0,
    guard = m ? (k === 1 ? 5 : 0) : 6,
    heal = 0;
  if (m) {
    if (k === 0 || a === 1) b.fire = Math.max(b.fire, 15);
    if (k === 2 || a === 1)
      b.poison = Math.min(b.harmony[2] ? 12 : 10, b.poison + 1);
    if (!a) g.reserve = 6;
    if (a === 2) damage += 14;
    if (c === 0) guard += 4;
    if (c === 1) damage += b.poison * 3;
    if (c === 2) heal = Math.min(4, b.top - b.hp);
    if (d === 0 && g.count % 2 === 0) guard += 12;
    if (d === 1 && b.fire) damage *= 2;
  }
  g.damage += damage;
  g.guard += guard;
  g.heal += heal;
  return {
    damage,
    guard,
    heal,
    notes: [m ? "Эхо · " + schools[k] : "Полная сетка"],
  };
}
const lensText =
  "Выберите пустую ячейку для линзы. Соседняя руна записывает школу, затем другой ряд выпускает ослабленное эхо. Восьмой предмет вместо линзы даёт 6 щита каждые 2,6 с.";
seaHooks.heroes = () => heroes;
onSea("game", (a, g) => {
  if (a.hero === 3) {
    g.hero = 3;
    g.lens = a.lens;
    g.talents = Array(3).fill(a.tide || 0);
  }
});
onSea("panel", (a, sel) =>
  a.hero === 3 && a.mode === "camp"
    ? '<details class="forgeVow"><summary>Линза · ' +
      (lensOf(a) < 0 ? "Защита" : "№" + (lensOf(a) + 1)) +
      " · " +
      callings[3].paths[a.tide || 0] +
      "</summary><p>" +
      lensText +
      "</p>" +
      callings[3].tiers[0]
        .map(
          ([name, text], i) =>
            '<button data-tide="' +
            i +
            '">' +
            callings[3].paths[i] +
            " · " +
            text +
            "</button>",
        )
        .join("") +
      "</details>" +
      (sel >= 0 && !a.slots[sel] ? btn("setLens", "Линза сюда") : "")
    : "",
);
onSea("wire", (a, sel, refresh) => {
  if (a.hero !== 3) return;
  dialog
    .querySelector('[data-tile="' + lensOf(a) + '"]')
    ?.classList.add("aquaLens");
  if ($("#setLens"))
    $("#setLens").onclick = () => {
      a.lens = sel;
      refresh();
    };
  dialog.querySelectorAll("[data-tide]").forEach(
    (el) =>
      (el.onclick = () => {
        a.tide = +el.dataset.tide;
        refresh();
      }),
  );
});
function tideSchool() {
  const g = embark(3);
  g.round = 5;
  g.slots = [46, 4, 52, 5, 0, 1, 9, null].map((id) =>
    id === null ? null : { id, l: 2 },
  );
  let lesson;
  function show(i = -1) {
    modal(
      "Мира · Две глубины",
      '<section class="lab voyage"><p>' +
        lensText +
        "</p><p>Один бюджет. Сравните обе победы. В обмен на восьмую вещь посох теряет уровень.</p>" +
        trialGrid(g.slots, i) +
        btn("depth", g.full ? "Вернуть линзу" : "Заполнить восьмую ячейку") +
        btn("testDepth", "Испытать", "gold") +
        (lesson
          ? trialSummary(lesson, "Срабатываний · " + lesson.state.gift.count) +
            trialJournal(lesson)
          : "") +
        btn("backDepth", "К урокам") +
        "</section>",
    );
    dialog
      .querySelector('[data-tile="' + lensOf(g) + '"]')
      ?.classList.add("aquaLens");
    wireGrid(dialog, g.slots, i, (k) => {
      lesson = null;
      show(k);
    });
    $("#depth").onclick = () => {
      g.full = !g.full;
      g.slots.find((x) => x?.id === 46).l = g.full ? 1 : 2;
      if (g.full) g.slots[g.slots.indexOf(null)] = { id: 6, l: 1 };
      else g.slots[g.slots.findIndex((x) => x?.id === 6)] = null;
      lesson = null;
      show();
    };
    $("#testDepth").onclick = () => {
      lesson = trial(g);
      show();
    };
    $("#backDepth").onclick = () => academy();
  }
  show();
}
profileChecks.push((d, check) => {
  if (d.rvStars?.mira)
    check(
      Array.isArray(d.rvStars.mira) &&
        d.rvStars.mira.length === 6 &&
        d.rvStars.mira.every((v) => inRange(v, 0, 3)),
    );
  for (const g of [d.rvVoyage, d.rvSea])
    if (g?.lens != null) check(inRange(g.lens, 0, 7));
});
profileChecks.push((d, check) => {
  for (const g of [
    d.runosvet,
    d.rvDay,
    d.rvVoyage,
    d.rvSea,
    ...(d.rvHistory || []),
    ...(d.rvDesigns?.list || []),
  ])
    if (g?.pilot != null) check(g.pilot === pilotIds[g.hero]);
});
