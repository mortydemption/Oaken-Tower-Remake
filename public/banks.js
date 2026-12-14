const residents = [
  ["Свободная гавань", "Без договора"],
  [
    "Лоцманы",
    "Вместо груза обойдите склады через рифы. Известно заранее, кто ждёт за рифом.",
  ],
  [
    "Стекольщики",
    "Замените бесплатное улучшение пробой одной покупки. Узнайте исход до оплаты.",
  ],
  [
    "Спасатели",
    "Обойдите рынок через шторм. За короткий путь придётся пожертвовать лавкой и монетой.",
  ],
];
function portBuilding(k, night) {
  if (!k) return "";
  return (
    '<svg aria-hidden="true" class="waterfront ' +
    (night ? "dusk" : "") +
    '" viewBox="0 0 160 94"><path d="M4 81Q39 70 76 76L156 81Q64 92 4 81" fill="#172f38"/>' +
    (k === 1
      ? '<path d="M59 79L70 24H86L98 79Z" fill="#eac18a"/><path d="M79 24H86L98 79H83Z" fill="#633a28"/><path d="M69 33L89 44L92 57L66 45ZM63 58L95 72L96 79H84L61 69" fill="#9d4432"/><path d="M65 24V10L78 1L92 10V24Z" fill="#254157"/><path class="glint" d="M69 12H87V20H69Z"/><path class="sweep" d="M78 16L155 2V42Z" fill="#fff1ae" opacity=".6"/>'
      : k === 2
        ? '<path d="M14 79V47L40 20L62 40L85 12L112 40L128 24L149 45V79" fill="#263d48" stroke="#caa465" stroke-width="4"/><path d="M23 76V51L40 32L57 51V76ZM68 76V44L85 24L101 44V76ZM113 76V50L128 34L142 50V76Z" class="glint"/><path d="M40 29V77M85 16V77M128 33V77M20 55H146" stroke="#372838" stroke-width="4"/>'
        : [0, 46, 94]
            .map(
              (x, i) =>
                '<g transform="translate(' +
                x +
                " " +
                (i % 2 ? 0 : 14) +
                ')"><path d="M5 48L62 46L49 60H16Z" fill="#6e4234" stroke="#daba7f"/><path d="M33 46V4L10 43Z" fill="#efe6cc"/><path d="M37 13V42L55 41Z" fill="#994d39"/><circle cx="52" cy="49" r="4" class="glint"/></g>',
            )
            .join("")) +
    "</svg>"
  );
}
function paintBanks(map, page) {
  map.querySelector(".waterfront")?.remove();
  const a = seaStore();
  if (page > 3 || !a) return;
  const hour = new Date().getHours();
  map.insertAdjacentHTML(
    "beforeend",
    portBuilding(a.contract || a.previous, hour < 7 || hour >= 18),
  );
}
onSea("begin", (a) => {
  const old = seaStore();
  a.previous = old?.contract || old?.previous || 0;
  a.ford = cityRead().crossing?.book?.[0] || 0;
});
onSea("check", (a, check) => {
  for (const k of ["previous", "contract", "ford"])
    if (a[k] != null) check(inRange(a[k], 0, k === "ford" ? 2 : 3));
});
onSea("scene", (a) =>
  a ? portBuilding(a.contract || a.previous, a.step >= 2) : "",
);
onSea("place", (a) =>
  a.detour && a.step === 1
    ? "Серые рифы"
    : a.shortcut && a.step === 2
      ? "Штормовой пролив"
      : undefined,
);
onSea("panel", (a) => {
  if (a.mode === "lost" || a.mode === "won")
    return a.contract
      ? "<p>" +
          residents[a.contract][0] +
          " · " +
          (a.mode === "won"
            ? [
                "",
                "Маяк ведёт суда домой.",
                "В окнах мастерской зажёгся свет.",
                "На причале пересчитывают спасённых.",
              ][a.contract]
            : "Жители помнят попытку.") +
          "</p>"
      : "";
  if (!a.step && !a.contract)
    return (
      '<details class="forgeVow"><summary>Кому отдать берег?</summary><p>Договор до конца главы. ' +
      (a.previous
        ? "В прошлый раз здесь жили · " + residents[a.previous][0]
        : "Свободный участок у воды.") +
      "</p>" +
      residents
        .slice(1)
        .map(
          ([name, body], i) =>
            '<button data-bank="' +
            (i + 1) +
            '">' +
            name +
            "<small>" +
            body +
            "</small></button>",
        )
        .join("") +
      "</details>"
    );
  if (!a.contract) return "";
  let text = "";
  if (a.mode === "fork" && !a.chapter) {
    text =
      "<p>Лира ищет доски для шлюпок. " +
      [
        "В порту ещё есть запасные доски.",
        "Торговцы просят сохранить мост. На рифах заметили плавник.",
        "Проводники нашли затопленный склад за тропой.",
      ][a.ford] +
      " Постройки останутся на месте.</p>";
    if (a.contract === 1 || a.ford)
      text += btn(
        "bankReef",
        (a.ford === 2 ? "Склад за тропой" : "За деревом на рифы") +
          " · волк вместо медведя, без груза",
      );
  }
  if (a.mode === "camp" && a.contract === 2 && a.cargo)
    text += btn("bankGlass", "Отдать груз · проверить покупку");
  if (a.mode === "camp" && a.contract === 3 && a.step === 1 && !a.shortcut)
    text += btn("bankFast", "Через шторм · пропустить рынок");
  if (a.preview)
    text +=
      "<p>Выберите товар. Стекло покажет результат. Покупка отдельно.</p>";
  return (
    '<div class="bankStory"><b>' +
    residents[a.contract][0] +
    "</b>" +
    text +
    "</div>"
  );
});
onSea("wire", (a, sel, refresh) => {
  dialog.querySelectorAll("[data-bank]").forEach(
    (el) =>
      (el.onclick = () => {
        a.contract = +el.dataset.bank;
        refresh();
      }),
  );
  if ($("#bankReef"))
    $("#bankReef").onclick = () => {
      seaChoose(a, 1);
      a.cargo = false;
      a.detour = true;
      refresh();
    };
  if ($("#bankGlass"))
    $("#bankGlass").onclick = () => {
      a.cargo = false;
      a.preview = true;
      refresh();
    };
  if ($("#bankFast"))
    $("#bankFast").onclick = () => {
      a.shortcut = true;
      refresh();
    };
});
function bankTest(a, i) {
  const copy = structuredClone(a);
  seaBuy(copy, i);
  if (copy.coins === a.coins)
    return toast("Нет места или уровень уже максимальный");
  a.preview = false;
  if (!seaSave(a)) return;
  const run = trial(seaGame(copy));
  modal(
    "Проба под стеклом",
    '<section class="lab">' +
      trialSummary(run, items[seaShop(a)[i]][0]) +
      trialJournal(run) +
      "</section>",
    {
      Вернуться: () => seaCamp(a),
      Купить: () => {
        seaBuy(a, i);
        if (seaSave(a)) seaCamp(a);
      },
    },
    false,
  );
}
onSea("setup", (g, b) => {
  const a = g.sea;
  if (a.detour && a.step === 1) {
    b.k = 1;
    b.atk += 4;
  }
  if (a.shortcut && a.step === 1) {
    b.enemy = b.max += 95;
    b.atk += 5;
  }
});
onSea("finish", (a, r) => {
  if (a.shortcut && r.win && a.step === 2 && a.mode === "camp") {
    a.step = 3;
    a.coins = Math.max(0, a.coins - 1);
  }
});
