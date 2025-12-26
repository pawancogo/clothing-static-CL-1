import { redirect } from 'next/navigation';

interface PageProps {
  params: Promise<{
    slug: string;
    productId: string;
  }>;
}

export default async function CollectionProductPage({ params }: PageProps) {
  const { productId, slug } = await params;
  // Redirect to products page - try slug first, then productId
  redirect(`/products/${slug || productId}`);
}
