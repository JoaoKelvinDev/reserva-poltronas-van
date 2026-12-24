# Reserva de Poltronas de Van

Sistema web para o passageiro escolher a poltrona da van por um link, vendo em tempo real o que está livre e ocupado, e finalizar a reserva pelo WhatsApp. Inclui painel para a atendente confirmar, marcar pagamento, cancelar e bloquear poltronas.

Especificação completa: [reserva-poltronas-van.md](reserva-poltronas-van.md).

## Stack

- **Frontend:** React + TypeScript + Vite (mobile-first)
- **Backend:** Node.js + Express + Prisma
- **Banco:** PostgreSQL, com índice único parcial que impede vender a mesma poltrona duas vezes
- **Monorepo:** npm workspaces (`frontend`, `backend`, `shared`)

## Como rodar localmente

```bash
# 1. Postgres (exemplo com Docker)
docker run -d --name reserva-van-postgres -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=reserva_van -p 5432:5432 postgres:16

# 2. Dependências e variáveis
npm install
cp backend/.env.example backend/.env   # preencha ADMIN_SENHA_HASH, ADMIN_SEED_SENHA e JWT_SECRET

# 3. Banco
npm run db:setup
npm run db:seed

# 4. Subir tudo
npm run dev
```

- Passageiro: http://localhost:5173
- Painel: http://localhost:5173/admin

## Demonstração

Preenche a viagem de um dia com passageiros fictícios (troque a data no início do `criar.sql`). O `remover.sql` apaga os fictícios de todos os dias:

```bash
supabase db query --project-ref <ref-do-projeto> --linked -f backend/prisma/demo/criar.sql
supabase db query --project-ref <ref-do-projeto> --linked -f backend/prisma/demo/remover.sql
```

## Segurança

- Nenhuma senha ou segredo fica no código: tudo vem do `.env` (fora do git).
- Em produção, `JWT_SECRET` é obrigatório e precisa ter 32 caracteres ou mais.

## Testes

```bash
docker exec reserva-van-postgres psql -U postgres -c "CREATE DATABASE reserva_van_test;"
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/reserva_van_test npx prisma migrate deploy --schema backend/prisma/schema.prisma
npm test
```

Os testes recusam rodar em qualquer banco cujo nome não termine em `_test`.
