#!/bin/bash
# Bismillah
#
# winpc-run.sh - v1
# Runs a PowerShell script on winpc (the Windows computer of the user, `ssh winpc`) and prints what it printed.
# WHY: PowerShell code written into an ssh command breaks on its quotes ($_, nested "..."), and a script sent into
# `powershell -Command -` loses the lines of its multi-line blocks (foreach { ... }) without a word. A file run with
# -File keeps both: the script is copied into the home folder on winpc, run with -File, and deleted.
#
# Usage (from the root of the repository):
#   _ai-tools/winpc-run.sh check.ps1 [arguments...]     a script file (no double quotes in its arguments)
#   _ai-tools/winpc-run.sh - <<'EOF'                    the script from stdin: a quoted heredoc needs no escaping
#   Get-ChildItem C:\model-arsivi | ForEach-Object { "{0}  {1}" -f $_.Name, $_.Length }
#   EOF
#   _ai-tools/winpc-run.sh -c 'Get-PSDrive C'           one line
# The exit code is the one of the script (its `exit N`; 1 when it stops with an error). The copy gets a UTF-8 BOM when
# it has none: PowerShell 5.1 reads a file without it as ANSI, and a Turkish letter in a string would break. The
# warning of ssh about its key exchange is left out. Another computer: WINPC_HOST=name.
#
# Started Date: December 2026
# Webpage: https://bug7a.github.io/js-components/
#
# Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
# Licensed under the Apache License, Version 2.0
# SPDX-License-Identifier: Apache-2.0

set -e
HOST="${WINPC_HOST:-winpc}"
if [ $# -lt 1 ]; then
    echo "needs a script, - (the script from stdin) or -c 'code' (see the top of $0)" >&2
    exit 2
fi

WORK="$(mktemp -d "${TMPDIR:-/tmp}/winpc-run.XXXXXX")"
trap 'rm -rf "$WORK"' EXIT
case "$1" in
    -) cat > "$WORK/source.ps1"; shift ;;
    -c) printf '%s\n' "$2" > "$WORK/source.ps1"; shift 2 ;;
    *)
        if [ ! -f "$1" ]; then echo "no such file: $1" >&2; exit 2; fi
        cat "$1" > "$WORK/source.ps1"; shift ;;
esac

UTF8_BOM="efbbbf"
printf '\357\273\277' > "$WORK/run.ps1"
if [ "$(head -c 3 "$WORK/source.ps1" | od -An -tx1 | tr -d ' \n')" = "$UTF8_BOM" ]; then
    tail -c +4 "$WORK/source.ps1" >> "$WORK/run.ps1"
else
    cat "$WORK/source.ps1" >> "$WORK/run.ps1"
fi

# Each argument goes in single quotes for PowerShell ('' is a ' inside them). WHY the quote in a variable: bash 3.2
# (macOS) keeps the backslashes of \'\' in the replacement.
QUOTE="'"
ARGS=""
for arg in "$@"; do
    ARGS="$ARGS '${arg//$QUOTE/$QUOTE$QUOTE}'"
done
NAME="claude-run-$(date +%s)-$$.ps1"
# WHY UTF-8 first: the console of an ssh session on winpc is IBM857, and a Turkish letter came out as "?" on the Mac.
REMOTE='[Console]::OutputEncoding = [Text.Encoding]::UTF8; '
REMOTE="$REMOTE"'powershell -NoProfile -ExecutionPolicy Bypass -File $HOME\'"$NAME$ARGS"'; $code = $LASTEXITCODE; '
REMOTE="$REMOTE"'Remove-Item $HOME\'"$NAME"'; exit $code'

# WHY stderr into a file: the lines of the ssh warning are left out, and the rest is printed as it was.
show_errors() {
    grep -v -E 'post-quantum key exchange|store now, decrypt later|openssh.com/pq.html' "$WORK/stderr" >&2 || true
}
set +e
scp -q "$WORK/run.ps1" "$HOST:$NAME" 2> "$WORK/stderr"
code=$?
show_errors
if [ $code -ne 0 ]; then echo "could not copy the script to $HOST" >&2; exit $code; fi
ssh "$HOST" "$REMOTE" 2> "$WORK/stderr"
code=$?
show_errors
exit $code
