import { cleanText, isDate } from '@/lib/session-user';

export type MemberNoteInput = { kind: 'note' | 'late_notice'; body: string; promisedBy: string | null };

/** { kind, body, promisedBy? } from a request body, or an error message. */
export function parseMemberNoteInput(input: unknown): MemberNoteInput | { error: string } {
  const value = (input ?? {}) as Record<string, unknown>;
  const kind = value.kind === 'late_notice' ? 'late_notice' : 'note';
  const body = cleanText(value.body);
  if (!body) return { error: 'Write the note first' };
  if (body.length > 2000) return { error: 'Keep the note under 2,000 characters' };

  if (value.promisedBy && !isDate(value.promisedBy)) return { error: 'Pick a valid date' };
  const promisedBy = isDate(value.promisedBy) ? value.promisedBy : null;
  if (kind === 'late_notice' && !promisedBy) return { error: 'Add the date they said they would pay by' };

  return { kind, body, promisedBy: kind === 'late_notice' ? promisedBy : null };
}
