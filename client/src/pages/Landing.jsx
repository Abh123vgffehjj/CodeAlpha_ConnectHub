// src/pages/Landing.jsx
// Public landing page shown to unauthenticated visitors at "/".

import { Link } from "react-router-dom";
import { Video, MessageSquare, PenTool, Share2 } from "lucide-react";
import ThemeToggle from "../components/ThemeToggle";

const FEATURES = [
  { icon: Video, title: "HD Video Calls", desc: "Crystal-clear multi-user video powered by WebRTC." },
  { icon: MessageSquare, title: "Real-Time Chat", desc: "Instant messaging with typing indicators." },
  { icon: PenTool, title: "Collaborative Whiteboard", desc: "Sketch and brainstorm together live." },
  { icon: Share2, title: "Screen & File Sharing", desc: "Share your screen or files in one click." },
];

export default function Landing() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-600">
            <Video className="h-5 w-5 text-white" />
          </div>
          <span className="text-lg font-bold text-gray-900 dark:text-white">ConnectHub</span>
        </div>
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <Link to="/login" className="btn-secondary">
            Sign In
          </Link>
          <Link to="/register" className="btn-primary">
            Get Started
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-6 py-20 text-center">
        <h1 className="text-4xl font-extrabold tracking-tight text-gray-900 dark:text-white sm:text-5xl">
          Connect, collaborate, and create — together.
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg text-gray-600 dark:text-gray-300">
          A real-time video conferencing platform with chat, screen sharing, and a
          collaborative whiteboard — built for teams that move fast.
        </p>
        <div className="mt-8 flex justify-center gap-4">
          <Link to="/register" className="btn-primary px-6 py-3 text-base">
            Start Free
          </Link>
          <Link to="/login" className="btn-secondary px-6 py-3 text-base">
            Sign In
          </Link>
        </div>
      </main>

      <section className="mx-auto max-w-6xl px-6 pb-24">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="card text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-lg bg-primary-100 dark:bg-primary-900/40">
                <Icon className="h-6 w-6 text-primary-600 dark:text-primary-400" />
              </div>
              <h3 className="font-semibold text-gray-900 dark:text-white">{title}</h3>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
