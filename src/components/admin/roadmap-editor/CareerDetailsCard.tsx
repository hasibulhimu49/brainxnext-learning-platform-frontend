import { useState } from "react";
import { Controller, type Control, type FieldError as RhfFieldError, type FieldErrors, type UseFormRegister } from "react-hook-form";
import EditorCard from "@/components/admin/course-editor/EditorCard";
import FaqsField from "@/components/admin/roadmap-editor/FaqsField";
import InterviewQuestionsField from "@/components/admin/roadmap-editor/InterviewQuestionsField";
import ProjectsField from "@/components/admin/roadmap-editor/ProjectsField";
import { FieldError } from "@/components/common/FormFeedback";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  CAREER_DEMANDS,
  CAREER_LIMITS,
  CAREER_TRAITS,
  DEMAND_LABELS,
  SALARY_LEVELS,
  TRAIT_LABELS,
  WORK_MODE_LABELS,
  WORK_MODES,
} from "@/constants/career";
import type { RoadmapDetailsValues } from "@/schemas/roadmap";
import type { NumberRange } from "@/types/path";

interface CareerProps {
  control: Control<RoadmapDetailsValues>;
  register: UseFormRegister<RoadmapDetailsValues>;
  errors: FieldErrors<RoadmapDetailsValues>;
}

const chip =
  "filter-chip bg-surface2! px-3.5 py-2 text-xs disabled:opacity-45 data-[active=true]:bg-[linear-gradient(135deg,#1B6FD0,#0E97B0)]!";

/** "25,000" → 25000; blank → NaN, so a half-filled range fails validation instead of guessing. */
const toNumber = (s: string) => (s.trim() === "" ? Number.NaN : Number(s.replace(/[,\s]/g, "")));
const toText = (n: number | undefined) => (n === undefined || Number.isNaN(n) ? "" : String(n));

/** The message of a range: its own (min above max) or one of its two fields. */
const rangeMessage = (e: unknown) => {
  const err = e as (RhfFieldError & { min?: RhfFieldError; max?: RhfFieldError }) | undefined;
  return err?.message ?? err?.min?.message ?? err?.max?.message;
};

interface RangeProps {
  id: string;
  label: string;
  unit: string;
  value: NumberRange | null;
  onChange: (v: NumberRange | null) => void;
  error?: string;
}

/** Two number fields for a min–max range; both blank means no range (null). */
const RangeFields = ({ id, label, unit, value, onChange, error }: RangeProps) => {
  const [text, setText] = useState({ min: toText(value?.min), max: toText(value?.max) });
  const edit = (key: "min" | "max", v: string) => {
    const next = { ...text, [key]: v };
    setText(next);
    onChange(next.min.trim() === "" && next.max.trim() === "" ? null : { min: toNumber(next.min), max: toNumber(next.max) });
  };
  return (
    <fieldset className="m-0 flex min-w-0 flex-col gap-1.75 border-0 p-0">
      <legend className="field-label mb-1.75 p-0">
        {label} <span className="font-semibold text-soft">({unit})</span>
      </legend>
      <div className="flex items-center gap-2">
        <Input
          id={`${id}-min`}
          inputMode="numeric"
          aria-label={`${label}: from`}
          placeholder="From"
          aria-invalid={!!error || undefined}
          value={text.min}
          onChange={(e) => edit("min", e.target.value)}
        />
        <span className="text-soft" aria-hidden="true">
          –
        </span>
        <Input
          id={`${id}-max`}
          inputMode="numeric"
          aria-label={`${label}: to`}
          placeholder="To"
          aria-invalid={!!error || undefined}
          value={text.max}
          onChange={(e) => edit("max", e.target.value)}
        />
      </div>
      <FieldError message={error} />
    </fieldset>
  );
};

/** F-014: what the career is like (shown on the roadmap page) and which quiz answers it matches. Everything is optional. */
const CareerDetailsCard = ({ control, register, errors }: CareerProps) => {
  const e = errors.career;
  return (
    <EditorCard title="Career">
      <p className="m-0 -mt-1.5 text-[12.5px] leading-relaxed font-semibold text-muted">
        Shown as "About this career" on the roadmap page. Pick quiz traits so the career quiz can suggest this roadmap. Leave it all blank
        to hide it.
      </p>

      <div className="grid grid-cols-1 gap-4 min-[861px]:grid-cols-2">
        <div className="flex flex-col gap-1.75">
          <Label htmlFor="career-day">What the work is like day to day</Label>
          <Textarea
            id="career-day"
            rows={5}
            placeholder="A typical day, in plain words"
            aria-invalid={!!e?.dayToDay || undefined}
            {...register("career.dayToDay")}
          />
          <FieldError message={e?.dayToDay?.message} />
        </div>

        <div className="flex flex-col gap-4">
          <Controller
            control={control}
            name="career.demand"
            render={({ field }) => (
              <div className="flex flex-col gap-1.75">
                <span className="field-label">Demand</span>
                <span className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Demand">
                  {[null, ...CAREER_DEMANDS].map((d) => (
                    <button
                      key={d ?? "none"}
                      type="button"
                      role="radio"
                      aria-checked={field.value === d}
                      data-active={field.value === d}
                      onClick={() => field.onChange(d)}
                      className={chip}
                    >
                      {d ? DEMAND_LABELS[d].replace(" demand", "") : "Not set"}
                    </button>
                  ))}
                </span>
              </div>
            )}
          />
          <Controller
            control={control}
            name="career.workModes"
            render={({ field }) => (
              <div className="flex flex-col gap-1.75">
                <span className="field-label" id="career-modes">
                  Ways of working
                </span>
                <span className="flex flex-wrap gap-1.5" role="group" aria-labelledby="career-modes">
                  {WORK_MODES.map((m) => {
                    const on = field.value.includes(m);
                    return (
                      <button
                        key={m}
                        type="button"
                        aria-pressed={on}
                        data-active={on}
                        onClick={() =>
                          field.onChange(
                            on ? field.value.filter((x) => x !== m) : WORK_MODES.filter((x) => x === m || field.value.includes(x))
                          )
                        }
                        className={chip}
                      >
                        {WORK_MODE_LABELS[m]}
                      </button>
                    );
                  })}
                </span>
              </div>
            )}
          />
          <Controller
            control={control}
            name="career.jobReadyMonths"
            render={({ field }) => (
              <RangeFields
                id="career-months"
                label="Time to job-ready"
                unit="months"
                value={field.value}
                onChange={field.onChange}
                error={rangeMessage(e?.jobReadyMonths)}
              />
            )}
          />
        </div>
      </div>

      <div className="flex flex-col gap-3 border-t border-line pt-4">
        <div className="grid grid-cols-1 gap-4 min-[861px]:grid-cols-3">
          {SALARY_LEVELS.map(([level, label]) => (
            <Controller
              key={level}
              control={control}
              name={`career.salary.${level}`}
              render={({ field }) => (
                <RangeFields
                  id={`career-salary-${level}`}
                  label={`${label} salary`}
                  unit="৳ / month"
                  value={field.value}
                  onChange={field.onChange}
                  error={rangeMessage(e?.salary?.[level])}
                />
              )}
            />
          ))}
        </div>
        <div className="flex flex-col gap-1.75">
          <Label htmlFor="career-source">Where the salary figures come from</Label>
          <Input
            id="career-source"
            placeholder="e.g. Our survey of 120 job posts, Dec 2026"
            aria-invalid={!!e?.salarySource || undefined}
            {...register("career.salarySource")}
          />
          <FieldError message={e?.salarySource?.message} />
          <span className="text-xs font-semibold text-soft">Salary is shown to learners only together with its source.</span>
        </div>
      </div>

      <Controller
        control={control}
        name="career.traits"
        render={({ field }) => {
          const full = field.value.length >= CAREER_LIMITS.traits;
          return (
            <div className="flex flex-col gap-1.75 border-t border-line pt-4">
              <span className="field-label" id="career-traits">
                Quiz traits <span className="font-semibold text-soft">(up to {CAREER_LIMITS.traits})</span>
              </span>
              <span className="flex flex-wrap gap-1.5" role="group" aria-labelledby="career-traits">
                {CAREER_TRAITS.map((t) => {
                  const on = field.value.includes(t);
                  return (
                    <button
                      key={t}
                      type="button"
                      aria-pressed={on}
                      data-active={on}
                      disabled={!on && full}
                      title={TRAIT_LABELS[t].hint}
                      onClick={() => field.onChange(on ? field.value.filter((x) => x !== t) : [...field.value, t])}
                      className={chip}
                    >
                      {TRAIT_LABELS[t].label}
                      <span className="font-semibold opacity-75"> · {TRAIT_LABELS[t].hint}</span>
                    </button>
                  );
                })}
              </span>
              <FieldError message={e?.traits?.message} />
              <span className="text-xs font-semibold text-soft">Without traits, the career quiz never suggests this roadmap.</span>
            </div>
          );
        }}
      />
      <Controller
        control={control}
        name="career.interview"
        render={({ field }) => (
          <InterviewQuestionsField
            value={field.value}
            onChange={field.onChange}
            errors={e?.interview as Parameters<typeof InterviewQuestionsField>[0]["errors"]}
          />
        )}
      />
      <Controller
        control={control}
        name="career.faqs"
        render={({ field }) => (
          <FaqsField value={field.value} onChange={field.onChange} errors={e?.faqs as Parameters<typeof FaqsField>[0]["errors"]} />
        )}
      />
      <Controller
        control={control}
        name="career.projects"
        render={({ field }) => (
          <ProjectsField
            value={field.value}
            onChange={field.onChange}
            errors={e?.projects as Parameters<typeof ProjectsField>[0]["errors"]}
          />
        )}
      />
    </EditorCard>
  );
};

export default CareerDetailsCard;
