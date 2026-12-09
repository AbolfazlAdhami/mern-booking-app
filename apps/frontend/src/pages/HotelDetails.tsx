import { Link, useParams, useSearchParams } from "react-router-dom";
import QueryError from "@/components/QueryError";
import { useGetHotelByIdQuery } from "@/store/api";
import { formatPrice, formatStayDate, primaryClass, stayDates, stayQuery } from "@/utils/stays";

export default function HotelDetails() {
  const { hotelId = "" } = useParams();
  const [params] = useSearchParams();
  const hotelQuery = useGetHotelByIdQuery(hotelId);
  const hotel = hotelQuery.currentData;

  if (hotelQuery.isLoading) return <p role="status">Loading hotel…</p>;
  if (hotelQuery.isError || !hotel) return <QueryError message={hotelQuery.error?.message ?? "Hotel not found."} retry={hotelQuery.refetch} />;

  const [cover, ...photos] = hotel.imageUrls;
  const dates = stayDates(params);
  return (
    <article className="mx-auto max-w-6xl space-y-8">
      <header>
        <p className="text-sm text-accent">{hotel.city}, {hotel.country} · {hotel.starRating} stars</p>
        <h1 className="mt-2 font-display text-5xl tracking-tight sm:text-6xl">{hotel.name}</h1>
        <p className="mt-2 text-text-secondary">{hotel.type}</p>
      </header>
      {cover && (
        <div className={`grid gap-3 ${photos.length ? "sm:grid-cols-[2fr_1fr]" : ""}`}>
          <img src={cover} alt={hotel.name} className="h-72 w-full rounded-xl object-cover sm:h-96" />
          {photos.length > 0 && (
            <div className={`grid h-36 gap-3 sm:h-96 ${photos.length > 1 ? "grid-cols-2 sm:grid-cols-1 sm:grid-rows-2" : ""}`}>
              {photos.slice(0, 2).map((photo, index) => <img key={photo} src={photo} alt={`${hotel.name}, view ${index + 2}`} className="h-full min-h-0 w-full rounded-xl object-cover" />)}
            </div>
          )}
        </div>
      )}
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
          {photos.length > 2 && (
            <details>
              <summary className="cursor-pointer font-semibold text-primary">More photos</summary>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {photos.slice(2).map((photo, index) => <img key={photo} src={photo} loading="lazy" alt={`${hotel.name}, view ${index + 4}`} className="aspect-video w-full rounded-xl object-cover" />)}
              </div>
            </details>
          )}
          {hotel.videoUrls?.map((video) => <video key={video} src={video} controls preload="metadata" className="w-full rounded-xl" />)}
        </div>
        <aside className="space-y-4 rounded-xl border border-border bg-surface p-6">
          <p><strong className="font-display text-3xl">{formatPrice(hotel.pricePerNight)}</strong> <span className="text-text-secondary">/ night</span></p>
          <p className="text-sm text-text-secondary">Up to {hotel.adultCount} adults and {hotel.childCount} children</p>
          {params.has("checkIn") && <p className="border-t border-border pt-3 text-sm">{formatStayDate(dates.checkIn)} – {formatStayDate(dates.checkOut)}</p>}
          <Link className={`${primaryClass} w-full`} to={{ pathname: `/details/${hotel._id}/booking`, search: stayQuery(params) }}>Request a booking</Link>
        </aside>
      </div>
    </article>
  );
}
