import {
  BadgePercent,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  FileText,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  PhoneCall,
  PhoneMissed,
  Plane,
  Send,
  Sparkles,
  StickyNote,
  Users,
  XCircle,
} from "lucide-react";
import { useId, useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import {
  addDaysToIsoDate,
  buildMailtoUrl,
  buildTelUrl,
  buildWhatsAppFollowUpUrl,
  getFollowUpUrgency,
  getPipelineColumn,
} from "@/lib/lead-utils";
import type {
  Lead,
  LeadFollowUp,
  LeadFollowUpChannel,
  LeadFollowUpOutcome,
  LeadStatus,
} from "@/lib/travel-data";
import { formatCurrency } from "@/lib/travel-finance";
import { nextScopedId } from "@/lib/travel-pipeline";

const LOG_CHANNELS: LeadFollowUpChannel[] = [
  "Call",
  "WhatsApp",
  "Email",
  "Meeting",
  "Quote Follow-up",
  "Note",
];

type OutcomeMeta = {
  value: LeadFollowUpOutcome;
  shortLabel: string;
  tone: "positive" | "info" | "warning" | "danger" | "neutral";
};

const OUTCOME_ITEMS: OutcomeMeta[] = [
  { value: "Connected", shortLabel: "Connected", tone: "info" },
  { value: "Callback Requested", shortLabel: "Callback", tone: "warning" },
  { value: "Quote Shared", shortLabel: "Quote Shared", tone: "info" },
  { value: "Interested", shortLabel: "Interested", tone: "positive" },
  { value: "Price Negotiating", shortLabel: "Negotiating", tone: "warning" },
  { value: "Confirmed / Ready to Book", shortLabel: "Ready to Book", tone: "positive" },
  { value: "No Answer", shortLabel: "No Answer", tone: "neutral" },
  { value: "Not Interested", shortLabel: "Not Interested", tone: "danger" },
];

const QUICK_NOTES = [
  "Shared package & pricing on WhatsApp",
  "Called client — discussed dates & hotel options",
  "No answer — will try again tomorrow",
  "Client requested revised quote / lower budget option",
  "Client confirmed! Ready to book & pay advance",
  "Waiting for passport copies & confirmation",
];

function renderChannelIcon(channel: LeadFollowUpChannel, size = 13) {
  switch (channel) {
    case "Call":
      return <Phone size={size} />;
    case "WhatsApp":
      return <MessageCircle size={size} />;
    case "Email":
      return <Mail size={size} />;
    case "Meeting":
      return <Users size={size} />;
    case "Quote Follow-up":
      return <Send size={size} />;
    case "Note":
    default:
      return <StickyNote size={size} />;
  }
}

function renderOutcomeIcon(outcome: LeadFollowUpOutcome, size = 13) {
  switch (outcome) {
    case "Connected":
      return <PhoneCall size={size} />;
    case "No Answer":
      return <PhoneMissed size={size} />;
    case "Callback Requested":
      return <Clock size={size} />;
    case "Quote Shared":
      return <FileText size={size} />;
    case "Interested":
      return <Sparkles size={size} />;
    case "Price Negotiating":
      return <BadgePercent size={size} />;
    case "Confirmed / Ready to Book":
      return <CheckCircle2 size={size} />;
    case "Not Interested":
      return <XCircle size={size} />;
  }
}

function getLeadInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "LD";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

export type FollowUpSubmission = {
  leadId: string;
  entry: LeadFollowUp;
  nextFollowUpDate: string;
  nextFollowUpTime: string;
  nextFollowUpType: LeadFollowUpChannel;
  nextStatus: LeadStatus;
};

export function LeadFollowUpModal({
  lead,
  statusOptions,
  todayIso,
  toIsoDateInput,
  tripDateLabel,
  onSaveFollowUp,
  onConfirmAndBook,
  onCancel,
}: {
  lead: Lead;
  statusOptions: LeadStatus[];
  todayIso: string;
  toIsoDateInput: (value: string) => string;
  tripDateLabel: (value: string) => string;
  onSaveFollowUp: (submission: FollowUpSubmission) => void;
  onConfirmAndBook?: (submission: FollowUpSubmission) => void;
  onCancel: () => void;
}) {
  const summaryInputId = useId();
  const defaultNextDate = addDaysToIsoDate(todayIso, 2);
  const [channel, setChannel] = useState<LeadFollowUpChannel>(lead.followUpType ?? "Call");
  const [outcome, setOutcome] = useState<LeadFollowUpOutcome>("Connected");
  const [note, setNote] = useState("");
  const [notePulseKey, setNotePulseKey] = useState(0);
  const [nextDate, setNextDate] = useState(
    toIsoDateInput(lead.followUp) || defaultNextDate,
  );
  const [nextTime, setNextTime] = useState(lead.followUpTime ?? "11:00");
  const [nextChannel, setNextChannel] = useState<LeadFollowUpChannel>(
    lead.followUpType ?? "Call",
  );
  const [nextStatus, setNextStatus] = useState<LeadStatus>(
    lead.status === "New" ? "Contacted" : lead.status,
  );

  const history = [...(lead.followUps ?? [])].reverse();
  const urgency = getFollowUpUrgency(lead.followUp, lead.status);
  const telUrl = buildTelUrl(lead.phone);
  const whatsappUrl = buildWhatsAppFollowUpUrl(lead);
  const mailtoUrl = buildMailtoUrl(lead);
  const isClosingStage = nextStatus === "Won" || nextStatus === "Lost";

  const tomorrowIso = addDaysToIsoDate(todayIso, 1);
  const threeDaysIso = addDaysToIsoDate(todayIso, 3);
  const oneWeekIso = addDaysToIsoDate(todayIso, 7);

  const stageIndex = Math.max(0, statusOptions.indexOf(nextStatus));
  const stageProgressPercent =
    statusOptions.length > 1 ? (stageIndex / (statusOptions.length - 1)) * 100 : 100;

  const handleOutcomeChange = (val: LeadFollowUpOutcome) => {
    setOutcome(val);
    if (val === "Quote Shared" && getPipelineColumn(nextStatus) === "Proposal sent") {
      setNextStatus("Proposal sent");
    } else if (val === "Confirmed / Ready to Book") {
      setNextStatus("Won");
      setNextDate("");
    } else if (val === "Not Interested") {
      setNextStatus("Lost");
      setNextDate("");
    }
  };

  const applyQuickNote = (template: string) => {
    setNote(template);
    setNotePulseKey((prev) => prev + 1);
  };

  const buildSubmission = (overrideStatus?: LeadStatus): FollowUpSubmission => {
    const nowTime = new Intl.DateTimeFormat("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    }).format(new Date());

    const entryId = nextScopedId(
      "FU",
      (lead.followUps ?? []).map((item) => item.id),
      4,
    );

    const effectiveStatus = overrideStatus ?? nextStatus;
    const effectiveNextDate =
      effectiveStatus === "Won" || effectiveStatus === "Lost" ? "" : nextDate;
    const formattedNext = effectiveNextDate ? tripDateLabel(effectiveNextDate) : undefined;
    const entry: LeadFollowUp = {
      id: entryId,
      date: `${tripDateLabel(todayIso)} · ${nowTime}`,
      channel,
      outcome,
      note: note.trim() || `${channel} · ${outcome}`,
      ...(formattedNext ? { nextFollowUp: formattedNext, nextChannel } : {}),
      ...(lead.assignedTo ? { loggedBy: lead.assignedTo } : {}),
    };

    return {
      leadId: lead.id,
      entry,
      nextFollowUpDate: effectiveNextDate,
      nextFollowUpTime: effectiveNextDate ? nextTime : "",
      nextFollowUpType: nextChannel,
      nextStatus: effectiveStatus,
    };
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSaveFollowUp(buildSubmission());
  };

  const previewDateText = !isClosingStage && nextDate ? tripDateLabel(nextDate) : "";
  const activeOutcomeMeta =
    OUTCOME_ITEMS.find((item) => item.value === outcome) ?? OUTCOME_ITEMS[0];

  return (
    <div className="followup-studio">
      {/* Top Lead Hero + Quick Reach Out Dock */}
      <div className="followup-hero-banner">
        <div className="followup-hero-identity">
          <div className="followup-avatar-ring" data-urgency={urgency}>
            <span>{getLeadInitials(lead.name)}</span>
            <span className="followup-avatar-dot" aria-hidden="true" />
          </div>
          <div className="followup-hero-copy">
            <div className="followup-summary-top">
              <span className="booking-code">{lead.id}</span>
              <h2 className="followup-lead-name">{lead.name}</h2>
              {lead.priority && (
                <span className="lead-priority-pill" data-priority={lead.priority}>
                  {lead.priority}
                </span>
              )}
              <span className="status-pill" data-status={lead.status}>
                <span aria-hidden="true">•</span>
                {lead.status}
              </span>
            </div>
            <div className="followup-hero-meta-chips">
              <span className="followup-meta-chip">
                <MapPin size={12} /> {lead.destination}
              </span>
              <span className="followup-meta-chip">
                <Users size={12} /> {lead.travellers} pax
              </span>
              <span className="followup-meta-chip">
                {formatCurrency(lead.budget)}
              </span>
              {lead.travelDate && (
                <span className="followup-meta-chip">
                  <Plane size={12} /> Travel {lead.travelDate}
                </span>
              )}
              {lead.assignedTo && (
                <span className="followup-meta-chip">Owner: {lead.assignedTo}</span>
              )}
            </div>
          </div>
        </div>

        <div className="followup-hero-right">
          <div className="followup-schedule-badge" data-urgency={urgency}>
            <CalendarClock size={14} />
            <span>
              {lead.followUp && lead.followUp !== "—"
                ? `Due ${lead.followUp}${lead.followUpTime ? ` · ${lead.followUpTime}` : ""}`
                : "No follow-up scheduled"}
            </span>
          </div>

          <div className="followup-reachout-dock">
            <span className="eyebrow">Quick Reach Out</span>
            <div className="followup-reachout-actions">
              {telUrl && (
                <a
                  href={telUrl}
                  className="followup-contact-btn"
                  data-channel="call"
                  onClick={() => setChannel("Call")}
                >
                  <Phone size={14} /> Call {lead.phone}
                </a>
              )}
              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="followup-contact-btn"
                  data-channel="whatsapp"
                  onClick={() => setChannel("WhatsApp")}
                >
                  <MessageCircle size={14} /> WhatsApp
                </a>
              )}
              {mailtoUrl && (
                <a
                  href={mailtoUrl}
                  className="followup-contact-btn"
                  data-channel="email"
                  onClick={() => setChannel("Email")}
                >
                  <Mail size={14} /> Email
                </a>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Two-Column Studio */}
      <div className="followup-studio-grid">
        {/* Left: Interactive Activity Composer */}
        <form className="followup-composer-card" onSubmit={handleSubmit}>
          <div className="followup-composer-head">
            <div>
              <span className="eyebrow">Log Follow-up Activity</span>
              <p className="muted-copy followup-head-sub">
                Pick channel, capture client vibe, and schedule the next touchpoint
              </p>
            </div>
            <span className="followup-live-tag" data-tone={activeOutcomeMeta.tone}>
              {renderChannelIcon(channel, 12)}
              <span>{channel}</span>
              <span aria-hidden="true">·</span>
              <span>{activeOutcomeMeta.shortLabel}</span>
            </span>
          </div>

          {/* Channel Segmented Rail */}
          <div className="followup-section-block">
            <span className="followup-block-label">Channel used</span>
            <div className="followup-channel-rail" role="group" aria-label="Follow-up channel">
              {LOG_CHANNELS.map((item) => (
                <button
                  key={item}
                  type="button"
                  className="followup-channel-pill"
                  data-channel={item}
                  data-active={channel === item}
                  onClick={() => setChannel(item)}
                >
                  <span className="followup-channel-icon">{renderChannelIcon(item, 13)}</span>
                  <span>{item}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Interactive Outcome Cards + Accessible Synced Select */}
          <div className="followup-section-block">
            <div className="followup-block-head">
              <span className="followup-block-label">Call / chat outcome</span>
              <label className="followup-sr-select-wrap">
                <span className="sr-only">Outcome</span>
                <select
                  aria-label="Outcome"
                  className="sr-only"
                  value={outcome}
                  onChange={(event) =>
                    handleOutcomeChange(event.target.value as LeadFollowUpOutcome)
                  }
                >
                  {OUTCOME_ITEMS.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.value}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="followup-outcome-grid">
              {OUTCOME_ITEMS.map((item) => {
                const isSelected = outcome === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    className="followup-outcome-card"
                    data-tone={item.tone}
                    data-active={isSelected}
                    aria-pressed={isSelected}
                    onClick={() => handleOutcomeChange(item.value)}
                  >
                    <span className="followup-outcome-icon">
                      {renderOutcomeIcon(item.value, 14)}
                    </span>
                    <span className="followup-outcome-label">{item.shortLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Interactive Lead Stage Journey Stepper + Synced Select */}
          <div className="followup-section-block">
            <div className="followup-block-head">
              <span className="followup-block-label">Lead stage progression</span>
              <span className="followup-stage-current" data-status={nextStatus}>
                {nextStatus}
              </span>
              <label className="followup-sr-select-wrap">
                <span className="sr-only">Update lead stage</span>
                <select
                  aria-label="Update lead stage"
                  className="sr-only"
                  value={nextStatus}
                  onChange={(event) => setNextStatus(event.target.value as LeadStatus)}
                >
                  {statusOptions.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="followup-stage-stepper" role="group" aria-label="Lead stage stepper">
              <div className="followup-stage-track" aria-hidden="true">
                <div
                  className="followup-stage-fill"
                  style={{ width: `${stageProgressPercent}%` }}
                />
              </div>
              {statusOptions.map((status, idx) => {
                const isActive = nextStatus === status;
                const isPassed = idx < stageIndex;
                return (
                  <button
                    key={status}
                    type="button"
                    className="followup-stage-node"
                    data-active={isActive}
                    data-passed={isPassed}
                    data-lost={status === "Lost"}
                    onClick={() => setNextStatus(status)}
                  >
                    <span className="followup-stage-dot">
                      {isPassed ? <Check size={10} /> : idx + 1}
                    </span>
                    <span className="followup-stage-name">{status}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quick-Note Chips + Elevated Discussion Summary */}
          <div className="followup-section-block">
            <span className="followup-block-label">Quick templates</span>
            <div className="followup-quick-notes">
              {QUICK_NOTES.map((template) => (
                <button
                  key={template}
                  type="button"
                  className="followup-note-chip"
                  data-active={note === template}
                  onClick={() => applyQuickNote(template)}
                >
                  + {template}
                </button>
              ))}
            </div>

            <div className="followup-note-box" data-pulse-key={notePulseKey}>
              <div className="followup-note-box-top">
                <label htmlFor={summaryInputId} className="followup-block-label">
                  Discussion summary
                </label>
                <span className="muted-copy">{note.length} chars</span>
              </div>
              <textarea
                id={summaryInputId}
                key={notePulseKey > 0 ? "active-note" : "initial-note"}
                className="followup-note-textarea"
                rows={3}
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="What did the client say? Any changes to dates, hotels, or budget?"
              />
            </div>
          </div>

          {/* Animated Next Follow-up Reminder Card */}
          <div className="followup-next-box" data-closing={isClosingStage}>
            <div className="lead-section-head">
              <span className="eyebrow">
                <CalendarClock size={12} className="inline mr-1" />
                Next Follow-up Schedule
              </span>
              <div className="followup-date-presets">
                <button
                  type="button"
                  className="followup-preset-btn"
                  data-active={nextDate === todayIso}
                  onClick={() => setNextDate(todayIso)}
                >
                  Today
                </button>
                <button
                  type="button"
                  className="followup-preset-btn"
                  data-active={nextDate === tomorrowIso}
                  onClick={() => setNextDate(tomorrowIso)}
                >
                  Tomorrow
                </button>
                <button
                  type="button"
                  className="followup-preset-btn"
                  data-active={nextDate === threeDaysIso}
                  onClick={() => setNextDate(threeDaysIso)}
                >
                  +3 Days
                </button>
                <button
                  type="button"
                  className="followup-preset-btn"
                  data-active={nextDate === oneWeekIso}
                  onClick={() => setNextDate(oneWeekIso)}
                >
                  +1 Week
                </button>
                <button
                  type="button"
                  className="followup-preset-btn"
                  data-active={nextDate === ""}
                  onClick={() => setNextDate("")}
                >
                  Clear
                </button>
              </div>
            </div>

            {isClosingStage ? (
              <div className="followup-closing-banner" data-status={nextStatus}>
                {nextStatus === "Won" ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
                <span>
                  {nextStatus === "Won"
                    ? "Lead marked Won — next reminder automatically cleared."
                    : "Lead marked Lost — no follow-up reminder will be scheduled."}
                </span>
              </div>
            ) : (
              <div className="followup-schedule-grid">
                <label className="followup-schedule-field">
                  <span>Next follow-up date</span>
                  <input
                    className="field-control"
                    type="date"
                    value={nextDate}
                    onChange={(event) => setNextDate(event.target.value)}
                  />
                </label>
                <label className="followup-schedule-field">
                  <span>Time</span>
                  <input
                    className="field-control"
                    type="time"
                    value={nextTime}
                    onChange={(event) => setNextTime(event.target.value)}
                  />
                </label>
                <label className="followup-schedule-field">
                  <span>Via channel</span>
                  <select
                    className="field-control"
                    value={nextChannel}
                    onChange={(event) =>
                      setNextChannel(event.target.value as LeadFollowUpChannel)
                    }
                  >
                    {LOG_CHANNELS.filter((item) => item !== "Note").map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            )}
          </div>

          <div className="modal-footer followup-studio-footer">
            <Button type="button" variant="outline" onClick={onCancel}>
              Close
            </Button>
            {onConfirmAndBook && lead.status !== "Won" && lead.status !== "Lost" && (
              <Button
                type="button"
                variant="outline"
                className="followup-confirm-book-btn"
                onClick={() => onConfirmAndBook(buildSubmission("Won"))}
              >
                <Plane size={14} className="followup-plane-icon" /> Log &amp; Book Trip
              </Button>
            )}
            <Button type="submit" className="button-hero followup-submit-btn">
              <Check size={14} /> Log Follow-up
            </Button>
          </div>
        </form>

        {/* Right: Live Entry Preview & Animated Timeline */}
        <aside className="followup-timeline-panel">
          <div className="followup-preview-card">
            <div className="followup-preview-head">
              <span className="eyebrow">Live Activity Preview</span>
              <span className="followup-draft-pulse">
                <span className="followup-draft-dot" aria-hidden="true" />
                Draft
              </span>
            </div>
            <div className="followup-timeline-badges">
              <span className="vault-relation-pill">{channel}</span>
              <span className="followup-outcome-pill" data-tone={activeOutcomeMeta.tone}>
                {outcome}
              </span>
              <span className="followup-preview-stage">→ {nextStatus}</span>
            </div>
            <p className="followup-timeline-note">
              {note.trim() || `${channel} · ${outcome}`}
            </p>
            <span className="person-subline">
              {previewDateText
                ? `Next reminder: ${previewDateText}${nextTime ? ` at ${nextTime}` : ""} (${nextChannel})`
                : isClosingStage
                  ? `Closing as ${nextStatus}`
                  : "No follow-up reminder scheduled"}
            </span>
          </div>

          {lead.notes && (
            <div className="followup-brief-card">
              <span className="eyebrow">Lead Inquiry Brief</span>
              <p className="followup-brief-copy">{lead.notes}</p>
            </div>
          )}

          <div className="followup-history-section">
            <div className="lead-section-head">
              <span className="eyebrow">
                <Clock size={12} className="inline mr-1" />
                Follow-up Timeline ({history.length})
              </span>
            </div>
            {history.length === 0 ? (
              <div className="followup-empty-timeline">
                <div className="followup-empty-orb" aria-hidden="true">
                  <Sparkles size={18} />
                </div>
                <strong>Ready for your first touchpoint</strong>
                <p className="muted-copy">
                  No follow-ups logged yet. Log your first call or message on the left.
                </p>
              </div>
            ) : (
              <div className="followup-timeline">
                {history.map((item, index) => (
                  <div
                    key={item.id}
                    className="followup-timeline-item"
                    style={{ animationDelay: `${Math.min(index, 6) * 55}ms` }}
                  >
                    <span className="followup-timeline-node" aria-hidden="true" />
                    <div className="followup-timeline-card">
                      <div className="followup-timeline-top">
                        <div className="followup-timeline-badges">
                          <span className="vault-relation-pill">
                            {renderChannelIcon(item.channel, 11)} {item.channel}
                          </span>
                          <span className="followup-outcome-pill">{item.outcome}</span>
                        </div>
                        <span className="muted-copy">{item.date}</span>
                      </div>
                      <p className="followup-timeline-note">{item.note}</p>
                      {(item.nextFollowUp || item.loggedBy) && (
                        <span className="person-subline">
                          {item.nextFollowUp
                            ? `Next scheduled: ${item.nextFollowUp}${item.nextChannel ? ` (${item.nextChannel})` : ""}`
                            : ""}
                          {item.nextFollowUp && item.loggedBy ? " · " : ""}
                          {item.loggedBy ? `By ${item.loggedBy}` : ""}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
