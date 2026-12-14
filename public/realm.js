const chapters = ["Золотая долина", "Лунный предел", "Трон пепла"];
const chapterNo = (r) => Math.floor((r - 1) / 4);
const emblem = `<svg viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true">
<circle cx="60" cy="60" r="38"/><circle cx="60" cy="60" r="42" stroke-dasharray="1 4"/>
<path d="M60 2L69 48 109 60 69 70 60 118 51 70 11 60 51 48Z" fill="#1b2122"/>
<path d="M60 4V60H11L51 48ZM60 116V60H109L69 70Z" fill="currentColor"/>
<path d="M60 31L76 60 60 89 44 60Z" fill="#0e1a20"/><path d="M60 42L68 60 60 78 52 60Z" fill="currentColor"/>
<path d="M48 35L27 27 35 48M72 35L93 27 85 48M48 85L27 93 35 72M72 85L93 93 85 72"/>
</svg>`;
const dayId = () => new Date().toISOString().slice(0, 10);
let undo = null;
function storage(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}
function dailyState() {
  const date = dayId();
  const prev = storage("rvDay", null);
  if (prev?.daily === date) return migrate(prev);
  const game = fresh();
  game.daily = date;
  game.hero = Number(date.replaceAll("-", "")) % 3;
  game.seed = Number(date.replaceAll("-", ""));
  const pair = [
    [0, 1],
    [9, 10],
    [5, 12],
    [15, 13],
    [23, 20],
    [17, 24],
    [0, 5],
  ][game.seed % 7];
  game.slots[0].id = pair[0];
  game.slots[1].id = pair[1];
  game.slots[4] = null;
  game.shop = roll(game);
  return game;
}
function remember() {
  const ledger = storage("rvHistory", []);
  ledger.unshift({
    day: s.daily || dayId(),
    daily: !!s.daily,
    won: s.stage === "won",
    round: s.round,
    lives: s.lives,
    slots: s.slots.concat(
      s.relics || [],
      s.unique != null ? [{ id: s.unique, l: 1 }] : [],
    ),
  });
  try {
    localStorage.rvHistory = JSON.stringify(ledger.slice(0, 40));
  } catch {}
}
function historyModal() {
  const records = storage("rvHistory", []);
  modal(
    "Летопись",
    records.length
      ? "<p>Последние походы · Побед " +
          records.filter((r) => r.won).length +
          " из " +
          records.length +
          "</p>" +
          records
            .map(
              (r) =>
                `<div class="record"><b>${r.won ? "Победа" : "Раунд " + r.round}</b><small>${r.daily ? "Испытание · " : ""}${r.day}</small><div>${r.slots
                  .filter(Boolean)
                  .map((x) => art(x.id) + "<sup>" + roman[x.l] + "</sup>")
                  .join("")}</div></div>`,
            )
            .join("")
      : "<p>Завершите поход, чтобы сохранить здесь сборку и результат. Летопись хранится на этом устройстве.</p>",
  );
}
function goHome() {
  hideTip();
  if (running) {
    stopForInfo();
    return modal(
      "Вернуться в меню?",
      "<p>При возвращении бой начнётся заново. Пояс и покупки сохранятся.</p>",
      {
        "!В меню": () => {
          running = false;
          goHome();
        },
      },
    );
  }
  if (s.stage !== "shop") return;
  try {
    sessionStorage.removeItem("mode");
  } catch {}
  save();
  const normal = storage("runosvet", fresh());
  $("#enter").textContent = !normal.unclaimed
    ? "Продолжить · " + normal.round + "/12"
    : "Начать поход";
  $(".togglesound").innerHTML = icon(sound ? "sound" : "mute");
  $("#game").hidden = true;
  $("#home").hidden = false;
  window.scrollTo(0, 0);
  homeParticles();
}
function playMode(game) {
  fightLog = [];
  $("#home").hidden = true;
  $("#game").hidden = false;
  sel = -1;
  undo = null;
  s = migrate(game);
  try {
    sessionStorage.mode = s.daily ? "daily" : "story";
  } catch {}
  fx(180);
  draw();
}
function initRealm() {
  document.querySelectorAll(".sigil").forEach((el) => (el.innerHTML = emblem));
  $(".logo").onclick = goHome;
  $(".togglesound").onclick = () => {
    $("#sound").click();
    $(".togglesound").innerHTML = $("#sound").innerHTML;
  };
  $("#enter").onclick = () => {
    const game = storage("runosvet", fresh());
    if (game.unclaimed) reset(true);
    else playMode(game);
  };
  $("#daily").onclick = () => {
    const game = dailyState();
    const done = ["won", "lost"].includes(game.stage);
    modal(
      "Испытание дня",
      "<p>" +
        game.daily +
        ' · UTC</p><p>У всех одна стартовая пара. Меняйте сборку между боями и попробуйте пройти 12 раундов за один поход. Сохранение обычного похода останется на месте.</p><div class="pair">' +
        game.slots
          .filter(Boolean)
          .map((x) => art(x.id))
          .join("") +
        "</div>" +
        (done
          ? "<p>" +
            (game.stage === "won"
              ? "Победа!"
              : "Поход завершён на раунде " + game.round + ".") +
            " Новое испытание в полночь UTC.</p>"
          : ""),
      done
        ? {}
        : {
            ["!" + (game.round > 1 ? "Продолжить" : "Принять вызов")]: () =>
              playMode(game),
          },
    );
  };
  $("#archive").onclick = codex;
  $("#history").onclick = historyModal;
  $(".route").onclick = () => {
    stopForInfo();
    modal(
      "Путь к короне",
      chapters
        .map(
          (name, i) =>
            `<div class="map act${i} ${i === chapterNo(s.round) ? "current" : ""}"><small>Глава ${roman[i + 1]} · ${4 * i + 1}–${4 * i + 4}</small><h2>${name}</h2><span>Страж · ${foes[setup({ ...s, round: 4 * i + 4 }).k]}</span></div>`,
        )
        .join("") +
        "<p>Дары после 3, 6 и 9 раундов. Поражение отнимает одну жизнь.</p>",
    );
  };
  let mode;
  try {
    mode = sessionStorage.mode;
  } catch {}
  if (mode === "daily") s = dailyState();
  if (!mode && s.stage === "shop") goHome();
  else playMode(s);
}
function drawChapter() {
  const act = chapterNo(s.round);
  $("#arena").className = "act" + act;
  $("#chapter").innerHTML =
    "<small>" +
    (s.daily ? "Испытание дня" : "Глава " + roman[act + 1]) +
    "</small><strong>" +
    chapters[act] +
    "</strong>";
  pose(true);
}
function homeParticles() {
  if (subtle()) return;
  const c = $("#embers"),
    g = c.getContext("2d");
  const particles = Array.from({ length: 110 }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: 0.4 + Math.random() * 1.7,
    v: 0.1 + Math.random() * 0.6,
  }));
  function paint(t) {
    if ($("#home").hidden) return;
    if (c.width !== c.clientWidth || c.height !== c.clientHeight) {
      c.width = c.clientWidth;
      c.height = c.clientHeight;
    }
    g.clearRect(0, 0, c.width, c.height);
    g.globalCompositeOperation = "lighter";
    for (const p of particles) {
      const x = p.x * c.width + Math.sin(t / 1300 + p.r * 7) * 34,
        y = ((1 + p.y - (((t * p.v) / 13000) % 1)) % 1) * c.height;
      g.globalAlpha = Math.max(0, Math.sin(t / 680 + p.x * 28)) * 0.85;
      g.shadowBlur = 6;
      g.shadowColor = "#ff6700";
      g.fillStyle = "#ffbd5b";
      g.fillRect(x, y, p.r, p.r * 1.55);
    }
    requestAnimationFrame(paint);
  }
  requestAnimationFrame(paint);
}
function enableMoves() {
  const slots = [...document.querySelectorAll(".slot")];
  slots.forEach((el, i) => {
    if (!s.slots[i]) return;
    el.onpointerdown = (e) => {
      if (running || e.button !== 0) return;
      let ghost, target;
      el.setPointerCapture(e.pointerId);
      el.onpointermove = (m) => {
        if (
          !ghost &&
          Math.hypot(m.clientX - e.clientX, m.clientY - e.clientY) < 9
        )
          return;
        if (!ghost) {
          hideTip();
          ghost = el.cloneNode(true);
          ghost.classList.add("ghost");
          document.body.append(ghost);
        }
        ghost.style.left = m.clientX + "px";
        ghost.style.top = m.clientY + "px";
        target?.classList.remove("linked");
        target = document
          .elementFromPoint(m.clientX, m.clientY)
          ?.closest("#slots .slot");
        target?.classList.add("linked");
      };
      el.onpointerup = el.onpointercancel = (ev) => {
        el.onpointermove = null;
        if (!ghost) return;
        ghost.remove();
        target?.classList.remove("linked");
        const j = slots.indexOf(target);
        if (j >= 0 && ev.type === "pointerup" && j !== i) {
          sel = i;
          slot(j);
        } else draw();
      };
    };
  });
}
function takeSnapshot() {
  undo = [...(undo || []).slice(-11), JSON.stringify(s)];
}
function undoTrade() {
  if (!undo || running) return;
  s = JSON.parse(undo.pop());
  if (!undo.length) undo = null;
  sel = -1;
  draw();
}
// The combat clock is deterministic. Visuals interpolate independently between ticks.
const effects = [];
let animating = false;
function castFX(id, lane = 0) {
  spellSound(id);
  if (subtle()) return;
  const reverse = id === -1;
  effects.push({
    id,
    at: sceneNow(),
    lane,
    speed: Math.sqrt(s.speed),
    color: reverse
      ? "#ff5e28"
      : id === -2
        ? "#69dbff"
        : id === -3
          ? "#80ff91"
          : hue(id),
    angle: Math.random() * 6.28,
  });
  if (!animating) {
    animating = true;
    requestAnimationFrame(renderFX);
  }
}
function renderFX() {
  if (stillAt) {
    animating = false;
    return;
  }
  const time = sceneNow();
  const canvas = $("#magic"),
    ctx = canvas.getContext("2d");
  const w = canvas.clientWidth,
    h = canvas.clientHeight,
    d = Math.min(devicePixelRatio, 2);
  if (
    canvas.width !== Math.round(w * d) ||
    canvas.height !== Math.round(h * d)
  ) {
    canvas.width = w * d;
    canvas.height = h * d;
  }
  ctx.setTransform(d, 0, 0, d, 0, 0);
  ctx.clearRect(0, 0, w, h);
  ctx.globalCompositeOperation = "lighter";
  const pi = Math.PI * 2;
  for (let idx = effects.length - 1; idx >= 0; idx--) {
    const e = effects[idx],
      t = Math.max(0, ((time - e.at) * e.speed) / 740);
    if (t >= 1 || !w) {
      effects.splice(idx, 1);
      continue;
    }
    const rev = e.id === -1,
      lightning = [12, 31].includes(e.id);
    const target = rev ? $("#hero .actor") : $("#monster .actor");
    const shift = ((parseFloat(target.style.left) || 50) - 50) * 0.0028;
    const end = (rev ? 0.22 : 0.78) + shift,
      start = rev ? 0.72 : Math.min(0.48, 0.22 + (0.23 * h) / w);
    const p = Math.min(1, t / (lightning ? 0.14 : 0.4));
    const curve = 0.12 + e.lane * 0.12;
    const x = w * (start + (end - start) * p),
      y = h * (0.56 - curve * Math.sin(p * Math.PI));
    ctx.save();
    ctx.lineCap = "round";
    function glow(x, y, r, alpha) {
      const gradient = ctx.createRadialGradient(x, y, 0, x, y, r);
      gradient.addColorStop(0, "#ffffff");
      gradient.addColorStop(0.18, e.color);
      gradient.addColorStop(1, e.color + "00");
      ctx.globalAlpha = alpha;
      ctx.fillStyle = gradient;
      ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    if (e.id === -3) {
      for (let j = 0; j < 13; j++) {
        const a = e.angle + j * 2.4 + t;
        glow(
          w * 0.22 + Math.cos(a) * h * 0.16,
          h * (0.83 - 0.5 * t - 0.05 * Math.sin(a)),
          6 + (j % 5),
          Math.sin(Math.PI * t) * 0.74,
        );
      }
      ctx.restore();
      continue;
    }
    if (e.id < -1) {
      ctx.translate(0.22 * w, 0.57 * h);
      ctx.strokeStyle = e.color;
      ctx.globalAlpha = Math.sin(t * Math.PI);
      ctx.lineWidth = 2;
      ctx.shadowBlur = 10;
      ctx.shadowColor = e.color;
      const r = h * (0.18 + t * 0.085);
      for (let m = 0; m < 3; m++) {
        ctx.rotate((m % 2 ? -1 : 1) * t * 3);
        ctx.beginPath();
        ctx.ellipse(0, 0, r * (1 - m * 0.08), r, 0, 0, pi);
        ctx.stroke();
        for (let j = 0; j < 12; j++) {
          ctx.rotate(pi / 12);
          ctx.fillStyle = e.color;
          ctx.fillRect(r - 6, -1, 5, 2);
        }
      }
      ctx.restore();
      continue;
    }
    if (
      (rev && [1, 2, 4, 6, 9].includes(b.k)) ||
      (weapon(e.id) && !ranged(e.id))
    ) {
      fragments(ctx, w * end, h * 0.56, h, t, e.color, -1, e.angle);
      blade(ctx, w, h, t, rev, e.color, end);
      ctx.restore();
      continue;
    }
    if (lightning && t < 0.6) {
      ctx.strokeStyle = e.color;
      ctx.shadowColor = e.color;
      ctx.shadowBlur = 14;
      for (let k = 0; k < 3; k++) {
        ctx.globalAlpha = (1 - t / 0.6) * (1 - k * 0.28);
        ctx.lineWidth = k === 0 ? 3 : 1;
        ctx.beginPath();
        ctx.moveTo(w * start, h * 0.54);
        for (let j = 1; j <= 28; j++)
          ctx.lineTo(
            w * (start + ((end - start) * j) / 28),
            h * 0.55 +
              (j === 28
                ? 0
                : Math.sin(e.angle + j * 83 + k * 3 + Math.floor(t * 18)) *
                  h *
                  0.045),
          );
        ctx.stroke();
      }
    } else if (p < 1 && ranged(e.id)) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(
        Math.atan2(
          -0.12 * Math.PI * h * Math.cos(Math.PI * p),
          w * (end - start),
        ),
      );
      const shaft = Math.min(70, w * 0.094);
      const tail = ctx.createLinearGradient(-shaft * 2, 0, 0, 0);
      tail.addColorStop(0, e.color + "00");
      tail.addColorStop(1, e.color);
      ctx.fillStyle = tail;
      ctx.shadowBlur = 9;
      ctx.shadowColor = e.color;
      ctx.fillRect(-shaft * 2, -1.6, shaft * 2, 3.2);
      ctx.fillStyle = "#ffffe3";
      ctx.fillRect(-shaft, -1, shaft, 2);
      ctx.beginPath();
      ctx.moveTo(8, 0);
      ctx.lineTo(-6, 4);
      ctx.lineTo(-6, -4);
      ctx.fill();
      ctx.restore();
    } else if (p < 1) {
      for (let j = 20; j >= 0; j--) {
        const f = Math.max(0, p - j * 0.013);
        glow(
          w * (start + (end - start) * f),
          h * (0.56 - curve * Math.sin(f * Math.PI)) +
            Math.sin(j * 4 + t * 10) * j * 0.35,
          3 + (20 - j) * 0.62,
          0.75,
        );
      }
      glow(x, y, 27, 0.63);
    }
    if (p === 1) {
      const a = (t - (lightning ? 0.14 : 0.4)) / (lightning ? 0.86 : 0.6);
      if (!e.hit) {
        e.hit = true;
        $(rev ? "#hero .actor" : "#monster .actor").animate(
          [{ filter: "brightness(2.2)" }, { filter: "brightness(1)" }],
          180,
        );
      }
      glow(x, y, Math.max(1, h * 0.28 * (1 - a)), Math.max(0, 0.95 - a));
      fragments(ctx, x, y, h, a, e.color, school(e.id), e.angle);
      ctx.translate(x, y);
      ctx.rotate(e.angle);
      ctx.strokeStyle = e.color;
      ctx.lineWidth = 1.5;
      for (let j = 0; j < 16; j++) {
        ctx.rotate(pi / 16);
        const r = (1 - (1 - a) ** 3) * (18 + (j % 7) * 12);
        ctx.globalAlpha = Math.max(0, 1 - a);
        ctx.beginPath();
        ctx.moveTo(r, 0);
        ctx.lineTo(r + 11 * (1 - a), 0);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  if (effects.length) requestAnimationFrame(renderFX);
  else animating = false;
}
function salvage(x) {
  return Math.floor(items[x.id][2] * x.l * 0.6);
}
function replaceOffer(i) {
  const id = s.shop[i],
    price = items[id][2];
  modal(
    id >= 64 ? "Заменить артефакт" : "Обменять предмет",
    info(id, 1, -1) +
      "<p>Выберите, что продать. Справа показан остаток золота после обмена.</p>",
  );
  const row = id >= 64 ? s.relics : s.slots;
  row.forEach((x, j) => {
    const left = s.gold + salvage(x) - price;
    const el = document.createElement("button");
    el.className = "exchange";
    el.innerHTML = art(x.id) + items[x.id][0] + " " + roman[x.l] + cost(left);
    el.disabled = left < 0;
    el.onclick = () => {
      dialog.close();
      takeSnapshot();
      s.gold = left;
      s.shop[i] = null;
      row[j] = { id, l: 1 };
      sel = -1;
      draw();
      fx(850);
      if (id < 64) pulse(j);
    };
    dialog.append(el);
  });
}
function animateBuy(source, i, relic = false, upgrade = false) {
  if (subtle()) return;
  const target = $(relic ? "#artifacts" : "#slots").children[i],
    rect = target.getBoundingClientRect();
  const ghost = target.querySelector(".item").cloneNode();
  ghost.classList.add("transfer");
  document.body.append(ghost);
  const x = source.x + source.width / 2,
    y = source.y + source.height / 2,
    end = rect.x + rect.width / 2,
    ey = rect.y + rect.height / 2;
  ghost.animate(
    [
      { left: x + "px", top: y + "px", scale: 1.05 },
      {
        left: (x + end) / 2 + "px",
        top: ey - 42 + "px",
        scale: 1.4,
        offset: 0.63,
      },
      { left: end + "px", top: ey + "px", scale: 0.85 },
    ],
    { duration: 410, easing: "ease-out" },
  ).onfinish = () => {
    ghost.remove();
    if (!target.isConnected) return;
    revealItem(target, upgrade);
    if (!relic) pulse(i);
  };
}
function combatTotals() {
  return s.slots
    .map((x, i) =>
      x
        ? '<div class="meter" style="--c:' +
          hue(x.id) +
          '">' +
          art(x.id) +
          "<div>" +
          items[x.id][0] +
          '<small id="count' +
          i +
          '"></small><i id="meter' +
          i +
          '"></i></div></div>'
        : "",
    )
    .join("");
}
function updateMeters() {
  const total = b.totals.reduce((n, t) => n + t.damage, b.dot);
  $("#outputTotal").textContent = total;
  $("#guardTotal").textContent = b.totals.reduce((n, t) => n + t.guard, 0);
  $("#effectTotal").textContent = b.dot;

  const high = Math.max(1, ...b.totals.map((t) => t.damage + t.guard + t.heal));
  b.totals.forEach((t, i) => {
    if (!s.slots[i]) return;
    $("#count" + i).textContent =
      [
        t.damage && t.damage + " урона",
        t.guard && t.guard + " щита",
        t.heal && t.heal + " леч.",
      ]
        .filter(Boolean)
        .join(" · ") || t.casts + " сраб.";
    const meter = $("#meter" + i),
      sum = Math.max(1, t.damage + t.guard + t.heal);
    const orange = (100 * t.damage) / sum,
      blue = (100 * (t.damage + t.guard)) / sum;
    meter.style.background =
      "linear-gradient(90deg,#f5ab69 " +
      orange +
      "%,#7fcdf4 " +
      orange +
      "% " +
      blue +
      "%,#91dead " +
      blue +
      "%)";
    $("#meter" + i).style.width =
      ((t.damage + t.guard + t.heal) / high) * 100 + "%";
  });
}
function setupLedger() {
  $("#shop").innerHTML =
    '<div class="bar"><h2>Ход боя</h2><span id="turn">До конца ' +
    b.deadline / 10 +
    ' с</span></div><div class="combatReadout"><span>Урон<b id="outputTotal">0</b></span><span>Из него яд и огонь<b id="effectTotal">0</b></span><span>Щит<b id="guardTotal">0</b></span></div><section class="ledger"><div id="meters">' +
    combatTotals() +
    '</div><div><button id="openLog">Журнал боя <span>↗</span></button><div id="log"></div></div></section>';
  $("#openLog").onclick = reviewFight;
  updateMeters();
}
function alignmentInfo(k) {
  const count = affinity(s)[k];
  return (
    '<div class="alignInfo" style="--c:' +
    colors[k] +
    '"><strong>' +
    schools[k] +
    " · " +
    (count >= 3 ? "Резонанс активен" : count + " из 3") +
    "</strong><p>" +
    blessings[k] +
    "</p></div>"
  );
}
function showAlignment() {
  const counts = affinity(s);
  const strip = document.createElement("button");
  strip.className = "schools";
  strip.ariaLabel = "Резонанс школ";
  strip.innerHTML = counts
    .map(
      (n, i) =>
        '<span style="--c:' +
        colors[i] +
        '" class="' +
        (n >= 3 ? "attuned" : "") +
        '"><i></i>' +
        n +
        "</span>",
    )
    .join("");
  $("#resonance").append(strip);
  const details = () =>
    "<p>Три руны одной школы в сетке открывают её бонус сразу. Уровень руны не важен.</p>" +
    counts.map((_, k) => alignmentInfo(k)).join("");
  hint(strip, details);
  strip.onclick = () => {
    stopForInfo();
    modal("Резонанс школ", details());
  };
}
