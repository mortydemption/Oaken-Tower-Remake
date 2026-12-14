// One victory advances one site. The first foothold in each region needs no scouting.
const landSites = [
  [
    "Дубовый брод",
    15,
    65,
    "Возьмите хотя бы одну руну.",
    (g, a) => a.some(Boolean),
  ],
  [
    "Медовая долина",
    24,
    39,
    "Нанесите урон ядом или горением.",
    (g, a) => g.report.dot > 0,
  ],
  [
    "Древо рассвета",
    13,
    15,
    "Возьмите руны трёх разных школ.",
    (g, a) => a.filter(Boolean).length >= 3,
  ],
  [
    "Медные копи",
    44,
    57,
    "Возьмите два разных оружия.",
    (g) => g.slots.filter((x) => x && weapon(x.id)).length >= 2,
  ],
  [
    "Чёрный бастион",
    58,
    33,
    "Создайте за бой не менее 40 щита.",
    (g) => g.report.shield >= 40,
  ],
  [
    "Врата титанов",
    51,
    12,
    "Победите с оружием III уровня.",
    (g) => g.slots.some((x) => x && weapon(x.id) && x.l === 3),
  ],
  [
    "Синий берег",
    82,
    65,
    "Победите за 15 секунд или быстрее.",
    (g) => g.report.time <= 150,
  ],
  [
    "Зеркальные озёра",
    76,
    40,
    "Возьмите два артефакта.",
    (g) => g.relics.filter(Boolean).length === 2,
  ],
  [
    "Лунный храм",
    88,
    15,
    "Соберите резонанс льда или эфира.",
    (g, a) => a[1] >= 3 || a[3] >= 3,
  ],
];
const standards = [
  ["Зелёный шип", "Враг начинает с 2 дозами яда. У героя −3 здоровья."],
  ["Медный лев", "+4 золота на старте. У героя −2 здоровья."],
  ["Синий бастион", "+15 щита. Первая зарядка всех предметов дольше на 0,4 с."],
];
const landMilestones = [0, 2, 5, 8];
const landGrades = ["Вольная земля", "Форпост", "Крепость", "Цитадель"];
const landZone = (i) => Math.floor(i / 3);
const landLevel = (n) => (n >= 8 ? 3 : n >= 5 ? 2 : n >= 2 ? 1 : 0);
const realmComplete = (l) => l.marks.every((n) => n === 8);
const defenseSite = (l) => ((l.defenses || 0) * 4) % 9;
function realmFocus(c) {
  return realmComplete(c.lands)
    ? defenseSite(c.lands)
    : c.lands.pin >= 0
      ? c.lands.pin
      : (landCandidates(c)[0] ?? 0);
}
function newLands() {
  return { marks: Array(9).fill(0), pin: -1, banner: 0, defenses: 0 };
}
function regionHeld(l, z) {
  return l.marks.slice(z * 3, z * 3 + 3).every((n) => n >= 2);
}
function validLands(l) {
  return (
    l &&
    Array.isArray(l.marks) &&
    l.marks.length === 9 &&
    l.marks.every((n) => Number.isInteger(n) && n >= 0 && n <= 8) &&
    (l.defenses === undefined ||
      (Number.isSafeInteger(l.defenses) &&
        l.defenses >= 0 &&
        l.defenses < 1e9)) &&
    Number.isInteger(l.pin) &&
    l.pin >= -1 &&
    l.pin < 9 &&
    Number.isInteger(l.banner) &&
    l.banner >= 0 &&
    l.banner <= 3 &&
    (!l.banner || regionHeld(l, l.banner - 1))
  );
}
function landLock(c, i) {
  const d = i % 3,
    z = landZone(i);
  if (!d) return "";
  if (c.lands.marks[i - 1] < 2)
    return "Сначала займите «" + landSites[i - 1][0] + "».";
  const explored = c.trail.visits
    .slice(z * 3, z * 3 + 3)
    .filter(Boolean).length;
  if (explored < d)
    return (
      "Разведайте маршрут «" +
      trailRoutes[z][0] +
      "» разными спутниками · " +
      explored +
      " / " +
      d
    );
  return "";
}
function landYield(l) {
  // Ether is scarcer. Only the temple and fully upgraded ice region produce it.
  const levels = l.marks.map(landLevel);
  return [0, 1, 2, 3].map((z) =>
    z === 3
      ? 0
      : z === 2
        ? Number(levels[8] > 0) + Number(levels.slice(6).every((n) => n === 3))
        : levels.slice(z * 3, z * 3 + 3).reduce((a, v) => a + v, 0),
  );
}
function landGoal(c, i) {
  const n = c.lands.marks[i],
    level = landLevel(n);
  return level === 3
    ? "Владение полностью укреплено."
    : landSites[i][3] +
        ["", " С 5-го раунда.", " Только в боях со стражами."][level];
}
function landCandidates(c) {
  return landSites
    .map((_, i) => i)
    .filter((i) => c.lands.marks[i] < 8 && !landLock(c, i))
    .sort(
      (a, b) =>
        Number(b === c.lands.pin) - Number(a === c.lands.pin) ||
        landLevel(c.lands.marks[a]) - landLevel(c.lands.marks[b]) ||
        c.lands.marks[b] - c.lands.marks[a],
    );
}
function conquerLand(c, g, loot) {
  if (g.daily) return null;
  const l = c.lands,
    a = affinity(g);
  if (realmComplete(l)) {
    const id = defenseSite(l);
    if (g.round % 4 || !landSites[id][4](g, a)) return null;
    l.defenses = (l.defenses || 0) + 1;
    [36, 36, 12, 3].forEach((v, i) => (loot[i] += v));
    return { id, marks: 8, defended: l.defenses, promoted: true };
  }
  const id = landCandidates(c).find((i) => {
    const stage = landLevel(l.marks[i]);
    return (
      (stage !== 1 || g.round >= 5) &&
      (stage !== 2 || g.round % 4 === 0) &&
      landSites[i][4](g, a)
    );
  });
  if (id == null) return null;
  const marks = ++l.marks[id],
    level = landLevel(marks),
    promoted = level > landLevel(marks - 1);
  const banner = marks === 2 && regionHeld(l, landZone(id));
  if (promoted) {
    const bonus = [16 * level, 16 * level, 4 * level, level];
    bonus.forEach((v, i) => (loot[i] += v));
  }
  if (marks === 8 && l.pin === id) l.pin = -1;
  return { id, marks, promoted, banner, crowned: realmComplete(l) };
}
function landReport(entry) {
  if (!entry) return "";
  const { id, marks, promoted, banner } = entry,
    lv = landLevel(marks);
  return (
    '<button class="landResult ' +
    (promoted ? "landWon" : "") +
    '" data-realm="' +
    id +
    '"><b>⚑</b> ' +
    landSites[id][0] +
    " · " +
    (entry.defended
      ? "Оборона №" + entry.defended
      : entry.crowned
        ? "Корона трёх земель"
        : banner
          ? "Открыто знамя"
          : promoted
            ? landGrades[lv]
            : marks + " / " + landMilestones[lv + 1]) +
    " ›</button>"
  );
}
function applyStandard(index, b) {
  if (!index) return;
  if (index === 3) {
    b.shield += 15;
    b.ready = b.ready.map((n) => n + 4);
  } else {
    b.top -= index === 1 ? 3 : 2;
    b.hp = b.top;
    if (index === 1) b.poison = Math.min(b.harmony[2] ? 12 : 10, b.poison + 2);
  }
}
function landTitle(l) {
  return l.marks.reduce((sum, n) => sum + landLevel(n), 0) + " / 27";
}
function drawLands(map, c, active, focus) {
  const btn = map.querySelector("#worldKey");
  btn.hidden = map.classList.contains("journey");
  btn.dataset.page = active ? "0" : "5";
  btn.innerHTML = active ? "‹ Город" : "⚑ Земли · " + landTitle(c.lands);
  map.classList.toggle("world", active);
  const board = map.querySelector("#landBoard");
  board.hidden = !active;
  if (!active) return;
  const l = c.lands;
  let roads = "",
    nodes = "";
  landSites.forEach(([name, x, y], i) => {
    const level = landLevel(l.marks[i]),
      locked = landLock(c, i);
    const from = i % 3 ? landSites[i - 1] : ["", 50, 79];
    roads +=
      '<path class="' +
      (locked ? "closed" : level ? "heldRoad" : "frontier") +
      '" d="M' +
      from[1] +
      " " +
      from[2] +
      " Q" +
      (x + (x < 50 ? 5 : -5)) +
      " " +
      from[2] +
      " " +
      x +
      " " +
      y +
      '"/>';
    nodes +=
      '<button class="landPoint tier' +
      level +
      (locked ? " sealed" : "") +
      '" style="left:' +
      x +
      "%;top:" +
      y +
      '%" data-land="' +
      i +
      '" aria-label="' +
      name +
      " · " +
      (locked ? "Закрыто" : landGrades[level]) +
      '" aria-pressed="' +
      (focus === i) +
      '"><span>' +
      (locked ? "◆" : level ? ["", "Ⅰ", "Ⅱ", "Ⅲ"][level] : "⚑") +
      "</span>" +
      (realmComplete(l) && defenseSite(l) === i
        ? "<b>♛</b>"
        : l.pin === i
          ? "<b>★</b>"
          : "") +
      "</button>";
  });
  board.innerHTML =
    '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="border" d="M32 0Q37 30 29 48T34 80 M67 0Q74 27 65 48T66 80"/>' +
    roads +
    "</svg>" +
    nodes +
    '<div class="landLabel">' +
    landSites[focus][0] +
    "</div>";
}
function landPanel(c, i, flags) {
  const l = c.lands,
    n = l.marks[i],
    level = landLevel(n),
    z = landZone(i),
    lock = landLock(c, i);
  let body =
    '<div class="trailTabs"><button data-flags="0" aria-pressed="' +
    !flags +
    '">Земли · ' +
    landTitle(l) +
    '</button><button data-flags="1" aria-pressed="' +
    flags +
    '">Знамёна · ' +
    standards.filter((_, j) => regionHeld(l, j)).length +
    "/3</button></div>";
  if (flags)
    return (
      body +
      "<p>Займите все три земли области, чтобы открыть знамя. Оно действует со следующего похода или пути Атласа. Нажмите повторно, чтобы снять.</p>" +
      standards
        .map(
          ([name, effect], j) =>
            '<button class="bannerPick" data-banner="' +
            (j + 1) +
            '" aria-pressed="' +
            (l.banner === j + 1) +
            '" ' +
            (regionHeld(l, j) ? "" : "disabled") +
            ">" +
            standardArt(j + 1) +
            "<b>" +
            (l.banner === j + 1 ? "✓ " : "") +
            name +
            "</b><small>" +
            trailRoutes[j][0] +
            " · " +
            l.marks.slice(j * 3, j * 3 + 3).filter((v) => v >= 2).length +
            "/3</small><span>" +
            effect +
            "</span></button>",
        )
        .join("")
    );
  body +=
    '<div class="landInfo"><small>' +
    trailRoutes[z][0] +
    " · " +
    landGrades[level] +
    "</small><h2>" +
    landSites[i][0] +
    "</h2>";
  if (realmComplete(l)) {
    const next = defenseSite(l);
    return (
      body +
      '</div><div class="landInfo"><small>♛ Корона трёх земель · отражено атак ' +
      (l.defenses || 0) +
      "</small><h2>Оборона · " +
      landSites[next][0] +
      "</h2><p>Победите стража в раунде 4, 8 или 12. " +
      landSites[next][3] +
      "</p>" +
      townGoods([36, 36, 12, 3]) +
      '<p class="quiet">После победы оборона переходит в следующую землю. При поражении владения остаются у вас.</p></div>'
    );
  }
  if (lock)
    body +=
      "<p>" +
      lock +
      "</p>" +
      (l.marks[i - 1] < 2
        ? '<button data-land="' + (i - 1) + '">К соседней земле ›</button>'
        : '<button data-scout-zone="' + z + '">К разведчикам ›</button>');
  else {
    body +=
      '<div class="landSteps">' +
      Array.from(
        { length: 8 },
        (_, j) => '<i class="' + (n > j ? "taken" : "") + '"></i>',
      ).join("") +
      "</div><p>" +
      landGoal(c, i) +
      "</p>";
    if (level < 3)
      body +=
        "<small>" +
        landGrades[level + 1] +
        " · " +
        n +
        " / " +
        landMilestones[level + 1] +
        '</small><div class="landPay">' +
        townGoods([16, 16, 4, 1].map((v) => v * (level + 1))) +
        '</div><button id="pinLand" aria-pressed="' +
        (l.pin === i) +
        '">' +
        (l.pin === i ? "★ Приоритет · снять" : "Сделать целью") +
        "</button>";
  }
  return (
    body +
    "</div><p>" +
    (z < 2
      ? "Каждый уровень даёт +6 " + (z ? "камня" : "дерева") + " в час."
      : "Лунный храм даёт 6 эфира в час. Три ледяные цитадели дают ещё 6.") +
    "</p><small>Доход владений в час</small><div>" +
    (townGoods(landYield(l).map((v) => v * 6)) || "Пока нет") +
    '</div><p class="quiet">Победа в походе или Атласе продвигает одну землю. Сначала выбранную, затем подходящую с наименьшим уровнем. Поражения сохраняют прогресс.</p>'
  );
}

// Each standard uses the same silhouette in the city and on the field.
function standardArt(n) {
  const ink = ["#145745", "#982f1d", "#214a87"][n - 1];
  const crest = [
    '<path d="M24 50V23m0 17Q6 34 13 22q9 3 11 18Zm0-5q2-14 13-16 2 12-13 16Zm0-6q-9-8 0-16 9 8 0 16Z"/>',
    '<path d="m24 14 8 6 7-3-2 12-4 15-9 7-9-7-4-15-2-12 7 3Zm-10 13 6 4-1-5m15 1-6 4 1-5m-8 12h6l-3 4Zm3 4-5 2m5-2 5 2"/>',
    '<path d="M24 12 29 25 39 31 29 36 24 50 19 36 9 31 19 25ZM24 21v20m-7-10h14M12 17l4 5m20-5-4 5M12 45l4-5m20 5-4-5"/>',
  ][n - 1];
  return (
    '<svg class="realmSilk" aria-hidden="true" viewBox="0 0 48 76" stroke-linejoin="round" stroke-linecap="round" fill="none" stroke="#ffe1a0" stroke-width="1.6"><path d="M5 4h38v53L24 72 5 57Z" fill="' +
    ink +
    '"/><path stroke="#0c0e23" opacity=".32" stroke-width="5" d="M10 6v51m26-51v51"/><path d="M9 9h30v46L24 66 9 55Z" opacity=".6"/>' +
    crest +
    '<path d="M2 4h44" stroke-width="4"/></svg>'
  );
}
