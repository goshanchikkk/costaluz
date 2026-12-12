"""Consistent game-data snapshots. No session cookies or 2FA keys are copied."""
import json
import os
import sys
import time
from pathlib import Path
import psycopg
from psycopg import sql

TABLES = ("players", "events", "records")


def snapshot():
    folder = Path(os.environ["BACKUP_DIR"]).resolve()
    if folder.is_relative_to(Path(__file__).resolve().parents[1]):
        raise ValueError("Store backups outside the game repository")
    folder.mkdir(mode=0o700, parents=True, exist_ok=True)
    name = folder / f"luz-{time.time_ns()}.json"
    temp = name.with_suffix(".partial")
    with psycopg.connect(os.environ["DATABASE_URL"]) as c:
        c.execute("SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY")
        data = {t: c.execute(sql.SQL("SELECT to_jsonb(r) FROM {} r").format(sql.Identifier(t))).fetchall()
                for t in TABLES}
    with os.fdopen(os.open(temp, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600), "w") as out:
        json.dump({t: [r[0] for r in rows] for t, rows in data.items()}, out)
        out.flush()
        os.fsync(out.fileno())
    temp.replace(name)
    for old in sorted(folder.glob("luz-[0-9]*.json"))[:-14]:
        old.unlink()
    return name


def restore(path):
    data = json.loads(Path(path).read_text())
    with psycopg.connect(os.environ["DATABASE_URL"]) as c:
        for t in TABLES:
            name = sql.Identifier(t)
            c.execute(sql.SQL("LOCK {} IN EXCLUSIVE MODE").format(name))
            if c.execute(sql.SQL("SELECT 1 FROM {} LIMIT 1").format(name)).fetchone():
                raise RuntimeError("Restore requires a freshly initialized, empty database")
            c.execute(sql.SQL("INSERT INTO {} SELECT * FROM jsonb_populate_recordset(NULL::{}, %s::jsonb)")
                      .format(name, name), (json.dumps(data[t]),))


if __name__ == "__main__":
    if len(sys.argv) == 1:
        print(snapshot())
    elif len(sys.argv) == 3 and sys.argv[1] == "restore":
        restore(sys.argv[2])
    else:
        sys.exit("python -m server.backup [restore filename]")
