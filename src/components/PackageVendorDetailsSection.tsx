import {
  Building2,
  Calculator,
  Check,
  Globe2,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  Trash2,
  Users,
} from "lucide-react";
import { useMemo } from "react";

import { CountrySelectField } from "@/components/CountrySelectField";
import { Button } from "@/components/ui/button";
import { loadAgencySettings } from "@/lib/agency-settings";
import type { LeadVendorSelection, Vendor, VendorRateOption } from "@/lib/travel-data";
import { formatCurrency } from "@/lib/travel-finance";
import {
  calculateVendorPricingBreakdown,
  convertCurrencyToInr,
  formatVendorCurrency,
  getExchangeRateToInr,
  getVendorAdultChildRates,
  getVendorRateOptions,
  matchesVendorCountry,
  VENDOR_COUNTRY_SUGGESTIONS,
} from "@/lib/vendor-pricing";

export type PackageVendorDraft = {
  country: string;
  vendorId: string;
  vendorName: string;
  vendorCompany: string;
  rateOptionId: string;
  rateOptionName: string;
  currency: string;
  sameChildRate: boolean;
  adultRate: string;
  childRate: string;
  adults: string;
  children: string;
  exchangeRate: string;
  conversionMode: "percentage" | "flat";
  conversionPercent: string;
  conversionAmount: string;
};

export function createEmptyPackageVendorDraft(defaultCountry = ""): PackageVendorDraft {
  return {
    country: defaultCountry,
    vendorId: "",
    vendorName: "",
    vendorCompany: "",
    rateOptionId: "",
    rateOptionName: "",
    currency: "INR",
    sameChildRate: false,
    adultRate: "",
    childRate: "",
    adults: "1",
    children: "0",
    exchangeRate: "",
    conversionMode: "percentage",
    conversionPercent: "",
    conversionAmount: "",
  };
}

export function vendorSelectionToPackageDraft(
  selection?: LeadVendorSelection,
  fallbackCountry = "",
): PackageVendorDraft {
  if (!selection || !selection.vendorId) {
    return createEmptyPackageVendorDraft(fallbackCountry);
  }
  const hasExplicitAmount =
    selection.conversionAmount !== undefined &&
    selection.conversionAmount > 0 &&
    (selection.conversionPercent === undefined || selection.conversionPercent === 0);

  return {
    country: selection.country || fallbackCountry,
    vendorId: selection.vendorId,
    vendorName: selection.vendorName ?? "",
    vendorCompany: selection.vendorCompany ?? "",
    rateOptionId: selection.rateOptionId ?? "",
    rateOptionName: selection.rateOptionName ?? "",
    currency: selection.currency || "INR",
    sameChildRate: Boolean(selection.sameChildRate),
    adultRate: String(selection.adultRate ?? 0),
    childRate: String(selection.childRate ?? 0),
    adults: String(selection.adults ?? 1),
    children: String(selection.children ?? 0),
    exchangeRate: selection.exchangeRate ? String(selection.exchangeRate) : "",
    conversionMode: hasExplicitAmount ? "flat" : "percentage",
    conversionPercent:
      selection.conversionPercent !== undefined && selection.conversionPercent > 0
        ? String(selection.conversionPercent)
        : "",
    conversionAmount:
      selection.conversionAmount !== undefined && selection.conversionAmount > 0
        ? String(selection.conversionAmount)
        : "",
  };
}

export function packageVendorDraftToSelection(
  draft: PackageVendorDraft,
  vendors: Vendor[],
): LeadVendorSelection | undefined {
  if (!draft.vendorId) return undefined;
  const matchedVendor = vendors.find((item) => item.id === draft.vendorId);
  const currency = matchedVendor?.currency ?? (draft.currency || "INR");
  const vendorOptions = matchedVendor ? getVendorRateOptions(matchedVendor) : [];
  const pickedOption = matchedVendor
    ? ((draft.rateOptionId
        ? vendorOptions.find((item) => item.id === draft.rateOptionId)
        : undefined) ?? vendorOptions[0])
    : undefined;
  const baseRates = matchedVendor
    ? getVendorAdultChildRates(matchedVendor, pickedOption?.id)
    : {
        adultRate: Math.max(0, Number(draft.adultRate) || 0),
        childRate: Math.max(0, Number(draft.childRate) || 0),
        sameChildRate: draft.sameChildRate,
      };
  const adultRate =
    draft.adultRate !== "" ? Math.max(0, Number(draft.adultRate) || 0) : baseRates.adultRate;
  const childRate =
    draft.childRate !== "" ? Math.max(0, Number(draft.childRate) || 0) : baseRates.childRate;
  const adults = Math.max(0, Math.floor(Number(draft.adults) || 0));
  const children = Math.max(0, Math.floor(Number(draft.children) || 0));
  const exchangeRate =
    Number(draft.exchangeRate) > 0
      ? Number(draft.exchangeRate)
      : getExchangeRateToInr(currency);

  const vendorCostLocal = adults * adultRate + children * childRate;
  const vendorCostInr = convertCurrencyToInr(vendorCostLocal, currency, exchangeRate);

  const vendorCountryLower = (
    draft.country.trim() ||
    matchedVendor?.country ||
    ""
  )
    .trim()
    .toLowerCase();
  const isDomesticIndia =
    currency.trim().toUpperCase() === "INR" || vendorCountryLower === "india";

  const rawConvPct = isDomesticIndia ? 0 : Math.max(0, Number(draft.conversionPercent) || 0);
  const rawConvAmt = isDomesticIndia ? 0 : Math.max(0, Number(draft.conversionAmount) || 0);
  const conversionAmount =
    draft.conversionMode === "flat"
      ? Math.round(rawConvAmt)
      : Math.round((vendorCostInr * rawConvPct) / 100);
  const conversionPercent =
    draft.conversionMode === "percentage"
      ? rawConvPct
      : vendorCostInr > 0 && conversionAmount > 0
        ? Math.round((conversionAmount / vendorCostInr) * 10000) / 100
        : 0;

  const resolvedOptionId = draft.rateOptionId || pickedOption?.id;
  const resolvedOptionName = draft.rateOptionName || pickedOption?.packageName;

  return {
    country: draft.country.trim() || matchedVendor?.country || "",
    vendorId: draft.vendorId,
    vendorName: matchedVendor?.name ?? draft.vendorName,
    vendorCompany: matchedVendor?.company ?? draft.vendorCompany,
    ...(resolvedOptionId ? { rateOptionId: resolvedOptionId } : {}),
    ...(resolvedOptionName ? { rateOptionName: resolvedOptionName } : {}),
    currency,
    adultRate,
    childRate,
    sameChildRate: adultRate === childRate && baseRates.sameChildRate,
    adults,
    children,
    commissionType: "percentage",
    commissionValue: 0,
    exchangeRate,
    ...(conversionPercent > 0 ? { conversionPercent } : {}),
    ...(conversionAmount > 0 ? { conversionAmount } : {}),
    updatedAt: new Date().toISOString().slice(0, 10),
  };
}

type PackageVendorDetailsSectionProps = {
  step: number;
  packageCountry: string;
  vendors: Vendor[];
  handlingMode: "vendor" | "direct";
  onChangeHandlingMode: (mode: "vendor" | "direct") => void;
  draft: PackageVendorDraft;
  onChangeDraft: (
    next: PackageVendorDraft,
    options?: { syncExpenses?: boolean; cleared?: boolean; selectedVendor?: Vendor },
  ) => void;
};

export function PackageVendorDetailsSection({
  step,
  packageCountry,
  vendors,
  handlingMode,
  onChangeHandlingMode,
  draft,
  onChangeDraft,
}: PackageVendorDetailsSectionProps) {

  const effectiveCountry = draft.country || packageCountry;
  const agencyDisplayName =
    loadAgencySettings().companyName.trim() || "Shiv Travels and Holidays";

  const countryOptions = useMemo(() => {
    const unique = new Map<string, string>();
    for (const item of VENDOR_COUNTRY_SUGGESTIONS) {
      unique.set(item.toLowerCase(), item);
    }
    for (const vendor of vendors) {
      const clean = vendor.country.trim();
      if (clean && !unique.has(clean.toLowerCase())) {
        unique.set(clean.toLowerCase(), clean);
      }
    }
    if (effectiveCountry.trim() && !unique.has(effectiveCountry.trim().toLowerCase())) {
      unique.set(effectiveCountry.trim().toLowerCase(), effectiveCountry.trim());
    }
    return Array.from(unique.values()).sort((a, b) => a.localeCompare(b));
  }, [effectiveCountry, vendors]);

  const countryVendors = useMemo(() => {
    if (!effectiveCountry.trim()) return [];
    return vendors.filter((vendor) => matchesVendorCountry(vendor, effectiveCountry));
  }, [effectiveCountry, vendors]);

  const selectedVendor = useMemo(() => {
    if (!draft.vendorId) return undefined;
    return (
      countryVendors.find((item) => item.id === draft.vendorId) ??
      vendors.find((item) => item.id === draft.vendorId)
    );
  }, [countryVendors, draft.vendorId, vendors]);

  const selectedVendorOptions = useMemo(() => {
    if (!selectedVendor) return [];
    return getVendorRateOptions(selectedVendor);
  }, [selectedVendor]);

  const activeRateOption = useMemo(() => {
    if (selectedVendorOptions.length === 0) return undefined;
    return (
      (draft.rateOptionId
        ? selectedVendorOptions.find((item) => item.id === draft.rateOptionId)
        : undefined) ??
      (draft.rateOptionName
        ? selectedVendorOptions.find(
            (item) =>
              item.packageName.trim().toLowerCase() ===
              draft.rateOptionName.trim().toLowerCase(),
          )
        : undefined) ??
      selectedVendorOptions[0]
    );
  }, [draft.rateOptionId, draft.rateOptionName, selectedVendorOptions]);

  const selectedRates = useMemo(() => {
    if (selectedVendor) {
      const base = getVendorAdultChildRates(selectedVendor, activeRateOption?.id);
      const adultRate =
        draft.adultRate !== "" ? Math.max(0, Number(draft.adultRate) || 0) : base.adultRate;
      const childRate =
        draft.childRate !== "" ? Math.max(0, Number(draft.childRate) || 0) : base.childRate;
      return {
        adultRate,
        childRate,
        sameChildRate: adultRate === childRate && base.sameChildRate,
        currency: selectedVendor.currency,
        vendorName: selectedVendor.name,
        vendorCompany: selectedVendor.company,
        rateOptionId: activeRateOption?.id ?? draft.rateOptionId,
        rateOptionName: activeRateOption?.packageName ?? draft.rateOptionName,
      };
    }
    if (draft.vendorId) {
      const adultRate = Math.max(0, Number(draft.adultRate) || 0);
      const childRate = Math.max(0, Number(draft.childRate) || 0);
      return {
        adultRate,
        childRate,
        sameChildRate: draft.sameChildRate,
        currency: draft.currency || "INR",
        vendorName: draft.vendorName || "Selected Vendor",
        vendorCompany: draft.vendorCompany,
        rateOptionId: draft.rateOptionId,
        rateOptionName: draft.rateOptionName,
      };
    }
    return null;
  }, [
    activeRateOption?.id,
    activeRateOption?.packageName,
    draft.adultRate,
    draft.childRate,
    draft.currency,
    draft.rateOptionId,
    draft.rateOptionName,
    draft.sameChildRate,
    draft.vendorCompany,
    draft.vendorId,
    draft.vendorName,
    selectedVendor,
  ]);

  const activeCurrency = selectedRates?.currency ?? "INR";
  const effectiveVendorCountry = (selectedVendor?.country ?? effectiveCountry).trim().toLowerCase();
  const isDomesticIndia =
    activeCurrency.trim().toUpperCase() === "INR" || effectiveVendorCountry === "india";
  const reliableDefaultRate = getExchangeRateToInr(activeCurrency);
  const effectiveExchangeRate =
    Number(draft.exchangeRate) > 0 ? Number(draft.exchangeRate) : reliableDefaultRate;

  const adultsCount = Math.max(0, Math.floor(Number(draft.adults) || 0));
  const childrenCount = Math.max(0, Math.floor(Number(draft.children) || 0));
  const numericConvPercent = isDomesticIndia
    ? 0
    : Math.max(0, Number(draft.conversionPercent) || 0);
  const numericConvAmount = isDomesticIndia
    ? 0
    : Math.max(0, Number(draft.conversionAmount) || 0);

  const breakdown = useMemo(() => {
    if (!selectedRates || !draft.vendorId) return null;
    return calculateVendorPricingBreakdown({
      vendorId: draft.vendorId,
      vendorName: selectedRates.vendorName,
      vendorCompany: selectedRates.vendorCompany,
      ...(selectedRates.rateOptionId ? { rateOptionId: selectedRates.rateOptionId } : {}),
      ...(selectedRates.rateOptionName ? { rateOptionName: selectedRates.rateOptionName } : {}),
      country: effectiveCountry.trim() || selectedVendor?.country || "",
      currency: activeCurrency,
      exchangeRate: effectiveExchangeRate,
      adults: adultsCount,
      children: childrenCount,
      adultRate: selectedRates.adultRate,
      childRate: selectedRates.childRate,
      commissionType: "percentage",
      commissionValue: 0,
      ...(isDomesticIndia
        ? {}
        : draft.conversionMode === "flat"
          ? { conversionAmount: numericConvAmount }
          : { conversionPercent: numericConvPercent }),
    });
  }, [
    activeCurrency,
    adultsCount,
    childrenCount,
    draft.conversionMode,
    draft.vendorId,
    effectiveCountry,
    effectiveExchangeRate,
    isDomesticIndia,
    numericConvAmount,
    numericConvPercent,
    selectedRates,
    selectedVendor?.country,
  ]);

  const handleSelectVendor = (vendor: Vendor) => {
    const nextCurrencyRate = getExchangeRateToInr(vendor.currency);
    const vendorOptions = getVendorRateOptions(vendor);
    const firstOption = vendorOptions[0];
    const rates = getVendorAdultChildRates(vendor, firstOption?.id);
    const isIndiaSelected =
      vendor.currency.trim().toUpperCase() === "INR" ||
      vendor.country.trim().toLowerCase() === "india";
    onChangeDraft(
      {
        ...draft,
        country: effectiveCountry.trim() || vendor.country,
        vendorId: vendor.id,
        vendorName: vendor.name,
        vendorCompany: vendor.company,
        rateOptionId: firstOption?.id ?? "",
        rateOptionName: firstOption?.packageName ?? "",
        currency: vendor.currency,
        sameChildRate: rates.sameChildRate,
        adultRate: String(rates.adultRate),
        childRate: String(rates.childRate),
        exchangeRate: String(nextCurrencyRate),
        ...(isIndiaSelected ? { conversionPercent: "", conversionAmount: "" } : {}),
      },
      { syncExpenses: true, selectedVendor: vendor },
    );
  };

  const handleSelectRateOption = (option: VendorRateOption) => {
    if (!selectedVendor) return;
    const childRate = option.sameChildRate ? option.adultRate : option.childRate;
    onChangeDraft(
      {
        ...draft,
        rateOptionId: option.id,
        rateOptionName: option.packageName,
        sameChildRate: Boolean(option.sameChildRate),
        adultRate: String(option.adultRate),
        childRate: String(childRate),
      },
      { syncExpenses: true, selectedVendor },
    );
  };

  const handleClearVendor = () => {
    onChangeDraft(
      {
        ...createEmptyPackageVendorDraft(packageCountry),
        country: effectiveCountry,
        adults: draft.adults,
        children: draft.children,
      },
      { cleared: true },
    );
  };

  const totalCostInr = breakdown?.totalVendorCostInr ?? 0;
  const computedConvAmountInr = breakdown?.conversionAmountInr ?? 0;
  const computedConvPct =
    draft.conversionMode === "percentage"
      ? numericConvPercent
      : totalCostInr > 0
        ? Math.round((computedConvAmountInr / totalCostInr) * 10000) / 100
        : 0;
  const convPctDisplay =
    draft.conversionMode === "percentage"
      ? draft.conversionPercent
      : computedConvPct > 0
        ? String(computedConvPct)
        : "";
  const convAmountDisplay =
    draft.conversionMode === "flat"
      ? draft.conversionAmount
      : computedConvAmountInr > 0
        ? String(computedConvAmountInr)
        : "";

  const handleConversionModeSwitch = (nextMode: "percentage" | "flat") => {
    if (draft.conversionMode === nextMode) return;
    if (nextMode === "percentage") {
      onChangeDraft({
        ...draft,
        conversionMode: "percentage",
        conversionPercent: computedConvPct > 0 ? String(computedConvPct) : "",
      });
    } else {
      onChangeDraft({
        ...draft,
        conversionMode: "flat",
        conversionAmount: computedConvAmountInr > 0 ? String(computedConvAmountInr) : "",
      });
    }
  };

  const handleConversionInputChange = (rawValue: string) => {
    if (draft.conversionMode === "percentage") {
      const pct = Math.max(0, Number(rawValue) || 0);
      const computedAmt =
        pct > 0 && totalCostInr > 0 ? Math.round((totalCostInr * pct) / 100) : 0;
      onChangeDraft({
        ...draft,
        conversionMode: "percentage",
        conversionPercent: rawValue,
        conversionAmount: computedAmt > 0 ? String(computedAmt) : "",
      });
    } else {
      const amt = Math.max(0, Number(rawValue) || 0);
      const derivedPct =
        amt > 0 && totalCostInr > 0 ? Math.round((amt / totalCostInr) * 10000) / 100 : 0;
      onChangeDraft({
        ...draft,
        conversionMode: "flat",
        conversionAmount: rawValue,
        conversionPercent: derivedPct > 0 ? String(derivedPct) : "",
      });
    }
  };

  return (
    <section className="lead-form-section" aria-label="Vendor Details">
      <div className="lead-section-head">
        <div className="lead-section-title">
          <span className="lead-step-badge" aria-hidden="true">
            {step}
          </span>
          <div>
            <span className="lead-section-eyebrow">
              <Building2 size={13} /> Vendor Details
            </span>
            <p className="lead-section-sub">
              {handlingMode === "direct"
                ? `${agencyDisplayName} handles all package expenses directly (no vendor)`
                : breakdown
                  ? `${selectedRates?.vendorCompany || selectedRates?.vendorName} · ${formatVendorCurrency(breakdown.totalVendorCostLocal, activeCurrency)}${
                      isDomesticIndia
                        ? ""
                        : ` (${formatCurrency(breakdown.totalWithConversionInr ?? breakdown.totalVendorCostInr, "INR")} incl. conversion)`
                    }`
                  : isDomesticIndia
                    ? "Select destination vendor to auto-fetch package expenses"
                    : "Select destination vendor to auto-fetch package expenses and calculate conversion charges"}
            </p>
          </div>
        </div>
        <div className="vendor-comm-type-switch" role="group" aria-label="Package cost handling mode">
          <button
            type="button"
            className="leads-stage-pill"
            aria-pressed={handlingMode === "vendor"}
            data-active={handlingMode === "vendor"}
            onClick={() => onChangeHandlingMode("vendor")}
          >
            <span>With Vendor (DMC)</span>
          </button>
          <button
            type="button"
            className="leads-stage-pill"
            aria-pressed={handlingMode === "direct"}
            data-active={handlingMode === "direct"}
            onClick={() => onChangeHandlingMode("direct")}
          >
            <span>Travels Direct</span>
          </button>
          {handlingMode === "vendor" && draft.vendorId && (
            <Button type="button" variant="outline" size="sm" onClick={handleClearVendor}>
              <Trash2 size={13} /> Clear Vendor
            </Button>
          )}
        </div>
      </div>

      {handlingMode === "direct" ? (
        <div className="record-empty-inline">
          <p className="muted-copy">
            <strong>Self-Handled by {agencyDisplayName}:</strong> Enter all trip costs directly in{" "}
            <strong>Package Expenses</strong> below, or switch to{" "}
            <strong>With Vendor (DMC)</strong> to pull rates from a registered vendor.
          </p>
        </div>
      ) : (
      <div className="vendor-comm-grid">
        <div className="vendor-comm-left">
          <div className="client-section-card" aria-label="Package destination country and vendors">
            <div className="client-section-head">
              <div className="client-section-title">
                <span className="client-section-icon" aria-hidden="true">
                  <Globe2 size={15} />
                </span>
                <div>
                  <h4>1. Destination Country &amp; Registered Vendors</h4>
                  <p className="muted-copy">Pick country to list contracted local DMCs</p>
                </div>
              </div>
              <span className="leads-kanban-col-count">{countryVendors.length}</span>
            </div>

            <CountrySelectField
              label="Vendor Country"
              ariaLabel="Vendor Country"
              countries={countryOptions}
              value={effectiveCountry}
              onChangeValue={(nextCountry) => {
                const stillMatches =
                  selectedVendor && matchesVendorCountry(selectedVendor, nextCountry);
                onChangeDraft(
                  {
                    ...draft,
                    country: nextCountry,
                    ...(stillMatches
                      ? {}
                      : {
                          vendorId: "",
                          vendorName: "",
                          vendorCompany: "",
                          exchangeRate: "",
                        }),
                  },
                  stillMatches ? undefined : { cleared: true },
                );
              }}
              placeholder="Search or select destination country..."
            />

            {!effectiveCountry.trim() ? (
              <div className="record-empty-inline">
                <p className="muted-copy">
                  Select a destination country above to view registered vendors.
                </p>
              </div>
            ) : countryVendors.length === 0 ? (
              <div className="record-empty-inline">
                <p className="muted-copy">
                  No vendors registered under <strong>{effectiveCountry}</strong> yet.
                </p>
              </div>
            ) : (
              <div
                className="vendor-country-list"
                role="listbox"
                aria-label={`Package vendors in ${effectiveCountry}`}
              >
                {countryVendors.map((vendor) => {
                  const vendorOptions = getVendorRateOptions(vendor);
                  const rates = getVendorAdultChildRates(vendor);
                  const isSelected = vendor.id === draft.vendorId;
                  const isForeign = vendor.currency.toUpperCase() !== "INR";
                  return (
                    <button
                      key={vendor.id}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      className="vendor-select-card"
                      data-active={isSelected}
                      onClick={() => handleSelectVendor(vendor)}
                    >
                      <div className="vendor-select-card-head">
                        <div>
                          <div className="vendor-select-title-row">
                            <strong>{vendor.company}</strong>
                            <span className="booking-code">{vendor.id}</span>
                            <span className="vault-relation-pill">{vendor.currency}</span>
                            {vendorOptions.length > 1 && (
                              <span className="lead-pax-pill">
                                {vendorOptions.length} options
                              </span>
                            )}
                          </div>
                          <span className="muted-copy">
                            <MapPin size={11} /> {vendor.name} · {vendor.city}, {vendor.country} ·{" "}
                            {vendor.terms}
                          </span>
                        </div>
                        <span className="vendor-select-check" aria-hidden="true">
                          {isSelected ? <Check size={14} /> : "Select"}
                        </span>
                      </div>

                      {vendorOptions.length > 1 && (
                        <div className="package-expand-pills">
                          {vendorOptions.map((opt) => (
                            <span className="inclusion-pill" key={opt.id}>
                              {opt.packageName}: {formatVendorCurrency(opt.adultRate, vendor.currency)}
                              {opt.sameChildRate
                                ? ""
                                : ` / ${formatVendorCurrency(opt.childRate, vendor.currency)}`}
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="vendor-select-rates">
                        <div>
                          <span className="price-caption">Adult Rate</span>
                          <strong>
                            {formatVendorCurrency(rates.adultRate, vendor.currency)}
                            {isForeign && rates.adultRate > 0 && (
                              <small className="vendor-inr-sub">
                                {" "}
                                (≈{" "}
                                {formatCurrency(
                                  convertCurrencyToInr(rates.adultRate, vendor.currency),
                                  "INR",
                                )}
                                )
                              </small>
                            )}
                          </strong>
                        </div>
                        <div>
                          <span className="price-caption">Child Rate</span>
                          <strong>
                            {formatVendorCurrency(rates.childRate, vendor.currency)}
                            {rates.sameChildRate ? " (Same)" : ""}
                          </strong>
                        </div>
                        <div>
                          <span className="price-caption">Contact</span>
                          <span className="vendor-select-contact">
                            {vendor.phone && (
                              <span>
                                <Phone size={11} /> {vendor.phone}
                              </span>
                            )}
                            {vendor.email && (
                              <span>
                                <Mail size={11} /> {vendor.email}
                              </span>
                            )}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="vendor-comm-right">
          <div className="client-section-card" aria-label="Package vendor rates and conversion">
            <div className="client-section-head">
              <div className="client-section-title">
                <span className="client-section-icon" aria-hidden="true">
                  <Calculator size={15} />
                </span>
                <div>
                  <h4>{isDomesticIndia ? "2. Vendor Rates" : "2. Vendor Rates & Conversion"}</h4>
                  <p className="muted-copy">
                    {selectedRates
                      ? `${selectedRates.vendorCompany || selectedRates.vendorName}${
                          selectedRates.rateOptionName ? ` · ${selectedRates.rateOptionName}` : ""
                        } · ${activeCurrency}`
                      : "Select a vendor on the left to auto-fill package rates"}
                  </p>
                </div>
              </div>
              {selectedRates && !isDomesticIndia && (
                <span className="lead-pax-pill">
                  1 {activeCurrency} = ₹{effectiveExchangeRate}
                </span>
              )}
            </div>

            {!selectedRates || !breakdown ? (
              <div className="record-empty-inline">
                <Building2 size={18} />
                <p className="muted-copy">
                  {isDomesticIndia
                    ? "Choose a vendor to pull INR rates directly into Package Pricing."
                    : `Choose a vendor to pull ${effectiveCountry || "local"} currency rates and add money conversion charges.`}
                </p>
              </div>
            ) : (
              <div className="vendor-comm-form-stack">
                {selectedVendor && selectedVendorOptions.length > 0 && (
                  <div className="vendor-comm-controls">
                    <span className="field-label">
                      Package Rate Option
                      {selectedVendorOptions.length > 1
                        ? ` (${selectedVendorOptions.length} options)`
                        : ""}
                    </span>
                    <div
                      className="vendor-services-picker"
                      role="radiogroup"
                      aria-label="Vendor Package Options"
                    >
                      {selectedVendorOptions.map((opt) => {
                        const isOptActive = activeRateOption?.id === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            role="radio"
                            aria-checked={isOptActive}
                            className="vendor-service-chip"
                            data-active={isOptActive}
                            onClick={() => handleSelectRateOption(opt)}
                          >
                            {isOptActive && <Check size={11} />}
                            <span>
                              {opt.packageName} ·{" "}
                              {formatVendorCurrency(opt.adultRate, selectedVendor.currency)}
                              {opt.sameChildRate
                                ? " (Same)"
                                : ` / ${formatVendorCurrency(opt.childRate, selectedVendor.currency)}`}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="lead-grid-2">
                  <label className="field-label">
                    <span>Adult Rate ({activeCurrency})</span>
                    <input
                      aria-label={`Package Vendor Adult Rate (${activeCurrency})`}
                      className="field-control"
                      type="number"
                      min={0}
                      step="any"
                      value={draft.adultRate}
                      onChange={(event) =>
                        onChangeDraft(
                          { ...draft, adultRate: event.target.value },
                          { syncExpenses: true, ...(selectedVendor ? { selectedVendor } : {}) },
                        )
                      }
                    />
                  </label>
                  <label className="field-label">
                    <span>Child Rate ({activeCurrency})</span>
                    <input
                      aria-label={`Package Vendor Child Rate (${activeCurrency})`}
                      className="field-control"
                      type="number"
                      min={0}
                      step="any"
                      value={draft.childRate}
                      onChange={(event) =>
                        onChangeDraft(
                          { ...draft, childRate: event.target.value },
                          { syncExpenses: true, ...(selectedVendor ? { selectedVendor } : {}) },
                        )
                      }
                    />
                  </label>
                </div>

                <div className="lead-grid-2">
                  <label className="field-label">
                    <span>
                      <Users size={12} /> Adults
                    </span>
                    <input
                      aria-label="Vendor Adults"
                      className="field-control"
                      type="number"
                      min={0}
                      max={50}
                      value={draft.adults}
                      onChange={(event) =>
                        onChangeDraft(
                          { ...draft, adults: event.target.value },
                          { syncExpenses: true, ...(selectedVendor ? { selectedVendor } : {}) },
                        )
                      }
                    />
                  </label>
                  <label className="field-label">
                    <span>
                      <Users size={12} /> Children
                    </span>
                    <input
                      aria-label="Vendor Children"
                      className="field-control"
                      type="number"
                      min={0}
                      max={50}
                      value={draft.children}
                      onChange={(event) =>
                        onChangeDraft(
                          { ...draft, children: event.target.value },
                          { syncExpenses: true, ...(selectedVendor ? { selectedVendor } : {}) },
                        )
                      }
                    />
                  </label>
                </div>

                {!isDomesticIndia && (
                  <div className="lead-grid-2">
                    <div className="field-block">
                      <div className="field-label-row">
                        <label className="field-label" htmlFor="pkg-vendor-fx-rate">
                          FX Rate (1 {activeCurrency} → INR)
                        </label>
                      </div>
                      <div className="vendor-fx-input-row">
                        <input
                          id="pkg-vendor-fx-rate"
                          aria-label="Package Vendor FX Rate"
                          className="field-control"
                          type="number"
                          min={0.0001}
                          step="any"
                          value={draft.exchangeRate}
                          placeholder={String(reliableDefaultRate)}
                          onChange={(event) =>
                            onChangeDraft(
                              { ...draft, exchangeRate: event.target.value },
                              { syncExpenses: true, ...(selectedVendor ? { selectedVendor } : {}) },
                            )
                          }
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          title="Reset to reference FX rate"
                          aria-label="Reset package vendor exchange rate"
                          onClick={() =>
                            onChangeDraft(
                              {
                                ...draft,
                                exchangeRate: String(reliableDefaultRate),
                              },
                              { syncExpenses: true, ...(selectedVendor ? { selectedVendor } : {}) },
                            )
                          }
                        >
                          <RefreshCw size={13} />
                        </Button>
                      </div>
                    </div>

                    <div className="field-block charge-compact-field">
                      <div className="field-label-row">
                        <label className="field-label" htmlFor="pkg-vendor-conversion">
                          Conversion
                        </label>
                      </div>

                      <div
                        className="charge-mode-input-wrap"
                        data-mode={draft.conversionMode === "flat" ? "flat" : "percent"}
                      >
                        <input
                          id="pkg-vendor-conversion"
                          aria-label="Conversion"
                          className="field-control charge-mode-input"
                          type="number"
                          min={0}
                          step="any"
                          placeholder="0"
                          value={
                            draft.conversionMode === "flat" ? convAmountDisplay : convPctDisplay
                          }
                          onChange={(event) => handleConversionInputChange(event.target.value)}
                        />
                        <div
                          className="charge-symbol-switch"
                          role="group"
                          aria-label="Conversion input mode"
                        >
                          <button
                            type="button"
                            className="charge-symbol-btn"
                            aria-label="Conversion percentage mode"
                            aria-pressed={draft.conversionMode === "percentage"}
                            data-active={draft.conversionMode === "percentage"}
                            onClick={() => handleConversionModeSwitch("percentage")}
                            title="Enter percentage (%)"
                          >
                            %
                          </button>
                          <button
                            type="button"
                            className="charge-symbol-btn"
                            aria-label="Conversion flat amount mode"
                            aria-pressed={draft.conversionMode === "flat"}
                            data-active={draft.conversionMode === "flat"}
                            onClick={() => handleConversionModeSwitch("flat")}
                            title="Enter flat amount (₹)"
                          >
                            ₹
                          </button>
                        </div>
                      </div>

                      <span className="charge-dual-readout" aria-live="polite">
                        {computedConvAmountInr > 0 || computedConvPct > 0 ? (
                          <>
                            <strong>{computedConvPct}%</strong>
                            <span aria-hidden="true">·</span>
                            <span>{formatCurrency(computedConvAmountInr, "INR")}</span>
                          </>
                        ) : (
                          <span className="muted-copy">
                            {draft.conversionMode === "percentage" ? "% → ₹ auto" : "₹ → % auto"}
                          </span>
                        )}
                      </span>
                    </div>
                  </div>
                )}

                <div
                  className="quote-margin-card vendor-dual-summary"
                  aria-label="Package vendor cost and conversion summary"
                >
                  <div className="quote-margin-row">
                    <span>
                      Vendor Cost ({formatVendorCurrency(breakdown.totalVendorCostLocal, activeCurrency)})
                    </span>
                    <strong>{formatCurrency(breakdown.totalVendorCostInr, "INR")}</strong>
                  </div>
                  {!isDomesticIndia && (
                    <div className="quote-margin-row">
                      <span>Conversion Amount ({computedConvPct}%)</span>
                      <strong>{formatCurrency(computedConvAmountInr, "INR")}</strong>
                    </div>
                  )}
                  <div className="quote-margin-row is-total">
                    <span>
                      {isDomesticIndia
                        ? "Total Vendor Expense"
                        : "Total Vendor Expense (incl. Conversion)"}
                    </span>
                    <strong>
                      {formatCurrency(
                        isDomesticIndia
                          ? breakdown.totalVendorCostInr
                          : (breakdown.totalWithConversionInr ?? breakdown.totalVendorCostInr),
                        "INR",
                      )}
                    </strong>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      )}
    </section>
  );
}
