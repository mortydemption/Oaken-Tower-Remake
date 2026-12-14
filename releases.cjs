const { chromium, webkit } = require("playwright"),
  assert = require("node:assert/strict");
const fixture = require("./docs/position-v20.json").example;
const version = Number(
  process.argv[2] ||
    require("fs")
      .readFileSync("public/sw.js", "utf8")
      .match(/runosvet-v(\d+)/)[1],
);
const cases = {};
cases[21] = async (p, tap) => {
  const result = await p.evaluate((game) => {
    const before = trial(game);
    [game.slots[0], game.slots[2]] = [game.slots[2], game.slots[0]];
    const after = trial(game);
    const empty = fresh();
    empty.slots.fill(null);
    const timed = trial({
      ...empty,
      slots: [{ id: 5, l: 3 }, ...Array(7).fill(null)],
    });
    return [
      before.state.enemy,
      after.state.hp,
      after.win,
      timed.state.turn === timed.state.deadline,
    ];
  }, fixture.game);
  assert.deepEqual(result, [127, 4, true, true]);
  await p.evaluate((game) => {
    s = game;
    playMode(s);
    start({ confirmed: true });
    clearInterval(timer);
    while (running) step();
  }, fixture.game);
  await p.waitForSelector("#studyLoss");
  const before = await p.evaluate(() =>
    JSON.stringify([s, localStorage.rvCity]),
  );
  await tap("#studyLoss");
  await tap('[data-tile="0"]');
  await tap('[data-tile="2"]');
  await tap("#retryTrial");
  assert(await p.isVisible("#replay .success"));
  assert.equal(
    await p.evaluate(() => JSON.stringify([s, localStorage.rvCity])),
    before,
  );
  await tap("#useTrial");
  assert.equal(await p.evaluate(() => s.slots[0].id), 43);
  await p.evaluate(() => undoTrade());
  assert.equal(await p.evaluate(() => s.slots[0].id), 32);
};
cases[22] = async (p, tap) => {
  await p.evaluate((game) => {
    s = game;
    remember();
    s = fresh();
    save();
    cityWrite(cityStart());
  }, fixture.game);
  await tap("#history");
  await tap(".record");
  await tap("#storeDraft");
  await tap("#trackDraft");
  const profile = await p.evaluate(() => validateProfile(profileRead()));
  assert.equal(profile.data.rvDesigns.active, 0);
  await tap("#close");
  await tap("#enter");
  await tap("#class0");
  await tap("#plansButton");
  await tap("#designs");
  await tap("#design0");
  await tap("#applyDraft");
  assert(
    await p.evaluate(
      () => s.slots.filter(Boolean).length === 3 && s.gold === 12,
    ),
  );
  const second = await p.context().browser().newPage();
  try {
    await second.goto(p.url());
    assert(
      await second.evaluate((a) => {
        replaceProfile(a);
        replaceProfile(a);
        const before = JSON.stringify(profileRead().data);
        a.data.rvCity.stock[0] = -12;
        try {
          replaceProfile(a);
          return false;
        } catch {}
        return (
          JSON.stringify(profileRead().data) === before &&
          designBook().list.length === 1 &&
          cityRead().stock[0] === 32
        );
      }, profile),
    );
  } finally {
    await second.close();
  }
};

(async () => {
  const browser = await (process.env.WEBKIT ? webkit : chromium).launch();
  try {
    for (const [key, test] of Object.entries(cases)) {
      if (+key > version || (process.env.ONLY && +key !== version)) continue;
      const p = await browser.newPage({
        viewport: { width: 430, height: 739 },
        hasTouch: true,
        isMobile: true,
        reducedMotion: "reduce",
      });
      p.setDefaultTimeout(6500);
      const errors = [];
      p.on("pageerror", (e) => {
        console.error(e.message);
        errors.push(e.message);
      });
      await p.goto(process.env.GAME_URL || "http://localhost:4173");
      await p.waitForSelector("#enter");
      await test(p, (k) => p.tap(k));
      assert.deepEqual(errors, []);
      await p.close();
      console.log("v" + key, "OK");
    }
  } finally {
    await browser.close();
  }
})();
