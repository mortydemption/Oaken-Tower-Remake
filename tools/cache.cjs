// Refresh after changing the application shell. The digest also becomes the cache ID.
const fs = require("node:fs"),
  path = require("node:path"),
  crypto = require("node:crypto");
const root = path.resolve(__dirname, "../public");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const files = [
  "index.html",
  ...Array.from(
    html.matchAll(/(?:href|src)="([\w.-]+\.(?:js|css))"/g),
    (m) => m[1],
  ),
];
const worker = path.join(root, "sw.js");
const text = fs.readFileSync(worker, "utf8");
const hash = crypto.createHash("sha256");
for (const file of files) {
  if (!text.includes('"' + file + '"'))
    throw Error("Missing cache entry: " + file);
  hash.update(fs.readFileSync(path.join(root, file)));
}
const marker = 'const shellHash =\n  "' + hash.digest("hex") + '";';
if (process.argv.includes("--check")) {
  if (!text.includes(marker))
    throw Error("Run node tools/cache.cjs to refresh the offline build.");
} else
  fs.writeFileSync(worker, text.replace(/const shellHash =\s*"[^"]*";/, marker));
