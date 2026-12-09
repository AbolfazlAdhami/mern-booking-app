import { skipToken } from "@reduxjs/toolkit/query";
import { useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import QueryError from "@/components/QueryError";
import { useCreateBookingMutation, useCreatePaymentIntentMutation, useGetCurrentUserQuery, useGetHotelAvailabilityQuery, useGetHotelByIdQuery } from "@/store/api";
import type { PaymentIntentResponse } from "@/types";
import { fieldClass, formatPrice, guestCount, localDate, nextNight, primaryClass, secondaryClass, stayDates, stayQuery } from "@/utils/stays";

type Guest = { firstName: string; lastName: string; email: string; adultCount: number; childCount: number };

export default function HotelBooking() {
  const { hotelId = "" } = useParams();
  const [params] = useSearchParams();
  const hotel = useGetHotelByIdQuery(hotelId);
  const user = useGetCurrentUserQuery();
  const [createBooking, booking] = useCreateBookingMutation();
  const [requestQuote, quoteRequest] = useCreatePaymentIntentMutation();
  const [checkout, setCheckout] = useState<{ guest: Guest; quote: PaymentIntentResponse }>();
  const navigate = useNavigate();
  const initialDates = stayDates(params);
  const [checkIn, setCheckIn] = useState(initialDates.checkIn);
  const [checkOut, setCheckOut] = useState(initialDates.checkOut);
  const [formError, setFormError] = useState("");
  const nights = (Date.parse(checkOut) - Date.parse(checkIn)) / 86_400_000;
  const validStay = checkIn >= localDate() && nights >= 1;
  const availability = useGetHotelAvailabilityQuery(validStay ? { hotelId, checkIn, checkOut } : skipToken, {
    pollingInterval: 15000,
    refetchOnMountOrArgChange: true,
  });
  const rooms = availability.currentData?.roomsAvailable;
  const property = hotel.currentData;

  if (hotel.isLoading || user.isLoading) return <p role="status">Loading booking…</p>;
  if (hotel.isError || !property) return <QueryError message={hotel.error?.message ?? "Hotel not found."} retry={hotel.refetch} />;
  if (user.isError || !user.data) return <QueryError message="Could not load your guest profile." retry={user.refetch} />;

  async function review(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    if (!validStay || !rooms || quoteRequest.isLoading) return;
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
    const result = await requestQuote({ hotelId, checkIn, checkOut });
    if (result.data) setCheckout({ guest, quote: result.data });
    else void availability.refetch();
  }

  async function pay(paymentOutcome: "success" | "declined") {
    if (!checkout || booking.isLoading) return;
    const { guest, quote } = checkout;
    const result = await createBooking({
      ...guest, hotelId, checkIn, checkOut, paymentOutcome,
      totalCount: guest.adultCount + guest.childCount, clientSecret: quote.clientSecret,
    });
    if (result.data) navigate("/my-bookings", { replace: true, state: { createdBooking: result.data._id } });
    else if (result.error && "status" in result.error && result.error.status === 409) void availability.refetch();
  }

  return (
    <div className="mx-auto max-w-5xl space-y-7">
      <header>
        <Link className="text-sm font-semibold text-primary underline" to={{ pathname: `/details/${hotelId}`, search: stayQuery(params) }}>Back to hotel</Link>
        <h1 className="mt-3 font-display text-5xl tracking-tight">Request your stay</h1>
      </header>
      <div className="grid items-start gap-6 md:grid-cols-[1fr_18rem]">
        <form onSubmit={review} className="space-y-5 rounded-xl border border-border bg-surface p-5 sm:p-7">
          <h2 className="font-display text-2xl">Guest and stay details</h2>
          <fieldset disabled={Boolean(checkout) || quoteRequest.isLoading} className="grid gap-4 sm:grid-cols-2">
            <label className="space-y-1">First name<input name="firstName" required autoComplete="given-name" defaultValue={user.data.firstName} className={fieldClass} /></label>
            <label className="space-y-1">Last name<input name="lastName" required autoComplete="family-name" defaultValue={user.data.lastName} className={fieldClass} /></label>
            <label className="space-y-1 sm:col-span-2">Email<input name="email" type="email" required autoComplete="email" defaultValue={user.data.email} className={fieldClass} /></label>
            <label className="space-y-1">Check-in
              <input name="checkIn" type="date" min={localDate()} required value={checkIn} onChange={(event) => {
                const day = event.target.value;
                setCheckIn(day);
                if (day && day >= checkOut) setCheckOut(nextNight(day));
              }} className={fieldClass} />
            </label>
            <label className="space-y-1">Check-out<input name="checkOut" type="date" min={checkIn ? nextNight(checkIn) : undefined} required value={checkOut} onChange={(event) => setCheckOut(event.target.value)} className={fieldClass} /></label>
            <label className="space-y-1">Adults<input name="adultCount" type="number" min="1" max={property.adultCount} defaultValue={guestCount(params.get("adultCount"), 1, 1, property.adultCount)} required className={fieldClass} /></label>
            <label className="space-y-1">Children<input name="childCount" type="number" min="0" max={property.childCount} defaultValue={guestCount(params.get("childCount"), 0, 0, property.childCount)} required className={fieldClass} /></label>
          </fieldset>
          {(formError || quoteRequest.error) && <QueryError message={formError || quoteRequest.error?.message || "Could not prepare mock payment."} />}
          {!validStay && <p className="text-error">Choose at least one night starting today or later.</p>}
          {availability.isError && <QueryError message={availability.error?.message ?? "Could not check room availability."} retry={availability.refetch} />}
          {!checkout && <button type="submit" disabled={!validStay || !rooms || availability.isError || quoteRequest.isLoading} className={primaryClass}>{quoteRequest.isLoading ? "Preparing checkout…" : "Review mock payment"}</button>}
          {checkout && (
            <section className="space-y-3 border-t border-border pt-5" aria-labelledby="mock-payment">
              <h2 id="mock-payment" className="font-display text-2xl">Mock payment</h2>
              <p>{formatPrice(checkout.quote.totalCost)} for {checkout.quote.nights} {checkout.quote.nights === 1 ? "night" : "nights"}</p>
              <p className="text-sm text-text-secondary">This checkout simulates a payment. Your booking request still requires approval.</p>
              {booking.error && <QueryError message={booking.error.message ?? "Could not submit your booking."} />}
              <div className="flex flex-wrap gap-2">
                <button type="button" disabled={booking.isLoading} onClick={() => pay("success")} className={primaryClass}>{booking.isLoading ? "Processing…" : "Pay and request booking"}</button>
                <button type="button" disabled={booking.isLoading} onClick={() => pay("declined")} className={secondaryClass}>Simulate decline</button>
                <button type="button" disabled={booking.isLoading} onClick={() => { setCheckout(undefined); booking.reset(); }} className={secondaryClass}>Edit stay details</button>
              </div>
            </section>
          )}
        </form>
        <aside className="overflow-hidden rounded-xl border border-border bg-surface">
          {property.imageUrls[0] && <img src={property.imageUrls[0]} alt="" className="aspect-video w-full object-cover" />}
          <div className="space-y-3 p-5">
            <h2 className="font-display text-2xl">{property.name}</h2>
            <p className="text-sm text-text-secondary">{property.city}, {property.country}</p>
            <p className="border-t border-border pt-3">{formatPrice(property.pricePerNight)} / night</p>
            {validStay && <p aria-live="polite" className={rooms === 0 ? "text-error" : "text-text-secondary"}>{
              rooms === undefined ? (availability.isError ? "Availability unavailable" : "Checking rooms…")
                : rooms === 0 ? "Sold out for these dates" : `${rooms} ${rooms === 1 ? "room" : "rooms"} available`
            }</p>}
            {validStay && !checkout && <p className="font-semibold">Estimated total · {formatPrice(nights * property.pricePerNight)}</p>}
          </div>
        </aside>
      </div>
    </div>
  );
}
