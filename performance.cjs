// Run alone, on the same browser/host, to compare distributions rather than asserting an FPS.
const { chromium } = require("playwright");
(async () => {
  const browser = await chromium.launch({
    channel: process.env.CHANNEL || "chrome",
  });
  try {
    const page = await browser.newPage({
      viewport: process.env.PHONE
        ? { width: 844, height: 390 }
        : { width: 1440, height: 900 },
      deviceScaleFactor: +process.env.DPR || 2,
    });
    const cdp = await page.context().newCDPSession(page);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const metrics = async () =>
      Object.fromEntries(
        (await cdp.send("Performance.getMetrics")).metrics.map((x) => [
          x.name,
          x.value,
        ]),
      );
    await cdp.send("Performance.enable");
    await page.goto(process.env.GAME_URL || "http://localhost:4173");
    await page.click("#enter");
    await page.click("#class1");
    await page.evaluate(async (atlas) => {
      s.round = 12;
      if (atlas) {
        s.sky = [0, 2, 3];
        skyEmblem = 5;
      }
      s.slots = [32, 0, 31, 39, 52, 19, 21, 14].map((id) => ({ id, l: 3 }));
      s.relics = [64, 66].map((id) => ({ id, l: 3 }));
      s.unique = 82;
      s.speed = 4;
      draw();
      await Promise.all([...sheets.values()].map((img) => img.decode()));
      start();
      b.hp = b.top = b.enemy = b.max = 10000000;
    }, Boolean(process.env.ATLAS));
    await page.waitForTimeout(900);
    const before = await metrics();
    const report = await page.evaluate(
      (duration) =>
        new Promise((resolve) => {
          const frames = [],
            peaks = [];
          let last = performance.now(),
            start = last,
            first = b.turn,
            writes = 0;
          const observer = new MutationObserver(
            (list) => (writes += list.length),
          );
          observer.observe(document.querySelector("#game"), {
            subtree: true,
            childList: true,
            attributes: true,
          });
          function sample() {
            const now = performance.now();
            frames.push(now - last);
            last = now;
            peaks.push(effects.length);
            if (now - start < duration) return requestAnimationFrame(sample);
            observer.disconnect();
            const sorted = frames.slice().sort((a, b) => a - b);
            const q = (p) => +sorted[Math.floor(p * sorted.length)].toFixed(1);
            resolve({
              ms: Math.round(now - start),
              fps: +((1000 * frames.length) / (now - start)).toFixed(1),
              p50: q(0.5),
              p95: q(0.95),
              p99: q(0.99),
              long: frames.filter((x) => x > 40).length,
              peak: Math.max(...peaks),
              ticks: b.turn - first,
              writes,
              enemy: b.enemy,
              stars: b.stars?.counts,
              magic: document.querySelector("#magic").width,
            });
          }
          requestAnimationFrame(sample);
        }),
      Number(process.env.DURATION) || 6800,
    );
    const after = await metrics();
    for (const key of [
      "LayoutCount",
      "RecalcStyleCount",
      "LayoutDuration",
      "ScriptDuration",
      "TaskDuration",
    ])
      report[key] = +(after[key] - before[key]).toFixed(3);
    // Exercise adaptive resolution separately from the timed sample.
    await page.evaluate(() => {
      if (typeof effectDensity !== "function") return;
      clearInterval(timer);
      const state = JSON.stringify([b.turn, b.hp, b.enemy, b.ready]);
      const overlay = document.createElement("canvas");
      effects.length = 0;
      effects.push({}, {}, {});
      Object.assign(magicBudget, {
        previous: 1,
        slow: 0,
        good: 0,
        compact: false,
      });
      let now = 1,
        d;
      for (let i = 0; i < 8; i++) d = effectDensity((now += 40));
      fitLayer(overlay, d);
      if (
        !magicBudget.compact ||
        overlay.width !==
          Math.round(fieldSize.width * Math.min(devicePixelRatio, 1.25))
      )
        throw Error("budget");
      for (let i = 0; i < 150; i++) d = effectDensity((now += 16));
      if (
        magicBudget.compact ||
        d !== Math.min(devicePixelRatio, 2) ||
        state !== JSON.stringify([b.turn, b.hp, b.enemy, b.ready])
      )
        throw Error("recovery");
      effects.length = 0;
    });
    console.log(browser.version(), report, errors.slice(0, 2));
    if (errors.length || report.ticks < 1 || report.peak < 1)
      process.exitCode = 1;
  } finally {
    await browser.close();
  }
})();
