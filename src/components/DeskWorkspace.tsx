import { useNavigate } from "@tanstack/react-router";
import {
  ArrowDownRight,
  ArrowLeft,
  ArrowRight,
  ArrowUpDown,
  ArrowUpRight,
  BadgeCheck,
  Building2,
  CalendarClock,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  CircleDollarSign,
  ClipboardList,
  Clock,
  Compass,
  Download,
  Eye,
  FileCheck2,
  FileText,
  Flame,
  Globe2,
  HandCoins,
  LayoutGrid,
  List,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  Moon,
  Package,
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
  UsersRound,
  WalletCards,
  X,
} from "lucide-react";
import {
  createContext,
  Fragment,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type FormEvent,
  type ReactNode,
  type SetStateAction,
} from "react";

import { Button } from "@/components/ui/button";
import { DocumentPreviewModal } from "@/components/DocumentPreviewModal";
import { createEmptyLeadForm, LeadForm, type LeadFormState } from "@/components/LeadForm";
import { LeadFollowUpModal, type FollowUpSubmission } from "@/components/LeadFollowUpModal";
import { LeadImportModal } from "@/components/LeadImportModal";
import { LeadsModule } from "@/components/LeadsModule";
import {
  createEmptyGroupTripForm,
  GroupTripFormModal,
  groupTripToFormState,
  type GroupTripFormState,
} from "@/components/GroupTripFormModal";
import {
  createEmptyGroupMemberForm,
  groupMemberToFormState,
  JoinGroupTripModal,
  type GroupMemberFormState,
} from "@/components/JoinGroupTripModal";
import { StrangersTripsModule } from "@/components/StrangersTripsModule";
import {
  NewQuoteForm,
  type NewPackageQuotePayload,
  type TripBuilderPrefill,
} from "@/components/NewQuoteForm";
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
import { CustomerJourneyWorkflowBar } from "@/components/CustomerJourneyWorkflowBar";
import { CustomerJourneyPanel } from "@/components/CustomerJourneyPanel";
import { WaterBackdrop } from "@/components/WaterThemeEffects";
import {
  resolveCustomerJourney,
  type CustomerJourneyData,
  type JourneyAnchor,
  type JourneyStep,
} from "@/lib/customer-journey";
import { OverviewDashboard, RevenueAnalyticsChart } from "@/components/dashboard/OverviewDashboard";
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
  packageKeyFromImage,
  saveDeskSnapshot,
  type DeskSnapshot,
} from "@/lib/desk-api";
import { getModuleBySection, type DeskModuleSlug, type Section } from "@/lib/desk-modules";
import {
  computeGroupTripStats,
  deriveGroupMemberStatus,
  deriveGroupTripStatus,
} from "@/lib/group-trips";
import { getFollowUpUrgency, getPipelineColumn, type PipelineColumnKey } from "@/lib/lead-utils";
import {
  DEFAULT_REQUIRED_DOCS,
  type Account,
  type AccountTransaction,
  type Booking,
  type BookingStatus,
  type Customer,
  type Destination,
  type GroupMemberStatus,
  type GroupTrip,
  type GroupTripMember,
  type GroupTripStatus,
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
  formatCompactINR,
  formatCurrency,
  groupCurrencyAmounts,
  PACKAGE_CHARGE_FIELDS,
  PACKAGE_EXPENSE_FIELDS,
  packagePriceMultiplier,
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
  deleteBookingsAndReverseLedgers,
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

const primaryNavigation: { label: Section; shortLabel: string; icon: typeof Compass }[] = [
  { label: "Overview", shortLabel: "Home", icon: Compass },
  { label: "Leads", shortLabel: "Leads", icon: Target },
  { label: "Quotes", shortLabel: "Quotes", icon: ClipboardList },
  { label: "Bookings", shortLabel: "Bookings", icon: CalendarDays },
  { label: "Strangers Trips", shortLabel: "Group Trips", icon: UsersRound },
  { label: "Customers", shortLabel: "Clients", icon: Users },
];

const catalogNavigation: { label: Section; shortLabel: string; icon: typeof Compass }[] = [
  { label: "Travel Packages", shortLabel: "Packages", icon: Globe2 },
  { label: "Custom Trip Builder", shortLabel: "Trip Builder", icon: Sparkles },
  { label: "Destinations", shortLabel: "Places", icon: MapPin },
  { label: "Vendors", shortLabel: "Vendors", icon: Building2 },
];

const financeNavigation: { label: Section; shortLabel: string; icon: typeof Compass }[] = [
  { label: "Finance", shortLabel: "Accounts", icon: WalletCards },
  { label: "Reports", shortLabel: "Reports", icon: FileText },
];

const secondaryNavigation: { label: Section; shortLabel: string; icon: typeof Compass }[] = [
  ...catalogNavigation,
  ...financeNavigation,
];

const leadStatusOrder: LeadStatus[] = ["New", "Contacted", "Qualified", "Proposal sent", "Won"];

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
  | "quoteCreate"
  | "quoteEdit"
  | "bookingEdit"
  | "destinationEdit"
  | "lead"
  | "leadFollowUp"
  | "leadImport"
  | "groupTrip"
  | "groupMember"
  | "groupMemberPayment"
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
  | { kind: "groupTrip"; id: string; label: string; detail?: string }
  | {
      kind: "groupTripMember";
      tripId: string;
      memberId: string;
      label: string;
      detail?: string;
    }
  | null;

const emptyPaymentForm = {
  amount: "",
  accountId: "",
  method: "UPI" as PaymentMethod,
  note: "",
};

const emptyBookForm = {
  leadId: "",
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

const statusOrder: BookingStatus[] = ["Awaiting payment", "Partially paid", "Confirmed", "Closed"];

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

type DeskStoreValue = {
  bookings: Booking[];
  setBookings: Dispatch<SetStateAction<Booking[]>>;
  packages: TravelPackage[];
  setPackages: Dispatch<SetStateAction<TravelPackage[]>>;
  vendors: Vendor[];
  setVendors: Dispatch<SetStateAction<Vendor[]>>;
  customers: Customer[];
  setCustomers: Dispatch<SetStateAction<Customer[]>>;
  leads: Lead[];
  setLeads: Dispatch<SetStateAction<Lead[]>>;
  quotes: Quote[];
  setQuotes: Dispatch<SetStateAction<Quote[]>>;
  payments: Payment[];
  setPayments: Dispatch<SetStateAction<Payment[]>>;
  accounts: Account[];
  setAccounts: Dispatch<SetStateAction<Account[]>>;
  accountTransactions: AccountTransaction[];
  setAccountTransactions: Dispatch<SetStateAction<AccountTransaction[]>>;
  groupTrips: GroupTrip[];
  setGroupTrips: Dispatch<SetStateAction<GroupTrip[]>>;
  selectedGroupTripId: string | null;
  setSelectedGroupTripId: Dispatch<SetStateAction<string | null>>;
  selectedCountry: string;
  setSelectedCountry: Dispatch<SetStateAction<string>>;
  expenseBreakdown: ExpenseBreakdown;
  setExpenseBreakdown: Dispatch<SetStateAction<ExpenseBreakdown>>;
  serviceCharge: number;
  setServiceCharge: Dispatch<SetStateAction<number>>;
  sellingPrice: number | undefined;
  setSellingPrice: Dispatch<SetStateAction<number | undefined>>;
  travellerName: string;
  setTravellerName: Dispatch<SetStateAction<string>>;
  travellerEmail: string;
  setTravellerEmail: Dispatch<SetStateAction<string>>;
  travellerPhone: string;
  setTravellerPhone: Dispatch<SetStateAction<string>>;
  travelDate: string;
  setTravelDate: Dispatch<SetStateAction<string>>;
  travellers: number;
  setTravellers: Dispatch<SetStateAction<number>>;
  tripTitle: string;
  setTripTitle: Dispatch<SetStateAction<string>>;
  activeLeadId: string | null;
  setActiveLeadId: Dispatch<SetStateAction<string | null>>;
  activeQuoteId: string | null;
  setActiveQuoteId: Dispatch<SetStateAction<string | null>>;
  itinerary: ItineraryDay[];
  setItinerary: Dispatch<SetStateAction<ItineraryDay[]>>;
  isLoading: boolean;
  loadError: string | null;
  notice: string;
  setNotice: Dispatch<SetStateAction<string>>;
  isDark: boolean;
  setIsDark: Dispatch<SetStateAction<boolean>>;
  loadDesk: (signal?: AbortSignal, moduleSlug?: DeskModuleSlug) => Promise<void>;
  syncRouteModule: (moduleSlug: DeskModuleSlug, signal?: AbortSignal) => Promise<void>;
};

const DeskStoreContext = createContext<DeskStoreValue | null>(null);

export function DeskStoreProvider({
  children,
  standalone = false,
}: {
  children: ReactNode;
  standalone?: boolean;
}) {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [packages, setPackages] = useState<TravelPackage[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [accountTransactions, setAccountTransactions] = useState<AccountTransaction[]>([]);
  const [groupTrips, setGroupTrips] = useState<GroupTrip[]>([]);
  const [selectedGroupTripId, setSelectedGroupTripId] = useState<string | null>(null);
  const [selectedCountry, setSelectedCountry] = useState("");
  const [expenseBreakdown, setExpenseBreakdown] = useState<ExpenseBreakdown>(emptyExpenseBreakdown);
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
  const [itinerary, setItinerary] = useState<ItineraryDay[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [isDark, setIsDark] = useState(false);

  const hasHydratedRef = useRef(false);
  const skipNextPersistRef = useRef(false);
  const persistQueueRef = useRef(Promise.resolve());
  const mutationVersionRef = useRef(0);
  const activeModuleSlugRef = useRef<DeskModuleSlug>("overview");
  const loadedModuleRef = useRef<DeskModuleSlug | null>(null);

  const applySnapshot = useCallback((snapshot: DeskSnapshot) => {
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
    const hydratedGroupTrips = snapshot.groupTrips ?? [];
    setGroupTrips(hydratedGroupTrips);
    setSelectedGroupTripId((current) => {
      if (current && hydratedGroupTrips.some((item) => item.id === current)) {
        return current;
      }
      return hydratedGroupTrips[0]?.id ?? null;
    });
    setSelectedCountry((current) => {
      if (current) return current;
      return snapshot.packages[0]?.country ?? snapshot.vendors[0]?.country ?? "";
    });
    setIsLoading(false);
  }, []);

  const loadDesk = useCallback(
    (signal?: AbortSignal, moduleSlug?: DeskModuleSlug) => {
      setIsLoading(true);
      setLoadError(null);
      const targetSlug = standalone ? undefined : (moduleSlug ?? activeModuleSlugRef.current);

      return fetchDeskSnapshot(signal, targetSlug)
        .then((snapshot) => {
          if (signal?.aborted) return;
          if (moduleSlug) {
            loadedModuleRef.current = moduleSlug;
          }
          applySnapshot(snapshot);
        })
        .catch((error: unknown) => {
          if (signal?.aborted) return;
          if (error instanceof DOMException && error.name === "AbortError") return;
          setIsLoading(false);
          setLoadError(
            error instanceof Error ? error.message : "Could not load data from database",
          );
        });
    },
    [applySnapshot, standalone],
  );

  const syncRouteModule = useCallback(
    async (moduleSlug: DeskModuleSlug, signal?: AbortSignal) => {
      activeModuleSlugRef.current = moduleSlug;
      if (!hasHydratedRef.current) {
        await loadDesk(signal, moduleSlug);
        return;
      }
      if (standalone || loadedModuleRef.current === moduleSlug) {
        return;
      }

      const startVersion = mutationVersionRef.current;
      await persistQueueRef.current.catch(() => {});
      if (signal?.aborted || mutationVersionRef.current !== startVersion) return;

      try {
        const snapshot = await fetchDeskSnapshot(signal, moduleSlug);
        if (signal?.aborted || mutationVersionRef.current !== startVersion) return;
        loadedModuleRef.current = moduleSlug;
        applySnapshot(snapshot);
      } catch {
        // Preserve already-hydrated desk data if a background module refresh fails.
      }
    },
    [applySnapshot, loadDesk, standalone],
  );

  useEffect(() => {
    if (!hasHydratedRef.current) return;
    if (skipNextPersistRef.current) {
      skipNextPersistRef.current = false;
      return;
    }

    mutationVersionRef.current += 1;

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
      groupTrips,
    };

    const targetSlug = standalone ? undefined : activeModuleSlugRef.current;

    persistQueueRef.current = persistQueueRef.current
      .catch(() => {})
      .then(() => saveDeskSnapshot(snapshot, undefined, targetSlug))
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
    groupTrips,
    standalone,
  ]);

  const value: DeskStoreValue = {
    bookings,
    setBookings,
    packages,
    setPackages,
    vendors,
    setVendors,
    customers,
    setCustomers,
    leads,
    setLeads,
    quotes,
    setQuotes,
    payments,
    setPayments,
    accounts,
    setAccounts,
    accountTransactions,
    setAccountTransactions,
    groupTrips,
    setGroupTrips,
    selectedGroupTripId,
    setSelectedGroupTripId,
    selectedCountry,
    setSelectedCountry,
    expenseBreakdown,
    setExpenseBreakdown,
    serviceCharge,
    setServiceCharge,
    sellingPrice,
    setSellingPrice,
    travellerName,
    setTravellerName,
    travellerEmail,
    setTravellerEmail,
    travellerPhone,
    setTravellerPhone,
    travelDate,
    setTravelDate,
    travellers,
    setTravellers,
    tripTitle,
    setTripTitle,
    activeLeadId,
    setActiveLeadId,
    activeQuoteId,
    setActiveQuoteId,
    itinerary,
    setItinerary,
    isLoading,
    loadError,
    notice,
    setNotice,
    isDark,
    setIsDark,
    loadDesk,
    syncRouteModule,
  };

  return <DeskStoreContext.Provider value={value}>{children}</DeskStoreContext.Provider>;
}

type DeskWorkspaceProps = {
  activeSection?: Section | undefined;
  onSelectSection?: ((section: Section) => void) | undefined;
};

function DeskWorkspaceView({ activeSection, onSelectSection }: DeskWorkspaceProps) {
  const store = useContext(DeskStoreContext);
  if (!store) {
    throw new Error("DeskWorkspaceView must be rendered within DeskStoreProvider");
  }

  const {
    bookings,
    setBookings,
    packages,
    setPackages,
    vendors,
    setVendors,
    customers,
    setCustomers,
    leads,
    setLeads,
    quotes,
    setQuotes,
    payments,
    setPayments,
    accounts,
    setAccounts,
    accountTransactions,
    setAccountTransactions,
    groupTrips,
    setGroupTrips,
    selectedGroupTripId,
    setSelectedGroupTripId,
    selectedCountry,
    setSelectedCountry,
    expenseBreakdown,
    setExpenseBreakdown,
    serviceCharge,
    setServiceCharge,
    sellingPrice,
    setSellingPrice,
    travellerName,
    setTravellerName,
    travellerEmail,
    setTravellerEmail,
    travellerPhone,
    setTravellerPhone,
    travelDate,
    setTravelDate,
    travellers,
    setTravellers,
    tripTitle,
    setTripTitle,
    activeLeadId,
    setActiveLeadId,
    activeQuoteId,
    setActiveQuoteId,
    itinerary,
    setItinerary,
    isLoading,
    loadError,
    notice,
    setNotice,
    isDark,
    setIsDark,
    loadDesk,
    syncRouteModule,
  } = store;

  const [internalSection, setInternalSection] = useState<Section>("Overview");
  const section = activeSection ?? internalSection;
  const activeModuleMeta = getModuleBySection(section);
  const [query, setQuery] = useState("");
  const [bookingFilter, setBookingFilter] = useState("All bookings");
  const [leadFilter, setLeadFilter] = useState("All leads");
  const [quoteFilter, setQuoteFilter] = useState("All quotes");
  const [paymentBookingId, setPaymentBookingId] = useState<string | null>(null);
  const [editingPayment, setEditingPayment] = useState<Payment | null>(null);
  const [expandedBookingIds, setExpandedBookingIds] = useState<Record<string, boolean>>({});
  const [expandedLeadIds, setExpandedLeadIds] = useState<Record<string, boolean>>({});
  const [expandedQuoteIds, setExpandedQuoteIds] = useState<Record<string, boolean>>({});
  const [expandedCustomerIds, setExpandedCustomerIds] = useState<Record<string, boolean>>({});
  const [customerSegment, setCustomerSegment] = useState<
    "all" | "with_docs" | "missing_docs" | "repeat"
  >("all");
  const [packageStatusFilter, setPackageStatusFilter] = useState<"all" | "Published" | "Draft">(
    "all",
  );
  const [packageViewMode, setPackageViewMode] = useState<"list" | "cards">("cards");
  const [expandedPackageIds, setExpandedPackageIds] = useState<Record<string, boolean>>({});
  const [paymentForm, setPaymentForm] = useState(emptyPaymentForm);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [sidebarDeskOpen, setSidebarDeskOpen] = useState(true);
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
  const [newQuotePackageId, setNewQuotePackageId] = useState("");
  const [quoteTargetLeadId, setQuoteTargetLeadId] = useState<string | null>(null);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [editingTransaction, setEditingTransaction] = useState<AccountTransaction | null>(null);
  const [editingGroupTrip, setEditingGroupTrip] = useState<GroupTrip | null>(null);
  const [groupTripForm, setGroupTripForm] = useState<GroupTripFormState>(() =>
    createEmptyGroupTripForm(),
  );
  const [joiningGroupTripId, setJoiningGroupTripId] = useState<string | null>(null);
  const [editingGroupMember, setEditingGroupMember] = useState<GroupTripMember | null>(null);
  const [groupMemberForm, setGroupMemberForm] = useState<GroupMemberFormState>(() => ({
    customerId: "",
    leadId: "",
    name: "",
    phone: "",
    email: "",
    city: "",
    gender: "",
    age: "",
    seats: "1",
    roomPreference: "Twin Sharing",
    pricePerSeat: "",
    totalAmount: "",
    status: "Joined",
    collectNow: false,
    paymentAmount: "",
    paymentMethod: "UPI",
    accountId: "",
    syncBooking: true,
    notes: "",
  }));
  const [groupMemberPaymentTarget, setGroupMemberPaymentTarget] = useState<{
    tripId: string;
    memberId: string;
  } | null>(null);
  const [groupMemberPaymentForm, setGroupMemberPaymentForm] = useState({
    amount: "",
    note: "",
  });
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
    | {
        mode: "new";
        selectInBook?: boolean;
        prefill?: {
          name?: string | undefined;
          phone?: string | undefined;
          email?: string | undefined;
          city?: string | undefined;
          leadId?: string | undefined;
        };
      }
    | { mode: "customer"; customerId: string; selectInBook?: boolean }
    | { mode: "booking"; bookingId: string }
    | null
  >(null);
  const [journeyStepOverride, setJourneyStepOverride] = useState<JourneyStep | null>(null);
  const [journeyReturnAnchor, setJourneyReturnAnchor] = useState<{
    anchor: JourneyAnchor;
    step: JourneyStep;
  } | null>(null);
  const [previewDoc, setPreviewDoc] = useState<{
    doc: TravellerDocument;
    memberName: string;
  } | null>(null);
  const [selectedVendorId, setSelectedVendorId] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    void syncRouteModule(activeModuleMeta.slug, controller.signal);
    return () => controller.abort();
  }, [activeModuleMeta.slug, syncRouteModule]);

  useEffect(() => {
    const defaultAccountId = accounts[0]?.id ?? "";
    if (!defaultAccountId) return;
    setBookForm((current) =>
      current.accountId ? current : { ...current, accountId: defaultAccountId },
    );
  }, [accounts]);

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
      const matchEntry = map.get(country.toLowerCase()) ?? map.get(city.toLowerCase());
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

  const resetModalFields = () => {
    setDeleteTarget(null);
    setEditingPackage(null);
    setEditingVendor(null);
    setEditingLead(null);
    setFollowUpLeadId(null);
    setEditingBooking(null);
    setEditingQuote(null);
    setNewQuotePackageId("");
    setQuoteTargetLeadId(null);
    setEditingAccount(null);
    setEditingTransaction(null);
    setEditingGroupTrip(null);
    setJoiningGroupTripId(null);
    setEditingGroupMember(null);
    setGroupMemberPaymentTarget(null);
    setGroupMemberPaymentForm({ amount: "", note: "" });
    setEditingPayment(null);
    setPaymentBookingId(null);
    setPaymentForm(emptyPaymentForm);
  };

  const closeAllFormPages = () => {
    setModal(null);
    setViewTarget(null);
    setVaultTarget(null);
    setJourneyStepOverride(null);
    setJourneyReturnAnchor(null);
    resetModalFields();
  };

  const closeModal = () => {
    if (journeyReturnAnchor && modal !== "confirmDelete" && modal !== "view") {
      const targetReturn = journeyReturnAnchor;
      resetModalFields();
      setVaultTarget(null);
      setJourneyReturnAnchor(null);
      setViewTarget({ kind: targetReturn.anchor.kind, id: targetReturn.anchor.id });
      setModal("view");
      setJourneyStepOverride(targetReturn.step);
      return;
    }
    setModal(null);
    setViewTarget(null);
    setJourneyStepOverride(null);
    setJourneyReturnAnchor(null);
    resetModalFields();
  };

  const closeVaultPage = () => {
    if (vaultTarget && vaultTarget.mode !== "booking" && vaultTarget.selectInBook) {
      setVaultTarget(null);
      return;
    }
    if (journeyReturnAnchor) {
      const targetReturn = journeyReturnAnchor;
      setVaultTarget(null);
      setJourneyReturnAnchor(null);
      setViewTarget({ kind: targetReturn.anchor.kind, id: targetReturn.anchor.id });
      setModal("view");
      setJourneyStepOverride(targetReturn.step);
      return;
    }
    setVaultTarget(null);
    setJourneyStepOverride(null);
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
          closeVaultPage();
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
  }, [journeyReturnAnchor, modal, previewDoc, vaultTarget]);

  const notify = (message: string) => setNotice(message);

  const chooseSection = (nextSection: Section) => {
    setQuery("");
    setSidebarOpen(false);
    closeAllFormPages();
    if (onSelectSection) {
      onSelectSection(nextSection);
    } else {
      setInternalSection(nextSection);
    }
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
    const pkg = packages.find((item) => item.id === bookForm.packageId) ?? packages[0];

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
      sellPrice: keepPackageAndDate && pkg ? String(pkg.price * nextPax) : current.sellPrice,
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
    setJourneyStepOverride(null);
    setModal("book");
  };

  const handleVaultSave = (payload: TravellerVaultSavePayload) => {
    const shouldSelectInBook =
      vaultTarget !== null && vaultTarget.mode !== "booking" && Boolean(vaultTarget.selectInBook);

    setCustomers((current) => {
      const exists = current.some((item) => item.id === payload.customer.id);
      if (exists) {
        return current.map((item) => (item.id === payload.customer.id ? payload.customer : item));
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

    if (payload.customer.leadId) {
      setLeads((current) =>
        current.map((lead) =>
          lead.id === payload.customer.leadId ? { ...lead, customerId: payload.customer.id } : lead,
        ),
      );
    }

    if (shouldSelectInBook) {
      selectBookCustomer(payload.customer);
    }

    closeVaultPage();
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
    const multiplier = packagePriceMultiplier(travelPackage.pricingBasis, pax);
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
      typeof destinationOrCountry === "string" ? destinationOrCountry : destinationOrCountry.city;

    setSelectedCountry(country);
    const normalized = country.trim().toLowerCase();
    const partner = vendors.find(
      (vendor) =>
        vendor.country.toLowerCase() === normalized || vendor.city.toLowerCase() === normalized,
    );
    setSelectedVendorId(partner?.id ?? "");

    const matchedPkg = packages.find((pkg) => pkg.country.toLowerCase() === normalized);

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
      inclusions: parsedInclusions.length > 0 ? parsedInclusions : editingPackage ? [] : [],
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

  const openNewLead = (prefill?: Partial<LeadFormState>) => {
    setEditingLead(null);
    setLeadForm({ ...createEmptyLeadForm(), ...prefill });
    setJourneyStepOverride(null);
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
    setJourneyStepOverride(null);
    setModal("lead");
  };

  const openFollowUpModal = (lead: Lead) => {
    setFollowUpLeadId(lead.id);
    setJourneyStepOverride(null);
    setModal("leadFollowUp");
  };

  const openBookLead = (lead: Lead) => {
    const matchedPackage =
      (lead.packageId ? packages.find((item) => item.id === lead.packageId) : undefined) ??
      packages.find((item) => item.country.toLowerCase() === lead.destination.toLowerCase());
    openBookTrip({
      leadId: lead.id,
      ...(lead.customerId ? { customerId: lead.customerId } : {}),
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
  };

  const applyFollowUpToState = (submission: FollowUpSubmission) => {
    setLeads((current) =>
      current.map((item) => {
        if (item.id !== submission.leadId) return item;
        const nextFollowUpLabel = submission.nextFollowUpDate
          ? tripDateLabel(submission.nextFollowUpDate)
          : "—";
        const nextHistory = [...(item.followUps ?? []), submission.entry];
        const { followUpTime: _prevTime, ...rest } = item;
        return {
          ...rest,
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
  };

  const saveLeadFollowUp = (submission: FollowUpSubmission) => {
    const existingLead = leads.find((item) => item.id === submission.leadId);
    if (existingLead) {
      const currentCol = getPipelineColumn(existingLead.status);
      const targetCol = getPipelineColumn(submission.nextStatus);
      if (targetCol === "Won" && (currentCol === "New" || currentCol === "Lost")) {
        notify(
          currentCol === "Lost"
            ? "Cannot move a Lost lead directly to Won. Move to In progress first to create a quotation."
            : "Move lead to In progress and create a quotation before moving to Won.",
        );
        return;
      }
      if (targetCol === "Lost") {
        const nextFollowUps = [...(existingLead.followUps ?? []), submission.entry];
        reverseLeadToLost(existingLead.id, { ...existingLead, followUps: nextFollowUps });
        closeModal();
        return;
      }
      if (targetCol === "Won" && currentCol === "In progress") {
        const nextFollowUps = [...(existingLead.followUps ?? []), submission.entry];
        convertLeadToWonBooking(existingLead.id, { ...existingLead, followUps: nextFollowUps });
        closeModal();
        return;
      }
    }
    applyFollowUpToState(submission);
    closeModal();
    notify(
      submission.nextFollowUpDate
        ? `Follow-up logged · next on ${tripDateLabel(submission.nextFollowUpDate)}`
        : "Follow-up logged",
    );
  };

  const confirmAndBookFromFollowUp = (submission: FollowUpSubmission) => {
    applyFollowUpToState(submission);
    const targetLead = leads.find((item) => item.id === submission.leadId);
    setFollowUpLeadId(null);
    if (targetLead) {
      openBookLead({
        ...targetLead,
        status: submission.nextStatus,
        followUp: "—",
        followUps: [...(targetLead.followUps ?? []), submission.entry],
      });
      notify("Follow-up logged · complete booking details");
    } else {
      setModal(null);
    }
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
    const existingLead = bookForm.leadId
      ? leads.find((item) => item.id === bookForm.leadId)
      : undefined;
    const leadId =
      existingLead?.id ??
      nextScopedId(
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

    const lead: Lead = existingLead
      ? (() => {
          const { followUpTime: _prevTime, ...restLead } = existingLead;
          return {
            ...restLead,
            name,
            email: bookForm.email.trim() || existingLead.email,
            phone: bookForm.phone.trim() || existingLead.phone,
            destination: destinationCountry,
            budget: amount,
            travellers: travellersCount,
            status: "Won" as LeadStatus,
            followUp: "—",
            quoteId,
            bookingId,
            ...(bookForm.customerId ? { customerId: bookForm.customerId } : {}),
          };
        })()
      : {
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

    setLeads((current) =>
      existingLead
        ? current.map((item) => (item.id === existingLead.id ? linkedLead : item))
        : [linkedLead, ...current],
    );
    setQuotes((current) => [quote, ...current]);

    if (advance > 0) {
      const targetAccountId = accounts.some((account) => account.id === bookForm.accountId)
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
      setBookings((current) => [{ ...linkedBooking, ...ledgerResult.bookingUpdate }, ...current]);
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
    setJourneyStepOverride(null);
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
    const currentCol = editingLead ? getPipelineColumn(editingLead.status) : "New";
    const targetCol = getPipelineColumn(nextStatus);

    if (editingLead && nextStatus !== editingLead.status) {
      if ((currentCol === "Lost" || currentCol === "New") && targetCol === "Won") {
        notify(
          currentCol === "Lost"
            ? "Cannot move a Lost lead directly to Won. Move to In progress first to create a quotation."
            : "Move lead to In progress and create a quotation before moving to Won.",
        );
        return;
      }
      if (currentCol === "Won" && (targetCol === "New" || targetCol === "In progress")) {
        notify("Move Won lead to Lost to reverse its quotation and booking first");
        return;
      }
    }

    const requiresQuoteForInProgress = Boolean(
      editingLead && (currentCol === "New" || currentCol === "Lost") && targetCol === "In progress",
    );
    const savedStatus = requiresQuoteForInProgress && editingLead ? editingLead.status : nextStatus;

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
      status: savedStatus,
      ...(savedStatus === "Lost" && leadForm.lostReason.trim()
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

    if (editingLead && targetCol === "Lost" && currentCol !== "Lost") {
      setLeads((current) => current.map((item) => (item.id === editingLead.id ? lead : item)));
      closeModal();
      reverseLeadToLost(editingLead.id, lead);
      return;
    }

    if (editingLead && targetCol === "Won" && currentCol === "In progress") {
      setLeads((current) => current.map((item) => (item.id === editingLead.id ? lead : item)));
      closeModal();
      convertLeadToWonBooking(editingLead.id, lead);
      return;
    }

    setLeads((current) =>
      editingLead
        ? current.map((item) => (item.id === editingLead.id ? lead : item))
        : [lead, ...current],
    );
    closeModal();
    if (requiresQuoteForInProgress) {
      openQuoteForLead(lead);
      notify(`Create a quotation to move ${lead.name} to In progress`);
      return;
    }
    notify(editingLead ? `Lead ${lead.id} updated` : "Lead captured");
  };

  const openView = (target: NonNullable<ViewTarget>) => {
    setJourneyStepOverride(null);
    setJourneyReturnAnchor(null);
    setViewTarget(target);
    setModal("view");
  };

  const openEditBooking = (booking: Booking) => {
    setJourneyStepOverride(null);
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
    const nextAmount = Math.max(
      editingBooking.paid,
      Math.max(0, Number(bookingEditForm.amount) || 0),
    );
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
              ...(bookingEditForm.isClosed ? { closedAt: item.closedAt ?? todayLabel() } : {}),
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
    closeModal();
    notify(`Booking ${updatedId} updated`);
  };

  const openNewQuoteModal = (preselectedPackage?: TravelPackage) => {
    setJourneyStepOverride(null);
    setQuoteTargetLeadId(null);
    setNewQuotePackageId(preselectedPackage?.id ?? "");
    setModal("quoteCreate");
  };

  const openQuoteForLead = (lead: Lead) => {
    setJourneyStepOverride(null);
    setNewQuotePackageId(lead.packageId ?? "");
    setQuoteTargetLeadId(lead.id);
    setModal("quoteCreate");
  };

  const openTripBuilderFromNewQuote = (prefill?: TripBuilderPrefill) => {
    resetTripBuilder();
    if (prefill?.leadId) {
      setActiveLeadId(prefill.leadId);
    }
    const linkedPkg = prefill?.packageId
      ? packages.find((item) => item.id === prefill.packageId)
      : undefined;
    if (linkedPkg) {
      chooseDestination(linkedPkg.country);
    } else if (prefill?.destination) {
      const matched = dbDestinations.find(
        (destination) =>
          destination.country.toLowerCase() === prefill.destination!.toLowerCase() ||
          destination.city.toLowerCase() === prefill.destination!.toLowerCase(),
      );
      chooseDestination(matched ?? prefill.destination);
    }
    if (prefill?.customerName) setTravellerName(prefill.customerName);
    if (prefill?.email) setTravellerEmail(prefill.email);
    if (prefill?.phone) setTravellerPhone(prefill.phone);
    if (prefill?.travellers) setTravellers(Math.max(1, prefill.travellers));
    if (prefill?.travelDate) setTravelDate(prefill.travelDate);
    if (prefill?.tripTitle) setTripTitle(prefill.tripTitle);
    if (prefill?.sellingPrice !== undefined) setSellingPrice(prefill.sellingPrice);
    closeModal();
    chooseSection("Custom Trip Builder");
  };

  const savePackageQuote = (payload: NewPackageQuotePayload) => {
    const targetLeadId = payload.leadId || quoteTargetLeadId || undefined;
    const existingLead = targetLeadId ? leads.find((item) => item.id === targetLeadId) : undefined;
    const canReuseLead = Boolean(
      existingLead && existingLead.status !== "Won" && !existingLead.quoteId,
    );
    const leadId =
      canReuseLead && existingLead
        ? existingLead.id
        : nextScopedId(
            "LD",
            leads.map((item) => item.id),
            3,
          );
    const quoteId = nextScopedId(
      "QT",
      quotes.map((item) => item.id),
      3,
    );

    if (!canReuseLead) {
      const newLead: Lead = {
        id: leadId,
        name: payload.customerName,
        email: payload.email,
        phone: payload.phone,
        destination: payload.destination,
        ...(payload.packageId ? { packageId: payload.packageId } : {}),
        budget: payload.sellingPrice,
        travellers: payload.travellers,
        source: "Walk-in",
        status: payload.status === "Sent" ? "Proposal sent" : "Qualified",
        notes: payload.notes || "Created from quote form.",
        createdAt: todayLabel(),
        followUp: "—",
        quoteId,
      };
      setLeads((current) => [newLead, ...current]);
    } else {
      setLeads((current) =>
        current.map((lead) => {
          if (lead.id !== leadId) return lead;
          const { lostReason: _clearedLostReason, ...leadRest } = lead;
          const nextStatus: LeadStatus =
            payload.status === "Sent"
              ? "Proposal sent"
              : lead.status === "New" || lead.status === "Lost" || lead.status === "Contacted"
                ? "Qualified"
                : lead.status;
          return {
            ...(lead.status === "Lost" ? leadRest : lead),
            quoteId,
            ...(payload.packageId ? { packageId: payload.packageId } : {}),
            ...(payload.sellingPrice > 0 ? { budget: payload.sellingPrice } : {}),
            status: nextStatus,
          };
        }),
      );
    }

    const newQuote: Quote = {
      id: quoteId,
      leadId,
      customerName: payload.customerName,
      email: payload.email,
      phone: payload.phone,
      destination: payload.destination,
      travellers: payload.travellers,
      travelDate: tripDateLabel(payload.travelDate),
      tripTitle: payload.tripTitle,
      sellingPrice: payload.sellingPrice,
      costTotal: payload.costTotal,
      status: payload.status,
      notes:
        payload.notes ||
        (payload.packageId
          ? `Quoted from package ${payload.packageId}.`
          : payload.status === "Sent"
            ? "Proposal sent to client."
            : "Draft quote created."),
      createdAt: todayLabel(),
    };

    setQuotes((current) => [newQuote, ...current]);
    closeModal();
    notify(payload.status === "Sent" ? `Quote ${quoteId} sent` : `Draft quote ${quoteId} created`);
  };

  const openEditQuote = (quote: Quote) => {
    setJourneyStepOverride(null);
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
    closeModal();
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
        vendor.country.trim().toLowerCase() === orig || vendor.city.trim().toLowerCase() === orig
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
        const result = deleteBookingsAndReverseLedgers({
          bookingIds: new Set([deleteTarget.id]),
          bookings,
          payments,
          accounts,
          accountTransactions,
          customers,
        });
        if (result.deletedBookings.length > 0) {
          setPayments(result.payments);
          setAccounts(result.accounts);
          setAccountTransactions(result.accountTransactions);
          setCustomers(result.customers);
          setBookings(result.bookings);
          setLeads((current) =>
            current.map((lead) => {
              if (lead.bookingId !== deleteTarget.id) return lead;
              const { bookingId: _removed, ...rest } = lead;
              return rest;
            }),
          );
          setQuotes((current) =>
            current.map((quote) => {
              if (quote.bookingId !== deleteTarget.id) return quote;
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
        setPackages((current) => current.filter((pkg) => pkg.country.trim().toLowerCase() !== key));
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
      case "groupTrip": {
        const remainingTrips = groupTrips.filter((item) => item.id !== deleteTarget.id);
        setGroupTrips(remainingTrips);
        if (selectedGroupTripId === deleteTarget.id) {
          setSelectedGroupTripId(remainingTrips[0]?.id ?? null);
        }
        notify(`Batch ${deleteTarget.label} deleted`);
        break;
      }
      case "groupTripMember": {
        const { tripId, memberId, label } = deleteTarget;
        setGroupTrips((current) =>
          current.map((trip) => {
            if (trip.id !== tripId) return trip;
            const nextTrip: GroupTrip = {
              ...trip,
              members: trip.members.filter((member) => member.id !== memberId),
            };
            return { ...nextTrip, status: deriveGroupTripStatus(nextTrip) };
          }),
        );
        notify(`Removed ${label} from batch`);
        break;
      }
    }

    setDeleteTarget(null);
    setModal(null);
  };

  const reverseLeadToLost = (leadId: string, leadOverrides?: Lead) => {
    const targetLead = leadOverrides ?? leads.find((item) => item.id === leadId);
    if (!targetLead) return;

    const linkedBookingIds = new Set<string>();
    if (targetLead.bookingId) linkedBookingIds.add(targetLead.bookingId);
    for (const booking of bookings) {
      if (
        booking.leadId === targetLead.id ||
        (targetLead.quoteId && booking.quoteId === targetLead.quoteId)
      ) {
        linkedBookingIds.add(booking.id);
      }
    }

    const linkedQuoteIds = new Set<string>();
    if (targetLead.quoteId) linkedQuoteIds.add(targetLead.quoteId);
    for (const quote of quotes) {
      if (
        quote.leadId === targetLead.id ||
        (quote.bookingId && linkedBookingIds.has(quote.bookingId))
      ) {
        linkedQuoteIds.add(quote.id);
      }
    }
    for (const booking of bookings) {
      if (linkedBookingIds.has(booking.id) && booking.quoteId) {
        linkedQuoteIds.add(booking.quoteId);
      }
    }

    if (linkedQuoteIds.size > 0) {
      setQuotes((current) => current.filter((quote) => !linkedQuoteIds.has(quote.id)));
      if (activeQuoteId && linkedQuoteIds.has(activeQuoteId)) {
        setActiveQuoteId(null);
      }
    }

    if (linkedBookingIds.size > 0) {
      const result = deleteBookingsAndReverseLedgers({
        bookingIds: linkedBookingIds,
        bookings,
        payments,
        accounts,
        accountTransactions,
        customers,
      });
      setPayments(result.payments);
      setAccounts(result.accounts);
      setAccountTransactions(result.accountTransactions);
      setCustomers(result.customers);
      setBookings(result.bookings);
    }

    setLeads((current) =>
      current.map((item) => {
        if (item.id !== targetLead.id) {
          if (item.bookingId && linkedBookingIds.has(item.bookingId)) {
            const { bookingId: _removedBid, ...restItem } = item;
            return restItem;
          }
          return item;
        }
        const {
          followUpTime: _prevTime,
          quoteId: _removedQuoteId,
          bookingId: _removedBookingId,
          ...rest
        } = targetLead;
        return {
          ...rest,
          status: "Lost" as LeadStatus,
          followUp: "—",
        };
      }),
    );

    if (activeLeadId === targetLead.id) {
      setActiveLeadId(null);
    }

    if (linkedQuoteIds.size > 0 && linkedBookingIds.size > 0) {
      notify("Lead marked as lost · quotation and booking deleted");
    } else if (linkedQuoteIds.size > 0) {
      notify("Lead marked as lost · quotation deleted");
    } else if (linkedBookingIds.size > 0) {
      notify("Lead marked as lost · booking deleted");
    } else {
      notify("Lead marked as lost");
    }
  };

  const convertLeadToWonBooking = (leadId: string, leadOverrides?: Lead) => {
    const targetLead = leadOverrides ?? leads.find((item) => item.id === leadId);
    if (!targetLead) return;

    const currentCol = getPipelineColumn(targetLead.status);
    if (currentCol !== "In progress") {
      notify(
        currentCol === "Lost"
          ? "Cannot move a Lost lead directly to Won. Move to In progress first to create a quotation."
          : "Move lead to In progress and create a quotation before moving to Won.",
      );
      return;
    }

    const linkedQuote =
      (targetLead.quoteId ? quotes.find((item) => item.id === targetLead.quoteId) : undefined) ??
      quotes.find((item) => item.leadId === targetLead.id && item.status !== "Declined");

    const existingBooking =
      (targetLead.bookingId
        ? bookings.find((item) => item.id === targetLead.bookingId)
        : undefined) ??
      (linkedQuote?.bookingId
        ? bookings.find((item) => item.id === linkedQuote.bookingId)
        : undefined) ??
      bookings.find((item) => item.leadId === targetLead.id);

    if (existingBooking) {
      if (linkedQuote) {
        setQuotes((current) =>
          current.map((item) =>
            item.id === linkedQuote.id
              ? { ...item, status: "Accepted", bookingId: existingBooking.id }
              : item,
          ),
        );
      }
      setLeads((current) =>
        current.map((item) => {
          if (item.id !== targetLead.id) return item;
          const { followUpTime: _prevTime, ...rest } = targetLead;
          return {
            ...rest,
            status: "Won" as LeadStatus,
            bookingId: existingBooking.id,
            ...(linkedQuote ? { quoteId: linkedQuote.id } : {}),
            followUp: "—",
          };
        }),
      );
      notify(`Lead ${targetLead.name} won · Booking ${existingBooking.id}`);
      return;
    }

    const bookingId = nextScopedId(
      "SH",
      bookings.map((item) => item.id),
      4,
    );
    const destinationSource = linkedQuote?.destination || targetLead.destination;
    const matchedVendor = vendors.find(
      (vendor) => vendor.country.toLowerCase() === destinationSource.toLowerCase(),
    );
    const resolvedDestination = destinationSource.includes(",")
      ? destinationSource
      : matchedVendor?.city || destinationSource;
    const travelDateLabel = linkedQuote?.travelDate || targetLead.travelDate || todayLabel();
    const travellersCount = Math.max(1, linkedQuote?.travellers || targetLead.travellers || 1);
    const amount = linkedQuote ? linkedQuote.sellingPrice : Math.max(0, targetLead.budget || 0);

    const draftBooking: Booking = {
      id: bookingId,
      customer: targetLead.name,
      initials: initials(targetLead.name),
      destination: resolvedDestination,
      travelDate: travelDateLabel,
      travellers: travellersCount,
      amount,
      paid: 0,
      status: deriveBookingStatus(amount, 0),
      leadId: targetLead.id,
      ...(linkedQuote ? { quoteId: linkedQuote.id } : {}),
    };

    const {
      customers: nextCustomers,
      customerId,
      members: savedMembers,
    } = upsertCustomerFromLead(customers, targetLead, draftBooking);

    const linkedBooking: Booking = {
      ...draftBooking,
      customerId,
      memberIds: savedMembers.slice(0, draftBooking.travellers).map((member) => member.id),
      requiredDocs: [...DEFAULT_REQUIRED_DOCS],
    };

    setCustomers(nextCustomers);
    setBookings((current) => [linkedBooking, ...current]);
    if (linkedQuote) {
      setQuotes((current) =>
        current.map((item) =>
          item.id === linkedQuote.id ? { ...item, status: "Accepted", bookingId } : item,
        ),
      );
    }
    setLeads((current) =>
      current.map((item) => {
        if (item.id !== targetLead.id) return item;
        const { followUpTime: _prevTime, ...rest } = targetLead;
        return {
          ...rest,
          status: "Won" as LeadStatus,
          bookingId,
          customerId,
          ...(linkedQuote ? { quoteId: linkedQuote.id } : {}),
          followUp: "—",
        };
      }),
    );
    notify(`Lead ${targetLead.name} won · Booking ${bookingId} created`);
  };

  const changeLeadStatus = (leadId: string, nextStatus: LeadStatus) => {
    const lead = leads.find((item) => item.id === leadId);
    if (!lead || lead.status === nextStatus) return;

    const currentCol = getPipelineColumn(lead.status);
    const targetCol = getPipelineColumn(nextStatus);

    if (targetCol === "Lost") {
      reverseLeadToLost(leadId);
      return;
    }

    if (targetCol === "Won") {
      if (currentCol === "Lost") {
        notify(
          "Cannot move a Lost lead directly to Won. Move to In progress first to create a quotation.",
        );
        return;
      }
      if (currentCol === "New") {
        notify("Move lead to In progress and create a quotation before moving to Won.");
        return;
      }
      convertLeadToWonBooking(leadId);
      return;
    }

    if (currentCol === "Won") {
      notify("Move Won lead to Lost to reverse its quotation and booking first");
      return;
    }

    if (targetCol === "In progress" && (currentCol === "New" || currentCol === "Lost")) {
      openQuoteForLead(lead);
      return;
    }

    setLeads((current) =>
      current.map((item) => (item.id === leadId ? { ...item, status: nextStatus } : item)),
    );
    notify(`Lead moved to ${nextStatus}`);
  };

  const advanceLead = (leadId: string) => {
    const lead = leads.find((item) => item.id === leadId);
    if (!lead) return;
    const next = nextLeadStatus(lead.status);
    if (next !== lead.status) {
      changeLeadStatus(leadId, next);
    }
  };

  const markLeadLost = (leadId: string) => {
    reverseLeadToLost(leadId);
  };

  const moveLeadColumn = (leadId: string, column: PipelineColumnKey) => {
    const lead = leads.find((item) => item.id === leadId);
    if (!lead) return;
    const currentCol = getPipelineColumn(lead.status);
    if (currentCol === column) return;

    if (column === "New") {
      changeLeadStatus(leadId, "New");
    } else if (column === "In progress") {
      changeLeadStatus(leadId, "Proposal sent");
    } else if (column === "Won") {
      changeLeadStatus(leadId, "Won");
    } else {
      reverseLeadToLost(leadId);
    }
  };

  const importLeadsBatch = (imported: Lead[], skipped: number) => {
    if (imported.length === 0) return;
    setLeads((current) => [...imported, ...current]);
    setModal(null);
    notify(
      skipped > 0
        ? `Imported ${imported.length} lead(s) (${skipped} skipped)`
        : `Imported ${imported.length} lead(s)`,
    );
  };

  const resetTripBuilder = () => {
    setActiveLeadId(null);
    setActiveQuoteId(null);
    setTravellerName("");
    setTravellerEmail("");
    setTravellerPhone("");
    setTravelDate(todayIsoDate());
    setTravellers(1);
    setTripTitle("");
    setSelectedCountry("");
    setSelectedVendorId("");
    setExpenseBreakdown(emptyExpenseBreakdown());
    setServiceCharge(0);
    setSellingPrice(undefined);
    setItinerary([]);
  };

  const openLeadInTripBuilder = (lead: Lead) => {
    const matched = dbDestinations.find(
      (destination) =>
        destination.country.toLowerCase() === lead.destination.toLowerCase() ||
        destination.city.toLowerCase() === lead.destination.toLowerCase(),
    );
    const linkedQuote = lead.quoteId ? quotes.find((item) => item.id === lead.quoteId) : null;
    chooseDestination(matched ?? lead.destination);
    setActiveLeadId(lead.status === "Won" || lead.status === "Lost" ? null : lead.id);
    setActiveQuoteId(linkedQuote && linkedQuote.status !== "Accepted" ? linkedQuote.id : null);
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
    const isoTravel = toIsoDateInput(quote.travelDate ?? "");
    if (isoTravel) setTravelDate(isoTravel);
    setSellingPrice(quote.sellingPrice);
    setTripTitle(quote.tripTitle);
    chooseSection("Custom Trip Builder");
    notify(`${quote.id} opened for costing`);
  };

  const prepareTripQuoteSubmission = (
    status: QuoteStatus,
    notes: string,
    attachQuoteIdToOrphanLead = false,
  ): { leadId: string; quotePayload: Quote } | null => {
    const destination = selectedCountry.trim() || activeDestination?.country || "";
    if (!destination) {
      notify("Enter a destination");
      return null;
    }
    const canReuseActiveLead = Boolean(
      activeLead &&
      activeLead.status !== "Won" &&
      (activeLead.status !== "Lost" || !activeLead.quoteId),
    );
    const canReuseActiveQuote = Boolean(activeQuote && activeQuote.status !== "Accepted");
    const name =
      travellerName.trim() || (canReuseActiveLead ? activeLead?.name : "") || "New traveller";
    const leadId =
      canReuseActiveLead && activeLeadId
        ? activeLeadId
        : nextScopedId(
            "LD",
            leads.map((item) => item.id),
            3,
          );
    const quoteId =
      canReuseActiveQuote && activeQuoteId
        ? activeQuoteId
        : nextScopedId(
            "QT",
            quotes.map((item) => item.id),
            3,
          );

    if (!canReuseActiveLead || !activeLeadId) {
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
        ...(attachQuoteIdToOrphanLead ? { quoteId } : {}),
      };
      setLeads((current) => [orphanLead, ...current]);
    }

    const quotePayload: Quote = {
      id: quoteId,
      leadId,
      customerName: name,
      email: travellerEmail.trim() || (canReuseActiveLead ? activeLead?.email : "") || "",
      phone: travellerPhone.trim() || (canReuseActiveLead ? activeLead?.phone : "") || "",
      destination,
      travellers,
      travelDate: tripDateLabel(travelDate),
      tripTitle: tripTitle || `Trip to ${destination}`,
      sellingPrice: totals.packageAmount,
      costTotal: totals.totalExpenses,
      status,
      notes,
      createdAt: canReuseActiveQuote ? (activeQuote?.createdAt ?? todayLabel()) : todayLabel(),
      ...(canReuseActiveQuote && activeQuote?.bookingId
        ? { bookingId: activeQuote.bookingId }
        : {}),
    };

    setQuotes((current) => {
      const exists = current.some((quote) => quote.id === quoteId);
      return exists
        ? current.map((quote) => (quote.id === quoteId ? quotePayload : quote))
        : [quotePayload, ...current];
    });

    return { leadId, quotePayload };
  };

  const saveQuoteFromTrip = (status: QuoteStatus = "Draft") => {
    const submission = prepareTripQuoteSubmission(
      status,
      status === "Sent" ? "Proposal sent to client." : "Draft quote saved from trip costing.",
    );
    if (!submission) return;
    const { leadId, quotePayload } = submission;
    setLeads((current) =>
      current.map((lead) => {
        if (lead.id !== leadId) return lead;
        const { lostReason: _clearedLostReason, ...leadRest } = lead;
        const nextStatus: LeadStatus =
          lead.status === "Won"
            ? lead.status
            : status === "Sent"
              ? "Proposal sent"
              : lead.status === "New" || lead.status === "Lost" || lead.status === "Contacted"
                ? "Qualified"
                : lead.status;
        return {
          ...(lead.status === "Lost" ? leadRest : lead),
          quoteId: quotePayload.id,
          ...(quotePayload.sellingPrice > 0 ? { budget: quotePayload.sellingPrice } : {}),
          status: nextStatus,
        };
      }),
    );
    setQuoteTargetLeadId(null);
    notify(status === "Sent" ? "Quote sent · lead marked Proposal sent" : "Draft quote saved");
    if (status === "Sent") {
      resetTripBuilder();
      chooseSection("Quotes");
    } else {
      setActiveLeadId(leadId);
      setActiveQuoteId(quotePayload.id);
    }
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
    } = upsertCustomerFromLead(customers, lead, booking);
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
    if (activeQuoteId === quote.id || activeLeadId === quote.leadId) {
      resetTripBuilder();
    }
    chooseSection("Bookings");
    notify(`${quote.id} accepted · booking ${bookingId} created`);
  };

  const declineQuote = (quoteId: string) => {
    setQuotes((current) =>
      current.map((quote) => (quote.id === quoteId ? { ...quote, status: "Declined" } : quote)),
    );
    notify("Quote declined");
  };

  const syncGroupMemberFromBooking = (bookingId: string, nextPaid: number) => {
    setGroupTrips((current) =>
      current.map((trip) => {
        const hasMember = trip.members.some((member) => member.bookingId === bookingId);
        if (!hasMember) return trip;
        return {
          ...trip,
          members: trip.members.map((member) => {
            if (member.bookingId !== bookingId) return member;
            const paidAmount = Math.min(member.totalAmount, Math.max(0, nextPaid));
            return {
              ...member,
              paidAmount,
              status: deriveGroupMemberStatus(member.totalAmount, paidAmount, member.status),
            };
          }),
        };
      }),
    );
  };

  const openNewGroupTrip = () => {
    setEditingGroupTrip(null);
    setGroupTripForm(createEmptyGroupTripForm(todayIsoDate()));
    setModal("groupTrip");
  };

  const openEditGroupTrip = (trip: GroupTrip) => {
    setEditingGroupTrip(trip);
    setGroupTripForm(groupTripToFormState(trip, toIsoDateInput));
    setModal("groupTrip");
  };

  const saveGroupTrip = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const title = groupTripForm.title.trim();
    const destination = groupTripForm.destination.trim();
    if (!title || !destination) {
      notify("Enter batch title and destination");
      return;
    }

    const totalSeats = Math.max(2, Number(groupTripForm.totalSeats) || 30);
    const minSeats =
      Number(groupTripForm.minSeats) > 0
        ? Math.min(totalSeats, Number(groupTripForm.minSeats))
        : undefined;
    const nights = Math.max(1, Number(groupTripForm.nights) || 4);
    const days = Math.max(1, Number(groupTripForm.days) || nights + 1);
    const pricePerPerson = Math.max(0, Number(groupTripForm.pricePerPerson) || 0);
    const tokenAmount =
      Number(groupTripForm.tokenAmount) > 0
        ? Math.max(0, Number(groupTripForm.tokenAmount))
        : undefined;
    const highlights = groupTripForm.highlights
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
    const linkedPkg = groupTripForm.packageId
      ? packages.find((pkg) => pkg.id === groupTripForm.packageId)
      : undefined;
    const imageKey = linkedPkg
      ? packageKeyFromImage(linkedPkg.image, linkedPkg.country)
      : packageKeyFromImage(packageImageFromKey(undefined, destination), destination);

    if (editingGroupTrip) {
      const updatedTrip: GroupTrip = {
        ...editingGroupTrip,
        title,
        destination,
        ...(groupTripForm.departureCity.trim()
          ? { departureCity: groupTripForm.departureCity.trim() }
          : {}),
        departureDate: groupTripForm.departureDate || editingGroupTrip.departureDate,
        ...(groupTripForm.returnDate.trim() ? { returnDate: groupTripForm.returnDate.trim() } : {}),
        nights,
        days,
        totalSeats,
        ...(minSeats !== undefined ? { minSeats } : {}),
        pricePerPerson,
        ...(tokenAmount !== undefined ? { tokenAmount } : {}),
        ...(groupTripForm.captainName.trim()
          ? { captainName: groupTripForm.captainName.trim() }
          : {}),
        ...(groupTripForm.captainPhone.trim()
          ? { captainPhone: groupTripForm.captainPhone.trim() }
          : {}),
        ...(groupTripForm.packageId ? { packageId: groupTripForm.packageId } : {}),
        status: groupTripForm.status,
        ...(groupTripForm.announcementText.trim()
          ? { announcementText: groupTripForm.announcementText.trim() }
          : {}),
        highlights,
        ...(groupTripForm.notes.trim() ? { notes: groupTripForm.notes.trim() } : {}),
        imageKey,
      };
      setGroupTrips((current) =>
        current.map((item) => (item.id === editingGroupTrip.id ? updatedTrip : item)),
      );
      setSelectedGroupTripId(editingGroupTrip.id);
      closeModal();
      notify(`Updated ${title}`);
      return;
    }

    const tripId = nextScopedId(
      "GT",
      groupTrips.map((item) => item.id),
      3,
    );

    const createdTrip: GroupTrip = {
      id: tripId,
      title,
      destination,
      ...(groupTripForm.departureCity.trim()
        ? { departureCity: groupTripForm.departureCity.trim() }
        : {}),
      departureDate: groupTripForm.departureDate || todayIsoDate(),
      ...(groupTripForm.returnDate.trim() ? { returnDate: groupTripForm.returnDate.trim() } : {}),
      nights,
      days,
      totalSeats,
      ...(minSeats !== undefined ? { minSeats } : {}),
      pricePerPerson,
      ...(tokenAmount !== undefined ? { tokenAmount } : {}),
      ...(groupTripForm.captainName.trim()
        ? { captainName: groupTripForm.captainName.trim() }
        : {}),
      ...(groupTripForm.captainPhone.trim()
        ? { captainPhone: groupTripForm.captainPhone.trim() }
        : {}),
      ...(groupTripForm.packageId ? { packageId: groupTripForm.packageId } : {}),
      status: groupTripForm.status,
      ...(groupTripForm.announcementText.trim()
        ? { announcementText: groupTripForm.announcementText.trim() }
        : {}),
      highlights,
      ...(groupTripForm.notes.trim() ? { notes: groupTripForm.notes.trim() } : {}),
      imageKey,
      createdAt: todayLabel(),
      members: [],
    };

    setGroupTrips((current) => [createdTrip, ...current]);
    setSelectedGroupTripId(tripId);
    closeModal();
    notify(`Announced ${title} (${totalSeats} seats)`);
  };

  const changeGroupTripStatus = (tripId: string, nextStatus: GroupTripStatus) => {
    setGroupTrips((current) =>
      current.map((trip) => (trip.id === tripId ? { ...trip, status: nextStatus } : trip)),
    );
    notify(`Batch status updated to ${nextStatus}`);
  };

  const openJoinGroupMember = (trip: GroupTrip) => {
    const stats = computeGroupTripStats(trip);
    setJoiningGroupTripId(trip.id);
    setEditingGroupMember(null);
    setGroupMemberForm(
      createEmptyGroupMemberForm(trip, stats.availableSeats, accounts[0]?.id ?? ""),
    );
    setModal("groupMember");
  };

  const openEditGroupMember = (trip: GroupTrip, member: GroupTripMember) => {
    setJoiningGroupTripId(trip.id);
    setEditingGroupMember(member);
    setGroupMemberForm(groupMemberToFormState(member, trip, accounts[0]?.id ?? ""));
    setModal("groupMember");
  };

  const saveGroupTripMember = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const targetTrip = groupTrips.find((item) => item.id === joiningGroupTripId);
    if (!targetTrip) return;

    const name = groupMemberForm.name.trim();
    const phone = groupMemberForm.phone.trim();
    if (!name || !phone) {
      notify("Enter member name and phone number");
      return;
    }

    const seats = Math.max(1, Number(groupMemberForm.seats) || 1);
    const totalAmount = Math.max(0, Number(groupMemberForm.totalAmount) || 0);
    const ageNum = Number(groupMemberForm.age);
    const age = Number.isFinite(ageNum) && ageNum > 0 ? Math.round(ageNum) : undefined;

    if (editingGroupMember) {
      const updatedMember: GroupTripMember = {
        ...editingGroupMember,
        name,
        phone,
        ...(groupMemberForm.email.trim() ? { email: groupMemberForm.email.trim() } : {}),
        ...(groupMemberForm.city.trim() ? { city: groupMemberForm.city.trim() } : {}),
        ...(groupMemberForm.gender ? { gender: groupMemberForm.gender } : {}),
        ...(age !== undefined ? { age } : {}),
        seats,
        roomPreference: groupMemberForm.roomPreference,
        totalAmount,
        status: groupMemberForm.status,
        ...(groupMemberForm.notes.trim() ? { notes: groupMemberForm.notes.trim() } : {}),
      };

      setGroupTrips((current) =>
        current.map((trip) => {
          if (trip.id !== targetTrip.id) return trip;
          const nextTrip: GroupTrip = {
            ...trip,
            members: trip.members.map((member) =>
              member.id === editingGroupMember.id ? updatedMember : member,
            ),
          };
          return { ...nextTrip, status: deriveGroupTripStatus(nextTrip) };
        }),
      );
      closeModal();
      notify(`Updated ${name}`);
      return;
    }

    const existingMemberIds = groupTrips.flatMap((trip) => trip.members.map((member) => member.id));
    const memberId = nextScopedId("GM", existingMemberIds, 4);
    const wantsPayment =
      groupMemberForm.collectNow &&
      groupMemberForm.status !== "Waitlist" &&
      groupMemberForm.status !== "Cancelled";
    const initialPaid = wantsPayment
      ? Math.min(totalAmount, Math.max(0, Number(groupMemberForm.paymentAmount) || 0))
      : 0;
    const memberStatus = deriveGroupMemberStatus(totalAmount, initialPaid, groupMemberForm.status);

    let linkedCustomerId = groupMemberForm.customerId || undefined;
    let linkedBookingId: string | undefined;
    const travelDateFormatted = tripDateLabel(targetTrip.departureDate);

    if (
      groupMemberForm.syncBooking &&
      memberStatus !== "Waitlist" &&
      memberStatus !== "Cancelled"
    ) {
      const matchedCustomer = findMatchingCustomer(customers, {
        ...(linkedCustomerId ? { customerId: linkedCustomerId } : {}),
        phone,
        email: groupMemberForm.email.trim(),
        name,
      });

      const bookingId = nextScopedId(
        "SH",
        bookings.map((item) => item.id),
        4,
      );
      linkedBookingId = bookingId;

      let nextCustomers = customers;
      let nextMemberIds: string[] = [];

      if (matchedCustomer) {
        linkedCustomerId = matchedCustomer.id;
        nextMemberIds = matchedCustomer.members?.map((item) => item.id) ?? [];
        nextCustomers = customers.map((customer) =>
          customer.id === matchedCustomer.id
            ? {
                ...customer,
                trips: customer.trips + 1,
                spent: customer.spent + totalAmount,
                nextTrip: `${targetTrip.destination} · ${travelDateFormatted.split(" ").slice(0, 2).join(" ")}`,
              }
            : customer,
        );
      } else {
        const newCustomerId = nextScopedId(
          "CU",
          customers.map((item) => item.id),
          3,
        );
        linkedCustomerId = newCustomerId;
        const primaryMembers = ensurePrimaryMember({
          name,
          phone,
          email: groupMemberForm.email.trim(),
          ...(groupMemberForm.gender ? { gender: groupMemberForm.gender } : {}),
        });
        nextMemberIds = primaryMembers.map((item) => item.id);
        const createdCustomer: Customer = {
          id: newCustomerId,
          name,
          initials: initials(name),
          email: groupMemberForm.email.trim(),
          phone,
          ...(groupMemberForm.city.trim() ? { city: groupMemberForm.city.trim() } : {}),
          nationality: "Indian",
          trips: 1,
          spent: totalAmount,
          nextTrip: `${targetTrip.destination} · ${travelDateFormatted.split(" ").slice(0, 2).join(" ")}`,
          ...(groupMemberForm.leadId ? { leadId: groupMemberForm.leadId } : {}),
          members: primaryMembers,
        };
        nextCustomers = [createdCustomer, ...customers];
      }

      const createdBooking: Booking = {
        id: bookingId,
        customer: name,
        initials: initials(name),
        destination: targetTrip.destination,
        travelDate: travelDateFormatted,
        travellers: seats,
        amount: totalAmount,
        paid: 0,
        status: "Awaiting payment",
        ...(groupMemberForm.leadId ? { leadId: groupMemberForm.leadId } : {}),
        ...(linkedCustomerId ? { customerId: linkedCustomerId } : {}),
        groupTripId: targetTrip.id,
        ...(nextMemberIds.length > 0 ? { memberIds: nextMemberIds } : {}),
      };

      if (initialPaid > 0) {
        const targetAccountId = groupMemberForm.accountId || accounts[0]?.id || "";
        const ledger = saveBookingPaymentLedger({
          booking: createdBooking,
          payments,
          accounts,
          accountTransactions,
          customers: nextCustomers,
          input: {
            amount: initialPaid,
            accountId: targetAccountId,
            method: groupMemberForm.paymentMethod,
            note: `${targetTrip.id} · ${targetTrip.title}`,
            paidAt: todayLabel(),
          },
        });
        const syncedBooking: Booking = {
          ...createdBooking,
          ...ledger.bookingUpdate,
        };
        setBookings((current) => [syncedBooking, ...current]);
        setPayments(ledger.payments);
        setAccounts(ledger.accounts);
        setAccountTransactions(ledger.accountTransactions);
        setCustomers(ledger.customers);
      } else {
        setBookings((current) => [createdBooking, ...current]);
        setCustomers(nextCustomers);
      }

      if (groupMemberForm.leadId) {
        setLeads((current) =>
          current.map((lead) =>
            lead.id === groupMemberForm.leadId
              ? {
                  ...lead,
                  status: "Won" as LeadStatus,
                  bookingId,
                  ...(linkedCustomerId ? { customerId: linkedCustomerId } : {}),
                  followUp: "—",
                }
              : lead,
          ),
        );
      }
    }

    const newMember: GroupTripMember = {
      id: memberId,
      name,
      phone,
      ...(groupMemberForm.email.trim() ? { email: groupMemberForm.email.trim() } : {}),
      ...(groupMemberForm.city.trim() ? { city: groupMemberForm.city.trim() } : {}),
      ...(groupMemberForm.gender ? { gender: groupMemberForm.gender } : {}),
      ...(age !== undefined ? { age } : {}),
      seats,
      roomPreference: groupMemberForm.roomPreference,
      totalAmount,
      paidAmount: initialPaid,
      status: memberStatus,
      joinedAt: todayLabel(),
      ...(groupMemberForm.notes.trim() ? { notes: groupMemberForm.notes.trim() } : {}),
      ...(linkedCustomerId ? { customerId: linkedCustomerId } : {}),
      ...(linkedBookingId ? { bookingId: linkedBookingId } : {}),
      ...(groupMemberForm.leadId ? { leadId: groupMemberForm.leadId } : {}),
    };

    setGroupTrips((current) =>
      current.map((trip) => {
        if (trip.id !== targetTrip.id) return trip;
        const nextTrip: GroupTrip = {
          ...trip,
          members: [newMember, ...trip.members],
        };
        return { ...nextTrip, status: deriveGroupTripStatus(nextTrip) };
      }),
    );

    closeModal();
    notify(
      linkedBookingId
        ? `${name} joined ${targetTrip.id} · booking ${linkedBookingId} created`
        : `${name} added to ${targetTrip.id}`,
    );
  };

  const changeGroupMemberStatus = (
    tripId: string,
    memberId: string,
    nextStatus: GroupMemberStatus,
  ) => {
    setGroupTrips((current) =>
      current.map((trip) => {
        if (trip.id !== tripId) return trip;
        const nextTrip: GroupTrip = {
          ...trip,
          members: trip.members.map((member) =>
            member.id === memberId ? { ...member, status: nextStatus } : member,
          ),
        };
        return { ...nextTrip, status: deriveGroupTripStatus(nextTrip) };
      }),
    );
    notify(`Member status updated to ${nextStatus}`);
  };

  const collectGroupMemberPayment = (trip: GroupTrip, member: GroupTripMember) => {
    const linkedBooking = member.bookingId
      ? bookings.find((booking) => booking.id === member.bookingId)
      : undefined;
    if (linkedBooking) {
      openPaymentModal(linkedBooking);
      return;
    }

    const due = Math.max(0, (member.totalAmount || 0) - (member.paidAmount || 0));
    setGroupMemberPaymentTarget({ tripId: trip.id, memberId: member.id });
    setGroupMemberPaymentForm({
      amount: due > 0 ? String(due) : "",
      note: `${trip.id} · ${trip.title}`,
    });
    setModal("groupMemberPayment");
  };

  const recordGroupMemberPayment = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!groupMemberPaymentTarget) return;
    const { tripId, memberId } = groupMemberPaymentTarget;
    const trip = groupTrips.find((item) => item.id === tripId);
    const member = trip?.members.find((item) => item.id === memberId);
    if (!trip || !member) return;

    const amount = Math.max(0, Number(groupMemberPaymentForm.amount) || 0);
    if (amount <= 0) {
      notify("Enter a payment amount");
      return;
    }

    const nextPaid = Math.min(member.totalAmount, (member.paidAmount || 0) + amount);
    const nextStatus = deriveGroupMemberStatus(member.totalAmount, nextPaid, member.status);

    setGroupTrips((current) =>
      current.map((item) => {
        if (item.id !== tripId) return item;
        return {
          ...item,
          members: item.members.map((entry) =>
            entry.id === memberId ? { ...entry, paidAmount: nextPaid, status: nextStatus } : entry,
          ),
        };
      }),
    );

    closeModal();
    notify(`Recorded ${formatCurrency(amount)} for ${member.name}`);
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

    const maxAllowed = maxEditablePaymentAmount(paymentBooking, payments, editingPayment?.id);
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
        booking.id === paymentBooking.id ? { ...booking, ...result.bookingUpdate } : booking,
      ),
    );
    syncGroupMemberFromBooking(paymentBooking.id, result.bookingUpdate.paid);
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
      current.map((item) => (item.id === booking.id ? { ...item, ...result.bookingUpdate } : item)),
    );
    syncGroupMemberFromBooking(booking.id, result.bookingUpdate.paid);
    setAccountTransactions(result.accountTransactions);
    setAccounts(result.accounts);
    setCustomers(result.customers);
    if (editingPayment?.id === payment.id) {
      closeModal();
    }
    const accountLabel = payment.accountId
      ? (accountNameById[payment.accountId] ?? "account")
      : "booking";
    notify(
      `Payment ${payment.id} deleted · ${formatCurrency(payment.amount)} reversed from ${accountLabel}`,
    );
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
    const submission = prepareTripQuoteSubmission("Sent", "Converted from trip builder.", true);
    if (!submission) return;
    acceptQuote(submission.quotePayload);
    resetTripBuilder();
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
    const activeBookMemberCount = bookMembers.filter((member) => selectedSet.has(member.id)).length;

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

    const remainingAfterAdvance = Math.max(0, amount - advance);
    const advancePct =
      amount > 0 ? Math.max(0, Math.min(100, Math.round((advance / amount) * 100))) : 0;

    return (
      <div className="wizard-shell lead-adv-form">
        <div className="lead-form-summary" aria-label="Booking inquiry preview">
          <div className="lead-form-summary-main">
            <span className="lead-summary-kicker">
              Step {bookStep} of 3 ·{" "}
              {bookStep === 1
                ? "Select Customer & Pax"
                : bookStep === 2
                  ? "Package & Pricing"
                  : "Review & Confirm"}
            </span>
            <strong className="lead-summary-title">
              {bookForm.name.trim() || "Choose Client"} ·{" "}
              {selectedBookPackage?.title ?? (bookForm.destination.trim() || "Destination TBD")}
            </strong>
            <span className="lead-summary-meta">
              {pax} traveller{pax === 1 ? "" : "s"} ·{" "}
              {bookForm.travelDate ? tripDateLabel(bookForm.travelDate) : "Date TBD"}
              {linkedCustomer ? ` · ${linkedCustomer.id}` : ""}
            </span>
          </div>
          <div className="lead-form-summary-badges">
            {bookForm.collectNow && advance > 0 && (
              <span className="quotes-margin-pct">Advance {formatCurrency(advance)}</span>
            )}
            <div className="lead-summary-budget">
              <span>Trip Total</span>
              <strong>{amount > 0 ? formatCurrency(amount) : "Price TBD"}</strong>
            </div>
          </div>
        </div>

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
            <section className="lead-form-section">
              <div className="lead-section-head">
                <div className="lead-section-title">
                  <span className="lead-step-badge" aria-hidden="true">
                    1
                  </span>
                  <div>
                    <h2 className="wizard-step-heading">Choose Customer</h2>
                    <p className="lead-section-sub">
                      Select a saved customer to reuse their details &amp; documents
                    </p>
                  </div>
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
                <div className="lead-subpanel">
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
                <div className="lead-grid-2">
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
                                  index === 0 && (member.phone === "" || member.phone === prevPhone)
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
                                  index === 0 && (member.email === "" || member.email === prevEmail)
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

              <div className="modal-footer lead-form-footer">
                <span className="lead-footer-hint">
                  <Sparkles size={13} />
                  <span>
                    {linkedCustomer
                      ? `${activeBookMemberCount} members selected · ${bookProgress.readyMembers}/${bookProgress.expectedTravellers} docs ready`
                      : "Tip: Use New Customer & Docs to store passport, Aadhar & family members"}
                  </span>
                </span>
                <div className="lead-footer-actions">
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
              </div>
            </section>
          )}

          {bookStep === 2 && (
            <div className="lead-adv-form">
              <div className="lead-form-layout">
                <section className="lead-form-section">
                  <div className="lead-section-head">
                    <div className="lead-section-title">
                      <span className="lead-step-badge" aria-hidden="true">
                        2
                      </span>
                      <div>
                        <h2 className="wizard-step-heading">Trip</h2>
                        <p className="lead-section-sub">Select a published package or go custom</p>
                      </div>
                    </div>
                    <span className="lead-pax-pill">
                      {pax} {pax === 1 ? "traveller" : "travellers"}
                    </span>
                  </div>
                  {publishedPackages.length > 0 ? (
                    <div className="wizard-package-grid quote-package-grid">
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
                      No published packages in database yet. Enter destination and price on the
                      right.
                    </div>
                  )}
                </section>

                <section className="lead-form-section">
                  <div className="lead-section-head">
                    <div className="lead-section-title">
                      <span className="lead-step-badge" aria-hidden="true">
                        ₹
                      </span>
                      <div>
                        <span className="lead-section-eyebrow">Route, Date &amp; Price</span>
                        <p className="lead-section-sub">Confirm schedule and total trip quote</p>
                      </div>
                    </div>
                  </div>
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
                  {amount > 0 && (
                    <div className="quote-margin-card">
                      <div className="quote-margin-row">
                        <span>Per traveller avg</span>
                        <strong>{formatCurrency(Math.round(amount / pax))}</strong>
                      </div>
                      <div className="quote-margin-row is-total">
                        <span>Total ({pax} pax)</span>
                        <strong>{formatCurrency(amount)}</strong>
                      </div>
                    </div>
                  )}
                </section>
              </div>

              <div className="modal-footer lead-form-footer">
                <span className="lead-footer-hint">
                  <Sparkles size={13} />
                  <span>Price updates automatically when switching packages or pax.</span>
                </span>
                <div className="lead-footer-actions">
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
              </div>
            </div>
          )}

          {bookStep === 3 && (
            <div className="lead-adv-form">
              <div className="lead-form-layout">
                <section className="lead-form-section">
                  <div className="lead-section-head">
                    <div className="lead-section-title">
                      <span className="lead-step-badge" aria-hidden="true">
                        3
                      </span>
                      <div>
                        <h2 className="wizard-step-heading">Confirm</h2>
                        <p className="lead-section-sub">Creates linked Lead + Quote + Booking</p>
                      </div>
                    </div>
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
                </section>

                <section className="lead-form-section">
                  <div className="lead-section-head">
                    <div className="lead-section-title">
                      <span className="lead-step-badge" aria-hidden="true">
                        ₹
                      </span>
                      <div>
                        <span className="lead-section-eyebrow">Advance Payment</span>
                        <p className="lead-section-sub">Optional initial receipt to ledger</p>
                      </div>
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
                    <div className="lead-grid-2">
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
                              setBookForm((current) => ({
                                ...current,
                                advance: event.target.value,
                              }))
                            }
                          />
                        </div>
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
                      <label className="field-label book-span-2">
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
                    </div>
                  )}
                  <div className="quote-margin-card">
                    <div className="quote-margin-row">
                      <span>Collecting now</span>
                      <strong>{formatCurrency(advance)}</strong>
                    </div>
                    <div className="quote-margin-row is-total">
                      <span>Balance due</span>
                      <strong>{formatCurrency(remainingAfterAdvance)}</strong>
                    </div>
                    <div className="bookings-pay-track" aria-hidden="true">
                      <span
                        data-settled={remainingAfterAdvance === 0}
                        style={{ width: `${advancePct}%` }}
                      />
                    </div>
                  </div>
                </section>
              </div>

              <div className="modal-footer lead-form-footer">
                <span className="lead-footer-hint">
                  <Sparkles size={13} />
                  <span>Links customer vault, quote, booking &amp; receipt automatically.</span>
                </span>
                <div className="lead-footer-actions">
                  <Button variant="outline" onClick={() => setBookStep(2)}>
                    Back
                  </Button>
                  <Button className="button-hero" onClick={completeEasyBooking}>
                    <Check /> Confirm Booking
                  </Button>
                </div>
              </div>
            </div>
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
      groupTrips={groupTrips}
      customers={customers}
      pipeline={pipeline}
      grossSales={grossSales}
      collectedPayments={collectedPayments}
      pendingCustomerPayments={pendingCustomerPayments}
      leadPipelineValue={leadPipelineValue}
      totalCashOnHand={totalCashOnHand}
      pendingVendorSummary={pendingVendorSummary}
      onOpenBookTrip={() => openBookTrip()}
      onOpenNewLead={() => openNewLead()}
      onOpenNewQuote={() => openNewQuoteModal()}
      onOpenNewGroupTrip={openNewGroupTrip}
      onOpenLeadFollowUp={openFollowUpModal}
      onBookLead={openBookLead}
      onViewRecord={(target) => openView(target)}
      onNavigateLeadsStage={(filter, followUpFilter) => {
        setLeadFilter(filter);
        setLeadFollowUpFilter(followUpFilter ?? "All");
        chooseSection("Leads");
      }}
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
            <Button
              className="button-hero"
              onClick={() => {
                resetTripBuilder();
                chooseSection("Custom Trip Builder");
              }}
            >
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
          <strong className="metric-value">{String(dbDestinations.length).padStart(2, "0")}</strong>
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
                      resetTripBuilder();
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
                    {destination.packageCount} {destination.packageCount === 1 ? "pkg" : "pkgs"}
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
                        {destination.price > 0 ? formatCurrency(destination.price) : "Custom"}
                      </strong>
                    </span>
                    <div className="row-actions">
                      <RowCrudIcons
                        label={`destination ${destination.city}`}
                        onView={() =>
                          openView({ kind: "destination", country: destination.country })
                        }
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
                          resetTripBuilder();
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

  const togglePackageStatus = (travelPackage: TravelPackage) => {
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
  };

  const renderPackages = () => {
    const publishedCount = packages.filter((item) => item.status === "Published").length;
    const draftCount = packages.length - publishedCount;
    const totalPkgBookings = packages.reduce((sum, item) => sum + (item.bookings || 0), 0);
    const avgRate =
      packages.length > 0
        ? Math.round(packages.reduce((sum, item) => sum + item.price, 0) / packages.length)
        : 0;
    const costedPackages = packages.filter((item) => packageUnitCost(item) > 0);
    const avgMarginPct =
      costedPackages.length > 0
        ? Math.round(
            costedPackages.reduce(
              (sum, item) =>
                sum + ((item.price - packageUnitCost(item)) / Math.max(1, item.price)) * 100,
              0,
            ) / costedPackages.length,
          )
        : 0;

    const statusFilteredPackages = filteredPackages.filter((item) =>
      packageStatusFilter === "all" ? true : item.status === packageStatusFilter,
    );

    const statusTabs: ReadonlyArray<{
      key: "all" | "Published" | "Draft";
      label: string;
      count: number;
    }> = [
      { key: "all", label: "All", count: packages.length },
      { key: "Published", label: "Published", count: publishedCount },
      { key: "Draft", label: "Drafts", count: draftCount },
    ];

    return (
      <div className="quotes-workspace packages-workspace">
        <section
          className="leads-hero leads-hero-compact packages-hero"
          aria-label="Packages command header"
        >
          <div className="leads-hero-art" aria-hidden="true">
            <svg viewBox="0 0 600 140" preserveAspectRatio="xMidYMid slice">
              <circle cx="535" cy="30" r="46" fill="#fdba74" fillOpacity="0.2" />
              <path
                d="M390 120 Q460 45 555 34"
                stroke="#ea580c"
                strokeOpacity="0.18"
                strokeWidth="2"
                strokeDasharray="5 5"
                fill="none"
              />
            </svg>
          </div>

          <div className="leads-hero-inner">
            <div className="leads-hero-copy">
              <div className="leads-hero-title-row">
                <h1>Packages</h1>
                <span className="leads-hero-count-pill">
                  {packages.length} · {publishedCount} published
                </span>
              </div>
            </div>

            <div className="leads-hero-right">
              <div className="leads-top-actions">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="dash-hero-btn-soft"
                  onClick={() => openNewQuoteModal()}
                >
                  <FileText size={14} />
                  <span>New Quote</span>
                </Button>
                <Button
                  type="button"
                  size="sm"
                  className="button-hero leads-hero-add"
                  onClick={openNewPackage}
                >
                  <Plus size={14} />
                  <span>Create Package</span>
                </Button>
              </div>
            </div>
          </div>
        </section>

        <div className="leads-insights-panel">
          <section className="dash-kpi-grid" aria-label="Packages summary">
            <button
              type="button"
              className="dash-kpi-card"
              onClick={() => setPackageStatusFilter("all")}
            >
              <div className="dash-kpi-top">
                <span className="dash-kpi-icon-circle blue">
                  <Package size={18} />
                </span>
                <div className="dash-kpi-head-copy">
                  <span className="dash-kpi-label">Total Programs</span>
                  <strong className="dash-kpi-value">
                    {String(packages.length).padStart(2, "0")}
                  </strong>
                </div>
              </div>
              <div className="dash-kpi-foot">
                <span className="dash-pill blue">{avgMarginPct}% avg margin</span>
                <span className="dash-kpi-hint">Turnkey catalogue</span>
              </div>
            </button>

            <button
              type="button"
              className="dash-kpi-card"
              onClick={() =>
                setPackageStatusFilter((current) => (current === "Published" ? "all" : "Published"))
              }
            >
              <div className="dash-kpi-top">
                <span className="dash-kpi-icon-circle green">
                  <BadgeCheck size={18} />
                </span>
                <div className="dash-kpi-head-copy">
                  <span className="dash-kpi-label">Published</span>
                  <strong className="dash-kpi-value">
                    {String(publishedCount).padStart(2, "0")}
                  </strong>
                </div>
              </div>
              <div className="dash-kpi-foot">
                <span className="dash-pill positive">{totalPkgBookings} trips booked</span>
                <span className="dash-kpi-hint">Ready to quote</span>
              </div>
            </button>

            <button
              type="button"
              className="dash-kpi-card"
              onClick={() =>
                setPackageStatusFilter((current) => (current === "Draft" ? "all" : "Draft"))
              }
            >
              <div className="dash-kpi-top">
                <span className="dash-kpi-icon-circle amber">
                  <FileText size={18} />
                </span>
                <div className="dash-kpi-head-copy">
                  <span className="dash-kpi-label">Drafts</span>
                  <strong className="dash-kpi-value">{String(draftCount).padStart(2, "0")}</strong>
                </div>
              </div>
              <div className="dash-kpi-foot">
                <span className="dash-pill warning">In preparation</span>
                <span className="dash-kpi-hint">Filter pending</span>
              </div>
            </button>

            <button
              type="button"
              className="dash-kpi-card"
              onClick={() => setPackageStatusFilter("all")}
            >
              <div className="dash-kpi-top">
                <span className="dash-kpi-icon-circle purple">
                  <CircleDollarSign size={18} />
                </span>
                <div className="dash-kpi-head-copy">
                  <span className="dash-kpi-label">Catalogue Avg</span>
                  <strong className="dash-kpi-value">{formatCurrency(avgRate)}</strong>
                </div>
              </div>
              <div className="dash-kpi-foot">
                <span className="dash-pill purple">{packages.length} itineraries</span>
                <span className="dash-kpi-hint">Mean base rate</span>
              </div>
            </button>
          </section>
        </div>

        <div className="leads-toolbar leads-toolbar-unified packages-toolbar">
          <div className="leads-stage-tabs" role="tablist" aria-label="Package status filters">
            {statusTabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={packageStatusFilter === tab.key}
                className="leads-stage-pill"
                data-active={packageStatusFilter === tab.key}
                onClick={() => setPackageStatusFilter(tab.key)}
              >
                <span>{tab.label}</span>
                <b>{tab.count}</b>
              </button>
            ))}
          </div>

          <div className="leads-toolbar-right">
            <label className="leads-search-input">
              <Search size={15} />
              <input
                aria-label="Search packages"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Find program or package code..."
              />
              {query && (
                <button
                  type="button"
                  className="search-clear"
                  aria-label="Clear package search"
                  onClick={() => setQuery("")}
                >
                  <X size={13} />
                </button>
              )}
            </label>
            <span className="quotes-count-pill">
              {statusFilteredPackages.length} signature itineraries available
            </span>
            <div className="leads-view-switch" role="group" aria-label="Packages layout mode">
              <button
                type="button"
                className="leads-view-btn"
                aria-label="Cards view"
                data-active={packageViewMode === "cards"}
                onClick={() => setPackageViewMode("cards")}
                title="Photo grid view"
              >
                <LayoutGrid size={15} />
              </button>
              <button
                type="button"
                className="leads-view-btn"
                aria-label="List view"
                data-active={packageViewMode === "list"}
                onClick={() => setPackageViewMode("list")}
                title="Structured list view"
              >
                <List size={15} />
              </button>
            </div>
          </div>
        </div>

        {statusFilteredPackages.length === 0 ? (
          <div className="empty-state">No packages match that query.</div>
        ) : packageViewMode === "list" ? (
          <div className="package-list">
            <div className="package-list-heading">
              <span>Program</span>
              <span>Destination &amp; Stay</span>
              <span>Base Rate &amp; Margin</span>
              <span>Status</span>
              <span>Actions</span>
            </div>
            {statusFilteredPackages.map((travelPackage) => {
              const isExpanded = Boolean(expandedPackageIds[travelPackage.id]);
              const toggleExpand = () =>
                setExpandedPackageIds((current) => ({
                  ...current,
                  [travelPackage.id]: !current[travelPackage.id],
                }));
              const unitCost = packageUnitCost(travelPackage);
              const profit = unitCost > 0 ? travelPackage.price - unitCost : 0;
              const marginPct =
                unitCost > 0 && travelPackage.price > 0
                  ? ((profit / travelPackage.price) * 100).toFixed(1)
                  : null;

              return (
                <div className="customer-row-group" key={travelPackage.id}>
                  <div className={`package-list-row${isExpanded ? " is-expanded-parent" : ""}`}>
                    <div className="quotes-id-cluster">
                      <RowExpandButton
                        expanded={isExpanded}
                        label={`package ${travelPackage.title}`}
                        onToggle={toggleExpand}
                      />
                      <span className="package-row-thumb" aria-hidden="true">
                        <img src={travelPackage.image} alt="" />
                      </span>
                      <div className="quotes-client-stack">
                        <div className="customer-name-line">
                          <span className="table-primary-text" title={travelPackage.title}>
                            {travelPackage.title}
                          </span>
                          <span className="quotes-code-pill">{travelPackage.id}</span>
                        </div>
                        <span className="quotes-trip-sub">
                          {[
                            travelPackage.category || "Program",
                            travelPackage.departureCity ? `Ex ${travelPackage.departureCity}` : "",
                            `${travelPackage.bookings} booked`,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </span>
                      </div>
                    </div>

                    <div className="quotes-client-stack">
                      <span className="quotes-dest-cell" title={travelPackage.country}>
                        <MapPin size={13} />
                        <span>
                          {travelPackage.country} · {travelPackage.days}D/{travelPackage.nights}N
                        </span>
                      </span>
                      <span className="quotes-trip-sub">
                        {[travelPackage.hotelCategory, travelPackage.mealPlan]
                          .filter(Boolean)
                          .join(" · ") || "Flexible stay"}
                      </span>
                    </div>

                    <div className="quotes-client-stack">
                      <div className="quotes-margin-cell">
                        <strong className="quotes-selling-val">
                          {formatCurrency(travelPackage.price)}
                        </strong>
                        {marginPct && (
                          <span className="quotes-margin-pct" data-positive={profit >= 0}>
                            {marginPct}%
                          </span>
                        )}
                      </div>
                      <span className="quotes-trip-sub">
                        {travelPackage.pricingBasis ?? "Per Person"}
                        {unitCost > 0 ? ` · Cost ${formatCurrency(unitCost)}` : ""}
                      </span>
                    </div>

                    <div>
                      <StatusPill status={travelPackage.status} />
                    </div>

                    <div className="package-list-actions">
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
                        size="icon"
                        className="icon-action-btn"
                        aria-label={`Create quote from ${travelPackage.title}`}
                        title={`Create quote from ${travelPackage.title}`}
                        onClick={() => openNewQuoteModal(travelPackage)}
                      >
                        <ArrowUpRight size={14} />
                      </Button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="customer-expand-panel">
                      <div className="table-expand-top quotes-expand-panel">
                        <div className="quotes-expand-cards">
                          <div className="quotes-expand-card">
                            <span className="expand-label">Included Highlights</span>
                            <div className="package-expand-pills">
                              {travelPackage.inclusions.length > 0 ? (
                                travelPackage.inclusions.map((inclusion) => (
                                  <span className="inclusion-pill" key={inclusion}>
                                    <Check size={11} /> {inclusion}
                                  </span>
                                ))
                              ) : (
                                <span className="muted-copy">No inclusions listed</span>
                              )}
                            </div>
                          </div>
                          <div className="quotes-expand-card">
                            <span className="expand-label">Cost &amp; Profit Breakdown</span>
                            <strong>
                              {unitCost > 0
                                ? `Rate ${formatCurrency(travelPackage.price)} · Cost ${formatCurrency(unitCost)} · Profit ${formatCurrency(profit)}`
                                : `Rate ${formatCurrency(travelPackage.price)} (${travelPackage.pricingBasis ?? "Per Person"})`}
                            </strong>
                            {travelPackage.exclusions && travelPackage.exclusions.length > 0 && (
                              <span className="person-subline">
                                Excludes: {travelPackage.exclusions.join(", ")}
                              </span>
                            )}
                          </div>
                          <div className="quotes-expand-card">
                            <span className="expand-label">Stay, Min Pax &amp; Notes</span>
                            <strong>
                              {[
                                travelPackage.hotelCategory,
                                travelPackage.mealPlan,
                                travelPackage.minPax ? `Min ${travelPackage.minPax} pax` : "",
                              ]
                                .filter(Boolean)
                                .join(" · ") || "Standard turnkey specs"}
                            </strong>
                            {travelPackage.notes && (
                              <span className="person-subline">{travelPackage.notes}</span>
                            )}
                          </div>
                        </div>
                        <div className="table-expand-actions">
                          <Button
                            className="row-action"
                            variant="ghost"
                            size="sm"
                            onClick={() => togglePackageStatus(travelPackage)}
                          >
                            {travelPackage.status === "Published" ? "Unpublish" : "Publish"}
                          </Button>
                          <Button
                            className="row-action"
                            variant="ghost"
                            size="sm"
                            onClick={() => openNewQuoteModal(travelPackage)}
                          >
                            <FileText size={13} /> Create Quote
                          </Button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="package-grid">
            {statusFilteredPackages.map((travelPackage) => {
              const unitCost = packageUnitCost(travelPackage);
              const profit = unitCost > 0 ? travelPackage.price - unitCost : 0;
              const marginPct =
                unitCost > 0 && travelPackage.price > 0
                  ? ((profit / travelPackage.price) * 100).toFixed(1)
                  : null;

              return (
                <article className="package-card" key={travelPackage.id}>
                  <div className="package-image">
                    <img src={travelPackage.image} alt={travelPackage.country} />
                    <span className="image-tag">
                      {travelPackage.id} · {travelPackage.days} days
                    </span>
                    <StatusPill status={travelPackage.status} />
                  </div>
                  <div className="package-card-copy">
                    <div className="package-card-top">
                      <div>
                        <span className="eyebrow">
                          {travelPackage.country} · {travelPackage.nights} nights
                          {travelPackage.category ? ` · ${travelPackage.category}` : ""}
                        </span>
                        <h3>{travelPackage.title}</h3>
                        {(travelPackage.hotelCategory || travelPackage.mealPlan) && (
                          <span className="package-card-sub">
                            {[travelPackage.hotelCategory, travelPackage.mealPlan]
                              .filter(Boolean)
                              .join(" · ")}
                          </span>
                        )}
                      </div>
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
                          {unitCost > 0
                            ? ` · Cost ${formatCurrency(unitCost)}`
                            : " · per itinerary"}
                        </span>
                        <div className="quotes-margin-cell">
                          <strong className="price-value">
                            {formatCurrency(travelPackage.price)}
                          </strong>
                          {marginPct && (
                            <span className="quotes-margin-pct" data-positive={profit >= 0}>
                              {marginPct}%
                            </span>
                          )}
                        </div>
                      </span>
                      <span className="muted-copy">
                        {travelPackage.bookings} confirmed bookings
                      </span>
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
                      <div className="package-card-cta-row">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openNewQuoteModal(travelPackage)}
                        >
                          <FileText size={13} /> Quote
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => togglePackageStatus(travelPackage)}
                        >
                          {travelPackage.status === "Published" ? "Unpublish" : "Publish"}{" "}
                          <ArrowUpRight />
                        </Button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  const renderTripBuilder = () => (
    <>
      <PageHeading
        title="Trip Builder"
        action={
          <div className="heading-actions">
            {(activeLead || activeQuote) && (
              <Button variant="ghost" onClick={resetTripBuilder}>
                <Plus /> New quote
              </Button>
            )}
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
              <h2>
                {tripTitle || (selectedCountry ? `Trip to ${selectedCountry}` : "Custom Trip")}
              </h2>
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

  const renderStrangersTrips = () => (
    <StrangersTripsModule
      groupTrips={groupTrips}
      selectedTripId={selectedGroupTripId}
      onSelectTrip={(tripId) => setSelectedGroupTripId(tripId)}
      onNewTrip={openNewGroupTrip}
      onEditTrip={openEditGroupTrip}
      onDeleteTrip={(trip) =>
        requestDelete({
          kind: "groupTrip",
          id: trip.id,
          label: trip.title,
          detail: `Delete ${trip.title} (${trip.members.length} joined entries)?`,
        })
      }
      onChangeTripStatus={changeGroupTripStatus}
      onJoinMember={openJoinGroupMember}
      onEditMember={openEditGroupMember}
      onDeleteMember={(trip, member) =>
        requestDelete({
          kind: "groupTripMember",
          tripId: trip.id,
          memberId: member.id,
          label: member.name,
          detail: `Remove ${member.name} (${member.seats} seat${member.seats > 1 ? "s" : ""}) from ${trip.title}?`,
        })
      }
      onChangeMemberStatus={changeGroupMemberStatus}
      onCollectMemberPayment={collectGroupMemberPayment}
      onNotify={notify}
      renderStatusPill={(status) => <StatusPill status={status} />}
    />
  );

  const renderLeads = () => (
    <LeadsModule
      leads={leads}
      query={query}
      onQueryChange={setQuery}
      leadFilter={leadFilter}
      onLeadFilterChange={setLeadFilter}
      leadFollowUpFilter={leadFollowUpFilter}
      onLeadFollowUpFilterChange={setLeadFollowUpFilter}
      statusOptions={[...leadStatusOrder, "Lost" as LeadStatus]}
      expandedLeadIds={expandedLeadIds}
      onToggleExpandLead={(leadId) =>
        setExpandedLeadIds((current) => ({ ...current, [leadId]: !current[leadId] }))
      }
      onOpenNewLead={() => openNewLead()}
      onOpenNewLeadForStage={(status) => openNewLead({ status })}
      onBulkUpdateLeads={(leadIds, patch) => {
        const idSet = new Set(leadIds);
        setLeads((current) =>
          current.map((item) => (idSet.has(item.id) ? { ...item, ...patch } : item)),
        );
        notify(`Updated ${leadIds.length} lead${leadIds.length === 1 ? "" : "s"}`);
      }}
      onOpenImportLeads={() => setModal("leadImport")}
      onViewLead={(lead) => openView({ kind: "lead", id: lead.id })}
      onEditLead={openEditLead}
      onDeleteLead={(lead) =>
        requestDelete({
          kind: "lead",
          id: lead.id,
          label: lead.name,
          detail: `Delete lead ${lead.id} (${lead.destination})?`,
        })
      }
      onOpenFollowUp={openFollowUpModal}
      onMoveLeadColumn={moveLeadColumn}
      onChangeLeadStatus={changeLeadStatus}
      onAdvanceLead={advanceLead}
      onMarkLeadLost={markLeadLost}
      onBookLead={openBookLead}
      onOpenTripBuilder={openLeadInTripBuilder}
      onRefreshReminders={() => {
        void loadDesk();
        notify("Follow-up reminders refreshed");
      }}
      onNotify={notify}
      renderStatusPill={(status) => <StatusPill status={status} />}
    />
  );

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
    const confirmedCount = bookings.filter((booking) => booking.status === "Confirmed").length;
    const dueBookingsCount = bookings.filter(
      (booking) => booking.status !== "Closed" && Math.max(booking.amount - booking.paid, 0) > 0,
    ).length;
    const collectionRate =
      grossSales > 0 ? Math.min(100, Math.round((totalPaidBookings / grossSales) * 100)) : 0;

    const bookingStageTabs: ReadonlyArray<{
      key: string;
      label: string;
      count: number;
    }> = [
      { key: "All bookings", label: "All", count: bookings.length },
      ...statusOrder.map((status) => ({
        key: status,
        label: status,
        count: bookings.filter((booking) => booking.status === status).length,
      })),
    ];

    return (
      <div className="quotes-workspace bookings-workspace">
        <section
          className="leads-hero leads-hero-compact bookings-hero"
          aria-label="Bookings command header"
        >
          <div className="leads-hero-art" aria-hidden="true">
            <svg viewBox="0 0 600 140" preserveAspectRatio="xMidYMid slice">
              <circle cx="535" cy="30" r="46" fill="#fdba74" fillOpacity="0.2" />
              <path
                d="M390 120 Q460 45 555 34"
                stroke="#ea580c"
                strokeOpacity="0.18"
                strokeWidth="2"
                strokeDasharray="5 5"
                fill="none"
              />
            </svg>
          </div>

          <div className="leads-hero-inner">
            <div className="leads-hero-copy">
              <div className="leads-hero-title-row">
                <h1>Bookings</h1>
                <span className="leads-hero-count-pill">
                  {bookings.length} · {formatCompactINR(grossSales)}
                </span>
              </div>
            </div>

            <div className="leads-hero-right">
              <div className="leads-top-actions">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="dash-hero-btn-soft"
                  onClick={exportBookings}
                >
                  <Download size={14} />
                  <span>CSV</span>
                </Button>
                <Button
                  type="button"
                  size="sm"
                  className="button-hero leads-hero-add"
                  onClick={() => openBookTrip()}
                >
                  <Plus size={14} />
                  <span>Add Booking</span>
                </Button>
              </div>
            </div>
          </div>
        </section>

        <div className="leads-insights-panel">
          <section className="dash-kpi-grid" aria-label="Bookings payment summary">
            <button
              type="button"
              className="dash-kpi-card"
              onClick={() => setBookingFilter("All bookings")}
            >
              <div className="dash-kpi-top">
                <span className="dash-kpi-icon-circle blue">
                  <CalendarDays size={18} />
                </span>
                <div className="dash-kpi-head-copy">
                  <span className="dash-kpi-label">Bookings</span>
                  <strong className="dash-kpi-value">
                    {String(bookings.length).padStart(2, "0")}
                  </strong>
                </div>
              </div>
              <div className="dash-kpi-foot">
                <span className="dash-pill blue">{confirmedCount} confirmed</span>
                <span className="dash-kpi-hint">Active reservations</span>
              </div>
            </button>

            <button
              type="button"
              className="dash-kpi-card"
              onClick={() => setBookingFilter("All bookings")}
            >
              <div className="dash-kpi-top">
                <span className="dash-kpi-icon-circle purple">
                  <CircleDollarSign size={18} />
                </span>
                <div className="dash-kpi-head-copy">
                  <span className="dash-kpi-label">Total Value</span>
                  <strong className="dash-kpi-value">{formatCurrency(grossSales)}</strong>
                </div>
              </div>
              <div className="dash-kpi-foot">
                <span className="dash-pill purple">{collectionRate}% collected</span>
                <span className="dash-kpi-hint">Gross portfolio</span>
              </div>
            </button>

            <button
              type="button"
              className="dash-kpi-card"
              onClick={() =>
                setBookingFilter((current) =>
                  current === "Confirmed" ? "All bookings" : "Confirmed",
                )
              }
            >
              <div className="dash-kpi-top">
                <span className="dash-kpi-icon-circle green">
                  <BadgeCheck size={18} />
                </span>
                <div className="dash-kpi-head-copy">
                  <span className="dash-kpi-label">Paid</span>
                  <strong className="dash-kpi-value">{formatCurrency(totalPaidBookings)}</strong>
                </div>
              </div>
              <div className="dash-kpi-foot">
                <span className="dash-pill positive">{payments.length} receipts</span>
                <span className="dash-kpi-hint">Filter confirmed</span>
              </div>
            </button>

            <button
              type="button"
              className="dash-kpi-card"
              onClick={() =>
                setBookingFilter((current) =>
                  current === "Partially paid" ? "All bookings" : "Partially paid",
                )
              }
            >
              <div className="dash-kpi-top">
                <span className="dash-kpi-icon-circle amber">
                  <HandCoins size={18} />
                </span>
                <div className="dash-kpi-head-copy">
                  <span className="dash-kpi-label">Balance</span>
                  <strong className="dash-kpi-value">{formatCurrency(totalBalanceBookings)}</strong>
                </div>
              </div>
              <div className="dash-kpi-foot">
                <span className="dash-pill warning">{dueBookingsCount} with balance</span>
                <span className="dash-kpi-hint">Pending collection</span>
              </div>
            </button>
          </section>
        </div>

        <div className="leads-toolbar leads-toolbar-unified bookings-toolbar">
          <div className="leads-stage-tabs" role="tablist" aria-label="Booking status filters">
            {bookingStageTabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={bookingFilter === tab.key}
                className="leads-stage-pill"
                data-active={bookingFilter === tab.key}
                onClick={() => setBookingFilter(tab.key)}
              >
                <span>{tab.label}</span>
                <b>{tab.count}</b>
              </button>
            ))}
          </div>

          <div className="leads-toolbar-right">
            <label className="leads-search-input">
              <Search size={15} />
              <input
                aria-label="Search bookings"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Reference, client, or route..."
              />
              {query && (
                <button
                  type="button"
                  className="search-clear"
                  aria-label="Clear booking search"
                  onClick={() => setQuery("")}
                >
                  <X size={13} />
                </button>
              )}
            </label>
            <span className="quotes-count-pill">
              {filteredBookings.length} of {bookings.length} reservations
            </span>
          </div>
        </div>

        <div className="data-surface table-scroll quotes-surface bookings-surface">
          <table className="data-table data-table-compact quotes-table bookings-table">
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
                const paidPct =
                  booking.amount > 0
                    ? Math.max(0, Math.min(100, Math.round((booking.paid / booking.amount) * 100)))
                    : 0;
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
                        <div className="quotes-id-cluster">
                          <RowExpandButton
                            expanded={isExpanded}
                            label={`booking ${booking.id}`}
                            onToggle={() => toggleBookingPayments(booking.id)}
                          />
                          <span className="quotes-code-pill">{booking.id}</span>
                          <span className="quotes-avatar" aria-hidden="true">
                            {initials(booking.customer)}
                          </span>
                          <div className="quotes-client-stack">
                            <span className="table-primary-text" title={booking.customer}>
                              {booking.customer}
                            </span>
                            {(booking.quoteId || booking.leadId) && (
                              <span className="quotes-trip-sub">
                                {[booking.quoteId, booking.leadId].filter(Boolean).join(" · ")}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="quotes-dest-cell" title={booking.destination}>
                          <MapPin size={13} />
                          <span>{booking.destination}</span>
                        </span>
                      </td>
                      <td>
                        <span className="table-nowrap bookings-date-cell">
                          {booking.travelDate}
                        </span>
                      </td>
                      <td>
                        <span className="table-nowrap-group">
                          <span className="quotes-pax-chip">{booking.travellers} pax</span>
                          <button
                            type="button"
                            className="doc-count-chip"
                            data-ready={docsProgress.isComplete}
                            onClick={() =>
                              setVaultTarget({ mode: "booking", bookingId: booking.id })
                            }
                            title="Manage members and documents for this booking"
                          >
                            {docsProgress.readyMembers}/{docsProgress.expectedTravellers} docs
                          </button>
                        </span>
                      </td>
                      <td>
                        <strong className="table-nowrap quotes-selling-val">
                          {formatCurrency(booking.amount)}
                        </strong>
                      </td>
                      <td>
                        <div className="bookings-settlement-cell">
                          <div className="bookings-settlement-row">
                            <span className="payment-cell">{formatCurrency(booking.paid)}</span>
                            <span
                              className={
                                remaining > 0 ? "bookings-due-text" : "bookings-settled-text"
                              }
                            >
                              {remaining > 0 ? `${formatCurrency(remaining)} due` : "Settled"}
                            </span>
                          </div>
                          <div className="bookings-pay-track" aria-hidden="true">
                            <span data-settled={remaining === 0} style={{ width: `${paidPct}%` }} />
                          </div>
                        </div>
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
                              className="row-action bookings-pay-btn"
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
                          <div className="table-expand-panel quotes-expand-panel">
                            <div className="table-expand-top">
                              <div className="quotes-expand-cards">
                                <div className="quotes-expand-card">
                                  <span className="expand-label">Linked Reference</span>
                                  <strong>
                                    {[booking.quoteId, booking.leadId]
                                      .filter(Boolean)
                                      .join(" · ") || "Direct booking"}
                                  </strong>
                                </div>
                                <div className="quotes-expand-card">
                                  <span className="expand-label">Traveller Docs</span>
                                  <strong>
                                    {docsProgress.isComplete
                                      ? `${docsProgress.readyMembers}/${docsProgress.expectedTravellers} ready`
                                      : `${docsProgress.readyMembers}/${docsProgress.expectedTravellers} uploaded`}
                                  </strong>
                                </div>
                                <div className="quotes-expand-card">
                                  <span className="expand-label">Settlement</span>
                                  <strong>
                                    Paid {formatCurrency(booking.paid)} · Balance{" "}
                                    {formatCurrency(remaining)}
                                  </strong>
                                  <div className="bookings-pay-track" aria-hidden="true">
                                    <span
                                      data-settled={remaining === 0}
                                      style={{ width: `${paidPct}%` }}
                                    />
                                  </div>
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
                                  <span className="muted-copy">
                                    Closed {booking.closedAt ?? ""}
                                  </span>
                                )}
                              </div>
                            </div>
                            {bookingPayments.length > 0 && (
                              <div className="booking-payments-list">
                                {bookingPayments.map((payment) => (
                                  <div className="booking-payment-item" key={payment.id}>
                                    <span className="quotes-code-pill">{payment.id}</span>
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
            <div className="empty-state quotes-empty-state">
              <CalendarDays size={20} />
              <span>No reservations match the specified filters.</span>
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderQuotes = () => {
    const draftCount = quotes.filter((quote) => quote.status === "Draft").length;
    const sentCount = quotes.filter((quote) => quote.status === "Sent").length;
    const acceptedCount = quotes.filter((quote) => quote.status === "Accepted").length;
    const declinedCount = quotes.filter((quote) => quote.status === "Declined").length;
    const activeQuoteValue = quotes
      .filter((quote) => quote.status !== "Declined")
      .reduce((sum, quote) => sum + quote.sellingPrice, 0);
    const avgMarginPct =
      activeQuoteValue > 0 ? Math.round((pipeline.quoteMargin / activeQuoteValue) * 100) : 0;
    const acceptanceRate =
      quotes.length > 0 ? Math.round((acceptedCount / quotes.length) * 100) : 0;

    const quoteStageTabs: ReadonlyArray<{
      key: string;
      label: string;
      count: number;
    }> = [
      { key: "All quotes", label: "All", count: quotes.length },
      { key: "Draft", label: "Draft", count: draftCount },
      { key: "Sent", label: "Sent", count: sentCount },
      { key: "Accepted", label: "Accepted", count: acceptedCount },
      { key: "Declined", label: "Declined", count: declinedCount },
    ];

    return (
      <div className="quotes-workspace">
        <section
          className="leads-hero leads-hero-compact quotes-hero"
          aria-label="Quotes command header"
        >
          <div className="leads-hero-art" aria-hidden="true">
            <svg viewBox="0 0 600 140" preserveAspectRatio="xMidYMid slice">
              <circle cx="535" cy="30" r="46" fill="#fdba74" fillOpacity="0.2" />
              <path
                d="M390 120 Q460 45 555 34"
                stroke="#ea580c"
                strokeOpacity="0.18"
                strokeWidth="2"
                strokeDasharray="5 5"
                fill="none"
              />
            </svg>
          </div>

          <div className="leads-hero-inner">
            <div className="leads-hero-copy">
              <div className="leads-hero-title-row">
                <h1>Quotes</h1>
                <span className="leads-hero-count-pill">
                  {quotes.length} · {formatCompactINR(activeQuoteValue)}
                </span>
              </div>
            </div>

            <div className="leads-hero-right">
              <div className="leads-top-actions">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="dash-hero-btn-soft"
                  onClick={() => openTripBuilderFromNewQuote()}
                >
                  <Compass size={14} />
                  <span>Trip Builder</span>
                </Button>
                <Button
                  type="button"
                  size="sm"
                  className="button-hero leads-hero-add"
                  onClick={() => openNewQuoteModal()}
                >
                  <Plus size={14} />
                  <span>New Quote</span>
                </Button>
              </div>
            </div>
          </div>
        </section>

        <div className="leads-insights-panel">
          <section className="dash-kpi-grid" aria-label="Quote pipeline glance">
            <button
              type="button"
              className="dash-kpi-card"
              onClick={() =>
                setQuoteFilter((current) => (current === "Draft" ? "All quotes" : "Draft"))
              }
            >
              <div className="dash-kpi-top">
                <span className="dash-kpi-icon-circle amber">
                  <FileText size={18} />
                </span>
                <div className="dash-kpi-head-copy">
                  <span className="dash-kpi-label">Draft Proposals</span>
                  <strong className="dash-kpi-value">{String(draftCount).padStart(2, "0")}</strong>
                </div>
              </div>
              <div className="dash-kpi-foot">
                <span className="dash-pill warning">Ready to send</span>
                <span className="dash-kpi-hint">Filter drafts</span>
              </div>
            </button>

            <button
              type="button"
              className="dash-kpi-card"
              onClick={() =>
                setQuoteFilter((current) => (current === "Sent" ? "All quotes" : "Sent"))
              }
            >
              <div className="dash-kpi-top">
                <span className="dash-kpi-icon-circle blue">
                  <Send size={18} />
                </span>
                <div className="dash-kpi-head-copy">
                  <span className="dash-kpi-label">Sent to Clients</span>
                  <strong className="dash-kpi-value">{String(sentCount).padStart(2, "0")}</strong>
                </div>
              </div>
              <div className="dash-kpi-foot">
                <span className="dash-pill blue">Awaiting approval</span>
                <span className="dash-kpi-hint">Follow up soon</span>
              </div>
            </button>

            <button
              type="button"
              className="dash-kpi-card"
              onClick={() =>
                setQuoteFilter((current) => (current === "Accepted" ? "All quotes" : "Accepted"))
              }
            >
              <div className="dash-kpi-top">
                <span className="dash-kpi-icon-circle green">
                  <BadgeCheck size={18} />
                </span>
                <div className="dash-kpi-head-copy">
                  <span className="dash-kpi-label">Accepted</span>
                  <strong className="dash-kpi-value">
                    {String(acceptedCount).padStart(2, "0")}
                  </strong>
                </div>
              </div>
              <div className="dash-kpi-foot">
                <span className="dash-pill positive">{acceptanceRate}% conversion</span>
                <span className="dash-kpi-hint">Converted to trip</span>
              </div>
            </button>

            <button
              type="button"
              className="dash-kpi-card"
              onClick={() => setQuoteFilter("All quotes")}
            >
              <div className="dash-kpi-top">
                <span className="dash-kpi-icon-circle purple">
                  <CircleDollarSign size={18} />
                </span>
                <div className="dash-kpi-head-copy">
                  <span className="dash-kpi-label">Pipeline Margin</span>
                  <strong className="dash-kpi-value">{formatCurrency(pipeline.quoteMargin)}</strong>
                </div>
              </div>
              <div className="dash-kpi-foot">
                <span className="dash-pill purple">{avgMarginPct}% avg margin</span>
                <span className="dash-kpi-hint">Across active quotes</span>
              </div>
            </button>
          </section>
        </div>

        <div className="leads-toolbar leads-toolbar-unified quotes-toolbar">
          <div className="leads-stage-tabs" role="tablist" aria-label="Quote status filters">
            {quoteStageTabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={quoteFilter === tab.key}
                className="leads-stage-pill"
                data-active={quoteFilter === tab.key}
                onClick={() => setQuoteFilter(tab.key)}
              >
                <span>{tab.label}</span>
                <b>{tab.count}</b>
              </button>
            ))}
          </div>

          <div className="leads-toolbar-right">
            <label className="leads-search-input">
              <Search size={15} />
              <input
                aria-label="Search quotes"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Quote id, client, or destination..."
              />
              {query && (
                <button
                  type="button"
                  className="search-clear"
                  aria-label="Clear quote search"
                  onClick={() => setQuery("")}
                >
                  <X size={13} />
                </button>
              )}
            </label>
            <span className="quotes-count-pill">
              {filteredQuotes.length} of {quotes.length} quotes
            </span>
          </div>
        </div>

        <div className="data-surface table-scroll quotes-surface">
          <table className="data-table data-table-compact quotes-table">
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
                const margin = quote.sellingPrice - quote.costTotal;
                const marginPct =
                  quote.sellingPrice > 0 ? Math.round((margin / quote.sellingPrice) * 100) : 0;
                const costSharePct =
                  quote.sellingPrice > 0
                    ? Math.max(
                        0,
                        Math.min(100, Math.round((quote.costTotal / quote.sellingPrice) * 100)),
                      )
                    : 0;
                const toggleQuote = () =>
                  setExpandedQuoteIds((current) => ({
                    ...current,
                    [quote.id]: !current[quote.id],
                  }));
                const markSent = () => {
                  setQuotes((current) =>
                    current.map((item) =>
                      item.id === quote.id ? { ...item, status: "Sent" } : item,
                    ),
                  );
                  setLeads((current) =>
                    current.map((lead) =>
                      lead.id === quote.leadId && lead.status !== "Won" && lead.status !== "Lost"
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
                        <div className="quotes-id-cluster">
                          <RowExpandButton
                            expanded={isExpanded}
                            label={`quote ${quote.id}`}
                            onToggle={toggleQuote}
                          />
                          <span className="quotes-code-pill">{quote.id}</span>
                          <span className="quotes-avatar" aria-hidden="true">
                            {initials(quote.customerName)}
                          </span>
                          <div className="quotes-client-stack">
                            <span className="table-primary-text" title={quote.customerName}>
                              {quote.customerName}
                            </span>
                            {quote.tripTitle && (
                              <span className="quotes-trip-sub" title={quote.tripTitle}>
                                {quote.tripTitle}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="quotes-dest-cell" title={quote.destination}>
                          <MapPin size={13} />
                          <span>{quote.destination}</span>
                        </span>
                      </td>
                      <td>
                        <div className="quotes-travel-cell">
                          <span>{quote.travelDate}</span>
                          <span className="quotes-pax-chip">{quote.travellers} pax</span>
                        </div>
                      </td>
                      <td>
                        <strong className="table-nowrap quotes-selling-val">
                          {formatCurrency(quote.sellingPrice)}
                        </strong>
                      </td>
                      <td>
                        <div className="quotes-margin-cell">
                          <strong className="table-nowrap table-positive">
                            {formatCurrency(margin)}
                          </strong>
                          <span className="quotes-margin-pct">{marginPct}%</span>
                        </div>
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
                              className="row-action quotes-stage-btn"
                              variant="outline"
                              size="sm"
                              onClick={markSent}
                            >
                              <Send size={13} /> Send
                            </Button>
                          )}
                          {quote.status === "Sent" && (
                            <Button
                              className="row-action quotes-accept-btn"
                              variant="outline"
                              size="sm"
                              onClick={() => acceptQuote(quote)}
                            >
                              <Check size={13} /> Accept
                            </Button>
                          )}
                          {quote.status === "Accepted" && quote.bookingId && (
                            <Button
                              className="row-action quotes-booked-btn"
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
                          <div className="table-expand-panel quotes-expand-panel">
                            <div className="table-expand-top">
                              <div className="quotes-expand-cards">
                                <div className="quotes-expand-card">
                                  <span className="expand-label">Trip &amp; Lead</span>
                                  <strong>
                                    {quote.tripTitle} · {quote.leadId}
                                  </strong>
                                </div>
                                <div className="quotes-expand-card">
                                  <span className="expand-label">Client Contact</span>
                                  <strong>
                                    {[quote.email, quote.phone].filter(Boolean).join(" · ") ||
                                      "No contact details"}
                                  </strong>
                                </div>
                                <div className="quotes-expand-card">
                                  <span className="expand-label">Cost Breakdown</span>
                                  <strong>
                                    Cost {formatCurrency(quote.costTotal)} · Sell{" "}
                                    {formatCurrency(quote.sellingPrice)}
                                  </strong>
                                  <div className="quotes-cost-track" aria-hidden="true">
                                    <span style={{ width: `${costSharePct}%` }} />
                                  </div>
                                </div>
                                {quote.notes && (
                                  <div className="quotes-expand-card">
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
            <div className="empty-state quotes-empty-state">
              <FileText size={20} />
              <span>No quotes match the current filters.</span>
            </div>
          )}
        </div>
      </div>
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
                      current.map((item) =>
                        item.id === vendor.id ? { ...item, pending: 0 } : item,
                      ),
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
    const customerStatsById = new Map(
      customers.map((customer) => [customer.id, countCustomerDocuments(customer)]),
    );
    const withDocsCount = customers.filter(
      (customer) => (customerStatsById.get(customer.id)?.docCount ?? 0) > 0,
    ).length;
    const missingDocsCount = customers.length - withDocsCount;
    const repeatClientsCount = customers.filter((customer) => customer.trips > 1).length;
    const totalDocsCount = customers.reduce(
      (sum, customer) => sum + (customerStatsById.get(customer.id)?.docCount ?? 0),
      0,
    );
    const totalMembersCount = customers.reduce(
      (sum, customer) => sum + (customerStatsById.get(customer.id)?.memberCount ?? 0),
      0,
    );
    const totalClientSpend = customers.reduce((sum, customer) => sum + (customer.spent || 0), 0);
    const totalClientTrips = customers.reduce((sum, customer) => sum + (customer.trips || 0), 0);

    const filteredCustomers = customers.filter((customer) => {
      const stats = customerStatsById.get(customer.id);
      if (customerSegment === "with_docs" && (stats?.docCount ?? 0) === 0) return false;
      if (customerSegment === "missing_docs" && (stats?.docCount ?? 0) > 0) return false;
      if (customerSegment === "repeat" && customer.trips <= 1) return false;
      if (!normalized) return true;
      return `${customer.name} ${customer.email} ${customer.phone} ${customer.city ?? ""}`
        .toLowerCase()
        .includes(normalized);
    });

    const segmentTabs: ReadonlyArray<{
      key: "all" | "with_docs" | "missing_docs" | "repeat";
      label: string;
      count: number;
    }> = [
      { key: "all", label: "All", count: customers.length },
      { key: "with_docs", label: "Docs Ready", count: withDocsCount },
      { key: "missing_docs", label: "Needs Docs", count: missingDocsCount },
      { key: "repeat", label: "Repeat", count: repeatClientsCount },
    ];

    return (
      <div className="quotes-workspace customers-workspace">
        <section
          className="leads-hero leads-hero-compact customers-hero"
          aria-label="Clients command header"
        >
          <div className="leads-hero-art" aria-hidden="true">
            <svg viewBox="0 0 600 140" preserveAspectRatio="xMidYMid slice">
              <circle cx="535" cy="30" r="46" fill="#fdba74" fillOpacity="0.2" />
              <path
                d="M390 120 Q460 45 555 34"
                stroke="#ea580c"
                strokeOpacity="0.18"
                strokeWidth="2"
                strokeDasharray="5 5"
                fill="none"
              />
            </svg>
          </div>

          <div className="leads-hero-inner">
            <div className="leads-hero-copy">
              <div className="leads-hero-title-row">
                <h1>Customers</h1>
                <span className="leads-hero-count-pill">
                  {customers.length} · {formatCompactINR(totalClientSpend)}
                </span>
              </div>
            </div>

            <div className="leads-hero-right">
              <div className="leads-top-actions">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="dash-hero-btn-soft"
                  onClick={() => chooseSection("Bookings")}
                >
                  <CalendarDays size={14} />
                  <span>View Reservations</span>
                </Button>
                <Button
                  type="button"
                  size="sm"
                  className="button-hero leads-hero-add"
                  onClick={() => setVaultTarget({ mode: "new" })}
                >
                  <Plus size={14} />
                  <span>Add Customer &amp; Docs</span>
                </Button>
              </div>
            </div>
          </div>
        </section>

        <div className="leads-insights-panel">
          <section className="dash-kpi-grid" aria-label="Clients vault summary">
            <button
              type="button"
              className="dash-kpi-card"
              onClick={() => setCustomerSegment("all")}
            >
              <div className="dash-kpi-top">
                <span className="dash-kpi-icon-circle blue">
                  <Users size={18} />
                </span>
                <div className="dash-kpi-head-copy">
                  <span className="dash-kpi-label">Total Clients</span>
                  <strong className="dash-kpi-value">
                    {String(customers.length).padStart(2, "0")}
                  </strong>
                </div>
              </div>
              <div className="dash-kpi-foot">
                <span className="dash-pill blue">{repeatClientsCount} repeat clients</span>
                <span className="dash-kpi-hint">Active profiles</span>
              </div>
            </button>

            <button
              type="button"
              className="dash-kpi-card"
              onClick={() =>
                setCustomerSegment((current) => (current === "with_docs" ? "all" : "with_docs"))
              }
            >
              <div className="dash-kpi-top">
                <span className="dash-kpi-icon-circle green">
                  <FileCheck2 size={18} />
                </span>
                <div className="dash-kpi-head-copy">
                  <span className="dash-kpi-label">Vault Docs</span>
                  <strong className="dash-kpi-value">{totalDocsCount}</strong>
                </div>
              </div>
              <div className="dash-kpi-foot">
                <span className="dash-pill positive">{totalMembersCount} members</span>
                <span className="dash-kpi-hint">Passports &amp; IDs stored</span>
              </div>
            </button>

            <button
              type="button"
              className="dash-kpi-card"
              onClick={() =>
                setCustomerSegment((current) =>
                  current === "missing_docs" ? "all" : "missing_docs",
                )
              }
            >
              <div className="dash-kpi-top">
                <span className="dash-kpi-icon-circle amber">
                  <FileText size={18} />
                </span>
                <div className="dash-kpi-head-copy">
                  <span className="dash-kpi-label">Needs Docs</span>
                  <strong className="dash-kpi-value">
                    {String(missingDocsCount).padStart(2, "0")}
                  </strong>
                </div>
              </div>
              <div className="dash-kpi-foot">
                <span className="dash-pill warning">Pending upload</span>
                <span className="dash-kpi-hint">Filter missing docs</span>
              </div>
            </button>

            <button
              type="button"
              className="dash-kpi-card"
              onClick={() => setCustomerSegment("all")}
            >
              <div className="dash-kpi-top">
                <span className="dash-kpi-icon-circle purple">
                  <CircleDollarSign size={18} />
                </span>
                <div className="dash-kpi-head-copy">
                  <span className="dash-kpi-label">Lifetime Spend</span>
                  <strong className="dash-kpi-value">{formatCurrency(totalClientSpend)}</strong>
                </div>
              </div>
              <div className="dash-kpi-foot">
                <span className="dash-pill purple">{totalClientTrips} trips booked</span>
                <span className="dash-kpi-hint">Cumulative LTV</span>
              </div>
            </button>
          </section>
        </div>

        <div className="leads-toolbar leads-toolbar-unified customers-toolbar">
          <div className="leads-stage-tabs" role="tablist" aria-label="Client vault filters">
            {segmentTabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={customerSegment === tab.key}
                className="leads-stage-pill"
                data-active={customerSegment === tab.key}
                onClick={() => setCustomerSegment(tab.key)}
              >
                <span>{tab.label}</span>
                <b>{tab.count}</b>
              </button>
            ))}
          </div>

          <div className="leads-toolbar-right">
            <label className="leads-search-input">
              <Search size={15} />
              <input
                aria-label="Search customers"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search client name, email, or phone..."
              />
              {query && (
                <button
                  type="button"
                  className="search-clear"
                  aria-label="Clear client search"
                  onClick={() => setQuery("")}
                >
                  <X size={13} />
                </button>
              )}
            </label>
            <span className="quotes-count-pill">
              {filteredCustomers.length} client accounts recorded
            </span>
          </div>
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
            const stats = customerStatsById.get(customer.id) ?? countCustomerDocuments(customer);
            const isExpanded = Boolean(expandedCustomerIds[customer.id]);
            const toggleCustomer = () =>
              setExpandedCustomerIds((current) => ({
                ...current,
                [customer.id]: !current[customer.id],
              }));
            return (
              <div className="customer-row-group" key={customer.id}>
                <div
                  className={`customer-row customer-row-vault${isExpanded ? " is-expanded-parent" : ""}`}
                >
                  <div className="quotes-id-cluster">
                    <RowExpandButton
                      expanded={isExpanded}
                      label={`customer ${customer.name}`}
                      onToggle={toggleCustomer}
                    />
                    <span className="quotes-avatar" aria-hidden="true">
                      {initials(customer.name)}
                    </span>
                    <div className="quotes-client-stack">
                      <div className="customer-name-line">
                        <span className="table-primary-text" title={customer.name}>
                          {customer.name}
                        </span>
                        <span className="quotes-code-pill">{customer.id}</span>
                      </div>
                      {customer.city && <span className="quotes-trip-sub">{customer.city}</span>}
                    </div>
                  </div>
                  <span>
                    <span className="customer-vault-chip" data-ready={stats.docCount > 0}>
                      {stats.memberCount > 0
                        ? `${stats.memberCount} ${stats.memberCount === 1 ? "member" : "members"} · ${stats.docCount} docs`
                        : "No docs yet"}
                    </span>
                  </span>
                  <span className="quotes-dest-cell" title={customer.nextTrip}>
                    <MapPin size={13} />
                    <span>{customer.nextTrip}</span>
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
                    <div className="table-expand-top quotes-expand-panel">
                      <div className="quotes-expand-cards">
                        <div className="quotes-expand-card">
                          <span className="expand-label">Contact</span>
                          <strong>
                            {[customer.email, customer.phone].filter(Boolean).join(" · ") ||
                              "No contact details"}
                          </strong>
                        </div>
                        <div className="quotes-expand-card">
                          <span className="expand-label">Location &amp; Nationality</span>
                          <strong>
                            {[customer.city, customer.nationality].filter(Boolean).join(" · ") ||
                              "Not specified"}
                          </strong>
                        </div>
                        <div className="quotes-expand-card">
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
            <div className="empty-state quotes-empty-state">
              <Users size={20} />
              <span>No client profiles match your search criteria.</span>
            </div>
          )}
        </div>
      </div>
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
                      {accountNameById[transaction.accountId] ?? "Account"} ·{" "}
                      {transaction.createdAt}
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
    const conversionRate = leads.length > 0 ? Math.round((wonLeads / leads.length) * 100) : 0;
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
      ? (packages.find((pkg) => pkg.country.toLowerCase() === popularDestination.name.toLowerCase())
          ?.image ?? packageImageFromKey(undefined, popularDestination.name))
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
                  <strong>{[booking.leadId, booking.quoteId].filter(Boolean).join(" · ")}</strong>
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
                <Button type="button" variant="outline" onClick={() => openPaymentModal(booking)}>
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
                  {[
                    lead.phone,
                    lead.whatsapp && lead.whatsapp !== lead.phone ? `WA: ${lead.whatsapp}` : "",
                    lead.email,
                  ]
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
                    openBookLead(lead);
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
          ...PACKAGE_EXPENSE_FIELDS.filter((field) => (pkg.expenses?.[field.key] ?? 0) > 0).map(
            (field) => ({
              key: field.key,
              label: field.label,
              amount: pkg.expenses?.[field.key] ?? 0,
            }),
          ),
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
        const displayNetCost = pkgSummary.netCost > 0 ? pkgSummary.netCost : (pkg.costTotal ?? 0);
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
                    {formatCurrency(displayNetCost)} · {formatCurrency(pkg.price - displayNetCost)}{" "}
                    margin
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
                  openNewQuoteModal(pkg);
                }}
              >
                <FileText size={14} /> Create Quote
              </Button>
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
                  resetTripBuilder();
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
        const accountTxns = allAccountTransactions.filter((txn) => txn.accountId === account.id);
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
      case "Strangers Trips":
        return renderStrangersTrips();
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
  const ActiveSectionIcon = activeNavItem.icon;
  const activeNavGroup = primaryNavigation.some((item) => item.label === section)
    ? "Desk"
    : "Tools";
  const breadcrumbGroup =
    section === "Overview"
      ? null
      : catalogNavigation.some((item) => item.label === section)
        ? "Catalog"
        : financeNavigation.some((item) => item.label === section)
          ? "Finance"
          : "Sales & Trips";

  const activeJourneyConfig = useMemo<{
    anchor: JourneyAnchor;
    defaultStep: JourneyStep;
  } | null>(() => {
    if (vaultTarget || modal !== "view" || !viewTarget) {
      return null;
    }

    if (viewTarget.kind === "lead") {
      return { anchor: { kind: "lead", id: viewTarget.id }, defaultStep: "lead" };
    }
    if (viewTarget.kind === "quote") {
      return { anchor: { kind: "quote", id: viewTarget.id }, defaultStep: "quote" };
    }
    if (viewTarget.kind === "customer") {
      return { anchor: { kind: "customer", id: viewTarget.id }, defaultStep: "client" };
    }
    if (viewTarget.kind === "booking") {
      return { anchor: { kind: "booking", id: viewTarget.id }, defaultStep: "booking" };
    }
    return null;
  }, [modal, vaultTarget, viewTarget]);

  const activeJourneyData = useMemo(() => {
    if (!activeJourneyConfig) return null;
    return resolveCustomerJourney(activeJourneyConfig.anchor, {
      leads,
      quotes,
      customers,
      bookings,
      payments,
    });
  }, [activeJourneyConfig, bookings, customers, leads, payments, quotes]);

  const effectiveJourneyStep = journeyStepOverride ?? activeJourneyConfig?.defaultStep ?? null;

  const isFormPageActive = vaultTarget !== null || (modal !== null && modal !== "confirmDelete");

  const activePageKey = vaultTarget
    ? `vault-${vaultTarget.mode}`
    : modal && modal !== "confirmDelete"
      ? `modal-${modal}`
      : `section-${section}`;

  const showJourneyPanel = Boolean(
    activeJourneyData &&
    effectiveJourneyStep &&
    activeJourneyConfig &&
    effectiveJourneyStep !== activeJourneyConfig.defaultStep,
  );

  const handleFormPageBack = () => {
    if (vaultTarget) {
      closeVaultPage();
      return;
    }
    closeModal();
  };

  const getFormPageMeta = (): { eyebrow: string; title: string } => {
    if (vaultTarget) {
      const targetBooking =
        vaultTarget.mode === "booking"
          ? (bookings.find((item) => item.id === vaultTarget.bookingId) ?? null)
          : null;
      const targetCustomer =
        vaultTarget.mode === "customer"
          ? (customers.find((item) => item.id === vaultTarget.customerId) ?? null)
          : null;
      if (targetBooking) {
        return {
          eyebrow: `Booking ${targetBooking.id} · ${targetBooking.destination}`,
          title: "Travellers & Documents",
        };
      }
      if (vaultTarget.mode === "new") {
        return {
          eyebrow: "New Customer Account",
          title: "Add Customer & Documents",
        };
      }
      return {
        eyebrow: `Client Vault · ${targetCustomer?.id ?? ""}`,
        title: `${targetCustomer?.name ?? "Customer"} · Profile & Docs`,
      };
    }

    switch (modal) {
      case "book":
        return { eyebrow: "3-Step Booking Wizard", title: "Book a Trip" };
      case "quote":
        return { eyebrow: "Quote", title: "Quote" };
      case "quoteCreate":
        return { eyebrow: "Quote", title: "New Quote" };
      case "quoteEdit":
        return {
          eyebrow: `Quote · ${editingQuote?.id ?? ""}`,
          title: `Edit Quote · ${editingQuote?.id ?? ""}`,
        };
      case "bookingEdit":
        return {
          eyebrow: `Booking · ${editingBooking?.id ?? ""}`,
          title: `Edit Booking · ${editingBooking?.id ?? ""}`,
        };
      case "destinationEdit":
        return {
          eyebrow: "Destination",
          title: `Edit Destination · ${destinationEditForm.originalCountry}`,
        };
      case "package":
        return {
          eyebrow: "Signature Catalogue",
          title: editingPackage ? "Edit Program Details" : "Create Turnkey Program",
        };
      case "lead":
        return {
          eyebrow: editingLead ? `Lead · ${editingLead.id}` : "Lead",
          title: editingLead ? `Edit Lead · ${editingLead.name}` : "New lead",
        };
      case "leadFollowUp":
        return {
          eyebrow: `Follow-up · ${followUpLeadId ?? ""}`,
          title: "Follow-up & Activity Log",
        };
      case "leadImport":
        return { eyebrow: "Leads Import / Export", title: "Import or Export Leads" };
      case "groupTrip":
        return {
          eyebrow: editingGroupTrip
            ? `Group Batch · ${editingGroupTrip.id}`
            : "Strangers Group Batch",
          title: editingGroupTrip
            ? `Edit Batch · ${editingGroupTrip.title}`
            : "Announce Strangers Trip",
        };
      case "groupMember":
        return {
          eyebrow: editingGroupMember
            ? `Member · ${editingGroupMember.id}`
            : `Join Batch · ${joiningGroupTripId ?? ""}`,
          title: editingGroupMember
            ? `Edit Member · ${editingGroupMember.name}`
            : "Join Strangers Trip",
        };
      case "groupMemberPayment":
        return { eyebrow: "Group Member Payment", title: "Record Member Payment" };
      case "payment":
        return {
          eyebrow: editingPayment ? `Edit ${editingPayment.id}` : "Pay",
          title: editingPayment
            ? `Edit Payment · ${paymentBooking?.id ?? ""}`
            : `Payment · ${paymentBooking?.id ?? ""}`,
        };
      case "bank":
        return {
          eyebrow: "Accounts",
          title: editingAccount
            ? `Edit ${editingAccount.type === "Cash" ? "cash" : "bank"} account`
            : "Add bank account",
        };
      case "transaction":
        return {
          eyebrow: "Transactions",
          title: editingTransaction ? "Edit transaction" : "Add transaction",
        };
      case "view":
        return {
          eyebrow: `View ${viewTarget?.kind ?? "Record"}`,
          title: "Record Details",
        };
      case "vendor":
      default:
        return {
          eyebrow: "Supplier Network",
          title: editingVendor
            ? `Edit Partner · ${editingVendor.company}`
            : "Add International DMC Partner",
        };
    }
  };

  const formPageMeta = getFormPageMeta();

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
        <aside className="app-sidebar" data-open={sidebarOpen} data-collapsed={sidebarCollapsed}>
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
              <span className="brand-copy">
                <span className="brand-caption">Travel Desk</span>
                <span className="brand-word">SHIV Travels</span>
              </span>
            </Button>
            <button
              type="button"
              className="sidebar-collapse-btn"
              onClick={() => setSidebarCollapsed((current) => !current)}
              aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {sidebarCollapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
            </button>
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
            <div className="sidebar-group sidebar-desk-group">
              <span className="sidebar-group-label">Workspace</span>
              <button
                type="button"
                className="sidebar-group-toggle"
                data-active={activeNavGroup === "Desk"}
                aria-expanded={sidebarDeskOpen}
                onClick={() => {
                  if (sidebarCollapsed) {
                    chooseSection("Overview");
                  } else {
                    setSidebarDeskOpen((current) => !current);
                  }
                }}
                title="Sales & Trips"
              >
                <LayoutGrid size={16} />
                <span className="sidebar-group-toggle-text">Sales &amp; Trips</span>
                <span className="sidebar-group-toggle-chevron" aria-hidden="true">
                  {sidebarDeskOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                </span>
              </button>

              {(sidebarDeskOpen || sidebarCollapsed) && (
                <div className="sidebar-tree-list" data-collapsed-popover={sidebarCollapsed}>
                  {primaryNavigation.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.label}
                        type="button"
                        className="sidebar-nav-btn sidebar-tree-btn"
                        data-active={section === item.label}
                        aria-current={section === item.label ? "page" : undefined}
                        onClick={() => chooseSection(item.label)}
                        title={item.shortLabel}
                      >
                        <Icon size={15} />
                        <span>{item.shortLabel}</span>
                        {item.label === "Leads" && leadFollowUpStats.dueNow > 0 && (
                          <span
                            className="sidebar-nav-badge"
                            data-overdue={leadFollowUpStats.overdue > 0}
                            aria-hidden="true"
                          >
                            {leadFollowUpStats.dueNow}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="sidebar-group">
              <span className="sidebar-group-label">Catalog</span>
              <div className="sidebar-nav-list">
                {catalogNavigation.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.label}
                      type="button"
                      className="sidebar-nav-btn"
                      data-active={section === item.label}
                      aria-current={section === item.label ? "page" : undefined}
                      onClick={() => chooseSection(item.label)}
                      title={item.shortLabel}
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
              <span className="sidebar-group-label">Finance</span>
              <div className="sidebar-nav-list">
                {financeNavigation.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.label}
                      type="button"
                      className="sidebar-nav-btn"
                      data-active={section === item.label}
                      aria-current={section === item.label ? "page" : undefined}
                      onClick={() => chooseSection(item.label)}
                      title={item.shortLabel}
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
              <strong className="sidebar-promo-title">New Reservation</strong>
              <p className="sidebar-promo-copy">Create a lead, quote &amp; booking in 3 steps.</p>
              <button
                type="button"
                className="sidebar-promo-cta"
                onClick={() => openBookTrip()}
                aria-label="Book a Trip"
              >
                <Plus size={15} /> <span>Book a Trip</span>
              </button>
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
                <button
                  type="button"
                  className="topbar-home-btn"
                  onClick={() => chooseSection("Overview")}
                  title="Go to Home overview"
                >
                  <Compass size={13} aria-hidden="true" />
                  <span>SHIV Travels</span>
                </button>
                {breadcrumbGroup && (
                  <>
                    <ChevronRight size={13} className="topbar-sep" aria-hidden="true" />
                    <span className="topbar-group-label">{breadcrumbGroup}</span>
                  </>
                )}
                <ChevronRight size={13} className="topbar-sep" aria-hidden="true" />
                {isFormPageActive ? (
                  <>
                    <button
                      type="button"
                      className="topbar-breadcrumb-link"
                      onClick={closeAllFormPages}
                    >
                      <ActiveSectionIcon size={13} aria-hidden="true" />
                      <span>{activeNavItem.shortLabel}</span>
                    </button>
                    <ChevronRight size={13} className="topbar-sep" aria-hidden="true" />
                    <span className="topbar-current-pill">
                      <strong>{formPageMeta.title}</strong>
                    </span>
                  </>
                ) : (
                  <span className="topbar-current-pill">
                    <ActiveSectionIcon size={13} aria-hidden="true" />
                    <strong>{activeNavItem.shortLabel}</strong>
                  </span>
                )}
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

          <main className="workspace-main page-enter" key={activePageKey}>
            {isLoading ? (
              <div className="empty-state">Loading database records...</div>
            ) : loadError ? (
              <div className="empty-state">
                <p>{loadError}</p>
                <Button
                  className="button-hero mt-3"
                  onClick={() => void loadDesk(undefined, activeModuleMeta.slug)}
                >
                  Retry Connection
                </Button>
              </div>
            ) : isFormPageActive ? (
              <section className="module-form-page" aria-label={formPageMeta.title}>
                <div className="module-form-page-header">
                  <div className="module-form-page-title-row">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="page-back-btn"
                      aria-label={`Back to ${activeNavItem.shortLabel}`}
                      onClick={handleFormPageBack}
                    >
                      <ArrowLeft size={15} /> Back
                    </Button>
                    <div>
                      <span className="eyebrow">{formPageMeta.eyebrow}</span>
                      <h1 id="page-form-title">{formPageMeta.title}</h1>
                    </div>
                  </div>
                </div>

                {activeJourneyData && effectiveJourneyStep && (
                  <CustomerJourneyWorkflowBar
                    mode="customer"
                    activeStep={effectiveJourneyStep}
                    onSelectStep={(step) => setJourneyStepOverride(step)}
                    customerName={activeJourneyData.customerName}
                    subtitle={[
                      activeJourneyData.phone,
                      activeJourneyData.email,
                      activeJourneyData.city,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                    counts={{
                      leads: activeJourneyData.leads.length,
                      quotes: activeJourneyData.quotes.length,
                      hasClient: Boolean(activeJourneyData.customer),
                      ...(activeJourneyData.customer?.id
                        ? { clientId: activeJourneyData.customer.id }
                        : {}),
                      bookings: activeJourneyData.bookings.length,
                    }}
                  />
                )}

                {showJourneyPanel && activeJourneyData && effectiveJourneyStep ? (
                  <div className="module-form-page-card">
                    <CustomerJourneyPanel
                      step={effectiveJourneyStep}
                      journey={activeJourneyData}
                      packages={packages}
                      accountNameById={accountNameById}
                      renderStatusPill={(status) => <StatusPill status={status} />}
                      onEditLead={(lead) => {
                        if (activeJourneyConfig) {
                          setJourneyReturnAnchor({
                            anchor: activeJourneyConfig.anchor,
                            step: "lead",
                          });
                        }
                        setVaultTarget(null);
                        openEditLead(lead);
                      }}
                      onOpenFollowUp={(lead) => {
                        if (activeJourneyConfig) {
                          setJourneyReturnAnchor({
                            anchor: activeJourneyConfig.anchor,
                            step: "lead",
                          });
                        }
                        setVaultTarget(null);
                        openFollowUpModal(lead);
                      }}
                      onNewLeadForCustomer={(journey) => {
                        if (activeJourneyConfig) {
                          setJourneyReturnAnchor({
                            anchor: activeJourneyConfig.anchor,
                            step: "lead",
                          });
                        }
                        setVaultTarget(null);
                        openNewLead({
                          name: journey.customerName,
                          phone: journey.phone,
                          email: journey.email,
                          city: journey.city,
                        });
                      }}
                      onOpenLeadInTripBuilder={(lead) => openLeadInTripBuilder(lead)}
                      onBookLead={(lead) => openBookLead(lead)}
                      onEditQuote={(quote) => {
                        if (activeJourneyConfig) {
                          setJourneyReturnAnchor({
                            anchor: activeJourneyConfig.anchor,
                            step: "quote",
                          });
                        }
                        setVaultTarget(null);
                        openEditQuote(quote);
                      }}
                      onOpenQuoteInTripBuilder={(quote) => openQuoteInTripBuilder(quote)}
                      onAcceptQuote={(quote) => acceptQuote(quote)}
                      onNewQuoteForCustomer={(journey) => {
                        const primaryLead = journey.leads[0];
                        if (
                          primaryLead &&
                          !primaryLead.quoteId &&
                          primaryLead.status !== "Won" &&
                          primaryLead.status !== "Lost"
                        ) {
                          openLeadInTripBuilder(primaryLead);
                        } else {
                          resetTripBuilder();
                          setTravellerName(journey.customerName);
                          setTravellerEmail(journey.email);
                          setTravellerPhone(journey.phone);
                          chooseSection("Custom Trip Builder");
                        }
                      }}
                      onEditCustomerVault={(customer) => {
                        if (activeJourneyConfig) {
                          setJourneyReturnAnchor({
                            anchor: activeJourneyConfig.anchor,
                            step: "client",
                          });
                        }
                        setModal(null);
                        setViewTarget(null);
                        setJourneyStepOverride(null);
                        setVaultTarget({ mode: "customer", customerId: customer.id });
                      }}
                      onCreateCustomerVault={(journey) => {
                        if (activeJourneyConfig) {
                          setJourneyReturnAnchor({
                            anchor: activeJourneyConfig.anchor,
                            step: "client",
                          });
                        }
                        setModal(null);
                        setViewTarget(null);
                        setJourneyStepOverride(null);
                        setVaultTarget({
                          mode: "new",
                          prefill: {
                            name: journey.customerName,
                            phone: journey.phone,
                            email: journey.email,
                            city: journey.city,
                            ...(journey.leads[0]?.id ? { leadId: journey.leads[0].id } : {}),
                          },
                        });
                      }}
                      onBookForCustomer={(journey) =>
                        openBookTrip({
                          customerId: journey.customer?.id ?? "",
                          leadId: journey.leads[0]?.id ?? "",
                          name: journey.customerName,
                          phone: journey.phone,
                          email: journey.email,
                          city: journey.city,
                        })
                      }
                      onEditBooking={(booking) => {
                        if (activeJourneyConfig) {
                          setJourneyReturnAnchor({
                            anchor: activeJourneyConfig.anchor,
                            step: "booking",
                          });
                        }
                        setVaultTarget(null);
                        openEditBooking(booking);
                      }}
                      onOpenBookingVault={(booking) => {
                        if (activeJourneyConfig) {
                          setJourneyReturnAnchor({
                            anchor: activeJourneyConfig.anchor,
                            step: "booking",
                          });
                        }
                        setModal(null);
                        setViewTarget(null);
                        setJourneyStepOverride(null);
                        setVaultTarget({ mode: "booking", bookingId: booking.id });
                      }}
                      onOpenPayment={(booking, payment) => {
                        if (activeJourneyConfig) {
                          setJourneyReturnAnchor({
                            anchor: activeJourneyConfig.anchor,
                            step: "booking",
                          });
                        }
                        setVaultTarget(null);
                        openPaymentModal(booking, payment);
                      }}
                      onPreviewDocument={(doc, memberName) => setPreviewDoc({ doc, memberName })}
                    />
                  </div>
                ) : (
                  <div
                    className={`module-form-page-card ${modal === "quote" && !vaultTarget ? "quote-page-card" : ""}`}
                  >
                    {vaultTarget ? (
                      (() => {
                        const targetBooking =
                          vaultTarget.mode === "booking"
                            ? (bookings.find((item) => item.id === vaultTarget.bookingId) ?? null)
                            : null;
                        const targetCustomer =
                          vaultTarget.mode === "customer"
                            ? (customers.find((item) => item.id === vaultTarget.customerId) ?? null)
                            : targetBooking
                              ? (findMatchingCustomer(customers, {
                                  customerId: targetBooking.customerId,
                                  name: targetBooking.customer,
                                }) ?? null)
                              : null;

                        return (
                          <TravellerVaultModal
                            asPage
                            key={
                              vaultTarget.mode === "customer"
                                ? `cust-${vaultTarget.customerId}`
                                : vaultTarget.mode === "booking"
                                  ? `book-${vaultTarget.bookingId}`
                                  : `new-${vaultTarget.prefill?.leadId ?? "client"}`
                            }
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
                            onClose={closeVaultPage}
                            onNotify={notify}
                            onPreviewDocument={(doc, memberName) =>
                              setPreviewDoc({ doc, memberName })
                            }
                            {...(vaultTarget.mode === "new" && vaultTarget.prefill
                              ? { prefill: vaultTarget.prefill }
                              : {})}
                          />
                        );
                      })()
                    ) : (
                      <>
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
                                onConfirmAndBook={confirmAndBookFromFollowUp}
                                onCancel={closeModal}
                              />
                            );
                          })()}
                        {modal === "leadImport" && (
                          <LeadImportModal
                            leads={leads}
                            createdAtLabel={todayLabel()}
                            defaultFollowUpLabel={tripDateLabel(todayIsoDate())}
                            onImport={importLeadsBatch}
                            onCancel={closeModal}
                          />
                        )}
                        {modal === "groupTrip" && (
                          <GroupTripFormModal
                            form={groupTripForm}
                            setForm={setGroupTripForm}
                            editingTrip={editingGroupTrip}
                            packages={packages}
                            destinationSuggestions={packageDestinationSuggestions}
                            onSubmit={saveGroupTrip}
                            onCancel={closeModal}
                          />
                        )}
                        {modal === "groupMember" &&
                          joiningGroupTripId &&
                          (() => {
                            const targetTrip = groupTrips.find(
                              (item) => item.id === joiningGroupTripId,
                            );
                            if (!targetTrip) return null;
                            const tripStats = computeGroupTripStats(targetTrip);
                            return (
                              <JoinGroupTripModal
                                trip={targetTrip}
                                availableSeats={tripStats.availableSeats}
                                form={groupMemberForm}
                                setForm={setGroupMemberForm}
                                editingMember={editingGroupMember}
                                customers={customers}
                                leads={leads}
                                accounts={accounts}
                                paymentMethods={paymentMethods}
                                onSubmit={saveGroupTripMember}
                                onCancel={closeModal}
                              />
                            );
                          })()}
                        {modal === "groupMemberPayment" &&
                          groupMemberPaymentTarget &&
                          (() => {
                            const targetTrip = groupTrips.find(
                              (item) => item.id === groupMemberPaymentTarget.tripId,
                            );
                            const targetMember = targetTrip?.members.find(
                              (item) => item.id === groupMemberPaymentTarget.memberId,
                            );
                            if (!targetTrip || !targetMember) return null;
                            const remaining = Math.max(
                              0,
                              (targetMember.totalAmount || 0) - (targetMember.paidAmount || 0),
                            );
                            return (
                              <form className="modal-form-grid" onSubmit={recordGroupMemberPayment}>
                                <div className="payment-modal-summary">
                                  <div>
                                    <span className="price-caption">Total</span>
                                    <strong>{formatCurrency(targetMember.totalAmount)}</strong>
                                  </div>
                                  <div>
                                    <span className="price-caption">Paid</span>
                                    <strong>{formatCurrency(targetMember.paidAmount)}</strong>
                                  </div>
                                  <div>
                                    <span className="price-caption">Balance</span>
                                    <strong>{formatCurrency(remaining)}</strong>
                                  </div>
                                </div>
                                <div className="form-grid">
                                  <label className="field-label">
                                    Amount (₹)
                                    <input
                                      className="field-control"
                                      type="number"
                                      min={1}
                                      max={Math.max(1, remaining)}
                                      required
                                      value={groupMemberPaymentForm.amount}
                                      onChange={(event) =>
                                        setGroupMemberPaymentForm((current) => ({
                                          ...current,
                                          amount: event.target.value,
                                        }))
                                      }
                                    />
                                  </label>
                                  <label className="field-label">
                                    Note
                                    <input
                                      className="field-control"
                                      value={groupMemberPaymentForm.note}
                                      onChange={(event) =>
                                        setGroupMemberPaymentForm((current) => ({
                                          ...current,
                                          note: event.target.value,
                                        }))
                                      }
                                    />
                                  </label>
                                </div>
                                <div className="modal-footer">
                                  <Button type="button" variant="outline" onClick={closeModal}>
                                    Cancel
                                  </Button>
                                  <Button type="submit" className="button-hero">
                                    Record Payment
                                  </Button>
                                </div>
                              </form>
                            );
                          })()}
                        {modal === "payment" &&
                          paymentBooking &&
                          (() => {
                            const bookingPayments = paymentsForBooking(payments, paymentBooking.id);
                            const remainingBalance = Math.max(
                              paymentBooking.amount - paymentBooking.paid,
                              0,
                            );
                            const maxAmount = Math.max(
                              maxEditablePaymentAmount(
                                paymentBooking,
                                payments,
                                editingPayment?.id,
                              ),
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
                                        setPaymentForm((current) => ({
                                          ...current,
                                          amount: event.target.value,
                                        }))
                                      }
                                    />
                                  </label>
                                  <label className="field-label">
                                    Account
                                    <select
                                      className="field-control"
                                      required
                                      value={
                                        accounts.some(
                                          (account) => account.id === paymentForm.accountId,
                                        )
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
                                          {account.type === "Bank"
                                            ? account.bankName || "Bank"
                                            : "Cash"}
                                          ) · {formatCurrency(account.balance)}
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
                                        setPaymentForm((current) => ({
                                          ...current,
                                          note: event.target.value,
                                        }))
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
                                              onClick={() =>
                                                openPaymentModal(paymentBooking, payment)
                                              }
                                            >
                                              Edit <Pencil size={13} />
                                            </Button>
                                            {paymentBooking.status !== "Closed" && (
                                              <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                className="row-action"
                                                onClick={() =>
                                                  deleteBookingPayment(paymentBooking, payment)
                                                }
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
                                      onClick={() =>
                                        deleteBookingPayment(paymentBooking, editingPayment)
                                      }
                                    >
                                      Delete <Trash2 size={14} />
                                    </Button>
                                  )}
                                  <Button variant="outline" type="button" onClick={closeModal}>
                                    Cancel
                                  </Button>
                                  <Button
                                    className="button-hero"
                                    type="submit"
                                    disabled={accounts.length === 0}
                                  >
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
                                    setBankForm((current) => ({
                                      ...current,
                                      name: event.target.value,
                                    }))
                                  }
                                  placeholder={
                                    editingAccount?.type === "Cash" ? "Cash" : "HDFC Current"
                                  }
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
                                    setTxnForm((current) => ({
                                      ...current,
                                      amount: event.target.value,
                                    }))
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
                                  setTxnForm((current) => ({
                                    ...current,
                                    note: event.target.value,
                                  }))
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
                                    setVendorForm((current) => ({
                                      ...current,
                                      name: event.target.value,
                                    }))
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
                                    setVendorForm((current) => ({
                                      ...current,
                                      company: event.target.value,
                                    }))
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
                                    setVendorForm((current) => ({
                                      ...current,
                                      city: event.target.value,
                                    }))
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
                                    setVendorForm((current) => ({
                                      ...current,
                                      country: event.target.value,
                                    }))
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
                                    setVendorForm((current) => ({
                                      ...current,
                                      email: event.target.value,
                                    }))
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
                                    setVendorForm((current) => ({
                                      ...current,
                                      phone: event.target.value,
                                    }))
                                  }
                                />
                              </label>
                              <label className="field-label">
                                Operating Currency
                                <select
                                  className="field-control"
                                  value={vendorForm.currency}
                                  onChange={(event) =>
                                    setVendorForm((current) => ({
                                      ...current,
                                      currency: event.target.value,
                                    }))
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
                                    setVendorForm((current) => ({
                                      ...current,
                                      rate: event.target.value,
                                    }))
                                  }
                                />
                              </label>
                            </div>
                            <div className="vendor-rate-form">
                              <span className="eyebrow">
                                Local Service Rate Card · {vendorForm.currency}
                              </span>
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
                                    setVendorForm((current) => ({
                                      ...current,
                                      terms: event.target.value,
                                    }))
                                  }
                                >
                                  {[
                                    "Net 7 days",
                                    "Net 14 days",
                                    "Net 30 days",
                                    "50% on booking",
                                  ].map((term) => (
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
                                    setVendorForm((current) => ({
                                      ...current,
                                      pending: event.target.value,
                                    }))
                                  }
                                />
                              </label>
                            </div>
                            <div className="modal-footer">
                              <Button variant="outline" type="button" onClick={closeModal}>
                                Cancel
                              </Button>
                              <Button className="button-hero" type="submit">
                                {editingVendor ? "Save Partner Changes" : "Register Partner DMC"}{" "}
                                <ArrowRight />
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
                        {modal === "quoteCreate" &&
                          (() => {
                            const quoteTargetLead = quoteTargetLeadId
                              ? leads.find((item) => item.id === quoteTargetLeadId)
                              : undefined;
                            const initialQuoteTravelDate = quoteTargetLead?.travelDate
                              ? toIsoDateInput(quoteTargetLead.travelDate)
                              : "";
                            return (
                              <NewQuoteForm
                                key={quoteTargetLeadId ?? newQuotePackageId ?? "new-quote"}
                                packages={packages}
                                customers={customers}
                                leads={leads}
                                destinationSuggestions={packageDestinationSuggestions}
                                defaultTravelDate={todayIsoDate()}
                                initialPackageId={newQuotePackageId || undefined}
                                initialLeadId={quoteTargetLeadId || undefined}
                                initialTravelDate={initialQuoteTravelDate || undefined}
                                onSaveQuote={savePackageQuote}
                                onOpenTripBuilder={openTripBuilderFromNewQuote}
                                onNotify={notify}
                                onCancel={closeModal}
                              />
                            );
                          })()}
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
                                    setQuoteEditForm((current) => ({
                                      ...current,
                                      email: event.target.value,
                                    }))
                                  }
                                />
                              </label>
                              <label className="field-label">
                                Phone
                                <input
                                  className="field-control"
                                  value={quoteEditForm.phone}
                                  onChange={(event) =>
                                    setQuoteEditForm((current) => ({
                                      ...current,
                                      phone: event.target.value,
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
                                  setQuoteEditForm((current) => ({
                                    ...current,
                                    notes: event.target.value,
                                  }))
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
                        {modal === "quote" &&
                          (() => {
                            const quoteCountry =
                              selectedCountry.trim() || activeDestination?.country || "";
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
                                    {tripTitle ||
                                      (quoteCountry
                                        ? `Trip to ${quoteCountry}`
                                        : "Custom Itinerary")}
                                  </h2>
                                  <p>
                                    Prepared for {travellerName.trim() || "Client"} · {travellers}{" "}
                                    passengers · departure {tripDateLabel(travelDate)}.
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
                                          item.slots.filter(
                                            (slot) => slot.activity.trim().length > 0,
                                          ),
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
                                    <Button variant="outline" onClick={closeModal}>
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
                      </>
                    )}
                  </div>
                )}
              </section>
            ) : (
              renderSection()
            )}
          </main>

          <footer className="workspace-footer">
            <span>SHIV</span>
          </footer>
        </div>
      </div>

      {modal === "confirmDelete" && deleteTarget && (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
        >
          <section
            className="modal-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
          >
            <div className="modal-header">
              <div>
                <span className="eyebrow">Confirm Delete</span>
                <h2 id="modal-title">Delete {deleteTarget.label}?</h2>
              </div>
              <Button variant="ghost" size="icon" aria-label="Close dialog" onClick={closeModal}>
                <X />
              </Button>
            </div>
            <div className="modal-form-grid">
              <p className="delete-confirm-copy">
                {deleteTarget.detail ?? `Are you sure you want to delete ${deleteTarget.label}?`}{" "}
                <strong>This action cannot be undone.</strong>
              </p>
              <div className="modal-footer">
                <Button variant="outline" type="button" onClick={closeModal}>
                  Cancel
                </Button>
                <Button type="button" variant="destructive" onClick={executeDelete}>
                  <Trash2 size={14} /> Delete
                </Button>
              </div>
            </div>
          </section>
        </div>
      )}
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

export function DeskRoutePage({ section }: { section: Section }) {
  const navigate = useNavigate();

  return (
    <DeskWorkspaceView
      activeSection={section}
      onSelectSection={(nextSection) => {
        const target = getModuleBySection(nextSection);
        void navigate({ to: target.path });
      }}
    />
  );
}

export function App() {
  const existingStore = useContext(DeskStoreContext);

  if (existingStore) {
    return <DeskWorkspaceView />;
  }

  return (
    <DeskStoreProvider standalone>
      <DeskWorkspaceView />
    </DeskStoreProvider>
  );
}
