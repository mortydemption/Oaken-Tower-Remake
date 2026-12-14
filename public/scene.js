// Ambient and combat layers run at separate rates, with a single pausable clock.
let stillAt = 0,
  held = 0,
  weatherFrame = 0,
  sceneTime = 0;
const sceneNow = () => (stillAt || performance.now()) - held;
const subtle = () =>
  reduce.matches || document.body.classList.contains("subtle");
function haltScene(stopped) {
  if (stopped && !stillAt) stillAt = performance.now();
  if (!stopped && stillAt) {
    held += performance.now() - stillAt;
    stillAt = 0;
    if (effects.length && !animating) {
      animating = true;
      requestAnimationFrame(renderFX);
    }
  }
  for (const animation of [
    ...$("#arena").getAnimations({ subtree: true }),
    ...$("#loadout")
      .getAnimations({ subtree: true })
      .filter((a) => a.id === "trigger"),
  ]) {
    if (stopped) animation.pause();
    else if (animation.playState === "paused") animation.play();
  }
  if (!stopped) weather();
}
function clearStage() {
  effects.length = 0;
  magicBudget.previous = magicBudget.slow = magicBudget.good = 0;
  magicBudget.compact = false;
  $("#reactionStrip").hidden = true;
  $("#reactionStrip")
    .getAnimations()
    .forEach((a) => a.cancel());
  document.querySelectorAll(".chainTrace").forEach((el) => el.remove());
  const c = $("#magic");
  c.getContext("2d").clearRect(0, 0, c.width, c.height);
  haltScene(false);
}
// Read dimensions only when layout changes. Both layers occupy the same field.
const fieldSize = { width: 0, height: 0 };
const fieldObserver = new ResizeObserver(([entry]) => {
  fieldSize.width = entry.contentRect.width;
  fieldSize.height = entry.contentRect.height;
  if (fieldSize.width && (!running || paused)) pose();
});

function fitLayer(canvas, d) {
  const w = fieldSize.width,
    h = fieldSize.height;
  if (!w || !h) return false;
  const width = Math.round(w * d),
    height = Math.round(h * d);
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  return true;
}

// Draw the halo in two broad, translucent passes over one compound path.
// Blurring every line separately is especially expensive on Chrome at 2x DPR.
function luminousStroke(ctx, path) {
  const width = ctx.lineWidth,
    alpha = ctx.globalAlpha;
  for (const [extra, opacity] of [
    [8, 0.08],
    [3, 0.22],
    [0, 1],
  ]) {
    ctx.lineWidth = width + extra;
    ctx.globalAlpha = alpha * opacity;
    if (path) ctx.stroke(path);
    else ctx.stroke();
  }
}
const bits = Array.from({ length: 80 }, (_, i) => ({
  x: Math.random(),
  y: Math.random(),
  a: Math.random() * 6.28,
  d: 0.23 + (0.77 * (i % 11)) / 10,
}));
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && !document.getElementById("game").hidden) weather();
});
function weather() {
  if (weatherFrame) return;
  const canvas = $("#weather"),
    ctx = canvas.getContext("2d");
  function paint() {
    weatherFrame = 0;
    if (stillAt || document.hidden || $("#game").hidden || subtle()) {
      if (subtle()) ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }
    weatherFrame = requestAnimationFrame(paint);
    const time = sceneNow();
    if (time - sceneTime < 40) return;
    sceneTime = time;
    const { width: w, height: h } = fieldSize,
      d = Math.min(devicePixelRatio, 1.5);
    if (!fitLayer(canvas, d)) return;
    const t = time / 1000,
      chapter = chapterNo(s.round),
      ice = chapter === 1,
      ash = chapter === 2;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    // Slow bands of valley fog below the horizon.
    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.translate(
        w * (0.5 + 0.43 * Math.sin(0.12 * t + i * 2)),
        h * (0.68 + 0.05 * Math.cos(i + t * 0.25)),
      );
      ctx.scale(w * 0.62, h * 0.12);
      const fog = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      fog.addColorStop(0, ice ? "#addef334" : ash ? "#ea763623" : "#ffddb020");
      fog.addColorStop(1, "transparent");
      ctx.fillStyle = fog;
      ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();
    }
    for (let i = 0; i < (ice ? 80 : ash ? 58 : 32); i++) {
      const z = bits[i],
        u = t * z.d;
      const y = (z.y + u * (ice ? 0.14 : ash ? 0.17 : 0.072)) % 1;
      const x =
        (1 +
          z.x +
          u * (ice ? 0.071 : 0.041) +
          0.026 * Math.sin(z.a + t * 1.2)) %
        1;
      const r = z.d * (ice ? 2 : ash ? 2.6 : 4);
      ctx.save();
      ctx.translate(x * w, (ash ? 1 - y : y) * h);
      ctx.globalAlpha = (0.31 + 0.5 * z.d) * Math.min(1, 6 * y, 6 * (1 - y));
      ctx.rotate(z.a + u * 2.5);
      ctx.fillStyle = ice
        ? "#ecfaff"
        : ash
          ? i % 2
            ? "#ffae53"
            : "#ffe693"
          : i % 3
            ? "#e4ae4d"
            : "#c87d2c";
      ctx.beginPath();
      ctx.ellipse(
        0,
        0,
        r,
        ice ? r * 0.84 : Math.max(0.25, r * (0.22 + 0.27 * Math.sin(t + z.a))),
        0,
        0,
        Math.PI * 2,
      );
      ctx.fill();
      ctx.restore();
    }
    if (running) {
      const delta = Math.min(
        1,
        ((performance.now() - lastTick) * s.speed) / 100,
      );
      const next = Math.min(...b.ready) - b.turn - delta;
      if (next <= 7 && next >= 0) {
        const i = b.ready.indexOf(Math.min(...b.ready));
        const id = s.slots[i].id,
          element = castSchool(i, id, b.totals[i].casts + 1);
        const color = colors[element] || hue(id);
        circle(
          ctx,
          w * 0.22,
          h * 0.78,
          Math.min(w * 0.115, h * 0.22),
          t,
          1 - next / 7,
          color,
          element,
        );
      }
      if (b.next <= 10) telegraph(ctx, w, h, 1 - (b.next - delta) / 10);
      if (b.next <= 7)
        circle(
          ctx,
          w * 0.78,
          h * 0.8,
          Math.min(w * 0.1, h * 0.18),
          -t,
          1 - (b.next - delta) / 7,
          foeColors[b.k],
        );
    }
  }
  weatherFrame = requestAnimationFrame(paint);
}
function circle(c, x, y, r, time, p, color, element = -1) {
  c.save();
  c.translate(x, y);
  c.scale(0.7 + 0.3 * p, 0.22 + 0.1 * p);
  c.globalCompositeOperation = "lighter";
  c.globalAlpha = 0.18 + p * 0.58;
  c.rotate(time * 1.55);
  c.strokeStyle = color;
  c.lineWidth = 1.8;
  c.beginPath();
  for (const scale of [0.8, 1]) {
    c.moveTo(r * scale, 0);
    c.arc(0, 0, r * scale, 0, Math.PI * 2);
  }
  const teeth = [9, 6, 5, 8][element] || 6;
  for (let i = 0; i < teeth; i++) {
    c.rotate((Math.PI * 2) / teeth);
    if (element === 0) {
      c.moveTo(0.36 * r, 0);
      c.quadraticCurveTo(0.62 * r, 0.23 * r, 0.77 * r, 0);
      c.lineTo(0.44 * r, -0.08 * r);
    } else if (element === 1) {
      c.moveTo(0, 0);
      c.lineTo(0.77 * r, 0);
      c.moveTo(0.38 * r, -0.19 * r);
      c.lineTo(0.58 * r, 0);
      c.lineTo(0.38 * r, 0.19 * r);
    } else if (element === 2) {
      c.moveTo((0.43 + 0.35 * Math.cos(0.25)) * r, 0.35 * r * Math.sin(0.25));
      c.ellipse(0.43 * r, 0, 0.35 * r, 0.16 * r, 0.25, 0, Math.PI * 2);
    } else {
      c.moveTo(0.78 * r, 0);
      c.lineTo(-0.39 * r, 0.675 * r);
    }
  }
  luminousStroke(c);
  c.beginPath();
  for (let i = 0; i < 32; i++) {
    c.rotate(Math.PI / 16);
    c.rect(r * 0.86, 0, r * (i % 4 ? 0.06 : 0.12), 2);
  }
  c.fillStyle = color;
  c.fill();
  c.restore();
}
function revealItem(el, strong = false) {
  if (!el?.isConnected || subtle()) return;
  const count = strong ? 16 : 9;
  for (let i = 0; i < count; i++) {
    const mote = document.createElement("i");
    mote.className = "glint";
    el.append(mote);
    const angle = i * 2.4,
      distance = el.clientHeight * (0.2 + 0.36 * Math.random());
    const x = Math.cos(angle) * distance,
      y = Math.sin(angle) * distance;
    const motion = mote.animate(
      [
        { transform: "scale(.2)", opacity: 0 },
        {
          transform:
            "translate(" + x * 0.35 + "px," + y * 0.35 + "px) scale(1.1)",
          opacity: 1,
          offset: 0.24,
        },
        {
          transform: "translate(" + x + "px," + (y - 18) + "px) scale(.25)",
          opacity: 0,
        },
      ],
      { duration: 450 + Math.random() * 300, delay: i * 7 },
    );
    motion.onfinish = motion.oncancel = () => mote.remove();
  }
}
