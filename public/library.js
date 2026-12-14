// Durable progress keys only. Never export credentials, sync state or the rollback slot.
const profileKeys = [
  "runosvet",
  "rvDay",
  "rvVoyage",
  "rvCity",
  "rvStars",
  "rvHistory",
  "runosvetWins",
  "rvDesigns",
  "rvSide",
  "rvLight",
  "rv-music",
  "rv-air",
  "rv-fx",
  "rv-battle",
  "rv-nature",
  "effects",
];
const profileRead = () => ({
  version: 1,
  time: Date.now(),
  data: Object.fromEntries(
    profileKeys
      .filter((k) => localStorage.getItem(k) != null)
      .map((k) => [k, JSON.parse(localStorage[k])]),
  ),
});
const inRange = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
function validateProfile(payload) {
  const { version, data: d, time } = payload;
  if (
    version !== 1 ||
    !Number.isSafeInteger(time) ||
    !d ||
    Array.isArray(d) ||
    typeof d !== "object" ||
    !Object.keys(d).length ||
    Object.keys(d).some((k) => !profileKeys.includes(k))
  )
    throw Error("Неверный формат");
  const check = (x) => {
    if (!x) throw Error("Повреждены данные профиля");
  };
  function safe(o, depth = 0) {
    check(depth < 18);
    if (typeof o === "string") check(!/[<>&"'\x00-\x1f]/.test(o));
    if (o && typeof o === "object")
      for (const [key, v] of Object.entries(o)) {
        check(
          /^[\w.-]+$/.test(key) &&
            !["__proto__", "constructor", "prototype"].includes(key),
        );
        safe(v, depth + 1);
      }
  }
  safe(d);
  const gear = (a, n, lo, hi) =>
    Array.isArray(a) &&
    a.length === n &&
    a.every(
      (x) => x === null || (x && inRange(x.id, lo, hi) && inRange(x.l, 1, 3)),
    );
  if ("rvCity" in d) check(validCity(d.rvCity));
  for (const key of ["runosvet", "rvDay", "rvVoyage"]) {
    if (!(key in d)) continue;
    const g = d[key];
    check(
      g &&
        inRange(g.round, 1, 12) &&
        inRange(g.lives, 0, 3) &&
        inRange(g.gold, 0, 10000) &&
        [1, 2, 4].includes(g.speed) &&
        ["shop", "reward", "retry", "lost", "won"].includes(g.stage),
    );
    check(
      (g.hero == null || inRange(g.hero, 0, g.sky ? 3 : 2)) &&
        gear(g.slots, 8, 0, 63) &&
        gear(g.relics, 2, 64, 79) &&
        Array.isArray(g.shop) &&
        g.shop.length === 5 &&
        g.shop.every((i) => i === null || inRange(i, 0, 79)),
    );
    check(
      Array.isArray(g.perks) &&
        g.perks.every((i) => inRange(i, 0, 5)) &&
        (g.unique == null || inRange(g.unique, 80, 95)) &&
        (g.guest == null || inRange(g.guest, 0, 7)),
    );
    check(
      validGuild(g) &&
        validRoad(g) &&
        validTalents(g) &&
        validPlans(g) &&
        validSky(g) &&
        validCharter(g.charter),
    );
    check(
      !!g.sky === (key === "rvVoyage") &&
        !!g.daily === (key === "rvDay") &&
        (!g.daily || /^\d{4}-\d{2}-\d{2}$/.test(g.daily)),
    );
    if (g.stage !== "shop")
      check(
        g.report &&
          inRange(g.report.id, 0, 63) &&
          inRange(g.report.time, 1, 500),
      );
    if (g.choices)
      check(
        Array.isArray(g.choices) && g.choices.every((i) => inRange(i, 0, 5)),
      );
    if (g.met)
      check(Array.isArray(g.met) && g.met.every((i) => inRange(i, 0, 7)));
    setup(structuredClone(g));
  }
  if ("rvStars" in d)
    for (const key of ["marks", "heroes"]) {
      const row = d.rvStars[key];
      check(
        Array.isArray(row) &&
          row.length === (key === "marks" ? 18 : 3) &&
          row.every((n) => inRange(n, 0, 3)),
      );
    }
  if ("runosvetWins" in d)
    check(
      Array.isArray(d.runosvetWins) &&
        d.runosvetWins.every((i) => inRange(i, 0, 111)),
    );
  function record(r) {
    check(
      r &&
        inRange(r.round, 1, 12) &&
        Array.isArray(r.slots) &&
        gear(r.slots, r.slots.length, 0, 111) &&
        r.slots.length <= 12 &&
        (r.hero == null || inRange(r.hero, 0, 3)) &&
        (!r.sky || (Array.isArray(r.sky) && r.sky.every(validSign))),
    );
    if (r.layout)
      check(
        gear(r.layout, 8, 0, 63) &&
          gear(r.relics, 2, 64, 79) &&
          validTalents(r) &&
          validCharter(r.charter) &&
          (!r.marks ||
            (Array.isArray(r.marks) &&
              r.marks.every((i) => i == null || inRange(i, 0, 3)))),
      );
  }
  if ("rvHistory" in d) {
    check(Array.isArray(d.rvHistory) && d.rvHistory.length <= 40);
    d.rvHistory.forEach(record);
  }
  if ("rvDesigns" in d) {
    const a = d.rvDesigns;
    check(
      Array.isArray(a.list) &&
        a.list.length <= 3 &&
        inRange(a.active, -1, a.list.length - 1),
    );
    a.list.forEach((r) => {
      record(r);
      check(r.layout);
    });
  }
  for (const hook of profileChecks) hook(d, check);
  return payload;
}
const profileChecks = [];
function replaceProfile(incoming) {
  validateProfile(incoming);
  const old = profileRead();
  const apply = (profile) => {
    for (const k of profileKeys)
      if (!(k in profile.data)) localStorage.removeItem(k);
    for (const [k, v] of Object.entries(profile.data))
      localStorage.setItem(k, JSON.stringify(v));
  };
  // Write a complete local rollback before touching any active key.
  localStorage.rvRollback = JSON.stringify(old);
  try {
    apply(incoming);
  } catch (e) {
    apply(old);
    throw e;
  }
}
function profileTitle(p) {
  const d = p.data,
    g = d.runosvet,
    c = d.rvCity;
  return (
    new Date(p.time).toLocaleString("ru") +
    " · " +
    (heroes[g?.hero]?.name || "Без героя") +
    " · " +
    (g ? "Раунд " + g.round : "Новый поход") +
    " · " +
    (c ? c.name + " ур. " + c.lv[0] : "Без города") +
    " · " +
    (d.rvHistory?.length || 0) +
    " записей"
  );
}
function restoreNow(p) {
  try {
    replaceProfile(p);
    sessionStorage.removeItem("mode");
    location.reload();
  } catch {
    toast("Не удалось восстановить копию. Проверьте данные и свободное место.");
  }
}
function vault() {
  modal(
    "Копия профиля",
    '<section class="lab"><p>Походы, город, летопись, открытия и настройки этого браузера. Перед заменой останется одна резервная копия.</p><button id="getFile">Скачать профиль</button><label class="filePick">Открыть файл<input type="file" id="readFile" accept=".json,application/json"></label>' +
      (storage("rvRollback", null)
        ? btn("restoreOld", "Открыть предыдущую копию")
        : "") +
      '<div id="checkFile" role="status"></div></section>',
  );
  $("#getFile").onclick = () => {
    const url = URL.createObjectURL(
        new Blob([JSON.stringify(profileRead())], { type: "application/json" }),
      ),
      a = document.createElement("a");
    a.download = "runosvet-" + dayId() + ".json";
    a.href = url;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  };
  async function preview(read) {
    const box = $("#checkFile");
    box.replaceChildren();
    try {
      const data = validateProfile(await read());
      box.innerHTML =
        "<p>Сейчас · " +
        profileTitle(profileRead()) +
        "</p><p>В копии · " +
        profileTitle(data) +
        '</p><button class="gold">Заменить профиль целиком</button>';
      box.querySelector("button").onclick = () => restoreNow(data);
    } catch {
      box.textContent = "Файл не подходит. Прогресс сохранён.";
    }
  }
  $("#readFile").onchange = (e) =>
    preview(async () => {
      const file = e.target.files[0];
      if (!file || file.size > 1500000) throw Error();
      return JSON.parse(await file.text());
    });
  if ($("#restoreOld"))
    $("#restoreOld").onclick = () => preview(() => storage("rvRollback", null));
}
function designBook() {
  return storage("rvDesigns", null) || { list: [], active: -1 };
}
function saveDesigns(a) {
  try {
    localStorage.rvDesigns = JSON.stringify(a);
    if (typeof cloudQueue === "function") cloudQueue();
    if (!$("#game").hidden && !running && s.stage === "shop") draw();
    return true;
  } catch {
    toast("Недостаточно места для чертежей");
    return false;
  }
}
function designLabel(r) {
  return (
    (heroes[r.hero]?.name || "Странник") +
    " · " +
    r.day +
    " · " +
    (r.won ? "Победа" : "Раунд " + r.round)
  );
}
function designList() {
  const a = designBook();
  modal(
    "Книга сборок",
    '<section class="lab"><p>Три избранных чертежа. Активный отмечает нужные товары. Сохранить сборку можно в летописи.</p>' +
      a.list
        .map((r, i) =>
          btn("design" + i, (i === a.active ? "◆ " : "") + designLabel(r)),
        )
        .join("") +
      btn("toHistory", "Открыть летопись") +
      "</section>",
  );
  a.list.forEach(
    (r, i) => ($("#design" + i).onclick = () => designDetails(r, i)),
  );
  $("#toHistory").onclick = historyModal;
}
function designDetails(r, index = -1) {
  const a = designBook(),
    live = !$("#game").hidden && !running && s.stage === "shop",
    gear = r.layout || r.slots.slice(0, 8);
  const c = r.charter,
    owned = live
      ? s.slots
          .concat(s.relics)
          .filter(Boolean)
          .map((x) => x.id)
      : [];
  const missing = live
    ? r.slots.filter((x) => x && x.id < 80 && !owned.includes(x.id))
    : [];
  const plan = capturePlan({ ...r, slots: gear });
  if (!live || !collection(s).includes(plan.pendant))
    plan.pendant = plan.anchor = null;
  if (live && s.hero !== r.hero) plan.talents = s.talents || [0, 0, 0];
  const fit = live && r.layout ? fitPlan(s, plan) : null;
  const roles = ["школа", "оружие", "защита", "артефакт"];
  const notes = missing
    .map((x) => {
      const k = category(x.id),
        alt = s.shop.find(
          (i) =>
            i != null &&
            i !== x.id &&
            category(i) === k &&
            (k !== 0 || school(i) === school(x.id)),
        );
      return (
        "<p>" +
        items[x.id][0] +
        " · " +
        (k ? roles[k] : schools[school(x.id)]) +
        "<small>" +
        items[x.id][1](x.l) +
        "</small>" +
        (alt != null
          ? '<button data-alt="' +
            s.shop.indexOf(alt) +
            '">Сравнить · ' +
            items[alt][0] +
            " · " +
            projectedLinks(alt).length +
            " новых связок</button>"
          : "") +
        "</p>"
      );
    })
    .join("");
  modal(
    "Чертёж",
    '<section class="lab"><h3>' +
      designLabel(r) +
      '</h3><div class="designIcons">' +
      r.slots
        .map((x) => (x ? "<span>" + art(x.id) + roman[x.l] + "</span>" : ""))
        .join("") +
      "</div>" +
      (r.layout
        ? "<p>" +
          [
            r.daily ? "Испытание" : r.sky ? "Атлас" : "Поход",
            r.talents
              ?.map((x, i) => callings[r.hero]?.tiers[i][x][0])
              .join(" · "),
            r.marks
              ?.map((x, i) => (x != null ? stamp(x) + " №" + (i + 1) : ""))
              .filter(Boolean)
              .join(" "),
            c?.[6] ? "Оберег · " + trailFinds[c[6] - 1][0] : "",
            c?.[7] ? "Знамя · " + standards[c[7] - 1][0] : "",
          ]
            .filter(Boolean)
            .join(" · ") +
          "</p>"
        : "<p>Старая запись. Расстановка и таланты неизвестны.</p>") +
      (fit
        ? "<p>Доступная расстановка · связки " +
          links(s).length +
          " → " +
          links(fit).length +
          "</p>" +
          trialGrid(fit.slots) +
          btn("applyDraft", "Применить из имеющихся вещей")
        : "") +
      (index >= 0
        ? btn(
            "trackDraft",
            a.active === index ? "Снять цель" : "Следить в лавке",
            "gold",
          ) + btn("dropDraft", "Удалить чертёж")
        : r.layout
          ? btn("storeDraft", "Сделать чертежом", "gold")
          : "") +
      notes +
      "</section>",
  );
  dialog.querySelectorAll("[data-tile]").forEach((el) => (el.disabled = true));
  dialog.querySelectorAll("[data-alt]").forEach(
    (el) =>
      (el.onclick = () => {
        dialog.close();
        $('[data-buy="' + el.dataset.alt + '"]')
          ?.closest("article")
          ?.querySelector(".inspect")
          ?.click();
      }),
  );
  if (fit)
    $("#applyDraft").onclick = () => {
      takeSnapshot();
      s = fit;
      sel = -1;
      dialog.close();
      draw();
      toast("Расстановка применена. Можно отменить.");
    };
  if (index < 0 && r.layout)
    $("#storeDraft").onclick = () => {
      if (a.list.length === 3)
        return toast("Все три места заняты. Удалите один чертёж в книге.");
      a.list.push(r);
      if (saveDesigns(a)) designDetails(r, a.list.length - 1);
    };
  if (index >= 0) {
    $("#trackDraft").onclick = () => {
      a.active = a.active === index ? -1 : index;
      if (saveDesigns(a)) designList();
    };
    $("#dropDraft").onclick = () => {
      a.list.splice(index, 1);
      if (a.active === index) a.active = -1;
      else if (a.active > index) a.active--;
      if (saveDesigns(a)) designList();
    };
  }
}
function markDesign() {
  const book = designBook(),
    target = book.list[book.active];
  if (!target) return;
  s.shop.forEach((id, i) => {
    if (id != null && target.slots.some((x) => x?.id === id)) {
      const el = $('[data-buy="' + i + '"]')
        ?.closest("article")
        ?.querySelector("strong");
      if (el) {
        el.classList.add("goalItem");
        el.setAttribute("title", "Цель чертежа");
      }
    }
  });
}
