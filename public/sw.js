const shellHash =
  "30d4b3f1b625aeb72c626abd44e5e285b97de921a774de12f7f3d68bfb429945";
const version = "runosvet-v36-" + shellHash.slice(0, 12);
const files = [
  "./",
  "index.html",
  "style.css",
  "wide.css",
  "sky.css",
  "city.css",
  "city.js",
  "marches.js",
  "marches.css",
  "marches.webp",
  "trails.js",
  "trails.css",
  "trails.webp",
  "city.webp",
  "ruins.webp",
  "sky.js",
  "observatory.js",
  "core.js",
  "replay.js",
  "replay.css",
  "library.js",
  "library.css",
  "academy.js",
  "academy.css",
  "crossing.js",
  "crossing.css",
  "siege.js",
  "siege.css",
  "weekly.js",
  "weekly.css",
  "sync.js",
  "sync.css",
  "sea.js",
  "sea.css",
  "captain.js",
  "captain.css",
  "vows.js",
  "vows.css",
  "mira.js",
  "mira.css",
  "banks.js",
  "banks.css",
  "cathedral.js",
  "cathedral.css",
  "relay.js",
  "relay.css",
  "lighthouse.js",
  "lighthouse.css",
  "ui.js",
  "interface.js",
  "interface.css",
  "casts.js",
  "reactions.js",
  "foes.js",
  "road.js",
  "bg.webp",
  "cover.webp",
  "ember.webp",
  "frost.webp",
  "audio.js",
  "grove.mp3",
  "combat.mp3",
  "guild.js",
  "mastery.js",
  "lineage.js",
  "camp.js",
  "workshop.js",
  "scene.js",
  "paths.js",
  "encounters.js",
  "heirlooms.webp",
  "visitors.webp",
  "knight.webp",
  "ranger.webp",
  "portraits.webp",
  "relics.webp",
  "realm.js",
  "motion.js",
  "equipment.js",
  "cast.webp",
  "foe1.webp",
  "foe2.webp",
  "foe3.webp",
  "foe4.webp",
  "arms.webp",
  "armor.webp",
  "treasure.webp",
  "merchant.webp",
  "items.webp",
  "icon.svg",
  "app.webmanifest",
  ...["spectral", "manrope"].flatMap((name) =>
    ["latin", "cyrillic"].map((set) => name + "-" + set + "-700-normal.woff2"),
  ),
];
// A deployment can briefly serve an old HTML page alongside new scripts.
// Verify the staged shell before allowing it to replace a working offline build.
async function stageBuild() {
  const cache = await caches.open(version);
  const code = files.filter(
    (name) => name === "index.html" || /\.(js|css)$/.test(name),
  );
  const contents = new Map();
  const responses = new Map(
    await Promise.all(
      code.map(async (name) => {
        const response = await fetch(name, { cache: "reload" });
        if (!response.ok) throw Error("Missing " + name);
        contents.set(name, await response.clone().arrayBuffer());
        return [name, response];
      }),
    ),
  );
  const html = new TextDecoder().decode(contents.get("index.html"));
  const names = [
    "index.html",
    ...Array.from(
      html.matchAll(/(?:href|src)="([\w.-]+\.(?:js|css))"/g),
      (m) => m[1],
    ),
  ];
  const parts = names.map((name) => contents.get(name));
  const bytes = await new Blob(parts).arrayBuffer();
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  if (
    Array.from(new Uint8Array(digest), (n) =>
      n.toString(16).padStart(2, "0"),
    ).join("") !== shellHash
  )
    throw Error("Incomplete game update");
  await cache.put("./", responses.get("index.html").clone());
  await Promise.all(code.map((name) => cache.put(name, responses.get(name))));
  await cache.addAll(
    files.filter((file) => file !== "./" && !code.includes(file)),
  );
  await self.skipWaiting();
}
self.addEventListener("install", (e) => e.waitUntil(stageBuild()));
self.addEventListener("activate", (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith("runosvet-") && k !== version)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  ),
);
self.addEventListener("fetch", (e) => {
  if (
    e.request.method === "GET" &&
    !new URL(e.request.url).pathname.startsWith("/api/") &&
    new URL(e.request.url).origin === location.origin
  )
    e.respondWith(
      caches
        .match(e.request, { cacheName: version, ignoreSearch: true })
        .then((hit) => hit || fetch(e.request)),
    );
});
