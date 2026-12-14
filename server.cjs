const http = require("http"),
  fs = require("fs");
http
  .createServer((req, res) => {
    const file = req.url.split("?")[0].slice(1) || "index.html";
    if (
      !/^[\w.-]+\.(html|mp3|webp|png|svg|css|js|woff2|webmanifest|txt)$/.test(
        file,
      ) ||
      !fs.existsSync("public/" + file)
    )
      return res.writeHead(404).end();
    res.setHeader(
      "Content-Type",
      {
        html: "text/html",
        mp3: "audio/mpeg",
        webp: "image/webp",
        png: "image/png",
        svg: "image/svg+xml",
        css: "text/css",
        js: "text/javascript",
        woff2: "font/woff2",
        webmanifest: "application/manifest+json",
        txt: "text/plain",
      }[file.split(".").pop()],
    );
    fs.createReadStream("public/" + file).pipe(res);
  })
  .listen(4173, "0.0.0.0");
