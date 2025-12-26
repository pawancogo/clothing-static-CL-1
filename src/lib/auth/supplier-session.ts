import { redirect } from "next/navigation";
import { getAuthTokenFromServer } from "./server";
import { verifyToken } from "./jwt";
import { userHasSupplierRole } from "./roles";
import { prisma } from "@/lib/db/prisma";

export async function requireSupplierSession(redirectPath = "/supplier") {
  const token = await getAuthTokenFromServer();

  if (!token) {
    redirect(`/auth/login?accountType=supplier&redirectTo=${encodeURIComponent(redirectPath)}`);
  }

  const payload = verifyToken(token);

  if (!payload || !userHasSupplierRole(payload.roles) || !payload.organizationId) {
    redirect("/");
  }

  // Check email verification and organization approval from database
  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    select: { emailVerified: true, email: true },
  });

  if (!user) {
    redirect(`/auth/login?accountType=supplier&redirectTo=${encodeURIComponent(redirectPath)}`);
  }

  if (!user.emailVerified) {
    redirect(`/auth/verify?email=${encodeURIComponent(user.email)}&type=supplier`);
  }

  // Check if organization is approved (for product-related operations)
  const organization = await prisma.organization.findUnique({
    where: { id: payload.organizationId },
    select: {
      status: true,
      onboardingStatus: true,
    },
  });

  if (!organization) {
    redirect(`/auth/login?accountType=supplier&redirectTo=${encodeURIComponent(redirectPath)}`);
  }

  // Store organization approval status in payload for use in API routes
  return {
    ...payload,
    organizationApproved: organization.onboardingStatus === 'APPROVED' && organization.status === 'ACTIVE',
  };
}

