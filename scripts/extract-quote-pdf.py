#!/usr/bin/env python3
"""Local review-only native-text adapter; no OCR, uploads or database access."""
import hashlib
import json
import os
import re
import resource
import subprocess
import sys
import tempfile
from pathlib import Path

MAX_BYTES = 12 * 1024 * 1024
MAX_TEXT = 2 * 1024 * 1024
MAX_PAGES = 80
CONTROL = re.compile(r"[\x00-\x08\x0b-\x1f\x7f]")

def evidence_line(n, line):
    anomalous = bool(CONTROL.search(line))
    return {"line": n, "text": CONTROL.sub("\ufffd", line), **({"anomalous": True} if anomalous else {})}

def limits():
    resource.setrlimit(resource.RLIMIT_FSIZE, (MAX_TEXT, MAX_TEXT))
    resource.setrlimit(resource.RLIMIT_CPU, (12, 12))
    resource.setrlimit(resource.RLIMIT_AS, (768 * 1024 * 1024,) * 2)

def run(command, directory):
    with tempfile.TemporaryFile(dir=directory) as out:
        result = subprocess.run(command, stdout=out, stderr=subprocess.DEVNULL,
                                timeout=18, check=False, preexec_fn=limits,
                                cwd=directory, env={"PATH": "/usr/bin:/bin", "LC_ALL": "C.UTF-8"})
        if result.returncode != 0:
            raise ValueError("native-extraction-failed")
        out.seek(0)
        data = out.read(MAX_TEXT + 1)
        if len(data) >= MAX_TEXT:
            raise ValueError("text-limit")
        return data.decode("utf-8", errors="strict")

def extract(path, order="layout"):
    with open(path, "rb") as stream:
        data = stream.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES or not data.startswith(b"%PDF-"):
        raise ValueError("invalid-or-oversized-pdf")
    # Snapshot exact bytes once, never use the caller's filename in commands or output.
    with tempfile.TemporaryDirectory(prefix="werkar-pdf-") as directory:
        local = Path(directory) / "source.pdf"
        local.write_bytes(data)
        info = run(["/usr/bin/pdfinfo", str(local)], directory)
        pg = re.search(r"^Pages:\s+(\d+)\s*$", info, re.M)
        encrypted = re.search(r"^Encrypted:\s+no\s*$", info, re.M)
        if not pg or not encrypted:
            raise ValueError("encrypted-or-unreadable-pdf")
        count = int(pg.group(1))
        if not 1 <= count <= MAX_PAGES:
            raise ValueError("page-limit")
        if order == "layout":
            raw = run(["/usr/bin/pdftotext", "-layout", "-enc", "UTF-8", str(local), "-"], directory)
        elif order == "object-order":
            # Fixed local extraction program, isolated in the same bounded subprocess.
            raw = run([sys.executable, "-c",
                       "import fitz,sys; d=fitz.open(sys.argv[1]); "
                       "assert not d.is_encrypted; "
                       "sys.stdout.write(''.join(p.get_text(sort=False)+'\\f' for p in d))",
                       str(local)], directory)
        else:
            raise ValueError("invalid-extraction-order")
        pages = raw.split("\f")
        if pages and not pages[-1].strip():
            pages.pop()
        if len(pages) != count:
            raise ValueError("page-count-mismatch")
    return {"schema": "werkar-native-pdf-evidence-v1", "sha256": hashlib.sha256(data).hexdigest(),
            "byteLength": len(data), "extractionOrder": order, "pages": [
        {"page": i, "status": "native-text" if page.strip() else "no-native-text",
         "lines": [evidence_line(n, line) for n, line in enumerate(page.splitlines(), 1) if line.strip()]}
        for i, page in enumerate(pages, 1)]}

if __name__ == "__main__":
    try:
        if len(sys.argv) not in (2, 3) or (len(sys.argv) == 3 and sys.argv[2] != "--object-order"):
            raise ValueError("one-pdf-path-required")
        print(json.dumps(extract(sys.argv[1], "object-order" if len(sys.argv) == 3 else "layout"), ensure_ascii=False))
    except (ValueError, OSError, UnicodeError, subprocess.TimeoutExpired) as error:
        # Avoid exposing private paths or tool diagnostics.
        print("PDF review stopped: " + (str(error) if type(error) is ValueError else "native-extraction-failed"), file=sys.stderr)
        sys.exit(2)
