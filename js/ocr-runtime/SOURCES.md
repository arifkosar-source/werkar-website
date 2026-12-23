# Local OCR runtime (Apache-2.0 components)
- Tesseract.js 6.0.1 official npm tarball: https://registry.npmjs.org/tesseract.js/-/tesseract.js-6.0.1.tgz
- Tesseract.js-core 6.0.0 official npm tarball: https://registry.npmjs.org/tesseract.js-core/-/tesseract.js-core-6.0.0.tgz
- tessdata_fast 4.1.0 for eng/tur/deu/fra: https://github.com/tesseract-ocr/tessdata_fast/tree/4.1.0
- Local language files gzip -n. Only LSTM core files included, SIMD and non-SIMD; OCR language/model downloads come from this same app origin. Input photographs are processed in browser workers, not transmitted or retained. No external OCR service.
- Retain TESSERACT-LICENSE, CORE-LICENSE, TESSDATA-LICENSE, and bundled JS license notices.
