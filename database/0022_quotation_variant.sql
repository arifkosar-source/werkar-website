-- NULL preserves historical items without guessing which specification was quoted.
ALTER TABLE quotation_lines ADD COLUMN variant_id TEXT
 CHECK(variant_id IS NULL OR (length(variant_id)=64 AND variant_id NOT GLOB '*[^0-9a-f]*'));
