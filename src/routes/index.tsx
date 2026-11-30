import { createFileRoute } from "@tanstack/react-router";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Building2,
  CalendarDays,
  Check,
  ChevronDown,
  CircleDollarSign,
  Clock3,
  Compass,
  Download,
  FileText,
  Globe2,
  HandCoins,
  MapPin,
  Moon,
  Pencil,
  Plane,
  Plus,
  Search,
  Send,
  Sparkles,
  Sun,
  Users,
  WalletCards,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import {
  destinations,
  initialBookings,
  initialCustomers,
  initialPackages,
  initialVendors,
  monthlyRevenue,
  packageInclusions,
  type Booking,
  type BookingStatus,
  type Customer,
  type Destination,
  type TravelPackage,
  type Vendor,
} from "@/lib/travel-data";
import {
  calculateTripTotals,
  defaultJapanExpenses,
  formatCurrency,
  groupCurrencyAmounts,
  type ExpenseBreakdown,
  type ExpenseCategory,
} from "@/lib/travel-finance";

type Section =
  | "Overview"
  | "Destinations"
  | "Travel Packages"
  | "Custom Trip Builder"
  | "Bookings"
  | "Vendors"
  | "Customers"
  | "Finance"
  | "Reports";

const navigation: { label: Section; icon: typeof Compass }[] = [
  { label: "Overview", icon: Compass },
  { label: "Destinations", icon: Globe2 },
  { label: "Travel Packages", icon: Plane },
  { label: "Custom Trip Builder", icon: Sparkles },
  { label: "Bookings", icon: CalendarDays },
  { label: "Vendors", icon: Building2 },
  { label: "Customers", icon: Users },
  { label: "Finance", icon: WalletCards },
  { label: "Reports", icon: FileText },
];

const expenseLabels: Record<ExpenseCategory, string> = {
  flights: "Flights",
  hotels: "Hotels",
  food: "Food & dining",
  transport: "Local transport",
  activities: "Activities",
  other: "Other arrangements",
};

const statusOrder: BookingStatus[] = ["Confirmed", "Awaiting payment", "Preparing"];

const emptyPackageForm = {
  title: "",
  country: "Dubai",
  price: "78500",
  nights: "4",
  days: "5",
};

const emptyVendorForm = {
  name: "",
  company: "",
  city: "",
  country: "",
  email: "",
  phone: "",
  currency: "USD",
  rate: "0",
  hotels: "0",
  food: "0",
  transport: "0",
  activities: "0",
  terms: "Net 14 days",
};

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
  const date = new Date(`${value}T12:00:00`);
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function PageHeading({
  eyebrow,
  title,
  highlight,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  highlight?: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h1>
          {title}
          {highlight && (
            <>
              {" "}
              <span className="highlight-pill">{highlight}</span>
            </>
          )}
        </h1>
        <p>{description}</p>
      </div>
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

function App() {
  const [section, setSection] = useState<Section>("Overview");
  const [bookings, setBookings] = useState(initialBookings);
  const [packages, setPackages] = useState(initialPackages);
  const [vendors, setVendors] = useState(initialVendors);
  const [customers] = useState<Customer[]>(initialCustomers);
  const [selectedCountry, setSelectedCountry] = useState("Japan");
  const [query, setQuery] = useState("");
  const [bookingFilter, setBookingFilter] = useState("All bookings");
  const [expenseBreakdown, setExpenseBreakdown] = useState<ExpenseBreakdown>({
    ...defaultJapanExpenses,
  });
  const [serviceCharge, setServiceCharge] = useState(50000);
  const [sellingPrice, setSellingPrice] = useState<number | undefined>(undefined);
  const [travellerName, setTravellerName] = useState("");
  const [travelDate, setTravelDate] = useState("2027-03-14");
  const [travellers, setTravellers] = useState(4);
  const [tripTitle, setTripTitle] = useState("A slower week in Japan");
  const [itinerary, setItinerary] = useState([
    { day: "Day 01", title: "Arrival in Kyoto", detail: "Airport transfer · check in" },
    { day: "Day 02", title: "Old lanes & tea houses", detail: "Higashiyama · private guide" },
    {
      day: "Day 03",
      title: "A quiet morning in Arashiyama",
      detail: "Bamboo grove · riverside lunch",
    },
  ]);
  const [notice, setNotice] = useState("");
  const [isDark, setIsDark] = useState(false);
  const [modal, setModal] = useState<"package" | "vendor" | "quote" | null>(null);
  const [editingPackage, setEditingPackage] = useState<TravelPackage | null>(null);
  const [packageForm, setPackageForm] = useState(emptyPackageForm);
  const [vendorForm, setVendorForm] = useState(emptyVendorForm);
  const [selectedVendorId, setSelectedVendorId] = useState(
    initialVendors.find((vendor) => vendor.country === "Japan")?.id ?? initialVendors[0]?.id ?? "",
  );

  const activeDestination = destinations.find(
    (destination) => destination.country === selectedCountry,
  );
  const destinationPartners = vendors.filter(
    (vendor) => vendor.country.toLowerCase() === selectedCountry.toLowerCase(),
  );
  const availablePartners = destinationPartners;
  const totals = calculateTripTotals(expenseBreakdown, serviceCharge, sellingPrice);
  const grossSales = bookings.reduce((total, booking) => total + booking.amount, 0);
  const pendingCustomerPayments = bookings.reduce(
    (total, booking) => total + Math.max(booking.amount - booking.paid, 0),
    0,
  );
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

  const filteredVendors = useMemo(() => {
    const normalized = query.toLowerCase().trim();
    return vendors.filter((vendor) =>
      `${vendor.name} ${vendor.company} ${vendor.city} ${vendor.country}`
        .toLowerCase()
        .includes(normalized),
    );
  }, [query, vendors]);

  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(""), 2800);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  const notify = (message: string) => setNotice(message);

  const chooseSection = (nextSection: Section) => {
    setSection(nextSection);
    setQuery("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const chooseDestination = (destination: Destination) => {
    setSelectedCountry(destination.country);
    const partner = vendors.find(
      (vendor) => vendor.country.toLowerCase() === destination.country.toLowerCase(),
    );
    setSelectedVendorId(partner?.id ?? "");
    if (destination.country === "Japan") {
      setExpenseBreakdown({ ...defaultJapanExpenses });
      setServiceCharge(50000);
      setSellingPrice(undefined);
      setItinerary([
        { day: "Day 01", title: "Arrival in Kyoto", detail: "Airport transfer · check in" },
        { day: "Day 02", title: "Old lanes & tea houses", detail: "Higashiyama · private guide" },
        {
          day: "Day 03",
          title: "A quiet morning in Arashiyama",
          detail: "Bamboo grove · riverside lunch",
        },
      ]);
      setTripTitle("A slower week in Japan");
    } else {
      const base = destination.price;
      setExpenseBreakdown({
        flights: Math.round(base * 0.35),
        hotels: Math.round(base * 0.3),
        food: Math.round(base * 0.1),
        transport: Math.round(base * 0.08),
        activities: Math.round(base * 0.1),
        other: Math.round(base * 0.07),
      });
      setServiceCharge(Math.round(base * 0.25));
      setSellingPrice(undefined);
      setTripTitle(`A considered stay in ${destination.city}`);
      setItinerary([
        {
          day: "Day 01",
          title: `Arrive in ${destination.city}`,
          detail: "Private transfer · check in",
        },
        { day: "Day 02", title: "A local point of view", detail: "Unhurried city walk · lunch" },
        { day: "Day 03", title: "A day made your own", detail: "Choose a guide or take it slow" },
      ]);
    }
  };

  const openNewPackage = () => {
    setEditingPackage(null);
    setPackageForm(emptyPackageForm);
    setModal("package");
  };

  const openEditPackage = (travelPackage: TravelPackage) => {
    setEditingPackage(travelPackage);
    setPackageForm({
      title: travelPackage.title,
      country: travelPackage.country,
      price: String(travelPackage.price),
      nights: String(travelPackage.nights),
      days: String(travelPackage.days),
    });
    setModal("package");
  };

  const savePackage = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const matchedDestination = destinations.find(
      (destination) =>
        destination.city === packageForm.country || destination.country === packageForm.country,
    );
    const updated: TravelPackage = {
      id: editingPackage?.id ?? `PK-${String(Date.now()).slice(-3)}`,
      country: packageForm.country,
      title: packageForm.title.trim(),
      nights: Math.max(1, Number(packageForm.nights) || 1),
      days: Math.max(2, Number(packageForm.days) || 2),
      price: Math.max(0, Number(packageForm.price) || 0),
      bookings: editingPackage?.bookings ?? 0,
      status: editingPackage?.status ?? "Draft",
      image: matchedDestination?.image ?? activeDestination?.image ?? destinations[0]?.image ?? "",
      inclusions: editingPackage?.inclusions ?? packageInclusions.slice(0, 3),
    };
    setPackages((current) =>
      editingPackage
        ? current.map((item) => (item.id === editingPackage.id ? updated : item))
        : [updated, ...current],
    );
    setModal(null);
    notify(editingPackage ? "Package details updated" : "Package saved as a draft");
  };

  const saveVendor = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const vendor: Vendor = {
      id: `VD-${String(Date.now()).slice(-3)}`,
      name: vendorForm.name.trim(),
      company: vendorForm.company.trim(),
      city: vendorForm.city.trim(),
      country: vendorForm.country.trim(),
      email: vendorForm.email.trim(),
      phone: vendorForm.phone.trim(),
      services: ["Stays", "Transport", "Activities"],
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
      pending: 0,
      rating: "New",
    };
    setVendors((current) => [vendor, ...current]);
    if (vendor.country.toLowerCase() === selectedCountry.toLowerCase()) {
      setSelectedVendorId(vendor.id);
    }
    setModal(null);
    notify("International partner added");
  };

  const advanceBooking = (bookingId: string) => {
    setBookings((current) =>
      current.map((booking) => {
        if (booking.id !== bookingId) return booking;
        const currentIndex = statusOrder.indexOf(booking.status);
        const nextStatus = statusOrder[(currentIndex + 1) % statusOrder.length] ?? "Confirmed";
        return { ...booking, status: nextStatus };
      }),
    );
    notify("Booking status updated");
  };

  const addBooking = () => {
    if (!activeDestination) return;
    const name = travellerName.trim() || "New traveller";
    const newBooking: Booking = {
      id: `SH-${String(Date.now()).slice(-4)}`,
      customer: name,
      initials: initials(name),
      destination: activeDestination.city,
      travelDate: tripDateLabel(travelDate),
      travellers,
      amount: totals.packageAmount,
      paid: 0,
      status: "Awaiting payment",
    };
    setBookings((current) => [newBooking, ...current]);
    setModal(null);
    chooseSection("Bookings");
    notify("Custom journey added to bookings");
  };

  const addItineraryDay = () => {
    const dayNumber = itinerary.length + 1;
    setItinerary((current) => [
      ...current,
      {
        day: `Day ${String(dayNumber).padStart(2, "0")}`,
        title: "A day to remember",
        detail: "Add a local experience",
      },
    ]);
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

  if (!activeDestination) return null;

  const renderOverview = () => (
    <>
      <PageHeading
        eyebrow="Operations Command Center · Live Status"
        title="Your travel desk, running at"
        highlight="peak precision."
        description="Orchestrate bespoke itineraries, track international supplier disbursements in original currencies, and keep high-value client balances seamlessly on schedule."
        action={
          <Button className="button-hero" onClick={() => chooseSection("Custom Trip Builder")}>
            <Plus /> Build Itinerary
          </Button>
        }
      />
      <div className="overview-hero-grid">
        <article className="hero-editorial">
          <img src={destinations[0]?.image} alt="Historic Kyoto street framed by spring blossoms" />
          <div className="hero-content">
            <span className="hero-kicker">
              <Sparkles size={14} /> Featured Itinerary · Spring 2027
            </span>
            <h2>Kyoto &amp; Arashiyama: Private Machiya Retreat</h2>
            <p>
              Private historic estates, master-led tea ceremonies, and seamless Shinkansen bullet
              train transfers.
            </p>
            <Button className="button-hero" onClick={() => chooseSection("Destinations")}>
              Explore Itinerary <ArrowRight />
            </Button>
            <div className="hero-meta">
              <span>
                <MapPin size={13} /> Kyoto, Japan
              </span>
              <span>
                <CalendarDays size={13} /> 6 nights · Confirmed supplier allocations
              </span>
            </div>
          </div>
        </article>
        <aside className="departure-panel">
          <div>
            <div className="departure-topline">
              <span>Upcoming Departures</span>
              <span className="departure-count">{bookings.length}</span>
            </div>
            <h2>Immediate Departures</h2>
            <div className="departure-list">
              {bookings.slice(0, 3).map((booking) => (
                <div className="departure-item" key={booking.id}>
                  <span className="departure-date">
                    {booking.travelDate.split(" ").slice(0, 2).join(" ")}
                  </span>
                  <span>
                    <span className="departure-name">{booking.destination}</span>
                    <span className="departure-detail">
                      {booking.customer} · {booking.travellers} travellers
                    </span>
                  </span>
                  <span className="departure-status">
                    {booking.status === "Awaiting payment" ? "Payment due" : booking.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
          <Button
            variant="ghost"
            className="departure-link"
            onClick={() => chooseSection("Bookings")}
          >
            Open Reservations Ledger <ArrowRight />
          </Button>
        </aside>
      </div>

      <div className="metric-strip" aria-label="Business at a glance">
        <div className="metric-item">
          <span className="metric-label">
            <CalendarDays size={13} /> Active Itineraries
          </span>
          <strong className="metric-value">{bookings.length.toString().padStart(2, "0")}</strong>
          <span className="metric-footnote">
            {bookings.filter((booking) => booking.status !== "Confirmed").length} require client
            milestone action
          </span>
        </div>
        <div className="metric-item">
          <span className="metric-label">
            <CircleDollarSign size={13} /> Gross Booked Revenue
          </span>
          <strong className="metric-value">{formatCurrency(grossSales)}</strong>
          <span className="metric-footnote">Across confirmed and scheduled trips</span>
        </div>
        <div className="metric-item">
          <span className="metric-label">
            <HandCoins size={13} /> Client Receivables Due
          </span>
          <strong className="metric-value">{formatCurrency(pendingCustomerPayments)}</strong>
          <span className="metric-footnote">Pending installment collections</span>
        </div>
        <div className="metric-item">
          <span className="metric-label">
            <Building2 size={13} /> Supplier FX Liabilities
          </span>
          <strong className="metric-value currency-summary">{pendingVendorSummary}</strong>
          <span className="metric-footnote">Direct partner balances in original currencies</span>
        </div>
      </div>

      <div className="dashboard-lower">
        <section className="section-band">
          <div className="section-heading">
            <div>
              <span className="eyebrow">Financial Trajectory</span>
              <h2>Realized Sales vs. Gross Margin</h2>
            </div>
            <span className="muted-copy">Monthly performance · ₹ Lakhs</span>
          </div>
          <RevenueChart />
        </section>
        <section className="section-band">
          <div className="section-heading">
            <div>
              <span className="eyebrow">High-Demand Routes</span>
              <h2>Top Requested Destinations</h2>
            </div>
            <Button variant="ghost" size="sm" onClick={() => chooseSection("Destinations")}>
              All destinations <ArrowRight />
            </Button>
          </div>
          <div className="destinations-mini-grid">
            {destinations.slice(1, 5).map((destination) => (
              <Button
                variant="ghost"
                size="sm"
                className="mini-destination"
                key={destination.city}
                onClick={() => {
                  chooseDestination(destination);
                  chooseSection("Destinations");
                }}
              >
                <img src={destination.image} alt={`${destination.city}, ${destination.country}`} />
                <span className="mini-destination-copy">
                  <strong>{destination.city}</strong>
                  <span>
                    {destination.nights} nights · from {formatCurrency(destination.price)}
                  </span>
                </span>
              </Button>
            ))}
          </div>
        </section>
      </div>
    </>
  );

  const renderDestinations = () => (
    <>
      <PageHeading
        eyebrow="Global Route Network · 7 International Hubs"
        title="Curated Destinations for"
        highlight="Discerning Travellers."
        description="Directly contracted local operators, pre-negotiated seasonal net rates, and 24/7 on-ground concierge support across premier international routes."
        action={
          <Button className="button-hero" onClick={() => chooseSection("Custom Trip Builder")}>
            <Plus /> Build Itinerary
          </Button>
        }
      />
      <section className="atlas-section" aria-label="Destination atlas">
        <div className="atlas-map">
          <div className="atlas-map-heading">
            <span className="eyebrow">The SHIV Global Network</span>
            <span>7 Key Hubs · 4 Regions</span>
          </div>
          <svg
            className="world-map"
            viewBox="0 0 760 360"
            role="img"
            aria-label="Illustrated world map with destination markers"
          >
            <path d="M72 103 104 70 150 59 172 75 208 73 228 95 217 119 195 126 185 151 160 166 145 194 116 183 102 157 80 144 67 124Z" />
            <path d="m188 204 22 12 17 29-7 43-18 45-20-14-7-38-14-23 8-31Z" />
            <path d="m311 82 34-17 32 12 10 24-19 13-20-4-14 22-20-7-13-20Z" />
            <path d="m348 140 27-7 26 21 16 37-13 40-15 49-23 34-17-24 5-44-16-34 8-36-18-22Z" />
            <path d="m383 72 43-24 65 5 31 22 53-2 31 28-17 27-35 5-14 25-44 8-28-18-35 9-14-28-25-8-8-28-23-5Z" />
            <path d="m489 191 34-15 51 8 34 27-15 25-49 2-36-16-22-15Z" />
            <path d="m618 264 18-8 23 7 7 15-19 11-24-5Z" />
          </svg>
          <div className="map-pin-layer" aria-label="Choose a destination">
            {destinations.map((destination) => (
              <Button
                key={destination.city}
                variant="ghost"
                size="sm"
                className={`map-pin pin-${destination.city.toLowerCase().replaceAll(" ", "-")}`}
                data-active={destination.country === selectedCountry}
                aria-pressed={destination.country === selectedCountry}
                onClick={() => chooseDestination(destination)}
                title={`${destination.city}, ${destination.country}`}
              >
                <MapPin /> <span>{destination.city}</span>
              </Button>
            ))}
          </div>
          <div className="map-legend">
            <span className="map-legend-dot" /> Contracted Destinations <span>·</span> Click marker
            to select
          </div>
        </div>
        <aside className="atlas-feature">
          <img
            src={activeDestination.image}
            alt={`${activeDestination.city}, ${activeDestination.country}`}
          />
          <div className="atlas-feature-copy">
            <span className="eyebrow">
              {activeDestination.region} · {activeDestination.season}
            </span>
            <h2>{activeDestination.city}</h2>
            <p>{activeDestination.tagline}</p>
            <div className="atlas-feature-meta">
              <span>{activeDestination.nights} nights program</span>
              <strong>From {formatCurrency(activeDestination.price)}</strong>
            </div>
            <Button className="button-hero" onClick={() => chooseSection("Custom Trip Builder")}>
              Customize Itinerary <ArrowRight />
            </Button>
          </div>
        </aside>
      </section>
      <div className="section-heading destination-list-heading">
        <div>
          <span className="eyebrow">Portfolio Directory</span>
          <h2>Contracted Destinations</h2>
        </div>
        <span className="muted-copy">
          Select any destination to load its verified net rate cards
        </span>
      </div>
      <div className="destination-grid">
        {destinations.map((destination) => (
          <article className="destination-card" key={destination.city}>
            <Button
              variant="ghost"
              size="sm"
              className="destination-image"
              onClick={() => chooseDestination(destination)}
              aria-label={`Select ${destination.city}`}
            >
              <img src={destination.image} alt={`${destination.city}, ${destination.country}`} />
              <span className="image-tag">{destination.season}</span>
            </Button>
            <div className="destination-card-copy">
              <div className="destination-card-top">
                <div>
                  <h3>{destination.city}</h3>
                  <p>
                    {destination.country} · {destination.region}
                  </p>
                </div>
                {destination.country === selectedCountry && (
                  <BadgeCheck
                    size={18}
                    className="text-[#FDD504]"
                    aria-label="Selected destination"
                  />
                )}
              </div>
              <p>{destination.tagline}</p>
              <div className="destination-card-footer">
                <span>
                  <span className="price-caption">Wholesale net · {destination.nights} nights</span>
                  <strong className="price-value">{formatCurrency(destination.price)}</strong>
                </span>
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
          </article>
        ))}
      </div>
    </>
  );

  const renderPackages = () => (
    <>
      <PageHeading
        eyebrow="Signature Turnkey Catalogue"
        title="Pre-Costed Luxury Programs,"
        highlight="Ready to Deploy."
        description="Eliminate manual quotation delays. Deploy battle-tested day-by-day programs with verified allocations, inclusion lists, and automatic gross margin protection."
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
                    <span className="price-caption">Starting base · per itinerary</span>
                    <strong className="price-value">{formatCurrency(travelPackage.price)}</strong>
                  </span>
                  <span className="muted-copy">{travelPackage.bookings} confirmed bookings</span>
                </div>
                <div className="package-actions">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openEditPackage(travelPackage)}
                  >
                    <Pencil /> Edit Details
                  </Button>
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
        eyebrow="Bespoke Itinerary Studio"
        title="Engineer Custom Journeys with"
        highlight="Protected Margins."
        description="Align client expectations with ground costs. Calculate net flight, hotel, and DMC service expenses side-by-side with your target agency markup."
        action={
          <Button variant="outline" onClick={() => setModal("quote")}>
            <FileText /> Preview Client Proposal
          </Button>
        }
      />
      <div className="trip-layout">
        <div className="trip-main">
          <section className="trip-section">
            <div className="trip-section-heading">
              <span className="trip-section-number">01</span>
              <h2>Traveller Profile &amp; Route Details</h2>
            </div>
            <div className="form-grid">
              <label className="field-label">
                Itinerary Title
                <input
                  className="field-control"
                  value={tripTitle}
                  onChange={(event) => setTripTitle(event.target.value)}
                />
              </label>
              <label className="field-label">
                Primary Client Name
                <input
                  className="field-control"
                  value={travellerName}
                  onChange={(event) => setTravellerName(event.target.value)}
                  placeholder="e.g. Ananya & Arjun Roy"
                />
              </label>
              <label className="field-label">
                Destination Hub
                <select
                  className="field-control"
                  value={selectedCountry}
                  onChange={(event) => {
                    const destination = destinations.find(
                      (item) => item.country === event.target.value,
                    );
                    if (destination) chooseDestination(destination);
                  }}
                >
                  {destinations.map((destination) => (
                    <option key={destination.country} value={destination.country}>
                      {destination.city}, {destination.country}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field-label">
                Local DMC Partner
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
                Departure Date
                <input
                  className="field-control"
                  type="date"
                  value={travelDate}
                  onChange={(event) => setTravelDate(event.target.value)}
                />
              </label>
              <label className="field-label">
                Passenger Headcount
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
                Agency Management Fee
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
              <div>
                <h2>Net Cost Allocations &amp; Working Margin</h2>
                <span className="muted-copy">
                  Strictly confidential · internal calculations hidden from client proposal
                </span>
              </div>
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
                Total Proposed Client Price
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
              <h2>Day-by-Day Experience Schedule</h2>
            </div>
            <div className="itinerary-list">
              {itinerary.map((item, index) => (
                <div className="itinerary-item" key={`${item.day}-${index}`}>
                  <span className="itinerary-day">{item.day}</span>
                  <label className="itinerary-edit">
                    <span className="sr-only">Day title</span>
                    <input
                      value={item.title}
                      onChange={(event) =>
                        setItinerary((current) =>
                          current.map((day, dayIndex) =>
                            dayIndex === index ? { ...day, title: event.target.value } : day,
                          ),
                        )
                      }
                    />
                    <span className="sr-only">Day details</span>
                    <input
                      value={item.detail}
                      onChange={(event) =>
                        setItinerary((current) =>
                          current.map((day, dayIndex) =>
                            dayIndex === index ? { ...day, detail: event.target.value } : day,
                          ),
                        )
                      }
                    />
                  </label>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Remove ${item.day}`}
                    title={`Remove ${item.day}`}
                    onClick={() =>
                      setItinerary((current) => current.filter((_, dayIndex) => dayIndex !== index))
                    }
                  >
                    <X />
                  </Button>
                </div>
              ))}
            </div>
            <Button
              variant="outline"
              size="sm"
              className="add-day-button"
              onClick={addItineraryDay}
            >
              <Plus /> Add Itinerary Day
            </Button>
          </section>
        </div>
        <aside className="trip-summary">
          <div className="trip-summary-card">
            <img
              className="summary-image"
              src={activeDestination.image}
              alt={`${activeDestination.city} trip preview`}
            />
            <div className="summary-content">
              <span className="eyebrow">Trip Economics &amp; Margin</span>
              <h2>{tripTitle || `Private Stay in ${activeDestination.city}`}</h2>
              <div className="summary-line">
                <span>Net Flights &amp; Local Expenses</span>
                <strong>{formatCurrency(totals.totalExpenses)}</strong>
              </div>
              <div className="summary-line">
                <span>Agency Management Fee</span>
                <strong>{formatCurrency(serviceCharge)}</strong>
              </div>
              <div className="summary-total">
                <span>Proposed Client Total</span>
                <strong>{formatCurrency(totals.packageAmount)}</strong>
              </div>
              <div className="profit-highlight">
                <span>Projected Gross Margin</span>
                <strong>{formatCurrency(totals.grossProfit)}</strong>
                <span>Margin Yield</span>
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
                <Button variant="secondary" onClick={() => setModal("quote")}>
                  <FileText /> Preview Proposal
                </Button>
                <Button className="button-hero" onClick={addBooking}>
                  <Check /> Confirm to Bookings
                </Button>
              </div>
            </div>
          </div>
          <p className="trip-note">
            <Check size={14} /> Wholesale supplier line items and internal margins remain protected.
            Client proposals show only finalized program details and the all-inclusive quotation.
          </p>
        </aside>
      </div>
    </>
  );

  const renderBookings = () => (
    <>
      <PageHeading
        eyebrow="Reservations &amp; Dispatch Ledger"
        title="Live Client Bookings &amp;"
        highlight="Milestone Tracking."
        description="Monitor payment installment schedules, passenger headcount, and supplier confirmation statuses in real time."
        action={
          <Button variant="outline" onClick={exportBookings}>
            <Download /> Export Ledger CSV
          </Button>
        }
      />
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
        <table className="data-table">
          <thead>
            <tr>
              <th>Booking ID</th>
              <th>Destination</th>
              <th>Departure Date</th>
              <th>Pax</th>
              <th>Contract Value</th>
              <th>Payment Progress</th>
              <th>Ops Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {filteredBookings.map((booking) => (
              <tr key={booking.id}>
                <td>
                  <span className="booking-code">{booking.id}</span>
                  <div className="person-subline">Lead Client</div>
                  <Person name={booking.customer} detail="" />
                </td>
                <td>{booking.destination}</td>
                <td>{booking.travelDate}</td>
                <td>{booking.travellers}</td>
                <td>
                  <strong>{formatCurrency(booking.amount)}</strong>
                </td>
                <td>
                  <span className="payment-cell">{formatCurrency(booking.paid)} collected</span>
                  <span className="person-subline">
                    {formatCurrency(Math.max(booking.amount - booking.paid, 0))} remaining
                  </span>
                </td>
                <td>
                  <StatusPill status={booking.status} />
                </td>
                <td>
                  <Button
                    className="row-action"
                    variant="ghost"
                    size="sm"
                    onClick={() => advanceBooking(booking.id)}
                    title="Advance reservation to next milestone"
                  >
                    Advance Milestone <ArrowRight />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filteredBookings.length === 0 && (
          <div className="empty-state">No reservations match the specified filters.</div>
        )}
      </div>
    </>
  );

  const renderVendors = () => (
    <>
      <PageHeading
        eyebrow="Verified Destination Management Companies"
        title="Direct DMC Partnerships &amp;"
        highlight="Contracted Rates."
        description="Maintain wholesale supplier agreements, contracted rate cards, and transparent multi-currency settlement terms across international territories."
        action={
          <Button
            className="button-hero"
            onClick={() => {
              setVendorForm(emptyVendorForm);
              setModal("vendor");
            }}
          >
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
              <StatusPill status={vendor.rating === "New" ? "Preparing" : "Confirmed"} />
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
          </article>
        ))}
      </div>
    </>
  );

  const renderCustomers = () => {
    const normalized = query.toLowerCase().trim();
    const filteredCustomers = customers.filter((customer) =>
      `${customer.name} ${customer.email} ${customer.phone}`.toLowerCase().includes(normalized),
    );
    return (
      <>
        <PageHeading
          eyebrow="VIP Client Directory"
          title="High-Net-Worth Client Profiles &amp;"
          highlight="Lifetime Records."
          description="Maintain comprehensive travel preferences, past journey archives, cumulative lifetime spend, and active departure dates."
          action={
            <Button variant="outline" onClick={() => chooseSection("Bookings")}>
              <CalendarDays /> View Reservations
            </Button>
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
            <span>Client Profile</span>
            <span>Scheduled Departure</span>
            <span>Lifetime Value</span>
            <span>Quick Action</span>
          </div>
          {filteredCustomers.map((customer) => (
            <div className="customer-row" key={customer.id}>
              <Person name={customer.name} detail={`${customer.email} · ${customer.phone}`} />
              <span className="customer-next-trip">
                <span className="price-caption">Next Departure</span>
                <strong>{customer.nextTrip}</strong>
              </span>
              <span>
                <strong>{customer.trips} Itineraries</strong>
                <span className="person-subline">{formatCurrency(customer.spent)} spent</span>
              </span>
              <div className="customer-actions">
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Email ${customer.name}`}
                  title={`Email ${customer.name}`}
                  onClick={() => {
                    window.location.href = `mailto:${customer.email}`;
                  }}
                >
                  <Send />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Book a trip for ${customer.name}`}
                  title={`Book a trip for ${customer.name}`}
                  onClick={() => {
                    setTravellerName(customer.name);
                    chooseSection("Custom Trip Builder");
                  }}
                >
                  <Plus />
                </Button>
              </div>
            </div>
          ))}
          {filteredCustomers.length === 0 && (
            <div className="empty-state">No client profiles match your search criteria.</div>
          )}
        </div>
      </>
    );
  };

  const renderFinance = () => {
    const confirmedSales = bookings
      .filter((booking) => booking.status === "Confirmed")
      .reduce((total, booking) => total + booking.amount, 0);
    return (
      <>
        <PageHeading
          eyebrow="Treasury &amp; Foreign Exchange Reconciliations"
          title="Cash Flow, Receivables &amp;"
          highlight="Forex Ledgers."
          description="Bridge domestic client receipts with foreign supplier disbursements across USD, EUR, AED, THB, and JPY with zero FX ambiguity."
        />
        <div className="finance-lead">
          <section className="finance-hero">
            <span className="eyebrow">Gross Invoiced Volume</span>
            <h2>{formatCurrency(grossSales)}</h2>
            <p>
              Spanning {bookings.length} active client itineraries, with{" "}
              {formatCurrency(pendingCustomerPayments)} in scheduled installments. International
              partner liabilities remain settled in contracted tender.
            </p>
            <div className="finance-inline-stats">
              <span>
                <ArrowUpRight size={15} /> {formatCurrency(confirmedSales)} fully settled
              </span>
              {vendorBalanceEntries.map(([currency, amount]) => (
                <span key={currency}>
                  <Clock3 size={15} /> {formatCurrency(amount, currency)} pending DMC payout
                </span>
              ))}
            </div>
          </section>
          <section className="finance-side">
            <span className="eyebrow">Foreign Currency Accounts</span>
            <h3>Multi-Currency Supplier Payables</h3>
            <p>Liabilities below remain strictly allocated in original partner currency.</p>
            <div className="currency-list">
              {vendors
                .filter((vendor) => vendor.pending > 0)
                .map((vendor) => (
                  <div className="currency-row" key={vendor.id}>
                    <span>
                      {vendor.company} <span className="person-subline">{vendor.currency}</span>
                    </span>
                    <strong>{formatCurrency(vendor.pending, vendor.currency)}</strong>
                  </div>
                ))}
              {vendors.every((vendor) => vendor.pending === 0) && (
                <div className="currency-row">
                  <span>All overseas DMC liabilities are fully reconciled</span>
                  <Check size={15} />
                </div>
              )}
            </div>
          </section>
        </div>
        <div className="dashboard-lower finance-lower">
          <section className="section-band">
            <div className="section-heading">
              <div>
                <span className="eyebrow">Trailing 6-Month Review</span>
                <h2>Gross Invoiced Volume vs. Margin</h2>
              </div>
              <span className="muted-copy">₹ Lakhs</span>
            </div>
            <RevenueChart />
          </section>
          <section className="section-band">
            <div className="section-heading">
              <div>
                <span className="eyebrow">Cash Inflows &amp; Outflows</span>
                <h2>Settlements Coming Due</h2>
              </div>
            </div>
            <div className="finance-due-list">
              <div>
                <span className="due-icon">
                  <HandCoins />
                </span>
                <span>
                  Client Installments Receivable
                  <strong>{formatCurrency(pendingCustomerPayments)}</strong>
                </span>
                <ArrowDownRight />
              </div>
              {vendorBalanceEntries.length > 0 ? (
                vendorBalanceEntries.map(([currency, amount]) => (
                  <div key={currency}>
                    <span className="due-icon due-icon-coral">
                      <Building2 />
                    </span>
                    <span>
                      DMC Liabilities · {currency}
                      <strong>{formatCurrency(amount, currency)}</strong>
                    </span>
                    <ArrowUpRight />
                  </div>
                ))
              ) : (
                <div>
                  <span className="due-icon due-icon-coral">
                    <Building2 />
                  </span>
                  <span>
                    Overseas Partner Balances<strong>Fully Settled</strong>
                  </span>
                  <Check />
                </div>
              )}
            </div>
          </section>
        </div>
        <section className="finance-footnote">
          <span>
            <CircleDollarSign size={16} /> Protected Commercial Margin
          </span>
          <span>
            Every bespoke itinerary keeps confidential net DMC line items and gross markup separated
            from customer-facing documentation.
          </span>
          <Button className="button-hero" onClick={() => chooseSection("Custom Trip Builder")}>
            Open Itinerary Studio <ArrowRight />
          </Button>
        </section>
      </>
    );
  };

  const renderReports = () => {
    const confirmed = bookings.filter((booking) => booking.status === "Confirmed").length;
    const averageBooking = bookings.length > 0 ? Math.round(grossSales / bookings.length) : 0;
    const popularDestination = destinations
      .map((destination) => ({
        name: destination.city,
        count: bookings.filter((booking) => booking.destination.includes(destination.city)).length,
      }))
      .sort((left, right) => right.count - left.count)[0];
    return (
      <>
        <PageHeading
          eyebrow="Commercial Analytics &amp; Yield Intelligence"
          title="Agency Performance, Booking Velocity &amp;"
          highlight="Yield Metrics."
          description="Actionable intelligence on high-yield destinations, average booking values, seasonal conversion velocity, and automated register exports."
          action={
            <Button className="button-hero" onClick={exportBookings}>
              <Download /> Download Register CSV
            </Button>
          }
        />
        <div className="report-grid">
          <div className="report-item">
            <span>Contracted Gross Volume</span>
            <strong>{formatCurrency(grossSales)}</strong>
            <p>{bookings.length} active client itineraries</p>
          </div>
          <div className="report-item">
            <span>Confirmed Departures</span>
            <strong>{confirmed}</strong>
            <p>{bookings.length - confirmed} bookings in final milestone review</p>
          </div>
          <div className="report-item">
            <span>Average Itinerary Value</span>
            <strong>{formatCurrency(averageBooking)}</strong>
            <p>Weighted average across current bookings</p>
          </div>
        </div>
        <div className="reports-detail-grid">
          <section className="report-feature">
            <div className="section-heading">
              <div>
                <span className="eyebrow">Historical Trajectory</span>
                <h2>Realized Revenue &amp; Gross Margin</h2>
              </div>
              <span className="muted-copy">₹ Lakhs</span>
            </div>
            <RevenueChart />
          </section>
          <section className="report-destination">
            <span className="eyebrow">Top Performing Route</span>
            <h2>{popularDestination?.name ?? "No bookings recorded"}</h2>
            <p>{popularDestination?.count ?? 0} active client bookings include this destination.</p>
            {popularDestination && (
              <img
                src={
                  destinations.find((destination) => destination.city === popularDestination.name)
                    ?.image
                }
                alt={popularDestination.name}
              />
            )}
          </section>
        </div>
        <section className="report-export">
          <div>
            <span className="eyebrow">Data Export</span>
            <h2>Official Reservations Register</h2>
            <p>
              Download a comprehensive spreadsheet with traveler milestones, receivables, and
              scheduled departure manifests.
            </p>
          </div>
          <Button variant="outline" onClick={exportBookings}>
            <Download /> Export CSV
          </Button>
        </section>
      </>
    );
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

  return (
    <div className="shiv-app">
      <header className="app-header">
        <div className="header-inner">
          <Button
            variant="ghost"
            className="brand-lockup"
            onClick={() => chooseSection("Overview")}
            aria-label="SHIV home"
          >
            <span className="brand-mark">
              <Compass size={19} />
            </span>
            <span>
              <span className="brand-word">SHIV</span>
              <span className="brand-caption">Travel Operations</span>
            </span>
          </Button>
          <nav className="main-navigation" aria-label="Main navigation">
            {navigation.map((item) => {
              const Icon = item.icon;
              return (
                <Button
                  key={item.label}
                  variant="ghost"
                  size="sm"
                  className="nav-button"
                  data-active={section === item.label}
                  aria-current={section === item.label ? "page" : undefined}
                  onClick={() => chooseSection(item.label)}
                >
                  <Icon />
                  {item.label}
                </Button>
              );
            })}
          </nav>
          <div className="header-actions">
            <label className="header-search">
              <Search size={15} />
              <input
                aria-label={`Search ${section.toLowerCase()}`}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search workspace..."
              />
            </label>
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              aria-label={isDark ? "Switch to light appearance" : "Switch to dark appearance"}
              title={isDark ? "Switch to light appearance" : "Switch to dark appearance"}
            >
              {isDark ? <Sun /> : <Moon />}
            </Button>
            <span className="profile-chip" aria-label="SHIV travel desk">
              ST
            </span>
            <Button
              className="rounded-full bg-black text-white hover:bg-neutral-800 font-semibold px-4 text-xs h-9 shadow-sm hidden md:inline-flex items-center gap-1.5"
              onClick={() => chooseSection("Custom Trip Builder")}
            >
              New Itinerary <ArrowRight size={13} />
            </Button>
          </div>
        </div>
      </header>
      <main className="workspace-main page-enter" key={section}>
        {renderSection()}
      </main>
      <footer className="workspace-footer">
        <span>SHIV · Luxury Travel Operations &amp; Itinerary Studio</span>
        <span>
          Engineered for seamless client journeys, verified overseas DMCs, and protected margins.
        </span>
      </footer>

      {modal && (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setModal(null);
          }}
        >
          <section
            className={`modal-dialog ${modal === "quote" ? "quote-dialog" : ""}`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
          >
            <div className="modal-header">
              <div>
                <span className="eyebrow">
                  {modal === "quote"
                    ? "Client Proposal"
                    : modal === "package"
                      ? "Signature Catalogue"
                      : "Supplier Network"}
                </span>
                <h2 id="modal-title">
                  {modal === "quote"
                    ? "Bespoke Travel Proposal"
                    : modal === "package"
                      ? editingPackage
                        ? "Edit Program Details"
                        : "Create Turnkey Program"
                      : "Add International DMC Partner"}
                </h2>
              </div>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Close dialog"
                onClick={() => setModal(null)}
              >
                <X />
              </Button>
            </div>
            {modal === "package" && (
              <form className="modal-form-grid" onSubmit={savePackage}>
                <label className="field-label">
                  Itinerary Title
                  <input
                    className="field-control"
                    required
                    value={packageForm.title}
                    onChange={(event) =>
                      setPackageForm((current) => ({ ...current, title: event.target.value }))
                    }
                    placeholder="e.g. Kyoto Private Heritage Retreat"
                  />
                </label>
                <label className="field-label">
                  Destination Hub
                  <select
                    className="field-control"
                    value={packageForm.country}
                    onChange={(event) =>
                      setPackageForm((current) => ({ ...current, country: event.target.value }))
                    }
                  >
                    {destinations.map((destination) => (
                      <option key={destination.city}>{destination.city}</option>
                    ))}
                  </select>
                </label>
                <div className="form-grid three">
                  <label className="field-label">
                    Days
                    <input
                      className="field-control"
                      type="number"
                      min={2}
                      required
                      value={packageForm.days}
                      onChange={(event) =>
                        setPackageForm((current) => ({ ...current, days: event.target.value }))
                      }
                    />
                  </label>
                  <label className="field-label">
                    Nights
                    <input
                      className="field-control"
                      type="number"
                      min={1}
                      required
                      value={packageForm.nights}
                      onChange={(event) =>
                        setPackageForm((current) => ({ ...current, nights: event.target.value }))
                      }
                    />
                  </label>
                  <label className="field-label">
                    Base Rate (₹)
                    <input
                      className="field-control"
                      type="number"
                      min={0}
                      required
                      value={packageForm.price}
                      onChange={(event) =>
                        setPackageForm((current) => ({ ...current, price: event.target.value }))
                      }
                    />
                  </label>
                </div>
                <div className="modal-footer">
                  <Button variant="outline" type="button" onClick={() => setModal(null)}>
                    Cancel
                  </Button>
                  <Button className="button-hero" type="submit">
                    {editingPackage ? "Save Changes" : "Save as Active Program"} <ArrowRight />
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
                <div className="modal-footer">
                  <Button variant="outline" type="button" onClick={() => setModal(null)}>
                    Cancel
                  </Button>
                  <Button className="button-hero" type="submit">
                    Register Partner DMC <ArrowRight />
                  </Button>
                </div>
              </form>
            )}
            {modal === "quote" && (
              <div className="quote-preview">
                <img
                  className="quote-preview-image"
                  src={activeDestination.image}
                  alt={`${activeDestination.city} landscape`}
                />
                <div className="quote-preview-body">
                  <span className="eyebrow">Bespoke Proposal · {activeDestination.country}</span>
                  <h2>{tripTitle || `Private Itinerary in ${activeDestination.city}`}</h2>
                  <p>
                    Prepared for {travellerName.trim() || "VIP Client"} · {travellers} passengers ·
                    departure {tripDateLabel(travelDate)}.
                  </p>
                  <div className="quote-inclusions">
                    {packageInclusions.map((inclusion) => (
                      <span key={inclusion}>
                        <Check size={13} />
                        {inclusion}
                      </span>
                    ))}
                  </div>
                  <div className="quote-itinerary">
                    <strong>Schedule Overview</strong>
                    {itinerary.slice(0, 4).map((item, index) => (
                      <span key={`${item.day}-${index}`}>
                        <b>{item.day}</b>
                        {item.title}
                      </span>
                    ))}
                  </div>
                  <div className="quote-total-row">
                    <span>Proposal Total · all passengers</span>
                    <strong>{formatCurrency(totals.packageAmount)}</strong>
                  </div>
                  <p className="quote-private-note">
                    <Check size={14} className="inline mr-1 text-[#FDD504]" /> Fully inclusive
                    luxury travel proposal with contracted local operator allocations and
                    round-the-clock concierge.
                  </p>
                  <div className="modal-footer">
                    <Button variant="outline" onClick={() => setModal(null)}>
                      Close
                    </Button>
                    <Button className="button-hero" onClick={addBooking}>
                      <Check /> Confirm to Bookings
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </section>
        </div>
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

function RevenueChart() {
  const highestSales = Math.max(...monthlyRevenue.map((item) => item.sales));
  return (
    <div className="revenue-chart-wrap">
      <div className="chart-summary">
        <div>
          <span className="metric-label">Trailing Six-Month Invoiced Volume</span>
          <strong className="chart-total">₹588L</strong>
        </div>
        <div className="chart-legend">
          <span>
            <i className="legend-dot" /> Gross Invoiced
          </span>
          <span>
            <i className="legend-dot profit" /> Realized Margin
          </span>
        </div>
      </div>
      <div
        className="revenue-chart"
        role="img"
        aria-label="Monthly sales and gross profit from June to November"
      >
        {monthlyRevenue.map((item) => (
          <div
            className="chart-column"
            key={item.month}
            title={`${item.month}: ₹${item.sales} lakh sales, ₹${item.profit} lakh gross profit`}
          >
            <div className="chart-bar-stack">
              <div
                className="chart-bar"
                style={{ height: `${(item.sales / highestSales) * 100}%` }}
              />
              <div
                className="chart-bar profit"
                style={{ height: `${(item.profit / highestSales) * 100}%` }}
              />
            </div>
            <span className="chart-month">{item.month}</span>
          </div>
        ))}
      </div>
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
