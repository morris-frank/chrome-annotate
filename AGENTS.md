# Working agreement

1. **`annot.js` is the tool.** One dependency-free script, run as-is by both the bookmarklet and
   `annotate-ui.sh`. It must stay injectable as plain source: no modules, no build step, no imports.
2. **Generated files are not committed.** `site/` (the bookmarklet line and install page) is built
   by `build.py`, locally with `mise run build` and on every push by the Pages workflow.
3. **The copied Markdown is an interface.** Agents and issues read it; keep its `## UI feedback:`
   header and the per-note `selector` / `element` lines stable, or say so in the commit.
4. **The URLs in the README's agent section are stable.** Don't move the install page or
   `bookmarklet.txt`.

Done means `mise run check` is green (`node --check`, shellcheck, gitleaks, the build) and a change
to `annot.js` was tried on a real page. Commit straight to `main` with Conventional Commits.

## Shipping

A change is done when it is live, not when the files are edited. Unless the user says otherwise,
carry every change through without asking again: `mise run check`, commit to `main`, push (the
Pages workflow then republishes the install page and `bookmarklet.txt`). The Raycast command reads
`annot.js` from this checkout, so it is live as soon as the file is saved; there is no other local
install. Force-pushes and history rewrites still need explicit confirmation.
