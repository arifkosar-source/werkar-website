# Project quotation PDF documents

This module requires migration 0019 and a private R2 bucket bound to the staging Worker as `QUOTE_DOCUMENTS`. Use a staging-only bucket with public exposure disabled. No bucket, deployment, or remote migration is created by the code. The API reports unavailable storage until both the schema and binding exist.

Open **Gelen Fiyat Teklifleri (PDF)**, choose a project, and complete the quotation summary before dropping or selecting PDFs. The limit is 10 files per selection and 8 MiB per file. A multi-file selection shares the form values and uses numbered references. Edit each summary in the preview drawer as needed. The counterpart amount uses the latest available reference rate and shows its date. Missing conversions are marked explicitly.

The administrator, procurement and project manager roles can upload, read and edit these records. The PDF status is a document-level decision. For an approved, unexpired PDF, open the cost simulator with the quote summary as a reference. The order preparation action is available to its existing authorized roles when an operational quotation with the same project, supplier and reference already exists. The existing purchase approval and release guards apply.
