import { Link } from "react-router-dom";
import Icon from "@/components/common/Icon";
import SectionHeading from "@/components/common/SectionHeading";

const STEPS = [
  {
    icon: "explore",
    title: "Find your direction",
    text: "Answer 8 quick questions about what you enjoy. We suggest the careers that fit, and tell you why.",
    to: "/paths/find",
    cta: "Take the quiz",
  },
  {
    icon: "route",
    title: "Follow a clear roadmap",
    text: "See what the job is like, skip what you already know, and get a plan that fits your week.",
    to: "/paths",
    cta: "Browse roadmaps",
  },
  {
    icon: "forum",
    title: "Get ready for interviews",
    text: "Practise the questions each job asks and check your answers against the key points.",
    to: "/paths",
    cta: "Pick a roadmap",
  },
] as const;

/** Home page section (F-015): help for final-year students and people thinking of switching careers. */
const CareerHelpSection = () => (
  <section id="career" className="bg-surface2 px-4.5 py-14 sm:px-6 sm:py-22">
    <div className="mx-auto max-w-310">
      <SectionHeading
        icon="explore"
        eyebrow="CAREER COMPASS"
        title="Final year, not sure"
        highlight="what's next?"
        lead="Or a few years into a job and thinking of switching? You're not alone, and you don't have to figure it out by yourself."
        className="mb-11"
      />
      <ol className="m-0 grid list-none grid-cols-1 gap-4.5 p-0 min-[900px]:grid-cols-3">
        {STEPS.map((s, i) => (
          <li key={s.title} className="card flex flex-col gap-3 px-6 py-7">
            <span className="flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-[15px] bg-chip text-brand">
                <Icon name={s.icon} size={25} />
              </span>
              <span className="text-[12px] font-extrabold tracking-[0.1em] text-soft">STEP {i + 1}</span>
            </span>
            <h3 className="m-0 font-display text-lg font-bold text-ink">{s.title}</h3>
            <p className="m-0 text-sm leading-relaxed text-muted">{s.text}</p>
            <Link to={s.to} className="mt-auto inline-flex w-max items-center gap-1 text-[13.5px] font-extrabold text-brand">
              {s.cta}
              <Icon name="arrow_forward" size={16} />
            </Link>
          </li>
        ))}
      </ol>
    </div>
  </section>
);

export default CareerHelpSection;
