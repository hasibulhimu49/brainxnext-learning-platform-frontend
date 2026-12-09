import { beforeEach, describe, expect, it } from "vitest";
import { API_ERROR_CODES } from "@/api/envelope";
import { adminStudents } from "@/api/mock/db/admin";
import { startSubscription } from "@/api/mock/db/billing";
import { lessonIdsOf } from "@/api/mock/db/curricula";
import { updateProgress } from "@/api/mock/db/learning";
import { accountService } from "@/services/accountService";
import { authService } from "@/services/authService";
import { checkoutService } from "@/services/checkoutService";
import { useAuthStore } from "@/stores/authStore";

/** F-011 — student ID card and its public verification (mock API, provisional). */

const STUDENT = "hasibulx26@gmail.com";
const CARD = { method: "Card", cardName: "Test", cardNumber: "4242 4242 4242 4242", expiry: "12 / 30", cvc: "123" } as const;
const PHOTO = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD";

const signIn = async () => useAuthStore.getState().setSession(await authService.login(STUDENT, "12345678"));
const signOut = () => useAuthStore.setState({ token: null, user: null });
const buy = (courseId: string) => checkoutService.placeOrder(courseId, CARD);
const finish = (courseId: string) => lessonIdsOf(courseId).forEach((id) => updateProgress(STUDENT, courseId, id, true));

beforeEach(signIn);

describe("GET /me/student-id", () => {
  it("is NOT_FOUND for a student with only free courses and a lapsed Pro plan", async () => {
    await expect(accountService.studentId()).rejects.toMatchObject({ status: 404, code: API_ERROR_CODES.notFound });
  });

  it("issues a pass on the first purchase and keeps the same id and code", async () => {
    await buy("modern-javascript");
    const card = await accountService.studentId();
    expect(card).toMatchObject({
      name: "Mohammad Hasibul Hasan",
      photo: null,
      status: "active",
      allAccess: null,
      courses: [{ courseId: "modern-javascript", title: "Modern JavaScript, Properly", completed: false }],
    });
    expect(card.studentId).toMatch(new RegExp(`^STU-${new Date().getUTCFullYear()}-\\d{4}$`));
    expect(card.verifyCode).toMatch(/^[A-Z2-9]{16}$/);

    await buy("applied-ml");
    const again = await accountService.studentId();
    expect(again).toMatchObject({ studentId: card.studentId, verifyCode: card.verifyCode, issuedAt: card.issuedAt });
    expect(again.courses.map((c) => c.courseId)).toEqual(["modern-javascript", "applied-ml"]);
  });

  it("makes a Pro member an all-access member", async () => {
    startSubscription(STUDENT, "monthly");
    const card = await accountService.studentId();
    expect(card.status).toBe("active");
    expect(card.allAccess?.since).toBeTruthy();
  });

  it("reads completed once every purchased course is finished, and inactive when suspended", async () => {
    await buy("modern-javascript");
    finish("modern-javascript");
    await expect(accountService.studentId()).resolves.toMatchObject({ status: "completed" });
    adminStudents.update(
      (s) => s.email === STUDENT,
      (s) => ({ ...s, status: "suspended" })
    );
    await expect(accountService.studentId()).resolves.toMatchObject({ status: "inactive" });
  });

  it("shows the profile photo, which can be removed again", async () => {
    await buy("modern-javascript");
    await expect(accountService.updatePhoto(PHOTO)).resolves.toMatchObject({ photo: PHOTO, name: "Mohammad Hasibul Hasan" });
    await expect(accountService.studentId()).resolves.toMatchObject({ photo: PHOTO });
    await expect(accountService.updatePhoto(null)).resolves.toMatchObject({ photo: null });
    await expect(accountService.updatePhoto("https://example.com/me.jpg")).rejects.toMatchObject({ code: API_ERROR_CODES.validation });
  });

  it("needs a session", async () => {
    signOut();
    await expect(accountService.studentId()).rejects.toMatchObject({ status: 401 });
  });
});

describe("GET /student-ids/:code (public)", () => {
  it("confirms a pass without a session and shows no photo or email", async () => {
    await buy("modern-javascript");
    await accountService.updatePhoto(PHOTO);
    const { verifyCode, studentId } = await accountService.studentId();
    signOut();
    const pass = await accountService.verifyStudentId(verifyCode.toLowerCase());
    expect(pass).toEqual({
      studentId,
      name: "Mohammad Hasibul Hasan",
      issuedAt: expect.any(String) as string,
      status: "active",
      allAccess: false,
      courses: [{ title: "Modern JavaScript, Properly", completed: false }],
    });
    expect(JSON.stringify(pass)).not.toMatch(/photo|@|base64/);
  });

  it("can't be found by the printed student id, or by a made-up code", async () => {
    await buy("modern-javascript");
    const { studentId } = await accountService.studentId();
    for (const code of [studentId, "ABCDEFGHJKLMNPQR", "<script>"]) {
      await expect(accountService.verifyStudentId(code)).rejects.toMatchObject({ status: 404, code: API_ERROR_CODES.notFound });
    }
  });
});
