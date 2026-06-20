import { useQuery } from "@tanstack/react-query";
import api from "../../api/axios";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell,
  LineChart, Line, CartesianGrid,
} from "recharts";

const STATUS_COLORS = { OPEN: "#94a3b8", IN_PROGRESS: "#3b82f6", RESOLVED: "#22c55e", CLOSED: "#64748b" };

function StatCard({ label, value, sub }) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5">
      <p className="text-xs text-gray-500 font-medium">{label}</p>
      <p className="text-3xl font-bold text-gray-900 mt-1">{value}</p>
      {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
    </div>
  );
}

function CircleProgress({ pct }) {
  const r = 28, circ = 2 * Math.PI * r;
  const dash = (pct / 100) * circ;
  return (
    <svg width="72" height="72" viewBox="0 0 72 72">
      <circle cx="36" cy="36" r={r} fill="none" stroke="#e5e7eb" strokeWidth="6" />
      <circle cx="36" cy="36" r={r} fill="none" stroke="#6366f1" strokeWidth="6"
        strokeDasharray={`${dash} ${circ}`} strokeLinecap="round" transform="rotate(-90 36 36)" />
      <text x="36" y="40" textAnchor="middle" fontSize="14" fontWeight="700" fill="#1f2937">{pct}%</text>
    </svg>
  );
}

export default function Analytics() {
  const { data, isLoading, dataUpdatedAt } = useQuery({
    queryKey: ["analytics"],
    queryFn: () => api.get("/analytics").then((r) => r.data.data),
    refetchInterval: 60000,
  });

  if (isLoading) return <p className="text-sm text-gray-400">Loading analytics...</p>;
  const d = data;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-gray-900">Analytics</h2>
        <p className="text-xs text-gray-400">Last updated: {new Date(dataUpdatedAt).toLocaleTimeString()}</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Total Tickets" value={d.overview.totalTickets} />
        <StatCard label="Open Tickets" value={d.overview.openTickets} />
        <StatCard label="Avg Resolution" value={`${d.overview.avgResolutionHours}h`} sub="average time" />
        <StatCard label="Resolved This Week" value={d.overview.resolvedThisWeek} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-white border border-gray-200 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">Tickets by Department</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={d.byDepartment}>
              <XAxis dataKey="department" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="open" name="Open" fill="#3b82f6" radius={[3,3,0,0]} />
              <Bar dataKey="resolved" name="Resolved" fill="#22c55e" radius={[3,3,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white border border-gray-200 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">Tickets by Status</h3>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={d.byStatus} dataKey="count" nameKey="status" cx="50%" cy="50%" innerRadius={50} outerRadius={75} paddingAngle={3}>
                {d.byStatus.map((entry) => (
                  <Cell key={entry.status} fill={STATUS_COLORS[entry.status] || "#94a3b8"} />
                ))}
              </Pie>
              <Tooltip formatter={(v, n) => [v, n]} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white border border-gray-200 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">Volume (last 30 days)</h3>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={d.ticketsOverTime}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
              <XAxis dataKey="date" tick={{ fontSize: 9 }} tickFormatter={(v) => v.slice(5)} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Line type="monotone" dataKey="count" stroke="#6366f1" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl p-5">
        <h3 className="text-sm font-semibold text-gray-700 mb-4">AI Layer Metrics</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 items-center">
          <div className="flex flex-col items-center gap-1">
            <CircleProgress pct={d.aiMetrics.categorizationAccuracy} />
            <p className="text-xs text-gray-500 text-center">Categorisation accuracy</p>
          </div>
          <StatCard label="Auto-categorisations" value={d.aiMetrics.totalCategorizations} />
          <StatCard label="Draft responses generated" value={d.aiMetrics.totalDraftResponses} />
          <StatCard label="Similar ticket searches" value={d.aiMetrics.totalSimilarSearches} />
        </div>
      </div>
    </div>
  );
}
