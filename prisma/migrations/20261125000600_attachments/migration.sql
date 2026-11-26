BEGIN;

-- CreateTable
CREATE TABLE "Attachment" (
    "id" UUID NOT NULL,
    "partnerId" UUID,
    "vehicleId" UUID,
    "uploaderId" UUID NOT NULL,
    "name" VARCHAR(160) NOT NULL,
    "mediaType" VARCHAR(30) NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Attachment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Attachment_partnerId_createdAt_idx" ON "Attachment"("partnerId", "createdAt");

-- CreateIndex
CREATE INDEX "Attachment_vehicleId_createdAt_idx" ON "Attachment"("vehicleId", "createdAt");

-- AddForeignKey
ALTER TABLE "Attachment" ADD CONSTRAINT "Attachment_partnerId_fkey" FOREIGN KEY ("partnerId") REFERENCES "Partner"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Attachment" ADD CONSTRAINT "Attachment_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "Vehicle"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Attachment" ADD CONSTRAINT "Attachment_uploaderId_fkey" FOREIGN KEY ("uploaderId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Attachment"
  ADD CONSTRAINT "Attachment_one_owner" CHECK (("partnerId" IS NULL) <> ("vehicleId" IS NULL)),
  ADD CONSTRAINT "Attachment_allowed_media" CHECK ("mediaType" IN ('image/webp', 'application/pdf')),
  ADD CONSTRAINT "Attachment_file_size" CHECK ("sizeBytes" BETWEEN 1 AND 8388608);

INSERT INTO "Permission" ("code") VALUES ('attachments.read'), ('attachments.write');
INSERT INTO "RolePermission" ("roleId", "permissionId") VALUES
  ('SUPER_ADMIN', 'attachments.read'), ('SUPER_ADMIN', 'attachments.write'),
  ('ADMIN', 'attachments.read'), ('ADMIN', 'attachments.write');

COMMIT;
