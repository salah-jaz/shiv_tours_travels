import type { CSSProperties } from "react";
import {
  Building2,
  CalendarDays,
  Check,
  ClipboardList,
  Target,
  Users,
} from "lucide-react";

import type { JourneyStep } from "@/lib/customer-journey";

type CustomerWorkflowProps = {
  mode: "customer";
  activeStep: JourneyStep;
  onSelectStep: (step: JourneyStep) => void;
  customerName: string;
  subtitle?: string;
  counts: {
    leads: number;
    hasVendor?: boolean;
    vendorBadge?: string;
    quotes: number;
    hasClient: boolean;
    clientId?: string;
    bookings: number;
  };
};

type ModuleWorkflowProps = {
  mode: "module";
  activeStep: JourneyStep;
  onSelectStep: (step: JourneyStep) => void;
  counts: {
    leads: number;
    vendors?: number;
    quotes: number;
    clients: number;
    bookings: number;
  };
};

export type CustomerJourneyWorkflowBarProps =
  | CustomerWorkflowProps
  | ModuleWorkflowProps;

export function CustomerJourneyWorkflowBar(props: CustomerJourneyWorkflowBarProps) {
  const { activeStep, onSelectStep } = props;

  const steps: {
    key: JourneyStep;
    label: string;
    badge: string;
    icon: typeof Target;
  }[] =
    props.mode === "customer"
      ? [
          {
            key: "lead",
            label: "Leads",
            badge: String(props.counts.leads),
            icon: Target,
          },
          {
            key: "vendor",
            label: "Vendor & Commission",
            badge:
              props.counts.vendorBadge ||
              (props.counts.hasVendor ? "Assigned" : "Select"),
            icon: Building2,
          },
          {
            key: "quote",
            label: "Quote",
            badge: String(props.counts.quotes),
            icon: ClipboardList,
          },
          {
            key: "client",
            label: "Client Details",
            badge: props.counts.hasClient ? props.counts.clientId || "Linked" : "Pending",
            icon: Users,
          },
          {
            key: "booking",
            label: "Booking",
            badge: String(props.counts.bookings),
            icon: CalendarDays,
          },
        ]
      : [
          {
            key: "lead",
            label: "Leads",
            badge: String(props.counts.leads),
            icon: Target,
          },
          {
            key: "vendor",
            label: "Vendor & Commission",
            badge: String(props.counts.vendors ?? 0),
            icon: Building2,
          },
          {
            key: "quote",
            label: "Quote",
            badge: String(props.counts.quotes),
            icon: ClipboardList,
          },
          {
            key: "client",
            label: "Client Details",
            badge: String(props.counts.clients),
            icon: Users,
          },
          {
            key: "booking",
            label: "Booking",
            badge: String(props.counts.bookings),
            icon: CalendarDays,
          },
        ];

  const activeIndex = Math.max(
    0,
    steps.findIndex((step) => step.key === activeStep),
  );

  const trackVars = {
    "--active-step-index": activeIndex,
    "--step-count": steps.length,
  } as CSSProperties;

  return (
    <section
      className="journey-workflow-shell"
      data-mode={props.mode}
      aria-label={
        props.mode === "customer"
          ? `Customer workflow for ${props.customerName}`
          : "Sales to booking workflow"
      }
    >
      {props.mode === "customer" && (
        <div className="journey-customer-summary">
          <div className="journey-customer-identity">
            <span className="eyebrow">Customer Workflow</span>
            <div className="journey-customer-name-row">
              <strong>{props.customerName}</strong>
              {props.subtitle && <span className="muted-copy">{props.subtitle}</span>}
            </div>
          </div>
        </div>
      )}

      <nav
        className="journey-workflow-steps"
        style={trackVars}
        aria-label={props.mode === "customer" ? "Customer journey steps" : "Module workflow steps"}
      >
        <span className="journey-step-glider" aria-hidden="true" />

        {steps.map((step, index) => {
          const Icon = step.icon;
          const isActive = activeStep === step.key;
          const isCompleted = index < activeIndex;
          const stepState = isActive ? "active" : isCompleted ? "completed" : "upcoming";

          return (
            <div
              className="journey-step-item"
              key={step.key}
              data-state={stepState}
            >
              <button
                type="button"
                className="journey-step-btn"
                data-active={isActive}
                data-state={stepState}
                aria-current={isActive ? "step" : undefined}
                onClick={() => onSelectStep(step.key)}
              >
                <span className="journey-step-icon" aria-hidden="true">
                  <Icon size={15} />
                  {isCompleted && (
                    <span className="journey-step-done-mark">
                      <Check size={9} strokeWidth={3} />
                    </span>
                  )}
                </span>
                <span className="journey-step-label">{step.label}</span>
                <span className="journey-step-badge">{step.badge}</span>
              </button>
            </div>
          );
        })}
      </nav>
    </section>
  );
}
