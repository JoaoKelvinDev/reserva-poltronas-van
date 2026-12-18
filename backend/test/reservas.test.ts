import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import { prisma } from '../src/lib/prisma.js';
import {
  criarReserva, atualizarReserva, bloquearPoltrona, liberarBloqueio, expirarReservasVencidas,
} from '../src/services/reservaService.js';
import { buscarViagemComPoltronas, gerarViagensFuturas } from '../src/services/viagemService.js';
import { prepararBanco, dadosReserva } from './helpers.js';

let viagemId: number;

beforeEach(async () => {
  const { viagem } = await prepararBanco();
  viagemId = viagem.id;
});

afterAll(async () => {
  await prisma.$disconnect();
});

const statusDa = async (numero: number) =>
  (await buscarViagemComPoltronas(viagemId)).poltronas.find((p) => p.numero === numero)!.status;

describe('Nunca vender a mesma poltrona duas vezes', () => {
  it('20 pedidos simultâneos na mesma poltrona: só 1 passa, os outros recebem 409', async () => {
    const resultados = await Promise.allSettled(
      Array.from({ length: 20 }, (_, i) => criarReserva(viagemId, dadosReserva(7, { nome: `Pessoa ${i}` })))
    );
    const ok = resultados.filter((r) => r.status === 'fulfilled');
    const falhas = resultados.filter((r) => r.status === 'rejected') as PromiseRejectedResult[];
    expect(ok).toHaveLength(1);
    expect(falhas).toHaveLength(19);
    for (const f of falhas) expect(f.reason.statusCode).toBe(409);
    expect(await prisma.reserva.count({ where: { viagemId, poltronaNumero: 7 } })).toBe(1);
  });

  it('pedidos simultâneos em poltronas diferentes passam todos', async () => {
    const r = await Promise.allSettled([1, 2, 3, 4, 5].map((n) => criarReserva(viagemId, dadosReserva(n))));
    expect(r.every((x) => x.status === 'fulfilled')).toBe(true);
  });

  it('o banco recusa uma segunda reserva ativa mesmo fora do serviço', async () => {
    await criarReserva(viagemId, dadosReserva(3));
    await expect(
      prisma.reserva.create({
        data: {
          viagemId, poltronaNumero: 3, nome: 'Direto no banco', telefone: '5586999990001',
          embarque: 'POSTO KM1', status: 'confirmada', pagamentoForma: 'no_embarque',
        },
      })
    ).rejects.toMatchObject({ code: 'P2002' });
  });

  it('poltrona bloqueada pela atendente não pode ser reservada', async () => {
    await bloquearPoltrona(viagemId, { poltrona: 9, motivo: 'Reservada por telefone' });
    await expect(criarReserva(viagemId, dadosReserva(9))).rejects.toMatchObject({ statusCode: 409 });
    await liberarBloqueio(viagemId, 9);
    await expect(criarReserva(viagemId, dadosReserva(9))).resolves.toMatchObject({ poltrona: 9 });
  });

  it('não deixa bloquear poltrona com reserva ativa', async () => {
    await criarReserva(viagemId, dadosReserva(10));
    await expect(bloquearPoltrona(viagemId, { poltrona: 10, motivo: 'Teste' })).rejects.toMatchObject({ statusCode: 409 });
  });
});

describe('Expiração da reserva temporária', () => {
  it('prazo de 10 min no embarque e 30 min no Pix', async () => {
    const antes = Date.now();
    const emb = await criarReserva(viagemId, dadosReserva(1));
    const pix = await criarReserva(viagemId, dadosReserva(2, { pagamentoForma: 'pix_antecipado' }));
    const min = (iso: string) => Math.round((new Date(iso).getTime() - antes) / 60000);
    expect(min(emb.expiraEm)).toBe(10);
    expect(min(pix.expiraEm)).toBe(30);
  });

  it('reserva vencida aparece livre no mapa antes mesmo do job rodar', async () => {
    const r = await criarReserva(viagemId, dadosReserva(5));
    expect(await statusDa(5)).toBe('em_reserva');
    await prisma.reserva.update({ where: { id: r.id }, data: { expiraEm: new Date(Date.now() - 1000) } });
    expect(await statusDa(5)).toBe('livre');
  });

  it('outra pessoa consegue pegar a poltrona de uma reserva vencida', async () => {
    const r = await criarReserva(viagemId, dadosReserva(6));
    await prisma.reserva.update({ where: { id: r.id }, data: { expiraEm: new Date(Date.now() - 1000) } });
    const nova = await criarReserva(viagemId, dadosReserva(6, { nome: 'Segunda pessoa' }));
    expect(nova.nome).toBe('Segunda pessoa');
    expect((await prisma.reserva.findUnique({ where: { id: r.id } }))!.status).toBe('expirada');
  });

  it('o job expira só as vencidas', async () => {
    const vencida = await criarReserva(viagemId, dadosReserva(11));
    const valida = await criarReserva(viagemId, dadosReserva(12));
    await prisma.reserva.update({ where: { id: vencida.id }, data: { expiraEm: new Date(Date.now() - 1000) } });
    expect(await expirarReservasVencidas()).toBe(1);
    expect((await prisma.reserva.findUnique({ where: { id: vencida.id } }))!.status).toBe('expirada');
    expect((await prisma.reserva.findUnique({ where: { id: valida.id } }))!.status).toBe('em_reserva');
  });

  it('reserva confirmada não expira', async () => {
    const r = await criarReserva(viagemId, dadosReserva(13));
    await atualizarReserva(r.id, { status: 'confirmada' });
    await prisma.reserva.update({ where: { id: r.id }, data: { expiraEm: new Date(Date.now() - 1000) } });
    expect(await expirarReservasVencidas()).toBe(0);
    expect(await statusDa(13)).toBe('confirmada');
  });
});

describe('Pagamento e ações da atendente', () => {
  it('Pix antecipado: marcar pago confirma a reserva', async () => {
    const r = await criarReserva(viagemId, dadosReserva(4, { pagamentoForma: 'pix_antecipado' }));
    const depois = await atualizarReserva(r.id, { pagamentoStatus: 'pago' });
    expect(depois.status).toBe('confirmada');
    expect(depois.pagamentoStatus).toBe('pago');
  });

  it('no embarque: confirmar deixa o pagamento pendente', async () => {
    const r = await criarReserva(viagemId, dadosReserva(8));
    const depois = await atualizarReserva(r.id, { status: 'confirmada' });
    expect(depois.status).toBe('confirmada');
    expect(depois.pagamentoStatus).toBe('pendente');
  });

  it('cancelar devolve a poltrona para livre', async () => {
    const r = await criarReserva(viagemId, dadosReserva(14));
    await atualizarReserva(r.id, { status: 'cancelada' });
    expect(await statusDa(14)).toBe('livre');
  });

  it('marcar falta fica registrado', async () => {
    const r = await criarReserva(viagemId, dadosReserva(15));
    await atualizarReserva(r.id, { status: 'confirmada' });
    expect((await atualizarReserva(r.id, { compareceu: false })).compareceu).toBe(false);
  });

  it('reativar reserva cancelada numa poltrona já ocupada é recusado pelo banco', async () => {
    const antiga = await criarReserva(viagemId, dadosReserva(3));
    await atualizarReserva(antiga.id, { status: 'cancelada' });
    await criarReserva(viagemId, dadosReserva(3, { nome: 'Novo dono' }));
    await expect(atualizarReserva(antiga.id, { status: 'confirmada' })).rejects.toMatchObject({ code: 'P2002' });
  });
});

describe('Validações e mensagem do WhatsApp', () => {
  it('recusa telefone inválido, poltrona fora do mapa e embarque do sentido errado', async () => {
    await expect(criarReserva(viagemId, dadosReserva(1, { telefone: '123' }))).rejects.toMatchObject({ statusCode: 400 });
    await expect(criarReserva(viagemId, dadosReserva(16))).rejects.toMatchObject({ statusCode: 400 });
    await expect(criarReserva(viagemId, dadosReserva(1, { embarque: 'Praça da Igreja' }))).rejects.toMatchObject({ statusCode: 400 });
  });

  it('mensagem leva viagem, dia da semana certo, poltrona, nome, embarque e código', async () => {
    const r = await criarReserva(viagemId, dadosReserva(7, { nome: 'Maria Sousa', pagamentoForma: 'pix_antecipado' }));
    const msg = decodeURIComponent(r.whatsappUrl.split('text=')[1]);
    const viagem = await prisma.viagem.findUnique({ where: { id: viagemId } });
    const dia = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'][viagem!.data.getUTCDay()];
    expect(r.whatsappUrl.startsWith('https://wa.me/5586900000000?text=')).toBe(true);
    expect(msg).toContain(`Viagem: ${dia} `);
    expect(msg).toContain('Teresina para Paes Landim');
    expect(msg).toContain('Poltrona: 7');
    expect(msg).toContain('Nome: Maria Sousa');
    expect(msg).toContain('Embarque: POSTO KM1');
    expect(msg).toContain('Pagamento: Pix antecipado');
    expect(msg).toContain(`Código da reserva: ${r.codigoReserva}`);
  });
});

describe('Geração de viagens', () => {
  it('gerar duas vezes não duplica viagens', async () => {
    const primeira = await gerarViagensFuturas(4);
    const segunda = await gerarViagensFuturas(4);
    expect(primeira).toBeGreaterThan(0);
    expect(segunda).toBe(0);
  });
});
