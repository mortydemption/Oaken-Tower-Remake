const { chromium, webkit } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await (process.env.WEBKIT ? webkit : chromium).launch();
  try {
    const p = await browser.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    });
    p.setDefaultTimeout(5000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const tap = (q) => p.tap(q),
      shot = async (n) => {
        await p.waitForTimeout(600);
        await p.screenshot({ path: "/tmp/land18" + n + ".jpg" });
      };
    await p.goto(process.env.GAME_URL || "http://localhost:4173");
    await p.evaluate(() => {
      const old = cityStart();
      delete old.lands;
      old.name = "Первая гавань";
      cityWrite(old);
      const c = cityRead(),
        l = c.lands;
      if (
        !l ||
        c.name !== old.name ||
        validLands({ ...l, pin: 10 }) ||
        validLands({ ...l, banner: 1 }) ||
        !validCharter([1, 1, 1, 0, 0, 0, 0])
      )
        throw Error("migration");
      const g = embark(0);
      g.report = { time: 95, dot: 50, shield: 55 };
      const gain = [0, 0, 0, 0];
      if (conquerLand(c, { ...g, daily: "fixed" }, gain)) throw Error("daily");
      if (!landLock(c, 1) || landLock(c, 0)) throw Error("access");
      l.pin = 3;
      if (
        conquerLand(c, g, gain).id !== 0 ||
        conquerLand(c, g, gain).marks !== 2 ||
        !landLock(c, 1)
      )
        throw Error("fallback");
      if (conquerLand(c, g, gain).id !== 6) throw Error("tier gate");
      c.trail.visits.fill(1);
      l.marks.fill(0);
      g.slots = [32, 39, 0, 4, 5, 6, 8, 53].map((id) => ({ id, l: 3 }));
      g.relics = [
        { id: 64, l: 1 },
        { id: 65, l: 1 },
      ];
      if (conquerLand(c, g, gain).id !== 3) throw Error("priority");
      l.marks.fill(0);
      for (let i = 0; i < 9; i++) {
        l.pin = i;
        for (let n = 0; n < 8; n++) {
          g.round = n < 2 ? 1 : n < 5 ? 5 : 8;
          const entry = conquerLand(c, g, gain);
          if (
            !entry ||
            entry.id !== i ||
            entry.marks !== n + 1 ||
            entry.promoted !== [1, 4, 7].includes(n)
          )
            throw Error("advance " + i + " " + n);
        }
        if (l.pin !== -1) throw Error("unpin");
      }
      if (
        String(landYield(l)) !== "9,9,2,0" ||
        conquerLand(c, { ...g, round: 7 }, gain) ||
        landTitle(l) !== "27 / 27"
      )
        throw Error("max");
      for (let i = 0; i < 18; i++) {
        const id = defenseSite(l);
        if (conquerLand(c, g, gain)?.id !== id || l.defenses !== i + 1)
          throw Error("defense");
      }
      for (let k = 1; k <= 3; k++) {
        l.banner = k;
        cityWrite(c);
        const run = embark(0);
        cityLaunch(run);
        const b = setup(run);
        if (
          !validCharter(run.charter) ||
          b.top !== (k === 1 ? 67 : k === 2 ? 68 : 70) ||
          run.gold !== (k === 2 ? 16 : 12) ||
          b.poison !== (k === 1 ? 2 : 0) ||
          b.shield !== (k === 3 ? 15 : 0)
        )
          throw Error("standard");
      }
      cityWrite(old);
    });
    await tap("#town");
    await tap("#worldKey");
    await shot("phone");
    await tap('[data-land="1"]');
    await tap('#landBoard [data-land="0"]');
    await tap("#pinLand");
    await tap("#returnTown");
    await tap("#class0");
    await tap(".route");
    await tap("#trackRealm");
    await tap("#close");
    await p.evaluate(() => {
      s.speed = 4;
      draw();
      start({ confirmed: true });
      b.enemy = 1;
    });
    await p.waitForSelector(".landResult", { timeout: 10000 });
    const saved = await p.evaluate(() => cityRead().lands);
    assert.equal(saved.marks[0], 1);
    await tap(".landResult");
    await tap("#returnTown");
    await p.reload();
    await p.waitForSelector(".landResult");
    assert.deepEqual(await p.evaluate(() => cityRead().lands), saved);
    await p.evaluate(() => {
      const c = cityRead();
      c.lands.marks = [8, 5, 2, 5, 2, 0, 2, 0, 0];
      c.trail.visits[0] = 1;
      c.trail.visits[1] = 1;
      cityWrite(c);
    });
    await p.setViewportSize({ width: 844, height: 390 });
    await tap(".landResult");
    await tap('[data-land="7"]');
    await shot("wide");
    await tap('[data-scout-zone="2"]');
    assert.equal(
      await p.locator('[data-place="2"]').getAttribute("aria-pressed"),
      "true",
    );
    await tap("#openTrails");
    await tap("#worldKey");
    await p.setViewportSize({ width: 1280, height: 800 });
    await tap('[data-land="2"]');
    await shot("desktop");
    await tap('[data-flags="1"]');
    await tap('[data-banner="1"]');
    assert.equal(await p.evaluate(() => cityRead().lands.banner), 1);
    await tap("#close");
    assert.deepEqual(errors, []);
    console.log(
      "Landmarks, 27 grades, banners, migration, reload and mobile links OK",
    );
  } finally {
    await browser.close();
  }
})();
