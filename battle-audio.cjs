const { webkit, chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await (process.env.WEBKIT ? webkit : chromium).launch();
  try {
    const p = await browser.newPage();
    const errors = [];
    p.on("pageerror", (err) => errors.push(err.message));
    await p.goto(process.env.GAME_URL || "http://localhost:4173");
    await p.click(".togglesound");
    await p.waitForFunction(
      () => battleBank && track && ctx.state === "running",
    );
    const metrics = await p.evaluate(async () => {
      const meter = (node) => {
        const a = ctx.createAnalyser();
        a.fftSize = 4096;
        node.connect(a);
        const x = new Float32Array(a.fftSize);
        return () => {
          a.getFloatTimeDomainData(x);
          return Math.max(...x.map(Math.abs));
        };
      };
      const hits = meter(buses.battle),
        total = meter(master),
        music = meter(buses.music);
      const peaks = [],
        wait = (ms) => new Promise((r) => setTimeout(r, ms));
      let peak = 0,
        voices = 0,
        bg = 0;
      for (let i = 0; i < cueNames.length; i++) {
        const raw = battleBank.getChannelData(0),
          rate = battleBank.sampleRate;
        if (
          !raw.subarray(i * rate, (i + 1) * rate).some((n) => Math.abs(n) > 0.1)
        )
          throw Error("silent cue " + i);
      }
      for (let i = 1; i <= 11; i++) {
        spellSound(-1, { foe: i, special: true, counter: i === 4 });
        spellSound(31 + i, { element: i % 4 });
        spellSound((i * 4) % 16, {}, 1);
        let max = 0;
        for (let j = 0; j < 11; j++) {
          await wait(40);
          max = Math.max(max, hits());
          peak = Math.max(peak, total());
          bg = Math.max(bg, music());
          voices = Math.max(voices, combatVoices.size);
        }
        peaks.push(max);
      }
      s.speed = 4;
      for (let i = 0; i < 32; i++) {
        spellSound(i);
        spellSound(32 + (i % 16), { element: i % 4 });
        spellSound(-1, { foe: 1 + (i % 11) });
        voices = Math.max(voices, combatVoices.size);
        await wait(25);
        peak = Math.max(peak, total());
      }
      quietBattle();
      await wait(300);
      const slider = $('[data-bus="battle"]');
      slider.value = 0;
      slider.dispatchEvent(new Event("input"));
      await wait(500);
      spellSound(32);
      return {
        peak,
        bg,
        min: Math.min(...peaks),
        voices,
        muted: hits(),
        remaining: combatVoices.size,
        stored: localStorage["rv-battle"],
      };
    });
    console.log(metrics);
    assert(
      metrics.peak < 1 &&
        metrics.bg > 0.001 &&
        metrics.min > 0.004 &&
        metrics.voices <= 16 &&
        metrics.remaining === 0 &&
        metrics.muted < 0.001 &&
        metrics.stored === "0",
    );
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})();
