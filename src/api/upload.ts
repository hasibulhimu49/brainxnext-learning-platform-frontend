import axios, { type AxiosAdapter } from "axios";
import { USE_MOCK_API } from "./config";
import { API_ERROR_CODES, ApiError } from "./envelope";

/*
 * Sends a file straight to the streaming host's one-time upload URL (F-013). It uses its own Axios
 * instance on purpose: no base URL, no interceptors, so our session token never goes to the host,
 * and no timeout, because a large video takes as long as it takes.
 * In mock mode the PUT is answered by a mock host (separate chunk, left out of real builds).
 */

const mockHostPromise: Promise<AxiosAdapter> | null =
  import.meta.env.VITE_USE_MOCK_API !== "false" ? import("./mock/host").then((m) => m.mockHostAdapter) : null;
const lazyMockHost: AxiosAdapter = async (config) => {
  if (!mockHostPromise) throw new Error("Mock API is disabled");
  const adapter = await mockHostPromise;
  return adapter(config);
};

const hostClient = axios.create({ timeout: 0, ...(USE_MOCK_API ? { adapter: lazyMockHost } : {}) });

export interface PutFileOptions {
  /** 0 to 1 */
  onProgress?: (fraction: number) => void;
  signal?: AbortSignal;
}

/** PUT the raw file to `url`. Throws ApiError UPLOAD_CANCELLED or UPLOAD_FAILED. */
export const putFile = async (url: string, file: Blob, { onProgress, signal }: PutFileOptions = {}) => {
  if (!url.startsWith("https://")) throw new ApiError(API_ERROR_CODES.uploadFailed, "The upload link isn't valid. Try again.");
  try {
    await hostClient.put(url, file, {
      signal,
      headers: { "Content-Type": file.type || "application/octet-stream" },
      onUploadProgress: (e) => onProgress?.(e.total ? e.loaded / e.total : (e.progress ?? 0)),
    });
  } catch (err) {
    if (axios.isCancel(err) || signal?.aborted) throw new ApiError(API_ERROR_CODES.uploadCancelled, "Upload cancelled.");
    const status = axios.isAxiosError(err) ? err.response?.status : undefined;
    throw new ApiError(
      API_ERROR_CODES.uploadFailed,
      status ? "The video host refused the upload. Try again." : "The upload stopped. Check your connection and try again.",
      status
    );
  }
};
