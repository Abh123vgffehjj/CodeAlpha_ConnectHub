// socket/socketHandler.js
//
// Central Socket.io event handler. Responsible for:
//   - Authenticating socket connections via JWT
//   - Room join/leave lifecycle and presence tracking
//   - WebRTC signaling relay (offer/answer/ice-candidate) for mesh calls
//   - Real-time chat (messages + typing indicators)
//   - Screen sharing notifications
//   - Collaborative whiteboard event sync
//   - File upload notifications
//
// Architecture note: this app uses a MESH WebRTC topology — every participant
// opens a direct peer connection to every other participant. Socket.io is used
// ONLY for signaling (exchanging offers/answers/ICE candidates), never for
// media itself. Mesh works well for small meetings (roughly up to 6-8
// participants); for larger scale an SFU (e.g. mediasoup) would be the
// next architectural step, but that is out of scope for this project.

const { verifySocketToken } = require("../middleware/auth");
const Message = require("../models/Message");
const User = require("../models/User");

// In-memory map of roomId -> Set of { socketId, userId, userName }
// This is presence/session state, intentionally NOT persisted to MongoDB,
// since it only matters while sockets are connected.
const rooms = new Map();

/**
 * Adds a participant to the in-memory room registry.
 */
function addParticipant(roomId, participant) {
  if (!rooms.has(roomId)) {
    rooms.set(roomId, new Map());
  }
  rooms.get(roomId).set(participant.socketId, participant);
}

/**
 * Removes a participant and cleans up the room entry if empty.
 */
function removeParticipant(roomId, socketId) {
  if (!rooms.has(roomId)) return null;
  const room = rooms.get(roomId);
  const participant = room.get(socketId);
  room.delete(socketId);
  if (room.size === 0) {
    rooms.delete(roomId);
  }
  return participant;
}

function getParticipants(roomId) {
  if (!rooms.has(roomId)) return [];
  return Array.from(rooms.get(roomId).values());
}

/**
 * Registers all Socket.io event listeners on the given io instance.
 */
function initSocket(io) {
  // --- Authentication middleware for sockets ---
  // The client sends its JWT in `socket.handshake.auth.token`.
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) {
      return next(new Error("Authentication error: token missing"));
    }
    const decoded = verifySocketToken(token);
    if (!decoded) {
      return next(new Error("Authentication error: invalid or expired token"));
    }
    socket.userId = decoded.id;
    next();
  });

  io.on("connection", (socket) => {
    console.log(`🔌 Socket connected: ${socket.id} (user: ${socket.userId})`);

    // Track which room this socket is currently in (a socket only joins one room at a time here)
    let currentRoomId = null;

    // ----------------------------------------------------------------
    // JOIN ROOM
    // ----------------------------------------------------------------
    socket.on("join-room", async ({ roomId, userName }) => {
      try {
        currentRoomId = roomId;
        socket.join(roomId);

        const participant = {
          socketId: socket.id,
          userId: socket.userId,
          userName: userName || "Guest",
        };
        addParticipant(roomId, participant);

        // Tell the new participant who is already in the room (so they can
        // initiate WebRTC offers to each existing peer for a full mesh).
        const existingParticipants = getParticipants(roomId).filter(
          (p) => p.socketId !== socket.id
        );
        socket.emit("room-participants", existingParticipants);

        // Notify everyone else that a new user connected
        socket.to(roomId).emit("user-connected", participant);

        console.log(`➡️  ${participant.userName} joined room ${roomId}`);
      } catch (error) {
        console.error("join-room error:", error.message);
        socket.emit("error-message", { message: "Failed to join room." });
      }
    });

    // ----------------------------------------------------------------
    // WEBRTC SIGNALING (mesh: relayed peer-to-peer via target socket id)
    // ----------------------------------------------------------------
    socket.on("offer", ({ to, offer }) => {
      io.to(to).emit("offer", { from: socket.id, offer });
    });

    socket.on("answer", ({ to, answer }) => {
      io.to(to).emit("answer", { from: socket.id, answer });
    });

    socket.on("ice-candidate", ({ to, candidate }) => {
      io.to(to).emit("ice-candidate", { from: socket.id, candidate });
    });

    // ----------------------------------------------------------------
    // CHAT
    // ----------------------------------------------------------------
    socket.on("chat-message", async ({ roomId, message, userName }) => {
      try {
        // Persist the message so it survives reloads / can be fetched later.
        const saved = await Message.create({
          sender: socket.userId,
          senderName: userName,
          roomId,
          message,
        });

        io.to(roomId).emit("chat-message", {
          _id: saved._id,
          senderName: userName,
          message,
          timestamp: saved.timestamp,
        });
      } catch (error) {
        console.error("chat-message error:", error.message);
      }
    });

    socket.on("typing", ({ roomId, userName, isTyping }) => {
      socket.to(roomId).emit("typing", { userName, isTyping });
    });

    // ----------------------------------------------------------------
    // SCREEN SHARING (notifications only — actual stream goes peer-to-peer via WebRTC)
    // ----------------------------------------------------------------
    socket.on("screen-share-start", ({ roomId, userName }) => {
      socket.to(roomId).emit("screen-share-start", { userName, socketId: socket.id });
    });

    socket.on("screen-share-stop", ({ roomId, userName }) => {
      socket.to(roomId).emit("screen-share-stop", { userName, socketId: socket.id });
    });

    // ----------------------------------------------------------------
    // WHITEBOARD (Fabric.js event sync)
    // ----------------------------------------------------------------
    socket.on("draw", ({ roomId, data }) => {
      // Broadcast the drawing event (object added/modified) to everyone else
      socket.to(roomId).emit("draw", data);
    });

    socket.on("clear-board", ({ roomId }) => {
      socket.to(roomId).emit("clear-board");
    });

    socket.on("undo-board", ({ roomId, data }) => {
      socket.to(roomId).emit("undo-board", data);
    });

    socket.on("redo-board", ({ roomId, data }) => {
      socket.to(roomId).emit("redo-board", data);
    });

    // ----------------------------------------------------------------
    // FILE SHARING NOTIFICATION
    // (actual upload happens over REST POST /api/files/upload; this just
    //  notifies everyone in the room that a new file is available)
    // ----------------------------------------------------------------
    socket.on("file-upload", ({ roomId, file, userName }) => {
      socket.to(roomId).emit("file-upload", { file, userName });
    });

    // ----------------------------------------------------------------
    // LEAVE ROOM (explicit)
    // ----------------------------------------------------------------
    socket.on("leave-room", ({ roomId, userName }) => {
      handleDisconnectFromRoom(socket, roomId, userName);
      socket.leave(roomId);
      currentRoomId = null;
    });

    // ----------------------------------------------------------------
    // DISCONNECT (tab closed, network drop, etc.)
    // ----------------------------------------------------------------
    socket.on("disconnect", () => {
      if (currentRoomId) {
        handleDisconnectFromRoom(socket, currentRoomId);
      }
      console.log(`🔌 Socket disconnected: ${socket.id}`);
    });

    function handleDisconnectFromRoom(socket, roomId, userName) {
      const participant = removeParticipant(roomId, socket.id);
      const name = userName || participant?.userName || "A participant";
      socket.to(roomId).emit("user-disconnected", {
        socketId: socket.id,
        userName: name,
      });
      console.log(`⬅️  ${name} left room ${roomId}`);
    }
  });
}

module.exports = initSocket;
