import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { API_ERROR_CODES, isApiError } from "@/api/envelope";
import Icon from "@/components/common/Icon";
import { QueryStatus } from "@/components/common/QueryStatus";
import LearnerPage, { EmptyCard } from "@/components/learner/LearnerPage";
import { StudentIdBack, StudentIdFront } from "@/components/learner/StudentIdCard";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import usePageTitle from "@/hooks/usePageTitle";
import { formatDate } from "@/lib/dates";
import { studentIdFileName, studentIdVerifyUrl } from "@/lib/studentId";
import { useStudentId } from "@/queries/account";
import type { StudentIdCard, StudentIdStatus } from "@/types/account";

const SUBTITLE = "Your Student Learning Pass";

const STATUS: Record<StudentIdStatus, { label: string; className: string }> = {
  active: { label: "Active", className: "border-success/35 bg-success/12 text-success" },
  completed: { label: "Completed", className: "border-brand/35 bg-brand/10 text-brand" },
  inactive: { label: "Inactive", className: "border-amber/40 bg-amber/12 text-amber" },
};

type Download = "front" | "both";

const StudentIdView = ({ card }: { card: StudentIdCard }) => {
  const [side, setSide] = useState<"front" | "back">("front");
  const [courseId, setCourseId] = useState(card.courses[0]?.courseId ?? "");
  const [busy, setBusy] = useState<Download | null>(null);
  const frontRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);

  const course = card.courses.find((c) => c.courseId === courseId) ?? card.courses[0] ?? null;
  const verifyUrl = studentIdVerifyUrl(card.verifyCode);
  const canPickCourse = !card.allAccess && card.courses.length > 1;
  const status = STATUS[card.status];

  /** Turn the hidden full-size copy of the card (1013 × 638 px per face) into a PNG file. */
  const download = async (what: Download) => {
    const node = what === "front" ? frontRef.current : sheetRef.current;
    if (!node) return;
    setBusy(what);
    try {
      const { toPng } = await import("html-to-image");
      const url = await toPng(node, { pixelRatio: 1, ...(what === "both" ? { backgroundColor: "#ffffff" } : {}) });
      const a = document.createElement("a");
      a.href = url;
      a.download = studentIdFileName(card.studentId, what);
      a.click();
    } catch {
      toast.error("We couldn't create the image. Try again, or use Print and choose “Save as PDF”.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <LearnerPage title="Student ID" subtitle={SUBTITLE}>
      <div className="grid grid-cols-1 items-start gap-6 min-[1001px]:grid-cols-[minmax(0,1fr)_340px] print:hidden">
        <div className="flex flex-col items-center gap-4.5">
          <div role="group" aria-label={`Student ID card, ${side}`} className="w-full max-w-140 perspective-[1400px]">
            {/* re-mounted on every flip so the turn-in animation plays */}
            <div key={side} className="sid-flip rounded-[3.6%/5.7%] shadow-[0_24px_60px_rgba(5,13,26,.28)]">
              {side === "front" ? <StudentIdFront card={card} course={course} /> : <StudentIdBack card={card} verifyUrl={verifyUrl} />}
            </div>
          </div>
          <Button
            variant="outline"
            size="none"
            onClick={() => setSide((s) => (s === "front" ? "back" : "front"))}
            className="px-5 py-2.75 text-[13.5px]"
          >
            <Icon name="flip" size={18} />
            {side === "front" ? "Show back" : "Show front"}
          </Button>
        </div>

        <div className="flex flex-col gap-4">
          <div className="card flex flex-col gap-4 rounded-3xl! p-6">
            <div className="flex items-center justify-between gap-3">
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="text-[11px] font-extrabold tracking-[0.12em] text-soft">STUDENT ID</span>
                <span className="font-mono text-[15px] font-extrabold text-ink">{card.studentId}</span>
              </span>
              <span className={`rounded-full border px-3 py-1.5 text-[12px] font-extrabold ${status.className}`}>{status.label}</span>
            </div>
            <p className="m-0 text-[13px] leading-relaxed font-semibold text-muted">
              Issued {formatDate(card.issuedAt)}.{" "}
              {card.allAccess ? "Your Pro plan makes you an All-Access Member." : "It shows the course you choose below."}
            </p>

            {canPickCourse && (
              <div className="flex flex-col gap-1.75">
                <Label htmlFor="student-id-course">Course shown on the card</Label>
                <select
                  id="student-id-course"
                  value={course?.courseId ?? ""}
                  onChange={(e) => setCourseId(e.target.value)}
                  className="w-full rounded-[13px] border border-line bg-surface px-3.5 py-3 text-[13.5px] font-semibold text-ink"
                >
                  {card.courses.map((c) => (
                    <option key={c.courseId} value={c.courseId}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {!card.photo && (
              <p className="m-0 flex items-start gap-2.5 rounded-[14px] border border-line bg-surface2 px-3.5 py-3 text-[13px] leading-relaxed font-semibold text-muted">
                <Icon name="photo_camera" size={18} className="mt-px flex-none text-brand" />
                <span>
                  Your card shows your initials.{" "}
                  <Link to="/settings" className="font-extrabold text-brand hover:text-teal">
                    Add a profile photo
                  </Link>{" "}
                  to put your face on it.
                </span>
              </p>
            )}
          </div>

          <div className="card flex flex-col gap-2.75 rounded-3xl! p-6">
            <h2 className="mt-0 mb-1 font-display text-base font-extrabold text-ink">Download &amp; print</h2>
            <Button size="none" shape="rounded" disabled={!!busy} onClick={() => void download("front")} className="px-4.5 py-3.5">
              <Icon name="download" size={18} />
              {busy === "front" ? "Creating image…" : "Download front (PNG)"}
            </Button>
            <Button
              variant="outline"
              size="none"
              shape="rounded"
              disabled={!!busy}
              onClick={() => void download("both")}
              className="px-4.5 py-3.25"
            >
              <Icon name="download" size={18} />
              {busy === "both" ? "Creating image…" : "Download front & back (PNG)"}
            </Button>
            <Button variant="outline" size="none" shape="rounded" onClick={() => window.print()} className="px-4.5 py-3.25">
              <Icon name="print" size={18} />
              Print at card size
            </Button>
            <p className="m-0 text-[12px] leading-relaxed font-semibold text-soft">
              Print at 100% scale (not “fit to page”) for a true 85.6 × 54 mm card.
            </p>
            <Link
              to={`/verify/student/${card.verifyCode}`}
              className="mt-1 inline-flex items-center gap-1.5 text-[13px] font-extrabold text-brand hover:text-teal"
            >
              <Icon name="verified" size={17} />
              Open the public verification page
            </Link>
          </div>
        </div>
      </div>

      {/* Full-size copy of both faces: the source of the PNG files and the only thing that prints. Kept off-screen. */}
      <div className="sid-sheet-wrap" aria-hidden="true">
        <div ref={sheetRef} className="sid-sheet">
          <StudentIdFront ref={frontRef} card={card} course={course} />
          <StudentIdBack card={card} verifyUrl={verifyUrl} />
        </div>
      </div>
    </LearnerPage>
  );
};

const NotEligible = () => (
  <LearnerPage title="Student ID" subtitle={SUBTITLE}>
    <EmptyCard
      icon="badge"
      title="Get your Student ID"
      action={
        <div className="flex flex-wrap justify-center gap-3">
          <Link to="/courses" className="btn btn-primary px-6.5 py-3.5 text-[14.5px]">
            Browse courses
          </Link>
          <Link to="/pricing" className="btn btn-outline px-6.5 py-3.5 text-[14.5px]">
            See Pro plans
          </Link>
        </div>
      }
    >
      Buy a course or go Pro, and your personal Student Learning Pass appears here, ready to download and print.
    </EmptyCard>
  </LearnerPage>
);

/** /student-id — the signed-in student's ID card (F-011): preview, flip, PNG download, print. */
const StudentId = () => {
  usePageTitle("Student ID");
  const card = useStudentId();
  // NOT_FOUND is the normal answer for a student without a purchased course or Pro
  if (isApiError(card.error) && card.error.code === API_ERROR_CODES.notFound) return <NotEligible />;
  return (
    <QueryStatus query={card} className="min-h-[60vh] bg-page">
      {(data) => <StudentIdView key={data.studentId} card={data} />}
    </QueryStatus>
  );
};

export default StudentId;
