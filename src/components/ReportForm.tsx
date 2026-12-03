import { ArrowRight, Calculator, FileText, ListChecks, Sparkles } from "lucide-react";
import type { Dispatch, FormEvent, SetStateAction } from "react";

import { PackageFormSection, PackageFormSummary } from "@/components/PackageThemePrimitives";
import { Button } from "@/components/ui/button";
import type { Account, Booking, Lead, Payment, Quote, Vendor } from "@/lib/travel-data";
import { formatCurrency } from "@/lib/travel-finance";

export type ReportCategory = "Sales" | "Pipeline" | "Finance" | "Operations";

export type ReportDateRange = "All Time" | "This Month" | "Last 30 Days" | "Quarter to Date";

export type DeskReport = {
  id: string;
  title: string;
  category: ReportCategory;
  dateRange: ReportDateRange;
  destination: string;
  status: "Published" | "Draft";
  metrics: string[];
  notes: string;
  createdAt: string;
};

export type ReportFormState = {
  title: string;
  category: ReportCategory;
  dateRange: ReportDateRange;
  destination: string;
  status: "Published" | "Draft";
  metrics: string[];
  notes: string;
};

export const REPORT_CATEGORIES: ReportCategory[] = ["Sales", "Pipeline", "Finance", "Operations"];

export const REPORT_DATE_RANGES: ReportDateRange[] = [
  "All Time",
  "This Month",
  "Last 30 Days",
  "Quarter to Date",
];

export const REPORT_METRIC_OPTIONS = [
  "Gross Bookings Revenue",
  "Payment Collections",
  "Lead Conversion Rate",
  "Quoted Margin & Profit",
  "Vendor Payables Due",
  "Cash & Bank Balances",
] as const;

export const DEFAULT_DESK_REPORTS: DeskReport[] = [
  {
    id: "RP-101",
    title: "Bookings & Revenue Summary",
    category: "Sales",
    dateRange: "All Time",
    destination: "All Destinations",
    status: "Published",
    metrics: ["Gross Bookings Revenue", "Payment Collections"],
    notes: "Tracks contracted gross volume, collected receipts, and outstanding booking dues.",
    createdAt: "Live DB",
  },
  {
    id: "RP-102",
    title: "Lead Conversion & Quote Pipeline",
    category: "Pipeline",
    dateRange: "This Month",
    destination: "All Destinations",
    status: "Published",
    metrics: ["Lead Conversion Rate", "Quoted Margin & Profit"],
    notes: "Monitors enquiry-to-booking conversion velocity and active quote margins.",
    createdAt: "Live DB",
  },
  {
    id: "RP-103",
    title: "Cash Flow & Accounts Ledger",
    category: "Finance",
    dateRange: "Quarter to Date",
    destination: "All Destinations",
    status: "Published",
    metrics: ["Cash & Bank Balances", "Payment Collections"],
    notes: "Reconciles cash drawer, bank balances, and receivable settlement balances.",
    createdAt: "Live DB",
  },
  {
    id: "RP-104",
    title: "Supplier Payables & Route Mix",
    category: "Operations",
    dateRange: "Last 30 Days",
    destination: "All Destinations",
    status: "Draft",
    metrics: ["Vendor Payables Due", "Gross Bookings Revenue"],
    notes: "Reviews active destination demand alongside contracted DMC payables.",
    createdAt: "Live DB",
  },
];

export function createEmptyReportForm(): ReportFormState {
  return {
    title: "",
    category: "Sales",
    dateRange: "This Month",
    destination: "All Destinations",
    status: "Published",
    metrics: ["Gross Bookings Revenue", "Payment Collections"],
    notes: "",
  };
}

export function reportToFormState(report: DeskReport): ReportFormState {
  return {
    title: report.title,
    category: report.category,
    dateRange: report.dateRange,
    destination: report.destination || "All Destinations",
    status: report.status,
    metrics: report.metrics.length > 0 ? [...report.metrics] : ["Gross Bookings Revenue"],
    notes: report.notes,
  };
}

export type ReportLiveSnapshot = {
  matchedBookingsCount: number;
  grossRevenue: number;
  collectedAmount: number;
  outstandingAmount: number;
  matchedLeadsCount: number;
  wonLeadsCount: number;
  conversionPct: number;
  quotedValue: number;
  quotedProfit: number;
  totalCashBalance: number;
  matchedVendorsCount: number;
  primaryLabel: string;
  primaryValue: string;
  secondaryNote: string;
};

export function computeReportSnapshot(
  report: Pick<DeskReport, "category" | "destination">,
  data: {
    bookings: Booking[];
    payments: Payment[];
    leads: Lead[];
    quotes: Quote[];
    vendors: Vendor[];
    accounts: Account[];
  },
): ReportLiveSnapshot {
  const destFilter = report.destination.trim().toLowerCase();
  const matchesDest = (value: string) =>
    !destFilter ||
    destFilter === "all destinations" ||
    value.toLowerCase().includes(destFilter);

  const matchedBookings = data.bookings.filter((b) => matchesDest(b.destination));
  const matchedBookingIds = new Set(matchedBookings.map((b) => b.id));
  const matchedPayments =
    destFilter && destFilter !== "all destinations"
      ? data.payments.filter((p) => matchedBookingIds.has(p.bookingId))
      : data.payments;
  const matchedLeads = data.leads.filter((l) => matchesDest(l.destination));
  const matchedQuotes = data.quotes.filter((q) => matchesDest(q.destination));
  const matchedVendors = data.vendors.filter(
    (v) => matchesDest(v.country) || matchesDest(v.city),
  );

  const grossRevenue = matchedBookings.reduce((sum, b) => sum + b.amount, 0);
  const collectedAmount = matchedPayments.reduce((sum, p) => sum + p.amount, 0);
  const outstandingAmount = matchedBookings.reduce(
    (sum, b) => sum + Math.max(0, b.amount - b.paid),
    0,
  );
  const wonLeadsCount = matchedLeads.filter((l) => l.status === "Won").length;
  const conversionPct =
    matchedLeads.length > 0 ? Math.round((wonLeadsCount / matchedLeads.length) * 100) : 0;
  const quotedValue = matchedQuotes.reduce((sum, q) => sum + q.sellingPrice, 0);
  const quotedProfit = matchedQuotes.reduce((sum, q) => sum + (q.sellingPrice - q.costTotal), 0);
  const totalCashBalance = data.accounts.reduce((sum, a) => sum + a.balance, 0);

  let primaryLabel = "Gross Volume";
  let primaryValue = formatCurrency(grossRevenue);
  let secondaryNote = `${matchedBookings.length} bookings · ${formatCurrency(collectedAmount)} collected`;

  if (report.category === "Pipeline") {
    primaryLabel = "Conversion";
    primaryValue = `${conversionPct}%`;
    secondaryNote = `${wonLeadsCount}/${matchedLeads.length} won · ${formatCurrency(quotedProfit)} est. margin`;
  } else if (report.category === "Finance") {
    primaryLabel = "On Hand";
    primaryValue = formatCurrency(totalCashBalance);
    secondaryNote = `${data.accounts.length} accounts · ${formatCurrency(outstandingAmount)} due`;
  } else if (report.category === "Operations") {
    primaryLabel = "DMCs & Trips";
    primaryValue = `${matchedVendors.length} DMCs`;
    secondaryNote = `${matchedBookings.length} active trips · ${matchedQuotes.length} quotes`;
  }

  return {
    matchedBookingsCount: matchedBookings.length,
    grossRevenue,
    collectedAmount,
    outstandingAmount,
    matchedLeadsCount: matchedLeads.length,
    wonLeadsCount,
    conversionPct,
    quotedValue,
    quotedProfit,
    totalCashBalance,
    matchedVendorsCount: matchedVendors.length,
    primaryLabel,
    primaryValue,
    secondaryNote,
  };
}

type ReportFormProps = {
  form: ReportFormState;
  setForm: Dispatch<SetStateAction<ReportFormState>>;
  editingReport: DeskReport | null;
  destinationSuggestions: string[];
  livePreview: ReportLiveSnapshot;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
};

/** Package-themed Add & Edit form for Reports. */
export function ReportForm({
  form,
  setForm,
  editingReport,
  destinationSuggestions,
  livePreview,
  onSubmit,
  onCancel,
}: ReportFormProps) {
  const toggleMetric = (metric: string) => {
    setForm((current) => {
      const exists = current.metrics.includes(metric);
      const next = exists
        ? current.metrics.filter((item) => item !== metric)
        : [...current.metrics, metric];
      return {
        ...current,
        metrics: next.length > 0 ? next : [metric],
      };
    });
  };

  return (
    <form className="modal-form-grid lead-adv-form package-form-stack" onSubmit={onSubmit}>
      <PackageFormSummary
        ariaLabel="Report preview"
        kicker={editingReport ? `Updating ${editingReport.id}` : "Custom Report Builder"}
        title={`${form.title.trim() || "Untitled Report"} · ${form.destination}`}
        meta={`${form.category} · ${form.dateRange} · ${form.metrics.length} metric(s) included`}
        statusText={form.status}
        statusActive={form.status === "Published"}
        metricLabel={livePreview.primaryLabel}
        metricValue={livePreview.primaryValue}
      />

      <div className="lead-form-layout">
        <div className="lead-form-col">
          <PackageFormSection
            step={1}
            icon={<FileText size={13} />}
            title="Report Identity & Scope"
            subtitle="Title, category, reporting period, destination scope, and publishing status"
            rightSlot={<span className="lead-pax-pill">{form.dateRange}</span>}
          >
            <div className="lead-grid-2">
              <label className="field-label">
                Report Title
                <input
                  className="field-control"
                  required
                  value={form.title}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, title: event.target.value }))
                  }
                  placeholder="e.g. Monthly Dubai Margin Audit"
                />
              </label>
              <label className="field-label">
                Destination Scope
                <select
                  className="field-control"
                  value={form.destination}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, destination: event.target.value }))
                  }
                >
                  <option value="All Destinations">All Destinations</option>
                  {destinationSuggestions.map((dest) => (
                    <option key={dest} value={dest}>
                      {dest}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="lead-grid-3">
              <label className="field-label">
                Category
                <select
                  className="field-control"
                  value={form.category}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      category: event.target.value as ReportCategory,
                    }))
                  }
                >
                  {REPORT_CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field-label">
                Date Range
                <select
                  className="field-control"
                  value={form.dateRange}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      dateRange: event.target.value as ReportDateRange,
                    }))
                  }
                >
                  {REPORT_DATE_RANGES.map((range) => (
                    <option key={range} value={range}>
                      {range}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field-label">
                Status
                <select
                  className="field-control"
                  value={form.status}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      status: event.target.value as "Published" | "Draft",
                    }))
                  }
                >
                  <option value="Published">Published</option>
                  <option value="Draft">Draft</option>
                </select>
              </label>
            </div>
          </PackageFormSection>

          <PackageFormSection
            step={2}
            icon={<ListChecks size={13} />}
            title="Metrics & Executive Notes"
            subtitle="Select live DB KPIs included in this report view"
          >
            <div className="report-metric-chip-grid" role="group" aria-label="Included metrics">
              {REPORT_METRIC_OPTIONS.map((metric) => {
                const active = form.metrics.includes(metric);
                return (
                  <button
                    key={metric}
                    type="button"
                    className={`inline-chip-btn ${active ? "is-active" : ""}`}
                    aria-pressed={active}
                    onClick={() => toggleMetric(metric)}
                  >
                    {metric}
                  </button>
                );
              })}
            </div>
            <label className="field-label">
              Executive Notes
              <textarea
                className="field-control field-textarea"
                rows={2}
                value={form.notes}
                onChange={(event) =>
                  setForm((current) => ({ ...current, notes: event.target.value }))
                }
                placeholder="Key findings, target benchmarks, or review notes..."
              />
            </label>
          </PackageFormSection>
        </div>

        <div className="lead-form-col package-right-sticky">
          <PackageFormSection
            step={3}
            icon={<Calculator size={13} />}
            title="Live Data Preview"
            subtitle={`Calculated live for ${form.destination}`}
          >
            <div className="package-summary-strip package-summary-2col" aria-label="Report live metrics">
              <div>
                <span>Gross Revenue</span>
                <strong>{formatCurrency(livePreview.grossRevenue)}</strong>
              </div>
              <div>
                <span>Collected</span>
                <strong className="is-positive">
                  {formatCurrency(livePreview.collectedAmount)}
                </strong>
              </div>
              <div>
                <span>Lead Conversion</span>
                <strong>
                  {livePreview.conversionPct}% ({livePreview.wonLeadsCount}/
                  {livePreview.matchedLeadsCount})
                </strong>
              </div>
              <div>
                <span>Quoted Margin</span>
                <strong className={livePreview.quotedProfit < 0 ? "is-negative" : "is-positive"}>
                  {formatCurrency(livePreview.quotedProfit)}
                </strong>
              </div>
            </div>
          </PackageFormSection>
        </div>
      </div>

      <div className="modal-footer lead-form-footer">
        <span className="lead-footer-hint">
          <Sparkles size={14} />
          Report figures recalculate dynamically from live Bookings, Quotes, Leads, and Accounts
        </span>
        <div className="lead-footer-actions">
          <Button variant="outline" type="button" onClick={onCancel}>
            Cancel
          </Button>
          <Button className="button-hero" type="submit">
            {editingReport ? "Save Changes" : "Create Report"} <ArrowRight />
          </Button>
        </div>
      </div>
    </form>
  );
}
