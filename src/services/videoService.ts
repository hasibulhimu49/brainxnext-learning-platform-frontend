import { api } from "@/api/client";
import { putFile, type PutFileOptions } from "@/api/upload";
import type { UploadedVideo, VideoUploadRequest, VideoUploadTicket } from "@/types/video";

/** Admin video uploads (F-013, provisional endpoints). The file itself goes to the host, never to our API. */
export const videoService = {
  startUpload: (file: VideoUploadRequest) => api.post<VideoUploadTicket>("/admin/videos/uploads", file),
  uploadToHost: (ticket: VideoUploadTicket, file: Blob, options: PutFileOptions) => putFile(ticket.uploadUrl, file, options),
  completeUpload: (uploadId: string) => api.post<UploadedVideo>(`/admin/videos/uploads/${encodeURIComponent(uploadId)}/complete`),
};
