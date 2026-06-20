import { useAuth } from "../../context/AuthContext";
import NotificationBell from "../notifications/NotificationBell";

export default function Navbar() {
  const { user, logout } = useAuth();
  return (
    <header className="h-16 bg-white/70 backdrop-blur-md border-b border-slate-100 flex items-center justify-between px-8 shrink-0 sticky top-0 z-20">
      <h1 className="text-base font-semibold text-slate-800 tracking-tight">Internal Ticketing Tool</h1>
      <div className="flex items-center gap-6">
        <NotificationBell />
        <div className="h-4 w-px bg-slate-200" />
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center font-semibold text-sm shadow-sm">
            {user?.name?.[0]?.toUpperCase()}
          </div>
          <div className="flex flex-col">
            <span className="text-xs font-semibold text-slate-700 leading-3">{user?.name}</span>
            <span className="text-[10px] text-slate-400 capitalize font-medium">{user?.role?.toLowerCase()}</span>
          </div>
        </div>
        <button onClick={logout} className="text-xs text-slate-400 hover:text-slate-600 font-medium transition-colors">Logout</button>
      </div>
    </header>
  );
}
