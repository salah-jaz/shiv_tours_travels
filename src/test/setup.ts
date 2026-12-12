import "@testing-library/jest-dom/vitest";
import { beforeEach } from "vitest";

import { DEFAULT_ADMIN_USER, DEFAULT_DESK_USERS, seedTestAuthState } from "@/lib/auth-users";

Object.defineProperty(window, "scrollTo", {
  writable: true,
  value: () => {},
});

Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => {},
  }),
});

beforeEach(() => {
  seedTestAuthState(DEFAULT_DESK_USERS, {
    userId: DEFAULT_ADMIN_USER.id,
    signedInAt: "2026-12-03T00:00:00.000Z",
  });
});
