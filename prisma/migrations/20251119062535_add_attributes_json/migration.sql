-- Add attributesJson column to products table
-- This is a flexible JSON column for custom attributes

ALTER TABLE "products" 
ADD COLUMN IF NOT EXISTS "attributesJson" JSONB;

-- Add comment
COMMENT ON COLUMN "products"."attributesJson" IS 'Flexible JSON for custom attributes not covered by normalized tables';


