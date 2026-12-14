# 2026-12-14 — Historical CAD reference rate timeout

Review base: fb2e159. Bank of Canada historical requests now have a five-second timeout, following the existing latest-rate lookup. The focused test confirms that an abort signal is passed and the exact requested date is retained. Test and `git diff --check` passed. No live-provider test or deployment.

Next: review and confirm that a provider timeout surfaces the existing unavailable response in an authorized staging session after integration.
