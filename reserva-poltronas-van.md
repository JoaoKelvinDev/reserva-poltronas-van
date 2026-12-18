# Reserva de Poltronas de Van

> Sistema web para o passageiro escolher a poltrona da van direto em um link, vendo em tempo real o que está livre e o que está ocupado, e finalizar a reserva pelo WhatsApp.

Status: MVP com Etapas 1 a 5 implementadas (backend Express + Prisma, frontend React, painel admin). Em 17/12/2026: criado o índice único parcial `reservas_poltrona_ativa` (migration `20261217120000`), validado com 8 reservas simultâneas na mesma poltrona (só 1 passou, as outras receberam 409). Etapa 0 (validação com o dono) segue pendente. Etapa 6 concluída em 17/12/2026 (polling, jobs, lista sem viagens passadas, mapa ignora reservas vencidas). Próximo: Etapa 7.
Idioma da interface e do código de negócio: português (pt-BR)

---

## 1. Contexto e problema

O serviço é um transporte de van entre **Teresina** e **Paes Landim**, com paradas intermediárias, operado por uma empresa local de frete e turismo (nome na divulgação: A.M. Marcos Frete e Turismo, a confirmar). O atendimento é todo pelo WhatsApp.

### Fluxo atual (manual)

1. O passageiro manda mensagem no WhatsApp.
2. Uma atendente humana responde e pergunta qual horário.
3. O passageiro informa dia e horário.
4. A atendente envia uma **imagem** do mapa da van com as poltronas.
5. O passageiro escolhe a poltrona e responde por mensagem.
6. A atendente atualiza a imagem na mão e marca o passageiro como ocupando aquela poltrona.

### Dores

- A atendente vira gargalo: cada reserva exige várias mensagens de ida e volta.
- O mapa é uma imagem estática, atualizada manualmente, sujeita a erro (poltrona vendida duas vezes ou esquecida).
- O passageiro não vê a situação em tempo real e precisa esperar a resposta.
- Pagamento ora é antecipado, ora é no embarque, e isso não fica registrado em lugar nenhum.

## 2. Objetivo

Permitir que o passageiro abra um link, veja as poltronas livres e ocupadas da viagem, escolha uma, e o sistema:

1. registre a reserva e mude o status da poltrona de **disponível** para **ocupada** (ou em reserva temporária);
2. abra o WhatsApp com a mensagem de confirmação já pronta;
3. dê à atendente um painel para confirmar, marcar pagamento, cancelar e bloquear poltronas.

## 3. Operação (dados da divulgação)

Viagens recorrentes toda semana. Ver imagem de divulgação (seção 14).

| Dia | Horário | Sentido | Paradas |
|---|---|---|---|
| Segunda-feira | 05:00 | Paes Landim para Teresina | Paes Landim, São Miguel, Colônia do Piauí, Oeiras, Teresina |
| Quarta-feira | 13:00 | Teresina para Paes Landim | Oeiras, Colônia do Piauí, Pov Luís, São Miguel, Paes Landim |
| Quinta-feira | 05:00 | Paes Landim para Teresina | Paes Landim, São Miguel, Colônia do Piauí, Oeiras, Teresina |
| Sexta-feira | 13:00 | Teresina para Paes Landim | Oeiras, Colônia do Piauí, Pov Luís, São Miguel, Paes Landim |

### Pontos de embarque

- **Teresina para Paes Landim:** POSTO KM1, Posto RSA Teresina ou Casa de apoio de Paes Landim.
- **Paes Landim para Teresina:** Praça da Igreja.

Observações da divulgação:

- Também trabalham com **encomendas** (fase futura).
- Pedem para agendar a viagem com antecedência.
- O contato para reserva é o WhatsApp que aparece na divulgação (confirmar o número oficial a ser usado no sistema).

## 4. Mapa de poltronas

**Total: 15 poltronas reservaveis** (o lugar do motorista não entra).

A imagem de referência (seção 14) é uma vista de cima da van, com a **frente embaixo**. Poltronas com número laranja visível estão livres; as cobertas por tarja preta estão ocupadas (nomes ocultados por privacidade).

### Esquema (mesma orientação da imagem, frente embaixo)

```
FUNDO
[12] [13] [14] [15]

[ 9]          [10] [11]

[ 6]          [ 7] [ 8]

     [ 3] [ 4] [ 5]        <- porta lateral à esquerda

[ 1] [ 2]          [Motorista]
FRENTE
```

### Fileiras (da frente para o fundo)

| Fileira | Poltronas | Configuração |
|---|---|---|
| 1 | 1, 2 | Banco da frente, ao lado do motorista |
| 2 | 3, 4, 5 | Banco triplo, junto à porta lateral |
| 3 | 6 / 7, 8 | Uma poltrona isolada, corredor, depois uma dupla |
| 4 | 9 / 10, 11 | Uma poltrona isolada, corredor, depois uma dupla |
| 5 | 12, 13, 14, 15 | Banco traseiro de quatro lugares |

**Atenção (validar antes de implementar):** na imagem de exemplo, os números 1, 2, 6, 7, 8, 9, 11, 12 e 13 estão cobertos por tarjas (ocupados). A numeração dessas poltronas foi **deduzida pela sequência** dos números visíveis (3, 4, 5, 10, 14, 15). Conferir com o dono da van se a numeração real bate com este esquema, inclusive se a poltrona 1 e 2 são vendidas normalmente.

## 5. Regras de negócio

### Status da poltrona (por viagem)

| Status | Significado |
|---|---|
| `livre` | Pode ser escolhida |
| `em_reserva` | Escolhida e travada temporariamente, aguardando confirmação |
| `confirmada` | Reserva confirmada pela atendente |
| `bloqueada` | Bloqueada manualmente pelo painel (reserva feita por telefone, poltrona fora de uso) |

Reservas canceladas ou expiradas devolvem a poltrona para `livre`.

### Status do pagamento (por reserva, independente do status da poltrona)

- `pendente`
- `pago`

Forma de pagamento escolhida pelo passageiro:

- `pix_antecipado`: a poltrona fica em reserva temporária até a atendente marcar como paga. Se o prazo acabar sem pagamento, libera sozinha.
- `no_embarque`: a poltrona é confirmada quando a atendente validar a mensagem no WhatsApp, com pagamento pendente até o embarque.

### Regras gerais

1. **Nunca vender a mesma poltrona duas vezes.** A garantia é no banco de dados (índice único parcial), não só na tela.
2. **Reserva temporária expira.** Prazo configurável (sugestão: 10 min para `no_embarque`, 30 min para `pix_antecipado`).
3. **O sistema é a fonte da verdade.** A poltrona muda de status quando a reserva é registrada no sistema, não quando a mensagem chega no WhatsApp.
4. **Uma página web não envia mensagem sozinha pelo WhatsApp.** No MVP, o sistema abre o WhatsApp com texto pré-preenchido e o passageiro só toca em enviar.
5. **Risco de falta no "pago no embarque":** guardar o telefone e permitir que a atendente marque "não compareceu", para identificar reincidentes (decisão de política a ser definida com o dono).
6. Coletar o **mínimo de dados pessoais** (nome, telefone, ponto de embarque) e tratar conforme a LGPD.

## 6. Stack sugerida (a confirmar)

| Camada | Tecnologia |
|---|---|
| Front-end | React + TypeScript, mobile-first (a maioria abrirá pelo WhatsApp no celular) |
| Mapa de poltronas | SVG renderizado a partir de dados de layout |
| Back-end | Node.js (Express ou Fastify) + TypeScript |
| Banco | PostgreSQL (ou Supabase para acelerar: banco, auth e tempo real) |
| Tempo real | Polling a cada 5 a 10 segundos no MVP; SSE ou WebSocket depois |
| Tarefas agendadas | Job para expirar reservas e gerar viagens futuras |
| Hospedagem | Camada gratuita para o piloto (Vercel/Render/Railway ou Supabase) |

## 7. Modelo de dados (rascunho PostgreSQL)

```sql
CREATE TABLE veiculos (
  id SERIAL PRIMARY KEY,
  nome TEXT NOT NULL,
  placa TEXT,
  total_poltronas INT NOT NULL DEFAULT 15
);

CREATE TABLE poltronas (
  id SERIAL PRIMARY KEY,
  veiculo_id INT NOT NULL REFERENCES veiculos(id),
  numero INT NOT NULL,
  fileira INT NOT NULL,
  coluna INT NOT NULL,
  UNIQUE (veiculo_id, numero)
);

CREATE TABLE modelos_viagem (
  id SERIAL PRIMARY KEY,
  veiculo_id INT NOT NULL REFERENCES veiculos(id),
  dia_semana INT NOT NULL,            -- 0 = domingo ... 6 = sabado
  horario TIME NOT NULL,
  origem TEXT NOT NULL,
  destino TEXT NOT NULL,
  paradas TEXT[] NOT NULL,
  ativo BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE viagens (
  id SERIAL PRIMARY KEY,
  modelo_id INT NOT NULL REFERENCES modelos_viagem(id),
  data DATE NOT NULL,
  horario TIME NOT NULL,
  status TEXT NOT NULL DEFAULT 'aberta',   -- aberta, fechada, cancelada
  UNIQUE (modelo_id, data)
);

CREATE TABLE reservas (
  id SERIAL PRIMARY KEY,
  viagem_id INT NOT NULL REFERENCES viagens(id),
  poltrona_numero INT NOT NULL,
  nome TEXT NOT NULL,
  telefone TEXT NOT NULL,
  embarque TEXT NOT NULL,
  desembarque TEXT,
  status TEXT NOT NULL,                    -- em_reserva, confirmada, bloqueada, cancelada, expirada
  pagamento_forma TEXT NOT NULL,           -- pix_antecipado, no_embarque
  pagamento_status TEXT NOT NULL DEFAULT 'pendente',  -- pendente, pago
  compareceu BOOLEAN,                      -- preenchido depois da viagem
  expira_em TIMESTAMPTZ,
  criada_em TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Impede duas reservas ativas na mesma poltrona da mesma viagem
CREATE UNIQUE INDEX reservas_poltrona_ativa
  ON reservas (viagem_id, poltrona_numero)
  WHERE status IN ('em_reserva', 'confirmada', 'bloqueada');
```

Ao criar uma reserva, dentro da mesma transação, primeiro expirar as reservas temporárias vencidas daquela viagem:

```sql
UPDATE reservas
SET status = 'expirada'
WHERE viagem_id = $1 AND status = 'em_reserva' AND expira_em < now();
```

Se o `INSERT` violar o índice único, responder **409 Conflict** ("poltrona acabou de ser ocupada, escolha outra").

## 8. API (rascunho)

### Passageiro (sem login)

| Método | Rota | Descrição |
|---|---|---|
| GET | `/api/viagens?data=AAAA-MM-DD` | Lista as viagens do dia |
| GET | `/api/viagens/:id` | Detalhes da viagem (rota, horário, paradas) |
| GET | `/api/viagens/:id/poltronas` | Layout e status de cada poltrona |
| POST | `/api/viagens/:id/reservas` | Cria reserva temporária. Corpo: `poltrona`, `nome`, `telefone`, `embarque`, `pagamento_forma`. Retorna 201 com o link do WhatsApp, ou 409 se a poltrona foi ocupada |

### Painel (com login)

| Método | Rota | Descrição |
|---|---|---|
| POST | `/api/admin/login` | Autenticação |
| GET | `/api/admin/viagens/:id/passageiros` | Lista de passageiros (para imprimir para o motorista) |
| PATCH | `/api/admin/reservas/:id` | Confirmar, marcar pago, cancelar, marcar "não compareceu" |
| POST | `/api/admin/viagens/:id/bloqueios` | Bloquear poltrona manualmente |
| DELETE | `/api/admin/bloqueios/:id` | Liberar poltrona bloqueada |
| POST | `/api/admin/viagens/gerar` | Gerar viagens futuras a partir dos modelos |

## 9. Integração com WhatsApp

### MVP: link `wa.me` com texto pré-preenchido

```
https://wa.me/55<DDD><NUMERO>?text=<mensagem codificada com encodeURIComponent>
```

Exemplo de mensagem:

```
Olá! Quero confirmar minha reserva.
Viagem: Quarta 27/05 às 13h, Teresina para Paes Landim
Poltrona: 7
Nome: Fulano de Tal
Embarque: Oeiras
Pagamento: Pix antecipado
Código da reserva: #123
```

O número de destino fica em variável de ambiente (`WHATSAPP_NUMERO`), nunca fixo no código.

### Fase 2: WhatsApp Cloud API

Confirmação automática para o passageiro, aviso para a atendente e lembrete antes da viagem. Exige número business e templates aprovados, com custo por conversa.

## 10. Etapas de desenvolvimento

### Etapa 0: Descoberta e validação (antes de codar)

- [ ] Conversar com o dono e a atendente e mostrar o fluxo proposto.
- [ ] Confirmar o layout e a numeração das 15 poltronas com as imagens.
- [ ] Definir a política de pagamento (antecipado, no embarque, ou ambos) e de falta.
- [ ] Definir prazos de reserva temporária.
- [ ] Confirmar o número oficial de WhatsApp e as paradas de cada trecho.
- [ ] Confirmar se existe preço por trecho ou preço único.

### Etapa 1: Setup do projeto

- [ ] Criar repositório e estrutura (front e back).
- [ ] Configurar TypeScript, lint e formatação.
- [ ] Subir o banco e criar as tabelas da seção 7.
- [ ] Criar o seed: veículo, 15 poltronas e os 4 modelos de viagem da seção 3.
- [ ] Variáveis de ambiente (`DATABASE_URL`, `WHATSAPP_NUMERO`, `HOLD_MINUTOS`, `HOLD_PIX_MINUTOS`).

### Etapa 2: Mapa de poltronas (front-end)

- [ ] Componente SVG do mapa a partir dos dados de layout (fileira e coluna).
- [ ] Estados visuais: livre (verde), em reserva (amarelo), ocupada (cinza), bloqueada (cinza escuro).
- [ ] Seleção de uma poltrona livre; poltronas ocupadas não clicáveis.
- [ ] Responsivo e testado em tela de celular (viewport pequena).

### Etapa 3: Back-end de viagens e reservas

- [ ] Endpoints de viagens e de poltronas com status.
- [ ] Geração automática das viagens das próximas semanas a partir dos modelos.
- [ ] Endpoint de criar reserva com transação, expiração das vencidas e índice único.
- [ ] Resposta 409 tratada com mensagem clara.

### Etapa 4: Fluxo completo do passageiro

- [ ] Tela de escolha da viagem (dia e horário) ou link direto por viagem.
- [ ] Formulário: nome, telefone, ponto de embarque, forma de pagamento.
- [ ] Ao confirmar, registrar a reserva e abrir o link do WhatsApp com a mensagem pronta.
- [ ] Tela de confirmação com o resumo e, se Pix antecipado, a chave Pix e o prazo.

### Etapa 5: Painel da atendente

- [ ] Login simples.
- [ ] Visão do mapa por viagem, com dados de quem ocupa cada poltrona.
- [ ] Confirmar reserva, marcar como paga, cancelar.
- [ ] Bloquear e liberar poltrona manualmente.
- [ ] Lista de passageiros da viagem, imprimível, para o motorista.
- [ ] Marcar "não compareceu" depois da viagem.

### Etapa 6: Tempo real e expiração

- [x] Polling do mapa a cada 5 a 10 segundos (passageiro 7s, painel 10s; pausa com aba oculta).
- [x] Job que expira reservas temporárias vencidas (a cada 1 min) e gera viagens das próximas 4 semanas (a cada 6 h).
- [x] Aviso visual quando a poltrona escolhida for ocupada por outra pessoa durante o preenchimento.

### Etapa 7: Testes, deploy e piloto

- [x] Teste de concorrência: 20 pedidos simultâneos na mesma poltrona, só 1 passa (backend/test, banco reserva_van_test).
- [x] Testes das regras de expiração e de pagamento (18 testes; `npm test`). Pix pago agora confirma a reserva.
- [x] Deploy do front, back e banco: Vercel (reserva-poltronas-van.vercel.app), Render (render.yaml) e Supabase (sa-east-1).
- [ ] **Piloto com uma única viagem** real, junto com a atendente, mantendo o fluxo antigo em paralelo.
- [ ] Coletar feedback e ajustar.

### Etapa 8 (fase 2): Automação do WhatsApp

- [ ] Integrar WhatsApp Cloud API.
- [ ] Confirmação automática para o passageiro.
- [ ] Lembrete antes da viagem, liberando a poltrona de quem não responder (conforme política).

### Etapa 9 (fase 3): Pagamento e encomendas

- [ ] Pix com confirmação automática (Mercado Pago, Efí, Asaas ou similar).
- [ ] Módulo de encomendas.
- [ ] Histórico e relatórios (ocupação por viagem, faltas, receita).

## 11. Critérios de aceite do MVP

- O passageiro abre o link, vê o mapa com as 15 poltronas e os status corretos.
- Duas pessoas tentando a mesma poltrona ao mesmo tempo: só uma consegue, a outra recebe aviso e escolhe outra.
- Ao reservar, o WhatsApp abre com a mensagem correta (viagem, poltrona, nome, embarque, pagamento).
- Reserva temporária não confirmada libera a poltrona sozinha no prazo definido.
- A atendente consegue confirmar, marcar como paga, cancelar e bloquear poltronas pelo celular.
- A atendente consegue imprimir ou copiar a lista de passageiros da viagem.

## 12. Riscos e pontos de atenção

| Risco | Mitigação |
|---|---|
| Dono e atendente não adotarem o sistema | Demonstração com protótipo de uma viagem, piloto em paralelo ao fluxo antigo |
| Reserva sem comparecimento (pago no embarque) | Registro de faltas, confirmação antes da viagem, Pix antecipado para reincidentes |
| Poltrona reservada e nunca finalizada | Expiração automática da reserva temporária |
| Mudança de veículo ou de layout | Layout vindo do banco (tabela `poltronas`), não fixo no código |
| Dados pessoais de passageiros | Coletar o mínimo, acesso do painel protegido, seguir a LGPD |
| Atendente e passageiro vendo informações diferentes | Sistema como fonte única da verdade, painel sempre atualizado |

## 13. Perguntas em aberto

1. O pagamento antecipado e o no embarque coexistem por escolha do passageiro, ou a atendente decide caso a caso?
2. Qual o prazo ideal da reserva temporária em cada forma de pagamento?
3. O preço varia por trecho (ex.: Oeiras ou Paes Landim)? Se sim, o sistema precisa calcular o valor.
4. As poltronas 1 e 2 (ao lado do motorista) são vendidas normalmente e com o mesmo valor?
5. Existe política de cancelamento e de reembolso?
6. Quem opera o painel (uma pessoa ou várias)? Precisa de mais de um login?
7. Passageiros menores de idade ou acompanhantes precisam de algum campo extra?
8. Haverá mais de uma van no futuro?

## 14. Imagens de referência

Salvar as imagens na pasta `docs/img/` do projeto com estes nomes:

- **Mapa de poltronas de exemplo** (viagem de 27/05, Teresina para Paes Landim, com poltronas ocupadas cobertas):

  ![Mapa de poltronas de exemplo](docs/img/mapa-poltronas-exemplo.png)

- **Divulgação de dias, horários e paradas:**

  ![Divulgação das viagens](docs/img/divulgacao-viagens.png)

Manter a versão do mapa com os nomes dos passageiros **cobertos**, por privacidade.

## 15. Instruções para o agente de desenvolvimento

- Ler este arquivo inteiro e as imagens em `docs/img/` antes de gerar qualquer código.
- Seguir as etapas da seção 10 **em ordem**, uma por vez, confirmando antes de avançar para a próxima.
- Garantir a regra "nunca vender a mesma poltrona duas vezes" no **banco de dados**, não apenas na interface.
- Interface mobile-first, textos em português do Brasil.
- Layout das poltronas vindo do banco de dados, nunca fixo no código.
- Não implementar pagamento automático nem WhatsApp Cloud API no MVP.
- Em caso de dúvida sobre regra de negócio, registrar a dúvida na seção 13 em vez de assumir.
