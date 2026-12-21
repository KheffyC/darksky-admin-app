import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { memberNotes } from '@/db/schema';
import { parseMemberNoteInput } from '../validate';

type Params = { params: Promise<{ id: string }> };

/**
 * PUT /api/member-notes/[id]
 * - { action: 'resolve' } closes a late notice (they paid, or it no longer matters)
 * - { action: 'reopen' } opens it again
 * - otherwise the body is a full edit: { kind, body, promisedBy? }
 */
export async function PUT(request: NextRequest, { params }: Params) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { id } = await params;
    const body = await request.json();

    let changes: Partial<typeof memberNotes.$inferInsert>;
    if (body.action === 'resolve') {
      changes = { resolvedAt: new Date().toISOString() };
    } else if (body.action === 'reopen') {
      changes = { resolvedAt: null };
    } else {
      const parsed = parseMemberNoteInput(body);
      if ('error' in parsed) {
        return NextResponse.json({ error: parsed.error }, { status: 400 });
      }
      changes = parsed;
    }

    const [row] = await db
      .update(memberNotes)
      .set({ ...changes, updatedAt: new Date().toISOString() })
      .where(eq(memberNotes.id, id))
      .returning();
    if (!row) {
      return NextResponse.json({ error: 'Note not found' }, { status: 404 });
    }

    return NextResponse.json(row);
  } catch (error) {
    console.error('Error updating member note:', error);
    return NextResponse.json({ error: 'Failed to update note' }, { status: 500 });
  }
}

// DELETE /api/member-notes/[id]
export async function DELETE(_request: NextRequest, { params }: Params) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { id } = await params;
    await db.delete(memberNotes).where(eq(memberNotes.id, id));
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Error deleting member note:', error);
    return NextResponse.json({ error: 'Failed to delete note' }, { status: 500 });
  }
}
