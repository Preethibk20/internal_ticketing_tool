import { NavLink } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { TicketIcon, PlusCircleIcon, LayoutDashboardIcon, BarChartIcon } from "lucide-react";

const navItems = {
  EMPLOYEE: [
    { to: "/tickets", label: "My Tickets", icon: TicketIcon },
    { to: "/tickets/new", label: "Raise Ticket", icon: PlusCircleIcon },
  ],
  AGENT: [
    { to: "/agent/queue", label: "Queue", icon: LayoutDashboardIcon },
    { to: "/tickets/new", label: "Raise Ticket", icon: PlusCircleIcon },
    { to: "/admin/analytics", label: "Analytics", icon: BarChartIcon },
  ],
  ADMIN: [
    { to: "/admin/analytics", label: "Analytics", icon: BarChartIcon },
    { to: "/agent/queue", label: "All Tickets", icon: LayoutDashboardIcon },
    { to: "/tickets/new", label: "Raise Ticket", icon: PlusCircleIcon },
  ],
};

export default function Sidebar() {
  const { user } = useAuth();
  const items = navItems[user?.role] || [];

  return (
    <aside className="w-64 bg-white border-r border-slate-100 flex flex-col shrink-0">
      <div className="h-16 flex items-center px-6 border-b border-slate-100 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-indigo-500 to-indigo-600 flex items-center justify-center shadow-md shadow-indigo-100">
            <TicketIcon size={16} className="text-white" />
          </div>
          <span className="font-bold text-slate-800 tracking-tight text-sm">Ticketing Tool</span>
        </div>
      </div>
      <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
        {items.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to} to={to}
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 ${
                isActive
                  ? "bg-indigo-50/70 text-indigo-600 border border-indigo-50"
                  : "text-slate-500 hover:text-slate-800 hover:bg-slate-50/50"
              }`
            }
          >
            <Icon size={16} className="shrink-0" />
            {label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
