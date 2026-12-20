import CareerListField from "@/components/admin/roadmap-editor/CareerListField";
import { FieldError } from "@/components/common/FormFeedback";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CAREER_LIMITS } from "@/constants/career";
import type { CareerFaq } from "@/types/path";

type Message = { message?: string } | undefined;

interface FaqsFieldProps {
  value: CareerFaq[];
  onChange: (v: CareerFaq[]) => void;
  errors?: ({ question?: Message; answer?: Message } | undefined)[] & { message?: string };
}

const newId = () => `f-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

/** The roadmap's "Common questions" (F-016): the worries people have about the career, each with an answer. */
const FaqsField = ({ value, onChange, errors }: FaqsFieldProps) => (
  <CareerListField
    id="career-faqs"
    title="Common questions"
    noun="common question"
    max={CAREER_LIMITS.faqs}
    empty={'No questions yet. Learners see "Common questions" on the roadmap page once there is at least one.'}
    value={value}
    onChange={onChange}
    create={() => ({ id: newId(), question: "", answer: "" })}
    focusId={(i) => `faq-q-${i}`}
    error={errors?.message}
  >
    {(f, i, edit) => ({
      head: (
        <>
          <Label htmlFor={`faq-q-${i}`}>Common question {i + 1}</Label>
          <Input
            id={`faq-q-${i}`}
            value={f.question}
            placeholder="e.g. Do I need a CSE degree?"
            aria-invalid={!!errors?.[i]?.question || undefined}
            onChange={(ev) => edit({ question: ev.target.value })}
          />
          <FieldError message={errors?.[i]?.question?.message} />
        </>
      ),
      body: (
        <div className="flex flex-col gap-1.75">
          <Label htmlFor={`faq-a-${i}`}>Answer {i + 1}</Label>
          <Textarea
            id={`faq-a-${i}`}
            rows={3}
            value={f.answer}
            placeholder="An honest answer in plain words. No promises."
            aria-invalid={!!errors?.[i]?.answer || undefined}
            onChange={(ev) => edit({ answer: ev.target.value })}
          />
          <FieldError message={errors?.[i]?.answer?.message} />
        </div>
      ),
    })}
  </CareerListField>
);

export default FaqsField;
