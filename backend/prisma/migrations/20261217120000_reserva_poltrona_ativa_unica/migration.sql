-- Garante no banco: nunca duas reservas ativas na mesma poltrona da mesma viagem.
-- Prisma não suporta índice parcial no schema, por isso fica só na migration.
CREATE UNIQUE INDEX "reservas_poltrona_ativa"
  ON "reservas" ("viagemId", "poltronaNumero")
  WHERE "status" IN ('em_reserva', 'confirmada', 'bloqueada');
