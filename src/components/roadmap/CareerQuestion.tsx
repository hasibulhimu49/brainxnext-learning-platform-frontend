import { useEffect, useRef } from "react";
import Icon from "@/components/common/Icon";
import type { QuizQuestion } from "@/constants/career";

interface CareerQuestionProps {
  question: QuizQuestion;
  /** 0-based */
  index: number;
  total: number;
  onAnswer: (option: number) => void;
  onBack: () => void;
}

/** One question of the career quiz (F-014): progress, the question, its options as large buttons. */
const CareerQuestion = ({ question, index, total, onAnswer, onBack }: CareerQuestionProps) => {
  const heading = useRef<HTMLHeadingElement>(null);
  // a new question: move focus to it, so keyboard and screen-reader users start there
  useEffect(() => {
    if (index > 0) heading.current?.focus();
  }, [index]);

  return (
    <div className="card flex flex-col gap-5 p-6 sm:p-8">
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-3">
          <span className="text-[12.5px] font-extrabold text-brand">
            Question {index + 1} of {total}
          </span>
          {index > 0 && (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1 border-0 bg-transparent p-0 text-[13px] font-bold text-soft hover:text-brand"
            >
              <Icon name="arrow_back" size={16} />
              Back
            </button>
          )}
        </div>
        <span
          role="progressbar"
          aria-label="Quiz progress"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={index}
          className="h-2 overflow-hidden rounded-full bg-chip"
        >
          <span
            className="block h-full rounded-full bg-[linear-gradient(90deg,#1B6FD0,#0E97B0)] transition-[width] duration-300 motion-reduce:transition-none"
            style={{ width: `${(index / total) * 100}%` }}
          />
        </span>
      </div>

      <h2 ref={heading} tabIndex={-1} className="m-0 font-display text-[clamp(20px,2.6vw,24px)] font-extrabold text-ink outline-none">
        {question.title}
      </h2>

      <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
        {question.options.map((o, i) => (
          <li key={o.label}>
            <button
              type="button"
              onClick={() => onAnswer(i)}
              className="flex w-full items-center justify-between gap-3 rounded-2xl border-[1.5px] border-line bg-surface px-4.5 py-4 text-left text-[14.5px] font-bold text-ink transition-colors hover:border-brand hover:bg-chip"
            >
              {o.label}
              <Icon name="chevron_right" size={20} className="flex-none text-soft" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default CareerQuestion;
