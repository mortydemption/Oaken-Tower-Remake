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
    p.setDefaultTimeout(7500);
    await p.goto(process.env.GAME_URL || "http://localhost:4173");
    await p.tap("#enter");
    await p.tap("#class0");
    const checks = await p.evaluate(() => {
      const missed = [],
        daily = { ...fresh(), daily: "2026-12-14", seed: 10 };
      for (const n of roadRounds) {
        daily.round = n;
        planRoad(daily);
        planRoad(daily);
        takePendant(daily, 1, true);
        settleRoad(daily, true);
      }
      const valid =
        validRoad(daily) && daily.seed === 10 && collection(daily).length === 8;
      for (let k = 0; k < 16; k++) {
        const game = {
          ...fresh(),
          round: 5,
          road: [{ round: 5, site: k >> 1, risk: false, choice: null }],
        };
        game.slots = [32, 4, null, null, 52, null, null, null].map((id) =>
          id == null ? null : { id, l: 1 },
        );
        takePendant(game, k % 2, true);
        const a = setup(game);
        let count = 0;
        a.proc = {};
        a.onTrigger = (key) => {
          if (key === -96 - k) count++;
        };
        for (let t = 0; t < 140; t++) {
          a.hp = 10;
          a.enemy = 75;
          a.poison = 4;
          a.shield = 12;
          a.fire = 10;
          tick(game, a);
        }
        settleRoad(game, k % 2 === 0);
        if (
          !count ||
          !validRoad(game) ||
          collection(game).length !== 2 - (k % 2)
        )
          missed.push(k);
      }
      return { missed, valid };
    });
    assert.deepEqual(checks, { missed: [], valid: true });
    await p.tap(".inspect");
    await p.getByText("Выбрать ячейку", { exact: true }).tap();
    await p.tap('[data-place="7"]');
    await p.tap("#placeBuy");
    assert(await p.evaluate(() => s.slots[7].id === 35));
    await p.tap("#revert");
    await p.tap(".inspect");
    await p.getByText("Закрепить при обновлении", { exact: true }).tap();
    await p.tap("#reroll");
    assert(
      await p.evaluate(() => s.shop[0] === 35 && new Set(s.shop).size === 5),
    );
    await p.tap("#revert");
    await p.evaluate(() => {
      s.round = 5;
      s.road = [{ round: 5, site: 4, choice: null, risk: false }];
      draw();
    });
    await p.evaluate(() => {
      s.road[0].site = 3;
      draw();
    });
    await p.tap("#road");
    await p.tap("#siteService");
    await p.tap("#reroll");
    assert(await p.evaluate(() => s.spins === 1 && s.gold === 12));
    await p.tap("#revert");
    await p.tap("#revert");
    await p.evaluate(() => {
      s.road[0].site = 4;
      draw();
    });
    await p.reload();
    await p.tap("#road");
    await p.tap("#wager");
    await p.waitForTimeout(300);
    await p.screenshot({ path: "/tmp/road11.jpg" });
    await p.tap('[data-take="0"]');
    await p.tap('[data-linkslot="1"]');
    assert(
      await p.evaluate(
        () => s.anchor === 1 && s.pendant === 104 && currentSite(s).risk,
      ),
    );
    await p.tap("#road");
    await p.tap("[data-equip]");
    await p.tap("[data-preview]");
    await p.waitForTimeout(900);
    await p.screenshot({ path: "/tmp/pend11.jpg" });
    await p.tap("#close");
    await p.tap("#menu");
    await p.getByText("Перенести поход", { exact: true }).tap();
    await p.tap("#load");
    await p.tap("dialog .gold");
    assert(
      await p.evaluate(
        () =>
          s.anchor === 1 &&
          s.pendant === 104 &&
          currentSite(s).risk &&
          s.pin === 35,
      ),
    );
    await p.evaluate(() => {
      start();
      clearInterval(timer);
      b.enemy = 1;
      b.armor = 0;
      b.ready[0] = 1;
      step();
    });
    await p.waitForSelector("dialog .gold");
    await p.tap("dialog .gold");
    await p.tap('[data-choice="0"]');
    assert(
      await p.evaluate(
        () => collection(s).length === 2 && s.shop[0] === 35 && s.road[0].won,
      ),
    );
    await p.tap("#catalog");
    await p.tap("#f7");
    assert.equal(await p.locator("#book details").count(), 16);
    await p.tap("#close");
    await p.tap("#road");
    await p.waitForTimeout(300);
    await p.screenshot({ path: "/tmp/bag11.jpg" });
    await p.tap('[data-equip="105"]');
    await p.tap('[data-linkslot="0"]');
    await p.tap("#fight");
    await p.waitForFunction(() => b.proc[-105] > 0);
    await p.tap("#pause");
    await p.tap("#gearFeed");
    assert((await p.locator("#events").innerText()).includes("Львиная печать"));
    assert.deepEqual(errors, []);
    console.log(
      "Daily events, 16 talismans, risk, shop reserve, transfer, log OK",
    );
  } finally {
    await browser.close();
  }
})();
