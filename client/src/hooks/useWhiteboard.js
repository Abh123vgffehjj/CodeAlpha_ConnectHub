// src/hooks/useWhiteboard.js
// Manages collaborative whiteboard state synchronization over Socket.io.
// The actual drawing/canvas logic lives in the Whiteboard component (Fabric.js);
// this hook just handles emitting/receiving draw events and undo/redo stacks.

import { useCallback, useRef } from "react";

export function useWhiteboard(socket, roomId) {
  // Local undo/redo history of canvas JSON snapshots
  const historyRef = useRef([]); // stack of past states
  const redoStackRef = useRef([]); // stack of undone states (for redo)

  const broadcastDraw = useCallback(
    (data) => {
      if (!socket) return;
      socket.emit("draw", { roomId, data });
    },
    [socket, roomId]
  );

  const broadcastClear = useCallback(() => {
    if (!socket) return;
    socket.emit("clear-board", { roomId });
  }, [socket, roomId]);

  const broadcastUndo = useCallback(
    (data) => {
      if (!socket) return;
      socket.emit("undo-board", { roomId, data });
    },
    [socket, roomId]
  );

  const broadcastRedo = useCallback(
    (data) => {
      if (!socket) return;
      socket.emit("redo-board", { roomId, data });
    },
    [socket, roomId]
  );

  /**
   * Subscribes to incoming whiteboard events. The provided callbacks should
   * apply the received state directly to the local Fabric.js canvas
   * WITHOUT re-broadcasting it (to avoid infinite event loops).
   */
  const subscribeToBoardEvents = useCallback(
    ({ onDraw, onClear, onUndo, onRedo }) => {
      if (!socket) return () => {};

      socket.on("draw", onDraw);
      socket.on("clear-board", onClear);
      socket.on("undo-board", onUndo);
      socket.on("redo-board", onRedo);

      return () => {
        socket.off("draw", onDraw);
        socket.off("clear-board", onClear);
        socket.off("undo-board", onUndo);
        socket.off("redo-board", onRedo);
      };
    },
    [socket]
  );

  return {
    historyRef,
    redoStackRef,
    broadcastDraw,
    broadcastClear,
    broadcastUndo,
    broadcastRedo,
    subscribeToBoardEvents,
  };
}
