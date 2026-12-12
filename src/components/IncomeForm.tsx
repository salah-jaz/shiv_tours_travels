import {
  ArrowRight,
  Building2,
  Calculator,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import type { Dispatch, FormEvent, SetStateAction } from "react";

import { PackageFormSection, PackageFormSummary } from "@/components/PackageThemePrimitives";
import { Button } from "@/components/ui/button";
import type {
  Account,
  Booking,
  Customer,
  Income,
  IncomeCategoryType,
  IncomeStatus,
  Payment,
  PaymentMethod,
  Vendor,
} from "@/lib/travel-data";
import { INCOME_CATEGORIES, INCOME_STATUSES, formatCurrency } from "@/lib/travel-finance";
import { deriveBookingStatus, maxEditablePaymentAmount } from "@/lib/travel-pipeline";

export type IncomeFormState = {
  title: string;
  category: IncomeCategoryType;
  amount: string;
  date: string;
  status: IncomeStatus;
  paymentMethod: PaymentMethod;
  accountId: string;
  bookingId: string;
  customerId: string;
  vendorId: string;
  reference: string;
  notes: string;
};

type IncomeFormProps = {
  form: IncomeFormState;
  setForm: Dispatch<SetStateAction<IncomeFormState>>;
  accounts: Account[];
  bookings: Booking[];
  payments?: Payment[];
  customers: Customer[];
  vendors: Vendor[];
  editingIncome: Income | null;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
};

const paymentMethods: PaymentMethod[] = ["UPI", "Bank transfer", "Card", "Cash"];

/** Package-themed Add & Edit form for Agency & Trip Income. */
export function IncomeForm({
  form,
  setForm,
  accounts,
  bookings,
  payments = [],
  customers,
  vendors,
  editingIncome,
  onSubmit,
  onCancel,
}: IncomeFormProps) {
  const numericAmount = Math.max(0, Number(form.amount) || 0);
  const selectedAccount = accounts.find((acc) => acc.id === form.accountId) ?? accounts[0];
  const selectedBooking = form.bookingId
    ? bookings.find((booking) => booking.id === form.bookingId)
    : undefined;
  const selectedCustomer = form.customerId
    ? customers.find((customer) => customer.id === form.customerId)
    : undefined;
  const selectedVendor = form.vendorId
    ? vendors.find((vendor) => vendor.id === form.vendorId)
    : undefined;

  const isReceived = form.status === "Received";
  const currentBalance = selectedAccount?.balance ?? 0;
  const previousSyncedCredit =
    editingIncome &&
    editingIncome.status === "Received" &&
    editingIncome.accountId === selectedAccount?.id
      ? editingIncome.amount
      : 0;
  const projectedBalance = isReceived
    ? currentBalance - previousSyncedCredit + numericAmount
    : currentBalance - previousSyncedCredit;

  const editablePaymentId =
    editingIncome &&
    selectedBooking &&
    editingIncome.bookingId === selectedBooking.id
      ? editingIncome.paymentId
      : undefined;
  const maxBookingCapacity = selectedBooking
    ? maxEditablePaymentAmount(selectedBooking, payments, editablePaymentId)
    : 0;
  const bookingOtherPaid = selectedBooking
    ? Math.max(0, selectedBooking.amount - maxBookingCapacity)
    : 0;
  const currentBookingBalance = selectedBooking
    ? Math.max(0, selectedBooking.amount - selectedBooking.paid)
    : 0;
  const projectedBookingPaid = selectedBooking
    ? isReceived
      ? Math.min(selectedBooking.amount, bookingOtherPaid + numericAmount)
      : bookingOtherPaid
    : 0;
  const projectedBookingBalance = selectedBooking
    ? Math.max(0, selectedBooking.amount - projectedBookingPaid)
    : 0;
  const projectedBookingStatus = selectedBooking
    ? deriveBookingStatus(
        selectedBooking.amount,
        projectedBookingPaid,
        selectedBooking.status === "Closed",
      )
    : null;
  const bookingOverLimit = Boolean(
    selectedBooking && isReceived && numericAmount > maxBookingCapacity,
  );
  const selectedBookingPayments = selectedBooking
    ? payments.filter((payment) => payment.bookingId === selectedBooking.id)
    : [];

  const handleBookingChange = (nextBookingId: string) => {
    const matchedBooking = nextBookingId
      ? bookings.find((booking) => booking.id === nextBookingId)
      : undefined;

    setForm((current) => {
      if (!matchedBooking) {
        return { ...current, bookingId: "" };
      }
      const remaining = Math.max(matchedBooking.amount - matchedBooking.paid, 0);
      const shouldAutoCategory = !editingIncome && current.category === "Vendor Commission";
      const shouldAutoTitle =
        (!editingIncome && !current.title.trim()) ||
        current.title.startsWith("Booking payment · ");
      const shouldAutoAmount = !editingIncome && !current.amount.trim() && remaining > 0;
      const resolvedCustomerId = matchedBooking.customerId || current.customerId;

      return {
        ...current,
        bookingId: matchedBooking.id,
        customerId: resolvedCustomerId,
        ...(shouldAutoCategory ? { category: "Booking Payment" as IncomeCategoryType } : {}),
        ...(shouldAutoTitle ? { title: `Booking payment · ${matchedBooking.id}` } : {}),
        ...(shouldAutoAmount ? { amount: String(remaining) } : {}),
      };
    });
  };

  return (
    <form className="modal-form-grid lead-adv-form package-form-stack" onSubmit={onSubmit}>
      <PackageFormSummary
        ariaLabel="Income preview"
        kicker={editingIncome ? `Updating ${editingIncome.id}` : "Income Receipt"}
        title={form.title.trim() || "New Income Entry"}
        meta={[
          form.category,
          isReceived && selectedAccount ? `Deposited to ${selectedAccount.name}` : form.paymentMethod,
          selectedBooking
            ? `Booking ${selectedBooking.id}`
            : selectedCustomer
              ? selectedCustomer.name
              : selectedVendor
                ? selectedVendor.company || selectedVendor.name
                : "Agency Revenue",
        ]
          .filter(Boolean)
          .join(" · ")}
        statusText={form.status}
        statusActive={isReceived}
        metricLabel="Income Amount"
        metricValue={`+${formatCurrency(numericAmount)}`}
      />

      <div className="lead-form-layout">
        <div className="lead-form-col">
          <PackageFormSection
            step={1}
            icon={<TrendingUp size={13} />}
            title="Income Details & Classification"
            subtitle="Source title, revenue category, amount, receipt date, and status"
          >
            <div className="lead-grid-2">
              <label className="field-label">
                Income title
                <input
                  className="field-control"
                  required
                  value={form.title}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, title: event.target.value }))
                  }
                  placeholder="e.g. Dubai DMC Kickback or Visa Service Fee"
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
                      category: event.target.value as IncomeCategoryType,
                    }))
                  }
                >
                  {INCOME_CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="lead-grid-3">
              <div className="field-block">
                <label className="field-label" htmlFor="income-amount-input">
                  Amount (₹)
                </label>
                <div className="money-input-wrap">
                  <span aria-hidden="true">₹</span>
                  <input
                    id="income-amount-input"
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
                Income date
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
                      status: event.target.value as IncomeStatus,
                    }))
                  }
                >
                  {INCOME_STATUSES.map((status) => (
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
            title="Deposit Account & Source Linkage"
            subtitle="Receiving account, payment mode, and optional booking, client, or supplier link"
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
                {isReceived ? "Deposit to account" : "Expected account"}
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
                Reference / Receipt #
                <input
                  className="field-control"
                  value={form.reference}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, reference: event.target.value }))
                  }
                  placeholder="UTR / Invoice / Ref #"
                />
              </label>
            </div>

            <div className="lead-grid-3">
              <label className="field-label">
                Linked Booking (optional)
                <select
                  className="field-control"
                  value={form.bookingId}
                  onChange={(event) => handleBookingChange(event.target.value)}
                >
                  <option value="">General Agency Income</option>
                  {bookings.map((booking) => {
                    const due = Math.max(booking.amount - booking.paid, 0);
                    return (
                      <option key={booking.id} value={booking.id}>
                        {booking.id} · {booking.customer} ({booking.destination}) ·{" "}
                        {due > 0 ? `Due ${formatCurrency(due)}` : "Settled"}
                      </option>
                    );
                  })}
                </select>
              </label>

              <label className="field-label">
                Linked Client (optional)
                <select
                  className="field-control"
                  value={form.customerId}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, customerId: event.target.value }))
                  }
                >
                  <option value="">None</option>
                  {customers.map((customer) => (
                    <option key={customer.id} value={customer.id}>
                      {customer.name} ({customer.phone})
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
                  <option value="">None</option>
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
                placeholder="Commission breakdown, forex spread, or settlement remarks..."
              />
            </label>
          </PackageFormSection>
        </div>

        <div className="lead-form-col package-right-sticky">
          <PackageFormSection
            step={3}
            icon={<Calculator size={13} />}
            title="Ledger & Revenue Impact"
            subtitle={
              isReceived && selectedAccount
                ? `Auto-posts Money In to ${selectedAccount.name}`
                : "Pending entries stay off cash ledger until marked Received"
            }
          >
            <div className="package-summary-strip package-summary-2col" aria-label="Income summary">
              <div>
                <span>Income Amount</span>
                <strong className="is-positive">+{formatCurrency(numericAmount)}</strong>
              </div>
              <div>
                <span>Ledger Sync</span>
                <strong>{isReceived && selectedAccount ? "Auto-Credit" : "Off-Ledger"}</strong>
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
                <span>Source</span>
                <strong>
                  {selectedBooking
                    ? `${selectedBooking.id} · ${selectedBooking.destination}`
                    : selectedCustomer
                      ? selectedCustomer.name
                      : selectedVendor
                        ? selectedVendor.company || selectedVendor.name
                        : "Agency Revenue"}
                </strong>
              </div>
              <div className="view-detail-row">
                <span>Category</span>
                <strong>{form.category}</strong>
              </div>
              <div className="view-detail-row">
                <span>Settlement</span>
                <strong>
                  {form.status} · {form.paymentMethod}
                </strong>
              </div>
              {selectedBooking && (
                <>
                  <div className="view-detail-row">
                    <span>Booking Total / Paid</span>
                    <strong>
                      {formatCurrency(selectedBooking.amount)} · Paid{" "}
                      {formatCurrency(selectedBooking.paid)}
                    </strong>
                  </div>
                  <div className="view-detail-row">
                    <span>Current Balance Due</span>
                    <strong>
                      {currentBookingBalance > 0
                        ? formatCurrency(currentBookingBalance)
                        : "Settled"}
                    </strong>
                  </div>
                  <div className="view-detail-row">
                    <span>After This Entry</span>
                    <strong>
                      {isReceived
                        ? `Paid ${formatCurrency(projectedBookingPaid)} · Balance ${formatCurrency(projectedBookingBalance)} (${projectedBookingStatus})`
                        : `Pending · updates booking when Received`}
                    </strong>
                  </div>
                </>
              )}
            </div>
            {bookingOverLimit && selectedBooking && (
              <p className="muted-copy" role="alert" style={{ marginTop: 10, color: "#b91c1c" }}>
                {maxBookingCapacity <= 0
                  ? `${selectedBooking.id} is already fully paid.`
                  : `Entered amount exceeds ${selectedBooking.id} balance due (${formatCurrency(maxBookingCapacity)}).`}
              </p>
            )}
            {selectedBooking && selectedBookingPayments.length > 0 && (
              <div className="payment-history-mini" style={{ marginTop: 12 }}>
                <span className="price-caption">Recorded payments</span>
                <div className="payment-history-mini-list">
                  {selectedBookingPayments.map((payment) => (
                    <div className="payment-history-mini-row" key={payment.id}>
                      <span>
                        <strong>{payment.id}</strong> · {payment.method} · {payment.paidAt}
                      </span>
                      <strong>{formatCurrency(payment.amount)}</strong>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </PackageFormSection>
        </div>
      </div>

      <div className="modal-footer lead-form-footer">
        <span className="lead-footer-hint">
          <Sparkles size={14} />
          {isReceived
            ? selectedBooking
              ? `Saving a Received income credits ${selectedAccount?.name ?? "the account"} and records payment on ${selectedBooking.id}`
              : "Saving a Received income automatically records a Money In transaction in the selected account"
            : "Mark Pending income as Received anytime to post the deposit to your Transactions ledger"}
        </span>
        <div className="lead-footer-actions">
          <Button variant="outline" type="button" onClick={onCancel}>
            Cancel
          </Button>
          <Button className="button-hero" type="submit">
            {editingIncome ? "Save income" : "Record income"} <ArrowRight />
          </Button>
        </div>
      </div>
    </form>
  );
}
