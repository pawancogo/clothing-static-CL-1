import { z } from 'zod';

export const heroSlideSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  subtitle: z.string().optional().nullable(),
  description: z.string().optional().nullable(),
  imageUrl: z.string().min(1, 'Image URL is required'),
  linkUrl: z
    .string()
    .optional()
    .nullable()
    .refine(
      (value) => !value || value.startsWith('http') || value.startsWith('/'),
      'Link must be an absolute URL or internal path'
    ),
  buttonText: z.string().optional().nullable(),
  order: z.number().int().min(0).optional(),
  overlay: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

export const heroSlideUpdateSchema = heroSlideSchema.partial();

