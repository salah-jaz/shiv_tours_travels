import { useEffect, useState } from "react";
import type { PackageChargeKey } from "@/lib/travel-data";
import {
  calculateChargeSummary,
  formatCurrency,
  parseChargeInputs,
  type ChargeInputs,
} from "@/lib/travel-finance";

type ChargesTaxesSectionProps = {
  idPrefix: string;
  baseAmount: number;
  charges: ChargeInputs;
  onChange: (next: ChargeInputs) => void;
  title?: string;
};

type VariableChargeKey = "serviceCharge" | "gst" | "tcs" | "discount";
type ChargeInputMode = "flat" | "percent";

function roundPercent(val: number): number {
  return Math.round(val * 100) / 100;
}

/** Reusable Service Fee, Gateway Fee, GST, TCS, and Discount fields for Quote and Booking forms. */
export function ChargesTaxesSection({
  idPrefix,
  baseAmount,
  charges,
  onChange,
  title = "Charges, Taxes & Discount",
}: ChargesTaxesSectionProps) {
  const parsed = parseChargeInputs(charges);
  const summary = calculateChargeSummary(baseAmount, parsed);

  const [modes, setModes] = useState<Record<VariableChargeKey, ChargeInputMode>>({
    serviceCharge: "flat",
    gst: "flat",
    tcs: "flat",
    discount: "flat",
  });
  const [percentInputs, setPercentInputs] = useState<Record<VariableChargeKey, string>>({
    serviceCharge: "",
    gst: "",
    tcs: "",
    discount: "",
  });

  const taxableBase = Math.max(0, summary.baseAmount + summary.serviceCharge);
  const baseOnly = Math.max(0, summary.baseAmount);

  const getReferenceBase = (key: VariableChargeKey) =>
    key === "discount" || key === "serviceCharge" ? baseOnly : taxableBase;

  const updateField = (key: PackageChargeKey, value: string) => {
    onChange({
      ...charges,
      [key]: value,
    });
  };

  // Keep computed rupee amounts synced when baseAmount or serviceCharge changes while in % mode.
  useEffect(() => {
    let changed = false;
    const nextCharges = { ...charges };

    let nextServiceCharge = Math.max(0, Number(nextCharges.serviceCharge) || 0);
    if (modes.serviceCharge === "percent") {
      const pct = Math.max(0, Number(percentInputs.serviceCharge) || 0);
      const expectedAmt = pct > 0 && baseOnly > 0 ? Math.round((baseOnly * pct) / 100) : 0;
      const expectedStr = expectedAmt > 0 ? String(expectedAmt) : "";
      if (nextCharges.serviceCharge !== expectedStr) {
        nextCharges.serviceCharge = expectedStr;
        changed = true;
      }
      nextServiceCharge = expectedAmt;
    }

    const effectiveTaxableBase = Math.max(0, baseOnly + nextServiceCharge);
    const remainingKeys: Array<"gst" | "tcs" | "discount"> = ["gst", "tcs", "discount"];

    for (const key of remainingKeys) {
      if (modes[key] !== "percent") continue;
      const pct = Math.max(0, Number(percentInputs[key]) || 0);
      const refBase = key === "discount" ? baseOnly : effectiveTaxableBase;
      const expectedAmt = pct > 0 && refBase > 0 ? Math.round((refBase * pct) / 100) : 0;
      const expectedStr = expectedAmt > 0 ? String(expectedAmt) : "";
      if (nextCharges[key] !== expectedStr) {
        nextCharges[key] = expectedStr;
        changed = true;
      }
    }

    if (changed) {
      onChange(nextCharges);
    }
  }, [baseAmount, baseOnly, charges, modes, onChange, percentInputs, taxableBase]);

  const applyTaxPercent = (key: "gst" | "tcs", percent: number) => {
    const calculated = Math.round((taxableBase * percent) / 100);
    setPercentInputs((current) => ({
      ...current,
      [key]: calculated > 0 ? String(percent) : "",
    }));
    updateField(key, calculated > 0 ? String(calculated) : "");
  };

  const handleModeSwitch = (key: VariableChargeKey, nextMode: ChargeInputMode) => {
    if (modes[key] === nextMode) return;
    const refBase = getReferenceBase(key);
    const currentAmount = Math.max(0, Number(charges[key]) || 0);

    if (nextMode === "percent") {
      const derivedPct =
        currentAmount > 0 && refBase > 0 ? roundPercent((currentAmount / refBase) * 100) : 0;
      setPercentInputs((current) => ({
        ...current,
        [key]: derivedPct > 0 ? String(derivedPct) : "",
      }));
    }
    setModes((current) => ({ ...current, [key]: nextMode }));
  };

  const handleVariableInputChange = (key: VariableChargeKey, rawValue: string) => {
    const mode = modes[key];
    const refBase = getReferenceBase(key);

    if (mode === "percent") {
      setPercentInputs((current) => ({ ...current, [key]: rawValue }));
      const pct = Math.max(0, Number(rawValue) || 0);
      const computedAmt = pct > 0 && refBase > 0 ? Math.round((refBase * pct) / 100) : 0;
      updateField(key, computedAmt > 0 ? String(computedAmt) : "");
    } else {
      updateField(key, rawValue);
      const amt = Math.max(0, Number(rawValue) || 0);
      const derivedPct = amt > 0 && refBase > 0 ? roundPercent((amt / refBase) * 100) : 0;
      setPercentInputs((current) => ({
        ...current,
        [key]: derivedPct > 0 ? String(derivedPct) : "",
      }));
    }
  };

  const renderVariableChargeField = (
    key: VariableChargeKey,
    label: string,
    inputId: string,
    quickPercent?: number,
  ) => {
    const mode = modes[key];
    const refBase = getReferenceBase(key);
    const numericAmount = Math.max(0, Number(charges[key]) || 0);
    const displayPercent =
      mode === "percent"
        ? Math.max(0, Number(percentInputs[key]) || 0)
        : numericAmount > 0 && refBase > 0
          ? roundPercent((numericAmount / refBase) * 100)
          : 0;
    const inputValue = mode === "percent" ? percentInputs[key] : charges[key];

    return (
      <div className="field-block charge-compact-field" key={key}>
        <div className="field-label-row">
          <label className="field-label" htmlFor={inputId}>
            {label}
          </label>
          {quickPercent !== undefined && (
            <button
              type="button"
              className="inline-chip-btn"
              onClick={() => applyTaxPercent(key as "gst" | "tcs", quickPercent)}
              title={`Apply ${quickPercent}% ${label} on base price + service fee`}
            >
              {quickPercent}%
            </button>
          )}
        </div>

        <div className="charge-mode-input-wrap" data-mode={mode}>
          <input
            id={inputId}
            className="field-control charge-mode-input"
            type="number"
            min={0}
            step="any"
            placeholder="0"
            value={inputValue}
            onChange={(event) => handleVariableInputChange(key, event.target.value)}
          />
          <div
            className="charge-symbol-switch"
            role="group"
            aria-label={`${label} input mode`}
          >
            <button
              type="button"
              className="charge-symbol-btn"
              aria-label={`${label} percentage mode`}
              aria-pressed={mode === "percent"}
              data-active={mode === "percent"}
              onClick={() => handleModeSwitch(key, "percent")}
              title="Enter percentage (%)"
            >
              %
            </button>
            <button
              type="button"
              className="charge-symbol-btn"
              aria-label={`${label} flat amount mode`}
              aria-pressed={mode === "flat"}
              data-active={mode === "flat"}
              onClick={() => handleModeSwitch(key, "flat")}
              title="Enter flat amount (₹)"
            >
              ₹
            </button>
          </div>
        </div>

        <span className="charge-dual-readout" aria-live="polite">
          {numericAmount > 0 || displayPercent > 0 ? (
            <>
              <strong>{displayPercent}%</strong>
              <span aria-hidden="true">·</span>
              <span>{formatCurrency(numericAmount)}</span>
            </>
          ) : (
            <span className="muted-copy">
              {mode === "percent" ? "% → ₹ auto" : "₹ → % auto"}
            </span>
          )}
        </span>
      </div>
    );
  };

  return (
    <div className="lead-subpanel">
      <div className="field-label-row">
        <span className="lead-subpanel-label">{title}</span>
        {summary.hasAnyCharge && (
          <span className="muted-copy">Total {formatCurrency(summary.finalAmount)}</span>
        )}
      </div>

      <div className="lead-grid-2">
        {renderVariableChargeField("serviceCharge", "Service / Agency Fee", `${idPrefix}-service`)}

        <div className="field-block">
          <div className="field-label-row">
            <label className="field-label" htmlFor={`${idPrefix}-gateway`}>
              Payment Gateway / Card Fee
            </label>
          </div>
          <div className="money-input-wrap">
            <span aria-hidden="true">₹</span>
            <input
              id={`${idPrefix}-gateway`}
              className="field-control"
              type="number"
              min={0}
              placeholder="0"
              value={charges.gatewayFee}
              onChange={(event) => updateField("gatewayFee", event.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="lead-grid-3 charge-compact-grid">
        {renderVariableChargeField("gst", "GST", `${idPrefix}-gst`, 5)}
        {renderVariableChargeField("tcs", "TCS", `${idPrefix}-tcs`, 5)}
        {renderVariableChargeField("discount", "Discount", `${idPrefix}-discount`)}
      </div>
    </div>
  );
}
