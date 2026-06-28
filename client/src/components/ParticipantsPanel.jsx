// src/components/ParticipantsPanel.jsx
// Sidebar panel listing everyone currently in the meeting.

import { X } from "lucide-react";
import Avatar from "./Avatar";

export default function ParticipantsPanel({ localUserName, remoteParticipants, onClose }) {
  return (
    <div className="flex h-full flex-col bg-white dark:bg-gray-800">
      <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3 dark:border-gray-700">
        <h3 className="font-semibold text-gray-900 dark:text-white">
          Participants ({remoteParticipants.length + 1})
        </h3>
        <button
          onClick={onClose}
          className="rounded-md p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-gray-700"
          aria-label="Close participants panel"
        >
          <X size={18} />
        </button>
      </div>

      <div className="custom-scrollbar flex-1 space-y-1 overflow-y-auto p-3">
        <div className="flex items-center gap-3 rounded-lg px-3 py-2">
          <Avatar name={localUserName} size="sm" />
          <span className="text-sm font-medium text-gray-900 dark:text-white">
            {localUserName} (You)
          </span>
        </div>

        {remoteParticipants.map(({ socketId, userName }) => (
          <div key={socketId} className="flex items-center gap-3 rounded-lg px-3 py-2">
            <Avatar name={userName} size="sm" />
            <span className="text-sm font-medium text-gray-900 dark:text-white">{userName}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
