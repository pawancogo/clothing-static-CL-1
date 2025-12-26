-- AlterTable
ALTER TABLE "organizations" ADD COLUMN     "verifiedAt" TIMESTAMP(3),
ADD COLUMN     "verifiedBy" TEXT;

-- Restore GIN index if it was dropped (should not happen, but just in case)
CREATE INDEX IF NOT EXISTS idx_product_variants_attributes_gin 
ON product_variants USING GIN (attributes);
