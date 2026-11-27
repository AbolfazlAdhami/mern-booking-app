import { Navigate } from "react-router-dom";
import { useQuery } from "react-query";
import * as apiClient from "@/utils/api-client";

const AdminGuard = ({ children }: { children: React.ReactNode }) => {
  const { data: user, isLoading, isError } = useQuery("currentUser", apiClient.fetchCurrentUser, { retry: false });
  if (isLoading) return <div className="p-8">Loading...</div>;
  if (isError || user?.role !== "admin") return <Navigate to="/" replace />;
  return <>{children}</>;
};

export default AdminGuard;
