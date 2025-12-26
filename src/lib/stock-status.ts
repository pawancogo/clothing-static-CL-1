/**
 * Stock Status Utility - Server-side only
 * 
 * Calculates relative stock indicators based on available quantity
 * This should NEVER be calculated on the client side for security
 */

export type StockStatus = {
  status: 'in_stock' | 'low_stock' | 'only_x_left' | 'out_of_stock';
  message: string;
  availableQuantity?: number; // Only included for 'only_x_left' status
};

export interface StockStatusConfig {
  lowStockThreshold: number; // Below this is "low stock"
  showExactCountThreshold: number; // Below this, show exact count
}

const DEFAULT_CONFIG: StockStatusConfig = {
  lowStockThreshold: 10,
  showExactCountThreshold: 10,
};

/**
 * Calculate stock status based on available quantity
 * @param availableQuantity - Available stock (stockQuantity - reservedQuantity)
 * @param config - Optional configuration for thresholds
 * @returns StockStatus object with status and message
 */
export function calculateStockStatus(
  availableQuantity: number,
  config: StockStatusConfig = DEFAULT_CONFIG
): StockStatus {
  // Out of stock
  if (availableQuantity <= 0) {
    return {
      status: 'out_of_stock',
      message: 'Out of Stock',
    };
  }

  // Show exact count if below threshold
  if (availableQuantity <= config.showExactCountThreshold) {
    return {
      status: 'only_x_left',
      message: `Only ${availableQuantity} left!`,
      availableQuantity,
    };
  }

  // Low stock (above exact count threshold but below low stock threshold)
  if (availableQuantity <= config.lowStockThreshold) {
    return {
      status: 'low_stock',
      message: 'Low Stock',
    };
  }

  // In stock (above low stock threshold)
  return {
    status: 'in_stock',
    message: 'In Stock',
  };
}

/**
 * Calculate stock status for a variant
 * @param stockQuantity - Total stock quantity
 * @param reservedQuantity - Reserved quantity (in carts/orders)
 * @param config - Optional configuration
 * @returns StockStatus object
 */
export function getVariantStockStatus(
  stockQuantity: number | null,
  reservedQuantity: number | null = null,
  config: StockStatusConfig = DEFAULT_CONFIG
): StockStatus {
  const reserved = reservedQuantity || 0;
  const total = stockQuantity || 0;
  const available = total - reserved;

  return calculateStockStatus(available, config);
}

/**
 * Get product-level stock status (best available variant)
 * @param variants - Array of variants with stock info
 * @param config - Optional configuration
 * @returns StockStatus for the product
 */
export function getProductStockStatus(
  variants: Array<{
    stockQuantity: number | null;
    reservedQuantity?: number | null;
  }>,
  config: StockStatusConfig = DEFAULT_CONFIG
): StockStatus {
  if (variants.length === 0) {
    return {
      status: 'out_of_stock',
      message: 'Out of Stock',
    };
  }

  // Find the variant with highest available stock
  let bestStatus: StockStatus = {
    status: 'out_of_stock',
    message: 'Out of Stock',
  };

  for (const variant of variants) {
    const variantStatus = getVariantStockStatus(
      variant.stockQuantity,
      variant.reservedQuantity,
      config
    );

    // Priority: in_stock > low_stock > only_x_left > out_of_stock
    if (variantStatus.status === 'in_stock') {
      return variantStatus; // Best possible status
    }

    if (
      variantStatus.status === 'low_stock' &&
      bestStatus.status !== 'in_stock'
    ) {
      bestStatus = variantStatus;
    } else if (
      variantStatus.status === 'only_x_left' &&
      (bestStatus.status === 'out_of_stock' ||
        (bestStatus.status === 'only_x_left' &&
          (variantStatus.availableQuantity || 0) >
            (bestStatus.availableQuantity || 0)))
    ) {
      bestStatus = variantStatus;
    } else if (variantStatus.status === 'out_of_stock' && bestStatus.status === 'out_of_stock') {
      // Keep out of stock if all are out
      bestStatus = variantStatus;
    }
  }

  return bestStatus;
}


