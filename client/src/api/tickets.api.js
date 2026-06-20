import api from "./axios";

export const createTicket = (data) => api.post("/tickets", data);
export const getTickets = (params) => api.get("/tickets", { params });
export const getTicket = (id) => api.get(`/tickets/${id}`);
export const updateTicket = (id, data) => api.patch(`/tickets/${id}`, data);
export const deleteTicket = (id) => api.delete(`/tickets/${id}`);
export const addComment = (ticketId, data) => api.post(`/comments/tickets/${ticketId}/comments`, data);
export const getComments = (ticketId) => api.get(`/comments/tickets/${ticketId}/comments`);
