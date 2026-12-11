import SaveHotelButton from "./SaveHotelButton";
import { Link } from "react-router-dom";
import { type PublicHotel } from "@/types";

type Props = {
  hotel: PublicHotel;
};

export const LastDestinationCard = ({ hotel }: Props) => {
  return (
    <article className="group relative overflow-hidden rounded-xl border border-border bg-moss"><Link to={`/details/${hotel._id}`} className="block">
      <div className="h-64 sm:h-72">
        {hotel.imageUrls[0] && <img src={hotel.imageUrls[0]} className="h-full w-full object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-105" alt="" />}
      </div>
      <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-ink via-ink/80 to-transparent px-5 pt-12 pb-5 text-ivory">
        <span className="block font-display text-2xl leading-tight sm:text-3xl">{hotel.name}</span>
        <span className="mt-1 block text-sm text-ivory/90">
          {hotel.city}, {hotel.country}
        </span>
      </div>
    </Link><div className="absolute right-4 top-4"><SaveHotelButton hotelId={hotel._id} name={hotel.name} compact /></div></article>
  );
};
