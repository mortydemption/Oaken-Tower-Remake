const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch();
  try {
    const p = await browser.newPage({
      viewport: { width: 360, height: 740 },
      hasTouch: true,
      isMobile: true,
    });
    const errors = [];
    p.on("pageerror", (e) => {
      errors.push(e);
      console.error(e);
    });
    p.setDefaultTimeout(7000);
    await p.goto(process.env.GAME_URL || "http://localhost:4173");
    await p.tap("#enter");
    await p.tap("#class2");
    const sim = await p.evaluate(() => {
      if (
        validTalents({ talents: [-1, 1, 2] }) ||
        validTalents({ talents: [1, 2] })
      )
        throw Error("Invalid talent");
      // Resource rules independently of the card and cooldown simulations.
      const mage = embark(0),
        mageFight = setup(mage);
      invoke(mage, mageFight, [{ id: 0 }, { id: 1 }, { id: 2 }]);
      if (mageFight.gift.charge !== 5) throw Error("school bonus repeated");
      const paladin = embark(1),
        duel = setup(paladin);
      duel.next = 1;
      tick(paladin, duel);
      if (duel.gift.charge !== 3) throw Error("blocked hit");
      duel.next = 1;
      duel.shield = 0;
      tick(paladin, duel);
      if (!tick(paladin, duel).gift) throw Error("counter");
      const scout = embark(2),
        hunt = setup(scout);
      invoke(scout, hunt, [
        { id: 0, i: 0 },
        { id: 2, i: 1 },
      ]);
      invoke(scout, hunt, [{ id: 39, i: 4 }]);
      if (hunt.gift.charge !== 4) throw Error("row change");
      let count = 0;
      for (let hero = 0; hero < 3; hero++) {
        for (let k = 0; k < 27; k++) {
          const state = {
            ...embark(hero),
            round: 8,
            talents: [k % 3, Math.floor(k / 3) % 3, Math.floor(k / 9)],
          };
          state.slots = [39, 52, 1, 12, 43, 5, 9, 48].map((id) => ({
            id,
            l: 1,
          }));
          const before = JSON.stringify(state),
            battle = setup(state);
          battle.hp = battle.top = 10000;
          battle.enemy = battle.max = 100000;
          let last = -100,
            damage = 0;
          for (let j = 0; j < 190; j++) {
            const ev = tick(state, battle);
            if (ev.gift) {
              if (j - last < 26) throw Error("cooldown");
              last = j;
              damage += ev.gift.damage;
            }
          }
          if (
            !damage ||
            damage !== battle.gift.damage ||
            JSON.stringify(state) !== before ||
            !Number.isFinite(battle.enemy + battle.hp)
          )
            throw Error("combat " + hero + " " + k);
          if (
            initGift({ ...state, round: 3 }).picks[1] !== -1 ||
            initGift({ ...state, round: 7 }).picks[2] !== -1
          )
            throw Error("unlock");
          count++;
        }
      }
      return count;
    });
    assert.equal(sim, 81);
    await p.tap("#calling");
    await p.tap('[data-talent="2"]');
    await p.tap('[data-rank="1"]');
    await p.tap('[data-talent="1"]');
    await p.waitForTimeout(300);
    await p.screenshot({ path: "/tmp/hero12.png" });
    await p.tap("#learn");
    assert.deepEqual(await p.evaluate(() => s.talents), [2, 1, 0]);
    await p.tap("#revert");
    assert(await p.evaluate(() => s.talents == null));
    await p.tap("#hero");
    await p.tap('[data-talent="1"]');
    await p.tap("#learn");
    await p.reload();
    await p.tap("#menu");
    await p.getByText("Перенести поход", { exact: true }).tap();
    await p.tap("#load");
    await p.tap("dialog .gold");
    assert.deepEqual(await p.evaluate(() => s.talents), [1, 0, 0]);
    for (const [i, width] of [320, 390, 430].entries()) {
      await p.setViewportSize({ width, height: width === 320 ? 620 : 820 });
      await p.evaluate((i) => {
        s = embark(i);
        s.round = 8;
        draw();
      }, i);
      await p.tap("#calling");
      assert(
        await p.evaluate(
          () =>
            document.querySelector("dialog").scrollWidth <=
            document.querySelector("dialog").clientWidth + 1,
        ),
      );
      await p.tap("#learn");
      await p.tap("#fight");
      await p.evaluate(() => {
        clearInterval(timer);
        b.gift.charge = b.gift.spec.limit;
        step();
      });
      await p.waitForTimeout(250);
      await p.screenshot({ path: "/tmp/hcast" + i + ".png" });
      await p.tap("#calling");
      assert(
        await p.evaluate(
          () =>
            paused &&
            b.gift.count === 1 &&
            document.querySelector("[data-talent]").disabled,
        ),
      );
      await p.tap("#close");
      await p.evaluate(() => {
        running = false;
        paused = false;
        clearInterval(timer);
        draw();
      });
    }
    assert.deepEqual(errors, []);
    console.log(
      "81 builds, cooldown, transfer, rank gates, mobile and hero casts OK",
    );
  } finally {
    await browser.close();
  }
})();
