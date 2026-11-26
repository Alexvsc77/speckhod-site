CREATE TYPE "AcquisitionChannel" AS ENUM (
  'UNKNOWN', 'DIRECT', 'ORGANIC', 'ADVERTISING', 'PARTNER', 'REFERRAL', 'STAFF'
);

ALTER TABLE "Order"
  ADD COLUMN "acquisitionChannel" "AcquisitionChannel" NOT NULL DEFAULT 'UNKNOWN',
  ADD COLUMN "campaign" JSONB;

UPDATE "Order" SET "acquisitionChannel" = 'STAFF' WHERE "source" = 'STAFF';

ALTER TABLE "Order"
  ADD CONSTRAINT "Order_acquisition_staff_check" CHECK (
    ("acquisitionChannel" = 'STAFF') = ("source" = 'STAFF')
    AND ("source" <> 'STAFF' OR "campaign" IS NULL)
  ),
  ADD CONSTRAINT "Order_campaign_shape_check" CHECK (
    "campaign" IS NULL OR (
      jsonb_typeof("campaign") = 'object'
      AND "campaign" - ARRAY['utm_source','utm_medium','utm_campaign','utm_content','utm_term'] = '{}'::jsonb
      AND octet_length("campaign"::text) <= 2000
    )
  );
