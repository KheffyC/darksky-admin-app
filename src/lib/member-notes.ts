import { and, desc, eq, inArray, isNull } from 'drizzle-orm';
import { db } from '@/lib/db';
import { memberNotes } from '@/db/schema';

export type OpenLateNotice = { id: string; body: string; promisedBy: string | null; createdAt: string };

/** Each member's newest unresolved "paying late" note, keyed by member id. */
export async function getOpenLateNotices(memberIds: string[]) {
  const notices = new Map<string, OpenLateNotice>();
  if (memberIds.length === 0) return notices;

  const rows = await db
    .select({
      id: memberNotes.id,
      memberId: memberNotes.memberId,
      body: memberNotes.body,
      promisedBy: memberNotes.promisedBy,
      createdAt: memberNotes.createdAt,
    })
    .from(memberNotes)
    .where(and(inArray(memberNotes.memberId, memberIds), eq(memberNotes.kind, 'late_notice'), isNull(memberNotes.resolvedAt)))
    .orderBy(desc(memberNotes.createdAt));

  for (const { memberId, ...notice } of rows) {
    if (!notices.has(memberId)) notices.set(memberId, notice);
  }
  return notices;
}
