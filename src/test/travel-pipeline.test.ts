import { describe, expect, it } from "vitest";

import type { Account, AccountTransaction, Booking, Customer, Lead, Payment, Quote } from "@/lib/travel-data";
import {
  applyPaymentToBooking,
  computePipelineCounts,
  deleteBookingPaymentLedger,
  deriveBookingStatus,
  maxEditablePaymentAmount,
  nextLeadStatus,
  removePaymentForDeletedTransaction,
  saveBookingPaymentLedger,
  syncPaymentFromAccountTransaction,
  upsertCustomerFromLead,
} from "@/lib/travel-pipeline";

describe("travel pipeline helpers", () => {
  it("derives booking status from paid amount", () => {
    expect(deriveBookingStatus(100000, 0)).toBe("Awaiting payment");
    expect(deriveBookingStatus(100000, 40000)).toBe("Partially paid");
    expect(deriveBookingStatus(100000, 100000)).toBe("Confirmed");
    expect(deriveBookingStatus(100000, 100000, true)).toBe("Closed");
  });

  it("applies a payment without overshooting the contract value", () => {
    const booking: Booking = {
      id: "SH-1",
      customer: "Test",
      initials: "T",
      destination: "Dubai",
      travelDate: "12 Dec 2026",
      travellers: 2,
      amount: 100000,
      paid: 60000,
      status: "Partially paid",
    };

    expect(applyPaymentToBooking(booking, 50000)).toEqual({
      paid: 100000,
      status: "Confirmed",
    });
  });

  it("advances lead stages until won", () => {
    expect(nextLeadStatus("New")).toBe("Contacted");
    expect(nextLeadStatus("Proposal sent")).toBe("Won");
    expect(nextLeadStatus("Won")).toBe("Won");
    expect(nextLeadStatus("Lost")).toBe("Lost");
  });

  it("creates or updates a customer when a lead converts", () => {
    const lead: Lead = {
      id: "LD-1",
      name: "New Client",
      email: "new@example.com",
      phone: "+91 90000 00000",
      destination: "Japan",
      budget: 200000,
      travellers: 2,
      source: "Website",
      status: "Won",
      notes: "",
      createdAt: "30 Nov 2026",
      followUp: "—",
    };
    const booking: Booking = {
      id: "SH-9",
      customer: lead.name,
      initials: "NC",
      destination: "Kyoto",
      travelDate: "14 Mar 2027",
      travellers: 2,
      amount: 200000,
      paid: 0,
      status: "Awaiting payment",
    };

    const created = upsertCustomerFromLead([], lead, booking);
    expect(created.customers).toHaveLength(1);
    expect(created.customers[0]?.spent).toBe(200000);
    expect(created.customers[0]?.leadId).toBe("LD-1");

    const existing: Customer[] = [
      {
        id: "CU-1",
        name: "New Client",
        initials: "NC",
        email: "new@example.com",
        phone: "+91 90000 00000",
        trips: 1,
        spent: 100000,
        nextTrip: "Dubai · 01 Jan",
      },
    ];
    const updated = upsertCustomerFromLead(existing, lead, booking);
    expect(updated.customerId).toBe("CU-1");
    expect(updated.customers[0]?.trips).toBe(2);
    expect(updated.customers[0]?.spent).toBe(300000);
  });

  it("summarizes open pipeline counts", () => {
    const leads: Lead[] = [
      {
        id: "LD-1",
        name: "A",
        email: "a@example.com",
        phone: "1",
        destination: "Japan",
        budget: 1,
        travellers: 1,
        source: "Website",
        status: "New",
        notes: "",
        createdAt: "",
        followUp: "",
      },
      {
        id: "LD-2",
        name: "B",
        email: "b@example.com",
        phone: "2",
        destination: "Dubai",
        budget: 1,
        travellers: 1,
        source: "Website",
        status: "Won",
        notes: "",
        createdAt: "",
        followUp: "",
      },
    ];
    const quotes: Quote[] = [
      {
        id: "QT-1",
        leadId: "LD-1",
        customerName: "A",
        email: "a@example.com",
        phone: "1",
        destination: "Japan",
        travellers: 1,
        travelDate: "",
        tripTitle: "Trip",
        sellingPrice: 150000,
        costTotal: 100000,
        status: "Sent",
        notes: "",
        createdAt: "",
      },
    ];
    const bookings: Booking[] = [
      {
        id: "SH-1",
        customer: "B",
        initials: "B",
        destination: "Dubai",
        travelDate: "",
        travellers: 1,
        amount: 100000,
        paid: 40000,
        status: "Partially paid",
      },
    ];

    const counts = computePipelineCounts(leads, quotes, bookings);
    expect(counts.leadsOpen).toBe(1);
    expect(counts.quotesOpen).toBe(1);
    expect(counts.partiallyPaid).toBe(1);
    expect(counts.outstanding).toBe(60000);
    expect(counts.quoteMargin).toBe(50000);
  });
});

describe("booking payment and account ledger sync", () => {
  const baseAccounts: Account[] = [
    {
      id: "AC-CASH",
      name: "Cash",
      type: "Cash",
      balance: 0,
      createdAt: "01 Nov 2026",
    },
    {
      id: "AC-HDFC",
      name: "HDFC Current",
      type: "Bank",
      bankName: "HDFC",
      balance: 10000,
      createdAt: "01 Nov 2026",
    },
  ];

  const baseTransactions: AccountTransaction[] = [
    {
      id: "TX-OPEN-HDFC",
      accountId: "AC-HDFC",
      direction: "in",
      amount: 10000,
      note: "Opening balance",
      kind: "opening",
      createdAt: "01 Nov 2026",
    },
  ];

  const baseBooking: Booking = {
    id: "SH-2410",
    customer: "Aarav Mehta",
    initials: "AM",
    destination: "Dubai",
    travelDate: "12 Dec 2026",
    travellers: 2,
    amount: 100000,
    paid: 0,
    status: "Awaiting payment",
    customerId: "CU-109",
  };

  const baseCustomers: Customer[] = [
    {
      id: "CU-109",
      name: "Aarav Mehta",
      initials: "AM",
      email: "aarav@example.com",
      phone: "9999999999",
      trips: 1,
      spent: 100000,
      nextTrip: "Dubai · 12 Dec",
    },
  ];

  it("credits the selected account, records a transaction, and updates booking paid/balance", () => {
    const first = saveBookingPaymentLedger({
      booking: baseBooking,
      payments: [],
      accounts: baseAccounts,
      accountTransactions: baseTransactions,
      customers: baseCustomers,
      input: {
        amount: 40000,
        accountId: "AC-HDFC",
        method: "UPI",
        note: "Advance",
        paidAt: "01 Dec 2026",
      },
      createIds: () => ({ paymentId: "PY-1001", transactionId: "TX-PY-1001" }),
    });

    expect(first.bookingUpdate).toEqual({ paid: 40000, status: "Partially paid" });
    expect(first.payment).toMatchObject({
      id: "PY-1001",
      accountId: "AC-HDFC",
      transactionId: "TX-PY-1001",
      amount: 40000,
    });
    expect(first.transaction).toMatchObject({
      id: "TX-PY-1001",
      accountId: "AC-HDFC",
      paymentId: "PY-1001",
      direction: "in",
      amount: 40000,
      note: "SH-2410 · Aarav Mehta · Advance",
    });
    expect(first.accounts.find((a) => a.id === "AC-HDFC")?.balance).toBe(50000);
    expect(first.accounts.find((a) => a.id === "AC-CASH")?.balance).toBe(0);
    expect(first.customers[0]?.spent).toBe(140000);
  });

  it("updates the linked transaction and account balances when editing a booking payment amount or account", () => {
    const first = saveBookingPaymentLedger({
      booking: baseBooking,
      payments: [],
      accounts: baseAccounts,
      accountTransactions: baseTransactions,
      customers: baseCustomers,
      input: {
        amount: 40000,
        accountId: "AC-HDFC",
        method: "UPI",
        note: "Advance",
        paidAt: "01 Dec 2026",
      },
      createIds: () => ({ paymentId: "PY-1001", transactionId: "TX-PY-1001" }),
    });

    const bookingAfterFirst: Booking = { ...baseBooking, ...first.bookingUpdate };
    expect(maxEditablePaymentAmount(bookingAfterFirst, first.payments, "PY-1001")).toBe(100000);

    const edited = saveBookingPaymentLedger({
      booking: bookingAfterFirst,
      payments: first.payments,
      accounts: first.accounts,
      accountTransactions: first.accountTransactions,
      customers: first.customers,
      input: {
        paymentId: "PY-1001",
        amount: 100000,
        accountId: "AC-CASH",
        method: "Cash",
        note: "Full cash settlement",
        paidAt: "01 Dec 2026",
      },
    });

    expect(edited.isEdit).toBe(true);
    expect(edited.bookingUpdate).toEqual({ paid: 100000, status: "Confirmed" });
    expect(edited.payments).toHaveLength(1);
    expect(edited.accountTransactions.filter((t) => t.paymentId === "PY-1001")).toHaveLength(1);
    expect(edited.transaction).toMatchObject({
      id: "TX-PY-1001",
      accountId: "AC-CASH",
      amount: 100000,
      note: "SH-2410 · Aarav Mehta · Full cash settlement",
    });
    // Old account reverts to opening balance (10000), new account increases by 100000
    expect(edited.accounts.find((a) => a.id === "AC-HDFC")?.balance).toBe(10000);
    expect(edited.accounts.find((a) => a.id === "AC-CASH")?.balance).toBe(100000);
    expect(edited.customers[0]?.spent).toBe(200000);
  });

  it("syncs payment and booking totals when a linked account transaction is edited or deleted", () => {
    const payment: Payment = {
      id: "PY-1002",
      bookingId: "SH-2410",
      amount: 50000,
      method: "Bank transfer",
      paidAt: "01 Dec 2026",
      note: "Part payment",
      accountId: "AC-HDFC",
      transactionId: "TX-PY-1002",
    };
    const booking: Booking = { ...baseBooking, paid: 50000, status: "Partially paid" };
    const txn: AccountTransaction = {
      id: "TX-PY-1002",
      accountId: "AC-CASH",
      paymentId: "PY-1002",
      direction: "in",
      amount: 75000,
      note: "SH-2410 · Aarav Mehta · Updated",
      kind: "entry",
      createdAt: "01 Dec 2026",
    };

    const synced = syncPaymentFromAccountTransaction({
      transaction: txn,
      payments: [payment],
      bookings: [booking],
      customers: baseCustomers,
    });
    expect(synced.payments[0]).toMatchObject({ amount: 75000, accountId: "AC-CASH" });
    expect(synced.bookings[0]).toMatchObject({ paid: 75000, status: "Partially paid" });
    expect(synced.customers[0]?.spent).toBe(125000);

    const removed = removePaymentForDeletedTransaction({
      transaction: txn,
      payments: synced.payments,
      bookings: synced.bookings,
      customers: synced.customers,
    });
    expect(removed.payments).toHaveLength(0);
    expect(removed.bookings[0]).toMatchObject({ paid: 0, status: "Awaiting payment" });
    expect(removed.customers[0]?.spent).toBe(50000);
  });

  it("deletes a booking payment, reverses booking and account balances, and removes the linked transaction", () => {
    const first = saveBookingPaymentLedger({
      booking: baseBooking,
      payments: [],
      accounts: baseAccounts,
      accountTransactions: baseTransactions,
      customers: baseCustomers,
      input: {
        amount: 60000,
        accountId: "AC-HDFC",
        method: "UPI",
        note: "Advance",
        paidAt: "01 Dec 2026",
      },
      createIds: () => ({ paymentId: "PY-2001", transactionId: "TX-PY-2001" }),
    });

    const bookingAfterFirst: Booking = { ...baseBooking, ...first.bookingUpdate };
    const second = saveBookingPaymentLedger({
      booking: bookingAfterFirst,
      payments: first.payments,
      accounts: first.accounts,
      accountTransactions: first.accountTransactions,
      customers: first.customers,
      input: {
        amount: 40000,
        accountId: "AC-CASH",
        method: "Cash",
        note: "Final balance",
        paidAt: "01 Dec 2026",
      },
      createIds: () => ({ paymentId: "PY-2002", transactionId: "TX-PY-2002" }),
    });

    expect(second.bookingUpdate).toEqual({ paid: 100000, status: "Confirmed" });
    expect(second.accounts.find((a) => a.id === "AC-HDFC")?.balance).toBe(70000);
    expect(second.accounts.find((a) => a.id === "AC-CASH")?.balance).toBe(40000);

    const bookingAfterSecond: Booking = { ...bookingAfterFirst, ...second.bookingUpdate };
    const deleted = deleteBookingPaymentLedger({
      booking: bookingAfterSecond,
      paymentId: "PY-2002",
      payments: second.payments,
      accounts: second.accounts,
      accountTransactions: second.accountTransactions,
      customers: second.customers,
    });

    expect(deleted.deletedPayment?.id).toBe("PY-2002");
    expect(deleted.payments.map((p) => p.id)).toEqual(["PY-2001"]);
    expect(deleted.bookingUpdate).toEqual({ paid: 60000, status: "Partially paid" });
    expect(deleted.accountTransactions.some((t) => t.id === "TX-PY-2002" || t.paymentId === "PY-2002")).toBe(false);
    expect(deleted.accounts.find((a) => a.id === "AC-CASH")?.balance).toBe(0);
    expect(deleted.accounts.find((a) => a.id === "AC-HDFC")?.balance).toBe(70000);
    expect(deleted.customers[0]?.spent).toBe(160000);
  });
});
