import { requireCustomerSession } from '@/lib/auth/customer-session';
import { prisma } from '@/lib/db/prisma';
import { CartManagement } from '@/components/customer/CartManagement';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { BackButton } from '@/components/ui/back-button';

export const revalidate = 0;
export const dynamic = 'force-dynamic';

export default async function CustomerCartPage() {
  const payload = await requireCustomerSession('/customer/cart');

  const cartItems = await prisma.cartItem.findMany({
    where: { userId: payload.userId },
    include: {
      product: {
        include: {
          images: { take: 1 },
          variants: {
            where: { isActive: true },
          },
        },
      },
      variant: true,
    },
    orderBy: { createdAt: 'desc' },
  });

  const addresses = await prisma.shippingAddress.findMany({
    where: { 
      userId: payload.userId,
      isDefault: true 
    },
    take: 1,
  });

  // Serialize cart items - convert Decimal to number for client component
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
      name: item.variant.name,
      price: Number(item.variant.price), // Convert Decimal to number
      comparePrice: item.variant.comparePrice ? Number(item.variant.comparePrice) : null,
      stockQuantity: item.variant.stockQuantity,
      reservedQuantity: item.variant.reservedQuantity,
    },
  }));

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { label: 'Home', href: '/' },
          { label: 'Account', href: '/customer' },
          { label: 'Shopping Cart' },
        ]}
      />
      <div className="flex items-center gap-4">
        <BackButton href="/customer" />
      </div>
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Shopping Cart</h1>
        <p className="mt-2 text-gray-600 dark:text-gray-400">
          {cartItems.length} item{cartItems.length !== 1 ? 's' : ''} in your cart
        </p>
      </div>

      <CartManagement 
        initialCartItems={serializedCartItems}
        hasDefaultAddress={addresses.length > 0}
      />
    </div>
  );
}

