// A recipe requires its anchor and one or two distinct neighbours. Enumerate
// their possible destinations and keep the layout losing the fewest links.
function arrange(game, key) {
  const [, test, partners, , , relic, element] = synergies[key];
  if (relic && !relicLevel(game, relic)) return null;
  const owned = game.slots.filter(Boolean);
  const original = links(game);
  const idOf = (link, slots) => link.k + "-" + slots[link.i].id;
  const before = new Set(original.map((link) => idOf(link, game.slots)));
  let best = null;
  const seen = new Set();
  for (const anchor of owned.filter((x) => test(x.id))) {
    for (const other of owned.filter(
      (x) => x !== anchor && partners.includes(x.id),
    )) {
      for (const rune of element == null
        ? [null]
        : owned.filter((x) => school(x.id) === element)) {
        for (let i = 0; i < 8; i++) {
          const near = [
            i ^ 4,
            ...(i % 4 ? [i - 1] : []),
            ...(i % 4 < 3 ? [i + 1] : []),
          ];
          for (const j of near)
            for (const k of rune ? near.filter((n) => n !== j) : [null]) {
              const slots = game.slots.slice();
              for (const [item, at] of [
                [anchor, i],
                [other, j],
                [rune, k],
              ]) {
                if (!item) continue;
                const from = slots.indexOf(item);
                [slots[at], slots[from]] = [item, slots[at]];
              }
              const code = slots.map((x) => x?.id).join(",");
              if (seen.has(code)) continue;
              seen.add(code);
              const after = links({ ...game, slots });
              if (!after.some((x) => x.k === key)) continue;
              const missing = original.filter(
                (x) =>
                  !after.some((y) => idOf(y, slots) === idOf(x, game.slots)),
              );
              const added = after.filter((x) => !before.has(idOf(x, slots)));
              const moved = slots.filter(
                (x, index) => x && game.slots[index] !== x,
              ).length;
              const cost =
                missing.length * 100 + moved * 3 - Math.min(added.length, 2);
              if (!best || cost < best.cost)
                best = { slots, added, missing, cost };
            }
        }
      }
    }
  }
  return best;
}
function previewArrangement(key) {
  if (running) return;
  const choice = arrange(s, key);
  if (!choice) return toast("Не хватает предметов");
  const list = (links, sign) =>
    [...new Set(links.map((x) => x.title))]
      .map((name) => "<div>" + sign + " " + name + "</div>")
      .join("");
  modal(
    "Расстановка",
    `<p>Печати остаются на своих местах. Золотом отмечены изменения.</p>
 <div class="anvil plan">${choice.slots.map((x, i) => '<div class="' + (x !== s.slots[i] ? "moved" : "") + '">' + (x ? art(x.id) : "·") + (s.marks?.[i] != null ? stamp(s.marks[i]) : "") + "</div>").join("")}</div>
 <div class="plus">${list(choice.added, "+")}</div><div class="minus">${list(choice.missing, "−")}</div>`,
    {
      "!Применить": () => movePieces(choice.slots),
      "Назад к связкам": () => browsePaths(1),
    },
  );
}
function movePieces(slots) {
  const old = s.slots.slice();
  const rects = Array.from($("#slots").children, (x) =>
    x.getBoundingClientRect(),
  );
  takeSnapshot();
  s.slots = slots;
  sel = -1;
  draw();
  if (subtle()) return;
  slots.forEach((x, i) => {
    const from = old.indexOf(x);
    if (!x || from === i) return;
    const parent = $("#slots").children[i];
    const el = parent.querySelector(".item");
    const dest = parent.getBoundingClientRect();
    const ghost = el.cloneNode();
    const box = el.getBoundingClientRect();
    ghost.classList.add("travelling");
    Object.assign(ghost.style, {
      width: box.width + "px",
      left: box.left + "px",
      top: box.top + "px",
    });
    document.body.append(ghost);
    el.style.opacity = "0";
    const animation = ghost.animate(
      [
        {
          transform:
            "translate(" +
            (rects[from].left - dest.left) +
            "px," +
            (rects[from].top - dest.top) +
            "px) scale(1.06)",
        },
        { transform: "translate(0,0)" },
      ],
      { duration: 275, easing: "cubic-bezier(.22,.72,.19,1)" },
    );
    animation.onfinish = animation.oncancel = () => {
      ghost.remove();
      el.style.opacity = "";
      if (parent.isConnected) pulse(i);
    };
  });
}
function screenOptions() {
  stopForInfo();
  modal(
    "Эффекты и управление",
    '<p>Спокойный режим отключает частицы, вспышки и анимацию перемещения. Позы героев и таймеры сохраняются.</p><button id="detail"></button><p>Пробел — пауза и продолжение боя. Клавиши 1, 2 и 4 меняют скорость. Ctrl или ⌘ + Z отменяет действие до начала боя.</p>',
  );
  const button = $("#detail");
  const sync = () => {
    button.textContent = subtle() ? "Эффекты · спокойные" : "Эффекты · полные";
    button.disabled = reduce.matches;
  };
  button.onclick = () => {
    const low = document.body.classList.toggle("subtle");
    try {
      localStorage.rvLight = JSON.stringify(low);
    } catch {}
    clearStage();
    if (running && paused) haltScene(true);
    sync();
  };
  sync();
}
document.body.classList.toggle("subtle", storage("rvLight", false) === true);
window.addEventListener("keydown", (e) => {
  if (
    e.repeat ||
    dialog.open ||
    $("#game").hidden ||
    s.stage !== "shop" ||
    $("#game").inert
  )
    return;
  if (
    !running &&
    (e.metaKey || e.ctrlKey) &&
    e.code === "KeyZ" &&
    !e.shiftKey &&
    undo
  ) {
    e.preventDefault();
    undoTrade();
  }
  if (!running || e.metaKey || e.altKey || e.ctrlKey) return;
  if (e.code === "Space") {
    e.preventDefault();
    $("#pause").click();
  }
  if (["1", "2", "4"].includes(e.key)) {
    e.preventDefault();
    for (let i = 0; i < 2 && s.speed !== Number(e.key); i++)
      $("#speed").click();
  }
});
let fightLog = [];
function reviewFight() {
  stopForInfo();
  modal(
    "Журнал боя",
    '<p>События от начала боя. Время указано в секундах.</p><div id="events"></div>',
  );
  const list = $("#events");
  for (const [time, body] of fightLog) {
    const line = document.createElement("div"),
      stamp = document.createElement("time");
    stamp.textContent = sec(time);
    line.append(stamp, body);
    list.append(line);
  }
}
function rerollShop(game) {
  if (game.daily) return roll(game);
  game.shopSeed ??= Math.floor(Math.random() * 4294967296);
  const clone = { ...game, daily: "shop", seed: game.shopSeed };
  const next = roll(clone);
  game.shopSeed = clone.seed;
  return next;
}
function projectedLinks(id) {
  const key = id >= 64 ? "relics" : "slots",
    row = s[key];
  const i = row.indexOf(null);
  if (i < 0 || row.some((x) => x?.id === id)) return [];
  const copy = { ...s, [key]: row.slice() };
  copy[key][i] = { id, l: 1 };
  const before = links(s);
  return links(copy).filter(
    (link) => !before.some((old) => old.k === link.k && old.i === link.i),
  );
}
function shopBadge(id, owned) {
  if (owned)
    return owned.l < 3
      ? '<span class="upgradeFlag">↑ ' + roman[owned.l + 1] + "</span>"
      : "";
  const count = projectedLinks(id).length;
  return count ? '<span class="linkFlag">+' + count + " связ.</span>" : "";
}
