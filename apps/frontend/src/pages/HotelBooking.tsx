import { useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import QueryError from "@/components/QueryError";
import { useCreateBookingMutation, useGetCurrentUserQuery, useGetHotelByIdQuery } from "@/store/api";
import { fieldClass, formatPrice, guestCount, localDate, nextNight, primaryClass, stayDates, stayQuery } from "@/utils/stays";

export default function HotelBooking() {
  const { hotelId = "" } = useParams();
  const [params] = useSearchParams();
  const hotel = useGetHotelByIdQuery(hotelId);
  const user = useGetCurrentUserQuery();
  const [createBooking, booking] = useCreateBookingMutation();
  const navigate = useNavigate();
  const initialDates = stayDates(params);
  const [checkIn, setCheckIn] = useState(initialDates.checkIn);
  const [checkOut, setCheckOut] = useState(initialDates.checkOut);
  const [formError, setFormError] = useState("");
  const nights = Math.round((Date.parse(checkOut) - Date.parse(checkIn)) / 86_400_000);
  const property = hotel.currentData;

  if (hotel.isLoading || user.isLoading) return <p role="status">Loading booking…</p>;
  if (hotel.isError || !property) return <QueryError message={hotel.error?.message ?? "Hotel not found."} retry={hotel.refetch} />;
  if (user.isError || !user.data) return <QueryError message="Could not load your guest profile." retry={user.refetch} />;

  async function submit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    if (!property || booking.isLoading) return;
    const data = new FormData(event.currentTarget);
    const adultCount = Number(data.get("adultCount"));
    const childCount = Number(data.get("childCount"));
    const firstName = String(data.get("firstName")).trim();
    const lastName = String(data.get("lastName")).trim();
    if (!firstName || !lastName || !Number.isFinite(nights) || nights < 1 || checkIn < localDate()) {
      setFormError("Enter your name and choose a future stay of at least one night.");
      return;
    }
    const result = await createBooking({
      hotelId, firstName, lastName, email: String(data.get("email")).trim(),
      adultCount, childCount, totalCount: adultCount + childCount, checkIn, checkOut,
    });
    if (result.data) navigate("/my-bookings", { replace: true, state: { createdBooking: result.data._id } });
  }

  return (
    <div className="mx-auto max-w-5xl space-y-7">
      <header>
        <Link className="text-sm font-semibold text-primary underline" to={{ pathname: `/details/${hotelId}`, search: stayQuery(params) }}>Back to hotel</Link>
        <h1 className="mt-3 font-display text-5xl tracking-tight">Request your stay</h1>
      </header>
      <div className="grid items-start gap-6 md:grid-cols-[1fr_18rem]">
        <form onSubmit={submit} className="space-y-5 rounded-xl border border-border bg-surface p-5 sm:p-7">
          <h2 className="font-display text-2xl">Guest and stay details</h2>
          <fieldset disabled={booking.isLoading} className="grid gap-4 sm:grid-cols-2">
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
          {(formError || booking.error) && <QueryError message={formError || booking.error?.message || "Could not submit your booking."} />}
          <button type="submit" disabled={booking.isLoading} className={primaryClass}>{booking.isLoading ? "Sending request…" : "Submit booking request"}</button>
        </form>
        <aside className="overflow-hidden rounded-xl border border-border bg-surface">
          {property.imageUrls[0] && <img src={property.imageUrls[0]} alt="" className="aspect-video w-full object-cover" />}
          <div className="space-y-3 p-5">
            <h2 className="font-display text-2xl">{property.name}</h2>
            <p className="text-sm text-text-secondary">{property.city}, {property.country}</p>
            <p className="border-t border-border pt-3">{formatPrice(property.pricePerNight)} / night</p>
            {nights > 0 && <p className="font-semibold">Estimated total for {nights} {nights === 1 ? "night" : "nights"} · {formatPrice(nights * property.pricePerNight)}</p>}
            <p className="text-sm text-text-secondary">Your request is subject to approval. No payment is collected here.</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
