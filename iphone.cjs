const { webkit, devices } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await webkit.launch();
  try {
    const page = await browser.newPage({
      ...devices["iPhone 15 Pro Max"],
      serviceWorkers: "block",
    });
    const issues = [];
    page.on("pageerror", (e) => issues.push(e.message));
    page.setDefaultTimeout(6000);
    // WebKit's simulated screen reports zero safe insets. Exercise both Safari and standalone layouts.
    await page.route(/\.css$/, async (route) => {
      const res = await route.fetch();
      await route.fulfill({
        response: res,
        body: (await res.text()).replace(
          /env\(safe-area-inset-(\w+)\)/g,
          "var(--test-$1,0px)",
        ),
      });
    });
    await page.goto(process.env.GAME_URL || "http://localhost:4173");
    const tap = (k) => page.tap(k);
    const sizes = [
      [430, 739],
      [814, 380],
      [932, 430, 0, 59, 21],
      [430, 932, 59, 0, 34],
    ];
    async function inspect(stage, keys) {
      for (const [width, height, top = 0, side = 0, bottom = 0] of sizes) {
        await page.setViewportSize({ width, height });
        await page.evaluate(
          ([top, side, bottom]) => {
            for (const [key, v] of Object.entries({
              top,
              left: side,
              right: side,
              bottom,
            }))
              document.documentElement.style.setProperty(
                "--test-" + key,
                v + "px",
              );
            window.scrollTo(0, 0);
          },
          [top, side, bottom],
        );
        await page.waitForTimeout(320);
        const fail = await page.evaluate(
          ({ top, side, bottom, keys }) => {
            const bad = [];
            if (document.documentElement.scrollWidth > innerWidth + 1)
              bad.push("page overflow");
            for (const key of keys) {
              const el = document.querySelector(key),
                r = el?.getBoundingClientRect();
              if (
                !r?.width ||
                r.left < side - 1 ||
                r.top < top - 1 ||
                r.right > innerWidth - side + 1 ||
                r.bottom > innerHeight - bottom + 1 ||
                !el.contains(
                  document.elementFromPoint(
                    r.left + r.width / 2,
                    r.top + r.height / 2,
                  ),
                )
              )
                bad.push([
                  key,
                  r && [r.left, r.top, r.right, r.bottom].map(Math.round),
                ]);
            }
            return bad;
          },
          { top, side, bottom, keys },
        );
        if (stage === "prep" && (await page.isVisible("#tip")))
          issues.push(["unexpected hover", width, height]);
        if (fail.length) issues.push([stage, width, height, fail]);
        if (process.env.SHOTS)
          await page.screenshot({
            path: "/tmp/ios" + stage + height + ".jpg",
            scale: "css",
          });
      }
    }
    await inspect("home", [
      "#enter",
      "#town",
      "#daily",
      "#howToPlay",
      ".togglesound",
    ]);
    await tap(".togglesound");
    await page.waitForFunction(
      () => battleBank?.duration > 23.9 && track && ctx.state === "running",
    );
    await inspect("mix", [
      "#close",
      "#muteAll",
      "#listen button:last-child",
      "[data-bus=battle]",
    ]);
    for (const n of [1, 2, 3, 4])
      await tap("#listen button:nth-child(" + n + ")");
    await tap("#close");
    await tap("#town");
    await tap("#openTrails");
    await inspect("town", ["#close", "#worldKey", "#stocks", "#sendGuide"]);
    await tap("#close");
    await tap("#enter");
    await tap("#class0");
    await inspect("prep", [
      "#help",
      "#sound",
      "#menu",
      "#jump",
      "#fight",
      ".slot",
      "#plansButton",
    ]);
    assert.equal(await page.isVisible("#tip"), false);
    await tap("#help");
    await inspect("help", ["#close", '[data-section="3"]']);
    await tap("#close");
    await tap("#sound");
    await tap("#muteAll");
    await tap("#muteAll");
    await tap("#close");
    await tap("#jump");
    await tap(".inspect");
    await tap("#close");
    await tap('[data-buy="0"]');
    await tap("#fight");
    await tap("#pause");
    await inspect("fight", ["#menu", "#jump", "#pause", "#speed", "#journal"]);
    await tap("#pause");
    await page.waitForTimeout(3800);
    assert(
      await page.evaluate(
        () =>
          ctx.state === "running" &&
          track.buffer.duration > 280 &&
          b.turn > 10 &&
          lastCue.size > 0,
      ),
    );
    await tap("#pause");
    await page.waitForTimeout(300);
    assert.equal(await page.evaluate(() => combatVoices.size), 0);
    assert.deepEqual(issues, []);
    console.log(
      "iPhone 15 Pro Max WebKit, DPR 3, safe areas, rotation, city, shop, sound, fight OK",
    );
  } finally {
    await browser.close();
  }
})();
