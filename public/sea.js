// Independent voyage. Only model fields are saved. The animation is a view of
// a deterministic fight and can be interrupted without settling its rewards.
const seaNames = [
  "Разбитый маяк",
  "Солёные склады",
  "Затопленный рынок",
  "Старый порт",
];
const seaStore = () => storage("rvSea", null);
const seaOpen = () =>
  !!(
    skyBook().heroes.some(Boolean) ||
    skyBook().mira.some(Boolean) ||
    seaStore() ||
    storage("rvHistory", []).some((r) => r.round > 4)
  );
const seaHooks = {};
profileKeys.push("rvSea");
profileChecks.push((d, check) => {
  if (d.rvSea) {
    check(d.rvSea.chapter == null && !d.rvSea.practice);
    validateSea(d.rvSea, check);
  }
});
function validateSea(a, check) {
  check(
    a.version === 1 &&
      inRange(a.rev, 0, 1e9) &&
      !a.practice &&
      (a.tide == null || inRange(a.tide, 0, 2)) &&
      (a.lens == null || inRange(a.lens, 0, 7)) &&
      inRange(a.seed, 0, 4294967295) &&
      inRange(a.step, 0, 3) &&
      inRange(a.route, 0, 2) &&
      inRange(a.hero, 0, seaHeroes().length - 1) &&
      inRange(a.coins, 0, 100) &&
      Array.isArray(a.slots) &&
      a.slots.length === 8 &&
      a.slots.every(
        (x) => !x || (inRange(x.id, 0, 63) && inRange(x.l, 1, 3)),
      ) &&
      a.slots.some(Boolean) &&
      inRange(a.wins, 0, 4) &&
      ["camp", "fork", "won", "lost"].includes(a.mode) &&
      Array.isArray(a.used) &&
      a.used.every((i) => inRange(i, 0, 7)),
  );
  seaHooks.check?.(a, check);
}
function seaHeroes() {
  return seaHooks.heroes?.() || heroes.slice(0, 3);
}
function seaRng(a, stream) {
  let t = (a.seed ^ Math.imul(stream + 3, 2654435761)) >>> 0;
  return (n) =>
    Math.floor(
      ((t = (Math.imul(t, 1664525) + 1013904223) >>> 0) / 4294967296) * n,
    );
}
function seaNew(hero, seed = crypto.getRandomValues(new Uint32Array(1))[0]) {
  const slots = Array(8).fill(null);
  seaHeroes()[hero].kit.forEach(
    (id, i) => (slots[[0, 1, 4][i]] = { id, l: 2 }),
  );
  const a = {
    version: 1,
    pilot: pilotIds[hero],
    hero,
    seed,
    slots,
    step: 0,
    mode: "camp",
    route: 0,
    coins: 2,
    used: [],
    wins: 0,
    rev: 0,
  };
  seaHooks.begin?.(a);
  return a;
}
function seaShop(a) {
  const rng = seaRng(a, 10 + a.step),
    pool = [
      0, 4, 5, 6, 9, 12, 17, 24, 35, 37, 46, 54, 56, 50, 1, 3, 14, 19, 22, 15,
    ];
  const list =
    a.chapter == null
      ? [5, 0, 9, 6]
      : Array.from(
          [
            [
              [5, 0, 12],
              [9, 6, 39],
              [17, 14, 54],
              [6, 1, 52],
            ],
            [
              [5, 1, 4],
              [19, 14, 35],
              [52, 37, 9],
              [0, 3, 54],
            ],
            [
              [6, 0, 12],
              [5, 17, 4],
              [19, 14, 9],
              [1, 6, 54],
            ],
          ][a.chapter][a.step],
        );
  while (list.length < 8) {
    const id = pool.splice(rng(pool.length), 1)[0];
    if (!list.includes(id)) list.push(id);
  }
  return list;
}
function seaGame(a) {
  const game = {
    ...fresh(),
    hero: Math.min(2, a.hero),
    round: [2, 4, 6, 8][a.step],
    slots: structuredClone(a.slots),
    sea: structuredClone(a),
    perks: [3],
  };
  seaHooks.game?.(a, game);
  return game;
}
function seaSetup(g, b) {
  const a = g.sea;
  b.max = b.enemy = [220, 410, 700, 1060][a.step];
  b.atk = [17, 27, 36, 44][a.step];
  b.k = [1, a.route === 1 ? 9 : 2, 3, 1][a.step];
  b.armor = 0;
  b.sea = { next: a.step === 3 && a.route === 1 ? 1 : Infinity };
  seaHooks.setup?.(g, b);
}
function seaPulse(g, b, hit, notes) {
  const v = b.sea,
    t = b.turn;
  if (t === v.next) {
    v.next += 68;
    v.due = t + 34;
    v.waves = 0;
    v.target = b.ready.indexOf(Math.min(...b.ready));
    b.armor += 38;
    notes.push("Колокол · цель №" + (v.target + 1));
  }
  if (v.due) {
    if (hit > 0 && ++v.waves % 3 === 0) v.due -= 5;
    if (!b.armor && v.waves === 1) {
      v.due = 0;
      notes.push("Канат сорван");
    } else if (t >= v.due) {
      b.ready[v.target] += 12;
      v.due = 0;
      notes.push("Звон · задержка №" + (v.target + 1) + " на 1,2 с");
    }
  }
  seaHooks.tick?.(g, b, hit, notes);
}
function seaChoose(a, route) {
  if (a.mode !== "fork" || ![1, 2].includes(route)) return;
  a.mode = "camp";
  a.route = route;
  a.cargo = route === 1;
  if (route === 2) a.coins = Math.max(0, a.coins - 1);
}
function seaBuy(a, i) {
  if (a.mode !== "camp" || !a.coins || a.used.includes(i)) return;
  const id = seaShop(a)[i],
    x = a.slots.find((x) => x?.id === id);
  if (x?.l === 3 || (!x && !a.slots.includes(null))) return;
  if (x) x.l++;
  else a.slots[a.slots.indexOf(null)] = { id, l: 2 };
  a.coins--;
  a.used.push(i);
}
function seaSettle(a, r) {
  if (a.mode !== "camp") return;
  a.last = { time: r.state.turn, hp: r.state.hp, enemy: r.state.enemy };
  if (!r.win) a.mode = "lost";
  else {
    a.wins++;
    if (a.step === 3) a.mode = "won";
    else {
      a.step++;
      a.mode = a.step === 1 ? "fork" : "camp";
      a.used = [];
      a.coins += a.step === 1 ? 2 : 1;
    }
  }
  seaHooks.finish?.(a, r);
}
function seaSave(a) {
  if (a.chapter != null) return sagaSave(a);
  if (a.practice) return true;
  const old = seaStore();
  if (old && old.seed === a.seed && old.rev !== a.rev) {
    toast("Карта уже обновлена. Откройте порт снова.");
    return false;
  }
  a.rev++;
  try {
    localStorage.rvSea = JSON.stringify(a);
    cloudQueue();
    return true;
  } catch {
    a.rev--;
    toast("Не удалось записать путь");
    return false;
  }
}
function seaLocation(a) {
  return (
    seaHooks.place?.(a) ||
    (a.step === 1 && a.route === 2 ? "Канатный мост" : seaNames[a.step])
  );
}
function seaScape(a) {
  return (
    '<div class="seascape act' +
    (a?.chapter || 0) +
    " c" +
    (a?.step || 0) +
    '"><i></i><div class="wave"></div><div class="skiff"><svg viewBox="0 0 88 70"><path d="M39 58V2M42 8l21 3-21 5" stroke="#553b2d" fill="#af5034" stroke-width="2"/><path d="M37 9L8 48Q24 43 37 50ZM43 17Q63 26 68 47L43 48Z" fill="#edd3a0" stroke="#8b6d46"/><path d="M2 52Q41 61 86 49L67 66H21Z" fill="#251d1c" stroke="#a2754b"/><path d="M21 59L67 58" stroke-dasharray="3 4" stroke="#ffd386"/></svg></div><strong>' +
    (a ? seaLocation(a) : "Море колоколов") +
    "</strong>" +
    (a
      ? "<small>" +
        seaHeroes()[a.hero].name +
        " · " +
        (a.step + 1) +
        " / 4 · " +
        a.coins +
        " мон.</small>"
      : "") +
    (seaHooks.scene?.(a) || "") +
    "</div>"
  );
}
function seaHub() {
  const a = seaStore();
  modal(
    "Море колоколов",
    '<section class="lab voyage">' +
      seaScape(a) +
      (a
        ? "<p>" +
          (a.mode === "won"
            ? "Гавань спасена"
            : a.mode === "lost"
              ? "Корабль вернулся в тумане"
              : "Ваш корабль ждёт") +
          "</p>" +
          btn(
            "resumeSea",
            ["won", "lost"].includes(a.mode) ? "Открыть итог" : "Продолжить",
            "gold",
          )
        : "") +
      (seaHooks.hub?.(a) || "") +
      (seaOpen()
        ? "<details " +
          (!a || ["won", "lost"].includes(a.mode) ? "open" : "") +
          "><summary>Новая экспедиция</summary><p>Четыре боя. Выбор дороги изменит капитана в порту. Экспедиция хранится отдельно от похода." +
          (a ? " Заменит текущую морскую карту." : "") +
          '</p><div class="duo">' +
          seaHeroes()
            .map(
              (h, i) =>
                '<button data-sail="' +
                i +
                '">' +
                art(h.kit[0]) +
                h.name +
                "</button>",
            )
            .join("") +
          "</div></details>"
        : "<p>Победите Златокрыла в четвёртом раунде, чтобы выйти в море.</p>") +
      "</section>",
  );
  if (a) $("#resumeSea").onclick = () => seaCamp(a);
  dialog.querySelectorAll("[data-sail]").forEach(
    (el) =>
      (el.onclick = () => {
        const start = () => {
          const a = seaNew(+el.dataset.sail);
          if (seaSave(a)) seaCamp(a);
        };
        if (a && !["won", "lost"].includes(a.mode))
          modal("Сменить корабль?", "Текущая экспедиция будет заменена.", {
            Отмена: seaHub,
            Начать: start,
          });
        else start();
      }),
  );
  seaHooks.wireHub?.(a);
}
function seaCamp(a, sel = -1, r = null) {
  const ended = ["lost", "won"].includes(a.mode);
  const game = seaGame(a),
    pick = a.slots[sel],
    info = (x) =>
      items[x.id][0] + " " + roman[x.l] + " · " + items[x.id][1](x.l);
  const map =
    '<div class="seaMap">' +
    [0, 1, 2, 3]
      .map(
        (i) =>
          '<span class="' +
          (a.step === i ? "here" : "") +
          '">' +
          (a.wins > i ? "✓ " : i + 1 + " ") +
          seaLocation({ ...a, step: i }) +
          "</span>",
      )
      .join("") +
    "</div>";
  const last = r
    ? trialSummary(r, "Итог боя") + trialJournal(r)
    : a.last
      ? "<small>Последний бой · " +
        sec(a.last.time) +
        " с · осталось " +
        a.last.hp +
        " здоровья · враг " +
        a.last.enemy +
        "</small>"
      : "";
  modal(
    a.chapter != null ? sagaTitle(a) : "Карта плавания",
    '<section class="lab voyage">' +
      seaScape(a) +
      map +
      last +
      (seaHooks.panel?.(a, sel) || "") +
      (ended
        ? "<h3>" +
          (a.mode === "won"
            ? a.cathedral
              ? "Собор затих"
              : "Порт свободен"
            : "Путь прерван") +
          "</h3><p>Побед · " +
          a.wins +
          " / 4</p>" +
          btn(
            "returnSea",
            a.chapter != null ? "Хроника" : "К причалу",
            a.chapter != null ? "" : "gold",
          )
        : a.mode === "fork"
          ? a.chapter
            ? chapterFork(a)
            : '<h3>Смотрительница зовёт с моста</h3><p>За туманом поднялась мачта капитана. Кого возьмём на борт?</p><div class="duo">' +
              btn(
                "seaCargo",
                "Спасти груз<small>Улучшение бесплатно. В порту останется колокол.</small>",
              ) +
              btn(
                "seaRescue",
                "Спасти жителей<small>−1 монета. Смотрительница снимет колокол.</small>",
              ) +
              "</div>"
          : "<p>" +
            (a.cathedral
              ? "Следите за отражением ячеек"
              : a.step === 3
                ? a.route === 1
                  ? "Щит 38. Пробейте одной волной, иначе через 3,4 с звон задержит отмеченную вещь. Каждая третья волна ускоряет звон."
                  : "Смотрительница срезала канат. Звона не будет."
                : "Купите вещь II или улучшите за монету. Два касания меняют места.") +
            "</p>" +
            (a.cargo ? "<b>Груз · выберите вещь для улучшения</b>" : "") +
            trialGrid(a.slots, sel) +
            (pick
              ? "<small>" +
                info(pick) +
                "</small>" +
                (pick.l < 3 && (a.cargo || a.coins)
                  ? btn("seaUp", a.cargo ? "Улучшить из груза" : "Улучшить · 1")
                  : "") +
                btn("seaDrop", "Снять без возврата")
              : "") +
            "<small>Связки · " +
            (links(game)
              .map((x) => x.title)
              .join(" · ") || "нет") +
            "</small>" +
            '<div class="duo harbourShop">' +
            seaShop(a)
              .map(
                (id, i) =>
                  '<button data-pier="' +
                  i +
                  '" ' +
                  (!a.coins || a.used.includes(i) ? "disabled" : "") +
                  ">" +
                  art(id) +
                  "<small>" +
                  info({ id, l: 2 }) +
                  "</small></button>",
              )
              .join("") +
            "</div>" +
            '<div class="labActions">' +
            btn("seaBack", a.chapter != null ? "Хроника" : "Причал") +
            btn("seaFight", "В бой · " + a.coins + " мон.", "gold") +
            "</div>") +
      "</section>",
  );
  const refresh = (i = -1) => {
    if (seaSave(a)) {
      seaCamp(a, i);
      if (i >= 0)
        dialog
          .querySelector('[data-tile="' + i + '"]')
          ?.scrollIntoView({ block: "center" });
    }
  };
  seaHooks.wire?.(a, sel, refresh);
  if (ended) {
    $("#returnSea").onclick = a.chapter != null ? () => sagaMap(a) : seaHub;
    return;
  }
  if (a.mode === "fork") {
    if (a.chapter) return;
    [1, 2].forEach(
      (id, i) =>
        ($(i ? "#seaRescue" : "#seaCargo").onclick = () => {
          seaChoose(a, id);
          refresh();
        }),
    );
    return;
  }
  wireGrid(dialog, a.slots, sel, refresh);
  dialog.querySelectorAll("[data-tile]").forEach((el, i) => {
    if (a.slots[i])
      el.querySelector("small").textContent += " " + roman[a.slots[i].l];
  });
  if ($("#seaUp"))
    $("#seaUp").onclick = () => {
      pick.l++;
      if (a.cargo) a.cargo = false;
      else a.coins--;
      refresh();
    };
  if ($("#seaDrop"))
    $("#seaDrop").onclick = () => {
      if (a.slots.filter(Boolean).length < 2)
        return toast("Оставьте одну вещь");
      if (a.vow?.id === pick.id)
        return modal(
          "Снять гравировку?",
          "Клятва прекратит действие до конца экспедиции.",
          {
            Отмена: () => seaCamp(a, sel),
            "Снять вещь": () => {
              delete a.vow;
              a.sold = true;
              a.slots[sel] = null;
              refresh();
            },
          },
          false,
        );
      a.slots[sel] = null;
      refresh();
    };
  dialog.querySelectorAll("[data-pier]").forEach(
    (el) =>
      (el.onclick = () => {
        const top = dialog.scrollTop;
        if (a.preview) return bankTest(a, +el.dataset.pier);
        seaBuy(a, +el.dataset.pier);
        refresh();
        dialog.scrollTop = top;
      }),
  );
  $("#seaBack").onclick = a.chapter != null ? () => sagaMap(a) : seaHub;
  $("#seaFight").onclick = () => seaFight(a);
}
function seaFight(a, callback) {
  const g = seaGame(a),
    run = trial(g),
    start = setup(g);
  modal(
    seaLocation(a),
    '<section class="lab voyage">' +
      seaScape(a) +
      '<div class="duo"><div class="outcome" id="crew"></div><div class="outcome" id="ship"></div></div><div class="seaNote" role="status"></div>' +
      trialGrid(g.slots) +
      (a.cathedral
        ? '<div id="pauseTide" hidden>' + tideReport(a) + "</div>"
        : "") +
      '<div class="labActions">' +
      btn("holdSea", "Пауза") +
      btn("fastSea", "×2") +
      btn("finishSea", "К итогу") +
      "</div></section>",
    {},
    false,
  );
  dialog.querySelector(".voyage").classList.add("inBattle");
  const scene = $(".seascape"),
    tiles = [...dialog.querySelectorAll("[data-tile]")];
  const lens = g.hero === 3 ? lensOf(g) : -1;
  if (lens >= 0) tiles[lens].classList.add("aquaLens");
  const times = tiles.map((el, i) => {
    el.disabled = true;
    const at = run.events
      .filter((e) => e.source.includes(i))
      .map((e) => e.t * 100);
    if (at.length)
      el.insertAdjacentHTML("beforeend", '<i class="seaCharge"></i>');
    return [0, ...at];
  });
  const bars = tiles.map((el) => el.querySelector(".seaCharge"));
  let lastFrame = -1;
  const label = scene.querySelector("strong");
  if (label)
    label.textContent = a.cathedral
      ? "Смотритель"
      : a.step === 3 && start.k === 1
        ? "Варрен"
        : foes[start.k];
  let i = 0,
    speed = 2,
    hold = false,
    stamp = performance.now(),
    time = 0,
    done = false;
  function finish() {
    if (done || !scene.isConnected) return;
    done = true;
    if (callback) return callback(run);
    seaSettle(a, run);
    fx(run.win ? "win" : "loss");
    if (seaSave(a)) seaCamp(a, -1, run);
    else if (a.chapter != null) sagaLobby();
    else seaHub();
  }
  $("#holdSea").onclick = (e) => {
    hold = !hold;
    if (a.cathedral) {
      $("#pauseTide").hidden = !hold;
      scene
        .getAnimations({ subtree: true })
        .forEach((anim) => (hold ? anim.pause() : anim.play()));
    }
    e.currentTarget.textContent = hold ? "Дальше" : "Пауза";
  };
  $("#fastSea").onclick = (e) => {
    speed = speed === 4 ? 1 : speed * 2;
    e.currentTarget.textContent = "×" + speed;
  };
  $("#finishSea").onclick = finish;
  const status = (hp, enemy, guard = 0, armor = 0) => {
    $("#crew").style.setProperty(
      "--hp",
      Math.min(100, (hp * 100) / start.top) + "%",
    );
    $("#ship").style.setProperty(
      "--hp",
      Math.min(100, (enemy * 100) / start.max) + "%",
    );
    $("#crew").textContent = "Герой · " + hp + (guard ? " ⛨ " + guard : "");
    $("#ship").textContent = "Враг · " + enemy + (armor ? " ⛨ " + armor : "");
  };
  status(start.hp, start.enemy, start.shield, start.armor);
  function frame(now) {
    if (done || !scene.isConnected) return;
    if (!hold && !document.hidden) time += Math.min(100, now - stamp) * speed;
    stamp = now;
    if (!hold && Math.floor(time / 90) !== lastFrame) {
      lastFrame = Math.floor(time / 90);
      bars.forEach((el, k) => {
        if (!el) return;
        const row = times[k];
        while (row.length > 1 && row[1] <= time) row.shift();
        el.style.transform =
          "scaleX(" +
          (row.length < 2 ? 0 : (time - row[0]) / (row[1] - row[0])) +
          ")";
      });
    }
    while (i < run.events.length && run.events[i].t * 100 <= time) {
      const e = run.events[i++];
      status(e.hp, e.enemy, e.shield, e.armor);
      if (lens >= 0 && tiles[lens].dataset.memory !== String(e.memory)) {
        tiles[lens].dataset.memory = String(e.memory);
        tiles[lens].innerHTML = e.memory == null ? "◯" : art(e.memory);
      }
      if (!subtle() && (e.attack || e.gift || e.phase)) {
        const flare = document.createElement("div");
        flare.className = "splash";
        scene.append(flare);
        const enemy = !!e.attack;
        flare.style.background =
          "radial-gradient(ellipse," +
          (enemy ? "#ffb99b" : "#89fff9") +
          ",transparent 65%)";
        const anim = flare.animate(
          [
            {
              transform: "translateX(" + (enemy ? 72 : -16) + "%) scale(.3)",
              opacity: 0,
            },
            { opacity: 0.92, offset: 0.68 },
            {
              transform: "translateX(" + (enemy ? -26 : 65) + "%) scale(1.6)",
              opacity: 0,
            },
          ],
          { duration: 450 / Math.sqrt(speed) },
        );
        anim.onfinish = () => flare.remove();
      }
      $(".seaNote").textContent = sec(e.t) + " с · " + e.detail;
      if (e.attack) spellSound(-1, { foe: start.k });
      else if (e.fired[0]?.id >= 0) spellSound(e.fired[0].id);
      if (!subtle())
        for (const x of e.fired)
          tiles[x.i].animate(
            [
              { boxShadow: "inset 0 0 30px #ffd494", transform: "scale(.94)" },
              { transform: "scale(1)" },
            ],
            340,
          );
      seaHooks.frame?.(a, e, scene);
    }
    if (time >= run.state.turn * 100 + 900) return finish();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
