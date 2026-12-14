const { chromium, webkit } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await (process.env.WEBKIT ? webkit : chromium).launch();
  try {
    const p = await browser.newPage({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });
    const errors = [];
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.error(e.message);
    });
    p.setDefaultTimeout(4500);
    const tap = (q) => p.tap(q),
      shot = async (n) => {
        await p.waitForTimeout(750);
        await p.screenshot({ path: "/tmp/t17" + n + ".jpg" });
      };
    await p.goto(process.env.GAME_URL || "http://localhost:4173");
    await p.evaluate(() => {
      const c = cityStart();
      delete c.trail;
      c.name = "Старый город";
      cityWrite(c);
      if (cityRead().name !== c.name || !validCharter([1, 0, 0, 0, 0, 0]))
        throw Error("legacy");
      const test = cityRead(),
        t = test.trail;
      if (
        validTrail({ ...t, charm: 2 }) ||
        validTrail({ ...t, trip: { id: 9, at: 5, wins: 1 } })
      )
        throw Error("validation");
      for (let id = 0; id < 9; id++) {
        const g = cityStart(0);
        g.trail.trip = { id, at: 10, wins: 0, more: 2 };
        const preview = circuitPreview(g.trail, id);
        const a = finishTrail(g, false, 10 + wayStep * trailLength(id));
        if (!a || g.trail.trip.more !== 1 || g.trail.trip.id !== (id + 3) % 9)
          throw Error("leg");
        finishTrail(g, false, 10 + wayStep * 18);
        if (
          g.trail.trip ||
          String(preview) !== String(g.trail.last.loot) ||
          finishTrail(g, true)
        )
          throw Error("circuit");
      }
      for (let id = 0; id < 9; id++) {
        t.trip = { id, at: 100, wins: 0 };
        const before = test.stock.slice(),
          loot = trailLoot(t, id);
        if (finishTrail(test, false, 99) || finishTrail(test, true, 100))
          throw Error("early");
        const deadline = 100 + (trailLength(id) - 1) * wayStep;
        if (
          finishTrail(test, false, deadline - 1) ||
          !finishTrail(test, false, deadline) ||
          finishTrail(test, true, deadline + 1)
        )
          throw Error("settle");
        if (
          t.visits[id] !== 1 ||
          !test.stock.every((n, k) => n === before[k] + loot[k])
        )
          throw Error("loot");
        const g = embark(0);
        g.round = 4;
        g.slots = [
          [8, 9],
          [52],
          [0, 4, 8],
          [32, 35],
          [52],
          [0, 1],
          [32],
          [4, 5],
          [12, 13],
        ][id].map((id) => ({ id, l: 1 }));
        while (g.slots.length < 8) g.slots.push(null);
        g.charter = [1, 0, 0, 0, 0, 0, id + 1];
        if (setup(g).charm !== id + 1 || setup({ ...g, daily: "fixed" }).charm)
          throw Error("charm " + id);
      }
      if (!t.visits.every((v) => v === 1) || guideRank(t, 0) !== 2)
        throw Error("level");
    });
    await tap("#town");
    await tap("#openTrails");
    await tap('[data-guide="2"]');
    await tap('[data-place="2"]');
    await tap("#circuit");
    assert.match(await p.textContent("#sendGuide"), /90 мин/);
    await tap("#circuit");
    await shot("mobile");
    await p.setViewportSize({ width: 844, height: 390 });
    await tap('[data-guide="1"]');
    await tap('[data-place="1"]');
    await shot("wide");
    await p.setViewportSize({ width: 1280, height: 800 });
    await tap('[data-guide="0"]');
    await tap('[data-place="0"]');
    await shot("forest");
    await tap("#sendGuide");
    await tap("#close");
    await p.reload();
    await tap("#town");
    await tap("#openTrails");
    assert.equal(await p.evaluate(() => cityRead().trail.trip.id), 0);
    await tap("#returnTown");
    await tap("#class0");
    await p.evaluate(() => {
      transfer();
    });
    await p.evaluate(() => {
      localStorage.removeItem("rvCity");
    });
    await tap("#load");
    await tap("dialog .gold");
    assert.equal(await p.evaluate(() => cityRead().trail.trip.id), 0);
    await p.evaluate(() => {
      s.speed = 4;
      draw();
      start({ confirmed: true });
      b.enemy = 1;
    });
    await p.waitForSelector("[data-town]", { timeout: 11000 });
    assert.equal(await p.evaluate(() => cityRead().trail.trip.wins), 1);
    await p.evaluate(() => {
      const c = cityRead();
      c.trail.trip.at -= wayStep;
      cityWrite(c);
    });
    await tap("[data-town]");
    await tap("#openTrails");
    const saved = await p.evaluate(() => cityRead());
    assert.equal(saved.trail.visits[0], 1);
    await tap('[data-book="1"]');
    await tap('[data-charm="1"]');
    await tap("#returnTown");
    await p.reload();
    await p.waitForSelector("[data-town]");
    const paid = await p.evaluate(() => cityRead());
    assert.deepEqual(paid.stock, saved.stock);
    assert.equal(paid.trail.charm, 1);
    await p.emulateMedia({ reducedMotion: "reduce" });
    await tap("[data-town]");
    await tap("#openTrails");
    assert.equal(
      await p.evaluate(() => document.querySelectorAll(".trailWeather").length),
      0,
    );
    await tap("#close");
    assert.deepEqual(errors, []);
    console.log(
      "Nine routes and charms, offline, transfer, payout, rotation and reduced motion OK",
    );
  } finally {
    await browser.close();
  }
})();
