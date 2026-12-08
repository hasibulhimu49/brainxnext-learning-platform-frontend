import { useRef, useState, type ChangeEvent } from "react";
import { errorMessage } from "@/api/envelope";
import { FieldError } from "@/components/common/FormFeedback";
import Icon from "@/components/common/Icon";
import { Button } from "@/components/ui/button";
import { squareJpeg } from "@/lib/image";
import { initialsOf } from "@/lib/studentId";
import { useUpdatePhoto } from "@/queries/account";
import { photoFileSchema } from "@/schemas/account";
import type { Profile } from "@/types/account";

/** Profile photo picker (F-011). The photo is cropped to a centred square in the browser; the student ID card shows the same photo. */
const ProfilePhoto = ({ profile }: { profile: Profile }) => {
  const update = useUpdatePhoto();
  const input = useRef<HTMLInputElement>(null);
  const [fileError, setFileError] = useState<string | null>(null);

  const onPick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // so picking the same file again still fires
    if (!file) return;
    update.reset();
    const checked = photoFileSchema.safeParse(file);
    if (!checked.success) {
      setFileError(checked.error.issues[0]?.message ?? "Choose another image");
      return;
    }
    setFileError(null);
    try {
      update.mutate(await squareJpeg(file));
    } catch {
      setFileError("We couldn't read that image. Try another one.");
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-4.5 border-b border-line pb-5">
      {profile.photo ? (
        <img src={profile.photo} alt="Your profile photo" className="h-18 w-18 flex-none rounded-full border border-line object-cover" />
      ) : (
        <span
          aria-hidden="true"
          className="bg-grad-brand flex h-18 w-18 flex-none items-center justify-center rounded-full font-display text-2xl font-extrabold text-white"
        >
          {initialsOf(profile.name)}
        </span>
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex flex-col gap-0.5">
          <span id="profile-photo-label" className="text-sm font-extrabold text-ink">
            Profile photo
          </span>
          <span id="profile-photo-hint" className="text-[13px] font-semibold text-soft">
            JPG, PNG or WebP, up to 5 MB. Also shown on your Student ID.
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <input
            ref={input}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            aria-labelledby="profile-photo-label"
            aria-describedby="profile-photo-hint"
            className="sr-only"
            tabIndex={-1}
            onChange={(e) => void onPick(e)}
          />
          <Button
            variant="outline"
            size="none"
            shape="rounded"
            disabled={update.isPending}
            onClick={() => input.current?.click()}
            className="px-4 py-2.5 text-[13px]"
          >
            <Icon name="photo_camera" size={17} />
            {update.isPending ? "Saving…" : profile.photo ? "Change photo" : "Upload photo"}
          </Button>
          {profile.photo && (
            <Button
              variant="outline"
              size="none"
              shape="rounded"
              disabled={update.isPending}
              onClick={() => (setFileError(null), update.mutate(null))}
              className="px-4 py-2.5 text-[13px]"
            >
              Remove photo
            </Button>
          )}
        </div>
        <FieldError message={fileError ?? (update.isError ? errorMessage(update.error) : undefined)} />
      </div>
    </div>
  );
};

export default ProfilePhoto;
