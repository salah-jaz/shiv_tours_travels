import { ArrowRight, Calculator, CircleDollarSign, Sparkles, WalletCards } from "lucide-react";
import type { Dispatch, FormEvent, SetStateAction } from "react";

import { PackageFormSection, PackageFormSummary } from "@/components/PackageThemePrimitives";
import { Button } from "@/components/ui/button";
import type { Account, AccountTransaction, TransactionDirection } from "@/lib/travel-data";
import { formatCurrency } from "@/lib/travel-finance";

export type BankAccountFormState = {
  name: string;
  bankName: string;
  accountNumber: string;
  openingBalance: string;
};

export type TransactionFormState = {
  accountId: string;
  direction: TransactionDirection;
  amount: string;
  note: string;
};

type BankAccountFormProps = {
  form: BankAccountFormState;
  setForm: Dispatch<SetStateAction<BankAccountFormState>>;
  editingAccount: Account | null;
  linkedEntriesCount: number;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
};

/** Package-themed Add & Edit form for Cash / Bank Accounts. */
export function BankAccountForm({
  form,
  setForm,
  editingAccount,
  linkedEntriesCount,
  onSubmit,
  onCancel,
}: BankAccountFormProps) {
  const openingAmount = Math.max(0, Number(form.openingBalance) || 0);
  const accountType = editingAccount?.type ?? "Bank";

  return (
    <form className="modal-form-grid lead-adv-form package-form-stack" onSubmit={onSubmit}>
      <PackageFormSummary
        ariaLabel="Account preview"
        kicker={editingAccount ? `Updating ${editingAccount.id}` : "Accounts Ledger"}
        title={form.name.trim() || (accountType === "Cash" ? "Cash Drawer" : "New Bank Account")}
        meta={
          accountType === "Cash"
            ? "Default cash drawer · Opening balance synced to ledger"
            : [form.bankName.trim() || "Bank", form.accountNumber.trim() || "Account # TBD"]
                .filter(Boolean)
                .join(" · ")
        }
        statusText={accountType}
        statusActive
        metricLabel="Opening Balance"
        metricValue={formatCurrency(openingAmount)}
      />

      <div className="lead-form-layout">
        <div className="lead-form-col">
          <PackageFormSection
            step={1}
            icon={<WalletCards size={13} />}
            title="Account Identity & Bank Details"
            subtitle="Display name, bank institution, account reference, and opening balance"
          >
            <div className="lead-grid-2">
              <label className="field-label">
                Account name
                <input
                  className="field-control"
                  required
                  value={form.name}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, name: event.target.value }))
                  }
                  placeholder={editingAccount?.type === "Cash" ? "Cash" : "HDFC Current"}
                />
              </label>
              <div className="field-block">
                <label className="field-label" htmlFor="bank-opening-balance">
                  Opening balance
                </label>
                <div className="money-input-wrap">
                  <span aria-hidden="true">₹</span>
                  <input
                    id="bank-opening-balance"
                    className="field-control"
                    type="number"
                    min={0}
                    value={form.openingBalance}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, openingBalance: event.target.value }))
                    }
                    placeholder="0"
                  />
                </div>
              </div>
            </div>

            {(!editingAccount || editingAccount.type === "Bank") && (
              <div className="lead-grid-2">
                <label className="field-label">
                  Bank
                  <input
                    className="field-control"
                    value={form.bankName}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, bankName: event.target.value }))
                    }
                    placeholder="HDFC"
                  />
                </label>
                <label className="field-label">
                  Account no.
                  <input
                    className="field-control"
                    value={form.accountNumber}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, accountNumber: event.target.value }))
                    }
                    placeholder="Optional"
                  />
                </label>
              </div>
            )}
          </PackageFormSection>
        </div>

        <div className="lead-form-col package-right-sticky">
          <PackageFormSection
            step={2}
            icon={<Calculator size={13} />}
            title="Ledger Summary"
            subtitle="Real-time account balance impact"
          >
            <div className="package-summary-strip package-summary-2col" aria-label="Account balance summary">
              <div>
                <span>Account Type</span>
                <strong>{accountType}</strong>
              </div>
              <div>
                <span>Linked Entries</span>
                <strong>{linkedEntriesCount} entries</strong>
              </div>
              <div>
                <span>Opening Balance</span>
                <strong>{formatCurrency(openingAmount)}</strong>
              </div>
              <div>
                <span>Current Balance</span>
                <strong className="is-positive">
                  {formatCurrency(editingAccount ? editingAccount.balance : openingAmount)}
                </strong>
              </div>
            </div>
          </PackageFormSection>
        </div>
      </div>

      <div className="modal-footer lead-form-footer">
        <span className="lead-footer-hint">
          <Sparkles size={14} />
          Opening balances and payment receipts auto-reconcile in the Accounts ledger
        </span>
        <div className="lead-footer-actions">
          <Button variant="outline" type="button" onClick={onCancel}>
            Cancel
          </Button>
          <Button className="button-hero" type="submit">
            {editingAccount ? "Save account" : "Create account"} <ArrowRight />
          </Button>
        </div>
      </div>
    </form>
  );
}

type TransactionFormProps = {
  form: TransactionFormState;
  setForm: Dispatch<SetStateAction<TransactionFormState>>;
  accounts: Account[];
  editingTransaction: AccountTransaction | null;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
};

/** Package-themed Add & Edit form for Ledger Transactions. */
export function TransactionForm({
  form,
  setForm,
  accounts,
  editingTransaction,
  onSubmit,
  onCancel,
}: TransactionFormProps) {
  const selectedAccount = accounts.find((item) => item.id === form.accountId) ?? accounts[0];
  const numericAmount = Math.max(0, Number(form.amount) || 0);
  const currentBalance = selectedAccount?.balance ?? 0;
  const delta = form.direction === "in" ? numericAmount : -numericAmount;
  const projectedBalance = editingTransaction ? currentBalance : currentBalance + delta;

  return (
    <form className="modal-form-grid lead-adv-form package-form-stack" onSubmit={onSubmit}>
      <PackageFormSummary
        ariaLabel="Transaction preview"
        kicker={editingTransaction ? `Updating ${editingTransaction.id}` : "Cash & Bank Ledger"}
        title={form.note.trim() || (form.direction === "in" ? "Money In Entry" : "Money Out Entry")}
        meta={`${selectedAccount?.name ?? "Select account"} · ${
          form.direction === "in" ? "Credit (Money In)" : "Debit (Money Out)"
        }`}
        statusText={form.direction === "in" ? "Money In" : "Money Out"}
        statusActive={form.direction === "in"}
        metricLabel="Entry Amount"
        metricValue={`${form.direction === "in" ? "+" : "−"}${formatCurrency(numericAmount)}`}
      />

      <div className="lead-form-layout">
        <div className="lead-form-col">
          <PackageFormSection
            step={1}
            icon={<CircleDollarSign size={13} />}
            title="Transaction Details"
            subtitle="Account selection, entry direction, amount, and ledger remark"
          >
            <div className="lead-grid-3">
              <label className="field-label">
                Account
                <select
                  className="field-control"
                  value={form.accountId}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, accountId: event.target.value }))
                  }
                >
                  {accounts.map((account) => (
                    <option key={account.id} value={account.id}>
                      {account.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field-label">
                Type
                <select
                  className="field-control"
                  disabled={Boolean(
                    editingTransaction?.paymentId ||
                      editingTransaction?.expenseId ||
                      editingTransaction?.incomeId,
                  )}
                  value={form.direction}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      direction: event.target.value as TransactionDirection,
                    }))
                  }
                >
                  <option value="in">In</option>
                  <option value="out">Out</option>
                </select>
              </label>
              <div className="field-block">
                <label className="field-label" htmlFor="txn-amount-input">
                  Amount (₹)
                </label>
                <div className="money-input-wrap">
                  <span aria-hidden="true">₹</span>
                  <input
                    id="txn-amount-input"
                    className="field-control"
                    type="number"
                    min={1}
                    required
                    value={form.amount}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, amount: event.target.value }))
                    }
                  />
                </div>
              </div>
            </div>

            <label className="field-label">
              Note
              <input
                className="field-control"
                value={form.note}
                onChange={(event) =>
                  setForm((current) => ({ ...current, note: event.target.value }))
                }
                placeholder={
                  editingTransaction?.kind === "opening"
                    ? "Opening balance"
                    : "Advance / expense / transfer"
                }
              />
            </label>
          </PackageFormSection>
        </div>

        <div className="lead-form-col package-right-sticky">
          <PackageFormSection
            step={2}
            icon={<Calculator size={13} />}
            title="Account Balance Impact"
            subtitle={selectedAccount ? `${selectedAccount.name} (${selectedAccount.type})` : "Select an account"}
          >
            <div className="package-summary-strip package-summary-2col" aria-label="Transaction balance summary">
              <div>
                <span>Current Balance</span>
                <strong>{formatCurrency(currentBalance)}</strong>
              </div>
              <div>
                <span>Entry Impact</span>
                <strong className={form.direction === "in" ? "is-positive" : "is-negative"}>
                  {form.direction === "in" ? "+" : "−"}
                  {formatCurrency(numericAmount)}
                </strong>
              </div>
              <div>
                <span>{editingTransaction ? "Entry Kind" : "Projected Balance"}</span>
                <strong>
                  {editingTransaction
                    ? editingTransaction.kind === "opening"
                      ? "Opening"
                      : "Ledger Entry"
                    : formatCurrency(projectedBalance)}
                </strong>
              </div>
              <div>
                <span>Status</span>
                <strong>
                  {editingTransaction?.paymentId
                    ? `Payment ${editingTransaction.paymentId}`
                    : editingTransaction?.incomeId
                      ? `Income ${editingTransaction.incomeId}`
                      : editingTransaction?.expenseId
                        ? `Expense ${editingTransaction.expenseId}`
                        : "Manual"}
                </strong>
              </div>
            </div>
          </PackageFormSection>
        </div>
      </div>

      <div className="modal-footer lead-form-footer">
        <span className="lead-footer-hint">
          <Sparkles size={14} />
          {editingTransaction?.paymentId
            ? `Linked to booking payment ${editingTransaction.paymentId} — edits sync automatically`
            : editingTransaction?.incomeId
              ? `Linked to income ${editingTransaction.incomeId} — edits sync automatically`
              : editingTransaction?.expenseId
                ? `Linked to expense ${editingTransaction.expenseId} — edits sync automatically`
                : "Ledger updates immediately recalculate account cash & bank balances"}
        </span>
        <div className="lead-footer-actions">
          <Button variant="outline" type="button" onClick={onCancel}>
            Cancel
          </Button>
          <Button className="button-hero" type="submit">
            {editingTransaction ? "Update entry" : "Save entry"} <ArrowRight />
          </Button>
        </div>
      </div>
    </form>
  );
}
