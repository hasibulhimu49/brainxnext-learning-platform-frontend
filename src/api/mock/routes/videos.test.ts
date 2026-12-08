import { beforeEach, describe, expect, it } from "vitest";
import { API_ERROR_CODES } from "@/api/envelope";
import { findUpload } from "@/api/mock/db/videos";
import { authService } from "@/services/authService";
import { videoService } from "@/services/videoService";
import { useAuthStore } from "@/stores/authStore";

const loginAs = async (email: string, password: string) => useAuthStore.getState().setSession(await authService.login(email, password));
const clip = (bytes = 2048) => new File([new Uint8Array(bytes)], "intro.mp4", { type: "video/mp4" });
const request = (file: File) => ({ fileName: file.name, fileSize: file.size, mimeType: file.type });

describe("admin video uploads (F-013)", () => {
  it("is admin only", async () => {
    await expect(videoService.startUpload(request(clip()))).rejects.toMatchObject({ status: 401 });
    await loginAs("hasibulx26@gmail.com", "12345678");
    await expect(videoService.startUpload(request(clip()))).rejects.toMatchObject({ status: 403 });
  });

  describe("as an admin", () => {
    beforeEach(() => loginAs("admin@brainxnext.com", "admin12345"));

    it("hands out a one-time host URL, takes the file there and returns only a Mux reference", async () => {
      const file = clip();
      const ticket = await videoService.startUpload(request(file));
      expect(ticket).toMatchObject({ method: "PUT", uploadUrl: expect.stringMatching(/^https:\/\/storage\.mux\.mock\//) });
      const progress: number[] = [];
      await videoService.uploadToHost(ticket, file, { onProgress: (f) => progress.push(f) });
      expect(progress.at(-1)).toBe(1);
      expect(findUpload(ticket.uploadId)?.received).toBe(file.size);

      const video = await videoService.completeUpload(ticket.uploadId);
      expect(video).toMatchObject({
        status: "processing",
        playbackUrl: expect.stringMatching(/^https:\/\/player\.mux\.com\/[A-Za-z0-9]{24}$/),
      });
      // the slot is used up
      await expect(videoService.uploadToHost(ticket, file, {})).rejects.toMatchObject({ code: API_ERROR_CODES.uploadFailed });
    });

    it.each([
      ["a non-video", { fileName: "notes.pdf", fileSize: 10, mimeType: "application/pdf" }, "Pick an MP4, MOV, WebM or MKV video."],
      [
        "a file over 2 GB",
        { fileName: "long.mp4", fileSize: 3 * 1024 ** 3, mimeType: "video/mp4" },
        "Videos can be up to 2 GB (this one is 3 GB).",
      ],
      ["an empty file", { fileName: "x.mp4", fileSize: 0, mimeType: "video/mp4" }, "That file is empty."],
    ])("refuses %s", async (_, body, message) => {
      await expect(videoService.startUpload(body)).rejects.toMatchObject({ code: API_ERROR_CODES.validation, details: [{ message }] });
    });

    it("won't complete an unknown or unfinished upload", async () => {
      await expect(videoService.completeUpload("up_nope")).rejects.toMatchObject({ status: 404 });
      const ticket = await videoService.startUpload(request(clip()));
      await expect(videoService.completeUpload(ticket.uploadId)).rejects.toMatchObject({ code: API_ERROR_CODES.validation });
    });

    it("stops when cancelled", async () => {
      const ticket = await videoService.startUpload(request(clip()));
      const controller = new AbortController();
      controller.abort();
      await expect(videoService.uploadToHost(ticket, clip(), { signal: controller.signal })).rejects.toMatchObject({
        code: API_ERROR_CODES.uploadCancelled,
      });
      expect(findUpload(ticket.uploadId)?.received).toBe(0);
    });
  });
});
