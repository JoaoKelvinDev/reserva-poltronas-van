/**
 * Service de Viagens - Lógica de negócio para viagens e poltronas
 */

import { prisma } from '../lib/prisma.js';
import { config } from '../config/index.js';
import { NotFoundError, ConflictError } from '../lib/errors.js';
import {
  Viagem,
  PoltronaComStatus,
  ModeloViagem,
  StatusViagem,
  StatusPoltrona,
  StatusReserva,
} from '@reserva-poltronas/shared';

interface ViagemComRelacoes {
  id: number;
  modeloId: number;
  data: Date;
  horario: string;
  status: string;
  modelo: {
    id: number;
    veiculoId: number;
    diaSemana: number;
    horario: string;
    origem: string;
    destino: string;
    paradas: string[];
    ativo: boolean;
    veiculo: {
      id: number;
      nome: string;
      placa: string | null;
      totalPoltronas: number;
      poltronas: Array<{ numero: number; fileira: number; coluna: number }>;
    };
  };
  reservas: Array<{ id: number; poltronaNumero: number; status: string; nome: string }>;
  bloqueios: Array<{ poltrona: number }>;
}

/** Busca viagem por ID com poltronas e status */
export async function buscarViagemComPoltronas(viagemId: number): Promise<Viagem & { poltronas: PoltronaComStatus[] }> {
  const viagem = await prisma.viagem.findUnique({
    where: { id: viagemId },
    include: {
      modelo: {
        include: { veiculo: { include: { poltronas: true } } },
      },
      reservas: {
        where: {
          // Reserva temporária vencida não ocupa a poltrona, mesmo antes do job rodar
          OR: [
            { status: { in: ['confirmada', 'bloqueada'] } },
            { status: 'em_reserva', OR: [{ expiraEm: null }, { expiraEm: { gte: new Date() } }] },
          ],
        },
      },
      bloqueios: true,
    },
  }) as ViagemComRelacoes | null;

  if (!viagem) {
    throw new NotFoundError('Viagem', viagemId);
  }

  const veiculo = viagem.modelo.veiculo;
  const poltronasLayout = veiculo.poltronas;

  // Mapear reservas e bloqueios por número da poltrona
  const reservasMap = new Map(viagem.reservas.map((r) => [r.poltronaNumero, r]));
  const bloqueiosMap = new Map(viagem.bloqueios.map((b) => [b.poltrona, b]));

  // Construir poltronas com status
  const poltronas: PoltronaComStatus[] = poltronasLayout.map((p) => {
    const reserva = reservasMap.get(p.numero);
    const bloqueio = bloqueiosMap.get(p.numero);

    let status: StatusPoltrona = 'livre';
    let reservaId: number | null = null;
    let passageiroNome: string | null = null;

    if (bloqueio) {
      status = 'bloqueada';
    } else if (reserva) {
      switch (reserva.status) {
        case 'em_reserva':
          status = 'em_reserva';
          break;
        case 'confirmada':
          status = 'confirmada';
          break;
        case 'bloqueada':
          status = 'bloqueada';
          break;
        default:
          status = 'livre';
      }
      reservaId = reserva.id;
      passageiroNome = reserva.nome;
    }

    return {
      numero: p.numero,
      fileira: p.fileira,
      coluna: p.coluna,
      status,
      reservaId,
      passageiroNome,
    };
  });

  return {
    ...viagem,
    data: viagem.data.toISOString().split('T')[0],
    status: viagem.status as StatusViagem,
    modelo: {
      ...viagem.modelo,
      diaSemana: viagem.modelo.diaSemana as 0 | 1 | 2 | 3 | 4 | 5 | 6,
    },
    poltronas,
  };
}

/**
 * Viagem para as rotas públicas (sem login): só rota, horário e situação das poltronas.
 * Os campos são listados um a um para nunca vazar nome, telefone ou pagamento de passageiro.
 */
export async function buscarViagemPublica(viagemId: number): Promise<Viagem & { poltronas: PoltronaComStatus[] }> {
  const v = await buscarViagemComPoltronas(viagemId);
  return {
    id: v.id,
    modeloId: v.modeloId,
    data: v.data,
    horario: v.horario,
    status: v.status,
    modelo: v.modelo,
    poltronas: v.poltronas.map(({ numero, fileira, coluna, status }) => ({ numero, fileira, coluna, status })),
  };
}

/** Data de hoje (AAAA-MM-DD) no fuso de Brasília */
export function hojeBrasilia(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Fortaleza' }).format(new Date());
}

/** Lista viagens com filtros opcionais */
export async function listarViagens(filtros?: { data?: string; status?: StatusViagem }): Promise<Viagem[]> {
  const where: any = {};

  if (filtros?.data) {
    where.data = new Date(filtros.data);
  } else {
    // Sem data: só viagens de hoje em diante (dia no fuso de Brasília)
    where.data = { gte: new Date(hojeBrasilia()) };
  }
  if (filtros?.status) {
    where.status = filtros.status;
  }

  const viagens = await prisma.viagem.findMany({
    where,
    include: {
      modelo: {
        include: { veiculo: true },
      },
    },
    orderBy: [{ data: 'asc' }, { horario: 'asc' }],
  });

  return viagens.map((v: any) => ({
    id: v.id,
    modeloId: v.modeloId,
    data: v.data.toISOString().split('T')[0],
    horario: v.horario,
    status: v.status as StatusViagem,
    modelo: {
      ...v.modelo,
      diaSemana: v.modelo.diaSemana as 0 | 1 | 2 | 3 | 4 | 5 | 6,
    },
    veiculo: v.modelo.veiculo,
  }));
}

/** Gera viagens futuras a partir dos modelos ativos (próximas N semanas) */
export async function gerarViagensFuturas(semanas: number = 4): Promise<number> {
  const modelos = await prisma.modeloViagem.findMany({
    where: { ativo: true },
    include: { veiculo: true },
  });

  if (modelos.length === 0) {
    return 0;
  }

  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);

  const dataLimite = new Date(hoje);
  dataLimite.setDate(hoje.getDate() + semanas * 7);

  let criadas = 0;

  for (const modelo of modelos) {
    // Encontrar próxima data que bate com o dia da semana
    let dataAtual = new Date(hoje);
    const diaAlvo = modelo.diaSemana; // 0-6

    // Avançar até o próximo dia da semana correspondente
    while (dataAtual.getDay() !== diaAlvo) {
      dataAtual.setDate(dataAtual.getDate() + 1);
    }

    // Gerar viagens enquanto dentro do limite
    while (dataAtual <= dataLimite) {

      const r = await prisma.viagem.createMany({
        data: [{ modeloId: modelo.id, data: dataAtual, horario: modelo.horario, status: 'aberta' }],
        skipDuplicates: true, // viagem já existente é ignorada
      });
      criadas += r.count;

      // Avançar 7 dias
      dataAtual.setDate(dataAtual.getDate() + 7);
    }
  }

  return criadas;
}

/** Busca modelo de viagem por ID */
export async function buscarModeloViagem(modeloId: number): Promise<ModeloViagem> {
  const modelo = await prisma.modeloViagem.findUnique({
    where: { id: modeloId },
    include: { veiculo: true },
  });

  if (!modelo) {
    throw new NotFoundError('Modelo de viagem', modeloId);
  }

  return {
    ...modelo,
    diaSemana: modelo.diaSemana as 0 | 1 | 2 | 3 | 4 | 5 | 6,
  };
}

/** Fecha uma viagem (impede novas reservas) */
export async function fecharViagem(viagemId: number): Promise<Viagem> {
  const viagem = await prisma.viagem.update({
    where: { id: viagemId },
    data: { status: 'fechada' },
  });

  return { ...viagem, data: viagem.data.toISOString().split('T')[0], status: viagem.status as StatusViagem };
}

/** Reabre uma viagem */
export async function reabrirViagem(viagemId: number): Promise<Viagem> {
  const viagem = await prisma.viagem.update({
    where: { id: viagemId },
    data: { status: 'aberta' },
  });

  return { ...viagem, data: viagem.data.toISOString().split('T')[0], status: viagem.status as StatusViagem };
}

/** Cancela uma viagem */
export async function cancelarViagem(viagemId: number): Promise<Viagem> {
  const viagem = await prisma.viagem.update({
    where: { id: viagemId },
    data: { status: 'cancelada' },
  });

  // Cancela todas as reservas em_reserva/confirmada
  await prisma.reserva.updateMany({
    where: {
      viagemId,
      status: { in: ['em_reserva', 'confirmada'] },
    },
    data: { status: 'cancelada' },
  });

  return { ...viagem, data: viagem.data.toISOString().split('T')[0], status: viagem.status as StatusViagem };
}