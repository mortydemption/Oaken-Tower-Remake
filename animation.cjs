const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch();
  try {
    const p = await browser.newPage({ viewport: { width: 1366, height: 790 } });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e));
    await p.goto(process.env.GAME_URL || "http://localhost:4173");
    await p.click(".togglesound");
    await p.waitForFunction(() => track?.buffer?.duration > 280);
    await p.click("#muteAll");
    assert(await p.evaluate(() => !sound));
    await p.click("#muteAll");
    await p.locator('[data-bus="music"]').press("ArrowLeft");
    await p.click("#close");
    await p.click("#enter");
    await p.click("#class1");
    await p.waitForSelector('[data-frame="knight0"]');
    await p.reload();
    assert.equal(await p.evaluate(() => mix.music), 54);
    await p.click("#sound");
    await p.click("#close");
    await p.waitForFunction(() => track && ctx.state === "running");
    const rms = await p.evaluate(async () => {
      const analyser = ctx.createAnalyser();
      master.connect(analyser);
      await new Promise((resolve) => setTimeout(resolve, 3200));
      const data = new Float32Array(analyser.fftSize);
      analyser.getFloatTimeDomainData(data);
      analyser.disconnect();
      return Math.sqrt(data.reduce((sum, v) => sum + v * v, 0) / data.length);
    });
    assert(rms > 0.0001 && rms < 0.5);
    console.log("Audio RMS", rms);
    for (const hero of [0, 1, 2]) {
      await p.evaluate(async (hero) => {
        s = embark(hero);
        draw();
        await atlas(heroes[hero].atlas).decode();
        start();
        clearInterval(timer);
      }, hero);
      const frames = await p.evaluate(() => {
        const unique = new Set();
        for (let i = 0; i < 50; i++) {
          step();
          pose();
          unique.add(document.querySelector("#hero .actor").dataset.frame);
        }
        running = false;
        return [...unique];
      });
      console.log(hero, frames);
      assert(frames.length >= 9);
    }
    await p.evaluate(async () => {
      for (let i = 1; i <= 4; i++) await atlas("foe" + i).decode();
    });
    for (let k = 1; k <= 11; k++) {
      const count = await p.evaluate((k) => {
        b.k = k;
        running = true;
        const frames = new Set();
        for (const next of [9, 5, 1, 30]) {
          b.hits = next === 30 ? 1 : 0;
          b.next = next;
          b.delay = 32;
          pose();
          frames.add(document.querySelector("#monster .actor").dataset.frame);
        }
        running = false;
        return frames.size;
      }, k);
      assert.equal(count, 4);
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})();
