// The reflected edge is horizontal only. Gear, marks and cooldowns stay put.
function floodEdges(g, i) {
  const out = [i - 1, i + 1, i ^ 4].filter(
    (j) =>
      g.slots[j] &&
      (j === (i ^ 4) || i >> 2 === j >> 2) &&
      !((i === 1 && j === 2) || (i === 2 && j === 1)),
  );
  if (i === 1 && g.slots[3]) out.push(3);
  if (i === 3 && g.slots[1]) out.push(1);
  return out;
}
function riseWater(g, b) {
  const t = b.turn;
  if (t !== 28 && t !== 78) return;
  g.flood = t === 28;
  b.build.buffs = prepareBuild(g).buffs;
}
function tideReport(a) {
  const g = seaGame(a),
    before = links(g),
    after = links({ ...g, flood: true });
  const show = (x, y) =>
    x
      .filter((z) => !y.some((v) => v.k === z.k && v.i === z.i))
      .map((z) => z.title)
      .join(", ") || "—";
  return (
    '<div class="tideReport">2,8–7,8 с · №2 теряет №3 и отражается к №4. Вертикаль сохраняется.<small>− ' +
    show(before, after) +
    " · + " +
    show(after, before) +
    "</small>На 7,8 с · 60 урона. Активируйте оба ряда с 5,8 с до звона или накопите щит.</div>"
  );
}
function cathedralArt() {
  const spire = (x, y, scale) =>
    '<g transform="translate(' +
    x +
    " " +
    y +
    ") scale(" +
    scale +
    ')"><path d="M-16 150V45L-11 33L0 -7L11 33L16 45V150Z" fill="url(#abbeyStone)" stroke="#947854"/><path d="M0 -16V16M-5 -10H5M-19 47H19M-18 89H18M-20 123H20" stroke="#ffdb93" stroke-width="2"/><path d="M-6 81V60L0 51L6 60V81ZM-6 117V102L0 95L6 102V117" fill="#ffda91" stroke="#432f25" stroke-width="3"/></g>';
  const chain = (x, dx) =>
    Array.from(
      { length: 12 },
      (_, i) =>
        '<ellipse cx="' +
        (x + i * dx) +
        '" cy="' +
        (48 + i * 9) +
        '" rx="' +
        (i % 2 ? 2 : 5) +
        '" ry="7" stroke="#c4a575" stroke-width="2" fill="none"/>',
    ).join("");
  return (
    '<svg class="cathedral" viewBox="0 0 560 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="abbeyStone"><stop stop-color="#111e31"/><stop offset=".62" stop-color="#59443d"/><stop offset="1" stop-color="#191724"/></linearGradient><radialGradient id="abbeyMist"><stop stop-color="#fff1b1"/><stop offset=".47" stop-color="#f7b371"/><stop offset="1" stop-color="#7996aa" stop-opacity="0"/></radialGradient></defs><circle cx="397" cy="85" r="130" fill="url(#abbeyMist)"/><circle cx="397" cy="85" r="68" stroke="#ffdf95" fill="none" stroke-dasharray="1 6" stroke-width="7"/><g class="keeper"><path d="M237 197L268 96L340 78L353 39L396 -8L429 21L454 80L527 92L556 199Z" fill="url(#abbeyStone)" stroke="#c48656" stroke-width="3"/><path d="M357 59L393 14L430 58L423 86L394 115L365 85Z" fill="#101823"/><path d="M349 59L395 4L437 60L426 52L396 30L360 64ZM350 74L383 108L379 130L329 87ZM442 71L413 108L417 130L466 85Z" fill="#737875" stroke="#ebbb78"/><path d="M368 63L385 66M403 66L420 63" stroke="#bcffff" stroke-width="4"/><path d="M265 138L287 87L316 80L344 132M451 121L478 87L504 94L534 144" stroke="#bc9553" stroke-width="6" fill="none"/></g><g class="belfry">' +
    chain(297, 1) +
    chain(492, -1) +
    spire(310, 92, 0.8) +
    spire(479, 92, 0.8) +
    spire(342, 83, 1.15) +
    spire(446, 83, 1.15) +
    spire(394, 102, 1.4) +
    '<g class="clapper"><path d="M366 169Q374 161 376 139Q392 111 412 139Q414 161 422 169Z" fill="#ce9950" stroke="#f9dca3" stroke-width="3"/><circle cx="394" cy="175" r="7" fill="#ffe8ac"/></g></g><path class="seaLevel" d="M0 164Q83 139 172 167T345 170T560 167V260H0Z" fill="#177482cf" stroke="#96f3e3" stroke-width="3"/></svg>'
  );
}
function churchBattle(h = 0) {
  const a = seaNew(h);
  a.step = 3;
  a.route = 2;
  a.practice = true;
  a.cathedral = true;
  a.coins = 4;
  a.contract = 0;
  a.slots[2] = { id: 5, l: 2 };
  a.slots[5] = { id: 9, l: 2 };
  seaCamp(a);
}
onSea(
  "hub",
  () =>
    '<details><summary>Собор под водой · свободный бой</summary><p>Карта и награды не меняются. Выберите героя.</p><div class="duo">' +
    heroes
      .map((h, i) => '<button data-abbey="' + i + '">' + h.name + "</button>")
      .join("") +
    "</div></details>",
);
onSea("wireHub", () =>
  dialog
    .querySelectorAll("[data-abbey]")
    .forEach((el) => (el.onclick = () => churchBattle(+el.dataset.abbey))),
);
onSea("place", (a) =>
  a.cathedral && a.step === 3 ? "Собор под водой" : undefined,
);
onSea("scene", (a) => (a?.cathedral ? cathedralArt() : ""));
onSea("panel", (a) =>
  a.cathedral
    ? tideReport(a) +
      (a.practice && a.mode !== "camp" ? btn("abbeyRetry", "Ещё раз") : "")
    : "",
);
onSea("wire", (a) => {
  if ($("#abbeyRetry")) $("#abbeyRetry").onclick = () => churchBattle(a.hero);
});
onSea("setup", (g, b) => {
  if (!g.sea.cathedral) return;
  b.k = 1;
  b.max = b.enemy = 1450;
  b.atk = 46;
  b.sea.next = Infinity;
  b.sea.trick = null;
  b.sea.rows = 0;
});
function lastBell(g, b, events, notes) {
  const t = b.turn;
  if (t === 1) notes.push("Отлив · следите за №2 и №4");
  if (t === 28) notes.push("Подъём · связь №2 и №4");
  if (t === 58) notes.push("Смотритель тянет цепи · два ряда за 2 с");
  if (t >= 58 && t < 78) for (const x of events) b.sea.rows |= x.i < 4 ? 1 : 2;
  if (t === 78) {
    const hit = b.sea.rows === 3 ? 0 : 60,
      block = Math.min(hit, b.shield);
    b.shield -= block;
    b.hp = Math.max(0, b.hp - hit + block);
    notes.push(
      hit
        ? "Последний звон · щит " + block + " · урон " + (hit - block)
        : "Звон сорван обоими рядами",
    );
  }
}
onSea("frame", (a, e, scene) => {
  if (!a.cathedral) return;
  scene.classList.toggle("flooded", e.t >= 28 && e.t < 78);
  if (e.t === 58) scene.classList.add("tolling");
  if (e.t === 78) scene.classList.remove("tolling");
  if (e.t === 28 || e.t === 78)
    for (const j of [1, 3])
      dialog
        .querySelector('[data-tile="' + j + '"]')
        .classList.toggle("reflected", e.t === 28);
});
