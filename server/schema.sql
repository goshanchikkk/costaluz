CREATE TABLE IF NOT EXISTS players (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 login text UNIQUE NOT NULL, password_hash text NOT NULL,
 recovery text[] NOT NULL,
 created timestamptz NOT NULL DEFAULT now(),
 banned boolean NOT NULL DEFAULT false,
 state jsonb NOT NULL DEFAULT '{"cash":1250,"owned":["scarlet","stock"],"vehicles":[],"properties":[],"chapter":0,"stats":{},"badges":[]}',
 revision bigint NOT NULL DEFAULT 0,
 last_totp bigint NOT NULL DEFAULT 0,
 news text[] NOT NULL DEFAULT '{}'
);
CREATE TABLE IF NOT EXISTS sessions (
 token text PRIMARY KEY, player uuid NOT NULL REFERENCES players(id),
 expires timestamptz NOT NULL, seen timestamptz NOT NULL DEFAULT now(),
 elevated_until timestamptz
);
CREATE INDEX IF NOT EXISTS player_sessions ON sessions(player);
CREATE TABLE IF NOT EXISTS throttle (
 key text PRIMARY KEY, started timestamptz NOT NULL, count int NOT NULL
);
CREATE TABLE IF NOT EXISTS records (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), created timestamptz NOT NULL DEFAULT now(),
 kind text NOT NULL, actor uuid, target uuid, detail text
);
CREATE INDEX IF NOT EXISTS recent_records ON records(kind,created DESC);
CREATE TABLE IF NOT EXISTS events (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), created timestamptz NOT NULL DEFAULT now(),
 active boolean NOT NULL DEFAULT true, text text NOT NULL, bonus int NOT NULL
);
