'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ShoppingBag, Truck, Shield, RotateCcw, Award, Star, TrendingUp, Sparkles, ArrowRight } from 'lucide-react';
import { ProductCarousel } from './ProductCarousel';
import { CategoryCard } from './CategoryCard';
import { HeroCarousel } from './HeroCarousel';
import { Button } from '@/components/ui/button';

interface HomePageData {
  heroSlides?: any[];
  featuredProducts: any[];
  topCategories: any[];
  trendingProducts: any[];
  newArrivals: any[];
  specialOffers: any[];
}

interface HomePageClientProps {
  data: HomePageData;
}

export function HomePageClient({ data }: HomePageClientProps) {
  const {
    heroSlides = [],
    featuredProducts = [],
    topCategories = [],
    trendingProducts = [],
    newArrivals = [],
    specialOffers = [],
  } = data;


  return (
    <div className="min-h-screen bg-white dark:bg-gray-900">
      {/* Hero Carousel Section */}
      {heroSlides.length > 0 ? (
        <HeroCarousel slides={heroSlides} autoPlay={true} autoPlayInterval={5000} />
      ) : (
        <section className="relative w-full h-[400px] sm:h-[500px] md:h-[600px] lg:h-[700px] overflow-hidden bg-white dark:bg-gray-900">
          <div className="relative container mx-auto px-4 sm:px-6 h-full flex items-center justify-center">
            <div className="max-w-2xl text-gray-900 dark:text-white space-y-6 text-center">
              <div className="space-y-4">
                <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold leading-tight">
                  Discover Authentic
                  <br />
                  <span className="text-gray-700 dark:text-gray-300">Indian Clothing</span>
                </h1>
                <p className="text-lg sm:text-xl md:text-2xl text-gray-600 dark:text-gray-400 max-w-xl mx-auto">
                  Traditional elegance meets modern style. Premium quality clothing for every occasion.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link href="/products">
                  <Button size="lg" className="bg-gray-900 dark:bg-gray-800 text-white hover:bg-gray-800 dark:hover:bg-gray-700 font-semibold text-lg px-8 py-6">
                    <ShoppingBag className="w-5 h-5 mr-2" />
                    Shop Now
                  </Button>
                </Link>
                <Link href="/products">
                  <Button size="lg" variant="outline" className="border-2 border-gray-900 dark:border-gray-300 text-gray-900 dark:text-gray-100 bg-transparent hover:bg-gray-900 dark:hover:bg-gray-800 hover:text-white dark:hover:text-white font-semibold text-lg px-8 py-6 transition-colors">
                    View All Products
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Top Categories Section */}
      {topCategories.length > 0 && (
        <section className="py-12 sm:py-16 bg-gray-50 dark:bg-gray-800/50">
          <div className="container mx-auto px-4 sm:px-6">
            <div className="text-center mb-8 sm:mb-12">
              <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white mb-3">Shop by Category</h2>
              <p className="text-gray-600 dark:text-gray-400 text-lg">Browse our curated categories</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
              {topCategories.map((category) => (
                <CategoryCard
                  key={category.id}
                  id={category.id}
                  name={category.name}
                  slug={category.slug}
                  description={category.description}
                  subCategories={category.subCategories}
                  productCount={category.productCount}
                />
              ))}
            </div>
            <div className="text-center mt-8">
              <Link href="/products">
                <Button variant="outline" size="lg" className="border-2 border-gray-900 dark:border-gray-300 text-gray-900 dark:text-gray-100 hover:bg-gray-50 dark:hover:bg-gray-700">
                  View All Products
                </Button>
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* Featured Products */}
      {featuredProducts.length > 0 && (
        <ProductCarousel
          title="Featured Products"
          subtitle="Handpicked favorites from our store"
          products={featuredProducts}
          viewAllHref="/products?type=featured"
          className="bg-white dark:bg-gray-900"
        />
      )}

      {/* Special Offers */}
      {specialOffers.length > 0 && (
        <ProductCarousel
          title="Special Offers"
          subtitle="Limited time deals you don't want to miss"
          products={specialOffers}
          viewAllHref="/products?type=offers"
          className="bg-gray-50 dark:bg-gray-800/50"
        />
      )}

      {/* Why Shop With Us */}
      <section className="py-12 sm:py-16 bg-white dark:bg-purple-950">
        <div className="container mx-auto px-4 sm:px-6">
          <div className="text-center mb-12">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white mb-3">Why Shop With Us</h2>
            <p className="text-gray-600 dark:text-purple-300 text-lg">Your satisfaction is our priority</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8 max-w-6xl mx-auto">
            <div className="text-center p-6 rounded-lg">
              <div className="w-16 h-16 mx-auto mb-4 bg-gray-100 dark:bg-black rounded-full flex items-center justify-center border-2 border-gray-300 dark:border-gray-600">
                <Truck className="w-8 h-8 text-gray-700 dark:text-gray-300" />
              </div>
              <h3 className="text-lg font-semibold mb-2 text-gray-900 dark:text-purple-200">Free Shipping</h3>
              <p className="text-sm text-gray-600 dark:text-purple-300">Free shipping on orders above ₹999</p>
            </div>
            <div className="text-center p-6 rounded-lg">
              <div className="w-16 h-16 mx-auto mb-4 bg-gray-100 dark:bg-black rounded-full flex items-center justify-center border-2 border-gray-300 dark:border-gray-600">
                <Shield className="w-8 h-8 text-gray-700 dark:text-gray-300" />
              </div>
              <h3 className="text-lg font-semibold mb-2 text-gray-900 dark:text-purple-200">Secure Payment</h3>
              <p className="text-sm text-gray-600 dark:text-purple-300">100% secure payment gateway</p>
            </div>
            <div className="text-center p-6 rounded-lg">
              <div className="w-16 h-16 mx-auto mb-4 bg-gray-100 dark:bg-black rounded-full flex items-center justify-center border-2 border-gray-300 dark:border-gray-600">
                <RotateCcw className="w-8 h-8 text-gray-700 dark:text-gray-300" />
              </div>
              <h3 className="text-lg font-semibold mb-2 text-gray-900 dark:text-purple-200">Easy Returns</h3>
              <p className="text-sm text-gray-600 dark:text-purple-300">7-day easy return policy</p>
            </div>
            <div className="text-center p-6 rounded-lg">
              <div className="w-16 h-16 mx-auto mb-4 bg-gray-100 dark:bg-black rounded-full flex items-center justify-center border-2 border-gray-300 dark:border-gray-600">
                <Award className="w-8 h-8 text-gray-700 dark:text-gray-300" />
              </div>
              <h3 className="text-lg font-semibold mb-2 text-gray-900 dark:text-purple-200">Quality Guarantee</h3>
              <p className="text-sm text-gray-600 dark:text-purple-300">Premium quality products</p>
            </div>
          </div>
        </div>
      </section>

      {/* Trending Products */}
      {trendingProducts.length > 0 && (
        <ProductCarousel
          title="Trending Now"
          subtitle="What everyone is buying"
          products={trendingProducts}
          viewAllHref="/products?type=trending"
          className="bg-gray-50 dark:bg-gray-800/50"
        />
      )}

      {/* New Arrivals */}
      {newArrivals.length > 0 && (
        <ProductCarousel
          title="New Arrivals"
          subtitle="Latest additions to our store"
          products={newArrivals}
          viewAllHref="/products?type=new"
          className="bg-white dark:bg-gray-900"
        />
      )}

      {/* Enhanced CTA Section */}
      <section className="relative bg-gradient-to-br from-amber-50 via-orange-50 to-rose-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 py-16 sm:py-20 md:py-24 lg:py-28 overflow-hidden">
        {/* Framing bars - subtle gradient matching background in light mode, gray in dark mode */}
        <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-amber-100 via-orange-100 to-rose-100 dark:bg-gray-700"></div>
        <div className="absolute bottom-0 left-0 right-0 h-[1px] bg-gradient-to-r from-amber-100 via-orange-100 to-rose-100 dark:bg-gray-700"></div>
        
        {/* Decorative background elements */}
        <div className="absolute inset-0 overflow-hidden">
          {/* Light mode blobs */}
          <div className="absolute -top-40 -right-40 w-80 h-80 bg-amber-200 rounded-full mix-blend-multiply filter blur-xl opacity-30 animate-blob dark:hidden"></div>
          <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-rose-200 rounded-full mix-blend-multiply filter blur-xl opacity-30 animate-blob animation-delay-2000 dark:hidden"></div>
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-orange-200 rounded-full mix-blend-multiply filter blur-xl opacity-30 animate-blob animation-delay-4000 dark:hidden"></div>
          
          {/* Dark mode blobs */}
          <div className="hidden dark:block absolute -top-40 -right-40 w-80 h-80 bg-amber-500/20 rounded-full mix-blend-screen filter blur-xl opacity-40 animate-blob"></div>
          <div className="hidden dark:block absolute -bottom-40 -left-40 w-80 h-80 bg-rose-500/20 rounded-full mix-blend-screen filter blur-xl opacity-40 animate-blob animation-delay-2000"></div>
          <div className="hidden dark:block absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-orange-500/20 rounded-full mix-blend-screen filter blur-xl opacity-40 animate-blob animation-delay-4000"></div>
        </div>

        <div className="container mx-auto px-4 sm:px-6 relative z-10">
          <div className="text-center max-w-4xl mx-auto">
            {/* Icon */}
            <div className="flex justify-center mb-6">
              <div className="p-4 bg-white/80 dark:bg-white/10 backdrop-blur-sm rounded-full shadow-lg dark:shadow-gray-800/50 border border-amber-200 dark:border-0">
                <Sparkles className="w-8 h-8 text-amber-600 dark:text-amber-400" />
              </div>
            </div>

            {/* Main Heading */}
            <h2 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold mb-6 text-purple-400/80 dark:text-purple-300/90 leading-tight">
              Ready to Start Shopping?
            </h2>

            {/* Subheading */}
            <p className="text-xl sm:text-2xl md:text-3xl text-gray-700 dark:text-gray-300 mb-10 max-w-3xl mx-auto leading-relaxed">
              Discover our complete collection of authentic Indian clothing
            </p>

            {/* CTA Buttons */}
            <div className="flex justify-center items-center">
              <Link href="/products">
                <Button 
                  size="lg" 
                  className="bg-gray-900 dark:bg-gray-800 text-white hover:bg-gray-800 dark:hover:bg-gray-700 font-semibold text-base sm:text-lg px-8 sm:px-10 py-6 sm:py-7 shadow-lg hover:shadow-xl dark:shadow-gray-900/50 transition-all duration-300 group border border-gray-700 dark:border-gray-600"
                >
                  Shop Now
                  <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

    </div>
  );
}

