# F-011 — Implementation plan

**Status:** Approved (by the project owner, 2026-12-07) — implemented

> Do not start coding until this plan is approved.

## 1. Requirement

Build the Student ID card described in [feature.md](feature.md): a profile photo in settings, the card page with flip, PNG download and print, and a public verification page. Decisions already made by the project owner (2026-12-07): mock data is acceptable, paying students only, Print button instead of a PDF file, and the verification page shows name, courses and status.

## 2. Existing architecture and patterns to reuse

- Certificates are the closest feature: `CertificateView`, `pages/certificates/Certificate.tsx` (print via `window.print()`), `VerifyCertificate.tsx` (public lookup, valid / invalid result cards) and the `.certificate` print rules in `src/index.css`.
- `ProfileTab` + `useProfile` / `useUpdateProfile` for the photo.
- `Enrollment.source` (`"purchase"`, `"pro"`, `"free"`) and `Subscription` decide eligibility in the mock.
- `QueryStatus`, `LearnerPage`, `LogoMark`, `SUPPORT_EMAIL`.

## 3. Backend API dependencies

No backend documentation exists. CLAUDE.md says not to add mock endpoints the backend docs don't describe; the project owner has approved these as a stated exception. All are provisional.

| Endpoint | Request | Response type (`src/types`) | Error codes handled |
| -------- | ------- | --------------------------- | ------------------- |
| `PATCH /me/profile` (existing, extended) | adds optional `photo: string \| null` (a small JPEG data URL) | `Profile` gains `photo: string \| null` | validation |
| `GET /me/student-id` (new) | — | `StudentIdCard`: `studentId`, `verifyCode`, `name`, `photo`, `issuedAt`, `status`, `allAccess: { since } \| null`, `courses: { courseId, title, enrolledAt, completed }[]` | `NOT_FOUND` = not eligible (shown as the prompt, not an error) |
| `GET /student-ids/:code` (new, public) | — | `StudentIdVerification`: `studentId`, `name`, `issuedAt`, `status`, `allAccess`, `courses: { title, completed }[]` | `NOT_FOUND` |

## 4. Affected frontend features

- New page `/student-id` and new public page `/verify/student/:code`.
- Profile settings: photo picker.
- Dashboard: a link to the card.
- Mock users gain `photo`, `studentId`, `verifyCode`, `idIssuedAt`.

## 5. State ownership

| State | Owner (TanStack Query / Zustand store / local) | Why |
| ----- | ---------------------------------------------- | --- |
| Card data | TanStack Query, `keys.me.studentId` | Server state; under `me`, so it is dropped on sign-out |
| Verification result | TanStack Query, `keys.studentIdCheck(code)` | Public server state |
| Profile photo | TanStack Query (`keys.me.profile`); saving it also invalidates `keys.me.studentId` | Server state |
| Side shown (front / back), course picked | Local component state | Page-only UI state |

Nothing is added to Zustand.

## 6. Routing

- `/student-id` inside `RequireAuth` + `PublicLayout`.
- `/verify/student/:code` in the public group. It sits beside the existing `/verify/:certId`; the router prefers the more specific path, so certificate links keep working.

## 7. Validation

- Photo file: JPEG, PNG or WebP, at most 5 MB ("Choose a JPG, PNG or WebP image", "Choose an image under 5 MB"). The browser crops it to a centred square and shrinks it to 512 px before sending.
- `profileSchema` gains the optional `photo`; the mock rejects anything that is not an image data URL under about 300 kB.
- Verification code: trimmed, letters and digits only, before the lookup.

## 8. Files

| File | Change |
| ---- | ------ |
| `package.json` | add `qrcode.react` (QR code as SVG) and `html-to-image` (card → PNG) |
| `src/types/account.ts` | `Profile.photo`, `StudentIdCard`, `StudentIdVerification`, `StudentIdStatus` |
| `src/schemas/account.ts` | photo rules |
| `src/services/accountService.ts`, `src/queries/account.ts`, `src/queries/keys.ts` | `studentId`, `verifyStudentId`, hooks and keys |
| `src/lib/image.ts` | new: crop and shrink a picked image to a square JPEG data URL |
| `src/lib/studentId.ts` | new: card size constants, verification URL, file names |
| `src/components/learner/settings/ProfilePhoto.tsx` | new: photo picker in the Profile tab |
| `src/components/learner/StudentIdCard.tsx` | new: front and back faces at a fixed CR80 ratio |
| `src/pages/account/StudentId.tsx` | new: data wrapper + view (flip, course dropdown, Download PNG, Print, not-eligible prompt) |
| `src/pages/account/VerifyStudentId.tsx` | new: public result page |
| `src/pages/dashboard/Dashboard.tsx` | link to the card |
| `src/routes/AppRoutes.tsx` | two routes |
| `src/index.css` | print rules: only the two card faces, at 85.6 × 53.98 mm, true colours |
| `src/api/mock/db/users.ts`, `src/api/mock/routes/account.ts`, new `src/api/mock/routes/studentId.ts` | storage, eligibility, status, endpoints |
| `index.html` | new icon names |
| tests and `docs/` | see below; CLAUDE.md and `docs/project/*` updated for the new routes and libraries |

## 9. Testing

- Unit: eligibility and status rules in the mock (free only, purchase, Pro, all complete, suspended); photo rules; ID number format; guessing an ID number as a verification code fails.
- Component: card page for one course, several courses (dropdown), Pro, no photo (initials + link), not eligible; flip; profile photo pick, reject, remove; verification page for each status and not found.
- End-to-end: student opens the card, flips it, downloads the PNG (file received, 1013 × 638), then opens the QR link signed out and sees Active. Smoke test covers the two new routes.
- `npm run typecheck && npm run lint && npm test && npm run test:e2e`.

## 10. Changes made during implementation

- **One sheet when printing.** The rest of the page is hidden and clipped in print, so the two faces print on a single page.
- **Fonts in the PNG.** `html-to-image` embedded Sora and Plus Jakarta Sans correctly (checked in the downloaded file).
- **Verification works only in the issuing browser (demo).** The mock keeps its data in browser storage, so a QR code scanned on another device finds nothing until a backend exists. The browser test checks the link signed out in the same browser.

## 11. Risks and open questions

- **Two new dependencies.** A QR code cannot reasonably be hand-written, and turning the styled card into an image without a library loses the web fonts. Both are small and have no dependencies of their own.
- **PNG and fonts.** `html-to-image` must embed the page's fonts. If the font host blocks that, text in the PNG falls back to a system font; I will check this in the browser test and report it.
- **Photo storage.** The photo lives in the browser's storage as a small JPEG, per user, on this device only. It is not shared between devices until a backend stores it.
- **No manual crop.** The brief asked for "upload or crop"; this plan crops to a centred square automatically. A drag-to-crop tool would need a third library.
- **Printing.** The existing certificate print rule sets every printed page to A4 landscape; the card prints on the same page setup, both faces at real size, without crop marks.
- **Demo QR codes** point at whatever address the app is served from, so a code printed from `localhost` only works on that machine.
