import { createFileRoute } from "@tanstack/react-router";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpDown,
  ArrowUpRight,
  BadgeCheck,
  Building2,
  CalendarClock,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronRight,
  CircleDollarSign,
  ClipboardList,
  Clock,
  Compass,
  Download,
  Eye,
  FileText,
  Flame,
  Globe2,
  HandCoins,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  Moon,
  Pencil,
  Phone,
  Plane,
  Plus,
  Search,
  Send,
  Sparkles,
  Sun,
  Target,
  Trash2,
  Users,
  WalletCards,
  X,
} from "lucide-react";
import {
  Fragment,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";

import { Button } from "@/components/ui/button";
import { DocumentPreviewModal } from "@/components/DocumentPreviewModal";
import {
  createEmptyLeadForm,
  LeadForm,
  type LeadFormState,
} from "@/components/LeadForm";
import {
  LeadFollowUpModal,
  type FollowUpSubmission,
} from "@/components/LeadFollowUpModal";
import {
  createEmptyPackageForm,
  PackageForm,
  packageToFormState,
  parsePackageFormNumbers,
  type PackageFormState,
} from "@/components/PackageForm";
import {
  TravellerVaultModal,
  type TravellerVaultSavePayload,
} from "@/components/TravellerVaultModal";
import { WaterBackdrop } from "@/components/WaterThemeEffects";
import {
  OverviewDashboard,
  RevenueAnalyticsChart,
} from "@/components/dashboard/OverviewDashboard";
import {
  countCustomerDocuments,
  createEmptyMember,
  ensurePrimaryMember,
  findMatchingCustomer,
  getBookingDocsProgress,
} from "@/lib/customer-documents";
import {
  fetchDeskSnapshot,
  packageImageFromKey,
  saveDeskSnapshot,
  type DeskSnapshot,
} from "@/lib/desk-api";
import {
  buildTelUrl,
  buildWhatsAppFollowUpUrl,
  getFollowUpUrgency,
} from "@/lib/lead-utils";
import {
  DEFAULT_REQUIRED_DOCS,
  type Account,
  type AccountTransaction,
  type Booking,
  type BookingStatus,
  type Customer,
  type Destination,
  type Lead,
  type LeadSource,
  type LeadStatus,
  type Payment,
  type PaymentMethod,
  type Quote,
  type QuoteStatus,
  type TransactionDirection,
  type TravelPackage,
  type TravellerDocument,
  type TravellerMember,
  type Vendor,
} from "@/lib/travel-data";
import {
  calculatePackageCostSummary,
  calculateTripTotals,
  createBankAccount,
  emptyExpenseBreakdown,
  ensureDefaultCashAccount,
  formatCurrency,
  groupCurrencyAmounts,
  PACKAGE_CHARGE_FIELDS,
  PACKAGE_EXPENSE_FIELDS,
  packageUnitCost,
  removeAccountTransaction,
  syncAccountBalances,
  upsertAccountTransaction,
  type ExpenseBreakdown,
  type ExpenseCategory,
} from "@/lib/travel-finance";
import {
  computePipelineCounts,
  deleteBookingPaymentLedger,
  deriveBookingStatus,
  maxEditablePaymentAmount,
  nextLeadStatus,
  nextScopedId,
  paymentsForBooking,
  removePaymentForDeletedTransaction,
  saveBookingPaymentLedger,
  syncPaymentFromAccountTransaction,
  upsertCustomerFromLead,
} from "@/lib/travel-pipeline";
import {
  addTimeSlotToDay,
  areSlotsSorted,
  createItineraryDay,
  formatItineraryTime,
  removeItineraryDay,
  removeTimeSlotFromDay,
  sortDaySlotsByTime,
  sortSlotsChronologically,
  updateTimeSlotInDay,
  type ItineraryDay,
} from "@/lib/travel-itinerary";

type Section =
  | "Overview"
  | "Bookings"
  | "Leads"
  | "Customers"
  | "Destinations"
  | "Travel Packages"
  | "Custom Trip Builder"
  | "Quotes"
  | "Vendors"
  | "Finance"
  | "Reports";

const primaryNavigation: { label: Section; shortLabel: string; icon: typeof Compass }[] = [
  { label: "Overview", shortLabel: "Home", icon: Compass },
  { label: "Bookings", shortLabel: "Bookings", icon: CalendarDays },
  { label: "Leads", shortLabel: "Leads", icon: Target },
  { label: "Customers", shortLabel: "Clients", icon: Users },
];

const secondaryNavigation: { label: Section; shortLabel: string; icon: typeof Compass }[] = [
  { label: "Custom Trip Builder", shortLabel: "Trip Builder", icon: Sparkles },
  { label: "Quotes", shortLabel: "Quotes", icon: ClipboardList },
  { label: "Travel Packages", shortLabel: "Packages", icon: Globe2 },
  { label: "Destinations", shortLabel: "Places", icon: MapPin },
  { label: "Vendors", shortLabel: "Vendors", icon: Building2 },
  { label: "Finance", shortLabel: "Accounts", icon: WalletCards },
  { label: "Reports", shortLabel: "Reports", icon: FileText },
];

const leadStatusOrder: LeadStatus[] = [
  "New",
  "Contacted",
  "Qualified",
  "Proposal sent",
  "Won",
];

const quoteStatusOrder: QuoteStatus[] = ["Draft", "Sent", "Accepted", "Declined"];
const paymentMethods: PaymentMethod[] = ["UPI", "Bank transfer", "Card", "Cash"];

const todayIsoDate = () => new Date().toISOString().slice(0, 10);

const emptyBookingEditForm = {
  customer: "",
  destination: "",
  travelDate: "",
  travellers: "1",
  amount: "",
  isClosed: false,
};

const emptyQuoteEditForm = {
  tripTitle: "",
  customerName: "",
  email: "",
  phone: "",
  destination: "",
  travelDate: "",
  travellers: "1",
  sellingPrice: "",
  costTotal: "",
  status: "Draft" as QuoteStatus,
  notes: "",
};

const emptyDestinationEditForm = {
  originalCountry: "",
  country: "",
  city: "",
};

type ModalKind =
  | "book"
  | "package"
  | "vendor"
  | "quote"
  | "quoteEdit"
  | "bookingEdit"
  | "destinationEdit"
  | "lead"
  | "leadFollowUp"
  | "payment"
  | "bank"
  | "transaction"
  | "view"
  | "confirmDelete"
  | null;

type ViewTarget =
  | { kind: "booking"; id: string }
  | { kind: "lead"; id: string }
  | { kind: "customer"; id: string }
  | { kind: "quote"; id: string }
  | { kind: "package"; id: string }
  | { kind: "vendor"; id: string }
  | { kind: "destination"; country: string }
  | { kind: "account"; id: string }
  | { kind: "transaction"; id: string }
  | null;

type DeleteTarget =
  | { kind: "booking"; id: string; label: string; detail?: string }
  | { kind: "lead"; id: string; label: string; detail?: string }
  | { kind: "customer"; id: string; label: string; detail?: string }
  | { kind: "quote"; id: string; label: string; detail?: string }
  | { kind: "package"; id: string; label: string; detail?: string }
  | { kind: "vendor"; id: string; label: string; detail?: string }
  | { kind: "destination"; country: string; label: string; detail?: string }
  | { kind: "account"; id: string; label: string; detail?: string }
  | { kind: "transaction"; id: string; label: string; detail?: string }
  | null;

const emptyPaymentForm = {
  amount: "",
  accountId: "",
  method: "UPI" as PaymentMethod,
  note: "",
};

const emptyBookForm = {
  customerId: "",
  name: "",
  phone: "",
  email: "",
  dob: "",
  nationality: "Indian",
  city: "",
  address: "",
  emergencyContact: "",
  destination: "",
  packageId: "",
  travelDate: "",
  travellers: "1",
  sellPrice: "",
  advance: "",
  collectNow: false,
  accountId: "",
  paymentMethod: "UPI" as PaymentMethod,
  requiredDocs: [...DEFAULT_REQUIRED_DOCS],
  members: [] as TravellerMember[],
  selectedMemberIds: [] as string[],
};

const expenseLabels: Record<ExpenseCategory, string> = {
  flights: "Flights",
  hotels: "Hotels",
  food: "Food & dining",
  transport: "Local transport",
  activities: "Activities",
  other: "Other arrangements",
};

const statusOrder: BookingStatus[] = [
  "Awaiting payment",
  "Partially paid",
  "Confirmed",
  "Closed",
];

const emptyVendorForm = {
  name: "",
  company: "",
  city: "",
  country: "",
  email: "",
  phone: "",
  currency: "INR",
  rate: "",
  hotels: "",
  food: "",
  transport: "",
  activities: "",
  terms: "Net 14 days",
  pending: "0",
};

const emptyBankForm = {
  name: "",
  bankName: "",
  accountNumber: "",
  openingBalance: "",
};

const emptyTxnForm = {
  accountId: "",
  direction: "in" as TransactionDirection,
  amount: "",
  note: "",
};

const MONTH_NAME_TO_NUMBER: Record<string, string> = {
  jan: "01",
  feb: "02",
  mar: "03",
  apr: "04",
  may: "05",
  jun: "06",
  jul: "07",
  aug: "08",
  sep: "09",
  oct: "10",
  nov: "11",
  dec: "12",
};

function toIsoDateInput(value: string) {
  const trimmed = value.trim();
  if (!trimmed || trimmed === "—" || trimmed === "TBD") return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const match = /^(\d{1,2})\s+([A-Za-z]{3})\s+(\d{4})$/.exec(trimmed);
  if (match) {
    const day = match[1]!.padStart(2, "0");
    const month = MONTH_NAME_TO_NUMBER[match[2]!.toLowerCase()];
    if (month) return `${match[3]}-${month}-${day}`;
  }
  return "";
}

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("")
    .toUpperCase();
}

function tripDateLabel(value: string) {
  if (!value.trim()) return "TBD";
  const date = new Date(`${value}T12:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function PageHeading({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <div className="page-heading">
      <h1>{title}</h1>
      {action}
    </div>
  );
}

function StatusPill({ status }: { status: string }) {
  return (
    <span className="status-pill" data-status={status}>
      <span aria-hidden="true">•</span>
      {status}
    </span>
  );
}

function Person({ name, detail }: { name: string; detail: string }) {
  return (
    <div className="person-cell">
      <span className="person-initials" aria-hidden="true">
        {initials(name)}
      </span>
      <span>
        <span className="person-name">{name}</span>
        <span className="person-subline">{detail}</span>
      </span>
    </div>
  );
}

function RowCrudIcons({
  label,
  onView,
  onEdit,
  onDelete,
}: {
  label: string;
  onView: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <span className="crud-icon-group">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="icon-action-btn"
        aria-label={`View ${label}`}
        title={`View ${label}`}
        onClick={onView}
      >
        <Eye size={15} />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="icon-action-btn"
        aria-label={`Edit ${label}`}
        title={`Edit ${label}`}
        onClick={onEdit}
      >
        <Pencil size={15} />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="icon-action-btn icon-action-delete"
        aria-label={`Delete ${label}`}
        title={`Delete ${label}`}
        onClick={onDelete}
      >
        <Trash2 size={15} />
      </Button>
    </span>
  );
}

function RowExpandButton({
  expanded,
  label,
  onToggle,
}: {
  expanded: boolean;
  label: string;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      className="row-expand-btn"
      aria-expanded={expanded}
      aria-label={expanded ? `Collapse ${label}` : `Expand ${label}`}
      title={expanded ? "Hide details" : "Show details"}
      onClick={onToggle}
    >
      {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
    </button>
  );
}

export function App() {
  const [section, setSection] = useState<Section>("Overview");
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [packages, setPackages] = useState<TravelPackage[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [accountTransactions, setAccountTransactions] = useState<AccountTransaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedCountry, setSelectedCountry] = useState("");
  const [query, setQuery] = useState("");
  const [bookingFilter, setBookingFilter] = useState("All bookings");
  const [leadFilter, setLeadFilter] = useState("All leads");
  const [quoteFilter, setQuoteFilter] = useState("All quotes");
  const [expenseBreakdown, setExpenseBreakdown] = useState<ExpenseBreakdown>(
    emptyExpenseBreakdown,
  );
  const [serviceCharge, setServiceCharge] = useState(0);
  const [sellingPrice, setSellingPrice] = useState<number | undefined>(undefined);
  const [travellerName, setTravellerName] = useState("");
  const [travellerEmail, setTravellerEmail] = useState("");
  const [travellerPhone, setTravellerPhone] = useState("");
  const [travelDate, setTravelDate] = useState(todayIsoDate);
  const [travellers, setTravellers] = useState(1);
  const [tripTitle, setTripTitle] = useState("");
  const [activeLeadId, setActiveLeadId] = useState<string | null>(null);
  const [activeQuoteId, setActiveQuoteId] = useState<string | null>(null);
  const [paymentBookingId, setPaymentBookingId] = useState<string | null>(null);
  const [editingPayment, setEditingPayment] = useState<Payment | null>(null);
  const [expandedBookingIds, setExpandedBookingIds] = useState<Record<string, boolean>>({});
  const [expandedLeadIds, setExpandedLeadIds] = useState<Record<string, boolean>>({});
  const [expandedQuoteIds, setExpandedQuoteIds] = useState<Record<string, boolean>>({});
  const [expandedCustomerIds, setExpandedCustomerIds] = useState<Record<string, boolean>>({});
  const [paymentForm, setPaymentForm] = useState(emptyPaymentForm);
  const [itinerary, setItinerary] = useState<ItineraryDay[]>([]);
  const [notice, setNotice] = useState("");
  const [isDark, setIsDark] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [modal, setModal] = useState<ModalKind>(null);
  const [viewTarget, setViewTarget] = useState<ViewTarget>(null);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget>(null);
  const [editingPackage, setEditingPackage] = useState<TravelPackage | null>(null);
  const [editingVendor, setEditingVendor] = useState<Vendor | null>(null);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [followUpLeadId, setFollowUpLeadId] = useState<string | null>(null);
  const [leadFollowUpFilter, setLeadFollowUpFilter] = useState<string>("All");
  const [editingBooking, setEditingBooking] = useState<Booking | null>(null);
  const [editingQuote, setEditingQuote] = useState<Quote | null>(null);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [editingTransaction, setEditingTransaction] = useState<AccountTransaction | null>(null);
  const [packageForm, setPackageForm] = useState<PackageFormState>(createEmptyPackageForm);
  const [vendorForm, setVendorForm] = useState(emptyVendorForm);
  const [bankForm, setBankForm] = useState(emptyBankForm);
  const [txnForm, setTxnForm] = useState(emptyTxnForm);
  const [leadForm, setLeadForm] = useState<LeadFormState>(createEmptyLeadForm);
  const [bookingEditForm, setBookingEditForm] = useState(emptyBookingEditForm);
  const [quoteEditForm, setQuoteEditForm] = useState(emptyQuoteEditForm);
  const [destinationEditForm, setDestinationEditForm] = useState(emptyDestinationEditForm);
  const [bookForm, setBookForm] = useState(emptyBookForm);
  const [bookStep, setBookStep] = useState<1 | 2 | 3>(1);
  const [bookCustomerSearch, setBookCustomerSearch] = useState("");
  const [vaultTarget, setVaultTarget] = useState<
    | { mode: "new"; selectInBook?: boolean }
    | { mode: "customer"; customerId: string; selectInBook?: boolean }
    | { mode: "booking"; bookingId: string }
    | null
  >(null);
  const [previewDoc, setPreviewDoc] = useState<{
    doc: TravellerDocument;
    memberName: string;
  } | null>(null);
  const [selectedVendorId, setSelectedVendorId] = useState("");
  const hasHydratedRef = useRef(false);
  const skipNextPersistRef = useRef(false);
  const persistQueueRef = useRef(Promise.resolve());

  const loadDesk = (signal?: AbortSignal) => {
    setIsLoading(true);
    setLoadError(null);

    return fetchDeskSnapshot(signal)
      .then((snapshot) => {
        if (signal?.aborted) return;
        skipNextPersistRef.current = true;
        hasHydratedRef.current = true;
        setPackages(snapshot.packages);
        setVendors(snapshot.vendors);
        setCustomers(snapshot.customers);
        setLeads(snapshot.leads);
        setQuotes(snapshot.quotes);
        const hydratedAccounts = ensureDefaultCashAccount(
          snapshot.accounts,
          snapshot.accountTransactions,
        );
        setBookings(snapshot.bookings);
        setPayments(snapshot.payments);
        setAccounts(hydratedAccounts);
        setAccountTransactions(snapshot.accountTransactions);
        setSelectedCountry((current) => {
          if (current) return current;
          return (
            snapshot.packages[0]?.country ??
            snapshot.vendors[0]?.country ??
            ""
          );
        });
        setBookForm((current) => ({
          ...current,
          accountId: current.accountId || hydratedAccounts[0]?.id || "",
        }));
        setIsLoading(false);
      })
      .catch((error: unknown) => {
        if (signal?.aborted) return;
        if (error instanceof DOMException && error.name === "AbortError") return;
        setIsLoading(false);
        setLoadError(
          error instanceof Error
            ? error.message
            : "Could not load data from database",
        );
      });
  };

  useEffect(() => {
    const controller = new AbortController();
    void loadDesk(controller.signal);
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!hasHydratedRef.current) return;
    if (skipNextPersistRef.current) {
      skipNextPersistRef.current = false;
      return;
    }

    const snapshot: DeskSnapshot = {
      packages,
      vendors,
      customers,
      leads,
      quotes,
      bookings,
      payments,
      accounts,
      accountTransactions,
    };

    persistQueueRef.current = persistQueueRef.current
      .catch(() => {})
      .then(() => saveDeskSnapshot(snapshot))
      .then(() => undefined)
      .catch(() => {
        setNotice("Could not sync changes to MySQL backend");
      });
  }, [
    packages,
    vendors,
    customers,
    leads,
    quotes,
    bookings,
    payments,
    accounts,
    accountTransactions,
  ]);

  const dbDestinations = useMemo<Destination[]>(() => {
    const map = new Map<string, Destination>();

    for (const pkg of packages) {
      const country = pkg.country.trim();
      if (!country) continue;
      const key = country.toLowerCase();
      const existing = map.get(key);
      if (existing) {
        existing.packageCount += 1;
        existing.nights = existing.nights > 0 ? Math.min(existing.nights, pkg.nights) : pkg.nights;
        existing.price = existing.price > 0 ? Math.min(existing.price, pkg.price) : pkg.price;
      } else {
        map.set(key, {
          country,
          city: country,
          nights: pkg.nights,
          price: pkg.price,
          image: pkg.image,
          packageCount: 1,
          vendorCount: 0,
          bookingCount: 0,
        });
      }
    }

    for (const vendor of vendors) {
      const country = vendor.country.trim();
      const city = vendor.city.trim();
      if (!country && !city) continue;
      const matchEntry =
        map.get(country.toLowerCase()) ?? map.get(city.toLowerCase());
      if (matchEntry) {
        matchEntry.vendorCount += 1;
        if (city && matchEntry.city === matchEntry.country) {
          matchEntry.city = city;
        }
      } else {
        const label = country || city;
        map.set(label.toLowerCase(), {
          country: label,
          city: city || label,
          nights: 0,
          price: vendor.rate,
          image: packageImageFromKey(undefined, label),
          packageCount: 0,
          vendorCount: 1,
          bookingCount: 0,
        });
      }
    }

    for (const booking of bookings) {
      const destName = booking.destination.split(",")[0]?.trim() || booking.destination.trim();
      if (!destName) continue;
      const key = destName.toLowerCase();
      const existing =
        map.get(key) ??
        Array.from(map.values()).find(
          (entry) =>
            entry.city.toLowerCase() === key ||
            entry.country.toLowerCase() === key ||
            booking.destination.toLowerCase().includes(entry.country.toLowerCase()) ||
            booking.destination.toLowerCase().includes(entry.city.toLowerCase()),
        );
      if (existing) {
        existing.bookingCount += 1;
      } else {
        map.set(key, {
          country: destName,
          city: destName,
          nights: 0,
          price: booking.amount,
          image: packageImageFromKey(undefined, destName),
          packageCount: 0,
          vendorCount: 0,
          bookingCount: 1,
        });
      }
    }

    return Array.from(map.values());
  }, [bookings, packages, vendors]);

  const activeDestination =
    dbDestinations.find(
      (destination) =>
        destination.country.toLowerCase() === selectedCountry.trim().toLowerCase() ||
        destination.city.toLowerCase() === selectedCountry.trim().toLowerCase(),
    ) ??
    dbDestinations[0] ??
    null;
  const destinationPartners = vendors.filter(
    (vendor) =>
      selectedCountry.trim().length > 0 &&
      (vendor.country.toLowerCase() === selectedCountry.trim().toLowerCase() ||
        vendor.city.toLowerCase() === selectedCountry.trim().toLowerCase()),
  );
  const availablePartners = destinationPartners.length > 0 ? destinationPartners : vendors;
  const totals = calculateTripTotals(expenseBreakdown, serviceCharge, sellingPrice);
  const pipeline = computePipelineCounts(leads, quotes, bookings);
  const grossSales = bookings.reduce((total, booking) => total + booking.amount, 0);
  const collectedPayments = payments.reduce((total, payment) => total + payment.amount, 0);
  const pendingCustomerPayments = pipeline.outstanding;
  const activeLead = leads.find((lead) => lead.id === activeLeadId) ?? null;
  const activeQuote = quotes.find((quote) => quote.id === activeQuoteId) ?? null;
  const paymentBooking = bookings.find((booking) => booking.id === paymentBookingId) ?? null;
  const vendorBalancesByCurrency = groupCurrencyAmounts(
    vendors
      .filter((vendor) => vendor.pending > 0)
      .map((vendor) => ({ currency: vendor.currency, amount: vendor.pending })),
  );
  const vendorBalanceEntries = Object.entries(vendorBalancesByCurrency);
  const pendingVendorSummary =
    vendorBalanceEntries.length > 0
      ? vendorBalanceEntries
          .map(([currency, amount]) => formatCurrency(amount, currency))
          .join(" · ")
      : formatCurrency(0, "INR");
  const accountNameById = useMemo(
    () => Object.fromEntries(accounts.map((account) => [account.id, account.name])),
    [accounts],
  );
  const allAccountTransactions = useMemo(
    () =>
      [...accountTransactions].sort((left, right) => {
        const byDate = right.createdAt.localeCompare(left.createdAt);
        return byDate !== 0 ? byDate : right.id.localeCompare(left.id);
      }),
    [accountTransactions],
  );
  const totalCashOnHand = accounts.reduce((total, account) => total + account.balance, 0);

  const filteredBookings = useMemo(() => {
    const normalized = query.toLowerCase().trim();
    return bookings.filter((booking) => {
      const matchesSearch =
        normalized.length === 0 ||
        `${booking.id} ${booking.customer} ${booking.destination} ${booking.status}`
          .toLowerCase()
          .includes(normalized);
      const matchesStatus = bookingFilter === "All bookings" || booking.status === bookingFilter;
      return matchesSearch && matchesStatus;
    });
  }, [bookings, bookingFilter, query]);

  const filteredPackages = useMemo(() => {
    const normalized = query.toLowerCase().trim();
    return packages.filter((travelPackage) =>
      `${travelPackage.title} ${travelPackage.country} ${travelPackage.id}`
        .toLowerCase()
        .includes(normalized),
    );
  }, [packages, query]);

  const packageDestinationSuggestions = useMemo(() => {
    const seen = new Set<string>();
    const options: string[] = [];
    for (const candidate of [
      ...packages.map((travelPackage) => travelPackage.country),
      ...vendors.map((vendor) => vendor.country),
      ...vendors.map((vendor) => vendor.city),
      ...leads.map((lead) => lead.destination),
      ...bookings.map((booking) => booking.destination),
    ]) {
      const value = candidate.trim();
      const key = value.toLowerCase();
      if (!value || seen.has(key)) continue;
      seen.add(key);
      options.push(value);
    }
    return options;
  }, [bookings, leads, packages, vendors]);

  const filteredVendors = useMemo(() => {
    const normalized = query.toLowerCase().trim();
    return vendors.filter((vendor) =>
      `${vendor.name} ${vendor.company} ${vendor.city} ${vendor.country}`
        .toLowerCase()
        .includes(normalized),
    );
  }, [query, vendors]);

  const filteredLeads = useMemo(() => {
    const normalized = query.toLowerCase().trim();
    return leads.filter((lead) => {
      const matchesSearch =
        normalized.length === 0 ||
        `${lead.id} ${lead.name} ${lead.email} ${lead.phone} ${lead.whatsapp ?? ""} ${lead.city ?? ""} ${lead.company ?? ""} ${lead.destination} ${lead.tripType ?? ""} ${lead.assignedTo ?? ""} ${lead.source} ${lead.status}`
          .toLowerCase()
          .includes(normalized);
      const matchesStatus = leadFilter === "All leads" || lead.status === leadFilter;
      const urgency = getFollowUpUrgency(lead.followUp, lead.status);
      const matchesFollowUp =
        leadFollowUpFilter === "All" ||
        (leadFollowUpFilter === "Due Now" && (urgency === "overdue" || urgency === "today")) ||
        (leadFollowUpFilter === "Overdue" && urgency === "overdue") ||
        (leadFollowUpFilter === "Due Today" && urgency === "today") ||
        (leadFollowUpFilter === "Upcoming" && urgency === "upcoming") ||
        (leadFollowUpFilter === "Hot" && lead.priority === "Hot") ||
        (leadFollowUpFilter === "Unscheduled" &&
          urgency === "none" &&
          lead.status !== "Won" &&
          lead.status !== "Lost");
      return matchesSearch && matchesStatus && matchesFollowUp;
    });
  }, [leadFilter, leadFollowUpFilter, leads, query]);

  const leadFollowUpStats = useMemo(() => {
    let overdue = 0;
    let today = 0;
    let hot = 0;
    for (const lead of leads) {
      if (lead.status === "Won" || lead.status === "Lost") continue;
      const urgency = getFollowUpUrgency(lead.followUp, lead.status);
      if (urgency === "overdue") overdue += 1;
      if (urgency === "today") today += 1;
      if (lead.priority === "Hot") hot += 1;
    }
    return { overdue, today, dueNow: overdue + today, hot };
  }, [leads]);

  const filteredQuotes = useMemo(() => {
    const normalized = query.toLowerCase().trim();
    return quotes.filter((quote) => {
      const matchesSearch =
        normalized.length === 0 ||
        `${quote.id} ${quote.customerName} ${quote.destination} ${quote.tripTitle} ${quote.status}`
          .toLowerCase()
          .includes(normalized);
      const matchesStatus = quoteFilter === "All quotes" || quote.status === quoteFilter;
      return matchesSearch && matchesStatus;
    });
  }, [quoteFilter, query, quotes]);

  const leadPipelineValue = useMemo(
    () =>
      leads
        .filter((lead) => lead.status !== "Lost" && lead.status !== "Won")
        .reduce((total, lead) => total + lead.budget, 0),
    [leads],
  );

  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(""), 2800);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  const closeModal = () => {
    setModal(null);
    setViewTarget(null);
    setDeleteTarget(null);
    setEditingPackage(null);
    setEditingVendor(null);
    setEditingLead(null);
    setFollowUpLeadId(null);
    setEditingBooking(null);
    setEditingQuote(null);
    setEditingAccount(null);
    setEditingTransaction(null);
    setEditingPayment(null);
    setPaymentBookingId(null);
    setPaymentForm(emptyPaymentForm);
  };

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSidebarOpen(false);
        if (previewDoc) {
          setPreviewDoc(null);
          return;
        }
        if (vaultTarget) {
          setVaultTarget(null);
          return;
        }
        if (modal) {
          closeModal();
        }
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [modal, previewDoc, vaultTarget]);

  const notify = (message: string) => setNotice(message);

  const chooseSection = (nextSection: Section) => {
    setSection(nextSection);
    setQuery("");
    setSidebarOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const buildInitialBookMembers = (
    name: string,
    phone: string,
    email: string,
  ): TravellerMember[] => [
    createEmptyMember([], {
      id: `MEM-${String(Date.now()).slice(-4)}`,
      name,
      relation: "Self",
      phone,
      email,
      nationality: "Indian",
    }),
  ];

  const selectBookCustomer = (customer: Customer, keepPackageAndDate = true) => {
    const savedMembers = ensurePrimaryMember(customer);
    const nextPax = Math.max(1, savedMembers.length);
    const pkg =
      packages.find((item) => item.id === bookForm.packageId) ??
      packages[0];

    setBookForm((current) => ({
      ...current,
      customerId: customer.id,
      name: customer.name,
      phone: customer.phone,
      email: customer.email,
      dob: customer.dob ?? "",
      nationality: customer.nationality ?? "Indian",
      city: customer.city ?? "",
      address: customer.address ?? "",
      emergencyContact: customer.emergencyContact ?? "",
      travellers: String(nextPax),
      sellPrice:
        keepPackageAndDate && pkg
          ? String(pkg.price * nextPax)
          : current.sellPrice,
      members: savedMembers.map((member) => ({
        ...member,
        documents: [...(member.documents ?? [])],
      })),
      selectedMemberIds: savedMembers.map((member) => member.id),
    }));
    setBookCustomerSearch("");
    notify(
      `Loaded ${customer.name} · ${savedMembers.length} saved ${savedMembers.length === 1 ? "member" : "members"} from vault`,
    );
  };

  const openBookTrip = (partial?: Partial<typeof emptyBookForm>) => {
    const matched = partial
      ? findMatchingCustomer(customers, {
          customerId: partial.customerId,
          phone: partial.phone,
          email: partial.email,
          name: partial.name,
        })
      : undefined;
    const defaultPkgId = partial?.packageId ?? "";
    const defaultTravelDate = partial?.travelDate || todayIsoDate();

    if (matched) {
      const savedMembers = ensurePrimaryMember(matched);
      const paxCount = partial?.travellers
        ? Math.max(1, Number(partial.travellers) || 1)
        : Math.max(1, savedMembers.length);
      const pkg = defaultPkgId ? packages.find((item) => item.id === defaultPkgId) : undefined;

      setBookForm({
        ...emptyBookForm,
        travelDate: defaultTravelDate,
        accountId: accounts[0]?.id ?? "",
        ...partial,
        customerId: matched.id,
        name: matched.name,
        phone: matched.phone || partial?.phone || "",
        email: matched.email || partial?.email || "",
        dob: matched.dob ?? "",
        nationality: matched.nationality ?? "Indian",
        city: matched.city ?? "",
        address: matched.address ?? "",
        emergencyContact: matched.emergencyContact ?? "",
        travellers: String(paxCount),
        sellPrice: partial?.sellPrice ?? (pkg ? String(pkg.price * paxCount) : ""),
        members: savedMembers.map((member) => ({
          ...member,
          documents: [...(member.documents ?? [])],
        })),
        selectedMemberIds: savedMembers.map((member) => member.id),
      });
    } else {
      const initName = partial?.name ?? "";
      const initPhone = partial?.phone ?? "";
      const initEmail = partial?.email ?? "";
      const draftMembers =
        partial?.members && partial.members.length > 0
          ? partial.members
          : buildInitialBookMembers(initName, initPhone, initEmail);

      setBookForm({
        ...emptyBookForm,
        travelDate: defaultTravelDate,
        accountId: accounts[0]?.id ?? "",
        ...partial,
        members: draftMembers,
        selectedMemberIds:
          partial?.selectedMemberIds && partial.selectedMemberIds.length > 0
            ? partial.selectedMemberIds
            : draftMembers.map((member) => member.id),
      });
    }

    setBookCustomerSearch("");
    setBookStep(1);
    chooseSection("Bookings");
    setModal("book");
  };

  const handleVaultSave = (payload: TravellerVaultSavePayload) => {
    const shouldSelectInBook =
      vaultTarget !== null &&
      vaultTarget.mode !== "booking" &&
      Boolean(vaultTarget.selectInBook);

    setCustomers((current) => {
      const exists = current.some((item) => item.id === payload.customer.id);
      if (exists) {
        return current.map((item) =>
          item.id === payload.customer.id ? payload.customer : item,
        );
      }
      return [payload.customer, ...current];
    });

    if (payload.bookingUpdate) {
      const update = payload.bookingUpdate;
      setBookings((current) =>
        current.map((booking) =>
          booking.id === update.bookingId
            ? {
                ...booking,
                customer: payload.customer.name,
                initials: payload.customer.initials,
                customerId: update.customerId,
                memberIds: update.memberIds,
                requiredDocs: update.requiredDocs,
              }
            : booking,
        ),
      );
    }

    if (shouldSelectInBook) {
      selectBookCustomer(payload.customer);
    }

    setVaultTarget(null);
    notify(
      payload.bookingUpdate
        ? `Travellers & documents saved for ${payload.bookingUpdate.bookingId} (reusable for future trips)`
        : shouldSelectInBook
          ? `${payload.customer.name} saved & selected for this trip`
          : `${payload.customer.name}'s profile & documents saved`,
    );
  };

  const selectedBookPackage = bookForm.packageId
    ? packages.find((item) => item.id === bookForm.packageId)
    : undefined;

  const syncBookPriceFromPackage = (packageId: string) => {
    const travelPackage = packages.find((item) => item.id === packageId);
    if (!travelPackage) return;
    const pax = Math.max(1, Number(bookForm.travellers) || 1);
    const multiplier =
      travelPackage.pricingBasis === "Per Group"
        ? 1
        : travelPackage.pricingBasis === "Per Couple"
          ? Math.max(1, Math.ceil(pax / 2))
          : pax;
    setBookForm((current) => ({
      ...current,
      packageId,
      destination: travelPackage.country,
      sellPrice: String(travelPackage.price * multiplier),
    }));
  };

  const chooseDestination = (destinationOrCountry: Destination | string) => {
    const country =
      typeof destinationOrCountry === "string"
        ? destinationOrCountry
        : destinationOrCountry.country;
    const city =
      typeof destinationOrCountry === "string"
        ? destinationOrCountry
        : destinationOrCountry.city;

    setSelectedCountry(country);
    const normalized = country.trim().toLowerCase();
    const partner = vendors.find(
      (vendor) =>
        vendor.country.toLowerCase() === normalized || vendor.city.toLowerCase() === normalized,
    );
    setSelectedVendorId(partner?.id ?? "");

    const matchedPkg = packages.find(
      (pkg) => pkg.country.toLowerCase() === normalized,
    );

    if (partner?.rateCard) {
      setExpenseBreakdown({
        flights: matchedPkg?.expenses?.flights ?? 0,
        hotels: partner.rateCard.hotels ?? matchedPkg?.expenses?.hotels ?? 0,
        food: partner.rateCard.food ?? matchedPkg?.expenses?.food ?? 0,
        transport: partner.rateCard.transport ?? matchedPkg?.expenses?.transport ?? 0,
        activities: partner.rateCard.activities ?? matchedPkg?.expenses?.activities ?? 0,
        other: 0,
      });
    } else if (matchedPkg?.expenses) {
      const e = matchedPkg.expenses;
      const customTotal = (matchedPkg.customExpenses ?? []).reduce(
        (sum, item) => sum + (item.amount || 0),
        0,
      );
      const otherCosts =
        (e.entryTickets ?? 0) +
        (e.railCruise ?? 0) +
        (e.visa ?? 0) +
        (e.insurance ?? 0) +
        (e.guide ?? 0) +
        (e.permits ?? 0) +
        (e.connectivity ?? 0) +
        (e.tips ?? 0) +
        (e.dmcCharges ?? 0) +
        (e.other ?? 0) +
        customTotal;
      setExpenseBreakdown({
        flights: e.flights ?? 0,
        hotels: e.hotels ?? 0,
        food: e.food ?? 0,
        transport: e.transport ?? 0,
        activities: e.activities ?? 0,
        other: otherCosts,
      });
    } else {
      setExpenseBreakdown(emptyExpenseBreakdown());
    }

    setServiceCharge(matchedPkg?.charges?.serviceCharge ?? 0);
    setSellingPrice(matchedPkg ? matchedPkg.price : undefined);
    setTripTitle(matchedPkg?.title ?? (city ? `Trip to ${city}` : ""));
    setItinerary([]);
  };

  const openNewPackage = () => {
    setEditingPackage(null);
    setPackageForm(createEmptyPackageForm());
    setModal("package");
  };

  const openEditPackage = (travelPackage: TravelPackage) => {
    setEditingPackage(travelPackage);
    setPackageForm(packageToFormState(travelPackage));
    setModal("package");
  };

  const savePackage = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const destinationName = packageForm.country.trim();
    const title = packageForm.title.trim();
    if (!destinationName || !title) return;
    const normalizedDestination = destinationName.toLowerCase();
    const matchedDbPackage = packages.find(
      (item) => item.country.toLowerCase() === normalizedDestination,
    );
    const parsedInclusions = packageForm.inclusions
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
    const parsedExclusions = packageForm.exclusions
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
    const { expensesNumeric, chargesNumeric, customExpensesNumeric, summary } =
      parsePackageFormNumbers(packageForm);
    const cleanDeparture = packageForm.departureCity.trim();
    const cleanCategory = packageForm.category.trim();
    const cleanHotel = packageForm.hotelCategory.trim();
    const cleanMeal = packageForm.mealPlan.trim();
    const cleanNotes = packageForm.notes.trim();
    const minPaxValue = Math.max(1, Number(packageForm.minPax) || 1);

    const updated: TravelPackage = {
      id:
        editingPackage?.id ??
        nextScopedId(
          "PK",
          packages.map((item) => item.id),
          3,
        ),
      country: destinationName,
      title,
      nights: Math.max(1, Number(packageForm.nights) || 1),
      days: Math.max(2, Number(packageForm.days) || 2),
      price: Math.max(0, Number(packageForm.price) || summary.suggestedPrice),
      bookings: editingPackage?.bookings ?? 0,
      status: packageForm.status,
      image:
        editingPackage?.image ??
        matchedDbPackage?.image ??
        packageImageFromKey(undefined, destinationName),
      inclusions:
        parsedInclusions.length > 0
          ? parsedInclusions
          : editingPackage
            ? []
            : [],
      ...(cleanCategory ? { category: cleanCategory } : {}),
      ...(cleanDeparture ? { departureCity: cleanDeparture } : {}),
      ...(cleanHotel ? { hotelCategory: cleanHotel } : {}),
      ...(cleanMeal ? { mealPlan: cleanMeal } : {}),
      pricingBasis: packageForm.pricingBasis,
      minPax: minPaxValue,
      ...(parsedExclusions.length > 0 ? { exclusions: parsedExclusions } : {}),
      ...(Object.keys(expensesNumeric).length > 0 ? { expenses: expensesNumeric } : {}),
      ...(Object.keys(chargesNumeric).length > 0 ? { charges: chargesNumeric } : {}),
      ...(customExpensesNumeric.length > 0 ? { customExpenses: customExpensesNumeric } : {}),
      ...(summary.netCost > 0 ? { costTotal: summary.netCost } : {}),
      ...(cleanNotes ? { notes: cleanNotes } : {}),
    };
    setPackages((current) =>
      editingPackage
        ? current.map((item) => (item.id === editingPackage.id ? updated : item))
        : [updated, ...current],
    );
    setEditingPackage(null);
    setModal(null);
    notify(editingPackage ? "Package details updated" : "Package saved");
  };

  const openNewVendor = () => {
    setEditingVendor(null);
    setVendorForm(emptyVendorForm);
    setModal("vendor");
  };

  const openEditVendor = (vendor: Vendor) => {
    setEditingVendor(vendor);
    setVendorForm({
      name: vendor.name,
      company: vendor.company,
      city: vendor.city,
      country: vendor.country,
      email: vendor.email ?? "",
      phone: vendor.phone ?? "",
      currency: vendor.currency,
      rate: String(vendor.rate),
      hotels: vendor.rateCard?.hotels ? String(vendor.rateCard.hotels) : "",
      food: vendor.rateCard?.food ? String(vendor.rateCard.food) : "",
      transport: vendor.rateCard?.transport ? String(vendor.rateCard.transport) : "",
      activities: vendor.rateCard?.activities ? String(vendor.rateCard.activities) : "",
      terms: vendor.terms,
      pending: String(vendor.pending),
    });
    setModal("vendor");
  };

  const saveVendor = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const vendor: Vendor = {
      id:
        editingVendor?.id ??
        nextScopedId(
          "VD",
          vendors.map((item) => item.id),
          3,
        ),
      name: vendorForm.name.trim(),
      company: vendorForm.company.trim(),
      city: vendorForm.city.trim(),
      country: vendorForm.country.trim(),
      email: vendorForm.email.trim(),
      phone: vendorForm.phone.trim(),
      services: editingVendor?.services ?? ["Stays", "Transport", "Activities"],
      currency: vendorForm.currency,
      rate: Math.max(0, Number(vendorForm.rate) || 0),
      ...(Object.values({
        hotels: Number(vendorForm.hotels) || 0,
        food: Number(vendorForm.food) || 0,
        transport: Number(vendorForm.transport) || 0,
        activities: Number(vendorForm.activities) || 0,
      }).some((amount) => amount > 0)
        ? {
            rateCard: {
              hotels: Math.max(0, Number(vendorForm.hotels) || 0),
              food: Math.max(0, Number(vendorForm.food) || 0),
              transport: Math.max(0, Number(vendorForm.transport) || 0),
              activities: Math.max(0, Number(vendorForm.activities) || 0),
            },
          }
        : {}),
      terms: vendorForm.terms,
      pending: Math.max(0, Number(vendorForm.pending) || 0),
      rating: editingVendor?.rating ?? "New",
    };
    setVendors((current) =>
      editingVendor
        ? current.map((item) => (item.id === editingVendor.id ? vendor : item))
        : [vendor, ...current],
    );
    if (vendor.country.toLowerCase() === selectedCountry.toLowerCase()) {
      setSelectedVendorId(vendor.id);
    }
    setEditingVendor(null);
    setModal(null);
    notify(editingVendor ? "Partner DMC updated" : "International partner added");
  };

  const todayLabel = () =>
    new Intl.DateTimeFormat("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(new Date());

  const openAccountModal = (account?: Account) => {
    if (account) {
      const opening = accountTransactions.find(
        (transaction) => transaction.accountId === account.id && transaction.kind === "opening",
      );
      setEditingAccount(account);
      setBankForm({
        name: account.name,
        bankName: account.bankName ?? "",
        accountNumber: account.accountNumber ?? "",
        openingBalance: opening ? String(opening.amount) : "",
      });
    } else {
      setEditingAccount(null);
      setBankForm(emptyBankForm);
    }
    setModal("bank");
  };

  const openTransactionModal = (transaction?: AccountTransaction) => {
    if (accounts.length === 0) return;
    if (transaction) {
      setEditingTransaction(transaction);
      setTxnForm({
        accountId: transaction.accountId,
        direction: transaction.direction,
        amount: String(transaction.amount),
        note: transaction.note,
      });
    } else {
      setEditingTransaction(null);
      setTxnForm({
        ...emptyTxnForm,
        accountId: accounts[0]?.id ?? "",
      });
    }
    setModal("transaction");
  };

  const applyAccountLedger = (nextTransactions: AccountTransaction[]) => {
    setAccountTransactions(nextTransactions);
    setAccounts((current) => syncAccountBalances(current, nextTransactions));
  };

  const syncOpeningBalance = (
    accountId: string,
    openingBalance: number,
    currentTransactions: AccountTransaction[],
  ) => {
    const existingOpening = currentTransactions.find(
      (transaction) => transaction.accountId === accountId && transaction.kind === "opening",
    );

    if (openingBalance > 0) {
      return upsertAccountTransaction(currentTransactions, {
        id: existingOpening?.id ?? `TX-${accountId}`,
        accountId,
        direction: "in",
        amount: openingBalance,
        note: existingOpening?.note || "Opening balance",
        kind: "opening",
        createdAt: existingOpening?.createdAt ?? todayLabel(),
      });
    }

    if (existingOpening) {
      return removeAccountTransaction(currentTransactions, existingOpening.id);
    }

    return currentTransactions;
  };

  const saveBankAccount = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = bankForm.name.trim();
    if (!name) {
      notify("Account name is required");
      return;
    }

    const openingBalance = Math.max(0, Number(bankForm.openingBalance) || 0);

    if (editingAccount) {
      const nextTransactions = syncOpeningBalance(
        editingAccount.id,
        openingBalance,
        accountTransactions,
      );
      setAccounts((current) =>
        syncAccountBalances(
          current.map((account): Account => {
            if (account.id !== editingAccount.id) return account;
            const { bankName: _oldBank, accountNumber: _oldAcc, ...base } = account;
            const nextBankName =
              account.type === "Bank" ? bankForm.bankName.trim() : account.bankName;
            const nextAccountNumber =
              account.type === "Bank" ? bankForm.accountNumber.trim() : account.accountNumber;
            return {
              ...base,
              name,
              ...(nextBankName ? { bankName: nextBankName } : {}),
              ...(nextAccountNumber ? { accountNumber: nextAccountNumber } : {}),
            };
          }),
          nextTransactions,
        ),
      );
      setAccountTransactions(nextTransactions);
      setEditingAccount(null);
      setModal(null);
      notify("Account updated");
      return;
    }

    const stamp = String(Date.now()).slice(-4);
    const { account, openingTransaction } = createBankAccount({
      id: `AC-${stamp}`,
      name,
      bankName: bankForm.bankName,
      accountNumber: bankForm.accountNumber,
      openingBalance,
      createdAt: todayLabel(),
      transactionId: `TX-${stamp}`,
    });

    const nextTransactions = openingTransaction
      ? upsertAccountTransaction(accountTransactions, openingTransaction)
      : accountTransactions;

    setAccounts((current) => syncAccountBalances([account, ...current], nextTransactions));
    setAccountTransactions(nextTransactions);
    setModal(null);
    notify(
      openingTransaction
        ? "Bank account created · opening balance recorded"
        : "Bank account created",
    );
  };

  const saveAccountTransaction = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const accountId = txnForm.accountId || accounts[0]?.id;
    if (!accountId || !accounts.some((account) => account.id === accountId)) {
      notify("Choose an account");
      return;
    }

    const amount = Math.max(0, Number(txnForm.amount) || 0);
    if (amount <= 0) {
      notify("Enter a valid amount");
      return;
    }

    const direction: TransactionDirection = editingTransaction?.paymentId
      ? "in"
      : txnForm.direction;

    const next: AccountTransaction = {
      id:
        editingTransaction?.id ??
        nextScopedId(
          "TX",
          accountTransactions.map((item) => item.id),
          5,
        ),
      accountId,
      direction,
      amount,
      note: txnForm.note.trim() || (direction === "in" ? "Money in" : "Money out"),
      kind: editingTransaction?.kind ?? "entry",
      createdAt: editingTransaction?.createdAt ?? todayLabel(),
      ...(editingTransaction?.paymentId ? { paymentId: editingTransaction.paymentId } : {}),
    };

    const nextTransactions = upsertAccountTransaction(accountTransactions, next);
    applyAccountLedger(nextTransactions);
    if (next.paymentId) {
      const synced = syncPaymentFromAccountTransaction({
        transaction: next,
        payments,
        bookings,
        customers,
      });
      setPayments(synced.payments);
      setBookings(synced.bookings);
      setCustomers(synced.customers);
    }
    setEditingTransaction(null);
    setModal(null);
    notify(editingTransaction ? "Transaction updated" : "Transaction recorded");
  };

  const deleteAccountTransaction = (transactionId: string) => {
    const targetTransaction = accountTransactions.find((item) => item.id === transactionId);
    const nextTransactions = removeAccountTransaction(accountTransactions, transactionId);
    applyAccountLedger(nextTransactions);
    if (targetTransaction?.paymentId) {
      const synced = removePaymentForDeletedTransaction({
        transaction: targetTransaction,
        payments,
        bookings,
        customers,
      });
      setPayments(synced.payments);
      setBookings(synced.bookings);
      setCustomers(synced.customers);
    }
    if (editingTransaction?.id === transactionId) {
      setEditingTransaction(null);
      setModal(null);
    }
    notify("Transaction deleted");
  };

  const openNewLead = () => {
    setEditingLead(null);
    setLeadForm(createEmptyLeadForm());
    setModal("lead");
  };

  const openEditLead = (lead: Lead) => {
    setEditingLead(lead);
    const adultsCount = lead.adults ?? Math.max(1, lead.travellers || 1);
    const childrenCount = lead.children ?? 0;
    const infantsCount = lead.infants ?? 0;
    setLeadForm({
      name: lead.name,
      email: lead.email,
      phone: lead.phone,
      whatsapp: lead.whatsapp ?? "",
      city: lead.city ?? "",
      company: lead.company ?? "",
      destination: lead.destination,
      departureCity: lead.departureCity ?? "",
      tripType: lead.tripType ?? "Leisure",
      packageId: lead.packageId ?? "",
      travelDate: toIsoDateInput(lead.travelDate ?? ""),
      returnDate: toIsoDateInput(lead.returnDate ?? ""),
      nights: lead.nights ? String(lead.nights) : "",
      budget: String(lead.budget),
      budgetType: lead.budgetType ?? "Total Trip",
      adults: String(adultsCount),
      children: String(childrenCount),
      infants: String(infantsCount),
      hotelCategory: lead.hotelCategory ?? "4-Star",
      mealPlan: lead.mealPlan ?? "CP (Breakfast)",
      visaRequired: lead.visaRequired ?? "Yes",
      flightRequired: lead.flightRequired ?? "Included",
      source: lead.source,
      priority: lead.priority ?? "Warm",
      assignedTo: lead.assignedTo ?? "",
      status: lead.status,
      lostReason: lead.lostReason ?? "",
      notes: lead.notes,
      followUp: toIsoDateInput(lead.followUp),
      followUpTime: lead.followUpTime ?? "",
      followUpType: lead.followUpType ?? "Call",
    });
    setModal("lead");
  };

  const openFollowUpModal = (lead: Lead) => {
    setFollowUpLeadId(lead.id);
    setModal("leadFollowUp");
  };

  const saveLeadFollowUp = (submission: FollowUpSubmission) => {
    setLeads((current) =>
      current.map((item) => {
        if (item.id !== submission.leadId) return item;
        const nextFollowUpLabel = submission.nextFollowUpDate
          ? tripDateLabel(submission.nextFollowUpDate)
          : "—";
        const nextHistory = [...(item.followUps ?? []), submission.entry];
        return {
          ...item,
          status: submission.nextStatus,
          followUp: nextFollowUpLabel,
          ...(submission.nextFollowUpDate && submission.nextFollowUpTime
            ? { followUpTime: submission.nextFollowUpTime }
            : {}),
          ...(submission.nextFollowUpDate ? { followUpType: submission.nextFollowUpType } : {}),
          followUps: nextHistory,
        };
      }),
    );
    setFollowUpLeadId(null);
    setModal(null);
    notify(
      submission.nextFollowUpDate
        ? `Follow-up logged · next on ${tripDateLabel(submission.nextFollowUpDate)}`
        : "Follow-up logged",
    );
  };

  const completeEasyBooking = () => {
    const name = bookForm.name.trim();
    if (!name || !bookForm.phone.trim()) {
      notify("Name and phone are required");
      setBookStep(1);
      return;
    }

    const travelPackage = bookForm.packageId
      ? packages.find((item) => item.id === bookForm.packageId)
      : undefined;
    const destinationCountry = (travelPackage?.country ?? bookForm.destination).trim();
    if (!destinationCountry) {
      notify("Select a package or enter a destination");
      setBookStep(2);
      return;
    }
    const matchedVendor = vendors.find(
      (vendor) => vendor.country.toLowerCase() === destinationCountry.toLowerCase(),
    );
    const destinationCity = matchedVendor?.city || destinationCountry;
    const travellersCount = Math.max(1, Number(bookForm.travellers) || 1);
    const amount = Math.max(0, Number(bookForm.sellPrice) || 0);
    if (amount <= 0) {
      notify("Enter a trip price");
      setBookStep(2);
      return;
    }

    const unitCost = travelPackage ? packageUnitCost(travelPackage) : 0;
    const costMultiplier =
      travelPackage?.pricingBasis === "Per Group"
        ? 1
        : travelPackage?.pricingBasis === "Per Couple"
          ? Math.max(1, Math.ceil(travellersCount / 2))
          : travellersCount;
    const costTotal = unitCost > 0 ? unitCost * costMultiplier : 0;
    const leadId = nextScopedId(
      "LD",
      leads.map((item) => item.id),
      3,
    );
    const quoteId = nextScopedId(
      "QT",
      quotes.map((item) => item.id),
      3,
    );
    const bookingId = nextScopedId(
      "SH",
      bookings.map((item) => item.id),
      4,
    );
    const travelLabel = tripDateLabel(bookForm.travelDate || todayIsoDate());
    const advanceRaw = bookForm.collectNow ? Math.max(0, Number(bookForm.advance) || 0) : 0;
    const advance = Math.min(amount, advanceRaw);
    const paidStatus = deriveBookingStatus(amount, advance);

    const preparedMembers = bookForm.members
      .map((member, index) => ({
        ...member,
        name: member.name.trim() || (index === 0 ? name : ""),
        phone: member.phone || (index === 0 ? bookForm.phone.trim() : ""),
        email: member.email || (index === 0 ? bookForm.email.trim() : ""),
      }))
      .filter((member) => member.name.length > 0);

    const lead: Lead = {
      id: leadId,
      name,
      email: bookForm.email.trim(),
      phone: bookForm.phone.trim(),
      destination: destinationCountry,
      budget: amount,
      travellers: travellersCount,
      source: "Walk-in",
      status: "Won",
      notes: `Booked via quick Book a Trip · ${travelPackage?.title ?? destinationCity}`,
      createdAt: todayLabel(),
      followUp: "—",
      quoteId,
      bookingId,
      ...(bookForm.customerId ? { customerId: bookForm.customerId } : {}),
    };

    const quote: Quote = {
      id: quoteId,
      leadId,
      customerName: name,
      email: bookForm.email.trim(),
      phone: bookForm.phone.trim(),
      destination: destinationCountry,
      travellers: travellersCount,
      travelDate: travelLabel,
      tripTitle: travelPackage?.title ?? `Trip to ${destinationCity}`,
      sellingPrice: amount,
      costTotal,
      status: "Accepted",
      notes: "Created from quick booking wizard.",
      createdAt: todayLabel(),
      bookingId,
    };

    const booking: Booking = {
      id: bookingId,
      customer: name,
      initials: initials(name),
      destination: destinationCity,
      travelDate: travelLabel,
      travellers: travellersCount,
      amount,
      paid: advance,
      status: paidStatus,
      leadId,
      quoteId,
      requiredDocs:
        bookForm.requiredDocs.length > 0 ? bookForm.requiredDocs : [...DEFAULT_REQUIRED_DOCS],
    };

    const {
      customers: nextCustomers,
      customerId,
      members: savedVaultMembers,
    } = upsertCustomerFromLead(customers, lead, booking, {
      dob: bookForm.dob.trim() || undefined,
      nationality: bookForm.nationality.trim() || undefined,
      city: bookForm.city.trim() || undefined,
      address: bookForm.address.trim() || undefined,
      emergencyContact: bookForm.emergencyContact.trim() || undefined,
      members: preparedMembers,
    });

    const selectedDraftIds = new Set(bookForm.selectedMemberIds);
    const selectedMembers = preparedMembers.filter((member) => selectedDraftIds.has(member.id));
    const resolvedMemberIds = selectedMembers
      .map((selected) => {
        const matched = savedVaultMembers.find(
          (saved) =>
            saved.id === selected.id ||
            (saved.name.trim().toLowerCase() === selected.name.trim().toLowerCase() &&
              saved.relation.trim().toLowerCase() === selected.relation.trim().toLowerCase()),
        );
        return matched?.id;
      })
      .filter((id): id is string => Boolean(id));

    const linkedBooking: Booking = {
      ...booking,
      customerId,
      memberIds:
        resolvedMemberIds.length > 0
          ? resolvedMemberIds
          : savedVaultMembers.slice(0, travellersCount).map((member) => member.id),
    };
    const linkedLead = { ...lead, customerId };

    setLeads((current) => [linkedLead, ...current]);
    setQuotes((current) => [quote, ...current]);

    if (advance > 0) {
      const targetAccountId =
        accounts.some((account) => account.id === bookForm.accountId)
          ? bookForm.accountId
          : (accounts[0]?.id ?? "");
      if (!targetAccountId) {
        notify("Create an account in Accounts before collecting advance");
        setBookStep(3);
        return;
      }
      const ledgerResult = saveBookingPaymentLedger({
        booking: { ...linkedBooking, paid: 0, status: "Awaiting payment" },
        payments,
        accounts,
        accountTransactions,
        customers: nextCustomers,
        input: {
          amount: advance,
          accountId: targetAccountId,
          method: bookForm.paymentMethod,
          note: "Advance collected at booking",
          paidAt: todayLabel(),
        },
      });
      setBookings((current) => [
        { ...linkedBooking, ...ledgerResult.bookingUpdate },
        ...current,
      ]);
      setPayments(ledgerResult.payments);
      setAccountTransactions(ledgerResult.accountTransactions);
      setAccounts(ledgerResult.accounts);
      setCustomers(nextCustomers);
    } else {
      setBookings((current) => [linkedBooking, ...current]);
      setCustomers(nextCustomers);
    }

    const resetMembers = buildInitialBookMembers("", "", "");
    setBookForm({
      ...emptyBookForm,
      travelDate: todayIsoDate(),
      accountId: accounts[0]?.id ?? "",
      members: resetMembers,
      selectedMemberIds: resetMembers.map((member) => member.id),
    });
    setBookStep(1);
    setModal(null);
    chooseSection("Bookings");
    notify(
      advance >= amount
        ? `Booking ${bookingId} confirmed`
        : `Booking ${bookingId} created${advance > 0 ? ` · ${formatCurrency(advance)} collected` : ""}`,
    );
  };

  const openPaymentModal = (booking: Booking, payment?: Payment) => {
    const fallbackAccountId = accounts[0]?.id ?? "";
    if (payment) {
      const resolvedAccountId =
        payment.accountId && accounts.some((account) => account.id === payment.accountId)
          ? payment.accountId
          : fallbackAccountId;
      setEditingPayment(payment);
      setPaymentBookingId(booking.id);
      setPaymentForm({
        amount: String(payment.amount),
        accountId: resolvedAccountId,
        method: payment.method,
        note: payment.note,
      });
      setModal("payment");
      return;
    }

    const remaining = Math.max(booking.amount - booking.paid, 0);
    setEditingPayment(null);
    setPaymentBookingId(booking.id);
    setPaymentForm({
      amount: remaining > 0 ? String(remaining) : "",
      accountId: fallbackAccountId,
      method: "UPI",
      note: "",
    });
    setModal("payment");
  };

  const saveLead = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = leadForm.name.trim();
    const destination = leadForm.destination.trim();
    if (!name || !destination) {
      notify("Name and destination are required");
      return;
    }
    const adults = Math.max(1, Number(leadForm.adults) || 1);
    const children = Math.max(0, Number(leadForm.children) || 0);
    const infants = Math.max(0, Number(leadForm.infants) || 0);
    const travellersCount = Math.max(1, adults + children + infants);
    const nightsCount = Math.max(0, Number(leadForm.nights) || 0);
    const nextStatus = editingLead ? leadForm.status : "New";

    const lead: Lead = {
      id:
        editingLead?.id ??
        nextScopedId(
          "LD",
          leads.map((item) => item.id),
          3,
        ),
      name,
      email: leadForm.email.trim(),
      phone: leadForm.phone.trim(),
      ...(leadForm.whatsapp.trim() ? { whatsapp: leadForm.whatsapp.trim() } : {}),
      ...(leadForm.city.trim() ? { city: leadForm.city.trim() } : {}),
      ...(leadForm.company.trim() ? { company: leadForm.company.trim() } : {}),
      destination,
      ...(leadForm.departureCity.trim() ? { departureCity: leadForm.departureCity.trim() } : {}),
      ...(leadForm.tripType ? { tripType: leadForm.tripType } : {}),
      ...(leadForm.packageId ? { packageId: leadForm.packageId } : {}),
      ...(leadForm.travelDate ? { travelDate: tripDateLabel(leadForm.travelDate) } : {}),
      ...(leadForm.returnDate ? { returnDate: tripDateLabel(leadForm.returnDate) } : {}),
      ...(nightsCount > 0 ? { nights: nightsCount } : {}),
      budget: Math.max(0, Number(leadForm.budget) || 0),
      budgetType: leadForm.budgetType,
      travellers: travellersCount,
      adults,
      children,
      infants,
      ...(leadForm.hotelCategory ? { hotelCategory: leadForm.hotelCategory } : {}),
      ...(leadForm.mealPlan ? { mealPlan: leadForm.mealPlan } : {}),
      ...(leadForm.visaRequired ? { visaRequired: leadForm.visaRequired } : {}),
      ...(leadForm.flightRequired ? { flightRequired: leadForm.flightRequired } : {}),
      source: leadForm.source,
      priority: leadForm.priority,
      ...(leadForm.assignedTo.trim() ? { assignedTo: leadForm.assignedTo.trim() } : {}),
      status: nextStatus,
      ...(nextStatus === "Lost" && leadForm.lostReason.trim()
        ? { lostReason: leadForm.lostReason.trim() }
        : {}),
      notes: leadForm.notes.trim(),
      ...(editingLead?.followUps?.length ? { followUps: editingLead.followUps } : {}),
      createdAt: editingLead?.createdAt ?? todayLabel(),
      followUp: leadForm.followUp ? tripDateLabel(leadForm.followUp) : "—",
      ...(leadForm.followUp && leadForm.followUpTime
        ? { followUpTime: leadForm.followUpTime }
        : {}),
      ...(leadForm.followUp ? { followUpType: leadForm.followUpType } : {}),
      ...(editingLead?.quoteId ? { quoteId: editingLead.quoteId } : {}),
      ...(editingLead?.bookingId ? { bookingId: editingLead.bookingId } : {}),
      ...(editingLead?.customerId ? { customerId: editingLead.customerId } : {}),
    };
    setLeads((current) =>
      editingLead
        ? current.map((item) => (item.id === editingLead.id ? lead : item))
        : [lead, ...current],
    );
    setEditingLead(null);
    setModal(null);
    notify(editingLead ? `Lead ${lead.id} updated` : "Lead captured");
  };

  const openView = (target: NonNullable<ViewTarget>) => {
    setViewTarget(target);
    setModal("view");
  };

  const openEditBooking = (booking: Booking) => {
    setEditingBooking(booking);
    setBookingEditForm({
      customer: booking.customer,
      destination: booking.destination,
      travelDate: toIsoDateInput(booking.travelDate),
      travellers: String(booking.travellers),
      amount: String(booking.amount),
      isClosed: booking.status === "Closed",
    });
    setModal("bookingEdit");
  };

  const saveBookingEdit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingBooking) return;
    const customer = bookingEditForm.customer.trim();
    const destination = bookingEditForm.destination.trim();
    if (!customer || !destination) {
      notify("Customer and destination are required");
      return;
    }
    const nextAmount = Math.max(editingBooking.paid, Math.max(0, Number(bookingEditForm.amount) || 0));
    const nextTravellers = Math.max(1, Number(bookingEditForm.travellers) || 1);
    const nextTravelDate = bookingEditForm.travelDate
      ? tripDateLabel(bookingEditForm.travelDate)
      : editingBooking.travelDate;
    const nextStatus = deriveBookingStatus(
      nextAmount,
      editingBooking.paid,
      bookingEditForm.isClosed,
    );
    const amountDelta = nextAmount - editingBooking.amount;

    setBookings((current) =>
      current.map((item) =>
        item.id === editingBooking.id
          ? {
              ...item,
              customer,
              initials: initials(customer),
              destination,
              travelDate: nextTravelDate,
              travellers: nextTravellers,
              amount: nextAmount,
              status: nextStatus,
              ...(bookingEditForm.isClosed
                ? { closedAt: item.closedAt ?? todayLabel() }
                : {}),
            }
          : item,
      ),
    );

    if (editingBooking.customerId && amountDelta !== 0) {
      setCustomers((current) =>
        current.map((cust) =>
          cust.id === editingBooking.customerId
            ? { ...cust, spent: Math.max(0, cust.spent + amountDelta) }
            : cust,
        ),
      );
    }

    if (editingBooking.quoteId) {
      setQuotes((current) =>
        current.map((quote) =>
          quote.id === editingBooking.quoteId
            ? {
                ...quote,
                customerName: customer,
                destination,
                travelDate: nextTravelDate,
                travellers: nextTravellers,
                sellingPrice: nextAmount,
              }
            : quote,
        ),
      );
    }

    const updatedId = editingBooking.id;
    setEditingBooking(null);
    setModal(null);
    notify(`Booking ${updatedId} updated`);
  };

  const openEditQuote = (quote: Quote) => {
    setEditingQuote(quote);
    setQuoteEditForm({
      tripTitle: quote.tripTitle,
      customerName: quote.customerName,
      email: quote.email,
      phone: quote.phone,
      destination: quote.destination,
      travelDate: toIsoDateInput(quote.travelDate),
      travellers: String(quote.travellers),
      sellingPrice: String(quote.sellingPrice),
      costTotal: String(quote.costTotal),
      status: quote.status,
      notes: quote.notes,
    });
    setModal("quoteEdit");
  };

  const saveQuoteEdit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingQuote) return;
    const customerName = quoteEditForm.customerName.trim();
    const destination = quoteEditForm.destination.trim();
    const tripTitleVal = quoteEditForm.tripTitle.trim() || `Trip to ${destination}`;
    if (!customerName || !destination) {
      notify("Client name and destination are required");
      return;
    }

    const updatedQuote: Quote = {
      ...editingQuote,
      tripTitle: tripTitleVal,
      customerName,
      email: quoteEditForm.email.trim(),
      phone: quoteEditForm.phone.trim(),
      destination,
      travelDate: quoteEditForm.travelDate
        ? tripDateLabel(quoteEditForm.travelDate)
        : editingQuote.travelDate,
      travellers: Math.max(1, Number(quoteEditForm.travellers) || 1),
      sellingPrice: Math.max(0, Number(quoteEditForm.sellingPrice) || 0),
      costTotal: Math.max(0, Number(quoteEditForm.costTotal) || 0),
      status: quoteEditForm.status,
      notes: quoteEditForm.notes.trim(),
    };

    setQuotes((current) =>
      current.map((item) => (item.id === editingQuote.id ? updatedQuote : item)),
    );
    const updatedId = editingQuote.id;
    setEditingQuote(null);
    setModal(null);
    notify(`Quote ${updatedId} updated`);
  };

  const openEditDestination = (destination: Destination) => {
    setDestinationEditForm({
      originalCountry: destination.country,
      country: destination.country,
      city: destination.city,
    });
    setModal("destinationEdit");
  };

  const saveDestinationEdit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const orig = destinationEditForm.originalCountry.trim().toLowerCase();
    const nextCountry = destinationEditForm.country.trim();
    const nextCity = destinationEditForm.city.trim() || nextCountry;
    if (!orig || !nextCountry) {
      notify("Destination name is required");
      return;
    }

    setPackages((current) =>
      current.map((pkg) =>
        pkg.country.trim().toLowerCase() === orig
          ? {
              ...pkg,
              country: nextCountry,
              image: packageImageFromKey(undefined, nextCountry),
            }
          : pkg,
      ),
    );
    setVendors((current) =>
      current.map((vendor) =>
        vendor.country.trim().toLowerCase() === orig ||
        vendor.city.trim().toLowerCase() === orig
          ? { ...vendor, country: nextCountry, city: nextCity }
          : vendor,
      ),
    );
    if (selectedCountry.trim().toLowerCase() === orig) {
      setSelectedCountry(nextCountry);
    }
    setModal(null);
    notify(`Destination updated to ${nextCountry}`);
  };

  const requestDelete = (target: NonNullable<DeleteTarget>) => {
    if (target.kind === "destination") {
      const dest = dbDestinations.find(
        (item) => item.country.toLowerCase() === target.country.toLowerCase(),
      );
      if (dest && dest.bookingCount > 0) {
        notify(
          `Cannot delete ${dest.country} while ${dest.bookingCount} active ${dest.bookingCount === 1 ? "booking exists" : "bookings exist"}`,
        );
        return;
      }
    }
    if (target.kind === "account") {
      const targetAccount = accounts.find((account) => account.id === target.id);
      const cashAccountCount = accounts.filter((account) => account.type === "Cash").length;
      if (targetAccount?.type === "Cash" && cashAccountCount <= 1) {
        notify("Default cash account cannot be deleted");
        return;
      }
      if (accounts.length <= 1) {
        notify("Keep at least one account");
        return;
      }
      const hasLinkedPayments = accountTransactions.some(
        (txn) => txn.accountId === target.id && Boolean(txn.paymentId),
      );
      if (hasLinkedPayments) {
        notify("Account has linked booking payments — edit or delete those payments first");
        return;
      }
    }
    setDeleteTarget(target);
    setModal("confirmDelete");
  };

  const executeDelete = () => {
    if (!deleteTarget) return;

    switch (deleteTarget.kind) {
      case "booking": {
        const targetBooking = bookings.find((item) => item.id === deleteTarget.id);
        if (targetBooking) {
          const bookingPayments = paymentsForBooking(payments, targetBooking.id);
          let nextPayments = payments;
          let nextAccounts = accounts;
          let nextTransactions = accountTransactions;
          let nextCustomers = customers;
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

          setPayments(nextPayments);
          setAccounts(nextAccounts);
          setAccountTransactions(nextTransactions);
          setCustomers(nextCustomers);
          setBookings((current) => current.filter((item) => item.id !== targetBooking.id));
          setLeads((current) =>
            current.map((lead) => {
              if (lead.bookingId !== targetBooking.id) return lead;
              const { bookingId: _removed, ...rest } = lead;
              return rest;
            }),
          );
          setQuotes((current) =>
            current.map((quote) => {
              if (quote.bookingId !== targetBooking.id) return quote;
              const { bookingId: _removed, ...rest } = quote;
              return rest;
            }),
          );
        }
        notify(`Booking ${deleteTarget.id} deleted`);
        break;
      }
      case "lead": {
        setLeads((current) => current.filter((item) => item.id !== deleteTarget.id));
        if (activeLeadId === deleteTarget.id) setActiveLeadId(null);
        notify(`Lead ${deleteTarget.id} deleted`);
        break;
      }
      case "customer": {
        setCustomers((current) => current.filter((item) => item.id !== deleteTarget.id));
        setBookings((current) =>
          current.map((booking) => {
            if (booking.customerId !== deleteTarget.id) return booking;
            const { customerId: _cid, memberIds: _mids, ...rest } = booking;
            return rest;
          }),
        );
        setLeads((current) =>
          current.map((lead) => {
            if (lead.customerId !== deleteTarget.id) return lead;
            const { customerId: _cid, ...rest } = lead;
            return rest;
          }),
        );
        notify(`Customer ${deleteTarget.label} deleted`);
        break;
      }
      case "quote": {
        setQuotes((current) => current.filter((item) => item.id !== deleteTarget.id));
        setLeads((current) =>
          current.map((lead) => {
            if (lead.quoteId !== deleteTarget.id) return lead;
            const { quoteId: _qid, ...rest } = lead;
            return rest;
          }),
        );
        if (activeQuoteId === deleteTarget.id) setActiveQuoteId(null);
        notify(`Quote ${deleteTarget.id} deleted`);
        break;
      }
      case "package": {
        setPackages((current) => current.filter((item) => item.id !== deleteTarget.id));
        if (bookForm.packageId === deleteTarget.id) {
          setBookForm((current) => ({ ...current, packageId: "" }));
        }
        notify(`Package ${deleteTarget.id} deleted`);
        break;
      }
      case "vendor": {
        setVendors((current) => current.filter((item) => item.id !== deleteTarget.id));
        if (selectedVendorId === deleteTarget.id) setSelectedVendorId("");
        notify(`Vendor ${deleteTarget.label} deleted`);
        break;
      }
      case "destination": {
        const key = deleteTarget.country.trim().toLowerCase();
        setPackages((current) =>
          current.filter((pkg) => pkg.country.trim().toLowerCase() !== key),
        );
        setVendors((current) =>
          current.filter(
            (vendor) =>
              vendor.country.trim().toLowerCase() !== key &&
              vendor.city.trim().toLowerCase() !== key,
          ),
        );
        if (selectedCountry.trim().toLowerCase() === key) setSelectedCountry("");
        notify(`Destination ${deleteTarget.country} removed`);
        break;
      }
      case "account": {
        const nextTransactions = accountTransactions.filter(
          (txn) => txn.accountId !== deleteTarget.id,
        );
        const remainingAccounts = ensureDefaultCashAccount(
          accounts.filter((item) => item.id !== deleteTarget.id),
          nextTransactions,
          todayLabel(),
        );
        setAccountTransactions(nextTransactions);
        setAccounts(syncAccountBalances(remainingAccounts, nextTransactions));
        notify(`Account ${deleteTarget.label} deleted`);
        break;
      }
      case "transaction": {
        deleteAccountTransaction(deleteTarget.id);
        break;
      }
    }

    setDeleteTarget(null);
    setModal(null);
  };

  const advanceLead = (leadId: string) => {
    setLeads((current) =>
      current.map((lead) => {
        if (lead.id !== leadId) return lead;
        return { ...lead, status: nextLeadStatus(lead.status) };
      }),
    );
    notify("Lead stage updated");
  };

  const markLeadLost = (leadId: string) => {
    setLeads((current) =>
      current.map((lead) => (lead.id === leadId ? { ...lead, status: "Lost", followUp: "—" } : lead)),
    );
    notify("Lead marked as lost");
  };

  const openLeadInTripBuilder = (lead: Lead) => {
    const matched = dbDestinations.find(
      (destination) =>
        destination.country.toLowerCase() === lead.destination.toLowerCase() ||
        destination.city.toLowerCase() === lead.destination.toLowerCase(),
    );
    chooseDestination(matched ?? lead.destination);
    setActiveLeadId(lead.id);
    setActiveQuoteId(lead.quoteId ?? null);
    setTravellerName(lead.name);
    setTravellerEmail(lead.email);
    setTravellerPhone(lead.phone);
    setTravellers(lead.travellers);
    const isoTravel = toIsoDateInput(lead.travelDate ?? "");
    if (isoTravel) setTravelDate(isoTravel);
    setSellingPrice(lead.budget);
    setTripTitle(`${matched?.city ?? lead.destination} proposal for ${lead.name.split(" ")[0]}`);
    if (lead.status === "New" || lead.status === "Contacted" || lead.status === "Qualified") {
      setLeads((current) =>
        current.map((item) =>
          item.id === lead.id && item.status !== "Lost" && item.status !== "Won"
            ? { ...item, status: "Qualified" }
            : item,
        ),
      );
    }
    chooseSection("Custom Trip Builder");
    notify(`${lead.name} loaded into trip costing`);
  };

  const openQuoteInTripBuilder = (quote: Quote) => {
    const lead = leads.find((item) => item.id === quote.leadId);
    const matched = dbDestinations.find(
      (destination) =>
        destination.country.toLowerCase() === quote.destination.toLowerCase() ||
        destination.city.toLowerCase() === quote.destination.toLowerCase(),
    );
    chooseDestination(matched ?? quote.destination);
    setActiveLeadId(quote.leadId);
    setActiveQuoteId(quote.id);
    setTravellerName(quote.customerName);
    setTravellerEmail(quote.email || lead?.email || "");
    setTravellerPhone(quote.phone || lead?.phone || "");
    setTravellers(quote.travellers);
    setSellingPrice(quote.sellingPrice);
    setTripTitle(quote.tripTitle);
    chooseSection("Custom Trip Builder");
    notify(`${quote.id} opened for costing`);
  };

  const saveQuoteFromTrip = (status: QuoteStatus = "Draft") => {
    const destination = selectedCountry.trim() || activeDestination?.country || "";
    if (!destination) {
      notify("Enter a destination");
      return;
    }
    const name = travellerName.trim() || activeLead?.name || "New traveller";
    const leadId =
      activeLeadId ??
      nextScopedId(
        "LD",
        leads.map((item) => item.id),
        3,
      );
    if (!activeLeadId) {
      const orphanLead: Lead = {
        id: leadId,
        name,
        email: travellerEmail.trim(),
        phone: travellerPhone.trim(),
        destination,
        budget: totals.packageAmount,
        travellers,
        source: "Walk-in",
        status: status === "Sent" ? "Proposal sent" : "Qualified",
        notes: "Created from trip builder.",
        createdAt: todayLabel(),
        followUp: "—",
      };
      setLeads((current) => [orphanLead, ...current]);
      setActiveLeadId(leadId);
    }

    const quoteId =
      activeQuoteId ??
      nextScopedId(
        "QT",
        quotes.map((item) => item.id),
        3,
      );
    const quotePayload: Quote = {
      id: quoteId,
      leadId,
      customerName: name,
      email: travellerEmail.trim() || activeLead?.email || "",
      phone: travellerPhone.trim() || activeLead?.phone || "",
      destination,
      travellers,
      travelDate: tripDateLabel(travelDate),
      tripTitle: tripTitle || `Trip to ${destination}`,
      sellingPrice: totals.packageAmount,
      costTotal: totals.totalExpenses,
      status,
      notes: status === "Sent" ? "Proposal sent to client." : "Draft quote saved from trip costing.",
      createdAt: activeQuote?.createdAt ?? todayLabel(),
      ...(activeQuote?.bookingId ? { bookingId: activeQuote.bookingId } : {}),
    };

    setQuotes((current) => {
      const exists = current.some((quote) => quote.id === quoteId);
      return exists
        ? current.map((quote) => (quote.id === quoteId ? quotePayload : quote))
        : [quotePayload, ...current];
    });
    setActiveQuoteId(quoteId);
    setLeads((current) =>
      current.map((lead) =>
        lead.id === leadId
          ? {
              ...lead,
              quoteId,
              status:
                lead.status === "Won" || lead.status === "Lost"
                  ? lead.status
                  : status === "Sent"
                    ? "Proposal sent"
                    : lead.status === "New" || lead.status === "Contacted"
                      ? "Qualified"
                      : lead.status,
            }
          : lead,
      ),
    );
    notify(status === "Sent" ? "Quote sent · lead marked Proposal sent" : "Draft quote saved");
    if (status === "Sent") chooseSection("Quotes");
  };

  const acceptQuote = (quote: Quote) => {
    if (quote.status === "Accepted" && quote.bookingId) {
      chooseSection("Bookings");
      notify("Quote already converted");
      return;
    }
    const lead =
      leads.find((item) => item.id === quote.leadId) ??
      ({
        id: quote.leadId,
        name: quote.customerName,
        email: quote.email,
        phone: quote.phone,
        destination: quote.destination,
        budget: quote.sellingPrice,
        travellers: quote.travellers,
        source: "Walk-in" as LeadSource,
        status: "Proposal sent" as LeadStatus,
        notes: "",
        createdAt: todayLabel(),
        followUp: "—",
      } satisfies Lead);

    const bookingId = nextScopedId(
      "SH",
      bookings.map((item) => item.id),
      4,
    );
    const matchedVendor = vendors.find(
      (vendor) => vendor.country.toLowerCase() === quote.destination.toLowerCase(),
    );
    const booking: Booking = {
      id: bookingId,
      customer: quote.customerName,
      initials: initials(quote.customerName),
      destination: quote.destination.includes(",")
        ? quote.destination
        : matchedVendor?.city || quote.destination,
      travelDate: quote.travelDate,
      travellers: quote.travellers,
      amount: quote.sellingPrice,
      paid: 0,
      status: "Awaiting payment",
      leadId: quote.leadId,
      quoteId: quote.id,
    };

    const {
      customers: nextCustomers,
      customerId,
      members: savedMembers,
    } = upsertCustomerFromLead(
      customers,
      lead,
      booking,
    );
    const linkedBooking: Booking = {
      ...booking,
      customerId,
      memberIds: savedMembers.slice(0, booking.travellers).map((member) => member.id),
      requiredDocs: [...DEFAULT_REQUIRED_DOCS],
    };

    setCustomers(nextCustomers);
    setBookings((current) => [linkedBooking, ...current]);
    setQuotes((current) =>
      current.map((item) =>
        item.id === quote.id ? { ...item, status: "Accepted", bookingId } : item,
      ),
    );
    setLeads((current) => {
      const exists = current.some((item) => item.id === lead.id);
      const updated = {
        ...lead,
        status: "Won" as LeadStatus,
        quoteId: quote.id,
        bookingId,
        customerId,
        followUp: "—",
      };
      return exists
        ? current.map((item) => (item.id === lead.id ? updated : item))
        : [updated, ...current];
    });
    setActiveLeadId(quote.leadId);
    setActiveQuoteId(quote.id);
    chooseSection("Bookings");
    notify(`${quote.id} accepted · booking ${bookingId} created`);
  };

  const declineQuote = (quoteId: string) => {
    setQuotes((current) =>
      current.map((quote) => (quote.id === quoteId ? { ...quote, status: "Declined" } : quote)),
    );
    notify("Quote declined");
  };

  const recordPayment = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!paymentBooking) return;

    const accountId = paymentForm.accountId || accounts[0]?.id;
    const selectedAccount = accounts.find((account) => account.id === accountId);
    if (!selectedAccount) {
      notify("Select an account from Accounts");
      return;
    }

    const amount = Math.max(0, Number(paymentForm.amount) || 0);
    if (amount <= 0) {
      notify("Enter a payment amount");
      return;
    }

    const maxAllowed = maxEditablePaymentAmount(
      paymentBooking,
      payments,
      editingPayment?.id,
    );
    if (maxAllowed <= 0) {
      notify("Booking is already fully paid");
      return;
    }

    const result = saveBookingPaymentLedger({
      booking: paymentBooking,
      payments,
      accounts,
      accountTransactions,
      customers,
      input: {
        ...(editingPayment ? { paymentId: editingPayment.id } : {}),
        amount,
        accountId: selectedAccount.id,
        method: paymentForm.method,
        note: paymentForm.note,
        paidAt: todayLabel(),
      },
    });

    setPayments(result.payments);
    setBookings((current) =>
      current.map((booking) =>
        booking.id === paymentBooking.id
          ? { ...booking, ...result.bookingUpdate }
          : booking,
      ),
    );
    setAccountTransactions(result.accountTransactions);
    setAccounts(result.accounts);
    setCustomers(result.customers);
    setExpandedBookingIds((current) => ({ ...current, [paymentBooking.id]: true }));
    closeModal();
    notify(
      result.isEdit
        ? `Payment updated · ${selectedAccount.name} synced`
        : result.bookingUpdate.status === "Confirmed"
          ? `Payment recorded to ${selectedAccount.name} · ${paymentBooking.id} confirmed`
          : `Payment of ${formatCurrency(result.payment.amount)} recorded to ${selectedAccount.name}`,
    );
  };

  const deleteBookingPayment = (booking: Booking, payment: Payment) => {
    const result = deleteBookingPaymentLedger({
      booking,
      paymentId: payment.id,
      payments,
      accounts,
      accountTransactions,
      customers,
    });

    if (!result.deletedPayment) return;

    setPayments(result.payments);
    setBookings((current) =>
      current.map((item) =>
        item.id === booking.id ? { ...item, ...result.bookingUpdate } : item,
      ),
    );
    setAccountTransactions(result.accountTransactions);
    setAccounts(result.accounts);
    setCustomers(result.customers);
    if (editingPayment?.id === payment.id) {
      closeModal();
    }
    const accountLabel = payment.accountId
      ? (accountNameById[payment.accountId] ?? "account")
      : "booking";
    notify(`Payment ${payment.id} deleted · ${formatCurrency(payment.amount)} reversed from ${accountLabel}`);
  };

  const closeBooking = (bookingId: string) => {
    setBookings((current) =>
      current.map((booking) =>
        booking.id === bookingId
          ? {
              ...booking,
              status: "Closed",
              closedAt: todayLabel(),
            }
          : booking,
      ),
    );
    notify("Booking closed");
  };

  const addBooking = () => {
    const destination = selectedCountry.trim() || activeDestination?.country || "";
    if (!destination) {
      notify("Enter a destination");
      return;
    }
    const name = travellerName.trim() || activeLead?.name || "New traveller";
    const leadId =
      activeLeadId ??
      nextScopedId(
        "LD",
        leads.map((item) => item.id),
        3,
      );
    const quoteId =
      activeQuoteId ??
      nextScopedId(
        "QT",
        quotes.map((item) => item.id),
        3,
      );

    if (!activeLeadId) {
      const orphanLead: Lead = {
        id: leadId,
        name,
        email: travellerEmail.trim(),
        phone: travellerPhone.trim(),
        destination,
        budget: totals.packageAmount,
        travellers,
        source: "Walk-in",
        status: "Proposal sent",
        notes: "Created from trip builder.",
        createdAt: todayLabel(),
        followUp: "—",
        quoteId,
      };
      setLeads((current) => [orphanLead, ...current]);
      setActiveLeadId(leadId);
    }

    const readyQuote: Quote = {
      id: quoteId,
      leadId,
      customerName: name,
      email: travellerEmail.trim() || activeLead?.email || "",
      phone: travellerPhone.trim() || activeLead?.phone || "",
      destination,
      travellers,
      travelDate: tripDateLabel(travelDate),
      tripTitle: tripTitle || `Trip to ${destination}`,
      sellingPrice: totals.packageAmount,
      costTotal: totals.totalExpenses,
      status: "Sent",
      notes: "Converted from trip builder.",
      createdAt: activeQuote?.createdAt ?? todayLabel(),
      ...(activeQuote?.bookingId ? { bookingId: activeQuote.bookingId } : {}),
    };

    setQuotes((current) => {
      const exists = current.some((quote) => quote.id === quoteId);
      return exists
        ? current.map((quote) => (quote.id === quoteId ? readyQuote : quote))
        : [readyQuote, ...current];
    });
    setActiveQuoteId(quoteId);
    acceptQuote(readyQuote);
  };

  const addItineraryDay = () => {
    setItinerary((current) => [...current, createItineraryDay(current.length + 1)]);
  };

  const exportBookings = () => {
    const rows = [
      [
        "Booking",
        "Customer",
        "Destination",
        "Travel date",
        "Travellers",
        "Amount",
        "Paid",
        "Status",
      ],
      ...bookings.map((booking) => [
        booking.id,
        booking.customer,
        booking.destination,
        booking.travelDate,
        String(booking.travellers),
        String(booking.amount),
        String(booking.paid),
        booking.status,
      ]),
    ];
    const csv = rows
      .map((row) => row.map((value) => `"${value.replaceAll('"', '""')}"`).join(","))
      .join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "shiv-bookings.csv";
    link.click();
    URL.revokeObjectURL(url);
    notify("Bookings report downloaded");
  };

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle("dark", next);
  };

  const renderBookTripWizard = () => {
    const pax = Math.max(1, Number(bookForm.travellers) || 1);
    const amount = Math.max(0, Number(bookForm.sellPrice) || 0);
    const advance = bookForm.collectNow
      ? Math.min(amount, Math.max(0, Number(bookForm.advance) || 0))
      : 0;
    const publishedPackages = packages.filter((item) => item.status === "Published");
    const bookMembers =
      bookForm.members.length > 0
        ? bookForm.members
        : buildInitialBookMembers(bookForm.name, bookForm.phone, bookForm.email);
    const selectedSet = new Set(bookForm.selectedMemberIds);
    const activeBookMemberCount = bookMembers.filter((member) =>
      selectedSet.has(member.id),
    ).length;

    const matchedExistingCustomer = !bookForm.customerId
      ? findMatchingCustomer(customers, {
          phone: bookForm.phone,
          email: bookForm.email,
        })
      : undefined;

    const linkedCustomer = bookForm.customerId
      ? customers.find((customer) => customer.id === bookForm.customerId)
      : undefined;

    const bookSearchTrimmed = bookCustomerSearch.trim().toLowerCase();
    const filteredBookCustomers = bookSearchTrimmed
      ? customers.filter((customer) =>
          `${customer.name} ${customer.phone} ${customer.email}`
            .toLowerCase()
            .includes(bookSearchTrimmed),
        )
      : customers.slice(0, 5);

    const bookProgress = getBookingDocsProgress(
      {
        travellers: pax,
        memberIds: bookForm.selectedMemberIds,
        requiredDocs: bookForm.requiredDocs,
      },
      { members: bookMembers },
    );

    const toggleBookMemberSelection = (memberId: string) => {
      setBookForm((current) => {
        const currentSelected = current.selectedMemberIds;
        const exists = currentSelected.includes(memberId);
        const nextSelected = exists
          ? currentSelected.filter((id) => id !== memberId)
          : [...currentSelected, memberId];
        const nextPax = Math.max(1, nextSelected.length || Number(current.travellers) || 1);
        const unit = selectedBookPackage?.price ?? 0;
        return {
          ...current,
          selectedMemberIds: nextSelected,
          travellers: String(nextPax),
          sellPrice: unit > 0 ? String(unit * nextPax) : current.sellPrice,
        };
      });
    };

    return (
      <div className="wizard-shell">
        <div className="wizard-steps" aria-label="Booking steps">
          {[
            { step: 1 as const, label: "Customer" },
            { step: 2 as const, label: "Trip & price" },
            { step: 3 as const, label: "Confirm" },
          ].map((item) => (
            <button
              key={item.step}
              type="button"
              className="wizard-step"
              data-active={bookStep === item.step}
              data-done={bookStep > item.step}
              onClick={() => setBookStep(item.step)}
            >
              <span className="wizard-step-num">
                {bookStep > item.step ? <Check size={13} /> : item.step}
              </span>
              <span>{item.label}</span>
            </button>
          ))}
        </div>

        <div className="wizard-panel">
          {bookStep === 1 && (
            <>
              <div className="wizard-panel-head">
                <div>
                  <h2>Choose Customer</h2>
                  <span className="muted-copy">
                    Select a saved customer to reuse their details &amp; documents
                  </span>
                </div>
                <div className="row-actions">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setVaultTarget({ mode: "new", selectInBook: true })}
                  >
                    <Plus size={14} /> New Customer &amp; Docs
                  </Button>
                  {linkedCustomer && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        const freshMembers = buildInitialBookMembers("", "", "");
                        setBookForm({
                          ...emptyBookForm,
                          travelDate: todayIsoDate(),
                          accountId: accounts[0]?.id ?? "",
                          members: freshMembers,
                          selectedMemberIds: freshMembers.map((member) => member.id),
                        });
                      }}
                    >
                      Clear
                    </Button>
                  )}
                </div>
              </div>

              {customers.length > 0 && (
                <div className="vault-quick-lookup">
                  <div className="quick-clients" aria-label="Existing clients">
                    <span className="quick-clients-label">Saved clients</span>
                    <input
                      className="field-control vault-lookup-input"
                      value={bookCustomerSearch}
                      onChange={(event) => setBookCustomerSearch(event.target.value)}
                      placeholder="Search by name, phone, or email..."
                    />
                    {filteredBookCustomers.map((customer) => {
                      const stats = countCustomerDocuments(customer);
                      return (
                        <button
                          key={customer.id}
                          type="button"
                          className="quick-client-chip"
                          data-active={bookForm.customerId === customer.id}
                          onClick={() => selectBookCustomer(customer)}
                        >
                          {customer.name}
                          {stats.memberCount > 0 ? ` (${stats.memberCount} pax)` : ""}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {matchedExistingCustomer && (
                <div className="vault-match-banner">
                  <span>
                    Saved client found: <strong>{matchedExistingCustomer.name}</strong> (
                    {matchedExistingCustomer.members?.length ?? 0} saved members)
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => selectBookCustomer(matchedExistingCustomer)}
                  >
                    Choose Customer
                  </Button>
                </div>
              )}

              {linkedCustomer ? (
                <div className="book-selected-customer-card">
                  <div className="book-selected-customer-head">
                    <div>
                      <span className="eyebrow">Selected Customer · {linkedCustomer.id}</span>
                      <h3>{linkedCustomer.name}</h3>
                      <p className="muted-copy">
                        {[linkedCustomer.phone, linkedCustomer.email, linkedCustomer.city]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setVaultTarget({
                          mode: "customer",
                          customerId: linkedCustomer.id,
                          selectInBook: true,
                        })
                      }
                    >
                      <FileText size={13} /> Edit Details &amp; Docs
                    </Button>
                  </div>

                  <div className="book-member-picker">
                    <div className="book-member-picker-head">
                      <span className="eyebrow">
                        Select Travellers for this Trip ({activeBookMemberCount} selected)
                      </span>
                      <span className="muted-copy">Saved docs auto-linked</span>
                    </div>
                    <div className="book-member-chips">
                      {bookMembers.map((member) => {
                        const isSelected = selectedSet.has(member.id);
                        const hasPassport = Boolean(
                          member.passportNumber ||
                            member.documents.some((doc) => doc.type === "Passport"),
                        );
                        const hasAadhar = Boolean(
                          member.aadharNumber ||
                            member.documents.some((doc) => doc.type === "Aadhar"),
                        );
                        return (
                          <button
                            key={member.id}
                            type="button"
                            className="book-member-chip"
                            data-active={isSelected}
                            onClick={() => toggleBookMemberSelection(member.id)}
                          >
                            <span className="book-member-chip-check">
                              {isSelected ? <Check size={12} /> : <Plus size={12} />}
                            </span>
                            <span className="book-member-chip-body">
                              <strong>
                                {member.name} ({member.relation})
                              </strong>
                              <span className="person-subline">
                                {[
                                  hasPassport ? "Passport ✓" : "No Passport",
                                  hasAadhar ? "Aadhar ✓" : "No Aadhar",
                                ].join(" · ")}
                              </span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="form-grid">
                  <label className="field-label">
                    Customer name
                    <input
                      className="field-control"
                      value={bookForm.name}
                      onChange={(event) => {
                        const nextName = event.target.value;
                        setBookForm((current) => {
                          const prevName = current.name;
                          const nextMembers =
                            !current.customerId && current.members.length > 0
                              ? current.members.map((member, index) =>
                                  index === 0 &&
                                  (member.name.trim() === "" || member.name === prevName)
                                    ? { ...member, name: nextName }
                                    : member,
                                )
                              : current.members;
                          return { ...current, name: nextName, members: nextMembers };
                        });
                      }}
                      placeholder="Client full name"
                    />
                  </label>
                  <label className="field-label">
                    Phone
                    <input
                      className="field-control"
                      value={bookForm.phone}
                      onChange={(event) => {
                        const nextPhone = event.target.value;
                        setBookForm((current) => {
                          const prevPhone = current.phone;
                          const nextMembers =
                            !current.customerId && current.members.length > 0
                              ? current.members.map((member, index) =>
                                  index === 0 &&
                                  (member.phone === "" || member.phone === prevPhone)
                                    ? { ...member, phone: nextPhone }
                                    : member,
                                )
                              : current.members;
                          return { ...current, phone: nextPhone, members: nextMembers };
                        });
                      }}
                      placeholder="+91 ..."
                    />
                  </label>
                  <label className="field-label">
                    Email (optional)
                    <input
                      className="field-control"
                      type="email"
                      value={bookForm.email}
                      onChange={(event) => {
                        const nextEmail = event.target.value;
                        setBookForm((current) => {
                          const prevEmail = current.email;
                          const nextMembers =
                            !current.customerId && current.members.length > 0
                              ? current.members.map((member, index) =>
                                  index === 0 &&
                                  (member.email === "" || member.email === prevEmail)
                                    ? { ...member, email: nextEmail }
                                    : member,
                                )
                              : current.members;
                          return { ...current, email: nextEmail, members: nextMembers };
                        });
                      }}
                      placeholder="client@email.com"
                    />
                  </label>
                  <label className="field-label">
                    Travellers
                    <input
                      className="field-control"
                      type="number"
                      min={1}
                      max={20}
                      value={bookForm.travellers}
                      onChange={(event) => {
                        const nextPax = Math.max(1, Number(event.target.value) || 1);
                        const unit = selectedBookPackage?.price ?? 0;
                        setBookForm((current) => ({
                          ...current,
                          travellers: String(nextPax),
                          sellPrice: unit > 0 ? String(unit * nextPax) : current.sellPrice,
                        }));
                      }}
                    />
                  </label>
                </div>
              )}

              <div className="wizard-footer">
                <span className="muted-copy">
                  {linkedCustomer
                    ? `${activeBookMemberCount} members selected · ${bookProgress.readyMembers}/${bookProgress.expectedTravellers} docs ready`
                    : "Tip: Use New Customer & Docs to store passport, Aadhar & family members"}
                </span>
                <Button
                  className="button-hero"
                  onClick={() => {
                    if (!bookForm.name.trim() || !bookForm.phone.trim()) {
                      notify("Choose a customer or enter name and phone");
                      return;
                    }
                    setBookStep(2);
                  }}
                >
                  Next <ArrowRight />
                </Button>
              </div>
            </>
          )}

          {bookStep === 2 && (
            <>
              <div className="wizard-panel-head">
                <h2>Trip</h2>
                <span className="muted-copy">
                  {pax} {pax === 1 ? "traveller" : "travellers"}
                </span>
              </div>
              {publishedPackages.length > 0 ? (
                <div className="wizard-package-grid">
                  {publishedPackages.map((travelPackage) => (
                    <button
                      key={travelPackage.id}
                      type="button"
                      className="wizard-package"
                      data-active={bookForm.packageId === travelPackage.id}
                      onClick={() => syncBookPriceFromPackage(travelPackage.id)}
                    >
                      <img src={travelPackage.image} alt="" />
                      <span>
                        <strong>{travelPackage.title}</strong>
                        <span className="person-subline">
                          {travelPackage.country} · {travelPackage.nights}N
                        </span>
                        <span className="wizard-package-price">
                          {formatCurrency(travelPackage.price)} / person
                        </span>
                      </span>
                      {bookForm.packageId === travelPackage.id && (
                        <span className="wizard-package-check" aria-hidden="true">
                          <Check size={12} />
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="empty-state">
                  No published packages in database yet. Enter destination and price below.
                </div>
              )}
              <div className="form-grid">
                <label className="field-label">
                  Destination
                  <input
                    className="field-control"
                    list="package-destination-options"
                    value={bookForm.destination}
                    onChange={(event) =>
                      setBookForm((current) => ({
                        ...current,
                        destination: event.target.value,
                        packageId: "",
                      }))
                    }
                    placeholder="Enter destination"
                  />
                </label>
                <label className="field-label">
                  Travel date
                  <input
                    className="field-control"
                    type="date"
                    value={bookForm.travelDate}
                    onChange={(event) =>
                      setBookForm((current) => ({ ...current, travelDate: event.target.value }))
                    }
                  />
                </label>
                <label className="field-label">
                  Total trip price (₹)
                  <div className="money-input-wrap">
                    <span>₹</span>
                    <input
                      className="field-control"
                      type="number"
                      min={0}
                      value={bookForm.sellPrice}
                      onChange={(event) =>
                        setBookForm((current) => ({ ...current, sellPrice: event.target.value }))
                      }
                    />
                  </div>
                </label>
              </div>
              <div className="wizard-footer">
                <Button variant="outline" onClick={() => setBookStep(1)}>
                  Back
                </Button>
                <Button
                  className="button-hero"
                  onClick={() => {
                    if (amount <= 0) {
                      notify("Enter a trip price");
                      return;
                    }
                    setBookStep(3);
                  }}
                >
                  Next <ArrowRight />
                </Button>
              </div>
            </>
          )}

          {bookStep === 3 && (
            <>
              <div className="wizard-panel-head">
                <h2>Confirm</h2>
                <span className="muted-copy">Creates Lead + Quote + Booking</span>
              </div>
              <div className="wizard-summary">
                <div>
                  <span className="price-caption">Customer</span>
                  <strong>
                    {bookForm.name} · {bookForm.phone}
                  </strong>
                </div>
                <div>
                  <span className="price-caption">Trip</span>
                  <strong>
                    {selectedBookPackage?.title ?? bookForm.destination} · {pax} pax
                  </strong>
                </div>
                <div>
                  <span className="price-caption">Travel date</span>
                  <strong>{tripDateLabel(bookForm.travelDate)}</strong>
                </div>
                <div>
                  <span className="price-caption">Total</span>
                  <strong>{formatCurrency(amount)}</strong>
                </div>
                <div>
                  <span className="price-caption">Travellers &amp; Docs</span>
                  <strong>
                    {bookProgress.assignedMembers.length} members · {bookProgress.readyMembers}/
                    {bookProgress.expectedTravellers} docs ready
                  </strong>
                </div>
              </div>
              <label className="wizard-check">
                <input
                  type="checkbox"
                  checked={bookForm.collectNow}
                  onChange={(event) =>
                    setBookForm((current) => ({ ...current, collectNow: event.target.checked }))
                  }
                />
                Collect advance now
              </label>
              {bookForm.collectNow && (
                <div className="form-grid">
                  <label className="field-label">
                    Advance amount (₹)
                    <div className="money-input-wrap">
                      <span>₹</span>
                      <input
                        className="field-control"
                        type="number"
                        min={0}
                        max={amount}
                        value={bookForm.advance}
                        onChange={(event) =>
                          setBookForm((current) => ({ ...current, advance: event.target.value }))
                        }
                      />
                    </div>
                  </label>
                  <label className="field-label">
                    Deposit account
                    <select
                      className="field-control"
                      value={
                        accounts.some((account) => account.id === bookForm.accountId)
                          ? bookForm.accountId
                          : (accounts[0]?.id ?? "")
                      }
                      onChange={(event) =>
                        setBookForm((current) => ({
                          ...current,
                          accountId: event.target.value,
                        }))
                      }
                    >
                      {accounts.map((account) => (
                        <option key={account.id} value={account.id}>
                          {account.name} (
                          {account.type === "Bank" ? account.bankName || "Bank" : "Cash"}) ·{" "}
                          {formatCurrency(account.balance)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="field-label">
                    Method
                    <select
                      className="field-control"
                      value={bookForm.paymentMethod}
                      onChange={(event) =>
                        setBookForm((current) => ({
                          ...current,
                          paymentMethod: event.target.value as PaymentMethod,
                        }))
                      }
                    >
                      {paymentMethods.map((method) => (
                        <option key={method}>{method}</option>
                      ))}
                    </select>
                  </label>
                </div>
              )}
              <div className="wizard-footer">
                <Button variant="outline" onClick={() => setBookStep(2)}>
                  Back
                </Button>
                <Button className="button-hero" onClick={completeEasyBooking}>
                  <Check /> Confirm Booking
                </Button>
              </div>
            </>
          )}
        </div>
      </div>
    );
  };

  const renderOverview = () => (
    <OverviewDashboard
      bookings={bookings}
      leads={leads}
      quotes={quotes}
      payments={payments}
      pipeline={pipeline}
      grossSales={grossSales}
      collectedPayments={collectedPayments}
      pendingCustomerPayments={pendingCustomerPayments}
      leadPipelineValue={leadPipelineValue}
      totalCashOnHand={totalCashOnHand}
      pendingVendorSummary={pendingVendorSummary}
      onOpenBookTrip={() => openBookTrip()}
      onNavigate={(target) => chooseSection(target)}
    />
  );

  const renderDestinations = () => (
    <>
      <PageHeading
        title="Destinations"
        action={
          <div className="heading-actions">
            <Button variant="outline" onClick={openNewPackage}>
              <Plus /> Add Package
            </Button>
            <Button className="button-hero" onClick={() => chooseSection("Custom Trip Builder")}>
              <Plus /> Build
            </Button>
          </div>
        }
      />
      <div className="metric-strip metric-strip-quiet" aria-label="Database destination summary">
        <div className="metric-item">
          <span className="metric-label">
            <MapPin size={13} /> Destinations
          </span>
          <strong className="metric-value">
            {String(dbDestinations.length).padStart(2, "0")}
          </strong>
        </div>
        <div className="metric-item">
          <span className="metric-label">
            <Globe2 size={13} /> Packages
          </span>
          <strong className="metric-value">{String(packages.length).padStart(2, "0")}</strong>
        </div>
        <div className="metric-item">
          <span className="metric-label">
            <Building2 size={13} /> Partners
          </span>
          <strong className="metric-value">{String(vendors.length).padStart(2, "0")}</strong>
        </div>
        <div className="metric-item">
          <span className="metric-label">
            <CalendarDays size={13} /> Bookings
          </span>
          <strong className="metric-value">{String(bookings.length).padStart(2, "0")}</strong>
        </div>
      </div>

      {dbDestinations.length === 0 ? (
        <div className="empty-state">
          No destinations in database yet. Create a package or add a vendor partner to see
          destinations here.
        </div>
      ) : (
        <>
          {activeDestination && (
            <section className="atlas-section" aria-label="Selected destination">
              <aside className="atlas-feature">
                <img
                  src={activeDestination.image}
                  alt={`${activeDestination.city}, ${activeDestination.country}`}
                />
                <div className="atlas-feature-copy">
                  <span className="eyebrow">
                    {activeDestination.country} · {activeDestination.packageCount}{" "}
                    {activeDestination.packageCount === 1 ? "package" : "packages"} ·{" "}
                    {activeDestination.vendorCount}{" "}
                    {activeDestination.vendorCount === 1 ? "partner" : "partners"}
                  </span>
                  <h2>{activeDestination.city}</h2>
                  <p>
                    {activeDestination.bookingCount} recorded{" "}
                    {activeDestination.bookingCount === 1 ? "booking" : "bookings"} in database
                  </p>
                  <div className="atlas-feature-meta">
                    <span>
                      {activeDestination.nights > 0
                        ? `${activeDestination.nights} nights program`
                        : "Custom itinerary"}
                    </span>
                    <strong>
                      {activeDestination.price > 0
                        ? `From ${formatCurrency(activeDestination.price)}`
                        : "Custom pricing"}
                    </strong>
                  </div>
                  <Button
                    className="button-hero"
                    onClick={() => {
                      chooseDestination(activeDestination);
                      chooseSection("Custom Trip Builder");
                    }}
                  >
                    Customize Itinerary <ArrowRight />
                  </Button>
                </div>
              </aside>
            </section>
          )}
          <div className="section-heading destination-list-heading">
            <div>
              <span className="eyebrow">Database Directory</span>
              <h2>Destinations</h2>
            </div>
            <span className="muted-copy">
              Derived live from packages, vendors, and bookings in DB
            </span>
          </div>
          <div className="destination-grid">
            {dbDestinations.map((destination) => (
              <article className="destination-card" key={destination.country}>
                <Button
                  variant="ghost"
                  size="sm"
                  className="destination-image"
                  onClick={() => chooseDestination(destination)}
                  aria-label={`Select ${destination.city}`}
                >
                  <img
                    src={destination.image}
                    alt={`${destination.city}, ${destination.country}`}
                  />
                  <span className="image-tag">
                    {destination.packageCount}{" "}
                    {destination.packageCount === 1 ? "pkg" : "pkgs"}
                  </span>
                </Button>
                <div className="destination-card-copy">
                  <div className="destination-card-top">
                    <div>
                      <h3>{destination.city}</h3>
                      <p>
                        {destination.country} · {destination.vendorCount}{" "}
                        {destination.vendorCount === 1 ? "vendor" : "vendors"} ·{" "}
                        {destination.bookingCount}{" "}
                        {destination.bookingCount === 1 ? "booking" : "bookings"}
                      </p>
                    </div>
                    {activeDestination?.country === destination.country && (
                      <BadgeCheck
                        size={18}
                        className="selected-badge"
                        aria-label="Selected destination"
                      />
                    )}
                  </div>
                  <div className="destination-card-footer">
                    <span>
                      <span className="price-caption">
                        {destination.nights > 0
                          ? `Starting · ${destination.nights} nights`
                          : "Custom duration"}
                      </span>
                      <strong className="price-value">
                        {destination.price > 0
                          ? formatCurrency(destination.price)
                          : "Custom"}
                      </strong>
                    </span>
                    <div className="row-actions">
                      <RowCrudIcons
                        label={`destination ${destination.city}`}
                        onView={() => openView({ kind: "destination", country: destination.country })}
                        onEdit={() => openEditDestination(destination)}
                        onDelete={() =>
                          requestDelete({
                            kind: "destination",
                            country: destination.country,
                            label: destination.country,
                            detail: `Remove ${destination.packageCount} package(s) and ${destination.vendorCount} vendor(s) linked to ${destination.country}?`,
                          })
                        }
                      />
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          chooseDestination(destination);
                          chooseSection("Custom Trip Builder");
                        }}
                      >
                        Build <ArrowRight />
                      </Button>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </>
      )}
    </>
  );

  const renderPackages = () => (
    <>
      <PageHeading
        title="Packages"
        action={
          <Button className="button-hero" onClick={openNewPackage}>
            <Plus /> Create Package
          </Button>
        }
      />
      <div className="destination-toolbar">
        <label className="list-search">
          <Search size={15} />
          <input
            aria-label="Search packages"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Find program or package code..."
          />
        </label>
        <span className="muted-copy">
          {filteredPackages.length} signature itineraries available
        </span>
      </div>
      {filteredPackages.length > 0 ? (
        <div className="package-grid">
          {filteredPackages.map((travelPackage) => (
            <article className="package-card" key={travelPackage.id}>
              <div className="package-image">
                <img src={travelPackage.image} alt={travelPackage.country} />
                <span className="image-tag">
                  {travelPackage.id} · {travelPackage.days} days
                </span>
              </div>
              <div className="package-card-copy">
                <div className="package-card-top">
                  <div>
                    <span className="eyebrow">
                      {travelPackage.country} · {travelPackage.nights} nights
                      {travelPackage.category ? ` · ${travelPackage.category}` : ""}
                    </span>
                    <h3>{travelPackage.title}</h3>
                  </div>
                  <StatusPill status={travelPackage.status} />
                </div>
                <div className="package-inclusions">
                  {travelPackage.inclusions.map((inclusion) => (
                    <span className="inclusion-pill" key={inclusion}>
                      <Check size={11} /> {inclusion}
                    </span>
                  ))}
                </div>
                <div className="package-card-footer">
                  <span>
                    <span className="price-caption">
                      {travelPackage.pricingBasis ?? "Per Person"}
                      {packageUnitCost(travelPackage) > 0
                        ? ` · Cost ${formatCurrency(packageUnitCost(travelPackage))}`
                        : " · per itinerary"}
                    </span>
                    <strong className="price-value">{formatCurrency(travelPackage.price)}</strong>
                  </span>
                  <span className="muted-copy">{travelPackage.bookings} confirmed bookings</span>
                </div>
                <div className="package-actions">
                  <RowCrudIcons
                    label={`package ${travelPackage.title}`}
                    onView={() => openView({ kind: "package", id: travelPackage.id })}
                    onEdit={() => openEditPackage(travelPackage)}
                    onDelete={() =>
                      requestDelete({
                        kind: "package",
                        id: travelPackage.id,
                        label: travelPackage.title,
                        detail: `Delete package ${travelPackage.id} (${travelPackage.country})?`,
                      })
                    }
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setPackages((current) =>
                        current.map((item) =>
                          item.id === travelPackage.id
                            ? {
                                ...item,
                                status: item.status === "Published" ? "Draft" : "Published",
                              }
                            : item,
                        ),
                      );
                      notify(
                        travelPackage.status === "Published"
                          ? "Package moved to drafts"
                          : "Package published to active catalogue",
                      );
                    }}
                  >
                    {travelPackage.status === "Published" ? "Unpublish" : "Publish"}{" "}
                    <ArrowUpRight />
                  </Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="empty-state">No packages match that query.</div>
      )}
    </>
  );

  const renderTripBuilder = () => (
    <>
      <PageHeading
        title="Trip Builder"
        action={
          <div className="heading-actions">
            <Button variant="outline" onClick={() => setModal("quote")}>
              <FileText /> Preview
            </Button>
            <Button variant="secondary" onClick={() => saveQuoteFromTrip("Draft")}>
              Save draft
            </Button>
            <Button className="button-hero" onClick={() => saveQuoteFromTrip("Sent")}>
              <Send /> Send
            </Button>
          </div>
        }
      />
      {(activeLead || activeQuote) && (
        <div className="pipeline-context" aria-label="Linked pipeline records">
          {activeLead && (
            <span>
              Lead <strong>{activeLead.id}</strong> · {activeLead.status}
            </span>
          )}
          {activeQuote && (
            <span>
              Quote <strong>{activeQuote.id}</strong> · {activeQuote.status}
            </span>
          )}
        </div>
      )}
      <div className="trip-layout">
        <div className="trip-main">
          <section className="trip-section">
            <div className="trip-section-heading">
              <span className="trip-section-number">01</span>
              <h2>Details</h2>
            </div>
            <div className="form-grid">
              <label className="field-label">
                Title
                <input
                  className="field-control"
                  value={tripTitle}
                  onChange={(event) => setTripTitle(event.target.value)}
                />
              </label>
              <label className="field-label">
                Name
                <input
                  className="field-control"
                  value={travellerName}
                  onChange={(event) => setTravellerName(event.target.value)}
                  placeholder="e.g. Ananya & Arjun Roy"
                />
              </label>
              <label className="field-label">
                Client Email
                <input
                  className="field-control"
                  type="email"
                  value={travellerEmail}
                  onChange={(event) => setTravellerEmail(event.target.value)}
                  placeholder="client@email.com"
                />
              </label>
              <label className="field-label">
                Client Phone
                <input
                  className="field-control"
                  value={travellerPhone}
                  onChange={(event) => setTravellerPhone(event.target.value)}
                  placeholder="+91 ..."
                />
              </label>
              <label className="field-label">
                Destination
                <input
                  className="field-control"
                  list="trip-destination-options"
                  value={selectedCountry}
                  onChange={(event) => {
                    const value = event.target.value;
                    const matched = dbDestinations.find(
                      (item) =>
                        item.country.toLowerCase() === value.trim().toLowerCase() ||
                        item.city.toLowerCase() === value.trim().toLowerCase(),
                    );
                    if (matched) {
                      chooseDestination(matched);
                    } else {
                      setSelectedCountry(value);
                    }
                  }}
                  placeholder="Select or enter destination"
                />
                <datalist id="trip-destination-options">
                  {packageDestinationSuggestions.map((option) => (
                    <option key={option} value={option} />
                  ))}
                </datalist>
              </label>
              <label className="field-label">
                Vendor
                <select
                  className="field-control"
                  disabled={availablePartners.length === 0}
                  value={selectedVendorId}
                  onChange={(event) => setSelectedVendorId(event.target.value)}
                >
                  {availablePartners.length > 0 ? (
                    availablePartners.map((vendor) => (
                      <option key={vendor.id} value={vendor.id}>
                        {vendor.name} · {vendor.city}
                      </option>
                    ))
                  ) : (
                    <option value="">No contracted local partner</option>
                  )}
                </select>
              </label>
              <label className="field-label">
                Date
                <input
                  className="field-control"
                  type="date"
                  value={travelDate}
                  onChange={(event) => setTravelDate(event.target.value)}
                />
              </label>
              <label className="field-label">
                Pax
                <input
                  className="field-control"
                  type="number"
                  min={1}
                  max={20}
                  value={travellers}
                  onChange={(event) => setTravellers(Math.max(1, Number(event.target.value) || 1))}
                />
              </label>
              <label className="field-label">
                Fee
                <div className="money-input-wrap">
                  <span>₹</span>
                  <input
                    className="field-control"
                    type="number"
                    min={0}
                    value={serviceCharge}
                    onChange={(event) =>
                      setServiceCharge(Math.max(0, Number(event.target.value) || 0))
                    }
                  />
                </div>
              </label>
            </div>
          </section>
          <section className="trip-section">
            <div className="trip-section-heading">
              <span className="trip-section-number">02</span>
              <h2>Costs</h2>
            </div>
            <div className="expense-grid">
              {(Object.keys(expenseLabels) as ExpenseCategory[]).map((category) => (
                <label className="field-label" key={category}>
                  {expenseLabels[category]}
                  <div className="money-input-wrap">
                    <span>₹</span>
                    <input
                      className="field-control"
                      type="number"
                      min={0}
                      value={expenseBreakdown[category]}
                      onChange={(event) =>
                        setExpenseBreakdown((current) => ({
                          ...current,
                          [category]: Math.max(0, Number(event.target.value) || 0),
                        }))
                      }
                    />
                  </div>
                </label>
              ))}
              <label className="field-label">
                Sell price
                <div className="money-input-wrap">
                  <span>₹</span>
                  <input
                    className="field-control"
                    type="number"
                    min={0}
                    value={sellingPrice ?? totals.packageAmount}
                    onChange={(event) =>
                      setSellingPrice(Math.max(0, Number(event.target.value) || 0))
                    }
                  />
                </div>
              </label>
            </div>
          </section>
          <section className="trip-section">
            <div className="trip-section-heading">
              <span className="trip-section-number">03</span>
              <h2>Itinerary</h2>
            </div>
            <div className="itinerary-list">
              {itinerary.map((item) => {
                const slotsSorted = areSlotsSorted(item.slots);
                return (
                  <div className="itinerary-item" key={item.id}>
                    <div className="itinerary-day-header">
                      <span className="itinerary-day">{item.day}</span>
                      <div className="itinerary-edit">
                        <input
                          aria-label={`${item.day} title`}
                          placeholder="Day title"
                          value={item.title}
                          onChange={(event) =>
                            setItinerary((current) =>
                              current.map((day) =>
                                day.id === item.id ? { ...day, title: event.target.value } : day,
                              ),
                            )
                          }
                        />
                        <input
                          aria-label={`${item.day} details`}
                          placeholder="Add a local experience"
                          value={item.detail}
                          onChange={(event) =>
                            setItinerary((current) =>
                              current.map((day) =>
                                day.id === item.id ? { ...day, detail: event.target.value } : day,
                              ),
                            )
                          }
                        />
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Remove ${item.day}`}
                        title={`Remove ${item.day}`}
                        onClick={() =>
                          setItinerary((current) => removeItineraryDay(current, item.id))
                        }
                      >
                        <X />
                      </Button>
                    </div>
                    <div className="itinerary-slots">
                      {item.slots.map((slot) => (
                        <div className="itinerary-slot" key={slot.id}>
                          <label className="itinerary-slot-time-wrap">
                            <Clock size={12} aria-hidden="true" />
                            <span className="sr-only">{item.day} time</span>
                            <input
                              type="time"
                              className="itinerary-slot-time"
                              value={slot.time}
                              onChange={(event) =>
                                setItinerary((current) =>
                                  updateTimeSlotInDay(current, item.id, slot.id, {
                                    time: event.target.value,
                                  }),
                                )
                              }
                            />
                          </label>
                          <input
                            type="text"
                            className="itinerary-slot-activity"
                            aria-label={`${item.day} ${formatItineraryTime(slot.time)} activity`}
                            placeholder="Where to go / activity (e.g. Goes to...)"
                            value={slot.activity}
                            onChange={(event) =>
                              setItinerary((current) =>
                                updateTimeSlotInDay(current, item.id, slot.id, {
                                  activity: event.target.value,
                                }),
                              )
                            }
                          />
                          <Button
                            variant="ghost"
                            size="icon"
                            className="itinerary-slot-remove"
                            aria-label={`Remove ${formatItineraryTime(slot.time)} slot`}
                            title="Remove time slot"
                            onClick={() =>
                              setItinerary((current) =>
                                removeTimeSlotFromDay(current, item.id, slot.id),
                              )
                            }
                          >
                            <X size={14} />
                          </Button>
                        </div>
                      ))}
                      <div className="itinerary-slot-actions">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="add-slot-button"
                          onClick={() =>
                            setItinerary((current) => addTimeSlotToDay(current, item.id))
                          }
                        >
                          <Plus size={13} /> Add time
                        </Button>
                        {!slotsSorted && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="sort-slots-button"
                            onClick={() =>
                              setItinerary((current) => sortDaySlotsByTime(current, item.id))
                            }
                          >
                            <ArrowUpDown size={13} /> Sort by time
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            <Button
              variant="outline"
              size="sm"
              className="add-day-button"
              onClick={addItineraryDay}
            >
              <Plus /> Add day
            </Button>
          </section>
        </div>
        <aside className="trip-summary">
          <div className="trip-summary-card">
            {activeDestination?.image && (
              <img
                className="summary-image"
                src={activeDestination.image}
                alt={`${selectedCountry || activeDestination.city} trip preview`}
              />
            )}
            <div className="summary-content">
              <span className="eyebrow">Margin</span>
              <h2>{tripTitle || (selectedCountry ? `Trip to ${selectedCountry}` : "Custom Trip")}</h2>
              <div className="summary-line">
                <span>Cost</span>
                <strong>{formatCurrency(totals.totalExpenses)}</strong>
              </div>
              <div className="summary-line">
                <span>Fee</span>
                <strong>{formatCurrency(serviceCharge)}</strong>
              </div>
              <div className="summary-total">
                <span>Sell</span>
                <strong>{formatCurrency(totals.packageAmount)}</strong>
              </div>
              <div className="profit-highlight">
                <span>Profit</span>
                <strong>{formatCurrency(totals.grossProfit)}</strong>
                <span>Margin %</span>
                <strong>{totals.profitMarginPercent.toFixed(1)}%</strong>
              </div>
              <div className="summary-travel-meta">
                <span>
                  <CalendarDays size={13} /> {tripDateLabel(travelDate)}
                </span>
                <span>
                  <Users size={13} /> {travellers} passengers
                </span>
              </div>
              <div className="summary-actions">
                <Button variant="secondary" onClick={() => saveQuoteFromTrip("Sent")}>
                  <Send /> Send
                </Button>
                <Button className="button-hero" onClick={addBooking}>
                  <Check /> Book
                </Button>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </>
  );

  const renderLeads = () => {
    const openCount = leads.filter(
      (lead) => lead.status !== "Won" && lead.status !== "Lost",
    ).length;
    const wonCount = leads.filter((lead) => lead.status === "Won").length;

    return (
      <>
        <PageHeading
          title="Leads"
          action={
            <Button className="button-hero" onClick={openNewLead}>
              <Plus /> New Lead
            </Button>
          }
        />
        <div className="metric-strip metric-strip-quiet" aria-label="Lead pipeline glance">
          <div className="metric-item">
            <span className="metric-label">
              <Target size={13} /> Open leads
            </span>
            <strong className="metric-value">{openCount.toString().padStart(2, "0")}</strong>
          </div>
          <button
            type="button"
            className="metric-item metric-item-button"
            data-active={leadFollowUpFilter === "Due Now"}
            onClick={() =>
              setLeadFollowUpFilter((current) => (current === "Due Now" ? "All" : "Due Now"))
            }
            title="Filter leads with overdue or due-today follow-ups"
          >
            <span className="metric-label">
              <CalendarClock size={13} /> Follow-ups due
            </span>
            <strong className="metric-value">
              {leadFollowUpStats.dueNow.toString().padStart(2, "0")}
              {leadFollowUpStats.overdue > 0 ? ` (${leadFollowUpStats.overdue} overdue)` : ""}
            </strong>
          </button>
          <button
            type="button"
            className="metric-item metric-item-button"
            data-active={leadFollowUpFilter === "Hot"}
            onClick={() =>
              setLeadFollowUpFilter((current) => (current === "Hot" ? "All" : "Hot"))
            }
            title="Filter Hot priority leads"
          >
            <span className="metric-label">
              <Flame size={13} /> Hot leads
            </span>
            <strong className="metric-value">
              {leadFollowUpStats.hot.toString().padStart(2, "0")}
            </strong>
          </button>
          <div className="metric-item">
            <span className="metric-label">
              <CircleDollarSign size={13} /> Pipeline value
            </span>
            <strong className="metric-value">{formatCurrency(leadPipelineValue)}</strong>
          </div>
          <div className="metric-item">
            <span className="metric-label">
              <BadgeCheck size={13} /> Won
            </span>
            <strong className="metric-value">{wonCount.toString().padStart(2, "0")}</strong>
          </div>
        </div>
        <div className="filter-row booking-controls">
          <label className="list-search">
            <Search size={15} />
            <input
              aria-label="Search leads"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Name, city, destination, agent, source, or ID..."
            />
          </label>
          <label className="filter-select-label">
            <span>Stage Filter</span>
            <select value={leadFilter} onChange={(event) => setLeadFilter(event.target.value)}>
              <option>All leads</option>
              {[...leadStatusOrder, "Lost" as LeadStatus].map((status) => (
                <option key={status}>{status}</option>
              ))}
            </select>
            <ChevronDown size={14} />
          </label>
          <label className="filter-select-label">
            <span>Follow-up</span>
            <select
              value={leadFollowUpFilter}
              onChange={(event) => setLeadFollowUpFilter(event.target.value)}
            >
              <option value="All">All follow-ups</option>
              <option value="Due Now">Due now (Overdue + Today)</option>
              <option value="Overdue">Overdue</option>
              <option value="Due Today">Due today</option>
              <option value="Upcoming">Upcoming</option>
              <option value="Hot">Hot leads</option>
              <option value="Unscheduled">Unscheduled</option>
            </select>
            <ChevronDown size={14} />
          </label>
          <span className="muted-copy">
            {filteredLeads.length} of {leads.length} leads
          </span>
        </div>
        <div className="data-surface table-scroll">
          <table className="data-table data-table-compact">
            <thead>
              <tr>
                <th>Lead</th>
                <th>Trip</th>
                <th>Budget</th>
                <th>Owner</th>
                <th>Follow-up</th>
                <th>Stage</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredLeads.map((lead) => {
                const urgency = getFollowUpUrgency(lead.followUp, lead.status);
                const followUpCount = lead.followUps?.length ?? 0;
                const lastLog = followUpCount > 0 ? lead.followUps![followUpCount - 1] : undefined;
                const isExpanded = Boolean(expandedLeadIds[lead.id]);
                const paxBreakdown =
                  lead.adults !== undefined
                    ? `${lead.adults}A${lead.children ? `+${lead.children}C` : ""}${lead.infants ? `+${lead.infants}I` : ""}`
                    : `${lead.travellers} pax`;
                const waUrl = buildWhatsAppFollowUpUrl(lead);
                const telUrl = buildTelUrl(lead.phone);
                const toggleLead = () =>
                  setExpandedLeadIds((current) => ({ ...current, [lead.id]: !current[lead.id] }));

                return (
                  <Fragment key={lead.id}>
                    <tr className={isExpanded ? "is-expanded-parent" : undefined}>
                      <td>
                        <div className="table-id-cluster">
                          <RowExpandButton
                            expanded={isExpanded}
                            label={`lead ${lead.name}`}
                            onToggle={toggleLead}
                          />
                          <span className="booking-code">{lead.id}</span>
                          {lead.priority && (
                            <span className="lead-priority-pill" data-priority={lead.priority}>
                              {lead.priority}
                            </span>
                          )}
                          <span className="table-primary-text" title={lead.name}>
                            {lead.name}
                          </span>
                        </div>
                      </td>
                      <td>
                        <span className="table-nowrap-group">
                          <strong>{lead.destination}</strong>
                          {lead.nights ? (
                            <span className="table-inline-muted"> · {lead.nights}N</span>
                          ) : null}
                        </span>
                      </td>
                      <td>
                        <strong className="table-nowrap">{formatCurrency(lead.budget)}</strong>
                      </td>
                      <td>
                        <span className="table-nowrap table-muted-cell">
                          {lead.assignedTo ? `Owner: ${lead.assignedTo}` : lead.source}
                        </span>
                      </td>
                      <td>
                        <div className="lead-followup-inline">
                          <span className="table-nowrap">
                            {lead.followUp}
                            {lead.followUpTime ? ` · ${lead.followUpTime}` : ""}
                          </span>
                          {urgency === "overdue" && (
                            <span className="lead-urgency-pill" data-urgency="overdue">
                              Overdue
                            </span>
                          )}
                          {urgency === "today" && (
                            <span className="lead-urgency-pill" data-urgency="today">
                              Due today
                            </span>
                          )}
                          {lastLog && (
                            <span
                              className="table-inline-muted table-truncate-sm"
                              title={`${followUpCount} log${followUpCount > 1 ? "s" : ""} · Last: ${lastLog.channel} (${lastLog.outcome})`}
                            >
                              {followUpCount} log{followUpCount > 1 ? "s" : ""} · Last:{" "}
                              {lastLog.channel} ({lastLog.outcome})
                            </span>
                          )}
                        </div>
                      </td>
                      <td>
                        <StatusPill status={lead.status} />
                      </td>
                      <td>
                        <div className="row-actions row-actions-compact">
                          <RowCrudIcons
                            label={`lead ${lead.name}`}
                            onView={() => openView({ kind: "lead", id: lead.id })}
                            onEdit={() => openEditLead(lead)}
                            onDelete={() =>
                              requestDelete({
                                kind: "lead",
                                id: lead.id,
                                label: lead.name,
                                detail: `Delete lead ${lead.id} (${lead.destination})?`,
                              })
                            }
                          />
                          {lead.status !== "Won" && lead.status !== "Lost" && (
                            <Button
                              className="row-action"
                              variant="outline"
                              size="sm"
                              aria-label={`Follow up lead ${lead.name}`}
                              onClick={() => openFollowUpModal(lead)}
                              title="Call, WhatsApp, or log follow-up"
                            >
                              <CalendarClock size={13} /> Follow up
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                    {isExpanded && (
                      <tr className="table-expand-row">
                        <td colSpan={7}>
                          <div className="table-expand-panel">
                            <div className="table-expand-grid">
                              <div>
                                <span className="expand-label">Contact</span>
                                <strong>
                                  {[lead.phone, lead.city, lead.email].filter(Boolean).join(" · ") ||
                                    "No contact details"}
                                </strong>
                              </div>
                              <div>
                                <span className="expand-label">Preferences</span>
                                <strong>
                                  {[
                                    lead.tripType,
                                    paxBreakdown,
                                    lead.travelDate ? `Travel ${lead.travelDate}` : "",
                                    lead.hotelCategory && lead.hotelCategory !== "Any"
                                      ? lead.hotelCategory
                                      : "",
                                    lead.budgetType,
                                  ]
                                    .filter(Boolean)
                                    .join(" · ") || `${lead.travellers} pax`}
                                </strong>
                              </div>
                              <div>
                                <span className="expand-label">Source &amp; Follow-up</span>
                                <strong>
                                  {lead.source} · Captured {lead.createdAt}
                                  {lastLog
                                    ? ` · ${followUpCount} log${followUpCount > 1 ? "s" : ""} (${lastLog.channel})`
                                    : lead.followUpType
                                      ? ` · Via ${lead.followUpType}`
                                      : ""}
                                </strong>
                              </div>
                              {(lead.notes || (lead.status === "Lost" && lead.lostReason)) && (
                                <div>
                                  <span className="expand-label">
                                    {lead.status === "Lost" && lead.lostReason
                                      ? "Lost Reason"
                                      : "Notes"}
                                  </span>
                                  <strong>
                                    {lead.status === "Lost" && lead.lostReason
                                      ? lead.lostReason
                                      : lead.notes}
                                  </strong>
                                </div>
                              )}
                            </div>
                            <div className="table-expand-actions">
                              {telUrl && lead.status !== "Won" && lead.status !== "Lost" && (
                                <a
                                  href={telUrl}
                                  className="icon-action-btn"
                                  aria-label={`Call ${lead.name}`}
                                  title={`Call ${lead.phone}`}
                                >
                                  <Phone size={13} />
                                </a>
                              )}
                              {waUrl && lead.status !== "Won" && lead.status !== "Lost" && (
                                <a
                                  href={waUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="icon-action-btn lead-wa-icon"
                                  aria-label={`WhatsApp ${lead.name}`}
                                  title="Message on WhatsApp"
                                >
                                  <MessageCircle size={13} />
                                </a>
                              )}
                              {lead.status !== "Won" && lead.status !== "Lost" && (
                                <Button
                                  className="row-action"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => advanceLead(lead.id)}
                                  title="Advance lead to next stage"
                                >
                                  Advance <ArrowRight size={13} />
                                </Button>
                              )}
                              {lead.status !== "Won" && lead.status !== "Lost" && (
                                <Button
                                  className="row-action"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => {
                                    const matchedPackage =
                                      (lead.packageId
                                        ? packages.find((item) => item.id === lead.packageId)
                                        : undefined) ??
                                      packages.find(
                                        (item) =>
                                          item.country.toLowerCase() ===
                                          lead.destination.toLowerCase(),
                                      );
                                    openBookTrip({
                                      name: lead.name,
                                      phone: lead.phone,
                                      email: lead.email,
                                      ...(lead.city ? { city: lead.city } : {}),
                                      destination: lead.destination,
                                      ...(toIsoDateInput(lead.travelDate ?? "")
                                        ? { travelDate: toIsoDateInput(lead.travelDate ?? "") }
                                        : {}),
                                      travellers: String(lead.travellers),
                                      sellPrice: String(lead.budget),
                                      packageId: matchedPackage?.id ?? "",
                                      advance: String(Math.round(lead.budget * 0.3)),
                                    });
                                  }}
                                  title="Book this lead in 3 steps"
                                >
                                  Book now <Plane size={13} />
                                </Button>
                              )}
                              <Button
                                className="row-action"
                                variant="ghost"
                                size="sm"
                                onClick={() => openLeadInTripBuilder(lead)}
                                title="Open advanced trip costing"
                              >
                                Advanced <Sparkles size={13} />
                              </Button>
                              {lead.status !== "Lost" && lead.status !== "Won" && (
                                <Button
                                  className="row-action lead-lost-action"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => markLeadLost(lead.id)}
                                  title="Mark lead as lost"
                                >
                                  Lost
                                </Button>
                              )}
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
          {filteredLeads.length === 0 && (
            <div className="empty-state">No leads match the specified filters.</div>
          )}
        </div>
      </>
    );
  };

  const toggleBookingPayments = (bookingId: string) => {
    setExpandedBookingIds((current) => ({
      ...current,
      [bookingId]: !current[bookingId],
    }));
  };

  const renderBookings = () => {
    const totalPaidBookings = bookings.reduce((sum, booking) => sum + booking.paid, 0);
    const totalBalanceBookings = bookings.reduce(
      (sum, booking) =>
        booking.status === "Closed" ? sum : sum + Math.max(booking.amount - booking.paid, 0),
      0,
    );

    return (
      <>
        <PageHeading
          title="Bookings"
          action={
            <div className="heading-actions">
              <Button variant="outline" onClick={exportBookings}>
                <Download /> CSV
              </Button>
              <Button className="button-hero" onClick={() => openBookTrip()}>
                <Plus /> Add Booking
              </Button>
            </div>
          }
        />
        <div className="metric-strip metric-strip-quiet" aria-label="Bookings payment summary">
          <div className="metric-item">
            <span className="metric-label">
              <CalendarDays size={13} /> Bookings
            </span>
            <strong className="metric-value">{String(bookings.length).padStart(2, "0")}</strong>
          </div>
          <div className="metric-item">
            <span className="metric-label">
              <CircleDollarSign size={13} /> Total Value
            </span>
            <strong className="metric-value">{formatCurrency(grossSales)}</strong>
          </div>
          <div className="metric-item">
            <span className="metric-label">
              <BadgeCheck size={13} /> Paid
            </span>
            <strong className="metric-value">{formatCurrency(totalPaidBookings)}</strong>
          </div>
          <div className="metric-item">
            <span className="metric-label">
              <HandCoins size={13} /> Balance
            </span>
            <strong className="metric-value">{formatCurrency(totalBalanceBookings)}</strong>
          </div>
        </div>
        <div className="filter-row booking-controls">
          <label className="list-search">
            <Search size={15} />
            <input
              aria-label="Search bookings"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Reference code, client name, or route..."
            />
          </label>
          <label className="filter-select-label">
            <span>Status Filter</span>
            <select value={bookingFilter} onChange={(event) => setBookingFilter(event.target.value)}>
              <option>All bookings</option>
              {statusOrder.map((status) => (
                <option key={status}>{status}</option>
              ))}
            </select>
            <ChevronDown size={14} />
          </label>
          <span className="muted-copy">
            {filteredBookings.length} of {bookings.length} reservations
          </span>
        </div>
        <div className="data-surface table-scroll">
          <table className="data-table data-table-compact">
            <thead>
              <tr>
                <th>Booking</th>
                <th>Destination</th>
                <th>Date</th>
                <th>Pax</th>
                <th>Value</th>
                <th>Paid / Due</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredBookings.map((booking) => {
                const remaining = Math.max(booking.amount - booking.paid, 0);
                const bookingPayments = paymentsForBooking(payments, booking.id);
                const isExpanded = Boolean(expandedBookingIds[booking.id]);
                const linkedCustomer = findMatchingCustomer(customers, {
                  customerId: booking.customerId,
                  name: booking.customer,
                });
                const docsProgress = getBookingDocsProgress(booking, linkedCustomer);
                return (
                  <Fragment key={booking.id}>
                    <tr className={isExpanded ? "is-expanded-parent" : undefined}>
                      <td>
                        <div className="table-id-cluster">
                          <RowExpandButton
                            expanded={isExpanded}
                            label={`booking ${booking.id}`}
                            onToggle={() => toggleBookingPayments(booking.id)}
                          />
                          <span className="booking-code">{booking.id}</span>
                          <span className="table-primary-text" title={booking.customer}>
                            {booking.customer}
                          </span>
                        </div>
                      </td>
                      <td>
                        <span className="table-cell-truncate" title={booking.destination}>
                          {booking.destination}
                        </span>
                      </td>
                      <td>
                        <span className="table-nowrap">{booking.travelDate}</span>
                      </td>
                      <td>
                        <span className="table-nowrap-group">
                          <span>{booking.travellers}</span>
                          <button
                            type="button"
                            className="doc-count-chip"
                            data-ready={docsProgress.isComplete}
                            onClick={() => setVaultTarget({ mode: "booking", bookingId: booking.id })}
                            title="Manage members and documents for this booking"
                          >
                            {docsProgress.readyMembers}/{docsProgress.expectedTravellers} docs
                          </button>
                        </span>
                      </td>
                      <td>
                        <strong className="table-nowrap">{formatCurrency(booking.amount)}</strong>
                      </td>
                      <td>
                        <span className="table-nowrap">
                          <span className="payment-cell">{formatCurrency(booking.paid)}</span>
                          <span className="table-inline-muted">
                            {remaining > 0 ? ` / ${formatCurrency(remaining)} due` : " · Settled"}
                          </span>
                        </span>
                      </td>
                      <td>
                        <StatusPill status={booking.status} />
                      </td>
                      <td>
                        <div className="row-actions row-actions-compact">
                          <RowCrudIcons
                            label={`booking ${booking.id}`}
                            onView={() => openView({ kind: "booking", id: booking.id })}
                            onEdit={() => openEditBooking(booking)}
                            onDelete={() =>
                              requestDelete({
                                kind: "booking",
                                id: booking.id,
                                label: `${booking.id} (${booking.customer})`,
                                detail: `Delete booking ${booking.id} for ${booking.customer}? Any linked payments will be reversed from account balances.`,
                              })
                            }
                          />
                          {booking.status !== "Closed" && remaining > 0 && (
                            <Button
                              className="row-action"
                              variant="outline"
                              size="sm"
                              onClick={() => openPaymentModal(booking)}
                              title="Record a client payment"
                            >
                              <HandCoins size={13} /> Pay
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                    {isExpanded && (
                      <tr className="table-expand-row">
                        <td colSpan={8}>
                          <div className="table-expand-panel">
                            <div className="table-expand-top">
                              <div className="table-expand-grid">
                                <div>
                                  <span className="expand-label">Linked Reference</span>
                                  <strong>
                                    {[booking.quoteId, booking.leadId].filter(Boolean).join(" · ") ||
                                      "Direct booking"}
                                  </strong>
                                </div>
                                <div>
                                  <span className="expand-label">Traveller Docs</span>
                                  <strong>
                                    {docsProgress.isComplete
                                      ? `${docsProgress.readyMembers}/${docsProgress.expectedTravellers} ready`
                                      : `${docsProgress.readyMembers}/${docsProgress.expectedTravellers} uploaded`}
                                  </strong>
                                </div>
                                <div>
                                  <span className="expand-label">Settlement</span>
                                  <strong>
                                    Paid {formatCurrency(booking.paid)} · Balance{" "}
                                    {formatCurrency(remaining)}
                                  </strong>
                                </div>
                              </div>
                              <div className="table-expand-actions">
                                <Button
                                  className="row-action"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() =>
                                    setVaultTarget({ mode: "booking", bookingId: booking.id })
                                  }
                                  title="Manage members and documents for this booking"
                                >
                                  Docs &amp; Pax <FileText size={13} />
                                </Button>
                                {booking.status !== "Closed" && remaining > 0 && (
                                  <Button
                                    className="row-action"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => openPaymentModal(booking)}
                                    title="Record a client payment"
                                  >
                                    Record Pay <HandCoins size={13} />
                                  </Button>
                                )}
                                {booking.status === "Confirmed" && (
                                  <Button
                                    className="row-action"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => closeBooking(booking.id)}
                                    title="Close this booking file"
                                  >
                                    Close File <Check size={13} />
                                  </Button>
                                )}
                                {booking.status === "Closed" && (
                                  <span className="muted-copy">Closed {booking.closedAt ?? ""}</span>
                                )}
                              </div>
                            </div>
                            {bookingPayments.length > 0 && (
                              <div className="booking-payments-list">
                                {bookingPayments.map((payment) => (
                                  <div className="booking-payment-item" key={payment.id}>
                                    <span className="booking-code">{payment.id}</span>
                                    <span>{payment.paidAt}</span>
                                    <span>
                                      {payment.accountId
                                        ? (accountNameById[payment.accountId] ?? "Account")
                                        : "Unlinked"}
                                    </span>
                                    <span>{payment.method}</span>
                                    <span className="muted-copy">{payment.note}</span>
                                    <strong>{formatCurrency(payment.amount)}</strong>
                                    {booking.status !== "Closed" && (
                                      <div className="crud-icon-group">
                                        <Button
                                          className="icon-action-btn"
                                          variant="ghost"
                                          size="icon"
                                          onClick={() => openPaymentModal(booking, payment)}
                                          aria-label={`Edit payment ${payment.id}`}
                                          title={`Edit payment ${payment.id}`}
                                        >
                                          <Pencil size={14} />
                                        </Button>
                                        <Button
                                          className="icon-action-btn icon-action-delete"
                                          variant="ghost"
                                          size="icon"
                                          onClick={() => deleteBookingPayment(booking, payment)}
                                          aria-label={`Delete payment ${payment.id}`}
                                          title={`Delete payment ${payment.id}`}
                                        >
                                          <Trash2 size={14} />
                                        </Button>
                                      </div>
                                    )}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
          {filteredBookings.length === 0 && (
            <div className="empty-state">No reservations match the specified filters.</div>
          )}
        </div>
      </>
    );
  };

  const renderQuotes = () => {
    const draftCount = quotes.filter((quote) => quote.status === "Draft").length;
    const sentCount = quotes.filter((quote) => quote.status === "Sent").length;
    const acceptedCount = quotes.filter((quote) => quote.status === "Accepted").length;
    return (
      <>
        <PageHeading
          title="Quotes"
          action={
            <Button className="button-hero" onClick={() => chooseSection("Custom Trip Builder")}>
              <Plus /> New Quote from Trip
            </Button>
          }
        />
        <div className="metric-strip metric-strip-quiet" aria-label="Quote pipeline glance">
          <div className="metric-item">
            <span className="metric-label">
              <FileText size={13} /> Draft
            </span>
            <strong className="metric-value">{String(draftCount).padStart(2, "0")}</strong>
          </div>
          <div className="metric-item">
            <span className="metric-label">
              <Send size={13} /> Sent
            </span>
            <strong className="metric-value">{String(sentCount).padStart(2, "0")}</strong>
          </div>
          <div className="metric-item">
            <span className="metric-label">
              <BadgeCheck size={13} /> Accepted
            </span>
            <strong className="metric-value">{String(acceptedCount).padStart(2, "0")}</strong>
          </div>
          <div className="metric-item">
            <span className="metric-label">
              <CircleDollarSign size={13} /> Pipeline Margin
            </span>
            <strong className="metric-value">{formatCurrency(pipeline.quoteMargin)}</strong>
          </div>
        </div>
        <div className="filter-row booking-controls">
          <label className="list-search">
            <Search size={15} />
            <input
              aria-label="Search quotes"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Quote id, client, or destination..."
            />
          </label>
          <label className="filter-select-label">
            <span>Status Filter</span>
            <select value={quoteFilter} onChange={(event) => setQuoteFilter(event.target.value)}>
              <option>All quotes</option>
              {quoteStatusOrder.map((status) => (
                <option key={status}>{status}</option>
              ))}
            </select>
            <ChevronDown size={14} />
          </label>
          <span className="muted-copy">
            {filteredQuotes.length} of {quotes.length} quotes
          </span>
        </div>
        <div className="data-surface table-scroll">
          <table className="data-table data-table-compact">
            <thead>
              <tr>
                <th>Quote</th>
                <th>Destination</th>
                <th>Travel</th>
                <th>Selling</th>
                <th>Margin</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredQuotes.map((quote) => {
                const isExpanded = Boolean(expandedQuoteIds[quote.id]);
                const toggleQuote = () =>
                  setExpandedQuoteIds((current) => ({ ...current, [quote.id]: !current[quote.id] }));
                const markSent = () => {
                  setQuotes((current) =>
                    current.map((item) =>
                      item.id === quote.id ? { ...item, status: "Sent" } : item,
                    ),
                  );
                  setLeads((current) =>
                    current.map((lead) =>
                      lead.id === quote.leadId &&
                      lead.status !== "Won" &&
                      lead.status !== "Lost"
                        ? { ...lead, status: "Proposal sent", quoteId: quote.id }
                        : lead,
                    ),
                  );
                  notify("Quote marked as sent");
                };

                return (
                  <Fragment key={quote.id}>
                    <tr className={isExpanded ? "is-expanded-parent" : undefined}>
                      <td>
                        <div className="table-id-cluster">
                          <RowExpandButton
                            expanded={isExpanded}
                            label={`quote ${quote.id}`}
                            onToggle={toggleQuote}
                          />
                          <span className="booking-code">{quote.id}</span>
                          <span className="table-primary-text" title={quote.customerName}>
                            {quote.customerName}
                          </span>
                        </div>
                      </td>
                      <td>
                        <span className="table-cell-truncate" title={quote.destination}>
                          {quote.destination}
                        </span>
                      </td>
                      <td>
                        <span className="table-nowrap">
                          {quote.travelDate}
                          <span className="table-inline-muted"> · {quote.travellers} pax</span>
                        </span>
                      </td>
                      <td>
                        <strong className="table-nowrap">
                          {formatCurrency(quote.sellingPrice)}
                        </strong>
                      </td>
                      <td>
                        <strong className="table-nowrap table-positive">
                          {formatCurrency(quote.sellingPrice - quote.costTotal)}
                        </strong>
                      </td>
                      <td>
                        <StatusPill status={quote.status} />
                      </td>
                      <td>
                        <div className="row-actions row-actions-compact">
                          <RowCrudIcons
                            label={`quote ${quote.id}`}
                            onView={() => openView({ kind: "quote", id: quote.id })}
                            onEdit={() => openEditQuote(quote)}
                            onDelete={() =>
                              requestDelete({
                                kind: "quote",
                                id: quote.id,
                                label: `${quote.id} (${quote.customerName})`,
                                detail: `Delete quote ${quote.id} for ${quote.customerName}?`,
                              })
                            }
                          />
                          {quote.status === "Draft" && (
                            <Button
                              className="row-action"
                              variant="outline"
                              size="sm"
                              onClick={markSent}
                            >
                              <Send size={13} /> Send
                            </Button>
                          )}
                          {quote.status === "Sent" && (
                            <Button
                              className="row-action"
                              variant="outline"
                              size="sm"
                              onClick={() => acceptQuote(quote)}
                            >
                              <Check size={13} /> Accept
                            </Button>
                          )}
                          {quote.status === "Accepted" && quote.bookingId && (
                            <Button
                              className="row-action"
                              variant="ghost"
                              size="sm"
                              onClick={() => chooseSection("Bookings")}
                            >
                              {quote.bookingId} <ArrowRight size={13} />
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                    {isExpanded && (
                      <tr className="table-expand-row">
                        <td colSpan={7}>
                          <div className="table-expand-panel">
                            <div className="table-expand-top">
                              <div className="table-expand-grid">
                                <div>
                                  <span className="expand-label">Trip &amp; Lead</span>
                                  <strong>
                                    {quote.tripTitle} · {quote.leadId}
                                  </strong>
                                </div>
                                <div>
                                  <span className="expand-label">Client Contact</span>
                                  <strong>
                                    {[quote.email, quote.phone].filter(Boolean).join(" · ") ||
                                      "No contact details"}
                                  </strong>
                                </div>
                                <div>
                                  <span className="expand-label">Cost Breakdown</span>
                                  <strong>
                                    Cost {formatCurrency(quote.costTotal)} · Sell{" "}
                                    {formatCurrency(quote.sellingPrice)}
                                  </strong>
                                </div>
                                {quote.notes && (
                                  <div>
                                    <span className="expand-label">Notes</span>
                                    <strong>{quote.notes}</strong>
                                  </div>
                                )}
                              </div>
                              <div className="table-expand-actions">
                                {(quote.status === "Draft" || quote.status === "Sent") && (
                                  <>
                                    {quote.status === "Draft" && (
                                      <Button
                                        className="row-action"
                                        variant="ghost"
                                        size="sm"
                                        onClick={markSent}
                                      >
                                        Send <Send size={13} />
                                      </Button>
                                    )}
                                    <Button
                                      className="row-action"
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => acceptQuote(quote)}
                                    >
                                      Accept <Check size={13} />
                                    </Button>
                                    <Button
                                      className="row-action"
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => declineQuote(quote.id)}
                                    >
                                      Decline <X size={13} />
                                    </Button>
                                  </>
                                )}
                                {quote.status === "Accepted" && quote.bookingId && (
                                  <Button
                                    className="row-action"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => chooseSection("Bookings")}
                                  >
                                    Open {quote.bookingId} <ArrowRight size={13} />
                                  </Button>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
          {filteredQuotes.length === 0 && (
            <div className="empty-state">No quotes match the specified filters.</div>
          )}
        </div>
      </>
    );
  };

  const renderVendors = () => (
    <>
      <PageHeading
        title="Vendors"
        action={
          <Button className="button-hero" onClick={openNewVendor}>
            <Plus /> Add Partner DMC
          </Button>
        }
      />
      <div className="destination-toolbar">
        <label className="list-search">
          <Search size={15} />
          <input
            aria-label="Search partners"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by company, contact, or territory..."
          />
        </label>
        <span className="muted-copy">
          {filteredVendors.length} verified DMCs across{" "}
          {new Set(vendors.map((vendor) => vendor.country)).size} countries
        </span>
      </div>
      <div className="vendor-grid">
        {filteredVendors.map((vendor) => (
          <article className="vendor-card" key={vendor.id}>
            <div className="vendor-card-top">
              <div className="vendor-avatar">
                <span>{initials(vendor.name)}</span>
              </div>
              <StatusPill status={vendor.rating === "New" ? "Draft" : "Confirmed"} />
            </div>
            <h3>{vendor.name}</h3>
            <p className="vendor-card-company">{vendor.company}</p>
            <span className="vendor-location">
              <MapPin size={13} /> {vendor.city}, {vendor.country}
            </span>
            <div className="service-tags">
              {vendor.services.map((service) => (
                <span className="inclusion-pill" key={service}>
                  {service}
                </span>
              ))}
            </div>
            <div className="vendor-meta-grid">
              <span>
                Contracted Daily Rate<strong>{formatCurrency(vendor.rate, vendor.currency)}</strong>
              </span>
              <span>
                Settlement Terms<strong>{vendor.terms}</strong>
              </span>
              <span>
                Outstanding Payables
                <strong>{formatCurrency(vendor.pending, vendor.currency)}</strong>
              </span>
              <span>
                Performance Rating
                <strong>
                  {vendor.rating}
                  {vendor.rating !== "New" && " / 5.0"}
                </strong>
              </span>
            </div>
            {vendor.rateCard && (
              <div className="vendor-rate-card">
                <span className="eyebrow">Local Service Rate Card · {vendor.currency}</span>
                <div>
                  {Object.entries(vendor.rateCard).map(([service, amount]) => (
                    <span key={service}>
                      {service}
                      <strong>{formatCurrency(amount ?? 0, vendor.currency)}</strong>
                    </span>
                  ))}
                </div>
              </div>
            )}
            {(vendor.email || vendor.phone) && (
              <div className="vendor-contact">
                {vendor.email && <a href={`mailto:${vendor.email}`}>{vendor.email}</a>}
                {vendor.phone && <a href={`tel:${vendor.phone}`}>{vendor.phone}</a>}
              </div>
            )}
            <div className="vendor-card-actions">
              <RowCrudIcons
                label={`vendor ${vendor.name}`}
                onView={() => openView({ kind: "vendor", id: vendor.id })}
                onEdit={() => openEditVendor(vendor)}
                onDelete={() =>
                  requestDelete({
                    kind: "vendor",
                    id: vendor.id,
                    label: vendor.company || vendor.name,
                    detail: `Delete partner ${vendor.name} (${vendor.company})?`,
                  })
                }
              />
              <div className="row-actions">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    if (vendor.email) window.location.href = `mailto:${vendor.email}`;
                    else notify("Add contact details to message this partner");
                  }}
                >
                  <Send /> Contact DMC
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={vendor.pending === 0}
                  onClick={() => {
                    setVendors((current) =>
                      current.map((item) => (item.id === vendor.id ? { ...item, pending: 0 } : item)),
                    );
                    notify(`${vendor.company} disbursements marked settled`);
                  }}
                >
                  Settle Balance <Check />
                </Button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </>
  );

  const renderCustomers = () => {
    const normalized = query.toLowerCase().trim();
    const filteredCustomers = customers.filter((customer) =>
      `${customer.name} ${customer.email} ${customer.phone} ${customer.city ?? ""}`
        .toLowerCase()
        .includes(normalized),
    );
    return (
      <>
        <PageHeading
          title="Customers"
          action={
            <div className="heading-actions">
              <Button variant="outline" onClick={() => chooseSection("Bookings")}>
                <CalendarDays /> View Reservations
              </Button>
              <Button className="button-hero" onClick={() => setVaultTarget({ mode: "new" })}>
                <Plus /> Add Customer &amp; Docs
              </Button>
            </div>
          }
        />
        <div className="destination-toolbar">
          <label className="list-search">
            <Search size={15} />
            <input
              aria-label="Search customers"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by client name, email, or phone..."
            />
          </label>
          <span className="muted-copy">{filteredCustomers.length} client accounts recorded</span>
        </div>
        <div className="customer-list">
          <div className="customer-list-heading">
            <span>Client</span>
            <span>Vault</span>
            <span>Next Trip</span>
            <span>Lifetime</span>
            <span>Actions</span>
          </div>
          {filteredCustomers.map((customer) => {
            const stats = countCustomerDocuments(customer);
            const isExpanded = Boolean(expandedCustomerIds[customer.id]);
            const toggleCustomer = () =>
              setExpandedCustomerIds((current) => ({
                ...current,
                [customer.id]: !current[customer.id],
              }));
            return (
              <div className="customer-row-group" key={customer.id}>
                <div className={`customer-row customer-row-vault${isExpanded ? " is-expanded-parent" : ""}`}>
                  <div className="table-id-cluster">
                    <RowExpandButton
                      expanded={isExpanded}
                      label={`customer ${customer.name}`}
                      onToggle={toggleCustomer}
                    />
                    <span className="person-initials person-initials-sm" aria-hidden="true">
                      {initials(customer.name)}
                    </span>
                    <span className="table-primary-text" title={customer.name}>
                      {customer.name}
                    </span>
                  </div>
                  <span className="table-nowrap table-muted-cell">
                    {stats.memberCount > 0
                      ? `${stats.memberCount} ${stats.memberCount === 1 ? "member" : "members"} · ${stats.docCount} docs`
                      : "No docs yet"}
                  </span>
                  <span className="table-cell-truncate" title={customer.nextTrip}>
                    {customer.nextTrip}
                  </span>
                  <span className="table-nowrap">
                    <strong>{customer.trips} trips</strong>
                    <span className="table-inline-muted"> · {formatCurrency(customer.spent)}</span>
                  </span>
                  <div className="customer-actions">
                    <RowCrudIcons
                      label={`customer ${customer.name}`}
                      onView={() => openView({ kind: "customer", id: customer.id })}
                      onEdit={() => setVaultTarget({ mode: "customer", customerId: customer.id })}
                      onDelete={() =>
                        requestDelete({
                          kind: "customer",
                          id: customer.id,
                          label: customer.name,
                          detail: `Delete client profile for ${customer.name}? Existing bookings will remain unlinked.`,
                        })
                      }
                    />
                    <Button
                      variant="ghost"
                      size="icon"
                      className="icon-action-btn"
                      aria-label={`Email ${customer.name}`}
                      title={`Email ${customer.name}`}
                      onClick={() => {
                        window.location.href = `mailto:${customer.email}`;
                      }}
                    >
                      <Send size={14} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="icon-action-btn"
                      aria-label={`Book a trip for ${customer.name}`}
                      title={`Book a trip for ${customer.name}`}
                      onClick={() =>
                        openBookTrip({
                          customerId: customer.id,
                          name: customer.name,
                          email: customer.email,
                          phone: customer.phone,
                        })
                      }
                    >
                      <Plus size={14} />
                    </Button>
                  </div>
                </div>
                {isExpanded && (
                  <div className="customer-expand-panel">
                    <div className="table-expand-top">
                      <div className="table-expand-grid">
                        <div>
                          <span className="expand-label">Contact</span>
                          <strong>
                            {[customer.email, customer.phone].filter(Boolean).join(" · ") ||
                              "No contact details"}
                          </strong>
                        </div>
                        <div>
                          <span className="expand-label">Location &amp; Nationality</span>
                          <strong>
                            {[customer.city, customer.nationality].filter(Boolean).join(" · ") ||
                              "Not specified"}
                          </strong>
                        </div>
                        <div>
                          <span className="expand-label">Traveller Members</span>
                          <strong>
                            {customer.members && customer.members.length > 0
                              ? customer.members
                                  .map((member) => `${member.name} (${member.relation})`)
                                  .join(", ")
                              : "No members added"}
                          </strong>
                        </div>
                      </div>
                      <div className="table-expand-actions">
                        <Button
                          className="row-action"
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            setVaultTarget({ mode: "customer", customerId: customer.id })
                          }
                        >
                          <FileText size={13} /> Open Vault
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
          {filteredCustomers.length === 0 && (
            <div className="empty-state">No client profiles match your search criteria.</div>
          )}
        </div>
      </>
    );
  };

  const renderFinance = () => {
    return (
      <>
        <PageHeading
          title="Accounts"
          action={
            <div className="heading-actions">
              <Button variant="outline" onClick={() => openAccountModal()}>
                <Plus /> Bank account
              </Button>
              <Button
                className="button-hero"
                disabled={accounts.length === 0}
                onClick={() => openTransactionModal()}
              >
                <Plus /> Transaction
              </Button>
            </div>
          }
        />
        <div className="finance-lead accounts-lead">
          <section className="finance-hero">
            <span className="eyebrow">On hand</span>
            <h2>{formatCurrency(totalCashOnHand)}</h2>
            <div className="finance-inline-stats">
              <span>
                <WalletCards size={15} /> {accounts.length} accounts
              </span>
              <span>
                <CircleDollarSign size={15} /> {accountTransactions.length} entries
              </span>
            </div>
          </section>
          <section className="finance-side">
            <span className="eyebrow">Due</span>
            <h3>Receivable</h3>
            <div className="currency-list">
              <div className="currency-row">
                <span>Customer balance</span>
                <strong>{formatCurrency(pendingCustomerPayments)}</strong>
              </div>
              {vendorBalanceEntries.map(([currency, amount]) => (
                <div className="currency-row" key={currency}>
                  <span>Vendors · {currency}</span>
                  <strong>{formatCurrency(amount, currency)}</strong>
                </div>
              ))}
            </div>
          </section>
        </div>
        <div className="accounts-workspace">
          <section className="section-band accounts-panel">
            <div className="section-heading">
              <div>
                <span className="eyebrow">Ledger</span>
                <h2>Accounts</h2>
              </div>
            </div>
            <div className="account-list">
              {accounts.map((account) => (
                <div className="account-row" key={account.id}>
                  <span className="account-row-main">
                    <strong>{account.name}</strong>
                    <span className="person-subline">
                      {account.type === "Cash"
                        ? "Default cash"
                        : [account.bankName, account.accountNumber].filter(Boolean).join(" · ") ||
                          "Bank"}
                    </span>
                  </span>
                  <strong className="account-balance">{formatCurrency(account.balance)}</strong>
                  <RowCrudIcons
                    label={`account ${account.name}`}
                    onView={() => openView({ kind: "account", id: account.id })}
                    onEdit={() => openAccountModal(account)}
                    onDelete={() =>
                      requestDelete({
                        kind: "account",
                        id: account.id,
                        label: account.name,
                        detail: `Delete account ${account.name} and its entries?`,
                      })
                    }
                  />
                </div>
              ))}
            </div>
          </section>
          <section className="section-band transactions-panel">
            <div className="section-heading">
              <div>
                <span className="eyebrow">All accounts</span>
                <h2>Transactions</h2>
              </div>
              <span className="muted-copy">{allAccountTransactions.length} entries</span>
            </div>
            <div className="transaction-list">
              {allAccountTransactions.map((transaction) => (
                <div className="transaction-row" key={transaction.id}>
                  <span
                    className={`txn-direction ${transaction.direction === "in" ? "is-in" : "is-out"}`}
                  >
                    {transaction.direction === "in" ? (
                      <ArrowDownRight size={14} />
                    ) : (
                      <ArrowUpRight size={14} />
                    )}
                    {transaction.direction === "in" ? "In" : "Out"}
                  </span>
                  <span className="transaction-copy">
                    <strong>{transaction.note}</strong>
                    <span className="person-subline">
                      {accountNameById[transaction.accountId] ?? "Account"} · {transaction.createdAt}
                      {transaction.kind === "opening" ? " · Opening" : ""}
                    </span>
                  </span>
                  <strong
                    className={`transaction-amount ${transaction.direction === "in" ? "is-in" : "is-out"}`}
                  >
                    {transaction.direction === "in" ? "+" : "−"}
                    {formatCurrency(transaction.amount)}
                  </strong>
                  <span className="transaction-actions">
                    <RowCrudIcons
                      label={`transaction ${transaction.id}`}
                      onView={() => openView({ kind: "transaction", id: transaction.id })}
                      onEdit={() => openTransactionModal(transaction)}
                      onDelete={() =>
                        requestDelete({
                          kind: "transaction",
                          id: transaction.id,
                          label: transaction.note || transaction.id,
                          detail: `Delete transaction ${transaction.id} (${formatCurrency(transaction.amount)})?`,
                        })
                      }
                    />
                  </span>
                </div>
              ))}
              {allAccountTransactions.length === 0 && (
                <div className="empty-state">No transactions yet. Add an in or out entry.</div>
              )}
            </div>
          </section>
        </div>
      </>
    );
  };

  const renderReports = () => {
    const wonLeads = leads.filter((lead) => lead.status === "Won").length;
    const averageBooking = bookings.length > 0 ? Math.round(grossSales / bookings.length) : 0;
    const conversionRate =
      leads.length > 0 ? Math.round((wonLeads / leads.length) * 100) : 0;
    const destinationCounts = new Map<string, { name: string; count: number; total: number }>();
    for (const booking of bookings) {
      const name = booking.destination.split(",")[0]?.trim() || booking.destination.trim();
      if (!name) continue;
      const key = name.toLowerCase();
      const existing = destinationCounts.get(key) ?? { name, count: 0, total: 0 };
      existing.count += 1;
      existing.total += booking.amount;
      destinationCounts.set(key, existing);
    }
    const popularDestination = Array.from(destinationCounts.values()).sort(
      (left, right) => right.count - left.count || right.total - left.total,
    )[0];
    const popularPackageImage = popularDestination
      ? (packages.find(
          (pkg) => pkg.country.toLowerCase() === popularDestination.name.toLowerCase(),
        )?.image ?? packageImageFromKey(undefined, popularDestination.name))
      : undefined;
    return (
      <>
        <PageHeading
          title="Reports"
          action={
            <Button className="button-hero" onClick={exportBookings}>
              <Download /> CSV
            </Button>
          }
        />
        <div className="report-grid">
          <div className="report-item">
            <span>Contracted Gross Volume</span>
            <strong>{formatCurrency(grossSales)}</strong>
            <p>
              {pipeline.bookingsOpen} open · {pipeline.closed} closed
            </p>
          </div>
          <div className="report-item">
            <span>Lead Conversion</span>
            <strong>{conversionRate}%</strong>
            <p>
              {wonLeads} won of {leads.length} leads · {pipeline.quotesOpen} quotes open
            </p>
          </div>
          <div className="report-item">
            <span>Pay</span>
            <strong>{formatCurrency(collectedPayments)}</strong>
            <p>
              {formatCurrency(pipeline.outstanding)} outstanding · avg booking{" "}
              {formatCurrency(averageBooking)}
            </p>
          </div>
        </div>
        <div className="reports-detail-grid">
          <section className="report-feature">
            <div className="section-heading">
              <div>
                <span className="eyebrow">Trend</span>
                <h2>Revenue</h2>
              </div>
              <span className="muted-copy">Live DB</span>
            </div>
            <RevenueAnalyticsChart bookings={bookings} quotes={quotes} payments={payments} />
          </section>
          <section className="report-destination">
            <span className="eyebrow">Top route</span>
            <h2>{popularDestination?.name ?? "No bookings recorded"}</h2>
            <p>{popularDestination?.count ?? 0} active client bookings include this destination.</p>
            {popularDestination && popularPackageImage && (
              <img src={popularPackageImage} alt={popularDestination.name} />
            )}
          </section>
        </div>
        <section className="report-export">
          <div>
            <span className="eyebrow">Export</span>
            <h2>Bookings CSV</h2>
            <p>Download current bookings and payment balances</p>
          </div>
          <Button variant="outline" onClick={exportBookings}>
            <Download /> Export CSV
          </Button>
        </section>
      </>
    );
  };

  const renderViewModal = () => {
    if (!viewTarget) return null;

    switch (viewTarget.kind) {
      case "booking": {
        const booking = bookings.find((item) => item.id === viewTarget.id);
        if (!booking) return null;
        const remaining = Math.max(booking.amount - booking.paid, 0);
        const bookingPayments = paymentsForBooking(payments, booking.id);
        const linkedCustomer = findMatchingCustomer(customers, {
          customerId: booking.customerId,
          name: booking.customer,
        });
        const docsProgress = getBookingDocsProgress(booking, linkedCustomer);
        return (
          <div className="view-detail-stack">
            <div className="view-detail-grid">
              <div className="view-detail-item">
                <span className="price-caption">Booking ID</span>
                <strong>{booking.id}</strong>
              </div>
              <div className="view-detail-item">
                <span className="price-caption">Status</span>
                <div>
                  <StatusPill status={booking.status} />
                </div>
              </div>
              <div className="view-detail-item">
                <span className="price-caption">Customer</span>
                <strong>{booking.customer}</strong>
              </div>
              <div className="view-detail-item">
                <span className="price-caption">Destination</span>
                <strong>{booking.destination}</strong>
              </div>
              <div className="view-detail-item">
                <span className="price-caption">Travel Date</span>
                <strong>{booking.travelDate}</strong>
              </div>
              <div className="view-detail-item">
                <span className="price-caption">Travellers</span>
                <strong>
                  {booking.travellers} pax · Docs {docsProgress.readyMembers}/
                  {docsProgress.expectedTravellers}
                </strong>
              </div>
              <div className="view-detail-item">
                <span className="price-caption">Contract Value</span>
                <strong>{formatCurrency(booking.amount)}</strong>
              </div>
              <div className="view-detail-item">
                <span className="price-caption">Paid / Balance</span>
                <strong>
                  {formatCurrency(booking.paid)} / {formatCurrency(remaining)}
                </strong>
              </div>
              {(booking.leadId || booking.quoteId) && (
                <div className="view-detail-item">
                  <span className="price-caption">Linked Records</span>
                  <strong>
                    {[booking.leadId, booking.quoteId].filter(Boolean).join(" · ")}
                  </strong>
                </div>
              )}
            </div>
            {bookingPayments.length > 0 && (
              <div className="view-detail-section">
                <span className="eyebrow">Recorded Payments ({bookingPayments.length})</span>
                <div className="view-detail-list">
                  {bookingPayments.map((payment) => (
                    <div className="view-detail-row" key={payment.id}>
                      <span>
                        <strong>{payment.id}</strong> · {payment.paidAt} · {payment.method}
                      </span>
                      <strong>{formatCurrency(payment.amount)}</strong>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div className="modal-footer">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  closeModal();
                  setVaultTarget({ mode: "booking", bookingId: booking.id });
                }}
              >
                <FileText size={14} /> Docs &amp; Pax
              </Button>
              {booking.status !== "Closed" && remaining > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => openPaymentModal(booking)}
                >
                  <HandCoins size={14} /> Record Pay
                </Button>
              )}
              <Button
                type="button"
                className="button-hero"
                onClick={() => {
                  setViewTarget(null);
                  openEditBooking(booking);
                }}
              >
                <Pencil size={14} /> Edit
              </Button>
            </div>
          </div>
        );
      }
      case "lead": {
        const lead = leads.find((item) => item.id === viewTarget.id);
        if (!lead) return null;
        const followUpHistory = [...(lead.followUps ?? [])].reverse();
        const linkedPkg = lead.packageId
          ? packages.find((pkg) => pkg.id === lead.packageId)
          : undefined;
        const paxDetail =
          lead.adults !== undefined
            ? `${lead.adults} Adults${lead.children ? `, ${lead.children} Children` : ""}${lead.infants ? `, ${lead.infants} Infants` : ""}`
            : `${lead.travellers} pax`;

        return (
          <div className="view-detail-stack">
            <div className="view-detail-grid">
              <div className="view-detail-item">
                <span className="price-caption">Lead ID</span>
                <strong>{lead.id}</strong>
              </div>
              <div className="view-detail-item">
                <span className="price-caption">Stage &amp; Priority</span>
                <div className="lead-id-row">
                  <StatusPill status={lead.status} />
                  {lead.priority && (
                    <span className="lead-priority-pill" data-priority={lead.priority}>
                      {lead.priority}
                    </span>
                  )}
                </div>
              </div>
              <div className="view-detail-item">
                <span className="price-caption">Client</span>
                <strong>
                  {lead.name}
                  {lead.company ? ` (${lead.company})` : ""}
                </strong>
              </div>
              <div className="view-detail-item">
                <span className="price-caption">Contact</span>
                <strong>
                  {[lead.phone, lead.whatsapp && lead.whatsapp !== lead.phone ? `WA: ${lead.whatsapp}` : "", lead.email]
                    .filter(Boolean)
                    .join(" · ") || "—"}
                </strong>
              </div>
              <div className="view-detail-item">
                <span className="price-caption">Client City &amp; Departure</span>
                <strong>
                  {[lead.city, lead.departureCity ? `From ${lead.departureCity}` : ""]
                    .filter(Boolean)
                    .join(" · ") || "—"}
                </strong>
              </div>
              <div className="view-detail-item">
                <span className="price-caption">Destination &amp; Trip Type</span>
                <strong>
                  {lead.destination}
                  {lead.nights ? ` · ${lead.nights}N` : ""}
                  {lead.tripType ? ` (${lead.tripType})` : ""}
                </strong>
              </div>
              <div className="view-detail-item">
                <span className="price-caption">Travel Dates</span>
                <strong>
                  {lead.travelDate || "Flexible"}
                  {lead.returnDate ? ` → ${lead.returnDate}` : ""}
                </strong>
              </div>
              <div className="view-detail-item">
                <span className="price-caption">Travellers</span>
                <strong>{paxDetail}</strong>
              </div>
              <div className="view-detail-item">
                <span className="price-caption">Stay &amp; Services</span>
                <strong>
                  {[
                    lead.hotelCategory,
                    lead.mealPlan,
                    lead.flightRequired ? `Flights: ${lead.flightRequired}` : "",
                    lead.visaRequired ? `Visa: ${lead.visaRequired}` : "",
                  ]
                    .filter(Boolean)
                    .join(" · ") || "—"}
                </strong>
              </div>
              <div className="view-detail-item">
                <span className="price-caption">Budget</span>
                <strong>
                  {formatCurrency(lead.budget)}
                  {lead.budgetType ? ` (${lead.budgetType})` : ""}
                </strong>
              </div>
              <div className="view-detail-item">
                <span className="price-caption">Source &amp; Owner</span>
                <strong>
                  {lead.source}
                  {lead.assignedTo ? ` · ${lead.assignedTo}` : ""}
                </strong>
              </div>
              <div className="view-detail-item">
                <span className="price-caption">Next Follow-up / Captured</span>
                <strong>
                  {lead.followUp}
                  {lead.followUpTime ? ` ${lead.followUpTime}` : ""}
                  {lead.followUpType ? ` (${lead.followUpType})` : ""} · {lead.createdAt}
                </strong>
              </div>
            </div>
            {linkedPkg && (
              <div className="view-detail-section">
                <span className="eyebrow">Interested Package</span>
                <p className="muted-copy">
                  {linkedPkg.id} · {linkedPkg.title} ({linkedPkg.nights}N/{linkedPkg.days}D ·{" "}
                  {formatCurrency(linkedPkg.price)})
                </p>
              </div>
            )}
            {lead.lostReason && lead.status === "Lost" && (
              <div className="view-detail-section">
                <span className="eyebrow">Lost Reason</span>
                <p className="muted-copy">{lead.lostReason}</p>
              </div>
            )}
            {lead.notes && (
              <div className="view-detail-section">
                <span className="eyebrow">Notes</span>
                <p className="muted-copy">{lead.notes}</p>
              </div>
            )}
            <div className="view-detail-section">
              <span className="eyebrow">Follow-up History ({followUpHistory.length})</span>
              {followUpHistory.length === 0 ? (
                <p className="muted-copy">No follow-ups logged yet.</p>
              ) : (
                <div className="followup-timeline">
                  {followUpHistory.map((item) => (
                    <div key={item.id} className="followup-timeline-item">
                      <div className="followup-timeline-top">
                        <div className="followup-timeline-badges">
                          <span className="vault-relation-pill">{item.channel}</span>
                          <span className="followup-outcome-pill">{item.outcome}</span>
                        </div>
                        <span className="muted-copy">{item.date}</span>
                      </div>
                      <p className="followup-timeline-note">{item.note}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="modal-footer">
              {lead.status !== "Won" && lead.status !== "Lost" && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setViewTarget(null);
                    openFollowUpModal(lead);
                  }}
                >
                  <CalendarClock size={14} /> Log Follow-up
                </Button>
              )}
              {lead.status !== "Won" && lead.status !== "Lost" && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    closeModal();
                    const matchedPackage =
                      linkedPkg ??
                      packages.find(
                        (item) => item.country.toLowerCase() === lead.destination.toLowerCase(),
                      );
                    openBookTrip({
                      name: lead.name,
                      phone: lead.phone,
                      email: lead.email,
                      ...(lead.city ? { city: lead.city } : {}),
                      destination: lead.destination,
                      ...(toIsoDateInput(lead.travelDate ?? "")
                        ? { travelDate: toIsoDateInput(lead.travelDate ?? "") }
                        : {}),
                      travellers: String(lead.travellers),
                      sellPrice: String(lead.budget),
                      packageId: matchedPackage?.id ?? "",
                      advance: String(Math.round(lead.budget * 0.3)),
                    });
                  }}
                >
                  <Plane size={14} /> Book now
                </Button>
              )}
              <Button
                type="button"
                className="button-hero"
                onClick={() => {
                  setViewTarget(null);
                  openEditLead(lead);
                }}
              >
                <Pencil size={14} /> Edit
              </Button>
            </div>
          </div>
        );
      }
      case "customer": {
        const customer = customers.find((item) => item.id === viewTarget.id);
        if (!customer) return null;
        const stats = countCustomerDocuments(customer);
        const customerBookings = bookings.filter(
          (booking) =>
            booking.customerId === customer.id ||
            booking.customer.trim().toLowerCase() === customer.name.trim().toLowerCase(),
        );
        return (
          <div className="view-detail-stack">
            <div className="view-detail-grid">
              <div className="view-detail-item">
                <span className="price-caption">Customer ID</span>
                <strong>{customer.id}</strong>
              </div>
              <div className="view-detail-item">
                <span className="price-caption">Name</span>
                <strong>{customer.name}</strong>
              </div>
              <div className="view-detail-item">
                <span className="price-caption">Phone</span>
                <strong>{customer.phone || "—"}</strong>
              </div>
              <div className="view-detail-item">
                <span className="price-caption">Email</span>
                <strong>{customer.email || "—"}</strong>
              </div>
              <div className="view-detail-item">
                <span className="price-caption">City / Nationality</span>
                <strong>
                  {[customer.city, customer.nationality].filter(Boolean).join(" · ") || "—"}
                </strong>
              </div>
              <div className="view-detail-item">
                <span className="price-caption">Lifetime Value</span>
                <strong>
                  {customer.trips} trips · {formatCurrency(customer.spent)}
                </strong>
              </div>
              <div className="view-detail-item">
                <span className="price-caption">Next Departure</span>
                <strong>{customer.nextTrip}</strong>
              </div>
              <div className="view-detail-item">
                <span className="price-caption">Traveller Vault</span>
                <strong>
                  {stats.memberCount} members · {stats.docCount} docs
                </strong>
              </div>
            </div>
            {(customer.members ?? []).length > 0 && (
              <div className="view-detail-section">
                <span className="eyebrow">Traveller Members</span>
                <div className="view-detail-list">
                  {(customer.members ?? []).map((member) => (
                    <div className="view-detail-row" key={member.id}>
                      <span>
                        <strong>{member.name}</strong> ({member.relation})
                      </span>
                      <span className="muted-copy">{member.documents.length} docs</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {customerBookings.length > 0 && (
              <div className="view-detail-section">
                <span className="eyebrow">Bookings ({customerBookings.length})</span>
                <div className="view-detail-list">
                  {customerBookings.map((booking) => (
                    <div className="view-detail-row" key={booking.id}>
                      <span>
                        <strong>{booking.id}</strong> · {booking.destination} ({booking.travelDate})
                      </span>
                      <StatusPill status={booking.status} />
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div className="modal-footer">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  closeModal();
                  openBookTrip({
                    customerId: customer.id,
                    name: customer.name,
                    email: customer.email,
                    phone: customer.phone,
                  });
                }}
              >
                <Plus size={14} /> Book a Trip
              </Button>
              <Button
                type="button"
                className="button-hero"
                onClick={() => {
                  closeModal();
                  setVaultTarget({ mode: "customer", customerId: customer.id });
                }}
              >
                <Pencil size={14} /> Edit Profile &amp; Docs
              </Button>
            </div>
          </div>
        );
      }
      case "quote": {
        const quote = quotes.find((item) => item.id === viewTarget.id);
        if (!quote) return null;
        return (
          <div className="view-detail-stack">
            <div className="view-detail-grid">
              <div className="view-detail-item">
                <span className="price-caption">Quote ID</span>
                <strong>{quote.id}</strong>
              </div>
              <div className="view-detail-item">
                <span className="price-caption">Status</span>
                <div>
                  <StatusPill status={quote.status} />
                </div>
              </div>
              <div className="view-detail-item">
                <span className="price-caption">Trip Title</span>
                <strong>{quote.tripTitle}</strong>
              </div>
              <div className="view-detail-item">
                <span className="price-caption">Client</span>
                <strong>
                  {quote.customerName} · {quote.phone || quote.email || "—"}
                </strong>
              </div>
              <div className="view-detail-item">
                <span className="price-caption">Destination &amp; Date</span>
                <strong>
                  {quote.destination} · {quote.travelDate} ({quote.travellers} pax)
                </strong>
              </div>
              <div className="view-detail-item">
                <span className="price-caption">Sell / Cost / Margin</span>
                <strong>
                  {formatCurrency(quote.sellingPrice)} / {formatCurrency(quote.costTotal)} /{" "}
                  {formatCurrency(quote.sellingPrice - quote.costTotal)}
                </strong>
              </div>
            </div>
            {quote.notes && (
              <div className="view-detail-section">
                <span className="eyebrow">Notes</span>
                <p className="muted-copy">{quote.notes}</p>
              </div>
            )}
            <div className="modal-footer">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  closeModal();
                  openQuoteInTripBuilder(quote);
                }}
              >
                <Sparkles size={14} /> Trip Builder
              </Button>
              <Button
                type="button"
                className="button-hero"
                onClick={() => {
                  setViewTarget(null);
                  openEditQuote(quote);
                }}
              >
                <Pencil size={14} /> Edit
              </Button>
            </div>
          </div>
        );
      }
      case "package": {
        const pkg = packages.find((item) => item.id === viewTarget.id);
        if (!pkg) return null;
        const pkgSummary = calculatePackageCostSummary({
          expenses: pkg.expenses,
          customExpenses: pkg.customExpenses,
          charges: pkg.charges,
          sellingPrice: pkg.price,
        });
        const activeExpenseRows = [
          ...PACKAGE_EXPENSE_FIELDS.filter(
            (field) => (pkg.expenses?.[field.key] ?? 0) > 0,
          ).map((field) => ({
            key: field.key,
            label: field.label,
            amount: pkg.expenses?.[field.key] ?? 0,
          })),
          ...(pkg.customExpenses ?? []).map((item) => ({
            key: item.id,
            label: item.label,
            amount: item.amount,
          })),
        ];
        const activeChargeRows = PACKAGE_CHARGE_FIELDS.filter(
          (field) => (pkg.charges?.[field.key] ?? 0) > 0,
        ).map((field) => ({
          key: field.key,
          label: field.label,
          amount: pkg.charges?.[field.key] ?? 0,
        }));
        const displayNetCost =
          pkgSummary.netCost > 0 ? pkgSummary.netCost : (pkg.costTotal ?? 0);
        return (
          <div className="view-detail-stack">
            <img className="view-detail-banner" src={pkg.image} alt={pkg.country} />
            <div className="view-detail-grid">
              <div className="view-detail-item">
                <span className="price-caption">Package ID</span>
                <strong>{pkg.id}</strong>
              </div>
              <div className="view-detail-item">
                <span className="price-caption">Status</span>
                <div>
                  <StatusPill status={pkg.status} />
                </div>
              </div>
              <div className="view-detail-item">
                <span className="price-caption">Title</span>
                <strong>{pkg.title}</strong>
              </div>
              <div className="view-detail-item">
                <span className="price-caption">Destination</span>
                <strong>
                  {pkg.country}
                  {pkg.departureCity ? ` (From ${pkg.departureCity})` : ""}
                </strong>
              </div>
              <div className="view-detail-item">
                <span className="price-caption">Duration & Basis</span>
                <strong>
                  {pkg.days}D / {pkg.nights}N · {pkg.pricingBasis ?? "Per Person"}
                  {pkg.minPax ? ` · Min ${pkg.minPax} pax` : ""}
                </strong>
              </div>
              <div className="view-detail-item">
                <span className="price-caption">Base Rate</span>
                <strong>{formatCurrency(pkg.price)}</strong>
              </div>
              {(pkg.category || pkg.hotelCategory || pkg.mealPlan) && (
                <div className="view-detail-item">
                  <span className="price-caption">Category & Stay</span>
                  <strong>
                    {[pkg.category, pkg.hotelCategory, pkg.mealPlan].filter(Boolean).join(" · ")}
                  </strong>
                </div>
              )}
              {displayNetCost > 0 && (
                <div className="view-detail-item">
                  <span className="price-caption">Net Cost / Est. Profit</span>
                  <strong>
                    {formatCurrency(displayNetCost)} ·{" "}
                    {formatCurrency(pkg.price - displayNetCost)} margin
                  </strong>
                </div>
              )}
            </div>
            {activeExpenseRows.length > 0 && (
              <div className="view-detail-section">
                <span className="eyebrow">
                  Expense Breakdown · {formatCurrency(pkgSummary.totalExpenses)}
                </span>
                <div className="view-detail-list">
                  {activeExpenseRows.map((row) => (
                    <div className="view-detail-row" key={row.key}>
                      <span>{row.label}</span>
                      <strong>{formatCurrency(row.amount)}</strong>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {activeChargeRows.length > 0 && (
              <div className="view-detail-section">
                <span className="eyebrow">Charges, Taxes & Discount</span>
                <div className="view-detail-list">
                  {activeChargeRows.map((row) => (
                    <div className="view-detail-row" key={row.key}>
                      <span>{row.label}</span>
                      <strong>
                        {row.key === "discount"
                          ? `-${formatCurrency(row.amount)}`
                          : formatCurrency(row.amount)}
                      </strong>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {pkg.inclusions.length > 0 && (
              <div className="view-detail-section">
                <span className="eyebrow">Inclusions</span>
                <div className="package-inclusions">
                  {pkg.inclusions.map((inc) => (
                    <span className="inclusion-pill" key={inc}>
                      <Check size={11} /> {inc}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {pkg.exclusions && pkg.exclusions.length > 0 && (
              <div className="view-detail-section">
                <span className="eyebrow">Exclusions</span>
                <div className="package-inclusions">
                  {pkg.exclusions.map((exc) => (
                    <span className="inclusion-pill" key={exc}>
                      <X size={11} /> {exc}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {pkg.notes && (
              <div className="view-detail-section">
                <span className="eyebrow">Notes & Terms</span>
                <p className="muted-copy">{pkg.notes}</p>
              </div>
            )}
            <div className="modal-footer">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  closeModal();
                  openBookTrip({
                    packageId: pkg.id,
                    destination: pkg.country,
                    sellPrice: String(pkg.price),
                  });
                }}
              >
                <Plane size={14} /> Book Package
              </Button>
              <Button
                type="button"
                className="button-hero"
                onClick={() => {
                  setViewTarget(null);
                  openEditPackage(pkg);
                }}
              >
                <Pencil size={14} /> Edit
              </Button>
            </div>
          </div>
        );
      }
      case "vendor": {
        const vendor = vendors.find((item) => item.id === viewTarget.id);
        if (!vendor) return null;
        return (
          <div className="view-detail-stack">
            <div className="view-detail-grid">
              <div className="view-detail-item">
                <span className="price-caption">Vendor ID</span>
                <strong>{vendor.id}</strong>
              </div>
              <div className="view-detail-item">
                <span className="price-caption">Coordinator</span>
                <strong>{vendor.name}</strong>
              </div>
              <div className="view-detail-item">
                <span className="price-caption">Company</span>
                <strong>{vendor.company}</strong>
              </div>
              <div className="view-detail-item">
                <span className="price-caption">Location</span>
                <strong>
                  {vendor.city}, {vendor.country}
                </strong>
              </div>
              <div className="view-detail-item">
                <span className="price-caption">Contact</span>
                <strong>{[vendor.email, vendor.phone].filter(Boolean).join(" · ") || "—"}</strong>
              </div>
              <div className="view-detail-item">
                <span className="price-caption">Daily Rate / Payables</span>
                <strong>
                  {formatCurrency(vendor.rate, vendor.currency)} · Due{" "}
                  {formatCurrency(vendor.pending, vendor.currency)}
                </strong>
              </div>
              <div className="view-detail-item">
                <span className="price-caption">Terms</span>
                <strong>{vendor.terms}</strong>
              </div>
              <div className="view-detail-item">
                <span className="price-caption">Rating</span>
                <strong>{vendor.rating}</strong>
              </div>
            </div>
            {vendor.rateCard && (
              <div className="view-detail-section">
                <span className="eyebrow">Rate Card · {vendor.currency}</span>
                <div className="view-detail-list">
                  {Object.entries(vendor.rateCard).map(([service, amt]) => (
                    <div className="view-detail-row" key={service}>
                      <span>{service}</span>
                      <strong>{formatCurrency(amt ?? 0, vendor.currency)}</strong>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div className="modal-footer">
              <Button
                type="button"
                className="button-hero"
                onClick={() => {
                  setViewTarget(null);
                  openEditVendor(vendor);
                }}
              >
                <Pencil size={14} /> Edit
              </Button>
            </div>
          </div>
        );
      }
      case "destination": {
        const dest = dbDestinations.find(
          (item) => item.country.toLowerCase() === viewTarget.country.toLowerCase(),
        );
        if (!dest) return null;
        const matchedPackages = packages.filter(
          (pkg) => pkg.country.toLowerCase() === dest.country.toLowerCase(),
        );
        const matchedVendors = vendors.filter(
          (vendor) =>
            vendor.country.toLowerCase() === dest.country.toLowerCase() ||
            vendor.city.toLowerCase() === dest.city.toLowerCase(),
        );
        return (
          <div className="view-detail-stack">
            <img className="view-detail-banner" src={dest.image} alt={dest.city} />
            <div className="view-detail-grid">
              <div className="view-detail-item">
                <span className="price-caption">Destination</span>
                <strong>
                  {dest.city}, {dest.country}
                </strong>
              </div>
              <div className="view-detail-item">
                <span className="price-caption">Starting Rate</span>
                <strong>{dest.price > 0 ? formatCurrency(dest.price) : "Custom"}</strong>
              </div>
              <div className="view-detail-item">
                <span className="price-caption">Packages / Vendors</span>
                <strong>
                  {dest.packageCount} packages · {dest.vendorCount} vendors
                </strong>
              </div>
              <div className="view-detail-item">
                <span className="price-caption">Active Bookings</span>
                <strong>{dest.bookingCount} bookings</strong>
              </div>
            </div>
            {matchedPackages.length > 0 && (
              <div className="view-detail-section">
                <span className="eyebrow">Packages</span>
                <div className="view-detail-list">
                  {matchedPackages.map((pkg) => (
                    <div className="view-detail-row" key={pkg.id}>
                      <span>
                        <strong>{pkg.title}</strong> ({pkg.nights}N/{pkg.days}D)
                      </span>
                      <strong>{formatCurrency(pkg.price)}</strong>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {matchedVendors.length > 0 && (
              <div className="view-detail-section">
                <span className="eyebrow">Partners</span>
                <div className="view-detail-list">
                  {matchedVendors.map((vendor) => (
                    <div className="view-detail-row" key={vendor.id}>
                      <span>
                        <strong>{vendor.company}</strong> · {vendor.name}
                      </span>
                      <span>{vendor.terms}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div className="modal-footer">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  closeModal();
                  chooseDestination(dest);
                  chooseSection("Custom Trip Builder");
                }}
              >
                <Sparkles size={14} /> Build Trip
              </Button>
              <Button
                type="button"
                className="button-hero"
                onClick={() => {
                  setViewTarget(null);
                  openEditDestination(dest);
                }}
              >
                <Pencil size={14} /> Edit
              </Button>
            </div>
          </div>
        );
      }
      case "account": {
        const account = accounts.find((item) => item.id === viewTarget.id);
        if (!account) return null;
        const accountTxns = allAccountTransactions.filter(
          (txn) => txn.accountId === account.id,
        );
        return (
          <div className="view-detail-stack">
            <div className="view-detail-grid">
              <div className="view-detail-item">
                <span className="price-caption">Account ID</span>
                <strong>{account.id}</strong>
              </div>
              <div className="view-detail-item">
                <span className="price-caption">Account Name</span>
                <strong>{account.name}</strong>
              </div>
              <div className="view-detail-item">
                <span className="price-caption">Type</span>
                <strong>{account.type}</strong>
              </div>
              <div className="view-detail-item">
                <span className="price-caption">Balance</span>
                <strong>{formatCurrency(account.balance)}</strong>
              </div>
              {account.bankName && (
                <div className="view-detail-item">
                  <span className="price-caption">Bank</span>
                  <strong>{account.bankName}</strong>
                </div>
              )}
              {account.accountNumber && (
                <div className="view-detail-item">
                  <span className="price-caption">Account No.</span>
                  <strong>{account.accountNumber}</strong>
                </div>
              )}
            </div>
            {accountTxns.length > 0 && (
              <div className="view-detail-section">
                <span className="eyebrow">Recent Entries ({accountTxns.length})</span>
                <div className="view-detail-list">
                  {accountTxns.slice(0, 6).map((txn) => (
                    <div className="view-detail-row" key={txn.id}>
                      <span>
                        <strong>{txn.note}</strong> · {txn.createdAt}
                      </span>
                      <strong>
                        {txn.direction === "in" ? "+" : "−"}
                        {formatCurrency(txn.amount)}
                      </strong>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div className="modal-footer">
              <Button
                type="button"
                className="button-hero"
                onClick={() => {
                  setViewTarget(null);
                  openAccountModal(account);
                }}
              >
                <Pencil size={14} /> Edit
              </Button>
            </div>
          </div>
        );
      }
      case "transaction": {
        const txn = accountTransactions.find((item) => item.id === viewTarget.id);
        if (!txn) return null;
        return (
          <div className="view-detail-stack">
            <div className="view-detail-grid">
              <div className="view-detail-item">
                <span className="price-caption">Transaction ID</span>
                <strong>{txn.id}</strong>
              </div>
              <div className="view-detail-item">
                <span className="price-caption">Account</span>
                <strong>{accountNameById[txn.accountId] ?? txn.accountId}</strong>
              </div>
              <div className="view-detail-item">
                <span className="price-caption">Direction</span>
                <strong>{txn.direction === "in" ? "Money In" : "Money Out"}</strong>
              </div>
              <div className="view-detail-item">
                <span className="price-caption">Amount</span>
                <strong>{formatCurrency(txn.amount)}</strong>
              </div>
              <div className="view-detail-item">
                <span className="price-caption">Date</span>
                <strong>{txn.createdAt}</strong>
              </div>
              <div className="view-detail-item">
                <span className="price-caption">Kind</span>
                <strong>{txn.kind === "opening" ? "Opening Balance" : "Ledger Entry"}</strong>
              </div>
              <div className="view-detail-item">
                <span className="price-caption">Note</span>
                <strong>{txn.note || "—"}</strong>
              </div>
              {txn.paymentId && (
                <div className="view-detail-item">
                  <span className="price-caption">Linked Payment</span>
                  <strong>{txn.paymentId}</strong>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <Button
                type="button"
                className="button-hero"
                onClick={() => {
                  setViewTarget(null);
                  openTransactionModal(txn);
                }}
              >
                <Pencil size={14} /> Edit
              </Button>
            </div>
          </div>
        );
      }
    }
  };

  const renderSection = () => {
    switch (section) {
      case "Overview":
        return renderOverview();
      case "Destinations":
        return renderDestinations();
      case "Travel Packages":
        return renderPackages();
      case "Custom Trip Builder":
        return renderTripBuilder();
      case "Leads":
        return renderLeads();
      case "Quotes":
        return renderQuotes();
      case "Bookings":
        return renderBookings();
      case "Vendors":
        return renderVendors();
      case "Customers":
        return renderCustomers();
      case "Finance":
        return renderFinance();
      case "Reports":
        return renderReports();
      default:
        return renderOverview();
    }
  };

  const allNavItems = [...primaryNavigation, ...secondaryNavigation];
  const activeNavItem = allNavItems.find((item) => item.label === section) ?? primaryNavigation[0]!;
  const activeNavGroup = primaryNavigation.some((item) => item.label === section)
    ? "Desk"
    : "Tools";

  return (
    <div className="shiv-app">
      <WaterBackdrop />
      {sidebarOpen && (
        <div
          className="sidebar-mobile-backdrop"
          aria-hidden="true"
          onClick={() => setSidebarOpen(false)}
        />
      )}
      <div className="app-shell">
        <aside className="app-sidebar" data-open={sidebarOpen}>
          <div className="sidebar-brand-row">
            <Button
              variant="ghost"
              className="brand-lockup"
              onClick={() => chooseSection("Overview")}
              aria-label="SHIV home"
            >
              <span className="brand-mark">
                <Compass size={18} />
              </span>
              <span>
                <span className="brand-word">SHIV</span>
                <span className="brand-caption">Travel Desk</span>
              </span>
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="sidebar-close-btn"
              aria-label="Close navigation menu"
              onClick={() => setSidebarOpen(false)}
            >
              <X size={16} />
            </Button>
          </div>

          <nav className="main-navigation" aria-label="Main navigation">
            <div className="sidebar-group">
              <span className="sidebar-group-label">Desk</span>
              <div className="sidebar-nav-list">
                {primaryNavigation.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.label}
                      type="button"
                      className="sidebar-nav-btn"
                      data-active={section === item.label}
                      aria-current={section === item.label ? "page" : undefined}
                      onClick={() => chooseSection(item.label)}
                    >
                      <Icon size={16} />
                      <span>{item.shortLabel}</span>
                      <ChevronRight size={14} className="sidebar-chevron" aria-hidden="true" />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="sidebar-group">
              <span className="sidebar-group-label">Tools</span>
              <div className="sidebar-nav-list">
                {secondaryNavigation.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.label}
                      type="button"
                      className="sidebar-nav-btn"
                      data-active={section === item.label}
                      aria-current={section === item.label ? "page" : undefined}
                      onClick={() => chooseSection(item.label)}
                    >
                      <Icon size={16} />
                      <span>{item.shortLabel}</span>
                      <ChevronRight size={14} className="sidebar-chevron" aria-hidden="true" />
                    </button>
                  );
                })}
              </div>
            </div>
          </nav>

          <div className="sidebar-bottom">
            <div className="sidebar-promo-card">
              <div className="sidebar-promo-badge">
                <Sparkles size={14} />
              </div>
              <strong>Quick Booking</strong>
              <p>3-step wizard for lead, quote &amp; trip reservation.</p>
              <button
                type="button"
                className="sidebar-promo-cta"
                onClick={() => openBookTrip()}
              >
                <Plus size={14} /> Book a Trip
              </button>
            </div>

            <div className="sidebar-user-card">
              <span className="sidebar-user-avatar" aria-hidden="true">
                ST
              </span>
              <div className="sidebar-user-meta">
                <strong>SHIV Travels</strong>
                <span>Operations Desk</span>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="sidebar-theme-btn"
                onClick={toggleTheme}
                aria-label={isDark ? "Switch to light appearance" : "Switch to dark appearance"}
                title={isDark ? "Switch to light appearance" : "Switch to dark appearance"}
              >
                {isDark ? <Sun size={15} /> : <Moon size={15} />}
              </Button>
            </div>
          </div>
        </aside>

        <div className="workspace-shell">
          <header className="workspace-topbar">
            <div className="topbar-left">
              <Button
                variant="ghost"
                size="icon"
                className="mobile-menu-btn"
                aria-label="Open navigation menu"
                onClick={() => setSidebarOpen(true)}
              >
                <Menu size={18} />
              </Button>
              <nav className="topbar-breadcrumb" aria-label="Breadcrumb">
                <span>SHIV</span>
                <ChevronRight size={13} aria-hidden="true" />
                <span>{activeNavGroup}</span>
                <ChevronRight size={13} aria-hidden="true" />
                <strong>{activeNavItem.shortLabel}</strong>
              </nav>
            </div>

            <div className="header-actions">
              <label className="header-search">
                <Search size={14} />
                <input
                  aria-label={`Search ${section.toLowerCase()}`}
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search..."
                />
                {query && (
                  <button
                    type="button"
                    className="search-clear"
                    aria-label="Clear search"
                    onClick={() => setQuery("")}
                  >
                    <X size={13} />
                  </button>
                )}
              </label>
              <Button
                variant="ghost"
                size="icon"
                className="header-icon-btn"
                onClick={toggleTheme}
                aria-label={isDark ? "Switch to light appearance" : "Switch to dark appearance"}
                title={isDark ? "Switch to light appearance" : "Switch to dark appearance"}
              >
                {isDark ? <Sun size={16} /> : <Moon size={16} />}
              </Button>
              <Button className="header-cta" onClick={() => openBookTrip()}>
                <Plus size={14} /> Book a Trip
              </Button>
            </div>
          </header>

          <main className="workspace-main page-enter" key={section}>
            {isLoading ? (
              <div className="empty-state">Loading database records...</div>
            ) : loadError ? (
              <div className="empty-state">
                <p>{loadError}</p>
                <Button className="button-hero mt-3" onClick={() => void loadDesk()}>
                  Retry Connection
                </Button>
              </div>
            ) : (
              renderSection()
            )}
          </main>

          <footer className="workspace-footer">
            <span>SHIV</span>
          </footer>
        </div>
      </div>

      {modal && (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
        >
          <section
            className={`modal-dialog ${modal === "quote" ? "quote-dialog" : ""} ${modal === "book" ? "wizard-dialog" : ""} ${modal === "package" ? "package-dialog" : ""} ${modal === "lead" ? "lead-dialog" : ""} ${modal === "leadFollowUp" ? "followup-dialog" : ""} ${modal === "view" ? "view-dialog" : ""}`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
          >
            <div className="modal-header">
              <div>
                <span className="eyebrow">
                  {modal === "book"
                    ? "3-Step Booking Wizard"
                    : modal === "quote"
                      ? "Quote"
                      : modal === "quoteEdit"
                        ? `Quote · ${editingQuote?.id ?? ""}`
                        : modal === "bookingEdit"
                          ? `Booking · ${editingBooking?.id ?? ""}`
                          : modal === "destinationEdit"
                            ? "Destination"
                            : modal === "package"
                              ? "Signature Catalogue"
                              : modal === "lead"
                                ? editingLead
                                  ? `Lead · ${editingLead.id}`
                                  : "Lead"
                                : modal === "leadFollowUp"
                                  ? `Follow-up · ${followUpLeadId ?? ""}`
                                  : modal === "payment"
                                    ? editingPayment
                                      ? `Edit ${editingPayment.id}`
                                      : "Pay"
                                    : modal === "bank"
                                      ? "Accounts"
                                      : modal === "transaction"
                                        ? "Transactions"
                                        : modal === "view"
                                          ? `View ${viewTarget?.kind ?? "Record"}`
                                          : modal === "confirmDelete"
                                            ? "Confirm Delete"
                                            : "Supplier Network"}
                </span>
                <h2 id="modal-title">
                  {modal === "book"
                    ? "Book a Trip"
                    : modal === "quote"
                      ? "Quote"
                      : modal === "quoteEdit"
                        ? `Edit Quote · ${editingQuote?.id ?? ""}`
                        : modal === "bookingEdit"
                          ? `Edit Booking · ${editingBooking?.id ?? ""}`
                          : modal === "destinationEdit"
                            ? `Edit Destination · ${destinationEditForm.originalCountry}`
                            : modal === "package"
                              ? editingPackage
                                ? "Edit Program Details"
                                : "Create Turnkey Program"
                              : modal === "lead"
                                ? editingLead
                                  ? `Edit Lead · ${editingLead.name}`
                                  : "New lead"
                                : modal === "leadFollowUp"
                                  ? "Follow-up & Activity Log"
                                  : modal === "payment"
                                    ? editingPayment
                                      ? `Edit Payment · ${paymentBooking?.id ?? ""}`
                                      : `Payment · ${paymentBooking?.id ?? ""}`
                                    : modal === "bank"
                                      ? editingAccount
                                        ? `Edit ${editingAccount.type === "Cash" ? "cash" : "bank"} account`
                                        : "Add bank account"
                                      : modal === "transaction"
                                        ? editingTransaction
                                          ? "Edit transaction"
                                          : "Add transaction"
                                        : modal === "view"
                                          ? "Record Details"
                                          : modal === "confirmDelete"
                                            ? `Delete ${deleteTarget?.label ?? "record"}?`
                                            : editingVendor
                                              ? `Edit Partner · ${editingVendor.company}`
                                              : "Add International DMC Partner"}
                </h2>
              </div>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Close dialog"
                onClick={closeModal}
              >
                <X />
              </Button>
            </div>
            {modal === "book" && renderBookTripWizard()}
            {modal === "package" && (
              <PackageForm
                form={packageForm}
                setForm={setPackageForm}
                editingPackage={editingPackage}
                destinationSuggestions={packageDestinationSuggestions}
                onSubmit={savePackage}
                onCancel={closeModal}
              />
            )}
            {modal === "lead" && (
              <LeadForm
                form={leadForm}
                setForm={setLeadForm}
                editingLead={editingLead}
                packages={packages}
                destinationSuggestions={packageDestinationSuggestions}
                statusOptions={[...leadStatusOrder, "Lost" as LeadStatus]}
                onSubmit={saveLead}
                onCancel={closeModal}
              />
            )}
            {modal === "leadFollowUp" &&
              followUpLeadId &&
              (() => {
                const targetLead = leads.find((item) => item.id === followUpLeadId);
                if (!targetLead) return null;
                return (
                  <LeadFollowUpModal
                    lead={targetLead}
                    statusOptions={[...leadStatusOrder, "Lost" as LeadStatus]}
                    todayIso={todayIsoDate()}
                    toIsoDateInput={toIsoDateInput}
                    tripDateLabel={tripDateLabel}
                    onSaveFollowUp={saveLeadFollowUp}
                    onCancel={closeModal}
                  />
                );
              })()}
            {modal === "payment" && paymentBooking && (() => {
              const bookingPayments = paymentsForBooking(payments, paymentBooking.id);
              const remainingBalance = Math.max(paymentBooking.amount - paymentBooking.paid, 0);
              const maxAmount = Math.max(
                maxEditablePaymentAmount(paymentBooking, payments, editingPayment?.id),
                1,
              );
              return (
                <form className="modal-form-grid" onSubmit={recordPayment}>
                  <div className="payment-modal-summary">
                    <div>
                      <span className="price-caption">Total</span>
                      <strong>{formatCurrency(paymentBooking.amount)}</strong>
                    </div>
                    <div>
                      <span className="price-caption">Paid</span>
                      <strong>{formatCurrency(paymentBooking.paid)}</strong>
                    </div>
                    <div>
                      <span className="price-caption">Balance</span>
                      <strong>{formatCurrency(remainingBalance)}</strong>
                    </div>
                  </div>
                  <div className="form-grid">
                    <label className="field-label">
                      Amount (₹)
                      <input
                        className="field-control"
                        type="number"
                        min={1}
                        max={maxAmount}
                        required
                        value={paymentForm.amount}
                        onChange={(event) =>
                          setPaymentForm((current) => ({ ...current, amount: event.target.value }))
                        }
                      />
                    </label>
                    <label className="field-label">
                      Account
                      <select
                        className="field-control"
                        required
                        value={
                          accounts.some((account) => account.id === paymentForm.accountId)
                            ? paymentForm.accountId
                            : (accounts[0]?.id ?? "")
                        }
                        onChange={(event) =>
                          setPaymentForm((current) => ({
                            ...current,
                            accountId: event.target.value,
                          }))
                        }
                      >
                        {accounts.map((account) => (
                          <option key={account.id} value={account.id}>
                            {account.name} (
                            {account.type === "Bank" ? account.bankName || "Bank" : "Cash"}) ·{" "}
                            {formatCurrency(account.balance)}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="field-label">
                      Method
                      <select
                        className="field-control"
                        value={paymentForm.method}
                        onChange={(event) =>
                          setPaymentForm((current) => ({
                            ...current,
                            method: event.target.value as PaymentMethod,
                          }))
                        }
                      >
                        {paymentMethods.map((method) => (
                          <option key={method}>{method}</option>
                        ))}
                      </select>
                    </label>
                    <label className="field-label">
                      Note
                      <input
                        className="field-control"
                        value={paymentForm.note}
                        onChange={(event) =>
                          setPaymentForm((current) => ({ ...current, note: event.target.value }))
                        }
                        placeholder="Advance / balance / installment"
                      />
                    </label>
                  </div>
                  {!editingPayment && bookingPayments.length > 0 && (
                    <div className="payment-history-mini">
                      <span className="price-caption">Recorded payments</span>
                      <div className="payment-history-mini-list">
                        {bookingPayments.map((payment) => (
                          <div className="payment-history-mini-row" key={payment.id}>
                            <span>
                              <strong>{payment.id}</strong> ·{" "}
                              {payment.accountId
                                ? (accountNameById[payment.accountId] ?? "Account")
                                : "Unlinked"}{" "}
                              · {payment.paidAt}
                            </span>
                            <span className="payment-history-mini-actions">
                              <strong>{formatCurrency(payment.amount)}</strong>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="row-action"
                                onClick={() => openPaymentModal(paymentBooking, payment)}
                              >
                                Edit <Pencil size={13} />
                              </Button>
                              {paymentBooking.status !== "Closed" && (
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  className="row-action"
                                  onClick={() => deleteBookingPayment(paymentBooking, payment)}
                                  aria-label={`Delete payment ${payment.id}`}
                                >
                                  Delete <Trash2 size={13} />
                                </Button>
                              )}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  <div className="modal-footer">
                    {editingPayment && paymentBooking.status !== "Closed" && (
                      <Button
                        variant="outline"
                        type="button"
                        onClick={() => deleteBookingPayment(paymentBooking, editingPayment)}
                      >
                        Delete <Trash2 size={14} />
                      </Button>
                    )}
                    <Button variant="outline" type="button" onClick={closeModal}>
                      Cancel
                    </Button>
                    <Button className="button-hero" type="submit" disabled={accounts.length === 0}>
                      {editingPayment ? "Update Payment" : "Record Payment"} <Check />
                    </Button>
                  </div>
                </form>
              );
            })()}
            {modal === "bank" && (
              <form className="modal-form-grid" onSubmit={saveBankAccount}>
                <div className="form-grid">
                  <label className="field-label">
                    Account name
                    <input
                      className="field-control"
                      required
                      value={bankForm.name}
                      onChange={(event) =>
                        setBankForm((current) => ({ ...current, name: event.target.value }))
                      }
                      placeholder={editingAccount?.type === "Cash" ? "Cash" : "HDFC Current"}
                    />
                  </label>
                  {(!editingAccount || editingAccount.type === "Bank") && (
                    <>
                      <label className="field-label">
                        Bank
                        <input
                          className="field-control"
                          value={bankForm.bankName}
                          onChange={(event) =>
                            setBankForm((current) => ({
                              ...current,
                              bankName: event.target.value,
                            }))
                          }
                          placeholder="HDFC"
                        />
                      </label>
                      <label className="field-label">
                        Account no.
                        <input
                          className="field-control"
                          value={bankForm.accountNumber}
                          onChange={(event) =>
                            setBankForm((current) => ({
                              ...current,
                              accountNumber: event.target.value,
                            }))
                          }
                          placeholder="Optional"
                        />
                      </label>
                    </>
                  )}
                  <label className="field-label">
                    Opening balance
                    <input
                      className="field-control"
                      type="number"
                      min={0}
                      value={bankForm.openingBalance}
                      onChange={(event) =>
                        setBankForm((current) => ({
                          ...current,
                          openingBalance: event.target.value,
                        }))
                      }
                      placeholder="0"
                    />
                  </label>
                </div>
                <div className="modal-footer">
                  <Button variant="outline" type="button" onClick={closeModal}>
                    Cancel
                  </Button>
                  <Button className="button-hero" type="submit">
                    {editingAccount ? "Save account" : "Create account"} <Check />
                  </Button>
                </div>
              </form>
            )}
            {modal === "transaction" && (
              <form className="modal-form-grid" onSubmit={saveAccountTransaction}>
                <div className="form-grid">
                  <label className="field-label">
                    Account
                    <select
                      className="field-control"
                      value={txnForm.accountId}
                      onChange={(event) =>
                        setTxnForm((current) => ({
                          ...current,
                          accountId: event.target.value,
                        }))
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
                      disabled={Boolean(editingTransaction?.paymentId)}
                      value={txnForm.direction}
                      onChange={(event) =>
                        setTxnForm((current) => ({
                          ...current,
                          direction: event.target.value as TransactionDirection,
                        }))
                      }
                    >
                      <option value="in">In</option>
                      <option value="out">Out</option>
                    </select>
                  </label>
                  <label className="field-label">
                    Amount (₹)
                    <input
                      className="field-control"
                      type="number"
                      min={1}
                      required
                      value={txnForm.amount}
                      onChange={(event) =>
                        setTxnForm((current) => ({ ...current, amount: event.target.value }))
                      }
                    />
                  </label>
                </div>
                <label className="field-label">
                  Note
                  <input
                    className="field-control"
                    value={txnForm.note}
                    onChange={(event) =>
                      setTxnForm((current) => ({ ...current, note: event.target.value }))
                    }
                    placeholder={
                      editingTransaction?.kind === "opening"
                        ? "Opening balance"
                        : "Advance / expense / transfer"
                    }
                  />
                </label>
                <div className="modal-footer">
                  <Button variant="outline" type="button" onClick={closeModal}>
                    Cancel
                  </Button>
                  <Button className="button-hero" type="submit">
                    {editingTransaction ? "Update entry" : "Save entry"} <Check />
                  </Button>
                </div>
              </form>
            )}
            {modal === "vendor" && (
              <form className="modal-form-grid" onSubmit={saveVendor}>
                <div className="form-grid">
                  <label className="field-label">
                    Lead Coordinator
                    <input
                      className="field-control"
                      required
                      value={vendorForm.name}
                      onChange={(event) =>
                        setVendorForm((current) => ({ ...current, name: event.target.value }))
                      }
                    />
                  </label>
                  <label className="field-label">
                    Company Name
                    <input
                      className="field-control"
                      required
                      value={vendorForm.company}
                      onChange={(event) =>
                        setVendorForm((current) => ({ ...current, company: event.target.value }))
                      }
                    />
                  </label>
                  <label className="field-label">
                    City
                    <input
                      className="field-control"
                      required
                      value={vendorForm.city}
                      onChange={(event) =>
                        setVendorForm((current) => ({ ...current, city: event.target.value }))
                      }
                    />
                  </label>
                  <label className="field-label">
                    Country
                    <input
                      className="field-control"
                      required
                      value={vendorForm.country}
                      onChange={(event) =>
                        setVendorForm((current) => ({ ...current, country: event.target.value }))
                      }
                    />
                  </label>
                  <label className="field-label">
                    Official Email
                    <input
                      className="field-control"
                      type="email"
                      value={vendorForm.email}
                      onChange={(event) =>
                        setVendorForm((current) => ({ ...current, email: event.target.value }))
                      }
                    />
                  </label>
                  <label className="field-label">
                    Direct Phone
                    <input
                      className="field-control"
                      type="tel"
                      value={vendorForm.phone}
                      onChange={(event) =>
                        setVendorForm((current) => ({ ...current, phone: event.target.value }))
                      }
                    />
                  </label>
                  <label className="field-label">
                    Operating Currency
                    <select
                      className="field-control"
                      value={vendorForm.currency}
                      onChange={(event) =>
                        setVendorForm((current) => ({ ...current, currency: event.target.value }))
                      }
                    >
                      {["USD", "AED", "EUR", "THB", "INR", "JPY"].map((currency) => (
                        <option key={currency}>{currency}</option>
                      ))}
                    </select>
                  </label>
                  <label className="field-label">
                    Contracted Daily Rate
                    <input
                      className="field-control"
                      type="number"
                      min={0}
                      value={vendorForm.rate}
                      onChange={(event) =>
                        setVendorForm((current) => ({ ...current, rate: event.target.value }))
                      }
                    />
                  </label>
                </div>
                <div className="vendor-rate-form">
                  <span className="eyebrow">Local Service Rate Card · {vendorForm.currency}</span>
                  <div className="form-grid three">
                    {(
                      [
                        ["hotels", "Hotels"],
                        ["food", "Food & Dining"],
                        ["transport", "Transfers"],
                        ["activities", "Excursions"],
                      ] as const
                    ).map(([field, label]) => (
                      <label className="field-label" key={field}>
                        {label}
                        <input
                          className="field-control"
                          type="number"
                          min={0}
                          value={vendorForm[field]}
                          onChange={(event) =>
                            setVendorForm((current) => ({
                              ...current,
                              [field]: event.target.value,
                            }))
                          }
                        />
                      </label>
                    ))}
                  </div>
                </div>
                <div className="form-grid">
                  <label className="field-label">
                    Settlement Terms
                    <select
                      className="field-control"
                      value={vendorForm.terms}
                      onChange={(event) =>
                        setVendorForm((current) => ({ ...current, terms: event.target.value }))
                      }
                    >
                      {["Net 7 days", "Net 14 days", "Net 30 days", "50% on booking"].map((term) => (
                        <option key={term}>{term}</option>
                      ))}
                    </select>
                  </label>
                  <label className="field-label">
                    Outstanding Payables ({vendorForm.currency})
                    <input
                      className="field-control"
                      type="number"
                      min={0}
                      value={vendorForm.pending}
                      onChange={(event) =>
                        setVendorForm((current) => ({ ...current, pending: event.target.value }))
                      }
                    />
                  </label>
                </div>
                <div className="modal-footer">
                  <Button variant="outline" type="button" onClick={closeModal}>
                    Cancel
                  </Button>
                  <Button className="button-hero" type="submit">
                    {editingVendor ? "Save Partner Changes" : "Register Partner DMC"} <ArrowRight />
                  </Button>
                </div>
              </form>
            )}
            {modal === "bookingEdit" && editingBooking && (
              <form className="modal-form-grid" onSubmit={saveBookingEdit}>
                <div className="form-grid">
                  <label className="field-label">
                    Customer Name
                    <input
                      className="field-control"
                      required
                      value={bookingEditForm.customer}
                      onChange={(event) =>
                        setBookingEditForm((current) => ({
                          ...current,
                          customer: event.target.value,
                        }))
                      }
                    />
                  </label>
                  <label className="field-label">
                    Destination
                    <input
                      className="field-control"
                      list="package-destination-options"
                      required
                      value={bookingEditForm.destination}
                      onChange={(event) =>
                        setBookingEditForm((current) => ({
                          ...current,
                          destination: event.target.value,
                        }))
                      }
                    />
                  </label>
                  <label className="field-label">
                    Travel Date
                    <input
                      className="field-control"
                      type="date"
                      value={bookingEditForm.travelDate}
                      onChange={(event) =>
                        setBookingEditForm((current) => ({
                          ...current,
                          travelDate: event.target.value,
                        }))
                      }
                    />
                  </label>
                  <label className="field-label">
                    Travellers
                    <input
                      className="field-control"
                      type="number"
                      min={1}
                      required
                      value={bookingEditForm.travellers}
                      onChange={(event) =>
                        setBookingEditForm((current) => ({
                          ...current,
                          travellers: event.target.value,
                        }))
                      }
                    />
                  </label>
                  <label className="field-label">
                    Contract Value (₹)
                    <input
                      className="field-control"
                      type="number"
                      min={editingBooking.paid}
                      required
                      value={bookingEditForm.amount}
                      onChange={(event) =>
                        setBookingEditForm((current) => ({
                          ...current,
                          amount: event.target.value,
                        }))
                      }
                    />
                  </label>
                  <label className="field-label">
                    Paid so far
                    <input
                      className="field-control"
                      disabled
                      value={formatCurrency(editingBooking.paid)}
                    />
                  </label>
                </div>
                <label className="wizard-check">
                  <input
                    type="checkbox"
                    checked={bookingEditForm.isClosed}
                    onChange={(event) =>
                      setBookingEditForm((current) => ({
                        ...current,
                        isClosed: event.target.checked,
                      }))
                    }
                  />
                  Mark booking file as closed
                </label>
                <div className="modal-footer">
                  <Button variant="outline" type="button" onClick={closeModal}>
                    Cancel
                  </Button>
                  <Button className="button-hero" type="submit">
                    Save Booking <Check />
                  </Button>
                </div>
              </form>
            )}
            {modal === "quoteEdit" && editingQuote && (
              <form className="modal-form-grid" onSubmit={saveQuoteEdit}>
                <div className="form-grid">
                  <label className="field-label">
                    Trip Title
                    <input
                      className="field-control"
                      required
                      value={quoteEditForm.tripTitle}
                      onChange={(event) =>
                        setQuoteEditForm((current) => ({
                          ...current,
                          tripTitle: event.target.value,
                        }))
                      }
                    />
                  </label>
                  <label className="field-label">
                    Client Name
                    <input
                      className="field-control"
                      required
                      value={quoteEditForm.customerName}
                      onChange={(event) =>
                        setQuoteEditForm((current) => ({
                          ...current,
                          customerName: event.target.value,
                        }))
                      }
                    />
                  </label>
                  <label className="field-label">
                    Email
                    <input
                      className="field-control"
                      type="email"
                      value={quoteEditForm.email}
                      onChange={(event) =>
                        setQuoteEditForm((current) => ({ ...current, email: event.target.value }))
                      }
                    />
                  </label>
                  <label className="field-label">
                    Phone
                    <input
                      className="field-control"
                      value={quoteEditForm.phone}
                      onChange={(event) =>
                        setQuoteEditForm((current) => ({ ...current, phone: event.target.value }))
                      }
                    />
                  </label>
                  <label className="field-label">
                    Destination
                    <input
                      className="field-control"
                      list="package-destination-options"
                      required
                      value={quoteEditForm.destination}
                      onChange={(event) =>
                        setQuoteEditForm((current) => ({
                          ...current,
                          destination: event.target.value,
                        }))
                      }
                    />
                  </label>
                  <label className="field-label">
                    Travel Date
                    <input
                      className="field-control"
                      type="date"
                      value={quoteEditForm.travelDate}
                      onChange={(event) =>
                        setQuoteEditForm((current) => ({
                          ...current,
                          travelDate: event.target.value,
                        }))
                      }
                    />
                  </label>
                  <label className="field-label">
                    Travellers
                    <input
                      className="field-control"
                      type="number"
                      min={1}
                      required
                      value={quoteEditForm.travellers}
                      onChange={(event) =>
                        setQuoteEditForm((current) => ({
                          ...current,
                          travellers: event.target.value,
                        }))
                      }
                    />
                  </label>
                  <label className="field-label">
                    Status
                    <select
                      className="field-control"
                      value={quoteEditForm.status}
                      onChange={(event) =>
                        setQuoteEditForm((current) => ({
                          ...current,
                          status: event.target.value as QuoteStatus,
                        }))
                      }
                    >
                      {quoteStatusOrder.map((status) => (
                        <option key={status}>{status}</option>
                      ))}
                    </select>
                  </label>
                  <label className="field-label">
                    Selling Price (₹)
                    <input
                      className="field-control"
                      type="number"
                      min={0}
                      required
                      value={quoteEditForm.sellingPrice}
                      onChange={(event) =>
                        setQuoteEditForm((current) => ({
                          ...current,
                          sellingPrice: event.target.value,
                        }))
                      }
                    />
                  </label>
                  <label className="field-label">
                    Cost Total (₹)
                    <input
                      className="field-control"
                      type="number"
                      min={0}
                      required
                      value={quoteEditForm.costTotal}
                      onChange={(event) =>
                        setQuoteEditForm((current) => ({
                          ...current,
                          costTotal: event.target.value,
                        }))
                      }
                    />
                  </label>
                </div>
                <label className="field-label">
                  Notes
                  <textarea
                    className="field-control lead-notes-field"
                    rows={3}
                    value={quoteEditForm.notes}
                    onChange={(event) =>
                      setQuoteEditForm((current) => ({ ...current, notes: event.target.value }))
                    }
                  />
                </label>
                <div className="modal-footer">
                  <Button
                    variant="outline"
                    type="button"
                    onClick={() => {
                      const target = editingQuote;
                      closeModal();
                      openQuoteInTripBuilder(target);
                    }}
                  >
                    <Sparkles size={14} /> Open in Trip Builder
                  </Button>
                  <Button variant="outline" type="button" onClick={closeModal}>
                    Cancel
                  </Button>
                  <Button className="button-hero" type="submit">
                    Save Quote <Check />
                  </Button>
                </div>
              </form>
            )}
            {modal === "destinationEdit" && (
              <form className="modal-form-grid" onSubmit={saveDestinationEdit}>
                <div className="form-grid">
                  <label className="field-label">
                    Country / Destination
                    <input
                      className="field-control"
                      required
                      value={destinationEditForm.country}
                      onChange={(event) =>
                        setDestinationEditForm((current) => ({
                          ...current,
                          country: event.target.value,
                        }))
                      }
                    />
                  </label>
                  <label className="field-label">
                    Primary City
                    <input
                      className="field-control"
                      value={destinationEditForm.city}
                      onChange={(event) =>
                        setDestinationEditForm((current) => ({
                          ...current,
                          city: event.target.value,
                        }))
                      }
                    />
                  </label>
                </div>
                <p className="muted-copy">
                  Updates matching packages and partner DMCs linked to{" "}
                  {destinationEditForm.originalCountry}.
                </p>
                <div className="modal-footer">
                  <Button variant="outline" type="button" onClick={closeModal}>
                    Cancel
                  </Button>
                  <Button className="button-hero" type="submit">
                    Save Destination <Check />
                  </Button>
                </div>
              </form>
            )}
            {modal === "view" && renderViewModal()}
            {modal === "confirmDelete" && deleteTarget && (
              <div className="modal-form-grid">
                <p className="delete-confirm-copy">
                  {deleteTarget.detail ?? `Are you sure you want to delete ${deleteTarget.label}?`}{" "}
                  <strong>This action cannot be undone.</strong>
                </p>
                <div className="modal-footer">
                  <Button variant="outline" type="button" onClick={closeModal}>
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    onClick={executeDelete}
                  >
                    <Trash2 size={14} /> Delete
                  </Button>
                </div>
              </div>
            )}
            {modal === "quote" && (() => {
              const quoteCountry = selectedCountry.trim() || activeDestination?.country || "";
              const quotePkg = packages.find(
                (item) => item.country.toLowerCase() === quoteCountry.toLowerCase(),
              );
              const quoteInclusions = quotePkg?.inclusions ?? [];
              const quoteImage = quotePkg?.image ?? activeDestination?.image;
              return (
                <div className="quote-preview">
                  {quoteImage && (
                    <img
                      className="quote-preview-image"
                      src={quoteImage}
                      alt={`${quoteCountry || "Destination"} landscape`}
                    />
                  )}
                  <div className="quote-preview-body">
                    <span className="eyebrow">
                      Quote{quoteCountry ? ` · ${quoteCountry}` : ""}
                    </span>
                    <h2>
                      {tripTitle || (quoteCountry ? `Trip to ${quoteCountry}` : "Custom Itinerary")}
                    </h2>
                    <p>
                      Prepared for {travellerName.trim() || "Client"} · {travellers} passengers ·
                      departure {tripDateLabel(travelDate)}.
                    </p>
                    {quoteInclusions.length > 0 && (
                      <div className="quote-inclusions">
                        {quoteInclusions.map((inclusion) => (
                          <span key={inclusion}>
                            <Check size={13} />
                            {inclusion}
                          </span>
                        ))}
                      </div>
                    )}
                    {itinerary.length > 0 && (
                      <div className="quote-itinerary">
                        <strong>Schedule Overview</strong>
                        {itinerary.map((item) => {
                          const filledSlots = sortSlotsChronologically(
                            item.slots.filter((slot) => slot.activity.trim().length > 0),
                          );
                          return (
                            <div className="quote-itinerary-day" key={item.id}>
                              <span className="quote-itinerary-day-head">
                                <b>{item.day}</b>
                                <span>{item.title || "Day schedule"}</span>
                              </span>
                              {filledSlots.length > 0 && (
                                <ul className="quote-itinerary-slots">
                                  {filledSlots.map((slot) => (
                                    <li key={slot.id}>
                                      <time>{formatItineraryTime(slot.time)}</time>
                                      <span>{slot.activity.trim()}</span>
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                    <div className="quote-total-row">
                      <span>Proposal Total · all passengers</span>
                      <strong>{formatCurrency(totals.packageAmount)}</strong>
                    </div>
                    <div className="modal-footer">
                      <Button variant="outline" onClick={() => setModal(null)}>
                        Close
                      </Button>
                      <Button className="button-hero" onClick={addBooking}>
                        <Check /> Book
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })()}
          </section>
        </div>
      )}
      {vaultTarget && (() => {
        const targetBooking =
          vaultTarget.mode === "booking"
            ? bookings.find((item) => item.id === vaultTarget.bookingId) ?? null
            : null;
        const targetCustomer =
          vaultTarget.mode === "customer"
            ? customers.find((item) => item.id === vaultTarget.customerId) ?? null
            : targetBooking
              ? findMatchingCustomer(customers, {
                  customerId: targetBooking.customerId,
                  name: targetBooking.customer,
                }) ?? null
              : null;

        return (
          <TravellerVaultModal
            customer={targetCustomer}
            booking={targetBooking}
            existingCustomerIds={customers.map((item) => item.id)}
            todayLabel={todayLabel()}
            onSave={handleVaultSave}
            onBookForCustomer={(savedCustomer) => {
              setVaultTarget(null);
              openBookTrip({
                customerId: savedCustomer.id,
                name: savedCustomer.name,
                email: savedCustomer.email,
                phone: savedCustomer.phone,
              });
            }}
            onClose={() => setVaultTarget(null)}
            onNotify={notify}
            onPreviewDocument={(doc, memberName) => setPreviewDoc({ doc, memberName })}
          />
        );
      })()}
      {previewDoc && (
        <DocumentPreviewModal
          document={previewDoc.doc}
          memberName={previewDoc.memberName}
          onClose={() => setPreviewDoc(null)}
        />
      )}
      {notice && (
        <div className="notice-toast" role="status">
          <Check size={16} />
          {notice}
        </div>
      )}
    </div>
  );
}

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "SHIV · Luxury Travel Operations & Itinerary Studio" },
      {
        name: "description",
        content:
          "A high-performance workspace for custom luxury travel, multi-currency supplier reconciliations, and instant client proposals.",
      },
      { property: "og:title", content: "SHIV · Luxury Travel Operations & Itinerary Studio" },
      {
        property: "og:description",
        content:
          "A high-performance workspace for custom luxury travel, multi-currency supplier reconciliations, and instant client proposals.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: App,
});
