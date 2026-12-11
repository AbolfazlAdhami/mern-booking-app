import { bookingReference } from "@mern-booking/shared/bookings";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import QueryError from "@/components/QueryError";
import StayStatus from "@/components/StayStatus";
import { useGetHostBookingsQuery, useGetMyHotelsQuery, useReviewHostBookingMutation } from "@/store/api";
import type { BookingType } from "@/types";
import { fieldClass, formatPrice, formatStayDate, primaryClass, secondaryClass } from "@/utils/stays";

const statuses = ["pending", "approved", "rejected", "cancelled", "expired"] as const;

function Reservation({ hotelId, hotelName, booking, onReviewed }: { hotelId: string; hotelName: string; booking: BookingType; onReviewed: (message: string) => void }) {
  const [review, result] = useReviewHostBookingMutation();
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");

  async function decide(action: "approve" | "reject") {
    if (result.isLoading) return;
    const response = await review({ hotelId, bookingId: booking._id, action, ...(action === "reject" && { reason: reason.trim() }) });
    if (response.data) {
      setRejecting(false);
      onReviewed(action === "approve" ? `Reservation for ${booking.firstName} approved.` : `Reservation for ${booking.firstName} rejected. Any paid mock payment has been refunded.`);
    }
  }

  return (
    <article aria-busy={result.isLoading} className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-surface-secondary/40 px-5 py-3">
        <p className="text-sm font-semibold">{hotelName}</p>
        <StayStatus status={booking.status} />
      </div>
      <div className="space-y-5 p-5 sm:p-6">
        <div className="flex flex-wrap justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl">{booking.firstName} {booking.lastName}</h2>
            <a href={`mailto:${booking.email}`} className="mt-1 block break-all text-sm text-primary hover:underline">{booking.email}</a>
          </div>
          <div className="text-sm sm:text-right">
            <p className="font-label text-xs text-text-secondary">Reference</p>
            <p className="mt-1 break-all font-label text-xs">{bookingReference(booking._id)}</p>
          </div>
        </div>
        <dl className="grid gap-4 rounded-xl bg-canvas p-4 text-sm sm:grid-cols-3">
          <div><dt className="text-text-secondary">Check-in</dt><dd className="mt-1 font-semibold">{formatStayDate(booking.checkIn)}</dd></div>
          <div><dt className="text-text-secondary">Check-out</dt><dd className="mt-1 font-semibold">{formatStayDate(booking.checkOut)}</dd></div>
          <div><dt className="text-text-secondary">Guests</dt><dd className="mt-1 font-semibold">{booking.adultCount} adults · {booking.childCount} children</dd></div>
        </dl>
        {booking.roomTypeName && <p className="text-sm font-semibold">{booking.roomTypeName}</p>}
        {booking.status === "pending" && booking.expiresAt && <p className="text-xs text-accent">Approval deadline: {new Date(booking.expiresAt).toUTCString()}</p>}
        {booking.payment && <p className="text-sm text-text-secondary">Mock payment · <span className="font-semibold text-text-primary">{formatPrice(booking.payment.amount / 100)}</span> · {booking.payment.status}</p>}
        {booking.rejectionReason && <p className="text-sm text-text-secondary">Rejection reason: {booking.rejectionReason}</p>}
        {result.error && <QueryError message={result.error.message || "Could not review this reservation. Refresh and try again."} />}
        {booking.status === "pending" && (rejecting ? (
          <form onSubmit={(event) => { event.preventDefault(); void decide("reject"); }} className="space-y-3 border-t border-border pt-5">
            <label className="block text-sm font-semibold">Reason for rejection <span className="font-normal text-text-secondary">(optional)</span>
              <textarea autoFocus maxLength={500} rows={3} value={reason} onChange={(event) => setReason(event.target.value)} disabled={result.isLoading} className={`${fieldClass} mt-2`} placeholder="Explain why you cannot accept this stay" />
            </label>
            <p className="text-sm text-text-secondary">Rejecting releases the room and refunds any paid mock payment. The guest can see your reason.</p>
            <div className="flex flex-wrap gap-3">
              <button type="submit" disabled={result.isLoading} className={`${secondaryClass} border-error/40 text-error`}>{result.isLoading ? "Rejecting…" : "Confirm rejection"}</button>
              <button type="button" disabled={result.isLoading} className={secondaryClass} onClick={() => { setRejecting(false); result.reset(); }}>Keep pending</button>
            </div>
          </form>
        ) : (
          <div className="flex flex-wrap items-center gap-3 border-t border-border pt-5">
            <button type="button" disabled={result.isLoading} className={`${primaryClass} min-h-11`} onClick={() => decide("approve")}>{result.isLoading ? "Approving…" : "Approve reservation"}</button>
            <button type="button" disabled={result.isLoading} className={`${secondaryClass} min-h-11`} onClick={() => { setRejecting(true); result.reset(); }}>Reject</button>
            <p className="text-xs text-text-secondary">Approval confirms the guest’s stay.</p>
          </div>
        ))}
      </div>
    </article>
  );
}

export default function HostBookings() {
  const reservations = useGetHostBookingsQuery(undefined, { refetchOnMountOrArgChange: true, pollingInterval: 15000 });
  const hotels = useGetMyHotelsQuery();
  const [params, setParams] = useSearchParams();
  const [notice, setNotice] = useState("");
  const status = params.get("status") || "pending";
  const hotelId = params.get("hotelId") || "";
  const scoped = reservations.currentData?.filter((item) => !hotelId || item.hotelId === hotelId) ?? [];
  const filtered = scoped.filter((item) => status === "all" || item.booking.status === status);
  function filter(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value); else next.delete(key);
    setParams(next, { replace: true });
    setNotice("");
  }

  return (
    <section className="mx-auto max-w-5xl space-y-6 pb-8">
      <header className="flex flex-wrap items-end justify-between gap-5 border-b border-border pb-6">
        <div><p className="font-label text-xs uppercase tracking-widest text-accent">Host workspace</p><h1 className="mt-2 font-display text-4xl sm:text-5xl">Reservations</h1><p className="mt-3 text-text-secondary">Welcome your next guests. Review requests across your hotels.</p></div>
        <Link to="/my-hotels" className={secondaryClass}>Manage hotels</Link>
      </header>
      {notice && <p role="status" className="rounded-xl border border-success/30 bg-success/5 p-4 text-success">{notice}</p>}
      <div className="space-y-4 rounded-2xl border border-border bg-surface p-4 sm:p-5">
        <label className="block max-w-sm text-sm font-semibold">Hotel
          <select value={hotelId} onChange={(event) => filter("hotelId", event.target.value)} className={`${fieldClass} mt-2`}>
            <option value="">All my hotels</option>
            {hotels.data?.map((hotel) => <option key={hotel._id} value={hotel._id}>{hotel.name}</option>)}
          </select>
        </label>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Reservation status">
          {[...statuses, "all"].map((value) => <button key={value} type="button" aria-pressed={status === value} onClick={() => filter("status", value)} className={`rounded-lg px-3 py-2 text-sm font-semibold capitalize ${status === value ? "bg-primary text-on-primary" : "text-text-secondary hover:bg-surface-secondary"}`}>{value === "pending" ? "Needs review" : value} <span className="ml-1 opacity-75">{value === "all" ? scoped.length : scoped.filter((item) => item.booking.status === value).length}</span></button>)}
        </div>
      </div>
      {reservations.isLoading && <p role="status">Loading reservations…</p>}
      {reservations.isError && <QueryError message={reservations.error?.message || "Could not load reservations."} retry={reservations.refetch} />}
      {hotels.isError && <QueryError message="Could not load your hotel filters." retry={hotels.refetch} />}
      {reservations.isSuccess && !filtered.length && <div className="rounded-2xl border border-dashed border-border-strong bg-surface p-10 text-center"><h2 className="font-display text-2xl">{status === "pending" ? "You’re all caught up." : "No matching reservations"}</h2><p className="mt-2 text-sm text-text-secondary">{status === "pending" ? "New booking requests will appear here for review." : "Choose another status or hotel to see more reservations."}</p></div>}
      <div className="space-y-5">{filtered.map((item) => <Reservation key={`${item.booking._id}-${item.booking.status}`} {...item} onReviewed={setNotice} />)}</div>
    </section>
  );
}
