const { chromium, webkit } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await (process.env.WEBKIT ? webkit : chromium).launch();
  try {
    const page = await browser.newPage({
      viewport: { width: 844, height: 390 },
      hasTouch: true,
      isMobile: true,
    });
    const errors = [];
    page.on("pageerror", (e) => {
      errors.push(e);
      console.error(e);
    });
    page.setDefaultTimeout(6000);
    await page.goto(process.env.GAME_URL || "http://localhost:4173");
    const tap = (x) => page.tap(x);
    const resize = async (width, height) => {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(220);
    };
    await tap("#enter");
    await tap("#class2");
    const layout = async (mode) => {
      const result = await page.evaluate((mode) => {
        const fail = [];
        if (
          document.documentElement.scrollWidth > innerWidth + 1 ||
          scrollY > 0 ||
          document.documentElement.scrollHeight > innerHeight + 1
        )
          fail.push([
            "page",
            innerWidth,
            innerHeight,
            document.documentElement.scrollWidth,
            document.documentElement.scrollHeight,
          ]);
        for (const key of ["#loadout", mode === "prep" ? "#shop" : "#arena"]) {
          const el = document.querySelector(key);
          if (el.scrollWidth > el.clientWidth + 2)
            fail.push([key, "overflow", el.clientWidth, el.scrollWidth]);
        }
        for (const sel of [
          "#menu",
          "#jump",
          "#calling",
          ".slot:first-child",
          ".slot:last-child",
          ".socket",
          ...(mode === "prep"
            ? ["#fight", "#plansButton", "#reroll", "#opponentPeek", "#revert"]
            : ["#intent", "#journal", "#pause", "#speed"]),
        ]) {
          const el = document.querySelector(sel),
            r = el.getBoundingClientRect();
          const top = document.elementFromPoint(
            r.x + r.width / 2,
            r.y + r.height / 2,
          );
          if (!el.contains(top)) fail.push([sel, top?.id, r.x, r.y]);
        }
        return fail;
      }, mode);
      assert.deepEqual(
        result,
        [],
        JSON.stringify([page.viewportSize(), result]),
      );
    };
    for (const [w, h] of [
      [568, 320],
      [667, 375],
      [740, 360],
      [812, 375],
      [844, 390],
      [932, 430],
      [1024, 480],
    ]) {
      await resize(w, h);
      await layout("prep");
    }
    await resize(844, 390);
    await page.addStyleTag({ content: ":root{--cutL:54px;--cutR:54px}" });
    await layout("prep");
    await tap(".inspect");
    await page.waitForSelector(".itemColumns .gold");
    assert(
      await page.evaluate(() => {
        const c = document
          .querySelector(".itemColumns .gold")
          .getBoundingClientRect();
        return c.y > 0 && c.bottom < innerHeight;
      }),
    );
    await tap("#close");
    await tap("#opponentPeek");
    await page.waitForSelector(".opponentGuide");
    await tap("#close");
    await tap("#jump");
    assert(await page.isVisible("#arena"));
    await tap("#jump");
    await tap("#plansButton");
    await tap('[data-saveplan="0"]');
    await tap("#close");
    await tap('[data-buy="0"]');
    const gold = await page.evaluate(() => s.gold);
    await page.evaluate(() => {
      const x = s.slots[0];
      s.slots[0] = s.slots[7];
      s.slots[7] = x;
      x.l = 2;
      draw();
    });
    await tap("#plansButton");
    await tap('[data-saveplan="1"]');
    await tap('[data-applyplan="0"]');
    assert(
      await page.evaluate(
        () =>
          s.slots[0].l === 2 &&
          s.slots.filter(Boolean).length === 4 &&
          validPlans(s),
      ),
    );
    assert.equal(await page.evaluate(() => s.gold), gold);
    await tap("#revert");
    assert(await page.evaluate(() => s.slots[7].l === 2));
    assert(
      await page.evaluate(() => {
        const g = embark(0),
          plan = capturePlan(g);
        g.slots[0] = null;
        g.slots[1].l = 3;
        g.slots[7] = { id: 36, l: 1 };
        const got = fitPlan(g, plan);
        return (
          !got.slots[0] &&
          got.slots[1].l === 3 &&
          got.slots[7].id === 36 &&
          !validPlans({
            ...g,
            plans: [{ ...plan, ids: Array(8).fill(1) }, null],
          })
        );
      }),
    );
    await page.reload();
    await tap("#menu");
    await page.getByText("Перенести поход", { exact: true }).tap();
    await tap("#load");
    await tap("dialog .gold");
    assert(await page.evaluate(() => s.plans[1].ids[7] === 39));
    await tap("#menu");
    await page.getByText("Эффекты и управление", { exact: true }).tap();
    await tap("#side");
    await tap("#close");
    assert(
      await page.evaluate(
        () =>
          document.querySelector("#loadout").getBoundingClientRect().x <
          innerWidth / 2,
      ),
    );
    await tap("#fight");
    await tap("#pause");
    await tap("#speed");
    await tap("#jump");
    assert(await page.isVisible("#outputTotal"));
    await tap("#jump");
    await tap("#journal");
    await page.waitForSelector("#events");
    await tap("#close");
    const turn = await page.evaluate(() => b.turn);
    await resize(390, 844);
    assert(await page.isVisible("#arena"));
    assert(await page.isVisible("#shop"));
    for (const [w, h] of [
      [568, 320],
      [667, 375],
      [844, 390],
      [932, 430],
      [1024, 480],
    ]) {
      await resize(w, h);
      await layout("combat");
    }
    assert(
      await page.evaluate((t) => paused && b.turn === t && s.speed === 2, turn),
    );
    await tap("#pause");
    await page.waitForFunction(() => b.turn > 6);
    assert.deepEqual(errors, []);
    console.log(
      "Wide UI, rotation, mirrored controls, plan ownership and transfer OK",
    );
  } finally {
    await browser.close();
  }
})();
