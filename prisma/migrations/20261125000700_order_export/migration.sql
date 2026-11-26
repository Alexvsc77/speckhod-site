BEGIN;

INSERT INTO "Permission" ("code") VALUES ('orders.export');
INSERT INTO "RolePermission" ("roleId", "permissionId") VALUES
  ('SUPER_ADMIN', 'orders.export'),
  ('ADMIN', 'orders.export');

COMMIT;
