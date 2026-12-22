import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { setCompletedSeasons } from '@/lib/vet-tuition';

/**
 * PATCH /api/members/[id]/seasons - { completedSeasons: ["2026", "2024"] }
 * Sets which of the 5 prior seasons they completed (vet status); tuition moves with it.
 */
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { id } = await params;
    const { completedSeasons } = await request.json();
    if (!Array.isArray(completedSeasons) || completedSeasons.some((s) => typeof s !== 'string')) {
      return NextResponse.json({ error: 'Send the completed seasons as a list' }, { status: 400 });
    }

    const result = await db.transaction((tx) =>
      setCompletedSeasons(tx, id, completedSeasons, session.user?.email || session.user?.name || 'Unknown'),
    );
    if (!result) {
      return NextResponse.json({ error: 'Member not found' }, { status: 404 });
    }
    if ('error' in result) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error('Error updating completed seasons:', error);
    return NextResponse.json({ error: 'Failed to save' }, { status: 500 });
  }
}
