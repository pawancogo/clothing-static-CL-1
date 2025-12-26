/**
 * Hero Slides Seed Data
 * Seeds default hero slides for the homepage carousel
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const DEFAULT_HERO_SLIDES = [
  {
    title: 'Discover Authentic',
    subtitle: 'Indian Clothing',
    description:
      'Traditional elegance meets modern style. Premium quality clothing for every occasion.',
    imageUrl: 'https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?w=1920&h=1080&fit=crop',
    linkUrl: '/products',
    buttonText: 'Shop Now',
    order: 0,
    overlay: true,
    isActive: true,
  },
  {
    title: 'New Arrivals',
    subtitle: 'Latest Fashion Trends',
    description: 'Explore our newest collection of trendy and stylish clothing.',
    imageUrl: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1920&h=1080&fit=crop',
    linkUrl: '/products?sort=created_desc',
    buttonText: 'Explore Now',
    order: 1,
    overlay: true,
    isActive: true,
  },
  {
    title: 'Special Offers',
    subtitle: 'Limited Time Deals',
    description: "Don't miss out on our exclusive discounts and special offers.",
    imageUrl: 'https://images.unsplash.com/photo-1445205170230-053b83016050?w=1920&h=1080&fit=crop',
    linkUrl: '/products?sort=price_asc',
    buttonText: 'Shop Deals',
    order: 2,
    overlay: true,
    isActive: true,
  },
];

export async function seedHeroSlides(prismaClient: PrismaClient = prisma) {
  console.log('🌄 Seeding hero slides...');

  // Check if hero slides already exist
  const existingSlides = await prismaClient.heroSlide.findMany();
  
  if (existingSlides.length > 0) {
    console.log(`   ⚠️  ${existingSlides.length} hero slide(s) already exist. Skipping seed.`);
    return;
  }

  // Get the first admin user to set as creator (if exists)
  const adminUser = await prismaClient.user.findFirst({
    where: {
      organizationUsers: {
        some: {
          role: {
            slug: 'admin',
          },
        },
      },
    },
  });

  const createdSlides = [];

  for (const slideData of DEFAULT_HERO_SLIDES) {
    const slide = await prismaClient.heroSlide.create({
      data: {
        title: slideData.title,
        subtitle: slideData.subtitle,
        description: slideData.description,
        imageUrl: slideData.imageUrl,
        linkUrl: slideData.linkUrl,
        buttonText: slideData.buttonText,
        order: slideData.order,
        overlay: slideData.overlay,
        isActive: slideData.isActive,
        createdById: adminUser?.id || null,
        updatedById: adminUser?.id || null,
      },
    });

    createdSlides.push(slide);
    console.log(`   ✅ Created hero slide: "${slide.title}"`);
  }

  console.log(`   ✨ Successfully seeded ${createdSlides.length} hero slide(s)`);
  return createdSlides;
}

// Run if called directly
if (require.main === module) {
  seedHeroSlides()
    .then(() => {
      console.log('✅ Hero slides seeding completed');
      process.exit(0);
    })
    .catch((error) => {
      // In build context, allow graceful failure (data might already exist)
      const isBuildContext = process.env.NODE_ENV === 'production' || process.env.VERCEL === '1';
      if (isBuildContext) {
        console.warn('⚠️  Hero slides seeding failed (continuing build):', error.message);
        process.exit(0); // Exit with 0 to allow build to continue
      } else {
        console.error('❌ Error seeding hero slides:', error);
        process.exit(1);
      }
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}

