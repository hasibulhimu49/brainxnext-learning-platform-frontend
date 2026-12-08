/*
 * Admin video uploads (F-013). PROVISIONAL: shapes of the mock endpoints until the backend documents its own.
 * The backend creates a Mux direct upload; the browser sends the file straight to `uploadUrl`.
 */

export interface VideoUploadRequest {
  fileName: string;
  fileSize: number;
  mimeType: string;
}

/** A one-time upload slot at the streaming host. */
export interface VideoUploadTicket {
  uploadId: string;
  /** the host's signed URL; the file is PUT here, never to our server */
  uploadUrl: string;
  method: "PUT";
  expiresAt: string;
}

export type UploadedVideoStatus = "processing" | "ready";

/** What gets saved: only the reference, never the file. */
export interface UploadedVideo {
  videoId: string;
  /** https://player.mux.com/<playbackId> */
  playbackUrl: string;
  status: UploadedVideoStatus;
}
