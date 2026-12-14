// Counterfactual measurement, never used by the live client. Only the baseline advances.
import { createHash } from "node:crypto";
import fs from "node:fs";
import assert from "node:assert/strict";

const count = Number(process.argv[2] ?? 60);
assert(Number.isSafeInteger(count) && count > 0);
const source = [
  "trails",
  "marches",
  "city",
  "core",
  "equipment",
  "paths",
  "mastery",
  "sky",
  "guild",
]
  .map((name) =>
    fs.readFileSync(
      new URL("../public/" + name + ".js", import.meta.url),
      "utf8",
    ),
  )
  .join("\n");
// Use the same ordinary-run code paths as the client. Scope the PRNG to this engine.
const math = Object.create(Math);
let seed;
math.random = () =>
  (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
const {
  embark,
  heroes,
  roll,
  items,
  setup,
  tick,
  links,
  offers,
  relicLevel,
  planVisit,
  acceptVisit,
  planRoad,
  currentSite,
  takePendant,
  settleRoad,
  synergies,
} = Function(
  "Math",
  source +
    "\nreturn {embark,heroes,roll,items,setup,tick,links,offers,relicLevel,planVisit,acceptVisit,planRoad,currentSite,takePendant,settleRoad,synergies}",
)(math);

function fight(game) {
  const b = setup(game);
  while (b.hp && b.enemy) {
    const event = tick(game, b);
    if (strategy)
      b.damageTaken =
        (b.damageTaken || 0) + Math.max(0, event.ret - event.absorb);
    assert(b.turn <= b.deadline);
  }
  return b;
}
function rescue(game) {
  const baseline = links(game);
  const before = new Set(baseline.map((x) => x.k));
  let bestCount = baseline.length,
    maxLinksWin = false,
    option = null;
  for (let i = 0; i < 7; i++)
    for (let j = i + 1; j < 8; j++) {
      const slots = game.slots.slice();
      if (!slots[i] && !slots[j]) continue;
      [slots[i], slots[j]] = [slots[j], slots[i]];
      const other = { ...game, slots };
      // Compare an observable rule (most links, first pair on ties)
      // with the upper bound from trying every possible single swap.
      const after = links(other);
      if (option && after.length <= bestCount) continue;
      const result = fight(other);
      if (after.length > bestCount) {
        bestCount = after.length;
        maxLinksWin = result.enemy === 0;
      }
      if (!option && result.enemy === 0)
        option = {
          swap: [i + 1, j + 1],
          hp: result.hp,
          added: after.filter((x) => !before.has(x.k)).map((x) => x.title),
        };
    }
  return { option, maxLinksWin };
}
function buy(game) {
  // Prefer upgrades, then first affordable new item. No sales or shop refreshes.
  for (const upgrade of [true, false])
    for (const [i, id] of game.shop.entries()) {
      if (id == null || items[id][2] > game.gold) continue;
      const row = id >= 64 ? game.relics : game.slots;
      const owned = row.find((x) => x?.id === id);
      if (!!owned !== upgrade) continue;
      if (owned) {
        if (owned.l >= 3) continue;
        owned.l++;
      } else {
        const at = row.indexOf(null);
        if (at < 0) continue;
        row[at] = { id, l: 1 };
      }
      game.shop[i] = null;
      game.gold -= items[id][2];
    }
}
const strategy = process.env.POLICY;
const focus = {};
const report = {
  ...(strategy ? { strategy, focus } : {}),
  engineHash: createHash("sha256").update(source).digest("hex"),
  seeds: count,
  items: items.length,
  recipes: synergies.length,
  runs: 0,
  wins: 0,
  heroes: heroes.map((h) => ({ name: h.name, wins: 0, byPath: [0, 0, 0] })),
  rounds: Array.from({ length: 12 }, (_, i) => ({
    round: i + 1,
    reached: 0,
    firstLoss: 0,
    reversible: 0,
    maxLinksWin: 0,
    eliminated: 0,
  })),
};
for (let n = 0; n < count; n++)
  for (let h = 0; h < heroes.length; h++)
    for (let path = 0; path < 3; path++) {
      seed = Math.imul(n + 42, 2654435761) >>> 0;
      const g = embark(h, true);
      g.talents = Array(3).fill(path);
      report.runs++;
      let first = true;
      while (true) {
        if (strategy === "ranged" && h === 2)
          g.shop.sort(
            (a, b) =>
              Number([35, 39, 43].includes(b)) -
              Number([35, 39, 43].includes(a)),
          );
        buy(g);
        if (currentSite(g)?.choice === null)
          assert(takePendant(g, n % 2, false));
        if (strategy === "rows" && h === 2) {
          // Distribute items by activation time, alternating rows.
          const order = [0, 4, 1, 5, 2, 6, 3, 7],
            gear = g.slots
              .filter(Boolean)
              .sort((a, b) => items[a.id][3] - items[b.id][3]);
          g.slots.fill(null);
          gear.forEach((x, i) => (g.slots[order[i]] = x));
        }
        const stats = report.rounds[g.round - 1];
        const b = fight(g),
          win = !b.enemy;
        if (first) {
          stats.reached++;
          if (strategy && [8, 11, 12].includes(g.round)) {
            const row = (focus[
              [h, g.round, g.round === 11 ? Number(b.chilled) : "all"].join("-")
            ] ??= { reached: 0, deaths: 0, deathTicks: 0, damageTaken: 0 });
            row.reached++;
            row.damageTaken += b.damageTaken;
            if (!win) {
              row.deaths++;
              row.deathTicks += b.turn;
            }
          }
          if (!win) {
            stats.firstLoss++;
            const state = JSON.stringify(g),
              rng = seed;
            const { option, maxLinksWin } = strategy ? {} : rescue(g);
            if (maxLinksWin) stats.maxLinksWin++;
            assert.equal(JSON.stringify(g), state);
            assert.equal(seed, rng);
            if (option) {
              stats.reversible++;
              if (!report.example && g.round % 4 === 0 && option.added.length)
                report.example = {
                  game: structuredClone(g),
                  seedIndex: n,
                  hero: heroes[h].name,
                  path: path + 1,
                  round: g.round,
                  enemyHP: b.enemy,
                  slots: g.slots.map((x) => x && items[x.id][0] + " " + x.l),
                  ...option,
                };
            }
          }
        }
        settleRoad(g, win);
        if (win && g.round === 12) {
          report.wins++;
          report.heroes[h].wins++;
          report.heroes[h].byPath[path]++;
          break;
        }
        if (!win) g.lives--;
        if (!g.lives) {
          stats.eliminated++;
          break;
        }
        g.gold +=
          (win ? 8 : 5) + 2 * relicLevel(g, 76) + 3 * g.perks.includes(2);
        if (win) {
          if (g.round % 3 === 0) g.perks.push(offers(g)[0]);
          g.round++;
          planVisit(g);
          planRoad(g);
        }
        g.shop = roll(g);
        if (g.guest != null) assert(acceptVisit(g, 0));
        first = win;
      }
    }
let left = report.runs;
for (const row of report.rounds) {
  assert.equal(row.reached, left);
  assert(
    row.maxLinksWin <= row.reversible &&
      row.reversible <= row.firstLoss &&
      row.firstLoss <= left,
  );
  left -= row.eliminated;
}
assert.equal(left, report.wins);
assert.equal(
  report.heroes.reduce((v, h) => v + h.wins, 0),
  left,
);
console.log(JSON.stringify(report, null, 2));
