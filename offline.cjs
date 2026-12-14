const { chromium, webkit } = require("playwright"),
  http = require("node:http"),
  fs = require("node:fs"),
  assert = require("node:assert/strict");
(async () => {
  let phase = 0;
  const server = http.createServer((req, res) => {
    if (phase === 4) return res.writeHead(503).end();
    const file = req.url.slice(1) || "index.html";
    if (!/^[\w.-]+$/.test(file) || !fs.existsSync("public/" + file))
      return res.writeHead(404).end();
    res.setHeader(
      "Content-Type",
      {
        js: "application/javascript",
        css: "text/css",
        html: "text/html",
        webp: "image/webp",
        woff2: "font/woff2",
      }[file.split(".").pop()] || "application/octet-stream",
    );
    res.setHeader("Cache-Control", "no-store");
    if (file === "sw.js" && phase === 0)
      return res.end(
        'self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()))',
      );
    if (file === "city.js" && phase === 1)
      return res.end("// incomplete release");
    fs.createReadStream("public/" + file).pipe(res);
  });
  const browser = await (process.env.WEBKIT ? webkit : chromium).launch();
  try {
    await new Promise((r) => server.listen(0, "127.0.0.1", r));
    const page = await browser.newPage();
    page.setDefaultTimeout(8000);
    await page.goto(
      process.env.GAME_URL || "http://127.0.0.1:" + server.address().port + "/",
    );
    await page.waitForFunction(
      async () => !!(await navigator.serviceWorker.getRegistration())?.active,
    );
    await page.evaluate(() => {
      const c = cityStart();
      c.name = "Дозор";
      cityWrite(c);
    });
    if (!process.env.GAME_URL) {
      for (phase = 1; phase <= 2; phase++) {
        const state = await page.evaluate(async () => {
          const reg = await navigator.serviceWorker.ready;
          return new Promise((resolve, reject) => {
            const timeout = setTimeout(
              () => reject(Error("update timeout")),
              12000,
            );
            reg.onupdatefound = () => {
              const w = reg.installing;
              w.onstatechange = () => {
                if (["redundant", "activated"].includes(w.state)) {
                  clearTimeout(timeout);
                  resolve(w.state);
                }
              };
            };
            reg.update().catch(reject);
          });
        });
        assert.equal(state, phase === 1 ? "redundant" : "activated");
      }
    }
    await page.waitForFunction(
      () => navigator.serviceWorker.controller?.state === "activated",
    );
    const cache = await page.evaluate(() => caches.keys());
    assert.ok(cache.some((x) => x.startsWith("runosvet-v27-")));
    if (!process.env.GAME_URL) phase = 4;
    if (!process.env.WEBKIT) await page.context().setOffline(true);
    await page.reload();
    await page.click("#town");
    await page.waitForFunction(() => battleBank?.duration > 23.9);
    await page.click("#worldKey");
    assert.equal(await page.evaluate(() => cityRead().name), "Дозор");
    assert.equal(await page.locator("#landBoard .landPoint").count(), 9);
    console.log("Offline map and city OK", cache);
  } finally {
    await browser.close();
    server.close();
  }
})();
