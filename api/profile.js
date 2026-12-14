// Only opaque ciphertext reaches this endpoint. Neither the pairing key nor the
// Blob credential is sent to the other end of the connection.
const { createHash } = require("node:crypto");
const { get, put, del, BlobPreconditionFailedError } = require("@vercel/blob");
const buckets = new Map();
function limited(ip, create) {
  const minute = Math.floor(Date.now() / 60000);
  if (buckets.size > 5000) buckets.clear();
  const key = (create ? "new" : "all") + ip;
  let row = buckets.get(key);
  if (row?.minute !== minute) buckets.set(key, (row = { minute, count: 0 }));
  return ++row.count > (create ? 6 : 90);
}
module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  const end = (status, obj = {}) => res.status(status).json(obj);
  if (req.method !== "POST") return end(405);
  const { authorization, origin, host } = req.headers;
  if (origin && origin !== "https://" + host) return end(403);
  if (!/^Bearer [a-f0-9]{64}$/.test(authorization)) return end(401);
  if (!req.headers["content-type"]?.startsWith("application/json"))
    return end(415);
  const { op, tag, rev, box } = req.body || {};
  if (!["read", "write", "delete", "create"].includes(op)) return end(400);
  if (
    limited(
      req.headers["x-real-ip"] || req.socket?.remoteAddress,
      op === "create",
    )
  )
    return end(429);
  const path =
    "profiles/" +
    createHash("sha256").update(authorization).digest("hex") +
    ".json";
  if (!process.env.BLOB_READ_WRITE_TOKEN) return end(503);
  try {
    if (op === "read") {
      const r = await get(path, { access: "private", useCache: false });
      if (!r) return end(404);
      const data = await new Response(r.stream).json();
      return end(200, { tag: r.blob.etag, rev: data.rev, box: data.box });
    }
    if (
      op !== "create" &&
      (typeof tag !== "string" || !/^"?[\w.-]{1,160}"?$/.test(tag))
    )
      return end(400);
    if (op === "delete") {
      await del(path, { ifMatch: tag });
      return end(200);
    }
    if (
      typeof box !== "string" ||
      box.length < 80 ||
      box.length > 512000 ||
      !/^[a-zA-Z0-9+/]+=*$/.test(box) ||
      !Number.isSafeInteger(rev) ||
      rev < 1 ||
      (op === "create" && rev !== 1)
    )
      return end(400);
    const r = await put(path, JSON.stringify({ rev, box }), {
      access: "private",
      contentType: "application/json",
      addRandomSuffix: false,
      ...(op === "create" ? { allowOverwrite: false } : { ifMatch: tag }),
    });
    return end(200, { tag: r.etag, rev });
  } catch (err) {
    if (
      err instanceof BlobPreconditionFailedError ||
      /already exists|precondition/i.test(err.message)
    )
      return end(409);
    return end(503);
  }
};
