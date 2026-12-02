import {
  BedDouble,
  CalendarDays,
  Check,
  Copy,
  Download,
  Megaphone,
  MessageCircle,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  Wallet,
} from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { packageImageFromKey } from "@/lib/desk-api";
import {
  buildGroupTripAnnouncement,
  buildGroupTripWhatsAppUrl,
  computeGroupTripStats,
  exportGroupTripManifestCsv,
  formatGroupDateShort,
  GROUP_MEMBER_STATUSES,
  GROUP_TRIP_STATUSES,
  ROOM_PREFERENCES,
} from "@/lib/group-trips";
import type {
  GroupMemberStatus,
  GroupTrip,
  GroupTripMember,
  GroupTripStatus,
} from "@/lib/travel-data";
import { formatCurrency } from "@/lib/travel-finance";

type BatchSubTab = "members" | "rooming" | "announce";

type StrangersTripsModuleProps = {
  groupTrips: GroupTrip[];
  selectedTripId: string | null;
  onSelectTrip: (tripId: string) => void;
  onNewTrip: () => void;
  onEditTrip: (trip: GroupTrip) => void;
  onDeleteTrip: (trip: GroupTrip) => void;
  onChangeTripStatus: (tripId: string, status: GroupTripStatus) => void;
  onJoinMember: (trip: GroupTrip) => void;
  onEditMember: (trip: GroupTrip, member: GroupTripMember) => void;
  onDeleteMember: (trip: GroupTrip, member: GroupTripMember) => void;
  onChangeMemberStatus: (
    tripId: string,
    memberId: string,
    status: GroupMemberStatus,
  ) => void;
  onCollectMemberPayment: (trip: GroupTrip, member: GroupTripMember) => void;
  onNotify: (message: string) => void;
  renderStatusPill: (status: string) => ReactNode;
};

export function StrangersTripsModule({
  groupTrips,
  selectedTripId,
  onSelectTrip,
  onNewTrip,
  onEditTrip,
  onDeleteTrip,
  onChangeTripStatus,
  onJoinMember,
  onEditMember,
  onDeleteMember,
  onChangeMemberStatus,
  onCollectMemberPayment,
  onNotify,
  renderStatusPill,
}: StrangersTripsModuleProps) {
  const [tripQuery, setTripQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | GroupTripStatus>("All");
  const [memberQuery, setMemberQuery] = useState("");
  const [memberStatusFilter, setMemberStatusFilter] = useState<"All" | GroupMemberStatus>("All");
  const [subTab, setSubTab] = useState<BatchSubTab>("members");
  const [customInviteDraft, setCustomInviteDraft] = useState<string>("");
  const [copiedTripId, setCopiedTripId] = useState<string | null>(null);

  const summary = useMemo(() => {
    let activeBatches = 0;
    let totalOpenSeats = 0;
    let totalJoinedSeats = 0;
    let totalCollected = 0;

    for (const trip of groupTrips) {
      const stats = computeGroupTripStats(trip);
      if (trip.status !== "Completed" && trip.status !== "Cancelled") {
        activeBatches += 1;
        totalOpenSeats += stats.availableSeats;
      }
      totalJoinedSeats += stats.filledSeats;
      totalCollected += stats.totalCollected;
    }

    return {
      activeBatches,
      totalOpenSeats,
      totalJoinedSeats,
      totalCollected,
    };
  }, [groupTrips]);

  const filteredTrips = useMemo(() => {
    const q = tripQuery.trim().toLowerCase();
    return groupTrips.filter((trip) => {
      if (statusFilter !== "All" && trip.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        trip.title.toLowerCase().includes(q) ||
        trip.destination.toLowerCase().includes(q) ||
        (trip.departureCity ?? "").toLowerCase().includes(q) ||
        (trip.captainName ?? "").toLowerCase().includes(q) ||
        trip.id.toLowerCase().includes(q)
      );
    });
  }, [groupTrips, statusFilter, tripQuery]);

  const selectedTrip = useMemo(() => {
    if (filteredTrips.length === 0) {
      return groupTrips.find((trip) => trip.id === selectedTripId) ?? null;
    }
    return (
      filteredTrips.find((trip) => trip.id === selectedTripId) ??
      filteredTrips[0] ??
      null
    );
  }, [filteredTrips, groupTrips, selectedTripId]);

  const selectedStats = useMemo(
    () => (selectedTrip ? computeGroupTripStats(selectedTrip) : null),
    [selectedTrip],
  );

  useEffect(() => {
    if (!selectedTrip) {
      setCustomInviteDraft("");
      return;
    }
    setCustomInviteDraft(buildGroupTripAnnouncement(selectedTrip));
  }, [selectedTrip]);

  const filteredMembers = useMemo(() => {
    if (!selectedTrip) return [];
    const q = memberQuery.trim().toLowerCase();
    return selectedTrip.members.filter((member) => {
      if (memberStatusFilter !== "All" && member.status !== memberStatusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        member.name.toLowerCase().includes(q) ||
        member.phone.toLowerCase().includes(q) ||
        (member.city ?? "").toLowerCase().includes(q) ||
        (member.bookingId ?? "").toLowerCase().includes(q)
      );
    });
  }, [selectedTrip, memberQuery, memberStatusFilter]);

  const handleCopyAnnouncement = async () => {
    if (!selectedTrip) return;
    const text = customInviteDraft.trim() || buildGroupTripAnnouncement(selectedTrip);
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      }
      setCopiedTripId(selectedTrip.id);
      onNotify(`Announcement copied for ${selectedTrip.title}`);
      window.setTimeout(() => {
        setCopiedTripId((current) => (current === selectedTrip.id ? null : current));
      }, 2200);
    } catch {
      onNotify("Copy failed — select and copy text from the box");
    }
  };

  const handleDownloadManifest = () => {
    if (!selectedTrip) return;
    const csv = exportGroupTripManifestCsv(selectedTrip);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${selectedTrip.id.toLowerCase()}-manifest.csv`;
    link.click();
    URL.revokeObjectURL(url);
    onNotify(`Exported ${selectedTrip.members.length} members for ${selectedTrip.id}`);
  };

  return (
    <div className="strangers-module">
      <div className="metric-strip metric-strip-quiet" aria-label="Strangers trips summary">
        <div className="metric-item">
          <span className="metric-label">
            <CalendarDays size={13} /> Active Batches
          </span>
          <strong className="metric-value">
            {String(summary.activeBatches).padStart(2, "0")}
          </strong>
        </div>
        <div className="metric-item">
          <span className="metric-label">
            <Users size={13} /> Open Seats
          </span>
          <strong className="metric-value">{summary.totalOpenSeats}</strong>
        </div>
        <div className="metric-item">
          <span className="metric-label">
            <UserCheck size={13} /> Joined Travellers
          </span>
          <strong className="metric-value">{summary.totalJoinedSeats}</strong>
        </div>
        <div className="metric-item">
          <span className="metric-label">
            <Wallet size={13} /> Collected
          </span>
          <strong className="metric-value">{formatCurrency(summary.totalCollected)}</strong>
        </div>
      </div>

      <div className="filter-row group-controls">
        <label className="list-search">
          <Search size={15} />
          <input
            aria-label="Search strangers trips"
            value={tripQuery}
            onChange={(event) => setTripQuery(event.target.value)}
            placeholder="Search batch, destination, city, captain..."
          />
        </label>
        <label className="filter-select-label">
          <span>Batch Status</span>
          <select
            aria-label="Filter batches by status"
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(event.target.value as "All" | GroupTripStatus)
            }
          >
            <option value="All">All batches</option>
            {GROUP_TRIP_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </label>
        <span className="muted-copy">
          {filteredTrips.length} of {groupTrips.length} batches
        </span>
        <Button className="button-hero" onClick={onNewTrip}>
          <Plus size={15} /> New Strangers Trip
        </Button>
      </div>

      <div className="group-workspace-grid">
        <aside className="group-batches-column" aria-label="Group departure batches">
          {filteredTrips.length === 0 ? (
            <div className="group-empty-card">
              <Users size={22} />
              <strong>No group departures match</strong>
              <p>Announce a new 20, 30, or 50-seat strangers batch to start collecting bookings.</p>
              <Button className="button-hero" size="sm" onClick={onNewTrip}>
                <Plus size={14} /> Announce Batch
              </Button>
            </div>
          ) : (
            filteredTrips.map((trip) => {
              const stats = computeGroupTripStats(trip);
              const isSelected = selectedTrip?.id === trip.id;
              const cover = packageImageFromKey(trip.imageKey, trip.destination);
              return (
                <button
                  key={trip.id}
                  type="button"
                  className="group-batch-card"
                  data-selected={isSelected}
                  onClick={() => onSelectTrip(trip.id)}
                >
                  <div className="group-batch-card-head">
                    <img
                      className="group-batch-thumb"
                      src={cover}
                      alt={trip.destination}
                    />
                    <div className="group-batch-card-meta">
                      <div className="group-batch-card-top">
                        <span className="booking-code">{trip.id}</span>
                        {renderStatusPill(trip.status)}
                      </div>
                      <strong className="group-batch-title">{trip.title}</strong>
                      <span className="group-batch-route">
                        {trip.destination}
                        {trip.departureCity ? ` · Ex-${trip.departureCity}` : ""} ·{" "}
                        {formatGroupDateShort(trip.departureDate)}
                      </span>
                    </div>
                  </div>
                  <div className="group-batch-progress-wrap">
                    <div className="group-batch-progress-labels">
                      <span>
                        <strong>{stats.filledSeats}</strong> / {stats.totalSeats} seats
                      </span>
                      <span>
                        {stats.availableSeats > 0
                          ? `${stats.availableSeats} left`
                          : "Batch full"}
                      </span>
                    </div>
                    <div className="group-progress-track" aria-hidden="true">
                      <div
                        className="group-progress-fill"
                        style={{ width: `${stats.fillPercent}%` }}
                      />
                    </div>
                  </div>
                  <div className="group-batch-card-foot">
                    <span>
                      {trip.nights}N/{trip.days}D
                      {trip.captainName ? ` · Lead: ${trip.captainName}` : ""}
                    </span>
                    <strong>{formatCurrency(trip.pricePerPerson)} / seat</strong>
                  </div>
                </button>
              );
            })
          )}
        </aside>

        <section className="group-detail-column" aria-label="Selected batch details">
          {!selectedTrip || !selectedStats ? (
            <div className="group-empty-card group-empty-detail">
              <Megaphone size={24} />
              <strong>Select or announce a Strangers Trip</strong>
              <p>
                Plan an open group departure (20, 30, or 50 seats), share the
                announcement, and track solo &amp; small-group joiners in one place.
              </p>
              <Button className="button-hero" onClick={onNewTrip}>
                <Plus size={15} /> New Strangers Trip
              </Button>
            </div>
          ) : (
            <div className="group-detail-shell">
              <div className="group-detail-header">
                <div className="group-detail-identity">
                  <img
                    className="group-detail-cover"
                    src={packageImageFromKey(selectedTrip.imageKey, selectedTrip.destination)}
                    alt={selectedTrip.destination}
                  />
                  <div>
                    <div className="group-detail-badges">
                      <span className="booking-code">{selectedTrip.id}</span>
                      <select
                        aria-label="Batch status"
                        className="group-status-select"
                        value={selectedTrip.status}
                        onChange={(event) =>
                          onChangeTripStatus(
                            selectedTrip.id,
                            event.target.value as GroupTripStatus,
                          )
                        }
                      >
                        {GROUP_TRIP_STATUSES.map((status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </select>
                      {selectedTrip.minSeats ? (
                        <span
                          className="group-quorum-pill"
                          data-reached={selectedStats.quorumReached}
                        >
                          {selectedStats.quorumReached
                            ? `Min ${selectedTrip.minSeats} reached`
                            : `Needs ${selectedStats.seatsToQuorum} more for min ${selectedTrip.minSeats}`}
                        </span>
                      ) : null}
                    </div>
                    <h2 className="group-detail-title">{selectedTrip.title}</h2>
                    <p className="group-detail-sub">
                      {selectedTrip.destination}
                      {selectedTrip.departureCity
                        ? ` · Ex-${selectedTrip.departureCity}`
                        : ""}{" "}
                      · {formatGroupDateShort(selectedTrip.departureDate)}
                      {selectedTrip.returnDate
                        ? ` – ${formatGroupDateShort(selectedTrip.returnDate)}`
                        : ""}{" "}
                      · {selectedTrip.nights}N/{selectedTrip.days}D
                      {selectedTrip.captainName
                        ? ` · Captain: ${selectedTrip.captainName}`
                        : ""}
                    </p>
                  </div>
                </div>

                <div className="group-detail-actions">
                  <Button
                    className="button-hero"
                    onClick={() => onJoinMember(selectedTrip)}
                  >
                    <UserPlus size={15} /> Join Member
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => setSubTab("announce")}
                  >
                    <Megaphone size={14} /> Announce
                  </Button>
                  <Button
                    variant="outline"
                    onClick={handleDownloadManifest}
                    aria-label="Export manifest CSV"
                    title="Download passenger manifest CSV"
                  >
                    <Download size={14} /> CSV
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="icon-action-btn"
                    aria-label={`Edit ${selectedTrip.title}`}
                    title="Edit batch"
                    onClick={() => onEditTrip(selectedTrip)}
                  >
                    <Pencil size={15} />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="icon-action-btn icon-action-delete"
                    aria-label={`Delete ${selectedTrip.title}`}
                    title="Delete batch"
                    onClick={() => onDeleteTrip(selectedTrip)}
                  >
                    <Trash2 size={15} />
                  </Button>
                </div>
              </div>

              <div className="group-detail-kpis">
                <div className="group-kpi-box">
                  <span>Seats Filled</span>
                  <strong>
                    {selectedStats.filledSeats} / {selectedStats.totalSeats}
                  </strong>
                </div>
                <div className="group-kpi-box">
                  <span>Available</span>
                  <strong>{selectedStats.availableSeats}</strong>
                </div>
                <div className="group-kpi-box">
                  <span>Waitlist</span>
                  <strong>{selectedStats.waitlistSeats}</strong>
                </div>
                <div className="group-kpi-box">
                  <span>Collected</span>
                  <strong>{formatCurrency(selectedStats.totalCollected)}</strong>
                </div>
                <div className="group-kpi-box">
                  <span>Balance Due</span>
                  <strong>{formatCurrency(selectedStats.totalPending)}</strong>
                </div>
              </div>

              <div className="group-subtabs" role="tablist" aria-label="Batch sections">
                <button
                  type="button"
                  role="tab"
                  aria-selected={subTab === "members"}
                  className="group-subtab-btn"
                  data-active={subTab === "members"}
                  onClick={() => setSubTab("members")}
                >
                  <Users size={14} /> Members ({selectedTrip.members.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={subTab === "rooming"}
                  className="group-subtab-btn"
                  data-active={subTab === "rooming"}
                  onClick={() => setSubTab("rooming")}
                >
                  <BedDouble size={14} /> Rooming &amp; Split
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={subTab === "announce"}
                  className="group-subtab-btn"
                  data-active={subTab === "announce"}
                  onClick={() => setSubTab("announce")}
                >
                  <Megaphone size={14} /> Announce &amp; Share
                </button>
              </div>

              {subTab === "members" && (
                <div className="group-members-panel">
                  <div className="group-member-toolbar">
                    <label className="list-search">
                      <Search size={14} />
                      <input
                        aria-label="Search joined members"
                        value={memberQuery}
                        onChange={(event) => setMemberQuery(event.target.value)}
                        placeholder="Search member name, phone, city, booking..."
                      />
                    </label>
                    <select
                      aria-label="Filter members by status"
                      className="field-control group-member-filter"
                      value={memberStatusFilter}
                      onChange={(event) =>
                        setMemberStatusFilter(
                          event.target.value as "All" | GroupMemberStatus,
                        )
                      }
                    >
                      <option value="All">All statuses</option>
                      {GROUP_MEMBER_STATUSES.map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>
                  </div>

                  {filteredMembers.length === 0 ? (
                    <div className="group-empty-inline">
                      <p>
                        {selectedTrip.members.length === 0
                          ? "No travellers have joined this batch yet."
                          : "No members match your filter."}
                      </p>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => onJoinMember(selectedTrip)}
                      >
                        <UserPlus size={14} /> Add First Member
                      </Button>
                    </div>
                  ) : (
                    <div className="data-surface table-scroll">
                      <table className="data-table data-table-compact">
                        <thead>
                          <tr>
                            <th>Traveller</th>
                            <th>Seats &amp; Room</th>
                            <th>Paid / Due</th>
                            <th>Status</th>
                            <th>Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredMembers.map((member) => {
                            const due = Math.max(
                              0,
                              (member.totalAmount || 0) - (member.paidAmount || 0),
                            );
                            return (
                              <tr key={member.id}>
                                <td>
                                  <div className="group-member-cell">
                                    <strong>{member.name}</strong>
                                    <span>
                                      {member.phone}
                                      {member.city ? ` · ${member.city}` : ""}
                                      {member.gender ? ` · ${member.gender}` : ""}
                                      {member.age ? ` (${member.age})` : ""}
                                    </span>
                                    <div className="group-member-tags">
                                      {member.bookingId && (
                                        <span className="booking-code">
                                          {member.bookingId}
                                        </span>
                                      )}
                                      {member.notes && (
                                        <span className="group-member-note">
                                          {member.notes}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </td>
                                <td>
                                  <div className="group-seat-cell">
                                    <strong>
                                      {member.seats} seat{member.seats > 1 ? "s" : ""}
                                    </strong>
                                    <span>{member.roomPreference ?? "Any"}</span>
                                  </div>
                                </td>
                                <td>
                                  <div className="group-money-cell">
                                    <strong>{formatCurrency(member.paidAmount)}</strong>
                                    <span>
                                      of {formatCurrency(member.totalAmount)}
                                      {due > 0
                                        ? ` · Due ${formatCurrency(due)}`
                                        : " · Settled"}
                                    </span>
                                  </div>
                                </td>
                                <td>
                                  <select
                                    aria-label={`Status for ${member.name}`}
                                    className="group-inline-status"
                                    value={member.status}
                                    onChange={(event) =>
                                      onChangeMemberStatus(
                                        selectedTrip.id,
                                        member.id,
                                        event.target.value as GroupMemberStatus,
                                      )
                                    }
                                  >
                                    {GROUP_MEMBER_STATUSES.map((status) => (
                                      <option key={status} value={status}>
                                        {status}
                                      </option>
                                    ))}
                                  </select>
                                </td>
                                <td>
                                  <div className="group-row-actions">
                                    {due > 0 && member.status !== "Cancelled" && (
                                      <Button
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        onClick={() =>
                                          onCollectMemberPayment(selectedTrip, member)
                                        }
                                      >
                                        Pay
                                      </Button>
                                    )}
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="icon"
                                      className="icon-action-btn"
                                      aria-label={`Edit ${member.name}`}
                                      onClick={() => onEditMember(selectedTrip, member)}
                                    >
                                      <Pencil size={14} />
                                    </Button>
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="icon"
                                      className="icon-action-btn icon-action-delete"
                                      aria-label={`Remove ${member.name}`}
                                      onClick={() => onDeleteMember(selectedTrip, member)}
                                    >
                                      <Trash2 size={14} />
                                    </Button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {subTab === "rooming" && (
                <div className="group-rooming-panel">
                  <div className="group-split-cards">
                    <div className="group-split-card">
                      <h3>Room Sharing Split (Seats)</h3>
                      <ul className="group-split-list">
                        {ROOM_PREFERENCES.map((pref) => (
                          <li key={pref}>
                            <span>{pref}</span>
                            <strong>{selectedStats.roomCounts[pref]} seats</strong>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="group-split-card">
                      <h3>Traveller Pairing &amp; Mix</h3>
                      <ul className="group-split-list">
                        <li>
                          <span>Male</span>
                          <strong>{selectedStats.genderCounts.Male} seats</strong>
                        </li>
                        <li>
                          <span>Female</span>
                          <strong>{selectedStats.genderCounts.Female} seats</strong>
                        </li>
                        <li>
                          <span>Other / Unspecified</span>
                          <strong>
                            {selectedStats.genderCounts.Other +
                              selectedStats.genderCounts.Unspecified}{" "}
                            seats
                          </strong>
                        </li>
                        <li>
                          <span>Solo vs Small Groups</span>
                          <strong>
                            {selectedStats.soloJoinCount} solo ·{" "}
                            {selectedStats.groupJoinCount} groups
                          </strong>
                        </li>
                      </ul>
                    </div>
                  </div>

                  {selectedTrip.highlights && selectedTrip.highlights.length > 0 && (
                    <div className="group-info-block">
                      <h3>Batch Highlights</h3>
                      <div className="quote-inclusions">
                        {selectedTrip.highlights.map((item) => (
                          <span key={item}>
                            <Check size={13} /> {item}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {selectedTrip.notes && (
                    <div className="group-info-block">
                      <h3>Operations Notes</h3>
                      <p className="muted-copy">{selectedTrip.notes}</p>
                    </div>
                  )}
                </div>
              )}

              {subTab === "announce" && (
                <div className="group-announce-panel">
                  <div className="group-announce-head">
                    <div>
                      <h3>Ready-to-Post Announcement</h3>
                      <p className="muted-copy">
                        Share on WhatsApp broadcast, Instagram story, or community groups.
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setCustomInviteDraft(buildGroupTripAnnouncement(selectedTrip))
                      }
                    >
                      Refresh Live Seats
                    </Button>
                  </div>

                  <textarea
                    aria-label="Announcement invite message"
                    className="field-control group-announce-textarea"
                    rows={8}
                    value={customInviteDraft}
                    onChange={(event) => setCustomInviteDraft(event.target.value)}
                  />

                  <div className="group-announce-actions">
                    <Button
                      type="button"
                      className="button-hero"
                      onClick={() => void handleCopyAnnouncement()}
                    >
                      {copiedTripId === selectedTrip.id ? (
                        <>
                          <Check size={14} /> Copied!
                        </>
                      ) : (
                        <>
                          <Copy size={14} /> Copy Announcement
                        </>
                      )}
                    </Button>
                    <a
                      className="group-whatsapp-link"
                      href={buildGroupTripWhatsAppUrl(selectedTrip, customInviteDraft)}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <MessageCircle size={15} /> Share on WhatsApp
                    </a>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
