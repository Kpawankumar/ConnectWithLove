"use client";
import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { useState, type ReactNode } from "react";
export function Sheet({
  title,
  trigger,
  children,
  className,
}: {
  title: string;
  trigger: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const [open, set] = useState(false);
  return (
    <Dialog.Root open={open} onOpenChange={set}>
      <Dialog.Trigger className={className} aria-label={title}>
        {trigger}
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/30" />
        <Dialog.Content
          aria-describedby={undefined}
          className="sheet fixed right-0 top-0 z-50 h-dvh w-80 max-w-full overflow-auto bg-white p-6 shadow-xl"
        >
          <div className="flex items-center justify-between mb-6">
            <Dialog.Title>{title}</Dialog.Title>
            <Dialog.Close aria-label="Close">
              <X />
            </Dialog.Close>
          </div>
          <div
            onClick={(e) => {
              if ((e.target as Element).closest("a,[data-close]")) set(false);
            }}
          >
            {children}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
