/**
 * Seed do banco de dados - Reserva de Poltronas de Van
 * Dados baseados na seção 3 e 4 do documento
 */

import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Iniciando seed do banco de dados...');

  // 1. Criar veículo (van)
  const veiculo = await prisma.veiculo.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      nome: 'Van Principal',
      placa: 'XXX-0000', // A confirmar com o dono
      totalPoltronas: 15,
    },
  });
  console.log('✅ Veículo criado:', veiculo.nome);

  // 2. Criar 15 poltronas com layout conforme seção 4
  // Esquema (frente embaixo):
  // FUNDO
  // [12] [13] [14] [15]
  //
  // [ 9]          [10] [11]
  //
  // [ 6]          [ 7] [ 8]
  //
  //      [ 3] [ 4] [ 5]        <- porta lateral à esquerda
  //
  // [ 1] [ 2]          [Motorista]
  // FRENTE

  const poltronasLayout = [
    // Fileira 1 (frente) - ao lado do motorista
    { numero: 1, fileira: 1, coluna: 1 },
    { numero: 2, fileira: 1, coluna: 2 },

    // Fileira 2 - banco triplo junto à porta lateral
    { numero: 3, fileira: 2, coluna: 1 },
    { numero: 4, fileira: 2, coluna: 2 },
    { numero: 5, fileira: 2, coluna: 3 },

    // Fileira 3 - uma isolada + dupla
    { numero: 6, fileira: 3, coluna: 1 },
    { numero: 7, fileira: 3, coluna: 3 },
    { numero: 8, fileira: 3, coluna: 4 },

    // Fileira 4 - uma isolada + dupla
    { numero: 9, fileira: 4, coluna: 1 },
    { numero: 10, fileira: 4, coluna: 3 },
    { numero: 11, fileira: 4, coluna: 4 },

    // Fileira 5 (fundo) - banco de quatro
    { numero: 12, fileira: 5, coluna: 1 },
    { numero: 13, fileira: 5, coluna: 2 },
    { numero: 14, fileira: 5, coluna: 3 },
    { numero: 15, fileira: 5, coluna: 4 },
  ];

  for (const p of poltronasLayout) {
    await prisma.poltrona.upsert({
      where: {
        veiculoId_numero: {
          veiculoId: veiculo.id,
          numero: p.numero,
        },
      },
      update: {},
      create: {
        veiculoId: veiculo.id,
        ...p,
      },
    });
  }
  console.log('✅ 15 poltronas criadas com layout');

  // 3. Criar 4 modelos de viagem (seção 3)
  // Segunda 05:00 - Paes Landim → Teresina
  // Quarta 13:00 - Teresina → Paes Landim
  // Quinta 05:00 - Paes Landim → Teresina
  // Sexta 13:00 - Teresina → Paes Landim

  const modelos = [
    {
      id: 1,
      veiculoId: veiculo.id,
      diaSemana: 1, // Segunda-feira
      horario: '05:00',
      origem: 'Paes Landim',
      destino: 'Teresina',
      paradas: ['Paes Landim', 'São Miguel', 'Colônia do Piauí', 'Oeiras', 'Teresina'],
      ativo: true,
    },
    {
      id: 2,
      veiculoId: veiculo.id,
      diaSemana: 3, // Quarta-feira
      horario: '13:00',
      origem: 'Teresina',
      destino: 'Paes Landim',
      paradas: ['Oeiras', 'Colônia do Piauí', 'Pov Luís', 'São Miguel', 'Paes Landim'],
      ativo: true,
    },
    {
      id: 3,
      veiculoId: veiculo.id,
      diaSemana: 4, // Quinta-feira
      horario: '05:00',
      origem: 'Paes Landim',
      destino: 'Teresina',
      paradas: ['Paes Landim', 'São Miguel', 'Colônia do Piauí', 'Oeiras', 'Teresina'],
      ativo: true,
    },
    {
      id: 4,
      veiculoId: veiculo.id,
      diaSemana: 5, // Sexta-feira
      horario: '13:00',
      origem: 'Teresina',
      destino: 'Paes Landim',
      paradas: ['Oeiras', 'Colônia do Piauí', 'Pov Luís', 'São Miguel', 'Paes Landim'],
      ativo: true,
    },
  ];

  for (const m of modelos) {
    await prisma.modeloViagem.upsert({
      where: { id: m.id },
      update: {},
      create: m,
    });
  }
  console.log('✅ 4 modelos de viagem criados');

  // 4. Criar usuário admin. A senha vem de ADMIN_SEED_SENHA (nunca fixa no código)
  const senhaSeed = process.env.ADMIN_SEED_SENHA;
  if (!senhaSeed || senhaSeed.length < 8) {
    throw new Error('Defina ADMIN_SEED_SENHA (mínimo 8 caracteres) no .env antes de rodar o seed');
  }
  const senhaHash = await bcrypt.hash(senhaSeed, 10);
  await prisma.adminUser.upsert({
    where: { usuario: 'admin' },
    update: {},
    create: {
      usuario: 'admin',
      senhaHash,
      ativo: true,
    },
  });
  console.log('✅ Usuário admin criado (senha definida em ADMIN_SEED_SENHA)');

  console.log('\n🎉 Seed concluído com sucesso!');
  console.log('\n📋 Resumo:');
  console.log('  - 1 Veículo (15 poltronas)');
  console.log('  - 15 Poltronas com layout definido');
  console.log('  - 4 Modelos de viagem semanais');
  console.log('  - 1 Usuário admin (senha de ADMIN_SEED_SENHA)');
}

main()
  .catch((e) => {
    console.error('❌ Erro no seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });