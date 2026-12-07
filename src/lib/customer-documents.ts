import {
  DEFAULT_REQUIRED_DOCS,
  type Booking,
  type Customer,
  type DocumentType,
  type TravellerDocument,
  type TravellerMember,
} from "@/lib/travel-data";
import { nextScopedId } from "@/lib/travel-pipeline";

export function normalizePhoneDigits(phone?: string | null): string {
  const digits = (phone ?? "").replace(/\D/g, "");
  return digits.length > 10 ? digits.slice(-10) : digits;
}

export function findMatchingCustomer(
  customers: Customer[],
  criteria: {
    customerId?: string | undefined;
    phone?: string | undefined;
    email?: string | undefined;
    name?: string | undefined;
  },
): Customer | undefined {
  if (criteria.customerId) {
    const byId = customers.find((customer) => customer.id === criteria.customerId);
    if (byId) return byId;
  }

  const normalizedPhone = normalizePhoneDigits(criteria.phone);
  if (normalizedPhone.length >= 7) {
    const byPhone = customers.find(
      (customer) => normalizePhoneDigits(customer.phone) === normalizedPhone,
    );
    if (byPhone) return byPhone;
  }

  const normalizedEmail = (criteria.email ?? "").trim().toLowerCase();
  if (normalizedEmail.length > 0) {
    const byEmail = customers.find(
      (customer) => customer.email.trim().toLowerCase() === normalizedEmail,
    );
    if (byEmail) return byEmail;
  }

  const normalizedName = (criteria.name ?? "").trim().toLowerCase();
  if (normalizedName.length > 0) {
    const byName = customers.find(
      (customer) => customer.name.trim().toLowerCase() === normalizedName,
    );
    if (byName) return byName;
  }

  return undefined;
}

export function createEmptyMember(
  existingIds: Iterable<string>,
  overrides: Partial<TravellerMember> = {},
): TravellerMember {
  return {
    id: overrides.id || nextScopedId("MEM", existingIds),
    name: overrides.name ?? "",
    relation: overrides.relation ?? "Family",
    passengerType: overrides.passengerType ?? (overrides.relation === "Child" ? "Child" : "Adult"),
    phone: overrides.phone ?? "",
    email: overrides.email ?? "",
    dob: overrides.dob ?? "",
    gender: overrides.gender ?? "",
    nationality: overrides.nationality ?? "Indian",
    passportNumber: overrides.passportNumber ?? "",
    passportExpiry: overrides.passportExpiry ?? "",
    aadharNumber: overrides.aadharNumber ?? "",
    panNumber: overrides.panNumber ?? "",
    notes: overrides.notes ?? "",
    documents: overrides.documents ?? [],
  };
}

export function ensurePrimaryMember(customer: {
  name: string;
  phone: string;
  email: string;
  dob?: string | undefined;
  nationality?: string | undefined;
  members?: TravellerMember[] | undefined;
}): TravellerMember[] {
  const existing = customer.members ?? [];
  if (existing.length > 0) {
    return existing;
  }
  return [
    createEmptyMember([], {
      id: nextScopedId("MEM", []),
      name: customer.name,
      relation: "Self",
      phone: customer.phone,
      email: customer.email,
      dob: customer.dob ?? "",
      nationality: customer.nationality ?? "Indian",
    }),
  ];
}

export function mergeMemberDocuments(
  existingDocs: TravellerDocument[],
  incomingDocs: TravellerDocument[],
): TravellerDocument[] {
  const byId = new Map<string, TravellerDocument>();
  for (const doc of existingDocs) {
    byId.set(doc.id, doc);
  }
  for (const doc of incomingDocs) {
    byId.set(doc.id, doc);
  }
  return Array.from(byId.values());
}

export function mergeCustomerMembers(
  existingMembers: TravellerMember[] | undefined,
  incomingMembers: TravellerMember[] | undefined,
): TravellerMember[] {
  const base = existingMembers ?? [];
  const incoming = incomingMembers ?? [];
  if (incoming.length === 0) return base;

  const result = base.map((member) => ({ ...member, documents: [...(member.documents ?? [])] }));
  for (const member of incoming) {
    const cleanName = member.name.trim();
    if (!cleanName) continue;

    const existingIndex = result.findIndex(
      (item) =>
        item.id === member.id ||
        (item.name.trim().toLowerCase() === cleanName.toLowerCase() &&
          item.relation.trim().toLowerCase() === (member.relation || "").trim().toLowerCase()),
    );

    if (existingIndex >= 0) {
      const prev = result[existingIndex]!;
      result[existingIndex] = {
        ...prev,
        ...member,
        id: prev.id,
        name: cleanName,
        passengerType: member.passengerType || prev.passengerType || "Adult",
        phone: member.phone || prev.phone || "",
        email: member.email || prev.email || "",
        dob: member.dob || prev.dob || "",
        gender: member.gender || prev.gender || "",
        nationality: member.nationality || prev.nationality || "",
        passportNumber: member.passportNumber || prev.passportNumber || "",
        passportExpiry: member.passportExpiry || prev.passportExpiry || "",
        aadharNumber: member.aadharNumber || prev.aadharNumber || "",
        panNumber: member.panNumber || prev.panNumber || "",
        notes: member.notes || prev.notes || "",
        documents: mergeMemberDocuments(prev.documents ?? [], member.documents ?? []),
      };
    } else {
      result.push({
        ...member,
        id: member.id || nextScopedId("MEM", result.map((item) => item.id)),
        name: cleanName,
        documents: [...(member.documents ?? [])],
      });
    }
  }

  return result;
}

export function getMemberDocRecord(
  member: TravellerMember,
  docType: string,
): TravellerDocument | undefined {
  const target = docType.trim().toLowerCase();
  return (member.documents ?? []).find(
    (doc) =>
      doc.type.trim().toLowerCase() === target ||
      (doc.label ?? "").trim().toLowerCase() === target,
  );
}

export function memberHasDocument(member: TravellerMember, docType: string): boolean {
  const target = docType.trim().toLowerCase();
  if (target === "passport") {
    if ((member.passportNumber ?? "").trim().length > 0) return true;
  }
  if (target === "aadhar" || target === "aadhaar") {
    if ((member.aadharNumber ?? "").trim().length > 0) return true;
  }
  if (target === "pan") {
    if ((member.panNumber ?? "").trim().length > 0) return true;
  }
  const record = getMemberDocRecord(member, docType);
  if (!record) return false;
  return Boolean(
    (record.fileUrl ?? "").trim() ||
      (record.fileName ?? "").trim() ||
      (record.number ?? "").trim(),
  );
}

export function upsertMemberDocument(
  member: TravellerMember,
  input: {
    id?: string | undefined;
    type: DocumentType;
    label?: string | undefined;
    number?: string | undefined;
    expiryDate?: string | undefined;
    fileName?: string | undefined;
    mimeType?: string | undefined;
    fileUrl?: string | undefined;
    uploadedAt: string;
    notes?: string | undefined;
  },
): TravellerMember {
  const existingDocs = member.documents ?? [];
  const docId = input.id || nextScopedId("DOC", existingDocs.map((doc) => doc.id));
  const cleanNumber = input.number?.trim() ?? "";
  const cleanExpiry = input.expiryDate?.trim() ?? "";
  const nextDoc: TravellerDocument = {
    id: docId,
    type: input.type,
    label: input.label?.trim() || `${input.type} Document`,
    ...(cleanNumber ? { number: cleanNumber } : {}),
    ...(cleanExpiry ? { expiryDate: cleanExpiry } : {}),
    ...(input.fileName ? { fileName: input.fileName } : {}),
    ...(input.mimeType ? { mimeType: input.mimeType } : {}),
    ...(input.fileUrl ? { fileUrl: input.fileUrl } : {}),
    uploadedAt: input.uploadedAt,
    ...(input.notes?.trim() ? { notes: input.notes.trim() } : {}),
  };

  const exists = existingDocs.some((doc) => doc.id === docId);
  const documents = exists
    ? existingDocs.map((doc) => (doc.id === docId ? nextDoc : doc))
    : [...existingDocs, nextDoc];

  const nextPassportNumber =
    input.type === "Passport" && cleanNumber ? cleanNumber : member.passportNumber;
  const nextPassportExpiry =
    input.type === "Passport" && cleanExpiry ? cleanExpiry : member.passportExpiry;
  const nextAadharNumber =
    input.type === "Aadhar" && cleanNumber ? cleanNumber : member.aadharNumber;
  const nextPanNumber =
    input.type === "PAN" && cleanNumber ? cleanNumber : member.panNumber;

  return {
    ...member,
    ...(nextPassportNumber !== undefined ? { passportNumber: nextPassportNumber } : {}),
    ...(nextPassportExpiry !== undefined ? { passportExpiry: nextPassportExpiry } : {}),
    ...(nextAadharNumber !== undefined ? { aadharNumber: nextAadharNumber } : {}),
    ...(nextPanNumber !== undefined ? { panNumber: nextPanNumber } : {}),
    documents,
  };
}

export function removeMemberDocument(
  member: TravellerMember,
  documentId: string,
): TravellerMember {
  return {
    ...member,
    documents: (member.documents ?? []).filter((doc) => doc.id !== documentId),
  };
}

export function getBookingMembers(
  booking: Pick<Booking, "memberIds">,
  customer?: Pick<Customer, "members"> | null,
): TravellerMember[] {
  const vault = customer?.members ?? [];
  const ids = booking.memberIds ?? [];
  if (ids.length === 0) return [];
  const idSet = new Set(ids);
  return vault.filter((member) => idSet.has(member.id));
}

export type BookingDocsProgress = {
  requiredDocs: string[];
  assignedMembers: TravellerMember[];
  expectedTravellers: number;
  readyMembers: number;
  completedSlots: number;
  totalSlots: number;
  missingMembersCount: number;
  isComplete: boolean;
};

export function getBookingDocsProgress(
  booking: Pick<Booking, "travellers" | "memberIds" | "requiredDocs">,
  customer?: Pick<Customer, "members"> | null,
): BookingDocsProgress {
  const requiredDocs =
    booking.requiredDocs && booking.requiredDocs.length > 0
      ? booking.requiredDocs
      : DEFAULT_REQUIRED_DOCS;
  const assignedMembers = getBookingMembers(booking, customer);
  const expectedTravellers = Math.max(booking.travellers || 1, assignedMembers.length);

  let readyMembers = 0;
  let completedSlots = 0;

  for (const member of assignedMembers) {
    let memberReady = true;
    for (const docType of requiredDocs) {
      if (memberHasDocument(member, docType)) {
        completedSlots += 1;
      } else {
        memberReady = false;
      }
    }
    if (memberReady) {
      readyMembers += 1;
    }
  }

  const totalSlots = expectedTravellers * requiredDocs.length;
  const missingMembersCount = Math.max(expectedTravellers - readyMembers, 0);
  const isComplete =
    assignedMembers.length >= booking.travellers &&
    expectedTravellers > 0 &&
    completedSlots >= totalSlots;

  return {
    requiredDocs,
    assignedMembers,
    expectedTravellers,
    readyMembers,
    completedSlots,
    totalSlots,
    missingMembersCount,
    isComplete,
  };
}

export function getPassportExpiryStatus(
  expiryDate?: string,
  referenceDate = new Date(),
): "expired" | "expiring_soon" | null {
  if (!expiryDate || !expiryDate.trim()) return null;
  const parsed = new Date(`${expiryDate}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return null;

  if (parsed.getTime() < referenceDate.getTime()) {
    return "expired";
  }

  const sixMonthsOut = new Date(referenceDate);
  sixMonthsOut.setMonth(sixMonthsOut.getMonth() + 6);
  if (parsed.getTime() <= sixMonthsOut.getTime()) {
    return "expiring_soon";
  }

  return null;
}

export function countCustomerDocuments(customer: Pick<Customer, "members">): {
  memberCount: number;
  docCount: number;
} {
  const members = customer.members ?? [];
  const docCount = members.reduce(
    (sum, member) => sum + (member.documents?.length ?? 0),
    0,
  );
  return {
    memberCount: members.length,
    docCount,
  };
}
