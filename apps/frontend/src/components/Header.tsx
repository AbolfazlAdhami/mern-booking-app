import { Link } from "react-router-dom";
import { useGetCurrentUserQuery } from "@/store/api";
import { useAppContext } from "@/contexts/AppContext";
import { HeaderStyle } from "@/constants/styles";
import SignOutButton from "./SignOutButton";

const Header = () => {
  const { isLoggedIn } = useAppContext();
  const { data: user } = useGetCurrentUserQuery(undefined, { skip: !isLoggedIn });
  const initials = user ? `${user.firstName?.[0] ?? ""}${user.lastName?.[0] ?? ""}`.toUpperCase() : "";

  return (
    <header className="border-b border-border bg-surface py-4">
      <div className="container mx-auto flex flex-wrap items-center justify-between gap-4 px-4 sm:px-6">
        <Link to="/" className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
          MernBooking.com
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          {isLoggedIn ? (
            <>
              <Link className={HeaderStyle.navLink} to="/my-bookings">
                My Bookings
              </Link>
              <Link className={HeaderStyle.navLink} to="/my-hotels">
                My Hotels
              </Link>
              <Link className={HeaderStyle.navLink} to="/favorites">Favorites</Link>
              <Link className={HeaderStyle.navLink} to="/host-bookings">Reservations</Link>
              <Link to="/account" aria-label="Account settings" className="inline-flex items-center gap-2 rounded-full bg-surface-secondary py-1 pl-1 pr-3 text-sm font-semibold text-primary hover:bg-primary/15">
                <span className="grid size-8 place-items-center overflow-hidden rounded-full">{user?.avatar ? <img src={user.avatar} alt="" className="size-full object-cover" /> : initials || "?"}</span>
                Account
              </Link>
              {user?.role === "admin" && <Link className={HeaderStyle.navLink} to="/admin">Admin</Link>}
              <SignOutButton />
            </>
          ) : (
            <Link to="/sign-in" className={HeaderStyle.signInButton}>
              Sign In
            </Link>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
