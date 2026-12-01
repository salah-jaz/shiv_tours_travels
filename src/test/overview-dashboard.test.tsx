import { fireEvent, render, screen } from "@testing-library/react";
import { beforeAll, describe, expect, it, vi } from "vitest";

import { OverviewDashboard } from "@/components/dashboard/OverviewDashboard";
import type { Booking, Lead, Payment, Quote } from "@/lib/travel-data";
import { computePipelineCounts } from "@/lib/travel-pipeline";

beforeAll(() => {
  if (typeof globalThis.ResizeObserver === "undefined") {
    globalThis.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
});

const fixtureBookings: Booking[] = [
  {
    id: "SH-101",
    customer: "Test Client",
    initials: "TC",
    destination: "Bali",
    travelDate: "12 Dec 2026",
    travellers: 2,
    amount: 150000,
    paid: 50000,
    status: "Partially paid",
    quoteId: "QT-101",
  },
];

const fixtureLeads: Lead[] = [
  {
    id: "LD-101",
    name: "Test Lead",
    email: "lead@example.com",
    phone: "+91 90000 00001",
    destination: "Bali",
    budget: 200000,
    travellers: 2,
    source: "Website",
    status: "Qualified",
    notes: "",
    createdAt: "01 Dec 2026",
    followUp: "05 Dec 2026",
  },
];

const fixtureQuotes: Quote[] = [
  {
    id: "QT-101",
    leadId: "LD-101",
    customerName: "Test Client",
    email: "client@example.com",
    phone: "+91 90000 00002",
    destination: "Bali",
    travellers: 2,
    travelDate: "12 Dec 2026",
    tripTitle: "Bali Escape",
    sellingPrice: 150000,
    costTotal: 110000,
    status: "Accepted",
    notes: "",
    createdAt: "01 Dec 2026",
    bookingId: "SH-101",
  },
];

const fixturePayments: Payment[] = [
  {
    id: "PY-101",
    bookingId: "SH-101",
    amount: 50000,
    method: "UPI",
    paidAt: "01 Dec 2026",
    note: "Advance",
  },
];

describe("OverviewDashboard", () => {
  const pipeline = computePipelineCounts(fixtureLeads, fixtureQuotes, fixtureBookings);
  const grossSales = fixtureBookings.reduce((sum, booking) => sum + booking.amount, 0);
  const collectedPayments = fixturePayments.reduce((sum, payment) => sum + payment.amount, 0);
  const leadPipelineValue = fixtureLeads
    .filter((lead) => lead.status !== "Lost" && lead.status !== "Won")
    .reduce((sum, lead) => sum + lead.budget, 0);

  it("renders dynamic DB analytics sections without stock images or static revenue", () => {
    const onOpenBookTrip = vi.fn();
    const onNavigate = vi.fn();

    const { container } = render(
      <OverviewDashboard
        bookings={fixtureBookings}
        leads={fixtureLeads}
        quotes={fixtureQuotes}
        payments={fixturePayments}
        pipeline={pipeline}
        grossSales={grossSales}
        collectedPayments={collectedPayments}
        pendingCustomerPayments={pipeline.outstanding}
        leadPipelineValue={leadPipelineValue}
        totalCashOnHand={50000}
        pendingVendorSummary="₹0"
        onOpenBookTrip={onOpenBookTrip}
        onNavigate={onNavigate}
      />,
    );

    expect(container.querySelectorAll("img")).toHaveLength(0);
    expect(screen.getByText("Booked Revenue")).toBeInTheDocument();
    expect(screen.getByText("Cash Collected")).toBeInTheDocument();
    expect(screen.getByText("Receivables Due")).toBeInTheDocument();
    expect(screen.getByText("Open Pipeline")).toBeInTheDocument();
    expect(screen.getByText("Invoiced & Margin")).toBeInTheDocument();
    expect(screen.getByText("Booking Status")).toBeInTheDocument();
    expect(screen.getByText("Revenue by Destination")).toBeInTheDocument();
    expect(screen.getByText("Lead Conversion")).toBeInTheDocument();
    expect(screen.getByText("Upcoming Departures")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "Margin %" }));
    expect(screen.getByRole("tab", { name: "Margin %" })).toHaveAttribute("aria-selected", "true");

    fireEvent.click(screen.getByRole("button", { name: /Book a Trip/i }));
    expect(onOpenBookTrip).toHaveBeenCalledTimes(1);
  });

  it("renders clean empty states when database has zero records", () => {
    const emptyPipeline = computePipelineCounts([], [], []);
    render(
      <OverviewDashboard
        bookings={[]}
        leads={[]}
        quotes={[]}
        payments={[]}
        pipeline={emptyPipeline}
        grossSales={0}
        collectedPayments={0}
        pendingCustomerPayments={0}
        leadPipelineValue={0}
        totalCashOnHand={0}
        pendingVendorSummary="₹0"
        onOpenBookTrip={vi.fn()}
        onNavigate={vi.fn()}
      />,
    );

    expect(screen.getByText("No booking revenue recorded in database yet.")).toBeInTheDocument();
    expect(screen.getByText("No bookings recorded yet.")).toBeInTheDocument();
    expect(screen.getByText("No destination bookings recorded yet.")).toBeInTheDocument();
    expect(screen.getByText("No payments recorded yet.")).toBeInTheDocument();
    expect(screen.getByText("No upcoming departures.")).toBeInTheDocument();
  });
});
