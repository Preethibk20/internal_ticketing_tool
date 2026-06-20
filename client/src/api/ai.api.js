import api from "./axios";

export const autoCategorizeDescription = (description) => api.post("/ai/categorize", { description });
export const findSimilarResolvedTickets = (query) => api.get(`/ai/similar?q=${encodeURIComponent(query)}`);
export const generateAIDraftResponse = (ticketId) => api.post("/ai/draft-response", { ticketId });
