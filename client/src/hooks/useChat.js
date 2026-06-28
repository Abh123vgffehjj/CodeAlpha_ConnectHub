// src/hooks/useChat.js
// Manages real-time chat messages and typing indicators for a meeting room.

import { useState, useEffect, useCallback, useRef } from "react";

export function useChat(socket, roomId, userName) {
  const [messages, setMessages] = useState([]);
  const [typingUsers, setTypingUsers] = useState([]); // list of userNames currently typing
  const typingTimeoutRef = useRef(null);

  useEffect(() => {
    if (!socket) return;

    const handleChatMessage = (msg) => {
      setMessages((prev) => [...prev, msg]);
    };

    const handleTyping = ({ userName: typer, isTyping }) => {
      setTypingUsers((prev) => {
        if (isTyping) {
          return prev.includes(typer) ? prev : [...prev, typer];
        }
        return prev.filter((name) => name !== typer);
      });
    };

    const handleUserConnected = ({ userName: joinedName }) => {
      setMessages((prev) => [
        ...prev,
        {
          _id: `system-${Date.now()}-${Math.random()}`,
          system: true,
          message: `${joinedName} joined the meeting`,
          timestamp: new Date(),
        },
      ]);
    };

    const handleUserDisconnected = ({ userName: leftName }) => {
      setMessages((prev) => [
        ...prev,
        {
          _id: `system-${Date.now()}-${Math.random()}`,
          system: true,
          message: `${leftName} left the meeting`,
          timestamp: new Date(),
        },
      ]);
    };

    socket.on("chat-message", handleChatMessage);
    socket.on("typing", handleTyping);
    socket.on("user-connected", handleUserConnected);
    socket.on("user-disconnected", handleUserDisconnected);

    return () => {
      socket.off("chat-message", handleChatMessage);
      socket.off("typing", handleTyping);
      socket.off("user-connected", handleUserConnected);
      socket.off("user-disconnected", handleUserDisconnected);
    };
  }, [socket]);

  const sendMessage = useCallback(
    (text) => {
      if (!socket || !text.trim()) return;
      socket.emit("chat-message", { roomId, message: text.trim(), userName });
    },
    [socket, roomId, userName]
  );

  const notifyTyping = useCallback(
    (isTyping) => {
      if (!socket) return;
      socket.emit("typing", { roomId, userName, isTyping });

      // Auto-clear typing state after a pause, in case "stopped typing" never fires
      if (isTyping) {
        clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = setTimeout(() => {
          socket.emit("typing", { roomId, userName, isTyping: false });
        }, 3000);
      }
    },
    [socket, roomId, userName]
  );

  return { messages, typingUsers, sendMessage, notifyTyping };
}
