-- Additive storage. Existing business tables are untouched.
CREATE TABLE IF NOT EXISTS "request_rate_limits" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "hits" INTEGER NOT NULL DEFAULT 0,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "state" BOOLEAN NOT NULL DEFAULT true
);
CREATE INDEX IF NOT EXISTS "request_rate_limits_expires_at_idx"
ON "request_rate_limits"("expires_at");
