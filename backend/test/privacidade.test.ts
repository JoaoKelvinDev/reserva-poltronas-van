import { describe, it, expect, beforeEach, beforeAll, afterAll } from 'vitest';
import express from 'express';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { prisma } from '../src/lib/prisma.js';
import viagensRoutes from '../src/routes/viagens.js';
import { criarReserva, bloquearPoltrona } from '../src/services/reservaService.js';
import { buscarViagemComPoltronas } from '../src/services/viagemService.js';
import { prepararBanco, dadosReserva } from './helpers.js';

let servidor: Server;
let base: string;
let viagemId: number;

beforeAll(async () => {
  const app = express().use('/api/viagens', viagensRoutes);
  await new Promise<void>((ok) => { servidor = app.listen(0, '127.0.0.1', ok); });
  base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}/api/viagens`;
});

beforeEach(async () => {
  const { viagem } = await prepararBanco();
  viagemId = viagem.id;
  await criarReserva(viagemId, dadosReserva(7, { nome: 'Passageira Sigilosa', telefone: '5586912345678' }));
  await bloquearPoltrona(viagemId, { poltrona: 8, motivo: 'Motivo interno' });
});

afterAll(async () => {
  await new Promise((ok) => servidor.close(ok));
  await prisma.$disconnect();
});

describe('Rotas públicas não expõem dados de passageiros', () => {
  it.each(['', '/poltronas'])('GET /api/viagens/:id%s mostra a situação, sem dados pessoais', async (sufixo) => {
    const res = await fetch(`${base}/${viagemId}${sufixo}`);
    expect(res.status).toBe(200);
    const texto = await res.text();
    for (const proibido of ['Sigilosa', '5586912345678', 'Motivo interno', 'reservas', 'bloqueios', 'passageiroNome', 'reservaId']) {
      expect(texto).not.toContain(proibido);
    }
    const { poltronas } = JSON.parse(texto);
    const status = (n: number) => poltronas.find((p: { numero: number }) => p.numero === n).status;
    expect(poltronas).toHaveLength(15);
    expect([status(7), status(8), status(9)]).toEqual(['em_reserva', 'bloqueada', 'livre']);
  });

  it('o painel continua recebendo o nome do passageiro', async () => {
    const v = await buscarViagemComPoltronas(viagemId);
    expect(v.poltronas.find((p) => p.numero === 7)!.passageiroNome).toBe('Passageira Sigilosa');
  });
});
