"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

import { ChevronDownIcon, CheckIcon, SpinnerIcon } from "@/components/Icons";
import { cx } from "@/lib/utils";

interface InlineSelectProps {
  value: string;
  options: string[];
  /** Called with the newly selected value. May be async; the spinner shows
   *  until it resolves. Parent owns optimistic update + rollback. */
  onChange: (next: string) => void | Promise<void>;
  /** Renders the trigger + each option (e.g. a colored badge). */
  renderOption: (value: string) => ReactNode;
  ariaLabel: string;
  disabled?: boolean;
}

/**
 * Inline, editable dropdown for table cells.
 *
 * The menu is rendered in a portal with fixed positioning so it escapes the
 * table's horizontal-scroll clipping and never gets cut off. Closes on outside
 * click, Escape, scroll, or resize.
 */
export function InlineSelect({
  value,
  options,
  onChange,
  renderOption,
  ariaLabel,
  disabled,
}: InlineSelectProps) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number; width: number } | null>(null);
  const [mounted, setMounted] = useState(false);

  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => setMounted(true), []);

  // Ensure the current value is always selectable even if not in the schema list.
  const optionList = options.includes(value) ? options : [value, ...options];

  const place = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const estimatedHeight = Math.min(280, optionList.length * 44 + 8);
    const openUp = rect.bottom + estimatedHeight > window.innerHeight && rect.top > estimatedHeight;
    setCoords({
      top: openUp ? rect.top - estimatedHeight - 6 : rect.bottom + 6,
      left: rect.left,
      width: rect.width,
    });
  }, [optionList.length]);

  useLayoutEffect(() => {
    if (open) place();
  }, [open, place]);

  // Close on outside interaction.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (
        !triggerRef.current?.contains(e.target as Node) &&
        !menuRef.current?.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onScrollOrResize = () => setOpen(false);

    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScrollOrResize, true);
    window.addEventListener("resize", onScrollOrResize);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScrollOrResize, true);
      window.removeEventListener("resize", onScrollOrResize);
    };
  }, [open]);

  async function select(next: string) {
    setOpen(false);
    if (next === value) return;
    setSaving(true);
    try {
      await onChange(next);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled || saving}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => setOpen((o) => !o)}
        className={cx(
          "group inline-flex items-center gap-1 rounded-lg px-1 py-0.5 transition",
          "hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40 dark:hover:bg-slate-800",
          (disabled || saving) && "cursor-wait opacity-70",
        )}
      >
        {saving ? (
          <SpinnerIcon className="h-4 w-4 animate-spin text-slate-400" />
        ) : (
          renderOption(value)
        )}
        <ChevronDownIcon
          className={cx(
            "h-3.5 w-3.5 text-slate-400 transition-transform",
            open && "rotate-180",
          )}
        />
      </button>

      {mounted && open && coords
        ? createPortal(
            <div
              ref={menuRef}
              role="listbox"
              style={{ top: coords.top, left: coords.left, minWidth: Math.max(coords.width, 168) }}
              className="fixed z-[120] animate-fade-in overflow-hidden rounded-xl border border-slate-200 bg-white p-1 shadow-xl dark:border-slate-700 dark:bg-slate-900"
            >
              {optionList.map((opt) => {
                const isCurrent = opt === value;
                return (
                  <button
                    key={opt}
                    type="button"
                    role="option"
                    aria-selected={isCurrent}
                    onClick={() => void select(opt)}
                    className={cx(
                      "flex w-full items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left transition",
                      "hover:bg-slate-100 dark:hover:bg-slate-800",
                      isCurrent && "bg-slate-50 dark:bg-slate-800/60",
                    )}
                  >
                    {renderOption(opt)}
                    {isCurrent ? (
                      <CheckIcon className="h-4 w-4 flex-none text-brand-600 dark:text-brand-300" />
                    ) : null}
                  </button>
                );
              })}
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
