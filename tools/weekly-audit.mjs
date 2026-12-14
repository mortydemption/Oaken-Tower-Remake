// R1 stress test. All boards are generated offline. No accounts or profiles.
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const src = [
  "trails",
  "marches",
  "city",
  "core",
  "equipment",
  "paths",
  "mastery",
  "sky",
  "guild",
  "replay",
  "weekly",
]
  .map((name) =>
    readFileSync(new URL("../public/" + name + ".js", import.meta.url), "utf8"),
  )
  .join("\n");
const { weekBoard, weekBuy, weekTrial, items, heroes } = Function(
  "document",
  "profileKeys",
  "profileChecks",
  src + "\nreturn {weekBoard,weekBuy,weekTrial,items,heroes}",
)({ addEventListener() {} }, [], []);
const range = (start, end) =>
  Array.from({ length: end - start }, (_, i) => start + i);
const weeks = range(0, 52);
const fixed = [0, 1, 5, 6, 9];
const totals = heroes.map((h) => ({
  name: h.name,
  weeks: 0,
  attempts: 0,
  wins: 0,
  perfect: 0,
}));
function attempt(n, order, path, gift) {
  const w = weekBoard(n);
  w.path = path;
  w.gift = gift;
  for (const id of order) weekBuy(w, id);
  assert.equal(w.g.gold, 0);
  return weekTrial(w).stars;
}
// Select one fixed policy using only the first 13 boards. Keep weeks 13-51 unseen.
const orders = fixed.flatMap((i) =>
  fixed
    .filter((x) => x !== i)
    .map((j) => [i, j, ...fixed.filter((x) => x !== i && x !== j)]),
);
const policies = orders.flatMap((order) =>
  [0, 1].flatMap((path) => [0, 1].map((gift) => ({ order, path, gift }))),
);
for (const p of policies) {
  p.train = weeks
    .slice(0, 13)
    .filter((n) => attempt(n, p.order, p.path, p.gift) === 3).length;
}
const best = policies.sort((a, b) => b.train - a.train)[0];
const results = weeks.map((n) => {
  const w = weekBoard(n),
    row = totals[w.g.hero];
  row.weeks++;
  for (const path of [0, 1])
    for (const gift of [0, 1]) {
      const score = attempt(n, w.stock, path, gift);
      row.attempts++;
      row.wins += +(score > 0);
      row.perfect += +(score === 3);
    }
  return attempt(n, best.order, best.path, best.gift);
});
console.log(
  JSON.stringify(
    {
      firstStock: totals,
      fixedPolicy: {
        candidates: policies.length,
        ...best,
        names: best.order.map((i) => items[i][0]),
        testPerfect: results.slice(13).filter((n) => n === 3).length,
        testCount: 39,
        scores: results,
      },
    },
    null,
    2,
  ),
);
