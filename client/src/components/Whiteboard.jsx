// src/components/Whiteboard.jsx
//
// Collaborative whiteboard built with Fabric.js v7 (ESM API: named exports
// like `Canvas`, `PencilBrush`, `Rect`, etc., NOT the old `fabric.Canvas` namespace).
//
// Sync strategy: whenever the LOCAL user finishes an action that mutates the
// canvas (draw a stroke, add a shape, move/delete an object, clear the board),
// we serialize the WHOLE canvas to JSON and broadcast it. Every other client
// replaces its canvas content with that JSON. This "full snapshot" approach
// is simpler and more robust for a small-meeting / internship-scale project
// than diffing individual object operations, at the cost of being less
// bandwidth-efficient for very large boards — an acceptable trade-off here.

import { useEffect, useRef, useState, useCallback } from "react";
import { Canvas, PencilBrush, Rect, Circle, Line, IText } from "fabric";
import {
  X,
  Pencil,
  Square,
  Circle as CircleIcon,
  Minus,
  Type,
  Eraser,
  Undo2,
  Redo2,
  Trash2,
} from "lucide-react";
import { useWhiteboard } from "../hooks/useWhiteboard";

const TOOLS = {
  PENCIL: "pencil",
  RECTANGLE: "rectangle",
  CIRCLE: "circle",
  LINE: "line",
  TEXT: "text",
  ERASER: "eraser",
};

const COLORS = ["#000000", "#ef4444", "#22c55e", "#3b82f6", "#eab308", "#a855f7"];

export default function Whiteboard({ socket, roomId, onClose }) {
  const canvasElRef = useRef(null);
  const fabricCanvasRef = useRef(null);
  const isApplyingRemoteRef = useRef(false); // guards against re-broadcasting remote-applied changes

  const [activeTool, setActiveTool] = useState(TOOLS.PENCIL);
  const [activeColor, setActiveColor] = useState("#000000");
  const [brushSize, setBrushSize] = useState(3);

  const { historyRef, redoStackRef, broadcastDraw, broadcastClear, subscribeToBoardEvents } =
    useWhiteboard(socket, roomId);

  // Saves the current canvas state into history (for undo) and broadcasts it to peers.
  const saveAndBroadcast = useCallback(() => {
    if (isApplyingRemoteRef.current || !fabricCanvasRef.current) return;
    const json = fabricCanvasRef.current.toJSON();
    historyRef.current.push(json);
    redoStackRef.current = []; // any new action invalidates the redo stack
    broadcastDraw(json);
  }, [broadcastDraw, historyRef, redoStackRef]);

  // Applies a full canvas JSON snapshot received from a peer, without re-broadcasting.
  const applyRemoteState = useCallback((json) => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;
    isApplyingRemoteRef.current = true;
    canvas.loadFromJSON(json).then(() => {
      canvas.renderAll();
      isApplyingRemoteRef.current = false;
    });
  }, []);

  // --- Initialize Fabric canvas once on mount ---
  useEffect(() => {
    const canvas = new Canvas(canvasElRef.current, {
      isDrawingMode: true,
      backgroundColor: "#ffffff",
      width: canvasElRef.current.parentElement.clientWidth,
      height: canvasElRef.current.parentElement.clientHeight,
    });

    canvas.freeDrawingBrush = new PencilBrush(canvas);
    canvas.freeDrawingBrush.width = brushSize;
    canvas.freeDrawingBrush.color = activeColor;

    fabricCanvasRef.current = canvas;

    // Any completed object change (drawing stroke finished, shape added,
    // object moved/resized/deleted) triggers a sync broadcast.
    const handleModified = () => saveAndBroadcast();
    canvas.on("path:created", handleModified);
    canvas.on("object:modified", handleModified);
    canvas.on("object:removed", handleModified);

    // Responsive resize
    const handleResize = () => {
      const parent = canvasElRef.current?.parentElement;
      if (parent) {
        canvas.setDimensions({ width: parent.clientWidth, height: parent.clientHeight });
      }
    };
    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
      canvas.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // --- Subscribe to remote whiteboard events ---
  useEffect(() => {
    const unsubscribe = subscribeToBoardEvents({
      onDraw: (json) => applyRemoteState(json),
      onClear: () => {
        isApplyingRemoteRef.current = true;
        fabricCanvasRef.current?.clear();
        fabricCanvasRef.current?.set("backgroundColor", "#ffffff");
        fabricCanvasRef.current?.renderAll();
        isApplyingRemoteRef.current = false;
      },
      onUndo: (json) => applyRemoteState(json),
      onRedo: (json) => applyRemoteState(json),
    });
    return unsubscribe;
  }, [subscribeToBoardEvents, applyRemoteState]);

  // --- Tool switching ---
  useEffect(() => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;

    if (activeTool === TOOLS.PENCIL) {
      canvas.isDrawingMode = true;
      canvas.freeDrawingBrush = new PencilBrush(canvas);
      canvas.freeDrawingBrush.width = brushSize;
      canvas.freeDrawingBrush.color = activeColor;
    } else if (activeTool === TOOLS.ERASER) {
      // Simple eraser: a pencil brush that draws in the background color.
      canvas.isDrawingMode = true;
      canvas.freeDrawingBrush = new PencilBrush(canvas);
      canvas.freeDrawingBrush.width = brushSize * 4;
      canvas.freeDrawingBrush.color = "#ffffff";
    } else {
      canvas.isDrawingMode = false;
    }
  }, [activeTool, activeColor, brushSize]);

  const handleCanvasClick = useCallback(
    (e) => {
      const canvas = fabricCanvasRef.current;
      if (!canvas) return;

      const pointer = canvas.getScenePoint(e);

      if (activeTool === TOOLS.RECTANGLE) {
        const rect = new Rect({
          left: pointer.x - 50,
          top: pointer.y - 35,
          width: 100,
          height: 70,
          fill: "transparent",
          stroke: activeColor,
          strokeWidth: brushSize,
        });
        canvas.add(rect);
        saveAndBroadcast();
      } else if (activeTool === TOOLS.CIRCLE) {
        const circle = new Circle({
          left: pointer.x - 40,
          top: pointer.y - 40,
          radius: 40,
          fill: "transparent",
          stroke: activeColor,
          strokeWidth: brushSize,
        });
        canvas.add(circle);
        saveAndBroadcast();
      } else if (activeTool === TOOLS.LINE) {
        const line = new Line(
          [pointer.x - 50, pointer.y, pointer.x + 50, pointer.y],
          { stroke: activeColor, strokeWidth: brushSize }
        );
        canvas.add(line);
        saveAndBroadcast();
      } else if (activeTool === TOOLS.TEXT) {
        const text = new IText("Type here...", {
          left: pointer.x,
          top: pointer.y,
          fill: activeColor,
          fontSize: 20,
        });
        canvas.add(text);
        canvas.setActiveObject(text);
        text.enterEditing();
        saveAndBroadcast();
      }
    },
    [activeTool, activeColor, brushSize, saveAndBroadcast]
  );

  useEffect(() => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;
    canvas.on("mouse:down", handleCanvasClick);
    return () => canvas.off("mouse:down", handleCanvasClick);
  }, [handleCanvasClick]);

  const handleUndo = () => {
    if (historyRef.current.length === 0) return;
    const lastState = historyRef.current.pop();
    redoStackRef.current.push(lastState);

    const previousState =
      historyRef.current[historyRef.current.length - 1] || { objects: [], background: "#ffffff" };

    isApplyingRemoteRef.current = true;
    fabricCanvasRef.current.loadFromJSON(previousState).then(() => {
      fabricCanvasRef.current.renderAll();
      isApplyingRemoteRef.current = false;
      socket?.emit("undo-board", { roomId, data: previousState });
    });
  };

  const handleRedo = () => {
    if (redoStackRef.current.length === 0) return;
    const nextState = redoStackRef.current.pop();
    historyRef.current.push(nextState);

    isApplyingRemoteRef.current = true;
    fabricCanvasRef.current.loadFromJSON(nextState).then(() => {
      fabricCanvasRef.current.renderAll();
      isApplyingRemoteRef.current = false;
      socket?.emit("redo-board", { roomId, data: nextState });
    });
  };

  const handleClear = () => {
    fabricCanvasRef.current?.clear();
    fabricCanvasRef.current?.set("backgroundColor", "#ffffff");
    fabricCanvasRef.current?.renderAll();
    historyRef.current = [];
    redoStackRef.current = [];
    broadcastClear();
  };

  const tools = [
    { id: TOOLS.PENCIL, icon: Pencil, label: "Pencil" },
    { id: TOOLS.RECTANGLE, icon: Square, label: "Rectangle" },
    { id: TOOLS.CIRCLE, icon: CircleIcon, label: "Circle" },
    { id: TOOLS.LINE, icon: Minus, label: "Line" },
    { id: TOOLS.TEXT, icon: Type, label: "Text" },
    { id: TOOLS.ERASER, icon: Eraser, label: "Eraser" },
  ];

  return (
    <div className="absolute inset-0 z-30 flex flex-col bg-white dark:bg-gray-900">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2 border-b border-gray-200 px-4 py-2.5 dark:border-gray-700">
        {tools.map(({ id, icon: Icon, label }) => (
          <button
            key={id}
            onClick={() => setActiveTool(id)}
            title={label}
            className={`flex h-9 w-9 items-center justify-center rounded-lg transition-colors ${
              activeTool === id
                ? "bg-primary-600 text-white"
                : "text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700"
            }`}
          >
            <Icon size={18} />
          </button>
        ))}

        <div className="mx-2 h-6 w-px bg-gray-200 dark:bg-gray-700" />

        {COLORS.map((color) => (
          <button
            key={color}
            onClick={() => setActiveColor(color)}
            className={`h-7 w-7 rounded-full border-2 ${
              activeColor === color ? "border-primary-600" : "border-transparent"
            }`}
            style={{ backgroundColor: color }}
            title={color}
            aria-label={`Select color ${color}`}
          />
        ))}

        <input
          type="range"
          min="1"
          max="20"
          value={brushSize}
          onChange={(e) => setBrushSize(Number(e.target.value))}
          className="ml-2 w-20"
          title="Brush size"
        />

        <div className="mx-2 h-6 w-px bg-gray-200 dark:bg-gray-700" />

        <button onClick={handleUndo} title="Undo" className="icon-btn h-9 w-9 text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700">
          <Undo2 size={18} />
        </button>
        <button onClick={handleRedo} title="Redo" className="icon-btn h-9 w-9 text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700">
          <Redo2 size={18} />
        </button>
        <button onClick={handleClear} title="Clear board" className="icon-btn h-9 w-9 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30">
          <Trash2 size={18} />
        </button>

        <button
          onClick={onClose}
          className="ml-auto rounded-md p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-gray-700"
          aria-label="Close whiteboard"
        >
          <X size={20} />
        </button>
      </div>

      {/* Canvas area */}
      <div className="relative flex-1 overflow-hidden">
        <canvas ref={canvasElRef} />
      </div>
    </div>
  );
}
