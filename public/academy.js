const syllabi = [
  [
    32,
    30,
    124,
    46,
    "Сталь",
    "На клинке сохранилась зарубка первого караула. Наставник велел ученикам помнить не победу, а руку, державшую щит.",
  ],
  [
    35,
    28,
    125,
    25,
    "Тетива",
    "Лучники Дубового брода узнавали друг друга по паузе между выстрелами. Так отряд вернулся домой сквозь туман.",
  ],
  [
    37,
    30,
    133,
    46,
    "Камень",
    "Кузнец выковал молот из затвора старых ворот. В день осады ученики принесли его туда, где прежде стояли стены.",
  ],
  [
    46,
    30,
    129,
    34,
    "Дуб",
    "Посох прижился в саду Совета. Весной на каждой ветке распустились листья трёх разных цветов.",
  ],
];
profileKeys.push("rvSchool");
profileChecks.push((d, check) => {
  if ("rvSchool" in d) check(inRange(d.rvSchool, 0, 4095));
});
const honours = () => storage("rvSchool", 0);
const mastered = (j, h) => !!(honours() & (1 << (j * 3 + h)));
function lessonGame(j, h) {
  const g = embark(h),
    w = syllabi[j][0];
  g.round = 5;
  g.gold = 0;
  if (!h) g.sky = [3];
  g.slots = (
    w === 35 ? [12, 52, 50, 0, 4, w, 8, 57] : [w, 52, 50, 0, 4, 12, 8, 57]
  ).map((id) => ({ id, l: 2 }));
  return g;
}
function gradeLesson(j, g) {
  const run = trial(g),
    h = g.hero,
    goal = syllabi[j][1 + h];
  const gift = run.events.find((e) => e.gift);
  const value =
    h === 1 ? run.events.reduce((n, e) => n + e.blocked, 0) : gift?.t;
  const ok = run.win && !!gift && (h === 1 ? value >= goal : value <= goal);
  return { run, ok, value, goal };
}
function academy(j = 0) {
  modal(
    "Школы мастеров",
    '<section class="lab" id="academy"><nav class="academyNav">' +
      syllabi
        .map(
          ([id], k) =>
            '<button data-course="' +
            k +
            '" aria-pressed="' +
            (k === j) +
            '">' +
            art(id) +
            "<small>" +
            items[id][0] +
            "</small></button>",
        )
        .join("") +
      "</nav><p>Три урока на одном комплекте. Два обмена ячеек до боя. Город, поход и запас жизней не меняются.</p>" +
      heroes
        .slice(0, 3)
        .map(
          (hero, h) =>
            '<button data-lesson="' +
            h +
            '" class="schoolCard ' +
            (mastered(j, h) ? "honour" : "") +
            '">' +
            crest(h) +
            hero.name +
            " · " +
            callings[h].name +
            (mastered(j, h) ? " ✓" : "") +
            "</button>",
        )
        .join("") +
      btn("tideSchool", "Мира · Две глубины") +
      (heroes.slice(0, 3).some((_, h) => mastered(j, h))
        ? '<div class="outcome"><strong>Хроника · ' +
          syllabi[j][4] +
          "</strong>" +
          syllabi[j][5] +
          "</div>"
        : "<small>Пройдите урок, чтобы открыть страницу хроники и рамку мастера.</small>") +
      btn("returnCodex", "В книгу предметов") +
      "</section>",
  );
  dialog
    .querySelectorAll("[data-course]")
    .forEach((el) => (el.onclick = () => academy(+el.dataset.course)));
  dialog
    .querySelectorAll("[data-lesson]")
    .forEach((el) => (el.onclick = () => teach(j, +el.dataset.lesson)));
  $("#tideSchool").onclick = tideSchool;
  $("#returnCodex").onclick = codex;
}
function teach(j, h) {
  const g = lessonGame(j, h),
    goal = syllabi[j][1 + h];
  const instruction = [
    "Вызовите Звездопад за " +
      sec(goal) +
      " с. Первая руна каждой школы даёт двойной заряд. Близнецы задерживают нижний ряд на 0,5 с.",
    "Поглотите щитом " +
      goal +
      " урона и вызовите Воздаяние. Заряд дают броня, удары врага и блоки.",
    "Выпустите первый залп за " +
      sec(goal) +
      " с. Чередуйте ряды с разными таймерами, дальние атаки дают ещё два заряда.",
  ][h];
  modal(
    heroes[h].name + " · " + syllabi[j][4],
    '<section class="lab" id="lesson"></section>',
  );
  let moves = 0;
  function drawLesson(sel = -1, changed = false) {
    if (changed) moves++;
    $("#lesson").innerHTML =
      "<p>Победите снежного барса. " +
      instruction +
      "</p><small>Осталось обменов · " +
      (2 - moves) +
      "</small>" +
      trialGrid(g.slots, sel) +
      '<footer class="labActions">' +
      btn("cancelLesson", "Сначала") +
      btn("testLesson", "В бой", "gold") +
      "</footer>" +
      btn("allLessons", "К урокам");
    if (moves < 2) wireGrid($("#lesson"), g.slots, sel, drawLesson);
    else
      dialog
        .querySelectorAll("[data-tile]")
        .forEach((el) => (el.disabled = true));
    $("#testLesson").onclick = finish;
    buttons();
  }
  function buttons() {
    $("#cancelLesson").onclick = () => teach(j, h);
    $("#allLessons").onclick = () => academy(j);
  }
  function finish() {
    const { run, ok, value } = gradeLesson(j, g);
    if (ok)
      try {
        localStorage.rvSchool = honours() | (1 << (j * 3 + h));
        if (typeof cloudQueue === "function") cloudQueue();
      } catch {
        toast("Не удалось сохранить награду");
      }
    let row = 0;
    const analysis = run.events.map((e) => {
      if (h === 1) return e.attack || e.gift ? e.detail : "";
      if (h === 0)
        return e.fired
          .filter((x) => school(x.id) >= 0)
          .map((x) => items[x.id][0] + " · " + schools[school(x.id)])
          .join(", ");
      const next = e.fired.reduce((n, x) => n | (x.i < 4 ? 1 : 2), 0);
      if (!next) return "";
      const same = next === row && next !== 3;
      row = next === 3 ? (row === 2 ? 1 : 2) : next;
      return (
        ["", "Верх", "Низ", "Оба ряда"][next] +
        (same ? " · повтор ряда" : "") +
        " · " +
        e.detail
      );
    });
    $("#lesson").innerHTML =
      trialSummary(run, ok ? "Урок пройден ✓" : "Цель не достигнута") +
      "<p>" +
      instruction +
      "</p><p>Результат · " +
      (h === 1
        ? "поглощено " + value
        : value
          ? sec(value) + " с"
          : "нет срабатывания") +
      '</p><div class="chargeTrail">' +
      run.events
        .map((e, i) =>
          analysis[i] || e.gift
            ? '<small class="' +
              (e.gift ? "award" : "") +
              '">' +
              sec(e.t) +
              " с · " +
              (analysis[i] || callings[h].name) +
              " · заряд " +
              e.charge +
              (e.gift ? " ✦" : "") +
              "</small>"
            : "",
        )
        .join("") +
      "</div>" +
      trialJournal(run) +
      '<footer class="labActions">' +
      btn("cancelLesson", "Сначала") +
      btn("allLessons", "К урокам", "gold") +
      "</footer>";
    dialog.scrollTop = 0;
    buttons();
  }
  drawLesson();
}
document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-academy]");
  if (el) academy(+el.dataset.academy);
});
