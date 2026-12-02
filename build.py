"""Build site/ from annot.js: the bookmarklet as one line, and an install page to drag it from."""

import html
import pathlib
import urllib.parse

ROOT = pathlib.Path(__file__).parent
SRC = (ROOT / "annot.js").read_text()
BOOKMARKLET = "javascript:" + urllib.parse.quote(SRC, safe="")

PAGE = """<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Annotate</title>
<style>
  body {{ font: 16px/1.5 system-ui, sans-serif; max-width: 40rem; margin: 3rem auto; padding: 0 16px; color: #111; background: #fff; }}
  .drag {{ display: inline-block; padding: 8px 16px; background: #e5484d; color: #fff; border-radius: 6px; text-decoration: none; font-weight: 600; }}
  code, textarea {{ font: 13px ui-monospace, monospace; }}
  textarea {{ width: 100%; height: 5rem; }}
  .try {{ margin-top: 2rem; padding: 16px; border: 1px dashed #bbb; border-radius: 8px; }}
</style>
<h1>Annotate</h1>
<p>Click elements on any page, attach a note to each, and copy all notes as Markdown
(selector, element and URL) for an issue or an agent.</p>

<h2>Install</h2>
<p>Show the bookmarks bar (<kbd>Cmd</kbd>+<kbd>Shift</kbd>+<kbd>B</kbd>), then drag this button onto it:</p>
<p><a class="drag" href="{href}">Annotate</a></p>
<p>If dragging doesn't work: <button id="copy">Copy the bookmark URL</button>, right-click the bookmarks bar,
choose <b>Add page…</b>, name it <code>Annotate</code> and paste the copied text as the URL.</p>
<p>To update, do the same again and replace the old bookmark.</p>

<h2>Use</h2>
<ol>
  <li>Click the <b>Annotate</b> bookmark. A toolbar appears bottom-right.</li>
  <li>Click an element, type a note, press <kbd>Enter</kbd> (<kbd>Shift</kbd>+<kbd>Enter</kbd> for a new line, <kbd>Esc</kbd> to cancel).</li>
  <li><kbd>Alt</kbd>+<kbd>A</kbd> (or the bookmark again) picks the next element.</li>
  <li><b>Copy</b> puts every note on the clipboard as Markdown.</li>
</ol>

<div class="try">
  <p>Try it here: <button id="run">Start Annotate on this page</button></p>
  <p><button>A sample button</button> <a href="#">a sample link</a></p>
</div>

<textarea id="src" hidden readonly>{text}</textarea>
<script>
  const src = document.getElementById('src').value;
  document.getElementById('copy').onclick = async e => {{
    await navigator.clipboard.writeText(src);
    e.target.textContent = 'Copied';
  }};
  document.getElementById('run').onclick = () => new Function(decodeURIComponent(src.slice('javascript:'.length)))();
</script>
</html>
"""

out = ROOT / "site"
out.mkdir(exist_ok=True)
(out / "bookmarklet.txt").write_text(BOOKMARKLET + "\n")
(out / "index.html").write_text(PAGE.format(href=html.escape(BOOKMARKLET), text=html.escape(BOOKMARKLET)))
print(f"site/: bookmarklet {len(BOOKMARKLET)} chars")
