// src/components/VideoTile.jsx
// Renders a single participant's video feed inside the video grid.
// Falls back to an avatar when camera is off or stream is unavailable.

import { useRef, useEffect } from "react";
import { MicOff } from "lucide-react";
import Avatar from "./Avatar";

export default function VideoTile({ stream, userName, isLocal = false, isMuted = false, isCameraOff = false }) {
  const videoRef = useRef(null);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-gray-800 shadow-md">
      {stream && !isCameraOff ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted={isLocal} // always mute our own video element to avoid echo; remote audio plays via their own track
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-gray-700">
          <Avatar name={userName} size="lg" />
        </div>
      )}

      <div className="absolute bottom-2 left-2 flex items-center gap-1.5 rounded-md bg-black/50 px-2 py-1">
        {isMuted && <MicOff size={12} className="text-red-400" />}
        <span className="text-xs font-medium text-white">
          {userName} {isLocal && "(You)"}
        </span>
      </div>
    </div>
  );
}
