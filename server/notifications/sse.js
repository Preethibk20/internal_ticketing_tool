// In-memory map of userId → SSE response object
const clients = new Map();

export function addClient(userId, res) {
  clients.set(userId, res);
}

export function removeClient(userId) {
  clients.delete(userId);
}

export function pushNotification(userId, payload) {
  const res = clients.get(userId);
  if (res) {
    res.write(`data: ${JSON.stringify(payload)}\n\n`);
  }
}
