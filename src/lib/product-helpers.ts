/**
 * Product helper utilities
 */

export interface ProductPrice {
  min: number;
  max: number;
  currency?: string;
}

export interface ProductVariant {
  id: string;
  price: number;
  base_price?: number;
  compare_price?: number | null;
  currency?: string;
  in_stock: boolean;
  available_quantity: number;
  attributes: Record<string, string>;
}

/**
 * Calculate discount percentage
 */
export function calculateDiscountPercent(
  comparePrice: number | null | undefined,
  currentPrice: number
): number {
  if (!comparePrice || comparePrice <= currentPrice) return 0;
  return Math.round(((comparePrice - currentPrice) / comparePrice) * 100);
}

/**
 * Format price with currency
 */
export function formatPrice(
  price: number,
  currency: string = 'INR'
): string {
  const formatter = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  });
  return formatter.format(price);
}

/**
 * Format price range
 */
export function formatPriceRange(
  price: ProductPrice
): string {
  if (price.min === price.max) {
    return formatPrice(price.min, price.currency);
  }
  return `${formatPrice(price.min, price.currency)} - ${formatPrice(price.max, price.currency)}`;
}

/**
 * Check if product is in stock
 */
export function isProductInStock(variants: ProductVariant[]): boolean {
  return variants.some(v => v.in_stock && v.available_quantity > 0);
}

/**
 * Get lowest price variant
 */
export function getLowestPriceVariant(variants: ProductVariant[]): ProductVariant | null {
  if (variants.length === 0) return null;
  return variants.reduce((lowest, current) => 
    current.price < lowest.price ? current : lowest
  );
}

/**
 * Get highest price variant
 */
export function getHighestPriceVariant(variants: ProductVariant[]): ProductVariant | null {
  if (variants.length === 0) return null;
  return variants.reduce((highest, current) => 
    current.price > highest.price ? current : highest
  );
}

/**
 * Find variant by attributes
 */
export function findVariantByAttributes(
  variants: ProductVariant[],
  attributes: Record<string, string>
): ProductVariant | null {
  return variants.find(variant => {
    return Object.keys(attributes).every(
      key => variant.attributes[key] === attributes[key]
    );
  }) || null;
}

/**
 * Get available attribute values
 */
export function getAvailableAttributeValues(
  variants: ProductVariant[],
  attributeKey: string
): string[] {
  const values = new Set<string>();
  variants.forEach(variant => {
    const value = variant.attributes[attributeKey];
    if (value) values.add(value);
  });
  return Array.from(values).sort();
}

/**
 * Check if variant combination is available
 */
export function isVariantCombinationAvailable(
  variants: ProductVariant[],
  attributes: Record<string, string>
): boolean {
  const variant = findVariantByAttributes(variants, attributes);
  return variant ? variant.in_stock : false;
}

