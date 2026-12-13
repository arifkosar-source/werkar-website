## 2026-12-13 — Variant equivalence

Based on draft #13 at cf57a39. Eight targeted tests passed. The new test combines server-generated variant IDs with the order comparison helper. It verifies that legacy lines and unknown or different variants are excluded even with identical commercial terms. Next: verify variant selection in the authenticated staging panel after the release gates. No runtime or schema change.
