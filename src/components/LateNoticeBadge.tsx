import { formatShortDate, todayISO } from '@/lib/dates';

type Notice = { promisedBy: string | null };

/** "Paying late · by Oct 10", or red once that date has passed without the note being resolved. */
export function LateNoticeBadge({ notice }: { notice: Notice }) {
  const missed = !!notice.promisedBy && notice.promisedBy < todayISO();
  const label = notice.promisedBy
    ? missed
      ? `Promised ${formatShortDate(notice.promisedBy)} · not resolved`
      : `Paying late · by ${formatShortDate(notice.promisedBy)}`
    : 'Paying late';

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
        missed ? 'border-behind-line bg-behind-soft text-behind' : 'border-flag-line bg-flag-soft text-flag'
      }`}
    >
      {label}
    </span>
  );
}
