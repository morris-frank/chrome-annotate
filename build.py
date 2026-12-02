"""Build site/ from annot.js: the bookmark URL as one line, and a redirect to the install page.

The install page itself lives on maurice-frank.com/chrome-annotate/ and reads bookmarklet.txt from here.
"""

import pathlib
import urllib.parse

ROOT = pathlib.Path(__file__).parent
INSTALL = "https://maurice-frank.com/chrome-annotate/"
BOOKMARKLET = "javascript:" + urllib.parse.quote((ROOT / "annot.js").read_text(), safe="")

out = ROOT / "site"
out.mkdir(exist_ok=True)
(out / "bookmarklet.txt").write_text(BOOKMARKLET + "\n")
(out / "index.html").write_text(
    f'<!doctype html><meta charset="utf-8"><title>Annotate</title>'
    f'<meta http-equiv="refresh" content="0; url={INSTALL}"><a href="{INSTALL}">{INSTALL}</a>\n'
)
print(f"site/: bookmarklet {len(BOOKMARKLET)} chars")
