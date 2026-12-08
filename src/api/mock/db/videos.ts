import { MUX } from "@/constants/video";

/*
 * Mock stand-in for the streaming host's side of uploads (F-013). Only metadata lives here: the mock host
 * counts the bytes it is sent and forgets them, just as the real app never keeps a video file.
 * Kept in memory: an upload slot is short-lived anyway.
 */

export interface MockUpload {
  id: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  expiresAt: number;
  /** bytes the mock host received (0 until the PUT finished) */
  received: number;
  /** set once the upload is completed */
  playbackId: string | null;
  assetId: string | null;
}

/** Where the browser PUTs in mock mode. Not a real host: the mock host adapter answers it. */
export const MOCK_UPLOAD_ORIGIN = "https://storage.mux.mock";

const UPLOAD_TTL_MS = 60 * 60 * 1000;

let uploads = new Map<string, MockUpload>();

const randomId = (length: number) => {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(bytes, (b) => chars[b % chars.length]).join("");
};

export const createUpload = (file: Pick<MockUpload, "fileName" | "fileSize" | "mimeType">, now = Date.now()) => {
  const upload: MockUpload = {
    ...file,
    id: `up_${randomId(16)}`,
    expiresAt: now + UPLOAD_TTL_MS,
    received: 0,
    playbackId: null,
    assetId: null,
  };
  uploads.set(upload.id, upload);
  return upload;
};

export const uploadUrlOf = (id: string) => `${MOCK_UPLOAD_ORIGIN}/video-uploads/${id}`;

/** The upload slot a host URL points at, if it is still open. */
export const openUploadAt = (url: string, now = Date.now()) => {
  const id = url.startsWith(`${MOCK_UPLOAD_ORIGIN}/video-uploads/`) ? url.split("/").at(-1) : undefined;
  const upload = id ? uploads.get(id) : undefined;
  return upload && upload.expiresAt > now && !upload.playbackId ? upload : undefined;
};

export const findUpload = (id: string) => uploads.get(id);

export const markReceived = (id: string, bytes: number) => {
  const upload = uploads.get(id);
  if (upload) upload.received = bytes;
};

/** Turn a received upload into an asset with a public playback id (idempotent). */
export const completeUpload = (id: string) => {
  const upload = uploads.get(id);
  if (!upload) return undefined;
  upload.assetId ??= randomId(24);
  upload.playbackId ??= randomId(24);
  return { videoId: upload.assetId, playbackUrl: MUX.playerUrl(upload.playbackId) };
};

export const resetMockVideos = () => {
  uploads = new Map();
};
