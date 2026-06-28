// src/services/socketService.js
// Manages a single Socket.io client connection shared across the app.
// Using a singleton avoids creating multiple sockets when components remount.

import { io } from "socket.io-client";

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || "http://localhost:5000";

let socket = null;

/**
 * Creates (or returns the existing) socket connection, authenticated with the JWT.
 */
const connectSocket = () => {
  if (socket && socket.connected) return socket;

  const token = localStorage.getItem("token");

  socket = io(SOCKET_URL, {
    auth: { token },
    transports: ["websocket", "polling"],
    reconnectionAttempts: 5,
  });

  return socket;
};

const getSocket = () => socket;

const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};

export default { connectSocket, getSocket, disconnectSocket };
