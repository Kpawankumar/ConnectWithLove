// Adapted from shadcn/ui's New York input. See docs/SHADCN-LICENSE.txt.
import type { ComponentProps } from "react";
export function Input({ type, ...props }: ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className="min-w-0 shadow-xs transition-[color,box-shadow] selection:bg-rose-100 file:inline-flex file:border-0 file:bg-transparent file:text-sm file:font-medium focus-visible:ring-2 focus-visible:ring-rose-200 aria-invalid:border-rose-700"
      {...props}
    />
  );
}
