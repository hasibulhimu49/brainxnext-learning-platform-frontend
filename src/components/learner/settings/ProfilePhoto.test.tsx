import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { findUser } from "@/api/mock/db/users";
import { authService } from "@/services/authService";
import { useAuthStore } from "@/stores/authStore";
import { renderWithProviders } from "@/test/render";
import ProfileTab from "./ProfileTab";

/** F-011 — profile photo picker. jsdom has no canvas, so the browser-side crop is stubbed. */
const CROPPED = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD";
vi.mock("@/lib/image", () => ({ squareJpeg: vi.fn(() => Promise.resolve(CROPPED)) }));

const file = (name: string, type: string, bytes = 1000) => new File([new Uint8Array(bytes)], name, { type });

beforeEach(async () => {
  useAuthStore.getState().setSession(await authService.login("hasibulx26@gmail.com", "12345678"));
});

describe("<ProfilePhoto /> in the Profile tab", () => {
  it("uploads a photo, shows it, and removes it", async () => {
    // a file input ignores files that don't match `accept`; turn that off so the type check can be tested too
    const user = userEvent.setup({ applyAccept: false });
    renderWithProviders(<ProfileTab />);
    const input = await screen.findByLabelText("Profile photo");
    expect(screen.getByRole("button", { name: "Upload photo" })).toBeInTheDocument();

    await user.upload(input, file("me.gif", "image/gif"));
    expect(await screen.findByText("Choose a JPG, PNG or WebP image")).toBeInTheDocument();
    await user.upload(input, file("huge.jpg", "image/jpeg", 6 * 1024 * 1024));
    expect(await screen.findByText("Choose an image under 5 MB")).toBeInTheDocument();
    expect(findUser("hasibulx26@gmail.com")?.photo).toBeUndefined();

    await user.upload(input, file("me.png", "image/png"));
    expect(await screen.findByRole("img", { name: "Your profile photo" })).toHaveAttribute("src", CROPPED);
    expect(screen.queryByText("Choose an image under 5 MB")).not.toBeInTheDocument();
    expect(findUser("hasibulx26@gmail.com")?.photo).toBe(CROPPED);

    await user.click(screen.getByRole("button", { name: "Remove photo" }));
    expect(await screen.findByRole("button", { name: "Upload photo" })).toBeInTheDocument();
    expect(screen.queryByRole("img", { name: "Your profile photo" })).not.toBeInTheDocument();
    expect(findUser("hasibulx26@gmail.com")?.photo).toBeNull();
  });
});
