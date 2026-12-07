import {
  Building2,
  Check,
  ChevronDown,
  ChevronUp,
  Globe2,
  Send,
  Sparkles,
  User,
  Users,
  WalletCards,
} from "lucide-react";
import { useState, type FormEvent } from "react";

import { ClientSelectField } from "@/components/ClientSelectField";
import { Button } from "@/components/ui/button";
import { normalizePhoneDigits } from "@/lib/customer-documents";
import { packageImageFromKey } from "@/lib/desk-api";
import {
  computeGroupTripStats,
  formatGroupDateShort,
  isOpenGroupTripBatch,
  ROOM_PREFERENCES,
  toIsoDateInput,
} from "@/lib/group-trips";
import type {
  Customer,
  GroupTrip,
  Lead,
  QuoteKind,
  QuoteStatus,
  QuoteVendorPricing,
  RoomPreference,
  TravelPackage,
  Vendor,
} from "@/lib/travel-data";
import { formatCurrency, packagePriceMultiplier, packageUnitCost } from "@/lib/travel-finance";
import {
  calculateVendorPricingBreakdown,
  formatVendorCurrency,
  getExchangeRateToInr,
  getVendorAdultChildRates,
} from "@/lib/vendor-pricing";

export type NewPackageQuotePayload = {
  quoteKind?: QuoteKind;
  packageId?: string;
  groupTripId?: string;
  roomPreference?: RoomPreference;
  pricePerPerson?: number;
  tokenAmount?: number;
  leadId?: string;
  customerId?: string;
  vendorId?: string;
  adults?: number;
  children?: number;
  serviceCharge?: number;
  vendorPricing?: QuoteVendorPricing;
  customerName: string;
  email: string;
  phone: string;
  destination: string;
  tripTitle: string;
  travelDate: string;
  travellers: number;
  sellingPrice: number;
  costTotal: number;
  notes: string;
  status: QuoteStatus;
};

export type TripBuilderPrefill = {
  leadId?: string;
  customerId?: string;
  packageId?: string;
  vendorId?: string;
  adults?: number;
  children?: number;
  customerName?: string;
  email?: string;
  phone?: string;
  destination?: string;
  tripTitle?: string;
  travelDate?: string;
  travellers?: number;
  sellingPrice?: number;
};

type NewQuoteFormProps = {
  packages: TravelPackage[];
  groupTrips?: GroupTrip[] | undefined;
  vendors?: Vendor[] | undefined;
  customers: Customer[];
  leads: Lead[];
  destinationSuggestions: string[];
  defaultTravelDate: string;
  initialPackageId?: string | undefined;
  initialGroupTripId?: string | undefined;
  initialQuoteMode?: "package" | "group" | undefined;
  initialLeadId?: string | undefined;
  initialCustomer?:
    | {
        id?: string | undefined;
        name: string;
        email?: string | undefined;
        phone?: string | undefined;
      }
    | undefined;
  initialTravelDate?: string | undefined;
  moveLeadOnSend?: boolean | undefined;
  onSaveQuote: (payload: NewPackageQuotePayload) => void;
  onCreateCustomer: (customer: Customer) => void;
  onOpenTripBuilder: (prefill?: TripBuilderPrefill) => void;
  onNotify: (message: string) => void;
  onCancel: () => void;
};

function resolveLeadVendor(
  lead: Lead | undefined,
  vendors: Vendor[],
): {
  vendor: Vendor | undefined;
  adultRate: number;
  childRate: number;
  currency: string;
  commissionType: "percentage" | "flat";
  commissionValue: number;
  exchangeRate: number;
} | null {
  const selection = lead?.vendorSelection;
  if (!selection?.vendorId) return null;
  const matched = vendors.find((item) => item.id === selection.vendorId);
  if (matched) {
    const rates = getVendorAdultChildRates(matched);
    const adultRate =
      Number.isFinite(selection.adultRate) && selection.adultRate >= 0
        ? selection.adultRate
        : rates.adultRate;
    const childRate =
      Number.isFinite(selection.childRate) && selection.childRate >= 0
        ? selection.childRate
        : rates.childRate;
    return {
      vendor: matched,
      adultRate,
      childRate,
      currency: matched.currency,
      commissionType: selection.commissionType,
      commissionValue: selection.commissionValue,
      exchangeRate:
        selection.exchangeRate > 0
          ? selection.exchangeRate
          : getExchangeRateToInr(matched.currency),
    };
  }
  return {
    vendor: {
      id: selection.vendorId,
      name: selection.vendorName ?? "Selected Partner",
      company: selection.vendorCompany ?? selection.vendorName ?? "Partner DMC",
      city: selection.country,
      country: selection.country,
      services: [],
      currency: selection.currency,
      rate: selection.adultRate,
      adultRate: selection.adultRate,
      childRate: selection.childRate,
      ...(selection.sameChildRate !== undefined
        ? { sameChildRate: selection.sameChildRate }
        : {}),
      terms: "Net 14 days",
      pending: 0,
      rating: "New",
    },
    adultRate: selection.adultRate,
    childRate: selection.childRate,
    currency: selection.currency,
    commissionType: selection.commissionType,
    commissionValue: selection.commissionValue,
    exchangeRate:
      selection.exchangeRate > 0
        ? selection.exchangeRate
        : getExchangeRateToInr(selection.currency),
  };
}

/** Multi-path quote creator: quote an existing package, a group batch, or jump to Trip Builder. */
export function NewQuoteForm({
  packages,
  groupTrips = [],
  vendors = [],
  customers,
  leads,
  destinationSuggestions,
  defaultTravelDate,
  initialPackageId,
  initialGroupTripId,
  initialQuoteMode,
  initialLeadId,
  initialCustomer,
  initialTravelDate,
  moveLeadOnSend = false,
  onSaveQuote,
  onCreateCustomer,
  onOpenTripBuilder,
  onNotify,
  onCancel,
}: NewQuoteFormProps) {
  const orderedPackages = [
    ...packages.filter((item) => item.status === "Published"),
    ...packages.filter((item) => item.status !== "Published"),
  ];
  const orderedGroupTrips = [
    ...groupTrips.filter((item) => isOpenGroupTripBatch(item)),
    ...groupTrips.filter((item) => !isOpenGroupTripBatch(item)),
  ];

  const initialLead = initialLeadId ? leads.find((item) => item.id === initialLeadId) : undefined;
  const initialLeadVendorInfo = resolveLeadVendor(initialLead, vendors);

  const resolvedInitialGroupTripId = initialGroupTripId || initialLead?.groupTripId || "";
  const initialGroupTrip = resolvedInitialGroupTripId
    ? groupTrips.find((item) => item.id === resolvedInitialGroupTripId)
    : undefined;

  const resolvedInitialPackageId =
    initialPackageId || initialGroupTrip?.packageId || initialLead?.packageId || "";
  const initialPackage = resolvedInitialPackageId
    ? packages.find((item) => item.id === resolvedInitialPackageId)
    : undefined;
  const initialAdultsCount =
    initialLead?.adults !== undefined
      ? Math.max(0, initialLead.adults)
      : initialLead
        ? Math.max(1, initialLead.travellers || 1)
        : 1;
  const initialChildrenCount = Math.max(0, initialLead?.children ?? 0);
  const initialPax = Math.max(1, initialLead?.travellers || initialAdultsCount + initialChildrenCount || 1);
  const initialPkgMultiplier = initialPackage
    ? packagePriceMultiplier(initialPackage.pricingBasis, initialPax)
    : 1;

  const initialVendorBreakdown = initialLeadVendorInfo?.vendor
    ? calculateVendorPricingBreakdown({
        vendorId: initialLeadVendorInfo.vendor.id,
        vendorName: initialLeadVendorInfo.vendor.name,
        vendorCompany: initialLeadVendorInfo.vendor.company,
        country:
          initialLead?.vendorSelection?.country ||
          initialLeadVendorInfo.vendor.country ||
          initialLead?.destination ||
          "",
        currency: initialLeadVendorInfo.currency,
        exchangeRate: initialLeadVendorInfo.exchangeRate,
        adults: initialAdultsCount,
        children: initialChildrenCount,
        adultRate: initialLeadVendorInfo.adultRate,
        childRate: initialLeadVendorInfo.childRate,
        commissionType: initialLeadVendorInfo.commissionType,
        commissionValue: initialLeadVendorInfo.commissionValue,
      })
    : null;

  const initialBasePackageCost =
    initialGroupTrip && initialPackage
      ? packageUnitCost(initialPackage) * initialPax
      : initialPackage
        ? packageUnitCost(initialPackage) * initialPkgMultiplier
        : 0;

  const [quoteMode, setQuoteMode] = useState<"package" | "group">(
    () => initialQuoteMode ?? (initialGroupTrip ? "group" : "package"),
  );
  const [groupTripId, setGroupTripId] = useState(initialGroupTrip?.id ?? "");
  const [roomPreference, setRoomPreference] = useState<RoomPreference>(
    initialLead?.roomPreference ?? "Twin Sharing",
  );
  const [pricePerPerson, setPricePerPerson] = useState(() =>
    initialGroupTrip ? String(Math.round(initialGroupTrip.pricePerPerson)) : "",
  );
  const [tokenAmount, setTokenAmount] = useState(() =>
    initialGroupTrip?.tokenAmount && initialGroupTrip.tokenAmount > 0
      ? String(Math.round(initialGroupTrip.tokenAmount * initialPax))
      : "",
  );

  const [packageId, setPackageId] = useState(initialPackage?.id ?? "");
  const [leadId, setLeadId] = useState(initialLead?.id ?? "");
  const [customerId, setCustomerId] = useState(
    initialLead?.customerId ?? initialCustomer?.id ?? "",
  );
  const [customerName, setCustomerName] = useState(
    initialLead?.name ?? initialCustomer?.name ?? "",
  );
  const [email, setEmail] = useState(initialLead?.email ?? initialCustomer?.email ?? "");
  const [phone, setPhone] = useState(initialLead?.phone ?? initialCustomer?.phone ?? "");
  const [destination, setDestination] = useState(
    initialGroupTrip?.destination ??
      initialPackage?.country ??
      initialLead?.vendorSelection?.country ??
      initialLead?.destination ??
      "",
  );
  const [tripTitle, setTripTitle] = useState(
    initialGroupTrip?.title ??
      initialPackage?.title ??
      (initialLead?.destination ? `Trip to ${initialLead.destination}` : ""),
  );
  const [travelDate, setTravelDate] = useState(
    (initialGroupTrip ? toIsoDateInput(initialGroupTrip.departureDate) : "") ||
      initialTravelDate ||
      defaultTravelDate,
  );
  const [travellers, setTravellers] = useState(String(initialPax));
  const [adults, setAdults] = useState(String(initialAdultsCount));
  const [children, setChildren] = useState(String(initialChildrenCount));

  const [vendorId, setVendorId] = useState(initialLeadVendorInfo?.vendor?.id ?? "");
  const [vendorAdultRate, setVendorAdultRate] = useState(
    initialLeadVendorInfo ? String(initialLeadVendorInfo.adultRate) : "",
  );
  const [vendorChildRate, setVendorChildRate] = useState(
    initialLeadVendorInfo ? String(initialLeadVendorInfo.childRate) : "",
  );

  const [sellingPrice, setSellingPrice] = useState(
    initialGroupTrip
      ? String(Math.round(initialGroupTrip.pricePerPerson * initialPax))
      : initialPackage
        ? String(initialPackage.price * initialPkgMultiplier)
        : initialVendorBreakdown
          ? String(
              initialVendorBreakdown.totalWithCommissionInr ??
                initialVendorBreakdown.totalVendorCostInr + initialVendorBreakdown.commissionInr,
            )
          : initialLead && initialLead.budget > 0
            ? String(initialLead.budget)
            : "",
  );
  const [sellPriceManual, setSellPriceManual] = useState(false);
  const [costTotal, setCostTotal] = useState(
    String(initialBasePackageCost + (initialVendorBreakdown?.totalVendorCostInr ?? 0)),
  );
  const [commissionInrInput, setCommissionInrInput] = useState(
    initialVendorBreakdown ? String(initialVendorBreakdown.commissionInr) : "0",
  );
  const [notes, setNotes] = useState(initialLead?.notes ?? "");
  const [showContactFields, setShowContactFields] = useState(() =>
    Boolean(
      (initialLead && (initialLead.email?.trim() || initialLead.phone?.trim())) ||
      (initialCustomer && (initialCustomer.email?.trim() || initialCustomer.phone?.trim())),
    ),
  );

  const activeLead = leadId ? leads.find((item) => item.id === leadId) : initialLead;
  const activeLeadVendorInfo = resolveLeadVendor(activeLead, vendors);
  const allowedVendors = activeLeadVendorInfo?.vendor ? [activeLeadVendorInfo.vendor] : [];
  const selectedVendor = allowedVendors.find((item) => item.id === vendorId) ?? allowedVendors[0];

  const activePackage = packageId ? packages.find((item) => item.id === packageId) : undefined;
  const activeGroupTrip = groupTripId
    ? groupTrips.find((item) => item.id === groupTripId)
    : undefined;
  const activeGroupStats = activeGroupTrip ? computeGroupTripStats(activeGroupTrip) : null;
  const paxCount = Math.max(1, Number(travellers) || 1);
  const numericAdults = Math.max(0, Number(adults) || 0);
  const numericChildren = Math.max(0, Number(children) || 0);

  const activeVendorBreakdown: QuoteVendorPricing | null =
    selectedVendor && activeLeadVendorInfo
      ? calculateVendorPricingBreakdown({
          vendorId: selectedVendor.id,
          vendorName: selectedVendor.name,
          vendorCompany: selectedVendor.company,
          country:
            activeLead?.vendorSelection?.country ||
            selectedVendor.country ||
            destination.trim(),
          currency: activeLeadVendorInfo.currency,
          exchangeRate: activeLeadVendorInfo.exchangeRate,
          adults: numericAdults,
          children: numericChildren,
          adultRate: Math.max(0, Number(vendorAdultRate) || 0),
          childRate: Math.max(0, Number(vendorChildRate) || 0),
          commissionType: activeLeadVendorInfo.commissionType,
          commissionValue: activeLeadVendorInfo.commissionValue,
        })
      : null;

  const numericSell = Math.max(0, Number(sellingPrice) || 0);
  const numericCost = Math.max(0, Number(costTotal) || 0);
  const numericCommissionInr = Math.max(0, Number(commissionInrInput) || 0);
  const numericPerPerson = Math.max(0, Number(pricePerPerson) || 0);
  const numericToken = Math.max(0, Number(tokenAmount) || 0);
  const estimatedMargin = numericSell - numericCost;
  const marginPct = numericSell > 0 ? Math.round((estimatedMargin / numericSell) * 100) : 0;
  const costSharePct =
    numericSell > 0 ? Math.max(0, Math.min(100, Math.round((numericCost / numericSell) * 100))) : 0;

  const computeBasePackageCost = (
    nextPax: number,
    pkg: TravelPackage | undefined,
    mode: "package" | "group",
    trip: GroupTrip | undefined,
  ) => {
    if (mode === "group") {
      const linkedPkg = trip?.packageId
        ? packages.find((item) => item.id === trip.packageId)
        : pkg;
      return linkedPkg ? packageUnitCost(linkedPkg) * nextPax : 0;
    }
    if (!pkg) return 0;
    const multiplier = packagePriceMultiplier(pkg.pricingBasis, nextPax);
    return packageUnitCost(pkg) * multiplier;
  };

  const syncCostTotalWithVendor = (params: {
    nextAdults: number;
    nextChildren: number;
    nextAdultRate: number;
    nextChildRate: number;
    nextPax: number;
    pkg?: TravelPackage | undefined;
    mode?: "package" | "group";
    trip?: GroupTrip | undefined;
    leadInfo?: ReturnType<typeof resolveLeadVendor>;
  }) => {
    const info = params.leadInfo !== undefined ? params.leadInfo : activeLeadVendorInfo;
    const pkgCost = computeBasePackageCost(
      params.nextPax,
      params.pkg !== undefined ? params.pkg : activePackage,
      params.mode ?? quoteMode,
      params.trip !== undefined ? params.trip : activeGroupTrip,
    );
    if (info?.vendor) {
      const nextBreakdown = calculateVendorPricingBreakdown({
        vendorId: info.vendor.id,
        vendorName: info.vendor.name,
        vendorCompany: info.vendor.company,
        country: activeLead?.vendorSelection?.country || info.vendor.country || destination.trim(),
        currency: info.currency,
        exchangeRate: info.exchangeRate,
        adults: params.nextAdults,
        children: params.nextChildren,
        adultRate: params.nextAdultRate,
        childRate: params.nextChildRate,
        commissionType: info.commissionType,
        commissionValue: info.commissionValue,
      });
      const nextCost = pkgCost + nextBreakdown.totalVendorCostInr;
      setCostTotal(String(nextCost));
      setCommissionInrInput(String(nextBreakdown.commissionInr));
      if (!sellPriceManual && !(params.mode === "group" || quoteMode === "group") && !(params.pkg !== undefined ? params.pkg : activePackage)) {
        setSellingPrice(String(nextCost + nextBreakdown.commissionInr));
      }
    } else {
      setCostTotal(String(pkgCost));
      setCommissionInrInput("0");
    }
  };

  const applyLeadVendorContext = (nextLead: Lead | undefined) => {
    const info = resolveLeadVendor(nextLead, vendors);
    const nextAdults =
      nextLead?.adults !== undefined
        ? Math.max(0, nextLead.adults)
        : nextLead
          ? Math.max(1, nextLead.travellers || 1)
          : numericAdults;
    const nextChildren = nextLead?.children !== undefined ? Math.max(0, nextLead.children) : 0;
    const nextPax = Math.max(1, nextLead?.travellers || nextAdults + nextChildren || paxCount);

    setAdults(String(nextAdults));
    setChildren(String(nextChildren));
    setTravellers(String(nextPax));

    if (info?.vendor) {
      setVendorId(info.vendor.id);
      setVendorAdultRate(String(info.adultRate));
      setVendorChildRate(String(info.childRate));
      if (nextLead?.vendorSelection?.country && !destination.trim()) {
        setDestination(nextLead.vendorSelection.country);
      }
      syncCostTotalWithVendor({
        nextAdults,
        nextChildren,
        nextAdultRate: info.adultRate,
        nextChildRate: info.childRate,
        nextPax,
        leadInfo: info,
      });
    } else {
      setVendorId("");
      setVendorAdultRate("");
      setVendorChildRate("");
      syncCostTotalWithVendor({
        nextAdults,
        nextChildren,
        nextAdultRate: 0,
        nextChildRate: 0,
        nextPax,
        leadInfo: null,
      });
    }
  };

  const selectPackage = (pkg: TravelPackage) => {
    const multiplier = packagePriceMultiplier(pkg.pricingBasis, paxCount);
    const unitCost = packageUnitCost(pkg);
    const vendorInr = activeVendorBreakdown?.totalVendorCostInr ?? 0;
    setQuoteMode("package");
    setGroupTripId("");
    setPricePerPerson("");
    setTokenAmount("");
    setPackageId(pkg.id);
    setDestination(pkg.country);
    setTripTitle(pkg.title);
    setSellingPrice(String(pkg.price * multiplier));
    setCostTotal(String(unitCost * multiplier + vendorInr));
  };

  const selectGroupTrip = (trip: GroupTrip) => {
    const linkedPkg = trip.packageId
      ? packages.find((item) => item.id === trip.packageId)
      : undefined;
    const perSeat = Math.round(trip.pricePerPerson);
    const tokenPerSeat = trip.tokenAmount && trip.tokenAmount > 0 ? trip.tokenAmount : 0;
    const vendorInr = activeVendorBreakdown?.totalVendorCostInr ?? 0;
    setQuoteMode("group");
    setGroupTripId(trip.id);
    setPackageId(linkedPkg?.id ?? "");
    setDestination(trip.destination);
    setTripTitle(trip.title);
    const isoDeparture = toIsoDateInput(trip.departureDate);
    if (isoDeparture) setTravelDate(isoDeparture);
    setPricePerPerson(String(perSeat));
    setSellingPrice(String(Math.round(perSeat * paxCount)));
    setTokenAmount(tokenPerSeat > 0 ? String(Math.round(tokenPerSeat * paxCount)) : "");
    setCostTotal(String((linkedPkg ? packageUnitCost(linkedPkg) * paxCount : 0) + vendorInr));
  };

  const switchQuoteMode = (nextMode: "package" | "group") => {
    setQuoteMode(nextMode);
    if (nextMode === "package") {
      setGroupTripId("");
      setPricePerPerson("");
      setTokenAmount("");
    } else if (nextMode === "group" && !groupTripId && orderedGroupTrips.length > 0) {
      selectGroupTrip(orderedGroupTrips[0]!);
    }
  };

  const syncSellingForPax = (nextPax: number) => {
    if (quoteMode === "group") {
      const rate =
        Number(pricePerPerson) ||
        (activeGroupTrip ? Math.round(activeGroupTrip.pricePerPerson) : 0);
      if (rate > 0) {
        setSellingPrice(String(Math.round(rate * nextPax)));
      }
      if (activeGroupTrip?.tokenAmount && activeGroupTrip.tokenAmount > 0) {
        setTokenAmount(String(Math.round(activeGroupTrip.tokenAmount * nextPax)));
      }
      return;
    }
    if (activePackage) {
      const multiplier = packagePriceMultiplier(activePackage.pricingBasis, nextPax);
      setSellingPrice(String(activePackage.price * multiplier));
    }
  };

  const handleTravellersChange = (nextRaw: string) => {
    setTravellers(nextRaw);
    const nextPax = Math.max(1, Number(nextRaw) || 1);
    const nextAdults = Math.max(0, nextPax - numericChildren);
    setAdults(String(nextAdults));
    syncSellingForPax(nextPax);
    syncCostTotalWithVendor({
      nextAdults,
      nextChildren: numericChildren,
      nextAdultRate: Math.max(0, Number(vendorAdultRate) || 0),
      nextChildRate: Math.max(0, Number(vendorChildRate) || 0),
      nextPax,
    });
  };

  const handleAdultsOrChildrenChange = (nextAdultsRaw: string, nextChildrenRaw: string) => {
    setAdults(nextAdultsRaw);
    setChildren(nextChildrenRaw);
    const nextAdults = Math.max(0, Number(nextAdultsRaw) || 0);
    const nextChildren = Math.max(0, Number(nextChildrenRaw) || 0);
    const nextPax = Math.max(1, nextAdults + nextChildren);
    setTravellers(String(nextPax));
    syncSellingForPax(nextPax);
    syncCostTotalWithVendor({
      nextAdults,
      nextChildren,
      nextAdultRate: Math.max(0, Number(vendorAdultRate) || 0),
      nextChildRate: Math.max(0, Number(vendorChildRate) || 0),
      nextPax,
    });
  };

  const handleVendorRatesChange = (nextAdultRateRaw: string, nextChildRateRaw: string) => {
    setVendorAdultRate(nextAdultRateRaw);
    setVendorChildRate(nextChildRateRaw);
    syncCostTotalWithVendor({
      nextAdults: numericAdults,
      nextChildren: numericChildren,
      nextAdultRate: Math.max(0, Number(nextAdultRateRaw) || 0),
      nextChildRate: Math.max(0, Number(nextChildRateRaw) || 0),
      nextPax: paxCount,
    });
  };

  const handlePricePerPersonChange = (nextRaw: string) => {
    setPricePerPerson(nextRaw);
    const nextRate = Math.max(0, Number(nextRaw) || 0);
    setSellingPrice(String(Math.round(nextRate * paxCount)));
  };

  const findOpenLeadsForClient = (params: {
    id?: string;
    name?: string;
    phone?: string;
    email?: string;
  }) => {
    const cleanName = (params.name ?? "").trim().toLowerCase();
    const cleanEmail = (params.email ?? "").trim().toLowerCase();
    const phoneDigits = normalizePhoneDigits(params.phone);
    return leads.filter((lead) => {
      if (lead.status === "Won" || lead.status === "Lost") return false;
      if (params.id && lead.customerId === params.id) return true;
      const leadPhone = normalizePhoneDigits(lead.phone);
      if (phoneDigits.length >= 7 && leadPhone === phoneDigits) return true;
      if (cleanEmail && lead.email.trim().toLowerCase() === cleanEmail) return true;
      if (cleanName && lead.name.trim().toLowerCase() === cleanName) return true;
      return false;
    });
  };

  const clientOpenLeads = findOpenLeadsForClient({
    ...(customerId ? { id: customerId } : {}),
    name: customerName,
    phone,
    email,
  });

  const selectCustomer = (customer: Customer) => {
    setCustomerId(customer.id);
    setCustomerName(customer.name);
    setEmail(customer.email);
    setPhone(customer.phone);
    if (customer.email.trim() || customer.phone.trim()) {
      setShowContactFields(true);
    }
    const matchingOpenLeads = findOpenLeadsForClient({
      id: customer.id,
      name: customer.name,
      phone: customer.phone,
      email: customer.email,
    });
    if (matchingOpenLeads.length > 0) {
      const pickedLead = matchingOpenLeads[0]!;
      setLeadId(pickedLead.id);
      applyLeadVendorContext(pickedLead);
    } else {
      setLeadId("");
      applyLeadVendorContext(undefined);
    }
  };

  const submitQuote = (status: QuoteStatus) => {
    const cleanName = customerName.trim();
    const cleanDestination = destination.trim();
    if (!cleanName || !cleanDestination) {
      onNotify("Client name and destination are required");
      return;
    }
    if (quoteMode === "group" && !groupTripId) {
      onNotify("Select a group batch to quote");
      return;
    }
    onSaveQuote({
      quoteKind: quoteMode === "group" ? "group" : packageId ? "package" : "custom",
      ...(packageId ? { packageId } : {}),
      ...(selectedVendor ? { vendorId: selectedVendor.id } : {}),
      ...(activeVendorBreakdown
        ? {
            adults: numericAdults,
            children: numericChildren,
            serviceCharge: numericCommissionInr,
            vendorPricing: activeVendorBreakdown,
          }
        : {
            adults: numericAdults,
            children: numericChildren,
            ...(numericCommissionInr > 0 ? { serviceCharge: numericCommissionInr } : {}),
          }),
      ...(quoteMode === "group" && groupTripId
        ? {
            groupTripId,
            roomPreference,
            ...(numericPerPerson > 0 ? { pricePerPerson: numericPerPerson } : {}),
            ...(numericToken > 0 ? { tokenAmount: numericToken } : {}),
          }
        : {}),
      ...(leadId ? { leadId } : {}),
      ...(customerId ? { customerId } : {}),
      customerName: cleanName,
      email: email.trim(),
      phone: phone.trim(),
      destination: cleanDestination,
      tripTitle: tripTitle.trim() || `Trip to ${cleanDestination}`,
      travelDate,
      travellers: paxCount,
      sellingPrice: numericSell,
      costTotal: numericCost,
      notes: notes.trim(),
      status,
    });
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    submitQuote("Sent");
  };

  const buildTripBuilderPrefill = (): TripBuilderPrefill => ({
    ...(leadId ? { leadId } : {}),
    ...(customerId ? { customerId } : {}),
    ...(packageId ? { packageId } : {}),
    ...(selectedVendor ? { vendorId: selectedVendor.id } : {}),
    adults: numericAdults,
    children: numericChildren,
    ...(customerName.trim() ? { customerName: customerName.trim() } : {}),
    ...(email.trim() ? { email: email.trim() } : {}),
    ...(phone.trim() ? { phone: phone.trim() } : {}),
    ...(destination.trim() ? { destination: destination.trim() } : {}),
    ...(tripTitle.trim() ? { tripTitle: tripTitle.trim() } : {}),
    ...(travelDate ? { travelDate } : {}),
    travellers: paxCount,
    ...(sellingPrice ? { sellingPrice: numericSell } : {}),
  });

  return (
    <form className="modal-form-grid lead-adv-form quote-adv-form" onSubmit={handleSubmit}>
      <div className="lead-form-summary" aria-label="Quote proposal preview">
        <div className="lead-form-summary-main">
          <span className="lead-summary-kicker">
            {initialLead
              ? `Quotation for ${initialLead.id} · ${initialLead.name}`
              : activeGroupTrip
                ? `Batch Quote · ${activeGroupTrip.id}`
                : activePackage
                  ? `Package Quote · ${activePackage.id}`
                  : "New Proposal Brief"}
          </span>
          <strong className="lead-summary-title">
            {tripTitle.trim() ||
              (destination.trim() ? `Trip to ${destination.trim()}` : "Select package or route")}
          </strong>
          <span className="lead-summary-meta">
            {customerName.trim() || "Client TBD"} · {destination.trim() || "Destination TBD"} ·{" "}
            {paxCount}{" "}
            {quoteMode === "group"
              ? `seat${paxCount === 1 ? "" : "s"} · ${roomPreference}`
              : `traveller${paxCount === 1 ? "" : "s"}`}
            {selectedVendor ? ` · Vendor: ${selectedVendor.company}` : ""}
            {travelDate ? ` · ${travelDate}` : ""}
          </span>
        </div>
        <div className="lead-form-summary-badges">
          {numericSell > 0 && (
            <span className="quotes-margin-pct">
              {marginPct}% margin ({formatCurrency(estimatedMargin)})
            </span>
          )}
          <div className="lead-summary-budget">
            <span>Selling Price</span>
            <strong>{numericSell > 0 ? formatCurrency(numericSell) : "₹0"}</strong>
          </div>
        </div>
      </div>

      {initialLead && (
        <div className="pipeline-context quote-lead-notice" role="status">
          <span>
            Quotation for{" "}
            <strong>
              {initialLead.id} · {initialLead.name}
            </strong>
          </span>
          <span>
            {moveLeadOnSend
              ? "Lead moves to Proposal sent after quote creation"
              : `Linked to ${initialLead.id} · Lead stays ${initialLead.status}`}
          </span>
        </div>
      )}

      <div className="wizard-steps quote-mode-switch" role="group" aria-label="Quote creation mode">
        <button
          type="button"
          className="wizard-step"
          data-active={quoteMode === "package"}
          onClick={() => switchQuoteMode("package")}
        >
          <span className="wizard-step-num">
            <Globe2 size={13} />
          </span>
          <span>From Package</span>
        </button>
        <button
          type="button"
          className="wizard-step"
          data-active={quoteMode === "group"}
          onClick={() => switchQuoteMode("group")}
        >
          <span className="wizard-step-num">
            <Users size={13} />
          </span>
          <span>Group Batch</span>
        </button>
        <button
          type="button"
          className="wizard-step"
          data-active="false"
          onClick={() => onOpenTripBuilder(initialLead ? buildTripBuilderPrefill() : undefined)}
        >
          <span className="wizard-step-num">
            <Sparkles size={13} />
          </span>
          <span>Custom Trip Builder</span>
        </button>
      </div>

      <div className="lead-form-layout">
        <div className="lead-form-col">
          {quoteMode === "group" ? (
            <section className="lead-form-section">
              <div className="lead-section-head">
                <div className="lead-section-title">
                  <span className="lead-step-badge" aria-hidden="true">
                    1
                  </span>
                  <div>
                    <span className="lead-section-eyebrow">
                      <Users size={13} /> Group Batch
                    </span>
                    <p className="lead-section-sub">Pick an open departure batch to quote seats</p>
                  </div>
                </div>
                {activeGroupTrip && activeGroupStats && (
                  <span className="lead-pax-pill">
                    {activeGroupStats.availableSeats}/{activeGroupStats.totalSeats} seats left
                  </span>
                )}
              </div>

              {orderedGroupTrips.length > 0 ? (
                <div className="wizard-package-grid quote-package-grid">
                  {orderedGroupTrips.map((trip) => {
                    const stats = computeGroupTripStats(trip);
                    const cover = packageImageFromKey(trip.imageKey, trip.destination);
                    return (
                      <button
                        key={trip.id}
                        type="button"
                        className="wizard-package"
                        data-active={groupTripId === trip.id}
                        onClick={() => selectGroupTrip(trip)}
                      >
                        <img src={cover} alt="" />
                        <span>
                          <strong>{trip.title}</strong>
                          <span className="person-subline">
                            {trip.id} · {trip.destination} ·{" "}
                            {formatGroupDateShort(trip.departureDate)} · {stats.availableSeats}/
                            {stats.totalSeats} seats
                          </span>
                          <span className="wizard-package-price">
                            {formatCurrency(trip.pricePerPerson)} / seat
                            {trip.tokenAmount && trip.tokenAmount > 0
                              ? ` · Token ${formatCurrency(trip.tokenAmount)}`
                              : ""}
                          </span>
                        </span>
                        {groupTripId === trip.id && (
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
                  No group batches yet. Create a batch in Group Trips first.
                </div>
              )}
            </section>
          ) : (
            <section className="lead-form-section">
              <div className="lead-section-head">
                <div className="lead-section-title">
                  <span className="lead-step-badge" aria-hidden="true">
                    1
                  </span>
                  <div>
                    <span className="lead-section-eyebrow">
                      <Globe2 size={13} /> Existing Package
                    </span>
                    <p className="lead-section-sub">Pick a pre-priced tour or customize below</p>
                  </div>
                </div>
                {activePackage && (
                  <span className="lead-pax-pill">{activePackage.nights}N selected</span>
                )}
              </div>

              {orderedPackages.length > 0 ? (
                <div className="wizard-package-grid quote-package-grid">
                  {orderedPackages.map((pkg) => {
                    const basisLabel =
                      pkg.pricingBasis === "Per Group"
                        ? "group"
                        : pkg.pricingBasis === "Per Couple"
                          ? "couple"
                          : "person";
                    return (
                      <button
                        key={pkg.id}
                        type="button"
                        className="wizard-package"
                        data-active={packageId === pkg.id}
                        onClick={() => selectPackage(pkg)}
                      >
                        <img src={pkg.image} alt="" />
                        <span>
                          <strong>{pkg.title}</strong>
                          <span className="person-subline">
                            {pkg.country} · {pkg.nights}N · {pkg.status}
                          </span>
                          <span className="wizard-package-price">
                            {formatCurrency(pkg.price)} / {basisLabel}
                          </span>
                        </span>
                        {packageId === pkg.id && (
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
                  No packages in catalogue yet. Switch to Custom Trip Builder or enter details
                  below.
                </div>
              )}
            </section>
          )}

          <section className="lead-form-section">
            <div className="lead-section-head">
              <div className="lead-section-title">
                <span className="lead-step-badge" aria-hidden="true">
                  2
                </span>
                <div>
                  <span className="lead-section-eyebrow">
                    <User size={13} /> Client &amp; Trip Details
                  </span>
                  <p className="lead-section-sub">Select an existing client or add a new one</p>
                </div>
              </div>
              <button
                type="button"
                className="lead-drawer-toggle"
                aria-expanded={showContactFields}
                onClick={() => setShowContactFields((prev) => !prev)}
              >
                <span>{showContactFields ? "Hide contact" : "+ Email & Phone"}</span>
                {showContactFields ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
              </button>
            </div>

            <div className="lead-grid-2">
              <ClientSelectField
                label="Client Name"
                value={customerName}
                onChangeValue={(nextName) => {
                  setCustomerName(nextName);
                  if (!initialCustomer) setCustomerId("");
                  if (leadId && !initialLeadId) {
                    setLeadId("");
                    applyLeadVendorContext(undefined);
                  }
                }}
                onSelectCustomer={selectCustomer}
                customers={customers}
                onCreateCustomer={onCreateCustomer}
                onNotify={onNotify}
                placeholder="Search or select client..."
                required
              />
              <label className="field-label">
                Destination
                <input
                  className="field-control"
                  list="package-destination-options"
                  required
                  value={destination}
                  onChange={(event) => {
                    setDestination(event.target.value);
                    if (packageId) setPackageId("");
                  }}
                  placeholder="Select or enter destination"
                />
                <datalist id="package-destination-options">
                  {destinationSuggestions.map((option) => (
                    <option key={option} value={option} />
                  ))}
                </datalist>
              </label>
              <label className="field-label">
                Trip Title
                <input
                  className="field-control"
                  value={tripTitle}
                  onChange={(event) => setTripTitle(event.target.value)}
                  placeholder="e.g. Bali Heritage Escape"
                />
              </label>
              <div className="lead-grid-2">
                <label className="field-label">
                  Travel Date
                  <input
                    className="field-control"
                    type="date"
                    value={travelDate}
                    onChange={(event) => setTravelDate(event.target.value)}
                  />
                </label>
                <label className="field-label">
                  {quoteMode === "group" ? "Seats" : "Travellers"}
                  <input
                    className="field-control"
                    type="number"
                    min={1}
                    max={50}
                    required
                    value={travellers}
                    onChange={(event) => handleTravellersChange(event.target.value)}
                  />
                </label>
              </div>
              <label className="field-label">
                Vendor
                <select
                  aria-label="Vendor"
                  className="field-control"
                  value={selectedVendor?.id ?? ""}
                  onChange={(event) => setVendorId(event.target.value)}
                  disabled={allowedVendors.length === 0}
                >
                  {allowedVendors.length > 0 ? (
                    allowedVendors.map((vendor) => (
                      <option key={vendor.id} value={vendor.id}>
                        {vendor.company} · {vendor.name} ({vendor.currency})
                      </option>
                    ))
                  ) : (
                    <option value="">No vendor selected in Vendor &amp; Commission tab</option>
                  )}
                </select>
              </label>
              <div className="lead-grid-2">
                <label className="field-label">
                  Adults
                  <input
                    className="field-control"
                    type="number"
                    min={0}
                    max={50}
                    value={adults}
                    onChange={(event) => handleAdultsOrChildrenChange(event.target.value, children)}
                  />
                </label>
                <label className="field-label">
                  Children
                  <input
                    className="field-control"
                    type="number"
                    min={0}
                    max={50}
                    value={children}
                    onChange={(event) => handleAdultsOrChildrenChange(adults, event.target.value)}
                  />
                </label>
              </div>
              {quoteMode === "group" && (
                <label className="field-label">
                  Room Sharing
                  <select
                    className="field-control"
                    value={roomPreference}
                    onChange={(event) => setRoomPreference(event.target.value as RoomPreference)}
                  >
                    {ROOM_PREFERENCES.map((pref) => (
                      <option key={pref} value={pref}>
                        {pref}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>

            {clientOpenLeads.length > 0 && (
              <div className="lead-subpanel">
                <label className="field-label">
                  Trip Batch / Enquiry
                  <select
                    className="field-control"
                    value={leadId}
                    onChange={(event) => {
                      const nextId = event.target.value;
                      setLeadId(nextId);
                      const pickedLead = leads.find((item) => item.id === nextId);
                      applyLeadVendorContext(pickedLead);
                    }}
                  >
                    {clientOpenLeads.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.id} · {item.destination}
                        {item.travelDate ? ` (${item.travelDate})` : ""} · {item.status}
                      </option>
                    ))}
                    <option value="">+ Start new trip enquiry (new batch)</option>
                  </select>
                </label>
              </div>
            )}

            {showContactFields && (
              <div className="lead-subpanel lead-grid-2">
                <label className="field-label">
                  Client Email
                  <input
                    className="field-control"
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="client@email.com"
                  />
                </label>
                <label className="field-label">
                  Client Phone
                  <input
                    className="field-control"
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    placeholder="+91 ..."
                  />
                </label>
              </div>
            )}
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
                    <WalletCards size={13} /> Pricing &amp; Margin
                  </span>
                  <p className="lead-section-sub">Commercial breakdown &amp; notes</p>
                </div>
              </div>
            </div>

            {activeVendorBreakdown && selectedVendor && (
              <div className="quote-vendor-breakdown" aria-label="Vendor cost breakdown">
                <div className="quote-vendor-breakdown-head">
                  <span>
                    <Building2 size={13} /> {selectedVendor.company} ({activeVendorBreakdown.currency})
                  </span>
                  <span className="lead-pax-pill">
                    1 {activeVendorBreakdown.currency} = ₹{activeVendorBreakdown.exchangeRate}
                  </span>
                </div>

                <div className="lead-grid-2">
                  <label className="field-label">
                    Adult Rate ({activeVendorBreakdown.currency})
                    <input
                      className="field-control"
                      type="number"
                      min={0}
                      step="any"
                      value={vendorAdultRate}
                      onChange={(event) =>
                        handleVendorRatesChange(event.target.value, vendorChildRate)
                      }
                    />
                  </label>
                  <label className="field-label">
                    Child Rate ({activeVendorBreakdown.currency})
                    <input
                      className="field-control"
                      type="number"
                      min={0}
                      step="any"
                      value={vendorChildRate}
                      onChange={(event) =>
                        handleVendorRatesChange(vendorAdultRate, event.target.value)
                      }
                    />
                  </label>
                </div>

                <div className="quote-margin-card">
                  <div className="quote-margin-row">
                    <span>
                      Adult Cost ({activeVendorBreakdown.adults} ×{" "}
                      {formatVendorCurrency(
                        activeVendorBreakdown.adultRate,
                        activeVendorBreakdown.currency,
                      )}
                      )
                    </span>
                    <strong>
                      {formatVendorCurrency(
                        activeVendorBreakdown.adultCostLocal,
                        activeVendorBreakdown.currency,
                      )}
                    </strong>
                  </div>
                  <div className="quote-margin-row">
                    <span>
                      Child Cost ({activeVendorBreakdown.children} ×{" "}
                      {formatVendorCurrency(
                        activeVendorBreakdown.childRate,
                        activeVendorBreakdown.currency,
                      )}
                      )
                    </span>
                    <strong>
                      {formatVendorCurrency(
                        activeVendorBreakdown.childCostLocal,
                        activeVendorBreakdown.currency,
                      )}
                    </strong>
                  </div>
                  <div className="quote-margin-row">
                    <span>Total Vendor Cost</span>
                    <strong>
                      {formatVendorCurrency(
                        activeVendorBreakdown.totalVendorCostLocal,
                        activeVendorBreakdown.currency,
                      )}
                      {activeVendorBreakdown.currency !== "INR" && (
                        <small className="vendor-inr-sub">
                          {" "}
                          · {formatCurrency(activeVendorBreakdown.totalVendorCostInr, "INR")}
                        </small>
                      )}
                    </strong>
                  </div>
                  <div className="quote-margin-row">
                    <span>
                      Company Commission (
                      {activeVendorBreakdown.commissionType === "percentage"
                        ? `${activeVendorBreakdown.commissionValue}%`
                        : `Flat ${formatVendorCurrency(
                            activeVendorBreakdown.commissionValue,
                            activeVendorBreakdown.currency,
                          )}`}
                      )
                    </span>
                    <strong>
                      {formatVendorCurrency(
                        activeVendorBreakdown.commissionLocal,
                        activeVendorBreakdown.currency,
                      )}
                      {activeVendorBreakdown.currency !== "INR" && (
                        <small className="vendor-inr-sub">
                          {" "}
                          · {formatCurrency(activeVendorBreakdown.commissionInr, "INR")}
                        </small>
                      )}
                    </strong>
                  </div>
                  <div className="quote-margin-row is-total">
                    <span>Total with Commission</span>
                    <strong>
                      {formatVendorCurrency(
                        activeVendorBreakdown.totalWithCommissionLocal ??
                          activeVendorBreakdown.totalVendorCostLocal +
                            activeVendorBreakdown.commissionLocal,
                        activeVendorBreakdown.currency,
                      )}
                    </strong>
                  </div>
                  <div className="quote-margin-row is-total">
                    <span>INR Equivalent</span>
                    <strong>
                      {formatCurrency(
                        activeVendorBreakdown.totalWithCommissionInr ??
                          activeVendorBreakdown.totalVendorCostInr +
                            activeVendorBreakdown.commissionInr,
                        "INR",
                      )}
                    </strong>
                  </div>
                </div>
              </div>
            )}

            {quoteMode === "group" && (
              <div className="lead-grid-2">
                <label className="field-label">
                  Rate / Seat (₹)
                  <input
                    className="field-control"
                    type="number"
                    min={0}
                    value={pricePerPerson}
                    onChange={(event) => handlePricePerPersonChange(event.target.value)}
                    placeholder="0"
                  />
                </label>
                <label className="field-label">
                  Token Deposit (₹)
                  <input
                    className="field-control"
                    type="number"
                    min={0}
                    value={tokenAmount}
                    onChange={(event) => setTokenAmount(event.target.value)}
                    placeholder="0"
                  />
                </label>
              </div>
            )}

            <div className="lead-grid-3">
              <label className="field-label">
                Selling Price (₹)
                <input
                  className="field-control"
                  type="number"
                  min={0}
                  required
                  value={sellingPrice}
                  onChange={(event) => {
                    setSellPriceManual(event.target.value.trim() !== "");
                    setSellingPrice(event.target.value);
                  }}
                  placeholder="0"
                />
              </label>
              <label className="field-label">
                Cost Total (₹)
                <input
                  className="field-control"
                  type="number"
                  min={0}
                  required
                  value={costTotal}
                  onChange={(event) => setCostTotal(event.target.value)}
                />
              </label>
              <label className="field-label">
                Commission (₹)
                <input
                  className="field-control"
                  type="number"
                  min={0}
                  value={commissionInrInput}
                  onChange={(event) => setCommissionInrInput(event.target.value)}
                />
              </label>
            </div>

            <div className="quote-margin-card" aria-label="Quote margin summary">
              {quoteMode === "group" && (
                <>
                  <div className="quote-margin-row">
                    <span>
                      Per Seat ({paxCount} {paxCount === 1 ? "seat" : "seats"})
                    </span>
                    <strong>{formatCurrency(numericPerPerson)}</strong>
                  </div>
                  {numericToken > 0 && (
                    <div className="quote-margin-row">
                      <span>Token to Lock Seat</span>
                      <strong>{formatCurrency(numericToken)}</strong>
                    </div>
                  )}
                </>
              )}
              <div className="quote-margin-row">
                <span>Selling</span>
                <strong>{formatCurrency(numericSell)}</strong>
              </div>
              <div className="quote-margin-row">
                <span>Cost</span>
                <strong>{formatCurrency(numericCost)}</strong>
              </div>
              <div className="quote-margin-row">
                <span>Company Commission</span>
                <strong>{formatCurrency(numericCommissionInr)}</strong>
              </div>
              <div className="quote-margin-row is-total">
                <span>Margin</span>
                <strong>
                  {formatCurrency(estimatedMargin)} ({marginPct}%)
                </strong>
              </div>
              <div className="quotes-cost-track" aria-hidden="true">
                <span style={{ width: `${costSharePct}%` }} />
              </div>
            </div>

            <label className="field-label">
              Notes
              <textarea
                className="field-control lead-notes-field"
                rows={3}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Optional inclusions or quote notes"
              />
            </label>
          </section>
        </div>
      </div>

      <div className="modal-footer lead-form-footer">
        <Button
          variant="outline"
          type="button"
          onClick={() => onOpenTripBuilder(buildTripBuilderPrefill())}
        >
          <Sparkles size={14} /> Customize in Trip Builder
        </Button>
        <div className="lead-footer-actions">
          <Button variant="outline" type="button" onClick={onCancel}>
            Cancel
          </Button>
          <Button variant="secondary" type="button" onClick={() => submitQuote("Draft")}>
            Save Draft
          </Button>
          <Button className="button-hero" type="submit">
            <Send size={14} /> Send Quote
          </Button>
        </div>
      </div>
    </form>
  );
}
