const { chromium, webkit } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await (process.env.WEBKIT ? webkit : chromium).launch();
  try {
    const p = await browser.newPage({
      viewport: { width: 1280, height: 800 },
      hasTouch: true,
    });
    p.setDefaultTimeout(3500);
    const errors = [];
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.log(e.message);
    });
    const tap = (q) => p.tap(q),
      shot = async (n) => {
        await p.waitForTimeout(380);
        await p.screenshot({ path: "/tmp/city" + n + ".jpg" });
      };
    await p.goto(process.env.GAME_URL || "http://localhost:4173");
    await p.evaluate(() => {
      const c = cityStart(100);
      if (
        validCity({ ...c, name: "<img>" }) ||
        validCharter([3, 1, 2, 3, 0, 0])
      )
        throw Error("validation");
      if (collectCity(c, 99) || !validCity(c)) throw Error("clock");
      for (let n = 0; n < 59; n++) {
        c.stock.fill(10000);
        const i = recommendation(c);
        if (blocked(c, i) || !spend(c, buildCost(c, i)))
          throw Error("blocked " + n);
        c.lv[i]++;
      }
      if (!c.lv.every((n) => n === 10)) throw Error("progress");
      for (let t = 1; t <= 6; t++) {
        const g = embark(1);
        tradeOffer(g, t);
        if (
          new Set(g.shop).size !== 5 ||
          (t <= 4 ? school(g.shop[4]) !== t - 1 : category(g.shop[4]) !== t - 4)
        )
          throw Error("trade");
      }
      c.at = Date.now();
      for (let n = 0; n < 5; n++) {
        const g = embark(0);
        c.pack = n;
        c.stock.fill(100);
        cityWrite(c);
        cityLaunch(g);
        const price = packPrice(c, n);
        if (!cityRead().stock.every((x, i) => x === 100 - price[i]))
          throw Error("price");
        const b = setup(g);
        if (
          g.gold !== (n === 1 ? 18 : 15) ||
          b.shield !== (n === 3 ? 14 : 5) ||
          b.poison !== (n === 4 ? 3 : 0) ||
          (g.spins || 0) !== (n === 2 ? 2 : 0)
        )
          throw Error("pack");
        g.round = 5;
        if (setup(g).shield !== 5 || setup(g).poison) throw Error("expiration");
      }
      const a = embark(0);
      a.report = { shield: 40, time: 140, dot: 5 };
      a.round = 4;
      cityWrite(cityStart());
      for (let j = 0; j < 3; j++) cityReward(a, true);
      if (String(cityRead().done) !== "1,1,2") throw Error("orders");
      localStorage.removeItem("rvCity");
    });
    await tap("#town");
    await shot(1);
    await tap("#raise");
    assert.equal(await p.evaluate(() => cityRead().lv[1]), 1);
    await tap("#rename");
    await p.fill("#cityInput", "Рунный дол");
    await tap("#setName");
    await p.setViewportSize({ width: 390, height: 844 });
    await tap('[data-page="1"]');
    await shot(2);
    await p.setViewportSize({ width: 844, height: 390 });
    await tap('#valley [data-area="2"]');
    await shot(3);
    await tap("#close");
    await shot(4);
    assert.equal(await p.evaluate(() => cityRead().name), "Рунный дол");
    await p.evaluate(() => {
      const c = cityRead();
      c.lv = [4, 4, 3, 3, 5, 3];
      c.stock = [100, 100, 100, 100];
      c.at -= 600000 * 100;
      cityWrite(c);
    });
    await tap("#town");
    assert.deepEqual(
      await p.evaluate(() => cityRead().stock),
      [388, 316, 172, 100],
    );
    await tap('[data-page="2"]');
    await tap('[data-pack="1"]');
    await tap('[data-trade="1"]');
    await tap('[data-page="3"]');
    await tap('[data-delta="1"]');
    await tap("#returnTown");
    await tap("#class0");
    assert.deepEqual(
      await p.evaluate(() => [
        s.gold,
        b.top,
        b.shield,
        cityRead().pack,
        s.charter[5],
      ]),
      [16, 72, 2, 0, 1],
    );
    assert.equal(await p.evaluate(() => school(s.shop[4])), 0);
    await p.reload();
    await p.waitForSelector("#menu");
    assert.equal(await p.evaluate(() => s.gold), 16);
    await p.evaluate(() => {
      const c = cityRead();
      c.pack = 1;
      cityWrite(c);
      const g = dailyState();
      cityLaunch(g);
      if (g.charter || cityRead().pack !== 1) throw Error("daily");
      transfer();
    });
    await p.evaluate(() => {
      const c = cityRead();
      c.name = "Тест";
      cityWrite(c);
    });
    await tap("#load");
    await tap("#loadCity");
    await tap("dialog .gold");
    assert.equal(await p.evaluate(() => cityRead().name), "Рунный дол");
    await p.evaluate(() => {
      s.round = 12;
      s.speed = 4;
      draw();
      start({ confirmed: true });
      b.enemy = 1;
    });
    await p.waitForSelector("[data-town]", { timeout: 12000 });
    const paid = await p.evaluate(() => cityRead());
    assert.equal(paid.records[0], 1);
    await tap("[data-town]");
    await tap("#returnTown");
    await p.waitForSelector("[data-town]");
    await p.reload();
    await p.waitForSelector("[data-town]");
    assert.deepEqual(await p.evaluate(() => cityRead()), paid);
    assert.deepEqual(errors, []);
    console.log(
      "City economy, landscape, portrait, launch, transfer, boss payout OK",
    );
  } finally {
    await browser.close();
  }
})();
