import Icon from "@/components/common/Icon";
import type { CareerFaq } from "@/types/path";

/** "Common questions" on a roadmap page (F-016): the worries people have about this career, answered. */
const CareerFaqs = ({ faqs }: { faqs: CareerFaq[] }) => (
  <section aria-labelledby="faqs-heading" className="card flex flex-col gap-4 p-6 sm:p-7">
    <div className="flex flex-col gap-1.5">
      <span className="text-[12px] font-extrabold tracking-[0.08em] text-soft">BEFORE YOU DECIDE</span>
      <h2 id="faqs-heading" className="m-0 font-display text-xl font-extrabold text-ink">
        Common questions
      </h2>
    </div>
    <div className="flex flex-col gap-2.5">
      {faqs.map((f) => (
        <details key={f.id} className="group rounded-2xl border border-line bg-surface2">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4.5 py-3.5 text-[14.5px] leading-snug font-extrabold text-ink [&::-webkit-details-marker]:hidden">
            {f.question}
            <Icon name="expand_more" size={20} className="flex-none text-soft transition-transform group-open:rotate-180" />
          </summary>
          <p className="m-0 max-w-200 px-4.5 pb-4 text-[14px] leading-relaxed text-muted">{f.answer}</p>
        </details>
      ))}
    </div>
  </section>
);

export default CareerFaqs;
