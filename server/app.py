"""Costa Luz companion origin. Run from the repository root behind HTTPS."""
import asyncio
import hashlib
import hmac
import os
import re
import secrets
import time
from contextlib import asynccontextmanager, suppress
from pathlib import Path
from uuid import UUID

import psycopg
import pyotp
from argon2 import PasswordHasher, Type
from argon2.exceptions import VerificationError
from fastapi import FastAPI, HTTPException, Request, Response
from fastapi.responses import FileResponse, HTMLResponse, JSONResponse
from psycopg.rows import dict_row
from psycopg.types.json import Jsonb
from pydantic import BaseModel, Field

from .backup import snapshot

HERE = Path(__file__).parent
COOKIE = "__Host-luz"
hasher = PasswordHasher(type=Type.ID, time_cost=3, memory_cost=65536, parallelism=2)
dummy = hasher.hash(secrets.token_hex(24))


def db():
    return psycopg.connect(os.environ["DATABASE_URL"], row_factory=dict_row)


def init():
    with db() as c:
        c.execute((HERE / "schema.sql").read_text())


def record(kind, detail):
    with suppress(Exception), db() as c:
        c.execute("INSERT INTO records(kind,detail) VALUES(%s,%s)", (kind, detail))


async def daily():
    while True:
        try:
            await asyncio.to_thread(snapshot)
        except Exception as exc:
            await asyncio.to_thread(record, "error", "Backup " + type(exc).__name__)
        await asyncio.sleep(86400)


@asynccontextmanager
async def startup(app):
    init()
    task = asyncio.create_task(daily()) if os.getenv("BACKUP_DIR") else None
    yield
    if task:
        task.cancel()
        with suppress(asyncio.CancelledError):
            await task


app = FastAPI(lifespan=startup, docs_url=None, redoc_url=None, openapi_url=None)


@app.middleware("http")
async def protect(req: Request, next_handler):
    if req.method == "POST":
        size = req.headers.get("content-length", "")
        if not size.isdigit() or int(size) > 65536:
            return Response(status_code=413)
        origin = req.headers.get("origin")
        allowed = os.getenv("PUBLIC_ORIGIN") or str(req.base_url).rstrip("/")
        if (origin and origin != allowed) or req.headers.get("x-costa") != "1":
            return Response(status_code=403)
    try:
        res = await next_handler(req)
    except Exception as exc:
        # Never persist raw request bodies, passwords or database exception strings.
        await asyncio.to_thread(record, "error", type(exc).__name__)
        res = JSONResponse({"detail": "Server error"}, status_code=500)
    res.headers["Cache-Control"] = "no-store"
    res.headers["X-Content-Type-Options"] = "nosniff"
    res.headers["Referrer-Policy"] = "no-referrer"
    res.headers["Content-Security-Policy"] = ("default-src 'self'; img-src 'self' data: blob:; "
        "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; font-src 'self' data:; "
        "style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'")
    return res


@app.get("/")
def game():
    return HTMLResponse((HERE.parent / "index.html").read_text().replace(
        "<head>", '<head><meta name="costa-api" content="1">', 1))


@app.get("/CostaLuz.zip")
def download():
    return FileResponse(HERE.parent / "CostaLuz.zip")


def digest(value):
    return hashlib.sha256(value.encode()).hexdigest()


def throttle(req, key):
    # Separate transaction keeps failed attempts counted after an authentication rollback.
    with db() as c:
        c.execute("DELETE FROM throttle WHERE started < now()-interval '1 minute'")
        c.execute("DELETE FROM sessions WHERE expires < now() OR seen < now()-interval '45 minutes'")
        for value, limit in [("ip:" + req.client.host, 40), ("user:" + key, 8)]:
            n = c.execute("""INSERT INTO throttle VALUES (%s,now(),1)
              ON CONFLICT (key) DO UPDATE SET count=throttle.count+1 RETURNING count""",
                          (digest(value),)).fetchone()["count"]
            if n > limit:
                c.commit()
                raise HTTPException(429)


def current(c, req, owner=False, otp=True):
    token = digest(req.cookies.get(COOKIE, ""))
    row = c.execute("""UPDATE sessions s SET seen=now() FROM players p
       WHERE p.id=s.player AND token=%s AND expires>now() AND seen>now()-interval '45 minutes'
       AND NOT p.banned RETURNING p.id,p.login,s.elevated_until>now() AS verified""",
                    (token,)).fetchone()
    if not row:
        raise HTTPException(401)
    if owner and (str(row["id"]) != os.getenv("OWNER_ID") or (otp and not row["verified"])):
        raise HTTPException(403)
    return row["id"]


class Credentials(BaseModel):
    login: str = Field(max_length=24)
    password: str = Field(min_length=10, max_length=128)
    repeat: str | None = None
    code: str | None = None


@app.post("/api/register")
@app.post("/api/login")
@app.post("/api/recover")
def auth(req: Request, res: Response, body: Credentials):
    name = body.login.strip().lower()
    op = req.url.path.split("/")[-1]
    if not re.fullmatch(r"[a-zа-яё0-9_-]{3,24}", name):
        raise HTTPException(400)
    if op != "login" and body.repeat != body.password:
        raise HTTPException(400)
    throttle(req, name)
    codes = [secrets.token_hex(16) for _ in range(3)] if op != "login" else None
    with db() as c:
        if op == "register":
            player = c.execute("""INSERT INTO players(login,password_hash,recovery)
                VALUES (%s,%s,%s) ON CONFLICT DO NOTHING RETURNING *""",
                (name, hasher.hash(body.password), list(map(digest, codes)))).fetchone()
            if not player:
                raise HTTPException(409)
        else:
            player = c.execute("SELECT * FROM players WHERE login=%s FOR UPDATE", (name,)).fetchone()
            if op == "login":
                try:
                    hasher.verify(player["password_hash"] if player else dummy, body.password)
                except VerificationError:
                    raise HTTPException(401)
            if not player or player["banned"]:
                raise HTTPException(401)
            if op == "recover":
                check = digest((body.code or "").strip().lower())
                if not any(hmac.compare_digest(x, check) for x in player["recovery"]):
                    raise HTTPException(401)
                c.execute("UPDATE players SET password_hash=%s,recovery=%s WHERE id=%s",
                          (hasher.hash(body.password), list(map(digest, codes)), player["id"]))
                c.execute("DELETE FROM sessions WHERE player=%s", (player["id"],))
        token = secrets.token_urlsafe(36)
        c.execute("INSERT INTO sessions(token,player,expires) VALUES (%s,%s,now()+interval '12 hours')",
                  (digest(token), player["id"]))
        res.set_cookie(COOKIE, token, max_age=43200, secure=True, httponly=True, samesite="strict", path="/")
        return {"state": player["state"], "codes": codes, "revision": player["revision"]}


@app.post("/api/logout")
def logout(req: Request, res: Response):
    with db() as c:
        c.execute("DELETE FROM sessions WHERE token=%s", (digest(req.cookies.get(COOKIE, "")),))
    res.delete_cookie(COOKIE, secure=True, httponly=True, samesite="strict")
    return {"ok": True}


class Progress(BaseModel):
    revision: int = Field(ge=0)
    state: dict


@app.post("/api/save")
def save(req: Request, body: Progress):
    state = body.state
    for field in ("cash", "bank"):
        if type(state.get(field, 0)) is not int or not 0 <= state.get(field, 0) <= 10**9:
            raise HTTPException(400)
    if any(k in state for k in ["password", "login", "code", "repeat", "__proto__", "constructor"]):
        raise HTTPException(400)
    with db() as c:
        uid = current(c, req)
        row = c.execute("SELECT revision,news FROM players WHERE id=%s FOR UPDATE", (uid,)).fetchone()
        if row["revision"] != body.revision:
            raise HTTPException(409)
        c.execute("UPDATE players SET state=%s, revision=revision+1, news='{}' WHERE id=%s",
                  (Jsonb(state), uid))
        event = c.execute("SELECT id,text,bonus FROM events WHERE active ORDER BY created DESC LIMIT 1").fetchone()
        return dict(revision=body.revision+1, news=row["news"], event=event)


@app.get("/owner")
def challenge(req: Request):
    with db() as c:
        current(c, req, True, False)
    return HTMLResponse((HERE / "challenge.in").read_text())


@app.post("/api/verify")
def verify(req: Request, body: dict):
    with db() as c:
        uid = current(c, req, True, False)
        throttle(req, "totp:" + str(uid))
        secret = os.getenv("OWNER_TOTP_SECRET")
        code = str(body.get("otp", ""))
        now = int(time.time())
        if not secret or not re.fullmatch("[0-9]{6}", code) or not pyotp.TOTP(secret).verify(code, for_time=now):
            raise HTTPException(403)
        if not c.execute("UPDATE players SET last_totp=%s WHERE id=%s AND last_totp<%s",
                         (now//30, uid, now//30)).rowcount:
            raise HTTPException(403)
        c.execute("UPDATE sessions SET elevated_until=now()+interval '15 minutes' WHERE token=%s",
                  (digest(req.cookies.get(COOKIE, "")),))
        c.execute("INSERT INTO records(kind,actor,detail) VALUES ('admin',%s,'2FA')", (uid,))
        return {"ok": True}


@app.get("/admin")
def panel(req: Request):
    with db() as c:
        current(c, req, True)
    return HTMLResponse((HERE / "panel.in").read_text())


@app.post("/api/admin/list")
def listing(req: Request, body: dict):
    with db() as c:
        current(c, req, True)
        q = '%' + str(body.get("q", ""))[:50] + '%'
        rows = c.execute("""SELECT id,login,created,banned,state->'cash' cash,state->'stats' stats,
        state->'owned' items,state->'vehicles' vehicles,state->'chapter' chapter
        FROM players WHERE login ILIKE %s OR id::text ILIKE %s ORDER BY created DESC LIMIT 80 OFFSET %s""",
        (q, q, max(0, int(body.get("page", 0)))*80)).fetchall()
        active = c.execute("""SELECT COUNT(DISTINCT player) AS n FROM sessions
          WHERE expires>now() AND seen>now()-interval '2 minutes'""").fetchone()["n"]
        records = c.execute("SELECT * FROM records ORDER BY created DESC LIMIT 100").fetchall()
        events = c.execute("SELECT * FROM events ORDER BY created DESC LIMIT 10").fetchall()
        return dict(players=rows, active=active, records=records, events=events)


class Change(BaseModel):
    op: str
    player: UUID | None = None
    text: str = Field(default="", max_length=240)
    amount: int = Field(default=0, ge=0, le=10**9)


@app.post("/api/admin/change")
def change(req: Request, body: Change):
    with db() as c:
        actor = current(c, req, True)
        uid, op, n, text = body.player, body.op, body.amount, body.text.strip()
        if op in ("event", "stop"):
            c.execute("UPDATE events SET active=false WHERE active")
            if op == "event":
                if not text or n > 5000:
                    raise HTTPException(400)
                c.execute("INSERT INTO events(text,bonus) VALUES(%s,%s)", (text,n))
        elif op == "notify" and text:
            c.execute("UPDATE players SET news=array_prepend(%s,news[1:19]) WHERE %s::uuid IS NULL OR id=%s",
                      (text, uid, uid))
        else:
            row = c.execute("SELECT state FROM players WHERE id=%s FOR UPDATE", (uid,)).fetchone()
            if not row:
                raise HTTPException(404)
            st = row["state"]
            if op in ("ban", "unban") and uid != actor:
                c.execute("UPDATE players SET banned=%s WHERE id=%s", (op=="ban", uid))
                if op == "ban":
                    c.execute("DELETE FROM sessions WHERE player=%s", (uid,))
            else:
                if op == "balance":
                    st["cash"] = n
                elif op == "item" and text in ("runner","power","ocean","midnight","peach","white","cyan","orange","berry","stone"):
                    if text not in st["owned"]:
                        st["owned"].append(text)
                elif op in ("vehicle", "remove") and n in range(4):
                    cars = set(st.get("vehicles", []))
                    (cars.add if op == "vehicle" else cars.discard)(n)
                    st["vehicles"] = sorted(cars)
                else:
                    raise HTTPException(400)
                c.execute("UPDATE players SET state=%s,revision=revision+1 WHERE id=%s", (Jsonb(st), uid))
        c.execute("INSERT INTO records(kind,actor,target,detail) VALUES ('admin',%s,%s,%s)",
                  (actor, uid, f"{op} {n} {text}"))
        return {"ok": True}
