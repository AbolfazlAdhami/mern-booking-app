import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import QueryError from "@/components/QueryError";
import StayStatus from "@/components/StayStatus";
import { useGetMyHotelsQuery, useResubmitHotelMutation } from "@/store/api";
import { formatPrice, primaryClass, secondaryClass } from "@/utils/stays";

export default function MyHotels() {
  const hotels = useGetMyHotelsQuery(undefined, { refetchOnMountOrArgChange: true });
  const location = useLocation();
  const [resubmit, submission] = useResubmitHotelMutation();
  const [notice, setNotice] = useState("");

  return (
    <section className="mx-auto max-w-5xl space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-5xl tracking-tight">My Hotels</h1>
        <Link to="/my-hotels/new" className={primaryClass}>Add a hotel</Link>
      </header>
      {location.state?.saved && <p role="status" className="rounded-lg bg-success/10 p-4 text-success">{location.state.saved}</p>}
      {notice && <p role="status" className="rounded-lg bg-success/10 p-4 text-success">{notice}</p>}
      {submission.error && <QueryError message={submission.error.message || "Could not resubmit the hotel."} />}
      {hotels.isLoading && <p role="status">Loading your hotels…</p>}
      {hotels.isError && <QueryError message={hotels.error?.message ?? "Could not load your hotels."} retry={hotels.refetch} />}
      {hotels.currentData?.length === 0 && <p className="rounded-xl border border-border bg-surface p-6">You have no hotel listings yet.</p>}
      {hotels.currentData?.map((hotel) => (
        <article key={hotel._id} className="grid gap-4 rounded-xl border border-border bg-surface p-4 sm:grid-cols-[10rem_1fr_auto] sm:items-center">
          <div className="overflow-hidden rounded-lg bg-surface-secondary">
            {hotel.imageUrls[0] && <img src={hotel.imageUrls[0]} alt="" loading="lazy" className="aspect-video w-full object-cover" />}
          </div>
          <div className="space-y-2">
            <h2 className="font-display text-3xl">{hotel.name}</h2>
            <p className="text-sm text-text-secondary">{hotel.city}, {hotel.country} · {formatPrice(hotel.pricePerNight)} / night</p>
            <p className="text-sm text-text-secondary">{hotel.roomCount ?? 1} {(hotel.roomCount ?? 1) === 1 ? "room" : "rooms"} per night</p>
            <StayStatus status={hotel.status} />{hotel.isPaused && <span className="ml-2 rounded-full bg-accent/10 px-3 py-1 text-sm text-accent">Paused</span>}
            {hotel.status === "rejected" && hotel.rejectionReason && <p className="text-sm text-error">{hotel.rejectionReason}</p>}
          </div>
          <div className="flex flex-wrap gap-2">
            {hotel.status === "rejected" && <button type="button" className={primaryClass} disabled={submission.isLoading} onClick={async () => {
              const result = await resubmit(hotel._id);
              if (result.data) setNotice(`${hotel.name} was resubmitted for review. It will be visible after approval.`);
            }}>{submission.isLoading && submission.originalArgs === hotel._id ? "Submitting…" : "Resubmit for review"}</button>}
            <Link to={`/my-hotels/${hotel._id}/inventory`} className={secondaryClass}>Inventory & rates</Link>
            <Link to={`/host-bookings?hotelId=${hotel._id}`} className={secondaryClass}>Reservations</Link>
            <Link to={`/my-hotels/${hotel._id}/edit`} className={secondaryClass}>Edit hotel</Link>
            {hotel.status === "approved" && !hotel.isPaused && <Link to={`/details/${hotel._id}`} className={secondaryClass}>View listing</Link>}
          </div>
        </article>
      ))}
    </section>
  );
}
