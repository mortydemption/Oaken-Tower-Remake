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
    '<p>Спокойный режим отключает частицы, вспышки и анимацию перемещения. Позы героев и таймеры сохраняются.</p><button id="detail"></button><button id="side"></button><p>Пробел — пауза и продолжение боя. Клавиши 1, 2 и 4 меняют скорость. Ctrl или ⌘ + Z отменяет действие до начала боя.</p>',
  );
  const side = $("#side");
  const label = () =>
    (side.textContent =
      "Горизонтально · снаряжение " +
      (document.body.classList.contains("swapSides") ? "слева" : "справа"));
  side.onclick = () => {
    const flipped = document.body.classList.toggle("swapSides");
    try {
      localStorage.rvSide = JSON.stringify(flipped);
    } catch {}
    label();
  };
  label();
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
document.body.classList.toggle("swapSides", storage("rvSide", false) === true);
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
function reviewFight(mode = "all", moment = null) {
  stopForInfo();
  modal(
    "Журнал боя",
    '<div id="logTabs">' +
      ["Всё", "Связки", "Вещи"]
        .map(
          (label, i) =>
            '<button data-log="' +
            ["all", "links", "gear"][i] +
            '">' +
            label +
            "</button>",
        )
        .join("") +
      '</div><div id="events"></div>',
  );
  const tabs = dialog.querySelectorAll("[data-log]");
  const list = $("#events");
  if (running) {
    list.insertAdjacentHTML(
      "afterend",
      '<button id="resumeLog">Продолжить бой · ×' + s.speed + "</button>",
    );
    $("#resumeLog").onclick = () => {
      dialog.close();
      if (paused) $("#pause").click();
    };
  }
  function show(filter, selected = null, at = null) {
    for (const tab of tabs)
      tab.setAttribute("aria-pressed", tab.dataset.log === filter);
    list.replaceChildren();
    if (at != null) {
      const reset = document.createElement("button");
      reset.id = "instantLog";
      reset.textContent = "Момент боя · " + sec(at) + " с  ×";
      reset.onclick = () => show(filter);
      list.append(reset);
    }
    if (selected) {
      const clear = document.createElement("button");
      clear.id = "clearLogFilter";
      clear.textContent = selected.name + "  ×";
      clear.onclick = () => show(filter);
      list.append(clear);
      const desc = document.createElement("p");
      desc.textContent = selected.description;
      list.append(desc);
    }
    for (const [time, body, event] of [...fightLog].reverse()) {
      if (at != null && time !== at) continue;
      if (selected && selected.key !== event?.key) continue;
      if (
        filter !== "all" &&
        (!event || event.key >= 0 !== (filter === "links"))
      )
        continue;
      const line = document.createElement("div"),
        stamp = document.createElement("time");
      stamp.textContent = sec(time) + " с";
      line.append(stamp);
      if (event) {
        const block = document.createElement(selected ? "span" : "button");
        block.innerHTML =
          "<strong>" +
          event.name +
          " · ×" +
          event.count +
          "</strong><small>" +
          event.ids.map((id) => items[id][0]).join(" + ") +
          "</small>" +
          event.change;
        if (!selected) {
          block.className = "pickReaction";
          block.ariaLabel = "Все срабатывания · " + event.name;
          block.onclick = () => show(filter, event);
        }
        line.append(block);
      } else line.append(body);
      list.append(line);
    }
    if (!list.childElementCount) list.textContent = "Пока нет срабатываний";
    dialog.scrollTop = 0;
  }
  for (const tab of tabs) tab.onclick = () => show(tab.dataset.log);
  show(typeof mode === "string" ? mode : "all", null, moment);
}
function rerollShop(game) {
  if (game.daily) return roll(game);
  game.shopSeed ??= Math.floor(Math.random() * 4294967296);
  const clone = { ...game, daily: "shop", seed: game.shopSeed };
  const next = roll(clone);
  game.shopSeed = clone.seed;
  return next;
}
function projectedLinks(id, position) {
  const key = id >= 64 ? "relics" : "slots",
    row = s[key];
  const i = position ?? row.indexOf(null);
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

function keepPinned(game, offers) {
  const pinned = game.pin,
    slot = game.shop.indexOf(pinned);
  if (pinned == null || slot < 0) return offers;
  const j = offers.indexOf(pinned);
  if (j !== -1) offers[j] = offers[slot];
  offers[slot] = pinned;
  return offers;
}

// Try each open slot against a copy. The purchase remains a single undo step.
function purchasePlan(index) {
  const id = s.shop[index],
    price = items[id][2];
  const plans = s.slots.map((x, j) => (x ? null : projectedLinks(id, j)));
  modal(
    "Место для покупки",
    '<div class="info">' +
      art(id) +
      "<div><strong>" +
      items[id][0] +
      "</strong><small>Золото после покупки · " +
      (s.gold - price) +
      '</small></div></div><p>Выберите свободную ячейку. Число показывает, сколько связок откроется.</p><div class="draft shoppingGrid">' +
      s.slots
        .map(
          (x, j) =>
            '<button data-place="' +
            j +
            '" ' +
            (x ? "disabled" : "") +
            ' aria-label="Ячейка ' +
            (j + 1) +
            '">' +
            (x ? art(x.id) : plans[j].length ? "+" + plans[j].length : "–") +
            "</button>",
        )
        .join("") +
      '</div><div id="purchaseResult"></div><button class="gold" id="placeBuy">Купить за ' +
      price +
      " зол.</button>",
  );
  let target;
  const buttons = dialog.querySelectorAll("[data-place]");
  function select(j) {
    target = j;
    const results = plans[j];
    buttons.forEach((el, k) => {
      el.setAttribute("aria-pressed", k === j);
      el.classList.toggle(
        "involved",
        results.some((link) => link.i === k || link.others.includes(k)),
      );
    });
    $("#purchaseResult").innerHTML =
      "<p>Ячейка №" +
      (j + 1) +
      (s.pendant != null && s.anchor === j ? " · " + items[s.pendant][0] : "") +
      "</p>" +
      (results
        .map((link) => '<div class="plus">+ ' + link.title + "</div>")
        .join("") || "<small>Новых связок нет</small>");
  }
  buttons.forEach((el, j) => (el.onclick = () => select(j)));
  select(
    plans.reduce(
      (best, plan, j) =>
        plan && (!plans[best] || plan.length > plans[best].length) ? j : best,
      -1,
    ),
  );
  $("#placeBuy").onclick = () => {
    dialog.close();
    buy(index, target);
  };
}

// A plan records positions, never item instances, ranks or currency.
function capturePlan(game) {
  return {
    ids: game.slots.map((x) => x?.id ?? null),
    talents: game.talents ?? [0, 0, 0],
    pendant: game.pendant ?? null,
    anchor: game.anchor ?? null,
  };
}
function validPlans(game) {
  if (game.plans == null) return true;
  return (
    Array.isArray(game.plans) &&
    game.plans.length === 2 &&
    game.plans.every((plan) => {
      if (plan === null) return true;
      if (
        !plan ||
        !Array.isArray(plan.ids) ||
        plan.ids.length !== 8 ||
        !Array.isArray(plan.talents) ||
        !validTalents(plan)
      )
        return false;
      const ids = plan.ids.filter((n) => n !== null);
      return (
        new Set(ids).size === ids.length &&
        ids.every((n) => Number.isInteger(n) && n >= 0 && n < 64) &&
        (plan.pendant === null
          ? plan.anchor === null
          : collection(game).includes(plan.pendant) &&
            Number.isInteger(plan.anchor) &&
            plan.anchor >= 0 &&
            plan.anchor < 8)
      );
    })
  );
}
function fitPlan(game, plan) {
  const stock = new Map(game.slots.filter(Boolean).map((x) => [x.id, x]));
  const slots = plan.ids.map((id) => {
    const item = stock.get(id);
    stock.delete(id);
    return item ?? null;
  });
  // Keep newly purchased items in their current slot whenever possible.
  game.slots.forEach((x, i) => {
    if (x && stock.has(x.id) && !slots[i]) {
      slots[i] = x;
      stock.delete(x.id);
    }
  });
  for (const x of stock.values()) slots[slots.indexOf(null)] = x;
  return {
    ...game,
    slots,
    talents: plan.talents.slice(),
    ...(plan.pendant == null
      ? {}
      : { pendant: plan.pendant, anchor: plan.anchor }),
  };
}
function plansMenu() {
  if (running) return;
  const plans = s.plans || [null, null];
  function summary(game) {
    const trial = practice(game);
    return (
      "Урон " +
      trial.total +
      " · щит " +
      trial.guard +
      " · связки " +
      new Set(links(game).map((o) => o.title)).size
    );
  }
  modal(
    "Боевые планы",
    '<div id="plans"><small>Полигон · 15 с</small><p>Сейчас · ' +
      summary(s) +
      '</p><div class="planPair">' +
      plans
        .map((plan, i) => {
          const game = plan && fitPlan(s, plan);
          const missing = plan?.ids.filter(
            (id) => id != null && !s.slots.some((x) => x?.id === id),
          ).length;
          return (
            "<section><strong>План " +
            (i ? "Б" : "А") +
            "</strong>" +
            (game
              ? '<div class="planIcons">' +
                game.slots.map((x) => (x ? art(x.id) : "<i>·</i>")).join("") +
                "</div><small>" +
                summary(game) +
                "</small><p>" +
                (s.hero == null
                  ? ""
                  : game.talents
                      .map((choice, t) => callings[s.hero].tiers[t][choice][0])
                      .join(" · ")) +
                (game.pendant == null
                  ? ""
                  : "<br>" +
                    items[game.pendant][0] +
                    " · №" +
                    (game.anchor + 1)) +
                "</p>" +
                (missing
                  ? "<small>Нет предметов · " + missing + "</small>"
                  : "") +
                '<button class="gold" data-applyplan="' +
                i +
                '">Применить</button>'
              : "<p>Свободно</p>") +
            '<button data-saveplan="' +
            i +
            '">' +
            (plan ? "Перезаписать" : "Запомнить сборку") +
            "</button></section>"
          );
        })
        .join("") +
      "</div><small>План запоминает ячейки, таланты и выбранный талисман до конца похода. Сохраняются текущие уровни. Новые покупки займут свободные места, проданные вещи не вернутся. Печати остаются на местах.</small></div>",
  );
  $("#plans").insertAdjacentHTML("afterbegin", btn("designs", "Книга сборок"));
  $("#designs").onclick = designList;
  for (const el of dialog.querySelectorAll("[data-saveplan]"))
    el.onclick = () => {
      const index = +el.dataset.saveplan;
      takeSnapshot();
      s.plans = plans.slice();
      s.plans[index] = capturePlan(s);
      save();
      dialog.close();
      draw();
      plansMenu();
    };
  for (const el of dialog.querySelectorAll("[data-applyplan]"))
    el.onclick = () => {
      const game = fitPlan(s, plans[+el.dataset.applyplan]);
      takeSnapshot();
      s = game;
      sel = -1;
      dialog.close();
      draw();
      toast("План применён · можно отменить");
    };
}
