-- Aditivo: enlace privado de calendario por cuenta. Solo guarda el hash del enlace, nunca el enlace.
BEGIN;
CREATE TABLE IF NOT EXISTS calendar_feeds (
 id SERIAL PRIMARY KEY,
 "userId" INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT ON UPDATE CASCADE,
 "tokenHash" TEXT NOT NULL,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 state BOOLEAN NOT NULL DEFAULT true
);
CREATE UNIQUE INDEX IF NOT EXISTS "calendar_feeds_userId_key" ON calendar_feeds("userId");
CREATE UNIQUE INDEX IF NOT EXISTS "calendar_feeds_tokenHash_key" ON calendar_feeds("tokenHash");
COMMIT;
