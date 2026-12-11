import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { hotelRoomTypes } from "@mern-booking/shared/rooms";
import HotelGallery from "@/components/HotelGallery";
import QueryError from "@/components/QueryError";
import StayStatus from "@/components/StayStatus";
import { useGetAdminHotelDetailsQuery, useModerateHotelMutation } from "@/store/api";
import { fieldClass, formatPrice, primaryClass, secondaryClass } from "@/utils/stays";
export default function AdminHotelReview() {
  const { hotelId = "" } = useParams();
  const details = useGetAdminHotelDetailsQuery(hotelId, { refetchOnMountOrArgChange: true });
  const [review, result] = useModerateHotelMutation();
  const [reason, setReason] = useState("");
  const [notice, setNotice] = useState("");
  if (details.isLoading) return <p role="status">Loading property review…</p>;
  if (!details.currentData) return <QueryError message={details.error?.message || "Hotel not found."} retry={details.refetch} />;
  const { hotel, owner } = details.currentData;
  async function decide(action: "approve" | "reject") {
    const response = await review({ hotelId, action, expectedStatus: hotel.status, ...(action === "reject" && { reason: reason.trim() }) });
    if (response.data) { setNotice(action === "approve" ? "Listing approved. It can accept requests when not paused." : "Listing rejected. Your feedback is available to the host."); setReason(""); }
    else void details.refetch();
  }
  return <article className="mx-auto max-w-6xl space-y-6 pb-10"><Link to="/admin" className="text-sm font-semibold text-primary underline">Back to property reviews</Link><header className="flex flex-wrap items-end justify-between gap-4"><div><p className="font-label text-xs uppercase tracking-widest text-accent">Property assessment</p><h1 className="mt-2 font-display text-4xl sm:text-5xl">{hotel.name}</h1><p className="mt-3 text-text-secondary">{hotel.city}, {hotel.country} · {hotel.starRating} stars · {hotel.type}</p></div><StayStatus status={hotel.status} /></header>
    {notice && <p role="status" className="rounded-xl bg-success/10 p-4 text-success">{notice}</p>}
    <HotelGallery key={hotel._id + hotel.imageUrls.join()} photos={hotel.imageUrls} name={hotel.name} />
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]"><div className="space-y-6"><section className="space-y-4 rounded-2xl border border-border bg-surface p-6"><h2 className="font-display text-2xl">Listing details</h2><p className="whitespace-pre-line leading-7 text-text-secondary">{hotel.description}</p><div className="flex flex-wrap gap-2">{hotel.facilities.map((facility) => <span className="rounded-full bg-surface-secondary px-3 py-1 text-sm" key={facility}>{facility}</span>)}</div></section><section className="space-y-4 rounded-2xl border border-border bg-surface p-6"><h2 className="font-display text-2xl">Room inventory</h2>{hotelRoomTypes(hotel).map((room) => <div key={room.id} className="flex flex-wrap justify-between gap-3 border-t border-border pt-3"><div><h3 className="font-semibold">{room.name}</h3><p className="text-sm text-text-secondary">{room.roomCount} rooms · Up to {room.adultCount} adults, {room.childCount} children</p></div><p>{formatPrice(room.pricePerNight)} / night</p></div>)}<p className="text-sm text-text-secondary">{hotel.isPaused ? "Paused by host" : "Not paused"} · {hotel.blockedDates?.length ?? 0} blocked ranges</p></section>{hotel.videoUrls.map((video) => <video key={video} src={video} controls preload="metadata" className="w-full rounded-xl" />)}</div>
      <aside className="space-y-5 rounded-2xl border border-border bg-surface p-6 lg:sticky lg:top-6"><div><p className="font-label text-xs uppercase tracking-widest text-accent">Listing owner</p><h2 className="mt-3 font-display text-2xl">{owner ? `${owner.firstName} ${owner.lastName}` : "Owner unavailable"}</h2><p className="mt-1 break-all text-sm text-text-secondary">{owner?.email}</p></div><p className="text-xs text-text-secondary">Updated {new Date(hotel.lastUpdated).toLocaleString()}</p>{hotel.rejectionReason && <p className="rounded-lg bg-error/5 p-3 text-sm text-error">Previous feedback: {hotel.rejectionReason}</p>}{result.error && <QueryError message={result.error.message || "Could not save your decision."} />}<div className="border-t border-border pt-5"><button type="button" className={`${primaryClass} min-h-12 w-full`} disabled={result.isLoading || details.isFetching || hotel.status === "approved"} onClick={() => decide("approve")}>{result.isLoading ? "Saving…" : "Approve listing"}</button></div><form className="space-y-3" onSubmit={(event) => { event.preventDefault(); void decide("reject"); }}><label className="block text-sm font-semibold">Feedback for the host<textarea required minLength={1} maxLength={500} rows={4} value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Describe what needs to change before approval" className={`${fieldClass} mt-2`} /></label><p className="text-xs text-text-secondary">Rejection hides the listing. Existing reservations are preserved.</p><button disabled={result.isLoading || details.isFetching || !reason.trim()} className={`${secondaryClass} min-h-12 w-full text-error`}>Reject with feedback</button></form></aside>
    </div>
  </article>;
}
