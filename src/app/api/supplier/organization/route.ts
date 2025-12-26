import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireSupplierSession } from '@/lib/auth/supplier-session';
import { prisma } from '@/lib/db/prisma';

export const dynamic = 'force-dynamic';

const updateOrganizationSchema = z.object({
  name: z.string().min(2, 'Organization name must be at least 2 characters').optional(),
  description: z.string().optional(),
  website: z.string().url('Invalid website URL').optional().or(z.literal('')),
  email: z.string().email('Invalid email address').optional(),
  phone: z.string().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  country: z.string().optional(),
  pincode: z.string().optional(),
  taxId: z.string().optional(),
  gstNumber: z.string().optional(),
});

export async function GET(request: NextRequest) {
  try {
    const payload = await requireSupplierSession('/supplier/settings');

    const organization = await prisma.organization.findUnique({
      where: { id: payload.organizationId },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        logo: true,
        website: true,
        email: true,
        phone: true,
        address: true,
        city: true,
        state: true,
        country: true,
        pincode: true,
        taxId: true,
        gstNumber: true,
        status: true,
        onboardingStatus: true,
      },
    });

    if (!organization) {
      return NextResponse.json(
        { error: 'Organization not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ organization });
  } catch (error: any) {
    console.error('Get organization error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch organization' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const payload = await requireSupplierSession('/supplier/settings');
    const body = await request.json();
    const validatedData = updateOrganizationSchema.parse(body);

    // Check if organization exists and belongs to supplier
    const existingOrg = await prisma.organization.findUnique({
      where: { id: payload.organizationId },
    });

    if (!existingOrg) {
      return NextResponse.json(
        { error: 'Organization not found' },
        { status: 404 }
      );
    }

    // Update organization
    const updated = await prisma.organization.update({
      where: { id: payload.organizationId },
      data: {
        ...validatedData,
        website: validatedData.website === '' ? null : validatedData.website,
      },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        logo: true,
        website: true,
        email: true,
        phone: true,
        address: true,
        city: true,
        state: true,
        country: true,
        pincode: true,
        taxId: true,
        gstNumber: true,
        status: true,
        onboardingStatus: true,
      },
    });

    return NextResponse.json({
      success: true,
      organization: updated,
    });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Validation failed', details: error.issues },
        { status: 400 }
      );
    }

    console.error('Update organization error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to update organization' },
      { status: 500 }
    );
  }
}

