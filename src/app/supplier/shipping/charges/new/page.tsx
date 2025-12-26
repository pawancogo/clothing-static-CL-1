import { prisma } from "@/lib/db/prisma";
import { requireSupplierSession } from "@/lib/auth/supplier-session";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DeliveryChargeForm } from "@/components/supplier/DeliveryChargeForm";

export const revalidate = 0;
export const dynamic = 'force-dynamic';

export default async function NewDeliveryChargePage() {
  const payload = await requireSupplierSession("/supplier/shipping");

  return (
    <div className="space-y-8">
      <section>
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-500">
          Shipping Management
        </p>
        <h1 className="mt-2 text-3xl font-semibold text-gray-900">Add Delivery Charge</h1>
        <p className="mt-1 text-sm text-gray-600">
          Create a pricing rule based on order value ranges for your delivery charges.
        </p>
      </section>

      <DeliveryChargeForm organizationId={payload.organizationId!} />
    </div>
  );
}

