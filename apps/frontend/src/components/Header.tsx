import { useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "react-query";
import { Link } from "react-router-dom";
import * as apiClient from "@/utils/api-client";
import { useAppContext } from "@/contexts/AppContext";
import SignOutButton from "./SignOutButton";
import { HeaderStyle } from "@/constants/styles";

const Header = () => {
  const { isLoggedIn } = useAppContext();
  const qc = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: user } = useQuery("currentUser", apiClient.fetchCurrentUser, {
    enabled: isLoggedIn,
    retry: false,
  });

  const uploadMutation = useMutation(apiClient.uploadAvatar, {
    onSuccess: () => qc.invalidateQueries("currentUser"),
  });

  const initials = user
    ? `${user.firstName?.[0] ?? ""}${user.lastName?.[0] ?? ""}`.toUpperCase()
    : "";

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) uploadMutation.mutate(file);
    e.target.value = "";
  };

  return (
    <div className="bg-orange-400 text-white py-6">
      <div className="container mx-auto flex justify-between items-center">
        <h1 className="text-3xl text-white font-bold tracking-tight  ">
          <Link to="/">MernBooking.com</Link>
        </h1>
        <div className="flex space-x-2 items-center">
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
                className="flex items-center justify-center w-10 h-10 rounded-full bg-white/20 hover:bg-white/30 overflow-hidden"
                title="Change avatar (JPEG/PNG, max 2 MB)"
                disabled={uploadMutation.isLoading}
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
            <Link to="/sign-in" className={HeaderStyle.singInButton}>
              Sign In
            </Link>
          )}
        </div>
      </div>
    </div>
  );
};

export default Header;
