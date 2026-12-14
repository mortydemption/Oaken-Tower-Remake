// All spatial effects are made from filtered noise, impacts and inharmonic
// resonances. The music bus plays the sampled acoustic arrangement in tools/.
const mix = { music: 42, air: 32, fx: 38 };
for (const key of Object.keys(mix)) {
  const value = storage("rv-" + key, null);
  if (Number.isFinite(value)) mix[key] = Math.min(100, Math.max(0, value));
}
let natureOnly = storage("rv-nature", false);
let buses, master, noise, room, track;
const rand = (a, b) => a + Math.random() * (b - a);
function gain(parent, value = 1) {
  const g = ctx.createGain();
  g.gain.value = value;
  g.connect(parent);
  return g;
}
function levels() {
  if (!master) return;
  master.gain.setTargetAtTime(sound ? 0.85 : 0, ctx.currentTime, 0.035);
  for (const k of Object.keys(mix))
    buses[k].gain.setTargetAtTime(
      k === "music" && natureOnly ? 0 : mix[k] / 100,
      ctx.currentTime,
      0.06,
    );
}
function awaken() {
  if (!window.AudioContext || !sound) return;
  if (ctx) {
    if (ctx.state !== "running") ctx.resume().catch(() => {});
    return;
  }
  ctx = new AudioContext();
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -14;
  limiter.knee.value = 10;
  limiter.ratio.value = 7;
  limiter.connect(ctx.destination);
  master = gain(limiter, 0);
  buses = { music: gain(master), fx: gain(master), air: gain(master) };
  const soften = ctx.createBiquadFilter();
  soften.type = "lowpass";
  soften.frequency.value = 2600;
  soften.Q.value = 0.45;
  buses.fx.disconnect();
  buses.fx.connect(soften).connect(master);
  levels();
  const rate = ctx.sampleRate;
  noise = ctx.createBuffer(1, rate * 5, rate);
  const data = noise.getChannelData(0);
  for (let j = 0; j < data.length; j++) data[j] = Math.random() * 2 - 1;
  const ir = ctx.createBuffer(2, rate * 2, rate);
  for (let ear = 0; ear < 2; ear++) {
    const v = ir.getChannelData(ear);
    for (let i = rate >> 6; i < v.length; i++)
      v[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / v.length, 4);
  }
  room = ctx.createConvolver();
  room.buffer = ir;
  room.connect(gain(buses.fx, 0.26));
  // Independent air currents drift through the stereo field.
  for (const [pan, hz, depth, speed, vol] of [
    [-0.68, 380, 165, 0.064, 0.135],
    [0.62, 510, 240, 0.045, 0.106],
    [0.1, 135, 42, 0.033, 0.18],
    [-0.27, 1900, 500, 0.087, 0.019],
  ]) {
    const source = ctx.createBufferSource(),
      wind = ctx.createBiquadFilter(),
      drift = ctx.createOscillator(),
      space = ctx.createStereoPanner();
    source.buffer = noise;
    source.loop = true;
    source.playbackRate.value = rand(0.76, 1.2);
    space.pan.value = pan;
    wind.type = "bandpass";
    wind.frequency.value = hz;
    wind.Q.value = 1.25;
    drift.frequency.value = speed;
    drift.connect(gain(wind.frequency, depth));
    drift.start();
    source.connect(wind).connect(space).connect(gain(buses.air, vol));
    source.start(0, rand(0, 4));
  }
  // Sparse campfire embers, with more frequent pops in the volcanic chapter.
  function cinders() {
    const ash = s.round >= 9;
    if (sound && mix.air && ctx.state === "running") {
      const src = ctx.createBufferSource(),
        f = ctx.createBiquadFilter(),
        pan = ctx.createStereoPanner();
      f.type = "bandpass";
      f.frequency.value = rand(780, 3100);
      f.Q.value = 1.6;
      pan.pan.value = rand(-0.85, 0.85);
      const now = ctx.currentTime,
        env = gain(buses.air, 0);
      env.gain.setValueAtTime(0, now);
      env.gain.linearRampToValueAtTime(rand(0.016, 0.052), now + 0.002);
      env.gain.exponentialRampToValueAtTime(0.00001, now + rand(0.05, 0.21));
      src.buffer = noise;
      src.connect(f).connect(pan).connect(env);
      src.start(now, rand(0, 3), 0.22);
    }
    setTimeout(
      cinders,
      Math.random() < 0.24 ? rand(45, 180) : rand(450, ash ? 1200 : 3600),
    );
  }
  cinders();
  fetch("grove.mp3")
    .then((r) => r.arrayBuffer())
    .then((raw) => ctx.decodeAudioData(raw))
    .then((buffer) => {
      track = ctx.createBufferSource();
      track.buffer = buffer;
      track.loop = true;
      const fade = gain(buses.music, 0);
      fade.gain.linearRampToValueAtTime(1, ctx.currentTime + 2);
      track.connect(fade);
      track.start();
    })
    .catch(() => {
      if (sound) toast("Фоновая музыка недоступна");
    });
}
document.addEventListener(
  "click",
  (e) => {
    awaken();
    if (
      e.target.closest(
        "button:not(.purchase,#fight,#reroll,#enter,#sound,.togglesound)",
      )
    )
      newSFX("click");
  },
  true,
);
document.addEventListener("keydown", awaken, true);
function transient(
  hz,
  end,
  len,
  vol,
  pan,
  delay = 0,
  attack = 0.005,
  q = 1,
  solid = false,
) {
  const time = ctx.currentTime + delay;
  const spatial = ctx.createStereoPanner();
  spatial.pan.value = pan;
  spatial.connect(buses.fx);
  spatial.connect(room);
  const env = gain(spatial, 0);
  env.gain.setValueAtTime(0, time);
  env.gain.linearRampToValueAtTime(vol, time + attack);
  env.gain.exponentialRampToValueAtTime(0.00001, time + len);
  const src = solid ? ctx.createOscillator() : ctx.createBufferSource();
  let filter = src;
  if (!solid) {
    src.buffer = noise;
    filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.Q.value = q;
    src.connect(filter);
  }
  const variation = rand(0.94, 1.06);
  filter.frequency.setValueAtTime(hz * variation, time);
  filter.frequency.exponentialRampToValueAtTime(end * variation, time + len);
  filter.connect(env);
  src.start(time, ...(solid ? [] : [rand(0, 2)]));
  src.stop(time + len);
}
let recent = -1;
function newSFX(kind = "shuffle") {
  if (!sound || !ctx || !mix.fx) return;
  const tap = (f, pan = 0, delay = 0, v = 0.1) =>
    transient(f, f * 0.35, 0.14, v, pan, delay, 0.002, 1, true);
  switch (kind) {
    case "click":
      tap(360, 0, 0, 0.042);
      transient(1600, 480, 0.085, 0.12, 0);
      break;
    case "shuffle":
      for (let i = 0; i < 4; i++)
        transient(1000 + i * 190, 310, 0.27, 0.16, 0.45, i * 0.052, 0.025);
      break;
    case 850:
      for (let i = 0; i < 3; i++) {
        const d = i * 0.057;
        transient(4800, 1700, 0.14, 0.14, 0.35, d, 0.001, 3);
        for (const f of [1110, 1720])
          transient(f, f * 0.99, 0.29, 0.014, 0.35, d, 0.002, 1, true);
      }
      tap(180, 0.35, 0.14);
      break;
    case "charge":
      if (ctx.currentTime - recent < 0.65) return;
      recent = ctx.currentTime;
      transient(290, 1590, 0.83 / s.speed, 0.14, -0.4, 0.001, 0.48 / s.speed);
      break;
    case "win":
      transient(320, 3100, 1.75, 0.21, 0, 0.15, 0.52);
      transient(3100, 650, 2, 0.095, 0.3, 0.52, 0.1, 4);
      break;
    case "loss":
      transient(155, 38, 1.6, 0.2, 0, 0.14, 0.04, 1, true);
      break;
    default:
      transient(150, 46, 0.85, 0.19, 0, 0, 0.015, 1, true);
      transient(800, 90, 1.2, 0.24, 0, 0, 0.09);
  }
}
const stamps = new Map();
function spellSound(id) {
  if (!ctx || !sound || !mix.fx) return;
  const key = id < 0 ? id : 0,
    now = ctx.currentTime;
  if (now - (stamps.get(key) ?? -1) < 0.16) return;
  stamps.set(key, now);
  const enemy = id === -1,
    dir = enemy ? -1 : 1,
    scale = 1 / Math.sqrt(s.speed);
  const slash = enemy
    ? [1, 2, 4, 6, 9].includes(b.k)
    : weapon(id) && !ranged(id);
  const flight = scale * 0.74 * (enemy ? foeImpact[b.k] : impactTime(id));
  if (id < -1) {
    transient(id === -2 ? 2340 : 940, 570, 0.85, 0.17, -0.43, 0, 0.052, 4);
    transient(440, 1650, 0.69, 0.14, -0.43, 0.05, 0.145, 2);
    return;
  }
  if (selfCasts.has(id)) return;
  const type = enemy
    ? [-1, -1, 2, 3, 1, 3, 0, 1, 0, -1, 1, 0][b.k]
    : school(id);
  transient(
    slash ? 3000 : type === 1 ? 3900 : 960,
    slash ? 380 : 1800,
    flight + 0.21,
    0.21,
    -dir * 0.34,
    0,
    flight * 0.67,
    1.3,
  );
  const thump = enemy
    ? [0, 156, 101, 190, 180, 108, 165, 124, 98, 78, 195, 155][b.k]
    : 170;
  transient(thump, 44, 0.48, 0.14, dir * 0.39, flight, 0.008, 1, true);
  transient(enemy ? 540 : 830, 125, 0.49, 0.38, dir * 0.4, flight);
  if (slash || type === 1) {
    for (const f of [890, 1620])
      transient(f, f * 0.95, 0.46, 0.012, dir * 0.45, flight, 0.001, 1, true);
  } else if (type === 0 || type === 3) {
    for (let i = 0; i < 6; i++)
      transient(
        rand(900, 4300),
        460,
        0.12,
        0.14,
        rand(0.2, 0.65),
        flight + rand(0.01, 0.25),
        0.001,
        2,
      );
  } else if (type === 2) {
    transient(490, 1370, 0.37, 0.19, 0.43, flight, 0.06, 5);
  }
}
function mixer() {
  stopForInfo();
  modal(
    "Звук и музыка",
    '<div class="mix">' +
      Object.entries({ music: "Музыка", air: "Ветер в долине", fx: "Эффекты" })
        .map(
          ([key, name]) =>
            "<label>" +
            name +
            " <output>" +
            mix[key] +
            '%</output><input type="range" data-bus="' +
            key +
            '" value="' +
            mix[key] +
            '"></label>',
        )
        .join("") +
      '</div><p>Зелёная долина · Greensleeves<br>Арфа и виолончели · напев из издания 1859 года</p><button id="nature"></button><button id="muteAll"></button>',
  );
  function refresh() {
    $("#nature").textContent = natureOnly
      ? "Вернуть музыку"
      : "Оставить природу и эффекты";
    $("#nature").ariaPressed = String(natureOnly);
    $("#muteAll").textContent = sound ? "Выключить звук" : "Включить звук";
    $(".togglesound").innerHTML = $("#sound").innerHTML = icon(
      sound ? "sound" : "mute",
    );
    try {
      localStorage.effects = +sound;
    } catch {}
    awaken();
    levels();
  }
  $("#nature").onclick = () => {
    natureOnly = !natureOnly;
    try {
      localStorage["rv-nature"] = JSON.stringify(natureOnly);
    } catch {}
    refresh();
  };
  $("#muteAll").onclick = () => {
    sound = !sound;
    refresh();
  };
  for (const el of dialog.querySelectorAll("input")) {
    el.oninput = () => {
      const key = el.dataset.bus;
      if (key === "music") {
        natureOnly = false;
        try {
          localStorage["rv-nature"] = "false";
        } catch {}
      }
      mix[key] = +el.value;
      el.previousElementSibling.value = el.value + "%";
      try {
        localStorage["rv-" + key] = el.value;
      } catch {}
      sound = true;
      refresh();
    };
    if (el.dataset.bus === "fx") el.onchange = () => newSFX(850);
  }
  refresh();
}
