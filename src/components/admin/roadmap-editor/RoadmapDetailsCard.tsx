import { Controller, type Control, type FieldErrors, type UseFormRegister } from "react-hook-form";
import ChipGroup from "@/components/admin/course-editor/ChipGroup";
import EditorCard from "@/components/admin/course-editor/EditorCard";
import { FieldError } from "@/components/common/FormFeedback";
import Icon from "@/components/common/Icon";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ROADMAP_ICONS, ROADMAP_THEMES } from "@/constants/roadmap";
import { ROADMAP_LEVELS, type RoadmapDetailsValues } from "@/schemas/roadmap";

interface DetailsProps {
  control: Control<RoadmapDetailsValues>;
  register: UseFormRegister<RoadmapDetailsValues>;
  errors: FieldErrors<RoadmapDetailsValues>;
}

const swatch = "flex size-10 items-center justify-center rounded-xl border-[1.5px] transition-colors";

/** The roadmap's card on /paths: title, tagline, description, level, icon, colour and outcomes. */
const RoadmapDetailsCard = ({ control, register, errors }: DetailsProps) => (
  <EditorCard title="Details">
    <div className="grid grid-cols-1 gap-4 min-[861px]:grid-cols-2">
      <div className="flex flex-col gap-1.75">
        <Label htmlFor="roadmap-title">Roadmap title</Label>
        <Input id="roadmap-title" placeholder="e.g. Backend Developer" aria-invalid={!!errors.title || undefined} {...register("title")} />
        <FieldError message={errors.title?.message} />
      </div>
      <div className="flex flex-col gap-1.75">
        <Label htmlFor="roadmap-tagline">Tagline</Label>
        <Input
          id="roadmap-tagline"
          placeholder="One line shown on the roadmap card"
          aria-invalid={!!errors.tagline || undefined}
          {...register("tagline")}
        />
        <FieldError message={errors.tagline?.message} />
      </div>
      <div className="flex flex-col gap-1.75">
        <Label htmlFor="roadmap-description">Description</Label>
        <Textarea
          id="roadmap-description"
          rows={4}
          placeholder="Who it's for and where it leads"
          aria-invalid={!!errors.description || undefined}
          {...register("description")}
        />
        <FieldError message={errors.description?.message} />
      </div>
      <Controller
        control={control}
        name="outcomes"
        render={({ field }) => (
          <div className="flex flex-col gap-1.75">
            <Label htmlFor="roadmap-outcomes">What learners can do at the end</Label>
            <Textarea
              id="roadmap-outcomes"
              rows={4}
              placeholder={"One outcome per line, e.g.\nBuild and test a REST API"}
              aria-invalid={!!errors.outcomes || undefined}
              value={field.value.join("\n")}
              onChange={(e) => field.onChange(e.target.value.split("\n"))}
              onBlur={field.onBlur}
            />
            <FieldError message={errors.outcomes?.message} />
          </div>
        )}
      />
    </div>

    <div className="grid grid-cols-1 gap-4 min-[861px]:grid-cols-3">
      <Controller
        control={control}
        name="level"
        render={({ field }) => <ChipGroup label="Level" options={ROADMAP_LEVELS} value={field.value} onChange={field.onChange} />}
      />
      <Controller
        control={control}
        name="icon"
        render={({ field }) => (
          <div className="flex flex-col gap-1.75">
            <span className="field-label">Icon</span>
            <span className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Icon">
              {ROADMAP_ICONS.map((icon) => (
                <button
                  key={icon}
                  type="button"
                  role="radio"
                  aria-checked={field.value === icon}
                  aria-label={icon.replace(/_/g, " ")}
                  title={icon.replace(/_/g, " ")}
                  onClick={() => field.onChange(icon)}
                  className={`${swatch} ${field.value === icon ? "border-brand bg-chip text-brand" : "border-line bg-surface2 text-muted hover:border-brand"}`}
                >
                  <Icon name={icon} size={20} />
                </button>
              ))}
            </span>
          </div>
        )}
      />
      <Controller
        control={control}
        name="grad"
        render={({ field }) => (
          <div className="flex flex-col gap-1.75">
            <span className="field-label">Colour</span>
            <span className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Colour">
              {ROADMAP_THEMES.map((t) => (
                <button
                  key={t.label}
                  type="button"
                  role="radio"
                  aria-checked={field.value === t.grad}
                  aria-label={t.label}
                  title={t.label}
                  onClick={() => field.onChange(t.grad)}
                  className={`${swatch} ${field.value === t.grad ? "border-brand ring-3 ring-brand/25" : "border-transparent"}`}
                  style={{ background: t.grad }}
                >
                  {field.value === t.grad && <Icon name="check" size={18} className="text-white" />}
                </button>
              ))}
            </span>
          </div>
        )}
      />
    </div>
  </EditorCard>
);

export default RoadmapDetailsCard;
