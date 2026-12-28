# Bismillah
"""session-archive - v26.12
The old session records of Claude Code and Codex, moved to winpc (the Windows computer of the user, `ssh winpc`) and
read there: a transcript is up to 1.6 GB, and the disk of the Mac is small.

Usage (from the root of the repository; winpc must be on):
    python3 _ai-tools/session-archive.py search "word" ["other word"]    the archived sessions that hold all the words
    python3 _ai-tools/session-archive.py show <id> --find "word"         the text around a word (or --lines 100-180)
    python3 _ai-tools/session-archive.py list [words of a title]         the archived sessions, the newest first
    python3 _ai-tools/session-archive.py restore <id>                    the session back in its place on the Mac
    python3 _ai-tools/session-archive.py archive [--days 7]              only shows what would be moved
    python3 _ai-tools/session-archive.py archive --go                    moves it: ONLY when the user asks for it

    search, list: --source claude|codex, --project "part of the folder", --since / --until YYYY-MM-DD, --limit N
    restore: --to <folder> puts the files there, not in their place (to read the raw record)
    archive: --only <id> one session (more than one --only: each), --keep-local copies and deletes nothing,
             --home .claude | .claude-is | .codex only the sessions of that folder (.claude-is: a second folder of
             Claude Code, CLAUDE_CONFIG_DIR)
    <id>: the first letters of the id are enough.

What is kept for a session, in C:\\bugra\\oturum-arsivi:
    arsiv\\<name>.tar.zst   the files as they were (the transcript, the subagents, the saved tool results)
    metin\\<name>.txt       its text to search and read: the messages, the tool calls, the start of their results
    kayit\\<name>.json      its title, project, dates, and the sha256 of every file
The text is a short form: a long tool result is cut in it. The whole of it is in the archive (restore --to).

A session is deleted from the Mac only when its archive was opened again and every file in it was the same as the
source, the copy on winpc has the same sha256, and the source did not change meanwhile. An open session is left out, and
the memory folders are never touched. A restored session gets the date of today, so it stays 7 more days.
It needs Python 3.14 or newer on the Mac (compression.zstd); on winpc 3.9 is enough: the same file runs there.

Started Date: December 2026
Webpage: https://bug7a.github.io/js-components/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0
"""
import argparse
import concurrent.futures
import hashlib
import json
import os
import re
import shutil
import sqlite3
import subprocess
import sys
import tarfile
import tempfile
import time
from datetime import datetime
from pathlib import Path

HOST = os.environ.get("WINPC_HOST", "winpc")
REMOTE_ROOT = "C:/bugra/oturum-arsivi"
HOME = Path.home()
CLAUDES = [HOME / ".claude", HOME / ".claude-is"]
CODEX = HOME / ".codex"
HOME_NAMES = [folder.name for folder in [*CLAUDES, CODEX]]
UUID = re.compile(r"[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}")

WORKERS = 4                     # of the 8 cores of the Mac: other sessions work at the same time
BATCH_BYTES = 1_500_000_000     # what waits in the temporary folder before it is sent
MIN_FREE_BYTES = 4_000_000_000
MAX_MESSAGE = 20_000            # the letters of one message, of a tool call and of a result kept in the text
MAX_CALL = 1_500
MAX_RESULT = 1_000
MAX_SHOWN_LINE = 220
MESSAGE_HEAD = re.compile(r"### \d{4}-\d\d-\d\d \d\d:\d\d ")  # not a "### title" inside a message


# *** THE SESSIONS OF THE MAC

def is_running(pid):
    try:
        os.kill(pid, 0)
    except ProcessLookupError:
        return False
    except PermissionError:
        return True
    return True


def open_session_ids():
    ids = {os.environ.get("CLAUDE_CODE_SESSION_ID", "")}
    for file in [file for claude in CLAUDES for file in (claude / "sessions").glob("*.json")]:
        try:
            session = json.loads(file.read_text(encoding="utf-8"))
            if is_running(int(session["pid"])):
                ids.add(session["sessionId"])
        except (OSError, ValueError, KeyError):
            continue  # being written, or removed since the listing
    opened = subprocess.run(["lsof", "-c", "codex", "-Fn"], capture_output=True, text=True).stdout
    for line in opened.splitlines():
        if "/sessions/" in line:
            ids.update(UUID.findall(line))
    return ids


def files_of(paths):
    found = []
    for path in paths:
        if path.is_dir():
            found += [Path(root) / name for root, _, names in os.walk(path) for name in names]
        elif path.exists():
            found.append(path)
    return sorted(found)


def state_of(files):
    """Size and time of every file: a session that changes between the copy and the delete is seen by it."""
    return {str(file): (file.lstat().st_size, file.lstat().st_mtime_ns) for file in files}


def find_sessions():
    groups = {}
    for claude in CLAUDES:
        for path in (claude / "projects").glob("*/*"):
            session_id = path.name.removesuffix(".jsonl")
            if UUID.fullmatch(session_id):
                groups.setdefault(("claude", claude.name, session_id, path.parent.name), []).append(path)
    for path in (CODEX / "sessions").rglob("rollout-*.jsonl*"):
        ids = UUID.findall(path.name)
        if ids:
            groups.setdefault(("codex", CODEX.name, ids[-1], ""), []).append(path)
    sessions = []
    for (source, home, session_id, folder), paths in groups.items():
        files = files_of(paths)
        if not files:
            continue
        stats = [file.lstat() for file in files]
        sessions.append({
            "source": source, "home": home, "id": session_id, "folder": folder, "paths": [str(path) for path in paths],
            "bytes": sum(stat.st_size for stat in stats), "end": max(stat.st_mtime for stat in stats),
        })
    return sessions


def codex_titles():
    titles = {}
    for file in CODEX.glob("state_*.sqlite"):
        try:
            # WHY immutable: a normal read makes -wal / -shm files next to a database Codex may be using.
            base = sqlite3.connect(f"file:{file}?mode=ro&immutable=1", uri=True)
            titles.update(base.execute("select id, coalesce(nullif(name, ''), title) from threads"))
            base.close()
        except sqlite3.Error as error:
            print(f"no titles from {file.name}: {error}", file=sys.stderr)
    return titles


# *** THE TEXT OF A SESSION

def open_text(file):
    if file.suffix == ".zst":
        from compression import zstd
        return zstd.open(file, "rt", encoding="utf-8", errors="replace")
    return open(file, encoding="utf-8", errors="replace")


def cut(text, limit):
    text = text.strip()
    return text if len(text) <= limit else f"{text[:limit]} [... {len(text) - limit} more letters]"


def plain(content):
    if isinstance(content, str):
        return content
    if not isinstance(content, list):
        return ""
    return "\n".join(part.get("text") or "" for part in content if isinstance(part, dict))


def claude_parts(row):
    if row.get("type") not in ("user", "assistant") or not isinstance(row.get("message"), dict):
        return
    role, content = row["type"], row["message"].get("content")
    if isinstance(content, str):
        yield role, cut(content, MAX_MESSAGE)
        return
    for part in content or []:
        if not isinstance(part, dict):
            continue
        kind = part.get("type")
        if kind == "text":
            yield role, cut(part.get("text") or "", MAX_MESSAGE)
        elif kind == "tool_use":
            yield f"tool {part.get('name')}", cut(json.dumps(part.get("input"), ensure_ascii=False), MAX_CALL)
        elif kind == "tool_result":
            yield "result", cut(plain(part.get("content")), MAX_RESULT)


def codex_parts(row):
    item = row.get("payload")
    if row.get("type") != "response_item" or not isinstance(item, dict):
        return
    kind = item.get("type") or ""
    if kind == "message" and item.get("role") in ("user", "assistant"):
        yield item["role"], cut(plain(item.get("content")), MAX_MESSAGE)
    elif kind.endswith("_call"):
        call = item.get("arguments") or item.get("input") or item.get("action") or ""
        call = call if isinstance(call, str) else json.dumps(call, ensure_ascii=False)
        yield f"tool {item.get('name') or kind}", cut(call, MAX_CALL)
    elif kind.endswith("_call_output"):
        output = item.get("output")
        yield "result", cut(output if isinstance(output, str) else plain(output), MAX_RESULT)


def local_time(stamp):
    try:
        return datetime.fromisoformat(stamp.replace("Z", "+00:00")).astimezone().strftime("%Y-%m-%d %H:%M")
    except (AttributeError, ValueError):
        return ""


def write_text(session, files, target):
    """Writes the text of the session; returns what its lines say about it (title, folder, start)."""
    parts_of = claude_parts if session["source"] == "claude" else codex_parts
    about = {"title": "", "cwd": "", "start": "", "end": "", "first": ""}
    main_first = sorted(files, key=lambda file: (session["id"] not in file.name, str(file)))
    with open(target, "w", encoding="utf-8", newline="\n") as out:
        for file in main_first:
            if ".jsonl" not in file.name:
                continue
            is_main = session["id"] in file.name
            if not is_main:
                out.write(f"\n===== {file.name}\n")
            with open_text(file) as lines:
                for line in lines:
                    try:
                        row = json.loads(line)
                    except ValueError:
                        continue  # the last line of a session that was cut off
                    if not isinstance(row, dict):
                        continue
                    if is_main:
                        payload = row.get("payload") if isinstance(row.get("payload"), dict) else {}
                        about["title"] = row.get("customTitle") or row.get("aiTitle") or about["title"]
                        about["cwd"] = about["cwd"] or row.get("cwd") or payload.get("cwd") or ""
                    when = local_time(row.get("timestamp"))
                    if is_main and when:
                        about["start"] = about["start"] or when
                        about["end"] = max(about["end"], when)
                    for who, text in parts_of(row):
                        if not text:
                            continue
                        if is_main and who == "user" and not about["first"] and not text.startswith("<"):
                            about["first"] = " ".join(text.split())[:120]
                        out.write(f"\n### {when} {who}\n{text}\n")
    return about


# *** MAKING AN ARCHIVE

def sha_of(stream):
    digest = hashlib.sha256()
    while block := stream.read(1 << 20):
        digest.update(block)
    return digest.hexdigest()


def sha_of_file(path):
    with open(path, "rb") as stream:
        return sha_of(stream)


def pack(session, stage, title):
    """Makes the three files of a session in `stage`, opens the archive again and compares it with the source."""
    from compression import zstd
    os.nice(5)
    files = files_of([Path(path) for path in session["paths"]])
    odd = [str(file) for file in files if file.is_symlink() or not file.is_file()]
    if odd:
        raise RuntimeError(f"{session['id']}: not an ordinary file: {odd[0]}")
    before = state_of(files)
    draft = Path(stage) / f"{session['id']}-{session['folder']}.draft"
    about = write_text(session, files, draft)
    # WHY the last message: the time of a file changes when Claude Code or Codex only touches it.
    end = about["end"][:10] or datetime.fromtimestamp(session["end"]).strftime("%Y-%m-%d")
    name = f"{session['source']}-{end}-{session['id']}"
    archive, text = Path(stage) / f"{name}.tar.zst", Path(stage) / f"{name}.txt"
    if text.exists():
        raise RuntimeError(f"{session['id']}: the same session is in two folders")
    draft.rename(text)
    options = {
        zstd.CompressionParameter.compression_level: 9,
        zstd.CompressionParameter.window_log: 27,   # the largest window a decoder takes with no option
        zstd.CompressionParameter.enable_long_distance_matching: 1,
        zstd.CompressionParameter.checksum_flag: 1,
    }
    with zstd.open(archive, "wb", options=options) as packed, tarfile.open(fileobj=packed, mode="w|") as tar:
        for file in files:
            tar.add(file, arcname=str(file.relative_to(HOME)), recursive=False)
    listed = {}
    with zstd.open(archive, "rb") as packed, tarfile.open(fileobj=packed, mode="r|") as tar:
        for member in tar:
            listed[member.name] = sha_of(tar.extractfile(member))
    source = {str(file.relative_to(HOME)): sha_of_file(file) for file in files}
    if listed != source:
        raise RuntimeError(f"{session['id']}: the archive is not the same as the source")
    record = {
        "name": name, "source": session["source"], "id": session["id"],
        "title": title or about["title"] or about["first"], "first": about["first"],
        "project": about["cwd"] or session["folder"], "start": about["start"][:10] or end, "end": end,
        "bytes": session["bytes"], "archive_bytes": archive.stat().st_size,
        "sha256": {"archive": sha_of_file(archive), "text": sha_of_file(text)}, "files": source,
    }
    (Path(stage) / f"{name}.json").write_text(json.dumps(record, ensure_ascii=False, indent=1), encoding="utf-8")
    return record, before


# *** WINPC

def remote(command, values):
    """Runs this same file on winpc with the command; prints nothing, returns its output."""
    name = f"session-archive-{os.getpid()}"
    with tempfile.TemporaryDirectory(prefix="session-archive-") as folder:
        # WHY the values in a file: the sums of a batch are longer than a command line of Windows may be.
        script, given = Path(folder) / f"{name}.py", Path(folder) / f"{name}.json"
        shutil.copyfile(__file__, script)
        given.write_text(json.dumps(values), encoding="utf-8")
        copied = subprocess.run(["scp", "-q", "-o", "ConnectTimeout=10", str(script), str(given), f"{HOST}:"],
                                capture_output=True, text=True)
    if copied.returncode:
        sys.exit(f"{HOST} did not answer (is it on?): {copied.stderr.strip()[-200:]}")
    line = (f"python -X utf8 $HOME\\{name}.py on-winpc {command} $HOME\\{name}.json; $code = $LASTEXITCODE; "
            f"Remove-Item $HOME\\{name}.py, $HOME\\{name}.json; exit $code")
    done = subprocess.run(["ssh", HOST, line], capture_output=True)
    if done.returncode:
        sys.exit(f"{HOST}: {command} failed\n{done.stderr.decode('utf-8', 'replace')[-1500:]}")
    return done.stdout.decode("utf-8").replace("\r\n", "\n")


def records(root, source=None, project=None, since=None, until=None, session=None, **_):
    found = []
    for file in (root / "kayit").glob("*.json"):
        record = json.loads(file.read_text(encoding="utf-8"))
        if source and record["source"] != source:
            continue
        if project and fold(project) not in fold(record["project"]):
            continue
        if (since and record["end"] < since) or (until and record["start"] > until):
            continue
        if session and not record["id"].startswith(session):
            continue
        found.append(record)
    return sorted(found, key=lambda record: record["end"], reverse=True)


def one_record(root, session):
    found = records(root, session=session)
    if not found:
        sys.exit(f"no archived session starts with {session}")
    if len({record["id"] for record in found}) > 1:
        sys.exit("more than one session: " + ", ".join(record["id"] for record in found))
    return found[0]  # the newest copy, when it was archived again after a restore


def fold(text):
    return text.lower().replace("i\u0307", "i").replace("\u0131", "i")  # a search finds the Turkish letters of i too


def head_of(record):
    title = " ".join(record["title"].split())[:90]
    return f"{record['end']}  {record['source']:6}  {record['id'][:13]}  {record['bytes'] / 1e6:6.0f} MB  {title}"


def search_one(job):
    path, words = job
    hits, seen, when = [], set(), ""
    with open(path, encoding="utf-8") as lines:
        for number, line in enumerate(lines, 1):
            if MESSAGE_HEAD.match(line):
                when = line[4:].strip()
            folded = fold(line)
            inside = [word for word in words if word in folded]
            seen.update(inside)
            if inside:
                at = max(0, folded.find(inside[0]) - MAX_SHOWN_LINE // 3)
                hits.append((-len(inside), number, when, line[at:at + MAX_SHOWN_LINE].strip()))
    return (sorted(hits)[:3], len(hits)) if len(seen) == len(set(words)) else None


def on_winpc(command, values):
    root = Path(REMOTE_ROOT)
    if command == "receive":
        batch, wrong, good = Path.home() / values["batch"], [], []
        places = {".zst": "arsiv", ".txt": "metin", ".json": "kayit"}
        for folder in places.values():
            (root / folder).mkdir(parents=True, exist_ok=True)
        with tarfile.open(batch) as tar:
            for member in tar:
                target = root / places[Path(member.name).suffix] / Path(member.name).name
                with open(target, "wb") as out:
                    shutil.copyfileobj(tar.extractfile(member), out, 1 << 20)
                (good if sha_of_file(target) == values["sha256"][member.name] else wrong).append(member.name)
        batch.unlink()
        print(json.dumps({"good": good, "wrong": wrong}))
    elif command == "list":
        words = [fold(word) for word in values["words"]]
        found = [record for record in records(root, **values)
                 if all(word in fold(record["title"] + record["first"]) for word in words)]
        for record in found[:values["limit"]]:
            print(head_of(record))
        raw, packed = (sum(record[key] for record in found) / 1e9 for key in ("bytes", "archive_bytes"))
        print(f"{len(found)} sessions, {raw:.2f} GB ({packed:.2f} GB in the archive)")
    elif command == "search":
        found = records(root, **values)
        jobs = [(str(root / "metin" / f"{record['name']}.txt"), [fold(word) for word in values["words"]]) for record in found]
        with concurrent.futures.ProcessPoolExecutor(8) as pool:
            results = [(record, hit) for record, hit in zip(found, pool.map(search_one, jobs, chunksize=8)) if hit]
        for record, (hits, count) in results[:values["limit"]]:
            print(f"{head_of(record)}  ({count} lines)")
            for _, number, when, line in hits:
                print(f"    {number}: [{when}] {line}")
        print(f"{len(results)} of {len(found)} sessions" + (f", the newest {values['limit']} shown (--limit)" if len(results) > values["limit"] else ""))
    elif command == "show":
        record = one_record(root, values["session"])
        lines = (root / "metin" / f"{record['name']}.txt").read_text(encoding="utf-8").split("\n")
        print(f"{head_of(record)}\n{record['project']}\n{len(lines)} lines")
        first, last = 1, 60
        if values["lines"]:
            first, last = (int(part) for part in values["lines"].split("-"))
        spans = [(first, last)]
        if values["find"]:
            word, around = fold(values["find"]), values["around"]
            spans = [(n - around, n + around) for n, line in enumerate(lines, 1) if word in fold(line)][:values["limit"]]
        shown = 0
        for first, last in spans:
            first = max(first, shown + 1)
            if first > last:
                continue
            print("-----")
            for number in range(first, min(last, len(lines)) + 1):
                print(f"{number}: {lines[number - 1]}")
            shown = last
    elif command == "record":
        print(json.dumps(one_record(root, values["session"])))


# *** THE COMMANDS

def send(stage, packed):
    """Sends the files of a batch to winpc; stops when one of them is not the same there."""
    batch = f"session-archive-batch-{os.getpid()}.tar"
    sums = {}
    for record, _ in packed:
        name = record["name"]
        sums[f"{name}.tar.zst"] = record["sha256"]["archive"]
        sums[f"{name}.txt"] = record["sha256"]["text"]
        sums[f"{name}.json"] = sha_of_file(Path(stage) / f"{name}.json")
    with tarfile.open(Path(stage) / batch, "w") as tar:
        for name in sums:
            tar.add(Path(stage) / name, arcname=name)
            (Path(stage) / name).unlink()
    subprocess.run(["scp", "-q", str(Path(stage) / batch), f"{HOST}:{batch}"], check=True, stderr=subprocess.DEVNULL)
    # WHY the sums in a file of the batch would not do: they must come from the Mac, not from what was received.
    answer = json.loads(remote("receive", {"batch": batch, "sha256": sums}))
    if answer["wrong"] or set(answer["good"]) != set(sums):
        sys.exit(f"not the same on {HOST}, nothing of this batch was deleted: {answer['wrong'][:3]}")


def delete_local(session, before):
    paths = [Path(path) for path in session["paths"]]
    if state_of(files_of(paths)) != before or session["id"] in open_session_ids():
        print(f"kept, it changed or was opened meanwhile: {session['id']}")
        return False
    for path in paths:
        shutil.rmtree(path) if path.is_dir() else path.unlink()
    return True


def archive(options):
    opened = open_session_ids()
    limit = time.time() - options.days * 86400
    chosen = [session for session in find_sessions() if session["id"] not in opened and session["end"] < limit]
    if options.source:
        chosen = [session for session in chosen if session["source"] == options.source]
    if options.home:
        chosen = [session for session in chosen if session["home"] == options.home]
    if options.only:
        chosen = [session for session in chosen if session["id"].startswith(tuple(options.only))]
    chosen.sort(key=lambda session: session["end"])
    for home in [options.home] if options.home else HOME_NAMES:
        mine = [session["bytes"] for session in chosen if session["home"] == home]
        print(f"{home}: {len(mine)} sessions older than {options.days} days, {sum(mine) / 1e9:.2f} GB")
    if not chosen or not (options.go or options.keep_local):
        print("nothing was moved (--go moves them)" if chosen else "nothing to move")
        return
    titles, moved, freed, started = codex_titles(), 0, 0, time.time()
    batches, size = [[]], 0
    for session in chosen:
        if batches[-1] and size + session["bytes"] > BATCH_BYTES:
            batches.append([])
            size = 0
        batches[-1].append(session)
        size += session["bytes"]
    for number, batch in enumerate(batches, 1):
        if shutil.disk_usage(HOME).free < MIN_FREE_BYTES:
            sys.exit("less than 4 GB free on this disk: stopped")
        with tempfile.TemporaryDirectory(prefix="session-archive-") as stage:
            with concurrent.futures.ProcessPoolExecutor(WORKERS) as pool:
                jobs = [pool.submit(pack, session, stage, titles.get(session["id"], "")) for session in batch]
                packed = [job.result() for job in jobs]
            send(stage, packed)
        for session, (_, before) in zip(batch, packed):
            if not options.keep_local and delete_local(session, before):
                moved += 1
                freed += session["bytes"]
        print(f"batch {number}/{len(batches)}: {len(batch)} sessions on {HOST}, checked; "
              f"{freed / 1e9:.2f} GB deleted here so far ({time.time() - started:.0f} s)", flush=True)
    print(f"{moved} sessions moved, {freed / 1e9:.2f} GB freed")


def restore(options):
    from compression import zstd
    record = json.loads(remote("record", {"session": options.session}))
    target = Path(options.to).expanduser().resolve() if options.to else HOME
    there = [name for name in record["files"] if (target / name).exists()]
    if there:
        sys.exit(f"already there, nothing was written: {target / there[0]}")
    with tempfile.TemporaryDirectory(prefix="session-archive-") as stage:
        file = Path(stage) / "session.tar.zst"
        subprocess.run(["scp", "-q", f"{HOST}:{REMOTE_ROOT}/arsiv/{record['name']}.tar.zst", str(file)], check=True,
                       stderr=subprocess.DEVNULL)
        if sha_of_file(file) != record["sha256"]["archive"]:
            sys.exit("the archive came broken, nothing was written")
        with zstd.open(file, "rb") as packed, tarfile.open(fileobj=packed, mode="r|") as tar:
            tar.extractall(target, filter="data")
    wrong = [name for name, sha in record["files"].items() if sha_of_file(target / name) != sha]
    if wrong:
        sys.exit(f"not the same as it was: {wrong[:3]}")
    for name in record["files"]:
        os.utime(target / name)  # WHY: with its old date the next archive (or the cleanup of Claude Code) takes it again
    print(f"{len(record['files'])} files back in {target}, the same as they were\n{record['title']}\n{record['project']}")
    if record["source"] == "claude" and not options.to:
        home = next(iter(record["files"])).split("/")[0]
        # WHY: Claude Code sees only the sessions of its own folder, and that is .claude when it is told no other.
        setting = "" if home == CLAUDES[0].name else f"CLAUDE_CONFIG_DIR=~/{home} "
        print(f"to go on with it, in that folder: {setting}claude --resume {record['id']}")


def main():
    if sys.argv[1:2] == ["on-winpc"]:
        on_winpc(sys.argv[2], json.loads(Path(sys.argv[3]).read_text(encoding="utf-8")))
        return
    parser = argparse.ArgumentParser(description="The old sessions of Claude Code and Codex on winpc")
    commands = parser.add_subparsers(dest="command", required=True)
    for name in ("search", "list"):
        sub = commands.add_parser(name)
        sub.add_argument("words", nargs="+" if name == "search" else "*")
        sub.add_argument("--source", choices=("claude", "codex"))
        sub.add_argument("--project")
        sub.add_argument("--since")
        sub.add_argument("--until")
        sub.add_argument("--limit", type=int, default=15 if name == "search" else 40)
    sub = commands.add_parser("show")
    sub.add_argument("session")
    sub.add_argument("--find")
    sub.add_argument("--lines")
    sub.add_argument("--around", type=int, default=12)
    sub.add_argument("--limit", type=int, default=5)
    sub = commands.add_parser("restore")
    sub.add_argument("session")
    sub.add_argument("--to")
    sub = commands.add_parser("archive")
    sub.add_argument("--days", type=float, default=7)
    sub.add_argument("--source", choices=("claude", "codex"))
    sub.add_argument("--home", choices=HOME_NAMES)
    sub.add_argument("--only", action="append")
    sub.add_argument("--go", action="store_true")
    sub.add_argument("--keep-local", action="store_true")
    options = parser.parse_args()
    if options.command == "archive":
        archive(options)
    elif options.command == "restore":
        restore(options)
    else:
        print(remote(options.command, vars(options)), end="")


if __name__ == "__main__":
    main()
