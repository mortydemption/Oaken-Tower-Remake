const threats = [
  [
    "Ледяной обоз",
    "Первая зарядка верхнего ряда на 0,6 с дольше. Перенесите быстрые предметы вниз или ускорьте их.",
  ],
  [
    "Осадные кузницы",
    "Каждые пять волн прямого урона дают врагу 18 щита. Попробуйте тяжёлые удары или яд.",
  ],
  [
    "Пепельная буря",
    "При 50% здоровья врага его атака растёт на 15%. Горение или 4 дозы яда в момент перехода гасят бурю.",
  ],
];
const siegeNames = ["Белый перевал", "Железная клятва", "Пепельная корона"];
function validSiege(a) {
  return (
    a &&
    inRange(a.mask, 0, 7) &&
    inRange(a.badges, 0, 7) &&
    inRange(a.serial, 1, 1e8) &&
    typeof a.decision === "boolean" &&
    typeof a.paused === "boolean" &&
    typeof a.night === "boolean" &&
    (!a.decision || countBits(a.mask) >= 2)
  );
}
function siegeRound(a) {
  return 4 * (4 - countBits(a.mask));
}
function issueSiege(c, op) {
  if (!realmComplete(c.lands)) return;
  const a = c.siege;
  if (!a?.mask) {
    if (op !== "start" && !(op === "night" && a?.badges)) return;
    c.siege = {
      mask: 7,
      serial: (a?.serial || 0) + 1,
      badges: a?.badges || 0,
      paused: false,
      decision: false,
      night: op === "night",
    };
  } else if (op === "pause") a.paused = !a.paused;
  else if (a.decision && ["0", "1", "2"].includes(op) && a.mask & (1 << op)) {
    a.mask &= ~(1 << op);
    a.decision = false;
  }
}
function siegeStamp(g, c) {
  const a = c.siege;
  if (
    g.daily ||
    g.sky ||
    !a?.mask ||
    a.paused ||
    a.decision ||
    g.round !== siegeRound(a)
  )
    return null;
  return { serial: a.serial, mask: a.mask, night: a.night };
}
function siegeFinish(c, g) {
  const a = c.siege,
    x = g.siege;
  if (
    !a ||
    !x ||
    !a.mask ||
    a.decision ||
    x.serial !== a.serial ||
    x.mask !== a.mask ||
    g.round !== siegeRound(a) ||
    g.daily ||
    g.sky
  )
    return;
  if (a.mask === 1 || a.mask === 2 || a.mask === 4) {
    const ending = siegeNames[Math.log2(a.mask)];
    a.badges |= a.mask;
    a.mask = 0;
    return "Победа · герб «" + ending + "»";
  }
  a.decision = true;
  return "Осада отражена · выберите угрозу";
}
function siegeText(a) {
  return threats
    .map(([name, body], i) =>
      !(a.mask & (1 << i))
        ? ""
        : "<p><b>" +
          name +
          "</b> · " +
          (i === 0 && a.night
            ? body.replace("верхнего", "нижнего").replace("вниз", "вверх")
            : body) +
          "</p>",
    )
    .join("");
}
function siegePanel(c) {
  if (!realmComplete(c.lands)) return "";
  const a = c.siege;
  const control = (op, label) =>
    '<button data-siege="' + op + '">' + label + "</button>";
  return (
    '<details class="crossing" ' +
    (a?.mask ? "open" : "") +
    "><summary>Осады · " +
    (a?.decision
      ? "выбор угрозы"
      : a?.mask
        ? "раунд " + siegeRound(a)
        : "За короной") +
    "</summary>" +
    (a?.mask
      ? "<p>" +
        (a.night ? "Ночная стража" : "Дневная стража") +
        " · " +
        (a.decision
          ? "Устраните одну угрозу. Остальные перейдут к следующему стражу."
          : a.paused
            ? "Осады приостановлены."
            : "Цель · " +
              ["Златокрыл", "Ледяной дракон", "Теневой король"][
                siegeRound(a) / 4 - 1
              ]) +
        "</p>" +
        siegeText(a) +
        (a.decision
          ? threats
              .map(([name], i) =>
                a.mask & (1 << i) ? control(i, "Снять · " + name) : "",
              )
              .join("")
          : control(
              "pause",
              a.paused ? "Продолжить осады" : "Приостановить до боя",
            ))
      : "<p>Три осады Золотой долины в обычном походе. Раунды 4, 8 и 12. Между победами снимайте по угрозе. При поражении сохраняются и владения, и этап. Обычная оборона продолжается.</p>" +
        siegeText({ mask: 7 }) +
        control("start", "Начать кампанию") +
        (a?.badges
          ? control("night", "Ночная стража · лёд в нижнем ряду")
          : "")) +
    (a?.badges
      ? "<p>Гербы · " +
        siegeNames.filter((_, i) => a.badges & (1 << i)).join(" · ") +
        "</p>"
      : "") +
    "</details>"
  );
}
function siegeBanner(map, c, page) {
  map.querySelector(".siegeCrests")?.remove();
  if (!c.siege?.badges || page > 3) return;
  map.insertAdjacentHTML(
    "beforeend",
    '<div class="siegeCrests">' +
      siegeNames
        .map((name, i) =>
          c.siege.badges & (1 << i)
            ? '<span title="' + name + '">' + crest(i) + "</span>"
            : "",
        )
        .join("") +
      "</div>",
  );
}
