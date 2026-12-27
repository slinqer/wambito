-- The shapes seen on a phone that the built-in parsers read (Revolut, Google Wallet, ActivoBank), there
-- from the start. The same list as "official" in packages/core/fixtures/capture-templates.json, whose
-- tests check each one against its parser.
INSERT INTO "capture_templates" ("id", "package", "pattern", "kind", "uses") VALUES
  (gen_random_uuid()::text, 'com.revolut.revolut', E'{merchant}\n{skip} Gastou {amount}\nSaldo de {skip}', 'expense', 0),
  (gen_random_uuid()::text, 'com.revolut.revolut', E'{merchant}\n{skip} pagou {amount} em {merchant}\nSaldo de {skip}', 'expense', 0),
  (gen_random_uuid()::text, 'com.revolut.revolut', E'{merchant}\n{skip} Pagou {amount} {skip} em {merchant}\nSaldo de {skip}', 'expense', 0),
  (gen_random_uuid()::text, 'com.revolut.revolut', E'Pagamento a {merchant}\n{skip} Pagou {amount}\nSaldo: {skip}', 'expense', 0),
  (gen_random_uuid()::text, 'com.google.android.apps.walletnfcrel', E'{merchant}\n{amount} com o cartão {skip}', 'expense', 0),
  (gen_random_uuid()::text, 'wit.android.bcpBankingApp.activoBank', E'{skip} Enviou {amount}\nDa conta {skip}', 'expense', 0),
  (gen_random_uuid()::text, 'wit.android.bcpBankingApp.activoBank', E'{skip} Pagou {amount}\nDa conta {skip}', 'expense', 0),
  (gen_random_uuid()::text, 'wit.android.bcpBankingApp.activoBank', E'{skip} Transferência recebida\nRecebeu uma transferência no valor de {amount} para a conta {skip}', 'income', 0)
ON CONFLICT DO NOTHING;
