# 2026-12-14 — Project profitability sales input

Review base: fb2e159. The sales input accepts leading decimal separators in `,50` and `.50`, while a bare separator still shows a validation error. Existing BigInt calculations are preserved. The three targeted sales tests and `git diff --check` passed. The interaction was tested with a simulated DOM.

Next: review the commit and confirm decimal entry with a mobile keyboard in an authorized staging session. No deployment or remote data changes in this run.
