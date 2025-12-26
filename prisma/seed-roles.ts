/**
 * Roles Seed Script
 * 
 * Seeds all system roles (admin and supplier roles)
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const ADMIN_ROLES = [
  {
    slug: 'Superadmin',
    name: 'Super Admin',
    description: 'Full platform access across every module',
    isSystem: true,
  },
  {
    slug: 'admin-ops',
    name: 'Operations Admin',
    description: 'Manage catalog, orders, returns, and suppliers',
    isSystem: true,
  },
  {
    slug: 'admin-support',
    name: 'Support Admin',
    description: 'Handle support tickets and customer escalations',
    isSystem: true,
  },
  {
    slug: 'admin-finance',
    name: 'Finance Admin',
    description: 'Manage payouts, invoices, and financial data',
    isSystem: true,
  },
  {
    slug: 'admin-readonly',
    name: 'Read-only Admin',
    description: 'View dashboards and reports without edit access',
    isSystem: true,
  },
];

const SUPPLIER_ROLES = [
  {
    slug: 'supplier-owner',
    name: 'Supplier Owner',
    description: 'Full access to supplier organization',
    isSystem: true,
  },
  {
    slug: 'catalog-manager',
    name: 'Catalog Manager',
    description: 'Manage products and catalog',
    isSystem: true,
  },
  {
    slug: 'order-manager',
    name: 'Order Manager',
    description: 'Manage orders and fulfillment',
    isSystem: true,
  },
  {
    slug: 'support-manager',
    name: 'Support Manager',
    description: 'Handle customer support and returns',
    isSystem: true,
  },
  {
    slug: 'finance-manager',
    name: 'Finance Manager',
    description: 'Manage finances and payouts',
    isSystem: true,
  },
];

async function seedRoles() {
  try {
    console.log('🌱 Seeding system roles...');

    // Seed admin roles
    console.log('📋 Seeding admin roles...');
    for (const role of ADMIN_ROLES) {
      await prisma.role.upsert({
        where: { slug: role.slug },
        update: {
          name: role.name,
          description: role.description,
          isSystem: role.isSystem,
        },
        create: {
          slug: role.slug,
          name: role.name,
          description: role.description,
          isSystem: role.isSystem,
        },
      });
      console.log(`   ✅ ${role.name}`);
    }

    // Seed supplier roles
    console.log('📋 Seeding supplier roles...');
    for (const role of SUPPLIER_ROLES) {
      await prisma.role.upsert({
        where: { slug: role.slug },
        update: {
          name: role.name,
          description: role.description,
          isSystem: role.isSystem,
        },
        create: {
          slug: role.slug,
          name: role.name,
          description: role.description,
          isSystem: role.isSystem,
        },
      });
      console.log(`   ✅ ${role.name}`);
    }

    console.log(`✅ Seeded ${ADMIN_ROLES.length + SUPPLIER_ROLES.length} roles`);
  } catch (error: any) {
    console.error('❌ Error seeding roles:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run if called directly
if (require.main === module) {
  seedRoles()
    .then(() => {
      console.log('✨ Roles seed completed!');
      process.exit(0);
    })
    .catch((error) => {
      const isBuildContext = process.env.NODE_ENV === 'production' || process.env.VERCEL === '1';
      if (isBuildContext) {
        console.warn('⚠️  Roles seed failed (continuing build):', error.message);
        process.exit(0);
      } else {
        console.error('💥 Roles seed failed:', error);
        process.exit(1);
      }
    });
}

export { seedRoles };

