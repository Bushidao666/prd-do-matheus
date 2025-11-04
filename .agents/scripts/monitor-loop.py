#!/usr/bin/env python3
import json
import datetime
from collections import deque
from pathlib import Path

BASE = Path(".agents")
COORD = BASE / "coordination"
PROGRESS = BASE / "progress"


def tail_jsonl(path: Path, limit: int = 200):
    items: deque = deque(maxlen=limit)
    if not path.exists():
        return []
    with path.open() as fh:
        for raw in fh:
            raw = raw.strip()
            if not raw:
                continue
            try:
                items.append(json.loads(raw))
            except json.JSONDecodeError:
                continue
    return list(items)


def main():
    now = datetime.datetime.now().isoformat()
    print(f"===== SNAPSHOT {now} =====")

    questions = tail_jsonl(COORD / "questions.jsonl")
    waiting = [q for q in questions if q.get("status") == "waiting"][-5:]
    if waiting:
        print("Pending questions:")
        for q in waiting:
            print(f"  [{q.get('from')} → {q.get('to')}] {q.get('question')}")
    else:
        print("Pending questions: none")

    notifications = tail_jsonl(COORD / "notifications.jsonl")
    blockers = [n for n in notifications if n.get("type") == "blocker"][-5:]
    if blockers:
        print("Blockers:")
        for b in blockers:
            print(f"  [{b.get('from')}] {b.get('message')}")
    else:
        print("Blockers: none")

    completions = [n for n in notifications if n.get("type") == "completion"][-5:]
    if completions:
        print("Recent completions:")
        for c in completions:
            print(f"  [{c.get('from')}] {c.get('message')}")
    else:
        print("Recent completions: none")

    print("Agent status:")
    for path in sorted(PROGRESS.glob("subagent-*.json")):
        try:
            data = json.loads(path.read_text())
        except json.JSONDecodeError:
            continue
        agent = data.get("agent")
        status = data.get("status")
        phase = data.get("current_phase") or data.get("phase") or "n/a"
        updated = data.get("last_updated") or data.get("started_at") or "n/a"
        print(f"  {agent}: {status} (phase: {phase}) last: {updated}")
    for path in sorted(PROGRESS.glob("codex-*.json")):
        try:
            data = json.loads(path.read_text())
        except json.JSONDecodeError:
            continue
        agent = data.get("agent")
        status = data.get("status")
        progress = data.get("progress") or "n/a"
        updated = data.get("last_updated") or data.get("started_at") or "n/a"
        print(f"  {agent}: {status} progress: {progress} last: {updated}")


if __name__ == "__main__":
    main()

