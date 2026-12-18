/**
 * Rotas do painel admin (com autenticação JWT)
 */

import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { asyncHandler } from '../lib/errors.js';
import { validar } from '../lib/validation.js';
import {
  idParamSchema,
  adminLoginSchema,
  bloqueioPoltronaSchema,
  atualizarReservaSchema,
  listarViagensQuerySchema,
} from '../lib/validation.js';
import { requireAuth, generateAdminToken } from '../middleware/auth.js';
import { config } from '../config/index.js';
import { prisma } from '../lib/prisma.js';
import {
  atualizarReserva,
  listarPassageirosViagem,
  bloquearPoltrona,
  liberarBloqueio,
  expirarReservasVencidas,
} from '../services/reservaService.js';
import {
  gerarViagensFuturas,
  fecharViagem,
  reabrirViagem,
  cancelarViagem,
  buscarViagemComPoltronas,
} from '../services/viagemService.js';
import { AdminPayload } from '../middleware/auth.js';

const router = Router();

/**
 * POST /api/admin/login
 * Login da atendente - retorna JWT
 */
router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const { usuario, senha } = validar(adminLoginSchema, req.body);

    const admin = await prisma.adminUser.findUnique({ where: { usuario } });

    if (!admin || !admin.ativo) {
      return res.status(401).json({
        error: 'UNAUTHORIZED',
        message: 'Usuário ou senha inválidos',
        statusCode: 401,
      });
    }

    const senhaValida = await bcrypt.compare(senha, admin.senhaHash);
    if (!senhaValida) {
      return res.status(401).json({
        error: 'UNAUTHORIZED',
        message: 'Usuário ou senha inválidos',
        statusCode: 401,
      });
    }

    const token = generateAdminToken({ id: admin.id, usuario: admin.usuario });

    res.json({
      token,
      expiraEm: '8h',
      usuario: admin.usuario,
    });
  })
);

// Middleware de autenticação para todas as rotas abaixo
router.use(requireAuth);

/**
 * GET /api/admin/viagens?data=YYYY-MM-DD&status=aberta
 * Lista viagens (admin vê todas)
 */
router.get(
  '/viagens',
  asyncHandler(async (req, res) => {
    const query = validar(listarViagensQuerySchema, req.query);
    const viagensAdmin = await prisma.viagem.findMany({
      where: {
        ...(query.data && { data: new Date(query.data) }),
        ...(query.status && { status: query.status }),
      },
      include: { modelo: { include: { veiculo: true } } },
      orderBy: [{ data: 'desc' }, { horario: 'asc' }],
    });

    res.json(
      viagensAdmin.map((v: { data: Date }) => ({
        ...v,
        data: v.data.toISOString().split('T')[0],
      }))
    );
  })
);

/**
 * GET /api/admin/viagens/:id
 * Detalhes da viagem com mapa de poltronas completo (inclui nomes dos passageiros)
 */
router.get(
  '/viagens/:id',
  asyncHandler(async (req, res) => {
    const { id } = validar(idParamSchema, req.params);
    const viagem = await buscarViagemComPoltronas(id);
    res.json(viagem);
  })
);

/**
 * GET /api/admin/viagens/:id/passageiros
 * Lista de passageiros para impressão (motorista)
 */
router.get(
  '/viagens/:id/passageiros',
  asyncHandler(async (req, res) => {
    const { id } = validar(idParamSchema, req.params);
    const passageiros = await listarPassageirosViagem(id);
    res.json(passageiros);
  })
);

/**
 * PATCH /api/admin/reservas/:id
 * Atualiza reserva: confirmar, marcar pago, cancelar, marcar não compareceu
 * Body: { status?, pagamentoStatus?, compareceu? }
 */
router.patch(
  '/reservas/:id',
  asyncHandler(async (req, res) => {
    const { id } = validar(idParamSchema, req.params);
    const dados = validar(atualizarReservaSchema, req.body);

    const reserva = await atualizarReserva(id, dados);
    res.json(reserva);
  })
);

/**
 * POST /api/admin/viagens/:id/bloqueios
 * Bloqueia poltrona manualmente
 * Body: { poltrona, motivo }
 */
router.post(
  '/viagens/:id/bloqueios',
  asyncHandler(async (req, res) => {
    const { id } = validar(idParamSchema, req.params);
    const dados = validar(bloqueioPoltronaSchema, req.body);

    await bloquearPoltrona(id, dados);
    res.status(201).json({ message: 'Poltrona bloqueada com sucesso' });
  })
);

/**
 * DELETE /api/admin/bloqueios/:id
 * Libera poltrona bloqueada (id = viagemId_poltrona ou usar params separados)
 */
router.delete(
  '/viagens/:viagemId/bloqueios/:poltrona',
  asyncHandler(async (req, res) => {
    const { viagemId, poltrona } = req.params;
    await liberarBloqueio(parseInt(viagemId, 10), parseInt(poltrona, 10));
    res.json({ message: 'Bloqueio removido com sucesso' });
  })
);

/**
 * POST /api/admin/viagens/gerar
 * Gera viagens futuras a partir dos modelos (próximas 4 semanas por padrão)
 * Body: { semanas? }
 */
router.post(
  '/viagens/gerar',
  asyncHandler(async (req, res) => {
    const { semanas = 4 } = req.body;
    const criadas = await gerarViagensFuturas(Math.min(Math.max(semanas, 1), 12));
    res.json({ message: `${criadas} viagens geradas`, criadas });
  })
);

/**
 * PATCH /api/admin/viagens/:id/fechar
 * Fecha viagem para novas reservas
 */
router.patch(
  '/viagens/:id/fechar',
  asyncHandler(async (req, res) => {
    const { id } = validar(idParamSchema, req.params);
    const viagem = await fecharViagem(id);
    res.json(viagem);
  })
);

/**
 * PATCH /api/admin/viagens/:id/reabrir
 * Reabre viagem para reservas
 */
router.patch(
  '/viagens/:id/reabrir',
  asyncHandler(async (req, res) => {
    const { id } = validar(idParamSchema, req.params);
    const viagem = await reabrirViagem(id);
    res.json(viagem);
  })
);

/**
 * PATCH /api/admin/viagens/:id/cancelar
 * Cancela viagem e todas as reservas
 */
router.patch(
  '/viagens/:id/cancelar',
  asyncHandler(async (req, res) => {
    const { id } = validar(idParamSchema, req.params);
    const viagem = await cancelarViagem(id);
    res.json(viagem);
  })
);

export default router;