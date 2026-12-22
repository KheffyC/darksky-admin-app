import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { payments, members } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { paymentTimestamp } from '@/lib/dates';

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const body = await req.json();
  const { id: memberId } = await params;

  const member = await db
    .select({ id: members.id, isActive: members.isActive })
    .from(members)
    .where(eq(members.id, memberId))
    .limit(1);

  if (member.length === 0) {
    return NextResponse.json({ error: 'Member not found' }, { status: 404 });
  }

  if (!member[0].isActive) {
    return NextResponse.json({ error: 'Archived members cannot receive new payments' }, { status: 400 });
  }

  const payment = await db
    .insert(payments)
    .values({
      id: crypto.randomUUID(),
      memberId,
      amountPaid: body.amountPaid,
      paymentDate: paymentTimestamp(body.paymentDate),
      isActive: true,
      note: body.note || 'manual',
      paymentMethod: body.paymentMethod || 'card', // Default to 'card' if not provided
      cardLast4: body.cardLast4 || '',
      customerName: body.customerName || '',
      scheduleId: body.scheduleId || null,
      isLate: body.isLate || false,
      updatedAt: new Date().toISOString(),
    })
    .returning();

  return NextResponse.json(payment[0]);
}
