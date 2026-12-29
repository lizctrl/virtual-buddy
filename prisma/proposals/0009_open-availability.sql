-- Aditivo: lugar opcional y reemplazo del horario habitual en las aperturas por fecha, y marca del horario
-- habitual para poder guardarlo sin lugar. No cambia filas existentes.
BEGIN;
ALTER TABLE working_hours ADD COLUMN IF NOT EXISTS managed BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE availability ADD COLUMN IF NOT EXISTS "venueId" INTEGER;
ALTER TABLE availability ADD COLUMN IF NOT EXISTS "replacesWeekly" BOOLEAN NOT NULL DEFAULT false;
DO $$ BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'availability_venueId_fkey') THEN
  ALTER TABLE availability ADD CONSTRAINT "availability_venueId_fkey"
   FOREIGN KEY ("venueId") REFERENCES venues(id) ON DELETE RESTRICT ON UPDATE CASCADE;
 END IF;
END $$;
COMMIT;
