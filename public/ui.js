const $ = (q) => document.querySelector(q),
  dialog = $("dialog");
const paths = {
  heart: "M12 21 3 12C-3 4 7 0 12 7 17 0 27 4 21 12Z",
  sound: "M3 9h4l5-5v16l-5-5H3ZM16 8q4 4 0 8M19 5q7 7 0 14",
  mute: "M3 9h4l5-5v16l-5-5H3ZM16 9l6 6m0-6-6 6",
  menu: "M3 6h18M3 12h18M3 18h18",
  shop: "M3 10l2-7h14l2 7Q19 15 15 11Q12 15 9 11Q5 15 3 10ZM5 13v8h14v-8M9 21v-5h6v5",
  lock: "M5 10h14v11H5ZM8 10V7a4 4 0 1 1 8 0v3M12 14v3",
  refresh:
    "M21 10a9 9 0 0 0-16-4L3 9m0-6v6h6m-6 5a9 9 0 0 0 16 4l2-3m0 6v-6h-6",
  battle:
    "M2 2l5 1 12 13-3 3L3 7ZM14 20l6-6m-3 3 5 5M14 8l4-5 4-1-1 5-5 4M4 14l6 6m-3-3-5 5m3-6 4-4m-1 7 4-4",
  belt: "M12 2l9 10-9 10-9-10ZM12 7l4 5-4 5-4-5Z",
};
function icon(k) {
  return (
    '<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" fill="' +
    (k === "heart" ? "currentColor" : "none") +
    '" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    paths[k] +
    '"/></svg>'
  );
}
function art(n) {
  if (n >= 96) return pendantArt(n);
  return (
    '<i class="item ' +
    ["", "relic", "arms", "armor", "treasure", "heirloom"][Math.floor(n / 16)] +
    '" style="--x:' +
    (n % 4) +
    ";--y:" +
    Math.floor((n % 16) / 4) +
    '"></i>'
  );
}
function cost(n) {
  return '<span class="cost"><i class="coin"></i>' + n + "</span>";
}
let s = fresh(),
  b,
  running = false,
  paused = false,
  sel = -1,
  timer,
  toastTimer,
  sound = true,
  ctx;
try {
  s = JSON.parse(localStorage.runosvet) || s;
  sound = localStorage.effects !== "0";
} catch {}
function save() {
  try {
    localStorage[s.sky ? "rvVoyage" : s.daily ? "rvDay" : "runosvet"] =
      JSON.stringify(s);
    localStorage.effects = +sound;
  } catch {}
}
const fx = newSFX;
function toast(msg) {
  $("aside").textContent = msg;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($("aside").textContent = ""), 2000);
}
function btn(id, text, cls = "") {
  return '<button id="' + id + '" class="' + cls + '">' + text + "</button>";
}
function modal(title, body, actions = {}, dismiss = true) {
  hideTip();
  dialog.classList.remove("picker", "visit");
  dialog.innerHTML =
    '<div class="line"><h2>' +
    title +
    "</h2>" +
    (dismiss ? btn("close", "×") : "") +
    "</div>" +
    body;
  dialog.oncancel = (e) => {
    if (!dismiss) e.preventDefault();
  };
  if (dismiss) $("#close").onclick = () => dialog.close();
  let controls = dialog;
  if (
    Object.keys(actions).length &&
    dialog.querySelector(":scope > .info") &&
    dialog.querySelector(":scope > [data-preview]")
  ) {
    const pair = document.createElement("div"),
      text = document.createElement("section");
    pair.className = "itemColumns";
    while (dialog.children.length > 1) text.append(dialog.children[1]);
    controls = document.createElement("section");
    pair.append(text, controls);
    dialog.append(pair);
  }
  for (let [key, fn] of Object.entries(actions)) {
    let el = document.createElement("button");
    el.innerHTML = key.replace(/^!/, "");
    if (key.startsWith("!")) el.className = "gold";
    el.onclick = () => {
      dialog.close();
      fn();
    };
    controls.append(el);
  }
  dialog.showModal();
  dialog.scrollTop = 0;
}
const tip = document.createElement("div");
tip.id = "tip";
tip.role = "tooltip";
document.body.append(tip);
const roman = ["", "I", "II", "III"];
let anchor;
function hideTip() {
  document
    .querySelectorAll(".linked")
    .forEach((el) => el.classList.remove("linked"));
  tip.hidden = true;
  anchor?.removeAttribute("aria-describedby");
  anchor = null;
}
hideTip();
function hint(el, content, link) {
  function show() {
    if (dialog.open || (running && el.id === "monster")) return;
    hideTip();
    if (link) link();
    anchor = el;
    el.setAttribute("aria-describedby", "tip");
    tip.innerHTML = typeof content === "function" ? content() : content;
    tip.hidden = false;
    const a = el.getBoundingClientRect(),
      w = tip.offsetWidth,
      h = tip.offsetHeight;
    tip.style.left =
      Math.max(8, Math.min(innerWidth - w - 8, a.left + (a.width - w) / 2)) +
      "px";
    tip.style.top =
      (a.top >= h + 12
        ? a.top - h - 9
        : Math.min(innerHeight - h - 8, a.bottom + 9)) + "px";
  }
  el.reposition = show;
  el.onpointerenter = (e) => {
    if (e.pointerType !== "touch") show();
  };
  el.onpointerleave = () => {
    if (anchor === el) hideTip();
  };
  el.onfocus = () => {
    if (el.matches(":focus-visible")) show();
  };
  el.onblur = () => {
    if (anchor === el) hideTip();
  };
}
window.addEventListener(
  "scroll",
  () => {
    if (anchor?.matches(":hover")) anchor.reposition();
    else hideTip();
  },
  { passive: true },
);
for (const key of ["resize", "pointerdown"])
  window.addEventListener(key, hideTip, { passive: true });
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    hideTip();
    if (sel >= 0 && !dialog.open) {
      sel = -1;
      draw();
    }
  }
});
function advice(id, i) {
  const has = (n) => s.slots.some((x) => x?.id === n);
  const left = i % 4 ? s.slots[i - 1] : null;
  const a = [
    "Горение наносит 3 урона в секунду, с резонансом — 9. Повторный огонь обновляет время.",
    has(0) || has(3) || has(17)
      ? "В снаряжении уже есть источник огня. Рубин нанесёт усиленный удар."
      : "Для усиления добавьте Огонёк или Зенит.",
    "Учитывает и само Перо. Чем больше огня, тем сильнее лечение.",
    "Горение наносит 3 урона в секунду, с резонансом — 9. Сочетается с Рубином.",
    "Щит проверяется в момент удара. Помогают Эгида, Клевер и Иней.",
    "Щит поглощает удары раньше здоровья. Усиливает Льдинку и Иней.",
    "Сначала добавляет свой щит, затем учитывает до 10 единиц защиты.",
    "Отсрочка прибавляется к таймеру атаки противника.",
    "При полном здоровье добавляет яд перед лечением. Предел яда — 10, с резонансом — 12.",
    "Яд действует до конца боя. Предел — 10, с резонансом — 12. Усиливает Колючку.",
    "Поддержите Ростком или Зельем яда. Учитывает весь яд, включая бонус резонанса.",
    "Учитывает и сам Клевер. Щит накапливается, лечение ограничено здоровьем.",
    icy(s, i)
      ? "Связка активна. Лёд в соседней ячейке усиливает каждый удар."
      : "Поставьте рядом с любой руной льда.",
    left
      ? "Копирует «" +
        items[left.id][0] +
        "» с учётом уровня. Связи проверяются у Эха."
      : "Нужен предмет в ячейке слева. Иначе Эхо молчит.",
    "Действует на все соседние ячейки. Перезарядку можно сократить максимум вдвое.",
    "Разных школ — " +
      new Set(s.slots.filter((x) => x && x.id < 32).map((x) => school(x.id)))
        .size +
      " из 4. Выгодно смешивать стихии.",
  ];
  return (
    a[id] ??
    [
      "Считает и сам Венец. Третья огненная руна увеличивает урон.",
      "Поддерживает непрерывное горение. Усиливает Рубин и Жаровню.",
      "Особенно эффективен в конце боя против стражей.",
      "Огонёк и Свеча позволяют получать щит на каждом срабатывании.",
      "Для лечения нужен активный щит. Попробуйте Эгиду.",
      "Действует на всю сетку. Перезарядку можно сократить максимум вдвое.",
      "Считает все атаки противника, включая поглощённые щитом.",
      "Надёжнее всего срабатывает сразу после атаки врага.",
      "Поджигайте цель, чтобы накапливать яд быстрее.",
      "Чем больше яда, тем крепче щит. Соедините с Зельем яда.",
      "Считает и само Яблоко. Лечение не зависит от числа рун.",
      "Яд не расходуется. Для лечения наберите хотя бы 5 яда.",
      "Оба крайних столбца дают бонус к урону.",
      "Перезарядку любой руны можно сократить максимум вдвое.",
      "Поставьте между двумя разными школами, например льдом и огнём.",
      "Используйте Гримуар, чтобы ускорить мощный третий разряд.",
    ][id - 16]
  );
}
function info(id, l, i) {
  const [name, desc, , cd] = items[id];
  const live = links(s)
    .filter((z) => z.i === i || z.others.includes(i))
    .map((z) => z.k);
  const options = synergies.filter(
    ([, test, partners, , , relic]) =>
      test(id) || partners.includes(id) || relic === id,
  );
  const rank = (rule) =>
    live.includes(synergies.indexOf(rule)) && s.slots[i]?.id === id
      ? 3
      : rule[5] && !relicLevel(s, rule[5])
        ? 0
        : s.slots.some((x) => x && rule[2].includes(x.id))
          ? 2
          : 1;
  options.sort(
    (a, b) => rank(b) - rank(a) || Number(b[7] === id) - Number(a[7] === id),
  );
  if (id >= 32) {
    const projected =
      b.build.gear + Number(armour(id) && !s.slots.some((x) => x?.id === id));
    const burden =
      armour(id) && projected > 2
        ? '<div class="advice"><b>Нагрузка · ' +
          projected +
          "</b> При таком количестве брони каждый предмет брони даёт " +
          Math.round(guardRate(projected) * 100) +
          "% базового щита. Бонусы связок сохраняются.</div>"
        : "";
    return (
      '<div class="info" style="--c:' +
      hue(id) +
      '">' +
      art(id) +
      "<div><strong>" +
      name +
      " · " +
      roman[l] +
      "</strong><small>" +
      itemTag(id) +
      " · " +
      (cd ? "каждые " + sec(cd) + " с" : "весь бой") +
      "</small></div></div><p>" +
      desc(l) +
      "</p>" +
      burden +
      (id >= 64
        ? '<div class="advice">' +
          options
            .map((rule) => "<b>" + rule[0] + "</b> · " + rule[3])
            .join("") +
          "</div>"
        : options
            .slice(0, 2)
            .map(
              ([name, , , effect], n) =>
                '<div class="advice"><b>' +
                (rank(options[n]) === 3 ? "✓ " : "") +
                name +
                "</b> · " +
                effect +
                "</div>",
            )
            .join("") ||
          '<div class="advice">Соседями считаются предметы сверху, снизу, справа и слева.</div>')
    );
  }
  return `<div class="info" style="--c:${colors[school(id)]}">${art(id)}<div><strong>${name} · ${roman[l]}</strong><small>${schools[school(id)]} · каждые ${sec(cd)} с</small></div></div><p>${desc(l)}</p><div class="advice">${advice(id, i)}</div>${alignmentInfo(school(id))}`;
}
function setLabel(el, value) {
  const label = String(value);
  if (el.textContent !== label) el.textContent = label;
}
function stats() {
  for (const enemy of [false, true]) {
    const hp = enemy ? b.enemy : b.hp,
      max = enemy ? b.max : b.top,
      shield = enemy ? b.armor : b.shield;
    const el = $(enemy ? "#monster .stats" : "#hero .stats");
    if (!el.childElementCount)
      el.innerHTML =
        '<b></b><div class="hp"><em></em><i></i><span></span></div><div class="status"></div>';
    setLabel(
      el.querySelector("b"),
      enemy ? foes[b.k] : heroes[s.hero ?? 0].name,
    );
    el.querySelector("em").style.width = el.querySelector("i").style.width =
      (100 * hp) / max + "%";
    el.style.setProperty("--hp", (100 * hp) / max + "%");
    if (enemy) {
      el.style.setProperty("--attack", Math.max(0, 1 - b.next / b.delay));
      el.classList.toggle("danger", b.next <= 7);
    }
    setLabel(el.querySelector(".hp span"), hp + " / " + max);
    const effects = [];
    if (!enemy) $("#hero").classList.toggle("protected", shield > 0);
    if (shield) effects.push("Щит " + shield);
    if (enemy) {
      if (b.fire) effects.push("Огонь " + Math.ceil(b.fire / 10) + " с");
      if (b.poison) effects.push("Яд " + b.poison);
      if (running) showIntent();
      else
        effects.push(
          "Удар " + enemyIntent(s, b).damage + " · " + sec(b.next) + " с",
        );
    }
    const status = el.querySelector(".status");
    while (status.childElementCount > effects.length) status.lastChild.remove();
    effects.forEach((x, i) =>
      setLabel(
        status.children[i] ||
          status.appendChild(document.createElement("span")),
        x,
      ),
    );
  }
}
function draw() {
  clearStage();
  document.querySelectorAll(".float").forEach((el) => el.remove());
  hideTip();
  s = migrate(s);
  delete s.unclaimed;
  if (document.body.classList.contains("combat")) {
    document.body.classList.remove("alternatePane");
    $("#loadout").scrollTop = 0;
  }
  document.body.classList.remove("combat", "paused");
  save();
  b = setup(s);
  drawChapter();
  $("#scout").textContent =
    (s.round % 4 === 0 ? "Босс · " : "") + enemyMoves[b.k] + " · Разведка ›";
  $("#scout").classList.toggle("bossRound", s.round % 4 === 0);
  $(".route").innerHTML =
    "<span>" +
    (s.sky ? "★ " : "") +
    "Раунд " +
    s.round +
    " / 12</span>" +
    Array.from(
      { length: 12 },
      (_, i) =>
        '<i class="node ' +
        (i % 4 === 3 ? "boss " : "") +
        (s.round === i + 1 ? "now" : s.round > i + 1 ? "past" : "") +
        '"></i>',
    ).join("");
  $("#lives").innerHTML = Array.from(
    { length: 3 },
    (_, i) =>
      '<span style="color:' +
      (i < s.lives ? "#e66950" : "#51494c") +
      '">' +
      icon("heart") +
      "</span>",
  ).join("");
  $("#sound").innerHTML = icon(sound ? "sound" : "mute");
  $("#menu").innerHTML = icon("menu");
  $("#hero").classList.toggle(
    "crowned",
    s.hero != null && skyBook().heroes[s.hero] === 3,
  );
  $("#monster").dataset.k = b.k;
  stats();
  const used = s.slots.filter(Boolean).length;
  $("#title").innerHTML = "Снаряжение <small>" + used + " / 8</small>";
  $("#guide").textContent =
    sel >= 0
      ? "Выберите место. Зелёным показаны новые связки, красным — потерянные."
      : !used
        ? "Купите предмет в лавке."
        : s.round === 1 && used <= 3
          ? "Купите предметы в лавке. Всё снаряжение срабатывает автоматически."
          : s.round === 1
            ? "Нажмите «В бой». Золото перейдёт в следующий раунд."
            : s.round === 2
              ? "Покупка копии повышает уровень предмета. Максимум — III."
              : s.round === 3
                ? "Перетащите предметы, чтобы собрать новые связки по горизонтали или вертикали."
                : foes[b.k] + " · " + traits[b.k] + ".";
  if (sel < 0 && s.hunt != null) $("#guide").textContent = hunts[s.hunt][1];
  else if (
    sel < 0 &&
    earned(s) > (s.marks || []).filter((k) => k != null).length
  )
    $("#guide").textContent =
      "В кузнице можно бесплатно усилить ячейку печатью.";
  $("#resonance").replaceChildren();
  showAlignment();
  $("#slots").innerHTML = s.slots
    .map(
      (x, i) =>
        `<button class="slot ${x ? "filled" : ""} ${i === sel ? "selected" : ""}" aria-label="${x ? items[x.id][0] + " " + roman[x.l] : "Пустая ячейка " + (i + 1)}" style="--c:${x ? hue(x.id) : "transparent"}">${x ? art(x.id) + "<em>" + roman[x.l] + '</em><span class="clock">' + sec(items[x.id][3]) + ' с</span><span class="tileName">' + items[x.id][0] + '</span><i class="charge"></i>' : '<i class="empty">+</i>'}</button>`,
    )
    .join("");
  document.querySelectorAll(".slot").forEach((el, i) => {
    const x = s.slots[i];
    if (x && weapon(x.id))
      el.style.setProperty("--c", colors[castSchool(i, x.id, 1)] || hue(x.id));
    el.onclick = () => slot(i);
    if (sel >= 0 && i !== sel) {
      const { gained, lost, html } = swapPreview(i);
      if (gained.length || lost.length)
        el.insertAdjacentHTML(
          "beforeend",
          '<span class="preview">' +
            (gained.length
              ? '<b class="plus">+' + gained.length + "</b>"
              : "") +
            (lost.length ? '<b class="minus">−' + lost.length + "</b>" : "") +
            "</span>",
        );
      hint(el, html);
      return;
    }
    hint(
      el,
      () =>
        x
          ? info(x.id, x.l, i) +
            pendantInfo(i) +
            (s.marks?.[i] != null
              ? "<p>" +
                seals[s.marks[i]][0] +
                " · " +
                seals[s.marks[i]][1] +
                "</p>"
              : "") +
            "<footer>" +
            (running
              ? "Срабатываний — " + b.totals[i].casts
              : "Перетащите, чтобы переместить. Нажмите для продажи.") +
            "</footer>"
          : "Свободное место. Покупки попадают сюда автоматически.",
      () => markPartners(i),
    );
  });
  $("#artifacts").innerHTML = s.relics
    .map(
      (x, i) =>
        `<button class="socket" style="--c:#edc270" aria-label="${x ? items[x.id][0] : "Место для артефакта"}">${x ? art(x.id) + "<em>" + roman[x.l] + '</em><span class="tileName">' + items[x.id][0] + "</span>" : emblem}</button>`,
    )
    .join("");
  document.querySelectorAll(".socket").forEach((el, i) => {
    const x = s.relics[i];
    const detail = () =>
      x
        ? info(x.id, x.l, -1)
        : "<b>Артефакт</b><p>Пассивный бонус на весь бой. Купите артефакт в лавке, чтобы занять это место.</p>";
    hint(el, detail);
    el.onclick = () => {
      stopForInfo();
      modal(
        "Артефакты",
        detail() + (x ? previewButton(x.id) : ""),
        !x || running
          ? {}
          : {
              ["Продать " + cost(salvage(x))]: () => {
                takeSnapshot();
                s.gold += salvage(x);
                s.relics[i] = null;
                draw();
              },
            },
      );
    };
  });
  renderLinks();
  $("#bonds").scrollLeft = 0;
  $("#relations").insertAdjacentHTML("afterend", btn("plansButton", "Планы"));
  $("#plansButton").onclick = plansMenu;
  renderGuild();
  $("#play").innerHTML = btn(
    "fight",
    icon("battle") + (s.hunt != null ? "На охоту" : "В бой"),
    "gold",
  );
  $("#fight").onclick = start;
  mobileActions(false);
  $("#shop").innerHTML =
    `<div class="merchant"><small>Купчиха Мира</small><h2>Лавка</h2><div class="wallet">${cost(s.gold)}<span>золота</span></div></div><div class="bar"><span>В продаже</span><div class="tools2">${undo ? btn("undo", "↶") : ""}${btn("lock", icon("lock"), s.locked ? "selected" : "")}${btn("reroll", icon("refresh") + (s.spins ? "Бесплатно ×" + s.spins : "Обновить " + cost(2)))}</div></div><div class="cards">${s.shop
      .map((n, i) => {
        if (n === null) return '<div class="sold"><span>✓</span> Куплено</div>';
        const row = n >= 64 ? s.relics : s.slots;
        const x = row.find((x) => x?.id === n),
          l = Math.min(3, (x?.l || 0) + 1);
        const [name, desc, price, cd] = items[n];
        const label =
          x?.l === 3
            ? "Предел"
            : x
              ? "До " + roman[l]
              : row.includes(null)
                ? "Купить"
                : "Обмен";
        return `<article class="type${category(n)}" style="--c:${hue(n)};--delay:${i * 45}ms"><button class="inspect" aria-label="Подробнее — ${name}"><span class="stone">${art(n)}${shopBadge(n, x)}</span><span class="copy"><strong>${s.pin === n ? "◆ " : ""}${name}</strong><small>${itemTag(n)} · ${cd ? sec(cd) + " с" : "Пассивно"}</small><span class="desc">${desc(l)}</span></span></button><button data-buy="${i}" class="purchase ${s.gold < price ? "poor" : ""}">${cost(price)}<span>${label}</span></button></article>`;
      })
      .join(
        "",
      )}</div><button id="catalog">Книга предметов <span>${items.length}</span></button>`;
  $(".merchant").insertAdjacentHTML(
    "afterbegin",
    btn(
      "opponentPeek",
      (s.round % 4 === 0 ? "Босс · " : "") + foes[b.k] + " ›",
    ),
  );
  $("#opponentPeek").onclick = () => scout();
  renderRoad();
  showCalling();
  $("#catalog").onclick = codex;
  if (undo) {
    $("#undo").ariaLabel = "Отменить последнее действие";
    $("#undo").onclick = undoTrade;
    $("#undo").dataset.count = undo.length;
    hint($("#undo"), "Отменить действие · Ctrl / ⌘ + Z");
  }
  enableMoves();
  $("#lock").ariaLabel = "Сохранить товары";
  hint(
    $("#lock"),
    s.locked ? "Снять бронь" : "Оставить товары на следующий раунд. Бесплатно.",
  );
  hint(
    $("#reroll"),
    (s.spins ? "Бесплатное обновление. " : "Обновление за 2 монеты. ") +
      (s.pin != null
        ? "Закреплённый предмет останется."
        : "Бронь всей лавки будет снята."),
  );
  document.querySelectorAll(".inspect").forEach((el) => {
    const i = +el.nextElementSibling.dataset.buy,
      id = s.shop[i],
      row = id >= 64 ? s.relics : s.slots;
    const idx = row.findIndex((x) => x?.id === id),
      x = row[idx],
      pos = idx < 0 ? row.indexOf(null) : idx;
    const detail = () => {
      const plan = projectedLinks(id);
      return (
        info(id, Math.min(3, (x?.l || 0) + 1), id >= 64 ? -1 : pos) +
        (plan.length
          ? '<div class="plus">После покупки · ' +
            plan.map((o) => o.title).join(", ") +
            "</div>"
          : "")
      );
    };
    hint(el, detail, () => {
      if (id >= 64) {
        $("#artifacts").children[pos]?.classList.add("linked");
        return;
      }
      const temp = { ...s, slots: s.slots.slice() };
      if (pos >= 0) temp.slots[pos] = { id, l: 1 };
      markPartners(pos, temp);
      if (pos >= 0) $("#slots").children[pos].classList.add("linked");
    });
    el.onclick = () =>
      modal(x ? "Улучшение" : "В лавке", detail() + previewButton(id, pos), {
        ["!" + el.nextElementSibling.innerHTML]: () => buy(i),
        ...(!x && id < 64 && pos >= 0 && items[id][2] <= s.gold
          ? { "Выбрать ячейку": () => purchasePlan(i) }
          : {}),
        [s.pin === id
          ? "Снять бронь"
          : s.pin != null
            ? "Закрепить вместо «" + items[s.pin][0] + "»"
            : "Закрепить при обновлении"]: () => {
          takeSnapshot();
          if (s.pin === id) delete s.pin;
          else s.pin = id;
          draw();
          toast(
            s.pin != null
              ? "Предмет сохранится при обновлении и смене раунда"
              : "Бронь предмета снята",
          );
        },
        "Связки предмета": () => browsePaths(-1, id),
      });
  });
  $("#lock").onclick = () => {
    takeSnapshot();
    s.locked = !s.locked;
    toast(s.locked ? "Лавка сохранена на следующий раунд" : "Бронь снята");
    draw();
  };
  $("#reroll").onclick = () => {
    if (!s.spins && s.gold < 2) return toast("Нужно 2 монеты");
    if (!s.daily) s.shopSeed ??= Math.floor(Math.random() * 4294967296);
    takeSnapshot();
    if (s.spins) s.spins--;
    else s.gold -= 2;
    s.locked = false;
    s.shop = keepPinned(s, rerollShop(s));
    fx();
    draw();
    $("#shop").scrollTop = 0;
    $(".cards").classList.add("dealt");
  };
  document
    .querySelectorAll("[data-buy]")
    .forEach((el) => (el.onclick = () => buy(+el.dataset.buy)));
  if (s.guest != null) visitorCard();
  else if (s.stage !== "shop") result();
}
function markPartners(i, state = s) {
  for (const link of links(state)) {
    if (link.i === i || link.others.includes(i))
      for (const j of [link.i, ...link.others])
        $("#slots").children[j]?.classList.add("linked");
  }
}
function renderLinks() {
  const active = links(s);
  const names = [...new Set(active.map((o) => o.title))];
  const main = $("#bonds");
  main.innerHTML =
    '<button id="relations">Связки <span>' +
    names.length +
    "</span></button>" +
    names
      .slice(0, 3)
      .map((name) => '<button class="bond">' + name + "</button>")
      .join("") +
    (names.length > 3 ? "<small>+" + (names.length - 3) + "</small>" : "");
  const show = () => browsePaths();
  if (s.unique != null) {
    main.insertAdjacentHTML(
      "afterbegin",
      '<button id="unique" aria-label="' +
        items[s.unique][0] +
        '">' +
        art(s.unique) +
        "</button>",
    );
    hint($("#unique"), uniqueInfo);
    $("#unique").onclick = () => {
      stopForInfo();
      modal("Уникальная вещь", uniqueInfo() + previewButton(s.unique));
    };
  }
  main.querySelectorAll("button:not(#unique)").forEach((el, i) => {
    el.onclick = show;
    if (i) {
      const link = active.find((o) => o.title === names[i - 1]);
      hint(el, link.desc, () => {
        for (const j of [link.i, ...link.others])
          $("#slots").children[j].classList.add("linked");
      });
    } else hint(el, "Показать все рецепты и активные бонусы");
  });
}
function buy(i, position) {
  const id = s.shop[i],
    a = items[id],
    row = id >= 64 ? s.relics : s.slots;
  const same = row.find((x) => x?.id === id),
    empty = row[position] === null ? position : row.indexOf(null);
  if (same?.l === 3) return toast("Уже достигнут III уровень");
  if (!same && empty < 0) return replaceOffer(i);
  if (s.gold < a[2]) return toast("Не хватает монет");
  const before = affinity(s);
  const source = document
    .querySelector('[data-buy="' + i + '"]')
    .parentElement.querySelector(".item")
    .getBoundingClientRect();
  takeSnapshot();
  s.gold -= a[2];
  if (s.pin === id) delete s.pin;
  s.shop[i] = null;
  if (same) same.l++;
  else row[empty] = { id, l: 1 };
  sel = -1;
  fx(850);
  draw();
  if (!same && armour(id) && b.build.gear > 2)
    toast(
      "Нагрузка · броня даёт " +
        Math.round(guardRate(b.build.gear) * 100) +
        "% щита",
    );
  if (before[school(id)] === 2 && !same)
    toast("Резонанс · " + schools[school(id)] + " · " + blessings[school(id)]);
  animateBuy(
    source,
    row.findIndex((x) => x?.id === id),
    id >= 64,
    !!same,
  );
}

function slot(i) {
  const x = s.slots[i];
  if (running) {
    if (x) {
      stopForInfo();
      modal(
        "Предмет в бою",
        info(x.id, x.l, i) + pendantInfo(i) + previewButton(x.id, i),
      );
    }
    return;
  }
  if (sel >= 0) {
    if (i === sel) {
      sel = -1;
      draw();
      return;
    }
    const slots = s.slots.slice();
    [slots[i], slots[sel]] = [slots[sel], slots[i]];
    movePieces(slots);
    return;
  }
  if (!x) return toast("Выберите предмет в лавке");
  const value = salvage(x);
  modal(
    "Снаряжение",
    info(x.id, x.l, i) + pendantInfo(i) + previewButton(x.id, i),
    {
      "!Переместить": () => {
        sel = i;
        draw();
      },
      "Связки предмета": () => browsePaths(-1, x.id),
      ["Продать " + cost(value)]: () => {
        if (s.slots.filter(Boolean).length === 1)
          return toast("Оставьте хотя бы один предмет");
        takeSnapshot();
        s.gold += value;
        s.slots[i] = null;
        draw();
      },
    },
  );
}
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
function pulse(i) {
  const el = $("#slots").children[i];
  if (subtle() || !el) return;
  el.animate(
    [
      {
        boxShadow: "0 0 20px " + el.style.getPropertyValue("--c"),
        scale: 1.09,
      },
      { boxShadow: "none", scale: 1 },
    ],
    { duration: 420, easing: "ease-out" },
  );
}
function pop(side, label, color, lane = 0) {
  if (!label) return;
  const parent = $(side);
  const prev = parent.querySelector('.float[data-lane="' + lane + '"]');
  if (prev) prev.remove();
  const el = document.createElement("div");
  el.className = "float";
  el.dataset.lane = lane;
  el.textContent = label;
  el.style.color = color;
  el.style.bottom = 35 + lane * 10 + "%";
  parent.append(el);
  el.onanimationend = () => el.remove();
}
function start({ confirmed = false } = {}) {
  if (!s.slots.some(Boolean)) return toast("Сначала купите предмет");
  if (
    !s.slots.some(
      (x) =>
        x &&
        ![
          5, 11, 13, 21, 25, 48, 49, 50, 51, 52, 53, 55, 56, 58, 60, 63,
        ].includes(x.id),
    ) &&
    !s.perks.includes(5) &&
    !relicLevel(s, 71) &&
    !confirmed
  )
    return modal(
      "Только защита",
      "<p>В этой сборке нет урона. Можно купить оружие или попробовать бой как есть.</p>",
      { "Всё равно в бой": () => start({ confirmed: true }) },
    );
  sel = -1;
  draw();
  undo = null;
  window.scrollTo(0, 0);
  running = true;
  updateCalling();
  b.proc = {};
  paused = false;
  fx(180);
  document.body.classList.add("combat");
  $("#play").innerHTML = btn("pause", "Пауза") + btn("speed", "×" + s.speed);
  mobileActions(true);
  $("#pause").onclick = () => {
    paused = !paused;
    $("#pause").textContent = paused ? "Дальше" : "Пауза";
    document.body.classList.toggle("paused", paused);
    haltScene(paused);
    if (paused) {
      clearInterval(timer);
      updateCooldowns();
    } else {
      schedule();
      motionTick();
    }
  };
  function schedule() {
    clearInterval(timer);
    timer = setInterval(step, 100 / s.speed);
  }
  $("#speed").onclick = () => {
    s.speed = s.speed === 1 ? 2 : s.speed === 2 ? 4 : 1;
    $("#speed").textContent = "×" + s.speed;
    save();
    if (!paused) schedule();
  };
  pose(true);

  fightLog = [];
  setupLedger();
  $("#wideTimer").textContent = Math.ceil(b.deadline / 10) + " с";

  log("Бой начался. " + foes[b.k] + " · " + traits[b.k] + ".");
  if (s.charter?.[7] && !s.daily)
    log("Знамя · " + standards[s.charter[7] - 1].join(". "));
  if (b.charm) {
    const [name, effect] = trailFinds[b.charm - 1];
    log("Оберег · " + name + ". " + effect);
    pop("#hero", name, "#96f6d2", 2);
  }
  startReactions();
  stats();
  schedule();
}
function log(text) {
  fightLog.push([b.turn, text]);
  let line = document.createElement("div");
  line.innerHTML = "<small>" + sec(b.turn) + " с</small>" + text;
  $("#log").prepend(line);
  if ($("#log").children.length > 4) $("#log").lastChild.remove();
}
function updateCooldowns() {
  s.slots.forEach((x, i) => {
    if (!x) return;
    const el = $("#slots").children[i],
      remaining = b.ready[i] - b.turn;
    el.querySelector(".clock").textContent = sec(remaining) + " с";
    el.style.setProperty(
      "--progress",
      Math.max(0, 100 - (100 * remaining) / items[x.id][3]) + "%",
    );
    el.querySelector(".charge").style.transform =
      "scaleX(" + Math.max(0, 1 - remaining / items[x.id][3]) + ")";
    el.classList.toggle("readySoon", remaining <= 5);
  });
}
function step() {
  if (!running || paused) return;
  const {
    fired,
    star,
    gift,
    hit,
    ret,
    guard,
    heal,
    burn,
    poison,
    absorb,
    blocked,
    attack,
    phase,
  } = tick(s, b);
  updateCalling(gift);
  if (gift && skyEmblem != null)
    castFX(-5, 0, { phase: true, sign: skyEmblem, crest: true });
  if (star) {
    const names = star.signs.map((i) => skies[i].name).join(" + ");
    castFX(-5, 0, { phase: true, sign: star.signs[0] });
    pop("#monster", names, skies[star.signs[0]].tone, 2);
  }
  for (const { id, i, gear } of fired)
    if (armour(id)) {
      const summary = [
        gear.g && "щит +" + gear.g,
        gear.h && "лечение +" + gear.h,
        gear.dealt && "урон " + gear.dealt,
      ].filter(Boolean);
      b.onTrigger(-id, i, summary.join(" · ") || "срабатывание");
    }
  if (burn && b.build.relic[2])
    b.onTrigger(-66, -1, "горение +" + 2 * b.build.relic[2]);
  motionTick();
  stats();
  if (Math.min(...b.ready) - b.turn === 6) fx("charge");
  if (b.turn % 10 === 0 || ret)
    $("#wideTimer").textContent = Math.ceil((b.deadline - b.turn) / 10) + " с";
  setLabel(
    $("#turn"),
    "До конца " + Math.ceil((b.deadline - b.turn) / 10) + " с",
  );
  // At 4x combat still resolves every 25 ms. Refresh the HUD at 20 Hz
  // plus casts, pause and the final tick.
  if (s.speed !== 4 || b.turn % 2 === 0 || fired.length || !b.enemy || !b.hp)
    updateCooldowns();
  if (star || gift || fired.length || ret || poison || burn) {
    updateMeters();
    for (const { i } of fired) {
      pulse(i);
      const id = s.slots[i].id;
      if (weapon(id))
        $("#slots").children[i].style.setProperty(
          "--c",
          colors[castSchool(i, id, b.totals[i].casts + 1)] || hue(id),
        );
    }
    const label = fired.map(({ i }) => items[s.slots[i].id][0]).join(" + ");
    log(
      [
        label,
        star &&
          [
            "★ " + star.signs.map((i) => skies[i].name).join(" + "),
            star.damage && "урон +" + star.damage,
            star.guard && "щит +" + star.guard,
            star.heal && "лечение +" + star.heal,
            star.signs.includes(5) && "ускорение 0,4 с",
          ]
            .filter(Boolean)
            .join(" · "),
        gift &&
          [b.gift.spec.name + " +" + gift.damage, ...gift.notes].join(" · "),
        hit && "Урон " + hit,
        burn && "Горение " + burn,
        poison && "Яд " + poison,
        blocked && "Блок врага " + blocked,
        heal && "Лечение +" + heal,
        guard && "Щит +" + guard,
        ret && attack.name + " · урон " + ret,
        ret && attack.notes.join(" · "),
        absorb && "Поглощено " + absorb,
      ]
        .filter(Boolean)
        .join(" · "),
    );
    buildFX(fired);
    if (ret) {
      castFX(-1, 0, { foe: b.k, ...attack });
      if (attack.notes.length && !phase)
        pop(
          "#monster",
          attack.notes.at(-1),
          attack.counter ? "#98ffdd" : "#ffdb9b",
          1,
        );
    }
    if (guard) {
      if (fired.some((x) => armour(x.id))) spellSound(-2);
      else castFX(-2);
    }
    if (heal) castFX(-3);
    if (guard && !subtle())
      $("#hero .actor").animate(
        [
          { filter: "drop-shadow(0 0 12px #70dfff) brightness(1.4)" },
          { filter: "none" },
        ],
        620,
      );
    const taken = hit + burn + poison - blocked;
    if (taken)
      pop(
        "#monster",
        "−" + taken,
        hit ? "#fff1b8" : poison ? "#acff84" : "#ffb085",
      );
    if (ret)
      pop("#hero", ret > absorb ? "−" + (ret - absorb) : "Блок", "#ffae97");
    if (guard) pop("#hero", "+" + guard + " щит", "#a8e7ff", 1);
    if (heal) pop("#hero", "+" + heal + " зд.", "#aaffae", 2);
    if (blocked) pop("#monster", "Блок " + blocked, "#a8e7ff", 1);
  }
  if (phase) {
    log(foes[b.k] + " · " + phase);
    castFX(-1, 0, { foe: b.k, phase: true });
    pop("#monster", phase.split(" · ")[0], "#ffe6a4", 2);
  }
  flushReactions();
  if (!b.hp || !b.enemy) {
    clearInterval(timer);
    hideTip();
    const best = b.totals
      .map((v, i) => ({ ...v, i }))
      .sort((a, b) => b.damage - a.damage)[0];
    s.report = {
      stars: b.stars,
      mastery: b.gift && [
        b.gift.count,
        b.gift.damage,
        b.gift.guard,
        b.gift.heal,
      ],
      procs: b.proc,
      breaks: b.breaks,
      threats: b.threats,
      breakdown: b.totals,
      time: b.turn,
      deadline: b.deadline,
      damage: best.damage,
      id: s.slots[best.i]?.id ?? 0,
      dot: b.dot,
      shield:
        (b.stars?.guard || 0) +
        (b.gift?.guard || 0) +
        b.totals.reduce((a, x) => a + x.guard, 0),
    };
    running = false;
    let win = !b.enemy;
    fx(win ? "win" : "loss");
    if (!win) s.lives--;
    s.stage = !s.lives
      ? "lost"
      : win && s.round === 12
        ? "won"
        : win
          ? "reward"
          : "retry";
    if (win) {
      s.report.award = bossAward(s);
      if (s.sky && [4, 8].includes(s.round)) s.fork = skyFork(s);
    }
    if (win && s.round % 3 === 0 && s.round < 12) s.choices = offers(s);
    const road = currentSite(s);
    if (road?.risk)
      s.report.bonus = win ? 96 + 2 * road.site + 1 - road.choice : -1;
    s.report.city = cityReward(s, win);
    settleRoad(s, win);
    if (["won", "lost"].includes(s.stage)) remember();
    if (s.stage === "won") {
      const collection = wonRunes();
      if (s.unique != null) collection.add(s.unique);
      if (s.pendant != null) collection.add(s.pendant);
      s.slots.concat(s.relics).forEach((x) => {
        if (x) collection.add(x.id);
      });
      try {
        localStorage.runosvetWins = JSON.stringify([...collection]);
      } catch {}
    }
    if (["reward", "retry"].includes(s.stage) && b.build.relic[12]) {
      b.onTrigger(-76, -1, "золото +" + 2 * b.build.relic[12]);
      flushReactions();
    }
    save();
    if (subtle()) result();
    else {
      document.body.classList.add("ending");
      $("#game").inert = true;
      $(win ? "#monster" : "#hero").animate(
        [{ opacity: 1 }, { opacity: 0, filter: "blur(10px) brightness(2)" }],
        { duration: 520, fill: "forwards" },
      ).onfinish = (e) => {
        document.body.classList.remove("ending");
        $("#game").inert = false;
        e.target.cancel();
        result();
      };
    }
  }
}
function report() {
  const r = s.report;
  if (!r) return "";
  const breakdown = r.breakdown
    ? '<details class="breakdown"><summary>Вклад предметов</summary><table><thead><tr><th>Предмет</th><th>Урон</th><th>Щит</th><th>Лечение¹</th></tr></thead><tbody>' +
      s.slots
        .map((x, i) =>
          x
            ? "<tr><td>" +
              items[x.id][0] +
              "</td><td>" +
              r.breakdown[i].damage +
              "</td><td>" +
              r.breakdown[i].guard +
              "</td><td>" +
              r.breakdown[i].heal +
              "</td></tr>"
            : "",
        )
        .join("") +
      "</tbody></table><small>¹ Включая лечение сверх максимума. Яд и горение посчитаны отдельно.</small></details>"
    : "";
  return (
    starReport(r) +
    townReport(r) +
    '<div class="trophy">' +
    art(r.id) +
    '</div><div class="report">' +
    (r.time === (r.deadline || limit) &&
    s.stage !== "reward" &&
    s.stage !== "won"
      ? "Время вышло. "
      : "") +
    "Бой длился " +
    sec(r.time) +
    " с" +
    (r.damage
      ? "<br>Больше всего прямого урона — " +
        items[r.id][0] +
        " (" +
        r.damage +
        ")"
      : "") +
    "<br>Огонь и яд · " +
    r.dot +
    " &nbsp; Создано щита · " +
    r.shield +
    (r.threats ? "<br>Ослаблено атак · " + r.breaks + " / " + r.threats : "") +
    "</div>" +
    (r.mastery && s.hero != null
      ? '<div class="advice">' +
        callings[s.hero].name +
        " ×" +
        r.mastery[0] +
        " · урон " +
        r.mastery[1] +
        " · щит " +
        r.mastery[2] +
        " · лечение " +
        r.mastery[3] +
        "</div>"
      : "") +
    breakdown +
    (r.bonus != null
      ? '<div class="advice">' +
        (r.bonus < 0
          ? "Испытание не пройдено. Первый талисман остаётся в сумке."
          : "Испытание пройдено · в сумке теперь есть «" +
            items[r.bonus][0] +
            "».") +
        "</div>"
      : "") +
    procReport(r) +
    (fightLog.length
      ? '<details class="breakdown recap"><summary>Журнал боя</summary>' +
        fightLog
          .map(
            ([at, body]) =>
              "<div><time>" + sec(at) + "</time>" + body + "</div>",
          )
          .join("") +
        "</details>"
      : "")
  );
}
function reset(dismiss = false) {
  const book = skyBook();
  const chosen = [0, 0, 0];
  modal(
    "Выберите героя",
    departure() +
      '<div class="classes">' +
      heroes
        .map(
          ({ name, skill, kit, role }, i) =>
            '<button id="class' +
            i +
            '" style="--pos:' +
            i * 50 +
            '%"><span><strong>' +
            name +
            (book.heroes[i] === 3 ? " ♛" : "") +
            "</strong><em>" +
            role +
            " · " +
            callings[i].name +
            "</em><small>" +
            [
              "Копит искры разных школ",
              "Отвечает на удары и блоки",
              "Чередует ряды и копит метки",
            ][i] +
            "<br>" +
            skill +
            "</small><small>" +
            kit.map((id) => items[id][0]).join(" · ") +
            "</small></span></button>",
        )
        .join("") +
      "</div>",
    {},
    dismiss,
  );
  dialog.classList.add("picker");
  {
    const switchers = document.createElement("details");
    switchers.className = "heroKits";
    switchers.innerHTML =
      "<summary>Стартовые комплекты · " +
      book.heroes.reduce((n, k) => n + Math.min(k, 2), 0) +
      " / 6</summary><small>Победите стражей в раундах 4 и 8 этим героем, чтобы открыть ещё два варианта старта. За победу над королём герой получит корону.</small>" +
      heroes
        .map(
          (h, i) =>
            "<div><b>" +
            h.name +
            "</b>" +
            kitSwitch(i, 0, book.heroes[i]) +
            "</div>",
        )
        .join("");
    dialog.querySelector(".classes").before(switchers);
    for (const [i, group] of [
      ...switchers.querySelectorAll(".kitSwitch"),
    ].entries())
      for (const el of group.children)
        el.onclick = () => {
          chosen[i] = +el.dataset.kit;
          for (const btn of group.children)
            btn.setAttribute("aria-pressed", btn === el);
          const ids = chosen[i] ? legacies[i][chosen[i] - 1][1] : heroes[i].kit;
          $("#class" + i + " small:last-child").textContent = ids
            .map((id) => items[id][0])
            .join(" · ");
          switchers.open = false;
        };
  }
  heroes.forEach(
    (_, i) =>
      ($("#class" + i).onclick = () => {
        dialog.close();
        clearTimeout(timer);
        running = false;
        const game = embark(i);
        equipLegacy(game, chosen[i]);
        if (chosen[i] || storage("rvHistory", []).length)
          game.shop = roll(game);
        cityLaunch(game);
        playMode(game);
      }),
  );
}
dialog.addEventListener("click", (e) => {
  if (e.target.closest("[data-town]")) openCity("result");
  const button = e.target.closest("[data-realm]");
  if (button) openCity("result", +button.dataset.realm);
});
function result() {
  let win = s.stage === "reward",
    income =
      (win ? 8 + (s.hunt != null ? 2 : 0) : 5) +
      3 * s.perks.includes(2) +
      2 * relicLevel(s, 76);
  if (["won", "lost"].includes(s.stage))
    return modal(
      s.stage === "won" ? "Долина спасена" : "Поход окончен",
      report() +
        "<p>Раунд " +
        s.round +
        " из 12. Ваша сборка — " +
        s.slots
          .concat(s.relics, s.unique != null ? [{ id: s.unique, l: 1 }] : [])
          .filter(Boolean)
          .map((x) => items[x.id][0] + " " + x.l)
          .join(", ") +
        ".</p>",
      s.sky
        ? {
            "!В атлас": () => {
              s = storage("runosvet", fresh());
              if (s.stage === "shop") {
                goHome();
                openAtlas();
              } else playMode(s);
            },
            "В главное меню": () => {
              s = storage("runosvet", fresh());
              if (s.stage === "shop") goHome();
              else playMode(s);
            },
          }
        : s.daily
          ? {
              "!В главное меню": () => {
                sessionStorage.mode = "story";
                s = storage("runosvet", fresh());
                if (s.stage === "shop") goHome();
                else playMode(s);
              },
            }
          : {
              "!Новый поход": reset,
              "В главное меню": () => {
                s = fresh();
                goHome();
              },
            },
      false,
    );
  function next(id) {
    if (s.fork) return chooseSky(() => next(id));
    if (id !== undefined) s.perks.push(id);
    delete s.choices;
    delete s.report;
    s.gold += income;
    settleGuild(s, win);
    if (win) {
      s.round++;
      planVisit(s);
      planRoad(s);
    }
    let offers = roll(s);
    const free = offers.filter((n) => !s.shop.includes(n));
    s.shop = s.locked
      ? s.shop.map((n) => n ?? free.shift())
      : keepPinned(s, offers);
    s.locked = false;
    s.stage = "shop";
    draw();
    window.scrollTo(0, 0);
    $("#shop").scrollTop = 0;
    $(".cards").classList.add("dealt");
  }
  modal(
    win ? "Победа!" : "Потеряна жизнь",
    report() +
      "<p>" +
      (win ? "Раунд пройден." : "Повторите бой с новой сборкой.") +
      " Награда — " +
      income +
      " монет.</p>" +
      (s.hunt != null
        ? win
          ? "<p class=plus>Охота завершена. В кузнице доступна ещё одна печать.</p>"
          : "<p>Заказ снят. Можно повторить охоту или выбрать обычный бой.</p>"
        : "") +
      (s.fork
        ? "<p>Глава завершена. Выберите ещё один закон для вашей сборки.</p>"
        : "") +
      (s.choices ? "<p>Выберите дар до конца похода.</p>" : ""),
    s.choices
      ? Object.fromEntries(
          s.choices.map((i) => [perks[i].join(" · "), () => next(i)]),
        )
      : { [s.fork ? "!Выбрать созвездие" : "!В лавку"]: () => next() },
    false,
  );
}
function stopForInfo() {
  if (running && !paused) $("#pause").click();
}
function enemyInfo() {
  return (
    "<b>" +
    foes[b.k] +
    "</b><p>" +
    traits[b.k] +
    (s.hunt != null ? " · " + hunts[s.hunt][1] : "") +
    ". Базовый удар — " +
    b.atk +
    " каждые " +
    sec(b.delay) +
    " с.</p>"
  );
}
hint($("#monster"), enemyInfo);
$("#monster").tabIndex = 0;
$("#monster").onkeydown = (e) => {
  if (e.key === "Enter") $("#monster").click();
};
$("#scout").onclick =
  $("#intent").onclick =
  $("#monster").onclick =
    () => scout();
hint($("#help"), "Как играть");
hint($("#sound"), "Звук и музыка");
const heroInfo = () =>
  heroes[s.hero ?? 0].name +
  " · " +
  (s.hero === undefined ? "Странник" : heroes[s.hero].skill);
hint($("#hero"), heroInfo);
$("#hero").onclick = () => {
  if (b.gift) return openTalents();
  stopForInfo();
  modal(
    "Герой",
    "<p>" +
      heroInfo() +
      "</p><p>Щит от брони · " +
      Math.round(guardRate(b.build.gear) * 100) +
      "%</p>",
  );
};
hint(
  $("#lives"),
  "Проигрыш отнимает одну жизнь. Здоровье восстанавливается перед каждым боем.",
);
hint($("#menu"), "Дары, перенос сохранения и новый поход");
$("#sound").onclick = mixer;
$("#help").onclick = () => {
  stopForInfo();
  modal(
    "Как играть",
    "<p>Пройдите 12 раундов с тремя жизнями. После каждого боя здоровье восстанавливается.</p><p><b>1. Лавка.</b> Цена на кнопке покупки. Нажмите на название для подробностей. Копии повышают уровень до III. В карточке можно выбрать место покупки и закрепить один товар до выкупа. Золото сохраняется.</p><p><b>2. Снаряжение.</b> Восемь ячеек для оружия, брони и рун. Перетаскивайте их или выбирайте места касанием. Нажмите «Связки», чтобы узнать, что поставить рядом. Три руны одной школы включают резонанс. Третий предмет брони и каждый следующий снижают базовый щит от брони. Процент указан в подсказке.</p><p><b>3. Артефакты.</b> Два отдельных места для постоянных эффектов. Перед раундами 3, 6, 9 и 11 вас встретит путник. Он предлагает особую вещь, услугу или золото. Носить можно один уникум. Он действует на каждое оружие отдельно. Если оружия нет, эффект получает руна в первой ячейке.</p><p><b>4. Бой.</b> Таймеры идут одновременно. Победите за 40 секунд. Щит принимает обычный урон. Горение и яд действуют каждую секунду, яд проходит сквозь щит.</p><p><b>5. Охота.</b> Один раз за главу можно заработать печать за усиленного врага. В кузнице выберите ячейку и назначьте ей бонус. Сравнить сборки без риска можно на полигоне.</p><p><b>6. Перепутья.</b> В раундах 2, 5, 8 и 10 откройте «Дар» до боя. Выберите талисман или услугу. Испытание даёт шанс получить оба талисмана. Один активный талисман срабатывает вместе с предметом в отмеченной ячейке. Переносите его через «Сумку».</p><p><b>7. Герой.</b> Нажмите на героя или полосу талантов. Новые ступени открываются в раундах 1, 4 и 8. По умолчанию выбрана первая ветка. Можно смешивать таланты и менять их перед каждым боем.</p>",
  );
};
$("#menu").onclick = () => {
  stopForInfo();
  modal(
    "Поход",
    "<p>Игра сохраняется в этом браузере перед боем и после него.</p><p>Дары — " +
      (s.perks.map((i) => perks[i].join(". ")).join(" ") || "пока нет") +
      "</p>",
    {
      ...(s.sky
        ? { "Законы звёзд": () => modal("Звёздный атлас", routeLaws()) }
        : {}),
      "Мой город": () => openCity("menu"),
      "Эффекты и управление": screenOptions,
      ...(fightLog.length ? { "Журнал боя": reviewFight } : {}),
      "Резонанс школ": () => $(".schools").click(),
      "Книга предметов": codex,
      "Главное меню": goHome,
      ...(s.daily
        ? {}
        : {
            "Перенести поход": transfer,
            ...(s.sky
              ? {}
              : {
                  "Начать заново": () =>
                    modal(
                      "Завершить поход?",
                      "<p>Текущая сборка будет потеряна.</p>",
                      {
                        "!Начать новый поход": reset,
                      },
                    ),
                }),
          }),
    },
  );
};
$("#manual").onclick = () => $("#help").click();
const widePhone = matchMedia(
  "(orientation:landscape) and (max-height:540px) and (max-width:1024px)",
);
widePhone.addEventListener("change", () => {
  document.body.classList.remove("alternatePane");
  if (widePhone.matches || running) window.scrollTo(0, 0);
  hideTip();
  requestAnimationFrame(updateJump);
});
fieldObserver.observe($("#arena .field"));
if ("serviceWorker" in navigator && location.protocol !== "file:")
  navigator.serviceWorker.register("sw.js").catch(() => {});
if (typeof newLands === "function" && $("#fieldFlag")) initRealm();
else
  modal(
    "Обновление игры",
    "<p>Часть файлов ещё загружается. Повторите запуск через несколько секунд. Ваше сохранение останется на устройстве.</p>",
    { "!Перезагрузить": () => location.reload() },
    false,
  );
function wonRunes() {
  try {
    return new Set(JSON.parse(localStorage.runosvetWins || "[]"));
  } catch {
    return new Set();
  }
}
function codex() {
  const won = wonRunes();
  modal(
    "Книга предметов",
    "<p>В победных сборках — " +
      won.size +
      " из " +
      items.length +
      '.</p><input id="search" placeholder="Найти предмет или эффект" aria-label="Поиск"><div id="filters"></div><section id="book"></section>',
  );
  let filter = -1;
  const tags = [
    "Все",
    "Руны",
    "Оружие",
    "Броня",
    "Артефакты",
    "Уникумы",
    "Связки",
    "Талисманы",
  ];
  function list() {
    const q = $("#search").value.toLowerCase().trim();
    $("#filters").innerHTML = tags
      .map((tag, i) => btn("f" + i, tag, filter === i - 1 ? "chosen" : ""))
      .join("");
    $("#filters")
      .querySelectorAll("button")
      .forEach(
        (el, i) =>
          (el.onclick = () => {
            filter = i - 1;
            list();
          }),
      );
    $("#book").innerHTML =
      (filter === 5
        ? synergies
            .filter(([name, , , effect]) =>
              (name + effect).toLowerCase().includes(q),
            )
            .map(
              ([name, , , effect]) =>
                '<div class="recipe"><b>' +
                name +
                "</b><p>" +
                effect +
                "</p></div>",
            )
        : items.map(([name, desc, price, cd], id) => {
            if (
              (filter !== -1 && category(id) !== (filter === 6 ? 5 : filter)) ||
              !(name + " " + itemTag(id) + " " + desc(1))
                .toLowerCase()
                .includes(q)
            )
              return "";
            return (
              '<details style="--c:' +
              hue(id) +
              '"><summary>' +
              art(id) +
              "<span>" +
              name +
              (won.has(id) ? " ★" : "") +
              "</span><small>" +
              (cd ? sec(cd) + " с" : "Пассивно") +
              "</small></summary><p>" +
              itemTag(id) +
              (id >= 80
                ? " · " +
                  (id >= 96
                    ? sites[(id - 96) >> 1][0]
                    : visitors[(id - 80) >> 1][0]) +
                  "</p><p>" +
                  desc() +
                  "</p>"
                : " · " +
                  price +
                  " зол.</p>" +
                  [1, 2, 3]
                    .map((l) => "<p>" + roman[l] + " · " + desc(l) + "</p>")
                    .join("")) +
              previewButton(id) +
              "</details>"
            );
          })
      ).join("") || "<p>Ничего не найдено</p>";
  }
  $("#search").oninput = list;
  list();
}
function transfer() {
  const code = btoa(
    JSON.stringify({
      ...s,
      starBook: skyBook(),
      citySave: encodeURIComponent(JSON.stringify(cityRead())),
    }),
  );
  modal(
    "Перенос похода",
    '<p>Скопируйте код на другое устройство. Там откройте это же окно, вставьте код и нажмите «Загрузить». Поход выбранного режима будет заменён. Звёзды, короны и комплекты обоих устройств объединятся здесь. Перенос города можно выбрать отдельно.</p><textarea aria-label="Код похода" rows="4"></textarea><p id="notice"></p>',
  );
  const area = $("textarea");
  area.value = code;
  area.onclick = () => area.select();
  dialog.insertAdjacentHTML(
    "beforeend",
    btn("copy", "Скопировать") + btn("load", "Загрузить", "gold"),
  );
  $("#copy").onclick = async () => {
    area.select();
    try {
      await navigator.clipboard.writeText(area.value);
      $("#notice").textContent = "Код скопирован";
    } catch {
      $("#notice").textContent = "Скопируйте выделенный код вручную";
    }
  };
  $("#load").onclick = () => {
    try {
      const a = JSON.parse(atob(area.value.trim()));
      const incoming = a.citySave
        ? JSON.parse(decodeURIComponent(a.citySave))
        : null;
      const valid = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi;
      if (
        !validGuild(a) ||
        !validRoad(a) ||
        !validTalents(a) ||
        !validPlans(a) ||
        !validSky(a) ||
        !validCharter(a.charter) ||
        (incoming && !validCity(incoming)) ||
        (a.pin != null && (!valid(a.pin, 0, 79) || !a.shop.includes(a.pin))) ||
        !valid(a.round, 1, 12) ||
        (a.unique != null && !valid(a.unique, 80, 95)) ||
        (a.met !== undefined &&
          (!Array.isArray(a.met) ||
            a.met.length > 4 ||
            !a.met.every((n) => valid(n, 0, 7)) ||
            new Set(a.met).size !== a.met.length)) ||
        !valid(a.lives, 1, 3) ||
        !valid(a.gold, 0, 1000) ||
        a.stage !== "shop" ||
        ![1, 2, 4].includes(a.speed) ||
        !Array.isArray(a.perks) ||
        a.perks.length > 3 ||
        !a.perks.every((n) => valid(n, 0, 5)) ||
        !Array.isArray(a.shop) ||
        ![4, 5].includes(a.shop.length) ||
        !a.shop.every((n) => n === null || valid(n, 0, 79)) ||
        !Array.isArray(a.slots) ||
        ![6, 8].includes(a.slots.length) ||
        (a.relics !== undefined &&
          (!Array.isArray(a.relics) ||
            a.relics.length !== 2 ||
            !a.relics.every(
              (x) => x === null || (valid(x.id, 64, 79) && valid(x.l, 1, 3)),
            ) ||
            (a.relics[0] && a.relics[0].id === a.relics[1]?.id))) ||
        !a.slots.some(Boolean) ||
        new Set(a.slots.filter(Boolean).map((x) => x.id)).size !==
          a.slots.filter(Boolean).length ||
        !a.slots.every(
          (x) => x === null || (valid(x.id, 0, 63) && valid(x.l, 1, 3)),
        )
      )
        throw Error();
      dialog.close();
      modal(
        "Загрузить раунд " + a.round + "?",
        (a.sky
          ? "<p>Будет заменён поход Атласа. Обычный поход сохранится.</p>"
          : "<p>Будет заменён обычный поход.</p>") +
          (incoming
            ? '<label><input type="checkbox" id="loadCity" ' +
              (storage("rvCity", null) ? "" : "checked") +
              "> Заменить местный город на «" +
              incoming.name +
              "» (ур. " +
              incoming.lv[0] +
              "). Ресурсы и постройки будут перезаписаны.</label>"
            : ""),
        {
          "!Загрузить": () => {
            clearTimeout(timer);
            running = false;
            sel = -1;
            delete a.report;
            delete a.choices;
            undo = null;
            s = {
              sky: a.sky,
              charter: a.charter,
              round: a.round,
              plans: a.plans,
              talents: a.talents,
              marks: a.marks,
              hunt: a.hunt,
              bounties: a.bounties,
              unique: a.unique,
              spins: a.spins,
              pin: a.pin,
              road: a.road,
              pendant: a.pendant,
              anchor: a.anchor,
              met: a.met || [],
              hero: valid(a.hero, 0, 2) ? a.hero : undefined,
              lives: a.lives,
              gold: a.gold,
              slots: a.slots.map((x) => x && { id: x.id, l: x.l }),
              shop: a.shop,
              relics: a.relics?.map((x) => x && { id: x.id, l: x.l }) || [
                null,
                null,
              ],
              locked: !!a.locked,
              stage: "shop",
              speed: a.speed,
              perks: a.perks,
            };
            if (incoming && $("#loadCity").checked) cityWrite(incoming);
            importStars(a.starBook);
            playMode(s);
          },
        },
      );
    } catch {
      $("#notice").textContent = "Проверьте код похода";
    }
  };
}

function mobileActions(combat) {
  const play = $("#play");
  if (combat) document.body.classList.remove("alternatePane");
  if (combat) {
    $("#loadout").scrollTop = 0;
    $("#shop").scrollTop = 0;
  }
  play.insertAdjacentHTML(
    "afterbegin",
    '<div class="thumbNav"><button id="jump"></button>' +
      (combat
        ? btn("journal", "Журнал")
        : '<span aria-label="Золото">' +
          cost(s.gold) +
          '</span><button id="revert" aria-label="Отменить действие" ' +
          (undo ? "" : "disabled") +
          ">↶</button>") +
      "</div>",
  );
  if (combat) $("#journal").onclick = () => $("#openLog").click();
  else $("#revert").onclick = () => $("#undo")?.click();
  $("#jump").onclick = () => {
    if (widePhone.matches) {
      document.body.classList.toggle("alternatePane");
      updateJump();
      return;
    }
    const back = $("#jump").dataset.back === "true";
    const offset =
      getComputedStyle($("#loadout")).position === "sticky"
        ? $("#loadout").offsetHeight
        : 0;
    const top = back
      ? 0
      : scrollY + $("#shop").getBoundingClientRect().top - offset - 8;
    window.scrollTo({ top, behavior: subtle() ? "instant" : "smooth" });
  };
  requestAnimationFrame(updateJump);
}
function updateJump() {
  const button = $("#jump");
  if (!button || !button.offsetWidth) return;
  if (widePhone.matches) {
    const alt = document.body.classList.contains("alternatePane");
    const arena = document.body.classList.contains("combat") !== alt;
    delete button.dataset.back;
    button.textContent = arena ? (running ? "Сводка" : "Лавка") : "Арена";
    return;
  }
  const remaining =
    document.documentElement.scrollHeight - innerHeight - scrollY;
  const back =
    $("#arena").getBoundingClientRect().bottom < 80 ||
    (scrollY > 2 && remaining < 4);
  if (String(back) === button.dataset.back) return;
  button.dataset.back = back;
  button.innerHTML = back
    ? "↑ Арена"
    : document.body.classList.contains("combat")
      ? "Сводка ↓"
      : icon("shop") + "Лавка";
}
window.addEventListener("scroll", updateJump, { passive: true });
window.addEventListener("resize", updateJump);
