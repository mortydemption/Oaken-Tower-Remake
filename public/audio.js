// Separate music, environmental, interface and combat buses.
const mix = { music: 42, air: 32, fx: 38 };
for (const key of Object.keys(mix)) {
  const value = storage("rv-" + key, null);
  if (Number.isFinite(value)) mix[key] = Math.min(100, Math.max(0, value));
}
const battleLevel = storage("rv-battle", null);
mix.battle = Number.isFinite(battleLevel)
  ? Math.max(0, Math.min(100, battleLevel))
  : mix.fx;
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
    loadBattle();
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
  buses = {
    music: gain(master),
    fx: gain(master),
    air: gain(master),
    battle: gain(master),
  };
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
  setupBattle();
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
        "button:not(.purchase,#fight,#reroll,#enter,#sound,.togglesound,#listen button)",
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
// One mono sprite, one second per cue. Offsets are seconds, independent of iOS sample rate.
const cueNames = [
  "sweep",
  "heavy",
  "string",
  "flare",
  "pull",
  "shadow",
  "steel",
  "crush",
  "wood",
  "stone",
  "edge",
  "block",
  "bite",
  "fire",
  "ice",
  "sap",
  "rift",
  "snarl",
  "roar",
  "wing",
  "bloom",
  "gust",
  "roots",
  "veil",
];
const combatVoices = new Set(),
  lastCue = new Map();
let battleBank, loadingBank, battleDry, battleSend;
function loadBattle() {
  if (battleBank || loadingBank) return;
  loadingBank = fetch("combat.mp3")
    .then((r) => {
      if (!r.ok) throw Error("combat.mp3");
      return r.arrayBuffer();
    })
    .then((bytes) => ctx.decodeAudioData(bytes))
    .then((buf) => {
      if (buf.duration >= cueNames.length - 0.05) battleBank = buf;
    })
    .catch(() => {})
    .finally(() => (loadingBank = null));
}
function setupBattle() {
  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -16;
  compressor.knee.value = 13;
  compressor.ratio.value = 3;
  compressor.attack.value = 0.007;
  compressor.release.value = 0.18;
  const tone = ctx.createBiquadFilter();
  tone.type = "lowpass";
  tone.frequency.value = 6100;
  tone.Q.value = 0.48;
  tone.connect(compressor).connect(buses.battle);
  battleDry = gain(tone, 0.84);
  const hall = ctx.createConvolver();
  hall.buffer = room.buffer;
  hall.connect(gain(tone, 0.17));
  battleSend = hall;
  loadBattle();
}
function quietBattle() {
  if (!ctx) return;
  const now = ctx.currentTime;
  for (const voice of combatVoices) {
    voice.env.gain.cancelScheduledValues(now);
    voice.env.gain.setTargetAtTime(0, now, 0.009);
    voice.src.stop(now + 0.04);
  }
  lastCue.clear();
}
function cue(name, pan, delay, volume, rate = 1, priority = false) {
  const now = ctx.currentTime,
    at = now + delay;
  const index = cueNames.indexOf(name);
  if (index < 0 || !battleBank) return;
  const key = name + (pan < 0 ? "L" : "R");
  if (Math.abs(at - (lastCue.get(key) ?? -1)) < 0.085) return;
  // Reserve headroom for enemy telegraphs when several cooldowns coincide.
  if (combatVoices.size >= (priority ? 16 : 12)) return;
  lastCue.set(key, at);
  const src = ctx.createBufferSource(),
    space = ctx.createStereoPanner(),
    env = ctx.createGain();
  src.buffer = battleBank;
  const speed = rate * rand(0.945, 1.055);
  src.playbackRate.value = speed;
  space.pan.value = pan;
  const level =
    (volume * rand(0.92, 1)) / Math.sqrt(1 + 0.16 * combatVoices.size);
  const length = Math.min(0.96 / speed, 0.94 / Math.sqrt(s.speed || 1));
  env.gain.setValueAtTime(0, at);
  env.gain.linearRampToValueAtTime(level, at + 0.003);
  env.gain.setValueAtTime(level, at + length * 0.72);
  env.gain.linearRampToValueAtTime(0, at + length);
  src.connect(env).connect(space);
  space.connect(battleDry);
  space.connect(battleSend);
  const voice = { src, env };
  combatVoices.add(voice);
  src.onended = () => {
    combatVoices.delete(voice);
    src.disconnect();
    env.disconnect();
    space.disconnect();
  };
  src.start(at, index, 0.97);
  src.stop(at + length);
}
const weaponCues = [
  ["sweep", "steel", 1],
  ["heavy", "crush", 0.92],
  ["sweep", "edge", 1.28],
  ["string", "wood", 1],
  ["sweep", "wood", 0.94],
  ["heavy", "stone", 0.83],
  ["sweep", "edge", 1.13],
  ["string", "bite", 0.81],
  ["heavy", "crush", 0.75],
  ["sweep", "steel", 1.19],
  ["sweep", "steel", 1.09],
  ["sweep", "stone", 1.42],
  ["heavy", "steel", 0.89],
  ["heavy", "crush", 1.07],
  ["pull", "wood", 0.83],
  ["heavy", "steel", 0.76],
];
const foeCues = [
  null,
  ["snarl", "bite", 1.14],
  ["pull", "roots", 0.85],
  ["shadow", "rift", 1.18],
  ["snarl", "ice", 1.3],
  ["veil", "rift", 0.74],
  ["wing", "edge", 1.04],
  ["roar", "gust", 0.83],
  ["flare", "stone", 0.8],
  ["heavy", "stone", 0.73],
  ["gust", "ice", 0.84],
  ["wing", "fire", 1.15],
];
const elemental = ["fire", "ice", "sap", "rift"];
function spellSound(id, style = {}, lane = 0) {
  if (
    !sound ||
    !ctx ||
    !mix.battle ||
    document.hidden ||
    ctx.state !== "running"
  )
    return;
  const enemy = id === -1,
    k = style.foe || b?.k;
  const flight =
    (0.74 * (enemy ? foeImpact[k] : impactTime(id))) / Math.sqrt(s.speed || 1);
  if (!battleBank) {
    // A soft, unpitched hit until decoding finishes or if the network drops.
    if (loadingBank || ctx.currentTime - (lastCue.get("fallback") ?? -1) < 0.2)
      return;
    lastCue.set("fallback", ctx.currentTime);
    const src = ctx.createBufferSource(),
      f = ctx.createBiquadFilter(),
      env = gain(buses.battle, 0);
    src.buffer = noise;
    f.frequency.value = enemy ? 510 : 920;
    src.connect(f).connect(env);
    const t = ctx.currentTime + flight;
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(0.27, t + 0.009);
    env.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    src.start(t, 0, 0.23);
    return;
  }
  if (id === -2 || id === -3)
    return cue(id === -2 ? "block" : "bloom", -0.3, 0, 0.29);
  if (id === -4 || id === -5) {
    const name =
      id === -5 ? "veil" : ["rift", "block", "string", "veil"][style.champion];
    cue(name, -0.25, 0, 0.48, 0.84, true);
    return;
  }
  if (enemy) {
    const [launch, hit, rate] = foeCues[k];
    if (style.phase) {
      cue("roar", 0.28, 0, 0.56, 0.78, true);
      return;
    }
    const special = style.special !== false;
    cue(special ? launch : "sweep", 0.32, 0, special ? 0.53 : 0.34, rate, true);
    cue(
      special ? hit : "bite",
      -0.32,
      flight,
      style.counter ? 0.37 : 0.68,
      rate,
      true,
    );
    if (style.counter) cue("block", -0.28, flight, 0.33, 1.1, true);
    return;
  }
  if (selfCasts.has(id)) return; // shield and heal are emitted once per tick
  const element = style.element ?? school(id),
    level = lane ? 0.34 : 0.59;
  if (id === 57) return cue("edge", 0.24, flight, 0.32, 0.89);
  if (weapon(id)) {
    const [launch, hit, rate] = weaponCues[id - 32];
    if (!lane) cue(launch, -0.32, 0, 0.36, rate);
    cue(hit, 0.31, flight, level, rate);
    if (id === 41) cue("edge", 0.25, flight + 0.105, 0.31, 1.21);
    if (element >= 0 && !lane)
      cue(
        elemental[element],
        0.24,
        flight + 0.018,
        style.resonant ? 0.39 : 0.27,
        0.91,
      );
  } else if (element >= 0) {
    const rate = [1.13, 0.96, 0.86, 1.04][id % 4];
    if (!lane)
      cue(["flare", "gust", "pull", "veil"][element], -0.31, 0, 0.29, rate);
    cue(
      elemental[element],
      0.29,
      flight,
      level * (style.resonant ? 1.15 : 1),
      rate,
    );
    if (style.storm || style.echo)
      cue("rift", 0.15, flight + 0.144, 0.24, 1.21);
  }
}
function mixer() {
  stopForInfo();
  modal(
    "Звук и музыка",
    '<div class="mix">' +
      Object.entries({
        music: "Музыка",
        air: "Ветер в долине",
        battle: "Атаки и заклинания",
        fx: "Интерфейс",
      })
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
      '</div><div id="listen"><button>Клинок</button><button>Огонь</button><button>Лёд</button><button>Дракон</button></div><p>Зелёная долина · Greensleeves<br>Арфа и виолончели · напев из издания 1859 года</p><button id="nature"></button><button id="muteAll"></button>',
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
  dialog.querySelectorAll("#listen button").forEach((button, index) => {
    button.onclick = async () => {
      if (!sound || !mix.battle)
        return toast("Включите звук и прибавьте громкость атак");
      if (loadingBank) await loadingBank;
      if (!button.isConnected || !dialog.open) return;
      if (!battleBank) return toast("Звуки боя ещё не загружены");
      quietBattle();
      spellSound([32, 0, 4, -1][index], index === 3 ? { foe: 7 } : {});
    };
  });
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
    if (el.dataset.bus === "battle")
      el.onchange = () => spellSound(32, { element: 1 });
    if (el.dataset.bus === "fx") el.onchange = () => newSFX(850);
  }
  refresh();
}

document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    quietBattle();
    if (navigator.maxTouchPoints && running && !paused) $("#pause")?.click();
  } else if (sound && ctx?.state === "interrupted") awaken();
});
