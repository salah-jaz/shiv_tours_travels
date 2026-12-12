import type {
  Account,
  AccountTransaction,
  Booking,
  BookingStatus,
  Customer,
  GroupTrip,
  Income,
  Lead,
  LeadStatus,
  Payment,
  PaymentMethod,
  Quote,
  QuoteKind,
  QuoteStatus,
  TravelPackage,
  TravellerMember,
} from "@/lib/travel-data";
import {
  ensurePrimaryMember,
  findMatchingCustomer,
  mergeCustomerMembers,
} from "@/lib/customer-documents";
import {
  buildIncomeTransactionNote,
  deleteIncomeWithLedger,
  findIncomeLinkedTransaction,
  formatCurrency,
  syncAccountBalances,
  syncIncomeWithLedger,
  upsertAccountTransaction,
} from "@/lib/travel-finance";

export function deriveBookingStatus(amount: number, paid: number, closed = false): BookingStatus {
  if (closed) return "Closed";
  if (paid <= 0) return "Awaiting payment";
  if (paid < amount) return "Partially paid";
  return "Confirmed";
}

export function applyPaymentToBooking(
  booking: Booking,
  paymentAmount: number,
): Pick<Booking, "paid" | "status"> {
  const paid = Math.min(booking.amount, booking.paid + Math.max(0, paymentAmount));
  return {
    paid,
    status: deriveBookingStatus(booking.amount, paid, booking.status === "Closed"),
  };
}

export function nextLeadStatus(status: LeadStatus): LeadStatus {
  const order: LeadStatus[] = ["New", "Contacted", "Qualified", "Proposal sent", "Won"];
  if (status === "Lost" || status === "Won") return status;
  const index = order.indexOf(status);
  return order[Math.min(index + 1, order.length - 1)] ?? status;
}

export type PipelineCounts = {
  leadsOpen: number;
  quotesOpen: number;
  bookingsOpen: number;
  awaitingPayment: number;
  partiallyPaid: number;
  confirmed: number;
  closed: number;
  collected: number;
  outstanding: number;
  quoteMargin: number;
};

export function computePipelineCounts(
  leads: Lead[],
  quotes: Quote[],
  bookings: Booking[],
): PipelineCounts {
  const openQuoteStatuses: QuoteStatus[] = ["Draft", "Sent", "Interested"];
  const collected = bookings.reduce((total, booking) => total + booking.paid, 0);
  const outstanding = bookings.reduce(
    (total, booking) =>
      booking.status === "Closed" ? total : total + Math.max(booking.amount - booking.paid, 0),
    0,
  );
  const quoteMargin = quotes
    .filter((quote) => quote.status !== "Declined")
    .reduce((total, quote) => total + (quote.sellingPrice - quote.costTotal), 0);

  return {
    leadsOpen: leads.filter((lead) => lead.status !== "Won" && lead.status !== "Lost").length,
    quotesOpen: quotes.filter((quote) => openQuoteStatuses.includes(quote.status)).length,
    bookingsOpen: bookings.filter((booking) => booking.status !== "Closed").length,
    awaitingPayment: bookings.filter((booking) => booking.status === "Awaiting payment").length,
    partiallyPaid: bookings.filter((booking) => booking.status === "Partially paid").length,
    confirmed: bookings.filter((booking) => booking.status === "Confirmed").length,
    closed: bookings.filter((booking) => booking.status === "Closed").length,
    collected,
    outstanding,
    quoteMargin,
  };
}

function customerDobOrUndefined(value?: string): string | undefined {
  return value && value.trim() ? value : undefined;
}

export type CustomerVaultUpdates = {
  dob?: string | undefined;
  nationality?: string | undefined;
  city?: string | undefined;
  address?: string | undefined;
  emergencyContact?: string | undefined;
  members?: TravellerMember[] | undefined;
};

export function upsertCustomerFromLead(
  customers: Customer[],
  lead: Lead,
  booking: Booking,
  vaultUpdates?: CustomerVaultUpdates,
): { customers: Customer[]; customerId: string; members: TravellerMember[] } {
  const existing = findMatchingCustomer(customers, {
    customerId: lead.customerId,
    phone: lead.phone,
    email: lead.email,
    name: lead.name,
  });

  if (existing) {
    const mergedMembers = mergeCustomerMembers(
      existing.members,
      vaultUpdates?.members,
    );
    const finalMembers =
      mergedMembers.length > 0
        ? mergedMembers
        : ensurePrimaryMember({
            ...existing,
            email: lead.email || existing.email,
            phone: lead.phone || existing.phone,
          });

    const nextDob = vaultUpdates?.dob || customerDobOrUndefined(existing.dob);
    const nextNationality = vaultUpdates?.nationality || customerDobOrUndefined(existing.nationality);
    const nextCity = vaultUpdates?.city || customerDobOrUndefined(existing.city);
    const nextAddress = vaultUpdates?.address || customerDobOrUndefined(existing.address);
    const nextEmergency =
      vaultUpdates?.emergencyContact || customerDobOrUndefined(existing.emergencyContact);

    return {
      customerId: existing.id,
      members: finalMembers,
      customers: customers.map((customer) =>
        customer.id === existing.id
          ? {
              ...customer,
              trips: customer.trips + 1,
              spent: customer.spent + booking.amount,
              nextTrip: `${booking.destination} · ${booking.travelDate.split(" ").slice(0, 2).join(" ")}`,
              email: lead.email || customer.email,
              phone: lead.phone || customer.phone,
              ...(nextDob ? { dob: nextDob } : {}),
              ...(nextNationality ? { nationality: nextNationality } : {}),
              ...(nextCity ? { city: nextCity } : {}),
              ...(nextAddress ? { address: nextAddress } : {}),
              ...(nextEmergency ? { emergencyContact: nextEmergency } : {}),
              leadId: lead.id,
              members: finalMembers,
            }
          : customer,
      ),
    };
  }

  const customerId = nextScopedId(
    "CU",
    customers.map((item) => item.id),
    3,
  );
  const initialMembers =
    vaultUpdates?.members && vaultUpdates.members.length > 0
      ? mergeCustomerMembers([], vaultUpdates.members)
      : ensurePrimaryMember({
          name: lead.name,
          phone: lead.phone,
          email: lead.email,
          dob: vaultUpdates?.dob,
          nationality: vaultUpdates?.nationality,
        });

  const created: Customer = {
    id: customerId,
    name: lead.name,
    initials: lead.name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join(""),
    email: lead.email,
    phone: lead.phone,
    ...(vaultUpdates?.dob ? { dob: vaultUpdates.dob } : {}),
    ...(vaultUpdates?.nationality ? { nationality: vaultUpdates.nationality } : {}),
    ...(vaultUpdates?.city ? { city: vaultUpdates.city } : {}),
    ...(vaultUpdates?.address ? { address: vaultUpdates.address } : {}),
    ...(vaultUpdates?.emergencyContact ? { emergencyContact: vaultUpdates.emergencyContact } : {}),
    trips: 1,
    spent: booking.amount,
    nextTrip: `${booking.destination} · ${booking.travelDate.split(" ").slice(0, 2).join(" ")}`,
    leadId: lead.id,
    members: initialMembers,
  };

  return { customers: [created, ...customers], customerId, members: initialMembers };
}

export function paymentsForBooking(payments: Payment[], bookingId: string) {
  return payments.filter((payment) => payment.bookingId === bookingId);
}

export function totalCollected(payments: Payment[]) {
  return payments.reduce((total, payment) => total + payment.amount, 0);
}

export function nextScopedId(
  prefix: string,
  existingIds: Iterable<string>,
  digits = 4,
): string {
  const taken = new Set(existingIds);
  const mod = 10 ** digits;
  const numeric = Number(String(Date.now()).slice(-digits)) || 1;
  for (let attempt = 0; attempt < 1000; attempt += 1) {
    const candidate = `${prefix}-${String((numeric + attempt) % mod).padStart(digits, "0")}`;
    if (!taken.has(candidate)) {
      return candidate;
    }
  }
  return `${prefix}-${Date.now().toString(36).toUpperCase()}`;
}

export function buildBookingPaymentTransactionNote(
  booking: Pick<Booking, "id" | "customer">,
  note: string,
): string {
  const cleanNote = note.trim();
  return cleanNote
    ? `${booking.id} · ${booking.customer} · ${cleanNote}`
    : `${booking.id} · ${booking.customer}`;
}

export function findPaymentLinkedTransaction(
  transactions: AccountTransaction[],
  payment: Pick<Payment, "id" | "transactionId">,
): AccountTransaction | undefined {
  return transactions.find(
    (transaction) =>
      (payment.transactionId && transaction.id === payment.transactionId) ||
      transaction.paymentId === payment.id ||
      transaction.id === `TX-${payment.id}`,
  );
}

export function maxEditablePaymentAmount(booking: Booking, payments: Payment[], paymentId?: string): number {
  const bookingPayments = paymentsForBooking(payments, booking.id);
  const existing = paymentId ? bookingPayments.find((payment) => payment.id === paymentId) : undefined;
  if (!existing) {
    return Math.max(booking.amount - booking.paid, 0);
  }
  const recordedPaid = bookingPayments.reduce((sum, item) => sum + item.amount, 0);
  const unrecordedOffset = Math.max(0, booking.paid - recordedPaid);
  const otherPaid = Math.max(0, recordedPaid - existing.amount) + unrecordedOffset;
  return Math.max(booking.amount - otherPaid, 0);
}

export function saveBookingPaymentLedger(params: {
  booking: Booking;
  payments: Payment[];
  accounts: Account[];
  accountTransactions: AccountTransaction[];
  customers: Customer[];
  input: {
    paymentId?: string | undefined;
    amount: number;
    accountId: string;
    method: PaymentMethod;
    note: string;
    paidAt: string;
    incomeId?: string | undefined;
    category?: string | undefined;
    transactionId?: string | undefined;
    transactionNote?: string | undefined;
    updatePaidAtOnEdit?: boolean | undefined;
  };
  createIds?: () => { paymentId: string; transactionId: string };
}): {
  payment: Payment;
  transaction: AccountTransaction;
  payments: Payment[];
  bookingUpdate: Pick<Booking, "paid" | "status">;
  accounts: Account[];
  accountTransactions: AccountTransaction[];
  customers: Customer[];
  isEdit: boolean;
} {
  const { booking, payments, accounts, accountTransactions, customers, input } = params;
  const bookingPayments = paymentsForBooking(payments, booking.id);
  const existingPayment = input.paymentId
    ? bookingPayments.find((payment) => payment.id === input.paymentId)
    : undefined;
  const isEdit = Boolean(existingPayment);

  const recordedPaid = bookingPayments.reduce((sum, item) => sum + item.amount, 0);
  const unrecordedOffset = existingPayment ? Math.max(0, booking.paid - recordedPaid) : 0;
  const otherPaid = existingPayment
    ? Math.max(0, recordedPaid - existingPayment.amount) + unrecordedOffset
    : booking.paid;

  const remainingCapacity = Math.max(booking.amount - otherPaid, 0);
  const rawAmount = Math.max(0, input.amount);
  const applied = remainingCapacity > 0 ? Math.min(rawAmount, remainingCapacity) : 0;

  const existingTxn = existingPayment
    ? findPaymentLinkedTransaction(accountTransactions, existingPayment)
    : input.transactionId
      ? accountTransactions.find((transaction) => transaction.id === input.transactionId)
      : undefined;

  const ids = params.createIds?.() ?? {
    paymentId: nextScopedId(
      "PY",
      payments.map((item) => item.id),
    ),
    transactionId: nextScopedId(
      "TX",
      accountTransactions.map((item) => item.id),
      5,
    ),
  };

  const paymentId = existingPayment?.id ?? ids.paymentId;
  const transactionId =
    existingTxn?.id ?? existingPayment?.transactionId ?? input.transactionId ?? `TX-${paymentId}`;
  const cleanNote = input.note.trim() || "Client installment";
  const paidAt = input.updatePaidAtOnEdit
    ? input.paidAt
    : existingPayment?.paidAt || input.paidAt;
  const linkedIncomeId = input.incomeId ?? existingPayment?.incomeId ?? existingTxn?.incomeId;
  const linkedCategory = input.category ?? existingTxn?.category;
  const transactionNote =
    input.transactionNote?.trim() || buildBookingPaymentTransactionNote(booking, cleanNote);
  const transactionCreatedAt = input.updatePaidAtOnEdit
    ? input.paidAt
    : existingTxn?.createdAt ?? paidAt;

  const nextPayment: Payment = {
    id: paymentId,
    bookingId: booking.id,
    amount: applied,
    method: input.method,
    paidAt,
    note: cleanNote,
    accountId: input.accountId,
    transactionId,
    ...(linkedIncomeId ? { incomeId: linkedIncomeId } : {}),
  };

  const nextTransaction: AccountTransaction = {
    id: transactionId,
    accountId: input.accountId,
    direction: "in",
    amount: applied,
    note: transactionNote,
    kind: "entry",
    createdAt: transactionCreatedAt,
    paymentId,
    ...(linkedIncomeId ? { incomeId: linkedIncomeId } : {}),
    ...(linkedCategory ? { category: linkedCategory } : {}),
  };

  const nextPayments = existingPayment
    ? payments.map((item) => (item.id === paymentId ? nextPayment : item))
    : [nextPayment, ...payments];

  const nextPaid = Math.min(booking.amount, otherPaid + applied);
  const nextStatus = deriveBookingStatus(booking.amount, nextPaid, booking.status === "Closed");

  const nextTransactions = upsertAccountTransaction(accountTransactions, nextTransaction);
  const nextAccounts = syncAccountBalances(accounts, nextTransactions);

  const delta = applied - (existingPayment?.amount ?? 0);
  const nextCustomers =
    booking.customerId && delta !== 0
      ? customers.map((customer) =>
          customer.id === booking.customerId
            ? { ...customer, spent: Math.max(0, customer.spent + delta) }
            : customer,
        )
      : customers;

  return {
    payment: nextPayment,
    transaction: nextTransaction,
    payments: nextPayments,
    bookingUpdate: { paid: nextPaid, status: nextStatus },
    accounts: nextAccounts,
    accountTransactions: nextTransactions,
    customers: nextCustomers,
    isEdit,
  };
}

export function deleteBookingPaymentLedger(params: {
  booking: Booking;
  paymentId: string;
  payments: Payment[];
  accounts: Account[];
  accountTransactions: AccountTransaction[];
  customers: Customer[];
}): {
  deletedPayment: Payment | null;
  payments: Payment[];
  bookingUpdate: Pick<Booking, "paid" | "status">;
  accounts: Account[];
  accountTransactions: AccountTransaction[];
  customers: Customer[];
} {
  const { booking, paymentId, payments, accounts, accountTransactions, customers } = params;
  const bookingPayments = paymentsForBooking(payments, booking.id);
  const targetPayment = bookingPayments.find((payment) => payment.id === paymentId);

  if (!targetPayment) {
    return {
      deletedPayment: null,
      payments,
      bookingUpdate: { paid: booking.paid, status: booking.status },
      accounts,
      accountTransactions,
      customers,
    };
  }

  const nextPayments = payments.filter((payment) => payment.id !== targetPayment.id);
  const recordedPaid = bookingPayments.reduce((sum, item) => sum + item.amount, 0);
  const unrecordedOffset = Math.max(0, booking.paid - recordedPaid);
  const nextPaid = Math.min(
    booking.amount,
    Math.max(0, recordedPaid - targetPayment.amount) + unrecordedOffset,
  );
  const nextStatus = deriveBookingStatus(
    booking.amount,
    nextPaid,
    booking.status === "Closed",
  );

  const nextTransactions = accountTransactions.filter(
    (transaction) =>
      !(
        (targetPayment.transactionId && transaction.id === targetPayment.transactionId) ||
        transaction.paymentId === targetPayment.id ||
        transaction.id === `TX-${targetPayment.id}`
      ),
  );
  const nextAccounts = syncAccountBalances(accounts, nextTransactions);

  const nextCustomers =
    booking.customerId && targetPayment.amount !== 0
      ? customers.map((customer) =>
          customer.id === booking.customerId
            ? { ...customer, spent: Math.max(0, customer.spent - targetPayment.amount) }
            : customer,
        )
      : customers;

  return {
    deletedPayment: targetPayment,
    payments: nextPayments,
    bookingUpdate: { paid: nextPaid, status: nextStatus },
    accounts: nextAccounts,
    accountTransactions: nextTransactions,
    customers: nextCustomers,
  };
}

export function deleteBookingsAndReverseLedgers(params: {
  bookingIds: Set<string>;
  bookings: Booking[];
  payments: Payment[];
  accounts: Account[];
  accountTransactions: AccountTransaction[];
  customers: Customer[];
}): {
  deletedBookings: Booking[];
  bookings: Booking[];
  payments: Payment[];
  accounts: Account[];
  accountTransactions: AccountTransaction[];
  customers: Customer[];
} {
  const { bookingIds, bookings } = params;
  if (bookingIds.size === 0) {
    return {
      deletedBookings: [],
      bookings,
      payments: params.payments,
      accounts: params.accounts,
      accountTransactions: params.accountTransactions,
      customers: params.customers,
    };
  }

  const deletedBookings = bookings.filter((booking) => bookingIds.has(booking.id));
  if (deletedBookings.length === 0) {
    return {
      deletedBookings: [],
      bookings,
      payments: params.payments,
      accounts: params.accounts,
      accountTransactions: params.accountTransactions,
      customers: params.customers,
    };
  }

  let nextPayments = params.payments;
  let nextAccounts = params.accounts;
  let nextTransactions = params.accountTransactions;
  let nextCustomers = params.customers;

  for (const targetBooking of deletedBookings) {
    const bookingPayments = paymentsForBooking(nextPayments, targetBooking.id);
    let workingBooking = targetBooking;
    let reversedPaymentsTotal = 0;

    for (const payment of bookingPayments) {
      const res = deleteBookingPaymentLedger({
        booking: workingBooking,
        paymentId: payment.id,
        payments: nextPayments,
        accounts: nextAccounts,
        accountTransactions: nextTransactions,
        customers: nextCustomers,
      });
      nextPayments = res.payments;
      nextAccounts = res.accounts;
      nextTransactions = res.accountTransactions;
      nextCustomers = res.customers;
      workingBooking = { ...workingBooking, ...res.bookingUpdate };
      if (res.deletedPayment) {
        reversedPaymentsTotal += res.deletedPayment.amount;
      }
    }

    if (targetBooking.customerId) {
      const remainingUnpaidSpend = Math.max(0, targetBooking.amount - reversedPaymentsTotal);
      nextCustomers = nextCustomers.map((customer) =>
        customer.id === targetBooking.customerId
          ? {
              ...customer,
              trips: Math.max(0, customer.trips - 1),
              spent: Math.max(0, customer.spent - remainingUnpaidSpend),
            }
          : customer,
      );
    }
  }

  return {
    deletedBookings,
    bookings: bookings.filter((booking) => !bookingIds.has(booking.id)),
    payments: nextPayments,
    accounts: nextAccounts,
    accountTransactions: nextTransactions,
    customers: nextCustomers,
  };
}

export function syncPaymentFromAccountTransaction(params: {
  transaction: AccountTransaction;
  payments: Payment[];
  bookings: Booking[];
  customers: Customer[];
}): {
  payments: Payment[];
  bookings: Booking[];
  customers: Customer[];
} {
  const { transaction, payments, bookings, customers } = params;
  if (!transaction.paymentId) {
    return { payments, bookings, customers };
  }

  const targetPayment = payments.find((item) => item.id === transaction.paymentId);
  if (!targetPayment) {
    return { payments, bookings, customers };
  }

  const targetBooking = bookings.find((item) => item.id === targetPayment.bookingId);
  if (!targetBooking) {
    return { payments, bookings, customers };
  }

  const bookingPayments = paymentsForBooking(payments, targetBooking.id);
  const recordedPaid = bookingPayments.reduce((sum, item) => sum + item.amount, 0);
  const unrecordedOffset = Math.max(0, targetBooking.paid - recordedPaid);
  const otherPaid = Math.max(0, recordedPaid - targetPayment.amount) + unrecordedOffset;
  const maxAllowed = Math.max(targetBooking.amount - otherPaid, 0);
  const nextAmount =
    transaction.direction === "in"
      ? Math.min(Math.max(0, transaction.amount), maxAllowed)
      : 0;

  const nextPayments = payments.map((item) =>
    item.id === targetPayment.id
      ? {
          ...item,
          amount: nextAmount,
          accountId: transaction.accountId,
          transactionId: transaction.id,
        }
      : item,
  );

  const nextPaid = Math.min(targetBooking.amount, otherPaid + nextAmount);
  const nextBookings = bookings.map((booking) =>
    booking.id === targetBooking.id
      ? {
          ...booking,
          paid: nextPaid,
          status: deriveBookingStatus(
            booking.amount,
            nextPaid,
            booking.status === "Closed",
          ),
        }
      : booking,
  );

  const delta = nextAmount - targetPayment.amount;
  const nextCustomers =
    targetBooking.customerId && delta !== 0
      ? customers.map((customer) =>
          customer.id === targetBooking.customerId
            ? { ...customer, spent: Math.max(0, customer.spent + delta) }
            : customer,
        )
      : customers;

  return {
    payments: nextPayments,
    bookings: nextBookings,
    customers: nextCustomers,
  };
}

export function removePaymentForDeletedTransaction(params: {
  transaction: AccountTransaction | undefined;
  payments: Payment[];
  bookings: Booking[];
  customers: Customer[];
}): {
  payments: Payment[];
  bookings: Booking[];
  customers: Customer[];
} {
  const { transaction, payments, bookings, customers } = params;
  if (!transaction?.paymentId) {
    return { payments, bookings, customers };
  }

  const targetPayment = payments.find((item) => item.id === transaction.paymentId);
  if (!targetPayment) {
    return { payments, bookings, customers };
  }

  const nextPayments = payments.filter((item) => item.id !== targetPayment.id);
  const targetBooking = bookings.find((item) => item.id === targetPayment.bookingId);
  if (!targetBooking) {
    return { payments: nextPayments, bookings, customers };
  }

  const bookingPayments = paymentsForBooking(nextPayments, targetBooking.id);
  const recordedPaid = bookingPayments.reduce((sum, item) => sum + item.amount, 0);
  const prevRecordedPaid = recordedPaid + targetPayment.amount;
  const unrecordedOffset = Math.max(0, targetBooking.paid - prevRecordedPaid);
  const nextPaid = Math.min(targetBooking.amount, recordedPaid + unrecordedOffset);

  const nextBookings = bookings.map((booking) =>
    booking.id === targetBooking.id
      ? {
          ...booking,
          paid: nextPaid,
          status: deriveBookingStatus(
            booking.amount,
            nextPaid,
            booking.status === "Closed",
          ),
        }
      : booking,
  );

  const nextCustomers =
    targetBooking.customerId && targetPayment.amount !== 0
      ? customers.map((customer) =>
          customer.id === targetBooking.customerId
            ? { ...customer, spent: Math.max(0, customer.spent - targetPayment.amount) }
            : customer,
        )
      : customers;

  return {
    payments: nextPayments,
    bookings: nextBookings,
    customers: nextCustomers,
  };
}

export type QuoteTypeMeta = {
  kind: QuoteKind;
  label: string;
  referenceId?: string;
};

/**
 * Classifies a quote as Group Trip, Package, or Custom Trip for clear UI badges
 * across Quotes table, Customer Workflow cards, and Won modal.
 */
export function getQuoteTypeMeta(
  quote: Pick<
    Quote,
    "quoteKind" | "groupTripId" | "packageId" | "tripTitle" | "notes" | "expenseBreakdown" | "vendorId"
  >,
  packages: Pick<TravelPackage, "id" | "title">[] = [],
  groupTrips: Pick<GroupTrip, "id" | "title">[] = [],
): QuoteTypeMeta {
  const normalizedTitle = (quote.tripTitle ?? "").trim().toLowerCase();
  const matchedGroup = quote.groupTripId
    ? groupTrips.find((trip) => trip.id === quote.groupTripId)
    : normalizedTitle
      ? groupTrips.find((trip) => trip.title.trim().toLowerCase() === normalizedTitle)
      : undefined;

  if (
    quote.quoteKind === "group" ||
    Boolean(quote.groupTripId) ||
    Boolean(matchedGroup) ||
    /group batch/i.test(quote.notes ?? "")
  ) {
    const ref = quote.groupTripId || matchedGroup?.id;
    return {
      kind: "group",
      label: "Group Trip",
      ...(ref ? { referenceId: ref } : {}),
    };
  }

  const matchedPkg = quote.packageId
    ? packages.find((pkg) => pkg.id === quote.packageId)
    : normalizedTitle
      ? packages.find((pkg) => pkg.title.trim().toLowerCase() === normalizedTitle)
      : undefined;

  if (
    quote.quoteKind === "package" ||
    Boolean(quote.packageId) ||
    Boolean(matchedPkg) ||
    /quoted from package/i.test(quote.notes ?? "")
  ) {
    const ref = quote.packageId || matchedPkg?.id;
    return {
      kind: "package",
      label: "Package",
      ...(ref ? { referenceId: ref } : {}),
    };
  }

  return {
    kind: "custom",
    label: "Custom Trip",
  };
}

export function findPaymentForIncome(
  income: Pick<Income, "id" | "paymentId" | "transactionId">,
  payments: Payment[],
  accountTransactions: AccountTransaction[] = [],
): Payment | undefined {
  const txnPaymentIds = new Set(
    accountTransactions
      .filter(
        (txn) =>
          Boolean(txn.paymentId) &&
          (txn.incomeId === income.id ||
            (income.transactionId && txn.id === income.transactionId) ||
            txn.id === `TX-${income.id}`),
      )
      .map((txn) => txn.paymentId!),
  );

  return payments.find(
    (payment) =>
      payment.incomeId === income.id ||
      (income.paymentId && payment.id === income.paymentId) ||
      txnPaymentIds.has(payment.id) ||
      (income.transactionId && payment.transactionId === income.transactionId) ||
      payment.transactionId === `TX-${income.id}`,
  );
}

export function findIncomeForPayment(
  payment: Pick<Payment, "id" | "incomeId" | "transactionId">,
  incomes: Income[],
  accountTransactions: AccountTransaction[] = [],
): Income | undefined {
  const txnIncomeIds = new Set(
    accountTransactions
      .filter(
        (txn) =>
          Boolean(txn.incomeId) &&
          (txn.paymentId === payment.id ||
            (payment.transactionId && txn.id === payment.transactionId) ||
            txn.id === `TX-${payment.id}`),
      )
      .map((txn) => txn.incomeId!),
  );

  return incomes.find(
    (income) =>
      (payment.incomeId && income.id === payment.incomeId) ||
      income.paymentId === payment.id ||
      txnIncomeIds.has(income.id) ||
      (payment.transactionId && income.transactionId === payment.transactionId) ||
      (payment.transactionId && payment.transactionId === `TX-${income.id}`),
  );
}

/**
 * Synchronizes an Income record with both the cash/bank account ledger and,
 * when linked to a Booking and Received, the booking's Payment list, paid total,
 * balance due, status, and customer spent.
 */
export function syncIncomeAndBookingLedger(params: {
  income: Income;
  previousIncome?: Income | null | undefined;
  incomes: Income[];
  bookings: Booking[];
  payments: Payment[];
  accounts: Account[];
  accountTransactions: AccountTransaction[];
  customers: Customer[];
  createIds?: () => { paymentId?: string; transactionId?: string };
}): {
  income: Income;
  incomes: Income[];
  bookings: Booking[];
  payments: Payment[];
  accounts: Account[];
  accountTransactions: AccountTransaction[];
  customers: Customer[];
  affectedBookingIds: string[];
  error?: string;
} {
  const { income, incomes, bookings, payments, accounts, accountTransactions, customers } = params;
  const previousIncome =
    params.previousIncome ?? incomes.find((item) => item.id === income.id) ?? null;

  const oldLinkedPayment =
    findPaymentForIncome(income, payments, accountTransactions) ??
    (previousIncome ? findPaymentForIncome(previousIncome, payments, accountTransactions) : undefined);

  const targetBooking = income.bookingId
    ? bookings.find((booking) => booking.id === income.bookingId)
    : undefined;
  const validAccount =
    income.accountId && accounts.some((account) => account.id === income.accountId)
      ? income.accountId
      : undefined;
  const shouldRecordBookingPayment = Boolean(
    targetBooking && income.status === "Received" && validAccount && income.amount > 0,
  );

  const reusablePaymentId =
    oldLinkedPayment && targetBooking && oldLinkedPayment.bookingId === targetBooking.id
      ? oldLinkedPayment.id
      : undefined;

  if (targetBooking && income.status === "Received") {
    const maxAllowed = maxEditablePaymentAmount(targetBooking, payments, reusablePaymentId);
    if (maxAllowed <= 0) {
      return {
        income,
        incomes,
        bookings,
        payments,
        accounts,
        accountTransactions,
        customers,
        affectedBookingIds: [],
        error: `Booking ${targetBooking.id} is already fully paid`,
      };
    }
    if (income.amount > maxAllowed) {
      return {
        income,
        incomes,
        bookings,
        payments,
        accounts,
        accountTransactions,
        customers,
        affectedBookingIds: [],
        error: `Amount exceeds ${targetBooking.id} balance due (${formatCurrency(maxAllowed)})`,
      };
    }
  }

  let workingBookings = bookings;
  let workingPayments = payments;
  let workingAccounts = accounts;
  let workingTransactions = accountTransactions;
  let workingCustomers = customers;
  const affectedBookingIds: string[] = [];

  if (oldLinkedPayment && (!shouldRecordBookingPayment || oldLinkedPayment.bookingId !== targetBooking?.id)) {
    const oldBooking = workingBookings.find(
      (booking) => booking.id === oldLinkedPayment.bookingId,
    );
    if (oldBooking) {
      const reversed = deleteBookingPaymentLedger({
        booking: oldBooking,
        paymentId: oldLinkedPayment.id,
        payments: workingPayments,
        accounts: workingAccounts,
        accountTransactions: workingTransactions,
        customers: workingCustomers,
      });
      workingPayments = reversed.payments;
      workingAccounts = reversed.accounts;
      workingTransactions = reversed.accountTransactions;
      workingCustomers = reversed.customers;
      workingBookings = workingBookings.map((booking) =>
        booking.id === oldBooking.id ? { ...booking, ...reversed.bookingUpdate } : booking,
      );
      affectedBookingIds.push(oldBooking.id);
    } else {
      workingPayments = workingPayments.filter((payment) => payment.id !== oldLinkedPayment.id);
    }
  }

  if (shouldRecordBookingPayment && targetBooking && validAccount) {
    const bookingForPayment =
      workingBookings.find((booking) => booking.id === targetBooking.id) ?? targetBooking;
    const existingIncomeTxn = findIncomeLinkedTransaction(workingTransactions, income);
    const cleanTitle = income.title.trim() || income.category;
    const cleanNotes = income.notes?.trim() ?? "";
    const paymentNote =
      cleanNotes && cleanNotes !== cleanTitle ? `${cleanTitle} · ${cleanNotes}` : cleanTitle;
    const fallbackTxnId = existingIncomeTxn?.id ?? income.transactionId ?? `TX-${income.id}`;

    const ledger = saveBookingPaymentLedger({
      booking: bookingForPayment,
      payments: workingPayments,
      accounts: workingAccounts,
      accountTransactions: workingTransactions,
      customers: workingCustomers,
      input: {
        ...(reusablePaymentId ? { paymentId: reusablePaymentId } : {}),
        amount: income.amount,
        accountId: validAccount,
        method: income.paymentMethod,
        note: paymentNote,
        paidAt: income.date || income.createdAt,
        incomeId: income.id,
        category: income.category,
        transactionId: params.createIds?.().transactionId ?? fallbackTxnId,
        transactionNote: buildIncomeTransactionNote(income),
        updatePaidAtOnEdit: true,
      },
      createIds: () => ({
        paymentId:
          params.createIds?.().paymentId ??
          nextScopedId(
            "PY",
            workingPayments.map((item) => item.id),
          ),
        transactionId: params.createIds?.().transactionId ?? fallbackTxnId,
      }),
    });

    workingPayments = ledger.payments;
    workingAccounts = ledger.accounts;
    workingTransactions = ledger.accountTransactions;
    workingCustomers = ledger.customers;
    workingBookings = workingBookings.map((booking) =>
      booking.id === bookingForPayment.id ? { ...booking, ...ledger.bookingUpdate } : booking,
    );
    if (!affectedBookingIds.includes(bookingForPayment.id)) {
      affectedBookingIds.push(bookingForPayment.id);
    }

    const nextIncome: Income = {
      ...income,
      accountId: validAccount,
      transactionId: ledger.transaction.id,
      paymentId: ledger.payment.id,
    };
    const exists = incomes.some((item) => item.id === nextIncome.id);
    const nextIncomes = exists
      ? incomes.map((item) => (item.id === nextIncome.id ? nextIncome : item))
      : [nextIncome, ...incomes];

    return {
      income: nextIncome,
      incomes: nextIncomes,
      bookings: workingBookings,
      payments: workingPayments,
      accounts: workingAccounts,
      accountTransactions: workingTransactions,
      customers: workingCustomers,
      affectedBookingIds,
    };
  }

  const { paymentId: _removedPaymentId, ...incomeWithoutPayment } = income;
  const ledgerSynced = syncIncomeWithLedger({
    income: incomeWithoutPayment,
    incomes,
    accounts: workingAccounts,
    accountTransactions: workingTransactions,
  });

  return {
    income: ledgerSynced.income,
    incomes: ledgerSynced.incomes,
    bookings: workingBookings,
    payments: workingPayments,
    accounts: ledgerSynced.accounts,
    accountTransactions: ledgerSynced.accountTransactions,
    customers: workingCustomers,
    affectedBookingIds,
  };
}

/**
 * Deletes an Income record and reverses any linked Booking Payment, Booking paid/status,
 * customer spent, AccountTransaction, and account balance.
 */
export function deleteIncomeAndBookingLedger(params: {
  incomeId: string;
  incomes: Income[];
  bookings: Booking[];
  payments: Payment[];
  accounts: Account[];
  accountTransactions: AccountTransaction[];
  customers: Customer[];
}): {
  incomes: Income[];
  bookings: Booking[];
  payments: Payment[];
  accounts: Account[];
  accountTransactions: AccountTransaction[];
  customers: Customer[];
  affectedBookingIds: string[];
} {
  const { incomeId, incomes, bookings, payments, accounts, accountTransactions, customers } = params;
  const targetIncome = incomes.find((item) => item.id === incomeId);
  const linkedPayment = findPaymentForIncome(
    targetIncome ?? { id: incomeId },
    payments,
    accountTransactions,
  );

  let workingBookings = bookings;
  let workingPayments = payments;
  let workingAccounts = accounts;
  let workingTransactions = accountTransactions;
  let workingCustomers = customers;
  const affectedBookingIds: string[] = [];

  if (linkedPayment) {
    const linkedBooking = workingBookings.find(
      (booking) => booking.id === linkedPayment.bookingId,
    );
    if (linkedBooking) {
      const reversed = deleteBookingPaymentLedger({
        booking: linkedBooking,
        paymentId: linkedPayment.id,
        payments: workingPayments,
        accounts: workingAccounts,
        accountTransactions: workingTransactions,
        customers: workingCustomers,
      });
      workingPayments = reversed.payments;
      workingAccounts = reversed.accounts;
      workingTransactions = reversed.accountTransactions;
      workingCustomers = reversed.customers;
      workingBookings = workingBookings.map((booking) =>
        booking.id === linkedBooking.id ? { ...booking, ...reversed.bookingUpdate } : booking,
      );
      affectedBookingIds.push(linkedBooking.id);
    } else {
      workingPayments = workingPayments.filter((payment) => payment.id !== linkedPayment.id);
    }
  }

  const deletedIncome = deleteIncomeWithLedger({
    incomeId,
    incomes,
    accounts: workingAccounts,
    accountTransactions: workingTransactions,
  });

  return {
    incomes: deletedIncome.incomes,
    bookings: workingBookings,
    payments: workingPayments,
    accounts: deletedIncome.accounts,
    accountTransactions: deletedIncome.accountTransactions,
    customers: workingCustomers,
    affectedBookingIds,
  };
}
