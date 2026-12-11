import type { BookingStatus } from "@/types";

export default function StayStatus({ status }: { status: BookingStatus }) {
  const color = { expired: "bg-accent/10 text-accent", pending: "bg-accent/10 text-accent", approved: "bg-success/10 text-success", rejected: "bg-error/10 text-error", cancelled: "bg-surface-secondary text-text-secondary" }[status];
  return <span className={`inline-flex rounded-full px-3 py-1 text-sm font-medium capitalize ${color}`}>{status}</span>;
}
