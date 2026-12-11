import { hotelRoomTypes } from "@mern-booking/shared/rooms";
import SaveHotelButton from "@/components/SaveHotelButton";
import { Link, useParams, useSearchParams } from "react-router-dom";
import HotelGallery from "@/components/HotelGallery";
import QueryError from "@/components/QueryError";
import { useGetHotelAvailabilityQuery, useGetHotelByIdQuery } from "@/store/api";
import { formatPrice, formatStayDate, primaryClass, stayDates, stayQuery } from "@/utils/stays";

export default function HotelDetails() {
  const { hotelId = "" } = useParams();
  const [params, setParams] = useSearchParams();
  const hotelQuery = useGetHotelByIdQuery(hotelId);
  const hotel = hotelQuery.currentData;
  const dates = stayDates(params);
  const availability = useGetHotelAvailabilityQuery({ hotelId, ...dates }, { pollingInterval: 15000 });
  const nights = (Date.parse(dates.checkOut) - Date.parse(dates.checkIn)) / 86400000;
  const roomTypes = hotel ? hotelRoomTypes(hotel) : [];
  const selectedRoom = roomTypes.find((room) => room.id === params.get("roomTypeId")) ?? roomTypes[0];
  const rooms = availability.currentData?.roomTypes?.find((room) => room.id === selectedRoom?.id)?.roomsAvailable ?? availability.currentData?.roomsAvailable;
  const bookingParams = new URLSearchParams(params);
  if (selectedRoom) bookingParams.set("roomTypeId", selectedRoom.id);

  if (hotelQuery.isLoading) return <p role="status">Loading hotel…</p>;
  if (hotelQuery.isError || !hotel) return <QueryError message={hotelQuery.error?.message ?? "Hotel not found."} retry={hotelQuery.refetch} />;

  return (
    <article className="mx-auto max-w-6xl space-y-8">
      <header>
        <p className="text-sm text-accent">{hotel.city}, {hotel.country} · {hotel.starRating} stars</p>
        <h1 className="mt-2 font-display text-5xl tracking-tight sm:text-6xl">{hotel.name}</h1>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-4"><p className="text-text-secondary">{hotel.type}</p><SaveHotelButton hotelId={hotel._id} name={hotel.name} /></div>
      </header>
      <HotelGallery key={hotel._id + hotel.imageUrls.join()} photos={hotel.imageUrls} name={hotel.name} />
      <div className="grid items-start gap-8 md:grid-cols-[1fr_20rem]">
        <div className="space-y-7">
          <section>
            <h2 className="font-display text-3xl">About this stay</h2>
            <p className="mt-3 whitespace-pre-line leading-7 text-text-secondary">{hotel.description}</p>
          </section>
          {hotel.facilities.length > 0 && (
            <section>
              <h2 className="font-display text-3xl">Amenities</h2>
              <ul className="mt-3 flex flex-wrap gap-2">
                {hotel.facilities.map((facility) => <li key={facility} className="rounded-full bg-surface-secondary px-3 py-1 text-sm">{facility}</li>)}
              </ul>
            </section>
          )}
          {hotel.videoUrls?.map((video) => <video key={video} src={video} controls preload="metadata" className="w-full rounded-xl" />)}
        </div>
        <aside className="space-y-5 rounded-2xl border border-border bg-surface p-6 shadow-sm md:sticky md:top-6">
          <label className="block space-y-2 text-sm font-semibold">Choose your room<select value={selectedRoom.id} onChange={(event) => { const next = new URLSearchParams(params); next.set("roomTypeId", event.target.value); setParams(next, { replace: true }); }} className="block min-h-11 w-full rounded-lg border border-border-strong bg-canvas px-3">{roomTypes.map((room) => <option key={room.id} value={room.id}>{room.name} · {formatPrice(room.pricePerNight)}</option>)}</select></label>
          <p><strong className="font-display text-3xl">{formatPrice(selectedRoom.pricePerNight)}</strong> <span className="text-text-secondary">/ night</span></p>
          <p className="text-sm text-text-secondary">Up to {selectedRoom.adultCount} adults and {selectedRoom.childCount} children</p>
          <div className="rounded-xl border border-border bg-canvas p-4 text-sm"><p className="text-text-secondary">Your dates · {nights} {nights === 1 ? "night" : "nights"}</p><p className="mt-2 font-semibold">{formatStayDate(dates.checkIn)} – {formatStayDate(dates.checkOut)}</p></div>
          <p aria-live="polite" className={`text-sm font-semibold ${rooms === 0 ? "text-error" : "text-success"}`}>{availability.isError ? "Check availability at checkout" : rooms === undefined ? "Checking availability…" : rooms === 0 ? "Sold out for these dates" : `${rooms} ${rooms === 1 ? "room" : "rooms"} available`}</p>
          <div className="flex justify-between border-t border-border pt-4"><span className="text-text-secondary">Stay total</span><strong>{formatPrice(nights * selectedRoom.pricePerNight)}</strong></div>
          <Link className={`${primaryClass} w-full`} to={{ pathname: `/details/${hotel._id}/booking`, search: stayQuery(bookingParams) }}>{rooms === 0 ? "Choose other dates" : "Continue to booking"}</Link><p className="text-center text-xs leading-relaxed text-text-secondary">Review your dates and guest details next.<br />No charge at this step.</p>
        </aside>
      </div>
    </article>
  );
}
