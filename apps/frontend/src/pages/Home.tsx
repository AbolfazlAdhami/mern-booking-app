import { useGetHotelsQuery } from "@/store/api";
import { LastDestinationCard } from "@/components/LastDestinationCard";

const Home = () => {
  const { data: hotels, isLoading, isError, refetch } = useGetHotelsQuery();
  const topRowHotels = hotels?.data?.slice(0, 2) || [];
  const bottomRowHotels = hotels?.data?.slice(2) || [];

  return (
    <div className="space-y-3">
      <h2 className="font-display text-3xl tracking-tight sm:text-4xl">Latest Destinations</h2>
      <p className="text-text-secondary">Most recent destinations added by our hosts</p>
      {isLoading && <p role="status">Loading destinations…</p>}
      {isError && (
        <p role="status" className="text-error">
          Could not load destinations.{" "}
          <button type="button" className="font-semibold underline" onClick={refetch}>Try again</button>
        </p>
      )}
      {!isLoading && !isError && hotels?.data.length === 0 && <p>No destinations yet.</p>}
      <div className="grid gap-4">
        <div className="grid md:grid-cols-2 grid-cols-1 gap-4">
          {topRowHotels.map((hotel) => (
            <LastDestinationCard key={hotel._id} hotel={hotel} />
          ))}
        </div>
        <div className="grid md:grid-cols-2 grid-cols-1 gap-4">
          {bottomRowHotels.map((hotel) => (
            <LastDestinationCard key={hotel._id} hotel={hotel} />
          ))}
        </div>
      </div>
    </div>
  );
};

export default Home;
