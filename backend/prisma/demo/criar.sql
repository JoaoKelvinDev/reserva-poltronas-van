-- Demonstração: preenche a viagem de UM dia com passageiros fictícios.
-- Troque a data abaixo pelo dia que vai apresentar (AAAA-MM-DD).
-- Todos os telefones usam a faixa inventada 55 86 9 0000-00xx, que identifica a demonstração.
-- Pode rodar de novo: refaz só os dados fictícios desse dia e nunca mexe em reserva real.
SELECT set_config('demo.dia', '2026-12-25', false);

DELETE FROM "reservas" r USING "viagens" v
WHERE v."id" = r."viagemId" AND v."data" = current_setting('demo.dia')::date
  AND r."telefone" LIKE '55869000000__';
DELETE FROM "bloqueios" b USING "viagens" v
WHERE v."id" = b."viagemId" AND v."data" = current_setting('demo.dia')::date
  AND b."motivo" LIKE 'DEMO:%';

INSERT INTO "bloqueios" ("viagemId", "poltrona", "motivo")
SELECT v."id", 15, 'DEMO: bagagem e encomendas'
FROM "viagens" v
WHERE v."data" = current_setting('demo.dia')::date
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
  v."id", d.poltrona, d.nome, '55869000000' || d.final, d.embarque,
  CASE WHEN m."origem" = 'Paes Landim' THEN 'Casa de apoio de Paes Landim' END,
  d.status, d.forma, d.pagamento, NULL
FROM "viagens" v
JOIN "modelos_viagem" m ON m."id" = v."modeloId"
JOIN (VALUES
  ('Paes Landim', 1,  '01', 'Maria das Dores Lima',     'Praça da Igreja', 'confirmada', 'pix_antecipado', 'pago'),
  ('Paes Landim', 2,  '02', 'Antônio Carlos Lima',      'Praça da Igreja', 'confirmada', 'pix_antecipado', 'pago'),
  ('Paes Landim', 3,  '03', 'Francisca Alves Moura',    'Praça da Igreja', 'confirmada', 'no_embarque',    'pendente'),
  ('Paes Landim', 4,  '04', 'Pedro Henrique Moura',     'Praça da Igreja', 'confirmada', 'no_embarque',    'pendente'),
  ('Paes Landim', 6,  '06', 'José Ribamar Costa',       'Praça da Igreja', 'confirmada', 'pix_antecipado', 'pago'),
  ('Paes Landim', 7,  '07', 'Juliana Rocha Barros',     'Praça da Igreja', 'confirmada', 'pix_antecipado', 'pago'),
  ('Paes Landim', 8,  '08', 'Lucas Rocha Barros',       'Praça da Igreja', 'confirmada', 'pix_antecipado', 'pago'),
  ('Paes Landim', 9,  '09', 'Raimunda Nonata Pereira',  'Praça da Igreja', 'confirmada', 'no_embarque',    'pago'),
  ('Paes Landim', 10, '10', 'Camila Sousa Martins',     'Praça da Igreja', 'em_reserva', 'pix_antecipado', 'pendente'),
  ('Paes Landim', 12, '12', 'Gabriel Nunes Carvalho',   'Praça da Igreja', 'confirmada', 'no_embarque',    'pendente'),
  ('Paes Landim', 13, '13', 'Beatriz Araújo Freitas',   'Praça da Igreja', 'em_reserva', 'no_embarque',    'pendente'),
  ('Teresina',    1,  '21', 'Sebastião Gomes Teixeira', 'POSTO KM1', 'confirmada', 'pix_antecipado', 'pago'),
  ('Teresina',    2,  '22', 'Luzia Gomes Teixeira',     'POSTO KM1', 'confirmada', 'pix_antecipado', 'pago'),
  ('Teresina',    4,  '24', 'Mateus Ribeiro Dias',      'Posto RSA Teresina', 'confirmada', 'no_embarque', 'pendente'),
  ('Teresina',    5,  '25', 'Larissa Ribeiro Dias',     'Posto RSA Teresina', 'confirmada', 'no_embarque', 'pendente'),
  ('Teresina',    6,  '26', 'Terezinha Melo Batista',   'Casa de apoio de Paes Landim', 'confirmada', 'pix_antecipado', 'pago'),
  ('Teresina',    7,  '27', 'Rafael Cardoso Leal',      'POSTO KM1', 'em_reserva', 'pix_antecipado', 'pendente'),
  ('Teresina',    9,  '29', 'Conceição Vieira Santos',  'Casa de apoio de Paes Landim', 'confirmada', 'pix_antecipado', 'pago'),
  ('Teresina',    10, '30', 'Eduardo Macedo Brito',     'Posto RSA Teresina', 'confirmada', 'pix_antecipado', 'pago'),
  ('Teresina',    11, '31', 'Amanda Macedo Brito',      'Posto RSA Teresina', 'confirmada', 'pix_antecipado', 'pago'),
  ('Teresina',    13, '33', 'Vitória Lopes Fonseca',    'POSTO KM1', 'em_reserva', 'no_embarque', 'pendente'),
  ('Teresina',    14, '34', 'Domingos Lopes Fonseca',   'POSTO KM1', 'confirmada', 'no_embarque', 'pendente')
) AS d(origem, poltrona, final, nome, embarque, status, forma, pagamento) ON d.origem = m."origem"
WHERE v."data" = current_setting('demo.dia')::date
  AND v."status" = 'aberta'
  AND NOT EXISTS (
    SELECT 1 FROM "bloqueios" b WHERE b."viagemId" = v."id" AND b."poltrona" = d.poltrona
  )
ON CONFLICT DO NOTHING;

SELECT r."viagemId", r."poltronaNumero", r."nome", r."embarque", r."status", r."pagamentoStatus"
FROM "reservas" r JOIN "viagens" v ON v."id" = r."viagemId"
WHERE v."data" = current_setting('demo.dia')::date AND r."telefone" LIKE '55869000000__'
ORDER BY r."poltronaNumero";
