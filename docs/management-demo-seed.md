# Maple Leaf Residence demo

Run from the repository root with Node.js 22.13 or newer.

```sh
node scripts/seed-management-demo.mjs
```

The script prepares a disposable SQLite database in `.werkar-demo/` and checks the existing export-expense and project cockpit APIs against it. It also exports the data-only SQL and Turkish certificate notes. The generated SQL can be run again on the same local D1 database without duplicating the project, product links or expense rows.

The live mode uses the application's Frankfurter integration for USD/CAD and TRY/CAD. It stores the provider's publication date. The USD expenses use that reference date. If USD/CAD is unavailable, the original amounts are retained and the conversion is shown as pending. Run with `--offline` for visibly marked synthetic exchange rates and separate output files.

For an existing **local** Wrangler staging instance, apply the schema and load the generated data using the same local persistence directory as the Worker.

```sh
npx wrangler d1 migrations apply DB --local --config wrangler.staging.jsonc
npx wrangler d1 execute DB --local --config wrangler.staging.jsonc --file .werkar-demo/management-seed.sql
```

The project is `WRK-2026-CA01`. Check Projects, Suppliers, Products, Project Products, Compliance, Exchange Rates, Costs and Expenses, and Project Cockpit. The DAP and DDP quotations are fictional received offers for comparison. Certificate entries are requirements awaiting evidence. The seed creates no approved certificate, purchase order, shipment or login account. No supplier contact is attempted.
