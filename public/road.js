// The same engraving appears on the pendant, its slot and its combat seal.
const stones = [
  "#f98756",
  "#8ee8fc",
  "#acdf72",
  "#cf9cfc",
  "#ffbc74",
  "#8bdade",
  "#f890a0",
  "#dfb6ff",
];
const engravings = [
  "M32 8C47 28 54 30 45 47Q32 60 19 47Q9 36 24 22L25 35Q35 24 32 8ZM32 32Q43 47 32 51Q23 48 32 32Z",
  "M10 48L30 18L28 31L53 12L38 36L49 31L28 53ZM16 43L27 39L31 49L20 49Z",
  "M32 9Q14 32 17 40A15 15 0 0 0 47 40Q49 32 32 9ZM23 40Q35 45 40 26Q45 47 32 49Z",
  "M32 11A6 6 0 1 0 32.1 11M29 23H35V44L45 39L42 35L53 31Q51 47 32 54Q13 47 11 31L22 35L19 39L29 44ZM19 25H45V29H19Z",
  "M30 53Q35 35 18 30L11 17Q32 15 32 32Q32 14 52 12Q53 35 35 36L35 53ZM31 48Q34 36 50 37Q49 51 31 48Z",
  "M14 26L32 15L50 26V43L32 53L14 43ZM20 29V40L32 46L44 40V29L32 22ZM32 26Q19 41 32 42Q45 41 32 26Z",
  "M32 8L37 26L54 32L37 37L32 56L27 37L10 32L27 26ZM32 25L38 32L32 39L26 32Z",
  "M32 10L52 39H12ZM32 20L22 34H42ZM32 54L12 25H52ZM32 44L42 30H22Z",
  "M11 17L32 10L53 17L48 41L32 54L16 41ZM18 21L22 38L32 46L42 38L46 21L32 16ZM32 19L37 33L32 43L27 33Z",
  "M13 14L25 19L32 11L39 19L51 14L48 38L32 53L16 38ZM20 25L29 30L29 34L21 32ZM44 25L35 30L35 34L43 32ZM27 40L32 46L37 40Z",
  "M12 23H39Q48 22 42 16Q37 13 33 19Q33 7 45 11Q58 19 44 28H12ZM9 31H49L54 36H9ZM17 39H36Q51 44 39 53Q30 56 28 46Q40 52 36 44H17Z",
  "M11 51L27 36L21 31L13 32Q18 18 50 11L46 21L35 25L46 24L37 35L27 38L15 53Z",
  "M32 53Q3 31 15 19Q23 12 32 24Q41 12 49 19Q61 31 32 53ZM18 32H26L30 24L34 38L38 31H46L40 35L33 45L29 33L27 36Z",
  "M11 25L23 13H41L53 25L32 53ZM19 25H28L32 17H25ZM36 25H45L39 17H34ZM26 29L32 45L38 29Z",
  "M8 32Q32 4 56 32Q32 60 8 32ZM16 32Q32 13 48 32Q32 51 16 32ZM32 19Q21 32 32 45Q43 32 32 19Z",
  "M24 10L29 24L43 29L29 34L24 48L19 34L7 29L19 24ZM42 29L46 38L55 41L46 45L42 54L38 45L29 41L38 38Z",
];
function pendantArt(id) {
  const color = stones[(id - 96) >> 1];
  return (
    '<i class="item gemSeal" style="--stone:' +
    color +
    '"><svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="29" fill="none" stroke="#f4d69f" stroke-width="3" stroke-dasharray="1 4"/><path fill="currentColor" fill-rule="evenodd" d="' +
    engravings[id - 96] +
    '"/></svg></i>'
  );
}
function sealFX(c, id, t, p, q, ring, star, gem, tint) {
  const n = id - 96,
    a = Math.PI * t * (n % 2 ? -1 : 1),
    r = 28 + 10 * p + q * 16;
  c.save();
  c.rotate((1 - p) * a);
  c.translate(-32, -32);
  c.fillStyle = tint;
  c.globalAlpha = Math.sin(Math.PI * t) * 0.82;
  c.fill(new Path2D(engravings[n]), "evenodd");
  c.restore();
  ring(0, 0, r, 1, 0, 0.76);
  const count = 3 + (n % 8);
  for (let j = 0; j < count; j++) {
    const z = a + (j * 2 * Math.PI) / count,
      x = r * Math.cos(z),
      y = r * Math.sin(z);
    if (n % 2) star(x, y, 7);
    else gem(x, y, z, 10, 2);
  }
}
function roadMenu() {
  const site = currentSite(s);
  const found = collection(s);
  const waiting = site?.choice === null;
  const place = site ? sites[site.site] : null;
  const service = siteService(s);
  modal(
    waiting ? place[0] : "Талисманы",
    (waiting
      ? '<div class="siteBanner act' +
        chapterNo(s.round) +
        '"><small>Перепутье · раунд ' +
        s.round +
        "</small><p>" +
        place[1] +
        "</p></div>" +
        "<p>Один талисман бесплатно. Срабатывает вместе с предметом в выбранной ячейке.</p>" +
        '<label class="wager"><input type="checkbox" id="wager"><span>Принять испытание<small>' +
        place[2] +
        " При победе получите и второй талисман. При поражении сохраните первый.</small></span></label>" +
        [0, 1]
          .map((j) =>
            pendantRow(96 + 2 * site.site + j, 'data-take="' + j + '"'),
          )
          .join("") +
        '<button id="siteService" class="pendantRow" ' +
        (service.possible ? "" : "disabled") +
        "><span><strong>" +
        service.title +
        "</strong><small>Вместо талисмана · " +
        service.text +
        "</small></span></button>" +
        "<small>Выбор доступен до начала боя. Испытание действует один бой и суммируется с охотой.</small>"
      : site?.risk
        ? '<div class="advice">' +
          place[0] +
          " · " +
          place[2] +
          " Награда за победу — " +
          items[96 + site.site * 2 + 1 - site.choice][0] +
          ".</div>"
        : "") +
      (found.length
        ? '<h3 class="roadHeading">В сумке · ' +
          found.length +
          "</h3><p>Один талисман активен. Его можно бесплатно переносить между ячейками до боя.</p>" +
          found.map((id) => pendantRow(id, 'data-equip="' + id + '"')).join("")
        : "") +
      '<details class="roadHistory"><summary>Маршрут и находки</summary>' +
      roadRounds
        .map((n) => {
          const row = s.road?.find((x) => x.round === n);
          return (
            "<p>" +
            n +
            " · " +
            (row
              ? sites[row.site][0] +
                (row.choice === 2
                  ? " · услуга"
                  : row.won
                    ? " · испытание пройдено"
                    : row.won === false
                      ? " · испытание проиграно"
                      : "")
              : n < s.round
                ? "Пройдено"
                : "Неизвестное место") +
            "</p>"
          );
        })
        .join("") +
      "</details>",
  );
  if (waiting) {
    forestGift();
    $("#wager").onchange = () =>
      ($("#siteService").disabled = !service.possible || $("#wager").checked);
    $("#siteService").onclick = () => {
      takeSnapshot();
      useService(s);
      dialog.close();
      draw();
      toast(service.title + " · " + service.text);
    };
  }
  for (const el of dialog.querySelectorAll("[data-take]"))
    el.onclick = () => {
      takeSnapshot();
      takePendant(s, +el.dataset.take, $("#wager").checked);
      dialog.close();
      draw();
      assignPendant(s.pendant, true);
    };
  for (const el of dialog.querySelectorAll("[data-equip]"))
    el.onclick = () => assignPendant(+el.dataset.equip);
}
function pendantRow(id, attrs) {
  return (
    "<button " +
    attrs +
    ' class="pendantRow">' +
    art(id) +
    "<span><strong>" +
    items[id][0] +
    "</strong><small>" +
    items[id][1]() +
    "</small></span><b>" +
    (id === s.pendant ? "№" + (s.anchor + 1) : "›") +
    "</b></button>"
  );
}
function assignPendant(id, fresh = false) {
  modal(
    items[id][0],
    '<div class="pendantRow">' +
      art(id) +
      "<span>" +
      items[id][1]() +
      '</span></div><p>Выберите ячейку. Талисман останется на месте при замене предмета.</p><div class="draft">' +
      s.slots
        .map(
          (x, i) =>
            '<button data-linkslot="' +
            i +
            '" aria-pressed="' +
            (s.pendant === id && s.anchor === i) +
            '" aria-label="Ячейка ' +
            (i + 1) +
            '">' +
            (x ? art(x.id) : "+") +
            "</button>",
        )
        .join("") +
      '</div><p id="anchorTip"></p>' +
      previewButton(id) +
      '<button id="backToRoad">К талисманам</button>',
  );
  const tip = $("#anchorTip");
  tip.textContent =
    s.pendant === id
      ? "Сейчас · №" +
        (s.anchor + 1) +
        " · " +
        (items[s.slots[s.anchor]?.id]?.[0] || "пусто")
      : "Нажмите на ячейку для привязки.";
  $("#backToRoad").onclick = roadMenu;
  for (const el of dialog.querySelectorAll("[data-linkslot]"))
    el.onclick = () => {
      if (!fresh) takeSnapshot();
      s.anchor = +el.dataset.linkslot;
      s.pendant = id;
      dialog.close();
      draw();
      pulse(s.anchor);
      toast(items[id][0] + " · ячейка " + (s.anchor + 1));
    };
}
function renderRoad() {
  const event = currentSite(s);
  const waiting = event?.choice === null;
  const found = collection(s);
  if ((!event || event.choice === 2) && !found.length) return;
  $("#guild").insertAdjacentHTML(
    "beforeend",
    btn(
      "road",
      waiting ? "Дар" : event?.risk ? "Обет" : "Сумка",
      waiting ? "available" : event?.risk ? "picked" : "",
    ),
  );
  $("#road").onclick = roadMenu;
  if (waiting || event?.risk) {
    $(".merchant").insertAdjacentHTML(
      "afterend",
      '<button id="crossroad">' +
        pendantArt(96 + 2 * event.site) +
        "<span><strong>" +
        sites[event.site][0] +
        "</strong><small>" +
        (waiting ? "Выберите талисман до боя" : sites[event.site][2]) +
        "</small></span><b>›</b></button>",
    );
    $("#crossroad").onclick = roadMenu;
  }
  if (s.pendant != null) {
    const anchor = $("#slots").children[s.anchor];
    anchor.insertAdjacentHTML(
      "beforeend",
      '<span id="tether">' + pendantArt(s.pendant) + "</span>",
    );
    anchor.ariaLabel += " · " + items[s.pendant][0];
  }
}

function pendantInfo(i) {
  return s.pendant != null && s.anchor === i
    ? '<div class="advice">' +
        items[s.pendant][0] +
        " · " +
        items[s.pendant][1]() +
        "</div>"
    : "";
}
