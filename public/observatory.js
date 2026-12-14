// Progress is independent of the run slots. Replaying a boss cannot mint another star.
function skyBook() {
  const saved = storage("rvStars", {}) || {};
  return {
    marks: Array.from({ length: 18 }, (_, i) =>
      [1, 2, 3].includes(saved.marks?.[i]) ? saved.marks[i] : 0,
    ),
    mira: Array.from({ length: 6 }, (_, i) =>
      [1, 2, 3].includes(saved.mira?.[i]) ? saved.mira[i] : 0,
    ),
    heroes: heroes
      .slice(0, 3)
      .map((_, i) =>
        [1, 2, 3].includes(saved.heroes?.[i]) ? saved.heroes[i] : 0,
      ),
    emblem: validSign(saved.emblem) ? saved.emblem : null,
  };
}
const totalStars = (book) => book.marks.reduce((a, b) => a + b, 0);
const starRank = (book, i) =>
  Math.max(book.mira?.[i] || 0, ...book.marks.slice(i * 3, i * 3 + 3));
let skyEmblem = skyBook().emblem;
function writeBook(book) {
  try {
    book.byPilot = Object.fromEntries(
      pilotIds.map((id, h) => [
        id,
        {
          stars: h === 3 ? book.mira : book.marks.filter((_, i) => i % 3 === h),
          rank: h === 3 ? Math.max(...book.mira) : book.heroes[h],
        },
      ]),
    );
    localStorage.rvStars = JSON.stringify(book);
  } catch {
    toast("Браузер не сохранил награды. Проверьте свободное место.");
  }
  skyEmblem = book.emblem;
}
// Merge best results rather than summing counts when a save travels back
// to a device that already saw some of the same victories.
function importStars(saved) {
  if (!saved) return;
  const book = skyBook();
  for (const key of ["heroes", "marks", "mira"])
    book[key].forEach((level, i) => {
      const incoming = saved[key]?.[i];
      if ([1, 2, 3].includes(incoming))
        book[key][i] = Math.max(level, incoming);
    });
  if (
    book.emblem == null &&
    validSign(saved.emblem) &&
    starRank(book, saved.emblem)
  )
    book.emblem = saved.emblem;
  writeBook(book);
}
function bossAward(game) {
  if (game.hero == null || game.round % 4 !== 0) return;
  const stage = game.round / 4,
    book = skyBook(),
    h = game.hero;
  const prize = {};
  if (h === 3 && game.sky) {
    const i = game.sky[0];
    if (book.mira[i] < stage) {
      prize.stars = stage - book.mira[i];
      if (stage > Math.max(...book.mira)) prize.legacy = stage;
      if (!starRank(book, i)) {
        prize.emblem = i;
        book.emblem ??= i;
      }
      book.mira[i] = stage;
      writeBook(book);
    }
    return prize;
  }
  if (stage > book.heroes[h]) {
    book.heroes[h] = stage;
    prize.legacy = stage;
  }
  if (game.sky) {
    const i = game.sky[0],
      key = i * 3 + h;
    if (book.marks[key] < stage) {
      const fresh = !starRank(book, i);
      prize.stars = stage - book.marks[key];
      book.marks[key] = stage;
      if (fresh) {
        prize.emblem = i;
        book.emblem ??= i;
      }
    }
  }
  writeBook(book);
  return prize;
}
function starSvg(index) {
  const points = skies[index].shape;
  return (
    '<svg class="skySign" aria-hidden="true" viewBox="0 0 100 100"><polyline pathLength="1" points="' +
    points.map((p) => p.join(",")).join(" ") +
    '"/>' +
    points
      .map(
        ([x, y], n) =>
          '<circle cx="' +
          x +
          '" cy="' +
          y +
          '" r="' +
          (n % 3 ? 2.6 : 4) +
          '" style="--delay:' +
          n * 40 +
          'ms"/>',
      )
      .join("") +
    "</svg>"
  );
}
function stars(n) {
  return (
    '<span class="skyDots" aria-label="' +
    n +
    ' из 3">' +
    [1, 2, 3].map((i) => (i <= n ? "★" : "☆")).join("") +
    "</span>"
  );
}
function signDetails(i) {
  const z = skies[i];
  return (
    '<div class="skyLaw" style="--tone:' +
    z.tone +
    '">' +
    starSvg(i) +
    "<div><b>" +
    z.name +
    "</b><p>" +
    z.gift +
    "</p><small>" +
    z.price +
    "</small></div></div>"
  );
}
function routeLaws() {
  if (!s.sky) return "";
  return (
    '<div class="laws"><h3>Законы звёзд</h3><small>У врагов +' +
    (s.sky.includes(5) ? 12 : 6) +
    "% здоровья. Звёзды за стражей получит знак «" +
    skies[s.sky[0]].name +
    "».</small>" +
    s.sky.map((i) => signDetails(i)).join("") +
    "</div>"
  );
}
function homeStars() {
  const book = skyBook();
  homePanel();
  $("#atlas").onclick = () => openAtlas();
  $(".inner .sigil").innerHTML =
    book.emblem != null ? starSvg(book.emblem) : emblem;
  $(".inner .sigil").style.color = skies[book.emblem]?.tone || "";
}
function kitTitle(h, k) {
  return k ? legacies[h][k - 1][0] : "Основной";
}
function kitSwitch(h, kit, level) {
  return (
    '<div class="kitSwitch">' +
    [0, 1, 2]
      .map(
        (k) =>
          '<button data-kit="' +
          k +
          '" aria-pressed="' +
          (kit === k) +
          '" ' +
          (k > level ? "disabled" : "") +
          ">" +
          kitTitle(h, k) +
          (k > level ? "<small>Страж · " + k * 4 + "</small>" : "") +
          "</button>",
      )
      .join("") +
    "</div>"
  );
}
function kitItems(h, kit) {
  const ids = kit ? legacies[h][kit - 1][1] : heroes[h].kit;
  return (
    '<div class="kitItems">' +
    ids.map((id) => "<span>" + art(id) + items[id][0] + "</span>").join("") +
    "</div>"
  );
}
function openAtlas() {
  const book = skyBook(),
    saved = storage("rvVoyage", null);
  const resume =
    saved &&
    saved.sky &&
    validSky(saved) &&
    !["lost", "won"].includes(saved.stage);
  const next = book.marks.findIndex((n) => n < 3);
  const finale = saved?.stage === "won" || saved?.stage === "lost";
  let h = resume || finale ? saved.hero : Math.max(next, 0) % 3,
    i = resume || finale ? saved.sky[0] : Math.floor(Math.max(next, 0) / 3),
    kit = 0;
  modal("Звёздный атлас", '<div id="skyPage"></div>');
  const panel = $("#skyPage");
  function paint() {
    const z = skies[i],
      n = h === 3 ? book.mira[i] : book.marks[3 * i + h],
      unlocked = starRank(book, i) > 0;
    panel.innerHTML =
      (resume
        ? '<button id="resumeVoyage">Продолжить · ' +
          heroes[saved.hero].name +
          " · " +
          skies[saved.sky[0]].name +
          " · раунд " +
          saved.round +
          " ›</button>"
        : "") +
      '<div class="skyIntro">Выберите героя и созвездие. За каждого стража получите звезду. После 4-го и 8-го раундов добавьте ещё по одному знаку.</div><div class="observatory"><section class="skyChart"><div class="orbits"><div class="vault"></div><div class="north"><strong>' +
      totalStars(book) +
      "</strong><small>из 54 ★</small></div>" +
      skies
        .map((sign, k) => {
          const a = (k * Math.PI) / 3 - Math.PI / 2;
          return (
            '<button style="--x:' +
            (50 + 37 * Math.cos(a)) +
            "%;--y:" +
            (50 + 36 * Math.sin(a)) +
            "%;--tone:" +
            sign.tone +
            '" data-sign="' +
            k +
            '" aria-pressed="' +
            (k === i) +
            '">' +
            starSvg(k) +
            "<b>" +
            sign.name +
            "</b>" +
            stars(h === 3 ? book.mira[k] : book.marks[3 * k + h]) +
            "</button>"
          );
        })
        .join("") +
      '</div><div class="skyHeroes">' +
      heroes
        .map(
          (hero, k) =>
            '<button data-pilot="' +
            k +
            '" aria-pressed="' +
            (k === h) +
            '"><i style="--pos:' +
            k * 50 +
            '%"></i>' +
            hero.name +
            ((k === 3 ? Math.max(...book.mira) : book.heroes[k]) === 3
              ? " ♛"
              : "") +
            "</button>",
        )
        .join("") +
      "</div></section>" +
      '<section class="skyInfo" style="--tone:' +
      z.tone +
      '"><div class="signTitle"><strong>' +
      z.name +
      "</strong>" +
      stars(n) +
      "</div><p>" +
      z.gift +
      '</p><p class="price">' +
      z.price +
      "</p><small>" +
      z.hint +
      '</small><div class="skyGoal">' +
      (n === 3
        ? "Все три стража побеждены этим героем."
        : "Следующая звезда · " +
          foes[[6, 7, 5][n]] +
          " в раунде " +
          4 * (n + 1)) +
      "</div>" +
      (unlocked
        ? '<button id="wearSign">' +
          (book.emblem === i ? "Снять эмблему" : "Надеть эмблему") +
          "</button>"
        : "<small>Первая звезда откроет эмблему.</small>") +
      (h === 3
        ? "<small>Мира · " +
          book.mira.reduce((a, b) => a + b, 0) +
          " / 18 ★ · " +
          lensText +
          "</small>"
        : "") +
      kitSwitch(h, kit, h === 3 ? Math.max(...book.mira) : book.heroes[h]) +
      kitItems(h, kit) +
      departure() +
      '<button class="gold" id="sail">' +
      (resume ? "Новый путь" : "В путь") +
      " · " +
      heroes[h].name +
      "</button></section></div>" +
      '<details class="skyRules"><summary>Как устроен Атлас и что дают звёзды</summary>Выберите созвездие и героя. После 4-го и 8-го раундов добавьте ещё по одному закону из двух случайных. Первый знак определяет, куда запишутся звёзды. Каждый из трёх стражей даёт звезду один раз для этой пары героя и знака. Полученные звёзды остаются даже после поражения. Эмблема украшает главное меню и вспыхивает при срабатывании умения во всех режимах. В Атласе у врагов на 6% больше здоровья, с Песочными часами на 12%. В любом режиме победы над стражами открывают герою два стартовых комплекта и корону. Атлас сохраняется в этом браузере отдельно от обычного похода и испытания дня.</details>';
    for (const el of panel.querySelectorAll("[data-sign]"))
      el.onclick = () => {
        i = +el.dataset.sign;
        paint();
      };
    for (const el of panel.querySelectorAll("[data-pilot]"))
      el.onclick = () => {
        h = +el.dataset.pilot;
        kit = 0;
        paint();
      };
    for (const el of panel.querySelectorAll("[data-kit]"))
      el.onclick = () => {
        kit = +el.dataset.kit;
        paint();
      };
    if (unlocked)
      $("#wearSign").onclick = () => {
        book.emblem = book.emblem === i ? null : i;
        writeBook(book);
        homeStars();
        paint();
      };
    if (resume)
      $("#resumeVoyage").onclick = () => {
        dialog.close();
        playMode(saved);
      };
    function begin() {
      const game = embark(h);
      equipLegacy(game, kit);
      game.shop = roll(game);
      game.sky = [i];
      cityLaunch(game);
      playMode(game);
    }
    $("#sail").onclick = () => {
      dialog.close();
      if (resume)
        modal(
          "Начать новый путь?",
          "<p>Текущий поход Атласа в раунде " +
            saved.round +
            " будет заменён. Звёзды и обычный поход сохранятся.</p>",
          { "!Начать новый путь": begin, Назад: openAtlas },
          false,
        );
      else begin();
    };
  }
  paint();
}
function chooseSky(next) {
  modal(
    "Новая глава",
    '<div id="fork"><p>Выберите ещё один закон до конца похода. Уже действуют · ' +
      s.sky.map((i) => skies[i].name).join(" и ") +
      "</p>" +
      s.fork
        .map(
          (i) =>
            '<button data-fork="' + i + '">' + signDetails(i) + "</button>",
        )
        .join("") +
      "</div>",
    {},
    false,
  );
  for (const el of dialog.querySelectorAll("[data-fork]"))
    el.onclick = () => {
      s.sky.push(+el.dataset.fork);
      delete s.fork;
      dialog.close();
      next();
    };
}
function starReport(r) {
  let text = "";
  const p = r.award;
  if (p?.stars)
    text +=
      "<b>★ +" +
      p.stars +
      " · " +
      skies[s.sky[0]].name +
      " · " +
      heroes[s.hero].name +
      "</b>";
  if (p?.emblem != null)
    text += "<span>Открыта эмблема «" + skies[p.emblem].name + "»</span>";
  if (p?.legacy)
    text +=
      "<span>" +
      (p.legacy === 3
        ? "Корона героя · " + heroes[s.hero].name
        : "Новый комплект · " + kitTitle(s.hero, p.legacy)) +
      "</span>";
  const banner = text
    ? '<div class="skyPrize">' +
      (s.sky ? starSvg(s.sky[0]) : crest(s.hero)) +
      "<div>" +
      text +
      "</div></div>"
    : "";
  if (!s.sky) return banner;
  if (!r.stars) return banner;
  return (
    banner +
    '<details class="battleSky"><summary>Созвездия · ' +
    s.sky.map((i) => skies[i].name + " ×" + r.stars.counts[i]).join(" · ") +
    "</summary>Урон " +
    r.stars.damage +
    " · щит " +
    r.stars.guard +
    " · лечение " +
    r.stars.heal +
    routeLaws() +
    "</details>"
  );
}
// Reuse the combat renderer and pausable clock. No additional timer or blur.
function starFlash(ctx, e, t, w, h, end) {
  const z = skies[e.sign],
    size = Math.min(h * 0.38, w * 0.24) * (1 + t * 0.37);
  ctx.save();
  ctx.translate(w * (e.crest ? 0.22 : end), h * 0.43);
  ctx.scale(size / 100, size / 100);
  ctx.translate(-50, -50);
  ctx.strokeStyle = z.tone;
  ctx.fillStyle = "#fff7dc";
  ctx.lineWidth = 1.45;
  ctx.globalAlpha = Math.min(1, t * 8, (1 - t) * 2) * 0.82;
  const points = z.shape.slice(
    0,
    Math.ceil(z.shape.length * Math.min(1, t * 3)),
  );
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
  luminousStroke(ctx);
  ctx.beginPath();
  for (const [x, y] of points) {
    ctx.moveTo(x + 2.4, y);
    ctx.arc(x, y, 2.4, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.restore();
}
