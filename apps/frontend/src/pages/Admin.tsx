import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "react-query";
import * as apiClient from "@/utils/api-client";

const Admin = () => {
  const [tab, setTab] = useState<"hotels" | "bookings" | "users" | "logs">("hotels");
  const qc = useQueryClient();

  const pendingHotels = useQuery(["adminHotels", "pending"], () => apiClient.fetchAdminHotels("pending"));
  const pendingBookings = useQuery(["adminBookings", "pending"], () => apiClient.fetchAdminBookings("pending"));
  const users = useQuery("adminUsers", apiClient.fetchAdminUsers);
  const auditLogs = useQuery("auditLogs", apiClient.fetchAuditLogs);
  const accessLogs = useQuery("accessLogs", apiClient.fetchAccessLogs);

  const approveHotel = useMutation(apiClient.approveAdminHotel, { onSuccess: () => qc.invalidateQueries(["adminHotels", "pending"]) });
  const rejectHotel = useMutation((id: string) => apiClient.rejectAdminHotel(id, "Rejected by admin"), { onSuccess: () => qc.invalidateQueries(["adminHotels", "pending"]) });
  const approveBooking = useMutation(({ hotelId, bookingId }: { hotelId: string; bookingId: string }) => apiClient.approveAdminBooking(hotelId, bookingId), { onSuccess: () => qc.invalidateQueries(["adminBookings", "pending"]) });
  const rejectBooking = useMutation(({ hotelId, bookingId }: { hotelId: string; bookingId: string }) => apiClient.rejectAdminBooking(hotelId, bookingId, "Rejected by admin"), { onSuccess: () => qc.invalidateQueries(["adminBookings", "pending"]) });
  const setRole = useMutation(({ userId, role }: { userId: string; role: string }) => apiClient.updateAdminUserRole(userId, role), { onSuccess: () => qc.invalidateQueries("adminUsers") });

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
          {pendingHotels.data?.map((h) => (
            <div key={h._id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface p-4">
              <div>
                <p className="font-bold">{h.name}</p>
                <p className="text-sm text-text-secondary">{h.city}, {h.country} · {h.type} · ${h.pricePerNight}/night</p>
              </div>
              <div className="flex gap-2">
                <button onClick={() => approveHotel.mutate(h._id)} className="bg-success/10 text-success hover:bg-success/20 px-3 py-1 rounded">Approve</button>
                <button onClick={() => rejectHotel.mutate(h._id)} className="bg-error/10 text-error hover:bg-error/20 px-3 py-1 rounded">Reject</button>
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
          {pendingBookings.data?.map((b) => (
            <div key={b.booking._id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface p-4">
              <div>
                <p className="font-bold">{b.hotelName}</p>
                <p className="text-sm text-text-secondary">{b.booking.firstName} {b.booking.lastName} ({b.booking.email}) · {b.booking.adultCount} adults, {b.booking.childCount} children</p>
                <p className="text-sm text-text-secondary">{new Date(b.booking.checkIn).toLocaleDateString()} → {new Date(b.booking.checkOut).toLocaleDateString()}</p>
              </div>
              <div className="flex gap-2">
                <button onClick={() => approveBooking.mutate({ hotelId: b.hotelId, bookingId: b.booking._id })} className="bg-success/10 text-success hover:bg-success/20 px-3 py-1 rounded">Approve</button>
                <button onClick={() => rejectBooking.mutate({ hotelId: b.hotelId, bookingId: b.booking._id })} className="bg-error/10 text-error hover:bg-error/20 px-3 py-1 rounded">Reject</button>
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
          <table className="w-full border border-border bg-surface">
            <thead><tr className="bg-surface-secondary"><th className="p-2 text-left">Name</th><th className="p-2 text-left">Email</th><th className="p-2 text-left">Role</th><th className="p-2">Actions</th></tr></thead>
            <tbody>
              {users.data?.map((u) => (
                <tr key={u._id} className="border-t border-border">
                  <td className="p-2">{u.firstName} {u.lastName}</td>
                  <td className="p-2">{u.email}</td>
                  <td className="p-2">{u.role}</td>
                  <td className="p-2 flex gap-2">
                    <button onClick={() => setRole.mutate({ userId: u._id, role: u.role === "admin" ? "user" : "admin" })} className="bg-primary text-on-primary hover:bg-primary-hover px-2 py-1 rounded text-sm">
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
