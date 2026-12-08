import { describe, expect, it } from "vitest";
import { CARD_PX, initialsOf, studentIdFileName } from "./studentId";

describe("student ID helpers (F-011)", () => {
  it("sizes a face at 300 dpi of a CR80 card", () => {
    expect(CARD_PX).toEqual({ width: Math.round(3.375 * 300), height: Math.round(2.125 * 300) });
  });

  it("takes the first and last initials", () => {
    expect(initialsOf("Mohammad Hasibul Hasan")).toBe("MH");
    expect(initialsOf("  ada  ")).toBe("A");
    expect(initialsOf("")).toBe("");
  });

  it("names the downloaded files", () => {
    expect(studentIdFileName("STU-2026-0042", "front")).toBe("brainxnext-student-id-stu-2026-0042.png");
    expect(studentIdFileName("STU-2026-0042", "both")).toBe("brainxnext-student-id-stu-2026-0042-front-back.png");
  });
});
