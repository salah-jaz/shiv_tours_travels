import type {
  LeadVendorSelection,
  QuoteVendorPricing,
  Vendor,
  VendorCommissionType,
  VendorRateOption,
} from "@/lib/travel-data";
import { formatCurrency } from "@/lib/travel-finance";

export const VENDOR_CURRENCY_OPTIONS = [
  "INR",
  "AED",
  "THB",
  "MYR",
  "USD",
  "EUR",
  "CHF",
  "SGD",
  "GBP",
  "JPY",
  "IDR",
  "AUD",
  "VND",
  "LKR",
  "MUR",
  "TRY",
  "QAR",
  "OMR",
  "SAR",
  "NPR",
  "BTN",
  "NZD",
  "CAD",
  "KRW",
  "CNY",
  "HKD",
  "EGP",
  "ZAR",
  "PHP",
  "TWD",
  "BHD",
  "KWD",
] as const;

export const VENDOR_SERVICE_OPTIONS = [
  "Flights",
  "Hotels",
  "Transfers",
  "Sightseeing",
  "Meals",
  "Activities",
  "Tour Guide",
  "Visa & Permits",
  "Desert Safari",
] as const;

export type VendorStandardRateKey =
  | "flights"
  | "hotels"
  | "food"
  | "transport"
  | "activities"
  | "sightseeing"
  | "tourGuide"
  | "visaPermits"
  | "desertSafari"
  | "other";

export const VENDOR_RATE_CARD_FIELDS: ReadonlyArray<{
  service: string;
  key: VendorStandardRateKey;
  label: string;
  aliases?: readonly string[];
}> = [
  { service: "Flights", key: "flights", label: "Flights" },
  { service: "Hotels", key: "hotels", label: "Hotels", aliases: ["Stays"] },
  { service: "Meals", key: "food", label: "Meals & Dining", aliases: ["Dining", "Food"] },
  { service: "Transfers", key: "transport", label: "Transfers", aliases: ["Transport"] },
  { service: "Activities", key: "activities", label: "Activities", aliases: ["Excursions"] },
  { service: "Sightseeing", key: "sightseeing", label: "Sightseeing" },
  { service: "Tour Guide", key: "tourGuide", label: "Tour Guide", aliases: ["Guides"] },
  { service: "Visa & Permits", key: "visaPermits", label: "Visa & Permits" },
  { service: "Desert Safari", key: "desertSafari", label: "Desert Safari" },
  { service: "Other", key: "other", label: "Other Arrangements" },
];

export const COUNTRY_CURRENCY_MAP: Record<string, string> = {
  dubai: "AED",
  uae: "AED",
  "united arab emirates": "AED",
  thailand: "THB",
  bangkok: "THB",
  phuket: "THB",
  krabi: "THB",
  kashmir: "INR",
  srinagar: "INR",
  india: "INR",
  goa: "INR",
  kerala: "INR",
  malaysia: "MYR",
  "kuala lumpur": "MYR",
  langkawi: "MYR",
  singapore: "SGD",
  switzerland: "CHF",
  zurich: "CHF",
  interlaken: "CHF",
  maldives: "USD",
  bali: "USD",
  indonesia: "IDR",
  japan: "JPY",
  kyoto: "JPY",
  tokyo: "JPY",
  europe: "EUR",
  france: "EUR",
  italy: "EUR",
  uk: "GBP",
  "united kingdom": "GBP",
  australia: "AUD",
  usa: "USD",
  "united states": "USD",
  "united states of america": "USD",
  "abu dhabi": "AED",
  sharjah: "AED",
  england: "GBP",
  scotland: "GBP",
  vietnam: "VND",
  "sri lanka": "LKR",
  mauritius: "MUR",
  turkey: "TRY",
  turkiye: "TRY",
  qatar: "QAR",
  doha: "QAR",
  oman: "OMR",
  "saudi arabia": "SAR",
  bahrain: "BHD",
  kuwait: "KWD",
  nepal: "NPR",
  bhutan: "BTN",
  "new zealand": "NZD",
  canada: "CAD",
  "south korea": "KRW",
  korea: "KRW",
  china: "CNY",
  "hong kong": "HKD",
  taiwan: "TWD",
  egypt: "EGP",
  "south africa": "ZAR",
  philippines: "PHP",
  greece: "EUR",
  spain: "EUR",
  portugal: "EUR",
  germany: "EUR",
  austria: "EUR",
  netherlands: "EUR",
  belgium: "EUR",
  finland: "EUR",
  ireland: "EUR",
  croatia: "EUR",
  malta: "EUR",
  cyprus: "EUR",
  cambodia: "USD",
  seychelles: "USD",
  kenya: "USD",
  tanzania: "USD",
  morocco: "EUR",
  georgia: "USD",
  azerbaijan: "USD",
  kazakhstan: "USD",
  uzbekistan: "USD",
  russia: "USD",
};

export const VENDOR_COUNTRY_SUGGESTIONS = [
  "Afghanistan",
  "Albania",
  "Algeria",
  "Andorra",
  "Angola",
  "Antigua and Barbuda",
  "Argentina",
  "Armenia",
  "Australia",
  "Austria",
  "Azerbaijan",
  "Bahamas",
  "Bahrain",
  "Bali",
  "Bangladesh",
  "Barbados",
  "Belarus",
  "Belgium",
  "Belize",
  "Benin",
  "Bhutan",
  "Bolivia",
  "Bosnia and Herzegovina",
  "Botswana",
  "Brazil",
  "Brunei",
  "Bulgaria",
  "Burkina Faso",
  "Burundi",
  "Cabo Verde",
  "Cambodia",
  "Cameroon",
  "Canada",
  "Central African Republic",
  "Chad",
  "Chile",
  "China",
  "Colombia",
  "Comoros",
  "Congo",
  "Costa Rica",
  "Croatia",
  "Cuba",
  "Cyprus",
  "Czech Republic",
  "Democratic Republic of the Congo",
  "Denmark",
  "Djibouti",
  "Dominica",
  "Dominican Republic",
  "Dubai",
  "Ecuador",
  "Egypt",
  "El Salvador",
  "Equatorial Guinea",
  "Eritrea",
  "Estonia",
  "Eswatini",
  "Ethiopia",
  "Europe",
  "Fiji",
  "Finland",
  "France",
  "Gabon",
  "Gambia",
  "Georgia",
  "Germany",
  "Ghana",
  "Greece",
  "Grenada",
  "Guatemala",
  "Guinea",
  "Guinea-Bissau",
  "Guyana",
  "Haiti",
  "Honduras",
  "Hong Kong",
  "Hungary",
  "Iceland",
  "India",
  "Indonesia",
  "Iran",
  "Iraq",
  "Ireland",
  "Israel",
  "Italy",
  "Ivory Coast",
  "Jamaica",
  "Japan",
  "Jordan",
  "Kashmir",
  "Kazakhstan",
  "Kenya",
  "Kiribati",
  "Kuwait",
  "Kyrgyzstan",
  "Laos",
  "Latvia",
  "Lebanon",
  "Lesotho",
  "Liberia",
  "Libya",
  "Liechtenstein",
  "Lithuania",
  "Luxembourg",
  "Macau",
  "Madagascar",
  "Malawi",
  "Malaysia",
  "Maldives",
  "Mali",
  "Malta",
  "Marshall Islands",
  "Mauritania",
  "Mauritius",
  "Mexico",
  "Micronesia",
  "Moldova",
  "Monaco",
  "Mongolia",
  "Montenegro",
  "Morocco",
  "Mozambique",
  "Myanmar",
  "Namibia",
  "Nauru",
  "Nepal",
  "Netherlands",
  "New Zealand",
  "Nicaragua",
  "Niger",
  "Nigeria",
  "North Korea",
  "North Macedonia",
  "Norway",
  "Oman",
  "Pakistan",
  "Palau",
  "Palestine",
  "Panama",
  "Papua New Guinea",
  "Paraguay",
  "Peru",
  "Philippines",
  "Poland",
  "Portugal",
  "Qatar",
  "Romania",
  "Russia",
  "Rwanda",
  "Saint Kitts and Nevis",
  "Saint Lucia",
  "Saint Vincent and the Grenadines",
  "Samoa",
  "San Marino",
  "Sao Tome and Principe",
  "Saudi Arabia",
  "Senegal",
  "Serbia",
  "Seychelles",
  "Sierra Leone",
  "Singapore",
  "Slovakia",
  "Slovenia",
  "Solomon Islands",
  "Somalia",
  "South Africa",
  "South Korea",
  "South Sudan",
  "Spain",
  "Sri Lanka",
  "Sudan",
  "Suriname",
  "Sweden",
  "Switzerland",
  "Syria",
  "Taiwan",
  "Tajikistan",
  "Tanzania",
  "Thailand",
  "Timor-Leste",
  "Togo",
  "Tonga",
  "Trinidad and Tobago",
  "Tunisia",
  "Turkey",
  "Turkmenistan",
  "Tuvalu",
  "Uganda",
  "Ukraine",
  "United Arab Emirates",
  "United Kingdom",
  "United States",
  "Uruguay",
  "Uzbekistan",
  "Vanuatu",
  "Vatican City",
  "Venezuela",
  "Vietnam",
  "Yemen",
  "Zambia",
  "Zimbabwe",
] as const;

/** Reliable reference INR exchange rates (1 unit of foreign currency = X INR). */
export const INR_EXCHANGE_RATES: Record<string, number> = {
  INR: 1,
  AED: 23.0,
  THB: 2.45,
  MYR: 19.0,
  USD: 84.5,
  EUR: 91.5,
  CHF: 96.0,
  SGD: 63.0,
  GBP: 107.0,
  JPY: 0.56,
  IDR: 0.0054,
  AUD: 55.0,
  VND: 0.0034,
  LKR: 0.28,
  MUR: 1.85,
  TRY: 2.45,
  QAR: 23.2,
  OMR: 219.5,
  SAR: 22.5,
  NPR: 0.625,
  BTN: 1.0,
  NZD: 50.0,
  CAD: 60.5,
  KRW: 0.061,
  CNY: 11.7,
  HKD: 10.85,
  EGP: 1.72,
  ZAR: 4.65,
  PHP: 1.46,
  TWD: 2.62,
  BHD: 224.0,
  KWD: 275.0,
};

export function getDefaultCurrencyForCountry(country: string): string | undefined {
  const key = country.trim().toLowerCase();
  if (!key) return undefined;
  if (COUNTRY_CURRENCY_MAP[key]) return COUNTRY_CURRENCY_MAP[key];
  for (const [pattern, currency] of Object.entries(COUNTRY_CURRENCY_MAP)) {
    if (key.includes(pattern)) return currency;
  }
  return undefined;
}

export function getExchangeRateToInr(currency: string): number {
  const normalized = currency.trim().toUpperCase();
  return INR_EXCHANGE_RATES[normalized] ?? 1;
}

export function convertCurrencyToInr(
  amount: number,
  currency: string,
  customRate?: number,
): number {
  const safeAmount = Number.isFinite(amount) ? Math.max(0, amount) : 0;
  const rate =
    customRate !== undefined && Number.isFinite(customRate) && customRate > 0
      ? customRate
      : getExchangeRateToInr(currency);
  return Math.round(safeAmount * rate);
}

export function getVendorAdultChildRates(
  vendor: Pick<Vendor, "rate" | "adultRate" | "childRate" | "sameChildRate" | "rateOptions">,
  rateOptionId?: string,
): {
  adultRate: number;
  childRate: number;
  sameChildRate: boolean;
  rateOptionId?: string;
  rateOptionName?: string;
} {
  if (vendor.rateOptions && vendor.rateOptions.length > 0) {
    const picked =
      (rateOptionId
        ? vendor.rateOptions.find((item) => item.id === rateOptionId)
        : undefined) ?? vendor.rateOptions[0]!;
    const adultRate = Math.max(0, Number(picked.adultRate) || 0);
    const sameChildRate =
      picked.sameChildRate !== undefined
        ? Boolean(picked.sameChildRate)
        : picked.childRate === undefined;
    const childRate = sameChildRate
      ? adultRate
      : Math.max(0, Number(picked.childRate ?? adultRate) || 0);
    return {
      adultRate,
      childRate,
      sameChildRate,
      rateOptionId: picked.id,
      rateOptionName: picked.packageName,
    };
  }
  const adultRate = Math.max(0, Number(vendor.adultRate ?? vendor.rate) || 0);
  const sameChildRate =
    vendor.sameChildRate !== undefined
      ? Boolean(vendor.sameChildRate)
      : vendor.childRate === undefined;
  const childRate = sameChildRate
    ? adultRate
    : Math.max(0, Number(vendor.childRate ?? adultRate) || 0);
  return { adultRate, childRate, sameChildRate };
}

export function getVendorRateOptions(
  vendor: Pick<Vendor, "rate" | "adultRate" | "childRate" | "sameChildRate" | "rateOptions">,
): VendorRateOption[] {
  if (vendor.rateOptions && vendor.rateOptions.length > 0) {
    return vendor.rateOptions.map((opt, idx) => {
      const adultRate = Math.max(0, Number(opt.adultRate) || 0);
      const sameChildRate =
        opt.sameChildRate !== undefined
          ? Boolean(opt.sameChildRate)
          : opt.childRate === undefined;
      const childRate = sameChildRate
        ? adultRate
        : Math.max(0, Number(opt.childRate ?? adultRate) || 0);
      return {
        id: opt.id || `VOPT-${idx + 1}`,
        packageName: opt.packageName?.trim() || (idx === 0 ? "Standard" : `Option ${idx + 1}`),
        adultRate,
        childRate,
        sameChildRate,
      };
    });
  }
  const base = getVendorAdultChildRates(vendor);
  return [
    {
      id: "VOPT-1",
      packageName: "Standard",
      adultRate: base.adultRate,
      childRate: base.childRate,
      sameChildRate: base.sameChildRate,
    },
  ];
}

export type ResolvedVendorContext = {
  vendor: Vendor;
  rateOptionId?: string;
  rateOptionName?: string;
  adultRate: number;
  childRate: number;
  sameChildRate: boolean;
  currency: string;
  commissionType: VendorCommissionType;
  commissionValue: number;
  exchangeRate: number;
  conversionPercent: number;
  conversionAmount?: number;
  country: string;
  adults?: number;
  children?: number;
};

/** Resolves a stored Lead or Package vendorSelection against the live vendor catalog. */
export function resolveVendorSelectionContext(
  selection: LeadVendorSelection | undefined,
  vendors: Vendor[],
): ResolvedVendorContext | null {
  if (!selection?.vendorId) return null;
  const matched = vendors.find((item) => item.id === selection.vendorId);
  if (matched) {
    const options = getVendorRateOptions(matched);
    const matchedOpt = selection.rateOptionId
      ? options.find((opt) => opt.id === selection.rateOptionId)
      : selection.rateOptionName
        ? options.find(
            (opt) =>
              opt.packageName.trim().toLowerCase() ===
              selection.rateOptionName!.trim().toLowerCase(),
          )
        : options[0];
    const rates = getVendorAdultChildRates(matched, matchedOpt?.id);
    const adultRate =
      Number.isFinite(selection.adultRate) && selection.adultRate >= 0
        ? selection.adultRate
        : rates.adultRate;
    const childRate =
      Number.isFinite(selection.childRate) && selection.childRate >= 0
        ? selection.childRate
        : rates.childRate;
    const sameChildRate =
      selection.sameChildRate !== undefined
        ? Boolean(selection.sameChildRate)
        : rates.sameChildRate && adultRate === childRate;
    const exchangeRate =
      selection.exchangeRate > 0 ? selection.exchangeRate : getExchangeRateToInr(matched.currency);
    const country = selection.country || matched.country;
    const isDomesticIndia =
      matched.currency.trim().toUpperCase() === "INR" || country.trim().toLowerCase() === "india";
    const resolvedOptionId = selection.rateOptionId ?? matchedOpt?.id;
    const resolvedOptionName = selection.rateOptionName ?? matchedOpt?.packageName;
    return {
      vendor: matched,
      ...(resolvedOptionId ? { rateOptionId: resolvedOptionId } : {}),
      ...(resolvedOptionName ? { rateOptionName: resolvedOptionName } : {}),
      adultRate,
      childRate,
      sameChildRate,
      currency: matched.currency,
      commissionType: selection.commissionType ?? "percentage",
      commissionValue: selection.commissionValue ?? 0,
      exchangeRate,
      conversionPercent: isDomesticIndia ? 0 : Math.max(0, Number(selection.conversionPercent) || 0),
      ...(selection.conversionAmount !== undefined
        ? { conversionAmount: selection.conversionAmount }
        : {}),
      country,
      ...(selection.adults !== undefined ? { adults: selection.adults } : {}),
      ...(selection.children !== undefined ? { children: selection.children } : {}),
    };
  }

  const currency = selection.currency || "INR";
  const exchangeRate =
    selection.exchangeRate > 0 ? selection.exchangeRate : getExchangeRateToInr(currency);
  const isDomesticIndia =
    currency.trim().toUpperCase() === "INR" || selection.country.trim().toLowerCase() === "india";
  return {
    vendor: {
      id: selection.vendorId,
      name: selection.vendorName ?? "Selected Partner",
      company: selection.vendorCompany ?? selection.vendorName ?? "Partner DMC",
      city: selection.country,
      country: selection.country,
      services: [],
      currency,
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
    ...(selection.rateOptionId ? { rateOptionId: selection.rateOptionId } : {}),
    ...(selection.rateOptionName ? { rateOptionName: selection.rateOptionName } : {}),
    adultRate: selection.adultRate,
    childRate: selection.childRate,
    sameChildRate:
      selection.sameChildRate !== undefined
        ? Boolean(selection.sameChildRate)
        : selection.adultRate === selection.childRate,
    currency,
    commissionType: selection.commissionType ?? "percentage",
    commissionValue: selection.commissionValue ?? 0,
    exchangeRate,
    conversionPercent: isDomesticIndia ? 0 : Math.max(0, Number(selection.conversionPercent) || 0),
    ...(selection.conversionAmount !== undefined
      ? { conversionAmount: selection.conversionAmount }
      : {}),
    country: selection.country,
    ...(selection.adults !== undefined ? { adults: selection.adults } : {}),
    ...(selection.children !== undefined ? { children: selection.children } : {}),
  };
}

/** Builds a quote vendor context from a catalog Vendor record. */
export function vendorToContext(
  vendor: Vendor,
  options?: {
    country?: string;
    rateOptionId?: string;
    commissionType?: VendorCommissionType;
    commissionValue?: number;
    conversionPercent?: number;
  },
): ResolvedVendorContext {
  const rateOptions = getVendorRateOptions(vendor);
  const pickedOption =
    (options?.rateOptionId
      ? rateOptions.find((item) => item.id === options.rateOptionId)
      : undefined) ?? rateOptions[0];
  const rates = getVendorAdultChildRates(vendor, pickedOption?.id);
  const country = options?.country || vendor.country;
  const currency = (vendor.currency || "INR").trim().toUpperCase();
  const isDomesticIndia = currency === "INR" || country.trim().toLowerCase() === "india";
  return {
    vendor,
    ...(pickedOption ? { rateOptionId: pickedOption.id, rateOptionName: pickedOption.packageName } : {}),
    adultRate: rates.adultRate,
    childRate: rates.childRate,
    sameChildRate: rates.sameChildRate,
    currency: vendor.currency,
    commissionType: options?.commissionType ?? "percentage",
    commissionValue: options?.commissionValue ?? 0,
    exchangeRate: getExchangeRateToInr(vendor.currency),
    conversionPercent: isDomesticIndia ? 0 : Math.max(0, options?.conversionPercent ?? 0),
    country,
  };
}

export function matchesVendorCountry(vendor: Pick<Vendor, "country" | "city">, country: string): boolean {
  const needle = country.trim().toLowerCase();
  if (!needle) return false;
  const vendorCountry = vendor.country.trim().toLowerCase();
  const vendorCity = vendor.city.trim().toLowerCase();
  return (
    vendorCountry === needle ||
    vendorCity === needle ||
    vendorCountry.includes(needle) ||
    needle.includes(vendorCountry)
  );
}

export function calculateVendorPricingBreakdown(params: {
  vendorId: string;
  vendorName: string;
  vendorCompany?: string | undefined;
  rateOptionId?: string | undefined;
  rateOptionName?: string | undefined;
  country: string;
  currency: string;
  exchangeRate?: number | undefined;
  adults: number;
  children: number;
  adultRate: number;
  childRate: number;
  commissionType: VendorCommissionType;
  commissionValue: number;
  conversionPercent?: number | undefined;
  conversionAmount?: number | undefined;
}): QuoteVendorPricing {
  const adults = Math.max(0, Math.floor(params.adults) || 0);
  const children = Math.max(0, Math.floor(params.children) || 0);
  const adultRate = Math.max(0, Number(params.adultRate) || 0);
  const childRate = Math.max(0, Number(params.childRate) || 0);
  const currency = (params.currency || "INR").trim().toUpperCase();
  const exchangeRate =
    params.exchangeRate !== undefined &&
    Number.isFinite(params.exchangeRate) &&
    params.exchangeRate > 0
      ? params.exchangeRate
      : getExchangeRateToInr(currency);

  const adultCostLocal = roundLocal(adults * adultRate);
  const childCostLocal = roundLocal(children * childRate);
  const vendorCostLocal = roundLocal(adultCostLocal + childCostLocal);

  const commissionValue = Math.max(0, Number(params.commissionValue) || 0);
  const commissionLocal =
    params.commissionType === "percentage"
      ? roundLocal((vendorCostLocal * commissionValue) / 100)
      : roundLocal(commissionValue);

  const totalWithCommissionLocal = roundLocal(vendorCostLocal + commissionLocal);
  const totalVendorCostInr = convertCurrencyToInr(vendorCostLocal, currency, exchangeRate);
  const commissionInr = convertCurrencyToInr(commissionLocal, currency, exchangeRate);
  const totalWithCommissionInr = convertCurrencyToInr(
    totalWithCommissionLocal,
    currency,
    exchangeRate,
  );

  const conversionPercent = Math.max(0, Number(params.conversionPercent) || 0);
  const explicitConversionAmount =
    params.conversionAmount !== undefined && Number.isFinite(params.conversionAmount)
      ? Math.max(0, Math.round(params.conversionAmount))
      : undefined;
  const conversionAmountInr =
    explicitConversionAmount !== undefined
      ? explicitConversionAmount
      : Math.round((totalVendorCostInr * conversionPercent) / 100);
  const effectiveConversionPct =
    conversionPercent > 0
      ? conversionPercent
      : totalVendorCostInr > 0 && conversionAmountInr > 0
        ? Math.round((conversionAmountInr / totalVendorCostInr) * 10000) / 100
        : 0;
  const totalWithConversionInr = totalVendorCostInr + conversionAmountInr;

  return {
    vendorId: params.vendorId,
    vendorName: params.vendorName,
    ...(params.vendorCompany ? { vendorCompany: params.vendorCompany } : {}),
    ...(params.rateOptionId ? { rateOptionId: params.rateOptionId } : {}),
    ...(params.rateOptionName ? { rateOptionName: params.rateOptionName } : {}),
    country: params.country,
    currency,
    exchangeRate,
    adults,
    children,
    adultRate,
    childRate,
    commissionType: params.commissionType,
    commissionValue,
    adultCostLocal,
    childCostLocal,
    commissionLocal,
    totalVendorCostLocal: vendorCostLocal,
    totalWithCommissionLocal,
    adultCostInr: convertCurrencyToInr(adultCostLocal, currency, exchangeRate),
    childCostInr: convertCurrencyToInr(childCostLocal, currency, exchangeRate),
    commissionInr,
    totalVendorCostInr,
    totalWithCommissionInr,
    ...(effectiveConversionPct > 0 ? { conversionPercent: effectiveConversionPct } : {}),
    ...(conversionAmountInr > 0 ? { conversionAmountInr } : {}),
    ...(conversionAmountInr > 0 ? { totalWithConversionInr } : {}),
  };
}

export function vendorRateCardToInrBreakdown(
  vendor: Pick<Vendor, "currency" | "rateCard">,
  exchangeRate?: number,
): {
  flights: number;
  hotels: number;
  food: number;
  transport: number;
  activities: number;
  other: number;
  totalInr: number;
} {
  const rc = vendor.rateCard;
  if (!rc) {
    return { flights: 0, hotels: 0, food: 0, transport: 0, activities: 0, other: 0, totalInr: 0 };
  }
  const toInr = (val?: number) => convertCurrencyToInr(val ?? 0, vendor.currency, exchangeRate);
  const flights = toInr(rc.flights);
  const hotels = toInr(rc.hotels);
  const food = toInr(rc.food);
  const transport = toInr(rc.transport);
  const activities = toInr(rc.activities);
  const other = toInr(rc.other);
  return {
    flights,
    hotels,
    food,
    transport,
    activities,
    other,
    totalInr: flights + hotels + food + transport + activities + other,
  };
}

function roundLocal(value: number): number {
  return Math.round(value * 100) / 100;
}

export function formatVendorCurrency(amount: number, currency = "INR"): string {
  const safeCurrency = (currency || "INR").trim().toUpperCase();
  const hasDecimals = Math.abs(amount - Math.round(amount)) > 0.005;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: safeCurrency,
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: hasDecimals ? 2 : 0,
  }).format(amount);
}

export function formatLocalWithInr(
  amountLocal: number,
  currency: string,
  exchangeRate?: number,
): string {
  const normalized = (currency || "INR").trim().toUpperCase();
  if (normalized === "INR") {
    return formatCurrency(Math.round(amountLocal), "INR");
  }
  const inr = convertCurrencyToInr(amountLocal, normalized, exchangeRate);
  return `${formatVendorCurrency(amountLocal, normalized)} (≈ ${formatCurrency(inr, "INR")})`;
}
