# 2026-12-14 — Supplier product references

Review base: fb2e159. New supplier-product links trim surrounding whitespace from reference codes, preserving internal spaces. Empty optional references are stored as null. Two targeted tests passed, including the existing non-text rejection. `git diff --check` passed. No remote data writes or deployment.

Next: after integration, verify a pasted reference and a blank reference in an authorized staging session using synthetic records.
