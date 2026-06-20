const STEPS = ["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"];
const labels = { OPEN: "Open", IN_PROGRESS: "In Progress", RESOLVED: "Resolved", CLOSED: "Closed" };

export default function StatusStepper({ currentStatus, auditLogs = [] }) {
  const currentIdx = STEPS.indexOf(currentStatus);

  function getTimestamp(step) {
    const log = auditLogs.find((l) => l.field === "status" && l.newValue === step);
    return log ? new Date(log.changedAt).toLocaleDateString() : null;
  }

  return (
    <div className="flex items-start justify-between w-full">
      {STEPS.map((step, i) => {
        const done = i <= currentIdx;
        const active = i === currentIdx;
        return (
          <div key={step} className="flex items-center flex-1 last:flex-none">
            <div className="flex flex-col items-center">
              <div className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-bold border transition-all duration-300 ${
                active ? "bg-indigo-600 border-indigo-600 text-white shadow-md shadow-indigo-100" :
                done ? "bg-indigo-50 border-indigo-200 text-indigo-600" :
                "bg-white border-slate-200 text-slate-400"
              }`}>
                {done && !active ? "✓" : i + 1}
              </div>
              <span className={`text-[10px] mt-1.5 font-bold tracking-tight uppercase ${active ? "text-slate-800" : done ? "text-slate-600" : "text-slate-400"}`}>
                {labels[step]}
              </span>
              {getTimestamp(step) && (
                <span className="text-[9px] text-slate-400 font-medium mt-0.5">{getTimestamp(step)}</span>
              )}
            </div>
            {i < STEPS.length - 1 && (
              <div className={`flex-1 h-0.5 mx-4 mb-6 transition-all duration-300 ${i < currentIdx ? "bg-indigo-500" : "bg-slate-100"}`} />
            )}
          </div>
        );
      })}
    </div>
  );
}
