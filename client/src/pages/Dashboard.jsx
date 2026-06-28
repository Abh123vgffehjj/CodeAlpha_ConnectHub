// src/pages/Dashboard.jsx
// Main landing page after login: create a meeting, join one by Room ID,
// and view recently hosted/joined meetings.

import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Video, Users, Plus, LogIn, Clock, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import Navbar from "../components/Navbar";
import meetingService from "../services/meetingService";
import { useAuth } from "../context/AuthContext";
import { getErrorMessage, formatTime } from "../utils/helpers";

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [roomIdInput, setRoomIdInput] = useState("");
  const [meetingTitle, setMeetingTitle] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [isJoining, setIsJoining] = useState(false);
  const [recentMeetings, setRecentMeetings] = useState([]);
  const [loadingRecent, setLoadingRecent] = useState(true);

  useEffect(() => {
    const fetchRecent = async () => {
      try {
        const meetings = await meetingService.getRecentMeetings();
        setRecentMeetings(meetings);
      } catch (error) {
        // Non-critical — fail silently in the UI, just log it
        console.error("Failed to load recent meetings:", error);
      } finally {
        setLoadingRecent(false);
      }
    };
    fetchRecent();
  }, []);

  const handleCreateMeeting = async (e) => {
    e.preventDefault();
    setIsCreating(true);
    try {
      const meeting = await meetingService.createMeeting(meetingTitle.trim() || undefined);
      toast.success("Meeting created!");
      navigate(`/meeting/${meeting.roomId}`);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setIsCreating(false);
    }
  };

  const handleJoinMeeting = async (e) => {
    e.preventDefault();
    if (!roomIdInput.trim()) {
      toast.error("Please enter a Room ID");
      return;
    }
    setIsJoining(true);
    try {
      const meeting = await meetingService.joinMeeting(roomIdInput.trim());
      navigate(`/meeting/${meeting.roomId}`);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setIsJoining(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <Navbar />

      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <div className="mb-8 animate-fade-in">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Welcome back, {user?.name?.split(" ")[0]} 👋
          </h1>
          <p className="mt-1 text-gray-500 dark:text-gray-400">
            Create a new meeting or join one with a Room ID.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          {/* Create Meeting */}
          <div className="card animate-slide-up">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-primary-100 dark:bg-primary-900/40">
              <Plus className="h-6 w-6 text-primary-600 dark:text-primary-400" />
            </div>
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">New Meeting</h2>
            <p className="mb-4 mt-1 text-sm text-gray-500 dark:text-gray-400">
              Start an instant meeting and invite others with the Room ID.
            </p>
            <form onSubmit={handleCreateMeeting} className="space-y-3">
              <input
                type="text"
                value={meetingTitle}
                onChange={(e) => setMeetingTitle(e.target.value)}
                placeholder="Meeting title (optional)"
                className="input-field"
                maxLength={100}
              />
              <button type="submit" disabled={isCreating} className="btn-primary w-full">
                {isCreating ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <Video size={18} /> Create Meeting
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Join Meeting */}
          <div className="card animate-slide-up">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-emerald-100 dark:bg-emerald-900/40">
              <LogIn className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
            </div>
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Join Meeting</h2>
            <p className="mb-4 mt-1 text-sm text-gray-500 dark:text-gray-400">
              Enter a Room ID shared with you to join an existing meeting.
            </p>
            <form onSubmit={handleJoinMeeting} className="space-y-3">
              <input
                type="text"
                value={roomIdInput}
                onChange={(e) => setRoomIdInput(e.target.value)}
                placeholder="Enter Room ID"
                className="input-field"
              />
              <button type="submit" disabled={isJoining} className="btn-secondary w-full">
                {isJoining ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <Users size={18} /> Join Meeting
                  </>
                )}
              </button>
            </form>
          </div>
        </div>

        {/* Recent Meetings */}
        <div className="mt-10">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-gray-900 dark:text-white">
            <Clock size={20} /> Recent Meetings
          </h2>

          {loadingRecent ? (
            <div className="card flex items-center justify-center py-8">
              <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
            </div>
          ) : recentMeetings.length === 0 ? (
            <div className="card py-8 text-center text-sm text-gray-500 dark:text-gray-400">
              No meetings yet. Create your first one above!
            </div>
          ) : (
            <div className="card divide-y divide-gray-100 p-0 dark:divide-gray-700">
              {recentMeetings.map((meeting) => (
                <button
                  key={meeting._id}
                  onClick={() => navigate(`/meeting/${meeting.roomId}`)}
                  className="flex w-full items-center justify-between px-6 py-4 text-left transition-colors hover:bg-gray-50 dark:hover:bg-gray-700/50"
                >
                  <div>
                    <p className="font-medium text-gray-900 dark:text-white">{meeting.title}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      Room ID: {meeting.roomId} • Hosted by {meeting.host?.name || "Unknown"}
                    </p>
                  </div>
                  <span className="text-xs text-gray-400">{formatTime(meeting.createdAt)}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
