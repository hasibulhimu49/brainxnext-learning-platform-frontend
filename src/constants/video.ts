/** Admin video uploads (F-013): what may be uploaded, and where uploaded videos play from. */
export const VIDEO_UPLOAD = {
  /** 2 GB */
  maxBytes: 2 * 1024 ** 3,
  /** MIME type → name shown in messages */
  types: {
    "video/mp4": "MP4",
    "video/quicktime": "MOV",
    "video/webm": "WebM",
    "video/x-matroska": "MKV",
  } as Record<string, string>,
  /** used when the browser gives no MIME type */
  extensions: ["mp4", "m4v", "mov", "webm", "mkv"],
  /** the file picker's filter */
  accept: "video/mp4,video/quicktime,video/webm,video/x-matroska,.mp4,.m4v,.mov,.webm,.mkv",
} as const;

/** Mux, the streaming host: the saved reference is its player URL. */
export const MUX = {
  playerHost: "player.mux.com",
  streamHost: "stream.mux.com",
  playerUrl: (playbackId: string) => `https://player.mux.com/${playbackId}`,
} as const;
