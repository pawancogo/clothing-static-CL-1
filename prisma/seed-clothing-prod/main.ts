/**
 * Main seed file for clothing production data
 * 
 * This file orchestrates the seeding process by importing and using
 * all the modular components.
 * 
 * Run with: npx tsx prisma/seed-clothing-prod/main.ts
 */

import { PrismaClient } from '@prisma/client';
import { CLOTHING_CATEGORIES_HIERARCHY } from './categories';
import { createAttributeDefinitions, createAttributeValues } from './attribute-definitions';
import {
  categoryAttributeMap,
  requiredAttributesByCategory,
  resolveAttributeKey,
  resolveSizeAttributeKey,
} from './category-mappings';
import type { CategoryDef } from './types';
import {
  COLOR_VALUES,
  SIZE_ALPHA_VALUES,
  SIZE_NUMERIC_VALUES,
  SHOE_SIZE_VALUES,
  MATERIAL_VALUES,
  PATTERN_VALUES,
} from './attribute-values';

import { seedHeroSlides } from '../seed-hero-slides-data';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding production-ready clothing data...');
  console.log('📋 Following Catalog Creation Sequence:');
  console.log('   1. ProductType');
  console.log('   2. Categories');
  console.log('   3. AttributeDefinitions');
  console.log('   4. AttributeValues');
  console.log('   5. CategoryAttributeDefinition');
  console.log('');

  // ============================================
  // STEP 1: Create or get Clothing Product Type
  // ============================================
  console.log('Step 1/5: Creating Clothing product type...');
  const clothingProductType = await prisma.productType.upsert({
    where: { key: 'clothing' },
    update: {
      name: 'Clothing',
      description: 'All types of clothing and apparel',
      isActive: true,
    },
    create: {
      key: 'clothing',
      name: 'Clothing',
      description: 'All types of clothing and apparel',
      isActive: true,
    },
  });

  // ============================================
  // STEP 2: Create Clothing Categories (Hierarchical)
  // ============================================
  console.log('Step 2/5: Creating hierarchical clothing categories...');

  // Clean up existing categories and any linked products for the clothing product type
  console.log('   Checking for existing clothing categories and products to reset...');
  const existingClothingCategories = await prisma.category.findMany({
    where: { productTypeId: clothingProductType.id },
    select: { id: true },
  });
  const categoryIds = existingClothingCategories.map((category) => category.id);

  if (categoryIds.length > 0) {
    console.log(`   Found ${categoryIds.length} existing categories. Deleting linked products...`);
    const deletedProducts = await prisma.product.deleteMany({
      where: {
        OR: [
          { categoryId: { in: categoryIds } },
          { productTypeId: clothingProductType.id },
        ],
      },
    });
    console.log(`   ✅ Deleted ${deletedProducts.count} products linked to clothing categories`);
  } else {
    console.log('   No existing clothing categories found, skipping product cleanup.');
  }

  console.log('   Deleting existing categories for clothing product type...');
  await prisma.categoryAttributeDefinition.deleteMany({
    where: {
      category: {
        productTypeId: clothingProductType.id,
      },
    },
  });
  await prisma.category.deleteMany({
    where: {
      productTypeId: clothingProductType.id,
    },
  });
  console.log('   ✅ Existing categories deleted');
  
  const categories: any[] = [];
  const categoryMap = new Map<string, any>(); // slug -> category for parent lookup
  
  // Helper function to create categories recursively
  async function createCategoryRecursive(
    catDef: CategoryDef,
    parentId: string | null,
    productTypeId: string,
    order: number = 0
  ): Promise<any> {
    const category = await prisma.category.upsert({
      where: { slug: catDef.slug },
      update: {
        name: catDef.name,
        description: catDef.description,
        parentId: parentId,
        productTypeId: productTypeId,
        order: catDef.order ?? order,
        isActive: true,
      },
      create: {
        name: catDef.name,
        slug: catDef.slug,
        description: catDef.description,
        parentId: parentId,
        productTypeId: productTypeId,
        order: catDef.order ?? order,
        isActive: true,
      },
    });
    
    categoryMap.set(catDef.slug, category);
    categories.push(category);
    
    // Create children recursively
    if (catDef.children && catDef.children.length > 0) {
      for (let i = 0; i < catDef.children.length; i++) {
        await createCategoryRecursive(catDef.children[i], category.id, productTypeId, i + 1);
      }
    }
    
    return category;
  }
  
  // Create all categories starting from root level
  for (let i = 0; i < CLOTHING_CATEGORIES_HIERARCHY.length; i++) {
    await createCategoryRecursive(CLOTHING_CATEGORIES_HIERARCHY[i], null, clothingProductType.id, i + 1);
  }
  
  console.log(`   ✅ Created ${categories.length} categories in hierarchical structure`);

  // ============================================
  // STEP 3: Create Attribute Definitions
  // ============================================
  const attributeDefs = await createAttributeDefinitions(prisma, clothingProductType.id);

  // ============================================
  // STEP 4: Create Attribute Values
  // ============================================
  await createAttributeValues(prisma, attributeDefs);

  // ============================================
  // STEP 5: Create Category-Attribute Mappings
  // ============================================
  console.log('Step 5/5: Creating category-attribute mappings...');
  
  // Only map attributes to leaf categories (level 3), not parent categories
  // Leaf categories are those that have no children (products are created at leaf level)
  for (const category of categories) {
    // Skip parent categories - only leaf categories get attribute mappings
    // A leaf category is one that doesn't have children
    const hasChildren = categories.some(c => c.parentId === category.id);
    if (hasChildren) {
      continue; // Skip parent categories
    }
    
    const attributeKeys =
      categoryAttributeMap[category.slug] ||
      (['color', 'size', 'material', 'pattern'] as any[]);
    const resolvedRequiredAttrs = (requiredAttributesByCategory[category.slug] || ['color', 'size'])
      .map((key) => resolveAttributeKey(category.slug, key, attributeDefs))
      .filter((key): key is keyof typeof attributeDefs => !!key);
    
    for (let i = 0; i < attributeKeys.length; i++) {
      const attrKey = attributeKeys[i];
      const resolvedAttrKey = resolveAttributeKey(category.slug, attrKey, attributeDefs);
      if (!resolvedAttrKey) {
        continue;
      }
      const attrDef = attributeDefs[resolvedAttrKey as keyof typeof attributeDefs];
      if (!attrDef) {
        continue;
      }
      
      // Determine if this attribute is required for this category
      const isRequired = resolvedRequiredAttrs.includes(resolvedAttrKey as keyof typeof attributeDefs);
      
      await prisma.categoryAttributeDefinition.upsert({
        where: {
          categoryId_attributeDefinitionId: {
            categoryId: category.id,
            attributeDefinitionId: attrDef.id,
          },
        },
        update: {
          isRequired: isRequired,
          order: i,
        },
        create: {
          categoryId: category.id,
          attributeDefinitionId: attrDef.id,
          isRequired: isRequired,
          order: i,
        },
      });
    }
  }

  console.log('');
  console.log('Step 6/6: Publishing default hero slides...');
  await seedHeroSlides(prisma);

  console.log('');
  console.log('✅ Production-ready clothing catalog data seeded successfully!');
  console.log('');
  console.log('📋 Catalog Creation Sequence Completed:');
  console.log('   ✅ Step 1: ProductType created');
  console.log('   ✅ Step 2: Categories created');
  console.log('   ✅ Step 3: AttributeDefinitions created');
  console.log('   ✅ Step 4: AttributeValues created');
  console.log('   ✅ Step 5: CategoryAttributeDefinitions created');
  console.log('   ✅ Step 6: Hero slides published');
  console.log('');
  console.log('📊 Summary:');
  console.log(`   Product Type: ${clothingProductType.name}`);
  console.log(`   Categories: ${categories.length} (comprehensive coverage of Men's, Women's, Kids, and Unisex)`);
  console.log(`   Attribute Definitions: ${Object.keys(attributeDefs).length}`);
  console.log(`   Color Values: ${COLOR_VALUES.length} (with hex codes)`);
  console.log(`   Size Alpha Values: ${SIZE_ALPHA_VALUES.length}`);
  console.log(`   Size Numeric Values: ${SIZE_NUMERIC_VALUES.length}`);
  console.log(`   Shoe Size Values: ${SHOE_SIZE_VALUES.length}`);
  console.log(`   Material Values: ${MATERIAL_VALUES.length}`);
  console.log(`   Pattern Values: ${PATTERN_VALUES.length}`);
  console.log(`   Category-Attribute Mappings: ${Object.keys(categoryAttributeMap).length} categories mapped`);
  console.log('');
}

main()
  .catch((e) => {
    // In build context, allow graceful failure (data might already exist)
    const isBuildContext = process.env.NODE_ENV === 'production' || process.env.VERCEL === '1';
    if (isBuildContext) {
      console.warn('⚠️  Seeding failed (continuing build):', e.message);
      process.exit(0); // Exit with 0 to allow build to continue
    } else {
      console.error('❌ Seeding failed:', e);
      process.exit(1);
    }
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

