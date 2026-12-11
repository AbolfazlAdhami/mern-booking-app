import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import QueryError from "@/components/QueryError";
import StayStatus from "@/components/StayStatus";
import { useDeleteMyBookingMutation, useGetMyBookingsQuery } from "@/store/api";
import { formatPrice, formatStayDate, primaryClass, secondaryClass } from "@/utils/stays";

export default function MyBookings() {
  const bookings = useGetMyBookingsQuery(undefined, { refetchOnMountOrArgChange: true, pollingInterval: 15000 });
  const [remove, deletion] = useDeleteMyBookingMutation();
  const [confirmation, setConfirmation] = useState<string>();
  const [removed, setRemoved] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const created = location.state?.createdBooking;

  async function removeBooking(hotelId: string, bookingId: string) {
    const result = await remove({ hotelId, bookingId });
    if (result.data) {
      setConfirmation(undefined);
      setRemoved(true);
      if (created) navigate("/my-bookings", { replace: true, state: null });
    }
  }

  return (
    <section className="mx-auto max-w-5xl space-y-6">
      <header>
        <p className="font-label text-xs uppercase tracking-widest text-accent">Your travel journal</p>
        <h1 className="mt-2 font-display text-5xl tracking-tight">My bookings</h1>
        <p className="mt-3 text-text-secondary">Track your requests, review payment status, and manage upcoming stays.</p>
      </header>
      {created && (
        <div role="status" className="flex items-start gap-4 rounded-2xl border border-success/30 bg-success/5 p-6">
          <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-success text-canvas">
            ✓
          </span>
          <div>
            <h2 className="font-display text-2xl">Your request is on its way.</h2>
            <p className="mt-2 text-sm leading-relaxed text-text-secondary">Your mock payment succeeded. The host will review your request; your stay is confirmed once it is approved.</p>
          </div>
        </div>
      )}
      {removed && (
        <p role="status" className="rounded-lg bg-success/10 p-4 text-success">
          Booking cancelled.
        </p>
      )}
      {bookings.isLoading && <p role="status">Loading your bookings…</p>}
      {bookings.isError && <QueryError message={bookings.error?.message ?? "Could not load your bookings."} retry={bookings.refetch} />}
      {bookings.currentData?.length === 0 && (
        <div className="space-y-4 rounded-xl border border-border bg-surface p-6">
          <p>You have no bookings yet.</p>
          <Link className={primaryClass} to="/search">
            Explore stays
          </Link>
        </div>
      )}
      {bookings.currentData?.flatMap((hotel) =>
        hotel.bookings.map((booking) => (
          <article key={booking._id} className={`flex flex-wrap items-start justify-between gap-5 rounded-2xl border bg-surface p-5 sm:p-6 ${created === booking._id ? "border-success/50 shadow-sm" : "border-border"}`}>
            <div className="space-y-2">
              <h2 className="font-display text-3xl">
                <Link className="hover:text-primary" to={`/details/${hotel._id}`}>
                  {hotel.name}
                </Link>
              </h2>
              <p className="text-sm text-text-secondary">
                {hotel.city}, {hotel.country}
              </p>
              <p>
                {formatStayDate(booking.checkIn)} – {formatStayDate(booking.checkOut)}
              </p>
              <p className="text-sm text-text-secondary">
                {booking.adultCount} adults · {booking.childCount} children
              </p>
              {booking.payment && (
                <p className="text-sm text-text-secondary">
                  Mock payment: {formatPrice(booking.payment.amount / 100)} · {booking.payment.status}
                </p>
              )}
              {booking.status === "rejected" && booking.rejectionReason && <p className="text-sm text-error">{booking.rejectionReason}</p>}
            </div>
            <div className="space-y-3">
              <StayStatus status={booking.status} />
              {confirmation === booking._id ? (
                <div className="space-y-2">
                  <p className="font-semibold">Cancel this booking?</p>
                  <p className="max-w-xs text-sm text-text-secondary">This releases your room. Any paid mock payment will be refunded.</p>
                  {deletion.error && <QueryError message={deletion.error.message ?? "Could not cancel this booking."} />}
                  <div className="flex flex-wrap gap-2">
                    <button type="button" className={primaryClass} disabled={deletion.isLoading} onClick={() => removeBooking(hotel._id, booking._id)}>
                      Confirm cancellation
                    </button>
                    <button type="button" className={secondaryClass} disabled={deletion.isLoading} onClick={() => setConfirmation(undefined)}>
                      Keep booking
                    </button>
                  </div>
                </div>
              ) : (
                (booking.status === "pending" || booking.status === "approved") && (
                  <button
                    type="button"
                    className={`block mx-2 ${secondaryClass}`}
                    disabled={deletion.isLoading}
                    onClick={() => {
                      deletion.reset();
                      setConfirmation(booking._id);
                      setRemoved(false);
                    }}
                  >
                    Cancel booking
                  </button>
                )
              )}
            </div>
          </article>
        )),
      )}
    </section>
  );
}
