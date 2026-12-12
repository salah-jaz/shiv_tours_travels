import {
  AlarmClock,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Download,
  Eye,
  Flame,
  Layers,
  LayoutGrid,
  List,
  Mail,
  MessageCircle,
  Package,
  Pencil,
  Phone,
  Plane,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Target,
  Trash2,
  Upload,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { Fragment, useEffect, useMemo, useState, type ReactNode } from "react";

import type { DeskUser } from "@/lib/auth-users";
import { Button } from "@/components/ui/button";
import {
  buildMailtoUrl,
  buildTelUrl,
  buildWhatsAppFollowUpUrl,
  exportLeadsCsv,
  formatRelativeLeadAge,
  getLeadCallbackInfo,
  getLeadInitials,
  getPipelineColumn,
  isGroupTripLead,
  isPackageLead,
  matchesCallbackRange,
  sortLeadsForCallbacks,
  type CallbackRangeKey,
  type PipelineColumnKey,
} from "@/lib/lead-utils";
import type { GroupTrip, Lead, LeadPriority, LeadStatus } from "@/lib/travel-data";
import { formatCurrency } from "@/lib/travel-finance";
import { handleExpandableRowClick } from "@/lib/utils";

export type LeadsSubTab = "pipeline" | "callbacks";
export type LeadsViewMode = "board" | "list";
export type LeadsTripKindFilter = "all" | "custom" | "package" | "group";
type LeadsSortKey = "default" | "budget_desc" | "urgent" | "score_desc";

type LeadsModuleProps = {
  leads: Lead[];
  groupTrips?: GroupTrip[];
  query: string;
  onQueryChange: (value: string) => void;
  leadFilter: string;
  onLeadFilterChange: (value: string) => void;
  leadFollowUpFilter: string;
  onLeadFollowUpFilterChange: (value: string) => void;
  statusOptions: LeadStatus[];
  expandedLeadIds: Record<string, boolean>;
  onToggleExpandLead: (leadId: string) => void;
  onOpenNewLead: () => void;
  onOpenNewLeadForStage?: (status: LeadStatus) => void;
  onBulkUpdateLeads?: (leadIds: string[], patch: Partial<Lead>) => void;
  onOpenImportLeads: () => void;
  onViewLead: (lead: Lead) => void;
  onEditLead: (lead: Lead) => void;
  onDeleteLead: (lead: Lead) => void;
  onOpenFollowUp: (lead: Lead) => void;
  onMoveLeadColumn: (
    leadId: string,
    column: PipelineColumnKey,
    options?: { targetLeadId?: string; position?: "before" | "after" },
  ) => void;
  onChangeLeadStatus: (leadId: string, status: LeadStatus) => void;
  onAdvanceLead: (leadId: string) => void;
  onMarkLeadLost: (leadId: string) => void;
  onBookLead: (lead: Lead) => void;
  onJoinGroupTripFromLead?: (lead: Lead, preferredTripId?: string) => void;
  onOpenTripBuilder: (lead: Lead) => void;
  onRefreshReminders: () => void;
  onNotify?: (message: string) => void;
  renderStatusPill: (status: string) => ReactNode;
  assignableUsers?: DeskUser[];
  isAdmin?: boolean;
  currentUserName?: string;
};

const PIPELINE_COLUMNS: {
  key: PipelineColumnKey;
  label: string;
  emptyText: string;
  quickStatus: LeadStatus | null;
}[] = [
  { key: "New", label: "New", emptyText: "Drop inquiries here", quickStatus: "New" },
  {
    key: "Contacted",
    label: "Contacted",
    emptyText: "Drop inquiries here",
    quickStatus: "Contacted",
  },
  {
    key: "Proposal sent",
    label: "Proposal sent",
    emptyText: "Drop inquiries here",
    quickStatus: null,
  },
  { key: "Won", label: "Won", emptyText: "Drop inquiries here", quickStatus: null },
  { key: "Lost", label: "Lost", emptyText: "Drop inquiries here", quickStatus: "Lost" },
];

const PROPOSAL_SENT_STATUSES: LeadStatus[] = ["Qualified", "Proposal sent"];
const KANBAN_INITIAL_LIMIT = 3;

function formatCompactINR(value: number) {
  if (value >= 10000000) return `₹${(value / 10000000).toFixed(1)}Cr`;
  if (value >= 100000) return `₹${(value / 100000).toFixed(1)}L`;
  if (value >= 1000) return `₹${Math.round(value / 1000)}K`;
  return `₹${value}`;
}

export function computeLeadScore(lead: Lead): number {
  let score = 20;
  if (lead.phone?.trim()) score += 15;
  if (lead.email?.trim()) score += 10;
  if (lead.travelDate?.trim()) score += 15;
  if ((lead.budget || 0) > 0) score += 15;
  if ((lead.followUps?.length ?? 0) > 0) score += 10;
  if (lead.quoteId) score += 10;
  if (lead.priority === "Hot") score += 5;
  return Math.min(100, score);
}

function downloadLeadsCsvFile(leadsToExport: Lead[], filename: string) {
  const csv = exportLeadsCsv(leadsToExport);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function LeadsModule({
  leads,
  groupTrips = [],
  query,
  onQueryChange,
  leadFilter,
  onLeadFilterChange,
  leadFollowUpFilter,
  onLeadFollowUpFilterChange,
  statusOptions,
  expandedLeadIds,
  onToggleExpandLead,
  onOpenNewLead,
  onOpenNewLeadForStage,
  onBulkUpdateLeads,
  onOpenImportLeads,
  onViewLead,
  onEditLead,
  onDeleteLead,
  onOpenFollowUp,
  onMoveLeadColumn,
  onChangeLeadStatus,
  onAdvanceLead,
  onMarkLeadLost,
  onBookLead,
  onJoinGroupTripFromLead,
  onOpenTripBuilder,
  onRefreshReminders,
  onNotify,
  renderStatusPill,
  assignableUsers = [],
  isAdmin = true,
  currentUserName = "",
}: LeadsModuleProps) {
  const [subTab, setSubTab] = useState<LeadsSubTab>("pipeline");
  const [viewMode, setViewMode] = useState<LeadsViewMode>("board");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [quickFiltersOpen, setQuickFiltersOpen] = useState(false);

  useEffect(() => {
    if (!quickFiltersOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setQuickFiltersOpen(false);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [quickFiltersOpen]);
  const [columnQuickFilter, setColumnQuickFilter] = useState<"All" | PipelineColumnKey>("All");
  const [priorityFilter, setPriorityFilter] = useState<"All" | LeadPriority>("All");
  const [ownerFilter, setOwnerFilter] = useState<string>("All");
  const [sourceFilter, setSourceFilter] = useState<string>("All");
  const [tripKindFilter, setTripKindFilter] = useState<LeadsTripKindFilter>("all");
  const [sortBy, setSortBy] = useState<LeadsSortKey>("default");
  const [selectedLeadIds, setSelectedLeadIds] = useState<string[]>([]);
  const [bulkOwnerValue, setBulkOwnerValue] = useState("");

  const [callbackRange, setCallbackRange] = useState<CallbackRangeKey>("today");
  const [callbackOwnerFilter, setCallbackOwnerFilter] = useState<string>("All");
  const [callbackSearch, setCallbackSearch] = useState("");
  const [showHowTo, setShowHowTo] = useState(false);

  const [draggingLeadId, setDraggingLeadId] = useState<string | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<PipelineColumnKey | null>(null);
  const [dragOverCard, setDragOverCard] = useState<{
    leadId: string;
    position: "before" | "after";
  } | null>(null);
  const [expandedColumns, setExpandedColumns] = useState<
    Partial<Record<PipelineColumnKey, boolean>>
  >({});

  const groupTripById = useMemo(
    () => new Map(groupTrips.map((trip) => [trip.id, trip])),
    [groupTrips],
  );

  const tripKindCounts = useMemo(() => {
    let group = 0;
    let packageCount = 0;
    for (const lead of leads) {
      if (isGroupTripLead(lead)) {
        group += 1;
      } else if (isPackageLead(lead)) {
        packageCount += 1;
      }
    }
    return {
      all: leads.length,
      package: packageCount,
      group,
      custom: leads.length - group - packageCount,
    };
  }, [leads]);

  const ownerOptions = useMemo(() => {
    const names = new Set<string>();
    for (const user of assignableUsers) {
      if (user.status === "Active" && user.name.trim()) {
        names.add(user.name.trim());
      }
    }
    for (const lead of leads) {
      if (lead.assignedTo?.trim()) names.add(lead.assignedTo.trim());
    }
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  }, [assignableUsers, leads]);

  const sourceBreakdown = useMemo(() => {
    const counts = new Map<string, number>();
    for (const lead of leads) {
      if (lead.source) counts.set(lead.source, (counts.get(lead.source) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([source, count]) => ({ source, count }))
      .sort((a, b) => b.count - a.count);
  }, [leads]);

  const sourceOptions = useMemo(
    () => sourceBreakdown.map((item) => item.source).sort((a, b) => a.localeCompare(b)),
    [sourceBreakdown],
  );

  const pipelineSummary = useMemo(() => {
    const colCounts: Record<PipelineColumnKey, number> = {
      New: 0,
      Contacted: 0,
      "Proposal sent": 0,
      Won: 0,
      Lost: 0,
    };
    const colBudgets: Record<PipelineColumnKey, number> = {
      New: 0,
      Contacted: 0,
      "Proposal sent": 0,
      Won: 0,
      Lost: 0,
    };
    let totalValue = 0;
    let hotCount = 0;

    for (const lead of leads) {
      const col = getPipelineColumn(lead.status);
      colCounts[col] += 1;
      colBudgets[col] += lead.budget || 0;
      if (lead.status !== "Lost") {
        totalValue += lead.budget || 0;
      }
      if (lead.priority === "Hot" && lead.status !== "Won" && lead.status !== "Lost") {
        hotCount += 1;
      }
    }

    const winRate = leads.length > 0 ? Math.round((colCounts.Won / leads.length) * 100) : 0;

    return {
      colCounts,
      colBudgets,
      totalValue,
      hotCount,
      winRate,
    };
  }, [leads]);

  const callbackStats = useMemo(() => {
    let overdue = 0;
    let today = 0;
    let thisWeek = 0;
    let next30Days = 0;
    let allOpen = 0;
    let unscheduled = 0;

    for (const lead of leads) {
      const info = getLeadCallbackInfo(lead);
      if (!info.isOpen) continue;
      allOpen += 1;
      if (info.isOverdue) overdue += 1;
      if (info.isToday) today += 1;
      if (info.isThisWeek) thisWeek += 1;
      if (info.isNext30Days) next30Days += 1;
      if (info.isUnscheduled) unscheduled += 1;
    }

    return {
      overdue,
      today,
      dueNow: overdue + today,
      thisWeek,
      next30Days,
      allOpen,
      unscheduled,
    };
  }, [leads]);

  const filteredPipelineLeads = useMemo(() => {
    const normalized = query.toLowerCase().trim();
    const matched = leads.filter((lead) => {
      const matchesSearch =
        normalized.length === 0 ||
        `${lead.id} ${lead.name} ${lead.email} ${lead.phone} ${lead.whatsapp ?? ""} ${lead.city ?? ""} ${lead.company ?? ""} ${lead.destination} ${lead.tripType ?? ""} ${lead.assignedTo ?? ""} ${lead.source} ${lead.status} ${lead.notes}`
          .toLowerCase()
          .includes(normalized);
      const matchesStage = leadFilter === "All leads" || lead.status === leadFilter;
      const matchesColumn =
        columnQuickFilter === "All" || getPipelineColumn(lead.status) === columnQuickFilter;
      const info = getLeadCallbackInfo(lead);
      const matchesFollowUp =
        leadFollowUpFilter === "All" ||
        (leadFollowUpFilter === "Due Now" && (info.isOverdue || info.isToday)) ||
        (leadFollowUpFilter === "Overdue" && info.isOverdue) ||
        (leadFollowUpFilter === "Due Today" && info.isToday) ||
        (leadFollowUpFilter === "This Week" && info.isThisWeek) ||
        (leadFollowUpFilter === "Upcoming" && info.urgency === "upcoming") ||
        (leadFollowUpFilter === "Hot" && lead.priority === "Hot") ||
        (leadFollowUpFilter === "Unscheduled" && info.isUnscheduled);
      const matchesPriority = priorityFilter === "All" || lead.priority === priorityFilter;
      const matchesOwner =
        ownerFilter === "All" ||
        (ownerFilter === "__unassigned__"
          ? !lead.assignedTo?.trim()
          : lead.assignedTo?.trim() === ownerFilter);
      const matchesSource = sourceFilter === "All" || lead.source === sourceFilter;
      const matchesTripKind =
        tripKindFilter === "all" ||
        (tripKindFilter === "group"
          ? isGroupTripLead(lead)
          : tripKindFilter === "package"
            ? isPackageLead(lead)
            : !isGroupTripLead(lead) && !isPackageLead(lead));

      return (
        matchesSearch &&
        matchesStage &&
        matchesColumn &&
        matchesFollowUp &&
        matchesPriority &&
        matchesOwner &&
        matchesSource &&
        matchesTripKind
      );
    });

    if (sortBy === "budget_desc") {
      return [...matched].sort((a, b) => (b.budget || 0) - (a.budget || 0));
    }
    if (sortBy === "urgent") {
      return sortLeadsForCallbacks(matched);
    }
    if (sortBy === "score_desc") {
      return [...matched].sort((a, b) => computeLeadScore(b) - computeLeadScore(a));
    }
    return matched;
  }, [
    columnQuickFilter,
    leadFilter,
    leadFollowUpFilter,
    leads,
    ownerFilter,
    priorityFilter,
    query,
    sortBy,
    sourceFilter,
    tripKindFilter,
  ]);

  const activeFilterCount = [
    leadFilter !== "All leads",
    columnQuickFilter !== "All",
    leadFollowUpFilter !== "All",
    priorityFilter !== "All",
    ownerFilter !== "All",
    sourceFilter !== "All",
    tripKindFilter !== "all",
  ].filter(Boolean).length;

  const clearPipelineFilters = () => {
    onLeadFilterChange("All leads");
    onLeadFollowUpFilterChange("All");
    setColumnQuickFilter("All");
    setPriorityFilter("All");
    setOwnerFilter("All");
    setSourceFilter("All");
    setTripKindFilter("all");
    onQueryChange("");
  };

  const leadsByColumn = useMemo(() => {
    const grouped: Record<PipelineColumnKey, Lead[]> = {
      New: [],
      Contacted: [],
      "Proposal sent": [],
      Won: [],
      Lost: [],
    };
    for (const lead of filteredPipelineLeads) {
      grouped[getPipelineColumn(lead.status)].push(lead);
    }
    return grouped;
  }, [filteredPipelineLeads]);

  const callbackLeads = useMemo(() => {
    const normalized = callbackSearch.toLowerCase().trim();
    const matched = leads.filter((lead) => {
      if (!matchesCallbackRange(lead, callbackRange)) return false;
      const matchesOwner =
        callbackOwnerFilter === "All" ||
        (callbackOwnerFilter === "__unassigned__"
          ? !lead.assignedTo?.trim()
          : lead.assignedTo?.trim() === callbackOwnerFilter);
      if (!matchesOwner) return false;
      if (!normalized) return true;
      const lastNote = lead.followUps?.at(-1)?.note ?? "";
      return `${lead.id} ${lead.name} ${lead.phone} ${lead.destination} ${lead.notes} ${lastNote} ${lead.assignedTo ?? ""}`
        .toLowerCase()
        .includes(normalized);
    });
    return sortLeadsForCallbacks(matched);
  }, [callbackOwnerFilter, callbackRange, callbackSearch, leads]);

  const handleDropOnColumn = (column: PipelineColumnKey, dataTransferId?: string) => {
    const draggedId = draggingLeadId || dataTransferId || "";
    if (draggedId) {
      if (sortBy !== "default") {
        setSortBy("default");
      }
      onMoveLeadColumn(draggedId, column);
    }
    setDraggingLeadId(null);
    setDragOverColumn(null);
    setDragOverCard(null);
  };

  const handleDropOnCard = (
    column: PipelineColumnKey,
    targetLeadId: string,
    position: "before" | "after",
    dataTransferId?: string,
  ) => {
    const draggedId = draggingLeadId || dataTransferId || "";
    if (draggedId && draggedId !== targetLeadId) {
      if (sortBy !== "default") {
        setSortBy("default");
      }
      onMoveLeadColumn(draggedId, column, { targetLeadId, position });
    }
    setDraggingLeadId(null);
    setDragOverColumn(null);
    setDragOverCard(null);
  };

  const handleStageTabClick = (col: "All" | PipelineColumnKey) => {
    setColumnQuickFilter(col);
    if (col === "All" || col === "Proposal sent") {
      onLeadFilterChange("All leads");
    } else {
      onLeadFilterChange(col);
    }
  };

  const activeStageTab: "All" | PipelineColumnKey =
    columnQuickFilter !== "All"
      ? columnQuickFilter
      : leadFilter === "New" ||
          leadFilter === "Contacted" ||
          leadFilter === "Won" ||
          leadFilter === "Lost"
        ? leadFilter
        : PROPOSAL_SENT_STATUSES.includes(leadFilter as LeadStatus)
          ? "Proposal sent"
          : "All";

  const activeQuickFilterCount = [
    activeStageTab !== "All",
    tripKindFilter !== "all",
    sourceFilter !== "All",
  ].filter(Boolean).length;

  const quickToggleLabel = useMemo(() => {
    const parts: string[] = [];
    if (activeStageTab !== "All") {
      parts.push(activeStageTab === "Proposal sent" ? "Proposal Sent" : activeStageTab);
    }
    if (tripKindFilter === "custom") parts.push("Custom");
    if (tripKindFilter === "package") parts.push("Packages");
    if (tripKindFilter === "group") parts.push("Group Trips");
    if (sourceFilter !== "All") parts.push(sourceFilter);
    return parts.length > 0 ? parts.join(" · ") : "Quick Views";
  }, [activeStageTab, sourceFilter, tripKindFilter]);

  const quickToggleCount = activeQuickFilterCount > 0 ? filteredPipelineLeads.length : leads.length;

  const clearQuickFilters = () => {
    handleStageTabClick("All");
    setTripKindFilter("all");
    setSourceFilter("All");
  };

  const selectedSet = useMemo(() => new Set(selectedLeadIds), [selectedLeadIds]);
  const allFilteredSelected =
    filteredPipelineLeads.length > 0 &&
    filteredPipelineLeads.every((lead) => selectedSet.has(lead.id));

  const toggleSelectLead = (leadId: string) => {
    setSelectedLeadIds((current) =>
      current.includes(leadId) ? current.filter((id) => id !== leadId) : [...current, leadId],
    );
  };

  const toggleSelectAllFiltered = () => {
    if (allFilteredSelected) {
      setSelectedLeadIds([]);
    } else {
      setSelectedLeadIds(filteredPipelineLeads.map((lead) => lead.id));
    }
  };

  const handleExportCsv = (subset?: Lead[]) => {
    const target = subset && subset.length > 0 ? subset : filteredPipelineLeads;
    downloadLeadsCsvFile(target, `shiv-leads-${new Date().toISOString().slice(0, 10)}.csv`);
    onNotify?.(`Exported ${target.length} lead${target.length === 1 ? "" : "s"} to CSV`);
  };

  return (
    <div className="leads-workspace">
      {/* Compact Sunlit Leads Command Header */}
      <section className="leads-hero leads-hero-compact" aria-label="Leads command header">
        <div className="leads-hero-art" aria-hidden="true">
          <svg viewBox="0 0 600 140" preserveAspectRatio="xMidYMid slice">
            <circle cx="535" cy="30" r="46" fill="#fdba74" fillOpacity="0.2" />
            <path
              d="M390 120 Q460 45 555 34"
              stroke="#ea580c"
              strokeOpacity="0.18"
              strokeWidth="2"
              strokeDasharray="5 5"
              fill="none"
            />
          </svg>
        </div>

        <div className="leads-hero-inner">
          <div className="leads-hero-copy">
            <div className="leads-hero-title-row">
              <h1>Leads</h1>
              <span className="leads-hero-count-pill">
                {leads.length} · {formatCompactINR(pipelineSummary.totalValue)}
              </span>
              {!isAdmin && currentUserName && (
                <span className="leads-hero-count-pill" title="Showing leads assigned to you">
                  Assigned to {currentUserName}
                </span>
              )}
            </div>
          </div>

          <div className="leads-hero-right">
            <div className="leads-subtab-switch" role="tablist" aria-label="Leads views">
              <button
                type="button"
                role="tab"
                aria-selected={subTab === "pipeline"}
                data-active={subTab === "pipeline"}
                className="leads-subtab-btn"
                onClick={() => setSubTab("pipeline")}
              >
                <LayoutGrid size={14} />
                <span>Pipeline</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={subTab === "callbacks"}
                data-active={subTab === "callbacks"}
                className="leads-subtab-btn"
                onClick={() => setSubTab("callbacks")}
              >
                <CalendarClock size={14} />
                <span>Callbacks</span>
                {callbackStats.dueNow > 0 && (
                  <span
                    className="leads-reminder-badge"
                    data-overdue={callbackStats.overdue > 0}
                    aria-hidden="true"
                  >
                    {callbackStats.dueNow}
                  </span>
                )}
              </button>
            </div>

            <div className="leads-top-actions">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="dash-hero-btn-soft"
                onClick={onOpenImportLeads}
              >
                <Upload size={14} />
                <span>Import</span>
              </Button>
              <Button
                type="button"
                size="sm"
                className="button-hero leads-hero-add"
                aria-label="New Lead"
                onClick={onOpenNewLead}
              >
                <Plus size={14} />
                <span>Add Lead</span>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Fixed Pipeline Insights Strip */}
      <div className="leads-insights-panel">
        <section className="dash-kpi-grid" aria-label="Lead pipeline metrics">
          <button
            type="button"
            className="dash-kpi-card"
            onClick={() => {
              setSubTab("pipeline");
              clearPipelineFilters();
            }}
          >
            <div className="dash-kpi-top">
              <span className="dash-kpi-icon-circle amber">
                <Target size={18} />
              </span>
              <div className="dash-kpi-head-copy">
                <span className="dash-kpi-label">Total Pipeline</span>
                <strong className="dash-kpi-value">
                  {formatCurrency(pipelineSummary.totalValue)}
                </strong>
              </div>
            </div>
            <div className="dash-kpi-foot">
              <span className="dash-pill warning">{leads.length} leads</span>
              <span className="dash-kpi-hint">
                {pipelineSummary.colCounts.New} new ·{" "}
                {pipelineSummary.colCounts.Contacted + pipelineSummary.colCounts["Proposal sent"]}{" "}
                active
              </span>
            </div>
          </button>

          <button
            type="button"
            className="dash-kpi-card"
            onClick={() => {
              setSubTab("pipeline");
              setPriorityFilter((prev) => (prev === "Hot" ? "All" : "Hot"));
            }}
          >
            <div className="dash-kpi-top">
              <span className="dash-kpi-icon-circle purple">
                <Flame size={18} />
              </span>
              <div className="dash-kpi-head-copy">
                <span className="dash-kpi-label">Hot &amp; Active</span>
                <strong className="dash-kpi-value">{pipelineSummary.hotCount}</strong>
              </div>
            </div>
            <div className="dash-kpi-foot">
              <span className="dash-pill purple">
                {pipelineSummary.colCounts["Proposal sent"]} proposal sent
              </span>
              <span className="dash-kpi-hint">
                {formatCompactINR(pipelineSummary.colBudgets["Proposal sent"])} quoted value
              </span>
            </div>
          </button>

          <button
            type="button"
            className="dash-kpi-card"
            onClick={() => {
              setSubTab("pipeline");
              handleStageTabClick("Won");
            }}
          >
            <div className="dash-kpi-top">
              <span className="dash-kpi-icon-circle green">
                <CheckCircle2 size={18} />
              </span>
              <div className="dash-kpi-head-copy">
                <span className="dash-kpi-label">Won Conversions</span>
                <strong className="dash-kpi-value">{pipelineSummary.colCounts.Won}</strong>
              </div>
            </div>
            <div className="dash-kpi-foot">
              <span className="dash-pill positive">{pipelineSummary.winRate}% win rate</span>
              <span className="dash-kpi-hint">
                {formatCompactINR(pipelineSummary.colBudgets.Won)} closed
              </span>
            </div>
          </button>

          <button
            type="button"
            className="dash-kpi-card"
            onClick={() => {
              setCallbackRange(callbackStats.overdue > 0 ? "overdue" : "today");
              setSubTab("callbacks");
            }}
          >
            <div className="dash-kpi-top">
              <span className="dash-kpi-icon-circle blue">
                <AlarmClock size={18} />
              </span>
              <div className="dash-kpi-head-copy">
                <span className="dash-kpi-label">Follow-ups Due</span>
                <strong className="dash-kpi-value">{callbackStats.dueNow}</strong>
              </div>
            </div>
            <div className="dash-kpi-foot">
              <span className="dash-pill blue">{callbackStats.overdue} overdue</span>
              <span className="dash-kpi-hint">{callbackStats.today} due today</span>
            </div>
          </button>
        </section>
      </div>

      {subTab === "pipeline" ? (
        <>
          {/* Simplified Quick-Views Trigger + Search + Filters + View Toggle */}
          <div className="leads-toolbar leads-toolbar-unified">
            <div className="leads-toolbar-left">
              <div className="leads-quick-anchor">
                <button
                  type="button"
                  className="leads-all-trigger"
                  aria-expanded={quickFiltersOpen}
                  aria-label={`Quick view options: ${quickToggleLabel} (${quickToggleCount})`}
                  data-open={quickFiltersOpen}
                  data-active={quickFiltersOpen || activeQuickFilterCount > 0}
                  onClick={() => setQuickFiltersOpen((prev) => !prev)}
                >
                  <Layers size={14} className="leads-all-trigger-icon" />
                  <span className="leads-all-trigger-label">{quickToggleLabel}</span>
                  <b className="leads-all-trigger-count">{quickToggleCount}</b>
                  <ChevronDown size={14} className="leads-all-trigger-arrow" />
                </button>
              </div>

              {activeQuickFilterCount > 0 && (
                <button
                  type="button"
                  className="leads-quick-reset"
                  aria-label="Reset quick filters"
                  onClick={clearQuickFilters}
                >
                  <X size={12} />
                  <span>Reset</span>
                </button>
              )}
            </div>

            <div className="leads-toolbar-right">
              <label className="leads-search-input">
                <Search size={15} />
                <input
                  aria-label="Search leads"
                  value={query}
                  onChange={(event) => onQueryChange(event.target.value)}
                  placeholder="Search leads..."
                />
                {query && (
                  <button
                    type="button"
                    className="search-clear"
                    aria-label="Clear lead search"
                    onClick={() => onQueryChange("")}
                  >
                    <X size={13} />
                  </button>
                )}
              </label>

              <div className="leads-filter-anchor">
                <button
                  type="button"
                  className="leads-filter-trigger"
                  data-active={filtersOpen || activeFilterCount > 0}
                  onClick={() => setFiltersOpen((prev) => !prev)}
                >
                  <SlidersHorizontal size={14} />
                  <span>Filters</span>
                  {activeFilterCount > 0 && (
                    <span className="leads-filter-count">{activeFilterCount}</span>
                  )}
                  <ChevronDown size={13} />
                </button>
              </div>

              <div className="leads-view-toggle" role="group" aria-label="Pipeline display mode">
                <button
                  type="button"
                  className="leads-view-btn"
                  aria-label="Board view"
                  data-active={viewMode === "board"}
                  onClick={() => setViewMode("board")}
                  title="Kanban board view"
                >
                  <LayoutGrid size={15} />
                </button>
                <button
                  type="button"
                  className="leads-view-btn"
                  aria-label="List view"
                  data-active={viewMode === "list"}
                  onClick={() => setViewMode("list")}
                  title="List table view"
                >
                  <List size={15} />
                </button>
              </div>
            </div>
          </div>

          {quickFiltersOpen && (
            <div className="leads-quick-strip" role="region" aria-label="Lead view options">
              <div className="leads-qv-rows">
                <div className="leads-qv-row">
                  <span className="leads-qv-label">Stage</span>
                  <div className="leads-qv-group" role="group" aria-label="Stage quick filters">
                    {(
                      [
                        { key: "All", label: "All", count: leads.length },
                        { key: "New", label: "New", count: pipelineSummary.colCounts.New },
                        {
                          key: "Contacted",
                          label: "Contacted",
                          count: pipelineSummary.colCounts.Contacted,
                        },
                        {
                          key: "Proposal sent",
                          label: "Proposal Sent",
                          count: pipelineSummary.colCounts["Proposal sent"],
                        },
                        { key: "Won", label: "Won", count: pipelineSummary.colCounts.Won },
                        { key: "Lost", label: "Lost", count: pipelineSummary.colCounts.Lost },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.key}
                        type="button"
                        className="leads-qv-item"
                        data-stage={tab.key}
                        data-active={activeStageTab === tab.key}
                        onClick={() => handleStageTabClick(tab.key)}
                      >
                        {tab.key !== "All" && (
                          <i className="leads-qv-dot" data-stage={tab.key} aria-hidden="true" />
                        )}
                        <span>{tab.label}</span>
                        <b>{tab.count}</b>
                      </button>
                    ))}
                  </div>
                  <div className="leads-qv-line-end">
                    {activeQuickFilterCount > 0 && (
                      <button
                        type="button"
                        className="leads-qv-reset-link"
                        onClick={clearQuickFilters}
                      >
                        Reset
                      </button>
                    )}
                    <button
                      type="button"
                      className="leads-qv-close-btn"
                      aria-label="Close quick views"
                      onClick={() => setQuickFiltersOpen(false)}
                    >
                      <X size={13} />
                    </button>
                  </div>
                </div>

                {(leads.length > 0 || groupTrips.length > 0) && (
                  <div className="leads-qv-row">
                    <span className="leads-qv-label">Type</span>
                    <div className="leads-qv-group" role="group" aria-label="Filter by trip type">
                      <button
                        type="button"
                        className="leads-qv-item"
                        data-active={tripKindFilter === "all"}
                        onClick={() => setTripKindFilter("all")}
                      >
                        <span>All</span>
                        <b>{tripKindCounts.all}</b>
                      </button>
                      <button
                        type="button"
                        className="leads-qv-item"
                        data-active={tripKindFilter === "custom"}
                        onClick={() => setTripKindFilter("custom")}
                      >
                        <span>Custom</span>
                        <b>{tripKindCounts.custom}</b>
                      </button>
                      <button
                        type="button"
                        className="leads-qv-item"
                        data-active={tripKindFilter === "package"}
                        onClick={() => setTripKindFilter("package")}
                      >
                        <Package size={12} />
                        <span>Packages</span>
                        <b>{tripKindCounts.package}</b>
                      </button>
                      <button
                        type="button"
                        className="leads-qv-item"
                        data-active={tripKindFilter === "group"}
                        onClick={() => setTripKindFilter("group")}
                      >
                        <Users size={12} />
                        <span>Group Trips</span>
                        <b>{tripKindCounts.group}</b>
                      </button>
                    </div>
                  </div>
                )}

                {sourceBreakdown.length > 0 && (
                  <div className="leads-qv-row">
                    <span className="leads-qv-label">Sources</span>
                    <div className="leads-qv-group" role="group" aria-label="Filter by source">
                      <button
                        type="button"
                        className="leads-qv-item"
                        data-active={sourceFilter === "All"}
                        onClick={() => setSourceFilter("All")}
                      >
                        <span>All</span>
                        <b>{leads.length}</b>
                      </button>
                      {sourceBreakdown.map((item) => (
                        <button
                          key={item.source}
                          type="button"
                          className="leads-qv-item"
                          data-active={sourceFilter === item.source}
                          onClick={() =>
                            setSourceFilter((prev) => (prev === item.source ? "All" : item.source))
                          }
                        >
                          <span>{item.source}</span>
                          <b>{item.count}</b>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {filtersOpen && (
            <div className="leads-filter-drawer">
              <label className="leads-filter-field">
                <span>Stage</span>
                <select
                  value={leadFilter}
                  onChange={(event) => {
                    setColumnQuickFilter("All");
                    onLeadFilterChange(event.target.value);
                  }}
                >
                  <option value="All leads">All leads</option>
                  {statusOptions.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </label>

              <label className="leads-filter-field">
                <span>Follow-up</span>
                <select
                  value={leadFollowUpFilter}
                  onChange={(event) => onLeadFollowUpFilterChange(event.target.value)}
                >
                  <option value="All">All follow-ups</option>
                  <option value="Due Now">Due now (Overdue + Today)</option>
                  <option value="Overdue">Overdue</option>
                  <option value="Due Today">Due today</option>
                  <option value="This Week">This week</option>
                  <option value="Upcoming">Upcoming</option>
                  <option value="Unscheduled">Unscheduled</option>
                </select>
              </label>

              <label className="leads-filter-field">
                <span>Priority</span>
                <select
                  value={priorityFilter}
                  onChange={(event) =>
                    setPriorityFilter(event.target.value as "All" | LeadPriority)
                  }
                >
                  <option value="All">All priorities</option>
                  <option value="Hot">Hot</option>
                  <option value="Warm">Warm</option>
                  <option value="Cold">Cold</option>
                </select>
              </label>

              <label className="leads-filter-field">
                <span>Owner</span>
                <select
                  value={ownerFilter}
                  onChange={(event) => setOwnerFilter(event.target.value)}
                >
                  <option value="All">All owners</option>
                  {ownerOptions.map((owner) => (
                    <option key={owner} value={owner}>
                      {owner}
                    </option>
                  ))}
                  <option value="__unassigned__">Unassigned</option>
                </select>
              </label>

              <label className="leads-filter-field">
                <span>Source</span>
                <select
                  value={sourceFilter}
                  onChange={(event) => setSourceFilter(event.target.value)}
                >
                  <option value="All">All sources</option>
                  {sourceOptions.map((src) => (
                    <option key={src} value={src}>
                      {src}
                    </option>
                  ))}
                </select>
              </label>

              <label className="leads-filter-field">
                <span>Sort</span>
                <select
                  aria-label="Sort leads"
                  value={sortBy}
                  onChange={(event) => setSortBy(event.target.value as LeadsSortKey)}
                >
                  <option value="default">Default</option>
                  <option value="budget_desc">Highest Budget</option>
                  <option value="urgent">Urgent Follow-up</option>
                  <option value="score_desc">Highest Score</option>
                </select>
              </label>

              <div className="leads-filter-actions">
                <span className="muted-copy">
                  {filteredPipelineLeads.length} of {leads.length}
                </span>
                <Button type="button" variant="outline" size="sm" onClick={() => handleExportCsv()}>
                  <Download size={13} /> Export CSV
                </Button>
                {activeFilterCount > 0 && (
                  <button
                    type="button"
                    className="followup-preset-btn"
                    onClick={clearPipelineFilters}
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>
          )}

          {viewMode === "board" ? (
            <div className="leads-kanban-grid" aria-label="Leads pipeline board">
              {PIPELINE_COLUMNS.map((column) => {
                const items = leadsByColumn[column.key];
                const columnBudget = items.reduce((sum, item) => sum + (item.budget || 0), 0);
                const isDropActive = dragOverColumn === column.key;
                const isColumnExpanded = Boolean(expandedColumns[column.key]);
                const hasMoreCards = items.length > KANBAN_INITIAL_LIMIT;
                const visibleItems =
                  hasMoreCards && !isColumnExpanded ? items.slice(0, KANBAN_INITIAL_LIMIT) : items;
                const hiddenCount = Math.max(0, items.length - KANBAN_INITIAL_LIMIT);

                return (
                  <section
                    key={column.key}
                    className="leads-kanban-col"
                    data-column={column.key}
                    data-drag-over={isDropActive}
                    aria-label={`${column.label} column`}
                    onDragOver={(event) => {
                      event.preventDefault();
                      if (dragOverColumn !== column.key) {
                        setDragOverColumn(column.key);
                      }
                      if (dragOverCard) {
                        setDragOverCard(null);
                      }
                    }}
                    onDragLeave={(event) => {
                      if (event.currentTarget.contains(event.relatedTarget as Node | null)) {
                        return;
                      }
                      if (dragOverColumn === column.key) {
                        setDragOverColumn(null);
                      }
                      setDragOverCard(null);
                    }}
                    onDrop={(event) => {
                      event.preventDefault();
                      handleDropOnColumn(column.key, event.dataTransfer?.getData("text/plain"));
                    }}
                  >
                    <header className="leads-kanban-col-head">
                      <div className="leads-kanban-col-left">
                        <i
                          className="leads-kanban-col-dot"
                          data-column={column.key}
                          aria-hidden="true"
                        />
                        <span className="leads-kanban-col-title">{column.label}</span>
                        <span className="leads-kanban-col-count">{items.length}</span>
                      </div>
                      <span className="leads-kanban-col-budget">
                        {formatCompactINR(columnBudget)}
                      </span>
                    </header>

                    <div className="leads-kanban-col-body">
                      {items.length === 0 ? (
                        <div className="leads-kanban-empty">{column.emptyText}</div>
                      ) : (
                        visibleItems.map((lead) => {
                          const callbackInfo = getLeadCallbackInfo(lead);
                          const followUpCount = lead.followUps?.length ?? 0;
                          const lastLog =
                            followUpCount > 0 ? lead.followUps![followUpCount - 1] : undefined;
                          const snippet =
                            lastLog?.note ||
                            lead.notes ||
                            (lead.tripType ? `${lead.tripType} trip` : "");
                          const telUrl = buildTelUrl(lead.phone);
                          const waUrl = buildWhatsAppFollowUpUrl(lead);
                          const paxLabel =
                            lead.adults !== undefined
                              ? `${lead.adults}A${lead.children ? `+${lead.children}C` : ""}${lead.infants ? `+${lead.infants}I` : ""}`
                              : `${lead.travellers} pax`;
                          const score = computeLeadScore(lead);
                          const isCardExpanded = Boolean(expandedLeadIds[lead.id]);
                          const isGroupLead = isGroupTripLead(lead);
                          const linkedBatch = lead.groupTripId
                            ? groupTripById.get(lead.groupTripId)
                            : undefined;

                          return (
                            <article
                              key={lead.id}
                              className="leads-kanban-card"
                              data-column={column.key}
                              data-expanded={isCardExpanded}
                              data-dragging={draggingLeadId === lead.id}
                              data-drop-position={
                                dragOverCard?.leadId === lead.id ? dragOverCard.position : undefined
                              }
                              draggable
                              onDragStart={(event) => {
                                setDraggingLeadId(lead.id);
                                event.dataTransfer.setData("text/plain", lead.id);
                                event.dataTransfer.effectAllowed = "move";
                              }}
                              onDragOver={(event) => {
                                event.preventDefault();
                                event.stopPropagation();
                                if (dragOverColumn !== column.key) {
                                  setDragOverColumn(column.key);
                                }
                                if (draggingLeadId === lead.id) {
                                  if (dragOverCard) setDragOverCard(null);
                                  return;
                                }
                                const rect = event.currentTarget.getBoundingClientRect();
                                let position: "before" | "after" = "after";
                                if (rect.height > 0) {
                                  position =
                                    event.clientY < rect.top + rect.height / 2 ? "before" : "after";
                                } else if (draggingLeadId) {
                                  const draggedIdx = items.findIndex(
                                    (i) => i.id === draggingLeadId,
                                  );
                                  const targetIdx = items.findIndex((i) => i.id === lead.id);
                                  if (draggedIdx !== -1 && targetIdx !== -1) {
                                    position = draggedIdx > targetIdx ? "before" : "after";
                                  }
                                }
                                if (
                                  dragOverCard?.leadId !== lead.id ||
                                  dragOverCard?.position !== position
                                ) {
                                  setDragOverCard({ leadId: lead.id, position });
                                }
                              }}
                              onDrop={(event) => {
                                event.preventDefault();
                                event.stopPropagation();
                                const dataId = event.dataTransfer?.getData("text/plain");
                                const draggedId = draggingLeadId || dataId || "";
                                if (!draggedId || draggedId === lead.id) {
                                  setDraggingLeadId(null);
                                  setDragOverColumn(null);
                                  setDragOverCard(null);
                                  return;
                                }
                                const rect = event.currentTarget.getBoundingClientRect();
                                let position: "before" | "after" = "after";
                                if (rect.height > 0) {
                                  position =
                                    event.clientY < rect.top + rect.height / 2 ? "before" : "after";
                                } else {
                                  const draggedIdx = items.findIndex((i) => i.id === draggedId);
                                  const targetIdx = items.findIndex((i) => i.id === lead.id);
                                  if (draggedIdx !== -1 && targetIdx !== -1) {
                                    position = draggedIdx > targetIdx ? "before" : "after";
                                  }
                                }
                                handleDropOnCard(column.key, lead.id, position, dataId);
                              }}
                              onDragEnd={() => {
                                setDraggingLeadId(null);
                                setDragOverColumn(null);
                                setDragOverCard(null);
                              }}
                            >
                              <div className="leads-card-top">
                                <div className="leads-card-identity">
                                  <div className="leads-card-name-row">
                                    <strong className="leads-card-name" title={lead.name}>
                                      {lead.name}
                                    </strong>
                                  </div>
                                  <div className="leads-card-trip-row">
                                    <span
                                      className="leads-card-subtitle"
                                      title={`${lead.destination.trim() || "Destination TBD"}${lead.nights ? ` · ${lead.nights}N` : ""}`}
                                    >
                                      {lead.destination.trim() || "Destination TBD"}
                                      {lead.nights ? ` · ${lead.nights}N` : ""}
                                    </span>
                                    {lead.priority && (
                                      <span
                                        className="lead-priority-pill"
                                        data-priority={lead.priority}
                                      >
                                        {lead.priority}
                                      </span>
                                    )}
                                  </div>
                                  <div className="leads-card-budget-row">
                                    <strong className="leads-card-budget">
                                      {formatCurrency(lead.budget)}
                                    </strong>
                                    <span className="leads-card-pax">· {paxLabel}</span>
                                  </div>
                                </div>
                              </div>

                              {isCardExpanded && (
                                <div className="leads-card-expanded">
                                  {(callbackInfo.isOpen || lastLog) && (
                                    <div className="leads-card-status-strip">
                                      {callbackInfo.isOpen && (
                                        <div
                                          className="leads-card-reminder"
                                          data-urgency={
                                            callbackInfo.isUnscheduled
                                              ? "unscheduled"
                                              : callbackInfo.urgency
                                          }
                                        >
                                          <CalendarClock size={12} />
                                          <span>{callbackInfo.reminderLabel}</span>
                                        </div>
                                      )}
                                      {lastLog && (
                                        <div className="leads-card-lastlog">
                                          {followUpCount} log{followUpCount > 1 ? "s" : ""} · Last:{" "}
                                          {lastLog.channel} ({lastLog.outcome})
                                        </div>
                                      )}
                                    </div>
                                  )}

                                  <div className="leads-card-meta-row">
                                    <span className="leads-card-owner">
                                      <span className="leads-card-owner-dot" aria-hidden="true">
                                        {getLeadInitials(lead.assignedTo || lead.source)}
                                      </span>
                                      <span>
                                        {lead.assignedTo
                                          ? `Owner: ${lead.assignedTo}`
                                          : "Unassigned"}
                                      </span>
                                    </span>
                                    <span className="leads-card-source-tag">{lead.source}</span>
                                  </div>

                                  {isGroupLead && (
                                    <div className="leads-card-group-strip">
                                      <span className="lead-group-badge">
                                        <Users size={11} />
                                        {linkedBatch
                                          ? `${linkedBatch.id} · ${linkedBatch.title}`
                                          : lead.groupTripId
                                            ? lead.groupTripId
                                            : "Group Trip"}
                                      </span>
                                      {lead.roomPreference && (
                                        <span className="leads-card-room-tag">
                                          {lead.roomPreference}
                                        </span>
                                      )}
                                    </div>
                                  )}

                                  {lead.phone && (
                                    <a
                                      href={telUrl || "#"}
                                      className="leads-card-phone"
                                      onClick={(event) => {
                                        if (!telUrl) event.preventDefault();
                                      }}
                                    >
                                      <Phone size={12} />
                                      <span>{lead.phone}</span>
                                    </a>
                                  )}
                                  {snippet && (
                                    <div className="leads-card-snippet" title={snippet}>
                                      {snippet}
                                    </div>
                                  )}
                                  <div className="leads-card-expanded-meta">
                                    <span>
                                      {lead.city ? `${lead.city} · ` : ""}
                                      {formatRelativeLeadAge(lead.createdAt)}
                                    </span>
                                    <span
                                      className="leads-score-badge"
                                      title="Lead readiness score"
                                    >
                                      Score {score}%
                                    </span>
                                  </div>
                                  {column.key === "Proposal sent" && (
                                    <select
                                      aria-label={`Stage for ${lead.name}`}
                                      className="leads-card-stage-select"
                                      value={lead.status}
                                      onChange={(event) =>
                                        onChangeLeadStatus(
                                          lead.id,
                                          event.target.value as LeadStatus,
                                        )
                                      }
                                    >
                                      {PROPOSAL_SENT_STATUSES.map((st) => (
                                        <option key={st} value={st}>
                                          {st}
                                        </option>
                                      ))}
                                      <option value="Won">Won</option>
                                      <option value="Lost">Lost</option>
                                    </select>
                                  )}
                                </div>
                              )}

                              <div className="leads-card-footer">
                                <div className="leads-card-crud">
                                  <button
                                    type="button"
                                    className="leads-card-icon-btn"
                                    aria-label={`View lead ${lead.name}`}
                                    title="View lead"
                                    onClick={() => onViewLead(lead)}
                                  >
                                    <Eye size={13} />
                                  </button>
                                  <button
                                    type="button"
                                    className="leads-card-icon-btn"
                                    aria-label={`Edit lead ${lead.name}`}
                                    title="Edit lead"
                                    onClick={() => onEditLead(lead)}
                                  >
                                    <Pencil size={13} />
                                  </button>
                                  <button
                                    type="button"
                                    className="leads-card-icon-btn is-danger"
                                    aria-label={`Delete lead ${lead.name}`}
                                    title="Delete lead"
                                    onClick={() => onDeleteLead(lead)}
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                </div>

                                <div className="leads-card-actions">
                                  {isCardExpanded && waUrl && callbackInfo.isOpen && (
                                    <a
                                      href={waUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="leads-card-wa-btn"
                                      aria-label={`WhatsApp ${lead.name}`}
                                      title="WhatsApp follow-up"
                                    >
                                      <MessageCircle size={12} />
                                    </a>
                                  )}
                                  {callbackInfo.isOpen && (
                                    <button
                                      type="button"
                                      className="leads-card-action-btn"
                                      aria-label={`Follow up lead ${lead.name}`}
                                      onClick={() => onOpenFollowUp(lead)}
                                    >
                                      <CalendarClock size={12} />
                                      <span>Follow up</span>
                                    </button>
                                  )}
                                  {callbackInfo.isOpen &&
                                    lead.status !== "New" &&
                                    lead.status !== "Contacted" &&
                                    (isGroupLead ? (
                                      <button
                                        type="button"
                                        className="leads-card-confirm-btn"
                                        aria-label={`Join batch for lead ${lead.name}`}
                                        onClick={() =>
                                          onJoinGroupTripFromLead
                                            ? onJoinGroupTripFromLead(lead, lead.groupTripId)
                                            : onBookLead(lead)
                                        }
                                        title="Move to Won & join group batch"
                                      >
                                        <Users size={12} />
                                        <span>Join Batch</span>
                                      </button>
                                    ) : (
                                      <button
                                        type="button"
                                        className="leads-card-confirm-btn"
                                        aria-label={`Confirm and book lead ${lead.name}`}
                                        onClick={() => onBookLead(lead)}
                                        title="Move to Won"
                                      >
                                        <CheckCircle2 size={12} />
                                        <span>Confirm</span>
                                      </button>
                                    ))}
                                  {lead.status === "Won" && !lead.bookingId && (
                                    <button
                                      type="button"
                                      className="leads-card-confirm-btn"
                                      aria-label={`Book trip for ${lead.name}`}
                                      onClick={() => onBookLead(lead)}
                                    >
                                      <Plane size={12} />
                                      <span>Book Trip</span>
                                    </button>
                                  )}
                                  {lead.status === "Won" && lead.bookingId && (
                                    <span className="leads-card-booked-tag">
                                      Booked · {lead.bookingId}
                                    </span>
                                  )}
                                  {lead.status === "Lost" && (
                                    <button
                                      type="button"
                                      className="leads-card-action-btn"
                                      aria-label={`Quote and reopen lead ${lead.name}`}
                                      onClick={() => onMoveLeadColumn(lead.id, "Proposal sent")}
                                      title="Create quotation & move to Proposal sent"
                                    >
                                      <RefreshCw size={12} />
                                      <span>Quote &amp; Reopen</span>
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    className="leads-card-icon-btn leads-card-expand-btn"
                                    aria-expanded={isCardExpanded}
                                    aria-label={`${isCardExpanded ? "Collapse" : "Expand"} details for ${lead.name}`}
                                    title={isCardExpanded ? "Hide details" : "Show more details"}
                                    onClick={() => onToggleExpandLead(lead.id)}
                                  >
                                    {isCardExpanded ? (
                                      <ChevronUp size={14} />
                                    ) : (
                                      <ChevronDown size={14} />
                                    )}
                                  </button>
                                </div>
                              </div>
                            </article>
                          );
                        })
                      )}
                      {hasMoreCards && (
                        <button
                          type="button"
                          className="leads-col-view-more"
                          aria-expanded={isColumnExpanded}
                          aria-label={
                            isColumnExpanded
                              ? `Show less in ${column.label}`
                              : `View more in ${column.label}`
                          }
                          onClick={() =>
                            setExpandedColumns((prev) => ({
                              ...prev,
                              [column.key]: !prev[column.key],
                            }))
                          }
                        >
                          {isColumnExpanded ? (
                            <>
                              <ChevronUp size={13} />
                              <span>Show less</span>
                            </>
                          ) : (
                            <>
                              <ChevronDown size={13} />
                              <span>View more ({hiddenCount})</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>

                    {column.quickStatus && (
                      <button
                        type="button"
                        className="leads-col-quick-add"
                        aria-label={`Add enquiry to ${column.label}`}
                        onClick={() =>
                          onOpenNewLeadForStage
                            ? onOpenNewLeadForStage(column.quickStatus!)
                            : onOpenNewLead()
                        }
                      >
                        <Plus size={13} /> Add enquiry
                      </button>
                    )}
                  </section>
                );
              })}
            </div>
          ) : (
            <div className="leads-list-wrap">
              {selectedLeadIds.length > 0 && (
                <div className="leads-bulk-bar" role="region" aria-label="Bulk lead actions">
                  <span className="leads-bulk-count">
                    <UserCheck size={14} /> {selectedLeadIds.length} selected
                  </span>
                  <div className="leads-bulk-controls">
                    {onBulkUpdateLeads && (
                      <>
                        {isAdmin && (
                          <div className="leads-bulk-owner">
                            <input
                              type="text"
                              list="leads-bulk-owner-options"
                              aria-label="Bulk assign owner"
                              placeholder="Assign owner..."
                              value={bulkOwnerValue}
                              onChange={(event) => setBulkOwnerValue(event.target.value)}
                            />
                            <datalist id="leads-bulk-owner-options">
                              {assignableUsers
                                .filter((u) => u.status === "Active")
                                .map((u) => (
                                  <option key={u.id} value={u.name} />
                                ))}
                            </datalist>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={!bulkOwnerValue.trim()}
                              onClick={() => {
                                const trimmed = bulkOwnerValue.trim();
                                const matchedUser = assignableUsers.find(
                                  (u) =>
                                    u.name.trim().toLowerCase() === trimmed.toLowerCase() ||
                                    u.username.trim().toLowerCase() === trimmed.toLowerCase(),
                                );
                                onBulkUpdateLeads(selectedLeadIds, {
                                  assignedTo: matchedUser ? matchedUser.name : trimmed,
                                  ...(matchedUser ? { assignedUserId: matchedUser.id } : {}),
                                });
                                setBulkOwnerValue("");
                              }}
                            >
                              Assign
                            </Button>
                          </div>
                        )}
                        {(["Hot", "Warm", "Cold"] as LeadPriority[]).map((prio) => (
                          <Button
                            key={prio}
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => onBulkUpdateLeads(selectedLeadIds, { priority: prio })}
                          >
                            Set {prio}
                          </Button>
                        ))}
                      </>
                    )}
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        handleExportCsv(
                          filteredPipelineLeads.filter((lead) => selectedSet.has(lead.id)),
                        )
                      }
                    >
                      <Download size={13} /> Export Selected
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setSelectedLeadIds([])}
                    >
                      Clear
                    </Button>
                  </div>
                </div>
              )}

              <div className="data-surface table-scroll">
                <table className="data-table data-table-compact">
                  <thead>
                    <tr>
                      <th className="leads-check-col">
                        <input
                          type="checkbox"
                          aria-label="Select all visible leads"
                          checked={allFilteredSelected}
                          onChange={toggleSelectAllFiltered}
                        />
                      </th>
                      <th>Lead</th>
                      <th>Trip</th>
                      <th>Budget</th>
                      <th>Score</th>
                      <th>Owner</th>
                      <th>Follow-up</th>
                      <th>Stage</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPipelineLeads.map((lead) => {
                      const info = getLeadCallbackInfo(lead);
                      const followUpCount = lead.followUps?.length ?? 0;
                      const lastLog =
                        followUpCount > 0 ? lead.followUps![followUpCount - 1] : undefined;
                      const isExpanded = Boolean(expandedLeadIds[lead.id]);
                      const paxBreakdown =
                        lead.adults !== undefined
                          ? `${lead.adults}A${lead.children ? `+${lead.children}C` : ""}${lead.infants ? `+${lead.infants}I` : ""}`
                          : `${lead.travellers} pax`;
                      const waUrl = buildWhatsAppFollowUpUrl(lead);
                      const telUrl = buildTelUrl(lead.phone);
                      const score = computeLeadScore(lead);
                      const isGroupLead = isGroupTripLead(lead);
                      const linkedBatch = lead.groupTripId
                        ? groupTripById.get(lead.groupTripId)
                        : undefined;

                      return (
                        <Fragment key={lead.id}>
                          <tr
                            className={`is-expandable-row${isExpanded ? " is-expanded-parent" : ""}`}
                            onClick={(event) =>
                              handleExpandableRowClick(event, () => onToggleExpandLead(lead.id))
                            }
                          >
                            <td className="leads-check-col">
                              <input
                                type="checkbox"
                                aria-label={`Select lead ${lead.name}`}
                                checked={selectedSet.has(lead.id)}
                                onChange={() => toggleSelectLead(lead.id)}
                              />
                            </td>
                            <td>
                              <div className="table-id-cluster">
                                <button
                                  type="button"
                                  className="row-expand-btn"
                                  aria-expanded={isExpanded}
                                  aria-label={`${isExpanded ? "Collapse" : "Expand"} lead ${lead.name}`}
                                  onClick={() => onToggleExpandLead(lead.id)}
                                  title={isExpanded ? "Hide details" : "Show details"}
                                >
                                  {isExpanded ? (
                                    <ChevronDown size={14} />
                                  ) : (
                                    <ChevronRight size={14} />
                                  )}
                                </button>
                                <span className="booking-code">{lead.id}</span>
                                {lead.priority && (
                                  <span
                                    className="lead-priority-pill"
                                    data-priority={lead.priority}
                                  >
                                    {lead.priority}
                                  </span>
                                )}
                                <span className="table-primary-text" title={lead.name}>
                                  {lead.name}
                                </span>
                                {isGroupLead && (
                                  <span className="lead-group-badge">
                                    <Users size={10} />
                                    {linkedBatch ? linkedBatch.id : lead.groupTripId || "Group"}
                                  </span>
                                )}
                              </div>
                            </td>
                            <td>
                              <span className="table-nowrap-group">
                                <strong>{lead.destination.trim() || "Destination TBD"}</strong>
                                {lead.nights ? (
                                  <span className="table-inline-muted"> · {lead.nights}N</span>
                                ) : null}
                              </span>
                            </td>
                            <td>
                              <strong className="table-nowrap">
                                {formatCurrency(lead.budget)}
                              </strong>
                            </td>
                            <td>
                              <span className="leads-score-badge">{score}%</span>
                            </td>
                            <td>
                              <span className="table-nowrap table-muted-cell">
                                {lead.assignedTo ? `Owner: ${lead.assignedTo}` : lead.source}
                              </span>
                            </td>
                            <td>
                              <div className="lead-followup-inline">
                                <span className="table-nowrap">
                                  {lead.followUp}
                                  {lead.followUpTime ? ` · ${lead.followUpTime}` : ""}
                                </span>
                                {info.isOverdue && (
                                  <span className="lead-urgency-pill" data-urgency="overdue">
                                    Overdue
                                  </span>
                                )}
                                {info.isToday && (
                                  <span className="lead-urgency-pill" data-urgency="today">
                                    Due today
                                  </span>
                                )}
                                {lastLog && (
                                  <span
                                    className="table-inline-muted table-truncate-sm"
                                    title={`${followUpCount} log${followUpCount > 1 ? "s" : ""} · Last: ${lastLog.channel} (${lastLog.outcome})`}
                                  >
                                    {followUpCount} log{followUpCount > 1 ? "s" : ""} · Last:{" "}
                                    {lastLog.channel} ({lastLog.outcome})
                                  </span>
                                )}
                              </div>
                            </td>
                            <td>{renderStatusPill(lead.status)}</td>
                            <td>
                              <div className="row-actions row-actions-compact">
                                <div className="row-crud-icons">
                                  <button
                                    type="button"
                                    className="icon-action-btn"
                                    aria-label={`View lead ${lead.name}`}
                                    title="View details"
                                    onClick={() => onViewLead(lead)}
                                  >
                                    <Eye size={13} />
                                  </button>
                                  <button
                                    type="button"
                                    className="icon-action-btn"
                                    aria-label={`Edit lead ${lead.name}`}
                                    title="Edit"
                                    onClick={() => onEditLead(lead)}
                                  >
                                    <Pencil size={13} />
                                  </button>
                                  <button
                                    type="button"
                                    className="icon-action-btn is-danger"
                                    aria-label={`Delete lead ${lead.name}`}
                                    title="Delete"
                                    onClick={() => onDeleteLead(lead)}
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                </div>
                                {lead.status !== "Won" && lead.status !== "Lost" && (
                                  <Button
                                    className="row-action"
                                    variant="outline"
                                    size="sm"
                                    aria-label={`Follow up lead ${lead.name}`}
                                    onClick={() => onOpenFollowUp(lead)}
                                    title="Call, WhatsApp, or log follow-up"
                                  >
                                    <CalendarClock size={13} /> Follow up
                                  </Button>
                                )}
                              </div>
                            </td>
                          </tr>
                          {isExpanded && (
                            <tr className="table-expand-row">
                              <td colSpan={9}>
                                <div className="table-expand-panel">
                                  <div className="table-expand-grid">
                                    <div>
                                      <span className="expand-label">Contact</span>
                                      <strong>
                                        {[lead.phone, lead.city, lead.email]
                                          .filter(Boolean)
                                          .join(" · ") || "No contact details"}
                                      </strong>
                                    </div>
                                    <div>
                                      <span className="expand-label">Preferences</span>
                                      <strong>
                                        {[
                                          lead.tripType,
                                          paxBreakdown,
                                          lead.travelDate ? `Travel ${lead.travelDate}` : "",
                                          lead.hotelCategory && lead.hotelCategory !== "Any"
                                            ? lead.hotelCategory
                                            : "",
                                          lead.budgetType,
                                        ]
                                          .filter(Boolean)
                                          .join(" · ") || `${lead.travellers} pax`}
                                      </strong>
                                    </div>
                                    <div>
                                      <span className="expand-label">Source &amp; Follow-up</span>
                                      <strong>
                                        {lead.source} · Captured {lead.createdAt}
                                        {lastLog
                                          ? ` · ${followUpCount} log${followUpCount > 1 ? "s" : ""} (${lastLog.channel})`
                                          : lead.followUpType
                                            ? ` · Via ${lead.followUpType}`
                                            : ""}
                                      </strong>
                                    </div>
                                    {(lead.notes ||
                                      (lead.status === "Lost" && lead.lostReason)) && (
                                      <div>
                                        <span className="expand-label">
                                          {lead.status === "Lost" && lead.lostReason
                                            ? "Lost Reason"
                                            : "Notes"}
                                        </span>
                                        <strong>
                                          {lead.status === "Lost" && lead.lostReason
                                            ? lead.lostReason
                                            : lead.notes}
                                        </strong>
                                      </div>
                                    )}
                                  </div>
                                  <div className="table-expand-actions">
                                    {telUrl && lead.status !== "Won" && lead.status !== "Lost" && (
                                      <a
                                        href={telUrl}
                                        className="icon-action-btn"
                                        aria-label={`Call ${lead.name}`}
                                        title={`Call ${lead.phone}`}
                                      >
                                        <Phone size={13} />
                                      </a>
                                    )}
                                    {waUrl && lead.status !== "Won" && lead.status !== "Lost" && (
                                      <a
                                        href={waUrl}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="icon-action-btn lead-wa-icon"
                                        aria-label={`WhatsApp ${lead.name}`}
                                        title="Message on WhatsApp"
                                      >
                                        <MessageCircle size={13} />
                                      </a>
                                    )}
                                    {lead.status !== "Won" && lead.status !== "Lost" && (
                                      <Button
                                        className="row-action"
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => onAdvanceLead(lead.id)}
                                        title="Advance lead to next stage"
                                      >
                                        Advance <ArrowRight size={13} />
                                      </Button>
                                    )}
                                    {lead.status !== "Won" &&
                                      lead.status !== "Lost" &&
                                      lead.status !== "New" &&
                                      lead.status !== "Contacted" &&
                                      (isGroupLead ? (
                                        <Button
                                          className="row-action"
                                          variant="ghost"
                                          size="sm"
                                          onClick={() =>
                                            onJoinGroupTripFromLead
                                              ? onJoinGroupTripFromLead(lead, lead.groupTripId)
                                              : onBookLead(lead)
                                          }
                                          title="Move to Won & join group batch"
                                        >
                                          Join Batch <Users size={13} />
                                        </Button>
                                      ) : (
                                        <Button
                                          className="row-action"
                                          variant="ghost"
                                          size="sm"
                                          onClick={() => onBookLead(lead)}
                                          title="Move to Won"
                                        >
                                          Confirm <CheckCircle2 size={13} />
                                        </Button>
                                      ))}
                                    <Button
                                      className="row-action"
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => onOpenTripBuilder(lead)}
                                      title="Open advanced trip costing"
                                    >
                                      Advanced <Sparkles size={13} />
                                    </Button>
                                    {lead.status === "Lost" && (
                                      <Button
                                        className="row-action"
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => onMoveLeadColumn(lead.id, "Proposal sent")}
                                        title="Create quotation and move lead to Proposal sent"
                                      >
                                        <RefreshCw size={13} /> Quote &amp; Reopen
                                      </Button>
                                    )}
                                    {lead.status !== "Lost" && (
                                      <Button
                                        className="row-action lead-lost-action"
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => onMarkLeadLost(lead.id)}
                                        title="Mark lead as lost"
                                      >
                                        Lost
                                      </Button>
                                    )}
                                  </div>
                                </div>
                              </td>
                            </tr>
                          )}
                        </Fragment>
                      );
                    })}
                  </tbody>
                </table>
                {filteredPipelineLeads.length === 0 && (
                  <div className="empty-state">No leads match the specified filters.</div>
                )}
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="callbacks-workspace">
          <section className="callbacks-hero-card">
            <div className="callbacks-hero-header">
              <div>
                <h2 className="callbacks-hero-title">
                  <CalendarClock size={18} />
                  <span>Callbacks &amp; follow-ups</span>
                </h2>
                <p className="callbacks-hero-sub">
                  Schedule callbacks on leads, track follow-up reminders, and confirm trips.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="callbacks-refresh-btn"
                onClick={onRefreshReminders}
              >
                <RefreshCw size={13} />
                <span>Refresh</span>
              </Button>
            </div>

            <div className="callbacks-kpi-grid" role="group" aria-label="Callback urgency counts">
              <button
                type="button"
                className="callbacks-kpi-box"
                data-tone="overdue"
                data-active={callbackRange === "overdue"}
                onClick={() => setCallbackRange("overdue")}
              >
                <span className="callbacks-kpi-label">OVERDUE</span>
                <strong className="callbacks-kpi-value">{callbackStats.overdue}</strong>
              </button>

              <button
                type="button"
                className="callbacks-kpi-box"
                data-tone="today"
                data-active={callbackRange === "today"}
                onClick={() => setCallbackRange("today")}
              >
                <span className="callbacks-kpi-label">DUE TODAY</span>
                <strong className="callbacks-kpi-value">{callbackStats.today}</strong>
              </button>

              <button
                type="button"
                className="callbacks-kpi-box"
                data-tone="week"
                data-active={callbackRange === "this_week"}
                onClick={() => setCallbackRange("this_week")}
              >
                <span className="callbacks-kpi-label">THIS WEEK</span>
                <strong className="callbacks-kpi-value">{callbackStats.thisWeek}</strong>
              </button>

              <button
                type="button"
                className="callbacks-kpi-box"
                data-tone="open"
                data-active={callbackRange === "all_open"}
                onClick={() => setCallbackRange("all_open")}
              >
                <span className="callbacks-kpi-label">ALL OPEN</span>
                <strong className="callbacks-kpi-value">{callbackStats.allOpen}</strong>
              </button>
            </div>
          </section>

          <div className="callbacks-search-row">
            <label className="leads-search-input">
              <Search size={15} />
              <input
                aria-label="Search callbacks"
                value={callbackSearch}
                onChange={(event) => setCallbackSearch(event.target.value)}
                placeholder="Search title or notes..."
              />
              {callbackSearch && (
                <button
                  type="button"
                  className="search-clear"
                  aria-label="Clear callback search"
                  onClick={() => setCallbackSearch("")}
                >
                  <X size={13} />
                </button>
              )}
            </label>

            <label className="callbacks-owner-select">
              <select
                aria-label="Filter callbacks by owner"
                value={callbackOwnerFilter}
                onChange={(event) => setCallbackOwnerFilter(event.target.value)}
              >
                <option value="All">All owners</option>
                {ownerOptions.map((owner) => (
                  <option key={owner} value={owner}>
                    {owner}
                  </option>
                ))}
                <option value="__unassigned__">Unassigned</option>
              </select>
              <ChevronDown size={14} />
            </label>
          </div>

          <div className="callbacks-range-pills" role="tablist" aria-label="Callback timeframe">
            {(
              [
                { key: "overdue", label: "Overdue", count: callbackStats.overdue },
                { key: "today", label: "Today", count: callbackStats.today },
                { key: "this_week", label: "This week", count: callbackStats.thisWeek },
                { key: "next_30_days", label: "Next 30 days", count: callbackStats.next30Days },
                { key: "all_open", label: "All open", count: callbackStats.allOpen },
              ] as { key: CallbackRangeKey; label: string; count: number }[]
            ).map((pill) => (
              <button
                key={pill.key}
                type="button"
                role="tab"
                aria-selected={callbackRange === pill.key}
                data-active={callbackRange === pill.key}
                className="callbacks-range-pill"
                onClick={() => setCallbackRange(pill.key)}
              >
                <span>{pill.label}</span>
                {pill.count > 0 && <span className="callbacks-pill-count">{pill.count}</span>}
              </button>
            ))}
          </div>

          <div className="callbacks-howto-box">
            <button
              type="button"
              className="callbacks-howto-trigger"
              aria-expanded={showHowTo}
              onClick={() => setShowHowTo((prev) => !prev)}
            >
              <span className="callbacks-howto-title">
                <AlarmClock size={14} />
                <span>How to schedule new callbacks</span>
              </span>
              <span className="callbacks-howto-toggle">{showHowTo ? "Hide" : "Show"}</span>
            </button>
            {showHowTo && (
              <div className="callbacks-howto-body">
                <p>
                  1. Capture a lead with <strong>+ Add Lead</strong> and pick a follow-up date &amp;
                  time.
                </p>
                <p>
                  2. Work through <strong>Overdue</strong> and <strong>Today</strong> reminders via
                  Call, WhatsApp, or Email.
                </p>
                <p>
                  3. Click <strong>Follow up</strong> to log what the client said and set the next
                  reminder — or click <strong>Confirm &amp; Book</strong> once they approve the
                  trip!
                </p>
              </div>
            )}
          </div>

          {callbackLeads.length === 0 ? (
            <div className="callbacks-empty-state">
              <div className="callbacks-empty-icon">
                <AlarmClock size={28} />
              </div>
              <strong>No callbacks in this view</strong>
              <p>
                Try another tab or clear filters. Schedule follow-ups from a lead card or details.
              </p>
            </div>
          ) : (
            <div className="callbacks-list" aria-label="Scheduled callbacks list">
              {callbackLeads.map((lead) => {
                const info = getLeadCallbackInfo(lead);
                const lastLog = lead.followUps?.at(-1);
                const telUrl = buildTelUrl(lead.phone);
                const waUrl = buildWhatsAppFollowUpUrl(lead);
                const mailUrl = buildMailtoUrl(lead);
                const isGroupLead = isGroupTripLead(lead);
                const linkedBatch = lead.groupTripId
                  ? groupTripById.get(lead.groupTripId)
                  : undefined;

                return (
                  <article key={lead.id} className="callbacks-item-card">
                    <div className="callbacks-item-main">
                      <div className="callbacks-item-top">
                        <span
                          className="callbacks-urgency-badge"
                          data-urgency={info.isUnscheduled ? "unscheduled" : info.urgency}
                        >
                          <AlarmClock size={12} />
                          <span>{info.reminderLabel}</span>
                        </span>
                        <span className="booking-code">{lead.id}</span>
                        {lead.priority && (
                          <span className="lead-priority-pill" data-priority={lead.priority}>
                            {lead.priority === "Hot" && <Flame size={10} className="mr-1" />}
                            {lead.priority}
                          </span>
                        )}
                        {renderStatusPill(lead.status)}
                        {isGroupLead && (
                          <span className="lead-group-badge">
                            <Users size={10} />
                            {linkedBatch ? linkedBatch.id : lead.groupTripId || "Group"}
                          </span>
                        )}
                      </div>

                      <div className="callbacks-item-identity">
                        <div
                          className="leads-card-avatar"
                          data-column={getPipelineColumn(lead.status)}
                        >
                          {getLeadInitials(lead.name)}
                        </div>
                        <div>
                          <div className="callbacks-item-title">
                            <strong>{lead.name}</strong>
                            <span>
                              · {lead.destination.trim() || "Destination TBD"}
                              {lead.nights ? ` (${lead.nights}N)` : ""} · {lead.travellers} pax ·{" "}
                              {formatCurrency(lead.budget)}
                            </span>
                          </div>
                          <div className="callbacks-item-sub">
                            <span>{lead.phone || "No phone"}</span>
                            <span>·</span>
                            <span>
                              {lead.assignedTo ? `Owner: ${lead.assignedTo}` : "Unassigned"}
                            </span>
                            <span>·</span>
                            <span>Via {lead.followUpType ?? "Call"}</span>
                            {lead.followUp && lead.followUp !== "—" && (
                              <>
                                <span>·</span>
                                <span>
                                  Due {lead.followUp}
                                  {lead.followUpTime ? ` at ${lead.followUpTime}` : ""}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      {(lastLog || lead.notes) && (
                        <div className="callbacks-item-note">
                          {lastLog ? (
                            <>
                              <strong>
                                Last ({lastLog.channel} · {lastLog.outcome}):
                              </strong>{" "}
                              {lastLog.note}
                            </>
                          ) : (
                            lead.notes
                          )}
                        </div>
                      )}
                    </div>

                    <div className="callbacks-item-actions">
                      <div className="callbacks-reach-links">
                        {telUrl && (
                          <a
                            href={telUrl}
                            className="followup-contact-btn"
                            title={`Call ${lead.phone}`}
                          >
                            <Phone size={13} /> Call
                          </a>
                        )}
                        {waUrl && (
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="followup-contact-btn"
                            data-channel="whatsapp"
                            title="Send WhatsApp follow-up"
                          >
                            <MessageCircle size={13} /> WhatsApp
                          </a>
                        )}
                        {mailUrl && (
                          <a href={mailUrl} className="followup-contact-btn" title="Send Email">
                            <Mail size={13} /> Email
                          </a>
                        )}
                      </div>

                      <div className="callbacks-primary-btns">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => onViewLead(lead)}
                          aria-label={`View lead ${lead.name}`}
                        >
                          <Eye size={13} /> Details
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => onOpenFollowUp(lead)}
                          aria-label={`Follow up lead ${lead.name}`}
                        >
                          <CalendarClock size={13} /> Follow up
                        </Button>
                        {lead.status !== "Won" &&
                          lead.status !== "Lost" &&
                          lead.status !== "New" &&
                          lead.status !== "Contacted" &&
                          (isGroupLead ? (
                            <Button
                              type="button"
                              size="sm"
                              className="button-hero"
                              onClick={() =>
                                onJoinGroupTripFromLead
                                  ? onJoinGroupTripFromLead(lead, lead.groupTripId)
                                  : onBookLead(lead)
                              }
                              aria-label={`Join batch for lead ${lead.name}`}
                            >
                              <Users size={13} /> Join Batch
                            </Button>
                          ) : (
                            <Button
                              type="button"
                              size="sm"
                              className="button-hero"
                              onClick={() => onBookLead(lead)}
                              aria-label={`Confirm and book lead ${lead.name}`}
                            >
                              <CheckCircle2 size={13} /> Confirm
                            </Button>
                          ))}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
