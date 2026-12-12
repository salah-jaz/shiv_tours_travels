import dubaiImage from "@/assets/dubai-travel.webp";
import kyotoImage from "@/assets/kyoto-travel.webp";
import malaysiaImage from "@/assets/malaysia-travel.webp";
import maldivesImage from "@/assets/maldives-travel.webp";
import singaporeImage from "@/assets/singapore-travel.webp";
import swissImage from "@/assets/swiss-travel.webp";
import thailandImage from "@/assets/thailand-travel.webp";
import type { DeskAuthSession, DeskUser } from "@/lib/auth-users";
import type { DeskModuleSlug } from "@/lib/desk-modules";
import type {
  Account,
  AccountTransaction,
  Booking,
  Customer,
  Expense,
  GroupTrip,
  Income,
  Lead,
  Payment,
  Quote,
  TravelPackage,
  Vendor,
} from "@/lib/travel-data";

export type ApiTravelPackage = Omit<TravelPackage, "image"> & {
  imageKey: string;
};

export type DeskSnapshot = {
  packages: TravelPackage[];
  vendors: Vendor[];
  customers: Customer[];
  leads: Lead[];
  quotes: Quote[];
  bookings: Booking[];
  payments: Payment[];
  accounts: Account[];
  accountTransactions: AccountTransaction[];
  groupTrips?: GroupTrip[];
  expenses?: Expense[];
  incomes?: Income[];
};

export type DeskApiPayload = Omit<DeskSnapshot, "packages"> & {
  packages: ApiTravelPackage[];
};

const KEY_TO_IMAGE: Record<string, string> = {
  dubai: dubaiImage,
  kyoto: kyotoImage,
  malaysia: malaysiaImage,
  maldives: maldivesImage,
  singapore: singaporeImage,
  swiss: swissImage,
  thailand: thailandImage,
};

const COUNTRY_TO_KEY: Record<string, string> = {
  dubai: "dubai",
  "united arab emirates": "dubai",
  japan: "kyoto",
  kyoto: "kyoto",
  malaysia: "malaysia",
  maldives: "maldives",
  singapore: "singapore",
  switzerland: "swiss",
  thailand: "thailand",
};

export const API_BASE_URL = (
  import.meta.env["VITE_API_BASE_URL"] ?? "http://127.0.0.1:8000/api"
).replace(/\/$/, "");

export function packageImageFromKey(imageKey?: string | null, country?: string): string {
  const normalizedKey = imageKey?.trim().toLowerCase() ?? "";
  if (normalizedKey && KEY_TO_IMAGE[normalizedKey]) {
    return KEY_TO_IMAGE[normalizedKey];
  }
  const countryKey = COUNTRY_TO_KEY[country?.trim().toLowerCase() ?? ""];
  return (countryKey && KEY_TO_IMAGE[countryKey]) || dubaiImage;
}

export function packageKeyFromImage(image: string, country?: string): string {
  for (const [key, asset] of Object.entries(KEY_TO_IMAGE)) {
    if (image === asset) {
      return key;
    }
  }
  const countryKey = COUNTRY_TO_KEY[country?.trim().toLowerCase() ?? ""];
  return countryKey ?? "dubai";
}

export function toDeskSnapshot(payload: DeskApiPayload): DeskSnapshot {
  return {
    packages: (payload.packages ?? []).map(({ imageKey, ...rest }) => ({
      ...rest,
      image: packageImageFromKey(imageKey, rest.country),
    })),
    vendors: payload.vendors ?? [],
    customers: payload.customers ?? [],
    leads: payload.leads ?? [],
    quotes: payload.quotes ?? [],
    bookings: payload.bookings ?? [],
    payments: payload.payments ?? [],
    accounts: payload.accounts ?? [],
    accountTransactions: payload.accountTransactions ?? [],
    groupTrips: payload.groupTrips ?? [],
    expenses: payload.expenses ?? [],
    incomes: payload.incomes ?? [],
  };
}

export function toDeskApiPayload(snapshot: DeskSnapshot): DeskApiPayload {
  return {
    packages: snapshot.packages.map(({ image, ...rest }) => ({
      ...rest,
      imageKey: packageKeyFromImage(image, rest.country),
    })),
    vendors: snapshot.vendors,
    customers: snapshot.customers,
    leads: snapshot.leads,
    quotes: snapshot.quotes,
    bookings: snapshot.bookings,
    payments: snapshot.payments,
    accounts: snapshot.accounts,
    accountTransactions: snapshot.accountTransactions,
    groupTrips: snapshot.groupTrips ?? [],
    expenses: snapshot.expenses ?? [],
    incomes: snapshot.incomes ?? [],
  };
}

export function getModuleApiUrl(moduleSlug?: DeskModuleSlug, includeDesk = true): string {
  if (!moduleSlug) {
    return `${API_BASE_URL}/desk`;
  }
  return includeDesk
    ? `${API_BASE_URL}/${moduleSlug}?include=desk`
    : `${API_BASE_URL}/${moduleSlug}`;
}

export async function fetchDeskSnapshot(
  signal?: AbortSignal,
  moduleSlug?: DeskModuleSlug,
): Promise<DeskSnapshot> {
  const response = await fetch(getModuleApiUrl(moduleSlug, true), {
    method: "GET",
    headers: { Accept: "application/json" },
    ...(signal ? { signal } : {}),
  });

  if (!response.ok) {
    throw new Error(`Failed to load desk data (${response.status})`);
  }

  const data = (await response.json()) as DeskApiPayload;
  return toDeskSnapshot(data);
}

export async function saveDeskSnapshot(
  snapshot: DeskSnapshot,
  signal?: AbortSignal,
  moduleSlug?: DeskModuleSlug,
): Promise<DeskSnapshot> {
  const response = await fetch(getModuleApiUrl(moduleSlug, true), {
    method: "PUT",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(toDeskApiPayload(snapshot)),
    ...(signal ? { signal } : {}),
  });

  if (!response.ok) {
    throw new Error(`Failed to save desk data (${response.status})`);
  }

  const data = (await response.json()) as DeskApiPayload;
  return toDeskSnapshot(data);
}

export type UploadedDocumentInfo = {
  fileName: string;
  mimeType: string;
  fileUrl: string;
};

export function resolveDocumentUrl(fileUrl?: string): string {
  if (!fileUrl) return "";
  if (
    fileUrl.startsWith("data:") ||
    fileUrl.startsWith("blob:") ||
    fileUrl.startsWith("http://") ||
    fileUrl.startsWith("https://")
  ) {
    return fileUrl;
  }

  const origin = API_BASE_URL.replace(/\/api$/, "");
  if (fileUrl.startsWith("/")) {
    return `${origin}${fileUrl}`;
  }
  return `${API_BASE_URL}/${fileUrl.replace(/^\/+/, "")}`;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Could not read file"));
      }
    };
    reader.onerror = () => reject(reader.error ?? new Error("Could not read file"));
    reader.readAsDataURL(file);
  });
}

export async function uploadMemberDocumentFile(file: File): Promise<UploadedDocumentInfo> {
  const formData = new FormData();
  formData.append("file", file);

  try {
    const response = await fetch(`${API_BASE_URL}/documents/upload`, {
      method: "POST",
      headers: { Accept: "application/json" },
      body: formData,
    });

    if (response.ok) {
      return (await response.json()) as UploadedDocumentInfo;
    }
  } catch {
    // Fall back to browser DataURL when the Laravel backend is offline
  }

  const dataUrl = await readFileAsDataUrl(file);
  return {
    fileName: file.name,
    mimeType: file.type || "application/octet-stream",
    fileUrl: dataUrl,
  };
}

export type AuthStatePayload = {
  users: DeskUser[];
  session: DeskAuthSession | null;
};

export async function fetchAuthState(signal?: AbortSignal): Promise<AuthStatePayload> {
  const response = await fetch(`${API_BASE_URL}/auth/session`, {
    method: "GET",
    headers: { Accept: "application/json" },
    ...(signal ? { signal } : {}),
  });

  if (!response.ok) {
    throw new Error(`Failed to load user session (${response.status})`);
  }

  return (await response.json()) as AuthStatePayload;
}

export async function loginDeskAccount(
  identifier: string,
  password: string,
): Promise<
  | { ok: true; user: DeskUser; session: DeskAuthSession }
  | { ok: false; error: string }
> {
  const response = await fetch(`${API_BASE_URL}/auth/login`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ identifier, password }),
  });

  const data = (await response.json().catch(() => null)) as
    | { ok?: boolean; user?: DeskUser; session?: DeskAuthSession; error?: string }
    | null;

  if (!response.ok || !data?.ok || !data.user || !data.session) {
    return {
      ok: false,
      error: data?.error ?? `Sign in failed (${response.status})`,
    };
  }

  return { ok: true, user: data.user, session: data.session };
}

export async function saveAuthSessionRemote(
  session: DeskAuthSession | null,
): Promise<DeskAuthSession | null> {
  if (!session) {
    await fetch(`${API_BASE_URL}/auth/logout`, {
      method: "POST",
      headers: { Accept: "application/json" },
    });
    return null;
  }

  const response = await fetch(`${API_BASE_URL}/auth/session`, {
    method: "PUT",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(session),
  });

  if (!response.ok) {
    throw new Error(`Failed to save session (${response.status})`);
  }

  const data = (await response.json()) as { session?: DeskAuthSession | null };
  return data.session ?? session;
}

export async function saveDeskUsersRemote(users: DeskUser[]): Promise<DeskUser[]> {
  const response = await fetch(`${API_BASE_URL}/auth/users`, {
    method: "PUT",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ users }),
  });

  if (!response.ok) {
    throw new Error(`Failed to save users (${response.status})`);
  }

  const data = (await response.json()) as { users?: DeskUser[] };
  return data.users ?? users;
}
