const vows = [
  [
    "Последний караул",
    "После блока +36 урона. Без блока теряет четверть удара.",
  ],
  [
    "Уголь под снегом",
    "Забирает 1 с огня. Следующая ледяная руна получает 44 урона. Без огня −20%.",
  ],
  [
    "Два берега",
    "После срабатывания другого ряда сосед ускоряется на 0,8 с. Сам предмет заряжается на 0,3 с дольше.",
  ],
];
const vowGear = [32, 35, 37, 46, 39];
function vowDamage(g, b, i, n, id) {
  const a = g.sea,
    v = b.sea,
    o = a.vow;
  if (!o) return n;
  const arm = a.slots.findIndex((x) => x?.id === o.id);
  if (arm < 0) return n;
  const proc = () => {
    v.glow = o.type + 1;
    v.honored ??= b.turn;
  };
  if (o.type === 1 && school(id) === 1 && v.ember) {
    v.ember = false;
    proc();
    return n + 44;
  }
  if (i !== arm || o.id !== id) return n;
  if (!o.type) {
    if (v.parry) {
      v.parry = false;
      proc();
      return n + 36;
    }
    return Math.round(n * 0.75);
  }
  if (o.type === 1) {
    if (!b.fire) return Math.round(n * 0.8);
    b.fire = Math.max(0, b.fire - 10);
    v.ember = true;
  } else {
    const j = adjacent(g, i).find((j) => b.ready[j] > b.turn + 1);
    const opposite = b.lastCast.some(
      (t, k) => t > (v.last || 0) && k >= 4 !== i >= 4,
    );
    if (opposite && j != null) {
      b.ready[j] = Math.max(b.turn + 1, b.ready[j] - 8);
      proc();
    }
    b.ready[i] += 3;
    v.last = b.turn;
  }
  return n;
}
onSea("tick", (g, b, hit, notes) => {
  if (b.sea.glow) {
    notes.push("✦ " + vows[b.sea.glow - 1][0]);
    b.sea.glow = 0;
  }
});
onSea("check", (a, check) => {
  if (a.vow) check(inRange(a.vow.type, 0, 2) && vowGear.includes(a.vow.id));
  if (a.gallery)
    check(
      Array.isArray(a.gallery) &&
        a.gallery.length <= 15 &&
        a.gallery.every(
          (r) =>
            inRange(r.type, 0, 2) &&
            inRange(r.hero, 0, 3) &&
            vowGear.includes(r.id) &&
            inRange(r.t, 1, 400) &&
            Array.isArray(r.slots) &&
            r.slots.length === 8 &&
            r.slots.every(
              (x) => !x || (inRange(x.id, 0, 63) && inRange(x.l, 1, 3)),
            ),
        ),
    );
});
onSea("begin", (a) => {
  a.gallery = seaStore()?.gallery || [];
});
onSea("finish", (a, r) => {
  if (!a.vow || !r.state.sea.honored) return;
  const { id, type } = a.vow;
  a.fulfilled = true;
  a.gallery = [
    {
      id,
      type,
      t: r.state.sea.honored,
      hero: a.hero,
      slots: structuredClone(a.slots),
    },
    ...(a.gallery || []).filter((x) => x.id !== id || x.type !== type),
  ].slice(0, 15);
});
function vowPreview(a, id, type) {
  const g = seaGame({ ...a, vow: { id, type } }),
    b = setup(g),
    row = [];
  for (let t = 0; t < 100 && row.length < 2 && b.hp && b.enemy; t++) {
    const e = tick(g, b);
    if (e.fired.some((x) => x.id === id)) row.push(sec(b.turn));
  }
  return row.join(" / ") + " с";
}
onSea("panel", (a, sel) => {
  if (a.vow)
    return (
      '<p class="etch">' +
      art(a.vow.id) +
      vows[a.vow.type][0] +
      (a.fulfilled ? " · ✦" : "") +
      "<small>" +
      vows[a.vow.type][1] +
      "</small></p>"
    );
  if (!a.step || a.sold || a.mode !== "camp") return "";
  const id =
    a.slots[sel]?.id ?? a.slots.find((x) => vowGear.includes(x?.id))?.id;
  if (!vowGear.includes(id)) return "";
  const first = seaRng(a, 71)(3);
  return (
    '<details class="forgeVow"><summary>Гравировка · ' +
    items[id][0] +
    '</summary><small>Одна клятва до конца плавания. Время двух первых ударов в текущем бою.</small><div class="duo">' +
    [first, (first + 1) % 3]
      .map(
        (k) =>
          '<button data-vow="' +
          k +
          '" data-arm="' +
          id +
          '">' +
          vows[k][0] +
          "<small>" +
          vows[k][1] +
          "</small>" +
          vowPreview(a, id, k) +
          "</button>",
      )
      .join("") +
    "</div></details>"
  );
});
onSea("wire", (a, sel, refresh) => {
  dialog.querySelectorAll("[data-vow]").forEach(
    (el) =>
      (el.onclick = () => {
        a.vow = { type: +el.dataset.vow, id: +el.dataset.arm };
        fx(850);
        refresh();
      }),
  );
});
onSea("frame", (a, e) => {
  if (!e.phase?.includes("✦") || !a.vow) return;
  const i = a.slots.findIndex((x) => x?.id === a.vow.id),
    el = dialog.querySelector('[data-tile="' + i + '"]');
  if (!subtle())
    el?.animate(
      [
        { outline: "3px solid #fff7bb", filter: "brightness(1.9)" },
        { outline: "1px solid #c28c43", filter: "brightness(1)" },
      ],
      640,
    );
});
onSea("hub", (a) =>
  a?.gallery?.length
    ? "<details><summary>Зал имён · " +
      a.gallery.length +
      " / 15</summary>" +
      a.gallery
        .map(
          (x, i) =>
            '<button class="etch" data-gallery="' +
            i +
            '">' +
            art(x.id) +
            vows[x.type][0] +
            "<small>" +
            seaHeroes()[x.hero].name +
            " · " +
            items[x.id][0] +
            " · гравировка ожила на " +
            sec(x.t) +
            " с · открыть чертёж</small></button>",
        )
        .join("") +
      "</details>"
    : "",
);
onSea("wireHub", (a) =>
  dialog.querySelectorAll("[data-gallery]").forEach(
    (el) =>
      (el.onclick = () => {
        const x = a.gallery[+el.dataset.gallery];
        designDetails({
          day: vows[x.type][0],
          round: 4,
          hero: x.hero < 3 ? x.hero : undefined,
          layout: x.slots,
          slots: x.slots.filter(Boolean),
          relics: [null, null],
        });
      }),
  ),
);
