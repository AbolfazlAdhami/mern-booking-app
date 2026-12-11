import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Heart, MapPin, Search } from "lucide-react";
import QueryError from "@/components/QueryError";
import SaveHotelButton from "@/components/SaveHotelButton";
import { useGetFavoritesQuery } from "@/store/api";
import { fieldClass, formatPrice, primaryClass, secondaryClass } from "@/utils/stays";

export default function Favorites() {
  const favorites = useGetFavoritesQuery(undefined, { refetchOnMountOrArgChange: true, pollingInterval: 30000 });
  const [search, setSearch] = useState("");
  const data = favorites.currentData;
  const query = search.trim().toLowerCase();
  const hotels = data?.hotels.filter((hotel) => `${hotel.name} ${hotel.city} ${hotel.country}`.toLowerCase().includes(query)) ?? [];
  return <section className="mx-auto max-w-6xl space-y-7 pb-10">
    <header className="flex flex-wrap items-end justify-between gap-5 border-b border-border pb-6"><div><p className="font-label text-xs uppercase tracking-widest text-accent">Places to come back to</p><h1 className="mt-2 font-display text-4xl sm:text-5xl">Your favorite stays.</h1><p className="mt-3 max-w-xl text-text-secondary">A shortlist for your next escape. Save places as you explore and come back when you’re ready.</p></div><Link className={`${secondaryClass} items-center gap-2`} to="/search">Explore more stays <ArrowUpRight size={17} /></Link></header>
    {data && data.savedHotelIds.length > 0 && <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-surface p-4 sm:p-5"><p aria-live="polite" className="text-sm font-semibold">{data.savedHotelIds.length} {data.savedHotelIds.length === 1 ? "saved stay" : "saved stays"}<span className="ml-2 font-normal text-text-secondary">· Your own collection</span></p><label className="relative w-full sm:max-w-xs"><span className="sr-only">Find a saved hotel</span><Search size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" /><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name or destination" className={`${fieldClass} min-h-11 pl-10`} /></label></div>}
    {favorites.isLoading && <p role="status">Loading your favorite stays…</p>}
    {favorites.isError && <QueryError message={favorites.error?.message || "Could not load your favorites."} retry={favorites.refetch} />}
    {favorites.isSuccess && data?.savedHotelIds.length === 0 && <div className="space-y-5 rounded-2xl border border-dashed border-border-strong bg-surface px-6 py-16 text-center"><span className="mx-auto grid size-16 place-items-center rounded-full bg-primary/10 text-primary"><Heart size={29} /></span><h2 className="font-display text-3xl">Start with a place you love.</h2><p className="mx-auto max-w-md text-sm leading-6 text-text-secondary">Tap the heart on a hotel to keep it here. Your saved stays follow your account across devices.</p><Link className={`${primaryClass} min-h-12 items-center px-6`} to="/search">Find a favorite</Link></div>}
    {data && query && !hotels.length && <div className="space-y-3 rounded-xl border border-border bg-surface p-8 text-center"><h2 className="font-display text-2xl">No saved stays match “{search}”.</h2><button type="button" className={secondaryClass} onClick={() => setSearch("")}>Clear search</button></div>}
    <div className="grid gap-6 md:grid-cols-2">
      {hotels.map((hotel) => <article key={hotel._id} className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
        <div className="relative"><Link to={`/details/${hotel._id}`} aria-label={`View ${hotel.name}`} className="block bg-surface-secondary">{hotel.imageUrls[0] ? <img src={hotel.imageUrls[0]} alt="" loading="lazy" className="aspect-[16/9] w-full object-cover" /> : <div className="grid aspect-[16/9] place-items-center font-display text-2xl text-text-secondary">Your next stay</div>}</Link><span className="absolute left-4 top-4 rounded-full bg-ink/80 px-3 py-1 text-xs font-semibold text-ivory">{hotel.starRating} stars · {hotel.type}</span><div className="absolute right-4 top-3"><SaveHotelButton hotelId={hotel._id} name={hotel.name} compact /></div></div>
        <div className="space-y-4 p-5 sm:p-6"><div><p className="flex items-center gap-1 text-xs text-text-secondary"><MapPin size={14} />{hotel.city}, {hotel.country}</p><h2 className="mt-2 font-display text-3xl"><Link className="hover:text-primary" to={`/details/${hotel._id}`}>{hotel.name}</Link></h2></div><p className="min-h-5 text-sm text-text-secondary">{hotel.facilities.slice(0, 3).join(" · ")}</p><div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4"><p><strong className="font-display text-2xl">{formatPrice(hotel.pricePerNight)}</strong><span className="ml-1 text-xs text-text-secondary">/ night</span></p><Link className={`${primaryClass} min-h-11 items-center gap-2 text-sm`} to={`/details/${hotel._id}`}>View stay <ArrowUpRight size={16} /></Link></div></div>
      </article>)}
    </div>
    {!query && data && data.unavailableHotelIds.length > 0 && <section className="space-y-4"><h2 className="font-display text-2xl">Currently unavailable</h2><p className="text-sm text-text-secondary">These saved listings are not currently public. Keep them for later, or remove them from your collection.</p><div className="grid gap-4 md:grid-cols-2">{data.unavailableHotelIds.map((id, index) => <article key={id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-border-strong bg-surface p-5"><div><p className="font-semibold">Unavailable saved stay</p><p className="mt-1 text-xs text-text-secondary">No listing details are currently available.</p></div><SaveHotelButton hotelId={id} name={`unavailable stay ${index + 1}`} savedLabel="Remove" /></article>)}</div></section>}
    {data && data.savedHotelIds.length > 0 && <p className="text-xs text-text-secondary">Saving a hotel does not reserve a room. Check your dates and availability when you’re ready to book.</p>}
  </section>;
}
