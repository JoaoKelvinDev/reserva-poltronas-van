/**
 * Service de Reservas - Lógica de negócio principal
 * Garante: nunca vender a mesma poltrona duas vezes (constraint único no banco)
 */

import { prisma } from '../lib/prisma.js';
import { config } from '../config/index.js';
import { NotFoundError, ConflictError, ValidationError, isUniqueConstraintError } from '../lib/errors.js';
import {
  CriarReservaDTO,
  ReservaCriada,
  ReservaCompleta,
  StatusReserva,
  StatusViagem,
  FormaPagamento,
  StatusPagamento,
  ViagemComPassageiros,
  PassageiroViagem,
  BloqueioPoltronaDTO,
  listarPontosEmbarque,
} from '@reserva-poltronas/shared';
import { calcularExpiracao, desembarqueFinal, gerarCodigoReserva, validarTelefoneBR } from '@reserva-poltronas/shared';

/** Cria reserva temporária (passageiro) - transação atômica com expiração de antigas */
export async function criarReserva(
  viagemId: number,
  dados: CriarReservaDTO
): Promise<ReservaCriada> {
  // Validar telefone
  if (!validarTelefoneBR(dados.telefone)) {
    throw new ValidationError('Telefone inválido. Use formato: 55DD9XXXXXXXX');
  }

  // Validar poltrona (1-15)
  if (dados.poltrona < 1 || dados.poltrona > 15) {
    throw new ValidationError('Poltrona deve ser entre 1 e 15');
  }

  const expiraEm = calcularExpiracao(dados.pagamentoForma, {
    holdMinutos: config.holdMinutos,
    holdPixMinutos: config.holdPixMinutos,
  });

  // Transação: expira reservas vencidas + cria nova
  const reserva = await prisma.$transaction(async (tx) => {
    const viagem = await tx.viagem.findUnique({
      where: { id: viagemId },
      include: { modelo: true },
    });

    if (!viagem) {
      throw new NotFoundError('Viagem', viagemId);
    }

    const pontosEmbarque = listarPontosEmbarque(viagem.modelo.origem, viagem.modelo.destino);
    if (!pontosEmbarque.includes(dados.embarque.trim())) {
      throw new ValidationError('Ponto de embarque inválido para o sentido desta viagem');
    }

    // 1. Expirar reservas temporárias vencidas DESTA viagem
    await tx.reserva.updateMany({
      where: {
        viagemId,
        status: 'em_reserva',
        expiraEm: { lt: new Date() },
      },
      data: { status: 'expirada' },
    });

    // 2. Verificar se a poltrona está livre (bloqueio manual)
    const bloqueio = await tx.bloqueio.findUnique({
      where: { viagemId_poltrona: { viagemId, poltrona: dados.poltrona } },
    });
    if (bloqueio) {
      throw new ConflictError('Poltrona bloqueada pela atendente', { poltrona: dados.poltrona });
    }

    // 3. Tentar criar reserva - constraint único garante atomicidade
    const novaReserva = await tx.reserva.create({
      data: {
        viagemId,
        poltronaNumero: dados.poltrona,
        nome: dados.nome.trim(),
        telefone: dados.telefone,
        embarque: dados.embarque.trim(),
        desembarque: dados.desembarque?.trim() || desembarqueFinal(viagem.modelo.origem, viagem.modelo.destino),
        status: 'em_reserva',
        pagamentoForma: dados.pagamentoForma,
        pagamentoStatus: 'pendente',
        expiraEm,
      },
    });

    return { novaReserva, viagem };
  }).catch((error: unknown) => {
    // Índice único parcial "reservas_poltrona_ativa": outra pessoa pegou a poltrona
    if (isUniqueConstraintError(error)) {
      throw new ConflictError('Poltrona acabou de ser ocupada, escolha outra', {
        field: 'poltrona',
        poltrona: dados.poltrona,
      });
    }
    throw error;
  });

  // Montar URL do WhatsApp
  const mensagem = montarMensagemWhatsApp(reserva.viagem, reserva.novaReserva, dados);
  const whatsappUrl = `https://wa.me/${config.whatsappNumero}?text=${encodeURIComponent(mensagem)}`;

  return {
    id: reserva.novaReserva.id,
    viagemId: reserva.novaReserva.viagemId,
    poltrona: reserva.novaReserva.poltronaNumero,
    nome: reserva.novaReserva.nome,
    telefone: reserva.novaReserva.telefone,
    embarque: reserva.novaReserva.embarque,
    desembarque: reserva.novaReserva.desembarque,
    status: reserva.novaReserva.status as StatusReserva,
    pagamentoForma: reserva.novaReserva.pagamentoForma as FormaPagamento,
    pagamentoStatus: reserva.novaReserva.pagamentoStatus as StatusPagamento,
    expiraEm: reserva.novaReserva.expiraEm!.toISOString(),
    whatsappUrl,
    codigoReserva: gerarCodigoReserva(reserva.novaReserva.id),
  };
}

/** Monta mensagem para WhatsApp */
function montarMensagemWhatsApp(
  viagem: { modelo: { origem: string; destino: string; horario: string }; data: Date; horario: string },
  reserva: { id: number; poltronaNumero: number; nome: string; embarque: string; desembarque: string | null; pagamentoForma: string },
  dados: CriarReservaDTO
): string {
  const dataFormatada = viagem.data.toISOString().split('T')[0].split('-').reverse().join('/');
  const diaSemana = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'][
    viagem.data.getUTCDay()
  ];

  const formaPagamentoLabel = dados.pagamentoForma === 'pix_antecipado' ? 'Pix antecipado' : 'No embarque';

  return [
    'Olá! Quero confirmar minha reserva.',
    `Viagem: ${diaSemana} ${dataFormatada} às ${viagem.horario}, ${viagem.modelo.origem} para ${viagem.modelo.destino}`,
    `Poltrona: ${reserva.poltronaNumero}`,
    `Nome: ${reserva.nome}`,
    `Embarque: ${reserva.embarque}`,
    ...(reserva.desembarque ? [`Desembarque: ${reserva.desembarque}`] : []),
    `Pagamento: ${formaPagamentoLabel}`,
    `Código da reserva: ${gerarCodigoReserva(reserva.id)}`,
  ].join('\n');
}

/** Busca reserva por ID (admin) */
export async function buscarReservaPorId(reservaId: number): Promise<ReservaCompleta> {
  const reserva = await prisma.reserva.findUnique({
    where: { id: reservaId },
    include: { viagem: { include: { modelo: true } } },
  });

  if (!reserva) {
    throw new NotFoundError('Reserva', reservaId);
  }

  return {
    id: reserva.id,
    viagemId: reserva.viagemId,
    poltrona: reserva.poltronaNumero,
    nome: reserva.nome,
    telefone: reserva.telefone,
    embarque: reserva.embarque,
    desembarque: reserva.desembarque,
    status: reserva.status as StatusReserva,
    pagamentoForma: reserva.pagamentoForma as FormaPagamento,
    pagamentoStatus: reserva.pagamentoStatus as StatusPagamento,
    compareceu: reserva.compareceu ?? null,
    expiraEm: reserva.expiraEm?.toISOString() ?? '',
    whatsappUrl: '', // Não usado no admin
    codigoReserva: gerarCodigoReserva(reserva.id),
    criadaEm: reserva.criadaEm.toISOString(),
  };
}

/** Atualiza reserva (admin: confirmar, marcar pago, cancelar, marcar não compareceu) */
export async function atualizarReserva(
  reservaId: number,
  dados: { status?: StatusReserva; pagamentoStatus?: StatusPagamento; compareceu?: boolean }
): Promise<ReservaCompleta> {
  const atual = await prisma.reserva.findUnique({ where: { id: reservaId } });
  if (!atual) {
    throw new NotFoundError('Reserva', reservaId);
  }

  // Pix antecipado: pagamento registrado confirma a reserva que ainda estava temporária
  const confirmaPorPagamento =
    dados.pagamentoStatus === 'pago' && !dados.status && atual.status === 'em_reserva';

  const reserva = await prisma.reserva.update({
    where: { id: reservaId },
    data: confirmaPorPagamento ? { ...dados, status: 'confirmada' } : dados,
    include: { viagem: { include: { modelo: true } } },
  });

  return {
    id: reserva.id,
    viagemId: reserva.viagemId,
    poltrona: reserva.poltronaNumero,
    nome: reserva.nome,
    telefone: reserva.telefone,
    embarque: reserva.embarque,
    desembarque: reserva.desembarque,
    status: reserva.status as StatusReserva,
    pagamentoForma: reserva.pagamentoForma as FormaPagamento,
    pagamentoStatus: reserva.pagamentoStatus as StatusPagamento,
    compareceu: reserva.compareceu ?? null,
    expiraEm: reserva.expiraEm?.toISOString() ?? '',
    whatsappUrl: '',
    codigoReserva: gerarCodigoReserva(reserva.id),
    criadaEm: reserva.criadaEm.toISOString(),
  };
}

/** Lista passageiros de uma viagem (para impressão motorista) */
export async function listarPassageirosViagem(viagemId: number): Promise<ViagemComPassageiros> {
  const viagem = await prisma.viagem.findUnique({
    where: { id: viagemId },
    include: {
      modelo: { include: { veiculo: true } },
      reservas: {
        where: { status: { in: ['confirmada', 'em_reserva'] } },
        orderBy: { poltronaNumero: 'asc' },
      },
    },
  });

  if (!viagem) {
    throw new NotFoundError('Viagem', viagemId);
  }

  const passageiros: PassageiroViagem[] = viagem.reservas.map((r: typeof viagem.reservas[0]) => ({
    reservaId: r.id,
    poltrona: r.poltronaNumero,
    nome: r.nome,
    telefone: r.telefone,
    embarque: r.embarque,
    desembarque: r.desembarque,
    pagamentoForma: r.pagamentoForma as FormaPagamento,
    pagamentoStatus: r.pagamentoStatus as StatusPagamento,
    status: r.status as StatusReserva,
    compareceu: r.compareceu ?? null,
  }));

  return {
    id: viagem.id,
    modeloId: viagem.modeloId,
    data: viagem.data.toISOString().split('T')[0],
    horario: viagem.horario,
    status: viagem.status as StatusViagem,
    modelo: {
      ...viagem.modelo,
      diaSemana: viagem.modelo.diaSemana as 0 | 1 | 2 | 3 | 4 | 5 | 6,
    },
    passageiros,
  };
}

/** Bloqueia poltrona manualmente (admin) */
export async function bloquearPoltrona(viagemId: number, dados: BloqueioPoltronaDTO): Promise<void> {
  // Verifica se viagem existe
  const viagem = await prisma.viagem.findUnique({ where: { id: viagemId } });
  if (!viagem) {
    throw new NotFoundError('Viagem', viagemId);
  }

  // Verifica se já tem reserva ativa
  const reservaAtiva = await prisma.reserva.findFirst({
    where: {
      viagemId,
      poltronaNumero: dados.poltrona,
      status: { in: ['em_reserva', 'confirmada'] },
    },
  });

  if (reservaAtiva) {
    throw new ConflictError('Poltrona tem reserva ativa, cancele antes de bloquear', {
      poltrona: dados.poltrona,
    });
  }

  // Cria bloqueio (unique constraint impede duplicata)
  await prisma.bloqueio.create({
    data: {
      viagemId,
      poltrona: dados.poltrona,
      motivo: dados.motivo,
    },
  });
}

/** Libera poltrona bloqueada (admin) */
export async function liberarBloqueio(viagemId: number, poltrona: number): Promise<void> {
  const bloqueio = await prisma.bloqueio.findUnique({
    where: { viagemId_poltrona: { viagemId, poltrona } },
  });

  if (!bloqueio) {
    throw new NotFoundError('Bloqueio', `${viagemId}/${poltrona}`);
  }

  await prisma.bloqueio.delete({
    where: { id: bloqueio.id },
  });
}

/** Expira reservas temporárias vencidas (job agendado) */
export async function expirarReservasVencidas(): Promise<number> {
  const resultado = await prisma.reserva.updateMany({
    where: {
      status: 'em_reserva',
      expiraEm: { lt: new Date() },
    },
    data: { status: 'expirada' },
  });

  return resultado.count;
}
