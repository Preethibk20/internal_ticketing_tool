import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import AppLayout from "../components/layout/AppLayout";
import Login from "../pages/auth/Login";
import Register from "../pages/auth/Register";
import NewTicket from "../pages/employee/NewTicket";
import MyTickets from "../pages/employee/MyTickets";
import TicketDetail from "../pages/employee/TicketDetail";
import AgentQueue from "../pages/agent/AgentQueue";
import AgentTicketDetail from "../pages/agent/AgentTicketDetail";
import Analytics from "../pages/admin/Analytics";

function PrivateRoute({ children, roles }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="flex h-screen items-center justify-center text-gray-500">Loading...</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}

function HomeRedirect() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === "EMPLOYEE") return <Navigate to="/tickets" replace />;
  if (user.role === "AGENT") return <Navigate to="/agent/queue" replace />;
  return <Navigate to="/admin/analytics" replace />;
}

export default function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/" element={<PrivateRoute><AppLayout /></PrivateRoute>}>
          <Route index element={<HomeRedirect />} />
          <Route path="tickets" element={<PrivateRoute roles={["EMPLOYEE","AGENT","ADMIN"]}><MyTickets /></PrivateRoute>} />
          <Route path="tickets/new" element={<PrivateRoute roles={["EMPLOYEE","AGENT","ADMIN"]}><NewTicket /></PrivateRoute>} />
          <Route path="tickets/:id" element={<PrivateRoute><TicketDetail /></PrivateRoute>} />
          <Route path="agent/queue" element={<PrivateRoute roles={["AGENT","ADMIN"]}><AgentQueue /></PrivateRoute>} />
          <Route path="agent/tickets/:id" element={<PrivateRoute roles={["AGENT","ADMIN"]}><AgentTicketDetail /></PrivateRoute>} />
          <Route path="admin/analytics" element={<PrivateRoute roles={["ADMIN","AGENT"]}><Analytics /></PrivateRoute>} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
