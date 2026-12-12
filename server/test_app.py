"""Run only with TEST_DATABASE_URL. Each run creates and drops its own isolated schema."""
import os
import secrets
from uuid import uuid4

import psycopg
import pyotp
from fastapi.testclient import TestClient
from psycopg import sql
from psycopg.conninfo import make_conninfo

from . import app as a
from .backup import restore, snapshot


def test_flow(monkeypatch, tmp_path):
    dsn = os.environ["TEST_DATABASE_URL"]
    schema = "test_" + uuid4().hex
    with psycopg.connect(dsn, autocommit=True) as db:
        db.execute(sql.SQL("CREATE SCHEMA {}").format(sql.Identifier(schema)))
        try:
            monkeypatch.setenv("DATABASE_URL", make_conninfo(dsn, options="-c search_path="+schema))
            monkeypatch.delenv("BACKUP_DIR", raising=False)
            monkeypatch.delenv("PUBLIC_ORIGIN", raising=False)
            monkeypatch.setenv("OWNER_TOTP_SECRET", pyotp.random_base32())
            a.init()
            flow(monkeypatch, tmp_path)
        finally:
            db.execute(sql.SQL("DROP SCHEMA {} CASCADE").format(sql.Identifier(schema)))


def flow(env, tmp):
    def client():
        return TestClient(a.app, base_url="https://testserver", headers={"X-Costa":"1"})
    p, admin, other = client(), client(), client()
    pwd = secrets.token_hex(16)
    user = dict(login="Player",password=pwd,repeat=pwd)
    assert 'name="costa-api"' in p.get('/').text
    assert p.post("/api/register",json=user,headers={"origin":"https://invalid.test"}).status_code==403
    assert p.post("/api/register",json=dict(user,repeat="!")).status_code==400
    r = p.post("/api/register",json=user)
    assert r.status_code==200, r.text
    assert "HttpOnly" in r.headers["set-cookie"] and "Secure" in r.headers["set-cookie"]
    assert other.post("/api/register",json=dict(user,login="player")).status_code==409
    code = r.json()["codes"][0]
    state = r.json()["state"]
    state.update(chapter=2,cash=777,location={"x":2,"z":3},stats={"jobs":4})
    assert p.post("/api/save",json=dict(state=state,revision=0)).json()["revision"]==1
    assert p.post("/api/save",json=dict(state=state,revision=0)).status_code==409
    assert p.get("/owner").status_code==403
    assert p.post("/api/admin/list",json={}).status_code==403
    assert admin.post("/api/register",json=dict(user,login="owner")).status_code==200
    with a.db() as c:
        rows = c.execute("SELECT id,login,password_hash,recovery FROM players ORDER BY login").fetchall()
        assert rows[1]["password_hash"].startswith("$argon2id$") and code not in rows[1]["recovery"]
        uid = str(rows[1]["id"])
        env.setenv("OWNER_ID",str(rows[0]["id"]))
    assert admin.get("/owner").status_code==200
    assert admin.get("/admin").status_code==403
    assert admin.post("/api/admin/change",json=dict(op="ban",player=uid)).status_code==403
    assert admin.post("/api/verify",json={"otp":"bad"}).status_code==403
    otp = pyotp.TOTP(os.environ["OWNER_TOTP_SECRET"]).now()
    assert admin.post("/api/verify",json={"otp":otp}).status_code==200
    assert admin.post("/api/verify",json={"otp":otp}).status_code==403
    assert admin.get("/admin").status_code==200
    def change(op,n=0,text=""):
        r=admin.post("/api/admin/change",json=dict(op=op,player=uid,amount=n,text=text))
        assert r.status_code==200, (op,r.text)
    change("notify",text="News")
    change("event",50,"Race")
    reply=p.post("/api/save",json=dict(state=state,revision=1)).json()
    assert reply["news"]==["News"] and reply["event"]["bonus"]==50
    change("stop")
    change("item",text="runner")
    change("balance",123)
    change("vehicle",2)
    a.record("error","test")
    for q in ["play",uid]:
        results=admin.post("/api/admin/list",json={"q":q}).json()
        row,=results["players"]
        assert row["cash"]==123 and "runner" in row["items"] and row["vehicles"]==[2]
        assert results["active"]==2 and results["records"][0]["kind"]=="error"
    change("remove",2)
    change("ban")
    assert p.post("/api/save",json=dict(state=state,revision=2)).status_code==401
    assert other.post("/api/login",json=user).status_code==401
    change("unban")
    assert p.post("/api/login",json=user).json()["state"]["cash"]==123
    new=secrets.token_hex(16)
    reset=dict(user,code=code,password=new,repeat=new)
    assert other.post("/api/recover",json=reset).status_code==200
    assert p.post("/api/save",json=dict(state=state,revision=2)).status_code==401
    assert p.post("/api/recover",json=reset).status_code==401
    assert other.post("/api/logout",json={}).status_code==200
    assert other.post("/api/save",json=dict(state=state,revision=2)).status_code==401
    assert p.post("/api/login",json=reset).status_code==200
    for _ in range(9):
        r=p.post("/api/login",json=dict(user,login="nobody"))
    assert r.status_code==429
    env.setenv("BACKUP_DIR",str(tmp))
    dest=snapshot()
    assert dest.stat().st_mode & 0o077==0
    with a.db() as c:
        c.execute("TRUNCATE players,sessions,events,records")
    restore(dest)
    with a.db() as c:
        assert c.execute("SELECT count(*) n FROM players").fetchone()["n"]==2
        assert c.execute("SELECT count(*) n FROM sessions").fetchone()["n"]==0
