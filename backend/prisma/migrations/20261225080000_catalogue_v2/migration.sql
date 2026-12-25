CREATE TABLE "Category" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Category_pkey" PRIMARY KEY ("id")
);

INSERT INTO "Category" ("name", "updatedAt")
SELECT DISTINCT COALESCE(NULLIF(BTRIM("category"), ''), 'Uncategorized'), CURRENT_TIMESTAMP
FROM "Product";

ALTER TABLE "Product"
    ADD COLUMN "sku" VARCHAR(100),
    ADD COLUMN "unitOfMeasure" VARCHAR(50) NOT NULL DEFAULT 'unit',
    ADD COLUMN "reorderLevel" INTEGER,
    ADD COLUMN "categoryId" INTEGER;

UPDATE "Product" AS product
SET "categoryId" = category."id"
FROM "Category" AS category
WHERE category."name" = COALESCE(NULLIF(BTRIM(product."category"), ''), 'Uncategorized');

ALTER TABLE "Product"
    ALTER COLUMN "categoryId" SET NOT NULL,
    ALTER COLUMN "quantity" SET DEFAULT 0,
    DROP COLUMN "category";

CREATE UNIQUE INDEX "Category_name_key" ON "Category"("name");
CREATE UNIQUE INDEX "Product_sku_key" ON "Product"("sku");
CREATE INDEX "Product_categoryId_idx" ON "Product"("categoryId");

ALTER TABLE "Product"
    ADD CONSTRAINT "Product_categoryId_fkey"
    FOREIGN KEY ("categoryId") REFERENCES "Category"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Restock" DROP CONSTRAINT "Restock_productId_fkey";
ALTER TABLE "Restock"
    ADD CONSTRAINT "Restock_productId_fkey"
    FOREIGN KEY ("productId") REFERENCES "Product"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;
