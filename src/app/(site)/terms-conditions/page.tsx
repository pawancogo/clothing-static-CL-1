import { Breadcrumbs } from '@/components/breadcrumbs';

// Force static generation for Razorpay validation
export const dynamic = 'force-static';
export const revalidate = false;

export const metadata = {
  title: 'Terms and Conditions',
  description: 'Read our terms and conditions for using our e-commerce platform.',
};

export default function TermsConditionsPage() {
  return (
    <div className="container mx-auto px-4 sm:px-6 py-6 sm:py-8 max-w-4xl">
      <Breadcrumbs
        items={[
          { label: 'Home', href: '/' },
          { label: 'Terms and Conditions' },
        ]}
      />

      <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-6 sm:mb-8">
        Terms and Conditions
      </h1>

      <div className="prose prose-sm sm:prose-base max-w-none space-y-6">
        <section>
          <h2 className="text-xl sm:text-2xl font-semibold mb-4">1. Acceptance of Terms</h2>
          <div className="space-y-4 text-muted-foreground">
            <p>
              By accessing and using this website, you accept and agree to be bound by the terms and provision of this agreement. 
              If you do not agree to these terms, please do not use this website.
            </p>
          </div>
        </section>

        <section>
          <h2 className="text-xl sm:text-2xl font-semibold mb-4">2. Use License</h2>
          <div className="space-y-4 text-muted-foreground">
            <p>
              Permission is granted to temporarily access the materials on this website for personal, non-commercial transitory viewing only. 
              This is the grant of a license, not a transfer of title, and under this license you may not:
            </p>
            <ul className="list-disc pl-6 space-y-2">
              <li>Modify or copy the materials</li>
              <li>Use the materials for any commercial purpose or for any public display</li>
              <li>Attempt to reverse engineer any software contained on the website</li>
              <li>Remove any copyright or other proprietary notations from the materials</li>
            </ul>
          </div>
        </section>

        <section>
          <h2 className="text-xl sm:text-2xl font-semibold mb-4">3. Account Registration</h2>
          <div className="space-y-4 text-muted-foreground">
            <p>
              To make purchases on our platform, you may be required to create an account. You agree to:
            </p>
            <ul className="list-disc pl-6 space-y-2">
              <li>Provide accurate, current, and complete information during registration</li>
              <li>Maintain and update your information to keep it accurate</li>
              <li>Maintain the security of your password and identification</li>
              <li>Accept all responsibility for activities that occur under your account</li>
            </ul>
          </div>
        </section>

        <section>
          <h2 className="text-xl sm:text-2xl font-semibold mb-4">4. Product Information</h2>
          <div className="space-y-4 text-muted-foreground">
            <p>
              We strive to provide accurate product descriptions and images. However, we do not warrant that product descriptions 
              or other content on this site is accurate, complete, reliable, current, or error-free.
            </p>
            <p>
              Product colors may vary slightly due to monitor display settings. We are not responsible for color variations.
            </p>
          </div>
        </section>

        <section>
          <h2 className="text-xl sm:text-2xl font-semibold mb-4">5. Pricing and Payment</h2>
          <div className="space-y-4 text-muted-foreground">
            <ul className="list-disc pl-6 space-y-2">
              <li>All prices are in Indian Rupees (INR) unless otherwise stated.</li>
              <li>Prices are subject to change without notice.</li>
              <li>We reserve the right to refuse or cancel any order at any time.</li>
              <li>Payment must be received before order processing and shipment.</li>
              <li>We accept various payment methods including credit cards, debit cards, UPI, and cash on delivery.</li>
            </ul>
          </div>
        </section>

        <section>
          <h2 className="text-xl sm:text-2xl font-semibold mb-4">6. Shipping and Delivery</h2>
          <div className="space-y-4 text-muted-foreground">
            <p>
              We ship products to addresses within India. Delivery times may vary based on location and shipping method selected.
            </p>
            <ul className="list-disc pl-6 space-y-2">
              <li>We are not responsible for delays caused by shipping carriers or customs.</li>
              <li>Risk of loss and title for products pass to you upon delivery to the carrier.</li>
              <li>You are responsible for providing accurate shipping addresses.</li>
            </ul>
          </div>
        </section>

        <section>
          <h2 className="text-xl sm:text-2xl font-semibold mb-4">7. Returns and Refunds</h2>
          <div className="space-y-4 text-muted-foreground">
            <p>
              Please refer to our <a href="/cancellation-refunds" className="text-primary hover:underline">Cancellation & Refunds Policy</a> for 
              detailed information about returns and refunds.
            </p>
          </div>
        </section>

        <section>
          <h2 className="text-xl sm:text-2xl font-semibold mb-4">8. Intellectual Property</h2>
          <div className="space-y-4 text-muted-foreground">
            <p>
              All content on this website, including text, graphics, logos, images, and software, is the property of the website owner 
              or its content suppliers and is protected by copyright and other intellectual property laws.
            </p>
          </div>
        </section>

        <section>
          <h2 className="text-xl sm:text-2xl font-semibold mb-4">9. Limitation of Liability</h2>
          <div className="space-y-4 text-muted-foreground">
            <p>
              In no event shall the website owner or its suppliers be liable for any damages (including, without limitation, damages for 
              loss of data or profit, or due to business interruption) arising out of the use or inability to use the materials on this website.
            </p>
          </div>
        </section>

        <section>
          <h2 className="text-xl sm:text-2xl font-semibold mb-4">10. Governing Law</h2>
          <div className="space-y-4 text-muted-foreground">
            <p>
              These terms and conditions are governed by and construed in accordance with the laws of India. Any disputes relating to 
              these terms shall be subject to the exclusive jurisdiction of the courts in India.
            </p>
          </div>
        </section>

        <section>
          <h2 className="text-xl sm:text-2xl font-semibold mb-4">11. Changes to Terms</h2>
          <div className="space-y-4 text-muted-foreground">
            <p>
              We reserve the right to revise these terms at any time without notice. By using this website, you are agreeing to be bound 
              by the then current version of these terms and conditions.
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

