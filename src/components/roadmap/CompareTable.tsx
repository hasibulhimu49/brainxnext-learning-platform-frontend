import { Link } from "react-router-dom";
import Icon from "@/components/common/Icon";
import type { CompareRow } from "@/lib/careerCompare";
import { cn } from "@/lib/utils";
import type { LearningPath } from "@/types/path";

interface CompareTableProps {
  paths: LearningPath[];
  rows: CompareRow[];
  onRemove: (id: string) => void;
}

/**
 * Roadmaps side by side (F-016): one column each, one row per fact. On narrow screens the table scrolls
 * sideways and the row labels stay in place.
 */
const CompareTable = ({ paths, rows, onRemove }: CompareTableProps) => (
  <div
    className="card overflow-x-auto p-0!"
    role="region"
    aria-label="Career comparison"
    // scrollable regions must be reachable by keyboard
    tabIndex={0}
  >
    <table className="w-full border-collapse text-left">
      <caption className="sr-only">{paths.map((p) => p.title).join(" compared with ")}</caption>
      <thead>
        <tr>
          <td className="sticky left-0 z-10 w-24 min-w-24 border-b border-line bg-surface p-3 sm:w-33 sm:min-w-33 sm:p-4" />
          {paths.map((p) => (
            <th key={p.id} scope="col" className="min-w-52.5 border-b border-l border-line p-3 align-top font-normal sm:p-4">
              <div className="flex items-start gap-3">
                <span
                  className="flex h-11 w-11 flex-none items-center justify-center rounded-[14px] shadow-card"
                  style={{ background: p.grad }}
                >
                  <Icon name={p.icon} size={22} className="text-white" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="font-display text-[16.5px] leading-tight font-extrabold text-ink">{p.title}</span>
                  <Link to={`/paths/${p.id}`} className="inline-flex w-max items-center gap-1 text-[12.5px] font-extrabold">
                    Open roadmap
                    <Icon name="arrow_forward" size={14} />
                  </Link>
                </span>
                <button
                  type="button"
                  className="icon-btn h-8! w-8! flex-none text-muted hover:text-danger"
                  aria-label={`Remove ${p.title}`}
                  onClick={() => onRemove(p.id)}
                >
                  <Icon name="close" size={17} />
                </button>
              </div>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.label} className="[&:last-child>*]:border-b-0">
            <th
              scope="row"
              className="sticky left-0 z-10 w-24 min-w-24 border-b border-line bg-surface p-3 align-top text-[12px] leading-snug font-extrabold text-soft sm:w-33 sm:min-w-33 sm:p-4"
            >
              {r.label}
            </th>
            {r.values.map((v, i) => (
              <td
                key={paths[i]?.id ?? i}
                className={cn(
                  "border-b border-l border-line p-3 align-top sm:p-4",
                  r.long ? "text-[13px] leading-relaxed font-semibold text-muted" : "text-[14px] leading-snug font-extrabold text-ink"
                )}
              >
                {v}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

export default CompareTable;
