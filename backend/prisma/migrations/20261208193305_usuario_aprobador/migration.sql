-- AlterTable
ALTER TABLE "usuarios" ADD COLUMN     "aprobador_id" INTEGER;

-- CreateIndex
CREATE INDEX "usuarios_aprobador_id_idx" ON "usuarios"("aprobador_id");

-- AddForeignKey
ALTER TABLE "usuarios" ADD CONSTRAINT "usuarios_aprobador_id_fkey" FOREIGN KEY ("aprobador_id") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;
