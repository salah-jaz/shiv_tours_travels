import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Building2,
  CalendarDays,
  CircleDollarSign,
  HandCoins,
  Plus,
  Sparkles,
  Target,
  TrendingUp,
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
import type {
  Booking,
  BookingStatus,
  Lead,
  Payment,
  Quote,
} from "@/lib/travel-data";
import { computeMonthlyRevenueTrend, formatCurrency } from "@/lib/travel-finance";
import type { PipelineCounts } from "@/lib/travel-pipeline";

type DashboardSection =
  | "Bookings"
  | "Leads"
  | "Destinations"
  | "Custom Trip Builder"
  | "Finance"
  | "Reports";

type OverviewDashboardProps = {
  bookings: Booking[];
  leads: Lead[];
  quotes: Quote[];
  payments: Payment[];
  pipeline: PipelineCounts;
  grossSales: number;
  collectedPayments: number;
  pendingCustomerPayments: number;
  leadPipelineValue: number;
  totalCashOnHand: number;
  pendingVendorSummary: string;
  onOpenBookTrip: () => void;
  onNavigate: (section: DashboardSection) => void;
};

const revenueChartConfig = {
  sales: {
    label: "Gross Invoiced",
    theme: { light: "#527c4b", dark: "#a7be9f" },
  },
  profit: {
    label: "Realized Margin",
    theme: { light: "#d4c39e", dark: "#e5dcc6" },
  },
  marginPct: {
    label: "Margin %",
    theme: { light: "#3b8257", dark: "#8bc99d" },
  },
} satisfies ChartConfig;

const destinationChartConfig = {
  collected: {
    label: "Collected",
    theme: { light: "#527c4b", dark: "#a7be9f" },
  },
  due: {
    label: "Balance Due",
    theme: { light: "#e8e2d5", dark: "#3e4a3b" },
  },
} satisfies ChartConfig;

const statusChartConfig = {
  Confirmed: {
    label: "Confirmed",
    theme: { light: "#3b8257", dark: "#7ec496" },
  },
  "Partially paid": {
    label: "Partially paid",
    theme: { light: "#d4c39e", dark: "#e5dcc6" },
  },
  "Awaiting payment": {
    label: "Awaiting payment",
    theme: { light: "#b3a384", dark: "#cbc0a7" },
  },
  Closed: {
    label: "Closed",
    theme: { light: "#87997e", dark: "#a6b39d" },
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
}: {
  bookings: Booking[];
  quotes: Quote[];
  payments: Payment[];
}) {
  const [chartMode, setChartMode] = useState<"volume" | "margin">("volume");

  const chartData = useMemo(
    () => computeMonthlyRevenueTrend(bookings, quotes, payments),
    [bookings, quotes, payments],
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
              {chartData.length > 0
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
              <Bar
                dataKey="sales"
                fill="var(--color-sales)"
                radius={[6, 6, 0, 0]}
                barSize={22}
              />
              <Bar
                dataKey="profit"
                fill="var(--color-profit)"
                radius={[6, 6, 0, 0]}
                barSize={22}
              />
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
  pipeline,
  grossSales,
  collectedPayments,
  pendingCustomerPayments,
  leadPipelineValue,
  totalCashOnHand,
  pendingVendorSummary,
  onOpenBookTrip,
  onNavigate,
}: OverviewDashboardProps) {
  const collectionRate = grossSales > 0 ? Math.round((collectedPayments / grossSales) * 100) : 0;
  const wonLeads = leads.filter((lead) => lead.status === "Won").length;
  const leadConversionRate = leads.length > 0 ? Math.round((wonLeads / leads.length) * 100) : 0;

  const bookingStatusData = useMemo(() => {
    const statuses: BookingStatus[] = [
      "Confirmed",
      "Partially paid",
      "Awaiting payment",
      "Closed",
    ];
    return statuses
      .map((status) => {
        const items = bookings.filter((booking) => booking.status === status);
        return {
          status,
          key: status.replace(/\s+/g, "-"),
          count: items.length,
          amount: items.reduce((sum, booking) => sum + booking.amount, 0),
          fill: STATUS_COLORS[status],
        };
      })
      .filter((item) => item.count > 0);
  }, [bookings]);

  const destinationPerformance = useMemo(() => {
    const map = new Map<
      string,
      { destination: string; collected: number; due: number; total: number; count: number; pax: number }
    >();

    for (const booking of bookings) {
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
  }, [bookings]);

  const leadFunnelStages = useMemo(() => {
    const stages = ["New", "Contacted", "Qualified", "Proposal sent", "Won"] as const;
    const rows = stages.map((stage) => {
      const matched = leads.filter((lead) => lead.status === stage);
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
  }, [leads]);

  const paymentMethodMix = useMemo(() => {
    const totals = new Map<string, number>();
    for (const payment of payments) {
      totals.set(payment.method, (totals.get(payment.method) ?? 0) + payment.amount);
    }
    const entries = Array.from(totals.entries())
      .map(([method, amount]) => ({
        method,
        amount,
        share: collectedPayments > 0 ? Math.round((amount / collectedPayments) * 100) : 0,
      }))
      .sort((a, b) => b.amount - a.amount);
    return entries;
  }, [collectedPayments, payments]);

  const upcomingDepartures = useMemo(
    () => bookings.filter((booking) => booking.status !== "Closed").slice(0, 4),
    [bookings],
  );

  const quoteAcceptanceValue = useMemo(
    () =>
      quotes
        .filter((quote) => quote.status === "Sent" || quote.status === "Draft")
        .reduce((sum, quote) => sum + quote.sellingPrice, 0),
    [quotes],
  );

  return (
    <div className="dash-root">
      <div className="dash-header">
        <div>
          <span className="eyebrow">Executive Workspace</span>
          <h1>Overview</h1>
        </div>
        <div className="dash-header-actions">
          <Button variant="outline" onClick={() => onNavigate("Custom Trip Builder")}>
            <Sparkles size={15} /> Trip Builder
          </Button>
          <Button className="button-hero" onClick={onOpenBookTrip}>
            <Plus size={16} /> Book a Trip
          </Button>
        </div>
      </div>

      {/* Row 1: Executive KPI Grid */}
      <section className="dash-kpi-grid" aria-label="Key business metrics">
        <button
          type="button"
          className="dash-kpi-card"
          onClick={() => onNavigate("Bookings")}
        >
          <div className="dash-kpi-top">
            <span className="dash-kpi-label">Booked Revenue</span>
            <span className="dash-kpi-icon indigo">
              <CircleDollarSign size={16} />
            </span>
          </div>
          <strong className="dash-kpi-value">{formatCurrency(grossSales)}</strong>
          <div className="dash-kpi-progress">
            <div className="dash-progress-track">
              <div
                className="dash-progress-fill"
                style={{ width: `${Math.min(collectionRate, 100)}%` }}
              />
            </div>
            <span className="dash-kpi-meta">
              <span>{collectionRate}% collected</span>
              <span>{bookings.length} files</span>
            </span>
          </div>
        </button>

        <button
          type="button"
          className="dash-kpi-card"
          onClick={() => onNavigate("Finance")}
        >
          <div className="dash-kpi-top">
            <span className="dash-kpi-label">Cash Collected</span>
            <span className="dash-kpi-icon positive">
              <BadgeCheck size={16} />
            </span>
          </div>
          <strong className="dash-kpi-value">{formatCurrency(collectedPayments)}</strong>
          <div className="dash-kpi-foot">
            <span className="dash-pill positive">{payments.length} receipts</span>
            <span className="dash-kpi-hint">
              {paymentMethodMix[0] ? `Top: ${paymentMethodMix[0].method}` : "No receipts"}
            </span>
          </div>
        </button>

        <button
          type="button"
          className="dash-kpi-card"
          onClick={() => onNavigate("Bookings")}
        >
          <div className="dash-kpi-top">
            <span className="dash-kpi-label">Receivables Due</span>
            <span className="dash-kpi-icon warning">
              <HandCoins size={16} />
            </span>
          </div>
          <strong className="dash-kpi-value">{formatCurrency(pendingCustomerPayments)}</strong>
          <div className="dash-kpi-foot">
            <span className="dash-pill warning">
              {pipeline.awaitingPayment + pipeline.partiallyPaid} files due
            </span>
            <span className="dash-kpi-hint">
              {pipeline.awaitingPayment} unpaid · {pipeline.partiallyPaid} partial
            </span>
          </div>
        </button>

        <button
          type="button"
          className="dash-kpi-card"
          onClick={() => onNavigate("Leads")}
        >
          <div className="dash-kpi-top">
            <span className="dash-kpi-label">Open Pipeline</span>
            <span className="dash-kpi-icon slate">
              <Target size={16} />
            </span>
          </div>
          <strong className="dash-kpi-value">{formatCurrency(leadPipelineValue)}</strong>
          <div className="dash-kpi-foot">
            <span className="dash-pill neutral">{leadConversionRate}% win rate</span>
            <span className="dash-kpi-hint">
              {pipeline.leadsOpen} leads · {formatCompactINR(quoteAcceptanceValue)} quoted
            </span>
          </div>
        </button>
      </section>

      {/* Row 2: Primary Analytics Row */}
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
          <RevenueAnalyticsChart bookings={bookings} quotes={quotes} payments={payments} />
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

      {/* Row 3: Destination Analytics, Funnel & Departures */}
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
              <Bar
                dataKey="due"
                stackId="dest"
                fill="var(--color-due)"
                radius={[0, 5, 5, 0]}
              />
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
              <span className="eyebrow">Funnel & Mix</span>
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
              <strong>{formatCurrency(collectedPayments)}</strong>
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
                <WalletCards size={13} /> Cash & Bank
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
