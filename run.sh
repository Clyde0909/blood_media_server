#!/usr/bin/env bash
# Media Server (Blood) launcher.
#   ./run.sh
#   HOST=127.0.0.1 PORT=9000 ./run.sh
#   MEDIA_SERVER_PASSWORD=secret ./run.sh
set -euo pipefail
cd "$(dirname "$0")"

export PATH="$HOME/.blood/bin:$PATH"
BIN="./media_server"

needs_build=0
if [ ! -x "$BIN" ]; then
  needs_build=1
elif [ -n "$(find src package.blood package.lock -newer "$BIN" -print -quit 2>/dev/null)" ]; then
  needs_build=1
fi

if [ "$needs_build" -eq 1 ]; then
  blood build -o "$BIN"
fi

exec "$BIN" "$@"
