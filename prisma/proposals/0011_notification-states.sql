-- Aditivo: qué avisos leyó o archivó cada persona. No cambia avisos, citas ni otras filas existentes.
BEGIN;
CREATE TABLE IF NOT EXISTS notification_states (
 id SERIAL PRIMARY KEY,
 "userId" INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT ON UPDATE CASCADE,
 "notificationId" INTEGER NOT NULL REFERENCES notifications(id) ON DELETE CASCADE ON UPDATE CASCADE,
 "readAt" TIMESTAMP(3),
 "archivedAt" TIMESTAMP(3),
 state BOOLEAN NOT NULL DEFAULT true
);
CREATE UNIQUE INDEX IF NOT EXISTS "notification_states_userId_notificationId_key" ON notification_states ("userId", "notificationId");
CREATE INDEX IF NOT EXISTS "notification_states_notificationId_idx" ON notification_states ("notificationId");
CREATE INDEX IF NOT EXISTS "notifications_appointmentId_idx" ON notifications ("appointmentId");
COMMIT;
