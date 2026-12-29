-- Aditivo: permiso para recordatorios por WhatsApp y registro de cada envío. No guarda el texto enviado.
BEGIN;
CREATE TABLE IF NOT EXISTS whatsapp_consents (
 id SERIAL PRIMARY KEY,
 "userId" INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT ON UPDATE CASCADE,
 phone VARCHAR(15) NOT NULL,
 version TEXT NOT NULL,
 "acceptedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 "revokedAt" TIMESTAMP(3),
 state BOOLEAN NOT NULL DEFAULT true
);
CREATE INDEX IF NOT EXISTS "whatsapp_consents_userId_state_idx" ON whatsapp_consents("userId", state);
CREATE TABLE IF NOT EXISTS appointment_reminders (
 id SERIAL PRIMARY KEY,
 "appointmentId" INTEGER NOT NULL REFERENCES appointments(id) ON DELETE RESTRICT ON UPDATE CASCADE,
 "dueDate" TIMESTAMP(3) NOT NULL,
 status TEXT NOT NULL,
 attempts INTEGER NOT NULL DEFAULT 1,
 "messageId" TEXT,
 "errorCode" TEXT,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 "updatedAt" TIMESTAMP(3) NOT NULL,
 state BOOLEAN NOT NULL DEFAULT true
);
CREATE UNIQUE INDEX IF NOT EXISTS "appointment_reminders_appointmentId_dueDate_key" ON appointment_reminders("appointmentId", "dueDate");
CREATE INDEX IF NOT EXISTS "appointment_reminders_createdAt_idx" ON appointment_reminders("createdAt");
COMMIT;
