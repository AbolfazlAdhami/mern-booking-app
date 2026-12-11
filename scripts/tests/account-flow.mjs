import assert from "node:assert/strict";
import { promises as fs } from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { createServer } from "node:net";
import mongoose from "mongoose";
import emailModule from "../../apps/backend/dist/utils/reset-email.js";
const { sendPasswordResetEmail, resetEmailConfigured } = emailModule;
const base = "http://127.0.0.1:4180";
async function request(url, { method = "GET", data, cookie } = {}) {
  const response = await fetch(base + url, { method, headers: { ...(data && { "content-type": "application/json" }), ...(cookie && { cookie }) }, ...(data && { body: JSON.stringify(data) }) });
  return { status: response.status, data: await response.json(), cookie: response.headers.get("set-cookie")?.split(";")[0] };
}
function expect(result, status) {
  assert.equal(result.status, status, JSON.stringify(result.data));
  return result.data;
}
const originalPassword = "Account!123";
let email = "account-flow@example.test";
const account = await request("/api/users/register", { method: "POST", data: { firstName: "Profile", lastName: "Tester", email, password: originalPassword } });
const id = expect(account, 200).userId;
let cookie = account.cookie;
const login = (address = email, password = originalPassword) => request("/api/auth/login", { method: "POST", data: { email: address, password } });
const secondSession = await login();
expect(secondSession, 200);
const me = () => request("/api/users/me", { cookie });
expect(await request("/api/users/me", { method: "PATCH", data: { firstName: "Intruder" } }), 401);
expect(await request("/api/users/me/password", { method: "POST", data: {} }), 401);
for (const data of [{ firstName: " " }, { lastName: "" }, { email: "invalid" }, { firstName: "x".repeat(101) }, {}]) expect(await request("/api/users/me", { method: "PATCH", cookie, data }), 400);
const updated = expect(await request("/api/users/me", { method: "PATCH", cookie, data: { firstName: " Updated ", lastName: " Guest ", role: "admin", sessionVersion: 999, resetTokenHash: "injected" } }), 200);
assert.equal(updated.firstName, "Updated");
assert.equal(updated.lastName, "Guest");
assert.equal(updated.role, "user");
for (const secret of ["password", "sessionVersion", "resetTokenHash", "resetTokenIssuedAt", "resetTokenExpiresAt"]) assert.ok(!(secret in updated));
expect(await request("/api/users/me", { method: "PATCH", cookie, data: { email: "demo@booking.dev", currentPassword: originalPassword } }), 409);
expect(await request("/api/users/me", { method: "PATCH", cookie, data: { email: "updated-account@example.test", currentPassword: "wrong" } }), 400);
const emailUpdate = await request("/api/users/me", { method: "PATCH", cookie, data: { email: " Updated-Account@Example.Test ", currentPassword: originalPassword } });
assert.equal(expect(emailUpdate, 200).email, "updated-account@example.test");
const oldCookie = cookie;
cookie = emailUpdate.cookie;
email = "updated-account@example.test";
expect(await request("/api/auth/validate-token", { cookie: oldCookie }), 401);
expect(await request("/api/auth/validate-token", { cookie: secondSession.cookie }), 401);
expect(await request("/api/auth/validate-token", { cookie }), 200);
expect(await login("account-flow@example.test"), 400);
expect(await login(email.toUpperCase()), 200);
console.log("Passed: private profile editing, validation, restricted fields, duplicate email protection, current-password email change, normalized login and session rotation.");

const forgot = (address = email) => request("/api/auth/forgot-password", { method: "POST", data: { email: address } });
const reset = (token, password = "ResetAccount!123", confirmPassword = password) => request("/api/auth/reset-password", { method: "POST", data: { token, newPassword: password, confirmPassword } });
const messages = async () => {
  const files = (await fs.readdir(process.env.MAIL_OUTBOX_DIR).catch(() => [])).filter((file) => file.endsWith(".json"));
  return Promise.all(files.map(async (file) => JSON.parse(await fs.readFile(path.join(process.env.MAIL_OUTBOX_DIR, file), "utf8"))));
};
async function waitForMessages(count) {
  for (let attempt = 0; attempt < 60; attempt++) {
    const mail = await messages();
    if (mail.length >= count) return mail;
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  assert.fail("Reset email did not reach the private outbox");
}
function mailToken(message) {
  const url = new URL(message.text.match(/http[^\s]+/)[0]);
  assert.equal(url.pathname, "/reset-password");
  assert.equal(url.search, "");
  return new URLSearchParams(url.hash.slice(1)).get("token");
}
expect(await request("/api/auth/forgot-password", { method: "POST", data: { email: "invalid" } }), 400);
const known = expect(await forgot(), 200);
assert.deepEqual(expect(await forgot("unknown-account@example.test"), 200), known);
assert.ok(!("token" in known) && !("resetUrl" in known));
let mail = await waitForMessages(1);
assert.equal(mail[0].to, email);
let token = mailToken(mail[0]);
assert.match(token, /^[a-f0-9]{64}$/);
expect(await forgot(), 200);
assert.equal((await messages()).length, 1);
await mongoose.connect(process.env.MONGODB_CONNECTION_STRING);
const users = mongoose.connection.collection("users");
const userId = new mongoose.Types.ObjectId(id);
const stored = await users.findOne({ _id: userId });
assert.equal(stored.resetTokenHash, createHash("sha256").update(token).digest("hex"));
assert.notEqual(stored.resetTokenHash, token);
assert.ok(stored.resetTokenExpiresAt > new Date());
assert.ok(stored.resetTokenExpiresAt.getTime() <= Date.now() + 30 * 60000);
const publicProfile = expect(await me(), 200);
for (const secret of ["password", "sessionVersion", "resetTokenHash", "resetTokenIssuedAt", "resetTokenExpiresAt"]) assert.ok(!(secret in publicProfile));
const change = (currentPassword, newPassword, confirmPassword = newPassword) => request("/api/users/me/password", { method: "POST", cookie, data: { currentPassword, newPassword, confirmPassword } });
expect(await change("wrong", "ChangedAccount!123"), 400);
expect(await change(originalPassword, "ChangedAccount!123", "different"), 400);
expect(await change(originalPassword, originalPassword), 400);
expect(await change(originalPassword, "🧳".repeat(20)), 400);
expect(await change(originalPassword, "ChangedAccount!123"), 200);
expect(await me(), 401);
expect(await login(), 400);
const changedSession = await login(email, "ChangedAccount!123");
expect(changedSession, 200);
cookie = changedSession.cookie;
expect(await reset(token), 400);
assert.ok(!(await users.findOne({ _id: userId })).resetTokenHash);
console.log("Passed: generic forgot response, private hashed expiring tokens, cooldown, password checks, password change, invalidated sessions and reset links.");

expect(await forgot(), 200);
mail = await waitForMessages(2);
let latest = mail.find((item) => mailToken(item) !== token);
token = mailToken(latest);
expect(await reset("a".repeat(64)), 400);
expect(await reset(token, "short"), 400);
expect(await reset(token, "ResetAccount!123", "mismatch"), 400);
await users.updateOne({ _id: userId }, { $set: { resetTokenExpiresAt: new Date(Date.now() - 1000) } });
expect(await reset(token), 400);
// Bypass only the send cooldown to exercise a second requested link in this isolated fixture.
await users.updateOne({ _id: userId }, { $unset: { resetTokenIssuedAt: 1 } });
expect(await forgot(), 200);
mail = await waitForMessages(3);
const allTokens = mail.map(mailToken);
// File order is not chronological; identify the token matching the current stored hash.
const current = await users.findOne({ _id: userId });
const validToken = allTokens.find((value) => createHash("sha256").update(value).digest("hex") === current.resetTokenHash);
assert.ok(validToken && validToken !== token);
expect(await reset(token), 400);
const resets = await Promise.all([reset(validToken), reset(validToken)]);
assert.deepEqual(resets.map((item) => item.status).sort(), [200, 400]);
expect(await reset(validToken), 400);
expect(await me(), 401);
expect(await login(email, "ChangedAccount!123"), 400);
expect(await login(email, "ResetAccount!123"), 200);
const afterReset = await users.findOne({ _id: userId });
assert.ok(!afterReset.resetTokenHash && !afterReset.resetTokenExpiresAt);
await mongoose.disconnect();
let limited;
for (let index = 0; index < 12; index++) {
  limited = await forgot("unknown-account@example.test");
  if (limited.status === 429) break;
}
expect(limited, 429);
console.log("Passed: invalid/expired/superseded links, validation, single-use concurrent reset, old-password rejection, session revocation and request limits.");

// Verify the SMTP transport against a local capture server, without external mail.
let captured = "";
const smtp = createServer((socket) => {
  socket.setEncoding("utf8");
  socket.write("220 localhost Test SMTP\r\n");
  let buffer = "";
  let inData = false;
  socket.on("data", (chunk) => {
    buffer += chunk;
    while (buffer.includes("\r\n")) {
      const end = buffer.indexOf("\r\n");
      const line = buffer.slice(0, end);
      buffer = buffer.slice(end + 2);
      if (inData) {
        if (line === ".") {
          inData = false;
          socket.write("250 Accepted\r\n");
        } else captured += line + "\n";
      } else if (/^(EHLO|HELO)/.test(line)) socket.write("250 localhost\r\n");
      else if (line === "DATA") {
        inData = true;
        socket.write("354 Send message\r\n");
      } else if (line === "QUIT") {
        socket.end("221 Bye\r\n");
      } else socket.write("250 OK\r\n");
    }
  });
});
await new Promise((resolve) => smtp.listen(0, "127.0.0.1", resolve));
process.env.SMTP_HOST = "127.0.0.1";
process.env.SMTP_PORT = String(smtp.address().port);
process.env.MAIL_FROM = "MernBooking <no-reply@example.test>";
try {
  await sendPasswordResetEmail("local@example.test", "b".repeat(64));
  assert.ok(captured.includes("Reset your MernBooking password"));
  assert.ok(captured.includes("local@example.test"));
} finally {
  await new Promise((resolve) => smtp.close(resolve));
}
process.env.NODE_ENV = "production";
process.env.SMTP_HOST = "";
assert.equal(resetEmailConfigured(), false);
process.env.SMTP_HOST = "127.0.0.1";
assert.equal(resetEmailConfigured(), false); // HTTP frontend is forbidden in production.
process.env.FRONTEND_URL = "https://booking.example.test";
assert.equal(resetEmailConfigured(), true);
process.env.SMTP_HOST = "";
await assert.rejects(sendPasswordResetEmail("local@example.test", "b".repeat(64)));
console.log("Passed: SMTP delivery to a local capture server and no development-outbox fallback in production.");
