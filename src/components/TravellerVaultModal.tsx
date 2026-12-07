import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  FileCheck2,
  MapPin,
  Plane,
  ShieldCheck,
  User,
  X,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { MemberDocumentsPanel } from "@/components/MemberDocumentsPanel";
import { Button } from "@/components/ui/button";
import {
  ensurePrimaryMember,
  getBookingDocsProgress,
  memberHasDocument,
} from "@/lib/customer-documents";
import {
  DEFAULT_REQUIRED_DOCS,
  type Booking,
  type Customer,
  type TravellerDocument,
  type TravellerMember,
} from "@/lib/travel-data";
import { nextScopedId } from "@/lib/travel-pipeline";

export type TravellerVaultSavePayload = {
  customer: Customer;
  isNewCustomer: boolean;
  bookingUpdate?: {
    bookingId: string;
    customerId: string;
    memberIds: string[];
    requiredDocs: string[];
  };
};

export function TravellerVaultModal({
  customer,
  booking,
  existingCustomerIds,
  todayLabel,
  onSave,
  onBookForCustomer,
  onClose,
  onNotify,
  onPreviewDocument,
  asPage = false,
  prefill,
}: {
  customer: Customer | null;
  booking: Booking | null;
  existingCustomerIds: string[];
  todayLabel: string;
  onSave: (payload: TravellerVaultSavePayload) => void;
  onBookForCustomer?: (customer: Customer) => void;
  onClose: () => void;
  onNotify: (message: string) => void;
  onPreviewDocument: (doc: TravellerDocument, memberName: string) => void;
  asPage?: boolean;
  prefill?: {
    name?: string | undefined;
    phone?: string | undefined;
    email?: string | undefined;
    city?: string | undefined;
    leadId?: string | undefined;
  };
}) {
  const isNewCustomer = !customer && !booking;

  const initialName = customer?.name ?? booking?.customer ?? prefill?.name ?? "";
  const initialPhone = customer?.phone ?? prefill?.phone ?? "";
  const initialEmail = customer?.email ?? prefill?.email ?? "";

  const [profile, setProfile] = useState({
    name: initialName,
    phone: initialPhone,
    email: initialEmail,
    dob: customer?.dob ?? "",
    nationality: customer?.nationality ?? "Indian",
    city: customer?.city ?? prefill?.city ?? "",
    address: customer?.address ?? "",
    emergencyContact: customer?.emergencyContact ?? "",
  });

  const [members, setMembers] = useState<TravellerMember[]>(() =>
    ensurePrimaryMember({
      name: initialName || "Primary Traveller",
      phone: initialPhone,
      email: initialEmail,
      dob: customer?.dob ?? "",
      nationality: customer?.nationality ?? "Indian",
      members: customer?.members,
    }),
  );

  const [requiredDocs, setRequiredDocs] = useState<string[]>(
    booking?.requiredDocs && booking.requiredDocs.length > 0
      ? booking.requiredDocs
      : customer?.requiredDocs && customer.requiredDocs.length > 0
        ? customer.requiredDocs
        : DEFAULT_REQUIRED_DOCS,
  );

  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>(() => {
    if (booking?.memberIds && booking.memberIds.length > 0) {
      return booking.memberIds;
    }
    return members.map((member) => member.id);
  });

  const [showContactExtras, setShowContactExtras] = useState(
    Boolean(
      customer?.dob ||
      customer?.address ||
      customer?.emergencyContact ||
      (customer?.nationality && customer.nationality !== "Indian"),
    ),
  );

  const toggleMemberId = (memberId: string) => {
    setSelectedMemberIds((current) =>
      current.includes(memberId) ? current.filter((id) => id !== memberId) : [...current, memberId],
    );
  };

  const handleMembersChange = (nextMembers: TravellerMember[]) => {
    const previousIds = new Set(members.map((item) => item.id));
    const addedIds = nextMembers.filter((item) => !previousIds.has(item.id)).map((item) => item.id);
    const validIds = new Set(nextMembers.map((item) => item.id));

    setMembers(nextMembers);
    if (booking) {
      setSelectedMemberIds((current) => {
        const filtered = current.filter((id) => validIds.has(id));
        return [...filtered, ...addedIds];
      });
    }
  };

  const buildUpdatedCustomer = (): Customer => {
    const cleanName = profile.name.trim() || customer?.name || booking?.customer || "Client";
    const resolvedId = customer?.id ?? nextScopedId("CU", existingCustomerIds, 3);
    const cleanedMembers = members
      .map((member, index) => ({
        ...member,
        name: member.name.trim() || (index === 0 ? cleanName : `Member ${index + 1}`),
      }))
      .filter((member) => member.name.length > 0);

    return {
      id: resolvedId,
      name: cleanName,
      initials: cleanName
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part.charAt(0).toUpperCase())
        .join(""),
      email: profile.email.trim(),
      phone: profile.phone.trim(),
      ...(profile.dob.trim() ? { dob: profile.dob.trim() } : {}),
      ...(profile.nationality.trim() ? { nationality: profile.nationality.trim() } : {}),
      ...(profile.city.trim() ? { city: profile.city.trim() } : {}),
      ...(profile.address.trim() ? { address: profile.address.trim() } : {}),
      ...(profile.emergencyContact.trim()
        ? { emergencyContact: profile.emergencyContact.trim() }
        : {}),
      trips: customer?.trips ?? (booking ? 1 : 0),
      spent: customer?.spent ?? (booking ? booking.amount : 0),
      nextTrip:
        customer?.nextTrip ?? (booking ? `${booking.destination} · ${booking.travelDate}` : "—"),
      ...(customer?.leadId
        ? { leadId: customer.leadId }
        : prefill?.leadId
          ? { leadId: prefill.leadId }
          : {}),
      requiredDocs,
      members: cleanedMembers,
    };
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!profile.name.trim()) {
      onNotify("Customer name is required");
      return;
    }

    const updatedCustomer = buildUpdatedCustomer();
    const validMemberIds = new Set((updatedCustomer.members ?? []).map((item) => item.id));
    const finalBookingMemberIds = selectedMemberIds.filter((id) => validMemberIds.has(id));

    onSave({
      customer: updatedCustomer,
      isNewCustomer,
      ...(booking
        ? {
            bookingUpdate: {
              bookingId: booking.id,
              customerId: updatedCustomer.id,
              memberIds:
                finalBookingMemberIds.length > 0
                  ? finalBookingMemberIds
                  : (updatedCustomer.members ?? []).slice(0, booking.travellers).map((m) => m.id),
              requiredDocs,
            },
          }
        : {}),
    });
  };

  const syncPrimaryMemberField = (
    field: "name" | "phone" | "email" | "dob" | "nationality",
    prevVal: string,
    nextVal: string,
  ) => {
    setMembers((current) => {
      const first = current[0];
      if (!first) return current;
      const existing = (first[field] ?? "").trim();
      const canSync =
        field === "name"
          ? !existing || existing === "Primary Traveller" || existing === prevVal.trim()
          : !existing || existing === prevVal.trim();
      if (!canSync) return current;
      return current.map((item, idx) => (idx === 0 ? { ...item, [field]: nextVal } : item));
    });
  };

  const adultsCount = members.filter((member) => (member.passengerType ?? "Adult") === "Adult").length;
  const childrenCount = members.filter((member) => member.passengerType === "Child").length;
  const readyMembersCount = members.filter((member) =>
    requiredDocs.every((doc) => memberHasDocument(member, doc)),
  ).length;
  const totalStoredDocs = members.reduce((sum, member) => sum + (member.documents?.length ?? 0), 0);
  const progress = booking
    ? getBookingDocsProgress(
        {
          travellers: booking.travellers,
          memberIds: selectedMemberIds,
          requiredDocs,
        },
        { members },
      )
    : null;

  const formBody = (
    <form className="modal-form-grid lead-adv-form" onSubmit={handleSubmit}>
      <div className="lead-form-summary" aria-label="Client vault preview">
        <div className="lead-form-summary-main">
          <span className="lead-summary-kicker">
            {booking
              ? `Booking ${booking.id} · ${booking.destination}`
              : isNewCustomer
                ? "New Client Onboarding"
                : `Client Vault · ${customer?.id ?? ""}`}
          </span>
          <strong className="lead-summary-title">
            {profile.name.trim() || "New Client"}
            {profile.city.trim() ? ` · ${profile.city.trim()}` : ""}
          </strong>
          <span className="lead-summary-meta">
            {profile.phone.trim() || "No phone"} · {profile.email.trim() || "No email"} ·{" "}
            {adultsCount} adult{adultsCount === 1 ? "" : "s"}
            {childrenCount > 0
              ? `, ${childrenCount} ${childrenCount === 1 ? "child" : "children"}`
              : ""}{" "}
            · {totalStoredDocs} file
            {totalStoredDocs === 1 ? "" : "s"} stored
          </span>
        </div>
        <div className="lead-form-summary-badges">
          <span
            className="vault-ready-pill"
            data-ready={
              booking && progress
                ? progress.isComplete
                : members.length > 0 && readyMembersCount === members.length
            }
          >
            <FileCheck2 size={12} />
            {booking && progress
              ? progress.isComplete
                ? `All ${progress.readyMembers} members ready`
                : `${progress.readyMembers}/${progress.expectedTravellers} members ready`
              : readyMembersCount === members.length && members.length > 0
                ? `All ${readyMembersCount} members ready`
                : `${readyMembersCount}/${members.length} members ready`}
          </span>
          <div className="lead-summary-budget">
            <span>Required Docs</span>
            <strong>{requiredDocs.length} items</strong>
          </div>
        </div>
      </div>

      {booking && progress && (
        <div className="vault-booking-banner">
          <div>
            <strong>
              {booking.destination} · {booking.travelDate}
            </strong>
            <span className="person-subline">
              {booking.travellers} travellers booked · {progress.assignedMembers.length} member
              profiles linked
            </span>
          </div>
          <span className="vault-ready-pill" data-ready={progress.isComplete}>
            {progress.isComplete
              ? `All ${progress.readyMembers} members ready`
              : `${progress.readyMembers}/${progress.expectedTravellers} members ready`}
          </span>
        </div>
      )}

      <section className="lead-form-section">
        <div className="lead-section-head">
          <div className="lead-section-title">
            <span className="lead-step-badge" aria-hidden="true">
              1
            </span>
            <div>
              <span className="lead-section-eyebrow">
                <User size={13} /> Primary Client &amp; Contact
              </span>
              <p className="lead-section-sub">
                Account holder details auto-reused across future quotes &amp; bookings
              </p>
            </div>
          </div>
          <button
            type="button"
            className="lead-drawer-toggle"
            aria-expanded={showContactExtras}
            onClick={() => setShowContactExtras((prev) => !prev)}
          >
            <span>
              {showContactExtras
                ? "Hide address & extra details"
                : "+ DOB, Nationality, Address & Emergency"}
            </span>
            {showContactExtras ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
          </button>
        </div>

        <div className="lead-grid-4">
          <label className="field-label">
            Full name
            <input
              className="field-control"
              required
              value={profile.name}
              onChange={(event) => {
                const nextVal = event.target.value;
                const prevVal = profile.name;
                setProfile((current) => ({ ...current, name: nextVal }));
                syncPrimaryMemberField("name", prevVal, nextVal);
              }}
              placeholder="Customer full name"
            />
          </label>
          <label className="field-label">
            Phone
            <input
              className="field-control"
              type="tel"
              value={profile.phone}
              onChange={(event) => {
                const nextVal = event.target.value;
                const prevVal = profile.phone;
                setProfile((current) => ({ ...current, phone: nextVal }));
                syncPrimaryMemberField("phone", prevVal, nextVal);
              }}
              placeholder="+91 98..."
            />
          </label>
          <label className="field-label">
            Email
            <input
              className="field-control"
              type="email"
              value={profile.email}
              onChange={(event) => {
                const nextVal = event.target.value;
                const prevVal = profile.email;
                setProfile((current) => ({ ...current, email: nextVal }));
                syncPrimaryMemberField("email", prevVal, nextVal);
              }}
              placeholder="client@email.com"
            />
          </label>
          <label className="field-label">
            City
            <input
              className="field-control"
              value={profile.city}
              onChange={(event) =>
                setProfile((current) => ({ ...current, city: event.target.value }))
              }
              placeholder="Mumbai / Chennai..."
            />
          </label>
        </div>

        {showContactExtras && (
          <div className="lead-subpanel">
            <span className="lead-subpanel-label">
              <MapPin size={11} className="inline mr-1" />
              Personal, Address &amp; Emergency Contact
            </span>
            <div className="lead-grid-4">
              <label className="field-label">
                Date of birth
                <input
                  className="field-control"
                  type="date"
                  value={profile.dob}
                  onChange={(event) => {
                    const nextVal = event.target.value;
                    const prevVal = profile.dob;
                    setProfile((current) => ({ ...current, dob: nextVal }));
                    syncPrimaryMemberField("dob", prevVal, nextVal);
                  }}
                />
              </label>
              <label className="field-label">
                Nationality
                <input
                  className="field-control"
                  value={profile.nationality}
                  onChange={(event) => {
                    const nextVal = event.target.value;
                    const prevVal = profile.nationality;
                    setProfile((current) => ({ ...current, nationality: nextVal }));
                    syncPrimaryMemberField("nationality", prevVal, nextVal);
                  }}
                  placeholder="Indian"
                />
              </label>
              <label className="field-label">
                Emergency contact
                <input
                  className="field-control"
                  value={profile.emergencyContact}
                  onChange={(event) =>
                    setProfile((current) => ({
                      ...current,
                      emergencyContact: event.target.value,
                    }))
                  }
                  placeholder="Name & phone"
                />
              </label>
              <label className="field-label">
                Address
                <input
                  className="field-control"
                  value={profile.address}
                  onChange={(event) =>
                    setProfile((current) => ({ ...current, address: event.target.value }))
                  }
                  placeholder="Street, area, PIN code"
                />
              </label>
            </div>
          </div>
        )}
      </section>

      <MemberDocumentsPanel
        members={members}
        onChangeMembers={handleMembersChange}
        requiredDocs={requiredDocs}
        onChangeRequiredDocs={setRequiredDocs}
        showTripReqBar={Boolean(booking)}
        {...(booking
          ? {
              selectedMemberIds,
              onToggleMemberId: toggleMemberId,
              expectedTravellers: booking.travellers,
            }
          : {})}
        todayLabel={todayLabel}
        onNotify={onNotify}
        onPreviewDocument={onPreviewDocument}
      />

      <div className="modal-footer lead-form-footer">
        <span className="lead-footer-hint">
          <ShieldCheck size={14} />
          Client profile, family IDs &amp; docs save once for instant reuse across trips
        </span>
        <div className="lead-footer-actions">
          {customer && !booking && onBookForCustomer && (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                const saved = buildUpdatedCustomer();
                onSave({ customer: saved, isNewCustomer: false });
                onBookForCustomer(saved);
              }}
            >
              <Plane size={14} /> Book Trip with Saved Details
            </Button>
          )}
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button className="button-hero" type="submit">
            <Check size={14} /> Save Profile &amp; Docs <ArrowRight size={14} />
          </Button>
        </div>
      </div>
    </form>
  );

  if (asPage) {
    return formBody;
  }

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="modal-dialog vault-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="vault-modal-title"
      >
        <div className="modal-header">
          <div>
            <span className="eyebrow">
              {booking
                ? `Booking ${booking.id} · ${booking.destination}`
                : isNewCustomer
                  ? "New Customer Account"
                  : `Client Vault · ${customer?.id ?? ""}`}
            </span>
            <h2 id="vault-modal-title">
              {booking
                ? "Travellers & Documents"
                : isNewCustomer
                  ? "Add Customer & Documents"
                  : `${profile.name || "Customer"} · Profile & Docs`}
            </h2>
          </div>
          <Button variant="ghost" size="icon" aria-label="Close dialog" onClick={onClose}>
            <X />
          </Button>
        </div>
        {formBody}
      </section>
    </div>
  );
}
