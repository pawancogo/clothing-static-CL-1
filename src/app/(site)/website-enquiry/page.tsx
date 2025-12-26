'use client';

import { useState, FormEvent, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { contactService } from '@/services/contact-service';
import { emailService } from '@/services/email-service';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { CustomSelect } from '@/components/custom-select';
import Link from 'next/link';

export default function WebsiteEnquiryPage() {
  const router = useRouter();
  const [adminEmail, setAdminEmail] = useState<string | null>(null);
  const [isEmailJSConfigured, setIsEmailJSConfigured] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    message: '',
    budget: '',
  });
  const [status, setStatus] = useState<'idle' | 'sending' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');

  // Check EmailJS configuration and admin email on client side
  useEffect(() => {
    const emailConfig = emailService.getEmailConfig();
    const email = process.env.NEXT_PUBLIC_ADMIN_EMAIL || null;
    
    // Use setTimeout to avoid synchronous setState in effect
    setTimeout(() => {
      setIsEmailJSConfigured(!!emailConfig);
      setAdminEmail(email);
      setIsLoading(false);
      
      // If no EmailJS and no admin email, redirect to home
      if (!emailConfig && !email) {
        router.replace('/');
      }
    }, 0);
  }, [router]);

  // Don't render if redirecting or no contact method available
  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  // If no EmailJS and no admin email, don't show anything (redirecting)
  if (!isEmailJSConfigured && !adminEmail) {
    return null;
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setStatus('sending');
    setErrorMessage('');

    const result = await contactService.sendWebsiteEnquiryForm(formData, adminEmail || undefined);

    if (result.success) {
      setStatus('success');
      setFormData({ name: '', email: '', phone: '', message: '', budget: '' });
    } else {
      setStatus('error');
      setErrorMessage(result.error || 'Failed to send message. Please try again later.');
    }
  };

  return (
    <div className="container mx-auto px-4 sm:px-6 py-6 sm:py-8 max-w-3xl">
      {/* Breadcrumbs */}
      <Breadcrumbs
        items={[
          { label: 'Home', href: '/' },
          { label: 'Website Enquiry' },
        ]}
      />

      {/* Header */}
      <div className="text-center mb-8 sm:mb-12">
        <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-3 sm:mb-4">
          Create Your E-Commerce Website
        </h1>
        <p className="text-sm sm:text-base md:text-lg text-muted-foreground">
          Want a similar beautiful e-commerce website for your business? Let&apos;s bring your vision to life!
        </p>
      </div>

      {/* Form - Only show if EmailJS is configured */}
      {isEmailJSConfigured ? (
        <div className="bg-muted/50 rounded-lg p-6 sm:p-8">
          {status === 'success' ? (
            <div className="text-center py-8">
              <div className="text-4xl mb-4">✅</div>
              <h2 className="text-xl sm:text-2xl font-bold mb-3">Thank You!</h2>
              <p className="text-muted-foreground mb-6">
                We&apos;ve received your enquiry. We&apos;ll get back to you within 24 hours.
              </p>
              <Link
                href="/"
                className="inline-block px-6 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
              >
                Back to Home
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
            <div>
              <label htmlFor="name" className="block text-sm font-semibold mb-1 sm:mb-2">
                Name <span className="text-red-500">*</span>
              </label>
              <input
                id="name"
                name="name"
                type="text"
                required
                value={formData.name}
                onChange={handleChange}
                className="w-full px-3 sm:px-4 py-2 text-sm sm:text-base border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary bg-background"
                placeholder="Your name"
              />
            </div>

            <div>
              <label htmlFor="email" className="block text-sm font-semibold mb-1 sm:mb-2">
                Email <span className="text-red-500">*</span>
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                value={formData.email}
                onChange={handleChange}
                className="w-full px-3 sm:px-4 py-2 text-sm sm:text-base border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary bg-background"
                placeholder="your.email@example.com"
              />
            </div>

            <div>
              <label htmlFor="phone" className="block text-sm font-semibold mb-1 sm:mb-2">
                Phone
              </label>
              <input
                id="phone"
                name="phone"
                type="tel"
                value={formData.phone}
                onChange={handleChange}
                className="w-full px-3 sm:px-4 py-2 text-sm sm:text-base border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary bg-background"
                placeholder="+91 98765 43210"
              />
            </div>

            <div>
              <label htmlFor="budget" className="block text-sm font-semibold mb-1 sm:mb-2">
                Budget Range
              </label>
              <CustomSelect
                options={[
                  { value: '', label: 'Select budget range' },
                  { value: 'Under ₹50,000', label: 'Under ₹50,000' },
                  { value: '₹50,000 - ₹1,00,000', label: '₹50,000 - ₹1,00,000' },
                  { value: '₹1,00,000 - ₹2,50,000', label: '₹1,00,000 - ₹2,50,000' },
                  { value: '₹2,50,000 - ₹5,00,000', label: '₹2,50,000 - ₹5,00,000' },
                  { value: 'Above ₹5,00,000', label: 'Above ₹5,00,000' },
                ]}
                value={formData.budget}
                onChange={(value) => setFormData(prev => ({ ...prev, budget: value }))}
                placeholder="Select budget range"
              />
            </div>

            <div>
              <label htmlFor="message" className="block text-sm font-semibold mb-1 sm:mb-2">
                Message <span className="text-red-500">*</span>
              </label>
              <textarea
                id="message"
                name="message"
                required
                rows={6}
                value={formData.message}
                onChange={handleChange}
                className="w-full px-3 sm:px-4 py-2 text-sm sm:text-base border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary resize-y bg-background"
                placeholder="Tell us about your project requirements, timeline, and any specific features you need..."
              />
            </div>

            {status === 'error' && (
              <div className="p-3 sm:p-4 text-sm sm:text-base bg-red-100 text-red-800 rounded-lg">
                {errorMessage || 'Failed to send message. Please try again later.'}
              </div>
            )}

            <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg text-sm text-blue-800 dark:text-blue-200">
              <p className="font-semibold mb-1">💡 What to include:</p>
              <ul className="list-disc list-inside space-y-1 text-xs sm:text-sm">
                <li>Type of business/products you want to sell</li>
                <li>Specific features or requirements</li>
                <li>Preferred timeline</li>
                <li>Any questions or concerns</li>
              </ul>
            </div>

            <button
              type="submit"
              disabled={status === 'sending'}
              className="w-full px-4 sm:px-6 py-2 sm:py-3 text-sm sm:text-base bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {status === 'sending' ? 'Sending...' : 'Send Enquiry'}
            </button>

              <p className="text-xs sm:text-sm text-center text-muted-foreground">
                We typically respond within 24 hours
              </p>
            </form>
          )}
        </div>
      ) : (
        /* Show mailto link if EmailJS not configured but admin email exists */
        adminEmail && (
          <div className="bg-muted/50 rounded-lg p-6 sm:p-8 text-center">
            <h2 className="text-xl sm:text-2xl font-bold mb-4">Contact Us</h2>
            <p className="text-muted-foreground mb-6">
              Please reach out to us via email for website enquiry.
            </p>
            <a
              href={`mailto:${adminEmail}?subject=${encodeURIComponent('Website Enquiry - Indian Clothing Store')}`}
              className="inline-block px-6 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors text-sm sm:text-base hover:underline decoration-2 underline-offset-2"
            >
              Email: {adminEmail}
            </a>
          </div>
        )
      )}
    </div>
  );
}

