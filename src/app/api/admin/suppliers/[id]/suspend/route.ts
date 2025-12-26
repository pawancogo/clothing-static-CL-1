import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { getTokenFromRequest, verifyToken } from '@/lib/auth/jwt';
import { isAdmin } from '@/lib/auth/permissions';
import { userHasAdminRole } from '@/lib/auth/roles';
import { z } from "zod";

export const dynamic = "force-dynamic";

const suspendSchema = z.object({
  reason: z.string().min(1, "Suspension reason is required"),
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
    const body = await request.json();
    const { reason } = suspendSchema.parse(body);

    const organization = await prisma.organization.findUnique({
      where: { id: organizationId },
    });

    if (!organization) {
      return NextResponse.json(
        { error: "Organization not found" },
        { status: 404 }
      );
    }

    if (organization.status === "SUSPENDED") {
      return NextResponse.json(
        { error: "Organization is already suspended" },
        { status: 400 }
      );
    }

    await prisma.$transaction([
      prisma.organization.update({
        where: { id: organizationId },
        data: {
          status: "SUSPENDED",
        },
      }),
      prisma.auditLog.create({
        data: {
          userId: payload.userId,
          action: "organization.suspended",
          resource: "organization",
          resourceId: organizationId,
          changes: {
            reason,
          },
        },
      }),
    ]);

    return NextResponse.json({
      success: true,
      message: "Organization suspended",
      data: {
        organizationId,
        status: "SUSPENDED",
      },
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation failed", details: error.issues },
        { status: 400 }
      );
    }

    console.error("Suspend supplier error:", error);
    return NextResponse.json(
      { error: "Failed to suspend organization" },
      { status: 500 }
    );
  }
}


