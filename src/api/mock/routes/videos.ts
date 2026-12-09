import { VIDEO_UPLOAD } from "@/constants/video";
import { checkVideoFile } from "@/lib/video";
import type { UploadedVideo, VideoUploadTicket } from "@/types/video";
import { API_ERROR_CODES as CODES } from "../../envelope";
import { completeUpload, createUpload, findUpload, uploadUrlOf } from "../db/videos";
import { bodyOf, fail, ok, str, type MockHandler, type MockRoute } from "../http";
import { invalid, requireAdmin } from "./shared";

/**
 * Admin video uploads (F-013): the backend opens a direct upload at the streaming host (Mux) and hands
 * out its one-time URL; after the browser's PUT it returns the video's playback reference.
 * Admin only. PROVISIONAL placeholders until the backend docs arrive.
 */

const route = (path: string, handler: MockHandler): MockRoute => ({
  method: "POST",
  path,
  handler: (req) => requireAdmin(req) ?? handler(req),
});

export const videoRoutes: MockRoute[] = [
  route("/admin/videos/uploads", (req) => {
    const b = bodyOf(req);
    const file = { name: str(b.fileName).trim(), type: str(b.mimeType), size: typeof b.fileSize === "number" ? b.fileSize : -1 };
    if (!file.name) return invalid([{ path: ["fileName"], message: "The file needs a name." }]);
    // checked again here: the browser's check can be skipped
    const problem = checkVideoFile(file);
    if (problem) return invalid([{ path: ["file"], message: problem }]);
    if (!VIDEO_UPLOAD.types[file.type]) return invalid([{ path: ["mimeType"], message: "Pick an MP4, MOV, WebM or MKV video." }]);
    const upload = createUpload({ fileName: file.name, fileSize: file.size, mimeType: file.type });
    const ticket: VideoUploadTicket = {
      uploadId: upload.id,
      uploadUrl: uploadUrlOf(upload.id),
      method: "PUT",
      expiresAt: new Date(upload.expiresAt).toISOString(),
    };
    return ok(ticket, 201);
  }),
  route("/admin/videos/uploads/:id/complete", (req) => {
    const upload = findUpload(req.params.id ?? "");
    if (!upload) return fail(404, CODES.notFound, "That upload has expired. Upload the video again.");
    if (upload.received !== upload.fileSize) {
      return invalid([{ path: ["file"], message: "The video hasn't finished uploading. Upload it again." }]);
    }
    const asset = completeUpload(upload.id);
    if (!asset) return fail(404, CODES.notFound, "That upload has expired. Upload the video again.");
    // the host still has to encode a fresh upload
    const video: UploadedVideo = { ...asset, status: "processing" };
    return ok(video);
  }),
];
