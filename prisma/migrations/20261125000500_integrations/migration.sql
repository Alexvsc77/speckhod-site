BEGIN;

ALTER TABLE "OutboxEvent" ADD COLUMN "dedupeKey" VARCHAR(190);
CREATE UNIQUE INDEX "OutboxEvent_dedupeKey_key" ON "OutboxEvent" ("dedupeKey");

CREATE TABLE "WorkerHeartbeat" (
  "name" VARCHAR(60) PRIMARY KEY,
  "checkedAt" TIMESTAMPTZ(3) NOT NULL,
  "mode" VARCHAR(24) NOT NULL,
  "errorCode" VARCHAR(80)
);

COMMIT;
