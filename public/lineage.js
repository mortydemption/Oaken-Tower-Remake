const sigils = [
  "M20 2L24 15L38 20L24 25L20 38L16 25L2 20L16 15ZM8 8L32 32M32 8L8 32",
  "M20 3L34 9V19Q34 30 20 37Q6 30 6 19V9ZM20 10V30M12 17H28",
  "M3 10L17 16L20 25L23 16L37 10L32 20L20 34L8 20ZM9 16L17 21M31 16L23 21",
];
function crest(i) {
  return (
    '<svg aria-hidden="true" viewBox="0 0 40 40" width="27" height="27" fill="none" stroke="currentColor" stroke-width="1.6"><path d="' +
    sigils[i] +
    '"/></svg>'
  );
}
function showCalling() {
  const el = $("#calling"),
    g = b.gift;
  el.hidden = !g;
  delete el.dataset.flash;
  if (!g) return;
  const spec = g.spec;
  el.style.setProperty("--t", spec.color);
  el.innerHTML =
    crest(s.hero) + "<strong>" + spec.name + "</strong><span></span><b></b>";
  el.onclick = openTalents;
  updateCalling();
}
function updateCalling(event) {
  const g = b.gift;
  if (!g) return;
  const el = $("#calling"),
    spec = g.spec;
  const text = el.querySelector("span"),
    value = el.querySelector("b");
  if (!running) {
    const rank = g.picks.filter((n) => n >= 0).length;
    text.textContent =
      new Set(g.picks.slice(0, rank)).size === 1
        ? spec.paths[g.picks[rank - 1]]
        : "Гибрид";
    value.textContent = "Таланты " + roman[rank] + " ›";
    el.classList.toggle(
      "newRank",
      ranks.includes(s.round) && s.viewedRank !== rank,
    );
    return;
  }
  if (s.hero === 3) {
    const lens = $("#slots .aquaLens");
    if (lens && lens.dataset.memory !== String(g.memory?.id)) {
      lens.dataset.memory = String(g.memory?.id);
      lens.innerHTML = g.memory ? art(g.memory.id) : "";
    }
  }
  const wait = Math.max(0, g.next - b.turn);
  const label = event ? spec.name + " · " + event.damage : spec.resource;
  if (event) el.dataset.flash = b.turn + 13;
  if (event || !(b.turn < +el.dataset.flash))
    setLabel(el.querySelector("strong"), label);
  setLabel(text, wait ? sec(wait) + " с" : "");
  setLabel(value, g.charge + " / " + spec.limit + " ›");
  el.style.setProperty("--fill", (100 * g.charge) / spec.limit + "%");
  if (event && !subtle()) {
    el.animate(
      [{ boxShadow: "inset 0 0 22px " + spec.color }, { boxShadow: "none" }],
      { duration: 480, id: "trigger" },
    );
    castFX(-4, 0, { phase: true, champion: s.hero });
  }
}
function talentAdvice() {
  if (s.hero === 3) return lensText;
  const slots = s.slots,
    ids = slots.filter(Boolean).map((x) => x.id);
  if (s.hero === 0) {
    const n = ids.filter((id) => school(id) >= 0).length;
    return n
      ? "Рун в сборке · " + n + " / школ · " + b.build.schools
      : "Нет рун. Чтобы зажечь искры, добавьте руну";
  }
  if (s.hero === 1)
    return (
      "Броня · " +
      ids.filter(armour).length +
      " / оружие · " +
      ids.filter(weapon).length
    );
  const rows = slots.slice(0, 4).some(Boolean) && slots.slice(4).some(Boolean);
  return (
    "Дальний бой · " +
    ids.filter(ranged).length +
    " / " +
    (rows ? "оба ряда активны" : "заполните оба ряда для смены")
  );
}
function openTalents() {
  stopForInfo();
  const g = b.gift;
  if (!g) return;
  const spec = g.spec,
    h = heroes[s.hero],
    rank = g.picks.filter((n) => n >= 0).length;
  const initial = s.talents || [0, 0, 0];
  let choices = initial.slice(),
    tab = rank - 1;
  if (!running) {
    s.viewedRank = rank;
    save();
    $("#calling").classList.remove("newRank");
  }
  const before = running ? null : practice(s);
  modal(
    h.name + " · " + h.role,
    '<div id="talentTree" style="--t:' +
      spec.color +
      '"><div class="giftName">' +
      crest(s.hero) +
      spec.name +
      " · " +
      g.charge +
      "/" +
      spec.limit +
      "</div><div>" +
      spec.rule +
      "</div><details><summary>" +
      spec.base +
      " · раз в 2,6 с или реже</summary>" +
      spec.hint +
      " " +
      h.skill +
      ". Щит от брони · " +
      Math.round(guardRate(b.build.gear) * 100) +
      "%. После заполнения шкалы умение сработает автоматически, как только закончится перезарядка.</details>" +
      (running
        ? "<p>За бой · ×" +
          g.count +
          " · урон " +
          g.damage +
          " · щит " +
          g.guard +
          " · лечение " +
          g.heal +
          "</p>"
        : "<small>" +
          talentAdvice() +
          ".<br>По одному таланту на ступень. Меняйте их бесплатно до боя или выбирайте заранее.</small>") +
      '<div id="ranks"></div><div id="talentList"></div><div id="choiceStats"></div></div>' +
      (running ? "" : '<button id="learn" class="gold"></button>'),
  );
  function render() {
    $("#ranks").innerHTML = ranks
      .map(
        (r, i) =>
          '<button data-rank="' +
          i +
          '" aria-pressed="' +
          (tab === i) +
          '">' +
          (i + 1) +
          " · " +
          (i >= rank ? "с " + r + " раунда" : spec.paths[choices[i]]) +
          "</button>",
      )
      .join("");
    $("#talentList").innerHTML = spec.tiers[tab]
      .map(
        ([title, desc], i) =>
          '<button data-talent="' +
          i +
          '" aria-pressed="' +
          (choices[tab] === i) +
          '" ' +
          (running ? "disabled" : "") +
          "><b>" +
          spec.paths[i] +
          " · " +
          title +
          "</b><span>" +
          desc +
          "</span></button>",
      )
      .join("");
    for (const el of dialog.querySelectorAll("[data-rank]"))
      el.onclick = () => {
        tab = +el.dataset.rank;
        render();
      };
    if (running) {
      $("#choiceStats").textContent = "Изменить таланты можно между боями.";
      return;
    }
    for (const el of dialog.querySelectorAll("[data-talent]"))
      el.onclick = () => {
        choices[tab] = +el.dataset.talent;
        render();
      };
    const after = practice({ ...s, talents: choices });
    const diff = (v, base) =>
      v + (v === base ? "" : " (" + (v > base ? "+" : "") + (v - base) + ")");
    $("#choiceStats").textContent =
      tab >= rank
        ? "Выбор вступит в силу в раунде " + ranks[tab] + "."
        : "Полигон · 15 с · урон " +
          diff(after.total, before.total) +
          " · щит " +
          diff(after.guard, before.guard);
    const changed = initial.some((n, i) => choices[i] !== n);
    $("#learn").textContent = changed ? "Сохранить таланты" : "Готово";
    $("#learn").onclick = () => {
      dialog.close();
      if (changed) {
        takeSnapshot();
        s.talents = choices;
        draw();
        toast("Таланты сохранены");
      }
    };
  }
  render();
}
// Use the combat clock so pausing, speed and reduced motion match item effects.
const paladinSign = new Path2D(sigils[1]);
function giftFX(ctx, e, t, w, h, end) {
  const i = e.champion,
    color = callings[i].color,
    x = w * end,
    y = h * 0.57;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.beginPath();
  ctx.globalAlpha = Math.sin(Math.PI * t);
  ctx.lineWidth = 1.8;
  const line = (x1, y1, x2, y2) => {
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
  };
  if (i === 3) {
    for (let n = 0; n < 3; n++) {
      ctx.beginPath();
      ctx.ellipse(
        x,
        y,
        (0.15 + t * 0.31) * h,
        (0.04 + t * 0.09) * h,
        n * 1.05 + t,
        0,
        2 * Math.PI,
      );
      ctx.stroke();
    }
  } else if (i === 1) {
    ctx.translate(w * 0.23, y);
    ctx.scale(h / 150, h / 150);
    for (let j = 0; j < 2; j++) {
      ctx.save();
      ctx.scale(1 + j * t, 1 + j * t);
      ctx.translate(-20, -20);
      luminousStroke(ctx, paladinSign);
      ctx.restore();
    }
  } else {
    for (let j = -2; j <= 2; j++) {
      const p = Math.min(1, Math.max(0, t * 1.55 - Math.abs(j) * 0.14));
      const px = i === 0 ? x - h * 0.31 + j * h * 0.08 : w * 0.22,
        py = i === 0 ? -10 : y + j * h * 0.05;
      const trace = (u) => [
        px + (x - px) * u,
        py + (y - py) * u + Math.sin(u * Math.PI) * j * h * 0.085,
      ];
      const [a, b] = trace(p);
      line(...trace(Math.max(0, p - 0.22)), a, b);
      line(a - 4, b, a + 4, b);
      line(a, b - 4, a, b + 4);
    }
    luminousStroke(ctx);
  }
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  if (t > 0.5) {
    ctx.globalAlpha = 2 * (1 - t);
    ctx.beginPath();
    ctx.arc(x, y, (t - 0.5) * h * 0.48, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}
