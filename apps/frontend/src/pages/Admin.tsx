import { useState } from "react";
import {
  useGetAccessLogsQuery,
  useGetAdminBookingsQuery,
  useGetAdminHotelsQuery,
  useGetAdminUsersQuery,
  useGetAuditLogsQuery,
  useModerateBookingMutation,
  useModerateHotelMutation,
  useUpdateAdminUserRoleMutation,
} from "@/store/api";

const Admin = () => {
  const [tab, setTab] = useState<"hotels" | "bookings" | "users" | "logs">("hotels");

  const pendingHotels = useGetAdminHotelsQuery("pending", { skip: tab !== "hotels" });
  const pendingBookings = useGetAdminBookingsQuery("pending", { skip: tab !== "bookings" });
  const users = useGetAdminUsersQuery(undefined, { skip: tab !== "users" });
  const auditLogs = useGetAuditLogsQuery(undefined, { skip: tab !== "logs", refetchOnMountOrArgChange: true });
  const accessLogs = useGetAccessLogsQuery(undefined, { skip: tab !== "logs", refetchOnMountOrArgChange: true });

  const [moderateHotel, hotelMutation] = useModerateHotelMutation();
  const [moderateBooking, bookingMutation] = useModerateBookingMutation();
  const [setRole, roleMutation] = useUpdateAdminUserRoleMutation();

  const tabs = ["hotels", "bookings", "users", "logs"] as const;

  return (
    <div className="container mx-auto space-y-6 px-4 py-8">
      <h1 className="font-display text-4xl tracking-tight">Admin Panel</h1>
      <div className="flex gap-2 border-b border-border">
        {tabs.map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`px-4 py-2 ${tab === t ? "border-b-2 border-primary font-semibold text-primary" : "text-text-secondary"}`}>
            {t}
          </button>
        ))}
      </div>

      {tab === "hotels" && (
        <div className="space-y-3">
          <h2 className="text-xl font-semibold">Pending hotels</h2>
          {pendingHotels.isLoading && <p>Loading...</p>}
          {pendingHotels.error && (
            <p role="alert" className="text-error">
              {pendingHotels.error.message}
            </p>
          )}
          {hotelMutation.error && (
            <p role="alert" className="text-error">
              {hotelMutation.error.message}
            </p>
          )}
          {pendingHotels.data?.map((h) => (
            <div key={h._id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface p-4">
              <div>
                <p className="font-bold">{h.name}</p>
                <p className="text-sm text-text-secondary">
                  {h.city}, {h.country} · {h.type} · ${h.pricePerNight}/night
                </p>
              </div>
              <div className="flex gap-2">
                <button disabled={hotelMutation.isLoading} onClick={() => moderateHotel({ hotelId: h._id, action: "approve" })} className="bg-success/10 text-success hover:bg-success/20 px-3 py-1 rounded">
                  Approve
                </button>
                <button
                  disabled={hotelMutation.isLoading}
                  onClick={() => moderateHotel({ hotelId: h._id, action: "reject", reason: "Rejected by admin" })}
                  className="bg-error/10 text-error hover:bg-error/20 px-3 py-1 rounded"
                >
                  Reject
                </button>
              </div>
            </div>
          ))}
          {!pendingHotels.isLoading && pendingHotels.data?.length === 0 && <p>No pending hotels.</p>}
        </div>
      )}

      {tab === "bookings" && (
        <div className="space-y-3">
          <h2 className="text-xl font-semibold">Pending bookings</h2>
          {pendingBookings.isLoading && <p>Loading...</p>}
          {pendingBookings.error && (
            <p role="alert" className="text-error">
              {pendingBookings.error.message}
            </p>
          )}
          {bookingMutation.error && (
            <p role="alert" className="text-error">
              {bookingMutation.error.message}
            </p>
          )}
          {pendingBookings.data?.map((b) => (
            <div key={b.booking._id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface p-4">
              <div>
                <p className="font-bold">{b.hotelName}</p>
                <p className="text-sm text-text-secondary">
                  {b.booking.firstName} {b.booking.lastName} ({b.booking.email}) · {b.booking.adultCount} adults, {b.booking.childCount} children
                </p>
                <p className="text-sm text-text-secondary">
                  {new Date(b.booking.checkIn).toLocaleDateString()} → {new Date(b.booking.checkOut).toLocaleDateString()}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  disabled={bookingMutation.isLoading}
                  onClick={() => moderateBooking({ hotelId: b.hotelId, bookingId: b.booking._id, action: "approve" })}
                  className="bg-success/10 text-success hover:bg-success/20 px-3 py-1 rounded"
                >
                  Approve
                </button>
                <button
                  disabled={bookingMutation.isLoading}
                  onClick={() => moderateBooking({ hotelId: b.hotelId, bookingId: b.booking._id, action: "reject", reason: "Rejected by admin" })}
                  className="bg-error/10 text-error hover:bg-error/20 px-3 py-1 rounded"
                >
                  Reject
                </button>
              </div>
            </div>
          ))}
          {!pendingBookings.isLoading && pendingBookings.data?.length === 0 && <p>No pending bookings.</p>}
        </div>
      )}

      {tab === "users" && (
        <div className="space-y-3">
          <h2 className="text-xl font-semibold">Users</h2>
          {users.isLoading && <p>Loading...</p>}
          {users.error && (
            <p role="alert" className="text-error">
              {users.error.message}
            </p>
          )}
          {roleMutation.error && (
            <p role="alert" className="text-error">
              {roleMutation.error.message}
            </p>
          )}
          <table className="w-full border border-border bg-surface">
            <thead>
              <tr className="bg-surface-secondary">
                <th className="p-2 text-left">Name</th>
                <th className="p-2 text-left">Email</th>
                <th className="p-2 text-left">Role</th>
                <th className="p-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.data?.map((u) => (
                <tr key={u._id} className="border-t border-border">
                  <td className="p-2">
                    {u.firstName} {u.lastName}
                  </td>
                  <td className="p-2">{u.email}</td>
                  <td className="p-2">{u.role}</td>
                  <td className="p-2 flex gap-2">
                    <button
                      disabled={roleMutation.isLoading}
                      onClick={() => setRole({ userId: u._id, role: u.role === "admin" ? "user" : "admin" })}
                      className="bg-primary text-on-primary hover:bg-primary-hover px-2 py-1 rounded text-sm"
                    >
                      Make {u.role === "admin" ? "user" : "admin"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "logs" && (
        <div className="space-y-6">
          <div>
            <h2 className="text-xl font-semibold">Audit logs</h2>
            {auditLogs.isLoading && <p role="status">Loading…</p>}
            {auditLogs.error && (
              <p role="alert" className="text-error">
                {auditLogs.error.message}
              </p>
            )}
            <div className="max-h-64 overflow-auto rounded-lg border border-border bg-surface">
              {auditLogs.data?.map((l) => (
                <div key={l._id} className="p-2 border-b border-border text-sm">
                  <span className="font-mono">{new Date(l.createdAt).toLocaleString()}</span> — {l.action} on {l.targetType} {l.targetId} {l.details ? `(${l.details})` : ""} by {l.actorId}
                </div>
              ))}
            </div>
          </div>
          <div>
            <h2 className="text-xl font-semibold">Access logs</h2>
            {accessLogs.isLoading && <p role="status">Loading…</p>}
            {accessLogs.error && (
              <p role="alert" className="text-error">
                {accessLogs.error.message}
              </p>
            )}
            <div className="max-h-64 overflow-auto rounded-lg border border-border bg-surface">
              {accessLogs.data?.map((l) => (
                <div key={l._id} className="p-2 border-b border-border text-sm font-mono">
                  {new Date(l.createdAt).toLocaleString()} {l.method} {l.path} {l.statusCode} {l.durationMs}ms
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Admin;
