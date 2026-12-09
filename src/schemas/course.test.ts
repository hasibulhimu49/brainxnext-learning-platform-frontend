import { describe, expect, it } from "vitest";
import { courseDraftSchema, coursePublishSchema, defaultCourseDraft, isVideoLink } from "./course";

describe("course publish schema", () => {
  it("rejects an empty draft and accepts a complete course", () => {
    expect(coursePublishSchema.safeParse(defaultCourseDraft).success).toBe(false);
    const complete = {
      ...defaultCourseDraft,
      title: "T",
      blurb: "B",
      modules: [{ title: "M", lessons: [{ title: "L", dur: "10:00", video: "" }] }],
    };
    expect(coursePublishSchema.safeParse(complete).success).toBe(true);
    expect(coursePublishSchema.safeParse({ ...complete, pricing: "paid", price: "" }).success).toBe(false);
    // whole BDT, up to 6 digits
    expect(defaultCourseDraft.price).toBe("4900");
    expect(coursePublishSchema.safeParse({ ...complete, pricing: "paid", price: "999999" }).success).toBe(true);
    expect(coursePublishSchema.safeParse({ ...complete, pricing: "paid", price: "1000000" }).success).toBe(false);
  });

  it("accepts an empty class video or an https YouTube / Vimeo link, in drafts too", () => {
    for (const ok of [
      "",
      "  ",
      "https://youtu.be/ircakgWb5qY?si=abc",
      "https://www.youtube.com/watch?v=ircakgWb5qY",
      "https://vimeo.com/76979871",
    ]) {
      expect(isVideoLink(ok)).toBe(true);
    }
    for (const bad of [
      "youtu.be/ircakgWb5qY",
      "http://youtu.be/ircakgWb5qY",
      "https://example.com/video.mp4",
      "https://youtube.com.evil.io/x",
    ]) {
      expect(isVideoLink(bad)).toBe(false);
    }
    const withVideo = (video: string) => ({ ...defaultCourseDraft, modules: [{ title: "", lessons: [{ title: "", dur: "", video }] }] });
    expect(courseDraftSchema.safeParse(withVideo("https://youtu.be/ircakgWb5qY")).success).toBe(true);
    // saved links are exactly the ones that can be played
    expect(isVideoLink("https://www.vimeo.com/76979871")).toBe(true);
    expect(isVideoLink("https://www.youtube.com/")).toBe(false);
    expect(isVideoLink("https://youtube.com/@channel")).toBe(false);
    // an uploaded video's reference (F-013)
    expect(courseDraftSchema.safeParse(withVideo("https://player.mux.com/a4nOgmxGWg6gULfcBbAa00gXyfcwPnAFldF8RdsNyk8M")).success).toBe(
      true
    );
    const bad = courseDraftSchema.safeParse(withVideo("not a link"));
    expect(bad.error?.issues[0]).toMatchObject({
      path: ["modules", 0, "lessons", 0, "video"],
      message: "Use a YouTube, Vimeo or Mux link",
    });
  });
});
