'use client';

import { Dialog, DialogBackdrop, DialogPanel, DialogTitle } from '@headlessui/react';
import { XMarkIcon } from '@heroicons/react/24/outline';

export const inputClass =
  'min-h-[48px] w-full rounded-2xl border border-line-strong bg-surface px-4 text-base text-ink placeholder:text-subtle focus:border-ink focus:outline-none focus:ring-2 focus:ring-ink/10';
export const labelClass = 'block space-y-1.5';
export const labelTextClass = 'text-xs font-semibold uppercase tracking-[0.15em] text-muted';
export const primaryButtonClass =
  'min-h-[52px] w-full rounded-full border border-ink bg-ink text-base font-semibold text-on-ink transition hover:bg-ink-hover disabled:opacity-50';

/**
 * Bottom sheet on phones, centered dialog on larger screens. Closes on Escape
 * or a tap outside, keeps keyboard focus inside, and stops the page behind it
 * from scrolling.
 */
export function Sheet({
  title,
  onClose,
  wide = false,
  children,
}: {
  title: string;
  onClose: () => void;
  wide?: boolean; // for tables that need more room on a computer
  children: React.ReactNode;
}) {
  return (
    <Dialog open onClose={onClose} className="relative z-[60]">
      <DialogBackdrop className="fixed inset-0 bg-black/50" />
      <div className="fixed inset-0 flex items-end justify-center sm:items-center sm:p-4">
        <DialogPanel className={`max-h-[92dvh] w-full ${wide ? 'max-w-4xl' : 'max-w-md'} overflow-y-auto overscroll-contain rounded-t-3xl bg-surface p-5 pb-[max(2rem,env(safe-area-inset-bottom))] sm:rounded-3xl`}>
          <div className="mb-4 flex items-center justify-between">
            <DialogTitle className="text-xl font-semibold text-ink">{title}</DialogTitle>
            <button type="button" onClick={onClose} aria-label="Close" className="rounded-full p-2 text-muted hover:text-ink">
              <XMarkIcon className="h-6 w-6" />
            </button>
          </div>
          {children}
        </DialogPanel>
      </div>
    </Dialog>
  );
}
