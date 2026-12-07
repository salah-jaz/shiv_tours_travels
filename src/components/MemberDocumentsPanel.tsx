import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  Eye,
  FileCheck2,
  FileText,
  Paperclip,
  Plus,
  Trash2,
  Upload,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { useEffect, useState, type ChangeEvent } from "react";
import { Button } from "@/components/ui/button";
import {
  createEmptyMember,
  getMemberDocRecord,
  getPassportExpiryStatus,
  memberHasDocument,
  removeMemberDocument,
  upsertMemberDocument,
} from "@/lib/customer-documents";
import { uploadMemberDocumentFile } from "@/lib/desk-api";
import {
  DEFAULT_REQUIRED_DOCS,
  DOCUMENT_TYPES,
  MEMBER_RELATIONS,
  type DocumentType,
  type TravellerAgeCategory,
  type TravellerDocument,
  type TravellerMember,
} from "@/lib/travel-data";

const COMMON_REQUIRED_DOC_OPTIONS = [
  "Passport",
  "Aadhar",
  "Photo",
  "PAN",
  "Visa",
  "Driving License",
  "Travel Insurance",
  "Flight Ticket",
  "NOC",
];

const emptyDocDraft = {
  type: "Passport" as DocumentType,
  label: "",
  number: "",
  expiryDate: "",
  notes: "",
  fileName: "",
  mimeType: "",
  fileUrl: "",
};

function toDocumentType(value: string): DocumentType {
  const matched = DOCUMENT_TYPES.find((item) => item.toLowerCase() === value.trim().toLowerCase());
  return matched ?? "Other";
}

export function MemberDocumentsPanel({
  members,
  onChangeMembers,
  requiredDocs = DEFAULT_REQUIRED_DOCS,
  onChangeRequiredDocs,
  selectedMemberIds,
  onToggleMemberId,
  expectedTravellers,
  todayLabel,
  onNotify,
  onPreviewDocument,
  compact = false,
  showTripReqBar = true,
}: {
  members: TravellerMember[];
  onChangeMembers: (nextMembers: TravellerMember[]) => void;
  requiredDocs?: string[];
  onChangeRequiredDocs?: (nextDocs: string[]) => void;
  selectedMemberIds?: string[];
  onToggleMemberId?: (memberId: string) => void;
  expectedTravellers?: number;
  todayLabel: string;
  onNotify: (message: string) => void;
  onPreviewDocument: (doc: TravellerDocument, memberName: string) => void;
  compact?: boolean;
  showTripReqBar?: boolean;
}) {
  const [activeMemberId, setActiveMemberId] = useState<string>(members[0]?.id ?? "");
  const [docDraft, setDocDraft] = useState(emptyDocDraft);
  const [customReqDoc, setCustomReqDoc] = useState("");
  const [inlineReqDoc, setInlineReqDoc] = useState("");
  const [showAddReqDoc, setShowAddReqDoc] = useState(false);
  const [localExtraReqDocs, setLocalExtraReqDocs] = useState<string[]>([]);
  const [uploadingSlot, setUploadingSlot] = useState<string | null>(null);
  const [showExtraMemberFields, setShowExtraMemberFields] = useState(false);
  const [showAttachAdditional, setShowAttachAdditional] = useState(false);

  useEffect(() => {
    if (members.length === 0) {
      setActiveMemberId("");
      return;
    }
    if (!members.some((member) => member.id === activeMemberId)) {
      setActiveMemberId(members[0]?.id ?? "");
    }
  }, [activeMemberId, members]);

  const activeMember = members.find((member) => member.id === activeMemberId) ?? members[0] ?? null;
  const baseReqDocs = requiredDocs.length > 0 ? requiredDocs : DEFAULT_REQUIRED_DOCS;
  const activeReqDocs = onChangeRequiredDocs
    ? baseReqDocs
    : Array.from(new Set([...baseReqDocs, ...localExtraReqDocs]));
  const selectedSet = selectedMemberIds ? new Set(selectedMemberIds) : null;

  const updateMember = (
    memberId: string,
    updater: (member: TravellerMember) => TravellerMember,
  ) => {
    onChangeMembers(members.map((member) => (member.id === memberId ? updater(member) : member)));
  };

  const handleAddMember = () => {
    const newMember = createEmptyMember(
      members.map((item) => item.id),
      {
        name: "",
        relation: members.length === 0 ? "Self" : "Family",
        nationality: "Indian",
      },
    );
    onChangeMembers([...members, newMember]);
    setActiveMemberId(newMember.id);
    if (onToggleMemberId && selectedSet && !selectedSet.has(newMember.id)) {
      onToggleMemberId(newMember.id);
    }
  };

  const handleRemoveMember = (memberId: string) => {
    if (members.length <= 1) {
      onNotify("At least one primary traveller is required");
      return;
    }
    const remaining = members.filter((member) => member.id !== memberId);
    onChangeMembers(remaining);
    if (onToggleMemberId && selectedSet?.has(memberId)) {
      onToggleMemberId(memberId);
    }
    if (activeMemberId === memberId) {
      setActiveMemberId(remaining[0]?.id ?? "");
    }
  };

  const toggleRequiredDoc = (docName: string) => {
    if (!onChangeRequiredDocs) return;
    const exists = activeReqDocs.some((item) => item.toLowerCase() === docName.toLowerCase());
    if (exists && activeReqDocs.length === 1) {
      onNotify("Keep at least one required document");
      return;
    }
    const next = exists
      ? activeReqDocs.filter((item) => item.toLowerCase() !== docName.toLowerCase())
      : [...activeReqDocs, docName];
    onChangeRequiredDocs(next);
  };

  const addRequiredDocName = (docName: string) => {
    const clean = docName.trim();
    if (!clean) return;
    if (activeReqDocs.some((item) => item.toLowerCase() === clean.toLowerCase())) {
      onNotify(`${clean} is already in required documents`);
      return;
    }
    if (onChangeRequiredDocs) {
      onChangeRequiredDocs([...activeReqDocs, clean]);
    } else {
      setLocalExtraReqDocs((current) => [...current, clean]);
    }
    onNotify(`${clean} added to required documents`);
  };

  const removeRequiredDocName = (docName: string) => {
    if (activeReqDocs.length <= 1) {
      onNotify("Keep at least one required document");
      return;
    }
    if (onChangeRequiredDocs) {
      onChangeRequiredDocs(
        activeReqDocs.filter((item) => item.toLowerCase() !== docName.toLowerCase()),
      );
    } else {
      setLocalExtraReqDocs((current) =>
        current.filter((item) => item.toLowerCase() !== docName.toLowerCase()),
      );
    }
  };

  const addCustomRequiredDoc = () => {
    if (!onChangeRequiredDocs) return;
    const clean = customReqDoc.trim();
    if (!clean) return;
    addRequiredDocName(clean);
    setCustomReqDoc("");
  };

  const handleAddInlineReqDoc = () => {
    const clean = inlineReqDoc.trim();
    if (!clean) return;
    addRequiredDocName(clean);
    setInlineReqDoc("");
  };

  const handleQuickFileUpload = async (
    member: TravellerMember,
    docName: string,
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const slotKey = `${member.id}:${docName}`;
    setUploadingSlot(slotKey);
    try {
      const uploaded = await uploadMemberDocumentFile(file);
      const docType = toDocumentType(docName);
      const existingRecord = getMemberDocRecord(member, docName);
      const autoNumber =
        existingRecord?.number ||
        (docType === "Passport"
          ? member.passportNumber
          : docType === "Aadhar"
            ? member.aadharNumber
            : docType === "PAN"
              ? member.panNumber
              : "");
      const autoExpiry =
        existingRecord?.expiryDate || (docType === "Passport" ? member.passportExpiry : "");

      updateMember(member.id, (current) =>
        upsertMemberDocument(current, {
          ...(existingRecord ? { id: existingRecord.id } : {}),
          type: docType,
          label: docType === "Other" ? docName : existingRecord?.label || `${docName} Copy`,
          number: autoNumber,
          expiryDate: autoExpiry,
          fileName: uploaded.fileName,
          mimeType: uploaded.mimeType,
          fileUrl: uploaded.fileUrl,
          uploadedAt: todayLabel,
        }),
      );
      onNotify(`${docName} saved for ${member.name || "member"}`);
    } catch {
      onNotify("Could not attach file");
    } finally {
      setUploadingSlot(null);
    }
  };

  const handleDraftFileSelect = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setUploadingSlot("draft");
    try {
      const uploaded = await uploadMemberDocumentFile(file);
      setDocDraft((current) => ({
        ...current,
        fileName: uploaded.fileName,
        mimeType: uploaded.mimeType,
        fileUrl: uploaded.fileUrl,
      }));
    } catch {
      onNotify("Could not attach file");
    } finally {
      setUploadingSlot(null);
    }
  };

  const handleSaveDocumentDraft = () => {
    if (!activeMember) return;
    const effectiveNumber =
      docDraft.number.trim() ||
      (docDraft.type === "Passport"
        ? activeMember.passportNumber?.trim()
        : docDraft.type === "Aadhar"
          ? activeMember.aadharNumber?.trim()
          : docDraft.type === "PAN"
            ? activeMember.panNumber?.trim()
            : "") ||
      "";

    if (!effectiveNumber && !docDraft.fileUrl && !docDraft.fileName && !docDraft.label.trim()) {
      onNotify("Enter document number or upload a file");
      return;
    }

    updateMember(activeMember.id, (current) =>
      upsertMemberDocument(current, {
        type: docDraft.type,
        label: docDraft.label.trim() || `${docDraft.type} Document`,
        number: effectiveNumber,
        expiryDate:
          docDraft.expiryDate.trim() ||
          (docDraft.type === "Passport" ? activeMember.passportExpiry : ""),
        fileName: docDraft.fileName || undefined,
        mimeType: docDraft.mimeType || undefined,
        fileUrl: docDraft.fileUrl || undefined,
        uploadedAt: todayLabel,
        notes: docDraft.notes.trim() || undefined,
      }),
    );

    setDocDraft({
      ...emptyDocDraft,
      type: docDraft.type,
    });
    onNotify(`${docDraft.type} saved to ${activeMember.name || "member"}'s permanent profile`);
  };

  const selectedCount = selectedSet
    ? members.filter((member) => selectedSet.has(member.id)).length
    : members.length;

  const extraMemberExpanded =
    showExtraMemberFields ||
    Boolean(
      activeMember &&
      (activeMember.gender ||
        activeMember.notes ||
        (activeMember.nationality && activeMember.nationality !== "Indian")),
    );

  return (
    <div className={`vault-panel ${compact ? "vault-panel-compact" : ""}`}>
      {onChangeRequiredDocs && showTripReqBar && (
        <div className="vault-req-bar">
          <div className="vault-req-header">
            <span className="eyebrow">Required docs for this trip</span>
            <span className="muted-copy">Collected once, reused on all future trips</span>
          </div>
          <div className="vault-req-chips">
            {Array.from(new Set([...COMMON_REQUIRED_DOC_OPTIONS, ...activeReqDocs])).map(
              (docName) => {
                const active = activeReqDocs.some(
                  (item) => item.toLowerCase() === docName.toLowerCase(),
                );
                return (
                  <button
                    key={docName}
                    type="button"
                    className="vault-doc-chip"
                    data-active={active}
                    onClick={() => toggleRequiredDoc(docName)}
                  >
                    {active && <Check size={12} />}
                    <span>{docName}</span>
                  </button>
                );
              },
            )}
            <div className="vault-custom-doc">
              <input
                className="field-control"
                value={customReqDoc}
                onChange={(event) => setCustomReqDoc(event.target.value)}
                placeholder="+ Custom doc (e.g. NOC)"
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    addCustomRequiredDoc();
                  }
                }}
              />
              <Button type="button" variant="outline" size="sm" onClick={addCustomRequiredDoc}>
                Add
              </Button>
            </div>
          </div>
        </div>
      )}

      <section className="lead-form-section">
        <div className="lead-section-head">
          <div className="lead-section-title">
            <span className="lead-step-badge" aria-hidden="true">
              2
            </span>
            <div>
              <span className="lead-section-eyebrow">
                <Users size={13} /> Travellers &amp; Saved Members ({members.length})
              </span>
              <p className="lead-section-sub">
                {selectedSet
                  ? `${selectedCount} selected${expectedTravellers ? ` of ${expectedTravellers} pax` : ""} · Passport & ID vault`
                  : "Family or group travellers saved permanently under this client"}
              </p>
            </div>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={handleAddMember}>
            <UserPlus size={14} /> Add Member
          </Button>
        </div>

        <div className="vault-member-strip">
          {members.map((member, index) => {
            const isActive = activeMember?.id === member.id;
            const isSelected = selectedSet ? selectedSet.has(member.id) : true;
            const readyDocsCount = activeReqDocs.filter((doc) =>
              memberHasDocument(member, doc),
            ).length;
            const expiryState = getPassportExpiryStatus(member.passportExpiry);

            return (
              <div
                key={member.id}
                className="vault-member-card"
                data-active={isActive}
                data-selected={isSelected}
                onClick={() => setActiveMemberId(member.id)}
              >
                <div className="vault-member-card-top">
                  {onToggleMemberId && (
                    <input
                      type="checkbox"
                      aria-label={`Include ${member.name || `Member ${index + 1}`} on this trip`}
                      checked={isSelected}
                      onClick={(event) => event.stopPropagation()}
                      onChange={() => onToggleMemberId(member.id)}
                    />
                  )}
                  <div className="vault-member-title">
                    <strong>{member.name.trim() || `Member ${index + 1}`}</strong>
                    <span className="vault-relation-pill">
                      {member.relation || "Member"} · {member.passengerType ?? "Adult"}
                    </span>
                  </div>
                  {members.length > 1 && (
                    <button
                      type="button"
                      className="vault-remove-btn"
                      aria-label={`Remove ${member.name || `Member ${index + 1}`}`}
                      title="Remove member"
                      onClick={(event) => {
                        event.stopPropagation();
                        handleRemoveMember(member.id);
                      }}
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
                <div className="vault-member-pills">
                  <span
                    className="vault-ready-pill"
                    data-ready={readyDocsCount >= activeReqDocs.length}
                  >
                    Docs {readyDocsCount}/{activeReqDocs.length}
                  </span>
                  {activeReqDocs.map((docName) => {
                    const has = memberHasDocument(member, docName);
                    return (
                      <span key={docName} className="vault-mini-doc" data-has={has}>
                        {has ? "✓" : "•"} {docName}
                      </span>
                    );
                  })}
                  {expiryState && (
                    <span className="vault-expiry-warn" data-state={expiryState}>
                      <AlertTriangle size={11} />
                      {expiryState === "expired" ? "Passport expired" : "Expiring <6m"}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {activeMember && (
          <div className="vault-member-editor">
            <div className="vault-editor-head">
              <div>
                <span className="eyebrow">Active Member Identity</span>
                <h3>{activeMember.name.trim() || "New Traveller"}</h3>
              </div>
              <button
                type="button"
                className="lead-drawer-toggle"
                aria-expanded={extraMemberExpanded}
                onClick={() => setShowExtraMemberFields((prev) => !prev)}
              >
                <span>
                  {extraMemberExpanded ? "Hide contact & notes" : "+ Phone, Email, Gender & Notes"}
                </span>
                {extraMemberExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
              </button>
            </div>

            <div className="lead-grid-4">
              <label className="field-label">
                Full name (as per Passport/ID)
                <input
                  className="field-control"
                  value={activeMember.name}
                  onChange={(event) =>
                    updateMember(activeMember.id, (current) => ({
                      ...current,
                      name: event.target.value,
                    }))
                  }
                  placeholder="Full legal name"
                />
              </label>
              <label className="field-label">
                Traveller Type
                <select
                  className="field-control"
                  value={activeMember.passengerType ?? "Adult"}
                  onChange={(event) =>
                    updateMember(activeMember.id, (current) => ({
                      ...current,
                      passengerType: event.target.value as TravellerAgeCategory,
                    }))
                  }
                >
                  <option value="Adult">Adult</option>
                  <option value="Child">Child</option>
                </select>
              </label>
              <label className="field-label">
                Relation
                <select
                  className="field-control"
                  value={activeMember.relation}
                  onChange={(event) => {
                    const nextRelation = event.target.value;
                    updateMember(activeMember.id, (current) => ({
                      ...current,
                      relation: nextRelation,
                      ...(nextRelation === "Child" ? { passengerType: "Child" as const } : {}),
                    }));
                  }}
                >
                  {MEMBER_RELATIONS.map((rel) => (
                    <option key={rel} value={rel}>
                      {rel}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field-label">
                Date of birth
                <input
                  className="field-control"
                  type="date"
                  value={activeMember.dob ?? ""}
                  onChange={(event) =>
                    updateMember(activeMember.id, (current) => ({
                      ...current,
                      dob: event.target.value,
                    }))
                  }
                />
              </label>
            </div>

            <div className="lead-grid-4">
              <label className="field-label">
                Passport No.
                <input
                  className="field-control"
                  value={activeMember.passportNumber ?? ""}
                  onChange={(event) =>
                    updateMember(activeMember.id, (current) => ({
                      ...current,
                      passportNumber: event.target.value,
                    }))
                  }
                  placeholder="e.g. Z4821904"
                />
              </label>
              <label className="field-label">
                Passport Expiry
                <input
                  className="field-control"
                  type="date"
                  value={activeMember.passportExpiry ?? ""}
                  onChange={(event) =>
                    updateMember(activeMember.id, (current) => ({
                      ...current,
                      passportExpiry: event.target.value,
                    }))
                  }
                />
              </label>
              <label className="field-label">
                Aadhar No.
                <input
                  className="field-control"
                  value={activeMember.aadharNumber ?? ""}
                  onChange={(event) =>
                    updateMember(activeMember.id, (current) => ({
                      ...current,
                      aadharNumber: event.target.value,
                    }))
                  }
                  placeholder="XXXX XXXX XXXX"
                />
              </label>
              <label className="field-label">
                PAN No.
                <input
                  className="field-control"
                  value={activeMember.panNumber ?? ""}
                  onChange={(event) =>
                    updateMember(activeMember.id, (current) => ({
                      ...current,
                      panNumber: event.target.value,
                    }))
                  }
                  placeholder="ABCDE1234F"
                />
              </label>
            </div>

            {extraMemberExpanded && (
              <div className="lead-subpanel">
                <span className="lead-subpanel-label">Member Contact &amp; Preferences</span>
                <div className="lead-grid-3">
                  <label className="field-label">
                    Gender
                    <select
                      className="field-control"
                      value={activeMember.gender ?? ""}
                      onChange={(event) =>
                        updateMember(activeMember.id, (current) => ({
                          ...current,
                          gender: event.target.value as "" | "Male" | "Female" | "Other",
                        }))
                      }
                    >
                      <option value="">Select</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </label>
                  <label className="field-label">
                    Nationality
                    <input
                      className="field-control"
                      value={activeMember.nationality ?? ""}
                      onChange={(event) =>
                        updateMember(activeMember.id, (current) => ({
                          ...current,
                          nationality: event.target.value,
                        }))
                      }
                      placeholder="Indian"
                    />
                  </label>
                  <label className="field-label">
                    Phone
                    <input
                      className="field-control"
                      value={activeMember.phone ?? ""}
                      onChange={(event) =>
                        updateMember(activeMember.id, (current) => ({
                          ...current,
                          phone: event.target.value,
                        }))
                      }
                      placeholder="+91 ..."
                    />
                  </label>
                  <label className="field-label">
                    Email
                    <input
                      className="field-control"
                      type="email"
                      value={activeMember.email ?? ""}
                      onChange={(event) =>
                        updateMember(activeMember.id, (current) => ({
                          ...current,
                          email: event.target.value,
                        }))
                      }
                      placeholder="member@email.com"
                    />
                  </label>
                  <label className="field-label vault-address-span">
                    Travel notes (meal / seat / medical)
                    <input
                      className="field-control"
                      value={activeMember.notes ?? ""}
                      onChange={(event) =>
                        updateMember(activeMember.id, (current) => ({
                          ...current,
                          notes: event.target.value,
                        }))
                      }
                      placeholder="Veg meal, window seat..."
                    />
                  </label>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {activeMember && (
        <section className="lead-form-section">
          <div className="lead-section-head">
            <div className="lead-section-title">
              <span className="lead-step-badge" aria-hidden="true">
                3
              </span>
              <div>
                <span className="lead-section-eyebrow">
                  <FileCheck2 size={13} /> Required Documents for{" "}
                  {activeMember.name.trim() || "this member"}
                </span>
                <p className="lead-section-sub">
                  Upload KYC scans once · Saved permanently to client vault
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="vault-add-req-btn"
              onClick={() => setShowAddReqDoc((current) => !current)}
            >
              <Plus size={13} /> {showAddReqDoc ? "Close" : "Add Document"}
            </Button>
          </div>

          {showAddReqDoc && (
            <div className="vault-inline-req-adder">
              <div className="vault-req-chips">
                {COMMON_REQUIRED_DOC_OPTIONS.filter(
                  (option) =>
                    !activeReqDocs.some((item) => item.toLowerCase() === option.toLowerCase()),
                ).map((option) => (
                  <button
                    key={option}
                    type="button"
                    className="vault-doc-chip"
                    onClick={() => addRequiredDocName(option)}
                  >
                    <Plus size={11} />
                    <span>{option}</span>
                  </button>
                ))}
              </div>
              <div className="vault-inline-req-input-row">
                <input
                  className="field-control"
                  value={inlineReqDoc}
                  onChange={(event) => setInlineReqDoc(event.target.value)}
                  placeholder="Other document name (e.g. Bank Statement, Vaccination, Rent Agreement)"
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      handleAddInlineReqDoc();
                    }
                  }}
                />
                <Button type="button" variant="outline" size="sm" onClick={handleAddInlineReqDoc}>
                  <Plus size={13} /> Add
                </Button>
              </div>
            </div>
          )}

          <div className="vault-checklist">
            {activeReqDocs.map((docName) => {
              const hasDoc = memberHasDocument(activeMember, docName);
              const record = getMemberDocRecord(activeMember, docName);
              const isUploading = uploadingSlot === `${activeMember.id}:${docName}`;
              const canRemoveReq =
                activeReqDocs.length > 1 &&
                (Boolean(onChangeRequiredDocs) ||
                  localExtraReqDocs.some((item) => item.toLowerCase() === docName.toLowerCase()));

              return (
                <div className="vault-check-row" key={docName} data-has={hasDoc}>
                  <div className="vault-check-info">
                    <span className="vault-check-badge" data-has={hasDoc}>
                      {hasDoc ? <Check size={12} /> : <FileText size={12} />}
                      {docName}
                    </span>
                    <span className="muted-copy">
                      {record?.fileName
                        ? `${record.fileName}${record.number ? ` · ${record.number}` : ""}`
                        : hasDoc
                          ? record?.number ||
                            (docName.toLowerCase() === "passport"
                              ? activeMember.passportNumber
                              : docName.toLowerCase().includes("aadhar")
                                ? activeMember.aadharNumber
                                : activeMember.panNumber) ||
                            "Details saved"
                          : "Not collected yet"}
                    </span>
                  </div>
                  <div className="row-actions">
                    {record && (record.fileUrl || record.number) && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="row-action"
                        onClick={() => onPreviewDocument(record, activeMember.name || "Traveller")}
                      >
                        <Eye size={13} /> View
                      </Button>
                    )}
                    <label className="vault-upload-btn">
                      <Upload size={13} />
                      <span>
                        {isUploading ? "Uploading..." : record?.fileUrl ? "Replace" : "Upload"}
                      </span>
                      <input
                        type="file"
                        accept=".pdf,image/*"
                        hidden
                        disabled={isUploading}
                        onChange={(event) => handleQuickFileUpload(activeMember, docName, event)}
                      />
                    </label>
                    {canRemoveReq && (
                      <button
                        type="button"
                        className="vault-remove-btn"
                        aria-label={`Remove ${docName} from required documents`}
                        title={`Remove ${docName}`}
                        onClick={() => removeRequiredDocName(docName)}
                      >
                        <X size={13} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {(activeMember.documents ?? []).length > 0 && (
            <div className="vault-saved-files">
              <span className="price-caption">
                All stored documents ({activeMember.documents.length})
              </span>
              <div className="vault-saved-file-list">
                {activeMember.documents.map((doc) => (
                  <div className="vault-saved-file-row" key={doc.id}>
                    <div>
                      <strong>{doc.label || doc.type}</strong>
                      <span className="person-subline">
                        {[
                          doc.type,
                          doc.number,
                          doc.expiryDate ? `Exp ${doc.expiryDate}` : "",
                          doc.fileName,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    </div>
                    <div className="row-actions">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="row-action"
                        onClick={() => onPreviewDocument(doc, activeMember.name || "Traveller")}
                      >
                        <Eye size={13} /> View
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="row-action"
                        aria-label={`Delete ${doc.label || doc.type}`}
                        onClick={() =>
                          updateMember(activeMember.id, (current) =>
                            removeMemberDocument(current, doc.id),
                          )
                        }
                      >
                        <Trash2 size={13} />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="lead-collapse-bar">
            <button
              type="button"
              className="lead-collapse-trigger"
              aria-expanded={showAttachAdditional}
              onClick={() => setShowAttachAdditional((prev) => !prev)}
            >
              <span className="lead-collapse-title">
                <Paperclip size={13} />
                Attach Additional Document (Visa, Insurance, Tickets)
              </span>
              <span className="lead-collapse-meta">
                {docDraft.fileName ? `Draft: ${docDraft.fileName}` : "Custom upload"}
                {showAttachAdditional ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
              </span>
            </button>
            {showAttachAdditional && (
              <div className="lead-collapse-body">
                <div className="lead-grid-3">
                  <label className="field-label">
                    Document type
                    <select
                      className="field-control"
                      value={docDraft.type}
                      onChange={(event) =>
                        setDocDraft((current) => ({
                          ...current,
                          type: event.target.value as DocumentType,
                        }))
                      }
                    >
                      {DOCUMENT_TYPES.map((type) => (
                        <option key={type} value={type}>
                          {type}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="field-label">
                    Label (optional)
                    <input
                      className="field-control"
                      value={docDraft.label}
                      onChange={(event) =>
                        setDocDraft((current) => ({ ...current, label: event.target.value }))
                      }
                      placeholder="e.g. Schengen Visa / Back page"
                    />
                  </label>
                  <label className="field-label">
                    Doc number
                    <input
                      className="field-control"
                      value={docDraft.number}
                      onChange={(event) =>
                        setDocDraft((current) => ({ ...current, number: event.target.value }))
                      }
                      placeholder="ID / Passport / Visa no."
                    />
                  </label>
                  <label className="field-label">
                    Expiry date (optional)
                    <input
                      className="field-control"
                      type="date"
                      value={docDraft.expiryDate}
                      onChange={(event) =>
                        setDocDraft((current) => ({ ...current, expiryDate: event.target.value }))
                      }
                    />
                  </label>
                  <label className="field-label">
                    File (PDF / Image)
                    <div className="vault-file-input-wrap">
                      <label className="vault-upload-btn">
                        <Upload size={13} />
                        <span>
                          {uploadingSlot === "draft"
                            ? "Uploading..."
                            : docDraft.fileName || "Choose file"}
                        </span>
                        <input
                          type="file"
                          accept=".pdf,image/*"
                          hidden
                          disabled={uploadingSlot === "draft"}
                          onChange={handleDraftFileSelect}
                        />
                      </label>
                    </div>
                  </label>
                  <div className="vault-add-doc-action">
                    <Button type="button" variant="outline" onClick={handleSaveDocumentDraft}>
                      <Plus size={14} /> Save Document
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
