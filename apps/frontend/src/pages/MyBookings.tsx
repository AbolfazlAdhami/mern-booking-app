import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import QueryError from "@/components/QueryError";
import StayStatus from "@/components/StayStatus";
import { useDeleteMyBookingMutation, useGetMyBookingsQuery } from "@/store/api";
import { formatPrice, formatStayDate, primaryClass, secondaryClass } from "@/utils/stays";

export default function MyBookings() {
  const bookings = useGetMyBookingsQuery(undefined, { refetchOnMountOrArgChange: true });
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
      <h1 className="font-display text-5xl tracking-tight">My Bookings</h1>
      {created && <p role="status" className="rounded-lg bg-success/10 p-4 text-success">Booking request sent. You can track its status here.</p>}
      {removed && <p role="status" className="rounded-lg bg-success/10 p-4 text-success">Booking cancelled.</p>}
      {bookings.isLoading && <p role="status">Loading your bookings…</p>}
      {bookings.isError && <QueryError message={bookings.error?.message ?? "Could not load your bookings."} retry={bookings.refetch} />}
      {bookings.currentData?.length === 0 && (
        <div className="space-y-4 rounded-xl border border-border bg-surface p-6">
          <p>You have no bookings yet.</p>
          <Link className={primaryClass} to="/search">Explore stays</Link>
        </div>
      )}
      {bookings.currentData?.flatMap((hotel) => hotel.bookings.map((booking) => (
        <article key={booking._id} className="flex flex-wrap items-start justify-between gap-5 rounded-xl border border-border bg-surface p-5">
          <div className="space-y-2">
            <h2 className="font-display text-3xl">{hotel.name}</h2>
            <p className="text-sm text-text-secondary">{hotel.city}, {hotel.country}</p>
            <p>{formatStayDate(booking.checkIn)} – {formatStayDate(booking.checkOut)}</p>
            <p className="text-sm text-text-secondary">{booking.adultCount} adults · {booking.childCount} children</p>
            {booking.payment && <p className="text-sm text-text-secondary">Mock payment: {formatPrice(booking.payment.amount / 100)} · {booking.payment.status}</p>}
            {booking.status === "rejected" && booking.rejectionReason && <p className="text-sm text-error">{booking.rejectionReason}</p>}
          </div>
          <div className="space-y-3">
            <StayStatus status={booking.status} />
            {confirmation === booking._id ? (
              <div className="space-y-2">
                <p>Cancel this booking?</p>
                {deletion.error && <QueryError message={deletion.error.message ?? "Could not cancel this booking."} />}
                <div className="flex flex-wrap gap-2">
                  <button type="button" className={primaryClass} disabled={deletion.isLoading} onClick={() => removeBooking(hotel._id, booking._id)}>Confirm cancellation</button>
                  <button type="button" className={secondaryClass} disabled={deletion.isLoading} onClick={() => setConfirmation(undefined)}>Keep booking</button>
                </div>
              </div>
            ) : (booking.status === "pending" || booking.status === "approved") && (
              <button type="button" className={`block ${secondaryClass}`} disabled={deletion.isLoading} onClick={() => {
                deletion.reset();
                setConfirmation(booking._id);
                setRemoved(false);
              }}>Cancel booking</button>
            )}
          </div>
        </article>
      )))}
    </section>
  );
}
