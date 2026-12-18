-- Cantidad de números por tabla (00 .. size-1), máximo 100 (00-99)
ALTER TABLE "Board" ADD COLUMN "size" INTEGER NOT NULL DEFAULT 100;

-- El número 100 ya no existe: se elimina de las tablas existentes (su historial se borra en cascada)
DELETE FROM "Ticket" WHERE "number" >= 100;
