/**
 * Schemas de validação com Zod
 */

import { z } from 'zod';

/** Valida telefone brasileiro: 55 + DDD + 9 + 8 dígitos = 13 dígitos */
const telefoneBRSchema = z.string().regex(
  /^55\d{2}9\d{8}$/,
  'Telefone deve estar no formato 55DD9XXXXXXXX (ex: 5586999999999)'
);

/** Schema para criar reserva (passageiro) */
export const criarReservaSchema = z.object({
  poltrona: z.number().int().min(1).max(15, 'Poltrona deve ser entre 1 e 15'),
  nome: z.string().min(2, 'Nome deve ter pelo menos 2 caracteres').max(100),
  telefone: telefoneBRSchema,
  embarque: z.string().min(2, 'Ponto de embarque obrigatório').max(100),
  desembarque: z.string().max(100).optional(),
  pagamentoForma: z.enum(['pix_antecipado', 'no_embarque']),
});

/** Schema para login admin */
export const adminLoginSchema = z.object({
  usuario: z.string().min(1, 'Usuário obrigatório'),
  senha: z.string().min(1, 'Senha obrigatória'),
});

/** Schema para bloquear poltrona */
export const bloqueioPoltronaSchema = z.object({
  poltrona: z.number().int().min(1).max(15, 'Poltrona deve ser entre 1 e 15'),
  motivo: z.string().min(3, 'Motivo deve ter pelo menos 3 caracteres').max(200),
});

/** Schema para atualizar reserva (admin) */
export const atualizarReservaSchema = z.object({
  status: z.enum(['em_reserva', 'confirmada', 'bloqueada', 'cancelada', 'expirada']).optional(),
  pagamentoStatus: z.enum(['pendente', 'pago']).optional(),
  compareceu: z.boolean().optional(),
});

/** Schema para query de listar viagens */
export const listarViagensQuerySchema = z.object({
  data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Data deve ser YYYY-MM-DD').optional(),
  status: z.enum(['aberta', 'fechada', 'cancelada']).optional(),
});

/** Schema para parâmetro :id numérico */
export const idParamSchema = z.object({
  id: z.coerce.number().int().positive('ID deve ser um número positivo'),
});

/** Valida e transforma dados */
export function validar<T>(schema: z.ZodSchema<T>, data: unknown): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    const errors = result.error.errors.map((e) => ({
      field: e.path.join('.'),
      message: e.message,
    }));
    const error = new Error('Dados inválidos') as Error & { details?: typeof errors };
    error.details = errors;
    throw error;
  }
  return result.data;
}