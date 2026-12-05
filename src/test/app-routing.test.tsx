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

  it("navigates from /quotes to /bookings and opens pre-filled Book a Trip form on Convert to Trip", async () => {
    const payloadWithQuote: DeskApiPayload = {
      ...sampleApiPayload,
      quotes: [
        {
          id: "QT-398",
          leadId: "LD-101",
          customerName: "Maari",
          email: "maari@example.com",
          phone: "8754129856",
          destination: "Malaysia",
          travellers: 5,
          travelDate: "10 Dec 2026",
          tripTitle: "Malaysia 5 Days Package",
          sellingPrice: 488000,
          costTotal: 388000,
          status: "Sent",
          notes: "Quoted from package",
          createdAt: "05 Dec 2026",
        },
      ],
    };
    const fetchMock = vi.fn().mockImplementation(async () => ({
      ok: true,
      json: async () => payloadWithQuote,
    }));
    vi.stubGlobal("fetch", fetchMock);

    const router = createRouter({
      routeTree,
      context: { queryClient: new QueryClient() },
      history: createMemoryHistory({ initialEntries: ["/quotes"] }),
    });

    await router.load();
    render(<RouterProvider router={router} />);

    const convertBtn = await screen.findByRole("button", { name: /Convert to Trip/i });
    fireEvent.click(convertBtn);

    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/bookings");
      expect(screen.getByRole("region", { name: "Book a Trip" })).toBeInTheDocument();
    });

    const bookPage = screen.getByRole("region", { name: "Book a Trip" });
    expect(within(bookPage).getByLabelText("Customer name")).toHaveValue("Maari");
    expect(within(bookPage).getByLabelText("Phone")).toHaveValue("8754129856");
    expect(within(bookPage).getByLabelText("Travellers")).toHaveValue(5);

    fireEvent.click(within(bookPage).getByRole("button", { name: /Next/i }));
    expect(within(bookPage).getByLabelText("Trip name")).toHaveValue("Malaysia 5 Days Package");
    expect(within(bookPage).getByLabelText("Destination")).toHaveValue("Malaysia");
    expect(within(bookPage).getByLabelText(/Total trip price/i)).toHaveValue(488000);
  }, 15000);

  it("shows quoted group batch and matching draft+published packages without unrelated packages on Convert to Trip", async () => {
    const payloadWithMixedPackages: DeskApiPayload = {
      ...sampleApiPayload,
      packages: [
        ...sampleApiPayload.packages,
        {
          id: "PK-301",
          country: "Dubai",
          title: "Dubai Luxury Draft",
          nights: 5,
          days: 6,
          price: 120000,
          bookings: 0,
          status: "Draft",
          imageKey: "dubai",
          inclusions: ["Hotels"],
        },
        {
          id: "PK-302",
          country: "Malaysia",
          title: "Malaysia 5 Days Package",
          nights: 5,
          days: 6,
          price: 97600,
          bookings: 0,
          status: "Published",
          imageKey: "malaysia",
          inclusions: ["Hotels"],
        },
      ],
      groupTrips: [
        {
          id: "GT-726",
          title: "Kashmir batch 1",
          destination: "Kashmir",
          departureDate: "2026-12-06",
          nights: 4,
          days: 5,
          totalSeats: 20,
          pricePerPerson: 25000,
          status: "Announced",
          createdAt: "01 Dec 2026",
          members: [],
        },
      ],
      quotes: [
        {
          id: "QT-960",
          leadId: "LD-101",
          customerName: "Riswan",
          email: "riswan@example.com",
          phone: "1223455698",
          destination: "Kashmir",
          travellers: 2,
          travelDate: "06 Dec 2026",
          tripTitle: "Kashmir batch 1",
          sellingPrice: 50000,
          costTotal: 0,
          status: "Sent",
          notes: "Group batch quote",
          createdAt: "05 Dec 2026",
          groupTripId: "GT-726",
        },
      ],
    };
    const fetchMock = vi.fn().mockImplementation(async () => ({
      ok: true,
      json: async () => payloadWithMixedPackages,
    }));
    vi.stubGlobal("fetch", fetchMock);

    const router = createRouter({
      routeTree,
      context: { queryClient: new QueryClient() },
      history: createMemoryHistory({ initialEntries: ["/quotes"] }),
    });

    await router.load();
    render(<RouterProvider router={router} />);

    fireEvent.click(await screen.findByRole("button", { name: /Convert to Trip/i }));

    await waitFor(() => {
      expect(screen.getByRole("region", { name: "Book a Trip" })).toBeInTheDocument();
    });

    const bookPage = screen.getByRole("region", { name: "Book a Trip" });
    fireEvent.click(within(bookPage).getByRole("button", { name: /Next/i }));

    expect(within(bookPage).getByLabelText("Trip name")).toHaveValue("Kashmir batch 1");
    expect(within(bookPage).getByLabelText("Destination")).toHaveValue("Kashmir");
    expect(within(bookPage).getByText(/Group Trip · GT-726/i)).toBeInTheDocument();
    expect(within(bookPage).queryByText("Malaysia 5 Days Package")).not.toBeInTheDocument();

    // Browsing all packages shows both Published AND Draft packages (including Dubai Luxury Draft)
    fireEvent.click(within(bookPage).getByRole("button", { name: /Browse all packages/i }));
    expect(within(bookPage).getByText("Dubai Luxury Draft")).toBeInTheDocument();
    expect(within(bookPage).getByText("The city, after hours")).toBeInTheDocument();
    expect(within(bookPage).getByText("Malaysia 5 Days Package")).toBeInTheDocument();
  }, 15000);
});
