/**
 * Rotas de reservas - Passageiro (sem login)
 */

import { Router } from 'express';
import { asyncHandler } from '../lib/errors.js';
import { validar } from '../lib/validation.js';
import { idParamSchema, criarReservaSchema } from '../lib/validation.js';
import { criarReserva } from '../services/reservaService.js';

const router = Router();

/**
 * POST /api/viagens/:id/reservas
 * Cria reserva temporária e retorna link do WhatsApp
 * Body: { poltrona, nome, telefone, embarque, desembarque?, pagamentoForma }
 */
router.post(
  '/viagens/:id/reservas',
  asyncHandler(async (req, res) => {
    const { id: viagemId } = validar(idParamSchema, req.params);
    const dados = validar(criarReservaSchema, req.body);

    const reserva = await criarReserva(viagemId, dados);

    res.status(201).json(reserva);
  })
);

export default router;