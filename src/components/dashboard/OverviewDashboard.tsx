import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Building2,
  CalendarCheck2,
  CalendarClock,
  CalendarDays,
  CalendarRange,
  CheckCircle2,
  CircleDollarSign,
  Compass,
  FileCheck2,
  FileText,
  HandCoins,
  MessageSquarePlus,
  PhoneCall,
  Plane,
  Plus,
  Search,
  Send,
  Sparkles,
  Target,
  TrendingUp,
  Users,
  WalletCards,
} from "lucide-react";
import { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Pie,
  PieChart,
  XAxis,
  YAxis,
} from "recharts";

import { Button } from "@/components/ui/button";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import type { Section } from "@/lib/desk-modules";
import { computeGroupTripStats } from "@/lib/group-trips";
import { getLeadCallbackInfo, getPipelineColumn } from "@/lib/lead-utils";
import type {
  Booking,
  BookingStatus,
  Customer,
  GroupTrip,
  Lead,
  Payment,
  Quote,
} from "@/lib/travel-data";
import {
  computeRevenueTrend,
  formatCurrency,
  formatLocalIsoDate,
  getBookingEffectiveIsoDate,
  isIsoDateInRange,
  parseDeskIsoDate,
  resolveHeroDateRange,
  type HeroTimeframe,
} from "@/lib/travel-finance";
import { computePipelineCounts, type PipelineCounts } from "@/lib/travel-pipeline";

export type DashboardSection = Section;

export type OverviewViewTarget =
  | { kind: "booking"; id: string }
  | { kind: "lead"; id: string }
  | { kind: "customer"; id: string }
  | { kind: "quote"; id: string };

type OverviewDashboardProps = {
  bookings: Booking[];
  leads: Lead[];
  quotes: Quote[];
  payments: Payment[];
  groupTrips?: GroupTrip[];
  customers?: Customer[];
  pipeline: PipelineCounts;
  grossSales: number;
  collectedPayments: number;
  pendingCustomerPayments: number;
  leadPipelineValue: number;
  totalCashOnHand: number;
  pendingVendorSummary: string;
  onOpenBookTrip: () => void;
  onOpenNewLead?: () => void;
  onOpenNewQuote?: () => void;
  onOpenNewGroupTrip?: () => void;
  onOpenLeadFollowUp?: (lead: Lead) => void;
  onBookLead?: (lead: Lead) => void;
  onViewRecord?: (target: OverviewViewTarget) => void;
  onNavigateLeadsStage?: (leadFilter: string, followUpFilter?: string) => void;
  onNavigate: (section: DashboardSection) => void;
};

const revenueChartConfig = {
  sales: {
    label: "Gross Invoiced",
    theme: { light: "#ea580c", dark: "#fb923c" },
  },
  profit: {
    label: "Realized Margin",
    theme: { light: "#f59e0b", dark: "#fbbf24" },
  },
  marginPct: {
    label: "Margin %",
    theme: { light: "#e11d48", dark: "#fb7185" },
  },
} satisfies ChartConfig;

const overviewCurveConfig = {
  sales: {
    label: "Revenue",
    theme: { light: "#ea580c", dark: "#fb923c" },
  },
} satisfies ChartConfig;

const destinationChartConfig = {
  collected: {
    label: "Collected",
    theme: { light: "#ea580c", dark: "#fb923c" },
  },
  due: {
    label: "Balance Due",
    theme: { light: "#fed7aa", dark: "#431407" },
  },
} satisfies ChartConfig;

const statusChartConfig = {
  Confirmed: {
    label: "Confirmed",
    theme: { light: "#16a34a", dark: "#4ade80" },
  },
  "Partially paid": {
    label: "Partially paid",
    theme: { light: "#f59e0b", dark: "#fbbf24" },
  },
  "Awaiting payment": {
    label: "Awaiting payment",
    theme: { light: "#64748b", dark: "#94a3b8" },
  },
  Closed: {
    label: "Closed",
    theme: { light: "#3b82f6", dark: "#60a5fa" },
  },
} satisfies ChartConfig;

const STATUS_COLORS: Record<BookingStatus, string> = {
  Confirmed: "var(--color-Confirmed)",
  "Partially paid": "var(--color-Partially-paid)",
  "Awaiting payment": "var(--color-Awaiting-payment)",
  Closed: "var(--color-Closed)",
};

function formatCompactINR(value: number) {
  if (value >= 10000000) return `₹${(value / 10000000).toFixed(1)}Cr`;
  if (value >= 100000) return `₹${(value / 100000).toFixed(1)}L`;
  if (value >= 1000) return `₹${Math.round(value / 1000)}K`;
  return `₹${value}`;
}

export function RevenueAnalyticsChart({
  bookings,
  quotes,
  payments,
  granularity = "month",
  periodLabel,
}: {
  bookings: Booking[];
  quotes: Quote[];
  payments: Payment[];
  granularity?: "day" | "month";
  periodLabel?: string;
}) {
  const [chartMode, setChartMode] = useState<"volume" | "margin">("volume");

  const chartData = useMemo(
    () => computeRevenueTrend(bookings, quotes, payments, { granularity, limit: null }),
    [bookings, granularity, payments, quotes],
  );

  const totalSales = chartData.reduce((sum, item) => sum + item.sales, 0);
  const totalProfit = chartData.reduce((sum, item) => sum + item.profit, 0);
  const avgMargin = totalSales > 0 ? ((totalProfit / totalSales) * 100).toFixed(1) : "0.0";
  const latest = chartData.at(-1);
  const previous = chartData.at(-2);
  const momDelta =
    latest && previous && previous.sales > 0
      ? Math.round(((latest.sales - previous.sales) / previous.sales) * 100)
      : 0;

  return (
    <div className="revenue-chart-wrap">
      <div className="chart-summary">
        <div className="chart-summary-metrics">
          <div>
            <span className="metric-label">
              {periodLabel
                ? `${periodLabel} · Gross Invoiced`
                : chartData.length > 0
                  ? `${chartData.length}-Month Gross Invoiced`
                  : "Gross Invoiced"}
            </span>
            <div className="chart-total-row">
              <strong className="chart-total">{formatCompactINR(totalSales)}</strong>
              {chartData.length >= 2 && (
                <span className="chart-delta-pill" data-positive={momDelta >= 0}>
                  <TrendingUp size={12} />
                  {momDelta >= 0 ? `+${momDelta}%` : `${momDelta}%`} MoM
                </span>
              )}
            </div>
          </div>
          <div className="chart-sub-stat">
            <span>Realized Margin</span>
            <strong>
              {formatCompactINR(totalProfit)} <em>({avgMargin}%)</em>
            </strong>
          </div>
        </div>

        <div className="chart-controls">
          <div className="chart-mode-toggle" role="tablist" aria-label="Revenue chart mode">
            <button
              type="button"
              role="tab"
              aria-selected={chartMode === "volume"}
              data-active={chartMode === "volume"}
              onClick={() => setChartMode("volume")}
            >
              Volume
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={chartMode === "margin"}
              data-active={chartMode === "margin"}
              onClick={() => setChartMode("margin")}
            >
              Margin %
            </button>
          </div>
          {chartMode === "volume" && (
            <div className="chart-legend">
              <span>
                <i className="legend-dot indigo" /> Invoiced
              </span>
              <span>
                <i className="legend-dot profit" /> Margin
              </span>
            </div>
          )}
        </div>
      </div>

      {chartData.length === 0 ? (
        <div className="empty-state">No booking revenue recorded in database yet.</div>
      ) : (
        <ChartContainer
          config={revenueChartConfig}
          className="aspect-auto h-[232px] w-full"
          aria-label="Monthly sales and gross margin analytics"
        >
          {chartMode === "volume" ? (
            <ComposedChart data={chartData} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis
                dataKey="month"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                fontSize={12}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                tickMargin={6}
                fontSize={11}
                tickFormatter={(value) => formatCompactINR(Number(value))}
              />
              <ChartTooltip
                cursor={{ fill: "var(--color-muted)", opacity: 0.45 }}
                content={
                  <ChartTooltipContent
                    formatter={(value, name) => {
                      const label = name === "sales" ? "Gross Invoiced" : "Realized Margin";
                      return (
                        <div className="flex flex-1 items-center justify-between gap-4">
                          <span className="text-muted-foreground">{label}</span>
                          <span className="font-mono font-semibold tabular-nums">
                            {formatCurrency(Number(value))}
                          </span>
                        </div>
                      );
                    }}
                  />
                }
              />
              <Bar dataKey="sales" fill="var(--color-sales)" radius={[6, 6, 0, 0]} barSize={22} />
              <Bar dataKey="profit" fill="var(--color-profit)" radius={[6, 6, 0, 0]} barSize={22} />
              <Line
                type="monotone"
                dataKey="profit"
                stroke="var(--color-profit)"
                strokeWidth={2}
                dot={{ r: 3, strokeWidth: 0 }}
                activeDot={{ r: 5 }}
              />
            </ComposedChart>
          ) : (
            <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -14, bottom: 0 }}>
              <defs>
                <linearGradient id="marginAreaGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--color-marginPct)" stopOpacity={0.32} />
                  <stop offset="95%" stopColor="var(--color-marginPct)" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis
                dataKey="month"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                fontSize={12}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                tickMargin={6}
                fontSize={11}
                domain={[0, 100]}
                tickFormatter={(value) => `${value}%`}
              />
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    formatter={(value) => (
                      <div className="flex flex-1 items-center justify-between gap-4">
                        <span className="text-muted-foreground">Gross Margin</span>
                        <span className="font-mono font-semibold tabular-nums">{value}%</span>
                      </div>
                    )}
                  />
                }
              />
              <Area
                type="monotone"
                dataKey="marginPct"
                stroke="var(--color-marginPct)"
                strokeWidth={2.5}
                fill="url(#marginAreaGradient)"
                dot={{ r: 3.5, fill: "var(--color-marginPct)", strokeWidth: 0 }}
                activeDot={{ r: 5.5 }}
              />
            </AreaChart>
          )}
        </ChartContainer>
      )}
    </div>
  );
}

export function OverviewDashboard({
  bookings,
  leads,
  quotes,
  payments,
  groupTrips = [],
  customers = [],
  pipeline,
  grossSales,
  collectedPayments,
  pendingCustomerPayments,
  leadPipelineValue,
  totalCashOnHand,
  pendingVendorSummary,
  onOpenBookTrip,
  onOpenNewLead,
  onOpenNewQuote,
  onOpenNewGroupTrip,
  onOpenLeadFollowUp,
  onBookLead,
  onViewRecord,
  onNavigateLeadsStage,
  onNavigate,
}: OverviewDashboardProps) {
  const [timeframe, setTimeframe] = useState<HeroTimeframe>("six_months");
  const [customFrom, setCustomFrom] = useState<string>(() => {
    const now = new Date();
    return formatLocalIsoDate(new Date(now.getFullYear(), now.getMonth(), 1, 12, 0, 0, 0));
  });
  const [customTo, setCustomTo] = useState<string>(() => formatLocalIsoDate(new Date()));
  const [homeQuery, setHomeQuery] = useState("");

  const dateRange = useMemo(
    () => resolveHeroDateRange(timeframe, customFrom, customTo),
    [customFrom, customTo, timeframe],
  );

  const isAllTime = timeframe === "all";

  const filteredBookings = useMemo(() => {
    if (isAllTime) return bookings;
    return bookings.filter((booking) =>
      isIsoDateInRange(
        getBookingEffectiveIsoDate(booking, quotes, payments),
        dateRange.startIso,
        dateRange.endIso,
      ),
    );
  }, [bookings, dateRange.endIso, dateRange.startIso, isAllTime, payments, quotes]);

  const filteredLeads = useMemo(() => {
    if (isAllTime) return leads;
    return leads.filter((lead) =>
      isIsoDateInRange(
        parseDeskIsoDate(lead.createdAt) ??
          parseDeskIsoDate(lead.travelDate) ??
          parseDeskIsoDate(lead.followUp),
        dateRange.startIso,
        dateRange.endIso,
      ),
    );
  }, [dateRange.endIso, dateRange.startIso, isAllTime, leads]);

  const filteredQuotes = useMemo(() => {
    if (isAllTime) return quotes;
    return quotes.filter((quote) =>
      isIsoDateInRange(
        parseDeskIsoDate(quote.createdAt) ?? parseDeskIsoDate(quote.travelDate),
        dateRange.startIso,
        dateRange.endIso,
      ),
    );
  }, [dateRange.endIso, dateRange.startIso, isAllTime, quotes]);

  const filteredPayments = useMemo(() => {
    if (isAllTime) return payments;
    return payments.filter((payment) =>
      isIsoDateInRange(parseDeskIsoDate(payment.paidAt), dateRange.startIso, dateRange.endIso),
    );
  }, [dateRange.endIso, dateRange.startIso, isAllTime, payments]);

  const periodPipeline = useMemo(
    () =>
      isAllTime
        ? pipeline
        : computePipelineCounts(filteredLeads, filteredQuotes, filteredBookings),
    [filteredBookings, filteredLeads, filteredQuotes, isAllTime, pipeline],
  );

  const periodGrossSales = useMemo(
    () =>
      isAllTime
        ? grossSales
        : filteredBookings.reduce((sum, booking) => sum + booking.amount, 0),
    [filteredBookings, grossSales, isAllTime],
  );

  const periodCollectedPayments = useMemo(
    () =>
      isAllTime
        ? collectedPayments
        : filteredPayments.reduce((sum, payment) => sum + payment.amount, 0),
    [collectedPayments, filteredPayments, isAllTime],
  );

  const periodPendingCustomerPayments = isAllTime
    ? pendingCustomerPayments
    : periodPipeline.outstanding;

  const periodLeadPipelineValue = useMemo(
    () =>
      isAllTime
        ? leadPipelineValue
        : filteredLeads
            .filter((lead) => lead.status !== "Lost" && lead.status !== "Won")
            .reduce((sum, lead) => sum + lead.budget, 0),
    [filteredLeads, isAllTime, leadPipelineValue],
  );

  const periodBookedPaid = useMemo(
    () => filteredBookings.reduce((sum, booking) => sum + booking.paid, 0),
    [filteredBookings],
  );

  const collectionRate =
    periodGrossSales > 0
      ? Math.min(
          100,
          Math.round(
            ((isAllTime ? periodCollectedPayments : periodBookedPaid) / periodGrossSales) * 100,
          ),
        )
      : 0;
  const wonLeads = filteredLeads.filter((lead) => lead.status === "Won").length;
  const leadConversionRate =
    filteredLeads.length > 0 ? Math.round((wonLeads / filteredLeads.length) * 100) : 0;

  const visibleTrend = useMemo(
    () =>
      computeRevenueTrend(filteredBookings, quotes, payments, {
        granularity: dateRange.granularity,
        limit: null,
      }),
    [dateRange.granularity, filteredBookings, payments, quotes],
  );

  const peakMonth = useMemo(() => {
    if (visibleTrend.length === 0) return null;
    return visibleTrend.reduce(
      (best, item) => (item.sales > best.sales ? item : best),
      visibleTrend[0]!,
    );
  }, [visibleTrend]);

  const trendLatest = visibleTrend.at(-1);
  const trendPrevious = visibleTrend.at(-2);
  const trendDeltaPct =
    trendLatest && trendPrevious && trendPrevious.sales > 0
      ? Math.round(((trendLatest.sales - trendPrevious.sales) / trendPrevious.sales) * 100)
      : collectionRate;

  const activeQuotesCount = useMemo(
    () =>
      filteredQuotes.filter((quote) => quote.status === "Sent" || quote.status === "Draft").length,
    [filteredQuotes],
  );

  const quoteAcceptanceValue = useMemo(
    () =>
      filteredQuotes
        .filter((quote) => quote.status === "Sent" || quote.status === "Draft")
        .reduce((sum, quote) => sum + quote.sellingPrice, 0),
    [filteredQuotes],
  );

  const liveActiveQuotesCount = useMemo(
    () => quotes.filter((quote) => quote.status === "Sent" || quote.status === "Draft").length,
    [quotes],
  );

  const liveQuoteAcceptanceValue = useMemo(
    () =>
      quotes
        .filter((quote) => quote.status === "Sent" || quote.status === "Draft")
        .reduce((sum, quote) => sum + quote.sellingPrice, 0),
    [quotes],
  );

  const salesFunnelTiers = useMemo(() => {
    const groups = {
      New: filteredLeads.filter((lead) => getPipelineColumn(lead.status) === "New"),
      Contacted: filteredLeads.filter((lead) => getPipelineColumn(lead.status) === "Contacted"),
      "Proposal Sent": filteredLeads.filter(
        (lead) => getPipelineColumn(lead.status) === "Proposal sent",
      ),
      Won: filteredLeads.filter((lead) => getPipelineColumn(lead.status) === "Won"),
      Lost: filteredLeads.filter((lead) => getPipelineColumn(lead.status) === "Lost"),
    };

    const specs = [
      { key: "New", filter: "New", tone: "blue", widthPct: 100 },
      { key: "Contacted", filter: "Contacted", tone: "indigo", widthPct: 86 },
      { key: "Proposal Sent", filter: "Proposal sent", tone: "teal", widthPct: 72 },
      { key: "Won", filter: "Won", tone: "amber", widthPct: 58 },
      { key: "Lost", filter: "Lost", tone: "coral", widthPct: 44 },
    ] as const;

    return specs.map((spec) => {
      const items = groups[spec.key];
      return {
        ...spec,
        count: items.length,
        budget: items.reduce((sum, lead) => sum + (lead.budget || 0), 0),
      };
    });
  }, [filteredLeads]);

  const followUpQueue = useMemo(() => {
    const open = leads
      .filter((lead) => lead.status !== "Won" && lead.status !== "Lost")
      .map((lead) => ({
        lead,
        info: getLeadCallbackInfo(lead),
      }));

    const rank = (item: (typeof open)[number]) => {
      if (item.info.isOverdue) return 0;
      if (item.info.isToday) return 1;
      if (item.lead.priority === "Hot") return 2;
      if (item.info.urgency === "upcoming") return 3;
      return 4;
    };

    open.sort((a, b) => rank(a) - rank(b));

    const overdueCount = open.filter((item) => item.info.isOverdue).length;
    const dueTodayCount = open.filter((item) => item.info.isToday).length;

    return {
      items: open.slice(0, 4),
      overdueCount,
      dueTodayCount,
      openCount: open.length,
    };
  }, [leads]);

  const missingDocsBookingsCount = useMemo(() => {
    return bookings.filter((booking) => {
      if (booking.status === "Closed") return false;
      const required = booking.requiredDocs ?? [];
      if (required.length === 0) return false;
      const customer = customers.find((item) => item.id === booking.customerId);
      if (!customer) return true;
      const uploadedTypes = new Set(
        (customer.members ?? []).flatMap((member) =>
          (member.documents ?? []).map((doc) => doc.type.toLowerCase()),
        ),
      );
      return required.some((req) => !uploadedTypes.has(req.toLowerCase()));
    }).length;
  }, [bookings, customers]);

  const instantSearchResults = useMemo(() => {
    const q = homeQuery.trim().toLowerCase();
    if (q.length < 2) return [];

    const results: Array<{
      id: string;
      kindLabel: string;
      title: string;
      subtitle: string;
      badge: string;
      onOpen: () => void;
    }> = [];

    for (const lead of leads) {
      if (
        lead.name.toLowerCase().includes(q) ||
        lead.destination.toLowerCase().includes(q) ||
        lead.id.toLowerCase().includes(q) ||
        lead.phone.toLowerCase().includes(q)
      ) {
        results.push({
          id: `lead-${lead.id}`,
          kindLabel: "Lead",
          title: lead.name,
          subtitle: `${lead.id} · ${lead.destination} · ${formatCompactINR(lead.budget)}`,
          badge: lead.status,
          onOpen: () =>
            onViewRecord ? onViewRecord({ kind: "lead", id: lead.id }) : onNavigate("Leads"),
        });
      }
    }

    for (const booking of bookings) {
      if (
        booking.customer.toLowerCase().includes(q) ||
        booking.destination.toLowerCase().includes(q) ||
        booking.id.toLowerCase().includes(q)
      ) {
        results.push({
          id: `booking-${booking.id}`,
          kindLabel: "Booking",
          title: `${booking.customer} · ${booking.destination}`,
          subtitle: `${booking.id} · ${booking.travelDate} · ${formatCompactINR(booking.amount)}`,
          badge: booking.status,
          onOpen: () =>
            onViewRecord
              ? onViewRecord({ kind: "booking", id: booking.id })
              : onNavigate("Bookings"),
        });
      }
    }

    for (const quote of quotes) {
      if (
        quote.customerName.toLowerCase().includes(q) ||
        quote.tripTitle.toLowerCase().includes(q) ||
        quote.destination.toLowerCase().includes(q) ||
        quote.id.toLowerCase().includes(q)
      ) {
        results.push({
          id: `quote-${quote.id}`,
          kindLabel: "Quote",
          title: `${quote.tripTitle} (${quote.customerName})`,
          subtitle: `${quote.id} · ${formatCompactINR(quote.sellingPrice)}`,
          badge: quote.status,
          onOpen: () =>
            onViewRecord ? onViewRecord({ kind: "quote", id: quote.id }) : onNavigate("Quotes"),
        });
      }
    }

    for (const customer of customers) {
      if (
        customer.name.toLowerCase().includes(q) ||
        customer.email.toLowerCase().includes(q) ||
        customer.phone.toLowerCase().includes(q) ||
        customer.id.toLowerCase().includes(q)
      ) {
        results.push({
          id: `customer-${customer.id}`,
          kindLabel: "Client",
          title: customer.name,
          subtitle: `${customer.id} · ${customer.trips} trips · ${formatCompactINR(customer.spent)}`,
          badge: customer.nextTrip || "Profile",
          onOpen: () =>
            onViewRecord
              ? onViewRecord({ kind: "customer", id: customer.id })
              : onNavigate("Customers"),
        });
      }
    }

    for (const trip of groupTrips) {
      if (
        trip.title.toLowerCase().includes(q) ||
        trip.destination.toLowerCase().includes(q) ||
        trip.id.toLowerCase().includes(q)
      ) {
        results.push({
          id: `group-${trip.id}`,
          kindLabel: "Group Trip",
          title: trip.title,
          subtitle: `${trip.id} · ${trip.destination} · ${trip.departureDate}`,
          badge: trip.status,
          onOpen: () => onNavigate("Strangers Trips"),
        });
      }
    }

    return results.slice(0, 6);
  }, [bookings, customers, groupTrips, homeQuery, leads, onNavigate, onViewRecord, quotes]);

  const activeGroupTrips = useMemo(() => {
    return groupTrips
      .filter((trip) => trip.status !== "Cancelled" && trip.status !== "Completed")
      .slice(0, 3)
      .map((trip) => ({
        trip,
        stats: computeGroupTripStats(trip),
      }));
  }, [groupTrips]);

  const bookingStatusData = useMemo(() => {
    const statuses: BookingStatus[] = ["Confirmed", "Partially paid", "Awaiting payment", "Closed"];
    return statuses
      .map((status) => {
        const items = filteredBookings.filter((booking) => booking.status === status);
        return {
          status,
          key: status.replace(/\s+/g, "-"),
          count: items.length,
          amount: items.reduce((sum, booking) => sum + booking.amount, 0),
          fill: STATUS_COLORS[status],
        };
      })
      .filter((item) => item.count > 0);
  }, [filteredBookings]);

  const destinationPerformance = useMemo(() => {
    const map = new Map<
      string,
      {
        destination: string;
        collected: number;
        due: number;
        total: number;
        count: number;
        pax: number;
      }
    >();

    for (const booking of filteredBookings) {
      const label = booking.destination.split(",")[0]?.trim() || booking.destination;
      const current = map.get(label) ?? {
        destination: label,
        collected: 0,
        due: 0,
        total: 0,
        count: 0,
        pax: 0,
      };
      const due = Math.max(booking.amount - booking.paid, 0);
      current.collected += booking.paid;
      current.due += due;
      current.total += booking.amount;
      current.count += 1;
      current.pax += booking.travellers;
      map.set(label, current);
    }

    return Array.from(map.values())
      .sort((a, b) => b.total - a.total)
      .slice(0, 6);
  }, [filteredBookings]);

  const leadFunnelStages = useMemo(() => {
    const stages = ["New", "Contacted", "Qualified", "Proposal sent", "Won"] as const;
    const rows = stages.map((stage) => {
      const matched = filteredLeads.filter((lead) => lead.status === stage);
      return {
        stage,
        count: matched.length,
        budget: matched.reduce((sum, lead) => sum + lead.budget, 0),
      };
    });
    const maxCount = Math.max(...rows.map((row) => row.count), 1);
    return rows.map((row) => ({
      ...row,
      widthPct: Math.max((row.count / maxCount) * 100, row.count > 0 ? 14 : 4),
    }));
  }, [filteredLeads]);

  const paymentMethodMix = useMemo(() => {
    const totals = new Map<string, number>();
    for (const payment of filteredPayments) {
      totals.set(payment.method, (totals.get(payment.method) ?? 0) + payment.amount);
    }
    return Array.from(totals.entries())
      .map(([method, amount]) => ({
        method,
        amount,
        share:
          periodCollectedPayments > 0 ? Math.round((amount / periodCollectedPayments) * 100) : 0,
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [filteredPayments, periodCollectedPayments]);

  const upcomingDepartures = useMemo(
    () => bookings.filter((booking) => booking.status !== "Closed").slice(0, 4),
    [bookings],
  );

  const jumpToLeads = (filter = "All leads", followUpFilter = "All") => {
    if (onNavigateLeadsStage) {
      onNavigateLeadsStage(filter, followUpFilter);
    } else {
      onNavigate("Leads");
    }
  };

  return (
    <div className="dash-root">
      {/* Scenic Travel Hero Command Banner (pure inline SVG artwork, zero <img> tags) */}
      <section className="dash-hero" aria-label="Travel desk command hero">
        <div className="dash-hero-art" aria-hidden="true">
          <svg className="dash-hero-svg" viewBox="0 0 640 220" preserveAspectRatio="xMidYMid slice">
            <defs>
              <linearGradient id="heroSkySun" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#fff7ed" stopOpacity="0.92" />
                <stop offset="100%" stopColor="#fdba74" stopOpacity="0.24" />
              </linearGradient>
              <linearGradient id="heroContrail" x1="0%" y1="100%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
                <stop offset="100%" stopColor="#ffffff" stopOpacity="0.86" />
              </linearGradient>
            </defs>
            <circle cx="465" cy="56" r="46" fill="url(#heroSkySun)" />
            <ellipse cx="140" cy="54" rx="58" ry="16" fill="#ffffff" fillOpacity="0.56" />
            <ellipse cx="320" cy="42" rx="74" ry="18" fill="#ffffff" fillOpacity="0.48" />
            <ellipse cx="555" cy="82" rx="64" ry="15" fill="#ffffff" fillOpacity="0.52" />
            {/* Landmark silhouettes */}
            <g fill="#c2410c" fillOpacity="0.13">
              {/* Mountains */}
              <path d="M0 220 L85 138 L165 186 L235 128 L330 220 Z" />
              {/* Eiffel silhouette */}
              <path d="M368 220 L382 145 L387 104 L391 104 L396 145 L410 220 L398 220 L393 185 L385 185 L380 220 Z" />
              {/* Modern skyline & dome */}
              <rect x="435" y="152" width="22" height="68" rx="2" />
              <rect x="464" y="132" width="18" height="88" rx="2" />
              <path d="M492 220 L501 96 L505 96 L514 220 Z" />
              <rect x="525" y="148" width="26" height="72" rx="2" />
              <path d="M565 220 C570 175 612 175 620 220 Z" />
            </g>
            {/* Contrail & ascending airplane */}
            <path
              d="M90 165 Q240 120 392 64"
              stroke="url(#heroContrail)"
              strokeWidth="4"
              strokeLinecap="round"
              fill="none"
            />
            <g transform="translate(392, 54) rotate(-18)">
              <path
                d="M0 10 L36 4 L48 8 L36 13 L18 16 L8 28 L3 28 L9 15 L-8 14 L-14 21 L-18 21 L-13 11 L-18 3 L-14 3 L-6 9 Z"
                fill="#ffffff"
                fillOpacity="0.96"
              />
              <path d="M8 10 L18 -4 L23 -4 L19 9 Z" fill="#ffedd5" fillOpacity="0.94" />
            </g>
          </svg>
        </div>

        <div className="dash-hero-inner">
          <div className="dash-hero-copy">
            <span className="dash-hero-badge">
              <Plane size={13} /> SHIV Travel Desk · Executive Command
            </span>
            <h1>Dream Bigger, Travel Further</h1>
            <p>
              Your complete travel business workspace — live pipeline, revenue pulse &amp;
              today&apos;s follow-up queue.
            </p>
            <div className="dash-hero-actions">
              <Button className="button-hero" onClick={onOpenBookTrip}>
                <Plus size={16} /> Book a Trip
              </Button>
              <Button
                variant="outline"
                className="dash-hero-btn-soft"
                onClick={() => (onOpenNewLead ? onOpenNewLead() : onNavigate("Leads"))}
              >
                <Plus size={14} /> New Lead
              </Button>
              <Button
                variant="outline"
                className="dash-hero-btn-soft"
                onClick={() => (onOpenNewQuote ? onOpenNewQuote() : onNavigate("Quotes"))}
              >
                <FileText size={14} /> New Quote
              </Button>
              <Button
                variant="outline"
                className="dash-hero-btn-soft"
                onClick={() => onNavigate("Custom Trip Builder")}
              >
                <Sparkles size={14} /> Trip Builder
              </Button>
            </div>
          </div>

          <div className="dash-hero-controls">
            <div className="dash-timeframe-pills" role="group" aria-label="Dashboard period">
              <button
                type="button"
                data-active={timeframe === "month"}
                onClick={() => setTimeframe("month")}
              >
                This Month
              </button>
              <button
                type="button"
                data-active={timeframe === "six_months"}
                onClick={() => setTimeframe("six_months")}
              >
                6 Months
              </button>
              <button
                type="button"
                data-active={timeframe === "all"}
                onClick={() => setTimeframe("all")}
              >
                All Time
              </button>
              <button
                type="button"
                data-active={timeframe === "custom"}
                onClick={() => setTimeframe("custom")}
              >
                <CalendarRange size={12} /> Custom
              </button>
            </div>
            {timeframe === "custom" && (
              <div className="dash-custom-date-bar" role="group" aria-label="Custom date range">
                <label className="dash-custom-date-field">
                  <span>From</span>
                  <input
                    type="date"
                    aria-label="Custom from date"
                    value={customFrom}
                    max={customTo || undefined}
                    onChange={(event) => {
                      const nextFrom = event.target.value;
                      setCustomFrom(nextFrom);
                      if (nextFrom && customTo && nextFrom > customTo) {
                        setCustomTo(nextFrom);
                      }
                    }}
                  />
                </label>
                <span className="dash-custom-date-sep" aria-hidden="true">
                  →
                </span>
                <label className="dash-custom-date-field">
                  <span>To</span>
                  <input
                    type="date"
                    aria-label="Custom to date"
                    value={customTo}
                    min={customFrom || undefined}
                    onChange={(event) => {
                      const nextTo = event.target.value;
                      setCustomTo(nextTo);
                      if (nextTo && customFrom && nextTo < customFrom) {
                        setCustomFrom(nextTo);
                      }
                    }}
                  />
                </label>
                {dateRange.dayCount !== null && (
                  <span className="dash-custom-date-span">
                    {dateRange.dayCount} {dateRange.dayCount === 1 ? "day" : "days"}
                  </span>
                )}
              </div>
            )}
            <div className="dash-hero-pulse-grid">
              <div className="dash-hero-pulse-pill">
                <CalendarDays size={13} />
                <span>{dateRange.label}</span>
              </div>
              <div className="dash-hero-pulse-pill">
                <Target size={13} />
                <span>{periodPipeline.leadsOpen} open leads</span>
              </div>
              <div className="dash-hero-pulse-pill">
                <Compass size={13} />
                <span>{periodPipeline.bookingsOpen} active trips</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Row 1: Vibrant Executive KPI Grid */}
      <section className="dash-kpi-grid" aria-label="Key business metrics">
        <button
          type="button"
          className="dash-kpi-card dash-kpi-card-blue"
          onClick={() => onNavigate("Leads")}
        >
          <div className="dash-kpi-top">
            <span className="dash-kpi-icon-circle blue">
              <Users size={18} />
            </span>
            <div className="dash-kpi-head-copy">
              <span className="dash-kpi-label">Open Pipeline</span>
              <strong className="dash-kpi-value">{formatCurrency(periodLeadPipelineValue)}</strong>
            </div>
          </div>
          <div className="dash-kpi-foot">
            <span className="dash-pill blue">{filteredLeads.length} total leads</span>
            <span className="dash-kpi-hint">{leadConversionRate}% win rate</span>
          </div>
        </button>

        <button
          type="button"
          className="dash-kpi-card dash-kpi-card-green"
          onClick={() => onNavigate("Bookings")}
        >
          <div className="dash-kpi-top">
            <span className="dash-kpi-icon-circle green">
              <CalendarCheck2 size={18} />
            </span>
            <div className="dash-kpi-head-copy">
              <span className="dash-kpi-label">Booked Revenue</span>
              <strong className="dash-kpi-value">{formatCurrency(periodGrossSales)}</strong>
            </div>
          </div>
          <div className="dash-kpi-progress">
            <div className="dash-progress-track">
              <div
                className="dash-progress-fill"
                style={{ width: `${Math.min(collectionRate, 100)}%` }}
              />
            </div>
            <span className="dash-kpi-meta">
              <span>{collectionRate}% collected</span>
              <span>{filteredBookings.length} files</span>
            </span>
          </div>
        </button>

        <button
          type="button"
          className="dash-kpi-card dash-kpi-card-purple"
          onClick={() => onNavigate("Finance")}
        >
          <div className="dash-kpi-top">
            <span className="dash-kpi-icon-circle purple">
              <BadgeCheck size={18} />
            </span>
            <div className="dash-kpi-head-copy">
              <span className="dash-kpi-label">Cash Collected</span>
              <strong className="dash-kpi-value">{formatCurrency(periodCollectedPayments)}</strong>
            </div>
          </div>
          <div className="dash-kpi-foot">
            <span className="dash-pill purple">{activeQuotesCount} active quotes</span>
            <span className="dash-kpi-hint">
              {filteredPayments.length} receipts · {formatCompactINR(periodPipeline.quoteMargin)}{" "}
              margin
            </span>
          </div>
        </button>

        <button
          type="button"
          className="dash-kpi-card dash-kpi-card-amber"
          onClick={() => onNavigate("Bookings")}
        >
          <div className="dash-kpi-top">
            <span className="dash-kpi-icon-circle amber">
              <HandCoins size={18} />
            </span>
            <div className="dash-kpi-head-copy">
              <span className="dash-kpi-label">Receivables Due</span>
              <strong className="dash-kpi-value">
                {formatCurrency(periodPendingCustomerPayments)}
              </strong>
            </div>
          </div>
          <div className="dash-kpi-foot">
            <span className="dash-pill warning">
              {periodPipeline.awaitingPayment + periodPipeline.partiallyPaid} files due
            </span>
            <span className="dash-kpi-hint">
              {periodPipeline.awaitingPayment} unpaid · {periodPipeline.partiallyPaid} partial
            </span>
          </div>
        </button>
      </section>

      {/* Super Feature: Instant Desk Spotlight Search + Live Priority Action Radar */}
      <section className="dash-command-strip" aria-label="Quick desk finder and action radar">
        <div className="dash-spotlight-wrap">
          <label className="dash-spotlight-input">
            <Search size={15} aria-hidden="true" />
            <input
              type="search"
              value={homeQuery}
              onChange={(event) => setHomeQuery(event.target.value)}
              placeholder="Quick jump to any lead, booking, quote, client, or group trip..."
              aria-label="Quick jump across desk records"
            />
            {homeQuery.trim().length > 0 && (
              <button
                type="button"
                className="dash-spotlight-clear"
                onClick={() => setHomeQuery("")}
              >
                Clear
              </button>
            )}
          </label>
          {homeQuery.trim().length >= 2 && (
            <div className="dash-spotlight-results" role="region" aria-label="Quick jump matches">
              {instantSearchResults.length === 0 ? (
                <div className="dash-spotlight-empty">
                  No matching records for &ldquo;{homeQuery}&rdquo;.
                </div>
              ) : (
                instantSearchResults.map((result) => (
                  <button
                    key={result.id}
                    type="button"
                    className="dash-spotlight-item"
                    onClick={() => {
                      setHomeQuery("");
                      result.onOpen();
                    }}
                  >
                    <span className="dash-spotlight-kind">{result.kindLabel}</span>
                    <span className="dash-spotlight-text">
                      <strong>{result.title}</strong>
                      <small>{result.subtitle}</small>
                    </span>
                    <span className="dash-spotlight-badge">{result.badge}</span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        <div className="dash-radar-pills" aria-label="Priority action radar">
          <button
            type="button"
            className="dash-radar-chip"
            data-tone={followUpQueue.overdueCount > 0 ? "danger" : "ok"}
            onClick={() =>
              jumpToLeads("All leads", followUpQueue.overdueCount > 0 ? "Overdue" : "All")
            }
          >
            <AlertCircle size={14} />
            <span>
              {followUpQueue.overdueCount > 0
                ? `${followUpQueue.overdueCount} Overdue`
                : "0 Overdue"}
            </span>
          </button>
          <button
            type="button"
            className="dash-radar-chip"
            data-tone={followUpQueue.dueTodayCount > 0 ? "warn" : "neutral"}
            onClick={() =>
              jumpToLeads("All leads", followUpQueue.dueTodayCount > 0 ? "Due Today" : "All")
            }
          >
            <CalendarClock size={14} />
            <span>{followUpQueue.dueTodayCount} Due Today</span>
          </button>
          <button
            type="button"
            className="dash-radar-chip"
            data-tone="info"
            onClick={() => onNavigate("Quotes")}
          >
            <Send size={14} />
            <span>
              {liveActiveQuotesCount} Quotes ({formatCompactINR(liveQuoteAcceptanceValue)})
            </span>
          </button>
          <button
            type="button"
            className="dash-radar-chip"
            data-tone={missingDocsBookingsCount > 0 ? "warn" : "ok"}
            onClick={() => onNavigate("Bookings")}
          >
            <FileCheck2 size={14} />
            <span>{missingDocsBookingsCount} KYC Pending</span>
          </button>
        </div>
      </section>

      {/* Row 2: Screenshot 3-Column Command Grid (Sales Pipeline Funnel + Revenue Curve + Follow-ups Today) */}
      <section
        className="dash-command-grid"
        aria-label="Sales pipeline, revenue curve and follow-ups"
      >
        {/* 1. Sales Pipeline Stepped Funnel */}
        <div className="section-card dash-funnel-card">
          <div className="section-heading">
            <div>
              <span className="eyebrow">Pipeline Stages</span>
              <h2>Sales Pipeline</h2>
            </div>
            <Button variant="ghost" size="sm" onClick={() => jumpToLeads("All leads", "All")}>
              View All <ArrowRight size={14} />
            </Button>
          </div>

          <div className="dash-trapezoid-funnel">
            {salesFunnelTiers.map((tier) => (
              <button
                key={tier.key}
                type="button"
                className="dash-trapezoid-row"
                onClick={() => jumpToLeads(tier.filter, "All")}
                title={`${tier.key}: ${tier.count} leads (${formatCurrency(tier.budget)})`}
              >
                <span className="dash-trapezoid-meta">
                  <span>{tier.key}</span>
                  <small>{formatCompactINR(tier.budget)}</small>
                </span>
                <span className="dash-trapezoid-bar-wrap">
                  <span
                    className={`dash-trapezoid-bar tone-${tier.tone}`}
                    style={{ width: `${tier.widthPct}%` }}
                  >
                    <strong>{tier.key}</strong>
                  </span>
                </span>
                <strong className="dash-trapezoid-count">{tier.count}</strong>
              </button>
            ))}
          </div>

          <div className="dash-command-foot">
            <span>
              Win rate: <strong>{leadConversionRate}%</strong>
            </span>
            <span>
              Quoted: <strong>{formatCompactINR(quoteAcceptanceValue)}</strong>
            </span>
          </div>
        </div>

        {/* 2. Revenue Overview Smooth Curve */}
        <div className="section-card dash-curve-card">
          <div className="section-heading">
            <div>
              <span className="eyebrow">
                {timeframe === "month"
                  ? "This Month"
                  : timeframe === "six_months"
                    ? "6-Month Trajectory"
                    : timeframe === "custom"
                      ? dateRange.label
                      : "Full History"}
              </span>
              <h2>Revenue Overview</h2>
            </div>
            {peakMonth && (
              <span className="dash-peak-badge">
                Peak {peakMonth.month}: {formatCompactINR(peakMonth.sales)}
              </span>
            )}
          </div>

          <div className="dash-curve-headline">
            <strong>{formatCompactINR(periodGrossSales)}</strong>
            <span className="dash-pill positive">
              <TrendingUp size={12} />{" "}
              {trendDeltaPct >= 0 ? `+${trendDeltaPct}%` : `${trendDeltaPct}%`}
            </span>
            <span className="dash-kpi-hint">{collectionRate}% collected</span>
          </div>

          {visibleTrend.length === 0 ? (
            <div className="empty-state">No revenue trend recorded yet.</div>
          ) : (
            <ChartContainer
              config={overviewCurveConfig}
              className="aspect-auto h-[185px] w-full"
              aria-label="Revenue overview trend curve"
            >
              <AreaChart data={visibleTrend} margin={{ top: 12, right: 12, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="overviewBlueArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--color-sales)" stopOpacity={0.34} />
                    <stop offset="95%" stopColor="var(--color-sales)" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis
                  dataKey="month"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  fontSize={11}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tickMargin={6}
                  fontSize={11}
                  tickFormatter={(value) => formatCompactINR(Number(value))}
                />
                <ChartTooltip
                  content={
                    <ChartTooltipContent
                      formatter={(value) => (
                        <div className="flex flex-1 items-center justify-between gap-4">
                          <span className="text-muted-foreground">Invoiced</span>
                          <span className="font-mono font-semibold tabular-nums">
                            {formatCurrency(Number(value))}
                          </span>
                        </div>
                      )}
                    />
                  }
                />
                <Area
                  type="monotone"
                  dataKey="sales"
                  stroke="var(--color-sales)"
                  strokeWidth={2.75}
                  fill="url(#overviewBlueArea)"
                  dot={{ r: 4, fill: "#ffffff", stroke: "var(--color-sales)", strokeWidth: 2 }}
                  activeDot={{ r: 6 }}
                />
              </AreaChart>
            </ChartContainer>
          )}
        </div>

        {/* 3. Follow-ups Today & Actionable Callback Queue */}
        <div className="section-card dash-followup-card">
          <div className="section-heading">
            <div>
              <span className="eyebrow">Action Queue</span>
              <h2>Follow-ups Today</h2>
            </div>
            <Button variant="ghost" size="sm" onClick={() => jumpToLeads("All leads", "Due Now")}>
              View All <ArrowRight size={14} />
            </Button>
          </div>

          {followUpQueue.items.length === 0 ? (
            <div className="empty-state">No open follow-ups pending.</div>
          ) : (
            <div className="dash-followup-list">
              {followUpQueue.items.map(({ lead, info }) => {
                const iconTone = info.isOverdue
                  ? "amber"
                  : lead.status === "Proposal sent"
                    ? "blue"
                    : "purple";
                const channelIcon =
                  lead.status === "Proposal sent" ? (
                    <Send size={15} />
                  ) : lead.followUpType === "Meeting" ? (
                    <CalendarClock size={15} />
                  ) : (
                    <PhoneCall size={15} />
                  );
                const actionPrefix =
                  lead.status === "Proposal sent"
                    ? "Quote follow-up"
                    : lead.followUpType === "Meeting"
                      ? "Client meeting"
                      : "Call back";
                return (
                  <div className="dash-followup-row" key={lead.id}>
                    <span className={`dash-followup-icon tone-${iconTone}`}>{channelIcon}</span>
                    <div className="dash-followup-main">
                      <button
                        type="button"
                        className="dash-followup-title"
                        onClick={() =>
                          onViewRecord
                            ? onViewRecord({ kind: "lead", id: lead.id })
                            : jumpToLeads("All leads", "All")
                        }
                      >
                        {actionPrefix} {lead.name}
                      </button>
                      <span className="dash-followup-meta">
                        <span className="dash-priority-tag" data-priority={lead.priority ?? "Warm"}>
                          {lead.priority ?? lead.status}
                        </span>
                        <span>
                          {lead.destination} ·{" "}
                          {lead.followUp && lead.followUp !== "—" ? lead.followUp : lead.status}
                          {lead.followUpTime ? ` · ${lead.followUpTime}` : ""}
                        </span>
                      </span>
                    </div>
                    <div className="dash-followup-actions">
                      {onOpenLeadFollowUp && (
                        <button
                          type="button"
                          className="dash-mini-action"
                          title={`Log follow-up for ${lead.name}`}
                          aria-label={`Log follow-up for ${lead.name}`}
                          onClick={() => onOpenLeadFollowUp(lead)}
                        >
                          <MessageSquarePlus size={14} />
                        </button>
                      )}
                      {onBookLead && (
                        <button
                          type="button"
                          className="dash-mini-action primary"
                          title={`Book trip for ${lead.name}`}
                          aria-label={`Book trip for ${lead.name}`}
                          onClick={() => onBookLead(lead)}
                        >
                          <ArrowUpRight size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="dash-followup-footer">
            {followUpQueue.overdueCount > 0 ? (
              <button
                type="button"
                className="dash-overdue-alert"
                onClick={() => jumpToLeads("All leads", "Overdue")}
              >
                <AlertCircle size={14} /> {followUpQueue.overdueCount} Overdue
              </button>
            ) : (
              <span className="dash-ontrack-pill">
                <CheckCircle2 size={14} /> All callbacks on track
              </span>
            )}
          </div>
        </div>
      </section>

      {/* Group Trips Pulse Strip (shown when group departures exist) */}
      {activeGroupTrips.length > 0 && (
        <section className="section-card dash-group-strip" aria-label="Active group departures">
          <div className="section-heading">
            <div>
              <span className="eyebrow">Fixed Departures</span>
              <h2>Group Trips Capacity</h2>
            </div>
            <div className="dash-header-actions">
              {onOpenNewGroupTrip && (
                <Button variant="outline" size="sm" onClick={onOpenNewGroupTrip}>
                  <Plus size={14} /> Create Group Trip
                </Button>
              )}
              <Button variant="ghost" size="sm" onClick={() => onNavigate("Strangers Trips")}>
                All departures <ArrowRight size={14} />
              </Button>
            </div>
          </div>

          <div className="dash-group-grid">
            {activeGroupTrips.map(({ trip, stats }) => (
              <button
                key={trip.id}
                type="button"
                className="dash-group-card"
                onClick={() => onNavigate("Strangers Trips")}
              >
                <div className="dash-group-card-top">
                  <strong>{trip.title}</strong>
                  <span className="dash-pill blue">{trip.status}</span>
                </div>
                <span className="dash-group-sub">
                  {trip.destination} · {trip.departureDate}
                </span>
                <div className="dash-progress-track">
                  <div className="dash-progress-fill" style={{ width: `${stats.fillPercent}%` }} />
                </div>
                <div className="dash-group-card-foot">
                  <span>
                    {stats.filledSeats}/{stats.totalSeats} seats ({stats.fillPercent}%)
                  </span>
                  <span>
                    {stats.quorumReached ? "Quorum met" : `${stats.seatsToQuorum} to quorum`}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Row 3: Deep Analytics Row (Invoiced & Margin + Booking Status) */}
      <section className="dash-primary-grid">
        <div className="section-card">
          <div className="section-heading">
            <div>
              <span className="eyebrow">Revenue Trend</span>
              <h2>Invoiced & Margin</h2>
            </div>
            <Button variant="ghost" size="sm" onClick={() => onNavigate("Reports")}>
              Reports <ArrowRight size={14} />
            </Button>
          </div>
          <RevenueAnalyticsChart
            bookings={filteredBookings}
            quotes={quotes}
            payments={filteredPayments}
            granularity={dateRange.granularity}
            periodLabel={dateRange.label}
          />
        </div>

        <div className="section-card dash-status-card">
          <div className="section-heading">
            <div>
              <span className="eyebrow">Settlement</span>
              <h2>Booking Status</h2>
            </div>
            <Button variant="ghost" size="sm" onClick={() => onNavigate("Bookings")}>
              All files <ArrowRight size={14} />
            </Button>
          </div>

          {bookingStatusData.length === 0 ? (
            <div className="empty-state">No bookings recorded yet.</div>
          ) : (
            <>
              <div className="dash-donut-wrap">
                <ChartContainer
                  config={statusChartConfig}
                  className="aspect-auto h-[184px] w-full"
                  aria-label="Booking settlement status breakdown"
                >
                  <PieChart>
                    <ChartTooltip
                      content={
                        <ChartTooltipContent
                          nameKey="status"
                          formatter={(value, _name, item) => {
                            const row = item.payload as (typeof bookingStatusData)[number];
                            return (
                              <div className="flex flex-1 items-center justify-between gap-4">
                                <span className="text-muted-foreground">
                                  {row.status} ({value})
                                </span>
                                <span className="font-mono font-semibold tabular-nums">
                                  {formatCurrency(row.amount)}
                                </span>
                              </div>
                            );
                          }}
                        />
                      }
                    />
                    <Pie
                      data={bookingStatusData}
                      dataKey="count"
                      nameKey="status"
                      innerRadius={56}
                      outerRadius={78}
                      paddingAngle={3}
                      strokeWidth={0}
                    >
                      {bookingStatusData.map((entry) => (
                        <Cell key={entry.status} fill={entry.fill} />
                      ))}
                    </Pie>
                  </PieChart>
                </ChartContainer>
                <div className="dash-donut-center" aria-hidden="true">
                  <strong>{collectionRate}%</strong>
                  <span>Collected</span>
                </div>
              </div>

              <div className="dash-status-list">
                {bookingStatusData.map((row) => (
                  <div className="dash-status-row" key={row.status}>
                    <span className="dash-status-name">
                      <i className="dash-dot" style={{ background: row.fill }} />
                      {row.status}
                    </span>
                    <span className="dash-status-figures">
                      <b>{row.count}</b>
                      <span>{formatCompactINR(row.amount)}</span>
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </section>

      {/* Row 4: Destination Analytics, Lead Conversion & Departures */}
      <section className="dash-secondary-grid">
        {/* Destination Revenue Chart */}
        <div className="section-card">
          <div className="section-heading">
            <div>
              <span className="eyebrow">Routes</span>
              <h2>Revenue by Destination</h2>
            </div>
            <Button variant="ghost" size="sm" onClick={() => onNavigate("Destinations")}>
              Atlas <ArrowRight size={14} />
            </Button>
          </div>
          {destinationPerformance.length === 0 ? (
            <div className="empty-state">No destination bookings recorded yet.</div>
          ) : (
            <>
              <ChartContainer
                config={destinationChartConfig}
                className="aspect-auto h-[236px] w-full"
                aria-label="Booked revenue collected vs due by destination"
              >
                <BarChart
                  data={destinationPerformance}
                  layout="vertical"
                  margin={{ top: 4, right: 14, left: 4, bottom: 0 }}
                  barSize={16}
                >
                  <CartesianGrid horizontal={false} strokeDasharray="3 3" />
                  <XAxis
                    type="number"
                    tickLine={false}
                    axisLine={false}
                    fontSize={11}
                    tickFormatter={(value) => formatCompactINR(Number(value))}
                  />
                  <YAxis
                    type="category"
                    dataKey="destination"
                    tickLine={false}
                    axisLine={false}
                    width={86}
                    fontSize={12}
                  />
                  <ChartTooltip
                    cursor={{ fill: "var(--color-muted)", opacity: 0.4 }}
                    content={
                      <ChartTooltipContent
                        formatter={(value, name, item) => {
                          const row = item.payload as (typeof destinationPerformance)[number];
                          const label = name === "collected" ? "Collected" : "Balance Due";
                          return (
                            <div className="flex flex-1 items-center justify-between gap-4">
                              <span className="text-muted-foreground">
                                {label} ({row.count} trips · {row.pax} pax)
                              </span>
                              <span className="font-mono font-semibold tabular-nums">
                                {formatCurrency(Number(value))}
                              </span>
                            </div>
                          );
                        }}
                      />
                    }
                  />
                  <Bar
                    dataKey="collected"
                    stackId="dest"
                    fill="var(--color-collected)"
                    radius={[0, 0, 0, 0]}
                  />
                  <Bar dataKey="due" stackId="dest" fill="var(--color-due)" radius={[0, 5, 5, 0]} />
                </BarChart>
              </ChartContainer>
              <div className="dash-inline-legend">
                <span>
                  <i className="legend-dot indigo" /> Collected
                </span>
                <span>
                  <i className="legend-dot muted" /> Balance Due
                </span>
              </div>
            </>
          )}
        </div>

        {/* Lead Conversion Funnel & Receipt Mix */}
        <div className="section-card">
          <div className="section-heading">
            <div>
              <span className="eyebrow">Funnel &amp; Mix</span>
              <h2>Lead Conversion</h2>
            </div>
            <Button variant="ghost" size="sm" onClick={() => onNavigate("Leads")}>
              Pipeline <ArrowRight size={14} />
            </Button>
          </div>

          <div className="dash-funnel">
            {leadFunnelStages.map((row) => (
              <div className="dash-funnel-row" key={row.stage}>
                <div className="dash-funnel-labels">
                  <span>{row.stage}</span>
                  <strong>
                    {row.count} <small>{formatCompactINR(row.budget)}</small>
                  </strong>
                </div>
                <div className="dash-funnel-track">
                  <div
                    className="dash-funnel-fill"
                    data-won={row.stage === "Won"}
                    style={{ width: `${row.widthPct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="dash-mix-divider" />

          <div className="dash-mix-block">
            <div className="dash-mix-header">
              <span>Payment Channels</span>
              <strong>{formatCurrency(periodCollectedPayments)}</strong>
            </div>
            {paymentMethodMix.length === 0 ? (
              <span className="muted-copy">No payments recorded yet.</span>
            ) : (
              <>
                <div className="dash-mix-bar" role="img" aria-label="Payment channels share">
                  {paymentMethodMix.map((entry, idx) => (
                    <span
                      key={entry.method}
                      className={`dash-mix-seg seg-${idx % 4}`}
                      style={{ width: `${Math.max(entry.share, 6)}%` }}
                      title={`${entry.method}: ${formatCurrency(entry.amount)} (${entry.share}%)`}
                    />
                  ))}
                </div>
                <div className="dash-mix-legend">
                  {paymentMethodMix.map((entry, idx) => (
                    <span key={entry.method}>
                      <i className={`dash-dot seg-${idx % 4}`} />
                      {entry.method} <b>{entry.share}%</b>
                    </span>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Upcoming Departures & Treasury */}
        <aside className="departure-panel dash-ops-panel">
          <div>
            <div className="departure-topline">
              <span>Operations Queue</span>
              <span className="departure-count">
                {bookings.filter((booking) => booking.status !== "Closed").length}
              </span>
            </div>
            <h2>Upcoming Departures</h2>
            <div className="departure-list">
              {upcomingDepartures.length === 0 ? (
                <div className="empty-state">No upcoming departures.</div>
              ) : (
                upcomingDepartures.map((booking, index) => {
                  const paidPct =
                    booking.amount > 0
                      ? Math.min(100, Math.round((booking.paid / booking.amount) * 100))
                      : 0;
                  return (
                    <div
                      className="departure-item dash-departure-item"
                      key={booking.id}
                      style={{ animationDelay: `${index * 55}ms` }}
                    >
                      <span className="departure-date">
                        {booking.travelDate.split(" ").slice(0, 2).join(" ")}
                      </span>
                      <div className="dash-departure-main">
                        <div className="dash-departure-top">
                          <span className="departure-name">{booking.destination}</span>
                          <span className="departure-status">
                            {booking.status === "Awaiting payment" ||
                            booking.status === "Partially paid"
                              ? `${paidPct}% paid`
                              : booking.status}
                          </span>
                        </div>
                        <span className="departure-detail">
                          {booking.customer} · {booking.travellers} pax ·{" "}
                          {formatCompactINR(booking.amount)}
                        </span>
                        <div className="dash-departure-bar">
                          <span style={{ width: `${paidPct}%` }} />
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="dash-treasury-footer">
            <div className="dash-treasury-row">
              <span>
                <WalletCards size={13} /> Cash &amp; Bank
              </span>
              <strong>{formatCurrency(totalCashOnHand)}</strong>
            </div>
            <div className="dash-treasury-row">
              <span>
                <Building2 size={13} /> Vendor Payables
              </span>
              <strong>{pendingVendorSummary}</strong>
            </div>
            <div className="dash-treasury-links">
              <Button
                variant="ghost"
                className="departure-link"
                onClick={() => onNavigate("Bookings")}
              >
                <CalendarDays size={14} /> All bookings <ArrowUpRight size={14} />
              </Button>
              <Button
                variant="ghost"
                className="departure-link"
                onClick={() => onNavigate("Finance")}
              >
                Finance <ArrowUpRight size={14} />
              </Button>
            </div>
          </div>
        </aside>
      </section>
    </div>
  );
}
