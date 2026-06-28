// src/services/meetingService.js
// Wraps all meeting-related REST API calls.

import api from "./api";

const createMeeting = async (title) => {
  const { data } = await api.post("/meeting/create", { title });
  return data.data.meeting;
};

const joinMeeting = async (roomId) => {
  const { data } = await api.post("/meeting/join", { roomId });
  return data.data.meeting;
};

const getMeeting = async (roomId) => {
  const { data } = await api.get(`/meeting/${roomId}`);
  return data.data.meeting;
};

const getRecentMeetings = async () => {
  const { data } = await api.get("/meeting/recent/list");
  return data.data.meetings;
};

export default { createMeeting, joinMeeting, getMeeting, getRecentMeetings };
