import { useParams } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import api from "../../api/axios";
import TicketStatusBadge from "../../components/tickets/TicketStatusBadge";
import UrgencyChip from "../../components/tickets/UrgencyChip";
import StatusStepper from "../../components/tickets/StatusStepper";

export default function TicketDetail() {
  const { id } = useParams();
  const qc = useQueryClient();
  const [comment, setComment] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["ticket", id],
    queryFn: () => api.get(`/tickets/${id}`).then((r) => r.data.data),
  });

  const addComment = useMutation({
    mutationFn: (body) => api.post(`/comments/tickets/${id}/comments`, { body, isInternal: false }),
    onSuccess: () => { setComment(""); qc.invalidateQueries({ queryKey: ["ticket", id] }); },
  });

  if (isLoading) return <p className="text-sm text-gray-400">Loading...</p>;
  if (!data) return <p className="text-sm text-red-500">Ticket not found</p>;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="bg-white border border-gray-200 rounded-xl p-6">
        <div className="flex items-start justify-between gap-4 mb-4">
          <h2 className="text-lg font-bold text-gray-900">{data.title}</h2>
          <div className="flex gap-2 shrink-0">
            <UrgencyChip urgency={data.urgency} />
            <TicketStatusBadge status={data.status} />
          </div>
        </div>
        <p className="text-sm text-gray-600 whitespace-pre-wrap mb-4">{data.description}</p>
        <div className="text-xs text-gray-400 flex gap-4">
          <span>Department: {data.department?.name}</span>
          <span>Created: {new Date(data.createdAt).toLocaleString()}</span>
          {data.assignedTo && <span>Agent: {data.assignedTo.name}</span>}
        </div>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl p-6">
        <h3 className="text-sm font-semibold text-gray-700 mb-4">Status timeline</h3>
        <StatusStepper currentStatus={data.status} auditLogs={data.auditLogs} />
      </div>

      <div className="bg-white border border-gray-200 rounded-xl p-6">
        <h3 className="text-sm font-semibold text-gray-700 mb-4">Comments ({data.comments?.length || 0})</h3>
        <div className="space-y-3 mb-4">
          {data.comments?.map((c) => (
            <div key={c.id} className="flex gap-3">
              <div className="w-7 h-7 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center text-xs font-bold shrink-0">
                {c.author.name[0]}
              </div>
              <div className="flex-1">
                <div className="flex items-baseline gap-2">
                  <span className="text-xs font-semibold text-gray-800">{c.author.name}</span>
                  <span className="text-[10px] text-gray-400">{new Date(c.createdAt).toLocaleString()}</span>
                </div>
                <p className="text-sm text-gray-700 mt-0.5">{c.body}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="flex gap-2 mt-3">
          <textarea value={comment} onChange={(e) => setComment(e.target.value)} rows={2} placeholder="Add a comment..."
            className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          <button onClick={() => addComment.mutate(comment)} disabled={!comment.trim() || addComment.isPending}
            className="px-4 bg-indigo-600 text-white text-sm rounded-lg hover:bg-indigo-700 disabled:opacity-40 font-medium">
            Send
          </button>
        </div>
      </div>
    </div>
  );
}
