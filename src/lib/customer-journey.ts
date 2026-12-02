import { normalizePhoneDigits } from "@/lib/customer-documents";
import type {
  Booking,
  Customer,
  Lead,
  Payment,
  Quote,
} from "@/lib/travel-data";

export type JourneyStep = "lead" | "quote" | "client" | "booking";

export type JourneyAnchor =
  | { kind: "lead"; id: string }
  | { kind: "quote"; id: string }
  | { kind: "customer"; id: string }
  | { kind: "booking"; id: string };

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
    totalQuotedValue,
    totalBookedValue,
    totalPaid,
    totalBalance,
  };
}
