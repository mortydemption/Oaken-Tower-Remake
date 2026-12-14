const { chromium, webkit } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await (process.env.WEBKIT ? webkit : chromium).launch();
  try {
    const page = await browser.newPage({
      hasTouch: true,
      reducedMotion: "reduce",
    });
    const issues = [];
    page.on("pageerror", (err) => issues.push(err.message));
    page.setDefaultTimeout(6000);
    await page.goto(process.env.GAME_URL || "http://localhost:4173");
    const tap = (selector) => page.tap(selector);
    const shot = async (name) => {
      if (process.env.SHOTS)
        await page.screenshot({ path: "/tmp/q" + name + ".jpg" });
    };
    const sizes = [
      [320, 568],
      [360, 640],
      [375, 667],
      [390, 844],
      [430, 932],
      [568, 320],
      [844, 390],
      [1024, 480],
      [768, 1024],
      [1024, 600],
      [1024, 768],
      [1280, 720],
      [1366, 768],
      [1440, 900],
      [1920, 1080],
    ];
    async function check(phase, selectors) {
      for (const [width, height] of sizes) {
        await page.setViewportSize({ width, height });
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.waitForTimeout(230);
        const errors = await page.evaluate((selectors) => {
          const errors = [];
          if (document.documentElement.scrollWidth > innerWidth + 1)
            errors.push("overflow");
          for (const sel of selectors) {
            const el = document.querySelector(sel);
            if (!el) {
              errors.push("missing " + sel);
              continue;
            }
            const { left, right, top, bottom } = el.getBoundingClientRect();
            if (left < -1 || right > innerWidth + 1 || right === left)
              errors.push(sel + " x" + left + "-" + right);
            if (bottom > innerHeight + 1 || top < 0) {
              if (
                innerWidth >= 961 ||
                ["#enter", "#sendGuide", "#fight"].includes(sel)
              )
                errors.push(sel + " y" + Math.round(bottom));
            } else if (
              !el.contains(
                document.elementFromPoint(
                  (left + right) / 2,
                  (top + bottom) / 2,
                ),
              )
            )
              errors.push(sel + " blocked");
          }
          return errors;
        }, selectors);
        if (errors.length) issues.push([phase, width, height, errors]);
        if (errors.length || [320, 390, 568, 1024].includes(width))
          await shot(phase + width + "-" + height);
      }
    }
    await check("home", ["#enter", "#town", "#atlas", "#daily", "#howToPlay"]);
    await page.setViewportSize({ width: 390, height: 844 });
    await tap("#howToPlay");
    await tap('[data-section="3"]');
    await shot("guide");
    await tap('#fieldGuide [data-open="1"]');
    await page.waitForSelector("#openTrails[aria-pressed=true]");
    await check("town", [
      "#stocks",
      "#townNav [data-page='0']",
      "#openTrails",
      "#worldKey",
      "#close",
      "#sendGuide",
    ]);
    await page.setViewportSize({ width: 390, height: 844 });
    await shot("town");
    await tap("#stocks");
    await shot("treasury");
    assert.equal(await page.locator("#treasury .ore").count(), 4);
    await tap('#treasury [data-area="1"]');
    await page.waitForSelector('#valley [data-area="1"][aria-pressed=true]');
    await tap("#worldKey");
    await tap('#townNav [data-page="0"]');
    await tap("#close");
    await tap("#enter");
    await tap("#class0");
    await tap("#manual");
    await page.waitForSelector('[data-section="1"][aria-pressed=true]');
    await tap('#fieldGuide [data-open="1"]');
    assert.equal(await page.textContent("dialog h2"), "Резонанс школ");
    await tap("#close");
    await tap("#menu");
    await shot("menu");
    await page
      .getByText("Мой город", { exact: true })
      .filter({ visible: true })
      .click();
    await tap("#returnTown");
    await page.evaluate(() => {
      s.round = 5;
      s.road = [{ round: 5, site: 3, choice: null, risk: false }];
      draw();
    });
    await tap("#guide");
    await page.waitForSelector("#siteService");
    await tap("#close");
    await check("prep", [
      "#fight",
      "#help",
      "#menu",
      "#plansButton",
      "#relations",
      "#guide",
    ]);
    await page.evaluate(() => {
      s.round = 8;
      s.slots = [32, 20, 49, 0, 44, 19, 12, 4].map((id, i) => ({
        id,
        l: 1 + (i % 3),
      }));
      s.relics = [
        { id: 64, l: 1 },
        { id: 71, l: 1 },
      ];
      s.shop = [23, 75, 14, 55, 32];
      s.unique = 81;
      s.bounties = 1;
      planRoad(s);
      draw();
    });
    await check("late", ["#fight", "#plansButton", "#relations", "#guide"]);
    assert.deepEqual(issues, []);
    console.log(
      "15 sizes, home, guide, city, menu, gifts and late run controls OK",
    );
  } finally {
    await browser.close();
  }
})();
