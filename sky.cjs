const { chromium, webkit } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await (process.env.WEBKIT ? webkit : chromium).launch();
  try {
    const p = await browser.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    });
    const errors = [];
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.warn(e.message);
    });
    p.setDefaultTimeout(6500);
    const tap = (x) => p.tap(x),
      shot = async (name) => {
        await p.waitForTimeout(700);
        await p.screenshot({ path: "/tmp/s15" + name + ".jpg" });
      };
    await p.goto(process.env.GAME_URL || "http://localhost:4173");
    const check = await p.evaluate(() => {
      const g = { ...embark(2), round: 9, sky: [3, 5, 1] },
        a = setup(g);
      if (
        !validSky(g) ||
        validSky({ ...g, sky: [3, 3, 5] }) ||
        validSky({ ...g, sky: [3, 5] }) ||
        validSky({ ...g, sky: [1, 4, 9] })
      )
        throw Error("transfer");
      if (a.deadline !== 220 || a.ready[4] !== items[g.slots[4].id][3] + 5)
        throw Error("setup");
      a.hp = 5;
      a.turn = 40;
      a.ready[0] = 69;
      const first = skyTick(
        g,
        a,
        [
          { id: 39, i: 0 },
          { id: 15, i: 4 },
        ],
        0,
      );
      if (
        first.heal !== 24 ||
        first.damage !== 8 ||
        a.stars.counts[5] !== 1 ||
        skyTick(g, a, [{ id: 15, i: 4 }], 0)?.heal
      )
        throw Error("double");
      const other = { ...g, sky: [0, 2, 4] },
        u = setup(other);
      u.fire = 20;
      u.turn = 20;
      const next = skyTick(other, u, [{ id: 39 }, { id: 32 }, { id: 34 }], 11);
      if (next.guard !== 8 || next.damage !== 34 || u.stars.extra !== 3)
        throw Error("trigger");
      let n = 0;
      for (let h = 0; h < 3; h++)
        for (let i = 0; i < 6; i++)
          for (let j = 0; j < 6; j++)
            for (let k = 0; k < 6; k++) {
              if (new Set([i, j, k]).size < 3) continue;
              const state = { ...embark(h), sky: [i, j, k], round: 12 };
              equipLegacy(state, h);
              const b = setup(state);
              while (b.hp && b.enemy && b.turn < 400) tick(state, b);
              if (
                !Number.isFinite(b.hp + b.enemy + b.shield) ||
                b.turn > b.deadline
              )
                throw Error("invalid combat");
              n++;
            }
      return n;
    });
    assert.equal(check, 360);
    await shot("home");
    await tap("#atlas");
    await tap('[data-sign="2"]');
    await shot("mobile");
    for (const [width, height] of [
      [320, 568],
      [667, 375],
      [844, 390],
      [1280, 820],
    ]) {
      await p.setViewportSize({ width, height });
      await shot(width);
      assert(
        await p.evaluate(
          () =>
            document.querySelector("dialog").scrollWidth <=
            document.querySelector("dialog").clientWidth + 1,
        ),
      );
    }
    await tap('[data-pilot="1"]');
    await tap("#sail");
    await p.waitForSelector("#fight");
    const story = await p.evaluate(() => localStorage.runosvet);
    assert.deepEqual(await p.evaluate(() => [s.sky, s.hero]), [[2], 1]);
    await tap("#menu");
    await p.getByText("Главное меню", { exact: true }).tap();
    await tap("#atlas");
    await tap("#resumeVoyage");
    await tap("#menu");
    await p.getByText("Перенести поход", { exact: true }).tap();
    await tap("#load");
    await tap("dialog .gold");
    assert.equal(await p.evaluate(() => sessionStorage.mode), "sky");
    await p.emulateMedia({ reducedMotion: "reduce" });
    for (const round of [4, 8, 12]) {
      await p.evaluate((round) => {
        s.round = round;
        s.guest = null;
        draw();
        start();
        clearInterval(timer);
        b.enemy = 1;
        b.armor = 0;
        b.ready[0] = 1;
        step();
      }, round);
      await p.waitForSelector(".skyPrize");
      assert.equal(await p.evaluate(() => totalStars(skyBook())), round / 4);
      if (round === 12) break;
      const fork = await p.evaluate(() => s.fork);
      await p.reload();
      await p.waitForSelector(".skyPrize");
      assert.deepEqual(await p.evaluate(() => s.fork), fork);
      await tap("dialog > .gold");
      await p.locator("[data-fork]").first().tap();
      assert.equal(await p.evaluate(() => s.sky.length), round / 4 + 1);
      if (await p.locator("[data-choice]").count())
        await tap('[data-choice="0"]');
    }
    await p.getByText("В атлас", { exact: true }).tap();
    await tap('[data-pilot="1"]');
    await tap('[data-sign="2"]');
    await tap('[data-kit="2"]');
    await shot("win");
    assert.equal(await p.evaluate(() => localStorage.runosvet), story);
    assert.equal(await p.evaluate(() => totalStars(skyBook())), 3);
    await tap("#wearSign");
    await tap("#sail");
    assert.equal(await p.evaluate(() => s.slots[0].id), 36);
    await tap("#menu");
    await p.getByText("Перенести поход", { exact: true }).tap();
    await p.evaluate(() => {
      localStorage.rvStars = JSON.stringify({ heroes: [2, 0, 0], marks: [1] });
    });
    await tap("#load");
    await tap("dialog .gold");
    assert.deepEqual(
      await p.evaluate(() => [totalStars(skyBook()), ...skyBook().heroes]),
      [4, 2, 3, 0],
    );
    await p.evaluate(() => {
      bossAward({ ...s, round: 4 });
      bossAward({ ...s, round: 4 });
    });
    assert.equal(await p.evaluate(() => totalStars(skyBook())), 4);
    assert.deepEqual(errors, []);
    console.log(
      "360 routes, effects, rewards, unlocks, save slots, reload, transfer OK",
    );
  } finally {
    await browser.close();
  }
})();
