import { Breadcrumbs } from '@/components/breadcrumbs';

// Force static generation for Razorpay validation
export const dynamic = 'force-static';
export const revalidate = false;

export const metadata = {
  title: 'Contact Us',
  description: 'Get in touch with us for any queries, support, or feedback.',
};

export default function ContactPage() {
  return (
    <div className="container mx-auto px-4 sm:px-6 py-6 sm:py-8 max-w-4xl">
      <Breadcrumbs
        items={[
          { label: 'Home', href: '/' },
          { label: 'Contact Us' },
        ]}
      />

      <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-6 sm:mb-8">
        Contact Us
      </h1>

      <div className="prose prose-sm sm:prose-base max-w-none space-y-6">
        <section>
          <h2 className="text-xl sm:text-2xl font-semibold mb-4">Get in Touch</h2>
          <div className="space-y-4 text-muted-foreground">
            <p>
              We're here to help! If you have any questions, concerns, or feedback, please don't hesitate to reach out to us.
            </p>
          </div>
        </section>

        <section>
          <h2 className="text-xl sm:text-2xl font-semibold mb-4">Contact Information</h2>
          <div className="space-y-4 text-muted-foreground">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <h3 className="font-semibold text-foreground mb-2">Email</h3>
                <p>
                  <a 
                    href="mailto:support@example.com" 
                    className="text-primary hover:underline"
                  >
                    support@example.com
                  </a>
                </p>
                <p className="text-sm mt-1">For general inquiries and support</p>
              </div>
              
              <div>
                <h3 className="font-semibold text-foreground mb-2">Phone</h3>
                <p>
                  <a 
                    href="tel:+91XXXXXXXXXX" 
                    className="text-primary hover:underline"
                  >
                    +91-XXXXXXXXXX
                  </a>
                </p>
                <p className="text-sm mt-1">Monday to Saturday, 9 AM to 6 PM IST</p>
              </div>
            </div>
          </div>
        </section>

        <section>
          <h2 className="text-xl sm:text-2xl font-semibold mb-4">Business Hours</h2>
          <div className="space-y-4 text-muted-foreground">
            <ul className="list-disc pl-6 space-y-2">
              <li><strong>Monday to Saturday:</strong> 9:00 AM - 6:00 PM IST</li>
              <li><strong>Sunday:</strong> Closed</li>
              <li><strong>Holidays:</strong> We may have limited availability during public holidays</li>
            </ul>
          </div>
        </section>

        <section>
          <h2 className="text-xl sm:text-2xl font-semibold mb-4">Customer Support</h2>
          <div className="space-y-4 text-muted-foreground">
            <p>
              Our customer support team is dedicated to providing you with the best possible service. 
              We aim to respond to all inquiries within 24-48 hours during business days.
            </p>
            <p>
              For urgent matters related to orders, payments, or deliveries, please call us directly 
              or mention "URGENT" in your email subject line.
            </p>
          </div>
        </section>

        <section>
          <h2 className="text-xl sm:text-2xl font-semibold mb-4">What We Can Help With</h2>
          <div className="space-y-4 text-muted-foreground">
            <ul className="list-disc pl-6 space-y-2">
              <li>Order inquiries and tracking</li>
              <li>Product information and availability</li>
              <li>Payment and billing questions</li>
              <li>Shipping and delivery updates</li>
              <li>Returns and refunds</li>
              <li>Account and profile management</li>
              <li>Technical support</li>
              <li>Feedback and suggestions</li>
            </ul>
          </div>
        </section>

        <section>
          <h2 className="text-xl sm:text-2xl font-semibold mb-4">Address</h2>
          <div className="space-y-4 text-muted-foreground">
            <p>
              [Your Company Name]<br />
              [Street Address]<br />
              [City, State - PIN Code]<br />
              India
            </p>
          </div>
        </section>

        <section className="bg-muted/30 rounded-lg p-4 sm:p-6">
          <p className="text-sm text-muted-foreground">
            <strong>Last Updated:</strong> {new Date().toLocaleDateString('en-IN', { 
              year: 'numeric', 
              month: 'long', 
              day: 'numeric' 
            })}
          </p>
        </section>
      </div>
    </div>
  );
}
