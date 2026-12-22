import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { members, payments, paymentSchedules } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { getViewingSeason } from '@/lib/current-season';
import { isPaidLate } from '@/lib/dates';
import { getOpenLateNotices } from '@/lib/member-notes';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const includeArchived = searchParams.get('includeArchived') === 'true';
  const { season } = await getViewingSeason();

  const baseQuery = db
    .select()
    .from(members)
    .leftJoin(
      payments,
      and(eq(payments.memberId, members.id), eq(payments.isActive, true))
    )
    .leftJoin(
      paymentSchedules,
      eq(payments.scheduleId, paymentSchedules.id)
    );

  const inSeason = eq(members.season, season);
  const membersWithPayments = includeArchived
    ? await baseQuery.where(inSeason).orderBy(members.lastName)
    : await baseQuery.where(and(inSeason, eq(members.isActive, true))).orderBy(members.lastName);

  // Group payments by member and calculate totals
  const memberMap = new Map();
  
  membersWithPayments.forEach(row => {
    const member = row.Member;
    const payment = row.Payment;
    const schedule = row.PaymentSchedule;
    
    if (!memberMap.has(member.id)) {
      memberMap.set(member.id, {
        id: member.id,
        name: `${member.firstName} ${member.lastName}`,
        isActive: member.isActive,
        archived: member.isActive === false,
        section: member.section,
        tuitionAmount: member.tuitionAmount,
        payments: [],
        paymentGroups: new Map(), // Group payments by schedule
      });
    }
    
    if (payment) {
      // Automatically determine if payment is late based on schedule due date
      let isLate = false;
      if (schedule && schedule.dueDate) {
        // Late only if paid on a later Pacific day; any time on the due date counts
        isLate = isPaidLate(payment.paymentDate, schedule.dueDate);
      }

      const paymentWithSchedule = {
        ...payment,
        schedule,
        isLate, // Override with calculated late status
        amountPaid: payment.amountPaid,
        paymentDate: payment.paymentDate,
      };
      
      memberMap.get(member.id).payments.push(paymentWithSchedule);
      
      // Group by schedule
      const scheduleKey = schedule?.id || 'unassigned';
      const scheduleName = schedule?.name || 'Unassigned Payments';
      
      const memberData = memberMap.get(member.id);
      if (!memberData.paymentGroups.has(scheduleKey)) {
        memberData.paymentGroups.set(scheduleKey, {
          scheduleName,
          schedule,
          payments: []
        });
      }
      memberData.paymentGroups.get(scheduleKey).payments.push(paymentWithSchedule);
    }
  });

  const data = Array.from(memberMap.values()).map(member => {
    const totalPaid = member.payments.reduce((sum: number, p: any) => sum + p.amountPaid, 0);
    const remaining = member.tuitionAmount - totalPaid;
    const latePaymentsCount = member.payments.filter((p: any) => p.isLate).length;

    // Convert payment groups Map to Array and sort by schedule due date descending
    const paymentGroups = Array.from(member.paymentGroups.values()).sort((a: any, b: any) => {
      // Handle unassigned payments (no schedule) - put them at the end
      if (!a.schedule) return 1;
      if (!b.schedule) return -1;
      
      // Sort by due date descending
      return String(b.schedule.dueDate).localeCompare(String(a.schedule.dueDate));
    });

    return {
      ...member,
      totalPaid,
      remaining,
      latePaymentsCount,
      paymentGroups,
      status: totalPaid >= member.tuitionAmount ? 'paid' : totalPaid > 0 ? 'partial' : 'unpaid',
    };
  });

  const notices = await getOpenLateNotices(data.map((member: { id: string }) => member.id));
  return NextResponse.json(data.map((member: { id: string }) => ({ ...member, lateNotice: notices.get(member.id) ?? null })));
}