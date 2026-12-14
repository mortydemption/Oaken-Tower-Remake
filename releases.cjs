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
  assert.equal(await p.locator(".oldRows .moved").count(), 2);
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
        const write = Storage.prototype.setItem;
        let hit = false;
        Storage.prototype.setItem = function (k, v) {
          if (k === "rvCity" && !hit) {
            hit = true;
            throw new DOMException("full", "QuotaExceededError");
          }
          return write.call(this, k, v);
        };
        try {
          const draft = structuredClone(a);
          draft.data.runosvet.gold = 1;
          replaceProfile(draft);
          return false;
        } catch {
        } finally {
          Storage.prototype.setItem = write;
        }
        if (!hit || JSON.stringify(profileRead().data) !== before) return false;
        const legacy = {
          day: "2026-01-01",
          round: 3,
          slots: [{ id: 32, l: 1 }],
        };
        designDetails(legacy);
        if (!dialog.textContent.includes("Старая запись") || $("#storeDraft"))
          return false;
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
      heroes.slice(0, 3).map((_, h) => {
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
  await tap("#changeRule");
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

cases[27] = async (p, tap) => {
  const live = !!process.env.LIVE_SYNC;
  let row = null,
    offline = false;
  async function intercept(page) {
    if (!live)
      await page.route("**/api/profile", async (route) => {
        if (offline) return route.abort();
        const req = route.request(),
          q = req.postDataJSON(),
          auth = req.headers().authorization;
        assert.match(auth, /^Bearer [a-f0-9]{64}$/);
        assert(!JSON.stringify(q).includes("runosvet"));
        const reply = (status, json = {}) => route.fulfill({ status, json });
        if (q.op === "read")
          return row && auth === row.auth ? reply(200, row) : reply(404);
        if (row ? row.tag !== q.tag : q.op !== "create") return reply(409);
        row =
          q.op === "delete"
            ? null
            : { box: q.box, tag: "v" + q.rev, rev: q.rev, auth };
        return reply(200, row || {});
      });
    page.on("response", (r) => {
      if (r.url().endsWith("/api/profile") && r.status() !== 200)
        console.log("cloud", r.status());
    });
  }
  const other = await p
    .context()
    .browser()
    .newPage({
      viewport: { width: 932, height: 380 },
      hasTouch: true,
      isMobile: true,
      serviceWorkers: "block",
    });
  other.setDefaultTimeout(15000);
  p.setDefaultTimeout(20000);
  await intercept(p);
  await intercept(other);
  let key;
  try {
    await p.evaluate(() => {
      const c = cityStart();
      c.stock[0] = 88;
      cityWrite(c);
    });
    await tap("#history");
    await tap("#cloud");
    await tap("#syncCreate");
    await p.waitForSelector("#syncKey");
    key = await p.evaluate(() => cloudState().key);
    assert(
      await p.evaluate(
        () => !JSON.stringify(profileRead()).includes(cloudState().key),
      ),
    );
    await other.goto(p.url());
    await other.tap("#history");
    await other.tap("#cloud");
    await other.fill("#pairKey", key);
    await other.tap("#syncJoin");
    await other.waitForSelector("#useThere");
    await Promise.all([other.waitForEvent("load"), other.tap("#useThere")]);
    assert.equal(await other.evaluate(() => cityRead().stock[0]), 88);
    if (!live) offline = true;
    await p.evaluate(async () => {
      const c = cityRead();
      c.stock[0] = 25;
      cityWrite(c);
      await cloudRun();
    });
    if (!live) {
      assert(await p.evaluate(() => cloudState().changed > 0));
      offline = false;
      await p.evaluate(() => cloudRun("auto", true));
    }
    assert.equal(await p.evaluate(() => cloudState().rev), 2);
    await other.evaluate(async () => {
      const c = cityRead();
      c.stock[0] = 61;
      cityWrite(c);
      await cloudRun();
      if (!cloudState().conflict)
        throw Error("Stale cloud write was not rejected");
      await cloudRun("manual");
    });
    await other.waitForSelector("#useHere");
    await other.tap("#useHere");
    await other.waitForSelector("#syncCheck");
    assert.deepEqual(
      await other.evaluate(() => [
        cityRead().stock[0],
        storage("rvRollback", {}).data.rvCity.stock[0],
        cloudState().rev,
      ]),
      [61, 25, 3],
    );
    await p.evaluate(() => cloudRun("manual"));
    await p.waitForSelector("#useThere");
    await Promise.all([p.waitForEvent("load"), tap("#useThere")]);
    assert.deepEqual(
      await p.evaluate(() => [
        cityRead().stock[0],
        storage("rvRollback", {}).data.rvCity.stock[0],
      ]),
      [61, 25],
    );
    await tap("#history");
    await tap("#cloud");
    await tap("#syncDelete");
    await p.getByText("Удалить навсегда", { exact: true }).click();
    await p.waitForSelector("#syncCreate");
    assert.equal(await p.evaluate(() => cloudState()), null);
    key = null;
    if (!live) assert.equal(row, null);
  } finally {
    if (live && key)
      await p
        .evaluate(async (key) => {
          const r = await cloudRequest({ key }, "read");
          await cloudRequest({ key, tag: r.tag }, "delete");
        }, key)
        .catch(() => console.log("Check test cleanup"));
    await other.close();
  }
};

cases[28] = async (p, tap) => {
  assert(
    await p.evaluate(
      (rows) =>
        rows.every(([code, t, h, e, k]) => {
          const r = weekTrial(readWeek(code));
          return (
            r.stars === k &&
            r.run.state.turn === t &&
            r.run.state.hp === h &&
            r.run.state.enemy === e
          );
        }),
      require("./docs/r1.json"),
    ),
  );
  await tap("#history");
  await tap("#weekly");
  await tap("#weekRun");
  assert.match(await p.inputValue("#weekString"), /^R2-/);
  assert(
    await p.evaluate(() => {
      let g = embark(1);
      g.daily = "2026-12-14";
      g.seed = 42;
      const a = structuredClone(g);
      finishRound(g, true, 8);
      finishRound(a, true, 8);
      return (
        JSON.stringify(a) === JSON.stringify(g) &&
        a.round === 2 &&
        a.gold === 20
      );
    }),
  );
};

cases[29] = async (p, tap) => {
  await p.evaluate(() => {
    const book = skyBook();
    book.heroes[0] = 1;
    localStorage.rvStars = JSON.stringify(book);
  });
  await tap("#history");
  await tap("#seaLink");
  await tap('[data-sail="0"]');
  await tap('[data-pier="0"]');
  await tap("#seaFight");
  await tap("#finishSea");
  await tap("#seaCargo");
  await p.reload();
  assert(
    await p.evaluate(() => {
      const a = seaStore();
      validateProfile(profileRead());
      return a.cargo && a.step === 1 && a.coins === 3;
    }),
  );
  assert(
    await p.evaluate(() => {
      for (let h = 0; h < 3; h++)
        for (let route = 1; route <= 2; route++) {
          const a = seaNew(h, 42);
          for (let i = 0; i < 4; i++) {
            if (a.mode === "fork") seaChoose(a, route);
            if (a.cargo) {
              a.slots[0].l++;
              a.cargo = false;
            }
            for (let j of [1, 0, 3, 2]) seaBuy(a, j);
            const r = trial(seaGame(a));
            if (!r.win) return false;
            seaSettle(a, r);
          }
          if (a.mode !== "won") return false;
        }
      return true;
    }),
  );
};

cases[30] = async (p, tap) => {
  assert(
    await p.evaluate(() => {
      const a = seaNew(0, 17);
      a.step = 3;
      a.route = 1;
      for (let kind of [1, 2, 3]) {
        a.intel = { kind, slot: 0 };
        const g = seaGame(a),
          b = setup(g);
        b.shield = 125;
        b.enemy = b.max / 2;
        b.fire = 100;
        for (let i = 0; i < 31; i++) tick(g, b);
        if (kind === 2 ? !b.sea.held : !b.sea.spent) return false;
      }
      a.wins = 3;
      seaSettle(a, { state: { hp: 6, enemy: 0, turn: 101 }, win: true });
      seaSave(a);
      validateProfile(profileRead());
      return a.pier && a.journal.length === 1;
    }),
  );
  await tap("#town");
  await tap(".seaPier");
  assert(await p.isVisible("#resumeSea"));
};

cases[31] = async (p, tap) => {
  const found = await p.evaluate(() => {
    let rnd = 114;
    const draw = (k) =>
        ((rnd = (Math.imul(rnd, 1664525) + 1013904223) >>> 0) >>> 8) % k,
      checks = [];
    for (let type = 0; type < 3; type++) {
      let yes = false,
        no = false;
      for (let n = 0; n < 1800 && (!yes || !no); n++) {
        const a = seaNew(0, 42);
        a.step = 3;
        a.route = 2;
        const pool = [
          52, 5, 0, 4, 6, 1, 9, 19, 14, 12, 15, 7, 11, 21, 25, 50, 57,
        ];
        a.slots = [
          32,
          ...Array.from(
            { length: 7 },
            () => pool.splice(draw(pool.length), 1)[0],
          ),
        ].map((id, i) => (i < 3 || draw(4) ? { id, l: 1 + draw(2) } : null));
        if (!type && n % 2) a.step = 2;
        if (!type && n % 2)
          a.slots = [32, 14, 35, 39, 9, 1, 4, 36]
            .slice(0, 3 + draw(6))
            .map((id) => ({
              id,
              l: draw(3) + 1,
            }));
        while (a.slots.length < 8) a.slots.push(null);
        const first = trial(seaGame(a));
        a.vow = { id: 32, type };
        const r = trial(seaGame(a));
        if (r.win && !first.win) yes = true;
        if (first.win && !r.win) no = true;
      }
      checks.push([yes, no]);
    }
    const a = seaNew(0, 17);
    a.step = 1;
    a.route = 2;
    seaSave(a);
    seaCamp(a);
    return checks;
  });
  assert.deepEqual(found, Array(3).fill([true, true]));
  await tap(".forgeVow summary");
  await tap("[data-vow]");
  assert(await p.isVisible(".etch"));
  await tap('[data-tile="0"]');
  await tap("#seaDrop");
  await p.getByText("Снять вещь", { exact: true }).tap();
  assert(await p.evaluate(() => seaStore().sold));
};

cases[32] = async (p, tap) => {
  await tap("#archive");
  await tap("[data-academy]");
  await tap("#tideSchool");
  await tap("#testDepth");
  assert(await p.isVisible(".success"));
  await tap("#depth");
  await tap("#testDepth");
  assert(await p.isVisible(".success"));
  await tap("#close");
  assert(
    await p.evaluate(() => {
      const old = skyBook();
      old.marks.fill(3);
      writeBook(old);
      for (let i = 0; i < 6; i++)
        for (let t = 0; t < 3; t++) {
          const g = embark(3);
          g.sky = [i];
          g.round = 4;
          g.talents = [t, t, t];
          g.slots[2] = { id: 12, l: 2 };
          g.lens = 3;
          const r = trial(g);
          if (!r.state.gift.count || !Number.isFinite(r.state.hp)) return false;
          bossAward(g);
        }
      return (
        totalStars(skyBook()) === 54 && skyBook().mira.every((x) => x === 1)
      );
    }),
  );
  await tap("#atlas");
  await tap('[data-pilot="3"]');
  await tap("#sail");
  await tap("#slots button:nth-child(4)");
  assert(
    await p.evaluate(
      () =>
        s.hero === 3 &&
        s.lens === 3 &&
        validateProfile(profileRead()).data.rvVoyage.hero === 3,
    ),
  );
};

cases[33] = async (p, tap) => {
  await p.evaluate(() => {
    const a = seaNew(0, 45);
    seaSave(a);
    seaCamp(a);
  });
  await tap(".forgeVow summary");
  await tap('[data-bank="2"]');
  await tap("#seaFight");
  await tap("#finishSea");
  await tap("#seaCargo");
  await tap("#bankGlass");
  await tap('[data-pier="0"]');
  await p.getByText("Вернуться", { exact: true }).tap();
  assert(
    await p.evaluate(() => {
      const a = seaStore();
      validateProfile(profileRead());
      if (a.coins !== 4 || a.cargo || a.preview) return false;
      const b = seaNew(0, 3);
      b.step = 1;
      b.detour = true;
      b.route = 1;
      if (setup(seaGame(b)).k !== 1) return false;
      b.slots[2] = { id: 1, l: 3 };
      b.slots[3] = { id: 6, l: 3 };
      b.shortcut = true;
      b.contract = 3;
      seaSettle(b, trial(seaGame(b)));
      return b.step === 3 && b.coins === 2;
    }),
  );
  await p.reload();
  await tap("#town");
  assert(await p.isVisible("#valley .waterfront"));
};

cases[34] = async (p, tap) => {
  await tap("#history");
  await tap("#seaLink");
  await p.locator("details:has([data-abbey]) summary").tap();
  await tap('[data-abbey="3"]');
  assert(
    await p.evaluate(() => {
      for (const h of [0, 1, 2, 3]) {
        const a = seaNew(h, 43);
        a.step = 3;
        a.cathedral = true;
        a.slots = [46, 0, 1, 4, 5, 6, 9, null].map((id) =>
          id === null ? null : { id, l: 2 },
        );
        const g = seaGame(a),
          r = trial(g);
        g.speed = 4;
        const f = trial(g);
        if (
          r.trace.join() !== f.trace.join() ||
          !r.events.some((e) => e.t === 78)
        )
          return false;
        const test = { ...g, flood: true };
        if (
          adjacent(test, 1).includes(2) ||
          !adjacent(test, 1).includes(3) ||
          adjacent(test, 1).includes(4)
        )
          return false;
      }
      return true;
    }),
  );
  await tap("#seaFight");
  await tap("#holdSea");
  assert(await p.isVisible("#pauseTide"));
  await tap("#finishSea");
  assert(await p.evaluate(() => !seaStore()));
};

cases[35] = async (p, tap) => {
  const data = await p.evaluate(() => {
    const before = JSON.stringify(profileRead().data);
    let best;
    for (let seed = 0; seed < 30; seed++) {
      const code = relayCode(seed, ["0", "0"]),
        r = readRelay(code);
      const final = trial(seaGame(relayGame(seed, r.steps, 2)));
      if (final.win) best = code;
    }
    for (const bad of [
      best + "X",
      best.replace("B1", "B2"),
      relayCode(0, ["099"]),
      relayCode(0, ["000"]),
    ]) {
      try {
        readRelay(bad);
        throw Error("accepted");
      } catch (e) {
        if (e.message === "accepted") throw e;
      }
    }
    return { before, best };
  });
  await tap("#history");
  await tap("#seaLink");
  await tap("#relay");
  await p.fill("#relayText", data.best);
  await tap("#importRelay");
  await tap("#watchRelay");
  await tap("#finishSea");
  assert.equal(await p.inputValue("#relayText"), data.best);
  assert.equal(
    await p.evaluate(() => JSON.stringify(profileRead().data)),
    data.before,
  );
};

cases[36] = async (p, tap) => {
  await tap("#history");
  await tap("#taleLink");
  // Reproduce the same shop and route in both engines.
  await p.evaluate(() => {
    crypto.getRandomValues = (array) => array.fill(42);
  });
  await tap('[data-storyhero="0"]');
  await p.evaluate(() => { delete crypto.getRandomValues; });
  const old = await p.evaluate(() => localStorage.runosvet);
  for (let chapter = 0; chapter < 3; chapter++) {
    for (let step = 0; step < 4; step++) {
      if (step === 1)
        await tap(chapter ? '[data-chapterpick="1"]' : "#seaCargo");
      const cargo = await p.evaluate(() => {
        const a = sagaRead();
        return a.cargo ? a.slots.findIndex((s) => s && s.l < 3) : -1;
      });
      if (cargo >= 0) {
        await tap('[data-tile="' + cargo + '"]');
        await tap("#seaUp");
        assert.equal(await p.evaluate(() => sagaRead().cargo), false);
      }
      await p.evaluate(() => {
        const a = sagaRead();
        for (const i of [1, 0, 3, 2, 4, 5]) seaBuy(a, i);
        sagaSave(a);
        seaCamp(a);
      });
      await tap("#seaFight");
      await tap("#finishSea");
      assert(
        await p.evaluate(() => {
          validateProfile(profileRead());
          return sagaRead().mode !== "lost";
        }),
      );
    }
    if (chapter === 1) {
      await p.reload();
      await tap("#history");
      await tap("#taleLink");
      await tap("#continueTale");
    }
    await tap("#chapterNext");
  }
  assert(await p.isVisible(".dawn"));
  const before = await p.evaluate(() => localStorage.rvSaga);
  await tap('[data-act="1"]');
  await tap("#seaFight");
  await tap("#finishSea");
  await tap('[data-chapterpick="2"]');
  assert.equal(await p.evaluate(() => localStorage.rvSaga), before);
  assert.equal(await p.evaluate(() => localStorage.runosvet), old);
  assert(
    await p.evaluate(() => {
      for (let k = 1; k <= 3; k++) {
        const history = [];
        for (let c = 0; c < 3; c++) {
          const a = sagaChapter(0, 42, history);
          for (let i = 0; i < 4; i++) {
            if (a.mode === "fork")
              c ? sagaChoice(a, k) : seaChoose(a, k === 1 ? 1 : 2);
            if (a.cargo) {
              a.slots.find((s) => s && s.l < 3).l++;
              a.cargo = false;
            }
            for (let id of [1, 0, 3, 2, 4, 5]) seaBuy(a, id);
            const r = trial(seaGame(a));
            seaSettle(a, r);
            if (!r.win) return false;
          }
          if (
            a.mode !== "won" ||
            a.history.length !== c + 1 ||
            (c === 2 && a.endings !== 1 << (k - 1))
          )
            return false;
          history.push(a.history[c]);
        }
      }
      return true;
    }),
  );
};

(async () => {
  const browser = await (process.env.WEBKIT ? webkit : chromium).launch();
  try {
    for (const [key, test] of Object.entries(cases)) {
      if (+key > version || (process.env.ONLY && +key !== version)) continue;
      const p = await browser.newPage({
        viewport: { width: 430, height: 739 },
        serviceWorkers: "block",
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
