// src/components/FilePanel.jsx
// Sidebar panel for sharing and downloading files during a meeting.
// Supports image preview, PDF icon, and a generic file icon for other types.

import { useState, useRef } from "react";
import { X, Upload, Download, FileText, Image as ImageIcon, File as FileIcon, Loader2 } from "lucide-react";
import { formatFileSize, formatTime } from "../utils/helpers";

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || "http://localhost:5000";

function FileIconFor({ mimeType }) {
  if (mimeType?.startsWith("image/")) return <ImageIcon size={20} className="text-emerald-500" />;
  if (mimeType === "application/pdf") return <FileText size={20} className="text-red-500" />;
  return <FileIcon size={20} className="text-gray-400" />;
}

export default function FilePanel({ files, onUpload, onClose, uploadProgress, isUploading }) {
  const fileInputRef = useRef(null);
  const [previewFile, setPreviewFile] = useState(null);

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      onUpload(file);
      e.target.value = ""; // reset so the same file can be selected again later
    }
  };

  const fullUrl = (relativeUrl) => `${SOCKET_URL}${relativeUrl}`;

  return (
    <div className="flex h-full flex-col bg-white dark:bg-gray-800">
      <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3 dark:border-gray-700">
        <h3 className="font-semibold text-gray-900 dark:text-white">Shared Files</h3>
        <button
          onClick={onClose}
          className="rounded-md p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-gray-700"
          aria-label="Close files panel"
        >
          <X size={18} />
        </button>
      </div>

      <div className="border-b border-gray-200 p-3 dark:border-gray-700">
        <input ref={fileInputRef} type="file" hidden onChange={handleFileSelect} />
        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={isUploading}
          className="btn-secondary w-full"
        >
          {isUploading ? (
            <>
              <Loader2 size={16} className="animate-spin" /> Uploading {uploadProgress}%
            </>
          ) : (
            <>
              <Upload size={16} /> Upload & Share File
            </>
          )}
        </button>
      </div>

      <div className="custom-scrollbar flex-1 space-y-2 overflow-y-auto px-3 py-3">
        {files.length === 0 && (
          <p className="mt-4 text-center text-sm text-gray-400">No files shared yet.</p>
        )}

        {files.map((file) => (
          <div
            key={file._id}
            className="flex items-center gap-3 rounded-lg border border-gray-200 p-3 dark:border-gray-700"
          >
            {file.mimeType?.startsWith("image/") ? (
              <button onClick={() => setPreviewFile(file)} className="flex-shrink-0">
                <img
                  src={fullUrl(file.url)}
                  alt={file.originalName}
                  className="h-10 w-10 rounded-md object-cover"
                />
              </button>
            ) : (
              <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-md bg-gray-100 dark:bg-gray-700">
                <FileIconFor mimeType={file.mimeType} />
              </div>
            )}

            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-gray-900 dark:text-white">
                {file.originalName}
              </p>
              <p className="text-xs text-gray-400">
                {formatFileSize(file.size)} • {file.uploaderName} • {formatTime(file.uploadedAt)}
              </p>
            </div>

            <a
              href={fullUrl(file.url)}
              download={file.originalName}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-md p-2 text-gray-400 hover:bg-gray-100 hover:text-primary-600 dark:hover:bg-gray-700"
              aria-label={`Download ${file.originalName}`}
            >
              <Download size={16} />
            </a>
          </div>
        ))}
      </div>

      {/* Simple image preview modal */}
      {previewFile && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-6"
          onClick={() => setPreviewFile(null)}
        >
          <img
            src={fullUrl(previewFile.url)}
            alt={previewFile.originalName}
            className="max-h-full max-w-full rounded-lg object-contain"
          />
        </div>
      )}
    </div>
  );
}
