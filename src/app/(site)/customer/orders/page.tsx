import { requireCustomerSession } from '@/lib/auth/customer-session';
import { prisma } from '@/lib/db/prisma';
import { OrdersList } from '@/components/customer/OrdersList';
import { Breadcrumbs } from '@/components/breadcrumbs';

export const revalidate = 0;
export const dynamic = 'force-dynamic';

interface OrdersPageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function CustomerOrdersPage({ searchParams }: OrdersPageProps) {
  const payload = await requireCustomerSession('/customer/orders');
  const userId = payload.userId;
  const params = await searchParams;
  const status = params.status as string | undefined;
  const organizationId = params.org as string | undefined;
  const searchQuery = params.q as string | undefined;
  const page = parseInt(params.page as string) || 1;
  const pageSize = 15;
  const skip = (page - 1) * pageSize;

  const where: any = { userId };
  if (status && status !== 'ALL') {
    where.status = status;
  }
  if (organizationId && organizationId !== 'ALL') {
    where.organizationId = organizationId;
  }
  if (searchQuery) {
    where.orderNumber = {
      contains: searchQuery,
      mode: 'insensitive',
    };
  }

  const [orders, total, organizations] = await Promise.all([
    prisma.order.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: pageSize,
      skip,
      include: {
        items: {
          include: {
            product: {
              include: {
                images: { take: 1 },
              },
            },
            variant: true,
          },
        },
        organization: {
          select: { id: true, name: true },
        },
        orderGroup: {
          select: {
            id: true,
            groupNumber: true,
            totalAmount: true,
          },
        },
      },
    }),
    prisma.order.count({ where }),
    // Get distinct organizations for filter dropdown
    prisma.order.findMany({
      where: { userId },
      select: {
        organization: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      distinct: ['organizationId'],
    }),
  ]);

  // Get unique organizations for filter
  const uniqueOrgs = Array.from(
    new Map(organizations.map(o => [o.organization.id, o.organization])).values()
  );

  // Serialize orders - convert Decimal objects to numbers and Date objects to ISO strings
  const serializedOrders = orders.map((order) => ({
    id: order.id,
    orderNumber: order.orderNumber,
    status: order.status,
    paymentStatus: order.paymentStatus,
    total: Number(order.total), // Convert Decimal to number
    createdAt: order.createdAt.toISOString(), // Convert Date to ISO string
    items: order.items.map((item) => ({
      product: {
        name: item.product.name,
        images: item.product.images.map((img) => ({
          url: img.url,
        })),
      },
      variant: {
        name: item.variant.name || 'N/A',
      },
      quantity: item.quantity,
    })),
    organization: {
      id: order.organization?.id || '',
      name: order.organization?.name || 'N/A',
    },
    orderGroup: order.orderGroup ? {
      id: order.orderGroup.id,
      groupNumber: order.orderGroup.groupNumber,
      totalAmount: Number(order.orderGroup.totalAmount),
    } : null,
  }));

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { label: 'Home', href: '/' },
          { label: 'Account', href: '/customer' },
          { label: 'My Orders' },
        ]}
      />
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">My Orders</h1>
        <p className="mt-2 text-gray-600 dark:text-gray-400">
          View and manage all your orders
        </p>
      </div>

      <OrdersList
        orders={serializedOrders}
        total={total}
        currentPage={page}
        pageSize={pageSize}
        statusFilter={status}
        organizationFilter={organizationId}
        organizations={uniqueOrgs.map(org => ({ id: org.id, name: org.name }))}
      />
    </div>
  );
}

