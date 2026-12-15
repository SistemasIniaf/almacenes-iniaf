-- CreateTable
CREATE TABLE "limites_stock" (
    "id" SERIAL NOT NULL,
    "almacen_id" INTEGER NOT NULL,
    "item_id" INTEGER NOT NULL,
    "stock_minimo" DECIMAL(12,2),
    "stock_maximo" DECIMAL(12,2),
    "actualizado_por_id" INTEGER,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "limites_stock_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "limites_stock_item_id_idx" ON "limites_stock"("item_id");

-- CreateIndex
CREATE UNIQUE INDEX "limites_stock_almacen_id_item_id_key" ON "limites_stock"("almacen_id", "item_id");

-- AddForeignKey
ALTER TABLE "limites_stock" ADD CONSTRAINT "limites_stock_almacen_id_fkey" FOREIGN KEY ("almacen_id") REFERENCES "almacenes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "limites_stock" ADD CONSTRAINT "limites_stock_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "items"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "limites_stock" ADD CONSTRAINT "limites_stock_actualizado_por_id_fkey" FOREIGN KEY ("actualizado_por_id") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;
