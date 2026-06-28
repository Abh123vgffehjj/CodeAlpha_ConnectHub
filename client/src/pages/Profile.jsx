// src/pages/Profile.jsx
// Simple profile view page showing the authenticated user's info.

import Navbar from "../components/Navbar";
import Avatar from "../components/Avatar";
import { useAuth } from "../context/AuthContext";
import { Mail, Calendar } from "lucide-react";

export default function Profile() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <Navbar />
      <main className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
        <div className="card flex flex-col items-center text-center animate-fade-in">
          <Avatar name={user?.name} src={user?.avatar} size="xl" />
          <h1 className="mt-4 text-xl font-bold text-gray-900 dark:text-white">{user?.name}</h1>

          <div className="mt-6 w-full space-y-3 text-left">
            <div className="flex items-center gap-3 rounded-lg bg-gray-50 px-4 py-3 dark:bg-gray-700/50">
              <Mail size={18} className="text-gray-400" />
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">Email</p>
                <p className="text-sm font-medium text-gray-900 dark:text-white">{user?.email}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-lg bg-gray-50 px-4 py-3 dark:bg-gray-700/50">
              <Calendar size={18} className="text-gray-400" />
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">Member since</p>
                <p className="text-sm font-medium text-gray-900 dark:text-white">
                  {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : "—"}
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
