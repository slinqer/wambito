-- Wise says that a transfer the person sent "is now in your account", meaning where it went. The AI
-- learned that notice as income. Where it did, that template is pulled, so phones forget it, and the
-- same shape is an expense.
INSERT INTO "capture_templates" ("id", "package", "pattern", "kind", "uses")
SELECT gen_random_uuid()::text, "package", "pattern", 'expense', 0 FROM "capture_templates"
WHERE "package" = 'com.transferwise.android' AND "kind" = 'income'
  AND "pattern" = E'Super rápido!\nA sua transferência de {amount} já está na sua conta.'
ON CONFLICT DO NOTHING;--> statement-breakpoint
UPDATE "capture_templates" SET "status" = 'pulled'
WHERE "package" = 'com.transferwise.android' AND "kind" = 'income'
  AND "pattern" = E'Super rápido!\nA sua transferência de {amount} já está na sua conta.';
