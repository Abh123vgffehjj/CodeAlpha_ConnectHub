// src/components/ChatPanel.jsx
// Sidebar panel for real-time chat during a meeting: messages, typing
// indicator, timestamps, auto-scroll, and join/leave system notifications.

import { useState, useRef, useEffect } from "react";
import { Send, X } from "lucide-react";
import { formatTime } from "../utils/helpers";

export default function ChatPanel({ messages, typingUsers, onSendMessage, onTyping, onClose, currentUserName }) {
  const [input, setInput] = useState("");
  const messagesEndRef = useRef(null);

  // Auto-scroll to the latest message whenever messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, typingUsers]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!input.trim()) return;
    onSendMessage(input);
    setInput("");
    onTyping(false);
  };

  const handleChange = (e) => {
    setInput(e.target.value);
    onTyping(e.target.value.length > 0);
  };

  return (
    <div className="flex h-full flex-col bg-white dark:bg-gray-800">
      <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3 dark:border-gray-700">
        <h3 className="font-semibold text-gray-900 dark:text-white">In-call messages</h3>
        <button
          onClick={onClose}
          className="rounded-md p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-gray-700"
          aria-label="Close chat"
        >
          <X size={18} />
        </button>
      </div>

      <div className="custom-scrollbar flex-1 space-y-3 overflow-y-auto px-4 py-3">
        {messages.length === 0 && (
          <p className="mt-4 text-center text-sm text-gray-400">No messages yet. Say hello!</p>
        )}

        {messages.map((msg) =>
          msg.system ? (
            <p key={msg._id} className="text-center text-xs text-gray-400 dark:text-gray-500">
              {msg.message}
            </p>
          ) : (
            <div
              key={msg._id}
              className={`max-w-[85%] rounded-lg px-3 py-2 ${
                msg.senderName === currentUserName
                  ? "ml-auto bg-primary-600 text-white"
                  : "bg-gray-100 text-gray-900 dark:bg-gray-700 dark:text-gray-100"
              }`}
            >
              {msg.senderName !== currentUserName && (
                <p className="mb-0.5 text-xs font-semibold opacity-80">{msg.senderName}</p>
              )}
              <p className="text-sm break-words">{msg.message}</p>
              <p
                className={`mt-1 text-[10px] ${
                  msg.senderName === currentUserName ? "text-primary-100" : "text-gray-400"
                }`}
              >
                {formatTime(msg.timestamp)}
              </p>
            </div>
          )
        )}

        {typingUsers.length > 0 && (
          <p className="text-xs italic text-gray-400">
            {typingUsers.join(", ")} {typingUsers.length === 1 ? "is" : "are"} typing...
          </p>
        )}

        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={handleSubmit} className="flex gap-2 border-t border-gray-200 p-3 dark:border-gray-700">
        <input
          type="text"
          value={input}
          onChange={handleChange}
          placeholder="Type a message..."
          className="input-field"
          maxLength={2000}
        />
        <button type="submit" className="btn-primary px-3" aria-label="Send message">
          <Send size={16} />
        </button>
      </form>
    </div>
  );
}
