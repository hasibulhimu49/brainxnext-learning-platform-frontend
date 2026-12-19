import { useState } from "react";
import { toast } from "sonner";
import { errorMessage } from "@/api/envelope";
import { Alert } from "@/components/common/FormFeedback";
import Icon from "@/components/common/Icon";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { learnedTopics, skillCheckChanges, withDependents, withPrerequisites } from "@/lib/careerPlan";
import { orderedNodes, type LearnerFacts, type NodeState } from "@/lib/roadmap";
import { cn, plural } from "@/lib/utils";
import { useSetNodeComplete } from "@/queries/paths";
import type { LearningPath } from "@/types/path";

interface SkillCheckProps {
  path: LearningPath;
  states: ReadonlyMap<string, NodeState>;
  facts: LearnerFacts;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** The checklist itself; mounted fresh on every open, so it starts from the current progress. */
const SkillCheckBody = ({
  path,
  states,
  facts,
  onDone,
  onBusy,
}: Omit<SkillCheckProps, "open" | "onOpenChange"> & { onDone: () => void; onBusy: (busy: boolean) => void }) => {
  const save = useSetNodeComplete(path.id);
  const learned = learnedTopics(path.nodes, facts);
  const [known, setKnown] = useState(() => new Set(path.nodes.filter((n) => states.get(n.id) === "completed").map((n) => n.id)));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const nodes = orderedNodes(path.nodes, path.edges);

  const toggle = (id: string) =>
    setKnown((now) => {
      const next = new Set(now);
      if (now.has(id)) {
        // what builds on it can't be known without it (except what was finished by learning)
        for (const d of withDependents([id], path.edges)) if (!learned.has(d)) next.delete(d);
      } else {
        for (const p of withPrerequisites([id], path.edges)) next.add(p);
      }
      return next;
    });

  const changes = skillCheckChanges(path, known, states, facts);
  const left = path.nodes.length - known.size;

  const submit = async () => {
    setSaving(true);
    onBusy(true);
    setError(null);
    try {
      // one at a time, prerequisites first, so each save passes the lock check
      for (const change of changes) await save.mutateAsync(change);
      toast.success(left ? `Saved. ${plural(left, "topic")} left to learn.` : "Saved. You know this whole roadmap!");
      onDone();
    } catch (e) {
      setError(e);
    } finally {
      setSaving(false);
      onBusy(false);
    }
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>Already know some of this?</DialogTitle>
        <DialogDescription>
          Tick the topics you already know. Ticking one also ticks what comes before it. They count as done, so your plan shows only
          what&apos;s left.
        </DialogDescription>
      </DialogHeader>
      {error !== null && <Alert>{errorMessage(error)}</Alert>}
      <ul className="m-0 flex max-h-[52dvh] list-none flex-col gap-1.5 overflow-y-auto p-0 pr-1">
        {nodes.map((n) => {
          const fixed = learned.has(n.id);
          const checked = known.has(n.id);
          return (
            <li key={n.id}>
              <label
                className={cn(
                  "flex cursor-pointer items-center gap-3 rounded-xl border border-line px-3.5 py-2.75 text-[14px] font-bold text-ink transition-colors",
                  checked ? "bg-chip" : "bg-surface hover:bg-surface2",
                  fixed && "cursor-default opacity-70"
                )}
              >
                <input
                  type="checkbox"
                  className="size-4.5 flex-none accent-[#1B6FD0]"
                  checked={checked}
                  disabled={fixed || saving}
                  onChange={() => toggle(n.id)}
                />
                <span className="min-w-0 flex-1">{n.title}</span>
                {fixed && <span className="text-[11.5px] font-extrabold text-success">Finished</span>}
              </label>
            </li>
          );
        })}
      </ul>
      <DialogFooter className="items-center">
        <span className="mr-auto text-[12.5px] font-bold text-muted max-sm:hidden">{plural(left, "topic")} left</span>
        <DialogClose asChild>
          <Button variant="outline" size="md" disabled={saving}>
            Cancel
          </Button>
        </DialogClose>
        <Button
          variant="primary"
          size="md"
          onClick={() => void submit()}
          disabled={saving || changes.length === 0}
          aria-busy={saving || undefined}
        >
          <Icon name="check" size={17} />
          {saving ? "Saving…" : "Save"}
        </Button>
      </DialogFooter>
    </>
  );
};

/** "I already know this" for experienced learners (F-015): mark known topics as done through the progress endpoint. */
const SkillCheckDialog = ({ open, onOpenChange, ...props }: SkillCheckProps) => {
  // while saving, the dialog can't be closed (Escape, outside click), so a failure part-way is always shown
  const [busy, setBusy] = useState(false);
  return (
    <Dialog open={open} onOpenChange={(next) => !busy && onOpenChange(next)}>
      <DialogContent className="max-w-130" showCloseButton={!busy}>
        {open && <SkillCheckBody {...props} onBusy={setBusy} onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  );
};

export default SkillCheckDialog;
