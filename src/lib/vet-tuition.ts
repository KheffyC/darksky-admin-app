import { eq } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import { db } from '@/lib/db';
import { members, settings, tuitionEditLogs } from '@/db/schema';

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** How far back completed seasons count toward the vet discount. */
export const VET_LOOKBACK_SEASONS = 5;

/** The seasons that can count for a member in `season`: the 5 before it, newest first ("2027" → 2026…2022). */
export function priorSeasonYears(season: string) {
  if (!/^\d{4}$/.test(season)) return [];
  const year = Number(season);
  return Array.from({ length: VET_LOOKBACK_SEASONS }, (_, i) => String(year - 1 - i));
}

/**
 * Which prior seasons a member completed. Records from before the years were
 * tracked only have a count; until someone ticks the real years, treat those
 * as the most recent seasons.
 */
export function effectiveCompletedSeasons(member: { season: string; previousSeasons: number; completedSeasons: string[] | null }) {
  const allowed = priorSeasonYears(member.season);
  const recorded = (member.completedSeasons ?? []).filter((s) => allowed.includes(s));
  if (recorded.length > 0 || member.previousSeasons === 0) return recorded;
  return allowed.slice(0, member.previousSeasons);
}

/**
 * Tuition is never typed in directly: it follows the seasons a member
 * completed ("vet status"). Each one takes the season's vet discount (Settings,
 * $100 by default) off tuition. Changing them moves tuition by the difference
 * and logs it in the tuition history.
 *
 * Returns the saved values, null when the member doesn't exist, or an error
 * message when a season isn't one of the 5 before theirs.
 */
export async function setCompletedSeasons(tx: Tx, memberId: string, seasons: string[], editedBy: string) {
  const [member] = await tx.select().from(members).where(eq(members.id, memberId)).limit(1);
  if (!member) return null;

  const allowed = priorSeasonYears(member.season);
  if (seasons.some((s) => !allowed.includes(s))) {
    return { error: `Pick seasons from ${allowed.at(-1)} to ${allowed[0]}` };
  }
  const completed = allowed.filter((s) => seasons.includes(s)); // dedupe, newest first
  const count = completed.length;

  const [seasonSettings] = await tx
    .select({ vetDiscount: settings.vetDiscount })
    .from(settings)
    .where(eq(settings.season, member.season))
    .limit(1);
  const discount = (count - member.previousSeasons) * (seasonSettings?.vetDiscount ?? 0);
  const tuitionAmount = Math.max(member.tuitionAmount - discount, 0);
  const now = new Date().toISOString();

  await tx
    .update(members)
    .set({ completedSeasons: completed, previousSeasons: count, tuitionAmount, updatedAt: now })
    .where(eq(members.id, memberId));

  if (tuitionAmount !== member.tuitionAmount) {
    await tx.insert(tuitionEditLogs).values({
      id: nanoid(),
      memberId,
      oldAmount: Math.round(member.tuitionAmount),
      newAmount: Math.round(tuitionAmount),
      editedBy: `${editedBy} (completed seasons ${member.previousSeasons} → ${count}${count ? `: ${completed.join(', ')}` : ''})`,
      editedAt: now,
    });
  }

  return { completedSeasons: completed, previousSeasons: count, tuitionAmount };
}
