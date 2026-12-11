import { Heart, Loader2, RotateCcw } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useAppContext } from "@/contexts/AppContext";
import { useGetFavoritesQuery, useSetFavoriteMutation, useValidateTokenQuery } from "@/store/api";

type Props = { hotelId: string; name: string; compact?: boolean; savedLabel?: string };
export default function SaveHotelButton({ hotelId, name, compact = false, savedLabel = "Saved" }: Props) {
  const session = useValidateTokenQuery();
  const signedIn = session.isSuccess && !session.isError;
  const favorites = useGetFavoritesQuery(undefined, { skip: !signedIn });
  const [toggle, mutation] = useSetFavoriteMutation();
  const { showToast } = useAppContext();
  const location = useLocation();
  const saved = favorites.currentData?.savedHotelIds.includes(hotelId) ?? false;
  const style = `inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full border border-border bg-surface/95 font-semibold shadow-sm transition-colors hover:bg-surface-secondary disabled:cursor-wait disabled:opacity-60 ${compact ? "size-11" : "px-4 py-2 text-sm"} ${saved ? "text-primary" : "text-text-primary"}`;
  if (!signedIn && !session.isLoading) return <Link to="/sign-in" state={{ from: location }} aria-label={`Sign in to save ${name}`} title="Sign in to save this hotel" className={style}><Heart size={19} aria-hidden="true" />{!compact && "Sign in to save"}</Link>;
  if (favorites.isError) return <button type="button" className={style} aria-label="Retry loading saved hotels" title="Could not load favorites. Try again." onClick={() => favorites.refetch()}><RotateCcw size={18} />{!compact && "Retry favorites"}</button>;
  return <button type="button" className={style} disabled={session.isLoading || !favorites.currentData || favorites.isFetching || mutation.isLoading} aria-pressed={saved} aria-label={`${saved ? "Unsave" : "Save"} ${name}`} title={saved ? "Remove from favorites" : "Save to favorites"} onClick={async () => {
    const response = await toggle({ hotelId, saved: !saved });
    if (response.error) showToast({ message: response.error.message || "Could not update your favorites. Please try again.", type: "ERROR" });
    else showToast({ message: saved ? `${name} removed from favorites.` : `${name} saved to favorites.`, type: "SUCCESS" });
  }}>
    {mutation.isLoading || session.isLoading || !favorites.currentData ? <Loader2 size={19} className="animate-spin" aria-hidden="true" /> : <Heart size={19} fill={saved ? "currentColor" : "none"} aria-hidden="true" />}
    {!compact && (saved ? savedLabel : "Save hotel")}
  </button>;
}
