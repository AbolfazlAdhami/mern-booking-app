import { hotelRoomTypes } from "@mern-booking/shared/rooms";
import { skipToken } from "@reduxjs/toolkit/query";
import { useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import QueryError from "@/components/QueryError";
import { useCreateBookingMutation, useCreatePaymentIntentMutation, useGetCurrentUserQuery, useGetHotelAvailabilityQuery, useGetHotelByIdQuery } from "@/store/api";
import type { PaymentIntentResponse } from "@/types";
import { fieldClass, formatPrice, formatStayDate, guestCount, nextNight, primaryClass, stayDates, stayQuery } from "@/utils/stays";

type Guest = { firstName: string; lastName: string; email: string; adultCount: number; childCount: number };

function StepMarker({ number, label, active, complete }: { number: string; label: string; active: boolean; complete: boolean }) {
  return (
    <div className={`flex items-center gap-3 ${active ? "text-text-primary" : "text-text-secondary"}`} aria-current={active ? "step" : undefined}>
      <span className={`grid size-8 shrink-0 place-items-center rounded-full border text-sm font-semibold ${complete ? "border-primary bg-primary text-on-primary" : active ? "border-primary text-primary" : "border-border-strong"}`}>
        {complete ? "✓" : number}
      </span>
      <span className="text-sm font-semibold">{label}</span>
    </div>
  );
}

export default function HotelBooking() {
  const { hotelId = "" } = useParams();
  const [params] = useSearchParams();
  const hotel = useGetHotelByIdQuery(hotelId);
  const user = useGetCurrentUserQuery();
  const [createBooking, booking] = useCreateBookingMutation();
  const [requestQuote, quoteRequest] = useCreatePaymentIntentMutation();
  const [checkout, setCheckout] = useState<{ guest: Guest; quote: PaymentIntentResponse }>();
  const [roomTypeId, setRoomTypeId] = useState(params.get("roomTypeId") || "standard");
  const [formError, setFormError] = useState("");
  const [needsQuoteRefresh, setNeedsQuoteRefresh] = useState(false);
  const [guestDraft, setGuestDraft] = useState<Guest>();
  const [paymentOutcome, setPaymentOutcome] = useState<"success" | "declined">("success");
  const navigate = useNavigate();
  const bookingDay = new Date().toISOString().slice(0, 10);
  const initialDates = stayDates(params);
  const [checkIn, setCheckIn] = useState(initialDates.checkIn);
  const [checkOut, setCheckOut] = useState(initialDates.checkOut);
  const nights = (Date.parse(checkOut) - Date.parse(checkIn)) / 86_400_000;
  const validStay = checkIn >= bookingDay && nights >= 1;
  const availability = useGetHotelAvailabilityQuery(validStay ? { hotelId, checkIn, checkOut } : skipToken, {
    pollingInterval: 15000,
    refetchOnMountOrArgChange: true,
  });
  const property = hotel.currentData;
  const roomTypes = property ? hotelRoomTypes(property) : [];
  const selectedRoom = roomTypes.find((room) => room.id === roomTypeId) ?? roomTypes[0];
  const rooms = availability.currentData?.roomTypes?.find((room) => room.id === selectedRoom?.id)?.roomsAvailable ?? availability.currentData?.roomsAvailable;
  const guestCountTotal = checkout ? checkout.guest.adultCount + checkout.guest.childCount : guestCount(params.get("adultCount"), 1, 1);
  const datesLabel = validStay
    ? `${formatStayDate(`${checkIn}T00:00:00Z`)} – ${formatStayDate(`${checkOut}T00:00:00Z`)}`
    : "Choose your dates";

  if (hotel.isLoading || user.isLoading) return <p role="status">Loading booking…</p>;
  if (hotel.isError || !property) return <QueryError message={hotel.error?.message ?? "Hotel not found."} retry={hotel.refetch} />;
  if (user.isError || !user.data) return <QueryError message="Could not load your guest profile." retry={user.refetch} />;

  async function review(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    if (!validStay || rooms === undefined || rooms < 1 || quoteRequest.isLoading) return;
    const data = new FormData(event.currentTarget);
    const guest = {
      firstName: String(data.get("firstName")).trim(),
      lastName: String(data.get("lastName")).trim(),
      email: String(data.get("email")).trim(),
      adultCount: Number(data.get("adultCount")),
      childCount: Number(data.get("childCount")),
    };
    if (!guest.firstName || !guest.lastName) {
      setFormError("Enter your first and last names.");
      return;
    }
    const result = await requestQuote({ hotelId, checkIn, checkOut, roomTypeId: selectedRoom.id, adultCount: guest.adultCount, childCount: guest.childCount });
    if (result.data) {
      setGuestDraft(guest);
      setCheckout({ guest, quote: result.data });
      setPaymentOutcome("success");
    }
    else { setFormError(result.error?.message || "Could not prepare payment. Please try again."); void availability.refetch(); }
  }

  async function pay(paymentOutcome: "success" | "declined") {
    if (!checkout || booking.isLoading || quoteRequest.isLoading || needsQuoteRefresh) return;
    setFormError("");
    const { guest, quote } = checkout;
    const result = await createBooking({
      ...guest, hotelId, checkIn, checkOut, paymentOutcome,
      roomTypeId: quote.roomTypeId, totalCount: guest.adultCount + guest.childCount, clientSecret: quote.clientSecret,
    });
    if (result.data) navigate("/my-bookings", { replace: true, state: { createdBooking: result.data._id } });
    else if (result.error) {
      if ("status" in result.error && (result.error.status === 409 || result.error.status === 400)) {
        setNeedsQuoteRefresh(true);
        setFormError("Your payment quote needs updating. Refresh the total, review any changes, then submit again.");
        void availability.refetch();
      } else if (paymentOutcome === "declined") {
        setFormError("The simulated payment was declined. Your booking was not submitted; you can try again.");
      } else {
        setFormError(result.error.message || "We could not submit your booking. Please try again.");
      }
    }
  }

  async function refreshQuote() {
    if (!checkout || quoteRequest.isLoading || booking.isLoading) return;
    const result = await requestQuote({ hotelId, checkIn, checkOut, roomTypeId: checkout.quote.roomTypeId || selectedRoom.id, adultCount: checkout.guest.adultCount, childCount: checkout.guest.childCount });
    void availability.refetch();
    if (result.data) {
      setCheckout({ ...checkout, quote: result.data });
      setNeedsQuoteRefresh(false);
      setFormError("");
      booking.reset();
    } else {
      setFormError(result.error?.message || "Could not refresh the total. Please try again.");
    }
  }

  const roomsStatus = rooms === undefined
    ? (availability.isError ? "Availability unavailable" : "Checking rooms…")
    : rooms === 0 ? "No rooms left for these dates" : `${rooms} ${rooms === 1 ? "room" : "rooms"} available`;

  return (
    <div className="mx-auto max-w-6xl space-y-8 pb-10">
      <header className="space-y-5">
        <Link className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline" to={{ pathname: `/details/${hotelId}`, search: stayQuery(params) }}>
          <span aria-hidden="true">←</span> Back to hotel
        </Link>
        <div className="flex flex-col gap-6 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-label text-xs uppercase tracking-[0.18em] text-accent">Your next stay</p>
            <h1 className="mt-2 font-display text-4xl tracking-tight sm:text-5xl">Complete your booking</h1>
            <p className="mt-2 text-text-secondary">Review your details, then confirm the simulated payment.</p>
          </div>
          <div className="flex items-center gap-5 rounded-xl border border-border bg-surface px-4 py-3">
            <StepMarker number="1" label="Your details" active={!checkout} complete={Boolean(checkout)} />
            <span className="h-px w-7 bg-border-strong" aria-hidden="true" />
            <StepMarker number="2" label="Payment" active={Boolean(checkout)} complete={false} />
          </div>
        </div>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <form onSubmit={(event) => { if (checkout) { event.preventDefault(); void pay(paymentOutcome); } else { void review(event); } }} aria-busy={booking.isLoading || quoteRequest.isLoading} className="space-y-6 rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-8">
          {!checkout ? (
            <>
              <section className="space-y-1">
                <p className="font-label text-xs uppercase tracking-widest text-accent">Step 01</p>
                <h2 className="font-display text-3xl">Who’s checking in?</h2>
                <p className="text-sm text-text-secondary">Your confirmation and booking updates will go to this email.</p>
              </section>
              <fieldset disabled={quoteRequest.isLoading} className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1.5 text-sm font-medium">First name<input name="firstName" required autoComplete="given-name" defaultValue={guestDraft?.firstName ?? user.data.firstName} className={fieldClass} /></label>
                <label className="space-y-1.5 text-sm font-medium">Last name<input name="lastName" required autoComplete="family-name" defaultValue={guestDraft?.lastName ?? user.data.lastName} className={fieldClass} /></label>
                <label className="space-y-1.5 text-sm font-medium sm:col-span-2">Email address<input name="email" type="email" required autoComplete="email" defaultValue={guestDraft?.email ?? user.data.email} className={fieldClass} /></label>
              </fieldset>
              <label className="block space-y-2 text-sm font-semibold">Room type
                <select value={selectedRoom.id} onChange={(event) => { setRoomTypeId(event.target.value); setGuestDraft(undefined); }} disabled={quoteRequest.isLoading} className={fieldClass}>{roomTypes.map((room) => <option key={room.id} value={room.id}>{room.name} · {formatPrice(room.pricePerNight)} / night</option>)}</select>
              </label>
              <div key={selectedRoom.id} className="border-t border-border pt-5">
                <h3 className="mb-4 font-display text-2xl">Plan your stay</h3>
                <fieldset disabled={Boolean(checkout) || quoteRequest.isLoading} className="grid gap-4 sm:grid-cols-2">
                  <label className="space-y-1.5 text-sm font-medium">Check-in
                    <input name="checkIn" type="date" min={bookingDay} required value={checkIn} onChange={(event) => {
                      const day = event.target.value;
                      setCheckIn(day);
                      if (day && day >= checkOut) setCheckOut(nextNight(day));
                    }} className={fieldClass} />
                  </label>
                  <label className="space-y-1.5 text-sm font-medium">Check-out<input name="checkOut" type="date" min={checkIn ? nextNight(checkIn) : undefined} required value={checkOut} onChange={(event) => setCheckOut(event.target.value)} className={fieldClass} /></label>
                  <label className="space-y-1.5 text-sm font-medium">Adults
                    <select name="adultCount" defaultValue={guestDraft?.adultCount ?? guestCount(params.get("adultCount"), 1, 1, selectedRoom.adultCount)} className={fieldClass}>
                      {Array.from({ length: selectedRoom.adultCount }, (_, index) => index + 1).map((count) => <option key={count} value={count}>{count} {count === 1 ? "adult" : "adults"}</option>)}
                    </select>
                  </label>
                  <label className="space-y-1.5 text-sm font-medium">Children
                    <select name="childCount" defaultValue={guestDraft?.childCount ?? guestCount(params.get("childCount"), 0, 0, selectedRoom.childCount)} className={fieldClass}>
                      {Array.from({ length: selectedRoom.childCount + 1 }, (_, count) => <option key={count} value={count}>{count === 0 ? "No children" : `${count} ${count === 1 ? "child" : "children"}`}</option>)}
                    </select>
                  </label>
                </fieldset>
              </div>
              {formError && <QueryError message={formError} />}
              {!validStay && <p role="alert" className="rounded-lg bg-error/5 p-3 text-sm text-error">Choose a check-in date today or later and stay at least one night.</p>}
              {availability.isError && <QueryError message={availability.error?.message ?? "Could not check room availability."} retry={availability.refetch} />}
              <div className="flex flex-col gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-text-secondary">No charge yet. You’ll review the total next.</p>
                <button type="submit" disabled={!validStay || rooms === undefined || rooms < 1 || availability.isError || quoteRequest.isLoading} className={`${primaryClass} min-h-12 px-6`}>
                  {quoteRequest.isLoading ? "Preparing your total…" : "Continue to payment"}
                  {!quoteRequest.isLoading && <span aria-hidden="true" className="ml-2">→</span>}
                </button>
              </div>
            </>
          ) : (
            <section className="space-y-6" aria-labelledby="payment-heading">
              <div className="space-y-1">
                <p className="font-label text-xs uppercase tracking-widest text-accent">Step 02</p>
                <h2 id="payment-heading" className="font-display text-3xl">Review and submit</h2>
                <p className="text-sm text-text-secondary">This demo simulates payment. No real card details are needed.</p>
              </div>
              <p className="text-sm font-semibold text-primary">{checkout.quote.roomTypeName || selectedRoom.name}</p>
              <div className="rounded-xl border border-border bg-canvas p-4 sm:p-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm text-text-secondary">Stay total</p>
                    <p className="mt-1 font-display text-4xl">{formatPrice(checkout.quote.totalCost)}</p>
                  </div>
                  <span className="rounded-full border border-success/30 bg-success/10 px-3 py-1 text-xs font-semibold text-success">Demo payment</span>
                </div>
                <div className="mt-5 grid gap-3 border-t border-border pt-4 text-sm sm:grid-cols-2">
                  <div><p className="text-text-secondary">Stay</p><p className="mt-1 font-medium">{datesLabel}</p></div>
                  <div><p className="text-text-secondary">Guests</p><p className="mt-1 font-medium">{guestCountTotal} {guestCountTotal === 1 ? "guest" : "guests"}</p></div>
                  <div><p className="text-text-secondary">Nightly rate</p><p className="mt-1 font-medium">{formatPrice(checkout.quote.totalCost / checkout.quote.nights)} × {checkout.quote.nights} {checkout.quote.nights === 1 ? "night" : "nights"}</p></div>
                  <div><p className="text-text-secondary">Payment method</p><p className="mt-1 font-medium">Mock payment · No card required</p></div>
                </div>
              </div>
              <div className="rounded-xl border border-primary/25 bg-primary/5 p-4 text-sm leading-relaxed">
                <p className="font-semibold">What happens next?</p>
                <p className="mt-1 text-text-secondary">A successful mock payment submits your request. The host must approve within 24 hours (or by the end of check-in day, UTC). Unanswered requests expire with a mock refund. Cancellation is available before check-in day (UTC).</p>
              </div>
              {formError && <QueryError message={formError} />}
              {needsQuoteRefresh && <button type="button" className={`${primaryClass} min-h-12 w-full`} disabled={quoteRequest.isLoading} onClick={refreshQuote}>{quoteRequest.isLoading ? "Updating total…" : "Refresh total and availability"}</button>}
              {booking.error && !formError && <QueryError message={booking.error.message ?? "Could not submit your booking."} />}
              <div className="border-t border-border pt-5">
                <h3 className="font-display text-xl">Guest contact</h3>
                <p className="mt-2 text-sm font-medium">{checkout.guest.firstName} {checkout.guest.lastName}</p>
                <p className="break-all text-sm text-text-secondary">{checkout.guest.email}</p>
              </div>
              <fieldset disabled={booking.isLoading} className="space-y-3">
                <legend className="mb-3 text-sm font-semibold">Choose a demo payment result</legend>
                {(["success", "declined"] as const).map((outcome) => (
                  <label key={outcome} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors ${paymentOutcome === outcome ? "border-primary bg-primary/5" : "border-border hover:bg-surface-secondary"}`}>
                    <input type="radio" name="paymentOutcome" value={outcome} checked={paymentOutcome === outcome} onChange={() => { setPaymentOutcome(outcome); setFormError(""); booking.reset(); }} className="mt-1 accent-primary" />
                    <span><span className="block text-sm font-semibold">{outcome === "success" ? "Successful payment" : "Declined payment"}</span><span className="mt-1 block text-xs leading-relaxed text-text-secondary">{outcome === "success" ? "Simulate payment and send your booking request." : "Try the failure state. No booking will be created."}</span></span>
                  </label>
                ))}
              </fieldset>
              <div className="space-y-3 border-t border-border pt-5">
                <button type="submit" disabled={booking.isLoading || quoteRequest.isLoading || needsQuoteRefresh || rooms === 0} className={`${primaryClass} min-h-14 w-full items-center px-5`}>
                  {booking.isLoading ? <><span className="mr-2 inline-block size-4 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden="true" />Submitting request…</> : rooms === 0 ? "Rooms no longer available" : paymentOutcome === "declined" ? "Try declined payment" : `Pay ${formatPrice(checkout.quote.totalCost)} & request stay`}
                </button>
                <p className="text-center text-xs leading-relaxed text-text-secondary">Demo checkout · No real payment is taken</p>
              </div>
              <button type="button" disabled={booking.isLoading || quoteRequest.isLoading} onClick={() => { setCheckout(undefined); setNeedsQuoteRefresh(false); setFormError(""); booking.reset(); }} className="w-full py-2 text-sm font-semibold text-text-secondary underline decoration-border-strong underline-offset-4 hover:text-text-primary">Edit guest or stay details</button>
            </section>
          )}
        </form>

        <aside className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm lg:sticky lg:top-6">
          {property.imageUrls[0]
            ? <img src={property.imageUrls[0]} alt={`Exterior or room at ${property.name}`} className="aspect-[16/10] w-full object-cover" />
            : <div className="grid aspect-[16/10] place-items-center bg-surface-secondary font-display text-2xl text-text-secondary">Your stay</div>}
          <div className="space-y-5 p-5 sm:p-6">
            <div>
              <p className="font-label text-[0.65rem] uppercase tracking-[0.18em] text-accent">Your property</p>
              <h2 className="mt-1 font-display text-2xl leading-tight">{property.name}</h2>
              <p className="mt-1 text-sm text-text-secondary">{property.city}, {property.country}</p>
            </div>
            <div className="space-y-3 border-y border-border py-4 text-sm">
              <div className="flex justify-between gap-4"><span className="text-text-secondary">Dates</span><span className="text-right font-medium">{datesLabel}</span></div>
              <div className="flex justify-between gap-4"><span className="text-text-secondary">Length</span><span className="font-medium">{validStay ? `${nights} ${nights === 1 ? "night" : "nights"}` : "—"}</span></div>
              <div className="flex justify-between gap-4"><span className="text-text-secondary">Availability</span><span aria-live="polite" className={`text-right font-semibold ${rooms === 0 ? "text-error" : rooms ? "text-success" : "text-text-secondary"}`}>{roomsStatus}</span></div>
            </div>
            <div className="flex items-end justify-between gap-4">
              <div><p className="text-sm text-text-secondary">{checkout ? "Total for your stay" : "Estimated stay total"}</p><p className="mt-1 text-xs text-text-secondary">{formatPrice(checkout ? checkout.quote.totalCost / checkout.quote.nights : selectedRoom.pricePerNight)} per night</p></div>
              <p className="font-display text-2xl">{formatPrice(checkout?.quote.totalCost ?? (validStay ? nights * selectedRoom.pricePerNight : selectedRoom.pricePerNight))}</p>
            </div>
            <p className="text-xs leading-relaxed text-text-secondary">Availability updates while you plan. Your room is secured only after the request is submitted.</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
