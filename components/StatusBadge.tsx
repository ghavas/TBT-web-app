const LABELS: Record<string, string> = {
  open: "Registration open",
  draft: "Draft",
  closed: "Registration closed",
  completed: "Completed",
  paid: "Paid",
  pending: "Awaiting payment",
  cancelled: "Cancelled",
  refunded: "Refunded",
};
export default function StatusBadge({ status }: { status: string }) {
  return <span className={`badge ${status}`}>{LABELS[status] ?? status}</span>;
}
