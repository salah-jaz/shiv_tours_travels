export type Section =
  | "Overview"
  | "Bookings"
  | "Strangers Trips"
  | "Leads"
  | "Customers"
  | "Destinations"
  | "Travel Packages"
  | "Custom Trip Builder"
  | "Quotes"
  | "Vendors"
  | "Finance"
  | "Transactions"
  | "Expenses"
  | "Income"
  | "Reports"
  | "Users"
  | "Settings";

export type DeskModuleSlug =
  | "overview"
  | "bookings"
  | "group-trips"
  | "leads"
  | "customers"
  | "trip-builder"
  | "quotes"
  | "packages"
  | "destinations"
  | "vendors"
  | "finance"
  | "transactions"
  | "expenses"
  | "income"
  | "reports"
  | "users"
  | "settings";

export type DeskRoutePath =
  | "/"
  | "/bookings"
  | "/group-trips"
  | "/leads"
  | "/customers"
  | "/trip-builder"
  | "/quotes"
  | "/packages"
  | "/destinations"
  | "/vendors"
  | "/finance"
  | "/transactions"
  | "/expenses"
  | "/income"
  | "/reports"
  | "/users"
  | "/settings";

export type DeskModuleMeta = {
  section: Section;
  slug: DeskModuleSlug;
  path: DeskRoutePath;
  apiPath: `/${DeskModuleSlug}`;
  shortLabel: string;
  group: "Desk" | "Tools" | "Admin";
  title: string;
  description: string;
  hidden?: boolean;
};

export const DESK_MODULES: readonly DeskModuleMeta[] = [
  {
    section: "Overview",
    slug: "overview",
    path: "/",
    apiPath: "/overview",
    shortLabel: "Home",
    group: "Desk",
    title: "SHIV · Luxury Travel Operations & Itinerary Studio",
    description:
      "A high-performance workspace for custom luxury travel, multi-currency supplier reconciliations, and instant client proposals.",
  },
  {
    section: "Leads",
    slug: "leads",
    path: "/leads",
    apiPath: "/leads",
    shortLabel: "Leads",
    group: "Desk",
    title: "Leads · SHIV Travel Desk",
    description: "Track travel enquiries, follow-up callbacks, and pipeline conversions.",
  },
  {
    section: "Quotes",
    slug: "quotes",
    path: "/quotes",
    apiPath: "/quotes",
    shortLabel: "Quotes",
    group: "Desk",
    title: "Quotes · SHIV Travel Desk",
    description: "Review, send, and convert client travel proposals into confirmed bookings.",
  },
  {
    section: "Customers",
    slug: "customers",
    path: "/customers",
    apiPath: "/customers",
    shortLabel: "Clients",
    group: "Desk",
    title: "Customers · SHIV Travel Desk",
    description: "Client profiles, family members, and traveller document vaults.",
  },
  {
    section: "Bookings",
    slug: "bookings",
    path: "/bookings",
    apiPath: "/bookings",
    shortLabel: "Bookings",
    group: "Desk",
    title: "Bookings · SHIV Travel Desk",
    description: "Manage reservations, payment schedules, traveller documents, and trip bookings.",
  },
  {
    section: "Strangers Trips",
    slug: "group-trips",
    path: "/group-trips",
    apiPath: "/group-trips",
    shortLabel: "Group Trips",
    group: "Desk",
    title: "Group Trips · SHIV Travel Desk",
    description: "Coordinate fixed-departure group trips, seat capacity, and member payments.",
  },
  {
    section: "Travel Packages",
    slug: "packages",
    path: "/packages",
    apiPath: "/packages",
    shortLabel: "Packages",
    group: "Tools",
    title: "Packages · SHIV Travel Desk",
    description: "Manage curated travel packages, inclusions, expenses, and pricing.",
  },
  {
    section: "Custom Trip Builder",
    slug: "trip-builder",
    path: "/trip-builder",
    apiPath: "/trip-builder",
    shortLabel: "Trip Builder",
    group: "Tools",
    title: "Trip Builder · SHIV Travel Desk",
    description: "Build custom day-by-day itineraries, trip costing, margins, and quotes.",
    hidden: true,
  },
  {
    section: "Destinations",
    slug: "destinations",
    path: "/destinations",
    apiPath: "/destinations",
    shortLabel: "Places",
    group: "Tools",
    title: "Destinations · SHIV Travel Desk",
    description: "Explore destinations linked to packages, suppliers, and active bookings.",
    hidden: true,
  },
  {
    section: "Vendors",
    slug: "vendors",
    path: "/vendors",
    apiPath: "/vendors",
    shortLabel: "Vendors",
    group: "Tools",
    title: "Vendors · SHIV Travel Desk",
    description: "Manage DMCs, supplier rate cards, multi-currency payables, and terms.",
  },
  {
    section: "Finance",
    slug: "finance",
    path: "/finance",
    apiPath: "/finance",
    shortLabel: "Accounts",
    group: "Tools",
    title: "Accounts · SHIV Travel Desk",
    description: "Cash drawers, bank accounts, balances, and account reconciliation.",
  },
  {
    section: "Transactions",
    slug: "transactions",
    path: "/transactions",
    apiPath: "/transactions",
    shortLabel: "Transactions",
    group: "Tools",
    title: "Transactions · SHIV Travel Desk",
    description: "Cash and bank ledger entries, payment receipts, and account transfers.",
  },
  {
    section: "Expenses",
    slug: "expenses",
    path: "/expenses",
    apiPath: "/expenses",
    shortLabel: "Expenses",
    group: "Tools",
    title: "Expenses · SHIV Travel Desk",
    description: "Track agency overheads, supplier payouts, trip costs, and expense reimbursements.",
  },
  {
    section: "Income",
    slug: "income",
    path: "/income",
    apiPath: "/income",
    shortLabel: "Income",
    group: "Tools",
    title: "Income · SHIV Travel Desk",
    description: "Track agency earnings, vendor commissions, service fees, and non-booking revenue.",
  },
  {
    section: "Reports",
    slug: "reports",
    path: "/reports",
    apiPath: "/reports",
    shortLabel: "Reports",
    group: "Tools",
    title: "Reports · SHIV Travel Desk",
    description: "Revenue, margin, conversion, and supplier performance reporting.",
  },
  {
    section: "Users",
    slug: "users",
    path: "/users",
    apiPath: "/users",
    shortLabel: "Users",
    group: "Admin",
    title: "Users & Access · SHIV Travel Desk",
    description: "Create staff accounts, configure visible modules, and manage team permissions.",
  },
  {
    section: "Settings",
    slug: "settings",
    path: "/settings",
    apiPath: "/settings",
    shortLabel: "Settings",
    group: "Admin",
    title: "Settings · SHIV Travel Desk",
    description:
      "Configure company profile, logo, bank details, and Terms & Conditions for quote prints.",
  },
] as const;

export const ASSIGNABLE_DESK_MODULES: readonly DeskModuleMeta[] = DESK_MODULES.filter(
  (mod) => mod.group !== "Admin" && !mod.hidden,
);

export const MODULE_PRESETS: ReadonlyArray<{
  id: string;
  label: string;
  modules: Section[];
}> = [
  {
    id: "sales_agent",
    label: "Sales Agent",
    modules: ["Overview", "Leads", "Quotes", "Customers", "Bookings"],
  },
  {
    id: "lead_exec",
    label: "Lead Executive",
    modules: ["Overview", "Leads", "Travel Packages"],
  },
  {
    id: "operations",
    label: "Operations & DMC",
    modules: ["Overview", "Bookings", "Strangers Trips", "Vendors", "Travel Packages"],
  },
  {
    id: "finance_desk",
    label: "Finance & Reports",
    modules: ["Overview", "Bookings", "Finance", "Transactions", "Expenses", "Income", "Reports"],
  },
  {
    id: "full_access",
    label: "All Modules",
    modules: ASSIGNABLE_DESK_MODULES.map((mod) => mod.section),
  },
];

const MODULE_BY_SECTION = new Map<Section, DeskModuleMeta>(
  DESK_MODULES.map((mod) => [mod.section, mod]),
);

const MODULE_BY_SLUG = new Map<string, DeskModuleMeta>(
  DESK_MODULES.map((mod) => [mod.slug, mod]),
);

const MODULE_BY_PATH = new Map<string, DeskModuleMeta>(
  DESK_MODULES.map((mod) => [mod.path, mod]),
);

export function isHiddenDeskModule(section: Section): boolean {
  return Boolean(MODULE_BY_SECTION.get(section)?.hidden);
}

export function getModuleBySection(section: Section): DeskModuleMeta {
  return MODULE_BY_SECTION.get(section) ?? DESK_MODULES[0]!;
}

export function getModuleBySlug(slug: string): DeskModuleMeta {
  const normalized = slug.trim().toLowerCase() === "strangers-trips" ? "group-trips" : slug.trim().toLowerCase();
  return MODULE_BY_SLUG.get(normalized) ?? DESK_MODULES[0]!;
}

export function getModuleByPath(pathname: string): DeskModuleMeta {
  const clean = pathname.replace(/\/+$/, "") || "/";
  if (clean === "/overview") return getModuleBySection("Overview");
  if (clean === "/strangers-trips") return getModuleBySection("Strangers Trips");
  return MODULE_BY_PATH.get(clean) ?? DESK_MODULES[0]!;
}

export function buildModuleHead(section: Section) {
  const meta = getModuleBySection(section);
  return {
    meta: [
      { title: meta.title },
      { name: "description", content: meta.description },
      { property: "og:title", content: meta.title },
      { property: "og:description", content: meta.description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  };
}
