import { NextResponse } from 'next/server';
import { and, eq, isNotNull } from 'drizzle-orm';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { members } from '@/db/schema';
import { getViewingSeason } from '@/lib/current-season';

// GET /api/birthdays - Active members in the viewing season, with birthdays where known
export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { season } = await getViewingSeason();
    const inSeason = and(eq(members.season, season), eq(members.isActive, true));
    const [withBirthday, all] = await Promise.all([
      db
        .select({
          id: members.id,
          firstName: members.firstName,
          lastName: members.lastName,
          section: members.section,
          birthday: members.birthday,
        })
        .from(members)
        .where(and(inSeason, isNotNull(members.birthday))),
      db.select({ id: members.id }).from(members).where(inSeason),
    ]);

    return NextResponse.json({ season, members: withBirthday, missingCount: all.length - withBirthday.length });
  } catch (error) {
    console.error('Error fetching birthdays:', error);
    return NextResponse.json({ error: 'Failed to fetch birthdays' }, { status: 500 });
  }
}
