-- Enterprise Performance Indexes
-- This migration adds composite indexes, partial indexes, and full-text search capabilities

-- ============================================
-- COMPOSITE INDEXES FOR COMMON QUERY PATTERNS
-- ============================================

-- Products: Organization + Category + Status + Active + Not Deleted
CREATE INDEX IF NOT EXISTS idx_products_org_cat_status_active 
ON products ("organizationId", "categoryId", status, "isActive") 
WHERE "deletedAt" IS NULL;

-- Products: Category + Status + Price Range (for filtering)
CREATE INDEX IF NOT EXISTS idx_products_cat_status_price 
ON products ("categoryId", status, "minPrice", "maxPrice") 
WHERE "isActive" = true AND "deletedAt" IS NULL;

-- Products: Organization + Active + Created (for supplier dashboard)
CREATE INDEX IF NOT EXISTS idx_products_org_active_created 
ON products ("organizationId", "isActive", "createdAt" DESC) 
WHERE "deletedAt" IS NULL;

-- Variants: Product + Active + Stock (for inventory management)
CREATE INDEX IF NOT EXISTS idx_variants_product_active_stock 
ON product_variants ("productId", "isActive", "stockQuantity") 
WHERE "isActive" = true;

-- Variants: Active + Price Range (for product listing)
CREATE INDEX IF NOT EXISTS idx_variants_active_price 
ON product_variants ("isActive", price) 
WHERE "isActive" = true;

-- Orders: User + Status + Created (for customer orders)
CREATE INDEX IF NOT EXISTS idx_orders_user_status_created 
ON orders ("userId", status, "createdAt" DESC);

-- Orders: Organization + Status + Created (for supplier orders)
CREATE INDEX IF NOT EXISTS idx_orders_org_status_created 
ON orders ("organizationId", status, "createdAt" DESC);

-- Orders: Status + Payment Status + Created (for admin dashboard)
CREATE INDEX IF NOT EXISTS idx_orders_status_payment_created 
ON orders (status, "paymentStatus", "createdAt" DESC);

-- Order Items: Order + Product (for order details)
CREATE INDEX IF NOT EXISTS idx_order_items_order_product 
ON order_items ("orderId", "productId");

-- Cart Items: User + Product + Variant (for cart operations)
CREATE INDEX IF NOT EXISTS idx_cart_items_user_product_variant 
ON cart_items ("userId", "productId", "variantId");

-- ============================================
-- PARTIAL INDEXES FOR FILTERED QUERIES
-- ============================================

-- Active products only
CREATE INDEX IF NOT EXISTS idx_products_active_only 
ON products ("organizationId", "categoryId", status) 
WHERE "isActive" = true AND "deletedAt" IS NULL;

-- Active variants only
CREATE INDEX IF NOT EXISTS idx_variants_active_only 
ON product_variants ("productId", price, "stockQuantity") 
WHERE "isActive" = true;

-- Pending orders only
CREATE INDEX IF NOT EXISTS idx_orders_pending_only 
ON orders ("userId", "createdAt" DESC) 
WHERE status = 'PENDING';

-- Active organizations only
CREATE INDEX IF NOT EXISTS idx_organizations_active_only 
ON organizations (status, "onboardingStatus") 
WHERE status = 'ACTIVE' AND "onboardingStatus" = 'APPROVED' AND "deletedAt" IS NULL;

-- ============================================
-- FULL-TEXT SEARCH INDEXES
-- ============================================

-- Add tsvector columns for full-text search
ALTER TABLE products 
ADD COLUMN IF NOT EXISTS search_vector tsvector;

-- Create function to update search vector
CREATE OR REPLACE FUNCTION products_search_vector_update() RETURNS trigger AS $$
BEGIN
  NEW.search_vector :=
    setweight(to_tsvector('english', COALESCE(NEW.name, '')), 'A') ||
    setweight(to_tsvector('english', COALESCE(NEW."shortDescription", '')), 'B') ||
    setweight(to_tsvector('english', COALESCE(NEW.description, '')), 'C');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to auto-update search vector
DROP TRIGGER IF EXISTS products_search_vector_trigger ON products;
CREATE TRIGGER products_search_vector_trigger
BEFORE INSERT OR UPDATE ON products
FOR EACH ROW EXECUTE FUNCTION products_search_vector_update();

-- Create GIN index for full-text search
CREATE INDEX IF NOT EXISTS idx_products_search_vector 
ON products USING GIN (search_vector);

-- Update existing rows
UPDATE products SET search_vector = 
  setweight(to_tsvector('english', COALESCE(name, '')), 'A') ||
  setweight(to_tsvector('english', COALESCE("shortDescription", '')), 'B') ||
  setweight(to_tsvector('english', COALESCE(description, '')), 'C');

-- ============================================
-- ATTRIBUTE FILTERING INDEXES
-- ============================================

-- Product attributes: Attribute + Value (for filtering)
-- Only create if table exists (may not exist in all schema versions)
DO $$
BEGIN
  IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'product_attributes') THEN
    CREATE INDEX IF NOT EXISTS idx_product_attributes_filter 
    ON product_attributes ("attributeDefinitionId", value) 
    WHERE value IS NOT NULL;
  END IF;
END $$;

-- Variant attributes: Attribute + Value (for filtering)
-- Only create if table exists (may not exist in all schema versions)
DO $$
BEGIN
  IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'variant_attributes') THEN
    CREATE INDEX IF NOT EXISTS idx_variant_attributes_filter 
    ON variant_attributes ("attributeDefinitionId", value) 
    WHERE value IS NOT NULL;
  END IF;
END $$;

-- ============================================
-- TIME-BASED INDEXES FOR ANALYTICS
-- ============================================

-- Orders by date range
CREATE INDEX IF NOT EXISTS idx_orders_created_date 
ON orders (DATE("createdAt"), status);

-- Products by creation date
CREATE INDEX IF NOT EXISTS idx_products_created_date 
ON products (DATE("createdAt"), "organizationId") 
WHERE "deletedAt" IS NULL;

-- ============================================
-- UNIQUE CONSTRAINTS FOR DATA INTEGRITY
-- ============================================

-- Ensure SKU uniqueness (already exists, but adding comment)
-- CREATE UNIQUE INDEX IF NOT EXISTS product_variants_sku_key ON product_variants (sku);

-- ============================================
-- CHECK CONSTRAINTS
-- ============================================

-- Ensure prices are positive
ALTER TABLE product_variants 
DROP CONSTRAINT IF EXISTS check_price_positive;
ALTER TABLE product_variants 
ADD CONSTRAINT check_price_positive CHECK (price > 0);

-- Ensure stock quantity is non-negative
ALTER TABLE product_variants 
DROP CONSTRAINT IF EXISTS check_stock_non_negative;
ALTER TABLE product_variants 
ADD CONSTRAINT check_stock_non_negative CHECK ("stockQuantity" >= 0);

-- Ensure reserved quantity doesn't exceed stock
ALTER TABLE product_variants 
DROP CONSTRAINT IF EXISTS check_reserved_valid;
ALTER TABLE product_variants 
ADD CONSTRAINT check_reserved_valid CHECK ("reservedQuantity" <= "stockQuantity");

-- ============================================
-- ANALYZE TABLES FOR QUERY OPTIMIZATION
-- ============================================

ANALYZE products;
ANALYZE product_variants;
ANALYZE orders;
ANALYZE order_items;

-- Only analyze if tables exist
DO $$
BEGIN
  IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'product_attributes') THEN
    ANALYZE product_attributes;
  END IF;
  IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'variant_attributes') THEN
    ANALYZE variant_attributes;
  END IF;
END $$;


