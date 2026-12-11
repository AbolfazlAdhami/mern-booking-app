import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
const project = `booking-smoke-${process.pid}`;
const port = process.env.SMOKE_PORT || "4182";
const base = `http://127.0.0.1:${port}`;
const env = { ...process.env, APP_IMAGE: process.env.APP_IMAGE || "mern-booking-app:deployment-check", APP_PORT: port, PUBLIC_ORIGIN: `http://localhost:${port}`, ADMIN_EMAIL: "deployment-check@example.test", ADMIN_PASSWORD: randomBytes(24).toString("hex") };
const args = ["compose", "--env-file", ".env.production", "-f", "compose.production.yml", "-p", project];
function compose(more) { const result = spawnSync("docker", [...args, ...more], { env, encoding: "utf8" }); if (result.status !== 0) throw new Error(result.stderr || "Docker operation failed"); return result.stdout.trim(); }
async function request(path, { method = "GET", cookie, data } = {}) {
  const response = await fetch(base + path, { method, headers: { ...(data && { "content-type": "application/json" }), ...(cookie && { cookie }) }, ...(data && { body: JSON.stringify(data) }) });
  return { status: response.status, data: await response.json(), cookie: response.headers.get("set-cookie")?.split(";")[0] };
}
function expect(result, code) { assert.equal(result.status, code, JSON.stringify(result.data)); return result.data; }
async function ready() { for (let attempt = 0; attempt < 120; attempt++) { try { if ((await fetch(base + "/api/health")).ok) return; } catch {} await new Promise((resolve) => setTimeout(resolve, 500)); } throw new Error("Application did not become ready"); }
try {
  compose(["config", "--quiet"]);
  console.log("Starting isolated production Compose stack…");
  compose(["up", "-d", "--no-build", "--wait", "--wait-timeout", "120", "mongo", "app"]);
  await ready();
  assert.equal(compose(["exec", "-T", "app", "node", "-e", "console.log(process.getuid() !== 0) "]), "true");
  assert.equal(compose(["exec", "-T", "app", "node", "-e", "const fs=require('node:fs'); console.log(['.env','.env.production','secrets','data'].every(p=>!fs.existsSync('/app/'+p)))"]), "true");
  assert.equal(expect(await request("/api/hotels"), 200).metadata.total, 0);
  compose(["exec", "-T", "-e", "ADMIN_EMAIL", "-e", "ADMIN_PASSWORD", "app", "node", "apps/backend/dist/scripts/create-admin.js"]);
  const admin = await request("/api/auth/login", { method: "POST", data: { email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD } }); expect(admin, 200);
  const body = new FormData();
  for (const [key, value] of Object.entries({ name: "Docker smoke hotel", city: "Container City", country: "Ireland", description: "Disposable fixture", type: "Hotel", facilities: '["WiFi"]', adultCount: "2", childCount: "0", roomCount: "1", starRating: "3", pricePerNight: "119" })) body.set(key, value);
  body.append("imageFiles", new Blob([Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=", "base64")], { type: "image/png" }), "test.png");
  const created = await fetch(base + "/api/my-hotels", { method: "POST", headers: { cookie: admin.cookie }, body }); assert.equal(created.status, 201); const hotel = await created.json();
  expect(await request(`/api/admin/hotels/${hotel._id}/approve`, { method: "PATCH", cookie: admin.cookie, data: { expectedStatus: "pending" } }), 200);
  const guest = await request("/api/users/register", { method: "POST", data: { email: "docker-guest@example.test", password: "MockGuest!123", firstName: "Docker", lastName: "Guest" } }); expect(guest, 200);
  const date = (offset) => { const day = new Date(); day.setUTCDate(day.getUTCDate() + offset); return day.toISOString().slice(0, 10); };
  const stay = { checkIn: date(5), checkOut: date(7) };
  const quote = expect(await request(`/api/hotels/${hotel._id}/bookings/payment-intent`, { method: "POST", cookie: guest.cookie, data: stay }), 200);
  const booking = expect(await request(`/api/hotels/${hotel._id}/bookings`, { method: "POST", cookie: guest.cookie, data: { ...stay, clientSecret: quote.clientSecret, paymentOutcome: "success", firstName: "Docker", lastName: "Guest", email: "docker-guest@example.test", adultCount: 1, childCount: 0, totalCount: 1 } }), 201);
  assert.equal(booking.payment.amount, 23800);
  expect(await request(`/api/users/me/favorites/${hotel._id}`, { method: "PUT", cookie: guest.cookie }), 200);
  const imagePath = new URL(hotel.imageUrls[0]).pathname; assert.equal((await fetch(base + imagePath)).status, 200);
  console.log("Production image passed: health, non-root runtime, private secrets, empty initial database, admin bootstrap, uploads and mock booking.");
  compose(["restart", "app"]); await ready();
  assert.equal(expect(await request(`/api/my-bookings/${hotel._id}/${booking._id}`, { cookie: guest.cookie }), 200).booking._id, booking._id);
  assert.equal(expect(await request("/api/users/me/favorites", { cookie: guest.cookie }), 200).hotels[0]._id, hotel._id);
  assert.equal((await fetch(base + imagePath)).status, 200);
  assert.equal((await fetch(base + `/my-bookings/${hotel._id}/${booking._id}`)).status, 200);
  console.log("Production image passed: sessions, database, saved hotels and uploads persisted across restart; deep page links work.");
} finally { const result = spawnSync("docker", [...args, "down", "-v", "--remove-orphans"], { env, encoding: "utf8" }); if (result.status !== 0) console.error("Could not clean the isolated smoke-test stack."); }
