import {
  AlignCenter,
  AlignLeft,
  Bold,
  Building2,
  Check,
  FileText,
  ImagePlus,
  Italic,
  Landmark,
  List,
  ListOrdered,
  Phone,
  RotateCcw,
  Save,
  Settings as SettingsIcon,
  Trash2,
  Underline,
} from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type FormEvent,
} from "react";

import { PackageFormSection, PackageFormSummary } from "@/components/PackageThemePrimitives";
import { Button } from "@/components/ui/button";
import {
  createDefaultAgencySettings,
  DEFAULT_TERMS_AND_CONDITIONS_HTML,
  sanitizeRichHtml,
  type AgencySettings,
} from "@/lib/agency-settings";
import { VENDOR_CURRENCY_OPTIONS } from "@/lib/vendor-pricing";

type SettingsModuleProps = {
  settings: AgencySettings;
  onSaveSettings: (next: AgencySettings) => void;
  onNotify?: (message: string) => void;
};

export function SettingsModule({
  settings,
  onSaveSettings,
  onNotify,
}: SettingsModuleProps) {
  const [draft, setDraft] = useState<AgencySettings>(settings);
  const [isDirty, setIsDirty] = useState(false);
  const editorRef = useRef<HTMLDivElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDraft(settings);
    setIsDirty(false);
    if (editorRef.current && editorRef.current.innerHTML !== settings.termsAndConditionsHtml) {
      editorRef.current.innerHTML = settings.termsAndConditionsHtml;
    }
  }, [settings]);

  useEffect(() => {
    if (editorRef.current && !editorRef.current.innerHTML && draft.termsAndConditionsHtml) {
      editorRef.current.innerHTML = draft.termsAndConditionsHtml;
    }
  }, [draft.termsAndConditionsHtml]);

  const updateField = <K extends keyof AgencySettings>(key: K, value: AgencySettings[K]) => {
    setDraft((current) => ({ ...current, [key]: value }));
    setIsDirty(true);
  };

  const handleLogoUpload = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      onNotify?.("Please choose a logo image smaller than 2 MB");
      event.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        updateField("logoDataUrl", reader.result);
      }
    };
    reader.readAsDataURL(file);
    event.target.value = "";
  };

  const syncEditorToDraft = () => {
    if (!editorRef.current) return;
    const html = editorRef.current.innerHTML;
    setDraft((current) => ({ ...current, termsAndConditionsHtml: html }));
    setIsDirty(true);
  };

  const applyFormatCommand = (command: string, value?: string) => {
    if (!editorRef.current) return;
    editorRef.current.focus();
    if (typeof document.execCommand === "function") {
      document.execCommand(command, false, value);
    }
    syncEditorToDraft();
  };

  const handleTermsPaste = (event: ClipboardEvent<HTMLDivElement>) => {
    const clipboard = event.clipboardData;
    if (!clipboard) return;

    const pastedHtml = clipboard.getData("text/html");
    const pastedText = clipboard.getData("text/plain");

    if (!pastedHtml && !pastedText) return;
    event.preventDefault();

    let htmlToInsert = "";
    if (pastedHtml) {
      htmlToInsert = sanitizeRichHtml(pastedHtml);
    } else {
      const escaped = pastedText
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
      htmlToInsert = escaped
        .split(/\r?\n\r?\n/)
        .map((para) => `<p>${para.replace(/\r?\n/g, "<br>")}</p>`)
        .join("");
    }

    const editor = editorRef.current;
    if (!editor) return;
    editor.focus();

    let inserted = false;
    if (typeof document.execCommand === "function") {
      try {
        inserted = document.execCommand("insertHTML", false, htmlToInsert);
      } catch {
        inserted = false;
      }
    }

    if (!inserted) {
      const selection = window.getSelection();
      if (selection && selection.rangeCount > 0 && editor.contains(selection.anchorNode)) {
        const range = selection.getRangeAt(0);
        range.deleteContents();
        const fragment = range.createContextualFragment(htmlToInsert);
        range.insertNode(fragment);
        range.collapse(false);
      } else {
        editor.innerHTML = `${editor.innerHTML}${htmlToInsert}`;
      }
    }

    syncEditorToDraft();
  };

  const handleResetTerms = () => {
    if (editorRef.current) {
      editorRef.current.innerHTML = DEFAULT_TERMS_AND_CONDITIONS_HTML;
    }
    updateField("termsAndConditionsHtml", DEFAULT_TERMS_AND_CONDITIONS_HTML);
  };

  const handleResetAll = () => {
    const defaults = createDefaultAgencySettings();
    setDraft(defaults);
    if (editorRef.current) {
      editorRef.current.innerHTML = defaults.termsAndConditionsHtml;
    }
    setIsDirty(true);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const latestHtml = editorRef.current
      ? editorRef.current.innerHTML
      : draft.termsAndConditionsHtml;
    const savedPayload: AgencySettings = {
      ...draft,
      companyName: draft.companyName.trim() || "Shiv Travels and Holidays",
      brandShortName: draft.brandShortName.trim() || "SHIV",
      termsAndConditionsHtml: sanitizeRichHtml(latestHtml),
    };
    onSaveSettings(savedPayload);
    setIsDirty(false);
    onNotify?.("Settings saved — print templates updated");
  };

  return (
    <div className="quotes-workspace settings-workspace">
      <section
        className="leads-hero leads-hero-compact settings-hero"
        aria-label="Settings command header"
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
              <h1>Settings</h1>
              <span className="leads-hero-count-pill">
                <SettingsIcon size={12} /> Agency Profile &amp; Quote Print Terms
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
                onClick={handleResetAll}
              >
                <RotateCcw size={14} />
                <span>Reset Defaults</span>
              </Button>
              <Button
                type="submit"
                form="agency-settings-form"
                size="sm"
                className="button-hero leads-hero-add"
              >
                <Save size={14} />
                <span>{isDirty ? "Save Settings" : "Saved"}</span>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <form
        id="agency-settings-form"
        className="modal-form-grid lead-adv-form package-form-stack settings-form-shell"
        onSubmit={handleSubmit}
      >
        <PackageFormSummary
          ariaLabel="Agency settings preview"
          kicker="Brand & Print Configuration"
          title={draft.companyName.trim() || "Shiv Travels and Holidays"}
          meta={[draft.phone, draft.email, draft.city, draft.gstin ? `GSTIN ${draft.gstin}` : ""]
            .filter(Boolean)
            .join(" · ")}
          statusText={isDirty ? "Unsaved changes" : "Synced"}
          statusActive={!isDirty}
          metricLabel="Default Currency"
          metricValue={`${draft.defaultCurrency} · ${draft.quoteValidityDays || "7"}d Quote Validity`}
        />

        <div className="lead-form-layout">
          <div className="lead-form-col">
            <PackageFormSection
              step={1}
              icon={<Building2 size={13} />}
              title="Company Identity & Logo"
              subtitle="Business name, monogram, tagline, and brand logo for printouts & brochures"
            >
              <div className="lead-grid-3">
                <label className="field-label">
                  Company Name
                  <input
                    className="field-control"
                    required
                    value={draft.companyName}
                    onChange={(event) => updateField("companyName", event.target.value)}
                    placeholder="e.g. Shiv Travels and Holidays"
                  />
                </label>
                <label className="field-label">
                  Short Brand / Monogram
                  <input
                    className="field-control"
                    value={draft.brandShortName}
                    onChange={(event) => updateField("brandShortName", event.target.value)}
                    placeholder="e.g. SHIV"
                  />
                </label>
                <label className="field-label">
                  Brand Tagline
                  <input
                    className="field-control"
                    value={draft.tagline}
                    onChange={(event) => updateField("tagline", event.target.value)}
                    placeholder="TRAVEL • EXPLORE • DISCOVER"
                  />
                </label>
              </div>

              <div className="settings-logo-row">
                <div className="settings-logo-preview" aria-label="Company logo preview">
                  {draft.logoDataUrl ? (
                    <img src={draft.logoDataUrl} alt={draft.companyName || "Company logo"} />
                  ) : (
                    <span>{draft.brandShortName.trim() || "LOGO"}</span>
                  )}
                </div>
                <div className="settings-logo-controls">
                  <label className="field-label">
                    Logo Image URL or Upload
                    <input
                      className="field-control"
                      value={draft.logoDataUrl}
                      onChange={(event) => updateField("logoDataUrl", event.target.value)}
                      placeholder="Paste image URL or upload PNG / JPG / SVG"
                    />
                  </label>
                  <div className="settings-logo-actions">
                    <input
                      ref={logoInputRef}
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      aria-label="Upload company logo"
                      onChange={handleLogoUpload}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => logoInputRef.current?.click()}
                    >
                      <ImagePlus size={14} /> Upload Logo
                    </Button>
                    {draft.logoDataUrl && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => updateField("logoDataUrl", "")}
                      >
                        <Trash2 size={14} /> Remove Logo
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </PackageFormSection>

            <PackageFormSection
              step={2}
              icon={<Phone size={13} />}
              title="Contact & Office Details"
              subtitle="Phone numbers, email, website, and registered office address"
            >
              <div className="lead-grid-3">
                <label className="field-label">
                  Primary Phone
                  <input
                    className="field-control"
                    type="tel"
                    value={draft.phone}
                    onChange={(event) => updateField("phone", event.target.value)}
                    placeholder="+91 98..."
                  />
                </label>
                <label className="field-label">
                  Alternate Phone
                  <input
                    className="field-control"
                    type="tel"
                    value={draft.altPhone}
                    onChange={(event) => updateField("altPhone", event.target.value)}
                    placeholder="Optional support line"
                  />
                </label>
                <label className="field-label">
                  WhatsApp Number
                  <input
                    className="field-control"
                    type="tel"
                    value={draft.whatsapp}
                    onChange={(event) => updateField("whatsapp", event.target.value)}
                    placeholder="+91 ..."
                  />
                </label>
              </div>

              <div className="lead-grid-2">
                <label className="field-label">
                  Official Email
                  <input
                    className="field-control"
                    type="email"
                    value={draft.email}
                    onChange={(event) => updateField("email", event.target.value)}
                    placeholder="hello@shivtravels.com"
                  />
                </label>
                <label className="field-label">
                  Website
                  <input
                    className="field-control"
                    value={draft.website}
                    onChange={(event) => updateField("website", event.target.value)}
                    placeholder="www.shivtravels.com"
                  />
                </label>
              </div>

              <label className="field-label">
                Office Address
                <textarea
                  className="field-control"
                  rows={2}
                  value={draft.address}
                  onChange={(event) => updateField("address", event.target.value)}
                  placeholder="Building, street, landmark..."
                />
              </label>

              <div className="lead-grid-4">
                <label className="field-label">
                  City
                  <input
                    className="field-control"
                    value={draft.city}
                    onChange={(event) => updateField("city", event.target.value)}
                    placeholder="e.g. Tirunelveli"
                  />
                </label>
                <label className="field-label">
                  State
                  <input
                    className="field-control"
                    value={draft.state}
                    onChange={(event) => updateField("state", event.target.value)}
                    placeholder="e.g. Tamil Nadu"
                  />
                </label>
                <label className="field-label">
                  Pincode / ZIP
                  <input
                    className="field-control"
                    value={draft.pincode}
                    onChange={(event) => updateField("pincode", event.target.value)}
                    placeholder="e.g. 627001"
                  />
                </label>
                <label className="field-label">
                  Country
                  <input
                    className="field-control"
                    value={draft.country}
                    onChange={(event) => updateField("country", event.target.value)}
                    placeholder="India"
                  />
                </label>
              </div>
            </PackageFormSection>

            <PackageFormSection
              step={3}
              icon={<Landmark size={13} />}
              title="Tax, Registration & Bank Details"
              subtitle="GSTIN, PAN, quote defaults, and payment settlement details"
            >
              <div className="lead-grid-3">
                <label className="field-label">
                  GSTIN
                  <input
                    className="field-control"
                    value={draft.gstin}
                    onChange={(event) => updateField("gstin", event.target.value.toUpperCase())}
                    placeholder="e.g. 33ABCDE1234F1Z5"
                  />
                </label>
                <label className="field-label">
                  PAN Number
                  <input
                    className="field-control"
                    value={draft.pan}
                    onChange={(event) => updateField("pan", event.target.value.toUpperCase())}
                    placeholder="e.g. ABCDE1234F"
                  />
                </label>
                <label className="field-label">
                  IATA / License No.
                  <input
                    className="field-control"
                    value={draft.iataCode}
                    onChange={(event) => updateField("iataCode", event.target.value)}
                    placeholder="Optional accreditation ID"
                  />
                </label>
              </div>

              <div className="lead-grid-3">
                <label className="field-label">
                  Default Currency
                  <select
                    className="field-control"
                    value={draft.defaultCurrency}
                    onChange={(event) => updateField("defaultCurrency", event.target.value)}
                  >
                    {VENDOR_CURRENCY_OPTIONS.map((curr) => (
                      <option key={curr} value={curr}>
                        {curr}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field-label">
                  Quote Validity (Days)
                  <input
                    className="field-control"
                    type="number"
                    min={1}
                    max={180}
                    value={draft.quoteValidityDays}
                    onChange={(event) => updateField("quoteValidityDays", event.target.value)}
                    placeholder="7"
                  />
                </label>
                <label className="field-label">
                  Print Footer Note
                  <input
                    className="field-control"
                    value={draft.footerNote}
                    onChange={(event) => updateField("footerNote", event.target.value)}
                    placeholder="Thank you for choosing us!"
                  />
                </label>
              </div>

              <div className="lead-grid-3">
                <label className="field-label">
                  Bank Name
                  <input
                    className="field-control"
                    value={draft.bankName}
                    onChange={(event) => updateField("bankName", event.target.value)}
                    placeholder="e.g. HDFC Bank"
                  />
                </label>
                <label className="field-label">
                  Account Holder
                  <input
                    className="field-control"
                    value={draft.accountHolder}
                    onChange={(event) => updateField("accountHolder", event.target.value)}
                    placeholder="Shiv Travels and Holidays"
                  />
                </label>
                <label className="field-label">
                  Account Number
                  <input
                    className="field-control"
                    value={draft.accountNumber}
                    onChange={(event) => updateField("accountNumber", event.target.value)}
                    placeholder="Bank A/C number"
                  />
                </label>
              </div>

              <div className="lead-grid-2">
                <label className="field-label">
                  IFSC / SWIFT Code
                  <input
                    className="field-control"
                    value={draft.ifscCode}
                    onChange={(event) => updateField("ifscCode", event.target.value.toUpperCase())}
                    placeholder="e.g. HDFC0001234"
                  />
                </label>
                <label className="field-label">
                  UPI ID
                  <input
                    className="field-control"
                    value={draft.upiId}
                    onChange={(event) => updateField("upiId", event.target.value)}
                    placeholder="e.g. shivtravels@hdfcbank"
                  />
                </label>
              </div>
            </PackageFormSection>
          </div>

          <div className="lead-form-col lead-form-aside">
            <PackageFormSection
              step={4}
              icon={<FileText size={13} />}
              title="Terms & Conditions (Quote Print)"
              subtitle="Shown on the Terms & Conditions page when printing a Quote or Package. Pasted fonts, colors & styles are preserved as-is."
              rightSlot={
                <Button type="button" variant="ghost" size="sm" onClick={handleResetTerms}>
                  <RotateCcw size={12} /> Default Terms
                </Button>
              }
            >
              <div
                className="settings-richtext-toolbar"
                role="toolbar"
                aria-label="Terms and Conditions formatting"
              >
                <button
                  type="button"
                  className="settings-rt-btn"
                  title="Bold"
                  aria-label="Bold"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => applyFormatCommand("bold")}
                >
                  <Bold size={13} />
                </button>
                <button
                  type="button"
                  className="settings-rt-btn"
                  title="Italic"
                  aria-label="Italic"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => applyFormatCommand("italic")}
                >
                  <Italic size={13} />
                </button>
                <button
                  type="button"
                  className="settings-rt-btn"
                  title="Underline"
                  aria-label="Underline"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => applyFormatCommand("underline")}
                >
                  <Underline size={13} />
                </button>
                <span className="settings-rt-sep" aria-hidden="true" />
                <button
                  type="button"
                  className="settings-rt-btn"
                  title="Numbered List"
                  aria-label="Numbered List"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => applyFormatCommand("insertOrderedList")}
                >
                  <ListOrdered size={13} />
                </button>
                <button
                  type="button"
                  className="settings-rt-btn"
                  title="Bullet List"
                  aria-label="Bullet List"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => applyFormatCommand("insertUnorderedList")}
                >
                  <List size={13} />
                </button>
                <span className="settings-rt-sep" aria-hidden="true" />
                <button
                  type="button"
                  className="settings-rt-btn"
                  title="Align Left"
                  aria-label="Align Left"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => applyFormatCommand("justifyLeft")}
                >
                  <AlignLeft size={13} />
                </button>
                <button
                  type="button"
                  className="settings-rt-btn"
                  title="Align Center"
                  aria-label="Align Center"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => applyFormatCommand("justifyCenter")}
                >
                  <AlignCenter size={13} />
                </button>
              </div>

              <div
                ref={editorRef}
                className="settings-richtext-editor"
                contentEditable
                suppressContentEditableWarning
                role="textbox"
                aria-multiline="true"
                aria-label="Terms and Conditions"
                onInput={syncEditorToDraft}
                onPaste={handleTermsPaste}
              />

              <p className="muted-copy settings-rt-hint">
                Paste formatted text from Word, Google Docs, or any webpage — fonts, sizes,
                colors, spacing, and list styles stay intact and print on the Quote Terms &amp;
                Conditions page.
              </p>
            </PackageFormSection>
          </div>
        </div>

        <div className="modal-footer lead-form-footer">
          <span className="lead-footer-hint">
            <Check size={14} />
            <span>
              {isDirty
                ? "You have unsaved settings changes — click Save Settings to apply."
                : "All agency settings & print terms are up to date."}
            </span>
          </span>
          <div className="lead-footer-actions">
            <Button type="button" variant="outline" onClick={handleResetAll}>
              Reset Defaults
            </Button>
            <Button className="button-hero" type="submit">
              <Save size={14} /> Save Settings
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
