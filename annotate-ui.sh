#!/bin/bash

# Required parameters:
# @raycast.schemaVersion 1
# @raycast.title Annotate UI
# @raycast.mode silent
# @raycast.packageName Soilytix

# Injects annot.js into Chrome's active tab: first run loads the tool armed, later runs toggle a pick.
# Needs Chrome → View → Developer → Allow JavaScript from Apple Events.
osascript -l JavaScript - "$(dirname "$0")/annot.js" <<'JS'
function run(argv) {
  const src = $.NSString.stringWithContentsOfFileEncodingError(argv[0], $.NSUTF8StringEncoding, null).js;
  Application('Google Chrome').windows[0].activeTab.execute({ javascript: src });
}
JS
