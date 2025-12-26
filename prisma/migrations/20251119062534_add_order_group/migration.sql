-- CreateTable
CREATE TABLE "order_groups" (
    "id" TEXT NOT NULL,
    "group_number" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "total_amount" DECIMAL(10,2) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "order_groups_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "order_groups_group_number_key" ON "order_groups"("group_number");

-- CreateIndex
CREATE INDEX "order_groups_user_id_idx" ON "order_groups"("user_id");

-- CreateIndex
CREATE INDEX "order_groups_group_number_idx" ON "order_groups"("group_number");

-- CreateIndex
CREATE INDEX "order_groups_created_at_idx" ON "order_groups"("created_at");

-- AddForeignKey
ALTER TABLE "order_groups" ADD CONSTRAINT "order_groups_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AlterTable
ALTER TABLE "orders" ADD COLUMN "order_group_id" TEXT;

-- CreateIndex
CREATE INDEX "orders_order_group_id_idx" ON "orders"("order_group_id");

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_order_group_id_fkey" FOREIGN KEY ("order_group_id") REFERENCES "order_groups"("id") ON DELETE SET NULL ON UPDATE CASCADE;

