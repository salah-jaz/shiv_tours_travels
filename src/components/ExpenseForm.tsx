import {
  ArrowRight,
  Building2,
  Calculator,
  Receipt,
  Sparkles,
  WalletCards,
} from "lucide-react";
import type { Dispatch, FormEvent, SetStateAction } from "react";

import { PackageFormSection, PackageFormSummary } from "@/components/PackageThemePrimitives";
import { Button } from "@/components/ui/button";
import type {
  Account,
  Booking,
  Expense,
  ExpenseCategoryType,
  ExpenseStatus,
  PaymentMethod,
  Vendor,
} from "@/lib/travel-data";
import { EXPENSE_CATEGORIES, EXPENSE_STATUSES, formatCurrency } from "@/lib/travel-finance";

export type ExpenseFormState = {
  title: string;
  category: ExpenseCategoryType;
  amount: string;
  date: string;
  status: ExpenseStatus;
  paymentMethod: PaymentMethod;
  accountId: string;
  vendorId: string;
  bookingId: string;
  reference: string;
  notes: string;
};

type ExpenseFormProps = {
  form: ExpenseFormState;
  setForm: Dispatch<SetStateAction<ExpenseFormState>>;
  accounts: Account[];
  vendors: Vendor[];
  bookings: Booking[];
  editingExpense: Expense | null;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
};

const paymentMethods: PaymentMethod[] = ["UPI", "Bank transfer", "Card", "Cash"];

/** Package-themed Add & Edit form for Travel & Agency Expenses. */
export function ExpenseForm({
  form,
  setForm,
  accounts,
  vendors,
  bookings,
  editingExpense,
  onSubmit,
  onCancel,
}: ExpenseFormProps) {
  const numericAmount = Math.max(0, Number(form.amount) || 0);
  const selectedAccount = accounts.find((acc) => acc.id === form.accountId) ?? accounts[0];
  const selectedVendor = form.vendorId
    ? vendors.find((vendor) => vendor.id === form.vendorId)
    : undefined;
  const selectedBooking = form.bookingId
    ? bookings.find((booking) => booking.id === form.bookingId)
    : undefined;

  const isPaid = form.status === "Paid";
  const currentBalance = selectedAccount?.balance ?? 0;
  const previousSyncedDelta =
    editingExpense && editingExpense.status === "Paid" && editingExpense.accountId === selectedAccount?.id
      ? editingExpense.amount
      : 0;
  const projectedBalance = isPaid
    ? currentBalance + previousSyncedDelta - numericAmount
    : currentBalance + previousSyncedDelta;

  return (
    <form className="modal-form-grid lead-adv-form package-form-stack" onSubmit={onSubmit}>
      <PackageFormSummary
        ariaLabel="Expense preview"
        kicker={editingExpense ? `Updating ${editingExpense.id}` : "Expense Voucher"}
        title={form.title.trim() || "New Expense Entry"}
        meta={[
          form.category,
          isPaid && selectedAccount ? `Paid via ${selectedAccount.name}` : form.paymentMethod,
          selectedBooking ? `Booking ${selectedBooking.id}` : "Agency Overhead",
        ]
          .filter(Boolean)
          .join(" · ")}
        statusText={form.status}
        statusActive={form.status === "Paid"}
        metricLabel="Expense Amount"
        metricValue={formatCurrency(numericAmount)}
      />

      <div className="lead-form-layout">
        <div className="lead-form-col">
          <PackageFormSection
            step={1}
            icon={<Receipt size={13} />}
            title="Expense Details & Classification"
            subtitle="Title, category, spend amount, date, and settlement status"
          >
            <div className="lead-grid-2">
              <label className="field-label">
                Expense title
                <input
                  className="field-control"
                  required
                  value={form.title}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, title: event.target.value }))
                  }
                  placeholder="e.g. Dubai Hotel Deposit or Office Rent"
                />
              </label>

              <label className="field-label">
                Category
                <select
                  className="field-control"
                  value={form.category}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      category: event.target.value as ExpenseCategoryType,
                    }))
                  }
                >
                  {EXPENSE_CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="lead-grid-3">
              <div className="field-block">
                <label className="field-label" htmlFor="expense-amount-input">
                  Amount (₹)
                </label>
                <div className="money-input-wrap">
                  <span aria-hidden="true">₹</span>
                  <input
                    id="expense-amount-input"
                    className="field-control"
                    type="number"
                    min={1}
                    required
                    value={form.amount}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, amount: event.target.value }))
                    }
                    placeholder="0"
                  />
                </div>
              </div>

              <label className="field-label">
                Expense date
                <input
                  className="field-control"
                  type="date"
                  required
                  value={form.date}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, date: event.target.value }))
                  }
                />
              </label>

              <label className="field-label">
                Status
                <select
                  className="field-control"
                  value={form.status}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      status: event.target.value as ExpenseStatus,
                    }))
                  }
                >
                  {EXPENSE_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </PackageFormSection>

          <PackageFormSection
            step={2}
            icon={<Building2 size={13} />}
            title="Payment & Trip / Vendor Linkage"
            subtitle="Settlement account, payment method, and optional booking or supplier reference"
          >
            <div className="lead-grid-3">
              <label className="field-label">
                Payment method
                <select
                  className="field-control"
                  value={form.paymentMethod}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      paymentMethod: event.target.value as PaymentMethod,
                    }))
                  }
                >
                  {paymentMethods.map((method) => (
                    <option key={method} value={method}>
                      {method}
                    </option>
                  ))}
                </select>
              </label>

              <label className="field-label">
                {isPaid ? "Paid from account" : "Preferred account"}
                <select
                  className="field-control"
                  value={form.accountId}
                  disabled={accounts.length === 0}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, accountId: event.target.value }))
                  }
                >
                  {accounts.length === 0 ? (
                    <option value="">No accounts</option>
                  ) : (
                    accounts.map((account) => (
                      <option key={account.id} value={account.id}>
                        {account.name}
                      </option>
                    ))
                  )}
                </select>
              </label>

              <label className="field-label">
                Reference / Bill #
                <input
                  className="field-control"
                  value={form.reference}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, reference: event.target.value }))
                  }
                  placeholder="INV / UTR / Receipt #"
                />
              </label>
            </div>

            <div className="lead-grid-2">
              <label className="field-label">
                Linked Booking (optional)
                <select
                  className="field-control"
                  value={form.bookingId}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, bookingId: event.target.value }))
                  }
                >
                  <option value="">Agency Overhead (No Booking)</option>
                  {bookings.map((booking) => (
                    <option key={booking.id} value={booking.id}>
                      {booking.id} · {booking.customer} ({booking.destination})
                    </option>
                  ))}
                </select>
              </label>

              <label className="field-label">
                Linked Vendor / DMC (optional)
                <select
                  className="field-control"
                  value={form.vendorId}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, vendorId: event.target.value }))
                  }
                >
                  <option value="">None / Direct Expense</option>
                  {vendors.map((vendor) => (
                    <option key={vendor.id} value={vendor.id}>
                      {vendor.company || vendor.name} ({vendor.country})
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="field-label">
              Notes
              <textarea
                className="field-control"
                rows={2}
                value={form.notes}
                onChange={(event) =>
                  setForm((current) => ({ ...current, notes: event.target.value }))
                }
                placeholder="Additional breakdown, invoice remarks, or reimbursement notes..."
              />
            </label>
          </PackageFormSection>
        </div>

        <div className="lead-form-col package-right-sticky">
          <PackageFormSection
            step={3}
            icon={<Calculator size={13} />}
            title="Ledger & Allocation Impact"
            subtitle={
              isPaid && selectedAccount
                ? `Auto-posts Money Out to ${selectedAccount.name}`
                : "Pending/Reimbursable entries stay off cash ledger until marked Paid"
            }
          >
            <div className="package-summary-strip package-summary-2col" aria-label="Expense summary">
              <div>
                <span>Expense Amount</span>
                <strong className="is-negative">−{formatCurrency(numericAmount)}</strong>
              </div>
              <div>
                <span>Ledger Sync</span>
                <strong>{isPaid && selectedAccount ? "Auto-Debit" : "Off-Ledger"}</strong>
              </div>
              <div>
                <span>{selectedAccount ? `${selectedAccount.name} Now` : "Account"}</span>
                <strong>{selectedAccount ? formatCurrency(currentBalance) : "—"}</strong>
              </div>
              <div>
                <span>Projected Balance</span>
                <strong>{selectedAccount ? formatCurrency(projectedBalance) : "—"}</strong>
              </div>
            </div>

            <div className="view-detail-list" style={{ marginTop: 12 }}>
              <div className="view-detail-row">
                <span>Allocation</span>
                <strong>
                  {selectedBooking
                    ? `${selectedBooking.id} · ${selectedBooking.destination}`
                    : "Agency Overhead"}
                </strong>
              </div>
              <div className="view-detail-row">
                <span>Supplier</span>
                <strong>
                  {selectedVendor ? selectedVendor.company || selectedVendor.name : "Direct"}
                </strong>
              </div>
              <div className="view-detail-row">
                <span>Settlement</span>
                <strong>
                  {form.status} · {form.paymentMethod}
                </strong>
              </div>
            </div>
          </PackageFormSection>
        </div>
      </div>

      <div className="modal-footer lead-form-footer">
        <span className="lead-footer-hint">
          <Sparkles size={14} />
          {isPaid
            ? "Saving a Paid expense automatically records a Money Out transaction in the selected account"
            : "You can mark Pending or Reimbursable expenses Paid anytime to post to the ledger"}
        </span>
        <div className="lead-footer-actions">
          <Button variant="outline" type="button" onClick={onCancel}>
            Cancel
          </Button>
          <Button className="button-hero" type="submit">
            {editingExpense ? "Save expense" : "Record expense"} <ArrowRight />
          </Button>
        </div>
      </div>
    </form>
  );
}
