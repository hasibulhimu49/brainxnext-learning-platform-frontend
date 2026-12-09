import {
  useFieldArray,
  useFormState,
  type Control,
  type UseFormRegister,
  type UseFormSetValue,
  type UseFormTrigger,
} from "react-hook-form";
import VideoUpload from "@/components/admin/VideoUpload";
import { FieldError } from "@/components/common/FormFeedback";
import Icon from "@/components/common/Icon";
import { emptyLesson, type CourseDraftValues } from "@/schemas/course";
import { SortableList, SortableRow } from "./Sortable";

/** One module with its classes (nested field array). Both the module and its classes can be dragged into a new order. */
const ModuleEditor = ({
  id,
  index,
  control,
  register,
  trigger,
  setValue,
  onRemove,
}: {
  /** the module's field-array id (its sortable id) */
  id: string;
  index: number;
  control: Control<CourseDraftValues>;
  register: UseFormRegister<CourseDraftValues>;
  trigger: UseFormTrigger<CourseDraftValues>;
  /** fills a class's video link after an upload (F-013) */
  setValue: UseFormSetValue<CourseDraftValues>;
  onRemove: () => void;
}) => {
  const lessons = useFieldArray({ control, name: `modules.${index}.lessons` });
  const { errors } = useFormState({ control });
  const lessonErrors = errors.modules?.[index]?.lessons;
  return (
    <SortableRow id={id} handleLabel={`Reorder module ${index + 1}`} className="overflow-hidden rounded-2xl border border-line">
      {(handle) => (
        <>
          <div className="flex items-center gap-3 bg-surface2 px-4.5 py-3.5">
            {handle}
            <span className="font-display text-xs font-extrabold text-brand">0{index + 1}</span>
            <input
              aria-label={`Module ${index + 1} title`}
              placeholder="Module title"
              className="min-w-0 flex-1 border-0 bg-transparent font-display text-sm font-bold text-ink outline-none"
              {...register(`modules.${index}.title`)}
            />
            <button
              type="button"
              title="Add class"
              aria-label="Add class"
              onClick={() => lessons.append(emptyLesson())}
              className="icon-btn h-7.5! w-7.5! rounded-[9px]! text-muted"
            >
              <Icon name="add" size={16} />
            </button>
            <button
              type="button"
              title="Delete module"
              aria-label="Delete module"
              onClick={onRemove}
              className="icon-btn h-7.5! w-7.5! rounded-[9px]! text-muted hover:border-danger! hover:text-danger!"
            >
              <Icon name="delete" size={16} />
            </button>
          </div>
          <SortableList ids={lessons.fields.map((l) => l.id)} itemName="Class" onMove={lessons.move}>
            {lessons.fields.map((l, li) => {
              const video = `modules.${index}.lessons.${li}.video` as const;
              const videoError = lessonErrors?.[li]?.video?.message;
              const videoErrorId = `video-error-${l.id}`;
              return (
                <SortableRow
                  key={l.id}
                  id={l.id}
                  handleLabel={`Reorder class ${li + 1} of module ${index + 1}`}
                  className="flex flex-col gap-1.5 border-t border-line px-4.5 py-2.75"
                >
                  {(lessonHandle) => (
                    <>
                      <div className="flex items-center gap-2.75">
                        {lessonHandle}
                        <Icon name="smart_display" size={17} className="text-soft" />
                        <input
                          aria-label="Class title"
                          placeholder="Class title"
                          className="min-w-0 flex-1 border-0 bg-transparent text-[13px] font-semibold text-ink outline-none"
                          {...register(`modules.${index}.lessons.${li}.title`)}
                        />
                        <input
                          aria-label="Duration"
                          placeholder="mm:ss"
                          className="w-16 border-0 bg-transparent text-right text-[12.5px] font-bold text-soft outline-none"
                          {...register(`modules.${index}.lessons.${li}.dur`)}
                        />
                        <button
                          type="button"
                          title="Remove class"
                          aria-label="Remove class"
                          onClick={() => lessons.fields.length > 1 && lessons.remove(li)}
                          className="flex h-6.5 w-6.5 items-center justify-center rounded-lg border-0 bg-transparent text-soft hover:text-danger"
                        >
                          <Icon name="close" size={16} />
                        </button>
                      </div>
                      <VideoUpload
                        label={`class ${li + 1} of module ${index + 1}`}
                        onUploaded={(url) => setValue(video, url, { shouldDirty: true, shouldValidate: true })}
                      >
                        {(uploadButton) => (
                          /* indented to line up with the class title */
                          <div className="flex items-center gap-2.75 pl-6.75">
                            <Icon name="link" size={17} className={videoError ? "text-danger" : "text-soft"} />
                            <input
                              type="url"
                              inputMode="url"
                              aria-label="Video link"
                              aria-invalid={!!videoError || undefined}
                              aria-describedby={videoError ? videoErrorId : undefined}
                              placeholder="YouTube or Vimeo link, or upload (optional)"
                              className="min-w-0 flex-1 border-0 bg-transparent text-[12.5px] font-semibold text-muted outline-none placeholder:text-soft"
                              {...register(video, {
                                onBlur: () => void trigger(video),
                                // once a link is flagged, re-check as it is corrected
                                onChange: () => void (videoError && trigger(video)),
                              })}
                            />
                            {uploadButton}
                          </div>
                        )}
                      </VideoUpload>
                      {videoError && (
                        <div id={videoErrorId} className="pl-14.25">
                          <FieldError message={videoError} />
                        </div>
                      )}
                    </>
                  )}
                </SortableRow>
              );
            })}
          </SortableList>
        </>
      )}
    </SortableRow>
  );
};

export default ModuleEditor;
