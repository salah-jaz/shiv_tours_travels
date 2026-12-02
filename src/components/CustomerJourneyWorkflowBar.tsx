import {
  CalendarDays,
  ChevronRight,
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
    stepNum: number;
    label: string;
    badge: string;
    icon: typeof Target;
  }[] =
    props.mode === "customer"
      ? [
          {
            key: "lead",
            stepNum: 1,
            label: "Leads",
            badge: String(props.counts.leads),
            icon: Target,
          },
          {
            key: "quote",
            stepNum: 2,
            label: "Quote",
            badge: String(props.counts.quotes),
            icon: ClipboardList,
          },
          {
            key: "client",
            stepNum: 3,
            label: "Client Details",
            badge: props.counts.hasClient ? props.counts.clientId || "Linked" : "Pending",
            icon: Users,
          },
          {
            key: "booking",
            stepNum: 4,
            label: "Booking",
            badge: String(props.counts.bookings),
            icon: CalendarDays,
          },
        ]
      : [
          {
            key: "lead",
            stepNum: 1,
            label: "Leads",
            badge: String(props.counts.leads),
            icon: Target,
          },
          {
            key: "quote",
            stepNum: 2,
            label: "Quote",
            badge: String(props.counts.quotes),
            icon: ClipboardList,
          },
          {
            key: "client",
            stepNum: 3,
            label: "Client Details",
            badge: String(props.counts.clients),
            icon: Users,
          },
          {
            key: "booking",
            stepNum: 4,
            label: "Booking",
            badge: String(props.counts.bookings),
            icon: CalendarDays,
          },
        ];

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
        aria-label={props.mode === "customer" ? "Customer journey steps" : "Module workflow steps"}
      >
        {steps.map((step, index) => {
          const Icon = step.icon;
          const isActive = activeStep === step.key;
          return (
            <div className="journey-step-item" key={step.key}>
              <button
                type="button"
                className="journey-step-btn"
                data-active={isActive}
                aria-current={isActive ? "step" : undefined}
                onClick={() => onSelectStep(step.key)}
              >
                <span className="journey-step-num" aria-hidden="true">
                  {step.stepNum}
                </span>
                <Icon size={15} aria-hidden="true" />
                <span className="journey-step-label">{step.label}</span>
                <span className="journey-step-badge">{step.badge}</span>
              </button>
              {index < steps.length - 1 && (
                <ChevronRight
                  size={15}
                  className="journey-step-arrow"
                  aria-hidden="true"
                />
              )}
            </div>
          );
        })}
      </nav>
    </section>
  );
}
