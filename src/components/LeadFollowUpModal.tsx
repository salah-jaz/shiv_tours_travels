import {
  CalendarClock,
  Check,
  Clock,
  Mail,
  MessageCircle,
  Phone,
  Plane,
  Send,
  Users,
} from "lucide-react";
import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import {
  addDaysToIsoDate,
  buildMailtoUrl,
  buildTelUrl,
  buildWhatsAppFollowUpUrl,
  getFollowUpUrgency,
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

const OUTCOMES: LeadFollowUpOutcome[] = [
  "Connected",
  "No Answer",
  "Callback Requested",
  "Quote Shared",
  "Interested",
  "Price Negotiating",
  "Confirmed / Ready to Book",
  "Not Interested",
];

const QUICK_NOTES = [
  "Shared package & pricing on WhatsApp",
  "Called client — discussed dates & hotel options",
  "No answer — will try again tomorrow",
  "Client requested revised quote / lower budget option",
  "Client confirmed! Ready to book & pay advance",
  "Waiting for passport copies & confirmation",
];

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
  const defaultNextDate = addDaysToIsoDate(todayIso, 2);
  const [channel, setChannel] = useState<LeadFollowUpChannel>(lead.followUpType ?? "Call");
  const [outcome, setOutcome] = useState<LeadFollowUpOutcome>("Connected");
  const [note, setNote] = useState("");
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

  return (
    <div className="followup-modal-stack">
      <div className="followup-lead-summary">
        <div>
          <div className="followup-summary-top">
            <span className="booking-code">{lead.id}</span>
            <strong>{lead.name}</strong>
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
          <span className="person-subline">
            {lead.destination} · {lead.travellers} pax · {formatCurrency(lead.budget)}
            {lead.travelDate ? ` · Travel ${lead.travelDate}` : ""}
          </span>
        </div>
        <div className="followup-schedule-badge" data-urgency={urgency}>
          <CalendarClock size={14} />
          <span>
            {lead.followUp && lead.followUp !== "—"
              ? `Due ${lead.followUp}${lead.followUpTime ? ` · ${lead.followUpTime}` : ""}`
              : "No follow-up scheduled"}
          </span>
        </div>
      </div>

      <div className="followup-reachout-bar">
        <span className="eyebrow">Quick Reach Out</span>
        <div className="followup-reachout-actions">
          {telUrl && (
            <a
              href={telUrl}
              className="followup-contact-btn"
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
              onClick={() => setChannel("Email")}
            >
              <Mail size={14} /> Email
            </a>
          )}
        </div>
      </div>

      <form className="followup-log-form" onSubmit={handleSubmit}>
        <div className="lead-section-head">
          <span className="eyebrow">Log Follow-up Activity</span>
          <span className="muted-copy">Record outcome &amp; schedule next reminder</span>
        </div>

        <div className="followup-channel-row" role="group" aria-label="Follow-up channel">
          {LOG_CHANNELS.map((item) => (
            <button
              key={item}
              type="button"
              className="vault-doc-chip"
              data-active={channel === item}
              onClick={() => setChannel(item)}
            >
              {item === "Call" ? (
                <Phone size={12} />
              ) : item === "WhatsApp" ? (
                <MessageCircle size={12} />
              ) : item === "Email" ? (
                <Mail size={12} />
              ) : item === "Meeting" ? (
                <Users size={12} />
              ) : (
                <Send size={12} />
              )}
              <span>{item}</span>
            </button>
          ))}
        </div>

        <div className="form-grid">
          <label className="field-label">
            Outcome
            <select
              className="field-control"
              value={outcome}
              onChange={(event) => {
                const val = event.target.value as LeadFollowUpOutcome;
                setOutcome(val);
                if (val === "Quote Shared" && nextStatus !== "Won" && nextStatus !== "Lost") {
                  setNextStatus("Proposal sent");
                } else if (val === "Interested" && (nextStatus === "New" || nextStatus === "Contacted")) {
                  setNextStatus("Qualified");
                } else if (val === "Confirmed / Ready to Book") {
                  setNextStatus("Won");
                  setNextDate("");
                } else if (val === "Not Interested") {
                  setNextStatus("Lost");
                  setNextDate("");
                }
              }}
            >
              {OUTCOMES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
          <label className="field-label">
            Update lead stage
            <select
              className="field-control"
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

        <div className="followup-quick-notes">
          {QUICK_NOTES.map((template) => (
            <button
              key={template}
              type="button"
              className="followup-note-chip"
              onClick={() => setNote(template)}
            >
              + {template}
            </button>
          ))}
        </div>

        <label className="field-label">
          Discussion summary
          <textarea
            className="field-control"
            rows={2}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="What did the client say? Any changes to dates, hotels, or budget?"
          />
        </label>

        <div className="followup-next-box">
          <div className="lead-section-head">
            <span className="eyebrow">Next Follow-up Schedule</span>
            <div className="followup-date-presets">
              <button
                type="button"
                className="followup-preset-btn"
                onClick={() => setNextDate(todayIso)}
              >
                Today
              </button>
              <button
                type="button"
                className="followup-preset-btn"
                onClick={() => setNextDate(addDaysToIsoDate(todayIso, 1))}
              >
                Tomorrow
              </button>
              <button
                type="button"
                className="followup-preset-btn"
                onClick={() => setNextDate(addDaysToIsoDate(todayIso, 3))}
              >
                +3 Days
              </button>
              <button
                type="button"
                className="followup-preset-btn"
                onClick={() => setNextDate(addDaysToIsoDate(todayIso, 7))}
              >
                +1 Week
              </button>
              <button
                type="button"
                className="followup-preset-btn"
                onClick={() => setNextDate("")}
              >
                Clear
              </button>
            </div>
          </div>

          <div className="form-grid three">
            <label className="field-label">
              Next follow-up date
              <input
                className="field-control"
                type="date"
                value={nextDate}
                onChange={(event) => setNextDate(event.target.value)}
              />
            </label>
            <label className="field-label">
              Time
              <input
                className="field-control"
                type="time"
                value={nextTime}
                onChange={(event) => setNextTime(event.target.value)}
              />
            </label>
            <label className="field-label">
              Via channel
              <select
                className="field-control"
                value={nextChannel}
                onChange={(event) => setNextChannel(event.target.value as LeadFollowUpChannel)}
              >
                {LOG_CHANNELS.filter((item) => item !== "Note").map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        <div className="modal-footer">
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
              <Plane size={14} /> Log &amp; Book Trip
            </Button>
          )}
          <Button type="submit" className="button-hero">
            <Check size={14} /> Log Follow-up
          </Button>
        </div>
      </form>

      <div className="followup-history-section">
        <div className="lead-section-head">
          <span className="eyebrow">
            <Clock size={12} className="inline mr-1" />
            Follow-up Timeline ({history.length})
          </span>
        </div>
        {history.length === 0 ? (
          <p className="muted-copy">No follow-ups logged yet. Log your first call or message above.</p>
        ) : (
          <div className="followup-timeline">
            {history.map((item) => (
              <div key={item.id} className="followup-timeline-item">
                <div className="followup-timeline-top">
                  <div className="followup-timeline-badges">
                    <span className="vault-relation-pill">{item.channel}</span>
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
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
