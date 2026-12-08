import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { startSubscription } from "@/api/mock/db/billing";
import { accountService } from "@/services/accountService";
import { authService } from "@/services/authService";
import { checkoutService } from "@/services/checkoutService";
import { useAuthStore } from "@/stores/authStore";
import { renderWithProviders } from "@/test/render";
import StudentId from "./StudentId";
import VerifyStudentId from "./VerifyStudentId";

/** F-011 — Student ID card page and the public verification page. */

const CARD = { method: "Card", cardName: "Test", cardNumber: "4242 4242 4242 4242", expiry: "12 / 30", cvc: "123" } as const;
const PHOTO = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD";

const renderCard = () => renderWithProviders(<StudentId />, { route: "/student-id", path: "/student-id" });
/** the visible preview (a hidden full-size copy of the card also sits in the page, for the PNG and print) */
const preview = async () => within(await screen.findByRole("group", { name: /Student ID card/ }));

beforeEach(async () => {
  useAuthStore.getState().setSession(await authService.login("hasibulx26@gmail.com", "12345678"));
});

describe("<StudentId />", () => {
  it("asks a student without a purchase or Pro to buy a course", async () => {
    renderCard();
    expect(await screen.findByRole("heading", { name: "Get your Student ID" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Browse courses" })).toHaveAttribute("href", "/courses");
    expect(screen.getByRole("link", { name: "See Pro plans" })).toHaveAttribute("href", "/pricing");
  });

  it("shows the front with initials and a photo prompt, flips to the QR side", async () => {
    await checkoutService.placeOrder("modern-javascript", CARD);
    const { studentId } = await accountService.studentId();
    const user = userEvent.setup();
    renderCard();
    const card = await preview();
    expect(card.getByText("Mohammad Hasibul Hasan")).toBeInTheDocument();
    expect(card.getByText("Modern JavaScript, Properly")).toBeInTheDocument();
    expect(card.getByText("MH")).toBeInTheDocument();
    expect(card.getByText(studentId)).toBeInTheDocument();
    expect(card.getByText("Student Learning Pass")).toBeInTheDocument();
    expect(screen.getByText("Active")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Add a profile photo" })).toHaveAttribute("href", "/settings");
    // one course: no course picker
    expect(screen.queryByLabelText("Course shown on the card")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Show back" }));
    const back = await preview();
    expect(back.getByText("Scan to verify")).toBeInTheDocument();
    expect(back.getByText(/confirms course enrollment at BrainXNext and is for platform use only/)).toBeInTheDocument();
    expect(back.getByText("hello@brainxnext.com")).toBeInTheDocument();
    expect(back.getByTitle("Verification QR code")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Show front" })).toBeInTheDocument();
  });

  it("lets a student with several courses pick the one on the card, and shows their photo", async () => {
    await checkoutService.placeOrder("modern-javascript", CARD);
    await checkoutService.placeOrder("applied-ml", CARD);
    await accountService.updatePhoto(PHOTO);
    const user = userEvent.setup();
    renderCard();
    const card = await preview();
    expect(card.getByText("Modern JavaScript, Properly")).toBeInTheDocument();
    expect(card.queryByText("MH")).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Add a profile photo" })).not.toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText("Course shown on the card"), "applied-ml");
    expect(card.queryByText("Modern JavaScript, Properly")).not.toBeInTheDocument();
    expect(card.getByText(/Machine Learning/)).toBeInTheDocument();
  });

  it("shows All-Access Member for a Pro student, without a course picker", async () => {
    startSubscription("hasibulx26@gmail.com", "monthly");
    renderCard();
    const card = await preview();
    expect(card.getByText("All-Access Member")).toBeInTheDocument();
    expect(card.getByText("Member since")).toBeInTheDocument();
    expect(screen.queryByLabelText("Course shown on the card")).not.toBeInTheDocument();
  });
});

describe("<VerifyStudentId />", () => {
  const renderVerify = (code: string) =>
    renderWithProviders(<VerifyStudentId />, { route: `/verify/student/${code}`, path: "/verify/student/:code" });

  it("confirms an active pass for anyone with the link", async () => {
    await checkoutService.placeOrder("modern-javascript", CARD);
    const { verifyCode, studentId } = await accountService.studentId();
    useAuthStore.setState({ token: null, user: null });
    renderVerify(verifyCode);
    expect(await screen.findByText("Active")).toBeInTheDocument();
    expect(screen.getByText("Mohammad Hasibul Hasan")).toBeInTheDocument();
    expect(screen.getByText(studentId)).toBeInTheDocument();
    expect(screen.getByText("Modern JavaScript, Properly")).toBeInTheDocument();
    expect(screen.getByText("In progress")).toBeInTheDocument();
  });

  it("says no valid pass for an unknown or malformed code", async () => {
    renderVerify("ABCDEFGHJKLMNPQR");
    expect(await screen.findByRole("alert")).toHaveTextContent("No valid student pass");
  });

  it("does not look up a malformed code", () => {
    renderVerify("not-a-code!");
    expect(screen.getByRole("alert")).toHaveTextContent("No valid student pass");
  });
});
