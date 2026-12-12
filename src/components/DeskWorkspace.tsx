import { useNavigate } from "@tanstack/react-router";
import {
  ArrowDownRight,
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Building2,
  Calculator,
  CalendarClock,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  CircleDollarSign,
  ClipboardList,
  Compass,
  Download,
  Eye,
  FileCheck2,
  FileText,
  Flame,
  Globe2,
  HandCoins,
  Layers,
  LayoutGrid,
  List,
  ListChecks,
  LogOut,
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
  Printer,
  Receipt,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  Target,
  Trash2,
  TrendingUp,
  UserCog,
  Users,
  UsersRound,
  Wallet,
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
import { DeskLoadingSkeleton } from "@/components/DeskLoadingSkeleton";
import { DocumentPreviewModal } from "@/components/DocumentPreviewModal";
import { createEmptyLeadForm, LeadForm, type LeadFormState } from "@/components/LeadForm";
import { LeadFollowUpModal, type FollowUpSubmission } from "@/components/LeadFollowUpModal";
import { LeadImportModal } from "@/components/LeadImportModal";
import { LeadsModule } from "@/components/LeadsModule";
import { LoginPage } from "@/components/LoginPage";
import { UsersModule } from "@/components/UsersModule";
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
import { ChargesTaxesSection } from "@/components/ChargesTaxesSection";
import { ClientSelectField } from "@/components/ClientSelectField";
import { DayByDayItinerarySection } from "@/components/DayByDayItinerarySection";
import {
  NewQuoteForm,
  type NewPackageQuotePayload,
  type TripBuilderPrefill,
} from "@/components/NewQuoteForm";
import { WonBookingModal } from "@/components/WonBookingModal";
import {
  createEmptyPackageForm,
  PackageForm,
  packageToFormState,
  parsePackageFormNumbers,
  type PackageFormState,
} from "@/components/PackageForm";
import {
  PackageFormSection,
  PackageFormSummary,
  SunlitHeroBanner,
} from "@/components/PackageThemePrimitives";
import {
  createEmptyPlaceForm,
  destinationToPlaceForm,
  PlaceForm,
  type PlaceFormState,
} from "@/components/PlaceForm";
import {
  computeReportSnapshot,
  createEmptyReportForm,
  DEFAULT_DESK_REPORTS,
  ReportForm,
  reportToFormState,
  type DeskReport,
  type ReportCategory,
  type ReportFormState,
} from "@/components/ReportForm";
import { CountrySelectField } from "@/components/CountrySelectField";
import {
  computeVendorRateCardSum,
  createEmptyVendorForm,
  isVendorServiceTicked,
  VendorForm,
  type VendorFormState,
} from "@/components/VendorForm";
import {
  BankAccountForm,
  TransactionForm,
  type BankAccountFormState,
  type TransactionFormState,
} from "@/components/AccountForms";
import { ExpenseForm, type ExpenseFormState } from "@/components/ExpenseForm";
import { ExpensesModule } from "@/components/ExpensesModule";
import { IncomeForm, type IncomeFormState } from "@/components/IncomeForm";
import { IncomeModule } from "@/components/IncomeModule";
import { TransactionsModule } from "@/components/TransactionsModule";
import {
  TravellerVaultModal,
  type TravellerVaultSavePayload,
} from "@/components/TravellerVaultModal";
import { CustomerJourneyWorkflowBar } from "@/components/CustomerJourneyWorkflowBar";
import { CustomerJourneyPanel } from "@/components/CustomerJourneyPanel";
import { PrintableBookingSheet } from "@/components/PrintableBookingSheet";
import { PrintablePackageSheet } from "@/components/PrintablePackageSheet";
import { PrintableQuoteSheet } from "@/components/PrintableQuoteSheet";
import { SettingsModule } from "@/components/SettingsModule";
import {
  loadAgencySettings,
  saveAgencySettings,
  type AgencySettings,
} from "@/lib/agency-settings";
import { preloadQuoteBrochureImages, schedulePrintAfterImages } from "@/lib/quote-print";
import { BookingDetailCard, LeadDetailCard } from "@/components/RecordDetailCards";
import { WaterBackdrop } from "@/components/WaterThemeEffects";
import {
  buildQuoteBatchLookup,
  resolveCustomerJourney,
  type CustomerJourneyData,
  type JourneyAnchor,
  type JourneyStep,
  type TripBatch,
} from "@/lib/customer-journey";
import { OverviewDashboard, RevenueAnalyticsChart } from "@/components/dashboard/OverviewDashboard";
import {
  countCustomerDocuments,
  createEmptyMember,
  ensurePrimaryMember,
  findMatchingCustomer,
  getBookingDocsProgress,
  normalizePhoneDigits,
} from "@/lib/customer-documents";
import {
  fetchAuthState,
  fetchDeskSnapshot,
  loginDeskAccount,
  packageImageFromKey,
  packageKeyFromImage,
  saveAuthSessionRemote,
  saveDeskSnapshot,
  saveDeskUsersRemote,
  type DeskSnapshot,
} from "@/lib/desk-api";
import {
  authenticateDeskUser,
  canUserAccessSection,
  DEFAULT_ADMIN_USER,
  ensurePrimaryAdmin,
  getDefaultSectionForUser,
  getUserInitials,
  isLeadAssignedToUser,
  loadAuthSession,
  loadDeskUsers,
  resolveAssignedUser,
  saveAuthSession,
  saveDeskUsers,
  type DeskUser,
} from "@/lib/auth-users";
import { handleExpandableRowClick } from "@/lib/utils";
import {
  getModuleBySection,
  isHiddenDeskModule,
  type DeskModuleSlug,
  type Section,
} from "@/lib/desk-modules";
import {
  computeGroupTripStats,
  deriveGroupMemberStatus,
  deriveGroupTripStatus,
  isOpenGroupTripBatch,
  ROOM_PREFERENCES,
} from "@/lib/group-trips";
import {
  buildQuoteWhatsAppUrl,
  getFollowUpUrgency,
  getPipelineColumn,
  hasLeadDetailsChangedBeyondNameAndPhone,
  hasNewLeadExtraDetails,
  parsePackagePoints,
  saveSharedQuoteCache,
  type PipelineColumnKey,
} from "@/lib/lead-utils";
import {
  DEFAULT_REQUIRED_DOCS,
  type Account,
  type AccountTransaction,
  type Booking,
  type BookingStatus,
  type Customer,
  type Destination,
  type Expense,
  type GroupMemberStatus,
  type GroupTrip,
  type GroupTripMember,
  type GroupTripStatus,
  type Income,
  type Lead,
  type LeadSource,
  type LeadStatus,
  type LeadVendorSelection,
  type PackageCharges,
  type Payment,
  type PaymentMethod,
  type Quote,
  type QuoteStatus,
  type QuoteVendorPricing,
  type RoomPreference,
  type TransactionDirection,
  type TravelPackage,
  type TravellerDocument,
  type TravellerMember,
  type Vendor,
  type VendorRateOption,
} from "@/lib/travel-data";
import {
  calculateVendorPricingBreakdown,
  convertCurrencyToInr,
  formatVendorCurrency,
  getVendorAdultChildRates,
  getVendorRateOptions,
  VENDOR_RATE_CARD_FIELDS,
  vendorRateCardToInrBreakdown,
  type VendorStandardRateKey,
} from "@/lib/vendor-pricing";
import {
  calculateChargeSummary,
  calculatePackageCostSummary,
  calculateTripTotals,
  chargesToInputs,
  createBankAccount,
  deleteExpenseWithLedger,
  emptyChargeInputs,
  emptyExpenseBreakdown,
  ensureDefaultCashAccount,
  extractBaseAmountFromTotal,
  formatCompactINR,
  formatCurrency,
  formatShortDeskDate,
  groupCurrencyAmounts,
  PACKAGE_CHARGE_FIELDS,
  PACKAGE_EXPENSE_FIELDS,
  packagePriceMultiplier,
  packageUnitCost,
  parseChargeInputs,
  parseDeskIsoDate,
  removeAccountTransaction,
  syncAccountBalances,
  syncExpenseFromAccountTransaction,
  syncExpenseWithLedger,
  syncIncomeFromAccountTransaction,
  syncIncomeFromPayment,
  unlinkExpenseForDeletedTransaction,
  unlinkIncomeForDeletedTransaction,
  unlinkIncomesForDeletedBookings,
  upsertAccountTransaction,
  type ChargeInputs,
  type ExpenseBreakdown,
  type ExpenseCategory,
} from "@/lib/travel-finance";
import {
  computePipelineCounts,
  deleteBookingPaymentLedger,
  deleteBookingsAndReverseLedgers,
  deleteIncomeAndBookingLedger,
  deriveBookingStatus,
  findIncomeForPayment,
  getQuoteTypeMeta,
  maxEditablePaymentAmount,
  nextLeadStatus,
  nextScopedId,
  paymentsForBooking,
  removePaymentForDeletedTransaction,
  saveBookingPaymentLedger,
  syncIncomeAndBookingLedger,
  syncPaymentFromAccountTransaction,
  upsertCustomerFromLead,
} from "@/lib/travel-pipeline";
import {
  addDaysToIsoDate,
  diffDaysBetweenIsoDates,
  formatItineraryTime,
  sortSlotsChronologically,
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
  { label: "Vendors", shortLabel: "Vendors", icon: Building2 },
];

const financeNavigation: { label: Section; shortLabel: string; icon: typeof Compass }[] = [
  { label: "Finance", shortLabel: "Accounts", icon: WalletCards },
  { label: "Transactions", shortLabel: "Transactions", icon: ArrowLeftRight },
  { label: "Income", shortLabel: "Income", icon: TrendingUp },
  { label: "Expenses", shortLabel: "Expenses", icon: Receipt },
  { label: "Reports", shortLabel: "Reports", icon: FileText },
];

const adminNavigation: { label: Section; shortLabel: string; icon: typeof Compass }[] = [
  { label: "Users", shortLabel: "Users", icon: UserCog },
  { label: "Settings", shortLabel: "Settings", icon: Settings },
];

const secondaryNavigation: { label: Section; shortLabel: string; icon: typeof Compass }[] = [
  ...catalogNavigation,
  ...financeNavigation,
  ...adminNavigation,
];

const leadStatusOrder: LeadStatus[] = ["New", "Contacted", "Proposal sent", "Won"];

const quoteStatusOrder: QuoteStatus[] = ["Draft", "Sent", "Interested", "Accepted", "Declined"];
const paymentMethods: PaymentMethod[] = ["UPI", "Bank transfer", "Card", "Cash"];

const todayIsoDate = () => new Date().toISOString().slice(0, 10);

const emptyBookingEditForm = {
  customer: "",
  destination: "",
  travelDate: "",
  travellers: "1",
  amount: "",
  charges: emptyChargeInputs(),
  isClosed: false,
};

type ModalKind =
  | "book"
  | "package"
  | "vendor"
  | "quote"
  | "quoteCreate"
  | "tripBuilder"
  | "quoteEdit"
  | "bookingEdit"
  | "destinationCreate"
  | "destinationEdit"
  | "report"
  | "lead"
  | "leadFollowUp"
  | "leadImport"
  | "groupTrip"
  | "groupMember"
  | "groupMemberPayment"
  | "payment"
  | "bank"
  | "transaction"
  | "expense"
  | "income"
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
  | { kind: "expense"; id: string }
  | { kind: "income"; id: string }
  | { kind: "report"; id: string }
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
  | { kind: "expense"; id: string; label: string; detail?: string }
  | { kind: "income"; id: string; label: string; detail?: string }
  | { kind: "report"; id: string; label: string; detail?: string }
  | { kind: "groupTrip"; id: string; label: string; detail?: string }
  | { kind: "user"; id: string; label: string; detail?: string }
  | {
      kind: "groupTripMember";
      tripId: string;
      memberId: string;
      label: string;
      detail?: string;
    }
  | null;

type ConfirmActionState =
  | {
      kind: "wonToLost";
      leadId: string;
      leadName: string;
      leadOverrides?: Lead;
      closeEditModal?: boolean;
      quoteCount: number;
      bookingCount: number;
    }
  | {
      kind: "convertQuote";
      quote: Quote;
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
  quoteId: "",
  groupTripId: "",
  roomPreference: "Twin Sharing" as RoomPreference,
  tripTitle: "",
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
  vendorId: "",
  adults: undefined as number | undefined,
  children: undefined as number | undefined,
  vendorPricing: undefined as QuoteVendorPricing | undefined,
  travelDate: "",
  travellers: "1",
  sellPrice: "",
  charges: emptyChargeInputs(),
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

const emptyVendorForm: VendorFormState = createEmptyVendorForm();

const emptyBankForm: BankAccountFormState = {
  name: "",
  bankName: "",
  accountNumber: "",
  openingBalance: "",
};

const emptyTxnForm: TransactionFormState = {
  accountId: "",
  direction: "in" as TransactionDirection,
  amount: "",
  note: "",
};

const emptyExpenseForm: ExpenseFormState = {
  title: "",
  category: "Office & Operations",
  amount: "",
  date: "",
  status: "Paid",
  paymentMethod: "UPI",
  accountId: "",
  vendorId: "",
  bookingId: "",
  reference: "",
  notes: "",
};

const emptyIncomeForm: IncomeFormState = {
  title: "",
  category: "Vendor Commission",
  amount: "",
  date: "",
  status: "Received",
  paymentMethod: "UPI",
  accountId: "",
  bookingId: "",
  customerId: "",
  vendorId: "",
  reference: "",
  notes: "",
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

function PageHeading({
  title,
  action,
  leading,
}: {
  title: string;
  action?: ReactNode;
  leading?: ReactNode;
}) {
  return (
    <div className="page-heading">
      {leading ? (
        <div className="module-form-page-title-row">
          {leading}
          <h1>{title}</h1>
        </div>
      ) : (
        <h1>{title}</h1>
      )}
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

type BookFormState = typeof emptyBookForm;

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
  expenses: Expense[];
  setExpenses: Dispatch<SetStateAction<Expense[]>>;
  incomes: Income[];
  setIncomes: Dispatch<SetStateAction<Income[]>>;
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
  tripCharges: ChargeInputs;
  setTripCharges: Dispatch<SetStateAction<ChargeInputs>>;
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
  bookForm: BookFormState;
  setBookForm: Dispatch<SetStateAction<BookFormState>>;
  bookStep: 1 | 2 | 3;
  setBookStep: Dispatch<SetStateAction<1 | 2 | 3>>;
  pendingBookOpen: boolean;
  setPendingBookOpen: Dispatch<SetStateAction<boolean>>;
  isLoading: boolean;
  isAuthHydrating: boolean;
  loadError: string | null;
  notice: string;
  setNotice: Dispatch<SetStateAction<string>>;
  isDark: boolean;
  setIsDark: Dispatch<SetStateAction<boolean>>;
  users: DeskUser[];
  setUsers: Dispatch<SetStateAction<DeskUser[]>>;
  agencySettings: AgencySettings;
  updateAgencySettings: (next: AgencySettings) => void;
  currentUser: DeskUser | null;
  impersonatedByUser: DeskUser | null;
  login: (identifier: string, password: string) => { ok: boolean; error?: string };
  loginAsUser: (targetUser: DeskUser) => boolean;
  exitImpersonation: () => boolean;
  logout: () => void;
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
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [incomes, setIncomes] = useState<Income[]>([]);
  const [groupTrips, setGroupTrips] = useState<GroupTrip[]>([]);
  const [selectedGroupTripId, setSelectedGroupTripId] = useState<string | null>(null);
  const [selectedCountry, setSelectedCountry] = useState("");
  const [expenseBreakdown, setExpenseBreakdown] = useState<ExpenseBreakdown>(emptyExpenseBreakdown);
  const [serviceCharge, setServiceCharge] = useState(0);
  const [sellingPrice, setSellingPrice] = useState<number | undefined>(undefined);
  const [tripCharges, setTripCharges] = useState<ChargeInputs>(emptyChargeInputs);
  const [travellerName, setTravellerName] = useState("");
  const [travellerEmail, setTravellerEmail] = useState("");
  const [travellerPhone, setTravellerPhone] = useState("");
  const [travelDate, setTravelDate] = useState(todayIsoDate);
  const [travellers, setTravellers] = useState(1);
  const [tripTitle, setTripTitle] = useState("");
  const [activeLeadId, setActiveLeadId] = useState<string | null>(null);
  const [activeQuoteId, setActiveQuoteId] = useState<string | null>(null);
  const [itinerary, setItinerary] = useState<ItineraryDay[]>([]);
  const [bookForm, setBookForm] = useState<BookFormState>(emptyBookForm);
  const [bookStep, setBookStep] = useState<1 | 2 | 3>(1);
  const [pendingBookOpen, setPendingBookOpen] = useState(false);
  const [users, setUsersState] = useState<DeskUser[]>(() => loadDeskUsers());
  const [agencySettings, setAgencySettings] = useState<AgencySettings>(() =>
    loadAgencySettings(),
  );
  const updateAgencySettings = useCallback((next: AgencySettings) => {
    const saved = saveAgencySettings(next);
    setAgencySettings(saved);
  }, []);
  const [currentUserId, setCurrentUserId] = useState<string | null>(
    () => loadAuthSession()?.userId ?? null,
  );
  const [impersonatedByUserId, setImpersonatedByUserId] = useState<string | null>(
    () => loadAuthSession()?.impersonatedByUserId ?? null,
  );
  const [isAuthHydrating, setIsAuthHydrating] = useState(
    () => import.meta.env.MODE !== "test" && !loadAuthSession()?.userId,
  );
  const currentUser = useMemo(() => {
    if (!currentUserId) return null;
    const matched = users.find((u) => u.id === currentUserId && u.status === "Active");
    return matched ?? null;
  }, [currentUserId, users]);
  const impersonatedByUser = useMemo(() => {
    if (!impersonatedByUserId) return null;
    const matched = users.find(
      (u) => u.id === impersonatedByUserId && u.role === "admin" && u.status === "Active",
    );
    return matched ?? null;
  }, [impersonatedByUserId, users]);

  useEffect(() => {
    if (import.meta.env.MODE === "test") return;
    const controller = new AbortController();
    fetchAuthState(controller.signal)
      .then((authState) => {
        if (controller.signal.aborted) return;
        const hydratedUsers = saveDeskUsers(ensurePrimaryAdmin(authState.users));
        setUsersState(hydratedUsers);
        saveAuthSession(authState.session);
        setCurrentUserId(authState.session?.userId ?? null);
        setImpersonatedByUserId(authState.session?.impersonatedByUserId ?? null);
        if (authState.session?.userId) {
          setIsLoading(true);
        }
      })
      .catch(() => {
        // Keep login page available if auth endpoint is unreachable
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsAuthHydrating(false);
        }
      });
    return () => controller.abort();
  }, []);

  const setUsers: Dispatch<SetStateAction<DeskUser[]>> = useCallback((updater) => {
    setUsersState((prev) => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      const saved = saveDeskUsers(next);
      if (import.meta.env.MODE !== "test") {
        void saveDeskUsersRemote(saved).catch(() => {
          setNotice("Could not save user changes to database");
        });
      }
      return saved;
    });
  }, []);

  const [isLoading, setIsLoading] = useState(() => Boolean(loadAuthSession()?.userId));
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [isDark, setIsDark] = useState(false);

  const hasHydratedRef = useRef(false);
  const skipNextPersistRef = useRef(false);
  const persistQueueRef = useRef(Promise.resolve());
  const mutationVersionRef = useRef(0);
  const activeModuleSlugRef = useRef<DeskModuleSlug>("overview");
  const loadedModuleRef = useRef<DeskModuleSlug | null>(null);

  const login = useCallback(
    (identifier: string, password: string) => {
      const result = authenticateDeskUser(identifier, password, users);
      if (!result.ok) {
        return result;
      }
      const nextSession = {
        userId: result.user.id,
        signedInAt: new Date().toISOString(),
      };
      saveAuthSession(nextSession);
      if (import.meta.env.MODE !== "test") {
        void loginDeskAccount(identifier, password).catch(() => {
          void saveAuthSessionRemote(nextSession).catch(() => {});
        });
      }
      hasHydratedRef.current = false;
      loadedModuleRef.current = null;
      setLoadError(null);
      setIsLoading(true);
      setImpersonatedByUserId(null);
      setCurrentUserId(result.user.id);
      setNotice(`Signed in as ${result.user.name}`);
      return { ok: true };
    },
    [users],
  );

  const loginAsUser = useCallback(
    (targetUser: DeskUser) => {
      const originAdmin =
        impersonatedByUser ?? (currentUser?.role === "admin" ? currentUser : null);
      if (!originAdmin) return false;
      if (targetUser.status !== "Active") {
        setNotice(`${targetUser.name} is inactive and cannot be logged in`);
        return false;
      }
      if (targetUser.id === currentUser?.id) {
        return false;
      }
      const nextSession = {
        userId: targetUser.id,
        signedInAt: new Date().toISOString(),
        impersonatedByUserId: originAdmin.id,
      };
      saveAuthSession(nextSession);
      if (import.meta.env.MODE !== "test") {
        void saveAuthSessionRemote(nextSession).catch(() => {});
      }
      setImpersonatedByUserId(originAdmin.id);
      setCurrentUserId(targetUser.id);
      setNotice(`Logged in as ${targetUser.name}`);
      return true;
    },
    [currentUser, impersonatedByUser],
  );

  const exitImpersonation = useCallback(() => {
    if (!impersonatedByUser) return false;
    const nextSession = {
      userId: impersonatedByUser.id,
      signedInAt: new Date().toISOString(),
    };
    saveAuthSession(nextSession);
    if (import.meta.env.MODE !== "test") {
      void saveAuthSessionRemote(nextSession).catch(() => {});
    }
    setImpersonatedByUserId(null);
    setCurrentUserId(impersonatedByUser.id);
    setNotice(`Returned to ${impersonatedByUser.name}`);
    return true;
  }, [impersonatedByUser]);

  const logout = useCallback(() => {
    saveAuthSession(null);
    if (import.meta.env.MODE !== "test") {
      void saveAuthSessionRemote(null).catch(() => {});
    }
    hasHydratedRef.current = false;
    loadedModuleRef.current = null;
    setImpersonatedByUserId(null);
    setCurrentUserId(null);
    setIsLoading(false);
    setLoadError(null);
    setNotice("Signed out");
  }, []);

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
    setExpenses(snapshot.expenses ?? []);
    setIncomes(snapshot.incomes ?? []);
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
      if (!currentUser) {
        setIsLoading(false);
        return Promise.resolve();
      }
      setIsLoading(true);
      setLoadError(null);
      const targetSlug = standalone ? undefined : (moduleSlug ?? activeModuleSlugRef.current);
      const apiSlug = targetSlug === "settings" ? "overview" : targetSlug;

      const fetchPromise =
        mutationVersionRef.current > 0
          ? persistQueueRef.current
              .catch(() => {})
              .then(() => fetchDeskSnapshot(signal, apiSlug))
          : fetchDeskSnapshot(signal, apiSlug);

      return fetchPromise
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
    [applySnapshot, currentUser, standalone],
  );

  const syncRouteModule = useCallback(
    async (moduleSlug: DeskModuleSlug, signal?: AbortSignal) => {
      activeModuleSlugRef.current = moduleSlug;
      if (!currentUser) {
        setIsLoading(false);
        return;
      }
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
        const apiSlug = moduleSlug === "settings" ? "overview" : moduleSlug;
        const snapshot = await fetchDeskSnapshot(signal, apiSlug);
        if (signal?.aborted || mutationVersionRef.current !== startVersion) return;
        loadedModuleRef.current = moduleSlug;
        applySnapshot(snapshot);
      } catch {
        // Preserve already-hydrated desk data if a background module refresh fails.
      }
    },
    [applySnapshot, currentUser, loadDesk, standalone],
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
      expenses,
      incomes,
      groupTrips,
    };

    const targetSlug = standalone ? undefined : activeModuleSlugRef.current;

    persistQueueRef.current = persistQueueRef.current
      .catch(() => {})
      .then(() => saveDeskSnapshot(snapshot, undefined, targetSlug))
      .then(() => undefined)
      .catch(() => {
        setNotice("Could not save changes to database. Check backend connection.");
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
    expenses,
    incomes,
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
    expenses,
    setExpenses,
    incomes,
    setIncomes,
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
    tripCharges,
    setTripCharges,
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
    bookForm,
    setBookForm,
    bookStep,
    setBookStep,
    pendingBookOpen,
    setPendingBookOpen,
    isLoading,
    isAuthHydrating,
    loadError,
    notice,
    setNotice,
    isDark,
    setIsDark,
    users,
    setUsers,
    agencySettings,
    updateAgencySettings,
    currentUser,
    impersonatedByUser,
    login,
    loginAsUser,
    exitImpersonation,
    logout,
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
    expenses,
    setExpenses,
    incomes,
    setIncomes,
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
    tripCharges,
    setTripCharges,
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
    bookForm,
    setBookForm,
    bookStep,
    setBookStep,
    pendingBookOpen,
    setPendingBookOpen,
    isLoading,
    isAuthHydrating,
    loadError,
    notice,
    setNotice,
    isDark,
    setIsDark,
    users,
    setUsers,
    agencySettings,
    updateAgencySettings,
    currentUser,
    impersonatedByUser,
    login,
    loginAsUser,
    exitImpersonation,
    logout,
    loadDesk,
    syncRouteModule,
  } = store;

  const isAdmin = currentUser?.role === "admin";
  const visiblePrimaryNavigation = useMemo(
    () => primaryNavigation.filter((item) => canUserAccessSection(currentUser, item.label)),
    [currentUser],
  );
  const visibleCatalogNavigation = useMemo(
    () => catalogNavigation.filter((item) => canUserAccessSection(currentUser, item.label)),
    [currentUser],
  );
  const visibleFinanceNavigation = useMemo(
    () => financeNavigation.filter((item) => canUserAccessSection(currentUser, item.label)),
    [currentUser],
  );
  const visibleAdminNavigation = useMemo(
    () => adminNavigation.filter((item) => canUserAccessSection(currentUser, item.label)),
    [currentUser],
  );
  const hasAnyModule =
    visiblePrimaryNavigation.length > 0 ||
    visibleCatalogNavigation.length > 0 ||
    visibleFinanceNavigation.length > 0 ||
    visibleAdminNavigation.length > 0;

  const [internalSection, setInternalSection] = useState<Section>("Overview");
  const requestedSection = activeSection ?? internalSection;
  const canAccessRequestedSection = canUserAccessSection(currentUser, requestedSection);
  const section: Section =
    currentUser && !canAccessRequestedSection
      ? getDefaultSectionForUser(currentUser)
      : requestedSection;
  const activeModuleMeta = getModuleBySection(section);
  const [query, setQuery] = useState("");
  const [bookingFilter, setBookingFilter] = useState("All bookings");
  const [leadFilter, setLeadFilter] = useState("All leads");
  const [quoteFilter, setQuoteFilter] = useState("All quotes");
  const [quotesViewMode, setQuotesViewMode] = useState<"table" | "batch">("table");
  const [expandedQuoteBatchIds, setExpandedQuoteBatchIds] = useState<Record<string, boolean>>({});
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
  const [tripBuilderMode, setTripBuilderMode] = useState<"list" | "form">("list");
  const [tripBuilderStatusFilter, setTripBuilderStatusFilter] = useState<"all" | QuoteStatus>(
    "all",
  );
  const [tripBuilderViewMode, setTripBuilderViewMode] = useState<"list" | "cards">("cards");
  const [expandedTripIds, setExpandedTripIds] = useState<Record<string, boolean>>({});
  const [placeStatusFilter, setPlaceStatusFilter] = useState<
    "all" | "with_packages" | "with_vendors" | "booked"
  >("all");
  const [placeViewMode, setPlaceViewMode] = useState<"list" | "cards">("cards");
  const [expandedPlaceIds, setExpandedPlaceIds] = useState<Record<string, boolean>>({});
  const [placeCityOverrides, setPlaceCityOverrides] = useState<Record<string, string>>({});
  const [vendorStatusFilter, setVendorStatusFilter] = useState<"all" | "verified" | "new" | "due">(
    "all",
  );
  const [vendorCountryFilter, setVendorCountryFilter] = useState<string>("all");
  const [vendorViewMode, setVendorViewMode] = useState<"list" | "cards">("cards");
  const [tripAdults, setTripAdults] = useState(1);
  const [tripChildren, setTripChildren] = useState(0);
  const [tripAdultRateOverride, setTripAdultRateOverride] = useState<number | undefined>(undefined);
  const [tripChildRateOverride, setTripChildRateOverride] = useState<number | undefined>(undefined);
  const [tripBookedDate, setTripBookedDate] = useState(todayIsoDate);
  const [tripDays, setTripDays] = useState(2);
  const [tripNights, setTripNights] = useState(1);
  const [tripReturnDate, setTripReturnDate] = useState(() => addDaysToIsoDate(todayIsoDate(), 1));
  const [loadedVendorRateCardInr, setLoadedVendorRateCardInr] = useState(0);
  const [expandedVendorIds, setExpandedVendorIds] = useState<Record<string, boolean>>({});
  const [accountStatusFilter, setAccountStatusFilter] = useState<"all" | "Bank" | "Cash">(
    "all",
  );
  const [accountViewMode, setAccountViewMode] = useState<"list" | "cards">("list");
  const [expandedAccountIds, setExpandedAccountIds] = useState<Record<string, boolean>>({});
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [expenseForm, setExpenseForm] = useState<ExpenseFormState>(emptyExpenseForm);
  const [editingIncome, setEditingIncome] = useState<Income | null>(null);
  const [incomeForm, setIncomeForm] = useState<IncomeFormState>(emptyIncomeForm);
  const [reports, setReports] = useState<DeskReport[]>(DEFAULT_DESK_REPORTS);
  const [editingReport, setEditingReport] = useState<DeskReport | null>(null);
  const [reportForm, setReportForm] = useState<ReportFormState>(createEmptyReportForm);
  const [reportCategoryFilter, setReportCategoryFilter] = useState<"all" | ReportCategory>("all");
  const [reportViewMode, setReportViewMode] = useState<"list" | "cards">("cards");
  const [expandedReportIds, setExpandedReportIds] = useState<Record<string, boolean>>({});
  const [paymentForm, setPaymentForm] = useState(emptyPaymentForm);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [sidebarDeskOpen, setSidebarDeskOpen] = useState(true);
  const [modal, setModal] = useState<ModalKind>(null);
  const [viewTarget, setViewTarget] = useState<ViewTarget>(null);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget>(null);
  const [confirmAction, setConfirmAction] = useState<ConfirmActionState>(null);
  const [wonConversionTarget, setWonConversionTarget] = useState<{ lead: Lead } | null>(null);
  const [printJob, setPrintJob] = useState<
    | { kind: "quote"; quote: Quote; key: number }
    | { kind: "booking"; booking: Booking; key: number }
    | { kind: "package"; travelPackage: TravelPackage; key: number }
    | null
  >(null);
  const [editingPackage, setEditingPackage] = useState<TravelPackage | null>(null);
  const [editingVendor, setEditingVendor] = useState<Vendor | null>(null);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [followUpLeadId, setFollowUpLeadId] = useState<string | null>(null);
  const [leadFollowUpFilter, setLeadFollowUpFilter] = useState<string>("All");
  const [editingBooking, setEditingBooking] = useState<Booking | null>(null);
  const [editingQuote, setEditingQuote] = useState<Quote | null>(null);
  const [newQuotePackageId, setNewQuotePackageId] = useState("");
  const [newQuoteGroupTripId, setNewQuoteGroupTripId] = useState("");
  const [newQuoteInitialMode, setNewQuoteInitialMode] = useState<"package" | "group">("package");
  const [quoteTargetLeadId, setQuoteTargetLeadId] = useState<string | null>(null);
  const [quoteMoveToProposalSentLeadId, setQuoteMoveToProposalSentLeadId] = useState<string | null>(
    null,
  );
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
  const [vendorForm, setVendorForm] = useState<VendorFormState>(emptyVendorForm);
  const [bankForm, setBankForm] = useState<BankAccountFormState>(emptyBankForm);
  const [txnForm, setTxnForm] = useState<TransactionFormState>(emptyTxnForm);
  const [leadForm, setLeadForm] = useState<LeadFormState>(createEmptyLeadForm);
  const [leadFormBaseline, setLeadFormBaseline] = useState<LeadFormState>(createEmptyLeadForm);
  const [leadStatusManualOverride, setLeadStatusManualOverride] = useState(false);
  const [bookingEditForm, setBookingEditForm] = useState(emptyBookingEditForm);
  const [placeForm, setPlaceForm] = useState<PlaceFormState>(createEmptyPlaceForm);
  const [bookCustomerSearch, setBookCustomerSearch] = useState("");
  const [bookShowAllPackages, setBookShowAllPackages] = useState(false);
  const [bookTripType, setBookTripType] = useState<"package" | "group" | "custom">("package");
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
    origin:
      | { kind: "view"; target: NonNullable<ViewTarget> }
      | { kind: "leadEdit"; leadId: string }
      | { kind: "leadFollowUp"; leadId: string }
      | { kind: "quoteEdit"; quoteId: string }
      | { kind: "bookingEdit"; bookingId: string }
      | { kind: "vaultCustomer"; customerId: string }
      | { kind: "vaultBooking"; bookingId: string }
      | { kind: "tripBuilder" };
    step: JourneyStep;
  } | null>(null);
  const [viewInlineForm, setViewInlineForm] = useState<
    "tripBuilder" | "book" | "quoteCreate" | null
  >(null);
  const [inlineQuotePreview, setInlineQuotePreview] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<{
    doc: TravellerDocument;
    memberName: string;
  } | null>(null);
  const [selectedVendorId, setSelectedVendorId] = useState("");

  useEffect(() => {
    if (!currentUser) return;
    const controller = new AbortController();
    void syncRouteModule(activeModuleMeta.slug, controller.signal);
    return () => controller.abort();
  }, [activeModuleMeta.slug, currentUser, syncRouteModule]);

  useEffect(() => {
    if (!currentUser || !hasAnyModule || canAccessRequestedSection) return;
    const fallback = getDefaultSectionForUser(currentUser);
    if (requestedSection !== "Overview" && !isHiddenDeskModule(requestedSection)) {
      setNotice(`${requestedSection} is not enabled for your account`);
    }
    if (onSelectSection) {
      onSelectSection(fallback);
    } else {
      setInternalSection(fallback);
    }
  }, [
    canAccessRequestedSection,
    currentUser,
    hasAnyModule,
    onSelectSection,
    requestedSection,
    setNotice,
  ]);

  useEffect(() => {
    const defaultAccountId = accounts[0]?.id ?? "";
    if (!defaultAccountId) return;
    setBookForm((current) =>
      current.accountId ? current : { ...current, accountId: defaultAccountId },
    );
  }, [accounts, setBookForm]);

  useEffect(() => {
    if (pendingBookOpen && section === "Bookings") {
      setPendingBookOpen(false);
      setBookCustomerSearch("");
      setJourneyStepOverride(null);
      setModal("book");
    }
  }, [pendingBookOpen, section, setPendingBookOpen]);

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
          city: placeCityOverrides[key] ?? country,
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
        const labelKey = label.toLowerCase();
        map.set(labelKey, {
          country: label,
          city: placeCityOverrides[labelKey] ?? (city || label),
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
  }, [bookings, packages, placeCityOverrides, vendors]);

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
  const scopedLeads = useMemo(() => {
    if (!currentUser || isAdmin) return leads;
    return leads.filter((lead) => isLeadAssignedToUser(lead, currentUser));
  }, [currentUser, isAdmin, leads]);

  const allLeadIdSet = useMemo(() => new Set(leads.map((lead) => lead.id)), [leads]);
  const scopedLeadIdSet = useMemo(() => new Set(scopedLeads.map((lead) => lead.id)), [scopedLeads]);

  const scopedQuotes = useMemo(() => {
    if (!currentUser || isAdmin) return quotes;
    return quotes.filter(
      (quote) =>
        !quote.leadId || !allLeadIdSet.has(quote.leadId) || scopedLeadIdSet.has(quote.leadId),
    );
  }, [allLeadIdSet, currentUser, isAdmin, quotes, scopedLeadIdSet]);

  const scopedBookings = useMemo(() => {
    if (!currentUser || isAdmin) return bookings;
    return bookings.filter(
      (booking) =>
        !booking.leadId || !allLeadIdSet.has(booking.leadId) || scopedLeadIdSet.has(booking.leadId),
    );
  }, [allLeadIdSet, bookings, currentUser, isAdmin, scopedLeadIdSet]);

  const scopedCustomers = useMemo(() => {
    if (!currentUser || isAdmin) return customers;
    return customers.filter(
      (customer) =>
        !customer.leadId ||
        !allLeadIdSet.has(customer.leadId) ||
        scopedLeadIdSet.has(customer.leadId),
    );
  }, [allLeadIdSet, currentUser, customers, isAdmin, scopedLeadIdSet]);

  const activeLead = leads.find((lead) => lead.id === activeLeadId) ?? null;
  const activeQuote = quotes.find((quote) => quote.id === activeQuoteId) ?? null;
  const tripVendorSelection = activeLead?.vendorSelection;
  const tripSelectedVendor =
    (tripVendorSelection?.vendorId
      ? vendors.find((item) => item.id === tripVendorSelection.vendorId)
      : undefined) ??
    (selectedVendorId ? vendors.find((item) => item.id === selectedVendorId) : undefined);
  const resolveTripVendorRates = (
    vendor: Vendor,
    selection?: LeadVendorSelection,
  ): { adultRate: number; childRate: number } => {
    const baseRates = getVendorAdultChildRates(vendor);
    const matchesSelection = selection && selection.vendorId === vendor.id;
    const adultRate =
      tripAdultRateOverride !== undefined
        ? Math.max(0, tripAdultRateOverride)
        : matchesSelection && Number.isFinite(selection.adultRate)
          ? Math.max(0, selection.adultRate)
          : baseRates.adultRate;
    const childRate =
      tripChildRateOverride !== undefined
        ? Math.max(0, tripChildRateOverride)
        : matchesSelection && Number.isFinite(selection.childRate)
          ? Math.max(0, selection.childRate)
          : baseRates.childRate;
    return { adultRate, childRate };
  };

  const tripVendorBreakdown = useMemo(() => {
    if (!tripVendorSelection?.vendorId || !tripSelectedVendor) return null;
    const rates = resolveTripVendorRates(tripSelectedVendor, tripVendorSelection);
    return calculateVendorPricingBreakdown({
      vendorId: tripSelectedVendor.id,
      vendorName: tripSelectedVendor.name,
      vendorCompany: tripSelectedVendor.company,
      country: tripVendorSelection.country || tripSelectedVendor.country,
      currency: tripSelectedVendor.currency,
      exchangeRate: tripVendorSelection.exchangeRate,
      adults: tripAdults,
      children: tripChildren,
      adultRate: rates.adultRate,
      childRate: rates.childRate,
      commissionType: tripVendorSelection.commissionType,
      commissionValue: tripVendorSelection.commissionValue,
    });
  }, [
    tripAdultRateOverride,
    tripAdults,
    tripChildRateOverride,
    tripChildren,
    tripSelectedVendor,
    tripVendorSelection,
  ]);

  const baseTotals = calculateTripTotals(expenseBreakdown, serviceCharge, sellingPrice);
  const tripVendorCostInr = tripVendorBreakdown?.totalVendorCostInr ?? 0;
  const effectiveExtraExpenses =
    tripVendorCostInr > 0
      ? Math.max(0, baseTotals.totalExpenses - loadedVendorRateCardInr)
      : baseTotals.totalExpenses;
  const totalTripCost = tripVendorCostInr + effectiveExtraExpenses;
  const parsedTripCharges = parseChargeInputs(tripCharges);
  const tripChargeSummary = calculateChargeSummary(
    sellingPrice ?? totalTripCost + serviceCharge,
    parsedTripCharges,
  );
  const totals = {
    ...baseTotals,
    totalExpenses: totalTripCost,
    packageAmount: tripChargeSummary.finalAmount,
    grossProfit:
      tripChargeSummary.finalAmount - tripChargeSummary.totalTaxesAndFees - totalTripCost,
    profitMarginPercent: (() => {
      const pkgAmt = tripChargeSummary.finalAmount;
      const profit = pkgAmt - tripChargeSummary.totalTaxesAndFees - totalTripCost;
      return pkgAmt > 0 ? (profit / pkgAmt) * 100 : 0;
    })(),
  };
  const pipeline = computePipelineCounts(scopedLeads, scopedQuotes, scopedBookings);
  const grossSales = scopedBookings.reduce((total, booking) => total + booking.amount, 0);
  const collectedPayments = payments.reduce((total, payment) => total + payment.amount, 0);
  const pendingCustomerPayments = pipeline.outstanding;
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
    return scopedBookings.filter((booking) => {
      const matchesSearch =
        normalized.length === 0 ||
        `${booking.id} ${booking.customer} ${booking.destination} ${booking.status}`
          .toLowerCase()
          .includes(normalized);
      const matchesStatus = bookingFilter === "All bookings" || booking.status === bookingFilter;
      return matchesSearch && matchesStatus;
    });
  }, [bookingFilter, query, scopedBookings]);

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
    for (const lead of scopedLeads) {
      if (lead.status === "Won" || lead.status === "Lost") continue;
      const urgency = getFollowUpUrgency(lead.followUp, lead.status);
      if (urgency === "overdue") overdue += 1;
      if (urgency === "today") today += 1;
      if (lead.priority === "Hot") hot += 1;
    }
    return { overdue, today, dueNow: overdue + today, hot };
  }, [scopedLeads]);

  const filteredQuotes = useMemo(() => {
    const normalized = query.toLowerCase().trim();
    return scopedQuotes.filter((quote) => {
      const matchesSearch =
        normalized.length === 0 ||
        `${quote.id} ${quote.customerName} ${quote.destination} ${quote.tripTitle} ${quote.status}`
          .toLowerCase()
          .includes(normalized);
      const matchesStatus = quoteFilter === "All quotes" || quote.status === quoteFilter;
      return matchesSearch && matchesStatus;
    });
  }, [quoteFilter, query, scopedQuotes]);

  const quoteBatchLookup = useMemo(
    () =>
      buildQuoteBatchLookup({
        leads: scopedLeads,
        quotes: scopedQuotes,
        bookings: scopedBookings,
        payments,
      }),
    [payments, scopedBookings, scopedLeads, scopedQuotes],
  );

  const leadPipelineValue = useMemo(
    () =>
      scopedLeads
        .filter((lead) => lead.status !== "Lost" && lead.status !== "Won")
        .reduce((total, lead) => total + lead.budget, 0),
    [scopedLeads],
  );

  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(""), 2800);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  const isFormPageActive = vaultTarget !== null || (modal !== null && modal !== "confirmDelete");

  const isTripBuilderFormActive =
    !isFormPageActive && section === "Custom Trip Builder" && tripBuilderMode === "form";

  const activeJourneyConfig = useMemo<{
    anchor: JourneyAnchor;
    defaultStep: JourneyStep;
  } | null>(() => {
    if (vaultTarget) {
      if (vaultTarget.mode === "customer" && !vaultTarget.selectInBook) {
        return {
          anchor: { kind: "customer", id: vaultTarget.customerId },
          defaultStep: "client",
        };
      }
      if (vaultTarget.mode === "booking") {
        return {
          anchor: { kind: "booking", id: vaultTarget.bookingId },
          defaultStep: "booking",
        };
      }
      return null;
    }

    if (modal === "view" && viewTarget) {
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
    }

    if (modal === "lead" && editingLead) {
      return { anchor: { kind: "lead", id: editingLead.id }, defaultStep: "lead" };
    }
    if (modal === "leadFollowUp" && followUpLeadId) {
      return { anchor: { kind: "lead", id: followUpLeadId }, defaultStep: "lead" };
    }
    if (modal === "quoteEdit" && editingQuote) {
      return { anchor: { kind: "quote", id: editingQuote.id }, defaultStep: "quote" };
    }
    if (modal === "bookingEdit" && editingBooking) {
      return { anchor: { kind: "booking", id: editingBooking.id }, defaultStep: "booking" };
    }

    if (isTripBuilderFormActive || modal === "tripBuilder") {
      if (activeQuote) {
        return { anchor: { kind: "quote", id: activeQuote.id }, defaultStep: "quote" };
      }
      if (activeLead) {
        return { anchor: { kind: "lead", id: activeLead.id }, defaultStep: "quote" };
      }
    }

    return null;
  }, [
    activeLead,
    activeQuote,
    editingBooking,
    editingLead,
    editingQuote,
    followUpLeadId,
    isTripBuilderFormActive,
    modal,
    vaultTarget,
    viewTarget,
  ]);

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

  const showJourneyPanel = Boolean(
    activeJourneyData &&
    effectiveJourneyStep &&
    activeJourneyConfig &&
    (effectiveJourneyStep !== activeJourneyConfig.defaultStep ||
      (modal === "view" && viewTarget?.kind === "lead" && activeJourneyData.leads.length > 1)),
  );

  const captureCurrentJourneyOrigin = () => {
    if (vaultTarget) {
      if (vaultTarget.mode === "customer" && !vaultTarget.selectInBook) {
        return { kind: "vaultCustomer" as const, customerId: vaultTarget.customerId };
      }
      if (vaultTarget.mode === "booking") {
        return { kind: "vaultBooking" as const, bookingId: vaultTarget.bookingId };
      }
      return null;
    }
    if (modal === "view" && viewTarget) {
      return { kind: "view" as const, target: viewTarget };
    }
    if (modal === "lead" && editingLead) {
      return { kind: "leadEdit" as const, leadId: editingLead.id };
    }
    if (modal === "leadFollowUp" && followUpLeadId) {
      return { kind: "leadFollowUp" as const, leadId: followUpLeadId };
    }
    if (modal === "quoteEdit" && editingQuote) {
      return { kind: "quoteEdit" as const, quoteId: editingQuote.id };
    }
    if (modal === "bookingEdit" && editingBooking) {
      return { kind: "bookingEdit" as const, bookingId: editingBooking.id };
    }
    if (isTripBuilderFormActive || modal === "tripBuilder") {
      return { kind: "tripBuilder" as const };
    }
    return null;
  };

  const resetModalFields = () => {
    setDeleteTarget(null);
    setConfirmAction(null);
    setWonConversionTarget(null);
    setEditingPackage(null);
    setEditingVendor(null);
    setEditingLead(null);
    setFollowUpLeadId(null);
    setEditingBooking(null);
    setEditingQuote(null);
    setNewQuotePackageId("");
    setNewQuoteGroupTripId("");
    setQuoteTargetLeadId(null);
    setQuoteMoveToProposalSentLeadId(null);
    setEditingAccount(null);
    setEditingTransaction(null);
    setEditingExpense(null);
    setEditingIncome(null);
    setEditingReport(null);
    setEditingGroupTrip(null);
    setJoiningGroupTripId(null);
    setEditingGroupMember(null);
    setGroupMemberPaymentTarget(null);
    setGroupMemberPaymentForm({ amount: "", note: "" });
    setEditingPayment(null);
    setPaymentBookingId(null);
    setPaymentForm(emptyPaymentForm);
    setViewInlineForm(null);
    setInlineQuotePreview(false);
  };

  const closeAllFormPages = () => {
    setModal(null);
    setViewTarget(null);
    setVaultTarget(null);
    setJourneyStepOverride(null);
    setJourneyReturnAnchor(null);
    resetModalFields();
  };

  const restoreJourneyOrigin = (
    targetReturn: NonNullable<typeof journeyReturnAnchor>,
    overrides?: { leads?: Lead[]; quotes?: Quote[]; bookings?: Booking[] },
  ) => {
    const { origin, step } = targetReturn;
    resetModalFields();
    setVaultTarget(null);
    setViewTarget(null);
    setModal(null);
    setJourneyReturnAnchor(null);

    switch (origin.kind) {
      case "view":
        setViewTarget(origin.target);
        setModal("view");
        setJourneyStepOverride(step);
        return;
      case "leadEdit": {
        const target = (overrides?.leads ?? leads).find((item) => item.id === origin.leadId);
        if (target) {
          openEditLead(target);
          setJourneyStepOverride(step);
          return;
        }
        break;
      }
      case "leadFollowUp": {
        const target = (overrides?.leads ?? leads).find((item) => item.id === origin.leadId);
        if (target) {
          openFollowUpModal(target);
          setJourneyStepOverride(step);
          return;
        }
        break;
      }
      case "quoteEdit": {
        const target = (overrides?.quotes ?? quotes).find((item) => item.id === origin.quoteId);
        if (target) {
          openEditQuote(target);
          setJourneyStepOverride(step);
          return;
        }
        break;
      }
      case "bookingEdit": {
        const target = (overrides?.bookings ?? bookings).find(
          (item) => item.id === origin.bookingId,
        );
        if (target) {
          openEditBooking(target);
          setJourneyStepOverride(step);
          return;
        }
        break;
      }
      case "vaultCustomer":
        setVaultTarget({ mode: "customer", customerId: origin.customerId });
        setJourneyStepOverride(step);
        return;
      case "vaultBooking":
        setVaultTarget({ mode: "booking", bookingId: origin.bookingId });
        setJourneyStepOverride(step);
        return;
      case "tripBuilder":
        setModal("tripBuilder");
        setJourneyStepOverride(step);
        return;
    }

    setJourneyStepOverride(null);
  };

  const closeModalWithOverrides = (overrides?: {
    leads?: Lead[];
    quotes?: Quote[];
    bookings?: Booking[];
  }) => {
    if (modal === "tripBuilder") {
      resetTripBuilder();
    }
    if (journeyReturnAnchor && modal !== "confirmDelete" && modal !== "view") {
      restoreJourneyOrigin(journeyReturnAnchor, overrides);
      return;
    }
    setModal(null);
    setViewTarget(null);
    setJourneyStepOverride(null);
    setJourneyReturnAnchor(null);
    resetModalFields();
  };

  const closeModal = () => closeModalWithOverrides();

  const closeVaultPage = () => {
    if (vaultTarget && vaultTarget.mode !== "booking" && vaultTarget.selectInBook) {
      setVaultTarget(null);
      return;
    }
    if (journeyReturnAnchor) {
      restoreJourneyOrigin(journeyReturnAnchor);
      return;
    }
    setVaultTarget(null);
    setJourneyStepOverride(null);
    setViewInlineForm(null);
    setInlineQuotePreview(false);
  };

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSidebarOpen(false);
        if (deleteTarget) {
          setDeleteTarget(null);
          return;
        }
        if (confirmAction) {
          setConfirmAction(null);
          return;
        }
        if (wonConversionTarget) {
          setWonConversionTarget(null);
          return;
        }
        if (previewDoc) {
          setPreviewDoc(null);
          return;
        }
        if (inlineQuotePreview) {
          setInlineQuotePreview(false);
          return;
        }
        if (activeJourneyConfig && viewInlineForm) {
          setViewInlineForm(null);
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
  }, [
    activeJourneyConfig,
    bookings,
    confirmAction,
    deleteTarget,
    inlineQuotePreview,
    journeyReturnAnchor,
    leads,
    modal,
    previewDoc,
    quotes,
    vaultTarget,
    viewInlineForm,
    wonConversionTarget,
  ]);

  useEffect(() => {
    preloadQuoteBrochureImages();
  }, []);

  useEffect(() => {
    if (!printJob) return;
    const handleAfterPrint = () => {
      setPrintJob(null);
    };
    window.addEventListener("afterprint", handleAfterPrint);
    const cancelPrint = schedulePrintAfterImages();
    return () => {
      cancelPrint();
      window.removeEventListener("afterprint", handleAfterPrint);
    };
  }, [printJob]);

  const renderJourneyWorkflowBar = () => {
    if (!activeJourneyData || !effectiveJourneyStep) return null;
    const assignedLeadVendor = activeJourneyData.leads.find(
      (item) => item.vendorSelection?.vendorId,
    )?.vendorSelection;
    return (
      <CustomerJourneyWorkflowBar
        mode="customer"
        activeStep={effectiveJourneyStep}
        onSelectStep={(step) => {
          setInlineQuotePreview(false);
          setViewInlineForm(null);
          setJourneyStepOverride(step);
        }}
        customerName={activeJourneyData.customerName}
        subtitle={[activeJourneyData.phone, activeJourneyData.email, activeJourneyData.city]
          .filter(Boolean)
          .join(" · ")}
        counts={{
          leads: activeJourneyData.leads.length,
          hasVendor: Boolean(assignedLeadVendor),
          ...(assignedLeadVendor?.vendorCompany || assignedLeadVendor?.vendorName
            ? {
                vendorBadge:
                  assignedLeadVendor.vendorCompany || assignedLeadVendor.vendorName,
              }
            : {}),
          quotes: activeJourneyData.quotes.length,
          hasClient: Boolean(activeJourneyData.customer),
          ...(activeJourneyData.customer?.id ? { clientId: activeJourneyData.customer.id } : {}),
          bookings: activeJourneyData.bookings.length,
        }}
      />
    );
  };

  const renderJourneyInlineContent = () => {
    if (activeJourneyConfig && viewInlineForm === "tripBuilder" && !isTripBuilderFormActive) {
      return (
        <div className={`module-form-page-card ${inlineQuotePreview ? "quote-page-card" : ""}`}>
          {inlineQuotePreview
            ? renderQuotePreview(() => setInlineQuotePreview(false))
            : renderTripBuilderForm({ inlineInView: true })}
        </div>
      );
    }

    if (activeJourneyConfig && viewInlineForm === "book") {
      return (
        <div className="module-form-page-card">{renderBookTripWizard({ inlineInView: true })}</div>
      );
    }

    if (activeJourneyConfig && viewInlineForm === "quoteCreate" && activeJourneyData) {
      const explicitTargetLead = quoteTargetLeadId
        ? activeJourneyData.leads.find((item) => item.id === quoteTargetLeadId)
        : undefined;
      const targetLead =
        explicitTargetLead ??
        (modal === "lead" &&
        editingLead &&
        editingLead.status !== "Won" &&
        editingLead.status !== "Lost"
          ? (activeJourneyData.leads.find((item) => item.id === editingLead.id) ?? editingLead)
          : undefined) ??
        activeJourneyData.leads.find((item) => item.status !== "Won" && item.status !== "Lost");
      const initialQuoteTravelDate = targetLead?.travelDate
        ? toIsoDateInput(targetLead.travelDate)
        : "";
      return (
        <div className="module-form-page-card">
          <div className="inline-view-form-header">
            <div className="inline-view-form-title">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="page-back-btn"
                aria-label="Back to Record Details"
                onClick={() => {
                  setQuoteTargetLeadId(null);
                  setQuoteMoveToProposalSentLeadId(null);
                  setViewInlineForm(null);
                  setJourneyStepOverride("quote");
                }}
              >
                <ArrowLeft size={15} /> Back
              </Button>
              <div>
                <span className="eyebrow">Quotation</span>
                <h2>New Quote · {activeJourneyData.customerName}</h2>
              </div>
            </div>
          </div>
          <NewQuoteForm
            key={`inline-${targetLead?.id ?? activeJourneyData.customer?.id ?? activeJourneyData.customerName}-${newQuoteInitialMode}`}
            packages={packages}
            groupTrips={groupTrips}
            vendors={vendors}
            customers={scopedCustomers}
            leads={scopedLeads}
            destinationSuggestions={packageDestinationSuggestions}
            defaultTravelDate={todayIsoDate()}
            initialPackageId={targetLead?.packageId || undefined}
            initialGroupTripId={targetLead?.groupTripId || undefined}
            initialLeadId={targetLead?.id || undefined}
            initialQuoteMode={newQuoteInitialMode}
            initialCustomer={
              targetLead
                ? undefined
                : {
                    id: activeJourneyData.customer?.id,
                    name: activeJourneyData.customerName,
                    email: activeJourneyData.email,
                    phone: activeJourneyData.phone,
                  }
            }
            initialTravelDate={initialQuoteTravelDate || undefined}
            moveLeadOnSend={Boolean(
              targetLead &&
              quoteMoveToProposalSentLeadId &&
              quoteMoveToProposalSentLeadId === targetLead.id,
            )}
            onSaveQuote={savePackageQuote}
            onCreateCustomer={createQuickCustomer}
            hideTripBuilder={section === "Quotes"}
            onOpenTripBuilder={(prefill) => {
              resetTripBuilder();
              const leadId = prefill?.leadId ?? targetLead?.id;
              if (leadId) setActiveLeadId(leadId);
              const linkedPkg = prefill?.packageId
                ? packages.find((item) => item.id === prefill.packageId)
                : undefined;
              const destSource =
                targetLead?.vendorSelection?.country ??
                linkedPkg?.country ??
                prefill?.destination ??
                targetLead?.destination;
              if (destSource) {
                const matched = dbDestinations.find(
                  (destination) =>
                    destination.country.toLowerCase() === destSource.toLowerCase() ||
                    destination.city.toLowerCase() === destSource.toLowerCase(),
                );
                chooseDestination(matched ?? destSource);
              }
              setTravellerName(prefill?.customerName || activeJourneyData.customerName);
              setTravellerEmail(prefill?.email || activeJourneyData.email);
              setTravellerPhone(prefill?.phone || activeJourneyData.phone);
              const nextAdults =
                prefill?.adults ??
                targetLead?.adults ??
                Math.max(1, prefill?.travellers || targetLead?.travellers || 1);
              const nextChildren = prefill?.children ?? targetLead?.children ?? 0;
              setTripAdults(nextAdults);
              setTripChildren(nextChildren);
              setTravellers(
                Math.max(1, prefill?.travellers || targetLead?.travellers || nextAdults + nextChildren || 1),
              );
              const prefillVendorId = prefill?.vendorId ?? targetLead?.vendorSelection?.vendorId;
              const prefillVendor = prefillVendorId
                ? vendors.find((item) => item.id === prefillVendorId)
                : undefined;
              if (prefillVendor) {
                const sel = targetLead?.vendorSelection;
                const baseRates = getVendorAdultChildRates(prefillVendor);
                const effectiveAdultRate =
                  sel && sel.vendorId === prefillVendor.id && Number.isFinite(sel.adultRate)
                    ? Math.max(0, sel.adultRate)
                    : baseRates.adultRate;
                const effectiveChildRate =
                  sel && sel.vendorId === prefillVendor.id && Number.isFinite(sel.childRate)
                    ? Math.max(0, sel.childRate)
                    : baseRates.childRate;
                setTripAdultRateOverride(
                  sel && sel.vendorId === prefillVendor.id ? effectiveAdultRate : undefined,
                );
                setTripChildRateOverride(
                  sel && sel.vendorId === prefillVendor.id ? effectiveChildRate : undefined,
                );
                const bd = sel
                  ? calculateVendorPricingBreakdown({
                      vendorId: prefillVendor.id,
                      vendorName: prefillVendor.name,
                      vendorCompany: prefillVendor.company,
                      country: sel.country || prefillVendor.country,
                      currency: prefillVendor.currency,
                      exchangeRate: sel.exchangeRate,
                      adults: nextAdults,
                      children: nextChildren,
                      adultRate: effectiveAdultRate,
                      childRate: effectiveChildRate,
                      commissionType: sel.commissionType,
                      commissionValue: sel.commissionValue,
                    })
                  : null;
                applyVendorToTripBuilder(prefillVendor, {
                  country: sel?.country || prefillVendor.country,
                  ...(sel?.exchangeRate ? { exchangeRate: sel.exchangeRate } : {}),
                  ...(bd ? { commissionInr: bd.commissionInr } : {}),
                  fallbackPkg: linkedPkg,
                });
              }
              const fallbackDate =
                prefill?.travelDate ||
                (targetLead?.travelDate ? toIsoDateInput(targetLead.travelDate) : "");
              if (fallbackDate) setTravelDate(fallbackDate);
              if (prefill?.tripTitle) {
                setTripTitle(prefill.tripTitle);
              } else if (destSource) {
                setTripTitle(
                  `${destSource} proposal for ${activeJourneyData.customerName.split(" ")[0]}`,
                );
              }
              if (prefill?.sellingPrice !== undefined) {
                setSellingPrice(prefill.sellingPrice);
              } else {
                setSellingPrice(undefined);
              }
              setInlineQuotePreview(false);
              setJourneyStepOverride("quote");
              setViewInlineForm("tripBuilder");
            }}
            onNotify={notify}
            onCancel={() => {
              setQuoteTargetLeadId(null);
              setQuoteMoveToProposalSentLeadId(null);
              setViewInlineForm(null);
              setJourneyStepOverride("quote");
            }}
          />
        </div>
      );
    }

    if (showJourneyPanel && activeJourneyData && effectiveJourneyStep) {
      return (
        <div className="module-form-page-card">
          <CustomerJourneyPanel
            step={effectiveJourneyStep}
            journey={activeJourneyData}
            packages={packages}
            groupTrips={groupTrips}
            vendors={vendors}
            accountNameById={accountNameById}
            renderStatusPill={(status) => <StatusPill status={status} />}
            onNotify={notify}
            onSaveLeadVendorSelection={(targetLeadId, selection, pax) => {
              setLeads((current) =>
                current.map((item) => {
                  if (item.id !== targetLeadId) return item;
                  const { vendorSelection: _removed, ...rest } = item;
                  const nextAdults = pax ? Math.max(0, pax.adults) : item.adults;
                  const nextChildren = pax ? Math.max(0, pax.children) : item.children;
                  const nextTravellers =
                    pax !== undefined
                      ? Math.max(1, pax.adults + pax.children)
                      : item.travellers;
                  return {
                    ...rest,
                    ...(selection ? { vendorSelection: selection } : {}),
                    ...(nextAdults !== undefined ? { adults: nextAdults } : {}),
                    ...(nextChildren !== undefined ? { children: nextChildren } : {}),
                    travellers: nextTravellers,
                  };
                }),
              );
              if (editingLead?.id === targetLeadId) {
                setEditingLead((current) => {
                  if (!current || current.id !== targetLeadId) return current;
                  const { vendorSelection: _removed, ...rest } = current;
                  return {
                    ...rest,
                    ...(selection ? { vendorSelection: selection } : {}),
                    ...(pax
                      ? {
                          adults: Math.max(0, pax.adults),
                          children: Math.max(0, pax.children),
                          travellers: Math.max(1, pax.adults + pax.children),
                        }
                      : {}),
                  };
                });
              }
            }}
            onProceedVendorToQuote={(targetLead) => {
              setQuoteTargetLeadId(targetLead.id);
              setQuoteMoveToProposalSentLeadId(
                targetLead.status !== "Won" ? targetLead.id : null,
              );
              setInlineQuotePreview(false);
              setJourneyStepOverride("quote");
              setViewInlineForm("quoteCreate");
            }}
            onEditLead={(lead) => {
              const origin = captureCurrentJourneyOrigin();
              if (origin) {
                setJourneyReturnAnchor({ origin, step: "lead" });
              }
              setViewInlineForm(null);
              setInlineQuotePreview(false);
              setVaultTarget(null);
              openEditLead(lead);
            }}
            onOpenFollowUp={(lead) => {
              const origin = captureCurrentJourneyOrigin();
              if (origin) {
                setJourneyReturnAnchor({ origin, step: "lead" });
              }
              setViewInlineForm(null);
              setInlineQuotePreview(false);
              setVaultTarget(null);
              openFollowUpModal(lead);
            }}
            onNewLeadForCustomer={(journey) => {
              const origin = captureCurrentJourneyOrigin();
              if (origin) {
                setJourneyReturnAnchor({ origin, step: "lead" });
              }
              setViewInlineForm(null);
              setInlineQuotePreview(false);
              setVaultTarget(null);
              openNewLead({
                ...(journey.customer ? { customerId: journey.customer.id } : {}),
                name: journey.customerName,
                phone: journey.phone,
                email: journey.email,
                city: journey.city,
              });
            }}
            onOpenLeadInTripBuilder={(lead) => openLeadInTripBuilder(lead, { inlineInView: true })}
            onBookLead={(lead) => openBookLead(lead, { inlineInView: true })}
            onEditQuote={(quote) => {
              const origin = captureCurrentJourneyOrigin();
              if (origin) {
                setJourneyReturnAnchor({ origin, step: "quote" });
              }
              setViewInlineForm(null);
              setInlineQuotePreview(false);
              setVaultTarget(null);
              openEditQuote(quote);
            }}
            onPrintQuote={printQuoteDocument}
            onShareQuoteWhatsApp={shareQuoteOnWhatsApp}
            onPrintBooking={printBookingDocument}
            onAcceptQuote={(quote) => acceptQuote(quote)}
            onChangeQuoteStatus={(quote, nextStatus) => updateQuoteStatus(quote.id, nextStatus)}
            onDeleteQuote={(quote) =>
              requestDelete({
                kind: "quote",
                id: quote.id,
                label: `${quote.id} (${quote.tripTitle || quote.customerName})`,
                detail: `Delete quote ${quote.id} for ${quote.customerName}?`,
              })
            }
            onDeleteBooking={(booking) =>
              requestDelete({
                kind: "booking",
                id: booking.id,
                label: `${booking.id} (${booking.customer})`,
                detail: `Delete booking ${booking.id} for ${booking.customer}?`,
              })
            }
            onNewQuoteForCustomer={(journey) => {
              const targetLead =
                (modal === "lead" &&
                editingLead &&
                editingLead.status !== "Won" &&
                editingLead.status !== "Lost"
                  ? (journey.leads.find((item) => item.id === editingLead.id) ?? editingLead)
                  : undefined) ??
                journey.leads.find((item) => item.status !== "Won" && item.status !== "Lost");
              setQuoteTargetLeadId(targetLead?.id ?? null);
              setQuoteMoveToProposalSentLeadId(
                targetLead && targetLead.status !== "Won" ? targetLead.id : null,
              );
              setInlineQuotePreview(false);
              setJourneyStepOverride("quote");
              setViewInlineForm("quoteCreate");
            }}
            onAddQuoteToBatch={(lead) => {
              setQuoteTargetLeadId(lead.id);
              setQuoteMoveToProposalSentLeadId(lead.status !== "Won" ? lead.id : null);
              setInlineQuotePreview(false);
              setJourneyStepOverride("quote");
              setViewInlineForm("quoteCreate");
            }}
            onEditCustomerVault={(customer) => {
              const origin = captureCurrentJourneyOrigin();
              if (origin) {
                setJourneyReturnAnchor({ origin, step: "client" });
              }
              setViewInlineForm(null);
              setInlineQuotePreview(false);
              setModal(null);
              setViewTarget(null);
              setJourneyStepOverride(null);
              setVaultTarget({ mode: "customer", customerId: customer.id });
            }}
            onCreateCustomerVault={(journey) => {
              const origin = captureCurrentJourneyOrigin();
              if (origin) {
                setJourneyReturnAnchor({ origin, step: "client" });
              }
              setViewInlineForm(null);
              setInlineQuotePreview(false);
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
              openBookTrip(
                {
                  customerId: journey.customer?.id ?? "",
                  leadId: journey.leads[0]?.id ?? "",
                  name: journey.customerName,
                  phone: journey.phone,
                  email: journey.email,
                  city: journey.city,
                },
                { inlineInView: true },
              )
            }
            onEditBooking={(booking) => {
              const origin = captureCurrentJourneyOrigin();
              if (origin) {
                setJourneyReturnAnchor({ origin, step: "booking" });
              }
              setViewInlineForm(null);
              setInlineQuotePreview(false);
              setVaultTarget(null);
              openEditBooking(booking);
            }}
            onOpenBookingVault={(booking) => {
              const origin = captureCurrentJourneyOrigin();
              if (origin) {
                setJourneyReturnAnchor({ origin, step: "booking" });
              }
              setViewInlineForm(null);
              setInlineQuotePreview(false);
              setModal(null);
              setViewTarget(null);
              setJourneyStepOverride(null);
              setVaultTarget({ mode: "booking", bookingId: booking.id });
            }}
            onOpenPayment={(booking, payment) => {
              const origin = captureCurrentJourneyOrigin();
              if (origin) {
                setJourneyReturnAnchor({ origin, step: "booking" });
              }
              setViewInlineForm(null);
              setInlineQuotePreview(false);
              setVaultTarget(null);
              if (payment) {
                openPaymentModal(booking, payment);
              } else {
                openIncomeForBooking(booking);
              }
            }}
            onPreviewDocument={(doc, memberName) => setPreviewDoc({ doc, memberName })}
          />
        </div>
      );
    }

    return null;
  };

  const notify = (message: string) => setNotice(message);

  const chooseSection = (nextSection: Section, options?: { tripBuilderMode?: "list" | "form" }) => {
    if (currentUser && !canUserAccessSection(currentUser, nextSection)) {
      notify(`${nextSection} is not enabled for your account`);
      return;
    }
    setQuery("");
    setSidebarOpen(false);
    closeAllFormPages();
    setTripBuilderMode(options?.tripBuilderMode ?? "list");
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

  const openBookTrip = (
    partial?: Partial<typeof emptyBookForm>,
    options?: { inlineInView?: boolean },
  ) => {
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
        city: matched.city || partial?.city || "",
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
    setBookShowAllPackages(false);
    setBookTripType(
      partial?.groupTripId
        ? "group"
        : !partial?.packageId &&
            Boolean(partial?.quoteId || partial?.destination || partial?.tripTitle)
          ? "custom"
          : "package",
    );
    setBookStep(1);
    if (options?.inlineInView) {
      setInlineQuotePreview(false);
      setViewInlineForm("book");
    } else if (onSelectSection && section !== "Bookings") {
      setPendingBookOpen(true);
      chooseSection("Bookings");
    } else {
      chooseSection("Bookings");
      setJourneyStepOverride(null);
      setModal("book");
    }
  };

  const openWonConversionForLead = (lead: Lead) => {
    if (lead.status === "Won" && !lead.bookingId) {
      openBookLead(lead);
      return;
    }
    setWonConversionTarget({ lead });
  };

  const openBookTripFromQuote = (quote: Quote) => {
    if (quote.status === "Accepted" && quote.bookingId) {
      setWonConversionTarget(null);
      setConfirmAction(null);
      chooseSection("Bookings");
      notify("Quote already converted");
      return;
    }

    const linkedLead =
      leads.find((item) => item.id === quote.leadId) ??
      (wonConversionTarget?.lead.id
        ? leads.find((item) => item.id === wonConversionTarget.lead.id)
        : undefined);
    const linkedGroupTrip = quote.groupTripId
      ? groupTrips.find((item) => item.id === quote.groupTripId)
      : undefined;
    const quoteTypeMeta = getQuoteTypeMeta(quote, packages, groupTrips);
    const matchedPackage =
      (quote.packageId ? packages.find((item) => item.id === quote.packageId) : undefined) ??
      (linkedLead?.packageId
        ? packages.find((item) => item.id === linkedLead.packageId)
        : undefined) ??
      (linkedGroupTrip?.packageId
        ? packages.find((item) => item.id === linkedGroupTrip.packageId)
        : undefined) ??
      packages.find(
        (item) => item.title.trim().toLowerCase() === quote.tripTitle.trim().toLowerCase(),
      ) ??
      (quoteTypeMeta.kind === "package"
        ? packages.find(
            (item) => item.country.trim().toLowerCase() === quote.destination.trim().toLowerCase(),
          )
        : undefined);

    const isoDate =
      toIsoDateInput(quote.travelDate) ||
      toIsoDateInput(linkedLead?.travelDate ?? "") ||
      todayIsoDate();
    const tokenVal = quote.tokenAmount && quote.tokenAmount > 0 ? Math.round(quote.tokenAmount) : 0;

    setWonConversionTarget(null);
    setConfirmAction(null);

    const effectiveVendorId =
      quote.vendorId ?? quote.vendorPricing?.vendorId ?? linkedLead?.vendorSelection?.vendorId ?? "";
    const effectiveAdults = quote.adults ?? quote.vendorPricing?.adults ?? linkedLead?.adults;
    const effectiveChildren =
      quote.children ?? quote.vendorPricing?.children ?? linkedLead?.children;

    openBookTrip({
      leadId: quote.leadId || linkedLead?.id || "",
      quoteId: quote.id,
      groupTripId: quote.groupTripId ?? linkedLead?.groupTripId ?? "",
      roomPreference: quote.roomPreference ?? linkedLead?.roomPreference ?? "Twin Sharing",
      tripTitle: quote.tripTitle || linkedGroupTrip?.title || matchedPackage?.title || "",
      ...(linkedLead?.customerId ? { customerId: linkedLead.customerId } : {}),
      ...(effectiveVendorId ? { vendorId: effectiveVendorId } : {}),
      ...(effectiveAdults !== undefined ? { adults: effectiveAdults } : {}),
      ...(effectiveChildren !== undefined ? { children: effectiveChildren } : {}),
      ...(quote.vendorPricing ? { vendorPricing: quote.vendorPricing } : {}),
      name: quote.customerName,
      phone: quote.phone || linkedLead?.phone || "",
      email: quote.email || linkedLead?.email || "",
      ...(linkedLead?.city ? { city: linkedLead.city } : {}),
      destination: quote.destination,
      packageId: matchedPackage?.id ?? "",
      travelDate: isoDate,
      travellers: String(Math.max(1, quote.travellers || linkedLead?.travellers || 1)),
      sellPrice: String(extractBaseAmountFromTotal(quote.sellingPrice, quote.charges)),
      charges: chargesToInputs(quote.charges),
      ...(tokenVal > 0 ? { advance: String(tokenVal) } : {}),
    });
    notify(`Quote ${quote.id} loaded into Booking form — review & confirm`);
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
    setBookTripType("package");
    setBookForm((current) => ({
      ...current,
      packageId,
      groupTripId: "",
      tripTitle: travelPackage.title,
      destination: travelPackage.country,
      sellPrice: String(travelPackage.price * multiplier),
    }));
  };

  const syncBookPriceFromGroupTrip = (groupTripId: string) => {
    const trip = groupTrips.find((item) => item.id === groupTripId);
    if (!trip) return;
    const pax = Math.max(1, Number(bookForm.travellers) || 1);
    setBookTripType("group");
    setBookForm((current) => ({
      ...current,
      groupTripId: trip.id,
      packageId: "",
      tripTitle: trip.title,
      destination: trip.destination,
      travelDate: trip.departureDate || current.travelDate,
      sellPrice: String(trip.pricePerPerson * pax),
    }));
  };

  const switchBookTripType = (nextType: "package" | "group" | "custom") => {
    setBookTripType(nextType);
    if (nextType === "package") {
      const targetPkg =
        packages.find((item) => item.id === bookForm.packageId) ??
        packages.find((item) => item.status === "Published") ??
        packages[0];
      if (targetPkg && !bookForm.packageId) {
        syncBookPriceFromPackage(targetPkg.id);
      } else {
        setBookForm((current) => ({ ...current, groupTripId: "" }));
      }
      return;
    }
    if (nextType === "group") {
      const targetGroup =
        groupTrips.find((item) => item.id === bookForm.groupTripId) ??
        groupTrips.find((item) => item.status !== "Cancelled") ??
        groupTrips[0];
      if (targetGroup && !bookForm.groupTripId) {
        syncBookPriceFromGroupTrip(targetGroup.id);
      } else {
        setBookForm((current) => ({ ...current, packageId: "" }));
      }
      return;
    }
    setBookForm((current) => {
      const cameFromPreset = Boolean(current.packageId || current.groupTripId);
      return {
        ...current,
        packageId: "",
        groupTripId: "",
        ...(cameFromPreset ? { tripTitle: "", destination: "", sellPrice: "" } : {}),
      };
    });
  };

  const applyVendorToTripBuilder = (
    vendor: Vendor,
    options?: {
      country?: string;
      exchangeRate?: number;
      commissionInr?: number;
      fallbackPkg?: TravelPackage | undefined;
      preserveSellingPrice?: boolean;
    },
  ) => {
    const targetCountry = (options?.country || vendor.country).trim();
    if (targetCountry) setSelectedCountry(targetCountry);
    setSelectedVendorId(vendor.id);

    const convertedRateCard = vendorRateCardToInrBreakdown(vendor, options?.exchangeRate);
    const pkg = options?.fallbackPkg;

    if (convertedRateCard.totalInr > 0) {
      const nextBreakdown = {
        flights: convertedRateCard.flights,
        hotels: convertedRateCard.hotels,
        food: convertedRateCard.food,
        transport: convertedRateCard.transport,
        activities: convertedRateCard.activities,
        other: convertedRateCard.other,
      };
      setExpenseBreakdown(nextBreakdown);
      setLoadedVendorRateCardInr(convertedRateCard.totalInr);
    } else if (pkg?.expenses) {
      const e = pkg.expenses;
      const customTotal = (pkg.customExpenses ?? []).reduce(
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
      setLoadedVendorRateCardInr(0);
    } else {
      setExpenseBreakdown(emptyExpenseBreakdown());
      setLoadedVendorRateCardInr(0);
    }

    setServiceCharge(
      options?.commissionInr !== undefined
        ? options.commissionInr
        : (pkg?.charges?.serviceCharge ?? 0),
    );
    if (!options?.preserveSellingPrice) {
      setSellingPrice(undefined);
    }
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
    const matchedPkg = packages.find((pkg) => pkg.country.toLowerCase() === normalized);

    if (partner) {
      applyVendorToTripBuilder(partner, { country });
    } else {
      setSelectedVendorId("");
      setExpenseBreakdown(emptyExpenseBreakdown());
      setLoadedVendorRateCardInr(0);
      setServiceCharge(0);
      setSellingPrice(undefined);
    }

    setTripTitle(matchedPkg?.title ?? (city ? `Trip to ${city}` : ""));
    if (matchedPkg) {
      const pkgDays = Math.max(1, matchedPkg.days || 2);
      const pkgNights = Math.max(0, matchedPkg.nights ?? pkgDays - 1);
      setTripDays(pkgDays);
      setTripNights(pkgNights);
      if (travelDate) {
        setTripReturnDate(addDaysToIsoDate(travelDate, pkgNights));
      }
    }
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
    const parsedInclusions = parsePackagePoints(packageForm.inclusions);
    const parsedExclusions = parsePackagePoints(packageForm.exclusions);
    const { expensesNumeric, chargesNumeric, customExpensesNumeric, vendorSelection, summary } =
      parsePackageFormNumbers(packageForm, vendors);
    const cleanDeparture = packageForm.departureCity.trim();
    const cleanCategory = packageForm.category.trim();
    const isDirectMode = packageForm.handlingMode === "direct";
    const cleanHotel = isDirectMode ? packageForm.hotelCategory.trim() : "";
    const cleanMeal = isDirectMode ? packageForm.mealPlan.trim() : "";
    const cleanNotes = packageForm.notes.trim();
    const cleanedItinerary = packageForm.itinerary.map(({ image, ...day }) => ({
      ...day,
      title: day.title.trim(),
      detail: day.detail.trim(),
      ...(image?.trim() ? { image: image.trim() } : {}),
      slots: day.slots.map((slot) => ({
        ...slot,
        ...(slot.title?.trim() ? { title: slot.title.trim() } : { title: "" }),
        activity: slot.activity.trim(),
      })),
    }));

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
      ...(parsedExclusions.length > 0 ? { exclusions: parsedExclusions } : {}),
      ...(Object.keys(expensesNumeric).length > 0 ? { expenses: expensesNumeric } : {}),
      ...(Object.keys(chargesNumeric).length > 0 ? { charges: chargesNumeric } : {}),
      ...(customExpensesNumeric.length > 0 ? { customExpenses: customExpensesNumeric } : {}),
      ...(summary.netCost > 0 ? { costTotal: summary.netCost } : {}),
      ...(vendorSelection ? { vendorSelection } : {}),
      ...(cleanNotes ? { notes: cleanNotes } : {}),
      ...(cleanedItinerary.length > 0 ? { itinerary: cleanedItinerary } : {}),
    };
    setPackages((current) =>
      editingPackage
        ? current.map((item) => (item.id === editingPackage.id ? updated : item))
        : [updated, ...current],
    );
    if (editingPackage) {
      setQuotes((current) =>
        current.map((quote) => {
          if (quote.packageId !== updated.id || quote.quoteKind === "custom") return quote;
          return {
            ...quote,
            days: updated.days,
            nights: updated.nights,
            ...(updated.itinerary?.length
              ? {
                  itinerary: updated.itinerary.map((day) => ({
                    ...day,
                    slots: day.slots.map((slot) => ({ ...slot })),
                  })),
                }
              : {}),
          };
        }),
      );
    }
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
    const existingOptions = getVendorRateOptions(vendor);
    const primary = existingOptions[0]!;
    const baseServices = vendor.services?.length
      ? [...vendor.services]
      : ["Hotels", "Transfers", "Activities"];
    const nextServices = [...baseServices];
    for (const field of VENDOR_RATE_CARD_FIELDS) {
      const amount = Number(vendor.rateCard?.[field.key] ?? 0);
      if (amount > 0 && !isVendorServiceTicked(nextServices, field)) {
        nextServices.push(field.service);
      }
    }
    const customExpenses = (vendor.customRateCard ?? []).map((item) => {
      if (
        item.enabled !== false &&
        !nextServices.some((s) => s.toLowerCase() === item.label.toLowerCase())
      ) {
        nextServices.push(item.label);
      }
      return {
        id: item.id,
        label: item.label,
        amount: item.amount > 0 ? String(item.amount) : "",
        enabled: item.enabled !== false,
      };
    });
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
      adultRate: primary.adultRate > 0 ? String(primary.adultRate) : "",
      childRate: primary.childRate > 0 ? String(primary.childRate) : "",
      sameChildRate: Boolean(primary.sameChildRate),
      rateOptions: existingOptions.map((opt, idx) => ({
        id: opt.id || `VOPT-${idx + 1}`,
        packageName: opt.packageName,
        adultRate: opt.adultRate > 0 ? String(opt.adultRate) : "",
        childRate: opt.childRate > 0 ? String(opt.childRate) : "",
        sameChildRate: Boolean(opt.sameChildRate),
      })),
      services: nextServices,
      flights: vendor.rateCard?.flights ? String(vendor.rateCard.flights) : "",
      hotels: vendor.rateCard?.hotels ? String(vendor.rateCard.hotels) : "",
      food: vendor.rateCard?.food ? String(vendor.rateCard.food) : "",
      transport: vendor.rateCard?.transport ? String(vendor.rateCard.transport) : "",
      activities: vendor.rateCard?.activities ? String(vendor.rateCard.activities) : "",
      sightseeing: vendor.rateCard?.sightseeing ? String(vendor.rateCard.sightseeing) : "",
      tourGuide: vendor.rateCard?.tourGuide ? String(vendor.rateCard.tourGuide) : "",
      visaPermits: vendor.rateCard?.visaPermits ? String(vendor.rateCard.visaPermits) : "",
      desertSafari: vendor.rateCard?.desertSafari ? String(vendor.rateCard.desertSafari) : "",
      other: vendor.rateCard?.other ? String(vendor.rateCard.other) : "",
      customExpenses,
      terms: vendor.terms,
      pending: String(vendor.pending),
    });
    setModal("vendor");
  };

  const saveVendor = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const rawOptions =
      vendorForm.rateOptions && vendorForm.rateOptions.length > 0
        ? vendorForm.rateOptions
        : [
            {
              id: "VOPT-1",
              packageName: "",
              adultRate: vendorForm.adultRate || vendorForm.rate,
              childRate: vendorForm.childRate,
              sameChildRate: vendorForm.sameChildRate,
            },
          ];

    const normalizedOptions: VendorRateOption[] = rawOptions.map((opt, idx) => {
      const adultRate = Math.max(0, Number(opt.adultRate) || 0);
      const rawSame = Boolean(opt.sameChildRate);
      const childRate = rawSame
        ? adultRate
        : Math.max(0, Number(opt.childRate) || 0);
      const sameChildRate = rawSame && Math.abs(adultRate - childRate) < 0.005;
      return {
        id: opt.id || `VOPT-${idx + 1}`,
        packageName:
          opt.packageName.trim() ||
          (idx === 0 ? "Standard" : `Option ${idx + 1}`),
        adultRate,
        childRate,
        sameChildRate,
      };
    });

    const primaryOption = normalizedOptions[0]!;
    const parsedAdultRate = primaryOption.adultRate;
    const parsedChildRate = primaryOption.childRate;
    const parsedSameChildRate = Boolean(primaryOption.sameChildRate);
    const parsedDailyRate = parsedAdultRate;

    const nextRateCard: Partial<Record<VendorStandardRateKey, number>> = {};
    for (const field of VENDOR_RATE_CARD_FIELDS) {
      if (isVendorServiceTicked(vendorForm.services, field)) {
        const val = Math.max(0, Number(vendorForm[field.key]) || 0);
        if (val > 0) {
          nextRateCard[field.key] = val;
        }
      }
    }
    const nextCustomRateCard = vendorForm.customExpenses
      .map((item, idx) => ({
        id: item.id || `VEXP-${idx + 1}`,
        label: item.label.trim(),
        amount: Math.max(0, Number(item.amount) || 0),
        enabled: item.enabled,
      }))
      .filter((item) => item.label.length > 0 || item.amount > 0);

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
      services:
        vendorForm.services.length > 0
          ? vendorForm.services
          : editingVendor?.services ?? ["Hotels", "Transfers", "Activities"],
      currency: vendorForm.currency,
      rate: parsedDailyRate,
      adultRate: parsedAdultRate,
      childRate: parsedChildRate,
      sameChildRate: parsedSameChildRate,
      rateOptions: normalizedOptions,
      ...(Object.keys(nextRateCard).length > 0 ? { rateCard: nextRateCard } : {}),
      ...(nextCustomRateCard.length > 0 ? { customRateCard: nextCustomRateCard } : {}),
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

  const openTransactionModal = (transaction?: AccountTransaction, presetAccountId?: string) => {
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
        accountId: presetAccountId || accounts[0]?.id || "",
      });
    }
    setModal("transaction");
  };

  const openExpenseModal = (expense?: Expense) => {
    if (expense) {
      setEditingExpense(expense);
      setExpenseForm({
        title: expense.title,
        category: expense.category,
        amount: String(expense.amount),
        date: parseDeskIsoDate(expense.date) ?? todayIsoDate(),
        status: expense.status,
        paymentMethod: expense.paymentMethod,
        accountId: expense.accountId ?? accounts[0]?.id ?? "",
        vendorId: expense.vendorId ?? "",
        bookingId: expense.bookingId ?? "",
        reference: expense.reference ?? "",
        notes: expense.notes ?? "",
      });
    } else {
      setEditingExpense(null);
      setExpenseForm({
        ...emptyExpenseForm,
        date: todayIsoDate(),
        accountId: accounts[0]?.id ?? "",
      });
    }
    setModal("expense");
  };

  const openIncomeModal = (income?: Income) => {
    setEditingPayment(null);
    setPaymentBookingId(null);
    if (income) {
      setEditingIncome(income);
      setIncomeForm({
        title: income.title,
        category: income.category,
        amount: String(income.amount),
        date: parseDeskIsoDate(income.date) ?? todayIsoDate(),
        status: income.status,
        paymentMethod: income.paymentMethod,
        accountId: income.accountId ?? accounts[0]?.id ?? "",
        bookingId: income.bookingId ?? "",
        customerId: income.customerId ?? "",
        vendorId: income.vendorId ?? "",
        reference: income.reference ?? "",
        notes: income.notes ?? "",
      });
    } else {
      setEditingIncome(null);
      setIncomeForm({
        ...emptyIncomeForm,
        date: todayIsoDate(),
        accountId: accounts[0]?.id ?? "",
      });
    }
    setModal("income");
  };

  const openIncomeForBooking = (booking: Booking) => {
    setJourneyStepOverride(null);
    setEditingPayment(null);
    setPaymentBookingId(null);
    setEditingIncome(null);
    const remaining = Math.max(booking.amount - booking.paid, 0);
    setIncomeForm({
      ...emptyIncomeForm,
      title: `Booking payment · ${booking.id}`,
      category: "Booking Payment",
      amount: remaining > 0 ? String(remaining) : "",
      date: todayIsoDate(),
      status: "Received",
      paymentMethod: "UPI",
      accountId: accounts[0]?.id ?? "",
      bookingId: booking.id,
      customerId: booking.customerId ?? "",
      vendorId: booking.vendorId ?? "",
      reference: "",
      notes: "",
    });
    setModal("income");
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

    const direction: TransactionDirection =
      editingTransaction?.paymentId || editingTransaction?.incomeId
        ? "in"
        : editingTransaction?.expenseId
          ? "out"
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
      ...(editingTransaction?.expenseId ? { expenseId: editingTransaction.expenseId } : {}),
      ...(editingTransaction?.incomeId ? { incomeId: editingTransaction.incomeId } : {}),
      ...(editingTransaction?.category ? { category: editingTransaction.category } : {}),
    };

    let syncedTxn = next;
    let nextTransactions = upsertAccountTransaction(accountTransactions, next);
    if (next.paymentId) {
      const synced = syncPaymentFromAccountTransaction({
        transaction: next,
        payments,
        bookings,
        customers,
      });
      const syncedPayment = synced.payments.find((item) => item.id === next.paymentId);
      if (syncedPayment && syncedPayment.amount !== next.amount) {
        syncedTxn = { ...next, amount: syncedPayment.amount };
        nextTransactions = upsertAccountTransaction(accountTransactions, syncedTxn);
      }
      setPayments(synced.payments);
      setBookings(synced.bookings);
      setCustomers(synced.customers);
      if (syncedPayment) {
        const updatedBooking = synced.bookings.find((item) => item.id === syncedPayment.bookingId);
        if (updatedBooking) {
          syncGroupMemberFromBooking(updatedBooking.id, updatedBooking.paid);
        }
      }
    }
    applyAccountLedger(nextTransactions);
    if (next.expenseId) {
      setExpenses((current) =>
        syncExpenseFromAccountTransaction({ transaction: syncedTxn, expenses: current }),
      );
    }
    if (next.incomeId) {
      setIncomes((current) =>
        syncIncomeFromAccountTransaction({ transaction: syncedTxn, incomes: current }),
      );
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
      const targetPayment = payments.find((item) => item.id === targetTransaction.paymentId);
      const synced = removePaymentForDeletedTransaction({
        transaction: targetTransaction,
        payments,
        bookings,
        customers,
      });
      setPayments(synced.payments);
      setBookings(synced.bookings);
      setCustomers(synced.customers);
      if (targetPayment) {
        const updatedBooking = synced.bookings.find((item) => item.id === targetPayment.bookingId);
        if (updatedBooking) {
          syncGroupMemberFromBooking(updatedBooking.id, updatedBooking.paid);
        }
      }
    }
    if (targetTransaction?.expenseId) {
      setExpenses((current) =>
        unlinkExpenseForDeletedTransaction({
          transaction: targetTransaction,
          expenses: current,
        }),
      );
    }
    if (targetTransaction?.incomeId) {
      setIncomes((current) =>
        unlinkIncomeForDeletedTransaction({
          transaction: targetTransaction,
          incomes: current,
        }),
      );
    }
    if (editingTransaction?.id === transactionId) {
      setEditingTransaction(null);
      setModal(null);
    }
    notify("Transaction deleted");
  };

  const saveExpense = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const title = expenseForm.title.trim();
    if (!title) {
      notify("Expense title is required");
      return;
    }

    const amount = Math.max(0, Number(expenseForm.amount) || 0);
    if (amount <= 0) {
      notify("Enter a valid expense amount");
      return;
    }

    const chosenAccountId = expenseForm.accountId || accounts[0]?.id || "";
    if (expenseForm.status === "Paid" && !chosenAccountId) {
      notify("Create or select an account for Paid expenses");
      return;
    }

    const vendor = expenseForm.vendorId
      ? vendors.find((item) => item.id === expenseForm.vendorId)
      : undefined;
    const formattedDate = expenseForm.date
      ? formatShortDeskDate(expenseForm.date, true)
      : todayLabel();
    const cleanRef = expenseForm.reference.trim();
    const cleanNotes = expenseForm.notes.trim();

    const nextExpense: Expense = {
      id:
        editingExpense?.id ??
        nextScopedId(
          "EX",
          expenses.map((item) => item.id),
          4,
        ),
      title,
      category: expenseForm.category,
      amount,
      date: formattedDate,
      status: expenseForm.status,
      paymentMethod: expenseForm.paymentMethod,
      createdAt: editingExpense?.createdAt ?? todayLabel(),
      ...(chosenAccountId ? { accountId: chosenAccountId } : {}),
      ...(vendor ? { vendorId: vendor.id, vendorName: vendor.company || vendor.name } : {}),
      ...(expenseForm.bookingId ? { bookingId: expenseForm.bookingId } : {}),
      ...(cleanRef ? { reference: cleanRef } : {}),
      ...(cleanNotes ? { notes: cleanNotes } : {}),
      ...(editingExpense?.transactionId ? { transactionId: editingExpense.transactionId } : {}),
    };

    const synced = syncExpenseWithLedger({
      expense: nextExpense,
      expenses,
      accounts,
      accountTransactions,
    });
    setExpenses(synced.expenses);
    setAccounts(synced.accounts);
    setAccountTransactions(synced.accountTransactions);
    setEditingExpense(null);
    setModal(null);
    notify(
      editingExpense
        ? "Expense updated"
        : synced.expense.transactionId
          ? "Expense recorded · posted to Transactions ledger"
          : "Expense recorded",
    );
  };

  const markExpensePaid = (expense: Expense) => {
    const accountId = expense.accountId || accounts[0]?.id;
    if (!accountId) {
      notify("Create a cash or bank account first");
      return;
    }
    const synced = syncExpenseWithLedger({
      expense: {
        ...expense,
        status: "Paid",
        accountId,
      },
      expenses,
      accounts,
      accountTransactions,
    });
    setExpenses(synced.expenses);
    setAccounts(synced.accounts);
    setAccountTransactions(synced.accountTransactions);
    notify(`Marked ${expense.title} as Paid · synced to Transactions`);
  };

  const deleteExpenseRecord = (expenseId: string) => {
    const synced = deleteExpenseWithLedger({
      expenseId,
      expenses,
      accounts,
      accountTransactions,
    });
    setExpenses(synced.expenses);
    setAccounts(synced.accounts);
    setAccountTransactions(synced.accountTransactions);
    if (editingExpense?.id === expenseId) {
      setEditingExpense(null);
      setModal(null);
    }
    notify("Expense deleted");
  };

  const saveIncome = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const title = incomeForm.title.trim();
    if (!title) {
      notify("Income title is required");
      return;
    }

    const amount = Math.max(0, Number(incomeForm.amount) || 0);
    if (amount <= 0) {
      notify("Enter a valid income amount");
      return;
    }

    const chosenAccountId = incomeForm.accountId || accounts[0]?.id || "";
    if (incomeForm.status === "Received" && !chosenAccountId) {
      notify("Create or select an account for Received income");
      return;
    }

    const customer = incomeForm.customerId
      ? customers.find((item) => item.id === incomeForm.customerId)
      : undefined;
    const vendor = incomeForm.vendorId
      ? vendors.find((item) => item.id === incomeForm.vendorId)
      : undefined;
    const formattedDate = incomeForm.date
      ? formatShortDeskDate(incomeForm.date, true)
      : todayLabel();
    const cleanRef = incomeForm.reference.trim();
    const cleanNotes = incomeForm.notes.trim();

    const latestEditingIncome = editingIncome
      ? (incomes.find((item) => item.id === editingIncome.id) ?? editingIncome)
      : null;

    const nextIncome: Income = {
      id:
        latestEditingIncome?.id ??
        nextScopedId(
          "IN",
          incomes.map((item) => item.id),
          4,
        ),
      title,
      category: incomeForm.category,
      amount,
      date: formattedDate,
      status: incomeForm.status,
      paymentMethod: incomeForm.paymentMethod,
      createdAt: latestEditingIncome?.createdAt ?? todayLabel(),
      ...(chosenAccountId ? { accountId: chosenAccountId } : {}),
      ...(incomeForm.bookingId ? { bookingId: incomeForm.bookingId } : {}),
      ...(customer ? { customerId: customer.id, customerName: customer.name } : {}),
      ...(vendor ? { vendorId: vendor.id, vendorName: vendor.company || vendor.name } : {}),
      ...(cleanRef ? { reference: cleanRef } : {}),
      ...(cleanNotes ? { notes: cleanNotes } : {}),
      ...(latestEditingIncome?.transactionId
        ? { transactionId: latestEditingIncome.transactionId }
        : {}),
      ...(latestEditingIncome?.paymentId ? { paymentId: latestEditingIncome.paymentId } : {}),
    };

    const synced = syncIncomeAndBookingLedger({
      income: nextIncome,
      previousIncome: latestEditingIncome,
      incomes,
      bookings,
      payments,
      accounts,
      accountTransactions,
      customers,
    });
    if (synced.error) {
      notify(synced.error);
      return;
    }

    setIncomes(synced.incomes);
    setBookings(synced.bookings);
    setPayments(synced.payments);
    setAccounts(synced.accounts);
    setAccountTransactions(synced.accountTransactions);
    setCustomers(synced.customers);
    for (const bookingId of synced.affectedBookingIds) {
      const updatedBooking = synced.bookings.find((item) => item.id === bookingId);
      if (updatedBooking) {
        syncGroupMemberFromBooking(bookingId, updatedBooking.paid);
      }
    }
    if (synced.income.paymentId && synced.income.bookingId) {
      setExpandedBookingIds((current) => ({ ...current, [synced.income.bookingId!]: true }));
    }
    closeModalWithOverrides({ bookings: synced.bookings });
    notify(
      editingIncome
        ? synced.income.paymentId
          ? `Income updated · booking ${synced.income.bookingId} synced`
          : "Income updated"
        : synced.income.paymentId
          ? `Income recorded · payment ${synced.income.paymentId} applied to ${synced.income.bookingId}`
          : synced.income.transactionId
            ? "Income recorded · posted to Transactions ledger"
            : "Income recorded",
    );
  };

  const markIncomeReceived = (income: Income) => {
    const accountId = income.accountId || accounts[0]?.id;
    if (!accountId) {
      notify("Create a cash or bank account first");
      return;
    }
    const synced = syncIncomeAndBookingLedger({
      income: {
        ...income,
        status: "Received",
        accountId,
      },
      previousIncome: income,
      incomes,
      bookings,
      payments,
      accounts,
      accountTransactions,
      customers,
    });
    if (synced.error) {
      notify(synced.error);
      return;
    }
    setIncomes(synced.incomes);
    setBookings(synced.bookings);
    setPayments(synced.payments);
    setAccounts(synced.accounts);
    setAccountTransactions(synced.accountTransactions);
    setCustomers(synced.customers);
    for (const bookingId of synced.affectedBookingIds) {
      const updatedBooking = synced.bookings.find((item) => item.id === bookingId);
      if (updatedBooking) {
        syncGroupMemberFromBooking(bookingId, updatedBooking.paid);
      }
    }
    if (synced.income.paymentId && synced.income.bookingId) {
      setExpandedBookingIds((current) => ({ ...current, [synced.income.bookingId!]: true }));
    }
    notify(
      synced.income.paymentId
        ? `Marked ${income.title} as Received · applied to booking ${synced.income.bookingId}`
        : `Marked ${income.title} as Received · synced to Transactions`,
    );
  };

  const deleteIncomeRecord = (incomeId: string) => {
    const synced = deleteIncomeAndBookingLedger({
      incomeId,
      incomes,
      bookings,
      payments,
      accounts,
      accountTransactions,
      customers,
    });
    setIncomes(synced.incomes);
    setBookings(synced.bookings);
    setPayments(synced.payments);
    setAccounts(synced.accounts);
    setAccountTransactions(synced.accountTransactions);
    setCustomers(synced.customers);
    for (const bookingId of synced.affectedBookingIds) {
      const updatedBooking = synced.bookings.find((item) => item.id === bookingId);
      if (updatedBooking) {
        syncGroupMemberFromBooking(bookingId, updatedBooking.paid);
      }
    }
    if (editingIncome?.id === incomeId) {
      setEditingIncome(null);
      setModal(null);
    }
    notify("Income deleted");
  };

  const hasQuoteForLead = (lead: Lead) =>
    quotes.some(
      (quote) => quote.leadId === lead.id || (Boolean(lead.quoteId) && quote.id === lead.quoteId),
    );

  const findBookingForLead = (lead: Lead): Booking | undefined => {
    const leadQuoteIds = new Set(
      quotes
        .filter(
          (quote) =>
            quote.leadId === lead.id || (Boolean(lead.quoteId) && quote.id === lead.quoteId),
        )
        .map((quote) => quote.id),
    );
    return (
      (lead.bookingId ? bookings.find((item) => item.id === lead.bookingId) : undefined) ??
      bookings.find(
        (item) =>
          item.leadId === lead.id || Boolean(item.quoteId && leadQuoteIds.has(item.quoteId)),
      )
    );
  };

  const hasBookingForLead = (lead: Lead) => Boolean(findBookingForLead(lead));

  const printQuoteDocument = (quote: Quote) => {
    setPrintJob({ kind: "quote", quote, key: Date.now() });
  };

  const printBookingDocument = (booking: Booking) => {
    setPrintJob({ kind: "booking", booking, key: Date.now() });
  };

  const printPackageDocument = (travelPackage: TravelPackage) => {
    setPrintJob({ kind: "package", travelPackage, key: Date.now() });
  };

  const shareQuoteOnWhatsApp = (quote: Quote) => {
    const matchedPkg =
      (quote.packageId ? packages.find((pkg) => pkg.id === quote.packageId) : undefined) ??
      packages.find((pkg) => pkg.country.toLowerCase() === quote.destination.toLowerCase());
    const fallbackLead = leads.find((item) => item.id === quote.leadId);
    const fallbackCust = findMatchingCustomer(customers, {
      name: quote.customerName,
      email: quote.email,
      phone: quote.phone,
    });
    saveSharedQuoteCache(quote, matchedPkg);
    const url = buildQuoteWhatsAppUrl(
      quote,
      matchedPkg,
      fallbackLead?.whatsapp || fallbackLead?.phone || fallbackCust?.phone,
    );
    if (typeof window !== "undefined" && typeof window.open === "function") {
      window.open(url, "_blank", "noopener,noreferrer");
    }
    notify(`Opened WhatsApp quotation share for ${quote.customerName}`);
  };

  const openNewLead = (prefill?: Partial<LeadFormState>) => {
    const initialForm: LeadFormState = {
      ...createEmptyLeadForm(),
      ...(!isAdmin && currentUser ? { assignedTo: currentUser.name } : {}),
      ...prefill,
    };
    setEditingLead(null);
    setLeadForm(initialForm);
    setLeadFormBaseline(initialForm);
    setLeadStatusManualOverride(false);
    setJourneyStepOverride(null);
    setModal("lead");
  };

  const openEditLead = (lead: Lead) => {
    setEditingLead(lead);
    const initialForm: LeadFormState = {
      customerId: lead.customerId ?? "",
      name: lead.name,
      email: lead.email,
      phone: lead.phone,
      whatsapp: lead.whatsapp ?? "",
      city: lead.city ?? "",
      company: lead.company ?? "",
      destination: lead.destination,
      departureCity: lead.departureCity ?? "",
      tripType: lead.tripType ?? "",
      packageId: lead.packageId ?? "",
      groupTripId: lead.groupTripId ?? "",
      roomPreference: lead.roomPreference ?? "Twin Sharing",
      travelDate: toIsoDateInput(lead.travelDate ?? ""),
      returnDate: toIsoDateInput(lead.returnDate ?? ""),
      nights: lead.nights ? String(lead.nights) : "",
      budget: lead.budget > 0 ? String(lead.budget) : "",
      budgetType: lead.budgetType ?? "Total Trip",
      adults: lead.adults !== undefined ? String(lead.adults) : "",
      children: lead.children !== undefined ? String(lead.children) : "",
      infants: lead.infants !== undefined ? String(lead.infants) : "",
      hotelCategory: lead.hotelCategory ?? "",
      mealPlan: lead.mealPlan ?? "",
      visaRequired: lead.visaRequired ?? "",
      flightRequired: lead.flightRequired ?? "",
      source: lead.source ?? "",
      priority: lead.priority ?? "",
      assignedTo: lead.assignedTo ?? "",
      status: lead.status === "Qualified" ? "Proposal sent" : lead.status,
      lostReason: lead.lostReason ?? "",
      notes: lead.notes,
      followUp: toIsoDateInput(lead.followUp),
      followUpTime: lead.followUpTime ?? "",
      followUpType: lead.followUpType ?? "",
    };
    setLeadForm(initialForm);
    setLeadFormBaseline(initialForm);
    setLeadStatusManualOverride(false);
    setJourneyStepOverride(null);
    setModal("lead");
  };

  const openFollowUpModal = (lead: Lead) => {
    setFollowUpLeadId(lead.id);
    setJourneyStepOverride(null);
    setModal("leadFollowUp");
  };

  const openBookLead = (lead: Lead, options?: { inlineInView?: boolean }) => {
    const matchedPackage =
      (lead.packageId ? packages.find((item) => item.id === lead.packageId) : undefined) ??
      packages.find((item) => item.country.toLowerCase() === lead.destination.toLowerCase());
    openBookTrip(
      {
        leadId: lead.id,
        ...(lead.customerId ? { customerId: lead.customerId } : {}),
        ...(lead.vendorSelection?.vendorId ? { vendorId: lead.vendorSelection.vendorId } : {}),
        ...(lead.adults !== undefined ? { adults: lead.adults } : {}),
        ...(lead.children !== undefined ? { children: lead.children } : {}),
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
      },
      options,
    );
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
    const effectiveSubmission: FollowUpSubmission =
      existingLead && existingLead.status === "New" && submission.nextStatus === "New"
        ? { ...submission, nextStatus: "Contacted" }
        : submission;
    const autoPromotedToContacted = Boolean(
      existingLead &&
      existingLead.status === "New" &&
      effectiveSubmission.nextStatus === "Contacted",
    );

    if (existingLead) {
      const currentCol = getPipelineColumn(existingLead.status);
      const targetCol = getPipelineColumn(effectiveSubmission.nextStatus);
      if (
        targetCol === "Won" &&
        (currentCol === "New" || currentCol === "Contacted" || currentCol === "Lost")
      ) {
        notify(
          currentCol === "Lost"
            ? "Cannot move a Lost lead directly to Won. Move to Proposal sent first to create a quotation."
            : "Move lead to Proposal sent and create a quotation before moving to Won.",
        );
        return;
      }
      if (targetCol === "Lost") {
        const nextFollowUps = [...(existingLead.followUps ?? []), effectiveSubmission.entry];
        if (currentCol === "Won") {
          requestWonToLost(existingLead.id, { ...existingLead, followUps: nextFollowUps }, true);
          return;
        }
        reverseLeadToLost(existingLead.id, { ...existingLead, followUps: nextFollowUps });
        closeModal();
        return;
      }
      if (targetCol === "Won" && currentCol === "Proposal sent") {
        const nextFollowUps = [...(existingLead.followUps ?? []), effectiveSubmission.entry];
        const updatedLead = { ...existingLead, followUps: nextFollowUps };
        if (!findBookingForLead(updatedLead)) {
          applyFollowUpToState({
            ...effectiveSubmission,
            nextStatus: existingLead.status,
          });
          closeModal();
          setWonConversionTarget({ lead: updatedLead });
          return;
        }
        const moved = convertLeadToWonBooking(existingLead.id, updatedLead, existingLead.status);
        if (moved) closeModal();
        return;
      }
      if (
        targetCol === "Proposal sent" &&
        (currentCol === "New" || currentCol === "Contacted" || currentCol === "Lost") &&
        !hasQuoteForLead(existingLead)
      ) {
        const nextFollowUpLabel = effectiveSubmission.nextFollowUpDate
          ? tripDateLabel(effectiveSubmission.nextFollowUpDate)
          : "—";
        const { followUpTime: _prevTime, ...rest } = existingLead;
        const statusForQuoteWait = autoPromotedToContacted ? "Contacted" : existingLead.status;
        const updatedLead: Lead = {
          ...rest,
          status: statusForQuoteWait,
          followUp: nextFollowUpLabel,
          ...(effectiveSubmission.nextFollowUpDate && effectiveSubmission.nextFollowUpTime
            ? { followUpTime: effectiveSubmission.nextFollowUpTime }
            : {}),
          ...(effectiveSubmission.nextFollowUpDate
            ? { followUpType: effectiveSubmission.nextFollowUpType }
            : {}),
          followUps: [...(existingLead.followUps ?? []), effectiveSubmission.entry],
        };
        applyFollowUpToState({ ...effectiveSubmission, nextStatus: statusForQuoteWait });
        closeModal();
        openQuoteForLead(updatedLead, { moveToProposalSent: true });
        notify(
          `Follow-up logged · create a quotation to move ${existingLead.name} to Proposal sent`,
        );
        return;
      }
    }
    applyFollowUpToState(effectiveSubmission);
    closeModal();
    notify(
      autoPromotedToContacted
        ? effectiveSubmission.nextFollowUpDate
          ? `Follow-up logged · moved to Contacted · next on ${tripDateLabel(effectiveSubmission.nextFollowUpDate)}`
          : "Follow-up logged · moved to Contacted"
        : effectiveSubmission.nextFollowUpDate
          ? `Follow-up logged · next on ${tripDateLabel(effectiveSubmission.nextFollowUpDate)}`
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
    const baseAmount = Math.max(0, Number(bookForm.sellPrice) || 0);
    const parsedBookCharges = parseChargeInputs(bookForm.charges);
    const bookChargeSummary = calculateChargeSummary(baseAmount, parsedBookCharges);
    const amount = bookChargeSummary.finalAmount;
    if (amount <= 0) {
      notify("Enter a trip price");
      setBookStep(2);
      return;
    }

    const unitCost = travelPackage ? packageUnitCost(travelPackage) : 0;
    const costMultiplier =
      travelPackage?.pricingBasis === "Family" ||
      (travelPackage?.pricingBasis as string | undefined) === "Per Group"
        ? 1
        : travelPackage?.pricingBasis === "Per Couple"
          ? Math.max(1, Math.ceil(travellersCount / 2))
          : travellersCount;
    const costTotal = unitCost > 0 ? unitCost * costMultiplier : 0;
    const existingLead = bookForm.leadId
      ? leads.find((item) => item.id === bookForm.leadId)
      : undefined;
    const existingQuote = bookForm.quoteId
      ? quotes.find((item) => item.id === bookForm.quoteId)
      : undefined;
    const effectiveGroupTripId =
      bookForm.groupTripId || existingQuote?.groupTripId || existingLead?.groupTripId || "";
    const effectiveTripTitle =
      bookForm.tripTitle.trim() ||
      existingQuote?.tripTitle ||
      travelPackage?.title ||
      `Trip to ${destinationCity}`;
    const leadId =
      existingLead?.id ??
      nextScopedId(
        "LD",
        leads.map((item) => item.id),
        3,
      );
    const quoteId =
      existingQuote?.id ??
      nextScopedId(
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

    const targetAccountId =
      advance > 0
        ? accounts.some((account) => account.id === bookForm.accountId)
          ? bookForm.accountId
          : (accounts[0]?.id ?? "")
        : "";
    if (advance > 0 && !targetAccountId) {
      notify("Create an account in Accounts before collecting advance");
      setBookStep(3);
      return;
    }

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
            ...(effectiveGroupTripId ? { groupTripId: effectiveGroupTripId } : {}),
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
          ...(currentUser ? { assignedTo: currentUser.name, assignedUserId: currentUser.id } : {}),
          status: "Won",
          notes: `Booked via Book a Trip · ${effectiveTripTitle}`,
          createdAt: todayLabel(),
          followUp: "—",
          quoteId,
          bookingId,
          ...(effectiveGroupTripId ? { groupTripId: effectiveGroupTripId } : {}),
          ...(bookForm.customerId ? { customerId: bookForm.customerId } : {}),
        };

    const quote: Quote = existingQuote
      ? {
          ...existingQuote,
          leadId,
          customerName: name,
          email: bookForm.email.trim() || existingQuote.email,
          phone: bookForm.phone.trim() || existingQuote.phone,
          destination: destinationCountry,
          travellers: travellersCount,
          travelDate: travelLabel,
          tripTitle: effectiveTripTitle,
          sellingPrice: amount,
          ...(bookChargeSummary.hasAnyCharge ? { charges: parsedBookCharges } : {}),
          status: "Accepted",
          bookingId,
        }
      : {
          id: quoteId,
          leadId,
          customerName: name,
          email: bookForm.email.trim(),
          phone: bookForm.phone.trim(),
          destination: destinationCountry,
          travellers: travellersCount,
          travelDate: travelLabel,
          tripTitle: effectiveTripTitle,
          sellingPrice: amount,
          costTotal,
          ...(bookChargeSummary.hasAnyCharge ? { charges: parsedBookCharges } : {}),
          status: "Accepted",
          notes: "Created from booking form.",
          createdAt: todayLabel(),
          bookingId,
          ...(bookForm.vendorId ? { vendorId: bookForm.vendorId } : {}),
          ...(bookForm.adults !== undefined ? { adults: bookForm.adults } : {}),
          ...(bookForm.children !== undefined ? { children: bookForm.children } : {}),
          ...(bookForm.vendorPricing ? { vendorPricing: bookForm.vendorPricing } : {}),
          ...(travelPackage
            ? {
                packageId: travelPackage.id,
                quoteKind: "package" as const,
                days: travelPackage.days,
                nights: travelPackage.nights,
                ...(travelPackage.itinerary?.length
                  ? {
                      itinerary: travelPackage.itinerary.map((day) => ({
                        ...day,
                        slots: day.slots.map((slot) => ({ ...slot })),
                      })),
                    }
                  : {}),
              }
            : { quoteKind: "custom" as const }),
          ...(effectiveGroupTripId ? { groupTripId: effectiveGroupTripId } : {}),
        };

    const resolvedVendorId =
      bookForm.vendorId ||
      existingQuote?.vendorId ||
      existingQuote?.vendorPricing?.vendorId ||
      existingLead?.vendorSelection?.vendorId;
    const resolvedVendorPricing = bookForm.vendorPricing ?? existingQuote?.vendorPricing;
    const resolvedAdults =
      bookForm.adults ?? existingQuote?.adults ?? existingLead?.adults;
    const resolvedChildren =
      bookForm.children ?? existingQuote?.children ?? existingLead?.children;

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
      ...(bookChargeSummary.hasAnyCharge ? { charges: parsedBookCharges } : {}),
      ...(resolvedVendorId ? { vendorId: resolvedVendorId } : {}),
      ...(resolvedAdults !== undefined ? { adults: resolvedAdults } : {}),
      ...(resolvedChildren !== undefined ? { children: resolvedChildren } : {}),
      ...(resolvedVendorPricing ? { vendorPricing: resolvedVendorPricing } : {}),
      ...(effectiveGroupTripId ? { groupTripId: effectiveGroupTripId } : {}),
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
    setQuotes((current) =>
      existingQuote
        ? current.map((item) => (item.id === existingQuote.id ? quote : item))
        : [quote, ...current],
    );

    const targetGroupTrip = effectiveGroupTripId
      ? groupTrips.find((item) => item.id === effectiveGroupTripId)
      : undefined;
    if (targetGroupTrip) {
      const tripStats = computeGroupTripStats(targetGroupTrip);
      const existingMemberIds = groupTrips.flatMap((trip) =>
        trip.members.map((member) => member.id),
      );
      const memberId = nextScopedId("GM", existingMemberIds, 4);
      const memberStatus = deriveGroupMemberStatus(
        amount,
        advance,
        tripStats.availableSeats <= 0 ? "Waitlist" : "Joined",
      );
      const memberEmail = (bookForm.email.trim() || existingLead?.email || "").trim();
      const memberCity = (bookForm.city.trim() || existingLead?.city || "").trim();
      const newMember: GroupTripMember = {
        id: memberId,
        name,
        phone: bookForm.phone.trim() || existingLead?.phone || "—",
        ...(memberEmail ? { email: memberEmail } : {}),
        ...(memberCity ? { city: memberCity } : {}),
        seats: travellersCount,
        roomPreference: bookForm.roomPreference ?? existingLead?.roomPreference ?? "Twin Sharing",
        totalAmount: amount,
        paidAmount: advance,
        status: memberStatus,
        joinedAt: todayLabel(),
        notes: existingQuote
          ? `Joined from quote ${existingQuote.id}`
          : `Joined via booking ${bookingId}`,
        customerId,
        bookingId,
        leadId,
      };
      setGroupTrips((current) =>
        current.map((trip) => {
          if (trip.id !== targetGroupTrip.id) return trip;
          const nextTrip: GroupTrip = {
            ...trip,
            members: [newMember, ...trip.members],
          };
          return { ...nextTrip, status: deriveGroupTripStatus(nextTrip) };
        }),
      );
    }

    if (advance > 0) {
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
    if (activeJourneyConfig && viewInlineForm === "book") {
      setViewInlineForm(null);
      setJourneyStepOverride("booking");
    } else {
      setModal(null);
      chooseSection("Bookings");
    }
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
      const linkedIncome = findIncomeForPayment(payment, incomes, accountTransactions);
      if (linkedIncome) {
        openIncomeModal(linkedIncome);
        return;
      }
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
    const phone = leadForm.phone.trim();
    const destination = leadForm.destination.trim();
    if (!name || !phone) {
      notify("Name and phone are required");
      return;
    }
    const hasAdultsInput = leadForm.adults.trim() !== "";
    const hasChildrenInput = leadForm.children.trim() !== "";
    const hasInfantsInput = leadForm.infants.trim() !== "";
    const adultsValue = hasAdultsInput ? Math.max(1, Number(leadForm.adults) || 1) : undefined;
    const childrenValue = hasChildrenInput ? Math.max(0, Number(leadForm.children) || 0) : undefined;
    const infantsValue = hasInfantsInput ? Math.max(0, Number(leadForm.infants) || 0) : undefined;
    const travellersCount = Math.max(
      1,
      (adultsValue ?? 0) + (childrenValue ?? 0) + (infantsValue ?? 0),
    );
    const nightsCount = Math.max(0, Number(leadForm.nights) || 0);
    const requestedStatus = editingLead ? leadForm.status : leadForm.status || "New";
    const autoPromotedToContacted = editingLead
      ? editingLead.status === "New" &&
        !leadStatusManualOverride &&
        (requestedStatus === "Contacted" ||
          (requestedStatus === "New" &&
            hasLeadDetailsChangedBeyondNameAndPhone(leadForm, leadFormBaseline)))
      : requestedStatus === "New" &&
        hasNewLeadExtraDetails(leadForm, leadFormBaseline, isAdmin);
    const nextStatus: LeadStatus = autoPromotedToContacted ? "Contacted" : requestedStatus;
    const currentCol = editingLead ? getPipelineColumn(editingLead.status) : "New";
    const targetCol = getPipelineColumn(nextStatus);

    if (editingLead && nextStatus !== editingLead.status) {
      if (
        (currentCol === "Lost" || currentCol === "New" || currentCol === "Contacted") &&
        targetCol === "Won"
      ) {
        notify(
          currentCol === "Lost"
            ? "Cannot move a Lost lead directly to Won. Move to Proposal sent first to create a quotation."
            : "Move lead to Proposal sent and create a quotation before moving to Won.",
        );
        return;
      }
      if (
        currentCol === "Won" &&
        (targetCol === "New" || targetCol === "Contacted" || targetCol === "Proposal sent")
      ) {
        notify("Move Won lead to Lost to reverse its quotation and booking first");
        return;
      }
    }

    const savedStatus = nextStatus;

    const resolvedOwnerName =
      !isAdmin && currentUser ? currentUser.name : leadForm.assignedTo.trim();
    const matchedAssignee =
      !isAdmin && currentUser ? currentUser : resolveAssignedUser(resolvedOwnerName, users);
    const savedAssignedTo = matchedAssignee ? matchedAssignee.name : resolvedOwnerName;
    const savedAssignedUserId = matchedAssignee?.id;

    const latestEditingLead = editingLead
      ? (leads.find((item) => item.id === editingLead.id) ?? editingLead)
      : null;

    const leadId =
      latestEditingLead?.id ??
      nextScopedId(
        "LD",
        leads.map((item) => item.id),
        3,
      );

    const phoneDigits = normalizePhoneDigits(phone);
    const matchedCustomer =
      (leadForm.customerId
        ? customers.find((item) => item.id === leadForm.customerId)
        : undefined) ??
      (phoneDigits.length >= 7
        ? customers.find((item) => normalizePhoneDigits(item.phone) === phoneDigits)
        : undefined);

    let resolvedCustomerId = matchedCustomer?.id ?? latestEditingLead?.customerId;
    let newlyCreatedCustomer: Customer | null = null;
    if (!resolvedCustomerId) {
      const createdCustomerId = nextScopedId(
        "CU",
        customers.map((item) => item.id),
        3,
      );
      newlyCreatedCustomer = {
        id: createdCustomerId,
        name,
        initials: initials(name),
        email: leadForm.email.trim(),
        phone,
        ...(leadForm.city.trim() ? { city: leadForm.city.trim() } : {}),
        trips: 0,
        spent: 0,
        nextTrip: "—",
        leadId,
        members: ensurePrimaryMember({
          name,
          phone,
          email: leadForm.email.trim(),
        }),
      };
      resolvedCustomerId = createdCustomerId;
    }

    const lead: Lead = {
      id: leadId,
      name,
      email: leadForm.email.trim(),
      phone,
      ...(leadForm.whatsapp.trim() ? { whatsapp: leadForm.whatsapp.trim() } : {}),
      ...(leadForm.city.trim() ? { city: leadForm.city.trim() } : {}),
      ...(leadForm.company.trim() ? { company: leadForm.company.trim() } : {}),
      destination,
      ...(leadForm.departureCity.trim() ? { departureCity: leadForm.departureCity.trim() } : {}),
      ...(leadForm.tripType ? { tripType: leadForm.tripType } : {}),
      ...(leadForm.packageId ? { packageId: leadForm.packageId } : {}),
      ...(leadForm.groupTripId ? { groupTripId: leadForm.groupTripId } : {}),
      ...((leadForm.groupTripId || leadForm.tripType === "Group Tour") && leadForm.roomPreference
        ? { roomPreference: leadForm.roomPreference }
        : {}),
      ...(leadForm.travelDate ? { travelDate: tripDateLabel(leadForm.travelDate) } : {}),
      ...(leadForm.returnDate ? { returnDate: tripDateLabel(leadForm.returnDate) } : {}),
      ...(nightsCount > 0 ? { nights: nightsCount } : {}),
      budget: Math.max(0, Number(leadForm.budget) || 0),
      budgetType: leadForm.budgetType,
      travellers: travellersCount,
      ...(adultsValue !== undefined ? { adults: adultsValue } : {}),
      ...(childrenValue !== undefined ? { children: childrenValue } : {}),
      ...(infantsValue !== undefined ? { infants: infantsValue } : {}),
      ...(leadForm.hotelCategory ? { hotelCategory: leadForm.hotelCategory } : {}),
      ...(leadForm.mealPlan ? { mealPlan: leadForm.mealPlan } : {}),
      ...(leadForm.visaRequired ? { visaRequired: leadForm.visaRequired } : {}),
      ...(leadForm.flightRequired ? { flightRequired: leadForm.flightRequired } : {}),
      source: leadForm.source || "Walk-in",
      ...(leadForm.priority ? { priority: leadForm.priority } : {}),
      ...(savedAssignedTo ? { assignedTo: savedAssignedTo } : {}),
      ...(savedAssignedUserId ? { assignedUserId: savedAssignedUserId } : {}),
      ...(latestEditingLead?.createdByUserId
        ? { createdByUserId: latestEditingLead.createdByUserId }
        : currentUser
          ? { createdByUserId: currentUser.id }
          : {}),
      status: savedStatus,
      ...(savedStatus === "Lost" && leadForm.lostReason.trim()
        ? { lostReason: leadForm.lostReason.trim() }
        : {}),
      notes: leadForm.notes.trim(),
      ...(latestEditingLead?.followUps?.length ? { followUps: latestEditingLead.followUps } : {}),
      createdAt: latestEditingLead?.createdAt ?? todayLabel(),
      followUp: leadForm.followUp ? tripDateLabel(leadForm.followUp) : "—",
      ...(leadForm.followUpTime
        ? { followUpTime: leadForm.followUpTime }
        : {}),
      ...(leadForm.followUp && leadForm.followUpType
        ? { followUpType: leadForm.followUpType }
        : {}),
      ...(latestEditingLead?.quoteId ? { quoteId: latestEditingLead.quoteId } : {}),
      ...(latestEditingLead?.bookingId ? { bookingId: latestEditingLead.bookingId } : {}),
      ...(resolvedCustomerId ? { customerId: resolvedCustomerId } : {}),
      ...(latestEditingLead?.vendorSelection
        ? { vendorSelection: latestEditingLead.vendorSelection }
        : {}),
    };

    if (newlyCreatedCustomer) {
      const createdDigits = normalizePhoneDigits(newlyCreatedCustomer.phone);
      setCustomers((current) => {
        const duplicate = current.some(
          (item) =>
            item.id === newlyCreatedCustomer!.id ||
            (createdDigits.length >= 7 && normalizePhoneDigits(item.phone) === createdDigits),
        );
        if (duplicate) return current;
        return [newlyCreatedCustomer!, ...current];
      });
    }

    if (editingLead && targetCol === "Lost" && currentCol !== "Lost") {
      if (currentCol === "Won") {
        requestWonToLost(editingLead.id, lead, true);
        return;
      }
      setLeads((current) => current.map((item) => (item.id === editingLead.id ? lead : item)));
      closeModal();
      reverseLeadToLost(editingLead.id, lead);
      return;
    }

    if (editingLead && targetCol === "Won" && currentCol === "Proposal sent") {
      const previousLead = latestEditingLead ?? editingLead;
      if (!findBookingForLead(previousLead)) {
        const leadWithPreviousStatus: Lead = {
          ...lead,
          status: previousLead.status,
        };
        setLeads((current) =>
          current.map((item) => (item.id === editingLead.id ? leadWithPreviousStatus : item)),
        );
        closeModal();
        setWonConversionTarget({ lead: leadWithPreviousStatus });
        return;
      }
      const moved = convertLeadToWonBooking(editingLead.id, lead, editingLead.status);
      if (moved) {
        closeModal();
      }
      return;
    }

    if (
      editingLead &&
      targetCol === "Proposal sent" &&
      (currentCol === "New" || currentCol === "Contacted" || currentCol === "Lost") &&
      !hasQuoteForLead(latestEditingLead ?? editingLead)
    ) {
      const previousLead = latestEditingLead ?? editingLead;
      const leadWithPreviousStatus: Lead = {
        ...lead,
        status: previousLead.status,
        ...(previousLead.status === "Lost" && previousLead.lostReason && !lead.lostReason
          ? { lostReason: previousLead.lostReason }
          : {}),
      };
      setLeads((current) =>
        current.map((item) => (item.id === editingLead.id ? leadWithPreviousStatus : item)),
      );
      setEditingLead(null);
      openQuoteForLead(leadWithPreviousStatus, { moveToProposalSent: true });
      notify(`Create a quotation to move ${leadWithPreviousStatus.name} to Proposal sent`);
      return;
    }

    setLeads((current) =>
      editingLead
        ? current.map((item) => (item.id === editingLead.id ? lead : item))
        : [lead, ...current],
    );
    closeModal();
    notify(
      editingLead
        ? autoPromotedToContacted
          ? `Lead ${lead.id} updated & moved to Contacted`
          : `Lead ${lead.id} updated`
        : autoPromotedToContacted
          ? newlyCreatedCustomer
            ? `Lead captured in Contacted · Client ${newlyCreatedCustomer.name} added`
            : "Lead captured in Contacted"
          : newlyCreatedCustomer
            ? `Lead captured · Client ${newlyCreatedCustomer.name} added`
            : "Lead captured",
    );
  };

  const openView = (target: NonNullable<ViewTarget>) => {
    setJourneyStepOverride(null);
    setJourneyReturnAnchor(null);
    setViewInlineForm(null);
    setInlineQuotePreview(false);
    setViewTarget(target);
    setModal("view");
  };

  const openEditBooking = (booking: Booking) => {
    const linkedQuote = booking.quoteId
      ? quotes.find((item) => item.id === booking.quoteId)
      : undefined;
    const initialCharges = booking.charges ?? linkedQuote?.charges;
    setJourneyStepOverride(null);
    setEditingBooking(booking);
    setBookingEditForm({
      customer: booking.customer,
      destination: booking.destination,
      travelDate: toIsoDateInput(booking.travelDate),
      travellers: String(booking.travellers),
      amount: String(extractBaseAmountFromTotal(booking.amount, initialCharges)),
      charges: chargesToInputs(initialCharges),
      isClosed: booking.status === "Closed",
    });
    setModal("bookingEdit");
  };

  const saveBookingEdit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingBooking) return;
    const latestBooking = bookings.find((item) => item.id === editingBooking.id) ?? editingBooking;
    const customer = bookingEditForm.customer.trim();
    const destination = bookingEditForm.destination.trim();
    if (!customer || !destination) {
      notify("Customer and destination are required");
      return;
    }
    const baseAmount = Math.max(0, Number(bookingEditForm.amount) || 0);
    const parsedEditCharges = parseChargeInputs(bookingEditForm.charges);
    const editChargeSummary = calculateChargeSummary(baseAmount, parsedEditCharges);
    const nextAmount = Math.max(latestBooking.paid, editChargeSummary.finalAmount);
    const nextTravellers = Math.max(1, Number(bookingEditForm.travellers) || 1);
    const nextTravelDate = bookingEditForm.travelDate
      ? tripDateLabel(bookingEditForm.travelDate)
      : latestBooking.travelDate;
    const nextStatus = deriveBookingStatus(
      nextAmount,
      latestBooking.paid,
      bookingEditForm.isClosed,
    );
    const amountDelta = nextAmount - latestBooking.amount;

    setBookings((current) =>
      current.map((item) => {
        if (item.id !== editingBooking.id) return item;
        const { charges: _prevCharges, ...bookingWithoutCharges } = item;
        return {
          ...bookingWithoutCharges,
          customer,
          initials: initials(customer),
          destination,
          travelDate: nextTravelDate,
          travellers: nextTravellers,
          amount: nextAmount,
          ...(editChargeSummary.hasAnyCharge ? { charges: parsedEditCharges } : {}),
          status: nextStatus,
          ...(bookingEditForm.isClosed ? { closedAt: item.closedAt ?? todayLabel() } : {}),
        };
      }),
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
        current.map((quote) => {
          if (quote.id !== editingBooking.quoteId) return quote;
          const { charges: _prevQuoteCharges, ...quoteWithoutCharges } = quote;
          return {
            ...quoteWithoutCharges,
            customerName: customer,
            destination,
            travelDate: nextTravelDate,
            travellers: nextTravellers,
            sellingPrice: nextAmount,
            ...(editChargeSummary.hasAnyCharge ? { charges: parsedEditCharges } : {}),
          };
        }),
      );
    }

    const updatedId = editingBooking.id;
    closeModal();
    notify(`Booking ${updatedId} updated`);
  };

  const openNewQuoteModal = (preselectedPackage?: TravelPackage) => {
    setJourneyStepOverride(null);
    setQuoteTargetLeadId(null);
    setQuoteMoveToProposalSentLeadId(null);
    setNewQuotePackageId(preselectedPackage?.id ?? "");
    setNewQuoteGroupTripId("");
    setNewQuoteInitialMode("package");
    setModal("quoteCreate");
  };

  const openQuoteForLead = (lead: Lead, options?: { moveToProposalSent?: boolean }) => {
    setJourneyStepOverride(null);
    setNewQuotePackageId(lead.packageId ?? "");
    setNewQuoteGroupTripId(lead.groupTripId ?? "");
    setNewQuoteInitialMode(lead.groupTripId ? "group" : "package");
    setQuoteTargetLeadId(lead.id);
    setQuoteMoveToProposalSentLeadId(options?.moveToProposalSent ? lead.id : null);
    setModal("quoteCreate");
  };

  const openGroupTripQuoteModal = (trip: GroupTrip, lead?: Lead) => {
    setJourneyStepOverride(null);
    setQuoteTargetLeadId(lead?.id ?? null);
    setQuoteMoveToProposalSentLeadId(lead && lead.status !== "Won" ? lead.id : null);
    setNewQuotePackageId(trip.packageId ?? "");
    setNewQuoteGroupTripId(trip.id);
    setNewQuoteInitialMode("group");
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
    const prefillLead = prefill?.leadId
      ? leads.find((item) => item.id === prefill.leadId)
      : undefined;
    const prefillDest =
      prefillLead?.vendorSelection?.country ?? linkedPkg?.country ?? prefill?.destination;
    if (linkedPkg) {
      chooseDestination(prefillDest || linkedPkg.country);
      if (linkedPkg.itinerary && linkedPkg.itinerary.length > 0) {
        setItinerary(
          linkedPkg.itinerary.map((day) => ({
            ...day,
            slots: day.slots.map((slot) => ({ ...slot })),
          })),
        );
      }
    } else if (prefillDest) {
      const matched = dbDestinations.find(
        (destination) =>
          destination.country.toLowerCase() === prefillDest.toLowerCase() ||
          destination.city.toLowerCase() === prefillDest.toLowerCase(),
      );
      chooseDestination(matched ?? prefillDest);
    }
    const leadDepIso = toIsoDateInput(prefillLead?.travelDate ?? "");
    const leadRetIso = toIsoDateInput(prefillLead?.returnDate ?? "");
    const resolvedDepIso = leadDepIso || todayIsoDate();
    setTravelDate(resolvedDepIso);
    if (leadDepIso && leadRetIso) {
      const diff = diffDaysBetweenIsoDates(leadDepIso, leadRetIso);
      const nextNights = diff !== null ? Math.max(0, diff) : (linkedPkg?.nights ?? prefillLead?.nights ?? 1);
      setTripNights(nextNights);
      setTripDays(nextNights + 1);
      setTripReturnDate(leadRetIso);
    } else if (linkedPkg) {
      const nextNights = Math.max(0, linkedPkg.nights ?? 1);
      setTripDays(Math.max(1, linkedPkg.days || nextNights + 1));
      setTripNights(nextNights);
      setTripReturnDate(addDaysToIsoDate(resolvedDepIso, nextNights));
    } else if (prefillLead?.nights !== undefined) {
      const nextNights = Math.max(0, prefillLead.nights);
      setTripNights(nextNights);
      setTripDays(nextNights + 1);
      setTripReturnDate(addDaysToIsoDate(resolvedDepIso, nextNights));
    }
    if (prefill?.customerName) setTravellerName(prefill.customerName);
    if (prefill?.email) setTravellerEmail(prefill.email);
    if (prefill?.phone) setTravellerPhone(prefill.phone);
    const nextAdults =
      prefill?.adults ??
      prefillLead?.adults ??
      Math.max(1, prefill?.travellers || prefillLead?.travellers || 1);
    const nextChildren = prefill?.children ?? prefillLead?.children ?? 0;
    setTripAdults(nextAdults);
    setTripChildren(nextChildren);
    if (prefill?.travellers) setTravellers(Math.max(1, prefill.travellers));
    const resolvedVendorId = prefill?.vendorId ?? prefillLead?.vendorSelection?.vendorId;
    const resolvedVendor = resolvedVendorId
      ? vendors.find((item) => item.id === resolvedVendorId)
      : undefined;
    if (resolvedVendor) {
      const sel = prefillLead?.vendorSelection;
      const baseRates = getVendorAdultChildRates(resolvedVendor);
      const effectiveAdultRate =
        sel && sel.vendorId === resolvedVendor.id && Number.isFinite(sel.adultRate)
          ? Math.max(0, sel.adultRate)
          : baseRates.adultRate;
      const effectiveChildRate =
        sel && sel.vendorId === resolvedVendor.id && Number.isFinite(sel.childRate)
          ? Math.max(0, sel.childRate)
          : baseRates.childRate;
      setTripAdultRateOverride(
        sel && sel.vendorId === resolvedVendor.id ? effectiveAdultRate : undefined,
      );
      setTripChildRateOverride(
        sel && sel.vendorId === resolvedVendor.id ? effectiveChildRate : undefined,
      );
      const bd = sel
        ? calculateVendorPricingBreakdown({
            vendorId: resolvedVendor.id,
            vendorName: resolvedVendor.name,
            vendorCompany: resolvedVendor.company,
            country: sel.country || resolvedVendor.country,
            currency: resolvedVendor.currency,
            exchangeRate: sel.exchangeRate,
            adults: nextAdults,
            children: nextChildren,
            adultRate: effectiveAdultRate,
            childRate: effectiveChildRate,
            commissionType: sel.commissionType,
            commissionValue: sel.commissionValue,
          })
        : null;
      applyVendorToTripBuilder(resolvedVendor, {
        country: sel?.country || resolvedVendor.country,
        ...(sel?.exchangeRate ? { exchangeRate: sel.exchangeRate } : {}),
        ...(bd ? { commissionInr: bd.commissionInr } : {}),
        fallbackPkg: linkedPkg,
      });
    }
    if (prefill?.travelDate) setTravelDate(prefill.travelDate);
    if (prefill?.tripTitle) setTripTitle(prefill.tripTitle);
    if (prefill?.sellingPrice !== undefined) setSellingPrice(prefill.sellingPrice);
    const pendingMoveLeadId =
      prefill?.leadId && quoteMoveToProposalSentLeadId === prefill.leadId
        ? quoteMoveToProposalSentLeadId
        : null;
    const nextTargetLeadId = prefill?.leadId ?? (prefill ? quoteTargetLeadId : null);
    setWonConversionTarget(null);
    setJourneyReturnAnchor(null);
    setJourneyStepOverride(null);
    setViewInlineForm(null);
    setInlineQuotePreview(false);
    setQuoteTargetLeadId(nextTargetLeadId);
    setQuoteMoveToProposalSentLeadId(pendingMoveLeadId);
    setModal("tripBuilder");
  };

  const switchTripBuilderToQuoteMode = (targetMode: "package" | "group") => {
    setNewQuoteInitialMode(targetMode);
    setInlineQuotePreview(false);
    if (viewInlineForm === "tripBuilder") {
      setViewInlineForm("quoteCreate");
      return;
    }
    if (activeLeadId) {
      setQuoteTargetLeadId(activeLeadId);
    }
    setModal("quoteCreate");
  };

  const createQuickCustomer = (newCustomer: Customer) => {
    const newDigits = normalizePhoneDigits(newCustomer.phone);
    setCustomers((current) => {
      const duplicate = current.some(
        (item) =>
          item.id === newCustomer.id ||
          (newDigits.length >= 7 && normalizePhoneDigits(item.phone) === newDigits),
      );
      if (duplicate) return current;
      return [newCustomer, ...current];
    });
    notify(`Client ${newCustomer.name} (${newCustomer.id}) added`);
  };

  const savePackageQuote = (
    payload: NewPackageQuotePayload,
    options?: { stayInWonModal?: boolean },
  ) => {
    const targetLeadId = payload.leadId || quoteTargetLeadId || undefined;
    const existingLead = targetLeadId ? leads.find((item) => item.id === targetLeadId) : undefined;
    const canReuseLead = Boolean(existingLead && existingLead.status !== "Won");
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

    let movedLeadToProposalSent = false;
    if (!canReuseLead) {
      const matchedCustomerId =
        payload.customerId ||
        findMatchingCustomer(customers, {
          phone: payload.phone,
          email: payload.email,
          name: payload.customerName,
        })?.id;
      const newLead: Lead = {
        id: leadId,
        name: payload.customerName,
        email: payload.email,
        phone: payload.phone,
        destination: payload.destination,
        ...(payload.packageId ? { packageId: payload.packageId } : {}),
        ...(payload.groupTripId
          ? { groupTripId: payload.groupTripId, tripType: "Group Tour" }
          : {}),
        ...(payload.roomPreference ? { roomPreference: payload.roomPreference } : {}),
        ...(matchedCustomerId ? { customerId: matchedCustomerId } : {}),
        budget: payload.sellingPrice,
        travellers: payload.travellers,
        ...(payload.adults !== undefined ? { adults: payload.adults } : {}),
        ...(payload.children !== undefined ? { children: payload.children } : {}),
        source: "Walk-in",
        status: payload.status === "Sent" ? "Proposal sent" : "New",
        notes: payload.notes || "Created from quote form.",
        createdAt: todayLabel(),
        followUp: "—",
        quoteId,
      };
      setLeads((current) => [newLead, ...current]);
    } else {
      const shouldMoveToProposalSent = Boolean(
        payload.status === "Sent" &&
        existingLead &&
        existingLead.status !== "Won" &&
        (quoteMoveToProposalSentLeadId === leadId ||
          existingLead.status === "New" ||
          existingLead.status === "Contacted"),
      );
      movedLeadToProposalSent = shouldMoveToProposalSent;
      setLeads((current) =>
        current.map((lead) => {
          if (lead.id !== leadId) return lead;
          const { lostReason: _clearedLostReason, ...leadRest } = lead;
          const nextStatus: LeadStatus = shouldMoveToProposalSent ? "Proposal sent" : lead.status;
          return {
            ...(shouldMoveToProposalSent && lead.status === "Lost" ? leadRest : lead),
            quoteId: lead.quoteId ?? quoteId,
            ...(payload.packageId ? { packageId: payload.packageId } : {}),
            ...(payload.groupTripId ? { groupTripId: payload.groupTripId } : {}),
            ...(payload.roomPreference ? { roomPreference: payload.roomPreference } : {}),
            ...(payload.sellingPrice > 0 ? { budget: payload.sellingPrice } : {}),
            status: nextStatus,
          };
        }),
      );
      if (editingLead?.id === leadId) {
        setEditingLead((current) => {
          if (!current || current.id !== leadId) return current;
          const { lostReason: _cleared, ...rest } = current;
          return {
            ...(shouldMoveToProposalSent && current.status === "Lost" ? rest : current),
            quoteId: current.quoteId ?? quoteId,
            ...(payload.packageId ? { packageId: payload.packageId } : {}),
            ...(payload.sellingPrice > 0 ? { budget: payload.sellingPrice } : {}),
            status: shouldMoveToProposalSent ? "Proposal sent" : current.status,
          };
        });
        setLeadForm((current) => ({
          ...current,
          ...(shouldMoveToProposalSent ? { status: "Proposal sent" } : {}),
          ...(shouldMoveToProposalSent && editingLead.status === "Lost" ? { lostReason: "" } : {}),
          ...(payload.packageId ? { packageId: payload.packageId } : {}),
          ...(payload.sellingPrice > 0 ? { budget: String(payload.sellingPrice) } : {}),
        }));
      }
    }

    const linkedPkg = payload.packageId
      ? packages.find((item) => item.id === payload.packageId)
      : undefined;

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
        (payload.groupTripId
          ? `Quoted for group batch ${payload.groupTripId}.`
          : payload.packageId
            ? `Quoted from package ${payload.packageId}.`
            : payload.status === "Sent"
              ? "Proposal sent to client."
              : "Draft quote created."),
      createdAt: todayLabel(),
      ...(payload.packageId ? { packageId: payload.packageId } : {}),
      ...(payload.vendorId ? { vendorId: payload.vendorId } : {}),
      ...(payload.adults !== undefined ? { adults: payload.adults } : {}),
      ...(payload.children !== undefined ? { children: payload.children } : {}),
      ...(payload.serviceCharge !== undefined && payload.serviceCharge > 0
        ? { serviceCharge: payload.serviceCharge }
        : {}),
      ...(payload.charges ? { charges: payload.charges } : {}),
      ...(payload.vendorPricing ? { vendorPricing: payload.vendorPricing } : {}),
      ...(payload.quoteKind
        ? { quoteKind: payload.quoteKind }
        : payload.groupTripId
          ? { quoteKind: "group" as const }
          : payload.packageId
            ? { quoteKind: "package" as const }
            : { quoteKind: "custom" as const }),
      ...(payload.groupTripId ? { groupTripId: payload.groupTripId } : {}),
      ...(payload.roomPreference ? { roomPreference: payload.roomPreference } : {}),
      ...(payload.pricePerPerson !== undefined && payload.pricePerPerson > 0
        ? { pricePerPerson: payload.pricePerPerson }
        : {}),
      ...(payload.tokenAmount !== undefined && payload.tokenAmount > 0
        ? { tokenAmount: payload.tokenAmount }
        : {}),
      ...(linkedPkg
        ? {
            days: linkedPkg.days,
            nights: linkedPkg.nights,
          }
        : {}),
      ...(linkedPkg?.itinerary && linkedPkg.itinerary.length > 0
        ? {
            itinerary: linkedPkg.itinerary.map((day) => ({
              ...day,
              slots: day.slots.map((slot) => ({ ...slot })),
            })),
          }
        : {}),
    };

    setQuotes((current) => [newQuote, ...current]);
    setQuoteMoveToProposalSentLeadId(null);
    if (options?.stayInWonModal) {
      notify(
        payload.status === "Sent"
          ? `Quote ${quoteId} created — click Convert to Trip to book & move to Won`
          : `Draft quote ${quoteId} created — click Convert to Trip to book & move to Won`,
      );
      return;
    }
    if (activeJourneyConfig && viewInlineForm === "quoteCreate") {
      setViewInlineForm(null);
      setJourneyStepOverride("quote");
    } else {
      closeModal();
    }
    notify(
      payload.status === "Sent"
        ? movedLeadToProposalSent
          ? `Quote ${quoteId} sent · lead moved to Proposal sent`
          : `Quote ${quoteId} sent`
        : `Draft quote ${quoteId} created`,
    );
  };

  const openEditQuote = (quote: Quote) => {
    setJourneyStepOverride(null);
    setEditingQuote(quote);
    setModal("quoteEdit");
  };

  const saveQuoteEdit = (payload: NewPackageQuotePayload) => {
    if (!editingQuote) return;

    const latestQuote = quotes.find((item) => item.id === editingQuote.id) ?? editingQuote;
    const {
      groupTripId: _prevBatchId,
      roomPreference: _prevRoomPref,
      pricePerPerson: _prevPerPerson,
      tokenAmount: _prevToken,
      packageId: _prevPackageId,
      vendorId: _prevVendorId,
      vendorPricing: _prevVendorPricing,
      serviceCharge: _prevServiceCharge,
      charges: _prevCharges,
      adults: _prevAdults,
      children: _prevChildren,
      ...quoteWithoutOptionalFields
    } = latestQuote;

    const linkedPkg = payload.packageId
      ? packages.find((item) => item.id === payload.packageId)
      : undefined;

    const updatedQuote: Quote = {
      ...quoteWithoutOptionalFields,
      leadId: payload.leadId ?? latestQuote.leadId,
      tripTitle: payload.tripTitle,
      customerName: payload.customerName,
      email: payload.email,
      phone: payload.phone,
      destination: payload.destination,
      travelDate: payload.travelDate ? tripDateLabel(payload.travelDate) : latestQuote.travelDate,
      travellers: payload.travellers,
      sellingPrice: payload.sellingPrice,
      costTotal: payload.costTotal,
      status: payload.status,
      notes: payload.notes,
      ...(payload.quoteKind ? { quoteKind: payload.quoteKind } : {}),
      ...(payload.packageId ? { packageId: payload.packageId } : {}),
      ...(payload.vendorId ? { vendorId: payload.vendorId } : {}),
      ...(payload.adults !== undefined ? { adults: payload.adults } : {}),
      ...(payload.children !== undefined ? { children: payload.children } : {}),
      ...(payload.serviceCharge !== undefined && payload.serviceCharge > 0
        ? { serviceCharge: payload.serviceCharge }
        : {}),
      ...(payload.charges ? { charges: payload.charges } : {}),
      ...(payload.vendorPricing ? { vendorPricing: payload.vendorPricing } : {}),
      ...(payload.groupTripId
        ? {
            groupTripId: payload.groupTripId,
            roomPreference: payload.roomPreference ?? "Twin Sharing",
            ...(payload.pricePerPerson !== undefined && payload.pricePerPerson > 0
              ? { pricePerPerson: payload.pricePerPerson }
              : {}),
            ...(payload.tokenAmount !== undefined && payload.tokenAmount > 0
              ? { tokenAmount: payload.tokenAmount }
              : {}),
          }
        : {}),
      ...(payload.quoteKind !== "custom" && linkedPkg?.itinerary?.length
        ? {
            days: linkedPkg.days,
            nights: linkedPkg.nights,
            itinerary: linkedPkg.itinerary.map((day) => ({
              ...day,
              slots: day.slots.map((slot) => ({ ...slot })),
            })),
          }
        : !latestQuote.itinerary?.length && linkedPkg?.itinerary?.length
          ? {
              days: linkedPkg.days,
              nights: linkedPkg.nights,
              itinerary: linkedPkg.itinerary.map((day) => ({
                ...day,
                slots: day.slots.map((slot) => ({ ...slot })),
              })),
            }
          : {}),
    };

    const nextQuotes = quotes.map((item) => (item.id === editingQuote.id ? updatedQuote : item));
    setQuotes(nextQuotes);

    const shouldUpdateLeadBudget =
      updatedQuote.status !== "Declined" &&
      (updatedQuote.sellingPrice > 0 || updatedQuote.sellingPrice !== latestQuote.sellingPrice);

    const syncEditedQuoteToLead = (lead: Lead): Lead => {
      const isLinked = lead.id === updatedQuote.leadId || lead.quoteId === updatedQuote.id;
      if (!isLinked) return lead;
      const allowBudgetSync =
        shouldUpdateLeadBudget && (lead.status !== "Won" || lead.quoteId === updatedQuote.id);
      const shouldPromote =
        updatedQuote.status === "Sent" &&
        (lead.status === "New" || lead.status === "Contacted");
      return {
        ...lead,
        quoteId: lead.quoteId ?? updatedQuote.id,
        ...(payload.packageId ? { packageId: payload.packageId } : {}),
        ...(payload.groupTripId ? { groupTripId: payload.groupTripId } : {}),
        ...(payload.roomPreference ? { roomPreference: payload.roomPreference } : {}),
        ...(allowBudgetSync ? { budget: updatedQuote.sellingPrice } : {}),
        ...(shouldPromote ? { status: "Proposal sent" as LeadStatus } : {}),
      };
    };

    const nextLeads = leads.map(syncEditedQuoteToLead);
    setLeads(nextLeads);

    if (
      editingLead &&
      (editingLead.id === updatedQuote.leadId || editingLead.quoteId === updatedQuote.id)
    ) {
      const nextEditingLead = syncEditedQuoteToLead(editingLead);
      setEditingLead(nextEditingLead);
      setLeadForm((current) => ({
        ...current,
        status: nextEditingLead.status,
        ...(nextEditingLead.packageId ? { packageId: nextEditingLead.packageId } : {}),
        ...(nextEditingLead.budget !== editingLead.budget
          ? { budget: nextEditingLead.budget > 0 ? String(nextEditingLead.budget) : "" }
          : {}),
      }));
    }

    const updatedId = editingQuote.id;
    closeModalWithOverrides({ leads: nextLeads, quotes: nextQuotes });
    notify(`Quote ${updatedId} updated`);
  };

  const openNewDestination = () => {
    setPlaceForm(createEmptyPlaceForm());
    setModal("destinationCreate");
  };

  const openEditDestination = (destination: Destination) => {
    const linkedPackages = packages.filter(
      (pkg) => pkg.country.trim().toLowerCase() === destination.country.trim().toLowerCase(),
    );
    setPlaceForm(destinationToPlaceForm(destination, linkedPackages));
    setModal("destinationEdit");
  };

  const savePlaceForm = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextCountry = placeForm.country.trim();
    const nextCity = placeForm.city.trim() || nextCountry;
    if (!nextCountry) {
      notify("Destination name is required");
      return;
    }

    if (modal === "destinationCreate") {
      const exists = dbDestinations.some(
        (item) => item.country.trim().toLowerCase() === nextCountry.toLowerCase(),
      );
      if (exists) {
        notify(`${nextCountry} is already in Places`);
        return;
      }
      const nightsCount = Math.max(1, Number(placeForm.nights) || 4);
      const startingRate = Math.max(0, Number(placeForm.price) || 0);
      const starterTitle = placeForm.starterTitle.trim() || `${nextCity} Escape`;
      const newPkg: TravelPackage = {
        id: nextScopedId(
          "PK",
          packages.map((item) => item.id),
          3,
        ),
        country: nextCountry,
        title: starterTitle,
        nights: nightsCount,
        days: nightsCount + 1,
        price: startingRate,
        bookings: 0,
        status: "Draft",
        image: packageImageFromKey(undefined, nextCountry),
        inclusions: ["4-Star Stay", "Breakfast", "Airport Transfers"],
        ...(placeForm.notes.trim() ? { notes: placeForm.notes.trim() } : {}),
      };
      setPackages((current) => [newPkg, ...current]);
      setPlaceCityOverrides((current) => ({
        ...current,
        [nextCountry.toLowerCase()]: nextCity,
      }));
      setSelectedCountry(nextCountry);
      setModal(null);
      notify(`Place ${nextCity} (${nextCountry}) added`);
      return;
    }

    const orig = placeForm.originalCountry.trim().toLowerCase();
    if (!orig) {
      notify("Destination name is required");
      return;
    }

    setPlaceCityOverrides((current) => {
      const next = { ...current };
      delete next[orig];
      if (placeForm.city.trim() && placeForm.city.trim().toLowerCase() !== orig) {
        next[nextCountry.toLowerCase()] = nextCity;
      }
      return next;
    });

    const nextNights = Math.max(1, Number(placeForm.nights) || 1);
    const nextPrice = Math.max(0, Number(placeForm.price) || 0);
    const nextTitle = placeForm.starterTitle.trim();
    const nextNotes = placeForm.notes.trim();

    setPackages((current) => {
      const primaryIdx = current.findIndex((pkg) => pkg.country.trim().toLowerCase() === orig);
      return current.map((pkg, idx) => {
        if (pkg.country.trim().toLowerCase() !== orig) return pkg;
        const isPrimary = idx === primaryIdx;
        return {
          ...pkg,
          country: nextCountry,
          image: packageImageFromKey(undefined, nextCountry),
          ...(isPrimary && nextTitle ? { title: nextTitle } : {}),
          ...(isPrimary && placeForm.nights.trim()
            ? { nights: nextNights, days: nextNights + 1 }
            : {}),
          ...(isPrimary && placeForm.price.trim() ? { price: nextPrice } : {}),
          ...(isPrimary && nextNotes ? { notes: nextNotes } : {}),
        };
      });
    });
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

  const openNewReport = () => {
    setEditingReport(null);
    setReportForm(createEmptyReportForm());
    setModal("report");
  };

  const openEditReport = (report: DeskReport) => {
    setEditingReport(report);
    setReportForm(reportToFormState(report));
    setModal("report");
  };

  const saveReport = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const title = reportForm.title.trim();
    if (!title) {
      notify("Report title is required");
      return;
    }

    const updated: DeskReport = {
      id:
        editingReport?.id ??
        nextScopedId(
          "RP",
          reports.map((item) => item.id),
          3,
        ),
      title,
      category: reportForm.category,
      dateRange: reportForm.dateRange,
      destination: reportForm.destination || "All Destinations",
      status: reportForm.status,
      metrics: reportForm.metrics.length > 0 ? reportForm.metrics : ["Gross Bookings Revenue"],
      notes: reportForm.notes.trim(),
      createdAt: editingReport?.createdAt ?? todayLabel(),
    };

    setReports((current) =>
      editingReport
        ? current.map((item) => (item.id === editingReport.id ? updated : item))
        : [updated, ...current],
    );
    setEditingReport(null);
    setModal(null);
    notify(editingReport ? `Report ${updated.id} updated` : `Report ${updated.id} created`);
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
        let movedBackToProposalLeadName: string | null = null;
        if (result.deletedBookings.length > 0) {
          const deletedBooking = result.deletedBookings[0]!;
          const nextQuotes = quotes.map((quote) => {
            if (quote.bookingId !== deleteTarget.id) return quote;
            const { bookingId: _removed, ...rest } = quote;
            return {
              ...rest,
              status: quote.status === "Accepted" ? ("Sent" as QuoteStatus) : quote.status,
            };
          });
          const quoteIdsLinkedToDeleted = new Set(
            quotes
              .filter(
                (quote) =>
                  quote.bookingId === deleteTarget.id ||
                  (Boolean(deletedBooking.quoteId) && quote.id === deletedBooking.quoteId),
              )
              .map((quote) => quote.id),
          );
          const leadIdsFromDeletedQuotes = new Set(
            quotes
              .filter((quote) => quoteIdsLinkedToDeleted.has(quote.id) && Boolean(quote.leadId))
              .map((quote) => quote.leadId),
          );

          const deletedBookingIds = new Set([deleteTarget.id]);
          const deletedPaymentIds = new Set(
            payments
              .filter((payment) => deletedBookingIds.has(payment.bookingId))
              .map((payment) => payment.id),
          );
          setPayments(result.payments);
          setAccounts(result.accounts);
          setAccountTransactions(result.accountTransactions);
          setCustomers(result.customers);
          setBookings(result.bookings);
          setIncomes((current) =>
            unlinkIncomesForDeletedBookings({
              deletedBookingIds,
              deletedPaymentIds,
              incomes: current,
            }),
          );
          setQuotes(nextQuotes);
          setGroupTrips((current) =>
            current.map((trip) => {
              const hasMember = trip.members.some((member) => member.bookingId === deleteTarget.id);
              if (!hasMember) return trip;
              const nextTrip: GroupTrip = {
                ...trip,
                members: trip.members.filter((member) => member.bookingId !== deleteTarget.id),
              };
              return { ...nextTrip, status: deriveGroupTripStatus(nextTrip) };
            }),
          );
          setLeads((current) =>
            current.map((lead) => {
              const wasLinkedToDeleted =
                lead.bookingId === deleteTarget.id ||
                deletedBooking.leadId === lead.id ||
                leadIdsFromDeletedQuotes.has(lead.id) ||
                Boolean(lead.quoteId && quoteIdsLinkedToDeleted.has(lead.quoteId));
              if (!wasLinkedToDeleted) return lead;

              const leadQuoteIds = new Set(
                nextQuotes
                  .filter(
                    (quote) =>
                      quote.leadId === lead.id ||
                      (Boolean(lead.quoteId) && quote.id === lead.quoteId),
                  )
                  .map((quote) => quote.id),
              );
              const remainingBookingsForLead = result.bookings.filter(
                (booking) =>
                  booking.leadId === lead.id ||
                  (Boolean(lead.bookingId) &&
                    lead.bookingId !== deleteTarget.id &&
                    booking.id === lead.bookingId) ||
                  Boolean(booking.quoteId && leadQuoteIds.has(booking.quoteId)),
              );

              if (remainingBookingsForLead.length > 0) {
                return {
                  ...lead,
                  bookingId:
                    lead.bookingId && lead.bookingId !== deleteTarget.id
                      ? lead.bookingId
                      : remainingBookingsForLead[0]!.id,
                };
              }

              const { bookingId: _removed, ...rest } = lead;
              if (lead.status === "Won") {
                const nextStage: LeadStatus = leadQuoteIds.size > 0 ? "Proposal sent" : "Contacted";
                movedBackToProposalLeadName = lead.name;
                return {
                  ...rest,
                  status: nextStage,
                };
              }
              return rest;
            }),
          );
        }
        notify(
          movedBackToProposalLeadName
            ? `Booking ${deleteTarget.id} deleted · ${movedBackToProposalLeadName} moved to Proposal sent`
            : `Booking ${deleteTarget.id} deleted`,
        );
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
        const deletedQuote = quotes.find((item) => item.id === deleteTarget.id);
        const remainingQuotes = quotes.filter((item) => item.id !== deleteTarget.id);
        let movedBackToContactedLeadName: string | null = null;
        const revertedLeadIds = new Set<string>();

        setQuotes(remainingQuotes);
        setLeads((current) =>
          current.map((lead) => {
            const wasLinkedToDeleted =
              lead.quoteId === deleteTarget.id || deletedQuote?.leadId === lead.id;
            if (!wasLinkedToDeleted) return lead;

            const remainingQuotesForLead = remainingQuotes.filter(
              (quote) =>
                quote.leadId === lead.id ||
                (Boolean(lead.quoteId) &&
                  lead.quoteId !== deleteTarget.id &&
                  quote.id === lead.quoteId),
            );
            if (remainingQuotesForLead.length > 0) {
              return {
                ...lead,
                quoteId:
                  lead.quoteId && lead.quoteId !== deleteTarget.id
                    ? lead.quoteId
                    : remainingQuotesForLead[0]!.id,
              };
            }

            const { quoteId: _qid, ...rest } = lead;
            const hasLinkedBooking = Boolean(
              (lead.bookingId && bookings.some((booking) => booking.id === lead.bookingId)) ||
              bookings.some(
                (booking) => booking.leadId === lead.id || booking.quoteId === deleteTarget.id,
              ),
            );
            if (getPipelineColumn(lead.status) === "Proposal sent" && !hasLinkedBooking) {
              movedBackToContactedLeadName = lead.name;
              revertedLeadIds.add(lead.id);
              return {
                ...rest,
                status: "Contacted" as LeadStatus,
              };
            }
            return rest;
          }),
        );
        if (revertedLeadIds.size > 0) {
          setEditingLead((current) => {
            if (!current || !revertedLeadIds.has(current.id)) return current;
            const { quoteId: _qid, ...rest } = current;
            return { ...rest, status: "Contacted" as LeadStatus };
          });
          if (editingLead && revertedLeadIds.has(editingLead.id)) {
            setLeadForm((current) => ({ ...current, status: "Contacted" }));
          }
        }
        if (activeQuoteId === deleteTarget.id) setActiveQuoteId(null);
        notify(
          movedBackToContactedLeadName
            ? `Quote ${deleteTarget.id} deleted · ${movedBackToContactedLeadName} moved to Contacted`
            : `Quote ${deleteTarget.id} deleted`,
        );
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
      case "expense": {
        deleteExpenseRecord(deleteTarget.id);
        break;
      }
      case "income": {
        deleteIncomeRecord(deleteTarget.id);
        break;
      }
      case "report": {
        setReports((current) => current.filter((item) => item.id !== deleteTarget.id));
        notify(`Report ${deleteTarget.label} deleted`);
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
      case "user": {
        if (deleteTarget.id === DEFAULT_ADMIN_USER.id || deleteTarget.id === currentUser?.id) {
          notify("Cannot delete active primary administrator");
          break;
        }
        setUsers((current) => current.filter((item) => item.id !== deleteTarget.id));
        notify(`User ${deleteTarget.label} deleted`);
        break;
      }
    }

    setDeleteTarget(null);
    if (modal === "confirmDelete") {
      setModal(null);
    }
  };

  const getLinkedQuoteAndBookingIds = (targetLead: Lead) => {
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
    return { linkedBookingIds, linkedQuoteIds };
  };

  const requestWonToLost = (leadId: string, leadOverrides?: Lead, closeEditModal = false) => {
    const targetLead = leadOverrides ?? leads.find((item) => item.id === leadId);
    if (!targetLead) return;
    const { linkedBookingIds, linkedQuoteIds } = getLinkedQuoteAndBookingIds(targetLead);
    setConfirmAction({
      kind: "wonToLost",
      leadId,
      leadName: targetLead.name,
      ...(leadOverrides ? { leadOverrides } : {}),
      ...(closeEditModal ? { closeEditModal } : {}),
      quoteCount: linkedQuoteIds.size,
      bookingCount: linkedBookingIds.size,
    });
  };

  const reverseLeadToLost = (leadId: string, leadOverrides?: Lead) => {
    const targetLead = leadOverrides ?? leads.find((item) => item.id === leadId);
    if (!targetLead) return;

    const { linkedBookingIds, linkedQuoteIds } = getLinkedQuoteAndBookingIds(targetLead);

    if (linkedQuoteIds.size > 0) {
      setQuotes((current) => current.filter((quote) => !linkedQuoteIds.has(quote.id)));
      if (activeQuoteId && linkedQuoteIds.has(activeQuoteId)) {
        setActiveQuoteId(null);
      }
    }

    if (linkedBookingIds.size > 0) {
      const deletedPaymentIds = new Set(
        payments
          .filter((payment) => linkedBookingIds.has(payment.bookingId))
          .map((payment) => payment.id),
      );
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
      setIncomes((current) =>
        unlinkIncomesForDeletedBookings({
          deletedBookingIds: linkedBookingIds,
          deletedPaymentIds,
          incomes: current,
        }),
      );
      setGroupTrips((current) =>
        current.map((trip) => {
          const hasMember = trip.members.some((member) =>
            Boolean(member.bookingId && linkedBookingIds.has(member.bookingId)),
          );
          if (!hasMember) return trip;
          const nextTrip: GroupTrip = {
            ...trip,
            members: trip.members.filter(
              (member) => !(member.bookingId && linkedBookingIds.has(member.bookingId)),
            ),
          };
          return { ...nextTrip, status: deriveGroupTripStatus(nextTrip) };
        }),
      );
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

  const convertLeadToWonBooking = (
    leadId: string,
    leadOverrides?: Lead,
    sourceStatus?: LeadStatus,
  ): boolean => {
    const existingLead = leads.find((item) => item.id === leadId);
    const targetLead = leadOverrides ?? existingLead;
    if (!targetLead) return false;

    const currentCol = getPipelineColumn(sourceStatus ?? existingLead?.status ?? targetLead.status);
    if (currentCol !== "Proposal sent") {
      notify(
        currentCol === "Lost"
          ? "Cannot move a Lost lead directly to Won. Move to Proposal sent first to create a quotation."
          : "Move lead to Proposal sent and create a quotation before moving to Won.",
      );
      return false;
    }

    const existingBooking = findBookingForLead(targetLead);
    if (!existingBooking) {
      setWonConversionTarget({ lead: targetLead });
      return false;
    }

    const linkedQuote =
      (existingBooking.quoteId
        ? quotes.find((item) => item.id === existingBooking.quoteId)
        : undefined) ??
      (targetLead.quoteId ? quotes.find((item) => item.id === targetLead.quoteId) : undefined) ??
      quotes.find((item) => item.leadId === targetLead.id && item.status !== "Declined");

    if (
      linkedQuote &&
      (linkedQuote.status !== "Accepted" || linkedQuote.bookingId !== existingBooking.id)
    ) {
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
          ...(existingBooking.customerId && !rest.customerId
            ? { customerId: existingBooking.customerId }
            : {}),
          ...(linkedQuote ? { quoteId: linkedQuote.id } : {}),
          followUp: "—",
        };
      }),
    );
    notify(`Lead ${targetLead.name} won · Booking ${existingBooking.id}`);
    return true;
  };

  const changeLeadStatus = (leadId: string, nextStatus: LeadStatus) => {
    const lead = leads.find((item) => item.id === leadId);
    if (!lead || lead.status === nextStatus) return;

    const currentCol = getPipelineColumn(lead.status);
    const targetCol = getPipelineColumn(nextStatus);

    if (targetCol === "Lost") {
      if (currentCol === "Won") {
        requestWonToLost(leadId);
        return;
      }
      reverseLeadToLost(leadId);
      return;
    }

    if (targetCol === "Won") {
      if (currentCol === "Lost") {
        notify(
          "Cannot move a Lost lead directly to Won. Move to Proposal sent first to create a quotation.",
        );
        return;
      }
      if (currentCol === "New" || currentCol === "Contacted") {
        notify("Move lead to Proposal sent and create a quotation before moving to Won.");
        return;
      }
      convertLeadToWonBooking(leadId);
      return;
    }

    if (currentCol === "Won") {
      notify("Move Won lead to Lost to reverse its quotation and booking first");
      return;
    }

    if (
      targetCol === "Proposal sent" &&
      (currentCol === "New" || currentCol === "Contacted" || currentCol === "Lost") &&
      !hasQuoteForLead(lead)
    ) {
      openQuoteForLead(lead, { moveToProposalSent: true });
      return;
    }

    setLeads((current) =>
      current.map((item) => {
        if (item.id !== leadId) return item;
        if (item.status === "Lost" && nextStatus !== "Lost") {
          const { lostReason: _clearedLostReason, ...rest } = item;
          return { ...rest, status: nextStatus };
        }
        return { ...item, status: nextStatus };
      }),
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
    const lead = leads.find((item) => item.id === leadId);
    if (lead && getPipelineColumn(lead.status) === "Won") {
      requestWonToLost(leadId);
      return;
    }
    reverseLeadToLost(leadId);
  };

  const reorderLeadInColumn = (
    current: Lead[],
    leadId: string,
    column: PipelineColumnKey,
    targetLeadId?: string,
    position: "before" | "after" = "after",
  ): Lead[] => {
    const draggedLead = current.find((item) => item.id === leadId);
    if (!draggedLead) return current;
    if (getPipelineColumn(draggedLead.status) !== column) return current;
    if (targetLeadId && targetLeadId === leadId) return current;

    const remaining = current.filter((item) => item.id !== leadId);

    if (targetLeadId) {
      const targetIndex = remaining.findIndex((item) => item.id === targetLeadId);
      if (targetIndex !== -1) {
        const insertAt = position === "before" ? targetIndex : targetIndex + 1;
        const next = [...remaining];
        next.splice(insertAt, 0, draggedLead);
        return next;
      }
    }

    let lastColIndex = -1;
    for (let index = remaining.length - 1; index >= 0; index -= 1) {
      const item = remaining[index];
      if (item && getPipelineColumn(item.status) === column) {
        lastColIndex = index;
        break;
      }
    }
    const insertAt = lastColIndex === -1 ? remaining.length : lastColIndex + 1;
    const next = [...remaining];
    next.splice(insertAt, 0, draggedLead);
    return next;
  };

  const moveLeadColumn = (
    leadId: string,
    column: PipelineColumnKey,
    options?: { targetLeadId?: string; position?: "before" | "after" },
  ) => {
    const lead = leads.find((item) => item.id === leadId);
    if (!lead) return;
    const currentCol = getPipelineColumn(lead.status);
    if (currentCol === column) {
      setLeads((current) =>
        reorderLeadInColumn(current, leadId, column, options?.targetLeadId, options?.position),
      );
      return;
    }

    if (column === "New") {
      changeLeadStatus(leadId, "New");
    } else if (column === "Contacted") {
      changeLeadStatus(leadId, "Contacted");
    } else if (column === "Proposal sent") {
      changeLeadStatus(leadId, "Proposal sent");
    } else if (column === "Won") {
      changeLeadStatus(leadId, "Won");
    } else if (currentCol === "Won") {
      requestWonToLost(leadId);
    } else {
      reverseLeadToLost(leadId);
    }

    if (options?.targetLeadId) {
      setLeads((current) =>
        reorderLeadInColumn(current, leadId, column, options.targetLeadId, options.position),
      );
    }
  };

  const importLeadsBatch = (imported: Lead[], skipped: number) => {
    if (imported.length === 0) return;
    const normalizedImported = imported.map((item) => {
      if (!isAdmin && currentUser) {
        return {
          ...item,
          assignedTo: currentUser.name,
          assignedUserId: currentUser.id,
          createdByUserId: currentUser.id,
        };
      }
      const matched = resolveAssignedUser(item.assignedTo, users);
      if (matched) {
        return {
          ...item,
          assignedTo: matched.name,
          assignedUserId: matched.id,
        };
      }
      return item;
    });
    setLeads((current) => [...normalizedImported, ...current]);
    setModal(null);
    notify(
      skipped > 0
        ? `Imported ${normalizedImported.length} lead(s) (${skipped} skipped)`
        : `Imported ${normalizedImported.length} lead(s)`,
    );
  };

  const resetTripBuilder = () => {
    const today = todayIsoDate();
    setActiveLeadId(null);
    setActiveQuoteId(null);
    setTravellerName("");
    setTravellerEmail("");
    setTravellerPhone("");
    setTripBookedDate(today);
    setTravelDate(today);
    setTripDays(2);
    setTripNights(1);
    setTripReturnDate(addDaysToIsoDate(today, 1));
    setTravellers(1);
    setTripAdults(1);
    setTripChildren(0);
    setTripAdultRateOverride(undefined);
    setTripChildRateOverride(undefined);
    setTripTitle("");
    setSelectedCountry("");
    setSelectedVendorId("");
    setExpenseBreakdown(emptyExpenseBreakdown());
    setLoadedVendorRateCardInr(0);
    setServiceCharge(0);
    setSellingPrice(undefined);
    setTripCharges(emptyChargeInputs());
    setItinerary([]);
  };

  const openLeadInTripBuilder = (lead: Lead, options?: { inlineInView?: boolean }) => {
    const targetDest = lead.vendorSelection?.country || lead.destination;
    const matched = dbDestinations.find(
      (destination) =>
        destination.country.toLowerCase() === targetDest.toLowerCase() ||
        destination.city.toLowerCase() === targetDest.toLowerCase(),
    );
    const linkedQuote = lead.quoteId ? quotes.find((item) => item.id === lead.quoteId) : null;
    chooseDestination(matched ?? targetDest);
    const nextAdults = lead.adults ?? Math.max(1, lead.travellers || 1);
    const nextChildren = lead.children ?? 0;
    if (lead.vendorSelection?.vendorId) {
      const assignedVendor = vendors.find((item) => item.id === lead.vendorSelection!.vendorId);
      if (assignedVendor) {
        const baseRates = getVendorAdultChildRates(assignedVendor);
        const effectiveAdultRate = Number.isFinite(lead.vendorSelection.adultRate)
          ? Math.max(0, lead.vendorSelection.adultRate)
          : baseRates.adultRate;
        const effectiveChildRate = Number.isFinite(lead.vendorSelection.childRate)
          ? Math.max(0, lead.vendorSelection.childRate)
          : baseRates.childRate;
        setTripAdultRateOverride(effectiveAdultRate);
        setTripChildRateOverride(effectiveChildRate);
        const bd = calculateVendorPricingBreakdown({
          vendorId: assignedVendor.id,
          vendorName: assignedVendor.name,
          vendorCompany: assignedVendor.company,
          country: lead.vendorSelection.country || assignedVendor.country,
          currency: assignedVendor.currency,
          exchangeRate: lead.vendorSelection.exchangeRate,
          adults: nextAdults,
          children: nextChildren,
          adultRate: effectiveAdultRate,
          childRate: effectiveChildRate,
          commissionType: lead.vendorSelection.commissionType,
          commissionValue: lead.vendorSelection.commissionValue,
        });
        applyVendorToTripBuilder(assignedVendor, {
          country: lead.vendorSelection.country || assignedVendor.country,
          exchangeRate: lead.vendorSelection.exchangeRate,
          commissionInr: bd.commissionInr,
        });
      } else {
        setSelectedVendorId(lead.vendorSelection.vendorId);
        setTripAdultRateOverride(lead.vendorSelection.adultRate);
        setTripChildRateOverride(lead.vendorSelection.childRate);
      }
    } else {
      setTripAdultRateOverride(undefined);
      setTripChildRateOverride(undefined);
    }
    setActiveLeadId(lead.status === "Won" || lead.status === "Lost" ? null : lead.id);
    setActiveQuoteId(linkedQuote && linkedQuote.status !== "Accepted" ? linkedQuote.id : null);
    setTravellerName(lead.name);
    setTravellerEmail(lead.email);
    setTravellerPhone(lead.phone);
    setTravellers(lead.travellers);
    setTripAdults(nextAdults);
    setTripChildren(nextChildren);
    const isoTravel = toIsoDateInput(lead.travelDate ?? "");
    const isoReturn = toIsoDateInput(lead.returnDate ?? "");
    const effectiveDep = isoTravel || todayIsoDate();
    setTripBookedDate(todayIsoDate());
    setTravelDate(effectiveDep);
    if (isoTravel && isoReturn) {
      const diff = diffDaysBetweenIsoDates(isoTravel, isoReturn);
      const nextNights = diff !== null ? Math.max(0, diff) : Math.max(0, lead.nights ?? 1);
      setTripNights(nextNights);
      setTripDays(nextNights + 1);
      setTripReturnDate(isoReturn);
    } else if (lead.nights !== undefined) {
      const nextNights = Math.max(0, lead.nights);
      setTripNights(nextNights);
      setTripDays(nextNights + 1);
      setTripReturnDate(addDaysToIsoDate(effectiveDep, nextNights));
    } else {
      setTripDays(2);
      setTripNights(1);
      setTripReturnDate(addDaysToIsoDate(effectiveDep, 1));
    }
    setSellingPrice(undefined);
    setTripTitle(`${matched?.city ?? targetDest} proposal for ${lead.name.split(" ")[0]}`);
    if (options?.inlineInView) {
      setInlineQuotePreview(false);
      setJourneyStepOverride("quote");
      setViewInlineForm("tripBuilder");
    } else {
      setWonConversionTarget(null);
      setJourneyReturnAnchor(null);
      setJourneyStepOverride(null);
      setViewInlineForm(null);
      setInlineQuotePreview(false);
      setModal("tripBuilder");
    }
    notify(`${lead.name} loaded into trip costing`);
  };

  const openQuoteInTripBuilder = (quote: Quote, options?: { inlineInView?: boolean }) => {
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
    setTripAdults(quote.adults ?? lead?.adults ?? Math.max(1, quote.travellers || 1));
    setTripChildren(quote.children ?? lead?.children ?? 0);
    const isoBooked = toIsoDateInput(quote.bookedDate ?? quote.createdAt ?? "");
    setTripBookedDate(isoBooked || todayIsoDate());
    const isoTravel = toIsoDateInput(quote.travelDate ?? "");
    const effectiveDep = isoTravel || todayIsoDate();
    if (isoTravel) setTravelDate(isoTravel);
    const isoReturn = toIsoDateInput(quote.returnDate ?? "");
    const diff = isoTravel && isoReturn ? diffDaysBetweenIsoDates(isoTravel, isoReturn) : null;
    const nextNights =
      quote.nights !== undefined
        ? Math.max(0, quote.nights)
        : diff !== null
          ? Math.max(0, diff)
          : lead?.nights !== undefined
            ? Math.max(0, lead.nights)
            : 1;
    const nextDays =
      quote.days !== undefined ? Math.max(1, quote.days) : Math.max(1, nextNights + 1);
    setTripDays(nextDays);
    setTripNights(nextNights);
    setTripReturnDate(isoReturn || addDaysToIsoDate(effectiveDep, nextNights));
    if (quote.vendorId) setSelectedVendorId(quote.vendorId);
    setTripAdultRateOverride(quote.vendorPricing?.adultRate ?? lead?.vendorSelection?.adultRate);
    setTripChildRateOverride(quote.vendorPricing?.childRate ?? lead?.vendorSelection?.childRate);
    setServiceCharge(quote.serviceCharge ?? quote.vendorPricing?.commissionInr ?? 0);
    if (quote.expenseBreakdown) {
      setExpenseBreakdown({ ...emptyExpenseBreakdown(), ...quote.expenseBreakdown });
      if (quote.vendorPricing) {
        const qVendor = vendors.find((item) => item.id === (quote.vendorId ?? quote.vendorPricing?.vendorId));
        const rc = qVendor ? vendorRateCardToInrBreakdown(qVendor, quote.vendorPricing.exchangeRate) : null;
        setLoadedVendorRateCardInr(rc?.totalInr ?? 0);
      } else {
        setLoadedVendorRateCardInr(0);
      }
    } else if (quote.vendorPricing) {
      const qVendor = vendors.find((item) => item.id === (quote.vendorId ?? quote.vendorPricing?.vendorId));
      const rc = qVendor ? vendorRateCardToInrBreakdown(qVendor, quote.vendorPricing.exchangeRate) : null;
      if (rc && rc.totalInr > 0) {
        setExpenseBreakdown({
          flights: rc.flights,
          hotels: rc.hotels,
          food: rc.food,
          transport: rc.transport,
          activities: rc.activities,
          other: rc.other,
        });
        setLoadedVendorRateCardInr(rc.totalInr);
      } else {
        setExpenseBreakdown(emptyExpenseBreakdown());
        setLoadedVendorRateCardInr(0);
      }
    } else {
      setExpenseBreakdown(
        quote.costTotal > 0
          ? { ...emptyExpenseBreakdown(), other: quote.costTotal }
          : emptyExpenseBreakdown(),
      );
      setLoadedVendorRateCardInr(0);
    }
    setItinerary(
      quote.itinerary ? quote.itinerary.map((day) => ({ ...day, slots: [...day.slots] })) : [],
    );
    setTripCharges(chargesToInputs(quote.charges));
    setSellingPrice(extractBaseAmountFromTotal(quote.sellingPrice, quote.charges));
    setTripTitle(quote.tripTitle);
    if (options?.inlineInView) {
      setInlineQuotePreview(false);
      setJourneyStepOverride("quote");
      setViewInlineForm("tripBuilder");
    } else {
      setWonConversionTarget(null);
      setJourneyReturnAnchor(null);
      setJourneyStepOverride(null);
      setViewInlineForm(null);
      setInlineQuotePreview(false);
      setModal("tripBuilder");
    }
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
      const matchedCustomerId = findMatchingCustomer(customers, {
        phone: travellerPhone.trim(),
        email: travellerEmail.trim(),
        name,
      })?.id;
      const orphanLead: Lead = {
        id: leadId,
        name,
        email: travellerEmail.trim(),
        phone: travellerPhone.trim(),
        destination,
        budget: totals.packageAmount,
        travellers,
        source: "Walk-in",
        status: status === "Sent" ? "Proposal sent" : "New",
        notes: "Created from trip builder.",
        createdAt: todayLabel(),
        followUp: "—",
        ...(matchedCustomerId ? { customerId: matchedCustomerId } : {}),
        ...(attachQuoteIdToOrphanLead ? { quoteId } : {}),
      };
      setLeads((current) => [orphanLead, ...current]);
    }

    const cleanedItinerary = itinerary.map(({ image, ...day }) => ({
      ...day,
      title: day.title.trim(),
      detail: day.detail.trim(),
      ...(image?.trim() ? { image: image.trim() } : {}),
      slots: day.slots.map((slot) => ({
        ...slot,
        ...(slot.title?.trim() ? { title: slot.title.trim() } : { title: "" }),
        activity: slot.activity.trim(),
      })),
    }));
    const bookedDateFormatted = tripBookedDate ? tripDateLabel(tripBookedDate) : "";

    const quotePayload: Quote = {
      id: quoteId,
      leadId,
      customerName: name,
      email: travellerEmail.trim() || (canReuseActiveLead ? activeLead?.email : "") || "",
      phone: travellerPhone.trim() || (canReuseActiveLead ? activeLead?.phone : "") || "",
      destination,
      travellers,
      travelDate: tripDateLabel(travelDate),
      ...(bookedDateFormatted ? { bookedDate: bookedDateFormatted } : {}),
      ...(tripReturnDate ? { returnDate: tripDateLabel(tripReturnDate) } : {}),
      days: Math.max(1, tripDays),
      nights: Math.max(0, tripNights),
      tripTitle: tripTitle || `Trip to ${destination}`,
      sellingPrice: totals.packageAmount,
      costTotal: totals.totalExpenses,
      status,
      notes,
      quoteKind: "custom",
      createdAt:
        bookedDateFormatted ||
        (canReuseActiveQuote ? (activeQuote?.createdAt ?? todayLabel()) : todayLabel()),
      ...(canReuseActiveQuote && activeQuote?.bookingId
        ? { bookingId: activeQuote.bookingId }
        : {}),
      ...(selectedVendorId ? { vendorId: selectedVendorId } : {}),
      adults: tripAdults,
      children: tripChildren,
      ...(tripVendorBreakdown ? { vendorPricing: tripVendorBreakdown } : {}),
      ...(serviceCharge > 0 ? { serviceCharge } : {}),
      ...(tripChargeSummary.hasAnyCharge ? { charges: parsedTripCharges } : {}),
      expenseBreakdown: { ...expenseBreakdown },
      ...(cleanedItinerary.length > 0 ? { itinerary: cleanedItinerary } : {}),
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
    const targetLead = leads.find((item) => item.id === leadId);
    const shouldMoveToProposalSent = Boolean(
      status === "Sent" &&
      targetLead &&
      targetLead.status !== "Won" &&
      (quoteMoveToProposalSentLeadId === leadId ||
        targetLead.status === "New" ||
        targetLead.status === "Contacted"),
    );
    setLeads((current) =>
      current.map((lead) => {
        if (lead.id !== leadId) return lead;
        const { lostReason: _clearedLostReason, ...leadRest } = lead;
        const nextStatus: LeadStatus =
          lead.status === "Won"
            ? lead.status
            : shouldMoveToProposalSent
              ? "Proposal sent"
              : lead.status;
        return {
          ...(shouldMoveToProposalSent && lead.status === "Lost" ? leadRest : lead),
          quoteId: lead.quoteId ?? quotePayload.id,
          ...(quotePayload.sellingPrice > 0 ? { budget: quotePayload.sellingPrice } : {}),
          status: nextStatus,
        };
      }),
    );
    if (editingLead?.id === leadId) {
      setEditingLead((current) => {
        if (!current || current.id !== leadId) return current;
        const { lostReason: _cleared, ...rest } = current;
        const promote = shouldMoveToProposalSent && current.status !== "Won";
        return {
          ...(promote && current.status === "Lost" ? rest : current),
          quoteId: current.quoteId ?? quotePayload.id,
          ...(quotePayload.sellingPrice > 0 ? { budget: quotePayload.sellingPrice } : {}),
          status: promote ? "Proposal sent" : current.status,
        };
      });
      setLeadForm((current) => ({
        ...current,
        ...(shouldMoveToProposalSent && editingLead.status !== "Won"
          ? { status: "Proposal sent" }
          : {}),
        ...(shouldMoveToProposalSent && editingLead.status === "Lost" ? { lostReason: "" } : {}),
        ...(quotePayload.sellingPrice > 0 ? { budget: String(quotePayload.sellingPrice) } : {}),
      }));
    }
    if (status === "Sent") {
      setQuoteTargetLeadId(null);
      setQuoteMoveToProposalSentLeadId(null);
    }
    notify(
      status === "Sent"
        ? shouldMoveToProposalSent
          ? "Quote sent · lead marked Proposal sent"
          : `Quote ${quotePayload.id} sent`
        : "Draft quote saved",
    );
    if (status === "Sent") {
      resetTripBuilder();
      if (activeJourneyConfig && viewInlineForm === "tripBuilder") {
        setInlineQuotePreview(false);
        setViewInlineForm(null);
        setJourneyStepOverride("quote");
      } else if (modal === "tripBuilder") {
        closeModal();
      } else {
        chooseSection("Quotes");
      }
    } else {
      setActiveLeadId(leadId);
      setActiveQuoteId(quotePayload.id);
    }
  };

  const updateQuoteStatus = (quoteId: string, nextStatus: QuoteStatus) => {
    const targetQuote = quotes.find((item) => item.id === quoteId);
    setQuotes((current) =>
      current.map((quote) => (quote.id === quoteId ? { ...quote, status: nextStatus } : quote)),
    );
    if (nextStatus === "Sent" && targetQuote?.leadId) {
      setLeads((current) =>
        current.map((lead) => {
          if (lead.id !== targetQuote.leadId) return lead;
          if (lead.status !== "New" && lead.status !== "Contacted") return lead;
          return {
            ...lead,
            quoteId: lead.quoteId ?? quoteId,
            status: "Proposal sent" as LeadStatus,
          };
        }),
      );
    }
    notify(`Quote ${quoteId} marked as ${nextStatus}`);
  };

  const executeAcceptQuote = (quote: Quote, options?: { stayOnCurrentSection?: boolean }) => {
    if (quote.status === "Accepted" && quote.bookingId) {
      if (options?.stayOnCurrentSection) {
        setWonConversionTarget(null);
      } else if (isFormPageActive && activeJourneyConfig) {
        setInlineQuotePreview(false);
        setViewInlineForm(null);
        setJourneyStepOverride("booking");
      } else {
        chooseSection("Bookings");
      }
      notify("Quote already converted");
      return;
    }
    const lead =
      leads.find((item) => item.id === quote.leadId) ??
      (wonConversionTarget?.lead.id
        ? leads.find((item) => item.id === wonConversionTarget.lead.id)
        : undefined) ??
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
    const acceptedVendorId = quote.vendorId ?? quote.vendorPricing?.vendorId;
    const booking: Booking = {
      id: bookingId,
      customer: quote.customerName,
      initials: initials(quote.customerName),
      destination: quote.destination.includes(",")
        ? quote.destination
        : matchedVendor?.city || quote.destination,
      travelDate: quote.travelDate,
      ...(quote.bookedDate ? { bookedDate: quote.bookedDate } : {}),
      ...(quote.returnDate ? { returnDate: quote.returnDate } : {}),
      ...(quote.days !== undefined ? { days: quote.days } : {}),
      ...(quote.nights !== undefined ? { nights: quote.nights } : {}),
      travellers: quote.travellers,
      amount: quote.sellingPrice,
      paid: 0,
      status: "Awaiting payment",
      leadId: quote.leadId,
      quoteId: quote.id,
      ...(acceptedVendorId ? { vendorId: acceptedVendorId } : {}),
      ...(quote.adults !== undefined ? { adults: quote.adults } : {}),
      ...(quote.children !== undefined ? { children: quote.children } : {}),
      ...(quote.vendorPricing ? { vendorPricing: quote.vendorPricing } : {}),
      ...(quote.charges ? { charges: quote.charges } : {}),
      ...(quote.groupTripId ? { groupTripId: quote.groupTripId } : {}),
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
    const targetTrip = quote.groupTripId
      ? groupTrips.find((item) => item.id === quote.groupTripId)
      : undefined;
    if (targetTrip) {
      const tripStats = computeGroupTripStats(targetTrip);
      const existingMemberIds = groupTrips.flatMap((trip) =>
        trip.members.map((member) => member.id),
      );
      const memberId = nextScopedId("GM", existingMemberIds, 4);
      const seats = Math.max(1, quote.travellers || 1);
      const newMember: GroupTripMember = {
        id: memberId,
        name: quote.customerName,
        phone: quote.phone || lead.phone || "—",
        ...(quote.email || lead.email ? { email: quote.email || lead.email } : {}),
        ...(lead.city ? { city: lead.city } : {}),
        seats,
        roomPreference: quote.roomPreference ?? lead.roomPreference ?? "Twin Sharing",
        totalAmount: quote.sellingPrice,
        paidAmount: 0,
        status: tripStats.availableSeats <= 0 ? "Waitlist" : "Joined",
        joinedAt: todayLabel(),
        notes: `Joined from quote ${quote.id}`,
        customerId,
        bookingId,
        ...(quote.leadId ? { leadId: quote.leadId } : {}),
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
    }
    if (activeQuoteId === quote.id || activeLeadId === quote.leadId) {
      resetTripBuilder();
    }
    if (options?.stayOnCurrentSection) {
      setWonConversionTarget(null);
      notify(
        targetTrip
          ? `${quote.id} converted · booking ${bookingId} added to ${targetTrip.id} · ${lead.name} moved to Won`
          : `${quote.id} converted · booking ${bookingId} created · ${lead.name} moved to Won`,
      );
      return;
    }
    if (isFormPageActive && activeJourneyConfig) {
      setInlineQuotePreview(false);
      setViewInlineForm(null);
      setJourneyStepOverride("booking");
    } else {
      chooseSection("Bookings");
    }
    notify(
      targetTrip
        ? `${quote.id} accepted · booking ${bookingId} added to ${targetTrip.id}`
        : `${quote.id} accepted · booking ${bookingId} created`,
    );
  };

  const acceptQuote = (quote: Quote) => {
    openBookTripFromQuote(quote);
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

  const openJoinGroupMember = (trip: GroupTrip, prefillLead?: Lead) => {
    const stats = computeGroupTripStats(trip);
    const base = createEmptyGroupMemberForm(trip, stats.availableSeats, accounts[0]?.id ?? "");
    if (prefillLead) {
      const seats = Math.max(1, prefillLead.travellers || 1);
      const token = trip.tokenAmount && trip.tokenAmount > 0 ? trip.tokenAmount : 0;
      const isFull = stats.availableSeats <= 0;
      setGroupMemberForm({
        ...base,
        leadId: prefillLead.id,
        customerId: prefillLead.customerId ?? "",
        name: prefillLead.name,
        phone: prefillLead.phone,
        email: prefillLead.email,
        city: prefillLead.city ?? "",
        seats: String(seats),
        roomPreference: prefillLead.roomPreference ?? base.roomPreference,
        pricePerSeat: String(Math.round(trip.pricePerPerson)),
        totalAmount: String(Math.round(trip.pricePerPerson * seats)),
        paymentAmount:
          !isFull && token > 0 ? String(Math.round(token * seats)) : base.paymentAmount,
      });
    } else {
      setGroupMemberForm(base);
    }
    setSelectedGroupTripId(trip.id);
    setJoiningGroupTripId(trip.id);
    setEditingGroupMember(null);
    setModal("groupMember");
  };

  const openJoinGroupMemberFromLead = (lead: Lead, preferredTripId?: string) => {
    const targetTripId = preferredTripId || lead.groupTripId;
    const normalizedDest = lead.destination.trim().toLowerCase();
    const targetTrip =
      (targetTripId ? groupTrips.find((item) => item.id === targetTripId) : undefined) ??
      groupTrips.find(
        (item) =>
          isOpenGroupTripBatch(item) && item.destination.trim().toLowerCase() === normalizedDest,
      ) ??
      groupTrips.find((item) => isOpenGroupTripBatch(item)) ??
      groupTrips[0];

    if (!targetTrip) {
      notify("Create a Strangers Trip batch first to join this lead");
      openNewGroupTrip();
      return;
    }

    openJoinGroupMember(targetTrip, lead);
  };

  const openNewGroupLeadForTrip = (trip: GroupTrip) => {
    openNewLead({
      groupTripId: trip.id,
      tripType: "Group Tour",
      destination: trip.destination,
      departureCity: trip.departureCity ?? "",
      travelDate: toIsoDateInput(trip.departureDate),
      returnDate: trip.returnDate ? toIsoDateInput(trip.returnDate) : "",
      nights: String(trip.nights || 4),
      packageId: trip.packageId ?? "",
      adults: "1",
      children: "0",
      infants: "0",
      budgetType: "Total Trip",
      budget: String(Math.round(trip.pricePerPerson)),
      roomPreference: "Twin Sharing",
    });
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
    if (result.payment.incomeId) {
      setIncomes((current) =>
        syncIncomeFromPayment({ payment: result.payment, incomes: current }),
      );
    }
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

    const linkedIncome = findIncomeForPayment(
      result.deletedPayment,
      incomes,
      accountTransactions,
    );
    const nextTransactions = linkedIncome
      ? result.accountTransactions.filter(
          (txn) =>
            txn.incomeId !== linkedIncome.id &&
            txn.id !== linkedIncome.transactionId &&
            txn.id !== `TX-${linkedIncome.id}`,
        )
      : result.accountTransactions;
    const nextAccounts = linkedIncome
      ? syncAccountBalances(result.accounts, nextTransactions)
      : result.accounts;

    setPayments(result.payments);
    setBookings((current) =>
      current.map((item) => (item.id === booking.id ? { ...item, ...result.bookingUpdate } : item)),
    );
    syncGroupMemberFromBooking(booking.id, result.bookingUpdate.paid);
    setAccountTransactions(nextTransactions);
    setAccounts(nextAccounts);
    setCustomers(result.customers);
    if (linkedIncome) {
      setIncomes((current) => current.filter((item) => item.id !== linkedIncome.id));
      if (editingIncome?.id === linkedIncome.id) {
        setEditingIncome(null);
        closeModal();
      }
    }
    if (editingPayment?.id === payment.id) {
      closeModal();
    }
    const accountLabel = payment.accountId
      ? (accountNameById[payment.accountId] ?? "account")
      : "booking";
    notify(
      linkedIncome
        ? `Payment ${payment.id} & linked income ${linkedIncome.id} deleted · ${formatCurrency(payment.amount)} reversed from ${accountLabel}`
        : `Payment ${payment.id} deleted · ${formatCurrency(payment.amount)} reversed from ${accountLabel}`,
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

  const renderBookTripWizard = (options?: { inlineInView?: boolean }) => {
    const pax = Math.max(1, Number(bookForm.travellers) || 1);
    const baseAmount = Math.max(0, Number(bookForm.sellPrice) || 0);
    const parsedBookCharges = parseChargeInputs(bookForm.charges);
    const bookChargeSummary = calculateChargeSummary(baseAmount, parsedBookCharges);
    const amount = bookChargeSummary.finalAmount;
    const advance = bookForm.collectNow
      ? Math.min(amount, Math.max(0, Number(bookForm.advance) || 0))
      : 0;
    const orderedBookPackages = [
      ...packages.filter((item) => item.status === "Published"),
      ...packages.filter((item) => item.status !== "Published"),
    ];
    const destNormalized = bookForm.destination.trim().toLowerCase();
    const isConvertingQuote = Boolean(bookForm.quoteId);
    const linkedBookGroupTrip = bookForm.groupTripId
      ? groupTrips.find((item) => item.id === bookForm.groupTripId)
      : undefined;
    const matchingDestPackages = destNormalized
      ? orderedBookPackages.filter(
          (item) =>
            item.country.trim().toLowerCase() === destNormalized || item.id === bookForm.packageId,
        )
      : orderedBookPackages;
    const visibleBookPackages =
      isConvertingQuote && !bookShowAllPackages ? matchingDestPackages : orderedBookPackages;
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
        {options?.inlineInView && (
          <div className="inline-view-form-header">
            <div className="inline-view-form-title">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="page-back-btn"
                aria-label="Back to Record Details"
                onClick={() => setViewInlineForm(null)}
              >
                <ArrowLeft size={15} /> Back
              </Button>
              <div>
                <span className="eyebrow">3-Step Booking Wizard</span>
                <h2>Book a Trip</h2>
              </div>
            </div>
          </div>
        )}
        <div className="lead-form-summary" aria-label="Booking inquiry preview">
          <div className="lead-form-summary-main">
            <span className="lead-summary-kicker">
              {bookForm.quoteId ? `Converting ${bookForm.quoteId} · ` : ""}
              Step {bookStep} of 3 ·{" "}
              {bookStep === 1
                ? "Select Customer & Pax"
                : bookStep === 2
                  ? "Package & Pricing"
                  : "Review & Confirm"}
            </span>
            <strong className="lead-summary-title">
              {bookForm.name.trim() || "Choose Client"} ·{" "}
              {bookForm.tripTitle.trim() ||
                selectedBookPackage?.title ||
                bookForm.destination.trim() ||
                "Destination TBD"}
            </strong>
            <span className="lead-summary-meta">
              {pax} traveller{pax === 1 ? "" : "s"} ·{" "}
              {bookForm.travelDate ? tripDateLabel(bookForm.travelDate) : "Date TBD"}
              {linkedCustomer ? ` · ${linkedCustomer.id}` : ""}
              {bookForm.groupTripId ? ` · Group Batch ${bookForm.groupTripId}` : ""}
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
                  {options?.inlineInView && (
                    <Button type="button" variant="outline" onClick={() => setViewInlineForm(null)}>
                      Cancel
                    </Button>
                  )}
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
                        <p className="lead-section-sub">
                          {bookTripType === "group"
                            ? linkedBookGroupTrip
                              ? `Group batch selected (${linkedBookGroupTrip.id})`
                              : "Select a group batch"
                            : bookTripType === "custom"
                              ? "Enter custom trip route and pricing on the right"
                              : isConvertingQuote && !bookShowAllPackages
                                ? `Trip pre-filled from ${bookForm.quoteId}`
                                : "Select a package or switch trip type"}
                        </p>
                      </div>
                    </div>
                    <div className="row-actions">
                      {bookTripType === "package" &&
                        isConvertingQuote &&
                        orderedBookPackages.length > 0 && (
                          <button
                            type="button"
                            className="lead-inline-link"
                            onClick={() => setBookShowAllPackages((prev) => !prev)}
                          >
                            {bookShowAllPackages ? "Show quoted trip" : "Browse all packages"}
                          </button>
                        )}
                      <span className="lead-pax-pill">
                        {pax} {pax === 1 ? "traveller" : "travellers"}
                      </span>
                    </div>
                  </div>
                  <div
                    className="wizard-steps quote-mode-switch"
                    role="tablist"
                    aria-label="Trip type"
                  >
                    <button
                      type="button"
                      className="wizard-step"
                      data-active={bookTripType === "package"}
                      onClick={() => switchBookTripType("package")}
                    >
                      <span className="wizard-step-num">1</span>
                      <span>From Package</span>
                    </button>
                    <button
                      type="button"
                      className="wizard-step"
                      data-active={bookTripType === "group"}
                      onClick={() => switchBookTripType("group")}
                    >
                      <span className="wizard-step-num">2</span>
                      <span>Group Batch</span>
                    </button>
                  </div>
                  {bookTripType === "group" ? (
                    groupTrips.length > 0 ? (
                      <div className="wizard-package-grid quote-package-grid">
                        {groupTrips.map((trip) => (
                          <button
                            key={trip.id}
                            type="button"
                            className="wizard-package"
                            data-active={bookForm.groupTripId === trip.id}
                            onClick={() => syncBookPriceFromGroupTrip(trip.id)}
                          >
                            <img
                              src={packageImageFromKey(trip.imageKey, trip.destination)}
                              alt=""
                            />
                            <span>
                              <strong>{trip.title}</strong>
                              <span className="person-subline">
                                Group Trip · {trip.id} · {trip.destination} · {trip.nights}N
                              </span>
                              <span className="wizard-package-price">
                                {formatCurrency(trip.pricePerPerson)} / seat · {trip.status}
                              </span>
                            </span>
                            {bookForm.groupTripId === trip.id && (
                              <span className="wizard-package-check" aria-hidden="true">
                                <Check size={12} />
                              </span>
                            )}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div className="empty-state">
                        No group batches available yet. Enter trip details on the right.
                      </div>
                    )
                  ) : bookTripType === "custom" ? (
                    <div
                      className="wizard-package-grid quote-package-grid"
                      style={{ gridTemplateColumns: "1fr" }}
                    >
                      <div className="wizard-package" data-active="true">
                        <img src={packageImageFromKey(undefined, bookForm.destination)} alt="" />
                        <span>
                          <strong>
                            {bookForm.tripTitle.trim() ||
                              (bookForm.destination.trim()
                                ? `Trip to ${bookForm.destination.trim()}`
                                : "Custom Trip")}
                          </strong>
                          <span className="person-subline">
                            {bookForm.quoteId ? `From ${bookForm.quoteId} · ` : "Custom route · "}
                            {bookForm.destination || "Set destination on the right"}
                          </span>
                          <span className="wizard-package-price">
                            {amount > 0
                              ? `${formatCurrency(amount)} total`
                              : "Set price on the right"}
                          </span>
                        </span>
                        <span className="wizard-package-check" aria-hidden="true">
                          <Check size={12} />
                        </span>
                      </div>
                    </div>
                  ) : isConvertingQuote &&
                    !bookShowAllPackages &&
                    visibleBookPackages.length === 0 ? (
                    <div className="wizard-package-grid quote-package-grid">
                      <div className="wizard-package" data-active="true">
                        <img src={packageImageFromKey(undefined, bookForm.destination)} alt="" />
                        <span>
                          <strong>
                            {bookForm.tripTitle.trim() ||
                              (bookForm.destination.trim()
                                ? `Trip to ${bookForm.destination.trim()}`
                                : "Quoted Trip")}
                          </strong>
                          <span className="person-subline">
                            From {bookForm.quoteId} · {bookForm.destination || "Custom route"}
                          </span>
                          <span className="wizard-package-price">
                            {amount > 0 ? `${formatCurrency(amount)} total` : "Custom quote"}
                          </span>
                        </span>
                        <span className="wizard-package-check" aria-hidden="true">
                          <Check size={12} />
                        </span>
                      </div>
                    </div>
                  ) : visibleBookPackages.length > 0 ? (
                    <div className="wizard-package-grid quote-package-grid">
                      {visibleBookPackages.map((travelPackage) => {
                        const basisLabel =
                          travelPackage.pricingBasis === "Family" ||
                          (travelPackage.pricingBasis as string | undefined) === "Per Group"
                            ? "family"
                            : travelPackage.pricingBasis === "Per Couple"
                              ? "couple"
                              : "person";
                        return (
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
                                {travelPackage.country} · {travelPackage.nights}N ·{" "}
                                {travelPackage.status}
                              </span>
                              <span className="wizard-package-price">
                                {formatCurrency(travelPackage.price)} / {basisLabel}
                              </span>
                            </span>
                            {bookForm.packageId === travelPackage.id && (
                              <span className="wizard-package-check" aria-hidden="true">
                                <Check size={12} />
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="empty-state">
                      No packages in database yet. Enter trip details on the right.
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
                    Trip name
                    <input
                      className="field-control"
                      value={bookForm.tripTitle}
                      onChange={(event) =>
                        setBookForm((current) => ({
                          ...current,
                          tripTitle: event.target.value,
                        }))
                      }
                      placeholder="e.g. Kashmir batch 1"
                    />
                  </label>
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
                  <div className="field-block">
                    <label className="field-label" htmlFor="book-trip-sell-price">
                      Total trip price (₹)
                    </label>
                    <div className="money-input-wrap">
                      <span aria-hidden="true">₹</span>
                      <input
                        id="book-trip-sell-price"
                        className="field-control"
                        type="number"
                        min={0}
                        value={bookForm.sellPrice}
                        onChange={(event) =>
                          setBookForm((current) => ({ ...current, sellPrice: event.target.value }))
                        }
                      />
                    </div>
                  </div>
                  <ChargesTaxesSection
                    idPrefix="book-trip"
                    baseAmount={baseAmount}
                    charges={bookForm.charges}
                    onChange={(nextCharges) =>
                      setBookForm((current) => ({ ...current, charges: nextCharges }))
                    }
                  />
                  {amount > 0 && (
                    <div className="quote-margin-card">
                      {bookChargeSummary.hasAnyCharge && (
                        <>
                          <div className="quote-margin-row">
                            <span>Base Trip Price</span>
                            <strong>{formatCurrency(baseAmount)}</strong>
                          </div>
                          {bookChargeSummary.serviceCharge > 0 && (
                            <div className="quote-margin-row">
                              <span>Service / Agency Fee</span>
                              <strong>+{formatCurrency(bookChargeSummary.serviceCharge)}</strong>
                            </div>
                          )}
                          {bookChargeSummary.totalTaxesAndFees > 0 && (
                            <div className="quote-margin-row">
                              <span>Taxes &amp; Gateway</span>
                              <strong>+{formatCurrency(bookChargeSummary.totalTaxesAndFees)}</strong>
                            </div>
                          )}
                          {bookChargeSummary.discount > 0 && (
                            <div className="quote-margin-row">
                              <span>Discount</span>
                              <strong>−{formatCurrency(bookChargeSummary.discount)}</strong>
                            </div>
                          )}
                        </>
                      )}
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
                        <p className="lead-section-sub">
                          {bookForm.quoteId
                            ? `Converts ${bookForm.quoteId} · Creates Booking & marks Lead Won`
                            : "Creates linked Lead + Quote + Booking"}
                        </p>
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
                        {bookForm.tripTitle.trim() ||
                          selectedBookPackage?.title ||
                          bookForm.destination}{" "}
                        · {pax} pax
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
      bookings={scopedBookings}
      leads={scopedLeads}
      quotes={scopedQuotes}
      payments={payments}
      groupTrips={groupTrips}
      customers={scopedCustomers}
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

  const renderDestinations = () => {
    const normalizedPlaceQuery = query.toLowerCase().trim();
    const filteredPlaces = dbDestinations.filter(
      (destination) =>
        normalizedPlaceQuery.length === 0 ||
        `${destination.city} ${destination.country}`.toLowerCase().includes(normalizedPlaceQuery),
    );
    const withPackagesCount = dbDestinations.filter((item) => item.packageCount > 0).length;
    const withVendorsCount = dbDestinations.filter((item) => item.vendorCount > 0).length;
    const bookedPlacesCount = dbDestinations.filter((item) => item.bookingCount > 0).length;

    const statusFilteredPlaces = filteredPlaces.filter((destination) => {
      if (placeStatusFilter === "with_packages") return destination.packageCount > 0;
      if (placeStatusFilter === "with_vendors") return destination.vendorCount > 0;
      if (placeStatusFilter === "booked") return destination.bookingCount > 0;
      return true;
    });

    const placeTabs: ReadonlyArray<{
      key: "all" | "with_packages" | "with_vendors" | "booked";
      label: string;
      count: number;
    }> = [
      { key: "all", label: "All", count: dbDestinations.length },
      { key: "with_packages", label: "With Packages", count: withPackagesCount },
      { key: "with_vendors", label: "With DMCs", count: withVendorsCount },
      { key: "booked", label: "Booked", count: bookedPlacesCount },
    ];

    return (
      <div className="quotes-workspace packages-workspace">
        <SunlitHeroBanner
          title="Places"
          countLabel={`${dbDestinations.length} · ${withPackagesCount} packaged`}
          ariaLabel="Places command header"
          actions={
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="dash-hero-btn-soft"
                onClick={openNewPackage}
              >
                <Package size={14} />
                <span>Add Package</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="dash-hero-btn-soft"
                onClick={() => {
                  resetTripBuilder();
                  chooseSection("Custom Trip Builder", { tripBuilderMode: "form" });
                }}
              >
                <Sparkles size={14} />
                <span>Build</span>
              </Button>
              <Button
                type="button"
                size="sm"
                className="button-hero leads-hero-add"
                onClick={openNewDestination}
              >
                <Plus size={14} />
                <span>Add Place</span>
              </Button>
            </>
          }
        />

        <div className="leads-insights-panel">
          <section className="dash-kpi-grid" aria-label="Database destination summary">
            <button
              type="button"
              className="dash-kpi-card"
              onClick={() => setPlaceStatusFilter("all")}
            >
              <div className="dash-kpi-top">
                <span className="dash-kpi-icon-circle blue">
                  <MapPin size={18} />
                </span>
                <div className="dash-kpi-head-copy">
                  <span className="dash-kpi-label">Destinations</span>
                  <strong className="dash-kpi-value">
                    {String(dbDestinations.length).padStart(2, "0")}
                  </strong>
                </div>
              </div>
              <div className="dash-kpi-foot">
                <span className="dash-pill blue">{withPackagesCount} packaged</span>
                <span className="dash-kpi-hint">Live directory</span>
              </div>
            </button>

            <button
              type="button"
              className="dash-kpi-card"
              onClick={() =>
                setPlaceStatusFilter((current) =>
                  current === "with_packages" ? "all" : "with_packages",
                )
              }
            >
              <div className="dash-kpi-top">
                <span className="dash-kpi-icon-circle green">
                  <Globe2 size={18} />
                </span>
                <div className="dash-kpi-head-copy">
                  <span className="dash-kpi-label">Packages</span>
                  <strong className="dash-kpi-value">
                    {String(packages.length).padStart(2, "0")}
                  </strong>
                </div>
              </div>
              <div className="dash-kpi-foot">
                <span className="dash-pill positive">{withPackagesCount} routes</span>
                <span className="dash-kpi-hint">Turnkey programs</span>
              </div>
            </button>

            <button
              type="button"
              className="dash-kpi-card"
              onClick={() =>
                setPlaceStatusFilter((current) =>
                  current === "with_vendors" ? "all" : "with_vendors",
                )
              }
            >
              <div className="dash-kpi-top">
                <span className="dash-kpi-icon-circle purple">
                  <Building2 size={18} />
                </span>
                <div className="dash-kpi-head-copy">
                  <span className="dash-kpi-label">Partners</span>
                  <strong className="dash-kpi-value">
                    {String(vendors.length).padStart(2, "0")}
                  </strong>
                </div>
              </div>
              <div className="dash-kpi-foot">
                <span className="dash-pill purple">{withVendorsCount} territories</span>
                <span className="dash-kpi-hint">Contracted DMCs</span>
              </div>
            </button>

            <button
              type="button"
              className="dash-kpi-card"
              onClick={() =>
                setPlaceStatusFilter((current) => (current === "booked" ? "all" : "booked"))
              }
            >
              <div className="dash-kpi-top">
                <span className="dash-kpi-icon-circle amber">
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
                <span className="dash-pill warning">{bookedPlacesCount} active places</span>
                <span className="dash-kpi-hint">Live demand</span>
              </div>
            </button>
          </section>
        </div>

        <div className="leads-toolbar leads-toolbar-unified packages-toolbar">
          <div className="leads-stage-tabs" role="tablist" aria-label="Places filters">
            {placeTabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={placeStatusFilter === tab.key}
                className="leads-stage-pill"
                data-active={placeStatusFilter === tab.key}
                onClick={() => setPlaceStatusFilter(tab.key)}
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
                aria-label="Search places"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Find city or country..."
              />
              {query && (
                <button
                  type="button"
                  className="search-clear"
                  aria-label="Clear place search"
                  onClick={() => setQuery("")}
                >
                  <X size={13} />
                </button>
              )}
            </label>
            <span className="quotes-count-pill">
              {statusFilteredPlaces.length} of {dbDestinations.length} places
            </span>
            <div className="leads-view-switch" role="group" aria-label="Places layout mode">
              <button
                type="button"
                className="leads-view-btn"
                aria-label="Cards view"
                data-active={placeViewMode === "cards"}
                onClick={() => setPlaceViewMode("cards")}
                title="Photo grid view"
              >
                <LayoutGrid size={15} />
              </button>
              <button
                type="button"
                className="leads-view-btn"
                aria-label="List view"
                data-active={placeViewMode === "list"}
                onClick={() => setPlaceViewMode("list")}
                title="Structured list view"
              >
                <List size={15} />
              </button>
            </div>
          </div>
        </div>

        {dbDestinations.length === 0 ? (
          <div className="empty-state">
            No destinations in database yet. Click Add Place or create a package to populate Places.
          </div>
        ) : statusFilteredPlaces.length === 0 ? (
          <div className="empty-state">No places match that filter.</div>
        ) : placeViewMode === "list" ? (
          <div className="package-list">
            <div className="package-list-heading">
              <span>Place</span>
              <span>Packages &amp; DMCs</span>
              <span>Starting Rate</span>
              <span>Status</span>
              <span>Actions</span>
            </div>
            {statusFilteredPlaces.map((destination) => {
              const isExpanded = Boolean(expandedPlaceIds[destination.country]);
              const toggleExpand = () =>
                setExpandedPlaceIds((current) => ({
                  ...current,
                  [destination.country]: !current[destination.country],
                }));
              const matchedPackages = packages.filter(
                (pkg) => pkg.country.toLowerCase() === destination.country.toLowerCase(),
              );
              const matchedVendors = vendors.filter(
                (vendor) =>
                  vendor.country.toLowerCase() === destination.country.toLowerCase() ||
                  vendor.city.toLowerCase() === destination.city.toLowerCase(),
              );

              return (
                <div className="customer-row-group" key={destination.country}>
                  <div
                    className={`package-list-row is-expandable-row${isExpanded ? " is-expanded-parent" : ""}`}
                    onClick={(event) => handleExpandableRowClick(event, toggleExpand)}
                  >
                    <div className="quotes-id-cluster">
                      <RowExpandButton
                        expanded={isExpanded}
                        label={`destination ${destination.city}`}
                        onToggle={toggleExpand}
                      />
                      <span className="package-row-thumb" aria-hidden="true">
                        <img src={destination.image} alt="" />
                      </span>
                      <div className="quotes-client-stack">
                        <div className="customer-name-line">
                          <span className="table-primary-text" title={destination.city}>
                            {destination.city}
                          </span>
                          <span className="quotes-code-pill">{destination.country}</span>
                        </div>
                        <span className="quotes-trip-sub">
                          {destination.nights > 0
                            ? `${destination.nights}N min stay`
                            : "Custom duration"}
                          {` · ${destination.bookingCount} booked`}
                        </span>
                      </div>
                    </div>

                    <div className="quotes-client-stack">
                      <span className="quotes-dest-cell">
                        <Globe2 size={13} />
                        <span>
                          {destination.packageCount}{" "}
                          {destination.packageCount === 1 ? "package" : "packages"}
                        </span>
                      </span>
                      <span className="quotes-trip-sub">
                        {destination.vendorCount}{" "}
                        {destination.vendorCount === 1 ? "vendor" : "vendors"}
                      </span>
                    </div>

                    <div className="quotes-client-stack">
                      <strong className="quotes-selling-val">
                        {destination.price > 0 ? formatCurrency(destination.price) : "Custom"}
                      </strong>
                      <span className="quotes-trip-sub">Starting package rate</span>
                    </div>

                    <div>
                      <StatusPill status={destination.packageCount > 0 ? "Published" : "Draft"} />
                    </div>

                    <div className="package-list-actions">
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
                        size="icon"
                        className="icon-action-btn"
                        aria-label={`Build trip for ${destination.city}`}
                        title={`Build trip for ${destination.city}`}
                        onClick={() => {
                          resetTripBuilder();
                          chooseDestination(destination);
                          chooseSection("Custom Trip Builder", { tripBuilderMode: "form" });
                        }}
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
                            <span className="expand-label">Linked Packages</span>
                            <div className="package-expand-pills">
                              {matchedPackages.length > 0 ? (
                                matchedPackages.map((pkg) => (
                                  <span className="inclusion-pill" key={pkg.id}>
                                    <Package size={11} /> {pkg.title}
                                  </span>
                                ))
                              ) : (
                                <span className="muted-copy">No packages linked yet</span>
                              )}
                            </div>
                          </div>
                          <div className="quotes-expand-card">
                            <span className="expand-label">Partner DMCs</span>
                            <strong>
                              {matchedVendors.length > 0
                                ? matchedVendors.map((v) => v.company).join(", ")
                                : "No contracted DMCs"}
                            </strong>
                          </div>
                          <div className="quotes-expand-card">
                            <span className="expand-label">Bookings Activity</span>
                            <strong>
                              {destination.bookingCount}{" "}
                              {destination.bookingCount === 1 ? "booking" : "bookings"} recorded
                            </strong>
                          </div>
                        </div>
                        <div className="table-expand-actions">
                          <Button
                            className="row-action"
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              resetTripBuilder();
                              chooseDestination(destination);
                              chooseSection("Custom Trip Builder", { tripBuilderMode: "form" });
                            }}
                          >
                            <Sparkles size={13} /> Build Trip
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
            {statusFilteredPlaces.map((destination) => (
              <article className="package-card" key={destination.country}>
                <div className="package-image">
                  <img
                    src={destination.image}
                    alt={`${destination.city}, ${destination.country}`}
                  />
                  <span className="image-tag">
                    {destination.packageCount} {destination.packageCount === 1 ? "pkg" : "pkgs"} ·{" "}
                    {destination.vendorCount} {destination.vendorCount === 1 ? "DMC" : "DMCs"}
                  </span>
                  <StatusPill status={destination.packageCount > 0 ? "Published" : "Draft"} />
                </div>
                <div className="package-card-copy">
                  <div className="package-card-top">
                    <div>
                      <span className="eyebrow">
                        {destination.country}
                        {destination.nights > 0 ? ` · ${destination.nights} nights min` : ""}
                      </span>
                      <h3>{destination.city}</h3>
                      <span className="package-card-sub">
                        {destination.vendorCount}{" "}
                        {destination.vendorCount === 1 ? "vendor" : "vendors"} ·{" "}
                        {destination.bookingCount}{" "}
                        {destination.bookingCount === 1 ? "booking" : "bookings"}
                      </span>
                    </div>
                  </div>
                  <div className="package-inclusions">
                    <span className="inclusion-pill">
                      <Globe2 size={11} /> {destination.packageCount} packages
                    </span>
                    <span className="inclusion-pill">
                      <Building2 size={11} /> {destination.vendorCount} vendors
                    </span>
                    <span className="inclusion-pill">
                      <CalendarDays size={11} /> {destination.bookingCount} bookings
                    </span>
                  </div>
                  <div className="package-card-footer">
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
                    <span className="muted-copy">
                      {activeDestination?.country === destination.country
                        ? "Selected route"
                        : destination.country}
                    </span>
                  </div>
                  <div className="package-actions">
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
                    <div className="package-card-cta-row">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          resetTripBuilder();
                          chooseDestination(destination);
                          chooseSection("Custom Trip Builder", { tripBuilderMode: "form" });
                        }}
                      >
                        Build <ArrowUpRight />
                      </Button>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    );
  };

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
                  <div
                    className={`package-list-row is-expandable-row${isExpanded ? " is-expanded-parent" : ""}`}
                    onClick={(event) => handleExpandableRowClick(event, toggleExpand)}
                  >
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
                          {travelPackage.country} · {travelPackage.nights}N/{travelPackage.days}D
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
                        aria-label={`Print package ${travelPackage.title}`}
                        title={`Print package ${travelPackage.title}`}
                        onClick={() => printPackageDocument(travelPackage)}
                      >
                        <Printer size={14} />
                      </Button>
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
                            <span className="expand-label">Stay &amp; Notes</span>
                            <strong>
                              {[travelPackage.hotelCategory, travelPackage.mealPlan]
                                .filter(Boolean)
                                .join(" · ") || "Standard turnkey specs"}
                            </strong>
                            {travelPackage.notes && (
                              <span className="person-subline">{travelPackage.notes}</span>
                            )}
                            {travelPackage.itinerary && travelPackage.itinerary.length > 0 && (
                              <span className="person-subline">
                                {travelPackage.itinerary.length} scheduled{" "}
                                {travelPackage.itinerary.length === 1 ? "day" : "days"} in itinerary
                              </span>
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
                            onClick={() => printPackageDocument(travelPackage)}
                          >
                            <Printer size={13} /> Print Package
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
          <div className="package-grid packages-grid-4">
            {statusFilteredPackages.map((travelPackage) => {
              const unitCost = packageUnitCost(travelPackage);
              const profit = unitCost > 0 ? travelPackage.price - unitCost : 0;
              const marginPct =
                unitCost > 0 && travelPackage.price > 0
                  ? ((profit / travelPackage.price) * 100).toFixed(1)
                  : null;
              const isCardExpanded = Boolean(expandedPackageIds[travelPackage.id]);
              const toggleCardExpand = () =>
                setExpandedPackageIds((current) => ({
                  ...current,
                  [travelPackage.id]: !current[travelPackage.id],
                }));

              return (
                <article
                  className={`package-card package-card-compact is-expandable-card${isCardExpanded ? " is-expanded-card" : ""}`}
                  data-expanded={isCardExpanded}
                  key={travelPackage.id}
                  onClick={(event) => handleExpandableRowClick(event, toggleCardExpand)}
                >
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
                        </span>
                        <h3>{travelPackage.title}</h3>
                      </div>
                      <RowExpandButton
                        expanded={isCardExpanded}
                        label={`package ${travelPackage.title}`}
                        onToggle={toggleCardExpand}
                      />
                    </div>

                    {isCardExpanded && (
                      <div className="package-card-expand-body">
                        <div className="package-card-detail-grid">
                          <div className="package-card-detail-item">
                            <span className="expand-label">Program &amp; Stay</span>
                            <strong>
                              {[
                                travelPackage.category,
                                travelPackage.departureCity
                                  ? `Ex ${travelPackage.departureCity}`
                                  : "",
                                travelPackage.hotelCategory,
                                travelPackage.mealPlan,
                              ]
                                .filter(Boolean)
                                .join(" · ") || "Standard turnkey specs"}
                            </strong>
                            {travelPackage.itinerary && travelPackage.itinerary.length > 0 && (
                              <span className="person-subline">
                                {travelPackage.itinerary.length}{" "}
                                {travelPackage.itinerary.length === 1 ? "day" : "days"} scheduled
                                itinerary
                              </span>
                            )}
                          </div>
                          <div className="package-card-detail-item">
                            <span className="expand-label">Cost &amp; Profit</span>
                            <strong>
                              {unitCost > 0
                                ? `Rate ${formatCurrency(travelPackage.price)} · Cost ${formatCurrency(unitCost)} · Profit ${formatCurrency(profit)}`
                                : `Rate ${formatCurrency(travelPackage.price)} (${travelPackage.pricingBasis ?? "Per Person"})`}
                            </strong>
                          </div>
                        </div>

                        {travelPackage.notes?.trim() && (
                          <p className="package-card-notes">{travelPackage.notes}</p>
                        )}
                      </div>
                    )}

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
                        {travelPackage.bookings} booked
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
                          aria-label={`Print package ${travelPackage.title}`}
                          title={`Print package ${travelPackage.title}`}
                          onClick={() => printPackageDocument(travelPackage)}
                        >
                          <Printer size={13} /> Print
                        </Button>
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

  const renderTripBuilder = () => {
    if (tripBuilderMode === "list") {
      const normalizedTripQuery = query.toLowerCase().trim();
      const filteredTrips = quotes.filter(
        (quote) =>
          normalizedTripQuery.length === 0 ||
          `${quote.id} ${quote.tripTitle} ${quote.customerName} ${quote.destination} ${quote.status}`
            .toLowerCase()
            .includes(normalizedTripQuery),
      );
      const statusFilteredTrips = filteredTrips.filter((quote) =>
        tripBuilderStatusFilter === "all" ? true : quote.status === tripBuilderStatusFilter,
      );
      const draftTripsCount = quotes.filter((quote) => quote.status === "Draft").length;
      const sentTripsCount = quotes.filter((quote) => quote.status === "Sent").length;
      const interestedTripsCount = quotes.filter((quote) => quote.status === "Interested").length;
      const acceptedTripsCount = quotes.filter((quote) => quote.status === "Accepted").length;
      const declinedTripsCount = quotes.filter((quote) => quote.status === "Declined").length;
      const totalTripValue = quotes.reduce((sum, quote) => sum + quote.sellingPrice, 0);
      const totalTripMargin = quotes.reduce(
        (sum, quote) => sum + (quote.sellingPrice - quote.costTotal),
        0,
      );

      const tripStatusTabs: ReadonlyArray<{
        key: "all" | QuoteStatus;
        label: string;
        count: number;
      }> = [
        { key: "all", label: "All", count: quotes.length },
        { key: "Draft", label: "Draft", count: draftTripsCount },
        { key: "Sent", label: "Sent", count: sentTripsCount },
        { key: "Interested", label: "Interested", count: interestedTripsCount },
        { key: "Accepted", label: "Accepted", count: acceptedTripsCount },
        { key: "Declined", label: "Declined", count: declinedTripsCount },
      ];

      const markTripSent = (quote: Quote) => {
        setQuotes((current) =>
          current.map((item) => (item.id === quote.id ? { ...item, status: "Sent" } : item)),
        );
        notify("Trip marked as sent");
      };

      return (
        <div className="quotes-workspace packages-workspace">
          <section
            className="leads-hero leads-hero-compact packages-hero"
            aria-label="Trip builder command header"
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
                  <h1>Trip Builder</h1>
                  <span className="leads-hero-count-pill">
                    {quotes.length} · {sentTripsCount} sent
                  </span>
                </div>
              </div>

              <div className="leads-hero-right">
                <div className="leads-top-actions">
                  <Button
                    type="button"
                    size="sm"
                    className="button-hero leads-hero-add"
                    onClick={() => {
                      resetTripBuilder();
                      setTripBuilderMode("form");
                    }}
                  >
                    <Plus size={14} />
                    <span>Build Trip</span>
                  </Button>
                </div>
              </div>
            </div>
          </section>

          <div className="leads-insights-panel">
            <section className="dash-kpi-grid" aria-label="Trip builder summary">
              <button
                type="button"
                className="dash-kpi-card"
                onClick={() => setTripBuilderStatusFilter("all")}
              >
                <div className="dash-kpi-top">
                  <span className="dash-kpi-icon-circle blue">
                    <Sparkles size={18} />
                  </span>
                  <div className="dash-kpi-head-copy">
                    <span className="dash-kpi-label">Total Trips</span>
                    <strong className="dash-kpi-value">
                      {String(quotes.length).padStart(2, "0")}
                    </strong>
                  </div>
                </div>
                <div className="dash-kpi-foot">
                  <span className="dash-pill blue">{acceptedTripsCount} accepted</span>
                  <span className="dash-kpi-hint">Custom itineraries</span>
                </div>
              </button>

              <button
                type="button"
                className="dash-kpi-card"
                onClick={() =>
                  setTripBuilderStatusFilter((current) => (current === "Draft" ? "all" : "Draft"))
                }
              >
                <div className="dash-kpi-top">
                  <span className="dash-kpi-icon-circle amber">
                    <FileText size={18} />
                  </span>
                  <div className="dash-kpi-head-copy">
                    <span className="dash-kpi-label">Drafts</span>
                    <strong className="dash-kpi-value">
                      {String(draftTripsCount).padStart(2, "0")}
                    </strong>
                  </div>
                </div>
                <div className="dash-kpi-foot">
                  <span className="dash-pill warning">Costing in progress</span>
                  <span className="dash-kpi-hint">Filter drafts</span>
                </div>
              </button>

              <button
                type="button"
                className="dash-kpi-card"
                onClick={() =>
                  setTripBuilderStatusFilter((current) => (current === "Sent" ? "all" : "Sent"))
                }
              >
                <div className="dash-kpi-top">
                  <span className="dash-kpi-icon-circle green">
                    <Send size={18} />
                  </span>
                  <div className="dash-kpi-head-copy">
                    <span className="dash-kpi-label">Sent</span>
                    <strong className="dash-kpi-value">
                      {String(sentTripsCount).padStart(2, "0")}
                    </strong>
                  </div>
                </div>
                <div className="dash-kpi-foot">
                  <span className="dash-pill positive">Awaiting approval</span>
                  <span className="dash-kpi-hint">Ready to book</span>
                </div>
              </button>

              <button
                type="button"
                className="dash-kpi-card"
                onClick={() => setTripBuilderStatusFilter("all")}
              >
                <div className="dash-kpi-top">
                  <span className="dash-kpi-icon-circle purple">
                    <CircleDollarSign size={18} />
                  </span>
                  <div className="dash-kpi-head-copy">
                    <span className="dash-kpi-label">Total Value</span>
                    <strong className="dash-kpi-value">{formatCurrency(totalTripValue)}</strong>
                  </div>
                </div>
                <div className="dash-kpi-foot">
                  <span className="dash-pill purple">{formatCurrency(totalTripMargin)} margin</span>
                  <span className="dash-kpi-hint">Quoted revenue</span>
                </div>
              </button>
            </section>
          </div>

          <div className="leads-toolbar leads-toolbar-unified packages-toolbar">
            <div className="leads-stage-tabs" role="tablist" aria-label="Trip status filters">
              {tripStatusTabs.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={tripBuilderStatusFilter === tab.key}
                  className="leads-stage-pill"
                  data-active={tripBuilderStatusFilter === tab.key}
                  onClick={() => setTripBuilderStatusFilter(tab.key)}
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
                  aria-label="Search trips"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Find trip, client, or destination..."
                />
                {query && (
                  <button
                    type="button"
                    className="search-clear"
                    aria-label="Clear trip search"
                    onClick={() => setQuery("")}
                  >
                    <X size={13} />
                  </button>
                )}
              </label>
              <span className="quotes-count-pill">
                {statusFilteredTrips.length} of {quotes.length} trips
              </span>
              <div className="leads-view-switch" role="group" aria-label="Trips layout mode">
                <button
                  type="button"
                  className="leads-view-btn"
                  aria-label="Cards view"
                  data-active={tripBuilderViewMode === "cards"}
                  onClick={() => setTripBuilderViewMode("cards")}
                  title="Photo grid view"
                >
                  <LayoutGrid size={15} />
                </button>
                <button
                  type="button"
                  className="leads-view-btn"
                  aria-label="List view"
                  data-active={tripBuilderViewMode === "list"}
                  onClick={() => setTripBuilderViewMode("list")}
                  title="Structured list view"
                >
                  <List size={15} />
                </button>
              </div>
            </div>
          </div>

          {statusFilteredTrips.length === 0 ? (
            <div className="empty-state">No trips match that query.</div>
          ) : tripBuilderViewMode === "list" ? (
            <div className="package-list">
              <div className="package-list-heading">
                <span>Trip</span>
                <span>Destination &amp; Client</span>
                <span>Sell &amp; Margin</span>
                <span>Status</span>
                <span>Actions</span>
              </div>
              {statusFilteredTrips.map((quote) => {
                const isExpanded = Boolean(expandedTripIds[quote.id]);
                const toggleExpand = () =>
                  setExpandedTripIds((current) => ({
                    ...current,
                    [quote.id]: !current[quote.id],
                  }));
                const profit = quote.sellingPrice - quote.costTotal;
                const marginPct =
                  quote.sellingPrice > 0 ? ((profit / quote.sellingPrice) * 100).toFixed(1) : null;
                const tripImage =
                  packages.find(
                    (pkg) => pkg.country.toLowerCase() === quote.destination.toLowerCase(),
                  )?.image ?? packageImageFromKey(undefined, quote.destination);
                const tripLabel = quote.tripTitle || quote.id;

                return (
                  <div className="customer-row-group" key={quote.id}>
                    <div
                      className={`package-list-row is-expandable-row${isExpanded ? " is-expanded-parent" : ""}`}
                      onClick={(event) => handleExpandableRowClick(event, toggleExpand)}
                    >
                      <div className="quotes-id-cluster">
                        <RowExpandButton
                          expanded={isExpanded}
                          label={`trip ${tripLabel}`}
                          onToggle={toggleExpand}
                        />
                        <span className="package-row-thumb" aria-hidden="true">
                          <img src={tripImage} alt="" />
                        </span>
                        <div className="quotes-client-stack">
                          <div className="customer-name-line">
                            <span className="table-primary-text" title={tripLabel}>
                              {quote.tripTitle || `Trip to ${quote.destination}`}
                            </span>
                            <span className="quotes-code-pill">{quote.id}</span>
                            {(() => {
                              const qtType = getQuoteTypeMeta(quote, packages, groupTrips);
                              return (
                                <span className="quote-kind-pill" data-kind={qtType.kind}>
                                  {qtType.label}
                                </span>
                              );
                            })()}
                          </div>
                          <span className="quotes-trip-sub">
                            {quote.customerName} · {quote.travellers} pax
                          </span>
                        </div>
                      </div>

                      <div className="quotes-client-stack">
                        <span className="quotes-dest-cell" title={quote.destination}>
                          <MapPin size={13} />
                          <span>{quote.destination}</span>
                        </span>
                        <span className="quotes-trip-sub">{quote.travelDate}</span>
                      </div>

                      <div className="quotes-client-stack">
                        <div className="quotes-margin-cell">
                          <strong className="quotes-selling-val">
                            {formatCurrency(quote.sellingPrice)}
                          </strong>
                          {marginPct && (
                            <span className="quotes-margin-pct" data-positive={profit >= 0}>
                              {marginPct}%
                            </span>
                          )}
                        </div>
                        <span className="quotes-trip-sub">
                          Cost {formatCurrency(quote.costTotal)} · Profit {formatCurrency(profit)}
                        </span>
                      </div>

                      <div>
                        <StatusPill status={quote.status} />
                      </div>

                      <div className="package-list-actions">
                        <RowCrudIcons
                          label={`trip ${tripLabel}`}
                          onView={() => openView({ kind: "quote", id: quote.id })}
                          onEdit={() => openQuoteInTripBuilder(quote)}
                          onDelete={() =>
                            requestDelete({
                              kind: "quote",
                              id: quote.id,
                              label: `${quote.id} (${quote.tripTitle || quote.customerName})`,
                              detail: `Delete trip ${quote.id} (${quote.tripTitle || quote.customerName})?`,
                            })
                          }
                        />
                        <Button
                          variant="ghost"
                          size="icon"
                          className="icon-action-btn"
                          aria-label={`Open ${tripLabel} in builder`}
                          title={`Open ${tripLabel} in builder`}
                          onClick={() => openQuoteInTripBuilder(quote)}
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
                              <span className="expand-label">Client &amp; Lead</span>
                              <strong>
                                {quote.customerName} · {quote.leadId}
                              </strong>
                              <span className="person-subline">
                                {[quote.email, quote.phone].filter(Boolean).join(" · ") ||
                                  "No contact details"}
                              </span>
                            </div>
                            <div className="quotes-expand-card">
                              <span className="expand-label">Cost &amp; Margin</span>
                              <strong>
                                Sell {formatCurrency(quote.sellingPrice)} · Cost{" "}
                                {formatCurrency(quote.costTotal)} · Profit {formatCurrency(profit)}
                              </strong>
                            </div>
                            <div className="quotes-expand-card">
                              <span className="expand-label">Itinerary &amp; Notes</span>
                              <strong>
                                {quote.itinerary && quote.itinerary.length > 0
                                  ? `${quote.itinerary.length} scheduled day(s)`
                                  : "Standard itinerary"}
                              </strong>
                              {quote.notes && <span className="person-subline">{quote.notes}</span>}
                            </div>
                          </div>
                          <div className="table-expand-actions">
                            {quote.status === "Draft" && (
                              <Button
                                className="row-action"
                                variant="ghost"
                                size="sm"
                                onClick={() => markTripSent(quote)}
                              >
                                <Send size={13} /> Send
                              </Button>
                            )}
                            {(quote.status === "Sent" || quote.status === "Interested") && (
                              <Button
                                className="row-action convert-trip-btn"
                                size="sm"
                                onClick={() => acceptQuote(quote)}
                              >
                                <span>Convert to Trip</span>
                                <span className="convert-trip-arrows" aria-hidden="true">
                                  <span>&gt;</span>
                                  <span>&gt;</span>
                                  <span>&gt;</span>
                                </span>
                              </Button>
                            )}
                            <Button
                              className="row-action"
                              variant="ghost"
                              size="sm"
                              onClick={() => openQuoteInTripBuilder(quote)}
                            >
                              <Sparkles size={13} /> Open Builder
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
              {statusFilteredTrips.map((quote) => {
                const profit = quote.sellingPrice - quote.costTotal;
                const marginPct =
                  quote.sellingPrice > 0 ? ((profit / quote.sellingPrice) * 100).toFixed(1) : null;
                const tripImage =
                  packages.find(
                    (pkg) => pkg.country.toLowerCase() === quote.destination.toLowerCase(),
                  )?.image ?? packageImageFromKey(undefined, quote.destination);
                const tripLabel = quote.tripTitle || quote.id;

                return (
                  <article className="package-card" key={quote.id}>
                    <div className="package-image">
                      <img src={tripImage} alt={quote.destination} />
                      <span className="image-tag">
                        {quote.id} · {quote.travellers} pax
                      </span>
                      <StatusPill status={quote.status} />
                    </div>
                    <div className="package-card-copy">
                      <div className="package-card-top">
                        <div>
                          <span className="eyebrow">
                            {quote.destination} · {quote.travelDate}
                          </span>
                          <h3>{quote.tripTitle || `Trip to ${quote.destination}`}</h3>
                          <span className="package-card-sub">
                            {quote.customerName}
                            {quote.leadId ? ` · ${quote.leadId}` : ""}
                          </span>
                        </div>
                      </div>
                      <div className="package-inclusions">
                        {(() => {
                          const qtType = getQuoteTypeMeta(quote, packages, groupTrips);
                          return (
                            <span className="quote-kind-pill" data-kind={qtType.kind}>
                              {qtType.label}
                              {qtType.referenceId ? ` · ${qtType.referenceId}` : ""}
                            </span>
                          );
                        })()}
                        <span className="inclusion-pill">
                          <Users size={11} /> {quote.customerName}
                        </span>
                        {quote.itinerary && quote.itinerary.length > 0 && (
                          <span className="inclusion-pill">
                            <CalendarDays size={11} /> {quote.itinerary.length}{" "}
                            {quote.itinerary.length === 1 ? "day" : "days"}
                          </span>
                        )}
                        {quote.bookingId && (
                          <span className="inclusion-pill">
                            <Check size={11} /> {quote.bookingId}
                          </span>
                        )}
                      </div>
                      <div className="package-card-footer">
                        <span>
                          <span className="price-caption">
                            Cost {formatCurrency(quote.costTotal)} · Profit {formatCurrency(profit)}
                          </span>
                          <div className="quotes-margin-cell">
                            <strong className="price-value">
                              {formatCurrency(quote.sellingPrice)}
                            </strong>
                            {marginPct && (
                              <span className="quotes-margin-pct" data-positive={profit >= 0}>
                                {marginPct}%
                              </span>
                            )}
                          </div>
                        </span>
                        <span className="muted-copy">{quote.createdAt}</span>
                      </div>
                      <div className="package-actions">
                        <RowCrudIcons
                          label={`trip ${tripLabel}`}
                          onView={() => openView({ kind: "quote", id: quote.id })}
                          onEdit={() => openQuoteInTripBuilder(quote)}
                          onDelete={() =>
                            requestDelete({
                              kind: "quote",
                              id: quote.id,
                              label: `${quote.id} (${quote.tripTitle || quote.customerName})`,
                              detail: `Delete trip ${quote.id} (${quote.tripTitle || quote.customerName})?`,
                            })
                          }
                        />
                        <div className="package-card-cta-row">
                          {quote.status === "Draft" ? (
                            <Button variant="ghost" size="sm" onClick={() => markTripSent(quote)}>
                              <Send size={13} /> Send
                            </Button>
                          ) : quote.status === "Sent" || quote.status === "Interested" ? (
                            <Button
                              size="sm"
                              className="convert-trip-btn"
                              onClick={() => acceptQuote(quote)}
                            >
                              <span>Convert to Trip</span>
                              <span className="convert-trip-arrows" aria-hidden="true">
                                <span>&gt;</span>
                                <span>&gt;</span>
                                <span>&gt;</span>
                              </span>
                            </Button>
                          ) : quote.status === "Accepted" && quote.bookingId ? (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => chooseSection("Bookings")}
                            >
                              {quote.bookingId} <ArrowUpRight />
                            </Button>
                          ) : null}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openQuoteInTripBuilder(quote)}
                          >
                            Open <ArrowUpRight />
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
    }

    return renderTripBuilderForm();
  };

  const renderTripBuilderHeaderActions = (inlinePreview = false) => (
    <div className="heading-actions">
      {(activeLead || activeQuote) && (
        <Button
          type="button"
          variant="ghost"
          onClick={() => {
            resetTripBuilder();
            setJourneyStepOverride(null);
            setQuoteTargetLeadId(null);
            setQuoteMoveToProposalSentLeadId(null);
          }}
        >
          <Plus /> New quote
        </Button>
      )}
      <Button
        type="button"
        variant="outline"
        onClick={() => {
          if (inlinePreview) {
            setInlineQuotePreview(true);
          } else {
            setModal("quote");
          }
        }}
      >
        <FileText /> Preview
      </Button>
      <Button type="button" variant="secondary" onClick={() => saveQuoteFromTrip("Draft")}>
        Save draft
      </Button>
      <Button type="button" className="button-hero" onClick={() => saveQuoteFromTrip("Sent")}>
        <Send /> Send
      </Button>
    </div>
  );

  const renderTripBuilderForm = (options?: { inlineInView?: boolean; contentOnly?: boolean }) => {
    const leadLockedVendor = activeLead?.vendorSelection?.vendorId
      ? vendors.find((v) => v.id === activeLead.vendorSelection!.vendorId)
      : undefined;
    const tripVendorOptions = leadLockedVendor ? [leadLockedVendor] : availablePartners;
    const selectedVendor =
      tripVendorOptions.find((v) => v.id === selectedVendorId) ?? leadLockedVendor;
    const formHeaderActions = renderTripBuilderHeaderActions(
      Boolean(options?.inlineInView || options?.contentOnly),
    );

    const formContent = (
      <div className="modal-form-grid lead-adv-form package-form-stack">
        <PackageFormSummary
          ariaLabel="Trip builder preview"
          kicker={activeQuote ? `Updating ${activeQuote.id}` : "Custom Trip Builder"}
          title={`${tripTitle.trim() || "Untitled Trip"} · ${selectedCountry.trim() || "Destination TBD"}`}
          meta={[
            travellerName.trim() || "Client TBD",
            `${travellers} ${travellers === 1 ? "passenger" : "passengers"}`,
            `${tripDays}D / ${tripNights}N`,
            tripReturnDate
              ? `${tripDateLabel(travelDate)} → ${tripDateLabel(tripReturnDate)}`
              : tripDateLabel(travelDate),
            selectedVendor ? `DMC: ${selectedVendor.name}` : "",
          ]
            .filter(Boolean)
            .join(" · ")}
          statusText={activeQuote?.status ?? "Draft"}
          statusActive={activeQuote?.status === "Sent" || activeQuote?.status === "Accepted"}
          metricLabel="Sell Price"
          metricValue={totals.packageAmount > 0 ? formatCurrency(totals.packageAmount) : "Rate TBD"}
        />

        {!activeQuote && (
          <div
            className="wizard-steps quote-mode-switch"
            role="group"
            aria-label="Quote creation mode"
          >
            <button
              type="button"
              className="wizard-step"
              data-active="false"
              onClick={() => switchTripBuilderToQuoteMode("package")}
            >
              <span className="wizard-step-num">
                <Globe2 size={13} />
              </span>
              <span>From Package</span>
            </button>
            <button
              type="button"
              className="wizard-step"
              data-active="false"
              onClick={() => switchTripBuilderToQuoteMode("group")}
            >
              <span className="wizard-step-num">
                <Users size={13} />
              </span>
              <span>Group Batch</span>
            </button>
            <button type="button" className="wizard-step" data-active="true">
              <span className="wizard-step-num">
                <Sparkles size={13} />
              </span>
              <span>Custom Trip Builder</span>
            </button>
          </div>
        )}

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

        <div className="lead-form-layout">
          <div className="lead-form-col">
            <PackageFormSection
              step={1}
              icon={<Sparkles size={13} />}
              title="Trip Identity & Client Setup"
              subtitle="Trip title, client contact, route, duration, dates & local DMC partner"
              rightSlot={
                <span className="lead-pax-pill">
                  {travellers} {travellers === 1 ? "passenger" : "passengers"} · {tripDays}D /{" "}
                  {tripNights}N
                </span>
              }
            >
              <div className="lead-grid-2">
                <label className="field-label">
                  Title
                  <input
                    className="field-control"
                    value={tripTitle}
                    onChange={(event) => setTripTitle(event.target.value)}
                    placeholder="e.g. Bali Honeymoon Escape"
                  />
                </label>
                <ClientSelectField
                  label="Name"
                  value={travellerName}
                  onChangeValue={setTravellerName}
                  onSelectCustomer={(customer) => {
                    setTravellerName(customer.name);
                    setTravellerEmail(customer.email);
                    setTravellerPhone(customer.phone);
                  }}
                  customers={customers}
                  onCreateCustomer={createQuickCustomer}
                  onNotify={notify}
                  placeholder="Search or select client..."
                />
              </div>
              <div className="lead-grid-3">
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
              </div>
              <div className="lead-grid-2">
                <label className="field-label">
                  Vendor
                  <select
                    aria-label="Vendor"
                    className="field-control"
                    disabled={tripVendorOptions.length === 0}
                    value={selectedVendor?.id ?? selectedVendorId}
                    onChange={(event) => {
                      const nextId = event.target.value;
                      const picked = tripVendorOptions.find((item) => item.id === nextId);
                      if (picked) {
                        const sel = activeLead?.vendorSelection;
                        if (sel?.vendorId !== picked.id) {
                          setTripAdultRateOverride(undefined);
                          setTripChildRateOverride(undefined);
                        }
                        const commissionInr =
                          sel && sel.vendorId === picked.id && tripVendorBreakdown
                            ? tripVendorBreakdown.commissionInr
                            : undefined;
                        applyVendorToTripBuilder(picked, {
                          ...(sel?.country ? { country: sel.country } : {}),
                          ...(sel?.exchangeRate ? { exchangeRate: sel.exchangeRate } : {}),
                          ...(commissionInr !== undefined ? { commissionInr } : {}),
                        });
                      } else {
                        setSelectedVendorId(nextId);
                      }
                    }}
                  >
                    {tripVendorOptions.length > 0 ? (
                      tripVendorOptions.map((vendor) => (
                        <option key={vendor.id} value={vendor.id}>
                          {vendor.company} · {vendor.name} ({vendor.currency})
                        </option>
                      ))
                    ) : (
                      <option value="">No contracted local partner</option>
                    )}
                  </select>
                </label>
                <label className="field-label">
                  Passengers
                  <input
                    className="field-control"
                    type="number"
                    min={1}
                    max={50}
                    value={travellers}
                    onChange={(event) => {
                      const nextPax = Math.max(1, Number(event.target.value) || 1);
                      const nextAdults = Math.max(0, nextPax - tripChildren);
                      setTravellers(nextPax);
                      setTripAdults(nextAdults);
                      if (tripVendorSelection?.vendorId && tripSelectedVendor) {
                        const rates = resolveTripVendorRates(tripSelectedVendor, tripVendorSelection);
                        const bd = calculateVendorPricingBreakdown({
                          vendorId: tripSelectedVendor.id,
                          vendorName: tripSelectedVendor.name,
                          vendorCompany: tripSelectedVendor.company,
                          country: tripVendorSelection.country || tripSelectedVendor.country,
                          currency: tripSelectedVendor.currency,
                          exchangeRate: tripVendorSelection.exchangeRate,
                          adults: nextAdults,
                          children: tripChildren,
                          adultRate: rates.adultRate,
                          childRate: rates.childRate,
                          commissionType: tripVendorSelection.commissionType,
                          commissionValue: tripVendorSelection.commissionValue,
                        });
                        setServiceCharge(bd.commissionInr);
                      }
                    }}
                  />
                </label>
              </div>
              <div className="lead-grid-3">
                <label className="field-label">
                  Booked Date
                  <input
                    className="field-control"
                    type="date"
                    value={tripBookedDate}
                    onChange={(event) => setTripBookedDate(event.target.value)}
                  />
                </label>
                <label className="field-label">
                  Departure Date
                  <input
                    className="field-control"
                    type="date"
                    value={travelDate}
                    onChange={(event) => {
                      const nextDep = event.target.value;
                      setTravelDate(nextDep);
                      if (nextDep) {
                        setTripReturnDate(addDaysToIsoDate(nextDep, Math.max(0, tripNights)));
                      }
                    }}
                  />
                </label>
                <label className="field-label">
                  Return Date
                  <input
                    className="field-control"
                    type="date"
                    value={tripReturnDate}
                    min={travelDate || undefined}
                    onChange={(event) => {
                      const nextReturn = event.target.value;
                      setTripReturnDate(nextReturn);
                      if (travelDate && nextReturn) {
                        const diff = diffDaysBetweenIsoDates(travelDate, nextReturn);
                        if (diff !== null) {
                          const nextNights = Math.max(0, diff);
                          setTripNights(nextNights);
                          setTripDays(nextNights + 1);
                        }
                      }
                    }}
                  />
                </label>
              </div>
              <div className="lead-grid-2">
                <label className="field-label">
                  Days
                  <input
                    className="field-control"
                    type="number"
                    min={1}
                    value={tripDays}
                    onChange={(event) => {
                      const nextDays = Math.max(1, Number(event.target.value) || 1);
                      const nextNights = Math.max(0, nextDays - 1);
                      setTripDays(nextDays);
                      setTripNights(nextNights);
                      if (travelDate) {
                        setTripReturnDate(addDaysToIsoDate(travelDate, nextNights));
                      }
                    }}
                  />
                </label>
                <label className="field-label">
                  Nights
                  <input
                    className="field-control"
                    type="number"
                    min={0}
                    value={tripNights}
                    onChange={(event) => {
                      const nextNights = Math.max(0, Number(event.target.value) || 0);
                      setTripNights(nextNights);
                      setTripDays(nextNights + 1);
                      if (travelDate) {
                        setTripReturnDate(addDaysToIsoDate(travelDate, nextNights));
                      }
                    }}
                  />
                </label>
              </div>
              <div className="lead-grid-2">
                <label className="field-label">
                  Adults
                  <input
                    className="field-control"
                    type="number"
                    min={0}
                    max={50}
                    value={tripAdults}
                    onChange={(event) => {
                      const nextAdults = Math.max(0, Number(event.target.value) || 0);
                      setTripAdults(nextAdults);
                      setTravellers(Math.max(1, nextAdults + tripChildren));
                      if (tripVendorSelection?.vendorId && tripSelectedVendor) {
                        const rates = resolveTripVendorRates(tripSelectedVendor, tripVendorSelection);
                        const bd = calculateVendorPricingBreakdown({
                          vendorId: tripSelectedVendor.id,
                          vendorName: tripSelectedVendor.name,
                          vendorCompany: tripSelectedVendor.company,
                          country: tripVendorSelection.country || tripSelectedVendor.country,
                          currency: tripSelectedVendor.currency,
                          exchangeRate: tripVendorSelection.exchangeRate,
                          adults: nextAdults,
                          children: tripChildren,
                          adultRate: rates.adultRate,
                          childRate: rates.childRate,
                          commissionType: tripVendorSelection.commissionType,
                          commissionValue: tripVendorSelection.commissionValue,
                        });
                        setServiceCharge(bd.commissionInr);
                      }
                    }}
                  />
                </label>
                <label className="field-label">
                  Children
                  <input
                    className="field-control"
                    type="number"
                    min={0}
                    max={50}
                    value={tripChildren}
                    onChange={(event) => {
                      const nextChildren = Math.max(0, Number(event.target.value) || 0);
                      setTripChildren(nextChildren);
                      setTravellers(Math.max(1, tripAdults + nextChildren));
                      if (tripVendorSelection?.vendorId && tripSelectedVendor) {
                        const rates = resolveTripVendorRates(tripSelectedVendor, tripVendorSelection);
                        const bd = calculateVendorPricingBreakdown({
                          vendorId: tripSelectedVendor.id,
                          vendorName: tripSelectedVendor.name,
                          vendorCompany: tripSelectedVendor.company,
                          country: tripVendorSelection.country || tripSelectedVendor.country,
                          currency: tripSelectedVendor.currency,
                          exchangeRate: tripVendorSelection.exchangeRate,
                          adults: tripAdults,
                          children: nextChildren,
                          adultRate: rates.adultRate,
                          childRate: rates.childRate,
                          commissionType: tripVendorSelection.commissionType,
                          commissionValue: tripVendorSelection.commissionValue,
                        });
                        setServiceCharge(bd.commissionInr);
                      }
                    }}
                  />
                </label>
              </div>
              {tripVendorBreakdown && (
                <div className="quote-margin-card" aria-label="Trip builder vendor breakdown">
                  <div className="lead-grid-2">
                    <label className="field-label">
                      {`Lead Adult Rate (${tripVendorBreakdown.currency})`}
                      <input
                        aria-label={`Trip Lead Adult Rate (${tripVendorBreakdown.currency})`}
                        className="field-control"
                        type="number"
                        min={0}
                        step="any"
                        value={tripVendorBreakdown.adultRate}
                        onChange={(event) => {
                          const nextAdultRate = Math.max(0, Number(event.target.value) || 0);
                          setTripAdultRateOverride(nextAdultRate);
                          if (tripVendorSelection && tripSelectedVendor) {
                            const bd = calculateVendorPricingBreakdown({
                              vendorId: tripSelectedVendor.id,
                              vendorName: tripSelectedVendor.name,
                              vendorCompany: tripSelectedVendor.company,
                              country: tripVendorSelection.country || tripSelectedVendor.country,
                              currency: tripSelectedVendor.currency,
                              exchangeRate: tripVendorSelection.exchangeRate,
                              adults: tripAdults,
                              children: tripChildren,
                              adultRate: nextAdultRate,
                              childRate: tripVendorBreakdown.childRate,
                              commissionType: tripVendorSelection.commissionType,
                              commissionValue: tripVendorSelection.commissionValue,
                            });
                            setServiceCharge(bd.commissionInr);
                            setSellingPrice(undefined);
                            if (activeLeadId) {
                              setLeads((current) =>
                                current.map((item) =>
                                  item.id === activeLeadId && item.vendorSelection
                                    ? {
                                        ...item,
                                        vendorSelection: {
                                          ...item.vendorSelection,
                                          adultRate: nextAdultRate,
                                          sameChildRate: nextAdultRate === tripVendorBreakdown.childRate,
                                        },
                                      }
                                    : item,
                                ),
                              );
                            }
                          }
                        }}
                      />
                    </label>
                    <label className="field-label">
                      {`Lead Child Rate (${tripVendorBreakdown.currency})`}
                      <input
                        aria-label={`Trip Lead Child Rate (${tripVendorBreakdown.currency})`}
                        className="field-control"
                        type="number"
                        min={0}
                        step="any"
                        value={tripVendorBreakdown.childRate}
                        onChange={(event) => {
                          const nextChildRate = Math.max(0, Number(event.target.value) || 0);
                          setTripChildRateOverride(nextChildRate);
                          if (tripVendorSelection && tripSelectedVendor) {
                            const bd = calculateVendorPricingBreakdown({
                              vendorId: tripSelectedVendor.id,
                              vendorName: tripSelectedVendor.name,
                              vendorCompany: tripSelectedVendor.company,
                              country: tripVendorSelection.country || tripSelectedVendor.country,
                              currency: tripSelectedVendor.currency,
                              exchangeRate: tripVendorSelection.exchangeRate,
                              adults: tripAdults,
                              children: tripChildren,
                              adultRate: tripVendorBreakdown.adultRate,
                              childRate: nextChildRate,
                              commissionType: tripVendorSelection.commissionType,
                              commissionValue: tripVendorSelection.commissionValue,
                            });
                            setServiceCharge(bd.commissionInr);
                            setSellingPrice(undefined);
                            if (activeLeadId) {
                              setLeads((current) =>
                                current.map((item) =>
                                  item.id === activeLeadId && item.vendorSelection
                                    ? {
                                        ...item,
                                        vendorSelection: {
                                          ...item.vendorSelection,
                                          childRate: nextChildRate,
                                          sameChildRate: tripVendorBreakdown.adultRate === nextChildRate,
                                        },
                                      }
                                    : item,
                                ),
                              );
                            }
                          }
                        }}
                      />
                    </label>
                  </div>
                  <div className="quote-margin-row">
                    <span>
                      Adult Cost ({tripVendorBreakdown.adults} ×{" "}
                      {formatVendorCurrency(
                        tripVendorBreakdown.adultRate,
                        tripVendorBreakdown.currency,
                      )}
                      )
                    </span>
                    <strong>
                      {formatVendorCurrency(
                        tripVendorBreakdown.adultCostLocal,
                        tripVendorBreakdown.currency,
                      )}
                    </strong>
                  </div>
                  <div className="quote-margin-row">
                    <span>
                      Child Cost ({tripVendorBreakdown.children} ×{" "}
                      {formatVendorCurrency(
                        tripVendorBreakdown.childRate,
                        tripVendorBreakdown.currency,
                      )}
                      )
                    </span>
                    <strong>
                      {formatVendorCurrency(
                        tripVendorBreakdown.childCostLocal,
                        tripVendorBreakdown.currency,
                      )}
                    </strong>
                  </div>
                  <div className="quote-margin-row">
                    <span>Total Vendor Cost</span>
                    <strong>
                      {formatVendorCurrency(
                        tripVendorBreakdown.totalVendorCostLocal,
                        tripVendorBreakdown.currency,
                      )}{" "}
                      ({formatCurrency(tripVendorBreakdown.totalVendorCostInr, "INR")})
                    </strong>
                  </div>
                  <div className="quote-margin-row">
                    <span>Company Commission</span>
                    <strong>
                      {formatVendorCurrency(
                        tripVendorBreakdown.commissionLocal,
                        tripVendorBreakdown.currency,
                      )}{" "}
                      ({formatCurrency(tripVendorBreakdown.commissionInr, "INR")})
                    </strong>
                  </div>
                  <div className="quote-margin-row is-total">
                    <span>Total with Commission / INR Equivalent</span>
                    <strong>
                      {formatVendorCurrency(
                        tripVendorBreakdown.totalWithCommissionLocal ??
                          tripVendorBreakdown.totalVendorCostLocal +
                            tripVendorBreakdown.commissionLocal,
                        tripVendorBreakdown.currency,
                      )}{" "}
                      (
                      {formatCurrency(
                        tripVendorBreakdown.totalWithCommissionInr ??
                          tripVendorBreakdown.totalVendorCostInr +
                            tripVendorBreakdown.commissionInr,
                        "INR",
                      )}
                      )
                    </strong>
                  </div>
                </div>
              )}
            </PackageFormSection>

            <PackageFormSection
              step={2}
              icon={<Wallet size={13} />}
              title="Trip Costs & Supplier Breakdown"
              subtitle={`Total Expenses: ${formatCurrency(totals.totalExpenses)}`}
            >
              <div className="package-expense-grid">
                {(Object.keys(expenseLabels) as ExpenseCategory[]).map((category) => (
                  <div className="field-block" key={category}>
                    <label className="field-label" htmlFor={`trip-expense-${category}`}>
                      {expenseLabels[category]}
                    </label>
                    <div className="money-input-wrap">
                      <span aria-hidden="true">₹</span>
                      <input
                        id={`trip-expense-${category}`}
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
                  </div>
                ))}
              </div>
            </PackageFormSection>

            <DayByDayItinerarySection
              step={3}
              startDate={travelDate}
              defaultImage={activeDestination?.image}
              itinerary={itinerary}
              onUpdate={setItinerary}
            />
          </div>

          <div className="lead-form-col package-right-sticky">
            <PackageFormSection
              step={4}
              icon={<Calculator size={13} />}
              title="Commission, Pricing & Margin"
              subtitle={`Suggested Sell: ${formatCurrency(totals.totalExpenses + serviceCharge)}`}
            >
              {activeDestination?.image && (
                <img
                  className="view-detail-banner"
                  src={activeDestination.image}
                  alt={`${selectedCountry || activeDestination.city} trip preview`}
                />
              )}

              <div
                className="package-summary-strip package-summary-2col"
                aria-label="Trip pricing summary"
              >
                <div>
                  <span>Cost</span>
                  <strong>{formatCurrency(totals.totalExpenses)}</strong>
                </div>
                <div>
                  <span>Commission</span>
                  <strong>{formatCurrency(serviceCharge)}</strong>
                </div>
                <div>
                  <span>Sell</span>
                  <strong>{formatCurrency(totals.packageAmount)}</strong>
                </div>
                <div>
                  <span>Profit</span>
                  <strong className={totals.grossProfit < 0 ? "is-negative" : "is-positive"}>
                    {formatCurrency(totals.grossProfit)} ({totals.profitMarginPercent.toFixed(1)}%)
                  </strong>
                </div>
              </div>

              <div className="lead-grid-2">
                <div className="field-block">
                  <label className="field-label" htmlFor="trip-builder-fee">
                    Commission
                  </label>
                  <div className="money-input-wrap">
                    <span aria-hidden="true">₹</span>
                    <input
                      id="trip-builder-fee"
                      className="field-control"
                      type="number"
                      min={0}
                      value={serviceCharge}
                      onChange={(event) =>
                        setServiceCharge(Math.max(0, Number(event.target.value) || 0))
                      }
                    />
                  </div>
                </div>
                <div className="field-block">
                  <label className="field-label" htmlFor="trip-builder-sell">
                    Sell price
                  </label>
                  <div className="money-input-wrap">
                    <span aria-hidden="true">₹</span>
                    <input
                      id="trip-builder-sell"
                      className="field-control"
                      type="number"
                      min={0}
                      value={sellingPrice ?? totalTripCost + serviceCharge}
                      onChange={(event) =>
                        setSellingPrice(
                          event.target.value.trim() === ""
                            ? undefined
                            : Math.max(0, Number(event.target.value) || 0),
                        )
                      }
                    />
                  </div>
                </div>
              </div>

              <ChargesTaxesSection
                idPrefix="trip-builder"
                baseAmount={sellingPrice ?? totalTripCost + serviceCharge}
                charges={tripCharges}
                onChange={setTripCharges}
              />
            </PackageFormSection>
          </div>
        </div>

        <div className="modal-footer lead-form-footer">
          <span className="lead-footer-hint">
            <Sparkles size={14} />
            Save a draft or send this quotation; convert to a trip booking only when confirmed
          </span>
          <div className="lead-footer-actions">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                if (options?.inlineInView) {
                  setInlineQuotePreview(false);
                  setViewInlineForm(null);
                } else if (options?.contentOnly) {
                  closeModal();
                } else {
                  setTripBuilderMode("list");
                }
              }}
            >
              Cancel
            </Button>
            <Button type="button" variant="secondary" onClick={() => saveQuoteFromTrip("Draft")}>
              Save Draft
            </Button>
            <Button type="button" className="button-hero" onClick={() => saveQuoteFromTrip("Sent")}>
              <Send size={14} /> Send Quote
            </Button>
          </div>
        </div>
      </div>
    );

    if (options?.inlineInView) {
      return (
        <>
          <div className="inline-view-form-header">
            <div className="inline-view-form-title">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="page-back-btn"
                aria-label="Back to Record Details"
                onClick={() => {
                  setInlineQuotePreview(false);
                  setViewInlineForm(null);
                }}
              >
                <ArrowLeft size={15} /> Back
              </Button>
              <div>
                <span className="eyebrow">Custom Trip Builder</span>
                <h2>{activeQuote ? `Edit Trip · ${activeQuote.id}` : "Build Custom Trip"}</h2>
              </div>
            </div>
            {formHeaderActions}
          </div>
          {formContent}
        </>
      );
    }

    if (options?.contentOnly) {
      return formContent;
    }

    const tripBuilderJourneyContent = !options?.inlineInView ? renderJourneyInlineContent() : null;

    return (
      <section
        className="module-form-page"
        aria-label={activeQuote ? `Edit Trip · ${activeQuote.id}` : "Build Custom Trip"}
      >
        <div className="module-form-page-header">
          <div className="module-form-page-title-row">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="page-back-btn"
              aria-label="Back to Trip Builder"
              onClick={() => {
                setJourneyStepOverride(null);
                setViewInlineForm(null);
                setInlineQuotePreview(false);
                setTripBuilderMode("list");
              }}
            >
              <ArrowLeft size={15} /> Back
            </Button>
            <div>
              <span className="eyebrow">Custom Trip Builder</span>
              <h1>{activeQuote ? `Edit Trip · ${activeQuote.id}` : "Build Custom Trip"}</h1>
            </div>
          </div>
          {!tripBuilderJourneyContent && formHeaderActions}
        </div>
        {!options?.inlineInView && renderJourneyWorkflowBar()}
        {tripBuilderJourneyContent ?? <div className="module-form-page-card">{formContent}</div>}
      </section>
    );
  };

  const renderQuotePreview = (onClosePreview: () => void) => {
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
          <span className="eyebrow">Quote{quoteCountry ? ` · ${quoteCountry}` : ""}</span>
          <h2>{tripTitle || (quoteCountry ? `Trip to ${quoteCountry}` : "Custom Itinerary")}</h2>
          <p>
            Prepared for {travellerName.trim() || "Client"} · {travellers} passengers · departure{" "}
            {tripDateLabel(travelDate)}.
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
                    (slot) =>
                      (slot.title ?? "").trim().length > 0 || slot.activity.trim().length > 0,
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
                        {filledSlots.map((slot) => {
                          const slotTitle = (slot.title ?? "").trim();
                          const slotDesc = slot.activity.trim();
                          return (
                            <li key={slot.id}>
                              <time>{formatItineraryTime(slot.time)}</time>
                              <span>
                                {slotTitle && <strong>{slotTitle}</strong>}
                                {slotTitle && slotDesc ? " — " : ""}
                                {slotDesc}
                              </span>
                            </li>
                          );
                        })}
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
            <Button variant="outline" onClick={onClosePreview}>
              Close
            </Button>
            <Button variant="secondary" type="button" onClick={() => saveQuoteFromTrip("Draft")}>
              Save Draft
            </Button>
            <Button className="button-hero" type="button" onClick={() => saveQuoteFromTrip("Sent")}>
              <Send size={14} /> Send Quote
            </Button>
          </div>
        </div>
      </div>
    );
  };

  const renderStrangersTrips = () => (
    <StrangersTripsModule
      groupTrips={groupTrips}
      leads={scopedLeads}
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
      onJoinMember={(trip) => openJoinGroupMember(trip)}
      onQuoteBatch={(trip) => openGroupTripQuoteModal(trip)}
      onAddGroupLead={openNewGroupLeadForTrip}
      onJoinLeadToBatch={(trip, lead) => openJoinGroupMember(trip, lead)}
      onQuoteLeadForBatch={(trip, lead) => openGroupTripQuoteModal(trip, lead)}
      onOpenLeadFollowUp={openFollowUpModal}
      onViewLead={(lead) => openView({ kind: "lead", id: lead.id })}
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
      leads={scopedLeads}
      groupTrips={groupTrips}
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
          current.map((item) => {
            if (!idSet.has(item.id)) return item;
            if ("assignedTo" in patch && !("assignedUserId" in patch)) {
              const matched = resolveAssignedUser(patch.assignedTo, users);
              const { assignedUserId: _prevUserId, ...rest } = item;
              return {
                ...rest,
                ...patch,
                ...(matched ? { assignedUserId: matched.id } : {}),
              };
            }
            return { ...item, ...patch };
          }),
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
      onBookLead={openWonConversionForLead}
      onJoinGroupTripFromLead={(lead) => openWonConversionForLead(lead)}
      onOpenTripBuilder={openLeadInTripBuilder}
      onRefreshReminders={() => {
        void loadDesk();
        notify("Follow-up reminders refreshed");
      }}
      onNotify={notify}
      renderStatusPill={(status) => <StatusPill status={status} />}
      assignableUsers={users}
      isAdmin={isAdmin}
      currentUserName={currentUser?.name ?? ""}
    />
  );

  const toggleBookingPayments = (bookingId: string) => {
    setExpandedBookingIds((current) => ({
      ...current,
      [bookingId]: !current[bookingId],
    }));
  };

  const renderBookings = () => {
    const totalPaidBookings = scopedBookings.reduce((sum, booking) => sum + booking.paid, 0);
    const totalBalanceBookings = scopedBookings.reduce(
      (sum, booking) =>
        booking.status === "Closed" ? sum : sum + Math.max(booking.amount - booking.paid, 0),
      0,
    );
    const confirmedCount = scopedBookings.filter(
      (booking) => booking.status === "Confirmed",
    ).length;
    const dueBookingsCount = scopedBookings.filter(
      (booking) => booking.status !== "Closed" && Math.max(booking.amount - booking.paid, 0) > 0,
    ).length;
    const collectionRate =
      grossSales > 0 ? Math.min(100, Math.round((totalPaidBookings / grossSales) * 100)) : 0;

    const bookingStageTabs: ReadonlyArray<{
      key: string;
      label: string;
      count: number;
    }> = [
      { key: "All bookings", label: "All", count: scopedBookings.length },
      ...statusOrder.map((status) => ({
        key: status,
        label: status,
        count: scopedBookings.filter((booking) => booking.status === status).length,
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
                  {scopedBookings.length} · {formatCompactINR(grossSales)}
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
                    <tr
                      className={`is-expandable-row${isExpanded ? " is-expanded-parent" : ""}`}
                      onClick={(event) =>
                        handleExpandableRowClick(event, () => toggleBookingPayments(booking.id))
                      }
                    >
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
                          <Button
                            variant="ghost"
                            size="icon"
                            className="icon-action-btn"
                            aria-label={`Print booking ${booking.id}`}
                            title="Print booking confirmation"
                            onClick={() => printBookingDocument(booking)}
                          >
                            <Printer size={14} />
                          </Button>
                          {booking.status !== "Closed" && remaining > 0 && (
                            <Button
                              className="row-action bookings-pay-btn"
                              variant="outline"
                              size="sm"
                              onClick={() => openIncomeForBooking(booking)}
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
                                <Button
                                  className="row-action"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => printBookingDocument(booking)}
                                  title="Print booking confirmation & statement"
                                >
                                  Print <Printer size={13} />
                                </Button>
                                {booking.status !== "Closed" && remaining > 0 && (
                                  <Button
                                    className="row-action"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => openIncomeForBooking(booking)}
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
    const draftCount = scopedQuotes.filter((quote) => quote.status === "Draft").length;
    const sentCount = scopedQuotes.filter((quote) => quote.status === "Sent").length;
    const interestedCount = scopedQuotes.filter((quote) => quote.status === "Interested").length;
    const acceptedCount = scopedQuotes.filter((quote) => quote.status === "Accepted").length;
    const declinedCount = scopedQuotes.filter((quote) => quote.status === "Declined").length;
    const activeQuoteValue = scopedQuotes
      .filter((quote) => quote.status !== "Declined")
      .reduce((sum, quote) => sum + quote.sellingPrice, 0);
    const avgMarginPct =
      activeQuoteValue > 0 ? Math.round((pipeline.quoteMargin / activeQuoteValue) * 100) : 0;
    const acceptanceRate =
      scopedQuotes.length > 0 ? Math.round((acceptedCount / scopedQuotes.length) * 100) : 0;

    const quoteStageTabs: ReadonlyArray<{
      key: string;
      label: string;
      count: number;
    }> = [
      { key: "All quotes", label: "All", count: scopedQuotes.length },
      { key: "Draft", label: "Draft", count: draftCount },
      { key: "Sent", label: "Sent", count: sentCount },
      { key: "Interested", label: "Interested", count: interestedCount },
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
                  {scopedQuotes.length} · {formatCompactINR(activeQuoteValue)}
                </span>
              </div>
            </div>

            <div className="leads-hero-right">
              <div className="leads-top-actions">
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
            <div className="leads-view-toggle" role="group" aria-label="Quote display mode">
              <button
                type="button"
                className="leads-view-btn"
                aria-label="Table view"
                data-active={quotesViewMode === "table"}
                onClick={() => setQuotesViewMode("table")}
                title="Flat quotes table"
              >
                <List size={15} />
              </button>
              <button
                type="button"
                className="leads-view-btn"
                aria-label="Batch view"
                data-active={quotesViewMode === "batch"}
                onClick={() => setQuotesViewMode("batch")}
                title="Group quotes by trip batch"
              >
                <Layers size={15} />
              </button>
            </div>
            <span className="quotes-count-pill">
              {filteredQuotes.length} of {quotes.length} quotes
            </span>
          </div>
        </div>

        {quotesViewMode === "batch" ? (
          (() => {
            const groupedBatches = new Map<
              string,
              {
                batch: TripBatch;
                clientName: string;
                clientTotalBatches: number;
                quotes: Quote[];
              }
            >();

            for (const quote of filteredQuotes) {
              const info = quoteBatchLookup.get(quote.id);
              const batchKey = info ? `${info.clientName}::${info.batch.id}` : `quote::${quote.id}`;
              const existing = groupedBatches.get(batchKey);
              if (existing) {
                existing.quotes.push(quote);
              } else {
                groupedBatches.set(batchKey, {
                  batch: info?.batch ?? {
                    id: quote.leadId || quote.id,
                    batchNumber: 1,
                    title: `${quote.destination} · ${quote.travelDate}`,
                    destination: quote.destination,
                    travelDate: quote.travelDate,
                    status: quote.status === "Accepted" ? "Booked" : "Quotes Sent",
                    lead: null,
                    quotes: [quote],
                    acceptedQuote: quote.status === "Accepted" ? quote : null,
                    bookings: [],
                    payments: [],
                    totalQuotedValue: quote.sellingPrice,
                    totalBookedValue: 0,
                    totalPaid: 0,
                    totalBalance: 0,
                    isEnded: false,
                  },
                  clientName: info?.clientName ?? quote.customerName,
                  clientTotalBatches: info?.clientTotalBatches ?? 1,
                  quotes: [quote],
                });
              }
            }

            const batchGroups = Array.from(groupedBatches.values()).sort((a, b) => {
              if (a.batch.isEnded !== b.batch.isEnded) return a.batch.isEnded ? 1 : -1;
              return b.batch.batchNumber - a.batch.batchNumber;
            });

            return (
              <div className="journey-batches-stack">
                {batchGroups.length === 0 ? (
                  <div className="empty-state quotes-empty-state">
                    <FileText size={20} />
                    <span>No quotes match the current filters.</span>
                  </div>
                ) : (
                  batchGroups.map(
                    ({ batch, clientName, clientTotalBatches, quotes: groupQuotes }) => {
                      const batchKey = `${clientName}::${batch.id}`;
                      const defaultExpanded =
                        !batch.isEnded && !(clientTotalBatches > 1 && batch.bookings.length > 0);
                      const isBatchOpen = expandedQuoteBatchIds[batchKey] ?? defaultExpanded;
                      const finalizedBooking = batch.bookings[0];

                      return (
                        <section
                          key={batchKey}
                          className="journey-batch-card"
                          data-status={batch.status}
                          data-ended={batch.isEnded}
                          data-expanded={isBatchOpen}
                          aria-label={`${clientName} Batch #${batch.batchNumber}`}
                        >
                          <header className="journey-batch-head">
                            <div className="journey-batch-head-main">
                              <span
                                className="journey-batch-num-box"
                                data-status={batch.status}
                                aria-hidden="true"
                              >
                                #{batch.batchNumber}
                              </span>
                              <div className="journey-batch-title-wrap">
                                <div className="journey-batch-badges">
                                  <span className="journey-batch-pill">
                                    <Layers size={12} /> Batch #{batch.batchNumber}
                                    {clientTotalBatches > 1 ? ` of ${clientTotalBatches}` : ""}
                                  </span>
                                  {batch.lead && (
                                    <span className="booking-code">{batch.lead.id}</span>
                                  )}
                                  <span className="journey-batch-status" data-status={batch.status}>
                                    {batch.status}
                                  </span>
                                </div>
                                <div className="journey-batch-heading">
                                  <strong>
                                    {clientName} · {batch.title}
                                  </strong>
                                  <span className="journey-batch-count-chip">
                                    {groupQuotes.length} quote{groupQuotes.length === 1 ? "" : "s"}
                                  </span>
                                  <span className="muted-copy">
                                    {batch.acceptedQuote
                                      ? `Final: ${batch.acceptedQuote.id}${
                                          finalizedBooking ? ` → ${finalizedBooking.id}` : ""
                                        }`
                                      : "Pending selection"}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="journey-batch-actions">
                              {batch.lead &&
                                batch.lead.status !== "Won" &&
                                batch.lead.status !== "Lost" && (
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => openQuoteForLead(batch.lead!)}
                                  >
                                    <Plus size={12} /> Add Quote
                                  </Button>
                                )}
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="journey-batch-toggle-btn"
                                aria-expanded={isBatchOpen}
                                onClick={() =>
                                  setExpandedQuoteBatchIds((current) => ({
                                    ...current,
                                    [batchKey]: !isBatchOpen,
                                  }))
                                }
                              >
                                {isBatchOpen ? (
                                  <>
                                    Hide <ChevronUp size={14} />
                                  </>
                                ) : (
                                  <>
                                    Show {groupQuotes.length} <ChevronDown size={14} />
                                  </>
                                )}
                              </Button>
                            </div>
                          </header>

                          {isBatchOpen && (
                            <div className="journey-batch-body">
                              <div className="data-surface table-scroll quotes-surface">
                                <table className="data-table data-table-compact quotes-table">
                                  <thead>
                                    <tr>
                                      <th>Quote</th>
                                      <th>Destination</th>
                                      <th>Travel</th>
                                      <th>Selling</th>
                                      <th>Status</th>
                                      <th>Action</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {groupQuotes.map((quote) => {
                                      const qtType = getQuoteTypeMeta(quote, packages, groupTrips);
                                      return (
                                        <tr key={quote.id}>
                                          <td>
                                            <div className="quotes-id-cluster">
                                              <span className="quotes-code-pill">{quote.id}</span>
                                              <div className="quotes-client-stack">
                                                <span className="table-primary-text">
                                                  {quote.tripTitle || quote.destination}
                                                </span>
                                                <span className="quotes-chip-row">
                                                  <span
                                                    className="quote-kind-pill"
                                                    data-kind={qtType.kind}
                                                  >
                                                    {qtType.label}
                                                    {qtType.referenceId
                                                      ? ` · ${qtType.referenceId}`
                                                      : ""}
                                                  </span>
                                                </span>
                                              </div>
                                            </div>
                                          </td>
                                          <td>{quote.destination}</td>
                                          <td>
                                            {quote.travelDate} · {quote.travellers} pax
                                          </td>
                                          <td>
                                            <strong>{formatCurrency(quote.sellingPrice)}</strong>
                                          </td>
                                          <td>
                                            <StatusPill status={quote.status} />
                                          </td>
                                          <td>
                                            <div className="row-actions row-actions-compact">
                                              <RowCrudIcons
                                                label={`quote ${quote.id}`}
                                                onView={() =>
                                                  openView({ kind: "quote", id: quote.id })
                                                }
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
                                              {(quote.status === "Sent" ||
                                                quote.status === "Interested") &&
                                                !batch.isEnded && (
                                                  <Button
                                                    className="row-action convert-trip-btn"
                                                    size="sm"
                                                    onClick={() => acceptQuote(quote)}
                                                  >
                                                    <span>Convert to Trip</span>
                                                  </Button>
                                                )}
                                            </div>
                                          </td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          )}
                        </section>
                      );
                    },
                  )
                )}
              </div>
            );
          })()
        ) : (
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
                  const batchInfo = quoteBatchLookup.get(quote.id);
                  const qtType = getQuoteTypeMeta(quote, packages, groupTrips);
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
                    updateQuoteStatus(quote.id, "Sent");
                  };

                  return (
                    <Fragment key={quote.id}>
                      <tr
                        className={`is-expandable-row${isExpanded ? " is-expanded-parent" : ""}`}
                        onClick={(event) => handleExpandableRowClick(event, toggleQuote)}
                      >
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
                              <span className="quotes-chip-row">
                                <span className="quote-kind-pill" data-kind={qtType.kind}>
                                  {qtType.label}
                                  {qtType.referenceId ? ` · ${qtType.referenceId}` : ""}
                                </span>
                                {quote.roomPreference && (
                                  <span className="quotes-batch-chip">{quote.roomPreference}</span>
                                )}
                                {batchInfo && batchInfo.clientTotalBatches > 1 && (
                                  <span
                                    className="quotes-batch-chip"
                                    data-ended={batchInfo.batch.isEnded}
                                  >
                                    Batch #{batchInfo.batch.batchNumber} · {batchInfo.batch.status}
                                  </span>
                                )}
                              </span>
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
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="icon-action-btn"
                              aria-label={`Print quote ${quote.id}`}
                              title={`Print quote ${quote.id}`}
                              onClick={() => printQuoteDocument(quote)}
                            >
                              <Printer size={15} />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="icon-action-btn icon-action-whatsapp"
                              aria-label={`Share quote ${quote.id} on WhatsApp`}
                              title={`Share quote ${quote.id} on WhatsApp`}
                              onClick={() => shareQuoteOnWhatsApp(quote)}
                            >
                              <MessageCircle size={15} />
                            </Button>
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
                            {(quote.status === "Sent" || quote.status === "Interested") && (
                              <Button
                                className="row-action convert-trip-btn"
                                size="sm"
                                onClick={() => acceptQuote(quote)}
                              >
                                <span>Convert to Trip</span>
                                <span className="convert-trip-arrows" aria-hidden="true">
                                  <span>&gt;</span>
                                  <span>&gt;</span>
                                  <span>&gt;</span>
                                </span>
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
                                  {quote.groupTripId && (
                                    <div className="quotes-expand-card">
                                      <span className="expand-label">Group Batch</span>
                                      <strong>
                                        {quote.groupTripId}
                                        {quote.roomPreference ? ` · ${quote.roomPreference}` : ""}
                                        {quote.tokenAmount && quote.tokenAmount > 0
                                          ? ` · Token ${formatCurrency(quote.tokenAmount)}`
                                          : ""}
                                      </strong>
                                    </div>
                                  )}
                                  {quote.notes && (
                                    <div className="quotes-expand-card">
                                      <span className="expand-label">Notes</span>
                                      <strong>{quote.notes}</strong>
                                    </div>
                                  )}
                                </div>
                                <div className="table-expand-actions">
                                  {(quote.status === "Draft" ||
                                    quote.status === "Sent" ||
                                    quote.status === "Interested") && (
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
                                      {quote.status !== "Interested" && (
                                        <Button
                                          className="row-action"
                                          variant="ghost"
                                          size="sm"
                                          onClick={() => updateQuoteStatus(quote.id, "Interested")}
                                        >
                                          Mark Interested
                                        </Button>
                                      )}
                                      <Button
                                        className="row-action convert-trip-btn"
                                        size="sm"
                                        onClick={() => acceptQuote(quote)}
                                      >
                                        <span>Convert to Trip</span>
                                        <span className="convert-trip-arrows" aria-hidden="true">
                                          <span>&gt;</span>
                                          <span>&gt;</span>
                                          <span>&gt;</span>
                                        </span>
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
                                  <Button
                                    className="row-action"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => printQuoteDocument(quote)}
                                  >
                                    <Printer size={13} /> Print
                                  </Button>
                                  <Button
                                    className="row-action icon-action-whatsapp"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => shareQuoteOnWhatsApp(quote)}
                                  >
                                    <MessageCircle size={13} /> WhatsApp
                                  </Button>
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
        )}
      </div>
    );
  };

  const renderVendors = () => {
    const verifiedVendorsCount = vendors.filter((item) => item.rating !== "New").length;
    const newVendorsCount = vendors.filter((item) => item.rating === "New").length;
    const dueVendorsCount = vendors.filter((item) => item.pending > 0).length;
    const countryOptions = Array.from(
      new Set(vendors.map((vendor) => vendor.country.trim()).filter(Boolean)),
    ).sort((a, b) => a.localeCompare(b));
    const countryCount = countryOptions.length;

    const statusFilteredVendors = filteredVendors.filter((vendor) => {
      const filterNeedle = vendorCountryFilter.trim().toLowerCase();
      const matchesCountry =
        !filterNeedle ||
        filterNeedle === "all" ||
        filterNeedle === "all countries" ||
        vendor.country.trim().toLowerCase().includes(filterNeedle);
      if (!matchesCountry) return false;
      if (vendorStatusFilter === "verified") return vendor.rating !== "New";
      if (vendorStatusFilter === "new") return vendor.rating === "New";
      if (vendorStatusFilter === "due") return vendor.pending > 0;
      return true;
    });

    const vendorTabs: ReadonlyArray<{
      key: "all" | "verified" | "new" | "due";
      label: string;
      count: number;
    }> = [
      { key: "all", label: "All", count: vendors.length },
      { key: "verified", label: "Verified", count: verifiedVendorsCount },
      { key: "new", label: "Onboarding", count: newVendorsCount },
      { key: "due", label: "Balance Due", count: dueVendorsCount },
    ];

    return (
      <div className="quotes-workspace packages-workspace">
        <SunlitHeroBanner
          title="Vendors"
          countLabel={`${vendors.length} · ${countryCount} ${countryCount === 1 ? "country" : "countries"}`}
          ariaLabel="Vendors command header"
          actions={
            <Button
              type="button"
              size="sm"
              className="button-hero leads-hero-add"
              onClick={openNewVendor}
            >
              <Plus size={14} />
              <span>Add Partner DMC</span>
            </Button>
          }
        />

        <div className="leads-insights-panel">
          <section className="dash-kpi-grid" aria-label="Vendors summary">
            <button
              type="button"
              className="dash-kpi-card"
              onClick={() => setVendorStatusFilter("all")}
            >
              <div className="dash-kpi-top">
                <span className="dash-kpi-icon-circle blue">
                  <Building2 size={18} />
                </span>
                <div className="dash-kpi-head-copy">
                  <span className="dash-kpi-label">Total Partners</span>
                  <strong className="dash-kpi-value">
                    {String(vendors.length).padStart(2, "0")}
                  </strong>
                </div>
              </div>
              <div className="dash-kpi-foot">
                <span className="dash-pill blue">{countryCount} countries</span>
                <span className="dash-kpi-hint">Supplier network</span>
              </div>
            </button>

            <button
              type="button"
              className="dash-kpi-card"
              onClick={() =>
                setVendorStatusFilter((current) => (current === "verified" ? "all" : "verified"))
              }
            >
              <div className="dash-kpi-top">
                <span className="dash-kpi-icon-circle green">
                  <BadgeCheck size={18} />
                </span>
                <div className="dash-kpi-head-copy">
                  <span className="dash-kpi-label">Verified DMCs</span>
                  <strong className="dash-kpi-value">
                    {String(verifiedVendorsCount).padStart(2, "0")}
                  </strong>
                </div>
              </div>
              <div className="dash-kpi-foot">
                <span className="dash-pill positive">Rated partners</span>
                <span className="dash-kpi-hint">Ready to assign</span>
              </div>
            </button>

            <button
              type="button"
              className="dash-kpi-card"
              onClick={() =>
                setVendorStatusFilter((current) => (current === "new" ? "all" : "new"))
              }
            >
              <div className="dash-kpi-top">
                <span className="dash-kpi-icon-circle amber">
                  <Sparkles size={18} />
                </span>
                <div className="dash-kpi-head-copy">
                  <span className="dash-kpi-label">Onboarding</span>
                  <strong className="dash-kpi-value">
                    {String(newVendorsCount).padStart(2, "0")}
                  </strong>
                </div>
              </div>
              <div className="dash-kpi-foot">
                <span className="dash-pill warning">New DMCs</span>
                <span className="dash-kpi-hint">Pending review</span>
              </div>
            </button>

            <button
              type="button"
              className="dash-kpi-card"
              onClick={() =>
                setVendorStatusFilter((current) => (current === "due" ? "all" : "due"))
              }
            >
              <div className="dash-kpi-top">
                <span className="dash-kpi-icon-circle purple">
                  <CircleDollarSign size={18} />
                </span>
                <div className="dash-kpi-head-copy">
                  <span className="dash-kpi-label">Payables Due</span>
                  <strong className="dash-kpi-value">{pendingVendorSummary}</strong>
                </div>
              </div>
              <div className="dash-kpi-foot">
                <span className="dash-pill purple">{dueVendorsCount} unsettled</span>
                <span className="dash-kpi-hint">Multi-currency</span>
              </div>
            </button>
          </section>
        </div>

        <div className="leads-toolbar leads-toolbar-unified packages-toolbar">
          <div className="leads-stage-tabs" role="tablist" aria-label="Vendor status filters">
            {vendorTabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={vendorStatusFilter === tab.key}
                className="leads-stage-pill"
                data-active={vendorStatusFilter === tab.key}
                onClick={() => setVendorStatusFilter(tab.key)}
              >
                <span>{tab.label}</span>
                <b>{tab.count}</b>
              </button>
            ))}
          </div>

          <div className="leads-toolbar-right">
            <CountrySelectField
              hideLabel
              ariaLabel="Filter vendors by country"
              className="vendor-country-select"
              countries={["All countries", ...countryOptions]}
              value={vendorCountryFilter === "all" ? "" : vendorCountryFilter}
              onChangeValue={(nextVal) => {
                const trimmed = nextVal.trim();
                if (!trimmed || trimmed.toLowerCase() === "all countries" || trimmed.toLowerCase() === "all") {
                  setVendorCountryFilter("all");
                } else {
                  setVendorCountryFilter(nextVal);
                }
              }}
              placeholder={`All countries (${countryCount})`}
            />
            <label className="leads-search-input">
              <Search size={15} />
              <input
                aria-label="Search partners"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search by company, contact, or territory..."
              />
              {query && (
                <button
                  type="button"
                  className="search-clear"
                  aria-label="Clear vendor search"
                  onClick={() => setQuery("")}
                >
                  <X size={13} />
                </button>
              )}
            </label>
            <span className="quotes-count-pill">
              {statusFilteredVendors.length} of {vendors.length} DMCs
            </span>
            <div className="leads-view-switch" role="group" aria-label="Vendors layout mode">
              <button
                type="button"
                className="leads-view-btn"
                aria-label="Cards view"
                data-active={vendorViewMode === "cards"}
                onClick={() => setVendorViewMode("cards")}
                title="Card grid view"
              >
                <LayoutGrid size={15} />
              </button>
              <button
                type="button"
                className="leads-view-btn"
                aria-label="List view"
                data-active={vendorViewMode === "list"}
                onClick={() => setVendorViewMode("list")}
                title="Structured list view"
              >
                <List size={15} />
              </button>
            </div>
          </div>
        </div>

        {statusFilteredVendors.length === 0 ? (
          <div className="empty-state">No partner DMCs match that filter.</div>
        ) : vendorViewMode === "list" ? (
          <div className="package-list">
            <div className="package-list-heading">
              <span>Partner</span>
              <span>Territory &amp; Contact</span>
              <span>Package Rates &amp; Due</span>
              <span>Status</span>
              <span>Actions</span>
            </div>
            {statusFilteredVendors.map((vendor) => {
              const isExpanded = Boolean(expandedVendorIds[vendor.id]);
              const { adultRate, childRate, sameChildRate } = getVendorAdultChildRates(vendor);
              const toggleExpand = () =>
                setExpandedVendorIds((current) => ({
                  ...current,
                  [vendor.id]: !current[vendor.id],
                }));
              return (
                <div className="customer-row-group" key={vendor.id}>
                  <div
                    className={`package-list-row is-expandable-row${isExpanded ? " is-expanded-parent" : ""}`}
                    onClick={(event) => handleExpandableRowClick(event, toggleExpand)}
                  >
                    <div className="quotes-id-cluster">
                      <RowExpandButton
                        expanded={isExpanded}
                        label={`vendor ${vendor.name}`}
                        onToggle={toggleExpand}
                      />
                      <div className="vendor-avatar">
                        <span>{initials(vendor.name)}</span>
                      </div>
                      <div className="quotes-client-stack">
                        <div className="customer-name-line">
                          <span className="table-primary-text" title={vendor.name}>
                            {vendor.name}
                          </span>
                          <span className="quotes-code-pill">{vendor.id}</span>
                        </div>
                        <span className="quotes-trip-sub">{vendor.company}</span>
                      </div>
                    </div>

                    <div className="quotes-client-stack">
                      <span className="quotes-dest-cell">
                        <MapPin size={13} />
                        <span>
                          {vendor.city}, {vendor.country}
                        </span>
                      </span>
                      <span className="quotes-trip-sub">
                        {[vendor.email, vendor.phone].filter(Boolean).join(" · ") || vendor.terms}
                      </span>
                    </div>

                    <div className="quotes-client-stack">
                      <strong className="quotes-selling-val">
                        Adult {formatVendorCurrency(adultRate, vendor.currency)}
                        {sameChildRate
                          ? " · Child same"
                          : ` · Child ${formatVendorCurrency(childRate, vendor.currency)}`}
                      </strong>
                      <span className="quotes-trip-sub">
                        Due {formatVendorCurrency(vendor.pending, vendor.currency)} · {vendor.terms}
                      </span>
                    </div>

                    <div>
                      <StatusPill status={vendor.rating === "New" ? "Draft" : "Confirmed"} />
                    </div>

                    <div className="package-list-actions">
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
                      <Button
                        variant="ghost"
                        size="icon"
                        className="icon-action-btn"
                        aria-label={`Contact ${vendor.company}`}
                        title={`Contact ${vendor.company}`}
                        onClick={() => {
                          if (vendor.email) window.location.href = `mailto:${vendor.email}`;
                          else notify("Add contact details to message this partner");
                        }}
                      >
                        <Send size={14} />
                      </Button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="customer-expand-panel">
                      <div className="table-expand-top quotes-expand-panel">
                        <div className="quotes-expand-cards">
                          <div className="quotes-expand-card">
                            <span className="expand-label">Services Covered</span>
                            <div className="package-expand-pills">
                              {vendor.services.map((service) => (
                                <span className="inclusion-pill" key={service}>
                                  {service}
                                </span>
                              ))}
                            </div>
                          </div>
                          <div className="quotes-expand-card">
                            <span className="expand-label">Package Quotes · {vendor.currency}</span>
                            <strong>
                              {getVendorRateOptions(vendor)
                                .map(
                                  (opt) =>
                                    `${opt.packageName}: ${formatVendorCurrency(opt.adultRate, vendor.currency)}${
                                      opt.sameChildRate
                                        ? " (Same)"
                                        : ` / ${formatVendorCurrency(opt.childRate, vendor.currency)}`
                                    }`,
                                )
                                .join(" · ")}
                            </strong>
                          </div>
                          <div className="quotes-expand-card">
                            <span className="expand-label">Settlement &amp; Rating</span>
                            <strong>
                              {vendor.terms} · Rating {vendor.rating}
                              {vendor.rating !== "New" && " / 5.0"}
                            </strong>
                          </div>
                        </div>
                        <div className="table-expand-actions">
                          <Button
                            className="row-action"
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
                            <Check size={13} /> Settle Balance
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
            {statusFilteredVendors.map((vendor) => {
              const { adultRate, childRate, sameChildRate } = getVendorAdultChildRates(vendor);
              return (
              <article className="package-card" key={vendor.id}>
                <div className="package-card-band">
                  <div className="package-card-band-left">
                    <div className="vendor-avatar">
                      <span>{initials(vendor.name)}</span>
                    </div>
                    <span className="quotes-code-pill">{vendor.id}</span>
                  </div>
                  <StatusPill status={vendor.rating === "New" ? "Draft" : "Confirmed"} />
                </div>
                <div className="package-card-copy">
                  <div className="package-card-top">
                    <div>
                      <span className="eyebrow">
                        {vendor.city}, {vendor.country} · {vendor.terms}
                      </span>
                      <h3>{vendor.name}</h3>
                      <span className="package-card-sub">{vendor.company}</span>
                    </div>
                  </div>
                  <div className="package-inclusions">
                    {vendor.services.map((service) => (
                      <span className="inclusion-pill" key={service}>
                        <Check size={11} /> {service}
                      </span>
                    ))}
                  </div>
                  {(() => {
                    const rateOpts = getVendorRateOptions(vendor);
                    return (
                      <div className="vendor-rate-card">
                        <span className="eyebrow">Package Quotes · {vendor.currency}</span>
                        <div>
                          {rateOpts.map((opt) => (
                            <span key={opt.id}>
                              {opt.packageName}
                              <strong>
                                {formatVendorCurrency(opt.adultRate, vendor.currency)}
                                {opt.sameChildRate
                                  ? " (Same)"
                                  : ` / ${formatVendorCurrency(opt.childRate, vendor.currency)}`}
                              </strong>
                            </span>
                          ))}
                        </div>
                      </div>
                    );
                  })()}
                  <div className="package-card-footer">
                    <span>
                      <span className="price-caption">
                        Adult / Child · Due {formatVendorCurrency(vendor.pending, vendor.currency)}
                      </span>
                      <strong className="price-value">
                        {formatVendorCurrency(adultRate, vendor.currency)}
                        {sameChildRate
                          ? " (Same for child)"
                          : ` / ${formatVendorCurrency(childRate, vendor.currency)}`}
                      </strong>
                      {vendor.currency.toUpperCase() !== "INR" && adultRate > 0 && (
                        <span className="price-caption">
                          ≈ {formatCurrency(convertCurrencyToInr(adultRate, vendor.currency), "INR")} adult
                          {!sameChildRate
                            ? ` / ${formatCurrency(convertCurrencyToInr(childRate, vendor.currency), "INR")} child`
                            : ""}
                        </span>
                      )}
                    </span>
                    <span className="muted-copy">
                      Rating {vendor.rating}
                      {vendor.rating !== "New" && " / 5.0"}
                    </span>
                  </div>
                  <div className="package-actions">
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
                    <div className="package-card-cta-row">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          if (vendor.email) window.location.href = `mailto:${vendor.email}`;
                          else notify("Add contact details to message this partner");
                        }}
                      >
                        <Send size={13} /> Contact DMC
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
                </div>
              </article>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  const renderCustomers = () => {
    const normalized = query.toLowerCase().trim();
    const customerStatsById = new Map(
      scopedCustomers.map((customer) => [customer.id, countCustomerDocuments(customer)]),
    );
    const withDocsCount = scopedCustomers.filter(
      (customer) => (customerStatsById.get(customer.id)?.docCount ?? 0) > 0,
    ).length;
    const missingDocsCount = scopedCustomers.length - withDocsCount;
    const repeatClientsCount = scopedCustomers.filter((customer) => customer.trips > 1).length;
    const totalDocsCount = scopedCustomers.reduce(
      (sum, customer) => sum + (customerStatsById.get(customer.id)?.docCount ?? 0),
      0,
    );
    const totalMembersCount = scopedCustomers.reduce(
      (sum, customer) => sum + (customerStatsById.get(customer.id)?.memberCount ?? 0),
      0,
    );
    const totalClientSpend = scopedCustomers.reduce(
      (sum, customer) => sum + (customer.spent || 0),
      0,
    );
    const totalClientTrips = scopedCustomers.reduce(
      (sum, customer) => sum + (customer.trips || 0),
      0,
    );

    const filteredCustomers = scopedCustomers.filter((customer) => {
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
      { key: "all", label: "All", count: scopedCustomers.length },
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
                  {scopedCustomers.length} · {formatCompactINR(totalClientSpend)}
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
                  className={`customer-row customer-row-vault is-expandable-row${isExpanded ? " is-expanded-parent" : ""}`}
                  onClick={(event) => handleExpandableRowClick(event, toggleCustomer)}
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
    const normalizedAccQuery = query.toLowerCase().trim();
    const filteredAccounts = accounts.filter((account) => {
      const matchesType = accountStatusFilter === "all" || account.type === accountStatusFilter;
      const matchesSearch =
        normalizedAccQuery.length === 0 ||
        `${account.id} ${account.name} ${account.type} ${account.bankName ?? ""} ${account.accountNumber ?? ""}`
          .toLowerCase()
          .includes(normalizedAccQuery);
      return matchesType && matchesSearch;
    });

    const bankAccounts = accounts.filter((acc) => acc.type === "Bank");
    const cashAccounts = accounts.filter((acc) => acc.type === "Cash");
    const bankBalance = bankAccounts.reduce((sum, acc) => sum + acc.balance, 0);
    const cashBalance = cashAccounts.reduce((sum, acc) => sum + acc.balance, 0);

    const accountTabs: ReadonlyArray<{
      key: "all" | "Bank" | "Cash";
      label: string;
      count: number;
    }> = [
      { key: "all", label: "All Accounts", count: accounts.length },
      { key: "Bank", label: "Bank Accounts", count: bankAccounts.length },
      { key: "Cash", label: "Cash Drawer", count: cashAccounts.length },
    ];

    return (
      <div className="quotes-workspace packages-workspace">
        <SunlitHeroBanner
          title="Accounts"
          countLabel={`${accounts.length} accounts · ${formatCurrency(totalCashOnHand)}`}
          ariaLabel="Accounts command header"
          actions={
            <>
              {canUserAccessSection(currentUser, "Transactions") && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="dash-hero-btn-soft"
                  onClick={() => chooseSection("Transactions")}
                >
                  <ArrowLeftRight size={14} />
                  <span>Transactions</span>
                </Button>
              )}
              <Button
                type="button"
                size="sm"
                className="button-hero leads-hero-add"
                onClick={() => openAccountModal()}
              >
                <Plus size={14} />
                <span>Bank account</span>
              </Button>
            </>
          }
        />

        <div className="leads-insights-panel">
          <section className="dash-kpi-grid" aria-label="Accounts summary">
            <button
              type="button"
              className="dash-kpi-card"
              onClick={() => setAccountStatusFilter("all")}
            >
              <div className="dash-kpi-top">
                <span className="dash-kpi-icon-circle green">
                  <WalletCards size={18} />
                </span>
                <div className="dash-kpi-head-copy">
                  <span className="dash-kpi-label">On Hand</span>
                  <strong className="dash-kpi-value">{formatCurrency(totalCashOnHand)}</strong>
                </div>
              </div>
              <div className="dash-kpi-foot">
                <span className="dash-pill positive">{accounts.length} accounts</span>
                <span className="dash-kpi-hint">Cash &amp; bank</span>
              </div>
            </button>

            <button
              type="button"
              className="dash-kpi-card"
              onClick={() =>
                setAccountStatusFilter((curr) => (curr === "Bank" ? "all" : "Bank"))
              }
            >
              <div className="dash-kpi-top">
                <span className="dash-kpi-icon-circle blue">
                  <Building2 size={18} />
                </span>
                <div className="dash-kpi-head-copy">
                  <span className="dash-kpi-label">Bank Balance</span>
                  <strong className="dash-kpi-value">{formatCurrency(bankBalance)}</strong>
                </div>
              </div>
              <div className="dash-kpi-foot">
                <span className="dash-pill blue">{bankAccounts.length} bank</span>
                <span className="dash-kpi-hint">Current accounts</span>
              </div>
            </button>

            <button
              type="button"
              className="dash-kpi-card"
              onClick={() =>
                setAccountStatusFilter((curr) => (curr === "Cash" ? "all" : "Cash"))
              }
            >
              <div className="dash-kpi-top">
                <span className="dash-kpi-icon-circle purple">
                  <Wallet size={18} />
                </span>
                <div className="dash-kpi-head-copy">
                  <span className="dash-kpi-label">Cash Drawer</span>
                  <strong className="dash-kpi-value">{formatCurrency(cashBalance)}</strong>
                </div>
              </div>
              <div className="dash-kpi-foot">
                <span className="dash-pill purple">{cashAccounts.length} cash</span>
                <span className="dash-kpi-hint">Desk drawer</span>
              </div>
            </button>

            <button
              type="button"
              className="dash-kpi-card"
              onClick={() => chooseSection("Bookings")}
            >
              <div className="dash-kpi-top">
                <span className="dash-kpi-icon-circle amber">
                  <CircleDollarSign size={18} />
                </span>
                <div className="dash-kpi-head-copy">
                  <span className="dash-kpi-label">Receivable</span>
                  <strong className="dash-kpi-value">
                    {formatCurrency(pendingCustomerPayments)}
                  </strong>
                </div>
              </div>
              <div className="dash-kpi-foot">
                <span className="dash-pill warning">Customer balance</span>
                <span className="dash-kpi-hint">
                  {vendorBalanceEntries.length > 0
                    ? `Vendors ${pendingVendorSummary}`
                    : "Open dues"}
                </span>
              </div>
            </button>
          </section>
        </div>

        <div className="leads-toolbar leads-toolbar-unified packages-toolbar">
          <div className="leads-stage-tabs" role="tablist" aria-label="Accounts filters">
            {accountTabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={accountStatusFilter === tab.key}
                className="leads-stage-pill"
                data-active={accountStatusFilter === tab.key}
                onClick={() => setAccountStatusFilter(tab.key)}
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
                aria-label="Search accounts"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Find account, bank, or A/C number..."
              />
              {query && (
                <button
                  type="button"
                  className="search-clear"
                  aria-label="Clear accounts search"
                  onClick={() => setQuery("")}
                >
                  <X size={13} />
                </button>
              )}
            </label>
            <span className="quotes-count-pill">
              {filteredAccounts.length} of {accounts.length} accounts
            </span>
            <div className="leads-view-switch" role="group" aria-label="Accounts layout mode">
              <button
                type="button"
                className="leads-view-btn"
                aria-label="Cards view"
                data-active={accountViewMode === "cards"}
                onClick={() => setAccountViewMode("cards")}
                title="Card grid view"
              >
                <LayoutGrid size={15} />
              </button>
              <button
                type="button"
                className="leads-view-btn"
                aria-label="List view"
                data-active={accountViewMode === "list"}
                onClick={() => setAccountViewMode("list")}
                title="Structured list view"
              >
                <List size={15} />
              </button>
            </div>
          </div>
        </div>

        {accountViewMode === "cards" ? (
          <div className="package-grid">
            {filteredAccounts.map((account) => {
              const accountEntryCount = allAccountTransactions.filter(
                (txn) => txn.accountId === account.id,
              ).length;
              return (
                <article className="package-card" key={account.id}>
                  <div className="package-card-band">
                    <div className="package-card-band-left">
                      <span className="quotes-code-pill">{account.id}</span>
                    </div>
                    <StatusPill status={account.type === "Cash" ? "Confirmed" : "Published"} />
                  </div>
                  <div className="package-card-copy">
                    <div className="package-card-top">
                      <div>
                        <span className="eyebrow">
                          {account.type === "Cash"
                            ? "Default cash"
                            : [account.bankName, account.accountNumber]
                                .filter(Boolean)
                                .join(" · ") || "Bank"}
                        </span>
                        <h3>{account.name}</h3>
                        <span className="package-card-sub">
                          {accountEntryCount} ledger{" "}
                          {accountEntryCount === 1 ? "entry" : "entries"} · Created{" "}
                          {account.createdAt}
                        </span>
                      </div>
                    </div>
                    <div className="package-card-footer">
                      <span>
                        <span className="price-caption">Current Balance</span>
                        <strong className="price-value">{formatCurrency(account.balance)}</strong>
                      </span>
                      <span className="muted-copy">{account.type}</span>
                    </div>
                    <div className="package-actions">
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
                      <div className="package-card-cta-row">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openTransactionModal(undefined, account.id)}
                        >
                          <Plus size={13} /> Entry
                        </Button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="accounts-ledger-stack">
            <div className="package-list">
              <div className="package-list-heading">
                <span>Account</span>
                <span>Institution &amp; Details</span>
                <span>Balance</span>
                <span>Type</span>
                <span>Actions</span>
              </div>
              {filteredAccounts.length === 0 ? (
                <div className="empty-state">No accounts match that search.</div>
              ) : (
                filteredAccounts.map((account) => {
                  const isExpanded = Boolean(expandedAccountIds[account.id]);
                  const toggleExpand = () =>
                    setExpandedAccountIds((current) => ({
                      ...current,
                      [account.id]: !current[account.id],
                    }));
                  const accountTxns = allAccountTransactions.filter(
                    (txn) => txn.accountId === account.id,
                  );

                  return (
                    <div className="customer-row-group" key={account.id}>
                      <div
                        className={`package-list-row is-expandable-row${isExpanded ? " is-expanded-parent" : ""}`}
                        onClick={(event) => handleExpandableRowClick(event, toggleExpand)}
                      >
                        <div className="quotes-id-cluster">
                          <RowExpandButton
                            expanded={isExpanded}
                            label={`account ${account.name}`}
                            onToggle={toggleExpand}
                          />
                          <div className="quotes-client-stack">
                            <div className="customer-name-line">
                              <span className="table-primary-text">{account.name}</span>
                              <span className="quotes-code-pill">{account.id}</span>
                            </div>
                            <span className="quotes-trip-sub">
                              {accountTxns.length} ledger{" "}
                              {accountTxns.length === 1 ? "entry" : "entries"}
                            </span>
                          </div>
                        </div>

                        <div className="quotes-client-stack">
                          <span>
                            {account.type === "Cash"
                              ? "Default cash"
                              : [account.bankName, account.accountNumber]
                                  .filter(Boolean)
                                  .join(" · ") || "Bank"}
                          </span>
                          <span className="quotes-trip-sub">Created {account.createdAt}</span>
                        </div>

                        <div>
                          <strong className="quotes-selling-val">
                            {formatCurrency(account.balance)}
                          </strong>
                        </div>

                        <div>
                          <StatusPill
                            status={account.type === "Cash" ? "Confirmed" : "Published"}
                          />
                        </div>

                        <div className="package-list-actions">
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
                      </div>

                      {isExpanded && (
                        <div className="customer-expand-panel">
                          <div className="table-expand-top quotes-expand-panel">
                            <div className="quotes-expand-cards">
                              <div className="quotes-expand-card">
                                <span className="expand-label">Account Metadata</span>
                                <strong>
                                  {account.type} · {account.bankName || "Agency Cash Drawer"}
                                </strong>
                                {account.accountNumber && (
                                  <span className="person-subline">
                                    A/C {account.accountNumber}
                                  </span>
                                )}
                              </div>
                              <div className="quotes-expand-card">
                                <span className="expand-label">Recent Entries</span>
                                <strong>
                                  {accountTxns.length > 0
                                    ? `${accountTxns[0]?.note} (${formatCurrency(accountTxns[0]?.amount ?? 0)})`
                                    : "No entries recorded"}
                                </strong>
                              </div>
                            </div>
                            <div className="table-expand-actions">
                              <Button
                                className="row-action"
                                variant="ghost"
                                size="sm"
                                onClick={() => openTransactionModal(undefined, account.id)}
                              >
                                <Plus size={13} /> Add Transaction
                              </Button>
                              {canUserAccessSection(currentUser, "Transactions") && (
                                <Button
                                  className="row-action"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => chooseSection("Transactions")}
                                >
                                  <ArrowLeftRight size={13} /> View Ledger
                                </Button>
                              )}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderTransactions = () => (
    <TransactionsModule
      accounts={accounts}
      transactions={allAccountTransactions}
      accountNameById={accountNameById}
      totalCashOnHand={totalCashOnHand}
      query={query}
      onQueryChange={setQuery}
      onAddTransaction={(accountId) => openTransactionModal(undefined, accountId)}
      onViewTransaction={(txn) => openView({ kind: "transaction", id: txn.id })}
      onEditTransaction={(txn) => openTransactionModal(txn)}
      onDeleteTransaction={(txn) =>
        requestDelete({
          kind: "transaction",
          id: txn.id,
          label: txn.note || txn.id,
          detail: `Delete transaction ${txn.id} (${formatCurrency(txn.amount)})?`,
        })
      }
      onNavigateAccounts={() => chooseSection("Finance")}
    />
  );

  const renderExpenses = () => (
    <ExpensesModule
      expenses={expenses}
      accountNameById={accountNameById}
      query={query}
      onQueryChange={setQuery}
      onAddExpense={() => openExpenseModal()}
      onViewExpense={(expense) => openView({ kind: "expense", id: expense.id })}
      onEditExpense={(expense) => openExpenseModal(expense)}
      onDeleteExpense={(expense) =>
        requestDelete({
          kind: "expense",
          id: expense.id,
          label: expense.title,
          detail: `Delete expense ${expense.title} (${formatCurrency(expense.amount)})?`,
        })
      }
      onMarkExpensePaid={markExpensePaid}
    />
  );

  const renderIncome = () => (
    <IncomeModule
      incomes={incomes}
      accountNameById={accountNameById}
      query={query}
      onQueryChange={setQuery}
      onAddIncome={() => openIncomeModal()}
      onViewIncome={(income) => openView({ kind: "income", id: income.id })}
      onEditIncome={(income) => openIncomeModal(income)}
      onDeleteIncome={(income) =>
        requestDelete({
          kind: "income",
          id: income.id,
          label: income.title,
          detail: `Delete income ${income.title} (${formatCurrency(income.amount)})?`,
        })
      }
      onMarkIncomeReceived={markIncomeReceived}
    />
  );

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

    const normalizedReportQuery = query.toLowerCase().trim();
    const filteredReports = reports.filter((report) => {
      const matchesSearch =
        normalizedReportQuery.length === 0 ||
        `${report.id} ${report.title} ${report.category} ${report.destination} ${report.status}`
          .toLowerCase()
          .includes(normalizedReportQuery);
      const matchesCategory =
        reportCategoryFilter === "all" || report.category === reportCategoryFilter;
      return matchesSearch && matchesCategory;
    });

    const reportTabs: ReadonlyArray<{
      key: "all" | ReportCategory;
      label: string;
      count: number;
    }> = [
      { key: "all", label: "All", count: reports.length },
      {
        key: "Sales",
        label: "Sales",
        count: reports.filter((r) => r.category === "Sales").length,
      },
      {
        key: "Pipeline",
        label: "Pipeline",
        count: reports.filter((r) => r.category === "Pipeline").length,
      },
      {
        key: "Finance",
        label: "Finance",
        count: reports.filter((r) => r.category === "Finance").length,
      },
      {
        key: "Operations",
        label: "Operations",
        count: reports.filter((r) => r.category === "Operations").length,
      },
    ];

    const liveDbArgs = { bookings, payments, leads, quotes, vendors, accounts };

    return (
      <div className="quotes-workspace packages-workspace">
        <SunlitHeroBanner
          title="Reports"
          countLabel={`${reports.length} · Live DB`}
          ariaLabel="Reports command header"
          actions={
            <>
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
                onClick={openNewReport}
              >
                <Plus size={14} />
                <span>Create Report</span>
              </Button>
            </>
          }
        />

        <div className="leads-insights-panel">
          <section className="dash-kpi-grid" aria-label="Reports summary">
            <button
              type="button"
              className="dash-kpi-card"
              onClick={() => setReportCategoryFilter("Sales")}
            >
              <div className="dash-kpi-top">
                <span className="dash-kpi-icon-circle blue">
                  <CircleDollarSign size={18} />
                </span>
                <div className="dash-kpi-head-copy">
                  <span className="dash-kpi-label">Gross Volume</span>
                  <strong className="dash-kpi-value">{formatCurrency(grossSales)}</strong>
                </div>
              </div>
              <div className="dash-kpi-foot">
                <span className="dash-pill blue">
                  {pipeline.bookingsOpen} open · {pipeline.closed} closed
                </span>
                <span className="dash-kpi-hint">Contracted sales</span>
              </div>
            </button>

            <button
              type="button"
              className="dash-kpi-card"
              onClick={() => setReportCategoryFilter("Pipeline")}
            >
              <div className="dash-kpi-top">
                <span className="dash-kpi-icon-circle amber">
                  <TrendingUp size={18} />
                </span>
                <div className="dash-kpi-head-copy">
                  <span className="dash-kpi-label">Lead Conversion</span>
                  <strong className="dash-kpi-value">{conversionRate}%</strong>
                </div>
              </div>
              <div className="dash-kpi-foot">
                <span className="dash-pill warning">
                  {wonLeads}/{leads.length} won
                </span>
                <span className="dash-kpi-hint">{pipeline.quotesOpen} quotes open</span>
              </div>
            </button>

            <button
              type="button"
              className="dash-kpi-card"
              onClick={() => setReportCategoryFilter("Finance")}
            >
              <div className="dash-kpi-top">
                <span className="dash-kpi-icon-circle green">
                  <WalletCards size={18} />
                </span>
                <div className="dash-kpi-head-copy">
                  <span className="dash-kpi-label">Collected</span>
                  <strong className="dash-kpi-value">{formatCurrency(collectedPayments)}</strong>
                </div>
              </div>
              <div className="dash-kpi-foot">
                <span className="dash-pill positive">Avg {formatCurrency(averageBooking)}</span>
                <span className="dash-kpi-hint">{formatCurrency(pipeline.outstanding)} due</span>
              </div>
            </button>

            <button
              type="button"
              className="dash-kpi-card"
              onClick={() => setReportCategoryFilter("all")}
            >
              <div className="dash-kpi-top">
                <span className="dash-kpi-icon-circle purple">
                  <MapPin size={18} />
                </span>
                <div className="dash-kpi-head-copy">
                  <span className="dash-kpi-label">Top Route</span>
                  <strong className="dash-kpi-value">
                    {popularDestination?.name ?? "No bookings"}
                  </strong>
                </div>
              </div>
              <div className="dash-kpi-foot">
                <span className="dash-pill purple">{popularDestination?.count ?? 0} bookings</span>
                <span className="dash-kpi-hint">Highest demand</span>
              </div>
            </button>
          </section>
        </div>

        <div className="leads-toolbar leads-toolbar-unified packages-toolbar">
          <div className="leads-stage-tabs" role="tablist" aria-label="Report category filters">
            {reportTabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={reportCategoryFilter === tab.key}
                className="leads-stage-pill"
                data-active={reportCategoryFilter === tab.key}
                onClick={() => setReportCategoryFilter(tab.key)}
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
                aria-label="Search reports"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Find report or metric..."
              />
              {query && (
                <button
                  type="button"
                  className="search-clear"
                  aria-label="Clear report search"
                  onClick={() => setQuery("")}
                >
                  <X size={13} />
                </button>
              )}
            </label>
            <span className="quotes-count-pill">
              {filteredReports.length} of {reports.length} reports
            </span>
            <div className="leads-view-switch" role="group" aria-label="Reports layout mode">
              <button
                type="button"
                className="leads-view-btn"
                aria-label="Cards view"
                data-active={reportViewMode === "cards"}
                onClick={() => setReportViewMode("cards")}
                title="Card grid view"
              >
                <LayoutGrid size={15} />
              </button>
              <button
                type="button"
                className="leads-view-btn"
                aria-label="List view"
                data-active={reportViewMode === "list"}
                onClick={() => setReportViewMode("list")}
                title="Structured list view"
              >
                <List size={15} />
              </button>
            </div>
          </div>
        </div>

        {filteredReports.length === 0 ? (
          <div className="empty-state">No reports match that filter.</div>
        ) : reportViewMode === "list" ? (
          <div className="package-list">
            <div className="package-list-heading">
              <span>Report</span>
              <span>Scope &amp; Period</span>
              <span>Live Metric</span>
              <span>Status</span>
              <span>Actions</span>
            </div>
            {filteredReports.map((report) => {
              const snap = computeReportSnapshot(report, liveDbArgs);
              const isExpanded = Boolean(expandedReportIds[report.id]);
              const toggleExpand = () =>
                setExpandedReportIds((current) => ({
                  ...current,
                  [report.id]: !current[report.id],
                }));
              return (
                <div className="customer-row-group" key={report.id}>
                  <div
                    className={`package-list-row is-expandable-row${isExpanded ? " is-expanded-parent" : ""}`}
                    onClick={(event) => handleExpandableRowClick(event, toggleExpand)}
                  >
                    <div className="quotes-id-cluster">
                      <RowExpandButton
                        expanded={isExpanded}
                        label={`report ${report.title}`}
                        onToggle={toggleExpand}
                      />
                      <div className="quotes-client-stack">
                        <div className="customer-name-line">
                          <span className="table-primary-text">{report.title}</span>
                          <span className="quotes-code-pill">{report.id}</span>
                        </div>
                        <span className="quotes-trip-sub">
                          {report.category} · {report.metrics.length} metrics
                        </span>
                      </div>
                    </div>

                    <div className="quotes-client-stack">
                      <span className="quotes-dest-cell">
                        <MapPin size={13} />
                        <span>{report.destination}</span>
                      </span>
                      <span className="quotes-trip-sub">{report.dateRange}</span>
                    </div>

                    <div className="quotes-client-stack">
                      <strong className="quotes-selling-val">{snap.primaryValue}</strong>
                      <span className="quotes-trip-sub">{snap.secondaryNote}</span>
                    </div>

                    <div>
                      <StatusPill status={report.status} />
                    </div>

                    <div className="package-list-actions">
                      <RowCrudIcons
                        label={`report ${report.title}`}
                        onView={() => openView({ kind: "report", id: report.id })}
                        onEdit={() => openEditReport(report)}
                        onDelete={() =>
                          requestDelete({
                            kind: "report",
                            id: report.id,
                            label: report.title,
                            detail: `Delete report ${report.id} (${report.title})?`,
                          })
                        }
                      />
                      <Button
                        variant="ghost"
                        size="icon"
                        className="icon-action-btn"
                        aria-label={`Export CSV for ${report.title}`}
                        title="Export Bookings CSV"
                        onClick={exportBookings}
                      >
                        <Download size={14} />
                      </Button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="customer-expand-panel">
                      <div className="table-expand-top quotes-expand-panel">
                        <div className="quotes-expand-cards">
                          <div className="quotes-expand-card">
                            <span className="expand-label">Included KPIs</span>
                            <div className="package-expand-pills">
                              {report.metrics.map((m) => (
                                <span className="inclusion-pill" key={m}>
                                  <Check size={11} /> {m}
                                </span>
                              ))}
                            </div>
                          </div>
                          <div className="quotes-expand-card">
                            <span className="expand-label">Live Snapshot</span>
                            <strong>
                              {snap.primaryLabel}: {snap.primaryValue}
                            </strong>
                            <span className="person-subline">{snap.secondaryNote}</span>
                          </div>
                          {report.notes && (
                            <div className="quotes-expand-card">
                              <span className="expand-label">Notes</span>
                              <span className="person-subline">{report.notes}</span>
                            </div>
                          )}
                        </div>
                        <div className="table-expand-actions">
                          <Button
                            className="row-action"
                            variant="ghost"
                            size="sm"
                            onClick={() => openView({ kind: "report", id: report.id })}
                          >
                            <Eye size={13} /> Open Report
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
            {filteredReports.map((report) => {
              const snap = computeReportSnapshot(report, liveDbArgs);
              return (
                <article className="package-card" key={report.id}>
                  <div className="package-card-band">
                    <div className="package-card-band-left">
                      <span className="quotes-code-pill">{report.id}</span>
                      <span className="inclusion-pill">{report.category}</span>
                    </div>
                    <StatusPill status={report.status} />
                  </div>
                  <div className="package-card-copy">
                    <div className="package-card-top">
                      <div>
                        <span className="eyebrow">
                          {report.destination} · {report.dateRange}
                        </span>
                        <h3>{report.title}</h3>
                        {report.notes && <span className="package-card-sub">{report.notes}</span>}
                      </div>
                    </div>
                    <div className="package-inclusions">
                      {report.metrics.map((metric) => (
                        <span className="inclusion-pill" key={metric}>
                          <Check size={11} /> {metric}
                        </span>
                      ))}
                    </div>
                    <div className="package-card-footer">
                      <span>
                        <span className="price-caption">{snap.primaryLabel}</span>
                        <strong className="price-value">{snap.primaryValue}</strong>
                      </span>
                      <span className="muted-copy">{snap.secondaryNote}</span>
                    </div>
                    <div className="package-actions">
                      <RowCrudIcons
                        label={`report ${report.title}`}
                        onView={() => openView({ kind: "report", id: report.id })}
                        onEdit={() => openEditReport(report)}
                        onDelete={() =>
                          requestDelete({
                            kind: "report",
                            id: report.id,
                            label: report.title,
                            detail: `Delete report ${report.id} (${report.title})?`,
                          })
                        }
                      />
                      <div className="package-card-cta-row">
                        <Button variant="ghost" size="sm" onClick={exportBookings}>
                          <Download size={13} /> CSV
                        </Button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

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
      </div>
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
        const linkedQuote = booking.quoteId
          ? quotes.find((item) => item.id === booking.quoteId)
          : undefined;
        const docsProgress = getBookingDocsProgress(booking, linkedCustomer);
        return (
          <BookingDetailCard
            booking={booking}
            linkedCustomer={linkedCustomer}
            linkedQuote={linkedQuote}
            docsProgress={docsProgress}
            bookingPayments={bookingPayments}
            accountNameById={accountNameById}
            renderStatusPill={(status) => <StatusPill status={status} />}
            actions={
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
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
                    size="sm"
                    onClick={() => openIncomeForBooking(booking)}
                  >
                    <HandCoins size={14} /> Record Pay
                  </Button>
                )}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => printBookingDocument(booking)}
                >
                  <Printer size={14} /> Print
                </Button>
                <Button
                  type="button"
                  className="button-hero"
                  size="sm"
                  onClick={() => {
                    setViewTarget(null);
                    openEditBooking(booking);
                  }}
                >
                  <Pencil size={14} /> Edit
                </Button>
              </>
            }
          />
        );
      }
      case "lead": {
        const lead = leads.find((item) => item.id === viewTarget.id);
        if (!lead) return null;
        const linkedPkg = lead.packageId
          ? packages.find((pkg) => pkg.id === lead.packageId)
          : undefined;

        return (
          <LeadDetailCard
            lead={lead}
            linkedPackage={linkedPkg}
            renderStatusPill={(status) => <StatusPill status={status} />}
            actions={
              <>
                {lead.status !== "Won" && lead.status !== "Lost" && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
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
                    size="sm"
                    onClick={() => openBookLead(lead, { inlineInView: true })}
                  >
                    <Plane size={14} /> Book now
                  </Button>
                )}
                <Button
                  type="button"
                  className="button-hero"
                  size="sm"
                  onClick={() => {
                    setViewTarget(null);
                    openEditLead(lead);
                  }}
                >
                  <Pencil size={14} /> Edit
                </Button>
              </>
            }
          />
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
                onClick={() =>
                  openBookTrip(
                    {
                      customerId: customer.id,
                      name: customer.name,
                      email: customer.email,
                      phone: customer.phone,
                    },
                    { inlineInView: true },
                  )
                }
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
        const quoteChargeSummary = calculateChargeSummary(
          extractBaseAmountFromTotal(quote.sellingPrice, quote.charges),
          quote.charges,
        );
        const quoteProfit =
          quote.sellingPrice - quoteChargeSummary.totalTaxesAndFees - quote.costTotal;
        const quoteMarginPct =
          quote.sellingPrice > 0 ? ((quoteProfit / quote.sellingPrice) * 100).toFixed(1) : "0.0";
        const quoteActiveCharges = PACKAGE_CHARGE_FIELDS.filter(
          (field) => (quote.charges?.[field.key] ?? 0) > 0,
        ).map((field) => ({
          key: field.key,
          label: field.label,
          amount: quote.charges?.[field.key] ?? 0,
        }));
        const quoteType = getQuoteTypeMeta(quote, packages, groupTrips);
        return (
          <div className="modal-form-grid lead-adv-form package-form-stack">
            <PackageFormSummary
              ariaLabel="Trip quote summary"
              kicker={`Quote · ${quote.id} · ${quoteType.label}`}
              title={`${quote.tripTitle} · ${quote.destination}`}
              meta={`${quote.customerName} · ${quote.travellers} pax · ${quote.travelDate}`}
              statusText={quote.status}
              statusActive={quote.status === "Sent" || quote.status === "Accepted"}
              metricLabel="Selling Price"
              metricValue={formatCurrency(quote.sellingPrice)}
            />

            <div className="lead-form-layout">
              <div className="lead-form-col">
                <PackageFormSection
                  step={1}
                  icon={<Sparkles size={13} />}
                  title="Trip & Client Overview"
                  subtitle="Client contact, travel schedule, and linked pipeline status"
                >
                  <div className="view-detail-grid">
                    <div className="view-detail-item">
                      <span className="price-caption">Quote ID</span>
                      <strong>{quote.id}</strong>
                    </div>
                    <div className="view-detail-item">
                      <span className="price-caption">Quote Type</span>
                      <div>
                        <span className="quote-kind-pill" data-kind={quoteType.kind}>
                          {quoteType.label}
                          {quoteType.referenceId ? ` · ${quoteType.referenceId}` : ""}
                        </span>
                      </div>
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
                    {quote.groupTripId && (
                      <div className="view-detail-item">
                        <span className="price-caption">Group Batch</span>
                        <strong>
                          {quote.groupTripId}
                          {quote.roomPreference ? ` · ${quote.roomPreference}` : ""}
                        </strong>
                      </div>
                    )}
                    <div className="view-detail-item">
                      <span className="price-caption">Created</span>
                      <strong>{quote.createdAt}</strong>
                    </div>
                  </div>
                </PackageFormSection>

                {(quote.itinerary && quote.itinerary.length > 0) || quote.notes ? (
                  <PackageFormSection
                    step={2}
                    icon={<CalendarDays size={13} />}
                    title="Itinerary & Notes"
                    subtitle={
                      quote.itinerary && quote.itinerary.length > 0
                        ? `${quote.itinerary.length} scheduled day(s)`
                        : "Proposal remarks"
                    }
                  >
                    {quote.notes && <p className="muted-copy">{quote.notes}</p>}
                    {quote.itinerary && quote.itinerary.length > 0 && (
                      <div className="view-detail-list">
                        {quote.itinerary.map((day) => (
                          <div className="view-detail-row" key={day.id}>
                            <span>
                              <strong>{day.day}</strong> · {day.title || "Day schedule"}
                            </span>
                            <span className="muted-copy">
                              {day.detail || `${day.slots.length} slot(s)`}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </PackageFormSection>
                ) : null}
              </div>

              <div className="lead-form-col package-right-sticky">
                <PackageFormSection
                  step={3}
                  icon={<Calculator size={13} />}
                  title="Pricing & Margin"
                  subtitle="Quoted selling rate, net supplier cost, and gross profit"
                >
                  <div className="package-summary-strip package-summary-2col">
                    <div>
                      <span>Selling Price</span>
                      <strong>{formatCurrency(quote.sellingPrice)}</strong>
                    </div>
                    <div>
                      <span>Cost Total</span>
                      <strong>{formatCurrency(quote.costTotal)}</strong>
                    </div>
                    <div>
                      <span>Est. Profit</span>
                      <strong className={quoteProfit < 0 ? "is-negative" : "is-positive"}>
                        {formatCurrency(quoteProfit)} ({quoteMarginPct}%)
                      </strong>
                    </div>
                    <div>
                      <span>Company Commission</span>
                      <strong>{formatCurrency(quote.serviceCharge ?? 0)}</strong>
                    </div>
                    {quote.pricePerPerson && quote.pricePerPerson > 0 && (
                      <div>
                        <span>Rate / Seat</span>
                        <strong>{formatCurrency(quote.pricePerPerson)}</strong>
                      </div>
                    )}
                    {quote.tokenAmount && quote.tokenAmount > 0 && (
                      <div>
                        <span>Token Deposit</span>
                        <strong>{formatCurrency(quote.tokenAmount)}</strong>
                      </div>
                    )}
                  </div>
                  {quoteActiveCharges.length > 0 && (
                    <div className="view-detail-list">
                      {quoteActiveCharges.map((row) => (
                        <div className="view-detail-row" key={row.key}>
                          <span>{row.label}</span>
                          <strong>
                            {row.key === "discount"
                              ? `−${formatCurrency(row.amount)}`
                              : formatCurrency(row.amount)}
                          </strong>
                        </div>
                      ))}
                    </div>
                  )}
                  {quote.vendorPricing && (
                    <div className="quote-margin-card" aria-label="Quote vendor cost breakdown">
                      <div className="quote-margin-row">
                        <span>Vendor</span>
                        <strong>
                          {quote.vendorPricing.vendorCompany || quote.vendorPricing.vendorName} (
                          {quote.vendorPricing.country})
                        </strong>
                      </div>
                      <div className="quote-margin-row">
                        <span>
                          Adult Cost ({quote.vendorPricing.adults} ×{" "}
                          {formatVendorCurrency(
                            quote.vendorPricing.adultRate,
                            quote.vendorPricing.currency,
                          )}
                          )
                        </span>
                        <strong>
                          {formatVendorCurrency(
                            quote.vendorPricing.adultCostLocal,
                            quote.vendorPricing.currency,
                          )}
                        </strong>
                      </div>
                      <div className="quote-margin-row">
                        <span>
                          Child Cost ({quote.vendorPricing.children} ×{" "}
                          {formatVendorCurrency(
                            quote.vendorPricing.childRate,
                            quote.vendorPricing.currency,
                          )}
                          )
                        </span>
                        <strong>
                          {formatVendorCurrency(
                            quote.vendorPricing.childCostLocal,
                            quote.vendorPricing.currency,
                          )}
                        </strong>
                      </div>
                      <div className="quote-margin-row">
                        <span>Total Vendor Cost</span>
                        <strong>
                          {formatVendorCurrency(
                            quote.vendorPricing.totalVendorCostLocal,
                            quote.vendorPricing.currency,
                          )}{" "}
                          ({formatCurrency(quote.vendorPricing.totalVendorCostInr, "INR")})
                        </strong>
                      </div>
                      <div className="quote-margin-row">
                        <span>Company Commission</span>
                        <strong>
                          {formatVendorCurrency(
                            quote.vendorPricing.commissionLocal,
                            quote.vendorPricing.currency,
                          )}{" "}
                          ({formatCurrency(quote.vendorPricing.commissionInr, "INR")})
                        </strong>
                      </div>
                      <div className="quote-margin-row is-total">
                        <span>Total with Commission / INR Equivalent</span>
                        <strong>
                          {formatVendorCurrency(
                            quote.vendorPricing.totalWithCommissionLocal ??
                              quote.vendorPricing.totalVendorCostLocal +
                                quote.vendorPricing.commissionLocal,
                            quote.vendorPricing.currency,
                          )}{" "}
                          (
                          {formatCurrency(
                            quote.vendorPricing.totalWithCommissionInr ??
                              quote.vendorPricing.totalVendorCostInr +
                                quote.vendorPricing.commissionInr,
                            "INR",
                          )}
                          )
                        </strong>
                      </div>
                    </div>
                  )}
                </PackageFormSection>
              </div>
            </div>

            <div className="modal-footer lead-form-footer">
              <span className="lead-footer-hint">
                <Sparkles size={14} />
                {section === "Quotes"
                  ? "Print, share on WhatsApp, or edit quote details"
                  : "Open in Trip Builder to adjust day-by-day costing or itinerary slots"}
              </span>
              <div className="lead-footer-actions">
                <Button type="button" variant="outline" onClick={() => printQuoteDocument(quote)}>
                  <Printer size={14} /> Print Quote
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="icon-action-whatsapp"
                  onClick={() => shareQuoteOnWhatsApp(quote)}
                >
                  <MessageCircle size={14} /> WhatsApp
                </Button>
                {section !== "Quotes" && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => openQuoteInTripBuilder(quote, { inlineInView: true })}
                  >
                    <Sparkles size={14} /> Trip Builder
                  </Button>
                )}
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
          vendorSelection: pkg.vendorSelection,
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
          ...(pkgSummary.conversionAmountInr > 0
            ? [
                {
                  key: "__conversion_amount__",
                  label: `Conversion Amount (${pkg.vendorSelection?.conversionPercent ?? 0}%)`,
                  amount: pkgSummary.conversionAmountInr,
                },
              ]
            : []),
        ];
        const displayExpenses =
          pkgSummary.totalExpenses > 0 ? pkgSummary.totalExpenses : (pkg.costTotal ?? 0);
        return (
          <div className="modal-form-grid lead-adv-form package-form-stack">
            <PackageFormSummary
              ariaLabel="Package summary"
              kicker={`Turnkey Program · ${pkg.id}`}
              title={`${pkg.title} · ${pkg.country}`}
              meta={`${pkg.nights}N / ${pkg.days}D · ${pkg.pricingBasis ?? "Per Person"}${
                pkg.hotelCategory ? ` · ${pkg.hotelCategory}` : ""
              }${pkg.mealPlan ? ` · ${pkg.mealPlan}` : ""}`}
              statusText={pkg.status}
              statusActive={pkg.status === "Published"}
              metricLabel={pkg.pricingBasis ?? "Per Person"}
              metricValue={formatCurrency(pkg.price)}
            />

            <div className="lead-form-layout">
              <div className="lead-form-col">
                <PackageFormSection
                  step={1}
                  icon={<Package size={13} />}
                  title="Program Identity & Stay Setup"
                  subtitle="Route, duration, hotel tier, and booking traction"
                >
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
                      <span className="price-caption">Duration &amp; Basis</span>
                      <strong>
                        {pkg.nights}N / {pkg.days}D · {pkg.pricingBasis ?? "Per Person"}
                      </strong>
                    </div>
                    {(pkg.category || pkg.hotelCategory || pkg.mealPlan) && (
                      <div className="view-detail-item">
                        <span className="price-caption">Category &amp; Stay</span>
                        <strong>
                          {[pkg.category, pkg.hotelCategory, pkg.mealPlan]
                            .filter(Boolean)
                            .join(" · ")}
                        </strong>
                      </div>
                    )}
                  </div>
                </PackageFormSection>

                {activeExpenseRows.length > 0 && (
                  <PackageFormSection
                    step={2}
                    icon={<Wallet size={13} />}
                    title="Expense Breakdown"
                    subtitle={`Total Expenses · ${formatCurrency(pkgSummary.totalExpenses)}`}
                  >
                    <div className="view-detail-list">
                      {activeExpenseRows.map((row) => (
                        <div className="view-detail-row" key={row.key}>
                          <span>{row.label}</span>
                          <strong>{formatCurrency(row.amount)}</strong>
                        </div>
                      ))}
                    </div>
                  </PackageFormSection>
                )}

                {pkg.itinerary && pkg.itinerary.length > 0 && (
                  <PackageFormSection
                    step={activeExpenseRows.length > 0 ? 3 : 2}
                    icon={<CalendarDays size={13} />}
                    title="Day-by-Day Itinerary"
                    subtitle={`${pkg.itinerary.length} scheduled ${
                      pkg.itinerary.length === 1 ? "day" : "days"
                    }`}
                  >
                    <div className="quote-itinerary">
                      {pkg.itinerary.map((day) => {
                        const filledSlots = sortSlotsChronologically(
                          day.slots.filter(
                            (slot) =>
                              (slot.title ?? "").trim().length > 0 ||
                              slot.activity.trim().length > 0,
                          ),
                        );
                        return (
                          <div className="quote-itinerary-day" key={day.id}>
                            <span className="quote-itinerary-day-head">
                              <b>{day.day}</b>
                              <span>
                                {day.title || "Day schedule"}
                                {day.detail ? ` — ${day.detail}` : ""}
                              </span>
                            </span>
                            {filledSlots.length > 0 && (
                              <ul className="quote-itinerary-slots">
                                {filledSlots.map((slot) => {
                                  const slotTitle = (slot.title ?? "").trim();
                                  const slotDesc = slot.activity.trim();
                                  return (
                                    <li key={slot.id}>
                                      <time>{formatItineraryTime(slot.time)}</time>
                                      <span>
                                        {slotTitle && <strong>{slotTitle}</strong>}
                                        {slotTitle && slotDesc ? " — " : ""}
                                        {slotDesc}
                                      </span>
                                    </li>
                                  );
                                })}
                              </ul>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </PackageFormSection>
                )}

                {(pkg.inclusions.length > 0 ||
                  (pkg.exclusions && pkg.exclusions.length > 0) ||
                  pkg.notes) && (
                  <PackageFormSection
                    step={
                      1 +
                      (activeExpenseRows.length > 0 ? 1 : 0) +
                      (pkg.itinerary && pkg.itinerary.length > 0 ? 1 : 0) +
                      1
                    }
                    icon={<ListChecks size={13} />}
                    title="Inclusions, Exclusions & Terms"
                    subtitle="Proposal highlights and package conditions"
                  >
                    {pkg.inclusions.length > 0 && (
                      <div className="package-inclusions">
                        {pkg.inclusions.map((inc) => (
                          <span className="inclusion-pill" key={inc}>
                            <Check size={11} /> {inc}
                          </span>
                        ))}
                      </div>
                    )}
                    {pkg.exclusions && pkg.exclusions.length > 0 && (
                      <div className="package-inclusions">
                        {pkg.exclusions.map((exc) => (
                          <span className="inclusion-pill" key={exc}>
                            <X size={11} /> {exc}
                          </span>
                        ))}
                      </div>
                    )}
                    {pkg.notes && <p className="muted-copy">{pkg.notes}</p>}
                  </PackageFormSection>
                )}
              </div>

              <div className="lead-form-col package-right-sticky">
                <PackageFormSection
                  step={3}
                  icon={<Calculator size={13} />}
                  title="Expense Summary & Rate"
                  subtitle={`Total Expenses · ${formatCurrency(displayExpenses)}`}
                >
                  <div className="package-summary-strip package-summary-2col">
                    <div>
                      <span>Total Expenses</span>
                      <strong>{formatCurrency(displayExpenses)}</strong>
                    </div>
                    <div>
                      <span>Base Rate</span>
                      <strong>{formatCurrency(pkg.price)}</strong>
                    </div>
                  </div>
                </PackageFormSection>
              </div>
            </div>

            <div className="modal-footer lead-form-footer">
              <span className="lead-footer-hint">
                <Sparkles size={14} />
                {pkg.bookings} confirmed bookings linked to this package
              </span>
              <div className="lead-footer-actions">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => printPackageDocument(pkg)}
                >
                  <Printer size={14} /> Print
                </Button>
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
          </div>
        );
      }
      case "vendor": {
        const vendor = vendors.find((item) => item.id === viewTarget.id);
        if (!vendor) return null;
        const rateOptions = getVendorRateOptions(vendor);
        const { adultRate, childRate, sameChildRate } = getVendorAdultChildRates(vendor);
        return (
          <div className="modal-form-grid lead-adv-form package-form-stack">
            <PackageFormSummary
              ariaLabel="Vendor partner summary"
              kicker={`Supplier Network · ${vendor.id}`}
              title={`${vendor.company} · ${vendor.name}`}
              meta={`${vendor.city}, ${vendor.country} · ${vendor.terms} · ${vendor.currency}`}
              statusText={vendor.rating === "New" ? "Onboarding" : `Rating ${vendor.rating}`}
              statusActive={vendor.rating !== "New"}
              metricLabel={rateOptions.length > 1 ? `Package Quotes (${rateOptions.length})` : "Adult / Child Rate"}
              metricValue={`${formatVendorCurrency(adultRate, vendor.currency)}${
                sameChildRate
                  ? " (Same)"
                  : ` / ${formatVendorCurrency(childRate, vendor.currency)}`
              }${rateOptions.length > 1 ? ` (+${rateOptions.length - 1})` : ""}`}
            />

            <div className="lead-form-layout">
              <div className="lead-form-col">
                <PackageFormSection
                  step={1}
                  icon={<Building2 size={13} />}
                  title="Partner Identity & Territory"
                  subtitle="Coordinator contact, territory, and covered services"
                >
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
                      <strong>
                        {[vendor.email, vendor.phone].filter(Boolean).join(" · ") || "—"}
                      </strong>
                    </div>
                    <div className="view-detail-item">
                      <span className="price-caption">Rating</span>
                      <strong>{vendor.rating}</strong>
                    </div>
                  </div>
                  {vendor.services.length > 0 && (
                    <div className="package-inclusions">
                      {vendor.services.map((service) => (
                        <span className="inclusion-pill" key={service}>
                          <Check size={11} /> {service}
                        </span>
                      ))}
                    </div>
                  )}
                </PackageFormSection>

                <PackageFormSection
                  step={2}
                  icon={<Wallet size={13} />}
                  title={`Package Quotes & Rates (${vendor.currency})`}
                  subtitle={`${rateOptions.length} quoted ${rateOptions.length === 1 ? "option" : "options"} for this DMC`}
                >
                  <div className="view-detail-list">
                    {rateOptions.map((opt) => (
                      <div className="view-detail-row" key={opt.id}>
                        <span>{opt.packageName}</span>
                        <strong>
                          Adult {formatVendorCurrency(opt.adultRate, vendor.currency)}
                          {opt.sameChildRate
                            ? " · Child same"
                            : ` · Child ${formatVendorCurrency(opt.childRate, vendor.currency)}`}
                        </strong>
                      </div>
                    ))}
                  </div>
                </PackageFormSection>
              </div>

              <div className="lead-form-col package-right-sticky">
                <PackageFormSection
                  step={3}
                  icon={<Calculator size={13} />}
                  title="Commercials & Payables"
                  subtitle="Daily rate, settlement terms, and outstanding dues"
                >
                  <div className="package-summary-strip package-summary-2col">
                    <div>
                      <span>Adult Rate</span>
                      <strong>
                        {formatVendorCurrency(adultRate, vendor.currency)}
                        {vendor.currency.toUpperCase() !== "INR" && adultRate > 0 && (
                          <small className="vendor-inr-sub">
                            {" "}
                            ≈ {formatCurrency(convertCurrencyToInr(adultRate, vendor.currency), "INR")}
                          </small>
                        )}
                      </strong>
                    </div>
                    <div>
                      <span>Child Rate</span>
                      <strong>
                        {formatVendorCurrency(childRate, vendor.currency)}
                        {sameChildRate ? " (Same)" : ""}
                      </strong>
                    </div>
                    <div>
                      <span>Settlement Terms</span>
                      <strong>{vendor.terms}</strong>
                    </div>
                    <div>
                      <span>Outstanding Due</span>
                      <strong className={vendor.pending > 0 ? "is-negative" : "is-positive"}>
                        {formatVendorCurrency(vendor.pending, vendor.currency)}
                      </strong>
                    </div>
                  </div>
                </PackageFormSection>
              </div>
            </div>

            <div className="modal-footer lead-form-footer">
              <span className="lead-footer-hint">
                <Sparkles size={14} />
                Contracted DMC rates feed directly into Trip Builder costing
              </span>
              <div className="lead-footer-actions">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    if (vendor.email) window.location.href = `mailto:${vendor.email}`;
                    else notify("Add contact details to message this partner");
                  }}
                >
                  <Send size={14} /> Contact DMC
                </Button>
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
          <div className="modal-form-grid lead-adv-form package-form-stack">
            <PackageFormSummary
              ariaLabel="Destination summary"
              kicker={`Places Catalogue · ${dest.country}`}
              title={dest.city}
              meta={`${dest.packageCount} packages · ${dest.vendorCount} vendors · ${dest.bookingCount} bookings`}
              statusText={dest.packageCount > 0 ? "Published" : "Draft"}
              statusActive={dest.packageCount > 0}
              metricLabel="Starting Rate"
              metricValue={dest.price > 0 ? formatCurrency(dest.price) : "Custom"}
            />

            <div className="lead-form-layout">
              <div className="lead-form-col">
                <PackageFormSection
                  step={1}
                  icon={<MapPin size={13} />}
                  title="Place Identity & Coverage"
                  subtitle="Destination banner and catalogue links"
                >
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
                  </div>
                </PackageFormSection>

                {matchedPackages.length > 0 && (
                  <PackageFormSection
                    step={2}
                    icon={<Globe2 size={13} />}
                    title={`Packages (${matchedPackages.length})`}
                    subtitle="Turnkey programs linked to this place"
                  >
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
                  </PackageFormSection>
                )}

                {matchedVendors.length > 0 && (
                  <PackageFormSection
                    step={matchedPackages.length > 0 ? 3 : 2}
                    icon={<Building2 size={13} />}
                    title={`Partners (${matchedVendors.length})`}
                    subtitle="Local DMC suppliers operating in this territory"
                  >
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
                  </PackageFormSection>
                )}
              </div>

              <div className="lead-form-col package-right-sticky">
                <PackageFormSection
                  step={4}
                  icon={<Calculator size={13} />}
                  title="Route Metrics"
                  subtitle="Live counts from database"
                >
                  <div className="package-summary-strip package-summary-2col">
                    <div>
                      <span>Packages</span>
                      <strong>{dest.packageCount} packages</strong>
                    </div>
                    <div>
                      <span>Vendors</span>
                      <strong>{dest.vendorCount} vendors</strong>
                    </div>
                    <div>
                      <span>Active Bookings</span>
                      <strong>{dest.bookingCount} bookings</strong>
                    </div>
                    <div>
                      <span>Min Nights</span>
                      <strong>{dest.nights > 0 ? `${dest.nights} nights` : "Custom"}</strong>
                    </div>
                  </div>
                </PackageFormSection>
              </div>
            </div>

            <div className="modal-footer lead-form-footer">
              <span className="lead-footer-hint">
                <Sparkles size={14} />
                Launch Trip Builder directly prefilled with {dest.city}
              </span>
              <div className="lead-footer-actions">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    closeModal();
                    resetTripBuilder();
                    chooseDestination(dest);
                    setModal("tripBuilder");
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
          </div>
        );
      }
      case "account": {
        const account = accounts.find((item) => item.id === viewTarget.id);
        if (!account) return null;
        const accountTxns = allAccountTransactions.filter((txn) => txn.accountId === account.id);
        const accIn = accountTxns
          .filter((t) => t.direction === "in")
          .reduce((s, t) => s + t.amount, 0);
        const accOut = accountTxns
          .filter((t) => t.direction === "out")
          .reduce((s, t) => s + t.amount, 0);
        return (
          <div className="modal-form-grid lead-adv-form package-form-stack">
            <PackageFormSummary
              ariaLabel="Account summary"
              kicker={`Accounts Ledger · ${account.id}`}
              title={account.name}
              meta={
                account.type === "Cash"
                  ? `Default cash · ${accountTxns.length} entries`
                  : `${[account.bankName, account.accountNumber].filter(Boolean).join(" · ") || "Bank"} · ${accountTxns.length} entries`
              }
              statusText={account.type}
              statusActive
              metricLabel="Balance"
              metricValue={formatCurrency(account.balance)}
            />

            <div className="lead-form-layout">
              <div className="lead-form-col">
                <PackageFormSection
                  step={1}
                  icon={<WalletCards size={13} />}
                  title="Account Details"
                  subtitle="Account identifier, bank metadata, and opening timestamp"
                >
                  <div className="view-detail-grid">
                    <div className="view-detail-item">
                      <span className="price-caption">Account ID</span>
                      <strong>{account.id}</strong>
                    </div>
                  </div>
                </PackageFormSection>

                {accountTxns.length > 0 && (
                  <PackageFormSection
                    step={2}
                    icon={<WalletCards size={13} />}
                    title={`Recent Entries (${accountTxns.length})`}
                    subtitle="Latest ledger movements on this account"
                  >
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
                  </PackageFormSection>
                )}
              </div>

              <div className="lead-form-col package-right-sticky">
                <PackageFormSection
                  step={3}
                  icon={<Calculator size={13} />}
                  title="Ledger Totals"
                  subtitle="Cumulative inflows vs outflows"
                >
                  <div className="package-summary-strip package-summary-2col">
                    <div>
                      <span>Money In</span>
                      <strong className="is-positive">{formatCurrency(accIn)}</strong>
                    </div>
                    <div>
                      <span>Money Out</span>
                      <strong className="is-negative">{formatCurrency(accOut)}</strong>
                    </div>
                    <div>
                      <span>Balance</span>
                      <strong>{formatCurrency(account.balance)}</strong>
                    </div>
                    <div>
                      <span>Entries</span>
                      <strong>{accountTxns.length}</strong>
                    </div>
                  </div>
                </PackageFormSection>
              </div>
            </div>

            <div className="modal-footer lead-form-footer">
              <span className="lead-footer-hint">
                <Sparkles size={14} />
                Open account settings to rename or adjust bank details
              </span>
              <div className="lead-footer-actions">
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
          </div>
        );
      }
      case "transaction": {
        const txn = accountTransactions.find((item) => item.id === viewTarget.id);
        if (!txn) return null;
        const accountName = accountNameById[txn.accountId] ?? txn.accountId;
        return (
          <div className="modal-form-grid lead-adv-form package-form-stack">
            <PackageFormSummary
              ariaLabel="Transaction summary"
              kicker={`Accounts Ledger · ${txn.id}`}
              title={txn.note || (txn.direction === "in" ? "Money In" : "Money Out")}
              meta={`${accountName} · ${txn.createdAt}`}
              statusText={txn.direction === "in" ? "Money In" : "Money Out"}
              statusActive={txn.direction === "in"}
              metricLabel="Amount"
              metricValue={formatCurrency(txn.amount)}
            />

            <div className="lead-form-layout">
              <div className="lead-form-col">
                <PackageFormSection
                  step={1}
                  icon={<WalletCards size={13} />}
                  title="Transaction Details"
                  subtitle="Ledger entry metadata and linked payment"
                >
                  <div className="view-detail-grid">
                    <div className="view-detail-item">
                      <span className="price-caption">Transaction ID</span>
                      <strong>{txn.id}</strong>
                    </div>
                    <div className="view-detail-item">
                      <span className="price-caption">Account</span>
                      <strong>{accountName}</strong>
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
                    {txn.expenseId && (
                      <div className="view-detail-item">
                        <span className="price-caption">Linked Expense</span>
                        <strong>{txn.expenseId}</strong>
                      </div>
                    )}
                    {txn.incomeId && (
                      <div className="view-detail-item">
                        <span className="price-caption">Linked Income</span>
                        <strong>{txn.incomeId}</strong>
                      </div>
                    )}
                  </div>
                </PackageFormSection>
              </div>
            </div>

            <div className="modal-footer lead-form-footer">
              <span className="lead-footer-hint">
                <Sparkles size={14} />
                Edit transaction amount, account, or note
              </span>
              <div className="lead-footer-actions">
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
          </div>
        );
      }
      case "report": {
        const report = reports.find((item) => item.id === viewTarget.id);
        if (!report) return null;
        const snap = computeReportSnapshot(report, {
          bookings,
          payments,
          leads,
          quotes,
          vendors,
          accounts,
        });
        const destFilter = report.destination.trim().toLowerCase();
        const matchingBookings = bookings.filter(
          (b) =>
            !destFilter ||
            destFilter === "all destinations" ||
            b.destination.toLowerCase().includes(destFilter),
        );
        return (
          <div className="modal-form-grid lead-adv-form package-form-stack">
            <PackageFormSummary
              ariaLabel="Report summary"
              kicker={`Report · ${report.id}`}
              title={report.title}
              meta={`${report.category} · ${report.dateRange} · ${report.destination}`}
              statusText={report.status}
              statusActive={report.status === "Published"}
              metricLabel={snap.primaryLabel}
              metricValue={snap.primaryValue}
            />

            <div className="lead-form-layout">
              <div className="lead-form-col">
                <PackageFormSection
                  step={1}
                  icon={<FileText size={13} />}
                  title="Report Scope"
                  subtitle={snap.secondaryNote}
                >
                  <div className="view-detail-grid">
                    <div className="view-detail-item">
                      <span className="price-caption">Category &amp; Window</span>
                      <strong>
                        {report.category} · {report.dateRange}
                      </strong>
                    </div>
                    <div className="view-detail-item">
                      <span className="price-caption">Destination Scope</span>
                      <strong>{report.destination}</strong>
                    </div>
                    <div className="view-detail-item">
                      <span className="price-caption">Status</span>
                      <div>
                        <StatusPill status={report.status} />
                      </div>
                    </div>
                  </div>
                  <div className="package-inclusions">
                    {report.metrics.map((metric) => (
                      <span className="inclusion-pill" key={metric}>
                        <Check size={11} /> {metric}
                      </span>
                    ))}
                  </div>
                  {report.notes && <p className="muted-copy">{report.notes}</p>}
                </PackageFormSection>

                <PackageFormSection
                  step={2}
                  icon={<ListChecks size={13} />}
                  title={`Matching Bookings (${matchingBookings.length})`}
                  subtitle="Live records contributing to this report"
                >
                  {matchingBookings.length === 0 ? (
                    <p className="muted-copy">No bookings match this destination scope yet.</p>
                  ) : (
                    <div className="view-detail-list">
                      {matchingBookings.slice(0, 6).map((b) => (
                        <div className="view-detail-row" key={b.id}>
                          <span>
                            <strong>{b.id}</strong> · {b.customer} ({b.destination})
                          </span>
                          <strong>
                            {formatCurrency(b.amount)} · Paid {formatCurrency(b.paid)}
                          </strong>
                        </div>
                      ))}
                    </div>
                  )}
                </PackageFormSection>
              </div>

              <div className="lead-form-col package-right-sticky">
                <PackageFormSection
                  step={3}
                  icon={<Calculator size={13} />}
                  title="Live Financial Snapshot"
                  subtitle="Computed directly from current DB state"
                >
                  <div className="package-summary-strip package-summary-2col">
                    <div>
                      <span>Gross Revenue</span>
                      <strong>{formatCurrency(snap.grossRevenue)}</strong>
                    </div>
                    <div>
                      <span>Collected</span>
                      <strong className="is-positive">
                        {formatCurrency(snap.collectedAmount)}
                      </strong>
                    </div>
                    <div>
                      <span>Lead Conversion</span>
                      <strong>
                        {snap.conversionPct}% ({snap.wonLeadsCount}/{snap.matchedLeadsCount})
                      </strong>
                    </div>
                    <div>
                      <span>Quoted Margin</span>
                      <strong className={snap.quotedProfit < 0 ? "is-negative" : "is-positive"}>
                        {formatCurrency(snap.quotedProfit)}
                      </strong>
                    </div>
                  </div>
                </PackageFormSection>
              </div>
            </div>

            <div className="modal-footer lead-form-footer">
              <span className="lead-footer-hint">
                <Sparkles size={14} />
                Export matching booking records to CSV or refine report filters
              </span>
              <div className="lead-footer-actions">
                <Button type="button" variant="outline" onClick={exportBookings}>
                  <Download size={14} /> Export CSV
                </Button>
                <Button
                  type="button"
                  className="button-hero"
                  onClick={() => {
                    setViewTarget(null);
                    openEditReport(report);
                  }}
                >
                  <Pencil size={14} /> Edit
                </Button>
              </div>
            </div>
          </div>
        );
      }
      case "expense": {
        const expense = expenses.find((item) => item.id === viewTarget.id);
        if (!expense) return null;
        const accountName = expense.accountId
          ? (accountNameById[expense.accountId] ?? expense.accountId)
          : "Unassigned";
        return (
          <div className="modal-form-grid lead-adv-form package-form-stack">
            <PackageFormSummary
              ariaLabel="Expense summary"
              kicker={`Expense Voucher · ${expense.id}`}
              title={expense.title}
              meta={`${expense.category} · ${expense.date} · ${expense.paymentMethod}`}
              statusText={expense.status}
              statusActive={expense.status === "Paid"}
              metricLabel="Amount"
              metricValue={formatCurrency(expense.amount)}
            />

            <div className="lead-form-layout">
              <div className="lead-form-col">
                <PackageFormSection
                  step={1}
                  icon={<Receipt size={13} />}
                  title="Expense Details"
                  subtitle="Category, settlement details, and linked booking or supplier"
                >
                  <div className="view-detail-grid">
                    <div className="view-detail-item">
                      <span className="price-caption">Expense ID</span>
                      <strong>{expense.id}</strong>
                    </div>
                    <div className="view-detail-item">
                      <span className="price-caption">Category</span>
                      <strong>{expense.category}</strong>
                    </div>
                    <div className="view-detail-item">
                      <span className="price-caption">Date</span>
                      <strong>{expense.date}</strong>
                    </div>
                    <div className="view-detail-item">
                      <span className="price-caption">Status</span>
                      <strong>{expense.status}</strong>
                    </div>
                    <div className="view-detail-item">
                      <span className="price-caption">Payment Method</span>
                      <strong>{expense.paymentMethod}</strong>
                    </div>
                    <div className="view-detail-item">
                      <span className="price-caption">Account</span>
                      <strong>{accountName}</strong>
                    </div>
                    {expense.bookingId && (
                      <div className="view-detail-item">
                        <span className="price-caption">Linked Booking</span>
                        <strong>{expense.bookingId}</strong>
                      </div>
                    )}
                    {expense.vendorName && (
                      <div className="view-detail-item">
                        <span className="price-caption">Linked Vendor</span>
                        <strong>{expense.vendorName}</strong>
                      </div>
                    )}
                    {expense.reference && (
                      <div className="view-detail-item">
                        <span className="price-caption">Reference / Bill #</span>
                        <strong>{expense.reference}</strong>
                      </div>
                    )}
                    {expense.transactionId && (
                      <div className="view-detail-item">
                        <span className="price-caption">Ledger Transaction</span>
                        <strong>{expense.transactionId}</strong>
                      </div>
                    )}
                    {expense.notes && (
                      <div className="view-detail-item">
                        <span className="price-caption">Notes</span>
                        <strong>{expense.notes}</strong>
                      </div>
                    )}
                  </div>
                </PackageFormSection>
              </div>
            </div>

            <div className="modal-footer lead-form-footer">
              <span className="lead-footer-hint">
                <Sparkles size={14} />
                {expense.transactionId
                  ? `Synced with Transactions ledger entry ${expense.transactionId}`
                  : "Mark as Paid to automatically post a Money Out entry to the Transactions ledger"}
              </span>
              <div className="lead-footer-actions">
                {expense.status !== "Paid" && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      markExpensePaid(expense);
                      setViewTarget(null);
                    }}
                  >
                    <WalletCards size={14} /> Mark Paid
                  </Button>
                )}
                <Button
                  type="button"
                  className="button-hero"
                  onClick={() => {
                    setViewTarget(null);
                    openExpenseModal(expense);
                  }}
                >
                  <Pencil size={14} /> Edit
                </Button>
              </div>
            </div>
          </div>
        );
      }
      case "income": {
        const income = incomes.find((item) => item.id === viewTarget.id);
        if (!income) return null;
        const accountName = income.accountId
          ? (accountNameById[income.accountId] ?? income.accountId)
          : "Unassigned";
        return (
          <div className="modal-form-grid lead-adv-form package-form-stack">
            <PackageFormSummary
              ariaLabel="Income summary"
              kicker={`Income Receipt · ${income.id}`}
              title={income.title}
              meta={`${income.category} · ${income.date} · ${income.paymentMethod}`}
              statusText={income.status}
              statusActive={income.status === "Received"}
              metricLabel="Amount"
              metricValue={`+${formatCurrency(income.amount)}`}
            />

            <div className="lead-form-layout">
              <div className="lead-form-col">
                <PackageFormSection
                  step={1}
                  icon={<TrendingUp size={13} />}
                  title="Income Details"
                  subtitle="Category, deposit account, and linked booking, client, or vendor"
                >
                  <div className="view-detail-grid">
                    <div className="view-detail-item">
                      <span className="price-caption">Income ID</span>
                      <strong>{income.id}</strong>
                    </div>
                    <div className="view-detail-item">
                      <span className="price-caption">Category</span>
                      <strong>{income.category}</strong>
                    </div>
                    <div className="view-detail-item">
                      <span className="price-caption">Date</span>
                      <strong>{income.date}</strong>
                    </div>
                    <div className="view-detail-item">
                      <span className="price-caption">Status</span>
                      <strong>{income.status}</strong>
                    </div>
                    <div className="view-detail-item">
                      <span className="price-caption">Payment Method</span>
                      <strong>{income.paymentMethod}</strong>
                    </div>
                    <div className="view-detail-item">
                      <span className="price-caption">Account</span>
                      <strong>{accountName}</strong>
                    </div>
                    {income.bookingId && (
                      <div className="view-detail-item">
                        <span className="price-caption">Linked Booking</span>
                        <strong>{income.bookingId}</strong>
                      </div>
                    )}
                    {income.paymentId && (
                      <div className="view-detail-item">
                        <span className="price-caption">Booking Payment</span>
                        <strong>{income.paymentId}</strong>
                      </div>
                    )}
                    {income.customerName && (
                      <div className="view-detail-item">
                        <span className="price-caption">Linked Client</span>
                        <strong>{income.customerName}</strong>
                      </div>
                    )}
                    {income.vendorName && (
                      <div className="view-detail-item">
                        <span className="price-caption">Linked Vendor</span>
                        <strong>{income.vendorName}</strong>
                      </div>
                    )}
                    {income.reference && (
                      <div className="view-detail-item">
                        <span className="price-caption">Reference / Receipt #</span>
                        <strong>{income.reference}</strong>
                      </div>
                    )}
                    {income.transactionId && (
                      <div className="view-detail-item">
                        <span className="price-caption">Ledger Transaction</span>
                        <strong>{income.transactionId}</strong>
                      </div>
                    )}
                    {income.notes && (
                      <div className="view-detail-item">
                        <span className="price-caption">Notes</span>
                        <strong>{income.notes}</strong>
                      </div>
                    )}
                  </div>
                </PackageFormSection>
              </div>
            </div>

            <div className="modal-footer lead-form-footer">
              <span className="lead-footer-hint">
                <Sparkles size={14} />
                {income.transactionId
                  ? `Synced with Transactions ledger entry ${income.transactionId}`
                  : "Mark as Received to automatically post a Money In entry to the Transactions ledger"}
              </span>
              <div className="lead-footer-actions">
                {income.status !== "Received" && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      markIncomeReceived(income);
                      setViewTarget(null);
                    }}
                  >
                    <WalletCards size={14} /> Mark Received
                  </Button>
                )}
                <Button
                  type="button"
                  className="button-hero"
                  onClick={() => {
                    setViewTarget(null);
                    openIncomeModal(income);
                  }}
                >
                  <Pencil size={14} /> Edit
                </Button>
              </div>
            </div>
          </div>
        );
      }
    }
  };

  const renderUsers = () => {
    if (!currentUser || !isAdmin) {
      return renderOverview();
    }
    return (
      <UsersModule
        users={users}
        currentUser={currentUser}
        leads={leads}
        query={query}
        onQueryChange={setQuery}
        onCreateUsers={(created) => {
          setUsers((current) => [...current, ...created]);
        }}
        onUpdateUser={(updated) => {
          setUsers((current) => current.map((item) => (item.id === updated.id ? updated : item)));
          if (updated.name) {
            setLeads((current) =>
              current.map((lead) =>
                lead.assignedUserId === updated.id ? { ...lead, assignedTo: updated.name } : lead,
              ),
            );
          }
        }}
        onDeleteUser={(user) =>
          requestDelete({
            kind: "user",
            id: user.id,
            label: user.name,
            detail: `Delete user ${user.name} (@${user.username})? Their assigned leads will remain in the pipeline.`,
          })
        }
        onLoginAsUser={(targetUser) => {
          const switched = loginAsUser(targetUser);
          if (!switched) return;
          const targetSection = getDefaultSectionForUser(targetUser);
          setQuery("");
          setSidebarOpen(false);
          closeAllFormPages();
          if (onSelectSection) {
            onSelectSection(targetSection);
          } else {
            setInternalSection(targetSection);
          }
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
        onNotify={notify}
      />
    );
  };

  const renderSettings = () => (
    <SettingsModule
      settings={agencySettings}
      onSaveSettings={updateAgencySettings}
      onNotify={notify}
    />
  );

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
      case "Transactions":
        return renderTransactions();
      case "Expenses":
        return renderExpenses();
      case "Income":
        return renderIncome();
      case "Reports":
        return renderReports();
      case "Users":
        return renderUsers();
      case "Settings":
        return renderSettings();
      default:
        return renderOverview();
    }
  };

  const allNavItems = [...primaryNavigation, ...secondaryNavigation];
  const activeNavItem = allNavItems.find((item) => item.label === section) ?? primaryNavigation[0]!;
  const ActiveSectionIcon = activeNavItem.icon;
  const activeNavGroup = primaryNavigation.some((item) => item.label === section)
    ? "Desk"
    : adminNavigation.some((item) => item.label === section)
      ? "Admin"
      : "Tools";
  const breadcrumbGroup =
    section === "Overview"
      ? null
      : adminNavigation.some((item) => item.label === section)
        ? "Admin"
        : catalogNavigation.some((item) => item.label === section)
          ? "Catalog"
          : financeNavigation.some((item) => item.label === section)
            ? "Finance"
            : "Sales & Trips";

  const activePageKey = vaultTarget
    ? `vault-${vaultTarget.mode}`
    : modal && modal !== "confirmDelete"
      ? `modal-${modal}`
      : `section-${section}`;

  const handleFormPageBack = () => {
    if (vaultTarget) {
      closeVaultPage();
      return;
    }
    if (modal === "tripBuilder" && inlineQuotePreview) {
      setInlineQuotePreview(false);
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
      case "tripBuilder":
        return {
          eyebrow: "Custom Trip Builder",
          title: activeQuote ? `Edit Trip · ${activeQuote.id}` : "Build Custom Trip",
        };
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
      case "destinationCreate":
        return {
          eyebrow: "Places Catalogue",
          title: "Add New Place",
        };
      case "destinationEdit":
        return {
          eyebrow: "Places Catalogue",
          title: `Edit Destination · ${placeForm.originalCountry}`,
        };
      case "report":
        return {
          eyebrow: "Analytics & Reporting",
          title: editingReport ? `Edit Report · ${editingReport.id}` : "Create Custom Report",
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
      case "expense":
        return {
          eyebrow: "Expenses",
          title: editingExpense ? `Edit Expense · ${editingExpense.id}` : "Record Expense",
        };
      case "income":
        return {
          eyebrow: "Income",
          title: editingIncome ? `Edit Income · ${editingIncome.id}` : "Record Income",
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

  const agencyDisplayName = agencySettings.companyName.trim() || "Shiv Travels and Holidays";
  const agencyShortLabel = agencySettings.brandShortName.trim() || "SHIV";
  const agencyLogoUrl = agencySettings.logoDataUrl.trim();

  if (!currentUser && isAuthHydrating) {
    return (
      <div className={isDark ? "shiv-app dark" : "shiv-app"}>
        <DeskLoadingSkeleton section={section} />
      </div>
    );
  }

  if (!currentUser) {
    return (
      <>
        <LoginPage
          onLogin={login}
          isDark={isDark}
          onToggleTheme={toggleTheme}
          agencySettings={agencySettings}
        />
        {notice && (
          <div className="notice-toast" role="status">
            <Check size={16} />
            {notice}
          </div>
        )}
      </>
    );
  }

  const handleExitToAdmin = () => {
    const exited = exitImpersonation();
    if (!exited) return;
    setQuery("");
    setSidebarOpen(false);
    closeAllFormPages();
    if (onSelectSection) {
      onSelectSection("Users");
    } else {
      setInternalSection("Users");
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className={isDark ? "shiv-app dark" : "shiv-app"}>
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
              onClick={() => chooseSection(getDefaultSectionForUser(currentUser))}
              aria-label={`${agencyShortLabel} home`}
            >
              <span className="brand-mark" data-has-logo={Boolean(agencyLogoUrl)}>
                {agencyLogoUrl ? (
                  <img src={agencyLogoUrl} alt={agencyDisplayName} className="brand-logo-img" />
                ) : (
                  <Compass size={18} />
                )}
              </span>
              <span className="brand-copy">
                <span className="brand-caption">Travel Desk</span>
                <span className="brand-word">{agencyDisplayName}</span>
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
            {visiblePrimaryNavigation.length > 0 && (
              <div className="sidebar-group sidebar-desk-group">
                <span className="sidebar-group-label">Workspace</span>
                <button
                  type="button"
                  className="sidebar-group-toggle"
                  data-active={activeNavGroup === "Desk"}
                  aria-expanded={sidebarDeskOpen}
                  onClick={() => {
                    if (sidebarCollapsed) {
                      chooseSection(visiblePrimaryNavigation[0]!.label);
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
                    {visiblePrimaryNavigation.map((item) => {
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
            )}

            {visibleCatalogNavigation.length > 0 && (
              <div className="sidebar-group">
                <span className="sidebar-group-label">Catalog</span>
                <div className="sidebar-nav-list">
                  {visibleCatalogNavigation.map((item) => {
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
            )}

            {visibleFinanceNavigation.length > 0 && (
              <div className="sidebar-group">
                <span className="sidebar-group-label">Finance</span>
                <div className="sidebar-nav-list">
                  {visibleFinanceNavigation.map((item) => {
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
            )}

            {visibleAdminNavigation.length > 0 && (
              <div className="sidebar-group">
                <span className="sidebar-group-label">Admin</span>
                <div className="sidebar-nav-list">
                  {visibleAdminNavigation.map((item) => {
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
            )}
          </nav>

          <div className="sidebar-bottom">
            {canUserAccessSection(currentUser, "Bookings") && (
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
            )}

            <div className="sidebar-user-card" aria-label="Signed in user">
              <div className="sidebar-user-avatar" data-role={currentUser.role}>
                {getUserInitials(currentUser.name)}
              </div>
              <div className="sidebar-user-meta">
                <strong>{currentUser.name}</strong>
                <span>{currentUser.role === "admin" ? "Administrator" : "Staff User"}</span>
              </div>
              <button
                type="button"
                className="sidebar-signout-btn"
                aria-label="Sign out"
                title="Sign out"
                onClick={logout}
              >
                <LogOut size={14} />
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
                  onClick={() => chooseSection(getDefaultSectionForUser(currentUser))}
                  title="Go to Home overview"
                >
                  {agencyLogoUrl ? (
                    <img
                      src={agencyLogoUrl}
                      alt=""
                      className="topbar-brand-logo"
                      aria-hidden="true"
                    />
                  ) : (
                    <Compass size={13} aria-hidden="true" />
                  )}
                  <span>{agencyDisplayName}</span>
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
              <div
                className="topbar-user-pill"
                title={`${currentUser.name} (${currentUser.email})`}
              >
                <ShieldCheck size={13} aria-hidden="true" />
                <span>{currentUser.name}</span>
                <em>{currentUser.role === "admin" ? "Admin" : "Staff"}</em>
              </div>
              {impersonatedByUser && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="topbar-exit-btn"
                  onClick={handleExitToAdmin}
                  aria-label="Exit to Admin"
                  title={`Exit ${currentUser.name} and return to ${impersonatedByUser.name}`}
                >
                  <ArrowLeft size={13} />
                  <span>Exit</span>
                </Button>
              )}
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="topbar-logout-btn"
                onClick={logout}
                aria-label="Sign out of workspace"
              >
                <LogOut size={13} />
                <span>Sign Out</span>
              </Button>
              {canUserAccessSection(currentUser, "Bookings") && (
                <Button className="header-cta" onClick={() => openBookTrip()}>
                  <Plus size={14} /> Book a Trip
                </Button>
              )}
            </div>
          </header>

          <main className="workspace-main page-enter" key={activePageKey}>
            {!hasAnyModule ? (
              <div className="empty-state">
                <p>
                  No workspace modules are enabled for {currentUser.name} yet. Ask your
                  Administrator to enable modules.
                </p>
                {impersonatedByUser ? (
                  <Button className="button-hero mt-3" onClick={handleExitToAdmin}>
                    <ArrowLeft size={14} /> Exit to Admin
                  </Button>
                ) : (
                  <Button className="button-hero mt-3" onClick={logout}>
                    <LogOut size={14} /> Sign Out
                  </Button>
                )}
              </div>
            ) : isLoading ? (
              <DeskLoadingSkeleton section={section} />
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
                  {modal === "tripBuilder" && !inlineQuotePreview && renderTripBuilderHeaderActions(true)}
                </div>

                {renderJourneyWorkflowBar()}

                {(() => {
                  const journeyContent = renderJourneyInlineContent();
                  return (
                    <>
                      {journeyContent}
                      {vaultTarget ? (
                        <div
                          className="module-form-page-card"
                          style={journeyContent ? { display: "none" } : undefined}
                        >
                          {(() => {
                            const targetBooking =
                              vaultTarget.mode === "booking"
                                ? (bookings.find((item) => item.id === vaultTarget.bookingId) ??
                                  null)
                                : null;
                            const targetCustomer =
                              vaultTarget.mode === "customer"
                                ? (customers.find((item) => item.id === vaultTarget.customerId) ??
                                  null)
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
                                  const returnAnchor = journeyReturnAnchor;
                                  setVaultTarget(null);
                                  if (returnAnchor) {
                                    restoreJourneyOrigin({
                                      origin: returnAnchor.origin,
                                      step: "booking",
                                    });
                                    openBookTrip(
                                      {
                                        customerId: savedCustomer.id,
                                        name: savedCustomer.name,
                                        email: savedCustomer.email,
                                        phone: savedCustomer.phone,
                                      },
                                      { inlineInView: true },
                                    );
                                  } else {
                                    openBookTrip({
                                      customerId: savedCustomer.id,
                                      name: savedCustomer.name,
                                      email: savedCustomer.email,
                                      phone: savedCustomer.phone,
                                    });
                                  }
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
                          })()}
                        </div>
                      ) : !journeyContent ? (
                        <div
                          className={`module-form-page-card ${
                            (modal === "quote" || (modal === "tripBuilder" && inlineQuotePreview)) &&
                            !vaultTarget
                              ? "quote-page-card"
                              : modal === "leadFollowUp" && !vaultTarget
                                ? "followup-page-card"
                                : ""
                          }`}
                        >
                          {modal === "book" && renderBookTripWizard()}
                          {modal === "package" && (
                            <PackageForm
                              key={editingPackage?.id ?? "new-package"}
                              form={packageForm}
                              setForm={setPackageForm}
                              editingPackage={editingPackage}
                              destinationSuggestions={packageDestinationSuggestions}
                              vendors={vendors}
                              onSubmit={savePackage}
                              onCancel={closeModal}
                            />
                          )}
                          {modal === "lead" && (
                            <LeadForm
                              form={leadForm}
                              setForm={setLeadForm}
                              editingLead={editingLead}
                              baselineForm={leadFormBaseline}
                              onStatusManualChange={() => setLeadStatusManualOverride(true)}
                              hasLinkedQuote={editingLead ? hasQuoteForLead(editingLead) : false}
                              hasLinkedBooking={
                                editingLead ? hasBookingForLead(editingLead) : false
                              }
                              customers={customers}
                              onCreateCustomer={createQuickCustomer}
                              onNotify={notify}
                              packages={packages}
                              groupTrips={groupTrips}
                              destinationSuggestions={packageDestinationSuggestions}
                              statusOptions={[...leadStatusOrder, "Lost" as LeadStatus]}
                              assignableUsers={users}
                              isAdmin={isAdmin}
                              currentUserName={currentUser.name}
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
                                <form
                                  className="modal-form-grid"
                                  onSubmit={recordGroupMemberPayment}
                                >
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
                              const bookingPayments = paymentsForBooking(
                                payments,
                                paymentBooking.id,
                              );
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
                                          <div
                                            className="payment-history-mini-row"
                                            key={payment.id}
                                          >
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
                                      {editingPayment ? "Update Payment" : "Record Payment"}{" "}
                                      <Check />
                                    </Button>
                                  </div>
                                </form>
                              );
                            })()}
                          {modal === "bank" && (
                            <BankAccountForm
                              form={bankForm}
                              setForm={setBankForm}
                              editingAccount={editingAccount}
                              linkedEntriesCount={
                                editingAccount
                                  ? allAccountTransactions.filter(
                                      (txn) => txn.accountId === editingAccount.id,
                                    ).length
                                  : 0
                              }
                              onSubmit={saveBankAccount}
                              onCancel={closeModal}
                            />
                          )}
                          {modal === "transaction" && (
                            <TransactionForm
                              form={txnForm}
                              setForm={setTxnForm}
                              accounts={accounts}
                              editingTransaction={editingTransaction}
                              onSubmit={saveAccountTransaction}
                              onCancel={closeModal}
                            />
                          )}
                          {modal === "expense" && (
                            <ExpenseForm
                              form={expenseForm}
                              setForm={setExpenseForm}
                              accounts={accounts}
                              vendors={vendors}
                              bookings={bookings}
                              editingExpense={editingExpense}
                              onSubmit={saveExpense}
                              onCancel={closeModal}
                            />
                          )}
                          {modal === "income" && (
                            <IncomeForm
                              form={incomeForm}
                              setForm={setIncomeForm}
                              accounts={accounts}
                              bookings={bookings}
                              payments={payments}
                              customers={customers}
                              vendors={vendors}
                              editingIncome={editingIncome}
                              onSubmit={saveIncome}
                              onCancel={closeModal}
                            />
                          )}
                          {modal === "vendor" && (
                            <VendorForm
                              key={editingVendor?.id ?? "new-vendor"}
                              form={vendorForm}
                              setForm={setVendorForm}
                              editingVendor={editingVendor}
                              onSubmit={saveVendor}
                              onCancel={closeModal}
                            />
                          )}
                          {modal === "bookingEdit" &&
                            editingBooking &&
                            (() => {
                              const baseAmount = Math.max(0, Number(bookingEditForm.amount) || 0);
                              const bookingEditChargeSummary = calculateChargeSummary(
                                baseAmount,
                                parseChargeInputs(bookingEditForm.charges),
                              );
                              const liveAmount = bookingEditChargeSummary.finalAmount;
                              const liveBalance = Math.max(liveAmount - editingBooking.paid, 0);
                              return (
                                <form className="booking-edit-shell" onSubmit={saveBookingEdit}>
                                  <div className="record-hero-card booking-edit-summary">
                                    <div className="record-hero-top">
                                      <div className="record-hero-identity">
                                        <div className="record-hero-icon" aria-hidden="true">
                                          <Plane size={20} />
                                        </div>
                                        <div className="record-hero-copy">
                                          <div className="record-hero-title-row">
                                            <h3>
                                              {bookingEditForm.destination.trim() ||
                                                editingBooking.destination}
                                            </h3>
                                            <span className="booking-code">
                                              {editingBooking.id}
                                            </span>
                                            <StatusPill status={editingBooking.status} />
                                          </div>
                                          <div className="client-hero-pills">
                                            <span className="client-info-chip">
                                              <Users size={12} />{" "}
                                              {bookingEditForm.customer.trim() ||
                                                editingBooking.customer}
                                            </span>
                                            <span className="client-info-chip">
                                              <CalendarDays size={12} />{" "}
                                              {bookingEditForm.travelDate ||
                                                editingBooking.travelDate}
                                            </span>
                                            <span className="client-info-chip">
                                              <Users size={12} />{" "}
                                              {bookingEditForm.travellers ||
                                                editingBooking.travellers}{" "}
                                              pax
                                            </span>
                                          </div>
                                        </div>
                                      </div>
                                      <div className="booking-edit-kpis">
                                        <div className="booking-edit-kpi">
                                          <span className="price-caption">Contract</span>
                                          <strong>{formatCurrency(liveAmount)}</strong>
                                        </div>
                                        <div className="booking-edit-kpi">
                                          <span className="price-caption">Paid</span>
                                          <strong>{formatCurrency(editingBooking.paid)}</strong>
                                        </div>
                                        <div className="booking-edit-kpi">
                                          <span className="price-caption">Balance</span>
                                          <strong
                                            className={
                                              liveBalance > 0
                                                ? "is-due-amount"
                                                : "is-settled-amount"
                                            }
                                          >
                                            {liveBalance > 0
                                              ? formatCurrency(liveBalance)
                                              : "Settled"}
                                          </strong>
                                        </div>
                                      </div>
                                    </div>
                                  </div>

                                  <div className="record-bento-grid">
                                    <section className="client-section-card">
                                      <div className="client-section-head">
                                        <div className="client-section-title">
                                          <span className="client-section-icon" aria-hidden="true">
                                            <Compass size={15} />
                                          </span>
                                          <div>
                                            <h4>Trip &amp; Traveller Details</h4>
                                            <p className="muted-copy">
                                              Customer, destination, date &amp; headcount
                                            </p>
                                          </div>
                                        </div>
                                      </div>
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
                                      </div>
                                    </section>

                                    <section className="client-section-card">
                                      <div className="client-section-head">
                                        <div className="client-section-title">
                                          <span className="client-section-icon" aria-hidden="true">
                                            <Wallet size={15} />
                                          </span>
                                          <div>
                                            <h4>Contract &amp; File Status</h4>
                                            <p className="muted-copy">
                                              Pricing, received payments &amp; closure
                                            </p>
                                          </div>
                                        </div>
                                      </div>
                                      <div className="form-grid">
                                        <label className="field-label">
                                          Contract Value (₹)
                                          <input
                                            className="field-control"
                                            type="number"
                                            min={0}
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
                                      <ChargesTaxesSection
                                        idPrefix="booking-edit"
                                        baseAmount={baseAmount}
                                        charges={bookingEditForm.charges}
                                        onChange={(nextCharges) =>
                                          setBookingEditForm((current) => ({
                                            ...current,
                                            charges: nextCharges,
                                          }))
                                        }
                                      />
                                      <label className="wizard-check booking-edit-close-toggle">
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
                                    </section>
                                  </div>

                                  <div className="modal-footer">
                                    <Button variant="outline" type="button" onClick={closeModal}>
                                      Cancel
                                    </Button>
                                    <Button className="button-hero" type="submit">
                                      Save Booking <Check />
                                    </Button>
                                  </div>
                                </form>
                              );
                            })()}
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
                                  key={`${quoteTargetLeadId ?? newQuoteGroupTripId ?? newQuotePackageId ?? "new-quote"}-${newQuoteInitialMode}`}
                                  packages={packages}
                                  groupTrips={groupTrips}
                                  vendors={vendors}
                                  customers={scopedCustomers}
                                  leads={scopedLeads}
                                  destinationSuggestions={packageDestinationSuggestions}
                                  defaultTravelDate={todayIsoDate()}
                                  initialPackageId={newQuotePackageId || undefined}
                                  initialGroupTripId={
                                    newQuoteGroupTripId || quoteTargetLead?.groupTripId || undefined
                                  }
                                  initialQuoteMode={newQuoteInitialMode}
                                  initialLeadId={quoteTargetLeadId || undefined}
                                  initialTravelDate={initialQuoteTravelDate || undefined}
                                  moveLeadOnSend={Boolean(
                                    quoteMoveToProposalSentLeadId &&
                                    quoteMoveToProposalSentLeadId === quoteTargetLeadId,
                                  )}
                                  onSaveQuote={savePackageQuote}
                                  onCreateCustomer={createQuickCustomer}
                                  hideTripBuilder={section === "Quotes"}
                                  onOpenTripBuilder={openTripBuilderFromNewQuote}
                                  onNotify={notify}
                                  onCancel={closeModal}
                                />
                              );
                            })()}
                          {modal === "tripBuilder" &&
                            (inlineQuotePreview
                              ? renderQuotePreview(() => setInlineQuotePreview(false))
                              : renderTripBuilderForm({ contentOnly: true }))}
                          {modal === "quoteEdit" && editingQuote && (
                            <NewQuoteForm
                              key={editingQuote.id}
                              editingQuote={editingQuote}
                              quoteStatuses={quoteStatusOrder}
                              packages={packages}
                              groupTrips={groupTrips}
                              vendors={vendors}
                              customers={scopedCustomers}
                              leads={scopedLeads}
                              destinationSuggestions={packageDestinationSuggestions}
                              defaultTravelDate={todayIsoDate()}
                              onSaveQuote={saveQuoteEdit}
                              onCreateCustomer={createQuickCustomer}
                              hideTripBuilder={section === "Quotes"}
                              onOpenTripBuilder={() => {
                                const target = editingQuote;
                                closeModal();
                                openQuoteInTripBuilder(target);
                              }}
                              onNotify={notify}
                              onCancel={closeModal}
                            />
                          )}
                          {(modal === "destinationCreate" || modal === "destinationEdit") && (
                            <PlaceForm
                              mode={modal === "destinationCreate" ? "create" : "edit"}
                              form={placeForm}
                              setForm={setPlaceForm}
                              linkedStats={
                                modal === "destinationEdit"
                                  ? (dbDestinations.find(
                                      (item) =>
                                        item.country.toLowerCase() ===
                                        placeForm.originalCountry.toLowerCase(),
                                    ) ?? null)
                                  : null
                              }
                              onSubmit={savePlaceForm}
                              onCancel={closeModal}
                            />
                          )}
                          {modal === "report" && (
                            <ReportForm
                              form={reportForm}
                              setForm={setReportForm}
                              editingReport={editingReport}
                              destinationSuggestions={packageDestinationSuggestions}
                              livePreview={computeReportSnapshot(reportForm, {
                                bookings,
                                payments,
                                leads,
                                quotes,
                                vendors,
                                accounts,
                              })}
                              onSubmit={saveReport}
                              onCancel={closeModal}
                            />
                          )}
                          {modal === "view" && renderViewModal()}
                          {modal === "quote" && renderQuotePreview(closeModal)}
                        </div>
                      ) : null}
                    </>
                  );
                })()}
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

      {deleteTarget && (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setDeleteTarget(null);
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
              <Button
                variant="ghost"
                size="icon"
                aria-label="Close dialog"
                onClick={() => setDeleteTarget(null)}
              >
                <X />
              </Button>
            </div>
            <div className="modal-form-grid">
              <p className="delete-confirm-copy">
                {deleteTarget.detail ?? `Are you sure you want to delete ${deleteTarget.label}?`}{" "}
                <strong>This action cannot be undone.</strong>
              </p>
              <div className="modal-footer">
                <Button variant="outline" type="button" onClick={() => setDeleteTarget(null)}>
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
      {wonConversionTarget &&
        (() => {
          const targetLead =
            leads.find((item) => item.id === wonConversionTarget.lead.id) ??
            wonConversionTarget.lead;
          const leadQuotes = quotes.filter(
            (quote) =>
              quote.leadId === targetLead.id ||
              (Boolean(targetLead.quoteId) && quote.id === targetLead.quoteId),
          );
          return (
            <WonBookingModal
              key={targetLead.id}
              lead={targetLead}
              quotes={leadQuotes}
              packages={packages}
              groupTrips={groupTrips}
              vendors={vendors}
              customers={scopedCustomers}
              leads={scopedLeads}
              destinationSuggestions={packageDestinationSuggestions}
              defaultTravelDate={todayIsoDate()}
              renderStatusPill={(status) => <StatusPill status={status} />}
              onConvertQuote={(quote) => openBookTripFromQuote(quote)}
              onSaveNewQuote={(payload) => savePackageQuote(payload, { stayInWonModal: true })}
              onCreateCustomer={createQuickCustomer}
              onOpenTripBuilder={openTripBuilderFromNewQuote}
              onNotify={notify}
              onClose={() => setWonConversionTarget(null)}
            />
          );
        })()}
      {confirmAction && (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setConfirmAction(null);
          }}
        >
          <section
            className="modal-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-action-title"
          >
            {confirmAction.kind === "wonToLost" ? (
              <>
                <div className="modal-header">
                  <div>
                    <span className="eyebrow">Confirm Stage Change</span>
                    <h2 id="confirm-action-title">Move Won lead to Lost?</h2>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Close dialog"
                    onClick={() => setConfirmAction(null)}
                  >
                    <X />
                  </Button>
                </div>
                <div className="modal-form-grid">
                  <p className="delete-confirm-copy">
                    You are changing <strong>{confirmAction.leadName}</strong> from Won to Lost, so{" "}
                    {confirmAction.quoteCount > 0 || confirmAction.bookingCount > 0
                      ? `the linked quotation${confirmAction.quoteCount === 1 ? "" : "s"} (${confirmAction.quoteCount}) and booking${confirmAction.bookingCount === 1 ? "" : "s"} (${confirmAction.bookingCount})`
                      : "the linked quotation and booking"}{" "}
                    will be deleted. <strong>Are you sure you want to continue?</strong>
                  </p>
                  <div className="modal-footer">
                    <Button variant="outline" type="button" onClick={() => setConfirmAction(null)}>
                      Cancel
                    </Button>
                    <Button
                      type="button"
                      variant="destructive"
                      onClick={() => {
                        const pending = confirmAction;
                        setConfirmAction(null);
                        if (pending.closeEditModal) {
                          closeModal();
                        }
                        reverseLeadToLost(pending.leadId, pending.leadOverrides);
                      }}
                    >
                      <Trash2 size={14} /> Confirm &amp; Delete
                    </Button>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="modal-header">
                  <div>
                    <span className="eyebrow">Confirm Conversion</span>
                    <h2 id="confirm-action-title">
                      Convert {confirmAction.quote.destination} trip to booking?
                    </h2>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Close dialog"
                    onClick={() => setConfirmAction(null)}
                  >
                    <X />
                  </Button>
                </div>
                <div className="modal-form-grid">
                  <p className="delete-confirm-copy">
                    You are converting this <strong>{confirmAction.quote.destination}</strong> trip
                    ({confirmAction.quote.tripTitle} · {confirmAction.quote.id} for{" "}
                    {confirmAction.quote.customerName},{" "}
                    {formatCurrency(confirmAction.quote.sellingPrice)}) into a booking.{" "}
                    <strong>Continue?</strong>
                  </p>
                  <div className="modal-footer">
                    <Button variant="outline" type="button" onClick={() => setConfirmAction(null)}>
                      Cancel
                    </Button>
                    <Button
                      type="button"
                      className="convert-trip-btn"
                      onClick={() => {
                        const targetQuote = confirmAction.quote;
                        setConfirmAction(null);
                        executeAcceptQuote(targetQuote);
                      }}
                    >
                      <Check size={14} /> Confirm &amp; Book
                    </Button>
                  </div>
                </div>
              </>
            )}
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
      {printJob?.kind === "quote" && (
        <PrintableQuoteSheet
          key={printJob.key}
          quote={printJob.quote}
          matchedPackage={
            (printJob.quote.packageId
              ? packages.find((pkg) => pkg.id === printJob.quote.packageId)
              : undefined) ??
            (printJob.quote.tripTitle.trim()
              ? packages.find(
                  (pkg) =>
                    pkg.title.trim().toLowerCase() ===
                    printJob.quote.tripTitle.trim().toLowerCase(),
                )
              : undefined) ??
            packages.find(
              (pkg) =>
                pkg.country.trim().toLowerCase() ===
                printJob.quote.destination.trim().toLowerCase(),
            )
          }
          matchedLead={leads.find((item) => item.id === printJob.quote.leadId)}
          preparedByName={currentUser?.name}
          preparedByPhone={currentUser?.phone}
          preparedByEmail={currentUser?.email}
          bankAccounts={accounts.filter((account) => account.type === "Bank")}
          agencySettings={agencySettings}
        />
      )}
      {printJob?.kind === "package" && (
        <PrintablePackageSheet
          key={printJob.key}
          travelPackage={printJob.travelPackage}
          agencySettings={agencySettings}
        />
      )}
      {printJob?.kind === "booking" &&
        (() => {
          const targetBooking = printJob.booking;
          const linkedCustomer = findMatchingCustomer(customers, {
            customerId: targetBooking.customerId,
            name: targetBooking.customer,
          });
          const linkedQuote = targetBooking.quoteId
            ? quotes.find((item) => item.id === targetBooking.quoteId)
            : undefined;
          const matchedPackage =
            (linkedQuote?.packageId
              ? packages.find((pkg) => pkg.id === linkedQuote.packageId)
              : undefined) ??
            packages.find(
              (pkg) => pkg.country.toLowerCase() === targetBooking.destination.toLowerCase(),
            );
          const bookingPayments = paymentsForBooking(payments, targetBooking.id);
          const docsProgress = getBookingDocsProgress(targetBooking, linkedCustomer);
          return (
            <PrintableBookingSheet
              key={printJob.key}
              booking={targetBooking}
              linkedCustomer={linkedCustomer}
              linkedQuote={linkedQuote}
              matchedPackage={matchedPackage}
              payments={bookingPayments}
              accountNameById={accountNameById}
              docsProgress={docsProgress}
              agencySettings={agencySettings}
            />
          );
        })()}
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
