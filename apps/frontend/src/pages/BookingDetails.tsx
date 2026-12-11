import { isPastBooking } from "@mern-booking/shared/bookings";
import { skipToken } from "@reduxjs/toolkit/query";
import { useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { ArrowLeft, Copy, MapPin } from "lucide-react";
import QueryError from "@/components/QueryError";
import StayStatus from "@/components/StayStatus";
import { useDeleteMyBookingMutation, useGetMyBookingDetailsQuery } from "@/store/api";
import { formatPrice, formatStayDate, localDate, secondaryClass } from "@/utils/stays";

const explanations = {
  expired: "The request expired before approval. Your room was released and any paid mock payment refunded.",
  pending: "Your request is with the host. Your stay is confirmed once they approve it.",
  approved: "The host approved your reservation. Your stay is confirmed.",
  rejected: "The host could not accept this request. Any paid mock payment has been refunded.",
  cancelled: "This reservation was cancelled and the room released. Any paid mock payment has been refunded.",
};

export default function BookingDetails() {
  const { hotelId = "", bookingId = "" } = useParams();
  const location = useLocation();
  const from = location.state?.from;
  const backPath = typeof from === "string" && (from === "/my-bookings" || from.startsWith("/my-bookings?")) ? from : "/my-bookings";
  const validIds = /^[a-f\d]{24}$/i.test(hotelId) && /^[a-f\d]{24}$/i.test(bookingId);
  const details = useGetMyBookingDetailsQuery(validIds ? { hotelId, bookingId } : skipToken, { refetchOnMountOrArgChange: true, pollingInterval: 15000 });
  const [cancel, cancellation] = useDeleteMyBookingMutation();
  const [confirming, setConfirming] = useState(false);
  const [copyMessage, setCopyMessage] = useState("");
  if (!validIds) return <div className="space-y-4"><h1 className="font-display text-3xl">Booking not found</h1><Link to="/my-bookings" className={secondaryClass}>Back to my bookings</Link></div>;
  if (details.isLoading) return <p role="status">Loading your reservation…</p>;
  if (!details.currentData) return <div className="space-y-4"><QueryError message={details.error?.message || "Booking not found."} retry={details.refetch} /><Link to="/my-bookings" className={secondaryClass}>Back to my bookings</Link></div>;
  const { hotel, booking, reference } = details.currentData;
  const nights = Math.round((new Date(booking.checkOut).getTime() - new Date(booking.checkIn).getTime()) / 86400000);
  const past = isPastBooking(booking.checkOut, localDate());
  const active = booking.status === "pending" || booking.status === "approved";
  const canCancel = active && new Date(booking.checkIn).toISOString().slice(0, 10) > new Date().toISOString().slice(0, 10);

  return (
    <article className="mx-auto max-w-5xl space-y-6 pb-10">
      <Link to={backPath} className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"><ArrowLeft size={16} /> My bookings</Link>
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6"><div><p className="font-label text-xs uppercase tracking-widest text-accent">Your itinerary</p><h1 className="mt-2 font-display text-4xl sm:text-5xl">Booking details</h1></div><StayStatus status={booking.status} /></header>
      {details.isError && <QueryError message="Could not refresh this booking. The last loaded details are shown." retry={details.refetch} />}
      <section className="space-y-3 rounded-2xl border border-primary/25 bg-primary/5 p-5 sm:p-6"><h2 className="font-display text-2xl">{past && active ? "A look back at your stay" : booking.status === "pending" ? "Awaiting your host" : booking.status === "approved" ? "Your stay is confirmed" : booking.status === "rejected" ? "Request declined" : booking.status === "expired" ? "Request expired" : "Booking cancelled"}</h2><p className="text-sm leading-relaxed text-text-secondary">{past && active ? "These travel dates have passed. Your itinerary and payment record are saved below." : explanations[booking.status]}</p>{booking.rejectionReason && <p className="text-sm"><strong>Host’s reason:</strong> {booking.rejectionReason}</p>}</section>
      {booking.status === "pending" && booking.expiresAt && <p className="text-sm text-accent">Host approval due by {new Date(booking.expiresAt).toUTCString()}.</p>}
      <div className="grid items-start gap-6 md:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-6">
          <section className="overflow-hidden rounded-2xl border border-border bg-surface">
            {hotel.imageUrls[0] && <img src={hotel.imageUrls[0]} alt={hotel.name} className="aspect-[16/7] w-full object-cover" />}
            <div className="space-y-5 p-5 sm:p-6"><div><p className="flex items-center gap-1 text-xs text-text-secondary"><MapPin size={13} />{hotel.city}, {hotel.country}</p><h2 className="mt-1 font-display text-3xl">{hotel.name}</h2></div>
              <dl className="grid grid-cols-2 gap-5 rounded-xl bg-canvas p-4 text-sm"><div><dt className="text-text-secondary">Check-in</dt><dd className="mt-1 font-semibold">{formatStayDate(booking.checkIn)}</dd></div><div><dt className="text-text-secondary">Check-out</dt><dd className="mt-1 font-semibold">{formatStayDate(booking.checkOut)}</dd></div><div><dt className="text-text-secondary">Length of stay</dt><dd className="mt-1 font-semibold">{nights} {nights === 1 ? "night" : "nights"}</dd></div><div><dt className="text-text-secondary">Guests</dt><dd className="mt-1 font-semibold">{booking.adultCount} {booking.adultCount === 1 ? "adult" : "adults"} · {booking.childCount} {booking.childCount === 1 ? "child" : "children"}</dd></div></dl>
              {hotel.status === "approved" && !hotel.isPaused ? <Link className="text-sm font-semibold text-primary underline" to={`/details/${hotelId}`}>View property</Link> : <p className="text-xs text-text-secondary">This property’s public listing is currently unavailable. Your reservation details remain here.</p>}
            </div>
          </section>
          {booking.roomTypeName && <p className="text-sm font-semibold text-primary">Room: {booking.roomTypeName}</p>}
          <section className="rounded-2xl border border-border bg-surface p-5 sm:p-6"><h2 className="font-display text-2xl">Guest contact</h2><p className="mt-4 font-medium">{booking.firstName} {booking.lastName}</p><p className="mt-1 break-all text-sm text-text-secondary">{booking.email}</p></section>
          {canCancel && <section className="space-y-3 rounded-2xl border border-border bg-surface p-5 sm:p-6"><h2 className="font-display text-2xl">Manage your stay</h2><p className="text-sm leading-relaxed text-text-secondary">Cancel before check-in day (UTC) to release your room and refund the mock payment.</p>{cancellation.error && <QueryError message={cancellation.error.message || "Could not cancel this booking."} />}{confirming ? <div className="space-y-3"><p className="text-sm font-semibold">Are you sure you want to cancel this reservation?</p><div className="flex flex-wrap gap-3"><button type="button" disabled={cancellation.isLoading} className={`${secondaryClass} text-error`} onClick={async () => { const result = await cancel({ hotelId, bookingId }); if (result.data) setConfirming(false); else void details.refetch(); }}>{cancellation.isLoading ? "Cancelling…" : "Confirm cancellation"}</button><button type="button" disabled={cancellation.isLoading} className={secondaryClass} onClick={() => { setConfirming(false); cancellation.reset(); }}>Keep reservation</button></div></div> : <button type="button" className={secondaryClass} onClick={() => setConfirming(true)}>Cancel booking</button>}</section>}
        </div>
        <aside className="space-y-5 rounded-2xl border border-border bg-surface p-5 sm:p-6 md:sticky md:top-6">
          <div><p className="font-label text-xs uppercase tracking-widest text-accent">Booking reference</p><p className="mt-3 break-all font-label text-sm">{reference}</p><button type="button" className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary hover:underline" onClick={async () => { try { await navigator.clipboard.writeText(reference); setCopyMessage("Reference copied."); } catch { setCopyMessage("Could not copy. Select the reference above to copy it."); } }}><Copy size={15} /> Copy reference</button><p role="status" className="text-xs text-text-secondary">{copyMessage}</p></div>
          <div className="border-t border-border pt-5"><h2 className="font-display text-2xl">Payment summary</h2>{booking.payment ? <><div className="mt-4 flex items-end justify-between gap-3"><span className="text-sm text-text-secondary">Stay total</span><strong className="font-display text-2xl">{formatPrice(booking.payment.amount / 100)}</strong></div><p className="mt-3 text-sm capitalize text-text-secondary">Mock payment · {booking.payment.status}</p><p className="mt-3 text-xs leading-relaxed text-text-secondary">This is a simulated payment. No real money was charged.</p></> : <p className="mt-3 text-sm text-text-secondary">No payment record is available for this reservation.</p>}</div>
        </aside>
      </div>
    </article>
  );
}
