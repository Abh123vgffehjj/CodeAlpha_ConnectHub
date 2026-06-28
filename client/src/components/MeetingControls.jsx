// src/components/MeetingControls.jsx
// The bottom control bar shown during a live meeting: mic, camera, screen
// share, whiteboard, chat, file sharing toggles, and leave-meeting button.

import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  ScreenShare,
  MonitorOff,
  MessageSquare,
  PenTool,
  Paperclip,
  PhoneOff,
  Users,
} from "lucide-react";

export default function MeetingControls({
  isMicOn,
  isCameraOn,
  isScreenSharing,
  onToggleMic,
  onToggleCamera,
  onToggleScreenShare,
  onToggleChat,
  onToggleWhiteboard,
  onToggleFiles,
  onToggleParticipants,
  onLeave,
  participantCount,
}) {
  return (
    <div className="flex items-center justify-center gap-2 border-t border-gray-800 bg-gray-900 px-4 py-3 sm:gap-3">
      <button
        onClick={onToggleMic}
        title={isMicOn ? "Mute microphone" : "Unmute microphone"}
        className={`icon-btn ${
          isMicOn ? "bg-gray-700 text-white hover:bg-gray-600" : "bg-red-600 text-white hover:bg-red-700"
        }`}
      >
        {isMicOn ? <Mic size={20} /> : <MicOff size={20} />}
      </button>

      <button
        onClick={onToggleCamera}
        title={isCameraOn ? "Turn off camera" : "Turn on camera"}
        className={`icon-btn ${
          isCameraOn ? "bg-gray-700 text-white hover:bg-gray-600" : "bg-red-600 text-white hover:bg-red-700"
        }`}
      >
        {isCameraOn ? <Video size={20} /> : <VideoOff size={20} />}
      </button>

      <button
        onClick={onToggleScreenShare}
        title={isScreenSharing ? "Stop sharing screen" : "Share screen"}
        className={`icon-btn ${
          isScreenSharing
            ? "bg-primary-600 text-white hover:bg-primary-700"
            : "bg-gray-700 text-white hover:bg-gray-600"
        }`}
      >
        {isScreenSharing ? <MonitorOff size={20} /> : <ScreenShare size={20} />}
      </button>

      <button
        onClick={onToggleWhiteboard}
        title="Whiteboard"
        className="icon-btn bg-gray-700 text-white hover:bg-gray-600"
      >
        <PenTool size={20} />
      </button>

      <button
        onClick={onToggleChat}
        title="Chat"
        className="icon-btn bg-gray-700 text-white hover:bg-gray-600"
      >
        <MessageSquare size={20} />
      </button>

      <button
        onClick={onToggleFiles}
        title="Files"
        className="icon-btn bg-gray-700 text-white hover:bg-gray-600"
      >
        <Paperclip size={20} />
      </button>

      <button
        onClick={onToggleParticipants}
        title="Participants"
        className="icon-btn relative bg-gray-700 text-white hover:bg-gray-600"
      >
        <Users size={20} />
        {participantCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-primary-600 text-[10px] font-bold text-white">
            {participantCount}
          </span>
        )}
      </button>

      <button
        onClick={onLeave}
        title="Leave meeting"
        className="icon-btn ml-2 bg-red-600 px-6 text-white hover:bg-red-700 sm:w-auto"
      >
        <PhoneOff size={20} />
      </button>
    </div>
  );
}
