import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { useState } from "react";
import api from "../../api/axios";
import TicketStatusBadge from "../../components/tickets/TicketStatusBadge";
import UrgencyChip from "../../components/tickets/UrgencyChip";
import { PlusCircleIcon } from "lucide-react";

export default function MyTickets() {
  const [statusFilter, setStatusFilter] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["myTickets", statusFilter],
    queryFn: () => api.get(`/tickets?${statusFilter ? `status=${statusFilter}` : ""}`).then((r) => r.data.data),
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-gray-900">My Tickets</h2>
        <Link to="/tickets/new" className="flex items-center gap-2 bg-indigo-600 text-white text-sm font-medium px-4 py-2 rounded-lg hover:bg-indigo-700">
          <PlusCircleIcon size={15} /> New ticket
        </Link>
      </div>

      <div className="flex gap-2 mb-4 flex-wrap">
        {["", "OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"].map((s) => (
          <button key={s} onClick={() => setStatusFilter(s)}
            className={`text-xs px-3 py-1.5 rounded-full border font-medium transition-colors ${statusFilter === s ? "bg-indigo-600 text-white border-indigo-600" : "border-gray-300 text-gray-600 hover:bg-gray-50"}`}>
            {s || "All"}
          </button>
        ))}
      </div>

      {isLoading && <p className="text-sm text-gray-400">Loading...</p>}
      {!isLoading && data?.tickets?.length === 0 && (
        <div className="text-center py-16 text-gray-400">
          <div className="text-4xl mb-2">🎫</div>
          <p className="text-sm">No tickets yet. <Link to="/tickets/new" className="text-indigo-600 hover:underline">Raise one</Link></p>
        </div>
      )}

      <div className="space-y-2">
        {data?.tickets?.map((t) => (
          <Link key={t.id} to={`/tickets/${t.id}`}
            className="block bg-white border border-gray-200 rounded-xl p-4 hover:border-indigo-300 hover:shadow-sm transition-all">
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">{t.title}</p>
                <p className="text-xs text-gray-400 mt-0.5">{new Date(t.createdAt).toLocaleDateString()}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <UrgencyChip urgency={t.urgency} />
                <TicketStatusBadge status={t.status} />
                <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">{t.category}</span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
