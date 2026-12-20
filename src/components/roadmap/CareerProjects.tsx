import Icon from "@/components/common/Icon";
import { ROADMAP_LEVELS } from "@/schemas/roadmap";
import type { CareerProject } from "@/types/path";

/** "Projects to build" on a roadmap page (F-016): portfolio ideas, easiest first. Nothing is submitted. */
const CareerProjects = ({ projects }: { projects: CareerProject[] }) => {
  const ordered = [...projects].sort((a, b) => ROADMAP_LEVELS.indexOf(a.level) - ROADMAP_LEVELS.indexOf(b.level));
  return (
    <section aria-labelledby="projects-heading" className="card flex flex-col gap-4 p-6 sm:p-7">
      <div className="flex flex-col gap-1.5">
        <span className="text-[12px] font-extrabold tracking-[0.08em] text-soft">FOR YOUR PORTFOLIO</span>
        <h2 id="projects-heading" className="m-0 font-display text-xl font-extrabold text-ink">
          Projects to build
        </h2>
        <p className="m-0 max-w-200 text-[14px] leading-relaxed text-muted">
          Courses teach you; projects prove it. Build these as you go, and you&apos;ll have something to show when you apply.
        </p>
      </div>
      <ul className="m-0 grid list-none grid-cols-1 gap-3 p-0 min-[760px]:grid-cols-3">
        {ordered.map((p) => (
          <li key={p.id} className="flex flex-col gap-2.5 rounded-2xl border border-line bg-surface2 p-4.5">
            <span className="flex items-center gap-1.5 text-[11.5px] font-extrabold tracking-[0.06em] text-brand uppercase">
              <Icon name="construction" size={16} />
              {p.level}
            </span>
            <h3 className="m-0 font-display text-[16px] leading-tight font-extrabold text-ink">{p.title}</h3>
            <p className="m-0 text-[13.5px] leading-relaxed text-muted">{p.summary}</p>
            {p.skills.length > 0 && (
              <ul className="m-0 mt-auto flex list-none flex-wrap gap-1.5 p-0 pt-1" aria-label={`Skills practised in ${p.title}`}>
                {p.skills.map((s) => (
                  <li key={s} className="rounded-full bg-chip px-2.5 py-1 text-[11.5px] font-extrabold text-brand">
                    {s}
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
};

export default CareerProjects;
