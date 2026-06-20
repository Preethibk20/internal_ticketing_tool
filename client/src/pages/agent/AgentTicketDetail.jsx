import { useParams } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import api from "../../api/axios";
import TicketStatusBadge from "../../components/tickets/TicketStatusBadge";
import UrgencyChip from "../../components/tickets/UrgencyChip";
import StatusStepper from "../../components/tickets/StatusStepper";
import { SparklesIcon, Loader2Icon } from "lucide-react";

const STATUSES = ["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"];

export default function AgentTicketDetail() {
  const { id } = useParams();
  const qc = useQueryClient();
  const [comment, setComment] = useState("");
  const [isInternal, setIsInternal] = useState(false);
  const [draftLoading, setDraftLoading] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["agentTicket", id],
    queryFn: () => api.get(`/tickets/${id}`).then((r) => r.data.data),
  });

  const updateStatus = useMutation({
    mutationFn: (status) => api.patch(`/tickets/${id}`, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["agentTicket", id] }),
  });

  const addComment = useMutation({
    mutationFn: () => api.post(`/comments/tickets/${id}/comments`, { body: comment, isInternal }),
    onSuccess: () => { setComment(""); qc.invalidateQueries({ queryKey: ["agentTicket", id] }); },
  });

  async function generateDraft() {
    setDraftLoading(true);
    try {
      const { data: res } = await api.post("/ai/draft-response", { ticketId: id, isInternal });
      setComment(res.data.draft);
    } catch { } finally { setDraftLoading(false); }
  }

  if (isLoading) return <p className="text-sm text-gray-400">Loading...</p>;
  if (!data) return <p className="text-sm text-red-500">Ticket not found</p>;

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      {/* Sticky action bar */}
      <div className="bg-white border border-gray-200 rounded-xl p-4 flex items-center gap-4">
        <div className="flex-1">
          <h2 className="text-base font-bold text-gray-900">{data.title}</h2>
          <div className="flex gap-2 mt-1"><UrgencyChip urgency={data.urgency} /><span className="text-xs text-gray-400">{data.category}</span></div>
        </div>
        <div className="flex items-center gap-2">
          <label className="text-xs text-gray-600 font-medium">Status:</label>
          <select value={data.status} onChange={(e) => updateStatus.mutate(e.target.value)}
            className="border border-gray-300 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500">
            {STATUSES.map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}
          </select>
        </div>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl p-5">
        <p className="text-sm text-gray-700 whitespace-pre-wrap">{data.description}</p>
        <div className="text-xs text-gray-400 flex gap-4 mt-3">
          <span>Submitted by: {data.createdBy?.name}</span>
          <span>{new Date(data.createdAt).toLocaleString()}</span>
        </div>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl p-5">
        <h3 className="text-sm font-semibold text-gray-700 mb-4">Status timeline</h3>
        <StatusStepper currentStatus={data.status} auditLogs={data.auditLogs} />
      </div>

      <div className="bg-white border border-gray-200 rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-gray-700">Reply</h3>
          <button onClick={generateDraft} disabled={draftLoading}
            className="flex items-center gap-1.5 text-xs bg-amber-50 border border-amber-200 text-amber-700 px-3 py-1.5 rounded-lg hover:bg-amber-100 font-medium disabled:opacity-50">
            {draftLoading ? <Loader2Icon size={12} className="animate-spin" /> : <SparklesIcon size={12} />}
            AI draft response
          </button>
        </div>

        <div className="flex gap-2 mb-3">
          <button onClick={() => setIsInternal(false)} className={`text-xs px-3 py-1 rounded-full font-medium border ${!isInternal ? "bg-indigo-600 text-white border-indigo-600" : "border-gray-300 text-gray-500"}`}>Public reply</button>
          <button onClick={() => setIsInternal(true)} className={`text-xs px-3 py-1 rounded-full font-medium border ${isInternal ? "bg-orange-500 text-white border-orange-500" : "border-gray-300 text-gray-500"}`}>Internal note</button>
        </div>

        <textarea value={comment} onChange={(e) => setComment(e.target.value)} rows={4} placeholder={isInternal ? "Internal note (not visible to employee)..." : "Reply to the employee..."}
          className={`w-full border rounded-lg px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 ${isInternal ? "border-orange-300 focus:ring-orange-400 bg-orange-50" : "border-gray-300 focus:ring-indigo-500"}`} />
        <button onClick={() => addComment.mutate()} disabled={!comment.trim() || addComment.isPending}
          className="mt-2 px-4 py-2 bg-indigo-600 text-white text-sm rounded-lg hover:bg-indigo-700 disabled:opacity-40 font-medium">
          {addComment.isPending ? "Sending..." : "Send"}
        </button>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl p-5">
        <h3 className="text-sm font-semibold text-gray-700 mb-3">Comments</h3>
        <div className="space-y-3">
          {data.comments?.map((c) => (
            <div key={c.id} className={`flex gap-3 ${c.isInternal ? "opacity-70" : ""}`}>
              <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${c.isInternal ? "bg-orange-100 text-orange-600" : "bg-indigo-100 text-indigo-600"}`}>
                {c.author.name[0]}
              </div>
              <div className="flex-1">
                <div className="flex items-baseline gap-2">
                  <span className="text-xs font-semibold text-gray-800">{c.author.name}</span>
                  {c.isInternal && <span className="text-[10px] bg-orange-100 text-orange-600 px-1.5 py-0.5 rounded">internal</span>}
                  <span className="text-[10px] text-gray-400">{new Date(c.createdAt).toLocaleString()}</span>
                </div>
                <p className="text-sm text-gray-700 mt-0.5">{c.body}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-4">
          <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Audit log</h4>
          <div className="space-y-1">
            {data.auditLogs?.map((log) => (
              <p key={log.id} className="text-xs text-gray-400">
                {log.changedBy?.name} changed <strong>{log.field}</strong> from <em>{log.oldValue || "—"}</em> to <em>{log.newValue}</em> · {new Date(log.changedAt).toLocaleString()}
              </p>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
