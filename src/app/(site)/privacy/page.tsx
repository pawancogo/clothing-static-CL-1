import { Breadcrumbs } from '@/components/breadcrumbs';

// Force static generation for Razorpay validation
export const dynamic = 'force-static';
export const revalidate = false;

export const metadata = {
  title: 'Privacy Policy',
  description: 'Learn how we collect, use, and protect your personal information.',
};

export default function PrivacyPage() {
  return (
    <div className="container mx-auto px-4 sm:px-6 py-6 sm:py-8 max-w-4xl">
      <Breadcrumbs
        items={[
          { label: 'Home', href: '/' },
          { label: 'Privacy Policy' },
        ]}
      />

      <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-6 sm:mb-8">
        Privacy Policy
      </h1>

      <div className="prose prose-sm sm:prose-base max-w-none space-y-6">
        <section>
          <h2 className="text-xl sm:text-2xl font-semibold mb-4">1. Information We Collect</h2>
          <div className="space-y-4 text-muted-foreground">
            <p>We collect information that you provide directly to us, including:</p>
            <ul className="list-disc pl-6 space-y-2">
              <li><strong>Personal Information:</strong> Name, email address, phone number, shipping address, and billing information</li>
              <li><strong>Account Information:</strong> Username, password, and account preferences</li>
              <li><strong>Order Information:</strong> Purchase history, order details, and payment information</li>
              <li><strong>Communication Data:</strong> Messages, feedback, and support tickets</li>
            </ul>
            <p>We also automatically collect certain information when you visit our website:</p>
            <ul className="list-disc pl-6 space-y-2">
              <li>Device information (IP address, browser type, operating system)</li>
              <li>Usage data (pages visited, time spent, click patterns)</li>
              <li>Cookies and similar tracking technologies</li>
            </ul>
          </div>
        </section>

        <section>
          <h2 className="text-xl sm:text-2xl font-semibold mb-4">2. How We Use Your Information</h2>
          <div className="space-y-4 text-muted-foreground">
            <p>We use the information we collect to:</p>
            <ul className="list-disc pl-6 space-y-2">
              <li>Process and fulfill your orders</li>
              <li>Send order confirmations and shipping updates</li>
              <li>Respond to your inquiries and provide customer support</li>
              <li>Send promotional emails and marketing communications (with your consent)</li>
              <li>Improve our website, products, and services</li>
              <li>Detect and prevent fraud and unauthorized access</li>
              <li>Comply with legal obligations</li>
            </ul>
          </div>
        </section>

        <section>
          <h2 className="text-xl sm:text-2xl font-semibold mb-4">3. Information Sharing</h2>
          <div className="space-y-4 text-muted-foreground">
            <p>We do not sell your personal information. We may share your information with:</p>
            <ul className="list-disc pl-6 space-y-2">
              <li><strong>Service Providers:</strong> Payment processors, shipping carriers, and other third-party service providers who assist in our operations</li>
              <li><strong>Business Partners:</strong> Suppliers and vendors who fulfill your orders</li>
              <li><strong>Legal Requirements:</strong> When required by law or to protect our rights and safety</li>
              <li><strong>Business Transfers:</strong> In connection with a merger, acquisition, or sale of assets</li>
            </ul>
          </div>
        </section>

        <section>
          <h2 className="text-xl sm:text-2xl font-semibold mb-4">4. Data Security</h2>
          <div className="space-y-4 text-muted-foreground">
            <p>
              We implement appropriate technical and organizational measures to protect your personal information against 
              unauthorized access, alteration, disclosure, or destruction. However, no method of transmission over the 
              internet or electronic storage is 100% secure.
            </p>
            <ul className="list-disc pl-6 space-y-2">
              <li>We use SSL encryption for data transmission</li>
              <li>Payment information is processed through secure payment gateways</li>
              <li>Access to personal information is restricted to authorized personnel only</li>
              <li>We regularly review and update our security practices</li>
            </ul>
          </div>
        </section>

        <section>
          <h2 className="text-xl sm:text-2xl font-semibold mb-4">5. Cookies and Tracking Technologies</h2>
          <div className="space-y-4 text-muted-foreground">
            <p>
              We use cookies and similar tracking technologies to enhance your browsing experience, analyze website traffic, 
              and personalize content. You can control cookies through your browser settings, but this may affect website functionality.
            </p>
          </div>
        </section>

        <section>
          <h2 className="text-xl sm:text-2xl font-semibold mb-4">6. Your Rights</h2>
          <div className="space-y-4 text-muted-foreground">
            <p>You have the right to:</p>
            <ul className="list-disc pl-6 space-y-2">
              <li>Access and receive a copy of your personal information</li>
              <li>Correct inaccurate or incomplete information</li>
              <li>Request deletion of your personal information</li>
              <li>Object to processing of your personal information</li>
              <li>Withdraw consent for marketing communications</li>
              <li>Request data portability</li>
            </ul>
            <p>
              To exercise these rights, please contact us using the contact information provided below.
            </p>
          </div>
        </section>

        <section>
          <h2 className="text-xl sm:text-2xl font-semibold mb-4">7. Data Retention</h2>
          <div className="space-y-4 text-muted-foreground">
            <p>
              We retain your personal information for as long as necessary to fulfill the purposes outlined in this policy, 
              unless a longer retention period is required or permitted by law. Order and transaction records are typically 
              retained for accounting and legal compliance purposes.
            </p>
          </div>
        </section>

        <section>
          <h2 className="text-xl sm:text-2xl font-semibold mb-4">8. Children's Privacy</h2>
          <div className="space-y-4 text-muted-foreground">
            <p>
              Our website is not intended for children under the age of 18. We do not knowingly collect personal information 
              from children. If you believe we have collected information from a child, please contact us immediately.
            </p>
          </div>
        </section>

        <section>
          <h2 className="text-xl sm:text-2xl font-semibold mb-4">9. Third-Party Links</h2>
          <div className="space-y-4 text-muted-foreground">
            <p>
              Our website may contain links to third-party websites. We are not responsible for the privacy practices or 
              content of these external sites. We encourage you to review the privacy policies of any third-party sites you visit.
            </p>
          </div>
        </section>

        <section>
          <h2 className="text-xl sm:text-2xl font-semibold mb-4">10. Changes to This Policy</h2>
          <div className="space-y-4 text-muted-foreground">
            <p>
              We may update this Privacy Policy from time to time. We will notify you of any material changes by posting 
              the new policy on this page and updating the "Last Updated" date. Your continued use of our website after 
              such changes constitutes acceptance of the updated policy.
            </p>
          </div>
        </section>

        <section>
          <h2 className="text-xl sm:text-2xl font-semibold mb-4">11. Contact Us</h2>
          <div className="space-y-4 text-muted-foreground">
            <p>
              If you have any questions, concerns, or requests regarding this Privacy Policy or our data practices, please contact us:
            </p>
            <ul className="list-none space-y-2">
              <li>Email: privacy@example.com</li>
              <li>Phone: +91-XXXXXXXXXX</li>
              <li>Address: [Your Company Address]</li>
            </ul>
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

