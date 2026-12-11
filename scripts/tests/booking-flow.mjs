import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { createHmac } from "node:crypto";

const base = "http://127.0.0.1:4180";
async function request(path, { method = "GET", data, cookie } = {}) {
  const headers = {};
  if (cookie) headers.cookie = cookie;
  if (data) headers["content-type"] = "application/json";
  const response = await fetch(base + path, { method, headers, body: data && JSON.stringify(data) });
  return { status: response.status, data: await response.json(), cookie: response.headers.get("set-cookie")?.split(";")[0] };
}
function expect(response, status) {
  assert.equal(response.status, status, JSON.stringify(response.data));
  return response.data;
}
async function account(email) {
  const data = { firstName: "Flow", lastName: "Test", email, password: "TestOnly!123" };
  const response = await request("/api/users/register", { method: "POST", data });
  expect(response, 200);
  return { cookie: response.cookie, email };
}
function day(addDays) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + addDays);
  return date.toISOString().slice(0, 10);
}
const stay = { checkIn: day(2), checkOut: day(4) };
const dates = new URLSearchParams(stay).toString();
const searchPath = "/api/hotels/search?destination=Dublin&" + dates;
const search = expect(await request(searchPath), 200);
assert.equal(search.pagination.total, 1);
const hotel = search.data[0];
assert.ok(!("bookings" in hotel));
const hotelPath = "/api/hotels/" + hotel._id;
const bookingPath = hotelPath + "/bookings";
const check = async (range = stay) => expect(await request(hotelPath + "/availability?" + new URLSearchParams(range)), 200).roomsAvailable;
const getQuote = (account, dates = stay) => request(bookingPath + "/payment-intent", { method: "POST", cookie: account.cookie, data: dates });
const book = (account, clientSecret, paymentOutcome = "success", dates = stay) => request(bookingPath, {
  method: "POST",
  cookie: account.cookie,
  data: { ...dates, firstName: "Flow", lastName: "Test", email: account.email, adultCount: 1, childCount: 0, totalCount: 1, clientSecret, paymentOutcome },
});
const first = await account("payment-a@example.test");
const second = await account("payment-b@example.test");
assert.equal(await check(), 1);
expect(await request(hotelPath + "/availability?checkIn=2026-02-31&checkOut=2026-03-05"), 400);
const quoteA = expect(await getQuote(first), 200);
const quoteB = expect(await getQuote(second), 200);
assert.equal(quoteA.nights, 2);
assert.equal(quoteA.totalCost, hotel.pricePerNight * 2);
expect(await book(second, quoteA.clientSecret), 400);
expect(await book(first, quoteA.clientSecret, "success", { ...stay, checkOut: day(5) }), 400);
expect(await request("/api/auth/validate-token", { cookie: "auth_token=" + quoteA.clientSecret }), 401);
expect(await book(first, quoteA.clientSecret, "declined"), 402);
assert.equal(await check(), 1);
const competing = await Promise.all([book(first, quoteA.clientSecret), book(second, quoteB.clientSecret)]);
assert.deepEqual(competing.map((response) => response.status).sort(), [201, 409], JSON.stringify(competing));
const winnerIndex = competing.findIndex((response) => response.status === 201);
const winner = [first, second][winnerIndex];
const secret = [quoteA.clientSecret, quoteB.clientSecret][winnerIndex];
const booking = expect(competing[winnerIndex], 201);
assert.equal(booking.payment.status, "paid");
assert.equal(booking.payment.amount, quoteA.totalCost * 100);
assert.equal(booking.status, "pending");
assert.equal(await check(), 0);
assert.equal(await check({ checkIn: day(4), checkOut: day(5) }), 1);
assert.equal(expect(await request(searchPath), 200).pagination.total, 0);
expect(await getQuote(winner), 409);
const sameBooking = expect(await book(winner, secret), 200);
assert.equal(sameBooking._id, booking._id);

const cancelPath = "/api/my-bookings/" + hotel._id + "/" + booking._id;
expect(await request(cancelPath, { method: "DELETE", cookie: winner.cookie }), 200);
expect(await request(cancelPath, { method: "DELETE", cookie: winner.cookie }), 200);
assert.equal(await check(), 1);
assert.equal(expect(await request(searchPath), 200).pagination.total, 1);
const listed = expect(await request("/api/my-bookings", { cookie: winner.cookie }), 200)[0].bookings;
assert.equal(listed.length, 1);
assert.equal(listed[0].status, "cancelled");
assert.equal(listed[0].payment.status, "refunded");
assert.equal(expect(await book(winner, secret), 200).status, "cancelled");
assert.equal(await check(), 1);
console.log("Passed: real database date filtering, declined payment, quote binding, last-room race, retries, cancellation and mock refund.");

const admin = await request("/api/auth/login", { method: "POST", data: { email: "demo@booking.dev", password: "Password123!" } });
expect(admin, 200);
const listing = expect(await request("/api/my-hotels", {
  method: "POST", cookie: first.cookie,
  data: { name: "Multi-room test", city: "Flowtown", country: "Ireland", type: "Hotel", description: "Isolated fixture", facilities: ["WiFi"], adultCount: 2, childCount: 1, pricePerNight: 99.95, starRating: 3, roomCount: 2 },
}), 201);
expect(await request("/api/admin/hotels/" + listing._id + "/approve", { method: "PATCH", cookie: admin.cookie }), 200);
const twoRoomsPath = "/api/hotels/" + listing._id;
const firstNight = { checkIn: day(5), checkOut: day(6) };
const secondNight = { checkIn: day(6), checkOut: day(7) };
const wholeStay = { checkIn: day(5), checkOut: day(7) };
async function reserve(range) {
  const quote = expect(await request(twoRoomsPath + "/bookings/payment-intent", { method: "POST", cookie: first.cookie, data: range }), 200);
  return expect(await request(twoRoomsPath + "/bookings", {
    method: "POST", cookie: first.cookie,
    data: { ...range, firstName: "Flow", lastName: "Test", email: first.email, adultCount: 1, childCount: 0, totalCount: 1, clientSecret: quote.clientSecret, paymentOutcome: "success" },
  }), 201);
}
const firstNightBooking = await reserve(firstNight);
await reserve(secondNight);
const bothNightsAvailable = async () => expect(await request(twoRoomsPath + "/availability?" + new URLSearchParams(wholeStay)), 200).roomsAvailable;
assert.equal(await bothNightsAvailable(), 1);
const fullStay = await reserve(wholeStay);
assert.equal(fullStay.payment.amount, 19990);
assert.equal(await bothNightsAvailable(), 0);
const moderate = (bookingId, action) => request("/api/admin/bookings/" + listing._id + "/" + bookingId + "/" + action, {
  method: "PATCH", cookie: admin.cookie, data: action === "reject" ? { reason: "Test moderation" } : {},
});
const rejected = expect(await moderate(fullStay._id, "reject"), 200).booking;
assert.equal(rejected.payment.status, "refunded");
assert.equal(await bothNightsAvailable(), 1);
expect(await moderate(fullStay._id, "approve"), 409);
const approved = expect(await moderate(firstNightBooking._id, "approve"), 200).booking;
assert.equal(approved.status, "approved");
assert.equal(approved.payment.status, "paid");
assert.equal(await bothNightsAvailable(), 1);
console.log("Passed: configured multi-room inventory, adjacent nights, cents calculation, approval, rejection refund, and terminal status.");
const otherHost = await account("other-host@example.test");
const ownedListingPath = "/api/my-hotels/" + listing._id;
const updateCapacity = (account, roomCount) => request(ownedListingPath, {
  method: "PUT",
  cookie: account.cookie,
  data: { name: "Multi-room test", city: "Flowtown", country: "Ireland", type: "Hotel", description: "Isolated fixture", facilities: '["WiFi"]', adultCount: "2", childCount: "1", pricePerNight: "99.95", starRating: "3", roomCount: String(roomCount) },
});
expect(await updateCapacity(otherHost, 3), 404);
expect(await updateCapacity(first, 0), 400);
expect(await updateCapacity(first, 1), 200);
const roomCapacity = expect(await updateCapacity(first, 2), 200);
assert.equal(roomCapacity.roomCount, 2);
assert.equal(await bothNightsAvailable(), 1);
const capacityBooking = await reserve(wholeStay);
expect(await updateCapacity(first, 1), 409);
expect(await request("/api/my-bookings/" + listing._id + "/" + capacityBooking._id, { method: "DELETE", cookie: first.cookie }), 200);
assert.equal(await bothNightsAvailable(), 1);
expect(await updateCapacity(first, 1), 200);
console.log("Passed: host-only capacity updates, minimum active overlap, date-based capacity checks, and availability refresh.");

for (const data of [{ pricePerNight: -1 }, { pricePerNight: "Infinity" }, { adultCount: 0 }, { childCount: -1 }, { starRating: 6 }, { name: "   " }, { facilities: [] }, { facilities: [""] }, { roomCount: 1.5 }]) {
  expect(await request(ownedListingPath, { method: "PUT", cookie: first.cookie, data }), 400);
  expect(await request("/api/my-hotels", { method: "POST", cookie: first.cookie, data: { name: "Invalid fixture", city: "Flowtown", country: "Ireland", type: "Hotel", description: "Fixture", facilities: ["WiFi"], adultCount: 2, childCount: 0, pricePerNight: 100, starRating: 3, roomCount: 2, ...data } }), 400);
}
expect(await request(ownedListingPath, { method: "PUT", cookie: first.cookie, data: { description: "Valid partial update" } }), 200);
console.log("Passed: invalid hotel edits rejected; valid partial edits accepted.");

// A stale price or expired quote must not create a booking; a fresh quote can.
const recoveryStay = { checkIn: day(10), checkOut: day(11) };
const quotePath = twoRoomsPath + "/bookings/payment-intent";
const recoveryQuote = expect(await request(quotePath, { method: "POST", cookie: first.cookie, data: recoveryStay }), 200);
const recoverBook = (secret) => request(twoRoomsPath + "/bookings", { method: "POST", cookie: first.cookie, data: { ...recoveryStay, firstName: "Flow", lastName: "Test", email: first.email, adultCount: 1, childCount: 0, totalCount: 1, clientSecret: secret, paymentOutcome: "success" } });
const key = createHmac("sha256", process.env.JWT_SECRET_KEY).update("mock-booking-payment").digest();
const payload = jwt.decode(recoveryQuote.clientSecret);
const { exp, iat, ...quotePayload } = payload;
expect(await recoverBook(jwt.sign(quotePayload, key, { expiresIn: -1, algorithm: "HS256" })), 400);
expect(await request(ownedListingPath, { method: "PUT", cookie: first.cookie, data: { pricePerNight: 125 } }), 200);
expect(await recoverBook(recoveryQuote.clientSecret), 409);
const refreshed = expect(await request(quotePath, { method: "POST", cookie: first.cookie, data: recoveryStay }), 200);
assert.equal(refreshed.totalCost, 125);
expect(await recoverBook(refreshed.clientSecret), 201);
expect(await recoverBook(refreshed.clientSecret), 200);
console.log("Passed: expired quote, changed price, refreshed total, successful booking, and retry.");

// Race a reduction against a new booking while one room is already occupied.
for (let index = 0; index < 12; index++) {
  expect(await updateCapacity(first, 2), 200);
  const quote = expect(await request(quotePath, { method: "POST", cookie: first.cookie, data: wholeStay }), 200);
  const race = await Promise.all([
    updateCapacity(first, 1),
    request(twoRoomsPath + "/bookings", { method: "POST", cookie: first.cookie, data: { ...wholeStay, firstName: "Flow", lastName: "Test", email: first.email, adultCount: 1, childCount: 0, totalCount: 1, clientSecret: quote.clientSecret, paymentOutcome: "success" } }),
  ]);
  assert.ok(!(race[0].status === 200 && race[1].status === 201), JSON.stringify(race));
  assert.ok([200, 409].includes(race[0].status));
  assert.ok([201, 409].includes(race[1].status));
  const current = expect(await request(ownedListingPath, { cookie: first.cookie }), 200);
  const overlapping = current.bookings.filter((booking) => ["pending", "approved"].includes(booking.status) && booking.checkIn.slice(0, 10) < wholeStay.checkOut && booking.checkOut.slice(0, 10) > wholeStay.checkIn);
  assert.ok(current.roomCount >= overlapping.filter((booking) => booking.checkIn.slice(0, 10) <= wholeStay.checkIn).length);
  if (race[1].status === 201) expect(await request("/api/my-bookings/" + listing._id + "/" + race[1].data._id, { method: "DELETE", cookie: first.cookie }), 200);
}
console.log("Passed: 12 concurrent capacity-reduction and reservation races without overbooking.");

// Hosts review only reservations for their own properties.
expect(await updateCapacity(first, 2), 200);
const hostList = (account, query = "") => request("/api/my-hotels/bookings" + query, { cookie: account.cookie });
const hostReview = (account, id, action, data = {}) => request(`/api/my-hotels/${listing._id}/bookings/${id}/${action}`, { method: "PATCH", cookie: account.cookie, data });
expect(await request("/api/my-hotels/bookings"), 401);
expect(await request(`/api/my-hotels/${listing._id}/bookings/${firstNightBooking._id}/approve`, { method: "PATCH" }), 401);
assert.equal(expect(await hostList(otherHost), 200).length, 0);
expect(await hostList(first, "?status=invalid"), 400);
expect(await hostList(first, "?hotelId=invalid"), 400);
expect(await request(`/api/my-hotels/not-an-id/bookings/${firstNightBooking._id}/approve`, { method: "PATCH", cookie: first.cookie }), 400);
const hostStay = { checkIn: day(20), checkOut: day(22) };
async function guestReservation(range = hostStay) {
  const quote = expect(await request(quotePath, { method: "POST", cookie: second.cookie, data: range }), 200);
  return expect(await request(twoRoomsPath + "/bookings", { method: "POST", cookie: second.cookie, data: { ...range, firstName: "Guest", lastName: "Visitor", email: second.email, adultCount: 1, childCount: 0, totalCount: 1, clientSecret: quote.clientSecret, paymentOutcome: "success" } }), 201);
}
const hostAvailable = async () => expect(await request(twoRoomsPath + "/availability?" + new URLSearchParams(hostStay)), 200).roomsAvailable;
const toApprove = await guestReservation();
const toReject = await guestReservation();
assert.equal(await hostAvailable(), 0);
const pendingHostList = expect(await hostList(first, `?status=pending&hotelId=${listing._id}`), 200);
assert.ok(pendingHostList.some((item) => item.booking._id === toApprove._id && item.booking.email === second.email));
assert.ok(pendingHostList.every((item) => item.hotelId === listing._id && item.booking.status === "pending"));
assert.equal(expect(await hostList(otherHost, `?hotelId=${listing._id}`), 200).length, 0);
for (const stranger of [otherHost, second]) {
  expect(await hostReview(stranger, toApprove._id, "approve"), 404);
  expect(await hostReview(stranger, toReject._id, "reject", { reason: "Unauthorized" }), 404);
}
expect(await hostReview(first, toReject._id, "reject", { reason: "x".repeat(501) }), 400);
expect(await hostReview(first, toReject._id, "reject", { reason: 123 }), 400);
const hostApproved = expect(await hostReview(first, toApprove._id, "approve"), 200).booking;
assert.equal(hostApproved.status, "approved");
assert.equal(hostApproved.payment.status, "paid");
assert.equal(await hostAvailable(), 0);
const hostRejected = expect(await hostReview(first, toReject._id, "reject", { reason: "  Unable to accommodate this stay  " }), 200).booking;
assert.equal(hostRejected.status, "rejected");
assert.equal(hostRejected.rejectionReason, "Unable to accommodate this stay");
assert.equal(hostRejected.payment.status, "refunded");
assert.equal(await hostAvailable(), 1);
expect(await hostReview(first, toReject._id, "approve"), 409);
expect(await hostReview(first, toApprove._id, "reject"), 409);
const guestView = expect(await request("/api/my-bookings", { cookie: second.cookie }), 200).find((item) => item._id === listing._id).bookings;
assert.equal(guestView.find((item) => item._id === toApprove._id).status, "approved");
assert.equal(guestView.find((item) => item._id === toReject._id).payment.status, "refunded");
assert.equal(guestView.find((item) => item._id === toReject._id).rejectionReason, hostRejected.rejectionReason);
const audit = expect(await request("/api/admin/audit-logs", { cookie: admin.cookie }), 200);
assert.ok(audit.some((item) => item.action === "approve_booking" && item.targetId === toApprove._id));
assert.ok(audit.some((item) => item.action === "reject_booking" && item.targetId === toReject._id));
const competingDecision = await guestReservation();
const decisions = await Promise.all([
  hostReview(first, competingDecision._id, "reject", { reason: "Host decision" }),
  moderate(competingDecision._id, "approve"),
]);
assert.deepEqual(decisions.map((item) => item.status).sort(), [200, 409]);
const decision = decisions.find((item) => item.status === 200).data.booking;
assert.equal(decision.payment.status, decision.status === "rejected" ? "refunded" : "paid");
const cancelRace = await guestReservation({ checkIn: day(25), checkOut: day(26) });
const cancellations = await Promise.all([
  hostReview(first, cancelRace._id, "approve"),
  request(`/api/my-bookings/${listing._id}/${cancelRace._id}`, { method: "DELETE", cookie: second.cookie }),
]);
assert.ok([200, 409].includes(cancellations[0].status));
expect(cancellations[1], 200);
const cancelledHostView = expect(await hostList(first, "?status=cancelled"), 200).find((item) => item.booking._id === cancelRace._id);
assert.equal(cancelledHostView.booking.payment.status, "refunded");
expect(await hostReview(first, cancelRace._id, "approve"), 409);
expect(await hostReview(first, cancelRace._id, "reject"), 409);
console.log("Passed: host-only reservations, filtering, validation, approval, rejection reason/refund, guest status, audit trail, competing decisions, and cancellation race.");
