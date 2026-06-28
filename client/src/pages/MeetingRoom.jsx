// src/pages/MeetingRoom.jsx
//
// The core live-meeting experience. Ties together:
//   - useWebRTC (camera/mic/screen-share + mesh peer connections)
//   - useChat (real-time messaging)
//   - Whiteboard (Fabric.js collaborative drawing)
//   - FilePanel (REST upload + socket notification)
//   - MeetingControls (the bottom toolbar)
//
// Layout: video grid fills the main area; chat/files/participants render as
// a slide-in side panel; the whiteboard takes over the full meeting area
// when active (since it needs maximum drawing space).

import { useEffect, useState, useCallback, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { Copy, Check } from "lucide-react";

import VideoGrid from "../components/VideoGrid";
import MeetingControls from "../components/MeetingControls";
import ChatPanel from "../components/ChatPanel";
import FilePanel from "../components/FilePanel";
import ParticipantsPanel from "../components/ParticipantsPanel";
import Whiteboard from "../components/Whiteboard";
import LoadingSpinner from "../components/LoadingSpinner";

import { useAuth } from "../context/AuthContext";
import { useWebRTC } from "../hooks/useWebRTC";
import { useChat } from "../hooks/useChat";
import socketService from "../services/socketService";
import fileService from "../services/fileService";
import meetingService from "../services/meetingService";
import { getErrorMessage, copyToClipboard } from "../utils/helpers";

const PANELS = { NONE: null, CHAT: "chat", FILES: "files", PARTICIPANTS: "participants" };

export default function MeetingRoom() {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [socket, setSocket] = useState(null);
  const [isReady, setIsReady] = useState(false); // true once local media + room join complete
  const [activePanel, setActivePanel] = useState(PANELS.NONE);
  const [showWhiteboard, setShowWhiteboard] = useState(false);
  const [remoteParticipants, setRemoteParticipants] = useState([]); // [{socketId, userName}]
  const [files, setFiles] = useState([]);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [copied, setCopied] = useState(false);

  const hasJoinedRef = useRef(false);

  const userName = user?.name || "Guest";

  const {
    localStream,
    remoteStreams,
    isCameraOn,
    isMicOn,
    isScreenSharing,
    initLocalStream,
    joinRoom,
    leaveRoom,
    toggleCamera,
    toggleMic,
    startScreenShare,
    stopScreenShare,
  } = useWebRTC(socket, roomId, userName);

  const { messages, typingUsers, sendMessage, notifyTyping } = useChat(socket, roomId, userName);

  // --- Setup: connect socket, get camera/mic, verify meeting exists, join room ---
  useEffect(() => {
    let activeSocket;

    const setup = async () => {
      try {
        // Confirm the meeting exists / join it server-side first (REST)
        await meetingService.joinMeeting(roomId).catch(() => {
          // If joinMeeting fails (e.g. already joined), we still proceed —
          // the room might just already have this user registered.
        });

        await initLocalStream();

        activeSocket = socketService.connectSocket();
        setSocket(activeSocket);

        setIsReady(true);
      } catch (error) {
        toast.error(
          error.name === "NotAllowedError"
            ? "Camera/microphone access was denied. Please allow access and reload."
            : getErrorMessage(error)
        );
      }
    };

    setup();

    return () => {
      leaveRoom();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId]);

  // Join the room via socket once both the socket AND local media are ready
  useEffect(() => {
    if (socket && isReady && !hasJoinedRef.current) {
      joinRoom();
      hasJoinedRef.current = true;
    }
  }, [socket, isReady, joinRoom]);

  // Track remote participant list for the Participants panel
  useEffect(() => {
    if (!socket) return;

    const handleRoomParticipants = (participants) => setRemoteParticipants(participants);
    const handleUserConnected = (participant) =>
      setRemoteParticipants((prev) => [...prev, participant]);
    const handleUserDisconnected = ({ socketId }) =>
      setRemoteParticipants((prev) => prev.filter((p) => p.socketId !== socketId));

    socket.on("room-participants", handleRoomParticipants);
    socket.on("user-connected", handleUserConnected);
    socket.on("user-disconnected", handleUserDisconnected);

    return () => {
      socket.off("room-participants", handleRoomParticipants);
      socket.off("user-connected", handleUserConnected);
      socket.off("user-disconnected", handleUserDisconnected);
    };
  }, [socket]);

  // Load existing shared files for this room + listen for new ones
  useEffect(() => {
    if (!socket) return;

    fileService.getFilesByRoom(roomId).then(setFiles).catch(console.error);

    const handleFileUpload = ({ file, userName: uploaderName }) => {
      setFiles((prev) => [file, ...prev]);
      toast(`${uploaderName} shared a file: ${file.originalName}`, { icon: "📎" });
    };

    socket.on("file-upload", handleFileUpload);
    return () => socket.off("file-upload", handleFileUpload);
  }, [socket, roomId]);

  // Screen share notifications
  useEffect(() => {
    if (!socket) return;
    const handleStart = ({ userName: name }) => toast(`${name} started screen sharing`, { icon: "🖥️" });
    const handleStop = ({ userName: name }) => toast(`${name} stopped screen sharing`, { icon: "🖥️" });
    socket.on("screen-share-start", handleStart);
    socket.on("screen-share-stop", handleStop);
    return () => {
      socket.off("screen-share-start", handleStart);
      socket.off("screen-share-stop", handleStop);
    };
  }, [socket]);

  const handleToggleScreenShare = useCallback(async () => {
    try {
      if (isScreenSharing) {
        stopScreenShare();
        socket?.emit("screen-share-stop", { roomId, userName });
      } else {
        await startScreenShare();
        socket?.emit("screen-share-start", { roomId, userName });
      }
    } catch {
      toast.error("Could not start screen sharing.");
    }
  }, [isScreenSharing, startScreenShare, stopScreenShare, socket, roomId, userName]);

  const handleFileUpload = useCallback(
    async (file) => {
      setIsUploading(true);
      setUploadProgress(0);
      try {
        const uploaded = await fileService.uploadFile(file, roomId, setUploadProgress);
        setFiles((prev) => [uploaded, ...prev]);
        socket?.emit("file-upload", { roomId, file: uploaded, userName });
        toast.success("File shared with everyone!");
      } catch (error) {
        toast.error(getErrorMessage(error));
      } finally {
        setIsUploading(false);
        setUploadProgress(0);
      }
    },
    [roomId, socket, userName]
  );

  const handleLeave = () => {
    leaveRoom();
    navigate("/dashboard");
  };

  const handleCopyRoomId = async () => {
    const success = await copyToClipboard(roomId);
    if (success) {
      setCopied(true);
      toast.success("Room ID copied!");
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const togglePanel = (panel) => {
    setActivePanel((prev) => (prev === panel ? PANELS.NONE : panel));
  };

  if (!isReady) {
    return <LoadingSpinner fullScreen label="Setting up your camera and microphone..." />;
  }

  return (
    <div className="flex h-screen flex-col bg-gray-950">
      {/* Top bar */}
      <div className="flex items-center justify-between border-b border-gray-800 px-4 py-2.5">
        <div className="flex items-center gap-2 text-sm text-gray-300">
          <span>Room ID:</span>
          <button
            onClick={handleCopyRoomId}
            className="flex items-center gap-1.5 rounded-md bg-gray-800 px-2.5 py-1 font-mono text-gray-100 hover:bg-gray-700"
          >
            {roomId} {copied ? <Check size={14} /> : <Copy size={14} />}
          </button>
        </div>
      </div>

      {/* Main content area */}
      <div className="relative flex flex-1 overflow-hidden">
        <div className="flex-1 overflow-hidden p-3">
          <VideoGrid
            localStream={localStream}
            localUserName={userName}
            isCameraOn={isCameraOn}
            isMicOn={isMicOn}
            remoteStreams={remoteStreams}
          />
        </div>

        {/* Side panel (chat / files / participants) */}
        {activePanel && (
          <div className="w-full max-w-sm border-l border-gray-800 sm:w-96">
            {activePanel === PANELS.CHAT && (
              <ChatPanel
                messages={messages}
                typingUsers={typingUsers}
                onSendMessage={sendMessage}
                onTyping={notifyTyping}
                onClose={() => setActivePanel(PANELS.NONE)}
                currentUserName={userName}
              />
            )}
            {activePanel === PANELS.FILES && (
              <FilePanel
                files={files}
                onUpload={handleFileUpload}
                onClose={() => setActivePanel(PANELS.NONE)}
                uploadProgress={uploadProgress}
                isUploading={isUploading}
              />
            )}
            {activePanel === PANELS.PARTICIPANTS && (
              <ParticipantsPanel
                localUserName={userName}
                remoteParticipants={remoteParticipants}
                onClose={() => setActivePanel(PANELS.NONE)}
              />
            )}
          </div>
        )}

        {/* Whiteboard overlay */}
        {showWhiteboard && (
          <Whiteboard socket={socket} roomId={roomId} onClose={() => setShowWhiteboard(false)} />
        )}
      </div>

      {/* Bottom controls */}
      <MeetingControls
        isMicOn={isMicOn}
        isCameraOn={isCameraOn}
        isScreenSharing={isScreenSharing}
        onToggleMic={toggleMic}
        onToggleCamera={toggleCamera}
        onToggleScreenShare={handleToggleScreenShare}
        onToggleChat={() => togglePanel(PANELS.CHAT)}
        onToggleWhiteboard={() => setShowWhiteboard((s) => !s)}
        onToggleFiles={() => togglePanel(PANELS.FILES)}
        onToggleParticipants={() => togglePanel(PANELS.PARTICIPANTS)}
        onLeave={handleLeave}
        participantCount={remoteParticipants.length}
      />
    </div>
  );
}
