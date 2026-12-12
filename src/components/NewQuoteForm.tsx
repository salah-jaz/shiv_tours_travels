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
import { useMemo, useState, type FormEvent } from "react";

import { ChargesTaxesSection } from "@/components/ChargesTaxesSection";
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
  PackageCharges,
  Quote,
  QuoteKind,
  QuoteStatus,
  QuoteVendorPricing,
  RoomPreference,
  TravelPackage,
  Vendor,
} from "@/lib/travel-data";
import {
  calculateChargeSummary,
  calculatePackageQuoteAmounts,
  chargesToInputs,
  emptyChargeInputs,
  extractBaseAmountFromTotal,
  formatCurrency,
  packageUnitCost,
  parseChargeInputs,
  type ChargeInputs,
} from "@/lib/travel-finance";
import {
  calculateVendorPricingBreakdown,
  convertCurrencyToInr,
  formatVendorCurrency,
  getVendorAdultChildRates,
  getVendorRateOptions,
  matchesVendorCountry,
  resolveVendorSelectionContext,
  vendorToContext,
  type ResolvedVendorContext,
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
  charges?: Partial<PackageCharges>;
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

const DEFAULT_QUOTE_STATUSES: readonly QuoteStatus[] = [
  "Draft",
  "Sent",
  "Interested",
  "Accepted",
  "Declined",
];

type NewQuoteFormProps = {
  packages: TravelPackage[];
  groupTrips?: GroupTrip[] | undefined;
  vendors?: Vendor[] | undefined;
  customers: Customer[];
  leads: Lead[];
  destinationSuggestions: string[];
  defaultTravelDate: string;
  editingQuote?: Quote | undefined;
  quoteStatuses?: readonly QuoteStatus[] | undefined;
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
  hideTripBuilder?: boolean | undefined;
  onSaveQuote: (payload: NewPackageQuotePayload) => void;
  onCreateCustomer: (customer: Customer) => void;
  onOpenTripBuilder: (prefill?: TripBuilderPrefill) => void;
  onNotify: (message: string) => void;
  onCancel: () => void;
};

function buildVendorBreakdownFromContext(
  ctx: ResolvedVendorContext,
  adults: number,
  children: number,
  adultRate: number,
  childRate: number,
  fallbackDestination = "",
): QuoteVendorPricing {
  let effectiveConversionPct = ctx.conversionPercent;
  if (effectiveConversionPct <= 0 && (ctx.conversionAmount ?? 0) > 0) {
    const baselineLocal =
      (ctx.adults ?? 1) * ctx.adultRate + (ctx.children ?? 0) * ctx.childRate;
    const baselineInr = convertCurrencyToInr(baselineLocal, ctx.currency, ctx.exchangeRate);
    if (baselineInr > 0) {
      effectiveConversionPct =
        Math.round(((ctx.conversionAmount ?? 0) / baselineInr) * 10000) / 100;
    }
  }
  return calculateVendorPricingBreakdown({
    vendorId: ctx.vendor.id,
    vendorName: ctx.vendor.name,
    vendorCompany: ctx.vendor.company,
    ...(ctx.rateOptionId ? { rateOptionId: ctx.rateOptionId } : {}),
    ...(ctx.rateOptionName ? { rateOptionName: ctx.rateOptionName } : {}),
    country: ctx.country || ctx.vendor.country || fallbackDestination,
    currency: ctx.currency,
    exchangeRate: ctx.exchangeRate,
    adults,
    children,
    adultRate,
    childRate,
    commissionType: ctx.commissionType,
    commissionValue: ctx.commissionValue,
    ...(effectiveConversionPct > 0 ? { conversionPercent: effectiveConversionPct } : {}),
  });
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
  editingQuote,
  quoteStatuses = DEFAULT_QUOTE_STATUSES,
  initialPackageId,
  initialGroupTripId,
  initialQuoteMode,
  initialLeadId,
  initialCustomer,
  initialTravelDate,
  moveLeadOnSend = false,
  hideTripBuilder = false,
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

  const resolvedLeadId = editingQuote?.leadId || initialLeadId || "";
  const initialLead = resolvedLeadId ? leads.find((item) => item.id === resolvedLeadId) : undefined;
  const initialLeadVendorInfo = resolveVendorSelectionContext(initialLead?.vendorSelection, vendors);

  const resolvedInitialGroupTripId = editingQuote
    ? (editingQuote.groupTripId ?? "")
    : initialGroupTripId || initialLead?.groupTripId || "";
  const initialGroupTrip = resolvedInitialGroupTripId
    ? groupTrips.find((item) => item.id === resolvedInitialGroupTripId)
    : undefined;

  const resolvedInitialPackageId = editingQuote
    ? (editingQuote.packageId ?? "")
    : initialPackageId || initialGroupTrip?.packageId || initialLead?.packageId || "";
  const initialPackage = resolvedInitialPackageId
    ? packages.find((item) => item.id === resolvedInitialPackageId)
    : undefined;
  const initialPackageVendorInfo = resolveVendorSelectionContext(
    initialPackage?.vendorSelection,
    vendors,
  );
  const initialEditQuoteVendorInfo = editingQuote?.vendorPricing
    ? resolveVendorSelectionContext(
        {
          country: editingQuote.vendorPricing.country || editingQuote.destination,
          vendorId: editingQuote.vendorPricing.vendorId,
          vendorName: editingQuote.vendorPricing.vendorName,
          ...(editingQuote.vendorPricing.vendorCompany
            ? { vendorCompany: editingQuote.vendorPricing.vendorCompany }
            : {}),
          ...(editingQuote.vendorPricing.rateOptionId
            ? { rateOptionId: editingQuote.vendorPricing.rateOptionId }
            : {}),
          ...(editingQuote.vendorPricing.rateOptionName
            ? { rateOptionName: editingQuote.vendorPricing.rateOptionName }
            : {}),
          currency: editingQuote.vendorPricing.currency,
          exchangeRate: editingQuote.vendorPricing.exchangeRate,
          adultRate: editingQuote.vendorPricing.adultRate,
          childRate: editingQuote.vendorPricing.childRate,
          commissionType: editingQuote.vendorPricing.commissionType,
          commissionValue: editingQuote.vendorPricing.commissionValue,
          ...(editingQuote.vendorPricing.conversionPercent !== undefined
            ? { conversionPercent: editingQuote.vendorPricing.conversionPercent }
            : {}),
          ...(editingQuote.vendorPricing.conversionAmountInr !== undefined
            ? { conversionAmount: editingQuote.vendorPricing.conversionAmountInr }
            : {}),
          adults: editingQuote.vendorPricing.adults,
          children: editingQuote.vendorPricing.children,
        },
        vendors,
      )
    : editingQuote?.vendorId
      ? (() => {
          const matchedVendor = vendors.find((item) => item.id === editingQuote.vendorId);
          return matchedVendor
            ? vendorToContext(matchedVendor, { country: editingQuote.destination })
            : null;
        })()
      : null;
  const initialVendorInfo = editingQuote
    ? initialEditQuoteVendorInfo
    : (initialLeadVendorInfo ?? initialPackageVendorInfo);

  const initialAdultsCount = editingQuote
    ? editingQuote.adults !== undefined
      ? Math.max(0, editingQuote.adults)
      : Math.max(1, editingQuote.travellers || 1)
    : initialLead?.adults !== undefined
      ? Math.max(0, initialLead.adults)
      : initialLead
        ? Math.max(1, initialLead.travellers || 1)
        : 1;
  const initialChildrenCount = editingQuote
    ? Math.max(0, editingQuote.children ?? 0)
    : Math.max(0, initialLead?.children ?? 0);
  const initialPax = editingQuote
    ? Math.max(1, editingQuote.travellers || initialAdultsCount + initialChildrenCount || 1)
    : Math.max(1, initialLead?.travellers || initialAdultsCount + initialChildrenCount || 1);

  const initialVendorBreakdown = initialVendorInfo
    ? buildVendorBreakdownFromContext(
        initialVendorInfo,
        initialAdultsCount,
        initialChildrenCount,
        initialVendorInfo.adultRate,
        initialVendorInfo.childRate,
        editingQuote?.destination || initialPackage?.country || initialLead?.destination || "",
      )
    : null;

  const initialIsGroupMode = editingQuote
    ? Boolean(editingQuote.groupTripId || editingQuote.quoteKind === "group")
    : (initialQuoteMode ?? (initialGroupTrip ? "group" : "package")) === "group";
  const initialPackageAmounts =
    !editingQuote && !initialIsGroupMode && !initialGroupTrip && initialPackage
      ? calculatePackageQuoteAmounts({
          pkg: initialPackage,
          pax: initialPax,
          activeVendorBreakdown: initialVendorBreakdown,
          vendors,
        })
      : null;

  const initialBaseGroupCost =
    initialGroupTrip && initialPackage
      ? packageUnitCost(initialPackage) * initialPax
      : 0;

  const extractedEditingBaseSell = editingQuote
    ? extractBaseAmountFromTotal(editingQuote.sellingPrice, editingQuote.charges)
    : 0;

  const matchedEditCustomer = editingQuote
    ? (initialLead?.customerId
        ? customers.find((item) => item.id === initialLead.customerId)
        : undefined) ??
      customers.find((item) => {
        const cleanEditPhone = normalizePhoneDigits(editingQuote.phone);
        if (cleanEditPhone.length >= 7 && normalizePhoneDigits(item.phone) === cleanEditPhone) {
          return true;
        }
        if (
          editingQuote.email.trim() &&
          item.email.trim().toLowerCase() === editingQuote.email.trim().toLowerCase()
        ) {
          return true;
        }
        return (
          item.name.trim().toLowerCase() === editingQuote.customerName.trim().toLowerCase()
        );
      })
    : undefined;

  const [quoteMode, setQuoteMode] = useState<"package" | "group">(() =>
    editingQuote
      ? initialIsGroupMode
        ? "group"
        : "package"
      : (initialQuoteMode ?? (initialGroupTrip ? "group" : "package")),
  );
  const [groupTripId, setGroupTripId] = useState(
    editingQuote ? (editingQuote.groupTripId ?? "") : (initialGroupTrip?.id ?? ""),
  );
  const [roomPreference, setRoomPreference] = useState<RoomPreference>(
    editingQuote
      ? (editingQuote.roomPreference ?? "Twin Sharing")
      : (initialLead?.roomPreference ?? "Twin Sharing"),
  );
  const [pricePerPerson, setPricePerPerson] = useState(() =>
    editingQuote
      ? editingQuote.pricePerPerson
        ? String(editingQuote.pricePerPerson)
        : ""
      : initialGroupTrip
        ? String(Math.round(initialGroupTrip.pricePerPerson))
        : "",
  );
  const [tokenAmount, setTokenAmount] = useState(() =>
    editingQuote
      ? editingQuote.tokenAmount
        ? String(editingQuote.tokenAmount)
        : ""
      : initialGroupTrip?.tokenAmount && initialGroupTrip.tokenAmount > 0
        ? String(Math.round(initialGroupTrip.tokenAmount * initialPax))
        : "",
  );

  const [packageId, setPackageId] = useState(
    editingQuote ? (editingQuote.packageId ?? "") : (initialPackage?.id ?? ""),
  );
  const [leadId, setLeadId] = useState(resolvedLeadId);
  const [customerId, setCustomerId] = useState(
    editingQuote
      ? (matchedEditCustomer?.id ?? initialLead?.customerId ?? "")
      : (initialLead?.customerId ?? initialCustomer?.id ?? ""),
  );
  const [customerName, setCustomerName] = useState(
    editingQuote ? editingQuote.customerName : (initialLead?.name ?? initialCustomer?.name ?? ""),
  );
  const [email, setEmail] = useState(
    editingQuote ? editingQuote.email : (initialLead?.email ?? initialCustomer?.email ?? ""),
  );
  const [phone, setPhone] = useState(
    editingQuote ? editingQuote.phone : (initialLead?.phone ?? initialCustomer?.phone ?? ""),
  );
  const [destination, setDestination] = useState(
    editingQuote
      ? editingQuote.destination
      : (initialGroupTrip?.destination ??
        initialPackage?.country ??
        initialLead?.vendorSelection?.country ??
        initialLead?.destination ??
        ""),
  );
  const [tripTitle, setTripTitle] = useState(
    editingQuote
      ? editingQuote.tripTitle
      : (initialGroupTrip?.title ??
        initialPackage?.title ??
        (initialLead?.destination ? `Trip to ${initialLead.destination}` : "")),
  );
  const [travelDate, setTravelDate] = useState(
    editingQuote
      ? toIsoDateInput(editingQuote.travelDate) || defaultTravelDate
      : (initialGroupTrip ? toIsoDateInput(initialGroupTrip.departureDate) : "") ||
          initialTravelDate ||
          defaultTravelDate,
  );
  const [travellers, setTravellers] = useState(String(initialPax));
  const [adults, setAdults] = useState(String(initialAdultsCount));
  const [children, setChildren] = useState(String(initialChildrenCount));

  const [vendorId, setVendorId] = useState(initialVendorInfo?.vendor.id ?? "");
  const [vendorRateOptionId, setVendorRateOptionId] = useState(
    editingQuote?.vendorPricing?.rateOptionId ?? initialVendorInfo?.rateOptionId ?? "",
  );
  const [vendorAdultRate, setVendorAdultRate] = useState(
    initialVendorInfo ? String(initialVendorInfo.adultRate) : "",
  );
  const [vendorChildRate, setVendorChildRate] = useState(
    initialVendorInfo ? String(initialVendorInfo.childRate) : "",
  );

  const [sellingPrice, setSellingPrice] = useState(() => {
    if (editingQuote) {
      return String(extractedEditingBaseSell);
    }
    return initialGroupTrip
      ? String(Math.round(initialGroupTrip.pricePerPerson * initialPax))
      : initialPackageAmounts
        ? String(initialPackageAmounts.sellingPrice)
        : initialVendorBreakdown
          ? String(
              initialVendorBreakdown.totalWithCommissionInr ??
                initialVendorBreakdown.totalVendorCostInr + initialVendorBreakdown.commissionInr,
            )
          : initialLead && initialLead.budget > 0
            ? String(initialLead.budget)
            : "";
  });
  const [sellPriceManual, setSellPriceManual] = useState(() => {
    if (!editingQuote) return false;
    if (initialIsGroupMode) return false;
    if (initialVendorBreakdown) {
      const vendorSell =
        (initialVendorBreakdown.totalWithCommissionInr ??
          initialVendorBreakdown.totalVendorCostInr + initialVendorBreakdown.commissionInr) +
        (initialVendorBreakdown.conversionAmountInr ?? 0);
      return extractedEditingBaseSell !== vendorSell;
    }
    return true;
  });
  const [costTotal, setCostTotal] = useState(() => {
    if (editingQuote) {
      return String(editingQuote.costTotal);
    }
    return initialPackageAmounts
      ? String(initialPackageAmounts.costTotal)
      : String(
          initialBaseGroupCost +
            (initialVendorBreakdown?.totalVendorCostInr ?? 0) +
            (initialVendorBreakdown?.conversionAmountInr ?? 0),
        );
  });
  const [commissionInrInput, setCommissionInrInput] = useState(() => {
    if (editingQuote) {
      return String(editingQuote.serviceCharge ?? editingQuote.vendorPricing?.commissionInr ?? 0);
    }
    return initialVendorBreakdown ? String(initialVendorBreakdown.commissionInr) : "0";
  });
  const [charges, setCharges] = useState<ChargeInputs>(() =>
    editingQuote ? chargesToInputs(editingQuote.charges) : emptyChargeInputs(),
  );
  const [quoteStatus, setQuoteStatus] = useState<QuoteStatus>(editingQuote?.status ?? "Sent");
  const [notes, setNotes] = useState(
    editingQuote ? editingQuote.notes : (initialLead?.notes ?? ""),
  );
  const [showContactFields, setShowContactFields] = useState(() =>
    Boolean(
      editingQuote ||
      (initialLead && (initialLead.email?.trim() || initialLead.phone?.trim())) ||
      (initialCustomer && (initialCustomer.email?.trim() || initialCustomer.phone?.trim())),
    ),
  );

  const activeLead = leadId ? leads.find((item) => item.id === leadId) : initialLead;
  const activePackage = packageId ? packages.find((item) => item.id === packageId) : undefined;
  const activeGroupTrip = groupTripId
    ? groupTrips.find((item) => item.id === groupTripId)
    : undefined;
  const activeGroupStats = activeGroupTrip ? computeGroupTripStats(activeGroupTrip) : null;

  const activeLeadVendorInfo = resolveVendorSelectionContext(activeLead?.vendorSelection, vendors);
  const activePackageVendorInfo = resolveVendorSelectionContext(
    activePackage?.vendorSelection,
    vendors,
  );
  const isLeadVendorLocked = !activePackage && Boolean(activeLeadVendorInfo?.vendor);

  const allowedVendors = useMemo(() => {
    if (isLeadVendorLocked && activeLeadVendorInfo?.vendor) {
      return [activeLeadVendorInfo.vendor];
    }
    const map = new Map<string, Vendor>();
    if (activePackageVendorInfo?.vendor) {
      map.set(activePackageVendorInfo.vendor.id, activePackageVendorInfo.vendor);
    }
    if (activeLeadVendorInfo?.vendor) {
      map.set(activeLeadVendorInfo.vendor.id, activeLeadVendorInfo.vendor);
    }
    for (const item of vendors) {
      if (!map.has(item.id)) {
        map.set(item.id, item);
      }
    }
    const all = Array.from(map.values());
    const destNeedle = (destination || activePackage?.country || "").trim();
    if (!destNeedle) return all;
    return [
      ...all.filter((item) => matchesVendorCountry(item, destNeedle)),
      ...all.filter((item) => !matchesVendorCountry(item, destNeedle)),
    ];
  }, [
    isLeadVendorLocked,
    activeLeadVendorInfo?.vendor,
    activePackageVendorInfo?.vendor,
    activePackage?.country,
    destination,
    vendors,
  ]);

  const selectedVendor = isLeadVendorLocked
    ? (allowedVendors.find((item) => item.id === vendorId) ?? allowedVendors[0])
    : vendorId
      ? allowedVendors.find((item) => item.id === vendorId)
      : undefined;

  const selectedVendorOptions = useMemo(
    () => (selectedVendor ? getVendorRateOptions(selectedVendor) : []),
    [selectedVendor],
  );

  const activeVendorOption = useMemo(() => {
    if (selectedVendorOptions.length === 0) return undefined;
    const fallbackName =
      editingQuote?.vendorPricing?.rateOptionName ?? initialVendorInfo?.rateOptionName;
    return (
      (vendorRateOptionId
        ? selectedVendorOptions.find((item) => item.id === vendorRateOptionId)
        : undefined) ??
      (fallbackName
        ? selectedVendorOptions.find(
            (item) =>
              item.packageName.trim().toLowerCase() === fallbackName.trim().toLowerCase(),
          )
        : undefined) ??
      selectedVendorOptions[0]
    );
  }, [
    editingQuote?.vendorPricing?.rateOptionName,
    initialVendorInfo?.rateOptionName,
    selectedVendorOptions,
    vendorRateOptionId,
  ]);

  const resolveVendorContextForSelection = (
    targetVendorId: string,
    pkg: TravelPackage | undefined = activePackage,
    lead: Lead | undefined = activeLead,
    targetRateOptionId?: string,
  ): ResolvedVendorContext | null => {
    if (!targetVendorId) return null;
    const leadInfo = resolveVendorSelectionContext(lead?.vendorSelection, vendors);
    const pkgInfo = resolveVendorSelectionContext(pkg?.vendorSelection, vendors);

    const matchingBase =
      (initialEditQuoteVendorInfo?.vendor.id === targetVendorId
        ? initialEditQuoteVendorInfo
        : undefined) ??
      (leadInfo?.vendor.id === targetVendorId ? leadInfo : undefined) ??
      (pkgInfo?.vendor.id === targetVendorId ? pkgInfo : undefined);

    if (targetRateOptionId) {
      const catalogVendor =
        vendors.find((item) => item.id === targetVendorId) ??
        allowedVendors.find((item) => item.id === targetVendorId);
      if (catalogVendor) {
        const opts = getVendorRateOptions(catalogVendor);
        const pickedOpt = opts.find((item) => item.id === targetRateOptionId);
        if (pickedOpt) {
          if (matchingBase && matchingBase.rateOptionId === pickedOpt.id) {
            return matchingBase;
          }
          const optChildRate = pickedOpt.sameChildRate ? pickedOpt.adultRate : pickedOpt.childRate;
          return {
            vendor: catalogVendor,
            rateOptionId: pickedOpt.id,
            rateOptionName: pickedOpt.packageName,
            adultRate: pickedOpt.adultRate,
            childRate: optChildRate,
            sameChildRate: Boolean(pickedOpt.sameChildRate),
            currency: catalogVendor.currency,
            commissionType: matchingBase?.commissionType ?? "percentage",
            commissionValue: matchingBase?.commissionValue ?? 0,
            exchangeRate:
              matchingBase?.exchangeRate ?? vendorToContext(catalogVendor).exchangeRate,
            conversionPercent:
              matchingBase?.conversionPercent ?? pkgInfo?.conversionPercent ?? 0,
            country:
              matchingBase?.country || destination.trim() || pkg?.country || catalogVendor.country,
          };
        }
      }
    }

    if (matchingBase) {
      return matchingBase;
    }
    const catalogVendor =
      vendors.find((item) => item.id === targetVendorId) ??
      allowedVendors.find((item) => item.id === targetVendorId);
    if (!catalogVendor) return null;
    return vendorToContext(catalogVendor, {
      country: destination.trim() || pkg?.country || catalogVendor.country,
      ...(pkgInfo ? { conversionPercent: pkgInfo.conversionPercent } : {}),
    });
  };

  const paxCount = Math.max(1, Number(travellers) || 1);
  const numericAdults = Math.max(0, Number(adults) || 0);
  const numericChildren = Math.max(0, Number(children) || 0);

  const activeVendorContext = selectedVendor
    ? resolveVendorContextForSelection(
        selectedVendor.id,
        activePackage,
        activeLead,
        activeVendorOption?.id,
      )
    : null;

  const activeVendorBreakdown: QuoteVendorPricing | null = activeVendorContext
    ? buildVendorBreakdownFromContext(
        activeVendorContext,
        numericAdults,
        numericChildren,
        Math.max(0, Number(vendorAdultRate) || 0),
        Math.max(0, Number(vendorChildRate) || 0),
        destination.trim(),
      )
    : null;

  const numericSell = Math.max(0, Number(sellingPrice) || 0);
  const numericCost = Math.max(0, Number(costTotal) || 0);
  const numericCommissionInr = Math.max(0, Number(commissionInrInput) || 0);
  const parsedCharges = parseChargeInputs(charges);
  const chargeSummary = calculateChargeSummary(numericSell, parsedCharges);
  const finalSellingPrice = chargeSummary.finalAmount;
  const numericPerPerson = Math.max(0, Number(pricePerPerson) || 0);
  const numericToken = Math.max(0, Number(tokenAmount) || 0);
  const estimatedMargin = finalSellingPrice - chargeSummary.totalTaxesAndFees - numericCost;
  const marginPct =
    finalSellingPrice > 0 ? Math.round((estimatedMargin / finalSellingPrice) * 100) : 0;
  const costSharePct =
    finalSellingPrice > 0
      ? Math.max(0, Math.min(100, Math.round((numericCost / finalSellingPrice) * 100)))
      : 0;

  const syncPricingWithState = (params: {
    nextAdults: number;
    nextChildren: number;
    nextPax: number;
    nextAdultRate?: number;
    nextChildRate?: number;
    nextVendorId?: string;
    nextVendorCtx?: ResolvedVendorContext | null;
    pkg?: TravelPackage | undefined;
    mode?: "package" | "group";
    trip?: GroupTrip | undefined;
    forceSyncSellPrice?: boolean;
  }) => {
    const targetMode = params.mode ?? quoteMode;
    const targetPkg = params.pkg !== undefined ? params.pkg : activePackage;
    const targetTrip = params.trip !== undefined ? params.trip : activeGroupTrip;
    const targetVendorId = params.nextVendorId !== undefined ? params.nextVendorId : (selectedVendor?.id ?? vendorId);
    const targetVendorCtx =
      params.nextVendorCtx !== undefined
        ? params.nextVendorCtx
        : targetVendorId
          ? resolveVendorContextForSelection(
              targetVendorId,
              targetPkg,
              activeLead,
              activeVendorOption?.id,
            )
          : null;
    const targetAdultRate =
      params.nextAdultRate !== undefined
        ? params.nextAdultRate
        : Math.max(0, Number(vendorAdultRate) || 0);
    const targetChildRate =
      params.nextChildRate !== undefined
        ? params.nextChildRate
        : Math.max(0, Number(vendorChildRate) || 0);

    const nextBreakdown =
      targetVendorId && targetVendorCtx
        ? buildVendorBreakdownFromContext(
            targetVendorCtx,
            params.nextAdults,
            params.nextChildren,
            targetAdultRate,
            targetChildRate,
            targetPkg?.country || destination.trim(),
          )
        : null;

    if (targetMode === "group") {
      const linkedPkg = targetTrip?.packageId
        ? packages.find((item) => item.id === targetTrip.packageId)
        : targetPkg;
      const pkgCost = linkedPkg
        ? calculatePackageQuoteAmounts({
            pkg: linkedPkg,
            pax: params.nextPax,
            activeVendorBreakdown: nextBreakdown,
            vendors,
          }).costTotal
        : (nextBreakdown?.totalVendorCostInr ?? 0) + (nextBreakdown?.conversionAmountInr ?? 0);
      setCostTotal(String(pkgCost));
      setCommissionInrInput(String(nextBreakdown?.commissionInr ?? 0));
      const rate =
        Number(pricePerPerson) ||
        (targetTrip ? Math.round(targetTrip.pricePerPerson) : 0);
      if (rate > 0) {
        setSellingPrice(String(Math.round(rate * params.nextPax)));
      }
      if (targetTrip?.tokenAmount && targetTrip.tokenAmount > 0) {
        setTokenAmount(String(Math.round(targetTrip.tokenAmount * params.nextPax)));
      }
      return;
    }

    if (targetPkg) {
      const amounts = calculatePackageQuoteAmounts({
        pkg: targetPkg,
        pax: params.nextPax,
        activeVendorBreakdown: nextBreakdown,
        vendors,
      });
      setCostTotal(String(amounts.costTotal));
      setCommissionInrInput(String(nextBreakdown?.commissionInr ?? 0));
      if (params.forceSyncSellPrice || !sellPriceManual) {
        setSellingPrice(String(amounts.sellingPrice));
      }
      return;
    }

    if (nextBreakdown) {
      const nextCost =
        nextBreakdown.totalVendorCostInr + (nextBreakdown.conversionAmountInr ?? 0);
      setCostTotal(String(nextCost));
      setCommissionInrInput(String(nextBreakdown.commissionInr));
      if (params.forceSyncSellPrice || !sellPriceManual) {
        setSellingPrice(String(nextCost + nextBreakdown.commissionInr));
      }
    } else {
      setCostTotal("0");
      setCommissionInrInput("0");
    }
  };

  const applyLeadVendorContext = (nextLead: Lead | undefined) => {
    const info = resolveVendorSelectionContext(nextLead?.vendorSelection, vendors);
    const nextAdults =
      nextLead?.adults !== undefined
        ? Math.max(0, nextLead.adults)
        : nextLead
          ? Math.max(1, nextLead.travellers || 1)
          : numericAdults;
    const nextChildren = nextLead?.children !== undefined ? Math.max(0, nextLead.children) : numericChildren;
    const nextPax = Math.max(1, nextLead?.travellers || nextAdults + nextChildren || paxCount);

    setAdults(String(nextAdults));
    setChildren(String(nextChildren));
    setTravellers(String(nextPax));

    if (info?.vendor) {
      setVendorId(info.vendor.id);
      setVendorRateOptionId(info.rateOptionId ?? "");
      setVendorAdultRate(String(info.adultRate));
      setVendorChildRate(String(info.childRate));
      if (nextLead?.vendorSelection?.country && !destination.trim()) {
        setDestination(nextLead.vendorSelection.country);
      }
      syncPricingWithState({
        nextAdults,
        nextChildren,
        nextPax,
        nextVendorId: info.vendor.id,
        nextAdultRate: info.adultRate,
        nextChildRate: info.childRate,
        nextVendorCtx: info,
      });
      return;
    }

    if (activePackageVendorInfo?.vendor) {
      setVendorId(activePackageVendorInfo.vendor.id);
      setVendorRateOptionId(activePackageVendorInfo.rateOptionId ?? "");
      setVendorAdultRate(String(activePackageVendorInfo.adultRate));
      setVendorChildRate(String(activePackageVendorInfo.childRate));
      syncPricingWithState({
        nextAdults,
        nextChildren,
        nextPax,
        nextVendorId: activePackageVendorInfo.vendor.id,
        nextAdultRate: activePackageVendorInfo.adultRate,
        nextChildRate: activePackageVendorInfo.childRate,
        nextVendorCtx: activePackageVendorInfo,
      });
      return;
    }

    if (!nextLead && vendorId && selectedVendor) {
      syncPricingWithState({
        nextAdults,
        nextChildren,
        nextPax,
      });
      return;
    }

    setVendorId("");
    setVendorRateOptionId("");
    setVendorAdultRate("");
    setVendorChildRate("");
    syncPricingWithState({
      nextAdults,
      nextChildren,
      nextPax,
      nextVendorId: "",
      nextAdultRate: 0,
      nextChildRate: 0,
      nextVendorCtx: null,
    });
  };

  const selectPackage = (pkg: TravelPackage) => {
    const pkgVendorInfo = resolveVendorSelectionContext(pkg.vendorSelection, vendors);
    const nextVendorCtx = pkgVendorInfo ?? activeLeadVendorInfo;
    const nextVendorId = nextVendorCtx?.vendor.id ?? "";
    const nextAdultRate = nextVendorCtx?.adultRate ?? 0;
    const nextChildRate = nextVendorCtx?.childRate ?? 0;

    setQuoteMode("package");
    setGroupTripId("");
    setPricePerPerson("");
    setTokenAmount("");
    setPackageId(pkg.id);
    setDestination(pkg.country);
    setTripTitle(pkg.title);
    setSellPriceManual(false);
    setVendorId(nextVendorId);
    setVendorRateOptionId(nextVendorCtx?.rateOptionId ?? "");
    setVendorAdultRate(nextVendorCtx ? String(nextAdultRate) : "");
    setVendorChildRate(nextVendorCtx ? String(nextChildRate) : "");

    syncPricingWithState({
      nextAdults: numericAdults,
      nextChildren: numericChildren,
      nextPax: paxCount,
      pkg,
      mode: "package",
      nextVendorId,
      nextAdultRate,
      nextChildRate,
      nextVendorCtx,
      forceSyncSellPrice: true,
    });
  };

  const selectGroupTrip = (trip: GroupTrip) => {
    const linkedPkg = trip.packageId
      ? packages.find((item) => item.id === trip.packageId)
      : undefined;
    const perSeat = Math.round(trip.pricePerPerson);
    const tokenPerSeat = trip.tokenAmount && trip.tokenAmount > 0 ? trip.tokenAmount : 0;
    const vendorInr =
      (activeVendorBreakdown?.totalVendorCostInr ?? 0) +
      (activeVendorBreakdown?.conversionAmountInr ?? 0);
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
    const linkedCost = linkedPkg
      ? calculatePackageQuoteAmounts({
          pkg: linkedPkg,
          pax: paxCount,
          activeVendorBreakdown,
          vendors,
        }).costTotal
      : vendorInr;
    setCostTotal(String(linkedCost));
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

  const handleTravellersChange = (nextRaw: string) => {
    setTravellers(nextRaw);
    const nextPax = Math.max(1, Number(nextRaw) || 1);
    const nextAdults = Math.max(0, nextPax - numericChildren);
    setAdults(String(nextAdults));
    syncPricingWithState({
      nextAdults,
      nextChildren: numericChildren,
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
    syncPricingWithState({
      nextAdults,
      nextChildren,
      nextPax,
    });
  };

  const handleVendorRatesChange = (nextAdultRateRaw: string, nextChildRateRaw: string) => {
    setVendorAdultRate(nextAdultRateRaw);
    setVendorChildRate(nextChildRateRaw);
    syncPricingWithState({
      nextAdults: numericAdults,
      nextChildren: numericChildren,
      nextPax: paxCount,
      nextAdultRate: Math.max(0, Number(nextAdultRateRaw) || 0),
      nextChildRate: Math.max(0, Number(nextChildRateRaw) || 0),
      forceSyncSellPrice: true,
    });
  };

  const handleVendorChange = (nextVendorId: string) => {
    setVendorId(nextVendorId);
    setSellPriceManual(false);
    if (!nextVendorId) {
      setVendorRateOptionId("");
      setVendorAdultRate("");
      setVendorChildRate("");
      syncPricingWithState({
        nextAdults: numericAdults,
        nextChildren: numericChildren,
        nextPax: paxCount,
        nextVendorId: "",
        nextAdultRate: 0,
        nextChildRate: 0,
        nextVendorCtx: null,
        forceSyncSellPrice: true,
      });
      return;
    }
    const pickedCtx = resolveVendorContextForSelection(nextVendorId, activePackage, activeLead);
    const nextAdultRate = pickedCtx?.adultRate ?? 0;
    const nextChildRate = pickedCtx?.childRate ?? 0;
    setVendorRateOptionId(pickedCtx?.rateOptionId ?? "");
    setVendorAdultRate(pickedCtx ? String(nextAdultRate) : "");
    setVendorChildRate(pickedCtx ? String(nextChildRate) : "");
    syncPricingWithState({
      nextAdults: numericAdults,
      nextChildren: numericChildren,
      nextPax: paxCount,
      nextVendorId,
      nextAdultRate,
      nextChildRate,
      nextVendorCtx: pickedCtx,
      forceSyncSellPrice: true,
    });
  };

  const handleVendorRateOptionChange = (nextOptionId: string) => {
    if (!selectedVendor) return;
    setVendorRateOptionId(nextOptionId);
    setSellPriceManual(false);
    const pickedCtx = resolveVendorContextForSelection(
      selectedVendor.id,
      activePackage,
      activeLead,
      nextOptionId,
    );
    const nextAdultRate = pickedCtx?.adultRate ?? 0;
    const nextChildRate = pickedCtx?.childRate ?? 0;
    setVendorAdultRate(pickedCtx ? String(nextAdultRate) : "");
    setVendorChildRate(pickedCtx ? String(nextChildRate) : "");
    syncPricingWithState({
      nextAdults: numericAdults,
      nextChildren: numericChildren,
      nextPax: paxCount,
      nextVendorId: selectedVendor.id,
      nextAdultRate,
      nextChildRate,
      nextVendorCtx: pickedCtx,
      forceSyncSellPrice: true,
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
  const leadOptionsForSelect = useMemo(() => {
    if (!activeLead || clientOpenLeads.some((item) => item.id === activeLead.id)) {
      return clientOpenLeads;
    }
    return [activeLead, ...clientOpenLeads];
  }, [activeLead, clientOpenLeads]);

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
      sellingPrice: finalSellingPrice,
      costTotal: numericCost,
      ...(chargeSummary.hasAnyCharge ? { charges: parsedCharges } : {}),
      notes: notes.trim(),
      status,
    });
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    submitQuote(editingQuote ? quoteStatus : "Sent");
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
    ...(finalSellingPrice > 0 ? { sellingPrice: finalSellingPrice } : {}),
  });

  return (
    <form className="modal-form-grid lead-adv-form quote-adv-form" onSubmit={handleSubmit}>
      <div className="lead-form-summary" aria-label="Quote proposal preview">
        <div className="lead-form-summary-main">
          <span className="lead-summary-kicker">
            {editingQuote
              ? `Updating ${editingQuote.id}`
              : initialLead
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
            {selectedVendor
              ? ` · Vendor: ${selectedVendor.company}${
                  activeVendorBreakdown?.rateOptionName
                    ? ` (${activeVendorBreakdown.rateOptionName})`
                    : ""
                }`
              : ""}
            {travelDate ? ` · ${travelDate}` : ""}
          </span>
        </div>
        <div className="lead-form-summary-badges">
          {finalSellingPrice > 0 && (
            <span className="quotes-margin-pct">
              {marginPct}% margin ({formatCurrency(estimatedMargin)})
            </span>
          )}
          <div className="lead-summary-budget">
            <span>Selling Price</span>
            <strong>{finalSellingPrice > 0 ? formatCurrency(finalSellingPrice) : "₹0"}</strong>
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
        {!hideTripBuilder && (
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
        )}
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
                      pkg.pricingBasis === "Family" || (pkg.pricingBasis as string | undefined) === "Per Group"
                        ? "family"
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
                            {pkg.vendorSelection?.vendorCompany || pkg.vendorSelection?.vendorName
                              ? ` · ${pkg.vendorSelection.vendorCompany || pkg.vendorSelection.vendorName}`
                              : ""}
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
                  {hideTripBuilder
                    ? "No packages in catalogue yet. Enter details below."
                    : "No packages in catalogue yet. Switch to Custom Trip Builder or enter details below."}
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
                  if (!initialCustomer && !editingQuote) setCustomerId("");
                  if (leadId && !initialLeadId && !editingQuote) {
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
                  onChange={(event) => handleVendorChange(event.target.value)}
                  disabled={allowedVendors.length === 0}
                >
                  {allowedVendors.length > 0 ? (
                    <>
                      {!isLeadVendorLocked && (
                        <option value="">No vendor (Direct)</option>
                      )}
                      {allowedVendors.map((vendor) => (
                        <option key={vendor.id} value={vendor.id}>
                          {vendor.company} · {vendor.name} ({vendor.currency})
                        </option>
                      ))}
                    </>
                  ) : (
                    <option value="">No vendors available</option>
                  )}
                </select>
              </label>
              {selectedVendor && selectedVendorOptions.length > 0 && (
                <label className="field-label">
                  Package Option
                  <select
                    aria-label="Package Option"
                    className="field-control"
                    value={activeVendorOption?.id ?? ""}
                    onChange={(event) => handleVendorRateOptionChange(event.target.value)}
                  >
                    {selectedVendorOptions.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.packageName} ·{" "}
                        {formatVendorCurrency(opt.adultRate, selectedVendor.currency)}
                        {opt.sameChildRate
                          ? " (Same)"
                          : ` / ${formatVendorCurrency(opt.childRate, selectedVendor.currency)}`}
                      </option>
                    ))}
                  </select>
                </label>
              )}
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
              {editingQuote && (
                <label className="field-label">
                  Status
                  <select
                    className="field-control"
                    value={quoteStatus}
                    onChange={(event) => setQuoteStatus(event.target.value as QuoteStatus)}
                  >
                    {quoteStatuses.map((statusOption) => (
                      <option key={statusOption} value={statusOption}>
                        {statusOption}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>

            {leadOptionsForSelect.length > 0 && (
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
                    {leadOptionsForSelect.map((item) => (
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
                    <Building2 size={13} /> {selectedVendor.company}
                    {activeVendorBreakdown.rateOptionName
                      ? ` · ${activeVendorBreakdown.rateOptionName}`
                      : ""}{" "}
                    ({activeVendorBreakdown.currency})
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
                    {activeVendorBreakdown.adultRate === activeVendorBreakdown.childRate &&
                      getVendorAdultChildRates(selectedVendor).sameChildRate && (
                        <small className="vendor-inr-sub"> (Same as adult)</small>
                      )}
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
                  {(activeVendorBreakdown.conversionAmountInr ?? 0) > 0 && (
                    <div className="quote-margin-row">
                      <span>
                        Conversion Fee ({activeVendorBreakdown.conversionPercent ?? 0}%)
                      </span>
                      <strong>
                        {formatCurrency(activeVendorBreakdown.conversionAmountInr ?? 0, "INR")}
                      </strong>
                    </div>
                  )}
                  <div className="quote-margin-row is-total">
                    <span>INR Equivalent</span>
                    <strong>
                      {formatCurrency(
                        (activeVendorBreakdown.totalWithCommissionInr ??
                          activeVendorBreakdown.totalVendorCostInr +
                            activeVendorBreakdown.commissionInr) +
                          (activeVendorBreakdown.conversionAmountInr ?? 0),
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

            <ChargesTaxesSection
              idPrefix={editingQuote ? "quote-edit" : "quote-create"}
              baseAmount={numericSell}
              charges={charges}
              onChange={setCharges}
            />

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
                <span>{chargeSummary.hasAnyCharge ? "Base Selling" : "Selling"}</span>
                <strong>{formatCurrency(numericSell)}</strong>
              </div>
              {chargeSummary.serviceCharge > 0 && (
                <div className="quote-margin-row">
                  <span>
                    Service / Agency Fee
                    {numericSell > 0
                      ? ` (${Math.round((chargeSummary.serviceCharge / numericSell) * 10000) / 100}%)`
                      : ""}
                  </span>
                  <strong>+{formatCurrency(chargeSummary.serviceCharge)}</strong>
                </div>
              )}
              {chargeSummary.gatewayFee > 0 && (
                <div className="quote-margin-row">
                  <span>Payment Gateway Fee</span>
                  <strong>+{formatCurrency(chargeSummary.gatewayFee)}</strong>
                </div>
              )}
              {chargeSummary.gst > 0 && (
                <div className="quote-margin-row">
                  <span>
                    GST
                    {numericSell + chargeSummary.serviceCharge > 0
                      ? ` (${Math.round((chargeSummary.gst / (numericSell + chargeSummary.serviceCharge)) * 10000) / 100}%)`
                      : ""}
                  </span>
                  <strong>+{formatCurrency(chargeSummary.gst)}</strong>
                </div>
              )}
              {chargeSummary.tcs > 0 && (
                <div className="quote-margin-row">
                  <span>
                    TCS
                    {numericSell + chargeSummary.serviceCharge > 0
                      ? ` (${Math.round((chargeSummary.tcs / (numericSell + chargeSummary.serviceCharge)) * 10000) / 100}%)`
                      : ""}
                  </span>
                  <strong>+{formatCurrency(chargeSummary.tcs)}</strong>
                </div>
              )}
              {chargeSummary.discount > 0 && (
                <div className="quote-margin-row">
                  <span>
                    Discount
                    {numericSell > 0
                      ? ` (${Math.round((chargeSummary.discount / numericSell) * 10000) / 100}%)`
                      : ""}
                  </span>
                  <strong>−{formatCurrency(chargeSummary.discount)}</strong>
                </div>
              )}
              {chargeSummary.hasAnyCharge && (
                <div className="quote-margin-row is-total">
                  <span>Total Quote</span>
                  <strong>{formatCurrency(finalSellingPrice)}</strong>
                </div>
              )}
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
        {!hideTripBuilder && (
          <Button
            variant="outline"
            type="button"
            onClick={() => onOpenTripBuilder(buildTripBuilderPrefill())}
          >
            <Sparkles size={14} /> {editingQuote ? "Open in Trip Builder" : "Customize in Trip Builder"}
          </Button>
        )}
        <div className="lead-footer-actions">
          <Button variant="outline" type="button" onClick={onCancel}>
            Cancel
          </Button>
          {editingQuote ? (
            <Button className="button-hero" type="submit">
              Save Quote <Check size={14} />
            </Button>
          ) : (
            <>
              <Button variant="secondary" type="button" onClick={() => submitQuote("Draft")}>
                Save Draft
              </Button>
              <Button className="button-hero" type="submit">
                <Send size={14} /> Send Quote
              </Button>
            </>
          )}
        </div>
      </div>
    </form>
  );
}
