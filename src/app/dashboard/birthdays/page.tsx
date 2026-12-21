'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CakeIcon } from '@heroicons/react/24/outline';
import { SkeletonRows } from '@/components/ui/Skeleton';
import { formatCalendarDate, todayISO } from '@/lib/dates';

type Member = { id: string; firstName: string; lastName: string; section: string | null; birthday: string };
type Data = { season: string; members: Member[]; missingCount: number };

type Row = Member & {
  monthDay: string; // MM-DD, for sorting within the year
  thisYear: string; // this year's birthday as YYYY-MM-DD
  turning: number;
  daysAway: number; // negative once it has passed
};

const DAY_MS = 86_400_000;

function isLeapYear(year: number) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/** Every member's birthday in this calendar year, in Pacific time. */
function toRows(members: Member[], today: string): Row[] {
  const year = Number(today.slice(0, 4));
  const todayMs = Date.parse(`${today}T00:00:00Z`);
  return members
    .map((member) => {
      const [birthYear, month, day] = member.birthday.slice(0, 10).split('-');
      // Feb 29 birthdays fall on Feb 28 in other years
      const monthDay = month === '02' && day === '29' && !isLeapYear(year) ? '02-28' : `${month}-${day}`;
      const thisYear = `${year}-${monthDay}`;
      return {
        ...member,
        monthDay,
        thisYear,
        turning: year - Number(birthYear),
        daysAway: Math.round((Date.parse(`${thisYear}T00:00:00Z`) - todayMs) / DAY_MS),
      };
    })
    .sort((a, b) => a.monthDay.localeCompare(b.monthDay) || a.lastName.localeCompare(b.lastName));
}

function whenLabel(daysAway: number) {
  if (daysAway === 0) return 'Today';
  if (daysAway === 1) return 'Tomorrow';
  if (daysAway > 1) return `In ${daysAway} days`;
  if (daysAway === -1) return 'Yesterday';
  return `${-daysAway} days ago`;
}

export default function BirthdaysPage() {
  const [data, setData] = useState<Data | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    fetch('/api/birthdays')
      .then((response) => (response.ok ? response.json() : Promise.reject()))
      .then(setData)
      .catch(() => setFailed(true));
  }, []);

  const today = todayISO();
  const rows = data ? toRows(data.members, today) : [];
  const upcoming = rows.filter((row) => row.daysAway >= 0);
  const past = rows.filter((row) => row.daysAway < 0).reverse(); // most recent first

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted">
          {today.slice(0, 4)}
          {data ? ` · ${data.season} season` : ''}
        </p>
        <h1 className="mt-1 text-3xl font-semibold tracking-[-0.03em] text-ink">Birthdays</h1>
      </div>

      {failed ? (
        <p className="text-sm text-behind">Couldn&apos;t load birthdays. Refresh to try again.</p>
      ) : !data ? (
        <SkeletonRows rows={5} className="h-14" />
      ) : rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line-strong bg-surface p-8 text-center">
          <p className="font-semibold text-ink">No birthdays on file</p>
          <p className="mt-1 text-sm text-muted">Add one from a member&apos;s page, or it comes in with the Jotform import.</p>
        </div>
      ) : (
        <>
          <BirthdayList title="Coming up" rows={upcoming} empty="No more birthdays this year." />
          <BirthdayList title="Earlier this year" rows={past} empty="None yet this year." muted />
        </>
      )}

      {data && data.missingCount > 0 && (
        <p className="text-sm text-muted">
          {data.missingCount} active member{data.missingCount === 1 ? ' has' : 's have'} no birthday on file.
        </p>
      )}
    </div>
  );
}

function BirthdayList({ title, rows, empty, muted = false }: { title: string; rows: Row[]; empty: string; muted?: boolean }) {
  return (
    <section className="rounded-2xl border border-line bg-surface p-4">
      <div className="mb-1 flex items-center justify-between">
        <h2 className="text-xs font-bold uppercase tracking-[0.15em] text-ink">{title}</h2>
        <span className="text-xs text-muted">{rows.length}</span>
      </div>
      {rows.length === 0 ? (
        <p className="py-2 text-sm text-muted">{empty}</p>
      ) : (
        <ul className="divide-y divide-line">
          {rows.map((row) => {
            const isToday = row.daysAway === 0;
            const soon = row.daysAway > 0 && row.daysAway <= 7;
            return (
              <li key={row.id}>
                <Link href={`/dashboard/members/${row.id}`} className="flex min-h-[52px] items-center gap-3 py-1.5">
                  <span
                    className={`flex h-11 w-11 flex-none flex-col items-center justify-center rounded-xl border ${
                      isToday ? 'border-ink bg-ink text-on-ink' : 'border-line bg-wash text-ink'
                    }`}
                  >
                    <span className="text-[10px] font-bold uppercase leading-none">{formatCalendarDate(row.thisYear, { month: 'short' })}</span>
                    <span className="text-base font-extrabold leading-tight">{Number(row.thisYear.slice(8))}</span>
                  </span>
                  <span className={`min-w-0 flex-1 ${muted ? 'opacity-70' : ''}`}>
                    <span className="flex items-center gap-1.5 truncate font-semibold text-ink">
                      {row.firstName} {row.lastName}
                      {isToday && <CakeIcon className="h-4 w-4 flex-none" aria-label="Birthday today" />}
                    </span>
                    <span className="block truncate text-xs text-muted">
                      {muted ? 'Turned' : 'Turns'} {row.turning}
                      {row.section ? ` · ${row.section}` : ''}
                    </span>
                  </span>
                  <span className={`flex-none text-sm ${isToday ? 'font-bold text-ink' : soon ? 'font-semibold text-ink' : 'text-muted'}`}>
                    {whenLabel(row.daysAway)}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
