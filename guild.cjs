const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch();
  try {
    const p = await browser.newPage({
      viewport: { width: 375, height: 812 },
      hasTouch: true,
      reducedMotion: "reduce",
    });
    const errors = [];
    p.on("pageerror", (e) => {
      console.log(e);
      errors.push(e);
    });
    p.setDefaultTimeout(9000);
    await p.goto(process.env.GAME_URL || "http://localhost:4173");
    await p.tap("#enter");
    await p.tap("#class0");
    await p.tap("#sound");
    await p.tap("#nature");
    await p.tap("#close");
    await p.tap("#practice");
    const old = await p.evaluate(() => JSON.stringify(s));
    await p.tap("#pin");
    assert.equal(await p.evaluate(() => JSON.stringify(s)), old);
    await p.tap('[data-buy="0"]');
    await p.tap('[data-buy="1"]');
    await p.tap("#practice");
    await p.screenshot({ path: "/tmp/rv6/training.jpg" });
    assert((await p.locator(".training polyline").count()) === 2);
    await p.tap("#close");
    await p.tap("#hunt");
    await p.screenshot({ path: "/tmp/rv6/hunt.jpg" });
    await p.tap('[data-hunt="0"]');
    await p.reload();
    assert(await p.evaluate(() => s.hunt === 0 && natureOnly && b.armor > 0));
    await p.tap("#fight");
    await p.evaluate(() => {
      clearInterval(timer);
      while (running) step();
    });
    assert.equal(await p.evaluate(() => s.stage), "reward");
    await p.tap("dialog .gold");
    assert.deepEqual(
      await p.evaluate(() => [s.round, s.bounties, s.gold]),
      [2, 1, 14],
    );
    await p.tap("#forge");
    await p.tap('[data-seal="0"]');
    await p.screenshot({ path: "/tmp/rv6/forge.jpg" });
    await p.tap('[data-place="2"]');
    await p.tap('[data-seal="0"]');
    await p.tap("#finishForge");
    await p.tap("#menu");
    await p.getByText("Перенести поход", { exact: true }).tap();
    await p.tap("#load");
    await p.tap("dialog .gold");
    assert.deepEqual(
      await p.evaluate(() => [s.bounties, s.marks[0], s.marks[2]]),
      [1, null, 0],
    );
    await p.screenshot({ path: "/tmp/rv6/ready.jpg", fullPage: true });
    assert.deepEqual(errors, []);
    console.log(
      "Hunt, earned seals, practice comparison, audio mode and save transfer OK",
    );
  } finally {
    await browser.close();
  }
})();
