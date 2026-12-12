import {
  ArrowDownRight,
  ArrowLeftRight,
  ArrowUpRight,
  ChevronDown,
  ChevronRight,
  Eye,
  LayoutGrid,
  List,
  Pencil,
  Plus,
  Search,
  Trash2,
  WalletCards,
  X,
} from "lucide-react";
import { useMemo, useState, type MouseEvent } from "react";

import { SunlitHeroBanner } from "@/components/PackageThemePrimitives";
import { Button } from "@/components/ui/button";
import type { Account, AccountTransaction } from "@/lib/travel-data";
import { formatCurrency, parseDeskIsoDate } from "@/lib/travel-finance";

export type TransactionFilterTab = "all" | "in" | "out" | "payments" | "income" | "expenses";

type TransactionsModuleProps = {
  accounts: Account[];
  transactions: AccountTransaction[];
  accountNameById: Record<string, string>;
  totalCashOnHand: number;
  query: string;
  onQueryChange: (value: string) => void;
  onAddTransaction: (accountId?: string) => void;
  onViewTransaction: (transaction: AccountTransaction) => void;
  onEditTransaction: (transaction: AccountTransaction) => void;
  onDeleteTransaction: (transaction: AccountTransaction) => void;
  onNavigateAccounts: () => void;
};

function handleRowExpandClick(event: MouseEvent<HTMLElement>, toggle: () => void) {
  const target = event.target as HTMLElement | null;
  if (target?.closest("button, a, input, select, textarea, [role='button']")) return;
  toggle();
}

function transactionSourceLabel(txn: AccountTransaction): string {
  if (txn.kind === "opening") return "Opening Balance";
  if (txn.paymentId && txn.incomeId) return `Income · ${txn.incomeId} (${txn.paymentId})`;
  if (txn.paymentId) return `Payment · ${txn.paymentId}`;
  if (txn.incomeId) return `Income · ${txn.incomeId}`;
  if (txn.expenseId) return `Expense · ${txn.expenseId}`;
  return "Manual Entry";
}

/** Standalone Transactions module matching the sunlit Packages/Accounts theme. */
export function TransactionsModule({
  accounts,
  transactions,
  accountNameById,
  totalCashOnHand,
  query,
  onQueryChange,
  onAddTransaction,
  onViewTransaction,
  onEditTransaction,
  onDeleteTransaction,
  onNavigateAccounts,
}: TransactionsModuleProps) {
  const [filterTab, setFilterTab] = useState<TransactionFilterTab>("all");
  const [accountFilter, setAccountFilter] = useState<string>("all");
  const [viewMode, setViewMode] = useState<"cards" | "list">("list");
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const stats = useMemo(() => {
    let totalIn = 0;
    let totalOut = 0;
    let inCount = 0;
    let outCount = 0;
    let paymentCount = 0;
    let incomeCount = 0;
    let expenseCount = 0;

    for (const txn of transactions) {
      if (txn.direction === "in") {
        totalIn += txn.amount;
        inCount += 1;
      } else {
        totalOut += txn.amount;
        outCount += 1;
      }
      if (txn.paymentId) paymentCount += 1;
      if (txn.incomeId) incomeCount += 1;
      if (txn.expenseId) expenseCount += 1;
    }

    return {
      totalIn,
      totalOut,
      netFlow: totalIn - totalOut,
      inCount,
      outCount,
      paymentCount,
      incomeCount,
      expenseCount,
    };
  }, [transactions]);

  const orderedTxns = useMemo(() => {
    return transactions
      .map((txn, index) => ({
        txn,
        index,
        isoDate: parseDeskIsoDate(txn.createdAt) ?? "",
      }))
      .sort((a, b) => {
        if (a.isoDate !== b.isoDate) {
          if (!a.isoDate) return 1;
          if (!b.isoDate) return -1;
          return b.isoDate.localeCompare(a.isoDate);
        }
        return a.index - b.index;
      })
      .map((entry) => entry.txn);
  }, [transactions]);

  const filteredTxns = useMemo(() => {
    const normalized = query.toLowerCase().trim();
    return orderedTxns.filter((txn) => {
      if (accountFilter !== "all" && txn.accountId !== accountFilter) return false;
      if (filterTab === "in" && txn.direction !== "in") return false;
      if (filterTab === "out" && txn.direction !== "out") return false;
      if (filterTab === "payments" && !txn.paymentId) return false;
      if (filterTab === "income" && !txn.incomeId) return false;
      if (filterTab === "expenses" && !txn.expenseId) return false;

      if (!normalized) return true;
      const accountLabel = accountNameById[txn.accountId] ?? "";
      return `${txn.id} ${txn.note} ${accountLabel} ${txn.createdAt} ${txn.paymentId ?? ""} ${txn.incomeId ?? ""} ${txn.expenseId ?? ""} ${txn.category ?? ""}`
        .toLowerCase()
        .includes(normalized);
    });
  }, [accountFilter, accountNameById, filterTab, orderedTxns, query]);

  const tabs: ReadonlyArray<{ key: TransactionFilterTab; label: string; count: number }> = [
    { key: "all", label: "All Ledger", count: transactions.length },
    { key: "in", label: "Money In", count: stats.inCount },
    { key: "out", label: "Money Out", count: stats.outCount },
    { key: "payments", label: "Receipts", count: stats.paymentCount },
    { key: "income", label: "Income", count: stats.incomeCount },
    { key: "expenses", label: "Expenses", count: stats.expenseCount },
  ];

  const toggleExpand = (id: string) =>
    setExpandedIds((current) => ({ ...current, [id]: !current[id] }));

  return (
    <div className="quotes-workspace packages-workspace">
      <SunlitHeroBanner
        title="Transactions"
        countLabel={`${transactions.length} entries`}
        ariaLabel="Transactions command header"
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="dash-hero-btn-soft"
              onClick={onNavigateAccounts}
            >
              <WalletCards size={14} />
              <span>Accounts</span>
            </Button>
            <Button
              type="button"
              size="sm"
              className="button-hero leads-hero-add"
              disabled={accounts.length === 0}
              onClick={() =>
                onAddTransaction(accountFilter !== "all" ? accountFilter : undefined)
              }
            >
              <Plus size={14} />
              <span>Transaction</span>
            </Button>
          </>
        }
      />

      <div className="leads-insights-panel">
        <section className="dash-kpi-grid" aria-label="Transactions summary">
          <button
            type="button"
            className="dash-kpi-card"
            onClick={() => setFilterTab("all")}
          >
            <div className="dash-kpi-top">
              <span className="dash-kpi-icon-circle green">
                <ArrowLeftRight size={18} />
              </span>
              <div className="dash-kpi-head-copy">
                <span className="dash-kpi-label">Net Cash Flow</span>
                <strong className="dash-kpi-value">{formatCurrency(stats.netFlow)}</strong>
              </div>
            </div>
            <div className="dash-kpi-foot">
              <span className="dash-pill positive">{transactions.length} entries</span>
              <span className="dash-kpi-hint">Inflow minus outflow</span>
            </div>
          </button>

          <button
            type="button"
            className="dash-kpi-card"
            onClick={() => setFilterTab((curr) => (curr === "in" ? "all" : "in"))}
          >
            <div className="dash-kpi-top">
              <span className="dash-kpi-icon-circle blue">
                <ArrowDownRight size={18} />
              </span>
              <div className="dash-kpi-head-copy">
                <span className="dash-kpi-label">Money In</span>
                <strong className="dash-kpi-value">{formatCurrency(stats.totalIn)}</strong>
              </div>
            </div>
            <div className="dash-kpi-foot">
              <span className="dash-pill blue">{stats.inCount} credits</span>
              <span className="dash-kpi-hint">Receipts &amp; opening</span>
            </div>
          </button>

          <button
            type="button"
            className="dash-kpi-card"
            onClick={() => setFilterTab((curr) => (curr === "out" ? "all" : "out"))}
          >
            <div className="dash-kpi-top">
              <span className="dash-kpi-icon-circle purple">
                <ArrowUpRight size={18} />
              </span>
              <div className="dash-kpi-head-copy">
                <span className="dash-kpi-label">Money Out</span>
                <strong className="dash-kpi-value">{formatCurrency(stats.totalOut)}</strong>
              </div>
            </div>
            <div className="dash-kpi-foot">
              <span className="dash-pill purple">{stats.outCount} debits</span>
              <span className="dash-kpi-hint">Expenses &amp; payouts</span>
            </div>
          </button>

          <button
            type="button"
            className="dash-kpi-card"
            onClick={onNavigateAccounts}
          >
            <div className="dash-kpi-top">
              <span className="dash-kpi-icon-circle amber">
                <WalletCards size={18} />
              </span>
              <div className="dash-kpi-head-copy">
                <span className="dash-kpi-label">On Hand</span>
                <strong className="dash-kpi-value">{formatCurrency(totalCashOnHand)}</strong>
              </div>
            </div>
            <div className="dash-kpi-foot">
              <span className="dash-pill warning">{accounts.length} accounts</span>
              <span className="dash-kpi-hint">Cash &amp; bank</span>
            </div>
          </button>
        </section>
      </div>

      <div className="leads-toolbar leads-toolbar-unified packages-toolbar">
        <div className="leads-stage-tabs" role="tablist" aria-label="Transactions filters">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={filterTab === tab.key}
              className="leads-stage-pill"
              data-active={filterTab === tab.key}
              onClick={() => setFilterTab(tab.key)}
            >
              <span>{tab.label}</span>
              <b>{tab.count}</b>
            </button>
          ))}
        </div>

        <div className="leads-toolbar-right">
          <select
            className="field-control toolbar-filter-select"
            aria-label="Filter by account"
            value={accountFilter}
            onChange={(event) => setAccountFilter(event.target.value)}
          >
            <option value="all">All Accounts</option>
            {accounts.map((account) => (
              <option key={account.id} value={account.id}>
                {account.name}
              </option>
            ))}
          </select>

          <label className="leads-search-input">
            <Search size={15} />
            <input
              aria-label="Search transactions"
              value={query}
              onChange={(event) => onQueryChange(event.target.value)}
              placeholder="Find note, ID, or account..."
            />
            {query && (
              <button
                type="button"
                className="search-clear"
                aria-label="Clear transactions search"
                onClick={() => onQueryChange("")}
              >
                <X size={13} />
              </button>
            )}
          </label>

          <span className="quotes-count-pill">
            {filteredTxns.length} of {transactions.length}
          </span>

          <div className="leads-view-switch" role="group" aria-label="Transactions layout mode">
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

      {filteredTxns.length === 0 ? (
        <div className="empty-state">
          <p>No transactions match that filter.</p>
          {accounts.length > 0 && (
            <Button
              type="button"
              size="sm"
              className="button-hero mt-3"
              onClick={() =>
                onAddTransaction(accountFilter !== "all" ? accountFilter : undefined)
              }
            >
              <Plus size={14} /> Add Transaction
            </Button>
          )}
        </div>
      ) : viewMode === "cards" ? (
        <div className="package-grid">
          {filteredTxns.map((transaction) => {
            const accountName = accountNameById[transaction.accountId] ?? "Account";
            const statusText = transaction.direction === "in" ? "Money In" : "Money Out";
            return (
              <article className="package-card" key={transaction.id}>
                <div className="package-card-band">
                  <div className="package-card-band-left">
                    <span className="quotes-code-pill">{transaction.id}</span>
                  </div>
                  <span className="status-pill" data-status={statusText}>
                    <span aria-hidden="true">•</span>
                    {statusText}
                  </span>
                </div>
                <div className="package-card-copy">
                  <div className="package-card-top">
                    <div>
                      <span className="eyebrow">
                        {accountName} · {transactionSourceLabel(transaction)}
                      </span>
                      <h3>{transaction.note || statusText}</h3>
                      <span className="package-card-sub">
                        Recorded {transaction.createdAt}
                        {transaction.category ? ` · ${transaction.category}` : ""}
                      </span>
                    </div>
                  </div>
                  <div className="package-card-footer">
                    <span>
                      <span className="price-caption">Entry Amount</span>
                      <strong
                        className={`price-value transaction-amount ${
                          transaction.direction === "in" ? "is-in" : "is-out"
                        }`}
                      >
                        {transaction.direction === "in" ? "+" : "−"}
                        {formatCurrency(transaction.amount)}
                      </strong>
                    </span>
                    <span
                      className={`txn-direction ${
                        transaction.direction === "in" ? "is-in" : "is-out"
                      }`}
                    >
                      {transaction.direction === "in" ? (
                        <ArrowDownRight size={14} />
                      ) : (
                        <ArrowUpRight size={14} />
                      )}
                      {transaction.direction === "in" ? "Credit" : "Debit"}
                    </span>
                  </div>
                  <div className="package-actions">
                    <span className="crud-icon-group">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="icon-action-btn"
                        aria-label={`View transaction ${transaction.id}`}
                        title={`View transaction ${transaction.id}`}
                        onClick={() => onViewTransaction(transaction)}
                      >
                        <Eye size={15} />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="icon-action-btn"
                        aria-label={`Edit transaction ${transaction.id}`}
                        title={`Edit transaction ${transaction.id}`}
                        onClick={() => onEditTransaction(transaction)}
                      >
                        <Pencil size={15} />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="icon-action-btn icon-action-delete"
                        aria-label={`Delete transaction ${transaction.id}`}
                        title={`Delete transaction ${transaction.id}`}
                        onClick={() => onDeleteTransaction(transaction)}
                      >
                        <Trash2 size={15} />
                      </Button>
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="package-list">
          <div className="package-list-heading">
            <span>Transaction</span>
            <span>Account &amp; Date</span>
            <span>Amount</span>
            <span>Direction</span>
            <span>Actions</span>
          </div>
          {filteredTxns.map((transaction) => {
            const isExpanded = Boolean(expandedIds[transaction.id]);
            const accountName = accountNameById[transaction.accountId] ?? "Account";
            const statusText = transaction.direction === "in" ? "Money In" : "Money Out";

            return (
              <div className="customer-row-group" key={transaction.id}>
                <div
                  className={`package-list-row is-expandable-row${
                    isExpanded ? " is-expanded-parent" : ""
                  }`}
                  onClick={(event) => handleRowExpandClick(event, () => toggleExpand(transaction.id))}
                >
                  <div className="quotes-id-cluster">
                    <button
                      type="button"
                      className="row-expand-btn"
                      aria-expanded={isExpanded}
                      aria-label={
                        isExpanded
                          ? `Collapse transaction ${transaction.id}`
                          : `Expand transaction ${transaction.id}`
                      }
                      title={isExpanded ? "Hide details" : "Show details"}
                      onClick={() => toggleExpand(transaction.id)}
                    >
                      {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                    </button>
                    <span
                      className={`txn-direction ${
                        transaction.direction === "in" ? "is-in" : "is-out"
                      }`}
                    >
                      {transaction.direction === "in" ? (
                        <ArrowDownRight size={14} />
                      ) : (
                        <ArrowUpRight size={14} />
                      )}
                      {transaction.direction === "in" ? "In" : "Out"}
                    </span>
                    <div className="quotes-client-stack">
                      <div className="customer-name-line">
                        <span className="table-primary-text">
                          {transaction.note || statusText}
                        </span>
                        <span className="quotes-code-pill">{transaction.id}</span>
                      </div>
                      <span className="quotes-trip-sub">
                        {transactionSourceLabel(transaction)}
                      </span>
                    </div>
                  </div>

                  <div className="quotes-client-stack">
                    <span>{accountName}</span>
                    <span className="quotes-trip-sub">{transaction.createdAt}</span>
                  </div>

                  <div>
                    <strong
                      className={`transaction-amount ${
                        transaction.direction === "in" ? "is-in" : "is-out"
                      }`}
                    >
                      {transaction.direction === "in" ? "+" : "−"}
                      {formatCurrency(transaction.amount)}
                    </strong>
                  </div>

                  <div>
                    <span className="status-pill" data-status={statusText}>
                      <span aria-hidden="true">•</span>
                      {statusText}
                    </span>
                  </div>

                  <div className="package-list-actions">
                    <span className="crud-icon-group">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="icon-action-btn"
                        aria-label={`View transaction ${transaction.id}`}
                        title={`View transaction ${transaction.id}`}
                        onClick={() => onViewTransaction(transaction)}
                      >
                        <Eye size={15} />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="icon-action-btn"
                        aria-label={`Edit transaction ${transaction.id}`}
                        title={`Edit transaction ${transaction.id}`}
                        onClick={() => onEditTransaction(transaction)}
                      >
                        <Pencil size={15} />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="icon-action-btn icon-action-delete"
                        aria-label={`Delete transaction ${transaction.id}`}
                        title={`Delete transaction ${transaction.id}`}
                        onClick={() => onDeleteTransaction(transaction)}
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
                          <span className="expand-label">Ledger Entry</span>
                          <strong>{transactionSourceLabel(transaction)}</strong>
                          <span className="person-subline">
                            Account: {accountName}
                          </span>
                        </div>
                        <div className="quotes-expand-card">
                          <span className="expand-label">Details &amp; Impact</span>
                          <strong>
                            {transaction.direction === "in" ? "Credit" : "Debit"} ·{" "}
                            {formatCurrency(transaction.amount)}
                          </strong>
                          <span className="person-subline">
                            Date: {transaction.createdAt}
                            {transaction.category ? ` · ${transaction.category}` : ""}
                          </span>
                        </div>
                      </div>
                      <div className="table-expand-actions">
                        <Button
                          className="row-action"
                          variant="ghost"
                          size="sm"
                          onClick={() => onViewTransaction(transaction)}
                        >
                          <Eye size={13} /> View
                        </Button>
                        <Button
                          className="row-action"
                          variant="ghost"
                          size="sm"
                          onClick={() => onEditTransaction(transaction)}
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
