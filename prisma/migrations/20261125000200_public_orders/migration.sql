BEGIN;

-- CreateEnum
CREATE TYPE "OrderStatus" AS ENUM ('NEW', 'ACCEPTED', 'PRICE_NEGOTIATION', 'PRICE_CONFIRMED', 'SEARCHING_PARTNER', 'ASSIGNED', 'PARTNER_CONFIRMED', 'EN_ROUTE', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'DISPUTED');

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('UNKNOWN', 'UNPAID', 'PAID', 'PARTIALLY_PAID', 'REFUNDED', 'DISPUTED');

-- CreateEnum
CREATE TYPE "OrderSource" AS ENUM ('WEB', 'QUICK', 'STAFF');

-- CreateEnum
CREATE TYPE "AddressKind" AS ENUM ('PICKUP', 'DESTINATION');

-- CreateEnum
CREATE TYPE "ConsentPurpose" AS ENUM ('ORDER', 'PARTNER', 'CONTACT');

-- CreateEnum
CREATE TYPE "OutboxStatus" AS ENUM ('PENDING', 'PROCESSING', 'DELIVERED', 'DEAD');

-- CreateTable
CREATE TABLE "Customer" (
    "id" UUID NOT NULL,
    "phone" VARCHAR(16) NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Customer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Order" (
    "id" UUID NOT NULL,
    "orderNumber" BIGSERIAL NOT NULL,
    "customerId" UUID NOT NULL,
    "categoryId" UUID NOT NULL,
    "serviceId" UUID,
    "customerName" VARCHAR(100) NOT NULL,
    "status" "OrderStatus" NOT NULL DEFAULT 'NEW',
    "paymentStatus" "PaymentStatus" NOT NULL DEFAULT 'UNKNOWN',
    "source" "OrderSource" NOT NULL,
    "scheduledAt" TIMESTAMPTZ(3),
    "isUrgent" BOOLEAN NOT NULL,
    "region" VARCHAR(100) NOT NULL,
    "comment" VARCHAR(1200),
    "estimatedPriceKopecks" BIGINT,
    "agreedPriceKopecks" BIGINT,
    "finalPriceKopecks" BIGINT,
    "currency" VARCHAR(3) NOT NULL DEFAULT 'RUB',
    "commissionRateBps" INTEGER,
    "cancellationReason" VARCHAR(600),
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "completedAt" TIMESTAMPTZ(3),
    "cancelledAt" TIMESTAMPTZ(3),

    CONSTRAINT "Order_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OrderDetails" (
    "orderId" UUID NOT NULL,
    "parameters" JSONB NOT NULL,

    CONSTRAINT "OrderDetails_pkey" PRIMARY KEY ("orderId")
);

-- CreateTable
CREATE TABLE "OrderAddress" (
    "id" UUID NOT NULL,
    "orderId" UUID NOT NULL,
    "kind" "AddressKind" NOT NULL,
    "address" VARCHAR(350) NOT NULL,
    "latitude" DECIMAL(9,6),
    "longitude" DECIMAL(9,6),

    CONSTRAINT "OrderAddress_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OrderPriceSnapshot" (
    "id" UUID NOT NULL,
    "orderId" UUID NOT NULL,
    "tariffVersionId" UUID,
    "totalKopecks" BIGINT,
    "currency" VARCHAR(3) NOT NULL DEFAULT 'RUB',
    "breakdown" JSONB NOT NULL,
    "inputs" JSONB NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OrderPriceSnapshot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OrderStatusHistory" (
    "id" UUID NOT NULL,
    "orderId" UUID NOT NULL,
    "status" "OrderStatus" NOT NULL,
    "actorId" UUID,
    "reason" VARCHAR(600),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OrderStatusHistory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OrderTrackingToken" (
    "id" UUID NOT NULL,
    "orderId" UUID NOT NULL,
    "tokenHash" CHAR(64) NOT NULL,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,
    "revokedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OrderTrackingToken_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LegalDocumentVersion" (
    "id" UUID NOT NULL,
    "kind" VARCHAR(50) NOT NULL,
    "version" VARCHAR(50) NOT NULL,
    "text" TEXT NOT NULL,
    "isDemo" BOOLEAN NOT NULL DEFAULT false,
    "publishedAt" TIMESTAMPTZ(3),
    "retiredAt" TIMESTAMPTZ(3),

    CONSTRAINT "LegalDocumentVersion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Consent" (
    "id" UUID NOT NULL,
    "legalDocumentId" UUID NOT NULL,
    "purpose" "ConsentPurpose" NOT NULL,
    "orderId" UUID,
    "partnerApplicationId" UUID,
    "contactRequestId" UUID,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Consent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "IdempotencyKey" (
    "key" UUID NOT NULL,
    "requestHash" CHAR(64) NOT NULL,
    "encryptedResult" TEXT,
    "resultExpiresAt" TIMESTAMPTZ(3) NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "IdempotencyKey_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "RateLimitBucket" (
    "key" CHAR(64) NOT NULL,
    "window" TIMESTAMPTZ(3) NOT NULL,
    "hits" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "RateLimitBucket_pkey" PRIMARY KEY ("key","window")
);

-- CreateTable
CREATE TABLE "OutboxEvent" (
    "id" UUID NOT NULL,
    "type" VARCHAR(80) NOT NULL,
    "aggregateId" UUID NOT NULL,
    "payload" JSONB NOT NULL,
    "status" "OutboxStatus" NOT NULL DEFAULT 'PENDING',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "availableAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "leaseUntil" TIMESTAMPTZ(3),
    "leaseId" UUID,
    "lastErrorCode" VARCHAR(80),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deliveredAt" TIMESTAMPTZ(3),

    CONSTRAINT "OutboxEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PartnerApplication" (
    "id" UUID NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "phone" VARCHAR(16) NOT NULL,
    "region" VARCHAR(100) NOT NULL,
    "equipment" VARCHAR(300) NOT NULL,
    "status" VARCHAR(32) NOT NULL DEFAULT 'NEW',
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PartnerApplication_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ContactRequest" (
    "id" UUID NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "phone" VARCHAR(16) NOT NULL,
    "message" VARCHAR(1200) NOT NULL,
    "status" VARCHAR(32) NOT NULL DEFAULT 'NEW',
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ContactRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Customer_phone_key" ON "Customer"("phone");

-- CreateIndex
CREATE UNIQUE INDEX "Order_orderNumber_key" ON "Order"("orderNumber");

-- CreateIndex
CREATE INDEX "Order_status_createdAt_idx" ON "Order"("status", "createdAt");

-- CreateIndex
CREATE INDEX "Order_categoryId_createdAt_idx" ON "Order"("categoryId", "createdAt");

-- CreateIndex
CREATE INDEX "Order_customerId_createdAt_idx" ON "Order"("customerId", "createdAt");

-- CreateIndex
CREATE INDEX "Order_createdAt_idx" ON "Order"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "OrderAddress_orderId_kind_key" ON "OrderAddress"("orderId", "kind");

-- CreateIndex
CREATE INDEX "OrderPriceSnapshot_orderId_createdAt_idx" ON "OrderPriceSnapshot"("orderId", "createdAt");

-- CreateIndex
CREATE INDEX "OrderStatusHistory_orderId_createdAt_idx" ON "OrderStatusHistory"("orderId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "OrderTrackingToken_tokenHash_key" ON "OrderTrackingToken"("tokenHash");

-- CreateIndex
CREATE INDEX "OrderTrackingToken_orderId_expiresAt_idx" ON "OrderTrackingToken"("orderId", "expiresAt");

-- CreateIndex
CREATE INDEX "OrderTrackingToken_expiresAt_idx" ON "OrderTrackingToken"("expiresAt");

-- CreateIndex
CREATE INDEX "LegalDocumentVersion_kind_isDemo_publishedAt_idx" ON "LegalDocumentVersion"("kind", "isDemo", "publishedAt");

-- CreateIndex
CREATE UNIQUE INDEX "LegalDocumentVersion_kind_version_key" ON "LegalDocumentVersion"("kind", "version");

-- CreateIndex
CREATE INDEX "Consent_orderId_idx" ON "Consent"("orderId");

-- CreateIndex
CREATE INDEX "Consent_partnerApplicationId_idx" ON "Consent"("partnerApplicationId");

-- CreateIndex
CREATE INDEX "Consent_contactRequestId_idx" ON "Consent"("contactRequestId");

-- CreateIndex
CREATE INDEX "IdempotencyKey_resultExpiresAt_idx" ON "IdempotencyKey"("resultExpiresAt");

-- CreateIndex
CREATE INDEX "RateLimitBucket_window_idx" ON "RateLimitBucket"("window");

-- CreateIndex
CREATE INDEX "OutboxEvent_status_availableAt_idx" ON "OutboxEvent"("status", "availableAt");

-- CreateIndex
CREATE INDEX "OutboxEvent_type_aggregateId_idx" ON "OutboxEvent"("type", "aggregateId");

-- CreateIndex
CREATE INDEX "PartnerApplication_status_createdAt_idx" ON "PartnerApplication"("status", "createdAt");

-- CreateIndex
CREATE INDEX "ContactRequest_status_createdAt_idx" ON "ContactRequest"("status", "createdAt");

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "ServiceCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "Service"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderDetails" ADD CONSTRAINT "OrderDetails_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderAddress" ADD CONSTRAINT "OrderAddress_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderPriceSnapshot" ADD CONSTRAINT "OrderPriceSnapshot_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderPriceSnapshot" ADD CONSTRAINT "OrderPriceSnapshot_tariffVersionId_fkey" FOREIGN KEY ("tariffVersionId") REFERENCES "TariffVersion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderStatusHistory" ADD CONSTRAINT "OrderStatusHistory_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderTrackingToken" ADD CONSTRAINT "OrderTrackingToken_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Consent" ADD CONSTRAINT "Consent_legalDocumentId_fkey" FOREIGN KEY ("legalDocumentId") REFERENCES "LegalDocumentVersion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Consent" ADD CONSTRAINT "Consent_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Consent" ADD CONSTRAINT "Consent_partnerApplicationId_fkey" FOREIGN KEY ("partnerApplicationId") REFERENCES "PartnerApplication"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Consent" ADD CONSTRAINT "Consent_contactRequestId_fkey" FOREIGN KEY ("contactRequestId") REFERENCES "ContactRequest"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Order"
    ADD CONSTRAINT "Order_valid_schedule" CHECK (("isUrgent" AND "scheduledAt" IS NULL) OR (NOT "isUrgent" AND "scheduledAt" IS NOT NULL)),
    ADD CONSTRAINT "Order_nonnegative_prices" CHECK ("estimatedPriceKopecks" >= 0 AND "agreedPriceKopecks" >= 0 AND "finalPriceKopecks" >= 0),
    ADD CONSTRAINT "Order_positive_version" CHECK ("version" > 0),
    ADD CONSTRAINT "Order_valid_commission_rate" CHECK ("commissionRateBps" BETWEEN 0 AND 10000),
    ADD CONSTRAINT "Order_currency_rub" CHECK ("currency" = 'RUB');

ALTER TABLE "OrderAddress"
    ADD CONSTRAINT "OrderAddress_valid_coordinates" CHECK (
      ("latitude" IS NULL AND "longitude" IS NULL) OR
      ("latitude" IS NOT NULL AND "longitude" IS NOT NULL AND "latitude" BETWEEN -90 AND 90 AND "longitude" BETWEEN -180 AND 180)
    );

ALTER TABLE "OrderPriceSnapshot"
    ADD CONSTRAINT "OrderPriceSnapshot_nonnegative_total" CHECK ("totalKopecks" >= 0),
    ADD CONSTRAINT "OrderPriceSnapshot_currency_rub" CHECK ("currency" = 'RUB');

ALTER TABLE "OrderTrackingToken"
    ADD CONSTRAINT "OrderTrackingToken_valid_duration" CHECK ("expiresAt" > "createdAt");

ALTER TABLE "Consent"
    ADD CONSTRAINT "Consent_link_matches_purpose" CHECK (
      ("purpose" = 'ORDER' AND "orderId" IS NOT NULL AND "partnerApplicationId" IS NULL AND "contactRequestId" IS NULL)
      OR ("purpose" = 'PARTNER' AND "orderId" IS NULL AND "partnerApplicationId" IS NOT NULL AND "contactRequestId" IS NULL)
      OR ("purpose" = 'CONTACT' AND "orderId" IS NULL AND "partnerApplicationId" IS NULL AND "contactRequestId" IS NOT NULL)
    );

ALTER TABLE "RateLimitBucket"
    ADD CONSTRAINT "RateLimitBucket_positive_hits" CHECK ("hits" > 0);

ALTER TABLE "OutboxEvent"
    ADD CONSTRAINT "OutboxEvent_nonnegative_attempts" CHECK ("attempts" >= 0);

COMMIT;
