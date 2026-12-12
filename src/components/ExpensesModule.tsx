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
  Receipt,
  Search,
  Tag,
  Trash2,
  WalletCards,
  X,
} from "lucide-react";
import { useMemo, useState, type MouseEvent } from "react";

import { SunlitHeroBanner } from "@/components/PackageThemePrimitives";
import { Button } from "@/components/ui/button";
import type { Expense, ExpenseStatus } from "@/lib/travel-data";
import { EXPENSE_CATEGORIES, formatCurrency } from "@/lib/travel-finance";

export type ExpenseFilterTab = "all" | ExpenseStatus;

type ExpensesModuleProps = {
  expenses: Expense[];
  accountNameById: Record<string, string>;
  query: string;
  onQueryChange: (value: string) => void;
  onAddExpense: () => void;
  onViewExpense: (expense: Expense) => void;
  onEditExpense: (expense: Expense) => void;
  onDeleteExpense: (expense: Expense) => void;
  onMarkExpensePaid: (expense: Expense) => void;
};

function handleRowExpandClick(event: MouseEvent<HTMLElement>, toggle: () => void) {
  const target = event.target as HTMLElement | null;
  if (target?.closest("button, a, input, select, textarea, [role='button']")) return;
  toggle();
}

/** Standalone Expenses module matching the sunlit Packages/Accounts theme. */
export function ExpensesModule({
  expenses,
  accountNameById,
  query,
  onQueryChange,
  onAddExpense,
  onViewExpense,
  onEditExpense,
  onDeleteExpense,
  onMarkExpensePaid,
}: ExpensesModuleProps) {
  const [statusFilter, setStatusFilter] = useState<ExpenseFilterTab>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [viewMode, setViewMode] = useState<"cards" | "list">("cards");
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const stats = useMemo(() => {
    let totalAmount = 0;
    let paidAmount = 0;
    let pendingAmount = 0;
    let paidCount = 0;
    let pendingCount = 0;
    let reimbursableCount = 0;
    const categoryTotals: Record<string, number> = {};

    for (const exp of expenses) {
      totalAmount += exp.amount;
      categoryTotals[exp.category] = (categoryTotals[exp.category] ?? 0) + exp.amount;
      if (exp.status === "Paid") {
        paidAmount += exp.amount;
        paidCount += 1;
      } else {
        pendingAmount += exp.amount;
        if (exp.status === "Pending") pendingCount += 1;
        if (exp.status === "Reimbursable") reimbursableCount += 1;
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
      paidAmount,
      pendingAmount,
      paidCount,
      pendingCount,
      reimbursableCount,
      unpaidCount: pendingCount + reimbursableCount,
      topCategory,
      topCategoryAmount,
    };
  }, [expenses]);

  const filteredExpenses = useMemo(() => {
    const normalized = query.toLowerCase().trim();
    return expenses.filter((exp) => {
      if (statusFilter !== "all" && exp.status !== statusFilter) return false;
      if (categoryFilter !== "all" && exp.category !== categoryFilter) return false;
      if (!normalized) return true;
      const accountLabel = exp.accountId ? (accountNameById[exp.accountId] ?? "") : "";
      return `${exp.id} ${exp.title} ${exp.category} ${exp.status} ${exp.paymentMethod} ${accountLabel} ${exp.vendorName ?? ""} ${exp.bookingId ?? ""} ${exp.reference ?? ""} ${exp.notes ?? ""} ${exp.date}`
        .toLowerCase()
        .includes(normalized);
    });
  }, [accountNameById, categoryFilter, expenses, query, statusFilter]);

  const tabs: ReadonlyArray<{ key: ExpenseFilterTab; label: string; count: number }> = [
    { key: "all", label: "All Expenses", count: expenses.length },
    { key: "Paid", label: "Paid", count: stats.paidCount },
    { key: "Pending", label: "Pending", count: stats.pendingCount },
    { key: "Reimbursable", label: "Reimbursable", count: stats.reimbursableCount },
  ];

  const toggleExpand = (id: string) =>
    setExpandedIds((current) => ({ ...current, [id]: !current[id] }));

  return (
    <div className="quotes-workspace packages-workspace">
      <SunlitHeroBanner
        title="Expenses"
        countLabel={`${expenses.length} expenses · ${formatCurrency(stats.totalAmount)}`}
        ariaLabel="Expenses command header"
        actions={
          <Button
            type="button"
            size="sm"
            className="button-hero leads-hero-add"
            onClick={onAddExpense}
          >
            <Plus size={14} />
            <span>Add Expense</span>
          </Button>
        }
      />

      <div className="leads-insights-panel">
        <section className="dash-kpi-grid" aria-label="Expenses summary">
          <button
            type="button"
            className="dash-kpi-card"
            onClick={() => setStatusFilter("all")}
          >
            <div className="dash-kpi-top">
              <span className="dash-kpi-icon-circle purple">
                <Receipt size={18} />
              </span>
              <div className="dash-kpi-head-copy">
                <span className="dash-kpi-label">Total Expenses</span>
                <strong className="dash-kpi-value">{formatCurrency(stats.totalAmount)}</strong>
              </div>
            </div>
            <div className="dash-kpi-foot">
              <span className="dash-pill purple">{expenses.length} records</span>
              <span className="dash-kpi-hint">All categories</span>
            </div>
          </button>

          <button
            type="button"
            className="dash-kpi-card"
            onClick={() => setStatusFilter((curr) => (curr === "Paid" ? "all" : "Paid"))}
          >
            <div className="dash-kpi-top">
              <span className="dash-kpi-icon-circle green">
                <CheckCircle2 size={18} />
              </span>
              <div className="dash-kpi-head-copy">
                <span className="dash-kpi-label">Paid Out</span>
                <strong className="dash-kpi-value">{formatCurrency(stats.paidAmount)}</strong>
              </div>
            </div>
            <div className="dash-kpi-foot">
              <span className="dash-pill positive">{stats.paidCount} settled</span>
              <span className="dash-kpi-hint">Synced to ledger</span>
            </div>
          </button>

          <button
            type="button"
            className="dash-kpi-card"
            onClick={() => setStatusFilter((curr) => (curr === "Pending" ? "all" : "Pending"))}
          >
            <div className="dash-kpi-top">
              <span className="dash-kpi-icon-circle amber">
                <Clock size={18} />
              </span>
              <div className="dash-kpi-head-copy">
                <span className="dash-kpi-label">Unpaid / Due</span>
                <strong className="dash-kpi-value">{formatCurrency(stats.pendingAmount)}</strong>
              </div>
            </div>
            <div className="dash-kpi-foot">
              <span className="dash-pill warning">{stats.unpaidCount} awaiting</span>
              <span className="dash-kpi-hint">Pending &amp; reimbursable</span>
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
              <span className="dash-kpi-icon-circle blue">
                <Tag size={18} />
              </span>
              <div className="dash-kpi-head-copy">
                <span className="dash-kpi-label">Top Category</span>
                <strong className="dash-kpi-value">{stats.topCategory}</strong>
              </div>
            </div>
            <div className="dash-kpi-foot">
              <span className="dash-pill blue">{formatCurrency(stats.topCategoryAmount)}</span>
              <span className="dash-kpi-hint">Highest spend</span>
            </div>
          </button>
        </section>
      </div>

      <div className="leads-toolbar leads-toolbar-unified packages-toolbar">
        <div className="leads-stage-tabs" role="tablist" aria-label="Expenses filters">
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
            {EXPENSE_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>

          <label className="leads-search-input">
            <Search size={15} />
            <input
              aria-label="Search expenses"
              value={query}
              onChange={(event) => onQueryChange(event.target.value)}
              placeholder="Find expense, category, vendor, or booking..."
            />
            {query && (
              <button
                type="button"
                className="search-clear"
                aria-label="Clear expenses search"
                onClick={() => onQueryChange("")}
              >
                <X size={13} />
              </button>
            )}
          </label>

          <span className="quotes-count-pill">
            {filteredExpenses.length} of {expenses.length}
          </span>

          <div className="leads-view-switch" role="group" aria-label="Expenses layout mode">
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

      {filteredExpenses.length === 0 ? (
        <div className="empty-state">
          <p>
            {expenses.length === 0
              ? "No expenses recorded yet. Log trip payouts, vendor bills, or agency overheads."
              : "No expenses match that filter."}
          </p>
          <Button
            type="button"
            size="sm"
            className="button-hero mt-3"
            onClick={onAddExpense}
          >
            <Plus size={14} /> Add Expense
          </Button>
        </div>
      ) : viewMode === "cards" ? (
        <div className="package-grid">
          {filteredExpenses.map((expense) => {
            const accountLabel = expense.accountId
              ? (accountNameById[expense.accountId] ?? "Account")
              : "Unassigned";
            return (
              <article className="package-card" key={expense.id}>
                <div className="package-card-band">
                  <div className="package-card-band-left">
                    <span className="quotes-code-pill">{expense.id}</span>
                  </div>
                  <span className="status-pill" data-status={expense.status}>
                    <span aria-hidden="true">•</span>
                    {expense.status}
                  </span>
                </div>
                <div className="package-card-copy">
                  <div className="package-card-top">
                    <div>
                      <span className="eyebrow">
                        {expense.category}
                        {expense.bookingId ? ` · ${expense.bookingId}` : ""}
                        {expense.vendorName ? ` · ${expense.vendorName}` : ""}
                      </span>
                      <h3>{expense.title}</h3>
                      <span className="package-card-sub">
                        {expense.date} · {expense.paymentMethod} · {accountLabel}
                      </span>
                    </div>
                  </div>
                  <div className="package-card-footer">
                    <span>
                      <span className="price-caption">Amount</span>
                      <strong className="price-value transaction-amount is-out">
                        −{formatCurrency(expense.amount)}
                      </strong>
                    </span>
                    <span className="muted-copy">
                      {expense.transactionId ? `Ledger ${expense.transactionId}` : "Not in ledger"}
                    </span>
                  </div>
                  <div className="package-actions">
                    <span className="crud-icon-group">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="icon-action-btn"
                        aria-label={`View expense ${expense.title}`}
                        title={`View expense ${expense.title}`}
                        onClick={() => onViewExpense(expense)}
                      >
                        <Eye size={15} />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="icon-action-btn"
                        aria-label={`Edit expense ${expense.title}`}
                        title={`Edit expense ${expense.title}`}
                        onClick={() => onEditExpense(expense)}
                      >
                        <Pencil size={15} />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="icon-action-btn icon-action-delete"
                        aria-label={`Delete expense ${expense.title}`}
                        title={`Delete expense ${expense.title}`}
                        onClick={() => onDeleteExpense(expense)}
                      >
                        <Trash2 size={15} />
                      </Button>
                    </span>
                    {expense.status !== "Paid" && (
                      <div className="package-card-cta-row">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onMarkExpensePaid(expense)}
                        >
                          <WalletCards size={13} /> Mark Paid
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
            <span>Expense</span>
            <span>Date &amp; Account</span>
            <span>Amount</span>
            <span>Status</span>
            <span>Actions</span>
          </div>
          {filteredExpenses.map((expense) => {
            const isExpanded = Boolean(expandedIds[expense.id]);
            const accountLabel = expense.accountId
              ? (accountNameById[expense.accountId] ?? "Account")
              : "Unassigned";

            return (
              <div className="customer-row-group" key={expense.id}>
                <div
                  className={`package-list-row is-expandable-row${
                    isExpanded ? " is-expanded-parent" : ""
                  }`}
                  onClick={(event) => handleRowExpandClick(event, () => toggleExpand(expense.id))}
                >
                  <div className="quotes-id-cluster">
                    <button
                      type="button"
                      className="row-expand-btn"
                      aria-expanded={isExpanded}
                      aria-label={
                        isExpanded
                          ? `Collapse expense ${expense.title}`
                          : `Expand expense ${expense.title}`
                      }
                      title={isExpanded ? "Hide details" : "Show details"}
                      onClick={() => toggleExpand(expense.id)}
                    >
                      {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                    </button>
                    <div className="quotes-client-stack">
                      <div className="customer-name-line">
                        <span className="table-primary-text">{expense.title}</span>
                        <span className="quotes-code-pill">{expense.id}</span>
                      </div>
                      <span className="quotes-trip-sub">
                        {expense.category}
                        {expense.bookingId ? ` · ${expense.bookingId}` : ""}
                        {expense.vendorName ? ` · ${expense.vendorName}` : ""}
                      </span>
                    </div>
                  </div>

                  <div className="quotes-client-stack">
                    <span>
                      {expense.paymentMethod} · {accountLabel}
                    </span>
                    <span className="quotes-trip-sub">{expense.date}</span>
                  </div>

                  <div>
                    <strong className="transaction-amount is-out">
                      −{formatCurrency(expense.amount)}
                    </strong>
                  </div>

                  <div>
                    <span className="status-pill" data-status={expense.status}>
                      <span aria-hidden="true">•</span>
                      {expense.status}
                    </span>
                  </div>

                  <div className="package-list-actions">
                    <span className="crud-icon-group">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="icon-action-btn"
                        aria-label={`View expense ${expense.title}`}
                        title={`View expense ${expense.title}`}
                        onClick={() => onViewExpense(expense)}
                      >
                        <Eye size={15} />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="icon-action-btn"
                        aria-label={`Edit expense ${expense.title}`}
                        title={`Edit expense ${expense.title}`}
                        onClick={() => onEditExpense(expense)}
                      >
                        <Pencil size={15} />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="icon-action-btn icon-action-delete"
                        aria-label={`Delete expense ${expense.title}`}
                        title={`Delete expense ${expense.title}`}
                        onClick={() => onDeleteExpense(expense)}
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
                          <span className="expand-label">Allocation &amp; Vendor</span>
                          <strong>
                            {expense.bookingId ? `Booking ${expense.bookingId}` : "Agency Overhead"}
                          </strong>
                          <span className="person-subline">
                            {expense.vendorName ? `Supplier: ${expense.vendorName}` : "Direct spend"}
                            {expense.reference ? ` · Ref: ${expense.reference}` : ""}
                          </span>
                        </div>
                        <div className="quotes-expand-card">
                          <span className="expand-label">Ledger &amp; Notes</span>
                          <strong>
                            {expense.transactionId
                              ? `Synced (${expense.transactionId})`
                              : "Pending settlement"}
                          </strong>
                          <span className="person-subline">
                            {expense.notes || "No remarks added"}
                          </span>
                        </div>
                      </div>
                      <div className="table-expand-actions">
                        {expense.status !== "Paid" && (
                          <Button
                            className="row-action"
                            variant="ghost"
                            size="sm"
                            onClick={() => onMarkExpensePaid(expense)}
                          >
                            <WalletCards size={13} /> Mark Paid
                          </Button>
                        )}
                        <Button
                          className="row-action"
                          variant="ghost"
                          size="sm"
                          onClick={() => onEditExpense(expense)}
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
