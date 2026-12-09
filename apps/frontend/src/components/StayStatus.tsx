import type { BookingStatus } from "@/types";

export default function StayStatus({ status }: { status: BookingStatus }) {
  const color = { pending: "bg-accent/10 text-accent", approved: "bg-success/10 text-success", rejected: "bg-error/10 text-error" }[status];
  return <span className={`inline-flex rounded-full px-3 py-1 text-sm font-medium capitalize ${color}`}>{status}</span>;
}
