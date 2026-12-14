// Frames are sampled from the battle clock, so pausing and speeding up affect
// both the anticipation and recovery poses, including on a throttled tab.
const opponents = [
  null,
  [1, 0],
  [1, 1],
  [4, 0],
  [3, 0],
  [3, 2],
  [2, 0],
  [2, 1],
  [4, 1],
  [1, 2],
  [3, 1],
  [2, 2],
];
const sheets = new Map();
function atlas(key) {
  if (!sheets.has(key)) {
    const img = new Image();
    img.src = key + ".webp";
    img.onload = () => pose(true);
    sheets.set(key, img);
  }
  return sheets.get(key);
}
const bounds = {
  foe1: [
    [0, 0, 125, 111],
    [129, 0, 247, 111],
    [248, 0, 387, 110],
    [387, 0, 510, 111],
    [8, 115, 116, 245],
    [119, 112, 240, 245],
    [228, 136, 384, 244],
    [386, 136, 510, 245],
    [0, 247, 123, 372],
    [124, 247, 224, 372],
    [219, 248, 382, 372],
    [383, 248, 510, 372],
  ],
  foe3: [
    [1, 10, 126, 99],
    [128, 10, 244, 99],
    [244, 10, 386, 99],
    [388, 10, 509, 99],
    [8, 102, 118, 231],
    [121, 100, 242, 231],
    [225, 118, 391, 231],
    [389, 103, 510, 231],
    [9, 234, 122, 378],
    [125, 234, 237, 378],
    [223, 245, 388, 378],
    [389, 235, 509, 378],
  ],
  foe4: Array.from({ length: 8 }, (_, i) => [
    (i % 4) * 127.5,
    i < 4 ? 0 : 124,
    (i % 4) * 127.5 + 127,
    i < 4 ? 123 : 255,
  ]),
};
function frame(el, key, no, force) {
  const img = atlas(key);
  if (!img.naturalWidth || (!force && el.dataset.frame === key + no)) return;
  const c = el.getContext("2d"),
    w = img.naturalWidth / 4,
    box = bounds[key]?.[no];
  let x = w * (no % 4),
    y = w * Math.floor(no / 4),
    sw = w,
    sh = w;
  if (box) {
    const f = img.naturalWidth / 510;
    x = box[0] * f;
    y = box[1] * f;
    sw = (box[2] - box[0]) * f;
    sh = (box[3] - box[1]) * f;
  }
  const unit = el.width / 1.36,
    k = unit / w;
  c.clearRect(0, 0, el.width, el.height);
  c.drawImage(
    img,
    x,
    y,
    sw,
    sh,
    (el.width - sw * k) * 0.5,
    el.height - sh * k,
    sw * k,
    sh * k,
  );
  el.dataset.frame = key + no;
}
// Keep world coordinates separate from CSS so spell anchors never need layout reads.
const actorShift = { hero: 0, enemy: 0 };
function moveActor(el, dx, dy) {
  el.style.transform =
    "translate3d(" +
    dx * fieldSize.width +
    "px," +
    dy * fieldSize.height +
    "px,0)";
}
let loopId = 0,
  lastTick = 0;
function pose(force = false) {
  if (!b || $("#game").hidden) return;
  const hero = $("#hero .actor"),
    enemy = $("#monster .actor");
  const [num, row] = opponents[b.k];
  const t =
    b.turn +
    (running && !paused
      ? Math.min(1, ((performance.now() - lastTick) * s.speed) / 100)
      : 0);
  const last = Math.max(...b.lastCast);
  const next = Math.min(...b.ready) - t;
  const phase = t - last;
  const busy = running && !reduce.matches;
  let index = 0;
  if (busy) {
    if (last && phase + next <= 7)
      index = phase < 1 ? 8 : phase < 2 ? 9 : next > 2 ? 5 : 7;
    else if (last && phase < 4.3)
      index = phase < 1 ? 8 : phase < 2.1 ? 9 : phase < 3.2 ? 10 : 11;
    else if (next <= 8) index = Math.min(7, Math.floor(8 - next) + 1);
  }
  frame(hero, heroes[s.hero ?? 0].atlas, index, force);
  // The paladin crosses the gap during his last wind-up frames, then
  // recovers along the same path. Repeated blows stay within reach.
  const approach =
    s.hero === 1 && busy
      ? Math.max(
          Math.max(0, 1 - next / 3.8) ** 2,
          last ? Math.max(0, 1 - (phase / 4.6) ** 2) : 0,
        )
      : 0;
  const unitWidth = innerWidth <= 680 || widePhone.matches ? 0.4 : 0.28;
  actorShift.hero = approach * 0.3976;
  moveActor(hero, actorShift.hero, -Math.sin(approach * Math.PI) * 0.04);
  const distance = b.next - (t - b.turn),
    elapsed = b.delay - distance;
  const k = b.k;
  let action = 0,
    p = 0;
  if (busy) {
    if (distance < 6 && distance >= 2.6) action = 1;
    if (distance < 2.6) {
      action = 2;
      p = 1 - Math.pow(distance / 2.6, 2);
    }
    if (b.hits && elapsed >= 0 && elapsed < 5) {
      action = elapsed < 1 ? 2 : 3;
      p = 1 - (elapsed / 5) ** 1.65;
    }
  }
  frame(enemy, "foe" + num, row * 4 + action, force);
  // Commit, airborne and recovery poses follow the same battle clock.
  const travel = [
    0, 0.39, 0.19, 0.09, 0.4, 0.045, 0.32, 0.075, 0.04, 0.31, 0.015, 0.21,
  ][k];
  const lift = [0, 6, -2, 5, 13, 6, 12, 6, -3, 2, 4, 10][k];
  const arc = Math.sin(p * Math.PI);
  const wind =
    busy && distance < 6 && distance >= 2.6
      ? Math.sin(((6 - distance) / 3.4) * Math.PI)
      : 0;
  p = [1, 4].includes(k) ? Math.sqrt(p) : [2, 9].includes(k) ? p * p : p;
  actorShift.enemy = wind * 0.09 * unitWidth - travel * p;
  const rise =
    11 +
    ((num === 1 || num === 3) && row === 0 ? 2 : 0) +
    (b.k === 6 || b.k === 11 ? 3 : 0) +
    arc * lift +
    p * ([6, 7, 11].includes(k) ? 5 : 0) +
    wind * (k === 9 ? 6 : -1);
  moveActor(enemy, actorShift.enemy, (12 - rise) / 100);
}
function motionTick() {
  lastTick = performance.now();
  if (loopId || reduce.matches) return;
  function loop() {
    loopId = 0;
    if (!running || paused) {
      pose();
      return;
    }
    pose();
    loopId = requestAnimationFrame(loop);
  }
  loopId = requestAnimationFrame(loop);
}
