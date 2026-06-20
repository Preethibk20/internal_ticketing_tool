const styles = {
  OPEN: "bg-sky-50 text-sky-700 border border-sky-200/40",
  IN_PROGRESS: "bg-indigo-50 text-indigo-700 border border-indigo-200/40",
  RESOLVED: "bg-emerald-50 text-emerald-700 border border-emerald-200/40",
  CLOSED: "bg-slate-50 text-slate-600 border border-slate-200/40",
};

export default function TicketStatusBadge({ status }) {
  return (
    <span className={`text-[10px] px-2 py-0.5 rounded-md font-semibold tracking-wide uppercase transition-all ${styles[status] || styles.OPEN}`}>
      {status?.replace("_", " ")}
    </span>
  );
}
