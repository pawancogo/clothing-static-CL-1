import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/db/prisma";
import { EditUserForm } from "@/components/admin/EditUserForm";

export const revalidate = 0;

async function getUser(id: string) {
  const user = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      email: true,
      name: true,
      phone: true,
      emailVerified: true,
      deletedAt: true,
    },
  });

  return user;
}

export default async function EditUserPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getUser(id);

  if (!user) {
    notFound();
  }

  return (
    <div className="space-y-8">
      <header>
        <Link
          href={`/admin/users/${id}`}
          className="text-sm font-semibold text-indigo-600 hover:text-indigo-500"
        >
          ← Back to user details
        </Link>
        <h1 className="mt-4 text-3xl font-semibold text-gray-900">
          Edit User
        </h1>
        <p className="mt-1 text-sm text-gray-600">
          Update user information and account status.
        </p>
      </header>

      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <EditUserForm user={user} />
      </section>
    </div>
  );
}

