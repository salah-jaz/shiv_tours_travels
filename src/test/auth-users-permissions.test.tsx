import { QueryClient } from "@tanstack/react-query";
import { RouterProvider, createMemoryHistory, createRouter } from "@tanstack/react-router";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { clearTestAuthState } from "@/lib/auth-users";
import type { DeskSnapshot } from "@/lib/desk-api";

const makeSnapshot = (): DeskSnapshot => ({
  packages: [
    {
      id: "PK-101",
      country: "Dubai",
      title: "Dubai Desert Luxe",
      nights: 4,
      days: 5,
      price: 78500,
      bookings: 2,
      status: "Published",
      image: "/dubai.webp",
      inclusions: ["Flights", "4-star stay"],
    },
  ],
  vendors: [
    {
      id: "VD-101",
      name: "Tariq",
      company: "Desert Horizon DMC",
      city: "Dubai",
      country: "Dubai",
      services: ["Hotels"],
      currency: "AED",
      rate: 400,
      terms: "Net 14 days",
      pending: 0,
      rating: "4.9",
    },
  ],
  customers: [],
  leads: [
    {
      id: "LD-101",
      name: "Arjun Lead",
      email: "arjun@example.com",
      phone: "+91 98400 10001",
      destination: "Dubai",
      budget: 150000,
      travellers: 2,
      source: "Website",
      priority: "Hot",
      assignedTo: "Irfan",
      assignedUserId: "USR-101",
      status: "New",
      notes: "Assigned to Irfan",
      createdAt: "01 Dec 2026",
      followUp: "05 Dec 2026",
    },
    {
      id: "LD-102",
      name: "Meera Lead",
      email: "meera@example.com",
      phone: "+91 98400 10002",
      destination: "Maldives",
      budget: 220000,
      travellers: 2,
      source: "Instagram",
      priority: "Warm",
      assignedTo: "Ananya",
      assignedUserId: "USR-102",
      status: "New",
      notes: "Assigned to Ananya",
      createdAt: "01 Dec 2026",
      followUp: "06 Dec 2026",
    },
    {
      id: "LD-103",
      name: "Unassigned Lead",
      email: "open@example.com",
      phone: "+91 98400 10003",
      destination: "Singapore",
      budget: 95000,
      travellers: 2,
      source: "Referral",
      priority: "Cold",
      status: "New",
      notes: "No owner yet",
      createdAt: "01 Dec 2026",
      followUp: "07 Dec 2026",
    },
  ],
  quotes: [
    {
      id: "QT-101",
      leadId: "LD-101",
      customerName: "Arjun Lead",
      email: "arjun@example.com",
      phone: "+91 98400 10001",
      destination: "Dubai",
      travellers: 2,
      travelDate: "10 Dec 2026",
      tripTitle: "Dubai Luxe",
      sellingPrice: 150000,
      costTotal: 120000,
      status: "Sent",
      notes: "",
      createdAt: "01 Dec 2026",
    },
    {
      id: "QT-102",
      leadId: "LD-102",
      customerName: "Meera Lead",
      email: "meera@example.com",
      phone: "+91 98400 10002",
      destination: "Maldives",
      travellers: 2,
      travelDate: "12 Dec 2026",
      tripTitle: "Maldives Escape",
      sellingPrice: 220000,
      costTotal: 180000,
      status: "Draft",
      notes: "",
      createdAt: "01 Dec 2026",
    },
  ],
  bookings: [],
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
});

const mockFetchDeskSnapshot = vi.fn();
const mockSaveDeskSnapshot = vi.fn();

vi.mock("@/lib/desk-api", async () => {
  const actual = await vi.importActual<typeof import("@/lib/desk-api")>("@/lib/desk-api");
  return {
    ...actual,
    fetchDeskSnapshot: (...args: unknown[]) => mockFetchDeskSnapshot(...args),
    saveDeskSnapshot: (...args: unknown[]) => mockSaveDeskSnapshot(...args),
  };
});

import { App } from "@/routes/index";
import { routeTree } from "@/routeTree.gen";

beforeAll(() => {
  if (typeof globalThis.ResizeObserver === "undefined") {
    globalThis.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
});

let serverSnapshot = makeSnapshot();

beforeEach(() => {
  clearTestAuthState();
  serverSnapshot = makeSnapshot();
  mockFetchDeskSnapshot.mockReset();
  mockSaveDeskSnapshot.mockReset();
  mockFetchDeskSnapshot.mockImplementation(async () => structuredClone(serverSnapshot));
  mockSaveDeskSnapshot.mockImplementation(async (snapshot: DeskSnapshot) => {
    serverSnapshot = structuredClone(snapshot);
    return structuredClone(serverSnapshot);
  });
});

describe("Login page, Admin/User login, User impersonation & Exit, Multi-user module permissions, and Lead isolation", () => {
  it("shows the themed login page when unauthenticated and blocks workspace access until login", async () => {
    render(<App />);

    expect(screen.getByRole("heading", { name: /Sign in to SHIV Desk/i })).toBeInTheDocument();
    expect(screen.queryByRole("navigation", { name: "Landing navigation" })).not.toBeInTheDocument();
    expect(screen.queryByRole("navigation", { name: "Main navigation" })).not.toBeInTheDocument();

    // Invalid credentials stay on landing page with error
    fireEvent.change(screen.getByLabelText("Email or username"), {
      target: { value: "admin@shivtravels.com" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "wrongpass" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Sign In to Desk/i }));

    expect(screen.getByRole("alert")).toHaveTextContent(/Invalid credentials/i);
    expect(screen.queryByRole("navigation", { name: "Main navigation" })).not.toBeInTheDocument();

    // Valid Admin credentials unlock full app including Users module
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "admin123" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Sign In to Desk/i }));

    await waitFor(() => {
      expect(screen.getByRole("navigation", { name: "Main navigation" })).toBeInTheDocument();
    });

    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    expect(within(nav).getByRole("button", { name: "Users" })).toBeInTheDocument();
    expect(within(nav).getByRole("button", { name: "Leads" })).toBeInTheDocument();
  }, 15000);

  it("allows Admin to add multiple users, configure visible modules per user, assign leads, and isolate user views", async () => {
    render(<App />);

    // 1. Login as Admin
    fireEvent.change(screen.getByLabelText("Email or username"), {
      target: { value: "admin" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "admin123" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Sign In to Desk/i }));

    await waitFor(() => {
      expect(screen.getByRole("navigation", { name: "Main navigation" })).toBeInTheDocument();
    });

    // 2. Open Users module and add multiple staff users via batch onboarding
    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    fireEvent.click(within(nav).getByRole("button", { name: "Users" }));

    expect(screen.getByRole("heading", { level: 1, name: "Users" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Add Multiple Users/i }));

    fireEvent.change(screen.getByLabelText("Row 1 full name"), {
      target: { value: "Vikram" },
    });
    fireEvent.change(screen.getByLabelText("Row 1 username"), {
      target: { value: "vikram" },
    });
    fireEvent.change(screen.getByLabelText("Row 1 email"), {
      target: { value: "vikram@shivtravels.com" },
    });
    fireEvent.change(screen.getByLabelText("Row 1 password"), {
      target: { value: "vikram123" },
    });

    fireEvent.change(screen.getByLabelText("Row 2 full name"), {
      target: { value: "Divya" },
    });
    fireEvent.change(screen.getByLabelText("Row 2 username"), {
      target: { value: "divya" },
    });
    fireEvent.change(screen.getByLabelText("Row 2 email"), {
      target: { value: "divya@shivtravels.com" },
    });
    fireEvent.change(screen.getByLabelText("Row 2 password"), {
      target: { value: "divya123" },
    });

    fireEvent.click(screen.getByRole("button", { name: /Create Users/i }));

    await waitFor(() => {
      expect(screen.getByText("Vikram")).toBeInTheDocument();
      expect(screen.getByText("Divya")).toBeInTheDocument();
    });

    // 3. Configure Vikram's modules to ONLY Leads + Quotes
    fireEvent.click(screen.getByRole("button", { name: "Configure modules for Vikram" }));
    const permDialog = screen.getByRole("dialog", { name: /Configure Modules for Vikram/i });
    fireEvent.click(within(permDialog).getByRole("button", { name: "Clear" }));
    fireEvent.click(within(permDialog).getByLabelText(/Leads/i));
    fireEvent.click(within(permDialog).getByLabelText(/Quotes/i));
    fireEvent.click(within(permDialog).getByRole("button", { name: /Save Modules/i }));

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    // 4. Create a lead in Leads module and assign it to Vikram
    fireEvent.click(within(nav).getByRole("button", { name: "Leads" }));
    expect(screen.getByText("Arjun Lead")).toBeInTheDocument();
    expect(screen.getByText("Meera Lead")).toBeInTheDocument();
    expect(screen.getByText("Unassigned Lead")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /New Lead/i }));
    const leadFormRegion = screen.getByRole("region", { name: "New lead" });
    fireEvent.change(within(leadFormRegion).getByLabelText("Full name"), {
      target: { value: "Vikram Client" },
    });
    fireEvent.change(within(leadFormRegion).getByLabelText("Phone"), {
      target: { value: "+91 98400 55555" },
    });
    fireEvent.change(within(leadFormRegion).getByLabelText("Destination interest"), {
      target: { value: "Kyoto" },
    });
    fireEvent.change(within(leadFormRegion).getByLabelText("Assigned agent"), {
      target: { value: "Vikram" },
    });
    fireEvent.click(within(leadFormRegion).getByRole("button", { name: /Save Lead/i }));

    await waitFor(() => {
      expect(screen.getByText("Vikram Client")).toBeInTheDocument();
    });

    // 5. Sign out -> Login as Vikram
    fireEvent.click(screen.getByRole("button", { name: "Sign out of workspace" }));
    expect(screen.getByRole("heading", { name: /Sign in to SHIV Desk/i })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Email or username"), {
      target: { value: "vikram@shivtravels.com" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "vikram123" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Sign In to Desk/i }));

    await waitFor(() => {
      expect(screen.getByRole("heading", { level: 1, name: "Leads" })).toBeInTheDocument();
    });

    // Vikram should ONLY see Leads & Quotes in navigation
    const vikramNav = screen.getByRole("navigation", { name: "Main navigation" });
    expect(within(vikramNav).getByRole("button", { name: "Leads" })).toBeInTheDocument();
    expect(within(vikramNav).getByRole("button", { name: "Quotes" })).toBeInTheDocument();
    expect(within(vikramNav).queryByRole("button", { name: "Home" })).not.toBeInTheDocument();
    expect(within(vikramNav).queryByRole("button", { name: "Bookings" })).not.toBeInTheDocument();
    expect(within(vikramNav).queryByRole("button", { name: "Accounts" })).not.toBeInTheDocument();
    expect(within(vikramNav).queryByRole("button", { name: "Users" })).not.toBeInTheDocument();

    // Vikram should ONLY see leads assigned to Vikram
    expect(screen.getByText("Vikram Client")).toBeInTheDocument();
    expect(screen.queryByText("Arjun Lead")).not.toBeInTheDocument();
    expect(screen.queryByText("Meera Lead")).not.toBeInTheDocument();
    expect(screen.queryByText("Unassigned Lead")).not.toBeInTheDocument();

    // Vikram creates his own lead -> auto-assigned to Vikram and visible to him
    fireEvent.click(screen.getByRole("button", { name: /New Lead/i }));
    const vikramLeadForm = screen.getByRole("region", { name: "New lead" });
    fireEvent.change(within(vikramLeadForm).getByLabelText("Full name"), {
      target: { value: "Vikram Self Lead" },
    });
    fireEvent.change(within(vikramLeadForm).getByLabelText("Phone"), {
      target: { value: "+91 98400 66666" },
    });
    fireEvent.change(within(vikramLeadForm).getByLabelText("Destination interest"), {
      target: { value: "Thailand" },
    });
    fireEvent.click(within(vikramLeadForm).getByRole("button", { name: /Save Lead/i }));

    await waitFor(() => {
      expect(screen.getByText("Vikram Self Lead")).toBeInTheDocument();
    });
  }, 45000);

  it("renders a Login button for every user in Users module and lets Admin exit back to Admin Users page from the top bar", async () => {
    render(<App />);

    // Login as Admin
    fireEvent.change(screen.getByLabelText("Email or username"), {
      target: { value: "admin" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "admin123" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Sign In to Desk/i }));

    await waitFor(() => {
      expect(screen.getByRole("navigation", { name: "Main navigation" })).toBeInTheDocument();
    });

    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    fireEvent.click(within(nav).getByRole("button", { name: "Users" }));

    expect(screen.getByRole("heading", { level: 1, name: "Users" })).toBeInTheDocument();

    // Every user row (including Admin and Staff) has a Login button
    const adminLoginBtn = screen.getByRole("button", { name: "Login as Shiv Admin" });
    const irfanLoginBtn = screen.getByRole("button", { name: "Login as Irfan" });
    const ananyaLoginBtn = screen.getByRole("button", { name: "Login as Ananya" });
    expect(adminLoginBtn).toBeDisabled();
    expect(irfanLoginBtn).toBeEnabled();
    expect(ananyaLoginBtn).toBeEnabled();

    // Admin does NOT see Exit button before logging in as another user
    expect(screen.queryByRole("button", { name: "Exit to Admin" })).not.toBeInTheDocument();

    // Admin clicks Login on Ananya -> enters Ananya's module-scoped workspace
    fireEvent.click(ananyaLoginBtn);

    await waitFor(() => {
      expect(screen.getByRole("heading", { level: 1, name: "Leads" })).toBeInTheDocument();
    });
    expect(screen.getByText("Meera Lead")).toBeInTheDocument();
    expect(screen.queryByText("Arjun Lead")).not.toBeInTheDocument();

    // Top bar shows Exit button to return to Admin
    const exitBtn = screen.getByRole("button", { name: "Exit to Admin" });
    expect(exitBtn).toBeInTheDocument();

    // Clicking Exit returns to Admin and lands back on Users module
    fireEvent.click(exitBtn);

    await waitFor(() => {
      expect(screen.getByRole("heading", { level: 1, name: "Users" })).toBeInTheDocument();
    });
    expect(screen.queryByRole("button", { name: "Exit to Admin" })).not.toBeInTheDocument();
    expect(within(screen.getByRole("navigation", { name: "Main navigation" })).getByRole("button", { name: "Users" })).toBeInTheDocument();
  }, 30000);

  it("blocks restricted route URLs for staff users and blocks inactive accounts from logging in", async () => {
    const router = createRouter({
      routeTree,
      context: { queryClient: new QueryClient() },
      history: createMemoryHistory({ initialEntries: ["/finance"] }),
    });
    await router.load();
    render(<RouterProvider router={router} />);

    // Unauthenticated direct /finance access renders Landing Page
    expect(screen.getByRole("heading", { name: /Sign in to SHIV Desk/i })).toBeInTheDocument();

    // Sign in as Ananya (allowedModules: ["Leads", "Travel Packages"])
    fireEvent.change(screen.getByLabelText("Email or username"), {
      target: { value: "ananya" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "user123" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Sign In to Desk/i }));

    // Redirected away from /finance to Ananya's first allowed module (/leads)
    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/leads");
      expect(screen.getByRole("heading", { level: 1, name: "Leads" })).toBeInTheDocument();
      expect(screen.getByText("Meera Lead")).toBeInTheDocument();
    });

    // Ananya sees only Meera Lead (assigned to Ananya), not Arjun Lead
    expect(screen.queryByText("Arjun Lead")).not.toBeInTheDocument();
  }, 30000);

  it("prevents inactive staff accounts from logging in", async () => {
    render(<App />);

    // Login as Admin and mark Ananya Inactive
    fireEvent.change(screen.getByLabelText("Email or username"), {
      target: { value: "admin" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "admin123" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Sign In to Desk/i }));

    await waitFor(() => {
      expect(screen.getByRole("navigation", { name: "Main navigation" })).toBeInTheDocument();
    });

    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    fireEvent.click(within(nav).getByRole("button", { name: "Users" }));

    const ananyaRow = screen.getByText("Ananya").closest("tr");
    expect(ananyaRow).not.toBeNull();
    fireEvent.click(within(ananyaRow!).getByRole("button", { name: "Active" }));
    expect(within(ananyaRow!).getByRole("button", { name: "Inactive" })).toBeInTheDocument();
    expect(within(ananyaRow!).getByRole("button", { name: "Login as Ananya" })).toBeDisabled();

    // Sign out and attempt login as Ananya
    fireEvent.click(screen.getByRole("button", { name: "Sign out of workspace" }));
    fireEvent.change(screen.getByLabelText("Email or username"), {
      target: { value: "ananya" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "user123" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Sign In to Desk/i }));

    expect(screen.getByRole("alert")).toHaveTextContent(/inactive/i);
    expect(screen.queryByRole("navigation", { name: "Main navigation" })).not.toBeInTheDocument();
  }, 15000);

  it("hides Trip Builder and Places from admin navigation, user permissions, and redirects direct hidden URLs", async () => {
    const router = createRouter({
      routeTree,
      context: { queryClient: new QueryClient() },
      history: createMemoryHistory({ initialEntries: ["/trip-builder"] }),
    });
    await router.load();
    render(<RouterProvider router={router} />);

    fireEvent.change(screen.getByLabelText("Email or username"), {
      target: { value: "admin" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "admin123" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Sign In to Desk/i }));

    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/");
      expect(screen.getByRole("navigation", { name: "Main navigation" })).toBeInTheDocument();
    });

    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    expect(within(nav).queryByRole("button", { name: "Trip Builder" })).not.toBeInTheDocument();
    expect(within(nav).queryByRole("button", { name: "Places" })).not.toBeInTheDocument();

    fireEvent.click(within(nav).getByRole("button", { name: "Users" }));
    fireEvent.click(await screen.findByRole("button", { name: /^Add User$/i }));
    expect(screen.queryByText("Custom Trip Builder")).not.toBeInTheDocument();
    expect(screen.queryByText("Destinations")).not.toBeInTheDocument();
  }, 20000);
});
