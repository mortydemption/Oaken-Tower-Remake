const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch();
  try {
    const p = await browser.newPage({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });
    const errors = [];
    p.on("pageerror", (e) => {
      errors.push(e);
      console.error(e);
    });
    p.setDefaultTimeout(5500);
    await p.goto(process.env.GAME_URL || "http://localhost:4173");
    await p.tap("#archive");
    assert.equal(await p.locator("[data-preview]").count(), 112);
    const samples = await p.evaluate(() => {
      const cv = document.createElement("canvas");
      cv.width = 320;
      cv.height = 160;
      const c = cv.getContext("2d");
      c.globalCompositeOperation = "lighter";
      const signatures = new Set();
      for (let id = 0; id < 112; id++) {
        for (const element of id < 32 || id >= 48
          ? [school(id)]
          : [-1, 0, 1, 2, 3]) {
          const event = { id, element, lane: 0, angle: 1 };
          let hash = 0;
          for (let t of [0.13, 0.28, 0.44, 0.69, 0.87]) {
            c.clearRect(0, 0, 320, 160);
            drawCast(
              c,
              event,
              t,
              320,
              160,
              selfCasts.has(id) ? 0.2 : 0.29,
              0.76,
            );
            const data = new Uint32Array(
              c.getImageData(0, 0, 320, 160).data.buffer,
            );
            if (!data.some(Boolean)) throw Error(id + " blank at " + t);
            for (let v of data) hash = Math.imul(hash ^ v, 16777619);
          }
          signatures.add(hash);
        }
      }
      return signatures.size;
    });
    assert.equal(samples, 176);
    await p.locator("#book summary").nth(41).tap();
    await p.tap('[data-preview="41"]');
    await p.tap('[data-element="3"]');
    await p.tap(".scrub button");
    await p.locator(".scrub input").evaluate((e) => {
      e.value = 455;
      e.dispatchEvent(new Event("input"));
    });
    const frameBefore = await p
      .locator(".stageView canvas")
      .last()
      .evaluate((c) => c.toDataURL().slice(-4000));
    await p.tap(".resonanceToggle");
    assert.notEqual(
      frameBefore,
      await p
        .locator(".stageView canvas")
        .last()
        .evaluate((c) => c.toDataURL().slice(-4000)),
    );
    await p.screenshot({ path: "/tmp/preview8.jpg" });
    assert.equal(
      await p.locator('[data-element="3"]').getAttribute("aria-pressed"),
      "true",
    );
    await p.tap("#close");
    await p.tap("#enter");
    await p.tap("#class0");
    for (let [width, height] of [
      [320, 568],
      [667, 375],
      [390, 844],
    ]) {
      await p.setViewportSize({ width, height });
      await p.waitForTimeout(180);
      await p.tap("#jump");
      await p.waitForTimeout(750);
      if (width > height) {
        assert(await p.isVisible("#arena"));
        assert(!(await p.isVisible("#shop")));
        assert(await p.isVisible("#slots"));
        assert.equal(await p.evaluate(() => scrollY), 0);
      } else assert(await p.evaluate(() => scrollY > 100));
      await p.screenshot({ path: "/tmp/market8-" + width + ".jpg" });
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      await p.tap("#jump");
      await p.waitForTimeout(750);
      assert(await p.evaluate(() => scrollY < 2));
      if (width > height) assert(await p.isVisible("#shop"));
    }
    await p.tap("#jump");
    await p.waitForTimeout(750);
    await p.tap('[data-buy="0"]');
    await p.tap("#revert");
    assert.equal(await p.evaluate(() => s.gold), 12);
    await p.tap("#fight");
    await p.tap("#speed");
    await p.waitForFunction(() =>
      effects.some((e) => e.id === 32 && e.element === 0),
    );
    await p.tap("#pause");
    await p.screenshot({ path: "/tmp/phonebattle8.jpg" });
    assert(await p.evaluate(() => paused && s.speed === 2));
    await p.tap("#jump");
    await p.waitForSelector('#jump[data-back="true"]');
    await p.waitForTimeout(500);
    await p.tap("#jump");
    await p.waitForFunction(() => scrollY < 2);
    await p.tap("#journal");
    await p.waitForSelector("#events");
    await p.tap("#close");
    await p.emulateMedia({ reducedMotion: "reduce" });
    await p.tap(".slot");
    await p.tap('[data-preview="32"]');
    assert.equal(await p.locator(".scrub button").textContent(), "▷");
    await p.tap("#close");
    assert.deepEqual(errors, []);
    console.log(
      "112 animations, previews, mobile navigation, combat, reduced motion OK",
    );
  } finally {
    await browser.close();
  }
})();
