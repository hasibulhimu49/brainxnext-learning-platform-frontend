import { useMutation } from "@tanstack/react-query";
import { videoMimeType } from "@/lib/video";
import { videoService } from "@/services/videoService";

export type VideoUploadPhase = "starting" | "uploading" | "finishing";

export interface VideoUploadInput {
  file: File;
  /** the step it is on and, while uploading, how much has gone (0 to 1) */
  onProgress: (phase: VideoUploadPhase, fraction: number) => void;
  signal: AbortSignal;
}

/**
 * Upload one video (F-013): ask our API for a one-time upload slot at the host, send the file straight
 * there, then ask our API for the video's reference. Resolves with that reference; nothing is cached.
 */
export const useVideoUpload = () =>
  useMutation({
    mutationFn: async ({ file, onProgress, signal }: VideoUploadInput) => {
      onProgress("starting", 0);
      const ticket = await videoService.startUpload({ fileName: file.name, fileSize: file.size, mimeType: videoMimeType(file) });
      onProgress("uploading", 0);
      await videoService.uploadToHost(ticket, file, { signal, onProgress: (f) => onProgress("uploading", f) });
      onProgress("finishing", 1);
      return videoService.completeUpload(ticket.uploadId);
    },
  });
