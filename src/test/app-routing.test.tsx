import { QueryClient } from "@tanstack/react-query";
import {
  RouterProvider,
  createMemoryHistory,
  createRouter,
  rootRouteId,
} from "@tanstack/react-router";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import type { DeskApiPayload } from "@/lib/desk-api";
import { DESK_MODULES } from "@/lib/desk-modules";
import { routeTree } from "@/routeTree.gen";

const sampleApiPayload: DeskApiPayload = {
  packages: [
    {
      id: "PK-204",
      country: "Dubai",
      title: "The city, after hours",
      nights: 4,
      days: 5,
      price: 78500,
      bookings: 1,
      status: "Published",
      imageKey: "dubai",
      inclusions: ["Flights", "4-star stay"],
    },
  ],
  vendors: [],
  customers: [],
  leads: [
    {
      id: "LD-101",
      name: "Priya Nair",
      email: "priya@example.com",
      phone: "+91 90000 11111",
      destination: "Dubai",
      budget: 130000,
      travellers: 2,
      source: "Website",
      status: "New",
      notes: "Route test lead",
      createdAt: "01 Dec 2026",
      followUp: "05 Dec 2026",
    },
  ],
  quotes: [],
  bookings: [
    {
      id: "SH-1001",
      customer: "Asiq Rahman",
      initials: "AR",
      destination: "Dubai",
      travelDate: "12 Dec 2026",
      travellers: 1,
      amount: 78500,
      paid: 20000,
      status: "Partially paid",
    },
  ],
  payments: [],
  accounts: [
    {
      id: "AC-CASH",
      name: "Cash",
      type: "Cash",
      balance: 0,
      createdAt: "01 Dec 2026",
    },
  ],
  accountTransactions: [],
  groupTrips: [],
};

beforeAll(() => {
  if (typeof globalThis.ResizeObserver === "undefined") {
    globalThis.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
  if (typeof window.scrollTo !== "function") {
    window.scrollTo = () => {};
  }
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("App routing", () => {
  it("matches dedicated pages for all module URLs", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const allPaths = [
      ...DESK_MODULES.map((mod) => mod.path),
      "/overview",
      "/strangers-trips",
    ];

    for (const path of allPaths) {
      const matches = router.matchRoutes(path);
      expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
    }
  });

  it("opens a module page directly by URL, fetches its module API URL, and navigates between module pages", async () => {
    const fetchMock = vi.fn().mockImplementation(async () => ({
      ok: true,
      json: async () => sampleApiPayload,
    }));
    vi.stubGlobal("fetch", fetchMock);

    const router = createRouter({
      routeTree,
      context: { queryClient: new QueryClient() },
      history: createMemoryHistory({ initialEntries: ["/bookings"] }),
    });

    await router.load();

    render(<RouterProvider router={router} />);

    await waitFor(() => {
      expect(screen.getByRole("heading", { level: 1, name: "Bookings" })).toBeInTheDocument();
    });
    expect(screen.getByText("Asiq Rahman")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringMatching(/\/api\/bookings\?include=desk$/),
      expect.objectContaining({ method: "GET" }),
    );

    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    fireEvent.click(within(nav).getByRole("button", { name: "Leads" }));

    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/leads");
      expect(screen.getByRole("heading", { level: 1, name: "Leads" })).toBeInTheDocument();
    });
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringMatching(/\/api\/leads\?include=desk$/),
        expect.objectContaining({ method: "GET" }),
      );
    });
    expect(screen.getByText("Priya Nair")).toBeInTheDocument();
  }, 15000);
});
