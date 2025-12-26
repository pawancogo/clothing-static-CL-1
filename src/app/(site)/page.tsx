import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { verifyToken } from '@/lib/auth/jwt';
import { userHasAdminRole, userHasSupplierRole } from '@/lib/auth/roles';
import { getAuthTokenFromServer } from '@/lib/auth/server';
import { HomePageClient } from '@/components/home/HomePageClient';

export const metadata: Metadata = {
  title: 'Indian Clothing Store - Traditional & Modern Clothing',
  description: 'Discover authentic Indian clothing - Kurta, Kurti, Saree, Shirts, Pants, and more. Premium quality, fast delivery, and easy returns.',
};

export default async function HomePage() {
  const token = await getAuthTokenFromServer();

  if (token) {
    const payload = verifyToken(token);
    if (payload?.roles) {
      if (userHasAdminRole(payload.roles)) {
        redirect('/admin');
      }
      if (userHasSupplierRole(payload.roles)) {
        redirect('/supplier');
      }
    }
  }

  // Fetch home page data from API
  let homeData;
  try {
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:4100';
    const response = await fetch(`${baseUrl}/api/home`, {
      next: { revalidate: 60 }, // Revalidate every 60 seconds
    });
    
    if (!response.ok) {
      throw new Error(`Failed to fetch home data: ${response.statusText}`);
    }
    
    const result = await response.json();
    homeData = result.data;
  } catch (error) {
    console.error('Error loading home page data:', error);
    // Return empty data structure on error
    homeData = {
      heroSlides: [],
      featuredProducts: [],
      topCategories: [],
      trendingProducts: [],
      newArrivals: [],
      specialOffers: [],
    };
  }

  return <HomePageClient data={homeData} />;
}
