// src/hooks/useWebRTC.js
//
// Custom hook that manages WebRTC peer connections in a MESH topology:
// every participant opens a direct RTCPeerConnection to every other
// participant. Socket.io is used purely as a signaling channel to
// exchange SDP offers/answers and ICE candidates — no media ever flows
// through the server.
//
// Flow for a new participant joining a room with N existing participants:
//   1. They emit "join-room" and receive the list of existing participants.
//   2. For each existing participant, they create an RTCPeerConnection,
//      add their local tracks, create an OFFER, and send it via the socket.
//   3. The existing participant receives the offer, creates their own
//      RTCPeerConnection, sets the remote description, creates an ANSWER,
//      and sends it back.
//   4. Both sides exchange ICE candidates as they're discovered.
//   5. Once connected, each side's "ontrack" event fires with the remote stream.

import { useRef, useState, useEffect, useCallback } from "react";

// Public STUN server for NAT traversal in development/small deployments.
// For production behind restrictive NATs/firewalls, a TURN server should be added.
const ICE_SERVERS = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
  ],
};

export function useWebRTC(socket, roomId, userName) {
  const [localStream, setLocalStream] = useState(null);
  const [remoteStreams, setRemoteStreams] = useState({}); // { socketId: { stream, userName } }
  const [isCameraOn, setIsCameraOn] = useState(true);
  const [isMicOn, setIsMicOn] = useState(true);
  const [isScreenSharing, setIsScreenSharing] = useState(false);

  // peerConnections.current: { socketId: RTCPeerConnection }
  const peerConnections = useRef({});
  // Keep a ref to the local stream so socket callbacks always see the latest one
  const localStreamRef = useRef(null);
  const screenStreamRef = useRef(null);

  /**
   * Removes a peer connection and its associated remote stream (called on
   * disconnect or connection failure).
   */
  const removePeer = useCallback((socketId) => {
    const pc = peerConnections.current[socketId];
    if (pc) {
      pc.close();
      delete peerConnections.current[socketId];
    }
    setRemoteStreams((prev) => {
      const updated = { ...prev };
      delete updated[socketId];
      return updated;
    });
  }, []);

  /**
   * Creates a new RTCPeerConnection for a given remote socket id, wires up
   * its event handlers, and adds our current local tracks to it.
   */
  const createPeerConnection = useCallback(
    (remoteSocketId, remoteUserName) => {
      const pc = new RTCPeerConnection(ICE_SERVERS);

      // Send any discovered ICE candidates to the remote peer via the signaling server
      pc.onicecandidate = (event) => {
        if (event.candidate) {
          socket.emit("ice-candidate", { to: remoteSocketId, candidate: event.candidate });
        }
      };

      // When the remote peer's media track arrives, store it so the UI can render it
      pc.ontrack = (event) => {
        setRemoteStreams((prev) => ({
          ...prev,
          [remoteSocketId]: { stream: event.streams[0], userName: remoteUserName },
        }));
      };

      pc.onconnectionstatechange = () => {
        if (["disconnected", "failed", "closed"].includes(pc.connectionState)) {
          // Clean up if the underlying connection drops unexpectedly
          removePeer(remoteSocketId);
        }
      };

      // Add our existing local tracks (camera/mic) to the new connection
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => {
          pc.addTrack(track, localStreamRef.current);
        });
      }

      peerConnections.current[remoteSocketId] = pc;
      return pc;
    },
    [socket, removePeer]
  );

  /**
   * Initializes the local camera/microphone stream. Call this before joining.
   */
  const initLocalStream = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 1280, height: 720 },
        audio: true,
      });
      localStreamRef.current = stream;
      setLocalStream(stream);
      return stream;
    } catch (error) {
      console.error("Failed to access camera/microphone:", error);
      throw error;
    }
  }, []);

  // Wire up signaling listeners once we have a socket
  useEffect(() => {
    if (!socket) return;

    // A new participant joined — they will send US an offer, so we just
    // wait, but we DO need a peer connection ready for when their offer arrives.
    const handleUserConnected = ({ socketId, userName: newUserName }) => {
      console.log(`👤 ${newUserName} connected (${socketId})`);
      // No action needed here — the new joiner initiates the offer (see room-participants below)
    };

    // We just joined and the server told us who else is already here.
    // We are responsible for initiating offers to each of them.
    const handleRoomParticipants = async (participants) => {
      for (const participant of participants) {
        const pc = createPeerConnection(participant.socketId, participant.userName);
        try {
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          socket.emit("offer", { to: participant.socketId, offer });
        } catch (error) {
          console.error("Error creating offer:", error);
        }
      }
    };

    // Received an offer from someone else — answer it.
    const handleOffer = async ({ from, offer }) => {
      const pc = createPeerConnection(from, "Participant");
      try {
        await pc.setRemoteDescription(new RTCSessionDescription(offer));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        socket.emit("answer", { to: from, answer });
      } catch (error) {
        console.error("Error handling offer:", error);
      }
    };

    // Received an answer to our offer — complete the handshake.
    const handleAnswer = async ({ from, answer }) => {
      const pc = peerConnections.current[from];
      if (pc) {
        try {
          await pc.setRemoteDescription(new RTCSessionDescription(answer));
        } catch (error) {
          console.error("Error handling answer:", error);
        }
      }
    };

    // Received an ICE candidate from a peer — add it to that connection.
    const handleIceCandidate = async ({ from, candidate }) => {
      const pc = peerConnections.current[from];
      if (pc) {
        try {
          await pc.addIceCandidate(new RTCIceCandidate(candidate));
        } catch (error) {
          console.error("Error adding ICE candidate:", error);
        }
      }
    };

    const handleUserDisconnected = ({ socketId }) => {
      removePeer(socketId);
    };

    socket.on("user-connected", handleUserConnected);
    socket.on("room-participants", handleRoomParticipants);
    socket.on("offer", handleOffer);
    socket.on("answer", handleAnswer);
    socket.on("ice-candidate", handleIceCandidate);
    socket.on("user-disconnected", handleUserDisconnected);

    return () => {
      socket.off("user-connected", handleUserConnected);
      socket.off("room-participants", handleRoomParticipants);
      socket.off("offer", handleOffer);
      socket.off("answer", handleAnswer);
      socket.off("ice-candidate", handleIceCandidate);
      socket.off("user-disconnected", handleUserDisconnected);
    };
  }, [socket, createPeerConnection, removePeer]);

  /**
   * Joins the room: ensures local media is ready, then emits join-room.
   * Should be called once after initLocalStream() resolves.
   */
  const joinRoom = useCallback(() => {
    if (!socket || !roomId) return;
    socket.emit("join-room", { roomId, userName });
  }, [socket, roomId, userName]);

  /**
   * Leaves the room: notifies the server, closes all peer connections,
   * and stops local media tracks.
   */
  const leaveRoom = useCallback(() => {
    if (socket && roomId) {
      socket.emit("leave-room", { roomId, userName });
    }
    Object.keys(peerConnections.current).forEach((id) => removePeer(id));
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
    }
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((track) => track.stop());
    }
  }, [socket, roomId, userName, removePeer]);

  const toggleCamera = useCallback(() => {
    if (!localStreamRef.current) return;
    const videoTrack = localStreamRef.current.getVideoTracks()[0];
    if (videoTrack) {
      videoTrack.enabled = !videoTrack.enabled;
      setIsCameraOn(videoTrack.enabled);
    }
  }, []);

  const toggleMic = useCallback(() => {
    if (!localStreamRef.current) return;
    const audioTrack = localStreamRef.current.getAudioTracks()[0];
    if (audioTrack) {
      audioTrack.enabled = !audioTrack.enabled;
      setIsMicOn(audioTrack.enabled);
    }
  }, []);

  /**
   * Replaces the outgoing video track on every peer connection with a new
   * track (used for switching between camera <-> screen share without
   * renegotiating the whole connection).
   */
  const replaceVideoTrack = useCallback((newTrack) => {
    Object.values(peerConnections.current).forEach((pc) => {
      const sender = pc.getSenders().find((s) => s.track && s.track.kind === "video");
      if (sender) {
        sender.replaceTrack(newTrack);
      }
    });
  }, []);

  const stopScreenShare = useCallback(() => {
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((track) => track.stop());
      screenStreamRef.current = null;
    }
    if (localStreamRef.current) {
      const cameraTrack = localStreamRef.current.getVideoTracks()[0];
      if (cameraTrack) {
        replaceVideoTrack(cameraTrack);
      }
    }
    setIsScreenSharing(false);
  }, [replaceVideoTrack]);

  // Keep a ref to the latest stopScreenShare so the native "Stop sharing"
  // browser button (screenTrack.onended) can call it without creating a
  // circular dependency between startScreenShare and stopScreenShare.
  const stopScreenShareRef = useRef(stopScreenShare);
  useEffect(() => {
    stopScreenShareRef.current = stopScreenShare;
  }, [stopScreenShare]);

  const startScreenShare = useCallback(async () => {
    try {
      const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
      screenStreamRef.current = screenStream;
      const screenTrack = screenStream.getVideoTracks()[0];

      replaceVideoTrack(screenTrack);
      setIsScreenSharing(true);

      // Auto-detect when the user clicks the browser's native "Stop sharing" button
      screenTrack.onended = () => {
        stopScreenShareRef.current();
      };

      return screenStream;
    } catch (error) {
      console.error("Error starting screen share:", error);
      throw error;
    }
  }, [replaceVideoTrack]);

  return {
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
  };
}
