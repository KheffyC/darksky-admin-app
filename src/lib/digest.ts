import { addDays, type NeedsAttention } from '@/lib/needs-attention';

function shortDate(date: string) {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

function weekday(date: string) {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' });
}

/**
 * Missed payments ride along in the push only on the Monday after a due date
 * (the Home page shows them every day until they're paid).
 */
export function isMissedPaymentMonday(attention: NeedsAttention, weekdayName: string) {
  const due = attention.missedPayments?.latestSchedule.dueDate;
  return weekdayName === 'Mon' && !!due && due >= addDays(attention.today, -7) && due < attention.today;
}

/** "Alex Kim", "Alex Kim & Sam Lee", or "Alex Kim, Sam Lee & Jo Park". */
function joinNames(names: string[]) {
  return names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} & ${names[names.length - 1]}`;
}

/**
 * The push text for a day, or null when nothing needs attention (no push on quiet days).
 * Reimbursements stay on the Home page only; there are too many to be worth a push.
 *
 * Birthdays: one today always sends a push and leads the title by name. Later
 * ones this week only ride along when a push is going out anyway, so a single
 * birthday doesn't ping you all week.
 */
export function buildDigest(attention: NeedsAttention, includeMissedPayments: boolean) {
  const parts: string[] = [];
  const birthdaysToday = attention.birthdays.filter((birthday) => birthday.date === attention.today);
  const birthdaysLater = attention.birthdays.filter((birthday) => birthday.date !== attention.today);

  const behind = attention.missedPayments?.members ?? [];
  if (includeMissedPayments && behind.length > 0) {
    const schedule = attention.missedPayments!.latestSchedule;
    parts.push(`${behind.length} member${behind.length === 1 ? '' : 's'} behind on ${schedule.name} (due ${shortDate(schedule.dueDate)})`);
  }

  for (const event of attention.upcoming) {
    const when = event.date === attention.today ? 'today' : event.date === addDays(attention.today, 1) ? 'tomorrow' : weekday(event.date);
    parts.push(event.type === 'show' ? `Show ${when}${event.location ? ` at ${event.location}` : ''}` : `${event.title} ${when}`);
  }

  const overdue = attention.tasks.filter((task) => task.overdue).length;
  const dueSoon = attention.tasks.length - overdue;
  if (overdue > 0) parts.push(`${overdue} overdue task${overdue === 1 ? '' : 's'}`);
  if (dueSoon > 0) parts.push(`${dueSoon} task${dueSoon === 1 ? '' : 's'} due this week`);

  if (parts.length === 0 && birthdaysToday.length === 0) return null;

  const needs = parts.length > 0 ? `${parts.length} thing${parts.length === 1 ? '' : 's'} need${parts.length === 1 ? 's' : ''} attention` : '';
  const body = [
    ...birthdaysToday.map((birthday) => `${birthday.name} turns ${birthday.turning} today`),
    ...parts,
    ...(birthdaysLater.length > 0
      ? [`Birthday${birthdaysLater.length === 1 ? '' : 's'}: ${birthdaysLater.map((birthday) => `${birthday.name} ${birthday.date === addDays(attention.today, 1) ? 'tomorrow' : weekday(birthday.date)}`).join(', ')}`]
      : []),
  ];

  if (birthdaysToday.length === 0) return { title: needs, body: body.join(' · ') };
  const names = joinNames(birthdaysToday.map((birthday) => birthday.name));
  const birthdayTitle = birthdaysToday.length === 1 ? `🎂 ${names}'s birthday today` : `🎂 Birthdays today: ${names}`;
  return { title: needs ? `${birthdayTitle} · ${needs}` : birthdayTitle, body: body.join(' · ') };
}
