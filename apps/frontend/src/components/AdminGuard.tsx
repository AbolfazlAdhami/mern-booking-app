import { Navigate } from "react-router-dom";
import { useGetCurrentUserQuery } from "@/store/api";

const AdminGuard = ({ children }: { children: React.ReactNode }) => {
  const { data: user, isLoading, isError } = useGetCurrentUserQuery();
  if (isLoading) return <div className="p-8">Loading...</div>;
  if (isError || user?.role !== "admin") return <Navigate to="/" replace />;
  return <>{children}</>;
};

export default AdminGuard;
