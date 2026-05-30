"use client";

import { DownloadIcon } from "@/components/Icons";

/**
 * "Export PDF" (bonus feature). Rather than pulling in a heavy PDF library, we
 * use the browser's native print-to-PDF. Print-specific CSS in globals.css hides
 * the chrome (header buttons, footer) so the printed/saved page is a clean
 * project summary.
 */
export function ExportButton() {
  function handleExport() {
    const root = document.documentElement;
    const wasDark = root.classList.contains("dark");

    // Force a light theme for the printout so the PDF is clean and readable,
    // then restore the user's theme once the print dialog closes.
    if (wasDark) {
      root.classList.remove("dark");
      const restore = () => {
        root.classList.add("dark");
        window.removeEventListener("afterprint", restore);
      };
      window.addEventListener("afterprint", restore);
    }

    window.print();
  }

  return (
    <button
      type="button"
      onClick={handleExport}
      data-export-pdf
      className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
    >
      <DownloadIcon className="h-4 w-4" />
      Export PDF
    </button>
  );
}
