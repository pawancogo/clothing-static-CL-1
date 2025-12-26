import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

/**
 * Proxy to redirect /collections routes to /products
 * 
 * All collection routes are now consolidated into the products page
 */
export default function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  
  // Redirect all /collections routes to /products
  if (pathname.startsWith('/collections')) {
    // Skip Next.js internal paths
    if (
      pathname.startsWith('/collections/_next') ||
      pathname.startsWith('/collections/api') ||
      pathname.includes('/favicon.ico')
    ) {
      return NextResponse.next();
    }
    
    // Extract collection slug from pathname if present
    // /collections/[slug] -> /products?category=[slug]
    // /collections/[slug]/[productId] -> /products/[productId] or /products/[slug]
    if (pathname === '/collections') {
      // Just /collections -> /products
      return NextResponse.redirect(new URL('/products', request.url));
    } else if (pathname.match(/^\/collections\/([^\/]+)$/)) {
      // /collections/[slug] -> /products?category=[slug]
      const slug = pathname.split('/')[2];
      const url = new URL('/products', request.url);
      url.searchParams.set('category', slug);
      // Preserve existing query params
      searchParams.forEach((value, key) => {
        url.searchParams.set(key, value);
      });
      return NextResponse.redirect(url);
    } else if (pathname.match(/^\/collections\/([^\/]+)\/([^\/]+)$/)) {
      // /collections/[slug]/[productId] -> /products/[productId] or /products/[slug]
      const parts = pathname.split('/');
      const productId = parts[3]; // Could be slug or ID
      return NextResponse.redirect(new URL(`/products/${productId}`, request.url));
    }
    
    // Fallback: redirect to /products
    return NextResponse.redirect(new URL('/products', request.url));
  }
  
  return NextResponse.next();
}

export const config = {
  matcher: [
    // Match all collection routes
    '/collections/:path*',
  ],
};

