import { useState, useEffect, useRef } from "react";
import { getAccessToken } from "../api/axios";

export function useNotifications() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const esRef = useRef(null);

  useEffect(() => {
    // Fetch initial notifications via REST
    fetch("/api/notifications", {
      headers: { Authorization: `Bearer ${getAccessToken()}` },
      credentials: "include",
    })
      .then((r) => r.json())
      .then(({ data }) => {
        setNotifications(data.notifications || []);
        setUnreadCount(data.unreadCount || 0);
      })
      .catch(() => {});

    // Open SSE stream
    const token = getAccessToken();
    const url = `/api/notifications/stream`;
    const es = new EventSource(url, { withCredentials: true });
    esRef.current = es;

    es.onmessage = (event) => {
      const payload = JSON.parse(event.data);
      if (payload.type === "connected") return;
      setNotifications((prev) => [payload, ...prev].slice(0, 20));
      setUnreadCount((c) => c + 1);
    };

    return () => es.close();
  }, []);

  return { notifications, unreadCount, setNotifications, setUnreadCount };
}
