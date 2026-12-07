import { normalizePhoneDigits } from "@/lib/customer-documents";
import { parseDeskDate } from "@/lib/lead-utils";
import type {
  Booking,
  Customer,
  Lead,
  Payment,
  Quote,
} from "@/lib/travel-data";

export type JourneyStep = "lead" | "vendor" | "quote" | "client" | "booking";

export type JourneyAnchor =
  | { kind: "lead"; id: string }
  | { kind: "quote"; id: string }
  | { kind: "customer"; id: string }
  | { kind: "booking"; id: string };

export type TripBatchStatus =
  | "Active Enquiry"
  | "Quotes Sent"
  | "Booked"
  | "Trip Completed"
  | "Lost";

export type TripBatch = {
  id: string;
  batchNumber: number;
  title: string;
  destination: string;
  travelDate: string;
  status: TripBatchStatus;
  lead: Lead | null;
  quotes: Quote[];
  acceptedQuote: Quote | null;
  bookings: Booking[];
  payments: Payment[];
  totalQuotedValue: number;
  totalBookedValue: number;
  totalPaid: number;
  totalBalance: number;
  isEnded: boolean;
};

export type CustomerJourneyData = {
  anchor: JourneyAnchor;
  customerName: string;
  phone: string;
  email: string;
  city: string;
  customer: Customer | null;
  leads: Lead[];
  quotes: Quote[];
  bookings: Booking[];
  payments: Payment[];
  batches: TripBatch[];
  totalQuotedValue: number;
  totalBookedValue: number;
  totalPaid: number;
  totalBalance: number;
};

type JourneySeedBag = {
  customerIds: Set<string>;
  leadIds: Set<string>;
  quoteIds: Set<string>;
  bookingIds: Set<string>;
  phones: Set<string>;
  emails: Set<string>;
  names: Set<string>;
};

function addPhone(bag: JourneySeedBag, phone?: string) {
  const digits = normalizePhoneDigits(phone);
  if (digits.length >= 7) {
    bag.phones.add(digits);
  }
}

function addEmail(bag: JourneySeedBag, email?: string) {
  const clean = (email ?? "").trim().toLowerCase();
  if (clean.length > 0) {
    bag.emails.add(clean);
  }
}

function addName(bag: JourneySeedBag, name?: string) {
  const clean = (name ?? "").trim().toLowerCase();
  if (clean.length > 0) {
    bag.names.add(clean);
  }
}

function matchesPhone(bag: JourneySeedBag, phone?: string): boolean {
  const digits = normalizePhoneDigits(phone);
  return digits.length >= 7 && bag.phones.has(digits);
}

function matchesEmail(bag: JourneySeedBag, email?: string): boolean {
  const clean = (email ?? "").trim().toLowerCase();
  return clean.length > 0 && bag.emails.has(clean);
}

function matchesName(bag: JourneySeedBag, name?: string): boolean {
  const clean = (name ?? "").trim().toLowerCase();
  return clean.length > 0 && bag.names.has(clean);
}

function seedFromCustomer(bag: JourneySeedBag, customer: Customer) {
  bag.customerIds.add(customer.id);
  if (customer.leadId) bag.leadIds.add(customer.leadId);
  addPhone(bag, customer.phone);
  addEmail(bag, customer.email);
  addName(bag, customer.name);
}

function seedFromLead(bag: JourneySeedBag, lead: Lead) {
  bag.leadIds.add(lead.id);
  if (lead.customerId) bag.customerIds.add(lead.customerId);
  if (lead.quoteId) bag.quoteIds.add(lead.quoteId);
  if (lead.bookingId) bag.bookingIds.add(lead.bookingId);
  addPhone(bag, lead.phone);
  addPhone(bag, lead.whatsapp);
  addEmail(bag, lead.email);
  addName(bag, lead.name);
}

function seedFromQuote(bag: JourneySeedBag, quote: Quote) {
  bag.quoteIds.add(quote.id);
  if (quote.leadId) bag.leadIds.add(quote.leadId);
  addPhone(bag, quote.phone);
  addEmail(bag, quote.email);
  addName(bag, quote.customerName);
}

function seedFromBooking(bag: JourneySeedBag, booking: Booking) {
  bag.bookingIds.add(booking.id);
  if (booking.customerId) bag.customerIds.add(booking.customerId);
  if (booking.leadId) bag.leadIds.add(booking.leadId);
  if (booking.quoteId) bag.quoteIds.add(booking.quoteId);
  addName(bag, booking.customer);
}

function extractNumericId(id?: string): number {
  const match = /(\d+)$/.exec((id ?? "").trim());
  return match ? Number(match[1]) : 0;
}

function getBatchTimestamp(createdAt?: string, travelDate?: string): number | null {
  const created = parseDeskDate(createdAt);
  if (created) return created.getTime();
  const travel = parseDeskDate(travelDate);
  if (travel) return travel.getTime();
  return null;
}

export function deriveTripBatchStatus(
  lead: Lead | null,
  quotes: Quote[],
  bookings: Booking[],
): TripBatchStatus {
  if (bookings.length > 0) {
    const allClosed = bookings.every((booking) => booking.status === "Closed");
    return allClosed ? "Trip Completed" : "Booked";
  }
  if (lead?.status === "Won") return "Booked";
  if (lead?.status === "Lost") return "Lost";
  if (
    quotes.length > 0 ||
    lead?.status === "Proposal sent" ||
    lead?.status === "Qualified"
  ) {
    return "Quotes Sent";
  }
  return "Active Enquiry";
}

export function buildTripBatches(collections: {
  leads: Lead[];
  quotes: Quote[];
  bookings: Booking[];
  payments: Payment[];
}): TripBatch[] {
  const { leads, quotes, bookings, payments } = collections;
  const assignedQuoteIds = new Set<string>();
  const assignedBookingIds = new Set<string>();

  type DraftBatch = {
    id: string;
    lead: Lead | null;
    quotes: Quote[];
    bookings: Booking[];
    createdAt?: string | undefined;
    travelDate?: string | undefined;
    sortOrder: number;
  };

  const drafts: DraftBatch[] = [];

  leads.forEach((lead, index) => {
    const batchQuotes = quotes.filter(
      (quote) => quote.leadId === lead.id || (Boolean(lead.quoteId) && quote.id === lead.quoteId),
    );
    const batchQuoteIdSet = new Set(batchQuotes.map((item) => item.id));
    batchQuotes.forEach((quote) => assignedQuoteIds.add(quote.id));

    const batchBookings = bookings.filter(
      (booking) =>
        booking.leadId === lead.id ||
        (Boolean(lead.bookingId) && booking.id === lead.bookingId) ||
        Boolean(booking.quoteId && batchQuoteIdSet.has(booking.quoteId)),
    );
    batchBookings.forEach((booking) => assignedBookingIds.add(booking.id));

    drafts.push({
      id: lead.id,
      lead,
      quotes: batchQuotes,
      bookings: batchBookings,
      ...(lead.createdAt ? { createdAt: lead.createdAt } : {}),
      ...(lead.travelDate || batchQuotes[0]?.travelDate || batchBookings[0]?.travelDate
        ? {
            travelDate:
              lead.travelDate || batchQuotes[0]?.travelDate || batchBookings[0]?.travelDate,
          }
        : {}),
      sortOrder: leads.length - index,
    });
  });

  const orphanQuotes = quotes.filter((quote) => !assignedQuoteIds.has(quote.id));
  const orphanQuotesByLeadKey = new Map<string, Quote[]>();
  for (const quote of orphanQuotes) {
    const key = quote.leadId?.trim() || `quote-${quote.id}`;
    const list = orphanQuotesByLeadKey.get(key) ?? [];
    list.push(quote);
    orphanQuotesByLeadKey.set(key, list);
  }

  for (const [key, groupQuotes] of orphanQuotesByLeadKey.entries()) {
    const groupQuoteIds = new Set(groupQuotes.map((item) => item.id));
    const groupBookings = bookings.filter(
      (booking) =>
        !assignedBookingIds.has(booking.id) &&
        ((booking.leadId && booking.leadId === key) ||
          Boolean(booking.quoteId && groupQuoteIds.has(booking.quoteId))),
    );
    groupBookings.forEach((booking) => assignedBookingIds.add(booking.id));
    const firstQuote = groupQuotes[0]!;
    drafts.push({
      id: key,
      lead: null,
      quotes: groupQuotes,
      bookings: groupBookings,
      createdAt: firstQuote.createdAt,
      travelDate: firstQuote.travelDate,
      sortOrder: 0,
    });
  }

  const directBookings = bookings.filter((booking) => !assignedBookingIds.has(booking.id));
  for (const booking of directBookings) {
    drafts.push({
      id: `direct-${booking.id}`,
      lead: null,
      quotes: [],
      bookings: [booking],
      travelDate: booking.travelDate,
      sortOrder: 0,
    });
  }

  const chronological = [...drafts].sort((a, b) => {
    const timeA = getBatchTimestamp(a.createdAt, a.travelDate);
    const timeB = getBatchTimestamp(b.createdAt, b.travelDate);
    if (timeA !== null && timeB !== null && timeA !== timeB) {
      return timeA - timeB;
    }
    const numA = extractNumericId(a.lead?.id ?? a.quotes[0]?.id ?? a.bookings[0]?.id);
    const numB = extractNumericId(b.lead?.id ?? b.quotes[0]?.id ?? b.bookings[0]?.id);
    if (numA !== numB) return numA - numB;
    return a.sortOrder - b.sortOrder;
  });

  const numbered: TripBatch[] = chronological.map((draft, idx) => {
    const batchBookingIdSet = new Set(draft.bookings.map((item) => item.id));
    const batchPayments = payments.filter((payment) => batchBookingIdSet.has(payment.bookingId));
    const acceptedQuote =
      draft.quotes.find((quote) => quote.status === "Accepted") ??
      (draft.bookings[0]?.quoteId
        ? draft.quotes.find((quote) => quote.id === draft.bookings[0]!.quoteId)
        : undefined) ??
      null;
    const status = deriveTripBatchStatus(draft.lead, draft.quotes, draft.bookings);
    const destination =
      draft.lead?.destination ||
      acceptedQuote?.destination ||
      draft.quotes[0]?.destination ||
      draft.bookings[0]?.destination ||
      "Custom Trip";
    const travelDate =
      draft.lead?.travelDate ||
      acceptedQuote?.travelDate ||
      draft.quotes[0]?.travelDate ||
      draft.bookings[0]?.travelDate ||
      "TBD";
    const title = [destination, travelDate !== "TBD" ? travelDate : ""]
      .filter(Boolean)
      .join(" · ");
    const totalQuotedValue = draft.quotes.reduce(
      (sum, quote) => sum + (quote.sellingPrice || 0),
      0,
    );
    const totalBookedValue = draft.bookings.reduce(
      (sum, booking) => sum + (booking.amount || 0),
      0,
    );
    const totalPaid = draft.bookings.reduce((sum, booking) => sum + (booking.paid || 0), 0);
    const totalBalance = draft.bookings.reduce(
      (sum, booking) =>
        booking.status === "Closed"
          ? sum
          : sum + Math.max((booking.amount || 0) - (booking.paid || 0), 0),
      0,
    );

    return {
      id: draft.id,
      batchNumber: idx + 1,
      title,
      destination,
      travelDate,
      status,
      lead: draft.lead,
      quotes: draft.quotes,
      acceptedQuote,
      bookings: draft.bookings,
      payments: batchPayments,
      totalQuotedValue,
      totalBookedValue,
      totalPaid,
      totalBalance,
      isEnded: status === "Trip Completed" || status === "Lost",
    };
  });

  // Display active/latest batches first while preserving chronological Batch #1, #2, ... labels.
  return numbered.sort((a, b) => {
    if (a.isEnded !== b.isEnded) return a.isEnded ? 1 : -1;
    return b.batchNumber - a.batchNumber;
  });
}

export type QuoteBatchLookupItem = {
  batch: TripBatch;
  clientTotalBatches: number;
  clientName: string;
};

export function buildQuoteBatchLookup(collections: {
  leads: Lead[];
  quotes: Quote[];
  bookings: Booking[];
  payments: Payment[];
}): Map<string, QuoteBatchLookupItem> {
  const { leads, quotes, bookings, payments } = collections;
  const result = new Map<string, QuoteBatchLookupItem>();
  const batches = buildTripBatches({ leads, quotes, bookings, payments });

  const clientKeyForBatch = (batch: TripBatch): string => {
    const customerId =
      batch.lead?.customerId || batch.bookings[0]?.customerId || "";
    if (customerId) return `cu:${customerId}`;
    const phoneDigits = normalizePhoneDigits(
      batch.lead?.phone || batch.quotes[0]?.phone || "",
    );
    if (phoneDigits.length >= 7) return `ph:${phoneDigits}`;
    const email = (batch.lead?.email || batch.quotes[0]?.email || "")
      .trim()
      .toLowerCase();
    if (email) return `em:${email}`;
    const name = (
      batch.lead?.name ||
      batch.quotes[0]?.customerName ||
      batch.bookings[0]?.customer ||
      ""
    )
      .trim()
      .toLowerCase();
    return name ? `nm:${name}` : `batch:${batch.id}`;
  };

  const batchesByClient = new Map<string, TripBatch[]>();
  for (const batch of batches) {
    const key = clientKeyForBatch(batch);
    const list = batchesByClient.get(key) ?? [];
    list.push(batch);
    batchesByClient.set(key, list);
  }

  for (const clientBatches of batchesByClient.values()) {
    const chronological = [...clientBatches].sort(
      (a, b) => a.batchNumber - b.batchNumber,
    );
    const total = chronological.length;
    chronological.forEach((batch, idx) => {
      const normalizedBatch: TripBatch = {
        ...batch,
        batchNumber: idx + 1,
      };
      const clientName =
        batch.lead?.name ||
        batch.quotes[0]?.customerName ||
        batch.bookings[0]?.customer ||
        "Client";
      for (const quote of batch.quotes) {
        result.set(quote.id, {
          batch: normalizedBatch,
          clientTotalBatches: total,
          clientName,
        });
      }
    });
  }

  return result;
}

export function resolveCustomerJourney(
  anchor: JourneyAnchor,
  collections: {
    leads: Lead[];
    quotes: Quote[];
    customers: Customer[];
    bookings: Booking[];
    payments: Payment[];
  },
): CustomerJourneyData | null {
  const { leads, quotes, customers, bookings, payments } = collections;

  const anchorLead =
    anchor.kind === "lead" ? leads.find((item) => item.id === anchor.id) : undefined;
  const anchorQuote =
    anchor.kind === "quote" ? quotes.find((item) => item.id === anchor.id) : undefined;
  const anchorCustomer =
    anchor.kind === "customer" ? customers.find((item) => item.id === anchor.id) : undefined;
  const anchorBooking =
    anchor.kind === "booking" ? bookings.find((item) => item.id === anchor.id) : undefined;

  if (!anchorLead && !anchorQuote && !anchorCustomer && !anchorBooking) {
    return null;
  }

  const bag: JourneySeedBag = {
    customerIds: new Set(),
    leadIds: new Set(),
    quoteIds: new Set(),
    bookingIds: new Set(),
    phones: new Set(),
    emails: new Set(),
    names: new Set(),
  };

  if (anchorCustomer) seedFromCustomer(bag, anchorCustomer);
  if (anchorLead) seedFromLead(bag, anchorLead);
  if (anchorQuote) seedFromQuote(bag, anchorQuote);
  if (anchorBooking) seedFromBooking(bag, anchorBooking);

  // Two-pass expansion captures transitive customer <-> lead <-> quote <-> booking links.
  for (let pass = 0; pass < 2; pass += 1) {
    for (const customer of customers) {
      const matched =
        bag.customerIds.has(customer.id) ||
        (customer.leadId ? bag.leadIds.has(customer.leadId) : false) ||
        matchesPhone(bag, customer.phone) ||
        matchesEmail(bag, customer.email) ||
        matchesName(bag, customer.name);
      if (matched) seedFromCustomer(bag, customer);
    }

    for (const lead of leads) {
      const matched =
        bag.leadIds.has(lead.id) ||
        (lead.customerId ? bag.customerIds.has(lead.customerId) : false) ||
        (lead.quoteId ? bag.quoteIds.has(lead.quoteId) : false) ||
        (lead.bookingId ? bag.bookingIds.has(lead.bookingId) : false) ||
        matchesPhone(bag, lead.phone) ||
        matchesPhone(bag, lead.whatsapp) ||
        matchesEmail(bag, lead.email) ||
        matchesName(bag, lead.name);
      if (matched) seedFromLead(bag, lead);
    }

    for (const quote of quotes) {
      const matched =
        bag.quoteIds.has(quote.id) ||
        (quote.leadId ? bag.leadIds.has(quote.leadId) : false) ||
        matchesPhone(bag, quote.phone) ||
        matchesEmail(bag, quote.email) ||
        matchesName(bag, quote.customerName);
      if (matched) seedFromQuote(bag, quote);
    }

    for (const booking of bookings) {
      const matched =
        bag.bookingIds.has(booking.id) ||
        (booking.customerId ? bag.customerIds.has(booking.customerId) : false) ||
        (booking.leadId ? bag.leadIds.has(booking.leadId) : false) ||
        (booking.quoteId ? bag.quoteIds.has(booking.quoteId) : false) ||
        matchesName(bag, booking.customer);
      if (matched) seedFromBooking(bag, booking);
    }
  }

  const matchedCustomer =
    anchorCustomer ??
    customers.find((customer) => bag.customerIds.has(customer.id)) ??
    null;

  const matchedLeads = leads.filter((lead) => bag.leadIds.has(lead.id));
  const matchedQuotes = quotes.filter((quote) => bag.quoteIds.has(quote.id));
  const matchedBookings = bookings.filter((booking) => bag.bookingIds.has(booking.id));
  const matchedBookingIdSet = new Set(matchedBookings.map((item) => item.id));
  const matchedPayments = payments.filter((payment) =>
    matchedBookingIdSet.has(payment.bookingId),
  );

  const customerName =
    matchedCustomer?.name ||
    anchorLead?.name ||
    anchorQuote?.customerName ||
    anchorBooking?.customer ||
    matchedLeads[0]?.name ||
    matchedQuotes[0]?.customerName ||
    matchedBookings[0]?.customer ||
    "Client";

  const phone =
    matchedCustomer?.phone ||
    anchorLead?.phone ||
    anchorQuote?.phone ||
    matchedLeads[0]?.phone ||
    matchedQuotes[0]?.phone ||
    "";

  const email =
    matchedCustomer?.email ||
    anchorLead?.email ||
    anchorQuote?.email ||
    matchedLeads[0]?.email ||
    matchedQuotes[0]?.email ||
    "";

  const city =
    matchedCustomer?.city ||
    anchorLead?.city ||
    matchedLeads[0]?.city ||
    "";

  const totalQuotedValue = matchedQuotes.reduce(
    (sum, quote) => sum + (quote.sellingPrice || 0),
    0,
  );
  const totalBookedValue = matchedBookings.reduce(
    (sum, booking) => sum + (booking.amount || 0),
    0,
  );
  const totalPaid = matchedBookings.reduce(
    (sum, booking) => sum + (booking.paid || 0),
    0,
  );
  const totalBalance = matchedBookings.reduce(
    (sum, booking) =>
      booking.status === "Closed"
        ? sum
        : sum + Math.max((booking.amount || 0) - (booking.paid || 0), 0),
    0,
  );

  const batches = buildTripBatches({
    leads: matchedLeads,
    quotes: matchedQuotes,
    bookings: matchedBookings,
    payments: matchedPayments,
  });

  return {
    anchor,
    customerName,
    phone,
    email,
    city,
    customer: matchedCustomer,
    leads: matchedLeads,
    quotes: matchedQuotes,
    bookings: matchedBookings,
    payments: matchedPayments,
    batches,
    totalQuotedValue,
    totalBookedValue,
    totalPaid,
    totalBalance,
  };
}
