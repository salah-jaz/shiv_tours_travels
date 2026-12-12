import { Check, ChevronDown, Plus, UserPlus, X } from "lucide-react";
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { createPortal } from "react-dom";

import { Button } from "@/components/ui/button";
import { ensurePrimaryMember, normalizePhoneDigits } from "@/lib/customer-documents";
import type { Customer } from "@/lib/travel-data";
import { nextScopedId } from "@/lib/travel-pipeline";

type ClientSelectFieldProps = {
  label: string;
  value: string;
  onChangeValue: (nextValue: string) => void;
  onSelectCustomer: (customer: Customer) => void;
  customers: Customer[];
  onCreateCustomer: (customer: Customer) => void;
  onNotify?: (message: string) => void;
  placeholder?: string;
  required?: boolean;
  showRequiredMark?: boolean;
  requireQuickAddPhone?: boolean;
  quickAddPrefill?: {
    name?: string;
    phone?: string;
    email?: string;
    city?: string;
  };
};

type QuickAddClientForm = {
  name: string;
  phone: string;
  email: string;
  city: string;
};

const emptyQuickAddForm: QuickAddClientForm = {
  name: "",
  phone: "",
  email: "",
  city: "",
};

function buildInitials(name: string): string {
  const letters = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
  return letters || "CL";
}

/** Searchable client dropdown with an inline "+" action to quick-add a new client. */
export function ClientSelectField({
  label,
  value,
  onChangeValue,
  onSelectCustomer,
  customers,
  onCreateCustomer,
  onNotify,
  placeholder = "Search or select client...",
  required = false,
  showRequiredMark = false,
  requireQuickAddPhone = false,
  quickAddPrefill,
}: ClientSelectFieldProps) {
  const inputId = useId();
  const listboxId = useId();
  const modalTitleId = useId();
  const containerRef = useRef<HTMLDivElement>(null);

  const [isOpen, setIsOpen] = useState(false);
  const [showAllOnOpen, setShowAllOnOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [quickAddForm, setQuickAddForm] = useState<QuickAddClientForm>(emptyQuickAddForm);

  const normalizedQuery = value.trim().toLowerCase();

  const filteredCustomers = useMemo(() => {
    if (showAllOnOpen || !normalizedQuery) {
      return customers;
    }
    return customers.filter((customer) =>
      `${customer.name} ${customer.phone} ${customer.email} ${customer.id}`
        .toLowerCase()
        .includes(normalizedQuery),
    );
  }, [customers, normalizedQuery, showAllOnOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleOutsideMouseDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideMouseDown);
    return () => document.removeEventListener("mousedown", handleOutsideMouseDown);
  }, [isOpen]);

  useEffect(() => {
    if (!quickAddOpen) return;
    const handleEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        setQuickAddOpen(false);
      }
    };
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [quickAddOpen]);

  useEffect(() => {
    setHighlightedIndex(0);
  }, [filteredCustomers.length, isOpen]);

  const handleSelect = (customer: Customer) => {
    onSelectCustomer(customer);
    setIsOpen(false);
    setShowAllOnOpen(false);
  };

  const openQuickAdd = (prefillName = "") => {
    setIsOpen(false);
    setQuickAddForm({
      ...emptyQuickAddForm,
      name: prefillName || quickAddPrefill?.name || "",
      phone: quickAddPrefill?.phone || "",
      email: quickAddPrefill?.email || "",
      city: quickAddPrefill?.city || "",
    });
    setQuickAddOpen(true);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (!isOpen) {
        setShowAllOnOpen(true);
        setIsOpen(true);
        return;
      }
      if (filteredCustomers.length > 0) {
        setHighlightedIndex((current) => (current + 1) % filteredCustomers.length);
      }
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      if (!isOpen) {
        setShowAllOnOpen(true);
        setIsOpen(true);
        return;
      }
      if (filteredCustomers.length > 0) {
        setHighlightedIndex(
          (current) => (current - 1 + filteredCustomers.length) % filteredCustomers.length,
        );
      }
      return;
    }

    if (event.key === "Enter" && isOpen && filteredCustomers.length > 0) {
      const target = filteredCustomers[highlightedIndex];
      if (target) {
        event.preventDefault();
        handleSelect(target);
      }
      return;
    }

    if (event.key === "Escape" && isOpen) {
      event.preventDefault();
      setIsOpen(false);
    }
  };

  const handleQuickAddSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    event.stopPropagation();
    const cleanName = quickAddForm.name.trim();
    if (!cleanName) {
      onNotify?.("Client name is required");
      return;
    }

    const cleanPhone = quickAddForm.phone.trim();
    if (requireQuickAddPhone && !cleanPhone) {
      onNotify?.("Client phone is required");
      return;
    }

    const cleanPhoneDigits = normalizePhoneDigits(cleanPhone);
    if (cleanPhoneDigits.length >= 7) {
      const existingByPhone = customers.find(
        (item) => normalizePhoneDigits(item.phone) === cleanPhoneDigits,
      );
      if (existingByPhone) {
        onSelectCustomer(existingByPhone);
        onNotify?.(`Existing client ${existingByPhone.name} (${existingByPhone.id}) matched & selected`);
        setQuickAddOpen(false);
        setQuickAddForm(emptyQuickAddForm);
        return;
      }
    }

    const cleanEmail = quickAddForm.email.trim();
    const cleanCity = quickAddForm.city.trim();

    const newCustomer: Customer = {
      id: nextScopedId(
        "CU",
        customers.map((item) => item.id),
        3,
      ),
      name: cleanName,
      initials: buildInitials(cleanName),
      email: cleanEmail,
      phone: cleanPhone,
      ...(cleanCity ? { city: cleanCity } : {}),
      trips: 0,
      spent: 0,
      nextTrip: "—",
      members: ensurePrimaryMember({
        name: cleanName,
        phone: cleanPhone,
        email: cleanEmail,
      }),
    };

    onCreateCustomer(newCustomer);
    onSelectCustomer(newCustomer);
    setQuickAddOpen(false);
    setQuickAddForm(emptyQuickAddForm);
  };

  const quickAddDialog = quickAddOpen ? (
    <div
      className="modal-backdrop quick-client-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          setQuickAddOpen(false);
        }
      }}
    >
      <section
        className="modal-dialog quick-client-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={modalTitleId}
      >
        <div className="modal-header">
          <div>
            <span className="eyebrow">New Client</span>
            <h2 id={modalTitleId}>Quick Add Client</h2>
          </div>
          <Button
            variant="ghost"
            size="icon"
            type="button"
            aria-label="Close dialog"
            onClick={() => setQuickAddOpen(false)}
          >
            <X />
          </Button>
        </div>

        <form className="modal-form-grid" onSubmit={handleQuickAddSubmit}>
          <div className="form-grid">
            <label className="field-label">
              Client Name
              <input
                className="field-control"
                required
                autoFocus
                value={quickAddForm.name}
                onChange={(event) =>
                  setQuickAddForm((current) => ({ ...current, name: event.target.value }))
                }
                placeholder="e.g. Mohamed"
              />
            </label>
            <label className="field-label">
              Client Phone
              <input
                className="field-control"
                type="tel"
                required={requireQuickAddPhone}
                value={quickAddForm.phone}
                onChange={(event) =>
                  setQuickAddForm((current) => ({ ...current, phone: event.target.value }))
                }
                placeholder="+91 ..."
              />
            </label>
            <label className="field-label">
              Client Email
              <input
                className="field-control"
                type="email"
                value={quickAddForm.email}
                onChange={(event) =>
                  setQuickAddForm((current) => ({ ...current, email: event.target.value }))
                }
                placeholder="client@email.com"
              />
            </label>
            <label className="field-label">
              City
              <input
                className="field-control"
                value={quickAddForm.city}
                onChange={(event) =>
                  setQuickAddForm((current) => ({ ...current, city: event.target.value }))
                }
                placeholder="e.g. Chennai"
              />
            </label>
          </div>

          <div className="modal-footer">
            <Button variant="outline" type="button" onClick={() => setQuickAddOpen(false)}>
              Cancel
            </Button>
            <Button className="button-hero" type="submit">
              <UserPlus size={14} /> Add Client
            </Button>
          </div>
        </form>
      </section>
    </div>
  ) : null;

  return (
    <div className="field-label client-picker-field" ref={containerRef}>
      {showRequiredMark ? (
        <div className="field-label-head">
          <label htmlFor={inputId}>{label}</label>
          <span className="field-required-mark" aria-hidden="true">
            *
          </span>
        </div>
      ) : (
        <label htmlFor={inputId}>{label}</label>
      )}
      <div className="client-picker-row">
        <div className="client-picker-input-wrap">
          <input
            id={inputId}
            type="text"
            className="field-control client-picker-input"
            required={required}
            value={value}
            placeholder={placeholder}
            autoComplete="off"
            role="combobox"
            aria-expanded={isOpen}
            aria-controls={listboxId}
            aria-autocomplete="list"
            onFocus={() => {
              setShowAllOnOpen(true);
              setIsOpen(true);
            }}
            onChange={(event) => {
              setShowAllOnOpen(false);
              setIsOpen(true);
              onChangeValue(event.target.value);
            }}
            onKeyDown={handleKeyDown}
          />
          <button
            type="button"
            className="client-picker-toggle"
            data-open={isOpen}
            aria-label={`Toggle ${label} list`}
            tabIndex={-1}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              if (isOpen) {
                setIsOpen(false);
              } else {
                setShowAllOnOpen(true);
                setIsOpen(true);
              }
            }}
          >
            <ChevronDown size={15} />
          </button>
        </div>
        <button
          type="button"
          className="client-picker-add-btn"
          aria-label="Quick add client"
          title="Quick add client"
          onClick={() => openQuickAdd("")}
        >
          <Plus size={16} />
        </button>
      </div>

      {isOpen && (
        <div
          id={listboxId}
          role="listbox"
          aria-label="Existing clients"
          className="client-picker-dropdown"
        >
          {filteredCustomers.length > 0 ? (
            filteredCustomers.map((customer, index) => {
              const isSelected =
                normalizedQuery.length > 0 && customer.name.trim().toLowerCase() === normalizedQuery;
              const meta = [customer.id, customer.phone, customer.email]
                .filter(Boolean)
                .join(" · ");
              return (
                <button
                  key={customer.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  className="client-picker-option"
                  data-highlighted={index === highlightedIndex}
                  data-selected={isSelected}
                  onMouseEnter={() => setHighlightedIndex(index)}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => handleSelect(customer)}
                >
                  <span className="client-picker-option-main">
                    <strong>{customer.name}</strong>
                    {meta && <span className="client-picker-option-meta">{meta}</span>}
                  </span>
                  {isSelected && <Check size={14} className="client-picker-option-check" />}
                </button>
              );
            })
          ) : (
            <div className="client-picker-empty">
              <span>
                {customers.length === 0
                  ? "No saved clients yet."
                  : `No client matching "${value.trim()}".`}
              </span>
              <button
                type="button"
                className="client-picker-empty-add"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => openQuickAdd(value.trim())}
              >
                <Plus size={13} />
                {value.trim() ? `Add "${value.trim()}" as new client` : "Add new client"}
              </button>
            </div>
          )}
        </div>
      )}

      {quickAddDialog &&
        (typeof document !== "undefined"
          ? createPortal(quickAddDialog, document.body)
          : quickAddDialog)}
    </div>
  );
}

