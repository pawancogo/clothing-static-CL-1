/**
 * Category attribute mappings and size resolution logic
 */

export type AttributeKey = 'color' | 'size' | 'material' | 'pattern' | 'print' | 'fit' | 'sleeveLength' | 'neckType' | 'length' | 'waistType';

// Categories that use numeric sizes (waist sizes for bottoms)
export const numericSizeCategorySlugs = new Set<string>([
  'men-jeans',
  'men-trousers',
  'men-chinos',
  'men-shorts',
  'men-track-pants',
  'men-cargo-pants',
  'men-formal-trousers',
  'men-casual-trousers',
  'men-athletic-shorts',
  'women-jeans',
  'women-trousers',
  'women-skirts',
  'women-leggings',
  'women-shorts',
  'women-capris',
  'women-palazzo',
  'women-palazzo-sets',
  'women-formal-trousers',
  'women-casual-trousers',
  'women-athletic-shorts',
  'women-yoga-pants',
  'track-pants',
  'cargo-pants',
  'unisex-track-pants',
  'unisex-cargo-pants',
  'kids-boys-jeans',
  'kids-boys-shorts',
  'kids-boys-track-pants',
  'kids-boys-athletic-shorts',
  'kids-girls-leggings',
  'kids-girls-skirts',
  'kids-girls-shorts',
  'kids-girls-track-pants',
  'kids-girls-athletic-shorts',
]);

// Categories that use shoe sizes
export const footwearSizeCategorySlugs = new Set<string>([
  'men-formal-shoes',
  'men-casual-shoes',
  'men-sports-shoes',
  'men-sandals',
  'men-slippers',
  'men-ethnic-footwear',
  'women-formal-shoes',
  'women-casual-shoes',
  'women-sports-shoes',
  'women-sandals',
  'women-slippers',
  'women-heels',
  'women-flats',
  'women-ethnic-footwear',
  'kids-formal-shoes',
  'kids-casual-shoes',
  'kids-sports-shoes',
  'kids-sandals',
  'kids-slippers',
  'kids-ethnic-footwear',
]);

// Categories that don't have size (one-size items)
export const noSizeCategorySlugs = new Set<string>([
  'women-saree',
  'men-dhoti',
  'unisex-shawls',
  'unisex-dupattas',
  'unisex-stoles',
  'women-shawls',
  'women-dupattas',
  'women-stoles',
  'women-scarves',
  'shawls',
  'dupattas',
  'stoles',
  'men-belts',
  'men-wallets',
  'men-ties',
  'men-socks',
  'women-handbags',
  'women-belts',
  'women-jewellery',
  'women-socks',
  'kids-caps-hats',
  'kids-bags',
  'kids-socks',
  'kids-hair-accessories',
]);

export function resolveSizeAttributeKey(slug: string): 'sizeAlpha' | 'sizeNumeric' | 'shoeSize' | null {
  if (noSizeCategorySlugs.has(slug)) {
    return null;
  }
  if (footwearSizeCategorySlugs.has(slug)) {
    return 'shoeSize';
  }
  if (numericSizeCategorySlugs.has(slug)) {
    return 'sizeNumeric';
  }
  return 'sizeAlpha';
}

export function resolveAttributeKey(
  slug: string,
  key: AttributeKey,
  attributeDefs: Record<string, any>
): string | null {
  if (key === 'size') {
    const resolved = resolveSizeAttributeKey(slug);
    return resolved;
  }
  // Map attribute keys to their corresponding attribute definition keys
  const keyMap: Record<string, string> = {
    'color': 'color',
    'material': 'material',
    'pattern': 'pattern',
    'print': 'print',
    'fit': 'fit',
    'sleeveLength': 'sleeveLength',
    'neckType': 'neckType',
    'length': 'length',
    'waistType': 'waistType',
  };
  return keyMap[key] || key;
}

// Category-specific attribute mappings (using camelCase keys from attributeDefs object)
// Only leaf categories (level 3) get attribute mappings, not parent categories
export const categoryAttributeMap: Record<string, AttributeKey[]> = {
  // ========== MEN'S FORMAL WEAR (Level 3) ==========
  'men-formal-shirts': ['color', 'size', 'material', 'pattern', 'fit', 'sleeveLength', 'neckType'],
  'men-formal-trousers': ['color', 'size', 'material', 'pattern', 'fit', 'waistType'],
  'men-suits': ['color', 'size', 'material', 'pattern', 'fit'],
  'men-blazers': ['color', 'size', 'material', 'pattern', 'fit'],
  'men-waistcoats': ['color', 'size', 'material', 'pattern', 'fit'],
  'men-formal-coats': ['color', 'size', 'material', 'pattern', 'fit'],
  
  // ========== MEN'S CASUAL WEAR (Level 3) ==========
  'men-tshirts': ['color', 'size', 'material', 'pattern', 'print', 'fit', 'sleeveLength', 'neckType'],
  'men-polo-shirts': ['color', 'size', 'material', 'pattern', 'print', 'fit', 'sleeveLength', 'neckType'],
  'men-casual-shirts': ['color', 'size', 'material', 'pattern', 'print', 'fit', 'sleeveLength', 'neckType'],
  'men-jeans': ['color', 'size', 'material', 'pattern', 'fit', 'waistType'],
  'men-casual-trousers': ['color', 'size', 'material', 'pattern', 'fit', 'waistType'],
  'men-chinos': ['color', 'size', 'material', 'pattern', 'fit', 'waistType'],
  'men-shorts': ['color', 'size', 'material', 'pattern', 'fit', 'waistType'],
  'men-cargo-pants': ['color', 'size', 'material', 'pattern', 'fit', 'waistType'],
  
  // ========== MEN'S SPORTS & ACTIVE WEAR (Level 3) ==========
  'men-sports-tshirts': ['color', 'size', 'material', 'pattern', 'print', 'fit', 'sleeveLength'],
  'men-sports-jerseys': ['color', 'size', 'material', 'pattern', 'print', 'fit', 'sleeveLength'],
  'men-track-pants': ['color', 'size', 'material', 'pattern', 'fit', 'waistType'],
  'men-athletic-shorts': ['color', 'size', 'material', 'pattern', 'fit', 'waistType'],
  'men-sports-jackets': ['color', 'size', 'material', 'pattern', 'fit'],
  'men-sweatshirts': ['color', 'size', 'material', 'pattern', 'print', 'fit', 'sleeveLength'],
  'men-hoodies': ['color', 'size', 'material', 'pattern', 'print', 'fit', 'sleeveLength'],
  
  // ========== MEN'S OUTERWEAR (Level 3) ==========
  'men-jackets': ['color', 'size', 'material', 'pattern', 'fit'],
  'men-sweaters': ['color', 'size', 'material', 'pattern', 'fit', 'sleeveLength'],
  'men-coats': ['color', 'size', 'material', 'pattern', 'fit'],
  'men-windcheaters': ['color', 'size', 'material', 'pattern', 'fit'],
  
  // ========== MEN'S ETHNIC (Level 3) ==========
  'men-kurta': ['color', 'size', 'material', 'pattern', 'fit', 'sleeveLength', 'neckType', 'length'],
  'men-kurta-sets': ['color', 'size', 'material', 'pattern', 'fit', 'sleeveLength', 'neckType', 'length'],
  'men-sherwani': ['color', 'size', 'material', 'pattern', 'fit', 'length'],
  'men-pathani-suit': ['color', 'size', 'material', 'pattern', 'fit', 'length'],
  'men-nehru-jacket': ['color', 'size', 'material', 'pattern', 'fit'],
  'men-dhoti': ['color', 'material', 'pattern'], // Dhoti usually doesn't have size
  'men-ethnic-sets': ['color', 'size', 'material', 'pattern', 'fit', 'length'],
  
  // ========== MEN'S INNERWEAR & SLEEPWEAR (Level 3) ==========
  'men-undergarments': ['color', 'size', 'material'], // No pattern for undergarments
  'men-vests': ['color', 'size', 'material'], // No pattern for vests
  'men-nightwear': ['color', 'size', 'material', 'pattern'],
  'men-thermal-wear': ['color', 'size', 'material'],
  
  // ========== MEN'S FOOTWEAR (Level 3) ==========
  'men-formal-shoes': ['color', 'size', 'material'],
  'men-casual-shoes': ['color', 'size', 'material'],
  'men-sports-shoes': ['color', 'size', 'material'],
  'men-sandals': ['color', 'size', 'material'],
  'men-slippers': ['color', 'size', 'material'],
  'men-ethnic-footwear': ['color', 'size', 'material'],
  
  // ========== MEN'S ACCESSORIES (Level 3) ==========
  'men-belts': ['color', 'material'],
  'men-wallets': ['color', 'material'],
  'men-caps-hats': ['color', 'material', 'pattern'],
  'men-sunglasses': ['color', 'material'],
  'men-ties': ['color', 'material', 'pattern'],
  'men-socks': ['color', 'material', 'pattern'],
  
  // ========== WOMEN'S FORMAL WEAR (Level 3) ==========
  'women-formal-dresses': ['color', 'size', 'material', 'pattern', 'fit', 'sleeveLength', 'neckType', 'length'],
  'women-formal-blouses': ['color', 'size', 'material', 'pattern', 'fit', 'sleeveLength', 'neckType'],
  'women-formal-trousers': ['color', 'size', 'material', 'pattern', 'fit', 'waistType'],
  'women-formal-skirts': ['color', 'size', 'material', 'pattern', 'fit', 'length', 'waistType'],
  'women-blazers': ['color', 'size', 'material', 'pattern', 'fit'],
  'women-formal-coats': ['color', 'size', 'material', 'pattern', 'fit'],
  
  // ========== WOMEN'S CASUAL WEAR (Level 3) ==========
  'women-tops': ['color', 'size', 'material', 'pattern', 'print', 'fit', 'sleeveLength', 'neckType'],
  'women-tshirts': ['color', 'size', 'material', 'pattern', 'print', 'fit', 'sleeveLength', 'neckType'],
  'women-casual-dresses': ['color', 'size', 'material', 'pattern', 'print', 'fit', 'sleeveLength', 'neckType', 'length'],
  'women-jeans': ['color', 'size', 'material', 'pattern', 'fit', 'waistType'],
  'women-casual-trousers': ['color', 'size', 'material', 'pattern', 'fit', 'waistType'],
  'women-skirts': ['color', 'size', 'material', 'pattern', 'fit', 'length', 'waistType'],
  'women-leggings': ['color', 'size', 'material', 'pattern', 'fit', 'waistType'],
  'women-shorts': ['color', 'size', 'material', 'pattern', 'fit', 'waistType'],
  'women-capris': ['color', 'size', 'material', 'pattern', 'fit', 'waistType'],
  'women-crop-tops': ['color', 'size', 'material', 'pattern', 'print', 'fit', 'sleeveLength'],
  'women-tank-tops': ['color', 'size', 'material', 'pattern', 'print', 'fit', 'sleeveLength'],
  'women-tunics': ['color', 'size', 'material', 'pattern', 'print', 'fit', 'sleeveLength', 'length'],
  
  // ========== WOMEN'S SPORTS & ACTIVE WEAR (Level 3) ==========
  'women-sports-tops': ['color', 'size', 'material', 'pattern', 'print', 'fit', 'sleeveLength'],
  'women-sports-bras': ['color', 'size', 'material', 'fit'],
  'women-yoga-pants': ['color', 'size', 'material', 'pattern', 'fit', 'waistType'],
  'women-athletic-shorts': ['color', 'size', 'material', 'pattern', 'fit', 'waistType'],
  'women-track-pants': ['color', 'size', 'material', 'pattern', 'fit', 'waistType'],
  'women-sports-jackets': ['color', 'size', 'material', 'pattern', 'fit'],
  
  // ========== WOMEN'S DRESSES & JUMPSUITS (Level 3) ==========
  'women-dresses': ['color', 'size', 'material', 'pattern', 'print', 'fit', 'sleeveLength', 'neckType', 'length'],
  'women-jumpsuits': ['color', 'size', 'material', 'pattern', 'print', 'fit', 'sleeveLength', 'length'],
  'women-rompers': ['color', 'size', 'material', 'pattern', 'print', 'fit', 'sleeveLength', 'length'],
  'women-coords': ['color', 'size', 'material', 'pattern', 'print', 'fit', 'sleeveLength', 'length'],
  
  // ========== WOMEN'S OUTERWEAR (Level 3) ==========
  'women-jackets': ['color', 'size', 'material', 'pattern', 'fit'],
  'women-sweatshirts': ['color', 'size', 'material', 'pattern', 'print', 'fit', 'sleeveLength'],
  'women-hoodies': ['color', 'size', 'material', 'pattern', 'print', 'fit', 'sleeveLength'],
  'women-sweaters': ['color', 'size', 'material', 'pattern', 'fit', 'sleeveLength'],
  'women-coats': ['color', 'size', 'material', 'pattern', 'fit'],
  'women-shawls': ['color', 'material', 'pattern'],
  
  // ========== WOMEN'S ETHNIC (Level 3) ==========
  'women-kurti': ['color', 'size', 'material', 'pattern', 'fit', 'sleeveLength', 'neckType', 'length'],
  'women-kurti-sets': ['color', 'size', 'material', 'pattern', 'fit', 'sleeveLength', 'neckType', 'length'],
  'women-saree': ['color', 'material', 'pattern'], // Saree doesn't have size (usually one size/free size)
  'women-lehenga': ['color', 'size', 'material', 'pattern', 'length'],
  'women-lehenga-choli': ['color', 'size', 'material', 'pattern', 'length'],
  'women-salwar-suit': ['color', 'size', 'material', 'pattern', 'fit'],
  'women-anarkali': ['color', 'size', 'material', 'pattern', 'fit', 'length'],
  'women-palazzo': ['color', 'size', 'material', 'pattern', 'fit', 'length'],
  'women-palazzo-sets': ['color', 'size', 'material', 'pattern', 'fit', 'length'],
  'women-churidar': ['color', 'size', 'material', 'pattern', 'fit'],
  'women-gown': ['color', 'size', 'material', 'pattern', 'fit', 'length'],
  'women-ethnic-sets': ['color', 'size', 'material', 'pattern', 'fit', 'length'],
  
  // ========== WOMEN'S INNERWEAR & SLEEPWEAR (Level 3) ==========
  'women-lingerie': ['color', 'size', 'material'], // No pattern for lingerie
  'women-nightwear': ['color', 'size', 'material', 'pattern'],
  'women-nighties': ['color', 'size', 'material', 'pattern', 'length'],
  'women-thermal-wear': ['color', 'size', 'material'],
  
  // ========== WOMEN'S FOOTWEAR (Level 3) ==========
  'women-formal-shoes': ['color', 'size', 'material'],
  'women-casual-shoes': ['color', 'size', 'material'],
  'women-sports-shoes': ['color', 'size', 'material'],
  'women-sandals': ['color', 'size', 'material'],
  'women-slippers': ['color', 'size', 'material'],
  'women-heels': ['color', 'size', 'material'],
  'women-flats': ['color', 'size', 'material'],
  'women-ethnic-footwear': ['color', 'size', 'material'],
  
  // ========== WOMEN'S ACCESSORIES (Level 3) ==========
  'women-handbags': ['color', 'material'],
  'women-belts': ['color', 'material'],
  'women-jewellery': ['color', 'material'],
  'women-sunglasses': ['color', 'material'],
  'women-scarves': ['color', 'material', 'pattern'],
  'women-dupattas': ['color', 'material', 'pattern'],
  'women-stoles': ['color', 'material', 'pattern'],
  'women-socks': ['color', 'material', 'pattern'],
  
  // ========== KIDS - BOYS FORMAL (Level 3) ==========
  'kids-boys-formal-shirts': ['color', 'size', 'material', 'pattern', 'fit', 'sleeveLength', 'neckType'],
  'kids-boys-formal-trousers': ['color', 'size', 'material', 'pattern', 'fit', 'waistType'],
  'kids-boys-blazers': ['color', 'size', 'material', 'pattern', 'fit'],
  
  // ========== KIDS - BOYS CASUAL (Level 3) ==========
  'kids-boys-tshirts': ['color', 'size', 'material', 'pattern', 'print', 'fit', 'sleeveLength', 'neckType'],
  'kids-boys-jeans': ['color', 'size', 'material', 'pattern', 'fit', 'waistType'],
  'kids-boys-shorts': ['color', 'size', 'material', 'pattern', 'fit', 'waistType'],
  'kids-boys-casual-shirts': ['color', 'size', 'material', 'pattern', 'print', 'fit', 'sleeveLength', 'neckType'],
  
  // ========== KIDS - BOYS SPORTS (Level 3) ==========
  'kids-boys-sports-tshirts': ['color', 'size', 'material', 'pattern', 'print', 'fit', 'sleeveLength'],
  'kids-boys-track-pants': ['color', 'size', 'material', 'pattern', 'fit', 'waistType'],
  'kids-boys-athletic-shorts': ['color', 'size', 'material', 'pattern', 'fit', 'waistType'],
  
  // ========== KIDS - BOYS ETHNIC (Level 3) ==========
  'kids-boys-kurta': ['color', 'size', 'material', 'pattern', 'fit', 'sleeveLength', 'neckType', 'length'],
  'kids-boys-kurta-sets': ['color', 'size', 'material', 'pattern', 'fit', 'sleeveLength', 'neckType', 'length'],
  'kids-boys-ethnic-sets': ['color', 'size', 'material', 'pattern', 'fit', 'length'],
  
  // ========== KIDS - GIRLS FORMAL (Level 3) ==========
  'kids-girls-formal-dresses': ['color', 'size', 'material', 'pattern', 'fit', 'sleeveLength', 'neckType', 'length'],
  'kids-girls-formal-tops': ['color', 'size', 'material', 'pattern', 'fit', 'sleeveLength', 'neckType'],
  'kids-girls-formal-skirts': ['color', 'size', 'material', 'pattern', 'fit', 'length', 'waistType'],
  
  // ========== KIDS - GIRLS CASUAL (Level 3) ==========
  'kids-girls-dresses': ['color', 'size', 'material', 'pattern', 'print', 'fit', 'sleeveLength', 'neckType', 'length'],
  'kids-girls-tops': ['color', 'size', 'material', 'pattern', 'print', 'fit', 'sleeveLength', 'neckType'],
  'kids-girls-tshirts': ['color', 'size', 'material', 'pattern', 'print', 'fit', 'sleeveLength', 'neckType'],
  'kids-girls-leggings': ['color', 'size', 'material', 'pattern', 'fit', 'waistType'],
  'kids-girls-skirts': ['color', 'size', 'material', 'pattern', 'fit', 'length', 'waistType'],
  'kids-girls-shorts': ['color', 'size', 'material', 'pattern', 'fit', 'waistType'],
  
  // ========== KIDS - GIRLS SPORTS (Level 3) ==========
  'kids-girls-sports-tops': ['color', 'size', 'material', 'pattern', 'print', 'fit', 'sleeveLength'],
  'kids-girls-track-pants': ['color', 'size', 'material', 'pattern', 'fit', 'waistType'],
  'kids-girls-athletic-shorts': ['color', 'size', 'material', 'pattern', 'fit', 'waistType'],
  
  // ========== KIDS - GIRLS ETHNIC (Level 3) ==========
  'kids-girls-kurti': ['color', 'size', 'material', 'pattern', 'fit', 'sleeveLength', 'neckType', 'length'],
  'kids-girls-kurti-sets': ['color', 'size', 'material', 'pattern', 'fit', 'sleeveLength', 'neckType', 'length'],
  'kids-girls-lehenga': ['color', 'size', 'material', 'pattern', 'length'],
  'kids-girls-salwar-suit': ['color', 'size', 'material', 'pattern', 'fit'],
  'kids-girls-ethnic-sets': ['color', 'size', 'material', 'pattern', 'fit', 'length'],
  
  // ========== KIDS - UNISEX INFANTS (Level 3) ==========
  'kids-onesies': ['color', 'size', 'material', 'pattern'],
  'kids-rompers': ['color', 'size', 'material', 'pattern'],
  'kids-bodysuits': ['color', 'size', 'material', 'pattern'],
  
  // ========== KIDS - OUTERWEAR (Level 3) ==========
  'kids-jackets': ['color', 'size', 'material', 'pattern', 'fit'],
  'kids-sweaters': ['color', 'size', 'material', 'pattern', 'fit', 'sleeveLength'],
  'kids-hoodies': ['color', 'size', 'material', 'pattern', 'print', 'fit', 'sleeveLength'],
  
  // ========== KIDS - INNERWEAR & SLEEPWEAR (Level 3) ==========
  'kids-undergarments': ['color', 'size', 'material'],
  'kids-nightwear': ['color', 'size', 'material', 'pattern'],
  'kids-thermal-wear': ['color', 'size', 'material'],
  
  // ========== KIDS - FOOTWEAR (Level 3) ==========
  'kids-formal-shoes': ['color', 'size', 'material'],
  'kids-casual-shoes': ['color', 'size', 'material'],
  'kids-sports-shoes': ['color', 'size', 'material'],
  'kids-sandals': ['color', 'size', 'material'],
  'kids-slippers': ['color', 'size', 'material'],
  'kids-ethnic-footwear': ['color', 'size', 'material'],
  
  // ========== KIDS - ACCESSORIES (Level 3) ==========
  'kids-caps-hats': ['color', 'material', 'pattern'],
  'kids-bags': ['color', 'material'],
  'kids-socks': ['color', 'material', 'pattern'],
  'kids-hair-accessories': ['color', 'material'],
  
  // ========== UNISEX ==========
  'unisex-hoodies': ['color', 'size', 'material', 'pattern', 'print', 'fit', 'sleeveLength'],
  'unisex-sweaters': ['color', 'size', 'material', 'pattern', 'fit', 'sleeveLength'],
  'unisex-track-pants': ['color', 'size', 'material', 'pattern', 'print', 'fit', 'waistType'],
  'unisex-cargo-pants': ['color', 'size', 'material', 'pattern', 'print', 'fit', 'waistType'],
  'unisex-shawls': ['color', 'material', 'pattern'], // No size for shawls
  'unisex-dupattas': ['color', 'material', 'pattern'], // No size for dupattas
  'unisex-stoles': ['color', 'material', 'pattern'], // No size for stoles
};

// Define which attributes are required for which categories
export const requiredAttributesByCategory: Record<string, AttributeKey[]> = {
  // Categories where size is NOT required (usually one-size items)
  'women-saree': ['color'], // Saree doesn't have size
  'men-dhoti': ['color'], // Dhoti usually doesn't have size
  'unisex-shawls': ['color'], // Shawls don't have size
  'unisex-dupattas': ['color'], // Dupattas don't have size
  'unisex-stoles': ['color'], // Stoles don't have size
  'women-shawls': ['color'],
  'women-dupattas': ['color'],
  'women-stoles': ['color'],
  'women-scarves': ['color'],
  // Accessories don't have size
  'men-belts': ['color'],
  'men-wallets': ['color'],
  'men-caps-hats': ['color'],
  'men-sunglasses': ['color'],
  'men-ties': ['color'],
  'men-socks': ['color'],
  'women-handbags': ['color'],
  'women-belts': ['color'],
  'women-jewellery': ['color'],
  'women-sunglasses': ['color'],
  'women-socks': ['color'],
  'kids-caps-hats': ['color'],
  'kids-bags': ['color'],
  'kids-socks': ['color'],
  'kids-hair-accessories': ['color'],
};

