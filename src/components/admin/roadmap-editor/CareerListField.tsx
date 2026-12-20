import type { ReactNode } from "react";
import { FieldError } from "@/components/common/FormFeedback";
import Icon from "@/components/common/Icon";
import { Button } from "@/components/ui/button";

const iconBtn = "icon-btn h-8.5! w-8.5! text-muted disabled:opacity-40";

interface CareerListFieldProps<T extends { id: string }> {
  /** id of the heading, e.g. "career-faqs" */
  id: string;
  title: string;
  /** singular, lower case: "question", "project" */
  noun: string;
  max: number;
  empty: string;
  value: T[];
  onChange: (v: T[]) => void;
  /** a new blank item */
  create: () => T;
  /** id of the field to focus in a newly added item */
  focusId: (index: number) => string;
  error?: string;
  /** the item's fields; the first column next to the move and delete buttons */
  children: (item: T, index: number, edit: (patch: Partial<T>) => void) => { head: ReactNode; body?: ReactNode };
}

/** An editable list in the Career card (F-016): add, reorder and delete, with the items' fields supplied by the caller. */
const CareerListField = <T extends { id: string }>({
  id,
  title,
  noun,
  max,
  empty,
  value,
  onChange,
  create,
  focusId,
  error,
  children,
}: CareerListFieldProps<T>) => {
  const move = (i: number, by: -1 | 1) => {
    const next = [...value];
    const [item] = next.splice(i, 1);
    if (item) next.splice(i + by, 0, item);
    onChange(next);
  };
  return (
    <div className="flex flex-col gap-3 border-t border-line pt-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="field-label" id={id}>
          {title}{" "}
          <span className="font-semibold text-soft">
            ({value.length}/{max})
          </span>
        </span>
        <Button
          variant="outline"
          size="none"
          disabled={value.length >= max}
          onClick={() => {
            onChange([...value, create()]);
            requestAnimationFrame(() => document.getElementById(focusId(value.length))?.focus());
          }}
          className="px-3.5 py-2 text-[12.5px] disabled:opacity-45"
        >
          <Icon name="add" size={16} />
          Add {noun}
        </Button>
      </div>
      <FieldError message={error} />
      {value.length === 0 && <p className="m-0 text-xs font-semibold text-soft">{empty}</p>}
      <ol className="m-0 flex list-none flex-col gap-3 p-0" aria-labelledby={id}>
        {value.map((item, i) => {
          const { head, body } = children(item, i, (patch) => onChange(value.map((x, j) => (j === i ? { ...x, ...patch } : x))));
          return (
            <li key={item.id} className="flex flex-col gap-3 rounded-2xl border border-line bg-surface2 p-4">
              <div className="flex items-start gap-2">
                <div className="flex min-w-0 flex-1 flex-col gap-1.75">{head}</div>
                <div className="mt-6.5 flex flex-none gap-1">
                  <button
                    type="button"
                    className={iconBtn}
                    aria-label={`Move ${noun} ${i + 1} up`}
                    disabled={i === 0}
                    onClick={() => move(i, -1)}
                  >
                    <Icon name="arrow_upward" size={17} />
                  </button>
                  <button
                    type="button"
                    className={iconBtn}
                    aria-label={`Move ${noun} ${i + 1} down`}
                    disabled={i === value.length - 1}
                    onClick={() => move(i, 1)}
                  >
                    <Icon name="arrow_downward" size={17} />
                  </button>
                  <button
                    type="button"
                    className={`${iconBtn} hover:text-danger`}
                    aria-label={`Delete ${noun} ${i + 1}`}
                    onClick={() => onChange(value.filter((_, j) => j !== i))}
                  >
                    <Icon name="delete" size={17} />
                  </button>
                </div>
              </div>
              {body}
            </li>
          );
        })}
      </ol>
    </div>
  );
};

export default CareerListField;
