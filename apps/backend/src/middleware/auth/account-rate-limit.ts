import type { RequestHandler } from "express";

// Limits are process-local. Deploy behind a shared gateway limiter with multiple API instances.
export function accountRateLimit(limit: number, windowMs = 15 * 60_000): RequestHandler {
  const attempts = new Map<string, { count: number; expires: number }>();
  return (req, res, next) => {
    const now = Date.now();
    for (const [key, value] of attempts) if (value.expires <= now) attempts.delete(key);
    const key = req.ip || req.socket.remoteAddress || "unknown";
    const current = attempts.get(key) ?? { count: 0, expires: now + windowMs };
    if (current.count >= limit || (!attempts.has(key) && attempts.size >= 10000)) {
      res.setHeader("Retry-After", String(Math.ceil((current.expires - now) / 1000)));
      return res.status(429).json({ message: "Too many attempts. Please try again later." });
    }
    current.count++;
    attempts.set(key, current);
    next();
  };
}
