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

  it("supports Home super features: period switch, spotlight search, funnel jump, and follow-up actions", () => {
    const onOpenNewLead = vi.fn();
    const onOpenLeadFollowUp = vi.fn();
    const onViewRecord = vi.fn();
    const onNavigateLeadsStage = vi.fn();

    render(
      <OverviewDashboard
        bookings={fixtureBookings}
        leads={[
          ...fixtureLeads,
          {
            id: "LD-102",
            name: "Overdue Priya",
            email: "priya@example.com",
            phone: "+91 90000 00009",
            destination: "Dubai",
            budget: 180000,
            travellers: 2,
            source: "WhatsApp",
            priority: "Hot",
            status: "Proposal sent",
            notes: "",
            createdAt: "01 Nov 2026",
            followUp: "10 Nov 2026",
            followUpTime: "10:30",
          },
        ]}
        quotes={fixtureQuotes}
        payments={fixturePayments}
        groupTrips={[
          {
            id: "GT-101",
            title: "Bali Adventure",
            destination: "Bali",
            departureDate: "2026-12-15",
            returnDate: "2026-12-22",
            nights: 7,
            days: 8,
            pricePerPerson: 45000,
            totalSeats: 25,
            minSeats: 10,
            status: "Confirmed",
            createdAt: "01 Dec 2026",
            members: [
              {
                id: "GM-101",
                name: "Asha",
                phone: "+91 90000 12345",
                seats: 18,
                totalAmount: 810000,
                paidAmount: 400000,
                status: "Confirmed",
                joinedAt: "01 Dec 2026",
              },
            ],
          },
        ]}
        pipeline={pipeline}
        grossSales={grossSales}
        collectedPayments={collectedPayments}
        pendingCustomerPayments={pipeline.outstanding}
        leadPipelineValue={leadPipelineValue}
        totalCashOnHand={50000}
        pendingVendorSummary="₹0"
        onOpenBookTrip={vi.fn()}
        onOpenNewLead={onOpenNewLead}
        onOpenLeadFollowUp={onOpenLeadFollowUp}
        onViewRecord={onViewRecord}
        onNavigateLeadsStage={onNavigateLeadsStage}
        onNavigate={vi.fn()}
      />,
    );

    expect(screen.getByText("Dream Bigger, Travel Further")).toBeInTheDocument();
    expect(screen.getByText("Sales Pipeline")).toBeInTheDocument();
    expect(screen.getByText("Revenue Overview")).toBeInTheDocument();
    expect(screen.getByText("Follow-ups Today")).toBeInTheDocument();
    expect(screen.getByText("Group Trips Capacity")).toBeInTheDocument();
    expect(screen.getByText("18/25 seats (72%)")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "This Month" }));
    expect(screen.getByRole("button", { name: "This Month" })).toHaveAttribute(
      "data-active",
      "true",
    );

    fireEvent.click(screen.getByRole("button", { name: /New Lead/i }));
    expect(onOpenNewLead).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: /Log follow-up for Overdue Priya/i }));
    expect(onOpenLeadFollowUp).toHaveBeenCalledTimes(1);

    const overdueButtons = screen.getAllByRole("button", { name: /1 Overdue/i });
    expect(overdueButtons.length).toBeGreaterThanOrEqual(1);
    fireEvent.click(overdueButtons[0]!);
    expect(onNavigateLeadsStage).toHaveBeenCalledWith("All leads", "Overdue");

    const spotlight = screen.getByLabelText("Quick jump across desk records");
    fireEvent.change(spotlight, { target: { value: "SH-101" } });
    fireEvent.click(screen.getByRole("button", { name: /Test Client/i }));
    expect(onViewRecord).toHaveBeenCalledWith({ kind: "booking", id: "SH-101" });
  }, 15_000);
});
