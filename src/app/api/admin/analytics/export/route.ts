import { NextRequest, NextResponse } from 'next/server';
import { getAuthTokenFromServer } from '@/lib/auth/server';
import { verifyToken } from '@/lib/auth/jwt';
import { userHasAdminRole } from '@/lib/auth/roles';
import { prisma } from '@/lib/db/prisma';
import ExcelJS from 'exceljs';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const token = await getAuthTokenFromServer();
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const payload = verifyToken(token);
    if (!payload || !userHasAdminRole(payload.roles)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const range = searchParams.get('range') || '30d';

    const now = new Date();
    let startDate: Date;
    
    switch (range) {
      case '7d':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case '30d':
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      case '90d':
        startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
        break;
      case '1y':
        startDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
        break;
      default:
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    }

    // Fetch analytics data
    const [
      orders,
      users,
      products,
      suppliers,
    ] = await Promise.all([
      prisma.order.findMany({
        where: { createdAt: { gte: startDate } },
        include: {
          user: { select: { email: true, name: true } },
          organization: { select: { name: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.user.findMany({
        where: {
          deletedAt: null,
          createdAt: { gte: startDate },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.product.findMany({
        where: {
          deletedAt: null,
          createdAt: { gte: startDate },
        },
        include: {
          organization: { select: { name: true } },
          category: { select: { name: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.organization.findMany({
        where: { createdAt: { gte: startDate } },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    // Create Excel workbook
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'Admin Dashboard';
    workbook.created = new Date();

    // Orders Sheet
    const ordersSheet = workbook.addWorksheet('Orders');
    ordersSheet.columns = [
      { header: 'Order Number', key: 'orderNumber', width: 15 },
      { header: 'Customer Email', key: 'customerEmail', width: 25 },
      { header: 'Customer Name', key: 'customerName', width: 20 },
      { header: 'Supplier', key: 'supplier', width: 20 },
      { header: 'Status', key: 'status', width: 12 },
      { header: 'Payment Status', key: 'paymentStatus', width: 15 },
      { header: 'Total', key: 'total', width: 15 },
      { header: 'Created At', key: 'createdAt', width: 20 },
    ];
    orders.forEach((order) => {
      ordersSheet.addRow({
        orderNumber: order.orderNumber,
        customerEmail: order.user.email,
        customerName: order.user.name || '',
        supplier: order.organization.name,
        status: order.status,
        paymentStatus: order.paymentStatus,
        total: Number(order.total),
        createdAt: order.createdAt.toISOString(),
      });
    });

    // Users Sheet
    const usersSheet = workbook.addWorksheet('Users');
    usersSheet.columns = [
      { header: 'Email', key: 'email', width: 25 },
      { header: 'Name', key: 'name', width: 20 },
      { header: 'Phone', key: 'phone', width: 15 },
      { header: 'Email Verified', key: 'emailVerified', width: 15 },
      { header: 'Created At', key: 'createdAt', width: 20 },
    ];
    users.forEach((user) => {
      usersSheet.addRow({
        email: user.email,
        name: user.name || '',
        phone: user.phone || '',
        emailVerified: user.emailVerified ? 'Yes' : 'No',
        createdAt: user.createdAt.toISOString(),
      });
    });

    // Products Sheet
    const productsSheet = workbook.addWorksheet('Products');
    productsSheet.columns = [
      { header: 'Name', key: 'name', width: 30 },
      { header: 'SKU', key: 'sku', width: 15 },
      { header: 'Supplier', key: 'supplier', width: 20 },
      { header: 'Category', key: 'category', width: 20 },
      { header: 'Status', key: 'status', width: 15 },
      { header: 'Is Active', key: 'isActive', width: 12 },
      { header: 'Min Price', key: 'minPrice', width: 15 },
      { header: 'Max Price', key: 'maxPrice', width: 15 },
      { header: 'Created At', key: 'createdAt', width: 20 },
    ];
    products.forEach((product) => {
      productsSheet.addRow({
        name: product.name,
        sku: product.sku || '',
        supplier: product.organization.name,
        category: product.category.name,
        status: product.status,
        isActive: product.isActive ? 'Yes' : 'No',
        minPrice: Number(product.minPrice),
        maxPrice: Number(product.maxPrice),
        createdAt: product.createdAt.toISOString(),
      });
    });

    // Suppliers Sheet
    const suppliersSheet = workbook.addWorksheet('Suppliers');
    suppliersSheet.columns = [
      { header: 'Name', key: 'name', width: 25 },
      { header: 'Slug', key: 'slug', width: 20 },
      { header: 'Email', key: 'email', width: 25 },
      { header: 'Status', key: 'status', width: 12 },
      { header: 'Onboarding Status', key: 'onboardingStatus', width: 18 },
      { header: 'Created At', key: 'createdAt', width: 20 },
    ];
    suppliers.forEach((supplier) => {
      suppliersSheet.addRow({
        name: supplier.name,
        slug: supplier.slug,
        email: supplier.email || '',
        status: supplier.status,
        onboardingStatus: supplier.onboardingStatus,
        createdAt: supplier.createdAt.toISOString(),
      });
    });

    // Generate buffer
    const buffer = await workbook.xlsx.writeBuffer();

    // Return as download
    return new NextResponse(buffer, {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="admin-analytics-${range}-${new Date().toISOString().split('T')[0]}.xlsx"`,
      },
    });
  } catch (error: any) {
    console.error('Export error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to export analytics' },
      { status: 500 }
    );
  }
}

