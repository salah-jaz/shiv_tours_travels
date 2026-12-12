import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Eye,
  LayoutGrid,
  List,
  Pencil,
  Plus,
  Search,
  Tag,
  Trash2,
  TrendingUp,
  WalletCards,
  X,
} from "lucide-react";
import { useMemo, useState, type MouseEvent } from "react";

import { SunlitHeroBanner } from "@/components/PackageThemePrimitives";
import { Button } from "@/components/ui/button";
import type { Income, IncomeStatus } from "@/lib/travel-data";
import { INCOME_CATEGORIES, formatCurrency } from "@/lib/travel-finance";

export type IncomeFilterTab = "all" | IncomeStatus;

type IncomeModuleProps = {
  incomes: Income[];
  accountNameById: Record<string, string>;
  query: string;
  onQueryChange: (value: string) => void;
  onAddIncome: () => void;
  onViewIncome: (income: Income) => void;
  onEditIncome: (income: Income) => void;
  onDeleteIncome: (income: Income) => void;
  onMarkIncomeReceived: (income: Income) => void;
};

function handleRowExpandClick(event: MouseEvent<HTMLElement>, toggle: () => void) {
  const target = event.target as HTMLElement | null;
  if (target?.closest("button, a, input, select, textarea, [role='button']")) return;
  toggle();
}

/** Standalone Income module matching the sunlit Packages/Accounts/Expenses theme. */
export function IncomeModule({
  incomes,
  accountNameById,
  query,
  onQueryChange,
  onAddIncome,
  onViewIncome,
  onEditIncome,
  onDeleteIncome,
  onMarkIncomeReceived,
}: IncomeModuleProps) {
  const [statusFilter, setStatusFilter] = useState<IncomeFilterTab>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [viewMode, setViewMode] = useState<"cards" | "list">("cards");
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const stats = useMemo(() => {
    let totalAmount = 0;
    let receivedAmount = 0;
    let pendingAmount = 0;
    let receivedCount = 0;
    let pendingCount = 0;
    const categoryTotals: Record<string, number> = {};

    for (const item of incomes) {
      totalAmount += item.amount;
      categoryTotals[item.category] = (categoryTotals[item.category] ?? 0) + item.amount;
      if (item.status === "Received") {
        receivedAmount += item.amount;
        receivedCount += 1;
      } else {
        pendingAmount += item.amount;
        pendingCount += 1;
      }
    }

    let topCategory = "—";
    let topCategoryAmount = 0;
    for (const [cat, amt] of Object.entries(categoryTotals)) {
      if (amt > topCategoryAmount) {
        topCategory = cat;
        topCategoryAmount = amt;
      }
    }

    return {
      totalAmount,
      receivedAmount,
      pendingAmount,
      receivedCount,
      pendingCount,
      topCategory,
      topCategoryAmount,
    };
  }, [incomes]);

  const filteredIncomes = useMemo(() => {
    const normalized = query.toLowerCase().trim();
    return incomes.filter((item) => {
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      if (categoryFilter !== "all" && item.category !== categoryFilter) return false;
      if (!normalized) return true;
      const accountLabel = item.accountId ? (accountNameById[item.accountId] ?? "") : "";
      return `${item.id} ${item.title} ${item.category} ${item.status} ${item.paymentMethod} ${accountLabel} ${item.customerName ?? ""} ${item.vendorName ?? ""} ${item.bookingId ?? ""} ${item.reference ?? ""} ${item.notes ?? ""} ${item.date}`
        .toLowerCase()
        .includes(normalized);
    });
  }, [accountNameById, categoryFilter, incomes, query, statusFilter]);

  const tabs: ReadonlyArray<{ key: IncomeFilterTab; label: string; count: number }> = [
    { key: "all", label: "All Income", count: incomes.length },
    { key: "Received", label: "Received", count: stats.receivedCount },
    { key: "Pending", label: "Pending", count: stats.pendingCount },
  ];

  const toggleExpand = (id: string) =>
    setExpandedIds((current) => ({ ...current, [id]: !current[id] }));

  return (
    <div className="quotes-workspace packages-workspace">
      <SunlitHeroBanner
        title="Income"
        countLabel={`${incomes.length} entries · ${formatCurrency(stats.totalAmount)}`}
        ariaLabel="Income command header"
        actions={
          <Button
            type="button"
            size="sm"
            className="button-hero leads-hero-add"
            onClick={onAddIncome}
          >
            <Plus size={14} />
            <span>Add Income</span>
          </Button>
        }
      />

      <div className="leads-insights-panel">
        <section className="dash-kpi-grid" aria-label="Income summary">
          <button
            type="button"
            className="dash-kpi-card"
            onClick={() => setStatusFilter("all")}
          >
            <div className="dash-kpi-top">
              <span className="dash-kpi-icon-circle blue">
                <TrendingUp size={18} />
              </span>
              <div className="dash-kpi-head-copy">
                <span className="dash-kpi-label">Total Income</span>
                <strong className="dash-kpi-value">{formatCurrency(stats.totalAmount)}</strong>
              </div>
            </div>
            <div className="dash-kpi-foot">
              <span className="dash-pill blue">{incomes.length} records</span>
              <span className="dash-kpi-hint">All revenue streams</span>
            </div>
          </button>

          <button
            type="button"
            className="dash-kpi-card"
            onClick={() =>
              setStatusFilter((curr) => (curr === "Received" ? "all" : "Received"))
            }
          >
            <div className="dash-kpi-top">
              <span className="dash-kpi-icon-circle green">
                <CheckCircle2 size={18} />
              </span>
              <div className="dash-kpi-head-copy">
                <span className="dash-kpi-label">Received</span>
                <strong className="dash-kpi-value">{formatCurrency(stats.receivedAmount)}</strong>
              </div>
            </div>
            <div className="dash-kpi-foot">
              <span className="dash-pill positive">{stats.receivedCount} credited</span>
              <span className="dash-kpi-hint">Synced to ledger</span>
            </div>
          </button>

          <button
            type="button"
            className="dash-kpi-card"
            onClick={() =>
              setStatusFilter((curr) => (curr === "Pending" ? "all" : "Pending"))
            }
          >
            <div className="dash-kpi-top">
              <span className="dash-kpi-icon-circle amber">
                <Clock size={18} />
              </span>
              <div className="dash-kpi-head-copy">
                <span className="dash-kpi-label">Pending / Expected</span>
                <strong className="dash-kpi-value">{formatCurrency(stats.pendingAmount)}</strong>
              </div>
            </div>
            <div className="dash-kpi-foot">
              <span className="dash-pill warning">{stats.pendingCount} awaiting</span>
              <span className="dash-kpi-hint">Receivable pipeline</span>
            </div>
          </button>

          <button
            type="button"
            className="dash-kpi-card"
            onClick={() => {
              if (stats.topCategory !== "—") {
                setCategoryFilter((curr) =>
                  curr === stats.topCategory ? "all" : stats.topCategory,
                );
              }
            }}
          >
            <div className="dash-kpi-top">
              <span className="dash-kpi-icon-circle purple">
                <Tag size={18} />
              </span>
              <div className="dash-kpi-head-copy">
                <span className="dash-kpi-label">Top Source</span>
                <strong className="dash-kpi-value">{stats.topCategory}</strong>
              </div>
            </div>
            <div className="dash-kpi-foot">
              <span className="dash-pill purple">{formatCurrency(stats.topCategoryAmount)}</span>
              <span className="dash-kpi-hint">Highest revenue</span>
            </div>
          </button>
        </section>
      </div>

      <div className="leads-toolbar leads-toolbar-unified packages-toolbar">
        <div className="leads-stage-tabs" role="tablist" aria-label="Income filters">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={statusFilter === tab.key}
              className="leads-stage-pill"
              data-active={statusFilter === tab.key}
              onClick={() => setStatusFilter(tab.key)}
            >
              <span>{tab.label}</span>
              <b>{tab.count}</b>
            </button>
          ))}
        </div>

        <div className="leads-toolbar-right">
          <select
            className="field-control toolbar-filter-select"
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
          >
            <option value="all">All Categories</option>
            {INCOME_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>

          <label className="leads-search-input">
            <Search size={15} />
            <input
              aria-label="Search income"
              value={query}
              onChange={(event) => onQueryChange(event.target.value)}
              placeholder="Find income, category, client, or booking..."
            />
            {query && (
              <button
                type="button"
                className="search-clear"
                aria-label="Clear income search"
                onClick={() => onQueryChange("")}
              >
                <X size={13} />
              </button>
            )}
          </label>

          <span className="quotes-count-pill">
            {filteredIncomes.length} of {incomes.length}
          </span>

          <div className="leads-view-switch" role="group" aria-label="Income layout mode">
            <button
              type="button"
              className="leads-view-btn"
              aria-label="Cards view"
              data-active={viewMode === "cards"}
              onClick={() => setViewMode("cards")}
              title="Card grid view"
            >
              <LayoutGrid size={15} />
            </button>
            <button
              type="button"
              className="leads-view-btn"
              aria-label="List view"
              data-active={viewMode === "list"}
              onClick={() => setViewMode("list")}
              title="Structured list view"
            >
              <List size={15} />
            </button>
          </div>
        </div>
      </div>

      {filteredIncomes.length === 0 ? (
        <div className="empty-state">
          <p>
            {incomes.length === 0
              ? "No income recorded yet. Log commissions, service fees, or agency earnings."
              : "No income records match that filter."}
          </p>
          <Button
            type="button"
            size="sm"
            className="button-hero mt-3"
            onClick={onAddIncome}
          >
            <Plus size={14} /> Add Income
          </Button>
        </div>
      ) : viewMode === "cards" ? (
        <div className="package-grid">
          {filteredIncomes.map((income) => {
            const accountLabel = income.accountId
              ? (accountNameById[income.accountId] ?? "Account")
              : "Unassigned";
            return (
              <article className="package-card" key={income.id}>
                <div className="package-card-band">
                  <div className="package-card-band-left">
                    <span className="quotes-code-pill">{income.id}</span>
                  </div>
                  <span className="status-pill" data-status={income.status}>
                    <span aria-hidden="true">•</span>
                    {income.status}
                  </span>
                </div>
                <div className="package-card-copy">
                  <div className="package-card-top">
                    <div>
                      <span className="eyebrow">
                        {income.category}
                        {income.bookingId ? ` · ${income.bookingId}` : ""}
                        {income.customerName ? ` · ${income.customerName}` : ""}
                        {income.vendorName ? ` · ${income.vendorName}` : ""}
                      </span>
                      <h3>{income.title}</h3>
                      <span className="package-card-sub">
                        {income.date} · {income.paymentMethod} · {accountLabel}
                      </span>
                    </div>
                  </div>
                  <div className="package-card-footer">
                    <span>
                      <span className="price-caption">Amount</span>
                      <strong className="price-value transaction-amount is-in">
                        +{formatCurrency(income.amount)}
                      </strong>
                    </span>
                    <span className="muted-copy">
                      {income.transactionId
                        ? `${income.paymentId ? `Payment ${income.paymentId} · ` : ""}Ledger ${income.transactionId}`
                        : "Not in ledger"}
                    </span>
                  </div>
                  <div className="package-actions">
                    <span className="crud-icon-group">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="icon-action-btn"
                        aria-label={`View income ${income.title}`}
                        title={`View income ${income.title}`}
                        onClick={() => onViewIncome(income)}
                      >
                        <Eye size={15} />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="icon-action-btn"
                        aria-label={`Edit income ${income.title}`}
                        title={`Edit income ${income.title}`}
                        onClick={() => onEditIncome(income)}
                      >
                        <Pencil size={15} />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="icon-action-btn icon-action-delete"
                        aria-label={`Delete income ${income.title}`}
                        title={`Delete income ${income.title}`}
                        onClick={() => onDeleteIncome(income)}
                      >
                        <Trash2 size={15} />
                      </Button>
                    </span>
                    {income.status !== "Received" && (
                      <div className="package-card-cta-row">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onMarkIncomeReceived(income)}
                        >
                          <WalletCards size={13} /> Mark Received
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="package-list">
          <div className="package-list-heading">
            <span>Income</span>
            <span>Date &amp; Account</span>
            <span>Amount</span>
            <span>Status</span>
            <span>Actions</span>
          </div>
          {filteredIncomes.map((income) => {
            const isExpanded = Boolean(expandedIds[income.id]);
            const accountLabel = income.accountId
              ? (accountNameById[income.accountId] ?? "Account")
              : "Unassigned";

            return (
              <div className="customer-row-group" key={income.id}>
                <div
                  className={`package-list-row is-expandable-row${
                    isExpanded ? " is-expanded-parent" : ""
                  }`}
                  onClick={(event) => handleRowExpandClick(event, () => toggleExpand(income.id))}
                >
                  <div className="quotes-id-cluster">
                    <button
                      type="button"
                      className="row-expand-btn"
                      aria-expanded={isExpanded}
                      aria-label={
                        isExpanded
                          ? `Collapse income ${income.title}`
                          : `Expand income ${income.title}`
                      }
                      title={isExpanded ? "Hide details" : "Show details"}
                      onClick={() => toggleExpand(income.id)}
                    >
                      {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                    </button>
                    <div className="quotes-client-stack">
                      <div className="customer-name-line">
                        <span className="table-primary-text">{income.title}</span>
                        <span className="quotes-code-pill">{income.id}</span>
                      </div>
                      <span className="quotes-trip-sub">
                        {income.category}
                        {income.bookingId ? ` · ${income.bookingId}` : ""}
                        {income.customerName ? ` · ${income.customerName}` : ""}
                        {income.vendorName ? ` · ${income.vendorName}` : ""}
                      </span>
                    </div>
                  </div>

                  <div className="quotes-client-stack">
                    <span>
                      {income.paymentMethod} · {accountLabel}
                    </span>
                    <span className="quotes-trip-sub">{income.date}</span>
                  </div>

                  <div>
                    <strong className="transaction-amount is-in">
                      +{formatCurrency(income.amount)}
                    </strong>
                  </div>

                  <div>
                    <span className="status-pill" data-status={income.status}>
                      <span aria-hidden="true">•</span>
                      {income.status}
                    </span>
                  </div>

                  <div className="package-list-actions">
                    <span className="crud-icon-group">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="icon-action-btn"
                        aria-label={`View income ${income.title}`}
                        title={`View income ${income.title}`}
                        onClick={() => onViewIncome(income)}
                      >
                        <Eye size={15} />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="icon-action-btn"
                        aria-label={`Edit income ${income.title}`}
                        title={`Edit income ${income.title}`}
                        onClick={() => onEditIncome(income)}
                      >
                        <Pencil size={15} />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="icon-action-btn icon-action-delete"
                        aria-label={`Delete income ${income.title}`}
                        title={`Delete income ${income.title}`}
                        onClick={() => onDeleteIncome(income)}
                      >
                        <Trash2 size={15} />
                      </Button>
                    </span>
                  </div>
                </div>

                {isExpanded && (
                  <div className="customer-expand-panel">
                    <div className="table-expand-top quotes-expand-panel">
                      <div className="quotes-expand-cards">
                        <div className="quotes-expand-card">
                          <span className="expand-label">Source &amp; Linkage</span>
                          <strong>
                            {income.bookingId
                              ? `Booking ${income.bookingId}`
                              : income.customerName || income.vendorName || "Agency Revenue"}
                          </strong>
                          <span className="person-subline">
                            {income.customerName ? `Client: ${income.customerName}` : ""}
                            {income.vendorName
                              ? `${income.customerName ? " · " : ""}Vendor: ${income.vendorName}`
                              : ""}
                            {income.reference ? ` · Ref: ${income.reference}` : ""}
                          </span>
                        </div>
                        <div className="quotes-expand-card">
                          <span className="expand-label">Ledger &amp; Notes</span>
                          <strong>
                            {income.transactionId
                              ? `Synced (${income.transactionId}${income.paymentId ? ` · ${income.paymentId}` : ""})`
                              : "Pending deposit"}
                          </strong>
                          <span className="person-subline">
                            {income.notes || "No remarks added"}
                          </span>
                        </div>
                      </div>
                      <div className="table-expand-actions">
                        {income.status !== "Received" && (
                          <Button
                            className="row-action"
                            variant="ghost"
                            size="sm"
                            onClick={() => onMarkIncomeReceived(income)}
                          >
                            <WalletCards size={13} /> Mark Received
                          </Button>
                        )}
                        <Button
                          className="row-action"
                          variant="ghost"
                          size="sm"
                          onClick={() => onEditIncome(income)}
                        >
                          <Pencil size={13} /> Edit
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
