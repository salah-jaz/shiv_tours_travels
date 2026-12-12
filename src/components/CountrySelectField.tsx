import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { Check, ChevronDown } from "lucide-react";
import { VENDOR_COUNTRY_SUGGESTIONS } from "../lib/vendor-pricing";

interface CountrySelectFieldProps {
  label?: string;
  hideLabel?: boolean;
  ariaLabel?: string;
  className?: string;
  value: string;
  onChangeValue: (nextCountry: string) => void;
  countries?: readonly string[];
  placeholder?: string;
  required?: boolean;
  id?: string;
}

export function CountrySelectField({
  label = "Country",
  hideLabel = false,
  ariaLabel,
  className,
  value,
  onChangeValue,
  countries = VENDOR_COUNTRY_SUGGESTIONS,
  placeholder = "Type or select country (e.g. Dubai, Thailand, Vietnam)",
  required = false,
  id,
}: CountrySelectFieldProps) {
  const generatedId = useId();
  const inputId = id ?? `country-select-${generatedId}`;
  const listboxId = `country-listbox-${generatedId}`;
  const containerRef = useRef<HTMLDivElement>(null);

  const [isOpen, setIsOpen] = useState(false);
  const [showAllOnOpen, setShowAllOnOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);

  const normalizedQuery = value.trim().toLowerCase();

  const filteredCountries = useMemo(() => {
    if (showAllOnOpen || !normalizedQuery) {
      return [...countries];
    }

    const prefixMatches: string[] = [];
    const substringMatches: string[] = [];

    for (const country of countries) {
      const lower = country.toLowerCase();
      if (lower.startsWith(normalizedQuery)) {
        prefixMatches.push(country);
      } else if (lower.includes(normalizedQuery)) {
        substringMatches.push(country);
      }
    }

    return [...prefixMatches, ...substringMatches];
  }, [countries, normalizedQuery, showAllOnOpen]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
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
  }, [normalizedQuery, isOpen]);

  const handleSelect = (country: string) => {
    onChangeValue(country);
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
      if (filteredCountries.length > 0) {
        setHighlightedIndex((current) => (current + 1) % filteredCountries.length);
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
      if (filteredCountries.length > 0) {
        setHighlightedIndex(
          (current) => (current - 1 + filteredCountries.length) % filteredCountries.length,
        );
      }
      return;
    }

    if (event.key === "Enter" && isOpen && filteredCountries.length > 0) {
      const target = filteredCountries[highlightedIndex];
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
          placeholder={placeholder}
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
          {filteredCountries.length > 0 ? (
            filteredCountries.map((country, index) => {
              const isSelected =
                normalizedQuery.length > 0 && country.trim().toLowerCase() === normalizedQuery;
              return (
                <button
                  key={country}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  className="client-picker-option"
                  data-highlighted={index === highlightedIndex}
                  data-selected={isSelected}
                  onMouseEnter={() => setHighlightedIndex(index)}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => handleSelect(country)}
                >
                  <span className="client-picker-option-main">
                    <strong>{country}</strong>
                  </span>
                  {isSelected && <Check size={14} className="client-picker-option-check" />}
                </button>
              );
            })
          ) : (
            <div className="client-picker-empty">
              <span>No listed match for &ldquo;{value.trim()}&rdquo;.</span>
              <button
                type="button"
                className="client-picker-empty-add"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => setIsOpen(false)}
              >
                Use custom country &ldquo;{value.trim()}&rdquo;
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

