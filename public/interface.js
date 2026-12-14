// Shared line icons for actions. Art used for items stays reserved for actual gear.
const runIcons = {
  town: "M3 21V7l3 2 3-2v5h6V7l3 2 3-2v14ZM9 12V5l3-3 3 3v7M10 21v-4a2 2 0 0 1 4 0v4",
  star: "M12 1l2.7 8.3L23 12l-8.3 2.7L12 23l-2.7-8.3L1 12l8.3-2.7ZM4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2",
  sun: "M6 12a6 6 0 1 0 12 0 6 6 0 1 0-12 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2",
  book: "M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14",
  history: "M3 10a9 9 0 1 1 1 7M3 4v6h6m3-3v6l4 2",
  compass: "M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0M16 7l-2 7-7 3 3-7Z",
  flag: "M5 22V3c5-4 9 4 15 0v11c-6 4-10-4-15 0",
  target:
    "M4 12a8 8 0 1 0 16 0 8 8 0 1 0-16 0M12 1v6m0 10v6M1 12h6m10 0h6M10 12h4m-2-2v4",
  hammer: "M3 20l2 2 11-12-3-3ZM8 5l5-3 8 8-3 4ZM9 14l3 3",
  practice: "M9 3H4v5m11-5h5v5M4 16v5h5m6 0h5v-5M8 12l3 3 6-7",
  gift: "M2 9h20v4H2zm2 4v8h16v-8M12 9v12m0-12Q2 8 6 4q4-3 6 5 2-8 6-5 4 4-6 5Z",
  links:
    "M10 8l3-3a4.2 4.2 0 0 1 6 6l-3 3M8 10l-3 3a4.2 4.2 0 0 0 6 6l3-3M8 16l8-8",
  plan: "M4 3h6v6H4zM14 3h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
  gear: "M9 3h6l1 3 4 1 2 5-3 3v4l-5 2-3-2-4 1-4-4 1-4-2-3 3-4 4 1ZM9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0",
  more: "M9 5l7 7-7 7",
  check: "M4 12l5 5L20 6",
};
function glyph(k) {
  return (
    '<svg class="lineIcon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    runIcons[k] +
    '"/></svg>'
  );
}
let homeClock;
function homePanel() {
  sagaHome();
  const c = cityRead(),
    t = c.trail,
    normal = storage("runosvet", fresh()),
    daily = storage("rvDay", null),
    atlas = storage("rvVoyage", null);
  // Preview elapsed legs on this local snapshot. Only the city or a win writes rewards.
  clearInterval(homeClock);
  finishTrail(c);
  const arrived = !t.trip && t.last;
  if (t.trip)
    homeClock = setInterval(() => {
      if ($("#home").hidden) return clearInterval(homeClock);
      if (!trailLeft(t.trip)) return homePanel();
      $("#town time").textContent = trailClock(t.trip);
    }, 1000);
  const label = !normal.unclaimed ? "Продолжить поход" : "Начать поход";
  $("#enter").innerHTML =
    "<span>" +
    label +
    "</span><small>" +
    (!normal.unclaimed
      ? (heroes[normal.hero]?.name || "Странник") +
        " · " +
        normal.round +
        " / 12"
      : "Выбрать героя") +
    "</small>" +
    glyph("more");
  const card = (key, symbol, title, desc, tag) => {
    $(key).innerHTML =
      "<i>" +
      glyph(symbol) +
      "</i><span>" +
      title +
      "<small>" +
      desc +
      "</small></span><b>" +
      tag +
      "</b>" +
      glyph("more");
  };
  card(
    "#town",
    "town",
    "Мой город",
    arrived
      ? "Добыча экспедиции в гильдии"
      : t.trip
        ? guides[t.trip.id % 3][0] +
          " в пути · <time>" +
          trailClock(t.trip) +
          "</time>"
        : !c.lv[1]
          ? "Восстановите лесопилку"
          : "Гильдия · Земли · Совет",
    "Ур. " + c.lv[0],
  );
  const ongoing =
    atlas?.sky && validSky(atlas) && !["lost", "won"].includes(atlas.stage);
  card(
    "#atlas",
    "star",
    "Звёздный атлас",
    ongoing
      ? "Продолжить путь · " + skies[atlas.sky[0]].name
      : "Выберите законы похода",
    ongoing ? atlas.round + " / 12" : totalStars(skyBook()) + " / 54",
  );
  const today = daily?.daily === dayId();
  card(
    "#daily",
    "sun",
    "Испытание дня",
    "Общий старт до полуночи UTC",
    today
      ? { won: "Победа", lost: "Завершено" }[daily.stage] ||
          daily.round + " / 12"
      : "Новый",
  );
  if (normal.unclaimed && storage("rvGoal", false)) {
    if (storage("rvGoal", "") === "stars")
      $("#atlas small").textContent = "Моя цель · собрать звёзды";
    else $("#archive").title = "Освоить оружие";
  }
  $("#archive").innerHTML =
    glyph("book") +
    (normal.unclaimed && storage("rvGoal", "") === "school"
      ? "К урокам"
      : "Предметы");
  $("#archive").onclick =
    normal.unclaimed && storage("rvGoal", "") === "school"
      ? () => academy(0)
      : codex;
  $("#history").innerHTML = glyph("history") + "Летопись";
  $("#howToPlay").innerHTML = glyph("compass") + "Как играть";
  $("#howToPlay").onclick = () => fieldGuide(0, true);
}
function prepAdvice() {
  if (sel >= 0) return null;
  if (currentSite(s)?.choice === null)
    return [
      "gift",
      "Дар исчезнет после начала боя",
      "Выберите талисман или услугу",
      "#road",
    ];
  if (earned(s) > (s.marks || []).filter((v) => v != null).length)
    return [
      "hammer",
      "Есть свободная печать",
      "Усильте ячейку в кузнице бесплатно",
      "#forge",
    ];
  if (s.hunt != null)
    return ["target", hunts[s.hunt][0], hunts[s.hunt][1], "#hunt"];
  if (s.round === 1 && s.slots.filter(Boolean).length <= 3 && s.gold >= 3)
    return [
      "compass",
      "Сначала загляните в лавку",
      "Снаряжение сработает само. Золото сохранится.",
      "shop",
    ];
  if (!$("#calling").hidden && $("#calling").classList.contains("newRank"))
    return [
      "star",
      "Доступен выбор таланта",
      "Можно сменить ветку перед боем",
      "#calling",
    ];
  if (
    !s.daily &&
    !s.sky &&
    s.round <= 5 &&
    availableHunts(s).length &&
    storage("rvHistory", []).some((r) => r.won)
  )
    return [
      "target",
      "Охота для ветерана",
      "Усиленный бой за печать и 2 монеты",
      "#hunt",
    ];
  if (s.round % 4 === 0)
    return [
      "target",
      "Впереди страж · " + foes[b.k],
      "Узнайте, как пережить его особую атаку",
      "#scout",
    ];
  if (s.round === 1)
    return [
      "links",
      "Проверьте связки",
      "Соседние предметы усиливают друг друга",
      "#relations",
    ];
  if (s.slots.every(Boolean))
    return [
      "plan",
      "Все ячейки заняты",
      "Сохраните расстановку или подберите другую",
      "#plansButton",
    ];
  return [
    "compass",
    "Раунд " + s.round + " · " + foes[b.k],
    traits[b.k],
    "#scout",
  ];
}
function followAdvice(key) {
  if (key === "shop") {
    if (widePhone.matches) {
      document.body.classList.remove("alternatePane");
      updateJump();
    } else if ($("#jump").offsetWidth && $("#jump").dataset.back !== "true")
      $("#jump").click();
    const el = $(".inspect") || $("#reroll");
    el.focus({ preventScroll: true });
    if (!subtle())
      el.animate(
        [{ backgroundColor: "#f2c05799" }, { backgroundColor: "transparent" }],
        { duration: 1050 },
      );
  } else $(key)?.click();
}
function prepareControls() {
  const advice = prepAdvice(),
    box = $("#guide");
  box.onclick = null;
  box.onkeydown = null;
  box.removeAttribute("role");
  box.removeAttribute("tabindex");
  if (advice) {
    box.innerHTML =
      glyph(advice[0]) +
      "<span><b>" +
      advice[1] +
      "</b><small>" +
      advice[2] +
      "</small></span>" +
      glyph("more");
    box.tabIndex = 0;
    box.setAttribute("role", "button");
    box.onclick = () => followAdvice(advice[3]);
    box.onkeydown = (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        box.click();
      }
    };
  }
  for (const [id, k] of Object.entries({
    hunt: "target",
    forge: "hammer",
    practice: "practice",
    road: "gift",
    plansButton: "plan",
    relations: "links",
  })) {
    const el = $("#" + id);
    if (el) el.insertAdjacentHTML("afterbegin", glyph(k));
  }
  $("#lock").setAttribute("aria-pressed", !!s.locked);
  $("#lock").insertAdjacentHTML(
    "beforeend",
    "<span>" + (s.locked ? "Снять бронь" : "Сохранить") + "</span>",
  );
  $("#lock").ariaLabel = s.locked
    ? "Снять бронь лавки"
    : "Сохранить товары на следующий раунд";
  $("#help").innerHTML = glyph("compass") + "<span>Помощь</span>";
  $("#help").ariaLabel = "Помощь по текущему раунду";
  $("#help").classList.toggle(
    "noticeDot",
    !!$("#road.available, #forge.available"),
  );
  $("#manual").ariaLabel = "Как работают предметы и связки";
  for (const el of document.querySelectorAll("[data-buy]")) {
    const id = s.shop[+el.dataset.buy];
    el.ariaLabel =
      el.lastElementChild.textContent +
      " · " +
      items[id][0] +
      " · " +
      items[id][2] +
      " золота";
  }
}
const guideSections = [
  [
    "Старт",
    [
      [
        "Лавка",
        "Купите предмет кнопкой с ценой. Нажмите на картинку, чтобы изучить эффект или выбрать ячейку. Остаток золота сохранится.",
        "#jump",
      ],
      [
        "Подготовка",
        "Выберите талант героя. Переставьте снаряжение касанием или перетаскиванием. Сравните варианты на полигоне.",
        "#practice",
      ],
      [
        "Бой",
        "Все предметы заряжаются одновременно. Победите до конца таймера. Поражение отнимает одну жизнь. Здоровье восстановится перед следующим боем.",
        "#scout",
      ],
      [
        "Путь к короне",
        "В походе 12 раундов и 3 жизни. Стражи ждут в раундах 4, 8 и 12. Нажмите на номер раунда, чтобы изучить маршрут.",
        ".route",
      ],
      [
        "Щит и яд",
        "Щит поглощает обычный урон. Горение и яд действуют каждую секунду. Яд проходит сквозь щит.",
      ],
      [
        "С другого устройства",
        "Для переноса сохранения откройте обычный поход, затем «Меню похода» → «Перенести поход». Прогресс хранится в браузере.",
      ],
    ],
  ],
  [
    "Сборка",
    [
      [
        "Связки",
        "Расположите совместимые предметы рядом по горизонтали или вертикали. Нажмите на связку, чтобы узнать её условия.",
        "#relations",
      ],
      [
        "Резонанс",
        "Три руны одной школы открывают её бонус. Нажмите на цветные ромбы рядом со снаряжением.",
        ".schools",
      ],
      [
        "Броня и артефакты",
        "С третьего предмета броня даёт меньше базового щита. Две отдельные ячейки справа предназначены для пассивных артефактов.",
        "#catalog",
      ],
      [
        "Улучшение",
        "Купите копию для повышения уровня до III. В карточке товара можно закрепить одну вещь. Замок сохраняет всю лавку на следующий раунд.",
      ],
      [
        "Планы",
        "Сохраните расположение предметов и переключайтесь между вариантами. Покупки и уровни сохраняются.",
        "#plansButton",
      ],
    ],
  ],
  [
    "События",
    [
      [
        "Таланты",
        "Новые ступени открываются в раундах 1, 4 и 8. Первая ветка включена по умолчанию. Ветки можно сочетать.",
        "#calling",
      ],
      [
        "Дар и сумка",
        "В раундах 2, 5, 8 и 10 выберите талисман или услугу до боя. Талисман срабатывает вместе с предметом в отмеченной ячейке. Переносите его через «Сумку».",
        "#road",
      ],
      [
        "Охота",
        "Раз за главу победите усиленного врага, чтобы получить печать и две монеты.",
        "#hunt",
      ],
      [
        "Кузница",
        "Печати усиливают ячейки. До боя их можно переносить бесплатно.",
        "#forge",
      ],
      [
        "Путники",
        "В раундах 3, 6, 9 и 11 путники предлагают услуги и уникальные вещи. Уникальная вещь действует на каждое оружие. Без оружия её получает руна в первой ячейке.",
      ],
    ],
  ],
  [
    "Город",
    [
      [
        "Районы",
        "Восстановите лесопилку и карьер. Хватит начальных запасов. Нажмите на ресурсы, чтобы открыть казну. Доход начисляется каждые 10 минут, в том числе до 12 часов вне игры.",
        0,
      ],
      [
        "Гильдия",
        "Отправьте спутника в экспедицию. Победа сокращает путь на 5 минут. Во вкладке «Находки» выберите один оберег.",
        4,
      ],
      [
        "Земли",
        "Закрепите цель на карте. Подходящие победы занимают земли. Три форпоста в области открывают знамя с преимуществом и штрафом.",
        5,
      ],
      [
        "Совет",
        "Поручения выполняются автоматически. Со второго уровня цитадели выберите указ.",
        1,
      ],
      [
        "Припасы",
        "Выберите один набор для нового похода или Атласа. Оплата при старте. С пятого уровня рынка можно заказать тип товара.",
        2,
      ],
      [
        "Рубеж",
        "Усильте противников ради большей добычи. Победа над королём открывает следующий рубеж.",
        3,
      ],
    ],
  ],
];
function fieldGuide(tab = 0, home = false) {
  stopForInfo();
  modal("Путеводитель", '<div id="fieldGuide"></div>');
  const page = $("#fieldGuide");
  function paint() {
    const advice = !home && !running && prepAdvice();
    page.innerHTML =
      (advice
        ? '<button class="guideLead">' +
          glyph(advice[0]) +
          "<span><strong>" +
          advice[1] +
          "</strong><small>" +
          advice[2] +
          "</small></span>" +
          glyph("more") +
          "</button>"
        : "") +
      "<nav>" +
      guideSections
        .map(
          ([label], i) =>
            '<button data-section="' +
            i +
            '" aria-pressed="' +
            (i === tab) +
            '">' +
            label +
            "</button>",
        )
        .join("") +
      "</nav>" +
      guideSections[tab][1]
        .map(([title, desc, key], i) => {
          const action =
            typeof key === "number" ||
            (!home &&
              key &&
              $(key) &&
              !$(key).disabled &&
              !$(key).hidden &&
              (!running || [".route", "#scout", "#calling"].includes(key)));
          const tag = action ? "button" : "div";
          return (
            "<" +
            tag +
            ' class="guideStep" ' +
            (action ? 'data-open="' + i + '"' : "") +
            "><i>" +
            (i + 1) +
            "</i><span><strong>" +
            title +
            "</strong><small>" +
            desc +
            "</small></span>" +
            (action ? glyph("more") : "") +
            "</" +
            tag +
            ">"
          );
        })
        .join("");
    page.querySelector(".guideLead")?.addEventListener("click", () => {
      dialog.close();
      followAdvice(advice[3]);
    });
    page.querySelectorAll("[data-section]").forEach(
      (el) =>
        (el.onclick = () => {
          tab = +el.dataset.section;
          paint();
        }),
    );
    page.querySelectorAll("[data-open]").forEach(
      (el) =>
        (el.onclick = () => {
          const key = guideSections[tab][1][+el.dataset.open][2];
          dialog.close();
          if (typeof key === "number")
            openCity(home ? "home" : "menu", null, key);
          else followAdvice(key === "#jump" ? "shop" : key);
        }),
    );
    dialog.scrollTop = 0;
  }
  paint();
}

function groupRunMenu() {
  const groups = [
    [
      "Поход",
      {
        "Мой город": "town",
        "Журнал боя": "history",
        "Законы звёзд": "star",
        "Резонанс школ": "links",
        "Книга предметов": "book",
      },
    ],
    [
      "Управление",
      {
        "Эффекты и управление": "gear",
        "Перенести поход": "flag",
        "Главное меню": "compass",
        "Начать заново": "sun",
      },
    ],
  ];
  const buttons = [...dialog.querySelectorAll(":scope > button")];
  for (const [name, icons] of groups) {
    const section = document.createElement("section");
    section.className = "menuGrid";
    section.setAttribute("aria-label", name);
    for (const button of buttons) {
      const title = button.textContent;
      if (!icons[title]) continue;
      button.innerHTML = glyph(icons[title]) + "<span>" + title + "</span>";
      if (title === "Начать заново") button.classList.add("restart");
      section.append(button);
    }
    dialog.append(section);
  }
}
