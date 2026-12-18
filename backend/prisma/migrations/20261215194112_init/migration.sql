-- CreateTable
CREATE TABLE "veiculos" (
    "id" SERIAL NOT NULL,
    "nome" TEXT NOT NULL,
    "placa" TEXT,
    "totalPoltronas" INTEGER NOT NULL DEFAULT 15,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "veiculos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "poltronas" (
    "id" SERIAL NOT NULL,
    "veiculoId" INTEGER NOT NULL,
    "numero" INTEGER NOT NULL,
    "fileira" INTEGER NOT NULL,
    "coluna" INTEGER NOT NULL,

    CONSTRAINT "poltronas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "modelos_viagem" (
    "id" SERIAL NOT NULL,
    "veiculoId" INTEGER NOT NULL,
    "diaSemana" INTEGER NOT NULL,
    "horario" TEXT NOT NULL,
    "origem" TEXT NOT NULL,
    "destino" TEXT NOT NULL,
    "paradas" TEXT[],
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "modelos_viagem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "viagens" (
    "id" SERIAL NOT NULL,
    "modeloId" INTEGER NOT NULL,
    "data" DATE NOT NULL,
    "horario" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'aberta',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "viagens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reservas" (
    "id" SERIAL NOT NULL,
    "viagemId" INTEGER NOT NULL,
    "poltronaNumero" INTEGER NOT NULL,
    "nome" TEXT NOT NULL,
    "telefone" TEXT NOT NULL,
    "embarque" TEXT NOT NULL,
    "desembarque" TEXT,
    "status" TEXT NOT NULL,
    "pagamentoForma" TEXT NOT NULL,
    "pagamentoStatus" TEXT NOT NULL DEFAULT 'pendente',
    "compareceu" BOOLEAN,
    "expiraEm" TIMESTAMP(3),
    "criadaEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "reservas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bloqueios" (
    "id" SERIAL NOT NULL,
    "viagemId" INTEGER NOT NULL,
    "poltrona" INTEGER NOT NULL,
    "motivo" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "bloqueios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admin_users" (
    "id" SERIAL NOT NULL,
    "usuario" TEXT NOT NULL,
    "senhaHash" TEXT NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "admin_users_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "poltronas_veiculoId_numero_key" ON "poltronas"("veiculoId", "numero");

-- CreateIndex
CREATE INDEX "viagens_data_status_idx" ON "viagens"("data", "status");

-- CreateIndex
CREATE UNIQUE INDEX "viagens_modeloId_data_key" ON "viagens"("modeloId", "data");

-- CreateIndex
CREATE INDEX "reservas_viagemId_status_idx" ON "reservas"("viagemId", "status");

-- CreateIndex
CREATE INDEX "reservas_telefone_idx" ON "reservas"("telefone");

-- CreateIndex
CREATE UNIQUE INDEX "bloqueios_viagemId_poltrona_key" ON "bloqueios"("viagemId", "poltrona");

-- CreateIndex
CREATE UNIQUE INDEX "admin_users_usuario_key" ON "admin_users"("usuario");

-- AddForeignKey
ALTER TABLE "poltronas" ADD CONSTRAINT "poltronas_veiculoId_fkey" FOREIGN KEY ("veiculoId") REFERENCES "veiculos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "modelos_viagem" ADD CONSTRAINT "modelos_viagem_veiculoId_fkey" FOREIGN KEY ("veiculoId") REFERENCES "veiculos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "viagens" ADD CONSTRAINT "viagens_modeloId_fkey" FOREIGN KEY ("modeloId") REFERENCES "modelos_viagem"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reservas" ADD CONSTRAINT "reservas_viagemId_fkey" FOREIGN KEY ("viagemId") REFERENCES "viagens"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bloqueios" ADD CONSTRAINT "bloqueios_viagemId_fkey" FOREIGN KEY ("viagemId") REFERENCES "viagens"("id") ON DELETE CASCADE ON UPDATE CASCADE;
