import {
  ArrowRight,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  Flame,
  SlidersHorizontal,
  Snowflake,
  Sparkles,
  Sun,
  User,
  UserPlus,
  Users,
  WalletCards,
} from "lucide-react";
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type FormEvent,
  type KeyboardEvent,
  type SetStateAction,
} from "react";

import { ClientSelectField } from "@/components/ClientSelectField";
import { Button } from "@/components/ui/button";
import type { DeskUser } from "@/lib/auth-users";
import { normalizePhoneDigits } from "@/lib/customer-documents";
import {
  computeGroupTripStats,
  formatGroupDateShort,
  isOpenGroupTripBatch,
  ROOM_PREFERENCES,
} from "@/lib/group-trips";
import {
  addDaysToIsoDate,
  hasLeadDetailsChangedBeyondNameAndPhone,
  hasNewLeadExtraDetails,
} from "@/lib/lead-utils";
import { formatCurrency } from "@/lib/travel-finance";
import type {
  Customer,
  GroupTrip,
  Lead,
  LeadFollowUpChannel,
  LeadPriority,
  LeadSource,
  LeadStatus,
  RoomPreference,
  TravelPackage,
} from "@/lib/travel-data";

export type LeadFormState = {
  customerId: string;
  name: string;
  email: string;
  phone: string;
  whatsapp: string;
  city: string;
  company: string;
  destination: string;
  departureCity: string;
  tripType: string;
  packageId: string;
  groupTripId: string;
  roomPreference: RoomPreference;
  travelDate: string;
  returnDate: string;
  nights: string;
  budget: string;
  budgetType: "Total Trip" | "Per Person";
  adults: string;
  children: string;
  infants: string;
  hotelCategory: string;
  mealPlan: string;
  visaRequired: string;
  flightRequired: string;
  source: LeadSource | "";
  priority: LeadPriority | "";
  assignedTo: string;
  status: LeadStatus;
  lostReason: string;
  followUp: string;
  followUpTime: string;
  followUpType: LeadFollowUpChannel | "";
  notes: string;
};

export const LEAD_SOURCES: LeadSource[] = [
  "Website",
  "WhatsApp",
  "Instagram",
  "Referral",
  "Walk-in",
  "Phone Call",
  "Google Ads",
  "Corporate",
];

export const LEAD_TRIP_TYPES = [
  "Leisure",
  "Family",
  "Honeymoon",
  "Group Tour",
  "Luxury",
  "Adventure",
  "Corporate",
  "Pilgrimage",
] as const;

export const LEAD_HOTEL_CATEGORIES = [
  "Any",
  "3-Star",
  "4-Star",
  "5-Star",
  "Luxury Resort / Villa",
  "Boutique / Homestay",
] as const;

export const LEAD_MEAL_PLANS = [
  "Any",
  "EP (Room Only)",
  "CP (Breakfast)",
  "MAP (Breakfast + Dinner)",
  "AP (All Meals)",
  "AI (All Inclusive)",
] as const;

export const LEAD_FOLLOW_UP_CHANNELS: LeadFollowUpChannel[] = [
  "Call",
  "WhatsApp",
  "Email",
  "Meeting",
  "Quote Follow-up",
];

export const LEAD_PRIORITIES: LeadPriority[] = ["Hot", "Warm", "Cold"];

export function createEmptyLeadForm(): LeadFormState {
  return {
    customerId: "",
    name: "",
    email: "",
    phone: "",
    whatsapp: "",
    city: "",
    company: "",
    destination: "",
    departureCity: "",
    tripType: "",
    packageId: "",
    groupTripId: "",
    roomPreference: "Twin Sharing",
    travelDate: "",
    returnDate: "",
    nights: "",
    budget: "",
    budgetType: "Total Trip",
    adults: "",
    children: "",
    infants: "",
    hotelCategory: "",
    mealPlan: "",
    visaRequired: "",
    flightRequired: "",
    source: "",
    priority: "",
    assignedTo: "",
    status: "New",
    lostReason: "",
    followUp: "",
    followUpTime: "",
    followUpType: "",
    notes: "",
  };
}

export function LeadForm({
  form,
  setForm,
  editingLead,
  baselineForm,
  onStatusManualChange,
  hasLinkedQuote = false,
  hasLinkedBooking = false,
  customers = [],
  onCreateCustomer,
  onNotify,
  packages,
  groupTrips = [],
  destinationSuggestions,
  statusOptions,
  assignableUsers = [],
  isAdmin = true,
  currentUserName = "",
  onSubmit,
  onCancel,
}: {
  form: LeadFormState;
  setForm: Dispatch<SetStateAction<LeadFormState>>;
  editingLead: Lead | null;
  baselineForm?: LeadFormState;
  onStatusManualChange?: () => void;
  hasLinkedQuote?: boolean;
  hasLinkedBooking?: boolean;
  customers?: Customer[];
  onCreateCustomer?: (customer: Customer) => void;
  onNotify?: (message: string) => void;
  packages: TravelPackage[];
  groupTrips?: GroupTrip[];
  destinationSuggestions: string[];
  statusOptions: LeadStatus[];
  assignableUsers?: DeskUser[];
  isAdmin?: boolean;
  currentUserName?: string;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
}) {
  const phoneInputId = useId();
  const phoneListboxId = useId();
  const phonePickerRef = useRef<HTMLDivElement>(null);
  const phoneAutoFilledCustomerIdRef = useRef<string | null>(null);
  const fallbackBaselineRef = useRef<LeadFormState>(form);
  const baselineKeyRef = useRef<string>(editingLead?.id ?? "__new__");
  const [manualStatusChosen, setManualStatusChosen] = useState(false);

  const currentBaselineKey = editingLead?.id ?? "__new__";
  if (baselineKeyRef.current !== currentBaselineKey) {
    baselineKeyRef.current = currentBaselineKey;
    fallbackBaselineRef.current = form;
  }
  const effectiveBaseline = baselineForm ?? fallbackBaselineRef.current;

  useEffect(() => {
    setManualStatusChosen(false);
  }, [currentBaselineKey]);

  useEffect(() => {
    if (!editingLead || editingLead.status !== "New") return;
    if (form.status !== "New" || manualStatusChosen) return;
    if (hasLeadDetailsChangedBeyondNameAndPhone(form, effectiveBaseline)) {
      setForm((current) =>
        current.status === "New" ? { ...current, status: "Contacted" } : current,
      );
    }
  }, [editingLead, effectiveBaseline, form, manualStatusChosen, setForm]);
  const [phoneDropdownOpen, setPhoneDropdownOpen] = useState(false);
  const [phoneShowAllOnOpen, setPhoneShowAllOnOpen] = useState(false);
  const [phoneHighlightedIndex, setPhoneHighlightedIndex] = useState(0);
  const [showContactExtras, setShowContactExtras] = useState(() =>
    Boolean(
      editingLead &&
      (editingLead.whatsapp?.trim() || editingLead.email?.trim() || editingLead.company?.trim()),
    ),
  );
  const [showTripExtras, setShowTripExtras] = useState(false);
  const [showDealExtras, setShowDealExtras] = useState(false);

  const normalizedTypedPhone = normalizePhoneDigits(form.phone);
  const phoneMatchedCustomer = useMemo(() => {
    if (normalizedTypedPhone.length < 7) return undefined;
    return customers.find(
      (customer) => normalizePhoneDigits(customer.phone) === normalizedTypedPhone,
    );
  }, [customers, normalizedTypedPhone]);

  const phoneFilteredCustomers = useMemo(() => {
    const rawQuery = form.phone.trim().toLowerCase();
    if (phoneShowAllOnOpen || !rawQuery) {
      return customers;
    }
    return customers.filter((customer) => {
      const customerDigits = normalizePhoneDigits(customer.phone);
      const matchesDigits =
        normalizedTypedPhone.length > 0 && customerDigits.includes(normalizedTypedPhone);
      const matchesText = `${customer.phone} ${customer.name} ${customer.email} ${customer.id}`
        .toLowerCase()
        .includes(rawQuery);
      return matchesDigits || matchesText;
    });
  }, [customers, form.phone, normalizedTypedPhone, phoneShowAllOnOpen]);

  useEffect(() => {
    if (!phoneDropdownOpen) return;
    const handleOutsideMouseDown = (event: MouseEvent) => {
      if (phonePickerRef.current && !phonePickerRef.current.contains(event.target as Node)) {
        setPhoneDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideMouseDown);
    return () => document.removeEventListener("mousedown", handleOutsideMouseDown);
  }, [phoneDropdownOpen]);

  useEffect(() => {
    setPhoneHighlightedIndex(0);
  }, [phoneFilteredCustomers.length, phoneDropdownOpen]);

  const linkedCustomer = useMemo(
    () => (form.customerId ? customers.find((item) => item.id === form.customerId) : undefined),
    [customers, form.customerId],
  );

  const applyMatchedCustomer = (customer: Customer, overridePhone?: string) => {
    phoneAutoFilledCustomerIdRef.current = customer.id;
    setForm((current) => ({
      ...current,
      customerId: customer.id,
      name: customer.name,
      phone: overridePhone ?? (customer.phone || current.phone),
      email: customer.email || current.email,
      city: customer.city ?? current.city,
    }));
  };

  const handleSelectCustomer = (customer: Customer) => {
    phoneAutoFilledCustomerIdRef.current = null;
    setPhoneDropdownOpen(false);
    setPhoneShowAllOnOpen(false);
    setForm((current) => ({
      ...current,
      customerId: customer.id,
      name: customer.name,
      phone: customer.phone || current.phone,
      email: customer.email || current.email,
      city: customer.city ?? current.city,
    }));
  };

  const handlePhoneKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (!phoneDropdownOpen) {
        setPhoneShowAllOnOpen(true);
        setPhoneDropdownOpen(true);
        return;
      }
      if (phoneFilteredCustomers.length > 0) {
        setPhoneHighlightedIndex((current) => (current + 1) % phoneFilteredCustomers.length);
      }
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      if (!phoneDropdownOpen) {
        setPhoneShowAllOnOpen(true);
        setPhoneDropdownOpen(true);
        return;
      }
      if (phoneFilteredCustomers.length > 0) {
        setPhoneHighlightedIndex(
          (current) =>
            (current - 1 + phoneFilteredCustomers.length) % phoneFilteredCustomers.length,
        );
      }
      return;
    }

    if (event.key === "Enter" && phoneDropdownOpen && phoneFilteredCustomers.length > 0) {
      const target = phoneFilteredCustomers[phoneHighlightedIndex];
      if (target) {
        event.preventDefault();
        handleSelectCustomer(target);
      }
      return;
    }

    if (event.key === "Escape" && phoneDropdownOpen) {
      event.preventDefault();
      setPhoneDropdownOpen(false);
    }
  };

  const handlePhoneChange = (nextPhone: string) => {
    const nextDigits = normalizePhoneDigits(nextPhone);
    const matched =
      nextDigits.length >= 7
        ? customers.find((customer) => normalizePhoneDigits(customer.phone) === nextDigits)
        : undefined;

    if (matched && !editingLead) {
      const canAutoFill =
        !form.name.trim() || phoneAutoFilledCustomerIdRef.current !== null;
      if (canAutoFill) {
        applyMatchedCustomer(matched, nextPhone);
        return;
      }
    }

    setForm((current) => {
      const wasPhoneAutoFilled = phoneAutoFilledCustomerIdRef.current !== null;
      const existingLinked = current.customerId
        ? customers.find((item) => item.id === current.customerId)
        : undefined;
      const stillMatchesLinked = existingLinked
        ? normalizePhoneDigits(existingLinked.phone) === nextDigits
        : false;

      if (wasPhoneAutoFilled && !stillMatchesLinked) {
        phoneAutoFilledCustomerIdRef.current = null;
        return {
          ...current,
          customerId: "",
          name: "",
          email: "",
          city: "",
          phone: nextPhone,
        };
      }

      return {
        ...current,
        ...(current.customerId && !stillMatchesLinked && nextDigits.length >= 7
          ? { customerId: "" }
          : {}),
        phone: nextPhone,
      };
    });
  };

  const visibleTopStatusOptions = statusOptions.filter((status) => status !== "Qualified");
  const needsQuoteForProposalSent = Boolean(
    editingLead &&
    !hasLinkedQuote &&
    (editingLead.status === "New" ||
      editingLead.status === "Contacted" ||
      editingLead.status === "Lost") &&
    (form.status === "Proposal sent" || form.status === "Qualified"),
  );
  const needsBookingForWon = Boolean(
    editingLead &&
    !hasLinkedBooking &&
    editingLead.status !== "Won" &&
    editingLead.status !== "Lost" &&
    form.status === "Won",
  );

  const enteredPax =
    (Number(form.adults) || 0) + (Number(form.children) || 0) + (Number(form.infants) || 0);
  const totalPax = Math.max(1, enteredPax);

  const isGroupMode = Boolean(form.groupTripId) || form.tripType === "Group Tour";

  const selectableBatches = useMemo(
    () =>
      groupTrips.filter(
        (trip) => isOpenGroupTripBatch(trip) || trip.id === form.groupTripId,
      ),
    [groupTrips, form.groupTripId],
  );

  const selectedBatch = useMemo(
    () =>
      form.groupTripId
        ? groupTrips.find((trip) => trip.id === form.groupTripId)
        : undefined,
    [groupTrips, form.groupTripId],
  );

  const handleInquiryModeChange = (mode: "custom" | "group") => {
    setForm((current) => {
      if (mode === "group") {
        return {
          ...current,
          tripType: "Group Tour",
          adults: current.adults && Number(current.adults) > 0 ? current.adults : "1",
          children: "0",
          infants: "0",
          roomPreference: current.roomPreference || "Twin Sharing",
        };
      }
      return {
        ...current,
        groupTripId: "",
        tripType: current.tripType === "Group Tour" ? "" : current.tripType,
      };
    });
  };

  const handleSelectBatch = (batchId: string) => {
    const picked = groupTrips.find((trip) => trip.id === batchId);
    setForm((current) => {
      if (!picked) {
        return {
          ...current,
          groupTripId: "",
          tripType: "Group Tour",
        };
      }
      const seats = Math.max(1, Number(current.adults) || 1);
      const isoStart = /^\d{4}-\d{2}-\d{2}$/.test(picked.departureDate)
        ? picked.departureDate
        : current.travelDate;
      const isoEnd =
        picked.returnDate && /^\d{4}-\d{2}-\d{2}$/.test(picked.returnDate)
          ? picked.returnDate
          : current.returnDate;
      return {
        ...current,
        groupTripId: picked.id,
        tripType: "Group Tour",
        destination: picked.destination,
        departureCity: picked.departureCity ?? current.departureCity,
        travelDate: isoStart,
        returnDate: isoEnd,
        nights: String(picked.nights || current.nights || 4),
        packageId: picked.packageId ?? current.packageId,
        adults: String(seats),
        children: "0",
        infants: "0",
        budgetType: "Total Trip",
        budget: String(Math.round(picked.pricePerPerson * seats)),
      };
    });
  };

  const handleGroupSeatsChange = (nextSeatsRaw: string) => {
    const seats = Math.max(1, Number(nextSeatsRaw) || 1);
    setForm((current) => {
      const batch = current.groupTripId
        ? groupTrips.find((trip) => trip.id === current.groupTripId)
        : undefined;
      return {
        ...current,
        adults: nextSeatsRaw,
        children: "0",
        infants: "0",
        ...(batch
          ? { budget: String(Math.round(batch.pricePerPerson * seats)) }
          : {}),
      };
    });
  };

  const handlePackageSelect = (packageId: string) => {
    const picked = packages.find((pkg) => pkg.id === packageId);
    setForm((current) => {
      if (!picked) {
        return { ...current, packageId: "" };
      }
      const nextAdults = Math.max(1, Number(current.adults) || 2);
      const estimatedBudget =
        picked.pricingBasis === "Family" || (picked.pricingBasis as string | undefined) === "Per Group"
          ? picked.price
          : picked.pricingBasis === "Per Couple"
            ? picked.price * Math.max(1, Math.ceil(nextAdults / 2))
            : picked.price * Math.max(1, totalPax);

      return {
        ...current,
        packageId: picked.id,
        destination: current.destination.trim() || picked.country,
        nights: String(picked.nights),
        tripType: picked.category || current.tripType,
        hotelCategory: picked.hotelCategory || current.hotelCategory,
        mealPlan: picked.mealPlan || current.mealPlan,
        budget: current.budget.trim() ? current.budget : String(estimatedBudget),
      };
    });
  };

  const todayIso = new Date().toISOString().slice(0, 10);
  const tomorrowIso = addDaysToIsoDate(todayIso, 1);
  const plusThreeIso = addDaysToIsoDate(todayIso, 3);
  const budgetNumeric = Number(form.budget) || 0;
  const newLeadWillAutoMoveToContacted = Boolean(
    !editingLead &&
      form.status === "New" &&
      hasNewLeadExtraDetails(form, effectiveBaseline, isAdmin),
  );

  return (
    <form className="modal-form-grid lead-adv-form" autoComplete="off" onSubmit={onSubmit}>
      <div className="lead-form-summary" aria-label="Lead inquiry preview">
        <div className="lead-form-summary-top">
          <div className="lead-form-summary-main">
            <div className="lead-summary-kicker-row">
              <span className="lead-summary-kicker">
                {editingLead ? `Updating ${editingLead.id}` : "New Inquiry Brief"}
              </span>
              {form.priority && (
                <span className="lead-priority-pill" data-priority={form.priority}>
                  {form.priority}
                </span>
              )}
              {isGroupMode && (
                <span className="lead-group-badge">
                  <Users size={11} />
                  {selectedBatch ? selectedBatch.id : "Group Trip"}
                </span>
              )}
            </div>
            <strong className="lead-summary-title">
              {form.name.trim() || "Unnamed Client"} · {form.destination.trim() || "Destination TBD"}
            </strong>
            <span className="lead-summary-meta">
              {isGroupMode
                ? `${selectedBatch ? selectedBatch.title : "Group Trip"} · ${enteredPax > 0 ? `${enteredPax} seat${enteredPax === 1 ? "" : "s"}` : "Seats TBD"} · ${form.roomPreference}`
                : [
                    form.tripType,
                    form.nights ? `${form.nights}N` : "",
                    enteredPax > 0
                      ? `${enteredPax} traveller${enteredPax === 1 ? "" : "s"}`
                      : "",
                    form.departureCity.trim() ? `From ${form.departureCity.trim()}` : "",
                  ]
                    .filter(Boolean)
                    .join(" · ") || "Manual inquiry details"}
            </span>
          </div>
          <div className="lead-form-summary-badges">
            <div className="lead-summary-budget">
              <span>{form.budgetType}</span>
              <strong>{budgetNumeric > 0 ? formatCurrency(budgetNumeric) : "Budget TBD"}</strong>
            </div>
          </div>
        </div>
        {editingLead && (
          <div className="lead-summary-status-picker" role="group" aria-label="Lead status">
            <span className="lead-summary-status-label">Status</span>
            <div className="lead-summary-status-pills">
              {visibleTopStatusOptions.map((status) => {
                const isWonDisabled =
                  status === "Won" &&
                  (editingLead.status === "New" ||
                    editingLead.status === "Contacted" ||
                    editingLead.status === "Lost");
                const isBackFromWonDisabled =
                  editingLead.status === "Won" && status !== "Won" && status !== "Lost";
                return (
                  <button
                    key={status}
                    type="button"
                    className="lead-summary-status-btn"
                    data-status={status}
                    data-active={form.status === status}
                    disabled={isWonDisabled || isBackFromWonDisabled}
                    onClick={() => {
                      setManualStatusChosen(true);
                      onStatusManualChange?.();
                      setForm((current) => ({ ...current, status }));
                    }}
                  >
                    <span className="lead-status-dot" aria-hidden="true" />
                    <span>{status}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <div className="lead-form-layout">
        <div className="lead-form-col">
          <section className="lead-form-section">
            <div className="lead-section-head">
              <div className="lead-section-title">
                <span className="lead-step-badge" aria-hidden="true">
                  1
                </span>
                <div>
                  <span className="lead-section-eyebrow">
                    <User size={13} /> Client &amp; Contact
                  </span>
                  <p className="lead-section-sub">Primary traveller &amp; reach-out channels</p>
                </div>
              </div>
              <button
                type="button"
                className="lead-drawer-toggle"
                aria-expanded={showContactExtras}
                onClick={() => setShowContactExtras((prev) => !prev)}
              >
                <span>{showContactExtras ? "Hide extras" : "+ WhatsApp, Email & Company"}</span>
                {showContactExtras ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
              </button>
            </div>
            <div className="lead-grid-2">
              <div className="field-label client-picker-field" ref={phonePickerRef}>
                <div className="field-label-head">
                  <label htmlFor={phoneInputId}>Phone</label>
                  <span className="field-required-mark" aria-hidden="true">
                    *
                  </span>
                </div>
                <div className="client-picker-input-wrap">
                  <input
                    id={phoneInputId}
                    className="field-control client-picker-input"
                    type="tel"
                    required
                    value={form.phone}
                    autoComplete="off"
                    role="combobox"
                    aria-expanded={phoneDropdownOpen}
                    aria-controls={phoneListboxId}
                    aria-autocomplete="list"
                    onFocus={() => {
                      setPhoneShowAllOnOpen(true);
                      setPhoneDropdownOpen(true);
                    }}
                    onChange={(event) => {
                      setPhoneShowAllOnOpen(false);
                      setPhoneDropdownOpen(true);
                      handlePhoneChange(event.target.value);
                    }}
                    onKeyDown={handlePhoneKeyDown}
                    placeholder="+91 98..."
                  />
                  {customers.length > 0 && (
                    <button
                      type="button"
                      className="client-picker-toggle"
                      data-open={phoneDropdownOpen}
                      aria-label="Toggle Phone client list"
                      tabIndex={-1}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => {
                        if (phoneDropdownOpen) {
                          setPhoneDropdownOpen(false);
                        } else {
                          setPhoneShowAllOnOpen(true);
                          setPhoneDropdownOpen(true);
                        }
                      }}
                    >
                      <ChevronDown size={15} />
                    </button>
                  )}
                </div>

                {phoneDropdownOpen && customers.length > 0 && (
                  <div
                    id={phoneListboxId}
                    role="listbox"
                    aria-label="Clients matching phone"
                    className="client-picker-dropdown"
                  >
                    {phoneFilteredCustomers.length > 0 ? (
                      phoneFilteredCustomers.map((customer, index) => {
                        const customerDigits = normalizePhoneDigits(customer.phone);
                        const isSelected =
                          normalizedTypedPhone.length >= 7 &&
                          customerDigits === normalizedTypedPhone;
                        const meta = [customer.phone, customer.id, customer.city]
                          .filter(Boolean)
                          .join(" · ");
                        return (
                          <button
                            key={customer.id}
                            type="button"
                            role="option"
                            aria-selected={isSelected}
                            className="client-picker-option"
                            data-highlighted={index === phoneHighlightedIndex}
                            data-selected={isSelected}
                            onMouseEnter={() => setPhoneHighlightedIndex(index)}
                            onMouseDown={(event) => event.preventDefault()}
                            onClick={() => handleSelectCustomer(customer)}
                          >
                            <span className="client-picker-option-main">
                              <strong>{customer.name}</strong>
                              {meta && <span className="client-picker-option-meta">{meta}</span>}
                            </span>
                            {isSelected && (
                              <Check size={14} className="client-picker-option-check" />
                            )}
                          </button>
                        );
                      })
                    ) : (
                      <div className="client-picker-empty">
                        <span>No client matching &ldquo;{form.phone.trim()}&rdquo;.</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
              {onCreateCustomer ? (
                <ClientSelectField
                  label="Full name"
                  value={form.name}
                  onChangeValue={(nextName) => {
                    phoneAutoFilledCustomerIdRef.current = null;
                    setForm((current) => ({
                      ...current,
                      name: nextName,
                      customerId:
                        linkedCustomer &&
                        linkedCustomer.name.trim().toLowerCase() === nextName.trim().toLowerCase()
                          ? current.customerId
                          : "",
                    }));
                  }}
                  onSelectCustomer={handleSelectCustomer}
                  customers={customers}
                  onCreateCustomer={onCreateCustomer}
                  {...(onNotify ? { onNotify } : {})}
                  placeholder="Search or enter client name..."
                  required
                  showRequiredMark
                  requireQuickAddPhone
                  quickAddPrefill={{
                    name: form.name,
                    phone: form.phone,
                    email: form.email,
                    city: form.city,
                  }}
                />
              ) : (
                <label className="field-label">
                  Full name
                  <input
                    className="field-control"
                    required
                    value={form.name}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, name: event.target.value }))
                    }
                    placeholder="Client or couple name"
                  />
                </label>
              )}
            </div>
            <div className="lead-grid-2">
              <label className="field-label">
                Client city
                <input
                  className="field-control"
                  value={form.city}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, city: event.target.value }))
                  }
                  placeholder="Chennai / Mumbai..."
                />
              </label>
              <label className="field-label">
                Source
                <select
                  className="field-control"
                  value={form.source}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      source: event.target.value as LeadSource | "",
                    }))
                  }
                >
                  <option value="">Select source</option>
                  {LEAD_SOURCES.map((source) => (
                    <option key={source} value={source}>
                      {source}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            {phoneMatchedCustomer ? (
              <div className="lead-client-match-banner is-matched" role="status">
                <div className="lead-client-match-copy">
                  <CheckCircle2 size={14} />
                  <span>
                    Existing client matched: <strong>{phoneMatchedCustomer.name}</strong> (
                    {phoneMatchedCustomer.id})
                    {phoneMatchedCustomer.city ? ` · ${phoneMatchedCustomer.city}` : ""}
                    {phoneMatchedCustomer.email ? ` · ${phoneMatchedCustomer.email}` : ""}
                  </span>
                </div>
                {form.name.trim().toLowerCase() !==
                  phoneMatchedCustomer.name.trim().toLowerCase() && (
                  <button
                    type="button"
                    className="lead-inline-link"
                    onClick={() => applyMatchedCustomer(phoneMatchedCustomer, form.phone)}
                  >
                    Use {phoneMatchedCustomer.name}
                  </button>
                )}
              </div>
            ) : (
              !editingLead &&
              normalizedTypedPhone.length >= 7 &&
              !linkedCustomer && (
                <div className="lead-client-match-banner is-new" role="status">
                  <div className="lead-client-match-copy">
                    <UserPlus size={14} />
                    <span>
                      No matching client for this phone — new client will be saved to Clients DB.
                    </span>
                  </div>
                </div>
              )
            )}
            {showContactExtras && (
              <div className="lead-subpanel lead-grid-3">
                <label className="field-label">
                  <span className="lead-label-row">
                    <span>WhatsApp</span>
                    {form.phone.trim() && form.whatsapp !== form.phone && (
                      <button
                        type="button"
                        className="lead-inline-link"
                        onClick={() =>
                          setForm((current) => ({ ...current, whatsapp: current.phone }))
                        }
                      >
                        Same as phone
                      </button>
                    )}
                  </span>
                  <input
                    className="field-control"
                    type="tel"
                    value={form.whatsapp}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, whatsapp: event.target.value }))
                    }
                    placeholder="WhatsApp number"
                  />
                </label>
                <label className="field-label">
                  Email
                  <input
                    className="field-control"
                    type="email"
                    value={form.email}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, email: event.target.value }))
                    }
                    placeholder="client@email.com"
                  />
                </label>
                <label className="field-label">
                  Company / Group name
                  <input
                    className="field-control"
                    value={form.company}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, company: event.target.value }))
                    }
                    placeholder="Optional group name"
                  />
                </label>
              </div>
            )}
          </section>

          <section className="lead-form-section">
            <div className="lead-section-head">
              <div className="lead-section-title">
                <span className="lead-step-badge" aria-hidden="true">
                  2
                </span>
                <div>
                  <span className="lead-section-eyebrow">
                    <Compass size={13} /> Trip &amp; Traveller Requirements
                  </span>
                  <p className="lead-section-sub">Destination, travel date &amp; party size</p>
                </div>
              </div>
              <span className="lead-pax-pill">
                {isGroupMode
                  ? `${enteredPax} seat${enteredPax === 1 ? "" : "s"}`
                  : enteredPax > 0
                    ? `Total ${enteredPax} travellers`
                    : "Travellers TBD"}
              </span>
            </div>

            <div className="lead-mode-switch" role="group" aria-label="Inquiry type">
              <button
                type="button"
                className="lead-mode-btn"
                data-active={!isGroupMode}
                onClick={() => handleInquiryModeChange("custom")}
              >
                <Compass size={13} />
                <span>Private / Custom</span>
              </button>
              <button
                type="button"
                className="lead-mode-btn"
                data-active={isGroupMode}
                onClick={() => handleInquiryModeChange("group")}
              >
                <Users size={13} />
                <span>Group / Strangers Trip</span>
              </button>
            </div>

            {isGroupMode && (
              <div className="lead-subpanel lead-group-subpanel">
                <span className="lead-subpanel-label">Group Departure Batch &amp; Seat Request</span>
                <div className="lead-grid-3">
                  <label className="field-label">
                    Strangers trip batch
                    <select
                      aria-label="Strangers trip batch"
                      className="field-control"
                      value={form.groupTripId}
                      onChange={(event) => handleSelectBatch(event.target.value)}
                    >
                      <option value="">Any open batch / Flexible</option>
                      {selectableBatches.map((batch) => {
                        const stats = computeGroupTripStats(batch);
                        return (
                          <option key={batch.id} value={batch.id}>
                            {batch.id} · {batch.title} ({formatGroupDateShort(batch.departureDate)} ·{" "}
                            {stats.availableSeats} left · {formatCurrency(batch.pricePerPerson)})
                          </option>
                        );
                      })}
                    </select>
                  </label>
                  <label className="field-label">
                    Seats needed
                    <input
                      aria-label="Seats needed"
                      className="field-control"
                      type="number"
                      min={1}
                      value={form.adults}
                      onChange={(event) => handleGroupSeatsChange(event.target.value)}
                    />
                  </label>
                  <label className="field-label">
                    Room sharing
                    <select
                      aria-label="Room sharing"
                      className="field-control"
                      value={form.roomPreference}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          roomPreference: event.target.value as RoomPreference,
                        }))
                      }
                    >
                      {ROOM_PREFERENCES.map((pref) => (
                        <option key={pref} value={pref}>
                          {pref}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </div>
            )}

            <div className="lead-grid-3">
              <label className="field-label">
                Destination interest
                <input
                  className="field-control"
                  list="lead-destination-options"
                  autoComplete="off"
                  value={form.destination}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      destination: event.target.value,
                    }))
                  }
                  placeholder="Enter destination"
                />
                <datalist id="lead-destination-options">
                  {destinationSuggestions.map((option) => (
                    <option key={option} value={option} />
                  ))}
                </datalist>
              </label>
              <label className="field-label">
                Departure city / airport
                <input
                  className="field-control"
                  autoComplete="off"
                  value={form.departureCity}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, departureCity: event.target.value }))
                  }
                  placeholder="e.g. Chennai (MAA)"
                />
              </label>
              <label className="field-label">
                Preferred travel date
                <input
                  className="field-control"
                  type="date"
                  value={form.travelDate}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, travelDate: event.target.value }))
                  }
                />
              </label>
              <label className="field-label">
                Duration (Nights)
                <input
                  className="field-control"
                  type="number"
                  min={1}
                  value={form.nights}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, nights: event.target.value }))
                  }
                  placeholder="e.g. 4"
                />
              </label>
              {!isGroupMode && (
                <>
                  <label className="field-label">
                    Adults (12+ yrs)
                    <input
                      className="field-control"
                      type="number"
                      min={1}
                      value={form.adults}
                      onChange={(event) =>
                        setForm((current) => ({ ...current, adults: event.target.value }))
                      }
                      placeholder="e.g. 2"
                    />
                  </label>
                  <label className="field-label">
                    Children
                    <input
                      className="field-control"
                      type="number"
                      min={0}
                      value={form.children}
                      onChange={(event) =>
                        setForm((current) => ({ ...current, children: event.target.value }))
                      }
                      placeholder="0"
                    />
                  </label>
                </>
              )}
            </div>

            <div className="lead-collapse-bar">
              <button
                type="button"
                className="lead-collapse-trigger"
                aria-expanded={showTripExtras}
                onClick={() => setShowTripExtras((prev) => !prev)}
              >
                <span className="lead-collapse-title">
                  <SlidersHorizontal size={13} />
                  <span>Package, Stay &amp; Travel Preferences</span>
                </span>
                <span className="lead-collapse-meta">
                  <span>
                    {[
                      form.tripType,
                      form.hotelCategory,
                      form.mealPlan,
                      form.flightRequired ? `Flights ${form.flightRequired}` : "",
                      form.visaRequired
                        ? `Visa ${form.visaRequired === "Yes" ? "Required" : form.visaRequired}`
                        : "",
                    ]
                      .filter(Boolean)
                      .join(" · ") || "Optional preferences"}
                  </span>
                  {showTripExtras ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                </span>
              </button>
              {showTripExtras && (
                <div className="lead-collapse-body">
                  <div className="lead-grid-3">
                    <label className="field-label">
                      Trip type / occasion
                      <select
                        className="field-control"
                        value={form.tripType}
                        onChange={(event) =>
                          setForm((current) => ({ ...current, tripType: event.target.value }))
                        }
                      >
                        <option value="">Select trip type</option>
                        {LEAD_TRIP_TYPES.map((type) => (
                          <option key={type} value={type}>
                            {type}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="field-label">
                      Interested package (optional)
                      <select
                        className="field-control"
                        value={form.packageId}
                        onChange={(event) => handlePackageSelect(event.target.value)}
                      >
                        <option value="">Custom / Not selected</option>
                        {packages.map((pkg) => (
                          <option key={pkg.id} value={pkg.id}>
                            {pkg.country} · {pkg.title} ({pkg.nights}N)
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="field-label">
                      Return date
                      <input
                        className="field-control"
                        type="date"
                        value={form.returnDate}
                        onChange={(event) =>
                          setForm((current) => ({ ...current, returnDate: event.target.value }))
                        }
                      />
                    </label>
                    <label className="field-label">
                      Infants
                      <input
                        className="field-control"
                        type="number"
                        min={0}
                        value={form.infants}
                        onChange={(event) =>
                          setForm((current) => ({ ...current, infants: event.target.value }))
                        }
                        placeholder="0"
                      />
                    </label>
                    <label className="field-label">
                      Hotel category
                      <select
                        className="field-control"
                        value={form.hotelCategory}
                        onChange={(event) =>
                          setForm((current) => ({
                            ...current,
                            hotelCategory: event.target.value,
                          }))
                        }
                      >
                        <option value="">Select hotel category</option>
                        {LEAD_HOTEL_CATEGORIES.map((category) => (
                          <option key={category} value={category}>
                            {category}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="field-label">
                      Meal plan
                      <select
                        className="field-control"
                        value={form.mealPlan}
                        onChange={(event) =>
                          setForm((current) => ({ ...current, mealPlan: event.target.value }))
                        }
                      >
                        <option value="">Select meal plan</option>
                        {LEAD_MEAL_PLANS.map((plan) => (
                          <option key={plan} value={plan}>
                            {plan}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="field-label">
                      Flights
                      <select
                        className="field-control"
                        value={form.flightRequired}
                        onChange={(event) =>
                          setForm((current) => ({
                            ...current,
                            flightRequired: event.target.value,
                          }))
                        }
                      >
                        <option value="">Select flights</option>
                        <option value="Included">Included</option>
                        <option value="Excluded (Land only)">Land only</option>
                        <option value="Flexible">Flexible</option>
                      </select>
                    </label>
                    <label className="field-label">
                      Visa
                      <select
                        className="field-control"
                        value={form.visaRequired}
                        onChange={(event) =>
                          setForm((current) => ({ ...current, visaRequired: event.target.value }))
                        }
                      >
                        <option value="">Select visa</option>
                        <option value="Yes">Required</option>
                        <option value="No">Not needed</option>
                        <option value="Already has visa">Has visa</option>
                      </select>
                    </label>
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>

        <div className="lead-form-col lead-form-aside">
          <section className="lead-form-section">
            <div className="lead-section-head">
              <div className="lead-section-title">
                <span className="lead-step-badge" aria-hidden="true">
                  3
                </span>
                <div>
                  <span className="lead-section-eyebrow">
                    <WalletCards size={13} /> Budget &amp; Qualification
                  </span>
                  <p className="lead-section-sub">Deal value, priority &amp; ownership</p>
                </div>
              </div>
              <button
                type="button"
                className="lead-drawer-toggle"
                aria-expanded={showDealExtras}
                onClick={() => setShowDealExtras((prev) => !prev)}
              >
                <span>{showDealExtras ? "Less options" : "+ Basis & Channel"}</span>
                {showDealExtras ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
              </button>
            </div>

            <div className="lead-grid-2">
              <label className="field-label">
                Budget (₹)
                <input
                  className="field-control"
                  type="number"
                  min={0}
                  value={form.budget}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, budget: event.target.value }))
                  }
                  placeholder="e.g. 250000"
                />
              </label>
              <label className="field-label">
                Assigned agent
                {!isAdmin && currentUserName ? (
                  <input
                    className="field-control"
                    readOnly
                    value={form.assignedTo || currentUserName}
                    title="Leads you create are assigned to your account"
                  />
                ) : assignableUsers.length > 0 ? (
                  <select
                    className="field-control"
                    value={form.assignedTo}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, assignedTo: event.target.value }))
                    }
                  >
                    <option value="">Unassigned</option>
                    {assignableUsers
                      .filter((u) => u.status === "Active")
                      .map((user) => (
                        <option key={user.id} value={user.name}>
                          {user.name} ({user.role === "admin" ? "Admin" : `@${user.username}`})
                        </option>
                      ))}
                    {form.assignedTo.trim() &&
                      !assignableUsers.some(
                        (u) =>
                          u.status === "Active" &&
                          u.name.trim().toLowerCase() === form.assignedTo.trim().toLowerCase(),
                      ) && <option value={form.assignedTo}>{form.assignedTo}</option>}
                  </select>
                ) : (
                  <input
                    className="field-control"
                    value={form.assignedTo}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, assignedTo: event.target.value }))
                    }
                    placeholder="e.g. Irfan / Sales Desk"
                  />
                )}
              </label>
            </div>

            <div className="field-label">
              <span>Lead temperature</span>
              <div className="lead-priority-pills" role="group" aria-label="Lead priority">
                {LEAD_PRIORITIES.map((level) => (
                  <button
                    key={level}
                    type="button"
                    className="lead-priority-btn"
                    data-priority={level}
                    data-active={form.priority === level}
                    onClick={() =>
                      setForm((current) => ({
                        ...current,
                        priority: current.priority === level ? "" : level,
                      }))
                    }
                  >
                    {level === "Hot" ? (
                      <Flame size={12} />
                    ) : level === "Warm" ? (
                      <Sun size={12} />
                    ) : (
                      <Snowflake size={12} />
                    )}
                    <span>{level}</span>
                  </button>
                ))}
              </div>
            </div>

            {showDealExtras && (
              <div className="lead-subpanel">
                <label className="field-label">
                  Budget basis
                  <select
                    className="field-control"
                    value={form.budgetType}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        budgetType: event.target.value as "Total Trip" | "Per Person",
                      }))
                    }
                  >
                    <option value="Total Trip">Total Trip</option>
                    <option value="Per Person">Per Person</option>
                  </select>
                </label>
              </div>
            )}

            {editingLead && (
              <label className="field-label">
                Stage
                <select
                  className="field-control"
                  value={form.status}
                  onChange={(event) => {
                    setManualStatusChosen(true);
                    onStatusManualChange?.();
                    setForm((current) => ({
                      ...current,
                      status: event.target.value as LeadStatus,
                    }));
                  }}
                >
                  {statusOptions.map((status) => {
                    const isWonDisabled =
                      status === "Won" &&
                      editingLead.status === "Lost";
                    const isBackFromWonDisabled =
                      editingLead.status === "Won" && status !== "Won" && status !== "Lost";
                    return (
                      <option
                        key={status}
                        value={status}
                        disabled={isWonDisabled || isBackFromWonDisabled}
                      >
                        {status}
                      </option>
                    );
                  })}
                </select>
              </label>
            )}

            {editingLead && form.status === "Lost" && (
              <label className="field-label">
                Lost reason
                <input
                  className="field-control"
                  value={form.lostReason}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, lostReason: event.target.value }))
                  }
                  placeholder="e.g. Budget mismatch, Booked elsewhere, Trip postponed..."
                />
              </label>
            )}

            {needsQuoteForProposalSent && (
              <div className="lead-client-match-banner is-new" role="status">
                <span>0 quotes linked — saving opens the quote form before moving to Proposal sent.</span>
              </div>
            )}

            {needsBookingForWon && (
              <div className="lead-client-match-banner is-new" role="status">
                <span>
                  0 bookings linked — saving opens a popup to convert a quotation or create a
                  new quote before moving to Won.
                </span>
              </div>
            )}
          </section>

          <section className="lead-form-section">
            <div className="lead-section-head">
              <div className="lead-section-title">
                <span className="lead-step-badge" aria-hidden="true">
                  4
                </span>
                <div>
                  <span className="lead-section-eyebrow">
                    <CalendarClock size={13} /> Follow-up &amp; Notes
                  </span>
                  <p className="lead-section-sub">Callback reminder &amp; special requests</p>
                </div>
              </div>
            </div>

            <div className="lead-grid-2">
              <label className="field-label">
                <span className="lead-label-row">
                  <span>Follow-up date</span>
                  <span className="followup-date-presets">
                    <button
                      type="button"
                      className="followup-preset-btn"
                      data-active={form.followUp === todayIso}
                      onClick={() =>
                        setForm((current) => ({
                          ...current,
                          followUp: todayIso,
                          followUpTime: current.followUpTime || "11:00",
                        }))
                      }
                    >
                      Today
                    </button>
                    <button
                      type="button"
                      className="followup-preset-btn"
                      data-active={form.followUp === tomorrowIso}
                      onClick={() =>
                        setForm((current) => ({
                          ...current,
                          followUp: tomorrowIso,
                          followUpTime: current.followUpTime || "11:00",
                        }))
                      }
                    >
                      Tomorrow
                    </button>
                    <button
                      type="button"
                      className="followup-preset-btn"
                      data-active={form.followUp === plusThreeIso}
                      onClick={() =>
                        setForm((current) => ({
                          ...current,
                          followUp: plusThreeIso,
                          followUpTime: current.followUpTime || "11:00",
                        }))
                      }
                    >
                      +3D
                    </button>
                    <button
                      type="button"
                      className="followup-preset-btn"
                      data-active={false}
                      disabled={!form.followUp}
                      onClick={() =>
                        setForm((current) => ({
                          ...current,
                          followUp: "",
                          followUpTime: "",
                        }))
                      }
                    >
                      Clear
                    </button>
                  </span>
                </span>
                <input
                  className="field-control"
                  type="date"
                  value={form.followUp}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, followUp: event.target.value }))
                  }
                />
              </label>

              <label className="field-label">
                <span className="lead-label-row">
                  <span>Follow-up time</span>
                  <span className="muted-copy">Optional</span>
                </span>
                <input
                  className="field-control"
                  type="time"
                  aria-label="Follow-up time"
                  value={form.followUpTime}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, followUpTime: event.target.value }))
                  }
                />
              </label>
            </div>

            {showDealExtras && (
              <div className="lead-subpanel">
                <label className="field-label">
                  Next follow-up via
                  <select
                    className="field-control"
                    value={form.followUpType}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        followUpType: event.target.value as LeadFollowUpChannel | "",
                      }))
                    }
                  >
                    <option value="">Select channel</option>
                    {LEAD_FOLLOW_UP_CHANNELS.map((channel) => (
                      <option key={channel} value={channel}>
                        {channel}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            )}

            <label className="field-label">
              Notes &amp; special requests
              <textarea
                className="field-control lead-notes-field"
                rows={3}
                value={form.notes}
                onChange={(event) =>
                  setForm((current) => ({ ...current, notes: event.target.value }))
                }
                placeholder="Special occasions, room preferences, dietary needs, constraints..."
              />
            </label>
          </section>
        </div>
      </div>

      <div className="modal-footer lead-form-footer">
        <span className="lead-footer-hint">
          <Sparkles size={13} />
          <span>
            {needsQuoteForProposalSent
              ? "0 quotes linked — Update Lead opens the quote form before moving to Proposal sent."
              : needsBookingForWon
                ? "0 bookings linked — Update Lead opens quotation popup before moving to Won."
                : editingLead
                  ? editingLead.status === "New" && form.status === "Contacted"
                    ? "Details entered beyond Name & Phone — lead moved to Contacted."
                    : "Changes sync cleanly with the Kanban pipeline and Quotes."
                  : newLeadWillAutoMoveToContacted
                    ? "Details entered beyond Name & Phone — creates card in Contacted stage."
                    : "Name & Phone only — creates a pipeline card in New stage with callback reminder."}
          </span>
        </span>
        <div className="lead-footer-actions">
          <Button variant="outline" type="button" onClick={onCancel}>
            Cancel
          </Button>
          <Button className="button-hero" type="submit">
            {editingLead ? "Update Lead" : "Save Lead"} <ArrowRight />
          </Button>
        </div>
      </div>
    </form>
  );
}
