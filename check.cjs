const { chromium } = require("playwright");
(async () => {
  let browser = await chromium.launch();
  await Promise.all(
    [1440, 390, 768, 320].map(async (width) => {
      let p = await browser.newPage({
        viewport: { width, height: width > 1000 ? 900 : 844 },
      });
      p.on("pageerror", console.log);
      await p.goto("http://localhost:4173");
      await p.evaluate(() => document.fonts.ready);
      await p.screenshot({ path: "/tmp/title" + width + ".jpg" });
      await p.click("#enter");
      if (await p.locator("#class0").isVisible()) await p.click("#class0");
      await p.mouse.move(0, 0);
      console.log(
        width,
        await p.evaluate(() => [
          document.body.scrollWidth,
          document.body.scrollHeight,
        ]),
      );
      await p.screenshot({ path: "/tmp/s" + width + ".jpg", fullPage: true });
    }),
  );
  await browser.close();
})();
