const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch();
  try {
    const p = await browser.newPage({
      viewport: { width: 360, height: 760 },
      hasTouch: true,
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e));
    await p.goto(process.env.GAME_URL || "http://localhost:4173");
    await p.tap("#enter");
    await p.tap("#class0");
    await p.tap(".slot");
    await p.getByText("Связки предмета", { exact: true }).tap();
    assert((await p.locator("#pathRows .recipe").count()) >= 41);
    await p.tap('[data-mode="0"]');
    assert.equal(await p.locator("#pathRows .recipe").count(), 4);
    await p.tap("#close");
    for (let i = 0; i < 8; i++) {
      await p.evaluate((k) => {
        s = { ...embark(0), guest: k, met: [], round: 3 };
        draw();
      }, i);
      assert(
        await p
          .locator(".visit")
          .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      );
      const choice = i % 2;
      await p.tap('[data-choice="' + choice + '"]');
      assert.equal(await p.evaluate(() => s.unique), 80 + i * 2 + choice);
      await p.tap("#unique");
      assert(await p.locator("dialog .heirloom").isVisible());
      await p.tap("#close");
    }
    await p.tap("#menu");
    await p.getByText("Перенести поход", { exact: true }).tap();
    await p.tap("#load");
    await p.tap("dialog .gold");
    assert.deepEqual(await p.evaluate(() => [s.met, s.unique]), [[7], 95]);
    await p.tap("#catalog");
    await p.tap("#f5");
    assert.equal(await p.locator("#book details").count(), 16);
    await p.tap("#f6");
    assert.equal(await p.locator("#book .recipe").count(), 74);
    await p.tap("#close");
    await p.emulateMedia({ reducedMotion: "reduce" });
    await p.evaluate(() => {
      s = embark(0);
      s.unique = 80;
      draw();
      start();
      clearInterval(timer);
      while (running) step();
    });
    await p.tap(".reactions summary");
    assert.match(await p.innerText(".reactions"), /Рукавица горна/);
    assert.deepEqual(errors, []);
    console.log(
      "All visitors, unique gear, transfer, recipe filters, report OK",
    );
  } finally {
    await browser.close();
  }
})();
