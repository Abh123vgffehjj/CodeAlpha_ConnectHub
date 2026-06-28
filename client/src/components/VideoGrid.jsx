// src/components/VideoGrid.jsx
// Lays out the local participant + all remote participants in a responsive grid.
// Grid columns adapt based on the number of participants.

import VideoTile from "./VideoTile";

function getGridClass(count) {
  if (count <= 1) return "grid-cols-1";
  if (count === 2) return "grid-cols-1 sm:grid-cols-2";
  if (count <= 4) return "grid-cols-2";
  if (count <= 6) return "grid-cols-2 sm:grid-cols-3";
  return "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4";
}

export default function VideoGrid({ localStream, localUserName, isCameraOn, isMicOn, remoteStreams }) {
  const remoteEntries = Object.entries(remoteStreams); // [socketId, { stream, userName }]
  const totalCount = remoteEntries.length + 1; // +1 for local tile

  return (
    <div className={`grid h-full gap-3 ${getGridClass(totalCount)}`}>
      <VideoTile
        stream={localStream}
        userName={localUserName}
        isLocal
        isMuted={!isMicOn}
        isCameraOff={!isCameraOn}
      />
      {remoteEntries.map(([socketId, { stream, userName }]) => (
        <VideoTile key={socketId} stream={stream} userName={userName} />
      ))}
    </div>
  );
}
