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
    '<i class="item" style="--x:' +
    (n % 4) +
    ";--y:" +
    Math.floor(n / 4) +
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
    localStorage.runosvet = JSON.stringify(s);
    localStorage.effects = +sound;
  } catch {}
}
function fx(freq = 500) {
  if (!sound || !window.AudioContext) return;
  ctx ??= new AudioContext();
  let o = ctx.createOscillator(),
    g = ctx.createGain(),
    t = ctx.currentTime;
  o.frequency.value = freq;
  o.frequency.exponentialRampToValueAtTime(freq * 0.25, t + 0.12);
  g.gain.value = 0.065;
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
  o.connect(g).connect(ctx.destination);
  o.start();
  o.stop(t + 0.15);
}
function toast(msg) {
  $("aside").textContent = msg;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($("aside").textContent = ""), 2000);
}
function btn(id, text, cls = "") {
  return '<button id="' + id + '" class="' + cls + '">' + text + "</button>";
}
function modal(title, body, actions = {}, dismiss = true) {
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
}
function stats() {
  for (let enemy of [false, true]) {
    let hp = enemy ? b.enemy : b.hp,
      max = enemy ? b.max : b.top,
      shield = enemy ? b.armor : b.shield;
    let note =
      (shield ? "Щит " + shield + "  " : "") +
      (enemy
        ? (b.fire ? "🔥 " + b.fire + " " : "") +
          (b.poison ? "Яд " + b.poison + " " : "") +
          "Удар " +
          b.atk +
          " / " +
          b.next
        : "");
    $(enemy ? "#monster .stats" : "#hero .stats").innerHTML =
      (enemy ? foes[b.k] : "Альден") +
      '<div class="hp"><i style="width:' +
      (100 * hp) / max +
      '%"></i><span>' +
      hp +
      " / " +
      max +
      '</span></div><div class="status">' +
      note +
      "</div>";
  }
}
function draw() {
  save();
  b = setup(s);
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
    "--x:" + (b.k % 3) + ";--y:" + Math.floor(b.k / 3);
  $("#monster").dataset.k = b.k;
  stats();
  $("#title").innerHTML = icon("belt") + "Пояс рун";
  $("#bonus").textContent =
    sel >= 0
      ? "Выберите ячейку"
      : "Занято " + s.slots.filter(Boolean).length + " из 6";
  $("#slots").innerHTML = s.slots
    .map(
      (x, i) =>
        '<button class="slot ' +
        (x ? "filled " : "") +
        (i === sel ? "selected" : "") +
        '" style="--c:' +
        (x ? colors[x.id >> 2] : "") +
        '" title="' +
        (x ? items[x.id][0] + " · " + items[x.id][1] : "Пустая ячейка") +
        '">' +
        (x ? art(x.id) + "<em>" + ["", "I", "II", "III"][x.l] + "</em>" : "+") +
        "</button>",
    )
    .join("");
  document
    .querySelectorAll(".slot")
    .forEach((el, i) => (el.onclick = () => slot(i)));
  $("#play").innerHTML = btn("fight", icon("battle") + "В бой", "gold");
  $("#fight").onclick = start;
  $("#shop").innerHTML =
    '<div class="bar"><h2>' +
    icon("shop") +
    "Лавка " +
    cost(s.gold) +
    '</h2><div class="tools2">' +
    btn("reroll", icon("refresh") + "Обновить " + cost(2)) +
    btn("lock", icon("lock"), s.locked ? "selected" : "") +
    '</div></div><div class="cards">' +
    s.shop
      .map((n, i) =>
        n === null
          ? '<div class="sold">Куплено</div>'
          : '<button data-buy="' +
            i +
            '" class="card" style="--c:' +
            colors[n >> 2] +
            '">' +
            art(n) +
            "<div><strong>" +
            items[n][0] +
            "</strong><small>" +
            schools[n >> 2] +
            "</small></div>" +
            cost(items[n][2]) +
            '<span class="desc">' +
            items[n][1] +
            "</span></button>",
      )
      .join("") +
    "</div>";
  $("#lock").title = s.locked
    ? "Снять бронь"
    : "Оставить товары на следующий раунд";
  $("#lock").onclick = () => {
    s.locked = !s.locked;
    toast(s.locked ? "Лавка сохранена на следующий раунд" : "Бронь снята");
    draw();
  };
  $("#reroll").onclick = () => {
    if (s.gold < 2) return toast("Нужно 2 монеты");
    s.gold -= 2;
    s.locked = false;
    s.shop = roll(s);
    fx();
    draw();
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
  if (!same && empty < 0) return toast("Продайте руну, чтобы освободить место");
  if (s.gold < a[2]) return toast("Не хватает монет");
  s.gold -= a[2];
  s.shop[i] = null;
  if (same) same.l++;
  else s.slots[empty] = { id, l: 1 };
  sel = -1;
  fx(850);
  draw();
  toast(a[0] + (same ? " · Уровень " + same.l : " · На поясе"));
}
function slot(i) {
  if (running) return;
  if (sel >= 0) {
    [s.slots[i], s.slots[sel]] = [s.slots[sel], s.slots[i]];
    sel = -1;
    draw();
    return;
  }
  let x = s.slots[i];
  if (!x) return toast("Нажмите на товар в лавке, чтобы купить");
  let a = items[x.id],
    value = Math.floor(a[2] * x.l * 0.6);
  modal(
    a[0] + " · " + x.l + " ур.",
    art(x.id) +
      "<p>" +
      schools[x.id >> 2] +
      " · " +
      a[1] +
      "</p><p>Сила ×" +
      x.l +
      ". Покупка копии повышает уровень до III. Длительность эффектов фиксирована.</p>",
    {
      "!Переместить": () => {
        sel = i;
        draw();
      },
      ["Продать " + cost(value)]: () => {
        s.gold += value;
        s.slots[i] = null;
        draw();
      },
    },
  );
}
function start() {
  if (!s.slots.some(Boolean)) return toast("Сначала купите руну");
  sel = -1;
  draw();
  running = true;
  paused = false;
  fx(180);
  $("#play").innerHTML = btn("pause", "Пауза") + btn("speed", "×" + s.speed);
  $("#pause").onclick = () => {
    paused = !paused;
    $("#pause").textContent = paused ? "Дальше" : "Пауза";
    if (paused) clearTimeout(timer);
    else step();
  };
  $("#speed").onclick = () => {
    s.speed = s.speed === 1 ? 2 : s.speed === 2 ? 4 : 1;
    $("#speed").textContent = "×" + s.speed;
    save();
  };
  $("#shop").innerHTML =
    '<div class="bar"><h2>Ход боя</h2><span id="turn"></span></div><div id="log"></div>';
  timer = setTimeout(step, 300);
}
function animate(side, n, color) {
  let el = document.createElement("div");
  el.className = "float";
  el.textContent = n;
  el.style.color = color;
  $(side).append(el);
  setTimeout(() => el.remove(), 800);
}
function step() {
  if (!running || paused) return;
  let { i, hit, ret, heal, guard } = tick(s, b),
    x = s.slots[i];
  document
    .querySelectorAll(".slot")
    .forEach((el, j) => el.classList.toggle("active", i === j));
  stats();
  $("#turn").textContent = "Такт " + b.turn + " / 60";
  let line = document.createElement("div");
  line.textContent =
    (x ? items[x.id][0] : "Пустая ячейка") +
    (hit ? " · Урон " + hit : "") +
    (guard ? " · Щит +" + guard : "") +
    (heal ? " · Лечение +" + heal : "") +
    (ret ? " · Ответ " + ret : "");
  $("#log").prepend(line);
  if ($("#log").children.length > 4) $("#log").lastChild.remove();
  if (hit) {
    let orb = document.createElement("i"),
      color = x ? colors[x.id >> 2] : "#9dff94";
    orb.className = "shot";
    orb.style.color = color;
    $(".field").append(orb);
    orb.animate(
      [
        { left: "26%", top: "55%" },
        { left: "74%", top: "59%" },
      ],
      { duration: 240 / s.speed, easing: "ease-in" },
    ).onfinish = () => orb.remove();
    animate("#monster", "−" + hit, color);
    fx(350);
  }
  if (ret) {
    animate("#hero", "−" + ret, "#ff8977");
    fx(110);
    $("#hero .actor").animate(
      [{ translate: "-9px", filter: "brightness(2)" }, { translate: "0" }],
      230,
    );
  } else if (guard || heal)
    animate("#hero", "+" + (guard || heal), guard ? "#90dfff" : "#a7ff94");
  if (!b.hp || !b.enemy) {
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
    if (win && s.round % 3 === 0 && s.round < 12)
      s.choices = perks
        .map((_, i) => i)
        .filter((i) => !s.perks.includes(i))
        .sort(() => Math.random() - 0.5)
        .slice(0, 3);
    save();
    result();
  } else timer = setTimeout(step, 700 / s.speed);
}
function reset() {
  clearTimeout(timer);
  s = fresh();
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
      "<p>Раунд " +
        s.round +
        " из 12. Ваша сборка — " +
        s.slots
          .filter(Boolean)
          .map((x) => items[x.id][0] + " " + x.l)
          .join(", ") +
        ".</p>",
      { "!Новый поход": reset },
      false,
    );
  function next(id) {
    if (id !== undefined) s.perks.push(id);
    delete s.choices;
    s.gold += income;
    if (win) s.round++;
    let offers = roll(s);
    s.shop = s.locked ? s.shop.map((n, i) => n ?? offers[i]) : offers;
    s.locked = false;
    s.stage = "shop";
    draw();
  }
  modal(
    win ? "Победа!" : "Потеряна жизнь",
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
$("#monster").onclick = () => {
  stopForInfo();
  modal(
    foes[b.k],
    "<p>" +
      traits[b.k] +
      ". Урон " +
      b.atk +
      " раз в " +
      b.delay +
      " такт(а).</p>",
  );
};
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
    "<p>Победите в 12 раундах. Поражение стоит одной из трёх жизней. Перед боем здоровье восстанавливается.</p><p>Нажмите на товар для покупки. Копии усиливают руну. Нажмите на руну пояса, чтобы продать или переместить её. Замок сохраняет товары на следующий раунд.</p><p>Пояс срабатывает слева направо по одной ячейке за такт, включая пустые. Лимит — 10 кругов. Нажмите на врага, чтобы узнать его способность.</p><p>Горение наносит 3 урона за такт. Яд действует каждый такт сквозь щит и накапливается до 8. Щит поглощает обычный урон.</p>",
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
      "Перенести поход": transfer,
      "Начать заново": () =>
        modal("Завершить поход?", "<p>Текущая сборка будет потеряна.</p>", {
          "!Начать новый поход": reset,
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
draw();
if ("serviceWorker" in navigator && location.protocol !== "file:")
  navigator.serviceWorker.register("sw.js").catch(() => {});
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
        !a.shop.every((n) => n === null || valid(n, 0, 15)) ||
        !Array.isArray(a.slots) ||
        a.slots.length !== 6 ||
        !a.slots.every(
          (x) => x === null || (valid(x.id, 0, 15) && valid(x.l, 1, 3)),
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
            s = a;
            draw();
          },
        },
      );
    } catch {
      $("#notice").textContent = "Проверьте код похода";
    }
  };
}
