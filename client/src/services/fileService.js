// src/services/fileService.js
// Wraps file upload/listing REST API calls.

import api from "./api";

const uploadFile = async (file, roomId, onProgress) => {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("roomId", roomId);

  const { data } = await api.post("/files/upload", formData, {
    headers: { "Content-Type": "multipart/form-data" },
    onUploadProgress: (progressEvent) => {
      if (onProgress && progressEvent.total) {
        const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
        onProgress(percent);
      }
    },
  });
  return data.data.file;
};

const getFilesByRoom = async (roomId) => {
  const { data } = await api.get(`/files/${roomId}`);
  return data.data.files;
};

export default { uploadFile, getFilesByRoom };
