CREATE TYPE "CostingMethod" AS ENUM ('LastPurchase', 'WeightedAverage');

CREATE TABLE "BusinessSettings" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "businessName" VARCHAR(255) NOT NULL DEFAULT 'ShopTrack',
    "address" TEXT NOT NULL DEFAULT '',
    "phone" VARCHAR(50) NOT NULL DEFAULT '',
    "email" VARCHAR(255) NOT NULL DEFAULT '',
    "currencyCode" VARCHAR(3) NOT NULL DEFAULT 'MWK',
    "currencySymbol" VARCHAR(8) NOT NULL DEFAULT 'MK',
    "decimalPlaces" INTEGER NOT NULL DEFAULT 2,
    "timeZone" VARCHAR(100) NOT NULL DEFAULT 'Africa/Blantyre',
    "receiptHeader" TEXT NOT NULL DEFAULT '',
    "receiptFooter" TEXT NOT NULL DEFAULT '',
    "taxEnabled" BOOLEAN NOT NULL DEFAULT false,
    "defaultTaxRate" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "pricesIncludeTax" BOOLEAN NOT NULL DEFAULT false,
    "defaultReorderLevel" INTEGER NOT NULL DEFAULT 5,
    "allowNegativeStock" BOOLEAN NOT NULL DEFAULT false,
    "costingMethod" "CostingMethod" NOT NULL DEFAULT 'LastPurchase',
    "acceptedPaymentMethods" TEXT[] NOT NULL DEFAULT ARRAY['Cash', 'Mobile Money'],
    "returnWindowDays" INTEGER NOT NULL DEFAULT 30,
    "cancellationWindowDays" INTEGER NOT NULL DEFAULT 1,
    "discountLimitsByRole" JSONB NOT NULL DEFAULT '{"Owner":0,"Manager":0,"Cashier":0,"Auditor":0,"Admin":0,"Attendant":0}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "BusinessSettings_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "BusinessSettings_singleton_id_check" CHECK ("id" = 1)
);

INSERT INTO "BusinessSettings" ("id", "updatedAt") VALUES (1, CURRENT_TIMESTAMP);

CREATE TABLE "AuditLog" (
    "id" SERIAL NOT NULL,
    "actorUserId" INTEGER,
    "action" VARCHAR(100) NOT NULL,
    "entityType" VARCHAR(100) NOT NULL,
    "entityId" VARCHAR(100),
    "summary" JSONB NOT NULL,
    "ipAddress" VARCHAR(45),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "AuditLog_actorUserId_createdAt_idx" ON "AuditLog"("actorUserId", "createdAt");
CREATE INDEX "AuditLog_entityType_entityId_idx" ON "AuditLog"("entityType", "entityId");
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_actorUserId_fkey"
    FOREIGN KEY ("actorUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "Sale"
    ADD COLUMN "taxRate" DECIMAL(5,2) NOT NULL DEFAULT 0,
    ADD COLUMN "taxAmount" DECIMAL(10,2) NOT NULL DEFAULT 0,
    ADD COLUMN "paymentMethod" VARCHAR(100) NOT NULL DEFAULT 'Cash',
    ADD COLUMN "currencyCode" VARCHAR(3) NOT NULL DEFAULT 'MWK',
    ADD COLUMN "currencySymbol" VARCHAR(8) NOT NULL DEFAULT 'MK',
    ADD COLUMN "decimalPlaces" INTEGER NOT NULL DEFAULT 2,
    ADD COLUMN "settingsSnapshot" JSONB;

ALTER TABLE "Restock"
    ADD COLUMN "currencyCode" VARCHAR(3) NOT NULL DEFAULT 'MWK',
    ADD COLUMN "currencySymbol" VARCHAR(8) NOT NULL DEFAULT 'MK';
