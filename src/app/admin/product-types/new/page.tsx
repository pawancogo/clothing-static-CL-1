import { ProductTypeForm } from "@/components/admin/ProductTypeForm";

export const revalidate = 0;
export const dynamic = 'force-dynamic';

export default function NewProductTypePage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Create Product Type</h1>
        <p className="mt-1 text-sm text-gray-500">
          Create a new product type (e.g., Clothing, Electronics, Furniture)
        </p>
      </div>
      <ProductTypeForm />
    </div>
  );
}

