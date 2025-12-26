import { prisma } from "@/lib/db/prisma";
import { requireSupplierSession } from "@/lib/auth/supplier-session";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DeliveryChargeForm } from "@/components/supplier/DeliveryChargeForm";

export const revalidate = 0;
export const dynamic = 'force-dynamic';

export default async function EditDeliveryChargePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const payload = await requireSupplierSession("/supplier/shipping");
  const { id } = await params;

  const deliveryCharge = await prisma.deliveryCharge.findFirst({
    where: {
      id,
      organizationId: payload.organizationId,
    },
    select: {
      id: true,
      minOrderValue: true,
      maxOrderValue: true,
      charge: true,
      isActive: true,
    },
  });

  if (!deliveryCharge) {
    return (
      <div className="space-y-8">
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
          <p className="text-sm font-medium text-red-800">Delivery charge not found</p>
        </div>
        <Link href="/supplier/shipping">
          <Button variant="outline">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Shipping
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <section>
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-500">
          Shipping Management
        </p>
        <h1 className="mt-2 text-3xl font-semibold text-gray-900">Edit Delivery Charge</h1>
        <p className="mt-1 text-sm text-gray-600">
          Update the pricing rule for this order value range.
        </p>
      </section>

      <DeliveryChargeForm
        organizationId={payload.organizationId!}
        mode="edit"
        charge={{
          id: deliveryCharge.id,
          minOrderValue: Number(deliveryCharge.minOrderValue),
          maxOrderValue: deliveryCharge.maxOrderValue ? Number(deliveryCharge.maxOrderValue) : null,
          charge: Number(deliveryCharge.charge),
          isActive: deliveryCharge.isActive,
        }}
      />
    </div>
  );
}

