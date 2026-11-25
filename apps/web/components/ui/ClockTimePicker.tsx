"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { Clock } from "lucide-react";
import { useLocale } from "@/context/LocaleContext";

export interface ClockTimePickerProps {
  /** Selected time in 24-hour "HH:mm" format, or "" when unset */
  value: string;
  /** Called with "HH:mm" on OK or "" on Clear */
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  defaultHour?: number;
  defaultMinute?: number;
}

const DIAL_SIZE = 224;
const CENTER = DIAL_SIZE / 2;
const R_OUTER = 88;
const R_INNER = 56;
const RING_MIDPOINT = (R_OUTER + R_INNER) / 2;

const pad2 = (n: number) => String(n).padStart(2, "0");

function parseTimeValue(val: string, fallbackHour: number, fallbackMinute: number) {
  if (val && /^\d{1,2}:\d{2}/.test(val.trim())) {
    const [hRaw, mRaw] = val.trim().split(":");
    const h = Number(hRaw);
    const m = Number(mRaw);
    if (!Number.isNaN(h) && !Number.isNaN(m) && h >= 0 && h <= 23 && m >= 0 && m <= 59) {
      return { hour: h, minute: m };
    }
  }
  return { hour: fallbackHour, minute: fallbackMinute };
}

/**
 * Interactive 24-hour analog clock time picker matching Bootstrap/Material Clock Time Picker.
 */
export function ClockTimePicker({
  value,
  onChange,
  placeholder,
  disabled = false,
  className = "",
  defaultHour = 8,
  defaultMinute = 0,
}: ClockTimePickerProps) {
  const { locale } = useLocale();
  const isId = locale === "id";

  const [isOpen, setIsOpen] = useState(false);
  const [mode, setMode] = useState<"hours" | "minutes">("hours");
  const [draftHour, setDraftHour] = useState(defaultHour);
  const [draftMinute, setDraftMinute] = useState(defaultMinute);
  const [coords, setCoords] = useState<{ top: number; left: number }>({ top: 0, left: 0 });

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const dialRef = useRef<HTMLDivElement | null>(null);
  const isDraggingRef = useRef(false);

  const computePopoverCoords = useCallback(() => {
    if (!triggerRef.current || typeof window === "undefined") return;
    const rect = triggerRef.current.getBoundingClientRect();
    const popWidth = 288;
    const popHeight = 398;
    const margin = 12;

    let left = rect.left;
    if (left + popWidth > window.innerWidth - margin) {
      left = Math.max(margin, window.innerWidth - popWidth - margin);
    }
    if (left < margin) left = margin;

    let top = rect.bottom + 8;
    if (top + popHeight > window.innerHeight - margin) {
      const aboveTop = rect.top - popHeight - 8;
      if (aboveTop >= margin) {
        top = aboveTop;
      } else {
        top = Math.max(margin, Math.round((window.innerHeight - popHeight) / 2));
      }
    }

    setCoords({ top, left });
  }, []);

  const handleOpen = () => {
    if (disabled) return;
    const parsed = parseTimeValue(value, defaultHour, defaultMinute);
    setDraftHour(parsed.hour);
    setDraftMinute(parsed.minute);
    setMode("hours");
    computePopoverCoords();
    setIsOpen(true);
  };

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    };
    const handleResize = () => computePopoverCoords();

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", handleResize);
    };
  }, [isOpen, computePopoverCoords]);

  const updateFromPointer = useCallback(
    (clientX: number, clientY: number) => {
      if (!dialRef.current) return;
      const rect = dialRef.current.getBoundingClientRect();
      const dx = clientX - (rect.left + CENTER);
      const dy = clientY - (rect.top + CENTER);
      const dist = Math.hypot(dx, dy);

      // Clockwise degrees starting at 12 o'clock (top)
      let deg = (Math.atan2(dx, -dy) * 180) / Math.PI;
      if (deg < 0) deg += 360;

      if (mode === "hours") {
        const sector = Math.round(deg / 30) % 12;
        const isInner = dist < RING_MIDPOINT;
        setDraftHour(isInner ? sector + 12 : sector);
      } else {
        const minute = Math.round(deg / 6) % 60;
        setDraftMinute(minute);
      }
    },
    [mode]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    isDraggingRef.current = true;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    updateFromPointer(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    updateFromPointer(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    updateFromPointer(e.clientX, e.clientY);
    if (mode === "hours") {
      setMode("minutes");
    }
  };

  const handleClear = () => {
    onChange("");
    setIsOpen(false);
  };

  const handleCancel = () => {
    setIsOpen(false);
  };

  const handleConfirm = () => {
    onChange(`${pad2(draftHour)}:${pad2(draftMinute)}`);
    setIsOpen(false);
  };

  // Compute hand geometry
  const isInnerSelected = mode === "hours" && draftHour >= 12;
  const activeRadius = isInnerSelected ? R_INNER : R_OUTER;
  const activeDeg = mode === "hours" ? (draftHour % 12) * 30 : draftMinute * 6;
  const activeRad = (activeDeg * Math.PI) / 180;
  const tipX = CENTER + activeRadius * Math.sin(activeRad);
  const tipY = CENTER - activeRadius * Math.cos(activeRad);

  const outerHours = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  const innerHours = [12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23];
  const minuteSteps = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];

  const popover =
    isOpen && typeof document !== "undefined"
      ? createPortal(
          <div
            className="fixed inset-0 z-[9999] bg-black/20 dark:bg-black/45"
            onClick={(e) => {
              e.stopPropagation();
              handleCancel();
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label={isId ? "Pemilih Waktu 24 Jam" : "24-Hour Clock Time Picker"}
              style={{ top: coords.top, left: coords.left }}
              onClick={(e) => e.stopPropagation()}
              className="fixed w-[288px] bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-700 p-4 select-none animate-in fade-in zoom-in-95 duration-150"
            >
              {/* Top Label */}
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 text-center mb-2.5">
                {isId ? "Input 24 Jam" : "24h Input"}
              </p>

              {/* Digital HH : MM Selector */}
              <div className="flex items-center justify-center gap-2 mb-3.5">
                <button
                  type="button"
                  onClick={() => setMode("hours")}
                  className={`w-[72px] h-[54px] rounded-xl text-3xl font-medium tabular-nums flex items-center justify-center transition-colors cursor-pointer ${
                    mode === "hours"
                      ? "bg-[#DBEAFE] text-[#1D68F2] dark:bg-blue-900/50 dark:text-blue-300"
                      : "bg-[#F3F4F6] text-[#1F2937] hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
                  }`}
                >
                  {pad2(draftHour)}
                </button>
                <span className="text-2xl font-bold text-[#374151] dark:text-gray-400 pb-0.5">:</span>
                <button
                  type="button"
                  onClick={() => setMode("minutes")}
                  className={`w-[72px] h-[54px] rounded-xl text-3xl font-medium tabular-nums flex items-center justify-center transition-colors cursor-pointer ${
                    mode === "minutes"
                      ? "bg-[#DBEAFE] text-[#1D68F2] dark:bg-blue-900/50 dark:text-blue-300"
                      : "bg-[#F3F4F6] text-[#1F2937] hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
                  }`}
                >
                  {pad2(draftMinute)}
                </button>
              </div>

              {/* 24h Analog Clock Dial */}
              <div
                ref={dialRef}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                style={{ width: DIAL_SIZE, height: DIAL_SIZE }}
                className="relative mx-auto rounded-full bg-[#F3F4F6] dark:bg-gray-800 touch-none cursor-pointer"
              >
                {/* Clock Hand & Selection Disc */}
                <svg
                  width={DIAL_SIZE}
                  height={DIAL_SIZE}
                  className="absolute inset-0 pointer-events-none"
                >
                  <line
                    x1={CENTER}
                    y1={CENTER}
                    x2={tipX}
                    y2={tipY}
                    stroke="#1D68F2"
                    strokeWidth={2.5}
                    strokeLinecap="round"
                  />
                  <circle cx={CENTER} cy={CENTER} r={4} fill="#1D68F2" />
                  <circle
                    cx={tipX}
                    cy={tipY}
                    r={isInnerSelected ? 15 : 17}
                    fill="#1D68F2"
                  />
                  {mode === "minutes" && draftMinute % 5 !== 0 && (
                    <circle cx={tipX} cy={tipY} r={2.5} fill="#FFFFFF" />
                  )}
                </svg>

                {/* Dial Numbers */}
                {mode === "hours" ? (
                  <>
                    {outerHours.map((h, i) => {
                      const rad = (i * 30 * Math.PI) / 180;
                      const x = CENTER + R_OUTER * Math.sin(rad);
                      const y = CENTER - R_OUTER * Math.cos(rad);
                      const isSelected = draftHour === h;
                      return (
                        <span
                          key={h}
                          style={{ left: x, top: y }}
                          className={`absolute -translate-x-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-sm font-medium pointer-events-none tabular-nums ${
                            isSelected
                              ? "text-white font-semibold"
                              : "text-gray-800 dark:text-gray-200"
                          }`}
                        >
                          {h}
                        </span>
                      );
                    })}
                    {innerHours.map((h, i) => {
                      const rad = (i * 30 * Math.PI) / 180;
                      const x = CENTER + R_INNER * Math.sin(rad);
                      const y = CENTER - R_INNER * Math.cos(rad);
                      const isSelected = draftHour === h;
                      return (
                        <span
                          key={h}
                          style={{ left: x, top: y }}
                          className={`absolute -translate-x-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center text-xs font-medium pointer-events-none tabular-nums ${
                            isSelected
                              ? "text-white font-semibold"
                              : "text-gray-600 dark:text-gray-400"
                          }`}
                        >
                          {h}
                        </span>
                      );
                    })}
                  </>
                ) : (
                  minuteSteps.map((m, i) => {
                    const rad = (i * 30 * Math.PI) / 180;
                    const x = CENTER + R_OUTER * Math.sin(rad);
                    const y = CENTER - R_OUTER * Math.cos(rad);
                    const isSelected = draftMinute === m;
                    return (
                      <span
                        key={m}
                        style={{ left: x, top: y }}
                        className={`absolute -translate-x-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-sm font-medium pointer-events-none tabular-nums ${
                          isSelected
                            ? "text-white font-semibold"
                            : "text-gray-800 dark:text-gray-200"
                        }`}
                      >
                        {pad2(m)}
                      </span>
                    );
                  })
                )}
              </div>

              {/* Footer Actions */}
              <div className="flex items-center justify-between pt-3 mt-1">
                <button
                  type="button"
                  onClick={handleClear}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#1D68F2] dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 transition-colors cursor-pointer"
                >
                  {isId ? "Hapus" : "Clear"}
                </button>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={handleCancel}
                    className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#1D68F2] dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 transition-colors cursor-pointer"
                  >
                    {isId ? "Batal" : "Cancel"}
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirm}
                    className="px-3 py-1.5 rounded-lg text-xs font-bold text-[#1D68F2] dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 transition-colors cursor-pointer"
                  >
                    OK
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        onClick={handleOpen}
        className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs sm:text-sm bg-white dark:bg-gray-900 border border-[#E5E7EB] dark:border-gray-700 rounded-xl text-left transition-colors focus:outline-none focus:border-[#F97316] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer ${className}`}
      >
        <span className="flex items-center gap-2.5 min-w-0">
          <Clock size={16} className="text-[#9CA3AF] shrink-0" />
          <span
            className={`tabular-nums truncate ${
              value ? "text-[#1F2937] dark:text-gray-100 font-medium" : "text-[#9CA3AF] dark:text-gray-500"
            }`}
          >
            {value || placeholder || "--:--"}
          </span>
        </span>
        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 shrink-0">
          24h
        </span>
      </button>
      {popover}
    </>
  );
}
