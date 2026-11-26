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
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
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
    { day: "Day 03", title: "A quiet morning in Arashiyama", detail: "Bamboo grove · riverside lunch" },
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

  const activeDestination = destinations.find((destination) => destination.country === selectedCountry);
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
  const pendingVendorSummary = vendorBalanceEntries.length > 0
    ? vendorBalanceEntries.map(([currency, amount]) => formatCurrency(amount, currency)).join(" · ")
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
    const partner = vendors.find((vendor) => vendor.country.toLowerCase() === destination.country.toLowerCase());
    setSelectedVendorId(partner?.id ?? "");
    if (destination.country === "Japan") {
      setExpenseBreakdown({ ...defaultJapanExpenses });
      setServiceCharge(50000);
      setSellingPrice(undefined);
      setItinerary([
        { day: "Day 01", title: "Arrival in Kyoto", detail: "Airport transfer · check in" },
        { day: "Day 02", title: "Old lanes & tea houses", detail: "Higashiyama · private guide" },
        { day: "Day 03", title: "A quiet morning in Arashiyama", detail: "Bamboo grove · riverside lunch" },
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
        { day: "Day 01", title: `Arrive in ${destination.city}`, detail: "Private transfer · check in" },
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
      (destination) => destination.city === packageForm.country || destination.country === packageForm.country,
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
      { day: `Day ${String(dayNumber).padStart(2, "0")}`, title: "A day to remember", detail: "Add a local experience" },
    ]);
  };

  const exportBookings = () => {
    const rows = [
      ["Booking", "Customer", "Destination", "Travel date", "Travellers", "Amount", "Paid", "Status"],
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
    const csv = rows.map((row) => row.map((value) => `"${value.replaceAll('"', '""')}"`).join(",")).join("\n");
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
        eyebrow="Tuesday, 24 November 2026 · Your travel desk"
        title="The world is in motion."
        description="A clear view of the journeys, people and partners shaping the season ahead."
        action={
          <Button onClick={() => chooseSection("Custom Trip Builder")}>
            <Plus /> Create a trip
          </Button>
        }
      />
      <div className="overview-hero-grid">
        <article className="hero-editorial">
          <img src={destinations[0]?.image} alt="A quiet Kyoto street framed by spring blossoms" />
          <div className="hero-content">
            <span className="hero-kicker"><Sparkles size={14} /> The season, considered</span>
            <h2>Somewhere slower, in Kyoto.</h2>
            <p>Old lanes, small rituals, and a little more room to find your own pace.</p>
            <Button className="button-hero" onClick={() => chooseSection("Destinations")}>
              Explore the collection <ArrowRight />
            </Button>
            <div className="hero-meta">
              <span><MapPin size={13} /> Kyoto, Japan</span>
              <span><CalendarDays size={13} /> 6 nights · spring departures</span>
            </div>
          </div>
        </article>
        <aside className="departure-panel">
          <div>
            <div className="departure-topline"><span>Coming into view</span><span className="departure-count">{bookings.length}</span></div>
            <h2>Next departures</h2>
            <div className="departure-list">
              {bookings.slice(0, 3).map((booking) => (
                <div className="departure-item" key={booking.id}>
                  <span className="departure-date">{booking.travelDate.split(" ").slice(0, 2).join(" ")}</span>
                  <span>
                    <span className="departure-name">{booking.destination}</span>
                    <span className="departure-detail">{booking.customer} · {booking.travellers} travellers</span>
                  </span>
                  <span className="departure-status">{booking.status === "Awaiting payment" ? "Payment due" : booking.status}</span>
                </div>
              ))}
            </div>
          </div>
          <Button variant="ghost" className="departure-link" onClick={() => chooseSection("Bookings")}>
            View all bookings <ArrowRight />
          </Button>
        </aside>
      </div>

      <div className="metric-strip" aria-label="Business at a glance">
        <div className="metric-item">
          <span className="metric-label"><CalendarDays size={13} /> Active bookings</span>
          <strong className="metric-value">{bookings.length.toString().padStart(2, "0")}</strong>
          <span className="metric-footnote">{bookings.filter((booking) => booking.status !== "Confirmed").length} need a little attention</span>
        </div>
        <div className="metric-item">
          <span className="metric-label"><CircleDollarSign size={13} /> Booked sales</span>
          <strong className="metric-value">{formatCurrency(grossSales)}</strong>
          <span className="metric-footnote">Across confirmed and upcoming trips</span>
        </div>
        <div className="metric-item">
          <span className="metric-label"><HandCoins size={13} /> Customer payments due</span>
          <strong className="metric-value">{formatCurrency(pendingCustomerPayments)}</strong>
          <span className="metric-footnote">Remaining balances</span>
        </div>
        <div className="metric-item">
          <span className="metric-label"><Building2 size={13} /> Partner payments due</span>
          <strong className="metric-value currency-summary">{pendingVendorSummary}</strong>
          <span className="metric-footnote">Amounts stay in their quoted currencies</span>
        </div>
      </div>

      <div className="dashboard-lower">
        <section className="section-band">
          <div className="section-heading">
            <div><span className="eyebrow">A steady climb</span><h2>Revenue, through the year</h2></div>
            <span className="muted-copy">Sales &amp; gross profit · ₹ lakh</span>
          </div>
          <RevenueChart />
        </section>
        <section className="section-band">
          <div className="section-heading">
            <div><span className="eyebrow">On everyone’s list</span><h2>Well-loved places</h2></div>
            <Button variant="ghost" size="sm" onClick={() => chooseSection("Destinations")}>All places <ArrowRight /></Button>
          </div>
          <div className="destinations-mini-grid">
            {destinations.slice(1, 5).map((destination) => (
              <Button variant="ghost" size="sm" className="mini-destination" key={destination.city} onClick={() => { chooseDestination(destination); chooseSection("Destinations"); }}>
                <img src={destination.image} alt={`${destination.city}, ${destination.country}`} />
                <span className="mini-destination-copy"><strong>{destination.city}</strong><span>{destination.nights} nights · from {formatCurrency(destination.price)}</span></span>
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
        eyebrow="A thoughtfully chosen world"
        title="Places worth going slowly for."
        description="Explore the places your travellers return to—and begin shaping a journey around one."
        action={<Button onClick={() => chooseSection("Custom Trip Builder")}><Plus /> Build a journey</Button>}
      />
      <section className="atlas-section" aria-label="Destination atlas">
        <div className="atlas-map">
          <div className="atlas-map-heading"><span className="eyebrow">The SHIV atlas</span><span>7 places · 4 regions</span></div>
          <svg className="world-map" viewBox="0 0 760 360" role="img" aria-label="Illustrated world map with destination markers">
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
          <div className="map-legend"><span className="map-legend-dot" /> SHIV destinations <span>·</span> Select a marker</div>
        </div>
        <aside className="atlas-feature">
          <img src={activeDestination.image} alt={`${activeDestination.city}, ${activeDestination.country}`} />
          <div className="atlas-feature-copy">
            <span className="eyebrow">{activeDestination.region} · {activeDestination.season}</span>
            <h2>{activeDestination.city}</h2>
            <p>{activeDestination.tagline}</p>
            <div className="atlas-feature-meta"><span>{activeDestination.nights} nights</span><strong>From {formatCurrency(activeDestination.price)}</strong></div>
            <Button onClick={() => chooseSection("Custom Trip Builder")}>Shape this journey <ArrowRight /></Button>
          </div>
        </aside>
      </section>
      <div className="section-heading destination-list-heading">
        <div><span className="eyebrow">Further afield</span><h2>Places in the collection</h2></div>
        <span className="muted-copy">Select a place to make it yours</span>
      </div>
      <div className="destination-grid">
        {destinations.map((destination) => (
          <article className="destination-card" key={destination.city}>
            <Button variant="ghost" size="sm" className="destination-image" onClick={() => chooseDestination(destination)} aria-label={`Select ${destination.city}`}>
              <img src={destination.image} alt={`${destination.city}, ${destination.country}`} />
              <span className="image-tag">{destination.season}</span>
            </Button>
            <div className="destination-card-copy">
              <div className="destination-card-top"><div><h3>{destination.city}</h3><p>{destination.country} · {destination.region}</p></div>{destination.country === selectedCountry && <BadgeCheck size={18} aria-label="Selected destination" />}</div>
              <p>{destination.tagline}</p>
              <div className="destination-card-footer"><span><span className="price-caption">From · {destination.nights} nights</span><strong className="price-value">{formatCurrency(destination.price)}</strong></span><Button variant="ghost" size="sm" onClick={() => { chooseDestination(destination); chooseSection("Custom Trip Builder"); }}>Build <ArrowRight /></Button></div>
            </div>
          </article>
        ))}
      </div>
    </>
  );

  const renderPackages = () => (
    <>
      <PageHeading
        eyebrow="The ready-to-go collection"
        title="Journeys, already imagined."
        description="Shape your signature stays, keep every detail together, and publish when the moment is right."
        action={<Button onClick={openNewPackage}><Plus /> Create package</Button>}
      />
      <div className="destination-toolbar">
        <label className="list-search"><Search size={15} /><input aria-label="Search packages" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find a package or place" /></label>
        <span className="muted-copy">{filteredPackages.length} journeys in the collection</span>
      </div>
      {filteredPackages.length > 0 ? (
        <div className="package-grid">
          {filteredPackages.map((travelPackage) => (
            <article className="package-card" key={travelPackage.id}>
              <div className="package-image"><img src={travelPackage.image} alt={travelPackage.country} /><span className="image-tag">{travelPackage.id} · {travelPackage.days} days</span></div>
              <div className="package-card-copy">
                <div className="package-card-top"><div><span className="eyebrow">{travelPackage.country} · {travelPackage.nights} nights</span><h3>{travelPackage.title}</h3></div><StatusPill status={travelPackage.status} /></div>
                <div className="package-inclusions">{travelPackage.inclusions.map((inclusion) => <span className="inclusion-pill" key={inclusion}><Check size={11} /> {inclusion}</span>)}</div>
                <div className="package-card-footer"><span><span className="price-caption">From · per journey</span><strong className="price-value">{formatCurrency(travelPackage.price)}</strong></span><span className="muted-copy">{travelPackage.bookings} bookings</span></div>
                <div className="package-actions">
                  <Button variant="outline" size="sm" onClick={() => openEditPackage(travelPackage)}><Pencil /> Edit details</Button>
                  <Button variant="ghost" size="sm" onClick={() => { setPackages((current) => current.map((item) => item.id === travelPackage.id ? { ...item, status: item.status === "Published" ? "Draft" : "Published" } : item)); notify(travelPackage.status === "Published" ? "Package moved to drafts" : "Package published"); }}>
                    {travelPackage.status === "Published" ? "Unpublish" : "Publish"} <ArrowUpRight />
                  </Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : <div className="empty-state">No journeys match that search.</div>}
    </>
  );

  const renderTripBuilder = () => (
    <>
      <PageHeading
        eyebrow="A journey, made personal"
        title="Build a trip around them."
        description="Bring the pieces together. The customer-facing price and your working margin stay in step."
        action={<Button variant="outline" onClick={() => setModal("quote")}><FileText /> Preview quotation</Button>}
      />
      <div className="trip-layout">
        <div className="trip-main">
          <section className="trip-section">
            <div className="trip-section-heading"><span className="trip-section-number">01</span><h2>Who’s going, and where?</h2></div>
            <div className="form-grid">
              <label className="field-label">Journey name<input className="field-control" value={tripTitle} onChange={(event) => setTripTitle(event.target.value)} /></label>
              <label className="field-label">Traveller name<input className="field-control" value={travellerName} onChange={(event) => setTravellerName(event.target.value)} placeholder="Add a customer name" /></label>
              <label className="field-label">Destination<select className="field-control" value={selectedCountry} onChange={(event) => { const destination = destinations.find((item) => item.country === event.target.value); if (destination) chooseDestination(destination); }}>{destinations.map((destination) => <option key={destination.country} value={destination.country}>{destination.city}, {destination.country}</option>)}</select></label>
              <label className="field-label">Local partner<select className="field-control" disabled={availablePartners.length === 0} value={selectedVendorId} onChange={(event) => setSelectedVendorId(event.target.value)}>{availablePartners.length > 0 ? availablePartners.map((vendor) => <option key={vendor.id} value={vendor.id}>{vendor.name} · {vendor.city}</option>) : <option value="">No local partner yet</option>}</select></label>
              <label className="field-label">Departure date<input className="field-control" type="date" value={travelDate} onChange={(event) => setTravelDate(event.target.value)} /></label>
              <label className="field-label">Travellers<input className="field-control" type="number" min={1} max={20} value={travellers} onChange={(event) => setTravellers(Math.max(1, Number(event.target.value) || 1))} /></label>
              <label className="field-label">Agency service charge<div className="money-input-wrap"><span>₹</span><input className="field-control" type="number" min={0} value={serviceCharge} onChange={(event) => setServiceCharge(Math.max(0, Number(event.target.value) || 0))} /></div></label>
            </div>
          </section>
          <section className="trip-section">
            <div className="trip-section-heading"><span className="trip-section-number">02</span><div><h2>The details behind the journey</h2><span className="muted-copy">Internal costs only · not shown in the quotation</span></div></div>
            <div className="expense-grid">
              {(Object.keys(expenseLabels) as ExpenseCategory[]).map((category) => (
                <label className="field-label" key={category}>{expenseLabels[category]}<div className="money-input-wrap"><span>₹</span><input className="field-control" type="number" min={0} value={expenseBreakdown[category]} onChange={(event) => setExpenseBreakdown((current) => ({ ...current, [category]: Math.max(0, Number(event.target.value) || 0) }))} /></div></label>
              ))}
              <label className="field-label">Customer package amount<div className="money-input-wrap"><span>₹</span><input className="field-control" type="number" min={0} value={sellingPrice ?? totals.packageAmount} onChange={(event) => setSellingPrice(Math.max(0, Number(event.target.value) || 0))} /></div></label>
            </div>
          </section>
          <section className="trip-section">
            <div className="trip-section-heading"><span className="trip-section-number">03</span><h2>Give each day its own feeling</h2></div>
            <div className="itinerary-list">
              {itinerary.map((item, index) => (
                <div className="itinerary-item" key={`${item.day}-${index}`}>
                  <span className="itinerary-day">{item.day}</span>
                  <label className="itinerary-edit"><span className="sr-only">Day title</span><input value={item.title} onChange={(event) => setItinerary((current) => current.map((day, dayIndex) => dayIndex === index ? { ...day, title: event.target.value } : day))} /><span className="sr-only">Day details</span><input value={item.detail} onChange={(event) => setItinerary((current) => current.map((day, dayIndex) => dayIndex === index ? { ...day, detail: event.target.value } : day))} /></label>
                  <Button variant="ghost" size="icon" aria-label={`Remove ${item.day}`} title={`Remove ${item.day}`} onClick={() => setItinerary((current) => current.filter((_, dayIndex) => dayIndex !== index))}><X /></Button>
                </div>
              ))}
            </div>
            <Button variant="outline" size="sm" className="add-day-button" onClick={addItineraryDay}><Plus /> Add a day</Button>
          </section>
        </div>
        <aside className="trip-summary">
          <div className="trip-summary-card">
            <img className="summary-image" src={activeDestination.image} alt={`${activeDestination.city} trip preview`} />
            <div className="summary-content">
              <span className="eyebrow">Your working summary</span>
              <h2>{tripTitle || `A journey in ${activeDestination.city}`}</h2>
              <div className="summary-line"><span>Flights &amp; local arrangements</span><strong>{formatCurrency(totals.totalExpenses)}</strong></div>
              <div className="summary-line"><span>Agency service charge</span><strong>{formatCurrency(serviceCharge)}</strong></div>
              <div className="summary-total"><span>Customer amount</span><strong>{formatCurrency(totals.packageAmount)}</strong></div>
              <div className="profit-highlight"><span>Expected gross profit</span><strong>{formatCurrency(totals.grossProfit)}</strong><span>Margin</span><strong>{totals.profitMarginPercent.toFixed(1)}%</strong></div>
              <div className="summary-travel-meta"><span><CalendarDays size={13} /> {tripDateLabel(travelDate)}</span><span><Users size={13} /> {travellers} travellers</span></div>
              <div className="summary-actions"><Button variant="secondary" onClick={() => setModal("quote")}><FileText /> Preview quotation</Button><Button onClick={addBooking}><Check /> Add to bookings</Button></div>
            </div>
          </div>
          <p className="trip-note"><Check size={14} /> Your expenses and margin are private. The quotation only shows the agreed journey and total.</p>
        </aside>
      </div>
    </>
  );

  const renderBookings = () => (
    <>
      <PageHeading
        eyebrow="Every journey, in good hands"
        title="Bookings in motion."
        description="Keep traveller details, payment progress and departure plans close at hand."
        action={<Button variant="outline" onClick={exportBookings}><Download /> Export bookings</Button>}
      />
      <div className="filter-row booking-controls">
        <label className="list-search"><Search size={15} /><input aria-label="Search bookings" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Name, destination or reference" /></label>
        <label className="filter-select-label"><span>Show</span><select value={bookingFilter} onChange={(event) => setBookingFilter(event.target.value)}><option>All bookings</option>{statusOrder.map((status) => <option key={status}>{status}</option>)}</select><ChevronDown size={14} /></label>
        <span className="muted-copy">{filteredBookings.length} of {bookings.length} journeys</span>
      </div>
      <div className="data-surface table-scroll">
        <table className="data-table"><thead><tr><th>Booking</th><th>Destination</th><th>Departure</th><th>Travellers</th><th>Customer amount</th><th>Payment</th><th>Status</th><th>Update</th></tr></thead>
          <tbody>{filteredBookings.map((booking) => (
            <tr key={booking.id}>
              <td><span className="booking-code">{booking.id}</span><div className="person-subline">Created for</div><Person name={booking.customer} detail="" /></td>
              <td>{booking.destination}</td><td>{booking.travelDate}</td><td>{booking.travellers}</td>
              <td><strong>{formatCurrency(booking.amount)}</strong></td>
              <td><span className="payment-cell">{formatCurrency(booking.paid)} paid</span><span className="person-subline">{formatCurrency(Math.max(booking.amount - booking.paid, 0))} remaining</span></td>
              <td><StatusPill status={booking.status} /></td>
              <td><Button className="row-action" variant="ghost" size="sm" onClick={() => advanceBooking(booking.id)} title="Move booking to the next status">Next status <ArrowRight /></Button></td>
            </tr>
          ))}</tbody>
        </table>
        {filteredBookings.length === 0 && <div className="empty-state">No bookings match your filters.</div>}
      </div>
    </>
  );

  const renderVendors = () => (
    <>
      <PageHeading
        eyebrow="People who make it local"
        title="A world of trusted partners."
        description="Keep the people, services and local commitments that bring each trip to life in one place."
        action={<Button onClick={() => { setVendorForm(emptyVendorForm); setModal("vendor"); }}><Plus /> Add a partner</Button>}
      />
      <div className="destination-toolbar"><label className="list-search"><Search size={15} /><input aria-label="Search partners" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by name, city or country" /></label><span className="muted-copy">{filteredVendors.length} partners · {new Set(vendors.map((vendor) => vendor.country)).size} countries</span></div>
      <div className="vendor-grid">
        {filteredVendors.map((vendor) => (
          <article className="vendor-card" key={vendor.id}>
            <div className="vendor-card-top"><div className="vendor-avatar"><span>{initials(vendor.name)}</span></div><StatusPill status={vendor.rating === "New" ? "Preparing" : "Confirmed"} /></div>
            <h3>{vendor.name}</h3><p className="vendor-card-company">{vendor.company}</p>
            <span className="vendor-location"><MapPin size={13} /> {vendor.city}, {vendor.country}</span>
            <div className="service-tags">{vendor.services.map((service) => <span className="inclusion-pill" key={service}>{service}</span>)}</div>
            <div className="vendor-meta-grid"><span>Negotiated rate<strong>{formatCurrency(vendor.rate, vendor.currency)}</strong></span><span>Payment terms<strong>{vendor.terms}</strong></span><span>Pending payment<strong>{formatCurrency(vendor.pending, vendor.currency)}</strong></span><span>Partner rating<strong>{vendor.rating}{vendor.rating !== "New" && " / 5"}</strong></span></div>
            {vendor.rateCard && <div className="vendor-rate-card"><span className="eyebrow">Local service rates · {vendor.currency}</span><div>{Object.entries(vendor.rateCard).map(([service, amount]) => <span key={service}>{service}<strong>{formatCurrency(amount ?? 0, vendor.currency)}</strong></span>)}</div></div>}
            {(vendor.email || vendor.phone) && <div className="vendor-contact">{vendor.email && <a href={`mailto:${vendor.email}`}>{vendor.email}</a>}{vendor.phone && <a href={`tel:${vendor.phone}`}>{vendor.phone}</a>}</div>}
            <div className="vendor-card-actions"><Button variant="outline" size="sm" onClick={() => { if (vendor.email) window.location.href = `mailto:${vendor.email}`; else notify("Add contact details when creating a partner"); }}><Send /> Contact partner</Button><Button variant="ghost" size="sm" disabled={vendor.pending === 0} onClick={() => { setVendors((current) => current.map((item) => item.id === vendor.id ? { ...item, pending: 0 } : item)); notify(`${vendor.company} marked as paid`); }}>Mark paid <Check /></Button></div>
          </article>
        ))}
      </div>
    </>
  );

  const renderCustomers = () => {
    const normalized = query.toLowerCase().trim();
    const filteredCustomers = customers.filter((customer) => `${customer.name} ${customer.email} ${customer.phone}`.toLowerCase().includes(normalized));
    return (
      <>
        <PageHeading eyebrow="The people behind every itinerary" title="Know who’s going."
          description="A considered record of your travellers, their past journeys and what they’re looking forward to next."
          action={<Button variant="outline" onClick={() => chooseSection("Bookings")}><CalendarDays /> See bookings</Button>} />
        <div className="destination-toolbar"><label className="list-search"><Search size={15} /><input aria-label="Search customers" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find a traveller" /></label><span className="muted-copy">{filteredCustomers.length} travellers in your address book</span></div>
        <div className="customer-list">
          <div className="customer-list-heading"><span>Traveller</span><span>Recent journeys</span><span>Lifetime bookings</span><span>Contact</span></div>
          {filteredCustomers.map((customer) => (
            <div className="customer-row" key={customer.id}>
              <Person name={customer.name} detail={`${customer.email} · ${customer.phone}`} />
              <span className="customer-next-trip"><span className="price-caption">Next journey</span><strong>{customer.nextTrip}</strong></span>
              <span><strong>{customer.trips}</strong><span className="person-subline">{formatCurrency(customer.spent)} spent</span></span>
              <div className="customer-actions"><Button variant="ghost" size="icon" aria-label={`Email ${customer.name}`} title={`Email ${customer.name}`} onClick={() => { window.location.href = `mailto:${customer.email}`; }}><Send /></Button><Button variant="ghost" size="icon" aria-label={`Book a trip for ${customer.name}`} title={`Book a trip for ${customer.name}`} onClick={() => { setTravellerName(customer.name); chooseSection("Custom Trip Builder"); }}><Plus /></Button></div>
            </div>
          ))}
          {filteredCustomers.length === 0 && <div className="empty-state">No travellers match your search.</div>}
        </div>
      </>
    );
  };

  const renderFinance = () => {
    const confirmedSales = bookings.filter((booking) => booking.status === "Confirmed").reduce((total, booking) => total + booking.amount, 0);
    return (
      <>
        <PageHeading eyebrow="The numbers behind the journeys" title="A healthier way to see the whole picture."
          description="Revenue, balances and partner commitments—clear enough to act on, without losing sight of the people behind them." />
        <div className="finance-lead">
          <section className="finance-hero"><span className="eyebrow">Booked sales · all journeys</span><h2>{formatCurrency(grossSales)}</h2><p>From {bookings.length} active bookings, with {formatCurrency(pendingCustomerPayments)} still to collect. Partner balances remain in their quoted currencies.</p><div className="finance-inline-stats"><span><ArrowUpRight size={15} /> {formatCurrency(confirmedSales)} confirmed</span>{vendorBalanceEntries.map(([currency, amount]) => <span key={currency}><Clock3 size={15} /> {formatCurrency(amount, currency)} due</span>)}</div></section>
          <section className="finance-side"><span className="eyebrow">International partners</span><h3>Every currency, in its own language.</h3><p>Amounts below remain in the currency your partner works in.</p><div className="currency-list">{vendors.filter((vendor) => vendor.pending > 0).map((vendor) => <div className="currency-row" key={vendor.id}><span>{vendor.company} <span className="person-subline">{vendor.currency}</span></span><strong>{formatCurrency(vendor.pending, vendor.currency)}</strong></div>)}{vendors.every((vendor) => vendor.pending === 0) && <div className="currency-row"><span>All partner balances are clear</span><Check size={15} /></div>}</div></section>
        </div>
        <div className="dashboard-lower finance-lower">
          <section className="section-band"><div className="section-heading"><div><span className="eyebrow">The last six months</span><h2>Sales beside gross profit</h2></div><span className="muted-copy">₹ lakh</span></div><RevenueChart /></section>
          <section className="section-band"><div className="section-heading"><div><span className="eyebrow">Expected this month</span><h2>Coming due</h2></div></div><div className="finance-due-list"><div><span className="due-icon"><HandCoins /></span><span>Customer balances<strong>{formatCurrency(pendingCustomerPayments)}</strong></span><ArrowDownRight /></div>{vendorBalanceEntries.length > 0 ? vendorBalanceEntries.map(([currency, amount]) => <div key={currency}><span className="due-icon due-icon-coral"><Building2 /></span><span>Partner balances · {currency}<strong>{formatCurrency(amount, currency)}</strong></span><ArrowUpRight /></div>) : <div><span className="due-icon due-icon-coral"><Building2 /></span><span>Partner balances<strong>All clear</strong></span><Check /></div>}</div></section>
        </div>
        <section className="finance-footnote"><span><CircleDollarSign size={16} /> Internal trip pricing</span><span>Every custom journey keeps the expense breakdown and expected gross profit private, separate from the customer quotation.</span><Button variant="outline" onClick={() => chooseSection("Custom Trip Builder")}>Open trip builder <ArrowRight /></Button></section>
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
        <PageHeading eyebrow="Patterns that help you plan" title="The season, in perspective."
          description="A small set of useful signals for shaping your next collection and caring for the journeys already booked."
          action={<Button onClick={exportBookings}><Download /> Download bookings CSV</Button>} />
        <div className="report-grid">
          <div className="report-item"><span>Booked sales</span><strong>{formatCurrency(grossSales)}</strong><p>{bookings.length} active journeys</p></div>
          <div className="report-item"><span>Confirmed departures</span><strong>{confirmed}</strong><p>{bookings.length - confirmed} journeys still in progress</p></div>
          <div className="report-item"><span>Average booking value</span><strong>{formatCurrency(averageBooking)}</strong><p>Across current bookings</p></div>
        </div>
        <div className="reports-detail-grid">
          <section className="report-feature"><div className="section-heading"><div><span className="eyebrow">Six-month view</span><h2>Revenue &amp; gross profit</h2></div><span className="muted-copy">₹ lakh</span></div><RevenueChart /></section>
          <section className="report-destination"><span className="eyebrow">Most requested</span><h2>{popularDestination?.name ?? "No bookings yet"}</h2><p>{popularDestination?.count ?? 0} current bookings mention this destination.</p>{popularDestination && <img src={destinations.find((destination) => destination.city === popularDestination.name)?.image} alt={popularDestination.name} />}</section>
        </div>
        <section className="report-export"><div><span className="eyebrow">Take it with you</span><h2>Booking register</h2><p>Download a spreadsheet-ready view of every traveller, balance and departure.</p></div><Button variant="outline" onClick={exportBookings}><Download /> Download CSV</Button></section>
      </>
    );
  };

  const renderSection = () => {
    switch (section) {
      case "Overview": return renderOverview();
      case "Destinations": return renderDestinations();
      case "Travel Packages": return renderPackages();
      case "Custom Trip Builder": return renderTripBuilder();
      case "Bookings": return renderBookings();
      case "Vendors": return renderVendors();
      case "Customers": return renderCustomers();
      case "Finance": return renderFinance();
      case "Reports": return renderReports();
      default: return renderOverview();
    }
  };

  return (
    <div className="shiv-app">
      <header className="app-header">
        <div className="header-inner">
          <Button variant="ghost" className="brand-lockup" onClick={() => chooseSection("Overview")} aria-label="SHIV home">
            <span className="brand-mark"><Compass size={18} /></span><span><span className="brand-word">SHIV</span><span className="brand-caption">Journeys, thoughtfully arranged</span></span>
          </Button>
          <nav className="main-navigation" aria-label="Main navigation">
            {navigation.map((item) => {
              const Icon = item.icon;
              return <Button key={item.label} variant="ghost" size="sm" className="nav-button" data-active={section === item.label} aria-current={section === item.label ? "page" : undefined} onClick={() => chooseSection(item.label)}><Icon />{item.label}</Button>;
            })}
          </nav>
          <div className="header-actions">
            <label className="header-search"><Search size={15} /><input aria-label={`Search ${section.toLowerCase()}`} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search this view" /></label>
            <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label={isDark ? "Switch to light appearance" : "Switch to dark appearance"} title={isDark ? "Switch to light appearance" : "Switch to dark appearance"}>{isDark ? <Sun /> : <Moon />}</Button>
            <span className="profile-chip" aria-label="SHIV travel desk">ST</span>
          </div>
        </div>
      </header>
      <main className="workspace-main page-enter" key={section}>{renderSection()}</main>
      <footer className="workspace-footer"><span>SHIV · Travel, thoughtfully arranged</span><span>Made for journeys that stay with you.</span></footer>

      {modal && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setModal(null); }}>
        <section className={`modal-dialog ${modal === "quote" ? "quote-dialog" : ""}`} role="dialog" aria-modal="true" aria-labelledby="modal-title">
          <div className="modal-header"><div><span className="eyebrow">{modal === "quote" ? "For your traveller" : modal === "package" ? "The package collection" : "Your local network"}</span><h2 id="modal-title">{modal === "quote" ? "A journey, made for you." : modal === "package" ? editingPackage ? "Edit this journey" : "Create a new journey" : "Add an international partner"}</h2></div><Button variant="ghost" size="icon" aria-label="Close dialog" onClick={() => setModal(null)}><X /></Button></div>
          {modal === "package" && <form className="modal-form-grid" onSubmit={savePackage}>
            <label className="field-label">Journey title<input className="field-control" required value={packageForm.title} onChange={(event) => setPackageForm((current) => ({ ...current, title: event.target.value }))} placeholder="A garden in the city" /></label>
            <label className="field-label">Destination<select className="field-control" value={packageForm.country} onChange={(event) => setPackageForm((current) => ({ ...current, country: event.target.value }))}>{destinations.map((destination) => <option key={destination.city}>{destination.city}</option>)}</select></label>
            <div className="form-grid three"><label className="field-label">Days<input className="field-control" type="number" min={2} required value={packageForm.days} onChange={(event) => setPackageForm((current) => ({ ...current, days: event.target.value }))} /></label><label className="field-label">Nights<input className="field-control" type="number" min={1} required value={packageForm.nights} onChange={(event) => setPackageForm((current) => ({ ...current, nights: event.target.value }))} /></label><label className="field-label">Price (₹)<input className="field-control" type="number" min={0} required value={packageForm.price} onChange={(event) => setPackageForm((current) => ({ ...current, price: event.target.value }))} /></label></div>
            <div className="modal-footer"><Button variant="outline" type="button" onClick={() => setModal(null)}>Cancel</Button><Button type="submit">{editingPackage ? "Save changes" : "Save as draft"} <ArrowRight /></Button></div>
          </form>}
          {modal === "vendor" && <form className="modal-form-grid" onSubmit={saveVendor}>
            <div className="form-grid"><label className="field-label">Contact name<input className="field-control" required value={vendorForm.name} onChange={(event) => setVendorForm((current) => ({ ...current, name: event.target.value }))} /></label><label className="field-label">Company<input className="field-control" required value={vendorForm.company} onChange={(event) => setVendorForm((current) => ({ ...current, company: event.target.value }))} /></label><label className="field-label">City<input className="field-control" required value={vendorForm.city} onChange={(event) => setVendorForm((current) => ({ ...current, city: event.target.value }))} /></label><label className="field-label">Country<input className="field-control" required value={vendorForm.country} onChange={(event) => setVendorForm((current) => ({ ...current, country: event.target.value }))} /></label><label className="field-label">Email<input className="field-control" type="email" value={vendorForm.email} onChange={(event) => setVendorForm((current) => ({ ...current, email: event.target.value }))} /></label><label className="field-label">Phone<input className="field-control" type="tel" value={vendorForm.phone} onChange={(event) => setVendorForm((current) => ({ ...current, phone: event.target.value }))} /></label><label className="field-label">Currency<select className="field-control" value={vendorForm.currency} onChange={(event) => setVendorForm((current) => ({ ...current, currency: event.target.value }))}>{["USD", "AED", "EUR", "THB", "INR", "JPY"].map((currency) => <option key={currency}>{currency}</option>)}</select></label><label className="field-label">Negotiated rate<input className="field-control" type="number" min={0} value={vendorForm.rate} onChange={(event) => setVendorForm((current) => ({ ...current, rate: event.target.value }))} /></label></div>
            <div className="vendor-rate-form"><span className="eyebrow">Local service rates · {vendorForm.currency}</span><div className="form-grid three">{([["hotels", "Hotels"], ["food", "Food"], ["transport", "Transport"], ["activities", "Activities"]] as const).map(([field, label]) => <label className="field-label" key={field}>{label}<input className="field-control" type="number" min={0} value={vendorForm[field]} onChange={(event) => setVendorForm((current) => ({ ...current, [field]: event.target.value }))} /></label>)}</div></div>
            <label className="field-label">Payment terms<select className="field-control" value={vendorForm.terms} onChange={(event) => setVendorForm((current) => ({ ...current, terms: event.target.value }))}>{["Net 7 days", "Net 14 days", "Net 30 days", "50% on booking"].map((term) => <option key={term}>{term}</option>)}</select></label>
            <div className="modal-footer"><Button variant="outline" type="button" onClick={() => setModal(null)}>Cancel</Button><Button type="submit">Add partner <ArrowRight /></Button></div>
          </form>}
          {modal === "quote" && <div className="quote-preview">
            <img className="quote-preview-image" src={activeDestination.image} alt={`${activeDestination.city} landscape`} />
            <div className="quote-preview-body"><span className="eyebrow">A private journey · {activeDestination.country}</span><h2>{tripTitle || `A journey in ${activeDestination.city}`}</h2><p>Prepared for {travellerName.trim() || "your traveller"} · {travellers} travellers · departing {tripDateLabel(travelDate)}.</p><div className="quote-inclusions">{packageInclusions.map((inclusion) => <span key={inclusion}><Check size={13} />{inclusion}</span>)}</div><div className="quote-itinerary"><strong>Your days, at a glance</strong>{itinerary.slice(0, 4).map((item, index) => <span key={`${item.day}-${index}`}><b>{item.day}</b>{item.title}</span>)}</div><div className="quote-total-row"><span>Journey total · all travellers</span><strong>{formatCurrency(totals.packageAmount)}</strong></div><p className="quote-private-note">A thoughtfully arranged journey, with the details taken care of.</p><div className="modal-footer"><Button variant="outline" onClick={() => setModal(null)}>Close preview</Button><Button onClick={addBooking}><Check /> Add to bookings</Button></div></div>
          </div>}
        </section>
      </div>}
      {notice && <div className="notice-toast" role="status"><Check size={16} />{notice}</div>}
    </div>
  );
}

function RevenueChart() {
  const highestSales = Math.max(...monthlyRevenue.map((item) => item.sales));
  return (
    <div className="revenue-chart-wrap">
      <div className="chart-summary"><div><span className="metric-label">Six-month booked sales</span><strong className="chart-total">₹588L</strong></div><div className="chart-legend"><span><i className="legend-dot" /> Sales</span><span><i className="legend-dot profit" /> Gross profit</span></div></div>
      <div className="revenue-chart" role="img" aria-label="Monthly sales and gross profit from June to November">
        {monthlyRevenue.map((item) => <div className="chart-column" key={item.month} title={`${item.month}: ₹${item.sales} lakh sales, ₹${item.profit} lakh gross profit`}><div className="chart-bar-stack"><div className="chart-bar" style={{ height: `${(item.sales / highestSales) * 100}%` }} /><div className="chart-bar profit" style={{ height: `${(item.profit / highestSales) * 100}%` }} /></div><span className="chart-month">{item.month}</span></div>)}
      </div>
    </div>
  );
}

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "SHIV · Thoughtful travel, beautifully arranged" },
      { name: "description", content: "A visual workspace for shaping journeys, caring for travellers, and keeping every detail in good hands." },
      { property: "og:title", content: "SHIV · Thoughtful travel, beautifully arranged" },
      { property: "og:description", content: "A visual workspace for shaping journeys, caring for travellers, and keeping every detail in good hands." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: App,
});