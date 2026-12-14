// Compose optional expedition rules in script order. No profile writes in combat.
function onSea(name, fn) {
  const previous = seaHooks[name];
  if (!previous) {
    seaHooks[name] = fn;
    return;
  }
  seaHooks[name] = (...args) => {
    const left = previous(...args),
      right = fn(...args);
    if (["panel", "hub", "scene"].includes(name))
      return (left || "") + (right || "");
    return right ?? left;
  };
}
const seaTitles = ["Седой", "Стеклянный", "Глубинный", "Соляной"];
const seaTokens = [
  "Старый вымпел",
  "Треснувшее зеркало",
  "Разбитый якорь",
  "Раковина прилива",
];
function readTactic(run) {
  const b = run.state,
    damage = b.totals.map((x) => x.damage),
    top = Math.max(...damage),
    direct = damage.reduce((s, n) => s + n, 0);
  const blows = run.events.filter((e) => e.move),
    total = blows.reduce((s, e) => s + e.move.damage, 0);
  return top * 2 > direct
    ? { kind: 1, slot: damage.indexOf(top) }
    : blows.reduce((s, e) => s + e.blocked, 0) * 2 > total
      ? { kind: 2 }
      : b.dot > direct
        ? { kind: 3 }
        : { kind: 0 };
}
function captainStory(a) {
  const m = a.intel;
  if (!m) return "";
  return (
    '<div class="traveller scoutSea"><div class="face" style="--x:2;--y:1"></div><div><strong>Варрен ' +
    seaTitles[a.title] +
    (a.scar ? " · шрам на щеке" : "") +
    "</strong><p>" +
    [
      "Разведчик ушёл с пустыми руками. Особого приёма нет.",
      "Урон сосредоточен в №" +
        (m.slot + 1) +
        ". Зеркало ослабит первый прямой удар отсюда на 70%. Перенесите вещь или разбейте зеркало быстрой руной.",
      "Больше половины урона поглотил щит. Якорь спрячет до 24 щита с 3-й секунды до звона или 8 с. Сместите защиту позже или возьмите лечение.",
      "Яд и пламя выдали вас. При половине здоровья капитан один раз очистит палубу. Обновите эффекты или добавьте прямой урон.",
    ][m.kind] +
    "</p></div></div>"
  );
}
function seaPier(map, page) {
  map.querySelector(".seaPier")?.remove();
  const a = seaStore();
  if (!a?.pier || page > 3) return;
  map.insertAdjacentHTML(
    "beforeend",
    '<button class="seaPier" aria-label="Причал · ' +
      seaTokens[a.trophy] +
      '"><svg viewBox="0 0 104 55"><path d="M8 31L86 41 103 47 23 40Z" fill="#654437" stroke="#ce9f60"/><path d="M9 25v17m28-14v18m30-14v18m25-15v19" stroke="#3c2b27" stroke-width="5"/><path d="M36 29V3l28 8-28 6" fill="#d49055" stroke="#f9d079"/><circle cx="92" cy="34" r="4" fill="#ffdb85"/></svg><small>' +
      seaTokens[a.trophy] +
      "</small></button>",
  );
  const el = map.querySelector(".seaPier");
  el.onclick = (e) => {
    e.stopPropagation();
    if (!$("#home").hidden) seaHub();
    else toast(seaTokens[a.trophy]);
  };
}
onSea("begin", (a) => {
  const prev = seaStore();
  a.journal = prev?.journal || [];
  a.pier = !!prev?.pier;
  a.trophy = prev?.trophy || 0;
  a.scar = prev?.mode === "lost" && prev.step === 3 && !prev.scar;
  a.title = a.scar ? prev.title : seaRng(a, 2)(4);
});
onSea("finish", (a, r) => {
  if (r.win && a.wins === 2) a.intel = readTactic(r);
  if (!["won", "lost"].includes(a.mode)) return;
  if (a.mode === "won") {
    a.pier = true;
    a.trophy = a.intel?.kind || 0;
  }
  a.journal = [
    {
      title: a.title || 0,
      kind: a.intel?.kind || 0,
      route: a.route,
      won: r.win,
    },
    ...(a.journal || []),
  ].slice(0, 3);
});
onSea("check", (a, check) => {
  if (a.intel)
    check(
      inRange(a.intel.kind, 0, 3) &&
        (a.intel.kind !== 1 || inRange(a.intel.slot, 0, 7)),
    );
  if (a.journal)
    check(
      Array.isArray(a.journal) &&
        a.journal.length <= 3 &&
        a.journal.every((x) => inRange(x.kind, 0, 3) && inRange(x.title, 0, 3)),
    );
});
onSea(
  "panel",
  (a) =>
    (a.step >= 2 && !a.chapter && !a.practice ? captainStory(a) : "") +
    (a.mode === "won" && !a.chapter && !a.practice
      ? "<p>У воды вырос причал · " + seaTokens[a.trophy] + "</p>"
      : ""),
);
onSea("hub", (a) =>
  a?.journal?.length
    ? "<details><summary>Судовой журнал · " +
      a.journal.length +
      "</summary>" +
      a.journal
        .map(
          (x) =>
            "<p>Варрен " +
            seaTitles[x.title] +
            " · " +
            ["Маяк", "Склады", "Мост"][x.route] +
            " · " +
            (x.won ? seaTokens[x.kind] : "Отступление") +
            "</p>",
        )
        .join("") +
      "</details>"
    : "",
);
onSea("scene", (a) =>
  !a?.cathedral && a?.chapter !== 1 && a?.step === 3
    ? '<div class="warden"><div class="face" style="--x:2;--y:1"></div><svg viewBox="0 0 90 120"><path d="M45 0v49" stroke="#bf9e6b" stroke-width="4"/><path d="M15 89Q30 80 29 61Q44 28 61 61Q60 79 75 89Z" fill="#694523" stroke="#edcc83" stroke-width="3"/><circle cx="45" cy="95" r="6" fill="#ffe1a0"/></svg></div>'
    : "",
);
onSea("setup", (g, b) => {
  if (g.sea.step === 3) {
    b.sea.trick = g.sea.intel;
    b.max = b.enemy = 1340;
    b.atk = 51;
  }
});
onSea("damage", (g, b, i, n) => {
  const v = b.sea;
  if (v.trick?.kind === 1 && !v.spent && v.trick.slot === i && n > 0) {
    v.spent = true;
    v.signal = "Зеркало разбито · №" + (i + 1);
    return Math.round(n * 0.3);
  }
  return n;
});
onSea("tick", (g, b, hit, notes) => {
  const v = b.sea,
    t = b.turn,
    m = v.trick;
  if (v.signal) {
    notes.push(v.signal);
    delete v.signal;
  }
  if (m?.kind === 2) {
    if (t === 30) {
      v.held = Math.min(b.shield, 24);
      b.shield -= v.held;
      notes.push("Якорь · удержано " + v.held);
    }
    if (v.held && (t >= 80 || notes.some((s) => s.startsWith("Звон")))) {
      b.shield += v.held;
      v.held = 0;
      notes.push("Якорь поднят");
    }
  }
  if (m?.kind === 3 && !v.spent && b.enemy * 2 <= b.max) {
    b.poison = b.fire = 0;
    v.spent = true;
    notes.push("Палуба очищена");
  }
});
onSea("frame", (a, e, scene) => {
  const bell = scene.querySelector(".warden svg");
  if (!bell || !e.phase) return;
  if (!subtle())
    bell.animate(
      [
        { transform: "rotate(-21deg)" },
        { transform: "rotate(31deg)" },
        { transform: "rotate(0)" },
      ],
      640,
    );
  if (sound && ctx && mix.battle) {
    transient(680, 92, 0.45, 0.08, 0.22, 0, 0.014);
    transient(110, 44, 0.44, 0.09, -0.15, 0.08, 0.01);
  }
});
