import { fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { API_ERROR_CODES, ApiError } from "@/api/envelope";
import { authService } from "@/services/authService";
import { videoService } from "@/services/videoService";
import { useAuthStore } from "@/stores/authStore";
import { renderWithProviders } from "@/test/render";
import VideoUpload from "./VideoUpload";

beforeEach(async () => {
  useAuthStore.getState().setSession(await authService.login("admin@brainxnext.com", "admin12345"));
});

const setup = () => {
  const onUploaded = vi.fn();
  renderWithProviders(
    <VideoUpload label="class 1" onUploaded={onUploaded}>
      {(button) => (
        <div>
          <input aria-label="Video link" />
          {button}
        </div>
      )}
    </VideoUpload>
  );
  const picker = document.querySelector<HTMLInputElement>('input[type="file"]');
  if (!picker) throw new Error("no file input");
  return { onUploaded, picker, user: userEvent.setup({ applyAccept: false }) };
};

const clip = (name = "intro.mp4", type = "video/mp4") => new File([new Uint8Array(4096)], name, { type });

afterEach(() => {
  vi.restoreAllMocks();
});

describe("<VideoUpload /> (F-013)", () => {
  it("sits beside the field, uploads the picked video and hands back its Mux link", async () => {
    const { onUploaded, picker, user } = setup();
    expect(screen.getByRole("button", { name: "Upload video for class 1" })).toBeInTheDocument();
    await user.upload(picker, clip());
    expect(await screen.findByText(/Uploaded intro\.mp4\. Mux is processing it/)).toBeInTheDocument();
    expect(onUploaded).toHaveBeenCalledWith(expect.stringMatching(/^https:\/\/player\.mux\.com\/\w+$/));
  });

  it("shows the file, its size and a progress bar while uploading", async () => {
    let release: () => void = () => undefined;
    vi.spyOn(videoService, "uploadToHost").mockImplementation((_t, _f, { onProgress }) => {
      onProgress?.(0.42);
      return new Promise<void>((resolve) => {
        release = resolve;
      });
    });
    vi.spyOn(videoService, "completeUpload").mockResolvedValue({
      videoId: "asset1",
      playbackUrl: "https://player.mux.com/abcdefghijklmnop",
      status: "ready",
    });
    const { onUploaded, picker, user } = setup();
    await user.upload(picker, clip());
    const bar = await screen.findByRole("progressbar", { name: "Uploading intro.mp4" });
    expect(bar).toHaveAttribute("aria-valuenow", "42");
    expect(screen.getByText("· 4 KB")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Upload video for class 1" })).toBeDisabled();
    release();
    expect(await screen.findByText("Uploaded intro.mp4.")).toBeInTheDocument();
    expect(onUploaded).toHaveBeenCalledWith("https://player.mux.com/abcdefghijklmnop");
  });

  it("checks type and size before sending anything", async () => {
    const start = vi.spyOn(videoService, "startUpload");
    const { onUploaded, picker, user } = setup();
    await user.upload(picker, clip("notes.pdf", "application/pdf"));
    expect(screen.getByText("Pick an MP4, MOV, WebM or MKV video.")).toBeInTheDocument();
    const huge = clip();
    Object.defineProperty(huge, "size", { value: 3 * 1024 ** 3 });
    fireEvent.change(picker, { target: { files: [huge] } });
    expect(await screen.findByText("Videos can be up to 2 GB (this one is 3 GB).")).toBeInTheDocument();
    expect(start).not.toHaveBeenCalled();
    expect(onUploaded).not.toHaveBeenCalled();
  });

  it("cancels, and offers Try again when the host fails", async () => {
    vi.spyOn(videoService, "uploadToHost").mockImplementation(
      (_t, _f, { signal }) =>
        new Promise((_, reject) => {
          signal?.addEventListener("abort", () => reject(Object.assign(new Error("x"), { name: "ApiError" })));
        })
    );
    const { onUploaded, picker, user } = setup();
    await user.upload(picker, clip());
    await user.click(await screen.findByRole("button", { name: "Cancel" }));
    expect(await screen.findByText("Upload cancelled.")).toBeInTheDocument();

    vi.mocked(videoService.uploadToHost).mockRestore();
    const failing = vi
      .spyOn(videoService, "uploadToHost")
      .mockRejectedValueOnce(new ApiError(API_ERROR_CODES.uploadFailed, "The upload stopped. Check your connection and try again."));
    await user.upload(picker, clip());
    expect(await screen.findByText("The upload stopped. Check your connection and try again.")).toBeInTheDocument();
    expect(onUploaded).not.toHaveBeenCalled();
    // the second try reaches the (mock) host
    failing.mockRestore();
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText(/Uploaded intro\.mp4/)).toBeInTheDocument();
    expect(onUploaded).toHaveBeenCalledTimes(1);
  });
});
