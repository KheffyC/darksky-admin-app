'use client';

import { useEffect } from 'react';

const PICKER_TYPES = new Set(['date', 'datetime-local', 'time', 'month']);

/**
 * Desktop browsers only open the native date picker from the small calendar
 * icon; clicking the rest of the field selects a month/day/year segment to
 * type into. This opens the picker from a click anywhere on any date or time
 * field in the app. Phones already open their picker on tap.
 */
export function DatePickerOnClick() {
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const input = event.target;
      if (!(input instanceof HTMLInputElement) || !PICKER_TYPES.has(input.type)) return;
      if (input.disabled || input.readOnly || typeof input.showPicker !== 'function') return;
      try {
        input.showPicker();
      } catch {
        // Already open, or the browser won't allow it here; typing still works
      }
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);

  return null;
}
