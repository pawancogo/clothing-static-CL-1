-- Add missing ProductType and Attribute tables
-- These tables are in the schema but missing from init migration

-- CreateEnum
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'AttributeType') THEN
        CREATE TYPE "AttributeType" AS ENUM ('TEXT', 'NUMBER', 'BOOLEAN', 'SELECT');
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'AttributeScope') THEN
        CREATE TYPE "AttributeScope" AS ENUM ('PRODUCT', 'VARIANT');
    END IF;
END $$;

-- CreateTable
CREATE TABLE IF NOT EXISTS "product_types" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "product_types_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "attribute_definitions" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" "AttributeType" NOT NULL DEFAULT 'TEXT',
    "scope" "AttributeScope" NOT NULL DEFAULT 'VARIANT',
    "productTypeId" TEXT,
    "widgetType" TEXT DEFAULT 'text',
    "isMultiValued" BOOLEAN NOT NULL DEFAULT false,
    "isVariant" BOOLEAN NOT NULL DEFAULT false,
    "isRequired" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "attribute_definitions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "attribute_values" (
    "id" TEXT NOT NULL,
    "attributeDefinitionId" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "displayName" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "attribute_values_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "category_attribute_definitions" (
    "id" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,
    "attributeDefinitionId" TEXT NOT NULL,
    "isRequired" BOOLEAN NOT NULL DEFAULT false,
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "category_attribute_definitions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "product_types_key_key" ON "product_types"("key");
CREATE INDEX IF NOT EXISTS "product_types_key_idx" ON "product_types"("key");
CREATE INDEX IF NOT EXISTS "product_types_isActive_idx" ON "product_types"("isActive");

CREATE UNIQUE INDEX IF NOT EXISTS "attribute_definitions_key_key" ON "attribute_definitions"("key");
CREATE INDEX IF NOT EXISTS "attribute_definitions_productTypeId_idx" ON "attribute_definitions"("productTypeId");

CREATE UNIQUE INDEX IF NOT EXISTS "attribute_values_attributeDefinitionId_value_key" ON "attribute_values"("attributeDefinitionId", "value");
CREATE INDEX IF NOT EXISTS "attribute_values_attributeDefinitionId_idx" ON "attribute_values"("attributeDefinitionId");
CREATE INDEX IF NOT EXISTS "attribute_values_isActive_idx" ON "attribute_values"("isActive");

CREATE UNIQUE INDEX IF NOT EXISTS "category_attribute_definitions_categoryId_attributeDefinitionId_key" ON "category_attribute_definitions"("categoryId", "attributeDefinitionId");
CREATE INDEX IF NOT EXISTS "category_attribute_definitions_categoryId_idx" ON "category_attribute_definitions"("categoryId");
CREATE INDEX IF NOT EXISTS "category_attribute_definitions_attributeDefinitionId_idx" ON "category_attribute_definitions"("attributeDefinitionId");

-- AddForeignKey
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'attribute_definitions_productTypeId_fkey'
    ) THEN
        ALTER TABLE "attribute_definitions" ADD CONSTRAINT "attribute_definitions_productTypeId_fkey" FOREIGN KEY ("productTypeId") REFERENCES "product_types"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
    
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'attribute_values_attributeDefinitionId_fkey'
    ) THEN
        ALTER TABLE "attribute_values" ADD CONSTRAINT "attribute_values_attributeDefinitionId_fkey" FOREIGN KEY ("attributeDefinitionId") REFERENCES "attribute_definitions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'category_attribute_definitions_categoryId_fkey'
    ) THEN
        ALTER TABLE "category_attribute_definitions" ADD CONSTRAINT "category_attribute_definitions_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "categories"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'category_attribute_definitions_attributeDefinitionId_fkey'
    ) THEN
        ALTER TABLE "category_attribute_definitions" ADD CONSTRAINT "category_attribute_definitions_attributeDefinitionId_fkey" FOREIGN KEY ("attributeDefinitionId") REFERENCES "attribute_definitions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

-- Add productTypeId to categories if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'categories' AND column_name = 'productTypeId'
    ) THEN
        ALTER TABLE "categories" ADD COLUMN "productTypeId" TEXT;
        CREATE INDEX IF NOT EXISTS "categories_productTypeId_idx" ON "categories"("productTypeId");
        ALTER TABLE "categories" ADD CONSTRAINT "categories_productTypeId_fkey" FOREIGN KEY ("productTypeId") REFERENCES "product_types"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;

-- Add productTypeId to products if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'products' AND column_name = 'productTypeId'
    ) THEN
        ALTER TABLE "products" ADD COLUMN "productTypeId" TEXT;
        CREATE INDEX IF NOT EXISTS "products_productTypeId_idx" ON "products"("productTypeId");
        ALTER TABLE "products" ADD CONSTRAINT "products_productTypeId_fkey" FOREIGN KEY ("productTypeId") REFERENCES "product_types"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;

