import { AxiosError, AxiosHeaders, CanceledError, type AxiosAdapter, type AxiosResponse } from "axios";
import { markReceived, openUploadAt } from "./db/videos";

/*
 * Mock streaming host (F-013): answers the browser's PUT to a mock upload URL. It reports progress like a
 * real upload, honours Cancel, records how many bytes arrived and keeps none of them.
 */

const STEPS = 20;
const STEP_MS = import.meta.env.MODE === "test" ? 0 : 120;

const sizeOf = (data: unknown) => (data instanceof Blob ? data.size : 0);

export const mockHostAdapter: AxiosAdapter = async (config) => {
  const url = config.url ?? "";
  const upload = openUploadAt(url);
  const reply = (status: number): AxiosResponse => ({
    data: "",
    status,
    statusText: String(status),
    headers: new AxiosHeaders(),
    config,
    request: {},
  });
  if ((config.method ?? "").toUpperCase() !== "PUT" || !upload) {
    // what a signed URL that expired or was already used gets
    throw new AxiosError("Request failed with status code 403", AxiosError.ERR_BAD_REQUEST, config, {}, reply(403));
  }

  const total = sizeOf(config.data);
  for (let step = 1; step <= STEPS; step += 1) {
    if (config.signal?.aborted) throw new CanceledError(undefined, undefined, config);
    await new Promise((resolve) => setTimeout(resolve, STEP_MS));
    if (config.signal?.aborted) throw new CanceledError(undefined, undefined, config);
    const loaded = Math.round((total * step) / STEPS);
    config.onUploadProgress?.({
      loaded,
      total,
      progress: total ? loaded / total : 1,
      bytes: total / STEPS,
      upload: true,
      lengthComputable: total > 0,
    });
  }
  markReceived(upload.id, total);
  return reply(200);
};
