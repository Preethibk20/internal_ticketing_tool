import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { useState } from "react";
import api from "../../api/axios";
import { useAuth } from "../../context/AuthContext";
import TicketStatusBadge from "../../components/tickets/TicketStatusBadge";
import UrgencyChip from "../../components/tickets/UrgencyChip";

const TABS = ["", "OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"];
const TAB_LABELS = { "": "All", OPEN: "Open", IN_PROGRESS: "In Progress", RESOLVED: "Resolved", CLOSED: "Closed" };

export default function AgentQueue() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [activeTab, setActiveTab] = useState("");
  const [search, setSearch] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["agentTickets", activeTab],
    queryFn: () => api.get(`/tickets?${activeTab ? `status=${activeTab}` : ""}&limit=50`).then((r) => r.data.data),
  });

  const assignToMe = useMutation({
    mutationFn: (id) => api.patch(`/tickets/${id}`, { assignedToId: user.id }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["agentTickets"] }),
  });

  const urgencyOrder = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };
  const tickets = (data?.tickets || [])
    .filter((t) => !search || t.title.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => urgencyOrder[a.urgency] - urgencyOrder[b.urgency]);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-gray-900">Department Queue</h2>
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search tickets..."
          className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm w-56 focus:outline-none focus:ring-2 focus:ring-indigo-500" />
      </div>

      <div className="flex gap-1 mb-5 border-b border-gray-200">
        {TABS.map((tab) => (
          <button key={tab} onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${activeTab === tab ? "border-indigo-600 text-indigo-600" : "border-transparent text-gray-500 hover:text-gray-700"}`}>
            {TAB_LABELS[tab]}
          </button>
        ))}
      </div>

      {isLoading && <p className="text-sm text-gray-400">Loading...</p>}
      <div className="space-y-2">
        {tickets.map((t) => (
          <div key={t.id}
            className={`bg-white border rounded-xl p-4 flex items-center gap-4 ${t.urgency === "CRITICAL" ? "border-l-4 border-l-red-500 border-gray-200" : "border-gray-200"}`}>
            <div className="flex-1 min-w-0">
              <Link to={`/agent/tickets/${t.id}`} className="text-sm font-medium text-gray-900 hover:text-indigo-600 block truncate">{t.title}</Link>
              <p className="text-xs text-gray-400 mt-0.5">by {t.createdBy?.name} · {new Date(t.createdAt).toLocaleDateString()}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <UrgencyChip urgency={t.urgency} />
              <TicketStatusBadge status={t.status} />
              <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">{t.category}</span>
              {!t.assignedToId && (
                <button onClick={() => assignToMe.mutate(t.id)}
                  className="text-xs bg-indigo-50 text-indigo-600 border border-indigo-200 px-2.5 py-1 rounded-lg hover:bg-indigo-100 font-medium">
                  Assign to me
                </button>
              )}
            </div>
          </div>
        ))}
        {!isLoading && tickets.length === 0 && (
          <p className="text-sm text-gray-400 text-center py-10">No tickets found</p>
        )}
      </div>
    </div>
  );
}
