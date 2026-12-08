/** Student ID card (F-011): sizes and small helpers. */

/** One card face at 300 dpi: CR80 is 85.6 × 53.98 mm = 3.375 × 2.125 in. */
export const CARD_PX = { width: 1013, height: 638 } as const;

/** Public verification link for a pass, on the current origin (what the QR code holds). */
export const studentIdVerifyUrl = (code: string) => `${window.location.origin}/verify/student/${encodeURIComponent(code)}`;

/** "Mohammad Hasibul Hasan" → "MH" (first and last word). */
export const initialsOf = (name: string) => {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const first = words[0]?.[0] ?? "";
  const last = words.length > 1 ? (words.at(-1)?.[0] ?? "") : "";
  return (first + last).toUpperCase();
};

export const studentIdFileName = (studentId: string, what: "front" | "both") =>
  `brainxnext-student-id-${studentId.toLowerCase()}${what === "both" ? "-front-back" : ""}.png`;
