// B1 encodes a seed and at most two validated action lists, never a save.
// The checksum catches transcription errors. Results are recomputed locally.
const relayGifts = [
  ["Карта отмелей · −15% здоровья врага", "Мастер · оружие III"],
  ["Сеть · +36 начального щита", "Масло · враг горит 8 с"],
];
function relaySum(s) {
  let n = 2166136261;
  for (const c of s) n = Math.imul(n ^ c.charCodeAt(0), 16777619);
  return (n >>> 0).toString(36);
}
function relayCode(seed, steps) {
  const body = ["B1", seed.toString(36), ...steps].join("-");
  return body + "-" + relaySum(body);
}
function relayGame(seed, steps, leg) {
  const a = {
    version: 1,
    seed,
    hero: [0, 1, 2][leg],
    step: [1, 2, 3][leg],
    route: 2,
    coins: 0,
    mode: "camp",
    wins: 0,
    used: [],
    practice: true,
    relay: leg + 1,
    cathedral: leg === 2,
  };
  const rng = seaRng(a, leg + 17),
    pool = [0, 4, 6, 9, 17, 12, 14, 19].filter((x) => x !== [0, 12, 9][leg]);
  const ids = [
    [32, 52, 0, 5, 1],
    [37, 54, 12, 5, 6],
    [39, 57, 9, 5, 0, 1, 6],
  ][leg];
  while (ids.length < [6, 7, 8][leg]) {
    const id = pool.splice(rng(pool.length), 1)[0];
    if (!ids.includes(id)) ids.push(id);
  }
  a.slots = Array.from({ length: 8 }, (_, i) =>
    i < ids.length ? { id: ids[i], l: 2 } : null,
  );
  a.chart = leg > 0 && steps[0][0] === "0";
  if (leg && !a.chart) a.slots[0].l++;
  if (leg === 2) a.assist = +steps[1][0];
  const order =
    leg === 2
      ? "0" +
        steps
          .slice(0, 2)
          .map((k) => k.slice(1))
          .join("")
      : steps[leg] || "";
  for (let i = 1; i < order.length; i += 2) {
    const x = +order[i],
      y = +order[i + 1];
    if (x === y) throw Error();
    [a.slots[x], a.slots[y]] = [a.slots[y], a.slots[x]];
  }
  return a;
}
onSea("setup", (g, b) => {
  const a = g.sea;
  if (!a.relay) return;
  b.enemy = b.max = Math.round(b.max * [0, 3.3, 2.9, 1.32][a.relay]);
  if (a.chart) b.max = b.enemy = Math.round(b.max * 0.85);
  if (a.assist === 0) b.shield += 36;
  if (a.assist === 1) b.fire = 80;
});
function readRelay(code) {
  if (
    typeof code !== "string" ||
    code.length > 40 ||
    !/^B1-[0-9a-z]{1,7}(-[01]([0-7]{2}){0,2}){1,2}-[0-9a-z]{1,7}$/.test(code)
  )
    throw Error();
  const parts = code.split("-"),
    seed = parseInt(parts[1], 36),
    steps = parts.slice(2, -1);
  if (seed > 4294967295 || relayCode(seed, steps) !== code) throw Error();
  const runs = steps.map((_, i) => trial(seaGame(relayGame(seed, steps, i))));
  if (runs.some((r) => !r.win)) throw Error();
  return { seed, steps, runs };
}
function relayLobby() {
  const last = storage("rvRelay", null);
  modal(
    "Два капитана",
    '<section class="lab voyage">' +
      seaScape(null) +
      "<p>Один защищает маяк, другой ведёт караван. Передайте помощь кодом. Собор встретит вас обоих одинаковым финалом. Можно пройти с отрядом. Перестановки обоих игроков повторятся в финале на поле Эйры. Профиль и награды не передаются.</p>" +
      btn("newRelay", "Защитить маяк", "gold") +
      '<p>Код приглашения или ответа</p><input id="relayText" maxlength="40" placeholder="B1-…" autocomplete="off">' +
      btn("importRelay", "Прочитать код") +
      (last ? btn("lastRelay", "Моя последняя эстафета") : "") +
      btn("relayBack", "К причалу") +
      "</section>",
  );
  $("#relayBack").onclick = seaHub;
  $("#newRelay").onclick = () =>
    relayDraft(crypto.getRandomValues(new Uint32Array(1))[0], []);
  const load = (code) => {
    try {
      const data = readRelay(code);
      if (data.steps.length === 1) relayDraft(data.seed, data.steps);
      else relayReport(code);
    } catch {
      toast("Код повреждён, несовместим или путь не завершён");
    }
  };
  $("#importRelay").onclick = () => load($("#relayText").value.trim());
  if (last)
    $("#lastRelay").onclick = () => {
      try {
        relayReport(last);
      } catch {
        toast("Код недоступен");
      }
    };
}
function relayDraft(seed, steps) {
  const leg = steps.length;
  let gift = 0,
    moves = "",
    result;
  function paint(sel = -1) {
    const order = gift + moves,
      a = relayGame(seed, [...steps, order], leg);
    modal(
      leg ? "II · Провести караван" : "I · Защитить маяк",
      '<section class="lab voyage">' +
        (leg
          ? "<p>От капитана · " + relayGifts[0][+steps[0][0]] + "</p>"
          : "") +
        "<p>" +
        heroes[a.hero].name +
        " · обменов осталось " +
        (2 - moves.length / 2) +
        '. Выберите помощь следующему экипажу.</p><div class="duo">' +
        relayGifts[leg]
          .map(
            (name, i) =>
              '<button data-sendhelp="' +
              i +
              '" aria-pressed="' +
              (gift === i) +
              '">' +
              name +
              "</button>",
          )
          .join("") +
        "</div>" +
        trialGrid(a.slots, sel) +
        (sel >= 0 && a.slots[sel]
          ? "<p>" + items[a.slots[sel].id][1](a.slots[sel].l) + "</p>"
          : "") +
        (result
          ? trialSummary(result, "Этап " + (leg + 1)) + trialJournal(result)
          : "") +
        '<div class="labActions">' +
        btn("retryLeg", "Сбросить") +
        btn("playLeg", result?.win ? "Получить код" : "В бой", "gold") +
        "</div></section>",
    );
    dialog.querySelectorAll("[data-sendhelp]").forEach(
      (el) =>
        (el.onclick = () => {
          gift = +el.dataset.sendhelp;
          result = null;
          paint();
        }),
    );
    dialog.querySelectorAll("[data-tile]").forEach(
      (el, i) =>
        (el.onclick = () => {
          if (sel < 0) return paint(i);
          if (sel !== i && moves.length < 4) {
            moves += String(sel) + i;
            result = null;
          }
          paint();
        }),
    );
    $("#retryLeg").onclick = () => relayDraft(seed, steps);
    $("#playLeg").onclick = () => {
      if (result?.win) return relayReport(relayCode(seed, [...steps, order]));
      result = trial(seaGame(a));
      paint();
    };
  }
  paint();
}
function relayReport(code) {
  const { seed, steps, runs } = readRelay(code),
    full = steps.length === 2;
  try {
    localStorage.rvRelay = JSON.stringify(code);
  } catch {}
  const a = full ? relayGame(seed, steps, 2) : null;
  modal(
    full ? "Вместе у Собора" : "Маяк зажжён",
    '<section class="lab voyage">' +
      runs
        .map((r, i) =>
          trialSummary(r, heroes[i].name + " · " + relayGifts[i][+steps[i][0]]),
        )
        .join("") +
      (full
        ? trialSummary(trial(seaGame(a)), "Общий исход · Эйра") +
          btn("watchRelay", "Смотреть финал", "gold")
        : "") +
      "<p>" +
      (full
        ? "Верните код первому капитану."
        : "Передайте приглашение второму капитану.") +
      '</p><input id="relayText" readonly>' +
      btn("copyRelay", "Скопировать код") +
      (full ? "" : btn("soloRelay", "Пройти с отрядом")) +
      btn("relayBack", "В начало") +
      "</section>",
  );
  const field = $("#relayText");
  field.value = code;
  field.onclick = () => field.select();
  $("#copyRelay").onclick = async () => {
    try {
      await navigator.clipboard.writeText(code);
      toast("Код скопирован");
    } catch {
      field.select();
    }
  };
  $("#relayBack").onclick = relayLobby;
  if (full)
    $("#watchRelay").onclick = () => seaFight(a, () => relayReport(code));
  else
    $("#soloRelay").onclick = () => {
      for (const move of [
        "0",
        "1",
        "001",
        "012",
        "014",
        "023",
        "034",
        "00415",
        "01325",
      ]) {
        const next = relayCode(seed, [...steps, move]);
        try {
          readRelay(next);
        } catch {
          continue;
        }
        return relayReport(next);
      }
      relayDraft(seed, steps);
    };
}
onSea("hub", () => btn("relay", "Два капитана · играть по коду"));
onSea("wireHub", () => ($("#relay").onclick = relayLobby));
