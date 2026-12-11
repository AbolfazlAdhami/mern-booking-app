import { Link, useLocation, useSearchParams } from "react-router-dom";
import { ArrowUpRight, CalendarDays, MapPin } from "lucide-react";
import { bookingReference, isPastBooking } from "@mern-booking/shared/bookings";
import QueryError from "@/components/QueryError";
import StayStatus from "@/components/StayStatus";
import { useGetMyBookingsQuery } from "@/store/api";
import { fieldClass, formatPrice, formatStayDate, localDate, primaryClass, secondaryClass } from "@/utils/stays";

export default function MyBookings() {
  const bookings = useGetMyBookingsQuery(undefined, { refetchOnMountOrArgChange: true, pollingInterval: 15000 });
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const created = location.state?.createdBooking;
  const period = ["upcoming", "past", "all"].includes(params.get("period") || "") ? params.get("period")! : "upcoming";
  const status = params.get("status") || "all";
  const today = localDate();
  const all = bookings.currentData?.flatMap((hotel) => hotel.bookings.map((booking) => ({ hotel, booking }))) ?? [];
  const matchesPeriod = (checkOut: Date, value: string) => value === "all" || (value === "past" ? isPastBooking(checkOut, today) : !isPastBooking(checkOut, today));
  const filtered = all.filter(({ booking }) => matchesPeriod(booking.checkOut, period) && (status === "all" || booking.status === status)).sort((a, b) => {
    const dateOrder = new Date(a.booking.checkIn).getTime() - new Date(b.booking.checkIn).getTime();
    return (period === "past" ? -dateOrder : dateOrder) || a.booking._id.localeCompare(b.booking._id);
  });
  function filter(key: string, value: string) {
    const next = new URLSearchParams(params);
    next.set(key, value);
    setParams(next, { replace: true });
  }
  return (
    <section className="mx-auto max-w-6xl space-y-6 pb-10">
      <header className="flex flex-wrap items-end justify-between gap-5 border-b border-border pb-6">
        <div><p className="font-label text-xs uppercase tracking-widest text-accent">Your travel journal</p><h1 className="mt-2 font-display text-4xl sm:text-5xl">Stays, past and future.</h1><p className="mt-3 text-text-secondary">Your itineraries, booking updates, and little escapes—all in one place.</p></div>
        <Link className={secondaryClass} to="/search">Find your next stay <ArrowUpRight size={18} className="ml-2" /></Link>
      </header>
      {created && <div role="status" className="rounded-2xl border border-success/30 bg-success/5 p-5"><h2 className="font-display text-2xl">Your request is on its way.</h2><p className="mt-2 text-sm text-text-secondary">Your mock payment succeeded. The host will review your request before confirming your stay.</p><p className="mt-3 break-all font-label text-xs text-success">Reference · {bookingReference(created)}</p></div>}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-surface p-4">
        <div role="group" aria-label="Booking period" className="flex flex-wrap gap-2">
          {["upcoming", "past", "all"].map((value) => <button key={value} type="button" aria-pressed={period === value} onClick={() => filter("period", value)} className={`min-h-11 rounded-xl px-4 py-2 text-sm font-semibold capitalize ${period === value ? "bg-primary text-on-primary" : "text-text-secondary hover:bg-surface-secondary"}`}>{value === "all" ? "All stays" : value} <span className="ml-1 opacity-70">{all.filter(({ booking }) => matchesPeriod(booking.checkOut, value)).length}</span></button>)}
        </div>
        <label className="flex items-center gap-3 text-sm font-medium">Status<select aria-label="Booking status" value={status} onChange={(event) => filter("status", event.target.value)} className={fieldClass}>{["all", "pending", "approved", "rejected", "cancelled", "expired"].map((value) => <option key={value} value={value}>{value === "all" ? "All statuses" : value[0].toUpperCase() + value.slice(1)}</option>)}</select></label>
      </div>
      <p className="text-xs text-text-secondary">Upcoming includes stays in progress. Stays move to Past on their checkout date. Cancelled and rejected requests keep their original travel dates.</p>
      {bookings.isLoading && <p role="status">Loading your bookings…</p>}
      {bookings.isError && <QueryError message={bookings.error?.message ?? "Could not load your bookings."} retry={bookings.refetch} />}
      {bookings.isSuccess && !filtered.length && <div className="space-y-4 rounded-2xl border border-dashed border-border-strong bg-surface p-10 text-center"><CalendarDays size={28} className="mx-auto text-accent" /><h2 className="font-display text-3xl">{!all.length ? "Your next chapter starts here." : "No stays in this view."}</h2><p className="text-sm text-text-secondary">{!all.length ? "Choose a destination and make your first booking." : "Try another period or status to find your booking."}</p><Link className={primaryClass} to="/search">Explore stays</Link></div>}
      <div className="space-y-5">
        {filtered.map(({ hotel, booking }) => <article key={booking._id} className={`overflow-hidden rounded-2xl border bg-surface shadow-sm ${created === booking._id ? "border-success/50" : "border-border"}`}>
          <div className="grid sm:grid-cols-[12rem_minmax(0,1fr)] lg:grid-cols-[15rem_minmax(0,1fr)]">
            <div className="min-h-36 bg-surface-secondary">{hotel.imageUrls[0] ? <img src={hotel.imageUrls[0]} alt={hotel.name} loading="lazy" className="h-44 w-full object-cover sm:h-full" /> : <div className="grid h-full place-items-center p-8 font-display text-xl text-text-secondary">Your stay</div>}</div>
            <div className="space-y-4 p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="flex items-center gap-1 text-xs text-text-secondary"><MapPin size={13} />{hotel.city}, {hotel.country}</p><h2 className="mt-1 font-display text-3xl"><Link className="hover:text-primary" to={`/my-bookings/${hotel._id}/${booking._id}`} state={{ from: location.pathname + location.search }}>{hotel.name}</Link></h2></div><StayStatus status={booking.status} /></div>
              <div className="flex flex-wrap gap-x-8 gap-y-3 text-sm"><div><p className="text-xs text-text-secondary">Your dates</p><p className="mt-1 font-medium">{formatStayDate(booking.checkIn)} – {formatStayDate(booking.checkOut)}</p></div><div><p className="text-xs text-text-secondary">Guests</p><p className="mt-1 font-medium">{booking.totalCount} {booking.totalCount === 1 ? "guest" : "guests"}</p></div>{booking.payment && <div><p className="text-xs text-text-secondary">Mock payment · {booking.payment.status}</p><p className="mt-1 font-semibold">{formatPrice(booking.payment.amount / 100)}</p></div>}</div>
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4"><p className="break-all font-label text-[0.65rem] text-text-secondary">{bookingReference(booking._id)}</p><Link className={`${primaryClass} min-h-11 items-center gap-2 text-sm`} to={`/my-bookings/${hotel._id}/${booking._id}`} state={{ from: location.pathname + location.search }}>View booking <ArrowUpRight size={16} /></Link></div>
            </div>
          </div>
        </article>)}
      </div>
    </section>
  );
}
