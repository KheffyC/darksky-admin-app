import { NextRequest, NextResponse } from 'next/server';
import { desc, eq } from 'drizzle-orm';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { memberNotes, members, users } from '@/db/schema';
import { parseMemberNoteInput } from '@/app/api/member-notes/validate';

type Params = { params: Promise<{ id: string }> };

// GET /api/members/[id]/notes - Payment notes for a member, newest first
export async function GET(_request: NextRequest, { params }: Params) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { id } = await params;
    const rows = await db
      .select({
        id: memberNotes.id,
        kind: memberNotes.kind,
        body: memberNotes.body,
        promisedBy: memberNotes.promisedBy,
        resolvedAt: memberNotes.resolvedAt,
        createdAt: memberNotes.createdAt,
        authorName: users.firstName,
      })
      .from(memberNotes)
      .leftJoin(users, eq(memberNotes.createdBy, users.id))
      .where(eq(memberNotes.memberId, id))
      .orderBy(desc(memberNotes.createdAt));

    return NextResponse.json(rows);
  } catch (error) {
    console.error('Error fetching member notes:', error);
    return NextResponse.json({ error: 'Failed to fetch notes' }, { status: 500 });
  }
}

// POST /api/members/[id]/notes - { kind, body, promisedBy? }
export async function POST(request: NextRequest, { params }: Params) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { id } = await params;
    const parsed = parseMemberNoteInput(await request.json());
    if ('error' in parsed) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    const [member] = await db.select({ id: members.id }).from(members).where(eq(members.id, id)).limit(1);
    if (!member) {
      return NextResponse.json({ error: 'Member not found' }, { status: 404 });
    }

    const now = new Date().toISOString();
    const [note] = await db
      .insert(memberNotes)
      .values({ id: crypto.randomUUID(), memberId: id, ...parsed, createdBy: session.user.id, createdAt: now, updatedAt: now })
      .returning();

    return NextResponse.json(note, { status: 201 });
  } catch (error) {
    console.error('Error creating member note:', error);
    return NextResponse.json({ error: 'Failed to save note' }, { status: 500 });
  }
}
