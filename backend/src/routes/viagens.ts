/**
 * Rotas públicas de viagens (passageiro)
 */

import { Router } from 'express';
import { asyncHandler } from '../lib/errors.js';
import { validar } from '../lib/validation.js';
import { listarViagensQuerySchema, idParamSchema } from '../lib/validation.js';
import {
  listarViagens,
  buscarViagemComPoltronas,
  buscarModeloViagem,
} from '../services/viagemService.js';

const router = Router();

/**
 * GET /api/viagens?data=YYYY-MM-DD&status=aberta
 * Lista viagens do dia (ou todas se sem filtro)
 */
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const query = validar(listarViagensQuerySchema, req.query);
    const viagens = await listarViagens(query);
    res.json(viagens);
  })
);

/**
 * GET /api/viagens/:id
 * Detalhes da viagem (rota, horário, paradas)
 */
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const { id } = validar(idParamSchema, req.params);
    const viagem = await buscarViagemComPoltronas(id);
    res.json(viagem);
  })
);

/**
 * GET /api/viagens/:id/poltronas
 * Layout e status de cada poltrona da viagem
 */
router.get(
  '/:id/poltronas',
  asyncHandler(async (req, res) => {
    const { id } = validar(idParamSchema, req.params);
    const viagem = await buscarViagemComPoltronas(id);
    // Retorna apenas o necessário para o mapa
    res.json({
      viagemId: viagem.id,
      data: viagem.data,
      horario: viagem.horario,
      origem: viagem.modelo?.origem,
      destino: viagem.modelo?.destino,
      paradas: viagem.modelo?.paradas,
      poltronas: viagem.poltronas,
    });
  })
);

export default router;