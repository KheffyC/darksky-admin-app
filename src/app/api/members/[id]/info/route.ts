import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { members } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { auth } from '@/lib/auth';
import { ageFromBirthday } from '@/lib/dates';

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();
    
    const {
      firstName,
      lastName,
      legalName,
      section,
      birthday,
      instrument,
      email,
      phone,
      address,
      mailingAddress,
      school,
      parentEmail,
      parentPhone,
    } = body;

    // Validate required fields
    if (!firstName || !lastName) {
      return NextResponse.json(
        { error: 'First name and last name are required' },
        { status: 400 }
      );
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !emailRegex.test(email.trim())) {
      return NextResponse.json(
        { error: 'A valid email is required' },
        { status: 400 }
      );
    }

    // Calculate age if birthday is provided
    let age = null;
    if (birthday) {
      age = ageFromBirthday(birthday);
    }

    // Update member information
    const updateData: any = {
      firstName,
      lastName,
      section: section || null,
      instrument: instrument || null,
      email: email.trim(),
      phone: phone?.trim() || null,
      address: address?.trim() || null,
      mailingAddress: mailingAddress?.trim() || null,
      school: school?.trim() || null,
      parentEmail: parentEmail?.trim() || null,
      parentPhone: parentPhone?.trim() || null,
      updatedAt: new Date().toISOString(),
    };

    // Only include legalName if it's provided and not empty
    if (legalName && legalName.trim() !== '') {
      updateData.legalName = legalName;
    } else {
      updateData.legalName = null;
    }

    // Only include birthday and age if birthday is provided
    if (birthday) {
      updateData.birthday = birthday;
      updateData.age = age;
    } else {
      updateData.birthday = null;
      updateData.age = null;
    }

    // Completed seasons (and so tuition) are changed through /api/members/[id]/seasons
    await db
      .update(members)
      .set(updateData)
      .where(eq(members.id, id));

    return NextResponse.json({ success: true });
  } catch (error: any) {
    // Unique violation on Member_email_key
    if (error?.code === '23505' || error?.cause?.code === '23505') {
      return NextResponse.json(
        { error: 'Another member already uses that email' },
        { status: 409 }
      );
    }
    console.error('Error updating member info:', error);
    return NextResponse.json(
      { error: 'Failed to update member information' },
      { status: 500 }
    );
  }
}
