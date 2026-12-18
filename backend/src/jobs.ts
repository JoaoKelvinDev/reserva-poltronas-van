/**
 * Tarefas agendadas (Etapa 6)
 * - Expira reservas temporárias vencidas a cada minuto
 * - Garante viagens geradas para as próximas semanas a cada 6 horas
 */

import { expirarReservasVencidas } from './services/reservaService.js';
import { gerarViagensFuturas } from './services/viagemService.js';

const INTERVALO_EXPIRACAO_MS = 60 * 1000;
const INTERVALO_GERACAO_MS = 6 * 60 * 60 * 1000;
const SEMANAS_A_FRENTE = 4;

const timers: NodeJS.Timeout[] = [];

async function rodarExpiracao() {
  try {
    const n = await expirarReservasVencidas();
    if (n > 0) console.log(`⏱️  ${n} reserva(s) temporária(s) expirada(s)`);
  } catch (err) {
    console.error('Erro no job de expiração:', err);
  }
}

async function rodarGeracao() {
  try {
    const n = await gerarViagensFuturas(SEMANAS_A_FRENTE);
    if (n > 0) console.log(`📅 ${n} viagem(ns) futura(s) gerada(s)`);
  } catch (err) {
    console.error('Erro no job de geração de viagens:', err);
  }
}

export function iniciarJobs() {
  void rodarExpiracao();
  void rodarGeracao();
  timers.push(setInterval(rodarExpiracao, INTERVALO_EXPIRACAO_MS));
  timers.push(setInterval(rodarGeracao, INTERVALO_GERACAO_MS));
}

export function pararJobs() {
  timers.forEach(clearInterval);
  timers.length = 0;
}
