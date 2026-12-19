import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach } from "vitest";
import { resetMockAdmin } from "@/api/mock/db/admin";
import { resetMockBilling } from "@/api/mock/db/billing";
import { resetMockCommerce } from "@/api/mock/db/commerce";
import { resetMockLearning } from "@/api/mock/db/learning";
import { resetMockPaths } from "@/api/mock/db/paths";
import { resetMockQuizzes } from "@/api/mock/db/quizzes";
import { resetMockUsers } from "@/api/mock/db/users";
import { resetMockVideos } from "@/api/mock/db/videos";
import { useAuthStore } from "@/stores/authStore";
import { useCareerStore } from "@/stores/careerStore";
import { useShopStore } from "@/stores/shopStore";

// jsdom has no ResizeObserver; the roadmap canvas (@xyflow/react) needs one to mount
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver ??= ResizeObserverStub;

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  resetMockUsers();
  resetMockLearning();
  resetMockCommerce();
  resetMockBilling();
  resetMockAdmin();
  resetMockQuizzes();
  resetMockPaths();
  resetMockVideos();
  useAuthStore.setState({ token: null, user: null, pendingEmail: null, remember: true, sessionExpired: false });
  useShopStore.setState({ wishlist: [], cart: [] });
  useCareerStore.setState({ goal: null, hours: null, answers: [] });
});

afterEach(() => {
  cleanup();
});
