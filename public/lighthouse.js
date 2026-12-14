// A chapter is a deterministic starting snapshot plus the route through it.
// Alternative timelines never write the active campaign or grant rewards.
const sagaRead = () => storage("rvSaga", null);
const voyageActs = [
  [
    "Гавань",
    "Разбитый маяк",
    "Солёные склады",
    "Затопленный рынок",
    "Гавань Варрена",
    "Треснувший колокол зовёт на помощь. Лира видит огни судна там, где вчера был берег.",
  ],
  [
    "Стеклянный берег",
    "Отмель осколков",
    "Цех витражей",
    "Базар теней",
    "Зеркальный форт",
    "В окнах мастерской отражается город завтрашнего дня. Мастер просит оставить ему чертёж оружия.",
  ],
  [
    "Собор",
    "Пустые причалы",
    "Последняя лодка",
    "Врата прилива",
    "Собор под водой",
    "Вода вошла в город. До звона успеет вернуться одна лодка. Кто займёт её первым?",
  ],
];
const dawns = [
  [
    "Огни на воде",
    "Вы вывели семьи. Уцелевшие зажгли тысячу ламп. Лира разбирает ставни пустого дома и строит школу для детей.",
    "Маяк и жилые дома",
  ],
  [
    "Стеклянное солнце",
    "Вы вывели мастеров. Каждый принёс по осколку. В полдень свет из цветной башни вновь достиг дальнего берега.",
    "Башня мастеров",
  ],
  [
    "Флот рассвета",
    "Вы вывели экипаж Варрена. Бывшие соперники разделили вахту. За кормой первого корабля поднимаются десятки парусов.",
    "Новая флотилия",
  ],
];
profileKeys.push("rvSaga");
profileChecks.push((d, check) => {
  const a = d.rvSaga;
  if (!a) return;
  validateSea(a, check);
  check(
    inRange(a.chapter, 0, 2) &&
      inRange(a.root, 0, 4294967295) &&
      Array.isArray(a.history) &&
      a.history.length === a.chapter + Number(a.mode === "won") &&
      inRange(a.endings, 0, 7) &&
      !a.alternate,
  );
  for (const [i, r] of a.history.entries())
    check(
      r.id === a.root + "-" + i &&
        inRange(r.choice, 1, i === 0 ? 2 : 3) &&
        inRange(r.bank, 0, 3) &&
        inRange(r.title, 0, 3) &&
        inRange(r.token, 0, 3) &&
        inRange(r.oath, -1, 2) &&
        inRange(r.ford, 0, 2),
    );
  if (a.pilot !== undefined) check(a.pilot === pilotIds[a.hero]);
  if (a.chapter && a.route) check(inRange(a.choice, 1, 3));
  if (a.mode === "won")
    check(
      a.step === 3 &&
        a.history.at(-1).choice === (a.chapter ? a.choice : a.route),
    );
  if (a.choice != null) check(inRange(a.choice, 1, 3));
});
function sagaChapter(h, root, history = [], endings = 0, alternate = false) {
  const chapter = history.length,
    seed = (root + Math.imul(chapter, 2654435761)) >>> 0;
  const a = seaNew(h, seed),
    last = history.at(-1);
  Object.assign(a, {
    chapter,
    root,
    history: structuredClone(history),
    endings,
    alternate,
    title: history[0]?.title ?? seaRng(a, 2)(4),
    scar: !!chapter,
    previous: last?.bank || 0,
    ford: history[0]?.ford ?? a.ford,
    journal: [],
    gallery: [],
    pier: !!chapter,
    trophy: last?.token || 0,
  });
  if (chapter === 1) a.slots[2] = { id: 5, l: 1 };
  if (chapter === 2) {
    a.slots[2] = { id: 5, l: 2 };
    a.slots[5] = { id: 9, l: 1 };
    if (last.bank === 1) a.coins++;
    if (last.bank === 2) a.cargo = true;
  }
  return a;
}
function sagaSave(a, replace = false) {
  if (a.alternate) return true;
  const old = sagaRead();
  if (!replace && (!old || old.root !== a.root || old.rev !== a.rev)) {
    toast("Версия карты изменилась. Откройте хронику заново.");
    return false;
  }
  const saved = { ...a, rev: a.rev + 1, updated: Date.now() };
  try {
    localStorage.rvSaga = JSON.stringify(saved);
    Object.assign(a, saved);
    cloudQueue();
    sagaHome();
    return true;
  } catch {
    toast("Свободного места для главы не хватает.");
    return false;
  }
}
function changeChapter(a, index, alt = false) {
  const x = sagaChapter(
    a.hero,
    a.root,
    a.history.slice(0, index),
    a.endings,
    alt || a.alternate,
  );
  x.rev = a.rev;
  if (alt) x.ford = a.history[index].ford;
  if (sagaSave(x)) seaCamp(x);
}
function sagaChoice(a, k) {
  if (a.mode !== "fork" || !a.chapter || !inRange(k, 1, 3)) return;
  a.mode = "camp";
  a.choice = k;
  a.route = 2;
  if (a.chapter === 1) {
    const item = a.slots.find((x) => vowGear.includes(x?.id));
    if (item) a.vow = { type: k - 1, id: item.id };
    if (!a.contract) a.contract = k;
  } else if (k === 1) a.coins++;
  else if (k === 2) a.cargo = true;
  else a.crew = true;
}
function chapterFork(a) {
  if (a.chapter === 1)
    return (
      "<h3>Клятва под стеклом</h3><p>Если договор ещё не заключён, берег получат покровители выбранной клятвы.</p>" +
      vows
        .map(
          ([name, desc], i) =>
            '<button data-chapterpick="' +
            (i + 1) +
            '">' +
            name +
            " · " +
            residents[i + 1][0] +
            "<small>" +
            desc +
            "</small></button>",
        )
        .join("")
    );
  if (a.chapter === 2)
    return (
      "<h3>Кого вывести первым?</h3><p>Решение определит судьбу гавани.</p>" +
      [
        "Семьи · +1 монета",
        "Мастеров · одно улучшение",
        "Команду Варрена · 18 щита в Соборе",
      ]
        .map(
          (title, i) =>
            '<button data-chapterpick="' + (i + 1) + '">' + title + "</button>",
        )
        .join("")
    );
  return "";
}
function sagaTitle(a) {
  return ["I", "II", "III"][a.chapter] + " · " + voyageActs[a.chapter][0];
}
function sagaMemory(a) {
  return a.history
    .map(
      (r, i) =>
        "<article><b>" +
        voyageActs[i][0] +
        "</b><p>" +
        [
          r.choice === 1
            ? "Груз спасён, колокол у Варрена"
            : "Груз потерян, смотрительница жива",
          r.oath < 0 ? "Клятва утрачена" : vows[r.oath]?.[0],
          dawns[r.choice - 1]?.[0],
        ][i] +
        " · " +
        residents[r.bank][0] +
        "</p><small>Варрен " +
        seaTitles[r.title] +
        " · " +
        seaTokens[r.token] +
        (r.arm != null && items[r.arm] ? " · " + items[r.arm][0] : "") +
        "</small></article>",
    )
    .join("");
}
function chartArt(a) {
  const final = a.history.length === 3;
  return (
    '<div class="oceanChart end' +
    (final ? a.choice : 0) +
    '"><svg viewBox="0 0 420 197" aria-hidden="true"><defs><pattern id="surf" width="28" height="11" patternUnits="userSpaceOnUse"><path d="M2 4 Q7 10 14 4T26 4" stroke="#c2f8db" stroke-opacity=".13" fill="none"/></pattern></defs><path fill="url(#surf)" d="M0 0H420V197H0Z"/><g fill="#394e49" stroke="#ddbb7e" stroke-width="2"><path d="M-1 71L51 82L46 111L88 106L129 134L111 178L85 182L64 205H-1Z"/><path d="M134 67L161 16L219 26L242 12L278 51L235 88L189 71L168 85Z"/><path d="M287 189L301 121L336 106L381 125L410 84L446 113L460 203Z"/></g><path d="M42 140L71 91L93 141L113 158H18ZM181 52L209 6L244 60ZM313 148L344 86L375 155Z" fill="#c99757" opacity=".45"/><g stroke="#ffe2a4" fill="none" stroke-width="2"><path d="M58 141C146 ' +
    (a.history[0]?.choice === 1 ? 193 : 53) +
    " 133 29 206 51S290 " +
    (a.history[1]?.choice === 3 ? 193 : 27) +
    ' 347 139" stroke-dasharray="5 5"/><circle cx="361" cy="38" r="23"/><path d="M360 7L365 33L390 38L365 43L360 70L355 43L330 38L355 33Z"/></g></svg>' +
    voyageActs
      .map(
        (act, i) =>
          '<button data-act="' +
          i +
          '" ' +
          (i >= a.history.length ? "disabled" : "") +
          ">" +
          ["I", "II", "III"][i] +
          "<small>" +
          act[0] +
          "</small></button>",
      )
      .join("") +
    "</div>"
  );
}
function sagaMap(a) {
  const final = a.history.length === 3;
  modal(
    "Последний маяк",
    '<section class="lab voyage saga">' +
      chartArt(a) +
      (final
        ? '<div class="dawn end' +
          a.choice +
          '">' +
          portBuilding(a.choice, false) +
          "<h3>" +
          dawns[a.choice - 1][0] +
          "</h3><p>" +
          dawns[a.choice - 1][1] +
          "</p></div>"
        : "") +
      "<p>Развязок в основной истории · " +
      countBits(a.endings) +
      " / 3. Нажмите на пройденную главу для другого пути на копии. Закрытие окна завершает пробу.</p>" +
      sagaMemory(a) +
      (a.alternate
        ? btn("trueStory", "Вернуться в свою историю")
        : final
          ? btn("newTale", "Новая кампания")
          : btn("backTale", "Продолжить")) +
      "</section>",
  );
  dialog
    .querySelectorAll("[data-act]:enabled")
    .forEach(
      (el) => (el.onclick = () => changeChapter(a, +el.dataset.act, true)),
    );
  if ($("#trueStory")) $("#trueStory").onclick = () => sagaLobby();
  if ($("#backTale")) $("#backTale").onclick = () => seaCamp(a);
  if ($("#newTale")) $("#newTale").onclick = () => sagaLobby(true);
}
function sagaLobby(newGame = false) {
  const a = sagaRead(),
    finished = a?.history.length === 3;
  if (a && !newGame) {
    modal(
      "Последний маяк",
      '<section class="lab voyage saga">' +
        chartArt(a) +
        "<h3>" +
        sagaTitle(a) +
        "</h3><p>" +
        heroes[a.hero].name +
        " · " +
        seaLocation(a) +
        " · " +
        ["Сборы", "Выбор пути", "Победа", "Отступление"][
          ["camp", "fork", "won", "lost"].indexOf(a.mode)
        ] +
        "</p><small>" +
        new Date(a.updated).toLocaleDateString("ru") +
        " · " +
        voyageActs[a.chapter][5] +
        "</small>" +
        btn(
          "continueTale",
          finished ? "Увидеть рассвет" : "Продолжить главу",
          "gold",
        ) +
        btn("seeChart", "Моя история") +
        btn("replaceTale", "Начать заново") +
        "</section>",
    );
    $("#continueTale").onclick = () => (finished ? sagaMap(a) : seaCamp(a));
    $("#replaceTale").onclick = () => sagaLobby(true);
    $("#seeChart").onclick = () => sagaMap(a);
    dialog
      .querySelectorAll("[data-act]:enabled")
      .forEach(
        (el) => (el.onclick = () => changeChapter(a, +el.dataset.act, true)),
      );
    return;
  }
  modal(
    "Последний маяк",
    '<section class="lab voyage saga">' +
      seaScape(null) +
      "<p>Три главы · три рассвета. Спасите гавань, принесите клятву и выберите пассажиров последней лодки. Прогресс сохраняется после каждого решения. Обычные походы и экспедиции останутся на месте.</p>" +
      (a
        ? "<p>Новая история заменит текущую карту. Открытые развязки сохранятся.</p>"
        : "") +
      '<div class="duo">' +
      heroes
        .map(
          (h, i) =>
            '<button data-storyhero="' +
            i +
            '">' +
            art(h.kit[0]) +
            h.name +
            "<small>" +
            h.role +
            "</small></button>",
        )
        .join("") +
      "</div></section>",
  );
  dialog.querySelectorAll("[data-storyhero]").forEach(
    (el) =>
      (el.onclick = () => {
        const start = () => {
          const x = sagaChapter(
            +el.dataset.storyhero,
            crypto.getRandomValues(new Uint32Array(1))[0],
            [],
            a?.endings || 0,
          );
          if (sagaSave(x, true)) seaCamp(x);
        };
        if (a)
          modal(
            "Заменить карту?",
            "Неоконченная глава и прежний маршрут будут потеряны.",
            { Отмена: () => sagaLobby(), Начать: start },
          );
        else start();
      }),
  );
}
function sagaHome() {
  const sub = $("#home .subtitle");
  sub.classList.add("sagaLink");
  sub.setAttribute("role", "button");
  sub.tabIndex = 0;
  sub.textContent = sagaRead()
    ? "Последний маяк · продолжить ›"
    : "Последний маяк · кампания ›";
  sub.onclick = () => sagaLobby();
  sub.onkeydown = (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      sub.click();
    }
  };
}
onSea("place", (a) =>
  a.chapter > 0 ? voyageActs[a.chapter][a.step + 1] : undefined,
);
onSea("setup", (g, b) => {
  const a = g.sea;
  if (a.chapter === 1) {
    b.k = [2, 9, 4, 7][a.step];
    b.max = b.enemy = Math.round(b.max * 1.09);
    b.atk += 2;
    if (a.step === 3) {
      b.sea.trick = null;
      b.sea.next = Infinity;
    }
  }
  if (a.chapter === 2) {
    if (a.step !== 3) b.k = [4, 2, 10][a.step];
    if (a.crew && a.step === 3) b.shield += 18;
    if (a.history[1].bank === 3 && a.step === 2) b.atk -= 8;
    if (a.step === 3 && a.history[0].choice === 1) {
      b.sea.next = 1;
      b.sea.trick = { kind: a.history[0].token, slot: a.history[0].slot ?? 0 };
    }
  }
});
onSea("finish", (a, r) => {
  if (a.chapter == null || !r.win) return;
  if (a.chapter === 2 && a.step === 3 && a.mode === "camp") a.cathedral = true;
  if (a.mode !== "won" || a.history.length !== a.chapter) return;
  const choice = a.chapter ? a.choice : a.route;
  a.history.push({
    id: a.root + "-" + a.chapter,
    choice,
    bank: a.contract || 0,
    title: a.title,
    token: a.intel?.kind || 0,
    slot: a.intel?.slot ?? 0,
    ford: a.ford,
    arm: a.vow?.id ?? a.slots.find((x) => x && weapon(x.id))?.id ?? null,
    oath: a.vow?.type ?? -1,
  });
  if (a.chapter === 2 && !a.alternate) a.endings |= 1 << (choice - 1);
});
onSea("panel", (a) => {
  if (a.chapter == null) return "";
  const end = a.mode === "won";
  return (
    '<div class="sagaStep"><b>' +
    sagaTitle(a) +
    (a.alternate ? " · копия" : "") +
    "</b>" +
    (a.step === 0 ? "<p>" + voyageActs[a.chapter][5] + "</p>" : "") +
    (a.chapter === 2 && a.step === 0
      ? "<small>" +
        [
          "Помощников нет.",
          "Лоцманы принесли монету.",
          "Стекольщики оставили улучшение.",
          "Спасатели ослабят врага у врат.",
        ][a.history[1].bank] +
        "</small>"
      : "") +
    (a.cathedral
      ? "<p>" +
        (a.history[0].choice === 1
          ? "Варрен вернул колокол. Пробейте щит одной волной. " +
            seaTokens[a.history[0].token]
          : "Смотрительница отвела Варрена. Цепи колокола сняты.") +
        "</p>"
      : "") +
    (end
      ? btn(
          "chapterNext",
          a.chapter === 2
            ? "Последний рассвет"
            : "Следующая глава · " + voyageActs[a.chapter + 1][0],
          "gold",
        )
      : a.mode === "lost"
        ? btn("chapterRetry", "Пересобрать и повторить", "gold") +
          btn("chapterReset", "С начала главы")
        : "") +
    "</div>"
  );
});
onSea("wire", (a, sel, refresh) => {
  if (a.chapter == null) return;
  dialog.querySelectorAll("[data-chapterpick]").forEach(
    (el) =>
      (el.onclick = () => {
        sagaChoice(a, +el.dataset.chapterpick);
        refresh();
      }),
  );
  if ($("#chapterNext"))
    $("#chapterNext").onclick = () =>
      a.chapter === 2 ? sagaMap(a) : changeChapter(a, a.chapter + 1);
  if ($("#chapterReset"))
    $("#chapterReset").onclick = () =>
      modal(
        "Начать главу заново?",
        "Только эта глава вернётся к первому узлу.",
        { Отмена: () => seaCamp(a), Начать: () => changeChapter(a, a.chapter) },
        false,
      );
  if ($("#chapterRetry"))
    $("#chapterRetry").onclick = () => {
      a.mode = "camp";
      refresh();
    };
});
function sagaCity(map, page) {
  map.querySelector(".horizon")?.remove();
  const a = sagaRead();
  if (!a?.history?.length || page > 3) return;
  map.insertAdjacentHTML(
    "beforeend",
    '<div class="horizon end' +
      (a.choice || 0) +
      '">' +
      a.history
        .map((r, i) =>
          portBuilding(i === 2 ? r.choice : r.bank || i + 1, i === 1),
        )
        .join("") +
      "</div>",
  );
}
