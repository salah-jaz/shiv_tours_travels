import "@testing-library/jest-dom/vitest";
import { beforeEach } from "vitest";

import { DEFAULT_ADMIN_USER, DESK_AUTH_SESSION_KEY, DESK_USERS_STORAGE_KEY, DEFAULT_DESK_USERS } from "@/lib/auth-users";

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
  window.localStorage.setItem(DESK_USERS_STORAGE_KEY, JSON.stringify(DEFAULT_DESK_USERS));
  window.localStorage.setItem(
    DESK_AUTH_SESSION_KEY,
    JSON.stringify({ userId: DEFAULT_ADMIN_USER.id, signedInAt: "2026-12-03T00:00:00.000Z" }),
  );
});
