const { chromium } = require(process.cwd() + "/node_modules/playwright"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch();
  try {
    const p = await browser.newPage({
      viewport: { width: 1366, height: 820 },
      hasTouch: true,
    });
    p.setDefaultTimeout(4500);
    const errors = [];
    p.on("pageerror", (e) => {
      errors.push(e);
      console.error(e);
    });
    await p.goto(process.env.GAME_URL || "http://localhost:4173");
    await p.click("#daily");
    await p.click("dialog .gold");
    assert(await p.evaluate(() => s.daily));
    await p.click("#reroll");
    const shop = await p.evaluate(() => s.shop);
    await p.click(".logo");
    await p.click("#enter");
    if (await p.locator("#class0").isVisible()) await p.click("#class0");
    assert.equal(await p.evaluate(() => s.gold), 12);
    await p.click(".logo");
    await p.click("#daily");
    await p.click("dialog .gold");
    assert.deepEqual(await p.evaluate(() => s.shop), shop);
    await p.click(".logo");
    await p.click("#enter");
    if (await p.locator("#class0").isVisible()) await p.click("#class0");
    await p.click('[data-buy="0"]');
    await p.click("#undo");
    assert.equal(await p.evaluate(() => s.gold), 12);
    await p.locator(".slot").first().dragTo(p.locator(".slot").nth(3));
    assert.equal(await p.evaluate(() => s.slots[3]?.id), 32);
    await p.evaluate(() => {
      s.round = 8;
      s.gold = 10;
      s.slots = [0, 5, 12, 21, 19, 24, 44, 53].map((id) => ({ id, l: 1 }));
      s.shop = [16, 22, 25, 31, 67];
      draw();
    });
    await p.click('[data-buy="2"]');
    await p.click(".exchange:nth-last-child(1)");
    assert.equal(await p.evaluate(() => s.slots[7].id), 25);
    await p.waitForTimeout(750);
    await p.screenshot({ path: "/tmp/ch2.jpg" });
    await p.click("#sound");
    await p.click("#close");
    await p.click("#fight");
    await p.waitForTimeout(3330);
    await p.screenshot({ path: "/tmp/ch2-battle.jpg" });
    await p.click("#pause");
    await p.click(".logo");
    await p.click("dialog .gold");
    await p.click("#enter");
    if (await p.locator("#class0").isVisible()) await p.click("#class0");
    await p.evaluate(() => {
      s.round = 11;
      draw();
    });
    await p.waitForTimeout(650);
    await p.screenshot({ path: "/tmp/ch3.jpg" });

    // Use a high-level fixture to verify all chapter transitions, perk drafts and the finale.
    await p.emulateMedia({ reducedMotion: "reduce" });
    await p.evaluate(() => {
      s = fresh();
      s.relics = [
        { id: 79, l: 2 },
        { id: 77, l: 2 },
      ];
      s.slots = [32, 52, 10, 24, 5, 17, 14, 1].map((id) => ({ id, l: 3 }));
      draw();
    });
    for (let round = 1; round <= 12; round++) {
      const result = await p.evaluate(() => {
        start();
        clearInterval(timer);
        while (running) step();
        return {
          stage: s.stage,
          act: document.querySelector("#arena").className,
          round: s.round,
        };
      });
      assert.equal(result.round, round);
      assert.equal(result.act, "act" + Math.floor((round - 1) / 4));
      assert.equal(result.stage, round < 12 ? "reward" : "won");
      assert.equal(await p.locator(".breakdown tbody tr").count(), 8);
      if (round < 12) await p.locator("dialog > button").first().click();
      if ([2, 5, 8, 10].includes(round)) {
        const k = await p.evaluate(() => s.guest);
        assert(Number.isInteger(k));
        if (round === 2) {
          await p.reload();
          assert.equal(await p.evaluate(() => s.guest), k);
        }
        await p.click('[data-choice="0"]');
        assert.equal(await p.evaluate(() => s.unique), 80 + 2 * k);
        assert.equal(await p.locator("#unique").count(), 1);
      }
    }
    await p.getByText("В главное меню", { exact: true }).click();
    await p.click("#history");
    assert.equal(await p.locator(".record").count(), 1);
    await p.click("#close");
    await p.click("#archive");
    assert.equal(await p.locator("#book details").count(), 112);
    assert.deepEqual(errors, []);
    console.log(
      "Daily, independent saves, drag/drop, exchange, audio, combat and menus OK",
    );
  } finally {
    await browser.close();
  }
})();
