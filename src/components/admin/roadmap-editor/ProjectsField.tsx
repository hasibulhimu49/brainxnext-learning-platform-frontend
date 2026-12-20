import CareerListField from "@/components/admin/roadmap-editor/CareerListField";
import { selectCls } from "@/components/admin/dialogs/FormDialog";
import { FieldError } from "@/components/common/FormFeedback";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CAREER_LIMITS } from "@/constants/career";
import { ROADMAP_LEVELS } from "@/schemas/roadmap";
import type { CareerProject, RoadmapLevel } from "@/types/path";

type Message = { message?: string } | undefined;

interface ProjectErrors {
  title?: Message;
  summary?: Message;
  /** the list's own message, or one per skill (e.g. a skill that is too long) */
  skills?: Message | Message[];
}

interface ProjectsFieldProps {
  value: CareerProject[];
  onChange: (v: CareerProject[]) => void;
  errors?: (ProjectErrors | undefined)[] & { message?: string };
}

const newId = () => `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

/** The list's message, else the first skill's. */
const skillsMessage = (e: ProjectErrors["skills"]) => (Array.isArray(e) ? e.find((s) => s?.message)?.message : e?.message);

/** The roadmap's "Projects to build" (F-016): portfolio ideas with a level and the skills they practise. */
const ProjectsField = ({ value, onChange, errors }: ProjectsFieldProps) => (
  <CareerListField
    id="career-projects"
    title="Projects to build"
    noun="project"
    max={CAREER_LIMITS.projects}
    empty={'No projects yet. Learners see "Projects to build" on the roadmap page once there is at least one.'}
    value={value}
    onChange={onChange}
    create={(): CareerProject => ({ id: newId(), title: "", level: "Beginner", summary: "", skills: [] })}
    focusId={(i) => `project-t-${i}`}
    error={errors?.message}
  >
    {(p, i, edit) => ({
      head: (
        <>
          <Label htmlFor={`project-t-${i}`}>Project {i + 1}</Label>
          <Input
            id={`project-t-${i}`}
            value={p.title}
            placeholder="e.g. Blog API with login"
            aria-invalid={!!errors?.[i]?.title || undefined}
            onChange={(ev) => edit({ title: ev.target.value })}
          />
          <FieldError message={errors?.[i]?.title?.message} />
        </>
      ),
      body: (
        <>
          <div className="flex flex-col gap-1.75">
            <Label htmlFor={`project-s-${i}`}>What to build (project {i + 1})</Label>
            <Textarea
              id={`project-s-${i}`}
              rows={3}
              value={p.summary}
              aria-invalid={!!errors?.[i]?.summary || undefined}
              onChange={(ev) => edit({ summary: ev.target.value })}
            />
            <FieldError message={errors?.[i]?.summary?.message} />
          </div>
          <div className="grid grid-cols-1 gap-3 min-[861px]:grid-cols-[200px_minmax(0,1fr)]">
            <div className="flex flex-col gap-1.75">
              <Label htmlFor={`project-l-${i}`}>Level (project {i + 1})</Label>
              <select
                id={`project-l-${i}`}
                className={selectCls}
                value={p.level}
                onChange={(ev) => edit({ level: ev.target.value as RoadmapLevel })}
              >
                {ROADMAP_LEVELS.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1.75">
              <Label htmlFor={`project-k-${i}`}>
                Skills it practises (one per line, up to {CAREER_LIMITS.skills}; project {i + 1})
              </Label>
              <Textarea
                id={`project-k-${i}`}
                rows={3}
                value={p.skills.join("\n")}
                aria-invalid={!!errors?.[i]?.skills || undefined}
                onChange={(ev) => edit({ skills: ev.target.value.split("\n") })}
              />
              <FieldError message={skillsMessage(errors?.[i]?.skills)} />
            </div>
          </div>
        </>
      ),
    })}
  </CareerListField>
);

export default ProjectsField;
