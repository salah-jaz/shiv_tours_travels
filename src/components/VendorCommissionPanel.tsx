import {
  ArrowRight,
  Building2,
  Calculator,
  Check,
  Globe2,
  Mail,
  MapPin,
  Percent,
  Phone,
  RefreshCw,
  Trash2,
  Users,
  Wallet,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { CountrySelectField } from "@/components/CountrySelectField";
import { Button } from "@/components/ui/button";
import type {
  Lead,
  LeadVendorSelection,
  Vendor,
  VendorCommissionType,
  VendorRateOption,
} from "@/lib/travel-data";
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

type VendorCommissionPanelProps = {
  leads: Lead[];
  preferredLeadId?: string | undefined;
  vendors: Vendor[];
  customerName: string;
  onSaveVendorSelection: (
    leadId: string,
    selection: LeadVendorSelection | undefined,
    pax?: { adults: number; children: number },
  ) => void;
  onProceedToQuote?: (lead: Lead) => void;
  onNotify?: (message: string) => void;
};

export function VendorCommissionPanel({
  leads,
  preferredLeadId,
  vendors,
  customerName,
  onSaveVendorSelection,
  onProceedToQuote,
  onNotify,
}: VendorCommissionPanelProps) {
  const defaultLead = useMemo(() => {
    if (preferredLeadId) {
      const exact = leads.find((item) => item.id === preferredLeadId);
      if (exact) return exact;
    }
    return leads.find((item) => item.status !== "Won" && item.status !== "Lost") ?? leads[0];
  }, [leads, preferredLeadId]);

  const [selectedLeadId, setSelectedLeadId] = useState(defaultLead?.id ?? "");
  const activeLead =
    leads.find((item) => item.id === selectedLeadId) ?? defaultLead;

  const [country, setCountry] = useState(
    () => activeLead?.vendorSelection?.country || activeLead?.destination || "",
  );
  const [vendorId, setVendorId] = useState(
    () => activeLead?.vendorSelection?.vendorId ?? "",
  );
  const [rateOptionId, setRateOptionId] = useState(
    () => activeLead?.vendorSelection?.rateOptionId ?? "",
  );
  const [rateOptionName, setRateOptionName] = useState(
    () => activeLead?.vendorSelection?.rateOptionName ?? "",
  );
  const [commissionType, setCommissionType] = useState<VendorCommissionType>(
    () => activeLead?.vendorSelection?.commissionType ?? "percentage",
  );
  const [commissionValue, setCommissionValue] = useState<string>(() =>
    activeLead?.vendorSelection?.commissionValue !== undefined
      ? String(activeLead.vendorSelection.commissionValue)
      : "10",
  );
  const [exchangeRateInput, setExchangeRateInput] = useState<string>(() =>
    activeLead?.vendorSelection?.exchangeRate
      ? String(activeLead.vendorSelection.exchangeRate)
      : "",
  );
  const [previewAdults, setPreviewAdults] = useState<string>(() =>
    String(activeLead?.adults ?? Math.max(1, activeLead?.travellers || 1)),
  );
  const [previewChildren, setPreviewChildren] = useState<string>(() =>
    String(activeLead?.children ?? 0),
  );

  const initialVendorRates = useMemo(() => {
    if (
      activeLead?.vendorSelection &&
      activeLead.vendorSelection.vendorId === vendorId
    ) {
      return {
        adultRate: activeLead.vendorSelection.adultRate,
        childRate: activeLead.vendorSelection.childRate,
      };
    }
    const matched = vendors.find((item) => item.id === vendorId);
    if (matched) {
      const r = getVendorAdultChildRates(matched);
      return { adultRate: r.adultRate, childRate: r.childRate };
    }
    return { adultRate: 0, childRate: 0 };
  }, [activeLead?.vendorSelection, vendorId, vendors]);

  const [adultRateInput, setAdultRateInput] = useState<string>(() =>
    vendorId ? String(initialVendorRates.adultRate) : "",
  );
  const [childRateInput, setChildRateInput] = useState<string>(() =>
    vendorId ? String(initialVendorRates.childRate) : "",
  );

  // Sync local editor state when switching between leads in the customer journey
  useEffect(() => {
    if (!activeLead) return;
    const sel = activeLead.vendorSelection;
    setCountry(sel?.country || activeLead.destination || "");
    setVendorId(sel?.vendorId ?? "");
    setRateOptionId(sel?.rateOptionId ?? "");
    setRateOptionName(sel?.rateOptionName ?? "");
    setCommissionType(sel?.commissionType ?? "percentage");
    setCommissionValue(
      sel?.commissionValue !== undefined ? String(sel.commissionValue) : "10",
    );
    setExchangeRateInput(sel?.exchangeRate ? String(sel.exchangeRate) : "");
    setPreviewAdults(String(activeLead.adults ?? Math.max(1, activeLead.travellers || 1)));
    setPreviewChildren(String(activeLead.children ?? 0));
    if (sel?.vendorId) {
      setAdultRateInput(String(sel.adultRate));
      setChildRateInput(String(sel.childRate));
    } else {
      setAdultRateInput("");
      setChildRateInput("");
    }
  }, [activeLead?.id]);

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
    for (const lead of leads) {
      const clean = lead.destination.trim();
      if (clean && !unique.has(clean.toLowerCase())) {
        unique.set(clean.toLowerCase(), clean);
      }
    }
    if (country.trim() && !unique.has(country.trim().toLowerCase())) {
      unique.set(country.trim().toLowerCase(), country.trim());
    }
    return Array.from(unique.values()).sort((a, b) => a.localeCompare(b));
  }, [country, leads, vendors]);

  const countryVendors = useMemo(() => {
    if (!country.trim()) return [];
    return vendors.filter((vendor) => matchesVendorCountry(vendor, country));
  }, [country, vendors]);

  const selectedVendor = useMemo(() => {
    if (!vendorId) return undefined;
    return (
      countryVendors.find((item) => item.id === vendorId) ??
      vendors.find((item) => item.id === vendorId)
    );
  }, [countryVendors, vendorId, vendors]);

  const selectedVendorOptions = useMemo(
    () => (selectedVendor ? getVendorRateOptions(selectedVendor) : []),
    [selectedVendor],
  );

  const activeRateOption = useMemo(() => {
    if (selectedVendorOptions.length === 0) return undefined;
    return (
      (rateOptionId
        ? selectedVendorOptions.find((item) => item.id === rateOptionId)
        : undefined) ?? selectedVendorOptions[0]
    );
  }, [rateOptionId, selectedVendorOptions]);

  const selectedRates = useMemo(() => {
    if (selectedVendor) {
      const base = getVendorAdultChildRates(selectedVendor, activeRateOption?.id);
      const hasLeadOverride =
        activeLead?.vendorSelection && activeLead.vendorSelection.vendorId === selectedVendor.id;
      const leadAdult =
        adultRateInput !== ""
          ? Math.max(0, Number(adultRateInput) || 0)
          : hasLeadOverride
            ? activeLead.vendorSelection!.adultRate
            : base.adultRate;
      const leadChild =
        childRateInput !== ""
          ? Math.max(0, Number(childRateInput) || 0)
          : hasLeadOverride
            ? activeLead.vendorSelection!.childRate
            : base.childRate;
      return {
        adultRate: leadAdult,
        childRate: leadChild,
        masterAdultRate: base.adultRate,
        masterChildRate: base.childRate,
        sameChildRate: leadAdult === leadChild && base.sameChildRate,
        currency: selectedVendor.currency,
        vendorName: selectedVendor.name,
        vendorCompany: selectedVendor.company,
      };
    }
    if (activeLead?.vendorSelection && activeLead.vendorSelection.vendorId === vendorId) {
      const sel = activeLead.vendorSelection;
      const leadAdult =
        adultRateInput !== "" ? Math.max(0, Number(adultRateInput) || 0) : sel.adultRate;
      const leadChild =
        childRateInput !== "" ? Math.max(0, Number(childRateInput) || 0) : sel.childRate;
      return {
        adultRate: leadAdult,
        childRate: leadChild,
        masterAdultRate: sel.adultRate,
        masterChildRate: sel.childRate,
        sameChildRate: Boolean(sel.sameChildRate),
        currency: sel.currency,
        vendorName: sel.vendorName ?? "Selected Vendor",
        vendorCompany: sel.vendorCompany ?? "",
      };
    }
    return null;
  }, [activeLead?.vendorSelection, adultRateInput, childRateInput, selectedVendor, vendorId]);

  const activeCurrency = selectedRates?.currency ?? "INR";
  const reliableDefaultRate = getExchangeRateToInr(activeCurrency);
  const effectiveExchangeRate =
    Number(exchangeRateInput) > 0 ? Number(exchangeRateInput) : reliableDefaultRate;

  const adultsCount = Math.max(0, Number(previewAdults) || 0);
  const childrenCount = Math.max(0, Number(previewChildren) || 0);
  const numericCommissionValue = Math.max(0, Number(commissionValue) || 0);

  const breakdown = useMemo(() => {
    if (!selectedRates || !vendorId) return null;
    return calculateVendorPricingBreakdown({
      vendorId,
      vendorName: selectedRates.vendorName,
      vendorCompany: selectedRates.vendorCompany,
      ...(activeRateOption?.id ? { rateOptionId: activeRateOption.id } : {}),
      ...(activeRateOption?.packageName ? { rateOptionName: activeRateOption.packageName } : {}),
      country: country.trim() || selectedVendor?.country || "",
      currency: activeCurrency,
      exchangeRate: effectiveExchangeRate,
      adults: adultsCount,
      children: childrenCount,
      adultRate: selectedRates.adultRate,
      childRate: selectedRates.childRate,
      commissionType,
      commissionValue: numericCommissionValue,
    });
  }, [
    activeCurrency,
    adultsCount,
    childrenCount,
    commissionType,
    country,
    effectiveExchangeRate,
    numericCommissionValue,
    selectedRates,
    selectedVendor?.country,
    vendorId,
  ]);

  const persistSelection = (overrides?: {
    nextCountry?: string;
    nextVendor?: Vendor;
    nextType?: VendorCommissionType;
    nextValue?: number;
    nextRate?: number;
    adults?: number;
    children?: number;
    silent?: boolean;
  }) => {
    if (!activeLead) return;
    const targetVendor = overrides?.nextVendor ?? selectedVendor;
    const targetVendorId = targetVendor?.id ?? vendorId;
    if (!targetVendorId || !selectedRates) {
      if (!overrides?.silent) {
        onNotify?.("Select a vendor for this lead first");
      }
      return;
    }

    const baseRates = targetVendor
      ? getVendorAdultChildRates(targetVendor)
      : {
          adultRate: selectedRates.adultRate,
          childRate: selectedRates.childRate,
          sameChildRate: selectedRates.sameChildRate,
        };
    const isSwitchingVendor = Boolean(targetVendor && targetVendor.id !== vendorId);
    const effectiveAdultRate = isSwitchingVendor ? baseRates.adultRate : selectedRates.adultRate;
    const effectiveChildRate = isSwitchingVendor ? baseRates.childRate : selectedRates.childRate;
    const currency = targetVendor?.currency ?? selectedRates.currency;
    const rateToInr =
      overrides?.nextRate !== undefined
        ? overrides.nextRate
        : isSwitchingVendor
          ? getExchangeRateToInr(currency)
          : effectiveExchangeRate;

    const selection: LeadVendorSelection = {
      country: (overrides?.nextCountry ?? country).trim() || targetVendor?.country || activeLead.destination,
      vendorId: targetVendorId,
      vendorName: targetVendor?.name ?? selectedRates.vendorName,
      vendorCompany: targetVendor?.company ?? selectedRates.vendorCompany,
      ...(activeRateOption?.id || rateOptionId
        ? { rateOptionId: activeRateOption?.id || rateOptionId }
        : {}),
      ...(activeRateOption?.packageName || rateOptionName
        ? { rateOptionName: activeRateOption?.packageName || rateOptionName }
        : {}),
      currency,
      adultRate: effectiveAdultRate,
      childRate: effectiveChildRate,
      sameChildRate: effectiveAdultRate === effectiveChildRate && baseRates.sameChildRate,
      commissionType: overrides?.nextType ?? commissionType,
      commissionValue:
        overrides?.nextValue !== undefined ? overrides.nextValue : numericCommissionValue,
      exchangeRate: rateToInr,
      updatedAt: new Date().toISOString().slice(0, 10),
    };

    onSaveVendorSelection(activeLead.id, selection, {
      adults: overrides?.adults ?? adultsCount,
      children: overrides?.children ?? childrenCount,
    });
  };

  const handleSelectVendor = (vendor: Vendor) => {
    const nextCurrencyRate = getExchangeRateToInr(vendor.currency);
    const vendorOptions = getVendorRateOptions(vendor);
    const firstOption = vendorOptions[0];
    const rates = getVendorAdultChildRates(vendor, firstOption?.id);
    setVendorId(vendor.id);
    setRateOptionId(firstOption?.id ?? "");
    setRateOptionName(firstOption?.packageName ?? "");
    setExchangeRateInput(String(nextCurrencyRate));
    setAdultRateInput(String(rates.adultRate));
    setChildRateInput(String(rates.childRate));
    if (!country.trim()) {
      setCountry(vendor.country);
    }
    if (activeLead) {
      onSaveVendorSelection(
        activeLead.id,
        {
          country: country.trim() || vendor.country,
          vendorId: vendor.id,
          vendorName: vendor.name,
          vendorCompany: vendor.company,
          ...(firstOption?.id ? { rateOptionId: firstOption.id } : {}),
          ...(firstOption?.packageName ? { rateOptionName: firstOption.packageName } : {}),
          currency: vendor.currency,
          adultRate: rates.adultRate,
          childRate: rates.childRate,
          sameChildRate: rates.sameChildRate,
          commissionType,
          commissionValue: numericCommissionValue,
          exchangeRate: nextCurrencyRate,
          updatedAt: new Date().toISOString().slice(0, 10),
        },
        { adults: adultsCount, children: childrenCount },
      );
      onNotify?.(`Assigned ${vendor.company} (${vendor.currency}) to ${activeLead.id}`);
    }
  };

  const handleSelectRateOption = (option: VendorRateOption) => {
    if (!selectedVendor) return;
    const childRate = option.sameChildRate ? option.adultRate : option.childRate;
    setRateOptionId(option.id);
    setRateOptionName(option.packageName);
    setAdultRateInput(String(option.adultRate));
    setChildRateInput(String(childRate));
    if (activeLead) {
      onSaveVendorSelection(
        activeLead.id,
        {
          country: country.trim() || selectedVendor.country,
          vendorId: selectedVendor.id,
          vendorName: selectedVendor.name,
          vendorCompany: selectedVendor.company,
          rateOptionId: option.id,
          rateOptionName: option.packageName,
          currency: selectedVendor.currency,
          adultRate: option.adultRate,
          childRate,
          sameChildRate: Boolean(option.sameChildRate),
          commissionType,
          commissionValue: numericCommissionValue,
          exchangeRate: effectiveExchangeRate,
          updatedAt: new Date().toISOString().slice(0, 10),
        },
        { adults: adultsCount, children: childrenCount },
      );
    }
  };

  const handleClearVendor = () => {
    if (!activeLead) return;
    setVendorId("");
    setRateOptionId("");
    setRateOptionName("");
    setExchangeRateInput("");
    setAdultRateInput("");
    setChildRateInput("");
    onSaveVendorSelection(activeLead.id, undefined);
    onNotify?.(`Cleared vendor assignment for ${activeLead.id}`);
  };

  if (!activeLead) {
    return (
      <div className="journey-panel" aria-label={`Vendor & Commission for ${customerName}`}>
        <div className="journey-empty-card">
          <p className="muted-copy">
            No lead enquiry is linked to {customerName} yet. Create a lead first to assign a destination vendor and commission.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className="journey-panel vendor-commission-panel"
      aria-label={`Vendor & Commission for ${customerName}`}
    >
      <div className="journey-panel-head">
        <div>
          <span className="eyebrow">Step 2 · Vendor &amp; Commission</span>
          <h2>
            Vendor &amp; Commission · {activeLead.id}
          </h2>
          <p className="muted-copy">
            Select destination country, assign a registered DMC vendor, and configure local-currency commission with automatic INR conversion.
          </p>
        </div>
        <div className="row-actions">
          {vendorId && (
            <Button type="button" variant="outline" size="sm" onClick={handleClearVendor}>
              <Trash2 size={13} /> Clear Vendor
            </Button>
          )}
          {onProceedToQuote && (
            <Button
              type="button"
              className="button-hero"
              size="sm"
              onClick={() => {
                if (vendorId && selectedRates) {
                  persistSelection({ silent: true });
                }
                onProceedToQuote(activeLead);
              }}
            >
              <span>Create Quote</span>
              <ArrowRight size={14} />
            </Button>
          )}
        </div>
      </div>

      {leads.length > 1 && (
        <div className="vendor-lead-picker" role="group" aria-label="Select lead for vendor assignment">
          {leads.map((item) => (
            <button
              key={item.id}
              type="button"
              className="quick-client-chip"
              data-active={activeLead.id === item.id}
              onClick={() => setSelectedLeadId(item.id)}
            >
              {item.id} · {item.destination}
              {item.vendorSelection?.vendorCompany ? ` (${item.vendorSelection.vendorCompany})` : ""}
            </button>
          ))}
        </div>
      )}

      <div className="vendor-comm-grid">
        <div className="vendor-comm-left">
          <section className="client-section-card" aria-label="Destination country and vendors">
            <div className="client-section-head">
              <div className="client-section-title">
                <span className="client-section-icon" aria-hidden="true">
                  <Globe2 size={15} />
                </span>
                <div>
                  <h4>1. Destination Country &amp; Registered Vendors</h4>
                  <p className="muted-copy">
                    Pick destination country to list all contracted local DMCs
                  </p>
                </div>
              </div>
              <span className="leads-kanban-col-count">{countryVendors.length}</span>
            </div>

            <div className="lead-grid-2">
              <CountrySelectField
                label="Destination Country"
                ariaLabel="Destination Country"
                countries={countryOptions}
                value={country}
                onChangeValue={(nextCountry) => {
                  setCountry(nextCountry);
                  const stillMatches =
                    selectedVendor && matchesVendorCountry(selectedVendor, nextCountry);
                  if (!stillMatches) {
                    setVendorId("");
                    setExchangeRateInput("");
                  }
                }}
                placeholder="Search or select destination country..."
              />

              <label className="field-label">
                Lead Destination Reference
                <input
                  className="field-control"
                  readOnly
                  value={`${activeLead.destination} · ${adultsCount} Adult${adultsCount === 1 ? "" : "s"}${childrenCount > 0 ? `, ${childrenCount} Child${childrenCount === 1 ? "" : "ren"}` : ""}`}
                />
              </label>
            </div>

            {!country.trim() ? (
              <div className="record-empty-inline">
                <p className="muted-copy">Select a destination country above to view registered vendors.</p>
              </div>
            ) : countryVendors.length === 0 ? (
              <div className="record-empty-inline">
                <p className="muted-copy">
                  No vendors registered under <strong>{country}</strong> yet. Add a vendor in the Vendors module for {country}.
                </p>
              </div>
            ) : (
              <div className="vendor-country-list" role="listbox" aria-label={`Vendors in ${country}`}>
                {countryVendors.map((vendor) => {
                  const rates = getVendorAdultChildRates(vendor);
                  const isSelected = vendor.id === vendorId;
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

                      <div className="vendor-select-rates">
                        <div>
                          <span className="price-caption">Adult Rate</span>
                          <strong>
                            {formatVendorCurrency(rates.adultRate, vendor.currency)}
                            {isForeign && rates.adultRate > 0 && (
                              <small className="vendor-inr-sub">
                                {" "}
                                (≈ {formatCurrency(convertCurrencyToInr(rates.adultRate, vendor.currency), "INR")})
                              </small>
                            )}
                          </strong>
                        </div>
                        <div>
                          <span className="price-caption">Child Rate</span>
                          <strong>
                            {formatVendorCurrency(rates.childRate, vendor.currency)}
                            {rates.sameChildRate ? " (Same)" : ""}
                            {isForeign && rates.childRate > 0 && (
                              <small className="vendor-inr-sub">
                                {" "}
                                (≈ {formatCurrency(convertCurrencyToInr(rates.childRate, vendor.currency), "INR")})
                              </small>
                            )}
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
          </section>
        </div>

        <div className="vendor-comm-right">
          <section className="client-section-card" aria-label="Vendor rates and commission">
            <div className="client-section-head">
              <div className="client-section-title">
                <span className="client-section-icon" aria-hidden="true">
                  <Calculator size={15} />
                </span>
                <div>
                  <h4>2. Selected Vendor Rates &amp; Company Commission</h4>
                  <p className="muted-copy">
                    {selectedRates
                      ? `${selectedRates.vendorCompany || selectedRates.vendorName} · ${activeCurrency}`
                      : "Select a vendor on the left to configure company commission"}
                  </p>
                </div>
              </div>
              {selectedRates && (
                <span className="lead-pax-pill">
                  1 {activeCurrency} = ₹{effectiveExchangeRate}
                </span>
              )}
            </div>

            {!selectedRates || !breakdown ? (
              <div className="record-empty-inline">
                <Building2 size={18} />
                <p className="muted-copy">
                  Choose a vendor from the country list to fetch Adult &amp; Child rates and calculate commission in {activeLead.destination || "local"} currency and INR.
                </p>
              </div>
            ) : (
              <div className="vendor-comm-form-stack">
                {selectedVendor && selectedVendorOptions.length > 1 && (
                  <div className="vendor-comm-controls">
                    <span className="field-label">Package Rate Option</span>
                    <div
                      className="vendor-services-picker"
                      role="radiogroup"
                      aria-label="Lead Vendor Package Options"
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
                                ? ""
                                : ` / ${formatVendorCurrency(opt.childRate, selectedVendor.currency)}`}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="lead-grid-2" aria-label="Fetched vendor rates">
                  <label className="field-label">
                    <span>
                      Adult Rate ({activeCurrency}) · This Lead Only
                    </span>
                    <input
                      aria-label={`Lead Adult Rate (${activeCurrency})`}
                      className="field-control"
                      type="number"
                      min={0}
                      step="any"
                      value={adultRateInput}
                      onChange={(event) => setAdultRateInput(event.target.value)}
                    />
                    {activeCurrency !== "INR" && (
                      <small className="vendor-inr-sub">
                        ≈ {formatCurrency(convertCurrencyToInr(selectedRates.adultRate, activeCurrency, effectiveExchangeRate), "INR")}
                        {selectedRates.adultRate !== selectedRates.masterAdultRate
                          ? ` · Master: ${formatVendorCurrency(selectedRates.masterAdultRate, activeCurrency)}`
                          : ""}
                      </small>
                    )}
                  </label>
                  <label className="field-label">
                    <span>
                      Child Rate ({activeCurrency}) · This Lead Only
                    </span>
                    <input
                      aria-label={`Lead Child Rate (${activeCurrency})`}
                      className="field-control"
                      type="number"
                      min={0}
                      step="any"
                      value={childRateInput}
                      onChange={(event) => setChildRateInput(event.target.value)}
                    />
                    {activeCurrency !== "INR" && (
                      <small className="vendor-inr-sub">
                        ≈ {formatCurrency(convertCurrencyToInr(selectedRates.childRate, activeCurrency, effectiveExchangeRate), "INR")}
                        {selectedRates.childRate !== selectedRates.masterChildRate
                          ? ` · Master: ${formatVendorCurrency(selectedRates.masterChildRate, activeCurrency)}`
                          : ""}
                      </small>
                    )}
                  </label>
                </div>
                {(selectedRates.adultRate !== selectedRates.masterAdultRate ||
                  selectedRates.childRate !== selectedRates.masterChildRate) && (
                  <div className="vendor-comm-actions">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setAdultRateInput(String(selectedRates.masterAdultRate));
                        setChildRateInput(String(selectedRates.masterChildRate));
                      }}
                    >
                      <RefreshCw size={12} /> Reset to master vendor rate
                    </Button>
                  </div>
                )}

                <div className="lead-grid-2">
                  <label className="field-label">
                    <span>
                      <Users size={12} /> Adults
                    </span>
                    <input
                      className="field-control"
                      type="number"
                      min={0}
                      max={50}
                      value={previewAdults}
                      onChange={(event) => setPreviewAdults(event.target.value)}
                    />
                  </label>
                  <label className="field-label">
                    <span>
                      <Users size={12} /> Children
                    </span>
                    <input
                      className="field-control"
                      type="number"
                      min={0}
                      max={50}
                      value={previewChildren}
                      onChange={(event) => setPreviewChildren(event.target.value)}
                    />
                  </label>
                </div>

                {(() => {
                  const totalCost = breakdown.totalVendorCostLocal;
                  const computedPct =
                    commissionType === "percentage"
                      ? numericCommissionValue
                      : totalCost > 0
                        ? Math.round((breakdown.commissionLocal / totalCost) * 10000) / 100
                        : 0;
                  const computedPctDisplay =
                    commissionType === "percentage" ? commissionValue : String(computedPct);
                  const computedFlatDisplay =
                    commissionType === "flat"
                      ? commissionValue
                      : String(breakdown.commissionLocal);

                  return (
                    <>
                      <div className="vendor-comm-controls">
                        <span className="field-label">Company Commission Type</span>
                        <div className="vendor-comm-type-switch" role="group" aria-label="Commission type">
                          <button
                            type="button"
                            className="leads-stage-pill"
                            data-active={commissionType === "percentage"}
                            onClick={() => {
                              if (commissionType !== "percentage") {
                                setCommissionType("percentage");
                                setCommissionValue(String(computedPct));
                              }
                            }}
                          >
                            <Percent size={12} />
                            <span>Percentage (%)</span>
                          </button>
                          <button
                            type="button"
                            className="leads-stage-pill"
                            data-active={commissionType === "flat"}
                            onClick={() => {
                              if (commissionType !== "flat") {
                                setCommissionType("flat");
                                setCommissionValue(String(breakdown.commissionLocal));
                              }
                            }}
                          >
                            <Wallet size={12} />
                            <span>Flat Amount ({activeCurrency})</span>
                          </button>
                        </div>
                      </div>

                      <div className="lead-grid-3">
                        <label className="field-label">
                          Company Commission (%)
                          <input
                            aria-label="Company Commission (%)"
                            className="field-control"
                            type="number"
                            min={0}
                            step="any"
                            value={computedPctDisplay}
                            onChange={(event) => {
                              setCommissionType("percentage");
                              setCommissionValue(event.target.value);
                            }}
                          />
                          <small className="vendor-inr-sub">
                            = {formatVendorCurrency(breakdown.commissionLocal, activeCurrency)}
                          </small>
                        </label>
                        <label className="field-label">
                          {`Company Commission Amount (${activeCurrency})`}
                          <input
                            aria-label={`Company Commission Amount (${activeCurrency})`}
                            className="field-control"
                            type="number"
                            min={0}
                            step="any"
                            value={computedFlatDisplay}
                            onChange={(event) => {
                              setCommissionType("flat");
                              setCommissionValue(event.target.value);
                            }}
                          />
                          <small className="vendor-inr-sub">
                            {computedPct}%{activeCurrency !== "INR" ? ` · ${formatCurrency(breakdown.commissionInr, "INR")}` : ""}
                          </small>
                        </label>
                        <label className="field-label">
                          <span>
                            FX Rate (1 {activeCurrency} → INR)
                          </span>
                          <div className="vendor-fx-input-row">
                            <input
                              className="field-control"
                              type="number"
                              min={0.0001}
                              step="any"
                              value={exchangeRateInput}
                              placeholder={String(reliableDefaultRate)}
                              onChange={(event) => setExchangeRateInput(event.target.value)}
                            />
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              title="Reset to reference FX rate"
                              aria-label="Reset exchange rate"
                              onClick={() => setExchangeRateInput(String(reliableDefaultRate))}
                            >
                              <RefreshCw size={13} />
                            </Button>
                          </div>
                        </label>
                      </div>
                    </>
                  );
                })()}

                <div className="quote-margin-card vendor-dual-summary" aria-label="Vendor cost and INR conversion summary">
                  <div className="quote-margin-row">
                    <span>
                      Adult Charges ({breakdown.adults} ×{" "}
                      {formatVendorCurrency(breakdown.adultRate, activeCurrency)})
                    </span>
                    <strong>
                      {formatVendorCurrency(breakdown.adultCostLocal, activeCurrency)}
                      {activeCurrency !== "INR" && (
                        <small className="vendor-inr-sub">
                          {" "}
                          · {formatCurrency(breakdown.adultCostInr, "INR")}
                        </small>
                      )}
                    </strong>
                  </div>
                  <div className="quote-margin-row">
                    <span>
                      Child Charges ({breakdown.children} ×{" "}
                      {formatVendorCurrency(breakdown.childRate, activeCurrency)})
                    </span>
                    <strong>
                      {formatVendorCurrency(breakdown.childCostLocal, activeCurrency)}
                      {activeCurrency !== "INR" && (
                        <small className="vendor-inr-sub">
                          {" "}
                          · {formatCurrency(breakdown.childCostInr, "INR")}
                        </small>
                      )}
                    </strong>
                  </div>
                  <div className="quote-margin-row">
                    <span>Total Vendor Cost ({activeCurrency})</span>
                    <strong>
                      {formatVendorCurrency(breakdown.totalVendorCostLocal, activeCurrency)}
                      {activeCurrency !== "INR" && (
                        <small className="vendor-inr-sub">
                          {" "}
                          · {formatCurrency(breakdown.totalVendorCostInr, "INR")}
                        </small>
                      )}
                    </strong>
                  </div>
                  <div className="quote-margin-row">
                    <span>
                      Company Commission (
                      {breakdown.totalVendorCostLocal > 0
                        ? `${
                            commissionType === "percentage"
                              ? breakdown.commissionValue
                              : Math.round(
                                  (breakdown.commissionLocal / breakdown.totalVendorCostLocal) *
                                    10000,
                                ) / 100
                          }% · `
                        : ""}
                      {formatVendorCurrency(breakdown.commissionLocal, activeCurrency)})
                    </span>
                    <strong>
                      {formatVendorCurrency(breakdown.commissionLocal, activeCurrency)}
                      {activeCurrency !== "INR" && (
                        <small className="vendor-inr-sub">
                          {" "}
                          · {formatCurrency(breakdown.commissionInr, "INR")}
                        </small>
                      )}
                    </strong>
                  </div>
                  <div className="quote-margin-row is-total">
                    <span>Total Quote Value ({activeCurrency})</span>
                    <strong>
                      {formatVendorCurrency(
                        breakdown.totalWithCommissionLocal ??
                          breakdown.totalVendorCostLocal + breakdown.commissionLocal,
                        activeCurrency,
                      )}
                    </strong>
                  </div>
                  <div className="quote-margin-row is-total">
                    <span>INR Equivalent (Vendor + Company Commission)</span>
                    <strong>
                      {formatCurrency(
                        breakdown.totalWithCommissionInr ??
                          breakdown.totalVendorCostInr + breakdown.commissionInr,
                        "INR",
                      )}
                    </strong>
                  </div>
                </div>

                <div className="vendor-comm-actions">
                  <Button
                    type="button"
                    className="button-hero"
                    onClick={() => {
                      persistSelection();
                      onNotify?.(
                        `Saved vendor & commission for ${activeLead.id} (${formatVendorCurrency(breakdown.totalVendorCostLocal, activeCurrency)} · ${formatCurrency(breakdown.totalVendorCostInr, "INR")})`,
                      );
                    }}
                  >
                    <Check size={14} /> Save Vendor &amp; Commission
                  </Button>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
