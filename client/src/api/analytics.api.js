import api from "./axios";

export const getAnalyticsData = () => api.get("/analytics");
