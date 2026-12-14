import fs from "node:fs";
import assert from "node:assert/strict";
import { chromium } from "playwright";
const { fresh, setup, tick, roll, items } = Function(
  fs.readFileSync("public/core.js", "utf8") +
    ";return {fresh,setup,tick,roll,items}",
)();

function at(ids, time) {
  const s = fresh();
  s.slots = s.slots.map((_, i) =>
    ids[i] == null ? null : { id: ids[i], l: 1 },
  );
  const b = setup(s);
  b.max = b.enemy = 10000;
  let event;
  while (b.turn < time) event = tick(s, b);
  return { b, event };
}
assert.equal(at([0], 23).event.hit, 7);
assert.equal(at([null, null, null, 0], 23).event.hit, 7);
assert.equal(at([4, 5], 150).event.fired.length, 2);
assert.equal(at([5, 12], 27).event.hit, 16);
assert.equal(at([12, null, 5], 27).event.hit, 9);
assert.equal(at([1, 0], 28).event.hit, 18);
assert.equal(at([13], 31).event.hit, 0);
assert.equal(at([3, 13], 31).event.hit, 15);
assert.equal(at([9], 150).b.poison, 10);
assert.equal(at([5, 14], 40).b.ready[0], 48);
assert.equal(at([14, 5], 40).b.ready[1], 48);
assert.equal(at([7], 46).b.next, 24);
for (let id = 0; id < items.length; id++)
  for (let level = 1; level <= 3; level++)
    assert.doesNotMatch(items[id][1](level), /undefined|NaN/);
function simulate(s) {
  let b = setup(s);
  while (b.hp && b.enemy) tick(s, b);
  assert(b.turn <= 400 && b.hp >= 0 && b.enemy >= 0);
  return b;
}
for (let mode of ["random", "upgrade", "poison", "fire", "ice", "ether"]) {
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
            (["fire", "ice", "poison", "ether"].indexOf(mode) === n >> 2
              ? 10
              : 0) + Number(s.slots.some((x) => x?.id === n))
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
        if (s.round % 3 === 0) {
          const opts = [0, 1, 2, 3, 4, 5]
            .filter((i) => !s.perks.includes(i))
            .sort(() => Math.random() - 0.5)
            .slice(0, 3);
          s.perks.push([1, 3, 0, 4, 5, 2].find((i) => opts.includes(i)));
        }
        s.round++;
        s.gold += 6 + 3 * s.perks.includes(2);
      } else {
        s.lives--;
        s.gold += 4 + 3 * s.perks.includes(2);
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
    await page.locator(".filled").first().hover();
    assert(await page.locator("#tip").isVisible());
    assert.match(await page.innerText("#tip"), /Горение/);
    for (const el of await page.locator(".inspect").all()) {
      await el.hover();
      const box = await page.locator("#tip").boundingBox();
      assert(
        box &&
          box.x >= 0 &&
          box.x + box.width <= width &&
          box.y >= 0 &&
          box.y + box.height <= 830,
      );
    }
    await page.tap(".inspect");
    assert.equal(await page.evaluate(() => s.gold), 10);
    await page.tap("#close");
    await page.tap('[data-buy="0"]');
    await page.tap('[data-buy="1"]');
    await page.tap(".slot");
    await page.tap("dialog .gold");
    await page.tap(".slot:nth-child(4)");
    await page.reload();
    assert.equal(await page.evaluate(() => s.slots[0].id), 9);
    await page.tap("#fight");
    await page.tap("#pause");
    const turn = await page.evaluate(() => b.turn);
    await page.waitForTimeout(200);
    assert.equal(await page.evaluate(() => b.turn), turn);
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
    await page.getByText("Перенести поход", { exact: true }).tap();
    await page.tap("#load");
    await page.tap("dialog .gold");
    await page.waitForFunction(
      () => navigator.serviceWorker.controller !== null,
      null,
      { timeout: 15000 },
    );
    await page.context().setOffline(true);
    await page.reload();
    await page.waitForSelector("#fight");
    assert.equal(await page.evaluate(() => s.round), 2);
    await page.tap("#menu");
    await page.getByText("Начать заново", { exact: true }).tap();
    await page.tap("dialog .gold");
    await page.getByText("Эфир · Полярис и Эхо", { exact: true }).tap();
    assert.equal(await page.evaluate(() => s.slots[1].id), 13);
    assert.deepEqual(errors, []);
    console.log(width, "passed");
  }
} finally {
  await browser.close();
}
