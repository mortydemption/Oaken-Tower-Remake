const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch();
  try {
    const p = await browser.newPage({ viewport: { width: 1366, height: 820 } });
    const errors = [];
    p.on("pageerror", (e) => {
      console.error(e);
      errors.push(e);
    });
    p.setDefaultTimeout(7500);
    await p.goto(process.env.GAME_URL || "http://localhost:4173");
    await p.click("#enter");
    await p.click("#class0");
    await p.click('[data-buy="0"]');
    await p.click('[data-buy="1"]');
    await p.keyboard.press("Control+z");
    await p.click("#undo");
    assert.equal(await p.evaluate(() => s.gold), 12);
    await p.click("#reroll");
    const offers = await p.evaluate(() => s.shop);
    await p.click("#undo");
    await p.click("#reroll");
    assert.deepEqual(await p.evaluate(() => s.shop), offers);
    await p.click("#undo");
    await p.click('[data-buy="3"]');
    await p.waitForTimeout(500);
    assert((await p.locator(".socket .item").count()) === 1);
    await p.click("#undo");
    await p.evaluate(() => {
      s.slots = [32, null, null, 52, 5, 0, 9, 35].map((id) =>
        id === null ? null : { id, l: 1 },
      );
      draw();
    });
    const old = await p.evaluate(() => s.slots);
    await p.click("#relations");
    await p.click('[data-mode="1"]');
    await p.click('[data-arrange="50"]');
    await p.waitForTimeout(350);
    await p.screenshot({ path: "/tmp/arr7.jpg" });
    await p.click("dialog .gold");
    assert(await p.evaluate(() => links(s).some((x) => x.k === 50)));
    await p.click("#undo");
    assert.deepEqual(await p.evaluate(() => s.slots), old);
    await p.evaluate(() => {
      s.slots = [32, 52, 0, 12, 4, 19, 35, 17].map((id) => ({ id, l: 2 }));
      s.round = 7;
      draw();
    });
    await p.click("#fight");
    await p.mouse.move(0, 0);
    await p.waitForFunction(() => b.turn >= 20);
    await p.screenshot({ path: "/tmp/battle7.jpg" });
    await p.waitForFunction(() => effects.length > 0);
    await p.keyboard.press("Space");
    const snapshot = () =>
      p.evaluate(() => [
        b.turn,
        sceneNow(),
        document.querySelector("#magic").toDataURL().slice(-3000),
      ]);
    const a = await snapshot();
    await p.click("#openLog");
    assert((await p.locator("#events div").count()) > 1);
    await p.click("#close");
    await p.waitForTimeout(350);
    assert.deepEqual(await snapshot(), a);
    await p.keyboard.press("4");
    await p.keyboard.press("Space");
    assert(await p.evaluate(() => s.speed === 4 && !paused));
    await p.waitForTimeout(500);
    await p.screenshot({ path: "/tmp/burst7.jpg" });
    await p.click("#menu");
    await p.getByText("Эффекты и управление", { exact: true }).click();
    await p.click("#detail");
    await p.click("#close");
    assert(await p.evaluate(() => subtle()));
    assert.deepEqual(errors, []);
    console.log(
      "Auto-arrange, undo chain, visual pause, speed keys and low FX passed",
    );
  } finally {
    await browser.close();
  }
})();
