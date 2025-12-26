/**
 * Zod schemas for validating sheet data
 */

import { z } from 'zod';

// Settings schema
export const SettingsSchema = z.object({
  siteTitle: z.string().optional().default('Clothing Store'),
  siteDescription: z.string().optional(), // For SEO metadata
  logo: z.string().url().optional(),
  contactEmail: z.string().email().optional(),
  contactPhone: z.string().optional(),
  address: z.string().optional(),
  subscriptionInfo: z.string().optional(),
  socialFacebook: z.string().url().optional(),
  socialInstagram: z.string().url().optional(),
  socialTwitter: z.string().url().optional(),
  socialYouTube: z.string().url().optional(),
  // Organization details for authenticity
  organizationName: z.string().optional(),
  registrationNumber: z.string().optional(),
  gstNumber: z.string().optional(),
  companyAddress: z.string().optional(),
  foundedYear: z.coerce.string().optional(),
  aboutUs: z.string().optional(),
});

export type Settings = z.infer<typeof SettingsSchema>;

// UI schema
export const UISchema = z.object({
  banners: z.array(z.object({
    id: z.string(),
    title: z.string(),
    description: z.string().optional(),
    image: z.string().url().optional(),
    link: z.string().optional(),
    active: z.boolean().default(true),
  })).default([]),
  hero: z.object({
    title: z.string().optional(),
    subtitle: z.string().optional(),
    image: z.string().url().optional(),
    ctaText: z.string().optional(),
    ctaLink: z.string().optional(),
  }).optional(),
  themeColors: z.object({
    primary: z.string().optional(),
    secondary: z.string().optional(),
    accent: z.string().optional(),
  }).optional(),
});

export type UI = z.infer<typeof UISchema>;

// Collection schema
export const CollectionSchema = z.object({
  slug: z.string(),
  title: z.string(),
  description: z.string().optional(),
  image: z.string().url().optional(),
  featured: z.boolean().default(false),
  order: z.number().default(0),
});

export type Collection = z.infer<typeof CollectionSchema>;

export const CollectionsSchema = z.array(CollectionSchema);

// Product schema
export const ProductSchema = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  description: z.string().optional(),
  price: z.number().positive(),
  compareAtPrice: z.number().positive().optional(),
  images: z.array(z.string().url()).default([]),
  collection: z.string(),
  inStock: z.boolean().default(true),
  stockQuantity: z.number().int().nonnegative().optional(),
  sku: z.string().optional(),
  tags: z.array(z.string()).default([]),
  featured: z.boolean().default(false),
  // Color: comma-separated values (array) - optional with default
  color: z.array(z.string()).optional().default([]),
  // Material: comma-separated values (array) - optional with default
  material: z.array(z.string()).optional().default([]),
  // Design: comma-separated values (array) - optional with default
  design: z.array(z.string()).optional().default([]),
  // Brand: single value (first value if multiple provided)
  brand: z.string().optional(),
});

export type Product = z.infer<typeof ProductSchema>;

export const ProductsSchema = z.array(ProductSchema);

// Promotion schema
export const PromotionSchema = z.object({
  code: z.string(),
  title: z.string(),
  description: z.string().optional(),
  discountType: z.enum(['percentage', 'fixed']),
  discountValue: z.number().nonnegative(), // Allow 0 for free shipping
  minPurchase: z.number().nonnegative().optional(),
  maxDiscount: z.number().nonnegative().optional(),
  validFrom: z.string().datetime().optional(),
  validUntil: z.string().datetime().optional(),
  active: z.boolean().default(true),
});

export type Promotion = z.infer<typeof PromotionSchema>;

export const PromotionsSchema = z.array(PromotionSchema);

// Testimonial schema
export const TestimonialSchema = z.object({
  id: z.string(),
  name: z.string(),
  rating: z.number().int().min(1).max(5),
  feedback: z.string(),
  location: z.string().optional(),
  image: z.string().url().optional(),
  active: z.boolean().default(true),
  order: z.number().default(0),
});

export type Testimonial = z.infer<typeof TestimonialSchema>;

export const TestimonialsSchema = z.array(TestimonialSchema);

// Helper function to parse sheet data
export function parseSheetData<T>(
  data: unknown,
  schema: z.ZodSchema<T>,
  sheetName: string
): T {
  try {
    return schema.parse(data);
  } catch (error) {
    if (error instanceof z.ZodError) {
      const message = `Invalid data in sheet "${sheetName}": ${error.issues
        .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
        .join(', ')}`;

      // Surface as warning instead of error so expected validation issues don't flood the console
      console.warn(`Validation warning for sheet "${sheetName}":`, error.issues);
      throw new Error(message);
    }
    throw error;
  }
}

