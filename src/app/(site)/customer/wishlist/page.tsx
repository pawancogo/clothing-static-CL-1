import { requireCustomerSession } from '@/lib/auth/customer-session';
import { prisma } from '@/lib/db/prisma';
import WishlistGrid from '@/components/customer/WishlistGrid';

export const revalidate = 0;
export const dynamic = 'force-dynamic';

export default async function CustomerWishlistPage() {
  const payload = await requireCustomerSession('/customer/wishlist');

  const wishlistItems = await prisma.wishlistItem.findMany({
    where: { userId: payload.userId },
    include: {
      product: {
        include: {
          images: { take: 1 },
          variants: {
            where: { isActive: true },
            take: 1,
          },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">My Wishlist</h1>
        <p className="mt-2 text-gray-600 dark:text-gray-400">
          {wishlistItems.length} item{wishlistItems.length !== 1 ? 's' : ''} saved
        </p>
      </div>

      <WishlistGrid items={wishlistItems} />
    </div>
  );
}

