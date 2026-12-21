'use client';

import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import { Sheet } from '@/components/ui/Sheet';

type ConfirmOptions = {
  title: string;
  message?: string;
  confirmLabel?: string; // defaults to "Delete"
  destructive?: boolean; // red confirm button; defaults to true
};

const ConfirmContext = createContext<((options: ConfirmOptions) => Promise<boolean>) | null>(null);

/** Replaces window.confirm with an in-app sheet: `if (await confirm({ title: 'Delete "X"?' })) …` */
export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [options, setOptions] = useState<ConfirmOptions | null>(null);
  const resolver = useRef<((answer: boolean) => void) | null>(null);

  const confirm = useCallback((next: ConfirmOptions) => {
    resolver.current?.(false);
    setOptions(next);
    return new Promise<boolean>((resolve) => {
      resolver.current = resolve;
    });
  }, []);

  const answer = (value: boolean) => {
    resolver.current?.(value);
    resolver.current = null;
    setOptions(null);
  };

  const destructive = options?.destructive ?? true;

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {options && (
        <Sheet title={options.title} onClose={() => answer(false)}>
          {options.message && <p className="mb-5 text-sm text-muted">{options.message}</p>}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => answer(false)}
              className="min-h-[48px] rounded-full border border-line-strong px-5 text-sm font-semibold text-ink hover:border-ink"
            >
              Cancel
            </button>
            <button
              type="button"
              autoFocus
              onClick={() => answer(true)}
              className={`min-h-[48px] rounded-full px-5 text-sm font-semibold text-white ${
                destructive ? 'bg-behind-solid hover:bg-behind' : 'bg-ink text-on-ink hover:bg-ink-hover'
              }`}
            >
              {options.confirmLabel ?? 'Delete'}
            </button>
          </div>
        </Sheet>
      )}
    </ConfirmContext.Provider>
  );
}

export function useConfirm() {
  const confirm = useContext(ConfirmContext);
  if (!confirm) throw new Error('useConfirm must be used within a ConfirmProvider');
  return confirm;
}
