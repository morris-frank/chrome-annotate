<img src="icons/icon.png" align="left" width="128" hspace="16" alt="chrome-annotate icon">

<h3>chrome-annotate</h3>

<p>
  <sub>POINT AT IT, SAY WHAT'S WRONG</sub>
  <br>
  <strong>Bookmarklet to click elements on any web page, attach notes and copy them as Markdown for an issue or an agent.</strong>
  <br>
  <br>
  <a href="https://github.com/morris-frank/chrome-annotate/actions/workflows/ci.yml">
    <img src="https://img.shields.io/github/actions/workflow/status/morris-frank/chrome-annotate/ci.yml?style=flat-square&amp;label=CI&amp;labelColor=16211B&amp;color=1AB172" alt="CI">
  </a>
  <a href="https://maurice-frank.com/chrome-annotate/">
    <img src="https://img.shields.io/badge/install-bookmarklet-8EDE3D?style=flat-square&amp;labelColor=16211B" alt="Install the bookmarklet">
  </a>
  <img src="https://img.shields.io/badge/runs%20in-any%20browser-1AB172?style=flat-square&amp;labelColor=16211B" alt="Runs in any browser">
</p>

<br clear="left">

- [What it does](#what-it-does)
- [Install](#install)
- [Usage](#usage)
- [Development](#development)

## What it does

One dependency-free script, `annot.js`, run in the page. Hover highlights an element; click it,
type a note, and the note is kept with the element's CSS selector, a short description, the page
title and URL (and the Vue component name on dev builds). Notes persist per site across reloads and
SPA route changes; numbered markers follow them. **Cut** copies every note as Markdown and clears them:

```markdown
## UI feedback: 2 notes on 1 pages

### Settings · Example
https://example.com/settings

1. Label is cut off on narrow screens
   - selector: `#plan > div:nth-of-type(2) > label`
   - element: `<label.field> "Billing plan"`
2. Save button stays disabled after a valid edit
   - selector: `#plan > form > button`
   - element: `<button.primary> "Save"`
```

## Install

Two ways to run the same `annot.js`:

- **Bookmarklet**, any browser: open the
  [install page](https://maurice-frank.com/chrome-annotate/) and drag **Annotate** onto the
  bookmarks bar. Updating means doing that again.
- **Raycast script command**, macOS and Chrome: add this checkout as a Raycast script directory
  (Raycast → Extensions → Script Commands → Add Directories) and turn on Chrome → View → Developer →
  **Allow JavaScript from Apple Events**. `annotate-ui.sh` reads `annot.js` from the checkout on every
  run, so an edit is live the next time you trigger it.

### For agents setting this up for someone

`bookmarklet.txt` is rebuilt on every push to `main`, and the install page reads it, so both always
carry the latest script:

| URL | What it is |
|---|---|
| `https://maurice-frank.com/chrome-annotate/` | install page: a drag button, a copy button, and a try-it area |
| `https://morris-frank.github.io/chrome-annotate/bookmarklet.txt` | the bookmark URL, one `javascript:` line |

A browser does not let a page or a tool create a bookmark, so the person does the last step. Either
open the install page for them, or put the bookmark URL on their clipboard
(`curl -fsSL https://morris-frank.github.io/chrome-annotate/bookmarklet.txt | pbcopy`) and walk them
through: bookmarks bar → right-click → **Add page…** → name `Annotate`, paste as the URL. Then ask
them to click it on any page; a black toolbar appears bottom-right.

## Usage

1. Click the **Annotate** bookmark (or run the Raycast command). A toolbar appears bottom-right.
2. Click an element, type a note, **Enter** saves (**Shift+Enter** for a new line, **Esc** cancels).
   Or drag a box to note a set of elements: **Touch** (default) takes those it overlaps, **Wrap**
   (toggle in the toolbar) those fully inside it. The note then lists one `selector` / `element` pair per element.
3. **Alt+A**, the bookmark again or **Pick** arms the next pick.
4. **Cut** puts all notes on the clipboard as Markdown and clears them; **Tasks** does the same with one line per note, ready to paste into cappy's capture bar (one task each). **Undo** removes the last note, **Exit** hides the toolbar (the notes stay).

Strict sites can block bookmarklets with a Content-Security-Policy; the Raycast route works there.

## Development

Needs mise; `mise install` brings node, python, shellcheck, prek and gitleaks and installs the hook.
`annot.js` is the source. `mise run build` writes `site/` (the bookmark URL and a redirect to the
install page); CI deploys the same build to GitHub Pages. The install page is part of
[maurice-frank.com](https://github.com/morris-frank/maurice-frank.com) (`chrome-annotate/`) and
fetches `bookmarklet.txt` from Pages. `mise run check` is the
definition of done and what CI runs. [`AGENTS.md`](AGENTS.md) is the working agreement.
