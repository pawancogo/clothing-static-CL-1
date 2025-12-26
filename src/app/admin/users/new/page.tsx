import Link from "next/link";
import { CreateUserForm } from "@/components/admin/CreateUserForm";

export const revalidate = 0;

export default function CreateUserPage() {
  return (
    <div className="space-y-8">
      <header>
        <Link
          href="/admin/users"
          className="text-sm font-semibold text-indigo-600 hover:text-indigo-500"
        >
          ← Back to users
        </Link>
        <h1 className="mt-4 text-3xl font-semibold text-gray-900">
          Add New User
        </h1>
        <p className="mt-1 text-sm text-gray-600">
          Create a new customer account.
        </p>
      </header>

      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <CreateUserForm />
      </section>
    </div>
  );
}

