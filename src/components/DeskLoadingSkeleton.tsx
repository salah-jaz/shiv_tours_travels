import { Skeleton } from "@/components/ui/skeleton";
import type { Section } from "@/lib/desk-modules";

/**
 * Renders a module-aware skeleton placeholder while workspace records load.
 */
export function DeskLoadingSkeleton({ section }: { section: Section }) {
  const isOverview = section === "Overview";
  const isLeads = section === "Leads";
  const isCardGrid =
    section === "Travel Packages" ||
    section === "Custom Trip Builder" ||
    section === "Destinations" ||
    section === "Vendors";

  return (
    <div className="desk-skeleton" role="status" aria-busy="true">
      <span className="sr-only">Loading database records...</span>

      {isOverview ? (
        <div className="desk-skeleton-header">
          <div className="desk-skeleton-title-stack">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="h-8 w-48" />
          </div>
          <div className="desk-skeleton-actions">
            <Skeleton className="h-9 w-28 rounded-full" />
            <Skeleton className="h-9 w-32 rounded-full" />
          </div>
        </div>
      ) : (
        <div className="desk-skeleton-hero" aria-hidden="true">
          <div className="desk-skeleton-title-stack">
            <div className="desk-skeleton-pills">
              <Skeleton className="h-7 w-40" />
              <Skeleton className="h-6 w-24 rounded-full" />
            </div>
          </div>
          <div className="desk-skeleton-actions">
            <Skeleton className="h-9 w-28 rounded-full" />
            <Skeleton className="h-9 w-32 rounded-full" />
          </div>
        </div>
      )}

      <div className="dash-kpi-grid" aria-hidden="true">
        {Array.from({ length: 4 }).map((_, index) => (
          <div className="dash-kpi-card desk-skeleton-kpi" key={index}>
            <div className="dash-kpi-top">
              <Skeleton className="h-10 w-10 rounded-full" />
              <div className="desk-skeleton-title-stack">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-7 w-28" />
              </div>
            </div>
            <div className="dash-kpi-foot">
              <Skeleton className="h-5 w-20 rounded-full" />
              <Skeleton className="h-3 w-24" />
            </div>
          </div>
        ))}
      </div>

      {isOverview ? (
        <div className="dashboard-lower" aria-hidden="true">
          <div className="section-card desk-skeleton-panel">
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-56 w-full rounded-xl" />
          </div>
          <div className="section-card desk-skeleton-panel">
            <Skeleton className="h-4 w-32" />
            {Array.from({ length: 4 }).map((_, index) => (
              <div className="desk-skeleton-list-row" key={index}>
                <Skeleton className="h-10 w-10 rounded-full" />
                <div className="desk-skeleton-list-copy">
                  <Skeleton className="h-4 w-36" />
                  <Skeleton className="h-3 w-24" />
                </div>
                <Skeleton className="h-5 w-16 rounded-full" />
              </div>
            ))}
          </div>
        </div>
      ) : (
        <>
          <div className="desk-skeleton-toolbar" aria-hidden="true">
            <div className="desk-skeleton-pills">
              <Skeleton className="h-8 w-20 rounded-full" />
              <Skeleton className="h-8 w-24 rounded-full" />
              <Skeleton className="h-8 w-24 rounded-full" />
            </div>
            <div className="desk-skeleton-actions">
              <Skeleton className="h-9 w-64 rounded-full" />
              <Skeleton className="h-9 w-24 rounded-lg" />
            </div>
          </div>

          {isLeads ? (
            <div className="desk-skeleton-board" aria-hidden="true">
              {Array.from({ length: 4 }).map((_, colIndex) => (
                <div className="desk-skeleton-column" key={colIndex}>
                  <div className="desk-skeleton-column-head">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-5 w-8 rounded-full" />
                  </div>
                  {Array.from({ length: 2 }).map((_, cardIndex) => (
                    <div className="desk-skeleton-card" key={cardIndex}>
                      <Skeleton className="h-4 w-32" />
                      <Skeleton className="h-3 w-24" />
                      <Skeleton className="h-6 w-20 rounded-full" />
                    </div>
                  ))}
                </div>
              ))}
            </div>
          ) : isCardGrid ? (
            <div className="package-grid" aria-hidden="true">
              {Array.from({ length: 6 }).map((_, index) => (
                <div className="package-card desk-skeleton-grid-card" key={index}>
                  <Skeleton className="h-44 w-full rounded-none" />
                  <div className="package-card-copy desk-skeleton-panel">
                    <Skeleton className="h-3 w-28" />
                    <Skeleton className="h-6 w-44" />
                    <div className="desk-skeleton-pills">
                      <Skeleton className="h-5 w-16 rounded-full" />
                      <Skeleton className="h-5 w-20 rounded-full" />
                    </div>
                    <div className="desk-skeleton-card-foot">
                      <Skeleton className="h-6 w-24" />
                      <Skeleton className="h-8 w-24 rounded-full" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="quotes-surface desk-skeleton-table" aria-hidden="true">
              <div className="desk-skeleton-table-head">
                {Array.from({ length: 5 }).map((_, index) => (
                  <Skeleton className="h-3.5 w-20" key={index} />
                ))}
              </div>
              {Array.from({ length: 6 }).map((_, rowIndex) => (
                <div className="desk-skeleton-table-row" key={rowIndex}>
                  <div className="desk-skeleton-table-cell">
                    <Skeleton className="h-8 w-8 rounded-full" />
                    <Skeleton className="h-4 w-32" />
                  </div>
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-6 w-20 rounded-full" />
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
