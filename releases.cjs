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

cases[23] = async (p, tap) => {
  await tap("#archive");
  await tap("[data-academy]");
  await tap('[data-lesson="0"]');
  const rows = await p.evaluate(() =>
    syllabi.flatMap((_, j) =>
      heroes.map((_, h) => {
        const initial = gradeLesson(j, lessonGame(j, h)).ok,
          win = [];
        for (let x = 0; x < 7; x++)
          for (let y = x + 1; y < 8; y++) {
            const g = lessonGame(j, h);
            [g.slots[x], g.slots[y]] = [g.slots[y], g.slots[x]];
            if (gradeLesson(j, g).ok) win.push([x, y]);
          }
        return { initial, win };
      }),
    ),
  );
  assert(
    rows.length === 12 && rows.every((x) => !x.initial && x.win.length >= 2),
  );
  for (const i of rows[0].win[0]) await tap('[data-tile="' + i + '"]');
  await tap("#testLesson");
  assert(await p.evaluate(() => honours() === 1));
  await tap("#allLessons");
  assert(await p.isVisible(".honour"));
};

cases[24] = async (p, tap) => {
  await p.evaluate(() => {
    let c = cityStart();
    c.lands.marks[0] = 2;
    cityWrite(c);
  });
  await tap("#town");
  await tap('#townNav [data-page="1"]');
  await tap(".crossing summary");
  await tap('[data-path="1"]');
  await tap("[data-lumber]");
  await tap("#close");
  await p.reload();
  assert(
    await p.evaluate(() => {
      const c = cityRead(),
        g = embark(0);
      g.trailRun = "demo";
      g.slots[2] = { id: 35, l: 1 };
      g.report = { shield: 0, dot: 0, time: 200 };
      if (c.stock[0] !== 12 || !c.crossing.paid) return false;
      for (const round of [1, 1, 2, 3]) {
        g.round = round;
        crossingWin(c, g);
      }
      if (c.crossing.reward !== 1 || c.crossing.wins.length !== 3) return false;
      cityWrite(c);
      g.met = [];
      g.guest = 0;
      playMode(g);
      return true;
    }),
  );
  await tap(".crossing summary");
  await tap("[data-barter]");
  assert(
    await p.evaluate(() => {
      const c = cityRead();
      if (c.crossing.reward || s.guest != null) return false;
      chooseCrossing(c, 2);
      c.trail.visits[0]++;
      s.slots[1] = { id: 4, l: 1 };
      s.slots[2] = { id: 12, l: 1 };
      for (const round of [4, 5, 6]) {
        s.round = round;
        crossingWin(c, s);
      }
      if (!validCity(c) || c.crossing.reward !== 2) return false;
      cityWrite(c);
      s.round = 8;
      planRoad(s);
      draw();
      return true;
    }),
  );
  await tap("#road");
  await tap("#reroute");
  assert.equal(await p.evaluate(() => cityRead().crossing.reward), 0);
};

cases[25] = async (p, tap) => {
  await p.evaluate(() => {
    const c = cityStart();
    c.lands.marks.fill(8);
    c.trail.visits.fill(1);
    cityWrite(c);
  });
  await tap("#town");
  await tap("#worldKey");
  await tap('details:has([data-siege="start"]) summary');
  await tap('[data-siege="start"]');
  assert.equal(
    await p.evaluate(() => {
      const base = cityRead();
      if (!base.siege) return "missing";
      for (let flag = 0; flag < 4; flag++)
        for (let rank = 0; rank <= 20; rank++)
          for (let last = 0; last < 3; last++) {
            const c = structuredClone(base),
              g = embark(last);
            g.charter = [10, 10, 10, 1, 3, rank, 0, flag];
            for (const round of [4, 8, 12]) {
              g.round = round;
              g.siege = siegeStamp(g, c);
              if (
                !g.siege ||
                siegeStamp({ ...g, daily: "test" }, c) ||
                siegeStamp({ ...g, sky: true }, c)
              )
                return "stamp";
              const run = trial(g);
              if (!run.state.siege || !Number.isFinite(run.state.hp))
                return "battle";
              if (!siegeFinish(c, g) || siegeFinish(c, g)) return "finish";
              if (round !== 12)
                issueSiege(
                  c,
                  String(
                    [0, 1, 2].find(
                      (i) => i !== last && c.siege.mask & (1 << i),
                    ),
                  ),
                );
              if (!validCity(c)) return "invalid";
            }
            if (c.siege.badges !== 1 << last) return "badge";
            issueSiege(c, "night");
            if (!c.siege.night) return "night";
          }
      return "ok";
    }),
    "ok",
  );
  await tap('[data-siege="pause"]');
  assert(await p.evaluate(() => cityRead().siege.paused));
};

cases[26] = async (p, tap) => {
  await tap("#history");
  await tap("#weekly");
  const code = await p.evaluate(() => {
    const saved = localStorage.runosvet;
    let first;
    for (let n = 0; n <= Math.min(weekAt(), 24); n++) {
      const solutions = new Set();
      for (let path = 0; path < 2 && solutions.size < 2; path++)
        for (let i = 0; i < 16; i++) {
          const w = weekBoard(n);
          w.path = path;
          w.gift = i % 2;
          for (const id of [5, 6, 1, w.stock[i], 9, 0]) weekBuy(w, id);
          const code = weekCode(w);
          if (weekTrial(w).stars === 3) {
            solutions.add(code.split("-")[3]);
            first = code;
          }
          if (
            JSON.stringify(weekGame(w)) !==
            JSON.stringify(weekGame(readWeek(code)))
          )
            throw Error("roundtrip");
        }
      if (solutions.size < 2) throw Error("solutions " + n);
    }
    if (saved !== localStorage.runosvet) throw Error("save");
    for (const bad of [
      "R1-0-10-" + "zz".repeat(10),
      first + "1",
      "R2-1",
      first.replace(/-.{20}$/, "-" + "00".repeat(10)),
    ]) {
      let ok = false;
      try {
        readWeek(bad);
      } catch {
        ok = true;
      }
      if (!ok) throw Error("invalid");
    }
    return first;
  });
  await tap('[data-buyweek="5"]');
  await tap('[data-tile="0"]');
  await tap('[data-tile="1"]');
  await p.fill("#weekString", code);
  await tap("#weekLoad");
  await tap("#weekRun");
  assert.equal(
    await p.evaluate(() => validateProfile(profileRead()).data.rvWeeks[0]),
    code,
  );
  await tap("#weekPrev");
  await tap("#weekNext");
  await tap("#weekBest");
  assert.equal(await p.inputValue("#weekString"), code);
  await p.setViewportSize({ width: 932, height: 350 });
  assert(await p.evaluate(() => dialog.scrollWidth <= dialog.clientWidth + 2));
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
