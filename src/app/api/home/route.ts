/**
 * GET /api/home
 *
 * Home page data API - Provides all data needed for the home page
 * (Featured/Trending/New/Special offers + hero slides & categories)
 */

import { NextRequest, NextResponse } from 'next/server';
import {
  getFeaturedProducts,
  getHeroSlides,
  getNewArrivals,
  getSpecialOffers,
  getTopCategories,
  getTrendingProducts,
} from '@/services/home-sections-service';

export const dynamic = 'force-dynamic';
export const revalidate = 60; // Revalidate every 60 seconds

interface HomePageData {
  heroSlides: any[];
  featuredProducts: any[];
  topCategories: any[];
  trendingProducts: any[];
  newArrivals: any[];
  specialOffers: any[];
}

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const featuredLimit = parseInt(searchParams.get('featuredLimit') || '8', 10);
    const categoriesLimit = parseInt(searchParams.get('categoriesLimit') || '6', 10);
    const trendingLimit = parseInt(searchParams.get('trendingLimit') || '8', 10);
    const newArrivalsLimit = parseInt(searchParams.get('newArrivalsLimit') || '8', 10);
    const offersLimit = parseInt(searchParams.get('offersLimit') || '8', 10);

    // Fetch all data in parallel for better performance
    const [heroSlides, featuredProducts, topCategories, trendingProducts, newArrivals, specialOffers] = await Promise.all([
      getHeroSlides(),
      getFeaturedProducts(featuredLimit),
      getTopCategories(categoriesLimit),
      getTrendingProducts(trendingLimit),
      getNewArrivals(newArrivalsLimit),
      getSpecialOffers(offersLimit),
    ]);

    const data: HomePageData = {
      heroSlides,
      featuredProducts,
      topCategories,
      trendingProducts,
      newArrivals,
      specialOffers,
    };

    return NextResponse.json(
      { data },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120',
        },
      }
    );
  } catch (error: any) {
    console.error('Home page API error:', error);
    console.error('Error details:', {
      message: error?.message,
      stack: error?.stack,
    });
    return NextResponse.json(
      { error: 'Failed to load home page data', details: error?.message },
      { status: 500 }
    );
  }
}

