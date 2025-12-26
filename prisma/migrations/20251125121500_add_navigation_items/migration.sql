-- CreateEnum
CREATE TYPE "NavigationAudience" AS ENUM ('ALL', 'AUTHENTICATED', 'GUEST');

-- CreateTable
CREATE TABLE "navigation_items" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "description" TEXT,
    "href" TEXT,
    "badge" TEXT,
    "icon" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,
    "parentId" TEXT,
    "audience" "NavigationAudience" NOT NULL DEFAULT 'ALL',
    "isMegaMenu" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "navigation_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "navigation_items_key_key" ON "navigation_items"("key");

-- CreateIndex
CREATE INDEX "navigation_items_parentId_idx" ON "navigation_items"("parentId");

-- CreateIndex
CREATE INDEX "navigation_items_order_idx" ON "navigation_items"("order");

-- CreateIndex
CREATE INDEX "navigation_items_audience_idx" ON "navigation_items"("audience");

-- AddForeignKey
ALTER TABLE "navigation_items" ADD CONSTRAINT "navigation_items_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "navigation_items"("id") ON DELETE SET NULL ON UPDATE CASCADE;

