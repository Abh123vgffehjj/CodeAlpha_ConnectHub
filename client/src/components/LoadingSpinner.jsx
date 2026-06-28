// src/components/LoadingSpinner.jsx
// A simple, reusable loading indicator used during async operations.

import { Loader2 } from "lucide-react";

export default function LoadingSpinner({ fullScreen = false, label = "Loading..." }) {
  const content = (
    <div className="flex flex-col items-center gap-3">
      <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
      {label && <p className="text-sm text-gray-500 dark:text-gray-400">{label}</p>}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 dark:bg-gray-900">
        {content}
      </div>
    );
  }

  return <div className="flex items-center justify-center p-8">{content}</div>;
}
