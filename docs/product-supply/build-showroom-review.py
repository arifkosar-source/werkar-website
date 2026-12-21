"""Build a local-only showroom package using the checked-in Pages preparation step."""
import argparse
import re
import shutil
import subprocess
import tarfile
import tempfile
from pathlib import Path

HOME_PAGES = (
    ("tr", "1-index.html", "Dijital Showroom taslağını incele"),
    ("en", "index.html", "Explore the digital showroom preview"),
    ("de", "de-index.html", "Digitalen Showroom ansehen"),
    ("fr", "fr-index.html", "Voir l’aperçu du showroom numérique"),
)
PANEL_FILES = ("management.html", "inquiries.html", "image-manager.html",
               "js/management.js", "js/inquiries-admin.js")
CATALOGUE_LINK = re.compile(r'<a class="wk2-link" href="catalogues\.html(?:\?lang=(en|de|fr|tr))?">')


def build(source, previews, output):
    if output.exists():
        raise FileExistsError(output)
    with tempfile.TemporaryDirectory() as directory:
        root = Path(directory)
        archive = root / "source.tar"
        subprocess.run(["git", "-C", str(source), "archive", "-o", str(archive), "HEAD"], check=True)
        with tarfile.open(archive) as files:
            files.extractall(root, filter="data")
        workflow = (root / ".github/workflows/static.yml").read_text()
        step = re.search(r"^      - name: Prepare public website\n        shell: bash\n"
                         r"        run: \|\n((?:^ {10}.*\n)+)", workflow, re.MULTILINE)
        if not step:
            raise ValueError("Pages preparation step could not be located")
        preparation = "\n".join(line[10:] for line in step[1].splitlines())
        subprocess.run(["bash", "-c", preparation], cwd=root, check=True)

        site = root / "_site"
        for language, homepage, label in HOME_PAGES:
            suffix = "" if language == "tr" else f"-{language}"
            target = f"showroom-review{suffix}.html"
            preview = previews / f"showroom-layout-preview{suffix}.html"
            html = preview.read_text()
            if f'<html lang="{language}">' not in html:
                raise ValueError(f"Unexpected document language in {preview}")
            (site / target).write_text(html)
            page = site / homepage
            content = page.read_text()
            matches = list(CATALOGUE_LINK.finditer(content))
            if len(matches) != 1 or matches[0][1] not in (None, language):
                raise ValueError(f"Catalogue link is missing or ambiguous in {homepage}")
            link = f'<a class="wk2-link" href="{target}">{label} →</a> '
            start = matches[0].start()
            page.write_text(content[:start] + link + content[start:])
        if (site / "docs").exists() or any((site / path).exists() for path in PANEL_FILES):
            raise ValueError("Private project files found in package")
        shutil.move(site, output)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path, help="Checkout at the desired public site commit")
    parser.add_argument("previews", type=Path, help="Review branch docs/product-supply directory")
    parser.add_argument("output", type=Path, help="New local directory for private review only")
    args = parser.parse_args()
    build(args.source.resolve(), args.previews.resolve(), args.output.resolve())
