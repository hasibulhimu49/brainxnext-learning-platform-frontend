import { MUX, VIDEO_UPLOAD } from "@/constants/video";

const MUX_ID = /^[A-Za-z0-9]{10,64}$/;

/**
 * Embeddable player URL for a YouTube, Vimeo or Mux link (F-012 sub-topic videos, F-013 uploads), or null for anything else.
 * YouTube plays from the privacy-enhanced youtube-nocookie.com domain; Mux from its own player page.
 */
export const videoEmbedUrl = (link: string): string | null => {
  let url: URL;
  try {
    url = new URL(link.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;
  const host = url.hostname.replace(/^(www|m)\./, "");
  const id = (value: string | null | undefined, pattern: RegExp) => (value && pattern.test(value) ? value : null);
  const youtube = (v: string | null) => (v ? `https://www.youtube-nocookie.com/embed/${v}` : null);

  if (host === "youtu.be") return youtube(id(url.pathname.slice(1), /^[\w-]{6,20}$/));
  if (host === "youtube.com") {
    const [, kind, value] = url.pathname.split("/");
    if (kind === "watch") return youtube(id(url.searchParams.get("v"), /^[\w-]{6,20}$/));
    if (kind === "embed" || kind === "shorts" || kind === "live") return youtube(id(value, /^[\w-]{6,20}$/));
    return null;
  }
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const value = url.pathname.split("/").filter(Boolean).at(-1);
    const vimeo = id(value, /^\d{5,12}$/);
    return vimeo ? `https://player.vimeo.com/video/${vimeo}` : null;
  }
  if (host === MUX.playerHost || host === MUX.streamHost) {
    // player.mux.com/<id> or stream.mux.com/<id>.m3u8
    const value = url.pathname
      .split("/")
      .filter(Boolean)[0]
      ?.replace(/\.m3u8$/, "");
    const mux = id(value, MUX_ID);
    return mux ? MUX.playerUrl(mux) : null;
  }
  return null;
};

/** "2.4 GB", "830 MB", "12 KB" */
export const formatBytes = (bytes: number) => {
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  const shown = unit === 0 || value >= 100 ? String(Math.round(value)) : value.toFixed(1).replace(/\.0$/, "");
  return `${shown} ${units[unit]}`;
};

/** The file's MIME type, from the browser or (when it gives none) from the extension. */
export const videoMimeType = (file: Pick<File, "name" | "type">) => {
  if (VIDEO_UPLOAD.types[file.type]) return file.type;
  // Safari calls .m4v "video/x-m4v": it is an MP4
  if (file.type === "video/x-m4v") return "video/mp4";
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (!(VIDEO_UPLOAD.extensions as readonly string[]).includes(ext)) return file.type;
  return ext === "mov" ? "video/quicktime" : ext === "webm" ? "video/webm" : ext === "mkv" ? "video/x-matroska" : "video/mp4";
};

/** Why this file can't be uploaded as a video, or null when it can. */
export const checkVideoFile = (file: Pick<File, "name" | "type" | "size">): string | null => {
  if (!VIDEO_UPLOAD.types[videoMimeType(file)]) return "Pick an MP4, MOV, WebM or MKV video.";
  if (file.size <= 0) return "That file is empty.";
  if (file.size > VIDEO_UPLOAD.maxBytes)
    return `Videos can be up to ${formatBytes(VIDEO_UPLOAD.maxBytes)} (this one is ${formatBytes(file.size)}).`;
  return null;
};
