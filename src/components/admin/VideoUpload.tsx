import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { API_ERROR_CODES, errorMessage, isApiError } from "@/api/envelope";
import Icon from "@/components/common/Icon";
import { Button } from "@/components/ui/button";
import { VIDEO_UPLOAD } from "@/constants/video";
import { checkVideoFile, formatBytes } from "@/lib/video";
import { cn } from "@/lib/utils";
import { useVideoUpload, type VideoUploadPhase } from "@/queries/videos";
import type { UploadedVideoStatus } from "@/types/video";

type UploadState =
  | { kind: "idle"; note?: string }
  | { kind: "busy"; file: File; phase: VideoUploadPhase; fraction: number }
  | { kind: "error"; file: File | null; message: string }
  | { kind: "done"; file: File; status: UploadedVideoStatus };

const PHASE_TEXT: Record<VideoUploadPhase, string> = {
  starting: "Getting an upload link…",
  uploading: "Uploading to Mux",
  finishing: "Finishing…",
};

/** The message to show for a failed step: a field issue from our API if it sent one, else its message. */
const failureText = (error: unknown) => {
  if (isApiError(error) && Array.isArray(error.details)) {
    const first: unknown = error.details[0];
    if (first && typeof first === "object" && "message" in first && typeof first.message === "string") return first.message;
  }
  return errorMessage(error, "The upload failed. Try again.");
};

interface VideoUploadProps {
  /** what the video is for, in the button's accessible name: "Upload video for class 2" */
  label: string;
  /** gets the uploaded video's reference (its Mux player URL) to put in the video field */
  onUploaded: (url: string) => void;
  /** the row holding the video field; `button` is the Upload video button to place beside it */
  children: (button: ReactNode) => ReactNode;
}

/**
 * "Upload video" beside a video link field (F-013). The file is checked here (type, size), sent straight
 * to the streaming host with a progress bar and Cancel, and only the resulting reference reaches the form.
 */
const VideoUpload = ({ label, onUploaded, children }: VideoUploadProps) => {
  const input = useRef<HTMLInputElement>(null);
  const abort = useRef<AbortController | null>(null);
  const [state, setState] = useState<UploadState>({ kind: "idle" });
  const upload = useVideoUpload();
  // an upload outlives renders: when it ends, call the latest callback (the row may have moved meanwhile)
  const uploaded = useRef(onUploaded);
  useLayoutEffect(() => {
    uploaded.current = onUploaded;
  });

  // leaving the page (or deleting the row) stops an upload in flight, and says so
  useEffect(
    () => () => {
      if (!abort.current) return;
      abort.current.abort();
      toast.info("Video upload cancelled: its field was closed.");
    },
    []
  );

  const start = async (file: File) => {
    const problem = checkVideoFile(file);
    if (problem) return setState({ kind: "error", file: null, message: problem });
    const controller = new AbortController();
    abort.current = controller;
    setState({ kind: "busy", file, phase: "starting", fraction: 0 });
    try {
      const video = await upload.mutateAsync({
        file,
        signal: controller.signal,
        onProgress: (phase, fraction) => {
          if (!controller.signal.aborted) setState({ kind: "busy", file, phase, fraction });
        },
      });
      if (controller.signal.aborted) return;
      uploaded.current(video.playbackUrl);
      setState({ kind: "done", file, status: video.status });
    } catch (error) {
      const cancelled = controller.signal.aborted || (isApiError(error) && error.code === API_ERROR_CODES.uploadCancelled);
      if (cancelled) return setState({ kind: "idle", note: "Upload cancelled." });
      setState({ kind: "error", file, message: failureText(error) });
    } finally {
      if (abort.current === controller) abort.current = null;
    }
  };

  const busy = state.kind === "busy";
  const pct = busy ? Math.round(state.fraction * 100) : 0;

  const button = (
    <>
      <input
        ref={input}
        type="file"
        accept={VIDEO_UPLOAD.accept}
        hidden
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          // reset, so picking the same file again still fires
          e.target.value = "";
          if (file) void start(file);
        }}
      />
      <Button
        type="button"
        variant="outline"
        size="none"
        disabled={busy}
        aria-label={`Upload video for ${label}`}
        title={`MP4, MOV, WebM or MKV, up to ${formatBytes(VIDEO_UPLOAD.maxBytes)}`}
        onClick={() => input.current?.click()}
        className="shrink-0 gap-1 px-2.5 py-1.25 text-[11.5px]"
      >
        <Icon name={busy ? "progress_activity" : "upload"} size={15} className={cn(busy && "animate-spin")} />
        {busy ? "Uploading…" : "Upload video"}
      </Button>
    </>
  );

  return (
    <>
      {children(button)}
      <div aria-live="polite" className="empty:hidden">
        {state.kind === "idle" && state.note && <p className="m-0 text-xs font-semibold text-soft">{state.note}</p>}
        {state.kind === "busy" && (
          <div className="flex flex-col gap-1.5 rounded-xl border border-line bg-surface2 px-3 py-2.5">
            <span className="truncate text-xs font-semibold text-ink" title={state.file.name}>
              {state.file.name} <span className="text-soft">· {formatBytes(state.file.size)}</span>
            </span>
            <div
              role="progressbar"
              aria-label={`Uploading ${state.file.name}`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={pct}
              className="h-1.5 overflow-hidden rounded-full bg-line"
            >
              <div className="h-full rounded-full bg-(--brand-text) transition-[width] duration-150" style={{ width: `${pct}%` }} />
            </div>
            <div className="flex items-center justify-between gap-2 text-xs font-semibold text-muted">
              <span>
                {PHASE_TEXT[state.phase]}
                {state.phase === "uploading" && <span aria-hidden> · {pct}%</span>}
              </span>
              {state.phase !== "finishing" && (
                <Button
                  type="button"
                  variant="ghost"
                  size="none"
                  onClick={() => abort.current?.abort()}
                  className="-my-1 px-2 py-1 text-xs text-danger"
                >
                  Cancel
                </Button>
              )}
            </div>
          </div>
        )}
        {state.kind === "error" && (
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-danger">
            <Icon name="error" size={15} />
            <span className="min-w-0 flex-1">{state.message}</span>
            {state.file && (
              <Button
                type="button"
                variant="outline"
                size="none"
                onClick={() => state.file && void start(state.file)}
                className="px-2.5 py-1 text-xs"
              >
                Try again
              </Button>
            )}
          </div>
        )}
        {state.kind === "done" && (
          <p className="m-0 flex items-center gap-1.5 text-xs font-semibold text-success">
            <Icon name="check_circle" size={15} />
            {state.status === "processing"
              ? `Uploaded ${state.file.name}. Mux is processing it; it plays once ready.`
              : `Uploaded ${state.file.name}.`}
          </p>
        )}
      </div>
    </>
  );
};

export default VideoUpload;
