const colors = {
  LOW: "bg-slate-50 text-slate-600 border border-slate-200/40",
  MEDIUM: "bg-amber-50/70 text-amber-700 border border-amber-200/50",
  HIGH: "bg-orange-50/70 text-orange-700 border border-orange-200/50",
  CRITICAL: "bg-rose-50/70 text-rose-700 border border-rose-200/50 font-semibold",
};

export default function UrgencyChip({ urgency }) {
  return (
    <span className={`text-[10px] px-2 py-0.5 rounded-md font-semibold tracking-wide uppercase transition-all ${colors[urgency] || colors.LOW}`}>
      {urgency}
    </span>
  );
}
