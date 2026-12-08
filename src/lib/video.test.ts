import { describe, expect, it } from "vitest";
import { checkVideoFile, formatBytes, videoEmbedUrl, videoMimeType } from "./video";

describe("videoEmbedUrl", () => {
  it.each([
    ["https://youtu.be/ircakgWb5qY?si=abc", "https://www.youtube-nocookie.com/embed/ircakgWb5qY"],
    ["https://www.youtube.com/watch?v=ircakgWb5qY&t=10", "https://www.youtube-nocookie.com/embed/ircakgWb5qY"],
    ["https://m.youtube.com/shorts/ircakgWb5qY", "https://www.youtube-nocookie.com/embed/ircakgWb5qY"],
    ["https://vimeo.com/76979871", "https://player.vimeo.com/video/76979871"],
    ["https://player.vimeo.com/video/76979871", "https://player.vimeo.com/video/76979871"],
  ])("%s → %s", (link, embed) => expect(videoEmbedUrl(link)).toBe(embed));

  it.each(["http://youtu.be/ircakgWb5qY", "https://example.com/watch?v=ircakgWb5qY", "https://youtube.com/channel/x", "not a url", ""])(
    "refuses %s",
    (link) => expect(videoEmbedUrl(link)).toBeNull()
  );
});

describe("uploaded videos (F-013)", () => {
  const MUX_ID = "a4nOgmxGWg6gULfcBbAa00gXyfcwPnAFldF8RdsNyk8M";

  it("embeds a Mux player or stream link in the Mux player", () => {
    expect(videoEmbedUrl(`https://player.mux.com/${MUX_ID}`)).toBe(`https://player.mux.com/${MUX_ID}`);
    expect(videoEmbedUrl(`https://stream.mux.com/${MUX_ID}.m3u8`)).toBe(`https://player.mux.com/${MUX_ID}`);
    expect(videoEmbedUrl("https://player.mux.com/bad-id!")).toBeNull();
    expect(videoEmbedUrl(`http://player.mux.com/${MUX_ID}`)).toBeNull();
  });

  const file = (name: string, type: string, size = 1024) => ({ name, type, size });

  it("accepts MP4, MOV, WebM and MKV up to 2 GB, by MIME type or by extension", () => {
    expect(checkVideoFile(file("intro.mp4", "video/mp4"))).toBeNull();
    expect(checkVideoFile(file("intro.mov", "video/quicktime"))).toBeNull();
    expect(checkVideoFile(file("intro.mkv", ""))).toBeNull();
    expect(videoMimeType(file("intro.MOV", "application/octet-stream"))).toBe("video/quicktime");
    expect(checkVideoFile(file("intro.mp4", "video/mp4", 2 * 1024 ** 3))).toBeNull();
    // Safari's name for .m4v, and an unknown browser type with a known extension
    expect(checkVideoFile(file("lecture.m4v", "video/x-m4v"))).toBeNull();
    expect(videoMimeType(file("lecture.webm", "video/unknown"))).toBe("video/webm");
  });

  it("refuses other types, empty files and files over 2 GB", () => {
    expect(checkVideoFile(file("notes.pdf", "application/pdf"))).toBe("Pick an MP4, MOV, WebM or MKV video.");
    expect(checkVideoFile(file("clip.avi", "video/x-msvideo"))).toBe("Pick an MP4, MOV, WebM or MKV video.");
    expect(checkVideoFile(file("intro.mp4", "video/mp4", 0))).toBe("That file is empty.");
    expect(checkVideoFile(file("intro.mp4", "video/mp4", 3.1 * 1024 ** 3))).toBe("Videos can be up to 2 GB (this one is 3.1 GB).");
  });

  it("formats sizes", () => {
    expect([formatBytes(512), formatBytes(12 * 1024), formatBytes(830 * 1024 ** 2), formatBytes(2.4 * 1024 ** 3)]).toEqual([
      "512 B",
      "12 KB",
      "830 MB",
      "2.4 GB",
    ]);
  });
});
