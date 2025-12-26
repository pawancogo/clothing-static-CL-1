import { prisma } from "@/lib/db/prisma";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { PayoutEditForm } from "@/components/admin/PayoutEditForm";

export const revalidate = 0;
export const dynamic = 'force-dynamic';

async function getPayout(id: string) {
  const payout = await prisma.supplierPayout.findUnique({
    where: { id },
    include: {
      organization: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });

  return payout;
}

export default async function AdminSupplierPayoutEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const payout = await getPayout(id);

  if (!payout) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href={`/admin/supplier-payouts/${id}`}>
            <Button variant="outline" size="sm">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back
            </Button>
          </Link>
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-500">
              Edit Payout
            </p>
            <h1 className="mt-2 text-3xl font-semibold text-gray-900">
              Edit Payout #{payout.id.slice(0, 8).toUpperCase()}
            </h1>
            <p className="mt-1 text-sm text-gray-600">
              {payout.organization.name}
            </p>
          </div>
        </div>
      </div>

      <PayoutEditForm
        payout={{
          id: payout.id,
          status: payout.status,
          amount: Number(payout.amount),
          commission: Number(payout.commission),
          notes: payout.notes,
          transactionId: payout.transactionId,
        }}
      />
    </div>
  );
}

