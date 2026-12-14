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
    p.setDefaultTimeout(6000);
    await p.goto(process.env.GAME_URL || "http://localhost:4173");
    await p.tap("#enter");
    await p.tap("#class0");
    const result = await p.evaluate(() => {
      const missed = [],
        changed = [];
      // Cover first-hit, low-health, counter, poison and timed effects. The
      // observer must never change the numerical result of a fight.
      for (const [
        key,
        [title, test, partners, , rule, relic, element],
      ] of synergies.entries()) {
        const game = fresh(),
          piece = (id) => ({ id, l: 1 });
        game.slots.fill(null);
        const id = items.findIndex((_, i) => test(i));
        if (key === 24) game.slots[4] = piece(63);
        if (key === 27 || key === 59) game.slots[6] = piece(35);
        const source = key === 59 ? 2 : 0;
        game.slots[source] = piece(id);
        game.slots[1] = piece(partners.find((n) => n !== id));
        if (element != null)
          game.slots[key === 59 ? 3 : 4] = piece(element * 4);
        if (relic) game.relics[0] = piece(relic);
        const sim = setup(game),
          reference = setup(game);
        let count = 0;
        sim.proc = {};
        sim.onTrigger = (k, i) => {
          if (k === key && i === source) count++;
        };
        for (let t = 0; t < 190; t++) {
          for (const state of [sim, reference]) {
            state.hp = t < 50 ? state.top : 10;
            state.enemy = t < 60 ? state.max : 30;
            state.poison = 6;
            state.fire = 50;
            state.shield = t < 50 ? 10 : 0;
            tick(game, state);
          }
          if (
            ["enemy", "hp", "shield", "poison", "fire", "next"].some(
              (k) => sim[k] !== reference[k],
            ) ||
            sim.ready.join() != reference.ready.join()
          )
            changed.push(title);
        }
        if (!count) missed.push([key, title]);
      }
      return { missed, changed };
    });
    console.log(result);
    assert.deepEqual(result.changed, []);
    assert.deepEqual(result.missed, []);
    await p.evaluate(() => {
      s.slots = [32, 52, null, null, 0, 4, null, null].map((id) =>
        id == null ? null : { id, l: 1 },
      );
      s.relics = [
        { id: 65, l: 1 },
        { id: 70, l: 1 },
      ];
      s.unique = 81;
      s.speed = 4;
      s.round = 6;
      draw();
      start();
      clearInterval(timer);
      b.enemy = b.max = 9999;
      b.ready = [1, 3, Infinity, Infinity, 2, 6, Infinity, Infinity];
      step();
    });
    assert(
      await p.evaluate(
        () =>
          b.proc[7] === 1 &&
          !b.proc[0] &&
          !b.proc[-1] &&
          b.proc[-65] === 1 &&
          b.proc[-70] === 1,
      ),
    );
    await p.evaluate(() => {
      for (let j = 0; j < 60; j++) step();
      $("#pause").click();
    });

    assert(
      await p.evaluate(
        () =>
          b.proc[-1] === 1 &&
          b.proc[0] === 2 &&
          b.proc[7] === 3 &&
          b.proc[-70] === 1 &&
          b.proc[2] === 2,
      ),
    );
    await p.screenshot({ path: "/tmp/chain9.jpg" });
    await p.tap("#reactionStrip");
    assert.equal(await p.locator("#instantLog").count(), 1);
    assert.equal(
      await p
        .locator("#events time")
        .evaluateAll((nodes) => new Set(nodes.map((n) => n.textContent)).size),
      1,
    );
    await p.tap("#close");
    await p.tap("#chainFeed");
    assert.equal(
      await p.locator('[data-log="links"]').getAttribute("aria-pressed"),
      "true",
    );
    assert((await p.locator("#events").innerText()).includes("Пылающая сталь"));
    await p.waitForTimeout(300);
    await p.screenshot({ path: "/tmp/log9.jpg" });
    await p.tap(".pickReaction");
    assert.equal(await p.locator("#events div").count(), 2);
    await p.tap("#clearLogFilter");
    await p.tap('[data-log="gear"]');
    assert((await p.locator("#events").innerText()).includes("Венец углей"));
    await p.tap("#close");
    for (const [target, id] of [
      ["#unique", 81],
      [".socket", 65],
      [".slot:nth-child(2)", 52],
    ]) {
      await p.tap(target);
      await p.tap('[data-preview="' + id + '"]');
      await p.waitForTimeout(520);
      await p.screenshot({ path: "/tmp/view9-" + id + ".jpg" });
      await p.tap("#close");
    }
    for (const [width, height] of [
      [320, 568],
      [667, 375],
      [1366, 768],
    ]) {
      await p.setViewportSize({ width, height });
      await p.waitForTimeout(140);
      await p.screenshot({ path: "/tmp/chain9-" + width + ".jpg" });
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
    }
    await p.setViewportSize({ width: 390, height: 844 });
    await p.tap("#journal");
    await p.tap("#resumeLog");
    assert(await p.evaluate(() => running && !paused));
    await p.evaluate(() => {
      clearInterval(timer);
      running = false;
      draw();
    });
    await p.emulateMedia({ reducedMotion: "reduce" });
    const missedGear = await p.evaluate(() => {
      const missing = [];
      for (let id = 80; id < 96; id++) {
        s.stage = "shop";
        s.slots = [4, 52, null, null, 35, 0, null, null].map((id) =>
          id == null ? null : { id, l: 1 },
        );
        s.relics = [{ id: id - 16, l: 1 }, null];

        s.unique = id;
        draw();
        start();
        clearInterval(timer);
        b.hp = 10;
        b.enemy = 200;
        b.max = 1000;
        b.poison = 5;
        b.fire = 100;
        b.hits = 1;
        if (id === 82) b.turn = 9;
        for (let j = 0; j < 4; j++) {
          b.next = 100;
          b.enemy = 200;
          b.hp = 10;
          b.ready[4] = b.turn + 1;
          b.ready[5] = b.turn + 10;
          b.ready[0] = b.turn + 20;
          b.ready[1] = b.turn + 15;
          if (id === 93) b.ready[0] = b.turn + 1;

          step();
        }
        if (!b.proc[-1]) missing.push(id);
        if (id === 92) {
          b.enemy = 1;
          b.ready[4] = b.turn + 1;
          step();
        }
        if (!b.proc[16 - id]) missing.push(id - 16);
        running = false;
      }
      return missing;
    });
    assert.deepEqual(missedGear, []);
    assert.deepEqual(errors, []);
    console.log(
      "86 recipes, gear triggers, battle snapshot and touch controls OK",
    );
  } finally {
    await browser.close();
  }
})();
