export type AgencySettings = {
  companyName: string;
  brandShortName: string;
  tagline: string;
  logoDataUrl: string;
  phone: string;
  altPhone: string;
  whatsapp: string;
  email: string;
  website: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
  gstin: string;
  pan: string;
  iataCode: string;
  defaultCurrency: string;
  quoteValidityDays: string;
  footerNote: string;
  bankName: string;
  accountHolder: string;
  accountNumber: string;
  ifscCode: string;
  upiId: string;
  termsAndConditionsHtml: string;
  updatedAt?: string;
};

export const AGENCY_SETTINGS_STORAGE_KEY = "shiv_agency_settings_v1";

export const DEFAULT_TERMS_AND_CONDITIONS_HTML = `<ol>
  <li>Once confirmed, cancellations requested within 30 days of arrival incur actual airline, hotel, and ground supplier retention slabs.</li>
  <li>Bookings made within 30 days of departure require immediate reconfirmation and advance settlement to secure hotel rooms and flight inventory.</li>
  <li>Valid original government photo ID / passport (with minimum 6 months validity for international travel) is mandatory at check-in for every traveller.</li>
  <li>Standard hotel check-in is 15:00 hrs and check-out is 11:00–12:00 hrs. Early check-in or late check-out remains subject to property discretion.</li>
  <li>Children above 12 years qualify as adults for hotel room occupancy (typically maximum 3 adults or 2 adults + 2 children per standard room).</li>
  <li>Airport or intercity transfers between 23:00 hrs and 07:00 hrs may carry local night-service surcharges as per destination transport tariffs.</li>
  <li>The final confirmed operational service voucher supersedes preliminary proposal timing estimates.</li>
</ol>`;

export function createDefaultAgencySettings(): AgencySettings {
  return {
    companyName: "Shiv Travels and Holidays",
    brandShortName: "SHIV",
    tagline: "TRAVEL • EXPLORE • DISCOVER",
    logoDataUrl: "",
    phone: "+91 98400 00001",
    altPhone: "",
    whatsapp: "+91 98400 00001",
    email: "hello@shivtravels.com",
    website: "www.shivtravels.com",
    address: "",
    city: "Tirunelveli",
    state: "Tamil Nadu",
    pincode: "",
    country: "India",
    gstin: "",
    pan: "",
    iataCode: "",
    defaultCurrency: "INR",
    quoteValidityDays: "7",
    footerNote: "Thank you for choosing us!",
    bankName: "",
    accountHolder: "Shiv Travels and Holidays",
    accountNumber: "",
    ifscCode: "",
    upiId: "",
    termsAndConditionsHtml: DEFAULT_TERMS_AND_CONDITIONS_HTML,
  };
}

let memoryAgencySettings: AgencySettings | null = null;

export function seedTestAgencySettings(settings?: Partial<AgencySettings>): void {
  memoryAgencySettings = {
    ...createDefaultAgencySettings(),
    ...settings,
  };
}

export function clearTestAgencySettings(): void {
  memoryAgencySettings = null;
}

export function loadAgencySettings(): AgencySettings {
  const defaults = createDefaultAgencySettings();
  if (typeof window !== "undefined" && typeof window.localStorage !== "undefined") {
    try {
      const raw = window.localStorage.getItem(AGENCY_SETTINGS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<AgencySettings>;
        const merged = { ...defaults, ...parsed };
        memoryAgencySettings = merged;
        return merged;
      }
    } catch {
      // Fall back to memory/defaults if localStorage is unavailable or corrupt.
    }
  }
  return memoryAgencySettings ? { ...defaults, ...memoryAgencySettings } : defaults;
}

export function saveAgencySettings(settings: AgencySettings): AgencySettings {
  const normalized: AgencySettings = {
    ...createDefaultAgencySettings(),
    ...settings,
    termsAndConditionsHtml: sanitizeRichHtml(settings.termsAndConditionsHtml),
    updatedAt: new Date().toISOString(),
  };
  memoryAgencySettings = normalized;
  if (typeof window !== "undefined" && typeof window.localStorage !== "undefined") {
    try {
      window.localStorage.setItem(AGENCY_SETTINGS_STORAGE_KEY, JSON.stringify(normalized));
    } catch {
      // Ignore storage quota errors in restricted environments.
    }
  }
  return normalized;
}

/**
 * Sanitizes pasted/edited rich HTML against script injection while preserving
 * inline font-family, font-size, color, background-color, alignment, lists, and tables.
 */
export function sanitizeRichHtml(rawHtml: string): string {
  const trimmed = (rawHtml ?? "").trim();
  if (!trimmed) return "";

  if (typeof DOMParser === "undefined") {
    return trimmed
      .replace(/<script[\s\S]*?<\/script>/gi, "")
      .replace(/<iframe[\s\S]*?<\/iframe>/gi, "")
      .replace(/\son\w+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "");
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(trimmed, "text/html");
  const blockedTags = new Set(["script", "iframe", "object", "embed", "link", "meta", "base"]);

  const cleanNode = (root: Element) => {
    const children = Array.from(root.children);
    for (const child of children) {
      const tag = child.tagName.toLowerCase();
      if (blockedTags.has(tag)) {
        child.remove();
        continue;
      }
      for (const attr of Array.from(child.attributes)) {
        const name = attr.name.toLowerCase();
        const val = attr.value.trim().toLowerCase();
        if (name.startsWith("on")) {
          child.removeAttribute(attr.name);
        } else if ((name === "href" || name === "src") && val.startsWith("javascript:")) {
          child.removeAttribute(attr.name);
        }
      }
      cleanNode(child);
    }
  };

  cleanNode(doc.body);
  return doc.body.innerHTML.trim();
}

export function hasRichHtmlContent(html?: string): boolean {
  if (!html) return false;
  const plain = html
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .trim();
  return plain.length > 0;
}
