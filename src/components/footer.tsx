'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSiteData } from '@/contexts/site-data-context';

export function Footer() {
  const pathname = usePathname();
  const isContactPage = pathname === '/contact';
  
  // Get site data from context
  const { data } = useSiteData();
  
  const adminEmail = process.env.NEXT_PUBLIC_ADMIN_EMAIL || process.env.ADMIN_EMAIL;
  const currentYear = new Date().getFullYear();
  const showWebsiteEnquiry = !!adminEmail;

  return (
    <footer className="border-t bg-background mt-auto">
      <div className="container mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-8">
          {/* Quick Links */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Quick Links</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/" className="px-2 sm:px-4 py-2 text-sm sm:text-base hover:bg-muted rounded transition-colors no-underline">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/products" className="px-2 sm:px-4 py-2 text-sm sm:text-base hover:bg-muted rounded transition-colors no-underline">
                  All Products
                </Link>
              </li>
              <li>
                <Link href="/contact" className="px-2 sm:px-4 py-2 text-sm sm:text-base hover:bg-muted rounded transition-colors no-underline">
                  Contact Us
                </Link>
              </li>
              {showWebsiteEnquiry && (
                <li>
                  <Link href="/website-enquiry" className="px-2 sm:px-4 py-2 text-sm sm:text-base hover:bg-muted rounded transition-colors no-underline">
                    Website Enquiry
                  </Link>
                </li>
              )}
            </ul>
          </div>

          {/* Collections */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Collections</h3>
            <ul className="space-y-2 text-sm">
              {data?.collections.slice(0, 4).map((collection) => (
                <li key={collection.slug}>
                  <Link
                    href={`/products?category=${collection.slug}`}
                    className="px-2 sm:px-4 py-2 text-sm sm:text-base hover:bg-muted rounded transition-colors no-underline"
                  >
                    {collection.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Social Links */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Follow Us</h3>
            <ul className="space-y-2 text-sm">
              {data?.settings?.socialFacebook && (
                <li>
                  <a
                    href={data.settings.socialFacebook}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2 sm:px-4 py-2 text-sm sm:text-base hover:bg-muted rounded transition-colors no-underline"
                  >
                    Facebook
                  </a>
                </li>
              )}
              {data?.settings?.socialInstagram && (
                <li>
                  <a
                    href={data.settings.socialInstagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2 sm:px-4 py-2 text-sm sm:text-base hover:bg-muted rounded transition-colors no-underline"
                  >
                    Instagram
                  </a>
                </li>
              )}
              {data?.settings?.socialTwitter && (
                <li>
                  <a
                    href={data.settings.socialTwitter}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2 sm:px-4 py-2 text-sm sm:text-base hover:bg-muted rounded transition-colors no-underline"
                  >
                    Twitter
                  </a>
                </li>
              )}
              {data?.settings?.socialYouTube && (
                <li>
                  <a
                    href={data.settings.socialYouTube}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2 sm:px-4 py-2 text-sm sm:text-base hover:bg-muted rounded transition-colors no-underline"
                  >
                    YouTube
                  </a>
                </li>
              )}
              {(!data?.settings?.socialFacebook && !data?.settings?.socialInstagram && !data?.settings?.socialTwitter && !data?.settings?.socialYouTube) && (
                <li className="text-muted-foreground text-xs">Social links coming soon</li>
              )}
            </ul>
          </div>

          {/* Website Enquiry Promotion */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Create Your Website</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Want a similar e-commerce website for your business? Get in touch with us!
            </p>
            {showWebsiteEnquiry ? (
              <Link
                href="/website-enquiry"
                className="inline-block px-4 py-2 text-sm bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
              >
                Get Started
              </Link>
            ) : (
              <p className="text-xs text-muted-foreground">
                Contact form available
              </p>
            )}
          </div>
        </div>

        {/* Organization Details - Hide on contact page since it's shown there */}
        {!isContactPage && (data?.settings?.organizationName || data?.settings?.registrationNumber || data?.settings?.gstNumber) && (
          <div className="border-t pt-6 mt-8 mb-6">
            <h3 className="text-base sm:text-lg font-semibold mb-4">Organization Details</h3>
            <div className="bg-muted/30 rounded-lg p-4 sm:p-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 text-xs sm:text-sm">
                {data.settings.organizationName && (
                  <div>
                    <span className="font-semibold text-foreground">Company Name:</span>
                    <p className="text-muted-foreground mt-1">{data.settings.organizationName}</p>
                  </div>
                )}
                {data.settings.registrationNumber && (
                  <div>
                    <span className="font-semibold text-foreground">Registration No:</span>
                    <p className="text-muted-foreground mt-1">{data.settings.registrationNumber}</p>
                  </div>
                )}
                {data.settings.gstNumber && (
                  <div>
                    <span className="font-semibold text-foreground">GSTIN:</span>
                    <p className="text-muted-foreground mt-1">{data.settings.gstNumber}</p>
                  </div>
                )}
                {data.settings.foundedYear && (
                  <div>
                    <span className="font-semibold text-foreground">Established:</span>
                    <p className="text-muted-foreground mt-1">{data.settings.foundedYear}</p>
                  </div>
                )}
                {data.settings.companyAddress && (
                  <div className="sm:col-span-2 lg:col-span-3">
                    <span className="font-semibold text-foreground">Registered Address:</span>
                    <p className="text-muted-foreground mt-1">{data.settings.companyAddress}</p>
                  </div>
                )}
              </div>
              {data.settings.aboutUs && (
                <div className="mt-4 pt-4 border-t">
                  <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                    {data.settings.aboutUs}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Bottom Bar */}
        <div className="border-t pt-6">
          <div className="flex flex-col sm:flex-row justify-between items-center gap-4 text-sm text-muted-foreground">
            <p>
              © {currentYear}{' '}
              {(() => {
                const siteTitle = data?.settings?.siteTitle || 'Indian Clothing Store';
                const words = siteTitle.split(' ');
                const lastWord = words[words.length - 1];
                const beforeLast = words.slice(0, -1).join(' ');
                
                if (lastWord.toLowerCase() === 'store') {
                  return (
                    <>
                      {beforeLast && `${beforeLast} `}
                      <Link href="/store" className="hover:underline">
                        {lastWord}
                      </Link>
                    </>
                  );
                }
                return siteTitle;
              })()}
              . All rights reserved.
            </p>
            <Link
              href="/auth/login?accountType=admin&redirectTo=/admin"
              className="px-2 sm:px-4 py-2 text-sm sm:text-base hover:bg-muted rounded transition-colors no-underline"
            >
              Admin Login
            </Link>
            {data?.settings?.contactEmail && (
              <a
                href={`mailto:${data.settings.contactEmail}`}
                className="px-2 sm:px-4 py-2 text-sm sm:text-base hover:bg-muted rounded transition-colors no-underline"
              >
                {data.settings.contactEmail}
              </a>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}

