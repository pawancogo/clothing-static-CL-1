import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { getTokenFromRequest, verifyToken } from '@/lib/auth/jwt';
import { isAdmin } from '@/lib/auth/permissions';
import { userHasAdminRole } from '@/lib/auth/roles';
import { z } from "zod";

export const dynamic = "force-dynamic";

const reactivateSchema = z.object({
  note: z.string().optional(),
});

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Verify admin authentication
    const token = getTokenFromRequest(request);
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const payload = verifyToken(token);
    if (!payload) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const requesterIsAdmin =
      userHasAdminRole(payload.roles) || (await isAdmin(payload.userId));

    if (!requesterIsAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Await params (Next.js 15+ requirement)
    const { id: organizationId } = await params;
    const body = await request.json().catch(() => ({}));
    const { note } = reactivateSchema.parse(body);

    const organization = await prisma.organization.findUnique({
      where: { id: organizationId },
    });

    if (!organization) {
      return NextResponse.json(
        { error: "Organization not found" },
        { status: 404 }
      );
    }

    if (organization.status !== "SUSPENDED") {
      return NextResponse.json(
        { error: "Organization is not suspended" },
        { status: 400 }
      );
    }

    await prisma.$transaction([
      prisma.organization.update({
        where: { id: organizationId },
        data: {
          status: "ACTIVE",
        },
      }),
      prisma.auditLog.create({
        data: {
          userId: payload.userId,
          action: "organization.reactivated",
          resource: "organization",
          resourceId: organizationId,
          changes: note ? JSON.parse(JSON.stringify({ note })) : undefined,
        },
      }),
    ]);

    return NextResponse.json({
      success: true,
      message: "Organization reactivated",
      data: {
        organizationId,
        status: "ACTIVE",
      },
    });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation failed", details: error.issues },
        { status: 400 }
      );
    }

    console.error("Reactivate supplier error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to reactivate organization" },
      { status: 500 }
    );
  }
}


