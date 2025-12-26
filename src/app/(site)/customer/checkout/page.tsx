import { requireCustomerSession } from '@/lib/auth/customer-session';
import { prisma } from '@/lib/db/prisma';
import { redirect } from 'next/navigation';
import { CheckoutForm } from '@/components/customer/CheckoutForm';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { BackButton } from '@/components/ui/back-button';
import type { Metadata } from 'next';

export const revalidate = 0;
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Checkout - Indian Clothing Store',
  description: 'Complete your purchase',
};

export default async function CheckoutPage() {
  const payload = await requireCustomerSession('/customer/checkout');

  // Get cart items
  const cartItems = await prisma.cartItem.findMany({
    where: { userId: payload.userId },
    include: {
      product: {
        include: {
          images: { take: 1 },
        },
      },
      variant: true,
    },
  });

  if (cartItems.length === 0) {
    redirect('/customer/cart');
  }

  // Get addresses
  const addresses = await prisma.shippingAddress.findMany({
    where: { userId: payload.userId },
    orderBy: [
      { isDefault: 'desc' },
      { createdAt: 'desc' },
    ],
  });

  // Calculate totals
  const subtotal = cartItems.reduce((sum, item) => {
    return sum + (parseFloat(item.variant.price.toString()) * item.quantity);
  }, 0);
  const shipping = subtotal > 1000 ? 0 : 50;
  const tax = subtotal * 0.18;
  const total = subtotal + shipping + tax;

  // Serialize cartItems to convert Decimal objects to numbers for client component
  const serializedCartItems = cartItems.map((item) => ({
    id: item.id,
    quantity: item.quantity,
    product: {
      id: item.product.id,
      name: item.product.name,
      slug: item.product.slug,
      images: item.product.images.map((img) => ({
        url: img.url,
      })),
    },
    variant: {
      id: item.variant.id,
      name: item.variant.name || 'N/A',
      price: Number(item.variant.price), // Convert Decimal to number
      comparePrice: item.variant.comparePrice ? Number(item.variant.comparePrice) : null,
    },
  }));

  // Serialize addresses - ensure all Date objects are converted to ISO strings
  const serializedAddresses = addresses.map((addr) => ({
    id: addr.id,
    name: addr.name,
    phone: addr.phone,
    addressLine1: addr.addressLine1,
    addressLine2: addr.addressLine2,
    city: addr.city,
    state: addr.state,
    country: addr.country,
    pincode: addr.pincode,
    landmark: addr.landmark,
    isDefault: addr.isDefault,
    createdAt: addr.createdAt.toISOString(),
    updatedAt: addr.updatedAt.toISOString(),
  }));

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <Breadcrumbs
        items={[
          { label: 'Home', href: '/' },
          { label: 'Cart', href: '/customer/cart' },
          { label: 'Checkout' },
        ]}
      />
      <div className="flex items-center gap-4">
        <BackButton href="/customer/cart" />
      </div>
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Checkout</h1>
        <p className="mt-2 text-gray-600">
          Review your order and complete your purchase
        </p>
      </div>

      <CheckoutForm
        cartItems={serializedCartItems}
        addresses={serializedAddresses}
        totals={{
          subtotal,
          shipping,
          tax,
          total,
        }}
      />
    </div>
  );
}

