// This sandbox owns its battle and never settles a run.
let replayInput;
function trial(game) {
  const g = structuredClone(game),
    state = setup(g),
    events = [],
    trace = [];
  while (state.hp && state.enemy) {
    const beforeFire = state.fire;
    const e = tick(g, state),
      t = state.turn;
    if (beforeFire && !state.fire) state.extinct = t;
    const fired = e.fired.map((x) => x.id);
    trace.push(
      [state.hp, state.enemy, state.shield, state.armor, ...fired].join("/"),
    );
    if (
      e.attack ||
      e.gift ||
      e.phase ||
      fired.length ||
      !state.hp ||
      !state.enemy
    ) {
      const detail = [
        e.phase,
        e.attack?.special && [5, 6, 7].includes(state.k)
          ? e.attack.counter
            ? "Приём сорван"
            : state.k === 7
              ? "Заморозка · " +
                (state.extinct
                  ? "огонь погас за " + sec(t - state.extinct) + " с"
                  : "нет горения")
              : "Приём прошёл"
          : "",
        e.gift && state.gift.spec.name,
        ...fired.map((id) => items[id]?.[0] || "Пустое эхо"),
        e.attack &&
          e.attack.name +
            " · удар " +
            e.attack.damage +
            " · поглощено " +
            e.absorb,
      ]
        .filter(Boolean)
        .join(" · ");
      events.push({
        t,
        detail,
        hp: state.hp,
        shield: state.shield,
        armor: state.armor,
        memory: state.gift?.memory?.id,
        enemy: state.enemy,
        attack: !!e.attack,
        move: e.attack,
        source: e.fired.map((x) => x.i),
        phase: e.phase,
        blocked: e.absorb || 0,
        gift: !!e.gift,
        charge: state.gift?.charge,
        fired: e.fired.map(({ i, id }) => ({ i, id })),
      });
    }
  }
  return { state, events, trace, win: !state.enemy };
}
function trialSummary(run, title) {
  const v = run.state;
  return (
    '<div class="outcome ' +
    (run.win ? "success" : "") +
    '"><small>' +
    title +
    "</small><strong>" +
    (run.win ? "Победа" : v.turn >= v.deadline ? "Время вышло" : "Поражение") +
    " · " +
    sec(v.turn) +
    " с</strong><span>Герой " +
    v.hp +
    " · Враг " +
    v.enemy +
    "</span></div>"
  );
}
function trialJournal(run) {
  return (
    '<details class="trialLog"><summary>Ход боя · ' +
    run.events.length +
    " событий</summary>" +
    run.events
      .map(
        (e) =>
          "<p><b>" +
          sec(e.t) +
          " с</b> " +
          (e.detail || "Исход боя") +
          "<small>Герой " +
          e.hp +
          " · Враг " +
          e.enemy +
          "</small></p>",
      )
      .join("") +
    "</details>"
  );
}
function trialGrid(slots, sel = -1) {
  return (
    '<div class="trialGrid">' +
    slots
      .map(
        (x, i) =>
          '<button data-tile="' +
          i +
          '" aria-label="Ячейка ' +
          (i + 1) +
          (x ? " · " + items[x.id][0] : "") +
          '" aria-pressed="' +
          (i === sel) +
          '">' +
          (x ? art(x.id) + "<small>" + items[x.id][0] + "</small>" : "+") +
          "</button>",
      )
      .join("") +
    "</div>"
  );
}
function wireGrid(host, slots, select, paint) {
  host.querySelectorAll("[data-tile]").forEach(
    (el) =>
      (el.onclick = () => {
        const i = +el.dataset.tile;
        if (select < 0) return paint(i);
        [slots[i], slots[select]] = [slots[select], slots[i]];
        paint(-1, i !== select);
      }),
  );
}
function replayBattle() {
  const past = replayInput;
  if (!past || past.report !== s.report) return;
  const initial = past.game,
    draft = structuredClone(initial),
    base = trial(initial);
  let current;
  modal(
    "Второй взгляд",
    '<section class="lab" id="replay"></section>',
    {},
    false,
  );
  const host = $("#replay");
  function paint(selected = -1, changed = false) {
    if (changed) current = null;
    const diff = current?.trace.findIndex((x, i) => x !== base.trace[i]);
    const added = links(draft).filter(
      (x) =>
        !links(initial).some(
          (y) => y.k === x.k && initial.slots[y.i].id === draft.slots[x.i].id,
        ),
    );
    const ready =
      current?.win !== undefined &&
      JSON.stringify(draft.slots) !== JSON.stringify(initial.slots);
    const last = base.events.filter((e) => e.attack).at(-1);
    host.innerHTML =
      "<p>" +
      foes[base.state.k] +
      " · " +
      (last
        ? "Последний удар на " +
          sec(last.t) +
          " с. Щит поглотил " +
          last.blocked +
          "."
        : "") +
      " Лимит " +
      sec(base.state.deadline) +
      ' с.</p><div class="duo">' +
      trialSummary(base, "В походе") +
      (current
        ? trialSummary(current, "Проверка")
        : '<div class="outcome">Поменяйте две ячейки и повторите бой.</div>') +
      "</div>" +
      (JSON.stringify(draft.slots) === JSON.stringify(initial.slots)
        ? ""
        : '<small>В походе · верхний и нижний ряды</small><div class="oldRows">' +
          initial.slots
            .map(
              (x, i) =>
                '<span class="' +
                (x?.id !== draft.slots[i]?.id ? "moved" : "") +
                '" aria-label="' +
                (x ? items[x.id][0] : "Пусто") +
                '">' +
                (x ? art(x.id) : "·") +
                "</span>",
            )
            .join("") +
          "</div><small>Новая расстановка</small>") +
      trialGrid(draft.slots, selected) +
      "<p>" +
      (added.length
        ? "Новые связки · " + added.map((x) => x.title).join(", ")
        : "Печати и талисман остаются на месте.") +
      "</p>" +
      (diff >= 0
        ? "<p>Первое отличие на " +
          sec(diff + 1) +
          " с · " +
          (current.events.find((e) => e.t === diff + 1)?.detail ||
            "изменились показатели") +
          "</p>"
        : "") +
      decisiveMoment(current || base) +
      trialJournal(current || base) +
      "<small>Учебный повтор не расходует жизни и не выдаёт наград. " +
      (s.stage === "lost"
        ? "Поход завершён."
        : initial.hunt != null || currentSite(initial)?.risk
          ? "Охота или испытание завершились. Следующий бой пройдёт в других условиях."
          : "") +
      "</small>" +
      '<footer class="labActions"><button id="leaveTrial">Вернуться</button><button class="gold" id="retryTrial">Повторить</button>' +
      (ready && s.stage === "retry"
        ? '<button id="useTrial">В лавку с расстановкой</button>'
        : "") +
      "</footer>";
    wireGrid(host, draft.slots, selected, paint);
    $("#leaveTrial").onclick = result;
    $("#retryTrial").onclick = () => {
      current = trial(draft);
      paint();
    };
    if ($("#useTrial"))
      $("#useTrial").onclick = () => {
        if (
          s.report !== past.report ||
          JSON.stringify(s.slots) !== JSON.stringify(initial.slots)
        )
          return result();
        result();
        $("dialog > button.gold").click();
        if (s.stage === "shop" && !dialog.open) movePieces(draft.slots);
      };
  }
  paint();
}
document.addEventListener("click", (e) => {
  if (e.target.closest("#studyLoss")) replayBattle();
});

function decisiveMoment(run) {
  const i = run.events.findIndex((e) =>
    run.state.k === 8
      ? e.phase
      : e.move?.special && [5, 6, 7].includes(run.state.k),
  );
  if (i < 0) return "";
  const e = run.events[i];
  return (
    '<details class="trialLog"><summary>' +
    sec(e.t) +
    " с · " +
    (run.state.k === 8
      ? e.phase
      : e.move.counter
        ? "Приём сорван"
        : run.state.k === 7
          ? "Заморозка ряда"
          : "Защита не сработала") +
    "</summary>" +
    run.events
      .slice(Math.max(0, i - 2), i + 2)
      .map((v) => "<p>" + sec(v.t) + " с · " + v.detail + "</p>")
      .join("") +
    "</details>"
  );
}
