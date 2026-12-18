import { prisma } from '../src/lib/prisma.js';

/** Zera o banco de testes e cria van, 15 poltronas, um modelo e uma viagem futura. */
export async function prepararBanco() {
  if (!process.env.DATABASE_URL?.includes('_test')) {
    throw new Error('Recusado: os testes só rodam num banco cujo nome termina em _test');
  }
  await prisma.$executeRawUnsafe(
    'TRUNCATE reservas, bloqueios, viagens, modelos_viagem, poltronas, veiculos, admin_users RESTART IDENTITY CASCADE'
  );
  const veiculo = await prisma.veiculo.create({ data: { nome: 'Van Teste', totalPoltronas: 15 } });
  const layout = [
    [1, 1, 1], [2, 1, 2], [3, 2, 2], [4, 2, 3], [5, 2, 4], [6, 3, 1], [7, 3, 3], [8, 3, 4],
    [9, 4, 1], [10, 4, 3], [11, 4, 4], [12, 5, 1], [13, 5, 2], [14, 5, 3], [15, 5, 4],
  ];
  await prisma.poltrona.createMany({
    data: layout.map(([numero, fileira, coluna]) => ({ veiculoId: veiculo.id, numero, fileira, coluna })),
  });
  const modelo = await prisma.modeloViagem.create({
    data: {
      veiculoId: veiculo.id, diaSemana: 3, horario: '13:00', origem: 'Teresina', destino: 'Paes Landim',
      paradas: ['Oeiras', 'Colônia do Piauí', 'Pov Luís', 'São Miguel', 'Paes Landim'],
    },
  });
  const data = new Date();
  data.setUTCDate(data.getUTCDate() + 14);
  data.setUTCHours(0, 0, 0, 0);
  const viagem = await prisma.viagem.create({ data: { modeloId: modelo.id, data, horario: '13:00' } });
  return { viagem, modelo };
}

export const dadosReserva = (poltrona: number, extra: Record<string, unknown> = {}) => ({
  poltrona,
  nome: `Passageiro ${poltrona}`,
  telefone: '5586999990000',
  embarque: 'POSTO KM1',
  pagamentoForma: 'no_embarque' as const,
  ...extra,
});
