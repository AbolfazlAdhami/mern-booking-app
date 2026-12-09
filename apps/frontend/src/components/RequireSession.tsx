import { Navigate, useLocation } from "react-router-dom";
import { useValidateTokenQuery } from "@/store/api";
import QueryError from "./QueryError";

export default function RequireSession({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const session = useValidateTokenQuery();

  if (session.isLoading || (session.isFetching && !session.data)) return <p role="status">Checking your session…</p>;
  if (session.error && "status" in session.error && [400, 401, 403].includes(Number(session.error.status))) {
    return <Navigate to="/sign-in" state={{ from: location }} replace />;
  }
  if (session.isError) return <QueryError message="Could not check your session." retry={session.refetch} />;
  return session.data ? children : null;
}
