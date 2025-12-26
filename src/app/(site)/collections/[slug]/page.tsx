import { redirect } from 'next/navigation';

interface PageProps {
  params: Promise<{
    slug: string;
  }>;
}

export default async function CollectionPage({ params }: PageProps) {
  const { slug } = await params;
  // Redirect to products page with category filter
  redirect(`/products?category=${slug}`);
}
