BEGIN;

-- CreateEnum
CREATE TYPE "LedgerKind" AS ENUM ('COMMISSION_ACCRUAL', 'COMMISSION_PAYMENT', 'COMMISSION_ADJUSTMENT', 'COMMISSION_REVERSAL', 'PAYMENT_REVERSAL');

-- AlterTable
ALTER TABLE "OrderAssignment" ADD COLUMN     "commissionDueDays" INTEGER,
ADD COLUMN     "commissionPolicyKey" VARCHAR(120),
ADD COLUMN     "commissionRateBps" INTEGER,
ADD COLUMN     "projectedCommissionKopecks" BIGINT;

-- CreateTable
CREATE TABLE "CommissionPolicy" (
    "key" VARCHAR(120) NOT NULL,
    "categoryId" UUID,
    "partnerId" UUID,
    "rateBps" INTEGER NOT NULL,
    "dueDays" INTEGER NOT NULL,
    "isDemo" BOOLEAN NOT NULL DEFAULT false,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "CommissionPolicy_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "Commission" (
    "id" UUID NOT NULL,
    "orderId" UUID NOT NULL,
    "partnerId" UUID NOT NULL,
    "rateBps" INTEGER NOT NULL,
    "basisKopecks" BIGINT NOT NULL,
    "accruedKopecks" BIGINT NOT NULL,
    "dueAt" TIMESTAMPTZ(3) NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Commission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CommissionPayment" (
    "id" UUID NOT NULL,
    "partnerId" UUID NOT NULL,
    "actorId" UUID NOT NULL,
    "requestKey" UUID NOT NULL,
    "requestHash" CHAR(64) NOT NULL,
    "externalReference" VARCHAR(120),
    "amountKopecks" BIGINT NOT NULL,
    "receivedAt" TIMESTAMPTZ(3) NOT NULL,
    "note" VARCHAR(600) NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CommissionPayment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CommissionPaymentAllocation" (
    "paymentId" UUID NOT NULL,
    "commissionId" UUID NOT NULL,
    "amountKopecks" BIGINT NOT NULL,

    CONSTRAINT "CommissionPaymentAllocation_pkey" PRIMARY KEY ("paymentId","commissionId")
);

-- CreateTable
CREATE TABLE "FinancialLedgerEntry" (
    "id" UUID NOT NULL,
    "commissionId" UUID NOT NULL,
    "paymentId" UUID,
    "actorId" UUID NOT NULL,
    "originalEntryId" UUID,
    "requestKey" UUID,
    "requestHash" CHAR(64),
    "kind" "LedgerKind" NOT NULL,
    "amountKopecks" BIGINT NOT NULL,
    "currency" VARCHAR(3) NOT NULL DEFAULT 'RUB',
    "reason" VARCHAR(600) NOT NULL,
    "occurredAt" TIMESTAMPTZ(3) NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FinancialLedgerEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CustomerPaymentRecord" (
    "id" UUID NOT NULL,
    "orderId" UUID NOT NULL,
    "actorId" UUID NOT NULL,
    "status" "PaymentStatus" NOT NULL,
    "amountKopecks" BIGINT,
    "confirmationSource" VARCHAR(32) NOT NULL,
    "reason" VARCHAR(600) NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CustomerPaymentRecord_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CommissionPolicy_partnerId_categoryId_idx" ON "CommissionPolicy"("partnerId", "categoryId");

-- CreateIndex
CREATE UNIQUE INDEX "Commission_orderId_key" ON "Commission"("orderId");

-- CreateIndex
CREATE INDEX "Commission_partnerId_dueAt_idx" ON "Commission"("partnerId", "dueAt");

-- CreateIndex
CREATE INDEX "Commission_createdAt_idx" ON "Commission"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "CommissionPayment_requestKey_key" ON "CommissionPayment"("requestKey");

-- CreateIndex
CREATE INDEX "CommissionPayment_partnerId_receivedAt_idx" ON "CommissionPayment"("partnerId", "receivedAt");

-- CreateIndex
CREATE UNIQUE INDEX "CommissionPayment_partnerId_externalReference_key" ON "CommissionPayment"("partnerId", "externalReference");

-- CreateIndex
CREATE INDEX "CommissionPaymentAllocation_commissionId_idx" ON "CommissionPaymentAllocation"("commissionId");

-- CreateIndex
CREATE UNIQUE INDEX "FinancialLedgerEntry_originalEntryId_key" ON "FinancialLedgerEntry"("originalEntryId");

-- CreateIndex
CREATE UNIQUE INDEX "FinancialLedgerEntry_requestKey_key" ON "FinancialLedgerEntry"("requestKey");

-- CreateIndex
CREATE INDEX "FinancialLedgerEntry_commissionId_occurredAt_idx" ON "FinancialLedgerEntry"("commissionId", "occurredAt");

-- CreateIndex
CREATE INDEX "FinancialLedgerEntry_paymentId_kind_idx" ON "FinancialLedgerEntry"("paymentId", "kind");

-- CreateIndex
CREATE INDEX "FinancialLedgerEntry_occurredAt_kind_idx" ON "FinancialLedgerEntry"("occurredAt", "kind");

-- CreateIndex
CREATE INDEX "CustomerPaymentRecord_orderId_createdAt_idx" ON "CustomerPaymentRecord"("orderId", "createdAt");

-- AddForeignKey
ALTER TABLE "CommissionPolicy" ADD CONSTRAINT "CommissionPolicy_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "ServiceCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommissionPolicy" ADD CONSTRAINT "CommissionPolicy_partnerId_fkey" FOREIGN KEY ("partnerId") REFERENCES "Partner"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Commission" ADD CONSTRAINT "Commission_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Commission" ADD CONSTRAINT "Commission_partnerId_fkey" FOREIGN KEY ("partnerId") REFERENCES "Partner"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommissionPayment" ADD CONSTRAINT "CommissionPayment_partnerId_fkey" FOREIGN KEY ("partnerId") REFERENCES "Partner"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommissionPayment" ADD CONSTRAINT "CommissionPayment_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommissionPaymentAllocation" ADD CONSTRAINT "CommissionPaymentAllocation_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES "CommissionPayment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommissionPaymentAllocation" ADD CONSTRAINT "CommissionPaymentAllocation_commissionId_fkey" FOREIGN KEY ("commissionId") REFERENCES "Commission"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinancialLedgerEntry" ADD CONSTRAINT "FinancialLedgerEntry_commissionId_fkey" FOREIGN KEY ("commissionId") REFERENCES "Commission"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinancialLedgerEntry" ADD CONSTRAINT "FinancialLedgerEntry_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES "CommissionPayment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinancialLedgerEntry" ADD CONSTRAINT "FinancialLedgerEntry_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinancialLedgerEntry" ADD CONSTRAINT "FinancialLedgerEntry_originalEntryId_fkey" FOREIGN KEY ("originalEntryId") REFERENCES "FinancialLedgerEntry"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CustomerPaymentRecord" ADD CONSTRAINT "CustomerPaymentRecord_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CustomerPaymentRecord" ADD CONSTRAINT "CustomerPaymentRecord_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


ALTER TABLE "CommissionPolicy"
  ADD CONSTRAINT "CommissionPolicy_rate" CHECK ("rateBps" BETWEEN 0 AND 10000),
  ADD CONSTRAINT "CommissionPolicy_term" CHECK ("dueDays" BETWEEN 0 AND 365);

ALTER TABLE "OrderAssignment"
  ADD CONSTRAINT "OrderAssignment_commission_snapshot" CHECK (
    ("commissionRateBps" IS NULL AND "commissionDueDays" IS NULL AND "projectedCommissionKopecks" IS NULL AND "commissionPolicyKey" IS NULL)
    OR (
      "commissionRateBps" IS NOT NULL AND "commissionDueDays" IS NOT NULL AND "projectedCommissionKopecks" IS NOT NULL AND "commissionPolicyKey" IS NOT NULL
      AND "commissionRateBps" BETWEEN 0 AND 10000 AND "commissionDueDays" BETWEEN 0 AND 365 AND "projectedCommissionKopecks" >= 0
    )
  );

ALTER TABLE "Commission"
  ADD CONSTRAINT "Commission_amounts" CHECK ("basisKopecks" > 0 AND "rateBps" BETWEEN 0 AND 10000 AND "accruedKopecks" >= 0),
  ADD CONSTRAINT "Commission_exact_rounding" CHECK ("accruedKopecks" = trunc(("basisKopecks"::numeric * "rateBps" + 5000) / 10000));

ALTER TABLE "CommissionPayment" ADD CONSTRAINT "CommissionPayment_positive" CHECK ("amountKopecks" > 0);
ALTER TABLE "CommissionPaymentAllocation" ADD CONSTRAINT "CommissionAllocation_positive" CHECK ("amountKopecks" > 0);
ALTER TABLE "CustomerPaymentRecord" ADD CONSTRAINT "CustomerPaymentRecord_amount" CHECK ("amountKopecks" > 0);
ALTER TABLE "FinancialLedgerEntry"
  ADD CONSTRAINT "FinancialLedgerEntry_currency" CHECK ("currency" = 'RUB'),
  ADD CONSTRAINT "FinancialLedgerEntry_valid_entry" CHECK (
    ("kind" = 'COMMISSION_ACCRUAL' AND "amountKopecks" >= 0 AND "paymentId" IS NULL AND "originalEntryId" IS NULL)
    OR ("kind" = 'COMMISSION_PAYMENT' AND "amountKopecks" < 0 AND "paymentId" IS NOT NULL AND "originalEntryId" IS NULL)
    OR ("kind" = 'COMMISSION_ADJUSTMENT' AND "amountKopecks" <> 0 AND "paymentId" IS NULL AND "originalEntryId" IS NULL)
    OR ("kind" = 'COMMISSION_REVERSAL' AND "amountKopecks" <= 0 AND "paymentId" IS NULL AND "originalEntryId" IS NOT NULL)
    OR ("kind" = 'PAYMENT_REVERSAL' AND "amountKopecks" > 0 AND "paymentId" IS NOT NULL AND "originalEntryId" IS NOT NULL)
  );

CREATE UNIQUE INDEX "FinancialLedgerEntry_one_accrual"
  ON "FinancialLedgerEntry" ("commissionId") WHERE ("kind" = 'COMMISSION_ACCRUAL');
CREATE UNIQUE INDEX "FinancialLedgerEntry_one_payment_allocation"
  ON "FinancialLedgerEntry" ("paymentId", "commissionId") WHERE ("kind" = 'COMMISSION_PAYMENT');

CREATE FUNCTION speckhod_finance_immutable() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Use an auditable reversal or adjustment instead of editing financial history'
    USING ERRCODE = '23000';
END;
$$;

CREATE TRIGGER "FinancialLedgerEntry_immutable" BEFORE UPDATE OR DELETE ON "FinancialLedgerEntry"
  FOR EACH ROW EXECUTE FUNCTION speckhod_finance_immutable();
CREATE TRIGGER "Commission_immutable" BEFORE UPDATE OR DELETE ON "Commission"
  FOR EACH ROW EXECUTE FUNCTION speckhod_finance_immutable();
CREATE TRIGGER "CommissionPayment_immutable" BEFORE UPDATE OR DELETE ON "CommissionPayment"
  FOR EACH ROW EXECUTE FUNCTION speckhod_finance_immutable();
CREATE TRIGGER "CommissionPaymentAllocation_immutable" BEFORE UPDATE OR DELETE ON "CommissionPaymentAllocation"
  FOR EACH ROW EXECUTE FUNCTION speckhod_finance_immutable();
CREATE TRIGGER "CustomerPaymentRecord_immutable" BEFORE UPDATE OR DELETE ON "CustomerPaymentRecord"
  FOR EACH ROW EXECUTE FUNCTION speckhod_finance_immutable();

CREATE FUNCTION speckhod_payment_allocations_match() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  payment_id uuid;
  total numeric;
  allocated numeric;
  wrong_partner boolean;
BEGIN
  IF TG_TABLE_NAME = 'CommissionPayment' THEN
    payment_id := NEW."id";
  ELSE
    payment_id := NEW."paymentId";
  END IF;
  SELECT p."amountKopecks", COALESCE(SUM(a."amountKopecks"), 0),
    COALESCE(BOOL_OR(c."partnerId" <> p."partnerId"), false)
  INTO total, allocated, wrong_partner
  FROM "CommissionPayment" p
  LEFT JOIN "CommissionPaymentAllocation" a ON a."paymentId" = p.id
  LEFT JOIN "Commission" c ON c.id = a."commissionId"
  WHERE p.id = payment_id GROUP BY p.id;
  IF total IS DISTINCT FROM allocated OR wrong_partner THEN
    RAISE EXCEPTION 'Invalid commission payment allocations' USING ERRCODE = '23514';
  END IF;
  RETURN NULL;
END;
$$;

CREATE CONSTRAINT TRIGGER "CommissionPayment_check_allocations" AFTER INSERT ON "CommissionPayment"
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION speckhod_payment_allocations_match();
CREATE CONSTRAINT TRIGGER "CommissionAllocation_check_payment" AFTER INSERT ON "CommissionPaymentAllocation"
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION speckhod_payment_allocations_match();

INSERT INTO "Permission" ("code") VALUES ('finance.override');
INSERT INTO "RolePermission" ("roleId", "permissionId") VALUES ('SUPER_ADMIN','finance.override'),('FINANCE_MANAGER','finance.override');

COMMIT;
