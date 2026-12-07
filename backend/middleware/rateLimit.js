// Tiny in-memory rate limiter (no extra dependency).
// Counts attempts per key inside a sliding window and answers 429 when the
// limit is exceeded. State is per process, so it resets on server restart.
//
// A successful response (status < 400) clears the counter for that key, so a
// legitimate user who finally types the right password is not locked out.
export function rateLimit({ windowMs, max, keyFn, message }) {
  const hits = new Map(); // key -> { count, resetAt }

  // drop expired entries now and then so the map cannot grow forever
  setInterval(() => {
    const now = Date.now();
    for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k);
  }, windowMs).unref();

  return (req, res, next) => {
    const key = keyFn(req);
    const now = Date.now();
    let entry = hits.get(key);

    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(key, entry);
    }

    if (entry.count >= max) {
      const retryAfter = Math.ceil((entry.resetAt - now) / 1000);
      res.set("Retry-After", String(retryAfter));
      return res.status(429).json({
        success: false,
        message: message || "Too many attempts. Please try again later.",
      });
    }

    entry.count += 1;

    res.on("finish", () => {
      if (res.statusCode < 400) hits.delete(key);
    });

    return next();
  };
}
