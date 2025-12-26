-- Add GIN index for JSONB attributes filtering
CREATE INDEX IF NOT EXISTS idx_product_variants_attributes_gin 
ON product_variants USING GIN (attributes);

-- Add additional composite indexes for common queries
CREATE INDEX IF NOT EXISTS idx_product_variants_price_stock 
ON product_variants (price, "stockQuantity") 
WHERE "isActive" = true;

CREATE INDEX IF NOT EXISTS idx_products_org_category_status 
ON products ("organizationId", "categoryId", status) 
WHERE "isActive" = true;
