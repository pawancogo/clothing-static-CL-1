/**
 * Generate a products-all.json file for client-side search
 * This runs at build time
 */

import { writeFileSync, existsSync, mkdirSync } from 'fs';
import { join } from 'path';
import { PrismaClient } from '@prisma/client';

/**
 * Generate products-all.json for client-side search
 * This runs after build to create a searchable product index
 */
async function main() {
  const prisma = new PrismaClient();
  
  try {
    console.log('Generating search data...');
    
    // Check if database tables exist before trying to generate data
    try {
      await prisma.$queryRaw`SELECT 1 FROM product_types LIMIT 1`;
    } catch (error: any) {
      if (error.message?.includes('does not exist') || error.message?.includes('relation')) {
        console.warn('⚠️  Database tables not found - migrations may not have run during build');
        console.warn('⚠️  Skipping search data generation (this is OK if migrations/seeding failed)');
        return;
      }
      throw error;
    }
    
    // Get products directly from database
    const products = await prisma.product.findMany({
      where: {
        isActive: true,
        deletedAt: null,
      },
      include: {
        images: {
          where: { isPrimary: true },
          take: 1,
        },
        category: {
          select: { slug: true },
        },
      },
      take: 1000, // Limit for performance
    });
    
    // Create minimal product data for search
    const searchData = products.map((product) => ({
      id: product.id,
      slug: product.slug,
      name: product.name,
      description: product.description || product.shortDescription || '',
      price: product.minPrice,
      collection: product.category?.slug || '',
      images: product.images.map(img => img.url) || [],
    }));

    const publicDir = join(process.cwd(), 'public');
    const dataDir = join(publicDir, 'data');
    
    // Ensure directory exists
    if (!existsSync(dataDir)) {
      mkdirSync(dataDir, { recursive: true });
    }
    
    // Write products data for client-side search
    writeFileSync(
      join(dataDir, 'products-all.json'),
      JSON.stringify(searchData, null, 2)
    );
    console.log(`✓ Generated products-all.json for search (${searchData.length} products)`);
    
    console.log('✓ All data files generated successfully');
  } catch (error) {
    console.warn('⚠️  Could not generate search data (this is OK in development):', error instanceof Error ? error.message : error);
    // Don't fail the build if this fails - it's optional
  } finally {
    await prisma.$disconnect();
  }
}

main();

