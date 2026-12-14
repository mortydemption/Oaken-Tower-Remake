import fs from "node:fs";
import assert from "node:assert/strict";
import { chromium } from "playwright";
const { fresh, setup, tick, roll, items } = Function(
  fs.readFileSync("public/core.js", "utf8") +
    ";return {fresh,setup,tick,roll,items}",
)();
function simulate(s) {
  let b = setup(s);
  while (b.hp && b.enemy) tick(s, b);
  assert(b.turn <= 60 && b.hp >= 0 && b.enemy >= 0);
  return b;
}
for (let mode of ["random", "upgrade", "poison"]) {
  let results = Array(13).fill(0);
  for (let run = 0; run < 1000; run++) {
    let s = fresh();
    while (s.lives && s.round <= 12) {
      for (let j = 0; j < 8; j++) {
        let options = s.shop.filter(
          (n) =>
            n !== null &&
            s.gold >= items[n][2] &&
            (s.slots.some((x) => x && x.id === n && x.l < 3) ||
              (s.slots.includes(null) && !s.slots.some((x) => x?.id === n))),
        );
        if (mode === "random") options.sort(() => Math.random() - 0.5);
        else options.sort((a, b) => score(b) - score(a));
        function score(n) {
          return (
            (mode === "poison" && [8, 9, 10].includes(n) ? 10 : 0) +
            Number(s.slots.some((x) => x?.id === n))
          );
        }
        if (!options.length) {
          if (s.gold < 5) break;
          s.gold -= 2;
          s.shop = roll(s);
          continue;
        }
        let id = options[0],
          x = s.slots.find((x) => x?.id === id);
        if (x) x.l++;
        else s.slots[s.slots.indexOf(null)] = { id, l: 1 };
        s.gold -= items[id][2];
        s.shop[s.shop.indexOf(id)] = null;
      }
      let b = simulate(s);
      if (b.hp) {
        if (s.round % 3 === 0) s.perks.push([1, 3, 0, 5][s.round / 3 - 1]);
        s.round++;
        s.gold += 6;
      } else {
        s.lives--;
        s.gold += 4;
      }
      s.shop = roll(s);
    }
    results[s.round - 1]++;
  }
  console.log(mode, results);
}
if (process.argv.includes("--sim")) process.exit();
const browser = await chromium.launch();
try {
  for (let width of [390, 1366]) {
    const page = await browser.newPage({
      viewport: { width, height: 830 },
      hasTouch: true,
    });
    let errors = [];
    page.on("pageerror", (e) => errors.push(e));
    await page.goto(process.env.GAME_URL || "http://localhost:4173");
    await page.tap('[data-buy="0"]');
    await page.tap('[data-buy="1"]');
    await page.tap(".slot");
    await page.tap("dialog .gold");
    await page.tap(".slot:nth-child(4)");
    await page.reload();
    assert.equal(await page.evaluate(() => s.slots[0].id), 9);
    await page.tap("#fight");
    await page.tap("#pause");
    await page.tap("#speed");
    await page.tap("#speed");
    await page.tap("#pause");
    await page.waitForSelector("dialog[open]");
    assert.equal(await page.textContent("dialog h2"), "Победа!");
    await page.tap("dialog .gold");
    assert.equal(await page.evaluate(() => s.round), 2);
    await page.tap("#lock");
    await page.tap("#reroll");
    await page.tap("#help");
    await page.tap("#close");
    await page.tap("#menu");
    await page.getByText("Перенести поход",{exact:true}).tap();
    await page.tap("#load");
    await page.tap("dialog .gold");
    await page.waitForFunction(()=>navigator.serviceWorker.controller!==null,null,{timeout:15000});
    await page.context().setOffline(true);
    await page.reload();
    await page.waitForSelector("#fight");
    assert.equal(await page.evaluate(() => s.round), 2);
    assert.deepEqual(errors, []);
    console.log(width, "passed");
  }
} finally {
  await browser.close();
}
