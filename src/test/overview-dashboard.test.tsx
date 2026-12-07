import { fireEvent, render, screen, within } from "@testing-library/react";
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

  it("recalculates KPIs and charts accurately for This Month, 6 Months, All Time, and Custom date ranges", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 7, 12, 0, 0, 0));
    try {
      const multiLeads: Lead[] = [
        {
          id: "LD-DEC",
          name: "Dec Lead",
          email: "dec@example.com",
          phone: "9000000001",
          destination: "Bali",
          budget: 120000,
          travellers: 2,
          source: "Website",
          status: "Qualified",
          notes: "",
          createdAt: "04 Dec 2026",
          followUp: "10 Dec 2026",
        },
        {
          id: "LD-NOV",
          name: "Nov Lead",
          email: "nov@example.com",
          phone: "9000000002",
          destination: "Dubai",
          budget: 200000,
          travellers: 2,
          source: "Referral",
          status: "New",
          notes: "",
          createdAt: "15 Nov 2026",
          followUp: "20 Nov 2026",
        },
        {
          id: "LD-JAN",
          name: "Jan Lead",
          email: "jan@example.com",
          phone: "9000000003",
          destination: "Swiss",
          budget: 400000,
          travellers: 2,
          source: "Instagram",
          status: "Won",
          notes: "",
          createdAt: "10 Jan 2026",
          followUp: "15 Jan 2026",
        },
      ];

      const multiQuotes: Quote[] = [
        {
          id: "QT-DEC",
          leadId: "LD-DEC",
          customerName: "Dec Client",
          email: "",
          phone: "",
          destination: "Bali",
          travellers: 2,
          travelDate: "20 Dec 2026",
          tripTitle: "Bali Dec",
          sellingPrice: 100000,
          costTotal: 75000,
          status: "Accepted",
          notes: "",
          createdAt: "03 Dec 2026",
          bookingId: "SH-DEC",
        },
        {
          id: "QT-NOV",
          leadId: "LD-NOV",
          customerName: "Nov Client",
          email: "",
          phone: "",
          destination: "Dubai",
          travellers: 2,
          travelDate: "25 Nov 2026",
          tripTitle: "Dubai Nov",
          sellingPrice: 200000,
          costTotal: 150000,
          status: "Sent",
          notes: "",
          createdAt: "15 Nov 2026",
          bookingId: "SH-NOV",
        },
        {
          id: "QT-JAN",
          leadId: "LD-JAN",
          customerName: "Jan Client",
          email: "",
          phone: "",
          destination: "Swiss",
          travellers: 2,
          travelDate: "20 Jan 2026",
          tripTitle: "Swiss Jan",
          sellingPrice: 400000,
          costTotal: 320000,
          status: "Accepted",
          notes: "",
          createdAt: "10 Jan 2026",
          bookingId: "SH-JAN",
        },
      ];

      const multiBookings: Booking[] = [
        {
          id: "SH-DEC",
          customer: "Dec Client",
          initials: "DC",
          destination: "Bali",
          travelDate: "20 Dec 2026",
          travellers: 2,
          amount: 100000,
          paid: 40000,
          status: "Partially paid",
          quoteId: "QT-DEC",
        },
        {
          id: "SH-NOV",
          customer: "Nov Client",
          initials: "NC",
          destination: "Dubai",
          travelDate: "25 Nov 2026",
          travellers: 2,
          amount: 200000,
          paid: 100000,
          status: "Partially paid",
          quoteId: "QT-NOV",
        },
        {
          id: "SH-JAN",
          customer: "Jan Client",
          initials: "JC",
          destination: "Swiss",
          travelDate: "20 Jan 2026",
          travellers: 2,
          amount: 400000,
          paid: 400000,
          status: "Confirmed",
          quoteId: "QT-JAN",
        },
      ];

      const multiPayments: Payment[] = [
        {
          id: "PY-DEC",
          bookingId: "SH-DEC",
          amount: 40000,
          method: "UPI",
          paidAt: "04 Dec 2026",
          note: "Dec advance",
        },
        {
          id: "PY-NOV",
          bookingId: "SH-NOV",
          amount: 100000,
          method: "Bank transfer",
          paidAt: "16 Nov 2026",
          note: "Nov advance",
        },
        {
          id: "PY-JAN",
          bookingId: "SH-JAN",
          amount: 400000,
          method: "Card",
          paidAt: "12 Jan 2026",
          note: "Jan full",
        },
      ];

      const allPipeline = computePipelineCounts(multiLeads, multiQuotes, multiBookings);
      const allGrossSales = multiBookings.reduce((sum, b) => sum + b.amount, 0);
      const allCollected = multiPayments.reduce((sum, p) => sum + p.amount, 0);
      const allOpenPipeline = multiLeads
        .filter((l) => l.status !== "Lost" && l.status !== "Won")
        .reduce((sum, l) => sum + l.budget, 0);

      render(
        <OverviewDashboard
          bookings={multiBookings}
          leads={multiLeads}
          quotes={multiQuotes}
          payments={multiPayments}
          pipeline={allPipeline}
          grossSales={allGrossSales}
          collectedPayments={allCollected}
          pendingCustomerPayments={allPipeline.outstanding}
          leadPipelineValue={allOpenPipeline}
          totalCashOnHand={540000}
          pendingVendorSummary="₹0"
          onOpenBookTrip={vi.fn()}
          onNavigate={vi.fn()}
        />,
      );

      const kpiGrid = screen.getByRole("region", { name: "Key business metrics" });

      // Default 6 Months (Jul - Dec 2026): includes Nov + Dec, excludes Jan
      expect(within(kpiGrid).getByText("₹3,00,000")).toBeInTheDocument(); // Booked Revenue: 1L + 2L
      expect(within(kpiGrid).getByText("₹1,40,000")).toBeInTheDocument(); // Cash Collected: 40K + 1L
      expect(within(kpiGrid).getByText("₹1,60,000")).toBeInTheDocument(); // Receivables Due: 60K + 1L
      expect(within(kpiGrid).getByText("₹3,20,000")).toBeInTheDocument(); // Open Pipeline: 1.2L + 2L
      expect(screen.getByText("Jul – Dec 2026")).toBeInTheDocument();

      // Switch to This Month (Dec 2026 only)
      fireEvent.click(screen.getByRole("button", { name: "This Month" }));
      expect(within(kpiGrid).getByText("₹1,00,000")).toBeInTheDocument(); // Booked Revenue: 1L
      expect(within(kpiGrid).getByText("₹40,000")).toBeInTheDocument(); // Cash Collected: 40K
      expect(within(kpiGrid).getByText("₹60,000")).toBeInTheDocument(); // Receivables Due: 60K
      expect(within(kpiGrid).getByText("₹1,20,000")).toBeInTheDocument(); // Open Pipeline: 1.2L
      expect(screen.getByText("Dec 2026")).toBeInTheDocument();

      // Switch to All Time (Jan + Nov + Dec)
      fireEvent.click(screen.getByRole("button", { name: "All Time" }));
      expect(within(kpiGrid).getByText("₹7,00,000")).toBeInTheDocument(); // Booked Revenue: 1L + 2L + 4L
      expect(within(kpiGrid).getByText("₹5,40,000")).toBeInTheDocument(); // Cash Collected: 40K + 1L + 4L

      // Switch to Custom and choose Nov 1 - Nov 30, 2026
      fireEvent.click(screen.getByRole("button", { name: /Custom/i }));
      const fromInput = screen.getByLabelText("Custom from date");
      const toInput = screen.getByLabelText("Custom to date");
      fireEvent.change(fromInput, { target: { value: "2026-11-01" } });
      fireEvent.change(toInput, { target: { value: "2026-11-30" } });

      expect(screen.getByText("30 days")).toBeInTheDocument();
      expect(screen.getAllByText("01 Nov – 30 Nov 2026").length).toBeGreaterThanOrEqual(1);
      expect(within(kpiGrid).getAllByText("₹2,00,000")).toHaveLength(2); // Booked Revenue & Open Pipeline
      expect(within(kpiGrid).getAllByText("₹1,00,000")).toHaveLength(2); // Cash Collected & Receivables Due
    } finally {
      vi.useRealTimers();
    }
  });
});
