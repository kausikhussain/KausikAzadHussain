"use client";

import { Printer } from "lucide-react";
import { cn } from "@/lib/utils";

/** Opens the browser print dialog; the résumé page ships A4 print styles. */
export function PrintButton({ className }: { className?: string }) {
  return (
    <button type="button" onClick={() => window.print()} className={cn(className)}>
      <Printer aria-hidden className="size-4" />
      Print
    </button>
  );
}
