import type { StudentIdCard, StudentIdCourse, StudentIdStatus, StudentIdVerification } from "@/types/account";
import { findStudentByEmail } from "./admin";
import { findSubscription, isPro } from "./billing";
import { findCourse } from "./courses";
import { listEnrollments } from "./learning";
import { findUser, listUsers, updateUser } from "./users";

/*
 * Student ID card (F-011). PROVISIONAL — the whole feature is mock-only until the backend docs arrive.
 * A pass is issued the first time a student is eligible (a purchased course, or Pro in its paid period)
 * and is stored on the user record, so the id and the verification code never change.
 */

type PassHolder = NonNullable<ReturnType<typeof findUser>>;

/** Purchased courses, plus courses joined through Pro while the plan is in its paid period. Oldest first. */
const passCourses = (email: string, pro: boolean): StudentIdCourse[] =>
  listEnrollments(email)
    .filter((e) => e.source === "purchase" || (pro && e.source === "pro"))
    .sort((a, b) => a.enrolledAt.localeCompare(b.enrolledAt))
    .map((e) => ({
      courseId: e.courseId,
      title: findCourse(e.courseId)?.title ?? e.courseId,
      enrolledAt: e.enrolledAt,
      completed: !!e.completedAt,
    }));

const statusOf = (email: string, pro: boolean, courses: StudentIdCourse[]): StudentIdStatus => {
  if (findStudentByEmail(email)?.status === "suspended") return "inactive";
  if (pro) return "active";
  if (!courses.length) return "inactive";
  return courses.every((c) => c.completed) ? "completed" : "active";
};

const randomDigits = (n: number) => Array.from({ length: n }, () => Math.floor(Math.random() * 10)).join("");

/** 16 letters and digits, without look-alikes (0/O, 1/I). */
const randomCode = () => {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 16 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join("");
};

/** Give the user a student id and verification code if they don't have one yet. */
const issue = (user: PassHolder, now: Date): PassHolder => {
  if (user.studentId && user.verifyCode && user.idIssuedAt) return user;
  const taken = new Set(listUsers().map((u) => u.studentId));
  let studentId: string;
  do studentId = `STU-${now.getUTCFullYear()}-${randomDigits(4)}`;
  while (taken.has(studentId));
  updateUser(user.email, { studentId, verifyCode: randomCode(), idIssuedAt: now.toISOString() });
  return findUser(user.email) ?? user;
};

/** The signed-in student's pass, or undefined when they aren't eligible. */
export const studentIdCardOf = (email: string, now = new Date()): StudentIdCard | undefined => {
  const found = findUser(email);
  if (!found) return undefined;
  const pro = isPro(email, now);
  const courses = passCourses(email, pro);
  if (!pro && !courses.length) return undefined;
  const user = issue(found, now);
  if (!user.studentId || !user.verifyCode || !user.idIssuedAt) return undefined;
  return {
    studentId: user.studentId,
    verifyCode: user.verifyCode,
    name: user.name,
    photo: user.photo ?? null,
    issuedAt: user.idIssuedAt,
    status: statusOf(email, pro, courses),
    allAccess: pro ? { since: findSubscription(email)?.startedAt ?? user.idIssuedAt } : null,
    courses,
  };
};

/** Public lookup by verification code. A pass that was issued stays findable and reads "inactive" once the student is no longer eligible. */
export const verifyStudentId = (code: string, now = new Date()): StudentIdVerification | undefined => {
  const wanted = code.trim().toUpperCase();
  const user = listUsers().find((u) => u.verifyCode === wanted);
  if (!user?.studentId || !user.idIssuedAt) return undefined;
  const pro = isPro(user.email, now);
  const courses = passCourses(user.email, pro);
  return {
    studentId: user.studentId,
    name: user.name,
    issuedAt: user.idIssuedAt,
    status: statusOf(user.email, pro, courses),
    allAccess: pro,
    courses: courses.map(({ title, completed }) => ({ title, completed })),
  };
};
