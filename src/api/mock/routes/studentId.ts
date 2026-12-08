import { studentIdCodeSchema } from "@/schemas/account";
import { API_ERROR_CODES as CODES } from "../../envelope";
import { studentIdCardOf, verifyStudentId } from "../db/studentId";
import { fail, ok, type MockRoute } from "../http";
import { requireUser, unauthorized } from "./shared";

/** Student ID card (F-011). PROVISIONAL: these endpoints exist only in the mock (approved by the project owner, 2026-12-07). */
export const studentIdRoutes: MockRoute[] = [
  {
    method: "GET",
    path: "/me/student-id",
    handler: (req) => {
      const user = requireUser(req);
      if (!user) return unauthorized();
      const card = studentIdCardOf(user.email);
      return card ? ok(card) : fail(404, CODES.notFound, "Buy a course or go Pro to get your Student ID.");
    },
  },
  {
    // public: anyone holding the QR link
    method: "GET",
    path: "/student-ids/:code",
    handler: (req) => {
      const code = studentIdCodeSchema.safeParse(req.params.code);
      const pass = code.success ? verifyStudentId(code.data) : undefined;
      return pass ? ok(pass) : fail(404, CODES.notFound, "We have no student pass with this code.");
    },
  },
];
