import type {
  QuoteVendorPricing,
  Vendor,
  VendorCommissionType,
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
  "Hotels",
  "Transfers",
  "Sightseeing",
  "Meals",
  "Activities",
  "Tour Guide",
  "Visa & Permits",
  "Desert Safari",
] as const;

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
  vendor: Pick<Vendor, "rate" | "adultRate" | "childRate" | "sameChildRate">,
): {
  adultRate: number;
  childRate: number;
  sameChildRate: boolean;
} {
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
  country: string;
  currency: string;
  exchangeRate?: number | undefined;
  adults: number;
  children: number;
  adultRate: number;
  childRate: number;
  commissionType: VendorCommissionType;
  commissionValue: number;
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

  return {
    vendorId: params.vendorId,
    vendorName: params.vendorName,
    ...(params.vendorCompany ? { vendorCompany: params.vendorCompany } : {}),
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
    commissionInr: convertCurrencyToInr(commissionLocal, currency, exchangeRate),
    totalVendorCostInr: convertCurrencyToInr(vendorCostLocal, currency, exchangeRate),
    totalWithCommissionInr: convertCurrencyToInr(totalWithCommissionLocal, currency, exchangeRate),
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
