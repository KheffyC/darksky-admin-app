import { formatShortDate, todayISO } from '@/lib/dates';

type Notice = { promisedBy: string | null };

/** "Pays by Oct 10", or red "Missed Oct 10" once that date passes without the note being resolved. Never wraps. */
export function LateNoticeBadge({ notice }: { notice: Notice }) {
  const missed = !!notice.promisedBy && notice.promisedBy < todayISO();
  const label = notice.promisedBy
    ? missed
      ? `Missed ${formatShortDate(notice.promisedBy)}`
      : `Pays by ${formatShortDate(notice.promisedBy)}`
    : 'Paying late';

  return (
    <span
      className={`inline-flex flex-none items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
        missed ? 'border-behind-line bg-behind-soft text-behind' : 'border-flag-line bg-flag-soft text-flag'
      }`}
    >
      {label}
    </span>
  );
}
