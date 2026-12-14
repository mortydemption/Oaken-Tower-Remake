const version = "runosvet-v18";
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
  "ui.js",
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
self.addEventListener("install", (e) =>
  e.waitUntil(
    caches
      .open(version)
      .then((c) => c.addAll(files))
      .then(() => self.skipWaiting()),
  ),
);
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
    new URL(e.request.url).origin === location.origin
  )
    e.respondWith(
      caches
        .match(e.request, { ignoreSearch: true })
        .then((hit) => hit || fetch(e.request)),
    );
});
