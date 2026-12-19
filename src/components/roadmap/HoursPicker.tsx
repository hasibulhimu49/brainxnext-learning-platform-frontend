import { HOURS_OPTIONS } from "@/constants/career";
import { useCareerStore } from "@/stores/careerStore";

/** Hours a week for the career plan (F-015); the same choices as the quiz. */
const HoursPicker = ({ label = "Hours a week" }: { label?: string }) => {
  const hours = useCareerStore((s) => s.hours);
  const setHours = useCareerStore((s) => s.setHours);
  return (
    <div className="flex flex-col gap-1.75">
      <span className="text-[12px] font-extrabold tracking-[0.06em] text-soft uppercase">{label}</span>
      <span className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={label}>
        {HOURS_OPTIONS.map((o) => (
          <button
            key={o.hours}
            type="button"
            role="radio"
            aria-checked={hours === o.hours}
            data-active={hours === o.hours}
            onClick={() => setHours(o.hours)}
            className="filter-chip bg-surface2! px-3.5 py-2 text-xs data-[active=true]:bg-[linear-gradient(135deg,#1B6FD0,#0E97B0)]!"
          >
            {o.label}
          </button>
        ))}
      </span>
    </div>
  );
};

export default HoursPicker;
