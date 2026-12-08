import type { ReactNode } from "react";
import { useParams } from "react-router-dom";
import { API_ERROR_CODES, errorMessage, isApiError } from "@/api/envelope";
import HeroBand from "@/components/common/HeroBand";
import Icon from "@/components/common/Icon";
import { LoadingState } from "@/components/common/QueryStatus";
import usePageTitle from "@/hooks/usePageTitle";
import { formatDate } from "@/lib/dates";
import { useStudentIdCheck } from "@/queries/account";
import { studentIdCodeSchema } from "@/schemas/account";
import type { StudentIdStatus, StudentIdVerification } from "@/types/account";

const STATUS: Record<StudentIdStatus, { label: string; icon: string; text: string; ring: string; tone: string }> = {
  active: {
    label: "Active",
    icon: "verified",
    text: "This pass is genuine and the student is currently enrolled.",
    ring: "border-success/35 bg-success/12",
    tone: "text-success",
  },
  completed: {
    label: "Completed",
    icon: "task_alt",
    text: "This pass is genuine. The student has finished every course on it.",
    ring: "border-brand/35 bg-brand/10",
    tone: "text-brand",
  },
  inactive: {
    label: "Inactive",
    icon: "block",
    text: "This pass is genuine, but the student is not currently enrolled.",
    ring: "border-amber/40 bg-amber/12",
    tone: "text-amber",
  },
};

const Fact = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex flex-col gap-1">
    <dt className="text-[11px] font-extrabold tracking-[0.12em] text-soft">{label}</dt>
    <dd className="m-0 text-[15px] font-extrabold wrap-break-word text-ink">{children}</dd>
  </div>
);

const Result = ({ pass }: { pass: StudentIdVerification }) => {
  const status = STATUS[pass.status];
  return (
    <div className="card flex flex-col gap-5.5 rounded-3xl! p-5.5 sm:p-7">
      <div role="status" className="flex items-start gap-3.5">
        <span className={`flex h-11 w-11 flex-none items-center justify-center rounded-full border ${status.ring}`}>
          <Icon name={status.icon} size={24} className={status.tone} />
        </span>
        <span className="flex min-w-0 flex-col gap-1">
          <span className="font-display text-[17px] font-extrabold text-ink">
            Student pass: <span className={status.tone}>{status.label}</span>
          </span>
          <span className="text-[13.5px] leading-relaxed font-semibold text-muted">{status.text}</span>
        </span>
      </div>
      <dl className="m-0 grid grid-cols-1 gap-4.5 border-t border-line pt-5 sm:grid-cols-3">
        <Fact label="STUDENT">{pass.name}</Fact>
        <Fact label="STUDENT ID">
          <span className="font-mono">{pass.studentId}</span>
        </Fact>
        <Fact label="ISSUED">{formatDate(pass.issuedAt)}</Fact>
      </dl>
      {(pass.allAccess || pass.courses.length > 0) && (
        <div className="flex flex-col gap-2.5 border-t border-line pt-5">
          <h2 className="m-0 text-[11px] font-extrabold tracking-[0.12em] text-soft">ENROLLED IN</h2>
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {pass.allAccess && (
              <li className="flex items-center gap-2.5 text-[14px] font-bold text-ink">
                <Icon name="all_inclusive" size={18} className="text-brand" />
                All-Access Member (Pro plan)
              </li>
            )}
            {pass.courses.map((c) => (
              <li key={c.title} className="flex items-center gap-2.5 text-[14px] font-bold text-ink">
                <Icon name={c.completed ? "task_alt" : "play_circle"} size={18} className={c.completed ? "text-success" : "text-brand"} />
                <span className="min-w-0 flex-1">{c.title}</span>
                <span className="text-[12px] font-extrabold text-soft">{c.completed ? "Completed" : "In progress"}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

const Invalid = ({ message }: { message: string }) => (
  <div role="alert" className="card flex items-start gap-3.5 rounded-3xl! border-danger/35 p-5.5">
    <span className="flex h-11 w-11 flex-none items-center justify-center rounded-full border border-danger/35 bg-danger/8">
      <Icon name="gpp_bad" size={24} className="text-danger" />
    </span>
    <span className="flex min-w-0 flex-col gap-1">
      <span className="font-display text-[17px] font-extrabold text-ink">No valid student pass</span>
      <span className="text-[13.5px] leading-relaxed font-semibold text-muted">{message}</span>
    </span>
  </div>
);

const NOT_FOUND = "We have no student pass for this link. Scan the QR code on the card again.";

/** /verify/student/:code — public check of a Student Learning Pass (the card's QR code points here). F-011. */
const VerifyStudentId = () => {
  usePageTitle("Verify a student pass");
  const { code = "" } = useParams();
  const parsed = studentIdCodeSchema.safeParse(code);
  // a malformed code never reaches the API
  const lookup = useStudentIdCheck(parsed.success ? parsed.data.toUpperCase() : "");
  const notFound = !parsed.success || (isApiError(lookup.error) && lookup.error.code === API_ERROR_CODES.notFound);

  return (
    <>
      <HeroBand className="pt-16 pb-14" innerClassName="max-w-190 items-center text-center gap-4!">
        <div className="eyebrow-dark">
          <Icon name="badge" size={16} className="text-gold" />
          STUDENT PASS VERIFICATION
        </div>
        <h1 className="m-0 font-display text-[clamp(30px,4.2vw,48px)] leading-[1.06] font-extrabold tracking-[-0.02em]">
          Verify a <span className="text-grad-hero">student pass</span>
        </h1>
        <p className="m-0 max-w-130 text-base leading-relaxed font-semibold text-[#C3D8EF]">
          This page confirms whether a BrainXNext Student Learning Pass is genuine and whether the student is enrolled today.
        </p>
      </HeroBand>

      <section className="bg-page px-4.5 pt-10 pb-22 sm:px-6">
        <div className="mx-auto max-w-205">
          {notFound ? (
            <Invalid message={NOT_FOUND} />
          ) : lookup.isSuccess ? (
            <Result pass={lookup.data} />
          ) : lookup.isError ? (
            <Invalid message={errorMessage(lookup.error)} />
          ) : (
            <LoadingState label="Checking…" />
          )}
        </div>
      </section>
    </>
  );
};

export default VerifyStudentId;
