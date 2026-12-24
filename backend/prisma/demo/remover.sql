-- Apaga só os dados da demonstração (telefones 55 86 9 0000-00xx e bloqueios "DEMO:").
DELETE FROM "bloqueios" WHERE "motivo" LIKE 'DEMO:%';
DELETE FROM "reservas" WHERE "telefone" LIKE '55869000000__' RETURNING "id", "nome";
