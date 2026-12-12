import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { Check, ChevronDown } from "lucide-react";
import { getStatesForCountry } from "@/lib/country-states";

interface StateSelectFieldProps {
  label?: string;
  hideLabel?: boolean;
  ariaLabel?: string;
  className?: string;
  country: string;
  value: string;
  onChangeValue: (nextState: string) => void;
  states?: readonly string[];
  placeholder?: string;
  required?: boolean;
  id?: string;
}

export function StateSelectField({
  label = "State",
  hideLabel = false,
  ariaLabel,
  className,
  country,
  value,
  onChangeValue,
  states,
  placeholder,
  required = false,
  id,
}: StateSelectFieldProps) {
  const generatedId = useId();
  const inputId = id ?? `state-select-${generatedId}`;
  const listboxId = `state-listbox-${generatedId}`;
  const containerRef = useRef<HTMLDivElement>(null);

  const [isOpen, setIsOpen] = useState(false);
  const [showAllOnOpen, setShowAllOnOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);

  const availableStates = useMemo(
    () => (states && states.length > 0 ? states : getStatesForCountry(country)),
    [country, states],
  );

  const normalizedQuery = value.trim().toLowerCase();

  const filteredStates = useMemo(() => {
    if (showAllOnOpen || !normalizedQuery) {
      return [...availableStates];
    }

    const prefixMatches: string[] = [];
    const substringMatches: string[] = [];

    for (const state of availableStates) {
      const lower = state.toLowerCase();
      if (lower.startsWith(normalizedQuery)) {
        prefixMatches.push(state);
      } else if (lower.includes(normalizedQuery)) {
        substringMatches.push(state);
      }
    }

    return [...prefixMatches, ...substringMatches];
  }, [availableStates, normalizedQuery, showAllOnOpen]);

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
    setHighlightedIndex(0);
  }, [normalizedQuery, isOpen, country]);

  const handleSelect = (stateName: string) => {
    onChangeValue(stateName);
    setShowAllOnOpen(false);
    setIsOpen(false);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (!isOpen) {
        setShowAllOnOpen(true);
        setIsOpen(true);
        return;
      }
      if (filteredStates.length > 0) {
        setHighlightedIndex((current) => (current + 1) % filteredStates.length);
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
      if (filteredStates.length > 0) {
        setHighlightedIndex(
          (current) => (current - 1 + filteredStates.length) % filteredStates.length,
        );
      }
      return;
    }

    if (event.key === "Enter" && isOpen && filteredStates.length > 0) {
      const target = filteredStates[highlightedIndex];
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

  const effectivePlaceholder =
    placeholder ??
    (country.trim()
      ? availableStates.length > 0
        ? `Search or select state in ${country.trim()}...`
        : `Enter state / region in ${country.trim()}`
      : "Select country first or enter state");

  return (
    <div
      className={`${hideLabel ? "" : "field-label "}client-picker-field${className ? ` ${className}` : ""}`}
      ref={containerRef}
    >
      {!hideLabel && <label htmlFor={inputId}>{label}</label>}
      <div className="client-picker-input-wrap">
        <input
          id={inputId}
          type="text"
          className="field-control client-picker-input"
          required={required}
          value={value}
          placeholder={effectivePlaceholder}
          autoComplete="off"
          role="combobox"
          aria-label={ariaLabel ?? label}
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

      {isOpen && (
        <div
          id={listboxId}
          role="listbox"
          aria-label={`${label} options`}
          className="client-picker-dropdown"
        >
          {filteredStates.length > 0 ? (
            filteredStates.map((stateName, index) => {
              const isSelected = stateName.trim().toLowerCase() === normalizedQuery;
              return (
                <button
                  key={stateName}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  className="client-picker-option"
                  data-highlighted={index === highlightedIndex}
                  data-selected={isSelected}
                  onMouseEnter={() => setHighlightedIndex(index)}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => handleSelect(stateName)}
                >
                  <span className="client-picker-option-main">
                    <strong>{stateName}</strong>
                  </span>
                  {isSelected && <Check size={14} className="client-picker-option-check" />}
                </button>
              );
            })
          ) : (
            <div className="client-picker-empty">
              <span>
                {!country.trim()
                  ? "Select a country first to browse states."
                  : availableStates.length === 0
                    ? `No preset states for "${country.trim()}" — type any state or region.`
                    : `No state matching "${value.trim()}".`}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
