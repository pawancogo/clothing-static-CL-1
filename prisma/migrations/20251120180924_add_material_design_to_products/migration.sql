-- DropIndex
DROP INDEX "idx_product_variants_attributes_gin";

-- AlterTable
ALTER TABLE "products" ADD COLUMN     "design" TEXT,
ADD COLUMN     "material" TEXT;
