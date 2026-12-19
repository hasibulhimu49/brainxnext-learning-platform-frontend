import { Link } from "react-router-dom";
import Icon from "@/components/common/Icon";
import { usePathSteps } from "@/hooks/usePathSteps";
import { MATCH_LABELS, weeksAt, type CareerMatch } from "@/lib/careerMatch";
import { cn, plural } from "@/lib/utils";

const STRENGTH_STYLES = {
  strong: "bg-success/12 text-success",
  good: "bg-chip text-brand",
  weak: "bg-surface2 text-muted",
} as const;

/** One suggested roadmap on the quiz result (F-014): why it fits, and how long it takes at the chosen pace. */
const CareerMatchCard = ({ match, hours, rank }: { match: CareerMatch; hours: number | null; rank: number }) => {
  const { path, strength, reasons } = match;
  const { totalHours } = usePathSteps(path);
  return (
    <article className="card flex flex-col gap-4 p-6" aria-labelledby={`match-${path.id}`}>
      <div className="flex items-center gap-3.5">
        <span className="flex h-13 w-13 flex-none items-center justify-center rounded-[16px] shadow-card" style={{ background: path.grad }}>
          <Icon name={path.icon} size={26} className="text-white" />
        </span>
        <span className="flex min-w-0 flex-col gap-1">
          <span className="text-[11.5px] font-extrabold tracking-[0.08em] text-soft">#{rank}</span>
          <h3 id={`match-${path.id}`} className="m-0 font-display text-[19px] leading-tight font-extrabold text-ink">
            {path.title}
          </h3>
        </span>
        <span className={cn("ml-auto rounded-full px-3 py-1.25 text-[12px] font-extrabold whitespace-nowrap", STRENGTH_STYLES[strength])}>
          {MATCH_LABELS[strength]}
        </span>
      </div>

      <p className="m-0 text-[13.5px] leading-relaxed text-muted">{path.tagline}</p>

      {reasons.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <span className="text-[12px] font-extrabold tracking-[0.06em] text-soft">BECAUSE YOU SAID</span>
          <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
            {reasons.map((r) => (
              <li key={r} className="flex items-start gap-2 text-[13.5px] leading-snug font-semibold text-ink">
                <Icon name="check_circle" size={17} className="mt-px flex-none text-success" />“{r}”
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3.5">
        <span className="flex items-center gap-1.5 text-[12.5px] font-bold text-muted">
          <Icon name="schedule" size={16} />
          {hours && totalHours > 0
            ? `About ${plural(weeksAt(totalHours, hours), "week")} of courses at ${hours} hours a week`
            : `~${totalHours} hours of courses`}
        </span>
        <Link to={`/paths/${path.id}`} className="btn btn-primary rounded-xl px-4.5 py-2.5 text-[13px]">
          Open roadmap
          <Icon name="arrow_forward" size={16} />
        </Link>
      </div>
    </article>
  );
};

export default CareerMatchCard;
