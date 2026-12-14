// Use separate contexts and block all network access after the shell loads.
const { chromium, webkit } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const browsers = [];
  try {
    for (const engine of [chromium, webkit])
      browsers.push(
        await engine.launch(
          engine === chromium && process.env.CHROME_BIN
            ? { executablePath: process.env.CHROME_BIN }
            : {},
        ),
      );
    const pages = await Promise.all(
      browsers.map(async (b) => {
        const p = await b.newPage({
          serviceWorkers: "block",
          isMobile: true,
          hasTouch: true,
          viewport: { width: 430, height: 739 },
        });
        await p.goto(process.env.GAME_URL || "http://localhost:4173");
        await p.context().setOffline(true);
        return p;
      }),
    );
    for (const [a, b] of [pages, [...pages].reverse()]) {
      await a.evaluate(() => relayDraft(71, []));
      await a.tap("#playLeg");
      await a.tap("#playLeg");
      const invite = await a.inputValue("#relayText");
      await b.evaluate(() => relayLobby());
      await b.fill("#relayText", invite);
      await b.tap("#importRelay");
      await b.tap("#playLeg");
      await b.tap("#playLeg");
      const code = await b.inputValue("#relayText");
      const views = await Promise.all(
        [a, b].map((p) =>
          p.evaluate((code) => {
            relayReport(code);
            const { seed, steps } = readRelay(code);
            return trial(seaGame(relayGame(seed, steps, 2))).trace;
          }, code),
        ),
      );
      assert.deepEqual(views[0], views[1]);
    }
    console.log("Two offline B1 roundtrips matched tick for tick");
  } finally {
    await Promise.all(browsers.map((b) => b.close()));
  }
})();
