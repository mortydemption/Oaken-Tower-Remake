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
    p.setDefaultTimeout(6500);
    await p.goto(process.env.GAME_URL || "http://localhost:4173");
    await p.tap("#enter");
    await p.tap("#class0");
    const results = await p.evaluate(() => {
      const game = {
        ...s,
        slots: [32, 52, 4, 48, 0, 14, null, null].map((id) =>
          id == null ? null : { id, l: 1 },
        ),
      };
      const cv = document.createElement("canvas");
      cv.width = 400;
      cv.height = 200;
      const c = cv.getContext("2d");
      const seen = new Set(),
        drawings = new Set(),
        fail = [];
      for (let round = 1; round <= 12; round++) {
        game.round = round;
        const x = setup(game);
        seen.add(x.k);
        const before = JSON.stringify(game);
        const preview = forecast(game);
        if (JSON.stringify(game) !== before) fail.push("scout mutates state");
        const rows = [];
        while (x.hp && x.enemy && rows.length < 3) {
          const { attack, absorb } = tick(game, x);
          if (attack)
            rows.push({
              time: sec(x.turn),
              name: attack.name,
              loss: attack.damage - absorb,
              notes: attack.notes,
              damage: attack.damage,
              hp: x.hp,
            });
        }
        if (JSON.stringify(rows) !== JSON.stringify(preview))
          fail.push("forecast " + round);
        c.clearRect(0, 0, 400, 200);
        drawCast(
          c,
          { id: -1, foe: x.k, special: true, lane: 0, angle: 1 },
          0.34,
          400,
          200,
          0.72,
          0.22,
        );
        drawings.add(cv.toDataURL());
      }
      function test(round, change) {
        game.round = round;
        const v = setup(game);
        v.ready.fill(9999);
        v.next = 1;
        v.hp = v.top = 10000;
        change(v);
        const r = tick(game, v);
        return {
          ...r,
          shield: v.armor,
          atk: v.atk,
          charge: v.ready[round === 8 ? 0 : 4],
          enemy: v.enemy,
          max: v.max,
        };
      }
      const hit = (round, change) => test(round, change).ret;
      const marks = (mark, schoolsUsed = 0) =>
        test(12, (v) => Object.assign(v, { mark, schoolsUsed, hits: 1 }));
      const hot = test(4, (v) => (v.sources = 7)),
        cold = test(4, (v) => (v.sources = 1));
      const ele = test(9, (v) => (v.forms = 3)),
        single = test(9, (v) => (v.forms = 1));
      const death = (poison) =>
        test(10, (v) => Object.assign(v, { turn: 9, enemy: 1, poison }));
      return {
        foes: seen.size,
        variants: drawings.size,
        fail,
        wing: hot.shield === 0 && cold.shield === 18,
        quake: ele.atk + 3 === single.atk,
        king:
          marks(0).shield === 0 &&
          marks(4).shield === 16 &&
          marks(4).charge === 10008 &&
          marks(4, 5).shield === 0,
        frozen:
          test(8, (v) => (v.hits = 1)).charge === 10005 &&
          test(8, (v) => {
            v.hits = 1;
            v.fire = 20;
          }).charge === 9999,
        dragon:
          hit(8, (v) => (v.hits = 1)) >
          hit(8, (v) => {
            v.hits = 1;
            v.fire = 20;
          }),
        cat:
          hit(5, (v) => (v.hits = 2)) >
          hit(5, (v) => {
            v.hits = 2;
            v.shield = 12;
          }),
        phoenix: death(6).enemy < death(1).enemy,
      };
    });
    console.log(results);
    assert.equal(results.foes, 11);
    assert.equal(results.variants, 11);
    assert.deepEqual(results.fail, []);
    for (const key of [
      "wing",
      "quake",
      "king",
      "cat",
      "dragon",
      "frozen",
      "phoenix",
    ])
      assert(results[key], key);
    await p.tap("#scout");
    await p.tap("#bossJump");
    await p.waitForTimeout(920);
    await p.screenshot({ path: "/tmp/scout10.jpg" });
    await p.tap(".draftBox summary");
    const original = await p.evaluate(() => JSON.stringify(s));
    await p.tap('[data-position="0"]');
    await p.tap('[data-position="3"]');
    assert.equal(original, await p.evaluate(() => JSON.stringify(s)));
    await p.screenshot({ path: "/tmp/draft10.jpg" });
    await p.tap("#useDraft");
    assert(await p.evaluate(() => s.slots[3]?.id === 32));
    await p.tap("#revert");
    assert(await p.evaluate(() => s.slots[0]?.id === 32));
    await p.tap("#scout");
    await p.tap("#bossJump");
    await p.tap("#nextFoe");
    await p.tap("#prevFoe");
    await p.tap("#close");
    await p.tap(".route");
    await p.tap('[data-boss="12"]');
    await p.waitForTimeout(850);
    await p.screenshot({ path: "/tmp/boss10.jpg" });
    await p.tap("#close");
    await p.evaluate(() => {
      s.round = 12;
      s.slots = [32, 0, 52, 4, 5, 11, 38, null].map((id) =>
        id == null ? null : { id, l: 1 },
      );
      draw();
    });
    await p.screenshot({ path: "/tmp/shop10.jpg" });
    await p.tap("#fight");
    await p.waitForFunction(() => b.hits === 1);
    await p.tap("#intent");
    assert(await p.evaluate(() => paused));
    await p.tap("#close");
    for (const [width, height] of [
      [390, 844],
      [320, 568],
      [667, 375],
      [1366, 768],
    ]) {
      await p.setViewportSize({ width, height });
      await p.waitForTimeout(180);
      await p.screenshot({ path: "/tmp/foe10-" + width + ".jpg" });
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
    }
    await p.tap("#pause");
    await p.tap("#speed");
    await p.waitForFunction(() => b.hits >= 2);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})();
