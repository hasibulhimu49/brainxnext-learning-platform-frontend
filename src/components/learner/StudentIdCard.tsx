import { QRCodeSVG } from "qrcode.react";
import type { Ref } from "react";
import logo from "@/assets/images/logo.jpg";
import { SITE_HOST, SUPPORT_EMAIL } from "@/constants/social";
import { formatShortDate } from "@/lib/dates";
import { initialsOf } from "@/lib/studentId";
import type { StudentIdCard, StudentIdCourse } from "@/types/account";

/*
 * The two faces of the Student Learning Pass (CR80 credit-card ratio).
 * Every size inside a face is in `cqw` (1% of the face's width), so the same markup is the on-screen
 * preview, the 1013 × 638 px PNG and the 85.6 mm print. Colours are fixed (not theme tokens) so the
 * card looks the same in light and dark mode and on paper.
 */

const FACE = "sid-face relative aspect-[1013/638] w-full [container-type:inline-size]";
const LABEL = "text-[1.75cqw] leading-none font-extrabold tracking-[0.14em] uppercase";

export const StudentIdFront = ({
  card,
  course,
  ref,
}: {
  card: StudentIdCard;
  /** the course printed on the card; ignored for all-access (Pro) members */
  course: StudentIdCourse | null;
  ref?: Ref<HTMLDivElement>;
}) => {
  const since = card.allAccess?.since ?? course?.enrolledAt ?? card.issuedAt;
  return (
    <div ref={ref} className={FACE}>
      <div className="absolute inset-0 flex flex-col overflow-hidden rounded-[3.6cqw] bg-[linear-gradient(135deg,#061226_0%,#0B2545_58%,#0E3A66_100%)] p-[5cqw] font-sans text-white">
        <span className="absolute inset-x-0 top-0 h-[1.2cqw] bg-[linear-gradient(90deg,#1B6FD0,#0E97B0)]" />
        <div className="flex items-center gap-[2cqw]">
          <img src={logo} alt="" className="h-[8cqw] w-[8cqw] flex-none rounded-full object-cover" />
          <span className="font-display text-[3.7cqw] leading-none font-extrabold tracking-[-0.01em]">BrainXNext</span>
          <span className={`ml-auto rounded-full border border-[#F7C948]/45 px-[2cqw] py-[1.1cqw] text-[#F7C948] ${LABEL}`}>
            Student Learning Pass
          </span>
        </div>

        <div className="mt-[4cqw] flex min-h-0 items-start gap-[4cqw]">
          {card.photo ? (
            <img
              src={card.photo}
              alt=""
              className="h-[25cqw] w-[25cqw] flex-none rounded-[2.6cqw] border-[0.4cqw] border-white/25 object-cover"
            />
          ) : (
            <span className="flex h-[25cqw] w-[25cqw] flex-none items-center justify-center rounded-[2.6cqw] border-[0.4cqw] border-white/25 bg-[linear-gradient(135deg,#1B6FD0,#0E97B0)] font-display text-[9cqw] leading-none font-extrabold">
              {initialsOf(card.name)}
            </span>
          )}
          <div className="flex min-w-0 flex-1 flex-col gap-[2.4cqw] pt-[0.6cqw]">
            <span className="line-clamp-2 font-display text-[5cqw] leading-[1.12] font-extrabold tracking-[-0.01em]">{card.name}</span>
            <span className="flex flex-col gap-[1.2cqw]">
              <span className={`text-[#9DB8D9] ${LABEL}`}>{card.allAccess ? "Membership" : "Course"}</span>
              <span className="line-clamp-2 text-[2.9cqw] leading-[1.25] font-bold">
                {card.allAccess ? "All-Access Member" : (course?.title ?? "Course member")}
              </span>
            </span>
          </div>
        </div>

        <div className="mt-auto flex items-end justify-between gap-[3cqw]">
          <span className="flex flex-col gap-[1.2cqw]">
            <span className={`text-[#9DB8D9] ${LABEL}`}>Student ID</span>
            <span className="font-mono text-[3.3cqw] leading-none font-bold tracking-[0.04em]">{card.studentId}</span>
          </span>
          <span className="flex flex-col items-end gap-[1.2cqw]">
            <span className={`text-[#9DB8D9] ${LABEL}`}>{card.allAccess ? "Member since" : "Enrolled"}</span>
            <span className="text-[2.7cqw] leading-none font-bold">{formatShortDate(since)}</span>
          </span>
        </div>
      </div>
    </div>
  );
};

export const StudentIdBack = ({ card, verifyUrl }: { card: StudentIdCard; verifyUrl: string }) => (
  <div className={FACE}>
    <div className="absolute inset-0 flex flex-col overflow-hidden rounded-[3.6cqw] border-[0.25cqw] border-[#D5DFEC] bg-white font-sans text-[#0B1B33]">
      <div className="flex min-h-0 flex-1 items-center gap-[4.5cqw] px-[5cqw]">
        <span className="flex h-[30cqw] w-[30cqw] flex-none rounded-[1.6cqw] border-[0.25cqw] border-[#D5DFEC] bg-white p-[1.6cqw]">
          <QRCodeSVG value={verifyUrl} level="M" marginSize={0} title="Verification QR code" className="h-full w-full" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-[2.2cqw]">
          <span className={`text-[#1B6FD0] ${LABEL}`}>Scan to verify</span>
          <span className="text-[2.35cqw] leading-[1.45] font-semibold text-[#3A4B63]">
            This virtual ID confirms course enrollment at BrainXNext and is for platform use only.
          </span>
          <span className="flex flex-col gap-[0.9cqw] text-[2.25cqw] leading-none font-bold">
            <span>{SUPPORT_EMAIL}</span>
            <span>{SITE_HOST}</span>
          </span>
        </div>
      </div>
      <div className="flex items-center justify-between bg-[#061226] px-[5cqw] py-[2.6cqw] text-white">
        <span className="font-mono text-[2.5cqw] leading-none font-bold tracking-[0.04em]">{card.studentId}</span>
        <span className="text-[2.1cqw] leading-none font-bold text-[#9DB8D9]">Issued {formatShortDate(card.issuedAt)}</span>
      </div>
    </div>
  </div>
);
