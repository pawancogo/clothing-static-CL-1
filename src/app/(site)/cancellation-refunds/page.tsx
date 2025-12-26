import { Breadcrumbs } from '@/components/breadcrumbs';

// Force static generation for Razorpay validation
export const dynamic = 'force-static';
export const revalidate = false;

export const metadata = {
  title: 'Cancellation & Refunds Policy',
  description: 'Learn about our cancellation and refund policy for orders and returns.',
};

export default function CancellationRefundsPage() {
  return (
    <div className="container mx-auto px-4 sm:px-6 py-6 sm:py-8 max-w-4xl">
      <Breadcrumbs
        items={[
          { label: 'Home', href: '/' },
          { label: 'Cancellation & Refunds' },
        ]}
      />

      <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-6 sm:mb-8">
        Cancellation & Refunds Policy
      </h1>

      <div className="prose prose-sm sm:prose-base max-w-none space-y-6">
        <section>
          <h2 className="text-xl sm:text-2xl font-semibold mb-4">Order Cancellation</h2>
          <div className="space-y-4 text-muted-foreground">
            <p>
              You can cancel your order before it is shipped. Once an order is confirmed and payment is processed, 
              you have a limited time window to cancel your order.
            </p>
            <ul className="list-disc pl-6 space-y-2">
              <li>Orders can be cancelled within 24 hours of placement, provided the order has not been shipped.</li>
              <li>To cancel an order, please contact our customer support team or use the order cancellation option in your account.</li>
              <li>Once an order is shipped, cancellation is not possible. You may return the product as per our return policy.</li>
            </ul>
          </div>
        </section>

        <section>
          <h2 className="text-xl sm:text-2xl font-semibold mb-4">Refund Policy</h2>
          <div className="space-y-4 text-muted-foreground">
            <p>
              We offer refunds for eligible orders as per the following conditions:
            </p>
            <ul className="list-disc pl-6 space-y-2">
              <li><strong>Pre-shipment Cancellation:</strong> Full refund will be processed within 5-7 business days to the original payment method.</li>
              <li><strong>Returned Products:</strong> Refunds for returned products will be processed after we receive and verify the returned items.</li>
              <li><strong>Defective/Damaged Products:</strong> Full refund or replacement will be provided for products received in damaged or defective condition.</li>
              <li><strong>Wrong Product Delivered:</strong> Full refund or correct product replacement will be provided.</li>
            </ul>
          </div>
        </section>

        <section>
          <h2 className="text-xl sm:text-2xl font-semibold mb-4">Refund Processing Time</h2>
          <div className="space-y-4 text-muted-foreground">
            <ul className="list-disc pl-6 space-y-2">
              <li>Refunds are typically processed within 5-10 business days after approval.</li>
              <li>For online payments, refunds will be credited to the original payment method.</li>
              <li>For Cash on Delivery orders, refunds will be processed via bank transfer or store credit.</li>
              <li>You will receive an email notification once the refund is processed.</li>
            </ul>
          </div>
        </section>

        <section>
          <h2 className="text-xl sm:text-2xl font-semibold mb-4">Non-Refundable Items</h2>
          <div className="space-y-4 text-muted-foreground">
            <p>The following items are not eligible for refund:</p>
            <ul className="list-disc pl-6 space-y-2">
              <li>Customized or personalized products</li>
              <li>Products damaged due to misuse or normal wear and tear</li>
              <li>Products returned after the return period</li>
              <li>Gift cards or promotional vouchers</li>
            </ul>
          </div>
        </section>

        <section>
          <h2 className="text-xl sm:text-2xl font-semibold mb-4">Contact for Refunds</h2>
          <div className="space-y-4 text-muted-foreground">
            <p>
              For any queries regarding cancellations or refunds, please contact our customer support team:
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

