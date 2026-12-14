import fs from "node:fs";
import assert from "node:assert/strict";
import { chromium } from "playwright";
const {
  equipLegacy,
  skyFork,
  fresh,
  setup,
  tick,
  roll,
  items,
  links,
  migrate,
  relicLevel,
  embark,
  planRoad,
  takePendant,
  settleRoad,
  currentSite,
  planVisit,
  acceptVisit,
  synergies,
  service,
  settleGuild,
  validGuild,
  availableHunts,
  setSeal,
  practice,
  earned,
} = Function(
  fs.readFileSync("public/trails.js", "utf8") +
    fs.readFileSync("public/marches.js", "utf8") +
    fs.readFileSync("public/city.js", "utf8") +
    fs.readFileSync("public/core.js", "utf8") +
    fs.readFileSync("public/equipment.js", "utf8") +
    fs.readFileSync("public/paths.js", "utf8") +
    fs.readFileSync("public/mastery.js", "utf8") +
    fs.readFileSync("public/sky.js", "utf8") +
    fs.readFileSync("public/guild.js", "utf8") +
    ";return {equipLegacy,skyFork,fresh,setup,tick,roll,items,links,migrate,relicLevel,embark,planRoad,takePendant,settleRoad,currentSite,planVisit,acceptVisit,synergies,service,settleGuild,validGuild,availableHunts,setSeal,practice,earned}",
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
assert.equal(at([12, null, 5], 27).event.hit, 10);
assert.equal(at([1, 0], 28).event.hit, 21);
assert.equal(at([13], 31).event.hit, 0);
assert.equal(at([3, 13], 28).event.hit, 18);
assert.equal(at([9], 150).b.poison, 10);
assert.equal(at([5, 14], 40).b.ready[0], 48);
assert.equal(at([14, 5], 40).b.ready[1], 48);
assert.equal(at([7], 46).b.next, 24);
for (let id = 0; id < items.length; id++)
  for (let level = 1; level <= 3; level++)
    assert.doesNotMatch(items[id][1](level), /undefined|NaN/);

assert.equal(at([17, 24], 22).b.poison, 2);
assert.equal(at([28], 25).event.hit, 16);
assert.equal(at([null, 28], 25).event.hit, 10);
assert.equal(at([0, 30, 9], 33).event.hit, 26);
assert.equal(at([31], 72).event.hit, 36);
assert.equal(at([5, 21], 28).b.ready[0], 29);
assert.equal(at([21, 5], 28).b.ready[1], 29);
for (let id = 0; id < 64; id++) {
  const { b } = at([id], items[id][3]);
  assert.equal(b.totals[0].casts, 1);
  assert(Number.isFinite(b.enemy + b.hp + b.shield + b.poison));
}
assert.equal(items.length, 112);
assert.deepEqual(
  links(fresh()).map((x) => x.k),
  [0, 7, 10, 30],
);
assert.equal(at([null, null, null, 32, 52], 27).event.hit, 11);
assert.equal(at([32, null, null, null, 52], 27).event.hit, 17);
assert.equal(at([39, 57], 29).event.hit, 42);
assert.equal(at([null, null, null, 32, 13], 28).event.hit, 0);
assert.equal(setup(embark(1)).shield, 14);
assert.deepEqual(
  links(embark(2)).map((x) => x.k),
  [8, 25, 32],
);
const old = migrate({
  ...fresh(),
  slots: [{ id: 2, l: 2 }, null, null, null, null, null],
  shop: [0, 1, 2, 3],
  relics: undefined,
});
assert.deepEqual(
  [old.slots.length, old.slots[0].l, old.shop.length, old.relics.length],
  [8, 2, 5, 2],
);
for (let id = 64; id < 80; id++) {
  const game = embark(0);
  game.relics[0] = { id, l: 3 };
  const battle = setup(game);
  assert.equal(battle.build.relic[id - 64], 3);
  for (let j = 0; j < 60; j++) tick(game, battle);
  assert(Number.isFinite(battle.enemy + battle.hp + battle.shield));
}
const daily = { ...fresh(), hero: 0, daily: "test", seed: 1 };
const clone = structuredClone(daily);
// Haste must never produce a self-sustaining loop between the book and Echo.
{
  const game = fresh();
  game.slots = [{ id: 14, l: 3 }, { id: 13, l: 3 }, null, null, null, null];
  const battle = setup(game);
  battle.enemy = battle.hp = 100000;
  for (let i = 0; i < 200; i++) tick(game, battle);
  assert(battle.totals[0].casts <= 10 && battle.totals[1].casts <= 14);
}
for (let i = 0; i < 20; i++) assert.deepEqual(roll(daily), roll(clone));
assert.equal(at([5, 4, 21], 1).b.shield, 3);
assert.equal(at([0, 1, 3], 30).event.burn, 9);
assert.equal(at([9, 24, 25], 157).b.poison, 12);
assert.equal(at([28, 29, 31], 25).event.hit, 20);
assert.equal(synergies.length, 86);
const piece = (id) => ({ id, l: 1 });
for (let k = 0; k < synergies.length; k++) {
  const [title, test, partners, , rule, relic, element] = synergies[k];
  const game = fresh();
  game.slots.fill(null);
  const id = items.findIndex((_, id) => test(id));
  game.slots[0] = piece(id);
  game.slots[1] = piece(partners.find((n) => n !== id));
  const enabled = () => links(game).some((x) => x.k === k);
  if (relic != null) {
    assert(!enabled(), title);
    game.relics[0] = piece(relic);
  }
  if (element != null) {
    assert(!enabled(), title);
    game.slots[4] = piece(element * 4);
  }
  assert(enabled(), title);
  const battle = setup(game);
  battle.hp = battle.top = battle.enemy = battle.max = 10000;
  for (let j = 0; j < 180; j++) tick(game, battle);
  assert(Number.isFinite(battle.hp + battle.enemy + battle.shield), title);
  assert(battle.totals[0].casts > 0, title);
  game.slots[7] = game.slots[1];
  game.slots[1] = null;
  assert(!enabled(), title);
}
for (let id = 32; id <= 47; id++) {
  const outcomes = new Set();
  for (const support of [0, 5, 9, 10, 15, 22, 34, 48, 50, 52, 57, 63]) {
    if (id === support) continue;
    const game = fresh();
    game.slots.fill(null);
    game.slots[0] = piece(id);
    game.slots[1] = piece(support);
    const battle = setup(game);
    battle.enemy = 10000;
    for (let i = 0; i < 130; i++) tick(game, battle);
    outcomes.add(JSON.stringify(battle.totals[0]));
  }
  assert(outcomes.size >= 4, items[id][0]);
}
for (let k = 0; k < 8; k++) {
  for (let choice = 0; choice <= 3; choice++) {
    const game = {
      ...embark(0),
      met: [],
      guest: k,
      lives: 2,
      relics: [piece(64), null],
    };
    assert(service(game).possible);
    assert(acceptVisit(game, choice));
    assert(!acceptVisit(game, choice));
    if (choice <= 1) {
      assert.equal(game.unique, 80 + k * 2 + choice);
      const battle = setup(game);
      battle.hp = battle.top = battle.enemy = battle.max = 10000;
      for (let j = 0; j < 200; j++) tick(game, battle);
      assert(Number.isFinite(battle.hp + battle.enemy + battle.shield));
    }
    assert.deepEqual(game.met, [k]);
  }
}
for (const game of [daily, clone]) {
  for (const round of [3, 6, 9, 11]) {
    game.round = round;
    planVisit(game);
    assert(acceptVisit(game, 3));
  }
  assert.equal(new Set(game.met).size, 4);
}
assert.deepEqual(daily, clone);

{
  const g = embark(0);
  const before = structuredClone(g);
  assert.deepEqual(practice(g), practice(g));
  assert.deepEqual(g, before);
  assert(!setSeal(g, 0, 0));
  for (let k = 0; k < 6; k++) {
    const run = { ...embark(1), round: k + 1, hunt: k };
    const bare = setup({ ...run, hunt: null }),
      b = setup(run);
    assert(validGuild(run));
    if (k === 0) assert(b.armor > bare.armor);
    if (k === 1) assert(b.delay < bare.delay && b.atk > bare.atk);
    if (k === 3) assert(b.ready[0] === bare.ready[0] + 12);
    if (k === 4) assert.equal(b.deadline, 220);
    b.enemy = 40;
    b.turn = b.delay - 1;
    b.next = 1;
    b.ready.fill(Infinity);
    tick(run, b);
    if (k === 2) assert(b.enemy > 40);
    if (k === 5) assert(b.armor > bare.armor);
    settleGuild(run, false);
    assert.equal(earned(run), 0);
    run.hunt = k;
    settleGuild(run, true);
    assert.equal(earned(run), 1);
    assert.equal(availableHunts(run).length, 0);
    assert(setSeal(run, 0, 0));
    assert(!setSeal(run, 1, 1));
    assert(!validGuild({ ...run, marks: Array(8).fill(0) }));
  }
  const base = practice(g);
  g.bounties = 1;
  setSeal(g, 0, 0);
  assert(practice(g).total > base.total);
  setSeal(g, 0, 1);
  assert(practice(g).guard > base.guard);
  setSeal(g, 0, 2);
  const t = setup(g);
  while (t.turn < 81) tick(g, t);
  assert.equal(t.ready[1], 92);
  setSeal(g, 0, 3);
  const u = setup(g);
  u.hp = 10;
  while (u.turn < 27) tick(g, u);
  assert.equal(u.hp, 13);
}
function simulate(s) {
  // Daily seed keeps shops comparable across ranks. Only actual daily fights exclude city bonuses.
  let b = setup(s.charter ? { ...s, daily: undefined } : s);
  while (b.hp && b.enemy) tick(s, b);
  assert(b.turn <= 400 && b.hp >= 0 && b.enemy >= 0);
  return b;
}
for (let mode of [
  "random",
  "upgrade",
  "poison",
  "fire",
  "ice",
  "ether",
  "weapon",
  "armour",
]) {
  const wins = [0, 0, 0];
  let results = Array(13).fill(0);
  let seed = 28789;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let run = 0; run < 1000; run++) {
    let s = {
      ...embark(run % 3),
      daily: "test",
      seed: Math.imul(run + 42, 2654435761) >>> 0,
    };
    s.talents = Array(3).fill(
      Number(process.env.BRANCH ?? Math.floor(run / 3) % 3),
    );
    if (process.env.RANK != null)
      s.charter = [10, 10, 10, 1, 3, +process.env.RANK];
    if (process.env.BANNER != null) {
      const banner = Number(process.env.BANNER);
      s.charter = [...(s.charter ?? [1, 0, 0, 0, 0, 0]), 0, banner];
      if (banner === 2) s.gold += 4;
    }
    if (process.env.KIT) equipLegacy(s, +process.env.KIT);
    if (process.env.SKY != null) s.sky = [Number(process.env.SKY)];
    if (run % 2 || s.sky || s.kit) s.shop = roll(s);
    while (s.lives && s.round <= 12) {
      for (let j = 0; j < 8; j++) {
        const row = (n) => (n >= 64 ? s.relics : s.slots);
        let options = s.shop.filter(
          (n) =>
            n !== null &&
            s.gold >= items[n][2] &&
            (row(n).some((x) => x && x.id === n && x.l < 3) ||
              (row(n).includes(null) && !row(n).some((x) => x?.id === n))),
        );
        if (mode === "random") options.sort(() => rand() - 0.5);
        else options.sort((a, b) => score(b) - score(a));
        function score(n) {
          return (
            (["fire", "ice", "poison", "ether", "weapon", "armour"].indexOf(
              mode,
            ) === (n < 32 ? (n >> 2) & 3 : n < 48 ? 4 : n < 64 ? 5 : 6)
              ? 10
              : 0) + Number(row(n).some((x) => x?.id === n))
          );
        }
        if (!options.length) {
          if (s.gold < 5) break;
          s.gold -= 2;
          s.shop = roll(s);
          continue;
        }
        let id = options[0],
          x = row(id).find((x) => x?.id === id);
        if (x) x.l++;
        else row(id)[row(id).indexOf(null)] = { id, l: 1 };
        s.gold -= items[id][2];
        s.shop[s.shop.indexOf(id)] = null;
      }
      if (
        process.argv.includes("--hunt") &&
        s.lives === 3 &&
        availableHunts(s).length
      )
        s.hunt = availableHunts(s)[run % 2];
      if (
        !process.argv.includes("--no-road") &&
        currentSite(s)?.choice === null
      ) {
        takePendant(s, run % 2, process.argv.includes("--risk"));
        s.anchor = s.slots.reduce(
          (best, x, i) =>
            x && (!s.slots[best] || items[x.id][3] < items[s.slots[best].id][3])
              ? i
              : best,
          0,
        );
      }
      let b = simulate(s);
      settleRoad(s, !!b.hp);
      if (s.hunt != null) {
        if (b.hp) s.gold += 2;
        settleGuild(s, !!b.hp);
        if (b.hp) setSeal(s, earned(s) - 1, earned(s) - 1);
      }
      if (b.hp) {
        s.gold += 8 + 2 * relicLevel(s, 76) + 3 * s.perks.includes(2);
        if (s.round % 3 === 0) {
          const opts = [0, 1, 2, 3, 4, 5]
            .filter((i) => !s.perks.includes(i))
            .sort(() => rand() - 0.5)
            .slice(0, 3);
          s.perks.push([1, 3, 0, 4, 5, 2].find((i) => opts.includes(i)));
        }
        if (s.sky && [4, 8].includes(s.round)) s.sky.push(skyFork(s)[run % 2]);
        s.round++;
      } else {
        s.lives--;
        s.gold += 5 + 2 * relicLevel(s, 76) + 3 * s.perks.includes(2);
      }
      s.shop = roll(s);
      if (b.hp) {
        planVisit(s);
        planRoad(s);
        if (s.guest != null) {
          const choice =
            s.unique == null || rand() < 0.28 ? Number(rand() > 0.5) : 2;
          if (!acceptVisit(s, choice)) acceptVisit(s, 3);
        }
      }
    }
    results[s.round - 1]++;
    if (s.round === 13) wins[s.hero]++;
  }
  console.log(mode, results[12], wins);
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
    await page.tap("#enter");
    await page.tap("#class0");
    await page.locator(".filled").first().hover();
    assert(await page.locator("#tip").isVisible());
    assert.match(await page.innerText("#tip"), /Стальной меч/);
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
    assert.equal(await page.evaluate(() => s.gold), 12);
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
    await page.tap("#class2");
    assert.equal(await page.evaluate(() => s.slots[1].id), 57);
    assert.deepEqual(errors, []);
    console.log(width, "passed");
  }
} finally {
  await browser.close();
}
