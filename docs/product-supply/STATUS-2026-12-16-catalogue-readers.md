# 2026-12-16 — Catalogue reader integration regression

Based on 89169ea. Added targeted coverage of catalogue-to-product matching for PEKSAN, TALI DOORS and KENT KAPI Urban across five reader paths and four locales. Three catalogue-directory tests and git diff --check passed. The test uses synthetic products and verifies grouping in the panel logic.

Next: verify the directory in an authorized staging session and reconcile product IDs with manufacturer catalogue sources before visual sign-off. No rollout or remote data writes.
