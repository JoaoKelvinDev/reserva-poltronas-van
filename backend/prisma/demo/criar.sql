-- Demonstração: preenche a viagem de HOJE com passageiros fictícios.
-- Todos os telefones usam a faixa inventada 55 86 9 0000-00xx, que identifica a demonstração.
-- Pode rodar de novo: refaz só os dados fictícios e nunca mexe em reserva real.

DELETE FROM "reservas" WHERE "telefone" LIKE '55869000000__';
DELETE FROM "bloqueios" WHERE "motivo" LIKE 'DEMO:%';

INSERT INTO "bloqueios" ("viagemId", "poltrona", "motivo")
SELECT v."id", 15, 'DEMO: bagagem e encomendas'
FROM "viagens" v
WHERE v."data" = (now() AT TIME ZONE 'America/Fortaleza')::date
  AND v."status" = 'aberta'
  AND NOT EXISTS (
    SELECT 1 FROM "reservas" r
    WHERE r."viagemId" = v."id" AND r."poltronaNumero" = 15
      AND r."status" IN ('em_reserva', 'confirmada', 'bloqueada')
  )
ON CONFLICT DO NOTHING;

-- "expiraEm" fica nulo para as reservas "Aguardando" não vencerem durante a apresentação.
INSERT INTO "reservas"
  ("viagemId", "poltronaNumero", "nome", "telefone", "embarque", "desembarque",
   "status", "pagamentoForma", "pagamentoStatus", "expiraEm")
SELECT
  v."id", d.poltrona, d.nome, '55869000000' || lpad(d.poltrona::text, 2, '0'),
  CASE WHEN m."origem" = 'Teresina' THEN 'POSTO KM1' ELSE 'Praça da Igreja' END,
  CASE WHEN m."origem" = 'Teresina' THEN NULL ELSE 'Casa de apoio de Paes Landim' END,
  d.status, d.forma, d.pagamento, NULL
FROM "viagens" v
JOIN "modelos_viagem" m ON m."id" = v."modeloId"
CROSS JOIN (VALUES
  (1,  'Maria das Dores Lima',     'confirmada', 'pix_antecipado', 'pago'),
  (2,  'Antônio Carlos Lima',      'confirmada', 'pix_antecipado', 'pago'),
  (3,  'Francisca Alves Moura',    'confirmada', 'no_embarque',    'pendente'),
  (4,  'Pedro Henrique Moura',     'confirmada', 'no_embarque',    'pendente'),
  (6,  'José Ribamar Costa',       'confirmada', 'pix_antecipado', 'pago'),
  (7,  'Juliana Rocha Barros',     'confirmada', 'pix_antecipado', 'pago'),
  (8,  'Lucas Rocha Barros',       'confirmada', 'pix_antecipado', 'pago'),
  (9,  'Raimunda Nonata Pereira',  'confirmada', 'no_embarque',    'pago'),
  (10, 'Camila Sousa Martins',     'em_reserva', 'pix_antecipado', 'pendente'),
  (12, 'Gabriel Nunes Carvalho',   'confirmada', 'no_embarque',    'pendente'),
  (13, 'Beatriz Araújo Freitas',   'em_reserva', 'no_embarque',    'pendente')
) AS d(poltrona, nome, status, forma, pagamento)
WHERE v."data" = (now() AT TIME ZONE 'America/Fortaleza')::date
  AND v."status" = 'aberta'
  AND NOT EXISTS (
    SELECT 1 FROM "bloqueios" b WHERE b."viagemId" = v."id" AND b."poltrona" = d.poltrona
  )
ON CONFLICT DO NOTHING;

SELECT "viagemId", "poltronaNumero", "nome", "status", "pagamentoStatus"
FROM "reservas" WHERE "telefone" LIKE '55869000000__' ORDER BY "poltronaNumero";
