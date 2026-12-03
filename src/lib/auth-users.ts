import { ASSIGNABLE_DESK_MODULES, DESK_MODULES, type Section } from "@/lib/desk-modules";
import type { Lead } from "@/lib/travel-data";

export type DeskUserRole = "admin" | "user";
export type DeskUserStatus = "Active" | "Inactive";

export type DeskUser = {
  id: string;
  name: string;
  username: string;
  email: string;
  phone?: string;
  designation?: string;
  role: DeskUserRole;
  password: string;
  status: DeskUserStatus;
  allowedModules: Section[];
  createdAt: string;
};

export type DeskAuthSession = {
  userId: string;
  signedInAt: string;
  impersonatedByUserId?: string;
};

export const DESK_USERS_STORAGE_KEY = "shiv_desk_users_v1";
export const DESK_AUTH_SESSION_KEY = "shiv_desk_auth_session_v1";

export const DEFAULT_ADMIN_USER: DeskUser = {
  id: "USR-001",
  name: "Shiv Admin",
  username: "admin",
  email: "admin@shivtravels.com",
  phone: "+91 98400 00001",
  designation: "Agency Administrator",
  role: "admin",
  password: "admin123",
  status: "Active",
  allowedModules: DESK_MODULES.map((mod) => mod.section),
  createdAt: "01 Dec 2026",
};

export const DEFAULT_DESK_USERS: DeskUser[] = [
  DEFAULT_ADMIN_USER,
  {
    id: "USR-101",
    name: "Irfan",
    username: "irfan",
    email: "irfan@shivtravels.com",
    phone: "+91 98400 10011",
    designation: "Senior Travel Consultant",
    role: "user",
    password: "user123",
    status: "Active",
    allowedModules: ["Overview", "Leads", "Quotes", "Customers", "Bookings"],
    createdAt: "01 Dec 2026",
  },
  {
    id: "USR-102",
    name: "Ananya",
    username: "ananya",
    email: "ananya@shivtravels.com",
    phone: "+91 98400 10022",
    designation: "Lead Executive",
    role: "user",
    password: "user123",
    status: "Active",
    allowedModules: ["Leads", "Travel Packages", "Destinations"],
    createdAt: "01 Dec 2026",
  },
];

function getBrowserStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

const VALID_ASSIGNABLE_SET = new Set<Section>(
  ASSIGNABLE_DESK_MODULES.map((mod) => mod.section),
);
const ALL_SECTIONS = DESK_MODULES.map((mod) => mod.section);

export function normalizeUserAllowedModules(
  role: DeskUserRole,
  modules: Section[],
): Section[] {
  if (role === "admin") {
    return [...ALL_SECTIONS];
  }
  const seen = new Set<Section>();
  const cleaned: Section[] = [];
  for (const mod of modules) {
    if (VALID_ASSIGNABLE_SET.has(mod) && !seen.has(mod)) {
      seen.add(mod);
      cleaned.push(mod);
    }
  }
  return cleaned;
}

export function ensurePrimaryAdmin(users: DeskUser[]): DeskUser[] {
  const normalized = users.map((user) => ({
    ...user,
    allowedModules: normalizeUserAllowedModules(user.role, user.allowedModules ?? []),
  }));

  const hasAdmin = normalized.some(
    (user) => user.role === "admin" && user.status === "Active",
  );
  if (!hasAdmin) {
    const existingRoot = normalized.find((user) => user.id === DEFAULT_ADMIN_USER.id);
    if (existingRoot) {
      return normalized.map((user) =>
        user.id === DEFAULT_ADMIN_USER.id
          ? {
              ...user,
              role: "admin",
              status: "Active",
              allowedModules: [...ALL_SECTIONS],
            }
          : user,
      );
    }
    return [DEFAULT_ADMIN_USER, ...normalized];
  }

  return normalized;
}

export function loadDeskUsers(): DeskUser[] {
  const storage = getBrowserStorage();
  if (!storage) {
    return DEFAULT_DESK_USERS.map((user) => ({
      ...user,
      allowedModules: [...user.allowedModules],
    }));
  }

  try {
    const raw = storage.getItem(DESK_USERS_STORAGE_KEY);
    if (!raw) {
      const seeded = ensurePrimaryAdmin(DEFAULT_DESK_USERS);
      storage.setItem(DESK_USERS_STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed) || parsed.length === 0) {
      const seeded = ensurePrimaryAdmin(DEFAULT_DESK_USERS);
      storage.setItem(DESK_USERS_STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    return ensurePrimaryAdmin(parsed as DeskUser[]);
  } catch {
    return ensurePrimaryAdmin(DEFAULT_DESK_USERS);
  }
}

export function saveDeskUsers(users: DeskUser[]): DeskUser[] {
  const next = ensurePrimaryAdmin(users);
  const storage = getBrowserStorage();
  if (storage) {
    try {
      storage.setItem(DESK_USERS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }
  return next;
}

export function loadAuthSession(): DeskAuthSession | null {
  const storage = getBrowserStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(DESK_AUTH_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<DeskAuthSession>;
    if (typeof parsed.userId !== "string" || !parsed.userId.trim()) {
      return null;
    }
    return {
      userId: parsed.userId,
      signedInAt: typeof parsed.signedInAt === "string" ? parsed.signedInAt : new Date().toISOString(),
      ...(typeof parsed.impersonatedByUserId === "string" && parsed.impersonatedByUserId.trim()
        ? { impersonatedByUserId: parsed.impersonatedByUserId }
        : {}),
    };
  } catch {
    return null;
  }
}

export function saveAuthSession(session: DeskAuthSession | null): void {
  const storage = getBrowserStorage();
  if (!storage) return;
  try {
    if (!session) {
      storage.removeItem(DESK_AUTH_SESSION_KEY);
    } else {
      storage.setItem(DESK_AUTH_SESSION_KEY, JSON.stringify(session));
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function authenticateDeskUser(
  identifier: string,
  password: string,
  users: DeskUser[],
): { ok: true; user: DeskUser } | { ok: false; error: string } {
  const normalizedId = identifier.trim().toLowerCase();
  if (!normalizedId || !password) {
    return { ok: false, error: "Enter both your email or username and password." };
  }

  const matched = users.find(
    (user) =>
      user.email.trim().toLowerCase() === normalizedId ||
      user.username.trim().toLowerCase() === normalizedId,
  );

  if (!matched || matched.password !== password) {
    return { ok: false, error: "Invalid credentials. Check your email/username and password." };
  }

  if (matched.status !== "Active") {
    return {
      ok: false,
      error: "This user account is currently inactive. Contact your administrator.",
    };
  }

  return { ok: true, user: matched };
}

export function canUserAccessSection(user: DeskUser | null | undefined, section: Section): boolean {
  if (!user || user.status !== "Active") return false;
  if (user.role === "admin") return true;
  if (section === "Users") return false;
  return user.allowedModules.includes(section);
}

export function getDefaultSectionForUser(user: DeskUser | null | undefined): Section {
  if (!user) return "Overview";
  if (user.role === "admin") return "Overview";
  if (user.allowedModules.includes("Overview")) return "Overview";
  const firstPermitted = DESK_MODULES.find(
    (mod) => mod.section !== "Users" && user.allowedModules.includes(mod.section),
  );
  return firstPermitted?.section ?? "Overview";
}

export function isLeadAssignedToUser(lead: Lead, user: DeskUser | null | undefined): boolean {
  if (!user) return false;
  if (user.role === "admin") return true;
  if (lead.assignedUserId && lead.assignedUserId === user.id) {
    return true;
  }
  const owner = lead.assignedTo?.trim().toLowerCase();
  if (!owner) return false;
  return (
    owner === user.name.trim().toLowerCase() ||
    owner === user.username.trim().toLowerCase() ||
    owner === user.email.trim().toLowerCase()
  );
}

export function resolveAssignedUser(
  assignedTo: string | undefined,
  users: DeskUser[],
): DeskUser | undefined {
  const normalized = assignedTo?.trim().toLowerCase();
  if (!normalized) return undefined;
  return users.find(
    (user) =>
      user.name.trim().toLowerCase() === normalized ||
      user.username.trim().toLowerCase() === normalized ||
      user.email.trim().toLowerCase() === normalized ||
      user.id.trim().toLowerCase() === normalized,
  );
}

export function nextUserId(users: DeskUser[]): string {
  const maxNumeric = users.reduce((max, user) => {
    const match = /^USR-(\d+)$/i.exec(user.id);
    if (!match) return max;
    const value = Number(match[1]);
    return Number.isFinite(value) ? Math.max(max, value) : max;
  }, 100);
  return `USR-${maxNumeric + 1}`;
}

export function getUserInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[parts.length - 1]![0] ?? ""}`.toUpperCase();
}
