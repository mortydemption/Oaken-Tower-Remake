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
  return (
    '<i class="item ' +
    (n >= 16 ? "relic" : "") +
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
  sound = false,
  ctx;
try {
  s = JSON.parse(localStorage.runosvet) || s;
  sound = localStorage.effects === "1";
} catch {}
function save() {
  try {
    localStorage[s.daily ? "rvDay" : "runosvet"] = JSON.stringify(s);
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
  for (let [key, fn] of Object.entries(actions)) {
    let el = document.createElement("button");
    el.innerHTML = key.replace(/^!/, "");
    if (key.startsWith("!")) el.className = "gold";
    el.onclick = () => {
      dialog.close();
      fn();
    };
    dialog.append(el);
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
for (const key of ["scroll", "resize", "pointerdown"])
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
  const left = s.slots[i - 1];
  const a = [
    "Горение наносит 3 урона в секунду, с резонансом — 4. Повторный огонь обновляет время.",
    has(0) || has(3) || has(17)
      ? "На поясе уже есть источник огня. Рубин сможет бить вдвое сильнее."
      : "Для двойного урона добавьте Огонёк или Зенит.",
    "Учитывает и само Перо. Чем больше огня, тем сильнее лечение.",
    "Горение наносит 3 урона в секунду, с резонансом — 4. Сочетается с Рубином.",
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
      : "Поставьте слева или справа от любой руны льда.",
    left
      ? "Копирует «" +
        items[left.id][0] +
        "» с учётом уровня. Связи проверяются у Эха."
      : "Нужна руна в ячейке слева. Иначе Эхо молчит.",
    "Действует на обе соседние ячейки. Перезарядку можно сократить максимум вдвое.",
    "На поясе школ — " +
      new Set(s.slots.filter(Boolean).map((x) => school(x.id))).size +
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
      "Действует на весь пояс. Перезарядку можно сократить максимум вдвое.",
      "Считает все атаки противника, включая поглощённые щитом.",
      "Надёжнее всего срабатывает сразу после атаки врага.",
      "Поджигайте цель, чтобы накапливать яд быстрее.",
      "Чем больше яда, тем крепче щит. Соедините с Зельем яда.",
      "Считает и само Яблоко. Лечение не зависит от числа рун.",
      "Яд не расходуется. Для лечения наберите хотя бы 5 яда.",
      "Только первая и шестая ячейки дают бонус к урону.",
      "Перезарядку любой руны можно сократить максимум вдвое.",
      "Поставьте между двумя разными школами, например льдом и огнём.",
      "Используйте Гримуар, чтобы ускорить мощный третий разряд.",
    ][id - 16]
  );
}
function info(id, l, i) {
  const [name, desc, , cd] = items[id];
  return `<div class="info" style="--c:${colors[school(id)]}">${art(id)}<div><strong>${name} · ${roman[l]}</strong><small>${schools[school(id)]} · каждые ${sec(cd)} с</small></div></div><p>${desc(l)}</p><div class="advice">${advice(id, i)}</div>${alignmentInfo(school(id))}`;
}
function stats() {
  for (const enemy of [false, true]) {
    const hp = enemy ? b.enemy : b.hp,
      max = enemy ? b.max : b.top,
      shield = enemy ? b.armor : b.shield;
    const el = $(enemy ? "#monster .stats" : "#hero .stats");
    if (!el.childElementCount)
      el.innerHTML =
        '<b></b><div class="hp"><i></i><span></span></div><div class="status"></div>';
    el.querySelector("b").textContent = enemy ? foes[b.k] : "Альден";
    el.querySelector("i").style.width = (100 * hp) / max + "%";
    el.querySelector("span").textContent = hp + " / " + max;
    const effects = [];
    if (!enemy) $("#hero").classList.toggle("protected", shield > 0);
    if (shield) effects.push("Щит " + shield);
    if (enemy) {
      if (b.fire) effects.push("Огонь " + Math.ceil(b.fire / 10) + " с");
      if (b.poison) effects.push("Яд " + b.poison);
      const nextDamage =
        b.k === 4 && (b.hits + 1) % 3 === 0
          ? 2 * b.atk
          : b.k === 7 && b.hits % 2 === 1
            ? Math.round(b.atk * 1.4)
            : b.atk;
      effects.push("Удар " + nextDamage + " · " + sec(b.next) + " с");
    }
    el.querySelector(".status").innerHTML = effects
      .map((x) => "<span>" + x + "</span>")
      .join("");
  }
}
function draw() {
  hideTip();
  document.body.classList.remove("combat", "paused");
  save();
  b = setup(s);
  drawChapter();
  $(".route").innerHTML =
    "<span>Раунд " +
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
      (i < s.lives ? "#df6560" : "#51494c") +
      '">' +
      icon("heart") +
      "</span>",
  ).join("");
  $("#sound").innerHTML = icon(sound ? "sound" : "mute");
  $("#menu").innerHTML = icon("menu");
  $("#monster .actor").style =
    "--x:" + (b.k % 3) + ";--y:" + Math.floor((b.k % 6) / 3);
  $("#monster").dataset.k = b.k;
  stats();
  const used = s.slots.filter(Boolean).length;
  $("#title").innerHTML = "Пояс рун <small>" + used + "/6</small>";
  $("#bonus").textContent =
    sel >= 0
      ? "Куда переместить?"
      : s.slots.some((x, i) => x?.id === 12 && icy(s, i))
        ? "Молния усилена"
        : s.slots.some((x, i) => x?.id === 13 && !s.slots[i - 1])
          ? "Эху нужна руна слева"
          : "Руны действуют сами";
  $("#guide").innerHTML =
    sel >= 0
      ? "Выберите ячейку для обмена или нажмите на ту же руну для отмены."
      : !used
        ? "Купите руну в лавке, чтобы начать бой."
        : s.round === 1 && used === 2
          ? "Купите руну в лавке и нажмите «В бой». Все руны работают одновременно."
          : s.round === 1
            ? "Пояс готов. Нажмите «В бой» и следите за таймерами рун."
            : s.round === 2
              ? "Купите копию руны, чтобы усилить её. Уровень можно повысить до III."
              : s.round === 3
                ? "Перетащите руну в другую ячейку или нажмите на неё для продажи."
                : foes[b.k] + " · " + traits[b.k] + ".";
  $(".schools")?.remove();
  showAlignment();
  $("#slots").innerHTML = s.slots
    .map(
      (x, i) =>
        `<button class="slot ${x ? "filled" : ""} ${i === sel ? "selected" : ""}" aria-label="${x ? items[x.id][0] + " " + roman[x.l] : "Свободная ячейка " + (i + 1)}" style="--c:${x ? colors[school(x.id)] : "transparent"}">${x ? art(x.id) + "<em>" + roman[x.l] + '</em><span class="clock">' + sec(items[x.id][3]) + ' с</span><i class="charge"></i>' : "+"}</button>`,
    )
    .join("");
  document.querySelectorAll(".slot").forEach((el, i) => {
    let x = s.slots[i];
    el.onclick = () => slot(i);
    hint(el, () =>
      x
        ? info(x.id, x.l, i) +
          "<footer>" +
          (running
            ? "Срабатываний — " + b.totals[i].casts
            : "Нажмите для перемещения или продажи") +
          "</footer>"
        : "Свободная ячейка. Новые руны попадают сюда автоматически.",
    );
  });
  $("#play").innerHTML = btn("fight", icon("battle") + "В бой", "gold");
  $("#fight").onclick = start;
  $("#shop").innerHTML =
    `<div class="bar"><h2>${icon("shop")}Лавка ${cost(s.gold)}</h2><div class="tools2">${btn("reroll", icon("refresh") + "Обновить " + cost(2))}${btn("lock", icon("lock") + "<span>" + (s.locked ? "Снять бронь" : "Отложить") + "</span>", s.locked ? "selected" : "")}</div></div><div class="cards">${s.shop
      .map((n, i) => {
        if (n === null) return '<div class="sold">✓ Куплено</div>';
        const x = s.slots.find((x) => x?.id === n),
          l = Math.min(3, (x?.l || 0) + 1);
        const [name, desc, price, cd] = items[n];
        const label =
          x?.l === 3
            ? "Максимум"
            : x
              ? "Улучшить до " + roman[l]
              : s.slots.includes(null)
                ? "Купить"
                : "Заменить";
        return `<article style="--c:${colors[school(n)]}"><button class="inspect" aria-label="Подробнее — ${name}">${art(n)}<div><strong>${name}</strong><small>${schools[school(n)]} · ${sec(cd)} с</small></div><span class="desc">${desc(l)}</span></button><button data-buy="${i}" class="purchase ${s.gold < price ? "poor" : ""}">${label} ${cost(price)}</button></article>`;
      })
      .join("")}</div>`;
  document
    .querySelectorAll("article")
    .forEach((a, i) => a.style.setProperty("--delay", i * 45 + "ms"));
  if (undo) {
    $(".tools2").insertAdjacentHTML("afterbegin", btn("undo", "↶"));
    $("#undo").ariaLabel = "Отменить последнее действие";
    $("#undo").onclick = undoTrade;
    hint($("#undo"), "Отменить последнее действие в лавке");
  }
  enableMoves();
  $("#lock").ariaLabel = "Сохранить товары";
  hint(
    $("#lock"),
    s.locked ? "Снять бронь" : "Оставить товары на следующий раунд. Бесплатно.",
  );
  hint($("#reroll"), "Заменить все товары за 2 монеты. Бронь будет снята.");
  hint(
    $("#fight"),
    "Начать автоматический бой. Неизрасходованные монеты сохранятся.",
  );
  document.querySelectorAll(".inspect").forEach((el) => {
    const i = +el.nextElementSibling.dataset.buy,
      id = s.shop[i],
      idx = s.slots.findIndex((x) => x?.id === id),
      x = s.slots[idx];
    const details = () =>
      info(
        id,
        Math.min(3, (x?.l || 0) + 1),
        idx < 0 ? s.slots.indexOf(null) : idx,
      );
    hint(el, details, () => {
      const pos = idx < 0 ? s.slots.indexOf(null) : idx;
      s.slots.forEach((a, j) => {
        if (!a) return;
        const matches = [
          [1],
          [0, 3],
          [0, 1, 3],
          [1],
          [5, 6, 11],
          [4, 6],
          [5, 11],
          [],
          [10],
          [10],
          [8, 9],
          [8, 9, 10],
          [],
          [],
          [],
          [],
        ];
        const linked =
          (matches[id] || []).includes(a.id) ||
          (id >= 16 && school(a.id) === school(id)) ||
          a.id === id ||
          (id === 12 && Math.abs(pos - j) === 1 && school(a.id) === 1) ||
          (id === 13 && pos === j + 1) ||
          (id === 14 && Math.abs(pos - j) === 1);
        if (linked) $("#slots").children[j].classList.add("linked");
      });
    });
    el.onclick = () =>
      modal(x ? "Улучшение" : "Руна из лавки", details(), {
        ["!" + el.nextElementSibling.innerHTML]: () => buy(i),
      });
  });
  $("#lock").onclick = () => {
    s.locked = !s.locked;
    toast(s.locked ? "Лавка сохранена на следующий раунд" : "Бронь снята");
    draw();
  };
  $("#reroll").onclick = () => {
    if (s.gold < 2) return toast("Нужно 2 монеты");
    takeSnapshot();
    s.gold -= 2;
    s.locked = false;
    s.shop = roll(s);
    fx();
    draw();
    $(".cards").classList.add("dealt");
  };
  document
    .querySelectorAll("[data-buy]")
    .forEach((el) => (el.onclick = () => buy(+el.dataset.buy)));
  if (s.stage !== "shop") result();
}
function buy(i) {
  let id = s.shop[i],
    a = items[id],
    same = s.slots.find((x) => x && x.id === id),
    empty = s.slots.indexOf(null);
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
  s.shop[i] = null;
  if (same) same.l++;
  else s.slots[empty] = { id, l: 1 };
  sel = -1;
  fx(850);
  draw();
  if (before[school(id)] === 2 && !same)
    toast("Резонанс · " + schools[school(id)] + " · " + blessings[school(id)]);
  animateBuy(
    source,
    s.slots.findIndex((x) => x?.id === id),
  );
}
function slot(i) {
  const x = s.slots[i];
  if (running) {
    if (x) {
      stopForInfo();
      modal("Руна в бою", info(x.id, x.l, i));
    }
    return;
  }
  if (sel >= 0) {
    [s.slots[i], s.slots[sel]] = [s.slots[sel], s.slots[i]];
    sel = -1;
    draw();
    pulse(i);
    return;
  }
  if (!x) return toast("Выберите руну в лавке");
  const value = salvage(x);
  modal("На поясе", info(x.id, x.l, i), {
    "!Переместить": () => {
      sel = i;
      draw();
    },
    ["Продать " + cost(value)]: () => {
      if (s.slots.filter(Boolean).length === 1)
        return toast("Оставьте хотя бы одну руну на поясе");
      takeSnapshot();
      s.gold += value;
      s.slots[i] = null;
      draw();
    },
  });
}
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
function pulse(i) {
  const el = $("#slots").children[i];
  if (reduce.matches || !el) return;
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
function pop(side, label, color) {
  if (!label) return;
  const el = document.createElement("div");
  el.className = "float";
  el.textContent = label;
  el.style.color = color;
  const parent = $(side);
  el.style.left =
    (parent.querySelectorAll(".float").length % 2 ? 55 : 12) + "%";
  parent.append(el);
  setTimeout(() => el.remove(), 720);
}
function start({ confirmed = false } = {}) {
  if (!s.slots.some(Boolean)) return toast("Сначала купите руну");
  if (
    !s.slots.some((x) => x && ![5, 11, 13, 21, 25].includes(x.id)) &&
    !s.perks.includes(5) &&
    !confirmed
  )
    return modal(
      "Только защита",
      "<p>В этой сборке нет урона. Можно купить боевую руну или попробовать бой как есть.</p>",
      { "Всё равно в бой": () => start({ confirmed: true }) },
    );
  sel = -1;
  draw();
  undo = null;
  window.scrollTo(0, 0);
  running = true;
  paused = false;
  fx(180);
  document.body.classList.add("combat");
  $("#play").innerHTML = btn("pause", "Пауза") + btn("speed", "×" + s.speed);
  $("#pause").onclick = () => {
    paused = !paused;
    $("#pause").textContent = paused ? "Дальше" : "Пауза";
    document.body.classList.toggle("paused", paused);
    if (paused) clearInterval(timer);
    else schedule();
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
  $("#bonus").textContent = "Автоматический бой";
  $("#guide").textContent =
    traits[b.k] + ". Нажмите на руну для паузы и подробностей.";
  setupLedger();
  log("Бой начался. " + foes[b.k] + " · " + traits[b.k] + ".");
  schedule();
}
function log(text) {
  let line = document.createElement("div");
  line.innerHTML = "<small>" + sec(b.turn) + " с</small>" + text;
  $("#log").prepend(line);
  if ($("#log").children.length > 4) $("#log").lastChild.remove();
}
function step() {
  if (!running || paused) return;
  const { fired, hit, ret, guard, heal, burn, poison, absorb, blocked } = tick(
    s,
    b,
  );
  stats();
  $("#turn").textContent =
    "До конца " + Math.ceil((limit - b.turn) / 10) + " с";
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
      "scaleX(" + (1 - remaining / items[x.id][3]) + ")";
  });
  if (fired.length || ret || poison || burn) {
    updateMeters();
    for (const { i } of fired) pulse(i);
    const label = fired.map(({ i }) => items[s.slots[i].id][0]).join(" + ");
    log(
      [
        label,
        hit && "Урон " + hit,
        burn && "Горение " + burn,
        poison && "Яд " + poison,
        blocked && "Блок врага " + blocked,
        heal && "Лечение +" + heal,
        guard && "Щит +" + guard,
        ret && "Удар врага " + ret,
        absorb && "Поглощено " + absorb,
      ]
        .filter(Boolean)
        .join(" · "),
    );
    if (hit) {
      castFX(fired.find((x) => x.id !== 5)?.id ?? 0);
      fx(400);
    }
    if (ret) {
      castFX(-1);
      fx(145);
    }
    if (guard || heal) castFX(guard ? -2 : -3);
    if (guard && !reduce.matches)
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
    if (guard || heal)
      pop(
        "#hero",
        guard ? "+" + guard + " щит" : "+" + heal,
        guard ? "#a8e7ff" : "#aaffae",
      );
  }
  if (!b.hp || !b.enemy) {
    clearInterval(timer);
    hideTip();
    const best = b.totals
      .map((v, i) => ({ ...v, i }))
      .sort((a, b) => b.damage - a.damage)[0];
    s.report = {
      breakdown: b.totals,
      time: b.turn,
      damage: best.damage,
      id: s.slots[best.i]?.id ?? 0,
      dot: b.dot,
      shield: b.totals.reduce((a, x) => a + x.guard, 0),
    };
    running = false;
    let win = !b.enemy;
    if (!win) s.lives--;
    s.stage = !s.lives
      ? "lost"
      : win && s.round === 12
        ? "won"
        : win
          ? "reward"
          : "retry";
    if (win && s.round % 3 === 0 && s.round < 12) s.choices = offers(s);
    if (["won", "lost"].includes(s.stage)) remember();
    if (s.stage === "won") {
      const collection = wonRunes();
      s.slots.forEach((x) => {
        if (x) collection.add(x.id);
      });
      try {
        localStorage.runosvetWins = JSON.stringify([...collection]);
      } catch {}
    }
    save();
    if (reduce.matches) result();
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
    ? '<details class="breakdown"><summary>Вклад каждой руны</summary><table><thead><tr><th>Руна</th><th>Урон</th><th>Щит</th><th>Лечение¹</th></tr></thead><tbody>' +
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
    '<div class="trophy">' +
    art(r.id) +
    '</div><div class="report">' +
    (r.time === limit && s.stage !== "reward" && s.stage !== "won"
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
    "</div>" +
    breakdown
  );
}
function reset() {
  const kits = [
    ["Страж · Огонёк и Эгида", 0, 5],
    ["Пламя · Огонёк и Рубин", 0, 1],
    ["Лес · Зелье яда и Колючка", 9, 10],
    ["Буря · Эгида и Молния", 5, 12],
    ["Эфир · Полярис и Эхо", 15, 13],
  ];
  modal(
    "Выберите пару",
    "<p>Две руны на старте. Остальные появятся в лавке.</p>",
    Object.fromEntries(kits.map(([name, a, c]) => [name, () => newRun(a, c)])),
    false,
  );
}
function newRun(a, c) {
  clearTimeout(timer);
  undo = null;
  s = fresh();
  s.slots[0].id = a;
  s.slots[1].id = c;
  s.shop = roll(s);
  running = false;
  sel = -1;
  draw();
}
function result() {
  let win = s.stage === "reward",
    income = (win ? 6 : 4) + 3 * s.perks.includes(2);
  if (["won", "lost"].includes(s.stage))
    return modal(
      s.stage === "won" ? "Долина спасена" : "Поход окончен",
      report() +
        "<p>Раунд " +
        s.round +
        " из 12. Ваша сборка — " +
        s.slots
          .filter(Boolean)
          .map((x) => items[x.id][0] + " " + x.l)
          .join(", ") +
        ".</p>",
      s.daily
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
    if (id !== undefined) s.perks.push(id);
    delete s.choices;
    delete s.report;
    s.gold += income;
    if (win) s.round++;
    let offers = roll(s);
    const free = offers.filter((n) => !s.shop.includes(n));
    s.shop = s.locked ? s.shop.map((n) => n ?? free.shift()) : offers;
    s.locked = false;
    s.stage = "shop";
    draw();
    window.scrollTo(0, 0);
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
      (s.choices ? "<p>Выберите дар до конца похода.</p>" : ""),
    s.choices
      ? Object.fromEntries(
          s.choices.map((i) => [perks[i].join(" · "), () => next(i)]),
        )
      : { "!В лавку": () => next() },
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
$("#monster").onclick = () => {
  stopForInfo();
  modal("Противник", enemyInfo());
};
hint($("#help"), "Как играть");
hint($("#sound"), () => (sound ? "Выключить эффекты" : "Включить эффекты"));
hint(
  $("#lives"),
  "Проигрыш отнимает одну жизнь. Здоровье восстанавливается перед каждым боем.",
);
hint($("#menu"), "Дары, перенос сохранения и новый поход");
$("#sound").onclick = () => {
  sound = !sound;
  save();
  $("#sound").innerHTML = icon(sound ? "sound" : "mute");
  fx();
};
$("#help").onclick = () => {
  stopForInfo();
  modal(
    "Как играть",
    "<p>Победите в 12 раундах. У вас три жизни. После поражения теряется одна жизнь, а бой можно повторить. Перед боем здоровье восполняется.</p><p><b>1. Соберите пояс.</b> Откройте карточку для деталей или нажмите «Купить». Копия улучшает руну до II или III уровня. Золото сохраняется между боями.</p><p><b>2. Настройте связи.</b> Перетащите руну или нажмите для продажи. Три руны одной школы дают резонанс. Нажмите на цветные метки пояса, чтобы узнать бонусы. Молния рядом с Эгидой бьёт сильнее. Рубину достаточно горящей цели.</p><p><b>3. Нажмите «В бой».</b> Все таймеры идут одновременно. Каждая руна срабатывает автоматически, когда шкала заполнится. Победите за 40 секунд.</p><p>Щит сначала принимает обычный урон. Без резонанса огонь наносит 3 урона в секунду. Яд накапливается до 10 и наносит урон каждую секунду сквозь щит.</p>",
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
      "Резонанс школ": () => $(".schools").click(),
      "Справочник рун": codex,
      "Главное меню": goHome,
      ...(s.daily
        ? {}
        : {
            "Перенести поход": transfer,
            "Начать заново": () =>
              modal(
                "Завершить поход?",
                "<p>Текущая сборка будет потеряна.</p>",
                {
                  "!Начать новый поход": reset,
                },
              ),
          }),
    },
  );
};
for (let i = 0; i < 24; i++) {
  let a = document.createElement("i");
  a.className = "spark";
  a.style =
    "left:" +
    Math.random() * 100 +
    "%;bottom:" +
    Math.random() * 45 +
    "%;animation-delay:-" +
    Math.random() * 5 +
    "s";
  $("#arena").append(a);
}
initRealm();
if ("serviceWorker" in navigator && location.protocol !== "file:")
  navigator.serviceWorker.register("sw.js").catch(() => {});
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
    "Справочник рун",
    "<p>Победы в походе с этой руной отмечены звёздочкой. Собрано " +
      won.size +
      ' из 32 в этом браузере.</p><section id="book">' +
      items
        .map(
          ([name, desc, , cd], id) =>
            '<details style="--c:' +
            colors[school(id)] +
            '"><summary>' +
            art(id) +
            "<span>" +
            name +
            (won.has(id) ? " ★" : "") +
            "</span><small>" +
            sec(cd) +
            " с</small></summary><p>" +
            desc(1) +
            '</p><div class="advice">' +
            advice(
              id,
              s.slots.findIndex((x) => x?.id === id),
            ) +
            "</div></details>",
        )
        .join("") +
      "</section>",
  );
  dialog.scrollTop = 0;
}
function transfer() {
  const code = btoa(JSON.stringify(s));
  modal(
    "Перенос похода",
    '<p>Скопируйте код на другое устройство. Там откройте это же окно, вставьте код и нажмите «Загрузить». Текущий поход на этом устройстве будет заменён.</p><textarea aria-label="Код похода" rows="4"></textarea><p id="notice"></p>',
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
      const valid = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi;
      if (
        !valid(a.round, 1, 12) ||
        !valid(a.lives, 1, 3) ||
        !valid(a.gold, 0, 1000) ||
        a.stage !== "shop" ||
        ![1, 2, 4].includes(a.speed) ||
        !Array.isArray(a.perks) ||
        a.perks.length > 3 ||
        !a.perks.every((n) => valid(n, 0, 5)) ||
        !Array.isArray(a.shop) ||
        a.shop.length !== 4 ||
        !a.shop.every((n) => n === null || valid(n, 0, 31)) ||
        !Array.isArray(a.slots) ||
        a.slots.length !== 6 ||
        !a.slots.some(Boolean) ||
        new Set(a.slots.filter(Boolean).map((x) => x.id)).size !==
          a.slots.filter(Boolean).length ||
        !a.slots.every(
          (x) => x === null || (valid(x.id, 0, 31) && valid(x.l, 1, 3)),
        )
      )
        throw Error();
      dialog.close();
      modal(
        "Загрузить раунд " + a.round + "?",
        "<p>Текущий поход будет заменён.</p>",
        {
          "!Загрузить": () => {
            clearTimeout(timer);
            running = false;
            sel = -1;
            delete a.report;
            delete a.choices;
            undo = null;
            s = {
              round: a.round,
              lives: a.lives,
              gold: a.gold,
              slots: a.slots.map((x) => x && { id: x.id, l: x.l }),
              shop: a.shop,
              locked: !!a.locked,
              stage: "shop",
              speed: a.speed,
              perks: a.perks,
            };
            draw();
          },
        },
      );
    } catch {
      $("#notice").textContent = "Проверьте код похода";
    }
  };
}
