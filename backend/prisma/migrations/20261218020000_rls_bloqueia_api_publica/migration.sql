-- O sistema acessa o banco só pelo backend (dono das tabelas, ignora RLS).
-- Ativar RLS sem políticas fecha as tabelas para a API REST pública do Supabase.
ALTER TABLE "veiculos" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "poltronas" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "modelos_viagem" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "viagens" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "reservas" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "bloqueios" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "admin_users" ENABLE ROW LEVEL SECURITY;
