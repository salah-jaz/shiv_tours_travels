import type { ReactNode } from "react";

type SunlitHeroBannerProps = {
  title: string;
  countLabel: string;
  ariaLabel: string;
  actions?: ReactNode;
};

/** Compact sunlit orange/peach hero banner matching the Packages module header. */
export function SunlitHeroBanner({
  title,
  countLabel,
  ariaLabel,
  actions,
}: SunlitHeroBannerProps) {
  return (
    <section className="leads-hero leads-hero-compact packages-hero" aria-label={ariaLabel}>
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
            <h1>{title}</h1>
            <span className="leads-hero-count-pill">{countLabel}</span>
          </div>
        </div>

        {actions && (
          <div className="leads-hero-right">
            <div className="leads-top-actions">{actions}</div>
          </div>
        )}
      </div>
    </section>
  );
}

type PackageFormSummaryProps = {
  kicker: string;
  title: string;
  meta: string;
  ariaLabel: string;
  statusText?: string;
  statusActive?: boolean;
  metricLabel?: string;
  metricValue?: string;
};

/** Warm gradient summary banner used at the top of Package-themed add/edit/view forms. */
export function PackageFormSummary({
  kicker,
  title,
  meta,
  ariaLabel,
  statusText,
  statusActive = false,
  metricLabel,
  metricValue,
}: PackageFormSummaryProps) {
  return (
    <div className="lead-form-summary" aria-label={ariaLabel}>
      <div className="lead-form-summary-main">
        <span className="lead-summary-kicker">{kicker}</span>
        <strong className="lead-summary-title">{title}</strong>
        <span className="lead-summary-meta">{meta}</span>
      </div>
      {(statusText || metricValue) && (
        <div className="lead-form-summary-badges">
          {statusText && (
            <span className="vault-ready-pill" data-ready={statusActive}>
              {statusText}
            </span>
          )}
          {metricValue && (
            <div className="lead-summary-budget">
              {metricLabel && <span>{metricLabel}</span>}
              <strong>{metricValue}</strong>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

type PackageFormSectionProps = {
  step: number | string;
  icon: ReactNode;
  title: string;
  subtitle?: string;
  rightSlot?: ReactNode;
  children: ReactNode;
};

/** Numbered card section matching the PackageForm visual hierarchy. */
export function PackageFormSection({
  step,
  icon,
  title,
  subtitle,
  rightSlot,
  children,
}: PackageFormSectionProps) {
  return (
    <section className="lead-form-section">
      <div className="lead-section-head">
        <div className="lead-section-title">
          <span className="lead-step-badge" aria-hidden="true">
            {step}
          </span>
          <div>
            <span className="lead-section-eyebrow">
              {icon} {title}
            </span>
            {subtitle && <p className="lead-section-sub">{subtitle}</p>}
          </div>
        </div>
        {rightSlot}
      </div>
      {children}
    </section>
  );
}
