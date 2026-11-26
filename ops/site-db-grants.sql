-- Run as the schema owner after creating the dedicated speckhod_site PostgreSQL role.
BEGIN;
GRANT USAGE ON SCHEMA public TO speckhod_site;
GRANT SELECT ON "_prisma_migrations", "ServiceCategory", "Service", "Tariff",
  "TariffVersion", "LegalDocumentVersion" TO speckhod_site;
GRANT SELECT, INSERT ON "Customer", "Order", "OrderDetails", "OrderAddress",
  "OrderStatusHistory", "OrderTrackingToken", "Consent", "OrderPriceSnapshot",
  "OutboxEvent", "ContactRequest", "PartnerApplication", "IdempotencyKey",
  "RateLimitBucket" TO speckhod_site;
GRANT UPDATE ON "Customer", "IdempotencyKey", "RateLimitBucket" TO speckhod_site;
GRANT USAGE ON SEQUENCE "Order_orderNumber_seq" TO speckhod_site;
COMMIT;
