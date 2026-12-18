#!/bin/zsh
set -eu
cd "${0:A:h}"
export PATH="$PATH:/opt/homebrew/bin:/usr/local/bin"
url=http://127.0.0.1:4317

ready() {
  curl -fs --max-time 2 "$url/api/health" | grep -q '"app":"melt"'
}

if ready; then
  open "$url/"
  exit 0
fi

if ! command -v npm >/dev/null || [[ ! -x node_modules/.bin/vite ]]; then
  print -u2 'Melt needs Node.js 22.18+ and npm ci in this folder. See README.md for setup.'
  exit 1
fi
if lsof -nP -iTCP:4317 -iTCP:4318 -sTCP:LISTEN >/dev/null; then
  print -u2 'Melt could not start. Another service is using port 4317 or 4318.'
  exit 1
fi

print "Starting Melt at $url/. Keep this window open while testing."
(
  for i in {1..60}; do
    if ready; then
      open "$url/"
      exit 0
    fi
    sleep 0.5
  done
  print -u2 "Melt is taking longer than expected. Check the messages here and open $url/ when ready."
) &
exec npm run dev
