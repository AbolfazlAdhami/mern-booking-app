import { useRef } from "react";
import { Link } from "react-router-dom";
import { useGetCurrentUserQuery, useUploadAvatarMutation } from "@/store/api";
import { useAppContext } from "@/contexts/AppContext";
import { HeaderStyle } from "@/constants/styles";
import SignOutButton from "./SignOutButton";

const Header = () => {
  const { isLoggedIn, showToast } = useAppContext();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { data: user } = useGetCurrentUserQuery(undefined, { skip: !isLoggedIn });
  const [uploadAvatar, { isLoading: isUploading }] = useUploadAvatarMutation();

  const initials = user
    ? `${user.firstName?.[0] ?? ""}${user.lastName?.[0] ?? ""}`.toUpperCase()
    : "";

  const onFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const result = await uploadAvatar(file);
    if (result.error) {
      showToast({ message: result.error.message ?? "Could not upload your avatar.", type: "ERROR" });
    }
  };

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
              <button
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center justify-center w-10 h-10 rounded-full bg-surface-secondary hover:bg-primary/15 overflow-hidden text-primary"
                title="Change avatar (JPEG/PNG, max 2 MB)"
                disabled={isUploading}
              >
                {user?.avatar ? (
                  <img src={user.avatar} alt="avatar" className="w-full h-full object-cover" />
                ) : (
                  <span className="font-bold text-sm">{initials || "?"}</span>
                )}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png"
                className="hidden"
                onChange={onFileChange}
              />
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
