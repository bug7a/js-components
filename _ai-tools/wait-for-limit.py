# Bismillah
"""wait-for-limit - v26.12
Waits, without using Claude, until the 5-hour limit that stopped the open Claude Code sessions of this computer is reset;
then it lists those sessions and ends. The session that started it in the background is woken by its end and tells each
of them to go on (ListAgents, SendMessage).

WHY: a session that checks the limit by itself uses the same limit, and can not run when it is full. This one only reads
files: a refused request is written into the transcript of its session with the time of the reset.

Usage (from the root of the repository, as a background command of a session):
    python3 _ai-tools/wait-for-limit.py --skip <id of my session>
    python3 _ai-tools/wait-for-limit.py --once      the open sessions and their state now, then it ends

    --skip ID       a session that is not listed (the first letters of its id are enough; more --skip: each of them)
    --every N       seconds between two looks (300)
    --margin N      seconds it waits after the reset (120). A second copy with a longer one (1200) is a spare: it ends
                    only when a session is still stopped then (Ex: the first call after the reset failed)
    --claude-dir D  the folder of Claude Code (~/.claude)
A session counts as stopped when its process runs and the last message of its transcript is the refusal of the 5-hour
limit: one that was continued by hand, was closed, or met the weekly limit is left out. While it waits for a reset it
keeps the Mac awake (caffeinate; a closed lid still sleeps). It reads files whose form Claude Code may change: after an
update, --once must still list the open sessions.

Started Date: December 2026
Webpage: https://bug7a.github.io/js-components/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0
"""
import argparse
import json
import os
import shutil
import subprocess
import time
from pathlib import Path

TAIL_BYTES = 4_000_000       # the last message is near the end; a transcript can be 50 MB
OLD_RESET_SECONDS = 12 * 3600  # a session stopped longer ago was left on purpose


def is_running(pid):
    try:
        os.kill(pid, 0)
    except ProcessLookupError:
        return False
    except PermissionError:
        return True
    return True


def open_sessions(claude_dir, skipped):
    sessions = []
    for file in (claude_dir / "sessions").glob("*.json"):
        try:
            session = json.loads(file.read_text(encoding="utf-8"))
            session_id, pid = session["sessionId"], int(session["pid"])
        except (OSError, ValueError, KeyError):
            continue  # being written, or removed since the listing
        if is_running(pid) and not any(session_id.startswith(start) for start in skipped):
            sessions.append(session)
    return sessions


def last_message(claude_dir, session_id):
    """The last message of the main conversation (not of a subagent); None when there is no transcript."""
    files = list((claude_dir / "projects").glob(f"*/{session_id}.jsonl"))
    if not files:
        return None
    transcript = max(files, key=lambda file: file.stat().st_mtime)
    with transcript.open("rb") as stream:
        stream.seek(max(0, transcript.stat().st_size - TAIL_BYTES))
        lines = stream.read().splitlines()
    for line in reversed(lines):
        try:
            row = json.loads(line)
        except ValueError:
            continue  # the first line of the tail is cut, the last one may be half written
        if row.get("type") in ("user", "assistant") and not row.get("isSidechain"):
            return row
    return None


def reset_time(row):
    """When the 5-hour limit that refused this message is reset; None when the message is anything else."""
    if not row or row.get("error") != "rate_limit":
        return None
    limits = row.get("quotaLimits") or {}
    if limits.get("rateLimitType") != "five_hour":
        return None
    return limits.get("resetsAt")


def stopped_sessions(claude_dir, skipped):
    stopped = []
    for session in open_sessions(claude_dir, skipped):
        resets_at = reset_time(last_message(claude_dir, session["sessionId"]))
        if resets_at and time.time() - resets_at < OLD_RESET_SECONDS:
            stopped.append((session, resets_at))
    return stopped


def clock(seconds):
    return time.strftime("%Y-%m-%d %H:%M", time.localtime(seconds))


def describe(session):
    return f"{session.get('name') or '(no name)'} [{session['sessionId'][:8]}]"


def keep_awake():
    if shutil.which("caffeinate"):
        subprocess.Popen(["caffeinate", "-i", "-w", str(os.getpid())])


def main():
    parser = argparse.ArgumentParser(description="Waits until the 5-hour limit of the stopped sessions is reset.")
    parser.add_argument("--skip", action="append", default=[])
    parser.add_argument("--every", type=float, default=300)
    parser.add_argument("--margin", type=float, default=120)
    parser.add_argument("--claude-dir", type=Path, default=Path.home() / ".claude")
    parser.add_argument("--once", action="store_true")
    args = parser.parse_args()

    if args.once:
        stopped = {session["sessionId"]: resets_at for session, resets_at in stopped_sessions(args.claude_dir, args.skip)}
        for session in open_sessions(args.claude_dir, args.skip):
            resets_at = stopped.get(session["sessionId"])
            state = f"STOPPED, reset {clock(resets_at)}" if resets_at else session.get("status", "?")
            print(f"{describe(session)}: {state}")
        return

    is_kept_awake = False
    while True:
        stopped = stopped_sessions(args.claude_dir, args.skip)
        wait = args.every
        if stopped:
            if not is_kept_awake:
                keep_awake()
                is_kept_awake = True
            ready_at = max(resets_at for _, resets_at in stopped) + args.margin
            if time.time() >= ready_at:
                break
            wait = min(wait, max(1, ready_at - time.time()))
        time.sleep(wait)

    print("The 5-hour limit is reset. These sessions stopped at it and have not gone on:")
    for session, resets_at in stopped:
        print(f"- {describe(session)}: reset {clock(resets_at)}")


if __name__ == "__main__":
    main()
