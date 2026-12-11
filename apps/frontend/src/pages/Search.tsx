import SaveHotelButton from "@/components/SaveHotelButton";
import { Link, useSearchParams } from "react-router-dom";
import SearchBar from "@/components/SearchBar";
import StarRatingFilter from "@/components/StarRatingFilter";
import QueryError from "@/components/QueryError";
import { useSearchHotelsQuery } from "@/store/api";
import { fieldClass, formatPrice, guestCount, secondaryClass, stayDates, stayQuery } from "@/utils/stays";

export default function Search() {
  const [params, setParams] = useSearchParams();
  const destination = params.get("destination")?.trim() || "";
  const page = guestCount(params.get("page"), 1, 1, 100000);
  const stars = params.getAll("stars").filter((star) => /^[1-5]$/.test(star));
  const price = params.get("maxPrice") || "";
  const sort = params.get("sortOption") || "";
  const datesForSearch = stayDates(params);
  const search = useSearchHotelsQuery({
    destination,
    ...datesForSearch,
    adultCount: String(guestCount(params.get("adultCount"), 1, 1)),
    childCount: String(guestCount(params.get("childCount"), 0, 0)),
    page: String(page),
    stars,
    maxPrice: price && Number.isFinite(Number(price)) && Number(price) >= 0 ? price : undefined,
    sortOption: sort,
  }, { pollingInterval: 15000, refetchOnMountOrArgChange: true });
  const result = search.currentData;
  const linkParams = new URLSearchParams(params);
  linkParams.set("checkIn", datesForSearch.checkIn);
  linkParams.set("checkOut", datesForSearch.checkOut);
  const dates = stayQuery(linkParams);
  const searchKey = [destination, dates].join("|");

  function updateParam(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (key !== "page") next.delete("page");
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next);
  }

  return (
    <div className="space-y-8">
      <SearchBar key={searchKey} params={params} compact />
      <div className="grid gap-8 md:grid-cols-[13rem_minmax(0,1fr)]">
        <aside aria-label="Search filters" className="space-y-5 self-start rounded-xl border border-border bg-surface p-5">
          <h2 className="font-display text-2xl">Filters</h2>
          <StarRatingFilter selectStars={stars} onChange={(event) => {
            const next = new URLSearchParams(params);
            next.delete("page");
            next.delete("stars");
            const { value, checked } = event.target;
            for (const star of checked ? [...stars, value] : stars.filter((star) => star !== value)) next.append("stars", star);
            setParams(next);
          }} />
          <form key={price} onSubmit={(event: React.SyntheticEvent<HTMLFormElement>) => {
            event.preventDefault();
            updateParam("maxPrice", String(new FormData(event.currentTarget).get("maxPrice") ?? ""));
          }} className="space-y-2">
            <label htmlFor="max-price" className="block text-sm font-medium">Max price per night</label>
            <input id="max-price" name="maxPrice" type="number" min="0" step="0.01" className={fieldClass} defaultValue={price} placeholder="USD" />
            <button type="submit" className={secondaryClass}>Apply price</button>
          </form>
        </aside>

        <section className="min-w-0 space-y-5" aria-labelledby="results-heading">
          <header className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 id="results-heading" className="font-display text-4xl tracking-tight sm:text-5xl">{destination ? `Stays in ${destination}` : "Explore stays"}</h1>
              {result && <p className="mt-2 text-sm text-text-secondary" aria-live="polite">{result.pagination.total} {result.pagination.total === 1 ? "property" : "properties"} with availability</p>}
            </div>
            <label className="space-y-1 text-sm font-medium">
              <span className="block">Sort by</span>
              <select className={fieldClass} value={sort} onChange={(event) => updateParam("sortOption", event.target.value)}>
                <option value="">Recently updated</option>
                <option value="pricePerNightAsc">Lowest price</option>
                <option value="pricePerNightDesc">Highest price</option>
                <option value="starRating">Star rating</option>
              </select>
            </label>
          </header>
          {search.isFetching && !result && <p role="status">Loading stays…</p>}
          {search.isError && <QueryError message={search.error?.message ?? "Could not load search results."} retry={search.refetch} />}
          {result?.data.length === 0 && !search.isFetching && (
            <p className="rounded-xl border border-border bg-surface p-6">
              {result.pagination.total ? "There are no stays on this page." : "No rooms match your dates and filters. Try different dates or adjust the filters."}
              {page > 1 && <button className="ml-2 font-semibold text-primary underline" onClick={() => updateParam("page", "")}>First page</button>}
            </p>
          )}
          {result?.data.map((hotel) => (
            <article key={hotel._id} className="grid overflow-hidden rounded-xl border border-border bg-surface sm:grid-cols-[minmax(0,15rem)_1fr]">
              <div className="relative"><Link to={{ pathname: `/details/${hotel._id}`, search: dates }} aria-label={`View ${hotel.name}`} className="block min-h-36 bg-surface-secondary">
                {hotel.imageUrls[0] && <img src={hotel.imageUrls[0]} alt="" loading="lazy" className="h-full max-h-56 w-full object-cover" />}
              </Link><div className="absolute right-3 top-3"><SaveHotelButton hotelId={hotel._id} name={hotel.name} compact /></div></div>
              <div className="flex flex-wrap items-end justify-between gap-4 p-5">
                <div>
                  <p className="text-sm text-text-secondary">{hotel.city}, {hotel.country} · {hotel.starRating} stars</p>
                  <h2 className="mt-1 font-display text-3xl">{hotel.name}</h2>
                  <p className="mt-2 text-sm text-text-secondary">{hotel.facilities.slice(0, 3).join(" · ")}</p>
                </div>
                <div className="space-y-2">
                  <p><strong>{formatPrice(hotel.pricePerNight)}</strong> <span className="text-sm text-text-secondary">/ night</span></p>
                  <Link to={{ pathname: `/details/${hotel._id}`, search: dates }} className={secondaryClass}>View stay</Link>
                </div>
              </div>
            </article>
          ))}
          {result && result.pagination.pages > 1 && (
            <nav aria-label="Results pages" className="flex items-center justify-between gap-3">
              <button type="button" className={secondaryClass} disabled={page <= 1} onClick={() => updateParam("page", String(page - 1))}>Previous</button>
              <span className="text-sm text-text-secondary">Page {page} of {result.pagination.pages}</span>
              <button type="button" className={secondaryClass} disabled={page >= result.pagination.pages} onClick={() => updateParam("page", String(page + 1))}>Next</button>
            </nav>
          )}
        </section>
      </div>
    </div>
  );
}
