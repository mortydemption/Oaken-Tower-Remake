function visitorCard() {
  const k = s.guest;
  const [name, line] = visitors[k];
  const { title, item, cost: fee, possible } = service(s);
  const offers = [80 + 2 * k, 81 + 2 * k];
  const current =
    s.unique == null
      ? "Одна особая ячейка. Без оружия вещь действует на руну в первой ячейке."
      : "Новая вещь заменит «" + items[s.unique][0] + "».";
  modal(
    "Встреча на пути",
    `
 <section class="traveller"><div class="face" style="--x:${k % 4};--y:${Math.floor(k / 4)}"></div>
 <div><small>РАУНД ${s.round} · ${cost(s.gold)}</small><strong>${name}</strong><p>${line}</p></div></section>
 <p class="tradeNote">${current}</p>
 ${offers.map((id, i) => `<button class="offer" data-choice="${i}" ${i && s.gold < 4 ? "disabled" : ""}>${art(id)}<span><strong>${items[id][0]}</strong><small>${items[id][1]()}</small></span><b>${i ? cost(4) : "Дар"}</b></button>`).join("")}
 <button class="offer favor" data-choice="2" ${!possible || s.gold < fee ? "disabled" : ""}>
 ${item ? art(item.id) : ""}<span><strong>${title}</strong><small>${item ? items[item.id][0] + " · " + roman[item.l] + " → " + roman[item.l + 1] : !possible ? "Сейчас недоступно" : "Сохранить текущую вещь"}</small></span><b>${fee ? cost(fee) : "−1 ♥"}</b></button>
 <button data-choice="3">Взять припасы · +3 золота</button>
 <details class="compare"><summary>Моё снаряжение</summary>${s.unique != null ? uniqueInfo() : ""}<div>${s.slots
   .concat(s.relics)
   .filter(Boolean)
   .map(
     (x) =>
       "<span>" + art(x.id) + items[x.id][0] + " " + roman[x.l] + "</span>",
   )
   .join("")}</div></details>`,
    {},
    false,
  );
  dialog.classList.add("visit");
  bridgeTrade();
  for (const el of dialog.querySelectorAll("[data-choice]"))
    el.onclick = () => {
      if (!acceptVisit(s, Number(el.dataset.choice))) return;
      dialog.close();
      undo = null;
      sel = -1;
      fx(850);
      draw();
    };
}
function uniqueInfo() {
  const id = s.unique;
  return (
    '<div class="info">' +
    art(id) +
    "<div><strong>" +
    items[id][0] +
    "</strong><small>Уникум · " +
    visitors[(id - 80) >> 1][0] +
    "</small></div></div><p>" +
    items[id][1]() +
    "</p><p>Без оружия эффект переходит на руну в первой ячейке.</p>"
  );
}
function pathCard(k, active) {
  const [name, , partners, effect, run, relic, element, signature, weave] =
    synergies[k];
  const owned = (id) => s.slots.some((x) => x?.id === id) || relicLevel(s, id);
  if (weave)
    return (
      '<section class="recipe ' +
      (active ? "enabled" : "") +
      '"><b>' +
      (active ? "✓ " : "") +
      name +
      "</b><p>" +
      effect +
      "</p></section>"
    );
  if (element != null)
    return (
      '<section class="recipe ' +
      (active ? "enabled" : "") +
      '"><b>' +
      (active ? "✓ " : "") +
      name +
      '</b><div class="ingredients"><span class="' +
      (owned(signature) ? "owned" : "") +
      '">' +
      art(signature) +
      items[signature][0] +
      '</span><span class="' +
      (s.slots.some((x) => x && school(x.id) === element) ? "owned" : "") +
      '">+ ' +
      schools[element] +
      "</span> + " +
      partners
        .map(
          (id) =>
            '<span class="' +
            (owned(id) ? "owned" : "") +
            '">' +
            art(id) +
            items[id][0] +
            "</span>",
        )
        .join("") +
      "</div><p>" +
      effect +
      "</p></section>"
    );
  const sigil = relic
    ? '<span class="' +
      (owned(relic) ? "owned" : "missing") +
      '">' +
      art(relic) +
      items[relic][0] +
      "</span>"
    : "";
  return `<section class="recipe ${active ? "enabled" : ""}"><b>${active ? "✓ " : ""}${name}</b>
 ${run ? '<div class="ingredients"><span>Оружие +</span>' + partners.map((id) => '<span class="' + (owned(id) ? "owned" : "") + '">' + art(id) + items[id][0] + "</span>").join("") + (sigil ? " + " + sigil : "") + "</div>" : ""}
 <p>${run ? effect.slice(effect.indexOf(". ") + 2) : effect}</p></section>`;
}
function browsePaths(initial = -1, subject = -1) {
  stopForInfo();
  const active = links(s);
  const rows = synergies
    .map(([, test, partners, , , relic, element], k) => {
      const enabled = active.some((o) => o.k === k);
      const ready =
        (element == null ||
          s.slots.some((x) => x && school(x.id) === element)) &&
        s.slots.some(
          (x, i) =>
            x &&
            test(x.id) &&
            s.slots.some((y, j) => j !== i && y && partners.includes(y.id)),
        ) &&
        (!relic || relicLevel(s, relic));
      return {
        k,
        mode: enabled ? 0 : ready ? 1 : 2,
        related:
          test(subject) ||
          partners.includes(subject) ||
          relic === subject ||
          element === school(subject),
      };
    })
    .filter((x) => subject < 0 || x.related);
  rows.sort(
    (a, b) =>
      Number(synergies[b.k][7] === subject) -
        Number(synergies[a.k][7] === subject) ||
      a.mode - b.mode ||
      Number(synergies[b.k][7] != null) - Number(synergies[a.k][7] != null),
  );
  modal(
    subject < 0 ? "Связки · " + rows.length : items[subject][0],
    '<p>Поставьте предметы рядом по горизонтали или вертикали. Для именной связки оружию нужны два соседа — руна нужной школы и один из указанных предметов брони. Артефакт действует из своей ячейки.</p><div id="pathTabs"></div><div id="pathRows"></div>',
  );
  const render = (mode) => {
    const tabs = [
      ["Все", -1],
      ["Работают", 0],
      ["Можно собрать", 1],
      ["Искать", 2],
    ];
    $("#pathTabs").innerHTML = tabs
      .map(
        ([name, m]) =>
          '<button data-mode="' +
          m +
          '" class="' +
          (m === mode ? "chosen" : "") +
          '">' +
          name +
          " " +
          rows.filter((r) => m === -1 || r.mode === m).length +
          "</button>",
      )
      .join("");
    for (const el of $("#pathTabs").children)
      el.onclick = () => render(+el.dataset.mode);
    $("#pathRows").innerHTML =
      rows
        .filter((r) => mode < 0 || r.mode === mode)
        .map(
          (r) =>
            pathCard(r.k, r.mode === 0) +
            (r.mode === 1 && !running
              ? '<button class="planLink" data-arrange="' +
                r.k +
                '">Показать расстановку</button>'
              : ""),
        )
        .join("") || "<p>Здесь пока нет связок.</p>";
    for (const button of $("#pathRows").querySelectorAll("[data-arrange]"))
      button.onclick = () => previewArrangement(+button.dataset.arrange);
  };
  render(initial);
}
function swapPreview(i) {
  const copy = { ...s, slots: s.slots.slice() };
  [copy.slots[i], copy.slots[sel]] = [copy.slots[sel], copy.slots[i]];
  const names = (state) => new Set(links(state).map((o) => o.title));
  const before = names(s),
    after = names(copy);
  const gained = [...after].filter((n) => !before.has(n));
  const lost = [...before].filter((n) => !after.has(n));
  return {
    gained,
    lost,
    html:
      [
        ...gained.map((n) => '<div class="plus">+ ' + n + "</div>"),
        ...lost.map((n) => '<div class="minus">− ' + n + "</div>"),
      ].join("") || "Связки сохранятся",
  };
}
function procReport(report) {
  if (!report.procs) return "";
  const ids = [...new Set(links(s).map((z) => z.k))];
  if (s.unique != null) ids.push(-1);
  if (s.pendant != null) ids.push(-s.pendant);
  for (const item of s.relics) if (item) ids.push(-item.id);
  for (const key of Object.keys(report.procs))
    if (armour(-key)) ids.push(Number(key));
  if (!ids.length) return "";
  ids.sort((a, b) => (report.procs[b] || 0) - (report.procs[a] || 0));
  return (
    '<details class="breakdown reactions"><summary>Особые эффекты</summary><p>Срабатывания связок и снаряжения. Бонусы считаются до округления, лимитов и поглощения.</p>' +
    ids
      .map(
        (k) =>
          "<div><span>" +
          reactionName(k) +
          "</span><b>" +
          (report.procs[k] ? "× " + report.procs[k] : "нет") +
          "</b></div>",
      )
      .join("") +
    "</details>"
  );
}
