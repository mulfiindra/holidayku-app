"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { MapPin, Loader2, AlertCircle, Sparkles } from "lucide-react";
import { useLocationSearch } from "@/hooks/useLocationSearch";
import type { LocationSuggestion } from "@/lib/locations";

export interface LocationAutocompleteProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  id?: string;
  name?: string;
  className?: string;
  inputClassName?: string;
  hasError?: boolean;
  maxLength?: number;
  showIcon?: boolean;
  autoComplete?: string;
  selectField?: "name" | "displayName";
  onBlur?: () => void;
  onFocus?: () => void;
}

export function LocationAutocomplete({
  value,
  onChange,
  placeholder = "Cari lokasi atau masukkan manual...",
  disabled = false,
  required = false,
  id,
  name,
  className = "",
  inputClassName = "",
  hasError = false,
  maxLength = 255,
  showIcon = true,
  autoComplete = "off",
  selectField = "name",
  onBlur,
  onFocus,
}: LocationAutocompleteProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [isFocused, setIsFocused] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listboxRef = useRef<HTMLUListElement>(null);

  // Hook for API search with debounce & request cancellation
  const { suggestions, isLoading, error } = useLocationSearch(value, {
    enabled: isFocused && !disabled,
  });

  const shouldShowDropdown =
    isOpen &&
    isFocused &&
    !disabled &&
    value.trim().length >= 3 &&
    (isLoading || suggestions.length > 0 || error !== null || (!isLoading && suggestions.length === 0));

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setHighlightedIndex(-1);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Handle selection of a suggestion
  const handleSelect = useCallback(
    (suggestion: LocationSuggestion) => {
      const selectedValue =
        selectField === "displayName" ? suggestion.displayName : suggestion.name;
      onChange(selectedValue);
      setIsOpen(false);
      setHighlightedIndex(-1);
      if (inputRef.current) {
        inputRef.current.focus();
      }
    },
    [onChange, selectField]
  );

  // Keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!shouldShowDropdown) {
      if (e.key === "ArrowDown" && suggestions.length > 0) {
        setIsOpen(true);
        setHighlightedIndex(0);
        e.preventDefault();
      }
      return;
    }

    switch (e.key) {
      case "ArrowDown": {
        e.preventDefault();
        if (suggestions.length === 0) return;
        setHighlightedIndex((prev) => (prev + 1 < suggestions.length ? prev + 1 : 0));
        break;
      }
      case "ArrowUp": {
        e.preventDefault();
        if (suggestions.length === 0) return;
        setHighlightedIndex((prev) => (prev - 1 >= 0 ? prev - 1 : suggestions.length - 1));
        break;
      }
      case "Enter": {
        // Prevent accidental parent form submission when a suggestion is highlighted
        if (highlightedIndex >= 0 && highlightedIndex < suggestions.length) {
          e.preventDefault();
          e.stopPropagation();
          handleSelect(suggestions[highlightedIndex]);
        }
        break;
      }
      case "Escape": {
        e.preventDefault();
        setIsOpen(false);
        setHighlightedIndex(-1);
        break;
      }
      case "Tab": {
        // Close dropdown quietly on tab
        setIsOpen(false);
        setHighlightedIndex(-1);
        break;
      }
      default:
        break;
    }
  };

  // Scroll active item into view
  useEffect(() => {
    if (highlightedIndex >= 0 && listboxRef.current) {
      const items = listboxRef.current.querySelectorAll("li[role='option']");
      const activeEl = items[highlightedIndex] as HTMLElement | undefined;
      if (activeEl) {
        activeEl.scrollIntoView({ block: "nearest" });
      }
    }
  }, [highlightedIndex]);

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      <div className="relative flex items-center">
        {showIcon && (
          <MapPin
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9CA3AF] pointer-events-none transition-colors"
          />
        )}

        <input
          ref={inputRef}
          id={id}
          name={name}
          type="text"
          value={value}
          disabled={disabled}
          required={required}
          maxLength={maxLength}
          placeholder={placeholder}
          autoComplete={autoComplete}
          onFocus={(e) => {
            setIsFocused(true);
            if (value.trim().length >= 3) {
              setIsOpen(true);
            }
            onFocus?.();
          }}
          onBlur={() => {
            setIsFocused(false);
            onBlur?.();
          }}
          onChange={(e) => {
            onChange(e.target.value);
            setHighlightedIndex(-1);
            if (e.target.value.trim().length >= 3) {
              setIsOpen(true);
            } else {
              setIsOpen(false);
            }
          }}
          onKeyDown={handleKeyDown}
          aria-autocomplete="list"
          aria-expanded={shouldShowDropdown}
          aria-controls={id ? `${id}-suggestions` : "location-suggestions"}
          role="combobox"
          className={`w-full ${
            showIcon ? "pl-10" : "pl-3.5"
          } pr-9 py-2 text-xs sm:text-sm bg-white border ${
            hasError
              ? "border-red-400 focus:border-red-500"
              : "border-[#E5E7EB] focus:border-[#F97316]"
          } rounded-xl text-[#1F2937] placeholder-[#9CA3AF] focus:outline-none transition-colors disabled:bg-gray-50 disabled:cursor-not-allowed ${inputClassName}`}
        />

        {/* Loading Spinner Indicator inside input */}
        {isLoading && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2 text-[#F97316] pointer-events-none">
            <Loader2 size={15} className="animate-spin" />
          </div>
        )}
      </div>

      {/* ── Dropdown Suggestions ─────────────────────────────────────────── */}
      {shouldShowDropdown && (
        <div
          id={id ? `${id}-suggestions` : "location-suggestions"}
          className="absolute z-50 left-0 right-0 top-full mt-1.5 bg-white rounded-2xl border border-[#E5E7EB] shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-100"
        >
          {/* Header indicator */}
          <div className="px-3.5 py-2 bg-orange-50/50 border-b border-orange-100/70 flex items-center justify-between text-[11px] font-medium text-orange-900">
            <span className="flex items-center gap-1.5">
              <Sparkles size={12} className="text-[#EA580C]" />
              <span>Saran Lokasi ({suggestions.length})</span>
            </span>
            <span className="text-gray-400 text-[10px]">Gunakan ↑ ↓ Enter</span>
          </div>

          <ul
            ref={listboxRef}
            role="listbox"
            className="max-h-60 overflow-y-auto divide-y divide-gray-50 text-xs sm:text-sm"
          >
            {/* Loading state */}
            {isLoading && suggestions.length === 0 && (
              <li className="p-4 text-center text-gray-500 flex items-center justify-center gap-2 text-xs">
                <Loader2 size={14} className="animate-spin text-[#F97316]" />
                <span>Mencari rekomendasi lokasi...</span>
              </li>
            )}

            {/* Error state */}
            {error && (
              <li className="p-3 bg-red-50/50 text-red-600 text-xs flex items-start gap-2">
                <AlertCircle size={14} className="shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="font-semibold">Gagal memuat saran</p>
                  <p className="text-[11px] text-red-500">
                    Anda tetap dapat mengetik nama lokasi secara manual.
                  </p>
                </div>
              </li>
            )}

            {/* Empty state */}
            {!isLoading && !error && suggestions.length === 0 && (
              <li className="p-4 text-center text-gray-500 text-xs space-y-1">
                <p className="font-semibold text-gray-700">Lokasi Tidak Ditemukan</p>
                <p className="text-[11px] text-gray-400 max-w-xs mx-auto">
                  Gunakan tombol simpan untuk tetap menggunakan &quot;{value.trim()}&quot; sebagai lokasi manual.
                </p>
              </li>
            )}

            {/* Suggestions list */}
            {suggestions.map((suggestion, index) => {
              const isHighlighted = highlightedIndex === index;
              const isIndonesia = suggestion.countryCode === "id";

              return (
                <li
                  key={`${suggestion.name}-${suggestion.displayName}-${index}`}
                  role="option"
                  aria-selected={isHighlighted}
                  onMouseDown={(e) => {
                    // Prevent input blur before selection completes
                    e.preventDefault();
                    handleSelect(suggestion);
                  }}
                  onMouseEnter={() => setHighlightedIndex(index)}
                  className={`px-3.5 py-2.5 flex items-start gap-2.5 cursor-pointer transition-colors ${
                    isHighlighted
                      ? "bg-orange-50 text-[#EA580C]"
                      : "hover:bg-gray-50 text-[#1F2937]"
                  }`}
                >
                  <div
                    className={`mt-0.5 w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
                      isHighlighted
                        ? "bg-[#EA580C] text-white"
                        : isIndonesia
                        ? "bg-orange-100 text-[#EA580C]"
                        : "bg-gray-100 text-gray-500"
                    }`}
                  >
                    <MapPin size={13} />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-semibold text-xs sm:text-sm truncate">
                        {suggestion.name}
                      </span>
                      {isIndonesia ? (
                        <span className="px-1.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200/80 text-[10px] font-bold">
                          ID
                        </span>
                      ) : suggestion.country ? (
                        <span className="px-1.5 py-0.5 rounded-md bg-gray-100 text-gray-600 text-[10px] font-medium uppercase">
                          {suggestion.countryCode || suggestion.country}
                        </span>
                      ) : null}
                    </div>

                    <p
                      className={`text-[11px] truncate mt-0.5 ${
                        isHighlighted ? "text-orange-900/80" : "text-[#6B7280]"
                      }`}
                      title={suggestion.displayName}
                    >
                      {suggestion.displayName}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>

          {/* OSM Attribution Footer */}
          <div className="px-3 py-1.5 bg-gray-50 border-t border-gray-100 text-[10px] text-gray-400 flex items-center justify-between">
            <span>© OpenStreetMap via Photon</span>
            <span className="italic">Ketik manual bebas tetap didukung</span>
          </div>
        </div>
      )}
    </div>
  );
}
