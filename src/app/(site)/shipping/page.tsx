import { Breadcrumbs } from '@/components/breadcrumbs';

// Force static generation for Razorpay validation
export const dynamic = 'force-static';
export const revalidate = false;

export const metadata = {
  title: 'Shipping Policy',
  description: 'Learn about our shipping policy, delivery times, and shipping charges.',
};

export default function ShippingPage() {
  return (
    <div className="container mx-auto px-4 sm:px-6 py-6 sm:py-8 max-w-4xl">
      <Breadcrumbs
        items={[
          { label: 'Home', href: '/' },
          { label: 'Shipping Policy' },
        ]}
      />

      <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-6 sm:mb-8">
        Shipping Policy
      </h1>

      <div className="prose prose-sm sm:prose-base max-w-none space-y-6">
        <section>
          <h2 className="text-xl sm:text-2xl font-semibold mb-4">Shipping Locations</h2>
          <div className="space-y-4 text-muted-foreground">
            <p>
              We currently ship to all locations within India. International shipping may be available for select products. 
              Please contact our customer support for international shipping inquiries.
            </p>
          </div>
        </section>

        <section>
          <h2 className="text-xl sm:text-2xl font-semibold mb-4">Shipping Charges</h2>
          <div className="space-y-4 text-muted-foreground">
            <ul className="list-disc pl-6 space-y-2">
              <li><strong>Free Shipping:</strong> Orders above ₹1,000 qualify for free shipping.</li>
              <li><strong>Standard Shipping:</strong> ₹50 for orders below ₹1,000.</li>
              <li><strong>Express Shipping:</strong> Available at additional charges. Delivery within 2-3 business days.</li>
              <li>Shipping charges are calculated at checkout and displayed before order confirmation.</li>
            </ul>
          </div>
        </section>

        <section>
          <h2 className="text-xl sm:text-2xl font-semibold mb-4">Delivery Time</h2>
          <div className="space-y-4 text-muted-foreground">
            <p>
              Standard delivery times vary based on your location:
            </p>
            <ul className="list-disc pl-6 space-y-2">
              <li><strong>Metro Cities:</strong> 3-5 business days</li>
              <li><strong>Tier 2 Cities:</strong> 5-7 business days</li>
              <li><strong>Other Locations:</strong> 7-10 business days</li>
              <li>Delivery times are calculated from the date of order confirmation and payment clearance.</li>
              <li>During festive seasons or sales, delivery may take longer due to high order volumes.</li>
            </ul>
          </div>
        </section>

        <section>
          <h2 className="text-xl sm:text-2xl font-semibold mb-4">Order Processing</h2>
          <div className="space-y-4 text-muted-foreground">
            <p>
              Once your order is placed and payment is confirmed:
            </p>
            <ul className="list-disc pl-6 space-y-2">
              <li>Orders are typically processed within 1-2 business days.</li>
              <li>You will receive an email confirmation with order details and tracking information.</li>
              <li>For Cash on Delivery orders, processing begins after order confirmation.</li>
              <li>Customized or made-to-order items may take additional processing time.</li>
            </ul>
          </div>
        </section>

        <section>
          <h2 className="text-xl sm:text-2xl font-semibold mb-4">Shipping Partners</h2>
          <div className="space-y-4 text-muted-foreground">
            <p>
              We partner with reliable shipping carriers to ensure safe and timely delivery of your orders. 
              Your order may be shipped through one of our trusted logistics partners.
            </p>
          </div>
        </section>

        <section>
          <h2 className="text-xl sm:text-2xl font-semibold mb-4">Tracking Your Order</h2>
          <div className="space-y-4 text-muted-foreground">
            <ul className="list-disc pl-6 space-y-2">
              <li>Once your order is shipped, you will receive a tracking number via email and SMS.</li>
              <li>You can track your order status in your account dashboard.</li>
              <li>Use the tracking number to check delivery status on the carrier's website.</li>
              <li>For any tracking issues, please contact our customer support.</li>
            </ul>
          </div>
        </section>

        <section>
          <h2 className="text-xl sm:text-2xl font-semibold mb-4">Delivery Address</h2>
          <div className="space-y-4 text-muted-foreground">
            <ul className="list-disc pl-6 space-y-2">
              <li>Please ensure your delivery address is complete and accurate.</li>
              <li>Include landmarks, apartment/flat numbers, and PIN code for faster delivery.</li>
              <li>We are not responsible for delays or failed deliveries due to incorrect addresses.</li>
              <li>You can update your delivery address before order shipment by contacting customer support.</li>
            </ul>
          </div>
        </section>

        <section>
          <h2 className="text-xl sm:text-2xl font-semibold mb-4">Failed Delivery</h2>
          <div className="space-y-4 text-muted-foreground">
            <p>
              If delivery fails due to the following reasons, additional charges may apply for re-delivery:
            </p>
            <ul className="list-disc pl-6 space-y-2">
              <li>Incorrect or incomplete address</li>
              <li>Recipient not available at the delivery address</li>
              <li>Refusal to accept the package</li>
              <li>Inaccessible delivery location</li>
            </ul>
            <p>
              We will attempt delivery up to 3 times. If delivery continues to fail, the order may be cancelled and refunded.
            </p>
          </div>
        </section>

        <section>
          <h2 className="text-xl sm:text-2xl font-semibold mb-4">Multiple Items in One Order</h2>
          <div className="space-y-4 text-muted-foreground">
            <p>
              If your order contains multiple items from different suppliers, they may be shipped separately. 
              You will receive separate tracking information for each shipment.
            </p>
          </div>
        </section>

        <section>
          <h2 className="text-xl sm:text-2xl font-semibold mb-4">Contact for Shipping Queries</h2>
          <div className="space-y-4 text-muted-foreground">
            <p>
              For any shipping-related queries or concerns, please contact our customer support:
            </p>
            <ul className="list-none space-y-2">
              <li>Email: support@example.com</li>
              <li>Phone: +91-XXXXXXXXXX</li>
              <li>Support Hours: Monday to Saturday, 9 AM to 6 PM IST</li>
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

