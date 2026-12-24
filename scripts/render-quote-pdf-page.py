#!/usr/bin/env python3
"""Local raster-only review fixture. No PDF scripts, links, network or external calls."""
import hashlib, math, resource, sys
from pathlib import Path

MAX_BYTES = 12 * 1024 * 1024
MAX_PNG = 8 * 1024 * 1024
MAX_SIDE = 2400

def main():
    resource.setrlimit(resource.RLIMIT_CPU, (12, 12))
    resource.setrlimit(resource.RLIMIT_AS, (768 * 1024 * 1024,) * 2)
    resource.setrlimit(resource.RLIMIT_FSIZE, (MAX_PNG, MAX_PNG))
    import fitz
    if len(sys.argv) != 4:
        raise ValueError("input")
    page = int(sys.argv[2])
    with Path(sys.argv[1]).open("rb") as f:
        data = f.read(MAX_BYTES + 1)
    if not 5 <= len(data) <= MAX_BYTES or not data.startswith(b"%PDF-") or hashlib.sha256(data).hexdigest() != sys.argv[3]:
        raise ValueError("source")
    with fitz.open(stream=data, filetype="pdf") as doc:
        if doc.is_encrypted or not 1 <= doc.page_count <= 80 or not 1 <= page <= doc.page_count:
            raise ValueError("page")
        p = doc[page - 1]
        w, h = p.rect.width, p.rect.height
        if not all(math.isfinite(v) and v > 0 for v in (w, h)):
            raise ValueError("size")
        scale = min(2.5, (MAX_SIDE - 2) / max(w, h))
        if scale <= 0 or min(w, h) * scale < 1:
            raise ValueError("size")
        # Rasterize only. No PDF is sent to the browser; embedded actions,
        # attachments, annotations and interactive links are not evaluated.
        pix = p.get_pixmap(matrix=fitz.Matrix(scale, scale), colorspace=fitz.csRGB, alpha=False, annots=False)
        if not 1 <= pix.width <= MAX_SIDE or not 1 <= pix.height <= MAX_SIDE:
            raise ValueError("size")
        png = pix.tobytes("png")
        if not 32 <= len(png) <= MAX_PNG:
            raise ValueError("output")
        sys.stdout.buffer.write(png)

if __name__ == "__main__":
    try:
        main()
    except Exception:
        # No private source paths or native diagnostics in a failure.
        sys.exit(2)
